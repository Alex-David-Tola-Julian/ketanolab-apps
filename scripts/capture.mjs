import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {root} from './sync-assets.mjs';
const flags=Object.fromEntries(process.argv.slice(2).map(v=>{const i=v.indexOf('=');return [v.slice(2,i),v.slice(i+1)];}));
if(!['LAB-A','LAB-B'].includes(flags.system)||!['vulnerable','secure'].includes(flags.mode)||!/^LC-(?:ACC|COD|SUM|DAT|INF|GOB)-\d{2}$/.test(flags.paper||''))throw new Error('Requiere --system=LAB-A|LAB-B --mode=vulnerable|secure --paper=LC-COD-01 --path=/api/...');
if(!/^\/api\/[a-zA-Z0-9/?=&_%.-]+$/.test(flags.path||'')||flags.path.startsWith('//')||/[\r\n]/.test(flags.path))throw new Error('Ruta de API local inválida.');
const port=(flags.system==='LAB-A'?8081:8082)+(flags.mode==='secure'?100:0);
const url=`http://127.0.0.1:${port}${flags.path}`;
function redact(value){if(Array.isArray(value))return value.map(redact);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,/csrf|password|token|cookie/i.test(k)?'[omitido]':redact(v)]));return value;}
const response=await fetch(url,{redirect:'manual',headers:process.env.LAB_COOKIE?{Cookie:process.env.LAB_COOKIE}:{}});
const text=await response.text();let body;try{body=redact(JSON.parse(text));}catch{body=text;}
const recorded={captured_at:new Date().toISOString(),paper:flags.paper,system:flags.system,mode:flags.mode,request:{method:'GET',path:flags.path,authenticated:Boolean(process.env.LAB_COOKIE)},response:{status:response.status,headers:Object.fromEntries(['content-type','content-security-policy','x-frame-options','x-content-type-options','x-lab-system'].map(k=>[k,response.headers.get(k)])),body},commit:spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout?.trim()};
const serialized=JSON.stringify(recorded,null,2);const sha256=createHash('sha256').update(serialized).digest('hex');const dir=resolve(root,'artifacts',flags.paper);mkdirSync(dir,{recursive:true});const stem=new Date().toISOString().replaceAll(/[:.]/g,'-');const file=resolve(dir,stem+'.json');writeFileSync(file,serialized);writeFileSync(file+'.sha256',sha256+'\n');console.log(JSON.stringify({file,sha256,status:response.status}));
