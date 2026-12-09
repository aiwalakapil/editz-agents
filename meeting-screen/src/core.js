/* Editz Meeting Screen: pure logic (no DOM). Works in the browser (window.EditzCore) and in Node (require). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.EditzCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var AGENTS = {
    lead: { name: "Team Lead", emoji: "🧑‍💼", color: "#9aa4b2" },
    research: { name: "Research Agent", emoji: "🔍", color: "#4f8cff" },
    script: { name: "Script Agent", emoji: "✍️", color: "#a46bff" },
    voice: { name: "Voice Agent", emoji: "🎙️", color: "#ff6b9a" },
    visual: { name: "Visual Agent", emoji: "🎨", color: "#ffb020" },
    editor: { name: "Editor Agent", emoji: "✂️", color: "#2ecc8f" },
    dm: { name: "DM Agent", emoji: "💬", color: "#22c3e6" },
  };
  var IDS = Object.keys(AGENTS);
  var DEFAULT_TITLE = "Editz AI Team · Meeting";

  function isObj(x) {
    return x !== null && typeof x === "object" && !Array.isArray(x);
  }
  function str(x) {
    return typeof x === "string" ? x.trim() : "";
  }

  // "research-agent", "Research Agent", "**DM Agent**", "🎙️ Voice Agent", "editor", "Team Lead" -> id
  function agentIdFrom(x) {
    var s = String(x == null ? "" : x).toLowerCase().replace(/[^a-z]+/g, " ").trim();
    s = s.replace(/\s*agent$/, "").trim();
    if (!s) return null;
    if (s === "team lead" || s === "lead" || s === "teamlead") return "lead";
    return IDS.indexOf(s) >= 0 && s !== "lead" ? s : null;
  }

  function emptyMeeting() {
    return {
      version: 1,
      title: DEFAULT_TITLE,
      boss: { name: "Boss", photo: null },
      status: "running",
      working: null,
      lines: [],
      result: { hook: null, keyword: null, next: null },
    };
  }

  function normalizeMeeting(input) {
    var m = emptyMeeting();
    var errors = [];
    if (!isObj(input)) {
      errors.push("meeting.js khali hai ya galat format mein hai");
      return { meeting: m, errors: errors };
    }
    if (str(input.title)) m.title = str(input.title);
    if (isObj(input.boss)) {
      if (str(input.boss.name)) m.boss.name = str(input.boss.name);
      if (str(input.boss.photo)) m.boss.photo = str(input.boss.photo);
    }
    if (input.status !== undefined) {
      if (input.status === "done" || input.status === "running") m.status = input.status;
      else errors.push('status sirf "running" ya "done" ho sakta hai');
    }
    if (input.working != null && input.working !== "") {
      var w = agentIdFrom(input.working);
      if (w) m.working = w;
      else errors.push("working agent samajh nahi aaya: " + String(input.working));
    }
    if (m.status === "done") m.working = null;

    if (input.lines !== undefined && !Array.isArray(input.lines)) errors.push("lines ek list honi chahiye");
    var raw = Array.isArray(input.lines) ? input.lines : [];
    var byN = {};
    var pending = [];
    var maxN = 0;
    raw.forEach(function (l, i) {
      if (!isObj(l)) {
        errors.push("line " + (i + 1) + " object nahi hai");
        return;
      }
      var text = str(l.text);
      if (!text) {
        errors.push("line " + (i + 1) + " ka text khali hai");
        return;
      }
      var agent = agentIdFrom(l.agent);
      if (!agent) {
        errors.push("line " + (i + 1) + ": agent '" + String(l.agent) + "' nahi pehchana, Team Lead dikhaya");
        agent = "lead";
      }
      var line = { n: null, agent: agent, text: text, audio: str(l.audio) || null };
      if (typeof l.n === "number" && Number.isInteger(l.n) && l.n > 0) {
        line.n = l.n;
        if (byN[l.n]) errors.push("line number " + l.n + " do baar hai, aakhri wali rakhi");
        byN[l.n] = line;
        if (l.n > maxN) maxN = l.n;
      } else {
        pending.push(line);
      }
    });
    pending.forEach(function (line) {
      maxN += 1;
      line.n = maxN;
      byN[maxN] = line;
    });
    m.lines = Object.keys(byN)
      .map(function (k) {
        return byN[k];
      })
      .sort(function (a, b) {
        return a.n - b.n;
      });

    if (isObj(input.result)) {
      ["hook", "keyword", "next"].forEach(function (k) {
        m.result[k] = str(input.result[k]) || null;
      });
    }
    return { meeting: m, errors: errors };
  }

  function newLines(prev, next) {
    var seen = {};
    if (prev && Array.isArray(prev.lines)) prev.lines.forEach(function (l) { seen[l.n] = true; });
    return (next && next.lines ? next.lines : []).filter(function (l) {
      return !seen[l.n];
    });
  }

  // ---- player: which line is speaking now (pure reducer) ----
  function playerInit() {
    return { started: false, queue: [], playing: null, played: new Set() };
  }
  function advance(s) {
    if (s.started && !s.playing && s.queue.length) {
      s.playing = s.queue[0];
      s.queue = s.queue.slice(1);
    }
    return s;
  }
  function playerReduce(state, action) {
    var s = { started: state.started, queue: state.queue.slice(), playing: state.playing, played: new Set(state.played) };
    switch (action && action.type) {
      case "enqueue":
        (action.lines || []).forEach(function (l) {
          var taken =
            s.played.has(l.n) ||
            (s.playing && s.playing.n === l.n) ||
            s.queue.some(function (q) { return q.n === l.n; });
          if (!taken) s.queue.push(l);
        });
        s.queue.sort(function (a, b) { return a.n - b.n; });
        return advance(s);
      case "start":
        s.started = true;
        return advance(s);
      case "hush":
        if (s.playing) s.played.add(s.playing.n);
        s.queue.forEach(function (q) { s.played.add(q.n); });
        (action.lines || []).forEach(function (l) { s.played.add(l.n); });
        s.playing = null;
        s.queue = [];
        return s;
      case "ended":
      case "error":
        if (s.playing) s.played.add(s.playing.n);
        s.playing = null;
        return advance(s);
      default:
        return s;
    }
  }

  // Text for the free browser voice: no markdown, emoji or links.
  function speakable(text) {
    if (text == null) return "";
    return String(text)
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/\p{Extended_Pictographic}|️|‍|⃣/gu, " ")
      .replace(/[*`_#>~|]/g, "")
      .replace(/\s+/g, " ")
      .replace(/\s+([,.!?])/g, "$1")
      .trim();
  }

  // Text for the screen: emoji stay, markdown marks go.
  function displayText(text) {
    if (text == null) return "";
    return String(text).replace(/^\s*📢\s*/, "").replace(/\*\*|__|`/g, "").replace(/\s+/g, " ").trim();
  }

  // How long to show a line with no sound, and when to give up on a voice that never ends.
  function readMs(text, speed) {
    var n = String(text || "").length;
    return Math.round(Math.min(7000, Math.max(1500, n * 60)) / (speed || 1));
  }
  function safetyMs(text, speed) {
    var n = String(text || "").length;
    return Math.round((2000 + n * 120) / (speed || 1));
  }

  function pickVoice(voices) {
    if (!Array.isArray(voices) || !voices.length) return null;
    var lang = function (v) { return String(v && v.lang ? v.lang : "").toLowerCase().replace("_", "-"); };
    var find = function (test) {
      for (var i = 0; i < voices.length; i++) if (test(lang(voices[i]))) return voices[i];
      return null;
    };
    return (
      find(function (l) { return l.indexOf("hi") === 0; }) ||
      find(function (l) { return l === "en-in"; }) ||
      find(function (l) { return l.indexOf("en") === 0; }) ||
      voices[0]
    );
  }

  function clock(sec) {
    var t = Math.max(0, Math.floor(Number(sec) || 0));
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return pad(Math.floor(t / 60)) + ":" + pad(t % 60);
  }

  var PREFIX = "window.EDITZ_MEETING = ";
  function parseMeetingScript(text) {
    var s = String(text == null ? "" : text);
    var m = /window\.EDITZ_MEETING\s*=\s*/.exec(s);
    if (!m) return { ok: false, error: "window.EDITZ_MEETING nahi mila" };
    var body = s.slice(m.index + m[0].length).trim().replace(/;\s*$/, "");
    try {
      return { ok: true, data: JSON.parse(body) };
    } catch (e) {
      return { ok: false, error: "meeting.js ka JSON galat hai: " + e.message };
    }
  }
  function meetingScript(data) {
    var BS = String.fromCharCode(92);
    var json = JSON.stringify(data, null, 2)
      .replace(/</g, BS + "u003c")
      .replace(new RegExp(String.fromCharCode(0x2028), "g"), BS + "u2028")
      .replace(new RegExp(String.fromCharCode(0x2029), "g"), BS + "u2029");
    return PREFIX + json + ";\n";
  }

  return {
    AGENTS: AGENTS,
    agentIdFrom: agentIdFrom,
    normalizeMeeting: normalizeMeeting,
    newLines: newLines,
    playerInit: playerInit,
    playerReduce: playerReduce,
    speakable: speakable,
    displayText: displayText,
    readMs: readMs,
    safetyMs: safetyMs,
    pickVoice: pickVoice,
    clock: clock,
    parseMeetingScript: parseMeetingScript,
    meetingScript: meetingScript,
  };
});
