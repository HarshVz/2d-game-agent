// Run: node scripts/test_assets.mjs
import assert from 'node:assert/strict';
import { createFixedLoop } from '../assets/js/game-loop.mjs';
import { InputBuffer, CoyoteTimer } from '../assets/js/input-buffer.mjs';
import { makeRng } from '../assets/js/rng.mjs';
import { stateHash } from '../assets/js/replay.mjs';
import { drawOverlay } from '../assets/js/debug-overlay.mjs';
import { installTestSeams, readTestParams } from '../assets/js/test-seams.mjs';
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ok -', name); };

ok('fixed loop: 1 second of frames at 144 Hz still yields ~60 ticks, alpha in [0,1)', () => {
  let ticks = 0, maxAlpha = 0, cb; const raf = (f) => { cb = f; };
  const loop = createFixedLoop({ update: () => ticks++, render: (a) => { maxAlpha = Math.max(maxAlpha, a); }, raf, now: () => 0 });
  loop.start();
  for (let i = 0; i <= 144; i++) { cb(i * (1000 / 144)); }
  assert.ok(Math.abs(ticks - 60) <= 1, `ticks=${ticks}`);
  assert.ok(maxAlpha >= 0 && maxAlpha < 1);
});

ok('fixed loop: a 2 s stall is clamped (no spiral of death)', () => {
  let ticks = 0, cb; const raf = (f) => { cb = f; };
  const loop = createFixedLoop({ maxStepsPerFrame: 5, update: () => ticks++, render() {}, raf });
  loop.start(); cb(0); cb(2000);
  assert.equal(ticks, 5);
});

ok('stepTicks advances without wall-clock time', () => {
  let ticks = 0; const loop = createFixedLoop({ update: () => ticks++, render() {}, raf() {} });
  loop.stepTicks(30); assert.equal(ticks, 30); assert.equal(loop.tick, 30);
});

ok('input buffer: expires, and a consumed press cannot fire twice', () => {
  const b = new InputBuffer({ bufferTicks: 3 });
  b.press('jump', 10);
  assert.equal(b.consume('jump', 13), true);
  assert.equal(b.consume('jump', 13), false);
  b.press('jump', 20); assert.equal(b.consume('jump', 24), false);
});

ok('input buffer: newer press replaces older', () => {
  const b = new InputBuffer({ bufferTicks: 3 });
  b.press('a', 1); b.press('a', 9);
  assert.equal(b.consume('a', 11), true);
});

ok('coyote timer grants grace after leaving ground, then expires', () => {
  const c = new CoyoteTimer({ graceTicks: 3 });
  c.update(true); c.update(false); c.update(false); assert.equal(c.canJump, true);
  c.update(false); c.update(false); assert.equal(c.canJump, false);
});

ok('rng: same seed -> same sequence; different seed differs', () => {
  const a = makeRng(5), b = makeRng(5), c = makeRng(6);
  const sa = [a.next(), a.next(), a.next()], sb = [b.next(), b.next(), b.next()];
  assert.deepEqual(sa, sb); assert.notEqual(sa[0], c.next());
});

ok('stateHash ignores key order but detects value changes', () => {
  assert.equal(stateHash({ a: 1, b: [1, 2] }), stateHash({ b: [1, 2], a: 1 }));
  assert.notEqual(stateHash({ a: 1 }), stateHash({ a: 2 }));
});

ok('overlay draws boxes and tick text through a fake 2D context', () => {
  const calls = []; const ctx = new Proxy({}, { get: (_, k) => (...a) => calls.push([k, ...a]), set: () => true });
  drawOverlay(ctx, { tick: 12, boxes: [{ x: 1, y: 2, w: 3, h: 4, kind: 'hitbox', label: 'slash1' }], lines: ['state attack'] });
  assert.ok(calls.some(c => c[0] === 'strokeRect'));
  assert.ok(calls.some(c => c[0] === 'fillText' && String(c[1]).includes('tick 12')));
});

ok('test seams: advanceTime steps whole ticks; render_game_to_text returns JSON', () => {
  let ticks = 0, renders = 0; const t = {};
  installTestSeams(t, { update: () => ticks++, render: () => renders++, getState: () => ({ ticks }), seed: 42 });
  assert.equal(t.advanceTime(100), 6);          // 100 ms at 60 Hz ~ 6 ticks
  assert.equal(ticks, 6); assert.equal(renders, 1);
  assert.deepEqual(JSON.parse(t.render_game_to_text()), { ticks: 6 });
  assert.equal(t.__TEST__.ready, true);
  assert.deepEqual(readTestParams('?test=1&seed=42'), { test: true, seed: 42 });
});

console.log(`${n} asset tests passed`);
