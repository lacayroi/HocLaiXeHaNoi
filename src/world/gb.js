import * as THREE from 'three';
const _c = new THREE.Color();
const cc = new Map(); export const col = (c) => { if (Array.isArray(c)) return c; let r = cc.get(c); if (!r) { _c.set(c); cc.set(c, r = [_c.r, _c.g, _c.b]); } return r; };
/** Bộ gom hình khối: mọi thứ cùng vật liệu được gộp thành một mesh để giảm draw call */
export class GB {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.m = null; }
  get empty() { return !this.p.length; }
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.m = { x, y, z, c: Math.cos(ry), s: Math.sin(ry), k: s }; return this; }
  v(x, y, z, nx, ny, nz, u, v, c) { const m = this.m; if (m) { x *= m.k; y *= m.k; z *= m.k; this.p.push(m.x + x * m.c + z * m.s, m.y + y, m.z - x * m.s + z * m.c); this.n.push(nx * m.c + nz * m.s, ny, -nx * m.s + nz * m.c); } else { this.p.push(x, y, z); this.n.push(nx, ny, nz); } this.u.push(u, v); this.c.push(c[0], c[1], c[2]); return this.p.length / 3 - 1; }
  /** tứ giác a,b,c,d ngược chiều kim đồng hồ nhìn từ mặt trước */
  quad(a, b, c, d, color = '#fff', uv = [0, 0, 1, 1], nrm) {
    color = col(color); let x, y, z; if (nrm) { x = nrm[0]; y = nrm[1]; z = nrm[2]; } else { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; x = uy * vz - uz * vy; y = uz * vx - ux * vz; z = ux * vy - uy * vx; const l = Math.sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l; }
    const i = this.v(a[0], a[1], a[2], x, y, z, uv[0], uv[1], color); this.v(b[0], b[1], b[2], x, y, z, uv[2], uv[1], color); this.v(c[0], c[1], c[2], x, y, z, uv[2], uv[3], color); this.v(d[0], d[1], d[2], x, y, z, uv[0], uv[3], color); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  tri(a, b, c, color = '#fff') { return this.quad(a, b, c, c, color); }
  /** hộp có đáy tại y */
  box(x, y, z, w, h, d, color = '#fff', { bottom = false, top = true, ry = 0, taper = 1 } = {}) {
    const a = w / 2, b = d / 2, cs = Math.cos(ry), sn = Math.sin(ry); const P = (px, py, pz) => { const t = py ? taper : 1; px *= t; pz *= t; return [x + px * cs + pz * sn, y + py, z - px * sn + pz * cs]; };
    const A = P(-a, 0, b), B = P(a, 0, b), C = P(a, 0, -b), D = P(-a, 0, -b), E = P(-a, h, b), F = P(a, h, b), G = P(a, h, -b), H = P(-a, h, -b);
    this.quad(A, B, F, E, color, [0, 0, w, h]); this.quad(B, C, G, F, color, [0, 0, d, h]); this.quad(C, D, H, G, color, [0, 0, w, h]); this.quad(D, A, E, H, color, [0, 0, d, h]);
    if (top) this.quad(E, F, G, H, color, [0, 0, w, d]); if (bottom) this.quad(D, C, B, A, color, [0, 0, w, d]); return this;
  }
  /** trụ nối 2 điểm bất kỳ */
  cyl(a, b, r0, r1, color = '#fff', seg = 8, caps = true) {
    color = col(color); const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(); d.normalize(); const u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), w = d.clone().cross(u); const base = this.p.length / 3;
    for (let k = 0; k <= seg; k++) { const t = (k / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), nx = u.x * c + w.x * s, ny = u.y * c + w.y * s, nz = u.z * c + w.z * s; this.v(a[0] + nx * r0, a[1] + ny * r0, a[2] + nz * r0, nx, ny, nz, k / seg * 2, 0, color); this.v(b[0] + nx * r1, b[1] + ny * r1, b[2] + nz * r1, nx, ny, nz, k / seg * 2, len / 2, color); }
    for (let k = 0; k < seg; k++) { const i = base + k * 2; this.i.push(i, i + 2, i + 3, i, i + 3, i + 1); }
    if (caps) for (const [q, r, sg, o] of [[a, r0, -1, 0], [b, r1, 1, 1]]) { if (r < 0.001) continue; const ci = this.v(...q, d.x * sg, d.y * sg, d.z * sg, 0.5, 0.5, color); const st = this.p.length / 3; for (let k = 0; k <= seg; k++) { const t = (k / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); this.v(q[0] + (u.x * c + w.x * s) * r, q[1] + (u.y * c + w.y * s) * r, q[2] + (u.z * c + w.z * s) * r, d.x * sg, d.y * sg, d.z * sg, 0, 0, color); } for (let k = 0; k < seg; k++) sg > 0 ? this.i.push(ci, st + k, st + k + 1) : this.i.push(ci, st + k + 1, st + k); }
    return this;
  }
  ball(x, y, z, rx, ry, rz, color = '#fff', seg = 10, rings = 7, from = 0, to = Math.PI) {
    color = col(color); const base = this.p.length / 3; for (let j = 0; j <= rings; j++) { const a = lerp(from, to, j / rings), sy = Math.cos(a), sr = Math.sin(a); for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2, cx = Math.cos(t) * sr, cz = Math.sin(t) * sr; const l = Math.hypot(cx / rx, sy / ry, cz / rz) || 1; this.v(x + cx * rx, y + sy * ry, z + cz * rz, cx / rx / l, sy / ry / l, cz / rz / l, i / seg, 1 - j / rings, color); } }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + seg + 1; this.i.push(a, a + 1, b + 1, a, b + 1, b); } return this;
  }
  /** mái chóp 4 dốc / 2 dốc */
  roof(x, y, z, w, h, d, color, { hip = 0, over = 0.35, ry = 0 } = {}) {
    const a = w / 2 + over, b = d / 2 + over, r = Math.max(0, b - hip), cs = Math.cos(ry), sn = Math.sin(ry); const P = (px, py, pz) => [x + px * cs + pz * sn, y + py, z - px * sn + pz * cs]; const A = P(-a, 0, b), B = P(a, 0, b), C = P(a, 0, -b), D = P(-a, 0, -b), T = P(0, h, r), U = P(0, h, -r), s = Math.hypot(a, h);
    this.quad(B, C, U, T, color, [0, 0, d, s]); this.quad(D, A, T, U, color, [0, 0, d, s]); this.tri(A, B, T, color); this.tri(C, D, U, color); return this;
  }
  /** kéo dài mặt cắt (mảng vòng điểm cùng số đỉnh), làm mượt pháp tuyến */
  loft(rings, color, closed = true) {
    color = col(color); const base = this.p.length / 3, k = rings[0].length; const m = this.m; this.m = null; const p0 = this.p.length;
    const pts = rings.flat(); const nr = pts.map(() => [0, 0, 0]); const idx = []; const N = rings.length;
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < (closed ? k : k - 1); i++) { const a = j * k + i, b = j * k + ((i + 1) % k), c = a + k, d = b + k; idx.push(a, c, d, a, d, b); }
    for (let q = 0; q < idx.length; q += 3) { const [A, B, C] = [pts[idx[q]], pts[idx[q + 1]], pts[idx[q + 2]]]; const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2]; const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const e of [idx[q], idx[q + 1], idx[q + 2]]) for (let t = 0; t < 3; t++) nr[e][t] += n[t]; }
    this.m = m; pts.forEach((p, i) => { const l = Math.hypot(...nr[i]) || 1; this.v(...p, nr[i][0] / l, nr[i][1] / l, nr[i][2] / l, (i % k) / k, Math.floor(i / k) / N, color); }); for (const e of idx) this.i.push(base + e); void p0; return this;
  }
  /** bản nén cho cảnh tĩnh: 30 byte mỗi đỉnh thay vì 44 */
  pack() { const g = new THREE.BufferGeometry(), q = (a, C, k) => { const o = new C(a.length); for (let i = 0; i < o.length; i++) o[i] = Math.round(a[i] * k); return o; }, n = this.n.length / 3, N = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) N[i * 4 + j] = Math.round(this.n[i * 3 + j] * 127); const over = this.c.some((x) => x > 1); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', over ? new THREE.Float32BufferAttribute(this.c, 3) : new THREE.BufferAttribute(q(this.c, Uint16Array, 65535), 3, true)); g.setIndex(this.i); return g; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const lerp = (a, b, t) => a + (b - a) * t;
/** vật liệu ít tam giác: gộp ô lớn để bớt lệnh vẽ */
const LIGHT = new Set(['road', 'road2', 'paint', 'walk', 'grass', 'hn', 'street', 'hsign', 'signs', 'rail', 'roof', 'facade', 'glassy']);
/** vật liệu nhiều chi tiết nhỏ: tam giác xếp từ to tới nhỏ, ô ở xa chỉ vẽ phần đầu (mảnh nhỏ hơn một điểm ảnh thì khỏi vẽ) */
const FINE = new Set(['wall', 'solid', 'metal', 'hsign', 'solid@']);
function bySize(g) {
  const ix = g.index.array, p = g.attributes.position.array, n = ix.length / 3, K = 14, b = new Uint8Array(n), cnt = new Uint32Array(K + 1); for (let t = 0; t < n; t++) { const a = ix[t * 3] * 3, c = ix[t * 3 + 1] * 3, d = ix[t * 3 + 2] * 3, ux = p[c] - p[a], uy = p[c + 1] - p[a + 1], uz = p[c + 2] - p[a + 2], vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2], s = Math.sqrt(Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)); /* cỡ ô vuông cùng diện tích */ let k = s > 0 ? Math.floor(4 - 2 * Math.log2(s)) : K - 1; k = k < 0 ? 0 : k >= K ? K - 1 : k; b[t] = k; cnt[k + 1]++; }
  for (let k = 0; k < K; k++) cnt[k + 1] += cnt[k]; const at = cnt.slice(), o = new ix.constructor(ix.length); for (let t = 0; t < n; t++) { const q = at[b[t]]++; o[q * 3] = ix[t * 3]; o[q * 3 + 1] = ix[t * 3 + 1]; o[q * 3 + 2] = ix[t * 3 + 2]; } g.index.array.set(o); return Array.from({ length: K }, (_, k) => [2 ** ((4 - k) / 2), cnt[k + 1] * 3]); /* [cỡ lớn nhất trong nhóm, số chỉ mục tính tới hết nhóm] */
}
/** bỏ các mảnh nhỏ hơn `min` mét */
export function trim(m, min) { const F = m.userData.fine; let n = 0; for (const [s, e] of F) { if (s < min) break; n = e; } m.geometry.setDrawRange(0, min > 0 ? n : Infinity); }
/** Gom theo vật liệu + ô lưới để cắt khung nhìn */
export class Batch {
  constructor(mats, cell = 120) { this.mats = mats; this.cell = cell; this.b = new Map(); }
  get(mat, x = 0, z = 0) { const s = mat.endsWith('@') ? 40 : mat.endsWith('~') ? 60 : mat === 'solid' || mat === 'metal' ? Math.min(70, this.cell) : LIGHT.has(mat) ? Math.max(290, this.cell) : this.cell, k = mat + '|' + Math.floor(x / s) + '|' + Math.floor(z / s); let g = this.b.get(k); if (!g) this.b.set(k, g = new GB()); g.m = null; return g; }
  build(group, noShadow = []) { for (const [k, g] of this.b) { if (g.empty) continue; const key = k.split('|')[0], name = key.replace(/[@~]/, ''); /* '@' = đồ nhỏ, '~' = dây điện: chỉ hiện quanh người lái */ const m = new THREE.Mesh(g.pack(), this.mats[name]); if (!m.material) throw new Error('thiếu vật liệu ' + name); const flat = noShadow.includes(name) || key.endsWith('~'); m.castShadow = !flat; if (flat && !key.endsWith('~')) m.renderOrder = 5; m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = k; m.geometry.computeBoundingSphere(); if (FINE.has(key)) m.userData.fine = bySize(m.geometry); const lod = { solid: 300, metal: 340, rail: 260, signs: 300, paint: 420, 'solid@': 70, 'solid~': 125 }[key]; if (lod) m.userData.lod = lod; group.add(m); } this.b.clear(); } // bỏ mảng thô ngay sau khi dựng: một bản đồ phố giữ tới vài trăm MB
}
