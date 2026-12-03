# Worked example: add a two-hit combo (request → verified result)

Request: *"Add a two-slash combo. The second hit should chain if the player presses attack again during the first swing."*
Everything below is implemented and tested in `examples/duel/` (`node examples/duel/run.test.mjs`, 9 tests).

1. **Read the project.** Find the entry point, the tick/step function and where inputs are read. Here: a pure `createSim(seed, scenario)` with `step(inputs)` and `state()`.
2. **Write the contract as data** (see `ATTACKS` in `sim.mjs`, template in `assets/templates/attack-frame-data.json`): `slash1` 4/3/8 (startup/active/recovery), range 30, dmg 10, chain window 6 ticks, `next: slash2`.
3. **Define observable checks before coding:**
   - single swing damages once, however many active ticks;
   - whiff out of range → no damage, returns to idle;
   - range boundary: exact hits, +1 misses;
   - press during active frames chains → 25 total damage;
   - press after the window does not chain;
   - buffer edge: exactly `bufferTicks` early chains, one earlier does not;
   - one press can't chain twice;
   - replay reproduces hashes and detects tampering.
4. **Implement the smallest change.** Facing locked during an attack (same rule for hitbox and sprite); a per-swing `hitSet`; buffered press consumed on chain.
5. **Verify through the normal path.** Tests drive `step(inputs)` exactly like the game does. Then launch the game, play the combo with real keys, and open the debug overlay to confirm hitboxes line up with the sprite.
6. **Report:** entry point and files changed; the checks above with pass/fail; measured numbers (damage 25, chain tick 8, second hit tick 11); gaps (e.g. "not playtested by a human for feel; sprite art is placeholder").

Why these tests: the exact-edge buffer cases (`tick − pressTick ≤ bufferTicks`) are where off-by-one bugs live, so they get their own tests rather than a "looks fine" playtest.
