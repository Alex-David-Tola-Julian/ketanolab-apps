import {execFileSync} from 'node:child_process';
export const ART=process.env.ART;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));export {sleep};
export async function connect(){
  const list=await (await fetch('http://127.0.0.1:9333/json/list')).json();
  const t=list.find(x=>x.type==='page');const ws=new WebSocket(t.webSocketDebuggerUrl);
  await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
  const send=(method,params={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
  const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,400));return r.result.result.value};
  const go=async url=>{await send('Page.navigate',{url});await sleep(1500)};
  return {send,ev,go,close:()=>ws.close()};
}
export function shot(name,extra=[]){const out=`${ART}/capturas/${name}.png`;execFileSync('powershell',['-NoProfile','-File','C:/Users/ASUS_TUF/AppData/Local/Temp/claude/s/411349656835/scratchpad/shot.ps1',out,...extra]);return out}
