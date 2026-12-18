/* DSM PRIME v84 — 12: ओरिजिनल रेंको, कैंडल सेटिंग, लाइव डेल्टा वेबसॉकेट चार्ट व 1-साल लोडर */
    /* ================= v39 MULTI-PANE INDEPENDENT ORIGINAL DELTA RENKO (DEFAULT ATR 14) + DOUBLE-TAP SETTINGS ENGINE ================= */
    var DSM_RENKO_MAX_BARS = 2200;
    var renkoOrigTimeMap = {}; /* Main pane monotonic brick ts -> true candle origTime */
    var BAR_STYLE_COLORS = ['#089981', '#00FFAA', '#26A69A', '#00E5FF', '#F23645', '#FF2E54', '#FF7A18', '#FFE047'];

    function dsmDefaultCandleCfg() {
      return {
        upColor: '#00FFAA',
        downColor: '#FF2E54',
        borderUpColor: '#00FFAA',
        borderDownColor: '#FF3B5C',
        wickUpColor: '#00FFAA',
        wickDownColor: '#FF4769',
        syncBorder: true,
        syncWick: true
      };
    }

    /* v45 Engulfing Full-Body Renko (Default) + Manual Original Renko & Point/TF Close Controls + SuperTrend (10, 2) */
    function dsmDefaultRenkoCfg() {
      return {
        renkoStyle: 'engulfing', /* 'engulfing' = पिछली क्लोज़िंग से फुल बॉडी एंगल्फिंग (डिफ़ॉल्ट) | 'original' = सामान्य रेंको */
        closeMode: 'box_close',  /* 'box_close' = तय एटीआर/पॉइंट क्लोज़ (डिफ़ॉल्ट) | 'tf_close' = 1h/TF अधूरा सटीक क्लोज़ */
        renkoMethod: 'atr',     /* Authentic Delta Exchange India Default = ATR (14) */
        atrLength: 14,          /* Default = 14 (User editable!) */
        boxSize: 10,            /* Traditional fallback (User editable!) */
        effectiveBox: 10,
        showWicks: false,       /* Confirmed Brick Wicks (User editable!) */
        upColor: '#089981',     /* Confirmed Up Color (User editable!) */
        downColor: '#F23645',   /* Confirmed Down Color (User editable!) */
        borderUpColor: '#089981',
        borderDownColor: '#F23645',
        wickUpColor: '#089981',
        wickDownColor: '#F23645',
        ghostSameColor: true,   /* Default = Ghost Candle uses EXACT SAME color as Confirmed Candle (100% manual control!) */
        ghostOpacity: 1.0,      /* Default = 1.0 (100% Solid Same Color; User can set 100%, 75%, 50%, 35%) */
        ghostUpColor: '#089981',
        ghostDownColor: '#F23645',
        ghostShowWicks: true,   /* Live Ghost Candle shows up/down movement wick (User editable!) */
        stPeriod: 10,           /* Original SuperTrend Default Reset -> Set to (10, 2) */
        stMult: 2.0
      };
    }

    function dsmDefaultRenkoMeta() {
      return {
        box: 10,
        dec: 1,
        lastClose: 0,
        dir: 0,
        lastTs: 0,
        confirmedLastClose: 0,
        confirmedDir: 0,
        confirmedLastTs: 0,
        confirmedPendHi: -Infinity,
        confirmedPendLo: Infinity,
        ghostCount: 0,
        ghostSig: '',
        formingHigh: -Infinity,
        formingLow: Infinity,
        pendingHigh: -Infinity,
        pendingLow: Infinity,
        livePx: 0,
        liveTime: 0,
        lastClosedCandleTime: 0
      };
    }

    var chartTypeState = Object.assign({ mode: 'renko' }, dsmDefaultRenkoCfg());
    var mainCandleCfg = dsmDefaultCandleCfg();
    var renkoLiveMeta = dsmDefaultRenkoMeta();
    var barSettingsCtx = { open: false, paneIdx: 0, tabMode: 'renko' };

    try {
      var savedCt45 = JSON.parse(window.__dsmLS.getItem('dsm_chart_type_v45') || 'null');
      if (savedCt45 && typeof savedCt45 === 'object') {
        if (savedCt45.mode === 'candle' || savedCt45.mode === 'renko') chartTypeState.mode = savedCt45.mode;
        if (savedCt45.renkoStyle === 'engulfing' || savedCt45.renkoStyle === 'original') chartTypeState.renkoStyle = savedCt45.renkoStyle;
        if (savedCt45.closeMode === 'tf_close' || savedCt45.closeMode === 'box_close') chartTypeState.closeMode = savedCt45.closeMode;
        if (savedCt45.renkoMethod === 'traditional' || savedCt45.renkoMethod === 'atr') chartTypeState.renkoMethod = savedCt45.renkoMethod;
        if (isFinite(Number(savedCt45.boxSize)) && Number(savedCt45.boxSize) > 0) chartTypeState.boxSize = Number(savedCt45.boxSize);
        if (isFinite(Number(savedCt45.atrLength)) && Number(savedCt45.atrLength) >= 1) chartTypeState.atrLength = Math.max(1, Math.min(200, Math.round(Number(savedCt45.atrLength))));
        if (typeof savedCt45.showWicks === 'boolean') chartTypeState.showWicks = savedCt45.showWicks;
        if (savedCt45.upColor) chartTypeState.upColor = savedCt45.upColor;
        if (savedCt45.downColor) chartTypeState.downColor = savedCt45.downColor;
        if (savedCt45.borderUpColor) chartTypeState.borderUpColor = savedCt45.borderUpColor;
        if (savedCt45.borderDownColor) chartTypeState.borderDownColor = savedCt45.borderDownColor;
        if (savedCt45.wickUpColor) chartTypeState.wickUpColor = savedCt45.wickUpColor;
        if (savedCt45.wickDownColor) chartTypeState.wickDownColor = savedCt45.wickDownColor;
        if (typeof savedCt45.ghostSameColor === 'boolean') chartTypeState.ghostSameColor = savedCt45.ghostSameColor;
        if (isFinite(Number(savedCt45.ghostOpacity))) chartTypeState.ghostOpacity = Math.max(0.2, Math.min(1.0, Number(savedCt45.ghostOpacity)));
        if (savedCt45.ghostUpColor) chartTypeState.ghostUpColor = savedCt45.ghostUpColor;
        if (savedCt45.ghostDownColor) chartTypeState.ghostDownColor = savedCt45.ghostDownColor;
        if (typeof savedCt45.ghostShowWicks === 'boolean') chartTypeState.ghostShowWicks = savedCt45.ghostShowWicks;
        if (isFinite(Number(savedCt45.stPeriod)) && Number(savedCt45.stPeriod) >= 2) chartTypeState.stPeriod = Math.max(2, Math.min(200, Math.round(Number(savedCt45.stPeriod))));
        if (isFinite(Number(savedCt45.stMult)) && Number(savedCt45.stMult) >= 0.5) chartTypeState.stMult = Math.max(0.5, Math.min(10, Number(savedCt45.stMult)));
      }
      var savedCnd39 = JSON.parse(window.__dsmLS.getItem('dsm_candle_style_v39') || 'null');
      if (savedCnd39 && typeof savedCnd39 === 'object') {
        Object.assign(mainCandleCfg, savedCnd39);
      }
    } catch (e) {}

    function saveChartTypeState() {
      try {
        window.__dsmLS.setItem('dsm_chart_type_v45', JSON.stringify({
          mode: chartTypeState.mode,
          renkoStyle: chartTypeState.renkoStyle || 'engulfing',
          closeMode: chartTypeState.closeMode || 'box_close',
          renkoMethod: chartTypeState.renkoMethod,
          boxSize: chartTypeState.boxSize,
          atrLength: chartTypeState.atrLength,
          showWicks: !!chartTypeState.showWicks,
          upColor: chartTypeState.upColor,
          downColor: chartTypeState.downColor,
          borderUpColor: chartTypeState.borderUpColor,
          borderDownColor: chartTypeState.borderDownColor,
          wickUpColor: chartTypeState.wickUpColor,
          wickDownColor: chartTypeState.wickDownColor,
          ghostSameColor: chartTypeState.ghostSameColor !== false,
          ghostOpacity: isFinite(Number(chartTypeState.ghostOpacity)) ? Number(chartTypeState.ghostOpacity) : 1.0,
          ghostUpColor: chartTypeState.ghostUpColor || chartTypeState.upColor,
          ghostDownColor: chartTypeState.ghostDownColor || chartTypeState.downColor,
          ghostShowWicks: chartTypeState.ghostShowWicks !== false,
          stPeriod: chartTypeState.stPeriod || 10,
          stMult: chartTypeState.stMult || 2.0
        }));
        window.__dsmLS.setItem('dsm_candle_style_v39', JSON.stringify(mainCandleCfg));
      } catch (e) {}
    }

    function isMainRenkoMode() {
      return chartTypeState.mode === 'renko';
    }

    /* Uniform Pane Descriptor for Pane 0 (Main) OR Extra Pane 1..N */
    function dsmGetPaneDesc(paneIdx) {
      var idx = (typeof paneIdx === 'number' && paneIdx >= 0) ? paneIdx : ((typeof multiLayout !== 'undefined' && multiLayout !== '1' && typeof focusedPaneIdx === 'number') ? focusedPaneIdx : 0);
      if (idx > 0 && typeof extraPanes !== 'undefined' && extraPanes[idx - 1]) {
        var ep = extraPanes[idx - 1];
        if (!ep.renkoCfg) ep.renkoCfg = dsmDefaultRenkoCfg();
        if (!ep.candleCfg) ep.candleCfg = dsmDefaultCandleCfg();
        if (!ep.renkoMeta) ep.renkoMeta = dsmDefaultRenkoMeta();
        if (!ep.renkoOrigTimeMap) ep.renkoOrigTimeMap = {};
        if (!ep.rawCandles) ep.rawCandles = ep.candles ? ep.candles.slice() : [];
        if (!ep.chartType) ep.chartType = 'candle';
        return {
          idx: idx,
          isMain: false,
          pane: ep,
          uid: ep.uid,
          label: 'पैन ' + (idx + 1),
          getSymId: function() { return ep.sym; },
          getTfId: function() { return ep.tf; },
          getMode: function() { return ep.chartType === 'renko' ? 'renko' : 'candle'; },
          setMode: function(m) { ep.chartType = (m === 'renko') ? 'renko' : 'candle'; },
          getRenkoCfg: function() { return ep.renkoCfg; },
          getCandleCfg: function() { return ep.candleCfg; },
          getRenkoMeta: function() { return ep.renkoMeta; },
          getOrigMap: function() { return ep.renkoOrigTimeMap; },
          getRawCandles: function() { return ep.rawCandles; },
          renderFromRaw: function(resetRange) { dsmRenderExtraPaneFromRaw(ep, resetRange); }
        };
      }
      return {
        idx: 0,
        isMain: true,
        pane: null,
        uid: null,
        label: 'पैन 1',
        getSymId: function() { return currentSym; },
        getTfId: function() { return currentTf; },
        getMode: function() { return chartTypeState.mode === 'renko' ? 'renko' : 'candle'; },
        setMode: function(m) { chartTypeState.mode = (m === 'renko') ? 'renko' : 'candle'; saveChartTypeState(); },
        getRenkoCfg: function() { return chartTypeState; },
        getCandleCfg: function() { return mainCandleCfg; },
        getRenkoMeta: function() { return renkoLiveMeta; },
        getOrigMap: function() { return renkoOrigTimeMap; },
        getRawCandles: function() { return rawCandles; },
        renderFromRaw: function(resetRange) { saveChartTypeState(); dsmRenderChartTypeFromRaw(resetRange); }
      };
    }

    function dsmGetFocusedPaneDesc() {
      var idx = (typeof multiLayout !== 'undefined' && multiLayout !== '1' && typeof focusedPaneIdx === 'number' && focusedPaneIdx > 0 && typeof extraPanes !== 'undefined' && extraPanes[focusedPaneIdx - 1])
        ? focusedPaneIdx
        : 0;
      return dsmGetPaneDesc(idx);
    }

    function dsmApplyCandleStyleToSeries(ser, cfg) {
      if (!ser || !cfg) return;
      try {
        ser.applyOptions({
          upColor: cfg.upColor || '#00FFAA',
          downColor: cfg.downColor || '#FF2E54',
          borderUpColor: cfg.syncBorder ? (cfg.upColor || '#00FFAA') : (cfg.borderUpColor || cfg.upColor || '#00FFAA'),
          borderDownColor: cfg.syncBorder ? (cfg.downColor || '#FF2E54') : (cfg.borderDownColor || cfg.downColor || '#FF3B5C'),
          wickUpColor: cfg.syncWick ? (cfg.upColor || '#00FFAA') : (cfg.wickUpColor || cfg.upColor || '#00FFAA'),
          wickDownColor: cfg.syncWick ? (cfg.downColor || '#FF2E54') : (cfg.wickDownColor || cfg.downColor || '#FF4769')
        });
      } catch (e) {}
    }

    /* Resolve true candle timestamp for monotonic Renko bars (Main OR Extra Pane) */
    function dsmResolveOrigTime(ts, customMap, isRnkOverride) {
      var n = Number(ts);
      if (!isFinite(n)) return ts;
      var useRnk = (isRnkOverride !== undefined) ? !!isRnkOverride : isMainRenkoMode();
      var mp = customMap || renkoOrigTimeMap;
      if (useRnk && mp && Object.prototype.hasOwnProperty.call(mp, n)) {
        return mp[n];
      }
      return n;
    }

    /* Exact Indian Standard Time (IST = UTC+5:30) Bottom Time Axis Formatter matching Delta Exchange India */
    function dsmFmtIstAxisTick(time, tickMarkType, tfIdOverride, customMap, isRnkOverride) {
      var ts = (typeof time === 'number') ? dsmResolveOrigTime(time, customMap, isRnkOverride) : Number(time);
      if (!isFinite(ts)) return '';
      var d = new Date(ts * 1000 + 19800000); /* +5h 30m IST */
      var mos = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      var dd = d.getUTCDate();
      var hh = String(d.getUTCHours()).padStart(2, '0');
      var mm = String(d.getUTCMinutes()).padStart(2, '0');
      var tfObj = tfIdOverride ? (TF_MAP[tfIdOverride] || getTfObj()) : getTfObj();

      if (!tfObj || !tfObj.intraday) {
        if (tickMarkType === 0) return String(d.getUTCFullYear());
        if (tickMarkType === 1) return mos[d.getUTCMonth()];
        return String(dd).padStart(2, '0') + ' ' + mos[d.getUTCMonth()];
      }
      if (tickMarkType === 0) return String(d.getUTCFullYear());
      if (tickMarkType === 1) return mos[d.getUTCMonth()];
      if (tfObj && tfObj.sec < 60) {
        var ss = String(d.getUTCSeconds()).padStart(2, '0');
        return hh + ':' + mm + ':' + ss;
      }
      if (tickMarkType === 2 || (hh === '00' && mm === '00')) return String(dd);
      return hh + ':' + mm;
    }

    /* Exact Wilder's RMA ATR(len) for Original Delta/TradingView ATR Renko */
    function dsmCalcWilderAtr(ohlcBars, len) {
      if (!ohlcBars || ohlcBars.length < 2) return 10;
      var p = Math.max(1, Math.min(200, Math.round(Number(len) || 14)));
      var n = ohlcBars.length;
      var trs = new Array(n);
      for (var i = 0; i < n; i++) {
        var b = ohlcBars[i];
        trs[i] = (i === 0)
          ? Math.max(0, b.high - b.low)
          : Math.max(b.high - b.low, Math.abs(b.high - ohlcBars[i - 1].close), Math.abs(b.low - ohlcBars[i - 1].close));
      }
      var initN = Math.min(p, n);
      var sum = 0;
      for (var j = 0; j < initN; j++) sum += trs[j];
      var atr = sum / Math.max(1, initN);
      for (var k = initN; k < n; k++) {
        atr = ((atr * (p - 1)) + trs[k]) / p;
      }
      return (isFinite(atr) && atr > 0) ? atr : 10;
    }

    function dsmResolveRenkoBoxSize(ohlcBars, symObj, rCfg) {
      var cfg = rCfg || chartTypeState;
      var dec = (symObj && typeof symObj.dec === 'number') ? symObj.dec : 1;
      var minTick = Math.pow(10, -dec);
      var box;
      if (cfg.renkoMethod === 'atr') {
        box = dsmCalcWilderAtr(ohlcBars, cfg.atrLength);
      } else {
        box = Number(cfg.boxSize);
        if (!isFinite(box) || box <= 0) box = 10;
      }
      box = Math.max(minTick, Number(box.toFixed(dec)));
      cfg.effectiveBox = box;
      return box;
    }

    function dsmHexToRgba(hex, alpha) {
      var h = String(hex || '').replace('#', '').trim();
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      if (h.length !== 6) return hex || 'rgba(8, 153, 129, 0.34)';
      var r = parseInt(h.slice(0, 2), 16);
      var g = parseInt(h.slice(2, 4), 16);
      var b = parseInt(h.slice(4, 6), 16);
      if (!isFinite(r) || !isFinite(g) || !isFinite(b)) return hex;
      return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
    }

    /* v44 Advance Intelligent Renko + Full Manual Ghost Candle Color/Opacity/Wick Rendering:
       - Confirmed bricks -> 100% solid user-selected colors
       - Ghost / Live Forming bricks -> defaults to EXACT SAME solid color (ghostSameColor: true, ghostOpacity: 1.0)
         and obeys every manual setting the user picks in Renko Settings! */
    function dsmMapBarForLw(b, rCfg) {
      if (!b) return null;
      var isBull = Number(b.close) >= Number(b.open);
      if (b.isRenko) {
        var cfg = rCfg || chartTypeState;
        var upC = cfg.upColor || '#089981';
        var dnC = cfg.downColor || '#F23645';
        var isG = !!(b.isGhost || b.isLiveForming);
        var baseC = isG
          ? ((cfg.ghostSameColor !== false) ? (isBull ? upC : dnC) : (isBull ? (cfg.ghostUpColor || upC) : (cfg.ghostDownColor || dnC)))
          : (isBull ? upC : dnC);
        var gOp = isFinite(Number(cfg.ghostOpacity)) ? Math.max(0.2, Math.min(1.0, Number(cfg.ghostOpacity))) : 1.0;
        var fillC = (isG && gOp < 0.99) ? dsmHexToRgba(baseC, gOp) : baseC;
        var borderC = isG
          ? baseC
          : (isBull ? (cfg.borderUpColor || upC) : (cfg.borderDownColor || dnC));
        var wickC = isG
          ? baseC
          : (isBull ? (cfg.wickUpColor || upC) : (cfg.wickDownColor || dnC));
        var oV = b.open, cV = b.close, hV = b.high, lV = b.low;
        if (b.isLiveForming && cfg.ghostShowWicks === false) {
          hV = Math.max(oV, cV);
          lV = Math.min(oV, cV);
        }
        return {
          time: b.time,
          open: oV,
          high: hV,
          low: lV,
          close: cV,
          color: fillC,
          borderColor: borderC,
          wickColor: wickC
        };
      }
      return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close };
    }

    function dsmIsLastRawCandleOpen(ohlcBars, tfObjOverride) {
      if (!ohlcBars || ohlcBars.length < 2) return false;
      if (!tfObjOverride && replayState && replayState.active) {
        return !!(replayState.curTarget && replayState.remainSec > 0);
      }
      var tfObj = tfObjOverride || getTfObj();
      var nowSec = Math.floor(Date.now() / 1000);
      var curBarStart = getBarStart(nowSec, tfObj);
      var lastT = Math.floor(Number(ohlcBars[ohlcBars.length - 1].time) || 0);
      return lastT >= curBarStart;
    }

    /* Shared Pure Original + Live Ghost Renko Brick Generator (Both 100% Solid Identical Color · Treated as Closed by SuperTrend!) */
    /* v45 Engulfing Full-Body Renko + Original Renko Brick Generator:
       - Continuation in same direction: opens at previous close -> closes 1 full box ahead (e.g. 30 pts)
       - Reversal when engulfingFlag = true (Default): opens RIGHT AT previous close (ZERO GAP!) and closes
         1 full box beyond previous candle's opposite end (2 * box full body, e.g. 60 pts) — cleanly engulfing
         the previous candle like a Bullish Engulfing or Bearish Engulfing candle!
       - Reversal when engulfingFlag = false (Manual Original mode): standard 1-box reversal brick. */
    function dsmEmitRenkoStepsFromState(startClose, startDir, startTs, targetPx, origT, box, dec, showWicks, pendHi, pendLo, volAmt, isGhostFlag, engulfingFlag) {
      var out = [];
      var curClose = startClose;
      var curDir = startDir;
      var curTs = startTs;
      var guard = 0;
      var firstInBar = true;
      var useEngulf = (engulfingFlag !== false);
      var vBar = Math.max(1, Math.round(Number(volAmt) || 100));

      function pushB(o, c, prevBrickClose, useWick, isEngRev) {
        var t = Math.max(origT, curTs + 1);
        curTs = t;
        var oF = Number(o.toFixed(dec));
        var cF = Number(c.toFixed(dec));
        var hi = Math.max(oF, cF);
        var lo = Math.min(oF, cF);
        if (showWicks && useWick) {
          if (isFinite(pendHi)) hi = Math.max(hi, Number(pendHi.toFixed(dec)));
          if (isFinite(pendLo)) lo = Math.min(lo, Number(pendLo.toFixed(dec)));
        }
        out.push({
          time: t,
          origTime: origT,
          open: oF,
          high: hi,
          low: lo,
          close: cF,
          prevClose: Number(prevBrickClose.toFixed(dec)),
          volume: vBar,
          isRenko: true,
          isGhost: !!isGhostFlag,
          isEngulfingReversal: !!isEngRev,
          brickBox: box,
          brickDir: (cF >= oF) ? 1 : -1
        });
      }

      if (curDir === 0) {
        while (targetPx >= curClose + box && guard++ < 400) {
          pushB(curClose, curClose + box, curClose, firstInBar, false);
          curClose += box; curDir = 1; firstInBar = false;
        }
        while (curDir === 0 && targetPx <= curClose - box && guard++ < 400) {
          pushB(curClose, curClose - box, curClose, firstInBar, false);
          curClose -= box; curDir = -1; firstInBar = false;
        }
      } else if (curDir === 1) {
        while (targetPx >= curClose + box && guard++ < 400) {
          pushB(curClose, curClose + box, curClose, firstInBar, false);
          curClose += box; firstInBar = false;
        }
        if (targetPx <= curClose - 2 * box) {
          var revOpenDn = useEngulf ? curClose : (curClose - box);
          pushB(revOpenDn, curClose - 2 * box, curClose, firstInBar, useEngulf);
          curClose -= 2 * box; curDir = -1; firstInBar = false;
          while (targetPx <= curClose - box && guard++ < 400) {
            pushB(curClose, curClose - box, curClose, false, false);
            curClose -= box;
          }
        }
      } else if (curDir === -1) {
        while (targetPx <= curClose - box && guard++ < 400) {
          pushB(curClose, curClose - box, curClose, firstInBar, false);
          curClose -= box; firstInBar = false;
        }
        if (targetPx >= curClose + 2 * box) {
          var revOpenUp = useEngulf ? curClose : (curClose + box);
          pushB(revOpenUp, curClose + 2 * box, curClose, firstInBar, useEngulf);
          curClose += 2 * box; curDir = 1; firstInBar = false;
          while (targetPx >= curClose + box && guard++ < 400) {
            pushB(curClose, curClose + box, curClose, false, false);
            curClose += box;
          }
        }
      }

      return { bricks: out, lastClose: curClose, dir: curDir, lastTs: curTs };
    }

    /* v43: Build 1 Live Opening/Moving Ghost Renko Candle that opens at the last brick's close
       and moves up/down in real time on every single tick just like a regular candle! */
    function dsmMakeLiveFormingRenkoBrick(anchorClose, anchorTs, livePx, origT, box, dec, formHi, formLo, volAmt) {
      var oF = Number(Number(anchorClose).toFixed(dec));
      var cF = Number(Number(livePx).toFixed(dec));
      var hi = Math.max(oF, cF);
      var lo = Math.min(oF, cF);
      if (isFinite(formHi)) hi = Math.max(hi, Number(Number(formHi).toFixed(dec)));
      if (isFinite(formLo)) lo = Math.min(lo, Number(Number(formLo).toFixed(dec)));
      var t = Math.max(Math.floor(Number(origT) || 0), Math.floor(Number(anchorTs) || 0) + 1);
      return {
        time: t,
        origTime: Math.floor(Number(origT) || t),
        open: oF,
        high: hi,
        low: lo,
        close: cF,
        prevClose: oF,
        volume: Math.max(1, Math.round(Number(volAmt) || 10)),
        isRenko: true,
        isGhost: true,
        isLiveForming: true,
        brickBox: box,
        brickDir: (cF >= oF) ? 1 : -1
      };
    }

    function dsmStripTailGhosts(dispArr, rMap) {
      var removed = 0;
      while (dispArr && dispArr.length && dispArr[dispArr.length - 1].isGhost) {
        var popped = dispArr.pop();
        if (rMap && popped && Object.prototype.hasOwnProperty.call(rMap, popped.time)) {
          delete rMap[popped.time];
        }
        removed++;
      }
      return removed;
    }

    function dsmBuildOriginalRenkoFor(ohlcBars, symObj, rCfg, outOrigMap, outMeta, tfObjOverride) {
      if (!ohlcBars || !ohlcBars.length) return [];
      var cfg = rCfg || chartTypeState;
      var dec = (symObj && typeof symObj.dec === 'number') ? symObj.dec : 1;
      var lastRawOpen = dsmIsLastRawCandleOpen(ohlcBars, tfObjOverride);
      var closedCount = lastRawOpen ? (ohlcBars.length - 1) : ohlcBars.length;
      if (closedCount < 1) closedCount = ohlcBars.length;

      var closedSlice = ohlcBars.slice(0, closedCount);
      /* v107 Direct Mumbai VPS Renko Parity (SAFE INSIDE dsmBuildOriginalRenkoFor):
         In Real Delta mode render the EXACT live SQLite bricks that Mumbai VPS trades on! */
      try {
        var _isRpl109 = (typeof replayState !== 'undefined' && replayState && replayState.active);
        var _vpsR = (!_isRpl109 && !tfObjOverride && window.__v105VpsRenkoSnap && Array.isArray(window.__v105VpsRenkoSnap.bricks) && window.__v105VpsRenkoSnap.bricks.length >= 4) ? window.__v105VpsRenkoSnap : null;
        var _wantBox109 = Number(cfg.boxSize || 10);
        var _vpsBoxOk109 = _vpsR ? (Math.abs(Number(_vpsR.box || 10) - _wantBox109) < 0.05) : false;
        var _curTf110 = (typeof currentTf !== 'undefined' && currentTf) ? String(currentTf) : '1h';
        if (_vpsR && _vpsBoxOk109 && symObj && String(_vpsR.cfg_key || '').indexOf(String(symObj.id || '') + '|' + _curTf110 + '|') === 0 && (cfg.closeMode || 'box_close') !== 'tf_close') {
          var _vBox = Number(_vpsR.box || cfg.boxSize || 10);
          if (!isFinite(_vBox) || _vBox <= 0) _vBox = 10;
          var _vOut = [];
          var _prevVT = 0;
          for (var _vi = 0; _vi < _vpsR.bricks.length; _vi++) {
            var _vb = _vpsR.bricks[_vi];
            if (!_vb || !isFinite(Number(_vb.open)) || !isFinite(Number(_vb.close))) continue;
            var _vt = Math.floor(Number(_vb.time) || 0);
            if (_vt <= _prevVT) _vt = _prevVT + 1;
            _prevVT = _vt;
            var _oV = Number(Number(_vb.open).toFixed(dec));
            var _cV = Number(Number(_vb.close).toFixed(dec));
            var _hV = Math.max(_oV, _cV, isFinite(Number(_vb.high)) ? Number(Number(_vb.high).toFixed(dec)) : _oV);
            var _lV = Math.min(_oV, _cV, isFinite(Number(_vb.low)) ? Number(Number(_vb.low).toFixed(dec)) : _oV);
            _vOut.push({
              time: _vt,
              origTime: Math.floor(Number(_vb.orig_time || _vt)),
              open: _oV, high: _hV, low: _lV, close: _cV,
              prevClose: _oV, volume: 100,
              isRenko: true, isGhost: false, isLiveForming: false,
              isEngulfingReversal: !!_vb.is_engulfing_reversal,
              brickBox: _vBox,
              brickDir: Number(_vb.brick_dir || (_cV >= _oV ? 1 : -1))
            });
          }
          if (_vOut.length >= 3) {
            if (outOrigMap) {
              for (var _mk in outOrigMap) { if (Object.prototype.hasOwnProperty.call(outOrigMap, _mk)) delete outOrigMap[_mk]; }
              for (var _mi = 0; _mi < _vOut.length; _mi++) { outOrigMap[_vOut[_mi].time] = _vOut[_mi].origTime; }
            }
            var _vLastB = _vOut[_vOut.length - 1];
            var _vLc = isFinite(Number(_vpsR.last_close)) && Number(_vpsR.last_close) > 0 ? Number(Number(_vpsR.last_close).toFixed(dec)) : _vLastB.close;
            var _vDir = Number(_vpsR.dir || _vLastB.brickDir || 1);
            var _vTs = _vLastB.time;
            var _vRawL = ohlcBars[ohlcBars.length - 1];
            var _vRawClosed = closedSlice[closedSlice.length - 1];
            var _vLivePx = (_vRawL && isFinite(Number(_vRawL.close)) && Number(_vRawL.close) > 0) ? Number(Number(_vRawL.close).toFixed(dec)) : _vLc;
            var _vLiveT = Math.floor(Number((_vRawL && _vRawL.time) || _vTs));
            var _vForm = dsmMakeLiveFormingRenkoBrick(_vLc, _vTs, _vLivePx, _vLiveT, _vBox, dec, Math.max(_vLc, _vLivePx), Math.min(_vLc, _vLivePx), 100);
            if (outOrigMap) outOrigMap[_vForm.time] = _vForm.origTime;
            _vOut.push(_vForm);
            if (_vOut.length > DSM_RENKO_MAX_BARS) {
              _vOut = _vOut.slice(_vOut.length - DSM_RENKO_MAX_BARS);
            }
            if (outMeta) {
              outMeta.box = _vBox;
              outMeta.dec = dec;
              outMeta.confirmedLastClose = _vLc;
              outMeta.confirmedDir = _vDir;
              outMeta.confirmedLastTs = _vTs;
              outMeta.confirmedPendHi = Math.max(_vLc, _vLivePx);
              outMeta.confirmedPendLo = Math.min(_vLc, _vLivePx);
              outMeta.ghostCount = 0;
              outMeta.ghostSig = '0|0';
              outMeta.formingHigh = Math.max(_vLc, _vLivePx);
              outMeta.formingLow = Math.min(_vLc, _vLivePx);
              outMeta.lastClose = _vLc;
              outMeta.dir = _vDir;
              outMeta.lastTs = _vTs;
              outMeta.pendingHigh = Math.max(_vLc, _vLivePx);
              outMeta.pendingLow = Math.min(_vLc, _vLivePx);
              outMeta.livePx = _vLivePx;
              outMeta.liveTime = _vLiveT;
              outMeta.lastClosedCandleTime = _vRawClosed ? Math.floor(Number(_vRawClosed.time) || 0) : _vTs;
            }
            return _vOut;
          }
        }
      } catch (_eVpsParity) {}
      var box = dsmResolveRenkoBoxSize(closedSlice, symObj, cfg);
      var showWicks = !!cfg.showWicks;

      var bricks = [];
      if (outOrigMap) {
        for (var mk in outOrigMap) { if (Object.prototype.hasOwnProperty.call(outOrigMap, mk)) delete outOrigMap[mk]; }
      }
      var lastClose = Math.round(Number(closedSlice[0].close) / box) * box;
      var dir = 0;
      var lastTs = Math.floor(Number(closedSlice[0].time) || 0) - 1;
      var pendHi = Number(closedSlice[0].high || closedSlice[0].close);
      var pendLo = Number(closedSlice[0].low || closedSlice[0].close);

      var _isPurePtMode = ((cfg.closeMode || 'box_close') !== 'tf_close');
      for (var i = 0; i < closedSlice.length; i++) {
        var b = closedSlice[i];
        if (!b || !isFinite(b.close)) continue;
        var origT = Math.floor(Number(b.time) || 0);
        var p = Number(b.close);
        if (b.high > pendHi) pendHi = b.high;
        if (b.low < pendLo) pendLo = b.low;

        /* v105 100% Chart = VPS Parity: in Pure Point-Close (No-TF) mode trace O -> L/H -> C touches so intra-hour 10pt bricks NEVER vanish! */
        var _pts105 = _isPurePtMode
          ? ((Number(b.close) >= Number(b.open)) ? [Number(b.low || p), Number(b.high || p), p] : [Number(b.high || p), Number(b.low || p), p])
          : [p];
        for (var _pi = 0; _pi < _pts105.length; _pi++) {
          var _ptVal = _pts105[_pi];
          if (!isFinite(_ptVal)) continue;
          var step = dsmEmitRenkoStepsFromState(lastClose, dir, lastTs, _ptVal, origT, box, dec, showWicks, pendHi, pendLo, b.volume, false, (cfg.renkoStyle !== 'original'));
          if (step.bricks.length) {
            for (var k = 0; k < step.bricks.length; k++) {
              var nb = step.bricks[k];
              if (outOrigMap) outOrigMap[nb.time] = nb.origTime;
              bricks.push(nb);
            }
            lastClose = step.lastClose;
            dir = step.dir;
            lastTs = step.lastTs;
            pendHi = lastClose;
            pendLo = lastClose;
          }
        }
        /* v44 Intelligent 1h/TF Exact Close Mode: Wherever the timeframe candle closes, lock the closing brick RIGHT THERE
           so the very next candle opens immediately from that exact closing price! */
        if ((cfg.closeMode || 'box_close') === 'tf_close') {
          var pCloseF = Number(p.toFixed(dec));
          var minTickC = Math.pow(10, -dec);
          if (Math.abs(pCloseF - lastClose) >= minTickC * 0.5) {
            var tLock = Math.max(origT, lastTs + 1);
            var oLock = Number(lastClose.toFixed(dec));
            var hiLock = Math.max(oLock, pCloseF);
            var loLock = Math.min(oLock, pCloseF);
            if (showWicks) {
              if (isFinite(pendHi)) hiLock = Math.max(hiLock, Number(pendHi.toFixed(dec)));
              if (isFinite(pendLo)) loLock = Math.min(loLock, Number(pendLo.toFixed(dec)));
            }
            var lockB = {
              time: tLock,
              origTime: origT,
              open: oLock,
              high: hiLock,
              low: loLock,
              close: pCloseF,
              prevClose: oLock,
              volume: Math.max(1, Math.round(Number(b.volume) || 100)),
              isRenko: true,
              isGhost: false,
              isTfCloseBrick: true,
              brickBox: box,
              brickDir: (pCloseF >= oLock) ? 1 : -1
            };
            if (outOrigMap) outOrigMap[tLock] = origT;
            bricks.push(lockB);
            lastClose = pCloseF;
            dir = lockB.brickDir;
            lastTs = tLock;
            pendHi = pCloseF;
            pendLo = pCloseF;
          }
        }
      }

      if (!bricks.length && closedSlice.length) {
        var b0 = closedSlice[closedSlice.length - 1];
        var t0 = Math.floor(Number(b0.time) || 0);
        if (outOrigMap) outOrigMap[t0] = t0;
        bricks.push({
          time: t0, origTime: t0,
          open: Number(b0.open.toFixed(dec)), high: Number(b0.high.toFixed(dec)),
          low: Number(b0.low.toFixed(dec)), close: Number(b0.close.toFixed(dec)),
          prevClose: Number(b0.open.toFixed(dec)),
          volume: Math.max(1, Math.round(b0.volume || 10)),
          isRenko: true, isGhost: false, brickBox: box, brickDir: (b0.close >= b0.open) ? 1 : -1
        });
        lastClose = Number(b0.close.toFixed(dec));
        dir = (b0.close >= b0.open) ? 1 : -1;
        lastTs = t0;
      }

      /* Save exact Confirmed State BEFORE appending Live Ghost Renko Bricks! */
      var confClose = lastClose;
      var confDir = dir;
      var confTs = lastTs;
      var confPendHi = pendHi;
      var confPendLo = pendLo;

      var lastRaw = ohlcBars[ohlcBars.length - 1];
      var lastClosed = closedSlice[closedSlice.length - 1];
      var livePxNow = Number((lastRaw ? lastRaw.close : confClose).toFixed(dec));
      var liveOrigT = Math.floor(Number(lastRaw ? lastRaw.time : confTs) || 0);
      var ghostCount = 0;
      var ghostSig = '0|0';

      /* v43: Append Completed Intra-Candle Ghost Bricks + 1 Live Opening/Moving Ghost Candle (moves up/down every tick!) */
      var formHiInit = livePxNow;
      var formLoInit = livePxNow;
      if (lastRaw && isFinite(livePxNow) && livePxNow > 0) {
        if (lastRawOpen) {
          var gHi = Math.max(confPendHi, Number(lastRaw.high || livePxNow));
          var gLo = Math.min(confPendLo, Number(lastRaw.low || livePxNow));
          var gRes = dsmEmitRenkoStepsFromState(confClose, confDir, confTs, livePxNow, liveOrigT, box, dec, showWicks, gHi, gLo, lastRaw.volume || 100, true, (cfg.renkoStyle !== 'original'));
          if (gRes.bricks.length) {
            for (var gi = 0; gi < gRes.bricks.length; gi++) {
              var gb = gRes.bricks[gi];
              if (outOrigMap) outOrigMap[gb.time] = gb.origTime;
              bricks.push(gb);
            }
            lastClose = gRes.lastClose;
            dir = gRes.dir;
            lastTs = gRes.lastTs;
            ghostCount = gRes.bricks.length;
            var lastG = gRes.bricks[gRes.bricks.length - 1];
            ghostSig = ghostCount + '|' + lastG.close + '_' + lastG.brickDir;
          } else {
            formHiInit = Math.max(livePxNow, Number(lastRaw.high || livePxNow));
            formLoInit = Math.min(livePxNow, Number(lastRaw.low || livePxNow));
          }
        }
        /* Always open 1 Live Forming Ghost Candle right at lastClose -> moves up/down like a normal candle! */
        var formBrick = dsmMakeLiveFormingRenkoBrick(lastClose, lastTs, livePxNow, liveOrigT, box, dec, formHiInit, formLoInit, lastRaw.volume || 10);
        if (outOrigMap) outOrigMap[formBrick.time] = formBrick.origTime;
        bricks.push(formBrick);
      }

      if (bricks.length > DSM_RENKO_MAX_BARS) {
        bricks = bricks.slice(bricks.length - DSM_RENKO_MAX_BARS);
      }

      if (outMeta) {
        outMeta.box = box;
        outMeta.dec = dec;
        outMeta.confirmedLastClose = confClose;
        outMeta.confirmedDir = confDir;
        outMeta.confirmedLastTs = confTs;
        outMeta.confirmedPendHi = confPendHi;
        outMeta.confirmedPendLo = confPendLo;
        outMeta.ghostCount = ghostCount;
        outMeta.ghostSig = ghostSig;
        outMeta.formingHigh = formHiInit;
        outMeta.formingLow = formLoInit;
        outMeta.lastClose = lastClose;
        outMeta.dir = dir;
        outMeta.lastTs = lastTs;
        outMeta.pendingHigh = lastRawOpen ? Number(lastRaw.high || livePxNow) : confPendHi;
        outMeta.pendingLow = lastRawOpen ? Number(lastRaw.low || livePxNow) : confPendLo;
        outMeta.livePx = livePxNow;
        outMeta.liveTime = liveOrigT;
        outMeta.lastClosedCandleTime = lastClosed ? Math.floor(Number(lastClosed.time) || 0) : 0;
      }
      return bricks;
    }

    function dsmBuildOriginalRenko(ohlcBars, symObj) {
      return dsmBuildOriginalRenkoFor(ohlcBars, symObj, chartTypeState, renkoOrigTimeMap, renkoLiveMeta, null);
    }

    /* v43 Live Opening/Moving Ghost Renko Candle + Confirmed Close Sync:
       - Every live tick updates the open Ghost Renko candle smoothly (O(1) 60 FPS) just like a regular candle!
       - When a full Renko brick completes OR timeframe candle closes -> locks brick, updates SuperTrend (10, 2),
         opens the next live Ghost candle immediately, and triggers DSM AI on closed signal! */
    function dsmSyncRenkoLiveTickFor(dispArr, seriesObj, volSerObj, stHaloSer, stMainSer, symId, rCfg, rMap, rMeta, px, origT, volAmt, isCandleClose, isMainPane) {
      if (!isFinite(px) || px <= 0 || !rMeta) return false;
      var dec = rMeta.dec || 1;
      var box = rMeta.box || 10;
      var pNow = Number(px.toFixed(dec));
      var cOrigT = Math.floor(Number(origT) || 0);
      var cVol = Math.max(1, Math.round(Number(volAmt) || 100));

      rMeta.livePx = pNow;
      rMeta.liveTime = cOrigT;
      if (pNow > rMeta.pendingHigh) rMeta.pendingHigh = pNow;
      if (pNow < rMeta.pendingLow) rMeta.pendingLow = pNow;
      if (!isFinite(rMeta.formingHigh) || pNow > rMeta.formingHigh) rMeta.formingHigh = pNow;
      if (!isFinite(rMeta.formingLow) || pNow < rMeta.formingLow) rMeta.formingLow = pNow;

      var baseClose = (isFinite(rMeta.confirmedLastClose) && rMeta.confirmedLastClose > 0) ? rMeta.confirmedLastClose : rMeta.lastClose;
      var baseDir = (rMeta.confirmedDir !== undefined) ? rMeta.confirmedDir : rMeta.dir;
      var baseTs = (rMeta.confirmedLastTs > 0) ? rMeta.confirmedLastTs : rMeta.lastTs;

      if (!isCandleClose) {
        var gRes = dsmEmitRenkoStepsFromState(baseClose, baseDir, baseTs, pNow, cOrigT, box, dec, !!rCfg.showWicks, rMeta.pendingHigh, rMeta.pendingLow, cVol, true, (rCfg.renkoStyle !== 'original'));
        var gLen = gRes.bricks.length;
        var nextSig = gLen + '|' + (gLen ? (gRes.bricks[gLen - 1].close + '_' + gRes.bricks[gLen - 1].brickDir) : '0');

        /* O(1) Ultra-Fast Path: Update the live opening/moving Ghost Candle in-place on every tick! */
        if (nextSig === rMeta.ghostSig && dispArr.length && dispArr[dispArr.length - 1].isLiveForming) {
          var liveB = dispArr[dispArr.length - 1];
          liveB.close = pNow;
          if (pNow > liveB.high) liveB.high = pNow;
          if (pNow < liveB.low) liveB.low = pNow;
          liveB.brickDir = (liveB.close >= liveB.open) ? 1 : -1;
          liveB.volume = Math.max(1, Math.round(Number(liveB.volume || 0) + Math.max(1, cVol * 0.25)));
          if (seriesObj) {
            try { seriesObj.update(dsmMapBarForLw(liveB, rCfg)); } catch (e) {}
          }
          if (volSerObj) {
            try { volSerObj.update(candleToVolBar(liveB)); } catch (e) {}
          }
          if (typeof syncNativeSt100Tick === 'function' && stMainSer && dispArr.length >= 2) {
            syncNativeSt100Tick(dispArr, symId, stHaloSer, stMainSer, isMainPane);
          }
          return false;
        }

        /* v105 Pure Point-Close: Lock completed 10pt/20pt bricks PERMANENTLY (0% repaint when 1h candle closes!) */
        var prevGhostCount = Number(rMeta.ghostCount || 0);
        var _lockNow105 = ((rCfg.closeMode || 'box_close') !== 'tf_close');
        dsmStripTailGhosts(dispArr, rMap);
        for (var gi = 0; gi < gLen; gi++) {
          var gb = gRes.bricks[gi];
          if (_lockNow105) gb.isGhost = false;
          if (rMap) rMap[gb.time] = gb.origTime;
          dispArr.push(gb);
        }
        if (_lockNow105 && gLen > 0) {
          rMeta.confirmedLastClose = gRes.lastClose;
          rMeta.confirmedDir = gRes.dir;
          rMeta.confirmedLastTs = gRes.lastTs;
          rMeta.pendingHigh = pNow;
          rMeta.pendingLow = pNow;
          gLen = 0;
          nextSig = '0|0';
        }
        rMeta.formingHigh = pNow;
        rMeta.formingLow = pNow;
        var formBrick = dsmMakeLiveFormingRenkoBrick(gRes.lastClose, gRes.lastTs, pNow, cOrigT, box, dec, pNow, pNow, cVol);
        if (rMap) rMap[formBrick.time] = formBrick.origTime;
        dispArr.push(formBrick);

        rMeta.ghostCount = gLen;
        rMeta.ghostSig = nextSig;
        rMeta.lastClose = gRes.lastClose;
        rMeta.dir = gRes.dir;
        rMeta.lastTs = gRes.lastTs;

        if (seriesObj) {
          try { seriesObj.setData(dispArr.map(function(b) { return dsmMapBarForLw(b, rCfg); })); } catch (e) {}
        }
        if (volSerObj) {
          try { volSerObj.setData(dispArr.map(candleToVolBar)); } catch (e) {}
        }
        if (typeof st100State !== 'undefined' && isMainPane) { st100State.cacheKey = ''; st100State.fastBaseKey = ''; }
        if (typeof syncNativeSt100All === 'function' && stMainSer && dispArr.length) {
          syncNativeSt100All(dispArr, symId, stHaloSer, stMainSer, isMainPane);
        }
        if (isMainPane) {
          computeSupertrend10_2();
          if (gLen > prevGhostCount && !replayState.active && typeof onAutoTradeMarketTick === 'function' && typeof autoTrade !== 'undefined' && autoTrade.enabled && !autoTrade.halted) {
            setTimeout(function() { try { onAutoTradeMarketTick(pNow, true); } catch (e) {} }, 0);
          }
        }
        return (gLen !== prevGhostCount);
      }

      /* v109 Pure 10pt Point-Close Guard: in box_close (No-TF) mode, 1h/TF clock close NEVER alters or repaints Renko bricks! */
      if ((rCfg.closeMode || 'box_close') !== 'tf_close') {
        rMeta.lastClosedCandleTime = cOrigT;
        return false;
      }
      /* Timeframe candle JUST CLOSED -> Lock permanent Confirmed Renko bricks (and exact TF Close brick if closeMode === 'tf_close'),
         then immediately open next Live Ghost Candle RIGHT at that exact closing price! */
      dsmStripTailGhosts(dispArr, rMap);
      var cRes = dsmEmitRenkoStepsFromState(baseClose, baseDir, baseTs, pNow, cOrigT, box, dec, !!rCfg.showWicks, rMeta.pendingHigh, rMeta.pendingLow, cVol, false, (rCfg.renkoStyle !== 'original'));
      var cLen = cRes.bricks.length;
      for (var ci = 0; ci < cLen; ci++) {
        var cb = cRes.bricks[ci];
        if (rMap) rMap[cb.time] = cb.origTime;
        dispArr.push(cb);
      }
      var finalClosePx = cRes.lastClose;
      var finalCloseDir = cRes.dir;
      var finalCloseTs = cRes.lastTs;

      if ((rCfg.closeMode || 'box_close') === 'tf_close') {
        var minTickLive = Math.pow(10, -dec);
        if (Math.abs(pNow - finalClosePx) >= minTickLive * 0.5) {
          var tLockL = Math.max(cOrigT, finalCloseTs + 1);
          var oLockL = Number(finalClosePx.toFixed(dec));
          var hiLockL = Math.max(oLockL, pNow);
          var loLockL = Math.min(oLockL, pNow);
          if (rCfg.showWicks) {
            if (isFinite(rMeta.pendingHigh)) hiLockL = Math.max(hiLockL, Number(rMeta.pendingHigh.toFixed(dec)));
            if (isFinite(rMeta.pendingLow)) loLockL = Math.min(loLockL, Number(rMeta.pendingLow.toFixed(dec)));
          }
          var lockLiveB = {
            time: tLockL,
            origTime: cOrigT,
            open: oLockL,
            high: hiLockL,
            low: loLockL,
            close: pNow,
            prevClose: oLockL,
            volume: cVol,
            isRenko: true,
            isGhost: false,
            isTfCloseBrick: true,
            brickBox: box,
            brickDir: (pNow >= oLockL) ? 1 : -1
          };
          if (rMap) rMap[tLockL] = cOrigT;
          dispArr.push(lockLiveB);
          finalClosePx = pNow;
          finalCloseDir = lockLiveB.brickDir;
          finalCloseTs = tLockL;
          cLen++;
        }
      }

      rMeta.confirmedLastClose = finalClosePx;
      rMeta.confirmedDir = finalCloseDir;
      rMeta.confirmedLastTs = finalCloseTs;
      rMeta.confirmedPendHi = cLen > 0 ? finalClosePx : rMeta.pendingHigh;
      rMeta.confirmedPendLo = cLen > 0 ? finalClosePx : rMeta.pendingLow;
      rMeta.ghostCount = 0;
      rMeta.ghostSig = '0|0';
      rMeta.formingHigh = pNow;
      rMeta.formingLow = pNow;
      rMeta.lastClose = finalClosePx;
      rMeta.dir = finalCloseDir;
      rMeta.lastTs = finalCloseTs;
      rMeta.pendingHigh = cLen > 0 ? pNow : rMeta.pendingHigh;
      rMeta.pendingLow = cLen > 0 ? pNow : rMeta.pendingLow;
      rMeta.lastClosedCandleTime = cOrigT;

      /* Open the next Live Forming Ghost Candle IMMEDIATELY at exact closing price! */
      var nextFormB = dsmMakeLiveFormingRenkoBrick(finalClosePx, finalCloseTs, pNow, cOrigT, box, dec, pNow, pNow, 10);
      if (rMap) rMap[nextFormB.time] = nextFormB.origTime;
      dispArr.push(nextFormB);

      if (seriesObj) {
        try { seriesObj.setData(dispArr.map(function(b) { return dsmMapBarForLw(b, rCfg); })); } catch (e) {}
      }
      if (volSerObj) {
        try { volSerObj.setData(dispArr.map(candleToVolBar)); } catch (e) {}
      }
      if (typeof st100State !== 'undefined' && isMainPane) { st100State.cacheKey = ''; st100State.fastBaseKey = ''; }
      if (typeof syncNativeSt100All === 'function' && stMainSer && dispArr.length) {
        syncNativeSt100All(dispArr, symId, stHaloSer, stMainSer, isMainPane);
      }
      if (isMainPane) {
        computeSupertrend10_2();
        if (cLen > 0 && !replayState.active && typeof onAutoTradeMarketTick === 'function' && typeof autoTrade !== 'undefined' && autoTrade.enabled && !autoTrade.halted) {
          setTimeout(function() { try { onAutoTradeMarketTick(pNow, true); } catch (e) {} }, 0);
        }
      }
      return cLen > 0;
    }

    function dsmSyncRenkoLiveTick(px, origT, volAmt, isCandleClose) {
      if (!isMainRenkoMode()) return false;
      var ok = dsmSyncRenkoLiveTickFor(candles, candleSeries, volumeSeries, st100HaloSeries, st100Series, currentSym, chartTypeState, renkoOrigTimeMap, renkoLiveMeta, px, origT, volAmt, isCandleClose, true);
      if (ok && candles.length > DSM_RENKO_MAX_BARS + 250) {
        candles = candles.slice(candles.length - DSM_RENKO_MAX_BARS);
        if (lwChart && candleSeries) {
          try { candleSeries.setData(candles.map(function(b) { return dsmMapBarForLw(b, chartTypeState); })); } catch (_eSd) {}
          syncMainVolumeAll();
        }
      }
      return ok;
    }

    /* Crisp Delta Exchange India Dotted Projection Line (Works on BOTH Main Pane & Extra Panes!) */
    function drawRenkoProjectionOverlay(ctx, b) {
      return; /* v42: Pure Delta Exchange India renders genuine translucent Projection Bricks natively — no fake dotted line! */
      var rMeta = null, rCfg = null, isRnk = false;
      if (activeCtxPaneUid) {
        var ep = getExtraPaneByUid(activeCtxPaneUid);
        if (!ep || ep.chartType !== 'renko') return;
        isRnk = true;
        rMeta = ep.renkoMeta;
        rCfg = ep.renkoCfg;
      } else {
        if (!isMainRenkoMode()) return;
        isRnk = true;
        rMeta = renkoLiveMeta;
        rCfg = chartTypeState;
      }
      if (!isRnk || !candles.length || !rMeta) return;
      var lastB = candles[candles.length - 1];
      var livePx = (isFinite(rMeta.livePx) && rMeta.livePx > 0) ? rMeta.livePx : getSymObj().price;
      if (!lastB || !isFinite(livePx) || livePx <= 0) return;

      var x0 = timeToX(lastB.time);
      var y0 = priceToY(lastB.close);
      var y1 = priceToY(livePx);
      if (x0 === null || y0 === null || y1 === null) return;
      if (Math.abs(livePx - lastB.close) < 0.05) return;

      var box = Math.max(0.1, rMeta.box || (rCfg && rCfg.effectiveBox) || 10);
      var stepPx = 9;
      if (candles.length >= 2) {
        var xp = timeToX(candles[candles.length - 2].time);
        if (xp !== null && isFinite(xp) && (x0 - xp) > 0.5) stepPx = (x0 - xp);
      }
      var projBricks = Math.max(1, Math.min(80, Math.abs(livePx - lastB.close) / box));
      var x1 = Math.min(b.plotW - 4, x0 + Math.max(10, projBricks * stepPx));
      if (x1 <= x0 + 2) return;

      var isUpProj = livePx >= lastB.close;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, b.plotW, b.plotH);
      ctx.clip();
      ctx.strokeStyle = isUpProj ? 'rgba(220, 232, 244, 0.72)' : 'rgba(255, 110, 130, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = isUpProj ? '#00FFAA' : '#FF3355';
      ctx.beginPath();
      ctx.arc(x1, y1, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function syncExtraPaneChartTypeBtn(p) {
      if (!p) return;
      var btn = document.getElementById('mcCtBtn_' + p.uid);
      if (!btn) return;
      var isRnk = (p.chartType === 'renko');
      btn.className = 'mc-act-btn ' + (isRnk ? 'ct-renko' : 'ct-candle');
      var rCfg = p.renkoCfg || dsmDefaultRenkoCfg();
      btn.textContent = isRnk ? ('रेंको ' + (rCfg.renkoMethod === 'atr' ? ('A' + rCfg.atrLength) : rCfg.boxSize)) : 'कैंडल';
    }

    function dsmRenderExtraPaneFromRaw(p, resetRange) {
      if (!p) return;
      if (!p.rawCandles || !p.rawCandles.length) return;
      if (!p.renkoCfg) p.renkoCfg = dsmDefaultRenkoCfg();
      if (!p.candleCfg) p.candleCfg = dsmDefaultCandleCfg();
      if (!p.renkoMeta) p.renkoMeta = dsmDefaultRenkoMeta();
      if (!p.renkoOrigTimeMap) p.renkoOrigTimeMap = {};
      var symObj = SYMBOLS[p.sym] || { dec: p.isOpt ? ((p.optMeta && p.optMeta.und === 'ETH') ? 2 : 1) : 1 };
      var tfObj = TF_MAP[p.tf] || TF_MAP['5m'];

      if (p.chartType === 'renko') {
        p.candles = dsmBuildOriginalRenkoFor(p.rawCandles, symObj, p.renkoCfg, p.renkoOrigTimeMap, p.renkoMeta, tfObj);
      } else {
        p.candles = p.rawCandles.slice();
        dsmApplyCandleStyleToSeries(p.series, p.candleCfg);
      }

      var lastRaw = p.rawCandles[p.rawCandles.length - 1];
      if (lastRaw) {
        p.livePx = lastRaw.close;
        updateExtraPaneHeaderPrice(p, lastRaw.close, lastRaw.open);
      }
      if (p.series) {
        p.series.setData(p.candles.map(function(b) { return dsmMapBarForLw(b, p.renkoCfg); }));
        if (p.volSeries) { try { p.volSeries.setData(p.candles.map(candleToVolBar)); } catch (e) {} }
        if (typeof syncNativeSt100All === 'function' && p.st100Series) {
          syncNativeSt100All(p.candles, p.sym, p.st100HaloSeries, p.st100Series, false);
        }
        if (resetRange && p.chart) {
          var n = p.candles.length;
          if (n > 45) p.chart.timeScale().setVisibleLogicalRange({ from: n - 45, to: n + 10 });
          else p.chart.timeScale().fitContent();
        }
      }
      syncExtraPaneChartTypeBtn(p);
      if (typeof syncExtraPaneTradeOverlays === 'function') syncExtraPaneTradeOverlays(p);
      syncChartTypeUi();
    }

    function syncChartTypeUi() {
      var desc = dsmGetFocusedPaneDesc();
      var isRnk = (desc.getMode() === 'renko');
      var rCfg = desc.getRenkoCfg();
      var sObj = SYMBOLS[desc.getSymId()] || getSymObj();
      var dec = (sObj && typeof sObj.dec === 'number') ? sObj.dec : 1;
      var rawArr = desc.getRawCandles();
      var effBox = (rawArr && rawArr.length) ? dsmResolveRenkoBoxSize(rawArr, sObj, rCfg) : (rCfg.effectiveBox || rCfg.boxSize || 10);
      var isEngStyle = (rCfg.renkoStyle !== 'original');
      var stPref = isEngStyle ? 'एंगल्फिंग रेंको' : 'सामान्य रेंको';
      var specTxt = (rCfg.renkoMethod === 'atr')
        ? (stPref + ' [ATR ' + rCfg.atrLength + ' · ' + effBox.toFixed(dec) + ']')
        : (stPref + ' [पॉइंट ' + Number(rCfg.boxSize || 10) + ']');
      var isMulti = (typeof multiLayout !== 'undefined' && multiLayout !== '1');
      var pPref = isMulti ? ('P' + (desc.idx + 1) + ' ') : '';

      var elTopGrp = document.getElementById('dsmRenkoTopGroup');
      if (elTopGrp) elTopGrp.classList.toggle('renko-on', isRnk);
      if (elChartTypeBtn) elChartTypeBtn.classList.toggle('renko-on', isRnk);
      if (elHudChartTypePill) elHudChartTypePill.classList.toggle('renko', isRnk);
      if (elChartTypeMiniLbl) {
        elChartTypeMiniLbl.textContent = isRnk ? 'रेंको' : 'कैंडल';
      }

      var pBadge = document.getElementById('ctPaneBadge');
      if (pBadge) pBadge.textContent = desc.label + ' · ' + desc.getSymId();
      var elCur = document.getElementById('ctPopCur');
      if (elCur) {
        elCur.textContent = isRnk ? 'रेंको' : 'कैंडल';
        elCur.style.color = isRnk ? '#00FFAA' : '#FFE047';
      }
      var bCnd = document.getElementById('ctModeCandleBtn');
      var bRnk = document.getElementById('ctModeRenkoBtn');
      if (bCnd) bCnd.classList.toggle('active', !isRnk);
      if (bRnk) bRnk.classList.toggle('active-renko', isRnk);

      var bEng = document.getElementById('ctStyleEngBtn');
      var bOrg = document.getElementById('ctStyleOrigBtn');
      var sBdg = document.getElementById('ctStyleBadge');
      if (bEng) bEng.classList.toggle('active', isEngStyle);
      if (bOrg) bOrg.classList.toggle('active', !isEngStyle);
      if (sBdg) sBdg.textContent = isEngStyle ? 'फुल बॉडी' : 'गैप (मूल)';

      var bTr = document.getElementById('ctMethTradBtn');
      var bAt = document.getElementById('ctMethAtrBtn');
      if (bTr) bTr.classList.toggle('active', rCfg.renkoMethod === 'traditional');
      if (bAt) bAt.classList.toggle('active', rCfg.renkoMethod === 'atr');

      var rTr = document.getElementById('ctTradRow');
      var rAt = document.getElementById('ctAtrRow');
      if (rTr) rTr.style.display = (rCfg.renkoMethod === 'traditional') ? 'block' : 'none';
      if (rAt) rAt.style.display = (rCfg.renkoMethod === 'atr') ? 'block' : 'none';

      var inpBox = document.getElementById('ctBoxSizeInp');
      if (inpBox && document.activeElement !== inpBox) inpBox.value = rCfg.boxSize;
      var inpAtr = document.getElementById('ctAtrLenInp');
      if (inpAtr && document.activeElement !== inpAtr) inpAtr.value = rCfg.atrLength;

      var effEl = document.getElementById('ctEffBoxLbl');
      if (effEl) effEl.textContent = effBox.toFixed(dec) + ' पॉइंट';
      var sumEl = document.getElementById('ctMetaSummary');
      if (sumEl) sumEl.textContent = specTxt;
      var wBtn = document.getElementById('ctWickBtn');
      if (wBtn) {
        wBtn.textContent = rCfg.showWicks ? 'विक: ON' : 'विक: OFF';
        wBtn.classList.toggle('active', !!rCfg.showWicks);
      }

      if (elChartTypePopover) {
        var boxChips = elChartTypePopover.querySelectorAll('.ct-chip[data-box]');
        for (var i = 0; i < boxChips.length; i++) {
          boxChips[i].classList.toggle('active', Number(boxChips[i].getAttribute('data-box')) === Number(rCfg.boxSize));
        }
        var atrChips = elChartTypePopover.querySelectorAll('.ct-chip[data-atr]');
        for (var j = 0; j < atrChips.length; j++) {
          atrChips[j].classList.toggle('active', Number(atrChips[j].getAttribute('data-atr')) === Number(rCfg.atrLength));
        }
      }
      if (typeof extraPanes !== 'undefined' && extraPanes) {
        for (var k = 0; k < extraPanes.length; k++) syncExtraPaneChartTypeBtn(extraPanes[k]);
      }
    }

    function dsmRenderChartTypeFromRaw(resetVisibleRange) {
      if (!rawCandles || !rawCandles.length) return;
      if (!resetVisibleRange && window.__v109UserTouching) {
        window.__v109DeferredChartRefresh = true;
        return;
      }
      var _savedRange109 = null;
      var _prevLen109 = candles ? candles.length : 0;
      if (!resetVisibleRange && lwChart) {
        try { _savedRange109 = lwChart.timeScale().getVisibleLogicalRange(); } catch (_eRg) {}
      }
      var symObj = getSymObj();
      if (isMainRenkoMode()) {
        candles = dsmBuildOriginalRenko(rawCandles, symObj);
      } else {
        candles = rawCandles.slice();
      }
      computeSupertrend10_2();

      var lastRaw = rawCandles[rawCandles.length - 1];
      var lastDisp = candles[candles.length - 1];
      symObj.price = lastRaw ? lastRaw.close : (lastDisp ? lastDisp.close : symObj.price);

      if (initChart()) {
        document.getElementById('fallbackCanvas').style.display = 'none';
        if (!isMainRenkoMode()) dsmApplyCandleStyleToSeries(candleSeries, mainCandleCfg);
        try { candleSeries.setData(candles.map(function(b) { return dsmMapBarForLw(b, chartTypeState); })); } catch (_eSd) {}
        if (typeof st100State !== 'undefined') st100State.cacheKey = '';
        syncMainVolumeAll();
        if (resetVisibleRange) {
          lwChart.priceScale('right').applyOptions({ autoScale: true, scaleMargins: { top: 0.12, bottom: 0.22 } });
          var n = candles.length;
          if (n > 65) lwChart.timeScale().setVisibleLogicalRange({ from: n - 65, to: n + 14 });
          else lwChart.timeScale().fitContent();
        } else if (_savedRange109 && isFinite(_savedRange109.from) && isFinite(_savedRange109.to) && candles.length > 0) {
          var _dLen = candles.length - _prevLen109;
          var _newF = _savedRange109.from + _dLen;
          var _newT = _savedRange109.to + _dLen;
          if (_newT > 3 && _newF < candles.length + 25) {
            try { lwChart.timeScale().setVisibleLogicalRange({ from: _newF, to: _newT }); } catch (_eRg2) {}
          }
        }
      } else {
        drawFallback();
      }
      syncChartTypeUi();
      updateHudTop();
      if (!isHovering && lastDisp) updateHudCandle(lastDisp);
      updateLiveOverlay();
      renderDrawings();
    }

    window.dsmRenderChartTypeFromRaw = dsmRenderChartTypeFromRaw;

    window.toggleChartTypeMenu = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var next = !chartTypeMenuOpen;
      closeAllPopovers();
      chartTypeMenuOpen = next;
      if (chartTypeMenuOpen) syncChartTypeUi();
      if (elChartTypePopover) elChartTypePopover.classList.toggle('open', chartTypeMenuOpen);
      if (elChartTypeBtn) elChartTypeBtn.classList.toggle('active', chartTypeMenuOpen);
    };

    window.setChartTypeMode = function(mode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var nextMode = (mode === 'renko') ? 'renko' : 'candle';
      desc.setMode(nextMode);
      desc.renderFromRaw(true);
      var rCfg = desc.getRenkoCfg();
      var lbl = (nextMode === 'renko')
        ? ('🧱 ' + desc.label + ' · ओरिजिनल रेंको (' + (rCfg.renkoMethod === 'atr' ? ('ATR ' + rCfg.atrLength) : ('ट्रेडिशनल ' + rCfg.boxSize)) + ')')
        : ('🕯 ' + desc.label + ' · कैंडल चार्ट');
      showSmartToast(lbl);
    };

    window.quickFlipChartType = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      window.setChartTypeMode(desc.getMode() === 'renko' ? 'candle' : 'renko', ev);
    };

    window.toggleExtraPaneChartType = function(uid, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      for (var i = 0; i < extraPanes.length; i++) {
        if (extraPanes[i].uid === uid) {
          setFocusedPane(i + 1);
          var nextM = (extraPanes[i].chartType === 'renko') ? 'candle' : 'renko';
          window.setChartTypeMode(nextM, ev);
          break;
        }
      }
    };

    window.setRenkoStyle = function(styleName, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoStyle = (styleName === 'original') ? 'original' : 'engulfing';
      if (desc.isMain) saveChartTypeState();
      desc.setMode('renko');
      desc.renderFromRaw(true);
      showSmartToast(rCfg.renkoStyle === 'engulfing'
        ? ('🧱 ' + desc.label + ' · एंगल्फिंग फुल-बॉडी रेंको लागू')
        : ('🧱 ' + desc.label + ' · सामान्य रेंको लागू'));
    };

    window.setRenkoMethod = function(meth, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoMethod = (meth === 'traditional') ? 'traditional' : 'atr';
      desc.setMode('renko');
      desc.renderFromRaw(true);
      showSmartToast(rCfg.renkoMethod === 'atr'
        ? ('🧱 ' + desc.label + ' · रेंको ATR (' + rCfg.atrLength + ') · बॉक्स ' + rCfg.effectiveBox)
        : ('🧱 ' + desc.label + ' · रेंको ट्रेडिशनल (' + rCfg.boxSize + ' पॉइंट)'));
    };

    window.setRenkoBoxQuick = function(val, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      var v = Math.max(0.1, Number(val) || 10);
      rCfg.renkoMethod = 'traditional';
      rCfg.boxSize = v;
      desc.setMode('renko');
      var inp = document.getElementById('ctBoxSizeInp');
      if (inp) inp.value = v;
      desc.renderFromRaw(true);
      showSmartToast('🧱 ' + desc.label + ' · ट्रेडिशनल बॉक्स: ' + v + ' पॉइंट');
    };

    window.setRenkoAtrQuick = function(len, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      var l = Math.max(1, Math.min(200, Math.round(Number(len) || 14)));
      rCfg.renkoMethod = 'atr';
      rCfg.atrLength = l;
      desc.setMode('renko');
      var inp = document.getElementById('ctAtrLenInp');
      if (inp) inp.value = l;
      desc.renderFromRaw(true);
      showSmartToast('🧱 ' + desc.label + ' · ATR लंबाई: ' + l + ' · बॉक्स ' + rCfg.effectiveBox);
    };

    window.applyRenkoSettingsFromInputs = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      if (rCfg.renkoMethod === 'atr') {
        var inpA = document.getElementById('ctAtrLenInp');
        var l = Math.max(1, Math.min(200, Math.round(Number(inpA ? inpA.value : 14) || 14)));
        rCfg.atrLength = l;
        if (inpA) inpA.value = l;
      } else {
        var inpB = document.getElementById('ctBoxSizeInp');
        var v = Math.max(0.1, Number(inpB ? inpB.value : 10) || 10);
        rCfg.boxSize = v;
        if (inpB) inpB.value = v;
      }
      desc.setMode('renko');
      desc.renderFromRaw(true);
      showSmartToast(rCfg.renkoMethod === 'atr'
        ? ('✅ ' + desc.label + ' · ATR (' + rCfg.atrLength + ') लागू')
        : ('✅ ' + desc.label + ' · ट्रेडिशनल (' + rCfg.boxSize + ' पॉइंट) लागू'));
    };

    window.toggleRenkoWicks = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      rCfg.showWicks = !rCfg.showWicks;
      if (desc.isMain) saveChartTypeState();
      if (desc.getMode() === 'renko') desc.renderFromRaw(false);
      else syncChartTypeUi();
      showSmartToast(rCfg.showWicks ? '🧱 रेंको विक चालू' : '🧱 रेंको विक बंद (शुद्ध ईंटें)');
    };

    /* ================= DOUBLE-TAP HIT TEST ON CANDLE OR RENKO BRICK + DEDICATED SETTINGS MODAL ================= */
    function hitTestCandleOrBrick(sx, sy) {
      if (!candles || !candles.length) return -1;
      var tRaw = xToTime(sx);
      var lg = timeToLogical(tRaw);
      var cIdx = Math.round(lg);

      /* Estimate bar pixel spacing so touch hit-box scales naturally at any zoom level */
      var stepPx = 10;
      if (cIdx >= 1 && cIdx < candles.length) {
        var xA = timeToX(candles[cIdx].time);
        var xB = timeToX(candles[cIdx - 1].time);
        if (xA !== null && xB !== null && Math.abs(xA - xB) > 1) stepPx = Math.abs(xA - xB);
      }
      var halfW = Math.max(16, Math.min(34, stepPx * 0.62));

      var bestIdx = -1, bestDist = Infinity;
      for (var k = cIdx - 2; k <= cIdx + 2; k++) {
        if (k < 0 || k >= candles.length) continue;
        var bar = candles[k];
        var bx = timeToX(bar.time);
        var yHi = priceToY(bar.high);
        var yLo = priceToY(bar.low);
        if (bx === null || yHi === null || yLo === null) continue;
        var dx = Math.abs(sx - bx);
        if (dx > halfW) continue;
        var yTop = Math.min(yHi, yLo) - 18;
        var yBot = Math.max(yHi, yLo) + 18;
        if (sy >= yTop && sy <= yBot) {
          var cy = (yTop + yBot) * 0.5;
          var dist = dx + Math.abs(sy - cy) * 0.35;
          if (dist < bestDist) { bestDist = dist; bestIdx = k; }
        }
      }
      return bestIdx;
    }

    function openBarSettingsModal(paneIdx, modeOverride) {
      closeAllPopovers();
      var desc = dsmGetPaneDesc(paneIdx);
      barSettingsCtx.open = true;
      barSettingsCtx.paneIdx = desc.idx;
      barSettingsCtx.tabMode = (modeOverride === 'candle' || modeOverride === 'renko') ? modeOverride : desc.getMode();
      renderBarSettingsModal();
      var bd = document.getElementById('barSettingsBackdrop');
      if (bd) bd.classList.add('open');
    }

    window.openBarSettingsForFocused = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      openBarSettingsModal(desc.idx, desc.getMode());
    };

    window.closeBarSettingsModal = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      barSettingsCtx.open = false;
      var bd = document.getElementById('barSettingsBackdrop');
      if (bd) bd.classList.remove('open');
    };

    function renderBarSettingsModal() {
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var isRnk = (barSettingsCtx.tabMode === 'renko');
      var modal = document.getElementById('barSettingsModal');
      var titleEl = document.getElementById('bsTitle');
      var subEl = document.getElementById('bsSub');
      var bodyEl = document.getElementById('bsBody');
      if (!modal || !bodyEl) return;

      modal.classList.toggle('candle-mode', !isRnk);
      if (titleEl) titleEl.textContent = isRnk ? '🧱 ओरिजिनल रेंको चार्ट सेटिंग' : '🕯 कैंडल चार्ट सेटिंग';
      if (subEl) subEl.textContent = desc.label + ' · ' + desc.getSymId() + ' · ' + desc.getTfId();

      function colorDotsHtml(activeCol, kindKey) {
        return BAR_STYLE_COLORS.map(function(col) {
          var act = (String(activeCol).toLowerCase() === col.toLowerCase()) ? ' active' : '';
          return '<button class="bs-dot' + act + '" style="background:' + col + ';" onclick="setBarStyleColor(\'' + kindKey + '\',\'' + col + '\',event)"></button>';
        }).join('') + '<input class="bs-col-pick" type="color" value="' + (activeCol || '#00FFAA') + '" onchange="setBarStyleColor(\'' + kindKey + '\',this.value,event)" />';
      }

      if (isRnk) {
        var rCfg = desc.getRenkoCfg();
        var sObj = SYMBOLS[desc.getSymId()] || getSymObj();
        var dec = (sObj && typeof sObj.dec === 'number') ? sObj.dec : 1;
        var rawArr = desc.getRawCandles();
        var effBox = (rawArr && rawArr.length) ? dsmResolveRenkoBoxSize(rawArr, sObj, rCfg) : (rCfg.effectiveBox || rCfg.boxSize || 10);
        var isAtr = (rCfg.renkoMethod === 'atr');
        var isEngulf = (rCfg.renkoStyle !== 'original');
        var isTfClose = ((rCfg.closeMode || 'box_close') === 'tf_close');
        var gSame = (rCfg.ghostSameColor !== false);
        var gOpPct = Math.round((isFinite(Number(rCfg.ghostOpacity)) ? Number(rCfg.ghostOpacity) : 1.0) * 100);
        var gWickOn = (rCfg.ghostShowWicks !== false);
        var _isRealM = (window.__DSM_APP_MODE === 'real');
        var _realAutoBanner = _isRealM
          ? '<div class="bs-sec" style="border-color:#FFE047;background:rgba(255,224,71,0.08);padding:6px 8px;"><div style="font-size:9.3px;font-weight:900;color:#FFE047;">⚡ रियल डेल्टा लाइव ऑटो सक्रिय — सेव करते ही तुरंत ऑटोमैटिक ट्रेड में लागू</div><div style="font-size:8.4px;color:#CBD5E1;line-height:1.38;">यहाँ चुना गया पॉइंट बॉक्स (' + effBox.toFixed(dec) + 'pt), एंगल्फिंग (' + (effBox * 2).toFixed(dec) + 'pt रिवर्सल), नो-TF पॉइंट क्लोज़ व सुपरट्रेंड सीधे आपके मुंबई वीपीएस पर तुरंत लागू हो जाएगा।</div></div>'
          : '';
        bodyEl.innerHTML =
          _realAutoBanner +
          '<div class="bs-sec" style="border-color:rgba(0,255,170,0.48);">' +
            '<div class="bs-lbl"><span style="color:#00FFAA;">रेंको बॉडी स्टाइल (Engulfing / Normal)</span><span style="color:#FFE047;">' + (isEngulf ? 'फुल बॉडी एंगल्फिंग' : 'सामान्य रेंको') + '</span></div>' +
            '<div class="ct-meth-row">' +
              '<button class="ct-meth-btn' + (isEngulf ? ' active' : '') + '" onclick="bsSetRenkoStyle(\'engulfing\',event)">एंगल्फिंग (डिफ़ॉल्ट)</button>' +
              '<button class="ct-meth-btn' + (!isEngulf ? ' active' : '') + '" onclick="bsSetRenkoStyle(\'original\',event)">सामान्य रेंको</button>' +
            '</div>' +
            '<div class="bs-lbl" style="margin-top:3px;"><span>क्लोज़िंग नियम (Close Mode)</span><span style="color:#00FFAA;">' + (isTfClose ? '1h/TF अधूरा' : 'तय पॉइंट क्लोज़') + '</span></div>' +
            '<div class="ct-meth-row">' +
              '<button class="ct-meth-btn' + (!isTfClose ? ' active' : '') + '" onclick="bsSetRenkoCloseMode(\'box_close\',event)">तय पॉइंट क्लोज़ (नो TF)</button>' +
              '<button class="ct-meth-btn' + (isTfClose ? ' active' : '') + '" onclick="bsSetRenkoCloseMode(\'tf_close\',event)">1h/TF सटीक क्लोज़</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>बॉक्स तरीका (Box Method)</span><span style="color:#00FFAA;">' + effBox.toFixed(dec) + ' पॉइंट</span></div>' +
            '<div class="ct-meth-row">' +
              '<button class="ct-meth-btn' + (isAtr ? ' active' : '') + '" onclick="bsSetRenkoMethod(\'atr\',event)">एटीआर (ATR)</button>' +
              '<button class="ct-meth-btn' + (!isAtr ? ' active' : '') + '" onclick="bsSetRenkoMethod(\'traditional\',event)">ट्रेडिशनल</button>' +
            '</div>' +
            (isAtr
              ? ('<div class="bs-lbl"><span>एटीआर लंबाई (ATR Length)</span><span style="color:#FFE047;">डिफ़ॉल्ट 14</span></div>' +
                 '<div class="ct-inp-row">' +
                   '<input id="bsAtrLenInp" class="ct-inp" type="number" min="1" max="200" step="1" value="' + rCfg.atrLength + '" onchange="bsApplyRenkoNumbers(event)" />' +
                   '<button class="ct-apply-btn" onclick="bsApplyRenkoNumbers(event)">लागू</button>' +
                 '</div>' +
                 '<div class="ct-chips" style="grid-template-columns:repeat(4,1fr);">' +
                   [7, 14, 20, 50].map(function(v) {
                     return '<button class="ct-chip' + (Number(rCfg.atrLength) === v ? ' active' : '') + '" onclick="bsQuickAtr(' + v + ',event)">' + v + '</button>';
                   }).join('') +
                 '</div>')
              : ('<div class="bs-lbl"><span>बॉक्स आकार (Traditional Box Size)</span><span style="color:#FFE047;">पॉइंट</span></div>' +
                 '<div class="ct-inp-row">' +
                   '<input id="bsBoxSizeInp" class="ct-inp" type="number" min="0.1" step="any" value="' + rCfg.boxSize + '" onchange="bsApplyRenkoNumbers(event)" />' +
                   '<button class="ct-apply-btn" onclick="bsApplyRenkoNumbers(event)">लागू</button>' +
                 '</div>' +
                 '<div class="ct-chips">' +
                   [5, 10, 20, 50, 100].map(function(v) {
                     return '<button class="ct-chip' + (Number(rCfg.boxSize) === v ? ' active' : '') + '" onclick="bsQuickBox(' + v + ',event)">' + v + '</button>';
                   }).join('') +
                 '</div>')
            ) +
            '<div class="bs-lbl" style="margin-top:2px;"><span>पक्की ईंट विक (Confirmed Wicks)</span>' +
              '<button class="ct-chip' + (rCfg.showWicks ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="bsToggleRenkoWick(event)">' + (rCfg.showWicks ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>पक्की कैंडल रंग (Up / Down Brick)</span></div>' +
            '<div class="bs-lbl"><span>ऊपर ईंट रंग</span></div>' +
            '<div class="bs-col-row">' + colorDotsHtml(rCfg.upColor, 'rnk_up') + '</div>' +
            '<div class="bs-lbl"><span>नीचे ईंट रंग</span></div>' +
            '<div class="bs-col-row">' + colorDotsHtml(rCfg.downColor, 'rnk_dn') + '</div>' +
          '</div>' +
          '<div class="bs-sec" style="border-color:rgba(255,224,71,0.45);">' +
            '<div class="bs-lbl"><span style="color:#FFE047;">👻 भूतिया कैंडल पूरा मैनुअल कंट्रोल</span>' +
              '<button class="ct-chip' + (gSame ? ' active' : '') + '" style="height:22px;padding:0 8px;" onclick="bsToggleGhostSameColor(event)">' + (gSame ? 'सेम रंग ON' : 'अलग रंग') + '</button>' +
            '</div>' +
            '<div class="bs-lbl"><span>भूतिया चमक / गहराई (Opacity)</span><span style="color:#00FFAA;">' + gOpPct + '%</span></div>' +
            '<div class="ct-chips" style="grid-template-columns:repeat(4,1fr);">' +
              [100, 75, 50, 35].map(function(opV) {
                return '<button class="ct-chip' + (Math.abs(gOpPct - opV) <= 4 ? ' active' : '') + '" onclick="bsSetGhostOpacity(' + opV + ',event)">' + opV + '%</button>';
              }).join('') +
            '</div>' +
            (!gSame
              ? ('<div class="bs-lbl"><span>भूतिया ऊपर रंग</span></div><div class="bs-col-row">' + colorDotsHtml(rCfg.ghostUpColor || rCfg.upColor, 'rnk_gup') + '</div>' +
                 '<div class="bs-lbl"><span>भूतिया नीचे रंग</span></div><div class="bs-col-row">' + colorDotsHtml(rCfg.ghostDownColor || rCfg.downColor, 'rnk_gdn') + '</div>')
              : '') +
            '<div class="bs-lbl" style="margin-top:2px;"><span>भूतिया कैंडल विक (ऊपर-नीचे चाल)</span>' +
              '<button class="ct-chip' + (gWickOn ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="bsToggleGhostWick(event)">' + (gWickOn ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>⚡ सुपरट्रेंड इंडिकेटर व डीएसएम एआई</span><span style="color:#00FF66;">(' + (st100State.period || 10) + ', ' + (st100State.multiplier || 2) + ')</span></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:5px;align-items:center;">' +
              '<input id="bsStPerInp" class="ct-inp" type="number" min="1" max="500" step="1" value="' + (st100State.period || 1) + '" onchange="bsApplyRenkoSt(event)" />' +
              '<input id="bsStMultInp" class="ct-inp" type="number" min="0" max="50" step="0.1" value="' + (st100State.multiplier !== undefined ? st100State.multiplier : 1) + '" onchange="bsApplyRenkoSt(event)" />' +
              '<button class="ct-apply-btn" onclick="bsApplyRenkoSt(event)">सेट</button>' +
            '</div>' +
            '<button class="bs-btn gold" style="height:28px;font-size:9.6px;" onclick="closeBarSettingsModal(event);openIndicatorSettingsModal(\'supertrend\',event);">⚙ पूरी ओरिजिनल इंडिकेटर सेटिंग खोलें (रंग, मोटाई, स्रोत)</button>' +
          '</div>' +
          '<div class="bs-foot">' +
            '<button class="bs-btn gold" onclick="bsSwitchPaneMode(\'candle\',event)">🕯 कैंडल</button>' +
            '<button class="bs-btn" onclick="bsResetDefaults(\'renko\',event)">↺ डिफ़ॉल्ट</button>' +
            '<button class="bs-btn green" onclick="v100SaveBarSettingsAndAutoSync(event)">' + (_isRealM ? '💾 सेव व ऑटो लागू' : '✅ ठीक / सेव') + '</button>' +
          '</div>';
      } else {
        var cCfg = desc.getCandleCfg();
        bodyEl.innerHTML =
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>हरी कैंडल रंग (Up Body)</span></div>' +
            '<div class="bs-col-row">' + colorDotsHtml(cCfg.upColor, 'cnd_up') + '</div>' +
            '<div class="bs-lbl"><span>लाल कैंडल रंग (Down Body)</span></div>' +
            '<div class="bs-col-row">' + colorDotsHtml(cCfg.downColor, 'cnd_dn') + '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>किनारा रंग (Border)</span>' +
              '<button class="ct-chip' + (cCfg.syncBorder ? ' active' : '') + '" style="height:22px;padding:0 8px;" onclick="bsToggleCandleSync(\'syncBorder\',event)">' + (cCfg.syncBorder ? 'बॉडी जैसा' : 'अलग रंग') + '</button>' +
            '</div>' +
            (!cCfg.syncBorder
              ? ('<div class="bs-lbl"><span>ऊपर किनारा</span></div><div class="bs-col-row">' + colorDotsHtml(cCfg.borderUpColor, 'cnd_bup') + '</div>' +
                 '<div class="bs-lbl"><span>नीचे किनारा</span></div><div class="bs-col-row">' + colorDotsHtml(cCfg.borderDownColor, 'cnd_bdn') + '</div>')
              : '') +
            '<div class="bs-lbl"><span>विक रंग (Wick)</span>' +
              '<button class="ct-chip' + (cCfg.syncWick ? ' active' : '') + '" style="height:22px;padding:0 8px;" onclick="bsToggleCandleSync(\'syncWick\',event)">' + (cCfg.syncWick ? 'बॉडी जैसा' : 'अलग रंग') + '</button>' +
            '</div>' +
            (!cCfg.syncWick
              ? ('<div class="bs-lbl"><span>ऊपर विक</span></div><div class="bs-col-row">' + colorDotsHtml(cCfg.wickUpColor, 'cnd_wup') + '</div>' +
                 '<div class="bs-lbl"><span>नीचे विक</span></div><div class="bs-col-row">' + colorDotsHtml(cCfg.wickDownColor, 'cnd_wdn') + '</div>')
              : '') +
          '</div>' +
          '<div class="bs-foot">' +
            '<button class="bs-btn green" onclick="bsSwitchPaneMode(\'renko\',event)">🧱 रेंको में बदलें</button>' +
            '<button class="bs-btn" onclick="bsResetDefaults(\'candle\',event)">↺ डिफ़ॉल्ट</button>' +
            '<button class="bs-btn gold" onclick="v100SaveBarSettingsAndAutoSync(event)">' + ((window.__DSM_APP_MODE === 'real') ? '💾 सेव व ऑटो लागू' : '✅ ठीक / सेव') + '</button>' +
          '</div>';
      }
    }

    window.setBarStyleColor = function(kindKey, col, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      if (kindKey === 'rnk_up') {
        var r1 = desc.getRenkoCfg();
        r1.upColor = col; r1.borderUpColor = col; r1.wickUpColor = col;
        desc.setMode('renko'); desc.renderFromRaw(false);
      } else if (kindKey === 'rnk_dn') {
        var r2 = desc.getRenkoCfg();
        r2.downColor = col; r2.borderDownColor = col; r2.wickDownColor = col;
        desc.setMode('renko'); desc.renderFromRaw(false);
      } else if (kindKey === 'rnk_gup') {
        var r3 = desc.getRenkoCfg();
        r3.ghostSameColor = false; r3.ghostUpColor = col;
        if (desc.isMain) saveChartTypeState();
        desc.setMode('renko'); desc.renderFromRaw(false);
      } else if (kindKey === 'rnk_gdn') {
        var r4 = desc.getRenkoCfg();
        r4.ghostSameColor = false; r4.ghostDownColor = col;
        if (desc.isMain) saveChartTypeState();
        desc.setMode('renko'); desc.renderFromRaw(false);
      } else {
        var c = desc.getCandleCfg();
        if (kindKey === 'cnd_up') { c.upColor = col; if (c.syncBorder) c.borderUpColor = col; if (c.syncWick) c.wickUpColor = col; }
        else if (kindKey === 'cnd_dn') { c.downColor = col; if (c.syncBorder) c.borderDownColor = col; if (c.syncWick) c.wickDownColor = col; }
        else if (kindKey === 'cnd_bup') c.borderUpColor = col;
        else if (kindKey === 'cnd_bdn') c.borderDownColor = col;
        else if (kindKey === 'cnd_wup') c.wickUpColor = col;
        else if (kindKey === 'cnd_wdn') c.wickDownColor = col;
        if (desc.isMain) saveChartTypeState();
        desc.renderFromRaw(false);
      }
      renderBarSettingsModal();
    };

    window.bsToggleCandleSync = function(prop, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var c = desc.getCandleCfg();
      c[prop] = !c[prop];
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      renderBarSettingsModal();
    };

    window.bsSetRenkoMethod = function(meth, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoMethod = (meth === 'traditional') ? 'traditional' : 'atr';
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
    };

    window.bsQuickAtr = function(v, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoMethod = 'atr';
      rCfg.atrLength = Math.max(1, Math.min(200, Math.round(Number(v) || 14)));
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
    };

    window.bsQuickBox = function(v, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoMethod = 'traditional';
      rCfg.boxSize = Math.max(0.1, Number(v) || 10);
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
    };

    window.bsApplyRenkoNumbers = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      if (rCfg.renkoMethod === 'atr') {
        var elA = document.getElementById('bsAtrLenInp');
        rCfg.atrLength = Math.max(1, Math.min(200, Math.round(Number(elA ? elA.value : 14) || 14)));
      } else {
        var elB = document.getElementById('bsBoxSizeInp');
        rCfg.boxSize = Math.max(0.1, Number(elB ? elB.value : 10) || 10);
      }
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
      showSmartToast('✅ ' + desc.label + ' रेंको सेटिंग लागू हो गई');
    };

    window.bsToggleRenkoWick = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.showWicks = !rCfg.showWicks;
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      renderBarSettingsModal();
    };

    window.bsSetRenkoStyle = function(styleName, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoStyle = (styleName === 'original') ? 'original' : 'engulfing';
      if (desc.isMain) saveChartTypeState();
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
      showSmartToast(rCfg.renkoStyle === 'engulfing' ? '🧱 एंगल्फिंग फुल-बॉडी रेंको लागू' : '🧱 सामान्य रेंको लागू');
    };

    window.bsSetRenkoCloseMode = function(cMode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.closeMode = (cMode === 'tf_close') ? 'tf_close' : 'box_close';
      if (desc.isMain) saveChartTypeState();
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
      showSmartToast(rCfg.closeMode === 'tf_close' ? '🧱 1h/टाइमफ्रेम सटीक क्लोज़ लागू' : '🧱 तय पॉइंट बॉक्स क्लोज़ लागू');
    };

    window.bsToggleGhostSameColor = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.ghostSameColor = (rCfg.ghostSameColor === false);
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      renderBarSettingsModal();
    };

    window.bsSetGhostOpacity = function(pctVal, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.ghostOpacity = Math.max(0.2, Math.min(1.0, (Number(pctVal) || 100) / 100));
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      renderBarSettingsModal();
    };

    window.bsToggleGhostWick = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.ghostShowWicks = (rCfg.ghostShowWicks === false);
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      renderBarSettingsModal();
    };

    window.bsSwitchPaneMode = function(nextMode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      desc.setMode(nextMode);
      barSettingsCtx.tabMode = nextMode;
      desc.renderFromRaw(true);
      renderBarSettingsModal();
      showSmartToast(nextMode === 'renko' ? ('🧱 ' + desc.label + ' · रेंको चार्ट') : ('🕯 ' + desc.label + ' · कैंडल चार्ट'));
    };


    window.bsApplyRenkoSt = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      var pEl = document.getElementById('bsStPerInp');
      var mEl = document.getElementById('bsStMultInp');
      var _pRaw100 = Number(pEl ? pEl.value : 1);
      var _mRaw100 = Number(mEl ? mEl.value : 1);
      rCfg.stPeriod = isFinite(_pRaw100) ? Math.max(1, Math.min(500, Math.round(_pRaw100))) : 1;
      rCfg.stMult = isFinite(_mRaw100) ? Math.max(0, Math.min(50, _mRaw100)) : 1.0;
      if (typeof st100State !== 'undefined') {
        st100State.period = rCfg.stPeriod;
        st100State.multiplier = rCfg.stMult;
        st100State.cacheKey = '';
        st100State.fastBaseKey = '';
        if (typeof saveSt100State === 'function') saveSt100State();
      }
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      if (typeof refreshAllPanesForSt100 === 'function') refreshAllPanesForSt100();
      renderBarSettingsModal();
      showSmartToast('⚡ सुपरट्रेंड सेट: (' + rCfg.stPeriod + ', ' + rCfg.stMult + ')');
    };

    window.v100SaveBarSettingsAndAutoSync = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var isRnk = (barSettingsCtx.tabMode === 'renko');
      var rCfg = desc.getRenkoCfg();

      if (isRnk) {
        if (rCfg.renkoMethod === 'atr') {
          var elA = document.getElementById('bsAtrLenInp');
          if (elA && isFinite(Number(elA.value))) rCfg.atrLength = Math.max(1, Math.min(200, Math.round(Number(elA.value))));
        } else {
          var elB = document.getElementById('bsBoxSizeInp');
          if (elB && isFinite(Number(elB.value)) && Number(elB.value) > 0) rCfg.boxSize = Math.max(0.1, Number(elB.value));
        }
        var pEl = document.getElementById('bsStPerInp');
        var mEl = document.getElementById('bsStMultInp');
        if (pEl && isFinite(Number(pEl.value))) rCfg.stPeriod = Math.max(1, Math.min(500, Math.round(Number(pEl.value))));
        if (mEl && isFinite(Number(mEl.value))) rCfg.stMult = Math.max(0, Math.min(50, Number(mEl.value)));
        if (typeof st100State !== 'undefined') {
          st100State.period = rCfg.stPeriod;
          st100State.multiplier = rCfg.stMult;
          st100State.cacheKey = '';
          st100State.fastBaseKey = '';
          if (typeof saveSt100State === 'function') saveSt100State();
        }
        desc.setMode('renko');
      } else {
        desc.setMode('candles');
      }

      if (desc.isMain && typeof saveChartTypeState === 'function') saveChartTypeState();
      desc.renderFromRaw(true);
      if (typeof refreshAllPanesForSt100 === 'function') refreshAllPanesForSt100();
      if (typeof closeBarSettingsModal === 'function') closeBarSettingsModal();

      /* STRICT REAL-DELTA-ONLY AUTO-SYNC TO MUMBAI VPS LIVE TRADING! */
      if (window.__DSM_APP_MODE === 'real' && desc.isMain) {
        var activeMode = (chartTypeState && chartTypeState.type === 'renko') ? 'renko' : 'candles';
        var coinNow = (String(currentSym || 'ETHUSD').toUpperCase().indexOf('BTC') !== -1) ? 'BTC' : 'ETH';
        var tfNow = String(currentTf || '1h');
        var patch = {
          coin: coinNow,
          tf: tfNow,
          chart_type: activeMode,
          renko_style: (rCfg.renkoStyle === 'original') ? 'original' : 'engulfing',
          renko_close_mode: (rCfg.closeMode === 'tf_close') ? 'tf_close' : 'box_close',
          renko_method: (rCfg.renkoMethod === 'atr') ? 'atr' : 'traditional',
          renko_box_size: Math.max(0.1, Number(rCfg.boxSize || 10)),
          renko_atr_len: Math.max(1, Math.round(Number(rCfg.atrLength || 14))),
          st_period: (typeof st100State !== 'undefined' && st100State.period) ? Number(st100State.period) : 1,
          st_mult: (typeof st100State !== 'undefined' && st100State.multiplier !== undefined) ? Number(st100State.multiplier) : 1.0
        };
        if (typeof window.v100PushRenkoConfigToVps === 'function') {
          window.v100PushRenkoConfigToVps(patch);
        }
      } else {
        showSmartToast(isRnk ? '✅ रेंको सेटिंग केवल इस मोड में सेव हो गई (रियल डेल्टा अछूता)' : '✅ कैंडल सेटिंग सेव हो गई');
      }
    };

    window.bsQuickRenkoSt = function(pVal, mVal, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.stPeriod = pVal;
      rCfg.stMult = mVal;
      if (typeof st100State !== 'undefined') {
        st100State.period = pVal;
        st100State.multiplier = mVal;
        st100State.cacheKey = '';
        st100State.fastBaseKey = '';
        if (typeof saveSt100State === 'function') saveSt100State();
      }
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      if (typeof refreshAllPanesForSt100 === 'function') refreshAllPanesForSt100();
      renderBarSettingsModal();
      showSmartToast('⚡ सुपरट्रेंड सेट: (' + pVal + ', ' + mVal + ')');
    };

    /* Exact Wilder RMA SuperTrend Engine for 1h Original Renko Bricks (Shared by Chart + Live Auto-Bot + Replay Auto-Bot!) */
    /* v46 Unified Renko Advance Engulfing + SuperTrend Engine (100% synced with Chart Indicator!) */
    function dsmComputeRenkoSuperTrend(renkoBars, periodArg, multArg) {
      if (!renkoBars || renkoBars.length < 2) return [];
      var period = Math.max(2, Math.min(200, Math.round(Number(periodArg) || 10)));
      var mult = Math.max(0.5, Math.min(10, Number(multArg) || 2.0));
      if (typeof computeSupertrend100_1 === 'function') {
        return computeSupertrend100_1(renkoBars, currentSym, period, mult);
      }
      return [];
    }

    /* v43 DSM AI Original SuperTrend (10, 2) Closed-Brick Entry & Opposite-Close Exit Engine:
       - Uses exact same SuperTrend (10, 2) as the Chart!
       - Strips any unfinished moving tick candle (`isLiveForming`) so entries & exits fire STRICTLY on CLOSED bricks!
       - BUY Signal + Closed Green Brick ABOVE SuperTrend (10, 2) -> Exit Short & Enter BUY (Long)!
       - SELL Signal + Closed Red Brick BELOW SuperTrend (10, 2)  -> Exit Long & Enter SELL (Short)! */
    function dsmEval1hRenkoSuperTrendSignal(symId, rawBarsIn, tfIdOverride) {
      if (!rawBarsIn || rawBarsIn.length < 12) return null;
      var symObj = SYMBOLS[symId] || getSymObj(symId);
      var rCfg = chartTypeState;
      var stPer = Math.max(2, Math.min(200, Math.round(Number((typeof st100State !== 'undefined' && st100State.period) || rCfg.stPeriod || 10))));
      var stMult = Math.max(0.5, Math.min(10, Number((typeof st100State !== 'undefined' && st100State.multiplier) || rCfg.stMult || 2.0)));
      var useTfId = tfIdOverride || '1h';
      var tfObjUse = TF_MAP[useTfId] || TF_MAP['1h'] || { id: '1h', sec: 3600 };

      /* Clone tail with live WebSocket price so completed Renko boxes reflect exact real-time market */
      var workBars = rawBarsIn.slice();
      var livePx = (symObj && isFinite(symObj.price) && symObj.price > 0) ? Number(symObj.price) : 0;
      if (livePx > 0 && workBars.length) {
        var nowSec = Math.floor(Date.now() / 1000);
        var curBarStart = getBarStart(nowSec, tfObjUse);
        var lastRawB = workBars[workBars.length - 1];
        if (curBarStart > lastRawB.time) {
          workBars.push({
            time: curBarStart,
            open: lastRawB.close,
            high: Math.max(lastRawB.close, livePx),
            low: Math.min(lastRawB.close, livePx),
            close: livePx,
            volume: 100
          });
        } else {
          workBars[workBars.length - 1] = {
            time: lastRawB.time,
            open: lastRawB.open,
            high: Math.max(lastRawB.high, livePx),
            low: Math.min(lastRawB.low, livePx),
            close: livePx,
            volume: lastRawB.volume || 100
          };
        }
      }

      /* Build Renko bricks & EXCLUDE the unfinished live-moving tick candle (`isLiveForming`) -> Strictly CLOSED bricks! */
      var allRnk = dsmBuildOriginalRenkoFor(workBars, symObj, Object.assign({}, rCfg), null, null, tfObjUse);
      var closedRnk = [];
      for (var ci = 0; ci < allRnk.length; ci++) {
        if (!allRnk[ci].isLiveForming) closedRnk.push(allRnk[ci]);
      }
      if (closedRnk.length < Math.max(6, Math.min(stPer + 2, 16))) return null;

      var stArr = dsmComputeRenkoSuperTrend(closedRnk, stPer, stMult);
      if (!stArr || stArr.length < 2) return null;

      var last = stArr[stArr.length - 1];
      var isClosedGrnBuy = (last.dir === 1 && last.close > last.open && last.close >= last.val);
      var isClosedRedSell = (last.dir === -1 && last.close < last.open && last.close <= last.val);
      var boxDesc = (rCfg.renkoMethod === 'atr') ? ('ATR ' + rCfg.atrLength) : ('ट्रेडिशनल ' + rCfg.boxSize);
      var engBuyLbl = last.isBullEng ? 'बुलिश एंगल्फिंग रिवर्सल बाय' : ('सुपरट्रेंड (' + stPer + ',' + stMult + ') बाय क्लोज़');
      var engSellLbl = last.isBearEng ? 'बेयरिश एंगल्फिंग टॉप सेल' : ('सुपरट्रेंड (' + stPer + ',' + stMult + ') सेल क्लोज़');

      if (isClosedGrnBuy) {
        return {
          stratId: 'st1001',
          side: 'long',
          isStFlip: true,
          barTime: last.time,
          origTime: last.origTime,
          entryPx: livePx > 0 ? livePx : last.close,
          brickClosePx: last.close,
          stVal: last.val,
          signalTf: useTfId,
          reason: '🤖 डीएसएम एआई · ' + useTfId + ' रेंको (' + boxDesc + ') · ' + engBuyLbl + ' @ $' + fmtPrice(last.close, symId, false)
        };
      }
      if (isClosedRedSell) {
        return {
          stratId: 'st1001',
          side: 'short',
          isStFlip: true,
          barTime: last.time,
          origTime: last.origTime,
          entryPx: livePx > 0 ? livePx : last.close,
          brickClosePx: last.close,
          stVal: last.val,
          signalTf: useTfId,
          reason: '🤖 डीएसएम एआई · ' + useTfId + ' रेंको (' + boxDesc + ') · ' + engSellLbl + ' @ $' + fmtPrice(last.close, symId, false)
        };
      }
      return null;
    }

    window.bsResetDefaults = function(kind, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      if (kind === 'renko') {
        Object.assign(desc.getRenkoCfg(), dsmDefaultRenkoCfg());
        desc.setMode('renko');
      } else {
        Object.assign(desc.getCandleCfg(), dsmDefaultCandleCfg());
        desc.setMode('candle');
      }
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(true);
      renderBarSettingsModal();
      showSmartToast('↺ ' + desc.label + ' डिफ़ॉल्ट सेटिंग लागू');
    };

    window.toggleTfMenu = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var next = !tfMenuOpen;
      closeAllPopovers();
      tfMenuOpen = next;
      elTfPopover.classList.toggle('open', tfMenuOpen);
      elTfBtn.classList.toggle('active', tfMenuOpen);
    };

    window.toggleDrawMenu = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var next = !drawMenuOpen;
      closeAllPopovers();
      drawMenuOpen = next;
      if (drawMenuOpen) renderDrawMenu();
      elDrawPopover.classList.toggle('open', drawMenuOpen);
      elDrawBtn.classList.toggle('active', drawMenuOpen || aimMode === 'place');
    };

    window.toggleSymMenu = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var next = !symMenuOpen;
      closeAllPopovers();
      symMenuOpen = next;
      if (symMenuOpen) renderSymMenu();
      elSymPopover.classList.toggle('open', symMenuOpen);
      elSymTriggerBtn.classList.toggle('open', symMenuOpen);
    };

    window.toggleFav = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      favMap[currentSym] = !favMap[currentSym];
      try { window.__dsmLS.setItem('dsm_clean_fav_v1', JSON.stringify(favMap)); } catch (e) {}
      elHudStarBtn.classList.toggle('fav', !!favMap[currentSym]);
    };

    window.pickDrawTool = function(toolId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      aimTargetPaneUid = (focusedPaneIdx > 0 && extraPanes[focusedPaneIdx - 1]) ? extraPanes[focusedPaneIdx - 1].uid : null;
      selTargetPaneUid = aimTargetPaneUid;
      withTargetPane(aimTargetPaneUid, function() { startPlaceTool(toolId); });
    };

    window.toggleMagnet = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (snapMode === 'p1') snapMode = 'all';
      else if (snapMode === 'all') snapMode = 'off';
      else snapMode = 'p1';
      try { window.__dsmLS.setItem('dsm_clean_snap_v1', snapMode); } catch (e) {}
      if (xh.visible && aimMode === 'place') setXhRaw(xh.rawX, xh.rawY);
      updateAimUi();
    };

    window.clearAllDrawings = function(ev) {
      var focUid = (focusedPaneIdx > 0 && extraPanes[focusedPaneIdx - 1]) ? extraPanes[focusedPaneIdx - 1].uid : null;
      withTargetPane(focUid, function() { clearAllDrawingsInner(ev); });
    };
    function clearAllDrawingsInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      drawingsBySym[currentSym] = [];
      if (typeof v75ClearPencilSilent === 'function') v75ClearPencilSilent();
      selectedId = null;
      activePosId = null;
      aimMode = null;
      closeAutoStratPop();
      xh.visible = false;
      xh.snapKind = null;
      elFloatBar.classList.remove('open');
      closeDrawSettings();
      closeAllPopovers();
      saveDrawings();
      updateAimUi();
      renderDrawings();
      updatePosDock();
    };

    var lastPinTs = 0;

    window.confirmAimPoint = function(ev) {
      withTargetPane(aimTargetPaneUid, function() { confirmAimPointInner(ev); });
    };
    function confirmAimPointInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (aimMode === 'edit') {
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
        finishAimEdit(true);
        return;
      }
      if (aimMode !== 'place' || !activeToolId) return;
      var nowTs = Date.now();
      if (nowTs - lastPinTs < 180) return;
      lastPinTs = nowTs;

      var tool = TOOL_MAP[activeToolId];
      /* Use exact snapped candle time & exact Low/High price when snapped */
      var pt = {
        t: xh.snapCandleTime ? xh.snapCandleTime : xToTime(xh.x),
        p: (xh.snapPrice !== null && isFinite(xh.snapPrice)) ? xh.snapPrice : yToPrice(xh.y)
      };

      /* Prevent accidental double-tap on exact same spot for point 2+ */
      if (draftPoints.length > 0) {
        var prevP = draftPoints[draftPoints.length - 1];
        var prevX = timeToX(prevP.t), prevY = priceToY(prevP.p);
        if (prevX !== null && prevY !== null && Math.hypot(xh.x - prevX, xh.y - prevY) < 4) {
          return;
        }
      }

      draftPoints.push(pt);
      if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }

      if (draftPoints.length >= tool.pts) {
        if (activeToolId === 'mlong' || activeToolId === 'mshort') {
          var newMeas = createManualMeasurePosition(activeToolId, pt);
          aimMode = null;
          activeToolId = null;
          draftPoints = [];
          xh.visible = false;
          xh.snapKind = null;
          xh.snapCandleTime = null;
          xh.snapPrice = null;
          updateAimUi();
          renderDrawings();
          if (newMeas) {
            selectedId = newMeas.id;
            positionFloatBar(true);
            showSmartToast((activeToolId === 'mlong' ? '📏 नाप Long' : '📏 नाप Short') + ' तैयार · एंट्री/TP/SL को उंगली से कहीं भी स्लाइड करें');
          }
          return;
        }
        if (activeToolId === 'longpos' || activeToolId === 'shortpos') {
          var newPos = createSmartPosition(activeToolId, pt);
          aimMode = null;
          activeToolId = null;
          draftPoints = [];
          xh.visible = false;
          xh.snapKind = null;
          xh.snapCandleTime = null;
          xh.snapPrice = null;
          updateAimUi();
          renderDrawings();
          updatePosDock();
          if (newPos) positionFloatBar(true);
          return;
        }
        var newD = {
          id: 'D' + Date.now() + Math.floor(Math.random() * 999),
          type: activeToolId,
          pts: draftPoints.slice(),
          color: '#FFE047',
          width: 2,
          style: 'solid',
          opacity: 1,
          locked: false,
          extLeft: activeToolId === 'ext',
          extRight: activeToolId === 'ray' || activeToolId === 'ext',
          showPrice: activeToolId === 'hline' || activeToolId === 'hray',
          label: ''
        };
        if ((newD.type === 'trend' || newD.type === 'ray' || newD.type === 'ext') && newD.pts.length >= 2) {
          newD.extLeft = false;
          newD.extRight = false;
          if (newD.pts.length >= 3 && typeof dsmProjectPointOnTrendRay === 'function') {
            newD.pts[2] = dsmProjectPointOnTrendRay(newD.pts[0], newD.pts[1], newD.pts[2]);
          } else if (newD.pts.length === 2) {
            newD.pts.push({ t: newD.pts[1].t, p: newD.pts[1].p });
          }
          if (typeof dsmClassifyTrendline === 'function') {
            newD.color = dsmClassifyTrendline(newD.pts[0], newD.pts[1]).color;
          }
        }
        getDrawings().push(newD);
        saveDrawings();
        selectedId = newD.id;
        aimMode = null;
        activeToolId = null;
        draftPoints = [];
        xh.visible = false;
        xh.snapKind = null;
        xh.snapCandleTime = null;
        xh.snapPrice = null;
        updateAimUi();
        renderDrawings();
        positionFloatBar(true);
      } else {
        /* Point 1 locked! Reset raw anchor to exact P1 & release snap so Point 2 glides smoothly & freely anywhere */
        xh.rawX = xh.x;
        xh.rawY = xh.y;
        xh.snapKind = null;
        xh.snapCandleTime = null;
        xh.snapPrice = null;
        updateAimUi();
      }
    };

    window.cancelAimMode = function(ev) {
      withTargetPane(aimTargetPaneUid, function() { cancelAimModeInner(ev); });
    };
    function cancelAimModeInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var wasEdit = aimMode === 'edit';
      aimMode = null;
      activeToolId = null;
      draftPoints = [];
      xh.visible = false;
      if (wasEdit) saveDrawings();
      updateAimUi();
      renderDrawings();
      if (wasEdit && selectedId) positionFloatBar();
    };

    window.cycleEditTarget = function(ev) {
      withTargetPane(aimTargetPaneUid, function() { cycleEditTargetInner(ev); });
    };
    function cycleEditTargetInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing();
      if (!d || d.pts.length <= 1) return;
      if (d.type === 'longpos' || d.type === 'shortpos') {
        if (editTarget === 3) editTarget = 1;
        else if (editTarget === 1) editTarget = 2;
        else editTarget = 3;
        enterEditCrosshairFor(editTarget);
        return;
      }
      if (editTarget === 'all') editTarget = 0;
      else if (editTarget + 1 < d.pts.length) editTarget = editTarget + 1;
      else editTarget = 'all';
      enterEditCrosshairFor(editTarget);
    };

    window.enterSelectedCrosshair = function(ev) {
      aimTargetPaneUid = selTargetPaneUid;
      withTargetPane(selTargetPaneUid, function() { enterSelectedCrosshairInner(ev); });
    };
    function enterSelectedCrosshairInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing();
      if (!d || d.locked) return;
      if (d.type === 'longpos' || d.type === 'shortpos') {
        enterEditCrosshairFor(3);
      } else {
        enterEditCrosshairFor('all');
      }
    };

    window.nudgePosWidth = function(deltaBars, ev) {
      withTargetPane(selTargetPaneUid, function() { nudgePosWidthInner(deltaBars, ev); });
    };
    function nudgePosWidthInner(deltaBars, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing() || getActivePosition();
      if (!d || (d.type !== 'longpos' && d.type !== 'shortpos') || d.locked) return;
      var tfSec = getTfObj().sec || 300;
      var curBars = Math.max(2, Math.round((d.pts[1].t - d.pts[0].t) / tfSec));
      var nextBars = Math.max(2, curBars + deltaBars);
      d.pts[1].t = d.pts[0].t + nextBars * tfSec;
      saveDrawings();
      renderDrawings();
      positionFloatBar();
      if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
      showSmartToast('↔ Box Width: ' + nextBars + ' candles');
    };

    window.togglePosEntryLock = function(ev) {
      withTargetPane(selTargetPaneUid, function() { togglePosEntryLockInner(ev); });
    };
    function togglePosEntryLockInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing() || getActivePosition();
      if (!d || (d.type !== 'longpos' && d.type !== 'shortpos')) return;
      d.entryLocked = !isPosEntryLocked(d);
      saveDrawings();
      renderDrawings();
      if (settingsOpen) renderSettingsPanel();
      showSmartToast(d.entryLocked ? '🔒 एंट्री वहीं पर लॉक हो गई' : '🔓 एंट्री अनलॉक — अब स्लाइड कर सकते हैं');
    };

    window.toggleSelectedLock = function(ev) {
      withTargetPane(selTargetPaneUid, function() { toggleSelectedLockInner(ev); });
    };
    function toggleSelectedLockInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing();
      if (!d) return;
      d.locked = !d.locked;
      saveDrawings();
      renderDrawings();
      positionFloatBar(true);
    };

    window.deleteSelectedDrawing = function(ev) {
      withTargetPane(selTargetPaneUid, function() { deleteSelectedDrawingInner(ev); });
    };
    function deleteSelectedDrawingInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!selectedId) return;
      var list = getDrawings();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === selectedId) { list.splice(i, 1); break; }
      }
      if (activePosId === selectedId) activePosId = null;
      selectedId = null;
      elFloatBar.classList.remove('open');
      closeDrawSettings();
      saveDrawings();
      renderDrawings();
      updatePosDock();
    };

    window.toggleDrawSettings = function(ev) {
      withTargetPane(selTargetPaneUid, function() { toggleDrawSettingsInner(ev); });
    };
    function toggleDrawSettingsInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing();
      if (!d) return;
      settingsOpen = !settingsOpen;
      if (settingsOpen) {
        renderSettingsPanel();
        elSettingsPop.classList.add('open');
        positionFloatBar();
      } else {
        closeDrawSettings();
      }
    };

    function closeDrawSettings(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      settingsOpen = false;
      elSettingsPop.classList.remove('open');
      elFltSetBtn.classList.remove('active');
    }
    window.closeDrawSettings = closeDrawSettings;

    window.updateSelProp = function(key, val) {
      withTargetPane(selTargetPaneUid, function() { updateSelPropInner(key, val); });
    };
    function updateSelPropInner(key, val) {
      var d = getSelectedDrawing();
      if (!d) return;
      d[key] = val;
      saveDrawings();
      renderDrawings();
      if (key !== 'label') renderSettingsPanel();
    };

    window.updateSelOpacity = function(val) {
      withTargetPane(selTargetPaneUid, function() { updateSelOpacityInner(val); });
    };
    function updateSelOpacityInner(val) {
      var d = getSelectedDrawing();
      if (!d) return;
      var pct = Math.max(20, Math.min(100, Number(val) || 100));
      d.opacity = pct / 100;
      var el = document.getElementById('opValTxt');
      if (el) el.textContent = pct + '%';
      saveDrawings();
      renderDrawings();
    };

    window.toggleSelBool = function(key) {
      withTargetPane(selTargetPaneUid, function() { toggleSelBoolInner(key); });
    };
    function toggleSelBoolInner(key) {
      var d = getSelectedDrawing();
      if (!d) return;
      d[key] = !d[key];
      saveDrawings();
      renderDrawings();
      renderSettingsPanel();
    };

    window.updateSelPrice = function(idx, val) {
      withTargetPane(selTargetPaneUid, function() { updateSelPriceInner(idx, val); });
    };
    function updateSelPriceInner(idx, val) {
      var d = getSelectedDrawing();
      var num = Number(val);
      if (!d || !d.pts[idx] || !isFinite(num) || num <= 0) return;
      d.pts[idx].p = num;
      saveDrawings();
      renderDrawings();
      updatePosDock();
      positionFloatBar();
    };

    window.updatePosParam = function(key, val) {
      withTargetPane(selTargetPaneUid, function() { updatePosParamInner(key, val); });
    };
    function updatePosParamInner(key, val) {
      var d = getSelectedDrawing() || getActivePosition();
      if (!d || (d.type !== 'longpos' && d.type !== 'shortpos')) return;
      var num = Number(val);
      if (!isFinite(num) || num <= 0) return;
      if (key === 'marginInr') {
        posCfg.marginInr = Math.max(20, num);
        d.marginInr = posCfg.marginInr;
      } else if (key === 'leverage') {
        posCfg.leverage = Math.max(1, Math.min(DELTA_MAX_LEV, num));
        d.leverage = posCfg.leverage;
      }
      var c = calcLotsFor(d.pts[0].p, d.marginInr, d.leverage, currentSym);
      d.marginUsd = c.marginUsd;
      d.lots = c.lots;
      d.liqPx = calcIsolatedLiqPx(d.pts[0].p, d.leverage, d.type === 'longpos', currentSym);
      try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}
      saveDrawings();
      updateCfgPreview();
      renderDrawings();
      updatePosDock();
      if (settingsOpen) renderSettingsPanel();
    };

    window.selectSym = function(symId, forceMain) {
      stopInspectMode();
      if (!SYMBOLS[symId]) return;
      closeAllPopovers();
      if (!forceMain && typeof multiLayout !== 'undefined' && multiLayout !== '1' && focusedPaneIdx > 0 && extraPanes[focusedPaneIdx - 1]) {
        var isO = !!(SYMBOLS[symId] && SYMBOLS[symId].isOpt);
        setExtraPaneSymbol(focusedPaneIdx - 1, symId, isO, isO ? SYMBOLS[symId].optMeta : null);
        syncChartTypeUi();
        showSmartToast('📌 पैन ' + (focusedPaneIdx + 1) + ' · ' + symId);
        return;
      }
      if (replayState.active) exitReplayModeSilently();
      if (symId === currentSym) return;
      currentSym = symId;
      if (!SYMBOLS[currentSym].isOpt) { try { window.__dsmLS.setItem('dsm_clean_sym_v1', currentSym); } catch (e) {} }
      candles = [];
      supertrendCache = [];
      isHovering = false;
      selectedId = null;
      activePosId = null;
      aimMode = null;
      closeAutoStratPop();
      xh.visible = false;
      elFloatBar.classList.remove('open');
      closeDrawSettings();
      updateAimUi();
      if (typeof syncOiUi === 'function') syncOiUi();
      updateHudTop();
      if (typeof syncAutoTradeChrome === 'function') syncAutoTradeChrome();
      renderSymMenu();
      updateDrawCountUi();
      if (candleSeries) {
        var dec = getSymObj().dec;
        var pf = { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 };
        candleSeries.applyOptions({ priceFormat: pf });
        if (st100Series) st100Series.applyOptions({ priceFormat: pf });
      }
      loadDeltaCandles();
      subscribeWsForCurrent();
    };

    window.selectTf = function(tfId, forceMain) {
      stopInspectMode();
      if (!TF_MAP[tfId]) return;
      if (!forceMain && typeof multiLayout !== 'undefined' && multiLayout !== '1' && focusedPaneIdx > 0 && extraPanes[focusedPaneIdx - 1]) {
        var epT = extraPanes[focusedPaneIdx - 1];
        epT.tf = tfId;
        var selT = document.getElementById('mcTfSel_' + epT.uid);
        if (selT) selT.value = tfId;
        if (epT.chart) {
          epT.chart.applyOptions({
            timeScale: {
              timeVisible: (TF_MAP[tfId] ? TF_MAP[tfId].intraday : true),
              secondsVisible: !!(TF_MAP[tfId] && TF_MAP[tfId].sec < 60),
              tickMarkFormatter: function(time, tickMarkType) { return dsmFmtIstAxisTick(time, tickMarkType, epT.tf, epT.renkoOrigTimeMap, epT.chartType === 'renko'); }
            }
          });
        }
        loadExtraPaneCandles(epT);
        closeAllPopovers();
        renderTfMenu();
        syncChartTypeUi();
        showSmartToast('⏱ पैन ' + (focusedPaneIdx + 1) + ' · ' + tfId);
        return;
      }
      if (replayState.active) {
        pauseReplayTimer();
        replayState.wasPlayingBeforeTf = (replayState.phase === 'playing');
        replayState.pendingTfSync = true;
        if (candles.length) replayState.simTime = candles[candles.length - 1].time;
      }
      currentTf = tfId;
      try { window.__dsmLS.setItem('dsm_clean_tf_v1', currentTf); } catch (e) {}
      renderTfMenu();
      updateHudTop();
      closeAllPopovers();

      if (lwChart) {
        lwChart.applyOptions({
          timeScale: {
            timeVisible: getTfObj().intraday,
            secondsVisible: !!(getTfObj() && getTfObj().sec < 60),
            tickMarkFormatter: function(time, tickMarkType) { return dsmFmtIstAxisTick(time, tickMarkType); }
          }
        });
      }
      loadDeltaCandles();
      subscribeWsForCurrent();
      /* v110 Auto-Sync Selected Timeframe (including 5s!) to Mumbai VPS when in Real Delta mode */
      if (window.__DSM_APP_MODE === 'real' && typeof brokerState !== 'undefined' && brokerState && brokerState.url && typeof brokerFetch === 'function') {
        try {
          if (window.dsmMasterCfg) window.dsmMasterCfg.tf = tfId;
          brokerFetch('/api/master-config', 'POST', { config: { tf: tfId } }).then(function(j) {
            if (j && j.ok && typeof syncBrokerNow === 'function') setTimeout(function() { syncBrokerNow(false); }, 600);
          }).catch(function() {});
        } catch (_eTfSync) {}
      }
    };

    /* ================= LIVE PRICE OVERLAY & CHART ENGINE ================= */
    function updateLiveOverlay() {
      if (!candles.length) return;

      var last = candles[candles.length - 1];
      var isUp = last.close >= last.open;
      var nowSec = Math.floor(Date.now() / 1000);
      var tfObj = getTfObj();
      var remain = (replayState.active && replayState.phase !== 'cut')
        ? replayState.remainSec
        : (getBarEnd(nowSec, tfObj) - nowSec);

      var isCurPaneRnk = activeCtxPaneUid
        ? (function() { var _epU = getExtraPaneByUid(activeCtxPaneUid); return !!(_epU && _epU.chartType === 'renko'); })()
        : isMainRenkoMode();
      var curPaneLivePx = activeCtxPaneUid
        ? (function() { var _epU = getExtraPaneByUid(activeCtxPaneUid); return (_epU && isFinite(_epU.livePx) && _epU.livePx > 0) ? _epU.livePx : 0; })()
        : ((getSymObj().price > 0) ? getSymObj().price : 0);
      var liveShowPx = (isCurPaneRnk && curPaneLivePx > 0) ? curPaneLivePx : last.close;
      elPrice.textContent = fmtPrice(liveShowPx, currentSym, false);
      elTimer.textContent = fmtCountdown(remain);
      elTag.classList.toggle('up', isUp);
      elTag.classList.toggle('dn', !isUp);

      if (lwChart && candleSeries) {
        var y = candleSeries.priceToCoordinate(liveShowPx);
        var boxH = elStage.clientHeight || 400;
        var axisW = getAxisWidth();
        if (y !== null && isFinite(y)) {
          var clampedY = Math.max(18, Math.min(boxH - 38, y));
          elTag.style.width = axisW + 'px';
          elTag.style.top = clampedY + 'px';
          elTag.style.display = 'block';

          elLine.style.right = axisW + 'px';
          elLine.style.top = clampedY + 'px';
          elLine.style.borderTopColor = isUp ? 'rgba(0, 255, 170, 0.95)' : 'rgba(255, 51, 85, 0.95)';
          elLine.style.display = 'block';
        }
      }
    }

    function candleToVolBar(b) {
      var isBull = Number(b.close) >= Number(b.open);
      var rawV = Number(b.volume || 0);
      var val = (isFinite(rawV) && rawV > 0)
        ? rawV
        : Math.max(1, Number((Math.abs(b.high - b.low) * 18 + Math.abs(b.close - b.open) * 32 + 2).toFixed(2)));
      return {
        time: b.time,
        value: val,
        color: (b && b.isRenkoForming) ? (isBull ? 'rgba(0, 245, 160, 0.24)' : 'rgba(255, 51, 85, 0.24)') : (isBull ? 'rgba(0, 245, 160, 0.50)' : 'rgba(255, 51, 85, 0.50)')
      };
    }

    function syncMainVolumeAll() {
      if (volumeSeries && candles.length) {
        try { volumeSeries.setData(candles.map(candleToVolBar)); } catch (e) {}
      }
      if (typeof syncNativeSt100All === 'function' && st100Series && candles.length) {
        syncNativeSt100All(candles, currentSym, st100HaloSeries, st100Series, true);
      }
    }

    function syncMainVolumeBar(b) {
      if (volumeSeries && b) {
        try { volumeSeries.update(candleToVolBar(b)); } catch (e) {}
      }
      if (typeof syncNativeSt100Tick === 'function' && st100Series && candles.length) {
        syncNativeSt100Tick(candles, currentSym, st100HaloSeries, st100Series, true);
      }
    }

    function initChart() {
      var box = document.getElementById('lwChart');
      if (!box || !window.LightweightCharts) return false;
      if (lwChart) return true;

      var dec = getSymObj().dec;
      lwChart = LightweightCharts.createChart(box, {
        width: box.clientWidth || window.innerWidth,
        height: box.clientHeight || window.innerHeight,
        layout: {
          background: { type: 'solid', color: '#000000' },
          textColor: '#FFFFFF',
          fontSize: 11,
          attributionLogo: false,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        },
        grid: {
          vertLines: { visible: false },
          horzLines: { visible: false }
        },
        crosshair: {
          mode: LightweightCharts.CrosshairMode.Hidden,
          vertLine: { visible: false, labelVisible: false },
          horzLine: { visible: false, labelVisible: false }
        },
        rightPriceScale: {
          autoScale: true,
          borderColor: '#4A556E',
          textColor: '#FFFFFF',
          minimumWidth: 74,
          scaleMargins: { top: 0.12, bottom: 0.22 }
        },
        timeScale: {
          borderColor: '#4A556E',
          timeVisible: getTfObj().intraday,
          secondsVisible: !!(getTfObj() && getTfObj().sec < 60),
          rightOffset: 10,
          barSpacing: 9,
          tickMarkFormatter: function(time, tickMarkType) { return dsmFmtIstAxisTick(time, tickMarkType); }
        },
        localization: {
          timeFormatter: function(ts) { return fmtIstTime(dsmResolveOrigTime(ts)); }
        }
      });

      candleSeries = lwChart.addCandlestickSeries({
        upColor: '#00FFAA',
        downColor: '#FF2E54',
        borderUpColor: '#00FFAA',
        borderDownColor: '#FF3B5C',
        wickUpColor: '#00FFAA',
        wickDownColor: '#FF4769',
        lastValueVisible: false,
        priceLineVisible: false,
        priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 },
        autoscaleInfoProvider: function(orig) {
          var res = orig();
          var sNow = getSymObj();
          if (res && res.priceRange && sNow && sNow.isOpt) {
            res.priceRange.minValue = Math.max(0.1, res.priceRange.minValue);
          }
          return res;
        }
      });

      volumeSeries = lwChart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: 'vol',
        lastValueVisible: false,
        priceLineVisible: false
      });
      lwChart.priceScale('vol').applyOptions({
        scaleMargins: { top: 0.80, bottom: 0 }
      });

      /* Native LightweightCharts Supertrend (100, 1) — 0ms Lag, 0px Drift on Fast Pan/Zoom/Vertical Drag! */
      st100HaloSeries = lwChart.addLineSeries({
        color: '#000000',
        lineWidth: 4,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
        autoscaleInfoProvider: function() { return null; }
      });
      st100Series = lwChart.addLineSeries({
        color: '#00FF66',
        lineWidth: 3,
        title: '',
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
        priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 },
        autoscaleInfoProvider: function() { return null; }
      });

      lwChart.timeScale().subscribeVisibleLogicalRangeChange(function() {
        scheduleMainRender();
      });

      lwChart.subscribeCrosshairMove(function(param) {
        if (!param || !param.time || !param.seriesData) {
          isHovering = false;
          if (candles.length) updateHudCandle(candles[candles.length - 1]);
          return;
        }
        var d = param.seriesData.get(candleSeries);
        if (d && d.open !== undefined) {
          isHovering = true;
          updateHudCandle(d);
        }
      });


      return true;
    }

    function drawFallback() {
      var cv = document.getElementById('fallbackCanvas');
      if (!cv || !candles.length) return;
      cv.style.display = 'block';
      var b = getPlotBounds();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = b.w * dpr; cv.height = b.h * dpr;
      var ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, b.w, b.h);

      var slice = candles.slice(-70);
      var lo = Infinity, hi = -Infinity;
      for (var i = 0; i < slice.length; i++) {
        if (slice[i].low < lo) lo = slice[i].low;
        if (slice[i].high > hi) hi = slice[i].high;
      }
      var rng = hi - lo || 1, step = b.plotW / slice.length;
      function p2y(p) { return 48 + ((hi - p) / rng) * (b.plotH - 68); }

      var maxVolFb = 1;
      for (var vi = 0; vi < slice.length; vi++) {
        var vv = candleToVolBar(slice[vi]).value;
        if (vv > maxVolFb) maxVolFb = vv;
      }
      var volMaxH = Math.max(24, b.plotH * 0.18);
      for (var vj = 0; vj < slice.length; vj++) {
        var vc = slice[vj], vx = vj * step + step / 2;
        var vbar = candleToVolBar(vc);
        var vh = Math.max(2, (vbar.value / maxVolFb) * volMaxH);
        ctx.fillStyle = vbar.color;
        ctx.fillRect(vx - step * 0.34, b.plotH - vh, Math.max(2, step * 0.68), vh);
      }

      for (var j = 0; j < slice.length; j++) {
        var c = slice[j], x = j * step + step / 2;
        var col = c.close >= c.open ? '#00F5A0' : '#FF3355';
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x, p2y(c.high)); ctx.lineTo(x, p2y(c.low)); ctx.stroke();
        var yo = p2y(c.open), yc = p2y(c.close);
        ctx.fillRect(x - step * 0.34, Math.min(yo, yc), Math.max(2, step * 0.68), Math.max(1.5, Math.abs(yc - yo)));
      }

      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 10.5px monospace';
      for (var g = 0; g <= 5; g++) {
        var gp = hi - (rng / 5) * g;
        ctx.fillText(fmtPrice(gp, currentSym, false), b.plotW + 6, p2y(gp) + 3);
      }

      var last = slice[slice.length - 1];
      var ly = Math.max(18, Math.min(b.plotH - 18, p2y(last.close)));
      elTag.style.width = b.axisW + 'px';
      elTag.style.top = ly + 'px';
      elTag.style.display = 'block';
      elLine.style.right = b.axisW + 'px';
      elLine.style.top = ly + 'px';
      elLine.style.display = 'block';
      updateLiveOverlay();
      renderDrawings();
    }

    function aggregateCandles(raw, tfObj) {
      if (!raw || !raw.length) return [];
      raw.sort(function(a, b) { return a.time - b.time; });
      if (tfObj.subSec && tfObj.subSec < 60) {
        var stepS = tfObj.subSec;
        var subCount = Math.max(2, Math.floor(60 / stepS));
        var recent = raw.slice(-360);
        var expOut = [];
        for (var ri = 0; ri < recent.length; ri++) {
          var mb = recent[ri];
          var o0 = Number(mb.open), h0 = Number(mb.high), l0 = Number(mb.low), c0 = Number(mb.close);
          var vEach = Number(mb.volume || 0) / subCount;
          var upBar = c0 >= o0;
          var pPrev = o0;
          for (var si = 0; si < subCount; si++) {
            var frac = (si + 1) / subCount;
            var targetC = (si === subCount - 1) ? c0 : (o0 + (c0 - o0) * frac);
            var bH = Math.max(pPrev, targetC);
            var bL = Math.min(pPrev, targetC);
            if (upBar && si === 2) bL = Math.min(bL, l0);
            if (upBar && si === subCount - 3) bH = Math.max(bH, h0);
            if (!upBar && si === 2) bH = Math.max(bH, h0);
            if (!upBar && si === subCount - 3) bL = Math.min(bL, l0);
            expOut.push({ time: mb.time + si * stepS, open: pPrev, high: bH, low: bL, close: targetC, volume: vEach });
            pPrev = targetC;
          }
        }
        return expOut;
      }
      if (!tfObj.aggSec && !tfObj.isMonth) return raw;
      var buckets = [], cur = null;
      for (var i = 0; i < raw.length; i++) {
        var b = raw[i], bt = getBarStart(b.time, tfObj);
        if (!cur || cur.time !== bt) {
          if (cur) buckets.push(cur);
          cur = { time: bt, open: b.open, high: b.high, low: b.low, close: b.close, volume: Number(b.volume || 0) };
        } else {
          if (b.high > cur.high) cur.high = b.high;
          if (b.low < cur.low) cur.low = b.low;
          cur.close = b.close;
          cur.volume += Number(b.volume || 0);
        }
      }
      if (cur) buckets.push(cur);
      return buckets;
    }

    function applyCandles(raw) {
      if (!raw || !raw.length) return;
      raw.sort(function(a, b) { return a.time - b.time; });
      var clean = [], lt = -1;
      for (var i = 0; i < raw.length; i++) {
        var c = raw[i];
        if (!c || !c.time || isNaN(c.open) || isNaN(c.close) || c.time === lt) continue;
        lt = c.time;
        clean.push({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close, volume: Number(c.volume || 0) });
      }
      if (!clean.length) return;
      if (replayState.active && replayState.pendingTfSync) {
        replayState.pendingTfSync = false;
        replayState.allCandles = clean.slice();
        if (replayState.phase === 'cut') {
          candles = clean;
          replayState.cutPreviewIdx = Math.max(5, clean.length - 30);
        } else {
          /* Re-sync exact Replay timestamp on newly selected Timeframe! */
          var targetT = replayState.simTime || clean[Math.max(0, clean.length - 30)].time;
          var cutI = clean.length - 2;
          for (var ri = 0; ri < clean.length; ri++) {
            if (clean[ri].time <= targetT) cutI = ri;
            else break;
          }
          cutI = Math.max(5, Math.min(clean.length - 2, cutI));
          candles = clean.slice(0, cutI + 1);
          replayState.futureCandles = clean.slice(cutI + 1);
          replayState.curTarget = null;
          replayState.tickPath = [];
          replayState.tickIdx = 0;
          replayState.remainSec = getTfObj().sec || 300;
          if (replayState.wasPlayingBeforeTf && replayState.futureCandles.length) {
            replayState.phase = 'playing';
            setTimeout(function() { if (replayState.active && replayState.phase === 'playing') scheduleNextReplayTick(); }, 180);
          } else {
            replayState.phase = 'paused';
          }
          updateReplayBarUi();
          showSmartToast('⏪ Replay synced on ' + currentTf + ' timeframe');
        }
      } else {
        candles = clean;
      }
      rawCandles = candles.slice();
      if (isMainRenkoMode()) {
        candles = dsmBuildOriginalRenko(rawCandles, getSymObj());
      }
      computeSupertrend10_2();

      var last = candles[candles.length - 1];
      var lastRawC = rawCandles[rawCandles.length - 1];
      var s = getSymObj();
      s.price = lastRawC ? lastRawC.close : last.close;
      syncChartTypeUi();
      updateHudTop();
      if (!isHovering) updateHudCandle(last);
      updateSymMenuRowDom(currentSym);

      if (initChart()) {
        document.getElementById('fallbackCanvas').style.display = 'none';
        if (!isMainRenkoMode()) dsmApplyCandleStyleToSeries(candleSeries, mainCandleCfg);
        try { candleSeries.setData(candles.map(function(b) { return dsmMapBarForLw(b, chartTypeState); })); } catch (_eSd) {}
        syncMainVolumeAll();
        lwChart.priceScale('right').applyOptions({ autoScale: true, scaleMargins: { top: 0.12, bottom: 0.22 } });
        var n = candles.length;
        if (n > 65) lwChart.timeScale().setVisibleLogicalRange({ from: n - 65, to: n + 8 });
        else lwChart.timeScale().fitContent();
        setTimeout(function() { updateLiveOverlay(); renderDrawings(); }, 30);
      } else {
        drawFallback();
      }
    }

    function pushLivePrice(symId, px, tradeSize) {
      var s = SYMBOLS[symId];
      if (!s || !isFinite(px) || px <= 0) return;
      s.price = px;
      if (s.open24 > 0) s.chg24 = ((px - s.open24) / s.open24) * 100;
      updateSymMenuRowDom(symId);
      onUnderlyingLiveTickForExtras(symId, px);
      if (typeof onAutoChartExternalTick === 'function') onAutoChartExternalTick(symId, px, tradeSize);
      if (typeof window.onDsmLiveBrokerTick === 'function') window.onDsmLiveBrokerTick(symId, px);
      if (symId !== currentSym || !candles.length) return;

      var tfObj = getTfObj();
      var nowSec = Math.floor(Date.now() / 1000);
      var barStart = getBarStart(nowSec, tfObj);
      var addVol = Number(tradeSize || 0);
      var isNewBarPush = false;

      /* Always maintain authentic rawCandles in parallel */
      var closedPrevRaw = null;
      if (rawCandles.length) {
        var rLast = rawCandles[rawCandles.length - 1];
        if (barStart > rLast.time) {
          isNewBarPush = true;
          closedPrevRaw = { time: rLast.time, close: rLast.close, volume: rLast.volume || 100 };
          rawCandles.push({ time: barStart, open: rLast.close, high: Math.max(rLast.close, px), low: Math.min(rLast.close, px), close: px, volume: addVol });
        } else {
          rLast.volume = Number(rLast.volume || 0) + Math.max(0.5, Math.abs(px - rLast.close) * 14 + 0.5) + (addVol > 0 ? addVol : 0);
          rLast.close = px;
          if (px > rLast.high) rLast.high = px;
          if (px < rLast.low) rLast.low = px;
        }
      }

      if (isMainRenkoMode()) {
        /* Commit confirmed bricks STRICTLY when previous timeframe candle closed; otherwise update dotted projection ONLY! */
        if (closedPrevRaw) {
          dsmSyncRenkoLiveTick(closedPrevRaw.close, closedPrevRaw.time, closedPrevRaw.volume, true);
        }
        dsmSyncRenkoLiveTick(px, barStart, addVol > 0 ? addVol : 5, false);
      } else {
        var last = candles[candles.length - 1];
        if (barStart > last.time) {
          isNewBarPush = true;
          var nb = { time: barStart, open: last.close, high: Math.max(last.close, px), low: Math.min(last.close, px), close: px, volume: addVol };
          candles.push(nb);
          if (candleSeries) { try { candleSeries.update({ time: nb.time, open: nb.open, high: nb.high, low: nb.low, close: nb.close }); syncMainVolumeBar(nb); } catch (_eUp1) { try { dsmRenderChartTypeFromRaw(false); } catch (_eUp1b) {} } }
        } else {
          last.volume = Number(last.volume || 0) + Math.max(0.5, Math.abs(px - last.close) * 14 + 0.5);
          last.close = px;
          if (px > last.high) last.high = px;
          if (px < last.low) last.low = px;
          if (addVol > 0) last.volume = Number(last.volume || 0) + addVol;
          if (candleSeries) { try { candleSeries.update({ time: last.time, open: last.open, high: last.high, low: last.low, close: last.close }); syncMainVolumeBar(last); } catch (_eUp2) { try { dsmRenderChartTypeFromRaw(false); } catch (_eUp2b) {} } }
        }
      }
      if (isNewBarPush) {
        computeSupertrend10_2();
        if (typeof window.v95OnLocalCandleClose === 'function') window.v95OnLocalCandleClose(currentSym, currentTf, candles);
      }
      checkPendingLimitFills(px);
      runPositionAutoTrail();
      if (typeof stepLiveOiDrift === 'function') stepLiveOiDrift();
      if (typeof onAutoTradeMarketTick === 'function') onAutoTradeMarketTick(px, isNewBarPush);
      updateHudTop();
      if (loState.open) {
        elLoLiveSub.textContent = 'Delta Live: $' + fmtPrice(s.price, currentSym, false) + ' · ₹' + USD_INR + '/$';
        if (loState.orderType === 'market') syncLoTicketUi();
      }
      if (inspectState.active && inspectState.candleIdx >= 0) renderInspectBubble(inspectState.candleIdx);
      else if (!isHovering) updateHudCandle(candles[candles.length - 1]);
      if (!lwChart) drawFallback();
      updateLiveOverlay();
      renderDrawings();
      updatePosDock();
      if (walletOpen) renderWalletLiveNumbers();
    }

    function buildOfflineFallback(symObj, tfObj) {
      var now = Math.floor(Date.now() / 1000);
      var count = tfObj.isMonth ? 36 : (tfObj.id === '2w' ? 52 : 110);
      var stepSec = tfObj.sec;
      var t0 = getBarStart(now - stepSec * (count - 1), tfObj);
      var arr = [], p = symObj.price || symObj.seed;
      var volScale = Math.min(0.14, Math.sqrt(stepSec / 300) * 0.003);
      for (var i = 0; i < count; i++) {
        var bt = tfObj.isMonth
          ? Math.floor(Date.UTC(new Date((now - (count - 1 - i) * 2629800) * 1000).getUTCFullYear(), new Date((now - (count - 1 - i) * 2629800) * 1000).getUTCMonth(), 1) / 1000)
          : (t0 + i * stepSec);
        var o = p;
        var cl = Math.max(10, o * (1 + (Math.random() - 0.5) * volScale));
        var hi = Math.max(o, cl) * (1 + Math.random() * volScale * 0.45);
        var lo = Math.min(o, cl) * (1 - Math.random() * volScale * 0.45);
        arr.push({ time: bt, open: o, high: hi, low: lo, close: cl, volume: Math.round(450 + Math.random() * 2800) });
        p = cl;
      }
      return arr;
    }

    function fetchTickersRest() {
      SYM_LIST.forEach(function(symId) {
        fetch('https://api.india.delta.exchange/v2/tickers/' + symId, { cache: 'no-store' })
          .then(function(r) { return r.json(); })
          .then(function(j) {
            if (j && j.success && j.result) {
              var d = j.result, s = SYMBOLS[symId];
              var op = Number(d.open || 0), cl = Number(d.close || 0);
              if (op > 0) s.open24 = op;
              if (cl > 0) {
                s.price = cl;
                if (s.open24 > 0) s.chg24 = ((cl - s.open24) / s.open24) * 100;
              }
              updateSymMenuRowDom(symId);
              if (symId === currentSym) updateHudTop();
            }
          }).catch(function() {});
      });
    }

    /* ================= SHARED 1-YEAR (1 JAN 2025) DELTA EXCHANGE INDIA MULTI-CHUNK LOADER ================= */
    var DSM_2025_START_SEC = 1735689600; /* 2025-01-01 00:00:00 UTC */
    var DSM_2025_END_SEC   = 1767225599; /* 2025-12-31 23:59:59 UTC */
    var chartHistMode = 'live'; /* 'live' | '2025_1y' | '2025_now' */
    window.__dsmHist2025Cache = window.__dsmHist2025Cache || {};

    function updateChartHistModeUi() {
      ['live', '2025_1y', '2025_now'].forEach(function(m) {
        var b = document.getElementById('histBtn_' + m);
        if (b) b.classList.toggle('active', chartHistMode === m);
      });
      var lbl = document.getElementById('tfHistLbl');
      if (lbl) {
        lbl.textContent = chartHistMode === '2025_1y' ? '2025 (1 साल)' : (chartHistMode === '2025_now' ? '2025→आज' : 'लाइव');
      }
    }

    window.setChartHistoryMode = function(mode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (mode !== 'live' && mode !== '2025_1y' && mode !== '2025_now') mode = 'live';
      if (mode !== 'live' && getSymObj().isOpt) {
        showSmartToast('📅 1 साल का 2025 इतिहास फ्यूचर्स चार्ट (BTCUSD / ETHUSD) पर लोड होता है');
        return;
      }
      chartHistMode = mode;
      updateChartHistModeUi();
      closeAllPopovers();
      if (replayState && replayState.active) exitReplayModeSilently();
      loadDeltaCandles();
    };

    async function dsmFetchDeltaHistoryRange(symObj, tfId, rangeId, onProgress) {
      var tfObj = TF_MAP[tfId] || TF_MAP['1h'];
      var baseTfObj = TF_MAP[tfObj.deltaRes] || tfObj;
      var baseSec = baseTfObj.sec || 3600;
      var stepSec = tfObj.sec || 3600;
      var nowSec = Math.floor(Date.now() / 1000);
      var rKey = rangeId || '2025_1y';
      var cacheKey = symObj.id + '|' + tfObj.id + '|' + rKey;
      var cached = window.__dsmHist2025Cache[cacheKey];
      var cacheTtl = (rKey === '2025_1y') ? 3600000 : 180000;
      if (cached && (Date.now() - cached.ts) < cacheTtl && cached.bars && cached.bars.length >= 60) {
        if (typeof onProgress === 'function') onProgress(100, 'कैश से तुरंत लोड (' + cached.bars.length + ' कैंडल)');
        return { bars: cached.bars.slice(), cutIdx: cached.cutIdx, src: cached.src, capped: !!cached.capped };
      }

      var targetStart, targetEnd;
      if (rKey === '14d') {
        targetEnd = nowSec;
        targetStart = nowSec - (14 * 86400);
      } else if (rKey === '2025_now') {
        targetStart = DSM_2025_START_SEC;
        targetEnd = nowSec;
      } else {
        targetStart = DSM_2025_START_SEC;
        targetEnd = Math.min(nowSec, DSM_2025_END_SEC);
      }

      /* Mobile RAM Protection Guard: Full 1-Year (365 days) loads 100% on 15m, 30m, 1h, 2h, 4h, 6h, 12h, 1d;
         on 1m/3m/5m/10m cap cleanly at 15,000 base bars from Jan 1, 2025 forward so phone Chrome stays fast! */
      var warmupBars = 110;
      var fetchStart = targetStart - (warmupBars * stepSec);
      var maxBaseBars = (baseSec <= 600) ? 15000 : 42000;
      var rawSpanBars = Math.ceil((targetEnd - fetchStart) / baseSec);
      var capped = false;
      if (rawSpanBars > maxBaseBars) {
        capped = true;
        targetEnd = fetchStart + (maxBaseBars * baseSec);
      }

      var chunkBars = 1600;
      var chunkSec = chunkBars * baseSec;
      var totalChunks = Math.max(1, Math.ceil((targetEnd - fetchStart) / chunkSec));
      var deltaHosts = ['https://api.india.delta.exchange', 'https://cdn.india.deltaex.org'];
      var collected = [];
      var srcUsed = 'Delta India';

      for (var h = 0; h < deltaHosts.length; h++) {
        var tmp = [];
        var okChunks = 0;
        var curStart = fetchStart;
        var guard = 0;
        while (curStart < targetEnd && guard < 36) {
          guard++;
          var curEnd = Math.min(targetEnd, curStart + chunkSec);
          var pctNow = Math.min(94, Math.round((guard / Math.max(1, totalChunks)) * 90));
          if (typeof onProgress === 'function') {
            onProgress(pctNow, 'डेल्टा इंडिया (' + symObj.id + ' · ' + tfObj.id + ') टुकड़ा ' + guard + '/' + totalChunks + '...');
          }
          var url = deltaHosts[h] + '/v2/history/candles?resolution=' + tfObj.deltaRes +
                    '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + Math.floor(curStart) + '&end=' + Math.floor(curEnd);
          try {
            var ctrl = new AbortController();
            var toId = setTimeout(function() { ctrl.abort(); }, 8000);
            var r = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
            clearTimeout(toId);
            if (!r.ok) break;
            var j = await r.json();
            if (j && j.success && Array.isArray(j.result) && j.result.length) {
              okChunks++;
              for (var k = 0; k < j.result.length; k++) {
                var x = j.result[k];
                tmp.push({ time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) });
              }
            }
          } catch (e) {
            break;
          }
          curStart = curEnd + baseSec;
        }
        var minExpected = Math.max(60, Math.floor(((targetEnd - targetStart) / baseSec) * 0.45));
        if (okChunks > 0 && tmp.length >= minExpected) {
          collected = tmp;
          srcUsed = 'Delta India';
          break;
        }
      }

      /* Fallback to Binance Vision public klines for exact same Jan 1, 2025 -> End range if Delta CORS/history unavailable */
      if (collected.length < 60 && !symObj.isOpt && symObj.binSym) {
        var bTmp = [];
        var bStartMs = Math.floor(fetchStart) * 1000;
        var bEndMsLimit = Math.floor(targetEnd) * 1000;
        var bGuard = 0;
        var bEstLoops = Math.max(1, Math.ceil((targetEnd - fetchStart) / (950 * baseSec)));
        while (bStartMs < bEndMsLimit && bGuard < 40) {
          bGuard++;
          if (typeof onProgress === 'function') {
            onProgress(Math.min(95, Math.round((bGuard / bEstLoops) * 92)), 'बैकअप हिस्ट्री (' + tfObj.id + ') ' + bGuard + '/' + bEstLoops + '...');
          }
          try {
            var ctrlB = new AbortController();
            var toB = setTimeout(function() { ctrlB.abort(); }, 8000);
            var rb = await fetch('https://data-api.binance.vision/api/v3/klines?symbol=' + symObj.binSym + '&interval=' + tfObj.binRes + '&limit=1000&startTime=' + bStartMs + '&endTime=' + bEndMsLimit, { signal: ctrlB.signal, cache: 'no-store' });
            clearTimeout(toB);
            if (!rb.ok) break;
            var ab = await rb.json();
            if (!Array.isArray(ab) || !ab.length) break;
            for (var bi = 0; bi < ab.length; bi++) {
              var row = ab[bi];
              bTmp.push({ time: Math.floor(Number(row[0]) / 1000), open: Number(row[1]), high: Number(row[2]), low: Number(row[3]), close: Number(row[4]), volume: Number(row[5] || 0) });
            }
            var lastOpenMs = Number(ab[ab.length - 1][0]);
            if (lastOpenMs <= bStartMs || ab.length < 2) break;
            bStartMs = lastOpenMs + (baseSec * 1000);
          } catch (e) {
            break;
          }
        }
        if (bTmp.length >= 60) {
          collected = bTmp;
          srcUsed = 'Live Feed';
        }
      }

      if (collected.length < 60) {
        collected = buildOffline14DayBars(symObj, tfObj.id);
        srcUsed = 'Sim';
      }

      collected.sort(function(a, b) { return a.time - b.time; });
      var dedup = [];
      for (var ci = 0; ci < collected.length; ci++) {
        var bar = collected[ci];
        if (!isFinite(bar.time) || !isFinite(bar.close) || bar.close <= 0) continue;
        if (dedup.length && dedup[dedup.length - 1].time === bar.time) dedup[dedup.length - 1] = bar;
        else dedup.push(bar);
      }

      var finalBars = (tfObj.deltaRes === tfObj.id && !tfObj.isMonth) ? dedup : aggregateCandles(dedup, tfObj);
      if (finalBars.length < 36) finalBars = dedup;

      var cutIdx = Math.min(100, Math.max(26, Math.floor(finalBars.length * 0.1)));
      for (var ri = 0; ri < finalBars.length; ri++) {
        if (finalBars[ri].time >= targetStart) { cutIdx = ri; break; }
      }
      cutIdx = Math.max(26, Math.min(finalBars.length - 10, cutIdx));

      window.__dsmHist2025Cache[cacheKey] = { ts: Date.now(), bars: finalBars.slice(), cutIdx: cutIdx, src: srcUsed, capped: capped };
      if (typeof onProgress === 'function') onProgress(100, 'तैयार (' + finalBars.length + ' कैंडल · ' + srcUsed + ')');
      return { bars: finalBars, cutIdx: cutIdx, src: srcUsed, capped: capped };
    }

    async function loadDeltaCandles() {
      var myToken = ++fetchToken;
      var symObj = getSymObj();
      var tfObj = getTfObj();

      /* If Manual Chart is set to 1 Jan 2025 (1 Year) or 2025->Now, load via Shared Multi-Chunk Engine! */
      if ((chartHistMode === '2025_1y' || chartHistMode === '2025_now') && !symObj.isOpt) {
        showSmartToast('📅 1 जन 2025 से ' + symObj.id + ' (' + tfObj.id + ') लोड हो रहा है...');
        var resY = await dsmFetchDeltaHistoryRange(symObj, tfObj.id, chartHistMode, function(pct, msg) {
          if (myToken === fetchToken && pct % 20 < 12) showSmartToast('⏳ ' + pct + '% · ' + msg);
        });
        if (myToken !== fetchToken) return;
        if (resY && resY.bars && resY.bars.length >= 10) {
          applyCandles(resY.bars);
          var capNote = resY.capped ? ' (मोबाइल सुरक्षा सीमा · पूरे 365 दिन के लिए 15m/30m/1h चुनें)' : '';
          showSmartToast('✅ ' + resY.bars.length + ' कैंडल लोड (' + resY.src + ')' + capNote);
          return;
        }
      }

      var end = Math.floor(Date.now() / 1000);
      var baseSec = (TF_MAP[tfObj.deltaRes] ? TF_MAP[tfObj.deltaRes].sec : tfObj.sec);
      var mult = Math.max(1, Math.round(tfObj.sec / baseSec));
      var needBars = tfObj.isMonth ? 950 : (tfObj.id === '2w' ? 220 : Math.min(1800, 600 * mult));
      var start = end - baseSec * needBars;

      var urls = [
        'https://api.india.delta.exchange/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + start + '&end=' + end,
        'https://cdn.india.deltaex.org/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + start + '&end=' + end
      ];

      for (var i = 0; i < urls.length; i++) {
        try {
          var ctrl = new AbortController(); setTimeout(function() { ctrl.abort(); }, 6500);
          var r = await fetch(urls[i], { signal: ctrl.signal, cache: 'no-store' });
          if (myToken !== fetchToken) return;
          if (!r.ok) continue;
          var j = await r.json();
          if (j && j.success && Array.isArray(j.result) && j.result.length >= 6) {
            var parsed = j.result.map(function(x) {
              return { time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) };
            });
            var finalBars = aggregateCandles(parsed, tfObj);
            if (myToken === fetchToken && finalBars.length >= 4) {
              applyCandles(finalBars);
              return;
            }
          }
        } catch (e) {}
      }

      if (symObj.isOpt) {
        if (myToken === fetchToken) applyCandles(buildDerivedOptionCandles(symObj.optMeta, tfObj));
        return;
      }

      try {
        var bLimit = tfObj.isMonth ? 120 : Math.min(800, 180 * mult);
        var r2 = await fetch('https://data-api.binance.vision/api/v3/klines?symbol=' + symObj.binSym + '&interval=' + tfObj.binRes + '&limit=' + bLimit, { cache: 'no-store' });
        if (myToken !== fetchToken) return;
        if (r2.ok) {
          var a2 = await r2.json();
          if (Array.isArray(a2) && a2.length >= 6) {
            var bParsed = a2.map(function(k) {
              return { time: Math.floor(Number(k[0]) / 1000), open: Number(k[1]), high: Number(k[2]), low: Number(k[3]), close: Number(k[4]), volume: Number(k[5] || 0) };
            });
            var bFinal = (tfObj.binRes === tfObj.id) ? bParsed : aggregateCandles(bParsed, tfObj);
            if (myToken === fetchToken && bFinal.length >= 4) {
              applyCandles(bFinal);
              return;
            }
          }
        }
      } catch (e) {}

      if (myToken === fetchToken) applyCandles(buildOfflineFallback(symObj, tfObj));
    }

    function subscribeWsForCurrent() {
      if (!ws || ws.readyState !== 1) return;
      var tfObj = getTfObj();
      if (activeWsCandlesChan) {
        try {
          ws.send(JSON.stringify({ type: 'unsubscribe', payload: { channels: [{ name: activeWsCandlesChan, symbols: SYM_LIST }] } }));
        } catch (e) {}
        activeWsCandlesChan = null;
      }
      var wsSyms = SYM_LIST.slice();
      if (wsSyms.indexOf(currentSym) === -1) wsSyms.push(currentSym);
      if (typeof extraPanes !== 'undefined' && Array.isArray(extraPanes)) {
        for (var epi = 0; epi < extraPanes.length; epi++) {
          if (extraPanes[epi] && extraPanes[epi].sym && wsSyms.indexOf(extraPanes[epi].sym) === -1) {
            wsSyms.push(extraPanes[epi].sym);
          }
        }
      }
      if (typeof brokerState !== 'undefined' && brokerState && Array.isArray(brokerState.positions)) {
        for (var bpi = 0; bpi < brokerState.positions.length; bpi++) {
          var bSym = brokerState.positions[bpi] && brokerState.positions[bpi].symbol;
          if (bSym && wsSyms.indexOf(bSym) === -1) wsSyms.push(bSym);
        }
      }
      var chans = [
        { name: 'all_trades', symbols: wsSyms },
        { name: 'v2/ticker', symbols: wsSyms },
        { name: 'l2_orderbook', symbols: SYM_LIST }
      ];
      if (tfObj.wsNative) {
        activeWsCandlesChan = 'candlestick_' + tfObj.id;
        chans.push({ name: activeWsCandlesChan, symbols: [currentSym] });
      }
      ws.send(JSON.stringify({ type: 'subscribe', payload: { channels: chans } }));
    }


    /* ================= LIVE MANUAL OPTION 2.5s REST FALLBACK SYNC (NEVER STALLS EVEN IF WS PAUSES) ================= */
    var dsmOptLiveRestTimer = null;
    function pollOpenManualOptionTickers() {
      if (replayState.active) return;
      var activeOptSyms = [];
      if (SYMBOLS[currentSym] && SYMBOLS[currentSym].isOpt) activeOptSyms.push(currentSym);
      if (typeof extraPanes !== 'undefined' && Array.isArray(extraPanes)) {
        for (var i = 0; i < extraPanes.length; i++) {
          var ep = extraPanes[i];
          if (ep && ep.isOpt && ep.sym && activeOptSyms.indexOf(ep.sym) === -1) activeOptSyms.push(ep.sym);
        }
      }
      if (!activeOptSyms.length) return;
      var nowMs = Date.now();
      activeOptSyms.forEach(function(oSym) {
        var sObj = SYMBOLS[oSym];
        var lastWs = (sObj && sObj.optMeta && sObj.optMeta.lastWsMs) ? sObj.optMeta.lastWsMs : 0;
        /* Only call REST fallback if WebSocket has not delivered a tick in the last 2.4 seconds */
        if (nowMs - lastWs < 2400) return;
        fetch('https://api.india.delta.exchange/v2/tickers/' + encodeURIComponent(oSym), { cache: 'no-store' })
          .then(function(r) { return r.json(); })
          .then(function(j) {
            if (!j || !j.success || !j.result) return;
            var d = j.result;
            d.symbol = d.symbol || oSym;
            if (typeof onOptionWsTicker === 'function') onOptionWsTicker(d);
            if (loState && loState.open && currentSym === oSym && typeof syncLoTicketUi === 'function') {
              syncLoTicketUi();
            }
          }).catch(function() {});
      });
    }
    if (!dsmOptLiveRestTimer) {
      dsmOptLiveRestTimer = setInterval(pollOpenManualOptionTickers, 2500);
    }

    function connectDeltaWS() {
      /* v71: Single Central WebSocket stays alive across all 4 profiles! */
      try { if (ws) { ws.onclose = null; ws.close(); } } catch (e) {}
      try {
        ws = new WebSocket('wss://socket.india.delta.exchange');
        ws.onopen = function() { activeWsCandlesChan = null; subscribeWsForCurrent(); };
        ws.onmessage = function(ev) {
          window.__v109LastWsMsgTs = Date.now();
          try {
            var msg = JSON.parse(ev.data);
            if (!msg || !msg.type) return;

            if (msg.type === 'l2_orderbook' && msg.symbol) {
              if (typeof onDsmOrderBookMsg === 'function') onDsmOrderBookMsg(msg);
              return;
            }
            if (msg.type === 'all_trades' && msg.symbol) {
              var px = Number(msg.price);
              var sz = Number(msg.size || 0);
              if (px > 0) {
                if (typeof onDsmTradeFlowMsg === 'function') onDsmTradeFlowMsg(msg.symbol, px, sz, msg.buyer_role);
                if (SYMBOLS[msg.symbol]) {
                  if (!(replayState.active && msg.symbol === currentSym)) pushLivePrice(msg.symbol, px, sz);
                } else {
                  onOptionDirectWsTick(msg.symbol, px);
                }
              }
              return;
            }
            if (msg.type === 'v2/ticker' && msg.symbol) {
              var _tkPx = Number(msg.mark_price || msg.close || 0);
              if (_tkPx > 0 && typeof window.onDsmLiveBrokerTick === 'function') window.onDsmLiveBrokerTick(msg.symbol, _tkPx);
              if (SYMBOLS[msg.symbol]) {
                var s = SYMBOLS[msg.symbol];
                if (msg.open && Number(msg.open) > 0) s.open24 = Number(msg.open);
                if (msg.spot_price && Number(msg.spot_price) > 0) s.spotPrice = Number(msg.spot_price);
                if (s.open24 > 0 && s.price > 0) {
                  s.chg24 = ((s.price - s.open24) / s.open24) * 100;
                  updateSymMenuRowDom(msg.symbol);
                }
              } else if (msg.symbol.indexOf('C-') === 0 || msg.symbol.indexOf('P-') === 0) {
                if (!replayState.active) onOptionWsTicker(msg);
              }
              return;
            }
            var tfObj = getTfObj();
            if (!replayState.active && tfObj.wsNative && msg.type === 'candlestick_' + tfObj.id && msg.symbol === currentSym) {
              var rawT = Number(msg.candle_start_time || msg.timestamp);
              if (!rawT) return;
              var secT = rawT > 1e12 ? Math.floor(rawT / 1e6) : (rawT > 1e10 ? Math.floor(rawT / 1e3) : Math.floor(rawT));
              var c = { time: secT, open: Number(msg.open), high: Number(msg.high), low: Number(msg.low), close: Number(msg.close), volume: Number(msg.volume || 0) };
              if (isNaN(c.open) || isNaN(c.close)) return;
              if (rawCandles.length && secT < rawCandles[rawCandles.length - 1].time) return;
              var closedWsPrev = null;
              if (rawCandles.length && rawCandles[rawCandles.length - 1].time === secT) {
                if (!c.volume && rawCandles[rawCandles.length - 1].volume) c.volume = rawCandles[rawCandles.length - 1].volume;
                rawCandles[rawCandles.length - 1] = c;
              } else {
                if (rawCandles.length) {
                  var prevW = rawCandles[rawCandles.length - 1];
                  closedWsPrev = { time: prevW.time, close: prevW.close, volume: prevW.volume || 100 };
                }
                rawCandles.push(c);
              }
              SYMBOLS[currentSym].price = c.close;
              if (isMainRenkoMode()) {
                if (closedWsPrev && closedWsPrev.time > renkoLiveMeta.lastClosedCandleTime) {
                  dsmSyncRenkoLiveTick(closedWsPrev.close, closedWsPrev.time, closedWsPrev.volume, true);
                }
                dsmSyncRenkoLiveTick(c.close, secT, c.volume || 5, false);
                if (!lwChart) drawFallback();
              } else {
                if (candles.length && candles[candles.length - 1].time === secT) candles[candles.length - 1] = c;
                else candles.push(c);
                if (candleSeries) { try { candleSeries.update({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close }); syncMainVolumeBar(c); } catch (_eUp3) { try { dsmRenderChartTypeFromRaw(false); } catch (_eUp3b) {} } }
                else drawFallback();
              }
              updateHudTop();
              if (!isHovering) updateHudCandle(c);
              checkPendingLimitFills(c.close);
              runPositionAutoTrail();
              if (typeof onAutoTradeMarketTick === 'function') onAutoTradeMarketTick(c.close, false);
              updateLiveOverlay();
              renderDrawings();
              updatePosDock();
              if (walletOpen) renderWalletLiveNumbers();
            }
          } catch (e) {}
        };
        ws.onclose = function() { setTimeout(connectDeltaWS, 3000); };
      } catch (e) {}
    }

    function startSyncLoop() {
      function tick() {
        if (lwChart && candleSeries && candles.length) {
          var last = candles[candles.length - 1];
          var yRef = candleSeries.priceToCoordinate(last.close);
          var yTop = candleSeries.priceToCoordinate(last.high + (last.high * 0.005 || 1));
          var xRef = lwChart.timeScale().logicalToCoordinate(candles.length - 1);
          var sig = (yRef !== null ? Math.round(yRef) : 'n') + '|' + (yTop !== null ? Math.round(yTop) : 'n') + '|' + (xRef !== null ? Math.round(xRef) : 'n');
          if (sig !== lastSyncSig) {
            lastSyncSig = sig;
            updateLiveOverlay();
            if (hasActiveCanvasOverlays()) renderDrawings();
          }
        }
        for (var ei = 0; ei < extraPanes.length; ei++) {
          var ep = extraPanes[ei];
          if (ep.chart && ep.series && ep.candles.length) {
            var eLast = ep.candles[ep.candles.length - 1];
            var ey = ep.series.priceToCoordinate(eLast.close);
            var eyTop = ep.series.priceToCoordinate(eLast.high + (eLast.high * 0.005 || 1));
            var ex = ep.chart.timeScale().logicalToCoordinate(ep.candles.length - 1);
            var eSig = (ey !== null ? Math.round(ey) : 'n') + '|' + (eyTop !== null ? Math.round(eyTop) : 'n') + '|' + (ex !== null ? Math.round(ex) : 'n');
            if (eSig !== ep.lastSyncSig) {
              ep.lastSyncSig = eSig;
              runInExtraPane(ep, function() {
                updateLiveOverlay();
                if (hasActiveCanvasOverlays()) renderDrawings();
              });
            }
          }
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    function resize() {
      if (loState.open) applyLoCardPos(loState.posLeft, loState.posTop);
      if (typeof resizeExtraPanes === 'function') resizeExtraPanes();
      if (typeof resizeAutoChartWindow === 'function') resizeAutoChartWindow();
      if (lwChart && elStage) {
        lwChart.applyOptions({ width: elStage.clientWidth, height: elStage.clientHeight });
        updateLiveOverlay();
        renderDrawings();
      } else if (candles.length) {
        drawFallback();
      }
    }


    /* ================= v60 AUTO FULL-DISPLAY & UNIVERSAL DPI / DEVICE SCALING ENGINE ================= */
    var v60FsUserWanted = false; /* v75: Forced auto-fullscreen permanently disabled to prevent black Chrome bar & chart jump */

    function v60IsFullscreenNow() {
      return !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
    }

    function v60UpdateDisplayMetrics() {
      var w = window.innerWidth || document.documentElement.clientWidth || 360;
      var h = window.innerHeight || document.documentElement.clientHeight || 640;
      var dpr = Math.min(window.devicePixelRatio || 1, 3);
      var orient = (w >= h) ? 'आड़ा (Landscape)' : 'खड़ा (Portrait)';
      var cls = (w >= 2400) ? '4K / बड़ा टीवी' : (w >= 1200 ? 'मॉनिटर / लैपटॉप' : (w >= 720 ? 'टैबलेट / आड़ा फोन' : 'मोबाइल'));
      var lbl = document.getElementById('v60ScreenInfoLbl');
      if (lbl) lbl.textContent = w + '×' + h + ' · ' + dpr.toFixed(1) + 'x · ' + cls;
      var fsBtn = document.getElementById('v60FsToggleBtn');
      if (fsBtn) {
        var on = v60IsFullscreenNow();
        fsBtn.textContent = on ? '✓ फुल-डिस्प्ले चालू (बंद करें)' : '⛶ 100% फुल-डिस्प्ले चालू करें';
      }
      document.documentElement.style.setProperty('--v60-dpr', String(dpr));
      document.documentElement.setAttribute('data-v60-orient', w >= h ? 'land' : 'port');
    }

    window.v60RequestFullDisplay = function(silent) {
      try {
        if (v60IsFullscreenNow()) { v60UpdateDisplayMetrics(); return; }
        var el = document.documentElement;
        var req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
        if (req) {
          var p = req.call(el, { navigationUI: 'hide' });
          if (p && typeof p.then === 'function') {
            p.then(function() {
              v60UpdateDisplayMetrics();
              setTimeout(function() { if (typeof resize === 'function') resize(); }, 160);
            }).catch(function() {});
          }
        }
      } catch (e) {}
    };

    window.v60ToggleFullscreen = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      try {
        if (v60IsFullscreenNow()) {
          v60FsUserWanted = false;
          window.__dsmLS.setItem('dsm_v60_fs_off', '1');
          var ex = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
          if (ex) ex.call(document);
        } else {
          v60FsUserWanted = true;
          window.__dsmLS.setItem('dsm_v60_fs_off', '0');
          window.v60RequestFullDisplay(false);
        }
      } catch (e) {}
      setTimeout(v60UpdateDisplayMetrics, 220);
    };

    /* v61 Persistent 3-Tier Force Full-Display Engine (Zero Uninstall Needed · Portrait + Landscape + Any Device) */
    (function bindV60AutoFullscreen() {
      var lastFsTryTs = 0;
      /* v75: Removed forced click/touchend requestFullscreen hijacking (manual button only) */
      /* v109 Auto-Live Chart Watchdog + Instant Resume (Zero Frozen Chart · Never Needs Manual 1h Tap!) */
      window.__v109LastWsMsgTs = Date.now();
      window.__v109SilentBusy = false;
      window.v109SilentLiveRefresh = function() {
        if (window.__v109SilentBusy || window.__v109UserTouching) return;
        if (typeof replayState !== 'undefined' && replayState && replayState.active) return;
        var symObj = (typeof getSymObj === 'function') ? getSymObj() : null;
        var tfObj = (typeof getTfObj === 'function') ? getTfObj() : null;
        if (!symObj || !tfObj || symObj.isOpt) return;
        window.__v109SilentBusy = true;
        var end = Math.floor(Date.now() / 1000);
        var baseSec = (TF_MAP[tfObj.deltaRes] ? TF_MAP[tfObj.deltaRes].sec : tfObj.sec);
        var mult = Math.max(1, Math.round(tfObj.sec / baseSec));
        var needBars = tfObj.isMonth ? 300 : Math.min(800, 240 * mult);
        var start = end - baseSec * needBars;
        var url = 'https://api.india.delta.exchange/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + start + '&end=' + end;
        fetch(url, { cache: 'no-store' }).then(function(r) { return r.ok ? r.json() : null; }).then(function(j) {
          window.__v109SilentBusy = false;
          if (!j || !j.success || !Array.isArray(j.result) || j.result.length < 4) return;
          if (typeof replayState !== 'undefined' && replayState && replayState.active) return;
          var parsed = j.result.map(function(x) {
            return { time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) };
          });
          var finalBars = aggregateCandles(parsed, tfObj);
          if (!finalBars || finalBars.length < 4) return;
          finalBars.sort(function(a, b) { return a.time - b.time; });
          rawCandles = finalBars;
          if (typeof dsmRenderChartTypeFromRaw === 'function') dsmRenderChartTypeFromRaw(false);
        }).catch(function() { window.__v109SilentBusy = false; });
      };

      function v109ResumeLiveFeed() {
        if (document.hidden) return;
        if (typeof replayState !== 'undefined' && replayState && replayState.active) return;
        try {
          if (!ws || ws.readyState !== 1 || (Date.now() - (window.__v109LastWsMsgTs || 0)) > 10000) {
            if (typeof connectDeltaWS === 'function') connectDeltaWS();
          }
        } catch (_eW) {}
        if (typeof window.v109SilentLiveRefresh === 'function') window.v109SilentLiveRefresh();
        if (typeof syncBrokerNow === 'function' && typeof brokerState !== 'undefined' && brokerState && brokerState.url) {
          try { syncBrokerNow(false); } catch (_eB) {}
        }
      }

      if (!window.__v109WatchdogTmr) {
        window.__v109WatchdogTmr = setInterval(function() {
          if (document.hidden || window.__v109UserTouching) return;
          if (typeof replayState !== 'undefined' && replayState && replayState.active) return;
          var staleMs = Date.now() - (window.__v109LastWsMsgTs || 0);
          var wsDead = (!ws || ws.readyState !== 1);
          if (wsDead || staleMs > 12000) {
            v109ResumeLiveFeed();
          }
        }, 8000);
      }

      window.addEventListener('online', function() { setTimeout(v109ResumeLiveFeed, 350); });
      window.addEventListener('pageshow', function() { setTimeout(v109ResumeLiveFeed, 250); });
      document.addEventListener('visibilitychange', function() {
        if (!document.hidden) {
          setTimeout(v109ResumeLiveFeed, 220);
          if (v60FsUserWanted) {
            lastFsTryTs = 0;
            setTimeout(function() {
              v60UpdateDisplayMetrics();
              if (typeof resize === 'function') resize();
            }, 180);
          }
        }
      });
      document.addEventListener('fullscreenchange', function() {
        v60UpdateDisplayMetrics();
        setTimeout(function() {
          if (typeof resize === 'function') resize();
          if (typeof resizeAutoChartWindow === 'function' && autoChart && autoChart.open) resizeAutoChartWindow();
        }, 140);
      });
      document.addEventListener('webkitfullscreenchange', function() {
        v60UpdateDisplayMetrics();
        setTimeout(function() { if (typeof resize === 'function') resize(); }, 140);
      });
      window.addEventListener('resize', v60UpdateDisplayMetrics);
      window.addEventListener('orientationchange', function() {
        setTimeout(function() {
          v60UpdateDisplayMetrics();
          if (typeof resize === 'function') resize();
          if (typeof resizeAutoChartWindow === 'function' && autoChart && autoChart.open) resizeAutoChartWindow();
        }, 180);
      });
      setTimeout(v60UpdateDisplayMetrics, 400);
    })();


    /* ================= v65 ORIGINAL DELTA EXCHANGE INDIA 1 JAN 2025 FAST PARALLEL LOADER + INDEXEDDB CACHE (ALL 17 TFs) ================= */
    var V65_IDB_NAME = 'dsm_delta_orig_2025_v65';
    var V65_IDB_STORE = 'candles';

    function v65OpenHistDb() {
      return new Promise(function(resolve) {
        if (!window.indexedDB) { resolve(null); return; }
        try {
          var req = indexedDB.open(V65_IDB_NAME, 1);
          req.onupgradeneeded = function(e) {
            var db = e.target.result;
            if (!db.objectStoreNames.contains(V65_IDB_STORE)) db.createObjectStore(V65_IDB_STORE);
          };
          req.onsuccess = function(e) { resolve(e.target.result); };
          req.onerror = function() { resolve(null); };
        } catch (e) { resolve(null); }
      });
    }

    function v65IdbGet(key) {
      return v65OpenHistDb().then(function(db) {
        if (!db) return null;
        return new Promise(function(resolve) {
          try {
            var tx = db.transaction(V65_IDB_STORE, 'readonly');
            var r = tx.objectStore(V65_IDB_STORE).get(key);
            r.onsuccess = function() { resolve(r.result || null); };
            r.onerror = function() { resolve(null); };
          } catch (e) { resolve(null); }
        });
      });
    }

    function v65IdbPut(key, val) {
      return v65OpenHistDb().then(function(db) {
        if (!db) return;
        return new Promise(function(resolve) {
          try {
            var tx = db.transaction(V65_IDB_STORE, 'readwrite');
            tx.objectStore(V65_IDB_STORE).put(val, key);
            tx.oncomplete = function() { resolve(); };
            tx.onerror = function() { resolve(); };
          } catch (e) { resolve(); }
        });
      });
    }

    function v65AggregateBars(rawBars, tfObj) {
      if (!tfObj || (!tfObj.aggSec && !tfObj.isMonth) || !rawBars.length) return rawBars;
      var out = [];
      var cur = null;
      var curBucket = -1;
      for (var i = 0; i < rawBars.length; i++) {
        var b = rawBars[i];
        var bk;
        if (tfObj.isMonth) {
          var dt = new Date(b.time * 1000);
          bk = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1) / 1000;
        } else {
          bk = Math.floor(b.time / tfObj.aggSec) * tfObj.aggSec;
        }
        if (bk !== curBucket) {
          if (cur) out.push(cur);
          curBucket = bk;
          cur = { time: bk, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume || 0 };
        } else {
          if (b.high > cur.high) cur.high = b.high;
          if (b.low < cur.low) cur.low = b.low;
          cur.close = b.close;
          cur.volume += (b.volume || 0);
        }
      }
      if (cur) out.push(cur);
      return out;
    }

    window.v65FetchOriginalDelta2025 = async function(symObj, tfId, rangeId, onProgress) {
      var tfObj = TF_MAP[tfId] || TF_MAP['5m'];
      var baseTfObj = TF_MAP[tfObj.deltaRes] || tfObj;
      var baseSec = baseTfObj.sec || 300;
      var stepSec = tfObj.sec || 300;
      var nowSec = Math.floor(Date.now() / 1000);
      var rKey = rangeId || '2025_1y';
      var cacheKey = 'ORIG_DELTA|' + symObj.id + '|' + tfObj.id + '|' + rKey;

      /* 1. Instant RAM / IndexedDB Persistent Phone Cache (1-2 sec repeat!) */
      if (window.__dsmHist2025Cache[cacheKey] && window.__dsmHist2025Cache[cacheKey].bars.length >= 30) {
        var mem = window.__dsmHist2025Cache[cacheKey];
        if (typeof onProgress === 'function') onProgress(100, 'फोन कैश से तुरंत लोड (' + mem.bars.length + ' कैंडल)');
        return { bars: mem.bars.slice(), cutIdx: mem.cutIdx, src: 'ओरिजिनल डेल्टा इंडिया (कैश)' };
      }
      var disk = await v65IdbGet(cacheKey);
      var diskTtl = (rKey === '2025_1y') ? (30 * 86400 * 1000) : (3600 * 1000);
      if (disk && disk.bars && disk.bars.length >= 30 && (Date.now() - (disk.ts || 0)) < diskTtl) {
        window.__dsmHist2025Cache[cacheKey] = disk;
        if (typeof onProgress === 'function') onProgress(100, 'स्थायी कैश से 1 सेकंड में लोड (' + disk.bars.length + ' कैंडल)');
        return { bars: disk.bars.slice(), cutIdx: disk.cutIdx, src: 'ओरिजिनल डेल्टा इंडिया (कैश)' };
      }

      var targetStart = DSM_2025_START_SEC; /* 1 Jan 2025 00:00:00 UTC */
      var targetEnd = (rKey === '2025_now') ? nowSec : Math.min(nowSec, DSM_2025_END_SEC);
      var warmupBars = Math.min(90, Math.max(30, Math.floor(2000 / Math.max(1, stepSec / 300))));
      var fetchStart = targetStart - (warmupBars * stepSec);

      /* Safety cap ONLY for extreme 1m full-year (>180k bars) to prevent low-RAM phone OOM */
      var maxBaseBars = (baseSec <= 60) ? 140000 : 260000;
      if (Math.ceil((targetEnd - fetchStart) / baseSec) > maxBaseBars) {
        targetEnd = fetchStart + maxBaseBars * baseSec;
      }

      var chunkBars = 1500;
      var chunkSec = chunkBars * baseSec;
      var ranges = [];
      for (var cs = fetchStart; cs < targetEnd; cs += chunkSec) {
        ranges.push([Math.floor(cs), Math.floor(Math.min(targetEnd, cs + chunkSec))]);
      }

      var deltaHosts = ['https://api.india.delta.exchange', 'https://cdn.india.deltaex.org'];
      var resultsByIdx = new Array(ranges.length);
      var doneCount = 0;
      var nextCursor = 0;

      async function fetchOneChunk(idxC) {
        var rPair = ranges[idxC];
        for (var h = 0; h < deltaHosts.length; h++) {
          for (var attempt = 0; attempt < 3; attempt++) {
            var url = deltaHosts[h] + '/v2/history/candles?resolution=' + tfObj.deltaRes +
              '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + rPair[0] + '&end=' + rPair[1];
            try {
              var ctrl = new AbortController();
              var tid = setTimeout(function() { ctrl.abort(); }, 12000);
              var resp = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
              clearTimeout(tid);
              if (!resp.ok) continue;
              var j = await resp.json();
              if (j && j.success && Array.isArray(j.result)) {
                resultsByIdx[idxC] = j.result;
                return true;
              }
            } catch (e) {}
            await new Promise(function(res) { setTimeout(res, 160 * (attempt + 1)); });
          }
        }
        resultsByIdx[idxC] = [];
        return false;
      }

      /* 6 Parallel Workers -> Full 1-Year Original Delta Exchange India in ~3-8 seconds! */
      var concurrency = Math.min(3, Math.max(1, ranges.length)); /* v66: 3 सुरक्षित समानांतर कतारें (शून्य दर-सीमा त्रुटि) */
      var workers = [];
      for (var w = 0; w < concurrency; w++) {
        workers.push((async function() {
          while (nextCursor < ranges.length) {
            var myIdx = nextCursor++;
            await fetchOneChunk(myIdx);
            doneCount++;
            if (typeof onProgress === 'function') {
              var pct = Math.min(96, Math.round((doneCount / ranges.length) * 95));
              onProgress(pct, 'ओरिजिनल डेल्टा इंडिया (' + symObj.id + ' · ' + tfObj.id + ') ' + doneCount + '/' + ranges.length);
            }
          }
        })());
      }
      await Promise.all(workers);

      /* Deduplicate & Sort Strictly Ascending */
      var byTime = {};
      for (var ri = 0; ri < resultsByIdx.length; ri++) {
        var arrC = resultsByIdx[ri] || [];
        for (var k = 0; k < arrC.length; k++) {
          var x = arrC[k];
          var tm = Number(x.time);
          if (!isFinite(tm) || tm <= 0) continue;
          byTime[tm] = {
            time: tm,
            open: Number(x.open),
            high: Number(x.high),
            low: Number(x.low),
            close: Number(x.close),
            volume: Number(x.volume || 0)
          };
        }
      }
      var times = Object.keys(byTime).map(Number).sort(function(a, b) { return a - b; });
      var merged = times.map(function(t) { return byTime[t]; });
      merged = v65AggregateBars(merged, tfObj);

      if (merged.length < 25 && window.__v66AllowBackupHist && symObj.binSym) {
        try {
          var bTmp = [];
          var bStartMs = Math.floor(fetchStart) * 1000;
          var bEndMs = Math.floor(targetEnd) * 1000;
          var bGuard = 0;
          while (bStartMs < bEndMs && bGuard < 45) {
            bGuard++;
            if (typeof onProgress === 'function') onProgress(Math.min(95, Math.round((bGuard / 45) * 90)), 'वैकल्पिक बैकअप स्रोत (' + tfObj.id + ') ' + bGuard + '...');
            var rb = await fetch('https://data-api.binance.vision/api/v3/klines?symbol=' + symObj.binSym + '&interval=' + tfObj.binRes + '&limit=1000&startTime=' + bStartMs + '&endTime=' + bEndMs, { cache: 'no-store' });
            if (!rb.ok) break;
            var jb = await rb.json();
            if (!Array.isArray(jb) || !jb.length) break;
            for (var bi = 0; bi < jb.length; bi++) {
              var k = jb[bi];
              bTmp.push({ time: Math.floor(Number(k[0]) / 1000), open: Number(k[1]), high: Number(k[2]), low: Number(k[3]), close: Number(k[4]), volume: Number(k[5] || 0) });
            }
            var lastMs = Number(jb[jb.length - 1][0]);
            if (lastMs <= bStartMs) break;
            bStartMs = lastMs + baseSec * 1000;
          }
          if (bTmp.length >= 25) {
            merged = v65AggregateBars(bTmp, tfObj);
            var cutB = 15;
            for (var ciB = 0; ciB < merged.length; ciB++) { if (merged[ciB].time >= targetStart) { cutB = ciB; break; } }
            return { bars: merged, cutIdx: Math.max(15, Math.min(merged.length - 2, cutB)), src: 'वैकल्पिक बैकअप (1 जन 2025 से)' };
          }
        } catch (e) {}
      }
      if (merged.length < 25) {
        return { bars: [], cutIdx: 0, src: 'ओरिजिनल डेल्टा इंडिया (डेटा लोड विफल — नेटवर्क या बैकअप स्विच जांचें)' };
      }

      var cutIdx = 0;
      for (var ci = 0; ci < merged.length; ci++) {
        if (merged[ci].time >= targetStart) { cutIdx = ci; break; }
      }
      cutIdx = Math.max(15, Math.min(merged.length - 2, cutIdx));

      var pack = { ts: Date.now(), bars: merged, cutIdx: cutIdx, src: 'ओरिजिनल डेल्टा इंडिया' };
      window.__dsmHist2025Cache[cacheKey] = pack;
      v65IdbPut(cacheKey, pack);
      if (typeof onProgress === 'function') onProgress(100, 'ओरिजिनल डेल्टा इंडिया तैयार (' + merged.length + ' कैंडल)');
      return { bars: merged, cutIdx: cutIdx, src: 'ओरिजिनल डेल्टा इंडिया (1 जन 2025 से)' };
    };

    /* v70 Initial Left Patti Class Sync (Fixes initial alignment when Patti starts collapsed!) */
    setTimeout(function() {
      if (document.body && typeof pattiOpen !== 'undefined') {
        document.body.classList.toggle('v69-patti-closed', !pattiOpen);
      }
    }, 60);


