export const preview=document.documentElement.dataset.preview==='true';
let csrf='';let previewModule;
export async function request(path,options={}){
 if(preview){previewModule??=await import('./demo.js');return previewModule.handle(document.documentElement.dataset.app,path,options);}
 const response=await fetch(path,{...options,credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf,...options.headers}});
 const data=await response.json();if(!response.ok)throw new Error(data.error||'No se pudo completar la operación.');if(data.csrf)csrf=data.csrf;return data;
}
export const money=value=>new Intl.NumberFormat('es-BO',{style:'currency',currency:'BOB',minimumFractionDigits:2}).format(Number(value)/100).replace('BOB','Bs');
export const date=value=>new Intl.DateTimeFormat('es-BO',{day:'2-digit',month:'short',year:'numeric',timeZone:'America/La_Paz'}).format(new Date(value));
export const $=selector=>document.querySelector(selector);
export function el(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=String(text);if(className)node.className=className;return node;}
export function empty(container,text,onLogin){container.replaceChildren();const box=el('div',text,'empty-state');if(onLogin){const b=el('button','Ingresar a mi cuenta','button dark');b.onclick=onLogin;box.append(el('br'),b);}container.append(box);}
let timer;
export function toast(message){const t=$('#toast');t.textContent=message;t.hidden=false;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,4500);}
export async function action(button,fn){if(button)button.disabled=true;try{return await fn();}catch(e){toast(e.message);return null;}finally{if(button)button.disabled=false;}}
export function renderTable(container,headers,rows){
 const table=el('table');const head=el('thead');const tr=el('tr');for(const h of headers)tr.append(el('th',h));head.append(tr);table.append(head);const body=el('tbody');
 for(const row of rows){const tr=el('tr');for(const value of row){const td=el('td');td.append(value instanceof Node?value:document.createTextNode(String(value)));tr.append(td);}body.append(tr);}table.append(body);container.replaceChildren(table);
}
export function details(container,values){const dl=el('dl',undefined,'key-value');for(const [k,v]of values)dl.append(el('dt',k),el('dd',v));container.replaceChildren(dl);}
export function setupDialogs(){
 document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
 document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
 if(preview){$('#environment-label').textContent='Demostración visual · Datos reiniciados al recargar';const f=$('#login-form');f.elements.email.value='lucia@example.test';f.elements.password.value='Practica-2026!';f.elements.email.readOnly=true;f.elements.password.readOnly=true;f.querySelector('button[type="submit"],button.button').textContent='Entrar a la demostración';}
}
