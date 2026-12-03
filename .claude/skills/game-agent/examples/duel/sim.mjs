// Worked example: two-hit combo in a 1D arena. Pure, deterministic, render-free simulation.
// Rules are data (ATTACKS) so timings can be tuned one variable at a time.
import { InputBuffer } from '../../assets/js/input-buffer.mjs';
import { makeRng } from '../../assets/js/rng.mjs';

export const ATTACKS = {
  slash1: { startup: 4, active: 3, recovery: 8,  range: 30, damage: 10, chainWindow: 6, next: 'slash2' },
  slash2: { startup: 3, active: 3, recovery: 12, range: 40, damage: 15, chainWindow: 0, next: null },
};
const SPEED = 2;

export function createSim(seed = 1, scenario = {}) {
  const rng = makeRng(seed);
  const buf = new InputBuffer({ bufferTicks: scenario.bufferTicks ?? 6 });
  const p = { x: scenario.playerX ?? 0, facing: 1, state: 'idle', attack: null, t: 0, hitSet: [], held: { left: false, right: false } };
  const dummy = { x: scenario.dummyX ?? 25, hp: scenario.dummyHp ?? 100 };
  let tick = 0;
  const events = [];
  const log = (type, extra = {}) => events.push({ tick, type, ...extra });

  function startAttack(name) { p.state = 'attack'; p.attack = name; p.t = 0; p.hitSet = []; }

  function advanceAttack() {
    const def = ATTACKS[p.attack];
    p.t++;
    const activeStart = def.startup + 1, activeEnd = def.startup + def.active, total = activeEnd + def.recovery;
    if (p.t >= activeStart && p.t <= activeEnd && !p.hitSet.includes('dummy')) {
      const dx = (dummy.x - p.x) * p.facing;               // same facing rule for visuals and hitbox
      if (dx >= 0 && dx <= def.range) { dummy.hp -= def.damage; p.hitSet.push('dummy'); log('hit', { attack: p.attack, damage: def.damage }); }
    }
    if (p.t === activeEnd && p.hitSet.length === 0) log('whiff', { attack: p.attack });
    if (def.next && p.t > activeEnd && p.t <= activeEnd + def.chainWindow && buf.consume('attack', tick)) {
      log('chain', { from: p.attack, to: def.next });
      startAttack(def.next); advanceAttack(); return;
    }
    if (p.t >= total) { p.state = 'idle'; p.attack = null; p.t = 0; }
  }

  return {
    step(inputs = []) {
      tick++;
      for (const i of inputs) {
        if (i.action === 'attack' && i.type === 'press') buf.press('attack', tick);
        if (i.action === 'left' || i.action === 'right') p.held[i.action] = i.type === 'press';
      }
      if (p.state === 'idle') {
        if (buf.consume('attack', tick)) startAttack('slash1');
        else {
          const dir = (p.held.right ? 1 : 0) - (p.held.left ? 1 : 0);
          if (dir) { p.facing = dir; p.x += dir * SPEED; }
        }
      }
      if (p.state === 'attack') advanceAttack();
    },
    events: () => events,
    state: () => ({ tick, rng: rng.state, buffer: buf.snapshot(), player: { ...p, hitSet: [...p.hitSet], held: { ...p.held } }, dummy: { ...dummy } }),
  };
}

// Convenience for tests: run a plan [{tick, action, type?}] for n ticks and return the sim.
export function run(plan, n, scenario = {}, seed = 1) {
  const sim = createSim(seed, scenario);
  for (let t = 1; t <= n; t++) sim.step(plan.filter(i => i.tick === t).map(i => ({ type: 'press', ...i })));
  return sim;
}
