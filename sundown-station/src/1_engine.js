// ============================================================
// Maths (column-major 4x4 matrices)
// ============================================================
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
function rng(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  mix: (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)],
};
const M = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  T: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  S: (x, y, z) => [x, 0, 0, 0, 0, y === undefined ? x : y, 0, 0, 0, 0, z === undefined ? x : z, 0, 0, 0, 0, 1],
  RX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  RY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  RZ(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  axis(u, a) { const [x, y, z] = u, c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1]; },
  chain: (...m) => m.reduce((a, b) => M.mul(a, b)),
  pt: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  dir: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]],
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
  ortho: (l, r, b, t, n, f) => [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1],
  // camera-to-world from position, forward and up
  frame(p, f, up) { const z = V.mul(V.norm(f), -1), x = V.norm(V.cross(up, z)), y = V.cross(z, x); return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1]; },
  rigidInv(m) { const t = [m[12], m[13], m[14]], x = [m[0], m[1], m[2]], y = [m[4], m[5], m[6]], z = [m[8], m[9], m[10]]; return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, t), -V.dot(y, t), -V.dot(z, t), 1]; },
  inv(m) {
    const a = m, o = new Array(16), b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6],
      b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d; return o;
  },
};

// ============================================================
// WebGL helpers
// ============================================================
const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', depth: false });
// some phones only offer the half-float version, which is enough if every light buffer uses RGBA16F
const fullFloat = !!gl && !!gl.getExtension('EXT_color_buffer_float'), okGL = fullFloat || (!!gl && !!gl.getExtension('EXT_color_buffer_half_float'));
if (!okGL) { document.getElementById('nogl').classList.remove('hidden'); throw new Error('WebGL2 with float buffers is required'); }
gl.getExtension('OES_texture_float_linear');
const TQ = gl.getExtension('EXT_disjoint_timer_query_webgl2');

function program(vs, fs, name) {
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DShadow;\n' + s); gl.compileShader(o); return o; };
  const p = gl.createProgram(), a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + (gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const f = gl.getActiveUniform(p, i); u[f.name] = { l: gl.getUniformLocation(p, f.name), t: f.type }; }
  return { p, u };
}
let cur = null;
function use(pr) { cur = pr; gl.useProgram(pr.p); }
function set(name, v) {
  const f = cur.u[name]; if (!f) return;
  switch (f.t) {
    case gl.FLOAT: gl.uniform1f(f.l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(f.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(f.l, v); break;
    case gl.FLOAT_VEC4: gl.uniform4fv(f.l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(f.l, false, v); break; default: gl.uniform1i(f.l, v);
  }
}
function bindTex(unit, target, tex, name) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, tex); if (name) set(name, unit); }
function tex2D(w, h, ifmt, fmt, type, filter, data, wrap) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data || null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE); return t;
}
function fbo(color, depth) {
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  if (color) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0); else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
  if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  return f;
}
function shadowTarget(size) {
  const t = tex2D(size, size, gl.DEPTH_COMPONENT16, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  return { t, f: fbo(null, t), size };
}
const emptyVAO = gl.createVertexArray();
function fullscreen() { gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); }

// ---- GPU time of each effect (press F3 in the game) ----
const Prof = { on: false, q: [], ms: {}, order: [] };
function pass(name, fn) {
  if (!Prof.on || !TQ || Prof.q.length > 90) { fn(); return; }
  const q = gl.createQuery(); gl.beginQuery(TQ.TIME_ELAPSED_EXT, q); fn(); gl.endQuery(TQ.TIME_ELAPSED_EXT); Prof.q.push([name, q]);
}
function pollProf() {
  if (!TQ) return; const bad = gl.getParameter(TQ.GPU_DISJOINT_EXT);
  while (Prof.q.length && gl.getQueryParameter(Prof.q[0][1], gl.QUERY_RESULT_AVAILABLE)) {
    const [n, q] = Prof.q.shift(), v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q);
    if (!bad) { if (!(n in Prof.ms)) { Prof.order.push(n); Prof.ms[n] = v; } Prof.ms[n] = lerp(Prof.ms[n], v, 0.08); }
  }
}

// ============================================================
// Geometry builder: every box has bevelled edges
// ============================================================
// material numbers used by the main shader
const MAT = { paint: 0, steel: 1, rubber: 2, brick: 3, concrete: 4, tile: 5, plaster: 6, glass: 7, glow: 8, wood: 9, cloth: 10, clock: 11, ballast: 12, iron: 13, walltile: 14, copper: 15 };
class Geo {
  constructor() { this.f = []; this.c = []; this.i = []; this.n = 0; this.m = M.id(); }
  at(m, fn) { const s = this.m; this.m = M.mul(s, m); fn(this); this.m = s; return this; }
  v(p, n, e, c, mat) { const q = M.pt(this.m, p), k = V.norm(M.dir(this.m, n)); this.f.push(q[0], q[1], q[2], k[0], k[1], k[2], e[0], e[1], e[2], e[3]); this.c.push(c[0] * 255, c[1] * 255, c[2] * 255, mat); return this.n++; }
  tri(a, b, c) { // wind each triangle to match its normals
    const P = i => this.f.slice(i * 10, i * 10 + 3), N = i => this.f.slice(i * 10 + 3, i * 10 + 6), g = V.cross(V.sub(P(b), P(a)), V.sub(P(c), P(a)));
    const s = V.dot(g, V.add(V.add(N(a), N(b)), N(c))); if (s < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  box(w, h, d, o) {
    const m = M.chain(M.T(o.x || 0, o.y || 0, o.z || 0), M.RY(o.ry || 0), M.RX(o.rx || 0), M.RZ(o.rz || 0)), H = [w / 2, h / 2, d / 2], b = Math.min(o.b === undefined ? 0.02 : o.b, H[0] * 0.8, H[1] * 0.8, H[2] * 0.8), c = o.c || [1, 1, 1], t = o.m || 0;
    const j = o.j ? (o.r || Math.random) : null, J = j ? Array.from({ length: 8 }, () => [(j() - 0.5) * o.j, (j() - 0.5) * o.j, (j() - 0.5) * o.j]) : null;
    const jit = (p, s) => (J ? V.add(p, J[(s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0)]) : p);
    this.at(m, () => {
      const pt = (a, s) => { const p = [0, 0, 0]; for (let k = 0; k < 3; k++) p[k] = s[k] * (k === a ? H[k] : H[k] - b); return jit(p, s); }, nr = (a, s) => { const n = [0, 0, 0]; n[a] = s; return n; }, E0 = [0, 0, 0, 0];
      for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) {
        const u = (a + 1) % 3, v = (a + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const s = [0, 0, 0]; s[a] = sg; s[u] = x; s[v] = y; return this.v(pt(a, s), nr(a, sg), [x * H[u], y * H[v], H[u], H[v]], c, t); }); this.quad(...q);
      }
      for (let k = 0; k < 3; k++) { const a = (k + 1) % 3, e = (k + 2) % 3; for (const sa of [-1, 1]) for (const se of [-1, 1]) {
        const mk = (ax, sk) => { const s = [0, 0, 0]; s[k] = sk; s[a] = sa; s[e] = se; return this.v(pt(ax, s), nr(ax, s[ax]), E0, c, t); }; this.quad(mk(a, -1), mk(a, 1), mk(e, 1), mk(e, -1)); } }
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z]; this.tri(this.v(pt(0, s), nr(0, x), E0, c, t), this.v(pt(1, s), nr(1, y), E0, c, t), this.v(pt(2, s), nr(2, z), E0, c, t)); }
    }); return this;
  }
  // spin a profile [[radius, y], ...] around the y axis
  lathe(prof, n, o) {
    const m = M.chain(M.T(o.x || 0, o.y || 0, o.z || 0), M.RY(o.ry || 0), M.RX(o.rx || 0), M.RZ(o.rz || 0)), c = o.c || [1, 1, 1], t = o.m || 0, arc = o.arc || TAU;
    this.at(m, () => { for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], L = Math.hypot(r1 - r0, y1 - y0) || 1e-5; let na = [(y1 - y0) / L, -(r1 - r0) / L], nb = na;
      if (o.smooth) { na = V.norm([r0, y0 - (o.cy || 0), 0]); nb = V.norm([r1, y1 - (o.cy || 0), 0]); }
      let p0, p1; for (let i = 0; i <= n; i++) { const a = i / n * arc, cs = Math.cos(a), sn = Math.sin(a), h = L / 2;
        const q0 = this.v([r0 * cs, y0, r0 * sn], [na[0] * cs, na[1], na[0] * sn], [0, -h, 1, h], c, t), q1 = this.v([r1 * cs, y1, r1 * sn], [nb[0] * cs, nb[1], nb[0] * sn], [0, h, 1, h], c, t);
        if (i) { if (r0 > 1e-6) this.tri(p0, q0, q1); if (r1 > 1e-6) this.tri(p0, q1, p1); } p0 = q0; p1 = q1; }
    } }); return this;
  }
  cyl(r, h, n, o) { const b = Math.min(o.b === undefined ? 0.01 : o.b, r * 0.6, h * 0.45); return this.lathe([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r, h / 2 - b], [r - b, h / 2], [0, h / 2]], n, o); }
  pipe(r, ri, h, n, o) { const b = Math.min(0.004, (r - ri) * 0.3); return this.lathe([[ri, h / 2], [ri, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r, h / 2 - b], [r - b, h / 2], [ri, h / 2]], n, o); }
  ball(r, n, o) { const p = [], k = Math.max(4, n >> 1); for (let i = 0; i <= k; i++) { const a = -PI / 2 + PI * i / k; p.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * (o.sy || 1)]); } return this.lathe(p, n, { ...o, smooth: 1 }); }
  bolt(r, o) { return this.lathe([[0, r * 0.8], [r * 0.75, r * 0.8], [r, r * 0.55], [r, 0]].reverse(), 6, { m: MAT.steel, c: [0.75, 0.74, 0.72], ...o }); }
  // bolt pointing out along an axis: 'x+','x-','z+','z-','y+'
  boltAt(p, dir, r, o) { const R = { 'x+': [0, 0, -PI / 2], 'x-': [0, 0, PI / 2], 'z+': [PI / 2, 0, 0], 'z-': [-PI / 2, 0, 0], 'y+': [0, 0, 0], 'y-': [PI, 0, 0] }[dir]; return this.bolt(r, { x: p[0], y: p[1], z: p[2], rx: R[0], rz: R[2], ...o }); }
  tube(pts, r, n, o) { // hose through control points
    const P = [], g = i => pts[clamp(i, 0, pts.length - 1)], seg = o.seg || 6; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < seg; k++) P.push([0, 1, 2].map(a => { const t = k / seg, p0 = g(i - 1)[a], p1 = g(i)[a], p2 = g(i + 1)[a], p3 = g(i + 2)[a]; return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); })); P.push(pts[pts.length - 1]);
    let prev = null; const c = o.c || [0.1, 0.1, 0.1], t = o.m === undefined ? MAT.rubber : o.m; let up = [0.31, 0.9, 0.29];
    P.forEach((p, i) => { const d = V.norm(V.sub(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)])); if (Math.abs(V.dot(d, up)) > 0.95) up = [1, 0.1, 0]; const x = V.norm(V.cross(up, d)), y = V.cross(d, x), rr = r * (o.rib && i % 2 ? 1.14 : 1), ring = []; for (let k = 0; k <= n; k++) { const a = k / n * TAU, q = V.add(V.mul(x, Math.cos(a)), V.mul(y, Math.sin(a))); ring.push(this.v(V.mad(p, q, rr), q, [0, 0, 1, 1], c, t)); }
      if (prev) for (let k = 0; k < n; k++) this.quad(prev[k], prev[k + 1], ring[k + 1], ring[k]); prev = ring; }); return this;
  }
}
class Mesh {
  constructor(geo, cap) {
    this.count = geo.i.length; this.tris = this.count / 3; const n = geo.n, buf = new ArrayBuffer(n * 36), f = new Float32Array(buf), u = new Uint8Array(buf), s = new Int8Array(buf);
    for (let i = 0; i < n; i++) { const k = i * 9, g = i * 10; f[k] = geo.f[g]; f[k + 1] = geo.f[g + 1]; f[k + 2] = geo.f[g + 2]; for (let a = 0; a < 3; a++) s[i * 36 + 12 + a] = Math.round(clamp(geo.f[g + 3 + a], -1, 1) * 127); for (let a = 0; a < 4; a++) { f[k + 4 + a] = geo.f[g + 6 + a]; u[i * 36 + 32 + a] = a < 3 ? clamp(geo.c[i * 4 + a], 0, 255) : geo.c[i * 4 + 3]; } }
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 36, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, 36, 32);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(geo.i), gl.STATIC_DRAW);
    this.ivb = gl.createBuffer(); this.cap = cap || 1; this.inst = new Float32Array(this.cap * 20); this.n = 0; this.dirty = false; gl.bindBuffer(gl.ARRAY_BUFFER, this.ivb); gl.bufferData(gl.ARRAY_BUFFER, this.inst.byteLength, gl.DYNAMIC_DRAW);
    for (let a = 0; a < 5; a++) { gl.enableVertexAttribArray(4 + a); gl.vertexAttribPointer(4 + a, 4, gl.FLOAT, false, 80, a * 16); gl.vertexAttribDivisor(4 + a, 1); }
    gl.bindVertexArray(null);
  }
  clear() { this.n = 0; this.dirty = true; return this; }
  add(m, r = 1, g = 1, b = 1, w = 0) { if (this.n >= this.cap) return; const o = this.n++ * 20; this.inst.set(m, o); this.inst[o + 16] = r; this.inst[o + 17] = g; this.inst[o + 18] = b; this.inst[o + 19] = w; this.dirty = true; }
  draw() { if (!this.n) return; if (this.dirty) { gl.bindBuffer(gl.ARRAY_BUFFER, this.ivb); gl.bufferData(gl.ARRAY_BUFFER, this.inst.byteLength, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.inst, 0, this.n * 20); this.dirty = false; } gl.bindVertexArray(this.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0, this.n); }
}
