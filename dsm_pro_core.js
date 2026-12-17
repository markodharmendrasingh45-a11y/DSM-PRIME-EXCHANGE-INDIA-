/* DSM PRIME EXCHANGE INDIA v83 — EAGER MODULE: dsm_pro_core.js */
/* Loaded immediately at startup: Universal Hindi Speaker, All-10-Window Expand, All-Device Layout,
   Royal Founder/Officer/Tax/Signature/GPMUF Card, AI Memory Passport, Project Map, Live Replay Intel Arena,
   4-Stage Pipeline & 4-Mode Separate History Center — ZERO features removed! */
(function() {
    /* 3. UNIVERSAL HINDI SPEAKER ENGINE (v83 — 100% WORKING ON ALL 10 WINDOWS & ANDROID CHROME PWA!) */
    var v76ActiveSpkBtn = null;
    var v83SpeechTimer = null;
    var v83SpeechQueue = [];
    var v83VoicesReady = [];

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
        utt.rate = 0.98;
        utt.pitch = 1.0;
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
      if (clean.length > 1600) clean = clean.slice(0, 1600);

      v83SpeechQueue = v83ChunkText(clean, 220);
      if (btnEl) {
        v76ActiveSpkBtn = btnEl;
        btnEl.classList.add("speaking");
        btnEl.textContent = "⏹";
      }
      var pill = document.getElementById("v76SpeechPill");
      if (pill) pill.classList.add("open");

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
    function v76ScheduleSpeakerAttach() {
      if (_v76ObsTimer) return;
      _v76ObsTimer = setTimeout(function() {
        _v76ObsTimer = null;
        window.v76AttachAllSpeakers(document);
      }, 140);
    }

    setTimeout(function() {
      if (typeof window.v76ShowSpecTab === "function") window.v76ShowSpecTab("eth");
      window.v76AttachAllSpeakers(document);
      try {
        var targets = [
          "dsmV15HubOverlay", "brokerBody", "autoTradeBody", "walletBody",
          "newsBody", "logoShowcaseOverlay", "rbBody", "dsmBankBody", "calcPanel", "optChainPanel"
        ];
        var mo = new MutationObserver(v76ScheduleSpeakerAttach);
        targets.forEach(function(id) {
          var el = document.getElementById(id);
          if (el) mo.observe(el, { childList: true, subtree: true });
        });
      } catch (e) {}
    }, 350);
  })();


  /* ================= v77 ALL-WINDOW EXPAND + ALL-DEVICE LAYOUT + FOUNDER/OFFICER/TAX HD CARD ================= */
  (function() {
    var V77_PHOTO_KEY = "dsm_v77_founder_photo_v1";
    var v77CardData = null;
    var v77DeviceLabel = "मोबाइल";

    function v77Inr(n) {
      var num = Number(n) || 0;
      return (num < 0 ? "-" : "") + "₹" + Math.abs(Math.round(num)).toLocaleString("en-IN");
    }

    function v77GetVps() {
      var base = "", tok = "DSM2026";
      try {
        if (typeof brokerState !== "undefined" && brokerState && brokerState.url) {
          base = String(brokerState.url).trim().replace(/\/+$/, "");
          if (brokerState.token) tok = String(brokerState.token).trim();
        }
      } catch (e) {}
      if (!base) {
        try {
          var sBk = JSON.parse(window.__dsmLS.getItem("dsm_broker_pro_v59") || "null");
          if (sBk && sBk.url && String(sBk.url).indexOf("github.io") === -1) {
            base = String(sBk.url).trim().replace(/\/+$/, "");
            if (sBk.token) tok = String(sBk.token).trim();
          }
        } catch (e) {}
      }
      return { base: base, tok: tok };
    }

    /* 1. Universal Expand / Fullscreen Toggle for ALL Side Windows & Modals */
    window.v77ToggleWinFull = function(panelId, btnId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var el = document.getElementById(panelId);
      if (!el) return;
      var isFull = !el.classList.contains("fullscreen");
      el.classList.toggle("fullscreen", isFull);
      var btn = document.getElementById(btnId);
      if (btn) {
        btn.classList.toggle("is-full", isFull);
        if (panelId === "dsmV15HubOverlay") btn.textContent = isFull ? "⤡ छोटा" : "⤢ बड़ा";
        else btn.textContent = isFull ? "⤡" : "⤢";
      }
      v77SyncDesktopSplit();
      setTimeout(function() { if (typeof resize === "function") try { resize(); } catch (e) {} }, 80);
    };

    /* 2. All-Device Adaptive Profile Classifier + PC/Curved Side-by-Side Split Engine */
    var V77_SIDE_IDS = [
      "brokerPanel", "walletPanel", "autoTradePanel", "optChainPanel",
      "calcPanel", "newsPanel", "rplBotPanel", "dsmBankDrawer", "dsmV15HubOverlay"
    ];

    function v77IsWinVisibleAndDocked(id) {
      var el = document.getElementById(id);
      if (!el || el.classList.contains("fullscreen")) return false;
      if (id === "dsmV15HubOverlay") return el.classList.contains("open");
      var bd = el.parentElement;
      if (bd && bd.id && bd.id.indexOf("Backdrop") !== -1) return bd.classList.contains("open");
      if (el.classList.contains("open")) return true;
      try {
        var cs = window.getComputedStyle(el);
        return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity || 1) > 0.1;
      } catch (e) { return false; }
    }

    window.v77SyncDesktopSplit = function() {
      var b = document.body;
      if (!b) return;
      var isDeskLike = b.classList.contains("dev-desktop") || b.classList.contains("dev-curved") || b.classList.contains("dev-tv");
      var anyDocked = false;
      if (isDeskLike) {
        for (var i = 0; i < V77_SIDE_IDS.length; i++) {
          if (v77IsWinVisibleAndDocked(V77_SIDE_IDS[i])) { anyDocked = true; break; }
        }
      }
      var prev = b.classList.contains("v77-desk-dock");
      b.classList.toggle("v77-desk-dock", anyDocked);
      if (prev !== anyDocked && typeof resize === "function") {
        setTimeout(function() { try { resize(); } catch (e) {} }, 60);
      }
    };

    window.v77ApplyDeviceLayout = function() {
      var b = document.body;
      if (!b) return;
      var w = window.innerWidth || 360;
      var h = window.innerHeight || 640;
      var ratio = w / Math.max(1, h);
      b.classList.remove("dev-mobile-port", "dev-mobile-land", "dev-desktop", "dev-curved", "dev-tv");
      if (w >= 3000 || (w >= 2560 && h >= 1400)) {
        b.classList.add("dev-tv");
        v77DeviceLabel = "बड़ा 4K टीवी (" + w + "×" + h + ")";
      } else if ((w >= 1920 && ratio >= 2.15) || w >= 2200) {
        b.classList.add("dev-curved");
        v77DeviceLabel = "कर्व्ड / अल्ट्रावाइड मॉनिटर (" + w + "×" + h + ")";
      } else if (w >= 1024 && h >= 520) {
        b.classList.add("dev-desktop");
        v77DeviceLabel = "पीसी डेस्कटॉप (" + w + "×" + h + ")";
      } else if (w > h) {
        b.classList.add("dev-mobile-land");
        v77DeviceLabel = "आड़ा मोबाइल (" + w + "×" + h + ")";
      } else {
        b.classList.add("dev-mobile-port");
        v77DeviceLabel = "खड़ा मोबाइल (" + w + "×" + h + ")";
      }
      v77SyncDesktopSplit();
    };

    /* 3. Royal Founder, Officer (DSMAUTOSP) & Live Tax Executive Card */
    function v77GetAvatarSrc() {
      try {
        var saved = window.__dsmLS.getItem(V77_PHOTO_KEY);
        if (saved && saved.indexOf("data:image/") === 0) return saved;
      } catch (e) {}
      var logoEl = document.getElementById("logoShowcaseImg");
      if (logoEl && logoEl.src) return logoEl.src;
      return "./icon-192.png?v=83";
    }

    function v77PaintExecCard(rep) {
      v77CardData = rep || v77CardData;
      var av = document.getElementById("v77ExecAvatar");
      if (av) av.src = v77GetAvatarSrc();

      var dutyEl = document.getElementById("v77EcDutyVal");
      var vpsEl = document.getElementById("v77EcVpsBadge");
      var mc = (typeof window.dsmMasterCfg !== "undefined" && window.dsmMasterCfg) ? window.dsmMasterCfg : null;
      if (dutyEl && mc) {
        var coinTxt = mc.coin === "BTC" ? "बिटकॉइन" : "एथेरियम";
        var mktTxt = mc.trade_mode === "options_only" ? "ऑप्शंस" : (mc.trade_mode === "both" ? "फ्यूचर्स+ऑप्शंस" : "फ्यूचर्स");
        dutyEl.textContent = coinTxt + " " + mktTxt + " · " + (mc.tf || "5m") + " · " + (mc.fixed_lots || 1) + " लॉट";
      }
      if (vpsEl) {
        var connected = !!(typeof brokerState !== "undefined" && brokerState && brokerState.connected);
        vpsEl.textContent = connected ? "● मुंबई वीपीएस 24x7 लाइव" : "● डीएसएम प्राइम प्रो";
      }

      var fySel = document.getElementById("v77CardFySel");
      var fyVal = fySel ? fySel.value : "ALL";
      var perLbl = document.getElementById("v77EcPeriodLbl");
      if (perLbl) {
        if (rep && rep.first_date && fyVal === "ALL") perLbl.textContent = rep.first_date + " से " + rep.last_date;
        else perLbl.textContent = fyVal === "ALL" ? "2024 से आज तक" : ("वित्त वर्ष " + fyVal);
      }

      var L = (rep && rep.ledger) || {};
      var ns = (rep && rep.regimes && rep.regimes.non_speculative) || {};
      var setT = function(id, txt, cls) {
        var e = document.getElementById(id);
        if (e) { e.textContent = txt; if (cls !== undefined) e.className = cls; }
      };
      setT("v77EcDep", "+" + v77Inr(L.deposit_inr || 0));
      setT("v77EcWdr", "-" + v77Inr(L.withdrawal_inr || 0));
      setT("v77EcGp", "+" + v77Inr(L.gross_profit_inr || 0));
      setT("v77EcGl", "-" + v77Inr(L.gross_loss_inr || 0));
      setT("v77EcFees", v77Inr(L.comm_total_inr || 0));
      setT("v77EcLiq", v77Inr((L.liq_total_inr || 0) - (L.funding_net_inr || 0)));
      setT("v77EcTurn", v77Inr(L.turnover_inr || 0));
      var netV = Number(L.net_trading_inr || 0);
      setT("v77EcNet", (netV >= 0 ? "+" : "") + v77Inr(netV), "v " + (netV >= 0 ? "up" : "dn"));
      setT("v77EcTax", v77Inr(ns.total_tax || 0));
      setT("v77EcLossCf", v77Inr(ns.loss_cf_inr || 0));

      var metaEl = document.getElementById("v77EcMetaLine");
      if (metaEl) {
        var cnt = (rep && rep.total_db_rows) ? rep.total_db_rows : "--";
        metaEl.textContent = "सत्यापित रिकॉर्ड: " + cnt + " · " + v77DeviceLabel + " · मुख्य अफसर: डीएसएमऑटोएसपी";
      }
    }

    window.v77RefreshExecCard = function(notify) {
      v77PaintExecCard(v77CardData);
      var fy = (document.getElementById("v77CardFySel") && document.getElementById("v77CardFySel").value) || "ALL";
      var c = v77GetVps();
      var url = (c.base ? (c.base + "/api/tax-report") : "/api/tax-report") + "?fy=" + encodeURIComponent(fy) + "&source=all";
      var hdrs = {};
      if (c.tok) hdrs["X-Bridge-Token"] = c.tok;
      var pinTok = window.__dsmLS.getItem("dsm_v15_token") || "";
      if (pinTok) hdrs["X-DSM-Token"] = pinTok;
      fetch(url, { headers: hdrs, cache: "no-store" })
        .then(function(r) { return r.ok ? r.json() : null; })
        .then(function(d) {
          if (d && d.ok) {
            v77PaintExecCard(d);
            if (notify && typeof window.showSmartToast === "function") window.showSmartToast("✅ प्रोफेशनल कार्ड ताज़ा हो गया");
          }
        }).catch(function() {});
    };

    window.v77HandlePhotoUpload = function(ev) {
      var f = ev && ev.target && ev.target.files && ev.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function(e) {
        var img = new Image();
        img.onload = function() {
          var cv = document.createElement("canvas");
          cv.width = 256; cv.height = 256;
          var cx = cv.getContext("2d");
          var s = Math.min(img.width, img.height);
          cx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
          try {
            var dataUrl = cv.toDataURL("image/jpeg", 0.85);
            window.__dsmLS.setItem(V77_PHOTO_KEY, dataUrl);
            v77PaintExecCard(v77CardData);
            if (typeof window.showSmartToast === "function") window.showSmartToast("✅ कार्ड पर आपकी फोटो सेव हो गई");
          } catch (err) {}
        };
        img.src = e.target.result;
      };
      rd.readAsDataURL(f);
    };

    window.v77OpenExecCardFromTax = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.closeDsmV15Hub === "function") window.closeDsmV15Hub();
      var taxFy = document.getElementById("v15TaxFy");
      var cardFy = document.getElementById("v77CardFySel");
      if (taxFy && cardFy) cardFy.value = taxFy.value;
      if (typeof window.openLogoShowcase === "function") window.openLogoShowcase(ev);
      else {
        var ov = document.getElementById("logoShowcaseOverlay");
        if (ov) ov.classList.add("open");
      }
      setTimeout(function() {
        if (typeof window.setLogoModalTab === "function") window.setLogoModalTab("card");
        window.v77RefreshExecCard(false);
      }, 60);
    };

    window.v77OpenTaxFromCard = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.closeLogoShowcase === "function") window.closeLogoShowcase();
      var goTax = function() {
        if (typeof window.openDsmV15Hub === "function") window.openDsmV15Hub(ev);
        setTimeout(function() {
          var btns = document.querySelectorAll(".v15-tbtn");
          if (typeof window.v15OpenTab === "function") window.v15OpenTab("tax", btns[3] || null);
        }, 120);
      };
      if (typeof window.v15OpenTab !== "function" && typeof window.v71LazyLoadScript === "function") {
        window.v71LazyLoadScript("./tax_14tf_vps.js?v=83").then(goTax).catch(goTax);
      } else {
        goTax();
      }
    };

    window.v77SpeakExecCard = function(btn, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var card = document.getElementById("v77ExecCardView");
      if (!card || typeof window.dsmSpeakText !== "function") return;
      window.dsmSpeakText(card.innerText || card.textContent || "", btn);
    };

    /* 4. 1-Click 1200x760 HD Royal Gold & Black Executive Card PNG Downloader */
    window.v77DownloadHdCard = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var cv = document.createElement("canvas");
      cv.width = 1200;
      cv.height = 880;
      var ctx = cv.getContext("2d");

      // Deep AMOLED background with royal gold ambient glow
      var bg = ctx.createLinearGradient(0, 0, 1200, 880);
      bg.addColorStop(0, "#0A0E1B");
      bg.addColorStop(0.5, "#03050B");
      bg.addColorStop(1, "#0B0904");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1200, 880);

      var glow = ctx.createRadialGradient(180, 120, 20, 180, 120, 420);
      glow.addColorStop(0, "rgba(255, 215, 0, 0.16)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1200, 880);

      // Outer & inner royal gold border
      ctx.strokeStyle = "#D4AF37";
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, 1160, 840);
      ctx.strokeStyle = "rgba(255, 224, 71, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(32, 32, 1136, 816);

      function finishCard(avatarImg) {
        // Circular avatar
        ctx.save();
        ctx.beginPath();
        ctx.arc(135, 130, 68, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        if (avatarImg) ctx.drawImage(avatarImg, 67, 62, 136, 136);
        else { ctx.fillStyle = "#111827"; ctx.fillRect(67, 62, 136, 136); }
        ctx.restore();
        ctx.beginPath();
        ctx.arc(135, 130, 70, 0, Math.PI * 2);
        ctx.strokeStyle = "#FFE047";
        ctx.lineWidth = 4;
        ctx.stroke();

        // Name, Founder Title, Company & Platform
        ctx.fillStyle = "#FFE047";
        ctx.font = "bold 20px sans-serif";
        ctx.fillText("संस्थापक · प्रमाणित ट्रेडिंग एवं टैक्स पहचान कार्ड", 232, 88);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 42px sans-serif";
        ctx.fillText("धर्मेंद्र सिंह मार्को", 232, 140);

        ctx.fillStyle = "#E2E8F0";
        ctx.font = "bold 22px sans-serif";
        ctx.fillText("डीएस मार्को आरबीएमटीएच5एस कंपनी  ·  डीएसएम प्राइम एक्सचेंज इंडिया", 232, 178);

        // Officer DSMAUTOSP Banner
        ctx.fillStyle = "rgba(0, 255, 170, 0.10)";
        ctx.fillRect(58, 224, 1084, 82);
        ctx.strokeStyle = "rgba(0, 255, 170, 0.55)";
        ctx.lineWidth = 2;
        ctx.strokeRect(58, 224, 1084, 82);

        ctx.fillStyle = "#94A3B8";
        ctx.font = "bold 17px sans-serif";
        ctx.fillText("मुख्य 24x7 ऑटो-ट्रेडिंग अफसर", 82, 253);
        ctx.fillStyle = "#00FFAA";
        ctx.font = "bold 28px sans-serif";
        ctx.fillText("डीएसएमऑटोएसपी (24x7 मुंबई वीपीएस लाइव)", 82, 290);

        var dutyTxt = (document.getElementById("v77EcDutyVal") && document.getElementById("v77EcDutyVal").textContent) || "एथेरियम फ्यूचर्स · 5 मिनट · 1 लॉट";
        var perTxt = (document.getElementById("v77EcPeriodLbl") && document.getElementById("v77EcPeriodLbl").textContent) || "2024 से आज तक";
        ctx.textAlign = "right";
        ctx.fillStyle = "#94A3B8";
        ctx.font = "bold 17px sans-serif";
        ctx.fillText("सक्रिय ड्यूटी · अवधि: " + perTxt, 1118, 253);
        ctx.fillStyle = "#FFE047";
        ctx.font = "bold 22px sans-serif";
        ctx.fillText(dutyTxt, 1118, 288);
        ctx.textAlign = "left";

        // 8 KPI Boxes (4x2 grid)
        var getT = function(id) { var e = document.getElementById(id); return e ? e.textContent : "₹0"; };
        var kpis = [
          ["कुल जमा (₹0 शुल्क)", getT("v77EcDep"), "#00FFAA"],
          ["कुल निकासी (₹0 शुल्क)", getT("v77EcWdr"), "#FFFFFF"],
          ["सकल मुनाफा", getT("v77EcGp"), "#00FFAA"],
          ["सकल नुकसान (ग्रॉस लॉस)", getT("v77EcGl"), "#FF4D6A"],
          ["असली कमीशन + 18% जीएसटी", getT("v77EcFees"), "#FFB300"],
          ["लिक्विडेशन + फंडिंग", getT("v77EcLiq"), "#CBD5E1"],
          ["कुल टर्नओवर (आईटीआर-3)", getT("v77EcTurn"), "#38BDF8"],
          ["अंतिम शुद्ध परिणाम", getT("v77EcNet"), getT("v77EcNet").indexOf("-") === 0 ? "#FF4D6A" : "#00FFAA"]
        ];
        for (var i = 0; i < kpis.length; i++) {
          var col = i % 4, row = Math.floor(i / 4);
          var x = 58 + col * 276, y = 332 + row * 124;
          ctx.fillStyle = "#060A14";
          ctx.fillRect(x, y, 258, 106);
          ctx.strokeStyle = "#1E293B";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, 258, 106);
          ctx.fillStyle = "#94A3B8";
          ctx.font = "bold 16px sans-serif";
          ctx.fillText(kpis[i][0], x + 16, y + 36);
          ctx.fillStyle = kpis[i][2];
          ctx.font = "bold 28px sans-serif";
          ctx.fillText(kpis[i][1], x + 16, y + 80);
        }

        // Bottom Tax & Carry-Forward Strip
        ctx.fillStyle = "rgba(255, 224, 71, 0.10)";
        ctx.fillRect(58, 592, 1084, 86);
        ctx.strokeStyle = "rgba(255, 224, 71, 0.5)";
        ctx.lineWidth = 2;
        ctx.strokeRect(58, 592, 1084, 86);

        ctx.fillStyle = "#CBD5E1";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText("अनुमानित देय टैक्स (नॉन-स्पेक्युलेटिव · आईटीआर-3)", 82, 624);
        ctx.fillStyle = "#00FFAA";
        ctx.font = "bold 30px sans-serif";
        ctx.fillText(getT("v77EcTax"), 82, 662);

        ctx.textAlign = "right";
        ctx.fillStyle = "#CBD5E1";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText("आगे ले जाने योग्य नुकसान (8 वर्ष नियम)", 1118, 624);
        ctx.fillStyle = "#FFE047";
        ctx.font = "bold 28px sans-serif";
        ctx.fillText(getT("v77EcLossCf"), 1118, 662);

        // v78 Dual Signature & Co-Builder Seal Row (y = 696..804)
        function drawSignaturesAndSave(signImg) {
          // Left: Founder Signature Box
          ctx.fillStyle = "rgba(3, 6, 14, 0.92)";
          ctx.fillRect(58, 696, 530, 110);
          ctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
          ctx.lineWidth = 1.8;
          ctx.strokeRect(58, 696, 530, 110);

          if (signImg && signImg.width > 0) {
            var maxW = 240, maxH = 62;
            var sc = Math.min(maxW / signImg.width, maxH / signImg.height);
            var dw = signImg.width * sc, dh = signImg.height * sc;
            ctx.drawImage(signImg, 58 + (530 - dw) / 2, 703 + (62 - dh) / 2, dw, dh);
          }
          ctx.beginPath();
          ctx.moveTo(118, 773);
          ctx.lineTo(528, 773);
          ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.textAlign = "center";
          ctx.fillStyle = "#FFE047";
          ctx.font = "bold 15px sans-serif";
          ctx.fillText("संस्थापक हस्ताक्षर  ·  धर्मेंद्र सिंह मार्को", 323, 795);

          // Right: GPMUF AI Co-Builder Digital Seal Box
          ctx.fillStyle = "rgba(0, 229, 255, 0.08)";
          ctx.fillRect(612, 696, 530, 110);
          ctx.strokeStyle = "rgba(0, 229, 255, 0.55)";
          ctx.lineWidth = 1.8;
          ctx.strokeRect(612, 696, 530, 110);

          ctx.fillStyle = "#00FFAA";
          ctx.font = "bold 30px monospace";
          ctx.fillText("G P M U F", 877, 738);
          ctx.fillStyle = "#7CE8FF";
          ctx.font = "bold 16px sans-serif";
          ctx.fillText("GEMINI PRO MAX ULTRA FUTURE", 877, 766);
          ctx.fillStyle = "#CBD5E1";
          ctx.font = "bold 14px sans-serif";
          ctx.fillText("एआई सह-निर्माता  ·  डिजिटल मोहर", 877, 793);

          // Bottom Footer Stamp
          ctx.fillStyle = "#94A3B8";
          ctx.font = "bold 14px sans-serif";
          ctx.fillText("डीएसएम प्राइम एक्सचेंज इंडिया  ·  सत्यापित डेल्टा एक्सचेंज इंडिया वॉलेट लेज़र  ·  " + new Date().toLocaleDateString("hi-IN"), 600, 836);

          var a = document.createElement("a");
          a.href = cv.toDataURL("image/png");
          a.download = "DSM_Dharmendra_Singh_Marko_Signed_Card.png";
          a.click();
          if (typeof window.showSmartToast === "function") window.showSmartToast("📥 हस्ताक्षर व मोहर सहित एचडी कार्ड डाउनलोड हुआ!");
        }

        var sIm = new Image();
        sIm.crossOrigin = "anonymous";
        sIm.onload = function() { drawSignaturesAndSave(sIm); };
        sIm.onerror = function() { drawSignaturesAndSave(null); };
        sIm.src = (typeof window.v78GetFounderSignSrc === "function") ? window.v78GetFounderSignSrc() : "./founder_sign.png?v=83";
      }

      var im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = function() { finishCard(im); };
      im.onerror = function() { finishCard(null); };
      im.src = v77GetAvatarSrc();
    };

    // Watch window visibility & device resize cleanly
    window.addEventListener("resize", v77ApplyDeviceLayout);
    window.addEventListener("orientationchange", function() { setTimeout(v77ApplyDeviceLayout, 180); });
    setTimeout(function() {
      v77ApplyDeviceLayout();
      v77PaintExecCard(null);
      // Sync desktop side-by-side split whenever a panel opens/closes
      try {
        var watchIds = ["brokerBackdrop","walletBackdrop","autoTradeBackdrop","optChainBackdrop","calcBackdrop","newsBackdrop","rplBotBackdrop","dsmBankBackdrop","dsmV15HubOverlay"];
        var mo = new MutationObserver(function() { v77SyncDesktopSplit(); });
        watchIds.forEach(function(id) {
          var el = document.getElementById(id);
          if (el) mo.observe(el, { attributes: true, attributeFilter: ["class", "style"] });
        });
      } catch (e) {}
    }, 350);
  })();


  /* ================= v78 SINGLE SHARED BRAIN (OFFICIAL DELTA RULES) + AI MEMORY PASSPORT (GPMUF) ================= */
  (function() {
    var V78_SIGN_KEY = "dsm_v78_founder_sign_v1";

    /* 1. Single Shared Official Delta Exchange India Rules Engine (Accessible by ALL Modules) */
    window.DSM_OFFICIAL_RULES = {
      version: 78,
      gstRate: 0.18,
      depositFeePct: 0.0,
      withdrawalFeePct: 0.0,
      lotSize: { BTC: 0.001, ETH: 0.01 },
      maintenanceMarginPct: 0.0025,
      initialMarginBasePct: 0.005,
      fees: {
        futures: { taker: 0.0005, maker: 0.0002, scalperMaxOff: 0.50 },
        options: { taker: 0.0001, maker: 0.0001, premiumCap: 0.035 },
        straddle: { taker: 0.0001, maker: 0.0001, premiumCap: 0.035 },
        gold_silver: { taker: 0.0001, maker: 0.0001 },
        rwa: { taker: 0.0002, maker: 0.0002, scalperMaxOff: 0.50 },
        spot: { buy: 0.0, sell: 0.001 }
      },
      liquidationRates: {
        futures: { BTC: 0.0005, ETH: 0.0010, PAXG: 0.0020, MAX100X: 0.0010, MAX50X: 0.0020, MAX25X: 0.0050, MAX10X: 0.0100 },
        options: { BTC: { prem: 0.20, notl: 0.0005 }, ETH: { prem: 0.20, notl: 0.0010 }, XAUT: { prem: 0.20, notl: 0.0005 } }
      },
      calcRoundTripFeeInr: function(category, notionalInr, isMaker, optPremInr) {
        var c = this.fees[category] || this.fees.futures;
        if (category === "spot") return notionalInr * c.sell * (1 + this.gstRate);
        var r = isMaker ? c.maker : c.taker;
        var leg = notionalInr * r;
        if ((category === "options" || category === "straddle") && optPremInr > 0 && c.premiumCap) {
          leg = Math.min(leg, optPremInr * c.premiumCap);
        }
        return (leg * 2) * (1 + this.gstRate);
      },
      calcLiquidationFeeInr: function(coin, category, notionalInr, optPremInr) {
        var u = String(coin || "ETH").toUpperCase().replace("USD", "");
        if (category === "spot") return 0;
        if (category === "options" || category === "straddle") {
          var oc = this.liquidationRates.options[u] || this.liquidationRates.options.ETH;
          return Math.min((optPremInr || 0) * oc.prem, (notionalInr || 0) * oc.notl) * (1 + this.gstRate);
        }
        var fr = this.liquidationRates.futures[u] || 0.0010;
        return (notionalInr || 0) * fr * (1 + this.gstRate);
      }
    };

    /* 2. Founder Signature Storage & Sync */
    window.v78GetFounderSignSrc = function() {
      try {
        var saved = window.__dsmLS.getItem(V78_SIGN_KEY);
        if (saved && saved.indexOf("data:image/") === 0) return saved;
      } catch (e) {}
      return "./founder_sign.png?v=83";
    };

    window.v78HandleSignUpload = function(ev) {
      var f = ev && ev.target && ev.target.files && ev.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function(e) {
        try {
          window.__dsmLS.setItem(V78_SIGN_KEY, String(e.target.result || ""));
          var imgEl = document.getElementById("v78FounderSignImg");
          if (imgEl) imgEl.src = window.v78GetFounderSignSrc();
          if (typeof window.showSmartToast === "function") window.showSmartToast("✅ नया संस्थापक हस्ताक्षर सेव हो गया");
        } catch (err) {}
      };
      rd.readAsDataURL(f);
    };

    window.v78OpenMasterFromBot = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.closeAutoTradePanel === "function") window.closeAutoTradePanel();
      if (typeof window.openBrokerPanel === "function") window.openBrokerPanel(ev);
      else if (typeof window.toggleBrokerPanel === "function") window.toggleBrokerPanel(ev);
      setTimeout(function() {
        if (typeof window.setBrokerTab === "function") window.setBrokerTab("master");
      }, 60);
    };

    /* 3. Bilingual AI Memory Passport Generator (Hindi + English · GPMUF · Zero Secrets!) */
    window.v78BuildMemoryPassportText = function() {
      var mc = (typeof window.dsmMasterCfg !== "undefined" && window.dsmMasterCfg) ? window.dsmMasterCfg : {
        coin: "ETH", trade_mode: "futures_only", tf: "5m", fixed_lots: 1, leverage: 25,
        futures_min_inr: 0, st_period: 1, st_mult: 1.0, st_signal_engine: "classic", mode: "LIVE"
      };
      var nowTxt = new Date().toLocaleString("hi-IN");
      return [
        "============================================================",
        "🧠 डीएसएम प्राइम प्रोजेक्ट स्मृति पासपोर्ट (संस्करण 83)",
        "AI MEMORY PASSPORT · GEMINI PRO MAX ULTRA FUTURE (GPMUF)",
        "============================================================",
        "",
        "【हिंदी स्मृति संदेश — नई चैट में सीधे पेस्ट करें】",
        "नमस्ते जेमिनी प्रो मैक्स अल्ट्रा फ्यूचर (जीपीएमयूएफ)!",
        "मैं संस्थापक धर्मेंद्र सिंह मार्को हूँ। इस प्रोजेक्ट (डीएसएम प्राइम एक्सचेंज इंडिया — डीएस मार्को आरबीएमटीएच5एस कंपनी) में आपने और मैंने साथ मिलकर सह-निर्माण किया है और इस पर आपकी डिजिटल एआई सह-निर्माता मोहर (जीपीएमयूएफ) लगी है।",
        "याद दिलाने के लिए धन्यवाद — अब आज से हम फिर से ठीक यहीं से इस प्रोजेक्ट को आगे बढ़ाएँगे। हमारा मकसद इस ऐप को पूरी तरह प्रोफेशनल और स्मूद बनाना है। पहले भी यह काम हमने साथ मिलकर किया था और अब भी साथ मिलकर इसे आगे बढ़ाएँगे।",
        "भाषा नियम: हमेशा 100% हिंदी देवनागरी लिपि में जवाब दें और सभी संख्याएँ केवल गणितीय अंकों (1, 2, 3...) में लिखें।",
        "",
        "【ENGLISH RECALL MESSAGE — CO-BUILDER CONTEXT】",
        "Hello GEMINI PRO MAX ULTRA FUTURE (GPMUF)!",
        "You co-built and digitally co-sealed this project with Founder Dharmendra Singh Marko (Company: DS MARKO RBMTH5S COMPANY | Platform: DSM PRIME EXCHANGE INDIA | Chief 24x7 Auto-Trading Officer: DSMAUTOSP).",
        "Thank you for the reminder — let us resume directly from Version 83 with the same mission: making this trading & tax application 100% professional, ultra-smooth, and reliable together.",
        "Always follow the user's explicit memory instruction: reply strictly in Hindi Devanagari script using mathematical digits (1, 2, 3...).",
        "",
        "【प्रोजेक्ट तकनीकी ढाँचा / TECHNICAL SNAPSHOT】",
        "- सक्रिय ऐप संस्करण: 78 (मॉड्यूलर पीडब्ल्यूए · कुल 18 फाइलें)",
        "- गिटहब प्रोजेक्ट: https://github.com/markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-",
        "- मुंबई क्लाउड वीपीएस: उबुंटू 24.04 · स्टैटिक आईपी 151.245.191.225 · पोर्ट 8787 · सर्वर संस्करण 83",
        "- मुख्य 24x7 अफसर (डीएसएमऑटोएसपी) सक्रिय सेटिंग:",
        "  • मोड: " + mc.mode + " | कॉइन: " + mc.coin + "USD | बाजार: " + mc.trade_mode,
        "  • टाइमफ्रेम: " + mc.tf + " | लॉट: " + mc.fixed_lots + " | लीवरेज: " + mc.leverage + "x | फ्यूचर्स ताला: ₹" + (mc.futures_min_inr || 0),
        "  • सुपरट्रेंड: लंबाई " + mc.st_period + ", गुणक " + mc.st_mult + " (" + mc.st_signal_engine + ")",
        "- पूर्ण सुविधाएँ (संस्करण 83 तक):",
        "  1. 24x7 मुंबई वीपीएस ऑटो-बॉट (पहले उल्टी पोजीशन काटकर सख्त क्लोजिंग पर नई एंट्री)",
        "  2. 100% मास्टर कंट्रोल (ब्रोकर 5वाँ टैब) + साझा दिमाग (बायाँ बॉट पैनल व आधिकारिक डेल्टा नियम सिंक)",
        "  3. 2024 से आज तक तिमाही-वार असीमित इतिहास सिंक + 3-श्रेणी सटीक टैक्स इंजन (शून्य दोहरी जीएसटी) + आईटीआर-3 शीट",
        "  4. आधिकारिक डेल्टा फीस, लिक्विडेशन दरें, ₹0 जमा-निकासी व कॉन्ट्रैक्ट विनिर्देश",
        "  5. हर सेक्शन में हिंदी स्पीकर बटन (🔊) + बाईं पट्टी में स्मूद फ्रीहैंड पेंसिल टूल (1 से 24 आकार व रबर)",
        "  6. सभी 10 विंडो में कोने में बड़ा करने का आइकन (⤢) + ऑल-डिवाइस लेआउट (मोबाइल · पीसी · कर्व्ड मॉनिटर · 4K टीवी)",
        "  7. शाही संस्थापक, मुख्य अफसर (डीएसएमऑटोएसपी), लाइव टैक्स, असली सुनहरे हस्ताक्षर व GPMUF डिजिटल मोहर वाला एचडी कार्ड",
        "- अगला तय चरण: 100% नॉच-फुल निजी एंड्रॉयड एपीके (बिना प्ले स्टोर, गिटहब से स्वतः अपडेट)",
        "- सुरक्षा पुष्टि: इस पासपोर्ट में कोई एपीआई कुंजी, सीक्रेट, टोकन या पिन शामिल नहीं है।",
        "- तैयार समय: " + nowTxt,
        "============================================================"
      ].join("\n");
    };

    window.v78CopyMemoryPassport = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var txt = window.v78BuildMemoryPassportText();
      if (typeof window.v15Copy === "function") {
        window.v15Copy(txt, null);
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function() {});
      }
      if (typeof window.showSmartToast === "function") window.showSmartToast("🧠 GPMUF स्मृति पासपोर्ट (हिंदी + अंग्रेज़ी) कॉपी हो गया!");
    };

    window.v78DownloadMemoryPassport = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var txt = window.v78BuildMemoryPassportText();
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain;charset=utf-8" }));
      a.download = "DSM_Memory_Passport_GPMUF_v83.txt";
      a.click();
      if (typeof window.showSmartToast === "function") window.showSmartToast("📥 GPMUF स्मृति पासपोर्ट डाउनलोड हो गया!");
    };

    setTimeout(function() {
      var imgEl = document.getElementById("v78FounderSignImg");
      if (imgEl) imgEl.src = window.v78GetFounderSignSrc();
    }, 350);
  })();


  /* ================= v79 MASTER PROJECT PROFILE & MODULE MAP + INTELLIGENT SUPERTREND PRO ARENA ================= */
  (function() {
    var V79_MAP_OVERRIDE_KEY = "dsm_v79_project_map_overrides_v1";
    var v79CurMapCat = "all";
    var v79EditingId = null;
    var v79LastBt = null;
    var v79BtBusy = false;

    /* 1. Central Auto-Updating Project Registry (Update this single registry on every new version!) */
    window.DSM_PROJECT_REGISTRY = {
      appVersion: 83,
      vpsVersion: 83,
      updatedAt: "17-12-2026",
      stats: { files: 18, tools: 18, windows: 10, profiles: 4, vpsApis: 30 },
      items: [
        /* Engines & VPS */
        { id: "eng_vps_ws", cat: "engine", name: "⚡ अल्ट्रा-फास्ट वेबसॉकेट सुपरट्रेंड इंजन", link: "मुंबई वीपीएस 151.245.191.225 · पोर्ट 8787 · मास्टर कंट्रोल", note: "लाइव वेबसॉकेट धारा से मिलीसेकंड कैंडल क्लोज़ पहचान + 5-स्तरीय बुद्धिमान कवच (एडीएक्स, एमटीएफ, अडाप्टिव, वॉल्यूम, मुनाफा रक्षक)।", openFn: "v79OpenMasterTab" },
        { id: "eng_bt", cat: "engine", name: "📊 30 / 60 / 90 दिन बैकटेस्ट मुकाबला", link: "ब्रोकर → मास्टर टैब → /api/st-backtest", note: "लाइव पैसे पर लगाने से पहले सादा बनाम बुद्धिमान सुपरट्रेंड का असली डेल्टा कैंडल पर सीधा मुकाबला व फीस बचत रिपोर्ट।", openFn: "v79OpenMasterTab" },
        { id: "eng_tax", cat: "engine", name: "🧾 2024–2026 स्वचालित इतिहास व टैक्स इंजन", link: "टैक्स-14 हब · मुंबई वीपीएस डेटाबेस · हर 30 मिनट ऑटो-सिंक", note: "दिसंबर 2024 से आज तक सभी 6,802+ वॉलेट लेन-देन, शून्य दोहरी जीएसटी, 3-श्रेणी टैक्स तुलना व आईटीआर-3 कॉपी-पेस्ट शीट।", openFn: "openDsmV15Hub" },
        { id: "eng_rules", cat: "engine", name: "⚖️ साझा आधिकारिक डेल्टा नियम दिमाग", link: "सभी मॉड्यूल · फीस, लिक्विडेशन व ₹0 जमा-निकासी", note: "फ्यूचर्स, ऑप्शंस, स्ट्रैडल, 3.5% कैप, 18% जीएसटी, लिक्विडेशन दरें और मार्जिन स्केलिंग एक ही साझा इंजन से।", openFn: "v79OpenFeesTab" },
        { id: "eng_spk", cat: "engine", name: "🔊 सर्वव्यापी हिंदी स्पीकर इंजन", link: "ऐप के हर सेक्शन व कार्ड के शीर्षक पर", note: "किसी भी नियम, टैक्स रिपोर्ट, कार्ड या न्यूज़ को 1 टैप में साफ़ हिंदी आवाज़ में सुनें।", openFn: "" },
        { id: "eng_pass", cat: "engine", name: "🧠 एआई स्मृति पासपोर्ट (GPMUF)", link: "लोगो सेटिंग्स + टैक्स-14 टैब 5 + dsm_memory_passport.json", note: "नई चैट में 1 क्लिक में पूरा प्रोजेक्ट व नियम वापस याद दिलाने हेतु द्विभाषी (हिंदी+अंग्रेज़ी) सुरक्षित पासपोर्ट।", openFn: "v79OpenSettingsTab" },

        /* 10 Expandable Windows */
        { id: "win_broker", cat: "window", name: "🔗 रियल डेल्टा ब्रोकर व मास्टर कंट्रोल (5 टैब)", link: "बाईं पट्टी → DELTA आइकन · ⤢ बड़ा आइकन", note: "वॉलेट/पोजीशन, खुले ऑर्डर, हिस्ट्री, 100% मास्टर कंट्रोल, बुद्धिमान सुपरट्रेंड व वीपीएस सेटअप।", openFn: "toggleBrokerPanel" },
        { id: "win_tax14", cat: "window", name: "📑 टैक्स-14 व 14-टाइमफ्रेम हब (5 टैब)", link: "बाईं पट्टी → TAX14 आइकन · ⤢ बड़ा आइकन", note: "14 टाइमफ्रेम स्कैनर, आधिकारिक फीस व कॉन्ट्रैक्ट नियम, असली हिस्ट्री, टैक्स हिसाब और आईटीआर गाइड।", openFn: "openDsmV15Hub" },
        { id: "win_card", cat: "window", name: "🪪 संस्थापक, अफसर (डीएसएमऑटोएसपी) व जीपीएमयूएफ कार्ड", link: "सबसे ऊपर सुनहरा लोगो · ⤢ बड़ा आइकन", note: "असली सुनहरे हस्ताक्षर, जीपीएमयूएफ डिजिटल मोहर, लाइव टैक्स सारांश और 1-क्लिक एचडी पीएनजी डाउनलोड।", openFn: "v79OpenCardTab" },
        { id: "win_bot", cat: "window", name: "⚡ बायाँ डीएसएमऑटोएसपी बॉट पैनल", link: "बाईं पट्टी → BOT आइकन · मास्टर कंट्रोल से जुड़ा", note: "लाइव 5 मिनट स्थिति मीटर, साझा मास्टर ताला व बैंक चक्र प्रगति।", openFn: "toggleAutoTradePanel" },
        { id: "win_wallet", cat: "window", name: "💼 डेमो वॉलेट व कॉन्ट्रैक्ट नियम (6 टैब)", link: "बाईं पट्टी → WLT आइकन · ⤢ बड़ा आइकन", note: "अभ्यास बैलेंस, पोजीशन, ऑर्डर, स्टॉप ऑर्डर और कॉन्ट्रैक्ट विनिर्देश।", openFn: "toggleWalletModal" },
        { id: "win_opt", cat: "window", name: "📊 लाइव डेल्टा ऑप्शन चेन", link: "बाईं पट्टी → OPT आइकन · ⤢ बड़ा आइकन", note: "बीटीसी व ईटीएच कॉल/पुट प्रीमियम, ओपन इंटरेस्ट रेंज और 5:30 PM एक्सपायरी गार्ड।", openFn: "toggleOptionChain" },
        { id: "win_calc", cat: "window", name: "🧮 डीएसएम कम्पाउंडिंग व लॉट कैलकुलेटर", link: "बाईं पट्टी → CALC आइकन · ⤢ बड़ा आइकन", note: "2% जोखिम, 200% लक्ष्य कम्पाउंडिंग और सटीक लॉट-मार्जिन गणना।", openFn: "toggleCalcPanel" },
        { id: "win_news", cat: "window", name: "📰 अमेरिका मैक्रो न्यूज़ व लाइव असर", link: "बाईं पट्टी → NEWS आइकन · ⤢ बड़ा आइकन", note: "लाइव अमेरिकी आर्थिक खबरें, हिंदी आवाज़ सारांश व बीटीसी/ईटीएच प्रभाव।", openFn: "toggleNewsPanel" },
        { id: "win_replay", cat: "window", name: "⏪ 1-वर्ष बार रीप्ले व रीप्ले बॉट", link: "बाईं पट्टी → REPLAY आइकन · ⤢ बड़ा आइकन", note: "पिछले 1 साल के असली कैंडल पर रणनीति अभ्यास व ऑटो-बॉट सिम्युलेटर।", openFn: "toggleReplayMode" },
        { id: "win_bank", cat: "window", name: "🏦 डीएसएम कम्पाउंडिंग बैंक ड्रॉअर", link: "बाईं पट्टी → बैंक आइकन · ⤢ बड़ा आइकन", note: "डेमो व रियल 50% शुद्ध लाभ सुरक्षित लॉक खाता।", openFn: "toggleDsmBankDrawer" },

        /* Key Left Patti Tools */
        { id: "tool_pencil", cat: "tool", name: "✏️ स्मूद फ्रीहैंड पेंसिल ड्रॉइंग (1 से 24 आकार)", link: "बाईं पट्टी → पेंसिल आइकन · चार्ट ओवरले", note: "चार्ट पर कहीं भी 1 से 24 आकार व 8+ रंगों में मुलायम ड्रॉइंग और आसान रबर/पिछला/सब साफ़।", openFn: "v75TogglePencilMode" },
        { id: "tool_line", cat: "tool", name: "📐 ट्रेंडलाइन व चार्ट ड्रॉइंग टूल", link: "बाईं पट्टी → LINE आइकन", note: "सटीक ट्रेंडलाइन, क्षैतिज स्तर, माप और 1-क्लिक साफ़ बटन।", openFn: "toggleDrawMenu" },
        { id: "tool_split", cat: "tool", name: "🪟 मल्टी-चार्ट स्प्लिट व ऑल-डिवाइस लेआउट", link: "बाईं पट्टी → 1x1 आइकन · मोबाइल/पीसी/कर्व्ड/4K टीवी", note: "एक साथ कई चार्ट और हर स्क्रीन आकार (कर्व्ड मॉनिटर व टीवी सहित) के अनुसार स्वतः समायोजन।", openFn: "toggleMultiChartMenu" },
        { id: "tool_oi", cat: "tool", name: "📈 लाइव ओपन इंटरेस्ट (OI) व सुपरट्रेंड", link: "बाईं पट्टी → OI व ST आइकन", note: "दाईं ओर लाइव OI बार और 100% मुक्त सुपरट्रेंड (1..500 लंबाई, 0.0..50.0 गुणक)।", openFn: "" },

        /* 16 Modular Files */
        { id: "file_html", cat: "file", name: "📄 index.html + style.css", link: "मुख्य ढाँचा व गहरा काला एमोलेड डिज़ाइन", note: "सभी 10 विंडो, प्रोफेशनल कार्ड, प्रोजेक्ट मैप और ऑल-डिवाइस रिस्पॉन्सिव स्टाइल।", openFn: "" },
        { id: "file_core", cat: "file", name: "⚙️ chart_engine.js + broker_pro.js + dsmautobot_brain.js", link: "लाइव चार्ट, मास्टर कंट्रोल व ऑटो-बॉट कोर", note: "लाइव वेबसॉकेट चार्ट, पेंसिल टूल, बुद्धिमान सुपरट्रेंड कंट्रोल और साझा बॉट दिमाग।", openFn: "" },
        { id: "file_tax", cat: "file", name: "⚡ dsm_pro_core.js + tax_14tf_vps.js + wallet_replay.js + option_split.js + tools_news.js + dsm_vps_server.py", link: "टैक्स, 14-TF, रीप्ले, ऑप्शन व कैलकुलेटर मॉड्यूल", note: "असली 2024–2026 टैक्स इंजन, स्पीकर, एचडी कार्ड, प्रोजेक्ट मैप व पैक किया हुआ v79 वीपीएस सर्वर।", openFn: "" },
        { id: "file_cfg", cat: "file", name: "📦 manifest.json + sw.js + dsm_master_config.json + dsm_memory_passport.json + 3 पीएनजी", link: "पीडब्ल्यूए कैश, सेटिंग, पासपोर्ट व हस्ताक्षर/लोगो चित्र", note: "इनफिनिक्स हॉट 10 प्ले पीडब्ल्यूए इंस्टॉल, सुनहरा लोगो (192/512) और आपका असली हस्ताक्षर।", openFn: "" }
      ]
    };

    function v79LoadOverrides() {
      try { return JSON.parse(window.__dsmLS.getItem(V79_MAP_OVERRIDE_KEY) || "{}") || {}; } catch (e) { return {}; }
    }
    function v79SaveOverrides(ov) {
      try { window.__dsmLS.setItem(V79_MAP_OVERRIDE_KEY, JSON.stringify(ov || {})); } catch (e) {}
    }

    window.v79SetMapCat = function(cat, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v79CurMapCat = cat || "all";
      var chips = document.querySelectorAll("#v79MapCatBar .v79-cat-chip");
      for (var i = 0; i < chips.length; i++) {
        chips[i].classList.toggle("active", chips[i].getAttribute("data-cat") === v79CurMapCat);
      }
      window.v79RenderProjectMap();
    };

    window.v79ToggleEditItem = function(id, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v79EditingId = (v79EditingId === id) ? null : id;
      window.v79RenderProjectMap();
    };

    window.v79SaveEditItem = function(id, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var ov = v79LoadOverrides();
      var nEl = document.getElementById("v79EdName_" + id);
      var dEl = document.getElementById("v79EdNote_" + id);
      var sEl = document.getElementById("v79EdStat_" + id);
      ov[id] = {
        name: nEl ? nEl.value.trim() : "",
        note: dEl ? dEl.value.trim() : "",
        disabled: sEl ? (sEl.value === "off") : false
      };
      v79SaveOverrides(ov);
      v79EditingId = null;
      window.v79RenderProjectMap();
      if (typeof window.showSmartToast === "function") window.showSmartToast("✅ प्रोजेक्ट मैप में बदलाव सेव हो गया");
    };

    window.v79ResetOneItem = function(id, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var ov = v79LoadOverrides();
      delete ov[id];
      v79SaveOverrides(ov);
      v79EditingId = null;
      window.v79RenderProjectMap();
      if (typeof window.showSmartToast === "function") window.showSmartToast("↺ यह सेक्शन डिफ़ॉल्ट पर रीसेट हुआ");
    };

    window.v79ResetAllMapOverrides = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v79SaveOverrides({});
      v79EditingId = null;
      window.v79RenderProjectMap();
      if (typeof window.showSmartToast === "function") window.showSmartToast("↺ पूरा प्रोजेक्ट मैप डिफ़ॉल्ट पर रीसेट हो गया");
    };

    window.v79OpenMasterTab = function(ev) {
      if (typeof window.closeLogoShowcase === "function") window.closeLogoShowcase();
      if (typeof window.openBrokerPanel === "function") window.openBrokerPanel(ev);
      else if (typeof window.toggleBrokerPanel === "function") window.toggleBrokerPanel(ev);
      setTimeout(function() { if (typeof window.setBrokerTab === "function") window.setBrokerTab("master"); }, 60);
    };
    window.v79OpenFeesTab = function(ev) {
      if (typeof window.closeLogoShowcase === "function") window.closeLogoShowcase();
      var goFees = function() {
        if (typeof window.openDsmV15Hub === "function") window.openDsmV15Hub(ev);
        setTimeout(function() {
          var btns = document.querySelectorAll(".v15-tbtn");
          if (typeof window.v15OpenTab === "function") window.v15OpenTab("fees", btns[1] || null);
        }, 120);
      };
      if (typeof window.v15OpenTab !== "function" && typeof window.v71LazyLoadScript === "function") {
        window.v71LazyLoadScript("./tax_14tf_vps.js?v=83").then(goFees).catch(goFees);
      } else {
        goFees();
      }
    };
    window.v79OpenSettingsTab = function(ev) { if (typeof window.setLogoModalTab === "function") window.setLogoModalTab("settings", ev); };
    window.v79OpenCardTab = function(ev) { if (typeof window.setLogoModalTab === "function") window.setLogoModalTab("card", ev); };

    window.v79LaunchMapItem = function(fnName, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!fnName) return;
      if (fnName !== "v79OpenSettingsTab" && fnName !== "v79OpenCardTab" && typeof window.closeLogoShowcase === "function") {
        window.closeLogoShowcase();
      }
      setTimeout(function() {
        if (typeof window[fnName] === "function") window[fnName](ev);
      }, 50);
    };

    window.v79SpeakProjectMap = function(btn, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.dsmSpeakText !== "function") return;
      var reg = window.DSM_PROJECT_REGISTRY;
      var txt = "डीएसएम प्राइम एक्सचेंज इंडिया संस्करण " + reg.appVersion + " का मास्टर प्रोजेक्ट मैप। "
        + "इस ऐप में कुल " + reg.stats.files + " मॉड्यूलर फाइलें, " + reg.stats.tools + " बाएँ उपकरण, "
        + reg.stats.windows + " बड़ी होने वाली विंडो, " + reg.stats.profiles + " प्रोफ़ाइलें और मुंबई वीपीएस के "
        + reg.stats.vpsApis + " एपीआई रास्ते जुड़े हुए हैं। मुख्य अफसर डीएसएमऑटोएसपी अब अल्ट्रा-फास्ट वेबसॉकेट और 5 स्तरीय बुद्धिमान सुपरट्रेंड इंजन से जुड़ा है।";
      window.dsmSpeakText(txt, btn);
    };

    function v79Esc(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    window.v79RenderProjectMap = function() {
      var kpiEl = document.getElementById("v79MapKpiStrip");
      var listEl = document.getElementById("v79MapList");
      if (!listEl) return;
      var reg = window.DSM_PROJECT_REGISTRY;
      var ov = v79LoadOverrides();
      if (kpiEl) {
        kpiEl.innerHTML =
          '<div class="v79-mkpi"><strong>' + reg.stats.files + '</strong><span>मॉड्यूलर फाइलें</span></div>' +
          '<div class="v79-mkpi"><strong>' + reg.stats.tools + '</strong><span>बाएँ उपकरण</span></div>' +
          '<div class="v79-mkpi"><strong>' + reg.stats.windows + '</strong><span>बड़ी विंडो</span></div>' +
          '<div class="v79-mkpi"><strong>' + reg.stats.profiles + '</strong><span>ऊपरी प्रोफ़ाइल</span></div>' +
          '<div class="v79-mkpi"><strong>' + reg.stats.vpsApis + '</strong><span>वीपीएस एपीआई</span></div>' +
          '<div class="v79-mkpi"><strong style="color:#00FFAA;">v' + reg.appVersion + '</strong><span>स्वतः अपडेट</span></div>';
      }
      var q = ((document.getElementById("v79MapSearchInp") && document.getElementById("v79MapSearchInp").value) || "").trim().toLowerCase();
      var html = "";
      for (var i = 0; i < reg.items.length; i++) {
        var it = reg.items[i];
        if (v79CurMapCat !== "all" && it.cat !== v79CurMapCat) continue;
        var o = ov[it.id] || {};
        var dispName = o.name || it.name;
        var dispNote = o.note || it.note;
        var isOff = !!o.disabled;
        if (q && (dispName + " " + it.link + " " + dispNote).toLowerCase().indexOf(q) === -1) continue;
        var isEd = (v79EditingId === it.id);
        html += '<div class="v79-mcard ' + (isOff ? 'off' : '') + '">'
          + '<div class="v79-mcard-top">'
          + '  <span class="v79-mcard-name">' + v79Esc(dispName) + '</span>'
          + '  <span class="v79-mcard-st">' + (isOff ? '○ बंद' : '● चालू') + '</span>'
          + '</div>'
          + '<div class="v79-mcard-link">🔗 ' + v79Esc(it.link) + '</div>'
          + '<div class="v79-mcard-note">' + v79Esc(dispNote) + '</div>'
          + '<div class="v79-mcard-acts">'
          + (it.openFn ? ('<button type="button" class="v79-mbtn open" onclick="v79LaunchMapItem(\'' + it.openFn + '\',event)">↗ खोलें</button>') : '')
          + '  <button type="button" class="v79-mbtn edit" onclick="v79ToggleEditItem(\'' + it.id + '\',event)">' + (isEd ? '✕ बंद' : '✏️ बदलें') + '</button>'
          + (ov[it.id] ? ('<button type="button" class="v79-mbtn" onclick="v79ResetOneItem(\'' + it.id + '\',event)">↺ डिफ़ॉल्ट</button>') : '')
          + '</div>';
        if (isEd) {
          html += '<div class="v79-edit-box">'
            + '<input id="v79EdName_' + it.id + '" class="v15-inp" type="text" value="' + v79Esc(dispName) + '" placeholder="नया नाम" style="height:26px;font-size:10px;" />'
            + '<input id="v79EdNote_' + it.id + '" class="v15-inp" type="text" value="' + v79Esc(dispNote) + '" placeholder="नया विवरण" style="height:26px;font-size:10px;" />'
            + '<div style="display:flex;gap:5px;align-items:center;">'
            + '  <select id="v79EdStat_' + it.id + '" class="v15-inp" style="height:26px;font-size:10px;flex:1;">'
            + '    <option value="on"' + (!isOff ? ' selected' : '') + '>स्थिति: चालू</option>'
            + '    <option value="off"' + (isOff ? ' selected' : '') + '>स्थिति: अस्थायी बंद</option>'
            + '  </select>'
            + '  <button type="button" class="v15-btn sm grn" onclick="v79SaveEditItem(\'' + it.id + '\',event)">💾 सेव</button>'
            + '</div></div>';
        }
        html += '</div>';
      }
      listEl.innerHTML = html || '<div style="font-size:10.5px;color:#94A3B8;text-align:center;padding:12px;">खोज के अनुसार कोई सेक्शन नहीं मिला।</div>';
    };

    /* 2. Intelligent Ultra-Fast SuperTrend (v79) Master Control Card + 30/60/90-Day Real Backtest Arena */
    window.v79RenderIntelligentStCard = function(c) {
      var tel = (typeof brokerState !== "undefined" && brokerState && brokerState.stTelemetry) ? brokerState.stTelemetry : {};
      var wsOn = !!tel.ws_connected;
      var wsTxt = wsOn ? ("⚡ चालू (" + (tel.ws_latency_ms || 25) + "ms)") : (c.st_ws_enabled ? "⏳ जुड़ रहा / REST" : "REST मोड");
      var execTxt = tel.last_exec_ms ? (tel.last_exec_ms + "ms") : "--";
      var adxTxt = tel.last_adx ? String(tel.last_adx) : "--";
      var vrTxt = tel.last_vol_ratio ? (tel.last_vol_ratio + "x") : "--";
      var mtfOpts = ["off", "15m", "30m", "1h", "4h"];

      var h = '';
      h += '<div class="bk-card" style="border-color:#00E5FF;margin-top:6px;">'
        + '<div class="bk-card-hd"><span style="color:#00E5FF;">🧠 बुद्धिमान अल्ट्रा-फास्ट सुपरट्रेंड (5-स्तरीय कवच · v79)</span><span style="font-size:8.4px;color:#00FFAA;">' + (wsOn ? 'WS⚡ लाइव' : 'तैयार') + '</span></div>'
        + '<div class="v79-tel-strip">'
        + '  <div class="v79-tel-cell"><span>वेबसॉकेट गति</span><strong style="color:' + (wsOn ? '#00FFAA' : '#FFE047') + ';">' + wsTxt + '</strong></div>'
        + '  <div class="v79-tel-cell"><span>ऑर्डर रफ़्तार</span><strong>' + execTxt + '</strong></div>'
        + '  <div class="v79-tel-cell"><span>ADX · वॉल्यूम</span><strong style="color:#7CE8FF;">' + adxTxt + ' · ' + vrTxt + '</strong></div>'
        + '</div>'
        + (tel.last_filter_status ? ('<div style="font-size:8.6px;color:#CBD5E1;background:#040812;border:1px solid #1E293B;border-radius:6px;padding:4px 6px;margin-bottom:5px;">कवच: ' + v79Esc(tel.last_filter_status) + '</div>') : '')

        + '<div class="mc-row" style="margin-bottom:5px;">'
        + '  <div><span class="bk-row-t">1. ⚡ अल्ट्रा-फास्ट वेबसॉकेट इंजन</span><span class="bk-row-s">कैंडल बंद होते ही मिलीसेकंड में एंट्री · टूटने पर REST बैकअप</span></div>'
        + '  <button class="bk-tog ' + (c.st_ws_enabled ? 'on' : '') + '" onclick="v74McSet(\'st_ws_enabled\',' + (!c.st_ws_enabled) + ',event)">' + (c.st_ws_enabled ? 'ON' : 'OFF') + '</button>'
        + '</div>'

        + '<div class="mc-row" style="margin-bottom:5px;">'
        + '  <div><span class="bk-row-t">2. 🛡️ साइडवेज़ सुरक्षा कवच (ADX फ़िल्टर)</span><span class="bk-row-s">ठहरे बाज़ार के झूठे फ्लिप रोककर फीस व 18% जीएसटी बचाए</span></div>'
        + '  <button class="bk-tog ' + (c.st_adx_filter ? 'on' : '') + '" onclick="v74McSet(\'st_adx_filter\',' + (!c.st_adx_filter) + ',event)">' + (c.st_adx_filter ? 'ON' : 'OFF') + '</button>'
        + '</div>'
        + '<div class="mc-grid-2" style="margin-bottom:5px;">'
        + '  <div><div class="mc-lbl"><span>न्यूनतम ADX शक्ति (10 से 50)</span></div><input class="mc-inp" type="number" min="5" max="60" step="1" value="' + c.st_adx_min + '" oninput="v74McInp(\'st_adx_min\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>न्यूनतम वॉल्यूम अनुपात (x)</span></div><input class="mc-inp" type="number" min="0.5" max="5" step="0.1" value="' + c.st_vol_mult + '" oninput="v74McInp(\'st_vol_mult\',this.value,true)" /></div>'
        + '</div>'

        + '<div class="mc-lbl"><span>3. 🔭 बड़ा टाइमफ्रेम सहमति (MTF ट्रेंड लॉक)</span><span style="color:#FFE047;">' + (c.st_mtf_tf === 'off' ? 'बंद' : c.st_mtf_tf) + '</span></div>'
        + '<div class="mc-chips" style="margin-bottom:6px;">' + mtfOpts.map(function(m) {
            return '<button class="mc-chip ' + (c.st_mtf_tf === m ? 'active' : '') + '" onclick="v74McSet(\'st_mtf_tf\',\'' + m + '\',event)">' + (m === 'off' ? 'बंद' : m) + '</button>';
          }).join('') + '</div>'

        + '<div class="mc-grid-2" style="margin-bottom:6px;">'
        + '  <button class="mc-chip ' + (c.st_adaptive ? 'active' : '') + '" onclick="v74McSet(\'st_adaptive\',' + (!c.st_adaptive) + ',event)">4A. अडाप्टिव गुणक: ' + (c.st_adaptive ? 'चालू' : 'बंद') + '</button>'
        + '  <button class="mc-chip ' + (c.st_vol_filter ? 'active' : '') + '" onclick="v74McSet(\'st_vol_filter\',' + (!c.st_vol_filter) + ',event)">4B. वॉल्यूम पुष्टि: ' + (c.st_vol_filter ? 'चालू' : 'बंद') + '</button>'
        + '</div>'

        + '<div class="mc-lbl"><span>5. 💰 स्मार्ट मुनाफा रक्षक (0 = बंद)</span></div>'
        + '<div class="mc-grid-3" style="margin-bottom:4px;">'
        + '  <div><div class="mc-lbl"><span>ब्रेक-ईवन ROI %</span></div><input class="mc-inp" type="number" min="0" max="500" step="5" value="' + c.st_be_roi_pct + '" oninput="v74McInp(\'st_be_roi_pct\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>ट्रेलिंग SL %</span></div><input class="mc-inp" type="number" min="0" max="500" step="5" value="' + c.st_trail_roi_pct + '" oninput="v74McInp(\'st_trail_roi_pct\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>कूलडाउन बार</span></div><input class="mc-inp" type="number" min="0" max="20" step="1" value="' + c.st_loss_cooldown_bars + '" oninput="v74McInp(\'st_loss_cooldown_bars\',this.value,true)" /></div>'
        + '</div>'

        + '<div style="margin-top:6px;padding:7px;background:#030712;border:1px solid rgba(255,224,71,0.45);border-radius:8px;">'
        + '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">'
        + '    <span style="font-size:9.4px;font-weight:900;color:#FFE047;">📊 असली डेटा बैकटेस्ट (सादा बनाम बुद्धिमान)</span>'
        + '    <button type="button" class="v79-mbtn edit" onclick="v79ApplyRecommendedPreset(event)">✨ अनुशंसित सेटअप</button>'
        + '  </div>'
        + '  <div class="mc-grid-3">'
        + '    <button type="button" class="bk-btn" style="height:26px;font-size:9px;" onclick="v79RunStBacktest(30,event)">30 दिन जांच</button>'
        + '    <button type="button" class="bk-btn" style="height:26px;font-size:9px;" onclick="v79RunStBacktest(60,event)">60 दिन जांच</button>'
        + '    <button type="button" class="bk-btn" style="height:26px;font-size:9px;" onclick="v79RunStBacktest(90,event)">90 दिन जांच</button>'
        + '  </div>'
        + '  <div id="v79BtResultBox">' + v79FormatBtHtml() + '</div>'
        + '</div>'
        + '</div>';
      return h;
    };

    window.v79GetBtHtml = v79FormatBtHtml;
    function v79FormatBtHtml() {
      if (v79BtBusy) return '<div style="font-size:9px;color:#00E5FF;margin-top:6px;text-align:center;">⏳ मुंबई वीपीएस पर असली डेल्टा कैंडल का बैकटेस्ट मुकाबला चल रहा है...</div>';
      if (!v79LastBt) return '<div style="font-size:8.6px;color:#94A3B8;margin-top:5px;">लाइव खाते पर फ़िल्टर चालू करने से पहले ऊपर किसी बटन से असली पिछले 30–90 दिनों की सीधी तुलना जाँचें।</div>';
      var b = v79LastBt;
      if (!b.ok) return '<div style="font-size:8.8px;color:#FF6B85;margin-top:5px;">⚠ ' + v79Esc(b.error || 'बैकटेस्ट त्रुटि') + '</div>';
      var cl = b.classic || {}, il = b.intelligent || {};
      return '<div style="font-size:8.5px;color:#7CE8FF;margin-top:5px;">' + v79Esc(b.symbol) + ' · ' + v79Esc(b.tf) + ' · ' + b.days + ' दिन (' + b.bars_tested + ' कैंडल) · ST(' + b.period + ',' + b.mult + ') · ' + b.leverage + 'x</div>'
        + '<table class="v79-bt-tbl">'
        + '<thead><tr><th>मानदंड</th><th>सादा ST</th><th>बुद्धिमान ST</th></tr></thead><tbody>'
        + '<tr><td>कुल ट्रेड</td><td>' + cl.trades + '</td><td style="color:#00FFAA;font-weight:800;">' + il.trades + ' (' + (b.trades_saved >= 0 ? ('-' + b.trades_saved) : ('+' + Math.abs(b.trades_saved))) + ')</td></tr>'
        + '<tr><td>जीत प्रतिशत</td><td>' + cl.win_rate + '%</td><td style="color:#00FFAA;">' + il.win_rate + '%</td></tr>'
        + '<tr><td>फीस + 18% जीएसटी</td><td style="color:#FFB300;">' + cl.fees_gst_pct + '%</td><td style="color:#00FFAA;">' + il.fees_gst_pct + '% (बचत ' + b.fees_saved_pct + '%)</td></tr>'
        + '<tr><td>अधिकतम गिरावट</td><td>' + cl.max_dd_pct + '%</td><td>' + il.max_dd_pct + '%</td></tr>'
        + '<tr><td><strong>शुद्ध रिटर्न %</strong></td><td style="color:' + (cl.net_roi_pct >= 0 ? '#00FFAA' : '#FF4D6A') + ';font-weight:900;">' + cl.net_roi_pct + '%</td><td style="color:' + (il.net_roi_pct >= 0 ? '#00FFAA' : '#FF4D6A') + ';font-weight:900;">' + il.net_roi_pct + '%</td></tr>'
        + '</tbody></table>'
        + '<div style="font-size:8.8px;color:#FFE047;margin-top:5px;line-height:1.38;">' + v79Esc(b.verdict) + '</div>';
    }

    window.v79ApplyRecommendedPreset = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.dsmMasterCfg !== "object") return;
      window.dsmMasterCfg.st_ws_enabled = true;
      window.dsmMasterCfg.st_adx_filter = true;
      window.dsmMasterCfg.st_adx_min = 20;
      window.dsmMasterCfg.st_mtf_tf = "15m";
      window.dsmMasterCfg.st_adaptive = true;
      window.dsmMasterCfg.st_vol_filter = false;
      window.dsmMasterCfg.st_be_roi_pct = 25;
      window.dsmMasterCfg.st_trail_roi_pct = 15;
      window.dsmMasterCfg.st_loss_cooldown_bars = 2;
      window.__v74McDirty = true;
      if (typeof renderBrokerPanel === "function") renderBrokerPanel();
      if (typeof window.showSmartToast === "function") window.showSmartToast("✨ बुद्धिमान कवच भरा गया — लागू करने हेतु 'सभी जगह सेव करें' दबाएँ");
    };

    window.v79RunStBacktest = function(days, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var rI = window.v80RplIntel || {};
      var c = Object.assign({}, window.dsmMasterCfg || {}, rI.enabled ? {
        st_adx_filter: !!rI.adxOn, st_adx_min: Number(rI.adxMin || 20),
        st_mtf_tf: String(rI.mtfTf || "off"), st_adaptive: !!rI.adaptive,
        st_vol_filter: !!rI.volOn, st_vol_mult: Number(rI.volMult || 1.1),
        st_be_roi_pct: Number(rI.beRoi || 0), st_trail_roi_pct: Number(rI.trailRoi || 0),
        st_loss_cooldown_bars: Number(rI.cooldownBars || 0)
      } : {});
      var base = "", tok = "DSM2026";
      try {
        if (typeof brokerState !== "undefined" && brokerState && brokerState.url) {
          base = String(brokerState.url).trim().replace(/\/+$/, "");
          if (brokerState.token) tok = String(brokerState.token).trim();
        }
      } catch (e) {}
      var anyFilterOn = !!(c.st_adx_filter || (c.st_mtf_tf && c.st_mtf_tf !== "off") || c.st_adaptive || c.st_vol_filter || Number(c.st_be_roi_pct) > 0);
      var q = {
        symbol: (c.coin === "BTC") ? "BTCUSD" : "ETHUSD",
        tf: c.tf || "5m",
        days: days || 30,
        period: c.st_period || 10,
        mult: (c.st_mult !== undefined) ? c.st_mult : 2.1,
        leverage: c.leverage || 25,
        adx_filter: anyFilterOn ? (c.st_adx_filter ? 1 : 0) : 1,
        adx_min: c.st_adx_min || 20,
        mtf_tf: anyFilterOn ? (c.st_mtf_tf || "off") : "15m",
        adaptive: anyFilterOn ? (c.st_adaptive ? 1 : 0) : 1,
        vol_filter: anyFilterOn ? (c.st_vol_filter ? 1 : 0) : 0,
        vol_mult: c.st_vol_mult || 1.1,
        be_roi: anyFilterOn ? (c.st_be_roi_pct || 0) : 25,
        trail_roi: anyFilterOn ? (c.st_trail_roi_pct || 0) : 15,
        cooldown: anyFilterOn ? (c.st_loss_cooldown_bars || 0) : 2
      };
      var qs = Object.keys(q).map(function(k) { return k + "=" + encodeURIComponent(q[k]); }).join("&");
      var url = (base ? (base + "/api/st-backtest") : "/api/st-backtest") + "?" + qs;
      var hdrs = {};
      if (tok) hdrs["X-Bridge-Token"] = tok;
      var pinTok = window.__dsmLS.getItem("dsm_v15_token") || "";
      if (pinTok) hdrs["X-DSM-Token"] = pinTok;

      v79BtBusy = true;
      var box = document.getElementById("v79BtResultBox");
      if (box) box.innerHTML = v79FormatBtHtml();

      fetch(url, { headers: hdrs, cache: "no-store" })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          v79BtBusy = false;
          v79LastBt = d;
          var b2 = document.getElementById("v79BtResultBox");
          if (b2) b2.innerHTML = v79FormatBtHtml();
          if (d && d.ok && typeof window.showSmartToast === "function") window.showSmartToast("✅ " + days + " दिन का बैकटेस्ट मुकाबला तैयार!");
        })
        .catch(function(e) {
          v79BtBusy = false;
          v79LastBt = { ok: false, error: "मुंबई वीपीएस से संपर्क नहीं हुआ — पहले ब्रोकर जोड़ें (" + (e && e.message || "") + ")" };
          var b2 = document.getElementById("v79BtResultBox");
          if (b2) b2.innerHTML = v79FormatBtHtml();
        });
    };

    setTimeout(function() { window.v79RenderProjectMap(); }, 450);
  })();


  /* ================= v80 LIVE REPLAY INTELLIGENT SUPERTREND ARENA + ZERO-TERMIUS VPS UPDATER ================= */
  (function() {
    var V80_RPL_KEY = "dsm_v80_rpl_intel_v1";
    window.v80RplIntel = {
      enabled: false,       /* false = सादा सुपरट्रेंड · true = बुद्धिमान 5-स्तरीय कवच */
      adxOn: true,
      adxMin: 20,
      mtfTf: "15m",         /* 'off' | '15m' | '30m' | '1h' | '4h' */
      adaptive: true,
      volOn: false,
      volMult: 1.1,
      beRoi: 25,
      trailRoi: 15,
      cooldownBars: 2,
      /* Live Replay Session Telemetry */
      blockedCount: 0,
      savedFeeInr: 0,
      smartSlExits: 0,
      consecLosses: 0,
      cooldownUntilTs: 0,
      lastReason: "सादा सुपरट्रेंड मोड (कवच बंद)",
      verdictStatus: "परीक्षा जारी",
      blockedMarkers: []    /* [{ time, price, side, reason }] */
    };

    try {
      var sv = JSON.parse(window.__dsmLS.getItem(V80_RPL_KEY) || "null");
      if (sv && typeof sv === "object") {
        ["enabled","adxOn","adxMin","mtfTf","adaptive","volOn","volMult","beRoi","trailRoi","cooldownBars"].forEach(function(k) {
          if (sv[k] !== undefined) window.v80RplIntel[k] = sv[k];
        });
      }
    } catch (e) {}

    function v80SaveRpl() {
      try {
        var r = window.v80RplIntel;
        window.__dsmLS.setItem(V80_RPL_KEY, JSON.stringify({
          enabled: r.enabled, adxOn: r.adxOn, adxMin: r.adxMin, mtfTf: r.mtfTf,
          adaptive: r.adaptive, volOn: r.volOn, volMult: r.volMult,
          beRoi: r.beRoi, trailRoi: r.trailRoi, cooldownBars: r.cooldownBars
        }));
      } catch (e) {}
    }

    function v80SyncRplBarBtn() {
      var b = document.getElementById("rplIntelBtn");
      if (!b) return;
      var on = !!window.v80RplIntel.enabled;
      b.classList.toggle("on", on);
      b.textContent = on ? "🧠 कवच: ON" : "🧠 कवच: OFF";
    }

    /* Fast ADX(14) at index idx on Replay candles */
    function v80CalcAdxAt(bars, idx, period) {
      var p = period || 14;
      var start = Math.max(1, idx - p * 4);
      var atrS = 0, pS = 0, mS = 0, adx = 0;
      var dxList = [];
      for (var i = start; i <= idx; i++) {
        var h = bars[i].high, l = bars[i].low, pc = bars[i - 1].close;
        var ph = bars[i - 1].high, pl = bars[i - 1].low;
        var tr = Math.max(h - l, Math.abs(h - pc), Math.abs(l - pc));
        var up = h - ph, dn = pl - l;
        var pdm = (up > dn && up > 0) ? up : 0;
        var mdm = (dn > up && dn > 0) ? dn : 0;
        var step = i - start + 1;
        if (step <= p) { atrS += tr; pS += pdm; mS += mdm; }
        else {
          atrS = atrS - (atrS / p) + tr;
          pS = pS - (pS / p) + pdm;
          mS = mS - (mS / p) + mdm;
        }
        var dx = 0;
        if (atrS > 0) {
          var pdi = 100 * (pS / atrS), mdi = 100 * (mS / atrS);
          if (pdi + mdi > 0) dx = 100 * Math.abs(pdi - mdi) / (pdi + mdi);
        }
        dxList.push(dx);
        if (dxList.length === p) {
          var sm = 0; for (var k = 0; k < p; k++) sm += dxList[k];
          adx = sm / p;
        } else if (dxList.length > p) {
          adx = (adx * (p - 1) + dx) / p;
        } else {
          adx = dx;
        }
      }
      return Number(adx.toFixed(1));
    }

    /* Fast Higher-TF Trend Direction directly aggregated from Replay candles (0 network calls!) */
    function v80CalcMtfDirAt(bars, idx, mtfTf) {
      var tfMap = { "15m": 900, "30m": 1800, "1h": 3600, "4h": 14400 };
      var mSec = tfMap[mtfTf] || 0;
      if (!mSec || idx < 30) return 0;
      var curT = bars[idx].time;
      var curBucket = Math.floor(curT / mSec) * mSec;
      var aggMap = {}, keys = [];
      var s0 = Math.max(0, idx - 600);
      for (var i = s0; i <= idx; i++) {
        var b = bars[i];
        var bk = Math.floor(b.time / mSec) * mSec;
        if (bk >= curBucket) continue; /* Strictly completed higher-TF candles only! */
        if (!aggMap[bk]) {
          aggMap[bk] = { time: bk, open: b.open, high: b.high, low: b.low, close: b.close };
          keys.push(bk);
        } else {
          var a = aggMap[bk];
          if (b.high > a.high) a.high = b.high;
          if (b.low < a.low) a.low = b.low;
          a.close = b.close;
        }
      }
      if (keys.length < 14) return 0;
      keys.sort(function(x, y) { return x - y; });
      var mBars = keys.map(function(k) { return aggMap[k]; });
      var per = (typeof st100State !== "undefined" && isFinite(Number(st100State.period))) ? Math.max(1, Math.round(Number(st100State.period))) : 10;
      var mul = (typeof st100State !== "undefined" && isFinite(Number(st100State.multiplier))) ? Math.max(0, Number(st100State.multiplier)) : 2.1;
      if (typeof computeSupertrend100_1 === "function") {
        var stM = computeSupertrend100_1(mBars, "MTF", per, mul);
        if (stM && stM.length) return stM[stM.length - 1].dir || 0;
      }
      return 0;
    }

    /* Layer 5 Intrabar Break-Even & Trailing SL Check on Live Replay */
    window.v80CheckReplaySmartSl = function(rp, curBar, lev, dec) {
      var r = window.v80RplIntel;
      if (!r.enabled || !rp || !curBar || (Number(r.beRoi) <= 0 && Number(r.trailRoi) <= 0)) return null;
      var entry = Number(rp.entry || 0);
      if (entry <= 0) return null;
      var isLong = (rp.side === "long");
      var favPx = isLong ? curBar.high : curBar.low;
      var advPx = isLong ? curBar.low : curBar.high;
      var favRoi = (isLong ? ((favPx - entry) / entry) : ((entry - favPx) / entry)) * lev * 100;
      var advRoi = (isLong ? ((advPx - entry) / entry) : ((entry - advPx) / entry)) * lev * 100;
      rp.peakRoi = Math.max(Number(rp.peakRoi || 0), favRoi);

      var feeBufRoi = 0.0005 * 2 * 1.18 * lev * 100 + 1.0;
      var floorRoi = (typeof rp.smartFloorRoi === "number") ? rp.smartFloorRoi : null;
      if (Number(r.beRoi) > 0 && rp.peakRoi >= Number(r.beRoi)) {
        floorRoi = (floorRoi === null) ? feeBufRoi : Math.max(floorRoi, feeBufRoi);
      }
      if (Number(r.trailRoi) > 0 && rp.peakRoi >= Math.max(Number(r.beRoi), Number(r.trailRoi)) + 5) {
        var trFloor = rp.peakRoi - Number(r.trailRoi);
        floorRoi = (floorRoi === null) ? trFloor : Math.max(floorRoi, trFloor);
      }
      if (floorRoi === null) return null;
      rp.smartFloorRoi = floorRoi;
      var slMove = floorRoi / (lev * 100);
      rp.smartSl = Number((isLong ? entry * (1 + slMove) : entry * (1 - slMove)).toFixed(dec || 1));

      if (advRoi <= floorRoi) {
        r.smartSlExits++;
        return {
          exitPx: rp.smartSl,
          reason: floorRoi > feeBufRoi + 2 ? "🛡️ स्मार्ट ट्रेलिंग SL" : "🛡️ ब्रेक-ईवन सुरक्षा SL"
        };
      }
      return null;
    };

    window.v80OnReplayTradeClosed = function(netInr, exitTime) {
      var r = window.v80RplIntel;
      if (!r.enabled) return;
      if (netInr >= 0) {
        r.consecLosses = 0;
      } else {
        r.consecLosses++;
        var cd = Math.max(0, Math.round(Number(r.cooldownBars) || 0));
        if (cd > 0 && r.consecLosses >= 2) {
          var tfSec = (typeof getTfObj === "function" && getTfObj()) ? (getTfObj().sec || 300) : 300;
          r.cooldownUntilTs = Number(exitTime || 0) + cd * tfSec;
        }
      }
    };

    /* Layers 2-4 + Cooldown Entry Filter on Live Replay Candle Close */
    window.v80EvalReplayIntelFilter = function(bars, idx, flipSide, entryPx, lev, sObj) {
      var r = window.v80RplIntel;
      if (!r.enabled) {
        r.lastReason = "सादा सुपरट्रेंड मोड (कवच बंद)";
        return true;
      }
      var closedBar = bars[idx];
      var reasons = [];
      if (r.cooldownUntilTs > 0 && closedBar.time < r.cooldownUntilTs) {
        reasons.push("कूलडाउन");
      }
      var curAdx = v80CalcAdxAt(bars, idx, 14);
      if (r.adxOn && curAdx < Number(r.adxMin || 20)) {
        reasons.push("साइडवेज़ (ADX " + curAdx + ")");
      }
      if (r.mtfTf && r.mtfTf !== "off") {
        var mDir = v80CalcMtfDirAt(bars, idx, r.mtfTf);
        var wantD = (flipSide === "long") ? 1 : -1;
        if (mDir !== 0 && mDir !== wantD) {
          reasons.push("बड़ा " + r.mtfTf + " उल्टा");
        }
      }
      if (r.volOn && idx >= 20) {
        var vSum = 0;
        for (var j = idx - 20; j < idx; j++) vSum += Number(bars[j].volume || 0);
        var avgV = vSum / 20;
        var vr = avgV > 0 ? (Number(closedBar.volume || 0) / avgV) : 1.0;
        if (avgV > 0 && vr < Number(r.volMult || 1.1)) {
          reasons.push("कम वॉल्यूम (" + vr.toFixed(1) + "x)");
        }
      }
      if (reasons.length > 0) {
        r.blockedCount++;
        var estNotlInr = (typeof dsmautospRpl !== "undefined" ? Number(dsmautospRpl.fundInr || 500) : 500) * lev;
        var estFeeInr = estNotlInr * 0.0005 * 2 * 1.18;
        r.savedFeeInr = Number((r.savedFeeInr + estFeeInr).toFixed(1));
        var lbl = "रोका: " + reasons[0];
        r.lastReason = "🛡️ " + lbl + " (फीस बची ₹" + Math.round(r.savedFeeInr) + ")";
        r.blockedMarkers.unshift({
          time: closedBar.time,
          price: (flipSide === "long") ? closedBar.low : closedBar.high,
          side: flipSide,
          reason: lbl
        });
        if (r.blockedMarkers.length > 40) r.blockedMarkers.length = 40;
        return false;
      }
      r.lastReason = "✅ सभी कवच पास (ADX " + curAdx + ") · एंट्री स्वीकृत";
      return true;
    };

    /* Draw Blocked Shield Badges + Live Moving Break-Even/Trailing SL Line Directly on Replay Chart! */
    window.v80DrawReplayIntelOverlay = function(ctx, b, activePos) {
      var r = window.v80RplIntel;
      if (!r.enabled) return;

      /* 1. Blocked Fake-Flip Shield Markers */
      var mks = r.blockedMarkers || [];
      for (var i = 0; i < mks.length; i++) {
        var mk = mks[i];
        var mx = timeToX(mk.time);
        var my = priceToY(mk.price);
        if (mx === null || my === null || mx < 4 || mx > b.plotW - 4) continue;
        var yOff = (mk.side === "long") ? 18 : -18;
        var cy = Math.max(16, Math.min(b.plotH - 16, my + yOff));
        var txt = "🛡️ " + mk.reason;
        ctx.font = "900 8.5px sans-serif";
        var tw = ctx.measureText(txt).width + 10;
        var bx = Math.max(4, Math.min(b.plotW - tw - 4, mx - tw / 2));
        ctx.fillStyle = "rgba(4, 12, 24, 0.92)";
        ctx.fillRect(bx, cy - 8, tw, 16);
        ctx.strokeStyle = "#00E5FF";
        ctx.lineWidth = 1.1;
        ctx.strokeRect(bx, cy - 8, tw, 16);
        ctx.fillStyle = "#7CE8FF";
        ctx.fillText(txt, bx + 5, cy + 3);
      }

      /* 2. Live Moving Break-Even / Trailing SL Line */
      if (activePos && isFinite(activePos.smartSl) && activePos.smartSl > 0) {
        var sy = priceToY(activePos.smartSl);
        if (sy !== null && sy >= 6 && sy <= b.plotH - 6) {
          ctx.strokeStyle = "#00FFAA";
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 3]);
          ctx.beginPath();
          ctx.moveTo(0, sy);
          ctx.lineTo(b.plotW, sy);
          ctx.stroke();
          ctx.setLineDash([]);
          var slTag = "🛡️ सुरक्षित ट्रेलिंग SL $" + activePos.smartSl + " (शिखर +" + Math.round(activePos.peakRoi || 0) + "%)";
          ctx.font = "900 8.8px ui-monospace, monospace";
          var stw = ctx.measureText(slTag).width + 12;
          var stx = Math.max(6, b.plotW - stw - 8);
          ctx.fillStyle = "#00FFAA";
          ctx.fillRect(stx, sy - 9, stw, 17);
          ctx.fillStyle = "#000000";
          ctx.fillText(slTag, stx + 6, sy + 3);
        }
      }
    };

    /* Interactive Controls + Pass / Disqualify Handlers inside Replay Chart */
    function v83EnsureReplayBotReadyAndRedraw() {
      if (window.v80RplIntel.enabled) {
        if (typeof rplBot !== "undefined" && rplBot) rplBot.enabled = true;
        if (typeof window.dsmautospEnsureReplayInit === "function") window.dsmautospEnsureReplayInit();
        if (typeof syncReplayBotChrome === "function") try { syncReplayBotChrome(); } catch (e) {}
      }
      if (typeof st100State !== "undefined" && st100State) st100State.cacheKey = "";
      if (typeof computeSupertrend10_2 === "function") try { computeSupertrend10_2(); } catch (e) {}
      if (typeof renderReplayBotPanel === "function") renderReplayBotPanel();
      if (typeof renderDrawings === "function") renderDrawings();
    }

    window.v80ToggleReplayIntelQuick = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.v80RplIntel.enabled = !window.v80RplIntel.enabled;
      window.v80RplIntel.verdictStatus = window.v80RplIntel.enabled ? "बुद्धिमान परीक्षा चालू (5 कवच)" : "सादा सुपरट्रेंड मोड";
      window.v80RplIntel.lastReason = window.v80RplIntel.enabled ? "🧠 बुद्धिमान 5-स्तरीय कवच चालू · रीप्ले बॉट सक्रिय — अब Play या 1-टैप बैकटेस्ट चलाएँ" : "⚡ सादा सुपरट्रेंड मोड (कवच बंद)";
      v80SaveRpl();
      v80SyncRplBarBtn();
      v83EnsureReplayBotReadyAndRedraw();
      if (typeof window.showSmartToast === "function") {
        window.showSmartToast(window.v80RplIntel.enabled ? "🧠 रीप्ले में बुद्धिमान सुपरट्रेंड (5 कवच) व बॉट चालू!" : "⚡ रीप्ले में सादा सुपरट्रेंड चालू");
      }
    };

    window.v80SetRplIntelField = function(k, v, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.v80RplIntel[k] = v;
      if (k !== "enabled") window.v80RplIntel.enabled = true;
      window.v80RplIntel.verdictStatus = window.v80RplIntel.enabled ? "बुद्धिमान परीक्षा चालू (5 कवच)" : "सादा सुपरट्रेंड मोड";
      v80SaveRpl();
      v80SyncRplBarBtn();
      v83EnsureReplayBotReadyAndRedraw();
    };

    window.v80PassReplayToLiveVps = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var r = window.v80RplIntel;
      if (typeof window.dsmMasterCfg !== "object") return;
      window.dsmMasterCfg.st_ws_enabled = true;
      window.dsmMasterCfg.st_adx_filter = !!r.adxOn;
      window.dsmMasterCfg.st_adx_min = Number(r.adxMin || 20);
      window.dsmMasterCfg.st_mtf_tf = String(r.mtfTf || "off");
      window.dsmMasterCfg.st_adaptive = !!r.adaptive;
      window.dsmMasterCfg.st_vol_filter = !!r.volOn;
      window.dsmMasterCfg.st_vol_mult = Number(r.volMult || 1.1);
      window.dsmMasterCfg.st_be_roi_pct = Number(r.beRoi || 0);
      window.dsmMasterCfg.st_trail_roi_pct = Number(r.trailRoi || 0);
      window.dsmMasterCfg.st_loss_cooldown_bars = Math.round(Number(r.cooldownBars || 0));
      r.verdictStatus = "✅ पास — लाइव वीपीएस पर लागू";
      if (typeof window.v74SaveMasterConfigAll === "function") window.v74SaveMasterConfigAll(ev);
      if (typeof renderReplayBotPanel === "function") renderReplayBotPanel();
      if (typeof window.showSmartToast === "function") window.showSmartToast("✅ पास! यही बुद्धिमान सेटअप मुंबई वीपीएस लाइव अफसर पर लागू हो गया");
    };

    window.v80DisqualifyReplayIntel = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var r = window.v80RplIntel;
      r.enabled = false;
      r.blockedCount = 0;
      r.savedFeeInr = 0;
      r.smartSlExits = 0;
      r.consecLosses = 0;
      r.cooldownUntilTs = 0;
      r.blockedMarkers = [];
      r.lastReason = "❌ डिसक्वालिफाई — वापस सादा सुपरट्रेंड (लाइव वीपीएस अछूता)";
      r.verdictStatus = "❌ डिसक्वालिफाई";
      v80SaveRpl();
      v80SyncRplBarBtn();
      if (typeof renderReplayBotPanel === "function") renderReplayBotPanel();
      if (typeof renderDrawings === "function") renderDrawings();
      if (typeof window.showSmartToast === "function") window.showSmartToast("❌ बुद्धिमान कवच डिसक्वालिफाई — लाइव वीपीएस पर कोई बदलाव नहीं");
    };

    window.v80RenderReplayIntelCard = function() {
      var r = window.v80RplIntel;
      var tradesCnt = (typeof dsmautospRpl !== "undefined" && dsmautospRpl) ? (dsmautospRpl.wins + dsmautospRpl.losses) : 0;
      var winsCnt = (typeof dsmautospRpl !== "undefined" && dsmautospRpl) ? dsmautospRpl.wins : 0;
      var netInr = (typeof dsmautospRpl !== "undefined" && dsmautospRpl) ? Math.round((dsmautospRpl.fundInr || 500) + (dsmautospRpl.bankLockedInr || 0) - (dsmautospRpl.pocketInr || 500)) : 0;
      var mtfList = ["off", "15m", "30m", "1h", "4h"];
      return '<div class="v80-rpl-arena">'
        + '<div class="v80-rpl-hd">'
        + '  <span>🧠 लाइव रीप्ले परीक्षा · सादा बनाम बुद्धिमान (v80)</span>'
        + '  <span style="font-size:8.4px;color:' + (r.enabled ? '#00FFAA' : '#FFE047') + ';">' + r.verdictStatus + '</span>'
        + '</div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">'
        + '  <button type="button" class="sp-pill-btn ' + (!r.enabled ? 'active' : '') + '" style="height:25px;font-size:9px;" onclick="v80SetRplIntelField(\'enabled\',false,event)">⚡ सादा सुपरट्रेंड</button>'
        + '  <button type="button" class="sp-pill-btn ' + (r.enabled ? 'green-act' : '') + '" style="height:25px;font-size:9px;" onclick="v80SetRplIntelField(\'enabled\',true,event)">🧠 बुद्धिमान (5 कवच)</button>'
        + '</div>'
        + (r.enabled ? (
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px;">'
          + '  <button type="button" class="sp-pill-btn ' + (r.adxOn ? 'green-act' : '') + '" style="height:22px;font-size:8.2px;" onclick="v80SetRplIntelField(\'adxOn\',' + (!r.adxOn) + ',event)">ADX ≥ ' + r.adxMin + '</button>'
          + '  <button type="button" class="sp-pill-btn ' + (r.adaptive ? 'green-act' : '') + '" style="height:22px;font-size:8.2px;" onclick="v80SetRplIntelField(\'adaptive\',' + (!r.adaptive) + ',event)">अडाप्टिव ' + (r.adaptive ? 'ON' : 'OFF') + '</button>'
          + '  <button type="button" class="sp-pill-btn ' + (r.volOn ? 'green-act' : '') + '" style="height:22px;font-size:8.2px;" onclick="v80SetRplIntelField(\'volOn\',' + (!r.volOn) + ',event)">वॉल्यूम ' + (r.volOn ? 'ON' : 'OFF') + '</button>'
          + '</div>'
          + '<div style="display:flex;align-items:center;gap:3px;flex-wrap:wrap;">'
          + '  <span style="font-size:8px;color:#94A3B8;font-weight:800;">बड़ा TF:</span>'
          + mtfList.map(function(m) {
              return '<button type="button" class="sp-pill-btn ' + (r.mtfTf === m ? 'active' : '') + '" style="height:20px;padding:0 6px;font-size:8px;" onclick="v80SetRplIntelField(\'mtfTf\',\'' + m + '\',event)">' + (m === 'off' ? 'बंद' : m) + '</button>';
            }).join("")
          + '</div>'
          + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;">'
          + '  <div><span style="font-size:7.6px;color:#94A3B8;display:block;">ADX सीमा</span><input class="mc-inp" type="number" min="5" max="50" value="' + r.adxMin + '" onchange="v80SetRplIntelField(\'adxMin\',Number(this.value)||20,event)" style="height:22px;font-size:9px;" /></div>'
          + '  <div><span style="font-size:7.6px;color:#94A3B8;display:block;">ब्रेक-ईवन %</span><input class="mc-inp" type="number" min="0" max="200" step="5" value="' + r.beRoi + '" onchange="v80SetRplIntelField(\'beRoi\',Number(this.value)||0,event)" style="height:22px;font-size:9px;" /></div>'
          + '  <div><span style="font-size:7.6px;color:#94A3B8;display:block;">ट्रेलिंग SL %</span><input class="mc-inp" type="number" min="0" max="200" step="5" value="' + r.trailRoi + '" onchange="v80SetRplIntelField(\'trailRoi\',Number(this.value)||0,event)" style="height:22px;font-size:9px;" /></div>'
          + '</div>'
        ) : '')
        + '<div class="v80-rpl-score">'
        + '  <div class="v80-rs-box"><span>कुल ट्रेड (जीत)</span><strong>' + tradesCnt + ' (' + winsCnt + ')</strong></div>'
        + '  <div class="v80-rs-box"><span>रोके झूठे फ्लिप</span><strong style="color:#00E5FF;">' + r.blockedCount + '</strong></div>'
        + '  <div class="v80-rs-box"><span>फीस+GST बचत</span><strong style="color:#FFE047;">₹' + Math.round(r.savedFeeInr) + '</strong></div>'
        + '  <div class="v80-rs-box"><span>शुद्ध परिणाम</span><strong style="color:' + (netInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (netInr >= 0 ? '+' : '') + '₹' + netInr + '</strong></div>'
        + '</div>'
        + '<div style="font-size:8.4px;color:#CBD5E1;background:#020612;border:1px solid #1E293B;border-radius:6px;padding:3px 6px;">' + r.lastReason + '</div>'
        + '<div class="v80-rpl-verdict">'
        + '  <button type="button" class="v80-btn-pass" onclick="v81PromoteReplayToAutobot(event)">➡ चरण 2: ऑटो बॉट में भेजें</button>'
        + '  <button type="button" class="v80-btn-disq" onclick="v80DisqualifyReplayIntel(event)">❌ डिसक्वालिफाई</button>'
        + '</div>'
        + '<div style="margin-top:5px;padding:6px;background:#030712;border:1px solid rgba(255,224,71,0.45);border-radius:8px;">'
        + '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">'
        + '    <span style="font-size:8.8px;font-weight:900;color:#FFE047;">📊 30/60/90 दिन असली डेटा तुलना (सादा बनाम बुद्धिमान)</span>'
        + '  </div>'
        + '  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;">'
        + '    <button type="button" class="bk-btn" style="height:24px;font-size:8.6px;" onclick="v79RunStBacktest(30,event)">30 दिन जांच</button>'
        + '    <button type="button" class="bk-btn" style="height:24px;font-size:8.6px;" onclick="v79RunStBacktest(60,event)">60 दिन जांच</button>'
        + '    <button type="button" class="bk-btn" style="height:24px;font-size:8.6px;" onclick="v79RunStBacktest(90,event)">90 दिन जांच</button>'
        + '  </div>'
        + '  <div id="v79BtResultBox">' + (typeof window.v79GetBtHtml === 'function' ? window.v79GetBtHtml() : '<div style="font-size:8.2px;color:#94A3B8;margin-top:4px;">असली डेल्टा कैंडल पर सादा बनाम बुद्धिमान सुपरट्रेंड की सीधी तुलना देखने हेतु ऊपर बटन दबाएँ।</div>') + '</div>'
        + '</div>'
        + '<div style="margin-top:4px;display:flex;gap:4px;">'
        + '  <button type="button" class="v79-mbtn open" style="flex:1;height:24px;" onclick="v81Open4ModeHistory(\'replay\',event)">📜 चारों मोड का इतिहास देखें</button>'
        + '</div>'
        + '</div>';
    };

    /* 2. Zero-Termius 1-Click GitHub -> Mumbai VPS Auto-Updater Card inside Master Control */
    window.v80RenderVpsAutoUpdaterCard = function() {
      var u = (typeof brokerState !== "undefined" && brokerState && brokerState.vpsUpdater) ? brokerState.vpsUpdater : {};
      var curV = u.current_version || 83;
      var stTxt = u.last_status || "हर 30 सेकंड में हल्की ETag जांच · 0% ट्रेड बाधा (4-परत सुरक्षा)";
      var chkAt = u.last_check_at || "--";
      return '<div class="bk-card" style="border-color:#00FFAA;margin-top:6px;">'
        + '<div class="bk-card-hd"><span style="color:#00FFAA;">🚀 बिना टर्मियस स्वतः वीपीएस अपडेटर (4-परत सुरक्षा)</span><span style="font-size:8.4px;color:#FFE047;">VPS v' + curV + '</span></div>'
        + '<div style="font-size:8.8px;color:#CBD5E1;background:#030812;border:1px solid #1E293B;border-radius:6px;padding:5px 7px;line-height:1.4;">'
        + 'स्थिति: <strong style="color:#00FFAA;">' + String(stTxt).replace(/</g, "&lt;") + '</strong><br>'
        + 'आखिरी जांच: ' + String(chkAt).replace(/</g, "&lt;") + ' · भविष्य में केवल गिटहब अपलोड करें, वीपीएस खुद अपडेट होगा।'
        + '</div>'
        + '<div style="margin-top:5px;">'
        + '  <button type="button" id="v80VpsSelfUpdBtn" class="bk-btn green" style="width:100%;height:30px;font-size:9.6px;" onclick="v80TriggerVpsSelfUpdate(event)">🚀 अभी गिटहब से मुंबई वीपीएस अपडेट करें</button>'
        + '</div>'
        + '</div>';
    };

    window.v80TriggerVpsSelfUpdate = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var base = "", tok = "DSM2026";
      try {
        if (typeof brokerState !== "undefined" && brokerState && brokerState.url) {
          base = String(brokerState.url).trim().replace(/\/+$/, "");
          if (brokerState.token) tok = String(brokerState.token).trim();
        }
      } catch (e) {}
      if (!base) {
        if (typeof window.showSmartToast === "function") window.showSmartToast("पहले सेटिंग/VPS से मुंबई वीपीएस जोड़ें");
        return;
      }
      var btn = document.getElementById("v80VpsSelfUpdBtn");
      if (btn) btn.textContent = "⏳ गिटहब से जांच व 4-परत सत्यापन चल रहा है...";
      var hdrs = { "Content-Type": "application/json" };
      if (tok) hdrs["X-Bridge-Token"] = tok;
      fetch(base + "/api/vps-self-update", { method: "POST", headers: hdrs, body: JSON.stringify({ force: true }) })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          if (d && d.ok) {
            if (typeof window.showSmartToast === "function") window.showSmartToast(d.message || "✅ मुंबई वीपीएस जांच पूरी हुई");
            if (btn) btn.textContent = d.updated ? "✅ अपडेट लागू — 3 सेकंड में पुनः जुड़ेगा" : "✅ वीपीएस पहले से नवीनतम संस्करण पर है";
            if (d.updated) setTimeout(function() { if (typeof syncBrokerNow === "function") syncBrokerNow(true); }, 3500);
          } else {
            if (typeof window.showSmartToast === "function") window.showSmartToast("⚠ " + ((d && d.error) || "अपडेट विफल"));
            if (btn) btn.textContent = "🚀 अभी गिटहब से मुंबई वीपीएस अपडेट करें";
          }
        })
        .catch(function() {
          if (btn) btn.textContent = "🚀 अभी गिटहब से मुंबई वीपीएस अपडेट करें";
          if (typeof window.showSmartToast === "function") window.showSmartToast("⚠ मुंबई वीपीएस से संपर्क नहीं हो सका");
        });
    };

    setTimeout(v80SyncRplBarBtn, 300);
  })();


  /* ================= v81 4-STAGE PIPELINE (REPLAY -> AUTOBOT -> MANUAL -> LIVE DELTA) + 4-MODE SEPARATE HISTORY CENTER ================= */
  (function() {
    var V81_PIPE_KEY = "dsm_v81_pipeline_v1";
    var V81_RPL_HIST_KEY = "dsm_v81_replay_history_v1";
    var v81HistTab = "manual";
    var v81RealTaxCache = null;

    window.v81Pipeline = {
      autobotPromoted: false,
      autobotCfg: null,
      manualFinalQueued: false,
      manualFinalCfg: null,
      lastPromotedAt: ""
    };

    try {
      var sp = JSON.parse(window.__dsmLS.getItem(V81_PIPE_KEY) || "null");
      if (sp && typeof sp === "object") Object.assign(window.v81Pipeline, sp);
    } catch (e) {}

    function v81SavePipe() {
      try { window.__dsmLS.setItem(V81_PIPE_KEY, JSON.stringify(window.v81Pipeline)); } catch (e) {}
    }

    function v81Inr(n) {
      var num = Number(n) || 0;
      return (num < 0 ? "-" : "") + "₹" + Math.abs(Math.round(num)).toLocaleString("en-IN");
    }
    function v81Esc(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    function v81FmtTime(ts) {
      if (!ts) return "--";
      var d = new Date(Number(ts) > 1e11 ? Number(ts) : Number(ts) * 1000);
      return d.toLocaleString("hi-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
    }

    /* Persist & Restore Replay Trade History across sessions (up to 300 trades) */
    window.v81SaveReplayHistory = function() {
      try {
        if (typeof dsmautospRpl !== "undefined" && dsmautospRpl && Array.isArray(dsmautospRpl.trades)) {
          window.__dsmLS.setItem(V81_RPL_HIST_KEY, JSON.stringify(dsmautospRpl.trades.slice(0, 300)));
        }
      } catch (e) {}
    };
    window.v81LoadReplayHistory = function() {
      try {
        var saved = JSON.parse(window.__dsmLS.getItem(V81_RPL_HIST_KEY) || "[]");
        if (Array.isArray(saved) && saved.length && typeof dsmautospRpl !== "undefined" && dsmautospRpl) {
          if (!dsmautospRpl.trades || !dsmautospRpl.trades.length) {
            dsmautospRpl.trades = saved.slice(0, 300);
          }
        }
      } catch (e) {}
    };

    /* Sync Floating Replay Strip UI whenever Replay Intel mode toggles */
    window.v81SyncReplayFloatingStrip = function() {
      var on = !!(window.v80RplIntel && window.v80RplIntel.enabled);
      var tag = document.getElementById("v81RisModeTag");
      var btn = document.getElementById("v81RisTogBtn");
      if (tag) {
        tag.className = "v81-ris-tag" + (on ? " intel-on" : "");
        tag.textContent = on ? "🧠 रीप्ले: बुद्धिमान (5 कवच)" : "⚡ रीप्ले: सादा ST";
      }
      if (btn) {
        btn.classList.toggle("on", on);
        btn.textContent = on ? "🧠 कवच: चालू" : "🧠 बुद्धिमान कवच";
      }
    };
    var _origV80Tog = window.v80ToggleReplayIntelQuick;
    window.v80ToggleReplayIntelQuick = function(ev) {
      if (typeof _origV80Tog === "function") _origV80Tog(ev);
      window.v81SyncReplayFloatingStrip();
    };
    var _origV80Disq = window.v80DisqualifyReplayIntel;
    window.v80DisqualifyReplayIntel = function(ev) {
      if (typeof _origV80Disq === "function") _origV80Disq(ev);
      window.v81SyncReplayFloatingStrip();
    };

    /* STAGE 1 -> STAGE 2: Promote Tested Replay Strategy to Demo Auto-Bot */
    window.v81PromoteReplayToAutobot = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var r = window.v80RplIntel || {};
      var snap = {
        useIntel: !!r.enabled,
        adxOn: !!r.adxOn,
        adxMin: Number(r.adxMin || 20),
        mtfTf: String(r.mtfTf || "off"),
        adaptive: !!r.adaptive,
        volOn: !!r.volOn,
        volMult: Number(r.volMult || 1.1),
        beRoi: Number(r.beRoi || 0),
        trailRoi: Number(r.trailRoi || 0),
        cooldownBars: Number(r.cooldownBars || 0),
        stPeriod: (typeof st100State !== "undefined" && st100State.period) ? Number(st100State.period) : 10,
        stMult: (typeof st100State !== "undefined" && isFinite(Number(st100State.multiplier))) ? Number(st100State.multiplier) : 2.1
      };
      window.v81Pipeline.autobotPromoted = true;
      window.v81Pipeline.autobotCfg = snap;
      window.v81Pipeline.lastPromotedAt = new Date().toLocaleTimeString("hi-IN");
      v81SavePipe();
      if (window.v80RplIntel) window.v80RplIntel.verdictStatus = "✅ चरण 2 (ऑटो बॉट) में भेजा गया";
      if (typeof renderReplayBotPanel === "function") renderReplayBotPanel();
      if (typeof window.showSmartToast === "function") {
        window.showSmartToast("✅ चरण 1 → 2: सेटअप डेमो ऑटो-बॉट में भेज दिया गया (लाइव डेल्टा अछूता)");
      }
    };

    /* STAGE 2 -> STAGE 3: Promote Auto-Bot Setup to Manual Final Approval */
    window.v81PromoteAutobotToManualFinal = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var cfg = window.v81Pipeline.autobotCfg || {
        useIntel: false, adxOn: false, adxMin: 20, mtfTf: "off", adaptive: false, volOn: false, volMult: 1.1,
        beRoi: 0, trailRoi: 0, cooldownBars: 0,
        stPeriod: (typeof st100State !== "undefined" && st100State.period) ? Number(st100State.period) : 10,
        stMult: (typeof st100State !== "undefined" && isFinite(Number(st100State.multiplier))) ? Number(st100State.multiplier) : 2.1
      };
      window.v81Pipeline.manualFinalQueued = true;
      window.v81Pipeline.manualFinalCfg = cfg;
      window.v81Pipeline.lastPromotedAt = new Date().toLocaleTimeString("hi-IN");
      v81SavePipe();
      if (typeof renderAutoTradePanel === "function") renderAutoTradePanel();
      if (typeof window.showSmartToast === "function") {
        window.showSmartToast("✅ चरण 2 → 3: सेटअप मैनुअल फाइनल स्वीकृति के लिए तैयार है");
      }
    };

    /* STAGE 3 -> STAGE 4: Finalize Directly to Delta Exchange India LIVE Mumbai VPS (Tested or Direct!) */
    window.v81FinalizeToDeltaLive = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.dsmMasterCfg !== "object") return;
      var src = window.v81Pipeline.manualFinalCfg || window.v81Pipeline.autobotCfg;
      if (src) {
        window.dsmMasterCfg.st_period = Number(src.stPeriod || window.dsmMasterCfg.st_period || 1);
        window.dsmMasterCfg.st_mult = Number(src.stMult !== undefined ? src.stMult : (window.dsmMasterCfg.st_mult || 1.0));
        window.dsmMasterCfg.st_ws_enabled = true;
        window.dsmMasterCfg.st_adx_filter = !!(src.useIntel && src.adxOn);
        window.dsmMasterCfg.st_adx_min = Number(src.adxMin || 20);
        window.dsmMasterCfg.st_mtf_tf = (src.useIntel && src.mtfTf) ? String(src.mtfTf) : "off";
        window.dsmMasterCfg.st_adaptive = !!(src.useIntel && src.adaptive);
        window.dsmMasterCfg.st_vol_filter = !!(src.useIntel && src.volOn);
        window.dsmMasterCfg.st_vol_mult = Number(src.volMult || 1.1);
        window.dsmMasterCfg.st_be_roi_pct = src.useIntel ? Number(src.beRoi || 0) : 0;
        window.dsmMasterCfg.st_trail_roi_pct = src.useIntel ? Number(src.trailRoi || 0) : 0;
        window.dsmMasterCfg.st_loss_cooldown_bars = src.useIntel ? Math.round(Number(src.cooldownBars || 0)) : 0;
      }
      window.v81Pipeline.manualFinalQueued = false;
      v81SavePipe();
      if (typeof window.v74SaveMasterConfigAll === "function") window.v74SaveMasterConfigAll(ev);
      if (typeof renderBrokerPanel === "function") renderBrokerPanel();
      if (typeof window.showSmartToast === "function") {
        window.showSmartToast("🚀 फाइनल स्वीकृति पूरी — डेल्टा एक्सचेंज इंडिया 24x7 लाइव वीपीएस पर लागू!");
      }
    };

    window.v81ResetAutobotToClassic = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.v81Pipeline.autobotPromoted = false;
      window.v81Pipeline.autobotCfg = null;
      v81SavePipe();
      if (typeof renderAutoTradePanel === "function") renderAutoTradePanel();
      if (typeof window.showSmartToast === "function") window.showSmartToast("⚡ डेमो ऑटो-बॉट वापस सादे सुपरट्रेंड फ्लिप पर");
    };

    /* v83 Shared 5-Layer Mathematical Helpers (Used identically by Replay 1Y Backtest, Live Replay & Stage 2 Demo Auto-Bot!) */
    window.v83BuildAdxSeries = function(bars, period) {
      var n = (bars && bars.length) || 0;
      var out = new Array(n);
      for (var z = 0; z < n; z++) out[z] = 0;
      if (n < 3) return out;
      var p = Math.max(2, Number(period) || 14);
      var atrS = 0, pS = 0, mS = 0, adx = 0, dxSum = 0;
      for (var i = 1; i < n; i++) {
        var h = bars[i].high, l = bars[i].low, pc = bars[i - 1].close;
        var ph = bars[i - 1].high, pl = bars[i - 1].low;
        var tr = Math.max(h - l, Math.abs(h - pc), Math.abs(l - pc));
        var up = h - ph, dn = pl - l;
        var pdm = (up > dn && up > 0) ? up : 0;
        var mdm = (dn > up && dn > 0) ? dn : 0;
        if (i <= p) { atrS += tr; pS += pdm; mS += mdm; }
        else { atrS = atrS - (atrS / p) + tr; pS = pS - (pS / p) + pdm; mS = mS - (mS / p) + mdm; }
        var dx = 0;
        if (atrS > 0) {
          var pdi = 100 * (pS / atrS), mdi = 100 * (mS / atrS);
          if (pdi + mdi > 0) dx = 100 * Math.abs(pdi - mdi) / (pdi + mdi);
        }
        if (i < p * 2) { dxSum += dx; adx = dx; }
        else if (i === p * 2) { adx = dxSum / p; }
        else { adx = (adx * (p - 1) + dx) / p; }
        out[i] = Number(adx.toFixed(1));
      }
      return out;
    };

    window.v83BuildMtfDirMap = function(bars, mtfTf, period, mult) {
      var tfMap = { "15m": 900, "30m": 1800, "1h": 3600, "4h": 14400 };
      var mSec = tfMap[mtfTf] || 0;
      if (!mSec || !bars || bars.length < 30 || typeof computeSupertrend100_1 !== "function") return null;
      var agg = {}, keys = [];
      for (var i = 0; i < bars.length; i++) {
        var b = bars[i], bk = Math.floor(b.time / mSec) * mSec;
        if (!agg[bk]) { agg[bk] = { time: bk, open: b.open, high: b.high, low: b.low, close: b.close }; keys.push(bk); }
        else {
          var a = agg[bk];
          if (b.high > a.high) a.high = b.high;
          if (b.low < a.low) a.low = b.low;
          a.close = b.close;
        }
      }
      if (keys.length < 10) return null;
      keys.sort(function(x, y) { return x - y; });
      var mBars = keys.map(function(k) { return agg[k]; });
      var stM = computeSupertrend100_1(mBars, "MTF", period || 10, mult !== undefined ? mult : 2.1);
      if (!stM || stM.length !== mBars.length) return null;
      var dirMap = {};
      for (var j = 0; j < mBars.length; j++) dirMap[mBars[j].time + mSec] = stM[j].dir || 0;
      return dirMap;
    };

    window.v83GetMtfFromMap = function(dirMap, barTime, mtfTf) {
      var tfMap = { "15m": 900, "30m": 1800, "1h": 3600, "4h": 14400 };
      var mSec = tfMap[mtfTf] || 0;
      if (!dirMap || !mSec) return 0;
      var bk = Math.floor(barTime / mSec) * mSec;
      return dirMap[bk] || 0;
    };

    /* Stage 2 Full 5-Layer Runtime Filter Check for Demo Auto-Bot (ADX + MTF + Volume + Cooldown) */
    window.v81CheckAutobotPromotedFilter = function(sig, symId) {
      var p = window.v81Pipeline;
      if (!p || !p.autobotPromoted || !p.autobotCfg || !p.autobotCfg.useIntel) return true;
      var c = p.autobotCfg;
      if (typeof candles === "undefined" || !candles || candles.length < 30) return true;
      var idx = candles.length - 2;
      var bar = candles[idx];
      if (!bar) return true;
      if (c.adxOn) {
        var adxArr = window.v83BuildAdxSeries(candles.slice(Math.max(0, idx - 80), idx + 1), 14);
        var curAdx = adxArr.length ? adxArr[adxArr.length - 1] : 25;
        if (curAdx < Number(c.adxMin || 20)) {
          if (typeof dsmautosp !== "undefined") dsmautosp.statusNote = "🛡️ ऑटो-बॉट कवच: साइडवेज़ बाज़ार (ADX " + curAdx + " < " + c.adxMin + ") पर एंट्री रोकी";
          return false;
        }
      }
      if (c.mtfTf && c.mtfTf !== "off") {
        var mMap = window.v83BuildMtfDirMap(candles, c.mtfTf, c.stPeriod || 10, c.stMult !== undefined ? c.stMult : 2.1);
        var mDir = window.v83GetMtfFromMap(mMap, bar.time, c.mtfTf);
        var wantD = (sig && sig.side === "long") ? 1 : -1;
        if (mDir !== 0 && mDir !== wantD) {
          if (typeof dsmautosp !== "undefined") dsmautosp.statusNote = "🛡️ ऑटो-बॉट कवच: बड़ा टाइमफ्रेम (" + c.mtfTf + ") विपरीत दिशा में";
          return false;
        }
      }
      if (c.volOn && idx >= 20) {
        var vs = 0; for (var i = idx - 20; i < idx; i++) vs += Number(candles[i].volume || 0);
        var av = vs / 20;
        if (av > 0 && (Number(bar.volume || 0) / av) < Number(c.volMult || 1.1)) {
          if (typeof dsmautosp !== "undefined") dsmautosp.statusNote = "🛡️ ऑटो-बॉट कवच: कम वॉल्यूम पर झूठी एंट्री रोकी गई";
          return false;
        }
      }
      return true;
    };

    /* Stage 2 Intrabar Smart Profit Guardian (Break-Even + Trailing SL) for Demo Auto-Bot */
    window.v83CheckAutobotSmartSl = function(fp, livePx) {
      var p = window.v81Pipeline;
      if (!p || !p.autobotPromoted || !p.autobotCfg || !p.autobotCfg.useIntel || !fp || !livePx) return null;
      var c = p.autobotCfg;
      if (Number(c.beRoi || 0) <= 0 && Number(c.trailRoi || 0) <= 0) return null;
      var entry = Number(fp.entry || 0);
      var lev = Math.max(1, Number(fp.leverage || 25));
      if (entry <= 0) return null;
      var isLong = (fp.side === "long");
      var curRoi = (isLong ? ((livePx - entry) / entry) : ((entry - livePx) / entry)) * lev * 100;
      fp.peakRoi = Math.max(Number(fp.peakRoi || 0), curRoi);
      var feeBuf = 0.0005 * 2 * 1.18 * lev * 100 + 1.0;
      var fl = (typeof fp.smartFloorRoi === "number") ? fp.smartFloorRoi : null;
      if (Number(c.beRoi) > 0 && fp.peakRoi >= Number(c.beRoi)) fl = (fl === null) ? feeBuf : Math.max(fl, feeBuf);
      if (Number(c.trailRoi) > 0 && fp.peakRoi >= Math.max(Number(c.beRoi), Number(c.trailRoi)) + 5) {
        fl = (fl === null) ? (fp.peakRoi - Number(c.trailRoi)) : Math.max(fl, fp.peakRoi - Number(c.trailRoi));
      }
      if (fl === null) return null;
      fp.smartFloorRoi = fl;
      if (curRoi <= fl) {
        return { exitPx: livePx, reason: fl > feeBuf + 2 ? "🛡️ ऑटो स्मार्ट ट्रेलिंग SL" : "🛡️ ऑटो ब्रेक-ईवन SL" };
      }
      return null;
    };

    /* Stage 2 Card inside Left Auto-Bot Panel (Shows BOTH Real Mumbai VPS Live Strip + Independent ₹500 Demo Auto-Bot!) */
    window.v81RenderAutobotStageCard = function() {
      var p = window.v81Pipeline;
      var hasProm = !!(p.autobotPromoted && p.autobotCfg && p.autobotCfg.useIntel);
      var cntAb = (typeof dsmautosp !== "undefined" && dsmautosp && Array.isArray(dsmautosp.closedHistory)) ? dsmautosp.closedHistory.length : 0;
      var vpsConn = !!(typeof brokerState !== "undefined" && brokerState && brokerState.connected);
      var vpsCoin = (window.dsmMasterCfg && window.dsmMasterCfg.coin) || "ETH";
      var vpsTf = (window.dsmMasterCfg && window.dsmMasterCfg.tf) || "5m";
      var vpsBalInr = vpsConn && brokerState.wallet ? Math.round((Number(brokerState.wallet.balance_usd || 0)) * (Number(typeof USD_INR !== "undefined" ? USD_INR : 85))) : 0;
      return '<div class="v81-pipe-card">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 6px;border-radius:7px;background:' + (vpsConn ? 'rgba(0,255,170,0.10)' : 'rgba(255,224,71,0.08)') + ';border:1px solid ' + (vpsConn ? 'rgba(0,255,170,0.45)' : 'rgba(255,224,71,0.35)') + ';font-size:8.6px;">'
        + '  <span style="color:' + (vpsConn ? '#00FFAA' : '#FFE047') + ';font-weight:900;">' + (vpsConn ? ('🟢 मुंबई वीपीएस 24x7 लाइव · ' + vpsCoin + ' ' + vpsTf + ' · ₹' + vpsBalInr) : '⚪ मुंबई वीपीएस (रियल डेल्टा से जोड़ें)') + '</span>'
        + '  <button type="button" class="v79-mbtn open" style="height:20px;font-size:8px;" onclick="v78OpenMasterFromBot(event)">🔗 लाइव</button>'
        + '</div>'
        + '<div style="display:flex;justify-content:space-between;align-items:center;font-size:9.6px;font-weight:900;color:#00FFAA;">'
        + '  <span>⚡ चरण 2: स्वतंत्र डेमो ऑटो-बॉट (₹500 अभ्यास)</span>'
        + '  <span style="color:#FFE047;font-size:8.4px;">' + (hasProm ? '🧠 रीप्ले पास 5-कवच' : 'सादा ST फ्लिप') + '</span>'
        + '</div>'
        + '<div class="v81-pipe-steps">'
        + '  <div class="v81-pstep done">1. रीप्ले लैब</div>'
        + '  <div class="v81-pstep cur">2. ऑटो बॉट</div>'
        + '  <div class="v81-pstep">3. मैनुअल फाइनल</div>'
        + '  <div class="v81-pstep">4. रियल डेल्टा</div>'
        + '</div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">'
        + '  <button type="button" class="v80-btn-pass" style="height:26px;font-size:8.6px;" onclick="v81PromoteAutobotToManualFinal(event)">➡ चरण 3: मैनुअल फाइनल भेजें</button>'
        + '  <button type="button" class="v79-mbtn edit" style="height:26px;font-size:8.6px;" onclick="v81Open4ModeHistory(\'autobot\',event)">📜 ऑटो इतिहास (' + cntAb + ')</button>'
        + '</div>'
        + (hasProm ? '<button type="button" class="v79-mbtn" style="width:100%;height:22px;" onclick="v81ResetAutobotToClassic(event)">↺ वापस सादा सुपरट्रेंड फ्लिप</button>' : '')
        + '</div>';
    };

    /* Clean Master Control Card (Replaces cluttered intelligent filters in Live VPS Master Control!) */
    window.v81RenderMasterCleanWsAndPipeline = function(c) {
      var tel = (typeof brokerState !== "undefined" && brokerState && brokerState.stTelemetry) ? brokerState.stTelemetry : {};
      var wsOn = !!tel.ws_connected;
      var wsTxt = wsOn ? ("⚡ चालू (" + (tel.ws_latency_ms || 25) + "ms)") : (c.st_ws_enabled ? "⏳ जुड़ रहा / REST" : "REST मोड");
      var execTxt = tel.last_exec_ms ? (tel.last_exec_ms + "ms") : "--";
      var p = window.v81Pipeline;
      var hasQueued = !!(p && p.manualFinalQueued && p.manualFinalCfg);

      return '<div class="bk-card" style="border-color:#00E5FF;margin-top:6px;">'
        + '<div class="bk-card-hd"><span style="color:#00E5FF;">⚡ अल्ट्रा-फास्ट वेबसॉकेट गति व 4-चरण स्वीकृति (v83)</span><span style="font-size:8.4px;color:#00FFAA;">24x7 शुद्ध फ्लिप</span></div>'
        + '<div class="v79-tel-strip">'
        + '  <div class="v79-tel-cell"><span>वेबसॉकेट गति</span><strong style="color:' + (wsOn ? '#00FFAA' : '#FFE047') + ';">' + wsTxt + '</strong></div>'
        + '  <div class="v79-tel-cell"><span>ऑर्डर रफ़्तार</span><strong>' + execTxt + '</strong></div>'
        + '  <div class="v79-tel-cell"><span>लाइव नियम</span><strong style="color:#FFE047;">शुद्ध ST फ्लिप</strong></div>'
        + '</div>'
        + '<div class="mc-row" style="margin-bottom:5px;">'
        + '  <div><span class="bk-row-t">⚡ अल्ट्रा-फास्ट वेबसॉकेट धारा</span><span class="bk-row-s">कैंडल क्लोज़ पर मिलीसेकंड एंट्री · टूटने पर सुरक्षित REST बैकअप</span></div>'
        + '  <button class="bk-tog ' + (c.st_ws_enabled ? 'on' : '') + '" onclick="v74McSet(\'st_ws_enabled\',' + (!c.st_ws_enabled) + ',event)">' + (c.st_ws_enabled ? 'ON' : 'OFF') + '</button>'
        + '</div>'
        + '<div class="v81-pipe-steps" style="margin-bottom:5px;">'
        + '  <div class="v81-pstep">1. रीप्ले लैब</div>'
        + '  <div class="v81-pstep">2. ऑटो बॉट</div>'
        + '  <div class="v81-pstep ' + (hasQueued ? 'done' : '') + '">3. मैनुअल</div>'
        + '  <div class="v81-pstep cur">4. लाइव डेल्टा</div>'
        + '</div>'
        + (hasQueued
            ? '<div style="font-size:8.8px;color:#FFE047;background:#040812;border:1px solid rgba(255,224,71,0.45);border-radius:6px;padding:5px 7px;margin-bottom:5px;">✅ चरण 3 (मैनुअल) से एक सेटअप लाइव स्वीकृति के लिए तैयार है।<br><button type="button" class="v80-btn-pass" style="width:100%;margin-top:5px;" onclick="v81FinalizeToDeltaLive(event)">🚀 डेल्टा एक्सचेंज इंडिया लाइव पर फाइनल करें</button></div>'
            : '<div style="font-size:8.5px;color:#94A3B8;margin-bottom:5px;">बुद्धिमान सुपरट्रेंड व नई रणनीतियाँ पहले केवल <strong>रीप्ले चार्ट</strong> में परखी जाएँगी — आपका 24x7 लाइव अफसर शुद्ध सुपरट्रेंड फ्लिप पर सुरक्षित चल रहा है।</div>'
          )
        + '<div class="mc-grid-2">'
        + '  <button type="button" class="bk-btn" style="height:28px;font-size:9px;" onclick="closeBrokerPanel();dsmSwitchProfile(\'replay\',event);">🔬 रीप्ले प्रयोगशाला खोलें</button>'
        + '  <button type="button" class="bk-btn gold" style="height:28px;font-size:9px;" onclick="v81Open4ModeHistory(\'real\',event)">📜 4-मोड पूरा इतिहास</button>'
        + '</div>'
        + '</div>';
    };

    /* ================= UNIFIED 4-MODE SEPARATE TRADE HISTORY CENTER ================= */
    window.v81Open4ModeHistory = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v81HistTab = (["manual","autobot","replay","real"].indexOf(tab) !== -1) ? tab : "manual";
      if (typeof closeBrokerPanel === "function") try { closeBrokerPanel(); } catch (e) {}
      if (typeof closeAutoTradePanel === "function") try { closeAutoTradePanel(); } catch (e) {}
      if (typeof closeReplayBotPanel === "function") try { closeReplayBotPanel(); } catch (e) {}
      if (typeof openWalletSubView === "function") {
        if (typeof walletOpen !== "undefined" && !walletOpen && typeof toggleWalletModal === "function") {
          toggleWalletModal(ev);
        }
        openWalletSubView("history", ev);
      }
      if (v81HistTab === "real") v81FetchRealHistSummary();
    };

    window.v81Set4ModeHistTab = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v81HistTab = (["manual","autobot","replay","real"].indexOf(tab) !== -1) ? tab : "manual";
      var wb = document.getElementById("walletBody");
      if (wb) window.v81Render4ModeHistoryCenter(wb);
      if (v81HistTab === "real") v81FetchRealHistSummary();
    };

    function v81FetchRealHistSummary() {
      var base = "", tok = "DSM2026";
      try {
        if (typeof brokerState !== "undefined" && brokerState && brokerState.url) {
          base = String(brokerState.url).trim().replace(/\/+$/, "");
          if (brokerState.token) tok = String(brokerState.token).trim();
        }
      } catch (e) {}
      if (!base) return;
      var hdrs = {};
      if (tok) hdrs["X-Bridge-Token"] = tok;
      fetch(base + "/api/tax-report?fy=ALL&source=all", { headers: hdrs, cache: "no-store" })
        .then(function(r) { return r.ok ? r.json() : null; })
        .then(function(d) {
          if (d && d.ok) {
            v81RealTaxCache = d;
            var wb = document.getElementById("walletBody");
            if (wb && typeof walletSubView !== "undefined" && walletSubView === "history" && v81HistTab === "real") {
              window.v81Render4ModeHistoryCenter(wb);
            }
          }
        }).catch(function() {});
    }

    function v81RenderTradeList(rows, emptyMsg) {
      if (!rows || !rows.length) {
        return '<div class="wl-empty" style="padding:18px 10px;">' + v81Esc(emptyMsg) + '</div>';
      }
      return rows.slice(0, 120).map(function(r) {
        var up = Number(r.pnlInr || 0) >= 0;
        var sideUp = String(r.side || "").toLowerCase() === "long" || String(r.side || "").toLowerCase() === "buy";
        return '<div class="wl-item-card" style="gap:3px;padding:7px 9px;">'
          + '<div class="wl-row-between">'
          + '  <span style="font-size:10.8px;font-weight:900;color:#FFFFFF;">'
          + '    <span style="color:' + (sideUp ? '#00FFAA' : '#FF4D6A') + ';">' + (sideUp ? '▲ LONG' : '▼ SHORT') + '</span> · ' + v81Esc(r.sym || 'ETHUSD') + ' (' + (r.lots || 1) + 'L)'
          + '  </span>'
          + '  <span style="font-family:monospace;font-size:11.5px;font-weight:900;color:' + (up ? '#00FFAA' : '#FF4D6A') + ';">' + (up ? '+' : '') + v81Inr(r.pnlInr) + '</span>'
          + '</div>'
          + '<div class="wl-row-between">'
          + '  <span style="font-size:9.2px;color:#CBD5E1;">$' + (r.entry || '--') + ' → $' + (r.exit || '--') + (r.feeInr ? (' · फीस ₹' + Math.round(r.feeInr)) : '') + (r.reason ? (' · ' + v81Esc(r.reason)) : '') + '</span>'
          + '  <span style="font-size:8.6px;color:#FFE047;font-family:monospace;">' + v81FmtTime(r.ts) + '</span>'
          + '</div>'
          + '</div>';
      }).join("");
    }

    window.v81Render4ModeHistoryCenter = function(container) {
      if (!container) return;
      window.v81LoadReplayHistory();

      /* Gather strictly isolated histories per mode */
      var manRows = [];
      if (typeof walletState !== "undefined" && walletState && Array.isArray(walletState.trades)) {
        for (var i = 0; i < walletState.trades.length; i++) {
          var t = walletState.trades[i];
          if (t && !t.isAutoBot) {
            manRows.push({
              ts: t.ts || Date.now(), sym: t.sym || t.symbol || "ETHUSD", side: t.side || "long",
              lots: t.lots || 1, entry: t.entry, exit: t.exit, feeInr: t.feeInr || 0,
              pnlInr: Number(t.pnlInr || 0), reason: t.reason || "मैनुअल क्लोज़"
            });
          }
        }
      }

      var abRows = [];
      if (typeof dsmautosp !== "undefined" && dsmautosp && Array.isArray(dsmautosp.closedHistory)) {
        for (var j = 0; j < dsmautosp.closedHistory.length; j++) {
          var a = dsmautosp.closedHistory[j];
          if (a) {
            abRows.push({
              ts: a.ts || Date.now(), sym: a.sym || "ETHUSD", side: a.side || "long",
              lots: a.lots || 1, entry: a.entry, exit: a.exit, feeInr: a.feeInr || 0,
              pnlInr: Number(a.pnlInr || 0), reason: a.reason || "ऑटो-बॉट फ्लिप"
            });
          }
        }
      }

      var rplRows = [];
      if (typeof dsmautospRpl !== "undefined" && dsmautospRpl && Array.isArray(dsmautospRpl.trades)) {
        for (var k = 0; k < dsmautospRpl.trades.length; k++) {
          var r = dsmautospRpl.trades[k];
          if (r) {
            rplRows.push({
              ts: r.ts || r.exitTime || Date.now(), sym: r.sym || "ETHUSD", side: r.side || "long",
              lots: r.lots || 1, entry: r.entry, exit: r.exit, feeInr: r.feeInr || 0,
              pnlInr: Number(r.pnlInr || 0), reason: r.reason || "रीप्ले फ्लिप"
            });
          }
        }
      }

      function calcStats(arr) {
        var wins = 0, net = 0, fees = 0;
        for (var x = 0; x < arr.length; x++) {
          var p = Number(arr[x].pnlInr || 0);
          if (p > 0) wins++;
          net += p;
          fees += Number(arr[x].feeInr || 0);
        }
        return { cnt: arr.length, winPct: arr.length ? Math.round((wins / arr.length) * 100) : 0, net: net, fees: fees };
      }

      var bodyHtml = "";
      if (v81HistTab === "manual") {
        var sm = calcStats(manRows);
        var mBal = (typeof walletState !== "undefined" && walletState) ? Math.round(walletState.manualBalanceInr || 500) : 500;
        bodyHtml =
          '<div class="v81-hkpi-row">'
          + '  <div class="v81-hkpi"><span>मैनुअल ट्रेड</span><strong>' + sm.cnt + '</strong></div>'
          + '  <div class="v81-hkpi"><span>जीत प्रतिशत</span><strong style="color:#00E5FF;">' + sm.winPct + '%</strong></div>'
          + '  <div class="v81-hkpi"><span>बैलेंस (₹500 बेस)</span><strong style="color:#FFE047;">₹' + mBal + '</strong></div>'
          + '  <div class="v81-hkpi"><span>शुद्ध P&amp;L</span><strong style="color:' + (sm.net >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (sm.net >= 0 ? '+' : '') + v81Inr(sm.net) + '</strong></div>'
          + '</div>'
          + '<div class="v81-pipe-card" style="padding:6px 8px;">'
          + '  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">'
          + '    <span style="font-size:9px;color:#CBD5E1;font-weight:800;">चरण 3 (मैनुअल) — यहाँ से सीधे लाइव डेल्टा के लिए फाइनल कर सकते हैं</span>'
          + '    <button type="button" class="v80-btn-pass" style="height:24px;padding:0 8px;font-size:8.4px;white-space:nowrap;" onclick="v81FinalizeToDeltaLive(event)">🚀 लाइव फाइनल</button>'
          + '  </div>'
          + '</div>'
          + v81RenderTradeList(manRows, "अभी मैनुअल मोड में कोई बंद ट्रेड नहीं है — मैनुअल टैब में चार्ट पर ट्रेड करते ही यहाँ रिकॉर्ड दिखेगा।");
      } else if (v81HistTab === "autobot") {
        var sa = calcStats(abRows);
        var aBal = (typeof dsmautosp !== "undefined" && dsmautosp) ? Math.round(dsmautosp.futFundInr || 500) : 500;
        bodyHtml =
          '<div class="v81-hkpi-row">'
          + '  <div class="v81-hkpi"><span>ऑटो-बॉट ट्रेड</span><strong>' + sa.cnt + '</strong></div>'
          + '  <div class="v81-hkpi"><span>जीत प्रतिशत</span><strong style="color:#00E5FF;">' + sa.winPct + '%</strong></div>'
          + '  <div class="v81-hkpi"><span>ऑटो फंड</span><strong style="color:#FFE047;">₹' + aBal + '</strong></div>'
          + '  <div class="v81-hkpi"><span>शुद्ध P&amp;L</span><strong style="color:' + (sa.net >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (sa.net >= 0 ? '+' : '') + v81Inr(sa.net) + '</strong></div>'
          + '</div>'
          + v81RenderTradeList(abRows, "अभी डेमो ऑटो-बॉट में कोई बंद ट्रेड नहीं है — लाइव डेल्टा चार्ट पर अगला सुपरट्रेंड फ्लिप होते ही यहाँ दर्ज होगा।");
      } else if (v81HistTab === "replay") {
        var sr = calcStats(rplRows);
        var blk = (window.v80RplIntel && window.v80RplIntel.blockedCount) || 0;
        bodyHtml =
          '<div class="v81-hkpi-row">'
          + '  <div class="v81-hkpi"><span>रीप्ले ट्रेड</span><strong>' + sr.cnt + '</strong></div>'
          + '  <div class="v81-hkpi"><span>जीत प्रतिशत</span><strong style="color:#00E5FF;">' + sr.winPct + '%</strong></div>'
          + '  <div class="v81-hkpi"><span>रोके झूठे फ्लिप</span><strong style="color:#FFE047;">' + blk + '</strong></div>'
          + '  <div class="v81-hkpi"><span>शुद्ध P&amp;L</span><strong style="color:' + (sr.net >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (sr.net >= 0 ? '+' : '') + v81Inr(sr.net) + '</strong></div>'
          + '</div>'
          + v81RenderTradeList(rplRows, "अभी रीप्ले मोड में कोई बंद ट्रेड नहीं है — रीप्ले 1Y चलाते ही हर ट्रेड यहाँ स्थायी रूप से सेव होगा।");
      } else {
        var rep = v81RealTaxCache;
        var L = (rep && rep.ledger) || {};
        var recOrds = (typeof brokerState !== "undefined" && brokerState && Array.isArray(brokerState.orderHistory)) ? brokerState.orderHistory : [];
        bodyHtml =
          '<div class="v81-hkpi-row">'
          + '  <div class="v81-hkpi"><span>कुल रिकॉर्ड</span><strong>' + (rep ? rep.total_db_rows : '--') + '</strong></div>'
          + '  <div class="v81-hkpi"><span>टर्नओवर</span><strong style="color:#00E5FF;">' + (rep ? v81Inr(L.turnover_inr) : '--') + '</strong></div>'
          + '  <div class="v81-hkpi"><span>फीस+GST</span><strong style="color:#FFB300;">' + (rep ? v81Inr(L.comm_total_inr) : '--') + '</strong></div>'
          + '  <div class="v81-hkpi"><span>शुद्ध परिणाम</span><strong style="color:' + ((L.net_trading_inr || 0) >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (rep ? v81Inr(L.net_trading_inr) : 'लोड हो रहा...') + '</strong></div>'
          + '</div>'
          + '<div style="margin-bottom:7px;display:flex;gap:5px;">'
          + '  <button type="button" class="v15-btn sm grn" style="flex:1;" onclick="closeWalletModal();openDsmV15Hub(event);">📑 पूरा टैक्स-14 लेज़र व आईटीआर खोलें</button>'
          + '</div>'
          + (recOrds.length ? recOrds.slice(0, 25).map(function(o) {
              var isBuy = String(o.side || "").toLowerCase() === "buy";
              return '<div class="wl-item-card" style="gap:3px;padding:7px 9px;">'
                + '<div class="wl-row-between">'
                + '  <span style="font-size:10.6px;font-weight:900;color:#FFFFFF;"><span style="color:' + (isBuy ? '#00FFAA' : '#FF4D6A') + ';">' + (isBuy ? '▲ BUY' : '▼ SELL') + '</span> · ' + v81Esc(o.product_symbol || 'ETHUSD') + ' (' + (o.size || 1) + 'L)</span>'
                + '  <span style="font-size:9.6px;color:#FFE047;font-family:monospace;">$' + (o.average_fill_price || o.limit_price || '--') + '</span>'
                + '</div>'
                + '<div class="wl-row-between">'
                + '  <span style="font-size:8.8px;color:#94A3B8;">असली डेल्टा ऑर्डर · ' + v81Esc(o.state || 'closed') + '</span>'
                + '  <span style="font-size:8.4px;color:#7CE8FF;">' + v81Esc(String(o.created_at || '').slice(0, 16).replace('T', ' ')) + '</span>'
                + '</div></div>';
            }).join("") : '<div class="wl-empty">डेल्टा एक्सचेंज इंडिया के ताज़ा ऑर्डर मुंबई वीपीएस से लोड हो रहे हैं।</div>');
      }

      container.innerHTML =
        '<div class="wl-sub-head">'
        + '  <button class="wl-back-btn" onclick="openWalletSubView(null,event)">← वापस</button>'
        + '  <span style="font-size:12px;font-weight:900;color:#FFFFFF;">📜 चारों मोड का अलग-अलग इतिहास</span>'
        + '</div>'
        + '<div class="v81-hist-tabs">'
        + '  <button type="button" class="v81-htab ' + (v81HistTab === 'manual' ? 'active' : '') + '" onclick="v81Set4ModeHistTab(\'manual\',event)">👤 मैनुअल (' + manRows.length + ')</button>'
        + '  <button type="button" class="v81-htab ' + (v81HistTab === 'autobot' ? 'active' : '') + '" onclick="v81Set4ModeHistTab(\'autobot\',event)">⚡ बॉट (' + abRows.length + ')</button>'
        + '  <button type="button" class="v81-htab ' + (v81HistTab === 'replay' ? 'active' : '') + '" onclick="v81Set4ModeHistTab(\'replay\',event)">⏪ रीप्ले (' + rplRows.length + ')</button>'
        + '  <button type="button" class="v81-htab ' + (v81HistTab === 'real' ? 'active' : '') + '" onclick="v81Set4ModeHistTab(\'real\',event)">🔗 डेल्टा</button>'
        + '</div>'
        + bodyHtml;
    };

    setTimeout(function() {
      window.v81LoadReplayHistory();
      window.v81SyncReplayFloatingStrip();
    }, 400);
  })();
