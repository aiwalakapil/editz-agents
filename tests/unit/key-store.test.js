// Unit: ElevenLabs key box on the Live page (format check, memory/file store, subscription answer).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { keyLooksOk, KeyStore, readSubscription } = require("../../live/lib/key-store.js");

const KEY = "sk_unit_test_key_abcdef123456";
const tmpFile = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "editz-key-")), "sub", "elevenlabs.key");

test("keyLooksOk: catches empty, short, spaces and odd characters before calling ElevenLabs", () => {
  assert.equal(keyLooksOk("").ok, false);
  assert.equal(keyLooksOk(null).ok, false);
  assert.equal(keyLooksOk("sk_123").ok, false, "too short");
  assert.equal(keyLooksOk("sk_abc def ghi jkl mno pqr").ok, false, "space inside");
  assert.equal(keyLooksOk("sk_abc<script>alert(1)</script>xyz").ok, false);
  assert.equal(keyLooksOk("x".repeat(300)).ok, false, "too long");
  assert.match(keyLooksOk("").error, /key/i);
  assert.deepEqual(keyLooksOk("  " + KEY + "\n"), { ok: true, key: KEY }, "trims paste junk");
});

test("KeyStore: env key wins, else the saved file, else nothing", () => {
  const file = tmpFile();
  assert.deepEqual(new KeyStore({ file }).status(), { available: false, source: null, saved: false });

  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, KEY + "\n");
  const fromFile = new KeyStore({ file });
  assert.equal(fromFile.get(), KEY, "trimmed");
  assert.deepEqual(fromFile.status(), { available: true, source: "file", saved: true });

  const fromEnv = new KeyStore({ file, envKey: "sk_env_key_0000000000000000" });
  assert.equal(fromEnv.get(), "sk_env_key_0000000000000000");
  assert.equal(fromEnv.status().source, "env");
});

test("KeyStore: set(remember) saves to the file (private), set(no remember) keeps it only in memory and removes the file", () => {
  const file = tmpFile();
  const s = new KeyStore({ file });
  s.set(KEY, true);
  assert.equal(fs.readFileSync(file, "utf8").trim(), KEY);
  if (process.platform !== "win32") assert.equal(fs.statSync(file).mode & 0o077, 0, "only the owner can read it");
  assert.deepEqual(s.status(), { available: true, source: "page", saved: true });

  s.set("sk_second_key_1111111111111111", false);
  assert.equal(fs.existsSync(file), false, "not remembered = not on disk");
  assert.equal(s.get(), "sk_second_key_1111111111111111");
  assert.deepEqual(s.status(), { available: true, source: "page", saved: false });

  s.set(KEY, true);
  s.forget();
  assert.equal(s.get(), null);
  assert.equal(fs.existsSync(file), false);
  assert.deepEqual(s.status(), { available: false, source: null, saved: false });
});

test("KeyStore: status() and JSON never contain the key", () => {
  const s = new KeyStore({ file: tmpFile() });
  s.set(KEY, true);
  assert.ok(!JSON.stringify(s.status()).includes(KEY));
  assert.ok(!JSON.stringify(s).includes(KEY));
  assert.ok(!String(s).includes(KEY));
});

test("readSubscription: credits left, missing User:Read permission, wrong key, other errors", () => {
  assert.deepEqual(readSubscription(200, { tier: "free", character_count: 800, character_limit: 10000 }), { ok: true, tier: "free", left: 9200 });
  const noPerm = readSubscription(401, { detail: { status: "missing_permissions", message: "needs user_read" } });
  assert.equal(noPerm.ok, true, "key works for voice even if credits can't be read");
  assert.equal(noPerm.left, null);
  assert.match(noPerm.note, /User: Read/);
  const bad = readSubscription(401, { detail: { status: "invalid_api_key" } });
  assert.equal(bad.ok, false);
  assert.match(bad.error, /wrong key/i);
  const busy = readSubscription(500, null);
  assert.equal(busy.ok, false);
  assert.match(busy.error, /500/);
});
