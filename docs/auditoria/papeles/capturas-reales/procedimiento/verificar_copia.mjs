// Comprueba en solo lectura integridad, relaciones declaradas y conteos de tablas.
// Uso: node verificar_copia.mjs <directorio de copias | archivo.sqlite ...>
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
const archivos=[];
for(const a of process.argv.slice(2)){
  if(statSync(a).isDirectory()){for(const modo of readdirSync(a))for(const lote of readdirSync(join(a,modo)))for(const f of readdirSync(join(a,modo,lote)).filter(x=>x.endsWith('.sqlite')))archivos.push(join(a,modo,lote,f));}
  else archivos.push(a);
}
for(const f of archivos){
  const d=new DatabaseSync(f,{readOnly:true});
  const tablas=d.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(t=>`${t.name}=${d.prepare(`SELECT COUNT(*) n FROM ${t.name}`).get().n}`);
  console.log(`${f.replaceAll('\\','/').replace(/^.*?(backups|runtime)\//,'$1/')}  integrity_check=${d.prepare('PRAGMA integrity_check').get().integrity_check}  fk_violaciones=${d.prepare('PRAGMA foreign_key_check').all().length}`);
  console.log(`   ${tablas.join('  ')}`);
}
