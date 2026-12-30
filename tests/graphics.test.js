import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { animCockpit } from '../src/world/cockpit.js';
import { Post } from '../src/world/post.js';

test('Bật tắt độ sâu và chuyển giữa các góc nhìn', () => {
  const post = new Post(null);
  post.size(1200, 800);
  const cam = new THREE.PerspectiveCamera(60, 1.5, .08, 6500);
  post.depthEnabled = true;
  const depth = post.rt.depthTexture;
  assert.equal(depth.image.width, 1200);
  assert.equal(depth.image.height, 800);
  for (const near of [.08, .3, 1]) {
    cam.near = near;
    cam.updateProjectionMatrix();
    post.camera(cam, post.rt, 1);
    const { clipRange, viewSlope } = post.depth;
    const point = new THREE.Vector3(1, 2, -15).project(cam);
    const distance = clipRange.value.x / (1 - (point.z + 1) * .5 * clipRange.value.y);
    assert.ok(Math.abs(distance - 15) < .001);
    assert.ok(Math.abs(distance * point.x * viewSlope.value.x - 1) < .001);
    assert.ok(Math.abs(distance * point.y * viewSlope.value.y - 2) < .001);
  }
  post.camera(cam, post.rt, .55);
  assert.equal(post.depth.detail.value, 0);
  post.depthEnabled = false;
  post.camera(cam, post.rt, 1);
  assert.equal(post.depth.sceneDepth.value, null);
  assert.equal(post.depth.detail.value, 0);
});

test('Cần gạt về chân kính khi tắt và không giữ vệt quét từ lượt lái trước', () => {
  const values = Object.fromEntries(['phase', 'cycles', 'parked', 'rain', 't'].map(k => [k, { value: 0 }]));
  const env = { now: { n: { rain: 1 } }, scene: { fog: { color: new THREE.Color() } } };
  let sweep;
  const obj = () => new THREE.Object3D();
  const pc = {
    lever: obj(), hbrake: obj(), stalks: [obj(), obj()],
    wu: { ...values, lite: { value: new THREE.Color() } },
    wipers: [v => { sweep = v; }],
  };
  const car = { auto: true, sel: 'P', signal: 0, wiper: true, v: 0 };
  const tick = () => animCockpit(pc, car, .05, env);
  for (let i = 0; i < 14; i++) tick();
  assert.ok(sweep > .99);
  car.wiper = false;
  tick();
  assert.ok(sweep > .9);
  for (let i = 0; i < 15; i++) tick();
  assert.equal(sweep, 0);
  assert.equal(values.cycles.value, 1);
  animCockpit(pc, { ...car }, .05, env);
  assert.equal(values.cycles.value, 0);
  assert.equal(values.parked.value, 0);
});
