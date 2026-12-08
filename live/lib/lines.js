// Finds team-meeting report lines ("📢 🔍 **Research Agent:** Boss, ...") inside Claude's text.
const core = require("../../meeting-screen/src/core.js");

const LINE = /^\s*>?\s*📢\s*(?:[^\sA-Za-z*]+\s*)?\**\s*([A-Za-z][A-Za-z ]*?Agent|Team Lead)\s*\**\s*:\s*\**\s*(.+?)\s*$/u;

function parseLine(raw) {
  const m = LINE.exec(raw);
  if (!m) return null;
  const agent = core.agentIdFrom(m[1]);
  const text = m[2].replace(/^\*+|\*+$/g, "").trim();
  if (!agent || !text) return null;
  return { agent, text };
}

function extractMeetingLines(text) {
  if (!text) return [];
  return String(text).split(/\r?\n/).map(parseLine).filter(Boolean);
}

// Text that is not a meeting line (for the chat log).
function otherText(text) {
  if (!text) return "";
  return String(text).split(/\r?\n/).filter((l) => !parseLine(l)).join("\n").trim();
}

module.exports = { extractMeetingLines, otherText, parseLine };
