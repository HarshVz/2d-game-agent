# 2D playtesting, combat feel and assets

Contents: [Loop and ticks](#loop-and-ticks) · [Input](#input) · [Attacks and hit rules](#attacks-and-hit-rules) · [Feel](#feel) · [Sprite sheets](#sprite-sheets) · [Tile maps](#tile-maps) · [Replays and debugging](#replays-and-debugging) · [Browser test seams](#browser-test-seams)

## Loop and ticks
- [ ] Rules advance in **whole fixed ticks** (60 Hz unless the project says otherwise); rendering interpolates with `alpha`. Reusable loop: `assets/js/game-loop.mjs`.
- [ ] Clamp catch-up (`maxStepsPerFrame` ≈ 5) so one slow frame cannot snowball into a "spiral of death".
- [ ] Simulation never calls `Math.random()`, wall-clock time or render state. Use `assets/js/rng.mjs`; include RNG state in state hashes.
- [ ] A render-free `step(inputs)` / `state()` pair exists, so tests, replays and bots can run thousands of ticks without a window.

## Input
- [ ] Read devices once per frame into tick-stamped events (`{tick, action, press|release}`); never poll inside rules. Short taps must survive between ticks.
- [ ] **Buffer** presses: 6–12 ticks (0.1–0.2 s at 60 Hz) is typical. Rules: one press → one action (mark consumed), newer press replaces older, buffered input fires the first tick the action is legal. `assets/js/input-buffer.mjs`.
- [ ] **Coyote time** ≈ 5 ticks for ledge jumps (`CoyoteTimer`). Corner correction and early-input grace are the same idea: honor intent, not exact timing.
- [ ] Decide explicitly whether holding a button repeats the action. Unintended hold-repeat is a classic buffering bug.
- [ ] Action cancelling opens ways to break the game. Whitelist cancels in data (`cancelableInto`) and test each.

## Attacks and hit rules
Author each attack as data (template: `assets/templates/attack-frame-data.json`) and keep sprite timing separate from hit timing.

| Field | Meaning | Check |
|---|---|---|
| startup / active / recovery | ticks before the hitbox, while it can hit, and after | Active ≥ 1; total matches the animation length you intend |
| hitbox / hurtbox | geometry, offset from pivot, mirrored by facing | Same facing rule for sprite and box; overlay confirms |
| hit rule | once per target per swing, unless `multihit` | Track a per-swing hit set; clear it when a new attack starts |
| chain / cancel | window ticks + buffer ticks + target move | Test early, exact-edge, late and mashed presses |
| hitstop / hitstun | freeze frames on impact; stun duration | Both fighters freeze together; timers do not drift |

- Fast projectiles can tunnel through thin targets: use a swept test or cap speed per tick to the narrowest hurtbox.
- Human reaction is roughly 200–300 ms (12–18 ticks): telegraphs shorter than that are unfair, not hard.
- Put the first combo in a small encounter with room to miss and recover. Verify: buffered follow-up, whiff, range boundary (exact and ±1), early/late parry, interrupted attack, restart, facing flip mid-action.
- Worked, tested example: `examples/duel/` and [worked-example.md](worked-example.md).

## Feel
Tune **one variable at a time** in the same scenario. Common levers: buffer ticks, startup, hitstop (2–5 ticks for light hits), recovery, knockback, camera shake, sound/flash on hit. Numbers only prove it is *consistent*; have a human play it for *responsiveness* and readability.

## Sprite sheets
- [ ] Agree up front: frame count, cell size, grid order, camera angle, facing, pivot, output format. Record them in `sprite-sheet.meta.json` (template in `assets/templates/`).
- [ ] Run `python3 scripts/validate_spritesheet.py sheet.png sheet.meta.json --contact preview.png`. It checks size vs grid, alpha, per-frame clipping at cell edges, empty frames, pivot bounds and foot-baseline drift, and writes an upscaled contact sheet.
- [ ] Leave transparent spacing for cutting. Hair, weapons and effects must fit their cells; for variable crops keep origin offsets.
- [ ] Preview at game scale with **nearest-neighbour** sampling, looping and as a one-shot. Check windup → contact → recovery order and that sprite timing matches the hit timing in the frame data.
- [ ] Side-view grounded clips: feet on a shared baseline unless the move leaves the ground (tag those frames `air`).
- [ ] Use original art or art the user is licensed to use. Mark placeholders as debug art.

## Tile maps
- [ ] Fix tile size and perspective first. Separate **visual overhang** from the **collision footprint**; anchor props and buildings meaningfully.
- [ ] Assemble a small test map with mixed edges, corners, props and buildings. Check seams, occlusion/depth order and that walkable paths are actually walkable.
- [ ] Keep exported tiles and metadata aligned; report counts and formats after inspecting the real export.

## Replays and debugging
1. Record `version`, scenario, seed, tick-stamped inputs and external state changes. `assets/js/replay.mjs`: `recordRun`, `playReplay`, `stateHash`.
2. Replay through the **real rules**; compare canonical-state hashes every N ticks. The first mismatching tick is your bug's location.
3. Inspect before / during / after the event with pause, single-step and jump-to-event. Toggleable overlay: `assets/js/debug-overlay.mjs` (tick, state, hitboxes, hurtboxes, buffered input).
4. If determinism is unavailable, capture snapshots or video and say what the evidence cannot prove.
5. After a fix: replay the *same* recording and confirm the changed ticks; then add a regression test if the suite would have missed it.
6. Optimizing a hot path? Compare active scenarios with edge cases against the baseline hash before trusting the speed-up.

## Browser test seams
For Canvas/Phaser/etc., expose (only when `?test=1`): `window.advanceTime(ms)` (whole fixed ticks, then one render), `window.render_game_to_text()` (compact JSON state) and `window.__TEST__` (`ready`, `state()`). See `assets/js/test-seams.mjs`. Then:
1. Launch with `?test=1&seed=42`, wait for `__TEST__.ready`.
2. Drive real key presses, call `advanceTime`, assert on `render_game_to_text()`.
3. Fail on any console error or 4xx/5xx asset; take screenshots at known stable ticks only.
4. Open and actually look at the screenshot: check alignment, clipping, frame order, and that the text state matches what is drawn.
