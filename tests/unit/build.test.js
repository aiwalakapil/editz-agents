// The shipped meeting.html must be one self-contained file, built from src/ (no stale build).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { build } = require("../../meeting-screen/build.js");

const OUT = path.resolve(__dirname, "../../meeting-screen/meeting.html");

test("meeting.html is up to date with src/ (run: npm run build)", () => {
  assert.equal(fs.readFileSync(OUT, "utf8"), build());
});

test("live/live.html is up to date and has the token slot + live parts", () => {
  const LIVE = path.resolve(__dirname, "../../live/live.html");
  const html = build({ live: true });
  assert.equal(fs.readFileSync(LIVE, "utf8"), html);
  assert.ok(html.includes("__EDITZ_TOKEN__"));
  assert.match(html, /id="say-input"/);
  assert.match(html, /EditzLive/);
  assert.doesNotMatch(html, /<script[^>]+src=/i);
  // Only the ⚙️ Setup help links go outside (Claude, Claude Code guide, ElevenLabs keys), each opening in a new tab.
  const links = [...html.matchAll(/<a [^>]*href="(https?:[^"]+)"[^>]*>/g)];
  assert.deepEqual(links.map((m) => new URL(m[1]).host).sort(), ["claude.ai", "code.claude.com", "elevenlabs.io"]);
  for (const [tag] of links) assert.match(tag, /target="_blank" rel="noopener noreferrer"/);
  const rest = html.replace(/<a [^>]*href="https?:[^"]+"[^>]*>/g, "");
  assert.doesNotMatch(rest, /https?:\/\/(?!www\.w3\.org)/, "nothing else loads from the internet");
});

test("meeting.html has no live parts", () => {
  const html = build();
  assert.doesNotMatch(html, /EDITZ_LIVE =|say-input|__EDITZ_TOKEN__|LIVE_SLOT|LIVE_CSS/);
});

test("meeting.html needs no internet and no other file", () => {
  const html = build();
  assert.doesNotMatch(html, /<script[^>]+src=/i, "no external scripts");
  assert.doesNotMatch(html, /<link[^>]+stylesheet/i, "no external css");
  assert.doesNotMatch(html, /https?:\/\/(?!www\.w3\.org)/, "no internet links");
  assert.match(html, /EditzCore/);
  assert.ok(html.length < 120000, "small file");
});
