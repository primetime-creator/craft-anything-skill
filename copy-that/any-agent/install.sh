#!/usr/bin/env bash
# Copy That "any-agent" bootstrap (macOS / Linux).
# Copies the copy-that skill into every known host skill directory. No host is
# started or modified beyond the skill folder; nothing else is installed.
set -euo pipefail

REPO="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$REPO/copy-that"
[ -f "$SRC/SKILL.md" ] || { echo "copy-that/SKILL.md not found next to this script" >&2; exit 1; }

for h in .claude .qoder .agents .codex .cursor; do
  mkdir -p "$HOME/$h/skills"
  rm -rf "$HOME/$h/skills/copy-that"
  cp -R "$SRC" "$HOME/$h/skills/copy-that"
  echo "installed: $HOME/$h/skills/copy-that"
done
echo "Done. Restart/reconnect your AI host so it picks up the copy-that skill."
