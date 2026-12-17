/* DSM PRIME v84 — 19: अलग ऑटो-चार्ट विंडो, 5-रणनीति, 14-टाइमफ्रेम स्कैनर व पैटर्न इंजन */
    /* ================= ISOLATED AUTO-TRADE METRICS & SUPERTREND (ON autoChart.candles) ================= */
    function computeAutoSupertrend(bars) {
      var arr = [];
      if (!bars || bars.length < 3) return arr;
      var n = bars.length;
      var period = (typeof st100State !== 'undefined' && st100State && isFinite(Number(st100State.period))) ? Math.max(1, Math.min(500, Math.round(Number(st100State.period)))) : 10;
      var mult = (typeof st100State !== 'undefined' && st100State && isFinite(Number(st100State.multiplier))) ? Math.max(0, Math.min(50, Number(st100State.multiplier))) : 2.1;
      var tr = new Array(n), atr = new Array(n);
      for (var i = 0; i < n; i++) {
        var c = bars[i];
        tr[i] = i === 0 ? (c.high - c.low) : Math.max(c.high - c.low, Math.abs(c.high - bars[i - 1].close), Math.abs(c.low - bars[i - 1].close));
        if (i < period - 1) atr[i] = tr[i];
        else if (i === period - 1) {
          var s = 0; for (var j = 0; j < period; j++) s += tr[j];
          atr[i] = s / period;
        } else atr[i] = ((atr[i - 1] * (period - 1)) + tr[i]) / period;
      }
      var fU = new Array(n), fL = new Array(n), dir = new Array(n), val = new Array(n);
      for (var k = 0; k < n; k++) {
        var hl2 = (bars[k].high + bars[k].low) * 0.5;
        var bU = hl2 + mult * atr[k], bL = hl2 - mult * atr[k];
        if (k === 0) { fU[k] = bU; fL[k] = bL; dir[k] = 1; val[k] = bL; }
        else {
          fU[k] = (bU < fU[k - 1] || bars[k - 1].close > fU[k - 1]) ? bU : fU[k - 1];
          fL[k] = (bL > fL[k - 1] || bars[k - 1].close < fL[k - 1]) ? bL : fL[k - 1];
          dir[k] = dir[k - 1] === 1 ? (bars[k].close < fL[k] ? -1 : 1) : (bars[k].close > fU[k] ? 1 : -1);
          val[k] = dir[k] === 1 ? fL[k] : fU[k];
        }
        arr.push({ time: bars[k].time, val: val[k], dir: dir[k], atr: atr[k] });
      }
      return arr;
    }

    function getAutoPosLivePx(pos) {
      if (!pos) return 0;
      var isOptPos = !!pos.isOpt || (String(pos.symId || '').indexOf('C-') === 0) || (String(pos.symId || '').indexOf('P-') === 0);
      var sObj = SYMBOLS[pos.symId] || registerOptionSymbol(pos.symId, pos.optMeta || null) || SYMBOLS.BTCUSD;
      var cand = 0;
      if (autoChart.sym === pos.symId && autoChart.livePx > 0 && (!isOptPos || autoChart.isOpt)) {
        cand = Number(autoChart.livePx);
      } else if (isOptPos && pos.optMeta && isFinite(pos.optMeta.mark) && pos.optMeta.mark > 0) {
        cand = Number(pos.optMeta.mark);
      } else if (sObj && isFinite(sObj.price) && sObj.price > 0) {
        cand = Number(sObj.price);
      }
      /* Strict Option Price Sanity Guard: NEVER let underlying Futures price ($48k/$90k) leak into an Option! */
      if (isOptPos) {
        var undSym = (String(pos.symId || '').indexOf('ETH') !== -1) ? 'ETHUSD' : 'BTCUSD';
        var undPx = (SYMBOLS[undSym] && SYMBOLS[undSym].price > 0) ? SYMBOLS[undSym].price : (undSym === 'ETHUSD' ? 2500 : 80000);
        if (!isFinite(cand) || cand <= 0 || cand > undPx * 0.45) {
          cand = Number(pos.entry || 0);
        }
      }
      return (isFinite(cand) && cand > 0) ? cand : Number(pos.entry || 0);
    }

    function calcAutoPosMetrics(pos, overridePx) {
      var sObj = SYMBOLS[pos.symId] || registerOptionSymbol(pos.symId, pos.optMeta || null) || SYMBOLS.BTCUSD;
      var isOptPos = !!pos.isOpt || (String(pos.symId || '').indexOf('C-') === 0) || (String(pos.symId || '').indexOf('P-') === 0);
      var livePx = (isFinite(overridePx) && overridePx > 0) ? Number(overridePx) : getAutoPosLivePx(pos);
      var isLong = pos.side === 'long';
      var qty = (pos.lots || 1) * (pos.contractSize || sObj.contractSize);
      var diff = isLong ? (livePx - pos.entry) : (pos.entry - livePx);
      var grossUsd = diff * qty;

      /* Official Delta Exchange India Charges (2-Leg Fee + 18% GST + 8-Hour Futures Funding) */
      var feeUsd = 0;
      var fundingUsd = 0;
      if (isOptPos) {
        var undSymM = (String(pos.symId || '').indexOf('ETH') !== -1) ? 'ETHUSD' : 'BTCUSD';
        var spotPxM = (SYMBOLS[undSymM] && SYMBOLS[undSymM].price > 0) ? SYMBOLS[undSymM].price : (undSymM === 'ETHUSD' ? 2500 : 80000);
        var leg1Opt = Math.min(0.0001 * spotPxM * qty, 0.05 * pos.entry * qty) * 1.18;
        var leg2Opt = Math.min(0.0001 * spotPxM * qty, 0.05 * livePx * qty) * 1.18;
        feeUsd = leg1Opt + leg2Opt;
      } else {
        var futFeeRate = 0.0005 * 1.18;
        feeUsd = ((pos.entry * qty) + (livePx * qty)) * futFeeRate;
        var nowSecM = Math.floor(Date.now() / 1000);
        var fStepsM = (pos.entryTime && nowSecM > pos.entryTime)
          ? Math.max(0, Math.floor(nowSecM / 28800) - Math.floor(pos.entryTime / 28800))
          : 0;
        fundingUsd = (pos.entry * qty) * 0.0001 * fStepsM;
      }

      var netUsd = grossUsd - feeUsd - fundingUsd;
      var netInr = netUsd * USD_INR;
      var maxLossInr = Math.max(1, Number(pos.marginInr || (pos.entry * qty * USD_INR)));
      if (netInr < -maxLossInr) {
        netInr = -maxLossInr;
        netUsd = netInr / USD_INR;
      }

      var slUsd = (isLong ? (pos.sl - pos.entry) : (pos.entry - pos.sl)) * qty;
      var tpUsd = (isLong ? (pos.tp - pos.entry) : (pos.entry - pos.tp)) * qty;
      var riskPts = Math.max(0.01, pos.initRisk || Math.abs(pos.entry - pos.sl));
      var rewPts = Math.abs(pos.tp - pos.entry);
      return {
        livePx: livePx, isLong: isLong, qty: qty,
        entry: pos.entry, sl: pos.sl, tp: pos.tp,
        grossUsd: grossUsd, grossInr: Number((grossUsd * USD_INR).toFixed(2)),
        feeUsd: feeUsd, feeInr: Number((feeUsd * USD_INR).toFixed(2)),
        fundingUsd: fundingUsd, fundingInr: Number((fundingUsd * USD_INR).toFixed(2)),
        pnlUsd: netUsd, pnlInr: Number(netInr.toFixed(2)),
        slUsd: slUsd, slInr: slUsd * USD_INR,
        tpUsd: tpUsd, tpInr: tpUsd * USD_INR,
        riskPts: riskPts, rewPts: rewPts, rr: rewPts / riskPts
      };
    }

    function getRunningAutoPositions() {
      var out = [];
      for (var i = 0; i < autoTrade.positions.length; i++) {
        var pos = autoTrade.positions[i];
        var m = calcAutoPosMetrics(pos);
        out.push({
          id: pos.id, symId: pos.symId, isOpt: !!pos.isOpt, pos: pos, isLong: m.isLong,
          entry: pos.entry, livePx: m.livePx, tp: pos.tp, sl: pos.sl,
          marginInr: pos.marginInr, lots: pos.lots, leverage: pos.leverage,
          pnlUsd: m.pnlUsd, pnlInr: m.pnlInr,
          stratId: pos.stratId, basisReason: pos.basisReason
        });
      }
      return out;
    }

    function syncAutoTradeChrome() {
      var isOn = !!autoTrade.enabled && !autoTrade.halted;
      var isHalt = !!autoTrade.halted;
      var activeCnt = countActiveAtStrategies();
      var running = getRunningAutoPositions();
      var openUpnl = 0;
      for (var ri = 0; ri < running.length; ri++) openUpnl += running[ri].pnlInr;

      if (elAutoTradeBtn) {
        elAutoTradeBtn.classList.toggle('active', autoTradeOpen && !isOn && !isHalt);
        elAutoTradeBtn.classList.toggle('bot-on', isOn);
        elAutoTradeBtn.classList.toggle('bot-halt', isHalt);
      }
      if (elAtStatusPill) {
        if (isHalt) {
          elAtStatusPill.className = 'at-status-pill halt';
          elAtStatusPill.textContent = '⛔ रिस्क लॉक';
        } else if (isOn) {
          var sTag = (autoTrade.strategies.dsmautobot && autoTrade.strategies.st1001) ? 'DSM + ST100' : (autoTrade.strategies.dsmautobot ? 'DSMAUTOBOT' : 'ST(100,1)');
          elAtStatusPill.className = 'at-status-pill on';
          elAtStatusPill.textContent = (replayState.active ? '● रीप्ले · ' : '● 24x7 · ') + sTag;
        } else {
          elAtStatusPill.className = 'at-status-pill off';
          elAtStatusPill.textContent = '● बंद';
        }
      }
      if (elAtInlineStatus && elAtInlineStatusTxt) {
        elAtInlineStatus.classList.toggle('halted', isHalt);
        elAtInlineStatus.classList.toggle('off', !isOn && !isHalt);
        if (isHalt) {
          elAtInlineStatusTxt.textContent = '⛔ रिस्क लॉक · आज ' + fmtSignedInr(autoTrade.dailyPnlInr) + ' · ' + (autoTrade.haltReason || '');
        } else if (isOn) {
          var liveTxt = running.length
            ? ('चल रहा: ' + running.length + ' (' + fmtSignedInr(openUpnl) + ')')
            : (((autoTrade.strategies.dsmautobot && autoTrade.strategies.st1001) ? 'DSM + ST100' : (autoTrade.strategies.dsmautobot ? 'DSMAUTOBOT' : 'ST(100,1)')) + ' स्कैनर · ' + (autoTrade.useCalcRules ? (autoTrade.calcBaseRiskPct + '% रिस्क') : (autoTrade.capitalPct + '%')));
          elAtInlineStatusTxt.textContent = 'AUTO 24x7 · ' + liveTxt + ' · आज ' + fmtSignedInr(autoTrade.dailyPnlInr);
        } else {
          elAtInlineStatusTxt.textContent = 'ऑटो इंजन बंद है · आज ' + fmtSignedInr(autoTrade.dailyPnlInr) + ' · ट्रेड ' + autoTrade.tradesToday;
        }
      }
      if (elAtMasterBtn) {
        if (isOn) {
          elAtMasterBtn.className = 'at-master-btn stop';
          elAtMasterBtn.textContent = '⏸ ऑटो-ट्रेड बंद करें';
        } else {
          elAtMasterBtn.className = 'at-master-btn start';
          elAtMasterBtn.textContent = isHalt ? '🔓 अनलॉक और चालू करें' : '▶ ऑटो-ट्रेड चालू करें';
        }
      }
      if (elAtOpenChartBtn) {
        elAtOpenChartBtn.textContent = autoChart.open
          ? ('📊 अलग ऑटो चार्ट खुला है (' + autoChart.sym + ' · ' + autoChart.tf + ')')
          : ('📈 अलग ऑटो-ट्रेड चार्ट विंडो खोलें (Delta Live)');
      }
    }

    /* ================= SEPARATE DEDICATED AUTO-TRADE DELTA CHART WINDOW ENGINE ================= */
    function initAutoChartInstance() {
      if (autoChart.chart || !window.LightweightCharts || !elAcLwChart) return;
      var sObj = SYMBOLS[autoChart.sym] || registerOptionSymbol(autoChart.sym, autoChart.optMeta) || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      autoChart.chart = LightweightCharts.createChart(elAcLwChart, {
        width: Math.max(220, elAcChartWrap.clientWidth || 420),
        height: Math.max(160, elAcChartWrap.clientHeight || 320),
        layout: {
          background: { type: 'solid', color: '#000000' },
          textColor: '#FFFFFF',
          fontSize: 10.5,
          attributionLogo: false,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        },
        grid: { vertLines: { visible: false }, horzLines: { visible: false } },
        crosshair: { mode: 0 },
        rightPriceScale: {
          autoScale: true,
          borderColor: '#4A556E',
          textColor: '#FFFFFF',
          minimumWidth: 70,
          scaleMargins: { top: 0.12, bottom: 0.22 }
        },
        timeScale: {
          borderColor: '#4A556E',
          timeVisible: true,
          secondsVisible: false,
          rightOffset: 8,
          barSpacing: 8
        },
        localization: { timeFormatter: function(ts) { return fmtIstTime(ts); } }
      });

      autoChart.series = autoChart.chart.addCandlestickSeries({
        upColor: '#00FFAA',
        downColor: '#FF2E54',
        borderUpColor: '#00FFAA',
        borderDownColor: '#FF3B5C',
        wickUpColor: '#00FFAA',
        wickDownColor: '#FF4769',
        lastValueVisible: false,
        priceLineVisible: false,
        priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 }
      });

      /* 50% Color Contrast Volume Bars on Dedicated Auto-Trade Chart too! */
      autoChart.volSeries = autoChart.chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: 'vol',
        lastValueVisible: false,
        priceLineVisible: false
      });
      autoChart.chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.80, bottom: 0 } });

      autoChart.st100HaloSeries = autoChart.chart.addLineSeries({
        color: '#000000',
        lineWidth: 4,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
        autoscaleInfoProvider: function() { return null; }
      });
      autoChart.st100Series = autoChart.chart.addLineSeries({
        color: '#00FF66',
        lineWidth: 2.8,
        title: '',
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
        priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 },
        autoscaleInfoProvider: function() { return null; }
      });

      autoChart.chart.timeScale().subscribeVisibleLogicalRangeChange(function() {
        if (autoChart.renderRaf) return;
        autoChart.renderRaf = requestAnimationFrame(function() {
          autoChart.renderRaf = 0;
          renderAutoChartOverlays();
        });
      });
    }

    function resizeAutoChartWindow() {
      if (!autoChart.open || !autoChart.chart || !elAcChartWrap) return;
      var w = elAcChartWrap.clientWidth, h = elAcChartWrap.clientHeight;
      if (w > 40 && h > 40) {
        autoChart.chart.applyOptions({ width: w, height: h });
        renderAutoChartOverlays();
      }
    }

    function syncAutoChartSymOptions() {
      if (!elAcSymSel) return;
      var opts = ['BTCUSD', 'ETHUSD'];
      if (autoChart.isOpt && opts.indexOf(autoChart.sym) === -1) opts.push(autoChart.sym);
      for (var i = 0; i < autoTrade.positions.length; i++) {
        if (opts.indexOf(autoTrade.positions[i].symId) === -1) opts.push(autoTrade.positions[i].symId);
      }
      elAcSymSel.innerHTML = opts.map(function(sy) {
        var lbl = sy === 'BTCUSD' ? 'BTCUSD' : (sy === 'ETHUSD' ? 'ETHUSD' : ('OPT ' + sy.slice(0, 12)));
        return '<option value="' + sy + '"' + (sy === autoChart.sym ? ' selected' : '') + '>' + lbl + '</option>';
      }).join('');
      if (elAcTfSel) elAcTfSel.value = autoChart.tf;
      if (elAcSymLbl) elAcSymLbl.textContent = autoChart.sym;
      if (elAcTypeBadge) {
        if (autoChart.isOpt) {
          var isC = autoChart.optMeta ? !!autoChart.optMeta.isCall : (autoChart.sym.indexOf('C-') === 0);
          elAcTypeBadge.textContent = isC ? 'AUTO · CE' : 'AUTO · PE';
        } else {
          elAcTypeBadge.textContent = 'AUTO · DELTA';
        }
      }
    }

    function applyAutoChartBars(bars) {
      if (!bars || !bars.length) return;
      var clean = [], lt = -1;
      for (var i = 0; i < bars.length; i++) {
        if (bars[i].time === lt) continue;
        lt = bars[i].time;
        clean.push(bars[i]);
      }
      autoChart.candles = clean;
      autoChart.stCache = computeAutoSupertrend(clean);
      var last = clean[clean.length - 1];
      autoChart.livePx = last.close;
      var sObj = SYMBOLS[autoChart.sym] || registerOptionSymbol(autoChart.sym, autoChart.optMeta) || SYMBOLS.BTCUSD;
      if (sObj && autoChart.livePx > 0) sObj.price = autoChart.livePx;

      if (autoChart.series) {
        var dec = sObj.dec || 1;
        autoChart.series.applyOptions({ priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 } });
        autoChart.series.setData(clean.map(function(b) { return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }; }));
        if (autoChart.volSeries) {
          try { autoChart.volSeries.setData(clean.map(candleToVolBar)); } catch (e) {}
        }
        if (typeof syncNativeSt100All === 'function' && autoChart.st100Series) {
          autoChart.st100Series.applyOptions({ priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 } });
          syncNativeSt100All(clean, autoChart.sym, autoChart.st100HaloSeries, autoChart.st100Series, false);
        }
        var n = clean.length;
        if (n > 55) autoChart.chart.timeScale().setVisibleLogicalRange({ from: n - 55, to: n + 7 });
        else autoChart.chart.timeScale().fitContent();
      }
      renderAutoChartOverlays();
    }

    async function loadAutoChartCandles() {
      var seq = ++autoChart.fetchSeq;
      syncAutoChartSymOptions();
      var tfObj = TF_MAP[autoChart.tf] || TF_MAP['5m'];
      var end = Math.floor(Date.now() / 1000);
      var baseSec = (TF_MAP[tfObj.deltaRes] ? TF_MAP[tfObj.deltaRes].sec : tfObj.sec);
      var start = end - baseSec * 150;

      /* Subscribe Delta WS for live Option ticks if Option */
      if (autoChart.isOpt && ws && ws.readyState === 1) {
        try {
          ws.send(JSON.stringify({ type: 'subscribe', payload: { channels: [
            { name: 'v2/ticker', symbols: [autoChart.sym] },
            { name: 'all_trades', symbols: [autoChart.sym] }
          ] } }));
        } catch (e) {}
      }

      if (autoChart.isOpt && replayState.active && replayState.phase !== 'cut') {
        applyAutoChartBars(buildDerivedOptionCandles(autoChart.optMeta, tfObj));
        return;
      }

      if (!autoChart.isOpt && autoChart.sym === currentSym && autoChart.tf === currentTf && candles.length >= 20) {
        applyAutoChartBars(candles.map(function(c) { return { time: c.time, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume || 0 }; }));
        return;
      }

      var urls = [
        'https://api.india.delta.exchange/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(autoChart.sym) + '&start=' + start + '&end=' + end,
        'https://cdn.india.deltaex.org/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(autoChart.sym) + '&start=' + start + '&end=' + end
      ];
      for (var i = 0; i < urls.length; i++) {
        try {
          var ctrl = new AbortController(); setTimeout(function() { ctrl.abort(); }, 5500);
          var r = await fetch(urls[i], { signal: ctrl.signal, cache: 'no-store' });
          if (seq !== autoChart.fetchSeq) return;
          if (!r.ok) continue;
          var j = await r.json();
          if (j && j.success && Array.isArray(j.result) && j.result.length >= 6) {
            var parsed = j.result.map(function(x) {
              return { time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) };
            }).filter(function(c) { return c.time && isFinite(c.open) && isFinite(c.close); });
            parsed.sort(function(a, b) { return a.time - b.time; });
            if (parsed.length >= 6) {
              applyAutoChartBars(parsed);
              return;
            }
          }
        } catch (e) {}
      }

      if (seq !== autoChart.fetchSeq) return;
      if (autoChart.isOpt) {
        applyAutoChartBars(buildDerivedOptionCandles(autoChart.optMeta, tfObj));
      } else {
        applyAutoChartBars(buildOfflineFallback(SYMBOLS[autoChart.sym] || SYMBOLS.BTCUSD, tfObj));
      }
    }

    function acTimeToLogical(t) {
      var arr = autoChart.candles;
      if (!arr.length) return 0;
      var n = arr.length, tfSec = (TF_MAP[autoChart.tf] || TF_MAP['5m']).sec || 300;
      if (t <= arr[0].time) return (t - arr[0].time) / tfSec;
      if (t >= arr[n - 1].time) return (n - 1) + (t - arr[n - 1].time) / tfSec;
      var lo = 0, hi = n - 1;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        if (arr[mid].time === t) return mid;
        if (arr[mid].time < t) lo = mid + 1;
        else hi = mid - 1;
      }
      var i0 = Math.max(0, hi), i1 = Math.min(n - 1, lo);
      var dt = arr[i1].time - arr[i0].time;
      return dt > 0 ? i0 + (t - arr[i0].time) / dt : i0;
    }

    function acTimeToX(t) {
      if (!autoChart.chart || !autoChart.candles.length) return null;
      var x = autoChart.chart.timeScale().logicalToCoordinate(acTimeToLogical(t));
      return (x !== null && isFinite(x)) ? x : null;
    }

    function acPriceToY(p) {
      if (!autoChart.series || !isFinite(p)) return null;
      var y = autoChart.series.priceToCoordinate(p);
      return (y !== null && isFinite(y)) ? y : null;
    }

    /* Render Live Price Line, Closing Timer, Supertrend(10,2), & Isolated Auto-Trade 1:3 Box on #autoChartWin */
    function renderAutoChartOverlays() {
      if (!autoChart.open || !autoChart.candles.length || !elAcChartWrap) return;
      var last = autoChart.candles[autoChart.candles.length - 1];
      var isUp = last.close >= last.open;
      var tfObj = TF_MAP[autoChart.tf] || TF_MAP['5m'];
      var nowSec = Math.floor(Date.now() / 1000);
      var remain = (replayState.active && replayState.phase !== 'cut') ? replayState.remainSec : (getBarEnd(nowSec, tfObj) - nowSec);
      var w = elAcChartWrap.clientWidth || 360;
      var h = elAcChartWrap.clientHeight || 260;
      var axisW = 70;
      try { var pw = autoChart.chart.priceScale('right').width(); if (pw > 40) axisW = Math.ceil(pw); } catch (e) {}
      var plotW = Math.max(80, w - axisW);
      var plotH = Math.max(80, h - 24);

      if (elAcLivePxLbl) {
        elAcLivePxLbl.textContent = '$' + fmtPrice(last.close, autoChart.sym, false);
        elAcLivePxLbl.className = 'ac-px-txt ' + (isUp ? 'up' : 'dn');
      }
      if (elAcLtPx) elAcLtPx.textContent = fmtPrice(last.close, autoChart.sym, false);
      if (elAcLtTmr) elAcLtTmr.textContent = fmtCountdown(remain);
      if (elAcLiveTag) {
        elAcLiveTag.classList.toggle('up', isUp);
        elAcLiveTag.classList.toggle('dn', !isUp);
        var ly = acPriceToY(last.close);
        if (ly !== null) {
          var cy = Math.max(18, Math.min(plotH - 18, ly));
          elAcLiveTag.style.top = cy + 'px';
          elAcLiveTag.style.width = axisW + 'px';
          elAcLiveTag.style.display = 'block';
          if (elAcLiveLine) {
            elAcLiveLine.style.top = ly + 'px';
            elAcLiveLine.style.right = axisW + 'px';
            elAcLiveLine.style.borderTopColor = isUp ? 'rgba(0, 255, 170, 0.72)' : 'rgba(255, 51, 85, 0.72)';
            elAcLiveLine.style.display = (ly >= 8 && ly <= plotH - 8) ? 'block' : 'none';
          }
        }
      }

      /* Draw Supertrend (10,2) + Active Auto-Trade Position Box on Dedicated Canvas */
      if (elAcDrawCanvas && acDrawCtx) {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var tw = Math.floor(w * dpr), th = Math.floor(h * dpr);
        if (elAcDrawCanvas.width !== tw || elAcDrawCanvas.height !== th) {
          elAcDrawCanvas.width = tw; elAcDrawCanvas.height = th;
        }
        acDrawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        acDrawCtx.clearRect(0, 0, w, h);
        acDrawCtx.save();
        acDrawCtx.beginPath(); acDrawCtx.rect(0, 0, plotW, plotH); acDrawCtx.clip();



        /* Supertrend (100, 1) now renders 100% natively in LightweightCharts with 0ms lag! */
        /* 1b. Draw User's Active Auto-Detected 2+ Low / 2+ High Trendline & Pre-Measured Target on Auto Chart */
        if (dsmOrderFlow.lastIntel && dsmOrderFlow.lastIntel.tlIntel && dsmOrderFlow.lastIntel.tlIntel.line && !autoChart.isOpt) {
          var tlD = dsmOrderFlow.lastIntel.tlIntel;
          var acT2X = function(tSec) { try { return autoChart.chart ? autoChart.chart.timeScale().timeToCoordinate(tSec) : null; } catch (e) { return null; } };
          var drawBotTl = function(ln, col) {
            if (!ln) return;
            var x1 = acT2X(ln.t1), y1 = acPriceToY(ln.p1);
            var x2 = acT2X(ln.t2), y2 = acPriceToY(ln.p2);
            var lastT = autoChart.candles[autoChart.candles.length - 1].time;
            var xEnd = acT2X(lastT), yEnd = acPriceToY(ln.nowVal);
            if (x1 === null || y1 === null || x2 === null || y2 === null) return;
            acDrawCtx.save();
            acDrawCtx.strokeStyle = col;
            acDrawCtx.lineWidth = 2.0;
            acDrawCtx.beginPath();
            acDrawCtx.moveTo(x1, y1);
            acDrawCtx.lineTo(xEnd !== null ? xEnd : x2, yEnd !== null ? yEnd : y2);
            acDrawCtx.stroke();
            acDrawCtx.fillStyle = col;
            acDrawCtx.beginPath(); acDrawCtx.arc(x1, y1, 3.2, 0, Math.PI * 2); acDrawCtx.fill();
            acDrawCtx.beginPath(); acDrawCtx.arc(x2, y2, 3.2, 0, Math.PI * 2); acDrawCtx.fill();
            acDrawCtx.restore();
          };
          drawBotTl(tlD.line, tlD.line.type === 'support' ? '#00FF66' : '#FF4D6A');
          if (tlD.secondLine) drawBotTl(tlD.secondLine, tlD.secondLine.type === 'support' ? '#00FF66' : '#FF4D6A');
          if (tlD.preMeasuredTarget) {
            var tyM = acPriceToY(tlD.preMeasuredTarget);
            if (tyM !== null && tyM > 10 && tyM < plotH - 10) {
              acDrawCtx.save();
              acDrawCtx.strokeStyle = 'rgba(255, 224, 71, 0.78)';
              acDrawCtx.lineWidth = 1.3;
              acDrawCtx.setLineDash([5, 4]);
              acDrawCtx.beginPath(); acDrawCtx.moveTo(0, tyM); acDrawCtx.lineTo(plotW, tyM); acDrawCtx.stroke();
              acDrawCtx.setLineDash([]);
              acDrawCtx.fillStyle = '#FFE047';
              acDrawCtx.font = '900 9px ui-monospace, monospace';
              acDrawCtx.fillText('🎯 मापा टारगेट $' + tlD.preMeasuredTarget, 8, Math.max(12, tyM - 4));
              acDrawCtx.restore();
            }
          }
        }

        /* 2. Active Auto-Trade 1:3 Box for autoChart.sym (Focused Strategy or Latest) */
        var actPos = null;
        if (autoTrade.focusAutoPosId) {
          for (var pf = 0; pf < autoTrade.positions.length; pf++) {
            if (autoTrade.positions[pf].id === autoTrade.focusAutoPosId && autoTrade.positions[pf].symId === autoChart.sym) {
              actPos = autoTrade.positions[pf]; break;
            }
          }
        }
        if (!actPos) {
          for (var pi = autoTrade.positions.length - 1; pi >= 0; pi--) {
            if (autoTrade.positions[pi].symId === autoChart.sym) { actPos = autoTrade.positions[pi]; break; }
          }
        }

        if (actPos) {
          var pm = calcAutoPosMetrics(actPos);
          var xL = acTimeToX(actPos.entryTime);
          if (xL === null) xL = Math.max(20, plotW * 0.45);
          var xR = Math.max(xL + 60, acTimeToX(actPos.entryTime + tfObj.sec * 12) || (xL + 110));
          var boxW = Math.min(plotW - xL - 8, xR - xL);
          if (boxW < 36) boxW = 64;
          var _hasRealSlTp = (isFinite(actPos.sl) && Number(actPos.sl) > 0 && isFinite(actPos.tp) && Number(actPos.tp) > 0);
          var eY = acPriceToY(actPos.entry);
          var tpY = _hasRealSlTp ? acPriceToY(actPos.tp) : null;
          var slY = _hasRealSlTp ? acPriceToY(actPos.sl) : null;
          if (eY !== null && tpY !== null && slY !== null && Math.abs(tpY - eY) < plotH * 1.4 && Math.abs(slY - eY) < plotH * 1.4) {
            var prof = pm.pnlUsd >= 0;
            acDrawCtx.fillStyle = prof ? 'rgba(0, 245, 160, 0.30)' : 'rgba(0, 245, 160, 0.18)';
            acDrawCtx.fillRect(xL, Math.min(eY, tpY), boxW, Math.abs(tpY - eY));
            acDrawCtx.strokeStyle = '#00FFAA'; acDrawCtx.lineWidth = 2;
            acDrawCtx.beginPath(); acDrawCtx.moveTo(xL, tpY); acDrawCtx.lineTo(xL + boxW, tpY); acDrawCtx.stroke();

            acDrawCtx.fillStyle = !prof ? 'rgba(255, 51, 85, 0.32)' : 'rgba(255, 51, 85, 0.18)';
            acDrawCtx.fillRect(xL, Math.min(eY, slY), boxW, Math.abs(slY - eY));
            acDrawCtx.strokeStyle = '#FF3355'; acDrawCtx.lineWidth = 2;
            acDrawCtx.beginPath(); acDrawCtx.moveTo(xL, slY); acDrawCtx.lineTo(xL + boxW, slY); acDrawCtx.stroke();

            acDrawCtx.setLineDash([6, 4]);
            acDrawCtx.strokeStyle = prof ? 'rgba(0, 255, 170, 0.9)' : 'rgba(255, 51, 85, 0.9)';
            acDrawCtx.lineWidth = 1.4;
            acDrawCtx.beginPath(); acDrawCtx.moveTo(0, eY); acDrawCtx.lineTo(plotW, eY); acDrawCtx.stroke();
            acDrawCtx.setLineDash([]);
            acDrawCtx.strokeStyle = '#FFE047'; acDrawCtx.lineWidth = 2.2;
            acDrawCtx.beginPath(); acDrawCtx.moveTo(xL, eY); acDrawCtx.lineTo(xL + boxW, eY); acDrawCtx.stroke();

            /* Crisp Basis + TP + SL Pills */
            acDrawCtx.font = '900 9.5px ui-monospace, monospace';
            var tpT = 'TARGET ' + fmtPrice(actPos.tp, autoChart.sym, false) + ' (' + fmtSignedInr(pm.tpInr) + ')';
            var tpW = acDrawCtx.measureText(tpT).width + 10;
            var tpYBox = pm.isLong ? (tpY - 18) : (tpY + 4);
            acDrawCtx.fillStyle = '#00FFAA'; acDrawCtx.fillRect(Math.max(4, xL), tpYBox, tpW, 15);
            acDrawCtx.fillStyle = '#000000'; acDrawCtx.fillText(tpT, Math.max(4, xL) + 5, tpYBox + 11);

            var tslLocked = pm.slInr > 0;
            var basT = '🤖 ' + (pm.isLong ? 'LONG' : 'SHORT') + ' · ' + (autoTrade.equalSplit5 ? '5%' : (autoTrade.capitalPct + '%')) + ' (' + fmtInr(actPos.marginInr) + ') · ' + getAtStratNameHi(actPos.stratId);
            var basW = acDrawCtx.measureText(basT).width + 10;
            var basY = pm.isLong ? (eY + 4) : (eY - 18);
            acDrawCtx.fillStyle = '#000000'; acDrawCtx.fillRect(Math.max(4, xL), basY, basW, 15);
            acDrawCtx.strokeStyle = '#FFE047'; acDrawCtx.lineWidth = 1.2; acDrawCtx.strokeRect(Math.max(4, xL), basY, basW, 15);
            acDrawCtx.fillStyle = '#FFE047'; acDrawCtx.fillText(basT, Math.max(4, xL) + 5, basY + 11);

            var slT = (tslLocked ? '🔒 TSL ' : (actPos.trailMoves > 0 ? 'TSL ' : 'SL ')) + fmtPrice(actPos.sl, autoChart.sym, false) + ' (' + fmtSignedInr(pm.slInr) + ')';
            var slW = acDrawCtx.measureText(slT).width + 10;
            var slYBox = pm.isLong ? (tslLocked ? (slY - 18) : (slY + 4)) : (tslLocked ? (slY + 4) : (slY - 18));
            if (Math.abs(slYBox - basY) < 17) slYBox = pm.isLong ? (basY - 18) : (basY + 18);
            acDrawCtx.fillStyle = tslLocked ? '#00FFAA' : '#FF3355';
            acDrawCtx.fillRect(Math.max(4, xL), slYBox, slW, 15);
            acDrawCtx.fillStyle = tslLocked ? '#000000' : '#FFFFFF';
            acDrawCtx.fillText(slT, Math.max(4, xL) + 5, slYBox + 11);
          }

          /* Update Right-Side Live UPNL Dock on Auto Chart */
          if (elAcPosDock) {
            elAcPosDock.style.right = (axisW + 6) + 'px';
            elAcPosDock.style.top = Math.round(Math.max(54, Math.min(plotH - 54, eY !== null ? eY : plotH * 0.5))) + 'px';
            elAcPosDock.classList.add('open');
            var upP = pm.pnlUsd >= 0;
            var acRoi = actPos.marginInr > 0 ? ((pm.pnlInr / actPos.marginInr) * 100) : 0;
            elAcPnlBox.className = 'pnl-pro-card ' + (upP ? 'up' : 'dn');
            elAcSideTag.className = 'pos-side-tag ' + (pm.isLong ? 'long' : 'short');
            elAcSideTag.textContent = (pm.isLong ? 'LONG' : 'SHORT') + ' ' + actPos.leverage + 'x';
            elAcPnlVals.className = 'pos-pnl-vals pnl-pro-nums ' + (upP ? 'up' : 'dn');
            elAcUsdVal.textContent = fmtSignedUsd(pm.pnlUsd);
            elAcInrVal.textContent = '(' + fmtSignedInr(pm.pnlInr) + ')';
            if (elAcRoiVal) elAcRoiVal.textContent = (acRoi >= 0 ? '+' : '') + acRoi.toFixed(1) + '%';
            var tslLockDock = pm.slInr > 0;
            var acLiqPx = (!actPos.isOpt) ? calcIsolatedLiqPx(actPos.entry, actPos.leverage || 10, actPos.side === 'long', autoChart.sym) : 0;
            elAcPnlMeta.textContent = 'E ' + fmtPrice(actPos.entry, autoChart.sym, false) + ' · ' + actPos.lots + 'L' + (acLiqPx > 0 ? (' · ⚡LIQ $' + fmtPrice(acLiqPx, autoChart.sym, false)) : '') + ' · 1:' + pm.rr.toFixed(1);
            elAcDockTpLbl.textContent = 'TP ' + fmtPrice(actPos.tp, autoChart.sym, false) + ' · ' + fmtSignedInr(pm.tpInr);
            elAcDockSlLbl.textContent = (tslLockDock ? '🔒 TSL ' : (actPos.trailMoves > 0 ? 'TSL ' : 'SL ')) + fmtPrice(actPos.sl, autoChart.sym, false) + ' · ' + fmtSignedInr(pm.slInr);
          }
          if (elAcFootInfo) elAcFootInfo.textContent = '📌 ' + actPos.basisReason + ' · 25% (' + fmtInr(actPos.marginInr) + ')';
        } else {
          if (elAcPosDock) elAcPosDock.classList.remove('open');
          if (elAcFootInfo) elAcFootInfo.textContent = '🚀 सुपरट्रेंड (10, 2) 24x7 स्कैनर चालू · मार्जिन: ' + fmtInr(getAutoTradeMarginInr());
        }

        acDrawCtx.restore();
      }
    }

    function openAutoChartWindowFor(symId, isOpt, optMeta) {
      if (symId) {
        autoChart.sym = symId;
        autoChart.isOpt = !!isOpt;
        autoChart.optMeta = optMeta || (isOpt ? parseDeltaOptSymbol(symId) : null);
      }
      autoChart.open = true;
      elAutoChartWin.classList.add('open');
      if (typeof hideTopQuickTradeBar === 'function') hideTopQuickTradeBar();
      var _tqtEl = document.getElementById('topQuickTradeBar'); if (_tqtEl) _tqtEl.classList.remove('open');
      initAutoChartInstance();
      syncAutoChartSymOptions();
      requestAnimationFrame(function() {
        resizeAutoChartWindow();
        loadAutoChartCandles();
      });
      syncAutoTradeChrome();
    }

    window.toggleAutoChartWindow = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (autoChart.open) {
        closeAutoChartWindow();
      } else {
        var firstPos = autoTrade.positions.length ? autoTrade.positions[autoTrade.positions.length - 1] : null;
        if (firstPos) openAutoChartWindowFor(firstPos.symId, firstPos.isOpt, firstPos.optMeta);
        else openAutoChartWindowFor(autoChart.sym || currentSym, autoChart.isOpt, autoChart.optMeta);
      }
    };

    window.closeAutoChartWindow = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoChart.open = false;
      autoChart.fullscreen = false;
      elAutoChartWin.classList.remove('open', 'fullscreen');
      if (elAcFullBtn) elAcFullBtn.textContent = '⤢';
      syncAutoTradeChrome();
    };

    window.toggleAutoChartFullscreen = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoChart.fullscreen = !autoChart.fullscreen;
      elAutoChartWin.classList.toggle('fullscreen', autoChart.fullscreen);
      if (elAcFullBtn) elAcFullBtn.textContent = autoChart.fullscreen ? '◫' : '⤢';
      requestAnimationFrame(resizeAutoChartWindow);
    };

    window.setAutoChartSymbol = function(symId) {
      var isOpt = !!(symId && (symId.indexOf('C-') === 0 || symId.indexOf('P-') === 0));
      var optMeta = isOpt ? (findOptObjBySymbol(symId) || parseDeltaOptSymbol(symId)) : null;
      openAutoChartWindowFor(symId, isOpt, optMeta);
    };

    window.setAutoChartTf = function(tfId) {
      if (!TF_MAP[tfId]) return;
      autoChart.tf = tfId;
      loadAutoChartCandles();
      syncAutoTradeChrome();
    };

    window.closeActiveAutoChartPos = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      for (var i = autoTrade.positions.length - 1; i >= 0; i--) {
        if (autoTrade.positions[i].symId === autoChart.sym) {
          closeAutoTradeById(autoChart.sym, autoTrade.positions[i].id, ev);
          return;
        }
      }
    };

    /* Push Live Delta Ticks into Isolated Auto-Trade Chart & Positions */
    function onAutoChartExternalTick(symId, px, tradeSize) {
      if (!isFinite(px) || px <= 0) return;

      /* Reprice ALL open Auto-Option positions on this underlying (even when Auto Chart is closed or on another symbol!) */
      if (symId === 'BTCUSD' || symId === 'ETHUSD') {
        var undTag = symId === 'ETHUSD' ? 'ETH' : 'BTC';
        var isRplAll = !!(replayState.active && replayState.phase !== 'cut');
        for (var aoi = autoTrade.positions.length - 1; aoi >= 0; aoi--) {
          var aPos = autoTrade.positions[aoi];
          if (!aPos || !aPos.isOpt || !aPos.optMeta) continue;
          if ((aPos.optMeta.und || 'BTC') !== undTag) continue;
          if (isRplAll || !aPos.optMeta.lastWsMs || (Date.now() - aPos.optMeta.lastWsMs > 1500)) {
            repriceOptContract(aPos.optMeta, px, 0, getOptRefNowMs(), isRplAll);
            if (isFinite(aPos.optMeta.mark) && aPos.optMeta.mark > 0) {
              if (SYMBOLS[aPos.symId]) SYMBOLS[aPos.symId].price = aPos.optMeta.mark;
              runAutoPositionsTrailAndClose(aPos.symId, aPos.optMeta.mark);
            }
          }
        }
      }
      /* Update Option live price via Black-76 if autoChart is showing an Option of this underlying */
      if (autoChart.isOpt && autoChart.optMeta && symId === (autoChart.optMeta.und + 'USD')) {
        var isRpl = !!(replayState.active && replayState.phase !== 'cut');
        if (isRpl || !autoChart.optMeta.lastWsMs || (Date.now() - autoChart.optMeta.lastWsMs > 1500)) {
          repriceOptContract(autoChart.optMeta, px, 0, getOptRefNowMs(), isRpl);
          if (isFinite(autoChart.optMeta.mark) && autoChart.optMeta.mark > 0) {
            onAutoChartExternalTick(autoChart.sym, autoChart.optMeta.mark, 0);
          }
        }
      }

      /* Update Isolated Auto-Chart candles if symbol matches */
      if (symId === autoChart.sym && autoChart.candles.length) {
        var tfObj = TF_MAP[autoChart.tf] || TF_MAP['5m'];
        var nowSec = (replayState.active && replayState.phase !== 'cut' && candles.length)
          ? candles[candles.length - 1].time
          : Math.floor(Date.now() / 1000);
        var barStart = getBarStart(nowSec, tfObj);
        var last = autoChart.candles[autoChart.candles.length - 1];
        var addV = Number(tradeSize || 0) || Math.max(0.5, Math.abs(px - last.close) * 14 + 0.5);
        if (barStart > last.time) {
          var nb = { time: barStart, open: last.close, high: Math.max(last.close, px), low: Math.min(last.close, px), close: px, volume: addV };
          autoChart.candles.push(nb);
          autoChart.stCache = computeAutoSupertrend(autoChart.candles);
          if (autoChart.series) {
            autoChart.series.update({ time: nb.time, open: nb.open, high: nb.high, low: nb.low, close: nb.close });
            if (autoChart.volSeries) { try { autoChart.volSeries.update(candleToVolBar(nb)); } catch (e) {} }
            if (typeof syncNativeSt100Tick === 'function' && autoChart.st100Series) syncNativeSt100Tick(autoChart.candles, autoChart.sym, autoChart.st100HaloSeries, autoChart.st100Series, false);
          }
        } else {
          last.close = px;
          if (px > last.high) last.high = px;
          if (px < last.low) last.low = px;
          last.volume = Number(last.volume || 0) + addV;
          if (autoChart.series) {
            autoChart.series.update({ time: last.time, open: last.open, high: last.high, low: last.low, close: last.close });
            if (autoChart.volSeries) { try { autoChart.volSeries.update(candleToVolBar(last)); } catch (e) {} }
            if (typeof syncNativeSt100Tick === 'function' && autoChart.st100Series) syncNativeSt100Tick(autoChart.candles, autoChart.sym, autoChart.st100HaloSeries, autoChart.st100Series, false);
          }
        }
        autoChart.livePx = px;
        if (autoChart.open) renderAutoChartOverlays();
      }

      /* Run Auto-Trailing SL & Auto SL/TP Close for any Auto-Trade on this symbol */
      runAutoPositionsTrailAndClose(symId, px);
    }

    /* ================= STRICT RISK GUARD VERIFICATION ================= */
    function checkAutoTradeRiskGuard() {
      if (autoTrade.statsDate !== getTodayDateKey()) {
        autoTrade.statsDate = getTodayDateKey();
        autoTrade.tradesToday = 0;
        autoTrade.winsToday = 0;
        autoTrade.lossesToday = 0;
        autoTrade.consecLosses = 0;
        autoTrade.dailyPnlInr = 0;
      }
      if (autoTrade.halted) return { ok: false, reason: autoTrade.haltReason || 'रिस्क गार्ड द्वारा लॉक है' };
      if (autoTrade.dailyMaxLossInr > 0 && autoTrade.dailyPnlInr <= -Math.abs(autoTrade.dailyMaxLossInr)) {
        haltAutoTrade('दैनिक अधिकतम लॉस सीमा (-₹' + Math.round(autoTrade.dailyMaxLossInr).toLocaleString('en-IN') + ') पूरी हो गई');
        return { ok: false, reason: autoTrade.haltReason };
      }
      if (autoTrade.dailyProfitTargetInr > 0 && autoTrade.dailyPnlInr >= Math.abs(autoTrade.dailyProfitTargetInr)) {
        haltAutoTrade('दैनिक प्रॉफिट लक्ष्य (+₹' + Math.round(autoTrade.dailyProfitTargetInr).toLocaleString('en-IN') + ') पूरा हो गया');
        return { ok: false, reason: autoTrade.haltReason };
      }
      if (autoTrade.maxTradesPerDay > 0 && autoTrade.tradesToday >= autoTrade.maxTradesPerDay) {
        haltAutoTrade('दैनिक अधिकतम ' + autoTrade.maxTradesPerDay + ' ट्रेड की सीमा पूरी हो गई');
        return { ok: false, reason: autoTrade.haltReason };
      }
      if (autoTrade.maxConsecLoss > 0 && autoTrade.consecLosses >= autoTrade.maxConsecLoss) {
        haltAutoTrade('लगातार ' + autoTrade.maxConsecLoss + ' लॉस के कारण ऑटो-ट्रेड रोका गया');
        return { ok: false, reason: autoTrade.haltReason };
      }
      return { ok: true, reason: '' };
    }

    function haltAutoTrade(reason) {
      autoTrade.enabled = false;
      autoTrade.halted = true;
      autoTrade.haltReason = reason;
      saveAutoTradeState();
      addAutoTradeLog('risk', '⛔ रिस्क गार्ड सक्रिय', reason);
      syncAutoTradeChrome();
      if (autoTradeOpen) renderAutoTradePanel();
      showSmartToast('⛔ ' + reason);
    }

    function sendToBridgeWebhook(payload) {
      var useUrl = '';
      var useTok = '';
      if (typeof brokerState !== 'undefined' && brokerState.connected && brokerState.routeAuto && brokerState.url) {
        useUrl = brokerState.url.replace(/\/+$/, '') + '/webhook';
        useTok = brokerState.token || '';
      } else if (autoTrade.execMode === 'bridge' && autoTrade.bridgeUrl) {
        useUrl = autoTrade.bridgeUrl;
        useTok = autoTrade.bridgeToken || '';
      }
      if (!useUrl) return;
      try {
        var hdrs = { 'Content-Type': 'application/json' };
        if (useTok) hdrs['X-Bridge-Token'] = useTok;
        fetch(useUrl, { method: 'POST', headers: hdrs, body: JSON.stringify(payload) }).then(function(r) {
          autoTrade.bridgeStatus = r.ok ? 'connected' : 'error';
          addAutoTradeLog(r.ok ? 'buy' : 'risk', r.ok ? '🔗 Delta ब्रिज ऑर्डर भेजा गया' : ('⚠ ब्रिज त्रुटि (' + r.status + ')'), payload.action + ' ' + (payload.symbol || 'ALL'));
          if (r.ok && typeof syncBrokerNow === 'function') setTimeout(function() { syncBrokerNow(false); }, 650);
        }).catch(function() {
          autoTrade.bridgeStatus = 'offline';
          addAutoTradeLog('risk', '⚠ ब्रिज सर्वर ऑफ़लाइन', 'क्लाउड वीपीएस सर्वर चालू है या नहीं जांचें।');
        });
      } catch (e) {}
    }

    /* ================= AUTO-TRAILING SL + AUTO SL/TP CLOSE (ISOLATED POSITIONS ONLY!) ================= */
    function runAutoPositionsTrailAndClose(symId, livePx) {
      if (!autoTrade.positions.length || !isFinite(livePx) || livePx <= 0) return;
      var changed = false;
      var closedAny = false;

      for (var i = autoTrade.positions.length - 1; i >= 0; i--) {
        var pos = autoTrade.positions[i];
        if (pos.symId !== symId) continue;
        var sObj = SYMBOLS[pos.symId] || registerOptionSymbol(pos.symId, pos.optMeta || null) || SYMBOLS.BTCUSD;
        var dec = sObj.dec || 1;
        var buf = pos.isOpt ? Math.max(0.5, Number((pos.entry * 0.025).toFixed(dec))) : (sObj.slBuf || 10);
        var isLong = pos.side === 'long';

        /* 1. Full Momentum Capture Ladder (Option 10EN60EX & Futures Dynamic Trailing SL) */
        var gain = isLong ? (livePx - pos.entry) : (pos.entry - livePx);
        if (!pos.peakGain || gain > pos.peakGain) pos.peakGain = gain;
        var optRoiPct = (pos.isOpt && pos.entry > 0) ? ((gain / pos.entry) * 100) : 0;

        /* v47: सुपरट्रेंड में कोई अलग SL/TP नहीं (उल्टे सिग्नल पर ही कटेगा); डीएसएम एआई सीधे TP या SL का इंतज़ार करेगा! */
        if (pos.stratId === 'st1001' && (pos.sl === null || !isFinite(pos.sl))) continue;

        /* 2. Auto SL / Target Hit Close (STRICT Symbol-Matched Candle Check — NEVER mix Futures candle with Option!) */
        if (autoTrade.autoCloseSlTp) {
          var isOptCheck = !!pos.isOpt || (String(pos.symId || '').indexOf('C-') === 0) || (String(pos.symId || '').indexOf('P-') === 0);
          if (isOptCheck) {
            var undChk = (String(pos.symId || '').indexOf('ETH') !== -1) ? 'ETHUSD' : 'BTCUSD';
            var undPxChk = (SYMBOLS[undChk] && SYMBOLS[undChk].price > 0) ? SYMBOLS[undChk].price : (undChk === 'ETHUSD' ? 2500 : 80000);
            if (!isFinite(livePx) || livePx <= 0 || livePx > undPxChk * 0.45) continue;
          }
          var hitKind = null;
          var sameChartCandle = (!isOptCheck && autoChart.sym === pos.symId && autoChart.candles && autoChart.candles.length)
            ? autoChart.candles[autoChart.candles.length - 1]
            : null;
          var acPost = !!(sameChartCandle && pos.entryTime && sameChartCandle.time > pos.entryTime);
          var acHi = acPost ? Math.max(livePx, sameChartCandle.high) : livePx;
          var acLo = acPost ? Math.min(livePx, sameChartCandle.low) : livePx;
          if (isLong) {
            if (acLo <= pos.sl) hitKind = 'SL';
            else if (acHi >= pos.tp) hitKind = 'TP';
          } else {
            if (acHi >= pos.sl) hitKind = 'SL';
            else if (acLo <= pos.tp) hitKind = 'TP';
          }
          if (!hitKind && isOptCheck && pos.isPreMomentum && autoTrade.optionTimeStopBars > 0) {
            var tfSecTs = (TF_MAP[autoChart.tf] || getTfObj()).sec || 300;
            var elapsedSec = (Math.floor(Date.now() / 1000)) - Number(pos.entryTime || 0);
            if (elapsedSec >= tfSecTs * autoTrade.optionTimeStopBars && optRoiPct < 12 && optRoiPct > -25) {
              hitKind = 'TIMESTOP';
            }
          }
          if (hitKind) {
            var exactFillPx = (hitKind === 'SL') ? pos.sl : ((hitKind === 'TP') ? pos.tp : livePx);
            var m = calcAutoPosMetrics(pos, exactFillPx);
            autoTrade.positions.splice(i, 1);
            var prevCur = currentSym;
            currentSym = pos.symId;
            settleClosedTradeToWallet({ type: isLong ? 'longpos' : 'shortpos', lots: pos.lots, leverage: pos.leverage, isAutoBot: true, isOpt: !!pos.isOpt, signalTf: pos.signalTf || (pos.isOpt ? 'MTF' : '1h'), basisReason: pos.basisReason || '', marginInr: pos.marginInr }, m, true);
            currentSym = prevCur;

            autoTrade.dailyPnlInr = Number((autoTrade.dailyPnlInr + m.pnlInr).toFixed(2));
            if (m.pnlInr >= 0) { autoTrade.winsToday++; autoTrade.consecLosses = 0; }
            else { autoTrade.lossesToday++; autoTrade.consecLosses++; }
            recordDailyWeeklyArchive(pos.stratId, m.pnlInr); var _bkNote = (typeof applyDsmBankAutoWithdrawOnClose === 'function') ? applyDsmBankAutoWithdrawOnClose(pos, m.pnlInr) : ''; if (_bkNote) addAutoTradeLog('buy', '🏦 DSM कम्पाउंडिंग बैंक', _bkNote); var _crNote = applyDsmCalculatorRuleOnClose(pos.marginInr, m.pnlInr, !!pos.isOpt); if (_crNote) addAutoTradeLog(m.pnlInr >= 0 ? 'buy' : 'risk', '🧮 कैलकुलेटर नियम अपडेट', _crNote);
            autoTrade.closedHistory.unshift({
              id: 'ACH' + Date.now() + Math.floor(Math.random() * 99),
              date: getTodayDateKey(), tm: fmtIstClock(Date.now()),
              sym: pos.symId, side: isLong ? 'LONG' : 'SHORT',
              stratId: pos.stratId, basis: pos.basisReason,
              entry: pos.entry, exit: livePx, lots: pos.lots, marginInr: pos.marginInr,
              pnlInr: Number(m.pnlInr.toFixed(2)), pnlUsd: Number(m.pnlUsd.toFixed(2)), exitTag: hitKind
            });
            if (autoTrade.closedHistory.length > 100) autoTrade.closedHistory.length = 100;

            var rTxt = hitKind === 'TP' ? '🎯 ऑटो टारगेट (TP) पूरा!' : '🛡 ऑटो स्टॉप लॉस (SL) हिट!';
            addAutoTradeLog(hitKind === 'TP' ? 'buy' : 'sell', rTxt + ' ' + pos.symId,
              (isLong ? 'LONG' : 'SHORT') + ' बंद @ ' + fmtPrice(livePx, pos.symId, false) + ' · ' + fmtSignedInr(m.pnlInr));
            sendToBridgeWebhook({ action: 'EXIT_' + hitKind, symbol: pos.symId, side: pos.side, exitPrice: livePx, pnlInr: m.pnlInr, lots: pos.lots, timestamp: Date.now() });
            showSmartToast(rTxt + ' ' + fmtSignedInr(m.pnlInr));
            closedAny = true;
            changed = true;
          }
        }
      }

      if (changed) saveAutoTradeState();
      if (closedAny) {
        checkAutoTradeRiskGuard();
        syncAutoTradeChrome();
        if (autoTradeOpen) renderAutoTradePanel();
        if (autoChart.open) renderAutoChartOverlays();
        if (walletOpen) renderWalletPanel();
      }
    }

    /* ================= 5-STRATEGY SIGNAL DETECTORS (RUNS ON ISOLATED AUTO CHART BARS) ================= */
    function detectPatternOnBars(bars, idx) {
      if (!bars || !bars.length) return { name: 'Neutral', bias: 'neutral' };
      idx = Math.max(0, Math.min(bars.length - 1, idx));
      var c = bars[idx];
      var rng = c.high - c.low;
      if (!isFinite(rng) || rng <= 1e-8) return { name: 'Four-Price Doji', bias: 'neutral' };
      var body = Math.abs(c.close - c.open), bodyPct = body / rng;
      var upW = Math.max(0, c.high - Math.max(c.open, c.close));
      var loW = Math.max(0, Math.min(c.open, c.close) - c.low);
      var upPct = upW / rng, dnPct = loW / rng;
      var bull = c.close > c.open, bear = c.close < c.open;
      /* 1. Doji first */
      if (bodyPct <= 0.08) {
        if (dnPct >= 0.65 && upPct <= 0.12) return { name: 'Dragonfly Doji', bias: 'bull' };
        if (upPct >= 0.65 && dnPct <= 0.12) return { name: 'Gravestone Doji', bias: 'bear' };
        return { name: 'Doji', bias: 'neutral' };
      }
      /* Local trend context */
      var isDownTrend = idx >= 2 && bars[idx - 1].close < bars[Math.max(0, idx - 4)].open;
      var isUpTrend = idx >= 2 && bars[idx - 1].close > bars[Math.max(0, idx - 4)].open;
      /* 2. Trend-aware Pin Bars */
      if (bodyPct > 0.08 && bodyPct <= 0.38) {
        if (loW >= body * 2.0 && upW <= rng * 0.18) {
          return isUpTrend ? { name: 'Hanging Man', bias: 'bear' } : { name: 'Hammer', bias: 'bull' };
        }
        if (upW >= body * 2.0 && loW <= rng * 0.18) {
          return isDownTrend ? { name: 'Inverted Hammer', bias: 'bull' } : { name: 'Shooting Star', bias: 'bear' };
        }
      }
      /* 3. Engulfing */
      if (idx >= 1) {
        var p = bars[idx - 1], pRng = Math.max(1e-8, p.high - p.low), pBody = Math.abs(p.close - p.open);
        if (bull && p.close < p.open && (pBody / pRng >= 0.18) && c.open <= p.close + pBody * 0.08 && c.close > p.open && body >= pBody * 1.05) {
          return { name: 'Bullish Engulfing', bias: 'bull' };
        }
        if (bear && p.close > p.open && (pBody / pRng >= 0.18) && c.open >= p.close - pBody * 0.08 && c.close < p.open && body >= pBody * 1.05) {
          return { name: 'Bearish Engulfing', bias: 'bear' };
        }
      }
      /* 4. True Marubozu */
      if (bodyPct >= 0.88 && upPct <= 0.08 && dnPct <= 0.08) {
        return { name: bull ? 'Bullish Marubozu' : 'Bearish Marubozu', bias: bull ? 'bull' : 'bear' };
      }
      return { name: bull ? 'Bullish Candle' : 'Bearish Candle', bias: 'neutral' };
    }

    function detectChartPatternOnBars(bars, symId) {
      var n = bars.length;
      if (n < 26) return null;
      var cur = bars[n - 1], prev = bars[n - 2];
      var peaks = [], troughs = [];
      for (var i = n - 24; i <= n - 3; i++) {
        if (i <= 1 || i >= n - 1) continue;
        if (bars[i].high >= bars[i - 1].high && bars[i].high >= bars[i + 1].high) peaks.push({ idx: i, px: bars[i].high });
        if (bars[i].low <= bars[i - 1].low && bars[i].low <= bars[i + 1].low) troughs.push({ idx: i, px: bars[i].low });
      }
      if (peaks.length >= 2) {
        var p2 = peaks[peaks.length - 1], p1 = peaks[peaks.length - 2];
        if (p2.idx - p1.idx >= 3 && Math.abs(p2.px - p1.px) / Math.max(0.01, p1.px) * 100 <= 1.25) {
          var nL = Infinity; for (var k = p1.idx; k <= p2.idx; k++) if (bars[k].low < nL) nL = bars[k].low;
          if (isFinite(nL) && prev.close >= nL && cur.close < nL) return { side: 'short', stratId: 'chartpat', reason: 'चार्ट पैटर्न: डबल टॉप (M) ब्रेकडाउन @ ' + fmtPrice(nL, symId, false), barTime: cur.time };
        }
      }
      if (troughs.length >= 2) {
        var t2 = troughs[troughs.length - 1], t1 = troughs[troughs.length - 2];
        if (t2.idx - t1.idx >= 3 && Math.abs(t2.px - t1.px) / Math.max(0.01, t1.px) * 100 <= 1.25) {
          var nH = -Infinity; for (var kb = t1.idx; kb <= t2.idx; kb++) if (bars[kb].high > nH) nH = bars[kb].high;
          if (isFinite(nH) && prev.close <= nH && cur.close > nH) return { side: 'long', stratId: 'chartpat', reason: 'चार्ट पैटर्न: डबल बॉटम (W) ब्रेकआउट @ ' + fmtPrice(nH, symId, false), barTime: cur.time };
        }
      }
      var poleMove = bars[n - 6].close - bars[n - 11].open;
      var fHi = -Infinity, fLo = Infinity;
      for (var fi = n - 6; fi <= n - 2; fi++) { if (bars[fi].high > fHi) fHi = bars[fi].high; if (bars[fi].low < fLo) fLo = bars[fi].low; }
      var flagR = Math.max(0.01, fHi - fLo);
      if (poleMove > flagR * 1.45 && cur.close > fHi && prev.close <= fHi) return { side: 'long', stratId: 'chartpat', reason: 'चार्ट पैटर्न: बुल फ्लैग ब्रेकआउट @ ' + fmtPrice(fHi, symId, false), barTime: cur.time };
      if (-poleMove > flagR * 1.45 && cur.close < fLo && prev.close >= fLo) return { side: 'short', stratId: 'chartpat', reason: 'चार्ट पैटर्न: बेयर फ्लैग ब्रेकडाउन @ ' + fmtPrice(fLo, symId, false), barTime: cur.time };
      return null;
    }

    /* ================= 14-TIMEFRAME INTELLIGENT MULTI-TIMEFRAME SCANNER ================= */
    var MTF_ALL_TFS = ['1m', '3m', '5m', '10m', '15m', '30m', '1h', '2h', '4h', '6h', '12h', '1d', '1w', '2w', '1M'];
    var MTF_OPT_TFS = ['1m', '3m', '5m', '10m', '15m', '30m'];
    var autoScanBarsBySym = { BTCUSD: [], ETHUSD: [] };
    var autoMtfBars = { BTCUSD: {}, ETHUSD: {} };
    var autoMtfFetchMs = { BTCUSD: {}, ETHUSD: {} };
    var autoMtfIntelCache = { BTCUSD: null, ETHUSD: null };
    var mtfCycleCursor = 0;

    function getMtfMinRefreshMs(tfId) {
      if (tfId === '1m' || tfId === '3m') return 22000;
      if (tfId === '5m' || tfId === '15m') return 35000;
      if (tfId === '30m' || tfId === '1h' || tfId === '2h') return 55000;
      if (tfId === '4h' || tfId === '6h' || tfId === '12h') return 120000;
      return 300000;
    }

    function aggMtfCandles(bars, tfId) {
      if (!bars || !bars.length) return [];
      var sorted = bars.slice().sort(function(a, b) { return a.time - b.time; });
      var map = {};
      var keys = [];
      for (var i = 0; i < sorted.length; i++) {
        var c = sorted[i];
        var k = c.time;
        if (tfId === '12h') k = Math.floor(c.time / 43200) * 43200;
        else if (tfId === '2w') k = Math.floor(c.time / 1209600) * 1209600;
        else if (tfId === '1M') {
          var dt = new Date(c.time * 1000);
          k = Math.floor(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1) / 1000);
        }
        if (!map[k]) {
          map[k] = { time: k, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume || 1 };
          keys.push(k);
        } else {
          var b = map[k];
          if (c.high > b.high) b.high = c.high;
          if (c.low < b.low) b.low = c.low;
          b.close = c.close;
          b.volume += (c.volume || 1);
        }
      }
      keys.sort(function(a, b) { return a - b; });
      return keys.map(function(k) { return map[k]; });
    }

    function fetchMtfBarsFor(symId, tfId) {
      if (!autoMtfBars[symId]) autoMtfBars[symId] = {};
      if (!autoMtfFetchMs[symId]) autoMtfFetchMs[symId] = {};
      var now = Date.now();
      var lastMs = autoMtfFetchMs[symId][tfId] || 0;
      if (now - lastMs < getMtfMinRefreshMs(tfId)) return;
      autoMtfFetchMs[symId][tfId] = now;

      var tf = TF_MAP[tfId] || TF_MAP['5m'];
      var endSec = Math.floor(now / 1000);
      var reqRes = tf.deltaRes || tfId;
      var barCount = 150;
      var reqSec = tf.sec;
      if (tfId === '12h') { reqRes = '6h'; reqSec = 21600; barCount = 260; }
      else if (tfId === '2w') { reqRes = '1w'; reqSec = 604800; barCount = 180; }
      else if (tfId === '1M') { reqRes = '1d'; reqSec = 86400; barCount = 900; }
      else if (tfId === '1w') { barCount = 120; }
      else if (tfId === '1d' || tfId === '4h' || tfId === '6h') { barCount = 130; }

      var startSec = endSec - (reqSec * barCount);
      var url = 'https://api.india.delta.exchange/v2/history/candles?resolution=' + encodeURIComponent(reqRes) + '&symbol=' + encodeURIComponent(symId) + '&start=' + startSec + '&end=' + endSec;
      fetch(url).then(function(r) { return r.json(); }).then(function(j) {
        if (!j || !Array.isArray(j.result) || j.result.length < 8) return;
        var out = j.result.map(function(c) {
          return { time: Number(c.time), open: Number(c.open), high: Number(c.high), low: Number(c.low), close: Number(c.close), volume: Number(c.volume || 1) };
        }).sort(function(a, b) { return a.time - b.time; });
        if (tfId === '12h' || tfId === '2w' || tfId === '1M') {
          out = aggMtfCandles(out, tfId);
        }
        if (out.length < 6) return;
        autoMtfBars[symId][tfId] = out;
        if (tfId === (autoChart.tf || '5m')) autoScanBarsBySym[symId] = out;
        if (SYMBOLS[symId] && out.length && (!SYMBOLS[symId].price || SYMBOLS[symId].price <= 0)) SYMBOLS[symId].price = out[out.length - 1].close;
      }).catch(function() {});
    }

    function getMtfBars(symId, tfId) {
      if (autoChart.sym === symId && !autoChart.isOpt && autoChart.tf === tfId && autoChart.candles.length >= 30) {
        return autoChart.candles;
      }
      if (currentSym === symId && currentTf === tfId && rawCandles && rawCandles.length >= 30) {
        return rawCandles;
      }
      var minMtfLen = (tfId === '1M' || tfId === '2w' || tfId === '1w') ? 6 : 30;
      if (autoMtfBars[symId] && autoMtfBars[symId][tfId] && autoMtfBars[symId][tfId].length >= minMtfLen) {
        return autoMtfBars[symId][tfId];
      }
      fetchMtfBarsFor(symId, tfId);
      return [];
    }

    function pumpMtfBackgroundFetcher() {
      var pairs = [];
      ['BTCUSD', 'ETHUSD'].forEach(function(s) {
        MTF_ALL_TFS.forEach(function(tf) { pairs.push([s, tf]); });
      });
      /* Prioritize 1h (Futures anchor) + 2 rotating timeframes every cycle */
      fetchMtfBarsFor('BTCUSD', '1h');
      fetchMtfBarsFor('ETHUSD', '1h');
      for (var c = 0; c < 4; c++) {
        var pair = pairs[mtfCycleCursor % pairs.length];
        mtfCycleCursor++;
        fetchMtfBarsFor(pair[0], pair[1]);
      }
    }
    /* v62: पुरानी MTF बैकग्राउंड स्कैनिंग बंद की गई */

    function analyzeMultiTimeframeIntel(symId) {
      var sName = (String(symId || 'BTCUSD').indexOf('ETH') !== -1) ? 'ETHUSD' : 'BTCUSD';
      var byTf = {};
      var bullCnt = 0, bearCnt = 0, loadedCnt = 0;
      var macroScore = 0; /* weighted 1h + 4h + 1d direction */
      var bestOptTf = null, bestOptScore = -1, bestOptSide = null, bestOptIntel = null;

      for (var i = 0; i < MTF_ALL_TFS.length; i++) {
        var tfId = MTF_ALL_TFS[i];
        var bars = getMtfBars(sName, tfId);
        var minReqBars = (tfId === '1M' || tfId === '2w' || tfId === '1w') ? 6 : 30;
        if (bars.length < minReqBars) {
          byTf[tfId] = { loaded: false, dir: 0, score: 0, side: null, stStatus: 'लोडिंग...' };
          continue;
        }
        loadedCnt++;
        var stArr = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(bars, sName) : [];
        var intel = analyzeDsmOperatorEngine(bars, sName, true, stArr);
        var stDir = intel ? intel.stDir : 0;
        var sc = intel ? intel.score : 0;
        if (stDir === 1) bullCnt++;
        else if (stDir === -1) bearCnt++;
        if (tfId === '1h') macroScore += stDir * 2;
        if (tfId === '4h') macroScore += stDir * 3;
        if (tfId === '2h' || tfId === '6h' || tfId === '12h') macroScore += stDir * 2;
        if (tfId === '1d' || tfId === '1w' || tfId === '2w' || tfId === '1M') macroScore += stDir * 3;

        byTf[tfId] = {
          loaded: true, dir: stDir, score: sc, side: intel ? intel.side : null,
          isReal: !!(intel && intel.isRealMove && !intel.isFakeTrap),
          isPre: !!(intel && intel.isPreMomentum),
          intel: intel, stArr: stArr, bars: bars
        };

        if (MTF_OPT_TFS.indexOf(tfId) !== -1 && intel && !intel.isFakeTrap && intel.side) {
          var macroBonus = ((intel.side === 'long' && macroScore > 0) || (intel.side === 'short' && macroScore < 0)) ? 6 : 0;
          var preBonus = intel.isPreMomentum ? 4 : 0;
          var effScore = sc + macroBonus + preBonus;
          if (effScore > bestOptScore) {
            bestOptScore = effScore;
            bestOptTf = tfId;
            bestOptSide = intel.side;
            bestOptIntel = intel;
          }
        }
      }

      var macroBias = macroScore >= 2 ? 'long' : (macroScore <= -2 ? 'short' : 'neutral');
      var summaryTxt = loadedCnt > 0
        ? (bullCnt + '/' + loadedCnt + ' तेज़ी · ' + bearCnt + '/' + loadedCnt + ' मंदी · मैक्रो: ' + (macroBias === 'long' ? '▲ तेज़ी' : (macroBias === 'short' ? '▼ मंदी' : '⚖️ संतुलित')))
        : '14 टाइमफ्रेम डेटा लोड हो रहा है...';

      var res = {
        sym: sName, byTf: byTf, loadedCnt: loadedCnt,
        bullCnt: bullCnt, bearCnt: bearCnt, macroBias: macroBias, macroScore: macroScore,
        bestOptTf: bestOptTf, bestOptSide: bestOptSide, bestOptScore: bestOptScore, bestOptIntel: bestOptIntel,
        summaryTxt: summaryTxt, ts: Date.now()
      };
      autoMtfIntelCache[sName] = res;
      return res;
    }

    function getScanBarsForSym(symId) {
      return getMtfBars(symId, autoChart.tf || '5m');
    }


    /* ================= v29 PURE PRICE ACTION ENGINE (DSM AI — ZERO INDICATORS / ZERO OLD OPERATOR LOGIC) ================= */
    function dsmAnalyzePurePriceAction(bars, idx, symId) {
      if (!bars || idx < 22 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var rng = Math.max(1e-8, c.high - c.low);
      var body = Math.abs(c.close - c.open);
      var bodyPct = body / rng;
      var isBull = c.close > c.open;
      var isBear = c.close < c.open;

      /* Detect clean 3-bar Pivot Swing Highs & Swing Lows over recent 36 bars */
      var startI = Math.max(2, idx - 36);
      var swingHighs = [];
      var swingLows = [];
      for (var i = startI; i <= idx - 2; i++) {
        var b = bars[i];
        if (b.high >= bars[i - 1].high && b.high >= bars[i - 2].high && b.high > bars[i + 1].high) {
          swingHighs.push({ idx: i, px: b.high });
        }
        if (b.low <= bars[i - 1].low && b.low <= bars[i - 2].low && b.low < bars[i + 1].low) {
          swingLows.push({ idx: i, px: b.low });
        }
      }
      if (!swingHighs.length || !swingLows.length) return null;

      var lastSH = swingHighs[swingHighs.length - 1];
      var prevSH = swingHighs.length >= 2 ? swingHighs[swingHighs.length - 2] : null;
      var lastSL = swingLows[swingLows.length - 1];
      var prevSL = swingLows.length >= 2 ? swingLows[swingLows.length - 2] : null;

      var bullStruct = !!(prevSL && lastSL.px > prevSL.px) || !!(prevSH && lastSH.px > prevSH.px);
      var bearStruct = !!(prevSH && lastSH.px < prevSH.px) || !!(prevSL && lastSL.px < prevSL.px);

      var entryPx = c.close;
      var minRisk = Math.max(buf * 1.5, entryPx * 0.0025);
      var maxRisk = entryPx * 0.024;
      var side = null;
      var tag = '';
      var rawSl = null;

      /* A. LONG PRICE ACTION: Resistance Breakout OR Support/Broken-Resistance Retest */
      if (isBull && bodyPct >= 0.45) {
        if (c.close > lastSH.px && p1.close <= lastSH.px && (idx - lastSH.idx) >= 3) {
          side = 'long';
          tag = 'रेजिस्टेंस ब्रेकआउट (' + (bullStruct ? 'HH/HL' : 'स्ट्रक्चर') + ')';
          rawSl = Math.min(lastSL.px, Math.min(c.low, p1.low)) - buf * 0.5;
        } else if (bullStruct && c.low <= lastSL.px * 1.0035 && c.close > lastSL.px && c.close > (c.high + c.low) * 0.52) {
          side = 'long';
          tag = 'सपोर्ट रीटेस्ट व उच्चतर तल (HL)';
          rawSl = Math.min(lastSL.px, c.low) - buf * 0.6;
        } else if (prevSH && c.low <= prevSH.px * 1.0035 && c.close > prevSH.px && p1.close >= prevSH.px * 0.996) {
          side = 'long';
          tag = 'ब्रेकआउट स्तर रीटेस्ट (S/R फ्लिप)';
          rawSl = Math.min(c.low, prevSH.px * 0.997) - buf * 0.5;
        }
      }

      /* B. SHORT PRICE ACTION: Support Breakdown OR Resistance/Broken-Support Retest */
      if (!side && isBear && bodyPct >= 0.45) {
        if (c.close < lastSL.px && p1.close >= lastSL.px && (idx - lastSL.idx) >= 3) {
          side = 'short';
          tag = 'सपोर्ट ब्रेकडाउन (' + (bearStruct ? 'LH/LL' : 'स्ट्रक्चर') + ')';
          rawSl = Math.max(lastSH.px, Math.max(c.high, p1.high)) + buf * 0.5;
        } else if (bearStruct && c.high >= lastSH.px * 0.9965 && c.close < lastSH.px && c.close < (c.high + c.low) * 0.48) {
          side = 'short';
          tag = 'रेजिस्टेंस रीटेस्ट व निम्नतर शीर्ष (LH)';
          rawSl = Math.max(lastSH.px, c.high) + buf * 0.6;
        } else if (prevSL && c.high >= prevSL.px * 0.9965 && c.close < prevSL.px && p1.close <= prevSL.px * 1.004) {
          side = 'short';
          tag = 'ब्रेकडाउन स्तर रीटेस्ट (S/R फ्लिप)';
          rawSl = Math.max(c.high, prevSL.px * 1.003) + buf * 0.5;
        }
      }

      if (!side) return null;
      var risk = Math.abs(entryPx - rawSl);
      if (risk < minRisk) risk = minRisk;
      if (risk > maxRisk) risk = maxRisk;
      var finalSl = Number((side === 'long' ? (entryPx - risk) : (entryPx + risk)).toFixed(dec));
      var minTp3 = Number((side === 'long' ? (entryPx + risk * 3.0) : (entryPx - risk * 3.0)).toFixed(dec));

      return {
        side: side,
        exactSl: finalSl,
        exactTp: minTp3,
        risk: risk,
        reason: '📐 DSM प्राइस एक्शन · ' + tag + ' (1:3+)'
      };
    }

    /* ================= v29 PURE CANDLESTICK PATTERN ENGINE (NO SUPERTREND POWER — 100% CANDLESTICK ONLY) ================= */
    function dsmAnalyzePureCandlestick(bars, idx, symId) {
      if (!bars || idx < 12 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      var p2 = bars[idx - 2];
      if (!c || !p1 || !p2 || !isFinite(c.close) || c.close <= 0) return null;

      var rng = Math.max(1e-8, c.high - c.low);
      var body = Math.abs(c.close - c.open);
      var bodyPct = body / rng;
      var bodyTop = Math.max(c.open, c.close);
      var bodyBot = Math.min(c.open, c.close);
      var upWick = Math.max(0, c.high - bodyTop);
      var loWick = Math.max(0, bodyBot - c.low);
      var isBull = c.close > c.open;
      var isBear = c.close < c.open;

      var p1Rng = Math.max(1e-8, p1.high - p1.low);
      var p1Body = Math.abs(p1.close - p1.open);
      var p1Bull = p1.close > p1.open;
      var p1Bear = p1.close < p1.open;

      var p2Rng = Math.max(1e-8, p2.high - p2.low);
      var p2Body = Math.abs(p2.close - p2.open);
      var p2Bull = p2.close > p2.open;
      var p2Bear = p2.close < p2.open;

      var avgRng = 0;
      var localLo = Infinity;
      var localHi = -Infinity;
      for (var k = idx - 10; k < idx; k++) {
        avgRng += Math.max(1e-8, bars[k].high - bars[k].low);
        if (k >= idx - 5) {
          if (bars[k].low < localLo) localLo = bars[k].low;
          if (bars[k].high > localHi) localHi = bars[k].high;
        }
      }
      avgRng = avgRng / 10;
      if (rng < avgRng * 0.65) return null; /* Skip tiny dead-volume noise candles */

      var side = null;
      var patName = '';
      var rawSl = null;

      /* BULLISH CANDLESTICK PATTERNS */
      if (isBull && p1Bear && c.close > p1.open && c.open <= p1.close && bodyPct >= 0.52 && p1.low <= localLo * 1.002) {
        side = 'long'; patName = 'बुलिश एंगल्फिंग';
        rawSl = Math.min(c.low, p1.low) - buf * 0.5;
      } else if (loWick >= Math.max(body * 2.1, rng * 0.55) && upWick <= rng * 0.25 && c.close >= c.low + rng * 0.62 && c.low <= localLo * 1.002) {
        side = 'long'; patName = 'हैमर / बुलिश पिन बार';
        rawSl = c.low - buf * 0.5;
      } else if (p2Bear && (p2Body / p2Rng) >= 0.45 && (p1Body / p1Rng) <= 0.36 && isBull && bodyPct >= 0.48 && c.close > (p2.open + p2.close) * 0.5) {
        side = 'long'; patName = 'मॉर्निंग स्टार';
        rawSl = Math.min(c.low, p1.low, p2.low) - buf * 0.5;
      } else if (isBull && bodyPct >= 0.78 && rng >= avgRng * 1.30 && c.close > p1.high) {
        side = 'long'; patName = 'बुलिश मारुबोज़ू';
        rawSl = c.low - buf * 0.5;
      }

      /* BEARISH CANDLESTICK PATTERNS */
      if (!side && isBear && p1Bull && c.close < p1.open && c.open >= p1.close && bodyPct >= 0.52 && p1.high >= localHi * 0.998) {
        side = 'short'; patName = 'बेयरिश एंगल्फिंग';
        rawSl = Math.max(c.high, p1.high) + buf * 0.5;
      } else if (!side && upWick >= Math.max(body * 2.1, rng * 0.55) && loWick <= rng * 0.25 && c.close <= c.high - rng * 0.62 && c.high >= localHi * 0.998) {
        side = 'short'; patName = 'शूटिंग स्टार / बेयरिश पिन बार';
        rawSl = c.high + buf * 0.5;
      } else if (!side && p2Bull && (p2Body / p2Rng) >= 0.45 && (p1Body / p1Rng) <= 0.36 && isBear && bodyPct >= 0.48 && c.close < (p2.open + p2.close) * 0.5) {
        side = 'short'; patName = 'ईवनिंग स्टार';
        rawSl = Math.max(c.high, p1.high, p2.high) + buf * 0.5;
      } else if (!side && isBear && bodyPct >= 0.78 && rng >= avgRng * 1.30 && c.close < p1.low) {
        side = 'short'; patName = 'बेयरिश मारुबोज़ू';
        rawSl = c.high + buf * 0.5;
      }

      if (!side) return null;
      var entryPx = c.close;
      var minRisk = Math.max(buf * 1.5, entryPx * 0.0025);
      var maxRisk = entryPx * 0.024;
      var risk = Math.abs(entryPx - rawSl);
      if (risk < minRisk) risk = minRisk;
      if (risk > maxRisk) risk = maxRisk;
      var finalSl = Number((side === 'long' ? (entryPx - risk) : (entryPx + risk)).toFixed(dec));
      var minTp3 = Number((side === 'long' ? (entryPx + risk * 3.0) : (entryPx - risk * 3.0)).toFixed(dec));

      return {
        side: side,
        exactSl: finalSl,
        exactTp: minTp3,
        risk: risk,
        reason: '🕯 कैंडलस्टिक पैटर्न · ' + patName + ' (1:3+)'
      };
    }


    /* ================= v30 PURE SUPERTREND (100, 1) RETEST SCALPING ENGINE (100% MARGIN · MAX 25% CAPITAL SL · 1:2 & 1:3) ================= */
    function dsmCapSlTpAt25PctCapital(side, entryPx, rawSl, rrMult, capitalInr, lots, lotSize, legFeeRate, liqPct, dec, buf) {
      var isLong = (side === 'long');
      var cap = Math.max(10, Number(capitalInr) || 500);
      var q = Math.max(1e-9, (Number(lots) || 1) * (Number(lotSize) || 0.001));
      var feeR = (isFinite(legFeeRate) && legFeeRate >= 0) ? legFeeRate : (0.0005 * 1.18);
      var rr = Math.max(1, Number(rrMult) || 2);

      /* STRICT MAX 25% CAPITAL LOSS CAP (INCLUDING BOTH-LEG DELTA FEES + 18% GST!) */
      var maxLossUsd = (cap * 0.25) / USD_INR;
      var estFee2LegUsd = (entryPx * q) * feeR * 2;
      var maxPriceLossUsd = Math.max(0.01, maxLossUsd - estFee2LegUsd);
      var maxRiskPts25 = maxPriceLossUsd / q;

      /* Also guarantee SL is safely inside Isolated Liquidation distance */
      var maxRiskPtsLiq = entryPx * Math.max(0.0008, (Number(liqPct) || 0.0375) * 0.82);
      var hardMaxRisk = Math.min(maxRiskPts25, maxRiskPtsLiq);

      var rawRisk = (isFinite(rawSl) && rawSl > 0) ? Math.abs(entryPx - rawSl) : hardMaxRisk;
      var minFloor = Math.min(hardMaxRisk, Math.max((buf || 5) * 0.5, entryPx * 0.0008));
      var finalRisk = Math.max(minFloor, Math.min(rawRisk, hardMaxRisk));

      var slPx = Number((isLong ? Math.max(0.1, entryPx - finalRisk) : (entryPx + finalRisk)).toFixed(dec));
      var tpPx = Number((isLong ? (entryPx + finalRisk * rr) : Math.max(0.1, entryPx - finalRisk * rr)).toFixed(dec));
      return {
        sl: slPx,
        tp: tpPx,
        risk: finalRisk,
        rrMult: rr,
        cappedBy25: rawRisk > hardMaxRisk + 1e-6,
        maxLossInr: Number((cap * 0.25).toFixed(2))
      };
    }

    function dsmAnalyzeStRetestScalp(bars, idx, symId, st100Arr, rrMult) {
      if (!bars || !st100Arr || idx < 3 || idx >= bars.length || st100Arr.length <= idx) return null;
      var stCur = st100Arr[idx];
      var stPrev = st100Arr[idx - 1];
      if (!stCur || !stPrev || !isFinite(stCur.val) || stCur.val <= 0) return null;

      /* STEP 1: Supertrend (100, 1) MUST have already closed & flipped direction on an earlier bar (never enter on raw flip!) */
      if (stCur.dir !== stPrev.dir) return null;
      var dir = stCur.dir;
      var hasFlipEarlier = false;
      var lookBackStart = Math.max(1, idx - 120);
      for (var k = idx - 1; k >= lookBackStart; k--) {
        if (st100Arr[k] && st100Arr[k - 1] && st100Arr[k].dir === dir && st100Arr[k - 1].dir !== dir) {
          hasFlipEarlier = true;
          break;
        }
        if (st100Arr[k] && st100Arr[k].dir !== dir) break;
      }
      if (!hasFlipEarlier) return null;

      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var stVal = Number(stCur.val);
      var prevStVal = Number(stPrev.val || stVal);
      var tolCur = stVal * 0.0032;
      var tolPrev = prevStVal * 0.0032;

      var side = null;
      var rawSl = null;
      var retestTag = '';

      /* STEP 2 & 3: Retest of Supertrend (100, 1) line + confirmation scalp candle closing in trend direction! */
      if (dir === 1) {
        var cTouchedBuy = (c.low <= stVal + tolCur) && (c.close > stVal) && (c.close > c.open);
        var p1TouchedBuy = (p1.low <= prevStVal + tolPrev) && (c.close > stVal) && (c.close > c.open) && (c.close > p1.high);
        if (cTouchedBuy || p1TouchedBuy) {
          side = 'long';
          rawSl = Math.min(c.low, p1.low, stVal) - buf * 0.4;
          retestTag = cTouchedBuy ? 'ST(100,1) BUY रीटेस्ट बाउंस' : 'ST(100,1) BUY रीटेस्ट कन्फर्म';
        }
      } else if (dir === -1) {
        var cTouchedSell = (c.high >= stVal - tolCur) && (c.close < stVal) && (c.close < c.open);
        var p1TouchedSell = (p1.high >= prevStVal - tolPrev) && (c.close < stVal) && (c.close < c.open) && (c.close < p1.low);
        if (cTouchedSell || p1TouchedSell) {
          side = 'short';
          rawSl = Math.max(c.high, p1.high, stVal) + buf * 0.4;
          retestTag = cTouchedSell ? 'ST(100,1) SELL रीटेस्ट रिजेक्शन' : 'ST(100,1) SELL रीटेस्ट कन्फर्म';
        }
      }

      if (!side) return null;
      var rr = Number(rrMult) || 2;
      var entryPx = Number(c.close.toFixed(dec));
      var rawRisk = Math.max(buf * 0.6, Math.abs(entryPx - rawSl));
      var previewSl = Number((side === 'long' ? Math.max(0.1, entryPx - rawRisk) : (entryPx + rawRisk)).toFixed(dec));
      var previewTp = Number((side === 'long' ? (entryPx + rawRisk * rr) : Math.max(0.1, entryPx - rawRisk * rr)).toFixed(dec));

      return {
        side: side,
        rawSl: rawSl,
        exactSl: previewSl,
        exactTp: previewTp,
        stVal: stVal,
        rrMult: rr,
        reason: (rr === 2 ? '⚡ ' : '🎯 ') + retestTag + ' (1:' + rr + ' स्कैल्प)'
      };
    }


    /* ================= v31 INTELLIGENT MEASURED-MOVE TP + MAX 25% CAPITAL SL CAP (100% MARGIN POWER) ================= */
    function dsmCapMeasuredSlTpAt25Pct(side, entryPx, rawSl, measuredTp, capitalInr, lots, lotSize, legFeeRate, liqPct, dec, buf) {
      var isLong = (side === 'long');
      var cap = Math.max(10, Number(capitalInr) || 500);
      var q = Math.max(1e-9, (Number(lots) || 1) * (Number(lotSize) || 0.001));
      var feeR = (isFinite(legFeeRate) && legFeeRate >= 0) ? legFeeRate : (0.0005 * 1.18);

      /* STRICT MAX 25% CAPITAL LOSS CAP (INCLUDING BOTH-LEG DELTA FEES + 18% GST!) */
      var maxLossUsd = (cap * 0.25) / USD_INR;
      var estFee2LegUsd = (entryPx * q) * feeR * 2;
      var maxPriceLossUsd = Math.max(0.01, maxLossUsd - estFee2LegUsd);
      var maxRiskPts25 = maxPriceLossUsd / q;

      /* Also guarantee SL is safely before Isolated Liquidation */
      var maxRiskPtsLiq = entryPx * Math.max(0.0008, (Number(liqPct) || 0.0375) * 0.82);
      var hardMaxRisk = Math.min(maxRiskPts25, maxRiskPtsLiq);

      var rawRisk = (isFinite(rawSl) && rawSl > 0) ? Math.abs(entryPx - rawSl) : hardMaxRisk;
      var minFloor = Math.min(hardMaxRisk, Math.max((buf || 5) * 0.5, entryPx * 0.0010));
      var finalRisk = Math.max(minFloor, Math.min(rawRisk, hardMaxRisk));

      /* Measured Move Target from exact pattern geometry (enforces >= 1:2 R:R and >= 5x round-trip fee clearance!) */
      var minFeeClearPts = entryPx * Math.max(0.0055, feeR * 10);
      var rawRew = (isFinite(measuredTp) && measuredTp > 0)
        ? (isLong ? (measuredTp - entryPx) : (entryPx - measuredTp))
        : (finalRisk * 2.5);
      var minRew = Math.max(finalRisk * 2.0, minFeeClearPts);
      var maxRew = Math.max(minRew * 1.1, finalRisk * 6.0);
      var finalRew = Math.max(minRew, Math.min(maxRew, rawRew > 0 ? rawRew : minRew));

      var slPx = Number((isLong ? Math.max(0.1, entryPx - finalRisk) : (entryPx + finalRisk)).toFixed(dec));
      var tpPx = Number((isLong ? (entryPx + finalRew) : Math.max(0.1, entryPx - finalRew)).toFixed(dec));
      var rrReal = Number((finalRew / Math.max(1e-6, finalRisk)).toFixed(1));

      return {
        sl: slPx,
        tp: tpPx,
        risk: finalRisk,
        reward: finalRew,
        rrMult: rrReal,
        cappedBy25: rawRisk > hardMaxRisk + 1e-6,
        maxLossInr: Number((cap * 0.25).toFixed(2))
      };
    }

    /* Fast O(W) Swing High / Swing Low Pivot Finder (Zero lag at 5000x Replay!) */
    function dsmFindSwingsFast(bars, idx, lookback) {
      var highs = [];
      var lows = [];
      var start = Math.max(2, idx - (lookback || 70));
      var end = idx - 2;
      for (var i = start; i <= end; i++) {
        var b = bars[i];
        if (!b) continue;
        if (b.high >= bars[i - 1].high && b.high >= bars[i - 2].high && b.high > bars[i + 1].high && b.high >= bars[i + 2].high) {
          highs.push({ i: i, px: b.high, t: b.time });
        }
        if (b.low <= bars[i - 1].low && b.low <= bars[i - 2].low && b.low < bars[i + 1].low && b.low <= bars[i + 2].low) {
          lows.push({ i: i, px: b.low, t: b.time });
        }
      }
      return { highs: highs, lows: lows };
    }

    /* Helper: Check Breakout Close OR Retest Confirmation on a Horizontal/Sloped Level */
    function dsmCheckBreakOrRetest(bars, idx, side, lvlAtCur, lvlAtPrev, entryMode, tolPct) {
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1) return false;
      var rng = Math.max(1e-8, c.high - c.low);
      var bodyPct = Math.abs(c.close - c.open) / rng;
      if (bodyPct < 0.40) return false;
      var tol = lvlAtCur * (tolPct || 0.0030);

      if (entryMode === 'retest') {
        /* Retest Confirmation: broke level 1..5 bars ago, now pulls back to kiss level & closes strongly in direction! */
        var p2 = bars[idx - 2];
        if (side === 'long') {
          var brokeEarlier = (p1.close > lvlAtPrev) || (p2 && p2.close > lvlAtPrev);
          var kissed = (c.low <= lvlAtCur + tol) && (c.low >= lvlAtCur - tol * 1.4);
          return brokeEarlier && kissed && (c.close > lvlAtCur) && (c.close > c.open);
        } else {
          var brokeEarlierS = (p1.close < lvlAtPrev) || (p2 && p2.close < lvlAtPrev);
          var kissedS = (c.high >= lvlAtCur - tol) && (c.high <= lvlAtCur + tol * 1.4);
          return brokeEarlierS && kissedS && (c.close < lvlAtCur) && (c.close < c.open);
        }
      } else {
        /* Direct Confirmed Breakout Close (Real body decisively closing past boundary!) */
        if (side === 'long') {
          return (c.close > c.open) && (c.close > lvlAtCur * 1.0004) && (p1.close <= lvlAtPrev * 1.0005);
        } else {
          return (c.close < c.open) && (c.close < lvlAtCur * 0.9996) && (p1.close >= lvlAtPrev * 0.9995);
        }
      }
    }

    /* ================= BOT 1: ALL CHART PATTERNS ENGINE (MEASURED MOVE TARGET · ZERO SUPERTREND) ================= */
    function dsmAnalyzeAllChartPatterns(bars, idx, symId, entryMode) {
      if (!bars || idx < 32 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var entryPx = c.close;
      var minPatternH = entryPx * 0.0062; /* Must clear >= 5x round-trip Delta fees! */
      var sw = dsmFindSwingsFast(bars, idx, 72);
      var H = sw.highs;
      var L = sw.lows;
      var mode = entryMode || 'breakout';

      var side = null;
      var patName = '';
      var rawSl = null;
      var measuredTp = null;
      var levelKey = 0;

      /* 1. INVERSE HEAD & SHOULDERS (BULLISH) */
      if (!side && L.length >= 3 && H.length >= 2) {
        var l1 = L[L.length - 3], l2 = L[L.length - 2], l3 = L[L.length - 1];
        if (l2.px < l1.px * 0.994 && l2.px < l3.px * 0.994 && Math.abs(l1.px - l3.px) / l1.px <= 0.018 && (idx - l3.i) <= 14) {
          var neckH = -Infinity;
          for (var hi1 = 0; hi1 < H.length; hi1++) {
            if (H[hi1].i > l1.i && H[hi1].i < l3.i && H[hi1].px > neckH) neckH = H[hi1].px;
          }
          var ihsHeight = neckH - l2.px;
          if (isFinite(neckH) && ihsHeight >= minPatternH && dsmCheckBreakOrRetest(bars, idx, 'long', neckH, neckH, mode, 0.0032)) {
            side = 'long';
            patName = 'इनवर्स हेड एंड शोल्डर';
            rawSl = Math.min(l3.px, c.low) - buf * 0.5;
            measuredTp = neckH + ihsHeight;
            levelKey = Math.round(neckH);
          }
        }
      }

      /* 2. HEAD & SHOULDERS (BEARISH) */
      if (!side && H.length >= 3 && L.length >= 2) {
        var h1 = H[H.length - 3], h2 = H[H.length - 2], h3 = H[H.length - 1];
        if (h2.px > h1.px * 1.006 && h2.px > h3.px * 1.006 && Math.abs(h1.px - h3.px) / h1.px <= 0.018 && (idx - h3.i) <= 14) {
          var neckL = Infinity;
          for (var li1 = 0; li1 < L.length; li1++) {
            if (L[li1].i > h1.i && L[li1].i < h3.i && L[li1].px < neckL) neckL = L[li1].px;
          }
          var hsHeight = h2.px - neckL;
          if (isFinite(neckL) && hsHeight >= minPatternH && dsmCheckBreakOrRetest(bars, idx, 'short', neckL, neckL, mode, 0.0032)) {
            side = 'short';
            patName = 'हेड एंड शोल्डर';
            rawSl = Math.max(h3.px, c.high) + buf * 0.5;
            measuredTp = neckL - hsHeight;
            levelKey = Math.round(neckL);
          }
        }
      }

      /* 3. DOUBLE BOTTOM (W PATTERN) */
      if (!side && L.length >= 2) {
        var b1 = L[L.length - 2], b2 = L[L.length - 1];
        if ((b2.i - b1.i) >= 5 && (idx - b2.i) <= 16 && Math.abs(b2.px - b1.px) / b1.px <= 0.011) {
          var midPeak = -Infinity;
          for (var k = b1.i + 1; k < b2.i; k++) { if (bars[k].high > midPeak) midPeak = bars[k].high; }
          var wHeight = midPeak - Math.min(b1.px, b2.px);
          if (wHeight >= minPatternH && dsmCheckBreakOrRetest(bars, idx, 'long', midPeak, midPeak, mode, 0.0032)) {
            side = 'long';
            patName = 'डबल बॉटम (W पैटर्न)';
            rawSl = Math.min(b2.px, c.low, p1.low) - buf * 0.5;
            measuredTp = midPeak + wHeight;
            levelKey = Math.round(midPeak);
          }
        }
      }

      /* 4. DOUBLE TOP (M PATTERN) */
      if (!side && H.length >= 2) {
        var t1 = H[H.length - 2], t2 = H[H.length - 1];
        if ((t2.i - t1.i) >= 5 && (idx - t2.i) <= 16 && Math.abs(t2.px - t1.px) / t1.px <= 0.011) {
          var midTrough = Infinity;
          for (var k2 = t1.i + 1; k2 < t2.i; k2++) { if (bars[k2].low < midTrough) midTrough = bars[k2].low; }
          var mHeight = Math.max(t1.px, t2.px) - midTrough;
          if (mHeight >= minPatternH && dsmCheckBreakOrRetest(bars, idx, 'short', midTrough, midTrough, mode, 0.0032)) {
            side = 'short';
            patName = 'डबल टॉप (M पैटर्न)';
            rawSl = Math.max(t2.px, c.high, p1.high) + buf * 0.5;
            measuredTp = midTrough - mHeight;
            levelKey = Math.round(midTrough);
          }
        }
      }

      /* 5. CUP & HANDLE (BULLISH) */
      if (!side && H.length >= 2 && L.length >= 2) {
        var rim1 = H[H.length - 2], rim2 = H[H.length - 1];
        if ((rim2.i - rim1.i) >= 12 && (idx - rim2.i) >= 3 && (idx - rim2.i) <= 14 && Math.abs(rim2.px - rim1.px) / rim1.px <= 0.014) {
          var cupLow = Infinity;
          for (var ck = rim1.i + 1; ck < rim2.i; ck++) { if (bars[ck].low < cupLow) cupLow = bars[ck].low; }
          var handleLow = Infinity;
          for (var hk = rim2.i + 1; hk < idx; hk++) { if (bars[hk].low < handleLow) handleLow = bars[hk].low; }
          var rimPx = Math.max(rim1.px, rim2.px);
          var cupDepth = rimPx - cupLow;
          var handleDrop = rimPx - handleLow;
          if (cupDepth >= minPatternH * 1.4 && handleDrop > 0 && handleDrop <= cupDepth * 0.48 && dsmCheckBreakOrRetest(bars, idx, 'long', rimPx, rimPx, mode, 0.0032)) {
            side = 'long';
            patName = 'कप एंड हैंडल';
            rawSl = handleLow - buf * 0.5;
            measuredTp = rimPx + cupDepth;
            levelKey = Math.round(rimPx);
          }
        }
      }

      /* 6. ASCENDING / DESCENDING / SYMMETRICAL TRIANGLES + RISING / FALLING WEDGES + RECTANGLE BOX */
      if (!side && H.length >= 2 && L.length >= 2) {
        var uh1 = H[H.length - 2], uh2 = H[H.length - 1];
        var dl1 = L[L.length - 2], dl2 = L[L.length - 1];
        var spanH = uh2.i - uh1.i;
        var spanL = dl2.i - dl1.i;
        if (spanH >= 4 && spanL >= 4 && (idx - Math.max(uh2.i, dl2.i)) <= 16) {
          var slopeU = (uh2.px - uh1.px) / spanH;
          var slopeL = (dl2.px - dl1.px) / spanL;
          var uCur = uh2.px + slopeU * (idx - uh2.i);
          var uPrev = uh2.px + slopeU * (idx - 1 - uh2.i);
          var lCur = dl2.px + slopeL * (idx - dl2.i);
          var lPrev = dl2.px + slopeL * (idx - 1 - dl2.i);

          var uFlat = Math.abs(uh2.px - uh1.px) / uh1.px <= 0.0065;
          var lFlat = Math.abs(dl2.px - dl1.px) / dl1.px <= 0.0065;
          var mouthH = Math.max(uh1.px, uh2.px) - Math.min(dl1.px, dl2.px);

          if (mouthH >= minPatternH && uCur > lCur) {
            /* 6a. Rectangle Box Breakout / Breakdown */
            if (uFlat && lFlat) {
              var boxTop = Math.max(uh1.px, uh2.px);
              var boxBot = Math.min(dl1.px, dl2.px);
              if (dsmCheckBreakOrRetest(bars, idx, 'long', boxTop, boxTop, mode, 0.0030)) {
                side = 'long'; patName = 'रेक्टैंगल बॉक्स ब्रेकआउट';
                rawSl = Math.max(boxBot, c.low) - buf * 0.5;
                measuredTp = boxTop + (boxTop - boxBot);
                levelKey = Math.round(boxTop);
              } else if (dsmCheckBreakOrRetest(bars, idx, 'short', boxBot, boxBot, mode, 0.0030)) {
                side = 'short'; patName = 'रेक्टैंगल बॉक्स ब्रेकडाउन';
                rawSl = Math.min(boxTop, c.high) + buf * 0.5;
                measuredTp = boxBot - (boxTop - boxBot);
                levelKey = Math.round(boxBot);
              }
            }
            /* 6b. Ascending Triangle (Flat Top + Rising Lows -> Bullish Breakout) */
            else if (uFlat && slopeL > 0) {
              var ascTop = Math.max(uh1.px, uh2.px);
              if (dsmCheckBreakOrRetest(bars, idx, 'long', ascTop, ascTop, mode, 0.0030)) {
                side = 'long'; patName = 'असेंडिंग ट्रायंगल ब्रेकआउट';
                rawSl = Math.min(dl2.px, c.low) - buf * 0.5;
                measuredTp = ascTop + mouthH;
                levelKey = Math.round(ascTop);
              }
            }
            /* 6c. Descending Triangle (Flat Bottom + Falling Highs -> Bearish Breakdown) */
            else if (lFlat && slopeU < 0) {
              var descBot = Math.min(dl1.px, dl2.px);
              if (dsmCheckBreakOrRetest(bars, idx, 'short', descBot, descBot, mode, 0.0030)) {
                side = 'short'; patName = 'डिसेंडिंग ट्रायंगल ब्रेकडाउन';
                rawSl = Math.max(uh2.px, c.high) + buf * 0.5;
                measuredTp = descBot - mouthH;
                levelKey = Math.round(descBot);
              }
            }
            /* 6d. Symmetrical Triangle (Falling Highs + Rising Lows) */
            else if (slopeU < 0 && slopeL > 0) {
              if (dsmCheckBreakOrRetest(bars, idx, 'long', uCur, uPrev, mode, 0.0030)) {
                side = 'long'; patName = 'सिमेट्रिकल ट्रायंगल ब्रेकआउट';
                rawSl = Math.min(lCur, c.low) - buf * 0.5;
                measuredTp = uCur + mouthH;
                levelKey = Math.round(uCur);
              } else if (dsmCheckBreakOrRetest(bars, idx, 'short', lCur, lPrev, mode, 0.0030)) {
                side = 'short'; patName = 'सिमेट्रिकल ट्रायंगल ब्रेकडाउन';
                rawSl = Math.max(uCur, c.high) + buf * 0.5;
                measuredTp = lCur - mouthH;
                levelKey = Math.round(lCur);
              }
            }
            /* 6e. Falling Wedge (Both Falling, Upper Steeper -> Bullish Breakout) */
            else if (slopeU < 0 && slopeL < 0 && slopeU < slopeL) {
              if (dsmCheckBreakOrRetest(bars, idx, 'long', uCur, uPrev, mode, 0.0030)) {
                side = 'long'; patName = 'फॉलिंग वेज ब्रेकआउट';
                rawSl = Math.min(dl2.px, c.low) - buf * 0.5;
                measuredTp = uCur + mouthH;
                levelKey = Math.round(uCur);
              }
            }
            /* 6f. Rising Wedge (Both Rising, Lower Steeper -> Bearish Breakdown) */
            else if (slopeU > 0 && slopeL > 0 && slopeL > slopeU) {
              if (dsmCheckBreakOrRetest(bars, idx, 'short', lCur, lPrev, mode, 0.0030)) {
                side = 'short'; patName = 'राइजिंग वेज ब्रेकडाउन';
                rawSl = Math.max(uh2.px, c.high) + buf * 0.5;
                measuredTp = lCur - mouthH;
                levelKey = Math.round(lCur);
              }
            }
          }
        }
      }

      /* 7. BULLISH / BEARISH FLAG & PENNANT (STRONG FLAGPOLE + TIGHT CONSOLIDATION BREAKOUT) */
      if (!side && idx >= 22) {
        var consLen = 7;
        var poleLen = 9;
        var consHi = -Infinity, consLo = Infinity;
        for (var fi = idx - consLen; fi <= idx - 1; fi++) {
          if (bars[fi].high > consHi) consHi = bars[fi].high;
          if (bars[fi].low < consLo) consLo = bars[fi].low;
        }
        var poleStart = bars[idx - consLen - poleLen];
        var poleEnd = bars[idx - consLen];
        var poleMove = poleEnd.close - poleStart.open;
        var poleAbs = Math.abs(poleMove);
        var consRange = consHi - consLo;
        if (poleAbs >= entryPx * 0.020 && consRange > 0 && consRange <= poleAbs * 0.52) {
          if (poleMove > 0 && dsmCheckBreakOrRetest(bars, idx, 'long', consHi, consHi, mode, 0.0028)) {
            side = 'long';
            patName = 'बुलिश फ्लैग / पेनेंट';
            rawSl = Math.min(consLo, c.low) - buf * 0.5;
            measuredTp = entryPx + poleAbs;
            levelKey = Math.round(consHi);
          } else if (poleMove < 0 && dsmCheckBreakOrRetest(bars, idx, 'short', consLo, consLo, mode, 0.0028)) {
            side = 'short';
            patName = 'बेयरिश फ्लैग / पेनेंट';
            rawSl = Math.max(consHi, c.high) + buf * 0.5;
            measuredTp = entryPx - poleAbs;
            levelKey = Math.round(consLo);
          }
        }
      }

      if (!side || !isFinite(measuredTp)) return null;
      return {
        side: side,
        rawSl: rawSl,
        measuredTp: Number(measuredTp.toFixed(dec)),
        exactSl: Number(rawSl.toFixed(dec)),
        exactTp: Number(measuredTp.toFixed(dec)),
        levelKey: levelKey,
        reason: '📊 चार्ट पैटर्न · ' + patName + ' (नापा TP)'
      };
    }

    /* ================= BOT 2: ALL TRENDLINE & CHANNEL PATTERNS ENGINE (MEASURED TARGET · ZERO SUPERTREND) ================= */
    function dsmAnalyzeAllTrendlinePatterns(bars, idx, symId, entryMode) {
      if (!bars || idx < 28 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var entryPx = c.close;
      var minMoveH = entryPx * 0.0062;
      var sw = dsmFindSwingsFast(bars, idx, 75);
      var H = sw.highs;
      var L = sw.lows;
      var mode = entryMode || 'breakout';

      var rng = Math.max(1e-8, c.high - c.low);
      var bodyPct = Math.abs(c.close - c.open) / rng;
      if (bodyPct < 0.36) return null;

      /* Validate clean geometric trendline (counts touches & ensures intermediate closes do NOT break line!) */
      function evalTrendline(pA, pB, isSupport) {
        var span = pB.i - pA.i;
        if (span < 5 || (idx - pB.i) > 28) return null;
        var slope = (pB.px - pA.px) / span;
        var touches = 2;
        var maxDev = 0;
        for (var j = pA.i + 1; j <= idx - 2; j++) {
          var lineY = pA.px + slope * (j - pA.i);
          var tolJ = lineY * 0.0032;
          if (isSupport) {
            if (bars[j].close < lineY - tolJ) return null; /* Line already broken earlier */
            if (Math.abs(bars[j].low - lineY) <= tolJ && j !== pB.i) touches++;
            var devU = bars[j].high - lineY;
            if (devU > maxDev) maxDev = devU;
          } else {
            if (bars[j].close > lineY + tolJ) return null;
            if (Math.abs(bars[j].high - lineY) <= tolJ && j !== pB.i) touches++;
            var devD = lineY - bars[j].low;
            if (devD > maxDev) maxDev = devD;
          }
        }
        var curY = pA.px + slope * (idx - pA.i);
        var prevY = pA.px + slope * (idx - 1 - pA.i);
        if (!isFinite(curY) || curY <= 0) return null;
        return { slope: slope, curY: curY, prevY: prevY, touches: touches, channelW: maxDev };
      }

      /* Build best valid Rising Support Trendline & Falling Resistance Trendline */
      var bestSup = null;
      for (var li = L.length - 1; li >= 1 && !bestSup; li--) {
        for (var lj = li - 1; lj >= Math.max(0, li - 3); lj--) {
          if (L[li].px > L[lj].px * 1.002) {
            var supTry = evalTrendline(L[lj], L[li], true);
            if (supTry && supTry.channelW >= minMoveH) { bestSup = supTry; break; }
          }
        }
      }

      var bestRes = null;
      for (var hi = H.length - 1; hi >= 1 && !bestRes; hi--) {
        for (var hj = hi - 1; hj >= Math.max(0, hi - 3); hj--) {
          if (H[hi].px < H[hj].px * 0.998) {
            var resTry = evalTrendline(H[hj], H[hi], false);
            if (resTry && resTry.channelW >= minMoveH) { bestRes = resTry; break; }
          }
        }
      }

      /* Check Parallel Channel alignment if both exist */
      var isParallelRising = false;
      var isParallelFalling = false;
      if (bestSup && H.length >= 2) {
        var rSpan = H[H.length - 1].i - H[H.length - 2].i;
        if (rSpan >= 5) {
          var rSlope = (H[H.length - 1].px - H[H.length - 2].px) / rSpan;
          if (rSlope > 0 && Math.abs(rSlope - bestSup.slope) <= Math.abs(bestSup.slope) * 0.55) isParallelRising = true;
        }
      }
      if (bestRes && L.length >= 2) {
        var sSpan = L[L.length - 1].i - L[L.length - 2].i;
        if (sSpan >= 5) {
          var sSlope = (L[L.length - 1].px - L[L.length - 2].px) / sSpan;
          if (sSlope < 0 && Math.abs(sSlope - bestRes.slope) <= Math.abs(bestRes.slope) * 0.55) isParallelFalling = true;
        }
      }

      var side = null;
      var tlName = '';
      var rawSl = null;
      var measuredTp = null;
      var levelKey = 0;

      /* 1. DOWNTREND RESISTANCE TRENDLINE BREAKOUT (OR FALLING CHANNEL BREAKOUT) */
      if (!side && bestRes && dsmCheckBreakOrRetest(bars, idx, 'long', bestRes.curY, bestRes.prevY, mode, 0.0032)) {
        side = 'long';
        tlName = isParallelFalling
          ? ('फॉलिंग चैनल ब्रेकआउट (' + bestRes.touches + ' स्पर्श)')
          : ('डाउनट्रेंड लाइन ब्रेकआउट (' + bestRes.touches + ' स्पर्श)');
        rawSl = Math.min(bestRes.curY, c.low, p1.low) - buf * 0.5;
        measuredTp = bestRes.curY + bestRes.channelW;
        levelKey = Math.round(bestRes.curY);
      }

      /* 2. UPTREND SUPPORT TRENDLINE BREAKDOWN (OR RISING CHANNEL BREAKDOWN) */
      if (!side && bestSup && dsmCheckBreakOrRetest(bars, idx, 'short', bestSup.curY, bestSup.prevY, mode, 0.0032)) {
        side = 'short';
        tlName = isParallelRising
          ? ('राइजिंग चैनल ब्रेकडाउन (' + bestSup.touches + ' स्पर्श)')
          : ('अपट्रेंड लाइन ब्रेकडाउन (' + bestSup.touches + ' स्पर्श)');
        rawSl = Math.max(bestSup.curY, c.high, p1.high) + buf * 0.5;
        measuredTp = bestSup.curY - bestSup.channelW;
        levelKey = Math.round(bestSup.curY);
      }

      /* 3. UPTREND SUPPORT TRENDLINE BOUNCE (OR RISING PARALLEL CHANNEL BOUNCE) */
      if (!side && bestSup) {
        var tolSup = bestSup.curY * 0.0034;
        var touchedSup = (c.low <= bestSup.curY + tolSup && c.close > bestSup.curY && c.close > c.open)
                      || (p1.low <= bestSup.prevY + tolSup && c.close > bestSup.curY && c.close > c.open && c.close > p1.high);
        if (touchedSup) {
          side = 'long';
          tlName = isParallelRising
            ? ('राइजिंग चैनल सपोर्ट बाउंस (' + bestSup.touches + ' स्पर्श)')
            : ('अपट्रेंड सपोर्ट लाइन बाउंस (' + bestSup.touches + ' स्पर्श)');
          rawSl = Math.min(c.low, p1.low, bestSup.curY) - buf * 0.5;
          measuredTp = bestSup.curY + bestSup.channelW;
          levelKey = Math.round(bestSup.curY);
        }
      }

      /* 4. DOWNTREND RESISTANCE TRENDLINE REJECTION (OR FALLING PARALLEL CHANNEL REJECTION) */
      if (!side && bestRes) {
        var tolRes = bestRes.curY * 0.0034;
        var touchedRes = (c.high >= bestRes.curY - tolRes && c.close < bestRes.curY && c.close < c.open)
                      || (p1.high >= bestRes.prevY - tolRes && c.close < bestRes.curY && c.close < c.open && c.close < p1.low);
        if (touchedRes) {
          side = 'short';
          tlName = isParallelFalling
            ? ('फॉलिंग चैनल रेजिस्टेंस रिजेक्शन (' + bestRes.touches + ' स्पर्श)')
            : ('डाउनट्रेंड रेजिस्टेंस लाइन रिजेक्शन (' + bestRes.touches + ' स्पर्श)');
          rawSl = Math.max(c.high, p1.high, bestRes.curY) + buf * 0.5;
          measuredTp = bestRes.curY - bestRes.channelW;
          levelKey = Math.round(bestRes.curY);
        }
      }

      if (!side || !isFinite(measuredTp)) return null;
      return {
        side: side,
        rawSl: rawSl,
        measuredTp: Number(measuredTp.toFixed(dec)),
        exactSl: Number(rawSl.toFixed(dec)),
        exactTp: Number(measuredTp.toFixed(dec)),
        levelKey: levelKey,
        reason: '📐 ट्रेंडलाइन पैटर्न · ' + tlName + ' (नापा TP)'
      };
    }


    /* ================= v32 STRICT 1.0% / 1.1% MAX DRAWDOWN QUALIFICATION ENGINE ================= */
    var DSM_DD_THROTTLE_PCT = 0.80; /* >= 0.80% DD -> जोखिम आधा (0.12%) */
    var DSM_DD_HARD_LOCK_PCT = 1.05;/* >= 1.05% DD -> नए ट्रेड लॉक (1.10% सीमा कभी न टूटे!) */
    var DSM_DD_QUALIFY_MAX = 100.0; /* v48: सभी ड्रॉडाउन सीमाएँ हटाई गईं */

    /* Helper: Fast EMA & RSI & ATR over recent window (zero lag at 5000x Replay!) */
    function dsmCalcEmaAt(bars, idx, period) {
      var start = Math.max(0, idx - period * 2);
      var k = 2 / (period + 1);
      var ema = bars[start].close;
      for (var i = start + 1; i <= idx; i++) {
        ema = bars[i].close * k + ema * (1 - k);
      }
      return ema;
    }

    function dsmCalcRsi14At(bars, idx) {
      var p = 14;
      if (idx < p + 1) return 50;
      var gains = 0, losses = 0;
      for (var i = idx - p + 1; i <= idx; i++) {
        var chg = bars[i].close - bars[i - 1].close;
        if (chg > 0) gains += chg;
        else losses -= chg;
      }
      if (losses <= 1e-9) return 100;
      var rs = (gains / p) / (losses / p);
      return 100 - (100 / (1 + rs));
    }

    function dsmCalcAtrAt(bars, idx, period) {
      var p = period || 14;
      var start = Math.max(1, idx - p + 1);
      var sum = 0, cnt = 0;
      for (var i = start; i <= idx; i++) {
        var tr = Math.max(
          bars[i].high - bars[i].low,
          Math.abs(bars[i].high - bars[i - 1].close),
          Math.abs(bars[i].low - bars[i - 1].close)
        );
        sum += tr; cnt++;
      }
      return cnt > 0 ? (sum / cnt) : 0;
    }

    /* Strict 0.25% / 0.12% Risk Position Sizing & SL/TP Guaranteeing Total Loss (incl. Fees + 18% GST) <= Allowed Risk! */
    function dsmCalcDdSafeOrderAndSlTp(side, entryPx, rawSl, rrMult, equityInr, curDdPct, leverage, symObj, legFeeRate, allowAutoBoost) {
      var isLong = (side === 'long');
      var eq = Math.max(0, Number(equityInr) || 0);
      var ddNow = Math.max(0, Number(curDdPct) || 0);
      var dec = (symObj && symObj.dec) || 1;
      var buf = (symObj && symObj.slBuf) || 10;
      var lotSize = (symObj && symObj.contractSize) || 0.001;
      var feeR = (isFinite(legFeeRate) && legFeeRate >= 0) ? legFeeRate : (0.0005 * 1.18);
      var rr = Math.max(1.5, Number(rrMult) || 2.5);

      /* Tier 2 Hard Lock: NEVER open a trade if DD >= 1.05% */
      if (ddNow >= DSM_DD_HARD_LOCK_PCT) {
        return { ok: false, reason: 'DD_LOCK', riskPct: 0 };
      }

      /* Tier 1 & Tier 2 Risk Budget: 0.25% normally, 0.12% when DD >= 0.80%, and NEVER exceed remaining headroom to 1.05%! */
      var baseRiskPct = (ddNow >= DSM_DD_THROTTLE_PCT) ? 0.12 : 0.25;
      var headroomPct = Math.max(0, DSM_DD_HARD_LOCK_PCT - ddNow - 0.02);
      var allowedRiskPct = Math.min(baseRiskPct, headroomPct);
      if (allowedRiskPct < 0.05) {
        return { ok: false, reason: 'DD_HEADROOM', riskPct: 0 };
      }

      var maxRiskInr = eq * (allowedRiskPct / 100);
      var maxRiskUsd = maxRiskInr / USD_INR;

      /* Compute raw SL distance from pattern/swing */
      var rawDist = (isFinite(rawSl) && rawSl > 0) ? Math.abs(entryPx - rawSl) : (entryPx * 0.004);
      var minDist = Math.max(buf * 0.8, entryPx * 0.0020);
      var maxDist = entryPx * 0.015;
      var slDist = Math.max(minDist, Math.min(maxDist, rawDist));

      /* Max lots allowed by 0.25% / 0.12% risk budget INCLUDING both-leg Delta fees + 18% GST */
      var perLotRiskUsd = (slDist * lotSize) + (entryPx * lotSize * feeR * 2);
      var riskLots = perLotRiskUsd > 0 ? Math.floor(maxRiskUsd / perLotRiskUsd) : 0;

      /* If 1 lot slightly exceeds raw slDist but fits comfortably with tightened SL still >= 0.14% away and fees < 55% of maxRiskUsd */
      if (riskLots < 1) {
        var oneLotFeeUsd = entryPx * lotSize * feeR * 2;
        if (maxRiskUsd > oneLotFeeUsd * 1.85) {
          var tightDist = (maxRiskUsd - oneLotFeeUsd) / lotSize;
          if (tightDist >= entryPx * 0.0014) {
            slDist = tightDist;
            riskLots = 1;
          }
        }
      }
      if (riskLots < 1) {
        return { ok: false, reason: 'SMALL_CAP_FOR_025', riskPct: allowedRiskPct, maxRiskInr: maxRiskInr };
      }

      /* Also cap lots by available margin at chosen leverage */
      var maxOrd = rbCalcRealDeltaOrder(eq, entryPx, leverage, symObj, allowAutoBoost);
      if (!maxOrd || maxOrd.lots < 1) {
        return { ok: false, reason: 'LOW_MARGIN', riskPct: allowedRiskPct };
      }
      var finalLots = Math.min(riskLots, maxOrd.lots);
      var qty = finalLots * lotSize;

      /* Final double-check: guarantee SL is safely before Isolated Liquidation AND total loss <= maxRiskUsd */
      var liqDistMax = entryPx * Math.max(0.001, (maxOrd.liqPct || 0.0375) * 0.80);
      var exactFee2LegUsd = entryPx * qty * feeR * 2;
      var exactMaxPriceDist = Math.max(0.1, (maxRiskUsd - exactFee2LegUsd) / qty);
      var finalSlDist = Math.min(slDist, liqDistMax, exactMaxPriceDist);
      if (finalSlDist < entryPx * 0.0010) {
        return { ok: false, reason: 'SL_TOO_TIGHT', riskPct: allowedRiskPct };
      }

      var slPx = Number((isLong ? Math.max(0.1, entryPx - finalSlDist) : (entryPx + finalSlDist)).toFixed(dec));
      var tpPx = Number((isLong ? (entryPx + finalSlDist * rr) : Math.max(0.1, entryPx - finalSlDist * rr)).toFixed(dec));
      var usedImUsd = (entryPx * qty) / Math.max(1, maxOrd.lev);
      var usedFeeUsd = exactFee2LegUsd;

      return {
        ok: true,
        lots: finalLots,
        lotSize: lotSize,
        lev: maxOrd.lev,
        liqPct: maxOrd.liqPct,
        boosted: !!maxOrd.boosted,
        usedImInr: Number((usedImUsd * USD_INR).toFixed(2)),
        usedFeeUsd: usedFeeUsd,
        usedTotalInr: Number(((usedImUsd + usedFeeUsd) * USD_INR).toFixed(2)),
        sl: slPx,
        tp: tpPx,
        risk: finalSlDist,
        rrMult: rr,
        riskPct: allowedRiskPct,
        throttled: (ddNow >= DSM_DD_THROTTLE_PCT)
      };
    }

    /* ================= BOT 1: TREND-PULLBACK & MOMENTUM ENGINE (200 EMA + 20 EMA PULLBACK + RSI + VOLUME · 1:2.5) ================= */
    function dsmAnalyzeTrendPullback(bars, idx, symId) {
      if (!bars || idx < 60 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var macroLen = idx >= 200 ? 200 : 100;
      var emaMacro = dsmCalcEmaAt(bars, idx, macroLen);
      var ema20 = dsmCalcEmaAt(bars, idx, 20);
      var ema50 = dsmCalcEmaAt(bars, idx, 50);
      var rsi = dsmCalcRsi14At(bars, idx);
      var atr = dsmCalcAtrAt(bars, idx, 14);
      if (!isFinite(atr) || atr <= 0) return null;

      var volSum = 0;
      for (var vi = idx - 20; vi < idx; vi++) volSum += Number(bars[vi].volume || 0);
      var avgVol = volSum / 20;
      var volOk = (avgVol <= 0) || (Number(c.volume || 0) >= avgVol * 1.02);
      if (!volOk) return null;

      var rng = Math.max(1e-8, c.high - c.low);
      var bodyPct = Math.abs(c.close - c.open) / rng;
      if (bodyPct < 0.42) return null;

      var side = null;
      var rawSl = null;
      var tag = '';

      /* LONG: Above Macro EMA & EMA20 > EMA50 -> Pullback kisses EMA20 & bounces with strong green close + RSI 42..68 */
      if (c.close > emaMacro && ema20 > ema50 && rsi >= 42 && rsi <= 68) {
        var kissedUp = (c.low <= ema20 + atr * 0.35 || p1.low <= ema20 + atr * 0.35) && (c.close > ema20) && (c.close > c.open) && (c.close > p1.close);
        if (kissedUp) {
          side = 'long';
          rawSl = Math.min(c.low, p1.low, ema20 - atr * 0.45) - buf * 0.3;
          tag = '200EMA अपट्रेंड + 20EMA पुलबैक बाउंस (RSI ' + Math.round(rsi) + ')';
        }
      }

      /* SHORT: Below Macro EMA & EMA20 < EMA50 -> Pullback kisses EMA20 & rejects with strong red close + RSI 32..58 */
      if (!side && c.close < emaMacro && ema20 < ema50 && rsi >= 32 && rsi <= 58) {
        var kissedDn = (c.high >= ema20 - atr * 0.35 || p1.high >= ema20 - atr * 0.35) && (c.close < ema20) && (c.close < c.open) && (c.close < p1.close);
        if (kissedDn) {
          side = 'short';
          rawSl = Math.max(c.high, p1.high, ema20 + atr * 0.45) + buf * 0.3;
          tag = '200EMA डाउनट्रेंड + 20EMA पुलबैक रिजेक्शन (RSI ' + Math.round(rsi) + ')';
        }
      }

      if (!side) return null;
      return {
        side: side,
        rawSl: rawSl,
        rrMult: 2.5,
        exactSl: Number(rawSl.toFixed(dec)),
        exactTp: Number((side === 'long' ? (c.close + Math.abs(c.close - rawSl) * 2.5) : Math.max(0.1, c.close - Math.abs(c.close - rawSl) * 2.5)).toFixed(dec)),
        reason: '📈 ट्रेंड-पुलबैक · ' + tag + ' (1:2.5)'
      };
    }

    /* ================= BOT 2: VOLATILITY SQUEEZE BREAKOUT ENGINE (ATR/RANGE SQUEEZE + HIGH-VOL BREAKOUT · 1:3) ================= */
    function dsmAnalyzeSqueezeBreakout(bars, idx, symId) {
      if (!bars || idx < 55 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      if (!c || !isFinite(c.close) || c.close <= 0) return null;

      /* Check Volatility Squeeze over prior 12 bars vs 50-bar baseline ATR */
      var atr14 = dsmCalcAtrAt(bars, idx - 1, 14);
      var atr50 = dsmCalcAtrAt(bars, idx - 1, 50);
      if (!isFinite(atr14) || !isFinite(atr50) || atr50 <= 0) return null;

      var boxHi = -Infinity, boxLo = Infinity, volSum = 0;
      for (var k = idx - 12; k <= idx - 1; k++) {
        if (bars[k].high > boxHi) boxHi = bars[k].high;
        if (bars[k].low < boxLo) boxLo = bars[k].low;
        volSum += Number(bars[k].volume || 0);
      }
      var avgVol12 = volSum / 12;
      var boxWidthPct = (boxHi - boxLo) / c.close;
      var isSqueezed = (atr14 <= atr50 * 0.88) || (boxWidthPct <= 0.022);
      if (!isSqueezed) return null;

      /* Breakout candle must have strong real body (>= 52%) AND strong volume expansion (>= 1.22x 12-bar avg) */
      var rng = Math.max(1e-8, c.high - c.low);
      var bodyPct = Math.abs(c.close - c.open) / rng;
      var volExpOk = (avgVol12 <= 0) || (Number(c.volume || 0) >= avgVol12 * 1.22);
      if (bodyPct < 0.52 || !volExpOk) return null;

      var boxMid = (boxHi + boxLo) * 0.5;
      var side = null;
      var rawSl = null;
      var tag = '';

      if (c.close > boxHi * 1.0005 && c.close > c.open) {
        side = 'long';
        rawSl = Math.max(boxMid, c.low) - buf * 0.3;
        tag = 'संकुचन अप-ब्रेकआउट (' + (boxWidthPct * 100).toFixed(1) + '% दायरा)';
      } else if (c.close < boxLo * 0.9995 && c.close < c.open) {
        side = 'short';
        rawSl = Math.min(boxMid, c.high) + buf * 0.3;
        tag = 'संकुचन डाउन-ब्रेकआउट (' + (boxWidthPct * 100).toFixed(1) + '% दायरा)';
      }

      if (!side) return null;
      return {
        side: side,
        rawSl: rawSl,
        rrMult: 3.0,
        exactSl: Number(rawSl.toFixed(dec)),
        exactTp: Number((side === 'long' ? (c.close + Math.abs(c.close - rawSl) * 3.0) : Math.max(0.1, c.close - Math.abs(c.close - rawSl) * 3.0)).toFixed(dec)),
        reason: '💥 संकुचन-ब्रेकआउट · ' + tag + ' (1:3)'
      };
    }

    function detectSignalsForSingleSym(scanSym, bars) {
      if (!autoTrade.strategies || autoTrade.strategies.st1001 === false) return [];
      var raw1h = null;
      if (scanSym === currentSym && currentTf === '1h' && rawCandles && rawCandles.length >= 12) {
        raw1h = rawCandles;
      } else if (typeof autoMtfBars !== 'undefined' && autoMtfBars[scanSym] && autoMtfBars[scanSym]['1h'] && autoMtfBars[scanSym]['1h'].length >= 12) {
        raw1h = autoMtfBars[scanSym]['1h'];
      } else if (bars && bars.length >= 12 && !(bars[bars.length - 1] && bars[bars.length - 1].isRenko)) {
        raw1h = bars;
      } else {
        if (typeof fetchMtfBarsFor === 'function') fetchMtfBarsFor(scanSym, '1h');
        return [];
      }
      var sig = dsmEval1hRenkoSuperTrendSignal(scanSym, raw1h);
      return sig ? [sig] : [];
    }

    function detectAllAutoStrategySignals() {
      var allSigs = [];
      var symTargets = (autoTrade.targetMode === 'both_50_50')
        ? ['BTCUSD', 'ETHUSD']
        : [((autoChart.candles.length >= 30 && !autoChart.isOpt) ? autoChart.sym : currentSym)];

      /* v43 DSM AI RENKO + ORIGINAL SUPERTREND (10, 2) ENGINE:
         Evaluates active chart timeframe on active symbol (100% synced with screen!) & 1h on secondary symbol */
      for (var rti = 0; rti < symTargets.length; rti++) {
        var rSym = symTargets[rti];
        if (!rSym || (rSym !== 'BTCUSD' && rSym !== 'ETHUSD')) rSym = 'BTCUSD';
        var useTfR = (rSym === currentSym && rawCandles && rawCandles.length >= 12) ? (currentTf || '1h') : '1h';
        var rRawBars = (rSym === currentSym && rawCandles && rawCandles.length >= 12)
          ? rawCandles
          : ((typeof autoMtfBars !== 'undefined' && autoMtfBars[rSym] && autoMtfBars[rSym][useTfR] && autoMtfBars[rSym][useTfR].length >= 12)
              ? autoMtfBars[rSym][useTfR]
              : null);
        if (!rRawBars) {
          if (typeof fetchMtfBarsFor === 'function') fetchMtfBarsFor(rSym, useTfR);
          continue;
        }
        var candList = [];
        /* v61: सुपरट्रेंड केवल चार्ट इंडिकेटर है — इसके नाम से कोई बॉट ट्रेड नहीं चलेगा (केवल एकल DSMAUTOBOT) */
        if (autoTrade.strategies && autoTrade.strategies.dsmautobot !== false) {
          var scanBarsTl = (rSym === currentSym && candles && candles.length >= 20) ? candles : rRawBars;
          var tlIdx = scanBarsTl.length - 1;
          if (scanBarsTl[tlIdx] && scanBarsTl[tlIdx].isLiveForming && tlIdx >= 20) tlIdx--;
          var tlP = dsmAiBuildTrendlinePlan(scanBarsTl, tlIdx, rSym, rSym === currentSym);
          if (tlP && tlP.breakout) {
            candList.push(Object.assign({}, tlP.breakout, {
              barTime: scanBarsTl[tlIdx].time,
              origTime: scanBarsTl[tlIdx].origTime || scanBarsTl[tlIdx].time,
              entryPx: tlP.breakout.entry
            }));
          }
        }
        for (var ciS = 0; ciS < candList.length; ciS++) {
          allSigs.push(Object.assign({}, candList[ciS], {
            symOverride: rSym,
            forceInstrument: 'futures',
            signalTf: useTfR
          }));
        }
      }
      return allSigs;

      for (var ti = 0; ti < symTargets.length; ti++) {
        var sName = symTargets[ti];
        if (!sName || (sName !== 'BTCUSD' && sName !== 'ETHUSD')) sName = 'BTCUSD';

        if (!autoTrade.mtfSmartEnabled) {
          var fallbackBars = getScanBarsForSym(sName);
          if (fallbackBars.length >= 30) {
            var fbSigs = detectSignalsForSingleSym(sName, fallbackBars);
            for (var fbi = 0; fbi < fbSigs.length; fbi++) {
              fbSigs[fbi].signalTf = autoChart.tf || '5m';
              allSigs.push(fbSigs[fbi]);
            }
          }
          continue;
        }

        /* INTELLIGENT 14-TIMEFRAME SCAN (1m..1M) */
        var mtf = analyzeMultiTimeframeIntel(sName);
        var wantFut = (autoTrade.targetMode === 'both_50_50' || autoTrade.targetMode === 'futures');
        var wantOpt = (autoTrade.targetMode === 'both_50_50' || autoTrade.targetMode === 'cepe_under100' || autoTrade.targetMode === 'atm_option');

        /* 1. FUTURES RULE: Active Chart TF (instant) OR Strict 1h Mode + Independent Supertrend Flip */
        if (wantFut) {
          var futTf = autoTrade.futuresStrict1h ? '1h' : (currentTf || autoChart.tf || '5m');
          var futEntry = mtf.byTf[futTf];
          var futBarsUse = (futEntry && futEntry.loaded && futEntry.bars && futEntry.bars.length >= 30)
            ? futEntry.bars
            : ((sName === currentSym && candles.length >= 30) ? candles : getScanBarsForSym(sName));
          if (futBarsUse && futBarsUse.length >= 30) {
            var futSigs = detectSignalsForSingleSym(sName, futBarsUse);
            for (var fs = 0; fs < futSigs.length; fs++) {
              var fsig = futSigs[fs];
              if (!fsig.isStFlip) {
                var macroOppose = (fsig.side === 'long' && mtf.macroScore <= -5) || (fsig.side === 'short' && mtf.macroScore >= 5);
                if (macroOppose && (!futEntry || futEntry.score < 84)) continue;
              }
              fsig.symOverride = sName;
              fsig.forceInstrument = 'futures';
              fsig.signalTf = futTf;
              fsig.reason = '📈 [फ्यूचर्स ' + futTf + '] ' + fsig.reason;
              allSigs.push(fsig);
              break;
            }
          }
        }

        /* 2. OPTIONS RULE: Dynamic Multi-Timeframe Momentum (1m / 3m / 5m / 15m / 30m — whichever explodes first!) */
        if (wantOpt && !hasActiveAutoPosFor(sName, true)) {
          var optTfList = autoTrade.optionsDynamicTf ? MTF_OPT_TFS : [autoChart.tf || '5m'];
          var bestSig = null;
          var bestScore = -1;
          for (var oi = 0; oi < optTfList.length; oi++) {
            var oTf = optTfList[oi];
            var oEntry = mtf.byTf[oTf];
            if (!oEntry || !oEntry.loaded || !oEntry.bars || oEntry.bars.length < 30) continue;
            var oSigs = detectSignalsForSingleSym(sName, oEntry.bars);
            for (var os = 0; os < oSigs.length; os++) {
              var cand = oSigs[os];
              var alignBoost = ((cand.side === 'long' && mtf.macroBias === 'long') || (cand.side === 'short' && mtf.macroBias === 'short')) ? 8 : 0;
              var rank = (oEntry.score || 70) + alignBoost + (cand.isPreMomentum ? 4 : 0);
              if (rank > bestScore) {
                bestScore = rank;
                cand.symOverride = sName;
                cand.forceInstrument = 'option';
                cand.signalTf = oTf;
                cand.reason = '⚡ [ऑप्शन ' + oTf + ' मोमेंटम · MTF ' + mtf.bullCnt + '▲/' + mtf.bearCnt + '▼] ' + cand.reason;
                bestSig = cand;
              }
            }
          }
          if (bestSig) allSigs.push(bestSig);
        }
      }
      return allSigs;
    }

    function findAtmOptionContract(side) {
      var und = (autoChart.sym || currentSym).indexOf('ETH') !== -1 ? 'ETH' : 'BTC';
      if (!optState.expiries.length || optState.underlying !== und) {
        var syn = buildSyntheticDeltaChain(und);
        optState.underlying = und;
        optState.expiries = syn.expiries;
        optState.contractsByExp = syn.map;
        optState.selectedExp = syn.expiries[0].code;
      }
      var grp = optState.contractsByExp[optState.selectedExp];
      if (!grp || !grp.strikes.length) return null;
      var spot = getLiveUnderlyingSpot(und);
      var bestK = grp.strikes[0], bestD = Infinity;
      for (var i = 0; i < grp.strikes.length; i++) {
        var d = Math.abs(grp.strikes[i] - spot);
        if (d < bestD) { bestD = d; bestK = grp.strikes[i]; }
      }
      var pair = getStrikeContractPair(grp, bestK);
      if (!pair) return null;
      return side === 'long' ? pair.call : pair.put;
    }

    /* Compute 1:3 SL & TP cleanly on Isolated Auto-Trade Bars (Never touches manual drawings!) */
    function computeIsolatedAutoSlTp(side, entryPx, symId, bars, stratId) {
      var sObj = SYMBOLS[symId] || registerOptionSymbol(symId, null) || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.isOpt ? Math.max(0.5, Number((entryPx * 0.025).toFixed(dec))) : (sObj.slBuf || 10);
      var minRisk = sObj.isOpt ? Math.max(1.0, entryPx * 0.06) : Math.max(buf * 2.2, entryPx * 0.0012);
      var slPx = side === 'long' ? (entryPx - minRisk) : (entryPx + minRisk);
      if (bars && bars.length >= 3) {
        var prevC = bars[bars.length - 2];
        var curC = bars[bars.length - 1];
        if (side === 'long') {
          var cand = Math.min(prevC.low, curC.low) - buf;
          if (cand < entryPx - minRisk * 0.5) slPx = cand;
        } else {
          var candS = Math.max(prevC.high, curC.high) + buf;
          if (candS > entryPx + minRisk * 0.5) slPx = candS;
        }
      }
      if (sObj.isOpt && side === 'long') slPx = Math.max(0.2, slPx);
      var risk = Math.max(0.2, Math.abs(entryPx - slPx));
      var defRr = 3;
      var tpPx = side === 'long' ? (entryPx + risk * defRr) : Math.max(0.2, entryPx - risk * defRr);
      return { sl: Number(slPx.toFixed(dec)), tp: Number(tpPx.toFixed(dec)), risk: risk };
    }

