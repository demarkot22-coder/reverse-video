// node render.mjs outdir "0-99,120" [step] ; skips frames that exist
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';import {execSync} from 'child_process';
const r=createRequire(import.meta.url);let pw;try{pw=r('playwright')}catch{pw=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright')}const [,,dir,spec,off='0',mod='1']=process.argv;fs.mkdirSync(dir,{recursive:true});
let F=spec.split(',').flatMap(s=>{const[a,b]=s.split('-').map(Number);return b===undefined?[a]:Array.from({length:b-a+1},(_,i)=>a+i)}).filter((_,i)=>i%+mod==+off);
const mt={html:'text/html',js:'text/javascript',json:'application/json',woff2:'font/woff2'};
const s=http.createServer((q,a)=>{const f=path.join('web',decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{a.writeHead(e?404:200,{'content-type':mt[f.split('.').pop()]||'application/octet-stream'});a.end(d)})}).listen(0);
const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:400,height:400}});let bad=0;
p.on('console',m=>{const t=m.text();if(/error|warn|invalid/i.test(m.type()+t)&&!/GPU stall|favicon|404/.test(t)){if(bad++<6)console.log('CONSOLE',t.slice(0,900))}});p.on('pageerror',e=>console.log('PAGEERROR',e.stack.slice(0,500)));
await p.goto(`http://localhost:${s.address().port}/index.html`);await p.waitForFunction('window.ready',null,{timeout:60000});
const t0=Date.now();let n=0;for(const f of F){const o=`${dir}/f${String(f).padStart(4,'0')}.jpg`;if(fs.existsSync(o))continue;const d=await p.evaluate(f=>window.renderFrame(f),f);fs.writeFileSync(o+'.tmp',Buffer.from(d.split(',')[1],'base64'));fs.renameSync(o+'.tmp',o);n++;}
console.log('done',n,'frames',((Date.now()-t0)/1000/Math.max(1,n)).toFixed(2),'s/frame');await b.close();s.close();
