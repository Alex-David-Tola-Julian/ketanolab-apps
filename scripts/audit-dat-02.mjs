import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {mkdirSync,existsSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {resolve,relative} from 'node:path';
import {DatabaseSync} from 'node:sqlite';

if(process.argv[2]!=='--execute')throw new Error('Ejecuta npm run audit:dat02 desde la raíz para iniciar LC-DAT-02 local.');
const root=process.cwd();
assert.ok(existsSync(resolve(root,'docs/auditoria/03_EQUIPO_Y_PROGRAMAS.md')),'Ejecutar desde la raíz del proyecto.');
if(process.env.VERCEL||process.env.NODE_ENV==='production')throw new Error('Auditoría exclusivamente local.');
const paper='LC-DAT-02';
const started=new Date().toISOString();
const run=started.replaceAll(/[:.]/g,'-');
const output=resolve(root,'artifacts',paper,run);
const work=resolve(root,'runtime/audit',paper,run);
mkdirSync(output,{recursive:true});mkdirSync(work,{recursive:true});
const php=process.env.PHP_BIN||resolve(root,'runtime/tools/php/php.exe');
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const local=file=>relative(root,file).replaceAll('\\','/');
const records=[];const cases=[];const preparation=[];const originals=[];
const sourceNames=['README.md','package.json','scripts/php.mjs','scripts/lab.mjs','scripts/check.mjs','scripts/baseline.mjs','scripts/audit-dat-01.mjs','tests/labs.test.mjs','apps/chiqui-market/src/app.php','apps/chiqui-market/router.php','apps/chiqui-market/database/schema.sql','apps/viapass/server.mjs','apps/viapass/src/database.mjs','apps/viapass/database/schema.sql','docs/auditoria/03_EQUIPO_Y_PROGRAMAS.md','docs/auditoria/01_CRITERIOS_Y_ALCANCE.md','docs/auditoria/plantillas/PAPEL_DE_TRABAJO.md'];
const sources=sourceNames.map(file=>({file,sha256:hash(resolve(root,file))}));
const git=args=>{const r=spawnSync('git',args,{cwd:root,encoding:'utf8'});if(r.status!==0)throw new Error(r.stderr);return r.stdout.trim();};
const commit=git(['rev-parse','HEAD']);
const author='Codex, asistencia técnica para Jhamil Calixto Mamani Quea';
function save(name,value,system='LAB-A/LAB-B',mode='ambos'){
 const path=resolve(output,name);writeFileSync(path,typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');
 const entry={code:`EV-DAT-02-${String(records.length+1).padStart(3,'0')}`,file:local(path),sha256:hash(path),system,mode,description:name};records.push(entry);return entry;
}
const redact=value=>Array.isArray(value)?value.map(redact):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,/cookie|csrf|password|token/i.test(k)?'[omitido]':redact(v)])):value;
class Client{
 constructor(base){this.base=base;this.cookie='';this.csrf='';this.identity=null;}
 async call(path,method='GET',body){
  const response=await fetch(this.base+path,{method,redirect:'manual',signal:AbortSignal.timeout(5000),headers:{'Content-Type':'application/json',Cookie:this.cookie,'X-CSRF-Token':this.csrf},body:body===undefined?undefined:JSON.stringify(body)});
  const cookie=response.headers.getSetCookie?.()[0];if(cookie)this.cookie=cookie.split(';')[0];
  const text=await response.text();let data;try{data=JSON.parse(text);}catch{data=text;}
  if(data?.csrf)this.csrf=data.csrf;
  return {status:response.status,data,headers:{'content-type':response.headers.get('content-type'),'x-lab-system':response.headers.get('x-lab-system')}};
 }
 async login(email){await this.call('/api/session');const response=await this.call('/api/login','POST',{email,password:'Practica-2026!'});assert.equal(response.status,200);this.identity={id:response.data.user.id,email,role:response.data.user.role};}
 async logout(){await this.call('/api/logout','POST',{});this.cookie='';this.csrf='';}
}
function snapshot(app,path){
 const db=new DatabaseSync(path,{readOnly:true});
 const sql=app==='chiqui'?{
  products:'SELECT id,price_cents,stock FROM products ORDER BY id',
  orders:'SELECT id,user_id,total_cents,status,created_at FROM orders ORDER BY id',
  order_items:'SELECT id,order_id,product_id,quantity,price_cents FROM order_items ORDER BY id',
  order_reconciliation:'SELECT o.id,o.total_cents,COALESCE(SUM(i.quantity*i.price_cents),0) AS lines_cents,o.total_cents-COALESCE(SUM(i.quantity*i.price_cents),0) AS difference_cents FROM orders o LEFT JOIN order_items i ON i.order_id=o.id GROUP BY o.id ORDER BY o.id',
  events:'SELECT id,actor_id,action,resource,created_at FROM audit_events ORDER BY id'
 }:{
  accounts:'SELECT id,role,balance_cents FROM users ORDER BY id',
  ledger:'SELECT id,user_id,amount_cents,kind,reference,created_at FROM ledger ORDER BY id',
  crossings:'SELECT id,event_id,vehicle_id,user_id,station,charged_cents,created_at FROM crossings ORDER BY id',
  tariffs:'SELECT id,category,price_cents FROM tariffs ORDER BY id',
  vehicles:'SELECT id,user_id,category FROM vehicles ORDER BY id',
  balance_reconciliation:'SELECT u.id,u.balance_cents,COALESCE(SUM(l.amount_cents),0) AS ledger_cents,u.balance_cents-COALESCE(SUM(l.amount_cents),0) AS difference_cents FROM users u LEFT JOIN ledger l ON l.user_id=u.id GROUP BY u.id ORDER BY u.id',
  crossing_reconciliation:"SELECT c.id,c.event_id,c.user_id,c.charged_cents,COUNT(l.id) AS movement_count,COALESCE(SUM(l.amount_cents),0) AS ledger_charge_cents FROM crossings c LEFT JOIN ledger l ON l.user_id=c.user_id AND l.reference=c.event_id AND l.kind='paso' GROUP BY c.id ORDER BY c.id",
  events:'SELECT id,actor_id,action,resource,created_at FROM audit_events ORDER BY id'
 };
 const data=Object.fromEntries(Object.entries(sql).map(([key,query])=>[key,db.prepare(query).all()]));
 const integrity=db.prepare('PRAGMA integrity_check').all();const fk=db.prepare('PRAGMA foreign_key_check').all();db.close();
 return {captured_at:new Date().toISOString(),queries:sql,data,logical_sha256:digest(data),integrity,foreign_key_exceptions:fk};
}
const check=(name,expected,observed)=>({name,expected,observed,satisfactory:JSON.stringify(expected)===JSON.stringify(observed)});
const stock=(state,id)=>state.data.products.find(p=>p.id===id).stock;
const balance=state=>state.data.accounts.find(a=>a.id===1).balance_cents;
const count=(state,table)=>state.data[table].length;
function reconcile(app,state){
 assert.ok(state.integrity.every(row=>row.integrity_check==='ok'));
 assert.equal(state.foreign_key_exceptions.length,0);
 if(app==='chiqui'){assert.ok(state.data.products.every(p=>p.stock>=0));assert.ok(state.data.order_reconciliation.every(o=>o.difference_cents===0));}
 else{assert.ok(state.data.accounts.every(a=>a.balance_cents>=0));assert.ok(state.data.balance_reconciliation.every(a=>a.difference_cents===0));assert.ok(state.data.crossing_reconciliation.every(c=>c.movement_count===1&&c.ledger_charge_cents===-c.charged_cents));}
}
async function executeCase({app,mode,path,client,id,title,body,endpoint,evaluate,expectedStatus}){
 const before=snapshot(app,path);
 const response=await client.call(endpoint,'POST',body);
 const after=snapshot(app,path);reconcile(app,after);
 const evaluation=evaluate(before,after,response);
 evaluation.checks.unshift(check('HTTP',expectedStatus,response.status));
 const record={paper,case:id,system:app==='chiqui'?'LAB-A':'LAB-B',mode,title,executed_at:new Date().toISOString(),actor:client.identity,
  result:{...evaluation.summary,checks:evaluation.checks,conforms_to_expected_training_behavior:evaluation.checks.every(c=>c.satisfactory)},
  request:{method:'POST',url:client.base+endpoint,body,authenticated:true,csrf:'gestionado en memoria; omitido'},response:{status:response.status,headers:response.headers,body:redact(response.data)},before,after,
  limits:'Datos sintéticos en copia aislada. Estado esperado del laboratorio no equivale a control satisfactorio cuando se reproduce CM-04.'};
 const entry=save(`${record.system}-${mode}-${id}.json`,record,record.system,mode);record.evidence_code=entry.code;record.evidence_file=entry.file;cases.push(record);
 console.log(`${record.system}/${mode}/${id}: HTTP ${response.status}; ${record.result.conforms_to_expected_training_behavior?'resultado esperado':'revisar'}`);
 return record;
}
async function freePort(port){const server=createServer();await new Promise((ok,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',ok);});await new Promise(ok=>server.close(ok));}
async function start(app,mode,path,port){
 await freePort(port);
 const env={...process.env,LAB_MODE:mode,LAB_ALLOW_VULNERABLE:mode==='vulnerable'?'1':'0',LAB_DB_PATH:path,PORT:String(port)};delete env.LAB_CONTAINER;
 const args=app==='chiqui'?['-S',`127.0.0.1:${port}`,'-t','apps/chiqui-market/public','apps/chiqui-market/router.php']:['apps/viapass/server.mjs'];
 const child=spawn(app==='chiqui'?php:process.execPath,args,{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
 let logs='',error;child.stdout.on('data',data=>logs+=data);child.stderr.on('data',data=>logs+=data);child.on('error',e=>error=e);
 const base=`http://127.0.0.1:${port}`;
 try{for(let n=0;n<100;n++){if(error)throw error;if(child.exitCode!==null)throw new Error(logs);try{const response=await fetch(base+'/api/health',{signal:AbortSignal.timeout(1000)});if(response.ok){const health=await response.json();assert.equal(health.database,'ok');return {child,base,health,launch:{executable:app==='chiqui'?php:process.execPath,args,mode,database:local(path),host:'127.0.0.1',port}};}}catch{}await new Promise(ok=>setTimeout(ok,100));}throw new Error('Servidor no disponible: '+logs);}catch(e){child.kill();throw e;}
}
async function stop(child){if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited;}}
save('plan.json',{paper,started_at:started,responsible:'Jhamil Calixto Mamani Quea',technical_author:author,reviewer:'José Luis Gutiérrez Morales; pendiente',commit,working_tree_dirty:Boolean(git(['status','--porcelain'])),program:'Inventario, saldos, total de pedido y movimiento transaccional',criteria:['CTRL-DAT-02','CTRL-COD-02 (CM-04, referencia compartida con COD)'],sampling:'Cinco casos por aplicación y modo; veinte casos seleccionados. Preparación de saldo insuficiente mediante pasos legítimos con identificadores distintos.',exclusions:'No se repite event_id; VP-04 corresponde a LC-DAT-03. No se ensayan copias/restauración ni se modifica código.'});
save('fuentes.json',{captured_at:started,commit,files:sources,procedure:{file:local(resolve(root,'scripts/audit-dat-02.mjs')),sha256:hash(resolve(root,'scripts/audit-dat-02.mjs'))}});
const baseline=spawnSync(process.execPath,['scripts/baseline.mjs'],{cwd:root,encoding:'utf8'});assert.equal(baseline.status,0);save('baseline.json',JSON.parse(readFileSync(baseline.stdout.trim(),'utf8')));
copyFileSync(resolve(root,'scripts/audit-dat-02.mjs'),resolve(output,'procedimiento.mjs'));
records.push({code:'EV-DAT-02-004',file:local(resolve(output,'procedimiento.mjs')),sha256:hash(resolve(output,'procedimiento.mjs')),system:'LAB-A/LAB-B',mode:'ambos',description:'procedimiento.mjs'});

try{
 for(const mode of ['vulnerable','secure']){
  for(const app of ['chiqui','viapass']){
   const original=resolve(root,'runtime',mode,app+'.sqlite');assert.ok(existsSync(original));assert.ok(!existsSync(original+'-wal'),'Revisar WAL antes de copiar una base de trabajo.');
   const sourceHash=hash(original);originals.push({file:local(original),sha256:sourceHash});
   const path=resolve(work,mode,app+'.sqlite');mkdirSync(resolve(work,mode),{recursive:true});assert.ok(!existsSync(path));copyFileSync(original,path);assert.equal(hash(path),sourceHash);
   const port=(app==='chiqui'?8081:8082)+(mode==='secure'?100:0);
   const server=await start(app,mode,path,port);
   const client=new Client(server.base);let operator;
   try{
    const initial=snapshot(app,path);reconcile(app,initial);
    save(`${app}-${mode}-inicial.json`,{paper,system:app==='chiqui'?'LAB-A':'LAB-B',mode,original:{file:local(original),sha256:sourceHash},working_copy:local(path),launch:server.launch,health:server.health,state:initial},app==='chiqui'?'LAB-A':'LAB-B',mode);
    await client.login('lucia@example.test');
    if(app==='chiqui'){
     const products=initial.data.products;const p1=products.find(p=>p.id===1),p2=products.find(p=>p.id===2),p3=products.find(p=>p.id===3);
     assert.ok(p1.stock>=4&&p2.stock>=1&&p3.stock<20&&p3.stock>=0);
     const common={app,mode,path,client,endpoint:'/api/checkout'};
     await executeCase({...common,id:'A01',title:'Compra válida de dos líneas',expectedStatus:201,body:{items:[{id:1,quantity:2,price_cents:p1.price_cents},{id:2,quantity:1,price_cents:p2.price_cents}]},evaluate:(before,after,response)=>{
      const expected=2*p1.price_cents+p2.price_cents;const order=after.data.orders.find(o=>o.id===response.data.id);const items=after.data.order_items.filter(i=>i.order_id===response.data.id);
      return {summary:{order_id:response.data.id,expected_total_cents:expected,recorded_total_cents:order?.total_cents,product_1_stock_before:stock(before,1),product_1_stock_after:stock(after,1),product_2_stock_before:stock(before,2),product_2_stock_after:stock(after,2),new_order_lines:items.length},checks:[check('Total registrado',expected,order?.total_cents),check('Pedido completo',1,count(after,'orders')-count(before,'orders')),check('Dos líneas',2,items.length),check('Existencias producto 1',stock(before,1)-2,stock(after,1)),check('Existencias producto 2',stock(before,2)-1,stock(after,2))]};
     }});
     await executeCase({...common,id:'A02',title:'CM-04: precio enviado de un centavo',expectedStatus:201,body:{items:[{id:1,quantity:1,price_cents:1}]},evaluate:(before,after,response)=>{
      const order=after.data.orders.find(o=>o.id===response.data.id);const line=after.data.order_items.find(i=>i.order_id===response.data.id);const expected=mode==='vulnerable'?1:p1.price_cents;
      return {summary:{scenario:'CM-04',catalog_price_cents:p1.price_cents,client_price_cents:1,recorded_total_cents:order?.total_cents,recorded_line_price_cents:line?.price_cents,undervaluation_against_catalog_cents:p1.price_cents-order?.total_cents,product_1_stock_before:stock(before,1),product_1_stock_after:stock(after,1),control_satisfactory:mode==='secure'&&order?.total_cents===p1.price_cents},checks:[check('Contraste previsto del escenario',expected,order?.total_cents),check('Precio de detalle',expected,line?.price_cents),check('Descuento de una unidad',stock(before,1)-1,stock(after,1)),check('Nuevo pedido',1,count(after,'orders')-count(before,'orders'))]};
     }});
     await executeCase({...common,id:'A03',title:'Reversión de pedido al fallar la segunda línea por falta de existencias',expectedStatus:409,body:{items:[{id:1,quantity:1,price_cents:p1.price_cents},{id:3,quantity:p3.stock+1,price_cents:p3.price_cents}]},evaluate:(before,after)=>({summary:{product_1_stock_before:stock(before,1),product_1_stock_after:stock(after,1),product_3_stock_before:stock(before,3),product_3_stock_after:stock(after,3),new_orders:count(after,'orders')-count(before,'orders'),new_lines:count(after,'order_items')-count(before,'order_items'),state_unchanged:before.logical_sha256===after.logical_sha256,rollback_observed:true},checks:[check('Estado íntegro anterior/posterior',before.logical_sha256,after.logical_sha256),check('Sin pedido parcial',0,count(after,'orders')-count(before,'orders')),check('Sin líneas parciales',0,count(after,'order_items')-count(before,'order_items'))]})});
     for(const [id,quantity] of [['A04',0],['A05',1.5]])await executeCase({...common,id,title:'Cantidad inválida: '+quantity,expectedStatus:409,body:{items:[{id:1,quantity,price_cents:p1.price_cents}]},evaluate:(before,after)=>({summary:{quantity_sent:quantity,state_unchanged:before.logical_sha256===after.logical_sha256,new_orders:count(after,'orders')-count(before,'orders')},checks:[check('Sin cambios persistentes',before.logical_sha256,after.logical_sha256)]})});
    }else{
     operator=new Client(server.base);await operator.login('operador@example.test');
     const common={app,mode,path,client};
     const prefix='DAT02-'+(mode==='secure'?'S':'V')+'-'+Date.now();
     const tariff=initial.data.tariffs.find(t=>t.category==='Liviano').price_cents;
     await executeCase({...common,id:'B01',title:'Recarga ficticia válida y movimiento asociado',endpoint:'/api/topups',expectedStatus:201,body:{amount_cents:5000},evaluate:(before,after)=>({summary:{balance_before_cents:balance(before),topup_cents:5000,balance_after_cents:balance(after),ledger_sum_cents:after.data.balance_reconciliation.find(a=>a.id===1).ledger_cents,new_movements:count(after,'ledger')-count(before,'ledger')},checks:[check('Incremento de saldo',balance(before)+5000,balance(after)),check('Un movimiento',1,count(after,'ledger')-count(before,'ledger')),check('Importe de recarga',5000,after.data.ledger.at(-1).amount_cents)]})});
     await executeCase({...common,client:operator,id:'B02',title:'Paso válido: cargo y movimiento transaccional',endpoint:'/api/crossings',expectedStatus:201,body:{vehicle_id:101,event_id:prefix+'-VALID'},evaluate:(before,after,response)=>({summary:{balance_before_cents:balance(before),official_tariff_cents:tariff,charged_cents:response.data.charged_cents,balance_after_cents:balance(after),new_crossings:count(after,'crossings')-count(before,'crossings'),new_movements:count(after,'ledger')-count(before,'ledger'),movement_cents:after.data.ledger.at(-1).amount_cents},checks:[check('Descuento de tarifa',balance(before)-tariff,balance(after)),check('Un paso',1,count(after,'crossings')-count(before,'crossings')),check('Un movimiento',1,count(after,'ledger')-count(before,'ledger')),check('Cargo registrado',tariff,response.data.charged_cents),check('Débito del movimiento',-tariff,after.data.ledger.at(-1).amount_cents)]})});
     for(const [id,amount] of [['B03',-100],['B04',50001]])await executeCase({...common,id,title:'Recarga inválida: '+amount+' centavos',endpoint:'/api/topups',expectedStatus:400,body:{amount_cents:amount},evaluate:(before,after)=>({summary:{amount_sent_cents:amount,balance_before_cents:balance(before),balance_after_cents:balance(after),new_movements:count(after,'ledger')-count(before,'ledger'),state_unchanged:before.logical_sha256===after.logical_sha256},checks:[check('Sin cambios persistentes',before.logical_sha256,after.logical_sha256)]})});
     let current=snapshot(app,path);const drain=Math.floor(balance(current)/tariff);assert.ok(drain<100);
     const preparationSteps=[];
     for(let index=0;index<drain;index++){
      const before=balance(current);const body={vehicle_id:101,event_id:prefix+'-PREP-'+String(index+1).padStart(3,'0')};const response=await operator.call('/api/crossings','POST',body);assert.equal(response.status,201);
      current=snapshot(app,path);reconcile(app,current);assert.equal(balance(current),before-tariff);preparationSteps.push({step:index+1,request:body,response:redact(response.data),balance_before_cents:before,balance_after_cents:balance(current)});
     }
     preparation.push({mode,successful_distinct_events:preparationSteps.length,steps:preparationSteps});
     save(`LAB-B-${mode}-preparacion-saldo.json`,{paper,mode,purpose:'Alcanzar saldo menor que tarifa mediante operaciones legítimas con event_id distintos; no es prueba de repetición de evento.',steps:preparationSteps},'LAB-B',mode);
     await executeCase({...common,client:operator,id:'B05',title:'Paso rechazado por saldo insuficiente',endpoint:'/api/crossings',expectedStatus:409,body:{vehicle_id:101,event_id:prefix+'-NOFUNDS'},evaluate:(before,after)=>({summary:{balance_before_cents:balance(before),official_tariff_cents:tariff,balance_after_cents:balance(after),new_crossings:count(after,'crossings')-count(before,'crossings'),new_movements:count(after,'ledger')-count(before,'ledger'),state_unchanged:before.logical_sha256===after.logical_sha256,limit:'El rechazo se produce antes del débito efectivo; no se fuerza un fallo interno después de descontar saldo.'},checks:[check('Saldo inferior a tarifa',true,balance(before)<tariff),check('Sin cambios persistentes',before.logical_sha256,after.logical_sha256),check('Sin nuevo paso',0,count(after,'crossings')-count(before,'crossings')),check('Sin movimiento',0,count(after,'ledger')-count(before,'ledger'))]})});
    }
    await client.logout();if(operator)await operator.logout();
    const final=snapshot(app,path);reconcile(app,final);save(`${app}-${mode}-final.json`,{paper,mode,system:app==='chiqui'?'LAB-A':'LAB-B',state:final},app==='chiqui'?'LAB-A':'LAB-B',mode);
   }finally{await stop(server.child);}
  }
 }
 for(const source of sources)assert.equal(hash(resolve(root,source.file)),source.sha256,source.file);
 for(const original of originals)assert.equal(hash(resolve(root,original.file)),original.sha256,original.file);
 const deviations=cases.filter(c=>c.case==='A02'&&!c.result.control_satisfactory);
 const completed={paper,started_at:started,completed_at:new Date().toISOString(),responsible:'Jhamil Calixto Mamani Quea',technical_author:author,reviewer:'José Luis Gutiérrez Morales; revisión pendiente',commit,source_files_unchanged:sources.length,original_databases_unchanged:originals,working_databases:local(work),selected_cases:cases.length,cases_matching_expected_training_behavior:cases.filter(c=>c.result.conforms_to_expected_training_behavior).length,preparatory_distinct_crossings:preparation.reduce((n,p)=>n+p.successful_distinct_events,0),demonstrated_control_deviations:deviations.map(c=>({case:c.case,system:c.system,mode:c.mode,evidence_code:c.evidence_code,undervaluation_cents:c.result.undervaluation_against_catalog_cents})),cases:cases.map(c=>({case:c.case,system:c.system,mode:c.mode,title:c.title,evidence_code:c.evidence_code,file:c.evidence_file,status:c.response.status,expected_training_behavior:c.result.conforms_to_expected_training_behavior,summary:Object.fromEntries(Object.entries(c.result).filter(([key])=>!['checks','conforms_to_expected_training_behavior'].includes(key)))})),limitations:['Casos secuenciales; no se probó concurrencia.','En VíaPass no se forzó un fallo interno tras el débito.','No se repitió event_id; VP-04 queda en LC-DAT-03.','CM-04 reproduce un defecto intencional con importes ficticios, no un perjuicio real.']};
 save('resumen.json',completed);
 const csv=value=>'"'+String(value??'').replaceAll('"','""')+'"';
 const csvText=(header,rows)=>header.join(',')+'\n'+rows.map(row=>row.map(csv).join(',')).join('\n')+'\n';
 save('MATRIZ_PRUEBAS.csv',csvText(['papel','caso','sistema','modo','titulo','http','conforme_al_baseline','evidencia'],cases.map(c=>[paper,c.case,c.system,c.mode,c.title,c.response.status,c.result.conforms_to_expected_training_behavior,c.evidence_code])));
 save('CONSERVACION.json',{verified_at:new Date().toISOString(),source_files_unchanged:sources,original_databases_unchanged:originals,scope:'Solo operaciones de auditoría en copias aisladas; no se modifica código ni bases originales.'});
 const header=['codigo','papel','sistema','modo','commit','fecha_utc','autor','descripcion','archivo','sha256','custodia','revision'];
 const register=resolve(output,'REGISTRO_EVIDENCIA.csv');writeFileSync(register,csvText(header,records.map(r=>[r.code,paper,r.system,r.mode,commit,started,author,r.description,r.file,r.sha256,'Custodia local del equipo; fuera de Git','Pendiente'])));
 const mf=resolve(output,'manifest.json');writeFileSync(mf,JSON.stringify({paper,created_at:new Date().toISOString(),files:[...records.map(r=>({file:r.file,sha256:r.sha256})),{file:local(register),sha256:hash(register)}]},null,2)+'\n');writeFileSync(mf+'.sha256',hash(mf)+'\n');
 console.log('Casos seleccionados: '+cases.length+'; diferencias frente al comportamiento preparado: '+cases.filter(c=>!c.result.conforms_to_expected_training_behavior).length+'; desviaciones de control: '+deviations.length);
 console.log('Evidencia: '+local(output));
 if(cases.some(c=>!c.result.conforms_to_expected_training_behavior))process.exitCode=1;
}catch(error){save('ejecucion-incompleta.json',{paper,failed_at:new Date().toISOString(),error:error.message,completed_cases:cases.length});throw error;}
