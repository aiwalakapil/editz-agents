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
    $("send").textContent = b ? "⏳ Line mein daalo" : "Bhejo ➤";
    $("stop").hidden = !b;
    if (!b && queued) { var q = queued; queued = null; addMsg("note", "📨 Line wala sawaal bhej diya"); send(q); }
  }
  function renderVoice() {
    var t = $("voice-toggle");
    t.classList.toggle("on", voice.on);
    t.textContent = voice.on ? "🎙️ ElevenLabs awaaz ON" : "🔈 Free browser voice";
    $("voice-left").textContent = voice.on ? "Credits (is session): " + voice.left + " / " + voice.limit : "";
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
    var bits = ["✅ Key judi hai"];
    if (voice.source === "env") bits = ["✅ Key mili (terminal / computer settings se)"];
    if (voice.source === "file") bits = ["✅ Key mili (is computer pe saved)"];
    if (a && a.tier) bits.push(a.tier + " plan");
    if (a && typeof a.left === "number") bits.push(a.left + " credits bache");
    return bits.join(" · ") + ". Ab neeche 🔈 dabao → awaaz ON.";
  }
  function renderSetup() {
    $("claude-status").textContent = setup.claude
      ? "✅ Claude Code mil gaya. Login nahi hai toh neeche wala button."
      : "❌ Claude Code nahi mila. Pehle install karo, phir terminal band karke Live dobara chalao.";
    $("claude-status").className = setup.claude ? "ok" : "bad";
    $("claude-code-link").hidden = !!setup.claude;
    $("setup-sum").textContent = "Claude " + (setup.claude ? "✅" : "❌") + " · ElevenLabs " + (voice.available ? "✅" : "➖ (free voice)");
    $("key-forget").hidden = !voice.available || voice.source === "env";
    $("key-remember").checked = !!voice.saved;
    if (voice.available) keyMsg(accountText(), "ok");
    else if ($("key-status").className !== "bad") keyMsg("Key nahi hai: free browser voice chalegi. ElevenLabs ki awaaz chahiye toh key daalo.");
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
    mark("step2", s2, s1, s2 ? "✅ " + setup.study : setup.shots ? "📷 " + setup.shots + " · ab Study" : "⬜");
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
    addMsg("note", "📷 " + files.length + " screenshot upload ho rahe hain…");
    files.forEach(function (f) {
      fetch("/api/upload?name=" + encodeURIComponent(f.name), { method: "POST", headers: { "x-editz-token": TOKEN, "content-type": "application/octet-stream" }, body: f })
        .then(function (r) { return r.json().then(function (j) { return { status: r.status, json: j }; }); })
        .then(function (r) { if (r.status === 200) saved++; else showError(f.name + ": " + (r.json.error || r.status)); }, function () { showError("Upload nahi hua: " + f.name); })
        .then(function () {
          if (++done < files.length) return;
          if (saved) {
            addMsg("note", "✅ " + saved + " screenshot save: my-insta/ · Ab 📊 Study: handle aur niche bolo/likho, phir Bhejo");
            $("mode").value = "study";
            if (!$("say-input").value) $("say-input").placeholder = "Jaise: @mera.handle, video editing tips · study karo";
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
    if (!key) { keyMsg("Pehle key paste karo.", "bad"); input.focus(); return; }
    $("key-save").disabled = true;
    keyMsg("Key test ho rahi hai (0 credit)…");
    post("/api/key", { key: key, remember: $("key-remember").checked }).then(function (r) {
      $("key-save").disabled = false;
      if (r.status === 200) {
        voice = r.json;
        renderVoice();
        if (r.json.note) keyMsg(accountText() + " " + r.json.note, "ok");
        showError("");
      } else keyMsg("❌ " + ((r.json && r.json.error) || "Key save nahi hui (" + r.status + ")"), "bad");
    }, function () {
      $("key-save").disabled = false;
      keyMsg("❌ Server se connection toot gaya. Terminal mein Live dobara chalao.", "bad");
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
      addMsg("note", "⏳ Team abhi kaam kar rahi hai. Ye sawaal line mein hai, kaam khatam hote hi apne aap jayega: " + text);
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
      } else showError(r.json.error || "Bhej nahi paaye (" + r.status + ")");
    }, function () { showError("Server se connection toot gaya. Terminal mein Live dobara chalao."); });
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
    else if (ev.type === "stopped") addMsg("note", "⏹ Rok diya");
    else if (ev.type === "result") {
      if (ev.denied && ev.denied.length) addMsg("note", "Ye kaam permission ki wajah se skip hua: " + ev.denied.join(", ") + " (terminal wale Claude mein karo)");
    }
  };
  es.onerror = function () { if (es.readyState === 2) showError("Server band ho gaya. Terminal mein Live dobara chalao."); };

  // ---------- controls ----------
  $("say-form").addEventListener("submit", function (e) { e.preventDefault(); send($("say-input").value); });
  $("stop").onclick = function () { post("/api/stop"); };
  $("shots").onclick = pickShots;
  $("shots-input").addEventListener("change", function () { uploadShots(this.files); });
  $("step1").onclick = function () { $("setup").open = !$("setup").open; };
  $("step2").onclick = function () {
    if (!setup.shots) return pickShots();
    $("mode").value = "study";
    $("say-input").placeholder = "Jaise: @mera.handle, video editing tips · study karo";
    $("say-input").focus();
  };
  $("step3").onclick = function () {
    $("mode").value = "meeting";
    $("say-input").placeholder = "Agli reel ka idea bolo… ya likho: tum idea do";
    $("say-input").focus();
  };
  $("voice-toggle").onclick = function () {
    unlockSound();
    var turnOn = !voice.on;
    if (turnOn) {
      if (!voice.available) {
        openKeyBox("ElevenLabs key nahi hai. Yahan key daalo (test free hai). Tab tak free browser voice chalegi.");
        return;
      }
      var ok = window.confirm("ElevenLabs awaaz ON karoon?\n\nHar line ~15–40 credits (" + voice.model + ").\nIs session ki limit: " + voice.limit + " credits, bache: " + voice.left + ".\nLimit khatam → free browser voice.");
      if (!ok) return;
    }
    post("/api/voice", { on: turnOn }).then(function (r) {
      if (r.status === 200) { voice = r.json; renderVoice(); showError(""); }
      else if (r.json && r.json.error === "no_key") openKeyBox(r.json.message);
      else showError((r.json && (r.json.message || r.json.error)) || "Voice change nahi hua");
    });
  };
  $("key-save").onclick = saveKey;
  $("el-key").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); saveKey(); } });
  $("key-forget").onclick = function () {
    fetch("/api/key", { method: "DELETE", headers: { "x-editz-token": TOKEN } })
      .then(function (r) { return r.json(); })
      .then(function (j) { voice = j; renderVoice(); keyMsg("🗑️ Key hata di. Ab free browser voice chalegi."); });
  };

  // ---------- mic (Chrome / Edge / Safari). Mac Dictation (Fn Fn) also types into the box. ----------
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null;
  var listening = false;
  if (!SR) {
    $("mic").title = "Is browser mein mic nahi chalta. Chrome use karo, ya Mac pe Fn do baar (Dictation) / Windows pe Win + H";
    $("mic").onclick = function () { showError($("mic").title); $("say-input").focus(); };
  } else {
    $("mic").onclick = function () {
      unlockSound();
      M.hush(); // Boss is about to talk: the team goes quiet
      if (listening) { rec.stop(); return; }
      rec = new SR();
      rec.lang = "hi-IN";
      rec.interimResults = true;
      rec.continuous = false;
      rec.onstart = function () { listening = true; $("mic").classList.add("listening"); showError(""); };
      rec.onend = function () { listening = false; $("mic").classList.remove("listening"); };
      rec.onerror = function (e) {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") showError("Mic ki permission nahi mili. Browser ke address bar mein 🔒/🎤 pe click karke Allow karo.");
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
