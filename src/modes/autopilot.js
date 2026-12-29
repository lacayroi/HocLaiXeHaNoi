import { clamp, angDiff, rightX, rightZ } from '../core/util.js'; import { SPEC } from '../core/vehicle.js'; import { idealLegs, Y } from './yarddata.js';
/** Xe mẫu: tự lái theo quỹ đạo chuẩn – dùng để minh hoạ cho học viên và để kiểm thử sân */
export class Autopilot {
  constructor(from = 0) { this.legs = idealLegs(); this.k = from; this.i = 0; this.wait = 0; this.done = false; this.st = 0; }
  update(dt, car, ex) {
    const L = this.legs[this.k]; if (!L || this.done) { car.throttle = 0; car.brake = 1; this.done = true; return; } const sel = L.dir > 0 ? 'D' : 'R'; car.belt = true; car.handbrake = false; if (this.started !== true) { car.signal = -1; car.brake = 1; car.select('D'); if (!ex || ex.go) { this.started = true; } return; }
    if (ex?.haz) { car.throttle = 0; car.brake = 1; if (Math.abs(car.v) < 0.05 && ex.haz.on) car.hazard = true; if (!ex.haz.on) car.hazard = false; return; }
    if (car.sel !== sel) { car.throttle = 0; car.brake = 1; if (car.v === 0) car.select(sel); return; }
    const P = L.pts, n = P.length - 1; let best = 1e9; for (let j = this.i; j <= Math.min(n, this.i + 30); j++) { const d = Math.hypot(P[j][0] - car.x, P[j][1] - car.z); if (d < best) { best = d; this.i = j; } } const left = (n - this.i) * 0.1, p = P[this.i];
    // tín hiệu xi nhan
    const nx = car.nose; if (this.k === 0) car.signal = nx[0] < 3 ? -1 : 0; else if (L.id === 'cross') car.signal = left < 22 ? -1 : 0; else if (L.id === 'bayIn') car.signal = nx[1] < 72 ? -1 : 0; else if (L.id === 'end') car.signal = nx[1] < -20 ? 1 : 0; else car.signal = 0;
    const e = (car.x - p[0]) * rightX(p[2]) + (car.z - p[1]) * rightZ(p[2]), he = angDiff(car.h, p[2]); const look = Math.min(n, this.i + Math.round(Math.abs(car.v) * 3.2) + 1); let k = P[look][3]; k += L.dir > 0 ? e * 0.9 - he * 1.6 : e * 0.9 + he * 1.6; const tgt = clamp(-Math.atan(k * SPEC.wb) / SPEC.maxSteer, -1, 1); car.steer += clamp(tgt - car.steer, -1.7 * dt, 1.7 * dt);
    if (left < 0.06) { car.throttle = 0; car.brake = 0.8; if (Math.abs(car.v) < 0.02) { this.wait += dt; const s = L.signal && ex ? ex.sig.get(1) : null; const go = L.signal ? !s || (s.c === 'g' && s.left > 8) : this.wait > (L.wait || 0); if (go) { this.k++; this.i = 0; this.wait = 0; if (this.k >= this.legs.length) this.done = true; } } return; }
    const gear = L.id === 'end' && nx[1] < Y.gear[0] + 8 && nx[1] > Y.gear[1]; const curv = Math.abs(p[3]) + Math.abs(P[Math.min(n, this.i + 25)][3]) > 0.01; let v = gear ? 7.6 : curv || L.dir < 0 ? 1.05 : 4.6; v = Math.min(v, Math.sqrt(2 * 0.55 * Math.max(0, left - 0.02)) + 0.06); for (let j = this.i; j < Math.min(n, this.i + 160); j += 5) if (Math.abs(P[j][3]) > 0.01) { v = Math.min(v, Math.sqrt(1.05 ** 2 + 2 * 0.9 * (j - this.i) * 0.1)); break; }
    const err = v - Math.abs(car.v); const base = car.slope * L.dir * 0.95; if (err > -0.05) { car.throttle = clamp(err * 0.35 + Math.max(0, base) * 5, 0, 0.75); car.brake = 0; } else { car.throttle = 0; car.brake = clamp(-err * 0.45, 0.03, 1); }
  }
}
Autopilot.prototype.seek = function (car) { let b = 1e9; this.legs.forEach((L, k) => { if (L.dir < 0) return; L.pts.forEach((p, i) => { const d = Math.hypot(p[0] - car.x, p[1] - car.z) + Math.abs(angDiff(p[2], car.h)) * 5; if (d < b - 0.01) { b = d; this.k = k; this.i = i; } }); }); this.started = true; return this; };
