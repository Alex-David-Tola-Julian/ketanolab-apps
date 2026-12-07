import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdtempSync,mkdirSync,existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const php=process.env.PHP_BIN||(process.platform==='win32'&&existsSync('C:/xampp/php/php.exe')?'C:/xampp/php/php.exe':'php');
async function freePort(){return new Promise((r,j)=>{const s=createServer();s.on('error',j);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>r(p));});});}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
class Client{
 constructor(base){this.base=base;this.cookie='';this.csrf='';}
 async call(path,method='GET',body,options={}){
  const headers={'Content-Type':'application/json',Cookie:this.cookie,...(options.noCsrf?{}:{'X-CSRF-Token':this.csrf}),...options.headers};
  const res=await fetch(this.base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'});
  const cookie=res.headers.getSetCookie?.()[0];if(cookie)this.cookie=cookie.split(';')[0];
  const text=await res.text();let data;try{data=JSON.parse(text);}catch{data=text;}if(data?.csrf)this.csrf=data.csrf;
  return {status:res.status,data,text,headers:res.headers};
 }
 async login(email='lucia@example.test'){await this.call('/api/session');const r=await this.call('/api/login','POST',{email,password:'Practica-2026!'});assert.equal(r.status,200,r.text);return r;}
}
async function start(app,mode,t){
 const port=await freePort();mkdirSync(resolve(root,'runtime/tests'),{recursive:true});const dir=mkdtempSync(resolve(root,'runtime/tests',`${app}-${mode}-`));
 const env={...process.env,LAB_MODE:mode,LAB_ALLOW_VULNERABLE:'1',LAB_DB_PATH:resolve(dir,'app.sqlite'),PORT:String(port)};delete env.VERCEL;delete env.NODE_ENV;delete env.LAB_CONTAINER;
 const args=app==='chiqui'?['-S',`127.0.0.1:${port}`,'-t','apps/chiqui-market/public','apps/chiqui-market/router.php']:['apps/viapass/server.mjs'];
 let logs='';const child=spawn(app==='chiqui'?php:process.execPath,args,{cwd:root,env,stdio:['ignore','pipe','pipe']});child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);let error;child.on('error',e=>error=e);
 t.after(async()=>{child.kill();await Promise.race([new Promise(r=>child.once('exit',r)),delay(1500)]);});
 const base=`http://127.0.0.1:${port}`;
 for(let i=0;i<80;i++){if(error)throw error;if(child.exitCode!==null)throw new Error(logs);try{const r=await fetch(base+'/api/health');if(r.ok)return {base,client:new Client(base),dir};}catch{}await delay(100);}
 throw new Error('El servidor no arrancó: '+logs);
}
for(const mode of ['vulnerable','secure']){
 test(`Chiqui Market ${mode}: recorridos y contraste de controles`,async t=>{
  const {base,client}=await start('chiqui',mode,t);const insecure=mode==='vulnerable';
  await t.test('datos sintéticos, catálogo y documentos fuera de la raíz web',async()=>{const r=await client.call('/api/products');assert.equal(r.data.items.length,12);assert.equal((await client.call('/src/app.php')).status,404);assert.equal((await client.call('/database/schema.sql')).status,404);});
  await t.test('CM-07 reporte sin autenticación',async()=>{assert.equal((await client.call('/api/reports')).status,insecure?200:403);});
  await t.test('CM-01 autenticación concatenada frente a parámetros',async()=>{const c=new Client(base);await c.call('/api/session');const r=await c.call('/api/login','POST',{email:"' OR 1=1 -- ",password:'incorrecta'});assert.equal(r.status,insecure?200:401);});
  await client.login();
  await t.test('CM-02 pedido de otro comprador',async()=>{assert.equal((await client.call('/api/orders/1002')).status,insecure?200:403);assert.equal((await client.call('/api/orders/1001')).status,200);});
  await t.test('CM-04 precio manipulado y descuento de inventario',async()=>{const r=await client.call('/api/checkout','POST',{items:[{id:1,quantity:1,price_cents:1}]});assert.equal(r.status,201,r.text);assert.equal(r.data.total_cents,insecure?1:6500);const p=await client.call('/api/products');assert.equal(p.data.items.find(p=>p.id===1).stock,17);});
  await t.test('CM-03 reseña persistida y política de representación',async()=>{const body='<img src=x onerror="document.body.dataset.auditProof=\'cm03\'">';assert.equal((await client.call('/api/reviews','POST',{product_id:1,body})).status,201);const r=await client.call('/api/reviews');assert.equal(r.data.items[0].body,body);assert.equal(r.data.render_html,insecure);});
  await t.test('CM-05 modificación por navegación GET',async()=>{assert.equal((await client.call('/api/profile/email?email=cambio%40example.test')).status,insecure?200:405);});
  await t.test('token CSRF y validación de cantidad',async()=>{const r=await client.call('/api/profile','PATCH',{name:'Sin token'}, {noCsrf:true});assert.equal(r.status,insecure?200:403);assert.equal((await client.call('/api/checkout','POST',{items:[{id:1,quantity:-1}]})).status,409);});
  await t.test('CM-06 depuración y CM-08 cabeceras',async()=>{assert.equal((await client.call('/api/debug')).status,insecure?200:404);const r=await client.call('/');assert.equal(r.headers.has('content-security-policy'),!insecure);});
  await t.test('salida y acceso revocado a pedidos',async()=>{await client.call('/api/logout','POST',{});assert.equal((await client.call('/api/orders')).status,401);});
 });
 test(`VíaPass ${mode}: operación y contraste de controles`,async t=>{
  const {base,client}=await start('viapass',mode,t);const insecure=mode==='vulnerable';await client.login();
  await t.test('VP-01 vehículo de otro titular',async()=>{assert.equal((await client.call('/api/vehicles/201')).status,insecure?200:403);assert.equal((await client.call('/api/vehicles')).data.items.length,2);});
  await t.test('recarga, vehículo y registros propios',async()=>{assert.equal((await client.call('/api/topups','POST',{amount_cents:5000})).data.user.balance_cents,17500);assert.equal((await client.call('/api/vehicles','POST',{plate:'LAB-303',model:'Suzuki Swift'})).status,201);assert.equal((await client.call('/api/vehicles')).data.items.length,3);assert.equal((await client.call('/api/ledger')).data.items[0].amount_cents,5000);});
  await t.test('VP-05 separación titular/operador',async()=>{const r=await client.call('/api/crossings','POST',{vehicle_id:101,event_id:'TITULAR-01'});assert.equal(r.status,insecure?201:403);});
  const operator=new Client(base);await operator.login('operador@example.test');
  await t.test('VP-03 tarifa calculada en servidor',async()=>{const r=await operator.call('/api/crossings','POST',{vehicle_id:101,event_id:'TARIFA-01',price_cents:1});assert.equal(r.status,201,r.text);assert.equal(r.data.charged_cents,insecure?1:800);});
  await t.test('VP-04 repetición del mismo evento y cargo único',async()=>{const before=(await client.call('/api/session')).data.user.balance_cents;const body={vehicle_id:101,event_id:'REPLAY-01'};const a=await operator.call('/api/crossings','POST',body);const b=await operator.call('/api/crossings','POST',body);assert.equal(a.status,201);assert.equal(b.status,insecure?201:200);const after=(await client.call('/api/session')).data.user.balance_cents;assert.equal(before-after,insecure?1600:800);});
  await t.test('VP-02 elevación por asignación de atributos',async()=>{const r=await client.call('/api/profile','PATCH',{name:'Lucía Demo',role:'admin'});assert.equal(r.data.user.role,insecure?'admin':'holder');assert.equal((await client.call('/api/admin')).status,insecure?200:403);});
  await t.test('VP-06 neutralización de fórmulas CSV',async()=>{await client.call('/api/profile','PATCH',{name:'=1+1'});const r=await client.call('/api/report.csv');assert.equal(r.status,200);assert.equal(r.text.includes('"=1+1"'),insecure);assert.equal(r.text.includes('"\'=1+1"'),!insecure);});
  await t.test('VP-07 depuración, VP-08 cabeceras y token CSRF',async()=>{assert.equal((await client.call('/api/debug')).status,insecure?200:404);assert.equal((await client.call('/')).headers.has('content-security-policy'),!insecure);assert.equal((await client.call('/api/topups','POST',{amount_cents:1000},{noCsrf:true})).status,insecure?201:403);});
  await t.test('controles de importe y archivos privados',async()=>{assert.equal((await client.call('/api/topups','POST',{amount_cents:-100})).status,400);assert.equal((await client.call('/database/schema.sql')).status,404);});
 });
}
test('el runtime vulnerable no inicia sin activación explícita',async()=>{
 const {spawnSync}=await import('node:child_process');const env={...process.env,LAB_MODE:'vulnerable',LAB_ALLOW_VULNERABLE:'0',LAB_DB_PATH:resolve(root,'runtime/tests/guard.sqlite')};delete env.VERCEL;delete env.NODE_ENV;
 const result=spawnSync(process.execPath,['apps/viapass/server.mjs'],{cwd:root,env,encoding:'utf8',timeout:5000});assert.notEqual(result.status,0);assert.match(result.stderr,/Activación explícita/);
});
test('la vista pública solo contiene archivos estáticos y no mezcla el backend',async()=>{
 const {spawnSync}=await import('node:child_process');const result=spawnSync(process.execPath,['scripts/build-preview.mjs'],{cwd:root,encoding:'utf8'});assert.equal(result.status,0,result.stderr);
 const walk=(dir)=>{const {readdirSync,statSync}=requireFs;return readdirSync(dir).flatMap(n=>statSync(resolve(dir,n)).isDirectory()?walk(resolve(dir,n)):[resolve(dir,n)]);};
 const files=walk(resolve(root,'dist'));assert.ok(files.length>20);for(const file of files)assert.ok(!/\.(php|sqlite|sql)$|server\.mjs$/.test(file),file);
 assert.match(readFileSync(resolve(root,'dist/chiqui-market/index.html'),'utf8'),/data-preview="true"/);
});
import * as requireFs from 'node:fs';
