#!/usr/bin/env python3
"""Local smoke test for a game environment / bot harness. Run BEFORE any long evaluation or training.

    python3 scripts/smoke_test_env.py --env examples/toy_parry/toy_env.py:make_env

Checks: reset determinism, seed sensitivity, legal actions present, step return shape, terminated vs
truncated, episode finishes within --max-steps, waiting (no-op) cannot farm reward, illegal-action handling,
and that a recorded action sequence replays to identical observations.
Exit code 0 = all passed, 1 = at least one failure.
"""
import argparse, importlib.util, json, os, random, sys


def load(spec):
    path, _, name = spec.partition(":")
    mod_spec = importlib.util.spec_from_file_location("user_env", os.path.abspath(path))
    mod = importlib.util.module_from_spec(mod_spec)
    sys.modules["user_env"] = mod
    mod_spec.loader.exec_module(mod)
    return getattr(mod, name or "make_env")


def rollout(make_env, seed, actions=None, max_steps=1000, act_seed=0):
    env = make_env(); obs = env.reset(seed)
    rng = random.Random(act_seed); trace = [json.dumps(obs, sort_keys=True)]; taken = []; total = 0.0; end = None
    for i in range(max_steps):
        legal = env.legal_actions()
        a = actions[i] if actions is not None and i < len(actions) else rng.choice(legal)
        out = env.step(a)
        if not (isinstance(out, tuple) and len(out) == 5):
            raise TypeError("step() must return (obs, reward, terminated, truncated, info)")
        obs, r, term, trunc, _ = out
        taken.append(a); total += r; trace.append(json.dumps(obs, sort_keys=True))
        if term or trunc:
            end = "terminated" if term else "truncated"; break
    return trace, taken, total, end


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--env", required=True, help="path/to/file.py:factory")
    ap.add_argument("--seeds", type=int, default=5)
    ap.add_argument("--max-steps", type=int, default=2000)
    ap.add_argument("--noop", type=int, default=0, help="action index that means 'do nothing'")
    a = ap.parse_args()
    make_env = load(a.env); results = []

    def check(name, cond, detail=""):
        results.append(bool(cond)); print(f"  {'PASS' if cond else 'FAIL'} - {name}" + (f"  ({detail})" if detail and not cond else ""))

    t1, acts, _, end1 = rollout(make_env, 1, max_steps=a.max_steps)
    t2, _, _, _ = rollout(make_env, 1, actions=acts, max_steps=a.max_steps)
    check("reset+same actions is deterministic (same seed)", t1 == t2)
    t3, _, _, _ = rollout(make_env, 2, actions=acts, max_steps=a.max_steps)
    check("different seeds give different trajectories", t1 != t3, "seed has no effect?")

    env = make_env(); env.reset(0)
    check("legal_actions() is non-empty at start", len(env.legal_actions()) > 0)
    check("noop action is legal", a.noop in env.legal_actions(), f"noop={a.noop}")

    ends = []
    for s in range(a.seeds):
        try: _, _, _, e = rollout(make_env, 100 + s, max_steps=a.max_steps); ends.append(e)
        except Exception as ex: ends.append(f"error: {ex}")
    check(f"{a.seeds} random-play episodes all end (terminated or truncated) within {a.max_steps} steps",
          all(e in ("terminated", "truncated") for e in ends), str(ends))

    env = make_env(); env.reset(3); noop_total = 0.0; end = None
    for _ in range(a.max_steps):
        _, r, term, trunc, _ = env.step(a.noop); noop_total += r
        if term or trunc: end = "terminated" if term else "truncated"; break
    check("pure waiting (no-op) never earns positive total reward", noop_total <= 0, f"total={noop_total}")
    check("pure waiting ends the episode (no infinite stall)", end is not None)

    env = make_env(); env.reset(0)
    try:
        illegal = max(env.legal_actions()) + 999; env.step(illegal); handled = False
    except Exception:
        handled = True
    check("illegal action is rejected, not silently accepted", handled)

    passed = sum(results); print(f"\n{passed}/{len(results)} checks passed")
    sys.exit(0 if passed == len(results) else 1)


if __name__ == "__main__":
    main()
