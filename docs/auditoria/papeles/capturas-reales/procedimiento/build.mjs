import fs from 'node:fs';import crypto from 'node:crypto';
const R='C:/2026-2/Auditoria/ketanolab-apps/',D=R+'docs/auditoria/papeles/capturas-reales/';
const F='127.0.0.1';
const caps=[
['CAP-REAL-DAT01-estructura','LC-DAT-01','Terminal','node ../pasos/estructura.mjs; node ../pasos/verificar_copia.mjs','VíaPass: 6 tablas y 4 FK declaradas en ambos modos, integrity_check=ok y 0 violaciones; en vulnerable no existe índice único sobre event_id, en corregido existe unique_crossing_event(event_id).'],
['CAP-REAL-DAT02-CM04-vulnerable','LC-DAT-02',`Edge ${F}:8081`,`http://${F}:8081/?pedidos=vulnerable#pedidos`,'Chiqui Market vulnerable, CM-04: tras enviar price_cents=1 para el producto 1, "Mis pedidos" muestra el pedido #1003 por Bs 0,01.'],
['CAP-REAL-DAT02-CM04-secure','LC-DAT-02',`Edge ${F}:8181`,`http://${F}:8181/?pedidos=secure#pedidos`,'Chiqui Market corregido, CM-04: con el mismo envío (price_cents=1) el pedido #1003 se registra por Bs 65,00, el precio del servidor.'],
['CAP-REAL-DAT03-VP04-vulnerable','LC-DAT-03',`Edge ${F}:8082`,`http://${F}:8082/?mov=vulnerable#movimientos`,'VíaPass vulnerable, VP-04: el evento AUD-REPLAY-01 enviado tres veces para el vehículo 101 aparece como tres pasos de -Bs 8,00 en Movimientos; también se ve la recarga de Bs 50,00 (LC-DAT-02, B01).'],
['CAP-REAL-DAT03-VP04-secure','LC-DAT-03',`Edge ${F}:8182`,`http://${F}:8182/?mov=secure#movimientos`,'VíaPass corregido, VP-04: el mismo evento AUD-REPLAY-01 enviado tres veces genera un solo paso de -Bs 8,00; los reenvíos devolvieron 200 con el registro previo y la colisión con otro vehículo devolvió 409.'],
['CAP-REAL-DAT04-copia','LC-DAT-04','Terminal','node scripts/lab.mjs backup --mode=vulnerable|secure; Get-FileHash; node ../pasos/verificar_copia.mjs backups','Cuatro copias SQLite creadas con el comando existente, con su SHA-256, integrity_check=ok, 0 violaciones de FK y conteos por tabla.'],
['CAP-REAL-DAT05-alterado-vulnerable','LC-DAT-05',`Edge ${F}:8081`,`http://${F}:8081/?pedidos-alterado=vulnerable#pedidos`,'Chiqui Market vulnerable, estado alterado: después de la copia se registró el pedido #1004 por Bs 65,00.'],
['CAP-REAL-DAT05-alterado-secure','LC-DAT-05',`Edge ${F}:8181`,`http://${F}:8181/?pedidos-alterado=secure#pedidos`,'Chiqui Market corregido, estado alterado: después de la copia se registró el pedido #1004 por Bs 65,00.'],
['CAP-REAL-DAT05-restauracion','LC-DAT-05','Terminal','node scripts/lab.mjs restore --mode=vulnerable|secure --from=backups/... --confirm=RESTORE','Con los puertos cerrados (0 listeners) se restauraron las copias; el comando tardó 304 ms en vulnerable y 323 ms en corregido; los conteos vuelven a orders=3 y el SHA-256 restaurado es IGUAL al de la copia en las cuatro bases.'],
['CAP-REAL-DAT05-recuperado-vulnerable','LC-DAT-05',`Edge ${F}:8081`,`http://${F}:8081/?pedidos-recuperado=vulnerable#pedidos`,'Chiqui Market vulnerable, estado recuperado: tras reiniciar el servicio desaparece el pedido #1004 y quedan #1003 (Bs 0,01) y #1001.'],
['CAP-REAL-DAT05-recuperado-secure','LC-DAT-05',`Edge ${F}:8181`,`http://${F}:8181/?pedidos-recuperado=secure#pedidos`,'Chiqui Market corregido, estado recuperado: tras reiniciar el servicio desaparece el pedido #1004 y quedan #1003 (Bs 65,00) y #1001.'],
];
const rows=[];const q=s=>'"'+String(s).replaceAll('"','""')+'"';
for(const [id,papel,vent,ref,desc] of caps){
  const f=D+id+'.png';const st=fs.statSync(R+'artifacts/CAPTURAS-REALES/2026-12-07T18-56-34Z/capturas/'+id+'.png');const utc=st.mtime.toISOString();
  const local=new Date(st.mtimeMs-4*3600e3).toISOString().slice(0,19).replace('T',' ');
  rows.push({id,papel,vent,ref,desc,utc,local,sha:crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),file:`capturas-reales/${id}.png`});
}
const head='codigo,papel,ventana,url_o_comando,descripcion,hora_local_la_paz,fecha_captura_utc,resolucion,sha256_imagen,archivo,entorno,commit,revision';
fs.writeFileSync(R+'docs/auditoria/papeles/REGISTRO_CAPTURAS_REALES.csv','\uFEFF'+head+'\n'+rows.map(r=>[r.id,r.papel,r.vent,r.ref,r.desc,r.local,r.utc,'1920x1200',r.sha,r.file,'Reproducción en vivo, copia aislada del proyecto, datos sintéticos, loopback','1cea55e (código idéntico a 93a6733 más cambios locales ya confirmados)','Pendiente'].map(q).join(',')).join('\n')+'\n');
fs.writeFileSync(D+'procedimiento/capturas.json',JSON.stringify(rows,null,1));
console.log(rows.map(r=>r.id+' '+r.local).join('\n'));
