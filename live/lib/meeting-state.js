// Server-side meeting, in the same shape as meeting.js, so the Meeting Screen code can show it.
// Lines come from 3 places (hand-backs, Team Lead text, meeting.js); each agent speaks once per turn.
const core = require("../../meeting-screen/src/core.js");

class MeetingState {
  constructor({ boss = "Boss", title = "Editz AI Team · Live" } = {}) {
    this.m = { version: 1, title, boss: { name: boss, photo: null }, status: "done", working: null, lines: [], result: { hook: null, keyword: null, next: null } };
    this.turnAgents = new Set();
    this.fileSeen = new Map(); // meeting.js path -> Set of its line numbers already handled
    this.lastN = 0; // line numbers keep growing, so a page that saw old lines still plays the new ones
  }
  startTurn(text) {
    this.m.status = "running";
    this.m.working = null;
    this.turnAgents = new Set();
    const idea = String(text || "").replace(/^\/meeting\s*/i, "").trim();
    if (/^\/meeting/i.test(String(text || "").trim())) {
      // a new meeting starts with a clean board (old lines stay in their reels/ folder)
      this.m.lines = [];
      this.m.result = { hook: null, keyword: null, next: null };
    }
    if (/^\/meeting/i.test(String(text || "").trim()) && idea) this.m.title = "AI Team · " + (idea.length > 48 ? idea.slice(0, 47) + "…" : idea);
  }
  addLine(agent, text) {
    if (!agent || !text || this.turnAgents.has(agent)) return false;
    if (this.m.lines.some((l) => l.agent === agent && l.text === text)) return false;
    this.m.lines.push({ n: ++this.lastN, agent, text });
    this.turnAgents.add(agent);
    return true;
  }
  apply(ev) {
    const m = this.m;
    switch (ev && ev.type) {
      case "working": m.working = ev.agent; return true;
      case "done": if (m.working === ev.agent) m.working = null; return true;
      case "line": return this.addLine(ev.agent, ev.text);
      case "result": {
        m.status = "done";
        m.working = null;
        const grab = (re) => { const x = re.exec(ev.text || ""); return x ? x[1].replace(/^["“'*]+|["”'*]+$/g, "").trim() : null; };
        m.result = {
          hook: grab(/Hook:\s*(.+)/i) || m.result.hook,
          keyword: grab(/Keyword:\s*\**([^\s·,*]+)/i) || m.result.keyword,
          next: grab(/Next step:\s*(.+)/i) || m.result.next,
        };
        return true;
      }
    }
    return false;
  }
  // Lines already in a meeting.js before this turn started: never speak them again.
  markSeen(file, data) {
    const seen = this.fileSeen.get(file) || new Set();
    for (const l of core.normalizeMeeting(data).meeting.lines) seen.add(l.n);
    this.fileSeen.set(file, seen);
  }
  // New lines the Team Lead wrote into meeting.js. Returns true if anything changed.
  mergeFile(file, data) {
    const fm = core.normalizeMeeting(data).meeting;
    const seen = this.fileSeen.get(file) || new Set();
    this.fileSeen.set(file, seen);
    let changed = false;
    for (const l of fm.lines) {
      if (seen.has(l.n)) continue;
      seen.add(l.n);
      if (this.addLine(l.agent, l.text)) changed = true;
    }
    for (const k of ["hook", "keyword", "next"]) {
      if (fm.result[k] && fm.result[k] !== this.m.result[k]) { this.m.result[k] = fm.result[k]; changed = true; }
    }
    if (fm.title && fm.title !== "Editz AI Team · Meeting" && fm.title !== this.m.title) { this.m.title = fm.title; changed = true; }
    return changed;
  }
  setAudio(n, url) {
    const l = this.m.lines.find((x) => x.n === n);
    if (l) l.audio = url;
  }
  lineText(n) {
    const l = this.m.lines.find((x) => x.n === n);
    return l ? l.text : null;
  }
  snapshot() { return JSON.parse(JSON.stringify(this.m)); }
}
module.exports = { MeetingState };
