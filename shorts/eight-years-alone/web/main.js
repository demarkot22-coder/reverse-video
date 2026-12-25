// Frame loop: window.renderFrame(f) draws frame f to the canvas. Pure function of f.
import { THREE, Pipeline, U, V3, clamp, noise1, FPS } from './engine.js'; import { World } from './world.js'; import { Stage } from './stage.js'; import { Sets } from './sets.js'; import { Captions } from './captions.js'; import { SHOTS } from './story.js';
await Promise.all(['40px "Titan One"', '900 40px "Rubik"'].map(f => document.fonts.load(f)));
const q = new URLSearchParams(location.search), scale = +(q.get('s') || 1), words = (await (await fetch('words.json')).json()); export const N = words.frames;
const P = new Pipeline(document.getElementById('c'), scale), w = new World(), st = new Stage(w, scale), S = new Sets(w, st), cap = new Captions(words.words, scale);
const rt = () => new THREE.WebGLRenderTarget(P.W, P.H, { type: THREE.HalfFloatType, depthBuffer: false }); const shotB = rt(), mixed = rt();
const mkCam = () => new THREE.PerspectiveCamera(44, 9 / 16, .08, 1700), camA = mkCam(), camB = mkCam();
function pose(cam, shot, f) { const c = shot.cam(f), hh = shot.hand ?? 1, s = shot.f0 * .37, k = c.kick || [0, 0], n = (i, a) => noise1(f * .040 + s + i * 9.7, i) * a * hh; cam.position.set(c.p[0] + n(1, .016) + k[0], c.p[1] + n(2, .012) + k[1], c.p[2] + n(3, .010)); cam.fov = c.fov || 44; cam.up.set(0, 1, 0); if (c.up) cam.up.set(...c.up); cam.lookAt(c.l[0] + n(4, .012) + k[0] * .4, c.l[1] + n(5, .012) + k[1] * .4, c.l[2]); cam.rotateZ((c.roll || 0) + n(6, .0022)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return c; }
function drawShot(shot, f, target) {
  const t = f / FPS; U.uTime.value = t; U.uWind.value.set(1, .3, 1, 0); U.uPt.value.set(0, -999, 0); U.uPt2.value.set(0, -999, 0); U.uPtCol.value.set(0, 0, 0); U.uPtCol2.value.set(0, 0, 0);
  const c = pose(camA, shot, f); pose(camB, shot, f > shot.f0 ? f - 1 : f); if (c.cut) pose(camB, shot, f); const L = w.light(shot.light ? shot.light(f) : { preset: 'noon' }); w.frame(camA, t); S.reset(); st.begin(camA, f); shot.act(f, { S, st, w, U, cam: camA, L, t });
  const sh = shot.shadow ? shot.shadow(f) : { c: c.l, size: 12 }, D = c.dof; let dof = null; if (D) { const p = V3(...(D.at || c.l)); dof = { focus: p.distanceTo(camA.position), max: D.max ?? 6, range: D.range ?? .55 }; }
  P.render({ scene: w.scene, cam: camA, prevCam: shot.blur === 0 ? null : camB, blur: shot.blur ?? .55, sharp: shot.sharp, light: { center: V3(...sh.c), size: sh.size, soft: sh.soft, strength: L.shadow ?? 1, bias: sh.bias }, dof, ao: L.ao ?? .8, grade: { ...(L.grade || {}), ...(shot.grade ? shot.grade(f) : {}) }, frame: f, inkFar: shot.inkFar }, target);
}
export const shotAt = f => { let i = SHOTS.length - 1; while (i > 0 && f < SHOTS[i].f0) i--; return i; };
window.renderFrame = f => {
  const i = shotAt(f), a = SHOTS[i], b = SHOTS[i + 1]; let tex; const nA = (a.mix || 0) / 2, nB = b ? (b.mix || 0) / 2 : 0;
  if (i > 0 && nA && f < a.f0 + nA) { drawShot(SHOTS[i - 1], f, P.shotA); drawShot(a, f, shotB); P.mix(P.shotA.texture, shotB.texture, clamp((f - a.f0 + nA + .5) / (2 * nA)), mixed); tex = mixed.texture; }
  else if (b && nB && f >= b.f0 - nB) { drawShot(a, f, P.shotA); drawShot(b, f, shotB); P.mix(P.shotA.texture, shotB.texture, clamp((f - b.f0 + nB + .5) / (2 * nB)), mixed); tex = mixed.texture; }
  else { drawShot(a, f, P.shotA); tex = P.shotA.texture; }
  P.present(tex, q.get('nocap') ? null : cap.draw(f)); const gl = P.r.getContext(), px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return true;
};
window.view = o => { const t = performance.now(); window.renderFrame(o.f); return [document.getElementById('c').toDataURL('image/jpeg', .95), (performance.now() - t).toFixed(0), P.r.info.render.triangles]; };
window.capList = () => cap.list; window.shots = () => SHOTS.map(s => [s.id, s.f0, s.f1, s.name]); window.ready = true;
