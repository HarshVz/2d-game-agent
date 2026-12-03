#!/usr/bin/env bash
# Copies the game-agent skill from .agents/skills into the folders other tools read.
# Usage: bash install.sh [claude|all]   (default: all)
set -eu
cd "$(dirname "$0")"
src=".agents/skills/game-agent"
copy() { mkdir -p "$(dirname "$1")"; rm -rf "$1"; cp -r "$src" "$1"; echo "installed -> $1"; }
case "${1:-all}" in
  claude|all) copy ".claude/skills/game-agent" ;;
  *) echo "unknown target: $1 (use: claude | all)"; exit 1 ;;
esac
echo "Done. Cursor, Copilot, Gemini and others read AGENTS.md, which points at $src/SKILL.md."
