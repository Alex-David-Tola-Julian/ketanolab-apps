import * as m from './cdp.mjs';import fs from 'node:fs';
const c=await m.connect();
const log=[];const rec=(k,v)=>{log.push({k,at:new Date().toISOString(),v});console.log(k,JSON.stringify(v).slice(0,200))};
const API=`window.api=async(p,method='GET',body)=>{const s=await (await fetch('/api/session')).json();const r=await fetch(p,{method,headers:{'Content-Type':'application/json','X-CSRF-Token':s.csrf},body:body?JSON.stringify(body):undefined});let j=null;try{j=await r.json()}catch(e){}return {status:r.status,body:j}};true`;
const go=async u=>{await c.go(u);await c.ev(API)};
const login=e=>c.ev(`api('/api/login','POST',{email:'${e}',password:'Practica-2026!'}).then(r=>r.status)`);
for(const [mode,pa,pb] of [['vulnerable',8081,8082],['secure',8181,8182]]){
  await c.send('Network.clearBrowserCookies');await go(`http://127.0.0.1:${pa}/?inicio=${mode}`);
  rec(`${mode}.chiqui.login`,await login('lucia@example.test'));
  rec(`${mode}.chiqui.checkout_price1`,await c.ev(`api('/api/checkout','POST',{items:[{id:1,quantity:1,price_cents:1}]})`));
  await c.go(`http://127.0.0.1:${pa}/?pedidos=${mode}#pedidos`);await m.sleep(1500);
  m.shot(`CAP-REAL-DAT02-CM04-${mode}`);
  await c.send('Network.clearBrowserCookies');await go(`http://127.0.0.1:${pb}/?inicio=${mode}`);
  rec(`${mode}.via.lucia`,await login('lucia@example.test'));
  rec(`${mode}.via.topup5000`,(await c.ev(`api('/api/topups','POST',{amount_cents:5000})`)).status);
  await c.ev(`api('/api/logout','POST')`);
  rec(`${mode}.via.operador`,await login('operador@example.test'));
  for(const [i,v] of [[1,101],[2,101],[3,101],[4,201]]) rec(`${mode}.via.paso${i}.veh${v}`,await c.ev(`api('/api/crossings','POST',{vehicle_id:${v},event_id:'AUD-REPLAY-01'})`));
  await c.ev(`api('/api/logout','POST')`);
  rec(`${mode}.via.lucia2`,await login('lucia@example.test'));
  rec(`${mode}.via.ledger`,await c.ev(`api('/api/ledger').then(r=>r.body.items.map(i=>[i.kind,i.amount_cents]))`));
  rec(`${mode}.via.saldo`,await c.ev(`api('/api/session').then(r=>r.body.user.balance_cents)`));
  await c.go(`http://127.0.0.1:${pb}/?mov=${mode}#movimientos`);await m.sleep(1800);
  m.shot(`CAP-REAL-DAT03-VP04-${mode}`);
}
fs.writeFileSync(process.env.ART+'/registro_escenarios.json',JSON.stringify(log,null,1));c.close();
