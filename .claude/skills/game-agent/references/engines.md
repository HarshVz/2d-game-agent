# Engine and stack notes

Find the project's engine first; match its conventions. Where there is no project, a small browser prototype needs only Canvas + JS/TS (`assets/js/*.mjs` drop in directly).

| Stack | Where rules run | Gotchas | Headless / test seam |
|---|---|---|---|
| **Canvas / vanilla JS/TS** | Your own loop: `assets/js/game-loop.mjs` | `requestAnimationFrame` is variable-rate and pauses in background tabs; use the accumulator, keep `render` read-only | `advanceTime(ms)` + `render_game_to_text()` (`assets/js/test-seams.mjs`), Playwright |
| **Phaser** | `update(time, delta)` is variable-rate; Arcade physics steps at its own configurable fps | Drive combat/combos from your own tick counter, not `delta`; don't mix frame-count and ms timers | Same seams on `window`; Playwright; seed your RNG |
| **Godot** | `_physics_process` runs at the fixed physics rate (default 60/s) | Put combat rules in `_physics_process`; use `Input.is_action_just_pressed` only there if inputs are queued; `AnimationPlayer` timing ≠ hitbox timing | `godot --headless` with a test scene that steps N ticks and prints state/hash |
| **Unity** | `FixedUpdate` (default 0.02 s) for rules; `Update` for input and visuals | Input `GetKeyDown` is per-frame: record in `Update`, consume in `FixedUpdate`; set Time.fixedDeltaTime deliberately | `-batchmode -nographics` runs of an EditMode/PlayMode test that steps ticks |
| **Pygame** | You write the loop; `clock.tick(60)` only caps frame rate | It is not a fixed timestep; add an accumulator; keep `dt` out of the rules | `SDL_VIDEODRIVER=dummy`, call `step()` directly in tests |
| **LÖVE** | `love.update(dt)` is variable-rate | Accumulate to fixed ticks yourself | Call the sim's `step()` from a headless script |

Cross-engine rules: rules are data-driven and render-free; frame data lives in one table; every test runs the same `step(inputs)` the game uses; the RNG is seeded and its state hashed.
