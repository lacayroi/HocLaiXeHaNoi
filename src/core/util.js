export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f(); f.int = (a, b) => Math.floor(f.range(a, b + 1)); f.pick = (arr) => arr[Math.floor(f() * arr.length)]; f.chance = (p) => f() < p; return f; }
export function hash2(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function noise2(x, y) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), a), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), a), b); }
export function fbm(x, y, o = 4) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); n += a; a *= 0.5; x = x * 2.03 + 17; y = y * 2.03 + 31; } return s / n; }
/** khoảng cách điểm - đoạn thẳng */
export function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; const t = l2 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0; return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
/** Hướng: h=0 nhìn về -Z, h tăng = quay trái. */
export const fwdX = (h) => -Math.sin(h), fwdZ = (h) => -Math.cos(h), rightX = (h) => Math.cos(h), rightZ = (h) => -Math.sin(h);
export const headingOf = (dx, dz) => Math.atan2(-dx, -dz);

/** Lưới băm không gian cho vật cản tĩnh: {x,z,r} hoặc {x,z,hx,hz,h} */
export class Grid {
  constructor(cell = 12) { this.c = cell; this.m = new Map(); this.stamp = 0; }
  key(i, j) { return i * 73856093 ^ j * 19349663; }
  add(o) { const e = o.r ?? Math.hypot(o.hx, o.hz), c = this.c; for (let i = Math.floor((o.x - e) / c); i <= Math.floor((o.x + e) / c); i++) for (let j = Math.floor((o.z - e) / c); j <= Math.floor((o.z + e) / c); j++) { const k = this.key(i, j); let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(o); } return o; }
  near(x, z, r, out = []) { out.length = 0; const c = this.c, st = ++this.stamp; for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) { const a = this.m.get(this.key(i, j)); if (a) for (const o of a) if (o._s !== st) { o._s = st; out.push(o); } } return out; }
}
/** Va chạm OBB-OBB (SAT) – trả về {nx,nz,depth} đẩy A ra khỏi B, hoặc null. Box: {x,z,hx,hz,h} hx = nửa rộng, hz = nửa dài */
export function obbHit(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z; let best = 1e9, nx = 0, nz = 0;
  for (let i = 0; i < 4; i++) {
    const h = i < 2 ? a.h : b.h; const ax = i % 2 ? fwdX(h) : rightX(h), az = i % 2 ? fwdZ(h) : rightZ(h);
    const ra = a.hx * Math.abs(rightX(a.h) * ax + rightZ(a.h) * az) + a.hz * Math.abs(fwdX(a.h) * ax + fwdZ(a.h) * az);
    const rb = b.hx * Math.abs(rightX(b.h) * ax + rightZ(b.h) * az) + b.hz * Math.abs(fwdX(b.h) * ax + fwdZ(b.h) * az);
    const d = dx * ax + dz * az, o = ra + rb - Math.abs(d); if (o <= 0) return null;
    if (o < best) { best = o; const s = d < 0 ? -1 : 1; nx = ax * s; nz = az * s; }
  } return { nx, nz, depth: best };
}
export function obbCircle(a, c) {
  const dx = c.x - a.x, dz = c.z - a.z, rx = rightX(a.h), rz = rightZ(a.h), fx = fwdX(a.h), fz = fwdZ(a.h);
  const u = dx * rx + dz * rz, w = dx * fx + dz * fz, cu = clamp(u, -a.hx, a.hx), cw = clamp(w, -a.hz, a.hz);
  let du = u - cu, dw = w - cw, d = Math.hypot(du, dw); if (d >= c.r) return null;
  if (d < 1e-5) { const ox = a.hx - Math.abs(u), oz = a.hz - Math.abs(w); if (ox < oz) { du = Math.sign(u) || 1; dw = 0; d = -ox; } else { du = 0; dw = Math.sign(w) || 1; d = -oz; } } else { du /= d; dw /= d; }
  return { nx: -(du * rx + dw * fx), nz: -(du * rz + dw * fz), depth: c.r - d };
}
