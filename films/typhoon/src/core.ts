// The render core for this film, tuned for a CPU rasteriser (Mesa llvmpipe). Per sub-frame: normals + depth, colour,
// then one pass that does contact shading (AO), depth of field and ink lines and adds into the accumulator. Sub-frames are
// jittered by a fraction of a pixel, so they give the motion blur and the antialiasing together (4x MSAA cost 500 ms).
// Once per frame: a small bloom, then the grade.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const quadVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export interface Grade { exposure: number; lift: number; liftTint: [number, number, number]; gain: number; sat: number; warm: number; contrast: number; gamma: number; flash: number; vig: number; storm: number }
export const GRADE: Grade = { exposure: 1, lift: 0.05, liftTint: [1, 1, 1], gain: 1, sat: 1, warm: 0, contrast: 1, gamma: 1, flash: 0, vig: 0.2, storm: 0 };
export interface ViewOpts { clear: THREE.Color; ink: number; inkFar: number; ao: number; focus: number; aperture: number; shadows: boolean; water: THREE.Object3D[] }
const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export class Core {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  readonly W: number;
  readonly H: number;
  readonly nTarget: THREE.WebGLRenderTarget;
  private cTarget: THREE.WebGLRenderTarget;
  private acc: THREE.WebGLRenderTarget[];
  private b1: THREE.WebGLRenderTarget[];
  private b2: THREE.WebGLRenderTarget[];
  private inkMat: THREE.ShaderMaterial;
  private brightMat: THREE.ShaderMaterial;
  private blurMat: THREE.ShaderMaterial;
  readonly finalMat: THREE.ShaderMaterial;
  private quad = new FullScreenQuad();
  private normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  private swaps: { mesh: THREE.Mesh; normal: THREE.Material; color: THREE.Material | THREE.Material[] }[] = [];
  private layer = 0;
  private sub = 0;

  constructor(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number; noise: THREE.Texture }) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }));
    r.setPixelRatio(1);
    r.setSize(o.width, o.height, false);
    r.autoClear = false;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.NoToneMapping;
    const W = (this.W = Math.round(o.width * o.scale));
    const H = (this.H = Math.round(o.height * o.scale));
    this.camera = new THREE.PerspectiveCamera(45, o.width / o.height, 0.08, 700);
    const rt = (w: number, h: number, depth = false) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: depth });
    this.nTarget = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
    this.cTarget = rt(W, H, true);
    this.acc = [rt(W, H), rt(W, H)];
    this.b1 = [rt(W >> 2, H >> 2), rt(W >> 2, H >> 2)];
    this.b2 = [rt(W >> 4, H >> 4), rt(W >> 4, H >> 4)];
    this.inkMat = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: this.cTarget.texture }, tNormal: { value: this.nTarget.texture }, tDepth: { value: this.nTarget.depthTexture },
        uTexel: { value: new THREE.Vector2(1 / W, 1 / H) }, uNear: { value: 0.08 }, uFar: { value: 700 }, uW: { value: 1.9 * o.scale },
        uInk: { value: new THREE.Color('#0d0b18') }, uInkFar: { value: 60 }, uStrength: { value: 0.8 }, uFocus: { value: 3 }, uAperture: { value: 0 }, uMaxR: { value: 13 * o.scale },
        uAO: { value: 0.6 }, uRot: { value: 0 }, uTan: { value: 0.5 }, uAsp: { value: W / H }, uWeight: { value: 1 },
      },
      vertexShader: quadVert,
      fragmentShader: /* glsl */ `
        uniform sampler2D tColor, tNormal, tDepth; uniform vec2 uTexel; uniform float uNear, uFar, uW, uInkFar, uStrength, uFocus, uAperture, uMaxR, uAO, uRot, uTan, uAsp, uWeight; uniform vec3 uInk;
        varying vec2 vUv;
        float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
        float D(vec2 o) { return lin(texture2D(tDepth, vUv + o).x); }
        vec3 N(vec2 o) { return texture2D(tNormal, vUv + o).xyz * 2.0 - 1.0; }
        float coc(float d) { return clamp(abs(1.0 / max(d, 0.05) - 1.0 / uFocus) * uAperture, 0.0, 1.0); }
        float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
        void main() {
          vec3 col = texture2D(tColor, vUv).rgb;
          float d0 = D(vec2(0.0));
          float c0 = 0.0;
          float an = hash(gl_FragCoord.xy) * 6.2831 + uRot;
          if (uAperture > 0.0) {
            c0 = coc(d0);
            vec3 a = col; float ws = 1.0;
            for (int i = 1; i < 15; i++) {
              float fi = float(i); float r = sqrt(fi / 15.0); float t = fi * 2.39996 + an;
              vec2 off = vec2(cos(t), sin(t)) * r * uMaxR * uTexel;
              float di = D(off); float ci = coc(di);
              float eff = di < d0 ? ci : min(ci, c0);
              float w = smoothstep(r - 0.12, r, eff);
              a += texture2D(tColor, vUv + off).rgb * w; ws += w;
            }
            col = a / ws;
          }
          vec4 nv = texture2D(tNormal, vUv);
          vec3 n0 = nv.xyz * 2.0 - 1.0;
          float veil = 1.0 - smoothstep(0.03, 0.4, 1.0 - nv.a);
          // contact shading: six taps in the hemisphere, turned every sub-frame, so three sub-frames make eighteen
          if (uAO > 0.0 && d0 < 60.0) {
            float rad = 0.34; float occ = 0.0;
            vec2 pr = vec2(rad / (d0 * uTan * uAsp), rad / (d0 * uTan)) * 0.5;
            pr = min(pr, vec2(0.09));
            for (int i = 0; i < 6; i++) {
              float t = an + float(i) * 1.0472; float r = (float(i) + 0.6) / 6.0;
              vec2 o = vec2(cos(t), sin(t)) * r;
              float di = D(o * pr);
              vec3 v = vec3(o * rad, d0 - di);
              float l = length(v) + 1e-4;
              occ += max(0.0, dot(n0, v / l) - 0.12) * smoothstep(rad * 1.6, rad * 0.4, l);
            }
            col *= 1.0 - min(0.75, occ / 6.0 * 2.1) * uAO * veil;
          }
          if (uStrength > 0.001) {
            vec2 dx = vec2(uTexel.x * uW, 0.0), dy = vec2(0.0, uTexel.y * uW);
            float lap = abs(D(-dx) + D(dx) - 2.0 * d0) + abs(D(-dy) + D(dy) - 2.0 * d0);
            float e = smoothstep(0.02, 0.06, lap / max(d0, 1e-3));
            float ne = max(max(1.0 - dot(n0, N(dx)), 1.0 - dot(n0, N(-dx))), max(1.0 - dot(n0, N(dy)), 1.0 - dot(n0, N(-dy))));
            e = max(e, smoothstep(0.3, 0.55, ne));
            e *= 1.0 - smoothstep(uInkFar * 0.3, uInkFar, d0) * 0.8;
            e *= (1.0 - smoothstep(0.12, 0.45, c0)) * veil;
            col = mix(col, uInk * min(col * 0.6 + 0.4, vec3(1.0)), clamp(e * uStrength, 0.0, 1.0));
          }
          gl_FragColor = vec4(min(col, vec3(12.0)) * uWeight, 1.0);
        }`,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false,
    });
    this.brightMat = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, uT: { value: 1 }, uTexel: { value: new THREE.Vector2(1 / W, 1 / H) } }, vertexShader: quadVert, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D t; uniform float uT; uniform vec2 uTexel; varying vec2 vUv;
        void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, (i == 0 || i == 2) ? -1.0 : 1.0); vec3 s = texture2D(t, vUv + o * uTexel).rgb; float l = max(s.r, max(s.g, s.b)); c += s * smoothstep(uT, uT * 1.6, l) / (1.0 + l * 0.15); } gl_FragColor = vec4(c * 0.25, 1.0); }`,
    });
    this.blurMat = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: quadVert, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }`,
    });
    this.finalMat = new THREE.ShaderMaterial({
      uniforms: {
        t: { value: null }, tB1: { value: this.b1[0].texture }, tB2: { value: this.b2[0].texture }, tNoise: { value: o.noise }, uTexel: { value: new THREE.Vector2(1 / W, 1 / H) }, uBloom: { value: 0.4 },
        uExposure: { value: 1 }, uLift: { value: 0.05 }, uLiftTint: { value: new THREE.Vector3(1, 1, 1) }, uGain: { value: 1 }, uSat: { value: 1 }, uWarm: { value: 0 }, uContrast: { value: 1 }, uGamma: { value: 1 }, uFlash: { value: 0 }, uVig: { value: 0.2 }, uStorm: { value: 0 }, uMix: { value: 1 }, uTime: { value: 0 },
      },
      vertexShader: quadVert,
      fragmentShader: /* glsl */ `
        uniform sampler2D t, tB1, tB2, tNoise; uniform vec2 uTexel; uniform float uBloom, uExposure, uLift, uGain, uSat, uWarm, uContrast, uGamma, uFlash, uVig, uStorm, uMix, uTime; uniform vec3 uLiftTint; varying vec2 vUv;
        vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0001)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec3 m = texture2D(t, vUv).rgb;
          vec3 q = texture2D(t, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(t, vUv - vec2(uTexel.x, 0.0)).rgb + texture2D(t, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(t, vUv - vec2(0.0, uTexel.y)).rgb;
          vec3 c = max(m + (m - q * 0.25) * 0.28, vec3(0.0)); // a light sharpen: the sub-frame average is a touch soft
          c += (texture2D(tB1, vUv).rgb * 0.6 + texture2D(tB2, vUv).rgb * 0.9) * uBloom;
          // sheets of wind-driven rain and mist crossing the lens
          if (uStorm > 0.0) {
            vec2 p = vec2(vUv.x * 0.5625, vUv.y); mat2 R = mat2(0.80, 0.60, -0.60, 0.80); p = R * p;
            float a = texture2D(tNoise, vec2(p.x * 0.55 + uTime * 0.9, p.y * 2.6 + uTime * 0.35)).r;
            float b = texture2D(tNoise, vec2(p.x * 0.3 + uTime * 0.55, p.y * 5.2 - uTime * 0.2)).r;
            c += vec3(0.32, 0.44, 0.78) * uStorm * smoothstep(0.42, 0.85, a) * (0.35 + b);
          }
          c = toSRGB(aces(c * uExposure));
          c = clamp((c - 0.5) * uContrast + 0.5, 0.0, 1.0);
          c = pow(c, vec3(uGamma));
          c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uSat);
          c += vec3(uWarm, uWarm * 0.25, -uWarm * 0.6);
          vec3 lf = uLift * uLiftTint;
          c = lf + c * (uGain - lf);
          vec2 v = (vUv - 0.5) * vec2(0.8, 1.0); c *= 1.0 - uVig * smoothstep(0.25, 0.75, length(v));
          c = mix(c, vec3(0.86, 0.92, 1.0), clamp(uFlash, 0.0, 1.0));
          c += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 160.0;
          gl_FragColor = vec4(clamp(c, 0.0, 1.0) * uMix, uMix);
        }`,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false,
    });
  }

  /** every mesh on layer 0 gets a normal material for the ink and AO; call once the world is built */
  collect(scene: THREE.Object3D) {
    this.swaps = [];
    scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.layers.isEnabled(0)) this.swaps.push({ mesh: m, normal: (m.userData.normalMaterial as THREE.Material) ?? this.normalMat, color: m.material }); });
  }
  private pass(m: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.renderer.setRenderTarget(target); this.quad.render(this.renderer); }
  begin() { const r = this.renderer; r.setClearColor(0x000000, 1); for (const a of this.acc) { r.setRenderTarget(a); r.clear(); } this.layer = 0; this.sub = 0; }
  setLayer(i: number) { this.layer = i; this.sub = 0; }

  /** draw the scene from this.camera and add it into the accumulator with this weight */
  view(scene: THREE.Scene, weight: number, o: ViewOpts) {
    const r = this.renderer, cam = this.camera;
    this.sub++;
    const jx = halton(this.sub, 2) - 0.5, jy = halton(this.sub, 3) - 0.5;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] += (2 * jx) / this.W;
    cam.projectionMatrix.elements[9] += (2 * jy) / this.H;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    r.shadowMap.needsUpdate = false;
    // 1. normals and depth
    for (const s of this.swaps) { s.color = s.mesh.material; s.mesh.material = s.normal; }
    cam.layers.set(0);
    r.setRenderTarget(this.nTarget);
    r.setClearColor(new THREE.Color(0.5, 0.5, 1.0), 1);
    r.clear();
    const fog = scene.fog; scene.fog = null;
    r.render(scene, cam);
    for (const s of this.swaps) s.mesh.material = s.color;
    // water writes how much it hides into the alpha: no ink or contact shade shows through it
    const wet = o.water.filter((w) => w.visible);
    if (wet.length) { for (const w of wet) { const m = w as THREE.Mesh; m.userData.color = m.material; m.material = m.userData.veil; } cam.layers.set(3); r.render(scene, cam); for (const w of wet) (w as THREE.Mesh).material = w.userData.color; }
    scene.fog = fog;
    // 2. colour
    cam.layers.enableAll();
    r.shadowMap.needsUpdate = o.shadows;
    r.setRenderTarget(this.cTarget);
    r.setClearColor(o.clear, 1);
    r.clear();
    r.render(scene, cam);
    // 3. AO, depth of field, ink, into the accumulator
    const u = this.inkMat.uniforms;
    u.uStrength.value = o.ink; u.uInkFar.value = o.inkFar; u.uFocus.value = Math.max(0.2, o.focus); u.uAperture.value = o.aperture; u.uAO.value = o.ao; u.uRot.value = this.sub * 2.39996; u.uTan.value = Math.tan((cam.fov * Math.PI) / 360); u.uWeight.value = weight;
    this.pass(this.inkMat, this.acc[this.layer]);
  }

  /** bloom, grade and show; with g2 and k > 0 (a dissolve) the two pictures are graded apart and mixed on screen */
  finish(t: number, g: Grade, bloom: [number, number], g2?: Grade, bloom2?: [number, number], k = 0) {
    const r = this.renderer, f = this.finalMat.uniforms;
    r.setRenderTarget(null); r.setClearColor(0x000000, 1); r.clear();
    const one = (i: number, gg: Grade, b: [number, number], w: number) => {
      this.brightMat.uniforms.t.value = this.acc[i].texture; this.brightMat.uniforms.uT.value = b[1];
      this.pass(this.brightMat, this.b1[0]);
      const blur = (p: THREE.WebGLRenderTarget[]) => { const u = this.blurMat.uniforms; u.t.value = p[0].texture; u.d.value.set(1 / p[0].width, 0); this.pass(this.blurMat, p[1]); u.t.value = p[1].texture; u.d.value.set(0, 1 / p[0].height); this.pass(this.blurMat, p[0]); };
      blur(this.b1);
      this.blurMat.uniforms.t.value = this.b1[0].texture; this.blurMat.uniforms.d.value.set(0, 0); this.pass(this.blurMat, this.b2[0]);
      blur(this.b2); blur(this.b2);
      f.t.value = this.acc[i].texture; f.uBloom.value = b[0]; f.uMix.value = w; f.uTime.value = t;
      f.uExposure.value = gg.exposure; f.uLift.value = gg.lift; f.uLiftTint.value.set(...gg.liftTint); f.uGain.value = gg.gain; f.uSat.value = gg.sat; f.uWarm.value = gg.warm; f.uContrast.value = gg.contrast; f.uGamma.value = gg.gamma; f.uFlash.value = gg.flash; f.uVig.value = gg.vig; f.uStorm.value = gg.storm;
      this.pass(this.finalMat, null);
    };
    if (g2 && bloom2 && k > 0) { if (k < 1) one(0, g, bloom, 1 - k); one(1, g2, bloom2, k); } else one(0, g, bloom, 1);
  }
  dispose() { this.renderer.dispose(); }
}
