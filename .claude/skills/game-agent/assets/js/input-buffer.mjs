// Tick-based input buffer. A press is remembered for `bufferTicks` and executes the first tick the
// action becomes legal. One physical press produces at most ONE action (consume() marks it used).
// Typical windows: ~0.1-0.2 s (6-12 ticks at 60 Hz). Newer presses replace older ones.
export class InputBuffer {
  constructor({ bufferTicks = 6 } = {}) {
    this.bufferTicks = bufferTicks;
    this.pressed = {};   // action -> { tick, used }
  }
  press(action, tick) { this.pressed[action] = { tick, used: false }; }
  // True (and marks the press used) if a fresh, unused press exists within the window.
  consume(action, tick) {
    const p = this.pressed[action];
    if (!p || p.used || tick - p.tick > this.bufferTicks) return false;
    p.used = true;
    return true;
  }
  peek(action, tick) {
    const p = this.pressed[action];
    return !!p && !p.used && tick - p.tick <= this.bufferTicks;
  }
  clear(action) { action === undefined ? (this.pressed = {}) : delete this.pressed[action]; }
  snapshot() {       // plain data: safe to include in state hashes and debug overlays
    const out = {};
    for (const k of Object.keys(this.pressed).sort()) out[k] = { ...this.pressed[k] };
    return out;
  }
}

// Coyote time: ground contact "remembered" for `graceTicks` after leaving the ledge (~5 ticks is common).
export class CoyoteTimer {
  constructor({ graceTicks = 5 } = {}) { this.graceTicks = graceTicks; this.left = 0; }
  update(onGround) { this.left = onGround ? this.graceTicks : Math.max(0, this.left - 1); }
  get canJump() { return this.left > 0; }
  consume() { this.left = 0; }
}
