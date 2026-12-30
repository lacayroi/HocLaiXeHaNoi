import * as THREE from 'three';
import { GB } from './gb.js';
import { SPEC } from '../core/vehicle.js';
import { photo } from './assets.js'; import { matte } from './materials.js';
/** Buồng lái: táp-lô bọc da, đồng hồ số, màn hình bản đồ, vô lăng, cần xi nhan, kính lái có mưa và gạt nước */
const EX = -0.36, DZ = -0.62;
const mix = (a, b, t) => a + (b - a) * t, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const soft = (color, rep = 7, o = {}) => { o = { envMapIntensity: 1.7, ...o }; const n = photo('leather_n').clone(); n.repeat.set(rep, rep); n.needsUpdate = true; return new THREE.MeshStandardMaterial({ vertexColors: true, color, normalMap: n, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.72, side: THREE.DoubleSide, ...o }); };
/** lưới cong từ hàm f(u,v), UV theo mét */
function sheet(g, f, nu, nv, color, scale = [1, 1]) { const at = g.p.length / 3, P = [], c = new THREE.Color(color).toArray(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv)); const N = P.map(() => [0, 0, 0]), ix = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; ix.push(a, b, e, a, e, d); } for (let q = 0; q < ix.length; q += 3) { const [A, B, C] = [P[ix[q]], P[ix[q + 1]], P[ix[q + 2]]], u = B.map((v, k) => v - A[k]), v = C.map((w, k) => w - A[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const e of [ix[q], ix[q + 1], ix[q + 2]]) for (let k = 0; k < 3; k++) N[e][k] += n[k]; } P.forEach((p, k) => { const l = Math.hypot(...N[k]) || 1; g.v(...p, N[k][0] / l, N[k][1] / l, N[k][2] / l, (k % (nu + 1)) / nu * scale[0], Math.floor(k / (nu + 1)) / nv * scale[1], c); }); for (const e of ix) g.i.push(at + e); return g; }
/** khối bo góc (superellipse) */
function pad(g, x, y, z, w, h, d, color, { e = 0.35, seg = 24, rings = 10, tilt = 0 } = {}) { const s = (v, p) => Math.sign(v) * Math.abs(v) ** p, ct = Math.cos(tilt), st = Math.sin(tilt); return sheet(g, (u, v) => { const a = u * Math.PI * 2, b = (v - 0.5) * Math.PI, cb = s(Math.cos(b), e), X = s(Math.cos(a), e) * cb * w / 2, Y = s(Math.sin(a), e) * cb * h / 2, Z = s(Math.sin(b), 0.8) * d / 2; return [x + X, y + Y * ct - Z * st, z + Y * st + Z * ct]; }, seg, rings, color, [w * 2, h * 2]); }

/** ảnh gương. same = xuất màu giống hệt cảnh chính (đã qua ánh xạ tông, mã hoá sRGB) nên dùng chung bộ tô bóng, không phải dịch thêm; chất lượng Cao có hậu kỳ HDR nên dùng ảnh tuyến tính */
export function mirrorTarget(w, h, same) {
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 0 }), t = rt.texture; t.colorSpace = THREE.SRGBColorSpace; if (same) { rt.isXRRenderTarget = true; t.internalFormat = 'RGBA8'; } return [rt, mirrorMat(rt)];
}
export function mirrorMat(rt, o = {}) {
  const m = new THREE.MeshBasicMaterial({ map: rt.texture, ...o }); if (!rt.isXRRenderTarget) return m; m.toneMapped = false; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(pow(diffuseColor.rgb * .9478672986 + .0521327014, vec3(2.4)), diffuseColor.rgb * .0773993808, vec3(lessThanEqual(diffuseColor.rgb, vec3(.04045))));'); }; m.customProgramCacheKey = () => 'guong'; return m;
}
/** đổi kiểu ảnh gương theo mức chất lượng */
export function mirrorMode(pc, same) { for (const M of pc.mirrors || []) { if (!!M.rt.isXRRenderTarget === same) continue; const [rt, m] = mirrorTarget(M.rt.width, M.rt.height, same); M.rt.dispose(); M.mesh.material.dispose(); M.rt = rt; M.mesh.material = m; } }
export function buildCockpit(pc, mirrorGeo) {
  const I = pc.inside = new THREE.Group(); pc.body.add(I); const hw = SPEC.W / 2, belt = pc.o.belt, zf = -SPEC.L / 2; pc.eye = new THREE.Vector3(EX, 1.19, 0.12);
  const add = (g, m, rs = true) => { const x = new THREE.Mesh(g.geo(), m); x.receiveShadow = rs; I.add(x); return x; };
  const SK = pc.skins = [soft('#ffffff', 6), soft('#ffffff', 9, { roughness: 0.62 })], trimM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.85 }), gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1 }), cloth = matte(soft('#ffffff', 5, { roughness: .91, envMapIntensity: 1, normalScale: new THREE.Vector2(.23, .23) })); pc.inMats = [...SK, cloth]; pc.inMat = { set emissiveIntensity(v) { for (const m of pc.inMats) { m.emissive.set('#2a3346'); m.emissiveIntensity = v; } } };
  const up = new GB(), lo = new GB(), tr = new GB(), gl = new GB(), cl = new GB(), TOP = '#30343a', LOW = '#7d7468', SEAT = '#6f665b';
  // mặt táp-lô: nhô chụp đồng hồ trước người lái, uốn xuống hai đầu
  const crown = (x) => 0.882 + 0.022 * bump(x, EX, 0.27) - 0.05 * Math.abs(x / 0.8) ** 3, lip = (x) => DZ + 0.13 + 0.045 * bump(x, EX, 0.24) - 0.05 * Math.abs(x / 0.8) ** 2;
  sheet(up, (u, v) => { const x = mix(-0.82, 0.82, u), c = crown(x), l = lip(x), zb = -1.14 + 0.1 * (x / 0.8) ** 2; if (v < 0.2) { const t = v / 0.2 * Math.PI * 0.62; return [x, c - 0.028 + 0.028 * Math.sin(Math.PI / 2 - (Math.PI * 0.62 - t)), l + 0.03 * Math.cos(Math.PI / 2 - (Math.PI * 0.62 - t)) - 0.0]; } const t = (v - 0.2) / 0.8; return [x, c + 0.012 * Math.sin(t * Math.PI) - 0.035 * t * t, mix(l, zb, t)]; }, 44, 16, TOP, [3.3, 1.2]);
  // nẹp chân kính: nối mép sau táp-lô với capô, không để hở xuống đường
  { const { top, zh, zt } = pc.o, wh = top(zh, 1)[0], wt = top(zt, 1)[0]; sheet(up, (u, v) => { const x = mix(-0.84, 0.84, u), p = top(zh, Math.max(-1, Math.min(1, x / wh))), t = Math.max(0, v - 0.2) / 0.8, y0 = crown(x) - 0.05, z0 = -1.02; return v < 0.2 ? [x, y0 - 0.1 * (1 - v / 0.2), z0] : [x, mix(y0, p[1] + 0.004, t), mix(z0, zh - 0.015, t)]; }, 44, 5, '#141517', [3.3, 0.3]);
    // khoang sau: kệ dưới kính hậu nối vào nắp cốp
    sheet(cl, (u, v) => { const x = mix(-0.8, 0.8, u), p = top(zt, Math.max(-1, Math.min(1, x / wt))); return [x, mix(0.9, p[1] + 0.004, v * v), mix(1.36, zt + 0.015, v)]; }, 20, 5, '#5d574e'); }
  // mặt đứng: phần trên tối, dải nẹp, phần dưới sáng
  const face = (x, y) => lip(x) - 0.045 - 0.07 * ((0.86 - y) / 0.4) * 0 - (y < 0.72 ? (0.72 - y) * 0.28 : 0) - 0.05 * bump(x, EX, 0.2) * (y > 0.76 ? 1 : 0.4);
  sheet(up, (u, v) => { const x = mix(-0.82, 0.82, u), y = mix(crown(x) - 0.03, 0.735, v); return [x, y, face(x, y)]; }, 40, 5, '#1d1f22', [3.3, 0.3]);
  sheet(tr, (u, v) => { const x = mix(-0.82, 0.82, u), y = 0.737 - v * 0.014; return [x, y, face(x, y) + 0.006 * Math.sin(v * Math.PI) + 0.003]; }, 30, 3, '#c9ccd0');
  sheet(lo, (u, v) => { const x = mix(-0.82, 0.82, u), y = mix(0.722, 0.36, v); return [x, y, face(x, y) + 0.018 * Math.sin(Math.min(1, v * 1.6) * Math.PI)]; }, 30, 8, LOW, [3.3, 0.8]);
  // cửa gió
  const vent = (x, y, w, h) => { const z = face(x, y) + 0.012; pad(gl, x, y, z, w + 0.022, h + 0.022, 0.03, '#0b0c0d', { e: 0.3, seg: 20, rings: 6 }); for (let i = 0; i < 4; i++) tr.box(x, y - h / 2 + (i + 0.35) * h / 4, z + 0.013, w - 0.012, 0.0045, 0.012, '#4a4d52'); tr.box(x, y - h / 2 + 0.006, z + 0.016, 0.006, h - 0.014, 0.012, '#8a8e94'); for (const s of [-1, 1]) tr.box(x, y + s * (h / 2 + 0.006) - 0.0015, z + 0.014, w + 0.01, 0.003, 0.004, '#b9bdc2'); };
  vent(-0.7, 0.795, 0.13, 0.055); vent(0.7, 0.79, 0.13, 0.055); vent(0.075, 0.775, 0.1, 0.045); vent(0.19, 0.775, 0.1, 0.045);
  // cụm điều hoà + nút
  { const y = 0.655, z = face(0.13, y) + 0.02; pad(gl, 0.13, y, z, 0.28, 0.06, 0.03, '#0d0e10', { e: 0.25 }); for (const x of [0.03, 0.23]) { tr.cyl([x, y, z + 0.012], [x, y, z + 0.034], 0.022, 0.019, '#9a9ea3', 20); gl.cyl([x, y, z + 0.034], [x, y, z + 0.036], 0.015, 0.015, '#141518', 16); } for (let i = 0; i < 4; i++) tr.box(0.075 + i * 0.027, y - 0.01, z + 0.014, 0.02, 0.018, 0.005, '#2d3034'); }
  // bệ giữa + cần số + tay phanh
  sheet(lo, (u, v) => { const a = u * Math.PI, z = mix(DZ + 0.02, 0.75, v), h = mix(0.52, 0.4, Math.min(1, v * 2.2)); return [0.02 + Math.cos(a) * 0.125 * (1 - 0.0 * v), 0.2 + Math.sin(a) ** 0.35 * (h - 0.2), z]; }, 16, 10, '#2a2c30', [0.6, 2]); pad(gl, 0.02, 0.435, -0.25, 0.15, 0.03, 0.3, '#111214', { e: 0.3 });
  const lev = pc.lever = new THREE.Group(), lg = new GB(); lg.cyl([0, 0, 0], [0, 0.1, 0.01], 0.012, 0.01, '#b8bcc1', 10); pad(lg, 0, 0.125, 0.012, 0.045, 0.06, 0.055, '#17181a', { e: 0.6, seg: 16 }); lev.add(new THREE.Mesh(lg.geo(), gloss)); lev.position.set(0.02, 0.44, -0.25); I.add(lev);
  const hb = pc.hbrake = new THREE.Group(), hg = new GB(); hg.cyl([0, 0, 0], [0, 0.05, -0.2], 0.016, 0.018, '#1c1d20', 10); hg.cyl([0, 0.05, -0.2], [0, 0.053, -0.212], 0.009, 0.009, '#c7cbd0', 8); hb.add(new THREE.Mesh(hg.geo(), SK[1])); hb.position.set(0.02, 0.42, 0.3); I.add(hb);
  // cửa, ghế
  for (const s of [-1, 1]) { const X = (y) => s * (hw - 0.075 - 0.03 * Math.max(0, y - 0.7)); sheet(up, (u, v) => { const z = mix(-1.12, 1.6, s < 0 ? 1 - u : u), y = mix(belt + 0.012 + 0.04 * Math.max(0, z - 0.6), 0.74, v); return [X(y) - s * 0.03 * Math.sin(v * Math.PI * 0.5), y, z]; }, 14, 5, TOP, [3, 0.4]); sheet(lo, (u, v) => { const z = mix(-1.12, 1.6, s < 0 ? 1 - u : u), y = mix(0.74, 0.2, v); return [X(y) - s * (0.03 + 0.012 * Math.sin(v * 6)), y, z]; }, 14, 6, LOW, [3, 0.9]);
    pad(up, s * (hw - 0.135), 0.7, 0.12, 0.09, 0.055, 0.62, '#2b2d31', { e: 0.45 }); tr.box(s * (hw - 0.128), 0.79, -0.28, 0.014, 0.016, 0.14, '#c4c8cd'); pad(gl, s * (hw - 0.135), 0.73, -0.08, 0.06, 0.012, 0.16, '#0e0f11', { e: 0.3 }); for (let i = 0; i < (s < 0 ? 4 : 1); i++) tr.box(s * (hw - 0.135) + (i % 2 ? 0.013 : -0.013) * (s < 0 ? 1 : 0), 0.735, -0.11 + Math.floor(i / 2) * 0.05, 0.02, 0.008, 0.03, '#3a3d42');
    if (s > 0) { pad(up, s * 0.38, 0.4, 0.38, 0.5, 0.17, 0.52, SEAT, { e: 0.4 }); pad(up, s * 0.38, 0.75, 0.68, 0.47, 0.66, 0.15, SEAT, { e: 0.45, tilt: 0.18 }); pad(up, s * 0.38, 1.14, 0.76, 0.26, 0.19, 0.1, SEAT, { e: 0.5 }); } // ghế sau, trụ C, viền nóc phía sau
    pad(up, s * 0.35, 0.4, 1.02, 0.72, 0.18, 0.56, SEAT, { e: 0.35 }); pad(up, s * 0.35, 0.68, 1.33, 0.72, 0.58, 0.17, SEAT, { e: 0.35, tilt: 0.2 }); pad(up, s * 0.38, 0.985, 1.4, 0.27, 0.13, 0.1, SEAT, { e: 0.5 });
    cl.quad([s * 0.755, belt + 0.02, 1.26], [s * 0.735, belt + 0.03, 1.64], [s * 0.555, 1.435, 0.86], [s * 0.59, 1.425, 0.6], '#a39c8f'); cl.quad([s * 0.735, belt + 0.03, 1.64], [s * 0.65, belt + 0.03, 1.66], [s * 0.5, 1.435, 0.9], [s * 0.555, 1.435, 0.86], '#989184'); cl.cyl([s * 0.6, 1.44, 0.36], [s * 0.57, 1.43, 0.86], 0.04, 0.036, '#a39c8f', 10, false); gl.cyl([s * 0.768, belt + 0.004, 0.5], [s * 0.76, belt + 0.03, 1.3], 0.014, 0.014, '#0c0d0e', 8, false);
    // trụ A ốp nỉ: tiết diện dẹt, rộng phía dưới
    const A = [s * 0.742, belt - 0.03, zf + 1.13], T = [s * 0.565, 1.425, zf + 1.93]; sheet(cl, (u, v) => { const a = u * Math.PI * 2, r1 = mix(0.05, 0.036, v), r2 = 0.03; return [mix(A[0], T[0], v) + Math.cos(a) * r1 * 0.75 - s * 0.006, mix(A[1], T[1], v) + 0.012 * Math.sin(v * Math.PI) + Math.sin(a) * r2 * .82, mix(A[2], T[2], v) + -Math.sin(a) * r2 * .58 - Math.cos(a) * s * .009]; }, 24, 12, '#918e88', [.18, 1]);
    // Gioăng cao su chạy dọc hai mép trụ A.
    for (const edge of [-1, 1]) {
      const base = [A[0] + edge * .036, A[1], A[2] - edge * s * .009];
      const tip = [T[0] + edge * .026, T[1], T[2] - edge * s * .009];
      gl.cyl(base, tip, .009, .007, '#111316', 10);
    }
    const B = [s * 0.6, 1.44, 0.36], b0 = [s * 0.75, belt, 0.42]; cl.cyl(T, B, 0.034, 0.04, '#a39c8f', 10, false); cl.cyl([s * 0.785, belt - 0.16, 0.46], B, 0.06, 0.046, '#a39c8f', 10, false); gl.cyl([s * 0.752, belt + 0.004, zf + 1.12], [s * 0.768, belt + 0.004, 0.5], 0.014, 0.014, '#0c0d0e', 8, false);
    const p = [s * 0.742, belt, zf + 1.3], q = [s * 0.745, belt, zf + 1.5], t = [s * 0.69, belt + 0.14, zf + 1.48]; gl.tri(p, q, t, '#141517'); gl.cyl([s * 0.72, 0.965, -0.73], [s * 0.84, 0.985, -0.79], 0.022, 0.028, '#141517', 10, false); (pc.side ||= []).push([A, T, B, b0]); }
  // trần, tấm che nắng, giá gương
  sheet(cl, (u, v) => { const x = mix(-0.6, 0.6, u); return [x, 1.45 - 0.03 * (x / 0.6) ** 2 - 0.012 * (1 - v), mix(zf + 1.9, 0.9, v)]; }, 12, 6, '#b8b2a5'); for (const x of [-0.33, 0.33]) pad(cl, x, 1.408, zf + 2.05, 0.4, 0.018, 0.15, '#aca698', { e: 0.3 });
  // Nối trần với mép kính cong, kể cả khi nhìn xiên hoặc ở màn hình hẹp.
  sheet(cl, (u, v) => {
    const t = 2 * u - 1;
    return [t * mix(.566, .6, v), mix(1.438 - .02 * t * t, 1.438 - .03 * t * t, v),
      mix(zf + 1.92 - .1 * (1 - t * t), zf + 1.92, v)];
  }, 28, 2, '#4b4945');
  // Đế dán trên kính và khớp sau gương chiếu hậu.
  pad(gl, .047, 1.398, -.46, .071, .026, .065, '#16191e', { tilt: -.57 });
  gl.cyl([.047, 1.397, -.46], [.06, 1.335, -.505], .014, .011, '#1c2024', 16);
  gl.ball(.06, 1.335, -.493, .022, .021, .016, '#111418', 16, 10);
  cl.quad([-0.82, 0.21, 1.6], [0.82, 0.21, 1.6], [0.82, 0.21, -1.15], [-0.82, 0.21, -1.15], '#141516'); cl.quad([-0.82, 0.21, -1.08], [0.82, 0.21, -1.08], [0.82, 0.9, -1.08], [-0.82, 0.9, -1.08], '#0c0d0e'); // sàn, vách khoang máy
  // khung đồng hồ + màn hình giữa
  const gy = 0.934, gz = lip(EX) + 0.012; pad(gl, EX, gy, gz - 0.012, 0.36, 0.145, 0.03, '#08090a', { e: 0.22, tilt: -0.25 }); const sx = 0.13, sy = 0.905, sz = lip(0.13) + 0.034; pad(gl, sx, sy, sz - 0.012, 0.272, 0.166, 0.016, '#0a0b0c', { e: 0.14, tilt: -0.12 });
  // Chụp đồng hồ, nẹp màn hình, đường may và khe sấy dưới chân kính.
  pad(up, EX, gy + .014, gz - .053, .394, .147, .092, '#24282e', { tilt: -.25 });
  pad(tr, sx, sy, sz - .014, .277, .171, .013, '#84878a', { e: .16, tilt: -.12 });
  for (const x of [-.36, .32]) {
    for (let i = 0; i < 3; ++i) {
      const z = -.946 + .013 * i;
      sheet(gl, (u, v) => {
        const X = x + (u - .5) * .41, Z = z + .006 * v + .06 * (X / .8) ** 2;
        const t = (Z - lip(X)) / (-1.14 + .1 * (X / .8) ** 2 - lip(X));
        return [X, crown(X) + .012 * Math.sin(t * Math.PI) - .035 * t * t + .002, Z];
      }, 16, 1, '#0e1012');
    }
  }
  const seam = (x) => [x, crown(x) + .003, lip(x) - .026];
  for (let i = -89; i < 89; ++i) {
    const x = i * .009;
    if (Math.abs(x - EX) > .2 && Math.abs(x - sx) > .14)
      tr.cyl(seam(x), seam(x + .0065), .0008, .0008, '#aca596', 5, false);
  }
  add(up, SK[0]); add(lo, SK[1]); add(tr, trimM); add(gl, gloss); add(cl, cloth);
  const scr = (w, h, W, H, x, y, z, rx) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(x, y, z); m.rotation.x = rx; I.add(m); return [c, t]; };
  [pc.gc, pc.gt] = scr(0.338, 0.124, 576, 212, EX, gy, gz + 0.006, -0.25); [pc.nc, pc.nt] = scr(0.254, 0.148, 512, 298, sx, sy, sz - 0.0025, -0.12);
  // vô lăng 3 chấu
  const w = pc.wheel = new THREE.Group(); w.position.set(EX, .908, DZ + .389); w.rotation.x = -0.42; const spin = pc.spin = new THREE.Group(); w.add(spin); I.add(w); const rimG = new THREE.TorusGeometry(0.183, 0.0155, 18, 72), rp = rimG.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), a = Math.atan2(y, x), k = 0.16 * (bump(a, 0.35, 0.3) + bump(a, Math.PI - 0.35, 0.3)), l = Math.hypot(x, y), q = l + (l - 0.183) * k; rp.setXYZ(i, x / l * q, y / l * q, rp.getZ(i) * (1 + k)); } rimG.computeVertexNormals(); const rn = photo('leather_n').clone(); rn.repeat.set(26, 2); rn.needsUpdate = true; const leather = new THREE.MeshStandardMaterial({ color: '#303236', roughness: .51, normalMap: rn, normalScale: new THREE.Vector2(.8, .8) });
  pc.inMats.push(leather);
  spin.add(new THREE.Mesh(rimG, leather));
  // Đường chỉ đôi ở mặt trong vành vô lăng.
  const thread = new GB();
  const stitch = (a, b) => {
    const r = .183 + .0158 * Math.cos(b);
    return [Math.cos(a) * r, Math.sin(a) * r, .0158 * Math.sin(b)];
  };
  for (let i = 0; i < 144; i++) {
    const a = i * Math.PI / 72;
    for (const b of [2.18, 2.4]) thread.cyl(stitch(a, b), stitch(a + .03, b), .0006, .0006, '#908779', 4, false);
  }
  spin.add(new THREE.Mesh(thread.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 })));
  const sp = new GB(), st = new GB(), bt = new GB(); pad(sp, 0, -0.006, 0.004, 0.155, 0.125, 0.06, '#222427', { e: 0.55, seg: 32, rings: 14 }); for (const s of [-1, 1]) { sheet(sp, (u, v) => [s * mix(0.06, 0.176, u), mix(0.03, -0.022, v) + 0.012 * u, 0.004 - 0.008 * u + 0.008 * Math.sin(v * Math.PI)], 6, 5, '#1c1d20'); sheet(st, (u, v) => [s * mix(0.075, 0.172, u), mix(-0.021, -0.031, v) + 0.012 * u, 0.006 - 0.008 * u + 0.004 * Math.sin(v * Math.PI)], 6, 3, '#bfc3c8'); for (const [bx, by] of [[0.1, 0.018], [0.128, 0.02], [0.1, -0.004], [0.128, -0.002]]) pad(bt, s * bx, by, 0.013, 0.021, 0.015, 0.009, '#0f1012', { e: 0.4, seg: 12, rings: 5 }); } sheet(sp, (u, v) => [mix(-0.024, 0.024, u), mix(-0.055, -0.176, v), 0.004 - 0.01 * v + 0.006 * Math.sin(u * Math.PI)], 5, 5, '#1c1d20'); sheet(st, (u, v) => { const a = u * Math.PI * 2, r = 0.017 + 0.0022 * Math.cos(v * 6.283); return [Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.85, 0.0345 + 0.002 * Math.sin(v * 6.283)]; }, 24, 6, '#d5d8dc'); for (const sign of [-1, 1]) {
    for (const y of [.018, -.004]) {
      st.box(sign * .1, y - .0007, .0178, .009, .0014, .0005, '#e0e7ed');
      if (y > 0) st.box(sign * .1, y - .0045, .0178, .0014, .009, .0006, '#e0e7ed');
      for (const d of [-1, 1]) st.cyl([sign * .125, y + .002 + d * .004, .018], [sign * .131, y + .002, .018], .00085, .00085, '#e0e7ed', 5);
    }
  }
  const dbl = (m) => { m.side = THREE.DoubleSide; return m; }; spin.add(new THREE.Mesh(sp.geo(), dbl(SK[1].clone())), new THREE.Mesh(st.geo(), dbl(trimM.clone())), new THREE.Mesh(bt.geo(), gloss)); spin.children.forEach((m) => (m.receiveShadow = true));
  // cần xi nhan (trái) và cần gạt mưa (phải)
  pc.stalks = [-1, 1].map((s) => { const g = new THREE.Group(), b = new GB(); b.cyl([0, 0, 0], [s * 0.13, 0.022, 0.01], 0.0085, 0.0075, '#17181a', 10); b.cyl([s * 0.13, 0.022, 0.01], [s * 0.175, 0.03, 0.013], 0.012, 0.0105, '#202226', 12); b.cyl([s * 0.142, 0.0245, 0.011], [s * 0.147, 0.0252, 0.0112], 0.0124, 0.0124, '#cfd3d7', 12); g.add(new THREE.Mesh(b.geo(), gloss)); g.position.set(EX + s * 0.045, 0.855, DZ + 0.255); I.add(g); return g; });
  // kính cửa: vệt loá nhẹ
  { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = 'rgba(120,150,155,.05)'; x.fillRect(0, 0, 128, 128); const gr = x.createLinearGradient(30, 0, 100, 0); gr.addColorStop(0, 'rgba(235,246,255,0)'); gr.addColorStop(0.5, 'rgba(235,246,255,.09)'); gr.addColorStop(1, 'rgba(235,246,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const P = [], U = []; for (const [A, T, B, b] of pc.side) { P.push(...A, ...T, ...B, ...A, ...B, ...b); U.push(0, 0, 0.45, 1, 1, 1, 0, 0, 1, 1, 1, 0); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); I.add(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }))); }
  // kính lái: dải tối mép trên, giọt mưa, vùng cần gạt quét
  const [A0, T0] = pc.side[0], [A1, T1] = pc.side[1], ws = new GB();
  const glassPoint = (u, v) => { const L = A0.map((a, i) => mix(a, T0[i], v)), R = A1.map((a, i) => mix(a, T1[i], v)), q = 1 - (u * 2 - 1) ** 2; return [mix(L[0], R[0], u), mix(L[1], R[1], u) + 0.02 * q * v, mix(L[2], R[2], u) - 0.1 * q]; };
  sheet(ws, glassPoint, 28, 12, '#fff'); pc.wu = { t: { value: 0 }, rain: { value: 0 }, phase: { value: 0 }, cycles: { value: 0 }, parked: { value: 0 }, lite: { value: new THREE.Color(1, 1, 1) } };
  const wsm = pc.wind = new THREE.Mesh(ws.geo(), new THREE.ShaderMaterial({ uniforms: pc.wu, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vU; uniform float t,rain,phase,cycles,parked; uniform vec3 lite;
    vec3 h3(vec2 p){ vec3 q=vec3(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)),dot(p,vec2(419.2,371.9))); return fract(sin(q)*43758.5453); }
    // giọt đứng yên: xuất hiện rồi khô dần / bị gạt; trả về pháp tuyến giả xy và độ phủ
    vec3 drops(vec2 uv,float n,float life){ vec2 g=uv*n,i=floor(g),f=fract(g)-.5; vec3 h=h3(i); float a=fract(t*life+h.z); vec2 o=(h.xy-.5)*.7; float r=(.05+.24*h.y*h.y)*smoothstep(0.,.06,a)*(1.-smoothstep(.6,1.,a)); vec2 d=(f-o)*vec2(1.,.86); float l=length(d); float m=1.-smoothstep(.72*r,r+.0001,l); return vec3(d/max(r,.01),m); }
    vec3 runs(vec2 uv){ vec2 g=uv*vec2(26.,3.2); float c=floor(g.x); vec3 h=h3(vec2(c,7.)); g.y+=t*(.25+.5*h.y)+h.x*9.; vec2 i=vec2(c,floor(g.y)); vec3 k=h3(i); if(k.z<.8) return vec3(0.); vec2 f=vec2(fract(g.x)-.5+sin(g.y*7.+k.x*6.)*.2+(h.z-.5)*.4,fract(g.y)); vec2 d=vec2(f.x*.9,(f.y-.2)*2.6); float m=1.-smoothstep(.12,.2,length(d)); float tr=(1.-smoothstep(.03,.09,abs(f.x)))*smoothstep(.2,.3,f.y)*(1.-f.y)*.22; return vec3(d*4.,max(m,tr)); }
    void main(){ vec2 uv=vU*vec2(1.62,1.); float edge=min(min(vU.x,1.-vU.x)*1.62,min(vU.y,1.-vU.y));
      float border=1.-smoothstep(.023,.029,edge);
      vec2 tile=uv*158.;
      tile.x+=.5*mod(floor(tile.y),2.);
      float dots=(1.-smoothstep(.16,.4,length(fract(tile)-.5)))*(1.-smoothstep(.025,.053,edge));
      float tint=smoothstep(.76,.99,vU.y);
      vec4 c=vec4(mix(lite*vec3(.26,.32,.34),vec3(.014,.046,.052),tint),.035+.28*tint);
      float seal=max(border,dots);
      c=mix(c,vec4(.006,.008,.01,1.),seal);
      if(rain>.01 && seal<.99){ float clean=0.; if(cycles>0. || phase>0.){ for(int k=0;k<2;k++){ vec2 q=uv-vec2(k==0?.25:.91,.018);
          float an=atan(q.y,q.x), l=length(q);
          float swept=smoothstep(.08,.095,l)*(1.-smoothstep(.765,.78,l))*step(.025,an)*step(an,1.79);
          // Mỗi chu kỳ quét hai lần, nước đọng trở lại sau lưỡi gạt.
          float passTime=acos(clamp(1.-2.*(an-.025)/1.765,-1.,1.))/6.2831853;
          float last=phase>=1.-passTime ? 1.-passTime : phase>=passTime ? passTime : -passTime;
          if(cycles>0. || last>=0.) {
            float age=(phase-last)/.72+parked;
            clean=max(clean,swept*(.98-.98*smoothstep(0.,3.6,age*rain)));
          } } }
        vec3 a=drops(mat2(.94,-.34,.34,.94)*uv,33.,.12),b=drops(mat2(.97,.24,-.24,.97)*uv+3.7,17.,.08),d=drops(mat2(.86,.5,-.5,.86)*uv+9.1,58.,.22),r=runs(uv); vec2 n=a.xy*a.z+b.xy*b.z+d.xy*d.z*.35+r.xy*r.z; float m=clamp(a.z+b.z+d.z*.35+r.z,0.,1.)*rain*(1.-clean); float rim=clamp(length(n),0.,1.); float up=clamp(-n.y*.6+.45,0.,1.); vec3 col=lite*mix(.16,1.05,up*up); float al=m*mix(.22,.62,rim*rim); al+=m*(1.-smoothstep(.1,.45,length(n-vec2(-.35,.45))))*.5; c=mix(c,vec4(col,al),step(.004,al)); c.a+=rain*.045*(1.-clean); }
      gl_FragColor=c; #include <colorspace_fragment>
    }`.replace('; #include', ';\n#include') })); wsm.renderOrder = 20; I.add(wsm);
  // cần gạt nước
  // Cả lưỡi và vệt quét dùng chung toạ độ kính cong. Đặt từng đoạn theo
  // hai điểm tiếp xúc để cần gạt không xuyên vào khoang khi chạy.
  const axis = new THREE.Vector3(1, 0, 0), bladeDir = new THREE.Vector3();
  pc.wipers = [.25, .91].map((pivot) => {
    const segs = [];
    function segment(from, to, offset, radius, color) {
      const geo = new THREE.CylinderGeometry(radius, radius, 1, 8).rotateZ(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: .46 }));
      I.add(mesh);
      segs.push({ from, to, offset, mesh });
    }
    segment(0, .435, .013, .0065, '#23272b');
    for (let i = 0; i < 4; i++) segment(.09 + .17 * i, .26 + .17 * i, .011, .006, '#141619');
    segment(.375, .495, .017, .009, '#35383c');
    const hinge = new THREE.Mesh(new THREE.SphereGeometry(.015, 12, 8), segs[0].mesh.material);
    hinge.position.fromArray(glassPoint(pivot / 1.62, .021));
    I.add(hinge);
    let previous;
    return (s) => {
      if (s === previous) return;
      previous = s;
      const a = mix(.025, 1.79, s);
      const point = (r, offset) => {
        const p = glassPoint((pivot + r * Math.cos(a)) / 1.62, .018 + r * Math.sin(a));
        return new THREE.Vector3(p[0], p[1] + offset * .84, p[2] - offset * .54);
      };
      for (const { from, to, offset, mesh } of segs) {
        const x = point(from, offset), y = point(to, offset);
        mesh.position.lerpVectors(x, y, .5);
        mesh.scale.x = bladeDir.subVectors(y, x).length() + .002;
        mesh.quaternion.setFromUnitVectors(axis, bladeDir.normalize());
      }
    };
  });
  // 3 gương – ảnh phản chiếu thật
  pc.mirrors = [[-0.93, 1.03, -0.73, 0.25, 0.16, 0.36, 26, 256, 172], [0.06, 1.33, -0.46, 0.27, 0.075, 0.13, 13, 384, 106], [0.93, 1.03, -0.73, 0.25, 0.16, -0.52, 26, 256, 172]].map(([x, y, z, W, H, ry, fov, tw, th], i) => { const [rt, mat] = mirrorTarget(tw, th, true); const mesh = new THREE.Mesh(mirrorGeo(W, H, i === 1 ? 0.03 : 0.045), mat); mesh.position.set(x, y, z); mesh.rotation.y = ry; const back = new THREE.Mesh(mirrorGeo(W + 0.018, H + 0.018, i === 1 ? 0.036 : 0.052, 0.02), new THREE.MeshStandardMaterial({ color: '#141517', roughness: 0.35 })); back.position.z = -0.024; mesh.add(back); if (i !== 1) { const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), pc.hood.material); cap.rotation.x = -Math.PI / 2; cap.scale.set(W * 0.56, 0.085, H * 0.6); cap.position.z = -0.022; mesh.add(cap); } I.add(mesh); const cam = new THREE.PerspectiveCamera(fov * (i === 1 ? 0.95 : 1), tw / th, 0.3, 400); return { mesh, rt, cam, i, pos: new THREE.Vector3(i === 1 ? 0 : x * 1.02, i === 1 ? 1.32 : 1.0, i === 1 ? 1.5 : -0.55), yaw: Math.PI + [-0.14, 0, 0.14][i], pitch: i === 1 ? -0.05 : -0.075 }; });
}
/** chuyển động trong khoang: cần số, phanh tay, cần xi nhan, gạt mưa */
export function animCockpit(pc, car, dt, env) {
  const k = Math.min(1, dt * 12), tg = car.auto ? { P: 0.3, R: 0.12, N: -0.02, D: -0.16, L: -0.26 }[car.sel] : car.gear === 0 ? 0 : car.gear % 2 ? 0.2 : -0.2; pc.lever.rotation.x += (-(tg || 0) - pc.lever.rotation.x) * k; pc.hbrake.rotation.x += ((car.handbrake ? 0.42 : 0) - pc.hbrake.rotation.x) * k; pc.stalks[0].rotation.z += (car.signal * -0.0 + (car.signal < 0 ? 0.2 : car.signal > 0 ? -0.2 : 0) - pc.stalks[0].rotation.z) * k; pc.stalks[1].rotation.z += ((car.wiper ? 0.16 : 0) - pc.stalks[1].rotation.z) * k;
  const u = pc.wu;
  if (pc.driver !== car) {
    pc.driver = car;
    u.phase.value = u.cycles.value = u.parked.value = 0;
  }
  if (car.wiper || u.phase.value > 0) {
    const next = u.phase.value + dt * .72;
    if (next >= 1) u.cycles.value = 1;
    u.phase.value = !car.wiper && next >= 1 ? 0 : next % 1;
    u.parked.value = 0;
  } else if (u.cycles.value) {
    u.parked.value += dt;
    if (u.parked.value > 4) u.cycles.value = 0;
  }
  const sweep = .5 - .5 * Math.cos(u.phase.value * Math.PI * 2);
  pc.wipers.forEach((move) => move(sweep));
  u.t.value += dt * (1 + Math.abs(car.v) * 0.03); u.rain.value = Math.min(1.6, env.now?.n.rain || 0); u.lite.value.copy(env.scene.fog.color).multiplyScalar(1.25);
}
/** cụm đồng hồ số */
export function drawCluster(pc, car, blink, limit) {
  const key = [Math.round(car.rpm / 40), Math.round(car.kmh * 2), car.auto ? car.sel : car.gear, blink && (car.hazard ? 2 : car.signal), car.fade && car.brakeT > 270, car.handbrake, car.belt, car.running, car.lights, car.wiper].join(); if (key === pc.gk) return; pc.gk = key; // chỉ vẽ lại khi số liệu đổi
  const g = pc.gc.getContext('2d'), W = 768, H = 282; g.setTransform(pc.gc.width / W, 0, 0, pc.gc.height / H, 0, 0); const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0a0f14'); bg.addColorStop(1, '#030406'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; const F = '"Be Vietnam Pro",sans-serif';
  const dial = (x, v, max, step, unit, red, val) => { const y = 148, R = 118, a0 = 2.36, sw = 4.71, a = a0 + sw * Math.min(1, v / max); g.lineWidth = 12; g.strokeStyle = '#18212a'; g.beginPath(); g.arc(x, y, R - 6, a0, a0 + sw); g.stroke(); if (red < max) { g.strokeStyle = '#7d2019'; g.beginPath(); g.arc(x, y, R - 6, a0 + sw * red / max, a0 + sw); g.stroke(); } const gr = g.createLinearGradient(x - R, y + R, x + R, y - R); gr.addColorStop(0, '#1f7fbf'); gr.addColorStop(1, v > red ? '#ff5a3c' : '#7fe0ff'); g.strokeStyle = gr; g.beginPath(); g.arc(x, y, R - 6, a0, a + 0.001); g.stroke(); for (let i = 0; i <= max / step; i++) { const t = a0 + (sw * i * step) / max, c = Math.cos(t), s = Math.sin(t); g.strokeStyle = '#cfd9e2'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + c * (R - 16), y + s * (R - 16)); g.lineTo(x + c * (R - 28), y + s * (R - 28)); g.stroke(); if (max < 20 || i % 2 === 0) { g.fillStyle = '#aebac5'; g.font = `600 18px ${F}`; g.fillText(i * step, x + c * (R - 44), y + s * (R - 44)); } } g.strokeStyle = '#ff5438'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); g.lineTo(x + Math.cos(a) * (R - 8), y + Math.sin(a) * (R - 8)); g.stroke(); g.lineCap = 'butt'; g.fillStyle = '#fff'; g.font = `700 ${val.length > 2 ? 46 : 52}px ${F}`; g.fillText(val, x, y - 2); g.fillStyle = '#8795a1'; g.font = `600 16px ${F}`; g.fillText(unit, x, y + 34); };
  dial(136, car.rpm / 1000, 7, 1, '×1000 v/ph', 6, (car.rpm / 1000).toFixed(1)); dial(632, car.kmh, 200, 20, 'km/h', 999, String(Math.round(car.kmh)));
  g.fillStyle = '#fff'; g.font = `800 84px ${F}`; g.fillText(car.auto ? car.sel : car.gear === -1 ? 'R' : car.gear || 'N', 384, 128); if (car.auto) { g.font = `600 22px ${F}`; ['P', 'R', 'N', 'D', 'L'].forEach((q, i) => { g.fillStyle = q === car.sel ? '#7fe0ff' : '#50606d'; g.fillText(q, 308 + i * 38, 196); }); }
  const ar = (x, s, on) => { g.fillStyle = on ? '#2df06a' : '#14201a'; g.beginPath(); g.moveTo(x + s * 24, 38); g.lineTo(x, 18); g.lineTo(x, 30); g.lineTo(x - s * 18, 30); g.lineTo(x - s * 18, 46); g.lineTo(x, 46); g.lineTo(x, 58); g.fill(); }; ar(296, -1, blink && (car.signal < 0 || car.hazard)); ar(472, 1, blink && (car.signal > 0 || car.hazard));
  const L = [['PHANH NÓNG', car.fade && car.brakeT > 270, '#ff4b40'], ['PHANH TAY', car.handbrake, '#ff4b40'], ['DÂY AN TOÀN', !car.belt, '#ff4b40'], ['MÁY TẮT', !car.running, '#ffb13b'], ['ĐÈN', car.lights, '#42d17a'], ['GẠT MƯA', car.wiper, '#5bb8ff']].filter((q) => q[1]).slice(0, 3); g.font = `700 17px ${F}`; L.forEach((q, i) => { g.fillStyle = q[2]; g.fillText(q[0], 384, 224 + i * 21); }); void limit; pc.gt.needsUpdate = true;
}
/** màn hình giữa: bản đồ dẫn đường */
export function drawNav(pc, mapCanvas, title, info, night) {
  const g = pc.nc.getContext('2d'), W = 640, H = 373; g.setTransform(pc.nc.width / W, 0, 0, pc.nc.height / H, 0, 0); const F = '"Be Vietnam Pro",sans-serif'; g.fillStyle = night ? '#0c1218' : '#141c22'; g.fillRect(0, 0, W, H); const s = Math.max(W - 170, H) * 1.02; g.save(); g.beginPath(); g.rect(170, 0, W - 170, H); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(mapCanvas, 170 + (W - 170 - s) / 2, (H - s) / 2 - 10, s, s); g.restore(); const e = g.createLinearGradient(170, 0, 230, 0); e.addColorStop(0, night ? '#0c1218' : '#141c22'); e.addColorStop(1, 'rgba(12,18,24,0)'); g.fillStyle = e; g.fillRect(170, 0, 60, H);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#8fa1ae'; g.font = `600 19px ${F}`; const d = new Date(); g.fillText(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, 20, 26); g.fillStyle = '#fff'; g.font = `700 24px ${F}`; let y = 72; const words = (title || '').split(' '); let line = ''; for (const w of words) { if (g.measureText(line + w).width > 158 && line) { g.fillText(line.trim(), 20, y); y += 30; line = ''; } line += w + ' '; } g.fillText(line.trim(), 20, y);
  g.fillStyle = '#8fa1ae'; g.font = `600 17px ${F}`; g.fillText('Giới hạn', 20, 306); g.fillStyle = '#fff'; g.font = `800 30px ${F}`; g.fillText(info.limit && info.limit < 900 ? info.limit + ' km/h' : '–', 20, 338); pc.nt.needsUpdate = true;
}
