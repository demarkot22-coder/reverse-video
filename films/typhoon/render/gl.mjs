// A WebGL2-shaped context for three.js over ngl.node (Mesa's software OpenGL ES 3.2), and the few browser globals the
// engine touches. This is what lets the film render on a plain CPU, 6 to 9 times faster than a headless browser.
// NGL_TRACE=1 prints every graphics call: the quickest way to find what a crash was doing.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let n = require('./ngl.node');
if (process.env.NGL_TRACE) { const m = n; n = {}; for (const k of Object.keys(m)) n[k] = (...a) => { fs.writeSync(2, k + ' ' + a.map((x) => (ArrayBuffer.isView(x) ? x.constructor.name + x.length : typeof x === 'string' ? x.slice(0, 40).replace(/\n/g, '|') : Array.isArray(x) ? '[' + x + ']' : x)).join(',') + '\n'); return m[k](...a); }; }
const K = {};
for (const f of ['gl32.h']) for (const m of fs.readFileSync('/usr/include/GLES3/' + f, 'utf8').matchAll(/^#define GL_([A-Z0-9_]+)\s+(0x[0-9A-Fa-f]+|\d+)u?\s*$/gm)) K[m[1]] = Number(m[2]);
Object.assign(K, { UNPACK_FLIP_Y_WEBGL: 0x9240, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241, CONTEXT_LOST_WEBGL: 0x9242, UNPACK_COLORSPACE_CONVERSION_WEBGL: 0x9243, BROWSER_DEFAULT_WEBGL: 0x9244 });
const id = (o) => (o == null ? 0 : typeof o === 'number' ? o : o.id);
const f32 = (a) => (a instanceof Float32Array ? a : Float32Array.from(a));
const i32 = (a) => (a instanceof Int32Array ? a : Int32Array.from(a));
export class GL {
  constructor(canvas, w, h) {
    this.canvas = canvas; this.renderer = n.init(); Object.assign(this, K);
    this.drawingBufferWidth = w; this.drawingBufferHeight = h; this.drawingBufferColorSpace = 'srgb';
    this.flip = false; this.pre = false;
    // there is no window: "the screen" is this framebuffer
    const t = n.createTexture(); n.bindTexture(K.TEXTURE_2D, t); n.texStorage2D(K.TEXTURE_2D, 1, K.RGBA8, w, h); n.bindTexture(K.TEXTURE_2D, 0);
    this.fb0 = n.createFramebuffer(); n.bindFramebuffer(K.FRAMEBUFFER, this.fb0); n.framebufferTexture2D(K.FRAMEBUFFER, K.COLOR_ATTACHMENT0, K.TEXTURE_2D, t, 0);
    const d = n.createRenderbuffer(); n.bindRenderbuffer(K.RENDERBUFFER, d); n.renderbufferStorage(K.RENDERBUFFER, K.DEPTH24_STENCIL8, w, h); n.framebufferRenderbuffer(K.FRAMEBUFFER, K.DEPTH_STENCIL_ATTACHMENT, K.RENDERBUFFER, d);
    n.pixelStorei(K.UNPACK_ALIGNMENT, 1); n.pixelStorei(K.PACK_ALIGNMENT, 1);
    this.draw0 = true; n.viewport(0, 0, w, h);
  }
  isContextLost() { return false; } getContextAttributes() { return { alpha: true, depth: true, stencil: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }; }
  getSupportedExtensions() { return ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'EXT_texture_filter_anisotropic']; }
  getExtension(x) {
    if (x === 'EXT_texture_filter_anisotropic') return { TEXTURE_MAX_ANISOTROPY_EXT: 0x84fe, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84ff };
    return ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear'].includes(x) ? {} : null;
  }
  getParameter(p) {
    if (p === K.VERSION) return 'WebGL 2.0 (' + n.getString(p) + ')'; if (p === K.SHADING_LANGUAGE_VERSION) return 'WebGL GLSL ES 3.00'; if (p === K.VENDOR || p === K.RENDERER) return n.getString(p);
    if (p === 0x84ff) return 16; if (p === K.SCISSOR_BOX || p === K.VIEWPORT) return Int32Array.from(n.getInteger(p));
    if (p === K.FRAMEBUFFER_BINDING || p === K.CURRENT_PROGRAM) return null;
    return n.getInteger(p)[0];
  }
  getShaderPrecisionFormat() { return { rangeMin: 127, rangeMax: 127, precision: 23 }; }
  pixelStorei(p, v) { if (p === K.UNPACK_FLIP_Y_WEBGL) this.flip = !!v; else if (p === K.UNPACK_PREMULTIPLY_ALPHA_WEBGL) this.pre = !!v; else if (p !== K.UNPACK_COLORSPACE_CONVERSION_WEBGL) n.pixelStorei(p, v); }
  bindFramebuffer(t, f) { if (t !== K.READ_FRAMEBUFFER) this.draw0 = !f; n.bindFramebuffer(t, f ? f.id : this.fb0); }
  drawBuffers(a) { n.drawBuffers(this.draw0 ? a.map((x) => (x === K.BACK ? K.COLOR_ATTACHMENT0 : x)) : a); }
  readBuffer(x) { n.readBuffer(x === K.BACK ? K.COLOR_ATTACHMENT0 : x); }
  // canvases upload as straight-alpha RGBA, rows flipped when WebGL would flip them
  src(s) {
    if (s == null) return null;
    if (ArrayBuffer.isView(s) || s instanceof ArrayBuffer) return s;
    let d; if (s.getContext) { d = s.data(); if (!this.flip) return d; d = Uint8Array.from(d); n.flipRows(d, s.width, s.height); return d; } else if (s.data) d = s.data; else throw new Error('unknown texture source');
    d = new Uint8Array(d.buffer, d.byteOffset, d.byteLength); if (this.pre) n.premultiply(d); if (this.flip) n.flipRows(d, s.width, s.height); return d;
  }
  view(d, w, h) { if (this.flip && d && d.byteLength === w * h * 4) { d = new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice(); n.flipRows(d, w, h); } return d; }
  texImage2D(...a) { if (a.length === 6) { const s = a[5]; n.texImage2D(a[0], a[1], a[2], s.width, s.height, 0, a[3], a[4], this.src(s)); } else n.texImage2D(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], this.view(this.src(a[8]), a[3], a[4])); }
  texSubImage2D(...a) { if (a.length === 7) { const s = a[6]; n.texSubImage2D(a[0], a[1], a[2], a[3], s.width, s.height, a[4], a[5], this.src(s)); } else n.texSubImage2D(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], this.view(this.src(a[8]), a[4], a[5])); }
  texImage3D(...a) { a[9] = this.src(a[9]); n.texImage3D(...a); } texSubImage3D(...a) { a[10] = this.src(a[10]); n.texSubImage3D(...a); }
  bufferData(t, d, u) { n.bufferData(t, d, u); }
  bufferSubData(t, o, d, so = 0, len = 0) { if (so || len) d = d.subarray(so, len ? so + len : undefined); n.bufferSubData(t, o, d); }
  readPixels(x, y, w, h, f, t, d) { n.readPixels(x, y, w, h, f, t, d); }
  getUniformLocation(p, s) { const l = n.getUniformLocation(p.id, s); return l < 0 ? null : { id: l }; }
  getAttribLocation(p, s) { return n.getAttribLocation(p.id, s); } getUniformBlockIndex(p, s) { return n.getUniformBlockIndex(p.id, s); }
  bindAttribLocation(p, i, s) { n.bindAttribLocation(p.id, i, s); } getActiveUniform(p, i) { return n.getActiveUniform(p.id, i); } getActiveAttrib(p, i) { return n.getActiveAttrib(p.id, i); }
  shaderSource(s, t) { s.src = t; n.shaderSource(s.id, t); } getShaderSource(s) { return s.src; }
  getShaderParameter(s, p) { const v = n.getShaderParameter(s.id, p); return p === K.COMPILE_STATUS ? !!v : v; } getProgramParameter(s, p) { const v = n.getProgramParameter(s.id, p); return p === K.LINK_STATUS ? !!v : v; }
  getShaderInfoLog(s) { return n.getShaderInfoLog(s.id); } getProgramInfoLog(s) { return n.getProgramInfoLog(s.id); }
  invalidateFramebuffer() {}
  fenceSync() { return null; } deleteSync() {} clientWaitSync() { return K.ALREADY_SIGNALED; }
  framebufferTexture2D(t, a, b, x, l) { n.framebufferTexture2D(t, a, b, id(x), l); } framebufferTextureLayer(t, a, x, l, y) { n.framebufferTextureLayer(t, a, id(x), l, y); } framebufferRenderbuffer(t, a, b, x) { n.framebufferRenderbuffer(t, a, b, id(x)); }
  uniformBlockBinding(p, i, b) { n.uniformBlockBinding(p.id, i, b); } bindBufferBase(t, i, b) { n.bindBufferBase(t, i, id(b)); }
  createShader(t) { return { id: n.createShader(t) }; }
  clearBufferiv(b, d, v) { n.clearBufferiv(b, d, i32(v)); } clearBufferuiv(b, d, v) { n.clearBufferuiv(b, d, Uint32Array.from(v)); } clearBufferfv(b, d, v) { n.clearBufferfv(b, d, f32(v)); }
}
const GP = GL.prototype;
for (const k of ['Buffer', 'Framebuffer', 'Renderbuffer', 'Texture', 'VertexArray', 'Program']) GP['create' + k] = function () { return { id: n['create' + k]() }; };
for (const k of ['deleteBuffer', 'deleteFramebuffer', 'deleteRenderbuffer', 'deleteTexture', 'deleteVertexArray', 'deleteProgram', 'deleteShader', 'compileShader', 'linkProgram', 'useProgram', 'bindVertexArray']) GP[k] = function (o) { n[k](id(o)); };
for (const k of ['attachShader', 'detachShader']) GP[k] = function (a, b) { n[k](a.id, b.id); };
for (const k of ['bindBuffer', 'bindRenderbuffer', 'bindTexture']) GP[k] = function (t, o) { n[k](t, id(o)); };
for (const k of ['1f', '2f', '3f', '4f', '1i', '2i', '3i', '4i', '1ui']) GP['uniform' + k] = function (l, a, b, c, d) { if (l) n['uniform' + k](l.id, a, b, c, d); };
for (const k of ['1fv', '2fv', '3fv', '4fv']) GP['uniform' + k] = function (l, v) { if (l) n['uniform' + k](l.id, f32(v)); };
for (const k of ['1iv', '2iv', '3iv', '4iv']) GP['uniform' + k] = function (l, v) { if (l) n['uniform' + k](l.id, i32(v)); };
for (const k of ['2fv', '3fv', '4fv']) GP['uniformMatrix' + k] = function (l, t, v) { if (l) n['uniformMatrix' + k](l.id, t, f32(v)); };
for (const k of ['1fv', '2fv', '3fv', '4fv']) GP['vertexAttrib' + k] = function (i, v) { n['vertexAttrib' + k](i, f32(v)); };
for (const k of Object.keys(n)) if (!(k in GP) && !['init', 'flipRows', 'premultiply', 'getInteger', 'getString'].includes(k)) GP[k] = function (...a) { return n[k](...a); };

export async function shims(canvasModule, fontDir) {
  const { createCanvas, GlobalFonts, Path2D, ImageData } = canvasModule;
  GlobalFonts.registerFromPath(fontDir + '/Inter-Bold.ttf', 'Inter'); GlobalFonts.registerFromPath(fontDir + '/Inter-Black.ttf', 'Inter'); GlobalFonts.registerFromPath(fontDir + '/ArchivoBlack-Regular.ttf', 'CapSans');
  const el = (t) => { if (t !== 'canvas') throw new Error('no <' + t + '> here'); const c = createCanvas(300, 150); c.style ??= {}; return c; };
  Object.assign(globalThis, { self: globalThis, document: { createElement: el, createElementNS: (_, t) => el(t) }, Path2D, ImageData });
}
/** something that looks like a <canvas> to WebGLRenderer and hands it our context */
export function screen(w, h) {
  const c = { width: w, height: h, style: {}, addEventListener() {}, removeEventListener() {}, getRootNode: () => ({}), getContext: () => (c.gl ??= new GL(c, w, h)) };
  return c;
}
export const native = n;
