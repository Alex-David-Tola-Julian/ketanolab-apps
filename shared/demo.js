// Public preview: in-memory UI simulation. No server API, real account, or persistence.
const products=[
 {id:1,name:'Taza de cerámica',category:'Hogar',store:'Tierra Taller',price_cents:6500,stock:18,art:'cup'},
 {id:2,name:'Café de los Yungas',category:'Alimentos',store:'Semilla Local',price_cents:4800,stock:25,art:'coffee'},
 {id:3,name:'Bolso de algodón',category:'Accesorios',store:'Tierra Taller',price_cents:9500,stock:12,art:'bag'},
 {id:4,name:'Miel de altura',category:'Alimentos',store:'Semilla Local',price_cents:4200,stock:20,art:'honey'},
 {id:5,name:'Cuaderno artesanal',category:'Papelería',store:'Tierra Taller',price_cents:3500,stock:30,art:'book'},
 {id:6,name:'Chocolate amazónico',category:'Alimentos',store:'Semilla Local',price_cents:2800,stock:40,art:'chocolate'},
 {id:7,name:'Maceta de barro',category:'Hogar',store:'Tierra Taller',price_cents:5500,stock:15,art:'plant'},
 {id:8,name:'Granola de quinua',category:'Alimentos',store:'Semilla Local',price_cents:3800,stock:24,art:'granola'},
 {id:9,name:'Vela botánica',category:'Hogar',store:'Tierra Taller',price_cents:4500,stock:16,art:'candle'},
 {id:10,name:'Infusión andina',category:'Alimentos',store:'Semilla Local',price_cents:2500,stock:32,art:'tea'},
 {id:11,name:'Estuche textil',category:'Accesorios',store:'Tierra Taller',price_cents:3200,stock:19,art:'pouch'},
 {id:12,name:'Mermelada de mora',category:'Alimentos',store:'Semilla Local',price_cents:3000,stock:21,art:'jam'}
];
let user=null;
const vehicles=[{id:101,user_id:1,plate:'LAB-101',model:'Suzuki Vitara',category:'Liviano'},{id:102,user_id:1,plate:'LAB-102',model:'Toyota Hilux',category:'Liviano'}];
const crossings=[{id:1,event_id:'SEMILLA-001',vehicle_id:101,plate:'LAB-101',station:'Achica Arriba',charged_cents:800,created_at:'2026-12-01T08:32:00Z'}];
const orders=[{id:1001,total_cents:11300,status:'Preparando',created_at:'2026-12-01T10:00:00Z',items:[{quantity:1,name:'Taza de cerámica',price_cents:6500},{quantity:1,name:'Café de los Yungas',price_cents:4800}]}];
const reviews=[{name:'Mateo Demo',body:'Una pieza bonita y hecha con mucho cuidado.'}];
const ledger=[{created_at:'2026-12-01T07:00:00Z',kind:'recarga',reference:'SALDO-INICIAL',amount_cents:15000},{created_at:'2026-12-01T08:32:00Z',kind:'paso',reference:'SEMILLA-001',amount_cents:-800},{created_at:'2026-12-01T08:33:00Z',kind:'ajuste_apertura',reference:'AJUSTE-DEMO',amount_cents:-1700}];
function logged(){if(!user)throw new Error('Entra a la demostración para continuar.');}
export async function handle(app,path,options){
 const method=options.method||'GET';const b=JSON.parse(options.body||'{}');
 if(path==='/api/session')return {user:user?{...user}:null,mode:'preview',csrf:'preview'};
 if(path==='/api/login'){user={id:1,name:'Lucía Demo',email:'lucia@example.test',role:app==='chiqui'?'buyer':'holder',balance_cents:12500};return {user:{...user}};}
 if(path==='/api/logout'){user=null;return {ok:true};}
 if(path==='/api/products')return {items:structuredClone(products)};
 if(path==='/api/reviews'&&method==='GET')return {items:structuredClone(reviews),render_html:false};
 logged();
 if(path==='/api/profile'){if(typeof b.name==='string')user.name=b.name;if(app==='chiqui'&&typeof b.email==='string')user.email=b.email;return {user:{...user}};}
 if(path==='/api/orders')return {items:structuredClone(orders)};
 if(/^\/api\/orders\/\d+$/.test(path)){const o=orders.find(o=>o.id===Number(path.split('/').pop()));if(!o)throw new Error('Pedido no encontrado.');return {...structuredClone(o),customer:user.name,email:user.email};}
 if(path==='/api/checkout'){
  const items=(b.items||[]).map(i=>{const p=products.find(p=>p.id===i.id);const q=Number(i.quantity);if(!p||!Number.isInteger(q)||q<1||q>p.stock)throw new Error('Producto o stock inválidos.');return {p,q};});if(!items.length)throw new Error('El carrito está vacío.');
  const o={id:1002+orders.length,items:items.map(({p,q})=>({quantity:q,name:p.name,price_cents:p.price_cents})),total_cents:items.reduce((s,{p,q})=>s+p.price_cents*q,0),status:'Confirmado',created_at:new Date().toISOString()};items.forEach(({p,q})=>p.stock-=q);orders.unshift(o);return structuredClone(o);
 }
 if(path==='/api/reviews'&&method==='POST'){reviews.unshift({name:user.name,body:String(b.body||'').slice(0,2000)});return {ok:true};}
 if(path==='/api/reports')throw new Error('El reporte de administración no está disponible en la demostración pública.');
 if(path==='/api/vehicles'&&method==='GET')return {items:structuredClone(vehicles)};
 if(path==='/api/vehicles'&&method==='POST'){const v={id:103+vehicles.length,user_id:1,plate:String(b.plate),model:String(b.model),category:'Liviano'};vehicles.push(v);return {id:v.id};}
 if(/^\/api\/vehicles\/\d+$/.test(path)){const v=vehicles.find(v=>v.id===Number(path.split('/').pop()));if(!v)throw new Error('Vehículo no encontrado.');return {...v,owner:user.name,email:user.email};}
 if(path==='/api/crossings'&&method==='GET')return {items:structuredClone(crossings)};
 if(path==='/api/crossings'&&method==='POST')throw new Error('El registro de pasos corresponde al laboratorio local con perfil operador.');
 if(path==='/api/topups'){const n=Number(b.amount_cents);if(!Number.isInteger(n)||n<1000||n>50000)throw new Error('Importe fuera del rango permitido.');user.balance_cents+=n;ledger.unshift({created_at:new Date().toISOString(),kind:'recarga',reference:'DEMO-'+ledger.length,amount_cents:n});return {user:{...user}};}
 if(path==='/api/ledger')return {items:structuredClone(ledger)};
 throw new Error('Función disponible únicamente en el laboratorio local.');
}
