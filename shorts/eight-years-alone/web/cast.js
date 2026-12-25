// The cast: vector puppets drawn on canvas. Unit space: y down, ground at y = 0, 1 unit = 3 mm.
// Every drawing is a pure function of its pose object.
import { clamp, lerp, rng, noise1 } from './engine.js';

export const INK = '#2a1733', UNIT = .003;
const TAU = Math.PI * 2;

export class G {
  constructor(c) { this.c = c; }
  smooth(p, closed = true, k = 1) { // Catmull-Rom; a third element 1 on a point makes it a sharp corner
    const c = this.c, n = p.length, at = i => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
    c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2), s = k / 6;
      const c1 = b[2] ? b : [b[0] + (d[0] - a[0]) * s, b[1] + (d[1] - a[1]) * s], c2 = d[2] ? d : [d[0] - (e[0] - b[0]) * s, d[1] - (e[1] - b[1]) * s];
      c.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], d[0], d[1]);
    }
    if (closed) c.closePath(); return this;
  }
  poly(p, closed = true) { const c = this.c; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (closed) c.closePath(); return this; }
  ell(x, y, rx, ry = rx, rot = 0, a0 = 0, a1 = TAU) { this.c.beginPath(); this.c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, a0, a1); return this; }
  rr(x, y, w, h, r) { this.c.beginPath(); this.c.roundRect(x, y, w, h, r); return this; }
  fill(s) { this.c.fillStyle = s; this.c.fill(); return this; }
  stroke(w = 9, s = INK) { const c = this.c; c.lineWidth = w; c.strokeStyle = s; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); return this; }
  fs(f, w = 9, s = INK) { return this.fill(f).stroke(w, s); }
  line(x0, y0, x1, y1, w = 9, s = INK) { this.c.beginPath(); this.c.moveTo(x0, y0); this.c.lineTo(x1, y1); return this.stroke(w, s); }
  quad(x0, y0, cx, cy, x1, y1, w = 9, s = INK) { this.c.beginPath(); this.c.moveTo(x0, y0); this.c.quadraticCurveTo(cx, cy, x1, y1); return this.stroke(w, s); }
  lg(x0, y0, x1, y1, ...s) { const g = this.c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => Array.isArray(q) ? g.addColorStop(q[0], q[1]) : g.addColorStop(i / (s.length - 1), q)); return g; }
  rg(x, y, r0, r1, ...s) { const g = this.c.createRadialGradient(x, y, r0, x, y, r1); s.forEach((q, i) => Array.isArray(q) ? g.addColorStop(q[0], q[1]) : g.addColorStop(i / (s.length - 1), q)); return g; }
  at(x, y, rot, fn, sx = 1, sy = sx) { const c = this.c; c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(sx, sy); fn(this); c.restore(); return this; }
  clip(fn) { const c = this.c; c.save(); c.clip(); fn(this); c.restore(); return this; }
  // noodle limb: two-bone reach, drawn as one soft curve; returns the angle at the far end
  limb(x0, y0, x1, y1, len, bend, w = 11, col = INK) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, (len * len - d * d) / 4)) * 1.25 + (bend ? 3 : 0);
    const cx = (x0 + x1) / 2 - dy / d * h * bend, cy = (y0 + y1) / 2 + dx / d * h * bend; const c = this.c;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx * 1.0, cy, x1, y1); this.stroke(w, col); return Math.atan2(y1 - cy, x1 - cx);
  }
}

// ---------- faces ----------
const BROWS = { flat: [-22, -36, 19, -36, -3], angry: [-24, -48, 20, -27, 2], sad: [-23, -28, 18, -47, -3], up: [-22, -52, 19, -54, -9], worried: [-22, -36, 18, -50, -5], furious: [-26, -54, 22, -20, 4], relaxed: [-20, -42, 18, -44, -5] };
export function face(g, o) {
  const c = g.c, tn = o.turn, cx = tn * 40, cy = o.nod * 24 + 4, sp = 35 * Math.cos(tn * .8), sk = o.skinInk || INK;
  const lx = clamp(o.lookX, -1.4, 1.4), ly = clamp(o.lookY, -1.4, 1.4), eyes = o.blink > .5 ? 'blink' : o.eyes;
  if (o.blush) for (const s of [-1, 1]) g.ell(cx + s * (sp + 27), cy + 32, 17, 10).fill(`rgba(255,120,120,${.30 * o.blush})`);
  for (const s of [-1, 1]) {
    const x = cx + s * sp, y = cy - 2, sq = s * Math.sign(tn || 1) > 0 && Math.abs(tn) > .5 ? .86 : 1;
    if (eyes === 'half' || eyes === 'side') { const px = x + (eyes === 'side' ? 9 : lx * 8); c.save(); c.beginPath(); c.rect(x - 40, y - 2, 80, 60); c.clip(); g.ell(px, y + 6 + ly * 3, 10.5 * sq, 15).fill(sk); c.restore(); g.line(x - 22 * sq, y - 2, x + 22 * sq, y - 2, 8, sk); }
    else if (eyes === 'open') { g.ell(x + lx * 8, y + ly * 6, 11 * sq, 16).fill(sk); g.ell(x + lx * 8 - 3, y + ly * 6 - 6, 3.6, 4.6).fill('#fff'); }
    else if (eyes === 'wide' || eyes === 'tiny') { g.ell(x, y, 27 * sq, 28).fs('#fff', 7.5, sk); g.ell(x + lx * 12, y + ly * 12, eyes === 'tiny' ? 4.5 : 8, eyes === 'tiny' ? 4.5 : 9).fill(sk); }
    else if (eyes === 'shine') { g.ell(x, y, 29 * sq, 32).fs('#fff', 7.5, sk); g.ell(x + lx * 6, y + ly * 6 + 2, 20 * sq, 23).fill(sk); g.ell(x + lx * 6 - 7, y - 7 + ly * 6, 7.5, 8.5).fill('#fff'); g.ell(x + lx * 6 + 8, y + 10 + ly * 6, 4, 4.5).fill('#fff'); }
    else if (eyes === 'closed') g.quad(x - 18, y + 2, x, y + 17, x + 18, y + 2, 8, sk);
    else if (eyes === 'happy') g.quad(x - 18, y + 8, x, y - 17, x + 18, y + 8, 8, sk);
    else if (eyes === 'blink') g.quad(x - 18, y + 5, x, y + 9, x + 18, y + 5, 8, sk);
    else if (eyes === 'squeeze') { c.beginPath(); c.moveTo(x - s * -15, y - 14); c.lineTo(x + s * -13, y); c.lineTo(x - s * -15, y + 14); g.stroke(8, sk); }
    else if (eyes === 'squint') { g.line(x - 20, y + 2, x + 20, y + 2, 9, sk); g.quad(x - 14, y + 13, x, y + 17, x + 14, y + 13, 4.5, sk); }
    else if (eyes === 'ko') { g.line(x - 14, y - 14, x + 14, y + 14, 8, sk); g.line(x + 14, y - 14, x - 14, y + 14, 8, sk); }
    else if (eyes === 'dizzy') { c.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .42 + (o.t || 0) * 6 * s, r = i * .62; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(5, sk); }
    // brows
    let b = BROWS[o.brow] || BROWS.flat; if (o.brow === 'one') b = s > 0 ? BROWS.up : BROWS.angry; if (o.brow !== 'none') {
      const lift = (o.browY || 0) * -10, m = v => x + (s < 0 ? v : -v) * (.95 * sq); const bw = 9 + (o.bushy || 0) * 7;
      g.quad(m(b[0]), y + b[1] + lift, m((b[0] + b[2]) / 2), y + (b[1] + b[3]) / 2 + b[4] + lift, m(b[2]), y + b[3] + lift, bw, o.browCol || sk);
    }
  }
  // mouth
  const mx = cx * 1.12 + (o.mouthX || 0), my = cy + 47 + (o.mouthY || 0), M = o.mouth, k = o.open ?? .6;
  if (M === 'flat') g.line(mx - 13, my, mx + 13, my, 7.5, sk);
  else if (M === 'small') g.ell(mx, my, 9, 5.5).fill(sk);
  else if (M === 'o') { g.ell(mx, my + 2, 11 + 4 * k, 13 + 9 * k).fill(sk); g.ell(mx, my + 9 + 7 * k, 7 + 2 * k, 5 + 2 * k).fill('#e4566b'); }
  else if (M === 'frown') g.quad(mx - 20, my + 9, mx, my - 11, mx + 20, my + 9, 7.5, sk);
  else if (M === 'smile') g.quad(mx - 24, my - 6, mx, my + 17, mx + 24, my - 6, 7.5, sk);
  else if (M === 'smirk') g.quad(mx - 16, my + 4, mx + 6, my + 9, mx + 22, my - 8, 7.5, sk);
  else if (M === 'wavy') { c.beginPath(); c.moveTo(mx - 26, my + 3); for (let i = 1; i < 5; i++) c.quadraticCurveTo(mx - 26 + (i - .5) * 13, my + (i % 2 ? -10 : 13), mx - 26 + i * 13, my + 2); g.stroke(7, sk); }
  else if (M === 'grin' || M === 'laugh') { const w = 32, h = 12 + 26 * k; c.beginPath(); c.moveTo(mx - w, my - 9); c.quadraticCurveTo(mx, my - 1, mx + w, my - 9); c.quadraticCurveTo(mx + w * .8, my + h, mx, my + h); c.quadraticCurveTo(mx - w * .8, my + h, mx - w, my - 9); c.closePath(); g.fill('#5a1830'); g.clip(() => { g.ell(mx, my + h, 20, 14).fill('#ef6076'); g.rr(mx - w, my - 14, w * 2, 15, 3).fill('#fff'); }); g.stroke(7, sk); }
  else if (M === 'shout') { const h = 16 + 26 * k; g.smooth([[mx - 22, my - 9], [mx, my - 15], [mx + 22, my - 9], [mx + 25, my + h * .5], [mx, my + h], [mx - 25, my + h * .5]]).fill('#5a1830'); g.clip(() => g.ell(mx, my + h, 18, 13).fill('#ef6076')); g.stroke(7, sk); }
  else if (M === 'teeth') { g.rr(mx - 27, my - 11, 54, 25, 11).fill('#fff'); g.clip(() => { for (let i = -2; i <= 2; i++) g.line(mx + i * 11, my - 14, mx + i * 11, my + 18, 3.5, sk); g.line(mx - 30, my + 1.5, mx + 30, my + 1.5, 3.5, sk); }); g.rr(mx - 27, my - 11, 54, 25, 11).stroke(7, sk); }
  else if (M === 'sip') g.ell(mx, my, 7, 8).fs('#fff', 6, sk);
  else if (M === 'tongue') { g.ell(mx, my, 16, 9).fill(sk); g.smooth([[mx - 9, my], [mx + 9, my], [mx + 11, my + 26], [mx, my + 36], [mx - 11, my + 26]]).fs('#ef6076', 5, sk); }
  if (o.sweat) for (let i = 0; i < Math.min(3, Math.ceil(o.sweat)); i++) { const sx = cx + [78, -80, 60][i], sy = cy - 40 + [0, 14, 44][i] + ((o.t || 0) * 26 + i * 9) % 22; g.smooth([[sx, sy - 16, 1], [sx + 9, sy + 3], [sx, sy + 12], [sx - 9, sy + 3]]).fs('#bfeaff', 4.5, sk); }
  if (o.tear) { const tx = cx - sp, ty = cy + 22 + o.tear * 40; g.smooth([[tx, ty - 14, 1], [tx + 8, ty + 3], [tx, ty + 11], [tx - 8, ty + 3]]).fs('#9fe0ff', 4.5, sk); }
}

// ---------- props held in the hand (drawn at the origin, "up" is -y) ----------
export const HELD = {
  conch(g) { g.smooth([[-54, 16], [-34, -26], [6, -38], [44, -20], [62, 10], [40, 34], [0, 40], [-34, 34]]).fs(g.lg(-40, -30, 40, 40, '#ffe3cf', '#ffb58e', '#e8806f'), 8); g.smooth([[-8, 34], [2, 4], [34, -4], [54, 12], [36, 30]]).fill('#ff8f86').stroke(6); for (let i = 0; i < 4; i++) g.quad(-46 + i * 20, 20 - i * 14 + i * i * 2, -34 + i * 20, 2 - i * 8, -26 + i * 20, 22 - i * 4, 5, '#c9705f'); g.smooth([[-54, 16, 1], [-74, 10, 1], [-46, 0]]).fs('#ffd2b4', 6); },
  hammer(g) { g.rr(-7, -84, 14, 112, 6).fs('#b9783f', 7); g.rr(-38, -112, 74, 36, 8).fs(g.lg(0, -112, 0, -76, '#c9d3dd', '#77869a'), 8); g.line(-26, -102, 20, -102, 4, '#eef4f8'); },
  chisel(g) { g.rr(-6, -34, 12, 40, 4).fs('#c98a4b', 6); g.poly([[-8, 6], [8, 6], [10, 44], [-10, 44]]).fs('#b9c6d4', 6); },
  spear(g) { g.rr(-5, -260, 10, 380, 5).fs('#b77d45', 6); g.poly([[0, -330], [22, -272], [0, -252], [-22, -272]]).fs(g.lg(-20, 0, 20, 0, '#e8eef4', '#94a3b5'), 7); for (let i = 0; i < 4; i++) g.line(-9, -250 + i * 9, 9, -246 + i * 9, 5, '#e9d3a0'); },
  bottle(g) { g.smooth([[-20, 46], [-24, 6], [-20, -18], [-9, -34], [-9, -58], [9, -58], [9, -34], [20, -18], [24, 6], [20, 46]]).fs('rgba(126,220,190,.82)', 7); g.rr(-9, -22, 18, 56, 5).fs('#fff3d6', 4); g.line(0, -20, 0, 32, 3, '#e0b98a'); g.rr(-10, -74, 20, 20, 4).fs('#c98a4b', 6); g.quad(-13, 30, -17, 4, -12, -14, 4, 'rgba(255,255,255,.85)'); },
  cup(g, o) { g.smooth([[-36, -14], [-30, 20], [0, 34], [30, 20], [36, -14]]).fs(g.lg(-30, 0, 34, 20, '#8a5a35', '#5d3621'), 8); g.ell(0, -14, 36, 11).fs('#fff6e2', 7); if (o?.straw !== false) { g.line(8, -14, 26, -74, 8, INK); g.line(8, -14, 26, -74, 4.5, '#ff6f61'); } },
  goblet(g) { g.smooth([[-24, -36], [-20, -4], [0, 8], [20, -4], [24, -36]]).fs('#a9713f', 7); g.ell(0, -36, 24, 7).fs('#ffd9a0', 6); g.line(0, 8, 0, 28, 8); g.ell(0, 30, 16, 5).fs('#a9713f', 5); },
  torch(g, o) { g.rr(-6, -40, 12, 96, 5).fs('#8a5a35', 6); g.rr(-12, -58, 24, 24, 6).fs('#e9d3a0', 6); flame(g, 0, -56, 1.0, o?.t || 0); },
  spyglass(g) { g.rr(-74, -11, 60, 22, 5).fs('#c98a4b', 6); g.rr(-18, -14, 50, 28, 5).fs('#e9b84a', 6); g.rr(28, -17, 44, 34, 6).fs('#c98a4b', 6); g.ell(72, 0, 6, 17).fs('#bfeaff', 5); },
  ladle(g) { g.line(0, 30, 0, -70, 12); g.line(0, 30, 0, -70, 6, '#c9d3dd'); g.smooth([[-26, -78], [-20, -54], [0, -46], [20, -54], [26, -78]]).fs('#c9d3dd', 6); },
  stick(g) { g.line(0, 44, 0, -100, 12); g.line(0, 44, 0, -100, 6, '#9a653a'); g.ell(0, -104, 9).fs('#e9b84a', 5); },
  suitcase(g) { g.quad(-18, -6, 0, -28, 18, -6, 8); g.rr(-52, -4, 104, 72, 9).fs(g.lg(0, 0, 0, 70, '#c47a45', '#8f4f2e'), 8); g.line(-26, -2, -26, 66, 7, '#f0c98b'); g.line(26, -2, 26, 66, 7, '#f0c98b'); },
  peg(g) { g.rr(-8, -26, 16, 40, 4).fs('#f7ecd6', 6); g.ell(0, -32, 12, 11).fs('#f7ecd6', 6); },
  plank(g) { g.rr(-110, -14, 220, 28, 4).fs('#c08a52', 7); g.line(-80, -3, 60, -5, 3, '#8a5a35'); g.line(-40, 6, 90, 5, 3, '#8a5a35'); },
};
export function flame(g, x, y, s, t, core = 1) {
  const w = (i, a) => Math.sin(t * 11 + i * 2.1) * a; g.at(x, y, 0, () => {
    g.smooth([[0, 6], [-22 + w(1, 2), -10], [-20 + w(2, 4), -38], [-6 + w(3, 6), -84 + w(4, 9), 1], [8 + w(5, 4), -50], [20 + w(6, 3), -56 + w(7, 5), 1], [24 + w(8, 2), -14]]).fs('#ff7a2a', 5, '#a2261c');
    if (core) { g.smooth([[0, 4], [-12, -8], [-10 + w(9, 3), -28], [0 + w(10, 4), -54, 1], [10 + w(11, 2), -26], [13, -8]]).fill('#ffc93c'); g.smooth([[0, 2], [-6, -6], [-3 + w(12, 2), -26, 1], [6, -8]]).fill('#fff7c9'); }
  }, s);
}

// ---------- the human puppet ----------
const DEF = {
  x: 0, y: 0, rot: 0, flip: false, sx: 1, sy: 1, hipX: 0, hipH: 166, lean: 0, stretch: 1, headTilt: 0, headX: 0, headY: 0, turn: 0, nod: 0,
  footL: [-36, 0], footR: [36, 0], legBendL: .8, legBendR: -.8, handL: [-104, -190], handR: [104, -190], armBendL: .8, armBendR: -.8, gripL: 'fist', gripR: 'fist', propL: null, propR: null, propRotL: 0, propRotR: 0,
  frontL: false, frontR: false, brow: 'flat', eyes: 'half', mouth: 'flat', lookX: 0, lookY: 0, blink: 0, blush: 1, sweat: 0, tear: 0,
  outfit: 'castaway', hair: 'short', hairLen: 0, beard: 0, beardX: 0, hat: null, hatY: 0, hatRot: 0, tatter: 0, soot: 0, sand: 0, wet: 0, bushy: 0, wind: 0, back: false, t: 0, skin: '#fffaf2', leaf: 0, noLegs: false, armW: 11, scarf: 1,
};
const R = 104, TL = 176; const merge = (d, p) => { const o = { ...d }; for (const k in p) if (p[k] !== undefined) o[k] = p[k]; return o; };
export function drawHuman(ctx, pose) {
  const o = merge(DEF, pose), g = new G(ctx), c = ctx, w = o.wind, t = o.t;
  c.save(); c.translate(o.x, o.y); c.translate(0, -o.hipH * (o.rotAt ?? 1)); c.rotate(o.rot); c.translate(0, o.hipH * (o.rotAt ?? 1)); c.scale((o.flip ? -1 : 1) * o.sx, o.sy);
  const hip = [o.hipX, -o.hipH], sn = Math.sin(o.lean), cs = Math.cos(o.lean), T = TL * o.stretch;
  const loc = (u, v) => [hip[0] + u * cs - v * sn, hip[1] + u * sn + v * cs]; // torso local -> card
  const neck = loc(0, -T), hc = [neck[0] + sn * R * .74 + o.headX, neck[1] - cs * R * .74 + o.headY];
  const shL = loc(-58, -T * .80), shR = loc(58, -T * .80), hpL = loc(-32, 26), hpR = loc(32, 26);
  const sooty = o.soot, skin = sooty ? '#6d5a66' : o.skin;
  const F = o.outfit;
  // hair behind the head
  const backHair = () => { if (o.hairLen <= .02 || o.hair === 'none') return; const L = 30 + o.hairLen * 150, s = Math.sin(t * 2.2) * 5 + w * 46; g.at(hc[0], hc[1], o.headTilt * .4, () => { const p = [[-R * .92, -40], [-R * 1.14, 10], [-R * 1.10 + s * .4, 50 + L * .4], [-R * .98 + s, 64 + L, 1], [-R * .72 + s * .7, 48 + L * .8], [-R * .5 + s, 74 + L, 1], [0 + s * .6, 60 + L * .7], [R * .5 + s, 74 + L, 1], [R * .74 + s * .7, 48 + L * .8], [R * .98 + s, 62 + L, 1], [R * 1.10 + s * .4, 50 + L * .4], [R * 1.14, 10], [R * .92, -40]]; g.smooth(p).fs(hairFill(g, o), 9); }); };
  const leg = (p, f, b, s) => { if (o.noLegs) return; const boot = F === 'captain' || F === 'crew'; const a = g.limb(p[0], p[1], f[0], f[1] - 8, 142, b, o.armW + (boot ? 3 : 0)); const dir = o.toe?.[s < 0 ? 0 : 1] ?? s; g.at(f[0], f[1] - 7, o.footRot?.[s < 0 ? 0 : 1] ?? 0, () => { if (boot) g.at(0, 0, 0, () => { g.rr(-13, -34, 24, 36, 6).fs('#4a3140', 7); g.smooth([[-15, 7], [-14, -10], [10, -12], [30, -4], [34, 7]]).fs('#4a3140', 7); }, dir, 1); else g.at(0, 0, 0, () => { g.smooth([[-11, 7], [-10, -6], [4, -9], [24, -5], [30, 3], [26, 7]]).fill(INK); if (o.leaf > .5) { g.line(-10, 9, 30, 9, 6, '#d9b15f'); g.quad(-4, -6, 10, -14, 14, 6, 4.5, '#d9b15f'); } }, dir, 1) }); return a; };
  const arm = (s, h, b, grip, prop, prot) => {
    const a = g.limb(s[0], s[1], h[0], h[1], 152, b, o.armW + (F === 'castaway' ? 0 : 1));
    g.at(h[0], h[1], 0, () => { if (prop) g.at(0, 0, prot, () => HELD[prop](g, o)); g.at(0, 0, a - Math.PI / 2, () => {
      if (grip === 'point') { g.ell(0, 0, 12, 12).fill(INK); g.line(0, 4, 0, 38, 9); }
      else if (grip === 'open') { g.ell(0, 3, 12, 12).fill(INK); for (const q of [-.75, -.25, .25, .8]) g.line(0, 4, Math.sin(q) * 24, 6 + Math.cos(q) * 24, 8); }
      else if (grip === 'thumb') { g.ell(0, 0, 14, 13).fill(INK); }
      else g.ell(0, 0, 13, 13).fill(INK);
    }); if (grip === 'thumb') g.line(0, -4, 0, -32, 11); });
  };
  const beardUnder = o.beard > .02 && !o.back;
  backHair();
  if (!o.legsFront) { leg(hpL, o.footL, o.legBendL, -1); leg(hpR, o.footR, o.legBendR, 1); }
  if (!o.frontL) arm(shL, o.handL, o.armBendL, o.gripL, o.propL, o.propRotL);
  if (!o.frontR) arm(shR, o.handR, o.armBendR, o.gripR, o.propR, o.propRotR);
  // ---- body
  g.at(hip[0], hip[1], o.lean, () => {
    const S = o.stretch, body = [[-64, 8], [-75, -44 * S], [-70, -112 * S], [-54, -164 * S], [0, -188 * S], [54, -164 * S], [70, -112 * S], [75, -44 * S], [64, 8], [0, 18]];
    // shorts / breeches
    const sc = F === 'captain' ? ['#fff4df', '#d8c6bd'] : F === 'crew' ? ['#f7f1e6', '#cbbfc9'] : F === 'cook' ? ['#5e7086', '#3c4a63'] : ['#4b6fae', '#2f4478'];
    const j = o.tatter ? k => (k % 2 ? 12 * o.tatter : -4 * o.tatter) : () => 0;
    g.poly([[-72, -52], [72, -52], [73, -6], [66, 34 + j(0)], [56, 34 + j(1)], [44, 34 + j(2)], [32, 34 + j(3)], [20, 34 + j(4)], [8, 34 + j(5)], [4, 14], [-4, 14], [-8, 34 + j(6)], [-20, 34 + j(7)], [-32, 34 + j(8)], [-44, 34 + j(9)], [-56, 34 + j(10)], [-66, 34 + j(11)], [-73, -6]]).fs(g.lg(-70, 0, 74, 0, sc[0], sc[1]), 9);
    g.line(0, -30, 0, 10, 4, 'rgba(20,10,50,.45)');
    // torso
    const base = { castaway: '#fff3dc', cook: '#fdfaf4', captain: '#6d3b8f', crew: '#2f8f8a', lookout: '#fff3dc' }[F] || '#fff3dc';
    g.smooth(body).fill(base);
    g.smooth(body); g.clip(() => {
      if (F === 'castaway' || F === 'cook' || F === 'lookout') { const red = o.wet ? '#c8343f' : '#ee4a4d'; for (let i = 0; i < 6; i++) { const y = (-172 + i * 37) * S; c.beginPath(); c.moveTo(-90, y); c.quadraticCurveTo(o.turn * 26, y + 20, 90, y); c.lineTo(90, y + 19); c.quadraticCurveTo(o.turn * 26, y + 39, -90, y + 19); c.closePath(); g.fill(red); } }
      if (F === 'captain') { g.poly([[-26, -200], [0, -70], [26, -200]]).fill('#fff'); g.poly([[-46, -190], [-6, -60], [-6, 30], [-20, 30], [-60, -190]]).fill('#ffcf57'); g.poly([[46, -190], [6, -60], [6, 30], [20, 30], [60, -190]]).fill('#ffcf57'); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.ell(s * 38, (-118 + i * 32) * S, 7).fs('#ffe08a', 3.5); }
      if (F === 'crew') { for (let i = 0; i < 6; i++) g.line(-90, -170 + i * 30, 90, -170 + i * 30, 7, '#dff4e8'); }
      if (F === 'cook') { g.poly([[-44, -130], [44, -130], [58, 30], [-58, 30]]).fs('#fff', 6); g.rr(-24, -62, 48, 34, 6).stroke(5, '#b9b0c4'); }
      if (o.tatter > .3) { g.at(30, -52, .2, () => { g.rr(-20, -18, 40, 36, 4).fs('#7fb65a', 4.5); for (const q of [-12, 0, 12]) { g.line(-24, q, -16, q, 3.5); g.line(16, q, 24, q, 3.5); } }); g.poly([[-62, -120], [-40, -112], [-54, -102], [-36, -92], [-66, -88]]).fill('#8a3140'); }
      if (o.leaf > .2) { for (let i = 0; i < 9; i++) { const x = -78 + i * 19.5; g.smooth([[x - 14, -56, 1], [x + 14, -56, 1], [x + 11, -8], [x + 1, 26 + (i % 2) * 8, 1], [x - 10, -8]]).fs(['#7cc243', '#5aa63a', '#93d255'][i % 3], 4.5); } }
      g.c.globalCompositeOperation = 'multiply'; g.rr(-100, -230, 200, 290, 0).fill(g.lg(-76, 0, 78, 0, [0, '#fff'], [.55, '#fff'], [.8, '#dcc3dc'], [1, '#a98fc4'])); g.rr(-100, -230, 200, 290, 0).fill(g.lg(0, -200, 0, -120, '#b9a0cf', '#ffffff')); g.c.globalCompositeOperation = 'source-over';
      g.quad(-60, -30, -66, -90, -50, -146, 7, 'rgba(255,255,255,.65)');
    });
    if (o.leaf > .2) for (let i = 0; i < 7; i++) { const x = -60 + i * 20; g.smooth([[x - 13, -48, 1], [x + 13, -48, 1], [x + 10, 4], [x + Math.sin(t * 3 + i) * 3, 40 + (i % 2) * 9, 1], [x - 9, 4]]).fs(['#7cc243', '#5aa63a', '#93d255'][i % 3], 5); }
    g.smooth(body).stroke(9);
    // belt
    if (F === 'castaway' || F === 'lookout') { c.beginPath(); c.moveTo(-75, -44); c.quadraticCurveTo(0, -30, 75, -44); g.stroke(15); c.beginPath(); c.moveTo(-73, -44); c.quadraticCurveTo(0, -30, 73, -44); g.stroke(8, '#e8c98b'); if (!o.back) { g.ell(-16, -36, 9, 8).fs('#e8c98b', 4.5); g.quad(-16, -30, -26, -10, -18, 4, 9); g.quad(-16, -30, -26, -10, -18, 4, 5, '#e8c98b'); } }
    if (F === 'crew' || F === 'captain') { g.line(-72, -40, 72, -40, 15, INK); g.line(-70, -40, 70, -40, 8, '#7a4a2c'); g.rr(-14, -52, 28, 24, 4).fs('#ffcf57', 5); }
    if (F === 'captain') for (const s of [-1, 1]) g.at(s * 60, -150, s * .25, () => { g.ell(0, 0, 26, 12).fs('#ffcf57', 6); for (let i = -2; i <= 2; i++) g.line(i * 9, 8, i * 10, 24, 6, INK), g.line(i * 9, 7, i * 10, 22, 3, '#ffe08a'); });
  });
  if (o.legsFront) { leg(hpL, o.footL, o.legBendL, -1); leg(hpR, o.footR, o.legBendR, 1); }
  // scarf
  if ((F === 'castaway' || F === 'crew' || F === 'lookout' || F === 'cook') && o.scarf) { const col = F === 'crew' ? ['#f2c14e', '#d8923a'] : ['#33b6a6', '#1d8482']; const p = loc(0, -T * .93), fl = Math.sin(t * 5) * 5 + w * 30; g.at(p[0], p[1], o.lean, () => { if (o.back) { g.smooth([[-50, -8, 1], [50, -8, 1], [30, 26], [0, 58, 1], [-30, 26]]).fs(col[0], 7); return; } g.smooth([[-46, -6], [0, 16], [46, -6], [40, 12], [0, 34], [-40, 12]]).fs(col[0], 7); g.smooth([[6, 22, 1], [24 + fl * .6, 40], [40 + fl, 70 - Math.abs(w) * 26, 1], [16 + fl * .7, 62], [4 + fl * .5, 78 - Math.abs(w) * 26, 1], [-6, 40]]).fs(col[1], 6.5); g.ell(2, 24, 11, 9).fs(col[0], 6); }); }
  if (F === 'captain') { const p = loc(0, -T * .92); g.at(p[0], p[1], o.lean, () => { g.smooth([[-30, -6], [0, 10], [30, -6], [22, 22], [8, 46, 1], [-2, 26], [-14, 48, 1], [-24, 20]]).fs('#fff', 6.5); }); }
  // ---- head
  g.at(hc[0], hc[1], o.headTilt + o.lean * .35, () => {
    g.smooth([[-R, 6], [-R * .80, -R * .70], [0, -R * .99], [R * .80, -R * .70], [R, 6], [R * .80, R * .76], [0, R * 1.0], [-R * .80, R * .76]]).fill(skin);
    g.clip(() => {
      g.ell(0, 0, 400).fill(g.rg(-34, -38, 40, 215, [0, 'rgba(255,255,255,0)'], [.52, 'rgba(236,205,222,.0)'], [.78, 'rgba(206,170,214,.55)'], [1, 'rgba(150,110,190,.75)']));
      if (o.sand) { const r = rng(5); for (let i = 0; i < 60 * o.sand; i++) { const a = r() * TAU, d = 30 + r() * 70; g.ell(Math.cos(a) * d, 30 + Math.sin(a) * d * .7, 2 + r() * 4).fill(r() < .5 ? '#e2b865' : '#f3d590'); } g.smooth([[-R, 52], [-78, 46], [-58, 66], [-62, 90], [-90, 100]]).fill('rgba(236,199,120,.95)'); g.smooth([[40, 78], [66, 62], [R, 58], [R, 110], [56, 108]]).fill('rgba(236,199,120,.95)'); }
      if (sooty && !o.back) { for (const s of [-1, 1]) g.ell(o.turn * 40 + s * 35, 2, 40, 38).fill('#fff3ea'); }
    });
    g.smooth([[-R, 6], [-R * .80, -R * .70], [0, -R * .99], [R * .80, -R * .70], [R, 6], [R * .80, R * .76], [0, R * 1.0], [-R * .80, R * .76]]).stroke(9.5);
    if (o.back) { hairBack(g, o); if (o.hat) hatDraw(g, o); return; }
    if (o.ears !== false) for (const s of [-1, 1]) if (s * o.turn < .55) g.at(s * (R - 2) + o.turn * -8, 14, 0, () => { g.ell(0, 0, 13, 19).fs(skin, 8); g.ell(s * -5, 0, 8, 14).fill(skin); });
    if (beardUnder) beardDraw(g, o);
    hairFront(g, o);
    face(g, { ...o, browCol: o.browCol || (o.beard > .6 ? '#3b2230' : INK) });
    if (o.beard > .25) stache(g, o);
    if (o.stubble) { const r = rng(9); for (let i = 0; i < 46; i++) { const a = .25 + r() * (Math.PI - .5), d = 70 + r() * 26; g.line(Math.cos(a) * d + o.turn * 18, 6 + Math.sin(a) * d, Math.cos(a) * d + o.turn * 18 + 2, 12 + Math.sin(a) * d, 3.2, `rgba(60,35,50,${.55 * o.stubble})`); } }
    if (o.shades) { const cx = o.turn * 40; for (const s of [-1, 1]) { g.smooth([[cx + s * 8, -14], [cx + s * 38, -26], [cx + s * 66, -12], [cx + s * 58, 20], [cx + s * 34, 28], [cx + s * 12, 14]]).fs('#ff9f7a', 7); g.quad(cx + s * 20, -6, cx + s * 34, 6, cx + s * 30, 20, 4, '#d86a5c'); g.quad(cx + s * 40, -16, cx + s * 44, 2, cx + s * 36, 20, 4, '#d86a5c'); } g.line(cx - 12, -8, cx + 12, -8, 8); }
    if (o.hat) hatDraw(g, o);
  });
  if (o.frontL) arm(shL, o.handL, o.armBendL, o.gripL, o.propL, o.propRotL);
  if (o.frontR) arm(shR, o.handR, o.armBendR, o.gripR, o.propR, o.propRotR);
  if (o.extra) o.extra(g, { hc, hip, shL, shR, neck });
  c.restore();
  return { hc, hip, neck };
}
const hairFill = (g, o) => o.hair === 'white' ? g.lg(0, -120, 0, 120, '#fff', '#d9cfe2') : o.hair === 'ginger' ? g.lg(0, -120, 0, 100, '#f0863a', '#b9502a') : o.hair === 'blond' ? g.lg(0, -120, 0, 100, '#ffe08a', '#d9a53f') : g.lg(-60, -130, 70, 90, '#8a5638', '#4b2a2c');
const strandCol = o => o.hair === 'white' ? '#b9adc9' : o.hair === 'ginger' ? '#8f3a22' : o.hair === 'blond' ? '#b27f2c' : '#2f1822';
function hairFront(g, o) {
  if (o.hair === 'none') return; const tx = o.turn * 26, w = o.wind * 22, L = o.hairLen, q = o.soot ? 16 : 0;
  g.smooth([[-R * .99, 2 + L * 24], [-R * 1.09, -34], [-R * .98, -72], [-78, -98 - q, 1], [-60, -100], [-40 + w, -126 - q, 1], [-22, -110], [2 + w * 1.4, -142 - q, 1], [16, -114], [44 + w, -130 - q, 1], [52, -106], [84 + w * .6, -104 - q, 1], [R * .94, -74], [R * 1.09, -34], [R * .99, 2 + L * 24],
  [R * .90, -22], [R * .72 + tx * .3, -50], [54 + tx, -58], [34 + tx, -44, 1], [18 + tx, -64], [-8 + tx, -48, 1], [-24 + tx, -68], [-52 + tx, -46, 1], [-R * .70 + tx * .3, -52], [-R * .90, -22]]).fs(hairFill(g, o), 8.5);
  for (const [a, b, d, e] of [[-60, -92, -44, -62], [-24, -112, -20, -78], [18, -114, 20, -74], [54, -100, 48, -68], [84, -76, 78, -50], [-86, -72, -80, -46]]) g.quad(a + w * .6, b, (a + d) / 2 + 5, (b + e) / 2, d + tx * .8, e, 4.2, strandCol(o));
  g.quad(-70, -84, -40, -108, -6, -114, 5, 'rgba(255,220,180,.35)');
  if (o.band) { g.c.beginPath(); g.c.moveTo(-R * 1.02, -40); g.c.quadraticCurveTo(tx, -66, R * 1.02, -40); g.stroke(20); g.c.beginPath(); g.c.moveTo(-R * 1.0, -40); g.c.quadraticCurveTo(tx, -66, R * 1.0, -40); g.stroke(11, '#33b6a6'); }
}
function hairBack(g, o) {
  if (o.hair === 'none') return; const L = 14 + o.hairLen * 120, s = Math.sin(o.t * 2.2) * 5 + o.wind * 30;
  g.smooth([[-R * 1.0, 20], [-R * 1.09, -34], [-R * .9, -84], [-60, -112, 1], [-30, -116], [0, -140, 1], [24, -114], [60, -118, 1], [R * .9, -84], [R * 1.09, -34], [R * 1.0, 20], [86 + s, 50 + L, 1], [56 + s * .7, 52 + L * .7], [34 + s, 72 + L, 1], [6 + s * .7, 58 + L * .7], [-16 + s, 74 + L, 1], [-44 + s * .7, 54 + L * .7], [-74 + s, 58 + L, 1]]).fs(hairFill(g, o), 8.5);
  for (const x of [-64, -32, 0, 30, 62]) g.quad(x, -70, x * 1.08, 0, x + s * .6, 44 + L * .6, 4.2, strandCol(o));
}
function beardDraw(g, o) {
  const b = o.beard, L = 300 * Math.pow(b, 1.55), tx = o.turn * 18, s = (n = 1) => (Math.sin(o.t * 2.3 + n) * 7 * Math.min(b, 1) + o.beardX * 60 + o.wind * 70 * b) * n, wd = lerp(.98, .66, clamp(b)), y0 = 8, tip = R + 4 + L;
  const f = o.hair === 'white' ? g.lg(0, 0, 0, tip, '#fff', '#d3c7de') : o.hair === 'ginger' ? g.lg(0, 0, 0, tip, '#f0863a', '#a6452a') : g.lg(-40, 0, 60, tip * .9, '#a8693f', [.55, '#85503a'], '#5d3636');
  const p = [[-R * .97, y0 - 14], [-R * 1.02, 44], [-R * .92 * wd + s(.2), R * .8 + L * .14], [-R * .90 * wd + s(.4), R * .86 + L * .36, 1], [-R * .74 * wd + s(.5), R * .9 + L * .46], [-R * .66 * wd + s(.7), R + L * .68, 1], [-R * .42 * wd + s(.8), R * .96 + L * .74], [-R * .22 + s(.95), tip * .985, 1], [0 + s(1), R + L * .84], [R * .16 + s(1), tip, 1], [R * .40 * wd + s(.8), R * .96 + L * .72], [R * .66 * wd + s(.7), R + L * .64, 1], [R * .74 * wd + s(.5), R * .9 + L * .44], [R * .92 * wd + s(.4), R * .86 + L * .34, 1], [R * .92 * wd + s(.2), R * .8 + L * .12], [R * 1.02, 44], [R * .97, y0 - 14], [R * .80 + tx * .4, 20], [58 + tx, 30], [30 + tx, 24], [tx, 32], [-30 + tx, 24], [-58 + tx, 30], [-R * .80 + tx * .4, 20]];
  g.smooth(p).fs(f, 8.5);
  const n = 7; for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * 1.5; g.quad(u * 86 + tx * .6, 62 + Math.abs(u) * -14, u * 84 * wd + s(.4), R * .7 + L * .4, u * 60 * wd + s(.8), R * .8 + L * (.72 - Math.abs(u) * .3), 4, o.hair === 'short' ? '#5a3230' : strandCol(o)); }
  g.quad(-R * .62 * wd, 60, -R * .66 * wd + s(.4), R * .7 + L * .3, -R * .44 * wd + s(.6), R * .9 + L * .5, 6, 'rgba(255,214,160,.45)');
  if (b > .75 && o.beadBeard !== false) { g.at(s(.94) - 2, R + L * .80, 0, () => { g.rr(-17, -9, 34, 18, 6).fs('#33b6a6', 5); }); }
}
function stache(g, o) { const x = o.turn * 45, y = o.nod * 24 + 36, f = o.hair === 'white' ? '#fff' : o.hair === 'ginger' ? '#e2772f' : '#935a3b'; g.smooth([[x, y - 4], [x + 26, y - 9], [x + 58, y + 14, 1], [x + 28, y + 13], [x, y + 9], [x - 28, y + 13], [x - 58, y + 14, 1], [x - 26, y - 9]]).fs(f, 6.5); }
function hatDraw(g, o) {
  g.at(0, o.hatY, o.hatRot, () => {
    const h = o.hat;
    if (h === 'captain' || h === 'tricorn') { g.smooth([[-128, -66], [-104, -124], [-46, -166], [20, -172], [84, -148], [126, -92], [132, -62], [70, -84], [0, -92], [-70, -84]]).fs(g.lg(0, -170, 0, -60, '#5b3a86', '#33204f'), 9); g.c.beginPath(); g.c.moveTo(-122, -74); g.c.quadraticCurveTo(0, -112, 126, -72); g.stroke(8, '#ffcf57'); g.at(6, -124, 0, () => { g.ell(0, 0, 17).fs('#ffcf57', 6); g.ell(0, 0, 7).fill('#ee4a4d'); }); if (o.plume !== false) g.smooth([[70, -140, 1], [104, -196], [160, -216], [196, -190], [168, -176], [184, -160], [140, -148], [104, -122]]).fs('#fff', 7); }
    if (h === 'leaf') { const n = 13; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const u = (i + (k ? .5 : 0)) / (n - 1) * 2 - 1, x = u * 150, y = -62 + (1 - u * u) * 12 + Math.abs(u) * 14; g.smooth([[u * 70 - 10, -90, 1], [u * 70 + 12, -90, 1], [x + 14, y + 4], [x + u * 16 + Math.sin(o.t * 4 + i) * 3, y + 34 + (i % 2) * 8, 1], [x - 12, y + 6]]).fs(k ? ['#8fd14f', '#6fbb45'][i % 2] : ['#549c38', '#66ad40'][i % 2], 5); } g.smooth([[-84, -78], [-66, -128], [0, -152], [66, -128], [84, -78], [0, -66]]).fs(g.lg(0, -150, 0, -70, '#b9e36a', '#6cb545'), 8); for (let i = -2; i <= 2; i++) g.quad(i * 30, -76, i * 24, -118, i * 8, -146, 4, '#3f8233'); g.c.beginPath(); g.c.moveTo(-82, -82); g.c.quadraticCurveTo(0, -66, 82, -82); g.stroke(14); g.c.beginPath(); g.c.moveTo(-80, -82); g.c.quadraticCurveTo(0, -66, 80, -82); g.stroke(8, '#ee4a4d'); g.at(58, -86, .2, () => { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.ell(Math.cos(a) * 15, Math.sin(a) * 15, 12).fs('#ff7fa8', 4); } g.ell(0, 0, 8).fs('#ffe08a', 4); }); }
    if (h === 'pot') { g.rr(-92, -152, 184, 86, 18).fs(g.lg(-90, 0, 90, 0, '#e6eef5', '#8f9db1'), 9); g.line(-100, -68, 100, -68, 14); g.line(-98, -68, 98, -68, 7, '#c9d3dd'); g.line(92, -120, 168, -132, 18); g.line(92, -120, 166, -132, 9, '#7a4a2c'); g.quad(-70, -84, -74, -120, -66, -138, 7, 'rgba(255,255,255,.8)'); }
    if (h === 'paper') { g.poly([[-118, -64], [0, -178], [118, -64]]).fs('#f8f1df', 9); g.poly([[-118, -64], [118, -64], [100, -90], [-100, -90]]).fs('#e5d8bd', 7); for (let i = 0; i < 4; i++) g.line(-44 + i * 6, -104 - i * 14, 44 - i * 6, -104 - i * 14, 4, '#b9a98c'); }
    if (h === 'bandana') { g.smooth([[-R * 1.03, -36], [-R * .84, -84], [0, -118], [R * .84, -84], [R * 1.03, -36], [0, -62]]).fs(g.lg(0, -110, 0, -40, '#33b6a6', '#1d8482'), 9); for (const [x, y] of [[-50, -76], [0, -90], [50, -76]]) g.ell(x, y, 7).fill('#fff'); g.smooth([[R, -40, 1], [R + 42, -60], [R + 58, -34, 1], [R + 30, -28], [R + 46, -4, 1], [R + 8, -22]]).fs('#1d8482', 7); }
    if (h === 'cap') { g.smooth([[-96, -70], [-106, -112], [0, -134], [106, -112], [96, -70], [0, -82]]).fs('#fff', 9); g.c.beginPath(); g.c.moveTo(-98, -72); g.c.quadraticCurveTo(0, -90, 98, -72); g.stroke(22); g.c.beginPath(); g.c.moveTo(-96, -72); g.c.quadraticCurveTo(0, -90, 96, -72); g.stroke(12, '#3464b8'); }
    if (h === 'helmet') coconutHelmet(g, 1);
    if (h === 'nest') { const q = rng(4), n = o.nest ?? 1; if (n > .5) { g.ell(0, -112, 74, 22).fs('#7a4a2c', 7); if (o.egg) { if (o.egg < 3) { g.ell(0, -140, 25, 32).fs(g.rg(-8, -152, 4, 40, '#ffffff', '#d9ecf7'), 7); for (const [x, y] of [[-8, -132], [9, -146], [4, -126]]) g.ell(x, y, 3.6).fill('#9fb8d8'); if (o.egg >= 2) { g.c.beginPath(); g.c.moveTo(-24, -142); for (let i = 1; i < 7; i++) g.c.lineTo(-24 + i * 8, -142 + (i % 2 ? 8 : -5)); g.stroke(5); } } else { drawChick(g.c, { x: 0, y: -118 - (o.chickY || 0), s: 1.0, beak: o.chickBeak || 0, rot: o.chickRot || 0 }); g.poly([[-26, -112], [-26, -128], [-17, -120], [-9, -132], [0, -121], [9, -133], [17, -120], [26, -128], [26, -112]]).fs('#eef7fc', 6); } } for (let i = 0; i < 46; i++) { const a = q() * TAU, x = Math.cos(a) * 66, y = -98 + Math.sin(a) * 17 + q() * 8; g.quad(x - 24, y + (q() - .5) * 16, x, y - 6, x + 24, y + (q() - .5) * 16, 8); } for (let i = 0; i < 40; i++) { const a = q() * TAU, x = Math.cos(a) * 66, y = -98 + Math.sin(a) * 15 + q() * 7; g.quad(x - 22, y + (q() - .5) * 14, x, y - 6, x + 22, y + (q() - .5) * 14, 4.6, ['#c98a4b', '#e0b070', '#a86c3a'][i % 3]); } } }
  });
}
function coconutHelmet(g, s) { g.at(0, 0, 0, () => { g.c.beginPath(); g.c.ellipse(0, -52, 106, 82, 0, Math.PI, 0); g.c.closePath(); g.fs(g.lg(-80, -120, 80, -50, '#a56c40', '#5d3621'), 9); for (let i = 0; i < 9; i++) g.line(-70 + i * 17, -62 - (i % 3) * 14, -62 + i * 17, -66 - (i % 3) * 14, 4, '#3f2417'); g.ell(0, -52, 106, 12, 0, 0, Math.PI).stroke(9); }, s); }

// ---------- crab ----------
const CD = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, flip: false, clawL: [-104, -62, -.5, .5], clawR: [104, -62, .5, .5], eyes: 'half', brow: 'flat', lookX: 0, lookY: 0, stalk: 1, mouth: 'flat', step: 0, hat: null, t: 0, blink: 0, age: 0, lift: 0 };
export function drawCrab(ctx, pose) {
  const o = { ...CD, ...pose }, g = new G(ctx), c = ctx; c.save(); c.translate(o.x, o.y); c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * o.sx, o.sy);
  const by = -52 - o.lift;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const ph = Math.sin(o.step * TAU + i * 2.1 + (s > 0 ? 1.5 : 0)), x0 = s * (44 + i * 9), y0 = by + 18 - i * 4, x2 = s * (72 + i * 24) + ph * 9, y2 = Math.min(0, -2 - Math.max(0, ph) * 12 * (o.step ? 1 : 0)); const mx = s * (78 + i * 22), my = by - 2 - i * 9 + 14; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x2, y2); g.stroke(17); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x2, y2); g.stroke(8, '#8a55c9'); }
  const claw = (q, s) => { const [x, y, r, op] = q; const sx = s * 58, sy = by - 2; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + x) / 2 + s * 20, Math.max(sy, y) + 8, x, y); g.stroke(20); c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + x) / 2 + s * 20, Math.max(sy, y) + 8, x, y); g.stroke(10, '#9a62da');
    g.at(x, y, r, () => { const f = g.lg(-30, -60, 30, 10, '#c99bff', '#8447c9'); g.at(0, -14, -op * .75, () => g.smooth([[-4, 8], [-27, -8], [-30, -40], [-14, -66], [2, -72, 1], [-4, -44], [6, -20]]).fs(f, 7.5)); g.at(0, -14, op * .75, () => g.smooth([[4, 8], [27, -6], [32, -36], [20, -58], [6, -66, 1], [10, -40], [-2, -20]]).fs(f, 7.5)); g.ell(0, 0, 24, 21).fs(f, 7.5); g.quad(-14, -4, -10, -14, 0, -14, 4.5, 'rgba(255,255,255,.7)'); }); };
  if (!o.clawsFront) { claw(o.clawL, -1); claw(o.clawR, 1); }
  for (const s of [-1, 1]) { const ex = s * 27 + o.lookX * 5, ey = by - 34 - 40 * o.stalk; g.quad(s * 22, by - 26, s * 30, by - 50, ex, ey, 17); g.quad(s * 22, by - 26, s * 30, by - 50, ex, ey, 8, '#9a62da'); }
  const sh = [[-82, by + 6], [-74, by - 26], [-38, by - 46], [0, by - 50], [38, by - 46], [74, by - 26], [82, by + 6], [54, by + 34], [0, by + 42], [-54, by + 34]];
  g.smooth(sh).fill(g.lg(0, by - 50, 0, by + 42, '#b983f5', [.5, '#8d4fd6'], '#6a37ac')); g.smooth(sh); g.clip(() => { g.ell(0, by + 48, 66, 34).fill('#e3c5ff'); for (const [x, y, r] of [[-44, -18, 9], [-24, -30, 6], [46, -20, 8], [28, -32, 5], [0, -36, 5]]) g.ell(x, by + y, r, r * .8).fill('#d9b4ff'); g.c.globalCompositeOperation = 'multiply'; g.rr(-100, by - 60, 200, 120, 0).fill(g.lg(-80, 0, 84, 0, [0, '#fff'], [.6, '#fff'], [1, '#b49ad6'])); g.c.globalCompositeOperation = 'source-over'; g.quad(-62, by - 12, -50, by - 32, -26, by - 38, 6, 'rgba(255,255,255,.75)'); }); g.smooth(sh).stroke(8.5);
  const M = o.mouth, my = by + 14; if (M === 'flat') g.line(-11, my, 11, my, 6.5); else if (M === 'smile') g.quad(-16, my - 4, 0, my + 12, 16, my - 4, 6.5); else if (M === 'frown') g.quad(-14, my + 6, 0, my - 8, 14, my + 6, 6.5); else if (M === 'o') g.ell(0, my + 2, 9, 11).fill('#4a1838'); else if (M === 'grin') { g.smooth([[-20, my - 6, 1], [20, my - 6, 1], [12, my + 12], [-12, my + 12]]).fs('#fff', 5.5); }
  for (const s of [-1, 1]) { const ex = s * 27 + o.lookX * 5, ey = by - 34 - 40 * o.stalk; const E = o.blink > .5 ? 'closed' : o.eyes, r = E === 'wide' ? 23 : 20; if (E === 'closed') { g.ell(ex, ey, 20).fs('#b983f5', 7); g.quad(ex - 12, ey + 2, ex, ey + 10, ex + 12, ey + 2, 5.5); } else { g.ell(ex, ey, r).fs('#fffdf6', 7); g.ell(ex + o.lookX * 8, ey + o.lookY * 8 + (E === 'half' ? 4 : 0), E === 'wide' ? 6 : 8, E === 'wide' ? 6 : 9).fill(INK); if (E === 'half') { c.beginPath(); c.arc(ex, ey, r, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); g.fs('#a56be6', 6); } if (E === 'angry') { c.beginPath(); c.moveTo(ex - r, ey - 6 - (s < 0 ? 8 : -6)); c.lineTo(ex + r, ey - 6 - (s < 0 ? -6 : 8)); c.arc(ex, ey, r + 1, s < 0 ? -.05 : -.35, s < 0 ? Math.PI + .35 : Math.PI + .05, true); c.closePath(); g.fs('#a56be6', 6); } if (E === 'shine') { g.ell(ex, ey, 14, 15).fill(INK); g.ell(ex - 5, ey - 6, 5).fill('#fff'); g.ell(ex + 5, ey + 6, 3).fill('#fff'); } } }
  const hy = by - 34 - 40 * o.stalk; if (o.hat === 'coconut') g.at(0, hy + 17, 0, () => coconutHelmet(g, .56)); if (o.hat === 'leaf') g.at(0, hy + 26, 0, () => hatDraw(g, { hat: 'leaf', hatY: 0, hatRot: 0, t: o.t }), .52); if (o.hat === 'captain') g.at(0, hy + 24, .06, () => hatDraw(g, { hat: 'captain', hatY: 0, hatRot: 0, t: o.t }), .60); if (o.hat === 'bow') g.at(0, by + 34, 0, () => { g.smooth([[0, 0], [-26, -15, 1], [-26, 15, 1]]).fs('#ee4a4d', 6); g.smooth([[0, 0], [26, -15, 1], [26, 15, 1]]).fs('#ee4a4d', 6); g.ell(0, 0, 8).fs('#ee4a4d', 5); });
  if (o.clawsFront) { claw(o.clawL, -1); claw(o.clawR, 1); }
  if (o.extra) o.extra(g, o);
  c.restore();
}

// ---------- goat ----------
export function drawGoat(ctx, pose) {
  const o = { x: 0, y: 0, rot: 0, flip: false, sx: 1, sy: 1, chew: 0, eyes: 'half', legs: null, headY: 0, headRot: 0, t: 0, squash: 1, lookX: 0, mouthful: null, hat: null, hop: 0, blink: 0, soot: 0, ...pose }, g = new G(ctx), c = ctx;
  c.save(); c.translate(o.x, o.y - o.hop); c.translate(0, -110); c.rotate(o.rot); c.translate(0, 110); c.scale((o.flip ? -1 : 1) * o.sx, o.sy);
  const L = o.legs || [[-78, 0], [-48, 0], [50, 0], [80, 0]]; const px = [-72, -46, 48, 74], base = '#fff6e8';
  L.forEach((f, i) => { g.limb(px[i], -98, f[0], f[1] - 6, 96, i % 2 ? .5 : -.5, 12); g.rr(f[0] - 10, f[1] - 12, 21, 14, 4).fill(INK); });
  g.smooth([[-104, -158], [-132, -186], [-120, -150, 1], [-134, -146, 1], [-104, -136]]).fs(base, 8);
  const b = [[-104, -124], [-92, -170], [-30, -184], [48, -180], [98, -160], [102, -112], [84, -84, 1], [68, -96], [52, -78, 1], [34, -92], [14, -74, 1], [-6, -90], [-26, -74, 1], [-46, -92], [-66, -78, 1], [-84, -96]];
  g.smooth(b).fill(base); g.smooth(b); g.clip(() => { g.smooth([[-110, -200], [-30, -200], [-20, -150], [-60, -120], [-110, -130]]).fill('#c98a55'); g.smooth([[30, -200], [64, -196], [70, -160], [40, -150]]).fill('#c98a55'); g.c.globalCompositeOperation = 'multiply'; g.rr(-150, -200, 300, 160, 0).fill(g.lg(0, -180, 0, -80, [0, '#fff'], [.45, '#fff'], [1, '#c3a6cf'])); g.c.globalCompositeOperation = 'source-over'; }); g.smooth(b).stroke(9);
  g.at(104, -206 + o.headY, o.headRot, () => {
    for (const s of [-1, 1]) g.smooth([[s * 14, -46], [s * 22, -92], [s * 48, -120], [s * 66, -116, 1], [s * 44, -92], [s * 38, -44]]).fs(g.lg(0, -120, 0, -40, '#f1d9ae', '#a9824f'), 7.5);
    for (const s of [-1, 1]) g.at(s * 38, -22, s * .32 + Math.sin(o.t * 3 + s) * .06, () => { g.smooth([[0, -10], [s * 40, -20], [s * 64, 2], [s * 38, 18], [0, 12]]).fs(s < 0 ? '#c98a55' : base, 8); g.smooth([[s * 14, -3], [s * 40, -8], [s * 50, 2], [s * 34, 8]]).fill('#ffb6a8'); });
    const h = [[-42, -30], [-24, -58], [0, -64], [24, -58], [42, -30], [38, 16], [30, 50], [0, 64], [-30, 50], [-38, 16]]; g.smooth(h).fill(base); g.smooth(h); g.clip(() => { g.smooth([[-60, -80], [-6, -80], [-8, -20], [-26, 10], [-60, 0]]).fill('#c98a55'); g.ell(0, 0, 200).fill(g.rg(-14, -20, 20, 100, [0, 'rgba(255,255,255,0)'], [.6, 'rgba(200,160,210,0)'], [1, 'rgba(150,110,190,.5)'])); }); g.smooth(h).stroke(9);
    const ch = Math.sin(o.chew * TAU) * 7, cy = Math.abs(Math.cos(o.chew * TAU)) * 5; g.smooth([[-30 + ch, 36], [0 + ch, 28], [30 + ch, 36], [28 + ch, 62 + cy], [0 + ch, 72 + cy], [-28 + ch, 62 + cy]]).fs('#ffdccb', 7.5); g.ell(-10 + ch * .4, 40, 4.5, 6).fill(INK); g.ell(10 + ch * .4, 40, 4.5, 6).fill(INK); g.line(-10 + ch * 1.4, 57 + cy, 12 + ch * 1.4, 56 + cy, 5.5);
    g.smooth([[-12 + ch, 70 + cy, 1], [12 + ch, 70 + cy, 1], [6 + ch * .5, 100], [Math.sin(o.t * 4) * 4, 116, 1], [-6 + ch * .5, 98]]).fs(base, 6.5);
    if (o.mouthful) o.mouthful(g, ch, cy);
    for (const s of [-1, 1]) { const x = s * 23, y = -10; if (o.eyes === 'half') { g.ell(x, y, 17, 16).fs('#ffe7a0', 6); g.rr(x - 9 + o.lookX * 4, y + 1, 18, 7, 3).fill(INK); c.beginPath(); c.arc(x, y, 17, Math.PI * 1.0, Math.PI * 2.0); c.closePath(); g.fs(s < 0 ? '#c98a55' : base, 6); } else { g.ell(x, y, 19, 19).fs('#fff', 6); g.rr(x - 7 + o.lookX * 4, y - 3, 14, 6, 3).fill(INK); } }
    if (o.shades) { for (const s of [-1, 1]) { g.smooth([[s * 6, -22], [s * 24, -32], [s * 46, -20], [s * 40, 4], [s * 24, 10], [s * 8, 0]]).fs('#ff9f7a', 6); g.quad(s * 16, -16, s * 26, -6, s * 22, 4, 3.5, '#d86a5c'); } g.line(-9, -17, 9, -17, 6); }
    if (o.cup) g.at(66, 92, .08, () => HELD.cup(g, { straw: false })); if (o.cup) { g.line(74, 78, 18 + ch, 56 + cy, 9, INK); g.line(74, 78, 18 + ch, 56 + cy, 4.5, '#ff6f61'); }
    if (o.hat === 'leaf') g.at(0, 14, 0, () => hatDraw(g, { hat: 'leaf', hatY: 0, hatRot: 0, t: o.t }), .62);
  });
  c.restore();
}

// ---------- gull ----------
export function drawGull(ctx, pose) {
  const o = { x: 0, y: 0, rot: 0, flip: false, sx: 1, sy: 1, fly: 0, flap: 0, eyes: 'half', beak: 0, t: 0, prop: null, lookX: 0, legs: 1, cap: 0, ...pose }, g = new G(ctx), c = ctx;
  c.save(); c.translate(o.x, o.y); c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * o.sx, o.sy);
  if (o.fly) {
    const wy = o.flap; const wing = (s, k) => { const tip = [s * 150, -60 - wy * 95]; g.smooth([[s * 16, -66], [s * 70, -96 - wy * 58], [tip[0], tip[1], 1], [s * 112, -56 - wy * 58], [s * 86, -52 - wy * 34], [s * 24, -34]]).fs(k, 7.5); g.smooth([[tip[0], tip[1], 1], [s * 118, -76 - wy * 78], [s * 112, -56 - wy * 58]]).fill('#4b4460').stroke(5); };
    wing(-1, '#bcc4d8'); g.smooth([[-40, -40], [-86, -26, 1], [-90, -44, 1], [-44, -62]]).fs('#fff', 7); g.smooth([[-52, -48], [-10, -76], [44, -76], [70, -62], [52, -36], [0, -24]]).fs(g.lg(0, -76, 0, -24, '#ffffff', '#d5cde4'), 8); wing(1, '#cfd6e6');
    g.at(70, -76, 0, () => { g.ell(0, 0, 32, 30).fs('#fff', 8); g.smooth([[22, -8], [62, 2, 1], [58, 12], [22, 12 + o.beak * 6]]).fs('#ffb23e', 6); gullEye(g, 8, -6, o); }); if (o.prop) g.at(128, -66, 0, () => o.prop(g));
  } else {
    if (o.legs) for (const s of [-1, 1]) { g.line(s * 13, -26, s * 15, 0, 6, INK); g.line(s * 15, 0, s * 15 + 12, 0, 6, INK); g.line(s * 13, -26, s * 15, -2, 2.6, '#ffb23e'); }
    g.smooth([[-40, -46], [-34, -84], [-22, -112], [0, -140], [30, -136], [40, -110], [38, -76], [44, -48], [22, -22], [-20, -22]]).fs(g.lg(-30, 0, 44, 0, '#ffffff', [.6, '#fff'], '#cfc6e0'), 8.5); g.smooth([[-30, -78], [-6, -80], [10, -54], [-6, -30], [-34, -24], [-62, -22, 1], [-42, -48]]).fs('#b9c2d8', 7); g.smooth([[-62, -22, 1], [-46, -26], [-34, -38], [-30, -24]]).fill('#4b4460');
    g.smooth([[30, -122 - o.beak * 2], [74, -108, 1], [70, -98], [32, -100]]).fs('#ffb23e', 6.5); if (o.beak > .2) g.smooth([[32, -100], [64, -94 + o.beak * 10, 1], [32, -92 + o.beak * 6]]).fs('#f28c28', 6); gullEye(g, 14, -114, o); if (o.prop) g.at(72, -102, 0, () => o.prop(g)); if (o.cap) g.at(8, -86, -.08, () => hatDraw(g, { hat: 'cap', hatY: 0, hatRot: 0, t: o.t }), .42);
  }
  c.restore();
}
function gullEye(g, x, y, o) { if (o.eyes === 'wide') { g.ell(x, y, 13).fs('#fff', 5); g.ell(x + o.lookX * 4, y, 4.5).fill(INK); } else if (o.eyes === 'happy') g.quad(x - 11, y + 5, x, y - 9, x + 11, y + 5, 6); else if (o.eyes === 'closed') g.quad(x - 11, y, x, y + 7, x + 11, y, 6); else { g.c.save(); g.c.beginPath(); g.c.rect(x - 20, y - 1, 40, 30); g.c.clip(); g.ell(x + 2 + o.lookX * 4, y + 3, 6, 8).fill(INK); g.c.restore(); g.line(x - 13, y - 1, x + 13, y - 1, 6); } }
export function drawChick(ctx, o = {}) { const g = new G(ctx); g.at(o.x || 0, o.y || 0, o.rot || 0, () => { g.smooth([[-24, -8], [-24, -34], [0, -52], [24, -34], [24, -8], [0, 2]]).fs(g.lg(0, -50, 0, 0, '#fff0a0', '#ffc94a'), 7); g.line(-2, -52, -8, -64, 5); g.line(2, -52, 8, -66, 5); for (const s of [-1, 1]) { g.ell(s * 10, -30, 4.5, 6.5).fill(INK); g.ell(s * 10 - 1.5, -33, 1.7).fill('#fff'); } g.smooth([[-7, -22], [0, -27], [7, -22], [0, -14 + (o.beak || 0) * 7]]).fs('#ff9a3a', 4.5); }, o.s || 1); }

// ---------- fish ----------
export function drawBigFish(ctx, o = {}) { // about 1000 units long, swims to the right, very pleased with himself
  const g = new G(ctx), c = ctx, t = o.t || 0, tw = Math.sin(t * 7) * 30; c.save(); c.translate(o.x || 0, o.y || 0); c.rotate(o.rot || 0); c.scale(o.sx || 1, o.sy || 1);
  g.smooth([[-360, -10], [-470, -140 + tw], [-520, -150 + tw, 1], [-450, 0 + tw * .5], [-520, 150 + tw, 1], [-460, 140 + tw], [-360, 30]]).fs(g.lg(-520, 0, -360, 0, '#ff9f5a', '#f2674a'), 11);
  g.smooth([[-60, -170], [10, -280], [120, -290, 1], [130, -200], [170, -150]]).fs('#ff9f5a', 11); for (let i = 0; i < 4; i++) g.line(-10 + i * 34, -180, 30 + i * 24, -262, 6, '#c9483a');
  const b = [[-400, 8], [-280, -90], [-60, -180], [170, -190], [360, -120], [440, -20], [400, 90], [240, 170], [-20, 170], [-260, 90]];
  g.smooth(b).fill(g.lg(0, -190, 0, 170, [0, '#2f8fd6'], [.45, '#59c3e8'], [.62, '#ffeccb'], [1, '#ffd9a8'])); g.smooth(b); g.clip(() => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = -260 + i * 72 + (j % 2) * 36, y = -120 + j * 40; g.c.beginPath(); g.c.arc(x, y, 24, -.9, .9); g.stroke(6, 'rgba(30,90,160,.45)'); } g.c.globalCompositeOperation = 'multiply'; g.rr(-500, -220, 1000, 420, 0).fill(g.lg(0, 40, 0, 180, '#ffffff', '#d3a6c4')); g.c.globalCompositeOperation = 'source-over'; g.quad(-160, -120, 80, -176, 280, -128, 14, 'rgba(255,255,255,.7)'); }); g.smooth(b).stroke(12);
  g.quad(170, -150, 120, -20, 180, 120, 9); g.at(60, 60, .5 + Math.sin(t * 9) * .2, () => g.smooth([[0, -30], [-90, -10], [-130, 50, 1], [-70, 52], [0, 34]]).fs('#ff9f5a', 10));
  g.ell(300, -40, 48, 50).fs('#fff', 10); g.ell(300 + (o.lookX || 0) * 18, -30, 18, 20).fill(INK); g.ell(294 + (o.lookX || 0) * 18, -40, 6).fill('#fff'); c.beginPath(); c.arc(300, -40, 48, Math.PI * 1.0, Math.PI * 2); c.closePath(); g.fs('#3f9fdc', 9); g.quad(262, -118, 300, -138, 344, -118, 13); g.quad(296, 62, 360, 104, 418, 34, 11); g.quad(410, 24, 426, 26, 430, 38, 8); g.ell(262, 40, 30, 17).fill('rgba(255,110,110,.4)');
  c.restore();
}
export function drawMinnow(g, s = 1, t = 0, eyes = 'happy') { g.at(0, 0, 0, () => { g.smooth([[-34, 0], [-62, -20 + Math.sin(t * 14) * 6, 1], [-54, 0], [-62, 20 + Math.sin(t * 14) * 6, 1]]).fs('#ff9f5a', 6); g.smooth([[-38, 0], [-10, -20], [26, -16], [42, 0], [26, 16], [-10, 20]]).fs(g.lg(0, -20, 0, 20, '#ffd36b', '#ff9a4a'), 7); if (eyes === 'happy') g.quad(12, -2, 19, -11, 26, -2, 5); else { g.ell(20, -4, 9).fs('#fff', 4.5); g.ell(22, -4, 3.5).fill(INK); } g.quad(22, 8, 30, 10, 34, 4, 4); }, s); }
export function drawFishbone(g, s = 1) { g.at(0, 0, 0, () => { g.line(-40, 0, 26, 0, 13); for (let i = 0; i < 4; i++) g.line(-26 + i * 14, -18 + i, -26 + i * 14, 18 - i, 11); g.smooth([[-40, 0], [-62, -18, 1], [-54, 0], [-62, 18, 1]]).fs('#fffdf4', 5.5); g.line(-40, 0, 26, 0, 6, '#fffdf4'); for (let i = 0; i < 4; i++) g.line(-26 + i * 14, -17 + i, -26 + i * 14, 17 - i, 4.5, '#fffdf4'); g.smooth([[24, -18], [54, -4], [54, 6], [24, 18]]).fs('#fffdf4', 5.5); g.ell(38, -4, 4.5).fill(INK); }, s); }
export function drawMoth(g, t) { const f = Math.sin(t * 40) * .7; for (const s of [-1, 1]) g.at(0, 0, 0, () => g.smooth([[0, 0], [s * 22, -22], [s * 30, -4], [s * 16, 10], [0, 6]]).fs('#e6d3b8', 4.5), .4 + Math.abs(f) * .7, 1); g.ell(0, 0, 4, 11).fill(INK); }


/** chalk-line dream of a building: k 0..1 draws it on */
export function drawGhost(ctx, o) { const g = new G(ctx), c = ctx, k = o.k; const segs = o.kind === 'house'
  ? [[[-300, 0], [-300, -330], [0, -560], [300, -330], [300, 0], [-300, 0]], [[-360, -300], [0, -590], [360, -300]], [[-70, 0], [-70, -190], [70, -190], [70, 0]], [[-230, -290], [-130, -290], [-130, -190], [-230, -190], [-230, -290]], [[-180, -290], [-180, -190]], [[-230, -240], [-130, -240]], [[130, -290], [230, -290], [230, -190], [130, -190], [130, -290]], [[180, -290], [180, -190]], [[130, -240], [230, -240]], [[170, -500], [170, -590], [230, -590], [230, -440]], [[46, -96], [52, -90]]]
  : [[[-310, 0], [-310, -470], [310, -470], [310, 0], [-310, 0]], [[-340, -330], [340, -330], [380, -250], [-380, -250], [-340, -330]], [[-204, -330], [-228, -250]], [[-68, -330], [-76, -250]], [[68, -330], [76, -250]], [[204, -330], [228, -250]], [[-270, -40], [-270, -210], [60, -210], [60, -40], [-270, -40]], [[110, 0], [110, -220], [250, -220], [250, 0]], [[-220, -40], [-220, -90], [-150, -90], [-150, -40]], [[-90, -40], [-60, -110], [-30, -40]], [[220, -110], [226, -104]]];
  c.save(); c.setLineDash([26, 17]); c.lineDashOffset = -(o.t || 0) * 46; c.lineCap = 'round'; c.lineJoin = 'round'; for (const [w, col] of [[17, 'rgba(54,110,190,.55)'], [9, '#ffffff']]) { segs.forEach((p, i) => { const q = Math.max(0, Math.min(1, k * 1.7 - i * .06)); if (q <= 0) return; let L = 0; for (let j = 1; j < p.length; j++) L += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); let left = L * q; c.beginPath(); c.moveTo(...p[0]); for (let j = 1; j < p.length && left > 0; j++) { const d = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]), u = Math.min(1, left / d); c.lineTo(p[j - 1][0] + (p[j][0] - p[j - 1][0]) * u, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * u); left -= d; } c.lineWidth = w; c.strokeStyle = col; c.stroke(); }); }
  c.setLineDash([]); if (o.kind === 'shop' && k > .45) { c.font = '104px "Titan One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 13; c.strokeStyle = 'rgba(54,110,190,.65)'; c.globalAlpha = Math.min(1, (k - .45) * 4); c.strokeText('SHOP', 0, -398); c.fillStyle = '#fff'; c.fillText('SHOP', 0, -398); } c.restore(); }
export function drawSuitcase(ctx, o = {}) { const g = new G(ctx); g.at(0, -36, o.rot || 0, () => HELD.suitcase(g)); }
export function drawPow(ctx, o = {}) { const g = new G(ctx), p = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = i % 2 ? 62 + (i * 7 % 11) : 116 + (i * 13 % 23); p.push([Math.cos(a) * r, Math.sin(a) * r * .86]); } g.at(0, 0, o.rot || 0, () => { g.poly(p).fs('#ffd23f', 11); g.at(0, 0, 0, () => g.poly(p).fill('#fff6d0'), .56); }, o.s || 1); }
export function drawNotes(ctx, o = {}) { const g = new G(ctx); for (let i = 0; i < 2; i++) { const u = ((o.t || 0) * .8 + i * .5) % 1; g.at(-30 + i * 46 + Math.sin(u * 7 + i) * 12, -u * 110, .2 * Math.sin(u * 9), () => { g.ell(0, 0, 12, 9, -.4).fs('#fff', 6); g.line(10, -4, 10, -44, 6); g.quad(10, -44, 26, -40, 26, -24, 6); }, Math.min(1, u * 5) * Math.min(1, (1 - u) * 4)); } }
export { hatDraw };
