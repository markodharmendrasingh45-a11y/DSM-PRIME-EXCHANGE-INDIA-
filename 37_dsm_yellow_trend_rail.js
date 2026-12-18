/* DSM PRIME EXCHANGE INDIA v94 — PLUGIN MODULE 37: 37_dsm_yellow_trend_rail.js */
/* 100% Isolated Replay-Only Testing Module: DSM Yellow Trend-Rail (Smooth Monotonic Swing Trailing Floor)
   - Active STRICTLY in Replay Mode (Zero impact on Live Real Delta, Auto-Bot, Manual, or Mumbai VPS!)
   - 0% Repaint · Strict One-Way Ratchet · Smooth EMA Curve · Closed-Candle BUY/SELL Flip Arrows
   - Native LightweightCharts 60fps Series + Replay Bot & 1Y Backtest Engine Hook + Live ST vs Yellow-Rail Arena */
(function() {
  "use strict";

  var V94_KEY = "dsm_v94_yellow_rail_cfg_v1";

  var v94State = {
    enabled: true,         /* Show Yellow Trend-Rail on Replay chart */
    useInReplayBot: false, /* v102: Default SuperTrend in Replay Bot (1-tap switch for Yellow Rail!) */
    showSignals: true,     /* Show confirmed closed-candle BUY/SELL arrows */
    atrLen: 14,            /* Wilder ATR period (5..50) */
    atrMult: 2.6,          /* Safe trailing floor distance multiplier (0.5..8.0) */
    smoothLen: 3,          /* Smooth monotonic EMA curve factor (1..7) */
    color: "#FFE047",      /* Golden-yellow rail matching user's drawing */
    lineWidth: 3,          /* 1..4 */
    preset: "balanced",    /* 'tight' | 'balanced' | 'macro' | 'custom' */
    lastCmp: null,
    chartRef: null,
    haloSer: null,
    mainSer: null,
    cacheKey: "",
    cacheArr: []
  };

  function v94LoadCfg() {
    try {
      var sv = JSON.parse((window.__dsmLS && window.__dsmLS.getItem(V94_KEY)) || "null");
      if (sv && typeof sv === "object") {
        ["enabled", "useInReplayBot", "showSignals", "atrLen", "atrMult", "smoothLen", "color", "lineWidth", "preset"].forEach(function(k) {
          if (sv[k] !== undefined) v94State[k] = sv[k];
        });
        if (window.__dsmLS && !window.__dsmLS.getItem("dsm_v102_rail_bot_reset")) {
          v94State.useInReplayBot = false;
          window.__dsmLS.setItem("dsm_v102_rail_bot_reset", "1");
          v94SaveCfg();
        }
      }
    } catch (e) {}
  }

  function v94SaveCfg() {
    try {
      if (window.__dsmLS) {
        window.__dsmLS.setItem(V94_KEY, JSON.stringify({
          enabled: !!v94State.enabled,
          useInReplayBot: !!v94State.useInReplayBot,
          showSignals: !!v94State.showSignals,
          atrLen: Number(v94State.atrLen || 14),
          atrMult: Number(v94State.atrMult || 2.6),
          smoothLen: Number(v94State.smoothLen || 3),
          color: String(v94State.color || "#FFE047"),
          lineWidth: Number(v94State.lineWidth || 3),
          preset: String(v94State.preset || "balanced")
        }));
      }
    } catch (e) {}
  }

  window.v94IsReplayModeActive = function() {
    try {
      if (window.__DSM_APP_MODE === "replay") return true;
      if (typeof replayState !== "undefined" && replayState && replayState.active) return true;
    } catch (e) {}
    return false;
  };

  window.v94ShouldUseRailInReplay = function() {
    return window.v94IsReplayModeActive() && !!v94State.enabled && !!v94State.useInReplayBot;
  };

  /* ================= CORE 0%-REPAINT SMOOTH MONOTONIC TRAILING TREND-RAIL MATH ================= */
  window.v94ComputeYellowTrendRail = function(bars, overrideOpts) {
    if (!bars || bars.length < 3) return [];
    var n = bars.length;
    var o = overrideOpts || {};
    var atrLen = Math.max(2, Math.min(80, Math.round(Number(o.atrLen !== undefined ? o.atrLen : v94State.atrLen) || 14)));
    var mult = Math.max(0.3, Math.min(12.0, Number(o.atrMult !== undefined ? o.atrMult : v94State.atrMult) || 2.6));
    var smLen = Math.max(1, Math.min(12, Math.round(Number(o.smoothLen !== undefined ? o.smoothLen : v94State.smoothLen) || 3)));

    var lastB = bars[n - 1];
    var ck = (!overrideOpts)
      ? (n + "|" + lastB.time + "|" + lastB.high + "|" + lastB.low + "|" + lastB.close + "|" + atrLen + "|" + mult + "|" + smLen)
      : "";
    if (ck && v94State.cacheKey === ck && v94State.cacheArr.length === n) {
      return v94State.cacheArr;
    }

    var alpha = 2.0 / (smLen + 1.0);
    var out = new Array(n);
    var atr = 0;
    var fUp = 0, fLo = 0, dir = 1, railVal = 0;

    for (var i = 0; i < n; i++) {
      var b = bars[i];
      var hi = Number(b.high), lo = Number(b.low), cl = Number(b.close), op = Number(b.open);
      var pc = (i > 0) ? Number(bars[i - 1].close) : cl;
      var tr = (i === 0) ? Math.max(0.0001, hi - lo) : Math.max(0.0001, hi - lo, Math.abs(hi - pc), Math.abs(lo - pc));
      if (i === 0) atr = tr;
      else if (i < atrLen) atr = ((atr * i) + tr) / (i + 1);
      else atr = ((atr * (atrLen - 1)) + tr) / atrLen;

      var hl2 = (hi + lo) * 0.5;
      var bu = hl2 + mult * atr;
      var bl = hl2 - mult * atr;
      var prevDir = dir;
      var sig = null;

      if (i === 0) {
        fUp = bu;
        fLo = bl;
        dir = (cl < op) ? -1 : 1;
        railVal = (dir === 1) ? fLo : fUp;
      } else {
        /* 1. Strict One-Way Ratchet Floor/Ceiling */
        fUp = (bu < fUp || pc > fUp) ? bu : fUp;
        fLo = (bl > fLo || pc < fLo) ? bl : fLo;

        /* 2. Unfinished Live-Forming Ghost Guard: never flip on unfinished tick */
        if (b.isLiveForming) {
          /* Hold prior confirmed direction cleanly */
          var tgtG = (dir === 1) ? fLo : fUp;
          var smG = railVal + alpha * (tgtG - railVal);
          railVal = (dir === 1) ? Math.max(railVal, smG) : Math.min(railVal, smG);
        } else if (dir === -1 && cl > fUp) {
          dir = 1;
          railVal = fLo;
          sig = "BUY";
        } else if (dir === 1 && cl < fLo) {
          dir = -1;
          railVal = fUp;
          sig = "SELL";
        } else {
          /* 3. Monotonic Smooth EMA Curve (glides smoothly like hand-drawn floor, NEVER retreats!) */
          var tgt = (dir === 1) ? fLo : fUp;
          var sm = railVal + alpha * (tgt - railVal);
          railVal = (dir === 1) ? Math.max(railVal, sm) : Math.min(railVal, sm);
        }
      }

      out[i] = {
        idx: i,
        time: b.time,
        open: op,
        high: hi,
        low: lo,
        close: cl,
        val: railVal,
        dir: dir,
        signal: (i > 0 && dir !== prevDir) ? sig : null,
        fUp: fUp,
        fLo: fLo,
        atr: atr
      };
    }

    if (ck) {
      v94State.cacheKey = ck;
      v94State.cacheArr = out;
    }
    return out;
  };

  /* ================= NATIVE LIGHTWEIGHTCHARTS 60FPS SERIES (REPLAY ONLY!) ================= */
  function v94EnsureSeriesOnChart() {
    if (typeof lwChart === "undefined" || !lwChart) return false;
    if (v94State.chartRef !== lwChart) {
      v94State.chartRef = lwChart;
      v94State.haloSer = null;
      v94State.mainSer = null;
    }
    if (!v94State.haloSer) {
      try {
        v94State.haloSer = lwChart.addLineSeries({
          color: "rgba(0, 0, 0, 0.85)",
          lineWidth: Math.min(6, (Number(v94State.lineWidth) || 3) + 2),
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
          autoscaleInfoProvider: function() { return null; }
        });
      } catch (e) {}
    }
    if (!v94State.mainSer) {
      try {
        var dec = (typeof getSymObj === "function" && getSymObj()) ? (getSymObj().dec || 2) : 2;
        v94State.mainSer = lwChart.addLineSeries({
          color: v94State.color || "#FFE047",
          lineWidth: Math.max(1, Math.min(4, Number(v94State.lineWidth) || 3)),
          title: "",
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
          priceFormat: { type: "price", precision: dec, minMove: dec === 1 ? 0.1 : 0.01 },
          autoscaleInfoProvider: function() { return null; }
        });
      } catch (e) {}
    }
    return !!v94State.mainSer;
  }

  function v94BuildMarkers(arr) {
    if (!v94State.showSignals || !arr || arr.length < 2) return [];
    var out = [];
    var col = v94State.color || "#FFE047";
    for (var i = 1; i < arr.length; i++) {
      var it = arr[i];
      if (!it || !it.signal) continue;
      var isBuy = (it.signal === "BUY");
      out.push({
        time: it.time,
        position: isBuy ? "belowBar" : "aboveBar",
        color: isBuy ? col : "#FF5E7E",
        shape: isBuy ? "arrowUp" : "arrowDown",
        text: isBuy ? "🟡 BUY" : "🟡 SELL",
        size: 1
      });
    }
    return out;
  }

  function v94SyncReplayBarBtn() {
    var b = document.getElementById("rplRailBtn");
    if (!b) return;
    var on = !!v94State.enabled;
    b.classList.toggle("on", on);
    b.textContent = on ? "🟡 रेल: ON" : "🟡 रेल: OFF";
    b.style.borderColor = on ? (v94State.color || "#FFE047") : "";
    b.style.color = on ? (v94State.color || "#FFE047") : "";
  }

  window.v94SyncYellowRailOnChart = function(barsInput, isTickOnly) {
    v94SyncReplayBarBtn();
    var inRpl = window.v94IsReplayModeActive();
    if (!inRpl || !v94State.enabled) {
      if (v94State.haloSer) { try { v94State.haloSer.applyOptions({ visible: false }); v94State.haloSer.setData([]); } catch (e) {} }
      if (v94State.mainSer) { try { v94State.mainSer.applyOptions({ visible: false }); v94State.mainSer.setData([]); v94State.mainSer.setMarkers([]); } catch (e) {} }
      return;
    }
    var srcBars = barsInput || (typeof candles !== "undefined" ? candles : null);
    if (!srcBars || srcBars.length < 3) return;
    if (!v94EnsureSeriesOnChart()) return;

    var arr = window.v94ComputeYellowTrendRail(srcBars);
    if (!arr || arr.length < 2) return;
    var col = v94State.color || "#FFE047";
    var lw = Math.max(1, Math.min(4, Math.round(Number(v94State.lineWidth) || 3)));

    try {
      if (isTickOnly && v94State.mainSer._v94Count && Math.abs(arr.length - v94State.mainSer._v94Count) <= 1) {
        var last = arr[arr.length - 1];
        if (v94State.haloSer) v94State.haloSer.update({ time: last.time, value: last.val });
        v94State.mainSer.update({ time: last.time, value: last.val, color: col });
        var sigNow = last.signal || "";
        if (v94State.mainSer._v94Count !== arr.length || v94State.mainSer._v94Sig !== sigNow) {
          v94State.mainSer.setMarkers(v94BuildMarkers(arr));
          v94State.mainSer._v94Count = arr.length;
          v94State.mainSer._v94Sig = sigNow;
        }
        return;
      }

      var haloData = new Array(arr.length);
      var mainData = new Array(arr.length);
      for (var i = 0; i < arr.length; i++) {
        haloData[i] = { time: arr[i].time, value: arr[i].val };
        mainData[i] = { time: arr[i].time, value: arr[i].val, color: col };
      }
      if (v94State.haloSer) {
        v94State.haloSer.applyOptions({ visible: true, lineWidth: lw + 2 });
        v94State.haloSer.setData(haloData);
      }
      v94State.mainSer.applyOptions({ visible: true, color: col, lineWidth: lw });
      v94State.mainSer.setData(mainData);
      v94State.mainSer.setMarkers(v94BuildMarkers(arr));
      v94State.mainSer._v94Count = arr.length;
      v94State.mainSer._v94Sig = arr[arr.length - 1].signal || "";
    } catch (e) {}
  };

  /* ================= LIVE SIDE-BY-SIDE COMPARISON: PURE ST(1,1) vs YELLOW TREND-RAIL ================= */
  function v94QuickSim(bars, sigArr, symObj) {
    var cSize = (symObj && symObj.contractSize) ? symObj.contractSize : (String((symObj && symObj.id) || "").indexOf("ETH") !== -1 ? 0.01 : 0.001);
    var usdRate = (typeof USD_INR !== "undefined" && Number(USD_INR)) ? Number(USD_INR) : 85;
    var pos = null, trades = 0, wins = 0, grossInr = 0, feeInr = 0, netInr = 0, peak = 0, maxDd = 0;
    for (var i = 2; i < bars.length; i++) {
      var b = bars[i], cS = sigArr[i], pS = sigArr[i - 1];
      if (!cS || !pS) continue;
      var flp = (pS.dir === -1 && cS.dir === 1) ? "long" : ((pS.dir === 1 && cS.dir === -1) ? "short" : null);
      if (flp) {
        if (pos && pos.side !== flp) {
          var gUsd = ((pos.side === "long") ? (b.close - pos.entry) : (pos.entry - b.close)) * cSize;
          var fUsd = (pos.entry + b.close) * cSize * 0.0005 * 1.18;
          var gI = gUsd * usdRate;
          var fI = fUsd * usdRate;
          var nI = gI - fI;
          trades++;
          if (nI > 0) wins++;
          grossInr += gI;
          feeInr += fI;
          netInr += nI;
          if (netInr > peak) peak = netInr;
          if (peak - netInr > maxDd) maxDd = peak - netInr;
          pos = null;
        }
        if (!pos) pos = { side: flp, entry: b.close };
      }
    }
    return {
      bars: bars.length,
      trades: trades,
      winPct: trades ? (wins / trades) * 100 : 0,
      feeInr: Math.round(feeInr),
      maxDdInr: Math.round(maxDd),
      netInr: Math.round(netInr)
    };
  }

  window.v94RunSideBySideCompare = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var src = (typeof replayState !== "undefined" && replayState && Array.isArray(replayState.fullCandles) && replayState.fullCandles.length > 25)
      ? replayState.fullCandles
      : ((typeof candles !== "undefined" && Array.isArray(candles)) ? candles : []);
    if (!src || src.length < 25) {
      if (typeof showSmartToast === "function") showSmartToast("पहले रीप्ले चार्ट पर कम से कम 25 कैंडल लोड करें");
      return;
    }
    var sObj = (typeof getSymObj === "function") ? getSymObj() : { id: "ETHUSD", contractSize: 0.01 };
    var stArr = (typeof computeSupertrend100_1 === "function") ? computeSupertrend100_1(src, sObj.id, 1, 1.0) : [];
    var railArr = window.v94ComputeYellowTrendRail(src);
    if (!stArr.length || !railArr.length) return;
    v94State.lastCmp = {
      sym: sObj.id || "ETHUSD",
      tf: (typeof currentTf !== "undefined" ? currentTf : "10m"),
      st: v94QuickSim(src, stArr, sObj),
      rail: v94QuickSim(src, railArr, sObj)
    };
    if (typeof renderReplayBotPanel === "function") renderReplayBotPanel();
    if (typeof showSmartToast === "function") showSmartToast("✅ ST(1,1) बनाम पीली ट्रेंड-रेल तुलना तैयार (1 लॉट आधार)");
  };

  /* ================= USER CONTROLS (REPLAY BAR + REPLAY PANEL CARD) ================= */
  window.v94ToggleYellowRailQuick = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v94State.enabled = !v94State.enabled;
    v94State.cacheKey = "";
    v94SaveCfg();
    window.v94SyncYellowRailOnChart(null, false);
    if (typeof renderReplayBotPanel === "function") renderReplayBotPanel();
    if (typeof showSmartToast === "function") {
      showSmartToast(v94State.enabled ? "🟡 पीली ट्रेंड-रेल रीप्ले चार्ट पर चालू (टेस्टिंग मोड)" : "🟡 पीली ट्रेंड-रेल बंद");
    }
  };

  window.v94ToggleRailFlag = function(key, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v94State[key] = !v94State[key];
    v94State.cacheKey = "";
    v94SaveCfg();
    window.v94SyncYellowRailOnChart(null, false);
    if (typeof renderReplayBotPanel === "function") renderReplayBotPanel();
  };

  window.v94ApplyRailPreset = function(p, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v94State.preset = p;
    v94State.enabled = true;
    if (p === "tight") { v94State.atrLen = 10; v94State.atrMult = 2.0; v94State.smoothLen = 2; }
    else if (p === "macro") { v94State.atrLen = 20; v94State.atrMult = 3.5; v94State.smoothLen = 4; }
    else { v94State.atrLen = 14; v94State.atrMult = 2.6; v94State.smoothLen = 3; }
    v94State.cacheKey = "";
    v94SaveCfg();
    window.v94SyncYellowRailOnChart(null, false);
    if (typeof renderReplayBotPanel === "function") renderReplayBotPanel();
  };

  window.v94SetRailNum = function(key, val) {
    var num = Number(val);
    if (!isFinite(num)) return;
    v94State[key] = num;
    v94State.preset = "custom";
    v94State.cacheKey = "";
    v94SaveCfg();
    var el = document.getElementById("v94Lbl_" + key);
    if (el) el.textContent = (key === "atrMult") ? num.toFixed(1) : String(Math.round(num));
    window.v94SyncYellowRailOnChart(null, false);
  };

  window.v94SetRailColor = function(col, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v94State.color = col;
    v94SaveCfg();
    window.v94SyncYellowRailOnChart(null, false);
    if (typeof renderReplayBotPanel === "function") renderReplayBotPanel();
  };

  /* Compact Executive Card rendered inside Replay Bot Panel ONLY! */
  window.v94RenderReplayRailCard = function() {
    var s = v94State;
    var cols = ["#FFE047", "#00E5FF", "#FF9F1C", "#FFFFFF"];
    var dots = cols.map(function(c) {
      var on = (String(s.color).toLowerCase() === c.toLowerCase());
      return '<button type="button" onclick="v94SetRailColor(\'' + c + '\',event)" style="width:18px;height:18px;border-radius:50%;background:' + c + ';border:' + (on ? '2px solid #FFFFFF' : '1px solid #334155') + ';box-shadow:' + (on ? '0 0 8px ' + c : 'none') + ';cursor:pointer;"></button>';
    }).join("");

    var cmpHtml = "";
    if (s.lastCmp) {
      var cSt = s.lastCmp.st, cRl = s.lastCmp.rail;
      cmpHtml = '<div style="margin-top:5px;background:#020612;border:1px solid #1E293B;border-radius:8px;padding:5px 6px;font-size:8.6px;">'
        + '<div style="color:#7CE8FF;font-weight:900;margin-bottom:4px;">📊 ' + s.lastCmp.sym + ' · ' + s.lastCmp.tf + ' (' + cSt.bars + ' कैंडल · 1 लॉट)</div>'
        + '<table style="width:100%;border-collapse:collapse;text-align:center;font-size:8.4px;">'
        + '<thead><tr style="color:#94A3B8;border-bottom:1px solid #1E293B;"><th style="text-align:left;">इंडिकेटर</th><th>ट्रेड</th><th>जीत%</th><th>फीस</th><th>शुद्ध P&amp;L</th></tr></thead>'
        + '<tbody>'
        + '<tr><td style="text-align:left;color:#00FFAA;font-weight:800;">ST (1,1)</td><td>' + cSt.trades + '</td><td>' + cSt.winPct.toFixed(0) + '%</td><td style="color:#FF6B85;">₹' + cSt.feeInr + '</td><td style="font-weight:900;color:' + (cSt.netInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (cSt.netInr >= 0 ? '+' : '') + '₹' + cSt.netInr + '</td></tr>'
        + '<tr><td style="text-align:left;color:#FFE047;font-weight:900;">🟡 पीली रेल</td><td>' + cRl.trades + '</td><td>' + cRl.winPct.toFixed(0) + '%</td><td style="color:#00E5FF;">₹' + cRl.feeInr + '</td><td style="font-weight:900;color:' + (cRl.netInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (cRl.netInr >= 0 ? '+' : '') + '₹' + cRl.netInr + '</td></tr>'
        + '</tbody></table></div>';
    }

    return '<div class="rb-card" style="border:1.4px solid ' + (s.enabled ? '#FFE047' : '#334155') + ';background:rgba(12,15,24,0.96);margin-bottom:6px;padding:7px 8px;">'
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">'
      + '  <strong style="color:#FFE047;font-size:10.4px;">🟡 पीली ट्रेंड-रेल लैब (केवल रीप्ले टेस्टिंग)</strong>'
      + '  <button type="button" class="sp-pill-btn ' + (s.enabled ? 'green-act' : '') + '" style="height:22px;padding:0 8px;font-size:8.6px;" onclick="v94ToggleYellowRailQuick(event)">' + (s.enabled ? 'चालू ON' : 'बंद OFF') + '</button>'
      + '</div>'
      + '<div style="font-size:8.3px;color:#94A3B8;line-height:1.35;margin-bottom:5px;">0% रीपेंट · एक-तरफ़ा स्मूद ट्रेलिंग फ़्लोर (छोटे झटकों से बचाव) · आपका 24x7 लाइव डेल्टा वीपीएस 100% सुरक्षित व अछूता है।</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-bottom:5px;">'
      + '  <button type="button" class="sp-pill-btn ' + (s.useInReplayBot ? 'green-act' : '') + '" style="height:24px;font-size:8.5px;" onclick="v94ToggleRailFlag(\'useInReplayBot\',event)">' + (s.useInReplayBot ? '🤖 रीप्ले बॉट: पीली रेल' : '🤖 रीप्ले बॉट: ST(1,1)') + '</button>'
      + '  <button type="button" class="sp-pill-btn ' + (s.showSignals ? 'green-act' : '') + '" style="height:24px;font-size:8.5px;" onclick="v94ToggleRailFlag(\'showSignals\',event)">' + (s.showSignals ? '🎯 BUY/SELL तीर: ON' : '🎯 BUY/SELL तीर: OFF') + '</button>'
      + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin-bottom:5px;">'
      + '  <button type="button" class="sp-pill-btn ' + (s.preset === 'tight' ? 'active' : '') + '" style="height:22px;font-size:8.2px;" onclick="v94ApplyRailPreset(\'tight\',event)">सख़्त (10,2.0)</button>'
      + '  <button type="button" class="sp-pill-btn ' + (s.preset === 'balanced' ? 'active' : '') + '" style="height:22px;font-size:8.2px;" onclick="v94ApplyRailPreset(\'balanced\',event)">संतुलित (14,2.6)</button>'
      + '  <button type="button" class="sp-pill-btn ' + (s.preset === 'macro' ? 'active' : '') + '" style="height:22px;font-size:8.2px;" onclick="v94ApplyRailPreset(\'macro\',event)">बड़ा ट्रेंड (20,3.5)</button>'
      + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-bottom:5px;">'
      + '  <div style="background:#030712;border:1px solid #1E293B;border-radius:6px;padding:3px 5px;"><div style="display:flex;justify-content:space-between;font-size:8px;color:#CBD5E1;"><span>एटीआर</span><strong id="v94Lbl_atrLen" style="color:#FFE047;">' + s.atrLen + '</strong></div><input type="range" min="5" max="40" step="1" value="' + s.atrLen + '" oninput="v94SetRailNum(\'atrLen\',this.value)" style="width:100%;accent-color:#FFE047;height:14px;"/></div>'
      + '  <div style="background:#030712;border:1px solid #1E293B;border-radius:6px;padding:3px 5px;"><div style="display:flex;justify-content:space-between;font-size:8px;color:#CBD5E1;"><span>दूरी</span><strong id="v94Lbl_atrMult" style="color:#00FFAA;">' + Number(s.atrMult).toFixed(1) + '</strong></div><input type="range" min="0.8" max="6.0" step="0.1" value="' + s.atrMult + '" oninput="v94SetRailNum(\'atrMult\',this.value)" style="width:100%;accent-color:#00FFAA;height:14px;"/></div>'
      + '  <div style="background:#030712;border:1px solid #1E293B;border-radius:6px;padding:3px 5px;"><div style="display:flex;justify-content:space-between;font-size:8px;color:#CBD5E1;"><span>स्मूद</span><strong id="v94Lbl_smoothLen" style="color:#00E5FF;">' + s.smoothLen + '</strong></div><input type="range" min="1" max="7" step="1" value="' + s.smoothLen + '" oninput="v94SetRailNum(\'smoothLen\',this.value)" style="width:100%;accent-color:#00E5FF;height:14px;"/></div>'
      + '</div>'
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">'
      + '  <div style="display:flex;align-items:center;gap:5px;"><span style="font-size:8.2px;color:#94A3B8;">रंग:</span>' + dots + '</div>'
      + '  <button type="button" class="sp-pill-btn active" style="height:24px;padding:0 9px;font-size:8.5px;border-color:#FFE047;color:#FFE047;" onclick="v94RunSideBySideCompare(event)">⚡ ST(1,1) बनाम 🟡 रेल तुलना</button>'
      + '</div>'
      + cmpHtml
      + '</div>';
  };

  v94LoadCfg();
  setTimeout(function() {
    v94SyncReplayBarBtn();
    window.v94SyncYellowRailOnChart(null, false);
  }, 650);
})();
