// Unit tests for the live "talk and it gets done" app (live/lib/*). Pure logic, no network, no Claude.
const test = require("node:test");
const assert = require("node:assert/strict");
const { extractMeetingLines } = require("../../live/lib/lines.js");
const { StreamTracker } = require("../../live/lib/stream.js");
const { buildClaudeArgs, LEAD_PROMPT, ALLOWED_TOOLS } = require("../../live/lib/args.js");
const { parseVoiceCast, voiceIdFor, castFor, FREE_VOICES } = require("../../live/lib/cast.js");
const { Budget, estimateCredits } = require("../../live/lib/budget.js");
const sec = require("../../live/lib/security.js");
const { MeetingState } = require("../../live/lib/meeting-state.js");

// ---------- lines ----------
test("extractMeetingLines finds 📢 agent lines in Team Lead text", () => {
  const txt = [
    "Meeting started!",
    "📢 🔍 **Research Agent:** Boss, I gave 3 hooks, my pick #2.",
    "> 📢 ✍️ **Script Agent:** Boss, 50 second skit is ready.",
    "📢 💬 **DM Agent**: Boss, CLIENT flow ready.",
    "📢 🎙️ Voice Agent: Boss will speak it, best choice 💪",
    "Research Agent said the skit will work.", // plain sentence, not a report
  ].join("\n");
  assert.deepEqual(extractMeetingLines(txt), [
    { agent: "research", text: "Boss, I gave 3 hooks, my pick #2." },
    { agent: "script", text: "Boss, 50 second skit is ready." },
    { agent: "dm", text: "Boss, CLIENT flow ready." },
    { agent: "voice", text: "Boss will speak it, best choice 💪" },
  ]);
  assert.deepEqual(extractMeetingLines(""), []);
  assert.deepEqual(extractMeetingLines(null), []);
});

// ---------- stream tracker ----------
const init = { type: "system", subtype: "init", session_id: "S1", tools: ["Task", "Read"] };
const taskUse = (id, sub) => ({ type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "tool_use", id, name: "Task", input: { subagent_type: sub, description: "x", prompt: "y" } }] } });
const taskDone = (id) => ({ type: "user", parent_tool_use_id: null, message: { content: [{ type: "tool_result", tool_use_id: id, content: [{ type: "text", text: "ok" }] }] } });
const say = (text, parent = null) => ({ type: "assistant", parent_tool_use_id: parent, message: { content: [{ type: "text", text }] } });

test("StreamTracker: session, working/done per subagent, lines, chat, result", () => {
  const t = new StreamTracker();
  const ev = [];
  const push = (o) => ev.push(...t.feed(o));
  push(init);
  push(say("🟢 Meeting started · Editz AI Team"));
  push(taskUse("tu_1", "research-agent"));
  push(say("📢 🔍 **Research Agent:** inner subagent text", "tu_1")); // subagent's own text: ignored
  push(taskDone("tu_1"));
  push(say("📢 🔍 **Research Agent:** Boss, I gave 3 hooks."));
  push({ type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "tool_use", id: "tu_2", name: "Agent", input: { subagent_type: "dm-agent" } }] } });
  push(taskDone("tu_2"));
  push({ type: "result", subtype: "success", is_error: false, result: "done", session_id: "S1", total_cost_usd: 0.12, permission_denials: [{ tool_name: "Bash" }] });
  assert.deepEqual(ev.map((e) => e.type), ["session", "chat", "working", "done", "line", "working", "done", "result"]);
  assert.equal(ev[0].id, "S1");
  assert.equal(ev[1].text, "🟢 Meeting started · Editz AI Team");
  assert.deepEqual(ev[2], { type: "working", agent: "research" });
  assert.deepEqual(ev[3], { type: "done", agent: "research" });
  assert.deepEqual(ev[4], { type: "line", agent: "research", text: "Boss, I gave 3 hooks." });
  assert.equal(ev[5].agent, "dm");
  assert.deepEqual(ev[7], { type: "result", ok: true, text: "done", sessionId: "S1", cost: 0.12, denied: ["Bash"] });
});

test("StreamTracker: text with meeting lines also gives the rest as chat; junk lines never throw", () => {
  const t = new StreamTracker();
  const ev = t.feedLine(JSON.stringify(say("Here is the update:\n📢 ✂️ **Editor Agent:** Boss, edit plan ready.")));
  assert.deepEqual(ev.map((e) => e.type), ["line", "chat"]);
  assert.equal(ev[1].text, "Here is the update:");
  assert.deepEqual(t.feedLine("not json {"), []);
  assert.deepEqual(t.feedLine(""), []);
  assert.deepEqual(t.feed({ type: "rate_limit_event" }), []);
  const unknownSub = t.feed(taskUse("tu_9", "general-purpose"));
  assert.deepEqual(unknownSub, [{ type: "working", agent: "lead" }]);
});

test("StreamTracker: error result", () => {
  const t = new StreamTracker();
  const [e] = t.feed({ type: "result", subtype: "error_max_turns", is_error: true, result: "", session_id: "S2" });
  assert.equal(e.ok, false);
  assert.equal(e.sessionId, "S2");
});

// ---------- args ----------
test("buildClaudeArgs: headless stream, safe permissions, resume when we have a session", () => {
  const a = buildClaudeArgs({ text: "/meeting client skit" });
  assert.deepEqual(a.slice(0, 2), ["-p", "/meeting client skit"]);
  assert.ok(a.includes("stream-json") && a.includes("--verbose"));
  assert.equal(a[a.indexOf("--permission-mode") + 1], "acceptEdits");
  assert.ok(a.includes("--append-system-prompt"));
  assert.ok(!a.includes("--resume"));
  const joined = a.join(" ");
  assert.doesNotMatch(joined, /bypassPermissions|dangerously/);
  const b = buildClaudeArgs({ text: "make the hook shorter", sessionId: "S1" });
  assert.equal(b[b.indexOf("--resume") + 1], "S1");
  assert.ok(ALLOWED_TOOLS.every((t) => !/^Bash$|Bash\(\*|curl|rm/.test(t)), "no open shell, no curl, no rm");
  assert.match(LEAD_PROMPT, /Meeting Screen/);
  assert.throws(() => buildClaudeArgs({ text: "  " }), /empty/);
});

// ---------- cast ----------
test("parseVoiceCast reads the profile line and voiceIdFor maps free voices", () => {
  const md = "- Voice cast (ElevenLabs, from /voice-setup): Boss = Liam, Research = Jessica, Script = Charlie, DM Agent = Lily\n- Voice model: eleven_flash_v2_5";
  const cast = parseVoiceCast(md);
  assert.deepEqual(cast, { lead: "Liam", research: "Jessica", script: "Charlie", dm: "Lily" });
  assert.equal(voiceIdFor("Jessica"), "cgSgspJ2msm6clMCkdW9");
  assert.equal(voiceIdFor("jessica"), "cgSgspJ2msm6clMCkdW9");
  assert.equal(voiceIdFor("Nobody"), null);
  assert.equal(Object.keys(FREE_VOICES).length, 21);
  const full = castFor(md);
  assert.equal(full.research, "Jessica");
  for (const id of ["lead", "research", "script", "voice", "visual", "editor", "dm"]) assert.ok(voiceIdFor(full[id]), id);
  assert.equal(new Set(Object.values(castFor(""))).size, 7, "default cast: everyone gets a different voice");
});

// ---------- budget ----------
test("estimateCredits and Budget guard ElevenLabs spending", () => {
  assert.equal(estimateCredits("abcd", "eleven_flash_v2_5"), 2);
  assert.equal(estimateCredits("abcd", "eleven_v3"), 4);
  assert.equal(estimateCredits("abc", "eleven_flash_v2_5"), 2, "rounds up");
  const b = new Budget(10);
  assert.equal(b.canSpend(10), true);
  b.spend(8);
  assert.equal(b.left(), 2);
  assert.equal(b.canSpend(3), false);
  assert.throws(() => b.spend(3), /budget/);
});

// ---------- security ----------
test("security: only localhost Host/Origin, token compare is exact", () => {
  assert.equal(sec.hostOk("127.0.0.1:4747", 4747), true);
  assert.equal(sec.hostOk("localhost:4747", 4747), true);
  assert.equal(sec.hostOk("evil.com:4747", 4747), false);
  assert.equal(sec.hostOk("127.0.0.1:9999", 4747), false);
  assert.equal(sec.hostOk(undefined, 4747), false);
  assert.equal(sec.originOk(undefined, 4747), true, "same-origin GETs may have no Origin");
  assert.equal(sec.originOk("http://127.0.0.1:4747", 4747), true);
  assert.equal(sec.originOk("https://evil.com", 4747), false);
  const tok = sec.newToken();
  assert.match(tok, /^[a-f0-9]{32,}$/);
  assert.equal(sec.tokenOk(tok, tok), true);
  assert.equal(sec.tokenOk(tok, "f".repeat(tok.length) === tok ? "e".repeat(tok.length) : "f".repeat(tok.length)), false);
  assert.equal(sec.tokenOk(tok, tok + "a"), false);
  assert.equal(sec.tokenOk(tok, undefined), false);
  assert.equal(sec.tokenOk(tok, ""), false);
});

// ---------- meeting state (server side, same shape as meeting.js) ----------
test("MeetingState turns stream events into the Meeting Screen format", () => {
  const core = require("../../meeting-screen/src/core.js");
  const m = new MeetingState({ boss: "Kapil" });
  m.startTurn("/meeting client skit");
  m.apply({ type: "working", agent: "research" });
  assert.equal(m.snapshot().working, "research");
  assert.equal(m.snapshot().status, "running");
  m.apply({ type: "done", agent: "research" });
  m.apply({ type: "line", agent: "research", text: "Boss, 3 hooks." });
  m.apply({ type: "line", agent: "research", text: "Boss, 3 hooks." }); // same line twice: kept once
  m.apply({ type: "working", agent: "script" });
  m.apply({ type: "line", agent: "script", text: "Boss, skit ready." });
  m.apply({ type: "result", ok: true, text: "Keyword: CLIENT", sessionId: "S1" });
  const s = m.snapshot();
  assert.equal(s.status, "done");
  assert.equal(s.working, null);
  assert.deepEqual(s.lines.map((l) => [l.n, l.agent]), [[1, "research"], [2, "script"]]);
  assert.deepEqual(core.normalizeMeeting(s).errors, []);
  // next turn keeps old lines and numbering (screen must not replay them)
  m.startTurn("make the hook shorter");
  m.apply({ type: "line", agent: "script", text: "Boss, new hook." });
  assert.deepEqual(m.snapshot().lines.map((l) => l.n), [1, 2, 3]);
  assert.equal(m.snapshot().status, "running");
  m.setAudio(3, "/api/tts/3.mp3");
  assert.equal(m.snapshot().lines[2].audio, "/api/tts/3.mp3");
  assert.equal(m.lineText(3), "Boss, new hook.");
  assert.equal(m.lineText(99), null);
});

test("StreamTracker.feedChunk joins JSON lines split across stdout chunks", () => {
  const t = new StreamTracker();
  const a = JSON.stringify(init) + "\n" + JSON.stringify(say("📢 🔍 **Research Agent:** Boss, ok."));
  const ev1 = t.feedChunk(a.slice(0, 30));
  const ev2 = t.feedChunk(a.slice(30) + "\n");
  assert.deepEqual([...ev1, ...ev2].map((e) => e.type), ["session", "line"]);
});

// ---------- real Claude Code recording (sanitized): background agents, hand-backs, several results ----------
const fs = require("node:fs");
const path = require("node:path");
const REAL = fs.readFileSync(path.join(__dirname, "../fixtures/real-meeting.jsonl"), "utf8");

test("real recording: every agent starts and finishes at the right time (background agents too)", () => {
  const t = new StreamTracker();
  const ev = t.feedChunk(REAL + "\n");
  const starts = ev.filter((e) => e.type === "working").map((e) => e.agent);
  const dones = ev.filter((e) => e.type === "done").map((e) => e.agent);
  assert.deepEqual(starts, ["research", "script", "voice", "visual", "dm", "editor"], "each start once");
  assert.deepEqual([...dones].sort(), ["dm", "editor", "research", "script", "visual", "voice"], "each done once");
  // background voice agent: launched, but done only after the visual + dm launches (not at "Async agent launched")
  const idx = (type, agent) => ev.findIndex((e) => e.type === type && e.agent === agent);
  assert.ok(idx("done", "voice") > idx("working", "dm"), "voice done comes after dm started");
  assert.ok(idx("done", "research") < idx("working", "script"));
});

test("real recording: report lines come from hand-backs and Team Lead text", () => {
  const t = new StreamTracker();
  const ev = t.feedChunk(REAL + "\n");
  const lineAgents = new Set(ev.filter((e) => e.type === "line").map((e) => e.agent));
  for (const a of ["research", "script", "voice", "visual", "dm", "editor"]) assert.ok(lineAgents.has(a), a + " has a line");
  assert.equal(ev.filter((e) => e.type === "result").length, 3, "background agents => several results in one run");
});

test("StreamTracker: async launch result is not 'done'; task_notification is", () => {
  const t = new StreamTracker();
  const ev = [];
  const push = (o) => ev.push(...t.feed(o));
  push({ type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "tool_use", id: "A1", name: "Agent", input: { subagent_type: "voice-agent", run_in_background: true } }] } });
  push({ type: "system", subtype: "task_started", tool_use_id: "A1", subagent_type: "voice-agent" });
  push({ type: "user", parent_tool_use_id: null, message: { content: [{ type: "tool_result", tool_use_id: "A1", content: [{ type: "text", text: "Async agent launched successfully.\nagentId: x" }] }] } });
  assert.deepEqual(ev.map((e) => e.type), ["working"]);
  push({ type: "system", subtype: "task_notification", tool_use_id: "A1", status: "completed" });
  assert.deepEqual(ev.map((e) => e.type), ["working", "done"]);
  push({ type: "system", subtype: "task_notification", tool_use_id: "A1", status: "completed" });
  assert.equal(ev.length, 2, "done only once");
});

test("StreamTracker: sync hand-back gives the agent's own meeting line", () => {
  const t = new StreamTracker();
  t.feed({ type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "tool_use", id: "B1", name: "Agent", input: { subagent_type: "script-agent" } }] } });
  const ev = t.feed({ type: "user", parent_tool_use_id: null, message: { content: [{ type: "tool_result", tool_use_id: "B1", content: [{ type: "text", text: "[Subagent hand-back] ...\n\n> 📢 ✍️ **Script Agent:** Boss, script ready.\n\n## Script\n..." }] }] } });
  assert.deepEqual(ev, [{ type: "done", agent: "script" }, { type: "line", agent: "script", text: "Boss, script ready." }]);
});

test("MeetingState: one line per agent per turn, and lines merged from meeting.js", () => {
  const m = new MeetingState();
  m.startTurn("/meeting x");
  m.apply({ type: "line", agent: "research", text: "Boss, A." });
  m.apply({ type: "line", agent: "research", text: "Boss, A (the Team Lead reworded it a little)." });
  const file = { lines: [{ n: 1, agent: "research", text: "Boss, A!" }, { n: 2, agent: "script", text: "Boss, B." }], status: "running", working: "dm" };
  assert.equal(m.mergeFile("reels/x/meeting.js", file), true);
  assert.deepEqual(m.snapshot().lines.map((l) => [l.agent, l.text]), [["research", "Boss, A."], ["script", "Boss, B."]]);
  assert.equal(m.mergeFile("reels/x/meeting.js", file), false, "nothing new");
  m.apply({ type: "line", agent: "script", text: "Boss, B again." });
  assert.equal(m.snapshot().lines.length, 2, "script already spoke this turn");
  // follow-up turn: old file lines are not re-added, only new ones
  m.startTurn("make the hook shorter");
  const file2 = { lines: [...file.lines, { n: 3, agent: "script", text: "Boss, new hook." }], status: "done", result: { keyword: "CLIENT" } };
  assert.equal(m.mergeFile("reels/x/meeting.js", file2), true);
  assert.deepEqual(m.snapshot().lines.map((l) => l.text), ["Boss, A.", "Boss, B.", "Boss, new hook."]);
  assert.equal(m.snapshot().result.keyword, "CLIENT");
  assert.equal(m.snapshot().status, "running", "file status never ends the turn; the process exit does");
});

test("MeetingState: a new /meeting clears the board, follow-ups keep it, line numbers keep growing", () => {
  const core = require("../../meeting-screen/src/core.js");
  const m = new MeetingState();
  m.startTurn("/meeting first reel");
  m.apply({ type: "line", agent: "research", text: "Boss, A." });
  m.apply({ type: "result", ok: true, text: "Hook: old hook" });
  const first = m.snapshot();
  m.startTurn("Editor Agent, give the edit guideline"); // follow-up: same board
  m.apply({ type: "line", agent: "editor", text: "Boss, B." });
  assert.equal(m.snapshot().lines.length, 2);
  m.startTurn("/meeting second reel"); // new meeting: clean board
  const clean = m.snapshot();
  assert.equal(clean.lines.length, 0);
  assert.equal(clean.result.hook, null);
  m.apply({ type: "line", agent: "research", text: "Boss, C." });
  const next = m.snapshot();
  assert.equal(next.lines[0].n, 3);
  assert.equal(core.newLines(first, next).length, 1, "a page that saw the old meeting still gets the new line");
});
