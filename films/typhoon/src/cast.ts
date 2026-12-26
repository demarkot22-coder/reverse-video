// The cast: flat ink-outlined cartoon people on a 2D rig, stood in the 3D set as cards. Our own family and neighbours.
import * as THREE from 'three';
import { clamp01, lerp, noise1, rng } from './util';
import { hsl } from './mat';

type C = CanvasRenderingContext2D;
export type Kind = 'man' | 'woman' | 'girl' | 'boy';
export type Hair = 'short' | 'long' | 'pig' | 'mop' | 'bun' | 'cap' | 'grey' | 'curly' | 'scarf';
export type Mouth = 'flat' | 'smile' | 'frown' | 'O' | 'open' | 'grit' | 'laugh' | 'wobble' | 'small';
export type Face = 'sleep' | 'shock' | 'fear' | 'determined' | 'worry' | 'calm' | 'smile' | 'relief' | 'shout' | 'strain' | 'dazed' | 'love';
export type Arm = 'down' | 'hold' | 'holdUp' | 'up' | 'shield' | 'point' | 'pointUp' | 'scoop' | 'lamp' | 'reach' | 'over' | 'hips' | 'panic' | 'hug' | 'clutch' | 'cheer' | 'wade' | 'shake' | 'fist' | 'none';
export type Legs = 'stand' | 'walk' | 'run' | 'dangle' | 'kneel' | 'none';
export interface Spec { kind: Kind; skin: string; hair: Hair; hairCol: string; top: string; trim: string; bottom: string; pattern?: 'stripe' | 'dots' | 'floral' | 'plain' | 'check' | 'star' | 'button'; height: number; seed: number; stubble?: boolean; blush?: boolean; freckles?: boolean; bow?: string; glasses?: boolean }
export interface Pose {
  face: Face; faceFrom?: Face; faceK?: number; turn?: number; look?: [number, number]; blink?: boolean; tilt?: number; lean?: number; bob?: number; squash?: number; shake?: number;
  al?: Arm; ar?: Arm; alFrom?: Arm; arFrom?: Arm; armK?: number; legs?: Legs; ph?: number; wind?: number; wet?: number; t?: number; talk?: number; sweat?: number; item?: 'lamp' | 'rabbit' | 'sack' | 'basin' | 'box' | 'hen' | 'torch'; back?: boolean; hy?: number; hx?: number; // hy: how high (m) held hands meet; hx: how much further out (px)
}
const INK = '#15111c';
const W = 800, H = 1180, FEET = 1000, OY = 156; // drawn in a 1024-tall layout, with room above for things carried and to the sides for wind
interface Body { hr: number; hy: number; t0: number; t1: number; tw: number; bw: number; skirt?: number }
const BODY: Record<Kind, Body> = {
  man: { hr: 134, hy: 292, t0: 420, t1: 690, tw: 92, bw: 100 },
  woman: { hr: 132, hy: 296, t0: 420, t1: 640, tw: 82, bw: 84, skirt: 812 },
  girl: { hr: 156, hy: 424, t0: 572, t1: 720, tw: 72, bw: 78, skirt: 836 },
  boy: { hr: 160, hy: 470, t0: 622, t1: 810, tw: 74, bw: 84 },
};
// eyes: o open, p pupil, lid upper lid, low lower lid; brows: bi inner, bo outer (+ is down), by base; mouth m with w, h
interface F { o: number; p: number; lid: number; low: number; bi: number; bo: number; by: number; m: Mouth; w: number; h: number; arc: number }
const f = (o: number, p: number, lid: number, low: number, bi: number, bo: number, by: number, m: Mouth, w = 1, h = 1, arc = 0): F => ({ o, p, lid, low, bi, bo, by, m, w, h, arc });
const FACES: Record<Face, F> = {
  sleep: f(0, 1, 1, 0, 2, 4, 0, 'small', 0.8, 1, 0), shock: f(1.32, 0.5, 0, 0, -5, 3, -4, 'O', 1, 1.25), fear: f(1.18, 0.62, 0, 0, -13, 7, -4, 'wobble', 1.1), determined: f(1, 0.95, 0.3, 0.12, 15, -5, 4, 'flat', 1),
  worry: f(1.02, 0.85, 0.05, 0, -15, 7, -6, 'frown', 0.9), calm: f(1, 1, 0.16, 0, 0, 1, -2, 'smile', 0.7, 0.5), smile: f(1, 1, 0.08, 0.08, -4, 2, -8, 'smile', 1.15), relief: f(0, 1, 1, 0, -12, 4, -10, 'smile', 1.2, 1, 1),
  shout: f(1.1, 0.7, 0.08, 0, 14, -8, -4, 'open', 1.2, 1.2), strain: f(0.62, 0.9, 0.34, 0.3, 17, -3, 8, 'grit', 1.1), dazed: f(0.8, 0.8, 0.42, 0.1, -4, 5, -2, 'small', 1), love: f(0, 1, 1, 0, -6, 2, -14, 'laugh', 1, 1, 1),
};
const mixF = (a: F, b: F, k: number): F => ({ o: lerp(a.o, b.o, k), p: lerp(a.p, b.p, k), lid: lerp(a.lid, b.lid, k), low: lerp(a.low, b.low, k), bi: lerp(a.bi, b.bi, k), bo: lerp(a.bo, b.bo, k), by: lerp(a.by, b.by, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), m: k > 0.45 ? b.m : a.m, arc: k > 0.5 ? b.arc : a.arc });

const vert = /* glsl */ `varying vec2 vUv; varying vec3 vW; void main(){ vUv = vec2(uv.x, 1.0 - uv.y); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** one set of card uniforms for the whole film (tint, fog, lamp) so a look change reaches everyone */
export const CARD = { uTint: { value: new THREE.Color(1, 1, 1) }, uFogCol: { value: new THREE.Color(0, 0, 0) }, uFogD: { value: 0 }, uLampP: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uLampC: { value: [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)] }, uFl: { value: 0 }, uRimC: { value: new THREE.Color(0, 0, 0) }, uRimX: { value: 1 } };
export function cardMats(map: { value: THREE.Texture | null }) {
  const color = new THREE.ShaderMaterial({
    uniforms: { map, ...CARD }, vertexShader: vert, side: THREE.DoubleSide,
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform vec3 uTint, uFogCol, uRimC; uniform float uFogD, uFl, uRimX; uniform vec3 uLampP[2]; uniform vec3 uLampC[2]; varying vec2 vUv; varying vec3 vW;
      void main() { vec4 c = texture2D(map, vUv); if (c.a < 0.5) discard; vec3 base = c.rgb; vec3 l = uTint;
        for (int i = 0; i < 2; i++) { float d = distance(vW, uLampP[i]); l += uLampC[i] / (1.0 + d * d * 0.9); }
        // a cool edge light on the windward side: a step in alpha a few pixels over means we're near the outline
        float e = 1.0 - texture2D(map, vUv + vec2(uRimX * 0.040, -0.010)).a; e *= smoothstep(0.10, 0.30, dot(base, vec3(0.3, 0.6, 0.1)));
        vec3 o = base * l * (1.0 + uFl) + uRimC * e * 0.8 * (0.15 + base);
        float fd = distance(cameraPosition, vW); float fg = 1.0 - exp(-uFogD * uFogD * fd * fd); gl_FragColor = vec4(mix(o, uFogCol, fg), 1.0); }`,
  });
  const normal = new THREE.ShaderMaterial({ uniforms: { map }, vertexShader: vert, side: THREE.DoubleSide, fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main() { if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1.0, 1.0); }` });
  const depth = new THREE.ShaderMaterial({ uniforms: { map }, vertexShader: vert, side: THREE.DoubleSide, fragmentShader: `#include <packing>\nuniform sampler2D map; varying vec2 vUv; void main() { if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }` });
  return { color, normal, depth };
}
/** a drawing surface at three sizes: the shot's framing picks one, so far extras cost little */
export class Card {
  readonly map: { value: THREE.Texture | null } = { value: null };
  readonly mesh: THREE.Mesh;
  private set: ({ ctx: C; tex: THREE.CanvasTexture } | null)[] = [null, null, null];
  constructor(readonly w: number, readonly h: number, geo: THREE.BufferGeometry) {
    const m = cardMats(this.map);
    this.mesh = new THREE.Mesh(geo, m.color); this.mesh.userData.normalMaterial = m.normal; this.mesh.customDepthMaterial = m.depth; this.mesh.castShadow = true;
  }
  /** px: how tall the card is on screen */
  open(px: number, max = 2) {
    const i = px > this.h * 0.98 && max > 1 ? 2 : px > this.h * 0.42 ? 1 : 0; const k = [0.5, 1, 2][i];
    let s = this.set[i];
    if (!s) { const cv = document.createElement('canvas'); cv.width = this.w * k; cv.height = this.h * k; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.flipY = false; s = this.set[i] = { ctx: cv.getContext('2d')!, tex }; }
    s.ctx.setTransform(k, 0, 0, k, 0, 0); s.ctx.clearRect(0, 0, this.w, this.h); s.ctx.lineJoin = 'round'; s.ctx.lineCap = 'round'; s.tex.needsUpdate = true; this.map.value = s.tex;
    return s.ctx;
  }
}

export class Actor {
  readonly card: Card;
  readonly mesh: THREE.Mesh;
  readonly k: number; // line weight, so a small child's outline is as heavy on screen as a grown-up's
  readonly ppm: number; // canvas px a metre
  readonly tall: number;
  private b: Body;
  constructor(readonly s: Spec) {
    const b = (this.b = BODY[s.kind]);
    this.ppm = (FEET - (b.hy - b.hr)) / s.height; this.k = this.ppm / 517; this.tall = H / this.ppm;
    const geo = new THREE.PlaneGeometry(W / this.ppm, this.tall); geo.translate(0, this.tall / 2 - (H - FEET - OY) / this.ppm, 0);
    this.card = new Card(W, H, geo); this.mesh = this.card.mesh;
  }
  /** where the head is in the world, and its radius (m): the caption check uses it */
  headAt() { return { p: new THREE.Vector3(0, (FEET - this.b.hy) / this.ppm, 0).applyMatrix4(this.mesh.matrixWorld), r: this.b.hr / this.ppm }; }
  hide() { this.mesh.visible = false; }
  /** feet at p, turned to the camera (yaw only) */
  place(p: THREE.Vector3, cam: THREE.Camera, flip = false, scale = 1) {
    this.mesh.visible = true; this.mesh.position.copy(p); this.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0); this.mesh.scale.set(flip ? -scale : scale, scale, scale);
  }

  // ---------------------------------------------------------------- drawing
  private path(c: C, pts: () => void, fill: string | CanvasGradient | null, lw = 14, stroke = INK) { c.beginPath(); pts(); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw * this.k; c.strokeStyle = stroke; c.stroke(); } }
  private cloth(c: C, pts: () => void, col: string, x0: number, y0: number, x1: number, y1: number, pattern?: Spec['pattern'], trim?: string) {
    c.save(); c.beginPath(); pts(); c.clip();
    c.fillStyle = col; c.fillRect(x0 - 40, y0 - 40, x1 - x0 + 80, y1 - y0 + 80);
    const r = rng(this.s.seed); c.fillStyle = trim ?? '#fff'; c.strokeStyle = trim ?? '#fff';
    if (pattern === 'stripe') for (let y = y0 + 34; y < y1; y += 46) c.fillRect(x0 - 40, y, x1 - x0 + 80, 15);
    if (pattern === 'dots') for (let y = y0 + 12, j = 0; y < y1; y += 34, j++) for (let x = x0 - 10 + (j % 2) * 20; x < x1 + 10; x += 40) { c.beginPath(); c.arc(x, y, 7.5, 0, 7); c.fill(); }
    if (pattern === 'check') { c.globalAlpha = 0.5; for (let y = y0; y < y1; y += 48) c.fillRect(x0 - 40, y, x1 - x0 + 80, 18); for (let x = x0; x < x1; x += 48) c.fillRect(x, y0 - 20, 18, y1 - y0 + 40); c.globalAlpha = 1; }
    if (pattern === 'floral') for (let i = 0; i < 26; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); for (let a = 0; a < 5; a++) { c.beginPath(); c.arc(x + Math.cos(a * 1.257) * 7, y + Math.sin(a * 1.257) * 7, 5, 0, 7); c.fill(); } c.save(); c.fillStyle = '#ffd86a'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); c.restore(); }
    if (pattern === 'star') { c.save(); c.translate((x0 + x1) / 2, y0 + (y1 - y0) * 0.46); c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 19 : 42; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.restore(); }
    // soft shade away from the light, a lit patch, two folds, a stitched hem
    const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,255,255,0.20)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,8,60,0.36)'); c.fillStyle = g; c.fillRect(x0 - 40, y0 - 40, x1 - x0 + 80, y1 - y0 + 80);
    c.strokeStyle = 'rgba(20,8,50,0.28)'; c.lineWidth = 6 * this.k; for (const [a, bb] of [[0.24, 0.32], [0.76, 0.66]]) { c.beginPath(); c.moveTo(x0 + (x1 - x0) * a, y1); c.quadraticCurveTo(x0 + (x1 - x0) * (a + bb) / 2, y1 - (y1 - y0) * 0.28, x0 + (x1 - x0) * bb, y1 - (y1 - y0) * 0.42); c.stroke(); }
    c.restore();
    this.path(c, pts, null);
  }
  private lock(c: C, x: number, y: number, w: number, dx: number, dy: number, sway: number) { c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.4 + dx * 0.4 + sway * 0.5, y + dy * 0.55, x + dx + sway, y + dy); c.quadraticCurveTo(x + w * 0.9 + dx * 0.45 + sway * 0.4, y + dy * 0.45, x + w, y); }

  draw(p: Pose, px: number) {
    const c = this.card.open(px), s = this.s, b = this.b, k = this.k, t = p.t ?? 0;
    const wind = p.wind ?? 0, turn = p.turn ?? 0, sq = p.squash ?? 1;
    c.save();
    c.translate(W / 2 + (p.shake ?? 0), FEET + OY + (p.bob ?? 0)); c.rotate(p.lean ?? 0); c.scale(1 / Math.sqrt(sq), sq); c.translate(0, -FEET);
    // hair and arms that sit behind everything
    c.save(); this.headX(c, p); this.hairBack(c, wind, t, turn); c.restore();
    const L = this.arm(p, -1), Rr = this.arm(p, 1); const behind = (a: Arm | undefined) => a === undefined || a === 'down' || a === 'hold' || a === 'holdUp' || a === 'point' || a === 'wade' || a === 'pointUp' || a === 'reach' || a === 'over' || a === 'up' || a === 'cheer' || a === 'panic';
    if (behind(p.al)) this.drawArm(c, -1, L, p); if (behind(p.ar)) this.drawArm(c, 1, Rr, p);
    this.legs(c, p);
    // the body
    const y0 = b.t0, y1 = b.skirt ?? b.t1, tw = b.tw, bw = b.bw, fl = wind * 26 + Math.sin(t * 9) * 8 * Math.abs(wind);
    if (b.skirt) {
      const sk = b.skirt, ww = bw + 42;
      this.cloth(c, () => { c.moveTo(-tw + 26, y0); c.lineTo(tw - 26, y0); c.quadraticCurveTo(tw + 4, y0 + 4, tw + 2, y0 + 44); c.quadraticCurveTo(bw - 4, b.t1 - 60, bw + 6, b.t1 - 10); c.quadraticCurveTo(ww - 10 + fl * 0.5, sk - 60, ww + fl, sk); c.quadraticCurveTo(fl * 0.6, sk + 26, -ww + fl, sk); c.quadraticCurveTo(-ww + 10 + fl * 0.5, sk - 60, -bw - 6, b.t1 - 10); c.quadraticCurveTo(-bw + 4, b.t1 - 60, -tw - 2, y0 + 44); c.quadraticCurveTo(-tw - 4, y0 + 4, -tw + 26, y0); c.closePath(); }, s.top, -ww, y0, ww, sk, s.pattern, s.trim);
      this.path(c, () => { c.moveTo(-bw - 2, b.t1 - 22); c.quadraticCurveTo(0, b.t1 - 6, bw + 2, b.t1 - 22); }, null, 9);
    } else {
      this.cloth(c, () => { c.moveTo(-tw + 30, y0); c.lineTo(tw - 30, y0); c.quadraticCurveTo(tw + 2, y0 + 2, tw + 2, y0 + 40); c.quadraticCurveTo(bw + 10, (y0 + y1) / 2 + 30, bw, y1 - 22); c.quadraticCurveTo(bw - 4, y1 + 4, bw - 36, y1 + 4); c.lineTo(-bw + 36, y1 + 4); c.quadraticCurveTo(-bw + 4, y1 + 4, -bw, y1 - 22); c.quadraticCurveTo(-bw - 10, (y0 + y1) / 2 + 30, -tw - 2, y0 + 40); c.quadraticCurveTo(-tw - 2, y0 + 2, -tw + 30, y0); c.closePath(); }, s.top, -bw, y0, bw, y1, s.pattern, s.trim);
      // trousers show under the shirt
      this.cloth(c, () => { c.moveTo(-bw + 2, y1 - 30); c.quadraticCurveTo(0, y1 - 16, bw - 2, y1 - 30); c.quadraticCurveTo(bw + 4, y1 + 26, bw - 8, y1 + 40); c.lineTo(8, y1 + 36); c.lineTo(0, y1 + 14); c.lineTo(-8, y1 + 36); c.lineTo(-bw + 8, y1 + 40); c.quadraticCurveTo(-bw - 4, y1 + 26, -bw + 2, y1 - 30); c.closePath(); }, s.bottom, -bw, y1 - 30, bw, y1 + 40);
    }
    // collar, buttons
    if (!p.back) this.path(c, () => { c.moveTo(-34, y0 - 2); c.quadraticCurveTo(0, y0 + 44, 34, y0 - 2); }, s.skin, 9);
    if (s.pattern === 'button' && !p.back) { c.lineWidth = 7 * k; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, y0 + 24); c.lineTo(0, y1 - 34); c.stroke(); for (let y = y0 + 60; y < y1 - 40; y += 48) this.path(c, () => c.arc(15, y, 7, 0, 7), s.trim, 4); }
    if (!behind(p.al)) this.drawArm(c, -1, L, p); if (!behind(p.ar)) this.drawArm(c, 1, Rr, p);
    // the head
    c.save(); this.headX(c, p); this.head(c, p); c.restore();
    if (p.al === 'shield') this.drawArm(c, -1, L, p); if (p.ar === 'shield') this.drawArm(c, 1, Rr, p);
    c.restore();
  }
  private headX(c: C, p: Pose) { c.translate((p.turn ?? 0) * 6, this.b.hy); c.rotate(p.tilt ?? 0); }

  private head(c: C, p: Pose) {
    const s = this.s, r = this.b.hr, k = this.k, turn = p.turn ?? 0, t = p.t ?? 0; const ry = r * 0.95;
    // ears
    for (const sd of [-1, 1]) { const ex = sd * (r - 4) - turn * 16; this.path(c, () => c.ellipse(ex, 16, 21, 27, 0, 0, 7), s.skin, 11); }
    const hp = () => { c.moveTo(-r, 4); c.bezierCurveTo(-r, -ry * 0.74, -r * 0.6, -ry, 0, -ry); c.bezierCurveTo(r * 0.6, -ry, r, -ry * 0.74, r, 4); c.bezierCurveTo(r, ry * 0.66, r * 0.58, ry, 0, ry); c.bezierCurveTo(-r * 0.58, ry, -r, ry * 0.66, -r, 4); c.closePath(); };
    this.path(c, hp, s.skin, 0);
    c.save(); c.beginPath(); hp(); c.clip();
    const g = c.createRadialGradient(-r * 0.3 + turn * 26, -r * 0.35, r * 0.25, 0, 0, r * 1.25); g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(0.78, 'rgba(110,30,70,0.08)'); g.addColorStop(1, 'rgba(70,20,80,0.34)'); c.fillStyle = g; c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
    if (s.stubble) { c.fillStyle = 'rgba(50,30,50,0.13)'; c.beginPath(); c.ellipse(turn * 34, ry * 0.72, r * 0.74, ry * 0.42, 0, 0, 7); c.fill(); }
    c.restore();
    this.path(c, hp, null, 15);
    if (p.back) { this.backHead(c, p); return; }
    this.face(c, p); this.hairFront(c, p.wind ?? 0, t, turn);
    if ((p.wet ?? 0) > 0) { c.fillStyle = 'rgba(214,236,255,0.95)'; for (let i = 0; i < 4; i++) { const u = (t * (0.5 + 0.13 * i) + i * 0.37) % 1; const x = [-0.80, -0.60, 0.62, 0.80][i] * r * 0.94 + turn * 6, y = lerp(i % 3 ? r * 0.3 : -r * 0.1, ry * 0.86, u * u); const q = 5.5 * (p.wet ?? 0) * Math.sin(Math.PI * Math.min(1, u * 1.2)); if (q <= 0.6 || Math.abs(x) > r * 0.8) continue; c.beginPath(); c.moveTo(x, y - q * 2.4); c.quadraticCurveTo(x + q * 1.5, y + q * 0.6, x, y + q); c.quadraticCurveTo(x - q * 1.5, y + q * 0.6, x, y - q * 2.4); c.fill(); } }
    if ((p.sweat ?? 0) > 0) { c.strokeStyle = INK; c.lineWidth = 8 * k; for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.14 + 0.144 * i), r0 = r + 34, r1 = r0 + 34 * (p.sweat ?? 0); c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 - 10); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 - 10); c.stroke(); } }
  }

  private backHead(c: C, p: Pose) {
    const s = this.s, r = this.b.hr, t = p.t ?? 0, w = (i: number) => (p.wind ?? 0) * 30 + noise1(t * 4 + i * 3.7, s.seed + 5) * 13 * (0.2 + Math.abs(p.wind ?? 0)); const col = s.hair === 'cap' ? hsl(s.trim) : this.hc(c, -r - 30, r); const low = s.hair === 'long' || s.hair === 'pig' ? 0.98 : 0.52;
    this.path(c, () => { c.moveTo(-r - 6, r * 0.1); c.bezierCurveTo(-r - 14, -r * 0.8, -r * 0.62, -r - 26, 0, -r - 26); c.bezierCurveTo(r * 0.62, -r - 26, r + 14, -r * 0.8, r + 6, r * 0.1); const n = 8; for (let i = 0; i <= n; i++) { const u = i / n; const x = lerp(r * 0.93, -r * 0.93, u); c.lineTo(x + (i % 2 ? w(i) * 0.6 : 0), r * low * Math.sin(Math.PI * (0.18 + 0.64 * u)) + (i % 2 ? 26 : 0)); } c.closePath(); }, col, 13);
    c.strokeStyle = 'rgba(255,255,255,0.24)'; c.lineWidth = 11 * this.k; c.beginPath(); c.arc(0, r * 0.1, r * 0.98, Math.PI * 1.22, Math.PI * 1.42); c.stroke();
    if (s.hair === 'short' || s.hair === 'mop') this.path(c, () => { for (let i = 0; i < 3; i++) { const x = -20 + i * 24; c.moveTo(x, -r - 18); c.quadraticCurveTo(x + 4 + w(i) * 0.8, -r - 44, x + 18 + w(i) * 1.7, -r - 52); c.quadraticCurveTo(x + 20 + w(i) * 0.4, -r - 26, x + 24, -r - 16); } }, col, 11);
    if (s.hair === 'pig') for (const sd of [-1, 1]) this.path(c, () => { const x = sd * (r + 6), y = -r * 0.44; c.moveTo(x, y); c.lineTo(x - 22, y - 24); c.lineTo(x - 20, y + 22); c.closePath(); c.moveTo(x, y); c.lineTo(x + 24, y - 20); c.lineTo(x + 20, y + 26); c.closePath(); }, s.bow ?? '#e8413c', 9);
  }

  private face(c: C, p: Pose) {
    const s = this.s, r = this.b.hr, k = this.k; const q = r / 134; const turn = p.turn ?? 0; const cx = turn * 42 * q; const kid = s.kind === 'girl' || s.kind === 'boy';
    const e = p.faceFrom ? mixF(FACES[p.faceFrom], FACES[p.face], clamp01(p.faceK ?? 1)) : FACES[p.face];
    const [lx, ly] = p.look ?? [0, 0]; const sx = (kid ? 52 : 45) * q, ey = (kid ? 22 : 8) * q, rx = (kid ? 27 : 22) * q, ryE = (kid ? 32 : 26) * q * Math.max(0.05, e.o);
    if (s.blush || kid) for (const sd of [-1, 1]) { c.save(); c.translate(cx + sd * 84 * q * (1 - Math.abs(turn) * 0.12), 58 * q); c.scale(1, 0.58); const g = c.createRadialGradient(0, 0, 2, 0, 0, 27 * q); g.addColorStop(0, 'rgba(238,96,96,0.62)'); g.addColorStop(1, 'rgba(238,96,96,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 27 * q, 0, 7); c.fill(); c.restore(); }
    const closed = p.blink || e.o < 0.2;
    for (const sd of [-1, 1]) {
      const x = cx + sd * sx * (1 - Math.max(0, sd * turn) * 0.16), y = ey;
      if (closed) { c.lineWidth = 9 * k; c.strokeStyle = INK; c.beginPath(); if (e.arc) c.arc(x, y + 12 * q, 19 * q, Math.PI * 1.12, Math.PI * 1.88); else c.arc(x, y - 6 * q, 19 * q, Math.PI * 0.14, Math.PI * 0.86); c.stroke(); if (!e.arc) { c.lineWidth = 6 * k; c.beginPath(); c.moveTo(x + sd * 19 * q, y + 2 * q); c.lineTo(x + sd * 27 * q, y - 2 * q); c.stroke(); } }
      else {
        const eye = () => c.ellipse(x, y, rx, ryE, 0, 0, 7);
        c.save(); this.path(c, eye, '#ffffff', 0); c.beginPath(); eye(); c.clip();
        const pr = 13.5 * q * e.p * (kid ? 1.25 : 1); const px = x + lx * (rx - pr * 0.7), py = y + ly * (ryE - pr * 0.8);
        c.fillStyle = INK; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(px - pr * 0.34, py - pr * 0.38, pr * 0.34, 0, 7); c.fill();
        if (e.lid > 0.02) { c.fillStyle = hsl(s.skin, -0.06); c.save(); c.translate(x, y - ryE + ryE * 2 * e.lid); c.rotate(sd * (e.bi - e.bo) * -0.011); c.fillRect(-rx * 1.6, -ryE * 3, rx * 3.2, ryE * 3); c.fillStyle = INK; c.fillRect(-rx * 1.6, -5 * k, rx * 3.2, 7 * k); c.restore(); }
        if (e.low > 0.02) { c.fillStyle = hsl(s.skin, -0.03); c.fillRect(x - rx * 1.4, y + ryE - ryE * 2 * e.low, rx * 2.8, ryE * 2); }
        c.restore(); this.path(c, eye, null, 8.5);
        if (s.kind === 'woman' || s.kind === 'girl') { c.lineWidth = 7 * k; c.strokeStyle = INK; for (const a of [-0.5, -0.85]) { c.beginPath(); c.moveTo(x + sd * Math.cos(a) * rx, y + Math.sin(a) * ryE); c.lineTo(x + sd * Math.cos(a) * (rx + 13 * q), y + Math.sin(a) * (ryE + 11 * q)); c.stroke(); } }
      }
      // brow
      c.lineWidth = (s.kind === 'man' ? 15 : 10) * k; c.strokeStyle = s.hair === 'grey' ? '#8d8894' : INK; c.beginPath(); const yb = ey - 40 * q - (e.o > 1 ? (e.o - 1) * 24 * q : 0) + e.by * q; c.moveTo(x - sd * 20 * q, yb + e.bi * q); c.quadraticCurveTo(x, yb - 5 * q + (e.bi + e.bo) * 0.35 * q, x + sd * 22 * q, yb + e.bo * q); c.stroke();
    }
    if (s.glasses) { c.lineWidth = 7 * k; c.strokeStyle = INK; for (const sd of [-1, 1]) { c.beginPath(); c.arc(cx + sd * sx, ey, 37 * q, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(cx - sx + 37 * q, ey); c.lineTo(cx + sx - 37 * q, ey); c.stroke(); }
    // nose
    c.lineWidth = 7 * k; c.strokeStyle = 'rgba(60,20,40,0.72)'; c.beginPath(); c.arc(cx + turn * 12, (kid ? 48 : 40) * q, 8 * q, Math.PI * 0.05, Math.PI * 0.95); c.stroke();
    // mouth
    const m: Mouth = p.talk ? (['small', 'open', 'O', 'grit'] as Mouth[])[(p.talk - 1) % 4] : e.m; const mx = cx + turn * 6, my = (kid ? 88 : 80) * q, w = 24 * q * e.w, h = 15 * q * e.h; c.strokeStyle = INK; c.lineWidth = 8.5 * k;
    const dark = '#5a1a2c';
    if (m === 'flat') { c.beginPath(); c.moveTo(mx - w, my + 2); c.lineTo(mx + w, my - 1); c.stroke(); } else if (m === 'small') { c.beginPath(); c.moveTo(mx - w * 0.5, my); c.quadraticCurveTo(mx, my + 5, mx + w * 0.5, my); c.stroke(); }
    else if (m === 'smile') { c.beginPath(); c.moveTo(mx - w * 1.1, my - 4); c.quadraticCurveTo(mx, my + 20 * q * e.h, mx + w * 1.1, my - 4); c.stroke(); } else if (m === 'frown') { c.beginPath(); c.moveTo(mx - w, my + 9); c.quadraticCurveTo(mx, my - 11, mx + w, my + 9); c.stroke(); }
    else if (m === 'wobble') { c.beginPath(); c.moveTo(mx - w * 1.1, my + 4); c.bezierCurveTo(mx - w * 0.5, my - 14, mx - w * 0.1, my + 16, mx + w * 0.3, my); c.quadraticCurveTo(mx + w * 0.7, my - 8, mx + w * 1.1, my + 5); c.stroke(); }
    else if (m === 'O') { this.path(c, () => c.ellipse(mx, my + 4, w * 0.62, h * 1.25, 0, 0, 7), dark, 8.5); }
    else if (m === 'grit') { const g = () => c.roundRect(mx - w * 1.15, my - h * 0.75, w * 2.3, h * 1.6, 9 * q); this.path(c, g, '#fff', 8.5); c.lineWidth = 4.5 * k; c.beginPath(); c.moveTo(mx - w * 1.1, my + 1); c.lineTo(mx + w * 1.1, my + 1); for (const i of [-0.6, -0.2, 0.2, 0.6]) { c.moveTo(mx + i * w * 1.1, my - h * 0.7); c.lineTo(mx + i * w * 1.1, my + h * 0.8); } c.stroke(); }
    else { const big = m === 'laugh' ? 1.35 : 1; const g = () => { c.moveTo(mx - w * 1.15 * big, my - h * 0.7); c.quadraticCurveTo(mx, my - h * (m === 'laugh' ? 0.35 : 1.3), mx + w * 1.15 * big, my - h * 0.7); c.quadraticCurveTo(mx + w * big, my + h * 1.7 * big, mx, my + h * 1.8 * big); c.quadraticCurveTo(mx - w * big, my + h * 1.7 * big, mx - w * 1.15 * big, my - h * 0.7); c.closePath(); }; c.save(); this.path(c, g, dark, 0); c.beginPath(); g(); c.clip(); c.fillStyle = '#ee7a80'; c.beginPath(); c.ellipse(mx, my + h * 1.7 * big, w * 0.8, h * 0.9, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(mx - w * 1.4, my - h * 1.2, w * 2.8, h * 0.85); c.restore(); this.path(c, g, null, 8.5); }
  }

  // ---------------------------------------------------------------- hair, blown by the wind
  private hc(c: C, y0: number, y1: number) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, hsl(this.s.hairCol, 0.13, 0.04)); g.addColorStop(0.5, hsl(this.s.hairCol)); g.addColorStop(1, hsl(this.s.hairCol, -0.05)); return g; }
  private hairBack(c: C, wind: number, t: number, turn: number) {
    const s = this.s, r = this.b.hr; const sw = (i: number) => noise1(t * 3.1 + i * 7.3, s.seed) * 26 * (0.25 + Math.abs(wind)); const dx = wind * 190, up = Math.abs(wind) * 90;
    if (s.hair === 'long' || s.hair === 'scarf') { const n = 6; this.path(c, () => { c.moveTo(-r - 8, -r * 0.35); for (let i = 0; i < n; i++) { const u = i / (n - 1); const tx = lerp(-r - 26, r + 26, u) + dx * (0.8 + 0.3 * u) + sw(i), ty = r + 132 - up * (0.7 + 0.5 * u) + (i % 2) * 24; const bx = lerp(-r, r, u + 0.5 / n) + dx * 0.5, by = r + 62 - up * 0.6; c.quadraticCurveTo(tx - 20, ty - 60, tx, ty); c.quadraticCurveTo(tx + 6, ty - 40, bx, by); } c.lineTo(r + 8, -r * 0.35); c.closePath(); }, this.hc(c, -r, r + 140), 14); }
    if (s.hair === 'pig') for (const sd of [-1, 1]) { const x = sd * (r - 4), y = -r * 0.42; this.path(c, () => { c.moveTo(x - 16, y - 14); c.bezierCurveTo(x + sd * 66 + dx * 0.35, y - 40, x + sd * 76 + dx * 0.72 + sw(sd), y + 76 - up * 0.8, x + sd * 40 + dx * 0.9 + sw(sd + 3), y + 158 - up * 1.15); c.bezierCurveTo(x + sd * 14 + dx * 0.55, y + 108 - up * 0.7, x + sd * 2 + dx * 0.2, y + 66 - up * 0.3, x + 12, y + 30); c.closePath(); }, this.hc(c, y - 40, y + 160), 13); }
    if (s.hair === 'bun') this.path(c, () => c.arc(-turn * 30, -r - 24, 50, 0, 7), this.hc(c, -r - 80, -r + 20), 13);
  }
  private hairFront(c: C, wind: number, t: number, turn: number) {
    const s = this.s, r = this.b.hr, k = this.k; const w = (i: number) => wind * 30 + noise1(t * 4 + i * 3.7, s.seed + 5) * 13 * (0.2 + Math.abs(wind)); const tx = turn * 18; const col = this.hc(c, -r - 30, -r * 0.1);
    const spikes = (n: number, base: number, len: number, side: number, crown: number) => { // a cap of hair whose fringe ends in tufts
      c.moveTo(-r - side, r * 0.02); c.bezierCurveTo(-r - 12, -r * 0.72, -r * 0.66, -r - crown, tx * 0.4 + wind * 14, -r - crown); c.bezierCurveTo(r * 0.66, -r - crown, r + 12, -r * 0.72, r + side, r * 0.02);
      for (let i = 0; i <= n; i++) { const u = i / n; const x = lerp(r - 2, -r + 2, u); const y = -base * r - Math.sin(u * Math.PI) * r * 0.16; const tip = i % 2 === 0; const L = tip ? len * (0.75 + 0.25 * Math.sin(i * 2.7)) : -len * 0.28; c.lineTo(x + tx + (tip ? w(i) : w(i) * 0.3), y + (i === 0 || i === n ? r * base : L)); } c.closePath(); };
    const shine = () => { c.strokeStyle = 'rgba(255,255,255,0.26)'; c.lineWidth = 11 * k; c.beginPath(); c.arc(tx * 0.3, r * 0.1, r * 0.98, Math.PI * 1.22, Math.PI * 1.42); c.stroke(); };
    if (s.hair === 'short') { this.path(c, () => { spikes(8, 0.44, 42, 2, 26); }, col, 13); shine(); this.path(c, () => { for (let i = 0; i < 3; i++) { const x = -20 + i * 24; c.moveTo(x, -r - 18); c.quadraticCurveTo(x + 4 + w(i) * 0.8, -r - 44, x + 18 + w(i) * 1.7, -r - 52); c.quadraticCurveTo(x + 20 + w(i) * 0.4, -r - 26, x + 24, -r - 16); } }, col, 11); }
    if (s.hair === 'mop') { this.path(c, () => { spikes(9, 0.28, 52, 10, 30); }, col, 13); shine(); this.path(c, () => { const x = 8; c.moveTo(x - 12, -r - 22); c.quadraticCurveTo(x - 4 + w(1), -r - 66, x + 26 + w(2) * 1.6, -r - 62); c.quadraticCurveTo(x + 14 + w(1) * 0.4, -r - 38, x + 16, -r - 20); }, col, 11); }
    if (s.hair === 'long') { this.path(c, () => { c.moveTo(-r - 8, r * 0.34); c.bezierCurveTo(-r - 24, -r * 0.7, -r * 0.7, -r - 28, 0, -r - 28); c.bezierCurveTo(r * 0.7, -r - 28, r + 24, -r * 0.7, r + 8, r * 0.34); c.quadraticCurveTo(r - 6 + w(1) * 0.3, -r * 0.1, r * 0.66 + tx + w(2) * 0.5, -r * 0.36); c.quadraticCurveTo(r * 0.3 + tx, -r * 0.52, tx - r * 0.12 + w(3) * 0.4, -r * 0.62); c.quadraticCurveTo(-r * 0.52 + tx, -r * 0.44, -r * 0.7 + tx + w(4) * 0.5, -r * 0.2); c.quadraticCurveTo(-r + 8, 0, -r - 8, r * 0.34); c.closePath(); }, col, 13); shine(); }
    if (s.hair === 'pig') { this.path(c, () => { c.moveTo(-r - 4, -r * 0.06); c.bezierCurveTo(-r - 10, -r * 0.8, -r * 0.62, -r - 24, 0, -r - 24); c.bezierCurveTo(r * 0.62, -r - 24, r + 10, -r * 0.8, r + 4, -r * 0.06); c.quadraticCurveTo(r * 0.8 + tx, -r * 0.4, r * 0.42 + tx + w(1) * 0.5, -r * 0.28); c.quadraticCurveTo(r * 0.2 + tx, -r * 0.42, tx + w(2) * 0.5, -r * 0.26); c.quadraticCurveTo(-r * 0.2 + tx, -r * 0.42, -r * 0.42 + tx + w(3) * 0.5, -r * 0.28); c.quadraticCurveTo(-r * 0.8 + tx, -r * 0.4, -r - 4, -r * 0.06); c.closePath(); }, col, 13); shine(); for (const sd of [-1, 1]) this.path(c, () => { const x = sd * (r + 6), y = -r * 0.44; c.moveTo(x, y); c.lineTo(x - 22, y - 24); c.lineTo(x - 20, y + 22); c.closePath(); c.moveTo(x, y); c.lineTo(x + 24, y - 20); c.lineTo(x + 20, y + 26); c.closePath(); }, s.bow ?? '#e8413c', 9); }
    if (s.hair === 'bun' || s.hair === 'grey') { this.path(c, () => { c.moveTo(-r - 4, 2); c.bezierCurveTo(-r - 12, -r * 0.8, -r * 0.62, -r - 22, 0, -r - 22); c.bezierCurveTo(r * 0.62, -r - 22, r + 12, -r * 0.8, r + 4, 2); c.quadraticCurveTo(r * 0.8, -r * 0.52, tx, -r * 0.56); c.quadraticCurveTo(-r * 0.8, -r * 0.52, -r - 4, 2); c.closePath(); }, col, 13); shine(); }
    if (s.hair === 'curly') { this.path(c, () => { for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.02 + 0.12 * i); const x = Math.cos(a) * r * 0.96 + w(i) * 0.2, y = Math.sin(a) * r * 0.96; c.moveTo(x + 36, y); c.arc(x, y, 36, 0, 7); } }, col, 12); c.fillStyle = hsl(s.hairCol); c.beginPath(); c.ellipse(tx * 0.5, -r * 0.76, r * 0.82, r * 0.3, 0, 0, 7); c.fill(); }
    if (s.hair === 'cap' || s.hair === 'scarf') { const cc = s.trim; const g = c.createLinearGradient(0, -r - 30, 0, -r * 0.2); g.addColorStop(0, hsl(cc, 0.1)); g.addColorStop(1, hsl(cc, -0.07)); this.path(c, () => { c.moveTo(-r - 5, -r * 0.24); c.bezierCurveTo(-r - 8, -r * 0.86, -r * 0.6, -r - 26, 0, -r - 26); c.bezierCurveTo(r * 0.6, -r - 26, r + 8, -r * 0.86, r + 5, -r * 0.24); c.quadraticCurveTo(0, -r * 0.56, -r - 5, -r * 0.24); c.closePath(); }, g, 13); if (s.hair === 'cap') { const sd = turn >= 0 ? 1 : -1; this.path(c, () => { c.moveTo(sd * 6, -r * 0.44); c.quadraticCurveTo(sd * (r + 10), -r * 0.62, sd * (r + 62), -r * 0.3); c.quadraticCurveTo(sd * (r * 0.8), -r * 0.2, sd * 6, -r * 0.34); c.closePath(); }, hsl(cc, -0.1), 12); } }
  }

  // ---------------------------------------------------------------- limbs
  private hand(name: Arm, sd: number, p: Pose): [number, number, number, number] {
    const b = this.b, ph = p.ph ?? 0, t = p.t ?? 0, sh = b.t0 + (b.t1 - b.t0) * 0.17, mid = (b.t0 + b.t1) / 2, x = b.tw, bot = b.t1, ppm = this.ppm; const holdY = FEET - (p.hy ?? 0.54) * ppm;
    switch (name) {
      case 'hold': return [sd * (x + 66 + (p.hx ?? ((p.hy ?? 0) > 0.7 ? 30 : 0))), Math.min(FEET - 40, holdY), sd * (x + 50), lerp(sh, holdY, 0.55)];
      case 'holdUp': return [sd * (x + 80), holdY, sd * (x + 74), Math.max(sh + 20, holdY + 34)];
      case 'up': return [sd * (x + 66), b.hy - b.hr * 0.72, sd * (x + 92), b.t0 - 26];
      case 'cheer': { const a = Math.sin(t * 11 + sd) * 16; return [sd * (x + 72 + a * 0.4), b.hy - b.hr * 0.9 + a, sd * (x + 100), b.t0 - 20]; }
      case 'shield': return [sd * b.hr * 0.16, b.hy - b.hr * 0.80, sd * (b.hr * 1.9), b.hy + b.hr * 0.20];
      case 'point': return [sd * (x + 138), sh - 58, sd * (x + 60), sh - 14];
      case 'pointUp': return [sd * (x + 118), b.hy - 60, sd * (x + 62), sh - 22];
      case 'scoop': return [sd * (x + 48), mid + 40, sd * (x + 76), mid - 10];
      case 'lamp': return [sd * (x + 58), sh + 26, sd * (x + 52), mid + 34];
      case 'reach': return [sd * (x + 130), mid - 6, sd * (x + 60), sh + 10];
      case 'over': return [sd * (b.hr * 0.72), b.hy - b.hr - 34, sd * (x + 104), b.hy + 40];
      case 'hips': return [sd * (x + 4), bot - 58, sd * (x + 74), mid + 10];
      case 'panic': { const a = Math.sin(t * 17 + sd * 1.6) * 42; return [sd * (x + 92), b.hy - 26 + a, sd * (x + 92), b.t0 + 30]; }
      case 'hug': return [sd * -26, mid + 22 + sd * 14, sd * (x + 46), mid + 44];
      case 'clutch': return [sd * 22, mid - 18, sd * (x + 56), mid + 34];
      case 'fist': return [sd * (x + 26), b.t0 + 6, sd * (x + 70), mid];
      case 'wade': { const a = Math.sin(ph * Math.PI * 2 + (sd > 0 ? 0 : Math.PI)); return [sd * (x + 88), mid + 10 + a * 22, sd * (x + 70), mid - 20]; }
      case 'shake': { const a = Math.sin(t * 26) * 16; return [sd * (x + 116) + a, mid + 6, sd * (x + 60), sh + 14]; }
      default: { const a = p.legs === 'run' || p.legs === 'walk' ? Math.sin(ph * Math.PI * 2 + (sd > 0 ? Math.PI : 0)) : 0; const big = p.legs === 'run' ? 1 : 0.5; return [sd * (x + 26) + a * 74 * big, bot - 20 - Math.abs(a) * 54 * big, sd * (x + 40) - a * 20 * big, mid + 30]; }
    }
  }
  private arm(p: Pose, sd: number): [number, number, number, number] {
    const to = (sd < 0 ? p.al : p.ar) ?? 'down', from = sd < 0 ? p.alFrom : p.arFrom; const a = this.hand(to, sd, p); if (!from) return a; const k0 = clamp01(p.armK ?? 1); if (k0 >= 1) return a; const e = k0 * k0 * (3 - 2 * k0); const b = this.hand(from, sd, p); return [0, 1, 2, 3].map((i) => lerp(b[i], a[i], e)) as [number, number, number, number];
  }
  private drawArm(c: C, sd: number, [hx, hy, ex, ey]: [number, number, number, number], p: Pose) {
    const name = sd < 0 ? p.al : p.ar; if (name === 'none') return; const b = this.b, k = this.k, sx = sd * (b.tw - 10), sy = b.t0 + (b.t1 - b.t0) * 0.17;
    // a short sleeve, then an ink arm and hand
    c.strokeStyle = INK; c.lineWidth = 17 * k; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(ex, ey, hx, hy); c.stroke();
    const q = 0.3, mx = (1 - q) * (1 - q) * sx + 2 * q * (1 - q) * ex + q * q * hx, my = (1 - q) * (1 - q) * sy + 2 * q * (1 - q) * ey + q * q * hy;
    c.lineWidth = 45 * k; c.beginPath(); c.moveTo(sx - sd * 6, sy); c.lineTo(mx, my); c.stroke(); c.lineWidth = 23 * k; c.strokeStyle = hsl(this.s.top, -0.03); c.beginPath(); c.moveTo(sx - sd * 6, sy); c.lineTo(mx, my); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(hx, hy, 17.5 * k, 0, 7); c.fill();
    if (p.item && ((sd > 0 && p.item !== 'rabbit') || (sd < 0 && p.item === 'rabbit'))) this.item(c, p.item, hx, hy, p);
  }
  private item(c: C, it: NonNullable<Pose['item']>, x: number, y: number, p: Pose) {
    const t = p.t ?? 0;
    if (it === 'lamp') { const a = Math.sin(t * 3.3) * 0.12 + (p.wind ?? 0) * 0.3; c.save(); c.translate(x, y); c.rotate(a); this.path(c, () => { c.moveTo(0, 0); c.lineTo(0, 16); }, null, 7); this.path(c, () => c.roundRect(-27, 26, 54, 64, 12), '#ffd66e', 9); const g = c.createRadialGradient(0, 58, 2, 0, 58, 26); g.addColorStop(0, '#fffbe6'); g.addColorStop(1, 'rgba(255,214,110,0)'); c.fillStyle = g; c.fillRect(-24, 30, 48, 56); this.path(c, () => c.roundRect(-33, 14, 66, 16, 6), '#c9402f', 8); this.path(c, () => c.roundRect(-33, 86, 66, 16, 6), '#c9402f', 8); c.restore(); }
    if (it === 'torch') { this.path(c, () => c.roundRect(x - 12, y - 15, 62, 28, 8), '#e0453a', 8); this.path(c, () => { c.moveTo(x + 48, y - 21); c.lineTo(x + 70, y - 27); c.lineTo(x + 70, y + 25); c.lineTo(x + 48, y + 18); c.closePath(); }, '#ffe9a0', 8); }
    if (it === 'rabbit') { c.save(); c.translate(x, y + 26); c.rotate(-0.2 + Math.sin(t * 5) * 0.1); for (const s of [-1, 1]) this.path(c, () => c.ellipse(s * 12, -46, 9, 28, s * 0.2, 0, 7), '#f3ead8', 7); this.path(c, () => c.ellipse(0, 34, 23, 30, 0, 0, 7), '#f3ead8', 7); this.path(c, () => c.arc(0, 0, 25, 0, 7), '#f3ead8', 7); c.fillStyle = INK; c.beginPath(); c.arc(-8, -2, 3.6, 0, 7); c.arc(8, -2, 3.6, 0, 7); c.fill(); c.fillStyle = '#ec7a86'; c.beginPath(); c.arc(0, 7, 4, 0, 7); c.fill(); c.restore(); }
    const b = this.b, top = b.hy - b.hr - 44;
    if (it === 'sack') this.path(c, () => { c.moveTo(-120, top); c.quadraticCurveTo(-140, top - 84, -60, top - 92); c.lineTo(60, top - 92); c.quadraticCurveTo(140, top - 84, 120, top); c.quadraticCurveTo(0, top + 26, -120, top); c.closePath(); }, '#d9bd8a', 13);
    if (it === 'box') { this.path(c, () => c.roundRect(-110, top - 112, 220, 124, 8), '#b98452', 13); c.strokeStyle = 'rgba(40,20,20,0.5)'; c.lineWidth = 6; c.beginPath(); c.moveTo(-104, top - 50); c.lineTo(104, top - 50); c.stroke(); }
    if (it === 'basin') { this.path(c, () => { c.moveTo(-150, top - 60); c.lineTo(150, top - 60); c.quadraticCurveTo(130, top + 16, 90, top + 16); c.lineTo(-90, top + 16); c.quadraticCurveTo(-130, top + 16, -150, top - 60); c.closePath(); }, '#2f8fd6', 13); for (let i = 0; i < 4; i++) this.path(c, () => c.ellipse(-84 + i * 56, top - 74, 36, 26, 0, 0, 7), ['#f0b13c', '#e06a5c', '#8fc46a', '#d9cbe6'][i], 11); }
    if (it === 'hen') { const fl = Math.sin(t * 24) * 0.5; c.save(); c.translate(0, top - 26); this.path(c, () => c.ellipse(0, 0, 72, 48, 0, 0, 7), '#f4efe4', 12); c.save(); c.rotate(-0.3 + fl); this.path(c, () => c.ellipse(34, -30, 52, 22, -0.6, 0, 7), '#e2d8c6', 10); c.restore(); this.path(c, () => c.arc(-62, -42, 27, 0, 7), '#f4efe4', 11); this.path(c, () => { c.moveTo(-86, -42); c.lineTo(-110, -34); c.lineTo(-84, -28); }, '#f2a52f', 7); this.path(c, () => { c.arc(-66, -72, 9, 0, 7); c.arc(-52, -74, 9, 0, 7); }, '#e03d3a', 6); c.fillStyle = INK; c.beginPath(); c.arc(-68, -44, 5, 0, 7); c.fill(); c.restore(); }
  }
  private legs(c: C, p: Pose) {
    const b = this.b, k = this.k, mode = p.legs ?? 'stand', ph = p.ph ?? 0; if (mode === 'none') return; const top = b.skirt ? b.skirt - 18 : b.t1 + 24, x0 = b.skirt ? 34 : b.bw * 0.46;
    for (const sd of [-1, 1]) {
      let fx = sd * (x0 + 8), fy = FEET - 13, kx = sd * (x0 + 5), ky = (top + FEET) / 2, toe = sd * 14, rot = sd * 0.07;
      if (mode === 'walk' || mode === 'run') { const a = Math.sin((ph + (sd > 0 ? 0.5 : 0)) * Math.PI * 2), u = Math.max(0, -Math.cos((ph + (sd > 0 ? 0.5 : 0)) * Math.PI * 2)); const g = mode === 'run' ? 1.7 : 1; fx = sd * x0 * 0.7 + a * 50 * g; fy -= u * 34 * g; kx = sd * x0 * 0.6 + a * 30 * g + 12 * g; ky -= u * 16; toe = 16; rot = -a * 0.25; }
      if (mode === 'dangle') { const a = Math.sin(ph * 6.28 + sd) * 14; fx = sd * (x0 - 4) + a; fy = Math.min(FEET - 40, top + 150); kx = sd * x0 + a * 0.4; ky = top + 70; }
      if (mode === 'kneel') { fx = sd * (x0 + 46); fy = FEET - 12; kx = sd * (x0 + 74); ky = FEET - 60; }
      c.strokeStyle = INK; c.lineWidth = 17 * k; c.beginPath(); c.moveTo(sd * x0, top); c.quadraticCurveTo(kx, ky, fx, fy); c.stroke();
      c.fillStyle = INK; c.beginPath(); c.ellipse(fx + toe, fy + 3, 33 * k, 14.5 * k, rot, 0, 7); c.fill(); c.fillStyle = hsl(this.s.trim, 0.02); c.beginPath(); c.ellipse(fx + toe, fy, 20 * k, 6 * k, rot, 0, 7); c.fill();
    }
  }
}

/** the family dog: sits, stands, shakes, sleeps */
export class Dog {
  readonly card: Card; readonly mesh: THREE.Mesh;
  constructor(readonly size = 0.62) { const g = new THREE.PlaneGeometry(size, size); g.translate(0, size * 0.46, 0); this.card = new Card(512, 512, g); this.mesh = this.card.mesh; }
  hide() { this.mesh.visible = false; }
  place(p: THREE.Vector3, cam: THREE.Camera, flip = false) { this.mesh.visible = true; this.mesh.position.copy(p); this.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0); this.mesh.scale.x = flip ? -1 : 1; }
  draw(o: { t: number; mood: 'sleep' | 'scared' | 'happy' | 'alert'; wind?: number }, px: number) {
    const c = this.card.open(px); const fur = '#c98a4b', pale = '#f6e6cc', dk = '#7a4a2c', lw = 15, t = o.t; const P = (f: () => void, col: string | null, w = lw) => { c.beginPath(); f(); if (col) { c.fillStyle = col; c.fill(); } if (w) { c.lineWidth = w; c.strokeStyle = INK; c.stroke(); } };
    c.save(); c.translate(256 + (o.mood === 'scared' ? Math.sin(t * 50) * 4 : 0), 490); const wag = o.mood === 'happy' ? Math.sin(t * 22) * 0.5 : o.mood === 'scared' ? 0.9 : 0.1;
    if (o.mood === 'sleep') { const br = Math.sin(t * 2.2) * 4; P(() => { c.moveTo(150, -30); c.quadraticCurveTo(210, -30, 196, -84); }, null, 26); P(() => c.ellipse(20, -72 - br * 0.4, 168, 78 + br, 0, 0, 7), fur); P(() => c.ellipse(-104, -62, 84, 66, 0, 0, 7), fur); P(() => c.ellipse(-140, -42, 48, 34, 0, 0, 7), pale, 11); P(() => c.ellipse(-52, -86, 30, 54, -0.5, 0, 7), dk, 12); P(() => c.ellipse(-172, -52, 15, 12, 0, 0, 7), INK, 0); P(() => c.arc(-112, -82, 14, Math.PI * 0.1, Math.PI * 0.9), null, 9); c.restore(); return; }
    c.save(); c.translate(92, -70); c.rotate(wag); P(() => { c.moveTo(0, 0); c.quadraticCurveTo(70, -20, 66, -92); c.quadraticCurveTo(30, -70, -10, -34); c.closePath(); }, fur, 13); c.restore();
    P(() => { c.moveTo(-70, -10); c.quadraticCurveTo(-92, -190, 0, -200); c.quadraticCurveTo(108, -190, 110, -10); c.closePath(); }, fur); P(() => { c.moveTo(-40, -30); c.quadraticCurveTo(-52, -160, -4, -170); c.quadraticCurveTo(34, -150, 28, -30); c.closePath(); }, pale, 0);
    for (const x of [-46, 12]) P(() => c.roundRect(x - 20, -84, 42, 84, 18), fur, 12); P(() => c.ellipse(86, -20, 46, 24, 0, 0, 7), fur, 12);
    c.translate(-14, -262); c.rotate(Math.sin(t * 2.7) * 0.05); const ear = o.mood === 'scared' ? 0.75 : 0.25 + Math.sin(t * 9) * 0.08 * (o.wind ?? 0) + (o.wind ?? 0) * 0.5;
    P(() => c.ellipse(0, 0, 112, 98, 0, 0, 7), fur); for (const s of [-1, 1]) { c.save(); c.translate(s * 88, -52); c.rotate(s * ear); P(() => c.ellipse(s * 14, 46, 34, 62, 0, 0, 7), dk, 13); c.restore(); } P(() => c.ellipse(-6, 40, 62, 46, 0, 0, 7), pale, 11); P(() => c.ellipse(-6, 14, 21, 15, 0, 0, 7), INK, 0); P(() => c.ellipse(46, -30, 36, 34, 0.3, 0, 7), dk, 0);
    if (o.mood === 'happy') { for (const s of [-1, 1]) P(() => c.arc(s * 42 - 2, -18, 17, Math.PI * 1.1, Math.PI * 1.9), null, 10); P(() => { c.moveTo(-36, 40); c.quadraticCurveTo(-6, 92, 24, 40); c.closePath(); }, '#5a1a2c', 9); P(() => c.ellipse(-4, 72, 15, 22, 0, 0, 7), '#ee7a80', 7); }
    else { for (const s of [-1, 1]) { P(() => c.ellipse(s * 42 - 2, -20, 23, o.mood === 'scared' ? 28 : 22, 0, 0, 7), '#fff', 9); P(() => c.arc(s * 42 - 6, -18, o.mood === 'scared' ? 8 : 12, 0, 7), INK, 0); } P(() => { c.moveTo(-30, 54); c.quadraticCurveTo(-6, o.mood === 'scared' ? 42 : 60, 18, 54); }, null, 9); }
    c.restore();
  }
}

/** who's who */
export const CAST: Record<string, Spec> = {
  father: { kind: 'man', skin: '#eab88c', hair: 'short', hairCol: '#2a2230', top: '#f0a92c', trim: '#c4521f', bottom: '#3d4f86', pattern: 'plain', height: 1.66, seed: 3, stubble: true },
  mother: { kind: 'woman', skin: '#f0c199', hair: 'long', hairCol: '#33232f', top: '#1f9c94', trim: '#ffe7b8', bottom: '#1f9c94', pattern: 'floral', height: 1.54, seed: 8, blush: true },
  girl: { kind: 'girl', skin: '#f2c49d', hair: 'pig', hairCol: '#33232f', top: '#f2689a', trim: '#fff2c9', bottom: '#f2689a', pattern: 'dots', height: 1.12, seed: 12, bow: '#ffd23c' },
  boy: { kind: 'boy', skin: '#eebd94', hair: 'mop', hairCol: '#3b2a2c', top: '#5cb84a', trim: '#fff3b0', bottom: '#3b7f3a', pattern: 'star', height: 0.94, seed: 17 },
  n1: { kind: 'man', skin: '#dfa878', hair: 'cap', hairCol: '#2a2230', top: '#e9e4da', trim: '#d43f3a', bottom: '#6a5a4a', pattern: 'stripe', height: 1.62, seed: 21 },
  n2: { kind: 'woman', skin: '#ebbb92', hair: 'bun', hairCol: '#3a2a34', top: '#a565c4', trim: '#ffe08a', bottom: '#a565c4', pattern: 'dots', height: 1.5, seed: 25 },
  n3: { kind: 'man', skin: '#e2ac7e', hair: 'curly', hairCol: '#2a2028', top: '#3f86d8', trim: '#ffffff', bottom: '#54463c', pattern: 'check', height: 1.68, seed: 29, stubble: true },
  n4: { kind: 'woman', skin: '#e8b78c', hair: 'grey', hairCol: '#b9b4c0', top: '#d8705a', trim: '#ffe6c0', bottom: '#d8705a', pattern: 'floral', height: 1.44, seed: 33, glasses: true },
  n5: { kind: 'man', skin: '#e6b184', hair: 'grey', hairCol: '#c9c5cf', top: '#7fa05a', trim: '#f5efd8', bottom: '#4a4660', pattern: 'button', height: 1.56, seed: 37, glasses: true },
  n6: { kind: 'girl', skin: '#e9b88e', hair: 'scarf', hairCol: '#2f2430', top: '#ffcf4a', trim: '#e4574a', bottom: '#ffcf4a', pattern: 'plain', height: 1.16, seed: 41 },
};
