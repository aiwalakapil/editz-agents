// Integration: real live server + fake Claude (recorded-style stream) + fake ElevenLabs. No credits, no Claude usage.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { fakeElevenLabs, startLive, request, sse } = require("../helpers/live.js");

const KEY = "sk_test_never_leak_1234567890";
const PROFILE = "- Name (sign-off): Kapil\n- Voice cast (ElevenLabs, from /voice-setup): Boss = Liam, Research = Jessica, Script = Charlie\n";

test("page: served with token + CSP; wrong Host is refused (DNS rebinding)", async () => {
  const live = await startLive();
  try {
    const r = await request(live.port, "GET", "/");
    assert.equal(r.status, 200);
    assert.match(r.headers["content-type"], /text\/html/);
    assert.match(r.headers["content-security-policy"], /default-src 'self'/);
    assert.ok(r.text.includes(live.token), "token in page");
    assert.match(r.text, /EditzCore/);
    const bad = await request(live.port, "GET", "/", { host: "evil.com:" + live.port });
    assert.equal(bad.status, 403);
  } finally { await live.close(); }
});

test("say: needs token, same origin and some text", async () => {
  const live = await startLive();
  try {
    assert.equal((await request(live.port, "POST", "/api/say", { body: { text: "hi" } })).status, 403);
    assert.equal((await request(live.port, "POST", "/api/say", { body: { text: "hi" }, token: "nope" })).status, 403);
    assert.equal((await request(live.port, "POST", "/api/say", { body: { text: "hi" }, token: live.token, origin: "https://evil.com" })).status, 403);
    assert.equal((await request(live.port, "POST", "/api/say", { body: { text: "   " }, token: live.token })).status, 400);
    assert.equal((await request(live.port, "POST", "/api/say", { body: "{bad json", token: live.token })).status, 400);
    assert.equal((await request(live.port, "GET", "/api/events?k=nope")).status, 403);
    assert.equal(live.argsLog().length, 0, "Claude never started");
  } finally { await live.close(); }
});

test("meeting turn: Claude runs headless, events stream in order, state matches the Meeting Screen format", async () => {
  const live = await startLive({ profile: PROFILE });
  const s = sse(live.port, live.token);
  try {
    const hello = await s.waitFor((e) => e.type === "hello");
    assert.equal(hello.busy, false);
    assert.equal(hello.meeting.boss.name, "Kapil");
    const r = await request(live.port, "POST", "/api/say", { body: { text: "client skit", mode: "meeting" }, token: live.token, origin: "http://127.0.0.1:" + live.port });
    assert.equal(r.status, 202);
    const end = await s.waitFor((e) => e.type === "busy" && e.busy === false);
    assert.ok(end);
    const [args] = live.argsLog();
    assert.equal(args[args.indexOf("-p") + 1], "/meeting client skit");
    assert.equal(args[args.indexOf("--permission-mode") + 1], "acceptEdits");
    assert.ok(!args.includes("--resume"));

    const types = s.events.map((e) => e.type);
    assert.equal(types.indexOf("busy"), types.findIndex((t) => t === "busy"));
    const chatBoss = s.events.find((e) => e.type === "chat" && e.who === "boss");
    assert.equal(chatBoss.text, "client skit");
    const workingSeq = s.events.filter((e) => e.type === "state" && e.meeting.working).map((e) => e.meeting.working);
    assert.deepEqual([...new Set(workingSeq)], ["research", "script", "visual", "dm", "editor"]);
    const last = s.events.filter((e) => e.type === "state").pop().meeting;
    assert.equal(last.status, "done");
    assert.deepEqual(last.lines.map((l) => l.agent), ["research", "script", "visual", "dm", "editor"], "visual line came only from meeting.js");
    assert.equal(last.result.keyword, "CLIENT");
    assert.equal(last.title, "AI Team · client skit");
    const res = s.events.find((e) => e.type === "result");
    assert.equal(res.ok, true);
    // the first result (lead waiting for the background agent) must NOT end the meeting
    const firstResultAt = s.events.indexOf(res);
    const after = s.events.slice(firstResultAt).find((e) => e.type === "state");
    assert.equal(after.meeting.status, "running");
    assert.equal(s.events.filter((e) => e.type === "result").length, 2);
    const core = require("../../meeting-screen/src/core.js");
    assert.deepEqual(core.normalizeMeeting(last).errors, []);
  } finally { s.close(); await live.close(); }
});

test("follow-up turn resumes the same Claude session; busy server says 409", async () => {
  const live = await startLive({ delay: 60 });
  const s = sse(live.port, live.token);
  try {
    await s.waitFor((e) => e.type === "hello");
    assert.equal((await request(live.port, "POST", "/api/say", { body: { text: "client skit", mode: "meeting" }, token: live.token })).status, 202);
    assert.equal((await request(live.port, "POST", "/api/say", { body: { text: "one more" }, token: live.token })).status, 409);
    await s.waitFor((e) => e.type === "busy" && e.busy === false, 15000);
    assert.equal((await request(live.port, "POST", "/api/say", { body: { text: "make the hook shorter", mode: "chat" }, token: live.token })).status, 202);
    await s.waitFor((e) => e.type === "result" && e.denied && e.denied.includes("Bash"));
    const [, second] = live.argsLog();
    assert.equal(second[second.indexOf("-p") + 1], "make the hook shorter");
    assert.equal(second[second.indexOf("--resume") + 1], "S-fake-1");
    await s.waitFor((e) => e.type === "state" && e.meeting.lines.length === 6);
  } finally { s.close(); await live.close(); }
});

test("stop: kills a running Claude turn", async () => {
  const live = await startLive();
  const s = sse(live.port, live.token);
  try {
    await s.waitFor((e) => e.type === "hello");
    await request(live.port, "POST", "/api/say", { body: { text: "slow work" }, token: live.token });
    await s.waitFor((e) => e.type === "busy" && e.busy === true);
    assert.equal((await request(live.port, "POST", "/api/stop", { token: live.token })).status, 200);
    await s.waitFor((e) => e.type === "busy" && e.busy === false, 5000);
    assert.ok(s.events.some((e) => e.type === "stopped"));
  } finally { s.close(); await live.close(); }
});

test("Claude error (not logged in) and missing Claude become clear error messages", async () => {
  const live = await startLive();
  const s = sse(live.port, live.token);
  try {
    await s.waitFor((e) => e.type === "hello");
    await request(live.port, "POST", "/api/say", { body: { text: "fail please" }, token: live.token });
    const err = await s.waitFor((e) => e.type === "error");
    assert.match(err.message, /login/i);
    await s.waitFor((e) => e.type === "busy" && e.busy === false);
  } finally { s.close(); await live.close(); }

  const missing = await startLive({ claude: { bin: "C:/does-not/exist/claude.exe", prefix: [] } });
  const s2 = sse(missing.port, missing.token);
  try {
    await s2.waitFor((e) => e.type === "hello");
    await request(missing.port, "POST", "/api/say", { body: { text: "hi" }, token: missing.token });
    const err = await s2.waitFor((e) => e.type === "error");
    assert.match(err.message, /Claude Code not found/);
    await s2.waitFor((e) => e.type === "busy" && e.busy === false);
  } finally { s2.close(); await missing.close(); }
});

test("ElevenLabs: off by default, needs a key, proxies with cast voice, caches, respects budget, never leaks the key", async () => {
  const el = await fakeElevenLabs();
  const nokey = await startLive();
  try {
    const r = await request(nokey.port, "POST", "/api/voice", { body: { on: true }, token: nokey.token });
    assert.equal(r.status, 400);
    assert.equal(r.json.error, "no_key");
  } finally { await nokey.close(); }

  const live = await startLive({ profile: PROFILE, elevenlabs: { key: KEY, base: el.base, budget: 70, model: "eleven_flash_v2_5" } });
  const s = sse(live.port, live.token);
  try {
    const hello = await s.waitFor((e) => e.type === "hello");
    assert.deepEqual({ available: hello.voice.available, on: hello.voice.on }, { available: true, on: false });
    const on = await request(live.port, "POST", "/api/voice", { body: { on: true }, token: live.token });
    assert.equal(on.status, 200);
    assert.equal(on.json.on, true);
    assert.equal(on.json.left, 70);

    await request(live.port, "POST", "/api/say", { body: { text: "client skit", mode: "meeting" }, token: live.token });
    await s.waitFor((e) => e.type === "busy" && e.busy === false);
    const last = s.events.filter((e) => e.type === "state").pop().meeting;
    assert.ok(last.lines.every((l) => /^\/api\/tts\/\d+\.mp3\?k=/.test(l.audio)), JSON.stringify(last.lines));

    // spoken text drops "#" and emoji: line 1 "Boss, I gave 3 hooks, my pick 2." = 32 chars -> 16 credits at 0.5
    assert.equal(last.lines.length, 5);
    const a1 = await request(live.port, "GET", last.lines[0].audio);
    assert.equal(a1.status, 200);
    assert.equal(a1.headers["content-type"], "audio/mpeg");
    assert.equal(a1.buf.toString(), "ID3fake-mp3-bytes");
    assert.equal(el.calls.length, 1);
    assert.equal(el.calls[0].key, KEY);
    assert.match(el.calls[0].url, /^\/v1\/text-to-speech\/cgSgspJ2msm6clMCkdW9\?output_format=mp3_44100_128/, "Research = Jessica");
    assert.deepEqual(el.calls[0].body, { text: "Boss, I gave 3 hooks, my pick 2.", model_id: "eleven_flash_v2_5" });

    const again = await request(live.port, "GET", last.lines[0].audio);
    assert.equal(again.status, 200);
    assert.equal(el.calls.length, 1, "cached, no second spend");

    assert.equal((await request(live.port, "GET", last.lines[1].audio)).status, 200); // script 15 -> 31 spent
    assert.equal((await request(live.port, "GET", last.lines[2].audio)).status, 200); // visual 11 -> 42
    assert.equal((await request(live.port, "GET", last.lines[3].audio)).status, 200); // dm 18 -> 60
    const st = await request(live.port, "POST", "/api/voice", { body: { on: true }, token: live.token });
    assert.equal(st.json.left, 10);
    assert.equal(el.calls.length, 4);
    const over = await request(live.port, "GET", last.lines[4].audio); // editor 11 > 10 left
    assert.equal(over.status, 402);
    assert.equal(el.calls.length, 4, "over budget: ElevenLabs not called");

    // audio needs the token too (another website can't spend your credits)
    assert.equal((await request(live.port, "GET", "/api/tts/1.mp3")).status, 403);
    assert.equal((await request(live.port, "GET", "/api/tts/99.mp3?k=" + live.token)).status, 404);

    const page = await request(live.port, "GET", "/");
    for (const txt of [page.text, s.raw(), on.text, st.text]) assert.ok(!txt.includes(KEY), "key never reaches the browser");
  } finally { s.close(); await live.close(); await el.close(); }
});

test("ElevenLabs: over budget -> 402 without calling ElevenLabs; ElevenLabs error -> 502, nothing spent", async () => {
  const el = await fakeElevenLabs();
  const live = await startLive({ elevenlabs: { key: KEY, base: el.base, budget: 10, model: "eleven_flash_v2_5" } });
  const s = sse(live.port, live.token);
  try {
    await s.waitFor((e) => e.type === "hello");
    await request(live.port, "POST", "/api/voice", { body: { on: true }, token: live.token });
    await request(live.port, "POST", "/api/say", { body: { text: "x", mode: "meeting" }, token: live.token });
    await s.waitFor((e) => e.type === "busy" && e.busy === false);
    const r = await request(live.port, "GET", "/api/tts/1.mp3?k=" + live.token);
    assert.equal(r.status, 402);
    assert.match(r.json.error, /budget/i);
    assert.equal(el.calls.length, 0);
  } finally { s.close(); await live.close(); await el.close(); }

  const bad = await fakeElevenLabs({ status: 401 });
  const live2 = await startLive({ elevenlabs: { key: KEY, base: bad.base, budget: 500, model: "eleven_flash_v2_5" } });
  const s2 = sse(live2.port, live2.token);
  try {
    await s2.waitFor((e) => e.type === "hello");
    await request(live2.port, "POST", "/api/voice", { body: { on: true }, token: live2.token });
    await request(live2.port, "POST", "/api/say", { body: { text: "x", mode: "meeting" }, token: live2.token });
    await s2.waitFor((e) => e.type === "busy" && e.busy === false);
    const r = await request(live2.port, "GET", "/api/tts/1.mp3?k=" + live2.token);
    assert.equal(r.status, 502);
    assert.match(r.json.error, /ElevenLabs/);
    assert.ok(!r.text.includes(KEY));
    const st = await request(live2.port, "POST", "/api/voice", { body: { on: true }, token: live2.token });
    assert.equal(st.json.left, 500, "failed call costs nothing");
  } finally { s2.close(); await live2.close(); await bad.close(); }
});

test("setup: hello tells the page if Claude Code was found (for the Claude button)", async () => {
  const live = await startLive();
  const s = sse(live.port, live.token);
  try {
    const hello = await s.waitFor((e) => e.type === "hello");
    assert.equal(hello.setup.claude, true);
    assert.equal(hello.setup.profile, false);
    assert.equal(hello.setup.shots, 0);
    assert.equal(hello.setup.study, null);
    assert.equal(hello.setup.folder, live.dir);
  } finally { s.close(); await live.close(); }

  const missing = await startLive({ claude: { bin: "C:/does-not/exist/claude.exe", prefix: [] } });
  const s2 = sse(missing.port, missing.token);
  try {
    assert.equal((await s2.waitFor((e) => e.type === "hello")).setup.claude, false);
  } finally { s2.close(); await missing.close(); }
});

test("key box: token needed, bad format never reaches ElevenLabs, wrong key is refused, good key is tested for free and used", async () => {
  const GOOD = "sk_page_key_good_1234567890";
  const el = await fakeElevenLabs({ goodKeys: [GOOD] });
  const live = await startLive({ elevenlabs: { base: el.base, budget: 500, model: "eleven_flash_v2_5" } });
  const s = sse(live.port, live.token);
  const origin = "http://127.0.0.1:" + live.port;
  try {
    const hello = await s.waitFor((e) => e.type === "hello");
    assert.equal(hello.voice.available, false);

    assert.equal((await request(live.port, "POST", "/api/key", { body: { key: GOOD } })).status, 403, "no token");
    assert.equal((await request(live.port, "POST", "/api/key", { body: { key: GOOD }, token: live.token, origin: "https://evil.com" })).status, 403);

    const short = await request(live.port, "POST", "/api/key", { body: { key: "abc" }, token: live.token, origin });
    assert.equal(short.status, 400);
    assert.equal(el.calls.length, 0, "bad format: ElevenLabs not called");

    const wrong = await request(live.port, "POST", "/api/key", { body: { key: "sk_wrong_key_000000000000000" }, token: live.token, origin });
    assert.equal(wrong.status, 400);
    assert.match(wrong.json.error, /wrong key/i);
    const st0 = await request(live.port, "POST", "/api/voice", { body: { on: true }, token: live.token });
    assert.equal(st0.status, 400, "wrong key was not kept");

    const ok = await request(live.port, "POST", "/api/key", { body: { key: GOOD, remember: false }, token: live.token, origin });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.available, true);
    assert.equal(ok.json.source, "page");
    assert.equal(ok.json.saved, false);
    assert.deepEqual(ok.json.account, { tier: "free", left: 9200 });
    assert.equal(fs.existsSync(live.keyFile), false, "not remembered");
    const ev = await s.waitFor((e) => e.type === "voice" && e.available === true);
    assert.equal(ev.on, false, "saving a key never turns paid voice on by itself");
    const subCalls = el.calls.filter((c) => c.url.startsWith("/v1/user/subscription"));
    assert.equal(subCalls.length, 2);
    assert.ok(el.calls.every((c) => c.method === "GET"), "testing the key spends no credits");

    // now the voice works with the key from the page
    assert.equal((await request(live.port, "POST", "/api/voice", { body: { on: true }, token: live.token })).status, 200);
    await request(live.port, "POST", "/api/say", { body: { text: "client skit", mode: "meeting" }, token: live.token });
    await s.waitFor((e) => e.type === "busy" && e.busy === false);
    const line = s.events.filter((e) => e.type === "state").pop().meeting.lines[0];
    assert.equal((await request(live.port, "GET", line.audio)).status, 200);
    assert.equal(el.calls.pop().key, GOOD);

    for (const txt of [ok.text, wrong.text, s.raw()]) assert.ok(!txt.includes(GOOD), "key never goes back to the browser");
  } finally { s.close(); await live.close(); await el.close(); }
});

test("key box: remember saves it for the next start; delete removes it and turns paid voice off", async () => {
  const GOOD = "sk_remember_me_1234567890ab";
  const el = await fakeElevenLabs({ goodKeys: [GOOD] });
  const live = await startLive({ elevenlabs: { base: el.base } });
  const keyFile = live.keyFile;
  try {
    const r = await request(live.port, "POST", "/api/key", { body: { key: GOOD, remember: true }, token: live.token });
    assert.equal(r.status, 200);
    assert.equal(r.json.saved, true);
    assert.equal(fs.readFileSync(keyFile, "utf8").trim(), GOOD);
  } finally { await live.close(); }

  const again = await startLive({ keyFile, elevenlabs: { base: el.base } });
  const s = sse(again.port, again.token);
  try {
    const hello = await s.waitFor((e) => e.type === "hello");
    assert.deepEqual({ available: hello.voice.available, source: hello.voice.source, saved: hello.voice.saved }, { available: true, source: "file", saved: true });
    assert.equal((await request(again.port, "POST", "/api/voice", { body: { on: true }, token: again.token })).json.on, true);

    assert.equal((await request(again.port, "DELETE", "/api/key", { token: "nope" })).status, 403);
    const del = await request(again.port, "DELETE", "/api/key", { token: again.token });
    assert.equal(del.status, 200);
    assert.deepEqual({ available: del.json.available, on: del.json.on, saved: del.json.saved }, { available: false, on: false, saved: false });
    assert.equal(fs.existsSync(keyFile), false);
  } finally { s.close(); await again.close(); await el.close(); }
});

test("key box: a key without 'User: Read' permission is accepted (voice can still work), with a note", async () => {
  const GOOD = "sk_no_user_read_1234567890";
  const el = await fakeElevenLabs({ goodKeys: [GOOD], userRead: false });
  const live = await startLive({ elevenlabs: { base: el.base } });
  try {
    const r = await request(live.port, "POST", "/api/key", { body: { key: GOOD }, token: live.token });
    assert.equal(r.status, 200);
    assert.equal(r.json.available, true);
    assert.equal(r.json.account.left, null);
    assert.match(r.json.note, /User: Read/);
  } finally { await live.close(); await el.close(); }
});

test("key box: ElevenLabs unreachable -> 502, key not kept", async () => {
  const live = await startLive({ elevenlabs: { base: "http://127.0.0.1:9" } });
  try {
    const r = await request(live.port, "POST", "/api/key", { body: { key: "sk_offline_key_1234567890" }, token: live.token });
    assert.equal(r.status, 502);
    assert.match(r.json.error, /internet|reach/);
    assert.equal((await request(live.port, "POST", "/api/voice", { body: { on: true }, token: live.token })).status, 400);
  } finally { await live.close(); }
});

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);

test("upload: Insta screenshots go to my-insta/ (token, images only, safe names), setup counts them", async () => {
  const live = await startLive();
  const s = sse(live.port, live.token);
  const origin = "http://127.0.0.1:" + live.port;
  try {
    await s.waitFor((e) => e.type === "hello");
    assert.equal((await request(live.port, "POST", "/api/upload?name=a.png", { body: PNG })).status, 403, "token needed");
    const bad = await request(live.port, "POST", "/api/upload?name=evil.png", { body: Buffer.from("<script>alert(1)</script>"), token: live.token, origin });
    assert.equal(bad.status, 400, "not an image");
    const r1 = await request(live.port, "POST", "/api/upload?name=" + encodeURIComponent("../../Insights top reels.PNG"), { body: PNG, token: live.token, origin });
    assert.equal(r1.status, 200);
    assert.equal(r1.json.saved, "my-insta/Insights-top-reels.png");
    const r2 = await request(live.port, "POST", "/api/upload?name=" + encodeURIComponent("../../Insights top reels.PNG"), { body: PNG, token: live.token, origin });
    assert.equal(r2.json.saved, "my-insta/Insights-top-reels-2.png", "never overwrites");
    assert.deepEqual(fs.readdirSync(require("node:path").join(live.dir, "my-insta")).sort(), ["Insights-top-reels-2.png", "Insights-top-reels.png"]);
    const st = await s.waitFor((e) => e.type === "setup" && e.shots === 2);
    assert.equal(st.study, null);
  } finally { s.close(); await live.close(); }
});

test("study mode: runs /study in a fresh Claude session; setup is sent again when the turn ends", async () => {
  const live = await startLive({ profile: PROFILE });
  const s = sse(live.port, live.token);
  const origin = "http://127.0.0.1:" + live.port;
  try {
    await s.waitFor((e) => e.type === "hello");
    fs.writeFileSync(require("node:path").join(live.dir, "insta-study.md"), "# Insta Study");
    const r = await request(live.port, "POST", "/api/say", { body: { text: "@kapil, editing tips", mode: "study" }, token: live.token, origin });
    assert.equal(r.status, 202);
    await s.waitFor((e) => e.type === "busy" && e.busy === false);
    const [args] = live.argsLog();
    assert.equal(args[args.indexOf("-p") + 1], "/study @kapil, editing tips");
    assert.ok(!args.includes("--resume"));
    const st = await s.waitFor((e) => e.type === "setup" && e.study);
    assert.match(st.study, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(st.profile, true);
  } finally { s.close(); await live.close(); }
});
