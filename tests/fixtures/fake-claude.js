#!/usr/bin/env node
// Stand-in for `claude -p ... --output-format stream-json`: logs its argv, prints a recorded-style stream.
const fs = require("node:fs");
const args = process.argv.slice(2);
if (process.env.FAKE_CLAUDE_LOG) fs.appendFileSync(process.env.FAKE_CLAUDE_LOG, JSON.stringify(args) + "\n");
const prompt = args[args.indexOf("-p") + 1] || "";
const resume = args.includes("--resume") ? args[args.indexOf("--resume") + 1] : null;
const session = resume || "S-fake-1";
const out = (o) => process.stdout.write(JSON.stringify(o) + "\n");
const say = (text) => ({ type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "text", text }] } });
const use = (id, sub) => ({ type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "tool_use", id, name: "Task", input: { subagent_type: sub, description: sub, prompt: "x" } }] } });
const done = (id) => ({ type: "user", parent_tool_use_id: null, message: { content: [{ type: "tool_result", tool_use_id: id, content: [{ type: "text", text: "ok" }] }] } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  if (/fail/.test(prompt)) {
    process.stderr.write("Error: Not logged in · Please run /login\n");
    process.exit(1);
  }
  out({ type: "system", subtype: "init", session_id: session, tools: ["Task"], permissionMode: "acceptEdits" });
  if (/slow/.test(prompt)) { await sleep(60000); }
  const D = Number(process.env.FAKE_CLAUDE_DELAY || 30);
  if (/^\/meeting/.test(prompt)) {
    // Shaped like a real run: sync agents with hand-backs, one background agent whose line only lands in
    // meeting.js, a result in the middle (lead turn ended while the background agent works), then the rest.
    const path = require("node:path");
    const folder = path.join(process.cwd(), "reels", "2026-12-06-client");
    fs.mkdirSync(folder, { recursive: true });
    const lines = [];
    const writeMeeting = (extra) => fs.writeFileSync(path.join(folder, "meeting.js"), "window.EDITZ_MEETING = " + JSON.stringify({ version: 1, title: "AI Team · client skit", status: "running", working: null, lines, ...extra }) + ";\n");
    const handBack = (id, text) => ({ type: "user", parent_tool_use_id: null, message: { content: [{ type: "tool_result", tool_use_id: id, content: [{ type: "text", text: "[Subagent hand-back] report:\n\n" + text }] }] } });
    out(say("🟢 Meeting shuru · Editz AI Team")); await sleep(D);
    writeMeeting({ working: "research" });
    // 1 research: sync, line printed by the Team Lead
    out(use("tu_1", "research-agent")); out({ type: "system", subtype: "task_started", tool_use_id: "tu_1", subagent_type: "research-agent" }); await sleep(D);
    out({ ...say("📢 🔍 **Research Agent:** inner"), parent_tool_use_id: "tu_1" });
    out({ type: "system", subtype: "task_notification", tool_use_id: "tu_1", status: "completed" });
    out(done("tu_1")); await sleep(D);
    out(say("📢 🔍 **Research Agent:** Boss, 3 hooks diye, meri pick #2.")); await sleep(D);
    lines.push({ n: 1, agent: "research", text: "Boss, 3 hooks diye, meri pick #2." }); writeMeeting({ working: "script" });
    // 2 script: sync, line only inside its hand-back
    out(use("tu_2", "script-agent")); await sleep(D);
    out(handBack("tu_2", "> 📢 ✍️ **Script Agent:** Boss, 45 second ka skit ready.\n\n## Script")); await sleep(D);
    lines.push({ n: 2, agent: "script", text: "Boss, 45 second ka skit ready." }); writeMeeting({ working: "visual" });
    // 3 visual: background; its line only appears in meeting.js
    out({ type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "tool_use", id: "tu_3", name: "Agent", input: { subagent_type: "visual-agent", run_in_background: true } }] } });
    out({ type: "system", subtype: "task_started", tool_use_id: "tu_3", subagent_type: "visual-agent" });
    out({ type: "user", parent_tool_use_id: null, message: { content: [{ type: "tool_result", tool_use_id: "tu_3", content: [{ type: "text", text: "Async agent launched successfully.\nagentId: abc" }] }] } });
    out(say("Visual Agent kaam kar raha hai, report aate hi aage badhenge."));
    out({ type: "result", subtype: "success", is_error: false, result: "Visual Agent kaam kar raha hai", session_id: session, total_cost_usd: 0.1, permission_denials: [] });
    await sleep(D * 4);
    lines.push({ n: 3, agent: "visual", text: "Boss, 3 prompts ready." }); writeMeeting({ working: "dm" });
    out({ type: "system", subtype: "task_notification", tool_use_id: "tu_3", status: "completed" }); await sleep(D);
    // 4 dm, 5 editor: sync, Team Lead prints the lines
    const rest = [["tu_4", "dm-agent", "💬", "DM", "dm", "Boss, CLIENT keyword ka flow ready."], ["tu_5", "editor-agent", "✂️", "Editor", "editor", "Boss, edit plan ready."]];
    for (const [id, sub, emo, name, ag, line] of rest) {
      out(use(id, sub)); await sleep(D);
      out(done(id)); await sleep(D);
      out(say("📢 " + emo + " **" + name + " Agent:** " + line)); await sleep(D);
      lines.push({ n: lines.length + 1, agent: ag, text: line }); writeMeeting({ working: null });
    }
    const summary = '✅ Meeting khatam · Reel Pack: reels/2026-12-06-client/\nHook: "Raat 11 baje client ka message"\nKeyword: CLIENT\nNext step: 02-script.md check karo';
    writeMeeting({ status: "done", result: { hook: "Raat 11 baje client ka message", keyword: "CLIENT", next: "02-script.md check karo" } });
    out(say(summary));
    out({ type: "result", subtype: "success", is_error: false, result: summary, session_id: session, total_cost_usd: 0.42, permission_denials: [] });
    await sleep(D * 3); // process keeps running a moment after the last result
  } else {
    out(say("Theek hai Boss, hook chhota kar diya."));
    out({ type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "text", text: "📢 ✍️ **Script Agent:** Boss, naya hook: \"11 baje ka message?\"" }] } });
    out({ type: "result", subtype: "success", is_error: false, result: "ok", session_id: session, total_cost_usd: 0.05, permission_denials: [{ tool_name: "Bash" }] });
  }
})();
