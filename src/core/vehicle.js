import { clamp, lerp, fwdX, fwdZ, rightX, rightZ } from './util.js';
// Xe tập lái hạng B (cỡ sedan B phổ thông) – kích thước thoả QCVN 15:2026/BCA mục 2.2.5
export const SPEC = { L: 4.4, W: 1.73, H: 1.48, wb: 2.55, rearOver: 0.98, frontOver: 0.87, track: 1.5, tyre: 0.2, r: 0.3, mass: 1250, maxSteer: 0.607, Rqv: 5.1 };
const MT = [3.55, 1.90, 1.31, 0.97, 0.81], REV = 3.4, FINAL = 4.06, G = 9.81, RPM = 9.5493;
const torque = (rpm) => 142 * clamp(1 - ((rpm - 4200) / 5600) ** 2, 0, 1);

export class Vehicle {
  constructor(opt = {}) {
    Object.assign(this, { auto: true, x: 0, y: 0, z: 0, h: 0, v: 0, yaw: 0, steer: 0, we: 84, running: true, gear: 0, sel: 'P', handbrake: true, belt: false, signal: 0, hazard: false, lights: false, wiper: false, horn: false,
      throttle: 0, brake: 0, clutch: 0, slip: 0, wheelSlip: 0, ax: 0, ay: 0, pitch: 0, roll: 0, slope: 0, cam: 0, odo: 0, stalls: 0, jerk: 0, shiftT: 0, brakeT: 40, fade: false, water: 0, side: 0, head: 0, reverseDist: 0, wheelRot: 0, abs: false }, opt);
  }
  get rpm() { return this.we * RPM; }
  get kmh() { return Math.abs(this.v) * 3.6; }
  get cx() { return this.x + fwdX(this.h) * (SPEC.L / 2 - SPEC.rearOver); }
  get cz() { return this.z + fwdZ(this.h) * (SPEC.L / 2 - SPEC.rearOver); }
  /** toạ độ thế giới của điểm (sang phải, tới trước) tính từ tâm cầu sau */
  local(rt, fw) { return [this.x + rightX(this.h) * rt + fwdX(this.h) * fw, this.z + rightZ(this.h) * rt + fwdZ(this.h) * fw]; }
  get nose() { return this.local(0, SPEC.wb + SPEC.frontOver); }
  /** FL, FR, RL, RR */
  wheels() { const t = SPEC.track / 2; return [this.local(-t, SPEC.wb), this.local(t, SPEC.wb), this.local(-t, 0), this.local(t, 0)]; }
  corners() { const w = SPEC.W / 2, f = SPEC.wb + SPEC.frontOver, r = -SPEC.rearOver; return [this.local(-w, f), this.local(w, f), this.local(w, r), this.local(-w, r)]; }
  obb() { return { x: this.cx, z: this.cz, hx: SPEC.W / 2, hz: SPEC.L / 2, h: this.h }; }
  place(x, z, h) { Object.assign(this, { x, z, h, v: 0, yaw: 0, steer: 0, ax: 0, ay: 0 }); }
  /** chọn số: 'P','R','N','D','L' với AT (L = giữ số 1–2 để hãm bằng động cơ); -1..5 với MT. Trả về lỗi (chuỗi) nếu không được */
  select(g) {
    if (this.auto) {
      if (g === this.sel) return null;
      if (this.sel === 'P' && this.brake < 0.15) return 'Đạp phanh trước khi rời số P';
      if ((g === 'P' || (g === 'R' && this.v > 0.6) || ((g === 'D' || g === 'L') && this.v < -0.6)) && Math.abs(this.v) > 0.6) return 'Dừng hẳn xe trước khi chuyển số';
      this.sel = g; if (g === 'L' || (g === 'D' && this.gear > 0)) this.gear = Math.max(1, this.gear); else this.gear = g === 'D' ? 1 : g === 'R' ? -1 : 0; return null;
    }
    if (g !== 0 && this.clutch < 0.6 && this.running) return 'Đạp hết côn trước khi vào số';
    if (g === -1 && this.v > 0.5) return 'Dừng hẳn xe trước khi vào số lùi';
    if (g > 0 && this.v < -0.8) return 'Dừng hẳn xe trước khi vào số tiến';
    this.gear = g; return null;
  }
  toggleEngine() {
    if (this.running) { this.running = false; return null; }
    if (this.auto ? !(this.sel === 'P' || this.sel === 'N') : (this.gear !== 0 && this.clutch < 0.6)) return this.auto ? 'Về P hoặc N để nổ máy' : 'Đạp côn hoặc về số 0 để nổ máy';
    this.running = true; this.we = 95; return null;
  }
  ratio(g = this.gear) { return g === 0 ? 0 : (g < 0 ? -REV : MT[g - 1]) * FINAL; }
  step(dt, env) { const n = Math.max(1, Math.ceil(dt * 240)); for (let i = 0; i < n; i++) this.sub(dt / n, env); }
  sub(dt, { slope = 0, grip = 1, rolling = 0.013 } = {}) {
    const m = SPEC.mass, r = SPEC.r, R = this.ratio(), wg = (this.v / r) * R; let Te = 0, Tout = 0;
    const rpm = this.we * RPM; this.slope = slope;
    if (this.running) {
      Te = this.throttle * torque(rpm) - (1 - this.throttle) * (6 + rpm * 0.006);
      if (rpm < 850) Te += clamp((850 - rpm) / 130, 0, 1) * 58; if (rpm > 6300) Te = -30;
    } else Te = this.we > 1 ? -45 : 0;
    if (this.auto) {
      if (this.sel === 'D' || this.sel === 'L') this.autoShift(dt, rpm);
      if (R && this.running) {
        const sr = wg / Math.max(this.we, 40), lock = clamp((Math.abs(this.v) - 5) / 3, 0, 1) * (this.gear > 1 ? 1 : 0);
        const k = clamp(1 - Math.sign(sr) * sr ** 4, -0.7, 1) * (sr < 0 ? 1 : 1), Tp = 0.00235 * this.we * this.we * k;
        const Tl = clamp((this.we - wg) * 12, -200, 200); const T = lerp(Tp, Tl, lock);
        Tout = T * lerp(sr < 0.9 && sr >= 0 ? 1 + 0.5 * (1 - sr) : 1, 1, lock); Te -= T;
      }
      if (this.sel === 'P' && Math.abs(this.v) < 0.8) this.v = 0;
    } else if (R) {
      const eng = 1 - clamp((this.clutch - 0.3) / 0.45, 0, 1), cap = 230 * eng * eng;
      const T = clamp((this.we - wg) * 14, -cap, cap); Tout = T; Te -= T;
    }
    this.we = Math.max(0, this.we + (Te / 0.16) * dt);
    if (this.running && !this.auto && this.we * RPM < 420) { this.running = false; this.we = 0; this.stalls++; this.onStall?.(); }
    if (!this.running && this.we < 3) this.we = 0;
    if (!this.running && !this.auto && R && this.clutch < 0.5) Tout = clamp(-wg * 20, -60, 60);
    const max = grip * m * G; let F = (Tout * R * 0.92) / r; this.wheelSlip = Math.abs(F) > max * 0.6 ? 1 : 0; F = clamp(F, -max * 0.6, max * 0.6);
    const s = Math.sign(this.v) || 0; F -= m * G * Math.sin(Math.atan(slope)) + 0.42 * this.v * Math.abs(this.v) + this.water * 190 * this.v * Math.abs(this.v) - this.head;
    const hot = this.fade ? clamp((this.brakeT - 340) / 260, 0, 1) : 0; const want = 12200 * this.brake * (1 - 0.65 * hot) + (this.handbrake ? 5200 : 0); const Fb = Math.min(want, max) + rolling * m * G; this.abs = want > max && this.kmh > 12; this.brakeT += ((this.brake > 0.01 ? Math.min(12200 * this.brake * (1 - 0.65 * hot), max) * Math.abs(this.v) : 0) / 4200 - ((this.brakeT - 30) * (5 + 0.6 * Math.abs(this.v))) / 4200) * dt;
    const v0 = this.v, M = m * 1.06; let nv = v0 + (F / M) * dt; const db = (Fb / M) * dt;
    if (Math.abs(nv) <= db) nv = 0; else nv -= Math.sign(nv) * db;
    if (s && Math.sign(nv) === -s && Math.abs(v0) > db) nv = 0;
    this.v = nv; const a = (nv - v0) / dt; this.jerk = lerp(this.jerk, Math.abs(a - this.ax), 0.1); this.ax = lerp(this.ax, a, clamp(dt * 12, 0, 1));
    // đánh lái: mô hình xe đạp động học + giới hạn bám ngang (quá giới hạn -> trượt đầu xe)
    const d = this.steer * SPEC.maxSteer, us = 1 + 0.0022 * nv * nv; let yaw = (-nv * Math.tan(d)) / SPEC.wb / us;
    const lat = Math.abs(nv * yaw), cap = max / m * Math.sqrt(Math.max(0.12, 1 - Math.min(0.88, (Math.min(want, max) / max) ** 2 * 0.8)));
    this.slip = lat > cap ? lat / cap - 1 : 0; if (lat > cap) yaw *= cap / lat;
    this.yaw = Math.abs(nv) < 6 ? yaw : lerp(this.yaw, yaw, clamp(dt * 11, 0, 1));
    const hm = this.h + this.yaw * dt * 0.5; this.x += fwdX(hm) * nv * dt; this.z += fwdZ(hm) * nv * dt; this.h += this.yaw * dt; // gió ngang: đẩy dạt và làm lệch đầu xe
    if (this.side && Math.abs(nv) > 2) { const w = this.side * clamp(Math.abs(nv) / 12, 0, 1.3); this.x += rightX(hm) * w * 0.1 * dt; this.z += rightZ(hm) * w * 0.1 * dt; this.h -= ((w * 0.17) / Math.max(Math.abs(nv), 7)) * dt; }
    this.ay = lerp(this.ay, nv * this.yaw, clamp(dt * 9, 0, 1)); this.odo += Math.abs(nv) * dt; this.wheelRot += (nv / r) * dt;
  }
  autoShift(dt, rpm) {
    this.shiftT -= dt; if (this.shiftT > 0) return; if (this.gear < 1) this.gear = 1; const L = this.sel === 'L';
    const t = this.throttle, up = lerp(2000, 5700, t ** 1.3), dn = lerp(950, 2500, t ** 1.4);
    const wr = (g) => Math.abs((this.v / SPEC.r) * this.ratio(g)) * RPM;
    if (L) { if (this.gear > 2) { if (wr(this.gear - 1) < 5600) { this.gear--; this.shiftT = 0.45; } return; } if (this.gear === 2) { if (this.v < 2.4) this.gear = 1; return; } if (wr(1) > 2600) { this.gear = 2; this.shiftT = 0.5; } return; }
    if (this.gear < 5 && wr(this.gear) > up) { this.gear++; this.shiftT = 0.6; } else if (this.gear > 1 && wr(this.gear) < dn && wr(this.gear - 1) < up * 0.93) { this.gear--; this.shiftT = 0.5; }
  }
}
