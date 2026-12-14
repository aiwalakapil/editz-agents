// Overall test: real Claude Code runs /meeting in a fresh folder; the Meeting Screen it leaves behind must work.
// Costs Claude usage and takes minutes, so it only runs with EDITZ_E2E=1. Never spends ElevenLabs credits.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const core = require("../../meeting-screen/src/core.js");
const h = require("../helpers/browser.js");
const { findClaude } = require("../helpers/claude.js");

const ON = process.env.EDITZ_E2E === "1";
const PROFILE = `# Editz profile
- Name (sign-off): Kapil
- Instagram handle: @editz.by.kapil
- Niche: phone + AI video editing tips
- Viewer: beginner editors and creators
- Language: Hinglish
- Reel style: skit (AI team)
- Keyword style: one CAPS word
- Follow gate in DM automation: yes
- DM tool: GrowDM
- Meeting Screen: on
`;

test("real /meeting writes a live meeting.js and a working Meeting Screen", { skip: !ON && "set EDITZ_E2E=1", timeout: 20 * 60 * 1000 }, async () => {
  const bin = findClaude();
  assert.ok(bin, "claude binary not found (set CLAUDE_BIN)");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "editz-e2e-"));
  fs.writeFileSync(path.join(dir, "editz-profile.md"), PROFILE);

  const prompt = "/meeting the client sends changes at 11 PM, make a 30 second skit about it. Free gift: client message templates PDF. Don't ask any questions, decide the rest yourself.";
  const args = ["-p", prompt, "--output-format", "stream-json", "--verbose", "--permission-mode", "acceptEdits", "--allowedTools", "Bash(cp:*)", "Bash(mkdir:*)", "Write", "Edit", "Read", "Glob"];
  const child = spawn(bin, args, { cwd: dir, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env } });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));

  // Watch meeting.js while the meeting runs: it must change step by step (live), not only at the end.
  const snapshots = new Set();
  const watch = setInterval(() => {
    for (const f of findAll(dir, "meeting.js")) {
      try { snapshots.add(fs.readFileSync(f, "utf8")); } catch {}
    }
  }, 1000);
  const code = await new Promise((r) => child.on("close", r));
  clearInterval(watch);
  fs.writeFileSync(path.join(dir, "claude-output.jsonl"), out);
  assert.equal(code, 0, "claude exit code; log: " + path.join(dir, "claude-output.jsonl"));

  const [mjs] = findAll(dir, "meeting.js");
  assert.ok(mjs, "meeting.js created; folder: " + dir);
  const reel = path.dirname(mjs);
  const parsed = core.parseMeetingScript(fs.readFileSync(mjs, "utf8"));
  assert.equal(parsed.ok, true, parsed.error);
  const { meeting, errors } = core.normalizeMeeting(parsed.data);
  assert.deepEqual(errors, [], "meeting.js follows the format");
  assert.equal(meeting.status, "done");
  assert.ok(meeting.lines.length >= 5, "lines: " + meeting.lines.length);
  for (const id of ["research", "script", "dm", "editor"]) assert.ok(meeting.lines.some((l) => l.agent === id), id + " reported");
  assert.ok(meeting.result.keyword, "result keyword");
  assert.ok(snapshots.size >= 3, "meeting.js updated live, versions seen: " + snapshots.size);
  for (const f of ["00-START-HERE.md", "01-research.md", "02-script.md", "05-dm.md", "06-edit-plan.md", "meeting.html"]) {
    assert.ok(fs.existsSync(path.join(reel, f)), f);
  }

  // The screen Claude set up must play the whole meeting.
  const browser = await h.launch();
  try {
    const page = await browser.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await page.evaluateOnNewDocument(h.STUB_MEDIA);
    await page.goto(h.pageUrl(reel, "poll=200&speed=20"));
    await page.click("#start");
    await page.waitForFunction((n) => window.EditzMeeting.debug().player.played.length === n, { timeout: 30000 }, meeting.lines.length);
    await page.waitForSelector("#result:not([hidden])");
    assert.deepEqual(errs, []);
    console.log("E2E reel folder:", reel, "| lines:", meeting.lines.length, "| live versions:", snapshots.size);
  } finally {
    await browser.close();
  }
});

function findAll(root, name) {
  const hits = [];
  const walk = (d) => {
    let ents = [];
    try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === name) hits.push(p);
    }
  };
  walk(root);
  return hits;
}
