/* DSM PRIME v84 — 32: लाइव रीप्ले 5-स्तरीय बुद्धिमान कवच व बिना-टर्मियस वीपीएस अपडेटर UI */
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
      var curV = u.current_version || 84;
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


