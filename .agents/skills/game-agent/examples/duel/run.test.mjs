// Run: node run.test.mjs   (no dependencies)
import assert from 'node:assert/strict';
import { run, createSim } from './sim.mjs';
import { recordRun, playReplay } from '../../assets/js/replay.mjs';

const hits = (sim) => sim.events().filter(e => e.type === 'hit');
const has = (sim, type) => sim.events().some(e => e.type === type);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ok -', name); };

ok('single swing hits the target exactly once across all active ticks', () => {
  const sim = run([{ tick: 1, action: 'attack' }], 40);
  assert.equal(hits(sim).length, 1);
  assert.equal(sim.state().dummy.hp, 90);
});

ok('whiff out of range deals no damage and returns to idle', () => {
  const sim = run([{ tick: 1, action: 'attack' }], 40, { dummyX: 100 });
  assert.equal(sim.state().dummy.hp, 100);
  assert.ok(has(sim, 'whiff'));
  assert.equal(sim.state().player.state, 'idle');
});

ok('range boundary: exactly at range hits, one unit further misses', () => {
  assert.equal(hits(run([{ tick: 1, action: 'attack' }], 20, { dummyX: 30 })).length, 1);
  assert.equal(hits(run([{ tick: 1, action: 'attack' }], 20, { dummyX: 31 })).length, 0);
});

ok('buffered follow-up pressed during active frames chains and lands both hits (25 dmg)', () => {
  const sim = run([{ tick: 1, action: 'attack' }, { tick: 6, action: 'attack' }], 30);
  assert.ok(has(sim, 'chain'));
  assert.equal(sim.state().dummy.hp, 75);
  assert.deepEqual(hits(sim).map(h => h.attack), ['slash1', 'slash2']);
});

ok('follow-up pressed after the chain window does NOT chain', () => {
  const sim = run([{ tick: 1, action: 'attack' }, { tick: 14, action: 'attack' }], 20);
  assert.ok(!has(sim, 'chain'));
});

ok('buffer window edge: press exactly bufferTicks early chains, one tick earlier does not', () => {
  assert.ok(has(run([{ tick: 1, action: 'attack' }, { tick: 4, action: 'attack' }], 30, { bufferTicks: 4 }), 'chain'));
  assert.ok(!has(run([{ tick: 1, action: 'attack' }, { tick: 3, action: 'attack' }], 30, { bufferTicks: 4 }), 'chain'));
});

ok('one press produces one action (mashing one press cannot double-chain)', () => {
  const sim = run([{ tick: 1, action: 'attack' }, { tick: 6, action: 'attack' }], 60);
  assert.equal(sim.events().filter(e => e.type === 'chain').length, 1);
});

ok('replay reproduces identical state hashes', () => {
  const replay = recordRun(createSim, { seed: 7, scenario: {}, inputPlan: [{ tick: 1, action: 'attack' }, { tick: 6, action: 'attack' }], totalTicks: 60 });
  assert.equal(playReplay(replay, createSim).ok, true);
});

ok('replay detects divergence when an input is tampered with', () => {
  const replay = recordRun(createSim, { seed: 7, inputPlan: [{ tick: 1, action: 'attack' }, { tick: 6, action: 'attack' }], totalTicks: 60 });
  replay.inputs[1].tick = 40;   // simulate a regression that changes behaviour
  const r = playReplay(replay, createSim);
  assert.equal(r.ok, false);
  assert.ok(r.firstMismatch.tick >= 10);
});

console.log(`${n} example tests passed`);
