// Weather: the sky, the flood, the wave, rain, spray, lightning, flying leaves. Every one is a pure function of time.
import * as THREE from 'three';
import { clamp01, lerp, noise1, rng, smoothstep } from './util';
import { V } from './mat';

/** uniforms the sky, the water and the wave share */
export const S = {
  tNoise: { value: null as THREE.Texture | null }, tDepth: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(1080, 1920) }, uTime: { value: 0 }, uFl: { value: 0 }, uFogCol: { value: new THREE.Color() }, uFogD: { value: 0.01 },
  uSunDir: { value: V(0.1, 0.12, 1).normalize() }, uSunCol: { value: new THREE.Color('#ffd9a0') }, uSun: { value: 0 }, uFlDir: { value: V(0, 0.4, -1).normalize() },
  uLampP: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, -99, 0)) }, uLampC: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) },
};
const NEARFAR = 'const float NEAR = 0.08; const float FAR = 700.0; float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * NEAR * FAR / (FAR + NEAR - z * (FAR - NEAR)); }';

// ------------------------------------------------------------------ sky
export class Sky {
  readonly mesh: THREE.Mesh; readonly u: Record<string, { value: any }>;
  constructor() {
    this.u = { ...S, uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uCA: { value: new THREE.Color() }, uCB: { value: new THREE.Color() }, uCover: { value: 0.5 }, uSpeed: { value: 0.05 }, uStars: { value: 0 } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: `varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: /* glsl */ `uniform sampler2D tNoise; uniform vec3 uTop, uMid, uHor, uBot, uCA, uCB, uSunDir, uSunCol, uFlDir; uniform float uCover, uSpeed, uTime, uFl, uSun, uStars; varying vec3 vD;
        float N(vec2 p) { return texture2D(tNoise, p).r; }
        void main() {
          vec3 d = normalize(vD); float y = d.y; float sd = max(dot(d, uSunDir), 0.0);
          vec3 c = y > 0.0 ? mix(mix(uHor, uMid, smoothstep(0.0, 0.22, y)), uTop, smoothstep(0.15, 0.75, y)) : mix(uHor, uBot, clamp(-y * 6.0, 0.0, 1.0));
          c += uSunCol * uSun * (pow(sd, 5.0) * 0.22 + pow(sd, 40.0) * 0.5);
          c = mix(c, uSunCol * 3.2, uSun * smoothstep(0.99885, 0.99905, sd));
          if (uStars > 0.0) { vec2 g = d.xz / (abs(y) + 0.5) * 70.0; vec2 f = fract(g) - 0.5; float r = fract(sin(dot(floor(g), vec2(12.99, 78.23))) * 43758.5); c += uStars * step(0.95, r) * smoothstep(0.1, 0.0, length(f)) * smoothstep(0.1, 0.4, y); }
          if (y > 0.005) {
            vec2 uv = d.xz / (y + 0.16) * 0.17 + vec2(uTime * uSpeed * 0.3, uTime * uSpeed * 0.12);
            float w = N(uv * 0.6 + 0.3) - 0.5; float n = N(uv + w * 0.22) * 0.68 + N(uv * 2.7 - w * 0.2 + uTime * uSpeed * 0.05) * 0.32;
            vec2 ld = normalize(uSunDir.xz + 1e-4) * 0.018; float n2 = N(uv + ld + w * 0.22) * 0.68 + N(uv * 2.7 + ld * 2.0 - w * 0.2 + uTime * uSpeed * 0.05) * 0.32;
            float th = 0.60 - uCover * 0.26; float k = smoothstep(th, th + 0.05, n) * smoothstep(0.0, 0.07, y);
            float lit = clamp((n - n2) * 9.0 + 0.42, 0.0, 1.0); lit = smoothstep(0.2, 0.75, lit) * 0.75 + 0.25 * smoothstep(th + 0.16, th + 0.02, n);
            vec3 cc = mix(uCA, uCB, lit); cc += uSunCol * uSun * pow(sd, 8.0) * 0.55 * lit;
            float fl = uFl * pow(max(dot(d, normalize(uFlDir)), 0.0), 3.0); cc += vec3(0.62, 0.72, 1.0) * fl * (0.35 + lit) * 1.5; c = mix(c, cc, k); c += vec3(0.30, 0.38, 0.72) * fl * (1.0 - k) * 1.1;
          }
          gl_FragColor = vec4(c, 1.0);
        }` });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 28), m); this.mesh.layers.set(1); this.mesh.frustumCulled = false; this.mesh.renderOrder = -5;
  }
}
/** a jagged bolt in a unit plane (0..1 wide, 1 tall), its branches thinner */
export function boltMesh(seed: number) {
  const r = rng(seed); const pos: number[] = [], idx: number[] = []; const seg = (a: number[], b: number[], w0: number, w1: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, k = pos.length / 3; pos.push(a[0] + nx * w0, a[1] + ny * w0, 0, a[0] - nx * w0, a[1] - ny * w0, 0, b[0] + nx * w1, b[1] + ny * w1, 0, b[0] - nx * w1, b[1] - ny * w1, 0); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
  const run = (x: number, y: number, len: number, w: number, drift: number, depth: number) => { const n = Math.ceil(len * 22); let p = [x, y]; for (let i = 0; i < n; i++) { const q = [p[0] + (r() - 0.5) * 0.085 + drift * 0.03, p[1] - (len / n) * (0.7 + r() * 0.6)]; const k = 1 - i / n; seg(p, q, w * (0.35 + 0.65 * k), w * (0.35 + 0.65 * Math.max(0, k - 1 / n))); if (depth < 2 && r() < 0.24) run(q[0], q[1], len * (0.2 + r() * 0.25) * k + 0.05, w * 0.5, (r() - 0.5) * 3.2, depth + 1); p = q; } };
  run(0, 1, 1, 0.0085, 0, 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 6.5, 9), side: THREE.DoubleSide, transparent: true, fog: false, depthWrite: false })); m.layers.set(1); m.frustumCulled = false; m.visible = false; return m;
}

// ------------------------------------------------------------------ the flood
const WAVES: [number, number, number, number, number][] = [[0.42, 0.9, 1.0, 1.9, 0.0], [-0.75, 0.66, 1.7, 2.6, 1.3], [0.95, -0.3, 2.9, 3.4, 2.1], [0.2, -0.98, 4.6, 4.7, 0.6]]; // dir x, z, wavenumber, speed, phase
const WA = [0.5, 0.27, 0.15, 0.08];
/** the flood's height above its level at (x, z), amplitude 1 */
export const ripple = (x: number, z: number, t: number) => WAVES.reduce((a, [dx, dz, k, w, p], i) => a + WA[i] * Math.sin((x * dx + z * dz) * k + t * w + p), 0);
const RIP = `float ripple(vec2 p, float t) { return ${WAVES.map(([dx, dz, k, w, p], i) => `${WA[i].toFixed(3)} * sin(dot(p, vec2(${dx.toFixed(3)}, ${dz.toFixed(3)})) * ${k.toFixed(3)} + t * ${w.toFixed(3)} + ${p.toFixed(3)})`).join(' + ')}; }`;
export class Flood {
  readonly mesh: THREE.Mesh; readonly u: Record<string, { value: any }>;
  constructor() {
    this.u = { ...S, uY: { value: 0 }, uAmp: { value: 0.06 }, uDeep: { value: new THREE.Color('#10247c') }, uShal: { value: new THREE.Color('#2f62d0') }, uFoam: { value: new THREE.Color('#cfe6ff') }, uSky: { value: new THREE.Color('#4a66c8') }, uFlow: { value: new THREE.Vector2(0.2, 1.4) }, uFoamK: { value: 1 }, uFront: { value: 999 }, uRaise: { value: 0 }, uRip: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uRain: { value: 1 }, uRoom: { value: 0 } };
    const v = /* glsl */ `uniform float uTime, uY, uAmp, uFront, uRaise; varying vec3 vW; varying float vH; ${RIP}
      void main() { vec3 p = position; float far = smoothstep(60.0, 20.0, length(p.xz)); float h = ripple(p.xz, uTime); vH = h; float beh = smoothstep(uFront - 1.0, uFront + 9.0, p.z); p.y = uY + h * uAmp * mix(0.6, 1.0, far) * (1.0 + 3.0 * beh * step(uFront, 500.0)) + uRaise * beh; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
    const col = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: v, transparent: true, depthWrite: true,
      fragmentShader: /* glsl */ `uniform sampler2D tNoise, tDepth; uniform vec2 uRes, uFlow; uniform float uTime, uFl, uFogD, uSun, uAmp, uFoamK, uRain, uRoom; uniform vec3 uDeep, uShal, uFoam, uSky, uFogCol, uSunDir, uSunCol; uniform vec3 uLampP[4]; uniform vec3 uLampC[4]; uniform vec4 uRip[8]; varying vec3 vW; varying float vH; ${NEARFAR}
        float H(vec2 q) { return texture2D(tNoise, q * 0.085 + uFlow * uTime * 0.045).r * 0.62 + texture2D(tNoise, q * 0.23 - uFlow * uTime * 0.03).b * 0.38; }
        void main() {
          vec2 p = vW.xz; float dist = distance(cameraPosition, vW); vec3 Vd = normalize(cameraPosition - vW);
          if (uRoom > 0.5) { vec2 q = abs(p - vec2(-8.5, 2.0)); if (q.x < 2.68 && q.y < 3.28) discard; }
          float h0 = H(p), hx = H(p + vec2(0.22, 0.0)), hz = H(p + vec2(0.0, 0.22)); float k = mix(5.5, 1.6, smoothstep(6.0, 50.0, dist)) * (0.45 + uAmp * 6.0);
          vec3 N = normalize(vec3((h0 - hx) * k, 1.0, (h0 - hz) * k)); float fr = pow(1.0 - max(dot(N, Vd), 0.0), 3.0);
          float band = smoothstep(0.42, 0.66, h0 + vH * 0.10); vec3 c = mix(uDeep, uShal, band * 0.62); c = mix(c, uSky, fr * 0.42);
          vec2 sq = vec2(p.x * 0.21 + (h0 - 0.5) * 0.10, p.y * 0.062 + uFlow.y * uTime * 0.055); float n1 = texture2D(tNoise, sq).b, n2 = texture2D(tNoise, sq * vec2(2.3, 2.7) + 0.37).r; float mask = texture2D(tNoise, p * 0.028 - uFlow * uTime * 0.010).r;
          float line = 1.0 - smoothstep(0.0, 0.028 + 0.02 * mask, abs(n1 - 0.5)); float foam = line * smoothstep(0.44, 0.62, mask) * smoothstep(0.35, 0.6, n2) * 0.62; float cr = h0 + vH * 0.11 * min(1.0, uAmp * 9.0); foam = max(foam, smoothstep(0.655, 0.75, cr) * 0.75) * uFoamK * smoothstep(60.0, 12.0, dist);
          // where it meets something: a lacy white edge
          float sd = lin(texture2D(tDepth, gl_FragCoord.xy / uRes).x); vec3 fw = normalize(vW - cameraPosition); float vd = lin(gl_FragCoord.z); float gap = sd - vd; float edge = smoothstep(0.30, 0.02, gap * (0.6 + 1.1 * h0)) * step(-0.02, gap); foam = max(foam, edge * smoothstep(0.36, 0.56, h0 + edge * 0.30) * 0.9);
          for (int i = 0; i < 8; i++) { vec4 r = uRip[i]; if (r.w <= 0.0) continue; float d = distance(p, r.xy); float ring = smoothstep(0.07, 0.0, abs(d - r.z - 0.05 + (h0 - 0.5) * 0.12)); float ring2 = smoothstep(0.05, 0.0, abs(d - r.z * 1.7 - 0.12 * fract(uTime * 1.3 + r.x) + (h0 - 0.5) * 0.2)) * 0.6; foam = max(foam, max(ring * 0.8, ring2 * 0.7) * r.w); }
          vec3 light = vec3(0.0); vec3 R = reflect(-Vd, N);
          for (int i = 0; i < 4; i++) { vec3 L = uLampP[i] - vW; float d2 = dot(L, L); L = normalize(L); float sp = pow(max(dot(R, normalize(L * vec3(1.0, 0.5, 1.0))), 0.0), 34.0); light += uLampC[i] * (0.10 / (1.0 + d2 * 0.25) + 1.5 * sp * smoothstep(0.40, 0.58, h0) / (1.0 + d2 * 0.010)); }
          c = mix(c, uFoam, clamp(foam, 0.0, 1.0)); c += light * (0.26 + foam * 0.10);
          if (uSun > 0.0) { vec3 HV = normalize(Vd + uSunDir); float g = pow(max(dot(N, HV), 0.0), 220.0); float path = pow(max(dot(normalize(R * vec3(1.0, 0.45, 1.0)), normalize(uSunDir * vec3(1.0, 0.45, 1.0))), 0.0), 18.0); c += uSunCol * uSun * (path * (0.35 + 1.5 * smoothstep(0.5, 0.62, h0)) + g * 3.0); }
          if (uRain > 0.0 && dist < 16.0) { vec2 g = p * 3.4; vec2 id = floor(g); float rr = fract(sin(dot(id, vec2(41.3, 289.1))) * 43758.5); float ph = fract(uTime * 2.6 + rr); vec2 o = fract(g) - 0.5 - (vec2(rr, fract(rr * 7.7)) - 0.5) * 0.5; float dr = length(o); c += uFoam * 0.42 * uRain * step(0.45, rr) * smoothstep(0.05, 0.0, abs(dr - ph * 0.34)) * (1.0 - ph) * smoothstep(16.0, 4.0, dist); }
          c *= 1.0 + uFl * 0.9; float fg = 1.0 - exp(-uFogD * uFogD * dist * dist); c = mix(c, uFogCol, fg);
          gl_FragColor = vec4(c, mix(0.55, 0.96, smoothstep(0.0, 0.5, gap)));
        }` });
    const veil = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: v, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      fragmentShader: `uniform float uRoom; varying vec3 vW; varying float vH; void main() { if (uRoom > 0.5) { vec2 q = abs(vW.xz - vec2(-8.5, 2.0)); if (q.x < 2.68 && q.y < 3.28) discard; } gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }` });
    // a grid that is fine near the road and coarse out to sea
    const xs: number[] = [], zs: number[] = []; for (let i = -70; i <= 70; i++) xs.push(Math.sign(i) * (Math.abs(i) * 0.36 + Math.pow(Math.abs(i) / 70, 4) * 300)); for (let i = 0; i <= 190; i++) { const u = i / 190; zs.push(-33.5 + u * 82 + Math.pow(u, 7) * 420); }
    const g = new THREE.BufferGeometry(); const p = new Float32Array(xs.length * zs.length * 3); let k = 0; for (const z of zs) for (const x of xs) { p[k++] = x; p[k++] = 0; p[k++] = z; } const ix: number[] = []; const w = xs.length; for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < w; i++) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, col); this.mesh.userData.veil = veil; this.mesh.layers.set(1); this.mesh.layers.enable(3); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
}

// ------------------------------------------------------------------ the wave: a wall of floodwater that comes down the road
export class Wave {
  readonly mesh: THREE.Mesh; readonly u: Record<string, { value: any }>;
  constructor() {
    this.u = { ...S, uF: { value: 60 }, uH: { value: 7 }, uBase: { value: 0.7 }, uDeep: { value: new THREE.Color('#0b1f6e') }, uMid: { value: new THREE.Color('#1f55b8') }, uGlow: { value: new THREE.Color('#58bfe0') }, uFoam: { value: new THREE.Color('#d6e8fb') } };
    const v = (n: string) => /* glsl */ `uniform sampler2D tNoise; uniform float uF, uH, uBase, uTime; varying vec3 vW; varying vec2 vS; varying vec3 vN;
      vec3 shape(float x, float s) {
        vec2 a = texture2D(tNoise, vec2(x * 0.013 + 0.2, uTime * 0.05)).rb, b = texture2D(tNoise, vec2(x * 0.05, uTime * 0.16 + 0.4)).rb; float H = uH * (0.80 + 0.45 * (a.x - 0.5) * 2.0 * 0.6 + 0.16 * (b.x - 0.5) * 2.0) * smoothstep(75.0, 30.0, abs(x)); float f = uF + (a.y - 0.5) * 9.0 + (b.y - 0.5) * 2.6 + 0.004 * x * x;
        float y, z; if (s < 1.0) { float u = s; y = H * (1.0 - pow(1.0 - u, 1.7)); z = f - H * (0.52 * (1.0 - u) * (1.0 - u) + 0.50 * u * u * u * u); } else { float u = s - 1.0; y = mix(H, H * 0.22, smoothstep(0.0, 1.0, u)) + H * 0.05 * sin(u * 9.0 + x * 0.6 + uTime * 5.0) * u * (1.0 - u) * 4.0; z = f - H * 0.50 + u * H * 3.6; }
        float lip = smoothstep(0.80, 1.0, s) * smoothstep(1.35, 1.0, s); float j = texture2D(tNoise, vec2(x * 0.12 + s, uTime * 0.45)).b - 0.5; y += j * lip * 1.9; z -= j * lip * 1.7; float body = texture2D(tNoise, vec2(x * 0.045, s * 0.35 - uTime * 0.34)).r - 0.5; z -= body * 1.5 * sin(3.14159 * min(s, 1.0)); return vec3(x, uBase + y - 0.25, z); }
      void main() { float x = position.x, s = position.y; vec3 p = shape(x, s); vec3 q = shape(x + 0.35, s) - p, r = shape(x, min(1.99, s + 0.03)) - shape(x, max(0.0, s - 0.03)); vN = normalize(cross(q, r)); ${n} vW = p; vS = vec2(x, s); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
    const m = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: v('if (vN.z > 0.0 && s < 1.0) vN = -vN;'),
      fragmentShader: /* glsl */ `uniform sampler2D tNoise; uniform float uTime, uFl, uFogD; uniform vec3 uDeep, uMid, uGlow, uFoam, uFogCol; uniform vec3 uLampP[4]; uniform vec3 uLampC[4]; varying vec3 vW; varying vec2 vS; varying vec3 vN;
        void main() { float s = vS.y, x = vS.x; vec3 N = normalize(vN); float up = min(s, 1.0); vec4 a = texture2D(tNoise, vec2(x * 0.055, s * 0.42 - uTime * 0.40)); vec4 b = texture2D(tNoise, vec2(x * 0.16, s * 0.9 - uTime * 0.62)); vec4 d = texture2D(tNoise, vec2(x * 0.09 + a.r * 0.1, s * 0.5 - uTime * 0.30));
          vec3 c = mix(uDeep, uMid, smoothstep(0.10, 0.95, up + (a.r - 0.5) * 0.6)); c = mix(c, uGlow, smoothstep(0.74, 1.0, up + (b.r - 0.5) * 0.30) * 0.55 * step(s, 1.05)); c *= 0.62 + 0.40 * clamp(N.y * 0.5 + 0.6, 0.0, 1.0);
          float sx = x + (a.r - 0.5) * 3.0; float t1 = texture2D(tNoise, vec2(sx * 0.115, s * 0.16 - uTime * 0.20)).b, t2 = texture2D(tNoise, vec2(sx * 0.27 + 0.4, s * 0.30 - uTime * 0.33)).b; float st = max(1.0 - smoothstep(0.0, 0.05, abs(t1 - 0.5)), (1.0 - smoothstep(0.0, 0.035, abs(t2 - 0.5))) * 0.7) * smoothstep(0.34, 0.66, a.r + up * 0.22) * 0.44; float web = 0.0;
          float lip = smoothstep(0.86, 0.985, s + (b.b - 0.5) * 0.34) * smoothstep(1.50, 1.04, s + (b.r - 0.5) * 0.7); float foot = smoothstep(0.20, 0.02, s + (b.r - 0.5) * 0.30); float foam = clamp(max(max(st, web), max(lip, foot * 0.85)), 0.0, 1.0);
          c = mix(c, uFoam * (0.50 + 0.30 * b.b + 0.10 * b.r), foam); float dist = distance(cameraPosition, vW); for (int i = 0; i < 4; i++) { vec3 L = uLampP[i] - vW; float d2 = dot(L, L); c += uLampC[i] * c * 1.6 / (1.0 + d2 * 0.05); }
          c *= 1.0 + uFl * 0.8; c = mix(c, uFogCol, (1.0 - exp(-uFogD * uFogD * dist * dist)) * 0.75); gl_FragColor = vec4(c, 1.0); }` });
    const nm = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: v(''), fragmentShader: `varying vec3 vN; varying vec2 vS; varying vec3 vW; void main() { gl_FragColor = vec4(0.5, 0.5, 1.0, vS.y < 1.0 ? 0.85 : 0.6); }` });
    const nx = 190, ns = 46; const p = new Float32Array((nx + 1) * (ns + 1) * 3); let k = 0; for (let j = 0; j <= ns; j++) for (let i = 0; i <= nx; i++) { const u = (i / nx) * 2 - 1; p[k++] = u * 42 + Math.sign(u) * Math.pow(Math.abs(u), 3) * 34; p[k++] = (j / ns) * 1.98; p[k++] = 0; } const ix: number[] = []; for (let j = 0; j < ns; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, m); this.mesh.userData.normalMaterial = nm; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
}

// ------------------------------------------------------------------ rain
export class Rain {
  readonly mesh: THREE.InstancedMesh; readonly u: Record<string, { value: any }>;
  constructor(readonly n: number, seed: number) {
    const r = rng(seed); const g = new THREE.PlaneGeometry(1, 1); g.setAttribute('aS', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => r()), 4));
    this.u = { uTime: { value: 0 }, uC: { value: V(0, 0, 0) }, uB: { value: V(15, 13, 15) }, uSp: { value: 15 }, uWi: { value: V(7, 0, 2) }, uCol: { value: new THREE.Color(0.72, 0.85, 1.1) }, uA: { value: 0.42 }, uLen: { value: 0.75 }, uWd: { value: 0.0085 }, uClipX: { value: V(-999, 999, 0) } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `attribute vec4 aS; uniform float uTime, uSp, uLen, uWd; uniform vec3 uC, uB, uWi; varying float vA, vX; varying vec3 vP;
        void main() { vX = position.x * 2.0; vec3 vel = vec3(uWi.x, -uSp, uWi.z) * (0.85 + aS.w * 0.3); vec3 o = aS.xyz * uB; vec3 p = o + vel * uTime; p = mod(p - uC + uB * 0.5, uB) - uB * 0.5 + uC; vec3 f = normalize(vel); vec3 tc = normalize(cameraPosition - p + 1e-5); vec3 sd = normalize(cross(f, tc) + 1e-5); float d = length(cameraPosition - p); vec3 w = p + sd * position.x * 1.35 * uWd * (0.7 + 0.6 * aS.w) * max(1.0, d * 0.16) + f * position.y * uLen * (0.6 + 0.8 * aS.w); vA = (0.25 + 0.75 * (position.y + 0.5)) * smoothstep(1.3, 3.2, d) * (0.5 + 0.5 * aS.w); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: `uniform vec3 uCol, uClipX; uniform float uA; varying float vA, vX; varying vec3 vP; void main() { if (vP.x < uClipX.x || vP.x > uClipX.y) discard; gl_FragColor = vec4(uCol, vA * uA * (1.0 - vX * vX)); }` });
    this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.mesh.layers.set(1); this.mesh.renderOrder = 5;
  }
}

// ------------------------------------------------------------------ drawn puffs: spray, splashes, dust. Round, shaded, a soft ink rim
export interface Puff { p: THREE.Vector3; s: number; a: number; c?: THREE.Color; r?: number; v?: THREE.Vector3 }
export class Puffs {
  readonly mesh: THREE.InstancedMesh; private A: THREE.InstancedBufferAttribute; private C: THREE.InstancedBufferAttribute; private P: THREE.InstancedBufferAttribute; private Ve: THREE.InstancedBufferAttribute;
  constructor(readonly max: number) {
    const g = new THREE.PlaneGeometry(1, 1); this.P = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.A = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); this.C = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.Ve = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); g.setAttribute('aV', this.Ve); g.setAttribute('aP', this.P); g.setAttribute('aA', this.A); g.setAttribute('aC', this.C);
    const m = new THREE.ShaderMaterial({ uniforms: { tNoise: S.tNoise, uFogCol: S.uFogCol, uFogD: S.uFogD, uFl: S.uFl }, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `attribute vec4 aP; attribute vec2 aA; attribute vec3 aC, aV; varying vec2 vU; varying float vA, vD, vR; varying vec3 vC; void main() { vec4 v = viewMatrix * vec4(aP.xyz, 1.0); vec2 w = (mat3(viewMatrix) * aV).xy; float sp = length(w); vec2 dr = sp > 0.2 ? w / sp : vec2(0.0, 1.0); float st = 1.0 + min(3.0, sp * 0.42); v.xy += (dr * position.y * st + vec2(dr.y, -dr.x) * position.x * (sp > 0.2 ? 0.72 : 1.0)) * aP.w; vU = position.xy * 2.0; vA = aA.x; vR = aA.y; vC = aC; vD = -v.z; gl_Position = projectionMatrix * v; }`,
      fragmentShader: /* glsl */ `uniform sampler2D tNoise; uniform vec3 uFogCol; uniform float uFogD, uFl; varying vec2 vU; varying float vA, vD, vR; varying vec3 vC; void main() { vec3 c; float edge; float n0 = texture2D(tNoise, vU * 0.13 + vR).r - 0.5;
        if (vC.b > 0.8) { float d = length(vU * vec2(1.0 + 0.75 * clamp(-vU.y, 0.0, 1.0), 0.90)) + n0 * 0.75; if (d > 0.80) discard; edge = smoothstep(0.80, 0.74, d); float lit = dot(vU, vec2(-0.45, 0.7)) + n0; c = mix(vC, vec3(0.92, 0.97, 1.0), smoothstep(-0.05, 0.22, lit)); c = mix(c, vec3(0.05, 0.10, 0.34), smoothstep(0.60, 0.68, d) * 0.85); }
        else { float n = n0 + (texture2D(tNoise, vU * 0.42 + vR * 3.0).b - 0.5) * 0.4; float d = length(vU) + n * 0.95; if (d > 0.92) discard; edge = smoothstep(0.92, 0.80, d); float ink = smoothstep(0.74, 0.86, d); float lit = clamp(0.62 + dot(vU, vec2(-0.32, 0.5)) + n * 0.6, 0.0, 1.0); c = vC * mix(0.55, 1.12, smoothstep(0.25, 0.8, lit)); c = mix(c, vC * vec3(0.20, 0.24, 0.42), ink * 0.55); }
        c *= 1.0 + uFl * 0.7; c = mix(c, uFogCol, 1.0 - exp(-uFogD * uFogD * vD * vD)); gl_FragColor = vec4(c, vA * edge); }` });
    const veil = new THREE.ShaderMaterial({ uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: `uniform sampler2D tNoise; varying vec2 vU; varying float vA, vD, vR; varying vec3 vC; void main() { float n = texture2D(tNoise, vU * 0.16 + vR).r - 0.5; if (length(vU) + n * 1.0 > 0.80) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, vA); }`, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
    this.mesh = new THREE.InstancedMesh(g, m, max); this.mesh.userData.veil = veil; this.mesh.frustumCulled = false; this.mesh.layers.set(1); this.mesh.layers.enable(3); this.mesh.renderOrder = 6; this.mesh.count = 0;
  }
  set(l: Puff[], cam: THREE.Vector3) { const q = l.filter((x) => x.a > 0.01 && x.s > 0.005).sort((a, b) => b.p.distanceToSquared(cam) - a.p.distanceToSquared(cam)).slice(-this.max); q.forEach((x, i) => { this.P.setXYZW(i, x.p.x, x.p.y, x.p.z, x.s); this.A.setXY(i, x.a, x.r ?? (i * 0.37) % 1); const c = x.c ?? WHITE; this.C.setXYZ(i, c.r, c.g, c.b); this.Ve.setXYZ(i, x.v?.x ?? 0, x.v?.y ?? 0, x.v?.z ?? 0); }); this.Ve.needsUpdate = true; this.mesh.count = q.length; this.mesh.visible = q.length > 0; this.P.needsUpdate = this.A.needsUpdate = this.C.needsUpdate = true; }
}
const WHITE = new THREE.Color(0.58, 0.72, 0.96);

/** torn leaves streaming on the wind */
export class Leaves {
  readonly mesh: THREE.InstancedMesh; private o = new THREE.Object3D(); private s: number[][];
  constructor(readonly n: number, seed: number) { const r = rng(seed); this.s = Array.from({ length: n }, () => Array.from({ length: 6 }, () => r())); const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.quadraticCurveTo(0, 0.36, 0.5, 0); sh.quadraticCurveTo(0, -0.36, -0.5, 0); const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: '#ffffff' }); this.mesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(sh, 4), m, n); const c = new THREE.Color(); this.s.forEach((q, i) => this.mesh.setColorAt(i, c.set(['#2f7a48', '#4f9a4a', '#8aa83c', '#2a5f52'][Math.floor(q[5] * 4)]))); this.mesh.frustumCulled = false; this.mesh.castShadow = false; }
  update(t: number, c: THREE.Vector3, wind: THREE.Vector3, k: number, tint: number, lens: THREE.Vector3) {
    const B = [12, 7, 12]; const sp = wind.length() * 9 * (k > 0 ? 1 : 0); const d = wind.clone().normalize(); (this.mesh.material as THREE.MeshBasicMaterial).color.setRGB(tint, tint * 1.05, tint * 1.3); const cnt = Math.floor(this.n * clamp01(k));
    for (let i = 0; i < cnt; i++) { const q = this.s[i]; const v = sp * (0.6 + q[3] * 0.8); const w = (a: number, b: number, cc: number) => ((((a - cc + b / 2) % b) + b) % b) - b / 2 + cc; const x = w(q[0] * B[0] + d.x * v * t, B[0], c.x), z = w(q[2] * B[2] + d.z * v * t, B[2], c.z), y = w(q[1] * B[1] + Math.sin(t * (2 + q[4] * 3) + q[5] * 6) * 0.7 - t * 0.8, B[1], c.y + 1.2); this.o.position.set(x, y, z); this.o.rotation.set(t * (4 + q[3] * 9) + q[0] * 6, t * (3 + q[4] * 7), q[5] * 6); const s = (0.07 + q[4] * 0.12) * (Math.hypot(x - lens.x, y - lens.y, z - lens.z) < 2.0 ? 0.0001 : 1); this.o.scale.set(s, s, s); this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix); }
    this.mesh.count = cnt; this.mesh.visible = cnt > 0; this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** lightning: strike times (s) and how the light flickers after each */
// One soft flash a strike and never two close together: at most three full-frame flashes in any second is the accepted
// photosensitivity limit (WCAG 2.3.1), and the reference videos stay at two or fewer.
export const STRIKES: [number, number, number][] = [[0.36, 0.75, 1], [2.62, 0.55, 2], [10.35, 0.6, 5], [24.3, 0.6, 4], [27.55, 0.6, 6], [33.75, 0.55, 2], [39.72, 1.0, 4], [44.65, 0.4, 6], [48.3, 0.85, 1], [51.6, 0.5, 3]];
export function flash(t: number) { let f = 0; for (const [s, a] of STRIKES) { const d = t - s; if (d < -0.001 || d > 0.75) continue; f = Math.max(f, a * (d < 0.034 ? 1 : Math.exp(-(d - 0.034) * 5.5))); } return f; }
export const strikeAt = (t: number) => STRIKES.find(([s]) => t >= s - 0.001 && t < s + 0.17);
void lerp; void noise1; void smoothstep;
