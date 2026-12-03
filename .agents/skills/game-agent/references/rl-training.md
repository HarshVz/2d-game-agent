# RL training and large-scale experiments

Contents: [When RL is worth it](#when-rl-is-worth-it) · [Lock the contract first](#lock-the-contract-first) · [Pick the environment path](#pick-the-environment-path) · [Benchmark before training](#benchmark-before-training) · [Bootstrap](#bootstrap) · [Evaluation hygiene](#evaluation-hygiene) · [Keep state on disk](#keep-state-on-disk) · [Full toolkit](#full-toolkit)

Reinforcement learning (RL) trains a policy by trial and error: play many episodes, reward good outcomes, penalize bad ones. It needs a lot of fast, deterministic gameplay. Most hobby games do not need it; see [bot-experiments.md](bot-experiments.md) first and reach here only when scripted or cloned bots fall short.

## When RL is worth it
- A scripted policy using player-visible state has been built and measured, and it is not good enough.
- The simulator is headless, deterministic from a seed, and fast enough to feed training.
- There is a reward that matches what you actually want. If you cannot say what "good play" measures, fix that before training.

## Lock the contract first
Write these down before running anything (put them in `assets/templates/experiment-log.md`):
- **Environment path** (below), **stopping rule** (a fixed budget in hours, GPU time or money, OR a target score on unseen seeds plus a hard spend cap), and **compute** to use (local CPU for free smoke tests; rented GPUs only with explicit user approval).
- Primary metric and its direction, regression checks, and the baseline to beat.
- Never spend money or start long cloud runs without the user's go-ahead.

## Pick the environment path
1. **Bring your own env:** the project already has a headless simulator. Wrap it with the contract in [bot-experiments.md](bot-experiments.md).
2. **Wrap an existing web or open-source game:** measure its headless speed first. Rewrite in a faster language only if it is tied to rendering/DOM or too slow to train on.
3. **Rebuild from a local copy of a game you own:** keep any extracted code and assets local and out of version control; never commit game binaries, sprites, audio or credentials.

## Benchmark before training
- Run a short (about 2-minute) benchmark first. Record pure simulation steps/s, end-to-end training steps/s, time waiting on the simulator, and cost per million steps on each hardware option.
- Fix the biggest bottleneck before any long run. Early speedups are usually worth far more than later tuning.

## Bootstrap
- Start from a scripted teacher and behavior cloning, then fine-tune with RL, rather than learning from random play.
- Adapt the method to the game; do not copy a recipe blindly.
- Before any paid run: shapes and action masks check out, a checkpoint saves and reloads to identical outputs, and one tiny training step runs locally.

## Evaluation hygiene
- Three disjoint seed splits: train, validation, and a locked final test used once. `scripts/compare_policies.py` already enforces this.
- Reward must not pay for waiting, stalling or timeouts. Watch replays of the best runs: a rising score with a degenerate-looking replay is an exploit.
- Change one thing per experiment, keep it only if it beats noise, and reject regressions.

## Keep state on disk
Log every hypothesis, change and result in `NOTES.md` or a `results.tsv` so a restart or a long conversation never loses state. Prefer committing to one coherent hypothesis at a time over bouncing between ideas.

## Full toolkit
For a complete pipeline (decompiling a game into a fast simulator, a visual replay verifier, GPU throughput benchmarking, autonomous research campaigns), use the separate Game Autoresearch skill: https://github.com/gameautoresearch/gameautoresearch.github.io/tree/main/.agents/skills/game-autoresearch (check its license before copying anything from it).
