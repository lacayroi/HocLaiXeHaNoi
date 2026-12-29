import * as THREE from 'three';
import { rng } from '../core/util.js'; import { GB } from './gb.js'; import { cutMat } from './materials.js'; import { has } from './assets.js';
/** Cây ảnh chụp dạng tấm bắt chéo: [chiều cao m, tỉ lệ rộng/cao, bán kính thân, số tấm, tầm hiện m] */
export const CUT = {
  tree_pine1: [21, 1, 0.3, 2, 900], tree_pine2: [12, 1, 0.25, 2, 700], tree_samu: [16, 1, 0.3, 2, 900], tree_bamboo: [11, 1, 1.1, 2, 700], tree_jungle1: [22, 1, 0.5, 2, 900], tree_jungle2: [13, 1, 0.45, 2, 900], tree_jungle3: [11, 1, 0.4, 2, 700], tree_banana: [5, 1, 0.5, 2, 380], tree_coconut: [13, 1, 0.2, 2, 700], tree_areca: [10, 1, 0.12, 2, 520], tree_rubber: [16, 1, 0.2, 2, 700], tree_coffee: [2.8, 1, 0, 2, 320], tree_nipa: [8, 1, 0, 2, 520], tree_casuarina: [15, 1, 0.25, 2, 800], tree_peach: [5, 1, 0.15, 2, 420], shrub_fern: [2.7, 1, 0, 2, 190], shrub_reed: [3.6, 1, 0, 2, 240],
};
/** nửa bề rộng tán, dùng để chừa mặt đường */
export const spread = (k, s = 1) => CUT[k][0] * CUT[k][1] * 0.42 * s;
const geos = {};
function cross(k) {
  if (geos[k]) return geos[k]; const [H, a, , n] = CUT[k], g = new GB(), w = (H * a) / 2; for (let q = 0; q < n; q++) { const t = (q / n) * Math.PI + 0.3, c = Math.cos(t), s = Math.sin(t), nx = s * 0.25, nz = -c * 0.25, R = 3; for (let j = 0; j < R; j++) { const y0 = (j / R) * H, y1 = ((j + 1) / R) * H, k0 = 0.66 + 0.34 * (j / R); g.quad([-c * w, y0 - H * 0.012, -s * w], [c * w, y0 - H * 0.012, s * w], [c * w, y1 - H * 0.012, s * w], [-c * w, y1 - H * 0.012, -s * w], [k0, k0, k0], [0, j / R, 1, (j + 1) / R], [nx, 0.95, nz]); } }
  const o = g.geo(); o.userData.keep = true; return (geos[k] = o);
}
export class Flora {
  constructor() { this.l = {}; }
  add(k, x, y, z, s = 1, r = 0) { (this.l[k] ||= []).push([x, y, z, s, r]); }
  get count() { return Object.values(this.l).reduce((s, a) => s + a.length, 0); }
  build(group, colliders, cell = 190) {
    const d = new THREE.Object3D(), c = new THREE.Color(), r = rng(17);
    for (const [k, arr] of Object.entries(this.l)) {
      if (!has(k)) continue; const [H, , trunk, , far] = CUT[k], cells = new Map(); for (const t of arr) { const q = Math.floor(t[0] / cell) + '|' + Math.floor(t[2] / cell); (cells.get(q) || cells.set(q, []).get(q)).push(t); }
      for (const list of cells.values()) { const im = new THREE.InstancedMesh(cross(k), cutMat(k), list.length); list.forEach((t, i) => { d.position.set(t[0], t[1], t[2]); d.rotation.set(0, t[4] || r() * 6.28, 0); d.scale.set(t[3] * r.range(0.9, 1.1), t[3], t[3] * r.range(0.9, 1.1)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); const q = r.range(0.64, 0.9); im.setColorAt(i, c.setRGB(q * r.range(0.94, 1.08), q, q * 0.9)); }); im.castShadow = H > 2; im.receiveShadow = false; im.computeBoundingSphere(); im.userData.lod = far; group.add(im); }
      if (trunk) for (const t of arr) colliders?.add({ x: t[0], z: t[2], r: trunk * t[3], kind: 'cây' });
    }
  }
}
