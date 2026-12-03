---
name: game-agent
description: Build, debug, playtest, and tune original 2D games and their bots. Use whenever the user mentions a game prototype, player controls, movement, combat, combos, parry/dodge/hitbox timing, input buffering, game feel, balance, sprite sheets, animation frames, tile maps, a game bug that is timing- or state-dependent, seeded replays, scripted opponents or bots, or reinforcement-learning experiments on a game, even if they never say "playtest". Covers Canvas/JS, Phaser, Godot, Unity and Pygame projects. Not for 3D asset pipelines, store/monetization work, or generic non-game apps.
---

# Game Agent

Make the game **playable, then provable**: ship a small slice you can play, and back every claim with a reproducible check (real controls, a replay, a test, a screenshot).

## Start here (every task)

1. **Orient.** Read project instructions; find the engine, entry point, controls, asset conventions, and where one simulation tick happens. Fresh project? Use the smallest stack that fits (plain Canvas + JS/TS for a browser prototype). Engine notes: [engines.md](references/engines.md).
2. **Define done.** One player-visible goal, the smallest scene that shows it, 3–6 observable checks. Write them down *before* coding (notes for a feature; `assets/templates/experiment-log.md` for experiments).
3. **Baseline.** Run the existing game/test first. Reproduce a bug through normal controls; for a new mechanic use a tiny scene.
4. **Smallest change**, reusing the project's own simulation and render paths. Player, replay and bot must use the **same** input/rule path.
5. **Verify** with the protocol below, then **report**.

## Route the request

| Request | Do this | Use |
|---|---|---|
| New prototype / feature | One complete loop: controls → feedback → retry. Add content only as the loop needs it. | [2d-playtesting.md](references/2d-playtesting.md#loop-and-ticks), `assets/js/game-loop.mjs` |
| Combat, movement, balance | Rules as data (startup/active/recovery, windows, hit rules). Reproduce one encounter, tune one variable. | [2d-playtesting.md](references/2d-playtesting.md#attacks-and-hit-rules), `assets/templates/attack-frame-data.json`, `examples/duel/` |
| Input feels unresponsive | Tick-stamped inputs, buffer, coyote time; test window edges. | `assets/js/input-buffer.mjs` |
| Sprites / tiles | Agree grid, pivot, format; validate; preview at game scale. | `scripts/validate_spritesheet.py`, [sprite section](references/2d-playtesting.md#sprite-sheets) |
| Gameplay bug | Shortest repro; record seed + inputs; replay and diff state hashes; add a regression check. | `assets/js/replay.mjs`, `assets/js/debug-overlay.mjs`, [pitfalls.md](references/pitfalls.md) |
| Browser game testing | Add test seams, drive real keys, read text state, fail on console errors. | `assets/js/test-seams.mjs`, [seams section](references/2d-playtesting.md#browser-test-seams) |
| NPC / opponent AI | Scripted policy on player-visible state + legal actions; beat random, then tune. | [bot-experiments.md](references/bot-experiments.md) |
| Compare bots, tune reaction times | Contract → smoke test → paired-seed comparison → log. | `scripts/smoke_test_env.py`, `scripts/compare_policies.py` |
| Train an RL agent, self-play, large-scale simulation | Only after scripted bots fall short. Contract, early throughput benchmark, clean seed splits. | [rl-training.md](references/rl-training.md) |

Copy assets into the project (don't edit them in place) and adapt to the project's language/engine. Everything under `assets/js/` is dependency-free ES modules.

## Core rules

- **Fixed ticks, render-free rules.** Rules advance in whole ticks; rendering only reads state. No wall-clock time or `Math.random()` in rules; seed and hash the RNG.
- **Timings are data.** Frame data lives in one table. Sprite frame duration ≠ hitbox window; keep both.
- **One press → one action.** Buffer inputs (≈6–12 ticks at 60 Hz), consume on use, test the window at −1 / exact / +1.
- **One variable per change**, same scenario, same seeds. Keep a result only if it beats noise and passes regression checks.
- **Evidence over vibes.** Numbers show consistency; a human playing shows feel. Say which one you have.
- **Assets:** original or user-licensed only; label debug/placeholder art clearly.

## Verification protocol

- [ ] Launch through the normal entry point and exercise the behavior with **real controls**.
- [ ] Browser games: no console errors, no missing assets, correct at the requested viewport; look at the screenshot, don't just save it.
- [ ] Timing/state bugs: check the happy path *and* the nastiest failure path (whiff, boundary, interruption, restart, facing flip). Replay the same recording against the fix and inspect the changed ticks.
- [ ] Visual work: preview at game scale (nearest-neighbour for pixel art); check alignment, clipping, frame order, pivots.
- [ ] Bots: `smoke_test_env.py` passes; evaluation uses disjoint seed splits; the final test split is used once.
- [ ] Run the project's existing tests, plus the check you added.

## Report (keep it short)

1. **What changed** and the playable entry point / asset output path.
2. **Checks run** with pass/fail and the measured numbers (ticks, damage, win rate ± CI, frame counts).
3. **Not verified** (human feel, other browsers, final art, longer runs) and the next step.

## Bundled toolbox

`assets/js/`: `rng`, `game-loop`, `input-buffer`, `replay`, `debug-overlay`, `test-seams` · `assets/templates/`: frame data, sprite metadata, experiment log · `scripts/`: `validate_spritesheet.py`, `smoke_test_env.py`, `compare_policies.py`, `selftest.sh` · `examples/`: `duel/` (tested combo sim), `toy_parry/` (env + scripted bots). `<skill-dir>` means the folder that contains this SKILL.md (wherever your agent installed it). Run `bash <skill-dir>/scripts/selftest.sh` to confirm the toolbox works in this environment.
