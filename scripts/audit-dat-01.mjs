import {spawn,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {existsSync,mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {relative,resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {root} from './sync-assets.mjs';
import {php} from './php.mjs';

// Local structural audit. Probe writes are always rolled back; existing bases are never reset.
if(process.argv[2]!=='--execute')throw new Error('Ejecuta npm run audit:dat01 para iniciar LC-DAT-01 local.');
if(process.env.VERCEL||process.env.NODE_ENV==='production')throw new Error('Auditoría exclusivamente local.');
const paper='LC-DAT-01';
const started=new Date().toISOString();
const directory=resolve(root,'artifacts',paper,started.replaceAll(/[:.]/g,'-'));
mkdirSync(directory,{recursive:true});
const responsible='Jhamil Calixto Mamani Quea';
const author='Codex, asistencia técnica para Jhamil Calixto Mamani Quea';
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const local=file=>relative(root,file).replaceAll('\\','/');
const quote=name=>'"'+name.replaceAll('"','""')+'"';
const csv=value=>'"'+String(value??'').replaceAll('"','""')+'"';
const csvText=(header,rows)=>header.join(',')+'\n'+rows.map(row=>row.map(csv).join(',')).join('\n')+'\n';
const records=[];
function evidence(name,value,system='LAB-A/LAB-B',mode='ambos'){
 const file=resolve(directory,name);
 writeFileSync(file,typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');
 records.push({code:`EV-DAT-01-${String(records.length+1).padStart(3,'0')}`,system,mode,file:local(file),sha256:hash(file),description:name});
 return file;
}
function command(executable,args,env=process.env){
 const r=spawnSync(executable,args,{cwd:root,env,encoding:'utf8',timeout:30000});
 if(r.error||r.status!==0)throw new Error(`Falló ${executable}: ${r.error?.message||r.stderr||r.stdout}`);
 return r.stdout.trim();
}
const commit=command('git',['rev-parse','HEAD']);
const sourceFiles=['scripts/audit-dat-01.mjs','scripts/php.mjs','apps/chiqui-market/database/schema.sql','apps/chiqui-market/src/app.php','apps/chiqui-market/router.php','apps/viapass/database/schema.sql','apps/viapass/src/database.mjs','apps/viapass/server.mjs','docs/auditoria/01_CRITERIOS_Y_ALCANCE.md','docs/auditoria/03_EQUIPO_Y_PROGRAMAS.md'];
const baselinePath=command(process.execPath,['scripts/baseline.mjs']);
evidence('baseline.json',JSON.parse(readFileSync(baselinePath,'utf8')));
evidence('fuentes.json',{captured_at:new Date().toISOString(),commit,files:sourceFiles.map(path=>({path,sha256:hash(resolve(root,path))}))});
copyFileSync(resolve(root,'scripts/audit-dat-01.mjs'),resolve(directory,'procedimiento.mjs'));
records.push({code:`EV-DAT-01-${String(records.length+1).padStart(3,'0')}`,system:'LAB-A/LAB-B',mode:'ambos',file:local(resolve(directory,'procedimiento.mjs')),sha256:hash(resolve(directory,'procedimiento.mjs')),description:'Copia del procedimiento ejecutado; reproducir desde scripts/audit-dat-01.mjs'});

async function assertPortFree(port){
 const socket=createServer();
 await new Promise((accept,reject)=>{socket.once('error',reject);socket.listen(port,'127.0.0.1',accept);});
 await new Promise((accept,reject)=>socket.close(error=>error?reject(error):accept()));
}
async function initialize(app,mode,dbPath,env,port){
 await assertPortFree(port);
 const args=app==='chiqui'?['-S',`127.0.0.1:${port}`,'-t','apps/chiqui-market/public','apps/chiqui-market/router.php']:['apps/viapass/server.mjs'];
 const child=spawn(app==='chiqui'?php:process.execPath,args,{cwd:root,env,stdio:['ignore','pipe','pipe'],windowsHide:true});
 let error,logs='';child.on('error',e=>error=e);child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);
 let health;
 try{
  for(let n=0;n<100;n++){
   if(error)throw error;
   if(child.exitCode!==null)throw new Error(logs);
   try{
    const response=await fetch(`http://127.0.0.1:${port}/api/health`,{signal:AbortSignal.timeout(1000),redirect:'manual'});
    if(response.ok){health={captured_at:new Date().toISOString(),request:{method:'GET',url:`http://127.0.0.1:${port}/api/health`},status:response.status,body:await response.json()};break;}
   }catch{}
   await new Promise(accept=>setTimeout(accept,100));
  }
  if(!health)throw new Error(`No inició ${app}/${mode}: ${logs}`);
  if(health.body.database!=='ok')throw new Error(`Integridad HTTP no satisfactoria en ${app}/${mode}.`);
 }finally{
  if(child.exitCode===null){const ended=once(child,'exit');child.kill();await ended;}
 }
 const native=app==='chiqui'
  ? JSON.parse(command(php,['-r',"require getcwd().'/apps/chiqui-market/src/app.php'; $db=database(); echo json_encode(['runtime'=>PHP_VERSION,'sqlite'=>$db->query('SELECT sqlite_version()')->fetchColumn(),'foreign_keys'=>(int)$db->query('PRAGMA foreign_keys')->fetchColumn()]);"],env))
  : JSON.parse(command(process.execPath,['--input-type=module','-e',"import {db} from './apps/viapass/src/database.mjs'; console.log(JSON.stringify({runtime:process.version,sqlite:db.prepare('SELECT sqlite_version() AS v').get().v,foreign_keys:db.prepare('PRAGMA foreign_keys').get().foreign_keys})); db.close();"],env));
 return {health,native,command:{executable:app==='chiqui'?php:process.execPath,args,host:'127.0.0.1',port,database:local(dbPath)},stopped_after_health:true};
}

function inspect(app,mode,dbPath){
 const before=hash(dbPath);
 const db=new DatabaseSync(dbPath,{enableForeignKeyConstraints:true});
 db.exec('BEGIN');
 const all=sql=>db.prepare(sql).all();
 const tables=all("SELECT name,sql FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").map(table=>({
  ...table,columns:all(`PRAGMA table_info(${quote(table.name)})`),foreign_keys:all(`PRAGMA foreign_key_list(${quote(table.name)})`),
  indexes:all(`PRAGMA index_list(${quote(table.name)})`).map(index=>({...index,columns:all(`PRAGMA index_info(${quote(index.name)})`),sql:db.prepare('SELECT sql FROM sqlite_schema WHERE name=?').get(index.name)?.sql??null})),
  rows:db.prepare(`SELECT COUNT(*) AS n FROM ${quote(table.name)}`).get().n
 }));
 const foreignRelations=tables.flatMap(table=>table.foreign_keys.map(fk=>({...fk,child_table:table.name,parent_table:fk.table,orphan_rows:db.prepare(`SELECT COUNT(*) AS n FROM ${quote(table.name)} c LEFT JOIN ${quote(fk.table)} p ON c.${quote(fk.from)}=p.${quote(fk.to)} WHERE c.${quote(fk.from)} IS NOT NULL AND p.${quote(fk.to)} IS NULL`).get().n})));
 const referenceDb=new DatabaseSync(':memory:');
 referenceDb.exec(readFileSync(resolve(root,'apps',app==='chiqui'?'chiqui-market':'viapass','database/schema.sql'),'utf8'));
 const referenceTables=referenceDb.prepare("SELECT name,sql FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
 const schemaDefinitionMatchesSource=JSON.stringify(tables.map(t=>({name:t.name,sql:t.sql})))===JSON.stringify(referenceTables);
 referenceDb.close();
 const constraints=[];
 function probe(id,kind,sql,expected='rejected',pattern=kind,setup=[]){
  let accepted=false,message=null,changes=0;
  db.exec('SAVEPOINT lc_dat_01');
  try{
   for(const statement of setup)db.exec(statement);
   try{changes=db.prepare(sql).run().changes;accepted=true;}catch(error){message=error.message;}
  }finally{db.exec('ROLLBACK TO lc_dat_01; RELEASE lc_dat_01');}
  const passed=expected==='accepted'?accepted&&changes>0:!accepted&&new RegExp(pattern,'i').test(message||'');
  constraints.push({id,kind,setup,sql,expected,observed:accepted?'accepted':'rejected',changes,error:message,passed,rolled_back:true});
 }
 for(const table of tables){
  const name=quote(table.name);
  const setup=table.rows?[]:table.name==='audit_events'?["INSERT INTO audit_events(id,actor_id,action,resource,created_at) VALUES(-900001,NULL,'lc_dat_01','constraint_probe','2000-01-01T00:00:00Z')"]:null;
  if(!setup)throw new Error(`No hay fila de prueba para ${table.name}.`);
  probe(`PK-${table.name}`,'PRIMARY KEY',`INSERT INTO ${name} SELECT * FROM ${name} LIMIT 1`,'rejected','UNIQUE constraint failed',setup);
  for(const column of table.columns.filter(c=>c.notnull&&!c.pk))probe(`NN-${table.name}-${column.name}`,'NOT NULL',`UPDATE ${name} SET ${quote(column.name)}=NULL WHERE id=(SELECT id FROM ${name} LIMIT 1)`,'rejected','NOT NULL constraint failed',setup);
  for(const index of table.indexes.filter(i=>i.unique&&i.name!=='unique_crossing_event')){
   const columns=index.columns.map(c=>c.name);
   if(columns.length!==1)throw new Error(`Índice compuesto requiere un caso específico: ${index.name}`);
   probe(`UQ-${table.name}-${columns[0]}`,'UNIQUE',`UPDATE ${name} SET ${quote(columns[0])}=(SELECT ${quote(columns[0])} FROM ${name} ORDER BY id LIMIT 1) WHERE id=(SELECT id FROM ${name} ORDER BY id LIMIT 1 OFFSET 1)`,'rejected','UNIQUE constraint failed',setup);
  }
  for(const fk of table.foreign_keys)probe(`FK-${table.name}-${fk.from}`,'FOREIGN KEY',`UPDATE ${name} SET ${quote(fk.from)}=-900000001 WHERE id=(SELECT id FROM ${name} LIMIT 1)`,'rejected','FOREIGN KEY constraint failed',setup);
 }
 const checks=app==='chiqui'
  ? [['users','role',"'invalid_role'"],['products','price_cents','0'],['products','stock','-1'],['orders','total_cents','-1'],['order_items','quantity','0'],['order_items','price_cents','-1']]
  : [['users','role',"'invalid_role'"],['users','balance_cents','-1'],['tariffs','price_cents','0'],['crossings','charged_cents','-1']];
 for(const [table,column,value] of checks)probe(`CK-${table}-${column}`,'CHECK',`UPDATE ${quote(table)} SET ${quote(column)}=${value} WHERE id=(SELECT id FROM ${quote(table)} LIMIT 1)`,'rejected','CHECK constraint failed');
 if(app==='viapass')probe('UQ-crossings-event_id','EVENT UNIQUENESS',"INSERT INTO crossings(event_id,vehicle_id,user_id,station,charged_cents,created_at) SELECT event_id,vehicle_id,user_id,station,charged_cents,created_at FROM crossings LIMIT 1",mode==='secure'?'rejected':'accepted','UNIQUE constraint failed');
 const allowedRoles=app==='chiqui'?"'buyer','seller','admin'":"'holder','operator','admin'";
 const dataChecks=[
  {id:'synthetic-emails',sql:"SELECT COUNT(*) AS exceptions FROM users WHERE lower(email) NOT LIKE '%@example.test'"},
  {id:'allowed-roles',sql:`SELECT COUNT(*) AS exceptions FROM users WHERE role NOT IN (${allowedRoles})`},
  {id:'nonempty-password-hashes',sql:"SELECT COUNT(*) AS exceptions FROM users WHERE password_hash IS NULL OR length(password_hash)=0"},
  ...(app==='chiqui'?[{id:'nonnegative-stock',sql:'SELECT COUNT(*) AS exceptions FROM products WHERE stock<0'}]:[
   {id:'nonnegative-balances',sql:'SELECT COUNT(*) AS exceptions FROM users WHERE balance_cents<0'},
   {id:'vehicle-category-tariff',sql:'SELECT COUNT(*) AS exceptions FROM vehicles v LEFT JOIN tariffs t ON t.category=v.category WHERE t.id IS NULL'},
   {id:'crossing-owner-consistency',sql:'SELECT COUNT(*) AS exceptions FROM crossings c JOIN vehicles v ON v.id=c.vehicle_id WHERE c.user_id<>v.user_id'}
  ])
 ].map(check=>({...check,...db.prepare(check.sql).get()}));
 const integrity=all('PRAGMA integrity_check');
 const foreignKeyCheck=all('PRAGMA foreign_key_check');
 const foreignKeysEnabled=db.prepare('PRAGMA foreign_keys').get().foreign_keys;
 const sqlite=db.prepare('SELECT sqlite_version() AS v').get().v;
 const countsAfter=Object.fromEntries(tables.map(table=>[table.name,db.prepare(`SELECT COUNT(*) AS n FROM ${quote(table.name)}`).get().n]));
 db.exec('ROLLBACK');
 db.close();
 const after=hash(dbPath);
 const expectedTables=app==='chiqui'?['audit_events','order_items','orders','products','reviews','users']:['audit_events','crossings','ledger','tariffs','users','vehicles'];
 const expectedTableNamesMatch=JSON.stringify(tables.map(t=>t.name))===JSON.stringify(expectedTables);
 const unchanged=before===after&&tables.every(table=>table.rows===countsAfter[table.name]);
 const satisfactory=expectedTableNamesMatch&&schemaDefinitionMatchesSource&&unchanged&&foreignKeysEnabled===1&&integrity.every(r=>r.integrity_check==='ok')&&!foreignKeyCheck.length&&foreignRelations.every(r=>r.orphan_rows===0)&&dataChecks.every(r=>r.exceptions===0)&&constraints.every(r=>r.passed);
 return {captured_at:new Date().toISOString(),paper,app,system:app==='chiqui'?'LAB-A':'LAB-B',mode,database:local(dbPath),inspection_runtime:process.version,inspection_sqlite:sqlite,foreign_keys_on_audit_connection:foreignKeysEnabled,expected_table_names_match:expectedTableNamesMatch,schema_definition_matches_source:schemaDefinitionMatchesSource,tables,foreign_relations:foreignRelations,data_checks:dataChecks,constraint_probes:constraints,integrity_check:integrity,foreign_key_check:foreignKeyCheck,counts_after:countsAfter,database_sha256_before:before,database_sha256_after:after,database_unchanged:unchanged,satisfactory_against_documented_training_baseline:satisfactory};
}

const results=[];
try{
 for(const mode of ['vulnerable','secure']){
  for(const app of ['chiqui','viapass']){
   const system=app==='chiqui'?'LAB-A':'LAB-B';
   const port=(app==='chiqui'?8081:8082)+(mode==='secure'?100:0);
   const dbPath=resolve(root,'runtime',mode,`${app}.sqlite`);
   const existedBefore=existsSync(dbPath);
   const env={...process.env,LAB_MODE:mode,LAB_ALLOW_VULNERABLE:mode==='vulnerable'?'1':'0',LAB_DB_PATH:dbPath,PORT:String(port)};
   delete env.LAB_CONTAINER;
   const initialization=await initialize(app,mode,dbPath,env,port);
   const result=inspect(app,mode,dbPath);
   result.initialization={...initialization,existed_before:existedBefore};
   result.satisfactory_against_documented_training_baseline&&=initialization.native.foreign_keys===1;
   evidence(`${system}-${mode}.json`,result,system,mode);
   results.push(result);
   console.log(`${system}/${mode}: ${result.tables.length} tablas, ${result.foreign_relations.length} relaciones, ${result.constraint_probes.length} pruebas; estado=${result.satisfactory_against_documented_training_baseline?'conforme al baseline preparado':'revisar'}`);
  }
 }
 const summary={paper,started_at:started,completed_at:new Date().toISOString(),responsible,technical_author:author,reviewer:'José Luis Gutiérrez Morales; revisión pendiente, sin firma ni fecha atribuida',commit,working_tree_dirty:Boolean(command('git',['status','--porcelain'])),evidence_directory:local(directory),scope:'Restricciones declaradas, relaciones y datos sintéticos. Las pruebas estructurales usan acceso local SQLite, no una sesión de aplicación.',baseline_note:'La aceptación de event_id duplicado en vulnerable es un defecto intencional; no constituye control satisfactorio. Su impacto funcional y nueva prueba corresponden a LC-DAT-03.',databases:results.map(r=>({system:r.system,mode:r.mode,table_count:r.tables.length,declared_foreign_keys:r.foreign_relations.length,rows:Object.fromEntries(r.tables.map(t=>[t.name,t.rows])),constraint_probes:r.constraint_probes.length,failed_probes:r.constraint_probes.filter(p=>!p.passed).length,integrity:r.integrity_check,foreign_key_exceptions:r.foreign_key_check.length,orphan_rows:r.foreign_relations.reduce((n,f)=>n+f.orphan_rows,0),data_exceptions:r.data_checks.reduce((n,c)=>n+c.exceptions,0),database_unchanged:r.database_unchanged,native_foreign_keys:r.initialization.native.foreign_keys,conforms_to_training_baseline:r.satisfactory_against_documented_training_baseline})),conforms_to_training_baseline:results.every(r=>r.satisfactory_against_documented_training_baseline)};
 evidence('resumen.json',summary);
 evidence('DICCIONARIO_DATOS.csv',csvText(['sistema','modo','tabla','columna','tipo_declarado','clave_primaria','not_null_declarado','valor_por_defecto','filas_iniciales'],results.flatMap(r=>r.tables.flatMap(t=>t.columns.map(c=>[r.system,r.mode,t.name,c.name,c.type,c.pk,c.notnull,c.dflt_value,t.rows])))));
 evidence('RELACIONES.csv',csvText(['sistema','modo','tabla_hija','columna_hija','tabla_padre','columna_padre','registros_huerfanos'],results.flatMap(r=>r.foreign_relations.map(f=>[r.system,r.mode,f.child_table,f.from,f.parent_table,f.to,f.orphan_rows]))));
 evidence('MATRIZ_PRUEBAS.csv',csvText(['sistema','modo','caso','restriccion','esperado_segun_baseline','observado','conforme_al_baseline','revertido','sql','error_observado'],results.flatMap(r=>r.constraint_probes.map(p=>[r.system,r.mode,p.id,p.kind,p.expected,p.observed,p.passed,p.rolled_back,p.sql,p.error]))));
 const header=['codigo','papel','sistema','modo','commit','fecha_utc','autor','descripcion','archivo','sha256','custodia','revision'];
 writeFileSync(resolve(directory,'REGISTRO_EVIDENCIA.csv'),csvText(header,records.map(r=>[r.code,paper,r.system,r.mode,commit,started,author,r.description,r.file,r.sha256,'Custodia local; acceso del equipo; artifacts excluido de Git','Pendiente'])));
 const manifest={paper,created_at:new Date().toISOString(),files:[...records.map(r=>({file:r.file,sha256:r.sha256})),{file:local(resolve(directory,'REGISTRO_EVIDENCIA.csv')),sha256:hash(resolve(directory,'REGISTRO_EVIDENCIA.csv'))}]};
 const manifestFile=resolve(directory,'manifest.json');writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');writeFileSync(manifestFile+'.sha256',hash(manifestFile)+'\n');
 console.log(`Evidencia: ${local(directory)}`);
 if(!summary.conforms_to_training_baseline)process.exitCode=1;
}catch(error){
 evidence('ejecucion-incompleta.json',{paper,started_at:started,failed_at:new Date().toISOString(),error:error.message,completed_databases:results.map(r=>({system:r.system,mode:r.mode}))});
 throw error;
}
