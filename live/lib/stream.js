// Turns Claude Code `--output-format stream-json --verbose` lines into simple meeting events.
// Learned from a real /meeting run: subagents may run in the background, so "done" comes from
// system/task_notification (not from the "Async agent launched" tool result), and one run can emit several results.
const core = require("../../meeting-screen/src/core.js");
const { extractMeetingLines, otherText } = require("./lines.js");

const SUBAGENT_TOOLS = new Set(["Task", "Agent"]);
const resultText = (c) => (Array.isArray(c.content) ? c.content.map((x) => (x && x.text) || "").join("\n") : String(c.content || ""));

class StreamTracker {
  constructor() {
    this.tasks = new Map(); // tool_use id -> { agent, started, done }
    this.sessionId = null;
    this.buffer = "";
  }

  // Raw stdout chunk -> events (handles lines split across chunks).
  feedChunk(chunk) {
    this.buffer += chunk;
    const parts = this.buffer.split(/\r?\n/);
    this.buffer = parts.pop();
    return parts.flatMap((l) => this.feedLine(l));
  }

  feedLine(line) {
    if (!line || !line.trim()) return [];
    let obj;
    try {
      obj = JSON.parse(line);
    } catch {
      return [];
    }
    return this.feed(obj);
  }

  task(id, subagentType) {
    if (!this.tasks.has(id)) this.tasks.set(id, { agent: core.agentIdFrom(subagentType) || "lead", started: false, done: false });
    return this.tasks.get(id);
  }
  start(id, subagentType, out) {
    const t = this.task(id, subagentType);
    if (!t.started) { t.started = true; out.push({ type: "working", agent: t.agent }); }
  }
  finish(id, out) {
    const t = this.tasks.get(id);
    if (t && !t.done) { t.done = true; out.push({ type: "done", agent: t.agent }); }
    return t;
  }

  feed(o) {
    if (!o || typeof o !== "object") return [];
    const out = [];
    if (o.type === "system") {
      if (o.subtype === "init" && o.session_id && o.session_id !== this.sessionId) {
        this.sessionId = o.session_id;
        out.push({ type: "session", id: o.session_id });
      } else if (o.subtype === "task_started" && o.tool_use_id && o.subagent_type) {
        this.start(o.tool_use_id, o.subagent_type, out);
      } else if (o.subtype === "task_notification" && o.tool_use_id) {
        this.finish(o.tool_use_id, out);
      }
      return out;
    }
    if (o.parent_tool_use_id) return out; // a subagent's own messages: we get its hand-back instead
    const content = o.message && Array.isArray(o.message.content) ? o.message.content : [];

    if (o.type === "assistant") {
      for (const c of content) {
        if (c.type === "tool_use" && SUBAGENT_TOOLS.has(c.name)) {
          this.start(c.id, c.input && c.input.subagent_type, out);
        } else if (c.type === "text" && c.text) {
          for (const l of extractMeetingLines(c.text)) out.push({ type: "line", agent: l.agent, text: l.text });
          const rest = otherText(c.text);
          if (rest) out.push({ type: "chat", text: rest });
        }
      }
    } else if (o.type === "user") {
      for (const c of content) {
        if (c.type !== "tool_result" || !this.tasks.has(c.tool_use_id)) continue;
        const text = resultText(c);
        if (/Async agent launched/i.test(text)) continue; // background agent only started
        const t = this.finish(c.tool_use_id, out);
        const own = extractMeetingLines(text).find((l) => l.agent === t.agent);
        if (own) out.push({ type: "line", agent: t.agent, text: own.text });
      }
    } else if (o.type === "result") {
      out.push({
        type: "result",
        ok: !o.is_error && o.subtype === "success",
        text: typeof o.result === "string" ? o.result : "",
        sessionId: o.session_id || this.sessionId,
        cost: o.total_cost_usd,
        denied: (o.permission_denials || []).map((d) => d.tool_name).filter(Boolean),
      });
    }
    return out;
  }
}

module.exports = { StreamTracker };
