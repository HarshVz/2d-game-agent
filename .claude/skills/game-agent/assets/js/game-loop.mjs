// Fixed-timestep loop: simulation advances in whole ticks, rendering interpolates with `alpha`.
// - maxStepsPerFrame clamps catch-up so a slow frame cannot cause a "spiral of death".
// - `now` and `raf` are injectable so the loop is testable without a browser.
export function createFixedLoop({
  tickHz = 60,
  maxStepsPerFrame = 5,
  update,                 // (tickIndex) => void   -- advance rules by exactly 1 tick
  render,                 // (alpha) => void       -- alpha in [0,1): fraction toward next tick
  now = () => performance.now(),
  raf = (cb) => requestAnimationFrame(cb),
} = {}) {
  const dt = 1000 / tickHz;
  let acc = 0, last = null, tick = 0, running = false;

  function frame(t) {
    if (!running) return;
    if (last === null) last = t;
    acc += t - last;
    last = t;
    let steps = 0;
    while (acc >= dt && steps < maxStepsPerFrame) { update(++tick); acc -= dt; steps++; }
    if (steps === maxStepsPerFrame && acc >= dt) acc = 0; // drop the backlog instead of spiralling
    render(acc / dt);
    raf(frame);
  }
  return {
    dt,
    get tick() { return tick; },
    start() { running = true; last = null; raf(frame); },
    stop() { running = false; },
    // For tests/bots: advance exactly n ticks without any wall-clock time.
    stepTicks(n) { for (let i = 0; i < n; i++) update(++tick); },
    _frame: frame,  // exposed for tests
  };
}
