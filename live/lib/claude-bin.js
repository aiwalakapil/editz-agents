// Finds the Claude Code program (Windows npm install = native claude.exe behind a .cmd shim).
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

function findClaude(env = process.env) {
  const c = [
    env.CLAUDE_BIN,
    env.APPDATA && path.join(env.APPDATA, "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe"),
    path.join(os.homedir(), ".local/bin/claude.exe"),
    path.join(os.homedir(), ".local/bin/claude"),
    path.join(os.homedir(), ".claude/local/claude"),
    "/opt/homebrew/bin/claude",
    "/usr/local/bin/claude",
  ].filter(Boolean);
  return c.find((p) => fs.existsSync(p)) || (process.platform === "win32" ? null : "claude");
}
module.exports = { findClaude };
