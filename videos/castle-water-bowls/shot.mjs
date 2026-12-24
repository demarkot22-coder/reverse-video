import {createRequire} from 'module';const require=createRequire(import.meta.url);
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
import http from 'http';import fs from 'fs';import path from 'path';
export const root=new URL('./web/',import.meta.url).pathname;
export const T={'.js':'text/javascript','.html':'text/html','.json':'application/json','.woff2':'font/woff2'};
export function serve(){return new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){a.writeHead(404);a.end();}else{a.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});a.end(b);}})}).listen(0,'127.0.0.1',()=>r(s))})}
export {pw};
if(process.argv[2]=='chars'){const s=await serve(),b=await pw.chromium.launch(),p=await b.newPage({viewport:{width:2700,height:2000}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(`http://127.0.0.1:${s.address().port}/chartest.html`);await p.waitForFunction('window.ok',{},{timeout:15000}).catch(()=>console.log('timeout'));await p.screenshot({path:process.argv[3]});await b.close();s.close();}
