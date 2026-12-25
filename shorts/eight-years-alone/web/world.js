// The island: terrain, sea, sky, light presets, planting.
import { THREE, U, GLSL_LIGHT, toon, cardMat, lin, rng, lerp, clamp, smooth, inv, fbm, noise2, V3 } from './engine.js';
import { P, tex } from './paint.js';
import { B, M4, box, cyl, sph, cone, tube, lump, hard, frond, paddle, col } from './geo.js';

export const SIZE = 180; // height map covers [-90, 90]
const T = {}; const T_ = (k, f) => T[k] || (T[k] = f()); export const texs = T;

// ---------- terrain ----------
const hill = (x, z, cx, cz, r, h, flat) => { const d = Math.hypot(x - cx, z - cz) + fbm(x * .09, z * .09, 5) * 3.2; return h * smooth(1 - (d - flat) / r); };
export function height(x, z) {
  const th = Math.atan2(z, x), r = Math.hypot(x / 58, z / 46) * (1 + .055 * Math.sin(3 * th + 1) + .035 * Math.sin(5 * th + 2.2));
  let h = r > 1 ? -(r - 1) * 15 : 1.7 * smooth((1 - r) / .30) + .35 * clamp((1 - r) / .5);
  if (r > 1) h = Math.max(h, -11);
  const inl = smooth((.80 - r) / .2); h += inl * (.45 + fbm(x * .07, z * .07) * .55);
  h += hill(x, z, -10, -17, 15, 17.5, 5.5) + hill(x, z, 22, -18, 11, 9, 5) + hill(x, z, -30, -6, 9, 5.5, 2);
  // lagoon bites into the east coast, pool under the waterfall, level camp
  const lg = Math.hypot((x - 50) / 15, (z - 14) / 13); h = lerp(h, -1.05, smooth((1.12 - lg) / .42));
  const pool = Math.hypot((x - 23) / 1, z > -1.5 ? z + 1.5 : (z + 1.5) / 1.45); h = lerp(h, .9, smooth((6.4 - pool) / 1.5));
  const camp = Math.hypot(x + 4, (z - 23) * 1.05); h = lerp(h, 1.95, smooth((11 - camp) / 4));
  const cl = Math.hypot((x + 35) / 8.5, (z - 31) / 8); h = lerp(h, Math.min(h, 1.15 - (z - 31) * .075), smooth((1.25 - cl) / .4));
  return h;
}
const paintMask = () => tex(1024, 1024, (x, w, h) => { // R dirt, G lush, B noise
  const r = rng(41); const img = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, n = fbm(i * .022, j * .022, 9) * .5 + .5; img.data[k] = 0; img.data[k + 1] = 128 + fbm(i * .012, j * .012, 4) * 127; img.data[k + 2] = clamp(n) * 255; img.data[k + 3] = 255; } x.putImageData(img, 0, 0);
  x.globalCompositeOperation = 'lighter'; const q = v => (v / SIZE + .5) * w; const path = (pts, lw) => { for (const [k, a] of [[1.7, .22], [1.2, .35], [.8, .6]]) { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(q(p[0]), q(p[1])) : x.moveTo(q(p[0]), q(p[1]))); x.lineWidth = lw * k * w / SIZE; x.strokeStyle = `rgba(255,0,0,${a})`; x.lineCap = x.lineJoin = 'round'; x.stroke(); } };
  path([[-4, 40], [-3, 34], [-4, 26], [-5, 21]], 3); path([[-5, 21], [3, 12], [12, 6], [20, 4]], 1.8); path([[-6, 20], [-14, 8], [-14, -4], [-11, -12]], 1.8);
  for (const [cx, cz, rr] of [[-4, 23, 7]]) { const g = x.createRadialGradient(q(cx), q(cz), 0, q(cx), q(cz), rr * w / SIZE); g.addColorStop(0, 'rgba(255,0,0,1)'); g.addColorStop(.6, 'rgba(255,0,0,.8)'); g.addColorStop(1, 'rgba(255,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
}, { raw: true, clamp: true });

export class World {
  constructor(o = {}) {
    this.o = o; const s = this.scene = new THREE.Scene(); s.matrixWorldAutoUpdate = true;
    this.g = {}; // named groups
    this.buildTerrain(); this.buildWater(); this.buildSky(); this.buildClouds(); this.buildFlora(); this.buildRocks();
  }
  group(name) { if (!this.g[name]) { this.g[name] = new THREE.Group(); this.g[name].name = name; this.scene.add(this.g[name]); } return this.g[name]; }
  mesh(geo, mat, parent, cast = true) { const m = new THREE.Mesh(geo, mat); if (cast) m.layers.enable(1); (parent || this.scene).add(m); return m; }

  buildTerrain() {
    const n = 300, g = new THREE.PlaneGeometry(SIZE, SIZE, n, n).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    this.mask = paintMask(); const m = toon({ map: T_('sand', P.sand), ink: .55, uniforms: { uGrass: { value: T_('grass', P.grass) }, uDirt: { value: T_('dirt', P.dirt) }, uRock: { value: T_('rock', P.rock) }, uMask: { value: this.mask } },
      pars: 'uniform sampler2D uGrass, uDirt, uRock, uMask;',
      alb: `{ vec2 q = vW.xz; float h = vW.y; vec4 mk = texture(uMask, vec2(q.x, q.y) / ${SIZE}. * vec2(1., -1.) + .5);
        vec3 sd = mix(texture(uMap, q * .46).rgb, texture(uMap, q.yx * .105).rgb, .35), gr = mix(texture(uGrass, q * .50).rgb, texture(uGrass, q.yx * .11).rgb, .35) * mix(vec3(.80, .92, .90), vec3(1.10, 1.06, .92), mk.g);
        vec3 dt = texture(uDirt, q * .42).rgb; float nz = (mk.b - .5) + (texture(uMap, q * .06).g - .82) * 1.2;
        float g = smoothstep(1.42, 1.62, h + nz * .8); alb = mix(sd, gr, g); alb *= 1. - .30 * smoothstep(0., .5, g) * smoothstep(1., .5, g);
        float dd = smoothstep(.35, .62, mk.r + nz * .35) * smoothstep(.9, 1.5, h); alb = mix(alb, dt, dd);
        vec3 aw = pow(abs(N), vec3(4.)); aw /= aw.x + aw.y + aw.z; vec3 rk = texture(uRock, vW.zy * .16).rgb * aw.x + texture(uRock, vW.xz * .16).rgb * aw.y + texture(uRock, vW.xy * .16).rgb * aw.z;
        alb = mix(alb, rk, smoothstep(.80, .68, N.y) * smoothstep(1.6, 2.6, h));
        float wet = 1. - smoothstep(.05, .34, h + nz * .12); alb *= mix(vec3(1.), vec3(.74, .67, .62), wet); alb = mix(alb, alb * vec3(.30, .80, .86), smoothstep(-.05, -1.6, h)); }` });
    this.terrain = this.mesh(g, m, null, false); this.terrainMat = m;
    const k = 512, d = new Float32Array(k * k); for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) d[j * k + i] = height((i / (k - 1) - .5) * SIZE, (j / (k - 1) - .5) * SIZE);
    const t = this.hmap = new THREE.DataTexture(d, k, k, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  }

  buildWater() {
    // polar grid that follows the camera; waves live in world space
    const R = 74, S = 150, p = [], ix = []; for (let i = 0; i <= R; i++) { const r = i === 0 ? 0 : .5 * Math.pow(1.107, i); for (let j = 0; j <= S; j++) { const a = j / S * Math.PI * 2; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); } } for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    const W = this.W = { uH: { value: this.hmap }, uW: { value: T_('water', P.water) }, uDeep: { value: lin('#1769b5') }, uMid: { value: lin('#24b6cc') }, uShal: { value: lin('#86efd9') }, uSea: { value: new THREE.Vector4(1, 0, 0, 1) }, uFoam: { value: 1 }, uSkyR: { value: lin('#a8dcf4') }, uGlit: { value: 1 }, uSwell: { value: new THREE.Vector4(0, 0, 0, 0) }, uSwDir: { value: new THREE.Vector4(0, -1, 0, 8) } };
    const WAVES = `uniform vec4 uSea, uSwell, uSwDir; float wv(vec2 p, float t){ float h = sin(p.x * .35 + p.y * .22 + t * .9) * .09 + sin(p.x * -.21 + p.y * .47 + t * 1.15) * .08 + sin(p.x * .83 + p.y * .61 - t * 1.6) * .035 + sin(p.y * 1.3 - p.x * .4 + t * 2.1) * .02;
      float b = sin(p.x * .085 + p.y * .06 + t * .75) * .6 + sin(p.x * -.05 + p.y * .11 + t * .9) * .5 - abs(sin(p.x * .13 + p.y * .10 + t * .7)) * .5 + sin(p.x * .31 - p.y * .27 + t * 1.5) * .16; 
      float s = dot(p - uSwell.xy, uSwDir.xy), l = dot(p - uSwell.xy, vec2(-uSwDir.y, uSwDir.x)); float sw = uSwell.z * exp(-s * s / (uSwell.w * uSwell.w + .001)) * exp(-l * l / (uSwDir.w * uSwDir.w * 9.)); return h * uSea.x + b * uSea.y + sw; }\n`;
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...W }, side: THREE.DoubleSide,
      vertexShader: `uniform float uTime; uniform sampler2D uH; varying vec3 vW, vN; varying float vD; ${WAVES}
        void main(){ vec3 p = (modelMatrix * vec4(position, 1.)).xyz; vec2 u = p.xz / ${SIZE}. + .5; float hb = (u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.) ? texture(uH, u).r : -11.; float k = smoothstep(-.1, -2.2, hb);
          float r = length(position.xz), e = max(.25, r * .02); float far = 1. - smoothstep(120., 420., r); k *= mix(.25, 1., far);
          float a = wv(p.xz, uTime), b = wv(p.xz + vec2(e, 0.), uTime), c = wv(p.xz + vec2(0., e), uTime); p.y += a * k + uSea.z + sin(uTime * .9) * .035; vN = normalize(vec3((a - b) * k / e, 1., (a - c) * k / e)); vW = p; vD = hb; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `layout(location = 0) out highp vec4 oC; layout(location = 1) out highp vec4 oN; ${GLSL_LIGHT} uniform mat4 uShadowMat; uniform sampler2D uH, uW; uniform vec3 uDeep, uMid, uShal, uSkyR; uniform float uFoam, uGlit; uniform vec4 uSea; varying vec3 vW, vN; varying float vD;
        void main(){ if (uPass > .5) discard; vec2 q = vW.xz, u = q / ${SIZE}. + .5; float hb = (u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.) ? texture(uH, u).r : -11.; float d = vW.y - hb; if (d < -.02) discard;
          float dist = distance(vW, cameraPosition), fade = 1. - smoothstep(60., 260., dist); float t = uTime;
          vec3 s1 = texture(uW, vec2(q.x * .058 - q.y * .008, q.y * .088) + vec2(t * .006, t * .012)).rgb, s2 = texture(uW, vec2(q.x * .043 + q.y * .012, q.y * .071) + vec2(-t * .009, t * .007)).rgb, s3 = texture(uW, q * .019 + vec2(t * .003, -t * .002)).rgb;
          vec3 c = mix(uShal, uMid, smoothstep(.10, 2.1, d + s3.b * .5)); c = mix(c, uDeep, smoothstep(1.9, 8.5, d + s3.b * 1.4)); c *= .90 + .28 * s3.b + .12 * s1.b;
          vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float fr = pow(1. - clamp(dot(V, N), 0., 1.), 3.2);
          float sh = shadowAt(uShadowMat * vec4(vW, 1.), 1.); vec3 lit = uSkyCol * .62 + uSunCol * (.30 + .40 * clamp(dot(N, uSunDir), 0., 1.)) * mix(.55, 1., sh) + ptLight(vW, N) * .7; c *= lit;
          c += uSkyR * (.10 * fr + .10 * uSea.y * smoothstep(.0, .5, N.x + N.z)); c = mix(c, uSkyR, fr * .42);
          float pt = smoothstep(.20, .62, s3.b + s2.b * .3); vec3 s4 = texture(uW, vec2(q.x * .017, q.y * .026) + vec2(t * .003, t * .004)).rgb; float st = mix(s4.r * .8, max(s1.r * .9, s2.r * .55 * pt), 1. - smoothstep(22., 70., dist)) * (.35 + .65 * fade) * (.25 + .75 * pt); c = mix(c, mix(uShal, vec3(1.), .45) * (lit * .8 + .1), st * .55 * uFoam * smoothstep(.3, 1.6, d));
          float crest = smoothstep(.55, 1.15, vW.y * .55 / max(uSea.y, .001) + s1.b * .4) * step(.05, uSea.y); c = mix(c, vec3(.86, .95, 1.) * (lit * .9 + .05), crest * (.35 + .65 * s2.r) * .8);
          float n = s1.b * .9 + s2.b * .5; float b = d + (n - .45) * .32; float edge = smoothstep(.20, .13, b), ph = fract(b * .85 - t * .13), roll = smoothstep(0., .05, ph) * smoothstep(.20, .10, ph) * smoothstep(2.0, .35, b) * smoothstep(.10, .2, b), lace = smoothstep(.62, .40, b) * smoothstep(.44, .60, n + .12);
          float foam = clamp(edge + roll * .85 + lace * .55, 0., 1.) * uFoam; vec3 sand = lin3(vec3(.86, .73, .50)) * lit; c = mix(mix(sand, c, .55), c, smoothstep(.0, .55, d)); c = mix(c, vec3(.97, .99, 1.) * (lit * .85 + .12), foam);
          vec3 Hh = normalize(V + uSunDir); float gl = pow(clamp(dot(normalize(N + vec3((s1.b - .3) * .5, 0., (s2.b - .3) * .5)), Hh), 0., 1.), 60.); c += uSunCol * (smoothstep(.25, .8, gl) * .5 + s1.g * s2.b * 2.2 * smoothstep(.02, .5, gl)) * uGlit * sh;
          c = fogIt(c, vW, V); oC = vec4(c, 1.); oN = vec4(0., 1., 0., 2.); }`.replace('void main(){ if (uPass', 'vec3 lin3(vec3 c){ return pow(c, vec3(2.2)); }\nvoid main(){ if (uPass') });
    this.water = new THREE.Mesh(g, m); this.water.frustumCulled = false; this.water.renderOrder = 5; this.scene.add(this.water);
  }
  waveY(x, z, t) { const s = this.W.uSea.value, k = smooth(inv(-.1, -2.2, height(x, z))); const h = Math.sin(x * .35 + z * .22 + t * .9) * .09 + Math.sin(x * -.21 + z * .47 + t * 1.15) * .08 + Math.sin(x * .83 + z * .61 - t * 1.6) * .035 + Math.sin(z * 1.3 - x * .4 + t * 2.1) * .02; const b = Math.sin(x * .085 + z * .06 + t * .75) * .6 + Math.sin(x * -.05 + z * .11 + t * .9) * .5 - Math.abs(Math.sin(x * .13 + z * .10 + t * .7)) * .5 + Math.sin(x * .31 - z * .27 + t * 1.5) * .16; return (h * s.x + b * s.y) * k + s.z + Math.sin(t * .9) * .035; }

  buildSky() {
    const S = this.S = { uZen: { value: lin('#1f7fe0') }, uMidS: { value: lin('#5fb8f2') }, uHor: { value: lin('#d6f1ff') }, uSunD: { value: V3(.3, .5, .8) }, uSunG: { value: lin('#fff2c9') }, uDisc: { value: 1 }, uStars: { value: 0 }, uStorm: { value: 0 }, uFlashS: { value: 0 }, uMoon: { value: 0 }, uNoise: { value: T_('water', P.water) }, uTime: U.uTime };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: S, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }',
      fragmentShader: `layout(location = 0) out highp vec4 oC; layout(location = 1) out highp vec4 oN; uniform vec3 uZen, uMidS, uHor, uSunD, uSunG; uniform float uDisc, uStars, uStorm, uFlashS, uMoon, uTime; uniform sampler2D uNoise; varying vec3 vD;
        float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        void main(){ vec3 d = normalize(vD); float y = d.y; vec3 c = mix(uHor, uMidS, smoothstep(-.02, .20, y)); c = mix(c, uZen, smoothstep(.12, .72, y)); float s = dot(d, normalize(uSunD));
          c += uSunG * (pow(max(s, 0.), 14.) * .30 + pow(max(s, 0.), 90.) * .5) * (1. - uMoon * .8); c += uSunG * smoothstep(.99865, .9990, s) * 3. * uDisc;
          if (uMoon > .01) { float k = smoothstep(.9982, .99845, s); vec3 q = (d - normalize(uSunD)) * 40.; float cr = .92 - .12 * smoothstep(.45, .35, length(q.xy - vec2(.5, .4))) - .10 * smoothstep(.35, .25, length(q.xy + vec2(.7, .1))); c = mix(c, vec3(1., .97, .84) * cr * 1.25, k * uMoon); }
          if (uStars > .01) { vec3 g = d * 95., f = floor(g); float r = h3(f); vec3 o = fract(g) - .5; float tw = .6 + .4 * sin(uTime * 3. + r * 60.); c += uStars * step(.982, r) * smoothstep(.34, .05, length(o)) * tw * vec3(1., .96, .85) * 1.1 * smoothstep(.02, .25, y); }
          if (uStorm > .01) { vec2 u = d.xz / (abs(y) + .16) * .10; float n = texture(uNoise, u + uTime * vec2(.006, .002)).b * .9 + texture(uNoise, u * 2.3 - uTime * vec2(.008, .004)).b * .6; float k = smoothstep(.18, .75, n); c = mix(c, mix(uZen * .55, uMidS * 1.25, k), uStorm * smoothstep(-.02, .16, y) * .9); c += vec3(.75, .8, 1.) * uFlashS * (.25 + k * .9) * smoothstep(-.1, .3, y); }
          oC = vec4(c, 1.); oN = vec4(0.); }` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), m); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
  }
  buildClouds() {
    this.clouds = []; const ts = [51, 52, 53, 54, 55].map(s => T_('puff' + s, () => P.puff(s))), r = rng(61), g = new THREE.PlaneGeometry(1, .625); this.cloudMats = [];
    for (let i = 0; i < 30; i++) { const m = cardMat({ map: ts[i % 5], fog: .35, cut: .02, depthWrite: false }); m.uniforms.uDepthCut.value = 9; const c = new THREE.Mesh(g, m), low = i < 20; c.userData = { a: i / 20 * Math.PI * 2 + r() * .4, d: low ? 430 + r() * 160 : 300 + r() * 120, y: low ? 26 + r() * 62 : 130 + r() * 120, s: (low ? 95 : 130) + r() * 110, v: .0006 + r() * .0007 }; c.renderOrder = -5; c.frustumCulled = false; this.scene.add(c); this.clouds.push(c); this.cloudMats.push(m); }
  }

  /** instanced scatter in square chunks so off-screen chunks are culled */
  scatter(geo, mat, items, o = {}) {
    const ch = o.chunk || 24, map = new Map(); for (const it of items) { const k = Math.floor(it.x / ch) + ',' + Math.floor(it.z / ch); (map.get(k) || map.set(k, []).get(k)).push(it); } geo.computeBoundingSphere();
    const out = []; for (const list of map.values()) { const im = new THREE.InstancedMesh(geo, mat, list.length), c = new Float32Array(list.length * 3); list.forEach((it, i) => { im.setMatrixAt(i, M4(it.x, it.y ?? height(it.x, it.z) - (it.sink || 0), it.z, it.rx || 0, it.ry || 0, it.rz || 0, it.s || 1, (it.s || 1) * (it.sy || 1), it.s || 1)); const k = it.c || [1, 1, 1]; c.set(k, i * 3); }); if (o.icol) { const g2 = geo.clone(); g2.setAttribute('iCol', new THREE.InstancedBufferAttribute(c, 3)); im.geometry = g2; g2.boundingSphere = geo.boundingSphere.clone(); } im.computeBoundingSphere(); if (o.cast !== false) im.layers.enable(1); (o.parent || this.group('flora')).add(im); out.push(im); } return out;
  }
  clear(x, z, pad = 0) { // keep the sets open
    const e = (cx, cz, rx, rz) => Math.hypot((x - cx) / (rx + pad), (z - cz) / (rz + pad)) < 1;
    return e(-4, 23, 8.2, 7.6) || (x > -9 - pad && x < 2.5 + pad && z > 23 && z < 60) || (x > 2 && x < 5.2 + pad && z > 33 - pad && z < 60) || e(23, 2, 6.4, 9.5) || (Math.abs(x + 35) < 7.5 + pad && z > 19) || e(-10, -17, 6.5, 6.5) || e(50, 14, 15, 13) || e(13, 33, 3.6, 3.6);
  }
  rr(x, z) { const th = Math.atan2(z, x); return Math.hypot(x / 58, z / 46) * (1 + .055 * Math.sin(3 * th + 1) + .035 * Math.sin(5 * th + 2.2)); }

  buildFlora() {
    const r = rng(71), leafT = T_('leaf', P.leaf), leaf2 = T_('leaf2', () => P.leaf(19, ['#2f8f55', '#3fa65c', '#5dc06a', '#86d672'], '#23704a'));
    const mLeaf = this.mLeaf = toon({ vcol: 1, wind: 1, side: THREE.DoubleSide, ink: .40, softN: 1, icol: 1 }), mBark = this.mBark = toon({ map: T_('bark', P.bark), wind: 1, vcol: 1, icol: 1 }), mFol = this.mFol = toon({ map: leafT, tri: .42, wind: 1, ink: .85, icol: 1, vcol: 1 }), mFol2 = this.mFol2 = toon({ map: leaf2, tri: .42, wind: 1, ink: .85, icol: 1, vcol: 1 }), mSolid = this.mSolid = toon({ vcol: 1, icol: 1, wind: 1, ink: .8 });
    // --- palms: 3 shapes
    this.palms = [0, 1, 2].map(k => { const H = [6.4, 5.2, 7.4][k], bend = [1.5, 2.3, .8][k], tr = new B(), lf = new B(), top = [bend, H, 0]; tr.add(tube([[0, -.4, 0], [bend * .10, H * .30, .05], [bend * .42, H * .68, -.05], top], t => lerp(.24, .13, Math.pow(t, .6)) * (t < .08 ? 1.35 - t * 4 : 1), 8, 18), null, '#ffffff', { wind: v => .20 * Math.pow(Math.max(v.y, 0) / H, 2) });
      const nf = 11, q = rng(80 + k); for (let i = 0; i < nf; i++) { const lay = i % 2; frond(lf, M4(top[0], top[1] + .02, 0, 0, i / nf * 6.283 + q() * .3, lay ? .30 : -.05, 1, 1, 1), { L: 2.5 + q() * .5, up: lay ? .75 : .5, droop: lay ? 1.35 : 1.9, W: .66, seed: i, c0: ['#2f8f3f', '#3a9d42'][lay], c1: ['#76c94a', '#a3e056'][lay], w0: .20, w1: .62 }); }
      const nut = new B(); for (let i = 0; i < 5; i++) { const a = i * 1.256; nut.add(sph(.15, 10, 8), M4(top[0] + Math.cos(a) * .20, top[1] - .14 - (i % 2) * .08, Math.sin(a) * .20), i % 3 === 0 ? '#8dbb4a' : '#8a5a35', { wind: .20 }); } return { tr: tr.build(), lf: lf.build(), nut: nut.build(), top, H }; });
    const items = [[], [], []], put = (k, x, z, ry, s, lean) => { const it = { x, z, ry, s, rz: lean || 0, sink: .1, c: [.92 + r() * .16, .92 + r() * .16, .9 + r() * .12] }; items[k].push(it); };
    for (const [k, x, z, ry, s] of [[0, 5.6, 34.5, -.6, 1], [1, -10.8, 36, 2.6, 1], [2, 8.6, 30, .3, 1], [0, -13.5, 30.5, 3.6, 1.05], [2, 4.2, 28.4, 1.0, .95], [1, 13, 33, -.35, 1.12], [2, -12.6, 25, 2.4, 1.05], [0, 19, 34, -.9, 1], [1, 22.5, 30, -.2, 1.05], [2, -21, 32, 3.4, 1], [0, -23.6, 28, 2.8, 1.1], [1, 27, 32.5, -.8, .95], [0, 40, 28, -.6, 1], [2, 37.5, 25, .4, 1.05], [1, 45, -4, .3, 1], [0, 39, -8, .5, 1.1], [0, -48, 14, 3.1, 1], [2, -49, 6, 2.7, 1], [1, -52, -4, 3.3, 1]]) put(k, x, z, ry, s);
    for (let i = 0; i < 700 && items.flat().length < 58; i++) { const a = r() * 6.283, d = .70 + r() * .15, x = Math.cos(a) * 58 * d, z = Math.sin(a) * 46 * d; if (this.clear(x, z, 1.4) || height(x, z) < 1.1 || height(x, z) > 5) continue; if (items.flat().some(q => Math.hypot(q.x - x, q.z - z) < 3.6)) continue; put(r() * 3 | 0, x, z, -Math.atan2(z, x) + (r() - .5) * 1.2, .85 + r() * .35); }
    this.palmItems = items; for (let k = 0; k < 3; k++) { this.scatter(this.palms[k].tr, mBark, items[k], { icol: 1 }); this.scatter(this.palms[k].lf, mLeaf, items[k], { icol: 1 }); this.scatter(this.palms[k].nut, mSolid, items[k], { icol: 1 }); }
    // --- broadleaf trees: trunk + painted foliage lumps
    const trees = [0, 1, 2].map(k => { const tr = new B(), fo = new B(), q = rng(90 + k), H = [4.6, 6.0, 3.6][k]; tr.add(tube([[0, -.5, 0], [.12, H * .4, .08], [-.1, H * .8, 0], [0, H, .1]], t => lerp(.34, .13, t) * (t < .1 ? 1.5 - t * 5 : 1), 7, 8), null, '#d8c0b0', { wind: v => .05 * Math.max(v.y, 0) / H }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + k; tr.add(tube([[0, H * .6, 0], [Math.cos(a) * .7, H * .82, Math.sin(a) * .7], [Math.cos(a) * 1.3, H * 1.0, Math.sin(a) * 1.3]], t => .13 * (1 - t * .6), 6, 5), null, '#d8c0b0', { wind: .06 }); }
      const n = [6, 7, 5][k]; for (let i = 0; i < n; i++) { const a = i * 2.4 + k, d = i ? 1.35 + q() * .5 : 0, y = H + (i ? -.2 + q() * .8 : 1.1), rad = (i ? 1.15 + q() * .4 : 1.6) * [1, 1.05, .85][k]; const l = lump(rad, 2, i * 7 + k * 31, .20, { sy: .80 }); fo.add(l, M4(Math.cos(a) * d, y, Math.sin(a) * d), v => { const g = clamp((v.y - H + 1.4) / 3); return [lerp(.62, 1.08, g), lerp(.70, 1.08, g), lerp(.74, .98, g)]; }, { wind: .10 }); } return { tr: tr.build(), fo: fo.build() }; });
    const ti = [[], [], []]; for (let i = 0; i < 4000 && ti.flat().length < 125; i++) { const x = (r() - .5) * 100, z = (r() - .5) * 82; const q = this.rr(x, z); if (q > .72 || this.clear(x, z, 2.2)) continue; const h = height(x, z); if (h < 1.7 || Math.abs(height(x + .6, z) - h) > .62 || Math.abs(height(x, z + .6) - h) > .62) continue; if (ti.flat().some(t => Math.hypot(t.x - x, t.z - z) < 3.3)) continue; const e = r(); ti[r() * 3 | 0].push({ x, z, ry: r() * 6.28, s: .8 + r() * .5, sink: .15, c: [.86 + e * .24, .92 + r() * .14, .82 + r() * .2] }); }
    this.treeItems = ti; for (let k = 0; k < 3; k++) { this.scatter(trees[k].tr, mBark, ti[k], { icol: 1 }); this.scatter(trees[k].fo, k === 1 ? mFol2 : mFol, ti[k], { icol: 1 }); }
    // --- bushes with flowers
    const bush = [0, 1].map(k => { const b = new B(), fl = new B(), q = rng(99 + k); for (let i = 0; i < 4; i++) { const a = i * 1.7 + k, d = i ? .55 : 0; b.add(lump(.62 + q() * .22, 2, i * 5 + k * 17 + 3, .22, { sy: .78 }), M4(Math.cos(a) * d, .34 + (i ? 0 : .22), Math.sin(a) * d), v => { const g = clamp(v.y / 1.1); return [lerp(.60, 1.08, g), lerp(.68, 1.06, g), lerp(.72, .96, g)]; }, { wind: .06 }); }
      for (let i = 0; i < 9; i++) { const a = q() * 6.28, e = .25 + q() * .9, R = .92, p = [Math.cos(a) * Math.cos(e) * R, .40 + Math.sin(e) * .62, Math.sin(a) * Math.cos(e) * R]; const c = k ? '#ff6f91' : '#ffd23f'; for (let j = 0; j < 5; j++) { const w = j * 1.2566; fl.add(sph(.062, 6, 5), M4(p[0] + Math.cos(w) * .062, p[1] + Math.sin(w) * .05, p[2] + Math.sin(w) * .062, 0, 0, 0, 1, .6, 1), c, { wind: .06 }); } fl.add(sph(.045, 6, 5), M4(p[0] * 1.05, p[1] + .03, p[2] * 1.05), '#fff3c0', { wind: .06 }); } return { b: b.build(), fl: fl.build() }; });
    const bi = [[], []]; for (let i = 0; i < 5000 && bi.flat().length < 170; i++) { const x = (r() - .5) * 108, z = (r() - .5) * 86, q = this.rr(x, z); if (q > .80 || this.clear(x, z, .5)) continue; if (q < .60 && r() < .55) continue; const h = height(x, z); if (h < 1.45 || h > 12 || Math.abs(height(x + .6, z) - h) > .42 || Math.abs(height(x, z + .6) - h) > .42) continue; if (bi.flat().some(t => Math.hypot(t.x - x, t.z - z) < 1.9)) continue; bi[r() * 2 | 0].push({ x, z, ry: r() * 6.28, s: .75 + r() * .75, sink: .08, c: [.88 + r() * .22, .94 + r() * .12, .86 + r() * .16] }); }
    for (let k = 0; k < 2; k++) { this.scatter(bush[k].b, k ? mFol2 : mFol, bi[k], { icol: 1 }); this.scatter(bush[k].fl, mSolid, bi[k], { icol: 1, cast: false }); }
    // --- ferns and banana plants
    const fern = new B(); { const q = rng(111); for (let i = 0; i < 9; i++) frond(fern, M4(0, .05, 0, 0, i / 9 * 6.283 + q() * .3, .55 - (i % 3) * .16, .42), { L: 2.4, n: 11, up: .9, droop: 1.6, W: .55, seed: i, c0: '#2f9a4a', c1: '#9be25c', w0: .05, w1: .5 }); } const ban = new B(); { const q = rng(112); for (let i = 0; i < 7; i++) paddle(ban, M4(0, .12, 0, 0, i / 7 * 6.283 + q() * .5, .50 + q() * .35, 1), { L: 1.7 + q() * .5, W: .36 + q() * .1, up: 1.0, droop: .9 + q() * .6, seed: i, c0: '#36a052', c1: '#8edb58' }); }
    this.fernG = fern.build(); this.banG = ban.build(); const fi = [], ba = [];
    for (let i = 0; i < 6000 && fi.length < 210; i++) { const x = (r() - .5) * 104, z = (r() - .5) * 84, q = this.rr(x, z); if (q > .78 || this.clear(x, z, .1)) continue; const h = height(x, z); if (h < 1.5 || h > 13 || Math.abs(height(x + .5, z) - h) > .32 || Math.abs(height(x, z + .5) - h) > .32) continue; if (fi.some(t => Math.hypot(t.x - x, t.z - z) < 1.4)) continue; fi.push({ x, z, ry: r() * 6.28, s: .75 + r() * .7, c: [.9 + r() * .2, .95 + r() * .1, .9 + r() * .15] }); }
    for (let i = 0; i < 3000 && ba.length < 60; i++) { const x = (r() - .5) * 96, z = (r() - .5) * 78, q = this.rr(x, z); if (q > .74 || this.clear(x, z, .6)) continue; const h = height(x, z); if (h < 1.6 || h > 9 || Math.abs(height(x + .5, z) - h) > .6) continue; if (ba.some(t => Math.hypot(t.x - x, t.z - z) < 3)) continue; ba.push({ x, z, ry: r() * 6.28, s: .85 + r() * .6, c: [.92 + r() * .16, .96 + r() * .1, .9 + r() * .15] }); }
    this.scatter(this.fernG, mLeaf, fi, { icol: 1 }); this.scatter(this.banG, mLeaf, ba, { icol: 1 });
    // --- grass tufts, thick around the sets
    const tuft = new B(); { const q = rng(113); for (let i = 0; i < 8; i++) { const a = q() * 6.28, d = q() * .10, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .16 + q() * .20, bx = Math.cos(a) * (.05 + q() * .12), bz = Math.sin(a) * (.05 + q() * .12), px = -Math.sin(a) * .018, pz = Math.cos(a) * .018, c0 = col('#3f8f3c'), c1 = col(q() < .5 ? '#a5e35e' : '#7fcf4e'); tuft.tri([x - px, 0, z - pz], [x + px, 0, z + pz], [x + bx, h, z + bz], [c0, c0, c1], [0, 1, 0], [0, 0, .22]); } } const gi = [];
    for (let i = 0; i < 30000 && gi.length < 6500; i++) { const near = r() < .55, x = near ? -4 + (r() - .5) * 44 : (r() - .5) * 104, z = near ? 22 + (r() - .5) * 34 : (r() - .5) * 84, h = height(x, z); if (h < 1.62 || h > 15 || Math.abs(height(x + .4, z) - h) > .22 || Math.abs(height(x, z + .4) - h) > .22) continue; if (Math.hypot(x + 4, z - 23) < 5.6 || (Math.abs(x + 3.6) < 1.5 && z > 23) || Math.hypot(x - 23, z + 1.5) < 5.2) continue; gi.push({ x, z, ry: r() * 6.28, s: .6 + r() * .75, c: [.85 + r() * .3, .92 + r() * .16, .8 + r() * .2] }); }
    this.scatter(tuft.build(), this.mGrassT = toon({ vcol: 1, wind: 1, side: THREE.DoubleSide, ink: 0, softN: 1, icol: 1 }), gi, { icol: 1, cast: false, chunk: 14 });
    // butterflies are cards placed by the story
  }

  buildRocks() {
    const rk = T_('rock', P.rock), r = rng(121), m = this.mRock = toon({ map: rk, tri: .30, top: '#7cc04c', topAmt: .55, icol: 1 }), mB = this.mRockBare = toon({ map: rk, tri: .30, icol: 1 }), gs = [0, 1, 2].map(k => lump(1, 3, 5 + k * 9, .30, { sy: .72, freq: 1.2, facet: 9 }));
    const a = [[], [], []], b = [[], [], []]; for (let i = 0; i < 900 && a.flat().length < 60; i++) { const x = (r() - .5) * 104, z = (r() - .5) * 84, q = this.rr(x, z); if (q > .80 || q < .3 || this.clear(x, z, .8)) continue; const s = .35 + r() * .9; a[r() * 3 | 0].push({ x, z, ry: r() * 6.28, s, sink: s * .35, c: [.95 + r() * .1, .95 + r() * .1, 1] }); }
    // beach and reef rocks in little families
    for (const [cx, cz, big] of [[14, 42, 1.0], [-15.5, 40, 1.3], [27, 37, 1.5], [-26, 38.5, .8], [36, 33, 1.2], [9.5, 51, .8], [-20, 49, 1.6], [24, 52, 1.8], [58, 6, 1.7], [-56, 12, 1.6], [6, -44, 2], [-30, -38, 2], [35, -34, 2.2]]) for (let k = 0; k < 4; k++) { const w = r() * 6.28, d = k ? big * (1 + r() * .8) : 0, s = big * (k ? .30 + r() * .3 : 1); b[r() * 3 | 0].push({ x: cx + Math.cos(w) * d, z: cz + Math.sin(w) * d, y: height(cx, cz) + s * .12, ry: r() * 6.28, s, c: [1, .97, 1] }); }
    for (let k = 0; k < 3; k++) { this.scatter(gs[k], m, a[k], { icol: 1 }); this.scatter(gs[k], mB, b[k], { icol: 1 }); }
    // sea stacks on the horizon
    const st = new B(); for (const [x, z, s, h] of [[-120, 210, 13, 34], [-98, 222, 8, 20], [165, 170, 15, 28], [186, 196, 9, 44], [-210, 60, 16, 30], [230, -20, 18, 36], [-150, -170, 20, 40], [60, -230, 18, 30], [92, -222, 11, 48]]) { st.add(lump(1, 3, x, .24, { freq: 1.3 }), M4(x, h * .30, z, 0, x, 0, s, h * .72, s), v => v.y > h * .66 ? [.55, .82, .45] : [.80, .76, .86]); }
    this.stacks = this.mesh(st.build(), toon({ map: rk, tri: 1.1, vcol: 1, ink: .7 }), null, false);
    // pebbles, shells, starfish on the sand
    const pb = new B(), q = rng(131); for (let i = 0; i < 260; i++) { const a = .7 + q() * 1.75, d = .80 + q() * .17, x = Math.cos(a) * 58 * d, z = Math.sin(a) * 46 * d, y = height(x, z); if (y < .12) continue; const k = q(), s = .04 + q() * .06; if (k < .6) pb.add(sph(1, 7, 5), M4(x, y + s * .3, z, 0, q() * 6, 0, s * 1.3, s * .7, s), ['#cfc3cf', '#a99cae', '#f2e6da', '#d8a98a'][q() * 4 | 0]); else if (k < .85) pb.add(cone(1, 1.6, 7), M4(x, y + s * .5, z, 1.3, q() * 6, 0, s * 1.1), ['#ffc1a6', '#fff0e0', '#ff9fae'][q() * 3 | 0]); else for (let j = 0; j < 5; j++) { const w = j * 1.2566 + q(); pb.add(cone(.35, 1, 5), M4(x + Math.cos(w) * .07, y + .03, z + Math.sin(w) * .07, 0, -w, -1.57, .16, .16, .16), '#ff7f50'); } } this.pebbles = this.mesh(pb.build(), toon({ vcol: 1, ink: .7 }), null, true);
  }

  // ---------- light ----------
  light(p, o = {}) {
    const L = { ...PRESETS[typeof p === 'string' ? p : (p.preset || 'noon')], ...(typeof p === 'object' ? p : {}), ...o }, d = U.uSunDir.value; const e = L.el * Math.PI / 180, a = L.az * Math.PI / 180; d.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).normalize();
    const c = (u, h, k = 1) => u.value.copy(h.isVector3 ? h : lin(h)).multiplyScalar(k); c(U.uSunCol, L.sun, L.sunK); c(U.uSkyCol, L.amb, L.ambK); c(U.uGndCol, L.gnd, L.gndK); c(U.uFogCol, L.fog); c(U.uFogSun, L.fogSun ?? L.fog); U.uFog.value.set(L.fogD, L.fogH ?? 0, L.fog0 ?? 20, L.fogMax ?? .9); c(U.uRim, L.rim ?? '#bcd8ff', L.rimK ?? .5); U.uWet.value = L.wet ?? 0;
    const S = this.S; c(S.uZen, L.zen); c(S.uMidS, L.mid); c(S.uHor, L.hor); c(S.uSunG, L.glow ?? L.sun); S.uSunD.value.copy(L.skySun ? V3(...L.skySun).normalize() : d); S.uDisc.value = L.disc ?? 1; S.uStars.value = L.stars ?? 0; S.uStorm.value = L.storm ?? 0; S.uFlashS.value = L.flash ?? 0; S.uMoon.value = L.moon ?? 0;
    const W = this.W; c(W.uDeep, L.deep ?? '#1769b5'); c(W.uMid, L.wmid ?? '#24b6cc'); c(W.uShal, L.shal ?? '#86efd9'); c(W.uSkyR, L.skyR ?? L.hor); W.uGlit.value = L.glit ?? 1; W.uFoam.value = L.foam ?? 1; W.uSea.value.set(L.sea ?? 1, L.big ?? 0, L.tide ?? 0, 0);
    for (const m of this.cloudMats) { c(m.uniforms.uTint, L.cloud ?? '#ffffff', L.cloudK ?? 1); m.uniforms.uOp.value = L.cloudO ?? 1; }
    this.L = L; return L;
  }
  frame(cam, t) { this.sky.position.copy(cam.position); this.water.position.set(cam.position.x, 0, cam.position.z); for (const c of this.clouds) { const u = c.userData, a = u.a + t * u.v; c.position.set(Math.cos(a) * u.d + cam.position.x * .6, u.y, Math.sin(a) * u.d + cam.position.z * .6); c.scale.setScalar(u.s); c.rotation.y = Math.atan2(cam.position.x - c.position.x, cam.position.z - c.position.z); } }
}

// az: 0 = sun over the open sea (south, +z), 90 = east (+x)
export const PRESETS = {
  noon: { az: 38, el: 52, sun: '#fff1d0', sunK: 1.20, amb: '#a9c8ff', ambK: .60, gnd: '#e8c9a0', gndK: .36, fog: '#bfe6fb', fogSun: '#fff3d2', fogD: .0022, fog0: 26, zen: '#1878e2', mid: '#4fb2f4', hor: '#cdf0ff', rimK: .45 },
  warm: { az: 62, el: 30, sun: '#ffe0b2', sunK: 1.32, amb: '#b9b8f2', ambK: .58, gnd: '#f0b98a', gndK: .36, fog: '#ffe3c2', fogSun: '#ffd08a', fogD: .0030, fog0: 22, zen: '#3b84dc', mid: '#8cc4ee', hor: '#ffe6c4', glow: '#ffdf9a', cloud: '#fff0dd', deep: '#2468ae', wmid: '#35b2c2', shal: '#9fecca', rim: '#ffd9a8', rimK: .55 },
  morning: { az: 105, el: 26, sun: '#ffe6c0', sunK: 1.22, amb: '#b4d4ff', ambK: .66, gnd: '#d9d3b8', gndK: .36, fog: '#d9f0f2', fogSun: '#ffe9c8', fogD: .0055, fog0: 14, zen: '#4c9be6', mid: '#9ad6f3', hor: '#fbeedd', cloud: '#fff6ee', deep: '#2a7cba', wmid: '#4cc3cb', shal: '#aef2de', rim: '#ffeccc' },
  jungle: { az: 25, el: 58, sun: '#fff0b8', sunK: 1.42, amb: '#8fd0c4', ambK: .50, gnd: '#7fae7a', gndK: .34, fog: '#9fe0c6', fogSun: '#f6f7b6', fogD: .014, fog0: 7, fogMax: .8, zen: '#2f8fe0', mid: '#7fd0f0', hor: '#dcf7ea', rim: '#d6ffb8', rimK: .6 },
  dusk: { az: -52, el: 13, sun: '#ff9a5a', sunK: 1.5, amb: '#a58ae0', ambK: .60, gnd: '#d98a8a', gndK: .34, fog: '#ffb38a', fogSun: '#ffc46a', fogD: .0045, fog0: 16, zen: '#4a4fb8', mid: '#c97ac0', hor: '#ffc07a', glow: '#ffb35a', cloud: '#ffc2b0', deep: '#4b4aa6', wmid: '#a56fc0', shal: '#ffb59a', skyR: '#ffb98a', rim: '#ffb070', rimK: .9 },
  night: { az: -28, el: 40, sun: '#8fb0ff', sunK: .46, amb: '#4a5fc0', ambK: .40, gnd: '#3a3a78', gndK: .30, fog: '#26357e', fogSun: '#6f86d8', fogD: .0075, fog0: 12, zen: '#0d1550', mid: '#1f2f86', hor: '#4a5cb8', glow: '#a9bcff', disc: 0, moon: 1, stars: 1, cloud: '#5a68b8', cloudO: .55, deep: '#142a78', wmid: '#2450a0', shal: '#4f86c8', skyR: '#5a72d0', glit: 1.6, foam: .75, rim: '#8fb0ff', rimK: .8 },
  storm: { az: 20, el: 48, sun: '#b4c8f4', sunK: .52, amb: '#7c90d2', ambK: .68, gnd: '#4a4f7a', gndK: .34, fog: '#5a6aa6', fogSun: '#7d8cc4', fogD: .020, fog0: 6, fogMax: .92, zen: '#1c2350', mid: '#3d4a86', hor: '#7484bc', glow: '#8fa0d8', disc: 0, storm: 1, cloudO: 0, deep: '#1b3a74', wmid: '#2f6a96', shal: '#6fb0c0', skyR: '#6f80b8', glit: .15, sea: 1.6, big: 1.1, rim: '#aac4ff', rimK: .9, wet: 1 },
};
