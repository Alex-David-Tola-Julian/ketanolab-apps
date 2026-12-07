import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,cpSync,readdirSync,existsSync} from 'node:fs';
import {createServer} from 'node:net';
import {resolve,relative,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {snapshot} from './audit-dat-snapshot.mjs';

if(process.argv[2]!=='--execute')throw new Error('Ejecuta npm run audit:dat05 desde la raíz para iniciar LC-DAT-05 local.');
const root=resolve(fileURLToPath(new URL('..',import.meta.url))),paper='LC-DAT-05';
if(process.env.VERCEL||process.env.NODE_ENV==='production')throw new Error('Solo laboratorio local.');
const started=new Date().toISOString(),stamp=started.replaceAll(/[:.]/g,'-');
const out=resolve(root,'artifacts',paper,stamp),sandbox=resolve(root,'runtime/audit',paper,stamp,'entorno');
mkdirSync(out,{recursive:true});mkdirSync(sandbox,{recursive:true});mkdirSync(resolve(out,'estados'),{recursive:true});
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const rel=path=>relative(root,path).replaceAll('\\','/');
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const dat04=readdirSync(resolve(root,'artifacts/LC-DAT-04')).filter(d=>existsSync(resolve(root,'artifacts/LC-DAT-04',d,'resumen.json'))).sort().at(-1);
const prior=read(resolve(root,'artifacts/LC-DAT-04',dat04,'resumen.json'));
const command=(cmd,args,cwd=root,env=process.env)=>{
 const result=spawnSync(cmd,args,{cwd,env,encoding:'utf8',windowsHide:true,timeout:60000});
 assert.ifError(result.error);assert.equal(result.status,0,result.stderr);
 return {command:[cmd,...args],cwd:rel(cwd),exit_code:result.status,stdout:result.stdout,stderr:result.stderr};
};
const git=args=>command('git',args).stdout.trim();const commit=git(['rev-parse','HEAD']);
const records=[],recoveries=[],jobs=[],functional=[];
function save(name,value,system='Ambos',mode='Ambos',description=name){
 const path=resolve(out,name);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');
 const row={codigo:'EV-DAT-05-'+String(records.length+1).padStart(3,'0'),papel:paper,sistema:system,modo:mode,commit,fecha_utc:new Date().toISOString(),autor:'Codex, asistencia técnica para Jhamil Calixto Mamani Quea',descripcion:description,archivo:rel(path),sha256:sha(path),custodia:'Local del equipo; revisión independiente pendiente',revision:'Pendiente'};records.push(row);return row;
}
const sources=read(resolve(root,'artifacts/LC-DAT-04',dat04,'fuentes.json')).files.map(({file})=>({file,sha256:sha(resolve(root,file))}));
const originals=prior.original_databases_unchanged.map(({file})=>({file,sha256:sha(resolve(root,file))}));
const inputs=prior.verified_copies.map(entry=>({system:entry.system,mode:entry.mode,file:entry.backup_file,sha256:entry.backup_sha256,reference_file:entry.evidence_file}));
for(const input of inputs)assert.equal(sha(resolve(root,input.file)),input.sha256,'Cambio la copia LC-DAT-04');
for(const job of prior.backup_jobs)assert.equal(sha(resolve(root,job.manifest.file)),job.manifest.sha256);
const portScript="$ErrorActionPreference='Stop'; $rows=@(Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in @(8081,8082,8181,8182,8281,8282,8381,8382) } | Select-Object LocalAddress,LocalPort,OwningProcess); ConvertTo-Json -InputObject $rows -Compress";
const listeners=()=>JSON.parse(command('powershell.exe',['-NoProfile','-Command',portScript]).stdout);
assert.equal(listeners().length,0,'Hay listeners en los puertos de laboratorio o ensayo');
const safe=path=>{const actual=resolve(path);assert.ok(actual.startsWith(sandbox+sep),'Fuera del destino aislado');return actual;};
for(const directory of ['apps/chiqui-market','apps/viapass','shared'])cpSync(resolve(root,directory),safe(resolve(sandbox,directory)),{recursive:true,errorOnExist:true,force:false});
for(const file of ['package.json','scripts/lab.mjs','scripts/php.mjs','scripts/sync-assets.mjs']){mkdirSync(dirname(safe(resolve(sandbox,file))),{recursive:true});copyFileSync(resolve(root,file),safe(resolve(sandbox,file)));}
function tree(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?tree(resolve(dir,entry.name)):[resolve(dir,entry.name)]);}
const mirrored=tree(sandbox).map(file=>({file:rel(file),source:relative(sandbox,file).replaceAll('\\','/'),sha256:sha(file)}));
for(const item of mirrored)assert.equal(sha(resolve(root,item.source)),item.sha256);
for(const input of inputs){
 const app=input.system==='LAB-A'?'chiqui':'viapass';
 const target=safe(resolve(sandbox,'runtime',input.mode,app+'.sqlite'));mkdirSync(dirname(target),{recursive:true});copyFileSync(resolve(root,input.file),target);
 const staged=safe(resolve(sandbox,input.file));mkdirSync(dirname(staged),{recursive:true});copyFileSync(resolve(root,input.file),staged);
 assert.equal(sha(target),input.sha256);assert.equal(sha(staged),input.sha256);
}
for(const job of prior.backup_jobs){const staged=safe(resolve(sandbox,job.manifest.file));mkdirSync(dirname(staged),{recursive:true});copyFileSync(resolve(root,job.manifest.file),staged);}
save('plan.json',{paper,started_at:started,commit,responsible:'Jhamil Calixto Mamani Quea',technical_author:'Codex, asistencia técnica',reviewer:'Jose Luis Gutierrez Morales; pendiente',criterion:'CTRL-DAT-03: restauracion aislada, integridad, conteos y operaciones seleccionadas',scope:'Cuatro bases por dos modos, copias LC-DAT-04 verificadas; sin sobrescribir originales',controlled_changes:'Por modo: un checkout de 6500 centavos, una recarga de 2500 y un paso de 800',phases:['Referencia LC-DAT-04','Cambios controlados vía HTTP','Parada y preservacion del estado alterado','Restauración nativa en copia aislada del proyecto','Conciliacion completa antes de autenticar','Salud y consultas autenticadas posteriores'],timing:'Duracion del comando por par de bases y tiempo hasta salud de ambos servicios; observacion local sin objetivo RTO/RPO acordado',limits:'No desastre real, escritura concurrente, Docker, produccion ni recuperacion de sesiones; eventos de autenticacion posteriores se identifican por separado'});
save('fuentes.json',{captured_at:new Date().toISOString(),commit,files:sources,mirrored_files:mirrored,sandbox:rel(sandbox),procedure:[fileURLToPath(import.meta.url),resolve(dirname(fileURLToPath(import.meta.url)),'audit-dat-snapshot.mjs')].map(file=>({file:rel(file),sha256:sha(file)}))});
const baselineResult=command(process.execPath,['scripts/baseline.mjs']);const baseline=read(baselineResult.stdout.trim());
save('baseline.json',{...baseline,working_tree:git(['status','--porcelain'])});
save('INSUMOS_LC_DAT_04.json',{paper,inputs,originals,backup_manifests:prior.backup_jobs.map(job=>job.manifest),sandbox:rel(sandbox),precondition_listeners:listeners()});
save('procedimiento.mjs',readFileSync(fileURLToPath(import.meta.url),'utf8'));
save('snapshot.mjs',readFileSync(resolve(dirname(fileURLToPath(import.meta.url)),'audit-dat-snapshot.mjs'),'utf8'));
const php=process.env.PHP_BIN||resolve(root,'runtime/tools/php/php.exe');assert.ok(existsSync(php));
const active=new Set();
async function freePort(port){const server=createServer();await new Promise((ok,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',ok);});await new Promise(ok=>server.close(ok));}
async function launch(system,mode){
 const port=(mode==='vulnerable'?8280:8380)+(system==='LAB-A'?1:2);await freePort(port);
 const app=system==='LAB-A'?'chiqui':'viapass',path=safe(resolve(sandbox,'runtime',mode,app+'.sqlite'));
 const env={...process.env,PHP_BIN:php,LAB_MODE:mode,LAB_ALLOW_VULNERABLE:mode==='vulnerable'?'1':'0',LAB_DB_PATH:path,PORT:String(port)};delete env.LAB_CONTAINER;
 const args=system==='LAB-A'?['-S',`127.0.0.1:${port}`,'-t','apps/chiqui-market/public','apps/chiqui-market/router.php']:['apps/viapass/server.mjs'];
 const child=spawn(system==='LAB-A'?php:process.execPath,args,{cwd:sandbox,env,windowsHide:true,stdio:['ignore','pipe','pipe']});active.add(child);
 let failure,logs='';child.on('error',error=>failure=error);child.stdout.on('data',data=>logs+=data);child.stderr.on('data',data=>logs+=data);
 const base=`http://127.0.0.1:${port}`;
 try{for(let i=0;i<100;i++){if(failure)throw failure;if(child.exitCode!==null)throw new Error(logs);try{const response=await fetch(base+'/api/health',{signal:AbortSignal.timeout(1000)});const health=await response.json();if(response.ok&&health.database==='ok')return {child,pid:child.pid,port,base,health,system,mode,path:rel(path),started_at:new Date().toISOString()};}catch{}await new Promise(ok=>setTimeout(ok,80));}throw new Error('No inicio '+system);}catch(error){child.kill();throw error;}
}
async function stop(server){const child=server.child;if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited;}active.delete(child);return {pid:server.pid,system:server.system,port:server.port,exit_code:child.exitCode,signal:child.signalCode,stopped_at:new Date().toISOString(),exited:child.exitCode!==null||child.signalCode!==null};}
const redact=value=>Array.isArray(value)?value.map(redact):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([key,item])=>[key,/cookie|csrf|password|token/i.test(key)?'[omitido]':redact(item)])):value;
class Client{
 constructor(base){this.base=base;this.cookie='';this.csrf='';}
 async call(path,method='GET',body){const response=await fetch(this.base+path,{method,signal:AbortSignal.timeout(5000),headers:{'Content-Type':'application/json',Cookie:this.cookie,'X-CSRF-Token':this.csrf},body:body===undefined?undefined:JSON.stringify(body)});const cookie=response.headers.getSetCookie?.()[0];if(cookie)this.cookie=cookie.split(';')[0];const data=await response.json();if(data.csrf)this.csrf=data.csrf;return {status:response.status,body:redact(data)};}
 async login(email){await this.call('/api/session');const result=await this.call('/api/login','POST',{email,password:'Practica-2026!'});assert.equal(result.status,200);return result;}
 async logout(){await this.call('/api/logout','POST',{});this.cookie='';this.csrf='';}
}
const count=(state,name)=>state.table_checks.find(row=>row.table===name).count;
function metrics(state,system){const r=state.references;return system==='LAB-A'?{orders:count(state,'orders'),order_items:count(state,'order_items'),product_1_stock:r.products.find(row=>row.id===1).stock,stock_units:r.totals.stock_units,order_total_cents:r.totals.order_total_cents,item_total_cents:r.totals.item_total_cents}:{lucia_balance_cents:r.accounts.find(row=>row.id===1).balance_cents,account_balances_cents:r.totals.account_balances_cents,ledger_net_cents:r.totals.ledger_net_cents,ledger:count(state,'ledger'),crossings:count(state,'crossings'),crossing_charges_cents:r.totals.crossing_charges_cents};}
function archive(system,mode,phase,path){const target=resolve(out,'estados',`${system}-${mode}-${phase}.sqlite`);copyFileSync(path,target);return {file:rel(target),sha256:sha(target)};}
try{
for(const mode of ['vulnerable','secure']){
 const phase={};
 for(const system of ['LAB-A','LAB-B']){
  const input=inputs.find(item=>item.mode===mode&&item.system===system),app=system==='LAB-A'?'chiqui':'viapass',path=safe(resolve(sandbox,'runtime',mode,app+'.sqlite'));
  const reference=snapshot(resolve(root,input.file),app),initial=snapshot(path,app);assert.equal(reference.logical_sha256,initial.logical_sha256);
  phase[system]={input,app,path,reference,initial};save(`${system}-${mode}-referencia.json`,{paper,system,mode,input,reference,initial},system,mode,'Referencia LC-DAT-04 e inicio aislado');
 }
 const a=await launch('LAB-A',mode),b=await launch('LAB-B',mode);
 const ca=new Client(a.base),cb=new Client(b.base),op=new Client(b.base);
 await ca.login('lucia@example.test');await cb.login('lucia@example.test');await op.login('operador@example.test');
 const orderBody={items:[{id:1,quantity:1,price_cents:6500}]};
 const order=await ca.call('/api/checkout','POST',orderBody);assert.equal(order.status,201);assert.equal(order.body.total_cents,6500);
 const topupBody={amount_cents:2500};const topup=await cb.call('/api/topups','POST',topupBody);assert.equal(topup.status,201);
 const crossingBody={vehicle_id:101,event_id:`DAT05-${mode}-${Date.now()}`,station:'Achica Arriba'};
 const crossing=await op.call('/api/crossings','POST',crossingBody);assert.equal(crossing.status,201);assert.equal(crossing.body.charged_cents,800);
 save(`CAMBIOS-${mode}.json`,{paper,mode,executed_at:new Date().toISOString(),operations:[{system:'LAB-A',actor:'lucia@example.test',request:{method:'POST',path:'/api/checkout',body:orderBody},response:order},{system:'LAB-B',actor:'lucia@example.test',request:{method:'POST',path:'/api/topups',body:topupBody},response:topup},{system:'LAB-B',actor:'operador@example.test',request:{method:'POST',path:'/api/crossings',body:crossingBody},response:crossing}],authentication:'Sesiones y CSRF en memoria; credenciales y cookies omitidas'},'Ambos',mode,'Cambios controlados vía HTTP');
 await ca.logout();await cb.logout();await op.logout();
 const stops=[await stop(a),await stop(b)];const offline=listeners();assert.equal(offline.length,0);
 for(const system of ['LAB-A','LAB-B']){const p=phase[system];p.altered=snapshot(p.path,p.app);p.altered_archive=archive(system,mode,'alterado',p.path);assert.notEqual(p.altered.logical_sha256,p.reference.logical_sha256);}
 assert.equal(metrics(phase['LAB-A'].altered,'LAB-A').product_1_stock,17);assert.equal(metrics(phase['LAB-A'].altered,'LAB-A').orders,3);
 assert.equal(metrics(phase['LAB-B'].altered,'LAB-B').lucia_balance_cents,14200);assert.equal(metrics(phase['LAB-B'].altered,'LAB-B').crossings,3);
 const native=prior.backup_jobs.find(job=>job.mode===mode);const from=safe(resolve(sandbox,native.backup_directory));
 assert.equal(sha(safe(resolve(sandbox,'scripts/lab.mjs'))),sha(resolve(root,'scripts/lab.mjs')));
 for(const p of Object.values(phase)){safe(p.path);assert.equal(sha(safe(resolve(sandbox,p.input.file))),p.input.sha256);}
 const restoreStart=new Date().toISOString(),clock=performance.now();
 const restoreResult=command(process.execPath,['scripts/lab.mjs','restore',`--mode=${mode}`,`--from=${from}`,'--confirm=RESTORE'],sandbox,{...process.env,PHP_BIN:php});
 const commandMs=performance.now()-clock;const restoreCompleted=new Date().toISOString();
 const restoreEntry=save(`RESTAURACION-${mode}.json`,{paper,mode,started_at:restoreStart,completed_at:restoreCompleted,restore_command:{...restoreResult,source_copy_directory:rel(from),isolated_destination:rel(sandbox),unmodified_executor:true,servers_stopped:stops.every(item=>item.exited),stopped_processes:stops,listeners_before_restore:offline,command_duration_ms:Number(commandMs.toFixed(3))}},'Ambos',mode,'Restauración nativa con servidores detenidos y tiempo observado');
 for(const system of ['LAB-A','LAB-B']){
  const p=phase[system];p.restored=snapshot(p.path,p.app);p.restored_archive=archive(system,mode,'recuperado',p.path);
  const checks={integrity_ok:p.restored.integrity[0].integrity_check==='ok',foreign_keys_ok:p.restored.foreign_key_exceptions.length===0,table_counts_equal:JSON.stringify(p.reference.table_checks.map(({table,count})=>({table,count})))===JSON.stringify(p.restored.table_checks.map(({table,count})=>({table,count}))),all_table_row_hashes_equal:JSON.stringify(p.reference.table_checks)===JSON.stringify(p.restored.table_checks),schema_equal:JSON.stringify(p.reference.schema)===JSON.stringify(p.restored.schema),reference_values_equal:JSON.stringify(p.reference.references)===JSON.stringify(p.restored.references),logical_hash_equal:p.reference.logical_sha256===p.restored.logical_sha256,physical_hash_equal_to_backup:p.restored.sha256===p.input.sha256,controlled_change_removed:system==='LAB-A'?!p.restored.references.orders.some(row=>row.id===order.body.id):!p.restored.references.crossings.some(row=>row.event_id===crossingBody.event_id)};
  assert.ok(Object.values(checks).every(Boolean));
  const item={paper,system,mode,verified_at:new Date().toISOString(),recovery_verification:{restored:true,all_checks_passed:true,checks,reference_sha256:p.input.sha256,restored_sha256:p.restored.sha256,restore_evidence:restoreEntry.codigo},three_states:{reference:metrics(p.reference,system),altered:metrics(p.altered,system),recovered:metrics(p.restored,system)},archives:{altered:p.altered_archive,recovered:p.restored_archive},reference:p.reference,altered:p.altered,recovered:p.restored};
  const entry=save(`${system}-${mode}-conciliacion.json`,item,system,mode,'Conciliación referencia, alterado y recuperado');recoveries.push({...item,evidence_code:entry.codigo,evidence_file:entry.archivo});
 }
 const reconciliationMs=performance.now()-clock;
 const resumedA=await launch('LAB-A',mode),resumedB=await launch('LAB-B',mode);
 const toHealth=performance.now()-clock;
 for(const [system,server]of [['LAB-A',resumedA],['LAB-B',resumedB]])assert.equal(snapshot(resolve(root,server.path),phase[system].app).logical_sha256,phase[system].reference.logical_sha256);
 const reads=[];const rca=new Client(resumedA.base),rcb=new Client(resumedB.base);
 await rca.login('lucia@example.test');await rcb.login('lucia@example.test');
 for(const [system,client,paths]of [['LAB-A',rca,['/api/products','/api/orders','/api/orders/1001']],['LAB-B',rcb,['/api/vehicles','/api/crossings','/api/ledger']]])for(const path of paths){const response=await client.call(path);assert.equal(response.status,200);reads.push({system,method:'GET',path,response});}
 const products=reads.find(row=>row.path==='/api/products').response.body.items;assert.equal(products.find(row=>row.id===1).stock,18);
 const orders=reads.find(row=>row.path==='/api/orders').response.body.items;assert.deepEqual(orders.map(row=>row.id),[1001]);
 const ledger=reads.find(row=>row.path==='/api/ledger').response.body.items;assert.equal(ledger.reduce((sum,row)=>sum+row.amount_cents,0),12500);
 const pass=reads.find(row=>row.path==='/api/crossings').response.body.items;assert.equal(pass.length,1);assert.equal(pass[0].event_id,'SEMILLA-001');
 await rca.logout();await rcb.logout();const finalStops=[await stop(resumedA),await stop(resumedB)];
 const postStates=[];
 for(const system of ['LAB-A','LAB-B']){const p=phase[system],state=snapshot(p.path,p.app);assert.deepEqual(state.references,p.reference.references);assert.deepEqual(state.table_checks.filter(row=>row.table!=='audit_events'),p.reference.table_checks.filter(row=>row.table!=='audit_events'));postStates.push({system,state,business_unchanged:true,authentication_audit_events:count(state,'audit_events')-count(p.reference,'audit_events')});}
 const service={paper,mode,verified_at:new Date().toISOString(),service_recovery:{health:[{system:'LAB-A',status:200,body:resumedA.health,host:'127.0.0.1',port:resumedA.port},{system:'LAB-B',status:200,body:resumedB.health,host:'127.0.0.1',port:resumedB.port}],authenticated_reads:reads.length,all_reads_http_200:true,post_auth_business_unchanged:true,post_auth_audit_events:postStates.map(row=>({system:row.system,new_events:row.authentication_audit_events})),command_duration_ms:Number(commandMs.toFixed(3)),command_plus_offline_reconciliation_ms:Number(reconciliationMs.toFixed(3)),command_to_both_health_ms:Number(toHealth.toFixed(3))},reads,post_auth_states:postStates,stopped_processes:finalStops,note:'La conciliacion completa y las copias recuperadas se conservaron antes de autenticar. Los logins posteriores agregan bitacoras; no se atribuyen a diferencias de restauracion.'};
 const serviceEntry=save(`SERVICIO-${mode}.json`,service,'Ambos',mode,'Salud y seis consultas autenticadas después de restaurar');
 functional.push({mode,file:serviceEntry.archivo,evidence_code:serviceEntry.codigo,...service.service_recovery});
 jobs.push({mode,restore_evidence:restoreEntry.codigo,service_evidence:serviceEntry.codigo,command_duration_ms:Number(commandMs.toFixed(3)),command_plus_offline_reconciliation_ms:Number(reconciliationMs.toFixed(3)),command_to_both_health_ms:Number(toHealth.toFixed(3)),isolated_destination:rel(sandbox),source_copy_directory:rel(from)});
 console.log(`${mode}: restauradas 2 bases; comando ${commandMs.toFixed(3)} ms; salud ${toHealth.toFixed(3)} ms; 6 consultas HTTP 200`);
}
}finally{for(const child of active){if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited;}}}
function csv(name,rows){const columns=Object.keys(rows[0]),quote=value=>'"'+String(value??'').replaceAll('"','""')+'"';return save(name,'\ufeff'+[columns.join(','),...rows.map(row=>columns.map(key=>quote(row[key])).join(','))].join('\r\n')+'\r\n');}
const countRows=[],metricRows=[];
for(const record of recoveries){for(const row of record.reference.table_checks){const value=phase=>record[phase].table_checks.find(item=>item.table===row.table).count;countRows.push({papel:paper,sistema:record.system,modo:record.mode,tabla:row.table,referencia:row.count,alterado:value('altered'),recuperado:value('recovered'),diferencia_recuperado: value('recovered')-row.count,evidencia:record.evidence_code});}for(const [metric,reference]of Object.entries(record.three_states.reference))metricRows.push({papel:paper,sistema:record.system,modo:record.mode,metrica:metric,unidad:metric.endsWith('_cents')?'centavos':'unidades',referencia:reference,alterado:record.three_states.altered[metric],recuperado:record.three_states.recovered[metric],diferencia_recuperado:record.three_states.recovered[metric]-reference,evidencia:record.evidence_code});}
csv('CONTEOS_TRES_ESTADOS.csv',countRows);csv('CONCILIACION_TRES_ESTADOS.csv',metricRows);csv('TIEMPOS_RECUPERACION.csv',jobs);
for(const item of sources)assert.equal(sha(resolve(root,item.file)),item.sha256);for(const item of originals)assert.equal(sha(resolve(root,item.file)),item.sha256);for(const item of inputs)assert.equal(sha(resolve(root,item.file)),item.sha256);for(const item of mirrored)assert.equal(sha(resolve(root,item.file)),item.sha256);
assert.equal(listeners().length,0);
save('CONSERVACION.json',{verified_at:new Date().toISOString(),source_files_unchanged:sources,original_databases_unchanged:originals,lc_dat_04_backups_unchanged:inputs,isolated_code_unchanged:mirrored,listeners_after:listeners(),isolated_destination:rel(sandbox)});
save('resumen.json',{paper,started_at:started,completed_at:new Date().toISOString(),responsible:'Jhamil Calixto Mamani Quea',technical_author:'Codex, asistencia técnica',reviewer:'Jose Luis Gutierrez Morales; pendiente',commit,baseline,sandbox:rel(sandbox),restore_jobs:jobs,recoveries:recoveries.map(record=>({system:record.system,mode:record.mode,evidence_code:record.evidence_code,file:record.evidence_file,three_states:record.three_states,archives:record.archives,checks:record.recovery_verification.checks})),functional_checks:functional,restored_databases:4,controlled_http_mutations:6,authenticated_reads_after_restore:12,health_checks_after_restore:4,table_count_comparisons:countRows.length,metric_comparisons:metricRows.length,source_files_unchanged:sources.length,original_databases_unchanged:originals,backup_inputs_unchanged:inputs,conclusion:'Recuperacion local satisfactoria de cuatro bases desde LC-DAT-04. Datos completos, esquema, conteos y valores recuperados coinciden con referencias; cambios posteriores al respaldo removidos. Duraciones observadas, sin objetivo RTO/RPO ni dictamen de produccion.'});
const registry=resolve(out,'REGISTRO_EVIDENCIA.csv');const columns=Object.keys(records[0]),quote=value=>'"'+String(value??'').replaceAll('"','""')+'"';writeFileSync(registry,'\ufeff'+[columns.join(','),...records.map(row=>columns.map(key=>quote(row[key])).join(','))].join('\r\n')+'\r\n');
const extra=[...inputs.map(item=>({file:item.file,sha256:item.sha256})),...prior.backup_jobs.map(job=>({file:job.manifest.file,sha256:job.manifest.sha256})),...recoveries.flatMap(record=>Object.values(record.archives))];
const manifest=resolve(out,'manifest.json');writeFileSync(manifest,JSON.stringify({paper,created_at:new Date().toISOString(),files:[...records.map(row=>({file:row.archivo,sha256:row.sha256})),{file:rel(registry),sha256:sha(registry)},...extra]},null,2)+'\n');writeFileSync(manifest+'.sha256',sha(manifest)+'\n');
console.log(JSON.stringify({evidence_directory:rel(out),sandbox:rel(sandbox),restored_databases:4,records:records.length,table_count_comparisons:countRows.length,metric_comparisons:metricRows.length},null,2));
