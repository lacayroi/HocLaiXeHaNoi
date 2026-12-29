import { clamp } from '../core/util.js'; import { DriveMode } from './modes.js'; import { trip } from './trips.js'; import { WEATHER } from '../world/env.js';
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
/** Một chặng của hành trình: có điểm đến, thời tiết đổi dọc đường, lưu tiến độ và số sao */
export class JourneyMode extends DriveMode {
  constructor(g, opt) { super(g, { hazards: opt.hz === false ? 0 : 1, nav: false }); this.T = trip(opt.trip); this.k = opt.stage; this.S = this.T.st[opt.stage]; this.done = 0; this.wi = 1; this.say = new Set(); }
  begin() {
    const g = this.g, S = this.S, m = g.map; this.L = m.len * Math.abs(S.b - S.a); this.dir = S.b > S.a ? 1 : -1; super.begin(); this.ps = g.info.s ?? null; const c = m.c;
    g.hud.task(`${this.T.n} – chặng ${this.k + 1}/${this.T.st.length}`, S.n + (c.pass ? '. Lên dốc giữ ga đều, xuống dốc về L (hoặc số 2) để hãm bằng động cơ.' : '. Chạy đúng tốc độ, giữ làn và quan sát xa.'), ''); g.audio.say('trip_start', true);
  }
  once(k, f) { if (!this.say.has(k)) { this.say.add(k); f(); } }
  update(dt) {
    super.update(dt); const g = this.g, i = g.info, c = g.car, L = g.map.len; if (this.fin) return; if (i.s != null) { if (this.ps != null) { let d = i.s - this.ps; if (d > L / 2) d -= L; if (d < -L / 2) d += L; if (Math.abs(d) < 60) this.done += d * this.dir; } this.ps = i.s; }
    const p = clamp(this.done / this.L, 0, 1), left = Math.max(0, this.L - this.done); this.p = p; g.hud.trip?.(p, this.S.n.split('→').pop().trim(), left); const nx = this.S.wx[this.wi]; if (nx && p >= nx[0]) { this.wi++; g.env.to(nx[1], 16); g.hud.say('Thời tiết đang đổi: ' + WEATHER[nx[1]].name.toLowerCase() + '. ' + TIP(nx[1]), 'info', 7); g.audio.say({ downpour: 'wx_rain', rain: 'wx_rain', storm: 'wx_storm', mist: 'wx_fog', wind: 'wx_wind' }[nx[1]]); }
    if (g.map.c.pass) { const q = g.map.idx(i.s ?? 0), n = g.map.n, dy = (g.map.Y[(q + this.dir * 40 + n) % n] - g.map.Y[q]) / (40 * g.map.st); if (dy < -0.045 && c.v > 5) this.once('down', () => { g.hud.say(c.auto ? 'Bắt đầu xuống dốc dài: nhấn E về L để hãm bằng động cơ, chỉ phanh ngắn trước cua.' : 'Bắt đầu xuống dốc dài: về số 2 để hãm bằng động cơ, chỉ phanh ngắn trước cua.', 'info', 8); g.audio.say('downhill'); }); }
    if (this.done < -120) { this.done = -60; g.hud.say('Bạn đang đi ngược hướng chặng. Quay đầu ở chỗ an toàn hoặc nhấn R.', 'warn', 5); }
    if (left < 260 && left > 0) this.once('near', () => { g.hud.say('Sắp tới điểm dừng. Xi nhan phải, giảm tốc và tấp vào lề.', 'info', 6); g.audio.say('trip_near'); }); if (left <= 0) { this.stopT = (this.stopT || 0) + dt; if (c.v < 0.3 || this.stopT > 16) this.finish(); else if (this.stopT > 0.1) this.once('stop', () => g.hud.say('Đã tới điểm dừng. Dừng hẳn xe để kết thúc chặng.', 'good', 6)); }
  }
  finish() {
    if (this.fin) return; if (this.done < this.L - 5) { this.H?.clear(); return super.finish(); } this.fin = true; const g = this.g, s = this.rules.score, H = this.H?.done || [], hz = H.length ? H.reduce((a, q) => a + q.score, 0) / H.length : 5, star = s >= 90 && hz >= 3.5 ? 3 : s >= 75 ? 2 : 1, D = g.store.data, T = (D.trip ||= {}), A = (T[this.T.id] ||= []); A[this.k] = Math.max(A[this.k] || 0, star);
    g.save('trip_' + this.T.id, { score: s, pass: s >= 75, km: g.car.odo / 1000, err: this.rules.log.map((l) => l.why) }); g.audio.good(); g.audio.say('trip_done', true); const m = new Map(); for (const l of this.rules.log) m.set(l.why, [(m.get(l.why)?.[0] || 0) + 1, l.p, l.tip]); const last = this.k === this.T.st.length - 1, n = this.T.st[this.k + 1];
    g.result({ title: last ? `Hoàn thành hành trình ${this.T.n}` : `Xong chặng: ${this.S.n}`, stars: star, ok: s >= 75, score: s, sub: `${(g.car.odo / 1000).toFixed(1).replace('.', ',')} km · ${fmt(g.modeTime)}${H.length ? ` · ${H.length} tình huống, trung bình ${hz.toFixed(1).replace('.', ',')}/5` : ''}`, rows: [...m].map(([w, [k, p]]) => ['−' + k * p, w, k + ' lần']), tips: [...m.values()].slice(0, 3).map((q) => q[2]), go: n ? { n: 'Chặng tiếp: ' + n.n, o: stage(this.T.id, this.k + 1) } : null });
  }
}
/** Lời nhắc cho từng kiểu thời tiết */
export const TIP = (w) => ({ rain: 'Bật đèn, bật gạt mưa, tăng gấp đôi khoảng cách.', downpour: 'Bật đèn và gạt mưa, giảm tốc, qua chỗ ngập đi thật chậm và đều ga.', storm: 'Giữ chắc vô lăng bằng hai tay, chạy chậm, chú ý cây đổ và chỗ ngập.', mist: 'Bật đèn chiếu gần, giảm tốc để dừng được trong tầm nhìn.', fog: 'Bật đèn chiếu gần, giảm tốc để dừng được trong tầm nhìn.', wind: 'Gió ngang có thể đẩy dạt xe, giữ chắc tay lái nhất là khi ra khỏi chỗ khuất gió.' }[w] || '');
/** tham số app.play cho một chặng */
export function stage(id, k) { const S = trip(id).st[k]; return { map: S.map, weather: S.wx[0][1], mode: 'journey', opt: { trip: id, stage: k, s0: S.a, dir: S.b > S.a ? 1 : -1, wx: S.wx.map((w) => w[1]) } }; }
