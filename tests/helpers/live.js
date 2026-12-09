// Helpers for live-server tests: start server with fake Claude + fake ElevenLabs, read SSE, make requests.
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createLiveServer } = require("../../live/server.js");

const FAKE = path.resolve(__dirname, "../fixtures/fake-claude.js");

// goodKeys: keys the fake account accepts on /v1/user/subscription (the free "test key" call). userRead=false -> missing_permissions.
function fakeElevenLabs({ status = 200, goodKeys = null, userRead = true } = {}) {
  const calls = [];
  const srv = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      calls.push({ method: req.method, url: req.url, key: req.headers["xi-api-key"], body: body ? JSON.parse(body) : null });
      if (req.url.startsWith("/v1/user/subscription")) {
        const k = req.headers["xi-api-key"];
        const known = !goodKeys || goodKeys.includes(k);
        const [code, out] = !known
          ? [401, { detail: { status: "invalid_api_key", message: "Invalid API key" } }]
          : !userRead
            ? [401, { detail: { status: "missing_permissions", message: "The API key is missing the permission user_read" } }]
            : [200, { tier: "free", character_count: 800, character_limit: 10000 }];
        res.writeHead(code, { "content-type": "application/json" });
        return res.end(JSON.stringify(out));
      }
      if (status !== 200) {
        res.writeHead(status, { "content-type": "application/json" });
        return res.end(JSON.stringify({ detail: { status: "quota_exceeded", message: "This request exceeds your quota." } }));
      }
      res.writeHead(200, { "content-type": "audio/mpeg" });
      res.end(Buffer.from("ID3fake-mp3-bytes"));
    });
  });
  return new Promise((r) => srv.listen(0, "127.0.0.1", () => r({ srv, calls, base: "http://127.0.0.1:" + srv.address().port, close: () => new Promise((c) => srv.close(c)) })));
}

async function startLive(opts = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "editz-live-"));
  const log = path.join(dir, "claude-args.jsonl");
  if (opts.profile) fs.writeFileSync(path.join(dir, "editz-profile.md"), opts.profile);
  const keyFile = opts.keyFile || path.join(dir, "home", ".claude", "editz", "elevenlabs.key"); // never the real home
  const live = await createLiveServer({
    port: 0,
    cwd: dir,
    keyFile,
    claude: opts.claude || { bin: process.execPath, prefix: [FAKE] },
    env: { ...process.env, FAKE_CLAUDE_LOG: log, FAKE_CLAUDE_DELAY: String(opts.delay ?? 20) },
    elevenlabs: opts.elevenlabs || {},
    open: false,
  });
  return { ...live, dir, keyFile, argsLog: () => (fs.existsSync(log) ? fs.readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse) : []) };
}

function request(port, method, p, { body, token, host, origin, raw } = {}) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.isBuffer(body) ? body : Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
    const headers = { host: host || "127.0.0.1:" + port };
    if (data) { headers["content-type"] = Buffer.isBuffer(body) ? "application/octet-stream" : "application/json"; headers["content-length"] = data.length; }
    if (token) headers["x-editz-token"] = token;
    if (origin) headers.origin = origin;
    const req = http.request({ host: "127.0.0.1", port, method, path: p, headers }, (res) => {
      const chunks = [];
      res.on("data", (d) => chunks.push(d));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        let json = null;
        try { json = JSON.parse(buf.toString("utf8")); } catch {}
        resolve({ status: res.statusCode, headers: res.headers, text: buf.toString("utf8"), buf, json });
      });
    });
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

// SSE client: collects events; waitFor(pred) resolves with the first matching event.
function sse(port, token) {
  const events = [];
  let rawText = "";
  const waiters = [];
  const req = http.get({ host: "127.0.0.1", port, path: "/api/events?k=" + token, headers: { host: "127.0.0.1:" + port, accept: "text/event-stream" } }, (res) => {
    res.setEncoding("utf8");
    let buf = "";
    res.on("data", (d) => {
      rawText += d;
      buf += d;
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const block = buf.slice(0, i);
        buf = buf.slice(i + 2);
        const line = block.split("\n").find((l) => l.startsWith("data: "));
        if (!line) continue;
        const ev = JSON.parse(line.slice(6));
        events.push(ev);
        for (const w of waiters.slice()) if (w.pred(ev)) { waiters.splice(waiters.indexOf(w), 1); w.resolve(ev); }
      }
    });
  });
  return {
    events,
    raw: () => rawText,
    waitFor(pred, ms = 8000) {
      const hit = events.find(pred);
      if (hit) return Promise.resolve(hit);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          waiters.splice(waiters.indexOf(w), 1);
          reject(new Error("SSE timeout; got: " + events.map((e) => e.type).join(",")));
        }, ms);
        const w = { pred, resolve: (ev) => { clearTimeout(timer); resolve(ev); } }; // no timer left behind
        waiters.push(w);
      });
    },
    close: () => req.destroy(),
  };
}

module.exports = { FAKE, fakeElevenLabs, startLive, request, sse };
