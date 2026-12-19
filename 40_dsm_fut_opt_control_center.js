/* DSM PRIME EXCHANGE INDIA v130 — ISOLATED PLUGIN MODULE 40: 40_dsm_fut_opt_control_center.js */
/* Dedicated Separate Control Center for Options + Futures + 1:3 TP/SL + Auto-Shift with 1-Click Global Execution */
(function() {
  "use strict";
  if (window.__dsmV130CtrlLoaded) return;
  window.__dsmV130CtrlLoaded = true;

  var v130Open = false;
  var v130Saving = false;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function getCfg() {
    var base = (window.dsmMasterCfg && typeof window.dsmMasterCfg === "object") ? window.dsmMasterCfg : {};
    var c = Object.assign({
      enabled: true,
      mode: "LIVE",
      coin: "ETH",
      tf: "10m",
      futures_enabled: false,
      options_enabled: true,
      auto_fallback_futures: true,
      trade_mode: "options_only",
      opt_max_prem_usd: 1.0,
      opt_eth_lots: 100,
      opt_btc_lots: 1000,
      opt_coin_mode: "both_first",
      opt_limit_en_ex: true,
      opt_next_day_after_5pm: true,
      rr_sl_pct: 25.0,
      rr_mult: 3.0,
      rr_reentry_enabled: true,
      rr_reentry_cooldown_sec: 5.0,
      opt_expiry_guard: true,
      lot_mode: "auto_pct",
      fixed_lots: 1,
      auto_pct: 100,
      leverage: 25,
      futures_min_inr: 0,
      smart_tsl_limit_mode: true,
      st_period: 1,
      st_mult: 1.0
    }, base);
    if (typeof base.futures_enabled === "undefined") {
      c.futures_enabled = (c.trade_mode === "futures_only" || c.trade_mode === "both");
    }
    if (typeof base.options_enabled === "undefined") {
      c.options_enabled = (c.trade_mode === "options_only" || c.trade_mode === "both");
    }
    return c;
  }

  function syncTradeModeFromFlags(c) {
    if (c.futures_enabled && c.options_enabled) c.trade_mode = "both";
    else if (c.options_enabled) c.trade_mode = "options_only";
    else if (c.futures_enabled) c.trade_mode = "futures_only";
    else c.trade_mode = "options_only";
  }

  function setCfgVal(key, val) {
    window.dsmMasterCfg = getCfg();
    window.dsmMasterCfg[key] = val;
    if (key === "futures_enabled" || key === "options_enabled") {
      syncTradeModeFromFlags(window.dsmMasterCfg);
    }
    window.__v74McDirty = true;
    renderPanel();
  }

  function injectCss() {
    if (document.getElementById("v130CtrlCss")) return;
    var st = document.createElement("style");
    st.id = "v130CtrlCss";
    st.textContent = [
      "#v130CtrlBackdrop{display:none;position:fixed;inset:0;z-index:132;pointer-events:none;}",
      "#v130CtrlBackdrop.open{display:block;}",
      "#v130CtrlPanel{position:fixed;top:calc(var(--sat,0px) + 6px);left:calc(var(--patti-w,46px) + var(--sal,0px) + 6px);width:min(420px,calc(100vw - var(--patti-w,46px) - var(--sal,0px) - 14px));height:min(660px,calc(var(--dsm-lock-h,100svh) - 12px - var(--sat,0px) - var(--sab,0px)));max-height:calc(var(--dsm-lock-h,100svh) - 12px);background:rgba(4,7,14,0.985);border:1.5px solid #FFE047;border-radius:15px;display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;box-shadow:0 18px 50px rgba(0,0,0,0.96);color:#F8FAFC;font-family:system-ui,-apple-system,sans-serif;}",
      "body.v69-patti-closed #v130CtrlPanel{left:calc(var(--sal,0px) + 8px);width:min(420px,calc(100vw - var(--sal,0px) - 16px));}",
      ".v130-hd{display:flex;align-items:center;justify-content:space-between;padding:9px 11px;background:#080D1A;border-bottom:1px solid #1E293B;flex-shrink:0;gap:6px;}",
      ".v130-hd-t{font-size:12px;font-weight:900;color:#FFE047;display:flex;align-items:center;gap:6px;}",
      ".v130-bdg{font-size:8.5px;font-weight:900;padding:1.5px 6px;border-radius:99px;background:rgba(0,255,170,0.16);color:#00FFAA;border:1px solid rgba(0,255,170,0.45);}",
      ".v130-x{width:28px;height:28px;border-radius:8px;border:1px solid #334155;background:#0D1526;color:#FFF;font-size:13px;font-weight:900;cursor:pointer;}",
      ".v130-body{flex:1;overflow-y:auto;padding:9px;display:flex;flex-direction:column;gap:8px;-webkit-overflow-scrolling:touch;}",
      ".v130-sec{background:#060B15;border:1px solid #1E293B;border-radius:11px;padding:9px;display:flex;flex-direction:column;gap:7px;}",
      ".v130-sec.opt{border-color:rgba(0,255,170,0.55);}",
      ".v130-sec.fut{border-color:rgba(0,229,255,0.52);}",
      ".v130-sec.top{border-color:rgba(255,224,71,0.58);}",
      ".v130-sec.rr{border-color:rgba(168,85,247,0.58);}",
      ".v130-row{display:flex;align-items:center;justify-content:space-between;gap:6px;}",
      ".v130-st{font-size:11px;font-weight:900;color:#F8FAFC;}",
      ".v130-sub{font-size:8.8px;color:#94A3B8;line-height:1.4;}",
      ".v130-g2{display:grid;grid-template-columns:1fr 1fr;gap:5px;}",
      ".v130-g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;}",
      ".v130-g4{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:4px;}",
      ".v130-chip{height:30px;border-radius:8px;border:1px solid #263449;background:#030712;color:#CBD5E1;font-size:9.1px;font-weight:800;cursor:pointer;padding:0 6px;}",
      ".v130-chip.on{border-color:#00FFAA;background:rgba(0,255,170,0.16);color:#00FFAA;}",
      ".v130-chip.gold{border-color:#FFE047;background:rgba(255,224,71,0.16);color:#FFE047;}",
      ".v130-chip.red{border-color:#FF4D6A;background:rgba(255,77,106,0.16);color:#FF7A90;}",
      ".v130-lbl{font-size:8.6px;font-weight:800;color:#94A3B8;margin-bottom:3px;display:flex;justify-content:space-between;}",
      ".v130-inp{width:100%;height:31px;box-sizing:border-box;background:#02050C;border:1px solid #334155;border-radius:8px;color:#FFF;font-size:11.5px;font-weight:900;padding:0 8px;outline:none;}",
      ".v130-inp:focus{border-color:#FFE047;}",
      ".v130-foot{padding:8px 9px;background:#070C17;border-top:1px solid #1E293B;flex-shrink:0;}",
      ".v130-apply{width:100%;height:40px;border-radius:11px;border:none;background:linear-gradient(90deg,#00FFAA,#FFE047);color:#000000;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 6px 20px rgba(0,255,170,0.32);}",
      ".v130-apply:disabled{opacity:0.6;cursor:not-allowed;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function ensureDom() {
    injectCss();
    var bd = document.getElementById("v130CtrlBackdrop");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "v130CtrlBackdrop";
      bd.innerHTML =
        '<div id="v130CtrlPanel" role="dialog" aria-label="फ्यूचर्स व ऑप्शन मास्टर कंट्रोल">' +
          '<div class="v130-hd">' +
            '<div class="v130-hd-t"><span>⚡ फ्यूचर्स व ऑप्शन नियंत्रण</span><span class="v130-bdg">संस्करण 130</span></div>' +
            '<button type="button" class="v130-x" onclick="closeV130ControlPanel(event)" title="बंद करें">✕</button>' +
          '</div>' +
          '<div id="v130CtrlBody" class="v130-body"></div>' +
          '<div class="v130-foot">' +
            '<button type="button" id="v130ApplyBtn" class="v130-apply" onclick="v130ApplyEverywhereNow(event)">🚀 1-क्लिक में सब जगह लागू व चालू करें</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(bd);
    }
    return bd;
  }

  function renderPanel() {
    var body = document.getElementById("v130CtrlBody");
    if (!body) return;
    var c = getCfg();
    var applyBtn = document.getElementById("v130ApplyBtn");
    if (applyBtn) {
      applyBtn.disabled = !!v130Saving;
      applyBtn.textContent = v130Saving ? "⏳ फोन व मुंबई वीपीएस पर लागू हो रहा..." : "🚀 1-क्लिक में सब जगह लागू व चालू करें";
    }

    var slNum = Number(c.rr_sl_pct || 25);
    var rrNum = Number(c.rr_mult || 3);
    var tpNum = (slNum * rrNum).toFixed(0);
    var ethCost = (Number(c.opt_eth_lots || 100) * 0.01 * Number(c.opt_max_prem_usd || 1)).toFixed(2);
    var btcCost = (Number(c.opt_btc_lots || 1000) * 0.001 * Number(c.opt_max_prem_usd || 1)).toFixed(2);
    var tfs = ["1m", "3m", "5m", "10m", "15m", "30m", "1h"];

    var html = "";

    html += '<div class="v130-sec top">'
      + '<div class="v130-row"><span class="v130-st">⚡ मास्टर ऑटो-बॉट स्थिति</span><span style="font-size:9px;color:#00FFAA;">' + esc(window.__v74LastSyncStatus || "तैयार") + '</span></div>'
      + '<div class="v130-g2">'
      + '  <button type="button" class="v130-chip ' + (c.enabled ? "on" : "red") + '" onclick="v130SetField(\'enabled\',' + (!c.enabled) + ',event)">' + (c.enabled ? "🟢 ऑटो बॉट: चालू" : "🔴 ऑटो बॉट: बंद") + '</button>'
      + '  <button type="button" class="v130-chip ' + (c.mode === "LIVE" ? "gold" : "") + '" onclick="v130SetField(\'mode\',\'' + (c.mode === "LIVE" ? "TEST" : "LIVE") + '\',event)">' + (c.mode === "LIVE" ? "⚡ असली LIVE मोड" : "🧪 टेस्ट मोड") + '</button>'
      + '</div>'
      + '<div class="v130-sub">ऑप्शन (डिफ़ॉल्ट) + न मिलने पर ऑटो-शिफ्ट फ्यूचर्स + 1:3 टारगेट री-एंट्री — नीचे 1 क्लिक दबाते ही फोन व मुंबई वीपीएस में सब जगह लागू होगा।</div>'
      + '</div>';

    /* 1. OPTIONS SECTION */
    html += '<div class="v130-sec opt">'
      + '<div class="v130-row"><span class="v130-st" style="color:#00FFAA;">🎯 1. ऑप्शन नियंत्रण (≤ $' + Number(c.opt_max_prem_usd || 1).toFixed(2) + ' · स्पॉट के पास)</span>'
      + '  <button type="button" class="v130-chip ' + (c.options_enabled ? "on" : "red") + '" style="height:26px;padding:0 10px;" onclick="v130SetField(\'options_enabled\',' + (!c.options_enabled) + ',event)">' + (c.options_enabled ? "चालू" : "बंद") + '</button>'
      + '</div>'
      + '<div class="v130-g3">'
      + '  <button type="button" class="v130-chip ' + (c.opt_coin_mode === "both_first" ? "on" : "") + '" onclick="v130SetField(\'opt_coin_mode\',\'both_first\',event)">ETH+BTC (पहला)</button>'
      + '  <button type="button" class="v130-chip ' + (c.opt_coin_mode === "ETH" ? "on" : "") + '" onclick="v130SetField(\'opt_coin_mode\',\'ETH\',event)">केवल ETH</button>'
      + '  <button type="button" class="v130-chip ' + (c.opt_coin_mode === "BTC" ? "on" : "") + '" onclick="v130SetField(\'opt_coin_mode\',\'BTC\',event)">केवल BTC</button>'
      + '</div>'
      + '<div class="v130-g3">'
      + '  <div><div class="v130-lbl"><span>अधिकतम प्रीमियम $</span></div><input class="v130-inp" type="number" min="0.05" max="500" step="0.1" value="' + Number(c.opt_max_prem_usd || 1) + '" oninput="v130NumField(\'opt_max_prem_usd\',this.value)" /></div>'
      + '  <div><div class="v130-lbl"><span>ETH लॉट (1=100L)</span></div><input class="v130-inp" type="number" min="1" max="100000" step="1" value="' + Number(c.opt_eth_lots || 100) + '" oninput="v130NumField(\'opt_eth_lots\',this.value)" /></div>'
      + '  <div><div class="v130-lbl"><span>BTC लॉट (1=1000L)</span></div><input class="v130-inp" type="number" min="1" max="500000" step="10" value="' + Number(c.opt_btc_lots || 1000) + '" oninput="v130NumField(\'opt_btc_lots\',this.value)" /></div>'
      + '</div>'
      + '<div class="v130-g4">'
      + '  <button type="button" class="v130-chip ' + (Math.abs(Number(c.opt_max_prem_usd) - 0.5) < 0.01 ? "gold" : "") + '" onclick="v130SetField(\'opt_max_prem_usd\',0.5,event)">$0.5</button>'
      + '  <button type="button" class="v130-chip ' + (Math.abs(Number(c.opt_max_prem_usd) - 1.0) < 0.01 ? "gold" : "") + '" onclick="v130SetField(\'opt_max_prem_usd\',1.0,event)">$1.0</button>'
      + '  <button type="button" class="v130-chip ' + (Math.abs(Number(c.opt_max_prem_usd) - 2.0) < 0.01 ? "gold" : "") + '" onclick="v130SetField(\'opt_max_prem_usd\',2.0,event)">$2.0</button>'
      + '  <button type="button" class="v130-chip ' + (Math.abs(Number(c.opt_max_prem_usd) - 5.0) < 0.01 ? "gold" : "") + '" onclick="v130SetField(\'opt_max_prem_usd\',5.0,event)">$5.0</button>'
      + '</div>'
      + '<div class="v130-sub" style="color:#FFE047;">अनुमानित लागत: ETH (' + Number(c.opt_eth_lots || 100) + 'L) ≈ $' + ethCost + ' | BTC (' + Number(c.opt_btc_lots || 1000) + 'L) ≈ $' + btcCost + '</div>'
      + '<div class="v130-g2">'
      + '  <button type="button" class="v130-chip ' + (c.opt_limit_en_ex ? "on" : "") + '" onclick="v130SetField(\'opt_limit_en_ex\',' + (!c.opt_limit_en_ex) + ',event)">लिमिट EN/EX: ' + (c.opt_limit_en_ex ? "चालू" : "बंद") + '</button>'
      + '  <button type="button" class="v130-chip ' + (c.opt_next_day_after_5pm ? "on" : "") + '" onclick="v130SetField(\'opt_next_day_after_5pm\',' + (!c.opt_next_day_after_5pm) + ',event)">5 PM बाद अगली एक्सपायरी: ' + (c.opt_next_day_after_5pm ? "चालू" : "बंद") + '</button>'
      + '</div>'
      + '<button type="button" class="v130-chip ' + (c.auto_fallback_futures ? "gold" : "") + '" style="width:100%;" onclick="v130SetField(\'auto_fallback_futures\',' + (!c.auto_fallback_futures) + ',event)">🔄 $' + Number(c.opt_max_prem_usd || 1).toFixed(1) + ' ऑप्शन न मिले तो स्वतः फ्यूचर्स (100% फंड): ' + (c.auto_fallback_futures ? "चालू" : "बंद") + '</button>'
      + '</div>';

    /* 2. FUTURES SECTION */
    html += '<div class="v130-sec fut">'
      + '<div class="v130-row"><span class="v130-st" style="color:#00E5FF;">🚀 2. फ्यूचर्स नियंत्रण (अलग सेक्शन)</span>'
      + '  <button type="button" class="v130-chip ' + (c.futures_enabled ? "on" : "red") + '" style="height:26px;padding:0 10px;" onclick="v130SetField(\'futures_enabled\',' + (!c.futures_enabled) + ',event)">' + (c.futures_enabled ? "चालू" : "बंद") + '</button>'
      + '</div>'
      + '<div class="v130-g2">'
      + '  <button type="button" class="v130-chip ' + (c.coin === "ETH" ? "on" : "") + '" onclick="v130SetField(\'coin\',\'ETH\',event)">एथेरियम (ETHUSD)</button>'
      + '  <button type="button" class="v130-chip ' + (c.coin === "BTC" ? "on" : "") + '" onclick="v130SetField(\'coin\',\'BTC\',event)">बिटकॉइन (BTCUSD)</button>'
      + '</div>'
      + '<div class="v130-g2">'
      + '  <button type="button" class="v130-chip ' + (c.lot_mode === "auto_pct" ? "on" : "") + '" onclick="v130SetField(\'lot_mode\',\'auto_pct\',event)">ऑटो 100% फंड</button>'
      + '  <button type="button" class="v130-chip ' + (c.lot_mode === "fixed" ? "on" : "") + '" onclick="v130SetField(\'lot_mode\',\'fixed\',event)">तय लॉट संख्या</button>'
      + '</div>'
      + '<div class="v130-g3">'
      + '  <div><div class="v130-lbl"><span>तय लॉट</span></div><input class="v130-inp" type="number" min="1" max="100000" step="1" value="' + Number(c.fixed_lots || 1) + '" oninput="v130NumField(\'fixed_lots\',this.value)" /></div>'
      + '  <div><div class="v130-lbl"><span>लीवरेज (x)</span></div><input class="v130-inp" type="number" min="1" max="100" step="1" value="' + Number(c.leverage || 25) + '" oninput="v130NumField(\'leverage\',this.value)" /></div>'
      + '  <div><div class="v130-lbl"><span>ऑटो फंड %</span></div><input class="v130-inp" type="number" min="1" max="100" step="1" value="' + Number(c.auto_pct || 100) + '" oninput="v130NumField(\'auto_pct\',this.value)" /></div>'
      + '</div>'
      + '<button type="button" class="v130-chip ' + (c.smart_tsl_limit_mode ? "on" : "") + '" style="width:100%;" onclick="v130SetField(\'smart_tsl_limit_mode\',' + (!c.smart_tsl_limit_mode) + ',event)">🎯 फ्यूचर्स लिमिट EN/EX + मार्केट बैकअप: ' + (c.smart_tsl_limit_mode ? "चालू" : "बंद") + '</button>'
      + '</div>';

    /* 3. 1:3 TARGET, STOP-LOSS & RE-ENTRY SECTION */
    html += '<div class="v130-sec rr">'
      + '<div class="v130-row"><span class="v130-st" style="color:#D8B4FE;">🏆 3. 1:3 टारगेट, स्टॉप-लॉस व री-एंट्री</span><span style="font-size:9.5px;color:#00FFAA;">SL ' + slNum + '% → TP ' + tpNum + '%</span></div>'
      + '<div class="v130-g3">'
      + '  <div><div class="v130-lbl"><span>स्टॉप-लॉस %</span></div><input class="v130-inp" type="number" min="0" max="95" step="1" value="' + slNum + '" oninput="v130NumField(\'rr_sl_pct\',this.value)" /></div>'
      + '  <div><div class="v130-lbl"><span>टारगेट गुणक (1:X)</span></div><input class="v130-inp" type="number" min="1" max="10" step="0.5" value="' + rrNum + '" oninput="v130NumField(\'rr_mult\',this.value)" /></div>'
      + '  <div><div class="v130-lbl"><span>री-एंट्री विराम (से.)</span></div><input class="v130-inp" type="number" min="2" max="60" step="1" value="' + Number(c.rr_reentry_cooldown_sec || 5) + '" oninput="v130NumField(\'rr_reentry_cooldown_sec\',this.value)" /></div>'
      + '</div>'
      + '<button type="button" class="v130-chip ' + (c.rr_reentry_enabled ? "on" : "red") + '" style="width:100%;" onclick="v130SetField(\'rr_reentry_enabled\',' + (!c.rr_reentry_enabled) + ',event)">🔁 1:' + rrNum + ' (' + tpNum + '%) बुक होते ही 5 सेकंड बाद स्वतः री-एंट्री: ' + (c.rr_reentry_enabled ? "चालू" : "बंद") + '</button>'
      + '</div>';

    /* 4. SUPERTREND & TIMEFRAME */
    html += '<div class="v130-sec">'
      + '<div class="v130-row"><span class="v130-st">📈 4. सुपरट्रेंड फ्लिप व टाइमफ्रेम</span><span style="font-size:9.5px;color:#FFE047;">ST(' + Number(c.st_period || 1) + ', ' + Number(c.st_mult || 1) + ') · ' + esc(c.tf) + '</span></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:4px;">'
      + tfs.map(function(t) {
          return '<button type="button" class="v130-chip ' + (c.tf === t ? "on" : "") + '" style="flex:1;min-width:42px;height:27px;" onclick="v130SetField(\'tf\',\'' + t + '\',event)">' + t + '</button>';
        }).join("")
      + '</div>'
      + '<div class="v130-g2">'
      + '  <div><div class="v130-lbl"><span>सुपरट्रेंड लंबाई</span></div><input class="v130-inp" type="number" min="1" max="500" step="1" value="' + Number(c.st_period || 1) + '" oninput="v130NumField(\'st_period\',this.value)" /></div>'
      + '  <div><div class="v130-lbl"><span>सुपरट्रेंड गुणक</span></div><input class="v130-inp" type="number" min="0" max="50" step="0.1" value="' + Number(c.st_mult || 1) + '" oninput="v130NumField(\'st_mult\',this.value)" /></div>'
      + '</div>'
      + '</div>';

    body.innerHTML = html;
  }

  window.v130SetField = function(key, val, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    setCfgVal(key, val);
  };

  window.v130NumField = function(key, rawVal) {
    var n = Number(rawVal);
    if (!isFinite(n)) return;
    window.dsmMasterCfg = getCfg();
    window.dsmMasterCfg[key] = n;
    window.__v74McDirty = true;
  };

  window.v130ApplyEverywhereNow = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    window.dsmMasterCfg = getCfg();
    syncTradeModeFromFlags(window.dsmMasterCfg);
    if (typeof window.v74SaveMasterConfigAll === "function") {
      v130Saving = true;
      renderPanel();
      window.v74SaveMasterConfigAll(ev);
      setTimeout(function() {
        v130Saving = false;
        renderPanel();
      }, 1200);
    } else if (typeof window.showSmartToast === "function") {
      window.showSmartToast("⚠ मास्टर सेव इंजन लोड नहीं हुआ");
    }
  };

  window.closeV130ControlPanel = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v130Open = false;
    var bd = document.getElementById("v130CtrlBackdrop");
    if (bd) bd.classList.remove("open");
    var btn = document.getElementById("v130ControlBtn");
    if (btn) btn.classList.remove("active");
  };

  window.toggleV130ControlPanel = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v130Open) { window.closeV130ControlPanel(); return; }
    if (typeof window.dsmCloseAllModalsExcept === "function") window.dsmCloseAllModalsExcept("v130ctrl");
    var bd = ensureDom();
    v130Open = true;
    bd.classList.add("open");
    var btn = document.getElementById("v130ControlBtn");
    if (btn) btn.classList.add("active");
    renderPanel();
  };

  window.v130RenderControlPanelIfOpen = function() {
    if (v130Open) renderPanel();
  };
})();
