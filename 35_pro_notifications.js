/* DSM PRIME EXCHANGE INDIA v89 — PLUGIN MODULE 35: 35_pro_notifications.js */
/* 100% Isolated Professional Phone Notification Center:
   - 10m Candle-Close SuperTrend Flip Signal Alerts
   - DSMAUTOSP Trade Exit Report (Exact Entry/Exit Price, Net PnL USD/INR, Exact IST HH:MM:SS & ms)
   - DSMAUTOSP New Trade Entry Report
   - True Lock-Screen Web Push Subscription + Live Chime + Hindi Voice + Vibration + 100-Alert History */
(function() {
  "use strict";

  var V89_CFG_KEY = "dsm_v89_notif_cfg_v1";
  var V89_SEEN_KEY = "dsm_v89_seen_alerts_v1";
  var V89_HIST_KEY = "dsm_v89_cached_alerts_v1";

  var v89State = {
    open: false,
    full: false,
    tab: "status",
    editStyle: "trade_flip",
    newRuleType: "candle_close",
    studioLoaded: false,
    templates: {
      trade_flip: {
        title: "⚡ DSM PRIME EXCHANGE INDIA | {टाइमफ्रेम} {सिग्नल} फ्लिप | {लाभ}",
        body: "1. लाभ/हानि: {लाभ}\n2. एंट्री/एग्ज़िट: {एग्ज़िट} | नई एंट्री: {एंट्री} ({लॉट}L, {लीवरेज}x)\n3. समय व अवधि: लगा {एंट्री_समय} | बंद {एग्ज़िट_समय} | चला {कुल_अवधि}\n4. कुल शुल्क (जीएसटी सहित): {शुल्क}\n5. दिन व समय: {दिन_महीना} | {समय} ({रफ़्तार})\n6. कैंडल: {कैंडल}\n7. कारण: {कारण}"
      },
      custom_candle: {
        title: "⏰ DSM PRIME EXCHANGE INDIA | {टाइमफ्रेम} कैंडल बंद | {कॉइन} ({सिग्नल})",
        body: "1. कॉइन व क्लोज़ भाव: {कॉइन} | क्लोज़ {भाव}\n2. कैंडल पहचान: {कैंडल}\n3. सुपरट्रेंड दिशा: {सिग्नल} | {कारण}\n4. दिन व समय: {दिन_महीना} | {समय}"
      },
      custom_schedule: {
        title: "🗓️ DSM PRIME EXCHANGE INDIA | समय अलर्ट ({समय})",
        body: "संदेश: {संदेश}\nलाइव भाव: {कॉइन} {भाव}\nदिन व तारीख: {दिन_महीना} | {समय}"
      },
      custom_price: {
        title: "🎯 DSM PRIME EXCHANGE INDIA | प्राइस अलर्ट | {कॉइन} {भाव}",
        body: "लक्ष्य भाव पार: {संदेश}\nवर्तमान भाव: {कॉइन} {भाव}\nदिन व समय: {दिन_महीना} | {समय}"
      }
    },
    rules: [],
    cfUrl: "",
    unread: 0,
    alerts: [],
    pushStatus: { push_ready: false, lib_installed: false, vapid_ready: false, public_key: "", sub_count: 0 },
    seenIds: {},
    bannerTimer: null,
    firstSyncDone: false,
    cfg: {
      enabled: true,
      onSignal: true,
      onExit: true,
      onEntry: true,
      sound: true,
      voice: true,
      vibrate: true,
      localOfflineAlert: true,
      bannerCard: true
    }
  };

  function v89Esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function v89LoadStore() {
    try {
      var c = JSON.parse((window.__dsmLS && window.__dsmLS.getItem(V89_CFG_KEY)) || "null");
      if (c && typeof c === "object") Object.assign(v89State.cfg, c);
    } catch (e) {}
    try {
      var sn = JSON.parse((window.__dsmLS && window.__dsmLS.getItem(V89_SEEN_KEY)) || "[]");
      if (Array.isArray(sn)) {
        for (var i = 0; i < sn.length; i++) v89State.seenIds[sn[i]] = 1;
      }
    } catch (e) {}
    try {
      var hs = JSON.parse((window.__dsmLS && window.__dsmLS.getItem(V89_HIST_KEY)) || "[]");
      if (Array.isArray(hs)) v89State.alerts = hs;
    } catch (e) {}
  }

  function v97SyncBannerPrefToSw() {
    var flag = (v89State.cfg.bannerCard !== false);
    try {
      if ("caches" in window) {
        caches.open("dsm-v97-prefs").then(function(c) {
          c.put("/__v97_banner_pref__", new Response(JSON.stringify({ bannerCard: flag }), {
            headers: { "Content-Type": "application/json" }
          }));
        }).catch(function() {});
      }
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: "DSM_SET_BANNER_PREF", enabled: flag });
      }
    } catch (e) {}
  }

  function v89SaveCfg() {
    try {
      if (window.__dsmLS) window.__dsmLS.setItem(V89_CFG_KEY, JSON.stringify(v89State.cfg));
    } catch (e) {}
    v97SyncBannerPrefToSw();
    window.v98DetectAndSyncDeviceMetrics();
    var _v98ResT = null;
    window.addEventListener("resize", function() {
      clearTimeout(_v98ResT);
      _v98ResT = setTimeout(function() { window.v98DetectAndSyncDeviceMetrics(); }, 350);
    });
  }

  function v89SaveSeen() {
    try {
      var ks = Object.keys(v89State.seenIds);
      if (ks.length > 260) {
        var trimmed = ks.slice(ks.length - 200);
        v89State.seenIds = {};
        for (var i = 0; i < trimmed.length; i++) v89State.seenIds[trimmed[i]] = 1;
        ks = trimmed;
      }
      if (window.__dsmLS) window.__dsmLS.setItem(V89_SEEN_KEY, JSON.stringify(ks));
    } catch (e) {}
  }

  function v89SaveAlertsCache() {
    try {
      if (window.__dsmLS) window.__dsmLS.setItem(V89_HIST_KEY, JSON.stringify(v89State.alerts.slice(0, 100)));
    } catch (e) {}
  }

  function v89GetBridgeCreds() {
    var base = "", tok = "DSM2026";
    try {
      if (typeof brokerState !== "undefined" && brokerState) {
        if (brokerState.url) base = String(brokerState.url).trim().replace(/\/+$/, "");
        if (brokerState.token) tok = String(brokerState.token).trim();
      }
      if (!base && window.__dsmLS) {
        var sBk = JSON.parse(window.__dsmLS.getItem("dsm_delta_broker_v1") || "null");
        if (sBk && sBk.url) base = String(sBk.url).trim().replace(/\/+$/, "");
        if (sBk && sBk.token) tok = String(sBk.token).trim();
      }
    } catch (e) {}
    return { base: base, tok: tok };
  }

  function v89ApiFetch(path, method, bodyObj) {
    var c = v89GetBridgeCreds();
    if (!c.base) return Promise.reject(new Error("वीपीएस जुड़ा नहीं है"));
    var hdrs = { "Content-Type": "application/json" };
    if (c.tok) hdrs["X-Bridge-Token"] = c.tok;
    var opts = { method: method || "GET", headers: hdrs, cache: "no-store" };
    if (bodyObj !== undefined && bodyObj !== null) opts.body = JSON.stringify(bodyObj);
    return fetch(c.base + path, opts).then(function(r) { return r.json(); });
  }

  function v89UrlB64ToUint8(b64Str) {
    var pad = "=".repeat((4 - (b64Str.length % 4)) % 4);
    var b64 = (b64Str + pad).replace(/-/g, "+").replace(/_/g, "/");
    var raw = atob(b64);
    var arr = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return arr;
  }

  function v89PlayChime(kind) {
    if (!v89State.cfg.sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var notes = (kind === "exit")
        ? [784, 1046.5, 1318.5]
        : (kind === "signal" ? [659.25, 987.77] : [880, 1174.66]);
      notes.forEach(function(freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        var t0 = ctx.currentTime + idx * 0.11;
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.30);
      });
      setTimeout(function() { try { ctx.close(); } catch (e) {} }, 900);
    } catch (e) {}
  }

  function v89ShowInAppBanner(al) {
    var el = document.getElementById("v89AlertBanner");
    if (!el || !al) return;
    var cls = "sig";
    if (al.kind === "exit") cls = (Number(al.pnl_inr || 0) >= 0) ? "win" : "loss";
    else if (al.kind === "entry") cls = "ent";
    el.className = "open " + cls;
    el.innerHTML = '<div class="v89-bn-top">'
      + '<strong>' + v89Esc(al.title || "DSM PRIME EXCHANGE INDIA अलर्ट") + '</strong>'
      + '<span class="v89-bn-tm">' + v89Esc(al.ist_time || "") + '</span>'
      + '</div>'
      + '<div class="v89-bn-body">' + v89Esc(al.body || "") + '</div>';
    if (v89State.bannerTimer) clearTimeout(v89State.bannerTimer);
    v89State.bannerTimer = setTimeout(function() {
      el.classList.remove("open");
    }, 6500);
  }

  var v97CrestImgCache = null;

  function v97GetCrestImage() {
    if (v97CrestImgCache && v97CrestImgCache.complete && v97CrestImgCache.naturalWidth > 0) {
      return Promise.resolve(v97CrestImgCache);
    }
    return new Promise(function(resolve) {
      try {
        var im = new Image();
        im.crossOrigin = "anonymous";
        im.onload = function() { v97CrestImgCache = im; resolve(im); };
        im.onerror = function() { resolve(null); };
        im.src = "./icon-192.png";
      } catch (e) { resolve(null); }
    });
  }

  function v97RR(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function v97Fit(ctx, text, maxW) {
    var s = String(text || "").replace(/\s+/g, " ").trim();
    if (!s) return "";
    if (ctx.measureText(s).width <= maxW) return s;
    while (s.length > 4 && ctx.measureText(s + "...").width > maxW) s = s.slice(0, -1);
    return s + "...";
  }

  window.v98GetDeviceBannerMetrics = function() {
    var sw = (window.screen && Number(window.screen.width)) || window.innerWidth || 360;
    var sh = (window.screen && Number(window.screen.height)) || window.innerHeight || 780;
    var dpr = Math.max(1, Math.min(3.5, Number(window.devicePixelRatio || 1)));
    var dpW = Math.round(Math.min(sw, sh));
    var dpH = Math.round(Math.max(sw, sh));
    var pxW = Math.round(dpW * dpr);
    var bannerW = 800, fontBoost = 1.04;
    if (pxW > 1120) { bannerW = 1080; fontBoost = 1.0; }
    else if (pxW > 760) { bannerW = 960; fontBoost = 1.0; }
    var bannerH = Math.round(bannerW * 0.5);
    return {
      dpW: dpW, dpH: dpH, dpr: Math.round(dpr * 100) / 100, pxW: pxW,
      bannerW: bannerW, bannerH: bannerH, fontBoost: fontBoost,
      label: dpW + "×" + dpH + "dp · " + dpr.toFixed(1) + "x DPI → " + bannerW + "×" + bannerH + " फुल-ब्लीड"
    };
  };

  window.v98DetectAndSyncDeviceMetrics = function() {
    var m = window.v98GetDeviceBannerMetrics();
    v89State.deviceMetrics = m;
    try {
      if ("caches" in window) {
        caches.open("dsm-v97-prefs").then(function(c) {
          c.put("/__v98_device_metrics__", new Response(JSON.stringify(m), {
            headers: { "Content-Type": "application/json" }
          }));
        }).catch(function() {});
      }
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: "DSM_SET_DEVICE_METRICS", metrics: m });
      }
    } catch (e) {}
    return m;
  };

  window.v97RenderBannerDataUrl = function(al) {
    return v97GetCrestImage().then(function(crest) {
      try {
        var devM = window.v98GetDeviceBannerMetrics();
        var outW = devM.bannerW || 800;
        var outH = devM.bannerH || 400;
        var fb = devM.fontBoost || 1.0;
        var fs = function(px) { return Math.round(px * fb * 10) / 10; };

        var cv = document.createElement("canvas");
        cv.width = outW; cv.height = outH;
        var ctx = cv.getContext("2d");
        if (!ctx) return null;
        ctx.scale(outW / 800, outH / 400);
        var W = 800, H = 400;

        var bodyLines = String((al && al.body) || "").split("\n").map(function(x) { return x.trim(); }).filter(Boolean);
        var card = (al && al.card && typeof al.card === "object") ? al.card : {
          style: String((al && (al.style || al.kind)) || "trade_flip"),
          pnl_ok: (al && Number(al.pnl_inr || 0) > 0) ? true : ((al && Number(al.pnl_inr || 0) < 0) ? false : null),
          badge: ((al && al.tf) ? (al.tf + " ") : "") + "LIVE ALERT",
          sym: String((al && al.symbol) || "ETHUSD"),
          pnl: bodyLines[0] || String((al && al.title) || "DSM PRIME EXCHANGE INDIA"),
          exit_line: bodyLines[1] || "लाइव सिस्टम अपडेट",
          entry_line: bodyLines[2] || "24x7 ऑटो-ट्रेड सक्रिय",
          fee_line: "0.05% + 18% GST",
          candle_pat: bodyLines[4] || "पक्की बंद कैंडल",
          candle_ohlc: "",
          dur_line: "",
          reason_line: bodyLines[5] || bodyLines[0] || String((al && al.body) || ""),
          date_hi: String((al && al.ist_time) || ""),
          time_hi: "",
          speed: (al && al.exec_ms) ? (al.exec_ms + "ms") : "24x7 लाइव"
        };

        var style = String(card.style || "trade_flip");
        var accent = "#FFE047", accentBg = "rgba(255,224,71,0.15)";
        if (style === "trade_flip") {
          if (card.pnl_ok === true) { accent = "#00FFAA"; accentBg = "rgba(0,255,170,0.15)"; }
          else if (card.pnl_ok === false) { accent = "#FF4D6A"; accentBg = "rgba(255,77,106,0.17)"; }
        } else if (style === "custom_candle") { accent = "#00E5FF"; accentBg = "rgba(0,229,255,0.15)"; }
        else if (style === "custom_price") { accent = "#C084FC"; accentBg = "rgba(192,132,252,0.17)"; }

        var bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, "#02050D"); bg.addColorStop(0.5, "#081022"); bg.addColorStop(1, "#02050D");
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        ctx.strokeStyle = "rgba(212,175,55,0.08)"; ctx.lineWidth = 1;
        for (var gx = 28; gx < W - 16; gx += 64) { ctx.beginPath(); ctx.moveTo(gx, 10); ctx.lineTo(gx, H - 10); ctx.stroke(); }
        for (var gy = 26; gy < H - 12; gy += 52) { ctx.beginPath(); ctx.moveTo(10, gy); ctx.lineTo(W - 10, gy); ctx.stroke(); }

        v97RR(ctx, 5, 5, W - 10, H - 10, 16); ctx.strokeStyle = "#D4AF37"; ctx.lineWidth = 2.6; ctx.stroke();
        v97RR(ctx, 11, 11, W - 22, H - 22, 12); ctx.strokeStyle = "rgba(255,224,71,0.28)"; ctx.lineWidth = 1; ctx.stroke();

        var L = 22, R = W - 22, IW = R - L;
        if (crest) {
          ctx.save(); ctx.beginPath(); ctx.arc(L + 24, 44, 23, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
          ctx.drawImage(crest, L + 1, 21, 46, 46); ctx.restore();
          ctx.beginPath(); ctx.arc(L + 24, 44, 24, 0, Math.PI * 2); ctx.strokeStyle = "#FFE047"; ctx.lineWidth = 2; ctx.stroke();
        }
        var bx = crest ? (L + 58) : L;
        ctx.fillStyle = "#FFE047"; ctx.font = "900 " + fs(22) + "px sans-serif"; ctx.fillText("DSM PRIME EXCHANGE INDIA", bx, 41);
        ctx.fillStyle = "#94A3B8"; ctx.font = "700 " + fs(11.5) + "px sans-serif"; ctx.fillText("DS MARKO RBMTH5S COMPANY  |  24x7 VERIFIED REPORT", bx, 59);

        var bTxt = String(card.badge || "LIVE ALERT");
        ctx.font = "900 " + fs(14) + "px sans-serif";
        var bw = Math.min(230, Math.max(128, ctx.measureText(bTxt).width + 28));
        v97RR(ctx, R - bw, 26, bw, 33, 16); ctx.fillStyle = accentBg; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = accent; ctx.textAlign = "center"; ctx.fillText(v97Fit(ctx, bTxt, bw - 16), R - bw * 0.5, 47); ctx.textAlign = "left";

        ctx.strokeStyle = "rgba(212,175,55,0.48)"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(L, 74); ctx.lineTo(R, 74); ctx.stroke();

        var gap = 10, leftW = Math.round(IW * 0.43), rightW = IW - leftW - gap, r2Y = 82, r2H = 78;
        v97RR(ctx, L, r2Y, leftW, r2H, 10); ctx.fillStyle = "rgba(4,10,22,0.94)"; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = "#94A3B8"; ctx.font = "700 " + fs(11.5) + "px sans-serif"; ctx.fillText(style === "trade_flip" ? "1. शुद्ध लाभ / हानि (शुल्क सहित)" : "1. मुख्य सिग्नल व लाइव भाव", L + 12, r2Y + 20);
        ctx.fillStyle = accent; ctx.font = "900 " + fs(22) + "px sans-serif"; ctx.fillText(v97Fit(ctx, card.pnl || "--", leftW - 22), L + 12, r2Y + 51);
        ctx.fillStyle = "#CBD5E1"; ctx.font = "700 " + fs(11) + "px sans-serif"; ctx.fillText(v97Fit(ctx, String(card.sym || "ETHUSD") + " · डेल्टा एक्सचेंज इंडिया", leftW - 22), L + 12, r2Y + 70);

        var rx = L + leftW + gap;
        v97RR(ctx, rx, r2Y, rightW, r2H, 10); ctx.fillStyle = "rgba(4,10,22,0.94)"; ctx.fill(); ctx.strokeStyle = "#263449"; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = "#7CE8FF"; ctx.font = "700 " + fs(11.5) + "px sans-serif"; ctx.fillText("2. एंट्री व एग्ज़िट विवरण", rx + 12, r2Y + 20);
        ctx.fillStyle = "#F8FAFC"; ctx.font = "800 " + fs(14) + "px sans-serif"; ctx.fillText(v97Fit(ctx, card.exit_line || "सिस्टम सक्रिय", rightW - 22), rx + 12, r2Y + 44);
        ctx.fillStyle = "#00FFAA"; ctx.font = "800 " + fs(14) + "px sans-serif"; ctx.fillText(v97Fit(ctx, card.entry_line || "नया ट्रेड तैयार", rightW - 22), rx + 12, r2Y + 67);

        var r3Y = 168, r3H = 74, feeW = Math.round(IW * 0.39), canW = IW - feeW - gap;
        v97RR(ctx, L, r3Y, feeW, r3H, 10); ctx.fillStyle = "rgba(4,10,22,0.94)"; ctx.fill(); ctx.strokeStyle = "#263449"; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = "#FFE047"; ctx.font = "700 " + fs(11.5) + "px sans-serif"; ctx.fillText("3. कुल शुल्क (ब्रोकरेज + 18% GST)", L + 12, r3Y + 20);
        ctx.fillStyle = "#FFFFFF"; ctx.font = "800 " + fs(14.5) + "px sans-serif"; ctx.fillText(v97Fit(ctx, card.fee_line || "0.05% + 18% GST", feeW - 22), L + 12, r3Y + 47);
        ctx.fillStyle = "#94A3B8"; ctx.font = "700 " + fs(10.5) + "px sans-serif"; ctx.fillText("सटीक डेल्टा इंडिया दर", L + 12, r3Y + 65);

        var cx = L + feeW + gap;
        v97RR(ctx, cx, r3Y, canW, r3H, 10); ctx.fillStyle = "rgba(4,10,22,0.94)"; ctx.fill(); ctx.strokeStyle = "#263449"; ctx.lineWidth = 1.2; ctx.stroke();
        var cPat = String(card.candle_pat || "");
        var cOhlc = String(card.candle_ohlc || "");
        if (!cPat && card.candle_line) {
          var spC = String(card.candle_line).split(" (O:");
          cPat = spC[0] || String(card.candle_line);
          cOhlc = spC[1] ? ("O:" + spC[1].replace(/\)$/, "")) : "";
        }
        ctx.fillStyle = "#00E5FF"; ctx.font = "700 " + fs(11.5) + "px sans-serif"; ctx.fillText("4. बंद कैंडल पहचान व संपूर्ण भाव (O/H/L/C)", cx + 12, r3Y + 20);
        ctx.fillStyle = "#FFFFFF"; ctx.font = "800 " + fs(13.5) + "px sans-serif"; ctx.fillText(v97Fit(ctx, cPat || "पक्की बंद कैंडल", canW - 22), cx + 12, r3Y + 43);
        ctx.fillStyle = "#FFE047"; ctx.font = "700 " + fs(12.2) + "px monospace"; ctx.fillText(v97Fit(ctx, cOhlc || ("क्लोज़: " + (card.sym || "ETHUSD")), canW - 22), cx + 12, r3Y + 64);

        var r4Y = 250, r4H = 44;
        v97RR(ctx, L, r4Y, IW, r4H, 9); ctx.fillStyle = "rgba(6,24,36,0.92)"; ctx.fill(); ctx.strokeStyle = "rgba(0,229,255,0.45)"; ctx.lineWidth = 1.2; ctx.stroke();
        var durTxt = String(card.dur_line || "").trim()
          || (card.entry_time ? ("ट्रेड लगा: " + card.entry_time + " | बंद: " + (card.exit_time || card.time_hi || "") + " | चला: " + (card.duration_hi || "पूर्ण")) : ("सिग्नल समय: " + (card.time_hi || (al && al.ist_time) || "") + " | 24x7 स्वचालित मॉनिटर"));
        ctx.fillStyle = "#7CE8FF"; ctx.font = "700 " + fs(10.5) + "px sans-serif"; ctx.fillText("5. ट्रेड समय व कुल अवधि (दिन · घंटे · मिनट · सेकंड)", L + 12, r4Y + 16);
        ctx.fillStyle = "#FFFFFF"; ctx.font = "800 " + fs(13.2) + "px sans-serif"; ctx.fillText(v97Fit(ctx, durTxt, IW - 24), L + 12, r4Y + 35);

        var r5Y = 302, r5H = 44;
        v97RR(ctx, L, r5Y, IW, r5H, 9); ctx.fillStyle = "rgba(20,17,8,0.90)"; ctx.fill(); ctx.strokeStyle = "rgba(255,224,71,0.45)"; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = "#FFE047"; ctx.font = "700 " + fs(10.5) + "px sans-serif"; ctx.fillText("6. ट्रेड कारण / कस्टम संदेश", L + 12, r5Y + 16);
        ctx.fillStyle = "#F8FAFC"; ctx.font = "800 " + fs(13) + "px sans-serif"; ctx.fillText(v97Fit(ctx, card.reason_line || (al && al.body) || "", IW - 24), L + 12, r5Y + 35);

        var r6Y = 354, r6H = 28;
        v97RR(ctx, L, r6Y, IW, r6H, 7); ctx.fillStyle = "rgba(5,12,24,0.96)"; ctx.fill(); ctx.strokeStyle = "#1E293B"; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = "#FFE047"; ctx.font = "800 " + fs(12.5) + "px sans-serif"; ctx.fillText(v97Fit(ctx, "दिन व तारीख: " + (card.date_hi || (al && al.ist_time) || ""), IW * 0.48), L + 12, r6Y + 19);
        ctx.fillStyle = "#7CE8FF"; ctx.textAlign = "center"; ctx.fillText(v97Fit(ctx, card.time_hi ? ("समय: " + card.time_hi) : "", IW * 0.28), L + IW * 0.64, r6Y + 19);
        ctx.fillStyle = "#00FFAA"; ctx.textAlign = "right"; ctx.fillText(v97Fit(ctx, "रफ़्तार: " + (card.speed || "24x7"), IW * 0.24), R - 12, r6Y + 19); ctx.textAlign = "left";

        return cv.toDataURL("image/png");
      } catch (e) { return null; }
    });
  };

  function v89ShowNativeOsNotif(al) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    var wantBanner = (v89State.cfg.bannerCard !== false);
    var prepP = wantBanner ? window.v97RenderBannerDataUrl(al) : Promise.resolve(null);
    prepP.then(function(dynUrl) {
      var collapsedBody = (dynUrl && al && al.card)
        ? ((al.card.sym || "ETHUSD") + " | " + (al.card.pnl || "") + " | नीचे खींचकर पूरा लाइव बैनर कार्ड देखें")
        : String((al && al.body) || "");
      var opts = {
        body: collapsedBody,
        icon: "./icon-192.png",
        badge: "./badge-96.png",
        tag: "dsm_" + String((al && (al.style || al.kind)) || "live") + "_" + String((al && al.id) || Date.now()),
        renotify: true,
        vibrate: v89State.cfg.vibrate ? [180, 70, 180, 70, 240] : undefined
      };
      if (dynUrl) opts.image = dynUrl;
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(function(reg) {
            if (reg && reg.showNotification) reg.showNotification(String((al && al.title) || "DSM PRIME EXCHANGE INDIA"), opts);
          }).catch(function() {
            try { new Notification(String((al && al.title) || "DSM PRIME EXCHANGE INDIA"), opts); } catch (e) {}
          });
        } else {
          new Notification(String((al && al.title) || "DSM PRIME EXCHANGE INDIA"), opts);
        }
      } catch (e) {}
    });
  }

  function v89ShouldNotifyKind(kind) {
    if (!v89State.cfg.enabled) return false;
    if (kind === "signal") return !!v89State.cfg.onSignal;
    if (kind === "exit") return !!v89State.cfg.onExit;
    if (kind === "entry") return !!v89State.cfg.onEntry;
    return true;
  }

  function v89DispatchLocalAlert(al) {
    if (!al || !v89ShouldNotifyKind(al.kind)) return;
    v89ShowInAppBanner(al);
    var _isMasterMuted = (typeof window.v98IsVoiceMuted === "function" && window.v98IsVoiceMuted());
    if (!_isMasterMuted) v89PlayChime(al.kind);
    if (v89State.cfg.vibrate && navigator.vibrate) {
      try { navigator.vibrate([160, 60, 160]); } catch (e) {}
    }
    v89ShowNativeOsNotif(al);
    if (v89State.cfg.voice && !document.hidden && !_isMasterMuted) {
      if (typeof window.v92SpeakLiveAlert === "function") {
        try { window.v92SpeakLiveAlert(al); } catch (e) {}
      } else if (typeof window.dsmSpeakText === "function") {
        var spkLine = String(al.title || "") + "। " + String(al.body || "");
        try { window.dsmSpeakText(spkLine, null); } catch (e) {}
      }
    }
  }

  function v89SyncBadges() {
    var cnt = Math.max(0, Number(v89State.unread || 0));
    var b1 = document.getElementById("v89PattiBadge");
    var b2 = document.getElementById("v89BkBellBadge");
    [b1, b2].forEach(function(el) {
      if (!el) return;
      el.textContent = cnt > 9 ? "9+" : String(cnt);
      el.style.display = cnt > 0 ? "inline-flex" : "none";
    });
    var btnL = document.getElementById("v89NotifBtn");
    if (btnL) btnL.classList.toggle("active", !!v89State.open);
  }

  function v89InjectStylesAndDom() {
    if (!document.getElementById("v89NotifStyles")) {
      var st = document.createElement("style");
      st.id = "v89NotifStyles";
      st.textContent = ""
        + "#v89AlertBanner{position:fixed;top:calc(8px + var(--sat,0px));left:50%;transform:translate(-50%,-150%);z-index:9960;width:min(380px,calc(100vw - 20px));background:rgba(3,7,15,0.98);border:1.5px solid #FFE047;border-radius:12px;padding:9px 12px;box-shadow:0 12px 34px rgba(0,0,0,0.92);cursor:pointer;transition:transform 0.22s ease,opacity 0.22s ease;opacity:0;pointer-events:none;color:#F8FAFC;font-family:system-ui,-apple-system,\"Noto Sans Devanagari\",sans-serif;}"
        + "#v89AlertBanner.open{transform:translate(-50%,0);opacity:1;pointer-events:auto;}"
        + "#v89AlertBanner.win{border-color:#00FFAA;}"
        + "#v89AlertBanner.loss{border-color:#FF4D6A;}"
        + "#v89AlertBanner.ent{border-color:#00E5FF;}"
        + ".v89-bn-top{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;font-weight:900;color:#FFE047;margin-bottom:3px;}"
        + "#v89AlertBanner.win .v89-bn-top{color:#00FFAA;}"
        + "#v89AlertBanner.loss .v89-bn-top{color:#FF6B85;}"
        + ".v89-bn-tm{font-size:8.6px;color:#94A3B8;font-family:monospace;white-space:nowrap;}"
        + ".v89-bn-body{font-size:10px;color:#E2E8F0;line-height:1.38;font-weight:700;}"
        + "#v89NotifBackdrop{display:none;position:fixed;inset:0;z-index:126;pointer-events:none;}"
        + "#v89NotifBackdrop.open{display:block;}"
        + "#v89NotifPanel{position:fixed;top:calc(var(--v70-top,0px) + var(--sat,0px) + 5px);left:calc(var(--patti-w,46px) + var(--sal,0px) + 6px);width:min(392px,calc(100vw - var(--patti-w,46px) - var(--sal,0px) - 14px));height:min(630px,calc(100dvh - var(--v70-top,0px) - 10px - var(--sat,0px) - var(--sab,0px)));max-height:calc(100dvh - 10px - var(--sat,0px) - var(--sab,0px));background:rgba(4,7,13,0.98);border:1.5px solid #FFE047;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;box-shadow:0 16px 46px rgba(0,0,0,0.96);color:#F8FAFC;contain:layout style paint;}"
        + "body.v69-patti-closed #v89NotifPanel:not(.fullscreen){left:calc(var(--sal,0px) + 8px);width:min(392px,calc(100vw - var(--sal,0px) - 16px));}"
        + "body.v74-autohide-top.v87-nav-showing #v89NotifPanel:not(.fullscreen){top:calc(32px + var(--sat,0px));height:min(620px,calc(100dvh - 38px - var(--sat,0px) - var(--sab,0px)));}"
        + "#v89NotifPanel.fullscreen{top:var(--sat,0px)!important;left:var(--sal,0px)!important;right:var(--sar,0px)!important;bottom:var(--sab,0px)!important;width:calc(100vw - var(--sal,0px) - var(--sar,0px))!important;height:calc(100dvh - var(--sat,0px) - var(--sab,0px))!important;max-height:100dvh!important;border-radius:0!important;z-index:9865!important;}"
        + ".v89-hd{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 10px;background:#070C17;border-bottom:1px solid #1E293B;flex-shrink:0;}"
        + ".v89-hd-l{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:900;color:#FFE047;}"
        + ".v89-hd-r{display:flex;align-items:center;gap:4px;}"
        + ".v89-body{flex:1;overflow-y:auto;padding:9px;display:flex;flex-direction:column;gap:8px;}"
        + ".v89-card{background:#060B15;border:1px solid #1E293B;border-radius:10px;padding:8px 9px;display:flex;flex-direction:column;gap:6px;}"
        + ".v89-row{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10px;color:#E2E8F0;}"
        + ".v89-sub{font-size:8.6px;color:#94A3B8;display:block;}"
        + ".v89-btn{height:30px;padding:0 9px;border-radius:8px;border:1px solid #334155;background:#0A1222;color:#F8FAFC;font-size:9.6px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;}"
        + ".v89-btn.grn{border-color:#00FFAA;background:rgba(0,255,170,0.16);color:#00FFAA;}"
        + ".v89-btn.gld{border-color:#FFE047;background:rgba(255,224,71,0.16);color:#FFE047;}"
        + ".v89-btn.red{border-color:#FF4D6A;background:rgba(255,77,106,0.14);color:#FF6B85;}"
        + ".v89-tog{min-width:44px;height:24px;border-radius:99px;border:1px solid #334155;background:#030712;color:#94A3B8;font-size:9px;font-weight:900;cursor:pointer;}"
        + ".v89-tog.on{border-color:#00FFAA;background:rgba(0,255,170,0.18);color:#00FFAA;}"
        + ".v89-al-item{background:#030712;border:1px solid #1E293B;border-left:3px solid #FFE047;border-radius:8px;padding:6px 8px;display:flex;flex-direction:column;gap:3px;}"
        + ".v89-al-item.signal{border-left-color:#00E5FF;}"
        + ".v89-al-item.exit-win{border-left-color:#00FFAA;}"
        + ".v89-al-item.exit-loss{border-left-color:#FF4D6A;}"
        + ".v89-al-item.entry{border-left-color:#FFE047;}"
        + ".v89-al-top{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:9.8px;font-weight:900;color:#FFFFFF;}"
        + ".v89-al-tm{font-size:8.2px;color:#7CE8FF;font-family:monospace;white-space:nowrap;}"
        + ".v89-al-txt{font-size:9px;color:#CBD5E1;line-height:1.38;}"
        + ".v89-badge{position:absolute;top:2px;right:2px;min-width:14px;height:14px;padding:0 3px;border-radius:99px;background:#FF2E54;color:#FFFFFF;font-size:8px;font-weight:900;display:none;align-items:center;justify-content:center;line-height:1;pointer-events:none;}"
        + ".v89-cmd-box{font-family:monospace;font-size:8.3px;color:#FFE047;background:#02050C;border:1px solid rgba(255,224,71,0.42);border-radius:7px;padding:6px 7px;word-break:break-all;line-height:1.4;}"
        + ".v89-empty{text-align:center;color:#64748B;font-size:9.5px;padding:18px 8px;}"
        + ".v96-tabs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;padding:6px 9px 0;background:#070C17;border-bottom:1px solid #1E293B;flex-shrink:0;}"
        + ".v96-tab{height:28px;border:1px solid #1E293B;border-bottom:none;border-radius:8px 8px 0 0;background:#040812;color:#94A3B8;font-size:8.8px;font-weight:900;cursor:pointer;}"
        + ".v96-tab.on{background:#0B1324;color:#FFE047;border-color:#FFE047;}"
        + ".v96-inp{width:100%;min-height:29px;background:#020612;border:1px solid #334155;border-radius:7px;padding:5px 8px;color:#FFFFFF;font-size:9.2px;outline:none;font-family:inherit;}"
        + ".v96-ta{width:100%;min-height:86px;background:#020612;border:1px solid #334155;border-radius:7px;padding:6px 8px;color:#FFFFFF;font-size:9px;outline:none;line-height:1.45;resize:vertical;font-family:inherit;}"
        + ".v96-chip{padding:3px 6px;border-radius:6px;border:1px solid #334155;background:#0A1222;color:#7CE8FF;font-size:8.2px;font-weight:800;cursor:pointer;}"
        + ".v89-it-b{white-space:pre-line;}";
      document.head.appendChild(st);
    }

    if (!document.getElementById("v89AlertBanner")) {
      var bn = document.createElement("div");
      bn.id = "v89AlertBanner";
      bn.setAttribute("role", "status");
      bn.onclick = function(ev) {
        bn.classList.remove("open");
        window.toggleProNotifPanel(ev);
      };
      document.body.appendChild(bn);
    }

    if (!document.getElementById("v89NotifBackdrop")) {
      var bd = document.createElement("div");
      bd.id = "v89NotifBackdrop";
      bd.innerHTML = '<div id="v89NotifPanel" role="dialog" aria-label="प्रोफेशनल फोन नोटिफिकेशन केंद्र">'
        + '<div class="v89-hd">'
        + '  <div class="v89-hd-l"><span>🔔 DSM PRIME EXCHANGE INDIA</span></div>'
        + '  <div class="v89-hd-r">'
        + '    <button type="button" class="wl-icon-act" style="color:#00E5FF;" onclick="toggleVoiceStudioPanel(event)" title="डीएसएम वॉइस स्टूडियो खोलें">🎙️</button>'
        + '    <button type="button" class="wl-icon-act" onclick="v89RefreshAlerts(true,event)" title="ताज़ा अलर्ट खींचें">↻</button>'
        + '    <button type="button" id="v89FullBtn" class="wl-icon-act v77-exp-btn" onclick="v89ToggleFull(event)" title="बड़ा / सामान्य आकार">⤢</button>'
        + '    <button type="button" class="wl-icon-act" onclick="closeProNotifPanel(event)" title="बंद करें">✕</button>'
        + '  </div>'
        + '</div>'
        + '<div class="v96-tabs">'
        + '  <button type="button" id="v96Tab_status" class="v96-tab on" onclick="v96SetNotifTab(\'status\',event)">🔔 अलर्ट व इतिहास</button>'
        + '  <button type="button" id="v96Tab_rules" class="v96-tab" onclick="v96SetNotifTab(\'rules\',event)">🎛️ कस्टम नियम</button>'
        + '  <button type="button" id="v96Tab_studio" class="v96-tab" onclick="v96SetNotifTab(\'studio\',event)">✍️ संदेश स्टूडियो</button>'
        + '</div>'
        + '<div id="v89NotifBody" class="v89-body"></div>'
        + '</div>';
      document.body.appendChild(bd);
    }
  }

  function v96SyncTabButtons() {
    ["status", "rules", "studio"].forEach(function(t) {
      var b = document.getElementById("v96Tab_" + t);
      if (b) b.classList.toggle("on", v89State.tab === t);
    });
  }

  function v96RenderRulesTab() {
    var rt = v89State.newRuleType || "candle_close";
    var rules = Array.isArray(v89State.rules) ? v89State.rules : [];
    var html = "";

    html += '<div class="v89-card" style="border-color:#00E5FF;">'
      + '<div class="v89-row"><strong>🎛️ नया कस्टम नोटिफिकेशन नियम जोड़ें</strong><span style="font-size:8.2px;color:#FFE047;">अलग माँग = अलग स्टाइल</span></div>'
      + '<span class="v89-sub">जैसे 1 घंटा कैंडल क्लोज़, 15 मिनट सुपरट्रेंड, तय समय रिमाइंडर या प्राइस अलर्ट — हर एक का अपना अलग अंदाज़ व संदेश होगा।</span>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">'
      + '  <button type="button" class="v89-btn ' + (rt === "candle_close" ? "gld" : "") + '" style="height:26px;font-size:8.4px;" onclick="v96SetNewRuleType(\'candle_close\',event)">⏰ कैंडल क्लोज़</button>'
      + '  <button type="button" class="v89-btn ' + (rt === "clock_time" ? "gld" : "") + '" style="height:26px;font-size:8.4px;" onclick="v96SetNewRuleType(\'clock_time\',event)">🗓️ तय समय</button>'
      + '  <button type="button" class="v89-btn ' + (rt === "price_cross" ? "gld" : "") + '" style="height:26px;font-size:8.4px;" onclick="v96SetNewRuleType(\'price_cross\',event)">🎯 प्राइस अलर्ट</button>'
      + '</div>';

    html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">'
      + '  <input id="v96RuleName" class="v96-inp" type="text" placeholder="नियम नाम (जैसे: 1 घंटा क्लोज़)" />'
      + '  <select id="v96RuleSym" class="v96-inp"><option value="ETHUSD">ETHUSD</option><option value="BTCUSD">BTCUSD</option></select>'
      + '</div>';

    if (rt === "candle_close") {
      html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">'
        + '  <select id="v96RuleTf" class="v96-inp">'
        + '    <option value="1h" selected>1h (1 घंटा)</option><option value="4h">4h (4 घंटा)</option><option value="15m">15m (15 मिनट)</option><option value="30m">30m (30 मिनट)</option><option value="5m">5m (5 मिनट)</option><option value="10m">10m (10 मिनट)</option><option value="1d">1d (1 दिन)</option>'
        + '  </select>'
        + '  <select id="v96RuleTrig" class="v96-inp">'
        + '    <option value="every_close">हर कैंडल क्लोज़ पर</option><option value="st_flip">केवल ST फ्लिप पर</option>'
        + '  </select>'
        + '</div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">'
        + '  <input id="v96RuleStP" class="v96-inp" type="number" value="1" min="1" max="200" placeholder="ST पीरियड (1)" />'
        + '  <input id="v96RuleStM" class="v96-inp" type="number" value="1.0" step="0.1" min="0" max="20" placeholder="ST गुणक (1.0)" />'
        + '</div>';
    } else if (rt === "clock_time") {
      html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">'
        + '  <input id="v96RuleTime" class="v96-inp" type="time" value="17:25" />'
        + '  <select id="v96RuleDays" class="v96-inp"><option value="daily">रोज़ाना (7 दिन)</option><option value="weekdays">सोम से शुक्र</option></select>'
        + '</div>';
    } else {
      html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">'
        + '  <select id="v96RuleDir" class="v96-inp"><option value="above">भाव ऊपर जाने पर (&gt;=)</option><option value="below">भाव नीचे आने पर (&lt;=)</option></select>'
        + '  <input id="v96RulePx" class="v96-inp" type="number" step="0.1" placeholder="लक्ष्य भाव $ (जैसे 1500)" />'
        + '</div>';
    }

    html += '<input id="v96RuleTitle" class="v96-inp" type="text" placeholder="कस्टम शीर्षक (खाली छोड़ें तो प्रोफेशनल ऑटो स्टाइल)" />'
      + '<textarea id="v96RuleBody" class="v96-ta" style="min-height:54px;" placeholder="कस्टम संदेश (खाली छोड़ें तो प्रोफेशनल ऑटो रिपोर्ट)"></textarea>'
      + '<button type="button" class="v89-btn grn" style="width:100%;" onclick="v96SaveNewRule(event)">➕ कस्टम नियम जोड़ें व चालू करें</button>'
      + '</div>';

    html += '<div class="v89-card">'
      + '<div class="v89-row"><strong>📋 सक्रिय कस्टम नियम (' + rules.length + ')</strong><button type="button" class="v89-btn" style="height:22px;font-size:8.2px;" onclick="v96LoadStudio(true,event)">↻ ताज़ा</button></div>';

    if (!rules.length) {
      html += '<div class="v89-empty">अभी कोई अलग कस्टम नियम नहीं जुड़ा है। ऊपर से <strong>1h कैंडल क्लोज़</strong>, <strong>तय समय</strong> या <strong>प्राइस अलर्ट</strong> जोड़ें।</div>';
    } else {
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        var ico = (r.type === "clock_time") ? "🗓️" : ((r.type === "price_cross") ? "🎯" : "⏰");
        var metaT = (r.type === "clock_time")
          ? (r.time_ist + " IST · " + (r.days === "weekdays" ? "सोम-शुक्र" : "रोज़ाना") + " · " + r.symbol)
          : ((r.type === "price_cross")
            ? (r.symbol + " " + (r.direction === "below" ? "<=" : ">=") + " $" + r.target_price)
            : (r.symbol + " · " + r.tf + " · " + (r.trigger === "st_flip" ? "केवल ST फ्लिप" : "हर क्लोज़") + " · ST(" + r.st_period + "," + r.st_mult + ")"));
        var stKey = (r.type === "clock_time") ? "custom_schedule" : ((r.type === "price_cross") ? "custom_price" : "custom_candle");
        html += '<div class="v89-item sig">'
          + '<div class="v89-it-t"><span>' + ico + ' ' + v89Esc(r.name || "कस्टम नियम") + '</span><span style="color:#00E5FF;font-size:8.2px;">' + v89Esc(metaT) + '</span></div>'
          + (r.custom_title ? ('<div class="v89-it-b" style="color:#FFE047;">' + v89Esc(r.custom_title) + '</div>') : '')
          + '<div style="display:flex;gap:4px;margin-top:4px;">'
          + '  <button type="button" class="v89-tog ' + (r.enabled ? "on" : "") + '" data-rid="' + v89Esc(r.id) + '" onclick="v96ToggleRuleEl(this,event)">' + (r.enabled ? "ON" : "OFF") + '</button>'
          + '  <button type="button" class="v89-btn gld" style="height:23px;font-size:8.2px;flex:1;" data-st="' + stKey + '" data-tf="' + v89Esc(r.tf || "1h") + '" data-sym="' + v89Esc(r.symbol || "ETHUSD") + '" onclick="v96TestStyleEl(this,event)">▶ इस स्टाइल का टेस्ट</button>'
          + '  <button type="button" class="v89-btn red" style="height:23px;font-size:8.2px;" data-rid="' + v89Esc(r.id) + '" onclick="v96DeleteRuleEl(this,event)">🗑</button>'
          + '</div>'
          + '</div>';
      }
    }
    html += '</div>';
    return html;
  }

  function v96RenderStudioTab() {
    var sk = v89State.editStyle || "trade_flip";
    var cur = (v89State.templates && v89State.templates[sk]) || { title: "", body: "" };
    var chips = ["{लाभ}", "{एंट्री}", "{एग्ज़िट}", "{एंट्री_समय}", "{एग्ज़िट_समय}", "{कुल_अवधि}", "{शुल्क}", "{दिन_महीना}", "{समय}", "{कैंडल}", "{भाव}", "{कॉइन}", "{टाइमफ्रेम}", "{सिग्नल}", "{कारण}", "{रफ़्तार}", "{संदेश}"];
    var chipHtml = chips.map(function(ch) {
      return '<button type="button" class="v96-chip" data-tok="' + v89Esc(ch) + '" onclick="v96InsertChipEl(this,event)">' + v89Esc(ch) + '</button>';
    }).join("");

    var html = "";
    html += '<div class="v89-card" style="border-color:#FFE047;">'
      + '<div class="v89-row"><strong>✍️ संदेश कस्टमाइज़ेशन स्टूडियो</strong><span style="font-size:8.2px;color:#00FFAA;">DSM PRIME EXCHANGE INDIA</span></div>'
      + '<span class="v89-sub">यहाँ हर तरह के नोटिफिकेशन का शीर्षक और बड़ा खुलने वाला 6-बिंदु संदेश आप खुद बदल सकते हैं (नीचे 1-टैप चिप दबाकर कोई भी आंकड़ा जोड़ें):</span>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">'
      + '  <button type="button" class="v89-btn ' + (sk === "trade_flip" ? "gld" : "") + '" style="height:26px;font-size:8.3px;" onclick="v96PickStyle(\'trade_flip\',event)">⚡ लाइव ट्रेड फ्लिप</button>'
      + '  <button type="button" class="v89-btn ' + (sk === "custom_candle" ? "gld" : "") + '" style="height:26px;font-size:8.3px;" onclick="v96PickStyle(\'custom_candle\',event)">⏰ कस्टम कैंडल क्लोज़</button>'
      + '  <button type="button" class="v89-btn ' + (sk === "custom_schedule" ? "gld" : "") + '" style="height:26px;font-size:8.3px;" onclick="v96PickStyle(\'custom_schedule\',event)">🗓️ तय समय अलर्ट</button>'
      + '  <button type="button" class="v89-btn ' + (sk === "custom_price" ? "gld" : "") + '" style="height:26px;font-size:8.3px;" onclick="v96PickStyle(\'custom_price\',event)">🎯 प्राइस अलर्ट</button>'
      + '</div>'
      + '<span class="v89-sub" style="color:#FFE047;">शीर्षक (नोटिफिकेशन की पहली लाइन):</span>'
      + '<input id="v96TplTitle" class="v96-inp" type="text" value="' + v89Esc(cur.title) + '" />'
      + '<span class="v89-sub" style="color:#00E5FF;">बड़ा खुलने वाला संदेश (खींचने पर दिखेगा):</span>'
      + '<textarea id="v96TplBody" class="v96-ta">' + v89Esc(cur.body) + '</textarea>'
      + '<div style="display:flex;flex-wrap:wrap;gap:4px;">' + chipHtml + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">'
      + '  <button type="button" class="v89-btn grn" style="font-size:8.5px;" onclick="v96SaveTemplate(event)">💾 सेव करें</button>'
      + '  <button type="button" class="v89-btn gld" style="font-size:8.5px;" onclick="v96TestCurrentTemplate(event)">🎨 टेस्ट बैनर</button>'
      + '  <button type="button" class="v89-btn red" style="font-size:8.5px;" onclick="v96ResetTemplates(event)">↺ डिफ़ॉल्ट</button>'
      + '</div>'
      + '</div>';

    html += '<div class="v89-card">'
      + '<div class="v89-row"><strong>☁️ बिना वीपीएस ₹0 क्लाउडफ्लेयर बैकअप (वैकल्पिक)</strong><span style="font-size:8.2px;color:#7CE8FF;">24x7 मुफ़्त</span></div>'
      + '<span class="v89-sub">यदि किसी महीने वीपीएस बंद रहे, तो बैकअप पैक में दी गई <strong>dsm_cloudflare_worker.js</strong> फाइल को अपने मुफ़्त क्लाउडफ्लेयर खाते में डालकर उसका लिंक यहाँ सहेजें — नियम व अलर्ट वहीं से चलते रहेंगे:</span>'
      + '<input id="v96CfUrlInp" class="v96-inp" type="url" value="' + v89Esc(v89State.cfUrl || "") + '" placeholder="https://dsm-alerts.yourname.workers.dev (वैकल्पिक)" />'
      + '<button type="button" class="v89-btn" style="width:100%;border-color:#00E5FF;color:#7CE8FF;" onclick="v96SaveCfUrl(event)">💾 ₹0 बैकअप लिंक सेव करें</button>'
      + '</div>';

    return html;
  }

  function v89RenderPanel() {
    var body = document.getElementById("v89NotifBody");
    if (!body) return;
    v96SyncTabButtons();

    if (v89State.tab === "rules") {
      body.innerHTML = v96RenderRulesTab();
      return;
    }
    if (v89State.tab === "studio") {
      body.innerHTML = v96RenderStudioTab();
      return;
    }

    var perm = ("Notification" in window) ? Notification.permission : "unsupported";
    var permTxt = perm === "granted" ? "🟢 अनुमति चालू" : (perm === "denied" ? "🔴 ब्लॉक (क्रोम सेटिंग में खोलें)" : "🟡 अभी चालू नहीं");
    var ps = v89State.pushStatus || {};
    var lockTxt = (ps.push_ready && ps.sub_count > 0)
      ? ("🟢 सक्रिय (" + ps.sub_count + " फोन जुड़ा)")
      : (ps.lib_installed ? "🟡 ऊपर बटन दबाकर फोन जोड़ें" : "🟠 1 कमांड से लॉक-स्क्रीन पुश चालू करें");
    var c = v89State.cfg;
    var vpsCmd = "pip3 install --break-system-packages pywebpush && systemctl restart dsm-prime.service";

    var html = "";
    var dg = ps.diag || {};
    var diagHtml = "";
    if (dg.last_err) {
      diagHtml = '<div style="font-size:8.3px;color:#FF6B85;background:#030712;border:1px solid rgba(255,77,106,0.45);border-radius:7px;padding:4px 7px;">⚠ आखिरी पुश त्रुटि (' + v89Esc(dg.last_err_at || "") + '): ' + v89Esc(dg.last_err) + ' — ऊपर "नोटिफिकेशन चालू करें" दोबारा दबाएँ</div>';
    } else if (dg.last_ok_at) {
      diagHtml = '<div style="font-size:8.3px;color:#00FFAA;background:#030712;border:1px solid rgba(0,255,170,0.35);border-radius:7px;padding:4px 7px;">✅ आखिरी बैकग्राउंड पुश सफल (कोड ' + (dg.last_ok_code || 201) + ') · कुल भेजे: ' + (dg.sent_count || 0) + ' · समय ' + v89Esc(dg.last_ok_at) + '</div>';
    }
    html += '<div class="v89-card" style="border-color:' + (perm === "granted" ? "#00FFAA" : "#FFE047") + ';">'
      + '<div class="v89-row"><strong>📱 DSM PRIME EXCHANGE INDIA अलर्ट स्थिति</strong><span style="font-size:8.6px;color:#7CE8FF;">संस्करण 113</span></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">'
      + '  <div style="background:#030712;border:1px solid #1E293B;border-radius:7px;padding:5px 7px;">'
      + '    <span class="v89-sub">ब्राउज़र अलर्ट अनुमति</span>'
      + '    <strong style="font-size:9.6px;">' + permTxt + '</strong>'
      + '  </div>'
      + '  <div style="background:#030712;border:1px solid #1E293B;border-radius:7px;padding:5px 7px;">'
      + '    <span class="v89-sub">स्क्रीन-लॉक 24x7 पुश</span>'
      + '    <strong style="font-size:9.2px;">' + lockTxt + '</strong>'
      + '  </div>'
      + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">'
      + '  <button type="button" class="v89-btn grn" onclick="v89EnablePhonePush(event)">🔔 नोटिफिकेशन चालू करें</button>'
      + '  <button type="button" class="v89-btn gld" onclick="v96TestStyle(\'trade_flip\',\'10m\',\'ETHUSD\',event)">🎨 6-बिंदु बैनर टेस्ट</button>'
      + '</div>'
      + '<button type="button" class="v89-btn" style="width:100%;border-color:#00E5FF;color:#7CE8FF;" onclick="v89SendTestAlert(5,event)">🔒 5 सेकंड बैकग्राउंड/लॉक-स्क्रीन टेस्ट (दबाकर दूसरे ऐप में जाएँ या लॉक करें)</button>'
      + diagHtml;

    if (!ps.lib_installed) {
      html += '<div style="font-size:8.4px;color:#FFE047;line-height:1.45;margin-top:2px;">'
        + 'फोन ऐप खुला रहने पर अलर्ट अभी तुरंत चलेंगे। <strong>फोन लॉक होने पर भी 24x7 बैकग्राउंड पुश</strong> पाने हेतु टर्मियस में केवल 1 बार यह कमांड चलाएँ:'
        + '</div>'
        + '<div class="v89-cmd-box">' + vpsCmd + '</div>'
        + '<button type="button" class="v89-btn" style="height:26px;font-size:8.8px;" onclick="v89CopyVpsPushCmd(event)">📋 वीपीएस पुश कमांड कॉपी करें</button>';
    }
    html += '</div>';

    html += '<div class="v89-card">'
      + '<div class="v89-row"><strong>🎛️ किन घटनाओं पर अलर्ट चाहिए</strong><span style="font-size:8.4px;color:#00FFAA;">24x7 लाइव</span></div>'
      + '<div class="v89-row"><div><span>⚡ कैंडल बंद सिग्नल</span><span class="v89-sub">BUY / SELL फ्लिप क्लोज़ होते ही</span></div><button type="button" class="v89-tog ' + (c.onSignal ? "on" : "") + '" onclick="v89ToggleCfg(\'onSignal\',event)">' + (c.onSignal ? "ON" : "OFF") + '</button></div>'
      + '<div class="v89-row"><div><span>✅ ट्रेड एग्ज़िट व शुद्ध लाभ-हानि</span><span class="v89-sub">एंट्री, एग्ज़िट, शुल्क व शुद्ध ₹ लाभ-हानि</span></div><button type="button" class="v89-tog ' + (c.onExit ? "on" : "") + '" onclick="v89ToggleCfg(\'onExit\',event)">' + (c.onExit ? "ON" : "OFF") + '</button></div>'
      + '<div class="v89-row"><div><span>🚀 नई ट्रेड एंट्री व रफ़्तार</span><span class="v89-sub">लॉट, एंट्री भाव, लीवरेज व मिलीसेकंड</span></div><button type="button" class="v89-tog ' + (c.onEntry ? "on" : "") + '" onclick="v89ToggleCfg(\'onEntry\',event)">' + (c.onEntry ? "ON" : "OFF") + '</button></div>'
      + '<div class="v89-row"><div><span>🔔 घंटी आवाज़ व कंपन</span><span class="v89-sub">सुखद प्रोफेशनल टोन व वाइब्रेशन</span></div><div style="display:flex;gap:4px;"><button type="button" class="v89-tog ' + (c.sound ? "on" : "") + '" onclick="v89ToggleCfg(\'sound\',event)">' + (c.sound ? "🔊 ON" : "OFF") + '</button><button type="button" class="v89-tog ' + (c.vibrate ? "on" : "") + '" onclick="v89ToggleCfg(\'vibrate\',event)">' + (c.vibrate ? "📳 ON" : "OFF") + '</button></div></div>'
      + '<div class="v89-row"><div><span>🔊 हिंदी आवाज़ में बोलकर बताएँ</span><span class="v89-sub">ऐप खुले रहने पर ट्रेड व सिग्नल हिंदी में सुनें</span></div><button type="button" class="v89-tog ' + (c.voice ? "on" : "") + '" onclick="v89ToggleCfg(\'voice\',event)">' + (c.voice ? "ON" : "OFF") + '</button></div>'
      + (function() {
          var nv = (typeof window.v131GetNotifVoiceSummary === "function") ? window.v131GetNotifVoiceSummary() : { voiceLabelHi: "कोर", mode: "clip_plus_details", modeLabelHi: "क्लिप + विवरण", savedSlots: 0 };
          return '<div style="background:#030712;border:1px solid rgba(0,229,255,0.45);border-radius:8px;padding:7px;display:flex;flex-direction:column;gap:5px;margin-top:2px;">'
            + '<div class="v89-row"><strong style="font-size:9.6px;color:#00E5FF;">🎙️ नोटिफिकेशन वॉइस ओवर सेटिंग</strong><span style="font-size:8.6px;color:#00FFAA;font-weight:900;">🔔 ' + v89Esc(nv.voiceLabelHi) + '</span></div>'
            + '<span class="v89-sub">सेव नोटिफिकेशन स्लॉट: ' + nv.savedSlots + ' / 9 · तरीका: ' + v89Esc(nv.modeLabelHi) + '</span>'
            + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">'
            + '  <button type="button" class="v89-btn ' + (nv.mode === "clip_plus_details" ? "grn" : "") + '" style="height:24px;font-size:8px;padding:0 4px;" onclick="if(window.v131SetNotifSpeakMode)v131SetNotifSpeakMode(\'clip_plus_details\',event)">क्लिप+विवरण</button>'
            + '  <button type="button" class="v89-btn ' + (nv.mode === "clip_only" ? "grn" : "") + '" style="height:24px;font-size:8px;padding:0 4px;" onclick="if(window.v131SetNotifSpeakMode)v131SetNotifSpeakMode(\'clip_only\',event)">केवल क्लिप</button>'
            + '  <button type="button" class="v89-btn ' + (nv.mode === "full_voice" ? "grn" : "") + '" style="height:24px;font-size:8px;padding:0 4px;" onclick="if(window.v131SetNotifSpeakMode)v131SetNotifSpeakMode(\'full_voice\',event)">पूरा विवरण</button>'
            + '</div>'
            + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">'
            + '  <button type="button" class="v89-btn grn" style="height:26px;font-size:8.6px;" onclick="if(window.v131TestNotifVoiceNow)v131TestNotifVoiceNow(event)">🔊 आवाज़ परखें</button>'
            + '  <button type="button" class="v89-btn gld" style="height:26px;font-size:8.6px;" onclick="toggleVoiceStudioPanel(event)">🎙️ आवाज़ बदलें (30+क्लोन)</button>'
            + '</div>'
            + '</div>';
        })()
      + '<div class="v89-row"><div><span>📡 बिना वीपीएस स्थानीय चार्ट अलर्ट (₹0 मुफ़्त)</span><span class="v89-sub">वीपीएस बंद होने पर भी खुले ऐप में कैंडल क्लोज़ पर सुनहरे लोगो संग अलर्ट</span></div><button type="button" class="v89-tog ' + (c.localOfflineAlert !== false ? "on" : "") + '" onclick="v89ToggleCfg(\'localOfflineAlert\',event)">' + (c.localOfflineAlert !== false ? "ON" : "OFF") + '</button></div>'
      + '<div class="v89-row"><div><span>🎨 ऑटो-डिवाइस फुल-ब्लीड बैनर कार्ड</span><span class="v89-sub">सभी फोन/टैबलेट के DPI व स्क्रीन अनुसार स्वतः समायोजित (' + v89Esc((window.v98GetDeviceBannerMetrics ? window.v98GetDeviceBannerMetrics().label : "800×400")) + ')</span></div><button type="button" class="v89-tog ' + (c.bannerCard !== false ? "on" : "") + '" onclick="v89ToggleCfg(\'bannerCard\',event)">' + (c.bannerCard !== false ? "ON" : "OFF") + '</button></div>'
      + '<div id="v97BannerPreviewWrap" style="display:' + (c.bannerCard !== false ? 'block' : 'none') + ';margin-top:2px;"><img id="v97BannerPreviewImg" alt="Live Banner Preview" style="width:100%;aspect-ratio:2/1;border-radius:8px;border:1px solid rgba(255,224,71,0.45);display:block;background:#02050C;" /></div>'
      + '</div>';

    html += '<div class="v89-card">'
      + '<div class="v89-row">'
      + '  <strong>📜 लाइव नोटिफिकेशन इतिहास (' + v89State.alerts.length + ')</strong>'
      + '  <button type="button" class="v89-btn red" style="height:22px;padding:0 7px;font-size:8.4px;" onclick="v89ClearAlertHistory(event)">🗑 साफ़</button>'
      + '</div>';

    if (!v89State.alerts.length) {
      html += '<div class="v89-empty">अभी तक कोई अलर्ट नहीं आया है। ऊपर <strong>6-बिंदु बैनर टेस्ट</strong> दबाकर अपना सुनहरा विस्तारित नोटिफिकेशन अभी परखें!</div>';
    } else {
      for (var i = 0; i < v89State.alerts.length; i++) {
        var al = v89State.alerts[i];
        var cls = al.kind === "exit" ? (Number(al.pnl_inr || 0) >= 0 ? "win" : "loss") : (al.kind === "entry" ? "ent" : "sig");
        html += '<div class="v89-item ' + cls + '">'
          + '<div class="v89-it-t"><span>' + v89Esc(al.title || "") + '</span><span style="color:#94A3B8;font-size:8.2px;font-family:monospace;">' + v89Esc(al.ist_time || "") + '</span></div>'
          + '<div class="v89-it-b">' + v89Esc(al.body || "") + '</div>'
          + '</div>';
      }
    }
    html += '</div>';

    var prevSc = body.scrollTop || 0;
    body.innerHTML = html;
    if (prevSc > 0) body.scrollTop = prevSc;
    if (v89State.cfg.bannerCard !== false) {
      var prevImg = document.getElementById("v97BannerPreviewImg");
      if (prevImg && typeof window.v97RenderBannerDataUrl === "function") {
        var sampleAl = (v89State.alerts && v89State.alerts.length) ? v89State.alerts[0] : {
          title: "⚡ DSM PRIME EXCHANGE INDIA | 10m BUY फ्लिप | +₹18.40",
          ist_time: new Date().toLocaleTimeString("hi-IN"),
          card: {
            style: "trade_flip", pnl_ok: true, badge: "10m BUY फ्लिप", sym: "ETHUSD",
            pnl: "+₹18.40 (+$0.22 शुद्ध)", exit_line: "SHORT बंद $1428.10 (एंट्री $1431.40)",
            entry_line: "नया LONG $1428.10 · 1L · 25x", fee_line: "₹1.43 ($0.0168 · ब्रोकरेज + 18% GST)",
            candle_pat: "हरी तेज़ी · बुलिश एंगल्फिंग",
            candle_ohlc: "O:1424.50  H:1429.00  L:1423.80  C:1428.10",
            dur_line: "लगा: 10:10:02 IST | बंद: 11:50:20 IST | चला: 1 घंटा 40 मिनट 18 सेकंड",
            reason_line: "10m सुपरट्रेंड (1,1.0) BUY सिग्नल + पक्की कैंडल क्लोज़िंग | पहले SHORT एग्ज़िट फिर नया LONG",
            date_hi: "शुक्रवार, 18 दिसंबर 2026", time_hi: new Date().toLocaleTimeString("hi-IN") + " IST", speed: "640ms"
          }
        };
        window.v97RenderBannerDataUrl(sampleAl).then(function(u) {
          var imNow = document.getElementById("v97BannerPreviewImg");
          if (imNow && u) imNow.src = u;
        });
      }
    }
  }

  window.v89CopyVpsPushCmd = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var cmd = "pip3 install --break-system-packages pywebpush && systemctl restart dsm-prime.service";
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cmd);
      }
    } catch (e) {}
    if (typeof showSmartToast === "function") showSmartToast("📋 कमांड कॉपी हो गया — टर्मियस में पेस्ट करके एंटर दबाएँ");
  };

  window.v89ToggleCfg = function(key, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89State.cfg[key] = !v89State.cfg[key];
    v89SaveCfg();
    v89RenderPanel();
  };

  window.v89EnablePhonePush = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!("Notification" in window)) {
      if (typeof showSmartToast === "function") showSmartToast("इस ब्राउज़र में नोटिफिकेशन समर्थन उपलब्ध नहीं है");
      return;
    }
    Notification.requestPermission().then(function(perm) {
      if (perm !== "granted") {
        if (typeof showSmartToast === "function") showSmartToast("⚠ कृपया क्रोम सेटिंग में नोटिफिकेशन की अनुमति चालू करें");
        v89RenderPanel();
        return;
      }
      if (typeof showSmartToast === "function") showSmartToast("✅ फोन नोटिफिकेशन अनुमति चालू — वीपीएस से जोड़ा जा रहा है...");
      v89PlayChime("signal");
      v89SubscribePushToVps(true);
    }).catch(function() {
      v89RenderPanel();
    });
  };

  function v93Uint8Equal(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function v89SubscribePushToVps(notifyUser) {
    v89ApiFetch("/api/push/public-key", "GET").then(function(pk) {
      if (pk && pk.ok) v89State.pushStatus = pk;
      if (!pk || !pk.public_key || !("serviceWorker" in navigator) || !("PushManager" in window)) {
        v89RenderPanel();
        if (notifyUser && typeof showSmartToast === "function") showSmartToast("✅ लाइव ऐप नोटिफिकेशन चालू हो गया!");
        return;
      }
      var targetKey = v89UrlB64ToUint8(pk.public_key);
      navigator.serviceWorker.ready.then(function(reg) {
        return reg.pushManager.getSubscription().then(function(exSub) {
          var needFresh = !!notifyUser;
          if (exSub && !needFresh) {
            try {
              var curKeyBuf = exSub.options && exSub.options.applicationServerKey;
              if (curKeyBuf && !v93Uint8Equal(new Uint8Array(curKeyBuf), targetKey)) needFresh = true;
            } catch (e) {}
          }
          if (exSub && needFresh) {
            return exSub.unsubscribe().catch(function() {}).then(function() {
              return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: targetKey });
            });
          }
          if (exSub) return exSub;
          return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: targetKey });
        });
      }).then(function(sub) {
        if (!sub) return;
        return v89ApiFetch("/api/push/subscribe", "POST", { subscription: sub.toJSON ? sub.toJSON() : sub });
      }).then(function(res) {
        if (res && res.push_status) v89State.pushStatus = res.push_status;
        v89RenderPanel();
        if (notifyUser && typeof showSmartToast === "function") {
          showSmartToast(res && res.ok ? "✅ 24x7 हाई-स्पीड बैकग्राउंड पुश ताज़ा जुड़ गया!" : "✅ लाइव ऐप नोटिफिकेशन चालू!");
        }
      }).catch(function() {
        v89RenderPanel();
        if (notifyUser && typeof showSmartToast === "function") showSmartToast("✅ लाइव ऐप नोटिफिकेशन चालू (लॉक-स्क्रीन पुश हेतु वीपीएस जांचें)");
      });
    }).catch(function() {
      v89RenderPanel();
    });
  }

  window.v89SendTestAlert = function(delaySec, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var dSec = Number(delaySec || 0);
    if (dSec > 0 && typeof showSmartToast === "function") {
      showSmartToast("🔒 " + dSec + " सेकंड बाद टेस्ट अलर्ट आएगा — अभी फोन लॉक कर दें!");
    }
    v89ApiFetch("/api/alerts/test", "POST", { delay_sec: dSec }).then(function(res) {
      if (res && res.push_status) v89State.pushStatus = res.push_status;
      if (res && res.alert) {
        v89State.seenIds[res.alert.id] = 1;
        v89SaveSeen();
        v89State.alerts.unshift(res.alert);
        if (v89State.alerts.length > 100) v89State.alerts.length = 100;
        v89SaveAlertsCache();
        v89DispatchLocalAlert(res.alert);
        if (res.alert.push_result && typeof showSmartToast === "function") {
          var pr = res.alert.push_result;
          if (pr.ok) showSmartToast("✅ बैकग्राउंड पुश सफल (कोड " + (pr.code || 201) + ") — ऐप बंद होने पर भी 1-2 सेकंड में बजेगा!");
          else if (pr.error) showSmartToast("⚠ पुश त्रुटि: " + pr.error);
        }
        v89RenderPanel();
      } else if (dSec > 0) {
        setTimeout(function() { window.v89RefreshAlerts(false); }, (dSec + 2) * 1000);
      }
    }).catch(function() {
      var dt = new Date();
      var pad = function(n) { return String(n).padStart(2, "0"); };
      var localAl = {
        id: "LOC_" + Date.now(),
        ts: Math.floor(Date.now() / 1000),
        ist_time: pad(dt.getHours()) + ":" + pad(dt.getMinutes()) + ":" + pad(dt.getSeconds()) + " IST",
        kind: "test",
        title: "🔔 DSM PRIME EXCHANGE INDIA · परीक्षण अलर्ट",
        body: "आपका प्रोफेशनल फोन नोटिफिकेशन, घंटी और हिंदी आवाज़ 100% चालू है।"
      };
      v89State.alerts.unshift(localAl);
      v89SaveAlertsCache();
      v89DispatchLocalAlert(localAl);
      v89RenderPanel();
    });
  };

  window.v89ClearAlertHistory = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89State.alerts = [];
    v89State.unread = 0;
    v89SaveAlertsCache();
    v89SyncBadges();
    v97SyncBannerPrefToSw();
    v89RenderPanel();
    v89ApiFetch("/api/alerts/clear", "POST", {}).catch(function() {});
    if (typeof showSmartToast === "function") showSmartToast("🗑 नोटिफिकेशन इतिहास साफ़ हो गया");
  };

  window.v89RefreshAlerts = function(notify, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89ApiFetch("/api/alerts?limit=100", "GET").then(function(j) {
      if (!j || !j.ok) return;
      if (j.push_status) v89State.pushStatus = j.push_status;
      if (Array.isArray(j.alerts)) {
        v89State.alerts = j.alerts;
        v89SaveAlertsCache();
      }
      v89RenderPanel();
      if (notify && typeof showSmartToast === "function") showSmartToast("✅ नोटिफिकेशन इतिहास ताज़ा हो गया");
    }).catch(function() {
      if (notify && typeof showSmartToast === "function") showSmartToast("⚠ मुंबई वीपीएस से संपर्क नहीं हुआ");
    });
  };

  window.v89OnVpsAlertsSync = function(recentAlerts, pushStatus) {
    if (pushStatus && typeof pushStatus === "object") v89State.pushStatus = pushStatus;
    if (!Array.isArray(recentAlerts) || !recentAlerts.length) return;

    if (!v89State.firstSyncDone && Object.keys(v89State.seenIds).length === 0) {
      v89State.firstSyncDone = true;
      for (var k = 0; k < recentAlerts.length; k++) {
        if (recentAlerts[k] && recentAlerts[k].id) v89State.seenIds[recentAlerts[k].id] = 1;
      }
      v89State.alerts = recentAlerts.slice(0, 100);
      v89SaveSeen();
      v89SaveAlertsCache();
      if (v89State.open) v89RenderPanel();
      return;
    }
    v89State.firstSyncDone = true;

    var newOnes = [];
    for (var i = 0; i < recentAlerts.length; i++) {
      var al = recentAlerts[i];
      if (!al || !al.id) continue;
      if (!v89State.seenIds[al.id]) {
        v89State.seenIds[al.id] = 1;
        newOnes.push(al);
      }
    }
    if (newOnes.length) {
      v89SaveSeen();
      var byId = {};
      var merged = [];
      newOnes.concat(v89State.alerts).forEach(function(item) {
        if (item && item.id && !byId[item.id]) {
          byId[item.id] = 1;
          merged.push(item);
        }
      });
      v89State.alerts = merged.slice(0, 100);
      v89SaveAlertsCache();
      if (!v89State.open) {
        v89State.unread += newOnes.length;
        v89SyncBadges();
      }
      var batch = newOnes.slice(0, 3).reverse();
      for (var bi = 0; bi < batch.length; bi++) {
        (function(alItem, idxB) {
          setTimeout(function() { v89DispatchLocalAlert(alItem); }, idxB * 350);
        })(batch[bi], bi);
      }
      if (v89State.open) v89RenderPanel();
    }
  };

  window.v89ToggleFull = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89State.full = !v89State.full;
    var p = document.getElementById("v89NotifPanel");
    var b = document.getElementById("v89FullBtn");
    if (p) p.classList.toggle("fullscreen", v89State.full);
    if (b) { b.classList.toggle("is-full", v89State.full); b.textContent = v89State.full ? "⤡" : "⤢"; }
  };

  window.closeProNotifPanel = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89State.open = false;
    var bd = document.getElementById("v89NotifBackdrop");
    if (bd) bd.classList.remove("open");
    v89SyncBadges();
  };

  window.toggleProNotifPanel = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v89State.open) {
      window.closeProNotifPanel();
      return;
    }
    if (typeof window.dsmCloseAllModalsExcept === "function") window.dsmCloseAllModalsExcept("notif");
    v89InjectStylesAndDom();
    v89State.open = true;
    v89State.unread = 0;
    var bd = document.getElementById("v89NotifBackdrop");
    if (bd) bd.classList.add("open");
    v89SyncBadges();
    v89RenderPanel();
    window.v89RefreshAlerts(false);
  };

  /* ================= v95 ₹0 OFFLINE LOCAL CHART CANDLE-CLOSE ALERT + SW DEDUP ================= */
  var v95LastLocalSigKey = "";

  window.v95OnLocalCandleClose = function(symId, tfId, bars) {
    try {
      if (v89State.cfg.localOfflineAlert === false) return;
      if (typeof brokerState !== "undefined" && brokerState && brokerState.connected && brokerState.url) return;
      if (typeof replayState !== "undefined" && replayState && replayState.active) return;
      if (!bars || bars.length < 5 || typeof computeSupertrend100_1 !== "function") return;
      var closedBars = bars.slice(0, bars.length - 1);
      if (closedBars.length < 4) return;
      var stArr = computeSupertrend100_1(closedBars, symId);
      if (!stArr || stArr.length < 2) return;
      var cSt = stArr[stArr.length - 1];
      var pSt = stArr[stArr.length - 2];
      if (!cSt || !pSt || cSt.dir === pSt.dir) return;
      var side = (cSt.dir === 1) ? "long" : "short";
      var sigKey = String(symId || "ETHUSD") + "_" + String(tfId || "10m") + "_" + String(cSt.time) + "_" + side;
      if (sigKey === v95LastLocalSigKey) return;
      v95LastLocalSigKey = sigKey;
      var lbl = (side === "long") ? "BUY (तेज़ी)" : "SELL (मंदी)";
      var nowStr = new Date().toLocaleTimeString("hi-IN");
      var stP = (typeof st100State !== "undefined" && st100State.period) ? st100State.period : 1;
      var stM = (typeof st100State !== "undefined" && st100State.multiplier !== undefined) ? st100State.multiplier : 1;
      var localAl = {
        id: "LOC_" + Date.now(),
        ts: Math.floor(Date.now() / 1000),
        ist_time: nowStr,
        kind: "signal",
        title: "⚡ DSM PRIME EXCHANGE INDIA · " + String(tfId || "10m") + " कैंडल बंद · " + lbl + " सिग्नल (स्थानीय ₹0)",
        body: String(symId || "ETHUSD") + " · सुपरट्रेंड (" + stP + ", " + stM + ") क्लोज़ $" + Number(cSt.close || 0).toFixed(2) + " · समय " + nowStr,
        symbol: String(symId || "ETHUSD"),
        side: side,
        lots: 0,
        entry_price: Number(cSt.close || 0),
        exit_price: Number(cSt.close || 0),
        pnl_usd: 0,
        pnl_inr: 0,
        tf: String(tfId || "10m"),
        exec_ms: 0
      };
      v89State.seenIds[localAl.id] = 1;
      v89State.alerts.unshift(localAl);
      if (v89State.alerts.length > 100) v89State.alerts = v89State.alerts.slice(0, 100);
      v89SaveSeen();
      v89SaveAlertsCache();
      if (!v89State.open) {
        v89State.unread++;
        v89SyncBadges();
      } else {
        v89RenderPanel();
      }
      v89DispatchLocalAlert(localAl);
    } catch (e) {}
  };

  if ("serviceWorker" in navigator && navigator.serviceWorker.addEventListener) {
    navigator.serviceWorker.addEventListener("message", function(ev) {
      var d = ev && ev.data;
      if (!d || typeof d !== "object") return;
      if (d.type === "DSM_PUSH_SHOWN" && d.id) {
        v89State.seenIds[d.id] = 1;
        v89SaveSeen();
      } else if (d.type === "DSM_PUSH_RESUB_NEEDED") {
        if ("Notification" in window && Notification.permission === "granted") {
          v89SubscribePushToVps(false);
        }
      }
    });
  }

  /* ================= v96 NOTIFICATION STUDIO, CUSTOM RULES & ₹0 CLOUDFLARE URL HANDLERS ================= */
  var V96_CF_KEY = "dsm_v96_cf_worker_url_v1";

  function v96LoadLocalStudioExtras() {
    try {
      if (window.__dsmLS) {
        v89State.cfUrl = String(window.__dsmLS.getItem(V96_CF_KEY) || "").trim();
      }
    } catch (e) {}
  }

  window.v96LoadStudio = function(notify, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89ApiFetch("/api/notif/studio", "GET").then(function(res) {
      if (res && res.ok) {
        if (res.templates && typeof res.templates === "object") v89State.templates = res.templates;
        if (Array.isArray(res.rules)) v89State.rules = res.rules;
        if (res.push_status) v89State.pushStatus = res.push_status;
        v89State.studioLoaded = true;
        if (v89State.open) v89RenderPanel();
        if (notify && typeof showSmartToast === "function") showSmartToast("✅ कस्टम नियम व संदेश स्टूडियो ताज़ा हो गया");
      }
    }).catch(function() {
      if (notify && typeof showSmartToast === "function") showSmartToast("⚠ वीपीएस से संपर्क नहीं हुआ");
    });
  };

  window.v96SetNotifTab = function(t, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89State.tab = t;
    v89RenderPanel();
    if ((t === "rules" || t === "studio") && !v89State.studioLoaded) {
      window.v96LoadStudio(false);
    }
  };

  window.v96SetNewRuleType = function(rt, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89State.newRuleType = rt;
    v89RenderPanel();
  };

  window.v96PickStyle = function(sk, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89State.editStyle = sk;
    v89RenderPanel();
  };

  window.v96InsertChip = function(tok, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var ta = document.getElementById("v96TplBody");
    if (!ta) return;
    var s = ta.selectionStart || ta.value.length;
    var e = ta.selectionEnd || ta.value.length;
    ta.value = ta.value.slice(0, s) + tok + ta.value.slice(e);
    ta.focus();
    try { ta.setSelectionRange(s + tok.length, s + tok.length); } catch (er) {}
  };

  window.v96InsertChipEl = function(btn, ev) {
    if (!btn) return;
    window.v96InsertChip(btn.getAttribute("data-tok") || "", ev);
  };

  window.v96SaveTemplate = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var sk = v89State.editStyle || "trade_flip";
    var tEl = document.getElementById("v96TplTitle");
    var bEl = document.getElementById("v96TplBody");
    var obj = {};
    obj[sk] = {
      title: tEl ? tEl.value.trim() : "",
      body: bEl ? bEl.value.trim() : ""
    };
    v89State.templates[sk] = obj[sk];
    v89ApiFetch("/api/notif/templates", "POST", { templates: obj }).then(function(res) {
      if (res && res.ok) {
        if (res.templates) v89State.templates = res.templates;
        if (typeof showSmartToast === "function") showSmartToast("✅ संदेश प्रारूप मुंबई वीपीएस में सुरक्षित सेव हो गया");
      } else if (typeof showSmartToast === "function") {
        showSmartToast("⚠ " + ((res && res.error) || "सेव विफल"));
      }
    }).catch(function() {
      if (typeof showSmartToast === "function") showSmartToast("⚠ पहले मुंबई वीपीएस जोड़ें");
    });
  };

  window.v96ResetTemplates = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89ApiFetch("/api/notif/templates", "POST", { reset: true }).then(function(res) {
      if (res && res.ok && res.templates) {
        v89State.templates = res.templates;
        v89RenderPanel();
        if (typeof showSmartToast === "function") showSmartToast("↺ प्रोफेशनल डिफ़ॉल्ट संदेश वापस आ गए");
      }
    }).catch(function() {
      if (typeof showSmartToast === "function") showSmartToast("⚠ वीपीएस से संपर्क नहीं हुआ");
    });
  };

  window.v96TestCurrentTemplate = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var sk = v89State.editStyle || "trade_flip";
    var tEl = document.getElementById("v96TplTitle");
    var bEl = document.getElementById("v96TplBody");
    window.v96TestStyle(sk, sk === "custom_candle" ? "1h" : "10m", "ETHUSD", ev, tEl ? tEl.value : "", bEl ? bEl.value : "");
  };

  window.v96TestStyle = function(styleKey, tf, sym, ev, customT, customB) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89ApiFetch("/api/notif/test-style", "POST", {
      style: styleKey || "trade_flip",
      tf: tf || "10m",
      symbol: sym || "ETHUSD",
      custom_title: customT || "",
      custom_body: customB || ""
    }).then(function(res) {
      if (res && res.ok && res.alert) {
        if (res.push_status) v89State.pushStatus = res.push_status;
        v89State.seenIds[res.alert.id] = 1;
        v89State.alerts.unshift(res.alert);
        v89SaveSeen();
        v89SaveAlertsCache();
        v89DispatchLocalAlert(res.alert);
        if (res.alert.push_result && typeof showSmartToast === "function") {
          var pr = res.alert.push_result;
          if (pr.ok) showSmartToast("✅ 6-बिंदु बैनर पुश सफल (कोड " + (pr.code || 201) + ") — ऊपर से नीचे खींचकर बड़ा बैनर देखें!");
          else if (pr.error) showSmartToast("⚠ पुश त्रुटि: " + pr.error);
        }
        v89RenderPanel();
      }
    }).catch(function() {
      var localDemo = {
        id: "TEST96_" + Date.now(),
        ts: Math.floor(Date.now() / 1000),
        ist_time: new Date().toLocaleTimeString("hi-IN"),
        kind: "entry",
        style: styleKey || "trade_flip",
        title: customT || "⚡ DSM PRIME EXCHANGE INDIA | 10m BUY फ्लिप | +₹18.40",
        body: customB || "1. लाभ/हानि: +₹18.40 (+$0.22 शुद्ध)\n2. एंट्री/एग्ज़िट: SHORT बंद $1428.10 | नई एंट्री LONG $1428.10 (1L, 25x)\n3. कुल शुल्क: ₹1.43 (ब्रोकरेज + 18% GST)\n4. दिन व समय: आज | " + new Date().toLocaleTimeString("hi-IN") + "\n5. कैंडल: हरी तेज़ी कैंडल · बुलिश एंगल्फिंग\n6. कारण: 10m सुपरट्रेंड (1,1.0) पक्की कैंडल क्लोज़िंग"
      };
      v89DispatchLocalAlert(localDemo);
    });
  };

  window.v96TestStyleEl = function(btn, ev) {
    if (!btn) return;
    window.v96TestStyle(btn.getAttribute("data-st") || "custom_candle", btn.getAttribute("data-tf") || "1h", btn.getAttribute("data-sym") || "ETHUSD", ev);
  };

  window.v96SaveNewRule = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var rt = v89State.newRuleType || "candle_close";
    var g = function(id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; };
    var rule = {
      type: rt,
      enabled: true,
      name: g("v96RuleName") || (rt === "clock_time" ? ("समय अलर्ट " + g("v96RuleTime")) : (rt === "price_cross" ? (g("v96RuleSym") + " प्राइस अलर्ट") : (g("v96RuleTf") + " कैंडल क्लोज़"))),
      symbol: g("v96RuleSym") || "ETHUSD",
      tf: g("v96RuleTf") || "1h",
      trigger: g("v96RuleTrig") || "every_close",
      st_period: Number(g("v96RuleStP") || 1),
      st_mult: Number(g("v96RuleStM") || 1.0),
      time_ist: g("v96RuleTime") || "17:25",
      days: g("v96RuleDays") || "daily",
      direction: g("v96RuleDir") || "above",
      target_price: Number(g("v96RulePx") || 0),
      custom_title: g("v96RuleTitle"),
      custom_body: g("v96RuleBody")
    };
    if (rt === "price_cross" && (!isFinite(rule.target_price) || rule.target_price <= 0)) {
      if (typeof showSmartToast === "function") showSmartToast("⚠ कृपया सही लक्ष्य भाव ($) भरें");
      return;
    }
    v89ApiFetch("/api/notif/rules/save", "POST", { rule: rule }).then(function(res) {
      if (res && res.ok) {
        if (Array.isArray(res.rules)) v89State.rules = res.rules;
        v89RenderPanel();
        if (typeof showSmartToast === "function") showSmartToast("✅ कस्टम नियम जुड़ गया — अब ठीक समय पर अलग स्टाइल में अलर्ट आएगा!");
      } else if (typeof showSmartToast === "function") {
        showSmartToast("⚠ " + ((res && res.error) || "नियम सेव नहीं हुआ"));
      }
    }).catch(function() {
      if (typeof showSmartToast === "function") showSmartToast("⚠ पहले मुंबई वीपीएस जोड़ें");
    });
  };

  window.v96ToggleRule = function(rid, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89ApiFetch("/api/notif/rules/toggle", "POST", { id: rid }).then(function(res) {
      if (res && res.ok && Array.isArray(res.rules)) {
        v89State.rules = res.rules;
        v89RenderPanel();
      }
    }).catch(function() {});
  };

  window.v96ToggleRuleEl = function(btn, ev) {
    if (!btn) return;
    window.v96ToggleRule(btn.getAttribute("data-rid") || "", ev);
  };

  window.v96DeleteRule = function(rid, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v89ApiFetch("/api/notif/rules/delete", "POST", { id: rid }).then(function(res) {
      if (res && res.ok && Array.isArray(res.rules)) {
        v89State.rules = res.rules;
        v89RenderPanel();
        if (typeof showSmartToast === "function") showSmartToast("🗑 कस्टम नियम हटा दिया गया");
      }
    }).catch(function() {});
  };

  window.v96DeleteRuleEl = function(btn, ev) {
    if (!btn) return;
    window.v96DeleteRule(btn.getAttribute("data-rid") || "", ev);
  };

  window.v96SaveCfUrl = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var el = document.getElementById("v96CfUrlInp");
    var url = el ? el.value.trim().replace(/\/+$/, "") : "";
    v89State.cfUrl = url;
    try { if (window.__dsmLS) window.__dsmLS.setItem(V96_CF_KEY, url); } catch (e) {}
    if (typeof showSmartToast === "function") {
      showSmartToast(url ? "✅ ₹0 क्लाउडफ्लेयर बैकअप लिंक सुरक्षित सेव हो गया" : "₹0 बैकअप लिंक हटाया गया");
    }
  };

  v96LoadLocalStudioExtras();
  v89LoadStore();
  setTimeout(function() {
    v89InjectStylesAndDom();
    v89SyncBadges();
    if ("Notification" in window && Notification.permission === "granted") {
      v89SubscribePushToVps(false);
    }
  }, 600);
  window.v89RenderNotifPanelIfOpen = function() { if (v89State.open) v89RenderPanel(); };
})();
