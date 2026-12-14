// E2E: the Editz Live page in real Chrome, talking to the real live server (fake Claude + fake ElevenLabs).
// Runs every time (no Claude usage, no credits).
const test = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/browser.js");
const { fakeElevenLabs, startLive } = require("../helpers/live.js");

const KEY = "sk_test_never_in_browser_987";
let browser;
test.before(async () => { browser = await h.launch(); });
test.after(async () => { if (browser) await browser.close(); });

// Fake mic: a SpeechRecognition that "hears" the given words.
const STUB_MIC = (words) => `
  window.__micStarts = 0;
  class FakeRec {
    start() {
      window.__micStarts++;
      setTimeout(() => this.onstart && this.onstart(), 10);
      setTimeout(() => this.onresult && this.onresult({ results: [Object.assign([{ transcript: ${JSON.stringify(words)} }], { isFinal: true })] }), 40);
      setTimeout(() => this.onend && this.onend(), 60);
    }
    stop() { this.onend && this.onend(); }
  }
  window.webkitSpeechRecognition = FakeRec;
  window.SpeechRecognition = FakeRec;
`;

async function open(live, { mic } = {}) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.__dialogs = [];
  page.on("dialog", (d) => { page.__dialogs.push(d.message()); d.accept(); });
  await page.evaluateOnNewDocument(h.STUB_MEDIA);
  if (mic) await page.evaluateOnNewDocument(STUB_MIC(mic));
  await page.goto(live.url + "/");
  await page.waitForFunction(() => window.EditzLive && document.getElementById("send"));
  return { page, errors };
}
const played = (page) => page.evaluate(() => window.EditzMeeting.debug().player.played.length);

test("type an idea → team works on screen, every report is spoken in order, result card at the end", async () => {
  const live = await startLive({ profile: "- Name (sign-off): Kapil\n" });
  const { page, errors } = await open(live);
  try {
    await page.type("#say-input", "a skit about client changes");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => [...document.querySelectorAll(".msg.boss")].some((m) => /client changes/.test(m.textContent)));
    await page.waitForSelector('.tile[data-agent="research"].working, .tile[data-agent="research"].speaking, .tile[data-agent="research"].reported');
    await page.waitForSelector("#result:not([hidden])", { timeout: 15000 });
    await page.waitForFunction(() => window.EditzMeeting.debug().player.played.length === 5, { timeout: 15000 });
    const order = await page.evaluate(() => window.__log.map((l) => l.speaking));
    assert.deepEqual(order, ["research", "script", "visual", "dm", "editor"]);
    assert.match(await page.$eval("#title", (e) => e.textContent), /client/);
    assert.match(await page.$eval("#r-keyword", (e) => e.textContent), /CLIENT/);
    assert.equal(await page.$eval('.tile[data-agent="boss"] .name', (e) => e.textContent), "Kapil");
    assert.equal(await page.$eval("#mode", (e) => e.value), "chat", "next message continues with the same team");
    await page.waitForFunction(() => !document.getElementById("send").disabled);
    assert.ok(live.argsLog()[0].includes("/meeting a skit about client changes"));
    assert.deepEqual(errors, []);
  } finally { await page.close(); await live.close(); }
});

test("mic: speaking fills the box and sends it automatically", async () => {
  const live = await startLive();
  const { page, errors } = await open(live, { mic: "make the hook even shorter" });
  try {
    await page.select("#mode", "chat");
    await page.click("#mic");
    await page.waitForFunction(() => [...document.querySelectorAll(".msg.boss")].some((m) => /hook even shorter/.test(m.textContent)));
    await page.waitForFunction(() => window.EditzMeeting.debug().player.played.length === 1, { timeout: 8000 });
    const args = live.argsLog()[0];
    assert.equal(args[args.indexOf("-p") + 1], "make the hook even shorter");
    assert.ok(await page.evaluate(() => [...document.querySelectorAll(".msg.note")].some((m) => /Bash/.test(m.textContent))), "denied tool is explained");
    assert.deepEqual(errors, []);
  } finally { await page.close(); await live.close(); }
});

test("ElevenLabs toggle: asks first, then lines play from the server proxy; the key never reaches the page", async () => {
  const el = await fakeElevenLabs();
  const live = await startLive({ elevenlabs: { key: KEY, base: el.base, budget: 500, model: "eleven_flash_v2_5" } });
  const { page } = await open(live);
  try {
    await page.click("#voice-toggle");
    await page.waitForFunction(() => /ON/.test(document.getElementById("voice-toggle").textContent));
    assert.equal(page.__dialogs.length, 1, "asked before turning on");
    assert.match(page.__dialogs[0], /credits/);
    assert.match(await page.$eval("#voice-left", (e) => e.textContent), /500/);
    await page.type("#say-input", "client skit");
    await page.click("#send");
    await page.waitForFunction(() => window.EditzMeeting.debug().player.played.length === 5, { timeout: 15000 });
    const srcs = await page.evaluate(() => window.__log.filter((l) => l.kind === "audio").map((l) => l.src));
    assert.equal(srcs.length, 5);
    assert.ok(srcs.every((s) => /\/api\/tts\/\d+\.mp3\?k=/.test(s)), srcs.join(","));
    // the audio elements load their src from the server, which calls ElevenLabs once per line
    const status = await page.evaluate((s) => fetch(s).then((r) => r.status), srcs[0]);
    assert.equal(status, 200);
    const texts = el.calls.map((c) => c.body.text);
    assert.equal(texts.length, new Set(texts).size, "each line paid for once");
    assert.ok(texts.length <= 5);
    assert.ok(el.calls.every((c) => c.key === KEY && c.body.model_id === "eleven_flash_v2_5"));
    const html = await page.evaluate(() => document.documentElement.outerHTML);
    assert.ok(!html.includes(KEY));
  } finally { await page.close(); await live.close(); await el.close(); }
});

test("no ElevenLabs key: toggle opens Setup at the key box, free voice keeps working", async () => {
  const live = await startLive();
  const { page } = await open(live);
  try {
    assert.equal(await page.$eval("#setup", (e) => e.open), false, "Claude found + nothing to fix = Setup stays closed");
    await page.click("#voice-toggle");
    await page.waitForFunction(() => document.getElementById("setup").open);
    assert.equal(await page.evaluate(() => document.activeElement.id), "el-key");
    assert.match(await page.$eval("#key-status", (e) => e.textContent), /add a key|no key/i);
    assert.match(await page.$eval("#voice-toggle", (e) => e.textContent), /Free/);
    assert.equal(page.__dialogs.length, 0);
    await new Promise((r) => setTimeout(r, 300));
    assert.doesNotMatch(await page.$eval("#caption-text", (e) => e.textContent), /Meeting over/, "nothing happened yet, so no 'Meeting over' caption");
  } finally { await page.close(); await live.close(); }
});

test("Setup: Claude button opens Claude in a new tab; missing Claude Code opens Setup with the install link", async () => {
  const live = await startLive();
  const { page, errors } = await open(live);
  try {
    const a = await page.$eval("#claude-link", (e) => ({ href: e.href, target: e.target, rel: e.rel, text: e.textContent }));
    assert.equal(a.href, "https://claude.ai/");
    assert.equal(a.target, "_blank");
    assert.match(a.rel, /noopener/);
    assert.match(a.text, /Claude/);
    assert.match(await page.$eval("#claude-status", (e) => e.textContent), /found|✅/);
    assert.match(await page.$eval("#setup-sum", (e) => e.textContent), /Claude ✅/);
    assert.deepEqual(errors, []);
  } finally { await page.close(); await live.close(); }

  const missing = await startLive({ claude: { bin: "C:/does-not/exist/claude.exe", prefix: [] } });
  const m = await open(missing);
  try {
    await m.page.waitForFunction(() => document.getElementById("setup").open);
    assert.match(await m.page.$eval("#claude-status", (e) => e.textContent), /not found/);
    const href = await m.page.$eval("#claude-code-link", (e) => e.href);
    assert.equal(href, "https://code.claude.com/docs/en/setup");
    assert.match(await m.page.$eval("#setup-sum", (e) => e.textContent), /Claude ❌/);
  } finally { await m.page.close(); await missing.close(); }
});

test("Setup key box: paste key → tested for free → voice can be turned on; wrong key shows an error; key never stays on the page", async () => {
  const GOOD = "sk_e2e_page_key_1234567890";
  const el = await fakeElevenLabs({ goodKeys: [GOOD] });
  const live = await startLive({ elevenlabs: { base: el.base, budget: 500, model: "eleven_flash_v2_5" } });
  const { page, errors } = await open(live);
  try {
    assert.equal(await page.$eval("#el-key", (e) => e.type), "password", "masked like a password");
    await page.click("#setup summary");
    await page.type("#el-key", "sk_wrong_key_00000000000000");
    await page.click("#key-save");
    await page.waitForFunction(() => /wrong key/i.test(document.getElementById("key-status").textContent));
    assert.equal(await page.$eval("#el-key", (e) => e.value), "", "box is cleared after every try");

    await page.type("#el-key", GOOD);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => /9200|9,200/.test(document.getElementById("key-status").textContent));
    assert.match(await page.$eval("#setup-sum", (e) => e.textContent), /ElevenLabs ✅/);
    assert.equal(await page.$eval("#key-forget", (e) => e.hidden), false);
    assert.match(await page.$eval("#voice-toggle", (e) => e.textContent), /Free/, "paid voice is not switched on by itself");

    await page.click("#voice-toggle");
    await page.waitForFunction(() => /ON/.test(document.getElementById("voice-toggle").textContent));
    assert.equal(page.__dialogs.length, 1, "still asks about credits first");

    await page.click("#key-forget");
    await page.waitForFunction(() => /Free/.test(document.getElementById("voice-toggle").textContent));
    assert.equal(await page.$eval("#key-forget", (e) => e.hidden), true);
    const html = await page.evaluate(() => document.documentElement.outerHTML);
    assert.ok(!html.includes(GOOD), "key not in the page");
    assert.ok(el.calls.every((c) => c.method === "GET"), "no credits spent");
    assert.deepEqual(errors, []);
  } finally { await page.close(); await live.close(); await el.close(); }
});

test("errors and Stop are shown clearly", async () => {
  const live = await startLive();
  const { page } = await open(live);
  try {
    await page.select("#mode", "chat");
    await page.type("#say-input", "fail now");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#live-error:not([hidden])");
    assert.match(await page.$eval("#live-error", (e) => e.textContent), /login/);
    await page.waitForFunction(() => !document.getElementById("send").disabled);

    await page.type("#say-input", "slow kaam");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#stop:not([hidden])");
    await page.click("#stop");
    await page.waitForFunction(() => [...document.querySelectorAll(".msg.note")].some((m) => /Stopped/.test(m.textContent)));
    await page.waitForSelector("#stop", { hidden: true });
  } finally { await page.close(); await live.close(); }
});

test("idle: before anything is said the screen invites you to talk (no LIVE badge); while thinking it says so", async () => {
  const live = await startLive({ delay: 150 });
  const { page } = await open(live);
  try {
    await page.waitForFunction(() => /Speak or type/.test(document.getElementById("status").textContent));
    assert.equal(await page.$eval("#live", (e) => e.hidden), true);
    await page.type("#say-input", "client skit");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => /Team Lead|working/.test(document.getElementById("status").textContent));
    assert.equal(await page.$eval("#live", (e) => e.hidden), false);
    await page.waitForFunction(() => /Meeting over|Done/.test(document.getElementById("status").textContent), { timeout: 15000 });
  } finally { await page.close(); await live.close(); }
});

test("first run: 3 steps; 📷 uploads Insta screenshots to my-insta/, then Study mode is ready; talking hushes the team", async () => {
  const fs = require("node:fs");
  const os = require("node:os");
  const path = require("node:path");
  const live = await startLive();
  const { page, errors } = await open(live);
  try {
    await page.waitForFunction(() => /✅/.test(document.querySelector("#step1 .st").textContent));
    assert.match(await page.$eval("#step2 .st", (e) => e.textContent), /⬜/);
    assert.match(await page.$eval("#folder", (e) => e.textContent), /Files:/);
    const shot = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "editz-shot-")), "insights.png");
    fs.writeFileSync(shot, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]));
    const input = await page.$("#shots-input");
    await input.uploadFile(shot);
    await page.waitForFunction(() => /📷 1/.test(document.querySelector("#step2 .st").textContent));
    assert.equal(await page.$eval("#mode", (e) => e.value), "study");
    assert.ok(fs.existsSync(path.join(live.dir, "my-insta", "insights.png")));
    // the Boss starts talking: whatever the team was saying stops
    await page.evaluate(() => window.EditzMeeting.hush());
    assert.equal(await page.evaluate(() => window.EditzMeeting.debug().player.playing), null);
    await page.type("#say-input", "@kapil, editing tips");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => !document.getElementById("stop").hidden || [...document.querySelectorAll(".msg.boss")].length > 0);
    await page.waitForFunction(() => document.getElementById("send").textContent.indexOf("Send") >= 0, { timeout: 15000 });
    assert.ok(live.argsLog()[0].includes("/study @kapil, editing tips"));
    assert.deepEqual(errors, []);
  } finally { await page.close(); await live.close(); }
});
