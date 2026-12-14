/* Editz Live: browser side. Mic/text -> local server -> Claude Code. Meeting updates arrive over SSE. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var TOKEN = window.EDITZ_LIVE.token;
  var M = window.EditzMeeting;
  var busy = false;
  var voice = { available: false, on: false, left: 0, limit: 0, model: "" };
  var setup = { claude: true, profile: false, shots: 0, study: null, folder: "" };
  var started = false;

  function addMsg(who, text) {
    var d = document.createElement("div");
    d.className = "msg " + who;
    d.textContent = text;
    $("chat").appendChild(d);
    $("chat").scrollTop = $("chat").scrollHeight;
  }
  function showError(msg) {
    $("live-error").textContent = msg ? "❌ " + msg : "";
    $("live-error").hidden = !msg;
  }
  // A question asked while the team is working waits here and goes as soon as the team is free.
  var queued = null;
  function setBusy(b) {
    busy = b;
    $("send").disabled = false;
    $("send").textContent = b ? "⏳ Add to queue" : "Send ➤";
    $("stop").hidden = !b;
    if (!b && queued) { var q = queued; queued = null; addMsg("note", "📨 Sent the queued question"); send(q); }
  }
  function renderVoice() {
    var t = $("voice-toggle");
    t.classList.toggle("on", voice.on);
    t.textContent = voice.on ? "🎙️ ElevenLabs voice ON" : "🔈 Free browser voice";
    $("voice-left").textContent = voice.on ? "Credits (this session): " + voice.left + " / " + voice.limit : "";
    renderSetup();
  }

  // ---------- ⚙️ Setup: Claude button + ElevenLabs key box ----------
  function keyMsg(text, cls) {
    var p = $("key-status");
    p.textContent = text;
    p.className = cls || "muted";
  }
  function accountText() {
    var a = voice.account;
    var bits = ["✅ Key connected"];
    if (voice.source === "env") bits = ["✅ Key found (from the terminal / computer settings)"];
    if (voice.source === "file") bits = ["✅ Key found (saved on this computer)"];
    if (a && a.tier) bits.push(a.tier + " plan");
    if (a && typeof a.left === "number") bits.push(a.left + " credits left");
    return bits.join(" · ") + ". Now press 🔈 below → voice ON.";
  }
  function renderSetup() {
    $("claude-status").textContent = setup.claude
      ? "✅ Claude Code found. Not logged in? Use the button below."
      : "❌ Claude Code not found. Install it first, then close the terminal and start Live again.";
    $("claude-status").className = setup.claude ? "ok" : "bad";
    $("claude-code-link").hidden = !!setup.claude;
    $("setup-sum").textContent = "Claude " + (setup.claude ? "✅" : "❌") + " · ElevenLabs " + (voice.available ? "✅" : "➖ (free voice)");
    $("key-forget").hidden = !voice.available || voice.source === "env";
    $("key-remember").checked = !!voice.saved;
    if (voice.available) keyMsg(accountText(), "ok");
    else if ($("key-status").className !== "bad") keyMsg("No key: the free browser voice will be used. Add a key if you want the ElevenLabs voice.");
    if (!setup.claude) $("setup").open = true;
    renderSteps();
  }
  // 🚀 first-run steps: 1 Setup · 2 Insta screenshots + Study · 3 next reel meeting
  function renderSteps() {
    var s1 = !!setup.claude, s2 = !!setup.study, s3 = !!madeMeeting;
    var mark = function (id, done, isNext, text) {
      var b = $(id);
      b.classList.toggle("done", done);
      b.classList.toggle("next", !done && isNext);
      b.querySelector(".st").textContent = text;
    };
    mark("step1", s1, true, s1 ? "✅" : "❌ Claude");
    mark("step2", s2, s1, s2 ? "✅ " + setup.study : setup.shots ? "📷 " + setup.shots + " · now Study" : "⬜");
    mark("step3", s3, s1 && s2, s3 ? "✅" : "⬜");
    $("folder").textContent = setup.folder ? "📁 Files: " + setup.folder : "";
  }
  var madeMeeting = false;
  function pickShots() { unlockSound(); $("shots-input").click(); }
  function uploadShots(files) {
    files = Array.prototype.slice.call(files || []);
    if (!files.length) return;
    showError("");
    var done = 0, saved = 0;
    addMsg("note", "📷 " + files.length + " screenshot(s) uploading…");
    files.forEach(function (f) {
      fetch("/api/upload?name=" + encodeURIComponent(f.name), { method: "POST", headers: { "x-editz-token": TOKEN, "content-type": "application/octet-stream" }, body: f })
        .then(function (r) { return r.json().then(function (j) { return { status: r.status, json: j }; }); })
        .then(function (r) { if (r.status === 200) saved++; else showError(f.name + ": " + (r.json.error || r.status)); }, function () { showError("Upload failed: " + f.name); })
        .then(function () {
          if (++done < files.length) return;
          if (saved) {
            addMsg("note", "✅ " + saved + " screenshot(s) saved: my-insta/ · Now 📊 Study: say/type your handle and niche, then Send");
            $("mode").value = "study";
            if (!$("say-input").value) $("say-input").placeholder = "e.g. @my.handle, video editing tips · study it";
            $("say-input").focus();
          }
          $("shots-input").value = "";
        });
    });
  }
  function saveKey() {
    var input = $("el-key");
    var key = input.value.trim();
    input.value = ""; // the key never stays on the page
    if (!key) { keyMsg("Paste the key first.", "bad"); input.focus(); return; }
    $("key-save").disabled = true;
    keyMsg("Testing the key (0 credits)…");
    post("/api/key", { key: key, remember: $("key-remember").checked }).then(function (r) {
      $("key-save").disabled = false;
      if (r.status === 200) {
        voice = r.json;
        renderVoice();
        if (r.json.note) keyMsg(accountText() + " " + r.json.note, "ok");
        showError("");
      } else keyMsg("❌ " + ((r.json && r.json.error) || "Key not saved (" + r.status + ")"), "bad");
    }, function () {
      $("key-save").disabled = false;
      keyMsg("❌ Lost the connection to the server. Start Live again in the terminal.", "bad");
    });
  }
  function openKeyBox(msg) {
    $("setup").open = true;
    keyMsg(msg, "bad");
    $("el-key").focus();
  }

  function post(path, body) {
    return fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-editz-token": TOKEN },
      body: JSON.stringify(body || {}),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, json: j }; });
    });
  }

  // Browsers allow sound only after the user clicks/types once: every control calls this first.
  function unlockSound() {
    if (!started) { started = true; M.start(true); }
  }

  function send(text) {
    text = (text || "").trim();
    if (!text) return;
    unlockSound();
    M.hush();
    if (busy) {
      queued = queued ? queued + " | " + text : text;
      $("say-input").value = "";
      addMsg("note", "⏳ The team is still working. This question is queued and goes out as soon as they finish: " + text);
      return;
    }
    showError("");
    var mode = $("mode").value;
    post("/api/say", { text: text, mode: mode }).then(function (r) {
      if (r.status === 202) {
        $("say-input").value = "";
        if (mode === "meeting") madeMeeting = true;
        if (mode === "meeting" || mode === "study") $("mode").value = "chat"; // next message continues with the same team
        renderSteps();
      } else showError(r.json.error || "Could not send (" + r.status + ")");
    }, function () { showError("Lost the connection to the server. Start Live again in the terminal."); });
  }

  // ---------- events from the server ----------
  var es = new EventSource("/api/events?k=" + encodeURIComponent(TOKEN));
  es.onmessage = function (m) {
    var ev = JSON.parse(m.data);
    if (ev.type === "hello") {
      M.apply(ev.meeting, { silent: true }); // page (re)opened: old lines are shown, not spoken again
      setBusy(ev.busy);
      if (ev.busy || ev.team) $("mode").value = "chat"; // a team is already on the call: keep talking to it
      voice = ev.voice;
      if (ev.setup) setup = ev.setup;
      madeMeeting = !!(ev.meeting && ev.meeting.lines && ev.meeting.lines.length);
      renderVoice();
    } else if (ev.type === "state") M.apply(ev.meeting);
    else if (ev.type === "chat") addMsg(ev.who === "boss" ? "boss" : "lead", ev.text);
    else if (ev.type === "busy") setBusy(ev.busy);
    else if (ev.type === "setup") { setup = ev; renderSteps(); }
    else if (ev.type === "voice") { voice = ev; renderVoice(); }
    else if (ev.type === "error") showError(ev.message);
    else if (ev.type === "stopped") addMsg("note", "⏹ Stopped");
    else if (ev.type === "result") {
      if (ev.denied && ev.denied.length) addMsg("note", "Skipped because of permissions: " + ev.denied.join(", ") + " (do this in Claude in the terminal)");
    }
  };
  es.onerror = function () { if (es.readyState === 2) showError("The server stopped. Start Live again in the terminal."); };

  // ---------- controls ----------
  $("say-form").addEventListener("submit", function (e) { e.preventDefault(); send($("say-input").value); });
  $("stop").onclick = function () { post("/api/stop"); };
  $("shots").onclick = pickShots;
  $("shots-input").addEventListener("change", function () { uploadShots(this.files); });
  $("step1").onclick = function () { $("setup").open = !$("setup").open; };
  $("step2").onclick = function () {
    if (!setup.shots) return pickShots();
    $("mode").value = "study";
    $("say-input").placeholder = "e.g. @my.handle, video editing tips · study it";
    $("say-input").focus();
  };
  $("step3").onclick = function () {
    $("mode").value = "meeting";
    $("say-input").placeholder = "Say the next reel idea… or type: you give me an idea";
    $("say-input").focus();
  };
  $("voice-toggle").onclick = function () {
    unlockSound();
    var turnOn = !voice.on;
    if (turnOn) {
      if (!voice.available) {
        openKeyBox("No ElevenLabs key. Add a key here (the test is free). Until then the free browser voice is used.");
        return;
      }
      var ok = window.confirm("Turn the ElevenLabs voice ON?\n\nEach line ~15–40 credits (" + voice.model + ").\nThis session's limit: " + voice.limit + " credits, left: " + voice.left + ".\nWhen the limit runs out → free browser voice.");
      if (!ok) return;
    }
    post("/api/voice", { on: turnOn }).then(function (r) {
      if (r.status === 200) { voice = r.json; renderVoice(); showError(""); }
      else if (r.json && r.json.error === "no_key") openKeyBox(r.json.message);
      else showError((r.json && (r.json.message || r.json.error)) || "Could not change the voice");
    });
  };
  $("key-save").onclick = saveKey;
  $("el-key").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); saveKey(); } });
  $("key-forget").onclick = function () {
    fetch("/api/key", { method: "DELETE", headers: { "x-editz-token": TOKEN } })
      .then(function (r) { return r.json(); })
      .then(function (j) { voice = j; renderVoice(); keyMsg("🗑️ Key removed. The free browser voice will be used now."); });
  };

  // ---------- mic (Chrome / Edge / Safari). Mac Dictation (Fn Fn) also types into the box. ----------
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null;
  var listening = false;
  if (!SR) {
    $("mic").title = "The mic doesn't work in this browser. Use Chrome, or on Mac press Fn twice (Dictation) / on Windows press Win + H";
    $("mic").onclick = function () { showError($("mic").title); $("say-input").focus(); };
  } else {
    $("mic").onclick = function () {
      unlockSound();
      M.hush(); // Boss is about to talk: the team goes quiet
      if (listening) { rec.stop(); return; }
      rec = new SR();
      rec.lang = "hi-IN"; // the Boss speaks Hinglish
      rec.interimResults = true;
      rec.continuous = false;
      rec.onstart = function () { listening = true; $("mic").classList.add("listening"); showError(""); };
      rec.onend = function () { listening = false; $("mic").classList.remove("listening"); };
      rec.onerror = function (e) {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") showError("No mic permission. Click 🔒/🎤 in the browser's address bar and choose Allow.");
        else if (e.error !== "no-speech" && e.error !== "aborted") showError("Mic error: " + e.error);
      };
      rec.onresult = function (e) {
        var text = "";
        var final = false;
        for (var i = 0; i < e.results.length; i++) {
          text += e.results[i][0].transcript;
          if (e.results[i].isFinal) final = true;
        }
        $("say-input").value = text;
        if (final && $("auto-send").checked) send(text);
      };
      rec.start();
    };
  }
  window.EditzLive = { send: send, state: function () { return { busy: busy, voice: voice }; } };
})();
