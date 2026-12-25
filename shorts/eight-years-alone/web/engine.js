// Renderer: toon-lit 3D world, own shadow pass, ink outlines, AO, bloom, DOF, motion blur, grade.
// Everything is a pure function of the frame number: no clocks, no Math.random.
import * as THREE from './vendor/three.module.js';
export { THREE };

export const OUT_W = 1080, OUT_H = 1920, FPS = 30;

// ---------- small maths ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const smoother = t => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = t => Math.pow(clamp(t), 3);
export const easeInOut = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const back = (t, s = 1.9) => { t = clamp(t); const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
export const spring = (t, freq = 3, damp = 5) => t <= 0 ? 0 : 1 - Math.exp(-damp * t) * Math.cos(freq * Math.PI * 2 * t);
export const seg = (f, a, b, e = smooth) => e(inv(a, b, f));
export const pulse = (f, a, b) => Math.sin(Math.PI * inv(a, b, f));
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise1(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1; }
export function noise2(x, y, seed = 0) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  const h = (p, q) => { const s = Math.sin(p * 127.1 + q * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
  return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v) * 2 - 1;
}
export const fbm = (x, y, s = 0) => noise2(x, y, s) * .55 + noise2(x * 2.1, y * 2.1, s + 3) * .28 + noise2(x * 4.3, y * 4.3, s + 7) * .17;
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const lin = hex => { const c = new THREE.Color(hex); return V3(c.r, c.g, c.b); };

// ---------- shared uniforms ----------
export const U = {
  uTime: { value: 0 }, uPass: { value: 0 },
  uSunDir: { value: V3(.4, .8, .3) }, uSunCol: { value: V3(1, 1, 1) }, uSkyCol: { value: V3(.5, .6, .8) }, uGndCol: { value: V3(.4, .35, .3) },
  uFogCol: { value: V3(.7, .85, 1) }, uFogSun: { value: V3(1, .9, .7) }, uFog: { value: new THREE.Vector4(.004, 0, 20, .9) },
  uRim: { value: V3(.2, .25, .3) }, uWind: { value: new THREE.Vector4(1, .3, 1, 0) }, // dir.xz, strength, gust phase
  uShadowMat: { value: new THREE.Matrix4() }, uShadowTex: { value: null }, uShadow: { value: new THREE.Vector4(1 / 2048, .0012, 1, 1.6) },
  uPt: { value: V3(0, -999, 0) }, uPtCol: { value: V3(0, 0, 0) }, uPtR: { value: 6 },     // one warm point light (fire, lantern)
  uPt2: { value: V3(0, -999, 0) }, uPtCol2: { value: V3(0, 0, 0) }, uPtR2: { value: 6 },
  uWet: { value: 0 },
};

export const GLSL_LIGHT = /* glsl */`
uniform float uTime, uPass, uWet;
uniform vec3 uSunDir, uSunCol, uSkyCol, uGndCol, uFogCol, uFogSun, uRim;
uniform vec4 uFog, uShadow;
uniform highp sampler2DShadow uShadowTex;
uniform vec3 uPt, uPtCol, uPt2, uPtCol2; uniform float uPtR, uPtR2;
float shadowAt(vec4 sc, float ndl){
  vec3 p = sc.xyz / sc.w * .5 + .5;
  if (p.x < .002 || p.y < .002 || p.x > .998 || p.y > .998 || p.z > 1.) return 1.;
  float b = uShadow.y * (1. + 3. * (1. - clamp(ndl, 0., 1.)));
  float r = uShadow.x * uShadow.w, s = 0.;
  s += texture(uShadowTex, vec3(p.xy + r * vec2(-.94, -.40), p.z - b));
  s += texture(uShadowTex, vec3(p.xy + r * vec2(.95, -.77), p.z - b));
  s += texture(uShadowTex, vec3(p.xy + r * vec2(-.09, .93), p.z - b));
  s += texture(uShadowTex, vec3(p.xy + r * vec2(.34, .10), p.z - b));
  s += texture(uShadowTex, vec3(p.xy + r * vec2(-.70, .45), p.z - b));
  s += texture(uShadowTex, vec3(p.xy + r * vec2(.20, -.85), p.z - b));
  return mix(1., s / 6., uShadow.z);
}
vec3 fogIt(vec3 c, vec3 wp, vec3 V){
  float d = max(distance(wp, cameraPosition) - uFog.z, 0.);
  float f = 1. - exp(-d * uFog.x);
  f *= mix(1., exp(-max(wp.y, 0.) * uFog.y), step(.0001, uFog.y));
  f = min(f, uFog.w);
  float g = pow(clamp(dot(-V, normalize(uSunDir * vec3(1., .35, 1.))), 0., 1.), 5.);
  return mix(c, mix(uFogCol, uFogSun, g * .75), f);
}
vec3 ptLight(vec3 wp, vec3 N){
  vec3 d = uPt - wp; float l = length(d); float a = pow(clamp(1. - l / uPtR, 0., 1.), 1.6) * smoothstep(-.35, .55, dot(N, d / max(l, .001)));
  vec3 e = uPt2 - wp; float m = length(e); float b = pow(clamp(1. - m / uPtR2, 0., 1.), 1.6) * smoothstep(-.35, .55, dot(N, e / max(m, .001)));
  return uPtCol * a + uPtCol2 * b;
}`;

const VERT = /* glsl */`
uniform mat4 uShadowMat; uniform vec4 uWind; uniform float uTime;
#ifdef WIND
attribute float aWind;
#endif
#ifdef VCOL
attribute vec3 aCol; varying vec3 vCol;
#endif
#ifdef ICOL
attribute vec3 iCol; varying vec3 vICol;
#endif
varying vec3 vN, vW; varying vec2 vUv; varying vec4 vS; varying vec3 vO, vON;
uniform vec4 uUv;
void main(){
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
  M = modelMatrix * instanceMatrix;
  #endif
  vec3 p = position;
  vO = p; vON = normal;
  vec4 wp = M * vec4(p, 1.);
  #ifdef WIND
  vec3 o = M[3].xyz; float ph = o.x * .37 + o.z * .53;
  float sway = sin(uTime * 1.35 + ph) * .55 + sin(uTime * 2.9 + ph * 1.7 + p.x * .8) * .28 + sin(uTime * 6.1 + p.y * 1.3 + p.z * 2.1 + ph) * .10;
  float g = aWind * uWind.z;
  wp.xz += uWind.xy * g * (sway + uWind.w);
  wp.y -= g * g * .12 * abs(sway + uWind.w);
  #endif
  vW = wp.xyz;
  vN = normalize(mat3(M) * normal);
  vUv = uv * uUv.xy + uUv.zw;
  #ifdef VCOL
  vCol = aCol;
  #endif
  #ifdef ICOL
  vICol = iCol;
  #endif
  vS = uShadowMat * vec4(wp.xyz + vN * .02, 1.);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */`
layout(location = 0) out highp vec4 oC;
layout(location = 1) out highp vec4 oN;
${GLSL_LIGHT}
varying vec3 vN, vW; varying vec2 vUv; varying vec4 vS; varying vec3 vO, vON;
#ifdef VCOL
varying vec3 vCol;
#endif
#ifdef ICOL
varying vec3 vICol;
#endif
uniform sampler2D uMap; uniform vec3 uColor, uEmis; uniform float uAlphaTest, uInk, uId, uTri, uSpec, uFlat, uOpacity, uReveal, uSelf; uniform vec3 uTop; uniform float uTopAmt;
/*PARS*/
vec3 tri(vec3 p, vec3 n){
  vec3 w = pow(abs(n), vec3(5.)); w /= w.x + w.y + w.z;
  return texture(uMap, p.zy * uTri).rgb * w.x + texture(uMap, p.xz * uTri).rgb * w.y + texture(uMap, p.xy * uTri).rgb * w.z;
}
void main(){
  vec3 alb = uColor; float a = uOpacity;
  #ifdef MAP
    #ifdef TRI
    alb *= tri(vO, normalize(vON));
    #else
    vec4 t = texture(uMap, vUv); alb *= t.rgb; a *= t.a;
    #endif
  #endif
  if (a < uAlphaTest) discard;
  if (uPass > .5) { oC = vec4(1.); oN = vec4(0.); return; }
  #ifdef VCOL
  alb *= vCol;
  #endif
  #ifdef ICOL
  alb *= vICol;
  #endif
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  #ifdef SOFTN
  N = normalize(vN);
  #endif
  vec3 V = normalize(cameraPosition - vW);
  /*ALB*/
  alb = mix(alb, uTop, uTopAmt * smoothstep(.45, .8, N.y));
  float ndl = dot(N, uSunDir);
  float sh = shadowAt(vS, ndl);
  float l = smoothstep(-.06, .34, ndl) * sh;
  float band = mix(l, smoothstep(.30, .62, l), .55);
  vec3 amb = mix(uGndCol, uSkyCol, N.y * .5 + .5);
  float fr = pow(1. - clamp(dot(N, V), 0., 1.), 3.);
  vec3 lit = amb + uSunCol * band + ptLight(vW, N);
  vec3 c = alb * mix(lit, vec3(dot(lit, vec3(.33))), uFlat);
  c += uRim * fr * (.35 + .65 * smoothstep(-.2, .7, N.y)) * (.4 + .6 * sh) * (.25 + alb);
  float hv = pow(clamp(dot(N, normalize(uSunDir + V)), 0., 1.), mix(46., 90., uWet));
  c += uSunCol * smoothstep(.35, .75, hv) * (uSpec + uWet * .25) * sh * .55;
  c += uEmis + alb * uSelf;
  c = fogIt(c, vW, V);
  oC = vec4(c, a);
  oN = vec4(N, uId + uInk * .45);
}`;

let nextId = 1;
/** Toon material. ink 0..1 = how strongly the outline pass draws it. */
export function toon(o = {}) {
  const d = {};
  if (o.map) d.MAP = 1; if (o.tri) d.TRI = 1; if (o.wind) d.WIND = 1; if (o.vcol) d.VCOL = 1; if (o.icol) d.ICOL = 1; if (o.softN) d.SOFTN = 1;
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG.replace('/*PARS*/', o.pars || '').replace('/*ALB*/', o.alb || ''), defines: d,
    side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, depthWrite: o.depthWrite ?? true,
    uniforms: {
      ...U, uMap: { value: o.map || null }, uColor: { value: lin(o.color ?? 0xffffff) }, uEmis: { value: V3(0, 0, 0) },
      uAlphaTest: { value: o.alphaTest ?? .01 }, uInk: { value: o.ink ?? 1 }, uId: { value: o.id ?? (nextId++ % 200) + 1 }, uTri: { value: o.tri || 1 },
      uSpec: { value: o.spec ?? 0 }, uFlat: { value: 0 }, uOpacity: { value: o.opacity ?? 1 }, uReveal: { value: 1 }, uSelf: { value: o.self ?? 0 },
      ...(o.uniforms || {}), uTop: { value: lin(o.top ?? 0xffffff) }, uTopAmt: { value: o.topAmt ?? 0 }, uUv: { value: new THREE.Vector4(o.rx ?? 1, o.ry ?? 1, 0, 0) },
    },
  });
  if (o.emissive) m.uniforms.uEmis.value.copy(lin(o.emissive)).multiplyScalar(o.emis ?? 1);
  return m;
}

// ---------- unlit card material (characters, painted sprites) ----------
const CARD_FRAG = /* glsl */`
layout(location = 0) out highp vec4 oC;
layout(location = 1) out highp vec4 oN;
${GLSL_LIGHT}
varying vec3 vN, vW; varying vec2 vUv; varying vec4 vS; varying vec3 vO, vON;
uniform sampler2D uMap; uniform vec3 uTint, uRimC; uniform vec2 uRimD; uniform float uCut, uOp, uFogK, uGlow, uDepthCut;
void main(){
  vec4 t = texture(uMap, vUv);
  if (uPass > .5) { if (t.a < .5) discard; oC = vec4(1.); oN = vec4(0.); return; }
  if (t.a < uCut) discard;
  vec3 c = t.rgb;
  float e = texture(uMap, vUv + uRimD).a;
  vec3 V = normalize(cameraPosition - vW);
  c = c * uTint;
  { float lu = dot(t.rgb, vec3(.4)); c += uRimC * (1. - smoothstep(.10, .85, e)) * t.a * smoothstep(.02, .16, lu) * (.30 + t.rgb); }
  vec3 pl = ptLight(vW, vec3(0., .2, 0.) + V * .8);
  c += t.rgb * pl * .8;
  c += t.rgb * uGlow;
  c = mix(c, fogIt(c, vW, V), uFogK);
  float a = t.a * uOp;
  oC = vec4(c, a);
  oN = vec4(0., 0., 0., uDepthCut > 1. ? 0. : 1.);
}`;
export function cardMat(o = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: CARD_FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: o.depthWrite ?? true,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      ...U, uMap: { value: o.map || null }, uTint: { value: V3(1, 1, 1) }, uRimC: { value: V3(0, 0, 0) }, uRimD: { value: new THREE.Vector2(.006, .008) },
      uCut: { value: o.cut ?? .35 }, uOp: { value: 1 }, uFogK: { value: o.fog ?? 1 }, uGlow: { value: o.glow ?? 0 }, uDepthCut: { value: .4 },
      uUv: { value: new THREE.Vector4(1, 1, 0, 0) },
    },
  });
}

// ---------- pipeline ----------
export class Pipeline {
  constructor(canvas, scale = 1) {
    this.W = Math.round(OUT_W * scale); this.H = Math.round(OUT_H * scale); this.scale = scale;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.setSize(this.W, this.H, false); r.autoClear = false; r.shadowMap.enabled = false; r.info.autoReset = false;
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
    this.setShadowSize(2048);
    this.lightCam = new THREE.OrthographicCamera(-20, 20, 20, -20, 1, 200); this.lightCam.layers.set(1);
    const mk = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
    this.main = mk(this.W, this.H, { count: 2, samples: 4, depthBuffer: true });
    this.main.depthTexture = new THREE.DepthTexture(this.W, this.H, THREE.FloatType);
    this.main.textures[1].minFilter = this.main.textures[1].magFilter = THREE.NearestFilter;
    this.a = mk(this.W, this.H); this.b = mk(this.W, this.H); this.shotA = mk(this.W, this.H);
    const hw = this.W >> 1, hh = this.H >> 1, qw = this.W >> 2, qh = this.H >> 2;
    this.ao = mk(hw, hh); this.ao2 = mk(hw, hh); this.q1 = mk(qw, qh); this.q2 = mk(qw, qh); this.q3 = mk(qw >> 1, qh >> 1); this.q4 = mk(qw >> 1, qh >> 1);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad);
    this.buildPost(); this.prevVP = new THREE.Matrix4();
  }
  setShadowSize(n) {
    if (this.shadowRT) this.shadowRT.dispose();
    this.shadowRT = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, type: THREE.UnsignedByteType, format: THREE.RedFormat });
    const dt = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter;
    this.shadowRT.depthTexture = dt; U.uShadowTex.value = dt; U.uShadow.value.x = 1 / n;
  }
  mat(frag, uniforms, defs = {}) {
    return new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, defines: defs,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'layout(location=0) out highp vec4 oC; varying vec2 vUv;\n' + frag, uniforms,
    });
  }
  buildPost() {
    const px = new THREE.Vector2(1 / this.W, 1 / this.H), s = this.scale;
    const D = this.main.depthTexture, C = this.main.textures[0], N = this.main.textures[1];
    const linz = 'uniform vec2 uNF; float lz(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }\n';
    this.mAO = this.mat(linz + `uniform sampler2D tD, tN; uniform vec2 px; uniform vec2 uTan; uniform float uR;
      void main(){ float d = texture(tD, vUv).r; if (d >= .99999) { oC = vec4(1.); return; }
        float z = lz(d); vec4 nn = texture(tN, vUv); if (nn.a > .95 && nn.a < 1.05 && dot(nn.rgb, nn.rgb) < .1) { oC = vec4(1.); return; }
        float ang = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831;
        float rad = clamp(uR / (z * uTan.y), .004, .09), o = 0.;
        for (int i = 0; i < 10; i++){ float t = (float(i) + .5) / 10.; float a = ang + float(i) * 2.399963; vec2 q = vec2(cos(a), sin(a) * uTan.x / uTan.y) * rad * sqrt(t);
          float zz = lz(texture(tD, vUv + q).r); float df = z - zz; o += smoothstep(.02 * z * .3 + .015, .25, df) * (1. - smoothstep(uR * 1.2, uR * 3., df)); }
        oC = vec4(1. - o / 10.); }`,
      { tD: { value: D }, tN: { value: N }, px: { value: px }, uNF: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() }, uR: { value: .55 } });
    this.mBlurAO = this.mat(`uniform sampler2D t; uniform vec2 dir; void main(){ float s = texture(t, vUv).r * .4; s += (texture(t, vUv + dir).r + texture(t, vUv - dir).r) * .2; s += (texture(t, vUv + dir * 2.).r + texture(t, vUv - dir * 2.).r) * .1; oC = vec4(s); }`,
      { t: { value: null }, dir: { value: new THREE.Vector2() } });
    // ink + AO: outline drawn on the near side of depth jumps, plus creases from normals and ids
    this.mInk = this.mat(linz + `uniform sampler2D tC, tD, tN, tA; uniform vec2 px; uniform vec3 uInkC, uAoC; uniform float uW, uInkAmt, uAoAmt, uFar;
      void main(){ vec4 c0 = texture(tC, vUv); vec3 c = c0.rgb; float d = texture(tD, vUv).r; vec4 n = texture(tN, vUv);
        float z = lz(d); bool sky = d >= .99999; float ao = texture(tA, vUv).r;
        if (!sky) c *= mix(vec3(1.), mix(uAoC, vec3(1.), ao), uAoAmt * (1. - smoothstep(30., 90., z)));
        float ink = fract(n.a) / .45; float id = floor(n.a + .001);
        bool card = id == 1. && ink < .05 && dot(n.rgb, n.rgb) < .1;
        float e = 0.;
        if (!card && !sky && ink > .02) {
          float w = uW * mix(1.15, .62, smoothstep(6., 60., z));
          for (int i = 0; i < 8; i++){ float a = float(i) * .785398 + .39; vec2 q = vUv + vec2(cos(a), sin(a)) * px * w;
            float dz = lz(texture(tD, q).r); vec4 m = texture(tN, q); float id2 = floor(m.a + .001); bool cd = id2 == 1. && dot(m.rgb, m.rgb) < .1;
            float th = .012 * z + .03; float in2 = fract(m.a) / .45; bool soft = !cd && id2 > 0. && in2 < .04;
            float ed = smoothstep(th * 1.5, th * 4., dz - z);
            float en = (cd || soft) ? 0. : smoothstep(.35, .8, 1. - dot(n.rgb, m.rgb)) * .85 * step(abs(dz - z), th * 6.);
            float ei = (cd || abs(id2 - id) < .5) ? 0. : .8 * step(z, dz + th);
            e += max(ed, max(en, ei)); }
          float fk = ink < .5 ? .26 : 1.; e = clamp((e - .5) / 1.5, 0., 1.) * min(1., ink * 1.15) * uInkAmt * (1. - smoothstep(uFar * .35 * fk, uFar * fk, z));
        }
        c = mix(c, uInkC * (.35 + .65 * c), e * .92);
        oC = vec4(c, c0.a); }`,
      { tC: { value: C }, tD: { value: D }, tN: { value: N }, tA: { value: this.ao.texture }, px: { value: px }, uNF: { value: new THREE.Vector2() }, uInkC: { value: lin('#2a1636') }, uAoC: { value: V3(.42, .34, .55) }, uW: { value: 1.7 * s }, uInkAmt: { value: 1 }, uAoAmt: { value: .8 }, uFar: { value: 220 } });
    this.mBright = this.mat(`uniform sampler2D t; uniform float uT; void main(){ vec3 c = vec3(0.); vec2 p = 1. / vec2(textureSize(t, 0)); for (int i = 0; i < 4; i++) c += texture(t, vUv + p * (vec2(float(i & 1), float(i >> 1)) * 2. - 1.)).rgb; c *= .25; float l = max(c.r, max(c.g, c.b)); oC = vec4(c * smoothstep(uT, uT + .8, l), 1.); }`, { t: { value: null }, uT: { value: 1.05 } });
    this.mBlur = this.mat(`uniform sampler2D t; uniform vec2 dir; void main(){ vec3 c = texture(t, vUv).rgb * .2270; c += (texture(t, vUv + dir * 1.385).rgb + texture(t, vUv - dir * 1.385).rgb) * .3162; c += (texture(t, vUv + dir * 3.231).rgb + texture(t, vUv - dir * 3.231).rgb) * .0703; oC = vec4(c, 1.); }`, { t: { value: null }, dir: { value: new THREE.Vector2() } });
    // depth of field: 40 taps on a golden spiral, per-sample circle-of-confusion test so the background never bleeds over the subject
    this.mDof = this.mat(linz + `uniform sampler2D tC, tD; uniform vec2 px; uniform float uFoc, uMax, uRange;
      float coc(float z){ return uMax * clamp((abs(z - uFoc) - uRange) / max(uFoc * (z < uFoc ? .55 : 2.6), .001), 0., 1.); }
      void main(){ vec3 c = texture(tC, vUv).rgb; float z = lz(texture(tD, vUv).r), r = coc(z); vec3 s = c; float w = 1.;
        for (int i = 1; i < 40; i++){ float t = sqrt(float(i) / 40.), a = float(i) * 2.399963; float rr = t * uMax; vec2 q = vUv + vec2(cos(a), sin(a)) * rr * px;
          float zz = lz(texture(tD, q).r), k = coc(zz); float ok = zz > z + .02 * z ? min(k, r) : k; float g = smoothstep(rr - 1.2, rr + .3, ok); s += texture(tC, q).rgb * g; w += g; }
        oC = vec4(s / w, 1.); }`,
      { tC: { value: null }, tD: { value: D }, px: { value: px }, uNF: { value: new THREE.Vector2() }, uFoc: { value: 5 }, uMax: { value: 7 * s }, uRange: { value: .4 } });
    // camera motion blur: reproject each pixel with last frame's camera
    this.mMB = this.mat(`uniform sampler2D tC, tD, tN; uniform mat4 uInvVP, uPrev; uniform float uK, uSharp;
      bool cd(vec2 u){ vec4 n = texture(tN, u); return uSharp > .5 && floor(n.a + .001) == 1. && dot(n.rgb, n.rgb) < .1; }
      void main(){ if (cd(vUv)) { oC = texture(tC, vUv); return; } float d = texture(tD, vUv).r; vec4 p = uInvVP * vec4(vUv * 2. - 1., d * 2. - 1., 1.); p /= p.w; vec4 q = uPrev * p; vec2 v = q.w > 0. ? (q.xy / q.w * .5 + .5 - vUv) * uK : vec2(0.);
        float l = length(v); if (l > .16) v *= .16 / l; vec3 s = vec3(0.); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        float w = 0.; for (int i = 0; i < 12; i++) { vec2 q = vUv + v * ((float(i) + j) / 12. - .5); float k = cd(q) ? .02 : 1.; s += texture(tC, q).rgb * k; w += k; } oC = vec4(s / w, 1.); }`,
      { tC: { value: null }, tD: { value: D }, tN: { value: N }, uSharp: { value: 0 }, uInvVP: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uK: { value: .55 } });
    this.mGrade = this.mat(`uniform sampler2D tC, tB, tB2; uniform float uBloom, uSat, uCon, uLift, uVig, uExp, uGrain, uFrame; uniform vec3 uMul, uFlash; uniform float uFl;
      vec3 shoulder(vec3 x){ return mix(x, 1. - exp(-(x - .62) / .38) * .38, step(.62, x)); }
      void main(){ vec3 c = texture(tC, vUv).rgb * uExp; c += (texture(tB, vUv).rgb * .6 + texture(tB2, vUv).rgb * .7) * uBloom; c *= uMul;
        c = shoulder(c); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
        float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, uSat); c = mix(c, c * c * (3. - 2. * c), uCon); c = c * (1. - uLift) + uLift * vec3(.9, .82, 1.1);
        vec2 q = (vUv - .5) * vec2(.8, 1.); c *= 1. - uVig * smoothstep(.32, .78, length(q));
        c = mix(c, uFlash, uFl); float g = fract(sin(dot(gl_FragCoord.xy + uFrame, vec2(12.9898, 78.233))) * 43758.5453) - .5; c += g * uGrain;
        oC = vec4(clamp(c, 0., 1.), 1.); }`,
      { tC: { value: null }, tB: { value: null }, tB2: { value: null }, uBloom: { value: .5 }, uSat: { value: 1.16 }, uCon: { value: .35 }, uLift: { value: .025 }, uVig: { value: .22 }, uExp: { value: 1 }, uGrain: { value: .012 }, uFrame: { value: 0 }, uMul: { value: V3(1, 1, 1) }, uFlash: { value: V3(1, 1, 1) }, uFl: { value: 0 } });
    this.mMix = this.mat(`uniform sampler2D a, b; uniform float k; void main(){ oC = mix(texture(a, vUv), texture(b, vUv), k); }`, { a: { value: null }, b: { value: null }, k: { value: 0 } });
    this.mCopy = this.mat(`uniform sampler2D t, o; uniform float uO; void main(){ vec3 c = texture(t, vUv).rgb; vec4 k = texture(o, vUv); c = mix(c, k.rgb, k.a * uO); oC = vec4(c, 1.); }`, { t: { value: null }, o: { value: null }, uO: { value: 0 } });
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.qs, this.quadCam); }
  /** view: {scene, cam, prevCam, light:{az,el,center,size}, dof:{focus,max,range}, grade:{...}, ink, ao, blur} -> renders into target */
  render(view, target) {
    const { scene, cam } = view, r = this.r;
    // --- shadow
    const L = view.light, lc = this.lightCam, dir = U.uSunDir.value;
    const sz = L.size || 14; lc.left = lc.bottom = -sz; lc.right = lc.top = sz; lc.near = 1; lc.far = 260;
    lc.position.copy(L.center).addScaledVector(dir, 120); lc.up.set(0, 1, 0); if (Math.abs(dir.y) > .98) lc.up.set(0, 0, 1); lc.lookAt(L.center); lc.updateMatrixWorld(); lc.updateProjectionMatrix();
    // snap to texels so shadows do not shimmer when the light centre follows the action
    const tex = 2 * sz / this.shadowRT.width, o = V3(0, 0, 0).applyMatrix4(lc.matrixWorldInverse); const dx = o.x - Math.round(o.x / tex) * tex, dy = o.y - Math.round(o.y / tex) * tex;
    const rt = V3(1, 0, 0).applyQuaternion(lc.quaternion), up = V3(0, 1, 0).applyQuaternion(lc.quaternion); lc.position.addScaledVector(rt, dx).addScaledVector(up, dy); lc.updateMatrixWorld();
    U.uShadowMat.value.multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse); U.uShadow.value.y = (L.bias ?? .0009) ; U.uShadow.value.z = L.strength ?? 1; U.uShadow.value.w = L.soft ?? 1.6;
    U.uPass.value = 1; const tx = U.uShadowTex.value; U.uShadowTex.value = this.dummyShadow || (this.dummyShadow = this.mkDummy()); r.setRenderTarget(this.shadowRT); r.setClearColor(0xffffff, 1); r.clear(true, true, false);
    if ((L.strength ?? 1) > 0) r.render(scene, lc);
    U.uPass.value = 0; U.uShadowTex.value = tx;
    // --- main
    r.setRenderTarget(this.main); r.setClearColor(0x000000, 0); r.clear(true, true, false); r.render(scene, cam);
    const nf = new THREE.Vector2(cam.near, cam.far), tan = Math.tan(cam.fov * Math.PI / 360);
    // --- ao
    if (view.ao !== 0) {
      this.mAO.uniforms.uNF.value.copy(nf); this.mAO.uniforms.uTan.value.set(tan * cam.aspect, tan); this.mAO.uniforms.uR.value = view.aoR ?? .5; this.pass(this.mAO, this.ao);
      this.mBlurAO.uniforms.t.value = this.ao.texture; this.mBlurAO.uniforms.dir.value.set(1.3 / this.ao.width, 0); this.pass(this.mBlurAO, this.ao2);
      this.mBlurAO.uniforms.t.value = this.ao2.texture; this.mBlurAO.uniforms.dir.value.set(0, 1.3 / this.ao.height); this.pass(this.mBlurAO, this.ao);
    }
    const I = this.mInk.uniforms; I.uNF.value.copy(nf); I.uAoAmt.value = view.ao ?? .8; I.uInkAmt.value = view.ink ?? 1; I.uFar.value = view.inkFar ?? 220; this.pass(this.mInk, this.a);
    let cur = this.a, oth = this.b;
    // --- dof
    if (view.dof && view.dof.max > .3) { const D = this.mDof.uniforms; D.tC.value = cur.texture; D.uNF.value.copy(nf); D.uFoc.value = view.dof.focus; D.uMax.value = view.dof.max * this.scale; D.uRange.value = view.dof.range ?? .5; this.pass(this.mDof, oth); [cur, oth] = [oth, cur]; }
    // --- motion blur
    cam.updateMatrixWorld(); const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (view.prevCam && view.blur !== 0) {
      const p = view.prevCam; p.updateMatrixWorld(); const pv = new THREE.Matrix4().multiplyMatrices(p.projectionMatrix, p.matrixWorldInverse);
      const M = this.mMB.uniforms; M.tC.value = cur.texture; M.uInvVP.value.copy(vp).invert(); M.uPrev.value.copy(pv); M.uK.value = view.blur ?? .55; M.uSharp.value = view.sharp ? 1 : 0; this.pass(this.mMB, oth); [cur, oth] = [oth, cur];
    }
    // --- bloom
    this.mBright.uniforms.t.value = cur.texture; this.mBright.uniforms.uT.value = view.bloomT ?? 1.02; this.pass(this.mBright, this.q1);
    const bl = (s, t, x, y) => { this.mBlur.uniforms.t.value = s.texture; this.mBlur.uniforms.dir.value.set(x / s.width, y / s.height); this.pass(this.mBlur, t); };
    bl(this.q1, this.q2, 1, 0); bl(this.q2, this.q1, 0, 1); bl(this.q1, this.q3, 1.5, 0); bl(this.q3, this.q4, 0, 1.5); bl(this.q4, this.q3, 2.4, 0); bl(this.q3, this.q4, 0, 2.4);
    const G = this.mGrade.uniforms, g = view.grade || {}; G.tC.value = cur.texture; G.tB.value = this.q1.texture; G.tB2.value = this.q4.texture;
    G.uBloom.value = g.bloom ?? .5; G.uSat.value = g.sat ?? 1.16; G.uCon.value = g.con ?? .35; G.uLift.value = g.lift ?? .025; G.uVig.value = g.vig ?? .22; G.uExp.value = g.exp ?? 1; G.uFrame.value = view.frame || 0;
    G.uMul.value.set(...(g.mul || [1, 1, 1])); G.uFlash.value.set(...(g.flash || [1, 1, 1])); G.uFl.value = g.fl ?? 0; G.uGrain.value = g.grain ?? .012;
    this.pass(this.mGrade, target);
  }
  mkDummy() { const t = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; const rt = new THREE.WebGLRenderTarget(1, 1); rt.depthTexture = t; this.r.setRenderTarget(rt); this.r.clear(); return t; }
  /** put the finished frame (texture) plus a caption overlay on the canvas */
  present(tex, overlay) { const m = this.mCopy.uniforms; m.t.value = tex; m.o.value = overlay || tex; m.uO.value = overlay ? 1 : 0; this.pass(this.mCopy, null); }
  mix(aTex, bTex, k, target) { const m = this.mMix.uniforms; m.a.value = aTex; m.b.value = bTex; m.k.value = k; this.pass(this.mMix, target); }
}
