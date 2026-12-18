/* DSM PRIME v88 — 32: बिना-टर्मियस गिटहब → मुंबई वीपीएस स्वतः अपडेटर नियंत्रक (शुद्ध संस्करण) */
  (function() {
    try { if (window.__dsmLS) window.__dsmLS.removeItem("dsm_v80_rpl_intel_v1"); } catch (e) {}

    window.v80RenderVpsAutoUpdaterCard = function() {
      var u = (typeof brokerState !== "undefined" && brokerState && brokerState.vpsUpdater) ? brokerState.vpsUpdater : {};
      var curV = u.current_version || 110;
      var remV = u.remote_version || curV;
      var stTxt = u.last_status || "हर 30 सेकंड में हल्की जांच · 0% ट्रेड बाधा (4-परत सुरक्षा)";
      var chkAt = u.last_check_at || "--";
      return '<div class="bk-card" style="border-color:#FFE047;margin-top:6px;">'
        + '<div class="bk-card-hd"><span style="color:#FFE047;">🔄 बिना-टर्मियस मुंबई वीपीएस स्वतः अपडेटर</span><span style="font-size:8.4px;color:#00FFAA;">सर्वर v' + curV + ' / गिटहब v' + remV + '</span></div>'
        + '<div style="font-size:8.6px;color:#CBD5E1;line-height:1.45;background:#030712;border:1px solid #1E293B;border-radius:6px;padding:5px 7px;margin-bottom:6px;">'
        + 'स्थिति: <strong style="color:#00FFAA;">' + String(stTxt).replace(/</g, "&lt;") + '</strong><br>'
        + 'आखिरी जांच: ' + String(chkAt).replace(/</g, "&lt;") + ' · भविष्य में केवल गिटहब अपलोड करें, वीपीएस खुद अपडेट होगा।'
        + '</div>'
        + '<button type="button" class="bk-btn gold" style="width:100%;height:30px;font-size:9.4px;" onclick="v80TriggerVpsSelfUpdate(event)">⚡ अभी गिटहब से मुंबई वीपीएस अपडेट करें (बिना टर्मियस)</button>'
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
      if (typeof window.showSmartToast === "function") window.showSmartToast("🔄 मुंबई वीपीएस गिटहब से सुरक्षित अपडेट जांच रहा है...");
      var hdrs = { "Content-Type": "application/json" };
      if (tok) hdrs["X-Bridge-Token"] = tok;
      fetch(base + "/api/vps-self-update", { method: "POST", headers: hdrs, body: JSON.stringify({ force: true }) })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          if (d && d.state && typeof brokerState !== "undefined") brokerState.vpsUpdater = d.state;
          if (typeof renderBrokerPanel === "function") renderBrokerPanel();
          if (d && d.ok) {
            if (typeof window.showSmartToast === "function") window.showSmartToast(d.message || "✅ मुंबई वीपीएस अपडेट सफल");
            if (d.updated) setTimeout(function() { if (typeof syncBrokerNow === "function") syncBrokerNow(true); }, 4500);
          } else {
            if (typeof window.showSmartToast === "function") window.showSmartToast("⚠ " + ((d && d.error) || "अपडेट विफल"));
          }
        })
        .catch(function() {
          if (typeof window.showSmartToast === "function") window.showSmartToast("⚠ मुंबई वीपीएस से संपर्क नहीं हुआ");
        });
    };
  })();
