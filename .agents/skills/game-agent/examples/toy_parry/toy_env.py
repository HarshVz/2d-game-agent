"""Toy parry environment + scripted policies. Demonstrates the env contract used by scripts/.

Contract (Gymnasium-like, no dependency):
    env = make_env()                       # factory, no args
    obs = env.reset(seed)                  # dict or list, JSON-able
    obs, reward, terminated, truncated, info = env.step(action)
    env.legal_actions() -> list[int]       # never empty while the episode is running
Policies: factory() -> fn(obs, legal) -> action
"""
import random

NOOP, BLOCK, ATTACK = 0, 1, 2
TELEGRAPH = 6          # ticks between telegraph and hit
MAX_STEPS = 300


class ParryEnv:
    def reset(self, seed=0):
        self.rng = random.Random(seed)
        self.t, self.hp, self.enemy_hp = 0, 5, 5
        self.next_attack = self.rng.randint(8, 20)
        self.telegraph_left = 0
        self.block_left = 0
        return self._obs()

    def legal_actions(self):
        return [NOOP, BLOCK, ATTACK]

    def _obs(self):
        return {"t": self.t, "telegraph_left": self.telegraph_left, "hp": self.hp, "enemy_hp": self.enemy_hp}

    def step(self, action):
        assert action in self.legal_actions(), f"illegal action {action}"
        self.t += 1
        reward = 0.0
        if action == BLOCK:
            self.block_left = 2                       # block lasts 2 ticks
        elif self.block_left > 0:
            self.block_left -= 1
        if self.telegraph_left == 0 and self.t >= self.next_attack:
            self.telegraph_left = TELEGRAPH
        elif self.telegraph_left > 0:
            self.telegraph_left -= 1
            if self.telegraph_left == 0:               # the enemy hit lands now
                if self.block_left > 0 or action == BLOCK:
                    self.enemy_hp -= 1; reward = 1.0   # successful parry damages the enemy
                else:
                    self.hp -= 1; reward = -1.0
                self.next_attack = self.t + self.rng.randint(8, 20)
        terminated = self.hp <= 0 or self.enemy_hp <= 0
        truncated = (not terminated) and self.t >= MAX_STEPS
        return self._obs(), reward, terminated, truncated, {"won": self.enemy_hp <= 0}


def make_env():
    return ParryEnv()


def make_random_policy():
    rng = random.Random(123)
    return lambda obs, legal: rng.choice(legal)


def _reaction_policy(base_delay):
    """Blocks after a human-like reaction delay: base_delay + 0..2 ticks of jitter that depends only on
    when the telegraph appeared (player-visible, deterministic per seed). Blocking succeeds if it starts
    within 5 ticks of the telegraph, so base 2 always works and base 4 fails about a third of the time."""
    state = {"seen": None}
    def policy(obs, legal):
        tl = obs["telegraph_left"]
        if tl == 0:
            state["seen"] = None
            return NOOP
        if state["seen"] is None:
            state["seen"] = obs["t"]
        delay = base_delay + (state["seen"] * 7) % 3
        return BLOCK if obs["t"] - state["seen"] >= delay else NOOP
    return policy


def make_fast_policy():  return _reaction_policy(2)
def make_slow_policy():  return _reaction_policy(4)
