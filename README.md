# Game Agent

An agent skill for building, debugging and playtesting original 2D games and their bots. It gives any coding agent a workflow, tested building blocks, and scripts that turn "looks fine" into reproducible evidence. The skill itself is plain markdown, JavaScript and Python, so it is not tied to one tool.

## Add it to a project

Copy the files from this repository into the root of your project, keeping the hidden folders (`.agents`, `.claude`). Commit `AGENTS.md`, `CLAUDE.md`, `install.sh`, `.agents/` and `.claude/`.

| Tool | How it finds the skill |
|---|---|
| Claude Code / Claude apps | `.claude/skills/game-agent/` (included). Ask for "the game-agent skill" or let it trigger on game tasks. |
| OpenAI Codex | `.agents/skills/game-agent/` (included). Invoke with `$game-agent`. |
| Cursor, GitHub Copilot, Gemini CLI, Windsurf and others | Read `AGENTS.md`, which points to `.agents/skills/game-agent/SKILL.md`. If a tool does not read `AGENTS.md`, tell it to read that file first. |

`.agents/skills/game-agent/` is the master copy. After editing it, run `bash install.sh` to refresh the `.claude` copy.

Confirm the toolbox works on your machine (needs node >= 18 and python3; Pillow optional):

```sh
bash .agents/skills/game-agent/scripts/selftest.sh
```

## Example prompts

Say "use the game-agent skill" (or `$game-agent` in Codex):

- Add a two-slash combo using my existing sprite sheet. Check the follow-up input window and preview the animation at game scale.
- Reproduce a missed parry from a recorded input sequence and verify the fix through the normal controls.
- Compare two reaction timings for my scripted bot on the same seeds within 30 minutes of local CPU time.
- Make my Canvas game testable with Playwright (deterministic stepping, text state, console-error checks).
- Set up an RL training experiment for my game, starting with the contract and a speed benchmark.

## What's inside

| Path | Purpose |
|---|---|
| `SKILL.md` | Workflow, request routing, core rules, verification protocol, report format |
| `references/2d-playtesting.md` | Ticks, input buffering, attack frame data, feel, sprites, tile maps, replays, browser test seams |
| `references/bot-experiments.md` | Env contract, smoke test, paired-seed comparison, reward/exploit checks |
| `references/rl-training.md` | When RL is worth it, contract, early benchmark, bootstrap, eval hygiene |
| `references/engines.md` | Canvas, Phaser, Godot, Unity, Pygame, LÖVE notes |
| `references/pitfalls.md` | Symptom → cause → check table |
| `references/worked-example.md` | Request → verified result for a two-hit combo |
| `assets/js/` | `rng`, `game-loop`, `input-buffer`, `replay`, `debug-overlay`, `test-seams` (dependency-free ES modules) |
| `assets/templates/` | Frame-data JSON, sprite-sheet metadata, experiment log |
| `scripts/` | `validate_spritesheet.py`, `smoke_test_env.py`, `compare_policies.py`, `selftest.sh` |
| `examples/` | `duel/` (tested combo sim), `toy_parry/` (env + scripted bots) |
| `agents/openai.yaml` | Optional Codex UI metadata; other tools ignore it |

## Credits

The replay and bot evaluation workflows draw on [Game Autoresearch](https://github.com/gameautoresearch/gameautoresearch.github.io/tree/main/.agents/skills/game-autoresearch); `references/rl-training.md` is a short original summary that points to it for the full pipeline. The deterministic browser test-seam pattern (`advanceTime`, `render_game_to_text`) follows the public `develop-web-game` skill. Game-feel numbers (input buffering, coyote time, frame data) come from widely published platformer and fighting-game practice.
