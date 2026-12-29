import { playerShell } from './actors.js';
import * as THREE from 'three'; import { buildCockpit, drawCluster } from './cockpit.js';
import { GB } from './gb.js';
import { SPEC } from '../core/vehicle.js'; import { carBody } from './carbody.js'; import { textTex } from './textures.js';
/* Trục xe: đầu xe hướng -Z, gốc toạ độ ở tâm mặt đất. */
/** wheel: vẽ bánh; trả về GB (tâm tại 0, trục X) */
export function wheelGeo(r = SPEC.r, w = 0.2, seg = 28) {
  const g = new GB(), RB = '#17181a'; for (const s of [-1, 1]) { g.cyl([0, 0, 0], [s * w * 0.38, 0, 0], r, r, RB, seg, false); g.cyl([s * w * 0.38, 0, 0], [s * w * 0.5, 0, 0], r, r * 0.93, RB, seg, false); g.cyl([s * w * 0.5, 0, 0], [s * w * 0.51, 0, 0], r * 0.93, r * 0.7, '#1c1d1f', seg, false); g.cyl([s * w * 0.51, 0, 0], [s * w * 0.36, 0, 0], r * 0.72, r * 0.66, '#c3c7cb', seg, false); g.cyl([s * w * 0.25, 0, 0], [s * w * 0.3, 0, 0], r * 0.68, r * 0.68, '#26292c', 16);
    for (let i = 0; i < 5; i++) for (const q of [-0.16, 0.16]) { const a = (i / 5) * 6.283, c = Math.cos(a), t = Math.sin(a), c2 = Math.cos(a + q), t2 = Math.sin(a + q); g.cyl([s * w * 0.42, c * r * 0.12, t * r * 0.12], [s * w * 0.44, c2 * r * 0.69, t2 * r * 0.69], r * 0.055, r * 0.05, '#cdd1d5', 5, false); } g.cyl([s * w * 0.36, 0, 0], [s * w * 0.5, 0, 0], r * 0.17, r * 0.13, '#b4b8bc', 10); } return g; }
const big = (model, L, W, H, y, rx = W / 2 - 0.2, fx = W / 2 - 0.35) => ({ model, L, W, H, lamps: [[-rx, y, L / 2 - 0.02], [rx, y, L / 2 - 0.02], [-fx, y - 0.05, -L / 2 + 0.1], [fx, y - 0.05, -L / 2 + 0.1]] });
/** kích thước thật (m) của từng mẫu xe con, W không tính gương */
export const CARS = { ek: { L: 3.6, W: 1.58, H: 1.61 }, altima: { L: 4.62, W: 1.72, H: 1.42 }, tucson: { L: 4.45, W: 1.82, H: 1.63 }, hrv: { L: 4.33, W: 1.79, H: 1.6 }, fortuner: { L: 4.78, W: 1.86, H: 1.84 } };
export const TYPES = {};
export function vehicleTypes() {
  if (TYPES.sedan) return TYPES; const any = (...m) => ({ models: m, model: m[0], ...CARS[m[0]] });
  TYPES.sedan = any('altima'); TYPES.hatch = any('ek'); TYPES.suv = any('tucson', 'hrv', 'fortuner'); TYPES.taxi = { ...any('ek', 'altima'), sign: true };
  TYPES.bus = big('busk', 11, 2.5, 3.1, 0.9, 1.05, 0.95); TYPES.truck = big('lorry', 6.7, 2.15, 3.25, 0.78, 0.8, 0.74); TYPES.container = big('container', 13, 2.5, 3.85, 0.8, 1.05, 0.9); TYPES.ambu = big('ambu', 5.05, 2.1, 2.7, 0.75, 0.9, 0.8);
  for (const k of ['wave', 'scooter', 'ship', 'duo']) TYPES[k] = { S: true, W: 0.72, L: 1.85, H: 1.75 }; TYPES.cyc = { S: true, W: 0.6, L: 1.75, H: 1.75, slow: 13 }; return TYPES;
}
export const PAINTS = { sedan: ['#e9e9e6', '#17181a', '#8a8f95', '#7b1518', '#1d3557', '#c9c5b8'], hatch: ['#d7282f', '#f0efe9', '#e2b32a', '#3b7dbd', '#9ca3a8'], suv: ['#f1f1ee', '#1c1d20', '#59606a', '#2d3b33', '#73201f'], taxi: ['#1fb5a0', '#1fb5a0', '#f2f3f0', '#18a34a'], bus: ['#c62828', '#1a8a4a', '#e2572b'], truck: ['#2a5caa', '#e8e8e4', '#b93a2a', '#e0a526'], container: ['#a83a2a', '#24608f', '#2f7a4c', '#c98c2a'], wave: ['#c4252b', '#1c1d20', '#2d5da8', '#e5e5e0'], scooter: ['#efefec', '#b32630', '#1f2023', '#6e8fa8', '#d9c9a4'], ship: ['#1c1d20', '#b32630'], duo: ['#efefec', '#244a86', '#a9242c'], cyc: ['#2d5d4a', '#1d3b63', '#7b1f24', '#d8d8d4'], ambu: ['#ffffff'] };
export const SHIRTS = ['#e8e4da', '#3b6ea5', '#b7432f', '#2c2f36', '#6f8f5b', '#d8a13a', '#8e5a8a', '#4a7d8c', '#c9c9c9', '#f0f0ee'];

/** mặt gương bo góc (UV lật ngang như gương thật); có depth thì là vỏ gương */
export function mirrorGeo(W, H, r, depth = 0) { const s = new THREE.Shape(), x = W / 2, y = H / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); if (depth) return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }); const g = new THREE.ShapeGeometry(s, 6), p = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.5 - p.getX(k) / W, 0.5 + p.getY(k) / H); return g; }
/** Xe của người học: vỏ ngoài + buồng lái + gương + đồng hồ */
export class PlayerCar {
  constructor(color = '#f4f4f0') {
    const g = this.group = new THREE.Group(); this.body = new THREE.Group(); g.add(this.body); const o = carBody({ fine: true }), vc = { vertexColors: true }; this.o = o;
    this.paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide }); const dark = new THREE.MeshStandardMaterial({ ...vc, roughness: 0.35, side: THREE.DoubleSide }); const add = (b, m, sh = true) => { const x = new THREE.Mesh(b.geo(), m); x.castShadow = sh; x.receiveShadow = true; this.body.add(x); return x; };
    this.shell = add(o.P, this.paint); this.det = add(o.F, dark); this.dark = dark;
    // nắp capô riêng cho góc nhìn trong xe (vỏ ngoài khi đó chỉ còn đổ bóng)
    const hp = this.paint.clone(); hp.color = this.paint.color; hp.side = THREE.FrontSide; this.hood = new THREE.Mesh(o.hood.geo(), hp); this.hood.receiveShadow = true; this.hood.visible = false; this.body.add(this.hood);
    const hw = SPEC.W / 2; this.glass = new THREE.Mesh(o.G.geo(), new THREE.MeshPhysicalMaterial({ color: 0x0c151a, roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.9 })); this.body.add(this.glass);
    // chữ TẬP LÁI trên nóc
    this.roofSign = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.17, 0.14), (() => { const b = new THREE.MeshStandardMaterial({ color: '#1b5fb0', roughness: 0.5 }), t = new THREE.MeshStandardMaterial({ map: textTex(['TẬP LÁI'], { w: 512, h: 140, bg: '#1b5fb0', border: false, size: 104 }), roughness: 0.5 }); return [b, b, b, b, t, t]; })()); this.roofSign.position.set(0, SPEC.H + 0.09, 0.05); this.body.add(this.roofSign); this.signs = [];
    this.wheels = []; const wg = wheelGeo().geo(), wm = new THREE.MeshStandardMaterial({ ...vc, roughness: 0.5, metalness: 0.2 }); for (const [x, z] of [[-1, o.fa], [1, o.fa], [-1, o.ra], [1, o.ra]]) { const p = new THREE.Group(), m = new THREE.Mesh(wg, wm); m.castShadow = true; p.add(m); p.position.set(x * (hw - 0.125), SPEC.r, z); g.add(p); this.wheels.push(p); }
    const L = SPEC.L / 2, lamp = (k, s, c) => { const m = new THREE.Mesh(o.lens(k, s).geo(), new THREE.MeshBasicMaterial({ color: c, toneMapped: false, side: THREE.DoubleSide })); m.visible = false; this.body.add(m); return m; }, two = (k, c) => [lamp(k, -1, c), lamp(k, 1, c)];
    this.lamps = { brake: two('brake', '#ff1a10'), left: [lamp('turnR', -1, '#ff9a10'), lamp('turnF', -1, '#ff9a10')], right: [lamp('turnR', 1, '#ff9a10'), lamp('turnF', 1, '#ff9a10')], rev: two('rev', '#ffffff'), head: two('head', '#fffbe8') };
    this.spot = new THREE.SpotLight('#fff3d6', 0, 75, 0.52, 0.65, 1.1); this.spot.position.set(0, 0.75, -L + 0.1); this.spot.target.position.set(0.4, -0.6, -L - 16); g.add(this.spot, this.spot.target); this.ext = playerShell(o.fa, o.ra, SPEC.r); this.body.add(this.ext.body); for (const w of this.ext.wheels) g.add(w); this.roofSign.position.y = 1.5; this.interior(); g.matrixAutoUpdate = true;
  }
  interior() { buildCockpit(this, mirrorGeo); const L = []; this.inside.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.renderOrder = -5; L.push(o); } }); /* nội thất vẽ trước để che bớt cảnh ngoài */
    const z = [0, 1, 2].map((side) => new THREE.MeshBasicMaterial({ colorWrite: false, side })); for (const o of L) { if ((o.geometry.index?.count || o.geometry.attributes.position.count) < 600) continue; const p = new THREE.Mesh(o.geometry, z[o.material.side]); p.renderOrder = -6; p.matrixAutoUpdate = false; o.add(p); o.material.polygonOffset = true; o.material.polygonOffsetFactor = o.material.polygonOffsetUnits = -1; } /* ghi độ sâu trước: mỗi điểm ảnh nội thất chỉ tô màu một lần */ }
  drawGauges(car, blink) { drawCluster(this, car, blink); }
  /** góc nhìn trong xe thì ẩn kính tối bên ngoài */
  solid(on) { const n = (this.none ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); /* vỏ chỉ còn đổ bóng: dùng vật liệu rỗng cho nhẹ */ this.shell.material = on ? this.paint : n; this.det.material = on ? this.dark : n; this.hood.visible = !on; }
  setView(inside) { this.solid(!inside); this.inside.visible = inside; this.glass.visible = false; this.roofSign.visible = !inside; this.shell.visible = this.det.visible = inside; this.ext.body.visible = !inside; for (const w of this.wheels) w.visible = inside; for (const w of this.ext.wheels) w.visible = !inside; this.out = !inside; }
  update(car, y, pitch, roll, blink) {
    const g = this.group, h = car.h; g.position.set(car.cx, y, car.cz); g.rotation.set(0, h, 0, 'YXZ'); g.rotation.x = pitch; g.rotation.z = roll; const b = this.body; b.rotation.x = car.pitch; b.rotation.z = car.roll; for (const W of [this.wheels, this.ext.wheels]) W.forEach((w, i) => { w.rotation.y = i < 2 ? -car.steer * SPEC.maxSteer : 0; w.children[0].rotation.x = -car.wheelRot; }); this.spin.rotation.z = -car.steer * Math.PI * 2.6;
    const l = this.lamps, on = (a, v) => a.forEach((m) => (m.visible = v && !this.out)); { const e = this.ext.body, L = blink && (car.signal < 0 || car.hazard), R = blink && (car.signal > 0 || car.hazard); e.geometry.attributes.iL.setXYZW(0, car.brake > 0.04 ? 1 : car.gear < 0 ? -1 : car.lights ? 0.35 : 0, L ? 1 : 0, R ? 1 : 0, car.lights ? 1.1 : 0); e.geometry.attributes.iL.needsUpdate = true; e.setColorAt(0, this.paint.color); e.instanceColor.needsUpdate = true; } on(l.brake, car.brake > 0.04); on(l.left, blink && (car.signal < 0 || car.hazard)); on(l.right, blink && (car.signal > 0 || car.hazard)); on(l.rev, car.gear < 0); on(l.head, car.lights); this.spot.intensity = car.lights ? 260 : 0; /* luôn để đèn trong cảnh: đổi số đèn là phải dịch lại toàn bộ shader */
  }
}
