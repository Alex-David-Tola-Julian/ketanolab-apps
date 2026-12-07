import {db,dbPath} from './src/database.mjs';
const command=process.argv[2]||'init';
if(command==='init')console.log(JSON.stringify({system:'LAB-B',node:process.version,sqlite:db.prepare('SELECT sqlite_version() AS version').get().version,database:dbPath},null,2));
else if(command==='backup'){
 const target=process.argv[3];if(!target)throw new Error('Destino requerido.');
 db.exec("VACUUM INTO '"+target.replaceAll("'","''")+"'");console.log('Copia SQLite creada');
}else throw new Error('Comando no reconocido.');
db.close();
