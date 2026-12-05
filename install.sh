#!/usr/bin/env bash
# Editz Agents installer (Mac / Linux / Git Bash).
# One line:  curl -fsSL https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.sh | bash
# From a clone:  bash install.sh
set -euo pipefail
REPO_RAW="https://raw.githubusercontent.com/aiwalakapil/editz-agents/main"
AGENTS="research-agent script-agent voice-agent visual-agent editor-agent dm-agent"
COMMANDS="meeting editz-setup voice-setup voice"
A_DEST="$HOME/.claude/agents"; C_DEST="$HOME/.claude/commands"
mkdir -p "$A_DEST" "$C_DEST"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd || echo "")"
get() { # $1 = repo path, $2 = destination
  if [ -n "$SRC" ] && [ -f "$SRC/$1" ]; then cp "$SRC/$1" "$2"
  else curl -fsSL "$REPO_RAW/$1" -o "$2"; fi
}
for a in $AGENTS; do get "agents/$a.md" "$A_DEST/$a.md"; echo "  ✅ $a"; done
for c in $COMMANDS; do get "commands/$c.md" "$C_DEST/$c.md"; echo "  ✅ /$c"; done
echo ""
echo "🎉 Editz AI team install ho gayi! (6 agents + /meeting + /editz-setup + /voice-setup + /voice)"
echo "Ab: kisi bhi folder mein 'claude' chalao aur type karo:  /meeting"
