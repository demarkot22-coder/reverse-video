// node render.mjs <outdir> <frames: "0-99" or "3,8,12"> <baseurl> [w] [ss]   (existing frames are skipped)
import {createRequire} from 'module';import fs from 'fs';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const [out,spec,base,w='720',ss='1.5']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const fr=spec.split(',').flatMap(s=>{const m=s.match(/^(\d+)-(\d+)(?::(\d+))?$/);if(!m)return[+s];const r=[];for(let i=+m[1];i<=+m[2];i+=+(m[3]||1))r.push(i);return r}).filter(f=>!fs.existsSync(`${out}/f${String(f).padStart(4,'0')}.jpg`));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']});const p=await b.newPage();let bad=0;p.on('console',m=>{if(!m.text().includes('ReadPixels')&&['error','warning'].includes(m.type())&&bad++<12)console.log('[page]',m.text().slice(0,700))});p.on('pageerror',e=>{console.log('[pageerror]',e.stack?.slice(0,900));});
await p.goto(`${base}/?w=${w}&ss=${ss}`);await p.waitForFunction('window.ready',null,{timeout:120000});
const t0=Date.now();for(const f of fr){const d=await p.evaluate(f=>window.frame(f),f);const n=`${out}/f${String(f).padStart(4,'0')}.jpg`;fs.writeFileSync(n+'.tmp',Buffer.from(d.split(',')[1],'base64'));fs.renameSync(n+'.tmp',n)}
console.log(out,fr.length,'frames',((Date.now()-t0)/Math.max(1,fr.length)/1000).toFixed(2),'s/frame');await b.close();
