import { clamp } from './util.js';
import VOICE from '../../public/voice/index.json';
/** Âm thanh tổng hợp bằng WebAudio + giọng đọc tiếng Việt thu sẵn (offline) */
export class Audio2 {
  constructor(settings) { this.s = settings; this.q = []; this.cache = {}; this.last = {}; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; } let c; try { c = this.ctx = new AudioContext(); } catch { return; }
    this.master = c.createGain(); this.master.connect(c.destination); this.fx = c.createGain(); this.fx.connect(this.master); this.vo = c.createGain(); this.vo.connect(this.master); this.volume();
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
    const g = (v = 0) => { const x = c.createGain(); x.gain.value = v; return x; }; this.eng = g(); const lp = this.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(this.eng); this.eng.connect(this.fx);
    this.osc = [[1, 0.5, 'sawtooth'], [0.5, 0.45, 'triangle'], [2, 0.12, 'square'], [1.5, 0.12, 'sawtooth']].map(([k, a, t]) => { const o = c.createOscillator(); o.type = t; const q = g(a); o.connect(q); q.connect(lp); o.start(); return [o, k]; });
    const loop = (type, f, Q) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; const a = g(); s.connect(b); b.connect(a); a.connect(this.fx); s.start(); return [a, b]; };
    [this.wind] = loop('lowpass', 420, 0.3); [this.skid, this.skidF] = loop('bandpass', 1100, 5); [this.rain] = loop('highpass', 2600, 0.2); [this.city] = loop('lowpass', 160, 0.5);
    this.hornG = g(); this.hornG.connect(this.fx); for (const f of [415, 523]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 2100; o.connect(b); b.connect(this.hornG); o.start(); }
  }
  volume() { if (!this.ctx) return; this.master.gain.value = this.s.vol ?? 0.7; this.vo.gain.value = this.s.voice === false ? 0 : 1.5; }
  set(p, v, t = 0.05) { p.setTargetAtTime(v, this.ctx.currentTime, t); }
  frame(car, w, on) {
    if (!this.ctx) return; if (!on && this.sir) this.set(this.sir[1].gain, 0); const f = Math.max(car.rpm, 1) / 30; for (const [o, k] of this.osc) this.set(o.frequency, f * k, 0.03);
    this.set(this.eng.gain, on && car.we > 15 ? 0.05 + 0.1 * car.throttle + car.rpm / 90000 : 0); this.set(this.lp.frequency, 260 + car.rpm * 0.16 + car.throttle * 900);
    this.set(this.wind.gain, on ? clamp(car.kmh / 130, 0, 1) ** 1.5 * 0.35 + clamp((w.wind || 0) / 30, 0, 1) ** 1.6 * 0.6 : 0); this.set(this.skid.gain, on ? clamp(car.slip * 1.6 + (car.abs ? 0.12 : 0), 0, 0.3) : 0);
    this.set(this.rain.gain, on ? 0.055 * Math.min(2.6, +w.rain || 0) : 0, 0.3); this.set(this.city.gain, on && w.city ? 0.22 : 0, 0.3); this.set(this.hornG.gain, on && car.horn ? 0.12 : 0, 0.01);
  }
  /** còi hú xe cấp cứu; k 0..1 theo khoảng cách */
  siren(k) { if (!this.ctx) return; const c = this.ctx; if (!this.sir) { if (!k) return; const o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; b.type = 'lowpass'; b.frequency.value = 1700; g.gain.value = 0; o.connect(b); b.connect(g); g.connect(this.fx); o.start(); this.sir = [o, g]; } const [o, g] = this.sir, t = c.currentTime; o.frequency.setTargetAtTime(t % 1.1 < 0.55 ? 960 : 720, t, 0.02); this.set(g.gain, k * 0.2, 0.08); }
  tone(f, d = 0.12, v = 0.12, type = 'sine', at = 0) { if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + d); }
  burst(d, v, f = 900) { if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'lowpass'; b.frequency.value = f; g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0005, c.currentTime + d); s.connect(b); b.connect(g); g.connect(this.fx); s.start(0, Math.random()); s.stop(c.currentTime + d); }
  thunder(k = 0.6) { this.burst(2.8, 0.35 + 0.5 * k, 140); this.burst(1.2, 0.25 * k, 420); }
  tick(hi) { this.burst(0.03, 0.25, hi ? 3000 : 1800); }
  good() { this.tone(660, 0.15); this.tone(990, 0.25, 0.12, 'sine', 0.12); }
  bad() { this.tone(220, 0.28, 0.2, 'square'); }
  alarm() { for (let i = 0; i < 4; i++) this.tone(i % 2 ? 880 : 1180, 0.16, 0.22, 'square', i * 0.17); }
  crash(v) { this.burst(0.5, clamp(v / 9, 0.15, 0.9)); this.burst(0.15, 0.4, 5000); }
  /** đọc một câu đã thu sẵn theo khoá; prio = ngắt câu đang đọc */
  say(key, prio = false, gap = 4) {
    if (!VOICE[key] || this.s.voice === false || !this.ctx) return; const now = performance.now() / 1000; if (now - (this.last[key] ?? -99) < gap) return; this.last[key] = now;
    if (prio) { this.q = []; try { this.cur?.stop(); } catch {} this.cur = null; } if (this.q.length < 3) this.q.push(key); this.pump();
  }
  async pump() {
    if (this.cur || !this.q.length) return; const k = this.q.shift(); this.cur = { stop() {} }; const me = this.cur;
    try { const b = (this.cache[k] ||= await fetch('voice/' + k + '.ogg').then((r) => r.arrayBuffer()).then((a) => this.ctx.decodeAudioData(a))); if (this.cur !== me) return; const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.vo); s.onended = () => { if (this.cur === s) { this.cur = null; this.pump(); } }; this.cur = s; s.start(); } catch { this.cur = null; }
  }
  hush() { this.q = []; try { this.cur?.stop(); } catch {} this.cur = null; }
}
