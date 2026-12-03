#!/usr/bin/env python3
"""Paired-seed comparison of two policies on the same environment, with a bootstrap CI.

    python3 scripts/compare_policies.py --env examples/toy_parry/toy_env.py:make_env \
        --a examples/toy_parry/toy_env.py:make_slow_policy --b examples/toy_parry/toy_env.py:make_fast_policy \
        --split val --episodes 100 --log results.tsv --note "reaction 6 vs 2 ticks"

Seed splits are disjoint by construction: train=[0,10^6)  val=[10^6,2*10^6)  test=[2*10^6,3*10^6).
Use 'val' while iterating; run 'test' ONCE for the final selected policy.
Metrics per policy: mean return, win rate, truncation rate. Paired diff (B - A) gets a 95% bootstrap CI.
Keep a candidate only if the CI excludes 0 AND regression checks pass.
"""
import argparse, importlib.util, os, random, statistics, sys, time

SPLITS = {"train": 0, "val": 1_000_000, "test": 2_000_000}


def load(spec, default):
    path, _, name = spec.partition(":")
    ms = importlib.util.spec_from_file_location("m_" + str(abs(hash(spec))), os.path.abspath(path))
    mod = importlib.util.module_from_spec(ms); ms.loader.exec_module(mod)
    return getattr(mod, name or default)


def episode(make_env, make_policy, seed, max_steps):
    env = make_env(); obs = env.reset(seed); pol = make_policy(); total = 0.0; won = False; trunc = False
    for _ in range(max_steps):
        out = env.step(pol(obs, env.legal_actions())); obs, r, term, tr, info = out; total += r
        if term or tr:
            won = bool(info.get("won", False)); trunc = bool(tr and not term); break
    else:
        trunc = True
    return total, won, trunc


def bootstrap_ci(diffs, n=2000, seed=0):
    rng = random.Random(seed); m = len(diffs)
    means = sorted(sum(diffs[rng.randrange(m)] for _ in range(m)) / m for _ in range(n))
    return means[int(0.025 * n)], means[int(0.975 * n)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--env", required=True); ap.add_argument("--a", required=True); ap.add_argument("--b", required=True)
    ap.add_argument("--split", choices=SPLITS, default="val"); ap.add_argument("--episodes", type=int, default=100)
    ap.add_argument("--max-steps", type=int, default=2000); ap.add_argument("--log"); ap.add_argument("--note", default="")
    a = ap.parse_args()
    if a.split == "test": print("NOTE: 'test' seeds are for the final selected policy only.", file=sys.stderr)
    make_env = load(a.env, "make_env"); pa = load(a.a, "make_policy"); pb = load(a.b, "make_policy")
    t0 = time.time(); base = SPLITS[a.split]
    ra, rb = [], []
    for i in range(a.episodes):
        seed = base + i                                  # SAME seed for both policies -> paired comparison
        ra.append(episode(make_env, pa, seed, a.max_steps)); rb.append(episode(make_env, pb, seed, a.max_steps))
    def summ(rs): return (statistics.mean(r[0] for r in rs), statistics.mean(r[1] for r in rs), statistics.mean(r[2] for r in rs))
    (ma, wa, ta), (mb, wb, tb) = summ(ra), summ(rb)
    diffs = [y[0] - x[0] for x, y in zip(ra, rb)]; lo, hi = bootstrap_ci(diffs); md = statistics.mean(diffs)
    verdict = "B better" if lo > 0 else "A better" if hi < 0 else "no significant difference"
    print(f"split={a.split} episodes={a.episodes} seeds=[{base},{base + a.episodes - 1}]")
    print(f"A: return={ma:.3f} win={wa:.2%} trunc={ta:.2%}")
    print(f"B: return={mb:.3f} win={wb:.2%} trunc={tb:.2%}")
    print(f"paired diff (B-A): {md:+.3f}  95% CI [{lo:+.3f}, {hi:+.3f}]  -> {verdict}")
    if a.log:
        new = not os.path.exists(a.log)
        with open(a.log, "a") as f:
            if new: f.write("time\tsplit\tepisodes\ta\tb\tmean_a\tmean_b\tdiff\tci_lo\tci_hi\ttrunc_a\ttrunc_b\telapsed_s\tverdict\tnote\n")
            f.write("\t".join(map(str, [time.strftime("%Y-%m-%dT%H:%M:%S"), a.split, a.episodes, a.a, a.b, f"{ma:.4f}", f"{mb:.4f}", f"{md:.4f}", f"{lo:.4f}", f"{hi:.4f}", f"{ta:.4f}", f"{tb:.4f}", f"{time.time() - t0:.1f}", verdict, a.note])) + "\n")
        print(f"logged -> {a.log}")


if __name__ == "__main__":
    main()
