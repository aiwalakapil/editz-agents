// ElevenLabs key typed into the Live page. Lives on this computer's server only, never goes back to the browser.
// remember = saved in ~/.claude/editz/elevenlabs.key (owner-only), so the next start finds it.
const fs = require("node:fs");
const path = require("node:path");

function keyLooksOk(k) {
  const key = typeof k === "string" ? k.trim() : "";
  if (!key) return { ok: false, error: "Key khali hai. ElevenLabs ki API key paste karo." };
  if (key.length < 20 || key.length > 200 || !/^[A-Za-z0-9_-]+$/.test(key))
    return { ok: false, error: "Ye ElevenLabs key jaisi nahi dikhti (sk_… se shuru, beech mein space nahi). Poori key dobara copy karo." };
  return { ok: true, key };
}

// Answer of GET /v1/user/subscription (free call, no credits) -> what to show the Boss.
function readSubscription(status, body) {
  const detail = (body && body.detail) || {};
  if (status === 200 && body) {
    const left = Number(body.character_limit) - Number(body.character_count);
    return { ok: true, tier: body.tier || null, left: Number.isFinite(left) ? left : null };
  }
  if (status === 401 && detail.status === "missing_permissions")
    return { ok: true, tier: null, left: null, note: "Key chal gayi, par credits nahi dikh rahe (key mein 'User: Read' permission nahi). Awaaz phir bhi ban sakti hai." };
  if (status === 401) return { ok: false, error: "Key galat hai ya delete ho chuki hai. elevenlabs.io → API Keys se nayi key copy karo." };
  return { ok: false, error: "ElevenLabs ne abhi mana kiya (" + status + "). Thodi der baad try karo." };
}

class KeyStore {
  constructor({ file, envKey } = {}) {
    this.file = file || null;
    let k = null;
    let source = null;
    if (envKey) { k = String(envKey).trim(); source = "env"; }
    else if (this.file) {
      try { k = fs.readFileSync(this.file, "utf8").trim() || null; source = k ? "file" : null; } catch {}
    }
    // non-enumerable: JSON.stringify / console.log of the store never show the key
    Object.defineProperty(this, "_key", { value: k, writable: true, enumerable: false });
    this.source = source;
  }
  get() { return this._key; }
  saved() { return !!this.file && fs.existsSync(this.file); }
  status() { return { available: !!this._key, source: this._key ? this.source : null, saved: this.saved() }; }
  set(key, remember) {
    this._key = key;
    this.source = "page";
    if (!this.file) return;
    if (remember) {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, key + "\n", { mode: 0o600 });
      try { fs.chmodSync(this.file, 0o600); } catch {}
    } else this.removeFile();
  }
  forget() {
    this._key = null;
    this.source = null;
    this.removeFile();
  }
  removeFile() {
    if (this.file) try { fs.unlinkSync(this.file); } catch {}
  }
  toString() { return "[KeyStore]"; }
}

module.exports = { keyLooksOk, readSubscription, KeyStore };
