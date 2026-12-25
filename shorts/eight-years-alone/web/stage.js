// Puts drawn characters, sprites and particles into the 3D world.
import { THREE, U, cardMat, toon, lin, V3, clamp, lerp, rng, hash } from './engine.js';
import { UNIT } from './cast.js'; import * as C from './cast.js'; import { P, tex } from './paint.js'; import { height } from './world.js';

export const BOX = { human: [900, 900, 450, 780], crab: [460, 340, 230, 280], goat: [520, 480, 250, 400], gull: [420, 360, 190, 280], chick: [120, 140, 60, 110], bigfish: [1160, 820, 560, 440], small: [220, 160, 110, 80], wide: [1300, 700, 650, 600] };
const DRAW = { human: C.drawHuman, crab: C.drawCrab, goat: C.drawGoat, gull: C.drawGull, chick: C.drawChick, bigfish: C.drawBigFish };
const plane = new THREE.PlaneGeometry(1, 1);

class Actor {
  constructor(st, id, kind, o = {}) {
    this.st = st; this.id = id; this.kind = kind; this.box = o.box || BOX[kind] || BOX.small; this.draw = o.draw || DRAW[kind]; this.cv = document.createElement('canvas'); this.cx = this.cv.getContext('2d'); this.tex = null; this.key = '';
    this.mat = cardMat({ cut: .02 }); this.mesh = new THREE.Mesh(plane, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; this.sh = new THREE.Mesh(plane, this.mat); this.sh.layers.set(1); this.sh.frustumCulled = false; this.sh.renderOrder = 10;
    this.blob = new THREE.Mesh(plane, st.blobMat); this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 7; st.root.add(this.mesh, this.sh, this.blob); this.hide();
  }
  hide() { this.mesh.visible = this.sh.visible = this.blob.visible = false; }
  /** place(x, y|null, z, pose, opts). y null = on the ground */
  place(x, y, z, pose = {}, o = {}) {
    if (o.dx) { const r = this.st.right; x += r[0] * o.dx; z += r[1] * o.dx; } // shift along the screen
    const st = this.st, [bw, bh, ox, oy] = this.box, k = (o.res || 1.5) * st.scale, W = Math.round(bw * k), H = Math.round(bh * k); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.key = ''; if (this.tex) this.tex.dispose(); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.mat.uniforms.uMap.value = this.tex; }
    const key = JSON.stringify(pose, (q, v) => typeof v === 'number' ? Math.round(v * 500) / 500 : typeof v === 'function' ? v.toString().length + (v.k ?? '') : v); if (key !== this.key) { this.key = key; const c = this.cx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(k, 0, 0, k, ox * k, oy * k); this.info = this.draw(c, pose); this.tex.needsUpdate = true; }
    const s = (o.s || 1) * UNIT, gy = height(x, z); if (y === null || y === undefined) y = gy + .012; const cam = st.cam, dx = cam.position.x - x, dz = cam.position.z - z; let yaw = o.yaw ?? Math.atan2(dx, dz); const w = bw * s, h = bh * s; const m = this.mesh; m.visible = true; m.scale.set(w, h, 1);
    const cx = (bw / 2 - ox) * s, cy = (oy - bh / 2) * s; const pitch = (o.pitch ?? 0) * Math.atan2(cam.position.y - (y + cy), Math.hypot(dx, dz)), roll = o.roll || 0; m.rotation.set(-pitch, yaw, roll, 'YXZ'); const off = V3(cx, cy, 0).applyEuler(m.rotation); const bias = o.bias ?? .05, d = Math.hypot(dx, dz) || 1; m.position.set(x + off.x + dx / d * bias, y + off.y, z + off.z + dz / d * bias); m.renderOrder = o.order ?? 10;
    const u = this.mat.uniforms, L = st.w.L; u.uTint.value.copy(o.tint ? lin(o.tint) : st.cardTint).multiplyScalar((o.shade ?? 1) * (o.tintK ?? 1)); u.uOp.value = o.op ?? 1; u.uFogK.value = o.fog ?? 1; u.uGlow.value = o.glow ?? 0; u.uCut.value = o.op !== undefined && o.op < 1 ? .001 : .02; u.uRimC.value.copy(o.rim ? lin(o.rim).multiplyScalar(o.rimK ?? 1) : st.cardRim);
    const sd = U.uSunDir.value, rx = Math.cos(yaw) * sd.x - Math.sin(yaw) * sd.z; const rl = Math.hypot(rx, sd.y) || 1; u.uRimD.value.set((o.rimDir?.[0] ?? rx / rl) * 15 / bw, (o.rimDir?.[1] ?? sd.y / rl) * 15 / bh);
    if (o.shadow !== false) { const q = this.sh; q.visible = true; q.scale.set(w, h, 1); q.rotation.set(0, Math.atan2(sd.x, sd.z), roll, 'YXZ'); const f2 = Math.cos(yaw - q.rotation.y) < 0 ? -1 : 1; q.scale.x *= f2; const o2 = V3(cx * f2, cy, 0).applyEuler(q.rotation); q.position.set(x + o2.x, y + o2.y, z + o2.z); }
    if (o.blob !== false && o.shadow !== false) { const b = this.blob, up = clamp(1 - (y - gy) / 1.6); if (up > .02) { b.visible = true; const r = (o.blobR || (this.kind === 'human' ? .62 : this.kind === 'goat' ? .8 : .42)) * (o.s || 1) * (1.5 - up * .5); b.position.set(x, gy + .025, z); b.scale.set(r * 2, r * 1.35, 1); b.rotation.z = -yaw; } }
    return this;
  }
}

export class Stage {
  constructor(w, scale = 1) {
    this.w = w; this.scale = scale; this.root = new THREE.Group(); w.scene.add(this.root); this.actors = new Map(); this.cardTint = V3(1, 1, 1); this.cardRim = V3(.2, .2, .2); this.cam = null; this.f = 0;
    this.softT = P.soft(); this.smokeT = P.smoke(); this.dropT = P.drop(); this.starT = P.star();
    this.blobMat = cardMat({ map: this.softT, cut: .01, depthWrite: false }); this.blobMat.uniforms.uTint.value.set(.05, .02, .09); this.blobMat.uniforms.uOp.value = .50; this.blobMat.uniforms.uDepthCut.value = 9;
    this.sprites = {}; this.sprite('smoke', this.smokeT, 90, {}); this.sprite('smokeBack', this.smokeT, 60, {}); this.sprite('drop', this.dropT, 110, {}); this.sprite('glow', this.softT, 60, { additive: true, depthWrite: false }); this.sprite('star', this.starT, 40, { additive: true, depthWrite: false }); this.sprite('soft', this.softT, 60, { depthWrite: false }); this.sprite('cloud', P.puff(52), 8, { depthWrite: false });
  }
  sprite(name, map, n, o) { const L = []; for (let i = 0; i < n; i++) { const m = cardMat({ map, cut: .02, ...o }); if (o.additive || o.depthWrite === false) m.uniforms.uDepthCut.value = 9; const q = new THREE.Mesh(plane, m); q.visible = false; q.frustumCulled = false; q.renderOrder = o.additive ? 30 : 20; this.root.add(q); L.push(q); } this.sprites[name] = { L, i: 0 }; }
  begin(cam, f) { this.cam = cam; { const e = cam.matrixWorld.elements, l = Math.hypot(e[0], e[2]) || 1; this.right = [e[0] / l, e[2] / l]; } this.f = f; this.t = f / 30; for (const a of this.actors.values()) a.hide(); for (const k in this.sprites) { const s = this.sprites[k]; for (let i = 0; i < s.i; i++) s.L[i].visible = false; s.i = 0; }
    const L = this.w.L, t = this.cardTint; if (L.card) t.copy(lin(L.card)).multiplyScalar(L.cardK ?? 1); else { t.copy(U.uSunCol.value).multiplyScalar(.64).addScaledVector(U.uSkyCol.value, .48).addScaledVector(U.uGndCol.value, .32); } { const lu = t.x * .3 + t.y * .5 + t.z * .2, lo = L.cardMin ?? .46; if (lu < lo) { t.multiplyScalar(lo / Math.max(lu, .02)); const m = Math.max(t.x, t.y, t.z); if (m > .95) t.multiplyScalar(.95 / m).lerp(V3(.62, .68, .95), .35); } } this.cardRim.copy(U.uSunCol.value).multiplyScalar(L.cardRim ?? .38); }
  actor(id, kind, o) { let a = this.actors.get(id); if (!a) { a = new Actor(this, id, kind, o); this.actors.set(id, a); } return a; }
  man(id = 'he') { return this.actor(id, 'human'); } crab(id = 'crab') { return this.actor(id, 'crab'); } goat(id = 'goat') { return this.actor(id, 'goat'); } gull(id = 'gull') { return this.actor(id, 'gull'); }
  /** one billboard particle */
  spr(kind, x, y, z, s, o = {}) { const S = this.sprites[kind]; if (S.i >= S.L.length || s <= 0) return null; const q = S.L[S.i++], c = this.cam.position, u = q.material.uniforms; q.visible = true; q.position.set(x, y, z); q.scale.set(s * (o.sx || 1), s * (o.sy || 1), 1); q.quaternion.copy(this.cam.quaternion); if (o.rot) q.rotateZ(o.rot); u.uTint.value.copy(o.c ? (o.c.isVector3 ? o.c : lin(o.c)) : V3(1, 1, 1)).multiplyScalar(o.k ?? 1); if (o.lit) u.uTint.value.multiply(this.cardTint); u.uOp.value = o.op ?? 1; u.uFogK.value = o.fog ?? .6; u.uRimC.value.set(0, 0, 0); u.uGlow.value = o.glow ?? 0; u.uCut.value = kind === 'smoke' || kind === 'smokeBack' ? .03 : .01; q.renderOrder = o.order ?? (S === this.sprites.glow || S === this.sprites.star ? 30 : 20); return q; }
  /** cartoon dust: a ring of puffs, age 0..1 */
  puff(x, y, z, age, o = {}) { if (age < 0 || age >= 1) return; const n = o.n || 8, R = (o.r || .8) * (1 - Math.pow(1 - age, 3)), s0 = (o.s || .5) * (age < .2 ? .5 + age * 2.5 : 1) * (1 - Math.pow(age, 2.2)); for (let i = 0; i < n; i++) { const a = (i + hash(i + (o.seed || 0))) / n * 6.283, k = .7 + hash(i * 3.3 + (o.seed || 0)) * .6; this.spr(o.back ? 'smokeBack' : 'smoke', x + Math.cos(a) * R * k * (o.wx || 1), y + (o.up || .35) * age * k + (o.y0 || .1) + Math.abs(Math.sin(a)) * (o.dome || 0) * R, z + Math.sin(a) * R * k * .6, s0 * k, { rot: a * 2 + age, c: o.c || '#fff3dc', lit: 1, op: o.op ?? 1 }); } }
  /** water crown: drops on parabolas plus foam puffs */
  splash(x, y, z, age, o = {}) { if (age < 0 || age >= 1) return; const n = o.n || 14, H = o.h || 1.2, R = o.r || .9; for (let i = 0; i < n; i++) { const a = (i + hash(i * 1.7 + (o.seed || 0)) * .8) / n * 6.283, k = .55 + hash(i * 5.1 + (o.seed || 0)) * .7, r = R * age * k * 1.25, yy = H * k * (4 * age * (1 - age)) * 1.1 - age * age * .3; this.spr('drop', x + Math.cos(a) * r, y + yy, z + Math.sin(a) * r * .7, (o.s || .16) * k * (1 - age * .4), { rot: Math.cos(a) * -.5 * (1 - age) + Math.cos(a) * age * -2.2, lit: 1 }); } if (o.foam !== false) this.puff(x, y - .05, z, Math.min(.98, age * 1.15), { n: o.fn || 7, r: R * .7, s: (o.fs || .55), up: H * .25, c: '#eefcff', seed: (o.seed || 0) + 7 }); }
}
