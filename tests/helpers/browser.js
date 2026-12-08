// Test helpers: find a Chrome, make a temp reel folder, write meeting.js, tiny media files.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const core = require("../../meeting-screen/src/core.js");

const ROOT = path.resolve(__dirname, "..", "..");
const BUILT = path.join(ROOT, "meeting-screen", "meeting.html");

function findChrome() {
  const c = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  const hit = c.find((p) => fs.existsSync(p));
  if (!hit) throw new Error("Chrome nahi mila. CHROME_PATH set karo.");
  return hit;
}

async function launch() {
  const puppeteer = require("puppeteer-core");
  return puppeteer.launch({
    executablePath: findChrome(),
    headless: true,
    args: ["--autoplay-policy=no-user-gesture-required", "--allow-file-access-from-files", "--mute-audio"],
  });
}

function tmpReel(name = "reel") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "editz-" + name + "-"));
  fs.copyFileSync(BUILT, path.join(dir, "meeting.html"));
  return dir;
}

function writeMeeting(dir, data) {
  const file = path.join(dir, "meeting.js");
  fs.writeFileSync(file + ".tmp", typeof data === "string" ? data : core.meetingScript(data));
  // Windows: rename fails (EPERM/EBUSY) for a moment while Chrome is reading the old file. Retry briefly.
  for (let i = 0; ; i++) {
    try {
      fs.renameSync(file + ".tmp", file);
      return;
    } catch (e) {
      if (i > 40 || !/EPERM|EBUSY|EACCES/.test(e.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
    }
  }
}

// Short silent 8 kHz mono WAV.
function silentWav(seconds = 0.3) {
  const rate = 8000;
  const n = Math.round(rate * seconds);
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  return b;
}

// 1x1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

function pageUrl(dir, query = "") {
  return pathToFileURL(path.join(dir, "meeting.html")).href + (query ? "?" + query : "");
}

// Replaces audio + speech with fakes that log what would be heard, and what the screen showed at that moment.
const STUB_MEDIA = `
  window.__log = [];
  const snap = () => ({
    speaking: (document.querySelector('.tile.speaking') || {}).dataset?.agent || null,
    caption: (document.getElementById('caption-text') || {}).textContent || '',
  });
  HTMLMediaElement.prototype.play = function () {
    const src = this.getAttribute('src') || this.src;
    window.__log.push({ kind: 'audio', src, ...snap() });
    const bad = /missing/.test(src);
    setTimeout(() => this.dispatchEvent(new Event(bad ? 'error' : 'ended')), 60);
    return bad ? Promise.reject(new Error('missing')) : Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function () {};
  const neverEnd = /speech=hang/.test(location.search);
  const fake = {
    speak(u) { window.__log.push({ kind: 'speech', text: u.text, ...snap() }); if (!neverEnd) setTimeout(() => u.onend && u.onend(), 60); },
    cancel() {}, pause() {}, resume() {},
    getVoices() { return []; },
    addEventListener() {}, speaking: false, pending: false,
  };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
`;

module.exports = { ROOT, BUILT, findChrome, launch, tmpReel, writeMeeting, silentWav, PNG, pageUrl, STUB_MEDIA };
