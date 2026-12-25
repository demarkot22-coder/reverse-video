// Render frames in parallel: node render.mjs <outDir> <from-to | a,b,c> [scale=1] [workers=4]
// Resumes by default: frames already on disk are skipped. FORCE=1 redraws them. NOCAP=1 leaves captions off.
import { serve, launch } from './serve.mjs'; import path from 'node:path'; import fs from 'node:fs';
const [out, range, scale = '1', workers = '4'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
let list = range.includes('-') ? (([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i))(range.split('-').map(Number)) : range.split(',').map(Number);
const file = f => path.join(out, `f${String(f).padStart(5, '0')}.jpg`); if (!process.env.FORCE) list = list.filter(f => !fs.existsSync(file(f)) || fs.statSync(file(f)).size < 1000);
const total = list.length, t0 = Date.now(); let next = 0, done = 0; if (!total) { console.log('nothing to do'); process.exit(0); }
const s = await serve(path.resolve(import.meta.dirname, '../web'));
// neighbouring frames go to the same worker so card textures get reused
const CH = 6; const take = () => { const a = next; next += CH; return list.slice(a, a + CH); };
async function worker(id) {
  for (let tries = 0; tries < 4; tries++) { let batch = null; const b = await launch(); try {
    const p = await b.newPage(); p.on('pageerror', e => console.log(`ERROR w${id}`, e.message.slice(0, 300))); await p.goto(`http://127.0.0.1:${s.port}/index.html?s=${scale}${process.env.NOCAP ? '&nocap=1' : ''}`); await p.waitForFunction('window.ready', null, { timeout: 120000 });
    while ((batch = take()).length) for (const f of batch) { const u = await p.evaluate(n => { window.renderFrame(n); return document.getElementById('c').toDataURL('image/jpeg', .96); }, f); const tmp = file(f) + '.part'; fs.writeFileSync(tmp, Buffer.from(u.split(',')[1], 'base64')); fs.renameSync(tmp, file(f)); if (++done % 60 === 0 || done === total) { const e = (Date.now() - t0) / 1000; console.log(`${done}/${total} frames, ${(e / done).toFixed(2)} s each, about ${Math.round((total - done) * e / done / 60)} min left`); } }
    await b.close(); return; } catch (e) { console.log(`ERROR w${id} retrying:`, String(e.message).slice(0, 300)); if (batch) list.push(...batch.filter(f => !fs.existsSync(file(f)))); await b.close().catch(() => {}); } }
}
await Promise.all(Array.from({ length: +workers }, (_, i) => worker(i))); s.close(); const miss = list.filter(f => !fs.existsSync(file(f))); console.log(miss.length ? `MISSING ${miss.join(',')}` : `ALL DONE ${total} frames in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
