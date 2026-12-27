import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/story.js';
import { nozzle } from '../src/sauce.js';

const END = S.DURATION + 8, dt = 1 / 240;
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v ? flat(v, `${p}${k}.`) : typeof v === 'number' ? [[p + k, v]] : []));

test('every value stays finite, including long into the idle', () => {
  for (let t = 0; t < 120; t += 0.21) for (const o of [S.pose(t), S.face(t), S.ballAt(t), S.platterAt(t), S.vendorAt(t), S.camera(t, true), S.camera(t, false)])
    for (const [k, v] of flat(o)) assert.ok(Number.isFinite(v), `${k} at ${t}`);
});

test('nothing pops: speeds stay physical between frames', () => {
  const things = {
    player: [(t) => ({ x: S.playerX(t), y: 0 }), 700], ball: [S.ballAt, 2200], platter: [S.platterAt, 1900],
    camL: [(t) => { const c = S.camera(t, false); return { x: c.x, y: c.h }; }, 1500], camP: [(t) => { const c = S.camera(t, true); return { x: c.x, y: c.h }; }, 1500],
  };
  for (const part of ['hip', 'near', 'far', 'nearHand', 'farHand']) things[part] = [(t) => S.pose(t)[part], 3200];
  for (const [name, [f, max]] of Object.entries(things)) {
    let worst = 0, at = 0, a = f(0);
    for (let t = dt; t < END; t += dt) { const b = f(t), v = Math.hypot(b.x - a.x, b.y - a.y) / dt; if (v > worst) { worst = v; at = t; } a = b; }
    assert.ok(worst < max, `${name} hits ${worst.toFixed(0)} u/s at t=${at.toFixed(3)} (max ${max})`);
  }
});

test('planted boots do not slide while he runs', () => {
  for (let t = 0.02; t < S.BEAT.takeoff - 0.15; t += dt) for (const [part, off] of [['near', 0], ['far', 0.5]]) {
    const at = (u) => ((S.phaseNear(u) + off) % 1 + 1) % 1;
    if (at(t) < S.STANCE - 0.02 && at(t + dt) > at(t) && at(t + dt) < S.STANCE - 0.02) {
      const w = (u) => S.playerX(u) + S.pose(u)[part].x;
      assert.ok(Math.abs(w(t + dt) - w(t)) < 0.02, `${part} slid at ${t.toFixed(3)}`);
    }
  }
});

test('the ball never sinks, never rolls backwards on the run, and he never overruns it', () => {
  for (let t = 0; t < S.BEAT.trap - 0.06; t += dt) {
    const a = S.ballAt(t), b = S.ballAt(t + dt);
    assert.ok(a.y <= -S.BALL_R + 1e-6, `sinks at ${t}`); assert.ok(b.x >= a.x - 1e-6, `reverses at ${t}`);
    assert.ok(a.x - S.playerX(t) > 60, `overrun at ${t}`);
  }
});

test('ball and boots clear the hydrant', () => {
  for (let t = 2.4; t < 4; t += dt) {
    const b = S.ballAt(t); if (Math.abs(b.x - S.HYDRANT_X) < 30) assert.ok(b.y + S.BALL_R < -138, `ball at ${b.y.toFixed(0)} t=${t.toFixed(2)}`);
    const p = S.pose(t); for (const f of [p.near, p.far]) if (Math.abs(S.playerX(t) + f.x - S.HYDRANT_X) < 24) assert.ok(f.y + 18 < -138, `boot at ${(f.y + 18).toFixed(0)} t=${t.toFixed(2)}`);
  }
});

test('he reaches the plate, and the plate leaves with his hand', () => {
  const p = S.pose(S.BEAT.grab), pl = S.platterAt(S.BEAT.grab - 0.07);
  assert.ok(Math.abs(S.STOP + p.farHand.x - pl.x) < 80 && Math.abs(p.farHand.y - pl.y) < 24);
  const e = S.platterAt(12), h = S.pose(12).nearHand; assert.ok(Math.hypot(e.x - S.STOP - h.x, e.y - h.y) < 45);
});

test('the bottle never jumps while writing', () => {
  let a = nozzle(0); for (let k = 0.0005; k <= 1; k += 0.0005) { const b = nozzle(k); assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < 14, `jump at ${k.toFixed(3)}`); a = b; }
});

test('the tail loops: every value matches one loop later', () => {
  const { from, len } = S.LOOP;
  for (let t = from + 0.1; t < from + len; t += 0.37) for (const [n, f] of Object.entries({ pose: S.pose, face: S.face, ball: S.ballAt, plate: S.platterAt, vendor: S.vendorAt })) {
    const a = flat(f(t)), b = flat(f(t + len)); a.forEach(([k, v], i) => assert.ok(Math.abs(v - b[i][1]) < 1e-6 * Math.max(1, Math.abs(v)), `${n}.${k} at ${t.toFixed(2)}`));
  }
});
