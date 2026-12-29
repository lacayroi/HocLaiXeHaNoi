import test from 'node:test'; import assert from 'node:assert/strict'; import { Rules } from '../src/modes/rules.js';
// đường tròn bán kính R, xe chạy theo chiều s tăng; heading 0 nhìn về -z như trong game
const R = 600, LEN = 2 * Math.PI * R; const put = (s, lat) => { const a = s / R, r = R - lat; return { x: r * Math.cos(a), z: -r * Math.sin(a), h: a }; };
const road = { kind: 'road', len: LEN, info(x, z) { const a = (Math.atan2(-z, x) + 2 * Math.PI) % (2 * Math.PI); return { s: a * R, dir: 1, lat: R - Math.hypot(x, z), roadH: a }; } };
const car = (s, lat) => { const p = put(s, lat); return { cx: p.x, cz: p.z, h: p.h }; }, veh = (s, lat, L = 8) => ({ ...put(s, lat), L });
const rules = (v) => new Rules({ map: { ...road, traffic: { v } } }, () => {});
test('trong cua: xe cùng làn phía trước được nhận ra', () => { assert.ok(rules([veh(170, 6.9)]).blocked(car(100, 6.9), 80)); });
test('trong cua: xe khác làn, xe phía sau, xe ở quá xa thì không tính', () => { assert.ok(!rules([veh(170, 3.2)]).blocked(car(100, 6.9), 80)); assert.ok(!rules([veh(70, 6.9)]).blocked(car(100, 6.9), 80)); assert.ok(!rules([veh(230, 6.9)]).blocked(car(100, 6.9), 80)); });
test('qua điểm nối đầu – cuối của đường khép kín vẫn đúng', () => { assert.ok(rules([veh(30, 6.9)]).blocked(car(LEN - 20, 6.9), 80)); });

/** xe chạy thẳng về -z với tốc độ kmh, người đi bộ ở (x, 0) đang đi tới x = to */
function pass({ x, to, kmh = 30, extra = {}, type = 'road' }) {
  const hits = [], p = { x, z: 0, to: [to, 0], ...extra }, g = { map: { peds: { l: [p] }, ground: () => ({ type }) }, time: 0 }, r = new Rules(g, (k) => hits.push(k)), c = { cx: 0, cz: 20, h: 0, kmh }; for (; c.cz > -10; c.cz -= kmh / 3.6 / 30) r.peds(c, {}); return hits.join();
}
test('cắt mặt người đang sang đường thì bị trừ điểm, chỉ một lần', () => { assert.equal(pass({ x: 2, to: -8 }), 'ped'); assert.equal(pass({ x: -2, to: 8 }), 'ped'); });
test('không trừ điểm: người đã đi qua, còn trên vỉa hè, ở xa, xe bò chậm, tình huống chấm riêng', () => {
  assert.equal(pass({ x: 2.5, to: 8 }), ''); assert.equal(pass({ x: 2, to: -8, type: 'walk' }), ''); assert.equal(pass({ x: 5, to: -8 }), ''); assert.equal(pass({ x: 2, to: -8, kmh: 5 }), ''); assert.equal(pass({ x: 2, to: -8, extra: { script: () => {} } }), '');
});
