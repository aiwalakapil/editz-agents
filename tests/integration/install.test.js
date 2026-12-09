// Runs the real installers from this clone into a fake home folder (no internet needed).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "../..");
const AGENTS = ["research-agent", "script-agent", "voice-agent", "visual-agent", "editor-agent", "dm-agent"];
const COMMANDS = ["meeting", "study", "editz-setup", "voice-setup", "voice"];

const LIVE_FILES = ["live/server.js", "live/live.html", "live/lib/args.js", "live/lib/budget.js", "live/lib/cast.js", "live/lib/claude-bin.js", "live/lib/key-store.js", "live/lib/lines.js", "live/lib/meeting-state.js", "live/lib/security.js", "live/lib/stream.js", "meeting-screen/src/core.js"];

async function checkLiveStarts(home) {
  // the installed live server must run from ~/.claude/editz on its own (no repo next to it)
  const { createLiveServer } = require(path.join(home, ".claude/editz/live/server.js"));
  const live = await createLiveServer({ port: 0, cwd: home, open: false, claude: { bin: process.execPath, prefix: ["-e", "0"] } });
  try {
    const r = await fetch(live.url + "/", { headers: { host: "127.0.0.1:" + live.port } });
    assert.equal(r.status, 200);
    assert.match(await r.text(), new RegExp(live.token));
  } finally { await live.close(); }
}

function check(home) {
  for (const f of LIVE_FILES) assert.ok(fs.existsSync(path.join(home, ".claude/editz", f)), "installed " + f);
  for (const a of AGENTS) assert.ok(fs.existsSync(path.join(home, ".claude/agents", a + ".md")), a);
  for (const c of COMMANDS) assert.ok(fs.existsSync(path.join(home, ".claude/commands", c + ".md")), c);
  const screen = path.join(home, ".claude/editz/meeting.html");
  assert.ok(fs.existsSync(screen), "meeting.html installed");
  assert.equal(fs.readFileSync(screen, "utf8"), fs.readFileSync(path.join(ROOT, "meeting-screen/meeting.html"), "utf8"));
}
function checkWork(work, launcher) {
  assert.ok(fs.existsSync(work), "Editz folder made: " + work);
  assert.ok(fs.existsSync(launcher), "launcher: " + launcher);
  assert.match(fs.readFileSync(launcher, "utf8"), /live[\\/]server\.js/);
}

test("install.sh (bash) from a clone", { skip: spawnSync("bash", ["--version"]).status !== 0 && "no bash" }, async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "editz-home-sh-"));
  const r = spawnSync("bash", [path.join(ROOT, "install.sh").split(path.sep).join("/")], { env: { ...process.env, HOME: home.split(path.sep).join("/") }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /Meeting Screen/);
  assert.match(r.stdout, /Editz Live/);
  check(home);
  checkWork(path.join(home, "Editz"), path.join(home, ".claude/editz/editz-live.command"));
  await checkLiveStarts(home);
});

test("install.ps1 (Windows PowerShell) from a clone", { skip: process.platform !== "win32" && "not Windows" }, async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "editz-home-ps-"));
  const r = spawnSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(ROOT, "install.ps1")], { env: { ...process.env, USERPROFILE: home }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /Meeting Screen/);
  assert.match(r.stdout, /Editz Live/);
  check(home);
  checkWork(path.join(home, "Documents", "Editz"), path.join(home, ".claude/editz/Editz-Live.cmd"));
  await checkLiveStarts(home);
});
