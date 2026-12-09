// Command line for one headless Claude Code turn. Safe permissions only (never bypass).
const ALLOWED_TOOLS = ["Read", "Write", "Edit", "Glob", "Grep", "WebSearch", "WebFetch", "Task", "Agent", "Bash(mkdir:*)", "Bash(cp:*)", "Bash(ls:*)"];

const LEAD_PROMPT = [
  "Live mode: the Boss is talking to you through the Editz Live app (their voice becomes text).",
  "The app shows its own Meeting Screen and speaks every 📢 line. In /meeting step 4b only write and update meeting.js (point 3 and the updates); do not copy or open meeting.html.",
  "Always print each agent's report as one meeting line: 📢 <emoji> **<Name> Agent:** Boss, ...",
  "Follow-up messages (not a new /meeting): if the Boss names an agent (e.g. 'Script Agent, ...'), call ONLY that agent and print ONLY its one new 📢 line; never repeat or re-print other agents' earlier lines, and do not rewrite earlier lines in meeting.js (only append new ones). If no agent is named, answer yourself in 1-3 sentences and call an agent only if the question really needs its work.",
  "Keep your own replies short, spoken-style Hinglish (1-3 sentences). If you need answers, ask max 2 short questions.",
  "Never spend ElevenLabs credits and never run /voice (the app handles voices). Never post, never send DMs.",
].join(" ");

function buildClaudeArgs({ text, sessionId } = {}) {
  const t = typeof text === "string" ? text.trim() : "";
  if (!t) throw new Error("text khali hai");
  const args = ["-p", t, "--output-format", "stream-json", "--verbose", "--permission-mode", "acceptEdits", "--append-system-prompt", LEAD_PROMPT];
  if (sessionId) args.push("--resume", sessionId);
  args.push("--allowedTools", ...ALLOWED_TOOLS);
  return args;
}

module.exports = { buildClaudeArgs, LEAD_PROMPT, ALLOWED_TOOLS };
