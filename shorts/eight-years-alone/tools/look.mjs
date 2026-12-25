// Quick stills from arbitrary cameras: node look.mjs views.js out.jpg [scale&params] [page]
// env: COLS, TW (thumb width), KEEP=dir keeps the full-size frames, N = parallel browsers
import { serve, launch } from './serve.mjs'; import path from 'node:path'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const [vf, out, sc = '.5', page = 'look.html'] = process.argv.slice(2);
const views = new Function('return ' + fs.readFileSync(vf, 'utf8'))();
const s = await serve(path.resolve(import.meta.dirname, '../web')), dir = fs.mkdtempSync('/tmp/look-');
const n = Math.min(+process.env.N || 4, views.length);
await Promise.all(Array.from({ length: n }, async (_, k) => {
  const b = await launch(), p = await b.newPage();
  p.on('console', m => { const t = m.text(); if (!/GPU stall|GL Driver|world built/.test(t)) console.log('[c]', t.slice(0, 1200)); });
  p.on('pageerror', e => console.log('[err]', e.message.slice(0, 600), (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto(`http://127.0.0.1:${s.port}/${page}?s=${sc}`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  for (let i = k; i < views.length; i += n) { const r = await p.evaluate(v => window.view(v), views[i]); fs.writeFileSync(`${dir}/${String(i).padStart(3, '0')}.jpg`, Buffer.from(r[0].split(',')[1], 'base64')); if (process.env.V) console.log(i, r[1], 'ms', r[2], 'tris'); }
  await b.close();
})); s.close();
const cols = Math.min(+process.env.COLS || 4, views.length), rows = Math.ceil(views.length / cols);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${dir}/%03d.jpg`, '-vf', `scale=${process.env.TW || 480}:-1,tile=${cols}x${rows}`, '-frames:v', '1', '-q:v', '3', out]);
if (process.env.KEEP) { fs.mkdirSync(process.env.KEEP, { recursive: true }); for (const f of fs.readdirSync(dir)) fs.copyFileSync(`${dir}/${f}`, `${process.env.KEEP}/${f}`); }
fs.rmSync(dir, { recursive: true });
