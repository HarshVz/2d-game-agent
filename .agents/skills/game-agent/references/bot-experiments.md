# Bot experiments

Contents: [Decide the approach](#decide-the-approach) · [Environment contract](#environment-contract) · [Smoke test](#smoke-test) · [Compare policies](#compare-policies) · [Reward and exploit checks](#reward-and-exploit-checks) · [Training and throughput](#training-and-throughput) · [Report](#report)

## Decide the approach
Pick the simplest thing that answers the question:
1. **Random legal actions** → sanity floor.
2. **Scripted policy** using only player-visible state → the meaningful baseline (and often the answer).
3. **Behavior cloning** if a reliable teacher exists.
4. **RL** only when scripted/cloned policies fall short *and* the simulator has a valid learning objective.

Before running anything, fill in `assets/templates/experiment-log.md`: objective, primary metric + direction, regression checks, baseline, stop condition (time or trial limit; for paid compute a hard spend + wall-time cap that includes startup and failures).

## Environment contract
Wrap the project's **existing headless rules**; do not fork a second implementation. Required surface:
```
env.reset(seed) -> obs
env.step(action) -> (obs, reward, terminated, truncated, info)   # terminated = game over, truncated = time limit
env.legal_actions() -> list[int]                                  # or a mask
```
- The policy sees only the information its role should have (no hidden enemy state, no future RNG).
- Seeded reset must fully determine the episode. Headless and normal play must agree on the same scenarios.
- Reference implementation of the contract: `examples/toy_parry/toy_env.py`.

## Smoke test
Run before any evaluation or training, and again after every sim change:
```
python3 <skill-dir>/scripts/smoke_test_env.py --env path/to/env.py:make_env --noop 0
```
It checks: same seed + same actions = same trajectory; different seeds differ; legal actions exist; no-op is legal; random episodes always end; **waiting never earns positive reward**; no infinite stall; illegal actions are rejected. Exit code 1 on any failure. If you train, additionally run one tiny update and verify checkpoint save → reload → identical outputs.

## Compare policies
```
python3 <skill-dir>/scripts/compare_policies.py \
  --env path/to/env.py:make_env --a path/to/p.py:make_baseline --b path/to/p.py:make_candidate \
  --split val --episodes 200 --log results.tsv --note "reaction 6 -> 2 ticks"
```
- Seeds are disjoint by construction: **train** `[0,1e6)`, **val** `[1e6,2e6)`, **test** `[2e6,3e6)`.
- Both policies run the **same seeds** (paired), so the diff has a 95% bootstrap CI.
- Iterate on `val`. Run `test` **once**, for the final selected policy only.
- Keep a candidate only if the CI excludes 0 **and** regression checks and truncation rate are fine. Otherwise discard and keep the baseline untouched (use an isolated branch/config per candidate).
- Competitive games with seat or map advantage: evaluate both policies from both sides on the same maps and seeds.
- Policy factory signature: `make_policy() -> fn(obs, legal_actions) -> action`.

## Reward and exploit checks
- Waits, repeated no-ops, stalls and timeouts must not collect reward. Never reward truncation.
- Log candidate shaping terms passively before activating them.
- Scale continuous terms by elapsed sim time (0 on 0-tick actions); pay milestones once.
- Watch replays of representative wins, losses and **anomalies** (very short, very long, suspiciously perfect). A rising score with a degenerate-looking replay is an exploit until proven otherwise.

## Training and throughput
- Measure env steps/s and end-to-end training steps/s **separately**; record workload, run time and hardware. Profile resets, simulation, policy update, transfer and evaluation before optimizing the measured bottleneck.
- For authorized paid runs: short comparable runs first, reserve concurrent allocations, hard caps before launch.
- For RL training, large pipelines, GPU benchmarking or autonomous campaigns, read [rl-training.md](rl-training.md).

## Report
Episodes per condition, seed split, mean ± CI, win/truncation rates, elapsed time, decision (keep/discard) and replay/checkpoint paths. State what was *not* tested.
