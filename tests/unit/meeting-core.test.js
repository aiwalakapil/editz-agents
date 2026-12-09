// Unit tests for meeting-screen/src/core.js (pure logic, no DOM).
const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../../meeting-screen/src/core.js");

test("AGENTS has the 7 team members with name + emoji", () => {
  assert.deepEqual(Object.keys(core.AGENTS), ["lead", "research", "script", "voice", "visual", "editor", "dm"]);
  for (const a of Object.values(core.AGENTS)) {
    assert.ok(a.name && a.emoji, "every agent needs name and emoji");
  }
});

test("agentIdFrom understands file names, display names and short ids", () => {
  assert.equal(core.agentIdFrom("research-agent"), "research");
  assert.equal(core.agentIdFrom("Script Agent"), "script");
  assert.equal(core.agentIdFrom("**DM Agent**"), "dm");
  assert.equal(core.agentIdFrom("editor"), "editor");
  assert.equal(core.agentIdFrom("Team Lead"), "lead");
  assert.equal(core.agentIdFrom("visual-agent"), "visual");
  assert.equal(core.agentIdFrom("🎙️ Voice Agent"), "voice");
  assert.equal(core.agentIdFrom("thumbnail-agent"), null);
  assert.equal(core.agentIdFrom(""), null);
  assert.equal(core.agentIdFrom(undefined), null);
});

test("normalizeMeeting: empty / wrong input gives a safe default + a Hinglish error", () => {
  for (const bad of [null, undefined, 42, "x", []]) {
    const { meeting, errors } = core.normalizeMeeting(bad);
    assert.equal(meeting.status, "running");
    assert.deepEqual(meeting.lines, []);
    assert.equal(meeting.working, null);
    assert.ok(errors.length >= 1);
  }
});

test("normalizeMeeting: keeps good data, sorts lines, fills missing n", () => {
  const { meeting, errors } = core.normalizeMeeting({
    title: "  AI Team · client  ",
    boss: { name: "Kapil", photo: "boss.jpg" },
    status: "done",
    working: null,
    lines: [
      { n: 2, agent: "script", text: " Boss, script ready. " },
      { n: 1, agent: "research-agent", text: "Boss, research done.", audio: "meeting-audio/01-research.mp3" },
      { agent: "DM Agent", text: "Boss, DM flow ready." },
    ],
    result: { hook: "Raat 11 baje…", keyword: "CLIENT", next: "Voice banao" },
  });
  assert.deepEqual(errors, []);
  assert.equal(meeting.title, "AI Team · client");
  assert.equal(meeting.boss.name, "Kapil");
  assert.equal(meeting.status, "done");
  assert.deepEqual(meeting.lines.map((l) => [l.n, l.agent]), [[1, "research"], [2, "script"], [3, "dm"]]);
  assert.equal(meeting.lines[1].text, "Boss, script ready.");
  assert.equal(meeting.lines[0].audio, "meeting-audio/01-research.mp3");
  assert.equal(meeting.lines[1].audio, null);
  assert.equal(meeting.result.keyword, "CLIENT");
});

test("normalizeMeeting: bad lines are reported, not fatal", () => {
  const { meeting, errors } = core.normalizeMeeting({
    status: "weird",
    working: "thumbnail",
    lines: [
      { n: 1, agent: "research", text: "" },
      { n: 2, agent: "unknown-agent", text: "Hello" },
      { n: 3, agent: "script", text: "OK line" },
      { n: 3, agent: "script", text: "OK line (fixed)" },
      "not an object",
    ],
  });
  assert.equal(meeting.status, "running");
  assert.equal(meeting.working, null);
  // empty text dropped, unknown agent shown as Team Lead, duplicate n keeps the last one
  assert.deepEqual(meeting.lines.map((l) => [l.n, l.agent, l.text]), [[2, "lead", "Hello"], [3, "script", "OK line (fixed)"]]);
  assert.ok(errors.length >= 4, "errors: " + errors.join(" | "));
});

test("normalizeMeeting: boss defaults to Boss, title defaults", () => {
  const { meeting } = core.normalizeMeeting({ lines: [] });
  assert.equal(meeting.boss.name, "Boss");
  assert.equal(meeting.boss.photo, null);
  assert.ok(meeting.title.length > 0);
});

test("newLines returns only lines whose n was not seen before", () => {
  const a = core.normalizeMeeting({ lines: [{ n: 1, agent: "research", text: "a" }] }).meeting;
  const b = core.normalizeMeeting({ lines: [{ n: 1, agent: "research", text: "a" }, { n: 2, agent: "script", text: "b" }] }).meeting;
  assert.deepEqual(core.newLines(a, b).map((l) => l.n), [2]);
  assert.deepEqual(core.newLines(null, b).map((l) => l.n), [1, 2]);
  assert.deepEqual(core.newLines(b, b), []);
});

test("player: plays lines in order, one at a time, never twice", () => {
  const L = (n) => ({ n, agent: "script", text: "t" + n, audio: null });
  let s = core.playerInit();
  s = core.playerReduce(s, { type: "enqueue", lines: [L(1), L(2)] });
  assert.equal(s.playing, null, "nothing plays before start (browser autoplay rule)");
  s = core.playerReduce(s, { type: "start" });
  assert.equal(s.playing.n, 1);
  s = core.playerReduce(s, { type: "enqueue", lines: [L(1), L(2), L(3)] });
  assert.deepEqual(s.queue.map((l) => l.n), [2, 3], "no duplicates in queue");
  s = core.playerReduce(s, { type: "ended" });
  assert.equal(s.playing.n, 2);
  s = core.playerReduce(s, { type: "ended" });
  s = core.playerReduce(s, { type: "ended" });
  assert.equal(s.playing, null);
  assert.deepEqual([...s.played].sort(), [1, 2, 3]);
  s = core.playerReduce(s, { type: "enqueue", lines: [L(2)] });
  assert.equal(s.queue.length, 0, "already played lines never come back");
  s = core.playerReduce(s, { type: "enqueue", lines: [L(4)] });
  assert.equal(s.playing.n, 4, "after start, new lines play right away");
});

test("player: error on a line skips to the next", () => {
  let s = core.playerReduce(core.playerInit(), { type: "enqueue", lines: [{ n: 1 }, { n: 2 }] });
  s = core.playerReduce(s, { type: "start" });
  s = core.playerReduce(s, { type: "error" });
  assert.equal(s.playing.n, 2);
  assert.ok(s.played.has(1));
});

test("player: reducer does not mutate the old state", () => {
  const s0 = core.playerReduce(core.playerInit(), { type: "enqueue", lines: [{ n: 1 }] });
  const s1 = core.playerReduce(s0, { type: "start" });
  assert.equal(s0.playing, null);
  assert.equal(s0.queue.length, 1);
  assert.equal(s1.queue.length, 0);
});

test("speakable strips markdown, emojis and links for the free browser voice", () => {
  assert.equal(core.speakable("📢 **Boss**, `script` ready hai! 🎬 https://x.com/a"), "Boss, script ready hai!");
  assert.equal(core.speakable("  a   b  "), "a b");
  assert.equal(core.speakable(null), "");
});

test("pickVoice prefers Hindi (India), then English (India), then English", () => {
  const v = (lang, name) => ({ lang, name });
  assert.equal(core.pickVoice([v("en-US", "Alex"), v("hi-IN", "Lekha")]).name, "Lekha");
  assert.equal(core.pickVoice([v("en-US", "Alex"), v("en-IN", "Rishi")]).name, "Rishi");
  assert.equal(core.pickVoice([v("fr-FR", "A"), v("en-GB", "Daniel")]).name, "Daniel");
  assert.equal(core.pickVoice([v("fr-FR", "A")]).name, "A");
  assert.equal(core.pickVoice([]), null);
  assert.equal(core.pickVoice(null), null);
});

test("clock formats seconds as mm:ss", () => {
  assert.equal(core.clock(0), "00:00");
  assert.equal(core.clock(65), "01:05");
  assert.equal(core.clock(3599), "59:59");
  assert.equal(core.clock(-3), "00:00");
});

test("parseMeetingScript reads the JSON inside meeting.js", () => {
  const ok = core.parseMeetingScript('window.EDITZ_MEETING = {"status":"done","lines":[]};\n');
  assert.equal(ok.ok, true);
  assert.equal(ok.data.status, "done");
  const bad = core.parseMeetingScript("window.EDITZ_MEETING = {status: done};");
  assert.equal(bad.ok, false);
  assert.match(bad.error, /JSON/);
  const missing = core.parseMeetingScript("console.log(1)");
  assert.equal(missing.ok, false);
});

test("meetingScript writes a file that parseMeetingScript can read back", () => {
  const data = { status: "running", working: "script", lines: [{ n: 1, agent: "research", text: "Boss, \"quote\" </script> test" }] };
  const js = core.meetingScript(data);
  assert.match(js, /^window\.EDITZ_MEETING = /);
  assert.ok(!js.includes("</script>"), "must not break out of a script tag");
  const back = core.parseMeetingScript(js);
  assert.equal(back.ok, true);
  assert.deepEqual(back.data, data);
});

test("displayText removes markdown marks and the 📢 prefix but keeps emoji", () => {
  assert.equal(core.displayText("📢 Boss, **script** ready `now` 🎬"), "Boss, script ready now 🎬");
  assert.equal(core.displayText(null), "");
});

test("timings: reading time and safety timer scale with text and speed", () => {
  assert.equal(core.readMs("", 1), 1500);
  assert.equal(core.readMs("x".repeat(500), 1), 7000);
  assert.equal(core.readMs("x".repeat(50), 2), 1500);
  assert.ok(core.safetyMs("abc", 1) > 2000);
  assert.ok(core.safetyMs("abc", 20) < 200);
});

test("player: hush stops the current line, drops the queue and never replays them", () => {
  const L = (n) => ({ n, agent: "script", text: "line " + n });
  let s = core.playerInit();
  s = core.playerReduce(s, { type: "start" });
  s = core.playerReduce(s, { type: "enqueue", lines: [L(1), L(2), L(3)] });
  assert.equal(s.playing.n, 1);
  s = core.playerReduce(s, { type: "hush" });
  assert.equal(s.playing, null);
  assert.deepEqual(s.queue, []);
  s = core.playerReduce(s, { type: "enqueue", lines: [L(1), L(2), L(3), L(4)] });
  assert.equal(s.playing.n, 4); // only the new line speaks
});

test("player: hush with lines marks them heard without speaking (page reopened)", () => {
  const L = (n) => ({ n, agent: "dm", text: "line " + n });
  let s = core.playerReduce(core.playerInit(), { type: "hush", lines: [L(1), L(2)] });
  s = core.playerReduce(s, { type: "start" });
  s = core.playerReduce(s, { type: "enqueue", lines: [L(1), L(2)] });
  assert.equal(s.playing, null);
});
