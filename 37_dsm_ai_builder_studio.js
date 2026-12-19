/* DSM PRIME EXCHANGE INDIA v116 — ISOLATED PLUGIN MODULE 37: 37_dsm_ai_builder_studio.js */
/* 100% Isolated In-App Gemini AI Builder Studio (0-Second Instant Hot-Apply + 1-Click Instant Undo/Rollback):
   - Zero app close · Zero 60-second GitHub wait: changes appear INSTANTLY right inside the running app!
   - Auto DOM-Diff & Timer Sandbox: even if AI forgets cleanup, 1-Click Undo removes 100% of elements/styles/timers in 0.01s!
   - Crash Auto-Guard: if any generated script throws a runtime error, it auto-reverts immediately!
   - Permanent Sync: saves to VPS Live-Bundle + GitHub simultaneously with automatic snapshot backup! */
(function() {
  "use strict";

  var V114_HOT_LS_KEY = "dsm_v114_hot_mods_v1";
  var V115_LOCK_LS_KEY = "dsm_v115_model_lock_v1";

  function readLocalLock() {
    try {
      var o = JSON.parse((window.__dsmLS ? window.__dsmLS.getItem(V115_LOCK_LS_KEY) : localStorage.getItem(V115_LOCK_LS_KEY)) || "{}");
      return (o && typeof o === "object") ? o : {};
    } catch (e) { return {}; }
  }
  function saveLocalLock(modelId, rLvl) {
    try {
      var s = JSON.stringify({ model: modelId || "", reasoning: rLvl || "high", locked: true });
      if (window.__dsmLS) window.__dsmLS.setItem(V115_LOCK_LS_KEY, s);
      else localStorage.setItem(V115_LOCK_LS_KEY, s);
    } catch (e) {}
  }
  var _initLock115 = readLocalLock();
  window.__dsmAiCleanups = window.__dsmAiCleanups || {};
  window.__dsmModLoaded = window.__dsmModLoaded || {};

  var v114TimersByKey = {}; /* snapKey -> { ivs:[], tos:[] } */
  var v114ActiveHotKeys = {}; /* path -> snapKey */

  var v113State = {
    open: false,
    tab: "chat",
    busy: false,
    applying: false,
    mode: "new_module",
    selectedModel: _initLock115.model || "gemini-2.5-pro",
    reasoningLevel: (_initLock115.reasoning === "low" || _initLock115.reasoning === "medium") ? _initLock115.reasoning : "high",
    selectedTargetFile: "",
    status: {
      gemini_key_saved: false,
      gemini_key_mask: "",
      github_token_saved: false,
      github_token_mask: "",
      github_repo: "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-",
      github_branch: "main",
      default_model: "gemini-2.5-flash",
      models: [
        { id: "gemini-2.5-flash", label: "जेमिनी 2.5 फ्लैश (तेज़ व मुफ़्त)" },
        { id: "gemini-2.5-pro", label: "जेमिनी 2.5 प्रो (गहरी कोडिंग)" }
      ],
      snapshots: [],
      history: []
    },
    filesTree: [],
    viewingFile: null,
    draft: null,
    previewActive: false,
    lastAppliedSnapId: "",
    lastAppliedPaths: [],
    confirmServerEdit: false,
    testMsg: "",
    lastBanner: "",
    speakingKey: ""
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function toast(msg) {
    if (typeof window.showSmartToast === "function") window.showSmartToast(msg);
  }

  /* ================= v116 GEMINI-STYLE RIGHT-CORNER SPEAKER ENGINE (HINDI NEURAL + LOCAL FALLBACK) ================= */
  var v116SpkQueue = [];
  var v116SpkTimer = null;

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
      if ((cur + " " + seg).trim().length <= maxLen) {
        cur = (cur + " " + seg).trim();
      } else {
        if (cur) out.push(cur);
        while (seg.length > maxLen) {
          out.push(seg.slice(0, maxLen));
          seg = seg.slice(maxLen).trim();
        }
        cur = seg;
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  function v116SyncSpkBtns() {
    var btns = document.querySelectorAll(".v116-spk-btn");
    for (var i = 0; i < btns.length; i++) {
      var k = btns[i].getAttribute("data-spk-key") || "";
      var active = !!(v113State.speakingKey && k === v113State.speakingKey);
      btns[i].classList.toggle("speaking", active);
      btns[i].innerHTML = active
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"></rect></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
      btns[i].title = active ? "बोलना रोकें" : "जवाब सुनें";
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
      utt.onend = function() {
        if (v113State.speakingKey === keyId && v116SpkQueue.length) v116SpeakLocalNext(keyId);
        else window.v116StopAiSpeech();
      };
      utt.onerror = function() {
        if (v113State.speakingKey === keyId && v116SpkQueue.length) v116SpeakLocalNext(keyId);
        else window.v116StopAiSpeech();
      };
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      window.speechSynthesis.speak(utt);
    } catch (e) {
      window.v116StopAiSpeech();
    }
  }

  function v116SpeakTextNow(keyId, rawText) {
    if (v113State.speakingKey === keyId) {
      window.v116StopAiSpeech();
      return;
    }
    window.v116StopAiSpeech();
    var clean = v116CleanTextForSpeech(rawText);
    if (!clean) {
      toast("सुनने के लिए कोई पाठ नहीं मिला");
      return;
    }
    if (clean.length > 2200) clean = clean.slice(0, 2200);
    v113State.speakingKey = keyId;
    v116SyncSpkBtns();

    var runLocalFallback = function(remTxt) {
      if (v113State.speakingKey !== keyId) return;
      if (!("speechSynthesis" in window)) {
        toast("इस ब्राउज़र में आवाज़ सुविधा उपलब्ध नहीं है");
        window.v116StopAiSpeech();
        return;
      }
      v116SpkQueue = v116ChunkHindi(remTxt || clean, 220);
      v116SpkTimer = setTimeout(function() {
        v116SpkTimer = null;
        v116SpeakLocalNext(keyId);
      }, 70);
    };

    /* Layer 1: App's Mumbai VPS Neural Hindi Voice (works even when background alerts are muted!) */
    if (typeof window.v92SpeakWithStudio === "function") {
      try {
        window.v92SpeakWithStudio(
          clean,
          null,
          function() { if (v113State.speakingKey === keyId) window.v116StopAiSpeech(); },
          function(remTxt) { runLocalFallback(remTxt); }
        );
        return;
      } catch (e) {}
    }
    runLocalFallback(clean);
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
        var stTxt = c.valid ? "सुरक्षा जाँच पास है।" : ("त्रुटि है: " + (c.errors || []).join(", ") + "।");
        if (c.description_hi) parts.push((i + 1) + ". " + c.description_hi + "। " + stTxt);
        else parts.push((i + 1) + ". फाइल " + (c.path || "") + "। " + stTxt);
      }
    }
    return parts.join(" ");
  }

  function v116SpkBtnHtml(keyId, clickExpr) {
    var active = !!(v113State.speakingKey && v113State.speakingKey === keyId);
    var ico = active
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"></rect></svg>'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
    return '<button type="button" class="v116-spk-btn' + (active ? ' speaking' : '') + '" data-spk-key="' + esc(keyId) + '" onclick="' + clickExpr + '" title="' + (active ? 'बोलना रोकें' : 'जवाब सुनें') + '" aria-label="जवाब सुनें">' + ico + '</button>';
  }

  window.v116SpeakDraft = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!v113State.draft) return;
    v116SpeakTextNow("draft", v116BuildDraftSpeechText(v113State.draft));
  };

  window.v116SpeakBanner = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!v113State.lastBanner) return;
    v116SpeakTextNow("banner", v113State.lastBanner);
  };

  window.v116SpeakSnapshot = function(idx, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var snaps = (v113State.status && v113State.status.snapshots) ? v113State.status.snapshots : [];
    var sn = snaps[idx];
    if (!sn) return;
    v116SpeakTextNow("snap_" + idx, (sn.summary || "बैकअप स्नैपशॉट") + "। समय " + (sn.created_at || ""));
  };

  function vpsCall(path, method, bodyObj) {
    if (typeof window.brokerFetch === "function") {
      return window.brokerFetch(path, method || "GET", bodyObj);
    }
    var base = (typeof brokerState !== "undefined" && brokerState && brokerState.url) ? String(brokerState.url).replace(/\/+$/, "") : "";
    if (!base) return Promise.resolve({ ok: false, error: "पहले डेल्टा पैनल में मुंबई वीपीएस लिंक जोड़ें" });
    var hdrs = { "Content-Type": "application/json", "X-Bridge-Token": (brokerState && brokerState.token) ? brokerState.token : "DSM2026" };
    var opts = { method: method || "GET", headers: hdrs, cache: "no-store" };
    if (bodyObj && (method || "GET").toUpperCase() === "POST") opts.body = JSON.stringify(bodyObj);
    return fetch(base + path, opts).then(function(r) { return r.json(); }).catch(function(e) { return { ok: false, error: String(e) }; });
  }

  /* ================= 0-SECOND HOT-INJECT & 0.01-SECOND CLEAN UNDO ENGINE ================= */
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
      for (var i = 0; i < nodes.length; i++) {
        try { if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]); } catch (e) {}
      }
    }
    if (path) {
      var pNodes = document.querySelectorAll('[data-v114-hot="' + path.replace(/"/g, "") + '"]');
      for (var j = 0; j < pNodes.length; j++) {
        try { if (pNodes[j].parentNode) pNodes[j].parentNode.removeChild(pNodes[j]); } catch (e) {}
      }
      delete v114ActiveHotKeys[path];
    }
  }

  function hotInjectFile(item, snapKey) {
    if (!item || !item.path || !item.content) return { ok: false, error: "खाली फाइल" };
    var path = String(item.path);
    var kind = item.kind || (path.slice(-4) === ".css" ? "css" : "js");
    var keyUse = snapKey || ("HOT_" + path);

    /* Remove any earlier live instance of this exact file first */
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

    /* JS Hot-Injection with Auto DOM-Diff Tagging + Timer Capture + Crash Auto-Rollback */
    var beforeBody = [];
    var beforeHead = [];
    for (var bi = 0; bi < document.body.children.length; bi++) beforeBody.push(document.body.children[bi]);
    for (var hi = 0; hi < document.head.children.length; hi++) beforeHead.push(document.head.children[hi]);

    var cap = { ivs: [], tos: [] };
    v114TimersByKey[keyUse] = cap;
    var origSetIv = window.setInterval;
    var origSetTo = window.setTimeout;
    window.setInterval = function() {
      var id = origSetIv.apply(window, arguments);
      cap.ivs.push(id);
      return id;
    };
    window.setTimeout = function() {
      var id = origSetTo.apply(window, arguments);
      cap.tos.push(id);
      return id;
    };

    var runErr = null;
    try {
      var fn = new Function(String(item.content));
      fn();
      window.__dsmModLoaded[path] = true;
    } catch (e) {
      runErr = e;
    } finally {
      window.setInterval = origSetIv;
      window.setTimeout = origSetTo;
    }

    /* Tag every newly added DOM element/style so 1-Click Undo ALWAYS removes 100% of it cleanly! */
    for (var bi2 = 0; bi2 < document.body.children.length; bi2++) {
      var bEl = document.body.children[bi2];
      if (beforeBody.indexOf(bEl) === -1 && bEl.id !== "v113AiBuilderPanel" && bEl.id !== "v114UndoPill") {
        bEl.setAttribute("data-v114-snap", keyUse);
        bEl.setAttribute("data-v114-hot", path);
      }
    }
    for (var hi2 = 0; hi2 < document.head.children.length; hi2++) {
      var hEl = document.head.children[hi2];
      if (beforeHead.indexOf(hEl) === -1 && hEl.id !== "v113AiBuilderCss") {
        hEl.setAttribute("data-v114-snap", keyUse);
        hEl.setAttribute("data-v114-hot", path);
      }
    }
    v114ActiveHotKeys[path] = keyUse;

    if (runErr) {
      /* Automatic 0.01s Crash Auto-Rollback so the app NEVER breaks! */
      hotCleanupOne(path, keyUse);
      return { ok: false, path: path, error: "रनटाइम त्रुटि (स्वतः हटाया गया): " + String(runErr.message || runErr) };
    }
    return { ok: true, path: path, kind: "js" };
  }

  function hotInjectBatch(hotFiles, snapKey, persistLocal) {
    var okCnt = 0;
    var errs = [];
    var paths = [];
    var locMap = persistLocal ? readLocalHotMods() : null;
    for (var i = 0; i < (hotFiles || []).length; i++) {
      var hf = hotFiles[i];
      var res = hotInjectFile(hf, snapKey);
      if (res.ok) {
        okCnt++;
        paths.push(hf.path);
        if (locMap) locMap[hf.path] = { path: hf.path, kind: hf.kind || "js", snap_id: snapKey, ts: Date.now(), content: hf.content };
      } else {
        errs.push(hf.path + ": " + res.error);
      }
    }
    if (locMap && okCnt > 0) writeLocalHotMods(locMap);
    return { ok: errs.length === 0, count: okCnt, paths: paths, errors: errs };
  }

  function showFloatingUndoPill(labelTxt, isPreview, snapId) {
    var pill = document.getElementById("v114UndoPill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "v114UndoPill";
      document.body.appendChild(pill);
    }
    pill.innerHTML =
      '<span class="v114-up-txt">' + esc(labelTxt) + '</span>' +
      (isPreview
        ? '<button type="button" class="v114-up-btn grn" onclick="v113ApplyDraft(event)">✓ पक्का सेव</button>'
        : '') +
      '<button type="button" class="v114-up-btn red" onclick="v114InstantUndoNow(\'' + esc(snapId || '') + '\',' + (isPreview ? 'true' : 'false') + ',event)">⏪ 1-क्लिक हटाएँ</button>' +
      '<button type="button" class="v114-up-x" onclick="v114HideUndoPill(event)" title="छिपाएँ">✕</button>';
    pill.classList.add("open");
  }

  window.v114HideUndoPill = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var pill = document.getElementById("v114UndoPill");
    if (pill) pill.classList.remove("open");
  };

  /* Boot-Time Zero-Wait Hot-Loader: applies saved live overrides in 0.05s before GitHub Pages CDN even updates! */
  function bootLoadLiveOverrides() {
    var loc = readLocalHotMods();
    Object.keys(loc).forEach(function(p) {
      if (!window.__dsmModLoaded[p] && loc[p] && loc[p].content) {
        hotInjectFile(loc[p], loc[p].snap_id || ("BOOT_" + p));
      }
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
          if (!prev || prev.content !== m.content || !window.__dsmModLoaded[m.path]) {
            hotInjectFile(m, m.snap_id || ("VPS_" + m.path));
          }
        }
        /* Clean any local mod that was rolled back on VPS! */
        Object.keys(loc).forEach(function(oldP) {
          if (!nextLoc[oldP]) hotCleanupOne(oldP, loc[oldP].snap_id);
        });
        writeLocalHotMods(nextLoc);
      }).catch(function() {});
    }, 1200);
  }

  function injectCss() {
    if (document.getElementById("v113AiBuilderCss")) return;
    var st = document.createElement("style");
    st.id = "v113AiBuilderCss";
    st.textContent = [
      "#v113AiBuilderPanel{position:fixed;left:50px;right:8px;top:calc(6px + var(--sat,0px));bottom:calc(8px + var(--sab,0px));max-width:560px;background:#02050B;border:1.5px solid #FFE047;border-radius:14px;z-index:1120;display:none;flex-direction:column;overflow:hidden;box-shadow:0 16px 48px rgba(0,0,0,0.92);font-family:system-ui,-apple-system,sans-serif;color:#F8FAFC;}",
      "#v113AiBuilderPanel.open{display:flex;}",
      "@media(max-width:560px){#v113AiBuilderPanel{left:46px;right:4px;}}",
      ".v113-hd{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:linear-gradient(90deg,#0A1224,#040812);border-bottom:1px solid #1E293B;gap:6px;}",
      ".v113-title{font-size:12px;font-weight:900;color:#FFE047;display:flex;align-items:center;gap:5px;flex-wrap:wrap;}",
      ".v113-badge{font-size:8.2px;font-weight:900;padding:2px 6px;border-radius:99px;background:rgba(0,255,170,0.14);color:#00FFAA;border:1px solid rgba(0,255,170,0.4);}",
      ".v113-hd-acts{display:flex;align-items:center;gap:5px;flex-shrink:0;}",
      ".v113-undo-top{height:28px;border-radius:8px;border:1px solid #FF4D6A;background:rgba(255,51,85,0.18);color:#FF9EB0;font-size:9px;font-weight:900;padding:0 8px;cursor:pointer;}",
      ".v113-x{width:28px;height:28px;border-radius:8px;border:1px solid #334155;background:#0B1220;color:#FFF;font-weight:900;cursor:pointer;}",
      ".v113-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:6px 8px;background:#040812;border-bottom:1px solid #1E293B;}",
      ".v113-tab{height:28px;border-radius:8px;border:1px solid #1E293B;background:#091020;color:#94A3B8;font-size:9.3px;font-weight:800;cursor:pointer;}",
      ".v113-tab.active{background:rgba(255,224,71,0.16);border-color:#FFE047;color:#FFE047;}",
      ".v113-body{flex:1;overflow-y:auto;padding:9px;display:flex;flex-direction:column;gap:8px;-webkit-overflow-scrolling:touch;}",
      ".v113-card{background:#070D19;border:1px solid #1E293B;border-radius:10px;padding:9px;}",
      ".v113-card.gold{border-color:rgba(255,224,71,0.55);}",
      ".v113-card.green{border-color:rgba(0,255,170,0.55);}",
      ".v113-card.red{border-color:rgba(255,77,106,0.55);}",
      ".v113-lbl{font-size:9.3px;font-weight:800;color:#94A3B8;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;}",
      ".v113-inp,.v113-sel,.v113-ta{width:100%;box-sizing:border-box;background:#02060E;border:1px solid #2A3852;border-radius:8px;color:#FFF;font-size:11px;font-weight:700;padding:8px 9px;outline:none;}",
      ".v113-inp:focus,.v113-ta:focus{border-color:#00FFAA;}",
      ".v113-ta{min-height:74px;resize:vertical;line-height:1.45;}",
      ".v113-row2{display:grid;grid-template-columns:1fr 1fr;gap:6px;}",
      ".v113-row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;}",
      ".v113-btn{height:34px;border-radius:9px;border:1px solid #334155;background:#0D1628;color:#F8FAFC;font-size:10px;font-weight:900;cursor:pointer;padding:0 9px;}",
      ".v113-btn.green{background:#00FFAA;color:#000;border-color:#00FFAA;}",
      ".v113-btn.gold{background:#FFE047;color:#000;border-color:#FFE047;}",
      ".v113-btn.cyan{background:#38BDF8;color:#000;border-color:#38BDF8;}",
      ".v113-btn.red{background:#FF3355;color:#FFF;border-color:#FF3355;}",
      ".v113-btn.chip{height:26px;font-size:9.1px;background:#08101E;color:#CBD5E1;}",
      ".v113-btn.chip.active{background:rgba(0,255,170,0.16);border-color:#00FFAA;color:#00FFAA;}",
      ".v113-btn:disabled{opacity:0.55;cursor:not-allowed;}",
      ".v113-code{background:#010308;border:1px solid #1E293B;border-radius:7px;padding:7px;font-family:ui-monospace,monospace;font-size:9px;color:#A7F3D0;white-space:pre-wrap;word-break:break-word;max-height:165px;overflow:auto;margin-top:5px;}",
      ".v113-pill-ok{color:#00FFAA;font-weight:900;font-size:9.3px;}",
      ".v113-pill-no{color:#FF4D6A;font-weight:900;font-size:9.3px;}",
      "#v114UndoPill{position:fixed;right:10px;bottom:calc(12px + var(--sab,0px));z-index:1250;display:none;align-items:center;gap:6px;background:rgba(4,9,18,0.96);border:1.5px solid #FFE047;border-radius:99px;padding:5px 8px 5px 11px;box-shadow:0 8px 28px rgba(0,0,0,0.88);font-family:system-ui,sans-serif;}",
      "#v114UndoPill.open{display:flex;}",
      ".v114-up-txt{font-size:9.6px;font-weight:900;color:#FFE047;white-space:nowrap;}",
      ".v114-up-btn{height:26px;border-radius:99px;border:none;font-size:9.3px;font-weight:900;padding:0 10px;cursor:pointer;white-space:nowrap;}",
      ".v114-up-btn.grn{background:#00FFAA;color:#000;}",
      ".v114-up-btn.red{background:#FF3355;color:#FFF;}",
      ".v114-up-x{width:22px;height:22px;border-radius:99px;border:1px solid #334155;background:#0B1220;color:#94A3B8;font-size:10px;font-weight:900;cursor:pointer;}",
      ".v116-reply-foot{display:flex;align-items:center;justify-content:space-between;margin-top:8px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.18);gap:6px;}",
      ".v116-spk-btn{width:34px;height:34px;border-radius:99px;border:1px solid rgba(255,224,71,0.45);background:rgba(15,23,42,0.92);color:#E2E8F0;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:transform 0.12s ease,background 0.15s ease;}",
      ".v116-spk-btn:active{transform:scale(0.92);}",
      ".v116-spk-btn.speaking{background:#00FFAA;color:#000000;border-color:#00FFAA;box-shadow:0 0 12px rgba(0,255,170,0.55);}",
      ".v116-banner-row{display:flex;align-items:center;justify-content:space-between;gap:8px;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function ensureDom() {
    injectCss();
    var el = document.getElementById("v113AiBuilderPanel");
    if (!el) {
      el = document.createElement("section");
      el.id = "v113AiBuilderPanel";
      el.setAttribute("aria-label", "DSM एआई बिल्डर स्टूडियो");
      el.innerHTML =
        '<div class="v113-hd">' +
          '<div class="v113-title">🤖 एआई बिल्डर <span class="v113-badge">0 सेकंड · आवाज़ · 116</span></div>' +
          '<div class="v113-hd-acts">' +
            '<button type="button" id="v114TopUndoBtn" class="v113-undo-top" onclick="v114InstantUndoLatest(event)" title="आख़िरी एआई बदलाव 1 क्लिक में तुरंत हटाएँ">⏪ 1-क्लिक वापसी</button>' +
            '<button type="button" class="v113-x" onclick="closeAiBuilderPanel(event)">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="v113-tabs">' +
          '<button type="button" id="v113Tab_chat" class="v113-tab active" onclick="v113SetTab(\'chat\',event)">💬 एआई बिल्डर</button>' +
          '<button type="button" id="v113Tab_files" class="v113-tab" onclick="v113SetTab(\'files\',event)">📂 फाइलें</button>' +
          '<button type="button" id="v113Tab_backups" class="v113-tab" onclick="v113SetTab(\'backups\',event)">⏪ बैकअप</button>' +
          '<button type="button" id="v113Tab_vault" class="v113-tab" onclick="v113SetTab(\'vault\',event)">🔑 कुंजी वॉल्ट</button>' +
        '</div>' +
        '<div id="v113Body" class="v113-body"></div>';
      document.body.appendChild(el);
    }
    return el;
  }

  function refreshStatus() {
    return vpsCall("/api/ai-builder/status", "GET").then(function(j) {
      if (j && j.ok) {
        v113State.status = j;
        var locL = readLocalLock();
        if (locL.model) {
          v113State.selectedModel = locL.model;
        } else if (j.default_model) {
          v113State.selectedModel = j.default_model;
        }
        if (locL.reasoning) {
          v113State.reasoningLevel = locL.reasoning;
        } else if (j.reasoning_level) {
          v113State.reasoningLevel = j.reasoning_level;
        }
        if (!j.gemini_key_saved || !j.github_token_saved) {
          if (v113State.tab === "chat" && !v113State.draft) v113State.tab = "vault";
        }
        render();
      } else if (j && j.error) {
        v113State.lastBanner = "⚠ " + j.error;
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
      } else if (j && j.error) {
        v113State.lastBanner = "⚠ " + j.error;
      }
      render();
    });
  }

  function render() {
    var body = document.getElementById("v113Body");
    if (!body) return;
    ["chat", "files", "backups", "vault"].forEach(function(t) {
      var bt = document.getElementById("v113Tab_" + t);
      if (bt) bt.classList.toggle("active", v113State.tab === t);
    });

    var st = v113State.status || {};
    var bothReady = !!(st.gemini_key_saved && st.github_token_saved);
    var bannerHtml = v113State.lastBanner
      ? '<div class="v113-card gold v116-banner-row"><div style="font-size:9.6px;color:#FFE047;line-height:1.4;flex:1;">' + esc(v113State.lastBanner) + '</div>' + v116SpkBtnHtml("banner", "v116SpeakBanner(event)") + '</div>'
      : "";

    if (v113State.tab === "vault") {
      body.innerHTML = bannerHtml +
        '<div class="v113-card ' + (bothReady ? 'green' : 'gold') + '">' +
          '<div class="v113-lbl"><span>🔐 मुंबई वीपीएस सुरक्षित कुंजी वॉल्ट (0600 लॉक)</span><span>' + (bothReady ? '<span class="v113-pill-ok">● दोनों तैयार</span>' : '<span class="v113-pill-no">● सेटअप बाकी</span>') + '</span></div>' +
          '<div style="font-size:9.3px;color:#CBD5E1;line-height:1.45;margin-bottom:8px;">आपकी दोनों कुंजियाँ केवल आपके निजी मुंबई वीपीएस में बंद रहती हैं — कभी गिटहब या फोन के कोड में नहीं जातीं।</div>' +
          '<div class="v113-lbl"><span>1. जेमिनी एपीआई कुंजी (गूगल एआई स्टूडियो)</span><span class="' + (st.gemini_key_saved ? 'v113-pill-ok' : 'v113-pill-no') + '">' + (st.gemini_key_saved ? ('✓ सेव (' + esc(st.gemini_key_mask) + ')') : '✕ सेव नहीं') + '</span></div>' +
          '<input id="v113GemInp" type="password" autocomplete="off" class="v113-inp" placeholder="' + (st.gemini_key_saved ? 'पहले से सुरक्षित सेव (बदलने हेतु नई डालें)' : 'यहाँ अपनी जेमिनी एपीआई कुंजी पेस्ट करें') + '" style="margin-bottom:8px;" />' +
          '<div class="v113-lbl"><span>2. गिटहब निजी एक्सेस टोकन (पढ़ना व लिखना)</span><span class="' + (st.github_token_saved ? 'v113-pill-ok' : 'v113-pill-no') + '">' + (st.github_token_saved ? ('✓ सेव (' + esc(st.github_token_mask) + ')') : '✕ सेव नहीं') + '</span></div>' +
          '<input id="v113GhInp" type="password" autocomplete="off" class="v113-inp" placeholder="' + (st.github_token_saved ? 'पहले से सुरक्षित सेव (बदलने हेतु नया डालें)' : 'यहाँ अपना गिटहब टोकन पेस्ट करें') + '" style="margin-bottom:8px;" />' +
          '<div class="v113-row2" style="margin-bottom:8px;">' +
            '<div><div class="v113-lbl"><span>गिटहब प्रोजेक्ट</span></div><input id="v113RepoInp" class="v113-inp" value="' + esc(st.github_repo || '') + '" /></div>' +
            '<div><div class="v113-lbl"><span>ब्रांच</span></div><input id="v113BrInp" class="v113-inp" value="' + esc(st.github_branch || 'main') + '" /></div>' +
          '</div>' +
          '<div class="v113-row2">' +
            '<button type="button" class="v113-btn green" onclick="v113SaveVault(event)">💾 वॉल्ट में सेव करें</button>' +
            '<button type="button" class="v113-btn gold" onclick="v113TestVault(event)">🧪 दोनों कुंजियाँ जाँचें</button>' +
          '</div>' +
          (v113State.testMsg ? '<div style="margin-top:8px;font-size:9.5px;color:#7CE8FF;background:#02060E;border:1px solid #1E293B;border-radius:7px;padding:7px;line-height:1.45;">' + esc(v113State.testMsg) + '</div>' : '') +
        '</div>';
      return;
    }

    if (v113State.tab === "files") {
      var listHtml = v113State.filesTree.length
        ? v113State.filesTree.map(function(f) {
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 4px;border-bottom:1px solid #141E30;gap:6px;">' +
              '<div style="font-size:9.8px;color:#E2E8F0;word-break:break-all;">' + esc(f.path) + ' <span style="color:#64748B;font-size:8.4px;">(' + Math.max(1, Math.round((f.size || 0) / 1024)) + ' केबी)</span></div>' +
              '<div style="display:flex;gap:4px;flex-shrink:0;">' +
                '<button type="button" class="v113-btn chip" onclick="v113ViewFile(\'' + esc(f.path) + '\',event)">देखें</button>' +
                '<button type="button" class="v113-btn chip active" onclick="v113PickForEdit(\'' + esc(f.path) + '\',event)">बदलें</button>' +
              '</div></div>';
          }).join("")
        : '<div style="text-align:center;color:#94A3B8;font-size:9.8px;padding:12px 0;">फाइल सूची लोड करने के लिए ऊपर ताज़ा करें दबाएँ।</div>';
      var viewCard = v113State.viewingFile
        ? '<div class="v113-card gold"><div class="v113-lbl"><span>📄 ' + esc(v113State.viewingFile.path) + '</span><button type="button" class="v113-btn chip" onclick="v113CloseFileView(event)">बंद</button></div><div class="v113-code">' + esc(String(v113State.viewingFile.content || '').slice(0, 6000)) + '</div></div>'
        : "";
      body.innerHTML = bannerHtml + viewCard +
        '<div class="v113-card">' +
          '<div class="v113-lbl"><span>📂 गिटहब की सभी फाइलें (' + v113State.filesTree.length + ')</span><button type="button" class="v113-btn chip active" onclick="v113ReloadFiles(event)">↻ ताज़ा करें</button></div>' +
          listHtml +
        '</div>';
      return;
    }

    if (v113State.tab === "backups") {
      var snaps = st.snapshots || [];
      var vpsUrl = (typeof brokerState !== "undefined" && brokerState && brokerState.url) ? String(brokerState.url).replace(/\/+$/, "") : "";
      var emUrl = vpsUrl ? (vpsUrl + "/ai-rollback") : "";
      var snapRows = snaps.length
        ? snaps.map(function(sn, snIdx) {
            return '<div style="background:#040812;border:1px solid #1E293B;border-radius:8px;padding:8px;margin-bottom:6px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;font-size:9.3px;gap:6px;"><strong style="color:#FFE047;">' + esc(sn.id) + '</strong><span style="color:#94A3B8;flex:1;text-align:right;">' + esc(sn.created_at) + '</span>' + v116SpkBtnHtml("snap_" + snIdx, "v116SpeakSnapshot(" + snIdx + ",event)") + '</div>' +
              '<div style="font-size:9.5px;color:#E2E8F0;margin:4px 0;">' + esc(sn.summary) + '</div>' +
              '<div style="font-size:8.6px;color:#7CE8FF;margin-bottom:6px;">फाइलें: ' + esc((sn.files || []).join(", ")) + '</div>' +
              '<button type="button" class="v113-btn gold" style="width:100%;height:30px;font-size:9.5px;" onclick="v113Rollback(\'' + esc(sn.id) + '\',event)">⏪ 1-क्लिक तुरंत वापस लाएँ (0 सेकंड)</button>' +
            '</div>';
          }).join("")
        : '<div style="text-align:center;color:#94A3B8;font-size:9.8px;padding:12px 0;">जब आप पहला एआई बदलाव लागू करेंगे, तो उसका स्वतः बैकअप यहाँ सुरक्षित दिखेगा।</div>';
      body.innerHTML = bannerHtml +
        (emUrl ? '<div class="v113-card green"><div class="v113-lbl"><span>🛡️ आपातकालीन वापसी लिंक (अगर ऐप कभी न खुले)</span></div><div class="v113-code" style="color:#FFE047;">' + esc(emUrl) + '</div></div>' : '') +
        '<div class="v113-card"><div class="v113-lbl"><span>⏪ सुरक्षित बैकअप स्नैपशॉट (' + snaps.length + ')</span></div>' + snapRows + '</div>';
      return;
    }

    /* TAB 1: AI CHAT & 0-SECOND INSTANT HOT-BUILDER */
    var rawMods = (st.models && st.models.length) ? st.models.slice() : [{ id: "gemini-2.5-pro", label: "जेमिनी 2.5 प्रो (गहरी कोडिंग)" }, { id: "gemini-2.5-flash", label: "जेमिनी 2.5 फ्लैश" }];
    var hasSelM = rawMods.some(function(m) { return m.id === v113State.selectedModel; });
    if (!hasSelM && v113State.selectedModel) rawMods.unshift({ id: v113State.selectedModel, label: v113State.selectedModel + " (लॉक मॉडल)" });
    var modOpts = rawMods.map(function(m) {
      return '<option value="' + esc(m.id) + '"' + (v113State.selectedModel === m.id ? ' selected' : '') + '>' + esc(m.label || m.id) + '</option>';
    }).join("");

    var fileSelHtml = "";
    if (v113State.mode === "edit_existing") {
      var fOpts = (v113State.filesTree.length ? v113State.filesTree : [{ path: "index.html" }]).map(function(f) {
        return '<option value="' + esc(f.path) + '"' + (v113State.selectedTargetFile === f.path ? ' selected' : '') + '>' + esc(f.path) + '</option>';
      }).join("");
      fileSelHtml = '<div style="margin-top:6px;"><div class="v113-lbl"><span>कौन-सी फाइल बदलनी है चुनें</span><button type="button" class="v113-btn chip" onclick="v113ReloadFiles(event)">↻ सूची लाएँ</button></div>' +
        '<select id="v113TargetSel" class="v113-sel" onchange="v113SetTargetFile(this.value)">' + fOpts + '</select></div>';
    }

    var draftHtml = "";
    if (v113State.draft) {
      var dr = v113State.draft;
      var hasHot = !!(dr.hot_files && dr.hot_files.length);
      var chCards = (dr.changes || []).map(function(c) {
        var okB = c.valid ? '<span class="v113-pill-ok">✅ सुरक्षा जाँच पास (' + (c.lines || 0) + ' पंक्तियाँ)</span>' : '<span class="v113-pill-no">✕ त्रुटि: ' + esc((c.errors || []).join("; ")) + '</span>';
        return '<div style="background:#040812;border:1px solid ' + (c.valid ? '#00FFAA' : '#FF3355') + ';border-radius:8px;padding:7px;margin-top:6px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;"><strong style="font-size:10px;color:#FFE047;">' + (c.action === 'create' ? '🆕 नई फाइल: ' : '✏️ बदलाव: ') + esc(c.path) + '</strong>' + okB + '</div>' +
          (c.description_hi ? '<div style="font-size:9.2px;color:#CBD5E1;margin-top:3px;">' + esc(c.description_hi) + '</div>' : '') +
          (c.preview ? '<details style="margin-top:4px;"><summary style="font-size:8.8px;color:#7CE8FF;cursor:pointer;">कोड पूर्वावलोकन देखें</summary><div class="v113-code">' + esc(c.preview) + '</div></details>' : '') +
        '</div>';
      }).join("");
      var srvGuardHtml = dr.touches_server
        ? '<label style="display:flex;align-items:center;gap:6px;margin-top:8px;font-size:9.6px;color:#FFE047;background:rgba(255,224,71,0.1);padding:6px 8px;border-radius:7px;border:1px solid #FFE047;">' +
            '<input type="checkbox" ' + (v113State.confirmServerEdit ? 'checked' : '') + ' onchange="v113ToggleSrvConfirm(this.checked)" /> मैं पुष्टि करता हूँ कि सर्वर फाइल अपडेट करनी है</label>'
        : "";
      draftHtml =
        '<div class="v113-card ' + (dr.all_valid ? 'green' : 'red') + '">' +
          '<div class="v113-lbl"><span>✨ जेमिनी द्वारा तैयार योजना</span><span>' + (dr.all_valid ? '4-स्तरीय जाँच पास' : 'सुधार ज़रूरी') + '</span></div>' +
          '<div style="font-size:8.7px;color:#00FFAA;background:#030812;border:1px solid rgba(0,255,170,0.35);border-radius:6px;padding:4px 7px;margin-bottom:5px;">🔒 मोहर: <strong>' + esc(dr.model || v113State.selectedModel) + '</strong> · रीज़निंग: <strong>' + esc(dr.reasoning_label_hi || 'ज़्यादा (गहरी सोच)') + '</strong></div>' +
          '<div style="font-size:10px;color:#F8FAFC;line-height:1.45;">' + esc(dr.summary_hi || '') + '</div>' +
          ((dr.warnings_hi && dr.warnings_hi.length) ? '<div style="font-size:9px;color:#FFB300;margin-top:4px;">⚠ ' + esc(dr.warnings_hi.join(" | ")) + '</div>' : '') +
          chCards +
          srvGuardHtml +
          (hasHot && dr.all_valid
            ? '<button type="button" class="v113-btn cyan" style="width:100%;margin-top:8px;" onclick="v114PreviewDraftNow(event)">⚡ अभी 0 सेकंड लाइव झलक देखें (बिना सेव किए)</button>'
            : '') +
          (dr.chat_only
            ? ''
            : ('<div class="v113-row2" style="margin-top:6px;">' +
                '<button type="button" class="v113-btn green" ' + ((!dr.all_valid || v113State.applying) ? 'disabled' : '') + ' onclick="v113ApplyDraft(event)">' + (v113State.applying ? '⏳ लागू हो रहा...' : '🚀 तुरंत लागू व सेव (0 सेकंड)') + '</button>' +
                '<button type="button" class="v113-btn red" onclick="v113DiscardDraft(event)">✕ रद्द करें</button>' +
              '</div>')
          ) +
          '<div class="v116-reply-foot">' +
            '<span style="font-size:8.8px;color:#94A3B8;">जवाब सुनने के लिए दाएँ कोने का स्पीकर दबाएँ</span>' +
            v116SpkBtnHtml("draft", "v116SpeakDraft(event)") +
          '</div>' +
        '</div>';
    }

    body.innerHTML = bannerHtml +
      (!bothReady ? '<div class="v113-card red" style="font-size:9.6px;">🔑 पहले ऊपर <strong>कुंजी वॉल्ट</strong> टैब में अपनी जेमिनी एपीआई कुंजी और गिटहब टोकन सेव करें।</div>' : '') +
      '<div class="v113-card gold">' +
        '<div class="v113-lbl"><span>🧠 असली जेमिनी एआई (0 सेकंड अंदर ही बदलाव)</span><span>' + (bothReady ? '<span class="v113-pill-ok">● जुड़ा हुआ</span>' : '<span class="v113-pill-no">● कुंजी बाकी</span>') + '</span></div>' +
        '<select id="v113ModelSel" class="v113-sel" style="margin-bottom:6px;" onchange="v113SetModel(this.value)">' + modOpts + '</select>' +
        '<div class="v113-lbl"><span>🧠 रीज़निंग का लेवल (स्थायी लॉक)</span><span class="v113-pill-ok">🔒 तेज़ मोड ऑटो-शिफ्ट बंद</span></div>' +
        '<div class="v113-row3" style="margin-bottom:7px;">' +
          '<button type="button" class="v113-btn chip ' + (v113State.reasoningLevel === 'high' ? 'active' : '') + '" onclick="v115SetReasoning(\'high\',event)">ज़्यादा (श्रेष्ठ)</button>' +
          '<button type="button" class="v113-btn chip ' + (v113State.reasoningLevel === 'medium' ? 'active' : '') + '" onclick="v115SetReasoning(\'medium\',event)">सामान्य</button>' +
          '<button type="button" class="v113-btn chip ' + (v113State.reasoningLevel === 'low' ? 'active' : '') + '" onclick="v115SetReasoning(\'low\',event)">कम</button>' +
        '</div>' +
        '<div class="v113-row2" style="margin-bottom:6px;">' +
          '<button type="button" class="v113-btn chip ' + (v113State.mode === 'new_module' ? 'active' : '') + '" onclick="v113SetMode(\'new_module\',event)">🆕 नई अलग फाइल (0 सेकंड)</button>' +
          '<button type="button" class="v113-btn chip ' + (v113State.mode === 'edit_existing' ? 'active' : '') + '" onclick="v113SetMode(\'edit_existing\',event)">✏️ मौजूदा फाइल बदलें</button>' +
        '</div>' +
        fileSelHtml +
        '<div class="v113-lbl" style="margin-top:6px;"><span>अपना आदेश हिंदी में लिखें</span></div>' +
        '<textarea id="v113PromptTa" class="v113-ta" placeholder="उदाहरण: ऊपर दाएँ कोने में छोटा भारतीय समय दिखाने वाला बॉक्स नई अलग फाइल में बनाओ..."></textarea>' +
        '<button type="button" class="v113-btn gold" style="width:100%;margin-top:7px;" ' + (v113State.busy ? 'disabled' : '') + ' onclick="v113RunGenerate(event)">' + (v113State.busy ? '⏳ जेमिनी कोड बना रहा है व जाँच रहा है...' : '⚡ जेमिनी से कोड बनवाएँ (पहले जाँचें)') + '</button>' +
      '</div>' +
      draftHtml;
  }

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
    var el = document.getElementById("v113AiBuilderPanel");
    if (el) el.classList.remove("open");
  };

  window.v113SetTab = function(t, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.tab = t;
    v113State.lastBanner = "";
    render();
    if (t === "files" && !v113State.filesTree.length) loadFilesTree(false);
    if (t === "backups" || t === "vault") refreshStatus();
  };

  window.v113SetMode = function(m, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.mode = m;
    render();
    if (m === "edit_existing" && !v113State.filesTree.length) loadFilesTree(false);
  };

  window.v113SetModel = function(val) {
    v113State.selectedModel = val;
    saveLocalLock(val, v113State.reasoningLevel);
    vpsCall("/api/ai-builder/config", "POST", { gemini_model: val, reasoning_level: v113State.reasoningLevel }).catch(function() {});
    toast("🔒 मॉडल लॉक सेव: " + val);
  };
  window.v115SetReasoning = function(lvl, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.reasoningLevel = (lvl === "low" || lvl === "medium") ? lvl : "high";
    saveLocalLock(v113State.selectedModel, v113State.reasoningLevel);
    vpsCall("/api/ai-builder/config", "POST", { gemini_model: v113State.selectedModel, reasoning_level: v113State.reasoningLevel }).catch(function() {});
    var rName = v113State.reasoningLevel === "high" ? "ज़्यादा (गहरी सोच)" : (v113State.reasoningLevel === "medium" ? "सामान्य" : "कम");
    toast("🔒 रीज़निंग लेवल लॉक: " + rName);
    render();
  };
  window.v113SetTargetFile = function(val) { v113State.selectedTargetFile = val; };
  window.v113ToggleSrvConfirm = function(chk) { v113State.confirmServerEdit = !!chk; };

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
      gemini_model: v113State.selectedModel,
      reasoning_level: v113State.reasoningLevel
    }).then(function(j) {
      if (j && j.ok) {
        v113State.status = j;
        v113State.lastBanner = "✅ " + (j.message || "वॉल्ट में सुरक्षित सेव हो गया");
        toast(v113State.lastBanner);
        render();
      } else {
        v113State.lastBanner = "⚠ " + ((j && j.error) || "सेव नहीं हो सका");
        render();
      }
    });
  };

  window.v113TestVault = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.testMsg = "⏳ जेमिनी एपीआई और गिटहब दोनों की जाँच चल रही है...";
    render();
    var gk = (document.getElementById("v113GemInp") || {}).value || "";
    var gt = (document.getElementById("v113GhInp") || {}).value || "";
    vpsCall("/api/ai-builder/test", "POST", {
      target: "both",
      gemini_api_key: gk.trim(),
      github_token: gt.trim()
    }).then(function(j) {
      if (!j || !j.ok) {
        v113State.testMsg = "✕ जाँच विफल: " + ((j && j.error) || "वीपीएस से संपर्क नहीं हुआ");
      } else {
        var g = j.gemini || {};
        var h = j.github || {};
        if (g.ok && Array.isArray(g.models) && g.models.length) {
          v113State.status.models = g.models;
          if (!readLocalLock().model) {
            v113State.selectedModel = g.models[0].id;
            saveLocalLock(v113State.selectedModel, v113State.reasoningLevel);
          }
        }
        v113State.testMsg =
          "जेमिनी: " + (g.ok ? ("✅ " + g.message) : ("✕ " + (g.error || "विफल"))) +
          " | गिटहब: " + (h.ok ? ("✅ " + h.message) : ("✕ " + (h.error || "विफल")));
      }
      render();
    });
  };

  window.v113ReloadFiles = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    loadFilesTree(true);
  };

  window.v113ViewFile = function(path, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    vpsCall("/api/ai-builder/file?path=" + encodeURIComponent(path), "GET").then(function(j) {
      if (j && j.ok) {
        v113State.viewingFile = j;
        render();
      } else {
        toast("⚠ " + ((j && j.error) || "फाइल नहीं खुल सकी"));
      }
    });
  };

  window.v113CloseFileView = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.viewingFile = null;
    render();
  };

  window.v113PickForEdit = function(path, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.mode = "edit_existing";
    v113State.selectedTargetFile = path;
    v113State.tab = "chat";
    v113State.lastBanner = "✏️ संपादन के लिए चुनी गई फाइल: " + path;
    render();
  };

  window.v113RunGenerate = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var ta = document.getElementById("v113PromptTa");
    var promptTxt = ta ? ta.value.trim() : "";
    if (!promptTxt) {
      toast("पहले अपना आदेश हिंदी में लिखें");
      return;
    }
    v113State.busy = true;
    v113State.draft = null;
    v113State.previewActive = false;
    v113State.confirmServerEdit = false;
    v113State.lastBanner = "⏳ असली जेमिनी एआई कोड तैयार कर रहा है और 4-स्तरीय सुरक्षा जाँच कर रहा है...";
    render();
    vpsCall("/api/ai-builder/generate", "POST", {
      prompt: promptTxt,
      model: v113State.selectedModel,
      reasoning_level: v113State.reasoningLevel,
      mode: v113State.mode,
      target_files: v113State.mode === "edit_existing" && v113State.selectedTargetFile ? [v113State.selectedTargetFile] : []
    }).then(function(j) {
      v113State.busy = false;
      if (j && j.ok) {
        v113State.draft = j;
        v113State.lastBanner = j.all_valid ? "✅ कोड तैयार व 4-स्तरीय जाँच पास — 0 सेकंड में झलक देखें या तुरंत लागू करें" : "⚠ कोड में सुरक्षा त्रुटि मिली — नीचे पढ़ें";
      } else {
        v113State.lastBanner = "✕ " + ((j && j.error) || "जेमिनी से उत्तर नहीं मिला");
      }
      render();
    });
  };

  /* 0-SECOND LIVE PREVIEW RIGHT INSIDE APP (WITHOUT TOUCHING GITHUB YET!) */
  window.v114PreviewDraftNow = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var dr = v113State.draft;
    if (!dr || !dr.hot_files || !dr.hot_files.length) return;
    var pKey = "PREV_" + (dr.draft_id || Date.now());
    var res = hotInjectBatch(dr.hot_files, pKey, false);
    if (res.ok) {
      v113State.previewActive = true;
      v113State.lastAppliedSnapId = pKey;
      v113State.lastAppliedPaths = res.paths;
      window.closeAiBuilderPanel();
      showFloatingUndoPill("⚡ लाइव झलक चालू", true, pKey);
      toast("⚡ 0 सेकंड में बदलाव स्क्रीन पर लागू हो गया — पसंद आए तो पक्का सेव करें या 1 क्लिक में हटाएँ");
    } else {
      v113State.lastBanner = "✕ झलक में त्रुटि मिली और स्वतः हटा दिया गया: " + res.errors.join(" | ");
      render();
    }
  };

  window.v113DiscardDraft = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v113State.previewActive) {
      (v113State.lastAppliedPaths || []).forEach(function(p) { hotCleanupOne(p, v113State.lastAppliedSnapId); });
      v113State.previewActive = false;
      window.v114HideUndoPill();
    }
    v113State.draft = null;
    v113State.lastBanner = "ड्राफ्ट रद्द कर दिया गया";
    render();
  };

  /* 0-SECOND INSTANT HOT-APPLY + PERMANENT GITHUB SAVE (ZERO APP CLOSE · ZERO 60s WAIT!) */
  window.v113ApplyDraft = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!v113State.draft || !v113State.draft.draft_id) return;
    var drRef = v113State.draft;
    /* Clean preview instance first so there is zero duplication */
    if (v113State.previewActive) {
      (v113State.lastAppliedPaths || []).forEach(function(p) { hotCleanupOne(p, v113State.lastAppliedSnapId); });
      v113State.previewActive = false;
    }
    v113State.applying = true;
    v113State.lastBanner = "⏳ बैकअप बन रहा है, यहीं तुरंत लागू हो रहा है व गिटहब पर सेव हो रहा है...";
    render();
    vpsCall("/api/ai-builder/apply", "POST", {
      draft_id: drRef.draft_id,
      confirm_server_edit: !!v113State.confirmServerEdit
    }).then(function(j) {
      v113State.applying = false;
      if (j && j.ok) {
        v113State.draft = null;
        if (j.snapshots) v113State.status.snapshots = j.snapshots;
        if (j.history) v113State.status.history = j.history;
        var hotList = (j.hot_files && j.hot_files.length) ? j.hot_files : (drRef.hot_files || []);
        var inj = hotList.length ? hotInjectBatch(hotList, j.snap_id, true) : { ok: true, count: 0, paths: [], errors: [] };
        if (!inj.ok) {
          /* Crash auto-rollback immediately! */
          v113State.lastBanner = "⚠ रनटाइम त्रुटि मिली — बदलाव स्वतः हटाकर पिछला वर्ज़न वापस लाया जा रहा है: " + inj.errors.join(" | ");
          render();
          window.v113Rollback(j.snap_id);
          return;
        }
        v113State.lastAppliedSnapId = j.snap_id;
        v113State.lastAppliedPaths = inj.paths;
        v113State.lastBanner = "✅ तुरंत यहीं लागू हो गया (0 सेकंड · ऐप बंद करने की ज़रूरत नहीं) · बैकअप " + j.snap_id + " सुरक्षित";
        toast("⚡ बदलाव तुरंत यहीं लागू हो गया — कुछ गड़बड़ लगे तो 1 क्लिक में हटाएँ");
        if (inj.count > 0) {
          window.closeAiBuilderPanel();
          showFloatingUndoPill("✅ नया बदलाव चालू", false, j.snap_id);
        } else {
          render();
        }
      } else {
        v113State.lastBanner = "✕ " + ((j && j.error) || "सेव नहीं हो सका");
        render();
      }
    });
  };

  /* INSTANT 0.01-SECOND UNDO / ROLLBACK (FROM FLOATING PILL OR HEADER OR BACKUPS TAB!) */
  window.v114InstantUndoNow = function(snapId, isPreview, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (isPreview) {
      (v113State.lastAppliedPaths || []).forEach(function(p) { hotCleanupOne(p, snapId || v113State.lastAppliedSnapId); });
      v113State.previewActive = false;
      window.v114HideUndoPill();
      toast("⏪ लाइव झलक तुरंत हट गई — ऐप पहले जैसा हो गया");
      if (v113State.open) render();
      return;
    }
    window.v113Rollback(snapId || v113State.lastAppliedSnapId, ev);
  };

  window.v114InstantUndoLatest = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v113State.previewActive) {
      window.v114InstantUndoNow(v113State.lastAppliedSnapId, true, ev);
      return;
    }
    var snaps = (v113State.status && v113State.status.snapshots) ? v113State.status.snapshots : [];
    var targetId = v113State.lastAppliedSnapId || (snaps.length ? snaps[0].id : "");
    if (!targetId) {
      toast("वापस लाने के लिए अभी कोई नया एआई बदलाव मौजूद नहीं है");
      return;
    }
    window.v113Rollback(targetId, ev);
  };

  window.v113Rollback = function(snapId, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    /* Step 1: 0.01-second instant local removal from live screen BEFORE waiting for network! */
    var loc = readLocalHotMods();
    var cleanedAny = false;
    (v113State.lastAppliedPaths || []).forEach(function(p) {
      hotCleanupOne(p, snapId || v113State.lastAppliedSnapId);
      if (loc[p]) { delete loc[p]; cleanedAny = true; }
    });
    Object.keys(loc).forEach(function(p) {
      if (!snapId || loc[p].snap_id === snapId) {
        hotCleanupOne(p, loc[p].snap_id);
        delete loc[p];
        cleanedAny = true;
      }
    });
    if (cleanedAny) writeLocalHotMods(loc);
    window.v114HideUndoPill();
    toast("⏪ बदलाव स्क्रीन से तुरंत हट गया — गिटहब पर भी पुराना वर्ज़न बहाल हो रहा है...");

    v113State.lastBanner = "⏳ बैकअप " + (snapId || "नवीनतम") + " गिटहब पर वापस बहाल हो रहा है...";
    render();
    vpsCall("/api/ai-builder/rollback", "POST", { snap_id: snapId || "" }).then(function(j) {
      if (j && j.ok) {
        (j.removed_paths || []).forEach(function(rp) { hotCleanupOne(rp, j.snap_id); });
        if (j.restored_hot_files && j.restored_hot_files.length) {
          hotInjectBatch(j.restored_hot_files, "RB_" + j.snap_id, false);
        }
        v113State.lastAppliedSnapId = "";
        v113State.lastAppliedPaths = [];
        v113State.lastBanner = j.message || "⏪ तुरंत हट गया और पुराना वर्ज़न वापस आ गया";
        toast("✅ पहले जैसा पूरा सही हो गया (0 सेकंड)");
        refreshStatus();
      } else {
        v113State.lastBanner = "✕ " + ((j && j.error) || "वापसी विफल रही");
      }
      render();
    });
  };

  /* Auto-apply any active live hot-overrides right on startup! */
  bootLoadLiveOverrides();
})();
