/* DSM PRIME EXCHANGE INDIA v127 — ISOLATED PLUGIN MODULE 37: 37_dsm_ai_builder_studio.js */
/* Exact Gemini Mobile App UI Replica inside DSM PRIME:
   - Exact Top Bar: [☰] [Model+Reasoning Pill ▾] ... [✏️ New Chat] [⏪ 1-Click Undo] [✕]
   - Exact Floating Dark Mode+Reasoning Popover (ONLY the 4 clean options + कम/सामान्य/ज़्यादा — zero 18-item clutter!)
   - Exact Bottom Pill Composer: [+] (Screenshot Vision + Mode), Input, [🎤 Hindi Voice Typing], Dynamic [Voice-Wave <-> ↑ Send]
   - Exact AI Reply Action Bar: 👍 👎 ↻ <> 📋 ... [🔊 Right-Corner Hindi Speaker]
   - Full 0-Second Hot-Preview, 0-Second Hot-Apply, Auto Crash-Guard, 1-Click Instant Undo & Boot Live-Bundle */
(function() {
  "use strict";

  var V114_HOT_LS_KEY = "dsm_v114_hot_mods_v1";
  var V118_LOCK_LS_KEY = "dsm_v118_preset_lock_v1";

  window.__dsmAiCleanups = window.__dsmAiCleanups || {};
  window.__dsmModLoaded = window.__dsmModLoaded || {};

  var v114TimersByKey = {};
  var v114ActiveHotKeys = {};
  var v116SpkQueue = [];
  var v116SpkTimer = null;
  var v118SpeechRec = null;

  var V118_PRESETS = [
    { id: "auto",   shortHi: "ऑटो",    title: "ऑटो",                      sub: "आपकी कुंजी पर सबसे शक्तिशाली चालू मॉडल चुनता है", badge: "अनुशंसित", badgeCls: "free",  lock: false, probeKey: "" },
    { id: "helium", shortHi: "हीलियम", title: "रोज़मर्रा के कामों में मदद", sub: "हीलियम / हाइड्रोजन · मुफ़्त एपीआई पर तेज़",       badge: "नया",      badgeCls: "new",   lock: false, probeKey: "gemini-4-hydrogen" },
    { id: "neon",   shortHi: "नियॉन",  title: "बारीकी से विश्लेषण करना",   sub: "नियॉन · गहरी कोडिंग व बारीक विश्लेषण",           badge: "",         badgeCls: "",      lock: false, probeKey: "gemini-4-neon" },
    { id: "carbon", shortHi: "कार्बन", title: "कोड और मुश्किल काम",        sub: "कार्बन · सबसे कठिन कोडिंग कार्य",                badge: "",         badgeCls: "",      lock: true,  probeKey: "gemini-4-carbon" }
  ];

  var V118_REASONING = [
    { id: "low",    title: "कम",     sub: "तेज़ और असरदार" },
    { id: "medium", title: "सामान्य", sub: "ज़रूरत के मुताबिक़" },
    { id: "high",   title: "ज़्यादा", sub: "ज़्यादा गहराई से" }
  ];

  function readLocalLock() {
    try {
      var o = JSON.parse((window.__dsmLS ? window.__dsmLS.getItem(V118_LOCK_LS_KEY) : localStorage.getItem(V118_LOCK_LS_KEY)) || "{}");
      return (o && typeof o === "object") ? o : {};
    } catch (e) { return {}; }
  }

  function saveLocalLock(presetId, rLvl) {
    try {
      var s = JSON.stringify({ preset: presetId || "auto", reasoning: rLvl || "high" });
      if (window.__dsmLS) window.__dsmLS.setItem(V118_LOCK_LS_KEY, s);
      else localStorage.setItem(V118_LOCK_LS_KEY, s);
    } catch (e) {}
  }

  var _initLock = readLocalLock();

  var v113State = {
    open: false,
    view: "chat",
    drawerOpen: false,
    modelMenuOpen: false,
    plusMenuOpen: false,
    reasoningExpanded: true,
    busy: false,
    applying: false,
    probing: false,
    listening: false,
    mode: "new_module",
    selectedPreset: _initLock.preset || "auto",
    reasoningLevel: (_initLock.reasoning === "low" || _initLock.reasoning === "medium") ? _initLock.reasoning : "high",
    selectedTargetFile: "",
    draftText: "",
    attachments: [],
    messages: [],
    status: {
      gemini_key_saved: false,
      gemini_key_mask: "",
      github_token_saved: false,
      github_token_mask: "",
      github_repo: "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-",
      github_branch: "main",
      default_preset: "auto",
      reasoning_level: "high",
      probe_results: {},
      working_models: [],
      best_working_model: "",
      snapshots: [],
      history: []
    },
    filesTree: [],
    viewingFile: null,
    activeDraftMsgId: "",
    previewActive: false,
    lastAppliedSnapId: "",
    lastAppliedPaths: [],
    confirmServerEdit: false,
    testMsg: "",
    probeMsg: "",
    speakingKey: "",
    voiceFilter: "all",
    previewingVoice: "",
    selectedGeminiVoice: (typeof window.v92GetVoiceConfig === "function" ? window.v92GetVoiceConfig().geminiVoice : "Kore"),
    useGeminiVoiceAppWide: (typeof window.v92GetVoiceConfig === "function" ? (window.v92GetVoiceConfig().engine === "gemini") : true),
    autoPrewarmVoice: true,
    voicesCatalog: [
      { id: "Kore", name_hi: "कोर", gender: "female", style_hi: "मज़बूत व आत्मविश्वासी (लोकप्रिय)" },
      { id: "Puck", name_hi: "पक", gender: "male", style_hi: "उत्साही व जीवंत (लोकप्रिय)" },
      { id: "Zephyr", name_hi: "ज़ेफ़िर", gender: "female", style_hi: "चमकीली व ताज़ा आवाज़" },
      { id: "Charon", name_hi: "कैरन", gender: "male", style_hi: "गंभीर व जानकार शैली" },
      { id: "Fenrir", name_hi: "फेनरिर", gender: "male", style_hi: "जोशीली व दमदार आवाज़" },
      { id: "Leda", name_hi: "लेडा", gender: "female", style_hi: "युवा व मधुर आवाज़" },
      { id: "Orus", name_hi: "ओरस", gender: "male", style_hi: "दृढ़ व सधी हुई आवाज़" },
      { id: "Aoede", name_hi: "एओडी", gender: "female", style_hi: "हल्की व सुरीली आवाज़" },
      { id: "Callirrhoe", name_hi: "कैलीरो", gender: "female", style_hi: "सहज व शांत आवाज़" },
      { id: "Autonoe", name_hi: "ऑटोनोई", gender: "female", style_hi: "उज्ज्वल व स्पष्ट आवाज़" },
      { id: "Enceladus", name_hi: "एंसेलेडस", gender: "male", style_hi: "कोमल व शांत स्वर" },
      { id: "Iapetus", name_hi: "आइपेटस", gender: "male", style_hi: "बिल्कुल साफ़ व स्पष्ट उच्चारण" },
      { id: "Umbriel", name_hi: "अम्ब्रियल", gender: "male", style_hi: "आरामदायक व सरल शैली" },
      { id: "Algieba", name_hi: "अल्जीबा", gender: "male", style_hi: "मखमली व चिकनी आवाज़" },
      { id: "Despina", name_hi: "डेस्पिना", gender: "female", style_hi: "संतुलित व मधुर आवाज़" },
      { id: "Erinome", name_hi: "एरिनोम", gender: "female", style_hi: "स्पष्ट व सीधी बोलचाल" },
      { id: "Algenib", name_hi: "अल्जेनिब", gender: "male", style_hi: "गहरी व भारी आवाज़" },
      { id: "Rasalgethi", name_hi: "रासलगेथी", gender: "male", style_hi: "जानकारीपूर्ण व शांत शैली" },
      { id: "Laomedeia", name_hi: "लाओमीडिया", gender: "female", style_hi: "खिलखिलाती व उत्साही" },
      { id: "Achernar", name_hi: "अचेर्नार", gender: "female", style_hi: "सौम्य व कोमल आवाज़" },
      { id: "Alnilam", name_hi: "अल्निलम", gender: "male", style_hi: "दृढ़ व सटीक स्वर" },
      { id: "Schedar", name_hi: "शेडार", gender: "male", style_hi: "संतुलित व सधी शैली" },
      { id: "Gacrux", name_hi: "गैक्रक्स", gender: "female", style_hi: "परिपक्व व गंभीर आवाज़" },
      { id: "Pulcherrima", name_hi: "पल्चेरिमा", gender: "female", style_hi: "ऊर्जावान व आगे बढ़कर बोलने वाली" },
      { id: "Achird", name_hi: "अचिर्ड", gender: "male", style_hi: "मित्रवत व आत्मीय आवाज़" },
      { id: "Zubenelgenubi", name_hi: "ज़ुबेनेल्जेनुबी", gender: "male", style_hi: "बोलचाल जैसी सहज आवाज़" },
      { id: "Vindemiatrix", name_hi: "विंडेमियाट्रिक्स", gender: "female", style_hi: "नम्र व शांत आवाज़" },
      { id: "Sadachbia", name_hi: "सदाकबिया", gender: "male", style_hi: "जीवंत व फुर्तीली आवाज़" },
      { id: "Sadaltager", name_hi: "सदलतागर", gender: "male", style_hi: "ज्ञानी व अनुभवी शैली" },
      { id: "Sulafat", name_hi: "सुलाफत", gender: "female", style_hi: "गर्मजोशी भरी व मधुर आवाज़" }
    ]
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function toast(msg) {
    if (typeof window.showSmartToast === "function") window.showSmartToast(msg);
  }

  function getPresetObj(id) {
    for (var i = 0; i < V118_PRESETS.length; i++) {
      if (V118_PRESETS[i].id === id) return V118_PRESETS[i];
    }
    return V118_PRESETS[0];
  }

  function getReasoningTitle(id) {
    if (id === "low") return "कम";
    if (id === "medium") return "सामान्य";
    return "ज़्यादा";
  }

  var v119ActiveGenCtrl = null;
  var v119WaitTicker = null;
  var v119WaitSec = 0;

  function v119ResolveTimeout(path, customMs) {
    if (typeof customMs === "number" && customMs > 0) return customMs;
    var p = String(path || "");
    if (p.indexOf("/generate") !== -1) return 115000;
    if (p.indexOf("/apply") !== -1 || p.indexOf("/rollback") !== -1) return 50000;
    if (p.indexOf("/probe") !== -1) return 30000;
    if (p.indexOf("/test") !== -1 || p.indexOf("/files") !== -1 || p.indexOf("/file") !== -1) return 22000;
    return 14000;
  }

  function v119GetBridgeBase() {
    var raw = (typeof brokerState !== "undefined" && brokerState && brokerState.url) ? String(brokerState.url) : "";
    if (!raw && typeof window.cleanBridgeBase === "function" && typeof brokerState !== "undefined") {
      try { raw = window.cleanBridgeBase(brokerState.url); } catch (e) {}
    }
    return String(raw || "").trim().replace(/\/+$/, "");
  }

  /* Bullet-proof NEVER-REJECTING vpsCall (independent of 7.5s brokerFetch so Error Doctor NEVER triggers!) */
  function vpsCall(path, method, bodyObj, customTimeoutMs, trackAsGen) {
    try {
      var base = v119GetBridgeBase();
      if (!base) {
        return Promise.resolve({ ok: false, error: "पहले डेल्टा पैनल में मुंबई वीपीएस लिंक जोड़ें" });
      }
      var mth = String(method || "GET").toUpperCase();
      var hdrs = {
        "Content-Type": "application/json",
        "X-Bridge-Token": (typeof brokerState !== "undefined" && brokerState && brokerState.token) ? String(brokerState.token) : "DSM2026"
      };
      var timeoutMs = v119ResolveTimeout(path, customTimeoutMs);
      var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
      var timedOut = false;
      var userCancelled = false;
      if (trackAsGen && ctrl) {
        if (v119ActiveGenCtrl) { try { v119ActiveGenCtrl.abort(); } catch (e) {} }
        v119ActiveGenCtrl = ctrl;
        ctrl.__v119MarkCancel = function() { userCancelled = true; };
      }
      var tid = ctrl ? setTimeout(function() {
        timedOut = true;
        try { ctrl.abort(); } catch (e) {}
      }, timeoutMs) : null;

      var opts = { method: mth, headers: hdrs, cache: "no-store" };
      if (ctrl) opts.signal = ctrl.signal;
      if (bodyObj !== undefined && bodyObj !== null && mth !== "GET") {
        opts.body = JSON.stringify(bodyObj);
      }

      return fetch(base + path, opts).then(function(r) {
        if (tid) clearTimeout(tid);
        if (trackAsGen && v119ActiveGenCtrl === ctrl) v119ActiveGenCtrl = null;
        return r.text().then(function(txt) {
          var j = null;
          try { j = txt ? JSON.parse(txt) : {}; } catch (pe) {
            if (r.status === 502 || r.status === 503 || r.status === 504) {
              return { ok: false, error: "मुंबई वीपीएस अभी ताज़ा हो रहा है (HTTP " + r.status + ") — 10 सेकंड बाद दोबारा दबाएँ" };
            }
            return { ok: false, error: "सर्वर से अमान्य उत्तर मिला (HTTP " + r.status + ")" };
          }
          if (!r.ok) {
            j.ok = false;
            if (!j.error) j.error = "सर्वर त्रुटि (HTTP " + r.status + ")";
          }
          return j;
        });
      }).catch(function(err) {
        if (tid) clearTimeout(tid);
        if (trackAsGen && v119ActiveGenCtrl === ctrl) v119ActiveGenCtrl = null;
        if (userCancelled) {
          return { ok: false, cancelled: true, error: "आपने यह अनुरोध रोक दिया है।" };
        }
        if (timedOut) {
          return { ok: false, timeout: true, error: "सर्वर से उत्तर आने में तय समय (" + Math.round(timeoutMs / 1000) + " सेकंड) से ज़्यादा लग गया — कृपया दोबारा प्रयास करें या हल्का मॉडल चुनें" };
        }
        var em = String((err && err.message) || err || "");
        if (em.toLowerCase().indexOf("abort") !== -1) {
          return { ok: false, error: "नेटवर्क अनुरोध बीच में रुक गया — कृपया दोबारा प्रयास करें" };
        }
        return { ok: false, error: "मुंबई वीपीएस से संपर्क नहीं हो सका — इंटरनेट व डेल्टा सर्वर लिंक जाँचें" };
      });
    } catch (eOuter) {
      return Promise.resolve({ ok: false, error: "तकनीकी त्रुटि: " + String((eOuter && eOuter.message) || eOuter) });
    }
  }

  function v119StartWaitTimer() {
    v119StopWaitTimer();
    v119WaitSec = 1;
    v119WaitTicker = setInterval(function() {
      v119WaitSec++;
      var el = document.getElementById("v119WaitSecSpan");
      if (el) el.textContent = String(v119WaitSec);
    }, 1000);
  }

  function v119StopWaitTimer() {
    if (v119WaitTicker) { clearInterval(v119WaitTicker); v119WaitTicker = null; }
  }

  var v124PollTimer = null;
  var v124PollToken = 0;

  window.v119CancelActiveGen = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v124PollToken++;
    if (v124PollTimer) { clearTimeout(v124PollTimer); v124PollTimer = null; }
    if (v119ActiveGenCtrl) {
      try { if (typeof v119ActiveGenCtrl.__v119MarkCancel === "function") v119ActiveGenCtrl.__v119MarkCancel(); } catch (e) {}
      try { v119ActiveGenCtrl.abort(); } catch (e) {}
      v119ActiveGenCtrl = null;
    }
    v119StopWaitTimer();
    v113State.busy = false;
    for (var i = 0; i < v113State.messages.length; i++) {
      if (v113State.messages[i].loading) {
        v113State.messages[i].loading = false;
        v113State.messages[i].error = "आपने यह अनुरोध रोक दिया है।";
      }
    }
    toast("अनुरोध रोक दिया गया");
    render();
  };

  /* ================= HINDI SPEAKER ENGINE (RIGHT-CORNER SPEAKER BUTTON) ================= */
  function v116CleanTextForSpeech(raw) {
    return String(raw || "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
      .replace(/[✅✕⚠🔒✨⚡🚀⏪🆕✏️📂🔑🧠💬🤖🛡️📄●✓]/g, " ")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[*_`#|<>]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function v116ChunkHindi(txt, maxLen) {
    var out = [];
    var parts = String(txt || "").split(/(?<=[।.!?\n])\s+/);
    var cur = "";
    for (var i = 0; i < parts.length; i++) {
      var seg = String(parts[i] || "").trim();
      if (!seg) continue;
      if ((cur + " " + seg).trim().length <= maxLen) cur = (cur + " " + seg).trim();
      else {
        if (cur) out.push(cur);
        while (seg.length > maxLen) { out.push(seg.slice(0, maxLen)); seg = seg.slice(maxLen).trim(); }
        cur = seg;
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  function v116BuildDraftSpeechText(dr) {
    if (!dr) return "";
    var parts = [];
    if (dr.summary_hi) parts.push(dr.summary_hi);
    if (dr.warnings_hi && dr.warnings_hi.length) parts.push("ध्यान दें: " + dr.warnings_hi.join("। "));
    if (dr.changes && dr.changes.length) {
      parts.push("कुल " + dr.changes.length + " फाइल बदलाव तैयार हैं।");
      for (var i = 0; i < dr.changes.length; i++) {
        var c = dr.changes[i];
        parts.push((i + 1) + ". " + (c.description_hi || c.path || "") + "। " + (c.valid ? "सुरक्षा जाँच पास है।" : "त्रुटि है।"));
      }
    }
    return parts.join(" ");
  }

  function v116SpkBtnHtml(keyId, clickExpr) {
    var active = !!(v113State.speakingKey && v113State.speakingKey === keyId);
    var ico = active
      ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"></rect></svg>'
      : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
    return '<button type="button" class="v118-spk-btn' + (active ? ' speaking' : '') + '" data-spk-key="' + esc(keyId) + '" onclick="' + clickExpr + '" title="' + (active ? 'बोलना रोकें' : 'जवाब सुनें') + '" aria-label="जवाब सुनें">' + ico + '</button>';
  }

  function v116SyncSpkBtns() {
    var btns = document.querySelectorAll(".v118-spk-btn");
    for (var i = 0; i < btns.length; i++) {
      var k = btns[i].getAttribute("data-spk-key") || "";
      var active = !!(v113State.speakingKey && k === v113State.speakingKey);
      btns[i].classList.toggle("speaking", active);
      btns[i].innerHTML = active
        ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"></rect></svg>'
        : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
    }
  }

  window.v116StopAiSpeech = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v116SpkTimer) { clearTimeout(v116SpkTimer); v116SpkTimer = null; }
    v116SpkQueue = [];
    v113State.speakingKey = "";
    try { if (typeof window.v92StopAudio === "function") window.v92StopAudio(); } catch (e) {}
    try { if (typeof window.dsmStopSpeech === "function") window.dsmStopSpeech(); } catch (e) {}
    try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
    v116SyncSpkBtns();
  };

  function v116SpeakLocalNext(keyId) {
    if (v113State.speakingKey !== keyId || !v116SpkQueue.length) {
      window.v116StopAiSpeech();
      return;
    }
    var seg = v116SpkQueue.shift();
    try {
      var utt = new SpeechSynthesisUtterance(seg);
      utt.lang = "hi-IN";
      var _p = (typeof window.v92GetLocalSpeechParams === "function") ? window.v92GetLocalSpeechParams() : { rate: 0.98, pitch: 1.0 };
      utt.rate = _p.rate || 0.98;
      utt.pitch = _p.pitch || 1.0;
      var voices = (window.speechSynthesis && window.speechSynthesis.getVoices) ? (window.speechSynthesis.getVoices() || []) : [];
      var hv = voices.find(function(v) { return (v.lang || "").toLowerCase() === "hi-in"; })
        || voices.find(function(v) { return (v.lang || "").toLowerCase().indexOf("hi") === 0; })
        || voices.find(function(v) { return (v.lang || "").toLowerCase().indexOf("in") !== -1; });
      if (hv) utt.voice = hv;
      utt.onend = function() { if (v113State.speakingKey === keyId && v116SpkQueue.length) v116SpeakLocalNext(keyId); else window.v116StopAiSpeech(); };
      utt.onerror = function() { if (v113State.speakingKey === keyId && v116SpkQueue.length) v116SpeakLocalNext(keyId); else window.v116StopAiSpeech(); };
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      window.speechSynthesis.speak(utt);
    } catch (e) { window.v116StopAiSpeech(); }
  }

  function v116SpeakTextNow(keyId, rawText) {
    if (v113State.speakingKey === keyId) { window.v116StopAiSpeech(); return; }
    window.v116StopAiSpeech();
    var clean = v116CleanTextForSpeech(rawText);
    if (!clean) { toast("सुनने के लिए कोई पाठ नहीं मिला"); return; }
    if (clean.length > 3600) clean = clean.slice(0, 3600);
    v113State.speakingKey = keyId;
    v116SyncSpkBtns();

    var runLocal = function(remTxt) {
      if (v113State.speakingKey !== keyId) return;
      if (!("speechSynthesis" in window)) { toast("इस ब्राउज़र में आवाज़ सुविधा उपलब्ध नहीं है"); window.v116StopAiSpeech(); return; }
      v116SpkQueue = v116ChunkHindi(remTxt || clean, 220);
      v116SpkTimer = setTimeout(function() { v116SpkTimer = null; v116SpeakLocalNext(keyId); }, 70);
    };

    if (typeof window.v92SpeakWithStudio === "function") {
      try {
        window.v92SpeakWithStudio(clean, null, function() {
          if (v113State.speakingKey === keyId) window.v116StopAiSpeech();
        }, function(errReason) {
          if (v113State.speakingKey === keyId) window.v116StopAiSpeech();
          toast("⚠ " + (errReason || "जेमिनी आवाज़ अभी व्यस्त है — कृपया दोबारा दबाएँ"));
        });
        return;
      } catch (e) {}
    }
    window.v116StopAiSpeech();
    toast("⚠ पहले वॉइस स्टूडियो लोड होने दें");
  }

  /* ================= 0-SECOND HOT-INJECT & 0.01-SECOND INSTANT UNDO ENGINE ================= */
  function readLocalHotMods() {
    try {
      var raw = JSON.parse((window.__dsmLS ? window.__dsmLS.getItem(V114_HOT_LS_KEY) : localStorage.getItem(V114_HOT_LS_KEY)) || "{}");
      return (raw && typeof raw === "object") ? raw : {};
    } catch (e) { return {}; }
  }

  function writeLocalHotMods(mapObj) {
    try {
      var s = JSON.stringify(mapObj || {});
      if (window.__dsmLS) window.__dsmLS.setItem(V114_HOT_LS_KEY, s);
      else localStorage.setItem(V114_HOT_LS_KEY, s);
    } catch (e) {}
  }

  function hotCleanupOne(path, snapKey) {
    try {
      if (path && window.__dsmAiCleanups && typeof window.__dsmAiCleanups[path] === "function") {
        window.__dsmAiCleanups[path]();
        delete window.__dsmAiCleanups[path];
      }
    } catch (e) {}
    if (path && window.__dsmModLoaded) window.__dsmModLoaded[path] = false;
    var keyUse = snapKey || (path ? v114ActiveHotKeys[path] : "");
    if (keyUse && v114TimersByKey[keyUse]) {
      var tObj = v114TimersByKey[keyUse];
      (tObj.ivs || []).forEach(function(id) { try { clearInterval(id); } catch (e) {} });
      (tObj.tos || []).forEach(function(id) { try { clearTimeout(id); } catch (e) {} });
      delete v114TimersByKey[keyUse];
    }
    if (keyUse) {
      var nodes = document.querySelectorAll('[data-v114-snap="' + keyUse.replace(/"/g, "") + '"]');
      for (var i = 0; i < nodes.length; i++) { try { if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]); } catch (e) {} }
    }
    if (path) {
      var pNodes = document.querySelectorAll('[data-v114-hot="' + path.replace(/"/g, "") + '"]');
      for (var j = 0; j < pNodes.length; j++) { try { if (pNodes[j].parentNode) pNodes[j].parentNode.removeChild(pNodes[j]); } catch (e) {} }
      delete v114ActiveHotKeys[path];
    }
  }

  function hotInjectFile(item, snapKey) {
    if (!item || !item.path || !item.content) return { ok: false, error: "खाली फाइल" };
    var path = String(item.path);
    var kind = item.kind || (path.slice(-4) === ".css" ? "css" : "js");
    var keyUse = snapKey || ("HOT_" + path);
    hotCleanupOne(path, v114ActiveHotKeys[path] || keyUse);

    if (kind === "css") {
      var st = document.createElement("style");
      st.setAttribute("data-v114-hot", path);
      st.setAttribute("data-v114-snap", keyUse);
      st.textContent = String(item.content);
      document.head.appendChild(st);
      v114ActiveHotKeys[path] = keyUse;
      return { ok: true, path: path, kind: "css" };
    }

    var beforeBody = [], beforeHead = [];
    for (var bi = 0; bi < document.body.children.length; bi++) beforeBody.push(document.body.children[bi]);
    for (var hi = 0; hi < document.head.children.length; hi++) beforeHead.push(document.head.children[hi]);

    var cap = { ivs: [], tos: [] };
    v114TimersByKey[keyUse] = cap;
    var origSetIv = window.setInterval, origSetTo = window.setTimeout;
    window.setInterval = function() { var id = origSetIv.apply(window, arguments); cap.ivs.push(id); return id; };
    window.setTimeout = function() { var id = origSetTo.apply(window, arguments); cap.tos.push(id); return id; };

    var runErr = null;
    try {
      var fn = new Function(String(item.content));
      fn();
      window.__dsmModLoaded[path] = true;
    } catch (e) { runErr = e; }
    finally { window.setInterval = origSetIv; window.setTimeout = origSetTo; }

    for (var bi2 = 0; bi2 < document.body.children.length; bi2++) {
      var bEl = document.body.children[bi2];
      if (beforeBody.indexOf(bEl) === -1 && bEl.id !== "v113AiBuilderPanel" && bEl.id !== "v114UndoPill" && bEl.id !== "v117SelOverlay") {
        bEl.setAttribute("data-v114-snap", keyUse);
        bEl.setAttribute("data-v114-hot", path);
      }
    }
    for (var hi2 = 0; hi2 < document.head.children.length; hi2++) {
      var hEl = document.head.children[hi2];
      if (beforeHead.indexOf(hEl) === -1 && hEl.id !== "v113AiBuilderCss" && hEl.id !== "v117ProSelectCss") {
        hEl.setAttribute("data-v114-snap", keyUse);
        hEl.setAttribute("data-v114-hot", path);
      }
    }
    v114ActiveHotKeys[path] = keyUse;
    if (runErr) {
      hotCleanupOne(path, keyUse);
      return { ok: false, path: path, error: "रनटाइम त्रुटि (स्वतः हटाया गया): " + String(runErr.message || runErr) };
    }
    return { ok: true, path: path, kind: "js" };
  }

  function hotInjectBatch(hotFiles, snapKey, persistLocal) {
    var okCnt = 0, errs = [], paths = [];
    var locMap = persistLocal ? readLocalHotMods() : null;
    for (var i = 0; i < (hotFiles || []).length; i++) {
      var hf = hotFiles[i];
      var res = hotInjectFile(hf, snapKey);
      if (res.ok) {
        okCnt++;
        paths.push(hf.path);
        if (locMap) locMap[hf.path] = { path: hf.path, kind: hf.kind || "js", snap_id: snapKey, ts: Date.now(), content: hf.content };
      } else errs.push(hf.path + ": " + res.error);
    }
    if (locMap && okCnt > 0) writeLocalHotMods(locMap);
    return { ok: errs.length === 0, count: okCnt, paths: paths, errors: errs };
  }

  function showFloatingUndoPill(labelTxt, isPreview, snapId, msgId) {
    var pill = document.getElementById("v114UndoPill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "v114UndoPill";
      document.body.appendChild(pill);
    }
    pill.innerHTML =
      '<span class="v114-up-txt">' + esc(labelTxt) + '</span>' +
      (isPreview ? '<button type="button" class="v114-up-btn grn" onclick="v113ApplyDraft(\'' + esc(msgId || '') + '\',event)">✓ पक्का सेव</button>' : '') +
      '<button type="button" class="v114-up-btn red" onclick="v114InstantUndoNow(\'' + esc(snapId || '') + '\',' + (isPreview ? 'true' : 'false') + ',event)">⏪ 1-क्लिक हटाएँ</button>' +
      '<button type="button" class="v114-up-x" onclick="v114HideUndoPill(event)" title="छिपाएँ">✕</button>';
    pill.classList.add("open");
  }

  window.v114HideUndoPill = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var pill = document.getElementById("v114UndoPill");
    if (pill) pill.classList.remove("open");
  };

  function bootLoadLiveOverrides() {
    var loc = readLocalHotMods();
    Object.keys(loc).forEach(function(p) {
      if (!window.__dsmModLoaded[p] && loc[p] && loc[p].content) hotInjectFile(loc[p], loc[p].snap_id || ("BOOT_" + p));
    });
    setTimeout(function() {
      vpsCall("/api/ai-builder/live-bundle", "GET").then(function(j) {
        if (!j || !j.ok || !Array.isArray(j.mods)) return;
        var nextLoc = {};
        for (var i = 0; i < j.mods.length; i++) {
          var m = j.mods[i];
          if (!m || !m.path || !m.content) continue;
          nextLoc[m.path] = m;
          var prev = loc[m.path];
          if (!prev || prev.content !== m.content || !window.__dsmModLoaded[m.path]) hotInjectFile(m, m.snap_id || ("VPS_" + m.path));
        }
        Object.keys(loc).forEach(function(oldP) { if (!nextLoc[oldP]) hotCleanupOne(oldP, loc[oldP].snap_id); });
        writeLocalHotMods(nextLoc);
      }).catch(function() {});
    }, 1200);
  }

  /* ================= EXACT GEMINI MOBILE APP CSS ================= */
  function injectCss() {
    if (document.getElementById("v113AiBuilderCss")) return;
    var st = document.createElement("style");
    st.id = "v113AiBuilderCss";
    st.textContent = [
      "#v113AiBuilderPanel{position:fixed;left:48px;right:0;top:0;bottom:0;max-width:560px;background:#000000;border-left:1px solid #1C1F26;z-index:1120;display:none;flex-direction:column;overflow:hidden;box-shadow:0 16px 48px rgba(0,0,0,0.96);font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#E3E3E3;padding-top:var(--sat,0px);padding-bottom:var(--sab,0px);}",
      "#v113AiBuilderPanel.open{display:flex;}",
      "@media(max-width:560px){#v113AiBuilderPanel{left:44px;right:0;max-width:none;}}",
      ".v118-top{height:50px;display:flex;align-items:center;justify-content:space-between;padding:0 10px;background:#000000;border-bottom:1px solid #16181D;flex-shrink:0;position:relative;z-index:30;}",
      ".v118-top-l{display:flex;align-items:center;gap:6px;min-width:0;}",
      ".v118-top-r{display:flex;align-items:center;gap:4px;flex-shrink:0;}",
      ".v118-ico-btn{width:36px;height:36px;border-radius:99px;border:none;background:transparent;color:#E3E3E3;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;}",
      ".v118-ico-btn:active{background:#1B1E24;}",
      ".v118-ico-btn.undo{color:#FF7A90;}",
      ".v118-pill-sel{height:34px;border-radius:10px;border:none;background:transparent;color:#F1F5F9;font-size:14.5px;font-weight:700;padding:0 8px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;white-space:nowrap;}",
      ".v118-pill-sel:active{background:#181B20;}",
      ".v118-pill-sub{color:#A8C7FA;font-weight:600;font-size:13px;}",
      ".v118-pop-bg{position:absolute;inset:0;z-index:55;background:rgba(0,0,0,0.48);display:none;}",
      ".v118-pop-bg.open{display:block;}",
      ".v118-pop{position:absolute;top:52px;left:14px;width:min(312px,calc(100% - 28px));background:#1B1C20;border:1px solid #2D3038;border-radius:20px;box-shadow:0 18px 50px rgba(0,0,0,0.92);padding:8px 0;z-index:60;color:#E3E3E3;max-height:76dvh;overflow-y:auto;}",
      ".v118-pop-item{width:100%;border:none;background:transparent;color:#E3E3E3;padding:10px 14px;display:flex;align-items:flex-start;gap:11px;text-align:left;cursor:pointer;box-sizing:border-box;}",
      ".v118-pop-item:active{background:#282A30;}",
      ".v118-pop-chk{width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;color:#A8C7FA;font-size:14px;font-weight:900;}",
      ".v118-pop-txt{flex:1;min-width:0;}",
      ".v118-pop-t{font-size:13.5px;font-weight:600;color:#F1F5F9;display:flex;align-items:center;gap:6px;flex-wrap:wrap;}",
      ".v118-pop-s{font-size:11px;color:#9CA3AF;margin-top:2px;line-height:1.35;}",
      ".v118-b-new{font-size:9px;font-weight:800;padding:1.5px 6px;border-radius:99px;background:#1E3A5F;color:#93C5FD;}",
      ".v118-b-free{font-size:9px;font-weight:800;padding:1.5px 6px;border-radius:99px;background:rgba(0,255,170,0.16);color:#00FFAA;}",
      ".v118-b-zero{font-size:9px;font-weight:800;padding:1.5px 6px;border-radius:99px;background:rgba(255,77,106,0.18);color:#FF8599;}",
      ".v118-pop-div{height:1px;background:#2C2F36;margin:6px 12px;}",
      ".v118-pop-sec{width:100%;border:none;background:transparent;color:#E3E3E3;padding:8px 16px;display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:700;cursor:pointer;}",
      ".v118-pop-foot{padding:6px 12px 4px;border-top:1px solid #2C2F36;margin-top:4px;}",
      ".v118-probe-btn{width:100%;height:34px;border-radius:10px;border:1px solid #353944;background:#24272F;color:#A8C7FA;font-size:11.5px;font-weight:800;cursor:pointer;}",
      ".v118-drw-bg{position:absolute;inset:0;z-index:65;background:rgba(0,0,0,0.62);display:none;}",
      ".v118-drw-bg.open{display:block;}",
      ".v118-drw{position:absolute;top:0;bottom:0;left:0;width:min(270px,82%);background:#111318;border-right:1px solid #242730;padding:12px 10px;display:flex;flex-direction:column;gap:6px;z-index:70;box-sizing:border-box;}",
      ".v118-drw-hd{display:flex;align-items:center;justify-content:space-between;padding:4px 6px 10px;border-bottom:1px solid #22252D;margin-bottom:4px;}",
      ".v118-drw-btn{width:100%;height:42px;border-radius:12px;border:none;background:transparent;color:#E3E3E3;font-size:13px;font-weight:700;padding:0 12px;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:left;}",
      ".v118-drw-btn.active,.v118-drw-btn:active{background:#20242E;color:#A8C7FA;}",
      ".v118-chat{flex:1;overflow-y:auto;padding:12px 14px 16px;display:flex;flex-direction:column;gap:16px;-webkit-overflow-scrolling:touch;background:#000000;}",
      ".v118-welcome{margin:auto 0;text-align:center;padding:16px 8px;}",
      ".v118-w-hi{font-size:20px;font-weight:800;background:linear-gradient(90deg,#A8C7FA,#FFE047,#00FFAA);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:6px;}",
      ".v118-w-sub{font-size:12px;color:#9CA3AF;line-height:1.5;margin-bottom:16px;}",
      ".v118-chips{display:flex;flex-direction:column;gap:7px;max-width:360px;margin:0 auto;}",
      ".v118-chip{border:1px solid #262A34;background:#12141A;color:#E3E3E3;border-radius:14px;padding:10px 12px;font-size:12px;font-weight:600;text-align:left;cursor:pointer;line-height:1.4;}",
      ".v118-chip:active{background:#1D202A;border-color:#A8C7FA;}",
      ".v118-msg-u{align-self:flex-end;max-width:86%;background:#1E2025;border-radius:18px 18px 4px 18px;padding:10px 13px;font-size:13.5px;line-height:1.45;color:#F8FAFC;word-break:break-word;}",
      ".v118-u-imgs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;}",
      ".v118-u-img{width:64px;height:64px;border-radius:10px;object-fit:cover;border:1px solid #353944;}",
      ".v118-msg-ai{align-self:stretch;display:flex;flex-direction:column;gap:7px;}",
      ".v118-ai-meta{display:flex;align-items:center;gap:6px;font-size:10.5px;color:#9CA3AF;}",
      ".v118-spark{color:#A8C7FA;font-size:14px;}",
      ".v118-ai-txt{font-size:13.8px;line-height:1.6;color:#E8EAED;white-space:pre-wrap;word-break:break-word;}",
      ".v118-ai-err{background:rgba(255,51,85,0.12);border:1px solid rgba(255,77,106,0.45);border-radius:12px;padding:10px 12px;font-size:12.5px;line-height:1.5;color:#FFB4C0;}",
      ".v118-ch-card{background:#0E1117;border:1px solid #242936;border-radius:12px;padding:9px 10px;}",
      ".v118-ch-card.ok{border-color:rgba(0,255,170,0.45);}",
      ".v118-ch-card.bad{border-color:rgba(255,77,106,0.55);}",
      ".v118-code{background:#06080D;border:1px solid #1E2430;border-radius:9px;padding:8px;font-family:ui-monospace,monospace;font-size:10px;color:#A7F3D0;white-space:pre-wrap;word-break:break-word;max-height:180px;overflow:auto;margin-top:6px;}",
      ".v118-act-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:4px;}",
      ".v118-btn{height:36px;border-radius:11px;border:1px solid #2C313D;background:#161922;color:#F8FAFC;font-size:11.5px;font-weight:800;cursor:pointer;padding:0 10px;}",
      ".v118-btn.cyan{background:#A8C7FA;color:#061224;border-color:#A8C7FA;}",
      ".v118-btn.green{background:#00FFAA;color:#000000;border-color:#00FFAA;}",
      ".v118-btn.gold{background:#FFE047;color:#000000;border-color:#FFE047;}",
      ".v118-btn.red{background:#FF3355;color:#FFFFFF;border-color:#FF3355;}",
      ".v118-btn:disabled{opacity:0.5;cursor:not-allowed;}",
      ".v118-reply-bar{display:flex;align-items:center;justify-content:space-between;padding-top:4px;gap:4px;}",
      ".v118-rb-l{display:flex;align-items:center;gap:2px;}",
      ".v118-rb-ico{width:34px;height:34px;border-radius:99px;border:none;background:transparent;color:#9AA0A6;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;}",
      ".v118-rb-ico:active,.v118-rb-ico.on{background:#1D2028;color:#A8C7FA;}",
      ".v118-spk-btn{width:36px;height:36px;border-radius:99px;border:none;background:transparent;color:#C4C7C5;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;}",
      ".v118-spk-btn:active{background:#1D2028;}",
      ".v118-spk-btn.speaking{background:#00FFAA;color:#000000;}",
      ".v118-disc{font-size:10px;color:#747775;margin-top:2px;}",
      ".v118-comp-wrap{padding:6px 10px 10px;background:#000000;flex-shrink:0;position:relative;z-index:25;}",
      ".v118-att-row{display:flex;align-items:center;gap:7px;padding:0 4px 7px;overflow-x:auto;}",
      ".v118-att-chip{position:relative;width:54px;height:54px;border-radius:12px;overflow:hidden;border:1px solid #353944;flex-shrink:0;background:#16181D;}",
      ".v118-att-chip img{width:100%;height:100%;object-fit:cover;}",
      ".v118-att-x{position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:99px;border:none;background:rgba(0,0,0,0.82);color:#FFF;font-size:10px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;}",
      ".v118-mode-tag{display:inline-flex;align-items:center;gap:5px;background:#1A1E29;border:1px solid #2F3646;color:#A8C7FA;border-radius:99px;padding:4px 10px;font-size:10.5px;font-weight:700;margin:0 0 6px 4px;}",
      ".v118-comp-pill{background:#16181D;border:1px solid #2A2D36;border-radius:28px;padding:6px 7px 6px 8px;display:flex;align-items:flex-end;gap:4px;}",
      ".v118-plus-btn{width:38px;height:38px;border-radius:99px;border:none;background:transparent;color:#E3E3E3;font-size:22px;font-weight:400;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;}",
      ".v118-plus-btn:active{background:#262933;}",
      ".v118-inp{flex:1;min-width:0;max-height:110px;min-height:24px;border:none;background:transparent;color:#F8FAFC;font-size:14.5px;line-height:1.4;padding:8px 4px;outline:none;resize:none;font-family:inherit;}",
      ".v118-inp::placeholder{color:#8E918F;}",
      ".v118-mic-btn{width:38px;height:38px;border-radius:99px;border:none;background:transparent;color:#C4C7C5;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;}",
      ".v118-mic-btn.rec{background:rgba(255,51,85,0.22);color:#FF4D6A;animation:v118Pulse 1s infinite;}",
      "@keyframes v118Pulse{0%,100%{transform:scale(1);}50%{transform:scale(1.08);}}",
      ".v118-send-btn{width:38px;height:38px;border-radius:99px;border:none;background:#262A34;color:#E3E3E3;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:background 0.14s ease,transform 0.1s ease;}",
      ".v118-send-btn.ready{background:#A8C7FA;color:#061224;}",
      ".v118-send-btn:active{transform:scale(0.92);}",
      ".v118-plus-pop{position:absolute;left:12px;bottom:64px;width:248px;background:#1B1C20;border:1px solid #2E323C;border-radius:16px;box-shadow:0 14px 36px rgba(0,0,0,0.92);padding:6px;display:none;flex-direction:column;gap:3px;z-index:45;}",
      ".v118-plus-pop.open{display:flex;}",
      ".v118-plus-item{width:100%;border:none;background:transparent;color:#E3E3E3;border-radius:10px;padding:10px 10px;font-size:12.5px;font-weight:600;display:flex;align-items:center;gap:9px;cursor:pointer;text-align:left;}",
      ".v118-plus-item:active,.v118-plus-item.on{background:#272B35;color:#A8C7FA;}",
      ".v118-sub{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px;background:#000000;}",
      ".v118-card{background:#111318;border:1px solid #232732;border-radius:14px;padding:11px;}",
      ".v118-card.ok{border-color:rgba(0,255,170,0.48);}",
      ".v118-card.gold{border-color:rgba(255,224,71,0.52);}",
      ".v118-lbl{font-size:11px;font-weight:700;color:#9CA3AF;margin-bottom:5px;display:flex;justify-content:space-between;align-items:center;gap:6px;}",
      ".v118-finp{width:100%;box-sizing:border-box;background:#07090D;border:1px solid #2C313E;border-radius:10px;color:#FFF;font-size:12.5px;padding:9px 10px;outline:none;margin-bottom:8px;}",
      ".v118-finp:focus{border-color:#A8C7FA;}",
      ".v118-pill-ok{color:#00FFAA;font-weight:800;font-size:10.5px;}",
      ".v118-pill-no{color:#FF7A90;font-weight:800;font-size:10.5px;}",
      "#v114UndoPill{position:fixed;right:10px;bottom:calc(12px + var(--sab,0px));z-index:1250;display:none;align-items:center;gap:6px;background:rgba(4,9,18,0.96);border:1.5px solid #FFE047;border-radius:99px;padding:5px 8px 5px 11px;box-shadow:0 8px 28px rgba(0,0,0,0.88);font-family:system-ui,sans-serif;}",
      "#v114UndoPill.open{display:flex;}",
      ".v114-up-txt{font-size:10px;font-weight:900;color:#FFE047;white-space:nowrap;}",
      ".v114-up-btn{height:26px;border-radius:99px;border:none;font-size:9.5px;font-weight:900;padding:0 10px;cursor:pointer;white-space:nowrap;}",
      ".v114-up-btn.grn{background:#00FFAA;color:#000;}",
      ".v114-up-btn.red{background:#FF3355;color:#FFF;}",
      ".v114-up-x{width:22px;height:22px;border-radius:99px;border:1px solid #334155;background:#0B1220;color:#94A3B8;font-size:10px;font-weight:900;cursor:pointer;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function ensureDom() {
    injectCss();
    var el = document.getElementById("v113AiBuilderPanel");
    if (!el) {
      el = document.createElement("section");
      el.id = "v113AiBuilderPanel";
      el.setAttribute("aria-label", "एआई बिल्डर स्टूडियो");
      document.body.appendChild(el);
    }
    return el;
  }

  function refreshStatus() {
    return vpsCall("/api/ai-builder/status", "GET").then(function(j) {
      if (j && j.ok) {
        v113State.status = j;
        var locL = readLocalLock();
        if (locL.preset) v113State.selectedPreset = locL.preset;
        else if (j.default_preset) v113State.selectedPreset = j.default_preset;
        if (locL.reasoning) v113State.reasoningLevel = locL.reasoning;
        else if (j.reasoning_level) v113State.reasoningLevel = j.reasoning_level;
        if (Array.isArray(j.voices) && j.voices.length) v113State.voicesCatalog = j.voices;
        if (j.gemini_voice) v113State.selectedGeminiVoice = j.gemini_voice;
        if (typeof window.v92GetVoiceConfig === "function") {
          var _vc = window.v92GetVoiceConfig();
          v113State.useGeminiVoiceAppWide = (_vc.engine === "gemini");
          if (_vc.geminiVoice) v113State.selectedGeminiVoice = _vc.geminiVoice;
        }
        if ((!j.gemini_key_saved || !j.github_token_saved) && v113State.view === "chat" && !v113State.messages.length) {
          v113State.view = "vault";
        }
        var curFocus = document.activeElement;
        if (!curFocus || (curFocus.id !== "v118ChatInp" && curFocus.id !== "v113GemInp" && curFocus.id !== "v113GhInp")) {
          render();
        }
      } else if (j && j.error) {
        v113State.testMsg = "⚠ " + j.error;
        render();
      }
      return j;
    });
  }

  function loadFilesTree(force) {
    return vpsCall("/api/ai-builder/files" + (force ? "?force=1" : ""), "GET").then(function(j) {
      if (j && j.ok && Array.isArray(j.files)) {
        v113State.filesTree = j.files;
        if (!v113State.selectedTargetFile && j.files.length) v113State.selectedTargetFile = j.files[0].path;
      }
      render();
    });
  }

  function findMsg(id) {
    for (var i = 0; i < v113State.messages.length; i++) {
      if (v113State.messages[i].id === id) return v113State.messages[i];
    }
    return null;
  }

  function buildMsgSpeechText(m) {
    if (!m) return "";
    if (m.error) return m.error;
    if (m.draft) return v116BuildDraftSpeechText(m.draft) || m.text || "";
    return m.text || "";
  }

  function updateComposerButtonOnly() {
    var inp = document.getElementById("v118ChatInp");
    var btn = document.getElementById("v118SendBtn");
    if (!inp || !btn) return;
    v113State.draftText = inp.value || "";
    inp.style.height = "auto";
    inp.style.height = Math.min(110, Math.max(36, inp.scrollHeight)) + "px";
    var ready = !!(v113State.draftText.trim() || v113State.attachments.length);
    btn.classList.toggle("ready", ready && !v113State.busy);
    if (v113State.busy) {
      btn.innerHTML = '<span style="font-size:13px;">⏳</span>';
      btn.title = "उत्तर बन रहा है";
    } else if (ready) {
      btn.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>';
      btn.title = "भेजें";
    } else {
      btn.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="4" y1="10" x2="4" y2="14"></line><line x1="8" y1="7" x2="8" y2="17"></line><line x1="12" y1="4" x2="12" y2="20"></line><line x1="16" y1="8" x2="16" y2="16"></line><line x1="20" y1="10" x2="20" y2="14"></line></svg>';
      btn.title = "बोलकर आदेश दें";
    }
  }

  function renderTopPopover() {
    var pr = (v113State.status && v113State.status.probe_results) ? v113State.status.probe_results : {};
    var itemsHtml = V118_PRESETS.map(function(p) {
      var sel = (v113State.selectedPreset === p.id);
      var leftIco = sel
        ? '✓'
        : (p.lock ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>' : '');
      var badgeHtml = p.badge ? '<span class="v118-b-' + p.badgeCls + '">' + esc(p.badge) + '</span>' : '';
      if (p.probeKey && pr[p.probeKey]) {
        badgeHtml = pr[p.probeKey].ok
          ? '<span class="v118-b-free">● चालू</span>'
          : '<span class="v118-b-zero">सीमा 0</span>';
      }
      return '<button type="button" class="v118-pop-item" onclick="v118PickPreset(\'' + p.id + '\',event)">' +
        '<span class="v118-pop-chk">' + leftIco + '</span>' +
        '<span class="v118-pop-txt"><span class="v118-pop-t">' + esc(p.title) + ' ' + badgeHtml + '</span><span class="v118-pop-s">' + esc(p.sub) + '</span></span>' +
      '</button>';
    }).join("");

    var rItems = v113State.reasoningExpanded
      ? V118_REASONING.map(function(r) {
          var sel = (v113State.reasoningLevel === r.id);
          return '<button type="button" class="v118-pop-item" onclick="v115SetReasoning(\'' + r.id + '\',event)">' +
            '<span class="v118-pop-chk">' + (sel ? '✓' : '') + '</span>' +
            '<span class="v118-pop-txt"><span class="v118-pop-t">' + esc(r.title) + '</span><span class="v118-pop-s">' + esc(r.sub) + '</span></span>' +
          '</button>';
        }).join("")
      : "";

    return '<div class="v118-pop-bg' + (v113State.modelMenuOpen ? ' open' : '') + '" onclick="v118CloseMenus(event)">' +
      '<div class="v118-pop" onclick="event.stopPropagation()">' +
        itemsHtml +
        '<div class="v118-pop-div"></div>' +
        '<button type="button" class="v118-pop-sec" onclick="v118ToggleReasonSec(event)"><span>रीज़निंग का लेवल</span><span>' + (v113State.reasoningExpanded ? '⌃' : '⌄') + '</span></button>' +
        rItems +
        '<div class="v118-pop-foot">' +
          '<button type="button" class="v118-probe-btn" ' + (v113State.probing ? 'disabled' : '') + ' onclick="v118RunLiveProbe(event)">' + (v113State.probing ? '⏳ चालू मॉडल जाँचे जा रहे...' : '🧪 अपनी कुंजी के चालू मॉडल जाँचें') + '</button>' +
          (v113State.probeMsg ? '<div style="font-size:10px;color:#00FFAA;margin-top:6px;line-height:1.4;padding:0 2px;">' + esc(v113State.probeMsg) + '</div>' : '') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderDrawer() {
    var st = v113State.status || {};
    var bothOk = !!(st.gemini_key_saved && st.github_token_saved);
    return '<div class="v118-drw-bg' + (v113State.drawerOpen ? ' open' : '') + '" onclick="v118CloseMenus(event)">' +
      '<div class="v118-drw" onclick="event.stopPropagation()">' +
        '<div class="v118-drw-hd"><strong style="color:#FFE047;font-size:13.5px;">🤖 एआई बिल्डर · 127</strong><button type="button" class="v118-ico-btn" onclick="v118CloseMenus(event)">✕</button></div>' +
        '<button type="button" class="v118-drw-btn' + (v113State.view === 'chat' ? ' active' : '') + '" onclick="v118SetView(\'chat\',event)">💬 एआई चैट</button>' +
        '<button type="button" class="v118-drw-btn" onclick="v118NewChat(event)">✏️ नई चैट शुरू करें</button>' +
        '<button type="button" class="v118-drw-btn' + (v113State.view === 'files' ? ' active' : '') + '" onclick="v118SetView(\'files\',event)">📂 गिटहब फाइलें</button>' +
        '<button type="button" class="v118-drw-btn' + (v113State.view === 'backups' ? ' active' : '') + '" onclick="v118SetView(\'backups\',event)">⏪ बैकअप व 1-क्लिक वापसी</button>' +
        '<button type="button" class="v118-drw-btn' + (v113State.view === 'voices' ? ' active' : '') + '" onclick="v118SetView(\'voices\',event)">🔊 जेमिनी आवाज़ें (30)</button>' +
        '<button type="button" class="v118-drw-btn' + (v113State.view === 'vault' ? ' active' : '') + '" onclick="v118SetView(\'vault\',event)">🔑 कुंजी वॉल्ट ' + (bothOk ? '<span style="margin-left:auto;color:#00FFAA;font-size:10px;">●</span>' : '<span style="margin-left:auto;color:#FF7A90;font-size:10px;">●</span>') + '</button>' +
        '<div style="margin-top:auto;font-size:10.5px;color:#747775;padding:8px 6px;border-top:1px solid #22252D;">0 सेकंड अंदर-ही-अंदर लाइव बदलाव · 4-स्तरीय सुरक्षा जाँच · 1-क्लिक वापसी</div>' +
      '</div>' +
    '</div>';
  }

  function renderChatBody() {
    var st = v113State.status || {};
    var bothOk = !!(st.gemini_key_saved && st.github_token_saved);

    if (!v113State.messages.length) {
      return '<div id="v118ChatScroll" class="v118-chat">' +
        (!bothOk ? '<div class="v118-ai-err">🔑 पहले बाईं तरफ़ ऊपर ☰ मेन्यू से <strong>कुंजी वॉल्ट</strong> खोलकर अपनी जेमिनी कुंजी और गिटहब टोकन सेव करें।</div>' : '') +
        '<div class="v118-welcome">' +
          '<div class="v118-w-hi">नमस्ते धर्मेंद्र जी</div>' +
          '<div class="v118-w-sub">नीचे हिंदी में लिखें, माइक से बोलें या + दबाकर स्क्रीनशॉट जोड़ें — बदलाव 0 सेकंड में यहीं दिखेगा और 1 क्लिक में हट जाएगा।</div>' +
          '<div class="v118-chips">' +
            '<button type="button" class="v118-chip" onclick="v118UseStarter(\'एक नई अलग फाइल बनाओ जो मुख्य चार्ट की हरी बॉर्डर लाइन हटा दे और बैक जेस्चर या नोटिफिकेशन खींचने पर लेआउट को एक जगह स्थायी लॉक रखे\',event)">✨ चार्ट की हरी बॉर्डर हटाओ और लेआउट लॉक करो</button>' +
            '<button type="button" class="v118-chip" onclick="v118UseStarter(\'स्क्रीन के ऊपर दाएँ कोने में छोटा भारतीय समय दिखाने वाला बॉक्स नई अलग फाइल में बनाओ\',event)">⚡ 0 सेकंड परीक्षण: छोटा भारतीय समय बॉक्स बनाओ</button>' +
            '<button type="button" class="v118-chip" onclick="v118RunLiveProbe(event)">🧪 जाँचें कि मेरी मुफ़्त कुंजी पर कौन-सा मॉडल चालू है</button>' +
          '</div>' +
          (v113State.probeMsg ? '<div style="margin-top:12px;font-size:11.5px;color:#00FFAA;background:#0F141E;border:1px solid #253042;border-radius:12px;padding:9px 11px;line-height:1.45;">' + esc(v113State.probeMsg) + '</div>' : '') +
        '</div>' +
      '</div>';
    }

    var msgsHtml = v113State.messages.map(function(m) {
      if (m.role === "user") {
        var ims = (m.images && m.images.length)
          ? '<div class="v118-u-imgs">' + m.images.map(function(im) { return '<img class="v118-u-img" src="' + esc(im.previewUrl || '') + '" alt="स्क्रीनशॉट" />'; }).join("") + '</div>'
          : "";
        return '<div class="v118-msg-u">' + ims + esc(m.text || '') + '</div>';
      }

      var dr = m.draft;
      var bodyPart = "";
      if (m.loading) {
        bodyPart =
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#0D121D;border:1px solid #243047;border-radius:12px;padding:9px 11px;">' +
            '<div style="font-size:12.5px;color:#A8C7FA;line-height:1.4;">⏳ <span id="v124StageSpan">' + esc(m.stageHi || 'जेमिनी गहराई से सोच रहा है व जाँच रहा है...') + '</span> (<span id="v119WaitSecSpan">' + Math.max(1, v119WaitSec) + '</span> सेकंड)</div>' +
            '<button type="button" class="v118-btn red" style="height:28px;font-size:10.5px;flex-shrink:0;" onclick="v119CancelActiveGen(event)">रोकें</button>' +
          '</div>';
      } else if (m.error) {
        bodyPart = '<div class="v118-ai-err">✕ ' + esc(m.error) + '</div>';
      } else {
        var chHtml = "";
        if (dr && dr.changes && dr.changes.length) {
          chHtml = dr.changes.map(function(c) {
            return '<div class="v118-ch-card ' + (c.valid ? 'ok' : 'bad') + '">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11px;">' +
                '<strong style="color:#FFE047;">' + (c.action === 'create' ? '🆕 ' : '✏️ ') + esc(c.path) + '</strong>' +
                (c.valid ? '<span class="v118-pill-ok">✓ जाँच पास (' + (c.lines || 0) + ' पंक्तियाँ)</span>' : '<span class="v118-pill-no">✕ ' + esc((c.errors || []).join("; ")) + '</span>') +
              '</div>' +
              (c.description_hi ? '<div style="font-size:11.2px;color:#CBD5E1;margin-top:3px;">' + esc(c.description_hi) + '</div>' : '') +
              (m.showCode && c.preview ? '<div class="v118-code">' + esc(c.preview) + '</div>' : '') +
            '</div>';
          }).join("");
        }
        var actHtml = "";
        if (dr && !dr.chat_only && !m.applied && !m.discarded) {
          var hasHot = !!(dr.hot_files && dr.hot_files.length);
          var srvG = dr.touches_server
            ? '<label style="display:flex;align-items:center;gap:7px;font-size:11px;color:#FFE047;background:rgba(255,224,71,0.1);padding:7px 9px;border-radius:9px;border:1px solid #FFE047;"><input type="checkbox" ' + (v113State.confirmServerEdit ? 'checked' : '') + ' onchange="v113ToggleSrvConfirm(this.checked)" /> सर्वर फाइल अपडेट की पुष्टि करता हूँ</label>'
            : "";
          actHtml = srvG +
            (hasHot && dr.all_valid ? '<button type="button" class="v118-btn cyan" style="width:100%;" onclick="v114PreviewDraftNow(\'' + m.id + '\',event)">⚡ अभी 0 सेकंड लाइव झलक देखें (बिना सेव किए)</button>' : '') +
            '<div class="v118-act-grid">' +
              '<button type="button" class="v118-btn green" ' + ((!dr.all_valid || v113State.applying) ? 'disabled' : '') + ' onclick="v113ApplyDraft(\'' + m.id + '\',event)">' + (v113State.applying ? '⏳ लागू हो रहा...' : '🚀 तुरंत लागू व सेव') + '</button>' +
              '<button type="button" class="v118-btn red" onclick="v113DiscardDraft(\'' + m.id + '\',event)">✕ रद्द करें</button>' +
            '</div>';
        } else if (m.applied) {
          actHtml = '<div style="font-size:11.5px;color:#00FFAA;background:rgba(0,255,170,0.1);border:1px solid rgba(0,255,170,0.4);border-radius:10px;padding:8px 10px;">✅ 0 सेकंड में यहीं लागू व गिटहब पर सेव हो गया (बैकअप ' + esc(m.snapId || '') + ')</div>';
        } else if (m.discarded) {
          actHtml = '<div style="font-size:11px;color:#9CA3AF;">ड्राफ्ट रद्द किया गया।</div>';
        }

        bodyPart =
          '<div class="v118-ai-txt">' + esc(m.text || '') + '</div>' +
          ((dr && dr.warnings_hi && dr.warnings_hi.length) ? '<div style="font-size:11.2px;color:#FFE047;">⚠ ' + esc(dr.warnings_hi.join(" | ")) + '</div>' : '') +
          chHtml +
          actHtml;
      }

      var actionRow = m.loading
        ? ''
        : ('<div class="v118-reply-bar">' +
            '<div class="v118-rb-l">' +
              '<button type="button" class="v118-rb-ico' + (m.liked === 1 ? ' on' : '') + '" onclick="v118LikeMsg(\'' + m.id + '\',1,event)" title="पसंद">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>' +
              '</button>' +
              '<button type="button" class="v118-rb-ico' + (m.liked === -1 ? ' on' : '') + '" onclick="v118LikeMsg(\'' + m.id + '\',-1,event)" title="नापसंद">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"></path></svg>' +
              '</button>' +
              '<button type="button" class="v118-rb-ico" onclick="v118Regenerate(\'' + m.id + '\',event)" title="दोबारा बनवाएँ">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>' +
              '</button>' +
              '<button type="button" class="v118-rb-ico' + (m.showCode ? ' on' : '') + '" onclick="v118ToggleCode(\'' + m.id + '\',event)" title="कोड देखें / छिपाएँ">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>' +
              '</button>' +
              '<button type="button" class="v118-rb-ico" onclick="v118CopyMsg(\'' + m.id + '\',event)" title="कॉपी करें">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
              '</button>' +
            '</div>' +
            v116SpkBtnHtml(m.id, "v118SpeakMsg('" + m.id + "',event)") +
          '</div>' +
          '<div class="v118-disc">एआई बिल्डर 4-स्तरीय सुरक्षा जाँच व 1-क्लिक वापसी के साथ काम करता है।</div>');

      return '<div class="v118-msg-ai">' +
        '<div class="v118-ai-meta"><span class="v118-spark">✦</span><span>' + esc(m.modelUsed || getPresetObj(v113State.selectedPreset).shortHi) + ' · ' + esc(m.reasoningLabel || getReasoningTitle(v113State.reasoningLevel)) + '</span></div>' +
        bodyPart +
        actionRow +
      '</div>';
    }).join("");

    return '<div id="v118ChatScroll" class="v118-chat">' + msgsHtml + '</div>';
  }

  function renderComposer() {
    var attHtml = v113State.attachments.length
      ? '<div class="v118-att-row">' + v113State.attachments.map(function(a, idx) {
          return '<div class="v118-att-chip"><img src="' + esc(a.previewUrl) + '" alt="फोटो" /><button type="button" class="v118-att-x" onclick="v118RemoveAtt(' + idx + ',event)">✕</button></div>';
        }).join("") + '</div>'
      : "";

    var modeBadge = (v113State.mode === "edit_existing" && v113State.selectedTargetFile)
      ? '<div class="v118-mode-tag">✏️ फाइल: ' + esc(v113State.selectedTargetFile) + ' <button type="button" style="border:none;background:none;color:#FF7A90;font-weight:900;cursor:pointer;" onclick="v113SetMode(\'new_module\',event)">✕</button></div>'
      : "";

    var ready = !!(v113State.draftText.trim() || v113State.attachments.length);
    var rightIco = v113State.busy
      ? '<span style="font-size:13px;">⏳</span>'
      : (ready
          ? '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>'
          : '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="4" y1="10" x2="4" y2="14"></line><line x1="8" y1="7" x2="8" y2="17"></line><line x1="12" y1="4" x2="12" y2="20"></line><line x1="16" y1="8" x2="16" y2="16"></line><line x1="20" y1="10" x2="20" y2="14"></line></svg>');

    return '<div class="v118-comp-wrap">' +
      '<input id="v118ImgFileInp" type="file" accept="image/*" multiple style="display:none;" onchange="v118OnFilesPicked(this)" />' +
      '<div class="v118-plus-pop' + (v113State.plusMenuOpen ? ' open' : '') + '" onclick="event.stopPropagation()">' +
        '<button type="button" class="v118-plus-item" onclick="v118PickImage(event)">🖼️ स्क्रीनशॉट / तस्वीर जोड़ें</button>' +
        '<button type="button" class="v118-plus-item' + (v113State.mode === 'new_module' ? ' on' : '') + '" onclick="v113SetMode(\'new_module\',event)">🆕 नई अलग फाइल (0 सेकंड · सुरक्षित)</button>' +
        '<button type="button" class="v118-plus-item' + (v113State.mode === 'edit_existing' ? ' on' : '') + '" onclick="v118OpenFilePickerMode(event)">✏️ मौजूदा फाइल चुनें व बदलें</button>' +
      '</div>' +
      attHtml +
      modeBadge +
      '<div class="v118-comp-pill">' +
        '<button type="button" class="v118-plus-btn" onclick="v118TogglePlusMenu(event)" title="स्क्रीनशॉट या मोड जोड़ें">+</button>' +
        '<textarea id="v118ChatInp" class="v118-inp" rows="1" placeholder="एआई बिल्डर से कहें..." oninput="v118OnInput(this)">' + esc(v113State.draftText) + '</textarea>' +
        '<button type="button" class="v118-mic-btn' + (v113State.listening ? ' rec' : '') + '" onclick="v118ToggleMic(event)" title="बोलकर हिंदी लिखें">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>' +
        '</button>' +
        '<button type="button" id="v118SendBtn" class="v118-send-btn' + (ready && !v113State.busy ? ' ready' : '') + '" onclick="v118SendOrVoice(event)">' + rightIco + '</button>' +
      '</div>' +
    '</div>';
  }

  function renderSubView() {
    var st = v113State.status || {};
    var backBtn = '<button type="button" class="v118-btn" style="align-self:flex-start;height:32px;" onclick="v118SetView(\'chat\',event)">← चैट पर लौटें</button>';

    if (v113State.view === "voices") {
      var listV = (v113State.voicesCatalog || []).filter(function(v) {
        if (v113State.voiceFilter === "male") return v.gender === "male";
        if (v113State.voiceFilter === "female") return v.gender === "female";
        return true;
      });
      var vCards = listV.map(function(v) {
        var isSel = (v113State.selectedGeminiVoice === v.id);
        var isPrev = (v113State.previewingVoice === v.id);
        var gTag = v.gender === "male" ? "पुरुष" : "महिला";
        return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:' + (isSel ? 'rgba(0,255,170,0.10)' : '#0B0E14') + ';border:1px solid ' + (isSel ? '#00FFAA' : '#232732') + ';border-radius:12px;padding:9px 10px;">' +
          '<div style="flex:1;min-width:0;">' +
            '<div style="font-size:12.5px;font-weight:800;color:' + (isSel ? '#00FFAA' : '#F8FAFC') + ';">' + esc(v.name_hi) + ' <span style="font-size:9.5px;font-weight:700;color:#A8C7FA;">(' + gTag + ')</span></div>' +
            '<div style="font-size:10.5px;color:#9CA3AF;margin-top:2px;">' + esc(v.style_hi) + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:5px;flex-shrink:0;">' +
            '<button type="button" class="v118-btn" style="height:30px;font-size:10.5px;padding:0 9px;" onclick="v122PreviewVoice(\'' + esc(v.id) + '\',event)">' + (isPrev ? '⏳' : '▶ सुनें') + '</button>' +
            '<button type="button" class="v118-btn ' + (isSel ? 'green' : 'gold') + '" style="height:30px;font-size:10.5px;padding:0 9px;" onclick="v122SelectVoice(\'' + esc(v.id) + '\',event)">' + (isSel ? '✓ चालू' : 'चुनें') + '</button>' +
          '</div>' +
        '</div>';
      }).join("");

      return '<div class="v118-sub">' + backBtn +
        '<div class="v118-card ok">' +
          '<div class="v118-lbl"><span>✨ असली जेमिनी एआई आवाज़ें (सभी 30 आवाज़ें)</span><span class="v118-pill-ok">' + (v113State.useGeminiVoiceAppWide ? '● पूरे ऐप पर चालू' : '● केवल पूर्वावलोकन') + '</span></div>' +
          '<div style="font-size:11px;color:#CBD5E1;line-height:1.45;margin-bottom:8px;">यहाँ से जो भी जेमिनी आवाज़ चुनेंगे, वह इस एआई बिल्डर के साथ-साथ आपके पूरे ऐप के हर सेक्शन (चार्ट, न्यूज़, अलर्ट, नियम, वॉलेट, ब्रोकर) के हर स्पीकर बटन पर तुरंत लागू हो जाएगी।</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-bottom:8px;">' +
            '<button type="button" class="v118-btn ' + (v113State.voiceFilter === 'all' ? 'cyan' : '') + '" style="height:30px;font-size:10.8px;" onclick="v122SetVoiceFilter(\'all\',event)">सभी 30</button>' +
            '<button type="button" class="v118-btn ' + (v113State.voiceFilter === 'male' ? 'cyan' : '') + '" style="height:30px;font-size:10.8px;" onclick="v122SetVoiceFilter(\'male\',event)">पुरुष (16)</button>' +
            '<button type="button" class="v118-btn ' + (v113State.voiceFilter === 'female' ? 'cyan' : '') + '" style="height:30px;font-size:10.8px;" onclick="v122SetVoiceFilter(\'female\',event)">महिला (14)</button>' +
          '</div>' +
          '<button type="button" class="v118-btn ' + (v113State.useGeminiVoiceAppWide ? 'green' : 'gold') + '" style="width:100%;height:34px;font-size:11px;" onclick="v122ToggleAppWideGeminiVoice(event)">' + (v113State.useGeminiVoiceAppWide ? '✅ पूरे ऐप के हर स्पीकर पर जेमिनी आवाज़ चालू है' : '🔊 पूरे ऐप के हर स्पीकर पर जेमिनी आवाज़ चालू करें') + '</button>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' + vCards + '</div>' +
      '</div>';
    }

    if (v113State.view === "vault") {
      var bothReady = !!(st.gemini_key_saved && st.github_token_saved);
      var pr = st.probe_results || {};
      var prKeys = Object.keys(pr);
      var probeListHtml = prKeys.length
        ? '<div style="margin-top:8px;display:flex;flex-direction:column;gap:4px;">' + prKeys.map(function(k) {
            var it = pr[k];
            return '<div style="display:flex;justify-content:space-between;font-size:10.8px;background:#07090D;border:1px solid #1E2430;border-radius:8px;padding:6px 8px;">' +
              '<span style="color:#E3E3E3;">' + esc(k) + '</span>' +
              '<span class="' + (it.ok ? 'v118-pill-ok' : 'v118-pill-no') + '">' + (it.ok ? '✅ चालू' : ('✕ ' + esc(it.reason_hi || 'बंद'))) + '</span>' +
            '</div>';
          }).join("") + '</div>'
        : "";
      return '<div class="v118-sub">' + backBtn +
        '<div class="v118-card ' + (bothReady ? 'ok' : 'gold') + '">' +
          '<div class="v118-lbl"><span>🔐 मुंबई वीपीएस सुरक्षित कुंजी वॉल्ट (0600 लॉक)</span><span class="' + (bothReady ? 'v118-pill-ok' : 'v118-pill-no') + '">' + (bothReady ? '● दोनों तैयार' : '● सेटअप बाकी') + '</span></div>' +
          '<div class="v118-lbl"><span>1. जेमिनी एपीआई कुंजी</span><span class="' + (st.gemini_key_saved ? 'v118-pill-ok' : 'v118-pill-no') + '">' + (st.gemini_key_saved ? ('✓ ' + esc(st.gemini_key_mask)) : '✕ सेव नहीं') + '</span></div>' +
          '<input id="v113GemInp" type="password" autocomplete="off" class="v118-finp" placeholder="' + (st.gemini_key_saved ? 'सुरक्षित सेव (बदलने हेतु नई डालें)' : 'जेमिनी एपीआई कुंजी पेस्ट करें') + '" />' +
          '<div class="v118-lbl"><span>2. गिटहब निजी एक्सेस टोकन</span><span class="' + (st.github_token_saved ? 'v118-pill-ok' : 'v118-pill-no') + '">' + (st.github_token_saved ? ('✓ ' + esc(st.github_token_mask)) : '✕ सेव नहीं') + '</span></div>' +
          '<input id="v113GhInp" type="password" autocomplete="off" class="v118-finp" placeholder="' + (st.github_token_saved ? 'सुरक्षित सेव (बदलने हेतु नया डालें)' : 'गिटहब टोकन पेस्ट करें') + '" />' +
          '<div class="v118-act-grid">' +
            '<div><div class="v118-lbl"><span>गिटहब प्रोजेक्ट</span></div><input id="v113RepoInp" class="v118-finp" value="' + esc(st.github_repo || '') + '" /></div>' +
            '<div><div class="v118-lbl"><span>ब्रांच</span></div><input id="v113BrInp" class="v118-finp" value="' + esc(st.github_branch || 'main') + '" /></div>' +
          '</div>' +
          '<div class="v118-act-grid">' +
            '<button type="button" class="v118-btn green" onclick="v113SaveVault(event)">💾 सेव करें</button>' +
            '<button type="button" class="v118-btn gold" onclick="v113TestVault(event)">🧪 कुंजियाँ जाँचें</button>' +
          '</div>' +
          '<button type="button" class="v118-btn cyan" style="width:100%;margin-top:8px;" ' + (v113State.probing ? 'disabled' : '') + ' onclick="v118RunLiveProbe(event)">' + (v113State.probing ? '⏳ सभी मॉडलों की लाइव जाँच चल रही...' : '🔍 लाइव जाँचें: मेरी मुफ़्त कुंजी पर कौन-सा मॉडल चालू है') + '</button>' +
          (v113State.testMsg ? '<div style="margin-top:8px;font-size:11px;color:#A8C7FA;line-height:1.45;">' + esc(v113State.testMsg) + '</div>' : '') +
          (v113State.probeMsg ? '<div style="margin-top:6px;font-size:11px;color:#00FFAA;line-height:1.45;">' + esc(v113State.probeMsg) + '</div>' : '') +
          probeListHtml +
        '</div>' +
      '</div>';
    }

    if (v113State.view === "files") {
      var listHtml = v113State.filesTree.length
        ? v113State.filesTree.map(function(f) {
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 4px;border-bottom:1px solid #1C202A;gap:6px;">' +
              '<div style="font-size:11.5px;color:#E3E3E3;word-break:break-all;">' + esc(f.path) + ' <span style="color:#747775;font-size:10px;">(' + Math.max(1, Math.round((f.size || 0) / 1024)) + ' केबी)</span></div>' +
              '<div style="display:flex;gap:5px;flex-shrink:0;">' +
                '<button type="button" class="v118-btn" style="height:28px;font-size:10.5px;" onclick="v113ViewFile(\'' + esc(f.path) + '\',event)">देखें</button>' +
                '<button type="button" class="v118-btn cyan" style="height:28px;font-size:10.5px;" onclick="v113PickForEdit(\'' + esc(f.path) + '\',event)">बदलें</button>' +
              '</div></div>';
          }).join("")
        : '<div style="text-align:center;color:#9CA3AF;font-size:11.5px;padding:16px 0;">ताज़ा करें दबाकर गिटहब की सभी फाइलें लोड करें।</div>';
      var viewC = v113State.viewingFile
        ? '<div class="v118-card gold"><div class="v118-lbl"><span>📄 ' + esc(v113State.viewingFile.path) + '</span><button type="button" class="v118-btn" style="height:26px;font-size:10px;" onclick="v113CloseFileView(event)">बंद</button></div><div class="v118-code">' + esc(String(v113State.viewingFile.content || '').slice(0, 6000)) + '</div></div>'
        : "";
      return '<div class="v118-sub">' + backBtn + viewC +
        '<div class="v118-card"><div class="v118-lbl"><span>📂 गिटहब फाइलें (' + v113State.filesTree.length + ')</span><button type="button" class="v118-btn cyan" style="height:28px;font-size:10.5px;" onclick="v113ReloadFiles(event)">↻ ताज़ा करें</button></div>' + listHtml + '</div>' +
      '</div>';
    }

    var snaps = st.snapshots || [];
    var vpsUrl = (typeof brokerState !== "undefined" && brokerState && brokerState.url) ? String(brokerState.url).replace(/\/+$/, "") : "";
    var emUrl = vpsUrl ? (vpsUrl + "/ai-rollback") : "";
    var snapRows = snaps.length
      ? snaps.map(function(sn, idx) {
          return '<div style="background:#07090D;border:1px solid #232732;border-radius:11px;padding:10px;margin-bottom:8px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;font-size:10.8px;gap:6px;"><strong style="color:#FFE047;">' + esc(sn.id) + '</strong><span style="color:#9CA3AF;flex:1;text-align:right;">' + esc(sn.created_at) + '</span>' + v116SpkBtnHtml("snap_" + idx, "v116SpeakSnapshot(" + idx + ",event)") + '</div>' +
            '<div style="font-size:11.5px;color:#E3E3E3;margin:5px 0;">' + esc(sn.summary) + '</div>' +
            '<div style="font-size:10px;color:#A8C7FA;margin-bottom:7px;">फाइलें: ' + esc((sn.files || []).join(", ")) + '</div>' +
            '<button type="button" class="v118-btn gold" style="width:100%;height:32px;" onclick="v113Rollback(\'' + esc(sn.id) + '\',event)">⏪ 1-क्लिक तुरंत वापस लाएँ (0 सेकंड)</button>' +
          '</div>';
        }).join("")
      : '<div style="text-align:center;color:#9CA3AF;font-size:11.5px;padding:16px 0;">अभी कोई एआई बैकअप स्नैपशॉट नहीं बना है।</div>';
    return '<div class="v118-sub">' + backBtn +
      (emUrl ? '<div class="v118-card ok"><div class="v118-lbl"><span>🛡️ आपातकालीन वापसी लिंक</span></div><div class="v118-code" style="color:#FFE047;">' + esc(emUrl) + '</div></div>' : '') +
      '<div class="v118-card"><div class="v118-lbl"><span>⏪ सुरक्षित बैकअप (' + snaps.length + ')</span></div>' + snapRows + '</div>' +
    '</div>';
  }

  function render() {
    var panel = document.getElementById("v113AiBuilderPanel");
    if (!panel) return;
    var pObj = getPresetObj(v113State.selectedPreset);
    var rTit = getReasoningTitle(v113State.reasoningLevel);

    panel.innerHTML =
      '<div class="v118-top">' +
        '<div class="v118-top-l">' +
          '<button type="button" class="v118-ico-btn" onclick="v118ToggleDrawer(event)" title="मेन्यू">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="8" x2="20" y2="8"></line><line x1="4" y1="16" x2="15" y2="16"></line></svg>' +
          '</button>' +
          '<button type="button" class="v118-pill-sel" onclick="v118ToggleModelMenu(event)">' +
            '<span>' + esc(pObj.shortHi) + '</span>' +
            '<span class="v118-pill-sub">' + esc(rTit) + '</span>' +
            '<span style="font-size:9px;font-weight:800;padding:1px 5px;border-radius:99px;background:rgba(0,255,170,0.14);color:#00FFAA;border:1px solid rgba(0,255,170,0.35);">127</span>' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" stroke-width="2.4"><polyline points="6 9 12 15 18 9"></polyline></svg>' +
          '</button>' +
        '</div>' +
        '<div class="v118-top-r">' +
          '<button type="button" class="v118-ico-btn" style="color:#FFE047;" onclick="v118SetView(\'voices\',event)" title="जेमिनी की 30 आवाज़ें चुनें">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>' +
          '</button>' +
          '<button type="button" class="v118-ico-btn" onclick="v118NewChat(event)" title="नई चैट">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>' +
          '</button>' +
          '<button type="button" class="v118-ico-btn undo" onclick="v114InstantUndoLatest(event)" title="1-क्लिक तुरंत वापसी">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>' +
          '</button>' +
          '<button type="button" class="v118-ico-btn" onclick="closeAiBuilderPanel(event)" title="बंद करें">✕</button>' +
        '</div>' +
      '</div>' +
      renderTopPopover() +
      renderDrawer() +
      (v113State.view === "chat" ? (renderChatBody() + renderComposer()) : renderSubView());

    var sc = document.getElementById("v118ChatScroll");
    if (sc) sc.scrollTop = sc.scrollHeight;
  }

  /* ================= INTERACTION HANDLERS ================= */
  window.toggleAiBuilderPanel = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var el = ensureDom();
    v113State.open = !v113State.open;
    if (v113State.open) {
      if (typeof window.dsmCloseAllModalsExcept === "function") window.dsmCloseAllModalsExcept("aibuilder");
      el.classList.add("open");
      render();
      refreshStatus();
    } else {
      el.classList.remove("open");
    }
  };

  window.closeAiBuilderPanel = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.open = false;
    v113State.modelMenuOpen = false;
    v113State.drawerOpen = false;
    v113State.plusMenuOpen = false;
    if (v113State.listening && v118SpeechRec) { try { v118SpeechRec.stop(); } catch (e) {} v113State.listening = false; }
    var el = document.getElementById("v113AiBuilderPanel");
    if (el) el.classList.remove("open");
  };

  window.v118CloseMenus = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.modelMenuOpen = false;
    v113State.drawerOpen = false;
    v113State.plusMenuOpen = false;
    render();
  };

  window.v118ToggleModelMenu = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.drawerOpen = false;
    v113State.plusMenuOpen = false;
    v113State.modelMenuOpen = !v113State.modelMenuOpen;
    render();
  };

  window.v118ToggleDrawer = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.modelMenuOpen = false;
    v113State.plusMenuOpen = false;
    v113State.drawerOpen = !v113State.drawerOpen;
    render();
  };

  window.v118TogglePlusMenu = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.modelMenuOpen = false;
    v113State.drawerOpen = false;
    v113State.plusMenuOpen = !v113State.plusMenuOpen;
    render();
  };

  window.v118ToggleReasonSec = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.reasoningExpanded = !v113State.reasoningExpanded;
    render();
  };

  window.v118SetView = function(v, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.view = v;
    v113State.drawerOpen = false;
    v113State.modelMenuOpen = false;
    v113State.plusMenuOpen = false;
    render();
    if (v === "files" && !v113State.filesTree.length) loadFilesTree(false);
    if (v === "backups" || v === "vault") refreshStatus();
  };

  window.v118NewChat = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.messages = [];
    v113State.attachments = [];
    v113State.draftText = "";
    v113State.view = "chat";
    v113State.drawerOpen = false;
    window.v116StopAiSpeech();
    render();
  };

  window.v118PickPreset = function(pid, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.selectedPreset = pid;
    v113State.modelMenuOpen = false;
    saveLocalLock(pid, v113State.reasoningLevel);
    vpsCall("/api/ai-builder/config", "POST", { gemini_preset: pid, reasoning_level: v113State.reasoningLevel }).catch(function() {});
    toast("🔒 चुना गया: " + getPresetObj(pid).shortHi + " · " + getReasoningTitle(v113State.reasoningLevel));
    render();
  };

  window.v115SetReasoning = function(lvl, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.reasoningLevel = (lvl === "low" || lvl === "medium") ? lvl : "high";
    saveLocalLock(v113State.selectedPreset, v113State.reasoningLevel);
    vpsCall("/api/ai-builder/config", "POST", { gemini_preset: v113State.selectedPreset, reasoning_level: v113State.reasoningLevel }).catch(function() {});
    toast("🔒 रीज़निंग लेवल: " + getReasoningTitle(v113State.reasoningLevel));
    render();
  };

  window.v118RunLiveProbe = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.probing = true;
    v113State.probeMsg = "⏳ सभी मॉडलों की लाइव जाँच चल रही है...";
    render();
    vpsCall("/api/ai-builder/probe", "POST", { force: true }, 30000).then(function(j) {
      v113State.probing = false;
      if (j && j.ok) {
        v113State.status.probe_results = j.results || {};
        v113State.status.working_models = j.working || [];
        v113State.status.best_working_model = j.best || "";
        v113State.probeMsg = j.message || "जाँच पूरी हुई";
        if (j.working && j.working.length && v113State.selectedPreset !== "auto") {
          var pObj = getPresetObj(v113State.selectedPreset);
          if (pObj.probeKey && j.results[pObj.probeKey] && !j.results[pObj.probeKey].ok) {
            v113State.selectedPreset = "auto";
            saveLocalLock("auto", v113State.reasoningLevel);
            toast("✅ ऑटो मोड चालू किया गया ताकि आपका चालू मॉडल तुरंत चले");
          }
        }
      } else {
        v113State.probeMsg = "✕ " + ((j && j.error) || "जाँच नहीं हो सकी");
      }
      render();
    });
  };

  window.v118OnInput = function(el) {
    v113State.draftText = el ? (el.value || "") : "";
    updateComposerButtonOnly();
  };

  window.v118UseStarter = function(txt, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.draftText = txt;
    render();
    window.v118SendPrompt();
  };

  window.v118PickImage = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.plusMenuOpen = false;
    var inp = document.getElementById("v118ImgFileInp");
    if (inp) inp.click();
  };

  window.v118OnFilesPicked = function(inp) {
    var fl = inp && inp.files ? inp.files : [];
    if (!fl.length) return;
    var left = Math.max(0, 3 - v113State.attachments.length);
    for (var i = 0; i < Math.min(left, fl.length); i++) {
      (function(file) {
        var reader = new FileReader();
        reader.onload = function(e) {
          var img = new Image();
          img.onload = function() {
            var maxSide = 1024;
            var w = img.width, h = img.height;
            if (w > maxSide || h > maxSide) {
              var ratio = Math.min(maxSide / w, maxSide / h);
              w = Math.round(w * ratio);
              h = Math.round(h * ratio);
            }
            var cv = document.createElement("canvas");
            cv.width = w; cv.height = h;
            cv.getContext("2d").drawImage(img, 0, 0, w, h);
            var dataUrl = cv.toDataURL("image/jpeg", 0.78);
            v113State.attachments.push({ mime: "image/jpeg", data: dataUrl.split(",")[1], previewUrl: dataUrl });
            render();
          };
          img.onerror = function() { toast("यह तस्वीर प्रारूप समर्थित नहीं है — कृपया सामान्य स्क्रीनशॉट चुनें"); };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      })(fl[i]);
    }
    inp.value = "";
  };

  window.v118RemoveAtt = function(idx, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.attachments.splice(idx, 1);
    render();
  };

  window.v118OpenFilePickerMode = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.plusMenuOpen = false;
    v113State.mode = "edit_existing";
    v113State.view = "files";
    render();
    if (!v113State.filesTree.length) loadFilesTree(false);
  };

  window.v113SetMode = function(m, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.mode = m;
    v113State.plusMenuOpen = false;
    render();
  };

  window.v118ToggleMic = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast("इस ब्राउज़र में सीधी वॉइस टाइपिंग उपलब्ध नहीं है — कीबोर्ड का माइक उपयोग करें");
      return;
    }
    if (v113State.listening && v118SpeechRec) {
      try { v118SpeechRec.stop(); } catch (e) {}
      v113State.listening = false;
      render();
      return;
    }
    try {
      v118SpeechRec = new SR();
      v118SpeechRec.lang = "hi-IN";
      v118SpeechRec.interimResults = false;
      v118SpeechRec.onstart = function() { v113State.listening = true; render(); toast("🎙️ बोलिए — हिंदी में लिख रहा है..."); };
      v118SpeechRec.onresult = function(e) {
        var spoken = "";
        for (var i = e.resultIndex; i < e.results.length; i++) spoken += (e.results[i][0] ? e.results[i][0].transcript : "");
        v113State.draftText = (v113State.draftText ? (v113State.draftText + " ") : "") + spoken.trim();
        v113State.listening = false;
        render();
      };
      v118SpeechRec.onerror = function() { v113State.listening = false; render(); };
      v118SpeechRec.onend = function() { v113State.listening = false; render(); };
      v118SpeechRec.start();
    } catch (e) {
      v113State.listening = false;
      render();
    }
  };

  window.v118SendOrVoice = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v113State.busy) return;
    if (v113State.draftText.trim() || v113State.attachments.length) {
      window.v118SendPrompt();
    } else {
      window.v118ToggleMic(ev);
    }
  };

  window.v118SendPrompt = function(overrideText) {
    var txt = String(overrideText != null ? overrideText : v113State.draftText).trim();
    var imgs = overrideText != null ? [] : v113State.attachments.slice();
    if (!txt && !imgs.length) return;
    if (!txt && imgs.length) txt = "इस स्क्रीनशॉट को देखकर बताओ और ज़रूरी सुधार करो";

    v113State.messages.push({ id: "U_" + Date.now(), role: "user", text: txt, images: imgs });
    var aiId = "A_" + (Date.now() + 1);
    v113State.messages.push({
      id: aiId,
      role: "ai",
      loading: true,
      promptOrigin: txt,
      modelUsed: getPresetObj(v113State.selectedPreset).shortHi,
      reasoningLabel: getReasoningTitle(v113State.reasoningLevel)
    });
    if (overrideText == null) {
      v113State.draftText = "";
      v113State.attachments = [];
    }
    v113State.busy = true;
    v113State.plusMenuOpen = false;
    v113State.confirmServerEdit = false;
    render();

    var myPollTok = ++v124PollToken;
    if (v124PollTimer) { clearTimeout(v124PollTimer); v124PollTimer = null; }
    v119StartWaitTimer();

    function finishAiMsg(j) {
      if (myPollTok !== v124PollToken) return;
      v119StopWaitTimer();
      v113State.busy = false;
      var msg = findMsg(aiId);
      if (!msg) return;
      msg.loading = false;
      if (j && j.ok) {
        msg.draft = j;
        msg.text = j.summary_hi || "बदलाव तैयार है।";
        msg.modelUsed = j.model || msg.modelUsed;
        msg.reasoningLabel = getReasoningTitle(j.reasoning_level || v113State.reasoningLevel);
        v113State.activeDraftMsgId = aiId;
        if (v113State.autoPrewarmVoice && typeof window.v92PrewarmText === "function") {
          setTimeout(function() {
            try { window.v92PrewarmText(v116CleanTextForSpeech(buildMsgSpeechText(msg))); } catch (e) {}
          }, 80);
        }
      } else {
        msg.error = (j && j.error) || "जेमिनी से उत्तर नहीं मिला";
      }
      render();
    }

    function pollJob(jobId, netFailCnt) {
      if (myPollTok !== v124PollToken) return;
      vpsCall("/api/ai-builder/job?id=" + encodeURIComponent(jobId), "GET", null, 12000, false).then(function(st) {
        if (myPollTok !== v124PollToken) return;
        if (st && st.ok && st.status === "done" && st.result) {
          finishAiMsg(st.result);
          return;
        }
        if (st && st.ok && st.status === "error") {
          finishAiMsg({ ok: false, error: st.error || "जेमिनी से उत्तर नहीं मिला" });
          return;
        }
        if (st && st.ok && st.status === "running") {
          var mCur = findMsg(aiId);
          if (mCur && st.stage_hi) mCur.stageHi = st.stage_hi;
          var spEl = document.getElementById("v124StageSpan");
          if (spEl && st.stage_hi) spEl.textContent = st.stage_hi;
          v124PollTimer = setTimeout(function() { pollJob(jobId, 0); }, 2000);
          return;
        }
        if (netFailCnt < 8 && !(st && st.status === "missing")) {
          v124PollTimer = setTimeout(function() { pollJob(jobId, netFailCnt + 1); }, 2200);
          return;
        }
        finishAiMsg({ ok: false, error: (st && st.error) || "मुंबई वीपीएस अभी ताज़ा हुआ — कृपया दोबारा भेजें" });
      });
    }

    vpsCall("/api/ai-builder/generate", "POST", {
      async: true,
      prompt: txt,
      preset: v113State.selectedPreset,
      reasoning_level: v113State.reasoningLevel,
      mode: v113State.mode,
      target_files: v113State.mode === "edit_existing" && v113State.selectedTargetFile ? [v113State.selectedTargetFile] : [],
      images: imgs.map(function(im) { return { mime: im.mime, data: im.data }; })
    }, 30000, true).then(function(j) {
      if (myPollTok !== v124PollToken) return;
      if (j && j.ok && j.async && j.job_id) {
        var mCur = findMsg(aiId);
        if (mCur && j.stage_hi) mCur.stageHi = j.stage_hi;
        v124PollTimer = setTimeout(function() { pollJob(j.job_id, 0); }, 1500);
        return;
      }
      finishAiMsg(j);
    });
  };

  window.v118LikeMsg = function(id, val, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var m = findMsg(id);
    if (!m) return;
    m.liked = (m.liked === val) ? 0 : val;
    render();
  };

  window.v118ToggleCode = function(id, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var m = findMsg(id);
    if (!m) return;
    m.showCode = !m.showCode;
    render();
  };

  window.v118CopyMsg = function(id, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var m = findMsg(id);
    if (!m) return;
    var txt = m.error || m.text || "";
    try { if (navigator.clipboard) navigator.clipboard.writeText(txt); } catch (e) {}
    toast("📋 जवाब कॉपी हो गया");
  };

  window.v118Regenerate = function(id, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v113State.busy) return;
    var m = findMsg(id);
    if (m && m.promptOrigin) window.v118SendPrompt(m.promptOrigin);
  };

  window.v118SpeakMsg = function(id, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var m = findMsg(id);
    if (!m) return;
    v116SpeakTextNow(id, buildMsgSpeechText(m));
  };

  window.v113ToggleSrvConfirm = function(chk) { v113State.confirmServerEdit = !!chk; };

  window.v114PreviewDraftNow = function(msgId, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var m = findMsg(msgId || v113State.activeDraftMsgId);
    var dr = m && m.draft;
    if (!dr || !dr.hot_files || !dr.hot_files.length) return;
    var pKey = "PREV_" + (dr.draft_id || Date.now());
    var res = hotInjectBatch(dr.hot_files, pKey, false);
    if (res.ok) {
      v113State.previewActive = true;
      v113State.lastAppliedSnapId = pKey;
      v113State.lastAppliedPaths = res.paths;
      window.closeAiBuilderPanel();
      showFloatingUndoPill("⚡ 0 सेकंड झलक", true, pKey, m.id);
      toast("⚡ 0 सेकंड में बदलाव स्क्रीन पर लागू हो गया — पसंद आए तो पक्का सेव करें या 1 क्लिक में हटाएँ");
    } else {
      toast("✕ त्रुटि मिली (स्वतः हटाया गया): " + res.errors.join(" | "));
    }
  };

  window.v113DiscardDraft = function(msgId, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var m = findMsg(msgId || v113State.activeDraftMsgId);
    if (v113State.previewActive) {
      (v113State.lastAppliedPaths || []).forEach(function(p) { hotCleanupOne(p, v113State.lastAppliedSnapId); });
      v113State.previewActive = false;
      window.v114HideUndoPill();
    }
    if (m) m.discarded = true;
    render();
  };

  window.v113ApplyDraft = function(msgId, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var m = findMsg(msgId || v113State.activeDraftMsgId);
    var drRef = m && m.draft;
    if (!drRef || !drRef.draft_id) return;
    if (v113State.previewActive) {
      (v113State.lastAppliedPaths || []).forEach(function(p) { hotCleanupOne(p, v113State.lastAppliedSnapId); });
      v113State.previewActive = false;
    }
    v113State.applying = true;
    render();
    vpsCall("/api/ai-builder/apply", "POST", {
      draft_id: drRef.draft_id,
      confirm_server_edit: !!v113State.confirmServerEdit
    }).then(function(j) {
      v113State.applying = false;
      if (j && j.ok) {
        if (j.snapshots) v113State.status.snapshots = j.snapshots;
        if (j.history) v113State.status.history = j.history;
        var hotList = (j.hot_files && j.hot_files.length) ? j.hot_files : (drRef.hot_files || []);
        var inj = hotList.length ? hotInjectBatch(hotList, j.snap_id, true) : { ok: true, count: 0, paths: [], errors: [] };
        if (!inj.ok) {
          toast("⚠ रनटाइम त्रुटि मिली — बदलाव स्वतः वापस लिया जा रहा है");
          window.v113Rollback(j.snap_id);
          return;
        }
        m.applied = true;
        m.snapId = j.snap_id;
        v113State.lastAppliedSnapId = j.snap_id;
        v113State.lastAppliedPaths = inj.paths;
        toast("✅ 0 सेकंड में यहीं लागू व गिटहब पर सेव हो गया");
        if (inj.count > 0) {
          window.closeAiBuilderPanel();
          showFloatingUndoPill("✅ बदलाव चालू", false, j.snap_id, m.id);
        } else render();
      } else {
        toast("✕ " + ((j && j.error) || "सेव नहीं हो सका"));
        render();
      }
    });
  };

  window.v114InstantUndoNow = function(snapId, isPreview, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (isPreview) {
      (v113State.lastAppliedPaths || []).forEach(function(p) { hotCleanupOne(p, snapId || v113State.lastAppliedSnapId); });
      v113State.previewActive = false;
      window.v114HideUndoPill();
      toast("⏪ लाइव झलक तुरंत हट गई");
      if (v113State.open) render();
      return;
    }
    window.v113Rollback(snapId || v113State.lastAppliedSnapId, ev);
  };

  window.v114InstantUndoLatest = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v113State.previewActive) { window.v114InstantUndoNow(v113State.lastAppliedSnapId, true, ev); return; }
    var snaps = (v113State.status && v113State.status.snapshots) ? v113State.status.snapshots : [];
    var targetId = v113State.lastAppliedSnapId || (snaps.length ? snaps[0].id : "");
    if (!targetId) { toast("वापस लाने के लिए अभी कोई नया एआई बदलाव नहीं है"); return; }
    window.v113Rollback(targetId, ev);
  };

  window.v113Rollback = function(snapId, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var loc = readLocalHotMods();
    var cleaned = false;
    (v113State.lastAppliedPaths || []).forEach(function(p) {
      hotCleanupOne(p, snapId || v113State.lastAppliedSnapId);
      if (loc[p]) { delete loc[p]; cleaned = true; }
    });
    Object.keys(loc).forEach(function(p) {
      if (!snapId || loc[p].snap_id === snapId) { hotCleanupOne(p, loc[p].snap_id); delete loc[p]; cleaned = true; }
    });
    if (cleaned) writeLocalHotMods(loc);
    window.v114HideUndoPill();
    toast("⏪ बदलाव स्क्रीन से तुरंत हट गया — गिटहब पर बहाल हो रहा है...");

    vpsCall("/api/ai-builder/rollback", "POST", { snap_id: snapId || "" }).then(function(j) {
      if (j && j.ok) {
        (j.removed_paths || []).forEach(function(rp) { hotCleanupOne(rp, j.snap_id); });
        if (j.restored_hot_files && j.restored_hot_files.length) hotInjectBatch(j.restored_hot_files, "RB_" + j.snap_id, false);
        v113State.lastAppliedSnapId = "";
        v113State.lastAppliedPaths = [];
        toast("✅ पहले जैसा पूरा सही हो गया (0 सेकंड)");
        refreshStatus();
      } else {
        toast("✕ " + ((j && j.error) || "वापसी विफल"));
      }
      render();
    });
  };

  window.v113SaveVault = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var gk = (document.getElementById("v113GemInp") || {}).value || "";
    var gt = (document.getElementById("v113GhInp") || {}).value || "";
    var rp = (document.getElementById("v113RepoInp") || {}).value || "";
    var br = (document.getElementById("v113BrInp") || {}).value || "main";
    vpsCall("/api/ai-builder/config", "POST", {
      gemini_api_key: gk.trim(),
      github_token: gt.trim(),
      github_repo: rp.trim(),
      github_branch: br.trim(),
      gemini_preset: v113State.selectedPreset,
      reasoning_level: v113State.reasoningLevel
    }).then(function(j) {
      if (j && j.ok) {
        v113State.status = j;
        v113State.testMsg = "✅ दोनों कुंजियाँ मुंबई वीपीएस वॉल्ट में सेव हो गईं";
        toast(v113State.testMsg);
      } else {
        v113State.testMsg = "⚠ " + ((j && j.error) || "सेव नहीं हो सका");
      }
      render();
    });
  };

  window.v113TestVault = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.testMsg = "⏳ कुंजियों की जाँच चल रही है...";
    render();
    var gk = (document.getElementById("v113GemInp") || {}).value || "";
    var gt = (document.getElementById("v113GhInp") || {}).value || "";
    vpsCall("/api/ai-builder/test", "POST", { target: "both", gemini_api_key: gk.trim(), github_token: gt.trim() }).then(function(j) {
      if (!j || !j.ok) v113State.testMsg = "✕ जाँच विफल";
      else {
        var g = j.gemini || {}, h = j.github || {};
        v113State.testMsg = "जेमिनी: " + (g.ok ? "✅ जुड़ा" : ("✕ " + g.error)) + " | गिटहब: " + (h.ok ? "✅ जुड़ा" : ("✕ " + h.error));
      }
      render();
    });
  };

  window.v113ReloadFiles = function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); loadFilesTree(true); };
  window.v113ViewFile = function(path, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    vpsCall("/api/ai-builder/file?path=" + encodeURIComponent(path), "GET").then(function(j) {
      if (j && j.ok) { v113State.viewingFile = j; render(); } else toast("⚠ फाइल नहीं खुली");
    });
  };
  window.v113CloseFileView = function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); v113State.viewingFile = null; render(); };
  window.v113PickForEdit = function(path, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.mode = "edit_existing";
    v113State.selectedTargetFile = path;
    v113State.view = "chat";
    toast("✏️ संपादन के लिए चुनी गई फाइल: " + path);
    render();
  };

  window.v113SetTab = window.v118SetView;
  window.v113SetModel = window.v118PickPreset;
  window.v113SetTargetFile = function(val) { v113State.selectedTargetFile = val; };
  window.v113RunGenerate = function(ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); window.v118SendPrompt(); };
  window.v116SpeakDraft = function(ev) { if (v113State.activeDraftMsgId) window.v118SpeakMsg(v113State.activeDraftMsgId, ev); };
  window.v116SpeakBanner = function(ev) { if (v113State.probeMsg) v116SpeakTextNow("probe", v113State.probeMsg); };
  window.v116SpeakSnapshot = function(idx, ev) {
    var snaps = (v113State.status && v113State.status.snapshots) ? v113State.status.snapshots : [];
    if (snaps[idx]) v116SpeakTextNow("snap_" + idx, (snaps[idx].summary || "") + " " + (snaps[idx].created_at || ""));
  };

  window.v122SetVoiceFilter = function(f, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.voiceFilter = f || "all";
    render();
  };

  window.v122PreviewVoice = function(vid, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.previewingVoice = vid;
    render();
    if (typeof window.v92PreviewGeminiVoice === "function") {
      window.v92PreviewGeminiVoice(vid).then(function(ok) {
        v113State.previewingVoice = "";
        if (!ok) toast("⚠ आवाज़ लोड नहीं हो सकी — इंटरनेट व कुंजी वॉल्ट जाँचें");
        render();
      });
    } else {
      v113State.previewingVoice = "";
      render();
    }
  };

  window.v122SelectVoice = function(vid, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.selectedGeminiVoice = vid;
    v113State.useGeminiVoiceAppWide = true;
    if (typeof window.v92SetGeminiVoice === "function") window.v92SetGeminiVoice(vid, true);
    vpsCall("/api/ai-builder/config", "POST", { gemini_voice: vid }).catch(function() {});
    toast("🔊 पूरे ऐप के हर स्पीकर पर नई जेमिनी आवाज़ लागू हो गई");
    render();
    if (typeof window.v92PreviewGeminiVoice === "function") {
      window.v92PreviewGeminiVoice(vid, "नमस्ते धर्मेंद्र जी, अब यह आवाज़ आपके पूरे ऐप पर सेट हो गई है।");
    }
  };

  window.v122ToggleAppWideGeminiVoice = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.useGeminiVoiceAppWide = !v113State.useGeminiVoiceAppWide;
    if (v113State.useGeminiVoiceAppWide) {
      if (typeof window.v92SetGeminiVoice === "function") window.v92SetGeminiVoice(v113State.selectedGeminiVoice || "Kore", true);
      toast("✅ पूरे ऐप के हर स्पीकर पर जेमिनी आवाज़ चालू");
    } else {
      if (typeof window.v92SetEngine === "function") window.v92SetEngine("ai_male");
      toast("प्रीमियम एआई पुरुष (मधुर) आवाज़ चालू");
    }
    render();
  };

  bootLoadLiveOverrides();
})();
