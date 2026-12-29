import * as THREE from 'three'; import { STREET } from './streetlist.js'; import { HAVE } from './proj.js';
/** Kho ảnh chụp (CC0) nạp một lần lúc mở game */
const IMG = {}, TX = {}; export const MODELS = {}; const MD = ['xride', 'ev', 'vespa', 'lx', 'moped', 'ambu', 'busk', 'lorry', 'kamaz', 'dog', 'cow', 'ek', 'altima', 'tucson', 'hrv', 'fortuner']; export let LM = {}; export let TREES = null, HN = {};
const LIST = ['road', 'road_n', 'walk', 'walk_n', 'grass', 'grass_n', 'rice', 'wall', 'wall_n', 'roof', 'roof_n', 'bark', 'bark_n', 'leather_n', 'shutter', 'fc_001', 'fc_005', 'fc_006', 'fc_018a', 'hn_up'].map((n) => n + '.jpg').concat(STREET.map((n) => n + '.jpg'), ['jac', 'red', 'small', 'bush', 'grass'].map((n) => 'leaf_' + n + '.webp'), ['lm.webp']);
export async function loadAssets() {
  const one = async (f) => { const i = new Image(); i.src = 'tex/' + f; await i.decode(); IMG[f.replace(/\.\w+$/, '')] = i; };
  const pic = async (n) => { const i = new Image(); i.src = 'models/' + n + '.webp'; await i.decode(); IMG['b_' + n] = i; }, mdl = async (n) => { const [json, bin] = await Promise.all([fetch(`models/${n}.json`).then((r) => r.json()), fetch(`models/${n}.bin`).then((r) => r.arrayBuffer())]); MODELS[n] = { json, bin }; };
  await Promise.all([mdl('people'), mdl('bikes'), ...MD.flatMap((n) => [pic(n), pic(n + '_m')]), ...HAVE.map((n) => pic('p_' + n)), ...LIST.map(one), fetch('tex/trees.json').then((r) => r.json()).then((j) => { TREES = j; }), fetch('tex/hn.json').then((r) => r.json()).then((j) => { HN = j; }), fetch('tex/lm.json').then((r) => r.json()).then((j) => { LM = j; })]);
}
/** Ảnh chỉ nạp khi bản đồ cần (trời, núi xa, địa hình, cây, mặt nhà); bỏ ảnh không còn dùng để tiết kiệm bộ nhớ */
const lazy = new Set(), EXT = (n) => (/^(tree|shrub|ridge)_/.test(n) ? '.webp' : '.jpg');
export const has = (n) => !!IMG[n];
export async function need(names, drop = true) {
  const want = new Set(names); if (drop) for (const n of [...lazy]) if (!want.has(n)) { TX[n]?.dispose(); delete TX[n]; delete IMG[n]; delete MEAN[n]; lazy.delete(n); }
  await Promise.all([...want].filter((n) => !IMG[n]).map(async (n) => { const i = new Image(); i.src = 'tex/' + n + EXT(n); try { await i.decode(); } catch { throw new Error('không nạp được ảnh ' + n); } IMG[n] = i; lazy.add(n); }));
}
/** độ sáng tuyến tính trung bình của ảnh, dùng để cân màu khi trộn nhiều tỉ lệ */
const MEAN = {}; export function mean(n) { if (MEAN[n]) return MEAN[n]; const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img(n), 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s += (d[i + k] / 255) ** 2.2; return (MEAN[n] = s / 768); }
export const img = (n) => { const i = IMG[n]; if (!i) throw new Error('thiếu ảnh ' + n); return i; };
/** ảnh → texture; tên kết thúc _n là pháp tuyến (không sRGB) */
export function photo(n, { rep = true, aniso = 8, mip = true } = {}) { if (TX[n]) return TX[n]; const t = new THREE.Texture(img(n)); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (!n.endsWith('_n')) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.needsUpdate = true; return (TX[n] = t); }
