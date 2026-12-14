// Integration: the built meeting.html in a real (headless) Chrome, opened from file:// like a user would.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const h = require("../helpers/browser.js");

let browser;
test.before(async () => { browser = await h.launch(); });
test.after(async () => { if (browser) await browser.close(); });

async function open(dir, { query = "poll=150&speed=20", stub = true } = {}) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  if (stub) await page.evaluateOnNewDocument(h.STUB_MEDIA);
  await page.goto(h.pageUrl(dir, query));
  return { page, errors };
}
const text = (page, sel) => page.$eval(sel, (e) => e.textContent.trim());
const visible = (page, sel) => page.$eval(sel, (e) => !e.hidden && getComputedStyle(e).display !== "none");

const BASE = {
  version: 1,
  title: "AI Team · client changes",
  boss: { name: "Kapil" },
  status: "running",
  working: null,
  lines: [],
};

test("missing meeting.js: page waits politely, no crash", async () => {
  const dir = h.tmpReel("wait");
  const { page, errors } = await open(dir);
  await page.waitForFunction(() => /waiting/i.test(document.getElementById("status").textContent));
  assert.deepEqual(errors, []);
  assert.equal(await page.$$eval(".tile", (t) => t.length), 7);
  await page.close();
});

test("renders title, boss photo + 6 agent tiles, and text never becomes HTML", async () => {
  const dir = h.tmpReel("render");
  fs.writeFileSync(path.join(dir, "boss.png"), h.PNG);
  h.writeMeeting(dir, {
    ...BASE,
    boss: { name: "Kapil", photo: "boss.png" },
    lines: [{ n: 1, agent: "research", text: "Boss, <img src=x onerror=window.__xss=1> <b>done</b>" }],
  });
  const { page, errors } = await open(dir);
  await page.waitForFunction(() => document.querySelectorAll("#transcript li").length === 1);
  assert.equal(await text(page, "#title"), "AI Team · client changes");
  const ids = await page.$$eval(".tile", (t) => t.map((x) => x.dataset.agent));
  assert.deepEqual(ids, ["boss", "research", "script", "voice", "visual", "editor", "dm"]);
  assert.equal(await text(page, '.tile[data-agent="boss"] .name'), "Kapil");
  await page.waitForFunction(() => { const i = document.querySelector('.tile[data-agent="boss"] img'); return i && i.complete && i.naturalWidth > 0; });
  assert.match(await text(page, "#transcript li"), /<b>done<\/b>/);
  assert.equal(await page.evaluate(() => window.__xss), undefined);
  assert.deepEqual(errors, []);
  await page.close();
});

test("Start: lines play in order; mp3 when present, free voice otherwise; tile glows + caption while speaking", async () => {
  const dir = h.tmpReel("play");
  fs.mkdirSync(path.join(dir, "meeting-audio"));
  fs.writeFileSync(path.join(dir, "meeting-audio", "01-research.wav"), h.silentWav());
  h.writeMeeting(dir, {
    ...BASE,
    status: "done",
    lines: [
      { n: 1, agent: "research", text: "Boss, research is done.", audio: "meeting-audio/01-research.wav" },
      { n: 2, agent: "script", text: "Boss, **script** ready 🎬" },
      { n: 3, agent: "dm", text: "Boss, DM flow ready.", audio: "meeting-audio/missing.mp3" },
    ],
    result: { hook: "11 PM…", keyword: "CLIENT", next: "run /voice" },
  });
  const { page, errors } = await open(dir);
  await page.waitForSelector("#start", { visible: true });
  assert.equal(await page.evaluate(() => window.__log.length), 0, "nothing speaks before Start");
  await page.click("#start");
  await page.waitForFunction(() => window.EditzMeeting.debug().player.played.length === 3, { timeout: 8000 });
  const log = await page.evaluate(() => window.__log);
  assert.deepEqual(
    log.map((l) => [l.kind, l.speaking]),
    [["audio", "research"], ["speech", "script"], ["audio", "dm"], ["speech", "dm"]],
    JSON.stringify(log)
  );
  assert.match(log[0].src, /meeting-audio\/01-research\.wav$/);
  assert.equal(log[1].text, "Boss, script ready", "free voice gets clean text");
  assert.equal(log[1].caption, "Boss, **script** ready 🎬".replace(/\*\*/g, ""), "caption shows the line");
  await page.waitForFunction(() => !document.querySelector(".tile.speaking"));
  assert.deepEqual(errors, []);
  await page.close();
});

test("live: new lines + working agent appear without reload; done shows the result card", async () => {
  const dir = h.tmpReel("live");
  h.writeMeeting(dir, { ...BASE, working: "script", lines: [{ n: 1, agent: "research", text: "Boss, I gave 3 hooks." }] });
  const { page, errors } = await open(dir);
  await page.click("#start");
  await page.waitForSelector('.tile[data-agent="script"].working');
  assert.match(await text(page, "#status"), /Script Agent/);
  assert.equal(await visible(page, "#live"), true);

  h.writeMeeting(dir, {
    ...BASE,
    working: "dm",
    lines: [
      { n: 1, agent: "research", text: "Boss, I gave 3 hooks." },
      { n: 2, agent: "script", text: "Boss, 50 sec skit is ready." },
    ],
  });
  await page.waitForSelector('.tile[data-agent="dm"].working');
  await page.waitForFunction(() => window.__log.some((l) => /50 sec/.test(l.text || "")));
  assert.equal(await page.$('.tile[data-agent="script"].working'), null);

  h.writeMeeting(dir, {
    ...BASE,
    status: "done",
    lines: [
      { n: 1, agent: "research", text: "Boss, I gave 3 hooks." },
      { n: 2, agent: "script", text: "Boss, 50 sec skit is ready." },
      { n: 3, agent: "dm", text: "Boss, CLIENT keyword ready." },
    ],
    result: { hook: "11 PM client…", keyword: "CLIENT", next: "run /voice" },
  });
  await page.waitForSelector("#result:not([hidden])");
  assert.match(await text(page, "#result"), /CLIENT/);
  assert.match(await text(page, "#status"), /Meeting over/i);
  assert.equal(await page.$(".tile.working"), null);
  await page.waitForFunction(() => window.EditzMeeting.debug().player.played.length === 3);
  assert.equal(await page.$$eval("#transcript li", (l) => l.length), 3);
  assert.deepEqual(errors, []);
  await page.close();
});

test("half-written / broken meeting.js keeps the last good screen and shows a warning", async () => {
  const dir = h.tmpReel("broken");
  h.writeMeeting(dir, { ...BASE, lines: [{ n: 1, agent: "research", text: "Boss, research done." }] });
  const { page, errors } = await open(dir);
  await page.waitForFunction(() => document.querySelectorAll("#transcript li").length === 1);
  h.writeMeeting(dir, 'window.EDITZ_MEETING = {"lines": [');
  await page.waitForSelector("#warn:not([hidden])");
  assert.equal(await page.$$eval("#transcript li", (l) => l.length), 1);
  h.writeMeeting(dir, { ...BASE, lines: [{ n: 1, agent: "research", text: "Boss, research done." }, { n: 2, agent: "voice", text: "Boss, voice ready." }] });
  await page.waitForFunction(() => document.querySelectorAll("#transcript li").length === 2);
  assert.equal(await page.$eval("#warn", (e) => e.hidden), true);
  assert.ok(errors.every((e) => /Unexpected end|SyntaxError/.test(e)), errors.join("\n"));
  await page.close();
});

test("mute mode: no sound at all, lines still move on", async () => {
  const dir = h.tmpReel("mute");
  h.writeMeeting(dir, { ...BASE, status: "done", lines: [{ n: 1, agent: "research", text: "a" }, { n: 2, agent: "editor", text: "b" }] });
  const { page } = await open(dir);
  await page.click("#start-mute");
  await page.waitForFunction(() => window.EditzMeeting.debug().player.played.length === 2, { timeout: 8000 });
  assert.equal(await page.evaluate(() => window.__log.length), 0);
  await page.close();
});

test("free voice that never finishes is skipped by the safety timer", async () => {
  const dir = h.tmpReel("hang");
  h.writeMeeting(dir, { ...BASE, status: "done", lines: [{ n: 1, agent: "research", text: "a" }, { n: 2, agent: "dm", text: "b" }] });
  const { page } = await open(dir, { query: "poll=150&speed=20&speech=hang" });
  await page.click("#start");
  await page.waitForFunction(() => window.EditzMeeting.debug().player.played.length === 2, { timeout: 8000 });
  assert.equal(await page.evaluate(() => window.__log.filter((l) => l.kind === "speech").length), 2);
  await page.close();
});

test("real audio element (no fakes) plays a wav file and moves on", async () => {
  const dir = h.tmpReel("real");
  fs.mkdirSync(path.join(dir, "meeting-audio"));
  for (const n of [1, 2]) fs.writeFileSync(path.join(dir, "meeting-audio", `0${n}.wav`), h.silentWav(0.25));
  h.writeMeeting(dir, {
    ...BASE,
    status: "done",
    lines: [
      { n: 1, agent: "research", text: "a", audio: "meeting-audio/01.wav" },
      { n: 2, agent: "dm", text: "b", audio: "meeting-audio/02.wav" },
    ],
  });
  const { page, errors } = await open(dir, { query: "poll=150", stub: false });
  await page.click("#start");
  await page.waitForFunction(() => window.EditzMeeting.debug().player.played.length === 2, { timeout: 10000 });
  assert.deepEqual(errors, []);
  await page.close();
});

test("demo mode (?demo=1) runs a sample meeting with no files", async () => {
  const dir = h.tmpReel("demo");
  const { page, errors } = await open(dir, { query: "demo=1&poll=150&speed=20" });
  await page.click("#start");
  await page.waitForSelector("#result:not([hidden])", { timeout: 10000 });
  assert.ok((await page.$$eval("#transcript li", (l) => l.length)) >= 6);
  assert.deepEqual(errors, []);
  await page.close();
});

test("🔁 Play again replays the whole meeting once more", async () => {
  const dir = h.tmpReel("replay");
  h.writeMeeting(dir, {
    ...BASE, status: "done",
    lines: [{ n: 1, agent: "research", text: "a" }, { n: 2, agent: "dm", text: "b" }],
    result: { keyword: "CLIENT" },
  });
  const { page } = await open(dir);
  await page.click("#start");
  await page.waitForFunction(() => window.EditzMeeting.debug().player.played.length === 2);
  await page.click("#replay");
  await page.waitForFunction(() => window.__log.length === 4 && window.EditzMeeting.debug().player.played.length === 2);
  const order = await page.evaluate(() => window.__log.map((l) => l.speaking));
  assert.deepEqual(order, ["research", "dm", "research", "dm"]);
  await page.close();
});

test("at the end: caption says the meeting is over and the result card is scrolled into view", async () => {
  const dir = h.tmpReel("end");
  const lines = Array.from({ length: 9 }, (_, i) => ({ n: i + 1, agent: ["research", "script", "voice", "visual", "editor", "dm"][i % 6], text: "Boss, line number " + (i + 1) + " has a long report, so the notes scroll. ".repeat(3) }));
  h.writeMeeting(dir, { ...BASE, status: "done", lines, result: { hook: "H", keyword: "CLIENT", next: "N" } });
  const { page } = await open(dir);
  await page.setViewport({ width: 1280, height: 720 });
  await page.click("#start");
  await page.waitForFunction(() => window.EditzMeeting.debug().player.played.length === 9, { timeout: 15000 });
  await page.waitForFunction(() => /Meeting over/i.test(document.getElementById("caption-text").textContent));
  // smooth scroll takes a moment; the card must end up inside the notes panel AND on screen
  await page.waitForFunction(() => {
    const side = document.querySelector(".side").getBoundingClientRect();
    const r = document.getElementById("result").getBoundingClientRect();
    return r.top >= side.top - 1 && r.bottom <= side.bottom + 1 && r.bottom <= innerHeight;
  }, { timeout: 5000 });
  const pageScrolls = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 2);
  assert.equal(pageScrolls, false, "on a laptop screen the page itself must not scroll, only the notes");
  await page.close();
});

test("9:16 phone layout (for screen-recording a reel): caption stays on screen", async () => {
  const dir = h.tmpReel("portrait");
  const lines = Array.from({ length: 8 }, (_, i) => ({ n: i + 1, agent: "script", text: "Boss, long line " + (i + 1) + ". ".repeat(20) }));
  h.writeMeeting(dir, { ...BASE, status: "done", lines });
  const { page } = await open(dir);
  await page.setViewport({ width: 540, height: 960 });
  await page.click("#start");
  await page.waitForFunction(() => window.__log.length >= 1);
  const r = await page.$eval("#caption", (e) => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, h: innerHeight }; });
  assert.ok(r.bottom <= r.h + 1 && r.top < r.h, JSON.stringify(r));
  const cols = await page.$eval("#grid", (g) => getComputedStyle(g).gridTemplateColumns.split(" ").length);
  assert.equal(cols, 2, "agents in 2 columns on a phone-shaped screen");
  await page.close();
});

test("no meeting.js yet: a 🎬 Demo button runs the sample meeting (for class demos)", async () => {
  const dir = h.tmpReel("demobtn");
  const { page, errors } = await open(dir, { query: "poll=150&speed=20" });
  await page.waitForFunction(() => /waiting/i.test(document.getElementById("status").textContent));
  await page.click("#start"); // real flow: overlay first, then the waiting screen with the demo button
  await page.waitForSelector("#demo-btn", { visible: true });
  await page.click("#demo-btn");
  await page.waitForSelector("#result:not([hidden])", { timeout: 15000 });
  assert.equal(await page.$eval("#demo-btn", (b) => b.hidden), true);
  assert.deepEqual(errors, []);
  await page.close();
});
