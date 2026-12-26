// ngl: OpenGL ES 3.2 on an EGL surfaceless context (Mesa llvmpipe), as plain functions for Node.
// gl.mjs wraps these into the WebGL2 interface three.js expects.
#include <node_api.h>
#include <EGL/egl.h>
#include <EGL/eglext.h>
#include <GLES3/gl32.h>
#include <string>
#include <vector>
#include <cstring>
#include <cstdint>
typedef napi_value V; typedef napi_env E;
static double N(E e, V v) { double d = 0; if (napi_get_value_double(e, v, &d) == napi_ok) return d; bool b; if (napi_get_value_bool(e, v, &b) == napi_ok) return b ? 1 : 0; return 0; }
static void *P(E e, V v, size_t *bytes = nullptr) {
  bool is = false; void *p = nullptr; size_t n = 0;
  if (napi_is_typedarray(e, v, &is) == napi_ok && is) { napi_typedarray_type t; size_t len, off; V ab; napi_get_typedarray_info(e, v, &t, &len, &p, &ab, &off);
    static const int sz[] = {1, 1, 1, 2, 2, 4, 4, 4, 8, 8, 8, 2}; n = len * sz[t]; }
  else if (napi_is_arraybuffer(e, v, &is) == napi_ok && is) napi_get_arraybuffer_info(e, v, &p, &n);
  else if (napi_is_dataview(e, v, &is) == napi_ok && is) { V ab; size_t off; napi_get_dataview_info(e, v, &n, &p, &ab, &off); }
  if (bytes) *bytes = n; return p; }
static std::string S(E e, V v) { size_t n = 0; napi_get_value_string_utf8(e, v, nullptr, 0, &n); std::string s(n, 0); napi_get_value_string_utf8(e, v, &s[0], n + 1, &n); return s; }
static V num(E e, double d) { V v; napi_create_double(e, d, &v); return v; }
static V str(E e, const char *c) { V v; napi_create_string_utf8(e, c ? c : "", NAPI_AUTO_LENGTH, &v); return v; }
#define FN(name) static V f_##name(E e, napi_callback_info info)
#define A(n) V a[n]; size_t c = n; napi_get_cb_info(e, info, &c, a, nullptr, nullptr);
#define I(i) ((GLint)(int64_t)N(e, a[i]))
#define U(i) ((GLuint)(int64_t)N(e, a[i]))
#define F(i) ((GLfloat)N(e, a[i]))
#define OFF(i) ((void *)(intptr_t)N(e, a[i]))

static EGLDisplay dpy; static EGLContext ctx;
FN(init) {
  auto gpd = (PFNEGLGETPLATFORMDISPLAYEXTPROC)eglGetProcAddress("eglGetPlatformDisplayEXT");
  dpy = gpd ? gpd(EGL_PLATFORM_SURFACELESS_MESA, EGL_DEFAULT_DISPLAY, nullptr) : eglGetDisplay(EGL_DEFAULT_DISPLAY);
  EGLint ma, mi; if (!eglInitialize(dpy, &ma, &mi)) { napi_throw_error(e, 0, "eglInitialize failed"); return nullptr; }
  eglBindAPI(EGL_OPENGL_ES_API);
  EGLint ca[] = {EGL_RENDERABLE_TYPE, EGL_OPENGL_ES3_BIT, EGL_SURFACE_TYPE, EGL_PBUFFER_BIT, EGL_NONE}; EGLConfig cfg = nullptr; EGLint n = 0;
  eglChooseConfig(dpy, ca, &cfg, 1, &n);
  EGLint at[] = {EGL_CONTEXT_MAJOR_VERSION, 3, EGL_CONTEXT_MINOR_VERSION, 2, EGL_NONE};
  ctx = eglCreateContext(dpy, n ? cfg : (EGLConfig)0, EGL_NO_CONTEXT, at);
  if (ctx == EGL_NO_CONTEXT || !eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, ctx)) { napi_throw_error(e, 0, "no GLES 3.2 context"); return nullptr; }
  return str(e, (const char *)glGetString(GL_RENDERER)); }
#define V0(n, call) FN(n) { call; return nullptr; }
#define VN(n, k, call) FN(n) { A(k) call; return nullptr; }
V0(finish, glFinish()) V0(flush, glFlush())
VN(activeTexture, 1, glActiveTexture(U(0))) VN(attachShader, 2, glAttachShader(U(0), U(1))) VN(detachShader, 2, glDetachShader(U(0), U(1)))
VN(bindBuffer, 2, glBindBuffer(U(0), U(1))) VN(bindBufferBase, 3, glBindBufferBase(U(0), U(1), U(2)))
VN(bindFramebuffer, 2, glBindFramebuffer(U(0), U(1))) VN(bindRenderbuffer, 2, glBindRenderbuffer(U(0), U(1)))
VN(bindTexture, 2, glBindTexture(U(0), U(1))) VN(bindVertexArray, 1, glBindVertexArray(U(0)))
VN(blendColor, 4, glBlendColor(F(0), F(1), F(2), F(3))) VN(blendEquation, 1, glBlendEquation(U(0))) VN(blendEquationSeparate, 2, glBlendEquationSeparate(U(0), U(1)))
VN(blendFunc, 2, glBlendFunc(U(0), U(1))) VN(blendFuncSeparate, 4, glBlendFuncSeparate(U(0), U(1), U(2), U(3)))
VN(blitFramebuffer, 10, glBlitFramebuffer(I(0), I(1), I(2), I(3), I(4), I(5), I(6), I(7), U(8), U(9)))
VN(clear, 1, glClear(U(0))) VN(clearColor, 4, glClearColor(F(0), F(1), F(2), F(3))) VN(clearDepth, 1, glClearDepthf(F(0))) VN(clearStencil, 1, glClearStencil(I(0)))
VN(colorMask, 4, glColorMask(I(0), I(1), I(2), I(3))) VN(compileShader, 1, glCompileShader(U(0)))
VN(copyTexSubImage2D, 8, glCopyTexSubImage2D(U(0), I(1), I(2), I(3), I(4), I(5), I(6), I(7)))
VN(cullFace, 1, glCullFace(U(0))) VN(depthFunc, 1, glDepthFunc(U(0))) VN(depthMask, 1, glDepthMask(I(0))) VN(depthRange, 2, glDepthRangef(F(0), F(1)))
VN(disable, 1, glDisable(U(0))) VN(enable, 1, glEnable(U(0))) VN(disableVertexAttribArray, 1, glDisableVertexAttribArray(U(0))) VN(enableVertexAttribArray, 1, glEnableVertexAttribArray(U(0)))
VN(drawArrays, 3, glDrawArrays(U(0), I(1), I(2))) VN(drawArraysInstanced, 4, glDrawArraysInstanced(U(0), I(1), I(2), I(3)))
VN(drawElements, 4, glDrawElements(U(0), I(1), U(2), OFF(3))) VN(drawElementsInstanced, 5, glDrawElementsInstanced(U(0), I(1), U(2), OFF(3), I(4)))
VN(framebufferRenderbuffer, 4, glFramebufferRenderbuffer(U(0), U(1), U(2), U(3))) VN(framebufferTexture2D, 5, glFramebufferTexture2D(U(0), U(1), U(2), U(3), I(4)))
VN(framebufferTextureLayer, 5, glFramebufferTextureLayer(U(0), U(1), U(2), I(3), I(4)))
VN(frontFace, 1, glFrontFace(U(0))) VN(generateMipmap, 1, glGenerateMipmap(U(0))) VN(lineWidth, 1, glLineWidth(F(0))) VN(linkProgram, 1, glLinkProgram(U(0)))
VN(pixelStorei, 2, glPixelStorei(U(0), I(1))) VN(polygonOffset, 2, glPolygonOffset(F(0), F(1))) VN(readBuffer, 1, glReadBuffer(U(0)))
VN(renderbufferStorage, 4, glRenderbufferStorage(U(0), U(1), I(2), I(3))) VN(renderbufferStorageMultisample, 5, glRenderbufferStorageMultisample(U(0), I(1), U(2), I(3), I(4)))
VN(scissor, 4, glScissor(I(0), I(1), I(2), I(3))) VN(stencilFunc, 3, glStencilFunc(U(0), I(1), U(2))) VN(stencilMask, 1, glStencilMask(U(0))) VN(stencilOp, 3, glStencilOp(U(0), U(1), U(2)))
VN(texParameterf, 3, glTexParameterf(U(0), U(1), F(2))) VN(texParameteri, 3, glTexParameteri(U(0), U(1), I(2)))
VN(texStorage2D, 5, glTexStorage2D(U(0), I(1), U(2), I(3), I(4))) VN(texStorage3D, 6, glTexStorage3D(U(0), I(1), U(2), I(3), I(4), I(5)))
VN(uniformBlockBinding, 3, glUniformBlockBinding(U(0), U(1), U(2))) VN(useProgram, 1, glUseProgram(U(0)))
VN(vertexAttribDivisor, 2, glVertexAttribDivisor(U(0), U(1))) VN(vertexAttribIPointer, 5, glVertexAttribIPointer(U(0), I(1), U(2), I(3), OFF(4)))
VN(vertexAttribPointer, 6, glVertexAttribPointer(U(0), I(1), U(2), I(3), I(4), OFF(5))) VN(viewport, 4, glViewport(I(0), I(1), I(2), I(3)))
VN(uniform1f, 2, glUniform1f(I(0), F(1))) VN(uniform2f, 3, glUniform2f(I(0), F(1), F(2))) VN(uniform3f, 4, glUniform3f(I(0), F(1), F(2), F(3))) VN(uniform4f, 5, glUniform4f(I(0), F(1), F(2), F(3), F(4)))
VN(uniform1i, 2, glUniform1i(I(0), I(1))) VN(uniform2i, 3, glUniform2i(I(0), I(1), I(2))) VN(uniform3i, 4, glUniform3i(I(0), I(1), I(2), I(3))) VN(uniform4i, 5, glUniform4i(I(0), I(1), I(2), I(3), I(4)))
VN(uniform1ui, 2, glUniform1ui(I(0), U(1)))
#define UV(n, k, T, call) FN(n) { A(2) size_t b = 0; T *p = (T *)P(e, a[1], &b); if (p) call(I(0), (GLsizei)(b / sizeof(T) / k), p); return nullptr; }
UV(uniform1fv, 1, GLfloat, glUniform1fv) UV(uniform2fv, 2, GLfloat, glUniform2fv) UV(uniform3fv, 3, GLfloat, glUniform3fv) UV(uniform4fv, 4, GLfloat, glUniform4fv)
UV(uniform1iv, 1, GLint, glUniform1iv) UV(uniform2iv, 2, GLint, glUniform2iv) UV(uniform3iv, 3, GLint, glUniform3iv) UV(uniform4iv, 4, GLint, glUniform4iv)
#define UM(n, k, call) FN(n) { A(3) size_t b = 0; GLfloat *p = (GLfloat *)P(e, a[2], &b); if (p) call(I(0), (GLsizei)(b / 4 / k), (GLboolean)I(1), p); return nullptr; }
UM(uniformMatrix2fv, 4, glUniformMatrix2fv) UM(uniformMatrix3fv, 9, glUniformMatrix3fv) UM(uniformMatrix4fv, 16, glUniformMatrix4fv)
#define AV(n, call) FN(n) { A(2) call(U(0), (GLfloat *)P(e, a[1])); return nullptr; }
AV(vertexAttrib1fv, glVertexAttrib1fv) AV(vertexAttrib2fv, glVertexAttrib2fv) AV(vertexAttrib3fv, glVertexAttrib3fv) AV(vertexAttrib4fv, glVertexAttrib4fv)
#define GEN(n, call) FN(n) { GLuint i = 0; call(1, &i); return num(e, i); }
GEN(createBuffer, glGenBuffers) GEN(createFramebuffer, glGenFramebuffers) GEN(createRenderbuffer, glGenRenderbuffers) GEN(createTexture, glGenTextures) GEN(createVertexArray, glGenVertexArrays)
#define DEL(n, call) FN(n) { A(1) GLuint i = U(0); call(1, &i); return nullptr; }
DEL(deleteBuffer, glDeleteBuffers) DEL(deleteFramebuffer, glDeleteFramebuffers) DEL(deleteRenderbuffer, glDeleteRenderbuffers) DEL(deleteTexture, glDeleteTextures) DEL(deleteVertexArray, glDeleteVertexArrays)
FN(createProgram) { return num(e, glCreateProgram()); } FN(createShader) { A(1) return num(e, glCreateShader(U(0))); }
VN(deleteProgram, 1, glDeleteProgram(U(0))) VN(deleteShader, 1, glDeleteShader(U(0)))
FN(bindAttribLocation) { A(3) glBindAttribLocation(U(0), U(1), S(e, a[2]).c_str()); return nullptr; }
FN(shaderSource) { A(2) std::string s = S(e, a[1]); const char *p = s.c_str(); glShaderSource(U(0), 1, &p, nullptr); return nullptr; }
FN(getShaderParameter) { A(2) GLint v = 0; glGetShaderiv(U(0), U(1), &v); return num(e, v); }
FN(getProgramParameter) { A(2) GLint v = 0; glGetProgramiv(U(0), U(1), &v); return num(e, v); }
FN(getShaderInfoLog) { A(1) std::vector<char> b(65536); glGetShaderInfoLog(U(0), 65536, nullptr, b.data()); return str(e, b.data()); }
FN(getProgramInfoLog) { A(1) std::vector<char> b(65536); glGetProgramInfoLog(U(0), 65536, nullptr, b.data()); return str(e, b.data()); }
FN(getAttribLocation) { A(2) return num(e, glGetAttribLocation(U(0), S(e, a[1]).c_str())); }
FN(getUniformLocation) { A(2) return num(e, glGetUniformLocation(U(0), S(e, a[1]).c_str())); }
FN(getUniformBlockIndex) { A(2) return num(e, glGetUniformBlockIndex(U(0), S(e, a[1]).c_str())); }
static V active(E e, const char *n, GLint size, GLenum type) { V o; napi_create_object(e, &o); napi_set_named_property(e, o, "name", str(e, n)); napi_set_named_property(e, o, "size", num(e, size)); napi_set_named_property(e, o, "type", num(e, type)); return o; }
FN(getActiveUniform) { A(2) char n[512]; GLint s; GLenum t; glGetActiveUniform(U(0), U(1), 512, nullptr, &s, &t, n); return active(e, n, s, t); }
FN(getActiveAttrib) { A(2) char n[512]; GLint s; GLenum t; glGetActiveAttrib(U(0), U(1), 512, nullptr, &s, &t, n); return active(e, n, s, t); }
FN(getInteger) { A(1) GLint v[16] = {0}; glGetIntegerv(U(0), v); V o; napi_create_array_with_length(e, 4, &o); for (int i = 0; i < 4; i++) napi_set_element(e, o, i, num(e, v[i])); return o; }
FN(getString) { A(1) return str(e, (const char *)glGetString(U(0))); }
FN(getError) { return num(e, glGetError()); } FN(checkFramebufferStatus) { A(1) return num(e, glCheckFramebufferStatus(U(0))); }
FN(bufferData) { A(3) size_t n = 0; void *p = P(e, a[1], &n); if (p) glBufferData(U(0), n, p, U(2)); else glBufferData(U(0), (GLsizeiptr)N(e, a[1]), nullptr, U(2)); return nullptr; }
FN(bufferSubData) { A(4) size_t n = 0; uint8_t *p = (uint8_t *)P(e, a[2], &n); (void)c; glBufferSubData(U(0), (GLintptr)N(e, a[1]), n, p); return nullptr; }
FN(texImage2D) { A(9) glTexImage2D(U(0), I(1), I(2), I(3), I(4), I(5), U(6), U(7), P(e, a[8])); return nullptr; }
FN(texImage3D) { A(10) glTexImage3D(U(0), I(1), I(2), I(3), I(4), I(5), I(6), U(7), U(8), P(e, a[9])); return nullptr; }
FN(texSubImage2D) { A(9) glTexSubImage2D(U(0), I(1), I(2), I(3), I(4), I(5), U(6), U(7), P(e, a[8])); return nullptr; }
FN(texSubImage3D) { A(11) glTexSubImage3D(U(0), I(1), I(2), I(3), I(4), I(5), I(6), I(7), U(8), U(9), P(e, a[10])); return nullptr; }
FN(readPixels) { A(7) glReadPixels(I(0), I(1), I(2), I(3), U(4), U(5), P(e, a[6])); return nullptr; }
static std::vector<GLenum> enums(E e, V v) { uint32_t n = 0; napi_get_array_length(e, v, &n); std::vector<GLenum> r(n); for (uint32_t i = 0; i < n; i++) { V x; napi_get_element(e, v, i, &x); r[i] = (GLenum)N(e, x); } return r; }
FN(drawBuffers) { A(1) auto r = enums(e, a[0]); glDrawBuffers(r.size(), r.data()); return nullptr; }
FN(invalidateFramebuffer) { A(2) auto r = enums(e, a[1]); glInvalidateFramebuffer(U(0), r.size(), r.data()); return nullptr; }
FN(clearBufferiv) { A(3) glClearBufferiv(U(0), I(1), (GLint *)P(e, a[2])); return nullptr; } FN(clearBufferuiv) { A(3) glClearBufferuiv(U(0), I(1), (GLuint *)P(e, a[2])); return nullptr; }
FN(clearBufferfv) { A(3) glClearBufferfv(U(0), I(1), (GLfloat *)P(e, a[2])); return nullptr; }
// flip rows in place and optionally premultiply (canvas uploads)
FN(flipRows) { A(3) uint8_t *p = (uint8_t *)P(e, a[0]); size_t w = (size_t)N(e, a[1]) * 4, h = (size_t)N(e, a[2]); std::vector<uint8_t> t(w); for (size_t y = 0; y < h / 2; y++) { uint8_t *u = p + y * w, *v = p + (h - 1 - y) * w; memcpy(t.data(), u, w); memcpy(u, v, w); memcpy(v, t.data(), w); } return nullptr; }
FN(premultiply) { A(1) size_t n = 0; uint8_t *p = (uint8_t *)P(e, a[0], &n); for (size_t i = 0; i < n; i += 4) { unsigned k = p[i + 3]; if (k == 255) continue; for (int j = 0; j < 3; j++) p[i + j] = (p[i + j] * k + 127) / 255; } return nullptr; }
#define R(n) { V f; napi_create_function(e, #n, NAPI_AUTO_LENGTH, f_##n, nullptr, &f); napi_set_named_property(e, x, #n, f); }
static V Init(E e, V x) {
  R(init) R(finish) R(flush) R(activeTexture) R(attachShader) R(detachShader) R(bindBuffer) R(bindBufferBase) R(bindFramebuffer) R(bindRenderbuffer) R(bindTexture) R(bindVertexArray) R(blendColor) R(blendEquation) R(blendEquationSeparate) R(blendFunc) R(blendFuncSeparate) R(blitFramebuffer)
  R(clear) R(clearColor) R(clearDepth) R(clearStencil) R(colorMask) R(compileShader) R(copyTexSubImage2D) R(cullFace) R(depthFunc) R(depthMask) R(depthRange) R(disable) R(enable) R(disableVertexAttribArray) R(enableVertexAttribArray) R(drawArrays) R(drawArraysInstanced) R(drawElements) R(drawElementsInstanced)
  R(framebufferRenderbuffer) R(framebufferTexture2D) R(framebufferTextureLayer) R(frontFace) R(generateMipmap) R(lineWidth) R(linkProgram) R(pixelStorei) R(polygonOffset) R(readBuffer) R(renderbufferStorage) R(renderbufferStorageMultisample) R(scissor) R(stencilFunc) R(stencilMask) R(stencilOp) R(texParameterf) R(texParameteri) R(texStorage2D) R(texStorage3D)
  R(uniformBlockBinding) R(useProgram) R(vertexAttribDivisor) R(vertexAttribIPointer) R(vertexAttribPointer) R(viewport) R(uniform1f) R(uniform2f) R(uniform3f) R(uniform4f) R(uniform1i) R(uniform2i) R(uniform3i) R(uniform4i) R(uniform1ui) R(uniform1fv) R(uniform2fv) R(uniform3fv) R(uniform4fv) R(uniform1iv) R(uniform2iv) R(uniform3iv) R(uniform4iv)
  R(uniformMatrix2fv) R(uniformMatrix3fv) R(uniformMatrix4fv) R(vertexAttrib1fv) R(vertexAttrib2fv) R(vertexAttrib3fv) R(vertexAttrib4fv) R(createBuffer) R(createFramebuffer) R(createRenderbuffer) R(createTexture) R(createVertexArray) R(deleteBuffer) R(deleteFramebuffer) R(deleteRenderbuffer) R(deleteTexture) R(deleteVertexArray)
  R(createProgram) R(createShader) R(deleteProgram) R(deleteShader) R(bindAttribLocation) R(shaderSource) R(getShaderParameter) R(getProgramParameter) R(getShaderInfoLog) R(getProgramInfoLog) R(getAttribLocation) R(getUniformLocation) R(getUniformBlockIndex) R(getActiveUniform) R(getActiveAttrib) R(getInteger) R(getString) R(getError) R(checkFramebufferStatus)
  R(bufferData) R(bufferSubData) R(texImage2D) R(texImage3D) R(texSubImage2D) R(texSubImage3D) R(readPixels) R(drawBuffers) R(invalidateFramebuffer) R(clearBufferiv) R(clearBufferuiv) R(clearBufferfv) R(flipRows) R(premultiply)
  return x; }
NAPI_MODULE(ngl, Init)
