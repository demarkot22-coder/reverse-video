// Word-by-word captions: one to three words at a time, each on screen a frame before it is spoken.
import { THREE, clamp, back } from './engine.js';
export function chunk(words) {
  const out = []; let cur = []; const flush = () => { if (cur.length) out.push(cur); cur = []; }; const len = a => a.map(w => w.w).join(' ').length;
  for (let i = 0; i < words.length; i++) { const w = words[i], n = words[i + 1]; cur.push(w); const end = /[.,!?]$/.test(w.w); const small = w.w.length <= 4 || w.fe - cur[0].f < 7; const hold = n && small && !end && n.f - w.fe <= 4 && len([...cur, n]) <= (cur.length < 2 ? 16 : 13) && cur.length < 3 && (n.fe - cur[0].f) <= 26; if (!hold) flush(); } flush();
  return out.map((c, i) => ({ text: c.map(w => w.w).join(' '), f: i ? Math.max(0, c[0].f - 1) : 0, fe: c[c.length - 1].fe })).map((c, i, a) => ({ ...c, end: a[i + 1] ? Math.min(a[i + 1].f, c.fe + 9) : c.fe + 9 }));
}
export class Captions {
  constructor(words, scale) { this.list = chunk(words); this.s = scale; const c = this.c = document.createElement('canvas'); c.width = Math.round(1080 * scale); c.height = Math.round(1920 * scale); this.x = c.getContext('2d'); this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.NoColorSpace; this.t.generateMipmaps = false; this.t.minFilter = THREE.LinearFilter; this.t.premultiplyAlpha = false; this.key = ''; }
  at(f) { return this.list.find(c => f >= c.f && f < c.end); }
  draw(f, dy = 0) {
    const c = this.at(f); if (!c) return null; const age = f - c.f, k = age < 4 ? .84 + .16 * back((age + 1) / 4, 2.6) : 1, key = c.text + k.toFixed(3) + dy; if (key !== this.key) { this.key = key; const x = this.x, s = this.s; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.c.width, this.c.height); x.setTransform(s, 0, 0, s, 540 * s, (1354 + dy) * s); x.scale(k, k); let size = 82; x.font = `900 ${size}px "Rubik"`; const w = x.measureText(c.text).width; if (w > 860) { size *= 860 / w; x.font = `900 ${size}px "Rubik"`; } x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.letterSpacing = '0px'; x.shadowColor = 'rgba(30,10,45,.55)'; x.shadowBlur = 16 * s; x.shadowOffsetY = 7 * s; x.lineWidth = 21; x.strokeStyle = '#2a1636'; x.strokeText(c.text, 0, 28); x.shadowColor = 'transparent'; x.fillStyle = '#ffffff'; x.fillText(c.text, 0, 28); this.t.needsUpdate = true; } return this.t;
  }
}
