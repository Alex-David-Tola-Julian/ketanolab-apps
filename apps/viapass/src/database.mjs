import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scryptSync, timingSafeEqual, randomBytes } from 'node:crypto';
export const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
export const dbPath=process.env.LAB_DB_PATH || resolve(root,'runtime/secure/viapass.sqlite');
mkdirSync(dirname(dbPath),{recursive:true});
export const db=new DatabaseSync(dbPath);
db.exec(readFileSync(new URL('../database/schema.sql',import.meta.url),'utf8'));
db.exec('PRAGMA busy_timeout=5000;');
export function hashPassword(password){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(password,salt,64).toString('hex');}
export function verifyPassword(password,stored){const [salt,hash]=stored.split(':');if(!salt||!hash)return false;const h=Buffer.from(hash,'hex');const p=scryptSync(password,salt,64);return h.length===p.length&&timingSafeEqual(h,p);}
export function seed(){
 if(db.prepare('SELECT COUNT(*) AS n FROM users').get().n)return;
 db.exec('BEGIN');
 try{
  const s=db.prepare('INSERT INTO users VALUES(?,?,?,?,?,?)');
  for(const u of [[1,'Lucía Demo','lucia@example.test','holder',12500],[2,'Mateo Demo','mateo@example.test','holder',9800],[3,'Operador Demo','operador@example.test','operator',0],[4,'Administración Demo','admin@example.test','admin',0]])s.run(u[0],u[1],u[2],hashPassword('Practica-2026!'),u[3],u[4]);
  db.exec(`INSERT INTO vehicles VALUES(101,1,'LAB-101','Suzuki Vitara','Liviano'),(102,1,'LAB-102','Toyota Hilux','Liviano'),(201,2,'LAB-201','Nissan March','Liviano');
   INSERT INTO tariffs VALUES(1,'Liviano',800),(2,'Transporte',1800),(3,'Carga',2500);
   INSERT INTO crossings VALUES(1,'SEMILLA-001',101,1,'Achica Arriba',800,'2026-12-01T08:32:00Z'),(2,'SEMILLA-002',201,2,'Patacamaya',800,'2026-12-02T17:18:00Z');
   INSERT INTO ledger VALUES(1,1,15000,'recarga','SALDO-INICIAL','2026-12-01T07:00:00Z'),(2,1,-800,'paso','SEMILLA-001','2026-12-01T08:32:00Z'),(3,1,-1700,'ajuste_apertura','AJUSTE-DEMO','2026-12-01T08:33:00Z'),(4,2,10600,'recarga','SALDO-INICIAL','2026-12-02T07:00:00Z'),(5,2,-800,'paso','SEMILLA-002','2026-12-02T17:18:00Z');`);
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}
seed();
export function event(actor,action,resource){db.prepare('INSERT INTO audit_events(actor_id,action,resource,created_at) VALUES(?,?,?,?)').run(actor??null,action,resource,new Date().toISOString());}
export function publicUser(u){if(!u)return null;const {password_hash,...safe}=u;return safe;}
