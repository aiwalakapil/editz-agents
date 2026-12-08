// Which ElevenLabs voice speaks for which agent. Free-plan (default) voices only.
const core = require("../../meeting-screen/src/core.js");

const FREE_VOICES = {
  Liam: "TX3LPaxmHKxFdv7VOQHJ", Jessica: "cgSgspJ2msm6clMCkdW9", Charlie: "IKne3meq5aSn9XLyUdCD",
  Roger: "CwhRBWXzGAHq8TQ4Fs17", Sarah: "EXAVITQu4vr4xnSDxMaL", Laura: "FGY2WhTYpPnrIDTdsKH5",
  George: "JBFqnCBsd6RMkjVDRZzb", Alice: "Xb7hH8MSUJpSbSDYk0k2", Matilda: "XrExE9yKIg1WjnnlVkGX",
  Will: "bIHbv24MWmeRgasZH58o", Eric: "cjVigY5qzO86Huf0OWal", Bella: "hpp4J3VqNfWAUOO0d1Us",
  Chris: "iP95p4xoKVk53GoZ742B", Brian: "nPczCjzI2devNBz1zQrb", Daniel: "onwK4e9ZLuTAKqWW03F9",
  Lily: "pFZP5JQG7iQjIQuC4Bku", Adam: "pNInz6obpgDQGcFmaJgB", Bill: "pqHfZKP75CvOlQylNhV4",
  River: "SAz9YHcvj6GT2YYXdXww", Harry: "SOYHLrjzK2X1ezoPC6cr", Callum: "N2lVS1w4EtoT3dr4eOWO",
};
const DEFAULT_CAST = { lead: "Liam", research: "Jessica", script: "Charlie", voice: "Matilda", visual: "Will", editor: "Brian", dm: "Lily" };

function voiceIdFor(name) {
  if (!name) return null;
  const key = Object.keys(FREE_VOICES).find((k) => k.toLowerCase() === String(name).trim().toLowerCase());
  return key ? FREE_VOICES[key] : null;
}

function parseVoiceCast(md) {
  const m = /Voice cast[^:\n]*:\s*(.*)$/m.exec(String(md || ""));
  const cast = {};
  if (!m) return cast;
  for (const part of m[1].split(/[,;|]/)) {
    const kv = part.split(/=|:/);
    if (kv.length < 2) continue;
    const who = kv[0].trim();
    const voice = kv[1].replace(/\(.*?\)/g, "").trim().split(/\s+/)[0];
    const id = /^boss$/i.test(who) ? "lead" : core.agentIdFrom(who);
    if (id && voice) cast[id] = voice;
  }
  return cast;
}

function castFor(profileMd) {
  const cast = { ...DEFAULT_CAST };
  for (const [id, voice] of Object.entries(parseVoiceCast(profileMd))) if (voiceIdFor(voice)) cast[id] = voice;
  return cast;
}

module.exports = { FREE_VOICES, DEFAULT_CAST, voiceIdFor, parseVoiceCast, castFor };
