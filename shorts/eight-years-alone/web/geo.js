// Geometry builder: merge primitives with per-vertex colour and wind weight into one mesh.
import { THREE, rng, lerp, clamp, fbm, noise2, V3 } from './engine.js';
const _c = new THREE.Color(); export const col = h => { _c.set(h); return [_c.r, _c.g, _c.b]; };
export const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(sx, sy, sz));
export class B {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.w = []; this.i = []; }
  add(g, m = null, color = '#ffffff', o = {}) { // color: hex or fn(position, normal) -> [r,g,b]
    const base = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, Uv = g.attributes.uv, v = V3(), n = V3(), nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null, fn = typeof color === 'function', k = fn ? null : Array.isArray(color) ? color : col(color);
    for (let q = 0; q < P.count; q++) { v.fromBufferAttribute(P, q); n.fromBufferAttribute(N, q); if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); } this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.u.push(Uv ? Uv.getX(q) * (o.ru || 1) + (o.ou || 0) : 0, Uv ? Uv.getY(q) * (o.rv || 1) + (o.ov || 0) : 0); const cc = fn ? color(v, n, q) : k; this.c.push(cc[0], cc[1], cc[2]); this.w.push(typeof o.wind === 'function' ? o.wind(v) : o.wind || 0); }
    if (g.index) for (let q = 0; q < g.index.count; q++) this.i.push(base + g.index.getX(q)); else for (let q = 0; q < P.count; q++) this.i.push(base + q); return this;
  }
  tri(a, b, c, k, n, w = [0, 0, 0], uv = [[0, 0], [1, 0], [.5, 1]]) { const s = this.p.length / 3; [a, b, c].forEach((v, q) => { this.p.push(...v); this.n.push(...n); this.u.push(...uv[q]); this.c.push(...(Array.isArray(k[0]) ? k[q] : k)); this.w.push(w[q]); }); this.i.push(s, s + 1, s + 2); return this; }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aWind', new THREE.Float32BufferAttribute(this.w, 1)); g.setIndex(this.i); return g; }
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (r0, r1, h, n = 12, open = false, hs = 1) => new THREE.CylinderGeometry(r0, r1, h, n, hs, open);
export const sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
export const cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
/** tube along points, radius fn(t) */
export function tube(pts, rad, seg = 8, n = 24, cap = true) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), fr = cv.computeFrenetFrames(n, false), p = [], no = [], uv = [], ix = [];
  for (let i = 0; i <= n; i++) { const t = i / n, c = cv.getPointAt(t), r = typeof rad === 'function' ? rad(t) : rad; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, d = fr.normals[i].clone().multiplyScalar(Math.cos(a)).add(fr.binormals[i].clone().multiplyScalar(Math.sin(a))); p.push(c.x + d.x * r, c.y + d.y * r, c.z + d.z * r); no.push(d.x, d.y, d.z); uv.push(j / seg, t); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
/** lumpy ball for rocks and foliage */
export function lump(r, detail, seed, amp = .22, o = {}) {
  const g = new THREE.IcosahedronGeometry(1, detail); const m = mergeV(g), P = m.attributes.position, v = V3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const f = o.freq || 1.5; let k = 1 + amp * (noise2(v.x * f + seed * 3.1, v.y * f + v.z * f * 1.3 + seed) + .5 * noise2(v.z * f * 2.2 - seed, v.x * f * 2 + v.y * 2.7 * f)); if (o.facet) k = Math.round(k * o.facet) / o.facet; v.multiplyScalar(r * k); v.y *= o.sy || 1; if (o.flat !== undefined && v.y < o.flat) v.y = o.flat; P.setXYZ(i, v.x, v.y, v.z); }
  m.computeVertexNormals(); return o.hard ? hard(m) : m;
}
export function hard(g) { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; }
export function mergeV(g) { // weld by position
  const P = g.attributes.position, map = new Map(), p = [], uv = [], ix = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 1e4)).join(); let j = map.get(k); if (j === undefined) { j = p.length / 3; map.set(k, j); p.push(P.getX(i), P.getY(i), P.getZ(i)); const x = P.getX(i), y = P.getY(i), z = P.getZ(i); uv.push(Math.atan2(z, x) / 6.2832 + .5, y * .5 + .5); } ix.push(j); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.setIndex(ix); m.computeVertexNormals(); return m;
}
/** feathery frond: rib arcs out and droops, leaflets both sides. local +x is outwards */
export function frond(b, m, o = {}) {
  const L = o.L || 2.6, n = o.n || 13, up = o.up ?? .55, dr = o.droop ?? 1.5, W = o.W || .62, c0 = col(o.c0 || '#3c9a3f'), c1 = col(o.c1 || '#8bd44c'), rib = col(o.rib || '#a9c95a'), w0 = o.w0 ?? .12, w1 = o.w1 ?? .55, s = o.seed || 0;
  const pt = t => [L * (t - .10 * t * t), up * Math.sin(t * 2.0) - dr * t * t * t, 0], v = V3(), nn = V3(), nm = new THREE.Matrix3().getNormalMatrix(m), T = p => { v.set(...p).applyMatrix4(m); return [v.x, v.y, v.z]; }, N = p => { nn.set(...p).applyMatrix3(nm).normalize(); return [nn.x, nn.y, nn.z]; }, wd = t => lerp(w0, w1, t);
  for (let i = 0; i < 9; i++) { const t0 = i / 9, t1 = (i + 1) / 9, a = pt(t0), c = pt(t1), r0 = .035 * (1 - t0) + .008, r1 = .035 * (1 - t1) + .008, no = N([0, 1, 0]); b.tri(T([a[0], a[1], -r0]), T([a[0], a[1], r0]), T([c[0], c[1], -r1]), rib, no, [wd(t0), wd(t0), wd(t1)]); b.tri(T([a[0], a[1], r0]), T([c[0], c[1], r1]), T([c[0], c[1], -r1]), rib, no, [wd(t0), wd(t1), wd(t1)]); }
  for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const t = .09 + .9 * (i + .5 * (sd > 0)) / n, a = pt(t), a2 = pt(Math.min(1, t + .075)), l = W * Math.pow(Math.sin(Math.PI * Math.min(1, .10 + t * .93)), .62) * (.92 + .16 * Math.sin(i * 7.3 + s)), dz = sd * l, dx = l * (.42 + t * .5), dy = -l * (.34 + .35 * t);
    const k = .5 + .5 * Math.sin(i * 3.7 + s * 1.7), root = [c0[0] * .8, c0[1] * .8, c0[2] * .8], tip = c1.map((q, j) => lerp(q, c0[j], k * .45)), no = N([.10, 1, sd * .42]), mid = [(a[0] + a2[0]) / 2 + dx * .5, (a[1] + a2[1]) / 2 + dy * .30, dz * .55], tp = [a[0] + dx, a[1] + dy, dz], w = wd(t);
    b.tri(T(a), T(a2), T([mid[0] + .035, mid[1], mid[2]]), [root, root, c0], no, [w, w, w * 1.15]); b.tri(T(a), T([mid[0] + .035, mid[1], mid[2]]), T(tp), [root, c0, tip], no, [w, w * 1.15, w * 1.35]); }
}
/** broad banana-type leaf. local +x outwards */
export function paddle(b, m, o = {}) {
  const L = o.L || 1.6, W = o.W || .42, n = o.n || 12, up = o.up ?? .9, dr = o.droop ?? 1.1, c0 = col(o.c0 || '#3f9f45'), c1 = col(o.c1 || '#7fce4e'), rib = col(o.rib || '#d5ec8d'), v = V3(), nn = V3(), nm = new THREE.Matrix3().getNormalMatrix(m), T = p => { v.set(...p).applyMatrix4(m); return [v.x, v.y, v.z]; }, N = p => { nn.set(...p).applyMatrix3(nm).normalize(); return [nn.x, nn.y, nn.z]; };
  const pt = t => [L * t * (1 - .18 * t), up * t * (1 - .45 * t) * 1.2 - dr * t * t * t, 0], wd = t => W * Math.pow(Math.sin(Math.PI * clamp((t - .10) / .92)), .7), w = t => (o.w ?? .30) * t;
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, a = pt(t0), c = pt(t1), k0 = wd(t0), k1 = wd(t1); for (const s of [-1, 1]) { const tear = (i * 7 + (s > 0 ? 3 : 0) + (o.seed || 0)) % 5 === 0 ? .78 : 1, f0 = -k0 * .22, f1 = -k1 * .22 * tear, no = N([.05, 1, s * .35]), A = T(a), C = T(c), A2 = T([a[0], a[1] + f0, s * k0]), C2 = T([c[0], c[1] + f1, s * k1 * tear]), e = i % 2 ? c0 : c0.map((q, j) => lerp(q, c1[j], .35)); b.tri(A, C, A2, [e, e, c1], no, [w(t0), w(t1), w(t0) * 1.2]); b.tri(C, C2, A2, [e, c1, c1], no, [w(t1), w(t1) * 1.2, w(t0) * 1.2]); } const r = .022 * (1 - t0) + .006, no = N([0, 1, 0]); b.tri(T([a[0], a[1] + .012, -r]), T([a[0], a[1] + .012, r]), T([c[0], c[1] + .012, 0]), rib, no, [w(t0), w(t0), w(t1)]); b.tri(T([c[0], c[1] + .012, -r * .8]), T([a[0], a[1] + .012, 0]), T([c[0], c[1] + .012, r * .8]), rib, no, [w(t1), w(t0), w(t1)]); }
}
