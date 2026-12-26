import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';import {execSync} from 'child_process';
const r=createRequire(import.meta.url);let pw;try{pw=r('playwright')}catch{pw=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright')}
const mt={html:'text/html',js:'text/javascript',json:'application/json',woff2:'font/woff2'};
const s=http.createServer((q,a)=>{const f=path.join('web',decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{a.writeHead(e?404:200,{'content-type':mt[f.split('.').pop()]||'application/octet-stream'});a.end(d)})}).listen(0);
const b=await pw.chromium.launch();const p=await b.newPage({viewport:{width:1800,height:1450}});p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://localhost:${s.address().port}/cast.html`);await p.waitForFunction('window.ok',null,{timeout:20000}).catch(e=>console.log('timeout'));await p.screenshot({path:'work/cast.png'});await b.close();s.close();
