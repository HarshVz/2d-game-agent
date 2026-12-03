#!/usr/bin/env bash
# Verifies the bundled toolbox works here. Needs: node >= 18, python3 (+ Pillow for the sprite check).
set -u
cd "$(dirname "$0")/.."
fail=0
run() { echo "== $1"; shift; "$@" || { echo "!! FAILED: $*"; fail=1; }; }
run "JS assets"            node scripts/test_assets.mjs
run "Duel example"         node examples/duel/run.test.mjs
run "Env smoke test"       python3 scripts/smoke_test_env.py --env examples/toy_parry/toy_env.py:make_env
run "Policy comparison"    python3 scripts/compare_policies.py --env examples/toy_parry/toy_env.py:make_env \
                             --a examples/toy_parry/toy_env.py:make_slow_policy --b examples/toy_parry/toy_env.py:make_fast_policy --episodes 50
if python3 -c "import PIL" 2>/dev/null; then
  tmp="$(mktemp -d)"
  python3 - "$tmp" <<'PY'
import sys, json
from PIL import Image, ImageDraw
d = sys.argv[1]
meta = json.load(open("assets/templates/sprite-sheet.meta.json"))
img = Image.new("RGBA", (384, 64), (0, 0, 0, 0)); dr = ImageDraw.Draw(img)
for i in range(6): dr.rectangle([i * 64 + 20, 20, i * 64 + 44, 58], fill=(200, 50, 50, 255))
img.save(f"{d}/s.png"); json.dump(meta, open(f"{d}/s.json", "w"))
PY
  run "Sprite validator"   python3 scripts/validate_spritesheet.py "$tmp/s.png" "$tmp/s.json"
  rm -rf "$tmp"
else echo "== Sprite validator: skipped (pip install pillow)"; fi
[ $fail -eq 0 ] && echo "ALL OK" || { echo "SOME CHECKS FAILED"; exit 1; }
