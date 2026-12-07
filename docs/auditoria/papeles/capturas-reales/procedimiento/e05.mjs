import {spawn,execFileSync} from 'node:child_process';import fs from 'node:fs';import * as m from './cdp.mjs';
const ART=process.env.ART,S='C:/Users/ASUS_TUF/AppData/Local/Temp/claude/s/411349656835/scratchpad';
const reg=[];const rec=(k,v)=>{reg.push({k,at:new Date().toISOString(),v});console.log(k,JSON.stringify(v).slice(0,160))};
const sh=(f)=>execFileSync('bash',[`${S}/${f}`]);
const start=async()=>{for(const mode of ['vulnerable','secure'])spawn('node',['scripts/lab.mjs','start',`--mode=${mode}`],{cwd:ART+'/proyecto',detached:true,stdio:['ignore',fs.openSync(`${ART}/lab-${mode}.log`,'a'),fs.openSync(`${ART}/lab-${mode}.log`,'a')],env:{...process.env,PHP_BIN:'C:/2026-2/Auditoria/ketanolab-apps/runtime/tools/php/php.exe'}}).unref();await m.sleep(8000);for(const p of [8081,8082,8181,8182])rec('health '+p,await (await fetch(`http://127.0.0.1:${p}/api/health`)).json())};
const close=()=>execFileSync('powershell',['-NoProfile','-Command','Get-Process | ?{$_.MainWindowTitle -like "*AUDITORIA-DAT*"} | %{ $_.CloseMainWindow() | Out-Null }']);
close();await m.sleep(1500);
const dirs={};for(const mo of ['vulnerable','secure'])dirs[mo]=fs.readdirSync(`${ART}/proyecto/backups/${mo}`)[0];rec('copias',dirs);
// 1 alterar
await start();
const c=await m.connect();
const API=`window.api=async(p,method='GET',body)=>{const s=await (await fetch('/api/session')).json();const r=await fetch(p,{method,headers:{'Content-Type':'application/json','X-CSRF-Token':s.csrf},body:body?JSON.stringify(body):undefined});let j=null;try{j=await r.json()}catch(e){}return {status:r.status,body:j}};true`;
for(const [mode,pa] of [['vulnerable',8081],['secure',8181]]){
  await c.send('Network.clearBrowserCookies');await c.go(`http://127.0.0.1:${pa}/?alterar=${mode}`);await c.ev(API);
  rec(mode+' login',await c.ev(`api('/api/login','POST',{email:'lucia@example.test',password:'Practica-2026!'}).then(r=>r.status)`));
  rec(mode+' pedido posterior a la copia',await c.ev(`api('/api/checkout','POST',{items:[{id:1,quantity:1,price_cents:6500}]})`));
  await c.go(`http://127.0.0.1:${pa}/?pedidos-alterado=${mode}#pedidos`);await m.sleep(1500);
  m.shot(`CAP-REAL-DAT05-alterado-${mode}`);
}
c.close();
// 2 detener y restaurar en consola
sh('stop.sh');
const ps=`$Host.UI.RawUI.WindowTitle='AUDITORIA-DAT05'
$env:PHP_BIN='C:/2026-2/Auditoria/ketanolab-apps/runtime/tools/php/php.exe'
Set-Location '${ART.replaceAll('/','\\')}\\proyecto'
function Paso($c){Write-Host ''; Write-Host "PS> $c" -ForegroundColor Cyan; Invoke-Expression $c}
Start-Sleep -Seconds 6
Clear-Host
Write-Host "LC-DAT-05 | reproduccion en vivo | inicio $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz') | servidores detenidos, entorno aislado" -ForegroundColor Yellow
Paso '(Get-NetTCPConnection -LocalPort 8081,8082,8181,8182 -State Listen -ErrorAction SilentlyContinue | Measure-Object).Count'
Paso 'node ../pasos/verificar_copia.mjs runtime/vulnerable/chiqui.sqlite runtime/secure/chiqui.sqlite'
Paso '"vulnerable: {0} ms" -f [int](Measure-Command { node scripts/lab.mjs restore --mode=vulnerable --from=backups/vulnerable/${dirs.vulnerable} --confirm=RESTORE | Out-Null }).TotalMilliseconds'
Paso '"secure: {0} ms" -f [int](Measure-Command { node scripts/lab.mjs restore --mode=secure --from=backups/secure/${dirs.secure} --confirm=RESTORE | Out-Null }).TotalMilliseconds'
Paso 'node ../pasos/verificar_copia.mjs runtime/vulnerable/chiqui.sqlite runtime/secure/chiqui.sqlite'
Paso 'foreach($m in "vulnerable","secure"){foreach($f in "chiqui","viapass"){$b=(Get-FileHash backups/$m/*/$f.sqlite).Hash;$r=(Get-FileHash runtime/$m/$f.sqlite).Hash;"{0}/{1}: copia={2}... restaurado={3}... {4}" -f $m,$f,$b.Substring(0,16),$r.Substring(0,16),$(if($b -eq $r){"IGUAL"}else{"DISTINTO"})}}'
Write-Host ''; Write-Host "Fin $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')" -ForegroundColor Yellow
`;
fs.writeFileSync(`${ART}/pasos/05_restauracion.ps1`,ps);
console.log(execFileSync('node',[`${S}/term.mjs`,`${ART}/pasos/05_restauracion.ps1`.replaceAll('/','\\'),'AUDITORIA-DAT05','CAP-REAL-DAT05-restauracion','16000'],{env:process.env}).toString());
close();await m.sleep(1500);
// 3 reanudar y mostrar recuperado
await start();
const c2=await m.connect();
for(const [mode,pa] of [['vulnerable',8081],['secure',8181]]){
  await c2.send('Network.clearBrowserCookies');await c2.go(`http://127.0.0.1:${pa}/?recuperado=${mode}`);await c2.ev(API);
  await c2.ev(`api('/api/login','POST',{email:'lucia@example.test',password:'Practica-2026!'}).then(r=>r.status)`);
  rec(mode+' pedidos tras restaurar',await c2.ev(`api('/api/orders').then(r=>r.body.items.map(o=>[o.id,o.total_cents]))`));
  await c2.go(`http://127.0.0.1:${pa}/?pedidos-recuperado=${mode}#pedidos`);await m.sleep(1500);
  m.shot(`CAP-REAL-DAT05-recuperado-${mode}`);
}
c2.close();fs.writeFileSync(`${ART}/registro_restauracion.json`,JSON.stringify(reg,null,1));
