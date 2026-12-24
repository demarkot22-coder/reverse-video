// node render.mjs outdir list|a-b [step] [query]
import {serve,pw} from './shot.mjs';import fs from 'fs';
const [,,dir,spec,step='1',q='']=process.argv;fs.mkdirSync(dir,{recursive:true});let L=[];for(const s of spec.split(',')){const m=s.split('-').map(Number);if(m.length>1)for(let i=m[0];i<=m[1];i+=+step)L.push(i);else L.push(m[0]);}
if(process.env.RESUME)L=L.filter(f=>!fs.existsSync(`${dir}/f${String(f).padStart(4,'0')}.jpg`));
const s=await serve(),b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();p.on('pageerror',e=>{console.log('ERR',e.stack);process.exit(1)});p.on('console',m=>/error/i.test(m.type())&&console.log('CONSOLE',m.text().slice(0,900)));
await p.goto(`http://127.0.0.1:${s.address().port}/index.html?${q}`,{waitUntil:'commit'});await p.waitForFunction('window.ready',{},{timeout:30000});const t=Date.now();
for(const[i,f]of L.entries()){const d=await p.evaluate(f=>window.renderFrame(f),f);const n=`${dir}/f${String(f).padStart(4,'0')}.jpg`;fs.writeFileSync(n+'.tmp',Buffer.from(d.split(',')[1],'base64'));fs.renameSync(n+'.tmp',n);if(i%50==49)console.log(process.pid,i+1,'/',L.length,((Date.now()-t)/(i+1)/1000).toFixed(2)+'s/f');}
console.log('DONE',L.length,((Date.now()-t)/L.length/1000).toFixed(2)+'s/f');await b.close();s.close();
