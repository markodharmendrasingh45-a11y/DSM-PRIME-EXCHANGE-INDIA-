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
      localOfflineAlert: true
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

  function v89SaveCfg() {
    try {
      if (window.__dsmLS) window.__dsmLS.setItem(V89_CFG_KEY, JSON.stringify(v89State.cfg));
    } catch (e) {}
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
      + '<strong>' + v89Esc(al.title || "डीएसएम प्राइम अलर्ट") + '</strong>'
      + '<span class="v89-bn-tm">' + v89Esc(al.ist_time || "") + '</span>'
      + '</div>'
      + '<div class="v89-bn-body">' + v89Esc(al.body || "") + '</div>';
    if (v89State.bannerTimer) clearTimeout(v89State.bannerTimer);
    v89State.bannerTimer = setTimeout(function() {
      el.classList.remove("open");
    }, 6500);
  }

  function v89ShowNativeOsNotif(al) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    var opts = {
      body: String(al.body || ""),
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      tag: "dsm_" + String(al.id || Date.now()),
      renotify: true,
      vibrate: v89State.cfg.vibrate ? [180, 70, 180, 70, 240] : undefined
    };
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function(reg) {
          if (reg && reg.showNotification) reg.showNotification(String(al.title || "डीएसएम प्राइम"), opts);
        }).catch(function() {
          try { new Notification(String(al.title || "डीएसएम प्राइम"), opts); } catch (e) {}
        });
      } else {
        new Notification(String(al.title || "डीएसएम प्राइम"), opts);
      }
    } catch (e) {}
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
    v89PlayChime(al.kind);
    if (v89State.cfg.vibrate && navigator.vibrate) {
      try { navigator.vibrate([160, 60, 160]); } catch (e) {}
    }
    v89ShowNativeOsNotif(al);
    if (v89State.cfg.voice && !document.hidden) {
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
        + ".v89-cmd-box{font-family:monospace;font-size:8.3px;color:#FFE047;background:#02050C;border:1px solid rgba(255,224,71,0.42);border-radius:7px;padding:6px 7px;word-break:break-all;line-height:1.4;}";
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
        + '  <div class="v89-hd-l"><span>🔔 प्रोफेशनल फोन अलर्ट केंद्र</span></div>'
        + '  <div class="v89-hd-r">'
        + '    <button type="button" class="wl-icon-act" style="color:#00E5FF;" onclick="toggleVoiceStudioPanel(event)" title="डीएसएम वॉइस स्टूडियो खोलें">🎙️</button>'
        + '    <button type="button" class="wl-icon-act" onclick="v89RefreshAlerts(true,event)" title="ताज़ा अलर्ट खींचें">↻</button>'
        + '    <button type="button" id="v89FullBtn" class="wl-icon-act v77-exp-btn" onclick="v89ToggleFull(event)" title="बड़ा / सामान्य आकार">⤢</button>'
        + '    <button type="button" class="wl-icon-act" onclick="closeProNotifPanel(event)" title="बंद करें">✕</button>'
        + '  </div>'
        + '</div>'
        + '<div id="v89NotifBody" class="v89-body"></div>'
        + '</div>';
      document.body.appendChild(bd);
    }
  }

  function v89RenderPanel() {
    var body = document.getElementById("v89NotifBody");
    if (!body) return;
    var perm = ("Notification" in window) ? Notification.permission : "unsupported";
    var permTxt = perm === "granted" ? "🟢 अनुमति चालू" : (perm === "denied" ? "🔴 ब्राउज़र में ब्लॉक" : "🟡 अनुमति बाकी");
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
      + '<div class="v89-row"><strong>📱 फोन नोटिफिकेशन व लॉक-स्क्रीन स्थिति</strong><span style="font-size:8.6px;color:#7CE8FF;">संस्करण 95</span></div>'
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
      + '  <button type="button" class="v89-btn gld" onclick="v89SendTestAlert(0,event)">🧪 अभी टेस्ट अलर्ट</button>'
      + '</div>'
      + '<button type="button" class="v89-btn" style="width:100%;border-color:#00E5FF;color:#7CE8FF;" onclick="v89SendTestAlert(5,event)">🔒 5 सेकंड बैकग्राउंड/लॉक-स्क्रीन टेस्ट (दबाकर दूसरे ऐप में जाएँ या लॉक करें)</button>'
      + diagHtml;

    if (!ps.lib_installed) {
      html += '<div style="margin-top:2px;font-size:8.4px;color:#FFE047;line-height:1.4;">'
        + 'ऐप खुले होने पर सभी अलर्ट अभी तुरंत बजेंगे। <strong>फोन लॉक होने पर भी पुश</strong> पाने हेतु टर्मियस में केवल 1 बार यह 3-सेकंड कमांड चलाएँ:'
        + '</div>'
        + '<div class="v89-cmd-box">' + vpsCmd + '</div>'
        + '<button type="button" class="v89-btn" style="height:26px;font-size:8.8px;" onclick="v89CopyVpsPushCmd(event)">📋 लॉक-स्क्रीन पुश कमांड कॉपी करें</button>';
    }
    html += '</div>';

    html += '<div class="v89-card">'
      + '<div class="v89-row"><strong>⚙ किन-किन घटनाओं पर नोटिफिकेशन आए</strong></div>'
      + '<div class="v89-row"><div><span>⚡ 10m कैंडल क्लोज़ सिग्नल (BUY/SELL)</span><span class="v89-sub">सुपरट्रेंड (1,1) क्लोज़ होते ही सटीक सेकंड सहित</span></div><button type="button" class="v89-tog ' + (c.onSignal ? "on" : "") + '" onclick="v89ToggleCfg(\'onSignal\',event)">' + (c.onSignal ? "ON" : "OFF") + '</button></div>'
      + '<div class="v89-row"><div><span>✅ DSMAUTOSP ट्रेड एग्ज़िट रिपोर्ट</span><span class="v89-sub">एंट्री → एग्ज़िट भाव, शुद्ध लाभ-हानि व घंटा:मिनट:सेकंड</span></div><button type="button" class="v89-tog ' + (c.onExit ? "on" : "") + '" onclick="v89ToggleCfg(\'onExit\',event)">' + (c.onExit ? "ON" : "OFF") + '</button></div>'
      + '<div class="v89-row"><div><span>🚀 DSMAUTOSP नया ट्रेड एंट्री रिपोर्ट</span><span class="v89-sub">नई दिशा, लॉट, एंट्री भाव व निष्पादन समय</span></div><button type="button" class="v89-tog ' + (c.onEntry ? "on" : "") + '" onclick="v89ToggleCfg(\'onEntry\',event)">' + (c.onEntry ? "ON" : "OFF") + '</button></div>'
      + '<div class="v89-row"><div><span>🔔 प्रोफेशनल घंटी आवाज़ · 📳 कंपन</span><span class="v89-sub">हर अलर्ट पर साफ घंटी व हल्का कंपन</span></div><div style="display:flex;gap:4px;"><button type="button" class="v89-tog ' + (c.sound ? "on" : "") + '" onclick="v89ToggleCfg(\'sound\',event)">' + (c.sound ? "🔔 ON" : "मूक") + '</button><button type="button" class="v89-tog ' + (c.vibrate ? "on" : "") + '" onclick="v89ToggleCfg(\'vibrate\',event)">' + (c.vibrate ? "📳 ON" : "OFF") + '</button></div></div>'
      + '<div class="v89-row"><div><span>🔊 हिंदी आवाज़ में बोलकर बताएँ</span><span class="v89-sub">ऐप खुले रहने पर ट्रेड व सिग्नल हिंदी में सुनें</span></div><button type="button" class="v89-tog ' + (c.voice ? "on" : "") + '" onclick="v89ToggleCfg(\'voice\',event)">' + (c.voice ? "ON" : "OFF") + '</button></div>'
      + '<div class="v89-row"><div><span>📡 बिना वीपीएस स्थानीय चार्ट अलर्ट (₹0 मुफ़्त)</span><span class="v89-sub">वीपीएस बंद होने पर भी खुले ऐप में कैंडल क्लोज़ पर सुनहरे लोगो संग अलर्ट</span></div><button type="button" class="v89-tog ' + (c.localOfflineAlert !== false ? "on" : "") + '" onclick="v89ToggleCfg(\'localOfflineAlert\',event)">' + (c.localOfflineAlert !== false ? "ON" : "OFF") + '</button></div>'
      + '<div style="font-size:8.2px;color:#7CE8FF;background:#030712;border:1px solid #1E293B;border-radius:7px;padding:4px 7px;">⚡ 1 संपूर्ण सुपर-नोटिफिकेशन (सिग्नल + एग्ज़िट + एंट्री एक साथ) · 24 घंटे वैधता सक्रिय</div>'
      + '</div>';

    html += '<div class="v89-card">'
      + '<div class="v89-row">'
      + '  <strong>📜 लाइव नोटिफिकेशन इतिहास (' + v89State.alerts.length + ')</strong>'
      + '  <button type="button" class="v89-btn red" style="height:22px;padding:0 7px;font-size:8.4px;" onclick="v89ClearAlertHistory(event)">🗑 साफ़</button>'
      + '</div>';

    if (!v89State.alerts.length) {
      html += '<div style="font-size:9.4px;color:#94A3B8;text-align:center;padding:12px 4px;">अभी तक कोई अलर्ट दर्ज नहीं है — ऊपर "अभी टेस्ट अलर्ट" दबाकर जांचें।</div>';
    } else {
      for (var i = 0; i < v89State.alerts.length; i++) {
        var a = v89State.alerts[i];
        var clsA = a.kind === "signal" ? "signal" : (a.kind === "entry" ? "entry" : (a.kind === "exit" ? (Number(a.pnl_inr || 0) >= 0 ? "exit-win" : "exit-loss") : ""));
        html += '<div class="v89-al-item ' + clsA + '">'
          + '<div class="v89-al-top"><span>' + v89Esc(a.title) + '</span><span class="v89-al-tm">' + v89Esc(a.ist_time || "") + '</span></div>'
          + '<div class="v89-al-txt">' + v89Esc(a.body) + '</div>'
          + '</div>';
      }
    }
    html += '</div>';

    if (body.__v89LastHtml !== html) {
      var sc = body.scrollTop || 0;
      body.__v89LastHtml = html;
      body.innerHTML = html;
      if (sc > 0) body.scrollTop = sc;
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
        title: "🔔 डीएसएम प्राइम · परीक्षण अलर्ट",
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
        title: "⚡ डीएसएम प्राइम · " + String(tfId || "10m") + " कैंडल बंद · " + lbl + " सिग्नल (स्थानीय ₹0)",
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

  v89LoadStore();
  setTimeout(function() {
    v89InjectStylesAndDom();
    v89SyncBadges();
    if ("Notification" in window && Notification.permission === "granted") {
      v89SubscribePushToVps(false);
    }
  }, 600);
})();
