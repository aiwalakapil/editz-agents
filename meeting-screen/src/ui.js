/* Editz Meeting Screen: browser side. Reads meeting.js (written by /meeting) again and again, shows tiles, speaks lines. */
(function () {
  "use strict";
  var C = window.EditzCore;
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var POLL = Math.max(100, Number(params.get("poll")) || 1500);
  var SPEED = Math.max(1, Number(params.get("speed")) || 1);
  var DEMO = params.get("demo") === "1";
  var LIVE = !!window.EDITZ_LIVE; // Editz Live app: live.js pushes the meeting, no meeting.js polling

  var meeting = null; // last good, normalized
  var player = C.playerInit();
  var muted = false;
  var token = 0;
  var currentAudio = null;
  var t0 = Date.now();
  var stopped = false;

  // ---------- tiles ----------
  var ORDER = ["boss", "research", "script", "voice", "visual", "editor", "dm"];
  var tiles = {};
  ORDER.forEach(function (id) {
    var a = id === "boss" ? { name: "Boss", emoji: "👑", color: "#ffd24a" } : C.AGENTS[id];
    var t = document.createElement("div");
    t.className = "tile";
    t.dataset.agent = id;
    t.style.setProperty("--c", a.color);
    var av = document.createElement("div");
    av.className = "avatar";
    av.textContent = a.emoji;
    var nm = document.createElement("div");
    nm.className = "name";
    nm.textContent = a.name;
    var st = document.createElement("div");
    st.className = "state";
    st.textContent = id === "boss" ? "👑 Boss" : "waiting";
    var wv = document.createElement("div");
    wv.className = "wave";
    wv.innerHTML = "<i></i><i></i><i></i><i></i>";
    t.append(av, nm, wv, st);
    $("grid").appendChild(t);
    tiles[id] = { el: t, avatar: av, name: nm, state: st };
  });

  var bossPhoto = null;
  function renderBoss(boss) {
    tiles.boss.name.textContent = boss.name;
    if (boss.photo === bossPhoto) return;
    bossPhoto = boss.photo;
    var av = tiles.boss.avatar;
    av.textContent = (boss.name || "B").trim().charAt(0).toUpperCase();
    if (boss.photo) {
      var img = new Image();
      img.alt = boss.name;
      img.onload = function () { av.textContent = ""; av.appendChild(img); };
      img.src = boss.photo;
    }
  }

  // ---------- render ----------
  function render() {
    var m = meeting;
    var speakingN = player.playing ? player.playing.n : null;
    var speakingAgent = player.playing ? player.playing.agent : null;
    ORDER.forEach(function (id) {
      if (id === "boss") return;
      var t = tiles[id];
      var hasLine = !!(m && m.lines.some(function (l) { return l.agent === id; }));
      var working = !!(m && m.working === id);
      t.el.classList.toggle("working", working);
      t.el.classList.toggle("speaking", speakingAgent === id);
      t.el.classList.toggle("reported", hasLine && !working);
      t.state.textContent =
        speakingAgent === id ? "speaking 🔊" : working ? "working" : hasLine ? "✅ reported" : "waiting";
    });
    if (speakingAgent === "lead") tiles.boss.el.classList.add("speaking");
    else tiles.boss.el.classList.remove("speaking");

    if (!m) return;
    $("title").textContent = m.title;
    document.title = m.title;
    renderBoss(m.boss);
    $("live").hidden = m.status !== "running";
    if (m.status === "done") {
      if (LIVE && !m.lines.length) $("status").textContent = "🎤 Speak or type: today's reel idea";
      else if (LIVE && !(m.result.hook || m.result.keyword)) $("status").textContent = "✅ Done. What next? 🎤 Speak or type";
      else $("status").textContent = "✅ Meeting over · Reel Pack ready";
    } else if (m.working) $("status").textContent = C.AGENTS[m.working].emoji + " " + C.AGENTS[m.working].name + " is working…";
    else $("status").textContent = LIVE ? "🧑‍💼 Team Lead is thinking…" : "🟢 Meeting in progress";

    var ol = $("transcript");
    if (ol.children.length !== m.lines.length || ol.dataset.sig !== sig(m)) {
      ol.textContent = "";
      m.lines.forEach(function (l) {
        var a = C.AGENTS[l.agent];
        var li = document.createElement("li");
        li.dataset.n = l.n;
        li.style.setProperty("--c", a.color);
        var who = document.createElement("span");
        who.className = "who";
        who.textContent = a.emoji + " " + a.name + ":";
        li.append(who, document.createTextNode(C.displayText(l.text)));
        ol.appendChild(li);
      });
      ol.dataset.sig = sig(m);
    }
    Array.prototype.forEach.call(ol.children, function (li) {
      li.classList.toggle("now", Number(li.dataset.n) === speakingN);
    });

    var r = m.result;
    var showResult = m.status === "done" && !!(r.hook || r.keyword || r.next);
    $("result").hidden = !showResult;
    $("r-hook").textContent = r.hook || "–";
    $("r-keyword").textContent = r.keyword || "–";
    $("r-next").textContent = r.next || "–";
  }
  function sig(m) {
    return m.lines.map(function (l) { return l.n + ":" + l.text.length; }).join(",");
  }

  function setCaption(line) {
    if (!line) {
      $("caption-who").textContent = "";
      $("caption-text").textContent = "";
      return;
    }
    var a = C.AGENTS[line.agent];
    $("caption-who").textContent = a.emoji + " " + a.name + ":";
    $("caption-who").style.color = a.color;
    $("caption-text").textContent = C.displayText(line.text);
  }

  // ---------- sound ----------
  var PITCH = { lead: 1, research: 1.05, script: 0.95, voice: 1.15, visual: 1.1, editor: 0.9, dm: 1.2 };

  function dispatch(action) {
    var before = player.playing;
    player = C.playerReduce(player, action);
    if (player.playing && player.playing !== before) play(player.playing);
    render();
    if (!player.playing) {
      setCaption(null);
      // only after something was actually said (an idle Live screen has no lines yet)
      if (meeting && meeting.status === "done" && meeting.lines.length && player.started && !player.queue.length) {
        var packed = meeting.result.hook || meeting.result.keyword;
        $("caption-who").textContent = "✅";
        $("caption-text").textContent = LIVE && !packed ? "Done. What next? 🎤 Speak or type" : "Meeting over. Reel Pack ready, check the files.";
        scrollIntoSide($("result"));
      }
    }
  }
  function scrollIntoSide(el) {
    if (el && !el.hidden && el.scrollIntoView) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function play(line) {
    var my = ++token;
    var finished = false;
    var finish = function () {
      if (finished || my !== token) return;
      finished = true;
      clearTimeout(safety);
      dispatch({ type: "ended" });
    };
    var safety = null;
    setCaption(line);
    render(); // tile glows before any sound starts
    scrollIntoSide(document.querySelector('#transcript li[data-n="' + line.n + '"]'));

    if (muted) {
      safety = setTimeout(finish, C.readMs(line.text, SPEED));
      return;
    }
    var spoke = false;
    var speak = function () {
      if (spoke || finished || my !== token) return;
      spoke = true;
      clearTimeout(safety);
      var text = C.speakable(line.text);
      var synth = window.speechSynthesis;
      if (!text || !synth || typeof window.SpeechSynthesisUtterance !== "function") {
        safety = setTimeout(finish, C.readMs(line.text, SPEED));
        return;
      }
      var u = new SpeechSynthesisUtterance(text);
      var v = C.pickVoice(synth.getVoices ? synth.getVoices() : []);
      try { if (v) u.voice = v; } catch (e) { /* not a real voice object */ }
      u.lang = (v && v.lang) || "hi-IN";
      u.pitch = PITCH[line.agent] || 1;
      u.rate = 1;
      u.onend = finish;
      u.onerror = finish;
      safety = setTimeout(finish, C.safetyMs(text, SPEED));
      synth.speak(u);
    };

    if (line.audio) {
      var audio = new Audio();
      currentAudio = audio;
      audio.addEventListener("ended", finish);
      audio.addEventListener("error", speak);
      audio.src = line.audio;
      safety = setTimeout(speak, 45000 / SPEED);
      var p;
      try { p = audio.play(); } catch (e) { speak(); }
      if (p && typeof p.catch === "function") p.catch(speak);
    } else {
      speak();
    }
  }

  function start(withSound) {
    muted = !withSound;
    $("overlay").hidden = true;
    dispatch({ type: "start" });
  }

  // ---------- data ----------
  function apply(raw, opts) {
    var res = C.normalizeMeeting(raw);
    var fresh = C.newLines(meeting, res.meeting);
    meeting = res.meeting;
    showWarn(res.errors.length ? "⚠️ Problem in meeting.js: " + res.errors[0] : "");
    if (fresh.length && opts && opts.silent) dispatch({ type: "hush", lines: fresh });
    else if (fresh.length) dispatch({ type: "enqueue", lines: fresh });
    else render();
  }
  // The Boss is talking: stop the current line now and drop what was waiting (it stays in the notes).
  function hush() {
    token++;
    if (currentAudio) try { currentAudio.pause(); } catch (e) {}
    currentAudio = null;
    if (window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel();
    dispatch({ type: "hush" });
  }
  function showWarn(msg) {
    $("warn").textContent = msg;
    $("warn").hidden = !msg;
  }

  function poll() {
    if (stopped) return;
    window.EDITZ_MEETING = undefined;
    var s = document.createElement("script");
    s.src = "meeting.js?t=" + Date.now();
    s.onload = function () {
      s.remove();
      if (window.EDITZ_MEETING !== undefined) { $("demo-btn").hidden = true; apply(window.EDITZ_MEETING); }
      else showWarn("⚠️ meeting.js is being written or has an error. Showing the last good screen…");
      next();
    };
    s.onerror = function () {
      s.remove();
      if (!meeting) {
        $("status").textContent = "Waiting for the meeting… (meeting.js not made yet)";
        $("demo-btn").hidden = false;
      }
      next();
    };
    document.head.appendChild(s);
  }
  function next() {
    if (meeting && meeting.status === "done") return; // meeting over, stop reading the file
    setTimeout(poll, POLL);
  }

  // ---------- demo mode (?demo=1): sample meeting, no files ----------
  // The team speaks Hinglish, so the demo does too (it is also shown in Hindi reels). English meaning after each line.
  var DEMO_LINES = [
    ["research", "Boss, idea clear hai. 3 hooks diye, meri pick: viewer ka dard + frame 1 pe result."], // The idea is clear. I gave 3 hooks, my pick: the viewer's pain + the result in frame 1.
    ["script", "Boss, 45 second ka skit ready. Hook: raat 11 baje client ka message."], // The 45-second skit is ready. Hook: a client message at 11 PM.
    ["voice", "Boss, har character ki alag awaaz set. Turbo pe lagbhag 600 credits."], // Every character has its own voice. About 600 credits on Turbo.
    ["visual", "Boss, 3 shots ke prompts ready. Thumbnail mein tumhara face."], // Prompts for 3 shots are ready. Your face goes in the thumbnail.
    ["editor", "Boss, edit plan ready. Captions bade, har 2 second pe cut."], // Edit plan ready. Big captions, a cut every 2 seconds.
    ["dm", "Boss, keyword CLIENT ka flow ready. Follow gate bhi laga diya."], // The CLIENT keyword flow is ready. Follow gate added too.
  ];
  function demo() {
    var steps = [];
    var lines = [];
    DEMO_LINES.forEach(function (d, i) {
      steps.push({ working: d[0], lines: lines.slice() });
      lines = lines.concat([{ n: i + 1, agent: d[0], text: d[1] }]);
      steps.push({ working: null, lines: lines.slice() });
    });
    var i = 0;
    var tick = function () {
      var st = steps[i];
      var last = i === steps.length - 1;
      apply({
        title: "Editz AI Team · Demo meeting",
        boss: { name: "Boss" },
        status: last ? "done" : "running",
        working: st.working,
        lines: st.lines,
        result: { hook: "Raat 11 baje client ka message…", keyword: "CLIENT", next: "/voice chalao, phir edit" }, // hook: "A client message at 11 PM…", next: "Run /voice, then edit"
      });
      i += 1;
      if (!last) setTimeout(tick, POLL);
    };
    tick();
  }

  // ---------- controls ----------
  $("demo-btn").onclick = function () {
    stopped = true; // stop reading meeting.js
    $("demo-btn").hidden = true;
    demo();
  };
  $("start").onclick = function () { start(true); };
  $("start-mute").onclick = function () { start(false); };
  $("replay").onclick = function () {
    token++;
    if (currentAudio) try { currentAudio.pause(); } catch (e) {}
    if (window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel();
    player = C.playerInit();
    dispatch({ type: "enqueue", lines: meeting ? meeting.lines : [] });
    dispatch({ type: "start" });
  };
  $("fullscreen").onclick = function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  };
  document.addEventListener("keydown", function (e) {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; // typing, not shortcuts
    if (e.key === " " && !$("overlay").hidden) { e.preventDefault(); start(true); }
    else if (e.key === "m" || e.key === "M") muted = !muted;
    else if (e.key === "f" || e.key === "F") $("fullscreen").onclick();
  });
  setInterval(function () { $("clock").textContent = C.clock((Date.now() - t0) / 1000); }, 1000);

  window.EditzMeeting = {
    debug: function () {
      return {
        meeting: meeting,
        muted: muted,
        player: {
          started: player.started,
          playing: player.playing ? player.playing.n : null,
          queue: player.queue.map(function (l) { return l.n; }),
          played: Array.from(player.played),
        },
      };
    },
    stop: function () { stopped = true; },
    apply: apply,
    hush: hush,
    start: start,
  };

  render();
  if (DEMO) demo();
  else if (LIVE) {
    $("overlay").hidden = true; // live app: the first click/Enter in the talk bar unlocks sound
    $("status").textContent = "🎤 Speak or type: today's reel idea";
  }
  else poll();
})();
