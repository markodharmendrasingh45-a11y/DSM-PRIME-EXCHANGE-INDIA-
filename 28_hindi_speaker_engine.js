/* DSM PRIME v84 — 28: सर्वव्यापी हिंदी स्पीकर इंजन (सभी 10 विंडो + एंड्रॉयड 70ms वाचन) */
/* DSM PRIME EXCHANGE INDIA v84 — MODULAR MODULE: dsm_pro_core.js */
/* Loaded immediately at startup: Universal Hindi Speaker, All-10-Window Expand, All-Device Layout,
   Royal Founder/Officer/Tax/Signature/GPMUF Card, AI Memory Passport, Project Map, Live Replay Intel Arena,
   4-Stage Pipeline & 4-Mode Separate History Center — ZERO features removed! */
(function() {
    /* 3. UNIVERSAL HINDI SPEAKER ENGINE (v83 — 100% WORKING ON ALL 10 WINDOWS & ANDROID CHROME PWA!) */
    var v76ActiveSpkBtn = null;
    var v83SpeechTimer = null;
    var v83SpeechQueue = [];
    var v83VoicesReady = [];
    var V98_MUTE_KEY = "dsm_v98_master_voice_mute_v1";

    window.v98IsVoiceMuted = function() {
      try {
        return !!(window.__dsmLS && window.__dsmLS.getItem(V98_MUTE_KEY) === "1");
      } catch (e) { return false; }
    };

    window.v98SyncMasterMuteBtn = function() {
      var btn = document.getElementById("v98MasterMuteBtn");
      if (!btn) return;
      var muted = window.v98IsVoiceMuted();
      btn.style.borderColor = muted ? "#FF4D6A" : "#00FFAA";
      btn.style.background = muted ? "rgba(255,77,106,0.18)" : "rgba(0,255,170,0.12)";
      var ico = btn.querySelector(".v98-mute-ico");
      var lbl = btn.querySelector(".patti-mini-lbl");
      if (ico) ico.textContent = muted ? "🔇" : "🔊";
      if (lbl) {
        lbl.textContent = muted ? "शांत" : "बोल:ON";
        lbl.style.color = muted ? "#FF6B85" : "#00FFAA";
      }
      btn.title = muted ? "आवाज़ अभी बंद है — चालू करने हेतु 1 टैप करें" : "आवाज़ चालू है — सफ़र/मीटिंग में तुरंत शांत करने हेतु 1 टैप करें";
    };

    window.v98ToggleMasterVoiceMute = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var nextMuted = !window.v98IsVoiceMuted();
      try { if (window.__dsmLS) window.__dsmLS.setItem(V98_MUTE_KEY, nextMuted ? "1" : "0"); } catch (e) {}
      if (nextMuted) {
        if (typeof window.dsmStopSpeech === "function") window.dsmStopSpeech();
        if (typeof stopNewsSpeech === "function") { try { stopNewsSpeech(); } catch (e) {} }
      }
      window.v98SyncMasterMuteBtn();
      if (typeof window.showSmartToast === "function") {
        window.showSmartToast(nextMuted ? "🔇 मास्टर आवाज़ बंद (शांत मोड) — अब ऐप खुद कुछ नहीं बोलेगा" : "🔊 मास्टर आवाज़ चालू — हिंदी स्पीकर व अलर्ट आवाज़ सक्रिय");
      }
    };

    function v83RefreshVoices() {
      try {
        if ("speechSynthesis" in window && window.speechSynthesis.getVoices) {
          v83VoicesReady = window.speechSynthesis.getVoices() || [];
        }
      } catch (e) {}
    }
    v83RefreshVoices();
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.onvoiceschanged = v83RefreshVoices;
      }
    } catch (e) {}

    function v76CleanSpeechText(raw) {
      return String(raw || "")
        .replace(/[🔊⏹✓✕▲▼⚡🛡️🏦🔄🚀⏪↻📊💼🔌📈📉🎛️⚙️⚙🗑↩✏️🧽●○🔒🔓📡⏰🧪🔗🗺️🪪📑📜🧠✨📷📥💾🔭💰]/g, " ")
        .replace(/₹/g, " रुपये ")
        .replace(/\$/g, " डॉलर ")
        .replace(/%/g, " प्रतिशत ")
        .replace(/ETHUSD/gi, " एथेरियम फ्यूचर्स ")
        .replace(/BTCUSD/gi, " बिटकॉइन फ्यूचर्स ")
        .replace(/XAUTUSD/gi, " सोना कॉन्ट्रैक्ट ")
        .replace(/DSMAUTOSP/gi, " डी एस एम ऑटो एस पी ")
        .replace(/GPMUF/gi, " जी पी एम यू एफ ")
        .replace(/VPS/gi, " वी पी एस ")
        .replace(/GST/gi, " जी एस टी ")
        .replace(/ITR-3/gi, " आई टी आर तीन ")
        .replace(/UPNL/gi, " लाइव लाभ हानि ")
        .replace(/ADX/gi, " ए डी एक्स ")
        .replace(/ROI/gi, " रिटर्न ")
        .replace(/SL/g, " स्टॉप लॉस ")
        .replace(/TP/g, " टारगेट ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function v83ChunkText(str, maxLen) {
      var lim = maxLen || 220;
      var parts = String(str || "").split(/[।.!?\n·]+/);
      var out = [], cur = "";
      for (var i = 0; i < parts.length; i++) {
        var seg = (parts[i] || "").trim();
        if (!seg) continue;
        if ((cur + " " + seg).trim().length <= lim) {
          cur = (cur ? (cur + " " + seg) : seg);
        } else {
          if (cur) out.push(cur);
          if (seg.length > lim) {
            for (var j = 0; j < seg.length; j += lim) out.push(seg.slice(j, j + lim));
            cur = "";
          } else {
            cur = seg;
          }
        }
      }
      if (cur) out.push(cur);
      return out;
    }

    window.dsmStopSpeech = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (v83SpeechTimer) { clearTimeout(v83SpeechTimer); v83SpeechTimer = null; }
      v83SpeechQueue = [];
      if (typeof window.v92StopAudio === "function") { try { window.v92StopAudio(); } catch (e) {} }
      try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
      if (v76ActiveSpkBtn) {
        v76ActiveSpkBtn.classList.remove("speaking");
        v76ActiveSpkBtn.textContent = "🔊";
        v76ActiveSpkBtn = null;
      }
      var pill = document.getElementById("v76SpeechPill");
      if (pill) pill.classList.remove("open");
    };

    function v83PickHindiVoice() {
      v83RefreshVoices();
      var list = v83VoicesReady || [];
      return list.find(function(v) { return (v.lang || "").toLowerCase() === "hi-in"; })
        || list.find(function(v) { return (v.lang || "").toLowerCase().indexOf("hi") === 0; })
        || list.find(function(v) { return (v.lang || "").toLowerCase().indexOf("in") !== -1; })
        || null;
    }

    function v83SpeakNextChunk() {
      if (!v83SpeechQueue.length) {
        window.dsmStopSpeech();
        return;
      }
      var seg = v83SpeechQueue.shift();
      try {
        var utt = new SpeechSynthesisUtterance(seg);
        utt.lang = "hi-IN";
        var _v92p = (typeof window.v92GetLocalSpeechParams === "function") ? window.v92GetLocalSpeechParams() : { rate: 0.98, pitch: 1.0 };
        utt.rate = _v92p.rate;
        utt.pitch = _v92p.pitch;
        var hv = v83PickHindiVoice();
        if (hv) utt.voice = hv;
        utt.onend = function() {
          if (v83SpeechQueue.length) v83SpeakNextChunk();
          else window.dsmStopSpeech();
        };
        utt.onerror = function() {
          if (v83SpeechQueue.length) v83SpeakNextChunk();
          else window.dsmStopSpeech();
        };
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        window.speechSynthesis.speak(utt);
      } catch (e) {
        window.dsmStopSpeech();
      }
    }

    window.dsmSpeakText = function(text, btnEl) {
      if (typeof window.v98IsVoiceMuted === "function" && window.v98IsVoiceMuted()) {
        window.dsmStopSpeech();
        if (btnEl && typeof window.showSmartToast === "function") {
          window.showSmartToast("🔇 मास्टर आवाज़ शांत है — सुनने हेतु बाईं पट्टी पर 🔇 बटन दबाएँ");
        }
        return;
      }
      if (!("speechSynthesis" in window)) {
        if (typeof window.showSmartToast === "function") window.showSmartToast("इस ब्राउज़र में आवाज़ सुविधा उपलब्ध नहीं है");
        return;
      }
      var wasSame = (btnEl && v76ActiveSpkBtn === btnEl);
      window.dsmStopSpeech();
      if (wasSame) return;

      var clean = v76CleanSpeechText(text);
      if (!clean) {
        if (typeof window.showSmartToast === "function") window.showSmartToast("इस सेक्शन में पढ़ने योग्य पाठ नहीं मिला");
        return;
      }
      if (clean.length > 3600) clean = clean.slice(0, 3600);

      v83SpeechQueue = v83ChunkText(clean, 220);
      if (btnEl) {
        v76ActiveSpkBtn = btnEl;
        btnEl.classList.add("speaking");
        btnEl.textContent = "⏹";
      }
      var pill = document.getElementById("v76SpeechPill");
      if (pill) pill.classList.add("open");

      /* v92 Studio Voice Studio Integration with automatic 3-layer failsafe -> Local OS Hindi Voice! */
      if (typeof window.v92SpeakWithStudio === "function") {
        window.v92SpeakWithStudio(
          clean,
          btnEl,
          function() { window.dsmStopSpeech(); },
          function(errReason) {
            /* v128 Continuous Voice Guarantee: if VPS/network is offline, seamlessly finish with local Hindi voice so speaker NEVER goes dead! */
            if ("speechSynthesis" in window && clean) {
              v83SpeechQueue = v83ChunkText(clean, 220);
              v83SpeechTimer = setTimeout(function() { v83SpeechTimer = null; v83SpeakNextChunk(); }, 70);
            } else {
              window.dsmStopSpeech();
              if (typeof window.showSmartToast === "function") {
                window.showSmartToast("⚠ " + (errReason || "आवाज़ अभी व्यस्त है — दोबारा दबाएँ"));
              }
            }
          }
        );
        return;
      }
      /* Android Chrome PWA critical fix: wait 70ms after cancel() before speak() so OS TTS never silently drops audio! */
      v83SpeechTimer = setTimeout(function() {
        v83SpeechTimer = null;
        v83SpeakNextChunk();
      }, 70);
    };

    window.dsmSpeakCard = function(btnEl, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!btnEl) return;
      var card = btnEl.closest(".v15-card, .bk-card, .at-card, .wl-card, .nw-card, .rb-card, .v80-rpl-arena, .v81-pipe-card, .v79-map-hero, .lsc-sec, .v77-exec-card, #dsmBankDrawer, #calcPanel, .v15-warn, .v15-note") || btnEl.parentElement;
      if (!card) return;
      /* Use textContent on detached clone (innerText returns empty on detached DOM in Chrome!) */
      var clone = card.cloneNode(true);
      var rm = clone.querySelectorAll("button, input, select, textarea, script, style, svg");
      for (var i = 0; i < rm.length; i++) rm[i].remove();
      var txt = (clone.textContent || "").trim();
      if (!txt) txt = (card.innerText || card.textContent || "").trim();
      window.dsmSpeakText(txt, btnEl);
    };

    /* Match EVERY REAL header class across ALL 10 windows! */
    var V76_HDR_SELECTOR = ".v15-ctitle, .bk-card-hd, .at-card-lbl, .lsc-sec-hd, .nw-card-head, .v80-rpl-hd, .wl-sub-head, .bnk-head, .calc-head-l, .rb-head-l, .wl-card > .wl-row-between:first-child";
    window.v76AttachAllSpeakers = function(rootEl) {
      var scope = rootEl || document;
      var hdrs = scope.querySelectorAll(V76_HDR_SELECTOR);
      for (var i = 0; i < hdrs.length; i++) {
        var h = hdrs[i];
        if (!h || h.querySelector(".v76-spk-btn")) continue;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "v76-spk-btn";
        b.title = "इस सेक्शन को हिंदी में सुनें";
        b.setAttribute("aria-label", "सुनें");
        b.textContent = "🔊";
        b.onclick = function(ev) { window.dsmSpeakCard(this, ev); };
        h.appendChild(b);
      }
    };

    var _v76ObsTimer = null;
    var _v85SpkMo = null;
    var _v85SpkTargets = [
      "dsmV15HubOverlay", "brokerBody", "autoTradeBody", "walletBody",
      "newsBody", "logoShowcaseOverlay", "rbBody", "dsmBankBody", "calcPanel", "optChainPanel"
    ];
    function v85ReconnectSpkMo() {
      if (!_v85SpkMo) return;
      _v85SpkTargets.forEach(function(id) {
        var el = document.getElementById(id);
        if (el) _v85SpkMo.observe(el, { childList: true, subtree: true });
      });
    }
    var _origAttachSpk = window.v76AttachAllSpeakers;
    window.v76AttachAllSpeakers = function(rootEl) {
      /* v85 Anti-Heartbeat: disconnect observer while attaching so it NEVER self-triggers! */
      if (_v85SpkMo) try { _v85SpkMo.disconnect(); } catch (e) {}
      try { _origAttachSpk(rootEl); } catch (e) {}
      v85ReconnectSpkMo();
    };
    function v76ScheduleSpeakerAttach() {
      if (_v76ObsTimer) return;
      _v76ObsTimer = setTimeout(function() {
        _v76ObsTimer = null;
        window.v76AttachAllSpeakers(document);
      }, 45);
    }

    setTimeout(function() {
      if (typeof window.v76ShowSpecTab === "function") window.v76ShowSpecTab("eth");
      try {
        _v85SpkMo = new MutationObserver(v76ScheduleSpeakerAttach);
        window.v76AttachAllSpeakers(document);
      } catch (e) {}
    }, 300);
      setTimeout(function() { if (typeof window.v98SyncMasterMuteBtn === 'function') window.v98SyncMasterMuteBtn(); }, 250);
})();