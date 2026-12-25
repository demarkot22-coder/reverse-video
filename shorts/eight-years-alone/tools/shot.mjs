// screenshot a test page: node shot.mjs page.html out.png [w h]
import { serve, launch } from './serve.mjs'; import path from 'node:path';
const [page, out, w = 2100, h = 1500] = process.argv.slice(2); const s = await serve(path.resolve(import.meta.dirname, '../web'));
const b = await launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('console', m => console.log('[console]', m.text().slice(0, 500))); p.on('pageerror', e => console.log('[error]', e.message.slice(0, 800), (e.stack || '').split('\n').slice(0, 4).join(' | ')));
await p.goto(`http://127.0.0.1:${s.port}/${page}`); await p.waitForFunction('window.ready', null, { timeout: 30000 }).catch(e => console.log('timeout')); await p.screenshot({ path: out }); await b.close(); s.close();
