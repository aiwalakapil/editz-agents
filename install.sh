#!/usr/bin/env bash
# Copies the Editz agents into Claude Code's user agents folder.
set -euo pipefail
DEST="$HOME/.claude/agents"
mkdir -p "$DEST"
cp "$(dirname "$0")"/agents/*.md "$DEST/"
echo "Installed $(ls "$(dirname "$0")"/agents/*.md | wc -l | tr -d ' ') agents to $DEST. Restart Claude Code and type /agents."
