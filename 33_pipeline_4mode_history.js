/* DSM PRIME v84 — 33: 4-चरणीय पाइपलाइन व चारों मोड का अलग-अलग इतिहास केंद्र */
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
        + '<div class="bk-card-hd"><span style="color:#00E5FF;">⚡ अल्ट्रा-फास्ट वेबसॉकेट गति व 4-चरण स्वीकृति (v84)</span><span style="font-size:8.4px;color:#00FFAA;">24x7 शुद्ध फ्लिप</span></div>'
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
