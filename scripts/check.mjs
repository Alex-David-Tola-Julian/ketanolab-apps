import {spawnSync} from 'node:child_process';
import {readdirSync,statSync,existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {root} from './sync-assets.mjs';
const php=process.env.PHP_BIN||(process.platform==='win32'&&existsSync('C:/xampp/php/php.exe')?'C:/xampp/php/php.exe':'php');
function files(dir){return readdirSync(dir).filter(n=>!['.git','runtime','backups','dist','node_modules','artifacts','legacy'].includes(n)).flatMap(n=>statSync(resolve(dir,n)).isDirectory()?files(resolve(dir,n)):[resolve(dir,n)]);}
let errors=0;
for(const file of files(resolve(root,'apps')).concat(files(resolve(root,'scripts')),files(resolve(root,'shared')),files(resolve(root,'tests')))){
 if(file.endsWith('.mjs')||file.endsWith('.js')||file.endsWith('.php')){
  const r=spawnSync(file.endsWith('.php')?php:process.execPath,file.endsWith('.php')?['-l',file]:['--check',file],{encoding:'utf8'});
  if(r.error||r.status!==0){console.error(r.error||r.stderr||r.stdout);errors++;}
 }
}
const printed=new Set();
for(const file of files(root).filter(f=>f.endsWith('.md')&&!f.includes(`${resolve(root,'runtime')}`)&&!f.includes(`${resolve(root,'legacy')}`)&&!f.includes(`${resolve(root,'.git')}`))){
 const text=readFileSync(file,'utf8');for(const [,link]of text.matchAll(/\]\(([^)]+)\)/g)){if(link.includes('://')||link.startsWith('#'))continue;const target=resolve(file,'..',link.split('#')[0]);if(!existsSync(target)&&!printed.has(target)){console.error('Enlace local roto:',file,link);printed.add(target);errors++;}}
}
console.log(errors?'Errores: '+errors:'Sintaxis y enlaces locales correctos.');process.exitCode=errors?1:0;
