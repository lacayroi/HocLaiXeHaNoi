import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { findPath, profile, checkPath } from '../src/world/routegen.js'; import { TRIPS } from '../src/modes/trips.js';
// đọc thông số hình học thẳng từ routes.js (không nạp three.js)
const src = readFileSync(new URL('../src/world/routes.js', import.meta.url), 'utf8'), R = {}; for (const m of src.matchAll(/^  (\w+): \{ \.\.\.(\w+), name: '([^']+)'.*?gen: (\{[^}]+\}), prof: (\{[^}]+\})/gm)) R[m[1]] = { cls: m[2], name: m[3], gen: Function('return ' + m[4])(), prof: Function('return ' + m[5])() };
test('đủ tuyến đường', () => assert.ok(Object.keys(R).length >= 17, Object.keys(R).join()));
for (const [id, r] of Object.entries(R)) test('hình học tuyến ' + r.name, () => {
  const q = findPath({ ...r.gen, seed: id.length * 7 + 3 }, r.gen.minR, r.gen.minD); assert.ok(!q.bad, `bán kính ${q.R.toFixed(0)} m, khoảng cách ${q.D.toFixed(0)} m`); const c = checkPath(q.P); assert.ok(c.R > 13);
  const Y = profile({ ...r.prof, len: r.gen.len, seed: q.seed }); let g = 0; for (let t = 0; t < 1; t += 0.002) g = Math.max(g, Math.abs(Y(t + 0.002) - Y(t)) / (0.002 * r.gen.len)); assert.ok(g < 0.125, 'dốc nhất ' + (g * 100).toFixed(1) + '%'); assert.ok(Math.abs(Y(0) - Y(0.9999)) < 1, 'khép kín cao độ');
});
test('hành trình trỏ tới tuyến có thật, chặng đủ dài', () => { for (const T of TRIPS) for (const s of T.st) { assert.ok(R[s.map] || s.map === 'de', T.id + ' ' + s.map); if (R[s.map]) assert.ok(Math.abs(s.b - s.a) * R[s.map].gen.len > 1800, T.id + ' ' + s.n); assert.equal(s.wx[0][0], 0); } });
