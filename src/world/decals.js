import * as THREE from 'three';
/* Vệt áp sát mặt đường, vẽ gộp: bóng tiếp đất dưới gầm xe và vũng sáng đèn xe ban đêm */
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = 255 * Math.max(0, Math.min(1, f((i + 0.5) / w * 2 - 1, (j + 0.5) / h * 2 - 1))); } g.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); };
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let T = null;
const tex = () => (T ||= {
  shade: canvas(64, 64, (x, y) => (1 - sm(0.35, 1, Math.abs(x))) * (1 - sm(0.55, 1, Math.abs(y)))),
  /* chùm đèn: hẹp ở đầu xe (y = 1), loe và nhạt dần ra xa */
  beam: canvas(64, 128, (x, y) => { const d = (1 - y) / 2, w = 0.34 + 0.6 * d; return (1 - sm(w * 0.35, w, Math.abs(x))) * sm(0, 0.1, d) * (1 - sm(0.12, 1, d)) ** 1.4; }),
});
const D = new THREE.Object3D(), M = new THREE.Matrix4(), C = new THREE.Color();
export class Decals {
  constructor(group, max = 260) {
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), t = tex(), o = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 };
    const mk = (m, n) => { const i = new THREE.InstancedMesh(geo, m, n); i.setColorAt(0, C.set('#fff')); i.count = 0; i.frustumCulled = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); i.instanceColor.setUsage(THREE.DynamicDrawUsage); group.add(i); return i; };
    this.shade = mk(new THREE.MeshBasicMaterial({ ...o, map: t.shade, color: '#000', opacity: 0.62 }), max); this.shade.renderOrder = 7;
    this.beam = mk(new THREE.MeshBasicMaterial({ ...o, map: t.beam, blending: THREE.AdditiveBlending, fog: false }), max); this.beam.renderOrder = 8;
  }
  begin() { this.shade.count = this.beam.count = 0; }
  put(i, m, x, z, w, l, y) { if (i.count >= i.instanceMatrix.count) return -1; D.position.set(x, y, z); D.scale.set(w, 1, l); D.updateMatrix(); i.setMatrixAt(i.count, M.multiplyMatrices(m, D.matrix)); return i.count++; }
  /** bóng dưới gầm: m = ma trận đặt xe */
  under(m, W, L) { const n = this.put(this.shade, m, 0, 0, W * 1.32, L * 1.12, 0.03); if (n >= 0) this.shade.setColorAt(n, C.set('#fff')); }
  /** vũng sáng: front > 0 rọi về trước, ngược lại là ánh đỏ phía sau; k = độ sáng */
  light(m, z, w, l, color, k) { const n = this.put(this.beam, m, 0, z, w, l, 0.045); if (n >= 0) this.beam.setColorAt(n, C.set(color).multiplyScalar(k)); }
  end() { for (const i of [this.shade, this.beam]) { i.visible = i.count > 0; if (!i.visible) continue; for (const a of [i.instanceMatrix, i.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, i.count * a.itemSize); a.needsUpdate = true; } } }
}
