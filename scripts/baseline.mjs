import {spawnSync} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {root} from './sync-assets.mjs';
const git=args=>spawnSync('git',args,{cwd:root,encoding:'utf8'}).stdout?.trim()||null;
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const php=process.env.PHP_BIN||(process.platform==='win32'&&existsSync('C:/xampp/php/php.exe')?'C:/xampp/php/php.exe':'php');
const version=spawnSync(php,['-r',"echo json_encode(['php'=>PHP_VERSION,'pdo_drivers'=>PDO::getAvailableDrivers(),'sqlite'=>(new PDO('sqlite::memory:'))->query('SELECT sqlite_version()')->fetchColumn()]);"],{encoding:'utf8'});
let phpInfo;try{phpInfo=JSON.parse(version.stdout);}catch{phpInfo={error:'PHP o PDO_SQLite no disponible en esta máquina'};}
const {DatabaseSync}=await import('node:sqlite');const db=new DatabaseSync(':memory:');const sqlite=db.prepare('SELECT sqlite_version() AS version').get().version;db.close();
const files=['package-lock.json','apps/chiqui-market/src/app.php','apps/chiqui-market/router.php','apps/chiqui-market/database/schema.sql','apps/viapass/server.mjs','apps/viapass/src/database.mjs','apps/viapass/database/schema.sql','compose.yaml','vercel.json'];
const record={captured_at:new Date().toISOString(),commit:git(['rev-parse','HEAD']),branch:git(['branch','--show-current']),working_tree_dirty:Boolean(git(['status','--porcelain'])),node:process.version,node_sqlite:sqlite,php:phpInfo,files:files.map(path=>({path,sha256:sha(resolve(root,path))})),note:'Registrar también el modo y la base restablecida en cada papel. El commit identifica código; dirty=true significa que existen cambios locales no representados por ese commit.'};
const dir=resolve(root,'artifacts/baselines');mkdirSync(dir,{recursive:true});const path=resolve(dir,new Date().toISOString().replaceAll(/[:.]/g,'-')+'.json');writeFileSync(path,JSON.stringify(record,null,2));console.log(path);
