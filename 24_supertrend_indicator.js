/* DSM PRIME v84 — 24: ओरिजिनल व अडाप्टिव सुपरट्रेंड इंडिकेटर व डबल-टैप सेटिंग */
    /* ================= SUPERTREND (100, 1) CONTINUOUS UNBROKEN INDICATOR (100% COLOR CONTRAST + BUY/SELL) ================= */
    var elSt100Btn = document.getElementById('st100Btn');
    var elSt100MiniLbl = document.getElementById('st100MiniLbl');

    /* ================= v44 ORIGINAL SUPERTREND ENGINE + EXTENSIBLE INDICATOR DOUBLE-TAP SETTINGS ================= */
    var IND_STYLE_COLORS = ['#00FF66', '#089981', '#00E5FF', '#FFE047', '#FF0040', '#F23645', '#FF7A18', '#E082FF'];

    var st100State = {
      enabled: true,              /* Permanently saved & active on chart */
      showSignals: true,          /* Crisp BUY / SELL crossover markers */
      signalEngine: 'classic',    /* 'classic' (Default: Strict Candle Close Above/Below SuperTrend) | 'engulfing_adv' */
      engulfFilter: 'instant',
      bodyOnlyRenko: true,
      strictColorLock: true,
      closedOnlySignals: true,
      period: 10,                 /* SuperTrend Default = (10, 2.1) — 100% Unlocked (1..500) */
      multiplier: 2.1,            /* SuperTrend Default = (10, 2.1) — 100% Unlocked (0.0..50.0) */
      source: 'hl2',              /* 'hl2' | 'close' | 'hlc3' | 'ohlc4' */
      atrMethod: 'rma',           /* 'rma' (Original Wilder RMA) | 'sma' (Simple ATR) */
      upColor: '#00FF66',         /* Up Trend Color (User editable!) */
      downColor: '#FF0040',       /* Down Trend Color (User editable!) */
      lineWidth: 3,               /* Line Width 1..4 (User editable!) */
      showHalo: true,             /* Crisp dark outline halo (User editable!) */
      lastDir: 1,
      lastVal: 0,
      cacheKey: '',
      fastBaseKey: '',
      fastPrev: null,
      cacheArr: []
    };

    var indSettingsCtx = { open: false, indId: 'supertrend', tab: 'inputs' };

    try {
      var savedSt46 = JSON.parse(window.__dsmLS.getItem('dsm_st_adv_engulf_v46') || 'null');
      if (savedSt46 && typeof savedSt46 === 'object') {
        if (typeof savedSt46.enabled === 'boolean') st100State.enabled = savedSt46.enabled;
        if (typeof savedSt46.showSignals === 'boolean') st100State.showSignals = savedSt46.showSignals;
        if (savedSt46.signalEngine === 'engulfing_adv' || savedSt46.signalEngine === 'classic') st100State.signalEngine = savedSt46.signalEngine;
        if (savedSt46.engulfFilter === 'instant' || savedSt46.engulfFilter === 'confirm2') st100State.engulfFilter = savedSt46.engulfFilter;
        if (typeof savedSt46.bodyOnlyRenko === 'boolean') st100State.bodyOnlyRenko = savedSt46.bodyOnlyRenko;
        if (typeof savedSt46.strictColorLock === 'boolean') st100State.strictColorLock = savedSt46.strictColorLock;
        if (typeof savedSt46.closedOnlySignals === 'boolean') st100State.closedOnlySignals = savedSt46.closedOnlySignals;
        if (isFinite(Number(savedSt46.period)) && Number(savedSt46.period) >= 2) st100State.period = Math.max(2, Math.min(200, Math.round(Number(savedSt46.period))));
        if (isFinite(Number(savedSt46.multiplier)) && Number(savedSt46.multiplier) >= 0.5) st100State.multiplier = Math.max(0.5, Math.min(10, Number(savedSt46.multiplier)));
        if (savedSt46.source === 'hl2' || savedSt46.source === 'close' || savedSt46.source === 'hlc3' || savedSt46.source === 'ohlc4') st100State.source = savedSt46.source;
        if (savedSt46.atrMethod === 'rma' || savedSt46.atrMethod === 'sma') st100State.atrMethod = savedSt46.atrMethod;
        if (savedSt46.upColor) st100State.upColor = savedSt46.upColor;
        if (savedSt46.downColor) st100State.downColor = savedSt46.downColor;
        if (isFinite(Number(savedSt46.lineWidth))) st100State.lineWidth = Math.max(1, Math.min(4, Math.round(Number(savedSt46.lineWidth))));
        if (typeof savedSt46.showHalo === 'boolean') st100State.showHalo = savedSt46.showHalo;
      } else {
        window.__dsmLS.setItem('dsm_st_adv_engulf_v46', JSON.stringify({
          enabled: true, showSignals: true,
          signalEngine: 'engulfing_adv', engulfFilter: 'instant',
          bodyOnlyRenko: true, strictColorLock: true, closedOnlySignals: true,
          period: 10, multiplier: 2.0,
          source: 'hl2', atrMethod: 'rma', upColor: '#00FF66', downColor: '#FF0040', lineWidth: 3, showHalo: true
        }));
      }
    } catch (e) {}

    function saveSt100State() {
      try {
        window.__dsmLS.setItem('dsm_st_adv_engulf_v46', JSON.stringify({
          enabled: !!st100State.enabled,
          showSignals: !!st100State.showSignals,
          signalEngine: st100State.signalEngine || 'engulfing_adv',
          engulfFilter: st100State.engulfFilter || 'instant',
          bodyOnlyRenko: st100State.bodyOnlyRenko !== false,
          strictColorLock: st100State.strictColorLock !== false,
          closedOnlySignals: st100State.closedOnlySignals !== false,
          period: Number(st100State.period) || 10,
          multiplier: Number(st100State.multiplier) || 2.0,
          source: st100State.source || 'hl2',
          atrMethod: st100State.atrMethod || 'rma',
          upColor: st100State.upColor || '#00FF66',
          downColor: st100State.downColor || '#FF0040',
          lineWidth: Number(st100State.lineWidth) || 3,
          showHalo: st100State.showHalo !== false
        }));
      } catch (e) {}
    }

    function dsmGetBarSrcPrice(c, srcKind) {
      if (!c) return 0;
      if (srcKind === 'close') return Number(c.close);
      if (srcKind === 'hlc3') return (Number(c.high) + Number(c.low) + Number(c.close)) / 3;
      if (srcKind === 'ohlc4') return (Number(c.open) + Number(c.high) + Number(c.low) + Number(c.close)) / 4;
      return (Number(c.high) + Number(c.low)) * 0.5;
    }

    function refreshAllPanesForSt100() {
      st100State.cacheKey = '';
      st100State.fastBaseKey = '';
      if (lwChart && st100Series) {
        syncNativeSt100All(candles, currentSym, st100HaloSeries, st100Series, true);
      } else {
        renderDrawings();
      }
      if (typeof extraPanes !== 'undefined' && extraPanes && extraPanes.length) {
        for (var i = 0; i < extraPanes.length; i++) {
          var ep = extraPanes[i];
          if (ep && ep.st100Series && ep.candles && ep.candles.length) {
            syncNativeSt100All(ep.candles, ep.sym, ep.st100HaloSeries, ep.st100Series, false);
          }
        }
      }
      if (typeof autoChart !== 'undefined' && autoChart && autoChart.st100Series && autoChart.candles && autoChart.candles.length) {
        syncNativeSt100All(autoChart.candles, autoChart.sym, autoChart.st100HaloSeries, autoChart.st100Series, false);
      }
    }

    function syncSt100Ui() {
      var on = !!st100State.enabled;
      var isUp = st100State.lastDir !== -1;
      var pN = Number(st100State.period) || 10;
      var mN = Number(st100State.multiplier) || 2;
      if (elSt100Btn) {
        elSt100Btn.classList.toggle('st100-up', on && isUp);
        elSt100Btn.classList.toggle('st100-dn', on && !isUp);
      }
      if (elSt100MiniLbl) {
        elSt100MiniLbl.textContent = on ? (isUp ? 'BUY' : 'SELL') : ('ST' + pN + ',' + mN);
      }
      var chip = document.getElementById('hudStIndChip');
      if (chip) {
        chip.classList.toggle('dn', on && !isUp);
        chip.classList.toggle('off', !on);
        var valStr = (on && isFinite(st100State.lastVal) && st100State.lastVal > 0)
          ? (' · ' + fmtPrice(st100State.lastVal, currentSym, false))
          : (on ? '' : ' · बंद');
        var engTag = (st100State.signalEngine !== 'classic') ? 'एडवांस एंगल्फिंग · ' : '';
        chip.textContent = '⚡ ' + engTag + 'ST(' + pN + ', ' + mN + ')' + valStr + ' ⚙';
        if (on) {
          var colUse = isUp ? (st100State.upColor || '#00FF66') : (st100State.downColor || '#FF0040');
          chip.style.color = colUse;
          chip.style.borderColor = colUse;
        } else {
          chip.style.color = '';
          chip.style.borderColor = '';
        }
      }
    }

    /* v46 Advance Engulfing + Wick-Immune Color-Locked SuperTrend Engine:
       1. Body-Only Renko Calculation: ignores outlier wicks so a red candle with a giant lower wick NEVER triggers a false BUY!
       2. Strict Candle-Color Lock: RED candles NEVER flip to BUY; GREEN candles NEVER flip to SELL (holds full straight moves!).
       3. Top Bearish Engulfing -> Instant SELL entry (exits BUY); Bottom Bullish Engulfing -> Instant BUY entry (exits SELL)!
       4. No-Repaint Live Ghost Guard: unfinished `isLiveForming` tick bricks hold trend cleanly until a real brick closes! */
    function dsmEvalAdvStStep(c, prevB, i, fpDir, fpFUp, fpFLo, fpConsecG, fpConsecR, atrVal, mult, srcKind, opts) {
      var isRnk = !!c.isRenko;
      var useBodyOnly = !!(opts.bodyOnlyRenko && isRnk);
      var effHi = useBodyOnly ? Math.max(Number(c.open), Number(c.close)) : Number(c.high);
      var effLo = useBodyOnly ? Math.min(Number(c.open), Number(c.close)) : Number(c.low);
      var oVal = Number(c.open);
      var cVal = Number(c.close);

      var srcP;
      if (useBodyOnly) {
        if (srcKind === 'close') srcP = cVal;
        else if (srcKind === 'hlc3') srcP = (effHi + effLo + cVal) / 3;
        else if (srcKind === 'ohlc4') srcP = (oVal + effHi + effLo + cVal) / 4;
        else srcP = (effHi + effLo) * 0.5;
      } else {
        srcP = dsmGetBarSrcPrice(c, srcKind);
      }

      var bUpper = srcP + mult * atrVal;
      var bLower = srcP - mult * atrVal;
      var isGreen = cVal > oVal;
      var isRed = cVal < oVal;
      var prevIsGreen = !!(prevB && Number(prevB.close) > Number(prevB.open));
      var prevIsRed = !!(prevB && Number(prevB.close) < Number(prevB.open));
      var isGhostUnfinished = !!(c.isLiveForming && opts.closedOnlySignals);

      var consecG = isGreen ? (prevIsGreen ? (fpConsecG + 1) : 1) : (isRed ? 0 : fpConsecG);
      var consecR = isRed ? (prevIsRed ? (fpConsecR + 1) : 1) : (isGreen ? 0 : fpConsecR);

      var isBearEng = false;
      var isBullEng = false;
      if (prevB) {
        if (isRnk) {
          isBearEng = isRed && (!!c.isEngulfingReversal || (prevIsGreen && cVal <= Number(prevB.open)));
          isBullEng = isGreen && (!!c.isEngulfingReversal || (prevIsRed && cVal >= Number(prevB.open)));
        } else {
          isBearEng = isRed && prevIsGreen && cVal <= Number(prevB.open) && oVal >= Number(prevB.close);
          isBullEng = isGreen && prevIsRed && cVal >= Number(prevB.open) && oVal <= Number(prevB.close);
        }
      }

      var fUp = bUpper;
      var fLo = bLower;
      var dirNow = isRed ? -1 : 1;
      var sigKind = null;

      if (i > 0 && prevB) {
        var prevClose = Number(prevB.close);
        fUp = (bUpper < fpFUp || prevClose > fpFUp) ? bUpper : fpFUp;
        fLo = (bLower > fpFLo || prevClose < fpFLo) ? bLower : fpFLo;

        if (isGhostUnfinished) {
          dirNow = fpDir;
        } else if (fpDir === 1) {
          /* Holding UPTREND: Never flip SELL on a GREEN candle when strictColorLock is ON! */
          var canFlipSell = opts.strictColorLock ? isRed : true;
          var wantSell = false;
          if (canFlipSell) {
            if (opts.useAdvEngulf) {
              if (opts.engulfFilter === 'confirm2') {
                wantSell = (consecR >= 2) || (cVal < fLo);
              } else {
                wantSell = isBearEng || (cVal < fLo);
              }
            } else {
              wantSell = (cVal < fLo);
            }
          }
          dirNow = wantSell ? -1 : 1;
          if (dirNow === -1) {
            var boxDn = Math.max(0.0001, Number(c.brickBox) || atrVal || (effHi - effLo));
            fUp = Math.max(effHi + 0.14 * boxDn, Math.min(bUpper, effHi + 0.65 * boxDn));
            sigKind = isBearEng ? 'BEAR_ENGULF' : 'ST_SELL';
          }
        } else {
          /* Holding DOWNTREND: Never flip BUY on a RED candle when strictColorLock is ON! */
          var canFlipBuy = opts.strictColorLock ? isGreen : true;
          var wantBuy = false;
          if (canFlipBuy) {
            if (opts.useAdvEngulf) {
              if (opts.engulfFilter === 'confirm2') {
                wantBuy = (consecG >= 2) || (cVal > fUp);
              } else {
                wantBuy = isBullEng || (cVal > fUp);
              }
            } else {
              wantBuy = (cVal > fUp);
            }
          }
          dirNow = wantBuy ? 1 : -1;
          if (dirNow === 1) {
            var boxUp = Math.max(0.0001, Number(c.brickBox) || atrVal || (effHi - effLo));
            fLo = Math.min(effLo - 0.14 * boxUp, Math.max(bLower, effLo - 0.65 * boxUp));
            sigKind = isBullEng ? 'BULL_ENGULF' : 'ST_BUY';
          }
        }
      }

      /* Visual Body Guard on Renko: Keep green line cleanly below body & red line cleanly above body during continuation! */
      if (useBodyOnly && !isGhostUnfinished) {
        var padB = Math.max(0.0001, (Number(c.brickBox) || atrVal || (effHi - effLo)) * 0.10);
        if (dirNow === 1 && fLo > effLo - padB) fLo = effLo - padB;
        if (dirNow === -1 && fUp < effHi + padB) fUp = effHi + padB;
      }

      var valNow = (dirNow === 1) ? fLo : fUp;
      var sigNow = (i > 0 && dirNow !== fpDir) ? (dirNow === 1 ? 'BUY' : 'SELL') : null;
      return {
        idx: i, time: c.time, origTime: c.origTime || c.time,
        open: oVal, high: Number(c.high), low: Number(c.low), close: cVal,
        val: valNow, dir: dirNow, signal: sigNow, sigKind: sigKind,
        isBearEng: isBearEng, isBullEng: isBullEng,
        atr: atrVal, fUp: fUp, fLo: fLo,
        consecG: consecG, consecR: consecR
      };
    }

    function computeSupertrend100_1(bars, symId, periodOverride, multOverride) {
      if (!bars || bars.length < 2) return [];
      var n = bars.length;
      var lastB = bars[n - 1];
      var isRnkBars = !!(lastB && lastB.isRenko);
      var _pRaw = (periodOverride !== undefined && periodOverride !== null) ? Number(periodOverride) : Number(st100State.period);
      var _mRaw = (multOverride !== undefined && multOverride !== null) ? Number(multOverride) : Number(st100State.multiplier);
      var period = isFinite(_pRaw) ? Math.max(1, Math.min(500, Math.round(_pRaw))) : 10;
      var mult = isFinite(_mRaw) ? Math.max(0, Math.min(50, _mRaw)) : 2.1;
      var srcKind = st100State.source || 'hl2';
      var atrMeth = st100State.atrMethod || 'rma';
      var opts = {
        useAdvEngulf: (st100State.signalEngine !== 'classic'),
        engulfFilter: (st100State.engulfFilter === 'confirm2') ? 'confirm2' : 'instant',
        bodyOnlyRenko: (st100State.bodyOnlyRenko !== false),
        strictColorLock: (st100State.strictColorLock !== false),
        closedOnlySignals: (st100State.closedOnlySignals !== false)
      };
      var useCache = (!activeCtxPaneUid && !periodOverride && !multOverride);
      var useAdaptiveSt = false;
      try {
        var curProfSt = window.__DSM_APP_MODE || 'manual';
        if ((curProfSt === 'replay' || (typeof replayState !== 'undefined' && replayState && replayState.active)) && window.v80RplIntel && window.v80RplIntel.enabled && window.v80RplIntel.adaptive) {
          useAdaptiveSt = true;
        } else if (curProfSt === 'autobot' && window.v81Pipeline && window.v81Pipeline.autobotPromoted && window.v81Pipeline.autobotCfg && window.v81Pipeline.autobotCfg.useIntel && window.v81Pipeline.autobotCfg.adaptive) {
          useAdaptiveSt = true;
        }
      } catch (e) {}
      var stTag = (isRnkBars ? 'R' : 'C') + period + '_' + mult + '_' + srcKind + '_' + atrMeth
        + '_' + (opts.useAdvEngulf ? 'E' : 'S') + '_' + opts.engulfFilter
        + '_' + (opts.bodyOnlyRenko ? '1' : '0') + (opts.strictColorLock ? '1' : '0') + (opts.closedOnlySignals ? '1' : '0')
        + (useAdaptiveSt ? '_ADP1' : '_ADP0');
      var key = (symId || currentSym) + '|' + (currentTf || '5m') + '|' + stTag + '|' + n + '|' + lastB.time + '|' + lastB.high + '|' + lastB.low + '|' + lastB.close + '|' + (lastB.isLiveForming ? 'G' : 'F');
      if (useCache && st100State.cacheKey === key && st100State.cacheArr.length === n) {
        return st100State.cacheArr;
      }

      /* O(1) Incremental Fast Path for Wilder RMA on live tick! */
      var basePrefix = (symId || currentSym) + '|' + (currentTf || '5m') + '|' + stTag + '|' + n + '|' + lastB.time;
      if (useCache && !useAdaptiveSt && atrMeth === 'rma' && st100State.fastBaseKey === basePrefix && st100State.cacheArr.length === n && st100State.fastPrev) {
        var fp = st100State.fastPrev;
        var k = n - 1;
        var prevBarL = bars[k - 1];
        var useBL = !!(opts.bodyOnlyRenko && lastB.isRenko);
        var eHiL = useBL ? Math.max(Number(lastB.open), Number(lastB.close)) : Number(lastB.high);
        var eLoL = useBL ? Math.min(Number(lastB.open), Number(lastB.close)) : Number(lastB.low);
        var trL = Math.max(0.0001, eHiL - eLoL, Math.abs(eHiL - fp.close), Math.abs(eLoL - fp.close));
        var atrL = (k < period) ? (((fp.atr * k) + trL) / (k + 1)) : (((fp.atr * (period - 1)) + trL) / period);
        st100State.cacheArr[k] = dsmEvalAdvStStep(lastB, prevBarL, k, fp.dir, fp.fUp, fp.fLo, fp.consecG || 0, fp.consecR || 0, atrL, mult, srcKind, opts);
        st100State.cacheKey = key;
        return st100State.cacheArr;
      }

      var trArr = new Array(n);
      var atr = new Array(n);
      var out = new Array(n);
      var smaSum = 0;

      for (var i = 0; i < n; i++) {
        var c = bars[i];
        var useBodyI = !!(opts.bodyOnlyRenko && c.isRenko);
        var eHi = useBodyI ? Math.max(Number(c.open), Number(c.close)) : Number(c.high);
        var eLo = useBodyI ? Math.min(Number(c.open), Number(c.close)) : Number(c.low);
        var trVal;
        if (i === 0) {
          trVal = Math.max(0.0001, eHi - eLo);
        } else {
          var pc = Number(bars[i - 1].close);
          trVal = Math.max(0.0001, eHi - eLo, Math.abs(eHi - pc), Math.abs(eLo - pc));
        }
        trArr[i] = trVal;

        if (atrMeth === 'sma') {
          smaSum += trVal;
          if (i >= period) smaSum -= trArr[i - period];
          atr[i] = smaSum / Math.min(i + 1, period);
        } else {
          if (i === 0) atr[i] = trVal;
          else if (i < period) atr[i] = ((atr[i - 1] * i) + trVal) / (i + 1);
          else atr[i] = ((atr[i - 1] * (period - 1)) + trVal) / period;
        }

        var effMultI = mult;
        if (useAdaptiveSt && mult > 0 && i >= 20) {
          var aSum20 = 0;
          for (var ai = i - 20; ai < i; ai++) aSum20 += atr[ai];
          var avgAtr20 = aSum20 / 20;
          if (avgAtr20 > 0) {
            var vrAtr = Math.max(0.70, Math.min(1.45, atr[i] / avgAtr20));
            effMultI = Number((mult * (0.85 + 0.15 * vrAtr)).toFixed(4));
          }
        }
        var prevOut = (i > 0) ? out[i - 1] : null;
        out[i] = dsmEvalAdvStStep(
          c, (i > 0 ? bars[i - 1] : null), i,
          prevOut ? prevOut.dir : 1,
          prevOut ? prevOut.fUp : 0,
          prevOut ? prevOut.fLo : 0,
          prevOut ? prevOut.consecG : 0,
          prevOut ? prevOut.consecR : 0,
          atr[i], effMultI, srcKind, opts
        );
      }

      if (useCache) {
        st100State.cacheKey = key;
        st100State.cacheArr = out;
        st100State.fastBaseKey = basePrefix;
        if (n >= 2) {
          var p2 = out[n - 2];
          st100State.fastPrev = {
            close: p2.close, atr: p2.atr, fUp: p2.fUp, fLo: p2.fLo,
            dir: p2.dir, consecG: p2.consecG, consecR: p2.consecR
          };
        }
      }
      return out;
    }

    function buildSt100Markers(arr) {
      var markers = [];
      if (!st100State.showSignals || !arr || arr.length < 2) return markers;
      var upC = st100State.upColor || '#00FF66';
      var dnC = st100State.downColor || '#FF0040';
      for (var i = 1; i < arr.length; i++) {
        var it = arr[i];
        if (!it.signal) continue;
        var isBuy = it.signal === 'BUY';
        markers.push({
          time: it.time,
          position: isBuy ? 'belowBar' : 'aboveBar',
          color: isBuy ? upC : dnC,
          shape: isBuy ? 'arrowUp' : 'arrowDown',
          text: isBuy ? 'BUY' : 'SELL',
          size: 1
        });
      }
      return markers;
    }

    function syncNativeSt100All(bars, symId, haloSer, mainSer, isMain) {
      if (!mainSer) return;
      if (!st100State.enabled || !bars || bars.length < 2) {
        try {
          if (haloSer) { haloSer.applyOptions({ visible: false }); haloSer.setData([]); }
          mainSer.applyOptions({ visible: false });
          mainSer.setData([]);
          mainSer.setMarkers([]);
        } catch (e) {}
        if (isMain) syncSt100Ui();
        return;
      }

      var arr = computeSupertrend100_1(bars, symId);
      if (!arr || arr.length < 2) return;

      var upC = st100State.upColor || '#00FF66';
      var dnC = st100State.downColor || '#FF0040';
      var lwVal = Math.max(1, Math.min(4, Math.round(Number(st100State.lineWidth) || 3)));
      var haloOn = (st100State.showHalo !== false);

      var haloData = new Array(arr.length);
      var lineData = new Array(arr.length);
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        var col = it.dir === 1 ? upC : dnC;
        haloData[i] = { time: it.time, value: it.val };
        lineData[i] = { time: it.time, value: it.val, color: col };
      }

      var last = arr[arr.length - 1];
      var lastCol = last.dir === 1 ? upC : dnC;
      try {
        if (haloSer) {
          haloSer.applyOptions({ visible: haloOn, lineWidth: lwVal + 1 });
          haloSer.setData(haloOn ? haloData : []);
        }
        mainSer.applyOptions({ visible: true, color: lastCol, lineWidth: lwVal });
        mainSer.setData(lineData);
        mainSer.setMarkers(buildSt100Markers(arr));
        mainSer._st100LastCount = arr.length;
        mainSer._st100LastSig = last.signal || '';
      } catch (e) {}

      if (isMain) {
        st100State.lastDir = last.dir;
        st100State.lastVal = last.val;
        syncSt100Ui();
      }
    }

    function syncNativeSt100Tick(bars, symId, haloSer, mainSer, isMain) {
      if (!mainSer || !st100State.enabled || !bars || bars.length < 2) return;
      var arr = computeSupertrend100_1(bars, symId);
      if (!arr || arr.length < 2) return;
      var last = arr[arr.length - 1];
      var upC = st100State.upColor || '#00FF66';
      var dnC = st100State.downColor || '#FF0040';
      var col = last.dir === 1 ? upC : dnC;
      try {
        if (mainSer._st100LastCount && Math.abs(arr.length - mainSer._st100LastCount) > 1) {
          syncNativeSt100All(bars, symId, haloSer, mainSer, isMain);
          return;
        }
        if (haloSer && st100State.showHalo !== false) haloSer.update({ time: last.time, value: last.val });
        mainSer.update({ time: last.time, value: last.val, color: col });
        if (isMain && st100State.lastDir !== last.dir) {
          mainSer.applyOptions({ color: col });
        }
        var sigNow = last.signal || '';
        if (mainSer._st100LastCount !== arr.length || mainSer._st100LastSig !== sigNow) {
          mainSer.setMarkers(buildSt100Markers(arr));
          mainSer._st100LastCount = arr.length;
          mainSer._st100LastSig = sigNow;
        }
      } catch (e) {
        syncNativeSt100All(bars, symId, haloSer, mainSer, isMain);
      }

      if (isMain) {
        var dirChanged = (st100State.lastDir !== last.dir);
        st100State.lastDir = last.dir;
        st100State.lastVal = last.val;
        if (dirChanged) syncSt100Ui();
      }
    }

    function drawSupertrend100_1Overlay(ctx, b) {
      if (lwChart) return;
      if (!st100State.enabled || !candles || candles.length < 2) return;

      var arr = computeSupertrend100_1(candles, currentSym);
      if (!arr || arr.length < 2) return;

      var UP_COL = st100State.upColor || '#00FF66';
      var DN_COL = st100State.downColor || '#FF0040';
      var lwVal = Math.max(1, Math.min(4, Number(st100State.lineWidth) || 3));
      var startIdx = Math.max(0, arr.length - 75);
      var pts = [];
      for (var i = startIdx; i < arr.length; i++) {
        var it = arr[i];
        var x = timeToX(it.time);
        var y = priceToY(it.val);
        if (x === null || y === null || !isFinite(x) || !isFinite(y)) continue;
        pts.push({ x: x, y: y, dir: it.dir, signal: it.signal });
      }
      if (pts.length < 2) return;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, b.plotW, b.plotH);
      ctx.clip();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (st100State.showHalo !== false) {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = lwVal + 2;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (var p1 = 1; p1 < pts.length; p1++) ctx.lineTo(pts[p1].x, pts[p1].y);
        ctx.stroke();
      }

      for (var k = 1; k < pts.length; k++) {
        ctx.strokeStyle = pts[k].dir === 1 ? UP_COL : DN_COL;
        ctx.lineWidth = lwVal;
        ctx.beginPath();
        ctx.moveTo(pts[k - 1].x, pts[k - 1].y);
        ctx.lineTo(pts[k].x, pts[k].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* ================= EXTENSIBLE INDICATOR DOUBLE-TAP HIT-TEST & ORIGINAL SETTINGS MODAL ================= */
    function dsmPointToSegDist(px, py, x1, y1, x2, y2) {
      var dx = x2 - x1, dy = y2 - y1;
      var len2 = dx * dx + dy * dy;
      if (len2 < 0.0001) return Math.hypot(px - x1, py - y1);
      var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function hitTestChartIndicator(sx, sy) {
      if (!candles || candles.length < 2) return null;
      var tRaw = xToTime(sx);
      var lg = timeToLogical(tRaw);
      var cIdx = Math.round(lg);

      /* Check SuperTrend Line with finger-friendly 24px touch corridor! */
      if (st100State.enabled) {
        var stArr = computeSupertrend100_1(candles, currentSym);
        if (stArr && stArr.length >= 2) {
          var minD = Infinity;
          var iStart = Math.max(0, cIdx - 3);
          var iEnd = Math.min(stArr.length - 1, cIdx + 3);
          for (var i = iStart; i <= iEnd; i++) {
            var xA = timeToX(stArr[i].time);
            var yA = priceToY(stArr[i].val);
            if (xA === null || yA === null) continue;
            var dPt = Math.hypot(sx - xA, sy - yA);
            if (dPt < minD) minD = dPt;
            if (i + 1 <= iEnd) {
              var xB = timeToX(stArr[i + 1].time);
              var yB = priceToY(stArr[i + 1].val);
              if (xB !== null && yB !== null) {
                var dSeg = dsmPointToSegDist(sx, sy, xA, yA, xB, yB);
                if (dSeg < minD) minD = dSeg;
              }
            }
          }
          if (minD <= 24) return 'supertrend';
        }
      }
      return null;
    }

    function renderIndicatorSettingsModal() {
      var body = document.getElementById('indSetBody');
      var tIn = document.getElementById('indTabInputs');
      var tSt = document.getElementById('indTabStyle');
      var titleEl = document.getElementById('indSetTitle');
      if (!body) return;

      var isInputs = (indSettingsCtx.tab !== 'style');
      if (tIn) tIn.classList.toggle('active', isInputs);
      if (tSt) tSt.classList.toggle('active', !isInputs);
      if (titleEl) titleEl.textContent = '⚡ सुपरट्रेंड (' + st100State.period + ', ' + st100State.multiplier + ') — ओरिजिनल सेटिंग';

      function indColorDots(activeCol, kind) {
        return IND_STYLE_COLORS.map(function(col) {
          var act = (String(activeCol).toLowerCase() === col.toLowerCase()) ? ' active' : '';
          return '<button class="bs-dot' + act + '" style="background:' + col + ';" onclick="indSetColor(\'' + kind + '\',\'' + col + '\',event)"></button>';
        }).join('') + '<input class="bs-col-pick" type="color" value="' + (activeCol || '#00FF66') + '" onchange="indSetColor(\'' + kind + '\',this.value,event)" />';
      }

      if (isInputs) {
        var curSrc = st100State.source || 'hl2';
        var curMeth = st100State.atrMethod || 'rma';
        var isAdvEng = (st100State.signalEngine !== 'classic');
        var isConf2 = (st100State.engulfFilter === 'confirm2');
        var isBodyOnly = (st100State.bodyOnlyRenko !== false);
        var isColorLock = (st100State.strictColorLock !== false);
        var isClosedOnly = (st100State.closedOnlySignals !== false);
        body.innerHTML =
          '<div class="bs-sec" style="border-color:rgba(0,255,102,0.52);">' +
            '<div class="bs-lbl"><span style="color:#00FF66;">सिग्नल इंजन (Signal Engine)</span><span style="color:#FFE047;">' + (isAdvEng ? 'एडवांस एंगल्फिंग' : 'सामान्य ST') + '</span></div>' +
            '<div class="ct-meth-row">' +
              '<button class="ct-meth-btn' + (isAdvEng ? ' active' : '') + '" onclick="indSetSignalEngine(\'engulfing_adv\',event)">⚡ एडवांस एंगल्फिंग</button>' +
              '<button class="ct-meth-btn' + (!isAdvEng ? ' active' : '') + '" onclick="indSetSignalEngine(\'classic\',event)">📊 सामान्य सुपरट्रेंड</button>' +
            '</div>' +
            (isAdvEng ? (
              '<div class="bs-lbl" style="margin-top:3px;"><span>साइडवेज़ / रिवर्सल फ़िल्टर</span><span style="color:#00FFAA;">' + (isConf2 ? '2-बॉक्स / ST पुष्टि' : 'तुरंत टॉप/बॉटम') + '</span></div>' +
              '<div class="ct-meth-row">' +
                '<button class="ct-meth-btn' + (!isConf2 ? ' active' : '') + '" onclick="indSetEngulfFilter(\'instant\',event)">⚡ तुरंत एंगल्फिंग</button>' +
                '<button class="ct-meth-btn' + (isConf2 ? ' active' : '') + '" onclick="indSetEngulfFilter(\'confirm2\',event)">🛡 2-बॉक्स फ़िल्टर</button>' +
              '</div>'
            ) : '') +
            '<div class="bs-lbl" style="margin-top:3px;"><span>रेंको बॉडी-ओनली (विक सुरक्षा)</span>' +
              '<button class="ct-chip' + (isBodyOnly ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'bodyOnlyRenko\',event)">' + (isBodyOnly ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
            '<div class="bs-lbl"><span>रंग लॉक (लाल पर BUY नहीं)</span>' +
              '<button class="ct-chip' + (isColorLock ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'strictColorLock\',event)">' + (isColorLock ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
            '<div class="bs-lbl"><span>केवल क्लोज़्ड कैंडल सिग्नल</span>' +
              '<button class="ct-chip' + (isClosedOnly ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'closedOnlySignals\',event)">' + (isClosedOnly ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>एटीआर लंबाई (ATR Length)</span><span style="color:#FFE047;">वर्तमान: ' + st100State.period + '</span></div>' +
            '<div class="ct-inp-row">' +
              '<input id="indStPerInp" class="ct-inp" type="number" min="1" max="500" step="1" value="' + st100State.period + '" onchange="indApplyInputs(event)" />' +
              '<button class="ct-apply-btn" onclick="indApplyInputs(event)">लागू</button>' +
            '</div>' +
            '<div class="bs-lbl" style="margin-top:2px;"><span>गुणक (0.0 से 50.0 — 100% मुक्त)</span><span style="color:#00FF66;">वर्तमान: ' + st100State.multiplier + '</span></div>' +
            '<div class="ct-inp-row">' +
              '<input id="indStMultInp" class="ct-inp" type="number" min="0" max="50" step="0.1" value="' + st100State.multiplier + '" onchange="indApplyInputs(event)" />' +
              '<button class="ct-apply-btn" onclick="indApplyInputs(event)">लागू</button>' +
            '</div>' +
            '<div class="bs-lbl" style="margin-top:2px;"><span>त्वरित प्रीसेट (1 टैप में सेट)</span></div>' +
            '<div class="ct-chips">' +
              [[10,2.1],[1,1],[10,0],[10,2],[7,3]].map(function(pr) {
                var act = (Number(st100State.period) === pr[0] && Math.abs(Number(st100State.multiplier) - pr[1]) < 0.01);
                return '<button class="ct-chip' + (act ? ' active' : '') + '" onclick="indQuickPreset(' + pr[0] + ',' + pr[1] + ',event)">' + pr[0] + ',' + pr[1] + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>कीमत स्रोत (Source)</span><span style="color:#FFE047;">' + curSrc.toUpperCase() + '</span></div>' +
            '<div class="ct-chips" style="grid-template-columns:repeat(4,1fr);">' +
              [['hl2','HL2'],['close','Close'],['hlc3','HLC3'],['ohlc4','OHLC4']].map(function(s) {
                return '<button class="ct-chip' + (curSrc === s[0] ? ' active' : '') + '" onclick="indSetSource(\'' + s[0] + '\',event)">' + s[1] + '</button>';
              }).join('') +
            '</div>' +
            '<div class="bs-lbl" style="margin-top:2px;"><span>एटीआर गणना विधि (ATR Method)</span></div>' +
            '<div class="ct-meth-row">' +
              '<button class="ct-meth-btn' + (curMeth === 'rma' ? ' active' : '') + '" onclick="indSetAtrMethod(\'rma\',event)">RMA (ओरिजिनल)</button>' +
              '<button class="ct-meth-btn' + (curMeth === 'sma' ? ' active' : '') + '" onclick="indSetAtrMethod(\'sma\',event)">SMA (साधारण)</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-foot">' +
            '<button class="bs-btn" onclick="indResetOriginal(10,3,event)">↺ मूल (10, 3)</button>' +
            '<button class="bs-btn gold" onclick="indResetOriginal(10,2,event)">⚡ सेट (10, 2)</button>' +
            '<button class="bs-btn green" onclick="closeIndicatorSettingsModal(event)">ठीक</button>' +
          '</div>';
      } else {
        var lwNow = Number(st100State.lineWidth) || 3;
        body.innerHTML =
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>तेज़ी रेखा रंग (Up Trend)</span></div>' +
            '<div class="bs-col-row">' + indColorDots(st100State.upColor, 'up') + '</div>' +
            '<div class="bs-lbl"><span>मंदी रेखा रंग (Down Trend)</span></div>' +
            '<div class="bs-col-row">' + indColorDots(st100State.downColor, 'dn') + '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>रेखा की मोटाई (Line Width)</span><span style="color:#FFE047;">' + lwNow + 'px</span></div>' +
            '<div class="ct-chips" style="grid-template-columns:repeat(4,1fr);">' +
              [1, 2, 3, 4].map(function(w) {
                return '<button class="ct-chip' + (lwNow === w ? ' active' : '') + '" onclick="indSetLineWidth(' + w + ',event)">' + w + 'px</button>';
              }).join('') +
            '</div>' +
            '<div class="bs-lbl" style="margin-top:3px;"><span>BUY / SELL सिग्नल लेबल</span>' +
              '<button class="ct-chip' + (st100State.showSignals ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'showSignals\',event)">' + (st100State.showSignals ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
            '<div class="bs-lbl"><span>आउटलाइन ग्लो (Black Halo)</span>' +
              '<button class="ct-chip' + (st100State.showHalo !== false ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'showHalo\',event)">' + (st100State.showHalo !== false ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
            '<div class="bs-lbl"><span>इंडिकेटर दृश्यता (Visibility)</span>' +
              '<button class="ct-chip' + (st100State.enabled ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'enabled\',event)">' + (st100State.enabled ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-foot">' +
            '<button class="bs-btn" onclick="indResetOriginal(10,3,event)">↺ मूल (10, 3)</button>' +
            '<button class="bs-btn gold" onclick="indResetOriginal(10,2,event)">⚡ सेट (10, 2)</button>' +
            '<button class="bs-btn green" onclick="closeIndicatorSettingsModal(event)">ठीक</button>' +
          '</div>';
      }
    }

    function openIndicatorSettingsModal(indId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      closeAllPopovers();
      indSettingsCtx.open = true;
      indSettingsCtx.indId = indId || 'supertrend';
      renderIndicatorSettingsModal();
      var bd = document.getElementById('indSettingsBackdrop');
      if (bd) bd.classList.add('open');
    }
    window.openIndicatorSettingsModal = openIndicatorSettingsModal;

    window.closeIndicatorSettingsModal = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      indSettingsCtx.open = false;
      var bd = document.getElementById('indSettingsBackdrop');
      if (bd) bd.classList.remove('open');
    };

    window.setIndSettingsTab = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      indSettingsCtx.tab = (tab === 'style') ? 'style' : 'inputs';
      renderIndicatorSettingsModal();
    };

    window.indApplyInputs = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var pEl = document.getElementById('indStPerInp');
      var mEl = document.getElementById('indStMultInp');
      var _pv = Number(pEl ? pEl.value : st100State.period);
      var _mv = Number(mEl ? mEl.value : st100State.multiplier);
      var p = isFinite(_pv) ? Math.max(1, Math.min(500, Math.round(_pv))) : 10;
      var m = isFinite(_mv) ? Math.max(0, Math.min(50, _mv)) : 2.1;
      st100State.period = p;
      st100State.multiplier = m;
      chartTypeState.stPeriod = p;
      chartTypeState.stMult = m;
      saveSt100State();
      saveChartTypeState();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
      showSmartToast('⚡ सुपरट्रेंड अपडेट: (' + p + ', ' + m + ')');
    };

    window.indQuickPreset = function(p, m, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.period = p;
      st100State.multiplier = m;
      chartTypeState.stPeriod = p;
      chartTypeState.stMult = m;
      saveSt100State();
      saveChartTypeState();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
      showSmartToast('⚡ सुपरट्रेंड प्रीसेट: (' + p + ', ' + m + ')');
    };

    window.indSetSource = function(src, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.source = src;
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
    };

    window.indSetAtrMethod = function(meth, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.atrMethod = (meth === 'sma') ? 'sma' : 'rma';
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
    };

    window.indSetColor = function(kind, col, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (kind === 'up') st100State.upColor = col;
      else st100State.downColor = col;
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
    };

    window.indSetLineWidth = function(w, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.lineWidth = Math.max(1, Math.min(4, Math.round(Number(w) || 3)));
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
    };

    window.indToggleFlag = function(key, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State[key] = !st100State[key];
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
    };

    window.indSetSignalEngine = function(eng, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.signalEngine = (eng === 'classic') ? 'classic' : 'engulfing_adv';
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
      showSmartToast(st100State.signalEngine === 'engulfing_adv'
        ? '⚡ एडवांस एंगल्फिंग सिग्नल इंजन चालू'
        : '📊 सामान्य सुपरट्रेंड इंजन चालू');
    };

    window.indSetEngulfFilter = function(flt, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.engulfFilter = (flt === 'confirm2') ? 'confirm2' : 'instant';
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
      showSmartToast(st100State.engulfFilter === 'confirm2'
        ? '🛡 2-बॉक्स साइडवेज़ फ़िल्टर चालू'
        : '⚡ तुरंत एंगल्फिंग एंट्री/एग्जिट चालू');
    };

    window.indResetOriginal = function(pVal, mVal, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.enabled = true;
      st100State.showSignals = true;
      st100State.signalEngine = 'engulfing_adv';
      st100State.engulfFilter = 'instant';
      st100State.bodyOnlyRenko = true;
      st100State.strictColorLock = true;
      st100State.closedOnlySignals = true;
      st100State.period = pVal;
      st100State.multiplier = mVal;
      st100State.source = 'hl2';
      st100State.atrMethod = 'rma';
      st100State.upColor = '#00FF66';
      st100State.downColor = '#FF0040';
      st100State.lineWidth = 3;
      st100State.showHalo = true;
      chartTypeState.stPeriod = pVal;
      chartTypeState.stMult = mVal;
      saveSt100State();
      saveChartTypeState();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
      showSmartToast('↺ सुपरट्रेंड (' + pVal + ', ' + mVal + ') लागू');
    };

    window.toggleSt100Indicator = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.enabled = !st100State.enabled;
      saveSt100State();
      syncSt100Ui();
      refreshAllPanesForSt100();
      showSmartToast(st100State.enabled ? ('⚡ सुपरट्रेंड (' + st100State.period + ', ' + st100State.multiplier + ') चालू') : '⚡ सुपरट्रेंड बंद');
    };

    window.setSt100Enabled = function(flag, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.enabled = !!flag;
      saveSt100State();
      syncSt100Ui();
      refreshAllPanesForSt100();
      showSmartToast(st100State.enabled ? ('⚡ सुपरट्रेंड (' + st100State.period + ', ' + st100State.multiplier + ') चालू') : '⚡ सुपरट्रेंड बंद');
    };

    window.toggleSt100Signals = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.showSignals = !st100State.showSignals;
      saveSt100State();
      syncSt100Ui();
      refreshAllPanesForSt100();
      showSmartToast(st100State.showSignals ? '⚡ BUY / SELL सिग्नल चालू' : '⚡ BUY / SELL सिग्नल बंद');
    };


