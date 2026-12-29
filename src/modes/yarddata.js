import { SPEC } from '../core/vehicle.js'; import { segDist } from '../core/util.js';
/* Sân sát hạch hạng B – kích thước theo QCVN 15:2026/BCA mục 2.1.15 (đơn vị mét). x: Đông, z: Nam */
const a = SPEC.L, b = SPEC.W;
export const DIM = { Bvb: SPEC.tyre + 0.2, Lvb: a, Sv: 1.5 * a, Lv: 2 * a, Bv: 2.2 * b, Rn: SPEC.Rqv + 1.2, Bqc: 2.2 * b, Ld: a + 1, Rd: b + 0.6, Ed: 1.2 * a, Lg: 1.5 * a, Rg: 1.25 * b }; DIM.Rtr = DIM.Rn - DIM.Bqc;
const w2 = DIM.Bv / 2, XE = 116.15, ZA = 30, XV = XE + DIM.Lv, HR = 3.75;
export const Y = { startX: 0, pedX: 35, hill: [55, 70, 76, 91], hillX: 65, track: { x0: 115.15 - DIM.Bvb / 2, x1: 115.15 + DIM.Bvb / 2, z0: 12, z1: 12 + DIM.Lvb }, cross: { x: 62, z: 62, stop: 71 }, O1: [64.55, 84], O2: [64.55 + (DIM.Rn + DIM.Rtr) * Math.SQRT1_2, 84 + (DIM.Rn + DIM.Rtr) * Math.SQRT1_2], bay: { x0: 50 - DIM.Rd / 2, x1: 50 + DIM.Rd / 2, z0: 118.25 - DIM.Ld, z1: 118.25 }, par: { x0: 22 - DIM.Lg / 2, x1: 22 + DIM.Lg / 2, z0: 118.25 - DIM.Rg, z1: 118.25 }, railX: 4, rails: [-1, -2], gear: [88, 63, 38], endX: 15, HR };
export const RECTS = [[-14, -HR, 121.75, HR], [114.25, -HR, 121.75, 22], [XE - w2, 20, XV + w2, 40], [XV - w2, 36, 130.55, 65.75], [30, 58.25, 130.55, 65.75], [58.25, 40, 65.75, 84], [57.9, 80, 79, 98], [73.27, 88, 80.77, 125.75], [-27.75, 118.25, 80.77, 125.75], [Y.bay.x0, Y.bay.z0, Y.bay.x1, 119], [Y.par.x0, Y.par.z0, Y.par.x1, 119], [-27.75, -33.75, -20.25, 125.75], [-27.75, -33.75, 45, -26.25], [-12, 12, 48, 50]];
// bo góc trong: [góc x, góc z, hướng cỏ x, hướng cỏ z]
export const FIL = [[114.25, HR, -1, 1], [XV - w2, 58.25, -1, -1], [73.27, 118.25, -1, -1], [-20.25, 118.25, 1, -1], [-20.25, -26.25, 1, 1]], FR = 6;
export const onAsphalt = (x, z) => RECTS.some((r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) || FIL.some(([cx, cz, sx, sz]) => { const u = (x - cx) * sx, v = (z - cz) * sz; return u >= -0.01 && v >= -0.01 && u < FR && v < FR && Math.hypot(u - FR, v - FR) > FR; });
const sm = (t) => t * t * (3 - 2 * t);
export function yardHeight(x, z) { if (Math.abs(z) > HR + 3) return 0; const [h0, h1, h2, h3] = Y.hill; let y = 0; if (x > h0 && x < h3) y = x < h1 ? (x - h0) * 0.1 : x < h2 ? 1.5 : (h3 - x) * 0.1; const e = Math.abs(z) - HR - 0.6; return e > 0 ? y * (1 - sm(Math.min(1, e / 2.4))) : y; }
const arc = (c, r, t0, t1, n = 24) => { const o = []; for (let i = 0; i < n; i++) { const p = t0 + ((t1 - t0) * i) / n, q = t0 + ((t1 - t0) * (i + 1)) / n; o.push([c[0] + r * Math.cos(p), c[1] + r * Math.sin(p), c[0] + r * Math.cos(q), c[1] + r * Math.sin(q)]); } return o; };
const poly = (...p) => p.slice(1).map((q, i) => [...p[i], ...q]); const P4 = Math.PI / 4;
export const LINES = {
  square: [...poly([XE - w2, 20], [XE - w2, ZA + w2], [XV - w2, ZA + w2], [XV - w2, ZA + w2 + DIM.Sv]), ...poly([XE + w2, 20], [XE + w2, ZA - w2], [XV + w2, ZA - w2], [XV + w2, ZA + w2 + DIM.Sv])],
  scurve: [...[DIM.Rn, DIM.Rtr].flatMap((r) => arc(Y.O1, r, Math.PI, P4)), ...[DIM.Rn, DIM.Rtr].flatMap((r) => arc(Y.O2, r, -3 * P4, 0)), ...poly([Y.O1[0] - DIM.Rn, 80], [Y.O1[0] - DIM.Rn, 84]), ...poly([Y.O1[0] - DIM.Rtr, 80], [Y.O1[0] - DIM.Rtr, 84]), ...poly([Y.O2[0] + DIM.Rn, Y.O2[1]], [Y.O2[0] + DIM.Rn, 97]), ...poly([Y.O2[0] + DIM.Rtr, Y.O2[1]], [Y.O2[0] + DIM.Rtr, 97])],
  bay: [...poly([Y.bay.x1 + DIM.Ed, 118.25], [Y.bay.x1, 118.25], [Y.bay.x1, Y.bay.z0], [Y.bay.x0, Y.bay.z0], [Y.bay.x0, 118.25], [Y.bay.x0 - DIM.Ed, 118.25]), ...poly([Y.bay.x1 + DIM.Ed, 118.25 + DIM.Ed], [Y.bay.x0 - DIM.Ed, 118.25 + DIM.Ed])],
  par: poly([Y.par.x1 + 5, 118.25], [Y.par.x1, 118.25], [Y.par.x1, Y.par.z0], [Y.par.x0, Y.par.z0], [Y.par.x0, 118.25], [Y.par.x0 - 5, 118.25]),
};
export const touching = (car, lines) => car.wheels().some(([x, z]) => lines.some((l) => segDist(x, z, ...l) < SPEC.tyre / 2));
export const inBox = (car, b, m = 0.02) => car.corners().every(([x, z]) => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m);
/* ----- Quỹ đạo mẫu (tâm cầu sau): các chặng tiến/lùi ----- */
function trace(x, z, h, segs) { const p = [[x, z, h, 0]], st = 0.1; for (const [len, k] of segs) { const n = Math.max(1, Math.round(len / st)), d = len / n; for (let i = 0; i < n; i++) { const m = h + (k * d) / 2; x -= Math.sin(m) * d; z -= Math.cos(m) * d; h += k * d; p.push([x, z, h, k]); } } return p; }
/** nối điểm bằng đoạn thẳng và cung tiếp xúc: go(targetX/targetZ) */
class Pen { constructor(x, z, h) { this.x = x; this.z = z; this.h = h; this.s = []; this.x0 = x; this.z0 = z; this.h0 = h; }
  run(l) { this.s.push([l, 0]); this.x -= Math.sin(this.h) * l; this.z -= Math.cos(this.h) * l; return this; } toX(x) { return this.run((x - this.x) / -Math.sin(this.h)); } toZ(z) { return this.run((z - this.z) / -Math.cos(this.h)); }
  turn(deg, R) { const t = (deg * Math.PI) / 180, k = Math.sign(t) / R; const cx = this.x - Math.cos(this.h) / k, cz = this.z + Math.sin(this.h) / k; void cx; void cz; this.s.push([Math.abs(t) * R, k]); const h1 = this.h + t; this.x += (Math.cos(h1) - Math.cos(this.h)) / k; this.z += (-Math.sin(h1) + Math.sin(this.h)) / k; this.h = h1; return this; }
  get pts() { return trace(this.x0, this.z0, this.h0, this.s); } }
export function idealLegs() {
  const E = -Math.PI / 2, S = -Math.PI, legs = []; const F = SPEC.wb + SPEC.frontOver; const add = (p, o) => { legs.push({ dir: 1, pts: p.pts, ...o }); return p; };
  let p = new Pen(-1 - F, 1.85, E); p.toX(35 - 0.25 - F); add(p, { wait: 1.2, id: 'ped' }); let q = new Pen(p.x, p.z, p.h); q.toX(Y.hillX - 0.25 - F); add(q, { wait: 1.2, id: 'hill', slow: 1 });
  p = new Pen(q.x, q.z, q.h).toX(108.9).turn(-90, 7).toZ(26.3).turn(90, 3.75).toX(121.4).turn(-90, 3.75).toZ(53.15).turn(-90, 7).toX(71 + 0.3 + F); add(p, { id: 'cross', signal: true });
  q = new Pen(p.x, p.z, p.h).toX(67.15).turn(90, 7).toZ(84).turn(135, 4.4).turn(-135, 4.4).toZ(112.52).turn(-90, 7).toX(51.62).turn(45, 3.9); add(q, { id: 'bayIn', wait: 0.6 });
  // lùi: hướng xe quay từ TN về N; quỹ đạo ghi theo tư thế xe
  const rev = (x, z, h, segs) => { const o = [[x, z, h, 0]]; for (const [len, k] of segs) { const n = Math.max(1, Math.round(len / 0.1)), d = len / n; for (let i = 0; i < n; i++) { const m = h - (k * d) / 2; x += Math.sin(m) * d; z += Math.cos(m) * d; h -= k * d; o.push([x, z, h, k]); } } return o; };
  const T = Math.PI / 4, back = q.z - 3.9 * Math.SQRT1_2 - (Y.bay.z0 + SPEC.rearOver + 0.3); let r = rev(q.x, q.z, q.h, [[T * 3.9, -1 / 3.9], [back, 0]]); legs.push({ dir: -1, pts: r, wait: 1.5, id: 'bay' }); let l = r.at(-1);
  p = new Pen(l[0], l[1], l[2]).toZ(118).turn(-90, 3.9).run(3).turn(-12, 8).turn(12, 8).turn(-10, 8); { const dz = p.z - 119.43; void dz; } p.toZ(119.6).turn(10, 8).toX(18.53); add(p, { id: 'parIn', wait: 0.6 });
  r = rev(p.x, p.z, p.h, [[T * 3.9, 1 / 3.9 * -1], [T * 3.9, 1 / 3.9]]); legs.push({ dir: -1, pts: r, wait: 1.5, id: 'par' }); l = r.at(-1);
  q = new Pen(l[0], l[1], l[2]).turn(45, 3.9).turn(-45, 3.9).toX(Y.railX + 0.25 + F); add(q, { id: 'rail', wait: 1.2 });
  p = new Pen(q.x, q.z, q.h).toX(-15.15).turn(-90, 7).toZ(-21.15).turn(-90, 7).toX(20); add(p, { id: 'end', wait: 9 }); return legs;
}
