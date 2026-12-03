// Test seams that let Playwright (or any driver) control and inspect a browser game deterministically.
//   window.advanceTime(ms)       -> steps the sim in whole fixed ticks, then renders once
//   window.render_game_to_text() -> compact JSON of what matters (positions, states, timers, score)
//   window.__TEST__              -> { ready, seed, state() } for waiting and assertions
// Enable only in test mode (?test=1&seed=42) so players never see it. Avoid pixel snapshots unless the
// game is in this deterministic mode, otherwise canvas screenshots flake.
export function readTestParams(search = '') {
  const q = new URLSearchParams(search);
  return { test: q.get('test') === '1', seed: q.has('seed') ? Number(q.get('seed')) : 1 };
}

export function installTestSeams(target, { tickMs = 1000 / 60, update, render, getState, seed = 1 }) {
  target.advanceTime = (ms) => {
    const steps = Math.max(1, Math.round(ms / tickMs));
    for (let i = 0; i < steps; i++) update();
    render?.();
    return steps;
  };
  target.render_game_to_text = () => JSON.stringify(getState());
  target.__TEST__ = { ready: true, seed, state: getState };
  return target;
}
