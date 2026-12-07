import {mkdirSync,cpSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {root,sync} from './sync-assets.mjs';
sync();const out=resolve(root,'dist');mkdirSync(out,{recursive:true});
for(const [app,path]of [['chiqui-market','chiqui-market'],['viapass','viapass']]){
 const target=resolve(out,path);cpSync(resolve(root,'apps',app,'public'),target,{recursive:true});const html=readFileSync(resolve(target,'index.html'),'utf8').replace('<html lang="es"', '<html lang="es" data-preview="true"');writeFileSync(resolve(target,'index.html'),html);
}
cpSync(resolve(root,'apps/preview'),out,{recursive:true});
writeFileSync(resolve(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
console.log('Demo estática generada en dist/. No contiene PHP, bases de datos, API ni archivos del laboratorio.');
