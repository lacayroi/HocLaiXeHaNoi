import { clamp, lerp } from './util.js';
/** [phím, công dụng, cần nhớ trước] */
export const KEYS = [
  ['W / ↑', 'Ga', 1], ['S / ↓', 'Phanh chân', 1], ['A D / ← →', 'Đánh lái', 1], ['B', 'Dây an toàn', 1], ['I', 'Nổ / tắt máy', 1], ['E / Q', 'Lên số / xuống số', 1], ['Space', 'Phanh tay', 1], ['Z / X', 'Xi nhan trái / phải', 1], ['Shift trái', 'Côn (xe số sàn)', 1], ['Esc / P', 'Tạm dừng, xem lại phím', 1],
  ['L', 'Đèn chiếu sáng'], ['T', 'Gạt mưa'], ['F', 'Đèn khẩn cấp'], ['H', 'Còi'], ['C', 'Đổi góc nhìn'], ['1 / 2 / 3', 'Liếc trái / phải / sau'], ['V', 'Nhìn từ trên xuống khi đỗ'], ['N', 'Xem xe mẫu (khi luyện)'], ['G', 'Vệt dẫn (khi luyện)'], ['M', 'Lái bằng chuột'], ['R', 'Đặt lại xe'], ['F11', 'Toàn màn hình']];
const DEF = { steer: 0, gas: 2, brake: 3, clutch: 1, inv: true, dead: 0.02 };
export class Input {
  constructor(settings) {
    this.s = settings; this.down = new Set(); this.pressed = []; this.mouse = false; this.mx = 0; this.steer = 0; this.thr = 0; this.brk = 0; this.clu = 0; this.btn = []; this.usingPad = false;
    addEventListener('keydown', (e) => { if (e.target.closest?.('input,select')) return; if (!e.repeat) { this.down.add(e.code); this.pressed.push(e.code); } if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.down.delete(e.code)); addEventListener('blur', () => this.down.clear());
    addEventListener('mousemove', (e) => { this.mx = clamp((e.clientX / innerWidth - 0.5) * 2.4, -1, 1); });
  }
  k(...c) { return c.some((x) => this.down.has(x)); }
  take() { const p = this.pressed; this.pressed = []; return p; }
  pad() { for (const g of navigator.getGamepads?.() || []) if (g?.connected) return g; return null; }
  /** cập nhật vào xe; trả về danh sách phím vừa nhấn */
  update(dt, car) {
    const ev = this.take(); if (ev.includes('KeyM')) this.mouse = !this.mouse;
    const L = this.k('KeyA', 'ArrowLeft'), R = this.k('KeyD', 'ArrowRight'), sens = this.s.steerSens ?? 1;
    let t = this.k('KeyW', 'ArrowUp') ? 1 : 0, b = this.k('KeyS', 'ArrowDown') ? 1 : 0, c = this.k('ShiftLeft', 'ShiftRight') ? 1 : 0;
    this.thr = clamp(this.thr + (t ? 1.5 : -5) * dt, 0, 1); this.brk = clamp(this.brk + (b ? 2.2 : -6) * dt, 0, 1);
    // côn bàn phím: nhả chậm dần qua điểm bám để học viên cảm nhận
    this.clu = clamp(this.clu + (c ? 7 : -(this.clu > 0.35 && this.clu < 0.72 ? 0.45 : 1.6)) * dt, 0, 1);
    const sp = Math.abs(car.v), lim = 1 / (1 + (sp / 13) ** 2); // tốc độ cao thì bàn phím chỉ đánh lái nhẹ
    if (this.mouse) this.steer = lerp(this.steer, this.mx * Math.abs(this.mx) * lerp(1, lim, 0.8), clamp(dt * 8, 0, 1));
    else if (L !== R) { const dir = R ? 1 : -1; const rate = (sp < 3 ? 1.0 : 1.3 * Math.max(lim, 0.25)) * sens * (this.steer * dir < 0 ? 1.8 : 1); this.steer = clamp(this.steer + dir * rate * dt, -Math.max(lim, 0.05), Math.max(lim, 0.05)); }
    else { const back = Math.min(sp * 0.35, 2.6) * dt; this.steer = Math.abs(this.steer) < back ? 0 : this.steer - Math.sign(this.steer) * back; }
    let st = this.steer, th = this.thr, br = this.brk, cl = this.clu; const g = this.pad();
    if (g) {
      const m = { ...DEF, ...(this.s.pad || {}) }, wheel = !!this.s.pad || !/xbox|standard/i.test(g.id + g.mapping);
      let gs = g.axes[0] || 0, gt = 0, gb = 0, gc = 0;
      if (wheel) { const ax = (i) => i == null || g.axes[i] == null ? 0 : clamp(m.inv ? (1 - g.axes[i]) / 2 : (1 + g.axes[i]) / 2, 0, 1); gs = g.axes[m.steer] || 0; this.moved ||= Math.abs(gs) > 0.05; if (this.moved) { gt = ax(m.gas); gb = ax(m.brake); gc = ax(m.clutch); } }
      else { gt = g.buttons[7]?.value || 0; gb = g.buttons[6]?.value || 0; gc = g.buttons[0]?.value || 0; gs = Math.sign(gs) * Math.abs(gs) ** 1.8 * lerp(1, lim, 0.8); }
      if (Math.abs(gs) < m.dead) gs = 0; if (Math.abs(gs) > Math.abs(st) || wheel) st = L || R ? st : gs; th = Math.max(th, gt); br = Math.max(br, gb); cl = Math.max(cl, gc);
      const map = { 4: 'KeyQ', 5: 'KeyE', 1: 'KeyH', 3: 'KeyC', 2: 'Space', 14: 'KeyZ', 15: 'KeyX', 12: 'KeyF', 9: 'Escape' };
      g.buttons.forEach((b2, i) => { if (b2.pressed && !this.btn[i] && map[i]) ev.push(map[i]); this.btn[i] = b2.pressed; });
    }
    Object.assign(car, { steer: st, throttle: th, brake: br, clutch: cl, horn: this.k('KeyH') }); return ev;
  }
  reset() { this.steer = this.thr = this.brk = this.clu = 0; this.pressed = []; }
}
