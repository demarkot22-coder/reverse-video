// Timeline helpers shared by all shots.
import { clamp, lerp, inv, smooth, smoother, easeOut, easeIn, easeInOut, back, noise1, hash, V3 } from './engine.js';
const mixv = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : lerp(a, b, t);
/** kf(f, [frame, value, ease?], ...) piecewise eased keyframes; the ease on a key shapes the move INTO it */
export function kf(f, ...k) { if (f <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (f < k[i + 1][0]) return mixv(k[i][1], k[i + 1][1], (k[i + 1][2] || smoother)(inv(k[i][0], k[i + 1][0], f))); return k[k.length - 1][1]; }
/** path(f, [[frame, [x,y,z]], ...]) one flowing curve through all points (time-aware Catmull-Rom) */
export function path(f, k) { const n = k.length; if (f <= k[0][0]) return k[0][1]; if (f >= k[n - 1][0]) return k[n - 1][1]; let i = 0; while (f >= k[i + 1][0]) i++; const t0 = k[i][0], t1 = k[i + 1][0], h = t1 - t0, u = (f - t0) / h, P = j => k[clamp(j, 0, n - 1)]; const tan = j => { if (j === 0 || j === n - 1) return k[0][1].map(() => 0); const a = P(j - 1), b = P(j + 1), d = b[0] - a[0]; return a[1].map((v, q) => (b[1][q] - v) / d); }; const m0 = tan(i), m1 = tan(i + 1), u2 = u * u, u3 = u2 * u; return k[i][1].map((v, q) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * m0[q] + (-2 * u3 + 3 * u2) * k[i + 1][1][q] + (u3 - u2) * h * m1[q]); }
/** decaying camera kick */
export const kick = (f, f0, a = .06, n = 9) => { const t = f - f0; if (t < 0 || t > n) return [0, 0]; const d = a * Math.pow(1 - t / n, 1.6); return [Math.cos(t * 2.7 + f0) * d * .7, (t % 2 ? -1 : 1) * d]; };
export const blink = (f, seed = 0) => { const p = 74 + Math.floor(hash(seed) * 34), q = (f + Math.floor(hash(seed + 5) * p)) % p; return q < 4 ? 1 : 0; };
/** breathing, tiny head sway: nobody ever freezes */
export const idle = (f, seed = 0, k = 1) => ({ stretch: 1 + .012 * k * Math.sin(f * .13 + seed), headTilt: .022 * k * Math.sin(f * .075 + seed * 1.7), headY: 1.6 * k * Math.sin(f * .13 + seed + .6), blink: blink(f, seed), t: f / 30 });
/** sideways walk, phase in radians; dir +1 = towards screen right */
export const walk = (ph, dir = 1, stride = 46, lift = 30) => { const a = Math.sin(ph), b = Math.sin(ph + Math.PI); return { footL: [-dir * stride * Math.cos(ph) - 8, -lift * Math.max(0, a)], footR: [-dir * stride * Math.cos(ph + Math.PI) + 8, -lift * Math.max(0, b)], hipH: 163 + 7 * Math.abs(Math.cos(ph)), handL: [-78 + dir * 34 * Math.cos(ph), -196 - 8 * Math.abs(a)], handR: [78 - dir * 34 * Math.cos(ph), -196 - 8 * Math.abs(b)], legBendL: -dir * .9, legBendR: -dir * .9, toe: [dir, dir], armBendL: dir * .7, armBendR: dir * .7, lean: dir * .06 }; };
/** walking straight at the camera */
export const march = (ph, lift = 26) => { const a = Math.sin(ph); return { footL: [-30, -lift * Math.max(0, a)], footR: [30, -lift * Math.max(0, -a)], hipX: -7 * a, hipH: 165 + 5 * Math.abs(Math.cos(ph)), handL: [-96, -188 + 14 * a], handR: [96, -188 - 14 * a], headTilt: .035 * a }; };
export { clamp, lerp, inv, smooth, smoother, easeOut, easeIn, easeInOut, back, noise1, hash, mixv };
export const seg = (f, a, b, e = smooth) => e(inv(a, b, f));
export const hop = (f, a, b, h) => { const t = inv(a, b, f); return 4 * t * (1 - t) * h; };
export const at = (f, a, b) => f >= a && f < b;
