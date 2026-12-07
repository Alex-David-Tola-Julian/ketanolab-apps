import './build-preview.mjs';
import {createServer} from 'node:http';
import {readFileSync,realpathSync,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {root} from './sync-assets.mjs';
const dir=realpathSync(resolve(root,'dist'));
createServer((req,res)=>{try{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
 const url=new URL(req.url,'http://localhost');let path=decodeURIComponent(url.pathname);if(path.endsWith('/'))path+='index.html';
 const file=realpathSync(resolve(dir,'.'+path));if(!file.startsWith(dir+sep)||!statSync(file).isFile())throw new Error();
 const type={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.txt':'text/plain'}[extname(file)];if(!type)throw new Error();
 res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"});res.end(req.method==='HEAD'?'':readFileSync(file));
}catch{res.writeHead(404);res.end('Recurso no encontrado.');}}).listen(Number(process.env.PREVIEW_PORT||4173),'127.0.0.1',()=>console.log('Demostración segura: http://127.0.0.1:'+(process.env.PREVIEW_PORT||4173)));
