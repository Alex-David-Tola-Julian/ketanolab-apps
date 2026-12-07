import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFileSync,realpathSync,statSync } from 'node:fs';
import { extname,resolve,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, event, publicUser, verifyPassword } from './src/database.mjs';

const vulnerable=process.env.LAB_MODE==='vulnerable';
if(process.env.VERCEL || process.env.NODE_ENV==='production')throw new Error('Laboratorio exclusivamente local.');
if(vulnerable && process.env.LAB_ALLOW_VULNERABLE!=='1')throw new Error('Activación explícita del laboratorio requerida.');
const sessions=new Map();
const webroot=realpathSync(fileURLToPath(new URL('./public',import.meta.url)));
const host=process.env.LAB_CONTAINER==='1'?'0.0.0.0':'127.0.0.1';
if(!vulnerable)db.exec('CREATE UNIQUE INDEX IF NOT EXISTS unique_crossing_event ON crossings(event_id)');
function failure(message,status=400){const e=new Error(message);e.status=status;throw e;}
function csvCell(value){let s=String(value??'');if(!vulnerable&&/^[\s]*[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
function readBody(req){return new Promise((resolve,reject)=>{let chunks=[],size=0;req.on('data',b=>{size+=b.length;if(size>65536){reject(Object.assign(new Error('Solicitud demasiado grande.'),{status:413}));req.destroy();}else chunks.push(b);});req.on('end',()=>{try{const data=JSON.parse(Buffer.concat(chunks).toString()||'{}');if(!data||Array.isArray(data)||typeof data!=='object')throw new Error();resolve(data);}catch{reject(Object.assign(new Error('JSON inválido.'),{status:400}));}});req.on('error',reject);});}
const server=http.createServer(async(req,res)=>{
 let sess,uid=null;
 const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
 try{
  if(!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(req.headers.host||'') || (process.env.LAB_CONTAINER!=='1'&&!['127.0.0.1','::1'].includes(req.socket.remoteAddress)))failure('Solo acceso local.',403);
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Lab-System','LAB-B');
  if(!vulnerable){
   res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');
   res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  }
  const cookie=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('viapass_session='));
  let sid=cookie?.slice('viapass_session='.length);
  if(!sid||!sessions.has(sid)||sessions.get(sid).expires<Date.now()){
   if(sid)sessions.delete(sid);
   if(sessions.size>5000)for(const [key,s]of sessions)if(s.expires<Date.now())sessions.delete(key);
   if(sessions.size>5000)failure('Demasiadas sesiones de prueba. Reinicia el laboratorio.',503);
   sid=randomBytes(32).toString('hex');sessions.set(sid,{uid:null,csrf:randomBytes(24).toString('hex'),expires:Date.now()+3600000});
   res.setHeader('Set-Cookie',`viapass_session=${sid}; Path=/; HttpOnly; SameSite=${vulnerable?'Lax':'Strict'}`);
  }
  sess=sessions.get(sid);uid=sess.uid;
  const user=()=>uid?db.prepare('SELECT * FROM users WHERE id=?').get(uid):null;
  const authenticated=()=>{const u=user();if(!u)failure('Inicia sesión para continuar.',401);return u;};
  const url=new URL(req.url,'http://localhost');const path=url.pathname;const method=req.method;
  if(['POST','PATCH','PUT','DELETE'].includes(method)&&!vulnerable&&req.headers['x-csrf-token']!==sess.csrf)failure('Token CSRF inválido.',403);
  if(path==='/api/session'&&method==='GET')return send({user:publicUser(user()),csrf:sess.csrf,mode:vulnerable?'vulnerable':'secure',system:'LAB-B'});
  if(path==='/api/health'&&method==='GET')return send({ok:true,system:'LAB-B',database:db.prepare('PRAGMA integrity_check').get().integrity_check});
  if(path==='/api/login'&&method==='POST'){
   const b=await readBody(req);const u=db.prepare('SELECT * FROM users WHERE email=?').get(String(b.email||''));
   if(!u||!verifyPassword(String(b.password||''),u.password_hash)){event(null,'login_failed','session');failure('Correo o contraseña incorrectos.',401);}
   sessions.delete(sid);sid=randomBytes(32).toString('hex');sess={uid:u.id,csrf:randomBytes(24).toString('hex'),expires:Date.now()+3600000};sessions.set(sid,sess);
   res.setHeader('Set-Cookie',`viapass_session=${sid}; Path=/; HttpOnly; SameSite=${vulnerable?'Lax':'Strict'}`);event(u.id,'login','session');return send({user:publicUser(u),csrf:sess.csrf});
  }
  if(path==='/api/logout'&&method==='POST'){sessions.delete(sid);res.setHeader('Set-Cookie','viapass_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Strict');return send({ok:true});}
  if(path==='/api/tariffs'&&method==='GET')return send({items:db.prepare('SELECT * FROM tariffs ORDER BY id').all()});
  if(path==='/api/vehicles'&&method==='GET'){const u=authenticated();return send({items:db.prepare('SELECT * FROM vehicles WHERE user_id=? ORDER BY id').all(u.id)});}
  if(path==='/api/vehicles'&&method==='POST'){
   const u=authenticated();const b=await readBody(req);const plate=String(b.plate||'').trim().toUpperCase();const model=String(b.model||'').trim();
   if(!/^LAB-[A-Z0-9-]{2,12}$/.test(plate)||model.length<2||model.length>80)failure('Usa una placa ficticia LAB- y un modelo válido.');
   const r=db.prepare('INSERT INTO vehicles(user_id,plate,model,category) VALUES(?,?,?,?)').run(u.id,plate,model,'Liviano');event(u.id,'vehicle_created',`vehicle:${r.lastInsertRowid}`);return send({id:Number(r.lastInsertRowid)},201);
  }
  const vehicleMatch=path.match(/^\/api\/vehicles\/(\d+)$/);
  if(vehicleMatch&&method==='GET'){
   const u=authenticated();const v=db.prepare('SELECT v.*,u.name AS owner,u.email FROM vehicles v JOIN users u ON u.id=v.user_id WHERE v.id=?').get(Number(vehicleMatch[1]));
   if(!v)failure('Vehículo no encontrado.',404);
   // VP-01: owner check absent in training mode.
   if(!vulnerable&&v.user_id!==u.id&&!['operator','admin'].includes(u.role))failure('No puedes consultar este vehículo.',403);
   return send(v);
  }
  if(path==='/api/profile'&&method==='PATCH'){
   const u=authenticated();const b=await readBody(req);const name=String(b.name??u.name).trim();if(name.length<2||name.length>100)failure('Nombre inválido.');
   // VP-02: role from client is mass-assigned only in the exercise branch.
   const role=vulnerable?String(b.role??u.role):u.role;
   if(!['holder','operator','admin'].includes(role))failure('Perfil inválido.');
   db.prepare('UPDATE users SET name=?,role=? WHERE id=?').run(name,role,u.id);event(u.id,'profile_updated',`user:${u.id}`);return send({user:publicUser(user())});
  }
  if(path==='/api/topups'&&method==='POST'){
   const u=authenticated();const b=await readBody(req);const amount=Number(b.amount_cents);
   if(!Number.isSafeInteger(amount)||amount<1000||amount>50000)failure('Recarga ficticia entre Bs 10 y Bs 500.');
   db.exec('BEGIN IMMEDIATE');try{db.prepare('UPDATE users SET balance_cents=balance_cents+? WHERE id=?').run(amount,u.id);db.prepare('INSERT INTO ledger(user_id,amount_cents,kind,reference,created_at) VALUES(?,?,?,?,?)').run(u.id,amount,'recarga',randomBytes(8).toString('hex'),new Date().toISOString());event(u.id,'simulated_topup',`user:${u.id}`);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
   return send({user:publicUser(user())},201);
  }
  if(path==='/api/crossings'&&method==='GET'){
   const u=authenticated();return send({items:db.prepare('SELECT c.*,v.plate FROM crossings c JOIN vehicles v ON v.id=c.vehicle_id WHERE c.user_id=? ORDER BY c.id DESC').all(u.id)});
  }
  if(path==='/api/crossings'&&method==='POST'){
   const u=authenticated();const b=await readBody(req);
   // VP-05: holder can act as operator in the local vulnerable baseline.
   if(!vulnerable&&!['operator','admin'].includes(u.role))failure('Se requiere un operador.',403);
   const v=db.prepare('SELECT * FROM vehicles WHERE id=?').get(Number(b.vehicle_id));if(!v)failure('Vehículo no encontrado.',404);
   const eventId=String(b.event_id||'');const station=String(b.station||'Achica Arriba');
   if(!/^[A-Za-z0-9_-]{3,80}$/.test(eventId)||station.length>80)failure('Identificador de paso inválido.');
   if(!vulnerable){const prior=db.prepare('SELECT * FROM crossings WHERE event_id=?').get(eventId);if(prior){if(prior.vehicle_id!==v.id||prior.station!==station)failure('El evento pertenece a otro paso.',409);return send({...prior,replayed:true});}}
   const tariff=db.prepare('SELECT * FROM tariffs WHERE category=?').get(v.category);
   // VP-03: client tariff overrides official tariff in vulnerable mode.
   const charge=vulnerable?Number(b.price_cents??tariff.price_cents):tariff.price_cents;
   if(!Number.isSafeInteger(charge)||charge<0||charge>100000)failure('Importe inválido.');
   db.exec('BEGIN IMMEDIATE');
   try{
    const result=db.prepare('UPDATE users SET balance_cents=balance_cents-? WHERE id=? AND balance_cents>=?').run(charge,v.user_id,charge);if(!result.changes)failure('Saldo insuficiente.',409);
    // VP-04: duplicated event IDs are accepted only by the vulnerable schema.
    const r=db.prepare('INSERT INTO crossings(event_id,vehicle_id,user_id,station,charged_cents,created_at) VALUES(?,?,?,?,?,?)').run(eventId,v.id,v.user_id,station,charge,new Date().toISOString());
    db.prepare('INSERT INTO ledger(user_id,amount_cents,kind,reference,created_at) VALUES(?,?,?,?,?)').run(v.user_id,-charge,'paso',eventId,new Date().toISOString());event(u.id,'crossing_registered',`crossing:${r.lastInsertRowid}`);db.exec('COMMIT');return send({id:Number(r.lastInsertRowid),event_id:eventId,charged_cents:charge},201);
   }catch(e){db.exec('ROLLBACK');throw e;}
  }
  if(path==='/api/ledger'&&method==='GET'){const u=authenticated();return send({items:db.prepare('SELECT * FROM ledger WHERE user_id=? ORDER BY id DESC').all(u.id)});}
  if(path==='/api/report.csv'&&method==='GET'){
   const u=authenticated();const rows=db.prepare('SELECT c.event_id,c.station,c.charged_cents,v.plate,u.name FROM crossings c JOIN vehicles v ON v.id=c.vehicle_id JOIN users u ON u.id=c.user_id WHERE c.user_id=?').all(u.id);
   const text=[['Evento','Estación','Centavos BOB','Placa','Titular'],...rows.map(r=>Object.values(r))].map(r=>r.map(csvCell).join(',')).join('\r\n');res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="viapass-movimientos.csv"'});return res.end(text);
  }
  if(path==='/api/admin'&&method==='GET'){const u=authenticated();if(u.role!=='admin')failure('Acceso de administración requerido.',403);return send({items:db.prepare('SELECT id,name,email,role,balance_cents FROM users').all()});}
  if(path==='/api/events'&&method==='GET'){const u=authenticated();if(u.role!=='admin')failure('Acceso de administración requerido.',403);return send({items:db.prepare('SELECT * FROM audit_events ORDER BY id DESC LIMIT 100').all()});}
  if(path==='/api/debug'&&method==='GET'){if(!vulnerable)failure('Ruta no disponible.',404);return send({settings:{provider:'LOCAL-SQLITE',token:'SYNTHETIC-NOT-A-SECRET'},schema:db.prepare("SELECT name,sql FROM sqlite_master WHERE type='table'").all()});}
  if(path.startsWith('/api/'))failure('Recurso no encontrado.',404);
  if(!['GET','HEAD'].includes(method))failure('Método no permitido.',405);
  const file=resolve(webroot,'.'+(path==='/'?'/index.html':decodeURIComponent(path)));
  if(!file.startsWith(webroot+sep))failure('Recurso no encontrado.',404);
  let real;try{real=realpathSync(file);if(!statSync(real).isFile())failure('Recurso no encontrado.',404);}catch{failure('Recurso no encontrado.',404);}
  if(!real.startsWith(webroot+sep))failure('Recurso no encontrado.',404);
  const type={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml'}[extname(real)];if(!type)failure('Recurso no encontrado.',404);
  res.writeHead(200,{'Content-Type':type});res.end(method==='HEAD'?'':readFileSync(real));
 }catch(e){if(!res.headersSent)send({error:e.status?e.message:vulnerable?e.message:'No se pudo completar la operación.'},e.status||500);else res.end();}
});
server.listen(Number(process.env.PORT||8082),host,()=>console.log(`VíaPass ${vulnerable?'vulnerable':'secure'}: http://127.0.0.1:${server.address().port}`));
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>server.close(()=>{db.close();process.exit(0);}));
