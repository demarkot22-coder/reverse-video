// node render.mjs <dir> <frames "0-99" or "5,40"> [workers] [scale]
import{createRequire}from'module';import fs from'fs';import{serve}from'./serve.mjs';const{chromium}=createRequire('/')('playwright');
const[dir,spec,nw='3',scale='1']=process.argv.slice(2);fs.mkdirSync(dir,{recursive:true});
let F=spec.split(',').flatMap(x=>{const[a,b,st]=x.split('-').map(Number);return b===undefined?[a]:Array.from({length:Math.floor((b-a)/(st||1))+1},(_,i)=>a+i*(st||1))});
const fn=f=>`${dir}/f${String(f).padStart(4,'0')}.jpg`;if(process.env.RESUME)F=F.filter(f=>!fs.existsSync(fn(f)));
const s=await serve('.');const t0=Date.now();let done=0,ix=0,err=0;
await Promise.all(Array.from({length:+nw},async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);err=1});p.on('console',m=>{if(m.type()=='error'||/THREE/.test(m.text()))console.log('LOG',m.text().slice(0,300))});
 await p.goto(`http://127.0.0.1:${s.address().port}/web/index.html`);await p.waitForFunction('window.ready',null,{timeout:90000});
 while(ix<F.length&&!err){const f=F[ix++];const d=await p.evaluate(([f,s])=>window.renderFrame(f,.94,s),[f,+scale]);const n=fn(f);fs.writeFileSync(n+'.tmp',Buffer.from(d.split(',')[1],'base64'));fs.renameSync(n+'.tmp',n);if(++done%50==0||done==F.length)console.log(done,'/',F.length,((Date.now()-t0)/1000).toFixed(0)+'s')}await b.close()}));
s.close();process.exit(err);
