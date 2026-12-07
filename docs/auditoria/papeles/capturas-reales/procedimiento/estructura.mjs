// LC-DAT-01: contraste estructural de VíaPass entre modos (solo lectura).
import {DatabaseSync} from 'node:sqlite';
for(const modo of ['vulnerable','secure']){
  const d=new DatabaseSync(`runtime/${modo}/viapass.sqlite`,{readOnly:true});
  const tablas=d.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(t=>t.name);
  const fks=tablas.reduce((n,t)=>n+d.prepare(`PRAGMA foreign_key_list(${t})`).all().length,0);
  const unicos=d.prepare("PRAGMA index_list(crossings)").all().filter(i=>i.unique).map(i=>`${i.name}(${d.prepare(`PRAGMA index_info(${i.name})`).all().map(c=>c.name)})`);
  console.log(`[${modo}] tablas=${tablas.length} fk_declaradas=${fks} integrity_check=${d.prepare('PRAGMA integrity_check').get().integrity_check} fk_violaciones=${d.prepare('PRAGMA foreign_key_check').all().length}`);
  console.log(`          indices unicos en crossings: ${unicos.join(', ')||'NINGUNO sobre event_id'}`);
}
