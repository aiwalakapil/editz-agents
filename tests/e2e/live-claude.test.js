// Overall test for Part 2 with REAL Claude Code: live server -> claude -p (stream-json) -> events -> state.
// One small turn (one agent, quick mode) + one follow-up that must resume the same session.
// Costs a little Claude usage, so only with EDITZ_E2E=1. ElevenLabs stays off (no credits).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createLiveServer } = require("../../live/server.js");
const { request, sse } = require("../helpers/live.js");
const core = require("../../meeting-screen/src/core.js");

const ON = process.env.EDITZ_E2E === "1";

test("real Claude: an agent works, reports a meeting line, and a follow-up resumes the session", { skip: !ON && "set EDITZ_E2E=1", timeout: 15 * 60 * 1000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "editz-live-e2e-"));
  fs.writeFileSync(path.join(dir, "editz-profile.md"), "# Editz profile\n- Naam (sign-off): Kapil\n- Niche: phone + AI video editing tips\n- Language: Hinglish\n");
  const live = await createLiveServer({ port: 0, cwd: dir, open: false });
  const s = sse(live.port, live.token);
  try {
    await s.waitFor((e) => e.type === "hello");
    const ask = "research-agent ko quick mode mein bulao: 'client raat 11 baje changes bhejta hai' reel ke liye 3 hook options. Koi file mat banao, research-agent ko bhi bolo file save na kare. Uski meeting line 📢 format mein print karo. Koi sawaal mat poochna.";
    assert.equal((await request(live.port, "POST", "/api/say", { body: { text: ask, mode: "chat" }, token: live.token })).status, 202);
    await s.waitFor((e) => e.type === "busy" && e.busy === false, 10 * 60 * 1000);
    const err = s.events.find((e) => e.type === "error");
    assert.equal(err, undefined, err && err.message);
    const states = s.events.filter((e) => e.type === "state").map((e) => e.meeting);
    assert.ok(states.some((m) => m.working === "research"), "research tile glowed while working");
    const last = states[states.length - 1];
    assert.equal(last.status, "done");
    assert.ok(last.lines.some((l) => l.agent === "research"), "research reported: " + JSON.stringify(last.lines));
    assert.deepEqual(core.normalizeMeeting(last).errors, []);
    const r1 = s.events.find((e) => e.type === "result");
    assert.equal(r1.ok, true);

    const before = s.events.length;
    assert.equal((await request(live.port, "POST", "/api/say", { body: { text: "Ek line mein bolo: pehle kaunsa hook pick kiya tha? Koi agent mat bulao.", mode: "chat" }, token: live.token })).status, 202);
    await s.waitFor((e) => s.events.indexOf(e) >= before && e.type === "busy" && e.busy === false, 5 * 60 * 1000);
    const chat = s.events.slice(before).filter((e) => e.type === "chat" && e.who === "lead").map((e) => e.text).join(" ");
    assert.ok(chat.length > 0, "Team Lead answered");
    console.log("Live E2E lines:", last.lines.map((l) => l.agent + ": " + l.text.slice(0, 60)).join(" | "), "\nFollow-up answer:", chat.slice(0, 160));
  } finally { s.close(); await live.close(); }
});
