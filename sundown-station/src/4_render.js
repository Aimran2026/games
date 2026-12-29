// ============================================================
// Station state that affects the light: panes, piers
// ============================================================
let panes = [], staticDirty = true;
function buildStation() {
  const r = rng(1234); panes = []; const hole = [[-22, 3], [-8, 2], [-1, 3], [9, 2], [19, 3], [28, 2]];
  for (let s = 0; s < NSEG; s++) for (let k = 0; k < 56; k++) { const z = -35 + PANE * (k + 0.5); let miss = 0.13; for (const [hz, hs] of hole) if (Math.abs(z - hz) < 2.0 && Math.abs(s - hs) < 1.6) miss = 0.8; if (r() > miss) panes.push({ s, k, z }); }
  PIERS.forEach(p => { p.broken = false; }); MESH.hall.clear().add(M.id()); MESH.rib.clear(); for (let z = -35; z <= 35; z += 5) MESH.rib.add(M.T(0, 0, z), 1, 1, 1, 5 + z * 0.13);
  MESH.bar.clear(); for (let k = 1; k < 56; k++) if (k % 4) MESH.bar.add(M.T(0, 0, -35 + PANE * k)); MESH.wagon.clear().add(M.T(8.5, -0.36, -17)); MESH.bench.clear(); BENCHES.forEach(b => MESH.bench.add(M.mul(M.T(b.x, 0, b.z), M.RY(b.r)), 1, 1, 1, 3 + b.z * 0.07));
  MESH.lamp.clear(); for (const z of [-25, -15, -5, 5, 15, 25]) for (const x of [-9.3, 0.6]) MESH.lamp.add(M.T(x, 4.4, z), 1, 1, 1, 4 + z * 0.1); refreshStation();
}
const BENCHES = [{ x: -10.9, z: -22.5, r: PI / 2 }, { x: -10.9, z: -7.5, r: PI / 2 }, { x: -10.9, z: 7.5, r: PI / 2 }, { x: -10.9, z: 22.5, r: PI / 2 }, { x: -1.5, z: -15, r: 0 }, { x: -1.5, z: 14, r: PI }];
function paneM(p) { const a0 = p.s / NSEG * PI, a1 = (p.s + 1) / NSEG * PI, A = roofPt(a0), B = roofPt(a1), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); return M.chain(M.T((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 0.02, p.z), M.RZ(Math.atan2(dy, dx)), M.S(L - 0.06, 1, 1)); }
function refreshStation() { MESH.pane.clear(); for (const p of panes) MESH.pane.add(paneM(p), 1, 1, 1, (p.s * 7 + p.k * 13) % 50 * 0.21); MESH.pier.clear(); MESH.pierB.clear(); PIERS.forEach((p, i) => { (p.broken ? MESH.pierB : MESH.pier).add(M.mul(M.T(p.x, 0, p.z), M.RY((i * 2 % 4) * PI / 2)), 1, 1, 1, i * 0.37); }); staticDirty = true; }

const STATIC = ['hall', 'rib', 'bar', 'pane', 'pier', 'pierB', 'bench', 'lamp', 'wagon'], DYN = ['clock', 'rod', 'mark', 'rocket', ...Object.keys(PIECE).filter(k => k !== 'casing'), ...Object.keys(RB).map(k => 'r_' + k)], VIEW = ['rifle', 'rbolt', 'mag', 'handR', 'handL'];

// ---- sun camera fitted to the hall ----
const sunFrame = M.frame([0, 0, 0], V.mul(SUN, -1), [0, 0, -1]), sunView = M.rigidInv(sunFrame);
const sunVP = (() => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const x of [-12.6, 12.6]) for (const y of [-1.3, 11.4]) for (const z of [-39, 36.8]) { const p = M.pt(sunView, [x, y, z]); for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[a]); mx[a] = Math.max(mx[a], p[a]); } } return M.mul(M.ortho(mn[0], mx[0], mn[1], mx[1], -mx[2] - 1, -mn[2] + 1), sunView); })();
const shStatic = shadowTarget(2048), sh = shadowTarget(2048), shRifle = shadowTarget(1024);
const NF = [0.03, 160];
let RT = null, W = 0, Hh = 0, resScale = 1;
function makeTargets() {
  const w = Math.max(320, Math.round(canvas.width * resScale)), h = Math.max(180, Math.round(canvas.height * resScale)); if (RT && RT.w === w && RT.h === h) return;
  if (RT) { RT.tex.forEach(t => gl.deleteTexture(t)); RT.fb.forEach(f => gl.deleteFramebuffer(f)); }
  const hw = w >> 1, hh = h >> 1, qw = w >> 2, qh = h >> 2, hdr = (a, b) => tex2D(a, b, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR), lite = (a, b) => fullFloat ? tex2D(a, b, gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT, gl.LINEAR) : hdr(a, b);
  const t = { hdr: lite(w, h), depth: tex2D(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST), v1: hdr(hw, hh), v2: hdr(hw, hh), comb: lite(w, h), b1: hdr(qw, qh), b2: hdr(qw, qh), ldr: tex2D(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR) };
  RT = { w, h, hw, hh, qw, qh, t, f: { hdr: fbo(t.hdr, t.depth), v1: fbo(t.v1), v2: fbo(t.v2), comb: fbo(t.comb), b1: fbo(t.b1), b2: fbo(t.b2), ldr: fbo(t.ldr) } }; RT.tex = Object.values(t); RT.fb = Object.values(RT.f);
}
function resize() { const d = Math.min(devicePixelRatio || 1, 1.5); canvas.width = Math.min(1920, Math.round(innerWidth * d)); canvas.height = Math.round(canvas.width * innerHeight / innerWidth); makeTargets(); }

// ---- reflections: a cube map of the station ----
const CUBE = 256, cube = gl.createTexture(), blackCube = gl.createTexture();
for (const [t, n] of [[cube, CUBE], [blackCube, 1]]) { gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); for (let f = 0; f < 6; f++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGBA16F, n, n, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, n > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); }
function sceneUniforms(eye, vp, t) { set('uVP', vp); set('uEye', eye); set('uSun', SUN); set('uSunCol', SUN_COL); set('uSunM', sunVP); set('uTime', t); bindTex(0, gl.TEXTURE_2D, noiseTex, 'uNoise'); bindTex(1, gl.TEXTURE_2D, sh.t, 'uShadow'); }
function drawDepth(target, vp, names, clear) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.viewport(0, 0, target.size, target.size); gl.colorMask(false, false, false, false); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); if (clear) gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); use(P.depth); set('uVP', vp); for (const n of names) MESH[n].draw(); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); }
function drawSky(eye, vp) { use(P.sky); set('uSun', SUN); set('uEye', eye); set('uIVP', M.inv(vp)); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); fullscreen(); gl.depthMask(true); }
function shadowMain() { if (staticDirty) { drawDepth(shStatic, sunVP, STATIC, true); staticDirty = false; } gl.bindFramebuffer(gl.READ_FRAMEBUFFER, shStatic.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sh.f); gl.blitFramebuffer(0, 0, 2048, 2048, 0, 0, 2048, 2048, gl.DEPTH_BUFFER_BIT, gl.NEAREST); drawDepth(sh, sunVP, DYN, false); }
function captureCube() {
  shadowMain(); const db = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, db); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, CUBE, CUBE); const f = gl.createFramebuffer(), eye = [-2, 2.4, 2], D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], U = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
  for (let i = 0; i < 6; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, cube, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db); gl.viewport(0, 0, CUBE, CUBE); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const vp = M.mul(M.persp(PI / 2, 1, 0.1, 160), M.rigidInv(M.frame(eye, D[i], U[i]))); use(P.main); sceneUniforms(eye, vp, 0); set('uTex', 1); set('uRifle', 0); set('uCap', 1); set('uLightP', [0, 0, 0, 0]); bindTex(2, gl.TEXTURE_CUBE_MAP, blackCube, 'uCube'); bindTex(3, gl.TEXTURE_2D, shRifle.t, 'uShadow2'); for (const n of STATIC) MESH[n].draw(); drawSky(eye, vp); }
  bindTex(2, gl.TEXTURE_CUBE_MAP, cube); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(db);
}

// ---- particles ----
const PMAX = 900, pBuf = new Float32Array(PMAX * 9), pVao = gl.createVertexArray(), pVb = gl.createBuffer(); let parts = [];
gl.bindVertexArray(pVao); gl.bindBuffer(gl.ARRAY_BUFFER, pVb); gl.bufferData(gl.ARRAY_BUFFER, pBuf.byteLength, gl.DYNAMIC_DRAW); for (const [l, n, o] of [[0, 4, 0], [1, 4, 16], [2, 1, 32]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); } gl.bindVertexArray(null);
function part(p, v, life, size, col, a, o) { if (parts.length >= PMAX) parts.shift(); parts.push({ p: p.slice(), v, life, max: life, size, col, a, grow: 0, grav: 0, drag: 0, smoke: 0, ...o }); }

const FX = { rifleShadow: true, dust: true, contact: true, specks: true, bloom: true, fxaa: true };
let VOL_STEPS = 18, prevVP = null;
function render(cam, t) { // cam: {m, fov, cine, focus, blur, flash, hurt, light}
  makeTargets(); const eye = [cam.m[12], cam.m[13], cam.m[14]], view = M.rigidInv(cam.m), vp = M.mul(M.persp(cam.fov, RT.w / RT.h, NF[0], NF[1]), view), ivp = M.inv(vp); if (!prevVP) prevVP = vp;
  gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  gl.disable(gl.CULL_FACE); pass('Sun shadow map (2048)', shadowMain);
  let rm = sunVP; if (cam.view && FX.rifleShadow) { const c = M.pt(cam.view, [0, 0, -0.1]), lv = M.rigidInv(M.frame(c, V.mul(SUN, -1), [0, 1, 0])); rm = M.mul(M.ortho(-0.5, 0.5, -0.5, 0.5, -0.9, 0.9), lv); pass('Rifle shadow map (1024)', () => drawDepth(shRifle, rm, VIEW, true)); }
  gl.enable(gl.CULL_FACE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, RT.f.hdr); gl.viewport(0, 0, RT.w, RT.h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
  use(P.main); sceneUniforms(eye, vp, t); set('uCap', 0); set('uRifle', 0); set('uTex', 1); set('uLightP', cam.light ? [...cam.light.p, cam.light.k] : [0, 0, 0, 0]); set('uLightC', cam.light ? cam.light.c : [0, 0, 0]); bindTex(2, gl.TEXTURE_CUBE_MAP, cube, 'uCube'); bindTex(3, gl.TEXTURE_2D, shRifle.t, 'uShadow2');
  if (cam.view) pass('Rifle and hands', () => { gl.depthRange(0, 0.08); set('uRifle', 1); set('uWear', 0.13); set('uRifleM', rm); set('uTex', RSCALE); for (const n of VIEW) MESH[n].draw(); gl.depthRange(0, 1); set('uRifle', 0); set('uWear', 0); set('uTex', 1); });
  pass('Robots, rubble, clock', () => { set('uTex', 2.2); set('uWear', 0.055); for (const n of DYN) if (n.startsWith('r_')) MESH[n].draw(); set('uWear', 0); set('uTex', 1); for (const n of DYN) if (!n.startsWith('r_')) MESH[n].draw(); set('uTex', 14); MESH.casing.draw(); set('uTex', 1); MESH.beam.draw(); if (cam.cine) { set('uTex', 40); MESH.bullet.draw(); set('uTex', 1); } });
  pass('Station materials and light', () => { gl.disable(gl.CULL_FACE); for (const n of ['pier', 'pierB', 'bench', 'wagon', 'hall', 'rib', 'bar', 'lamp', 'pane']) MESH[n].draw(); drawSky(eye, vp); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  if (cam.cine && MESH.cone.n) { use(P.cone); set('uVP', vp); set('uEye', eye); MESH.cone.draw(); }
  if (FX.specks) pass('Dust specks', () => { use(P.speck); set('uVP', vp); set('uEye', eye); set('uSunM', sunVP); set('uSunCol', SUN_COL); set('uTime', t); set('uH', RT.h / Math.tan(cam.fov / 2) / 2); bindTex(1, gl.TEXTURE_2D, sh.t, 'uShadow'); gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.POINTS, 0, 420); });
  if (parts.length) pass('Smoke and sparks', () => { const s = parts.slice().sort((a, b) => b.smoke - a.smoke); s.forEach((q, i) => { const k = q.life / q.max, o = i * 9; pBuf[o] = q.p[0]; pBuf[o + 1] = q.p[1]; pBuf[o + 2] = q.p[2]; pBuf[o + 3] = q.size + q.grow * (1 - k); pBuf[o + 4] = q.col[0]; pBuf[o + 5] = q.col[1]; pBuf[o + 6] = q.col[2]; pBuf[o + 7] = q.a * (q.smoke ? Math.min(1, k * 1.5) * Math.min(1, (1 - k) * 12) : k); pBuf[o + 8] = q.smoke ? 1 + (i % 7) * 0.13 : 0; }); gl.bindBuffer(gl.ARRAY_BUFFER, pVb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pBuf, 0, s.length * 9); use(P.part); set('uVP', vp); set('uH', RT.h / Math.tan(cam.fov / 2)); bindTex(0, gl.TEXTURE_2D, noiseTex, 'uNoise'); gl.bindVertexArray(pVao); gl.drawArrays(gl.POINTS, 0, s.length); });
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(true);
  const full = (f, w, h, pr, fn) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); use(pr); fn && fn(); fullscreen(); };
  pass('Dust in the air (18 steps, half size)', () => { full(RT.f.v1, RT.hw, RT.hh, P.vol, () => { set('uSun', SUN); set('uSunCol', SUN_COL); set('uSunM', sunVP); set('uIVP', ivp); set('uEye', eye); set('uTime', t); set('uSteps', VOL_STEPS); set('uAO', FX.contact ? 1 : 0); set('uDust', FX.dust ? 1 : 0); set('uRes', [RT.w, RT.h]); bindTex(0, gl.TEXTURE_2D, RT.t.depth, 'uDepth'); bindTex(1, gl.TEXTURE_2D, sh.t, 'uShadow'); bindTex(2, gl.TEXTURE_3D, noise3D, 'uN3'); }); full(RT.f.v2, RT.hw, RT.hh, P.vblur, () => { bindTex(0, gl.TEXTURE_2D, RT.t.v1, 'uT'); bindTex(1, gl.TEXTURE_2D, RT.t.depth, 'uDepth'); set('uPx', [1 / RT.hw, 1 / RT.hh]); set('uNF', NF); }); });
  // the dust is added inside the glow and colour passes; only the bullet camera needs a pass of its own
  if (cam.cine) pass('Bullet camera blur', () => full(RT.f.comb, RT.w, RT.h, P.comb, () => { bindTex(0, gl.TEXTURE_2D, RT.t.hdr, 'uT'); bindTex(1, gl.TEXTURE_2D, RT.t.v2, 'uV'); bindTex(2, gl.TEXTURE_2D, RT.t.depth, 'uDepth'); set('uCine', cam.cine ? 1 : 0); set('uFocus', cam.focus || 1); set('uBlurAmt', cam.blur === undefined ? 1 : cam.blur); set('uRes', [RT.w, RT.h]); set('uNF', NF); set('uIVP', ivp); set('uPVP', prevVP); }));
  const lit = cam.cine ? RT.t.comb : RT.t.hdr, addDust = () => { bindTex(2, gl.TEXTURE_2D, RT.t.v2, 'uV'); set('uMix', cam.cine ? 0 : 1); };
  pass('Glow', () => { full(RT.f.b1, RT.qw, RT.qh, P.bright, () => { bindTex(0, gl.TEXTURE_2D, lit, 'uT'); set('uPx', [1 / RT.w, 1 / RT.h]); addDust(); }); for (let k = 0; k < 2; k++) { full(RT.f.b2, RT.qw, RT.qh, P.blur, () => { bindTex(0, gl.TEXTURE_2D, RT.t.b1, 'uT'); set('uPx', [(1 + k * 1.5) / RT.qw, 0]); }); full(RT.f.b1, RT.qw, RT.qh, P.blur, () => { bindTex(0, gl.TEXTURE_2D, RT.t.b2, 'uT'); set('uPx', [0, (1 + k * 1.5) / RT.qh]); }); } });
  pass('Colour and edge smoothing', () => { full(RT.f.ldr, RT.w, RT.h, P.tone, () => { bindTex(0, gl.TEXTURE_2D, lit, 'uT'); bindTex(1, gl.TEXTURE_2D, RT.t.b1, 'uB'); set('uFlash', cam.flash || 0); set('uHurt', cam.hurt || 0); set('uTime', t); set('uExp', 1.0); addDust(); }); full(null, canvas.width, canvas.height, P.fxaa, () => { bindTex(0, gl.TEXTURE_2D, RT.t.ldr, 'uT'); set('uPx', [1 / RT.w, 1 / RT.h]); }); });
  prevVP = vp; pollProf();
}
