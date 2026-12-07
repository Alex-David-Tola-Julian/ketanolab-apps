import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {mkdirSync,existsSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {resolve,relative} from 'node:path';
import {DatabaseSync} from 'node:sqlite';

if(process.argv[2]!=='--execute')throw new Error('Ejecuta npm run audit:dat03 desde la raíz para iniciar LC-DAT-03 local.');
const root=process.cwd(),paper='LC-DAT-03';
assert.ok(existsSync(resolve(root,'docs/auditoria/03_EQUIPO_Y_PROGRAMAS.md')));
if(process.env.VERCEL||process.env.NODE_ENV==='production')throw new Error('Auditoría exclusivamente local.');
const started=new Date().toISOString(),run=started.replaceAll(/[:.]/g,'-');
const output=resolve(root,'artifacts',paper,run),work=resolve(root,'runtime/audit',paper,run);
mkdirSync(output,{recursive:true});mkdirSync(work,{recursive:true});
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const local=path=>relative(root,path).replaceAll('\\','/');
const git=args=>{const result=spawnSync('git',args,{cwd:root,encoding:'utf8'});assert.equal(result.status,0);return result.stdout.trim();};
const commit=git(['rev-parse','HEAD']);
const author='Codex, asistencia técnica para Jhamil Calixto Mamani Quea';
const sourceNames=['README.md','package.json','scripts/php.mjs','scripts/lab.mjs','scripts/check.mjs','scripts/baseline.mjs','scripts/audit-dat-01.mjs','tests/labs.test.mjs','apps/chiqui-market/src/app.php','apps/chiqui-market/router.php','apps/chiqui-market/database/schema.sql','apps/viapass/server.mjs','apps/viapass/src/database.mjs','apps/viapass/database/schema.sql','docs/auditoria/03_EQUIPO_Y_PROGRAMAS.md','docs/auditoria/01_CRITERIOS_Y_ALCANCE.md','docs/auditoria/plantillas/PAPEL_DE_TRABAJO.md'];
const sources=sourceNames.map(file=>({file,sha256:hash(resolve(root,file))}));
const originals=['vulnerable','secure'].flatMap(mode=>['chiqui','viapass'].map(app=>({file:`runtime/${mode}/${app}.sqlite`,sha256:hash(resolve(root,'runtime',mode,app+'.sqlite'))})));
const records=[],cases=[],constraintProbes=[],finalStates=[];
function save(name,value,mode='ambos'){
 const path=resolve(output,name);writeFileSync(path,typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');
 const entry={code:`EV-DAT-03-${String(records.length+1).padStart(3,'0')}`,file:local(path),sha256:hash(path),system:'LAB-B',mode,description:name};records.push(entry);return entry;
}
const redact=value=>Array.isArray(value)?value.map(redact):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([key,item])=>[key,/cookie|csrf|password|token/i.test(key)?'[omitido]':redact(item)])):value;
class Client{
 constructor(base){this.base=base;this.cookie='';this.csrf='';}
 async call(path,method='GET',body){
  const response=await fetch(this.base+path,{method,redirect:'manual',signal:AbortSignal.timeout(5000),headers:{'Content-Type':'application/json',Cookie:this.cookie,'X-CSRF-Token':this.csrf},body:body===undefined?undefined:JSON.stringify(body)});
  const cookie=response.headers.getSetCookie?.()[0];if(cookie)this.cookie=cookie.split(';')[0];
  const data=await response.json();if(data.csrf)this.csrf=data.csrf;
  return {status:response.status,data};
 }
 async login(){await this.call('/api/session');const response=await this.call('/api/login','POST',{email:'operador@example.test',password:'Practica-2026!'});assert.equal(response.status,200);assert.equal(response.data.user.role,'operator');}
 async logout(){await this.call('/api/logout','POST',{});this.cookie='';this.csrf='';}
}
function snapshot(path){
 const db=new DatabaseSync(path,{readOnly:true});
 const queries={
  accounts:'SELECT id,role,balance_cents FROM users ORDER BY id',
  crossings:'SELECT id,event_id,vehicle_id,user_id,station,charged_cents,created_at FROM crossings ORDER BY id',
  ledger:'SELECT id,user_id,amount_cents,kind,reference,created_at FROM ledger ORDER BY id',
  tariffs:'SELECT id,category,price_cents FROM tariffs ORDER BY id',
  balance_reconciliation:'SELECT u.id,u.balance_cents,COALESCE(SUM(l.amount_cents),0) AS ledger_cents,u.balance_cents-COALESCE(SUM(l.amount_cents),0) AS difference_cents FROM users u LEFT JOIN ledger l ON l.user_id=u.id GROUP BY u.id ORDER BY u.id',
  event_reconciliation:"WITH c AS (SELECT event_id,user_id,COUNT(*) AS crossing_count,SUM(charged_cents) AS charged_cents FROM crossings GROUP BY event_id,user_id), l AS (SELECT reference AS event_id,user_id,COUNT(*) AS movement_count,SUM(amount_cents) AS amount_cents FROM ledger WHERE kind='paso' GROUP BY reference,user_id) SELECT c.*,COALESCE(l.movement_count,0) AS movement_count,COALESCE(l.amount_cents,0) AS ledger_cents,c.charged_cents+COALESCE(l.amount_cents,0) AS difference_cents FROM c LEFT JOIN l ON l.event_id=c.event_id AND l.user_id=c.user_id ORDER BY c.event_id,c.user_id",
  events:'SELECT id,actor_id,action,resource,created_at FROM audit_events ORDER BY id'
 };
 const data=Object.fromEntries(Object.entries(queries).map(([key,query])=>[key,db.prepare(query).all()]));
 const indexes=db.prepare('PRAGMA index_list(crossings)').all().map(index=>({...index,columns:db.prepare('PRAGMA index_info("'+index.name.replaceAll('"','""')+'")').all()}));
 const integrity=db.prepare('PRAGMA integrity_check').all(),fk=db.prepare('PRAGMA foreign_key_check').all();
 const sqlite=db.prepare('SELECT sqlite_version() AS version').get().version;db.close();
 return {captured_at:new Date().toISOString(),queries,data,logical_sha256:digest(data),indexes,sqlite,integrity,foreign_key_exceptions:fk};
}
function reconcile(state){
 assert.ok(state.integrity.every(row=>row.integrity_check==='ok'));assert.equal(state.foreign_key_exceptions.length,0);
 assert.ok(state.data.accounts.every(account=>account.balance_cents>=0));
 assert.ok(state.data.balance_reconciliation.every(row=>row.difference_cents===0));
 assert.ok(state.data.event_reconciliation.every(row=>row.difference_cents===0&&row.crossing_count===row.movement_count));
}
function metrics(state,event){
 const crossings=state.data.crossings.filter(c=>c.event_id===event),ledger=state.data.ledger.filter(l=>l.kind==='paso'&&l.reference===event);
 return {lucia_balance_cents:state.data.accounts.find(a=>a.id===1).balance_cents,mateo_balance_cents:state.data.accounts.find(a=>a.id===2).balance_cents,event_crossings:crossings.length,event_movements:ledger.length,event_charges_cents:crossings.reduce((n,c)=>n+c.charged_cents,0),event_debits_cents:-ledger.reduce((n,l)=>n+l.amount_cents,0)};
}
async function freePort(port){const socket=createServer();await new Promise((ok,no)=>{socket.once('error',no);socket.listen(port,'127.0.0.1',ok);});await new Promise(ok=>socket.close(ok));}
async function launch(mode,path){
 const port=mode==='vulnerable'?8082:8182;await freePort(port);
 const env={...process.env,LAB_MODE:mode,LAB_ALLOW_VULNERABLE:mode==='vulnerable'?'1':'0',LAB_DB_PATH:path,PORT:String(port)};delete env.LAB_CONTAINER;
 const child=spawn(process.execPath,['apps/viapass/server.mjs'],{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
 let error,logs='';child.on('error',e=>error=e);child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);
 const base=`http://127.0.0.1:${port}`;
 try{for(let attempt=0;attempt<100;attempt++){if(error)throw error;if(child.exitCode!==null)throw new Error(logs);try{const response=await fetch(base+'/api/health',{signal:AbortSignal.timeout(1000)});if(response.ok){const health=await response.json();assert.equal(health.database,'ok');return {child,base,health,port};}}catch{}await new Promise(ok=>setTimeout(ok,100));}throw new Error('No inició VíaPass.');}catch(e){child.kill();throw e;}
}
async function stop(child){if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited;}}
function constraintProbe(mode,path,eventId){
 const beforeHash=hash(path),db=new DatabaseSync(path,{enableForeignKeyConstraints:true});
 const indexPresent=Boolean(db.prepare('PRAGMA index_list(crossings)').all().find(i=>i.name==='unique_crossing_event'&&i.unique===1));
 const sql='INSERT INTO crossings(event_id,vehicle_id,user_id,station,charged_cents,created_at) SELECT event_id,vehicle_id,user_id,station,charged_cents,created_at FROM crossings WHERE event_id=? ORDER BY id LIMIT 1';
 let accepted=false,error=null,changes=0;
 db.exec('BEGIN');
 try{try{changes=db.prepare(sql).run(eventId).changes;accepted=true;}catch(e){error=e.message;}}finally{db.exec('ROLLBACK');db.close();}
 const afterHash=hash(path),expected=mode==='vulnerable'?'accepted':'rejected';
 assert.equal(beforeHash,afterHash);assert.equal(accepted,mode==='vulnerable');assert.equal(indexPresent,mode==='secure');
 if(mode==='secure')assert.match(error,/UNIQUE constraint failed: crossings.event_id/);
 const record={paper,system:'LAB-B',mode,executed_at:new Date().toISOString(),constraint_probe:{unique_event_index_present:indexPresent,expected,observed:accepted?'accepted':'rejected',changes_in_rolled_back_probe:changes,error,rollback_done:true,working_copy_unchanged:beforeHash===afterHash},sql,parameters:[eventId],database_sha256_before:beforeHash,database_sha256_after:afterHash,scope:'Prueba SQL directa sobre copia detenida; no es una nueva solicitud HTTP ni produce un cargo persistente.'};
 const entry=save(`LAB-B-${mode}-restriccion-unica.json`,record,mode);constraintProbes.push({...record,evidence_code:entry.code,file:entry.file});
}
save('plan.json',{paper,started_at:started,responsible:'Jhamil Calixto Mamani Quea',technical_author:author,reviewer:'José Luis Gutiérrez Morales; pendiente',commit,working_tree_dirty:Boolean(git(['status','--porcelain'])),program:'Repetición de paso, restricción única y diferencias de saldo',criteria:['CTRL-DAT-01','CTRL-DAT-02'],sampling:'Seis casos secuenciales por modo, doce solicitudes evaluadas, más dos pruebas SQL revertidas de unicidad. Solo LAB-B.',before_after:'Saldo de Lucía y Mateo; conteo de pasos y movimientos por event_id; cargos y débitos por evento; huella lógica antes y después.',limits:'No se prueba concurrencia ni caída entre escrituras. Las pruebas se ejecutan sobre dos copias aisladas; código y cuatro bases originales se conservan.'});
save('fuentes.json',{captured_at:started,commit,files:sources,procedure:{file:'scripts/audit-dat-03.mjs',sha256:hash(resolve(root,'scripts/audit-dat-03.mjs'))}});
const baseline=spawnSync(process.execPath,['scripts/baseline.mjs'],{cwd:root,encoding:'utf8'});assert.equal(baseline.status,0);save('baseline.json',JSON.parse(readFileSync(baseline.stdout.trim(),'utf8')));
copyFileSync(resolve(root,'scripts/audit-dat-03.mjs'),resolve(output,'procedimiento.mjs'));
records.push({code:'EV-DAT-03-004',file:local(resolve(output,'procedimiento.mjs')),sha256:hash(resolve(output,'procedimiento.mjs')),system:'LAB-B',mode:'ambos',description:'procedimiento.mjs'});

try{
 for(const mode of ['vulnerable','secure']){
  const source=resolve(root,'runtime',mode,'viapass.sqlite');assert.ok(!existsSync(source+'-wal'));
  const path=resolve(work,mode,'viapass.sqlite');mkdirSync(resolve(work,mode),{recursive:true});assert.ok(!existsSync(path));copyFileSync(source,path);assert.equal(hash(source),hash(path));
  const server=await launch(mode,path);const client=new Client(server.base);
  const prefix='DAT03-'+(mode==='secure'?'S':'V')+'-'+Date.now(),event1=prefix+'-E1',event2=prefix+'-E2';
  let initial,firstId;
  try{
   initial=snapshot(path);reconcile(initial);await client.login();
   save(`LAB-B-${mode}-inicial.json`,{paper,system:'LAB-B',mode,source:{file:local(source),sha256:hash(source)},working_copy:local(path),health:server.health,launch:{host:'127.0.0.1',port:server.port,mode,database:local(path)},event_keys:{event1,event2},state:initial},mode);
   const definitions=[
    {id:'P01',title:'Evento nuevo válido',body:{vehicle_id:101,event_id:event1,station:'Achica Arriba'},type:'new'},
    {id:'P02',title:'Segunda solicitud idéntica',body:{vehicle_id:101,event_id:event1,station:'Achica Arriba'},type:'replay'},
    {id:'P03',title:'Tercera solicitud idéntica',body:{vehicle_id:101,event_id:event1,station:'Achica Arriba'},type:'replay'},
    {id:'P04',title:'Mismo event_id con vehículo de otro titular',body:{vehicle_id:201,event_id:event1,station:'Achica Arriba'},type:'conflict'},
    {id:'P05',title:'Mismo event_id con otra estación',body:{vehicle_id:101,event_id:event1,station:'Patacamaya'},type:'conflict'},
    {id:'P06',title:'Evento distinto válido del mismo vehículo',body:{vehicle_id:101,event_id:event2,station:'Achica Arriba'},type:'new'}
   ];
   for(const definition of definitions){
    const before=snapshot(path),a=metrics(before,definition.body.event_id);
    const response=await client.call('/api/crossings','POST',definition.body);
    const after=snapshot(path),b=metrics(after,definition.body.event_id);reconcile(after);
    const delta=Object.fromEntries(Object.keys(a).map(key=>[key,b[key]-a[key]]));
    const expectedStatus=mode==='vulnerable'||definition.type==='new'?201:definition.type==='replay'?200:409;
    const expectedNew=mode==='vulnerable'||definition.type==='new'?1:0;
    if(definition.id==='P01')firstId=response.data.id;
    const unchanged=before.logical_sha256===after.logical_sha256;
    const sameId=definition.type==='replay'&&response.data.id===firstId;
    const branchMatches=response.status===expectedStatus&&delta.event_crossings===expectedNew&&delta.event_movements===expectedNew&&delta.event_charges_cents===800*expectedNew&&delta.event_debits_cents===800*expectedNew&&(expectedNew===1||unchanged)&&(mode==='vulnerable'||definition.type!=='replay'||sameId&&response.data.replayed===true);
    assert.ok(branchMatches,`${mode}/${definition.id}: comportamiento distinto al preparado.`);
    const controlSatisfactory=definition.type==='new'?expectedNew===1:mode==='secure'&&unchanged&&(definition.type!=='replay'||sameId);
    const record={paper,case:definition.id,system:'LAB-B',mode,title:definition.title,executed_at:new Date().toISOString(),actor:{email:'operador@example.test',role:'operator'},event_label:definition.id==='P06'?'E2':'E1',
     before_after:{before:a,after:b,delta},evaluation:{http_expected_for_training_mode:expectedStatus,http_observed:response.status,state_unchanged:unchanged,same_record_as_first:definition.type==='replay'?sameId:null,replayed_flag:response.data.replayed??false,new_crossings:delta.event_crossings,new_movements:delta.event_movements,charged_this_request_cents:delta.event_charges_cents,control_satisfactory:controlSatisfactory,matches_training_branch:branchMatches},
     request:{method:'POST',url:server.base+'/api/crossings',body:definition.body,authenticated:true,csrf:'gestionado en memoria; omitido'},response:{status:response.status,body:redact(response.data)},before,after,limits:'Datos sintéticos, solicitud secuencial y copia aislada; sin conclusiones de producción o concurrencia.'};
    const entry=save(`LAB-B-${mode}-${definition.id}.json`,record,mode);cases.push({...record,evidence_code:entry.code,file:entry.file});
    console.log(`${mode}/${definition.id}: HTTP ${response.status}; pasos nuevos=${delta.event_crossings}; cargo=${delta.event_charges_cents}; control=${controlSatisfactory?'satisfactorio':'desviación intencional'}`);
   }
   await client.logout();
  }finally{await stop(server.child);}
  constraintProbe(mode,path,event1);
  const final=snapshot(path);reconcile(final);
  const finalRecord={paper,system:'LAB-B',mode,executed_at:new Date().toISOString(),event_keys:{event1,event2},focus_events:{E1:metrics(final,event1),E2:metrics(final,event2)},state:final};
  const entry=save(`LAB-B-${mode}-final.json`,finalRecord,mode);finalStates.push({...finalRecord,evidence_code:entry.code,file:entry.file});
 }
 for(const entry of sources)assert.equal(hash(resolve(root,entry.file)),entry.sha256);
 for(const entry of originals)assert.equal(hash(resolve(root,entry.file)),entry.sha256);
 const summary={paper,started_at:started,completed_at:new Date().toISOString(),responsible:'Jhamil Calixto Mamani Quea',technical_author:author,reviewer:'José Luis Gutiérrez Morales; revisión pendiente',commit,source_files_unchanged:sources.length,original_databases_unchanged:originals,working_databases:local(work),http_cases:cases.length,sql_probes:constraintProbes.length,expected_training_cases:cases.filter(c=>c.evaluation.matches_training_branch).length,control_deviations:cases.filter(c=>!c.evaluation.control_satisfactory).map(c=>({case:c.case,mode:c.mode,charged_cents:c.evaluation.charged_this_request_cents,evidence_code:c.evidence_code})),cases:cases.map(c=>({case:c.case,mode:c.mode,title:c.title,event_label:c.event_label,evidence_code:c.evidence_code,file:c.file,before_after:c.before_after,evaluation:c.evaluation})),final_states:finalStates.map(s=>({mode:s.mode,evidence_code:s.evidence_code,file:s.file,event_keys:s.event_keys,focus_events:s.focus_events,balance_reconciliation:s.state.data.balance_reconciliation,event_reconciliation:s.state.data.event_reconciliation})),transactional_conclusion:'En los casos secuenciales corregidos, la repetición conserva registro y cargo únicos y las colisiones de datos no alteran el estado. Vulnerable mantiene conciliación aritmética pero acepta repetición y colisiones del identificador. No se acredita integridad de negocio por el solo cuadre del saldo.',limits:['No se prueba concurrencia ni caídas entre escrituras.','Los rechazos por conflicto ocurren antes del débito efectivo.','Las pruebas SQL se revierten sobre copias detenidas; no agregan cargos persistentes.','Los defectos del modo vulnerable son intencionales; no se emite un hallazgo firmado.']};
 save('resumen.json',summary);
 const csv=value=>'"'+String(value??'').replaceAll('"','""')+'"';
 const csvText=(header,rows)=>header.join(',')+'\n'+rows.map(row=>row.map(csv).join(',')).join('\n')+'\n';
 save('ANTES_DESPUES.csv',csvText(['papel','caso','modo','evento','metrica','antes','despues','diferencia','http','evidencia'],cases.flatMap(c=>Object.keys(c.before_after.before).map(key=>[paper,c.case,c.mode,c.event_label,key,c.before_after.before[key],c.before_after.after[key],c.before_after.delta[key],c.response.status,c.evidence_code]))));
 save('MATRIZ_PRUEBAS.csv',csvText(['papel','caso','modo','evento','http','nuevo_paso','nuevo_movimiento','cargo_centavos','estado_sin_cambios','mismo_registro','control_satisfactorio','evidencia'],cases.map(c=>[paper,c.case,c.mode,c.event_label,c.response.status,c.evaluation.new_crossings,c.evaluation.new_movements,c.evaluation.charged_this_request_cents,c.evaluation.state_unchanged,c.evaluation.same_record_as_first,c.evaluation.control_satisfactory,c.evidence_code])));
 save('CONSERVACION.json',{verified_at:new Date().toISOString(),source_files_unchanged:sources,original_databases_unchanged:originals,scope:'Código y originales conservados; solo VíaPass se prueba sobre dos copias aisladas.'});
 const register=resolve(output,'REGISTRO_EVIDENCIA.csv');writeFileSync(register,csvText(['codigo','papel','sistema','modo','commit','fecha_utc','autor','descripcion','archivo','sha256','custodia','revision'],records.map(r=>[r.code,paper,r.system,r.mode,commit,started,author,r.description,r.file,r.sha256,'Custodia local del equipo; fuera de Git','Pendiente'])));
 const mf=resolve(output,'manifest.json');writeFileSync(mf,JSON.stringify({paper,created_at:new Date().toISOString(),files:[...records.map(r=>({file:r.file,sha256:r.sha256})),{file:local(register),sha256:hash(register)}]},null,2)+'\n');writeFileSync(mf+'.sha256',hash(mf)+'\n');
 console.log(`Casos HTTP=${cases.length}; pruebas SQL=${constraintProbes.length}; código y cuatro originales sin cambios.`);
 console.log('Evidencia: '+local(output));
}catch(error){save('ejecucion-incompleta.json',{paper,failed_at:new Date().toISOString(),error:error.message,completed_http_cases:cases.length});throw error;}
