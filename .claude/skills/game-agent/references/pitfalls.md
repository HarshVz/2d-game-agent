# Common game bugs: symptom → likely cause → check

| Symptom | Likely cause | How to check |
|---|---|---|
| Hits feel inconsistent between machines | Variable `dt` in rules | Run the same replay at two frame rates; hashes must match |
| Combo works only sometimes | Buffer too short, or chain window measured in ms vs ticks | Test press at window edge −1/exact/+1 (`examples/duel`) |
| One press triggers two actions | Buffered input not marked consumed; hold-repeat | Mash-test: count actions per physical press |
| Attack hits every tick it is active | No per-swing hit set | Assert damage applied once per target per swing |
| Hitbox on the wrong side after turning | Sprite and hitbox use different facing | Overlay on; flip mid-action |
| Fast projectile passes through enemy | Per-tick discrete overlap, thin target | Sweep test or clamp speed to narrowest hurtbox |
| Animation looks right, damage lands late/early | Sprite frame duration conflated with active frames | Compare frame data table to animation tags |
| Character jitters or foot-slides | Pivot/origin inconsistent across frames | `validate_spritesheet.py` foot drift + contact sheet |
| Pixel art looks blurry or shimmers | Linear sampling or fractional scale/camera | Nearest-neighbour; integer scale; round camera position |
| Replay diverges after tick N | Unseeded randomness, iteration-order dependence, wall-clock use | Hash per N ticks; bisect on the first mismatching tick |
| Bot score rises but replays look broken | Reward hack (stalling, truncation, idle farming) | Watch replays; `smoke_test_env.py` no-op check |
| Bot "learns" something the player could not | Policy sees hidden state | Audit observation fields against player-visible state |
| Canvas test flakes | Wall-clock timing, animations, unseeded RNG | `?test=1&seed=`, `advanceTime`, screenshot at fixed ticks |
| Game slows to a crawl after a hiccup | Catch-up loop without clamp | `maxStepsPerFrame` + drop backlog |
