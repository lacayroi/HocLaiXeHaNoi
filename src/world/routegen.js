import { clamp, lerp, smooth, rng, fbm } from '../core/util.js';
/**
 * Sinh hình học tuyến đường (không phụ thuộc three.js nên kiểm thử được bằng Node).
 * Tim đường là vòng kín; độ gấp của cua do `omega` (rad) quyết định: 0.4 = thoải, 1.1 = quanh co, 1.7 trở lên = cua tay áo.
 */
const TAU = Math.PI * 2;
export function genPath({ len, bends, omega, seed = 1, oval = 0.5 }) {
  const r = rng(seed), N = Math.round(len / 5), st = len / N, a = [0, 0, 0, 0, 0].map(() => r() * TAU), X = new Float64Array(N + 1), Z = new Float64Array(N + 1); let x = 0, z = 0;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, ph = TAU * bends * u + 1.1 * Math.sin(TAU * 2 * u + a[0]) + 0.7 * Math.sin(TAU * 5 * u + a[1]);
    const e = clamp(0.74 + 0.2 * Math.sin(TAU * 3 * u + a[2]) + 0.2 * Math.sin(TAU * 7 * u + a[3]), 0.3, 1.05) * smooth(0, 0.035, u) * smooth(1, 0.965, u);
    const th = TAU * u + oval * Math.sin(2 * TAU * u) + omega * e * Math.sin(ph) + 0.1 * omega * Math.sin(TAU * bends * 1.7 * u + a[4]) * e; x += Math.cos(th) * st; z += Math.sin(th) * st; X[i + 1] = x; Z[i + 1] = z;
  }
  const P = []; let cx = 0, cz = 0; for (let i = 0; i < N; i++) { const p = [X[i] - x * (i / N), Z[i] - z * (i / N)]; cx += p[0] / N; cz += p[1] / N; P.push(p); } for (const p of P) { p[0] -= cx; p[1] -= cz; } return P;
}
/** bán kính cong nhỏ nhất và khoảng cách nhỏ nhất giữa hai đoạn đường không kề nhau */
export function checkPath(P, apart = 70) {
  const n = P.length, L = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) || 5, k = Math.ceil(apart / L); let R = 1e9, D = 1e9;
  for (let i = 0; i < n; i++) { const a = P[(i + n - 2) % n], b = P[i], c = P[(i + 2) % n], A = Math.hypot(b[0] - a[0], b[1] - a[1]), B = Math.hypot(c[0] - b[0], c[1] - b[1]), C = Math.hypot(c[0] - a[0], c[1] - a[1]), s = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; if (s > 1e-6) R = Math.min(R, (A * B * C) / (4 * s)); for (let j = i + k; j < n - Math.max(0, k - i); j += 2) D = Math.min(D, Math.hypot(P[j][0] - b[0], P[j][1] - b[1])); }
  return { R, D };
}
/** tìm hạt giống cho tuyến không tự cắt và cua không quá gắt */
export function findPath(o, minR, minD) { let best = null, bs = -1e9; for (let s = o.seed || 1, k = 0; k < 60; k++, s++) { const P = genPath({ ...o, seed: s }), c = checkPath(P), q = Math.min(c.R / minR, 1.3) + Math.min(c.D / minD, 1.3); if (c.R >= minR && c.D >= minD) return { P, seed: s, ...c }; if (q > bs) { bs = q; best = { P, seed: s, ...c, bad: true }; } } return best; }
/** cao độ mặt đường theo t ∈ [0,1): đèo lên tới giữa vòng rồi xuống; đồng bằng gợn nhẹ; `dips` là các chỗ trũng dễ ngập */
export function profile({ climb = 0, roll = 2, base = 6, dips = [], len, seed = 1 }) {
  const a = seed * 1.7, up = (t) => { const q = clamp((t < 0.5 ? t - 0.05 : 0.95 - t) / 0.41, 0, 1); return q < 0.08 ? (q * q) / 0.16 : q > 0.92 ? 0.92 - (1 - q) ** 2 / 0.16 : q - 0.04; };
  return (t) => { let y = base + climb * (up(t) / 0.92) + roll * (Math.sin(TAU * 4 * t + a) * 0.6 + Math.sin(TAU * 9 * t + a * 2) * 0.4); for (const d of dips) { const q = ((t - d) * len) / 46; if (Math.abs(q) < 4) y -= 1.5 * Math.exp(-q * q); } return y; };
}
/**
 * Trường độ cao quanh tuyến: nội suy từ cao độ mặt đường, phía trong vòng là vách núi, phía ngoài là vực/biển.
 * up/upS: chiều cao và độ thoải vách núi; dn/dnS: độ sâu vực; rim: dãy núi vành ngoài; cones: số tháp đá vôi.
 */
export function field(P, Y, o) {
  const { up = 0, upS = 90, dn = 0, dnS = 70, rim = 0, rough = 6, cones = 0, coneH = [60, 150], farY = -8, seed = 1, cell = 8, margin = 380, flip = false, bends = 8, floor = -1e9 } = o, n = P.length, r = rng(seed * 31 + 5);
  // đường tâm trơn (bỏ khúc quanh) để biết phía núi / phía vực
  let C = P.map((p) => [...p]); const w = Math.max(4, Math.round(n / bends / 2)); for (let q = 0; q < 3; q++) { const S = [[0, 0]]; for (let i = 0; i < 3 * n; i++) S.push([S[i][0] + C[i % n][0], S[i][1] + C[i % n][1]]); C = C.map((_, i) => { const a = S[i + n - w], b = S[i + n + w + 1]; return [(b[0] - a[0]) / (2 * w + 1), (b[1] - a[1]) / (2 * w + 1)]; }); } C = C.filter((_, i) => i % 6 === 0);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } const cx0 = (x0 + x1) / 2, cz0 = (z0 + z1) / 2; x0 -= margin; z0 -= margin; const W = Math.ceil((x1 + margin - x0) / cell) + 2, H = Math.ceil((z1 + margin - z0) / cell) + 2;
  // khoảng cách tới đường + cao độ nội suy: chỉ xét các mẫu đường ở ô lân cận, ô xa dùng bộ mẫu thưa
  const G = new Float32Array(W * H), DR = new Float32Array(W * H), SD = new Float32Array(W * H), step = Math.max(1, Math.round(15 / 5)), S = []; for (let i = 0; i < n; i += step) S.push([P[i][0], P[i][1], Y(i / n)]);
  const K = []; for (let q = 0; q < 4000 && K.length < cones; q++) { const i = Math.floor(r() * n), a = r() * TAU, d = r.range(58, 270), x = P[i][0] + Math.cos(a) * d, z = P[i][1] + Math.sin(a) * d; let m = 1e9; for (const s of S) m = Math.min(m, Math.hypot(s[0] - x, s[1] - z)); const R = r.range(38, 74); if (m < R * 0.75 + 14 || K.some((k) => Math.hypot(k[0] - x, k[1] - z) < (k[2] + R) * 0.55)) continue; K.push([x, z, R, r.range(...coneH) * (R / 60)]); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i * cell, z = z0 + j * cell; let m = 1e18, sw = 0, sy = 0; for (const s of S) { const d = (s[0] - x) ** 2 + (s[1] - z) ** 2; if (d < m) m = d; const q = 1 / (d + 30); const q2 = q * q; sw += q2; sy += q2 * s[2]; } const dr = Math.sqrt(m), b = sy / sw;
    let ins = false, cd = 1e18; for (let k = 0, p = C.length - 1; k < C.length; p = k++) { const A = C[k], B = C[p]; if (A[1] > z !== B[1] > z && x < ((B[0] - A[0]) * (z - A[1])) / (B[1] - A[1]) + A[0]) ins = !ins; const q = (A[0] - x) ** 2 + (A[1] - z) ** 2; if (q < cd) cd = q; } const sg = clamp(((ins !== flip ? 1 : -1) * Math.sqrt(cd)) / 38, -1, 1), e = Math.max(0, dr - 9), nz = fbm(x / 120 + seed, z / 120, 4), n2 = fbm(x / 38, z / 38 + seed, 3) - 0.5;
    let h = b; if (sg > 0) h += sg * up * (0.45 + nz * 1.1) * (1 - Math.exp(-e / upS)); else h += sg * dn * (0.6 + nz * 0.8) * (1 - Math.exp(-e / dnS)); h += n2 * rough * smooth(6, 50, dr) * 2; for (const k of K) { const q = Math.hypot(x - k[0], z - k[1]) / k[2] / (0.85 + n2 * 0.7); if (q < 1) h += k[3] * (1 - q ** 2.4) ** 1.3 * smooth(12, 30, dr); }
    if (h < floor) h = floor; const out = !ins || flip; if (rim && out) { const g2 = smooth(0.34, 0.66, 0.5 + 0.5 * Math.cos(2 * Math.atan2(z - cz0, x - cx0) + seed * 1.7) + (nz - 0.5) * 0.3); h = lerp(h - dn * 0.45 * smooth(50, 260, dr), h, g2); if (h < floor) h = floor; h += rim * (0.03 + 0.97 * g2) * (0.45 + nz * 1.2) * smooth(120, 300, dr) * smooth(margin - 8, 312, dr); } if (out) h = lerp(h, farY, smooth(margin - 80, margin - 14, dr)); const g = j * W + i; G[g] = h; DR[g] = dr; SD[g] = sg;
  }
  const at = (A, x, z, def) => { const u = (x - x0) / cell, v = (z - z0) / cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return def; const a = u - i, b = v - j, g = j * W + i; return (A[g] * (1 - a) + A[g + 1] * a) * (1 - b) + (A[g + W] * (1 - a) + A[g + W + 1] * a) * b; };
  return { h: (x, z) => at(G, x, z, farY), dr: (x, z) => at(DR, x, z, 999), side: (x, z) => at(SD, x, z, 0), box: [x0, z0, x0 + (W - 1) * cell, z0 + (H - 1) * cell], cones: K };
}
