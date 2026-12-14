#!/usr/bin/env bash
# Editz Agents installer (Mac / Linux / Git Bash).
# One line:  curl -fsSL https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.sh | bash
# From a clone:  bash install.sh
set -euo pipefail
REPO_RAW="https://raw.githubusercontent.com/aiwalakapil/editz-agents/main"
AGENTS="research-agent script-agent voice-agent visual-agent editor-agent dm-agent"
COMMANDS="meeting study editz-setup voice-setup voice"
A_DEST="$HOME/.claude/agents"; C_DEST="$HOME/.claude/commands"; E_DEST="$HOME/.claude/editz"
mkdir -p "$A_DEST" "$C_DEST" "$E_DEST/live/lib" "$E_DEST/meeting-screen/src"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd || echo "")"
get() { # $1 = repo path, $2 = destination
  if [ -n "$SRC" ] && [ -f "$SRC/$1" ]; then cp "$SRC/$1" "$2"
  else curl -fsSL "$REPO_RAW/$1" -o "$2"; fi
}
for a in $AGENTS; do get "agents/$a.md" "$A_DEST/$a.md"; echo "  ✅ $a"; done
for c in $COMMANDS; do get "commands/$c.md" "$C_DEST/$c.md"; echo "  ✅ /$c"; done
get "meeting-screen/meeting.html" "$E_DEST/meeting.html"; echo "  ✅ Meeting Screen (the team's call in your browser)"
LIVE_FILES="live/server.js live/live.html live/lib/args.js live/lib/budget.js live/lib/cast.js live/lib/claude-bin.js live/lib/key-store.js live/lib/lines.js live/lib/meeting-state.js live/lib/security.js live/lib/stream.js meeting-screen/src/core.js"
for f in $LIVE_FILES; do get "$f" "$E_DEST/$f"; done
# Your Editz folder: profile, Insta screenshots, studies and every Reel Pack are saved here.
WORK="$HOME/Editz"; mkdir -p "$WORK"
LAUNCH="$E_DEST/editz-live.command"
cat > "$LAUNCH" <<'EOS'
#!/usr/bin/env bash
cd "$HOME/Editz" || exit 1
command -v node >/dev/null 2>&1 || { echo "Node.js not found: install the LTS from https://nodejs.org, then open this again."; read -r _; exit 1; }
node "$HOME/.claude/editz/live/server.js"
EOS
chmod +x "$LAUNCH"
echo "  ✅ Editz Live (talk to the team, needs Node)"
if [ "$(uname)" = "Darwin" ] && [ -d "$HOME/Desktop" ]; then cp "$LAUNCH" "$HOME/Desktop/Editz Live.command"; echo "  ✅ 'Editz Live' on the Desktop (double-click)"; fi
echo ""
echo "🎉 Editz AI team installed! (6 agents + /meeting + /study + /editz-setup + /voice-setup + /voice)"
echo "Your folder: $WORK  (profile, Insta screenshots, studies and every Reel Pack go here)"
echo "Next: double-click 'Editz Live' on the Desktop  (or: cd ~/Editz && claude  ->  /meeting)"
