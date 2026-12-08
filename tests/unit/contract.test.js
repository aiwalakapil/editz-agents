// The /meeting and /voice instructions must produce files the Meeting Screen can read.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const core = require("../../meeting-screen/src/core.js");

const ROOT = path.resolve(__dirname, "../..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const FENCE = "`".repeat(3);
const blocks = (md, tag) => [...md.matchAll(new RegExp(FENCE + tag + String.raw`
([\s\S]*?)` + FENCE, "g"))].map((m) => m[1]);

test("/meeting explains the Meeting Screen and its meeting.js examples are valid", () => {
  const md = read("commands/meeting.md");
  assert.match(md, /Meeting Screen/);
  assert.match(md, /~\/\.claude\/editz\/meeting\.html/);
  const js = blocks(md, "js");
  assert.ok(js.length >= 2, "start example + done example");
  for (const b of js) {
    const p = core.parseMeetingScript(b);
    assert.equal(p.ok, true, p.error);
    const { errors } = core.normalizeMeeting(p.data);
    assert.deepEqual(errors, [], b);
  }
  const done = core.parseMeetingScript(js[js.length - 1]).data;
  assert.equal(done.status, "done");
  assert.ok(done.result && done.result.keyword);
  for (const id of ["research", "script", "voice", "visual", "dm", "editor"]) assert.match(md, new RegExp('"' + id + '"'));
});

test("/voice has a meeting mode that writes meeting-audio and updates meeting.js", () => {
  const md = read("commands/voice.md");
  assert.match(md, /\/voice meeting/);
  assert.match(md, /meeting-audio\//);
  assert.match(md, /"audio"/);
  assert.match(md, /haan/);
});

test("installers ship the Meeting Screen", () => {
  assert.match(read("install.sh"), /meeting-screen\/meeting\.html/);
  assert.match(read("install.ps1"), /meeting-screen\/meeting\.html/);
});
