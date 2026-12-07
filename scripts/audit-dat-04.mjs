import {DatabaseSync} from 'node:sqlite';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync,statSync,copyFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';

if(process.argv[2]!=='--execute')throw new Error('Ejecuta npm run audit:dat04 desde la raíz para iniciar LC-DAT-04 local.');
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const started=new Date().toISOString();
const stamp=started.replaceAll(/[:.]/g,'-');
const out=resolve(root,'artifacts/LC-DAT-04',stamp);
mkdirSync(out,{recursive:true});
const rel=path=>relative(root,path).replaceAll('\\','/');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const sha=path=>digest(readFileSync(path));
const stable=value=>JSON.stringify(value);
const write=(name,value)=>{const path=resolve(out,name);writeFileSync(path,JSON.stringify(value,null,2)+'\n');return path;};
const command=(cmd,args)=>{
    const result=spawnSync(cmd,args,{cwd:root,encoding:'utf8',env:process.env,timeout:60000,windowsHide:true});
    if(result.error||result.status!==0)throw new Error(`${cmd} failed: ${result.error?.message||result.stderr}`);
    return {command:[cmd,...args],exit_code:result.status,stdout:result.stdout,stderr:result.stderr};
};
const evidence=[];
function register(path,description,system='Ambos',mode='Ambos'){
    const code='EV-DAT-04-'+String(evidence.length+1).padStart(3,'0');
    evidence.push({codigo:code,papel:'LC-DAT-04',sistema:system,modo:mode,commit,fecha_utc:new Date().toISOString(),autor:'Codex, asistencia técnica para Jhamil Calixto Mamani Quea',descripcion:description,archivo:rel(path),sha256:sha(path),custodia:'Local del equipo; pendiente de revisión independiente',revision:'Pendiente'});
    return code;
}
const git=args=>command('git',args).stdout.trim();
const commit=git(['rev-parse','HEAD']);
const sourceFiles=['AGENTS.md','README.md','docs/ARQUITECTURA.md','docs/OPERACION.md','docs/auditoria/00_DOCUMENTO_MAESTRO.md','docs/auditoria/01_CRITERIOS_Y_ALCANCE.md','docs/auditoria/03_EQUIPO_Y_PROGRAMAS.md','docs/auditoria/plantillas/PAPEL_DE_TRABAJO.md','package.json','package-lock.json','scripts/lab.mjs','scripts/php.mjs','scripts/baseline.mjs','apps/chiqui-market/manage.php','apps/chiqui-market/src/app.php','apps/chiqui-market/database/schema.sql','apps/viapass/manage.mjs','apps/viapass/src/database.mjs','apps/viapass/database/schema.sql','apps/viapass/server.mjs'];
const sourceHashes=sourceFiles.map(file=>({file,sha256:sha(resolve(root,file))}));
const originals=['vulnerable','secure'].flatMap(mode=>['chiqui','viapass'].map(app=>({file:`runtime/${mode}/${app}.sqlite`,mode,app,system:app==='chiqui'?'LAB-A':'LAB-B'})));
for(const item of originals){if(!existsSync(resolve(root,item.file)))throw new Error('Original inexistente: '+item.file);item.sha256=sha(resolve(root,item.file));}
const portScript="$ErrorActionPreference='Stop'; $rows=@(Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in @(8081,8082,8181,8182) } | Select-Object LocalAddress,LocalPort,OwningProcess); ConvertTo-Json -InputObject $rows -Compress";
const ports=()=>JSON.parse(command('powershell.exe',['-NoProfile','-Command',portScript]).stdout||'[]');
const listenersBefore=ports();
if(listenersBefore.length)throw new Error('Hay servidores activos en puertos del laboratorio.');
const sidecars=originals.flatMap(item=>['-wal','-shm','-journal'].filter(suffix=>existsSync(resolve(root,item.file+suffix))).map(suffix=>item.file+suffix));
if(sidecars.length)throw new Error('Se encontraron archivos auxiliares SQLite; requieren evaluacion previa.');

register(write('plan.json',{paper:'LC-DAT-04',started_at:started,responsible:'Jhamil Calixto Mamani Quea',technical_author:'Codex, asistencia técnica',reviewer:'Jose Luis Gutierrez Morales; pendiente',commit,criterion:'CTRL-DAT-03, componente de copia: preservar integridad, conteos y valores seleccionados',scope:'Cuatro originales locales: dos sistemas por dos modos; sin restauracion',procedure:['Establecer baseline y verificar ausencia de servidores en los cuatro puertos y auxiliares SQLite','Leer originales con node:sqlite en modo readOnly','Ejecutar el comando existente de copia una vez por modo','Abrir las cuatro copias con readOnly; comprobar integridad y relaciones','Comparar conteos, esquema, huellas logicas de filas y valores de referencia','Conservar SHA-256 de originales, copias, registros y manifiestos'],selection:'Censo de las cuatro bases y de todas sus tablas de usuario; valores de negocio seleccionados',exclusions:['No restauracion: corresponde a LC-DAT-05','No Docker, produccion, frecuencia de respaldo, retencion, cifrado ni almacenamiento externo','No escrituras concurrentes ni recuperacion de desastre'],data:'Solo datos sinteticos locales; no se imprimen hashes de contrasena'}),'Plan, criterio, población y selección');
register(write('fuentes.json',{captured_at:new Date().toISOString(),commit,files:sourceHashes,procedure:{file:rel(fileURLToPath(import.meta.url)),sha256:sha(fileURLToPath(import.meta.url))}}),'Fuentes, versión y huellas del procedimiento');
const baselineResult=command(process.execPath,['scripts/baseline.mjs']);
const baselinePath=baselineResult.stdout.trim().split(/\r?\n/).at(-1);
const baseline=JSON.parse(readFileSync(baselinePath,'utf8'));
register(write('baseline.json',{...baseline,working_tree:git(['status','--porcelain']),command:baselineResult.command}),'Baseline real y cambios previos del árbol');
register(write('PRECONDICIONES.json',{captured_at:new Date().toISOString(),listeners:listenersBefore,ports_checked:[8081,8082,8181,8182],sqlite_sidecars:sidecars,originals,method:'Consulta de listeners del sistema; ausencia de auxiliares y huellas estables. No se afirma ausencia absoluta de cualquier proceso externo.'}),'Precondiciones y huellas iniciales de las cuatro bases');
const procedurePath=resolve(out,'procedimiento.mjs');copyFileSync(fileURLToPath(import.meta.url),procedurePath);register(procedurePath,'Procedimiento de auditoría ejecutado');

function snapshot(path,app){
    const db=new DatabaseSync(path,{readOnly:true});
    const queryLog=[];
    const all=(sql,...parameters)=>{queryLog.push({sql,parameters});return db.prepare(sql).all(...parameters);};
    const qi=value=>'"'+value.replaceAll('"','""')+'"';
    try{
        db.exec('PRAGMA query_only=ON; BEGIN');
        const sqlite=all('SELECT sqlite_version() AS version')[0].version;
        const integrity=all('PRAGMA integrity_check');
        const foreignKeys=all('PRAGMA foreign_key_check');
        const schema=all("SELECT type,name,tbl_name,sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name");
        const tables=schema.filter(row=>row.type==='table').map(row=>row.name).sort();
        const tableChecks=tables.map(table=>{
            const columns=all(`PRAGMA table_info(${qi(table)})`);
            const order=columns.filter(column=>column.pk).sort((a,b)=>a.pk-b.pk).map(column=>qi(column.name)).join(',')||'rowid';
            const rows=all(`SELECT * FROM ${qi(table)} ORDER BY ${order}`);
            // The row digest covers every stored column. Password hashes are not written to evidence.
            return {table,count:rows.length,columns:columns.map(column=>column.name),rows_sha256:digest(stable(rows))};
        });
        let references;
        if(app==='chiqui'){
            references={
                products:all('SELECT id,price_cents,stock FROM products ORDER BY id'),
                orders:all('SELECT id,user_id,total_cents,status FROM orders ORDER BY id'),
                order_items:all('SELECT id,order_id,product_id,quantity,price_cents FROM order_items ORDER BY id'),
                totals:all('SELECT (SELECT COALESCE(SUM(total_cents),0) FROM orders) AS order_total_cents,(SELECT COALESCE(SUM(quantity*price_cents),0) FROM order_items) AS item_total_cents,(SELECT COALESCE(SUM(stock),0) FROM products) AS stock_units,(SELECT COALESCE(SUM(stock*price_cents),0) FROM products) AS stock_catalog_value_cents')[0],
                order_reconciliation:all('SELECT o.id,o.total_cents,COALESCE(SUM(i.quantity*i.price_cents),0) AS item_total_cents,o.total_cents-COALESCE(SUM(i.quantity*i.price_cents),0) AS difference_cents FROM orders o LEFT JOIN order_items i ON i.order_id=o.id GROUP BY o.id ORDER BY o.id'),
            };
        }else{
            references={
                accounts:all('SELECT id,role,balance_cents FROM users ORDER BY id'),
                vehicles:all('SELECT id,user_id,plate,category FROM vehicles ORDER BY id'),
                tariffs:all('SELECT id,category,price_cents FROM tariffs ORDER BY id'),
                crossings:all('SELECT id,event_id,vehicle_id,user_id,station,charged_cents FROM crossings ORDER BY id'),
                ledger:all('SELECT id,user_id,amount_cents,kind,reference FROM ledger ORDER BY id'),
                totals:all("SELECT (SELECT COALESCE(SUM(balance_cents),0) FROM users) AS account_balances_cents,(SELECT COALESCE(SUM(amount_cents),0) FROM ledger) AS ledger_net_cents,(SELECT COALESCE(SUM(charged_cents),0) FROM crossings) AS crossing_charges_cents,(SELECT -COALESCE(SUM(amount_cents),0) FROM ledger WHERE kind='paso') AS crossing_debits_cents")[0],
                balance_reconciliation:all('SELECT u.id,u.balance_cents,COALESCE(SUM(l.amount_cents),0) AS ledger_cents,u.balance_cents-COALESCE(SUM(l.amount_cents),0) AS difference_cents FROM users u LEFT JOIN ledger l ON l.user_id=u.id GROUP BY u.id ORDER BY u.id'),
            };
        }
        db.exec('ROLLBACK');
        const logical={schema,table_checks:tableChecks,references};
        return {captured_at:new Date().toISOString(),file:rel(path),sha256:sha(path),bytes:statSync(path).size,opened_read_only:true,sqlite,integrity,foreign_key_exceptions:foreignKeys,schema,table_checks:tableChecks,references,logical_sha256:digest(stable(logical)),queries:queryLog};
    }finally{db.close();}
}

const before=new Map();
for(const item of originals){
    const state=snapshot(resolve(root,item.file),item.app);before.set(item.file,state);
    register(write(`${item.system}-${item.mode}-original.json`,{paper:'LC-DAT-04',system:item.system,mode:item.mode,state}),'Estado y valores de referencia del original',item.system,item.mode);
}
const jobs=[];
for(const mode of ['vulnerable','secure']){
    const backupRoot=resolve(root,'backups',mode);const previous=new Set(existsSync(backupRoot)?readdirSync(backupRoot):[]);
    const start=Date.now();const executedAt=new Date().toISOString();
    const result=command(process.execPath,['scripts/lab.mjs','backup',`--mode=${mode}`]);
    const added=readdirSync(backupRoot).filter(name=>!previous.has(name));
    if(added.length!==1)throw new Error('No se identifica un unico directorio de respaldo nuevo.');
    const directory=resolve(backupRoot,added[0]);
    const manifestPath=resolve(directory,'manifest.json');
    const metadata=JSON.parse(readFileSync(manifestPath,'utf8'));
    if(metadata.mode!==mode||metadata.systems.join(',')!=='LAB-A,LAB-B')throw new Error('Manifiesto de copia inesperado.');
    const job={mode,executed_at:executedAt,completed_at:new Date().toISOString(),duration_ms:Date.now()-start,equivalent_documented_command:`npm run backup -- --mode=${mode}`,actual_command:result.command,exit_code:result.exit_code,stdout:result.stdout,stderr:result.stderr,backup_directory:rel(directory),manifest:{file:rel(manifestPath),sha256:sha(manifestPath),data:metadata}};
    register(write(`COMANDO-${mode}.json`,{paper:'LC-DAT-04',...job}),'Ejecución del comando existente y manifiesto de respaldo','Ambos',mode);
    jobs.push(job);
}
const comparisons=[];
for(const item of originals){
    const job=jobs.find(job=>job.mode===item.mode);
    const backupFile=resolve(root,job.backup_directory,item.app+'.sqlite');
    if(!existsSync(backupFile))throw new Error('Copia incompleta');
    const copy=snapshot(backupFile,item.app);const source=before.get(item.file);
    const sourceAfter=snapshot(resolve(root,item.file),item.app);
    const checks={
        source_bytes_unchanged:sha(resolve(root,item.file))===item.sha256,
        source_logical_unchanged:source.logical_sha256===sourceAfter.logical_sha256,
        backup_integrity_ok:copy.integrity.length===1&&copy.integrity[0].integrity_check==='ok',
        backup_foreign_keys_ok:copy.foreign_key_exceptions.length===0,
        table_counts_equal:stable(source.table_checks.map(({table,count})=>({table,count})))===stable(copy.table_checks.map(({table,count})=>({table,count}))),
        all_table_row_hashes_equal:stable(source.table_checks)===stable(copy.table_checks),
        schema_equal:stable(source.schema)===stable(copy.schema),
        reference_values_equal:stable(source.references)===stable(copy.references),
        logical_hash_equal:source.logical_sha256===copy.logical_sha256,
    };
    const comparison={paper:'LC-DAT-04',system:item.system,mode:item.mode,verified_at:new Date().toISOString(),backup_verification:{original_file:item.file,backup_file:rel(backupFile),original_sha256:source.sha256,backup_sha256:copy.sha256,original_bytes:source.bytes,backup_bytes:copy.bytes,table_count:copy.table_checks.length,all_checks_passed:Object.values(checks).every(Boolean),checks},before:{table_counts:source.table_checks.map(({table,count})=>({table,count})),references:source.references,logical_sha256:source.logical_sha256},after:{table_counts:copy.table_checks.map(({table,count})=>({table,count})),references:copy.references,logical_sha256:copy.logical_sha256},source_after:sourceAfter,backup_state:copy};
    const path=write(`${item.system}-${item.mode}-verificacion.json`,comparison);
    const code=register(path,'Verificación de copia frente al original',item.system,item.mode);
    comparisons.push({...comparison.backup_verification,system:item.system,mode:item.mode,evidence_code:code,evidence_file:rel(path),duration_ms:job.duration_ms});
    if(!comparison.backup_verification.all_checks_passed)throw new Error('Fallo de verificaciones: '+path);
}
function csv(name,rows){
    const columns=Object.keys(rows[0]);const quote=value=>'"'+String(value??'').replaceAll('"','""')+'"';
    const path=resolve(out,name);writeFileSync(path,'\ufeff'+[columns.join(','),...rows.map(row=>columns.map(key=>quote(row[key])).join(','))].join('\r\n')+'\r\n');return path;
}
register(csv('INVENTARIO_COPIAS.csv',comparisons.map(item=>({papel:'LC-DAT-04',sistema:item.system,modo:item.mode,original:item.original_file,copia:item.backup_file,sha256_original:item.original_sha256,sha256_copia:item.backup_sha256,bytes_copia:item.backup_bytes,tablas:item.table_count,verificada:item.all_checks_passed,evidencia:item.evidence_code}))),'Inventario de copias identificadas y verificadas');
const countRows=[];const referenceRows=[];
for(const item of comparisons){
    const record=JSON.parse(readFileSync(resolve(root,item.evidence_file),'utf8'));
    for(const row of record.before.table_counts){const after=record.after.table_counts.find(entry=>entry.table===row.table).count;countRows.push({papel:'LC-DAT-04',sistema:item.system,modo:item.mode,tabla:row.table,original:row.count,copia:after,diferencia:after-row.count,evidencia:item.evidence_code});}
    for(const [key,value] of Object.entries(record.before.references.totals)){const after=record.after.references.totals[key];referenceRows.push({papel:'LC-DAT-04',sistema:item.system,modo:item.mode,metrica:key,unidad:key.endsWith('_cents')?'centavos':'unidades',original:value,copia:after,diferencia:after-value,evidencia:item.evidence_code});}
}
register(csv('CONTEOS_ANTES_DESPUES.csv',countRows),'Conteos de todas las tablas: origen y copia');
register(csv('VALORES_REFERENCIA.csv',referenceRows),'Totales y valores seleccionados: origen y copia');
const listenersAfter=ports();
if(listenersAfter.length)throw new Error('Listeners inesperados al cierre.');
const sourcesAfter=sourceFiles.map(file=>({file,sha256:sha(resolve(root,file))}));
if(stable(sourceHashes)!==stable(sourcesAfter))throw new Error('Cambio una fuente auditada.');
for(const item of originals)if(sha(resolve(root,item.file))!==item.sha256)throw new Error('Cambio un original.');
register(write('CONSERVACION.json',{checked_at:new Date().toISOString(),source_files_unchanged:sourceHashes,original_databases_unchanged:originals,listeners_after:listenersAfter,backup_files:comparisons.map(item=>({file:item.backup_file,sha256:item.backup_sha256})),no_restore_executed:true}),'Conservación de originales, fuentes y copias al cierre');
const summary={paper:'LC-DAT-04',started_at:started,completed_at:new Date().toISOString(),responsible:'Jhamil Calixto Mamani Quea',technical_author:'Codex, asistencia técnica',reviewer:'Jose Luis Gutierrez Morales; pendiente',commit,baseline,backup_jobs:jobs,verified_copies:comparisons,source_files_unchanged:sourceHashes.length,original_databases_unchanged:originals,table_count_comparisons:countRows.length,reference_total_comparisons:referenceRows.length,all_checks_passed:comparisons.every(row=>row.all_checks_passed),conclusion:'Las cuatro copias preservan integridad, esquema, filas, conteos y valores seleccionados. Los originales permanecen inalterados. No se ejecuta restauracion, actividad reservada a LC-DAT-05.',limitations:'Copia local con aplicaciones detenidas; no se prueban concurrencia, recuperacion, retencion, cifrado ni almacenamiento externo.'};
register(write('resumen.json',summary),'Resumen de resultados y conclusión del procedimiento');
const registry=csv('REGISTRO_EVIDENCIA.csv',evidence);
const files=[...evidence.map(row=>({file:row.archivo,sha256:row.sha256})),{file:rel(registry),sha256:sha(registry)},...jobs.map(job=>({file:job.manifest.file,sha256:job.manifest.sha256})),...comparisons.map(row=>({file:row.backup_file,sha256:row.backup_sha256}))];
const manifest=write('manifest.json',{paper:'LC-DAT-04',created_at:new Date().toISOString(),files});writeFileSync(manifest+'.sha256',sha(manifest)+'\n');
console.log(JSON.stringify({evidence_directory:rel(out),verified_copies:comparisons.map(({system,mode,backup_file,all_checks_passed})=>({system,mode,backup_file,all_checks_passed})),table_count_comparisons:countRows.length,reference_total_comparisons:referenceRows.length,evidence_records:evidence.length},null,2));
