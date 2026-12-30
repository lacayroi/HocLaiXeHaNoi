import * as THREE from 'three';
import { GB } from './gb.js';
import { rng, fwdX, fwdZ, rightX, rightZ } from '../core/util.js';
import { materials } from './materials.js';
import { textTex } from './textures.js'; import { TREES } from './assets.js';
/** Cây: thân (gộp) + tán lá InstancedMesh. kind: 0 xà cừ/sấu, 1 bàng/keo, 2 phượng, 3 liễu/bụi, 'palm' */
export class Trees {
  constructor() { this.l = {}; }
  add(kind, x, y, z, s = 1, r = Math.random() * 6.28) { if (kind === 2 && Math.abs(Math.round(x * 3.1 + z * 1.7)) % 5 > 1) kind = 0; (this.l[kind] ||= []).push([x, y, z, s, r]); }
  /** loài cây dựng từ cây quét 3D thật: thân cành rút gọn + cụm lá đặt đúng chỗ */
  static real(n, tint = '#6e6256', lo = false) {
    const c = (Trees.cache ||= {}), id = n + (lo ? '-' : ''); if (c[id]) return c[id]; const T0 = TREES[n], lim = 3.7 + T0.r, T = { ...T0, c: T0.c.map((q) => (q[1] < lim ? [q[0], lim + (q[1] - lim) * 0.08, ...q.slice(2)] : q)) } /* tỉa cụm lá rủ thấp: không chọc vào xe đang chạy */, r = rng(n.length * 7 + 3), g = new GB(); let cy = 0, H = 0, R = 0; for (const q of T.c) { cy += q[1]; H = Math.max(H, q[1]); R = Math.max(R, Math.hypot(q[0], q[2])); } cy /= T.c.length; const ry = H - cy + 0.6; const S = T.r * (lo ? 1.16 : 1.02);
    for (const [k, q] of T.c.entries()) for (let e = 0; e < (q[4] > 0.35 ? 2 : 1); e++) { const out = Math.atan2(q[0], q[2]) + r.range(-0.6, 0.6) + e * 1.45, tl = r.range(-0.35, 0.15), s = S * r.range(0.88, 1.12), u = [Math.cos(out) * s, 0, -Math.sin(out) * s], v = [Math.sin(out) * Math.sin(tl) * s, Math.cos(tl) * s, Math.cos(out) * Math.sin(tl) * s], [x, y, z] = q, fl = r.chance(0.5) ? 1 : 0, cell = (k + e) % 4, skip = lo && e, a = (cell % 2) / 2 + 0.004, b = cell < 2 ? 0.504 : 0.004, w = 0.492;
      const nl = Math.hypot(x / R, (y - cy) / ry + 0.3, z / R) || 1, nn = [x / R / nl, ((y - cy) / ry + 0.3) / nl, z / R / nl], ins = Math.min(1, Math.hypot(x / R, (y - cy) / ry, z / R)), sh = 0.5 + 0.28 * ins + 0.24 * ((y - cy) / ry * 0.5 + 0.5); if (!skip) g.quad([x - u[0] - v[0], y - v[1], z - u[2] - v[2]], [x + u[0] - v[0], y - v[1], z + u[2] - v[2]], [x + u[0] + v[0], y + v[1], z + u[2] + v[2]], [x - u[0] + v[0], y + v[1], z - u[2] + v[2]], [sh, sh, sh], fl ? [a + w, b, a, b + w] : [a, b, a + w, b + w], nn); }
    // thân → 5–6 cành cái → nhánh tới từng cụm lá
    const w = new GB(), tip = Math.min(...T.c.map((q) => q[1])), fork = Math.max(1.9, tip * 0.85), r0 = 0.3, wob = (y) => [Math.sin(y * 0.9 + 1) * 0.09 - 0.07, Math.cos(y * 0.8) * 0.07 - 0.07]; const P = (y) => { const [a, b] = wob(y); return [a, y, b]; }; const base = new THREE.Color(tint), shade = (k) => [base.r * k, base.g * k, base.b * k];
    if (lo) { w.cyl([0, -0.25, 0], P(0.5), r0 * 1.7, r0 * 1.1, shade(0.72), 6, false); w.cyl(P(0.5), P(fork + 0.05), r0 * 1.1, r0 * 0.8, shade(0.88), 6, false); } else w.cyl([0, -0.25, 0], P(0.35), r0 * 1.75, r0 * 1.12, shade(0.7), 11, false); for (let k = 0; k < 4 && !lo; k++) w.cyl(P(0.35 + (fork - 0.35) * k / 4 - 0.05), P(0.35 + (fork - 0.35) * (k + 1) / 4 + 0.05), r0 * (1.12 - k * 0.07), r0 * (1.05 - k * 0.07), shade(0.8 + k * 0.05), 11, false);
    const M = 6, limb = Array.from({ length: M }, () => []); for (const q of T.c) limb[Math.floor(((Math.atan2(q[2], q[0]) + Math.PI) / 6.2832) * M) % M].push(q); const top = P(fork);
    for (const L of limb) { if (!L.length) continue; const m = [0, 0, 0]; for (const q of L) for (let a = 0; a < 3; a++) m[a] += q[a] / L.length; const e = [m[0] * 0.8, fork + (m[1] - fork) * 0.72, m[2] * 0.8], mid = [top[0] + (e[0] - top[0]) * 0.42, top[1] + (e[1] - top[1]) * 0.58, top[2] + (e[2] - top[2]) * 0.42]; w.cyl([top[0], top[1] - 0.12, top[2]], mid, r0 * 0.6, r0 * 0.42, shade(0.95), lo ? 4 : 7, false); w.cyl(mid, e, r0 * 0.42, r0 * 0.24, shade(1), lo ? 3 : 6, false); if (!lo) for (const q of L) { if (q[4] < .42 && Math.hypot(q[0], q[2]) < R * .6) continue; const from = q[1] > m[1] || Math.hypot(q[0], q[2]) > Math.hypot(e[0], e[2]) ? e : mid, k = [(from[0] + q[0]) / 2, (from[1] + q[1]) / 2 + 0.15, (from[2] + q[2]) / 2]; w.cyl(from, q, r0 * 0.17, r0 * 0.05, shade(1), 4, false); void k; } }
    const l = g.geo(), t = w.geo(); { const u = t.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, t.attributes.position.getY(i) * 0.6); } t.userData.keep = l.userData.keep = true; return (c[id] = [l, t]);
  }
  static willow(branches) { const g = new GB(), r = rng(79); for (let i = 0; i < 46; i++) { const a = i * 2.39996, q = Math.sqrt(r()), R = 2.7 * q, x = Math.cos(a) * R, z = Math.sin(a) * R, top = 7.3 - R * R * 0.16, len = r.range(2.2, 3.4), yaw = a + r.range(-0.5, 0.5), s = r.range(0.75, 1.1), ux = Math.cos(yaw) * s, uz = -Math.sin(yaw) * s, cell = i % 4, cu = (cell % 2) / 2 + 0.01, cv = cell < 2 ? 0.51 : 0.01, nl = Math.hypot(x, 2.4, z), sh = 0.68 + 0.3 * q;
      const angle = Math.round(a / (2 * Math.PI) * 5) * (2 * Math.PI / 5);
      branches.cyl([Math.cos(angle) * 1.36, 6.1, Math.sin(angle) * 1.36], [x, top - .4, z], .039, .012, '#605849', 4, false);
      g.quad([x * 1.12 - ux, top - len, z * 1.12 - uz], [x * 1.12 + ux, top - len, z * 1.12 + uz], [x + ux, top, z + uz], [x - ux, top, z - uz], [sh, sh, sh * 0.9], [cu, cv, cu + 0.48, cv + 0.48], [x / nl, 2.4 / nl, z / nl]); } return g.geo(); }
  static shrub() { const g = new GB(); for (let k = 0; k < 4; k++) { const a = k * 0.8 + 0.2, s = 0.95, u = [Math.cos(a) * s, Math.sin(a) * s], o = k * 0.12 - 0.18, x = Math.cos(a + 1.57) * o, z = Math.sin(a + 1.57) * o, cu = (k % 2) / 2, cv = k < 2 ? 0.5 : 0; g.quad([x - u[0], -0.08, z - u[1]], [x + u[0], -0.08, z + u[1]], [x + u[0], 1.45, z + u[1]], [x - u[0], 1.45, z - u[1]], '#fff', [cu, cv, cu + 0.5, cv + 0.5], [0, 1, 0]); } return g.geo(); }
  static palm() { const g = new GB(); for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283, up = i % 2 ? 0.5 : 0.05, c = Math.cos(a), s = Math.sin(a), w = 0.45; const p = (d, y, o) => [c * d - s * o, 7 + y, s * d + c * o]; const n = [c * 0.4, 0.9, s * 0.4]; g.quad(p(0.1, 0, -w), p(0.1, 0, w), p(1.5, up, w), p(1.5, up, -w), '#fff', [0, 0, 1, 0.5], n); g.quad(p(1.5, up, -w), p(1.5, up, w), p(2.7, up - 1.0, w), p(2.7, up - 1.0, -w), '#ddd', [0, 0.5, 1, 1], n); } return g.geo(); }
  build(group, colliders) {
    const M = materials(), d = new THREE.Object3D(), r = rng(9), pools = {}; for (const [k, arr] of Object.entries(this.l)) {
      const palm = k === 'palm', bush = k === 'bush', kind = palm || bush ? k : +k; const tr = new GB(); if (palm) tr.cyl([0, 0, 0], [0.15, 7, 0], 0.17, 0.11, '#9c8b74', 10, false); else if (kind === 3) { const b = '#6c6054'; tr.cyl([0, 0, 0], [0.12, 4.4, 0], 0.27, 0.17, b, 9, false); tr.cyl([0, -0.1, 0], [0, 0.5, 0], 0.4, 0.27, b, 9, false); for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; tr.cyl([0.1, 4.1, 0], [Math.cos(a) * 1.7, 6.6, Math.sin(a) * 1.7], 0.13, 0.04, b, 6, false); } }
      const willow = kind === 3 ? Trees.willow(tr) : null;
      const tg = tr.empty ? null : tr.geo(), sp = (n, m = n) => { const [l, t] = Trees.real(n), [l2, t2] = Trees.real(n, undefined, true); return [n + m, M.leaf[m], l, l2, t, t2]; };
      const variants = palm ? [['palm', M.palm, Trees.palm(), null, tg]] : bush ? [['bush', M.bush, Trees.shrub()]] : kind === 3 ? [['willow', M.leaf.small, willow, null, tg]] : kind === 2 ? [sp('jac', 'red')] : kind === 1 ? [sp('small'), sp('small'), sp('jac')] : [sp('jac'), sp('small'), sp('jac')];
      arr.forEach((t, i) => { const V = variants[i % variants.length], P = (pools[V[0]] ||= { V, bush, m: [], c: [], s: [] }); d.position.set(t[0], t[1], t[2]); d.rotation.y = t[4]; d.scale.set(t[3], t[3] * r.range(0.9, 1.12), t[3]); d.updateMatrix(); P.m.push(...d.matrix.elements); const q = r.range(0.72, 1.08); P.c.push(q * r.range(0.92, 1.1), q, q * 0.92); P.s.push(t[0], t[1] + (bush ? 0.6 : 4.5) * t[3], t[2], (bush ? 1.2 : 6.2) * t[3]); });
      if (!bush) for (const t of arr) colliders?.add({ x: t[0], z: t[2], r: 0.3 * t[3], y: t[1], kind: 'cây' });
    }
    /* mỗi loài vài cụm vẽ cho cả bản đồ (gần/xa × lá/thân); select() chọn cây lọt tầm nhìn theo từng khung */
    const G = new THREE.Group(); G.name = 'cay'; group.add(G); this.pools = Object.values(pools).map(({ V: [, mat, l, l2, t, t2], bush, m, c, s }) => {
      const n = s.length / 4, mk = (g, mt, leaf) => { if (!g) return null; const o = new THREE.InstancedMesh(g, mt, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (leaf) { o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); o.instanceColor.setUsage(THREE.DynamicDrawUsage); } o.castShadow = !bush; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; o.visible = false; G.add(o); return o; };
      return { n, bush, o: Uint32Array.from({ length: n }, (_, i) => i), d: new Float64Array(n), m: new Float32Array(m), c: new Float32Array(c), s: new Float32Array(s), L: [mk(l, mat, 1), mk(l2, mat, 1)], W: [mk(t, M.bark), mk(t2, M.bark)] };
    }); this.l = {};
  }
  /** chọn cây cho một máy quay. near: trong tầm này vẽ đủ chi tiết; far: xa hơn thì bỏ; around: quanh máy quay luôn giữ để đổ bóng */
  select(cam, { near = 38, far = 520, around = 0, thin = false } = {}) {
    if (!this.pools) return; cam.updateMatrixWorld(); FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const E = cam.matrixWorld.elements, X = E[12], Z = E[14], pl = FR.planes, a2 = around * around, n2 = near * near, put = (o, P, i) => { const k = o.count++; for (let q = 0, a = k * 16, b = i * 16, A = o.instanceMatrix.array; q < 16; q++) A[a + q] = P.m[b + q]; if (o.instanceColor) for (let q = 0, A = o.instanceColor.array; q < 3; q++) A[k * 3 + q] = P.c[i * 3 + q]; };
    if (around && (this.sk = (this.sk || 0) + 1) % 20 === 1) for (const P of this.pools) { const D = P.d, S = P.s; for (let i = 0; i < P.n; i++) D[i] = (S[i * 4] - X) ** 2 + (S[i * 4 + 2] - Z) ** 2; P.o.sort((a, b) => D[a] - D[b]); } /* gần vẽ trước: lá phía sau bị che thì khỏi tô */
    for (const P of this.pools) {
      const all = [...P.L, ...P.W].filter(Boolean), S = P.s, f2 = (P.bush ? far * 0.4 : far) ** 2, w2 = Math.min(far, 330) ** 2; for (const o of all) o.count = 0;
      for (let e = 0; e < P.n; e++) { const i = P.o[e], x = S[i * 4], y = S[i * 4 + 1], z = S[i * 4 + 2], R = S[i * 4 + 3], d2 = (x - X) ** 2 + (z - Z) ** 2; if (d2 > f2 || (thin && d2 > 8100 && i % 5 > 2)) continue; /* mức Mượt: ngoài 90 m chỉ giữ 3/5 số cây */ if (d2 > a2) { let out = false; for (let k = 0; k < 4 && !out; k++) { const q = pl[k]; out = q.normal.x * x + q.normal.y * y + q.normal.z * z + q.constant < -R; } if (out) continue; } const L = d2 > n2 ? 1 : 0; put(P.L[L] || P.L[0], P, i); if (P.W[0] && d2 < w2) put(P.W[L] || P.W[0], P, i); }
      for (const o of all) { o.visible = o.count > 0; if (o.visible) for (const A of [o.instanceMatrix, o.instanceColor]) if (A) { A.clearUpdateRanges(); A.addUpdateRange(0, o.count * A.itemSize); A.needsUpdate = true; } }
    }
  }
}
const FR = new THREE.Frustum(), PM = new THREE.Matrix4();
export class Tufts { constructor() { this.a = [[], []]; } add(k, x, y, z, s) { this.a[k].push([x, y, z, s]); } build(group) { const g = new GB(); for (const [q, r] of [0.3, 1.9, 1.1].entries()) { const c = Math.cos(r) * 0.62, s = Math.sin(r) * 0.62, u = (q % 2) / 2, v = q < 2 ? 0.5 : 0; g.quad([-c, -0.03, -s], [c, -0.03, s], [c, 0.66, s], [-c, 0.66, -s], '#fff', [u, v + 0.08, u + 0.5, v + 0.34], [0, 1, 0]); } const geo = g.geo(), M = materials(), d = new THREE.Object3D(), r = rng(3); this.a.forEach((arr, k) => { const cells = new Map(); for (const t of arr) { const key = Math.floor(t[0] / 120) + '|' + Math.floor(t[2] / 120); (cells.get(key) || cells.set(key, []).get(key)).push(t); } for (const list of cells.values()) { const im = new THREE.InstancedMesh(geo, M.tuft, list.length); list.forEach((t, i) => { d.position.set(t[0], t[1], t[2]); d.rotation.y = r() * 6; d.scale.setScalar(t[3]); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.receiveShadow = true; im.computeBoundingSphere(); im.userData.lod = 110; group.add(im); } }); } }
/** Biển báo: đặt ở (x,z), mặt quay về phía xe đi theo hướng h */
export function sign(b, id, x, y, z, h, { s = 0.75, post = 2.3, pole = true } = {}) { const M = materials(), uv = M.signUV[id]; if (!uv) throw new Error('biển ' + id); const rx = rightX(h) * s / 2, rz = rightZ(h) * s / 2, ox = -fwdX(h) * 0.05, oz = -fwdZ(h) * 0.05; b.get('signs', x, z).quad([x - rx + ox, y + post, z - rz + oz], [x + rx + ox, y + post, z + rz + oz], [x + rx + ox, y + post + s, z + rz + oz], [x - rx + ox, y + post + s, z - rz + oz], '#fff', uv); if (pole) { const g = b.get('metal', x, z); for (let i = 0; i < 6; i++) g.cyl([x, y + (i * (post + s)) / 6, z], [x, y + ((i + 1) * (post + s)) / 6, z], 0.035, 0.035, i % 2 ? '#f3f3f3' : '#c9222a', 7, false); } }
export function board(group, lines, x, y, z, h, w, hh, opt = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshStandardMaterial({ map: textTex(lines, { w: w < 1 ? 512 : 1024, h: Math.round(((w < 1 ? 512 : 1024) * hh) / w), ...opt }), roughness: 0.5 })); m.material.emissiveMap = m.material.map; m.material.emissive.set(0xffffff); m.material.emissiveIntensity = 0.12; m.material.userData.own = true; m.position.set(x, y, z); m.rotation.y = h; if (w < 3) { m.userData.lod = 50 + w * 40; m.userData.at = [x, z]; } group.add(m); return m; }
export function lampPost(b, x, y, z, h, H = 8.5, arm = 2.2) { const g = b.get('metal', x, z), fx = fwdX(h), fz = fwdZ(h); g.cyl([x, y, z], [x, y + H, z], 0.1, 0.06, '#6f7a7c', 7, false); g.cyl([x, y + H, z], [x + fx * arm, y + H + 0.45, z + fz * arm], 0.05, 0.04, '#6f7a7c', 6, false); g.box(x + fx * (arm + 0.2), y + H + 0.38, z + fz * (arm + 0.2), 0.24, 0.1, 0.6, '#8a9496', { ry: h, bottom: true }); return [x + fx * (arm + 0.2), y + H + 0.36, z + fz * (arm + 0.2)]; }
/** quầng sáng đèn đường ban đêm: đĩa cộng sáng trên mặt đường + chụp đèn */
export function lampGlow(group, pts) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,190,115,.6)'); r.addColorStop(0.45, 'rgba(255,170,90,.28)'); r.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const mk = (geo, op) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: op, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), Math.max(1, pts.length)); m.count = pts.length; m.frustumCulled = false; return m; }; const a = mk(new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2), 1), b = mk(new THREE.SphereGeometry(0.5, 8, 6), 1), d = new THREE.Object3D(); a.material.userData.own = b.material.userData.own = true; b.material.map = null; b.material.color.set('#ffd79a'); pts.forEach((p, i) => { d.position.set(p[0], (p[3] ?? 0) + 0.19, p[2]); d.scale.setScalar(1); d.updateMatrix(); a.setMatrixAt(i, d.matrix); d.position.set(p[0], p[1], p[2]); d.scale.set(0.45, 0.15, 0.6); d.updateMatrix(); b.setMatrixAt(i, d.matrix); }); // Vệt tán xạ hướng theo camera, bị che bởi tán cây và nhà.
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `
      varying vec2 radial;
      varying float strength;
      void main() {
        vec4 center = modelViewMatrix * instanceMatrix[3];
        strength = 1. - smoothstep(65., 220., -center.z);
        radial = uv * 2. - 1.;
        center.xy += radial * 1.95;
        center.z += .18;
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: `
      varying vec2 radial;
      varying float strength;
      void main() {
        float r2 = dot(radial, radial);
        float glow = .34 * exp(-r2 * 44.) + .14 * exp(-r2 * 4.8);
        gl_FragColor = vec4(1., .78, .46, strength * glow);
        #include <colorspace_fragment>
      }`,
  }), Math.max(1, pts.length));
  halo.count = pts.length;
  halo.material.userData.own = true;
  halo.frustumCulled = false;
  halo.instanceMatrix.copy(b.instanceMatrix);
  const G = new THREE.Group(); G.add(a, b, halo); group.add(G); return G;
}
/** cột điện + búi dây đặc trưng Hà Nội */
export function wirePole(b, x, y, z, h) { const g = b.get('wall', x, z); g.cyl([x, y, z], [x, y + 8.6, z], 0.17, 0.12, '#b9b4aa', 7, false); const s = b.get('solid', x, z); for (const [q, w] of [[7.9, 1.5], [6.9, 1.1]]) s.box(x, y + q, z, w, 0.08, 0.08, '#4a4a48', { ry: h, bottom: true }); s.box(x + rightX(h) * 0.25, y + 4.9, z + rightZ(h) * 0.25, 0.42, 0.6, 0.3, '#8c9294', { ry: h, bottom: true }); const coil = b.get('solid@', x, z); for (let k = 0; k < 4; k++) { const t = h + k * 0.5 - 0.7, q = 0.17 + k * 0.012, cx = x + rightX(t) * q, cz = z + rightZ(t) * q, cy = y + 5.7 + k * 0.1; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, b = ((i + 1) / 10) * 6.283, R = 0.2 + (k % 3) * 0.035, P = (v) => [cx + fwdX(t) * Math.cos(v) * R, cy + Math.sin(v) * R, cz + fwdZ(t) * Math.cos(v) * R]; coil.cyl(P(a), P(b), 0.022, 0.022, '#1d1d1e', 4, false); } } }
export function wires(b, p, q, n = 9, seed = 1) { const r = rng(seed); const g = b.get('solid~', p[0], p[2]); for (let i = 0; i < n; i++) { const o = r.range(-0.6, 0.6), y0 = r.range(5.5, 7.95), sag = r.range(0.35, 1.1); let a = null; for (let k = 0; k <= 5; k++) { const t = k / 5, x = p[0] + (q[0] - p[0]) * t + o * 0.5, z = p[2] + (q[2] - p[2]) * t + o * 0.5, y = p[1] + (q[1] - p[1]) * t + y0 - sag * 4 * t * (1 - t); const c = [x, y, z], w = 0.02; if (a) { const A = [a[0] + w, a[1] + w, a[2] + w], B = [x + w, y + w, z + w], n = [0, 1, 0]; g.quad(a, c, B, A, '#161617', undefined, n); g.quad(A, B, c, a, '#161617', undefined, n); } a = c; } } }
export function cone(b, x, y, z) { const g = b.get('solid', x, z); g.box(x, y, z, 0.36, 0.04, 0.36, '#d8501c'); g.cyl([x, y + 0.04, z], [x, y + 0.3, z], 0.13, 0.09, '#ee5a1f', 10, false); g.cyl([x, y + 0.3, z], [x, y + 0.45, z], 0.09, 0.06, '#f5f5f0', 10, false); g.cyl([x, y + 0.45, z], [x, y + 0.68, z], 0.06, 0.02, '#ee5a1f', 10); }
// Dầm tôn lượn sóng hai mặt, cọc thép và mắt phản quang. Dùng cùng một
// tiết diện tại điểm nối để dầm không hở khi đường cua hoặc lên dốc.
export function guardrail(b, pts) {
  const profile = [[.45, 0], [.515, .042], [.56, .042], [.605, 0], [.65, .042], [.695, .042], [.76, 0]];
  const sections = pts.map(([x, y, z], i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(i + 1, pts.length - 1)];
    const h = Math.atan2(a[0] - c[0], a[2] - c[2]);
    const nx = Math.cos(h), nz = -Math.sin(h);
    if (i % 2 === 0) {
      const g = b.get('metal', x, z);
      g.box(x, y - .3, z, .09, 1.07, .115, '#879197', { ry: h });
      if (i % 4 === 0) {
        g.box(x, y + .75, z, .105, .095, .07, '#303639', { ry: h });
        for (const side of [-1, 1]) {
          b.get('glow', x, z).box(x - side * nz * .038, y + .765, z + side * nx * .038, .075, .063, .009, '#ffb83e', { ry: h });
        }
      }
    }
    return profile.map(([height, d]) => [x + nx * d, y + height, z + nz * d]);
  });
  for (let i = 1; i < pts.length; ++i) {
    const a = sections[i - 1], c = sections[i], g = b.get('metal', a[0][0], a[0][2]);
    for (let j = 1; j < profile.length; ++j) {
      const tint = j === 3 || j === 4 ? '#929da2' : '#c5ccd0';
      g.quad(a[j - 1], c[j - 1], c[j], a[j], tint);
      g.quad(c[j - 1], a[j - 1], a[j], c[j], tint);
    }
  }
}
