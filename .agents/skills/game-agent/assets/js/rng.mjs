// Seeded RNG (mulberry32). Use this for ALL gameplay randomness so replays and bots are reproducible.
// Never call Math.random() inside simulation code.
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,                                   // float in [0,1)
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), // inclusive
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    get state() { return a; },              // include in state hashes if the sim uses the RNG
    set state(v) { a = v >>> 0; },
  };
}
