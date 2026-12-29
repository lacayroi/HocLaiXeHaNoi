export class Signal { // 2 pha: trục 0 / trục 1
  constructor(g = 15, y = 3, r = 1.5, t0 = 0) { Object.assign(this, { g, y, r, t: t0 }); this.C = 2 * (g + y + r); }
  step(dt) { this.t = (this.t + dt) % this.C; }
  get(ax) { const h = this.C / 2, t = (this.t + (ax ? h : 0)) % this.C; return t < this.g ? { c: 'g', left: this.g - t } : t < this.g + this.y ? { c: 'y', left: this.g + this.y - t } : { c: 'r', left: this.C - t }; }
}
