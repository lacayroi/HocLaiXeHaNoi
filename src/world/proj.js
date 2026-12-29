/* Ảnh chụp chiếu thẳng lên lưới: mỗi mẫu có một tờ 1536×1024 (tools/art/proj.py) gồm hông trái ở nửa trên, đầu và đuôi ở nửa dưới.
   s = điểm ảnh/mét, z = tâm theo chiều dọc. Đổi số ở đây phải khớp với tờ mẫu do tools/art/guide.py dựng. */
export const PROJ = { altima: [311.98631, 0.00169], tucson: [288.82061, 0], hrv: [283.7293, 0.00162], fortuner: [253.21698, 0], ek: [292.59485, 0.00022], lorry: [144.32963, 0], kamaz: [167.08429, 0], busk: [131.01255, -0.00076], ev: [373.09162, -0.00012], moped: [407.55648, -0.00009] };
/** trang phục vẽ sẵn của từng nhân vật (man, woman, old, kid): t = áo nhuộm màu được, k = áo dài tay */
export const OUTFIT = [[{ t: 1 }, {}, { t: 1, k: 1 }, { k: 1 }], [{ t: 1 }, {}, { t: 1, k: 1 }, { k: 1 }], [{ t: 1 }, {}, { k: 1 }, { k: 1 }], [{ t: 1 }, {}, { t: 1, k: 1 }, {}]];
/** mẫu đã có ảnh chiếu */
export const HAVE = ['altima', 'tucson', 'hrv', 'fortuner', 'ek', 'lorry', 'kamaz', 'busk', 'ev', 'moped', 'man', 'woman', 'old', 'kid'];
/** ô biển số trên tờ ảnh: [tâm x, tâm y, rộng, cao] của đầu rồi đuôi (điểm ảnh) */
export const PLATE = { altima: [384, 854, 156, 30, 1152, 757, 128, 54], tucson: [384.5, 875.5, 148, 33, 1152.5, 792, 148, 34], hrv: [384, 900, 150, 32, 1152.5, 743.5, 132, 42], fortuner: [383.5, 858, 132, 34, 1152, 739.5, 136, 42], ek: [317.5, 873.5, 99, 53, 1152.5, 856, 97, 50], busk: [393.5, 935.5, 77, 23, -99, -99, 1, 1], lorry: [384, 891, 100, 28, 1153, 872.5, 68, 25], kamaz: [383.5, 872.5, 93, 24, 1151.5, 859.5, 92, 28] };
/** GLSL: màu chiếu cho xe; hướng nhìn chọn theo pháp tuyến gốc, mặt ngửa (nóc, nắp máy) giữ màu sơn trơn. a = phần lấy từ ảnh, pjT = phần được nhuộm màu xe, pjN = ô biển số */
export const carGLSL = (k) => {
  const [s, z] = PROJ[k].map((n) => n.toFixed(5)), B = PLATE[k], f = (n) => n.toFixed(5), rect = (o) => `vec4(${f((B[o] - B[o + 2] / 2) / 1536)}, ${f((B[o + 1] - B[o + 3] / 2) / 1024)}, ${f(1536 / B[o + 2])}, ${f(1024 / B[o + 3])})`, long = (o) => (B[o + 2] / B[o + 3] > 2.6 ? 1 : 0);
  return `
uniform sampler2D uP, uB; varying vec3 vR; varying vec3 vRN; float pjT; vec3 pjN;
vec4 projCar(){ vec3 n = normalize(vRN), a = abs(n); vec2 S = vec2((vR.z - (${z})) * ${s} + 768., 490. - vR.y * ${s}) / vec2(1536., 1024.);
 bool fr = n.z < 0.; vec2 E = vec2(fr ? 384. - vR.x * ${s} : 1152. + vR.x * ${s}, 1002. - vR.y * ${s}) / vec2(1536., 1024.), gx = vec2(dFdx(vR.x), dFdy(vR.x)) * ${s} / 1536. * (fr ? -1. : 1.), gy = -vec2(dFdx(vR.y), dFdy(vR.y)) * ${s} / 1024.;
 vec4 cs = texture2D(uP, S), ce = textureGrad(uP, E, vec2(gx.x, gy.x), vec2(gx.y, gy.y)); float w = smoothstep(.42, .58, a.z / (a.x + a.z + 1e-4));${k === 'busk' ? ' w *= step(.56, length(vec2(vR.z + 3.14, vR.y - .49)));' : ''} vec4 c = mix(cs, ce, w); pjT = clamp(c.a * 2. - 1., 0., 1.); pjN = vec3(0.);
 ${B ? `vec4 r = fr ? ${rect(0)} : ${rect(4)}; vec2 q = (E - r.xy) * r.zw; if (w > .5 && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) pjN = vec3(q, fr ? ${1 + long(0)}. : ${1 + long(4)}.);` : ''}
 return vec4(c.rgb, 1. - smoothstep(.8, .93, a.y)); }
vec3 paintProj(vec3 base, vec3 car, float pk){ vec4 j = projCar(); vec3 c = mix(base, mix(j.rgb, j.rgb / .66 * car, pk * pjT), j.a); if (pjN.z > .5) { float id = floor(fract(sin(dot(car, vec3(12.99, 78.23, 37.7))) * 4375.85) * 16.); vec2 g = (vec2(mod(id, 4.), floor(id / 4.)) + pjN.xy) / 4.; c = textureLod(uB, pjN.z > 1.5 ? vec2(g.x, g.y / 3.) : vec2(g.x, (1. + 2. * g.y) / 3.), clamp(log2(length(vec2(dFdx(vR.y), dFdy(vR.y))) * 700.), 0., 5.)).rgb; pjT = 0.; } return c; }
`;
};
/** tờ biển số vẽ bằng canvas: 16 biển dài + 16 biển vuông, số bắt đầu bằng 000 để không trùng xe thật */
export function plates() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 768; const g = c.getContext('2d'), L = 'ABCDEFGHKLMN'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 16; i++) for (const q of [0, 1]) { const w = 256, h = q ? 128 : 64, x = (i % 4) * w, y = (q ? 256 : 0) + (i >> 2) * h, a = [29, 30, 98, 99, 88, 36, 15, 14][i % 8] + L[i % 12], n = '000.' + String(10 + ((i * 37) % 89)); g.fillStyle = '#f1f1ec'; g.fillRect(x, y, w, h); g.strokeStyle = '#16181a'; g.lineWidth = 4; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.fillStyle = '#15171a'; g.font = '700 46px "Barlow Condensed", "Arial Narrow", sans-serif'; if (q) { g.font = '700 58px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText(a, x + w / 2, y + 36, 200); g.fillText(n, x + w / 2, y + 92, 216); } else g.fillText(a + ' - ' + n, x + w / 2, y + 34, 226); }
  return c;
}
