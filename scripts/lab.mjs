import {spawn,spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,rmSync,realpathSync} from 'node:fs';
import {resolve,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {sync} from './sync-assets.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const command=process.argv[2]||'start';const flags=Object.fromEntries(process.argv.slice(3).filter(v=>v.startsWith('--')).map(v=>v.slice(2).split('=')));
const mode=flags.mode||'secure';if(!['secure','vulnerable'].includes(mode))throw new Error('Modo: secure o vulnerable.');
const php=process.env.PHP_BIN||(process.platform==='win32'&&existsSync('C:/xampp/php/php.exe')?'C:/xampp/php/php.exe':'php');
const runtime=resolve(root,'runtime',mode);mkdirSync(runtime,{recursive:true});
const baseEnv={...process.env,LAB_MODE:mode,LAB_ALLOW_VULNERABLE:mode==='vulnerable'?'1':'0'};
const envFor=name=>({...baseEnv,LAB_DB_PATH:resolve(runtime,name+'.sqlite')});
const apps=[{name:'chiqui',cmd:php,args:['apps/chiqui-market/manage.php'],init:['init']},{name:'viapass',cmd:process.execPath,args:['apps/viapass/manage.mjs'],init:['init']}];
function run(cmd,args,env){const result=spawnSync(cmd,args,{cwd:root,env,stdio:'inherit'});if(result.error)throw new Error(`${cmd}: ${result.error.message}. Define PHP_BIN si PHP no está en PATH.`);if(result.status!==0)throw new Error('Comando de administración falló.');}
if(command==='start'){
 sync();for(const a of apps)run(a.cmd,[...a.args,...a.init],envFor(a.name));
 const ports=mode==='vulnerable'?[8081,8082]:[8181,8182];
 const children=[spawn(php,['-S',`127.0.0.1:${ports[0]}`,'-t','apps/chiqui-market/public','apps/chiqui-market/router.php'],{cwd:root,env:envFor('chiqui'),stdio:'inherit'}),spawn(process.execPath,['apps/viapass/server.mjs'],{cwd:root,env:{...envFor('viapass'),PORT:String(ports[1])},stdio:'inherit'})];
 console.log(`\n${mode.toUpperCase()} · Chiqui Market: http://127.0.0.1:${ports[0]} · VíaPass: http://127.0.0.1:${ports[1]}\nCtrl+C detiene ambos servidores.\n`);
 let stopping=false;const stop=()=>{if(stopping)return;stopping=true;for(const c of children)c.kill();};
 for(const c of children){c.on('error',e=>{console.error(e.message);stop();process.exitCode=1;});c.on('exit',(code)=>{if(!stopping){console.error('Un servidor se detuvo.');stop();process.exitCode=code||1;}});}
 for(const s of ['SIGINT','SIGTERM'])process.on(s,stop);
}else if(command==='reset'){
 if(!flags.confirm)throw new Error('Detén los servidores y usa --confirm=RESET para restablecer únicamente los datos de prueba.');
 if(flags.confirm!=='RESET')throw new Error('Confirmación inválida.');
 for(const name of ['chiqui','viapass']){const file=resolve(runtime,name+'.sqlite');if(!file.startsWith(resolve(root,'runtime')+sep))throw new Error('Ruta inválida.');for(const suffix of ['','-wal','-shm'])if(existsSync(file+suffix))rmSync(file+suffix);}
 const sessions=resolve(runtime,'sessions');if(existsSync(sessions))for(const name of (await import('node:fs')).readdirSync(sessions)){const file=resolve(sessions,name);if(file.startsWith(sessions+sep)&&name.startsWith('sess_'))rmSync(file);}
 for(const a of apps)run(a.cmd,[...a.args,'init'],envFor(a.name));
}else if(command==='backup'){
 const target=resolve(root,'backups',mode,new Date().toISOString().replaceAll(/[:.]/g,'-'));mkdirSync(target,{recursive:true});
 for(const a of apps)run(a.cmd,[...a.args,'backup',resolve(target,a.name+'.sqlite')],envFor(a.name));
 writeFileSync(resolve(target,'manifest.json'),JSON.stringify({mode,created_at:new Date().toISOString(),systems:['LAB-A','LAB-B']},null,2));console.log('Copia:',target);
}else if(command==='restore'){
 if(flags.confirm!=='RESTORE'||!flags.from)throw new Error('Detén servidores y usa --from=backups/... --confirm=RESTORE.');
 const from=realpathSync(resolve(root,flags.from));const backupRoot=realpathSync(resolve(root,'backups'));if(!from.startsWith(backupRoot+sep))throw new Error('Solo se aceptan copias dentro de backups/.');
 const metadata=JSON.parse(readFileSync(resolve(from,'manifest.json'),'utf8'));if(metadata.mode!==mode)throw new Error('La copia pertenece a otro modo.');
 for(const a of apps){const src=resolve(from,a.name+'.sqlite');if(!existsSync(src))throw new Error('Copia incompleta.');}
 for(const a of apps){const target=resolve(runtime,a.name+'.sqlite');for(const suffix of ['-wal','-shm'])if(existsSync(target+suffix))rmSync(target+suffix);copyFileSync(resolve(from,a.name+'.sqlite'),target);run(a.cmd,[...a.args,'init'],envFor(a.name));}
 console.log('Restauración completada. Verifica conteos y saldos antes de concluir el papel DAT.');
}else throw new Error('Comando: start, reset, backup o restore.');
