// Deterministic replay: version + seed + scenario + tick-stamped inputs + periodic state hashes.
// Contract for the simulation: createSim(seed, scenario) -> { step(inputsThisTick[]), state() }
// where state() returns plain JSON-able data (include RNG state and input-buffer snapshot).

function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
// FNV-1a 32-bit over a key-order-independent serialization.
export function stateHash(obj) {
  const s = stable(obj);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

// Run a sim live from an input plan and capture a replay. inputPlan: [{tick, action, type?}]
export function recordRun(createSim, { version = 1, seed = 1, scenario = {}, inputPlan = [], totalTicks, hashEvery = 10 }) {
  const sim = createSim(seed, scenario);
  const byTick = new Map();
  for (const i of inputPlan) { const e = { tick: i.tick, action: i.action, type: i.type ?? 'press' }; (byTick.get(i.tick) ?? byTick.set(i.tick, []).get(i.tick)).push(e); }
  const hashes = {};
  for (let t = 1; t <= totalTicks; t++) {
    sim.step(byTick.get(t) ?? []);
    if (t % hashEvery === 0 || t === totalTicks) hashes[t] = stateHash(sim.state());
  }
  return { version, seed, scenario, hashEvery, totalTicks, inputs: inputPlan.map(i => ({ tick: i.tick, action: i.action, type: i.type ?? 'press' })), hashes, finalState: sim.state() };
}

// Replay through the real rules and compare hashes. Returns the first mismatching tick, if any.
export function playReplay(replay, createSim) {
  const sim = createSim(replay.seed, replay.scenario);
  const byTick = new Map();
  for (const i of replay.inputs) (byTick.get(i.tick) ?? byTick.set(i.tick, []).get(i.tick)).push(i);
  for (let t = 1; t <= replay.totalTicks; t++) {
    sim.step(byTick.get(t) ?? []);
    const expected = replay.hashes[t];
    if (expected !== undefined) {
      const actual = stateHash(sim.state());
      if (actual !== expected) return { ok: false, firstMismatch: { tick: t, expected, actual }, state: sim.state() };
    }
  }
  return { ok: true, firstMismatch: null, state: sim.state() };
}
