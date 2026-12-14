#!/usr/bin/env node
// Editz Live: talk to your AI team. Browser mic -> this local server -> Claude Code (headless) -> Meeting Screen + voices.
// Runs only on 127.0.0.1. Node built-ins only. Start:  node ~/.claude/editz/live/server.js   (in your reels folder)
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const core = require("../meeting-screen/src/core.js");
const { StreamTracker } = require("./lib/stream.js");
const { buildClaudeArgs } = require("./lib/args.js");
const { castFor, voiceIdFor } = require("./lib/cast.js");
const { Budget, estimateCredits } = require("./lib/budget.js");
const sec = require("./lib/security.js");
const { MeetingState } = require("./lib/meeting-state.js");
const { findClaude } = require("./lib/claude-bin.js");
const { KeyStore, keyLooksOk, readSubscription } = require("./lib/key-store.js");

const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; connect-src 'self'";

function createLiveServer(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const env = opts.env || process.env;
  const claude = opts.claude || { bin: findClaude(env), prefix: [] };
  const el = opts.elevenlabs || {};
  // ElevenLabs key: env / saved file / typed in the page. Stays on the server, never sent to the browser.
  const keys = new KeyStore({ file: opts.keyFile || path.join(os.homedir(), ".claude", "editz", "elevenlabs.key"), envKey: el.key });
  let account = null; // { tier, left } from the last free key test
  const base = (el.base || "https://api.elevenlabs.io").replace(/\/$/, "");
  const model = el.model || "eleven_flash_v2_5";
  const budget = new Budget(el.budget ?? 1000);
  const token = sec.newToken();
  const pagePath = opts.pagePath || path.join(__dirname, "live.html");
  const claudeFound = !!claude.bin && (path.isAbsolute(claude.bin) ? fs.existsSync(claude.bin) : true);
  // First-run steps the page shows: profile, Instagram screenshots, Insta Study.
  const shotsDir = path.join(cwd, "my-insta");
  const IMG = /\.(png|jpe?g|webp)$/i;
  function setupStatus() {
    let shots = 0;
    try { shots = fs.readdirSync(shotsDir).filter((f) => IMG.test(f)).length; } catch {}
    let study = null;
    try { study = fs.statSync(path.join(cwd, "insta-study.md")).mtime.toISOString().slice(0, 10); } catch {}
    return { claude: claudeFound, profile: fs.existsSync(path.join(cwd, "editz-profile.md")), shots, study, folder: cwd };
  }

  let profile = "";
  try { profile = fs.readFileSync(path.join(cwd, "editz-profile.md"), "utf8"); } catch {}
  // "Name (sign-off)" line; "Naam" is the field name in older (Hinglish) profiles.
  const bossName = ((/(?:Name|Naam)[^:\n]*:\s*(.+)/.exec(profile) || [])[1] || "Boss").trim();
  const cast = castFor(profile);
  const state = new MeetingState({ boss: bossName });

  const clients = new Set();
  let busy = false;
  let child = null;
  // The team's Claude session survives a Live restart (same folder = same team memory).
  const sessionFile = path.join(cwd, ".editz-live-session");
  let sessionId = null;
  try { sessionId = fs.readFileSync(sessionFile, "utf8").trim() || null; } catch {}
  const saveSession = (id) => { sessionId = id || null; try { if (id) fs.writeFileSync(sessionFile, id); else fs.unlinkSync(sessionFile); } catch {} };
  let voiceOn = false;
  let port = 0;
  const ttsCache = new Map();
  const inflight = new Map();

  const voiceStatus = () => ({ ...keys.status(), on: voiceOn, left: budget.left(), limit: budget.limit, model, account });
  function broadcast(ev) {
    const data = "data: " + JSON.stringify(ev) + "\n\n";
    for (const c of clients) c.write(data);
  }
  const pushState = () => broadcast({ type: "state", meeting: state.snapshot() });
  // After any change: give new lines an ElevenLabs URL (if on), then send the state.
  function changed() {
    if (voiceOn) for (const l of state.snapshot().lines) if (!l.audio) state.setAudio(l.n, "/api/tts/" + l.n + ".mp3?k=" + token);
    pushState();
  }
  // reels/*/meeting.js written by the Team Lead (the most reliable source of report lines).
  function meetingFiles(sinceMs = 0) {
    const root = path.join(cwd, "reels");
    let dirs = [];
    try { dirs = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()); } catch { return []; }
    const out = [];
    for (const d of dirs) {
      const f = path.join(root, d.name, "meeting.js");
      try {
        if (fs.statSync(f).mtimeMs < sinceMs) continue;
        const p = core.parseMeetingScript(fs.readFileSync(f, "utf8"));
        if (p.ok) out.push({ path: f, data: p.data });
      } catch {}
    }
    return out;
  }
  function mergeFiles(turnStart) {
    let any = false;
    for (const f of meetingFiles(turnStart - 1500)) if (state.mergeFile(f.path, f.data)) any = true;
    return any;
  }
  function json(res, status, obj) {
    res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
    res.end(JSON.stringify(obj));
  }
  function guard(req, res, url, needToken) {
    if (!sec.hostOk(req.headers.host, port) || !sec.originOk(req.headers.origin, port)) return json(res, 403, { error: "Only a browser on this computer" }), false;
    if (needToken && !sec.tokenOk(token, req.headers["x-editz-token"] || url.searchParams.get("k"))) return json(res, 403, { error: "wrong token" }), false;
    return true;
  }
  function readJson(req) {
    return new Promise((resolve) => {
      let body = "";
      req.on("data", (d) => { body += d; if (body.length > 20000) req.destroy(); });
      req.on("end", () => { try { resolve(JSON.parse(body || "{}")); } catch { resolve(null); } });
    });
  }

  // ---------- one Claude turn ----------
  function run(text, mode) {
    const cmd = mode === "meeting" ? "/meeting " : mode === "study" ? "/study " : "";
    const full = cmd && !text.startsWith("/") ? cmd + text : text;
    if (mode === "meeting" || mode === "study") saveSession(null); // a new meeting / study = a fresh Claude session
    busy = true;
    broadcast({ type: "busy", busy: true });
    broadcast({ type: "chat", who: "boss", text });
    state.startTurn(full);
    pushState();

    const tracker = new StreamTracker();
    const turnStart = Date.now();
    for (const f of meetingFiles()) state.markSeen(f.path, f.data); // old lines are never spoken again
    let stderr = "";
    let lastResult = null;
    let stopped = false;
    let finished = false;
    const watch = setInterval(() => { if (mergeFiles(turnStart)) changed(); }, 700);
    const finish = (errMsg) => {
      if (finished) return;
      finished = true;
      clearInterval(watch);
      mergeFiles(turnStart);
      if (errMsg) broadcast({ type: "error", message: errMsg });
      if (stopped) broadcast({ type: "stopped" });
      // the meeting ends when Claude exits (background agents can produce several results before that)
      state.apply(lastResult && !errMsg ? lastResult : { type: "result", ok: false, text: lastResult ? lastResult.text : "" });
      changed();
      child = null;
      busy = false;
      broadcast({ type: "busy", busy: false });
      broadcast({ type: "setup", ...setupStatus() });
    };
    const handle = (ev) => {
      if (ev.type === "session") { saveSession(ev.id); return; }
      if (ev.type === "chat") return broadcast({ type: "chat", who: "lead", text: ev.text });
      if (ev.type === "result") {
        lastResult = ev;
        if (ev.sessionId) saveSession(ev.sessionId);
        return broadcast({ type: "result", ok: ev.ok, cost: ev.cost, denied: ev.denied, text: ev.text });
      }
      state.apply(ev);
      mergeFiles(turnStart);
      changed();
    };

    if (!claude.bin) return finish("Claude Code not found. Install Claude Code first (README Step 2), then run this again.");
    try {
      child = spawn(claude.bin, [...(claude.prefix || []), ...buildClaudeArgs({ text: full, sessionId })], { cwd, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    } catch (e) {
      return finish("Claude Code not found (" + e.code + "). Check the install: claude --version");
    }
    const me = child;
    me.stdout.setEncoding("utf8");
    me.stdout.on("data", (d) => tracker.feedChunk(d).forEach(handle));
    me.stderr.on("data", (d) => { stderr = (stderr + d).slice(-4000); });
    me.on("error", (e) => finish(e.code === "ENOENT" ? "Claude Code not found. Install it first (README Step 2) or set CLAUDE_BIN." : "Claude did not start: " + e.message));
    me.on("close", (code) => {
      tracker.feedChunk("\n").forEach(handle);
      if (code && !stopped && !lastResult) {
        const last = stderr.trim().split(/\r?\n/).pop() || "";
        if (/log ?in|login|auth/i.test(stderr)) return finish("Claude is not logged in. In a terminal type `claude` → /login, then say it again.");
        return finish("Claude stopped (code " + code + "): " + last.slice(0, 200));
      }
      finish();
    });
    run.stop = () => { stopped = true; try { me.kill(); } catch {} };
  }

  // ---------- ElevenLabs (server side only) ----------
  async function tts(n) {
    if (ttsCache.has(n)) return { status: 200, buf: ttsCache.get(n) };
    if (inflight.has(n)) return inflight.get(n);
    const p = (async () => {
      const snap = state.snapshot();
      const line = snap.lines.find((l) => l.n === n);
      if (!line) return { status: 404, error: "line not found" };
      const text = core.speakable(line.text);
      const cost = estimateCredits(text, model);
      if (!budget.canSpend(cost)) return { status: 402, error: `ElevenLabs budget used up: ${budget.left()} credits left in this session, this line needs ${cost}` };
      const voiceId = voiceIdFor(cast[line.agent]) || voiceIdFor("Liam");
      let r;
      try {
        r = await fetch(`${base}/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
          method: "POST",
          headers: { "xi-api-key": keys.get(), "content-type": "application/json", accept: "audio/mpeg" },
          body: JSON.stringify({ text, model_id: model }),
        });
      } catch (e) {
        return { status: 502, error: "Could not reach ElevenLabs (internet?)" };
      }
      if (!r.ok) {
        let why = "";
        try { const j = await r.json(); why = (j.detail && (j.detail.status || j.detail.message)) || ""; } catch {}
        return { status: 502, error: `ElevenLabs refused (${r.status}${why ? ": " + why : ""})` };
      }
      const buf = Buffer.from(await r.arrayBuffer());
      budget.spend(cost);
      ttsCache.set(n, buf);
      broadcast({ type: "voice", ...voiceStatus() });
      return { status: 200, buf };
    })();
    inflight.set(n, p);
    try { return await p; } finally { inflight.delete(n); }
  }

  // ---------- routes ----------
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const route = req.method + " " + url.pathname;
    try {
      if (route === "GET /" || route === "GET /index.html") {
        if (!guard(req, res, url, false)) return;
        const html = fs.readFileSync(pagePath, "utf8").split("__EDITZ_TOKEN__").join(token);
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-security-policy": CSP, "cache-control": "no-store", "x-content-type-options": "nosniff" });
        return res.end(html);
      }
      if (route === "GET /favicon.ico") { res.writeHead(204); return res.end(); }
      if (route === "GET /api/events") {
        if (!guard(req, res, url, true)) return;
        res.writeHead(200, { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store", connection: "keep-alive" });
        res.write("data: " + JSON.stringify({ type: "hello", meeting: state.snapshot(), busy, team: !!sessionId, voice: voiceStatus(), setup: setupStatus() }) + "\n\n");
        clients.add(res);
        const ping = setInterval(() => res.write(": ping\n\n"), 20000);
        req.on("close", () => { clearInterval(ping); clients.delete(res); });
        return;
      }
      if (route === "POST /api/say") {
        if (!guard(req, res, url, true)) return;
        const body = await readJson(req);
        const text = body && typeof body.text === "string" ? body.text.trim().slice(0, 4000) : "";
        if (!text) return json(res, 400, { error: "Say or type something" });
        if (busy) return json(res, 409, { error: "The team is still working. Wait, or press ⏹ Stop." });
        run(text, body.mode === "meeting" || body.mode === "study" ? body.mode : "chat");
        return json(res, 202, { ok: true });
      }
      if (route === "POST /api/upload") {
        // Instagram Insights screenshots -> <folder>/my-insta/ (images only, max 15 MB each)
        if (!guard(req, res, url, true)) return;
        const raw = String(url.searchParams.get("name") || "screenshot.png");
        const ext = (IMG.exec(raw) || [".png"])[0].toLowerCase();
        const stem = raw.replace(IMG, "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "screenshot";
        const chunks = [];
        let size = 0;
        const ok = await new Promise((resolve) => {
          req.on("data", (d) => { size += d.length; if (size > 15 * 1024 * 1024) { resolve(false); req.destroy(); } else chunks.push(d); });
          req.on("end", () => resolve(true));
          req.on("error", () => resolve(false));
        });
        if (!ok) return json(res, 413, { error: "Photo is too big (max 15 MB)" });
        const buf = Buffer.concat(chunks);
        const isImg = (buf[0] === 0x89 && buf[1] === 0x50) || (buf[0] === 0xff && buf[1] === 0xd8) || (buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP");
        if (!isImg) return json(res, 400, { error: "Images only (PNG / JPG / WEBP)" });
        if (setupStatus().shots >= 40) return json(res, 400, { error: "my-insta/ already has 40 photos. Remove some old ones." });
        fs.mkdirSync(shotsDir, { recursive: true });
        let name = stem + ext;
        for (let i = 2; fs.existsSync(path.join(shotsDir, name)); i++) name = stem + "-" + i + ext;
        fs.writeFileSync(path.join(shotsDir, name), buf);
        const st = setupStatus();
        broadcast({ type: "setup", ...st });
        return json(res, 200, { ok: true, saved: "my-insta/" + name, shots: st.shots });
      }
      if (route === "POST /api/stop") {
        if (!guard(req, res, url, true)) return;
        if (child && run.stop) run.stop();
        return json(res, 200, { ok: true });
      }
      if (route === "POST /api/voice") {
        if (!guard(req, res, url, true)) return;
        const body = (await readJson(req)) || {};
        if (body.on && !keys.get()) return json(res, 400, { error: "no_key", message: "No ElevenLabs key. Add a key in ⚙️ Setup." });
        voiceOn = !!body.on;
        broadcast({ type: "voice", ...voiceStatus() });
        return json(res, 200, voiceStatus());
      }
      if (route === "POST /api/key") {
        if (!guard(req, res, url, true)) return;
        const body = (await readJson(req)) || {};
        const chk = keyLooksOk(body.key);
        if (!chk.ok) return json(res, 400, { error: chk.error });
        let r;
        try {
          // free call: shows plan + credits, spends nothing
          r = await fetch(base + "/v1/user/subscription", { headers: { "xi-api-key": chk.key, accept: "application/json" } });
        } catch {
          return json(res, 502, { error: "Could not reach ElevenLabs (check your internet). The key was not saved." });
        }
        let data = null;
        try { data = await r.json(); } catch {}
        const sub = readSubscription(r.status, data);
        if (!sub.ok) return json(res, 400, { error: sub.error });
        keys.set(chk.key, !!body.remember);
        account = { tier: sub.tier, left: sub.left };
        ttsCache.clear();
        broadcast({ type: "voice", ...voiceStatus() });
        return json(res, 200, { ...voiceStatus(), note: sub.note || null });
      }
      if (route === "DELETE /api/key") {
        if (!guard(req, res, url, true)) return;
        keys.forget();
        account = null;
        voiceOn = false;
        broadcast({ type: "voice", ...voiceStatus() });
        return json(res, 200, voiceStatus());
      }
      const t = /^GET \/api\/tts\/(\d+)\.mp3$/.exec(route);
      if (t) {
        if (!guard(req, res, url, true)) return;
        if (!keys.get() || !voiceOn) return json(res, 409, { error: "ElevenLabs is off" });
        const r = await tts(Number(t[1]));
        if (r.status !== 200) return json(res, r.status, { error: r.error });
        res.writeHead(200, { "content-type": "audio/mpeg", "content-length": r.buf.length, "cache-control": "no-store" });
        return res.end(r.buf);
      }
      json(res, 404, { error: "not found" });
    } catch (e) {
      json(res, 500, { error: "server error: " + e.message });
    }
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(opts.port ?? 4747, "127.0.0.1", () => {
      port = server.address().port;
      resolve({
        server,
        port,
        token,
        url: "http://127.0.0.1:" + port,
        close: () => new Promise((c) => {
          if (child) try { child.kill(); } catch {}
          for (const r of clients) r.end();
          server.close(() => c());
          server.closeAllConnections && server.closeAllConnections();
        }),
      });
    });
  });
}

function openBrowser(url) {
  const cmd = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  try { spawn(cmd[0], cmd[1], { stdio: "ignore", detached: true, windowsHide: true }).unref(); } catch {}
}

async function main(argv) {
  const want = Number((argv.find((a) => a.startsWith("--port=")) || "").split("=")[1]) || 4747;
  const elevenlabs = { key: process.env.ELEVENLABS_API_KEY || null, budget: Number(process.env.EDITZ_TTS_BUDGET) || 1000, model: process.env.EDITZ_TTS_MODEL || "eleven_flash_v2_5" };
  let live = null;
  for (let p = want; p < want + 10 && !live; p++) {
    try { live = await createLiveServer({ port: p, elevenlabs }); } catch (e) { if (e.code !== "EADDRINUSE") throw e; }
  }
  if (!live) throw new Error("Port " + want + "–" + (want + 9) + " are busy");
  console.log("🟢 Editz Live is running: " + live.url);
  console.log("   Folder: " + process.cwd() + "  (reels are made here)");
  const k = new KeyStore({ file: path.join(os.homedir(), ".claude", "editz", "elevenlabs.key"), envKey: elevenlabs.key }).status();
  console.log("   ElevenLabs: " + (k.available ? "key found ✅ (turn it on in the app, limit " + elevenlabs.budget + " credits)" : "no key: the free browser voice will be used (you can add a key in the app's ⚙️ Setup)"));
  console.log("   To stop: Ctrl + C");
  if (!argv.includes("--no-open")) openBrowser(live.url);
}

if (require.main === module) main(process.argv.slice(2)).catch((e) => { console.error("❌ " + e.message); process.exit(1); });
module.exports = { createLiveServer };
