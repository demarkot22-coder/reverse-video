// Painted surfaces and the one lit material this film uses: Lambert (cheap on a CPU) plus a wet rim and a flood line.
import * as THREE from 'three';
import { clamp01, rng } from './util';

type C = CanvasRenderingContext2D;
type R = () => number;
/** shared by every material: the film sets these once per view */
export const G = {
  uTime: { value: 0 }, uWaterY: { value: -10 }, uRim: { value: 0.6 }, uRimCol: { value: new THREE.Color('#8fb4ff') }, uWind: { value: new THREE.Vector3(1, 0, 0.25) }, uGust: { value: 1 }, uWet: { value: 1 },
};
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function cv(w: number, h: number, draw: (c: C, r: R) => void, seed = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, rng(seed));
  return c;
}
const cache = new Map<string, THREE.CanvasTexture>();
/** a texture that repeats every `m` metres (UVs are in metres everywhere) */
export function tex(key: string, w: number, h: number, m: [number, number], draw: (c: C, r: R) => void, seed = 1) {
  const hit = cache.get(key);
  if (hit) return hit;
  const t = new THREE.CanvasTexture(cv(w, h, draw, seed));
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.repeat.set(1 / m[0], 1 / m[1]);
  cache.set(key, t);
  return t;
}
/** one picture on one plane: signs, posters, faces of props */
export function pic(w: number, h: number, draw: (c: C, r: R) => void, seed = 1) {
  const t = new THREE.CanvasTexture(cv(w, h, draw, seed));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export const hsl = (hex: string, dl = 0, ds = 0, dh = 0) => { const c = new THREE.Color(hex).convertLinearToSRGB(); const o = { h: 0, s: 0, l: 0 }; c.getHSL(o); c.setHSL((o.h + dh + 1) % 1, clamp01(o.s + ds), clamp01(o.l + dl)); return `rgb(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)})`; };
const vary = (hex: string, r: R, l = 0.05, s = 0.06, h = 0.015) => hsl(hex, (r() - 0.5) * 2 * l, (r() - 0.5) * 2 * s, (r() - 0.5) * 2 * h);
const INK = '#17121f';

function wob(c: C, x0: number, y0: number, x1: number, y1: number, r: R, a: number, n = 7) {
  c.beginPath();
  for (let i = 0; i <= n; i++) { const t = i / n; const o = i === 0 || i === n ? 0 : (r() - 0.5) * a; const L = Math.hypot(x1 - x0, y1 - y0) || 1; const x = x0 + (x1 - x0) * t - ((y1 - y0) / L) * o; const y = y0 + (y1 - y0) * t + ((x1 - x0) / L) * o; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.stroke();
}
function blot(c: C, r: R, W: number, H: number, n: number, a: number, b: number, cols: string[], al: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, q = a + r() * (b - a), col = cols[Math.floor(r() * cols.length)];
    for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { const px = x + dx, py = y + dy; if (px + q < 0 || px - q > W || py + q < 0 || py - q > H) continue; const g = c.createRadialGradient(px, py, 0, px, py, q); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = al * (0.4 + r() * 0.6); c.fillStyle = g; c.fillRect(px - q, py - q, q * 2, q * 2); }
  }
  c.globalAlpha = 1;
}

// ------------------------------------------------------------------ painters
export const T = {
  /** boards laid along U, `n` rows in 1024 px = 2 m */
  boards: (base: string, seed = 1, n = 9, worn = 0.4) => tex(`boards${base}${seed}${n}`, 1024, 1024, [2, 2], (c, r) => {
    const W = 1024, h = 1024 / n;
    for (let i = 0; i < n; i++) {
      const y = i * h; const joint = r() * W;
      for (const [x0, x1] of [[0, joint], [joint, W]] as number[][]) {
        c.fillStyle = vary(base, r, 0.045, 0.06); c.fillRect(x0, y, x1 - x0, h);
        c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(x0, y + 4, x1 - x0, h * 0.14);
        c.fillStyle = 'rgba(20,10,40,0.16)'; c.fillRect(x0, y + h * 0.8, x1 - x0, h * 0.2);
      }
      c.lineWidth = 2;
      for (let k = 0; k < 11; k++) { c.strokeStyle = r() < 0.65 ? 'rgba(30,14,30,0.16)' : 'rgba(255,240,220,0.13)'; const yy = y + 8 + r() * (h - 16); const x = r() * W, l = 80 + r() * 360; wob(c, x, yy, x + l, yy + (r() - 0.5) * 8, r, 7); if (x + l > W) wob(c, x - W, yy, x + l - W, yy, r, 7); }
      if (r() < 0.6) { const kx = r() * W, ky = y + h * (0.3 + r() * 0.4); c.strokeStyle = 'rgba(40,18,24,0.4)'; c.lineWidth = 2.5; for (const q of [5, 10]) { c.beginPath(); c.ellipse(kx, ky, q * 1.7, q, 0, 0, 7); c.stroke(); } }
      if (r() < worn) { c.fillStyle = 'rgba(70,45,40,0.35)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(r() * W, y + h * r(), 10 + r() * 36, 3 + r() * 7, 0, 0, 7); c.fill(); } }
      c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
      c.lineWidth = 4; c.beginPath(); c.moveTo(joint, y); c.lineTo(joint, y + h); c.stroke();
      c.fillStyle = INK; for (const dx of [-14, 14]) for (const dy of [0.25, 0.75]) { c.beginPath(); c.arc(joint + dx, y + h * dy, 3.4, 0, 7); c.fill(); }
    }
    blot(c, r, W, W, 14, 80, 240, ['rgba(20,10,50,1)', 'rgba(255,230,190,1)'], 0.12);
  }, seed),
  /** woven bamboo (sawali): 1.5 m */
  weave: (base: string, seed = 2) => tex(`weave${base}${seed}`, 1024, 1024, [1.5, 1.5], (c, r) => {
    const n = 16, s = 1024 / n; c.fillStyle = INK; c.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = (x + y * 3) % 4; const hz = k < 2; const px = x * s, py = y * s;
      for (let q = 0; q < 3; q++) { c.fillStyle = vary(base, r, 0.07, 0.08, 0.02); const a = (q * s) / 3; if (hz) c.fillRect(px, py + a + 1.6, s, s / 3 - 3); else c.fillRect(px + a + 1.6, py, s / 3 - 3, s); c.fillStyle = 'rgba(255,250,225,0.18)'; if (hz) c.fillRect(px, py + a + 3, s, 4); else c.fillRect(px + a + 3, py, 4, s); }
      const g = hz ? c.createLinearGradient(px, 0, px + s, 0) : c.createLinearGradient(0, py, 0, py + s); g.addColorStop(0, 'rgba(25,10,40,0.42)'); g.addColorStop(0.22, 'rgba(25,10,40,0)'); g.addColorStop(0.78, 'rgba(25,10,40,0)'); g.addColorStop(1, 'rgba(25,10,40,0.42)'); c.fillStyle = g; c.fillRect(px, py, s, s);
    }
    blot(c, r, 1024, 1024, 12, 90, 260, ['rgba(40,20,60,1)', 'rgba(255,240,200,1)'], 0.16);
  }, seed),
  /** corrugated iron: ridges along V, 1.52 m wide, 2 m long */
  tin: (base: string, rust = 0.5, seed = 3) => tex(`tin${base}${rust}${seed}`, 1024, 1024, [1.52, 2], (c, r) => {
    const n = 16, s = 1024 / n; c.fillStyle = hsl(base); c.fillRect(0, 0, 1024, 1024);
    blot(c, r, 1024, 1024, 26, 60, 200, ['rgba(255,255,255,1)', 'rgba(20,20,60,1)'], 0.16);
    for (let i = 0; i < Math.round(34 * rust); i++) { const x = r() * 1024, y = r() < 0.6 ? 1024 - r() * 200 : r() * 1024; const q = 20 + r() * 90; const g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(168,76,34,0.85)'); g.addColorStop(0.6, 'rgba(150,64,34,0.5)'); g.addColorStop(1, 'rgba(150,64,34,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); c.fillStyle = 'rgba(140,60,34,0.28)'; c.fillRect(x - q * 0.2, y, q * 0.4, q * 2.4); }
    for (let i = 0; i < n; i++) { const g = c.createLinearGradient(i * s, 0, (i + 1) * s, 0); g.addColorStop(0, 'rgba(12,8,40,0.55)'); g.addColorStop(0.3, 'rgba(255,255,255,0.05)'); g.addColorStop(0.5, 'rgba(255,255,255,0.38)'); g.addColorStop(0.72, 'rgba(20,14,50,0.05)'); g.addColorStop(1, 'rgba(12,8,40,0.55)'); c.fillStyle = g; c.fillRect(i * s, 0, s, 1024); }
    c.fillStyle = INK; for (const y of [60, 560, 980]) for (let i = 0; i < n; i += 3) { c.beginPath(); c.arc((i + 0.5) * s, y, 6, 0, 7); c.fill(); }
    c.fillRect(0, 0, 7, 1024); c.fillRect(0, 1016, 1024, 8);
  }, seed),
  /** nipa thatch: rows of drooping leaf, 2 m */
  thatch: (base: string, seed = 4) => tex(`thatch${base}${seed}`, 1024, 1024, [2, 2], (c, r) => {
    c.fillStyle = hsl(base, -0.16); c.fillRect(0, 0, 1024, 1024);
    const rows = 9, h = 1024 / rows;
    for (let y = -1; y < rows; y++) { for (let i = 0; i < 230; i++) { const x = r() * 1024, y0 = y * h + r() * 26; const l = h * (0.95 + r() * 0.45); c.strokeStyle = vary(base, r, 0.1, 0.1, 0.02); c.lineWidth = 4 + r() * 5; wob(c, x, y0, x + (r() - 0.5) * 26, y0 + l, r, 8, 4); } c.strokeStyle = 'rgba(28,14,30,0.55)'; c.lineWidth = 3; for (let i = 0; i < 60; i++) { const x = r() * 1024, y0 = (y + 1) * h - 30 + r() * 40; wob(c, x, y0, x + (r() - 0.5) * 12, y0 + 26 + r() * 30, r, 4, 3); } }
  }, seed),
  /** cast concrete: 3 m panels, tie holes, stains */
  concrete: (base: string, seed = 5) => tex(`conc${base}${seed}`, 1024, 1024, [3, 3], (c, r) => {
    c.fillStyle = hsl(base); c.fillRect(0, 0, 1024, 1024); blot(c, r, 1024, 1024, 46, 50, 240, ['rgba(255,255,255,1)', 'rgba(40,40,80,1)', 'rgba(120,100,80,1)'], 0.13);
    for (let i = 0; i < 1500; i++) { c.fillStyle = r() < 0.5 ? 'rgba(20,20,50,0.14)' : 'rgba(255,255,255,0.16)'; const q = 1.5 + r() * 3; c.fillRect(r() * 1024, r() * 1024, q, q); }
    for (let i = 0; i < 16; i++) { const x = r() * 1024, y = [0, 341, 682][Math.floor(r() * 3)]; const g = c.createLinearGradient(0, y, 0, y + 260); g.addColorStop(0, 'rgba(30,30,60,0.28)'); g.addColorStop(1, 'rgba(30,30,60,0)'); c.fillStyle = g; c.fillRect(x, y, 6 + r() * 26, 260); }
    c.strokeStyle = 'rgba(23,18,31,0.85)'; c.lineWidth = 5; for (const y of [2, 341, 682]) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); } for (const x of [2, 512]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1024); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 3; for (const y of [8, 347, 688]) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); }
    for (const y of [90, 250, 430, 590, 770, 930]) for (const x of [90, 420, 600, 930]) { c.fillStyle = 'rgba(23,18,31,0.75)'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(23,18,31,0.55)'; c.lineWidth = 2.5; for (let i = 0; i < 5; i++) { let x = r() * 1024, y = r() * 1024; for (let k = 0; k < 5; k++) { const nx = x + (r() - 0.5) * 80, ny = y + 20 + r() * 50; wob(c, x, y, nx, ny, r, 8, 4); x = nx; y = ny; } }
  }, seed),
  /** packed-earth road with stones and ruts: 6 m */
  road: () => tex('road', 1024, 1024, [6, 6], (c, r) => {
    c.fillStyle = '#7a6a66'; c.fillRect(0, 0, 1024, 1024); blot(c, r, 1024, 1024, 60, 40, 190, ['#8f7c70', '#5b4d58', '#9a8674'], 0.4);
    for (const x of [330, 690]) { const g = c.createLinearGradient(x - 60, 0, x + 60, 0); g.addColorStop(0, 'rgba(40,28,50,0)'); g.addColorStop(0.5, 'rgba(40,28,50,0.4)'); g.addColorStop(1, 'rgba(40,28,50,0)'); c.fillStyle = g; c.fillRect(x - 60, 0, 120, 1024); }
    for (let i = 0; i < 420; i++) { const x = r() * 1024, y = r() * 1024, q = 3 + r() * r() * 15; c.fillStyle = vary('#a2948c', r, 0.14, 0.05); c.beginPath(); c.ellipse(x, y, q * 1.25, q, r() * 3, 0, 7); c.fill(); c.strokeStyle = 'rgba(23,18,31,0.75)'; c.lineWidth = 2; c.stroke(); }
  }),
  grass: (base = '#4f7d3c', seed = 6) => tex(`grass${base}${seed}`, 1024, 1024, [5, 5], (c, r) => {
    c.fillStyle = hsl(base, -0.05); c.fillRect(0, 0, 1024, 1024); blot(c, r, 1024, 1024, 50, 50, 210, [hsl(base, 0.1), hsl(base, -0.1), '#7a6a44'], 0.35);
    for (let i = 0; i < 5200; i++) { const x = r() * 1024, y = r() * 1024; c.strokeStyle = vary(base, r, 0.14, 0.1, 0.03); c.lineWidth = 2 + r() * 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - 0.5) * 8, y - 8, x + (r() - 0.5) * 16, y - 12 - r() * 12); c.stroke(); }
  }, seed),
  bark: (base = '#7a5a48') => tex(`bark${base}`, 512, 512, [1, 1], (c, r) => {
    c.fillStyle = hsl(base); c.fillRect(0, 0, 512, 512); blot(c, r, 512, 512, 20, 30, 110, ['rgba(255,220,180,1)', 'rgba(30,10,40,1)'], 0.25);
    for (let i = 0; i < 46; i++) { c.strokeStyle = r() < 0.6 ? 'rgba(23,14,28,0.6)' : 'rgba(255,225,190,0.24)'; c.lineWidth = 2 + r() * 4; const x = r() * 512, y = r() * 512; wob(c, x, y, x + (r() - 0.5) * 20, y + 90 + r() * 200, r, 16, 6); wob(c, x, y - 512, x + (r() - 0.5) * 20, y - 512 + 200, r, 16, 6); }
  }),
  palmTrunk: () => tex('palmTrunk', 256, 512, [1, 1], (c, r) => {
    c.fillStyle = '#8f7a68'; c.fillRect(0, 0, 256, 512); blot(c, r, 256, 512, 16, 20, 80, ['rgba(255,235,205,1)', 'rgba(40,20,60,1)'], 0.25);
    for (let y = 0; y < 512; y += 36) { c.strokeStyle = 'rgba(23,14,28,0.85)'; c.lineWidth = 5; wob(c, 0, y + 6, 256, y + 6, r, 8, 6); c.strokeStyle = 'rgba(255,240,215,0.3)'; c.lineWidth = 4; wob(c, 0, y + 13, 256, y + 13, r, 6, 6); }
  }),
  leaves: (base = '#3f7f46', seed = 7) => tex(`leaves${base}${seed}`, 512, 512, [1.3, 1.3], (c, r) => {
    c.fillStyle = hsl(base, -0.14); c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 330; i++) { const x = r() * 512, y = r() * 512, q = 14 + r() * 16, a = r() * 7; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { if (Math.abs(x + dx - 256) > 300 || Math.abs(y + dy - 256) > 300) continue; c.save(); c.translate(x + dx, y + dy); c.rotate(a); c.fillStyle = hsl(base, -0.08 + (i / 330) * 0.2, 0, (((i * 37) % 10) / 10 - 0.5) * 0.04); c.beginPath(); c.moveTo(-q, 0); c.quadraticCurveTo(0, -q * 0.75, q, 0); c.quadraticCurveTo(0, q * 0.75, -q, 0); c.fill(); c.strokeStyle = 'rgba(14,20,34,0.7)'; c.lineWidth = 2.2; c.stroke(); c.beginPath(); c.moveTo(-q, 0); c.lineTo(q * 0.7, 0); c.lineWidth = 1.2; c.stroke(); c.restore(); } }
  }, seed),
  stone: (base = '#8d8a98', seed = 8) => tex(`stone${base}${seed}`, 1024, 1024, [2.4, 2.4], (c, r) => {
    c.fillStyle = INK; c.fillRect(0, 0, 1024, 1024); const rows = 7, h = 1024 / rows;
    for (let y = 0; y < rows; y++) { let x = -r() * 90; const first = x; while (x < 1024) { const w = Math.min(120 + r() * 130, x + 260 > 1024 ? 1024 + first - x + 200 : 999); c.fillStyle = vary(base, r, 0.06, 0.05, 0.02); c.beginPath(); c.roundRect(x + 4, y * h + 4, w - 8, h - 8, 22); c.fill(); c.fillStyle = 'rgba(255,255,255,0.13)'; c.beginPath(); c.roundRect(x + 12, y * h + 9, w - 30, h * 0.2, 12); c.fill(); c.fillStyle = 'rgba(20,12,50,0.18)'; c.beginPath(); c.roundRect(x + 8, y * h + h * 0.72, w - 16, h * 0.2, 12); c.fill(); x += w; } }
    blot(c, r, 1024, 1024, 18, 60, 200, ['rgba(60,110,70,1)', 'rgba(20,16,50,1)'], 0.2);
  }, seed),
};

/** noise for water, clouds and mist: R smooth fbm, G cell edges, B fine fbm, A cells */
export function noiseTex(N = 512) {
  const d = new Uint8Array(N * N * 4); const r = rng(99);
  const grid = (n: number) => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r(); return (x: number, y: number) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), f = X - i, h = Y - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h); const at = (a: number, b: number) => g[((b + n) % n) * n + ((a + n) % n)]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }; };
  const A = [4, 8, 16, 32, 64].map(grid), B = [16, 32, 64, 128].map(grid); const cn = 9; const px = new Float32Array(cn * cn * 2); for (let i = 0; i < px.length; i++) px[i] = 0.12 + r() * 0.76;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N; let a = 0, w = 0.5; for (const f of A) { a += w * f(u, v); w *= 0.5; } let b = 0; w = 0.5; for (const f of B) { b += w * f(u, v); w *= 0.5; }
    const cx = u * cn, cy = v * cn, i0 = Math.floor(cx), j0 = Math.floor(cy); let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a0 = (i0 + i + cn) % cn, b0 = (j0 + j + cn) % cn; const dx = i0 + i + px[(b0 * cn + a0) * 2] - cx, dy = j0 + j + px[(b0 * cn + a0) * 2 + 1] - cy; const q = Math.hypot(dx, dy); if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
    const k = (y * N + x) * 4; d[k] = a * 263; d[k + 1] = clamp01((d2 - d1) * 1.6) * 255; d[k + 2] = b * 272; d[k + 3] = clamp01(d1) * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------------ the material
export interface MatOpts { map?: THREE.Texture | null; color?: string; rim?: number; emissive?: string; glow?: number; side?: THREE.Side; vc?: boolean; wind?: number; flood?: boolean; alpha?: number; alphaTest?: number }
const mats = new Map<string, THREE.MeshLambertMaterial>();
/** wind in the vertex shader: aBend is 0 at the root and 1 at the tip */
const WIND_PARS = `attribute vec2 aBend; uniform float uTime; uniform vec3 uWind; uniform float uGust;`;
const windBody = (k: number) => `{ vec4 wP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  wP = instanceMatrix * wP;
  #endif
  wP = modelMatrix * wP; float b = aBend.x; float ph = aBend.y * 6.283 + dot(wP.xz, vec2(0.21, 0.17));
  float g = uGust * (0.78 + 0.22 * sin(uTime * 2.1 + ph * 0.3)) ; float fl = sin(uTime * 13.0 + ph * 2.0) * 0.10 + sin(uTime * 21.0 + ph * 5.0) * 0.05;
  vec3 wOff = uWind * (g * b * b * ${k.toFixed(2)} + fl * b * uGust) ; wOff.y -= g * b * b * ${(k * 0.28).toFixed(2)} - fl * b * 0.6 * uGust;
  mat3 wM = mat3(modelMatrix);
  #ifdef USE_INSTANCING
  wM = wM * mat3(instanceMatrix);
  #endif
  transformed += (wOff * wM) / max(dot(wM[0], wM[0]), 1e-4); }`;
function windVert(sh: { vertexShader: string; uniforms: Record<string, unknown> }, k: number) {
  Object.assign(sh.uniforms, { uTime: G.uTime, uWind: G.uWind, uGust: G.uGust });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${WIND_PARS}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${windBody(k)}`);
}
export function lam(o: MatOpts = {}) {
  const key = JSON.stringify({ ...o, map: o.map?.uuid });
  const hit = mats.get(key);
  if (hit) return hit;
  const m = new THREE.MeshLambertMaterial({ map: o.map ?? null, color: o.color ?? '#ffffff', emissive: o.emissive ?? '#000000', emissiveIntensity: o.glow ?? 0, side: o.side ?? THREE.FrontSide, vertexColors: !!o.vc, alphaTest: o.alphaTest ?? 0, transparent: (o.alpha ?? 1) < 1, opacity: o.alpha ?? 1 });
  if (o.map && o.glow) m.emissiveMap = o.map;
  const rim = o.rim ?? 1, flood = o.flood !== false;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uRim: G.uRim, uRimCol: G.uRimCol, uWaterY: G.uWaterY });
    if (o.wind) windVert(sh as never, o.wind);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWy;').replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 wq = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
      wq = instanceMatrix * wq;
      #endif
      vWy = (modelMatrix * wq).y;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWy; uniform float uRim; uniform vec3 uRimCol; uniform float uWaterY;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${flood ? 'diffuseColor.rgb *= mix(vec3(0.50, 0.46, 0.52), vec3(1.0), smoothstep(uWaterY + 0.02, uWaterY + 0.34, vWy));' : ''}`)
      .replace('#include <opaque_fragment>', `{ float fr = 1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0); outgoingLight += uRimCol * (fr * fr * fr) * uRim * ${rim.toFixed(2)} * (0.35 + 0.65 * diffuseColor.rgb); }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `lam${rim}${flood}${o.wind ?? 0}`;
  mats.set(key, m);
  return m;
}
/** give a bending mesh matching normal and shadow materials */
export function windy(mesh: THREE.Mesh, k: number) {
  const mk = <M extends THREE.Material>(m: M) => { m.onBeforeCompile = (sh) => windVert(sh as never, k); m.customProgramCacheKey = () => `wind${k}${m.type}`; return m; };
  mesh.userData.normalMaterial = mk(new THREE.MeshNormalMaterial({ side: THREE.DoubleSide }));
  mesh.customDepthMaterial = mk(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }));
  return mesh;
}

// ------------------------------------------------------------------ geometry helpers (UVs in metres)
const UVR = rng(4242);
export function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], p: THREE.Object3D | null, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; p?.add(o); return o;
}
/** a box; turn = true runs the texture's U along the box's height (upright boards) */
export function boxG(w: number, h: number, d: number, turn = false) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv as THREE.BufferAttribute; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; const ou = UVR() * 7, ov = UVR() * 7;
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; const u = uv.getX(k) * dims[f][0] + ou, v = uv.getY(k) * dims[f][1] + ov; if (turn) uv.setXY(k, v, u); else uv.setXY(k, u, v); }
  return g;
}
export const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], p: THREE.Object3D | null, x = 0, y = 0, z = 0, turn = false) => mesh(boxG(w, h, d, turn), m, p, x, y, z);
export function planeG(w: number, h: number, sx = 1, sy = 1) { const g = new THREE.PlaneGeometry(w, h, sx, sy); const uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w, uv.getY(k) * h); return g; }
export const cyl = (r0: number, r1: number, h: number, m: THREE.Material, p: THREE.Object3D | null, x = 0, y = 0, z = 0, seg = 12) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); const uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * Math.PI * 2 * Math.max(r0, r1), uv.getY(k) * h); return mesh(g, m, p, x, y, z); };
/** a beam between two points */
export function beam(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, p: THREE.Object3D | null, seg = 8, r1 = r) {
  const L = a.distanceTo(b); const o = cyl(r1, r, L, m, p, 0, 0, 0, seg); o.position.copy(a).lerp(b, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return o;
}
/** many pieces as one mesh (one draw call) */
export function merge(gs: THREE.BufferGeometry[]) {
  let nv = 0, ni = 0; const names = Object.keys(gs[0].attributes); for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); const idx = new Uint32Array(ni);
  for (const n of names) { const s = gs[0].attributes[n].itemSize; const a = new Float32Array(nv * s); let o = 0; for (const g of gs) { const src = g.attributes[n]; for (let i = 0; i < src.count; i++) for (let k = 0; k < s; k++) a[o++] = src.getComponent(i, k); } out.setAttribute(n, new THREE.BufferAttribute(a, s)); }
  let v = 0, q = 0; for (const g of gs) { const c = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) idx[q++] = g.index.getX(i) + v; else for (let i = 0; i < c; i++) idx[q++] = i + v; v += c; }
  out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}
