/* DSM PRIME v84 — 27: 4-प्रोफ़ाइल स्विचर, वेब वर्कर व 100% मास्टर कंट्रोल (फोन + वीपीएस + गिटहब) */
    /* ================= v71 DELTA-STYLE 0.05s SPA 4-PROFILE ENGINE + MULTI-THREADED WEB WORKER BACKTEST ================= */
    var V71_PROFILES_KEY = 'dsm_v71_profiles_v1';
    var __v71ReplaySavedSession = null;

    var __v71Profiles = {
      manual:  { sym: 'BTCUSD', tf: '5m', chartType: 'candles', multiLayout: '1', extraPanes: [] },
      autobot: { sym: 'BTCUSD', tf: '5m', chartType: 'candles', multiLayout: '1', extraPanes: [] },
      replay:  { sym: 'BTCUSD', tf: '5m', chartType: 'candles', multiLayout: '1', extraPanes: [] },
      real:    { sym: 'ETHUSD', tf: '10m', chartType: 'candles', multiLayout: '1', extraPanes: [] }
    };

    try {
      var _svPr = JSON.parse(window.__dsmLS.getItem(V71_PROFILES_KEY) || 'null');
      if (_svPr && typeof _svPr === 'object') {
        ['manual', 'autobot', 'replay', 'real'].forEach(function(pk) {
          if (_svPr[pk] && typeof _svPr[pk] === 'object') Object.assign(__v71Profiles[pk], _svPr[pk]);
        });
      }
      /* v86 One-Time Non-Permanent Default: set Real Delta chart default to 10m ONCE (user can freely change anytime!) */
      if (!window.__dsmLS.getItem('dsm_v86_real_10m_once')) {
        __v71Profiles.real.tf = '10m';
        __v71Profiles.real.sym = 'ETHUSD';
        window.__dsmLS.setItem(V71_PROFILES_KEY, JSON.stringify(__v71Profiles));
        window.__dsmLS.setItem('dsm_v86_real_10m_once', '1');
      }
    } catch (e) {}

    function v71SaveProfiles() {
      try {
        window.__dsmLS.setItem(V71_PROFILES_KEY, JSON.stringify(__v71Profiles));
        window.__dsmLS.setItem('dsm_v71_active_profile', window.__DSM_APP_MODE || 'manual');
      } catch (e) {}
    }

    function v71SyncTopBarUi() {
      var cur = window.__DSM_APP_MODE || 'manual';
      if (document.body) {
        document.body.classList.remove('mode-manual', 'mode-autobot', 'mode-replay', 'mode-real');
        document.body.classList.add('mode-' + cur);
      }
      ['manual', 'autobot', 'replay', 'real'].forEach(function(m) {
        var el = document.getElementById('v71Tab_' + m);
        if (el) el.classList.toggle('active', m === cur);
      });
      var dAuto = document.getElementById('v71DotAuto');
      var dRpl = document.getElementById('v71DotRpl');
      var dReal = document.getElementById('v71DotReal');
      if (dAuto) dAuto.classList.toggle('bg-live', !!(typeof dsmautosp !== 'undefined' && dsmautosp && dsmautosp.enabled));
      if (dRpl) dRpl.classList.toggle('bg-rpl', !!((typeof replayState !== 'undefined' && replayState.active) || __v71ReplaySavedSession));
      if (dReal) dReal.classList.toggle('bg-live', !!(typeof brokerState !== 'undefined' && brokerState && brokerState.connected));
    }

    function v71SnapshotCurrentProfile(profKey) {
      var st = __v71Profiles[profKey];
      if (!st) return;
      st.sym = currentSym || 'BTCUSD';
      st.tf = currentTf || '5m';
      st.chartType = (typeof chartTypeState !== 'undefined' && chartTypeState.type === 'renko') ? 'renko' : 'candles';
      st.multiLayout = (typeof multiLayout !== 'undefined' && multiLayout) ? multiLayout : '1';
      st.extraPanes = (typeof extraPanes !== 'undefined' && Array.isArray(extraPanes))
        ? extraPanes.map(function(p) { return { sym: p.sym || 'BTCUSD', tf: p.tf || '5m' }; })
        : [];
      if (profKey === 'replay' && typeof replayState !== 'undefined' && replayState.active) {
        if (typeof pauseReplayTimer === 'function') pauseReplayTimer();
        __v71ReplaySavedSession = {
          allCandles: replayState.allCandles ? replayState.allCandles.slice() : [],
          rawCandles: rawCandles ? rawCandles.slice() : [],
          candles: candles ? candles.slice() : [],
          futureCandles: replayState.futureCandles ? replayState.futureCandles.slice() : [],
          curTarget: replayState.curTarget || null,
          simTime: replayState.simTime || 0,
          remainSec: replayState.remainSec || 0,
          speed: replayState.speed || '1',
          wasPlaying: replayState.phase === 'playing'
        };
      }
      v71SaveProfiles();
    }

    function v71RestoreReplaySessionOrPreload() {
      if (__v71ReplaySavedSession && __v71ReplaySavedSession.candles && __v71ReplaySavedSession.candles.length >= 10) {
        var rs = __v71ReplaySavedSession;
        replayState.active = true;
        replayState.allCandles = rs.allCandles.slice();
        rawCandles = rs.rawCandles.slice();
        candles = rs.candles.slice();
        replayState.futureCandles = rs.futureCandles.slice();
        replayState.curTarget = rs.curTarget;
        replayState.simTime = rs.simTime;
        replayState.remainSec = rs.remainSec;
        replayState.speed = rs.speed;
        replayState.phase = 'paused';
        if (lwChart && candleSeries) {
          try {
            candleSeries.setData(candles.map(dsmMapBarForLw));
            if (typeof syncMainVolumeAll === 'function') syncMainVolumeAll();
            var n = candles.length;
            if (n > 55) lwChart.timeScale().setVisibleLogicalRange({ from: n - 55, to: n + 14 });
          } catch (e) {}
        }
        if (typeof computeSupertrend10_2 === 'function') computeSupertrend10_2();
        if (typeof updateReplayBarUi === 'function') updateReplayBarUi();
        if (typeof renderDrawings === 'function') renderDrawings();
        if (typeof updatePosDock === 'function') updatePosDock();
        return;
      }
      if (typeof window.v65FetchOriginalDelta2025 === 'function') {
        var sObj = getSymObj();
        var tfId = dsmautospRpl.selectedTf || currentTf || '5m';
        window.v65FetchOriginalDelta2025(sObj, tfId, dsmautospRpl.rangeMode || '2025_1y', null).then(function(res) {
          if (window.__DSM_APP_MODE !== 'replay') return;
          if (res && res.bars && res.bars.length >= 30) {
            replayState.active = true;
            replayState.allCandles = res.bars.slice();
            if (typeof commitReplayCutAt === 'function') {
              commitReplayCutAt(res.cutIdx);
              if (typeof pauseReplayTimer === 'function') pauseReplayTimer();
              replayState.phase = 'paused';
              if (typeof updateReplayBarUi === 'function') updateReplayBarUi();
            }
            showSmartToast('⚡ 1 जन 2025 ओरिजिनल डेल्टा चार्ट तैयार (' + res.bars.length + ' कैंडल)');
          }
        }).catch(function() {});
      }
    }

    window.dsmSwitchProfile = function(nextMode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (['manual', 'autobot', 'replay', 'real'].indexOf(nextMode) === -1) return;
      var prevMode = window.__DSM_APP_MODE || 'manual';
      if (prevMode === nextMode) return;

      if (typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept(null);
      v71SnapshotCurrentProfile(prevMode);

      window.__DSM_APP_MODE = nextMode;
      v71SaveProfiles();
      v71SyncTopBarUi();

      var target = __v71Profiles[nextMode];
      var needLiveReload = false;

      if (prevMode === 'replay' && nextMode !== 'replay') {
        if (typeof pauseReplayTimer === 'function') pauseReplayTimer();
        replayState.active = false;
        replayState.phase = 'off';
        if (elReplayBar) elReplayBar.classList.remove('open');
        if (document.body) document.body.classList.remove('v65-replay-open');
        needLiveReload = true;
      }

      if (target.sym && SYMBOLS[target.sym] && currentSym !== target.sym) {
        currentSym = target.sym;
        needLiveReload = true;
      }
      if (target.tf && TF_MAP[target.tf] && currentTf !== target.tf) {
        currentTf = target.tf;
        if (typeof elTfMiniLbl !== 'undefined' && elTfMiniLbl) elTfMiniLbl.textContent = currentTf;
        if (typeof elTfPopCur !== 'undefined' && elTfPopCur) elTfPopCur.textContent = currentTf;
        if (typeof renderTfMenu === 'function') renderTfMenu();
        needLiveReload = true;
      }
      if (typeof chartTypeState !== 'undefined') {
        var wantType = (target.chartType === 'renko') ? 'renko' : 'candles';
        if (chartTypeState.type !== wantType) {
          chartTypeState.type = wantType;
          if (typeof syncChartTypeUi === 'function') syncChartTypeUi();
        }
      }

      if (typeof applyMultiLayout === 'function' && typeof multiLayout !== 'undefined') {
        var wantLay = target.multiLayout || '1';
        if (multiLayout !== wantLay) {
          applyMultiLayout(wantLay);
        }
      }

      if (nextMode === 'replay') {
        v71RestoreReplaySessionOrPreload();
      } else {
        if (needLiveReload) {
          if (typeof loadDeltaCandles === 'function') loadDeltaCandles();
          if (typeof subscribeWsForCurrent === 'function') subscribeWsForCurrent();
        } else if (typeof window.dsmRenderChartTypeFromRaw === 'function') {
          window.dsmRenderChartTypeFromRaw(false);
        }
        if (nextMode === 'real' && typeof brokerState !== 'undefined' && brokerState.url && typeof syncBrokerNow === 'function') {
          syncBrokerNow(false);
        }
      }

      if (typeof renderDrawings === 'function') renderDrawings();
      if (typeof updatePosDock === 'function') updatePosDock();
      if (typeof renderTfMenu === 'function') renderTfMenu();
      if (typeof updateTopQuickTradeBar === 'function') updateTopQuickTradeBar();

      var lblMap = { manual: '👤 मैनुअल प्रोफ़ाइल', autobot: '⚡ ऑटो बॉट प्रोफ़ाइल', replay: '⏪ रीप्ले 1Y प्रोफ़ाइल', real: '🔗 रियल डेल्टा प्रोफ़ाइल' };
      showSmartToast(lblMap[nextMode] + ' सक्रिय (0.05s स्विच)');
    };

    /* ================= v71 MULTI-THREADED INLINE BLOB WEB WORKER FOR 1-YEAR BACKTEST ================= */
    var V71_WORKER_SRC = [
      'self.onmessage = function(ev) {',
      '  try {',
      '    var d = ev.data || {};',
      '    var bars = d.bars || [];',
      '    if (bars.length < 25) { self.postMessage({ ok: false }); return; }',
      '    var period = Math.max(2, Math.min(200, Number(d.period) || 10));',
      '    var mult = Math.max(0.5, Math.min(10, Number(d.mult) || 2.0));',
      '    var cSize = Number(d.cSize) || 0.001;',
      '    var usdRate = Number(d.usdRate) || 85;',
      '    var dec = Number(d.dec) || 1;',
      '    var lev = 25;',
      '    var feeRate = 0.00059;',
      '    var maxReloads = 5;',
      '    var reloadOnZero = !!d.reloadOnZero;',
      '    var reloadBankFirst = !!d.reloadBankFirst;',
      '    var startTimeCutoff = Number(d.startTimeCutoff) || 1735689600;',
      '    var n = bars.length;',
      '    var atr = new Float64Array(n);',
      '    var dir = new Int8Array(n);',
      '    var fUp = new Float64Array(n);',
      '    var fLo = new Float64Array(n);',
      '    for (var i = 0; i < n; i++) {',
      '      var b = bars[i];',
      '      var pc = i > 0 ? bars[i - 1].close : b.close;',
      '      var tr = Math.max(0.0001, b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc));',
      '      if (i === 0) atr[i] = tr;',
      '      else if (i < period) atr[i] = ((atr[i - 1] * i) + tr) / (i + 1);',
      '      else atr[i] = ((atr[i - 1] * (period - 1)) + tr) / period;',
      '      var hl2 = (b.high + b.low) * 0.5;',
      '      var bu = hl2 + mult * atr[i];',
      '      var bl = hl2 - mult * atr[i];',
      '      if (i === 0) { fUp[0] = bu; fLo[0] = bl; dir[0] = 1; continue; }',
      '      var pu = fUp[i - 1], pl = fLo[i - 1], pd = dir[i - 1];',
      '      var fu = (bu < pu || pc > pu) ? bu : pu;',
      '      var fl = (bl > pl || pc < pl) ? bl : pl;',
      '      var isG = b.close > b.open, isR = b.close < b.open;',
      '      var pB = bars[i - 1];',
      '      var bullEng = isG && (pB.close < pB.open) && (b.close >= pB.open) && (b.open <= pB.close);',
      '      var bearEng = isR && (pB.close > pB.open) && (b.close <= pB.open) && (b.open >= pB.close);',
      '      var nd = pd;',
      '      if (pd === -1 && ((b.close > fu && isG) || bullEng)) nd = 1;',
      '      else if (pd === 1 && ((b.close < fl && isR) || bearEng)) nd = -1;',
      '      fUp[i] = fu; fLo[i] = fl; dir[i] = nd;',
      '    }',
      '    var startIdx = 2;',
      '    for (var s = 2; s < n; s++) { if (bars[s].time >= startTimeCutoff) { startIdx = s; break; } }',
      '    var fund = 500.0, base = 500.0, bank = 0.0, pocket = 500.0;',
      '    var reloads = 0, bankReloads = 0, pocketReloads = 0, stoppedOut = false;',
      '    var pos = null, lockedDir = null;',
      '    var totalTrades = 0, wins = 0, losses = 0, spikeHits = 0;',
      '    var grossWin = 0, grossLoss = 0, totalFeesInr = 0;',
      '    var maxWin = 0, maxLoss = 0, curWStrk = 0, curLStrk = 0, maxWStrk = 0, maxLStrk = 0;',
      '    var peakEquity = 500.0, maxDdPct = 0;',
      '    var simTrades = [], simTimeline = new Array(n);',
      '    var monthNames = ["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"];',
      '    var monthly = {};',
      '    function getMB(tSec) {',
      '      var dt = new Date(tSec * 1000 + 19800000);',
      '      var ym = dt.getUTCFullYear() + "-" + String(dt.getUTCMonth() + 1).padStart(2, "0");',
      '      if (!monthly[ym]) monthly[ym] = { key: ym, label: monthNames[dt.getUTCMonth()] + " " + dt.getUTCFullYear(), trades: 0, wins: 0, losses: 0, reloads: 0, spikeHits: 0, bankInr: 0, feesInr: 0, netPnlInr: 0 };',
      '      return monthly[ym];',
      '    }',
      '    function calcOrd(fInr, px) {',
      '      var notUsd = px * cSize;',
      '      var perLotUsd = (notUsd / lev) + (notUsd * feeRate * 2);',
      '      var availUsd = fInr / usdRate;',
      '      var lots = perLotUsd > 0 ? Math.floor(availUsd / perLotUsd) : 0;',
      '      return { lots: lots, usedTotalInr: lots * perLotUsd * usdRate };',
      '    }',
      '    function calcSpikeSl(side, entryPx) {',
      '      var feeRoiPct = 0.00118 * lev * 100;',
      '      var pct = Math.max(0.18, (24.2 - feeRoiPct) / lev) / 100;',
      '      var sl = side === "long" ? entryPx * (1 - pct) : entryPx * (1 + pct);',
      '      return Number(Math.max(0.1, sl).toFixed(dec));',
      '    }',
      '    function closePos(exitPx, exitTime, reason) {',
      '      if (!pos) return;',
      '      var diff = pos.side === "long" ? (exitPx - pos.entry) : (pos.entry - exitPx);',
      '      var grossUsd = diff * pos.lots * cSize;',
      '      var feeUsd = (pos.entry + exitPx) * pos.lots * cSize * feeRate;',
      '      var feeInr = feeUsd * usdRate;',
      '      var netInr = (grossUsd - feeUsd) * usdRate;',
      '      if (reason === "SPIKE") { var capL = -(pos.marginInr * 0.25); if (netInr < capL) netInr = capL; spikeHits++; }',
      '      fund = Math.max(0, fund + netInr);',
      '      totalTrades++; totalFeesInr += feeInr;',
      '      var mb = getMB(exitTime); mb.trades++; mb.feesInr += feeInr; mb.netPnlInr += netInr;',
      '      if (reason === "SPIKE") mb.spikeHits++;',
      '      if (netInr >= 0) { wins++; mb.wins++; grossWin += netInr; if (netInr > maxWin) maxWin = netInr; curWStrk++; curLStrk = 0; if (curWStrk > maxWStrk) maxWStrk = curWStrk; }',
      '      else { losses++; mb.losses++; grossLoss += Math.abs(netInr); if (netInr < maxLoss) maxLoss = netInr; curLStrk++; curWStrk = 0; if (curLStrk > maxLStrk) maxLStrk = curLStrk; }',
      '      if (fund - base >= base) { var gain = fund - base; var b50 = gain * 0.5; bank += b50; mb.bankInr += b50; fund = base + (gain - b50); base = fund; }',
      '      var eq = fund + bank; if (eq > peakEquity) peakEquity = eq;',
      '      var dd = peakEquity > 0 ? ((peakEquity - eq) / peakEquity) * 100 : 0; if (dd > maxDdPct) maxDdPct = dd;',
      '      simTrades.unshift({ side: pos.side, entry: pos.entry, exit: exitPx, entryTime: pos.entryTime, exitTime: exitTime, lots: pos.lots, pnlInr: Number(netInr.toFixed(1)), reason: reason === "SPIKE" ? "25% स्पाइक SL" : (reason === "END" ? "अंतिम बंद" : "सुपरट्रेंड फ्लिप") });',
      '      if (simTrades.length > 120) simTrades.length = 120;',
      '      pos = null;',
      '    }',
      '    for (var i2 = startIdx; i2 < n; i2++) {',
      '      var bar = bars[i2];',
      '      if (pos && bar.time > pos.entryTime) {',
      '        if ((pos.side === "long" && bar.low <= pos.spikeSl) || (pos.side === "short" && bar.high >= pos.spikeSl)) {',
      '          lockedDir = pos.side; closePos(pos.spikeSl, bar.time, "SPIKE");',
      '        }',
      '      }',
      '      var flip = null;',
      '      if (dir[i2 - 1] === -1 && dir[i2] === 1) flip = "long";',
      '      else if (dir[i2 - 1] === 1 && dir[i2] === -1) flip = "short";',
      '      if (flip) {',
      '        if (lockedDir && lockedDir !== flip) lockedDir = null;',
      '        if (pos && pos.side !== flip) closePos(bar.close, bar.time, "FLIP");',
      '        if (!pos && lockedDir !== flip && !stoppedOut) {',
      '          var ord = calcOrd(fund, bar.close);',
      '          if (!ord || ord.lots < 1) {',
      '            if (reloadOnZero && reloads < maxReloads) {',
      '              reloads++; getMB(bar.time).reloads++;',
      '              if (reloadBankFirst && bank >= 500) { bank -= 500; bankReloads++; } else { pocket += 500; pocketReloads++; }',
      '              fund += 500; base = fund; ord = calcOrd(fund, bar.close);',
      '            } else { stoppedOut = true; }',
      '          }',
      '          if (ord && ord.lots >= 1) {',
      '            pos = { side: flip, entry: bar.close, entryTime: bar.time, spikeSl: calcSpikeSl(flip, bar.close), lots: ord.lots, marginInr: ord.usedTotalInr };',
      '          }',
      '        }',
      '      }',
      '      simTimeline[i2] = pos ? { side: pos.side, entry: pos.entry, spikeSl: pos.spikeSl, lots: pos.lots, marginInr: pos.marginInr, fund: fund, bank: bank, reloads: reloads, totalTrades: totalTrades, wins: wins } : { side: null, fund: fund, bank: bank, reloads: reloads, totalTrades: totalTrades, wins: wins };',
      '    }',
      '    if (pos) closePos(bars[n - 1].close, bars[n - 1].time, "END");',
      '    var finalWorth = fund + bank, netTotalPnl = finalWorth - pocket;',
      '    var netRoiPct = pocket > 0 ? (netTotalPnl / pocket) * 100 : 0;',
      '    var winPct = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;',
      '    var pf = grossLoss > 0 ? (grossWin / grossLoss) : (grossWin > 0 ? 99.9 : 0);',
      '    var avgWin = wins > 0 ? (grossWin / wins) : 0, avgLoss = losses > 0 ? (grossLoss / losses) : 0;',
      '    var verdict = (netTotalPnl > 250 && pf >= 1.15) ? "PROFIT" : (netTotalPnl >= 0 ? "NEUTRAL" : "LOSS");',
      '    var monthList = Object.keys(monthly).sort().map(function(k) { return monthly[k]; });',
      '    self.postMessage({ ok: true, report: {',
      '      sym: d.symId, tf: d.tfId, style: d.style, rangeLbl: d.rangeLbl, barCount: n - startIdx,',
      '      totalTrades: totalTrades, wins: wins, losses: losses, winPct: winPct, pf: pf,',
      '      avgWin: avgWin, avgLoss: avgLoss, rr: avgLoss > 0 ? (avgWin / avgLoss) : 0,',
      '      maxWin: maxWin, maxLoss: maxLoss, totalFeesInr: totalFeesInr, maxDdPct: maxDdPct,',
      '      maxWStrk: maxWStrk, maxLStrk: maxLStrk, spikeHits: spikeHits,',
      '      reloads: reloads, bankReloads: bankReloads, pocketReloads: pocketReloads,',
      '      pocketInr: pocket, bankInr: bank, finalFundInr: fund, finalWorthInr: finalWorth,',
      '      netTotalPnl: netTotalPnl, netRoiPct: netRoiPct, verdict: verdict,',
      '      monthly: monthList, trades: simTrades, timeline: simTimeline',
      '    }});',
      '  } catch (err) { self.postMessage({ ok: false, error: String(err) }); }',
      '};'
    ].join('\n');

    window.v71RunBacktestInWorker = function(rawBars, cutIdx, symObj, isRenko) {
      return new Promise(function(resolve) {
        var bars = (isRenko && typeof dsmBuildOriginalRenko === 'function')
          ? dsmBuildOriginalRenko(rawBars, symObj)
          : rawBars;
        if (!bars || bars.length < 25) { resolve(null); return; }
        if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
          resolve(v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko));
          return;
        }
        try {
          var blobUrl = URL.createObjectURL(new Blob([V71_WORKER_SRC], { type: 'application/javascript' }));
          var wk = new Worker(blobUrl);
          var done = false;
          var guardT = setTimeout(function() {
            if (done) return;
            done = true;
            try { wk.terminate(); URL.revokeObjectURL(blobUrl); } catch (e) {}
            resolve(v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko));
          }, 9000);
          wk.onmessage = function(ev) {
            if (done) return;
            done = true;
            clearTimeout(guardT);
            try { wk.terminate(); URL.revokeObjectURL(blobUrl); } catch (e) {}
            if (ev && ev.data && ev.data.ok && ev.data.report) resolve(ev.data.report);
            else resolve(v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko));
          };
          wk.onerror = function() {
            if (done) return;
            done = true;
            clearTimeout(guardT);
            try { wk.terminate(); URL.revokeObjectURL(blobUrl); } catch (e) {}
            resolve(v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko));
          };
          wk.postMessage({
            bars: bars,
            symId: symObj.id,
            tfId: dsmautospRpl.selectedTf || '5m',
            style: isRenko ? 'रेंको' : 'सामान्य कैंडल',
            rangeLbl: dsmautospRpl.rangeMode === '2025_now' ? '1 जन 2025 → आज' : '1 जन 2025 → 31 दिसं 2025',
            period: (typeof st100State !== 'undefined' && st100State.period) ? Number(st100State.period) : 10,
            mult: (typeof st100State !== 'undefined' && st100State.multiplier) ? Number(st100State.multiplier) : 2.0,
            cSize: symObj.contractSize || 0.001,
            usdRate: Number(USD_INR) || 85,
            dec: symObj.dec || 1,
            reloadOnZero: !!dsmautospRpl.reloadOnZero,
            reloadBankFirst: !!dsmautospRpl.reloadBankFirst,
            startTimeCutoff: (rawBars[cutIdx] && rawBars[cutIdx].time) ? rawBars[cutIdx].time : DSM_2025_START_SEC
          });
        } catch (e) {
          resolve(v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko));
        }
      });
    };

    setTimeout(function() {
      v71SyncTopBarUi();
      if (window.__DSM_APP_MODE === 'replay') {
        v71RestoreReplaySessionOrPreload();
      } else if (window.__DSM_APP_MODE === 'real' && typeof brokerState !== 'undefined' && brokerState.url && typeof syncBrokerNow === 'function') {
        syncBrokerNow(false);
      }
      setInterval(v71SyncTopBarUi, 3500);
    }, 350);


    /* ================= v74 100% MASTER CONTROL (PHONE + VPS + GITHUB AUTO-SYNC) + 0ms LIVE BROKER TICK ================= */
    var V74_MC_STORE_KEY = 'dsm_v74_master_config_v1';
    var V74_MC_DEFAULT = {
      enabled: true,
      mode: 'LIVE',
      coin: 'ETH',
      trade_mode: 'futures_only',
      tf: '1h',
      lot_mode: 'auto_pct',
      smart_tsl_limit_mode: true,
      bot_internal_tsl_only: true,
      fixed_lots: 1,
      auto_pct: 100,
      leverage: 25,
      futures_min_inr: 0,
      spike_sl_pct: 0,
      same_dir_lock: false,
      opt_max_prem_usd: 100,
      opt_risk_pct: 2,
      opt_expiry_guard: true,
      bank_alert_enabled: true,
      usd_inr: 85,
      poll_sec: 2,
      st_period: 1,
      st_mult: 1.0,
      st_signal_engine: 'classic',
      st_source: 'hl2',
      st_atr_method: 'rma',
      st_ws_enabled: true,
      chart_type: 'renko',
      renko_style: 'engulfing',
      renko_close_mode: 'box_close',
      renko_method: 'traditional',
      renko_box_size: 10,
      renko_atr_len: 14,
      auto_hide_top_bar: false,
      github_sync_enabled: false,
      github_repo: 'markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-',
      github_branch: 'main',
      updated_at: ''
    };

    window.dsmMasterCfg = Object.assign({}, V74_MC_DEFAULT);
    window.__v74McDirty = false;
    window.__v74LastSyncStatus = 'तैयार';

    function v74SanitizeMc(raw) {
      var c = Object.assign({}, V74_MC_DEFAULT, raw || {});
      c.enabled = !!c.enabled;
      c.mode = (String(c.mode || 'LIVE').toUpperCase() === 'LIVE') ? 'LIVE' : 'TEST';
      c.coin = (String(c.coin || 'ETH').toUpperCase() === 'ETH') ? 'ETH' : 'BTC';
      if (['futures_only', 'options_only', 'both'].indexOf(c.trade_mode) === -1) c.trade_mode = 'futures_only';
      if (['5s','1m','3m','5m','10m','15m','30m','45m','75m','1h','2h','4h','6h','12h','1d'].indexOf(c.tf) === -1) c.tf = '1h';
      c.lot_mode = (c.lot_mode === 'auto_pct') ? 'auto_pct' : 'fixed';
      c.smart_tsl_limit_mode = (c.smart_tsl_limit_mode !== false);
      c.bot_internal_tsl_only = (c.bot_internal_tsl_only !== false);
      c.fixed_lots = isFinite(Number(c.fixed_lots)) ? Math.max(1, Math.min(100000, Math.round(Number(c.fixed_lots)))) : 1;
      c.auto_pct = isFinite(Number(c.auto_pct)) ? Math.max(1, Math.min(100, Number(c.auto_pct))) : 100;
      c.leverage = isFinite(Number(c.leverage)) ? Math.max(1, Math.min(100, Math.round(Number(c.leverage)))) : 25;
      c.futures_min_inr = isFinite(Number(c.futures_min_inr)) ? Math.max(0, Math.min(10000000, Number(c.futures_min_inr))) : 0;
      c.spike_sl_pct = isFinite(Number(c.spike_sl_pct)) ? Math.max(0, Math.min(95, Number(c.spike_sl_pct))) : 0;
      c.same_dir_lock = !!c.same_dir_lock;
      c.opt_max_prem_usd = isFinite(Number(c.opt_max_prem_usd)) ? Math.max(1, Math.min(100000, Number(c.opt_max_prem_usd))) : 100;
      c.opt_risk_pct = isFinite(Number(c.opt_risk_pct)) ? Math.max(0.5, Math.min(100, Number(c.opt_risk_pct))) : 2;
      c.opt_expiry_guard = (c.opt_expiry_guard !== false);
      c.bank_alert_enabled = (c.bank_alert_enabled !== false);
      c.usd_inr = isFinite(Number(c.usd_inr)) ? Math.max(50, Math.min(200, Number(c.usd_inr))) : 85;
      c.poll_sec = isFinite(Number(c.poll_sec)) ? Math.max(1, Math.min(30, Number(c.poll_sec))) : 2;
      c.st_period = isFinite(Number(c.st_period)) ? Math.max(1, Math.min(500, Math.round(Number(c.st_period)))) : 10;
      c.st_mult = isFinite(Number(c.st_mult)) ? Math.max(0, Math.min(50, Number(c.st_mult))) : 2.1;
      c.st_signal_engine = (c.st_signal_engine === 'engulfing_adv') ? 'engulfing_adv' : 'classic';
      if (['hl2','close','hlc3','ohlc4'].indexOf(c.st_source) === -1) c.st_source = 'hl2';
      c.st_atr_method = (c.st_atr_method === 'sma') ? 'sma' : 'rma';
      c.st_ws_enabled = (c.st_ws_enabled !== false);
      c.chart_type = (String(c.chart_type || 'candles').toLowerCase() === 'renko') ? 'renko' : 'candles';
      c.renko_style = (String(c.renko_style || 'engulfing').toLowerCase() === 'original') ? 'original' : 'engulfing';
      c.renko_close_mode = (String(c.renko_close_mode || 'box_close').toLowerCase() === 'tf_close') ? 'tf_close' : 'box_close';
      c.renko_method = (String(c.renko_method || 'traditional').toLowerCase() === 'atr') ? 'atr' : 'traditional';
      c.renko_box_size = isFinite(Number(c.renko_box_size)) ? Math.max(0.1, Math.min(50000, Number(c.renko_box_size))) : 10;
      c.renko_atr_len = isFinite(Number(c.renko_atr_len)) ? Math.max(1, Math.min(200, Math.round(Number(c.renko_atr_len)))) : 14;
      c.auto_hide_top_bar = !!c.auto_hide_top_bar;
      c.github_sync_enabled = !!c.github_sync_enabled;
      c.github_repo = String(c.github_repo || V74_MC_DEFAULT.github_repo).trim();
      c.github_branch = String(c.github_branch || 'main').trim();
      return c;
    }

    function v74ApplyMasterConfigLocally(cfg, persistLocal) {
      var c = v74SanitizeMc(cfg);
      /* v85 Anti-Heartbeat: Skip redundant localStorage write & Auto-Bot re-render if VPS master config is unchanged! */
      var _mcSig = '';
      try { _mcSig = JSON.stringify(c); } catch (e) {}
      if (_mcSig && window.__v85LastMcSig === _mcSig) return;
      window.__v85LastMcSig = _mcSig;
      window.dsmMasterCfg = c;
      if (persistLocal) {
        try { window.__dsmLS.setItem(V74_MC_STORE_KEY, JSON.stringify(c)); } catch (e) {}
      }
      if (typeof st100State !== 'undefined' && st100State) {
        var stChanged = (
          Number(st100State.period) !== Number(c.st_period) ||
          Math.abs(Number(st100State.multiplier) - Number(c.st_mult)) > 1e-6 ||
          st100State.signalEngine !== c.st_signal_engine ||
          st100State.source !== c.st_source ||
          st100State.atrMethod !== c.st_atr_method
        );
        st100State.period = c.st_period;
        st100State.multiplier = c.st_mult;
        st100State.signalEngine = c.st_signal_engine;
        st100State.source = c.st_source;
        st100State.atrMethod = c.st_atr_method;
        if (typeof chartTypeState !== 'undefined' && chartTypeState) {
          chartTypeState.stPeriod = c.st_period;
          chartTypeState.stMult = c.st_mult;
          if (window.__DSM_APP_MODE === 'real') {
            chartTypeState.type = (c.chart_type === 'renko') ? 'renko' : 'candles';
            chartTypeState.renkoStyle = c.renko_style;
            chartTypeState.closeMode = c.renko_close_mode;
            chartTypeState.renkoMethod = c.renko_method;
            chartTypeState.boxSize = c.renko_box_size;
            chartTypeState.atrLength = c.renko_atr_len;
            if (typeof syncChartTypeUi === 'function') syncChartTypeUi();
          }
          if (persistLocal && typeof saveChartTypeState === 'function') saveChartTypeState();
        }
        if (persistLocal && typeof saveSt100State === 'function') saveSt100State();
        if (stChanged && typeof refreshAllPanesForSt100 === 'function') refreshAllPanesForSt100();
      }
      if (document && document.body) {
        var wasHidden = document.body.classList.contains('v74-autohide-top');
        document.body.classList.toggle('v74-autohide-top', !!c.auto_hide_top_bar);
        var elNav = document.getElementById('dsmWinNavBar');
        if (elNav) {
          var _navShow = !c.auto_hide_top_bar || !!(typeof topQuickState !== 'undefined' && topQuickState.open);
          elNav.classList.toggle('v74-nav-open', _navShow);
          document.body.classList.toggle('v87-nav-showing', _navShow);
        }
        if (wasHidden !== !!c.auto_hide_top_bar && typeof resize === 'function') {
          setTimeout(function() { try { resize(); } catch (e) {} }, 60);
        }
      }
      if (typeof dsmautosp !== 'undefined' && dsmautosp) {
        dsmautosp.enabled = c.enabled;
        dsmautosp.coin = c.coin;
        dsmautosp.leverage = c.leverage;
        dsmautosp.spikeSlPct = Number(c.spike_sl_pct || 0);
        dsmautosp.marketMode = (c.trade_mode === 'options_only') ? 'options' : (c.trade_mode === 'both' ? 'both' : 'futures');
        if (typeof DSMAUTOSP_FUTURES_GATE_INR !== 'undefined') DSMAUTOSP_FUTURES_GATE_INR = Number(c.futures_min_inr || 0);
        if (typeof autoTradeOpen !== 'undefined' && autoTradeOpen && typeof renderAutoTradePanel === 'function') {
          try { renderAutoTradePanel(); } catch (e) {}
        }
      }
      if (typeof USD_INR !== 'undefined' && c.usd_inr > 0) {
        try { USD_INR = c.usd_inr; } catch (e) {}
      }
      if (typeof brokerState !== 'undefined' && brokerState) {
        brokerState.mode = c.mode;
      }
    }

    window.v74AdoptMasterConfigFromVps = function(vpsCfg, forceRender) {
      if (!vpsCfg || typeof vpsCfg !== 'object') return;
      if (window.__v74McDirty && !forceRender) return;
      v74ApplyMasterConfigLocally(vpsCfg, true);
      if (forceRender && brokerOpen && brokerState.activeTab === 'master') renderBrokerPanel();
    };

    window.v74McSet = function(key, val, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.__v74McDirty = true;
      window.dsmMasterCfg[key] = val;
      if (brokerOpen && brokerState.activeTab === 'master') renderBrokerPanel();
    };

    window.v74McInp = function(key, val, isNum) {
      window.__v74McDirty = true;
      window.dsmMasterCfg[key] = isNum ? Number(val) : String(val);
    };

    window.v74McStPreset = function(per, mult, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.__v74McDirty = true;
      window.dsmMasterCfg.st_period = per;
      window.dsmMasterCfg.st_mult = mult;
      v74ApplyMasterConfigLocally(window.dsmMasterCfg, false);
      if (brokerOpen && brokerState.activeTab === 'master') renderBrokerPanel();
    };

    window.v74PullMasterConfigFromVps = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!brokerState.url) { showSmartToast('पहले सेटिंग/VPS में वीपीएस लिंक जोड़ें'); return; }
      window.__v74McDirty = false;
      brokerFetch('/api/master-config', 'GET').then(function(j) {
        if (j && j.ok && j.config) {
          brokerState.ghTokenSaved = !!j.gh_token_saved;
          if (j.last_note) brokerState.lastBotNote = j.last_note;
          window.__v74LastSyncStatus = 'वीपीएस से ताज़ा सेटिंग लोड हुई';
          window.v74AdoptMasterConfigFromVps(j.config, true);
          showSmartToast('✅ वीपीएस से ताज़ा मास्टर सेटिंग लोड हुई');
        }
      }).catch(function() { showSmartToast('⚠ वीपीएस से सेटिंग नहीं मिल सकी'); });
    };

    window.v100PushRenkoConfigToVps = function(patch) {
      if (window.__DSM_APP_MODE !== 'real') return;
      var merged = Object.assign({}, window.dsmMasterCfg || V74_MC_DEFAULT, patch || {});
      var cleanCfg = v74SanitizeMc(merged);
      window.__v85LastMcSig = '';
      v74ApplyMasterConfigLocally(cleanCfg, true);
      window.__v74McDirty = false;
      var lbl = (cleanCfg.chart_type === 'renko')
        ? ('रेंको ' + cleanCfg.renko_box_size + 'pt ' + (cleanCfg.renko_style === 'engulfing' ? 'एंगल्फिंग' : 'सामान्य') + ' (' + (cleanCfg.renko_close_mode === 'box_close' ? 'शुद्ध पॉइंट क्लोज़' : 'TF क्लोज़') + ' · ST ' + cleanCfg.st_period + ',' + cleanCfg.st_mult + ')')
        : ('कैंडल (' + cleanCfg.tf + ' · ST ' + cleanCfg.st_period + ',' + cleanCfg.st_mult + ')');
      if (!brokerState || !brokerState.url) {
        showSmartToast('✅ ' + lbl + ' फोन में सेव — लाइव ऑटो के लिए वीपीएस लिंक जोड़ें');
        return;
      }
      window.__v74LastSyncStatus = 'वीपीएस पर ' + lbl + ' लागू हो रहा है...';
      brokerFetch('/api/master-config', 'POST', { config: cleanCfg }).then(function(j) {
        if (j && j.ok && j.config) {
          window.__v85LastMcSig = '';
          v74ApplyMasterConfigLocally(j.config, true);
          window.__v74LastSyncStatus = 'रियल डेल्टा ऑटो ✅ · ' + lbl;
          showSmartToast('⚡ रियल डेल्टा ऑटोमैटिक में ' + lbl + ' तुरंत लागू व चालू!');
          if (typeof syncBrokerNow === 'function') syncBrokerNow(false);
          if (typeof brokerOpen !== 'undefined' && brokerOpen && typeof renderBrokerPanel === 'function') renderBrokerPanel();
        } else {
          showSmartToast('⚠ वीपीएस सेव त्रुटि: ' + ((j && j.error) || 'असफल'));
        }
      }).catch(function() {
        showSmartToast('⚠ फोन में सेव हुआ, वीपीएस संपर्क जाँचें');
      });
    };

    window.v74SaveMasterConfigAll = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var ghInp = document.getElementById('mcGhTokInp');
      var ghTok = ghInp ? ghInp.value.trim() : '';
      var cleanCfg = v74SanitizeMc(window.dsmMasterCfg);
      v74ApplyMasterConfigLocally(cleanCfg, true);
      window.__v74McDirty = false;
      if (!brokerState.url) {
        window.__v74LastSyncStatus = 'फोन में सेव हुआ (वीपीएस लिंक खाली है)';
        showSmartToast('✅ फोन में सेव हुआ — वीपीएस के लिए सेटिंग/VPS में लिंक जोड़ें');
        if (brokerOpen) renderBrokerPanel();
        return;
      }
      window.__v74LastSyncStatus = 'वीपीएस पर सेव हो रहा है...';
      if (brokerOpen) renderBrokerPanel();
      var body = { config: cleanCfg };
      if (ghTok) body.gh_token = ghTok;
      brokerFetch('/api/master-config', 'POST', body).then(function(j) {
        if (j && j.ok && j.config) {
          if (ghInp) ghInp.value = '';
          brokerState.ghTokenSaved = !!j.gh_token_saved;
          v74ApplyMasterConfigLocally(j.config, true);
          var ghMsg = '';
          if (j.github_sync && j.github_sync.ok) ghMsg = ' + गिटहब ✅';
          else if (j.github_sync && j.github_sync.error) ghMsg = ' (गिटहब: ' + j.github_sync.error + ')';
          window.__v74LastSyncStatus = 'फोन + वीपीएस ✅' + ghMsg + ' (' + (j.config.updated_at || 'अभी') + ')';
          showSmartToast('✅ मास्टर सेटिंग फोन + वीपीएस में तुरंत लागू!' + ghMsg);
          syncBrokerNow(false);
          if (brokerOpen) renderBrokerPanel();
        } else {
          window.__v74LastSyncStatus = 'त्रुटि: ' + ((j && j.error) || 'असफल');
          showSmartToast('⚠ वीपीएस सेव त्रुटि');
          if (brokerOpen) renderBrokerPanel();
        }
      }).catch(function() {
        window.__v74LastSyncStatus = 'फोन में सेव हुआ · वीपीएस संपर्क विफल';
        showSmartToast('⚠ फोन में सेव हुआ, लेकिन वीपीएस तक नहीं पहुँच सका');
        if (brokerOpen) renderBrokerPanel();
      });
    };

    window.v74RenderMasterControlTab = function() {
      var c = v74SanitizeMc(window.dsmMasterCfg);
      var tfs = ['5s','1m','3m','5m','10m','15m','30m','45m','75m','1h','2h','4h','6h','12h','1d'];
      var h = '';
      h += '<div class="bk-card" style="border-color:#00FFAA;">'
        + '<div class="bk-card-hd"><span>⚙ 100% मास्टर कंट्रोल (फोन + वीपीएस + गिटहब)</span><span style="font-size:8.6px;color:#00FFAA;">संस्करण 110</span></div>'
        + '<div style="font-size:9px;color:#FFE047;background:#040812;border:1px solid #1E293B;border-radius:6px;padding:5px 7px;line-height:1.4;">'
        + 'स्थिति: ' + bkEsc(window.__v74LastSyncStatus)
        + (brokerState.renkoLiveInfo ? ('<br><span style="color:#00FFAA;font-weight:900;">' + bkEsc(brokerState.renkoLiveInfo) + '</span>') : '')
        + ((brokerState.tslPlan && brokerState.tslPlan.tsl_px) ? ('<br><span style="color:#38BDF8;font-weight:800;">🎯 ' + (brokerState.tslPlan.bot_managed ? 'बॉट टीएसएल (इधर · एक्सचेंज पर 0 SL): $' : 'एक्सचेंज टीएसएल: $') + Number(brokerState.tslPlan.tsl_px).toFixed(2) + ' · अगला ' + (brokerState.tslPlan.next_side === 'long' ? 'लॉन्ग' : 'शॉर्ट') + ': ' + brokerState.tslPlan.next_lots + 'L (100% फंड ₹' + Number(brokerState.tslPlan.est_post_fund_inr || 0).toFixed(0) + ')</span>') : '')
        + (brokerState.lastBotNote ? ('<br>बॉट: ' + bkEsc(brokerState.lastBotNote)) : '')
        + '</div>'
        + '<div class="mc-grid-2">'
        + '  <button class="bk-btn ' + (c.enabled ? 'green' : 'red') + '" onclick="v74McSet(\'enabled\',' + (!c.enabled) + ',event)">' + (c.enabled ? '⚡ ऑटो बॉट: चालू' : '⏹ ऑटो बॉट: बंद') + '</button>'
        + '  <button class="bk-btn ' + (c.mode === 'LIVE' ? 'act-live' : 'act-test') + '" onclick="v74McSet(\'mode\',\'' + (c.mode === 'LIVE' ? 'TEST' : 'LIVE') + '\',event)">' + (c.mode === 'LIVE' ? '🟢 मोड: असली LIVE' : '🧪 मोड: टेस्ट') + '</button>'
        + '</div>'
        + '<div class="mc-lbl" style="margin-top:4px;"><span>कॉइन चुनें</span><span style="color:#00FFAA;">' + c.coin + 'USD</span></div>'
        + '<div class="mc-grid-2">'
        + '  <button class="mc-chip ' + (c.coin === 'ETH' ? 'active' : '') + '" onclick="v74McSet(\'coin\',\'ETH\',event)">एथेरियम (ETH)</button>'
        + '  <button class="mc-chip ' + (c.coin === 'BTC' ? 'active' : '') + '" onclick="v74McSet(\'coin\',\'BTC\',event)">बिटकॉइन (BTC)</button>'
        + '</div>'
        + '<div class="mc-lbl" style="margin-top:4px;"><span>बाजार प्रकार</span></div>'
        + '<div class="mc-grid-3">'
        + '  <button class="mc-chip ' + (c.trade_mode === 'futures_only' ? 'active' : '') + '" onclick="v74McSet(\'trade_mode\',\'futures_only\',event)">केवल फ्यूचर्स</button>'
        + '  <button class="mc-chip ' + (c.trade_mode === 'options_only' ? 'active' : '') + '" onclick="v74McSet(\'trade_mode\',\'options_only\',event)">केवल ऑप्शंस</button>'
        + '  <button class="mc-chip ' + (c.trade_mode === 'both' ? 'active' : '') + '" onclick="v74McSet(\'trade_mode\',\'both\',event)">दोनों</button>'
        + '</div>'
        + '<div class="mc-lbl" style="margin-top:4px;"><span>ऑटो ट्रेड इंजन (कैंडल से रोक)</span><span style="color:#00FFAA;">' + (c.chart_type === 'renko' ? ('🧱 रेंको ' + c.renko_box_size + 'pt · ' + (c.renko_style === 'engulfing' ? '20pt एंगल्फिंग' : 'सामान्य') + ' (नो TF)') : ('🕯 कैंडल (' + c.tf + ')')) + '</span></div>'
        + '<div class="mc-grid-2">'
        + '  <button class="mc-chip ' + (c.chart_type === 'renko' ? 'active' : '') + '" onclick="v74McSet(\'chart_type\',\'renko\',event)">🧱 शुद्ध रेंको (नो TF क्लोज़)</button>'
        + '  <button class="mc-chip ' + (c.chart_type !== 'renko' ? 'active' : '') + '" onclick="v74McSet(\'chart_type\',\'candles\',event)">🕯 सामान्य कैंडल</button>'
        + '</div>'
        + (c.chart_type === 'renko'
          ? ('<div class="mc-grid-2" style="margin-top:4px;">'
            + '<div class="mc-field"><label>रेंको पॉइंट बॉक्स (पलटाव 2x)</label><input class="mc-inp" type="number" min="0.1" step="0.5" value="' + c.renko_box_size + '" onchange="v74McInp(\'renko_box_size\',this.value,true)" /></div>'
            + '<div class="mc-field"><label>क्लोज़िंग नियम</label><button class="mc-chip active" style="height:28px;" onclick="v74McSet(\'renko_close_mode\',\'' + (c.renko_close_mode === 'tf_close' ? 'box_close' : 'tf_close') + '\',event)">' + (c.renko_close_mode === 'tf_close' ? 'TF क्लोज़' : 'तय पॉइंट (नो TF)') + '</button></div>'
            + '</div>')
          : '')
        + '<div class="mc-lbl" style="margin-top:4px;"><span>ऑटो ट्रेड टाइमफ्रेम (वीपीएस)</span><span style="color:#FFE047;">' + c.tf + '</span></div>'
        + '<div class="mc-chips">' + tfs.map(function(t) {
            return '<button class="mc-chip ' + (c.tf === t ? 'active' : '') + '" onclick="v74McSet(\'tf\',\'' + t + '\',event)">' + t + '</button>';
          }).join('') + '</div>'
        + '</div>';

      h += '<div class="bk-card" style="border-color:#FFE047;">'
        + '<div class="bk-card-hd"><span>📈 सुपरट्रेंड (100% मुक्त · हर टाइमफ्रेम + वीपीएस)</span><span style="color:#00FFAA;">' + c.st_period + ', ' + c.st_mult + '</span></div>'
        + '<div class="mc-grid-2">'
        + '  <div><div class="mc-lbl"><span>लंबाई (1 से 500)</span></div><input class="mc-inp" type="number" min="1" max="500" step="1" value="' + c.st_period + '" oninput="v74McInp(\'st_period\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>गुणक (0.0 से 50.0)</span></div><input class="mc-inp" type="number" min="0" max="50" step="0.1" value="' + c.st_mult + '" oninput="v74McInp(\'st_mult\',this.value,true)" /></div>'
        + '</div>'
        + '<div class="mc-chips" style="margin-top:4px;">'
        + [[10,2.1],[1,1],[10,0],[1,0],[10,2],[7,3]].map(function(pr) {
            var act = (Number(c.st_period) === pr[0] && Math.abs(Number(c.st_mult) - pr[1]) < 0.001);
            return '<button class="mc-chip ' + (act ? 'active' : '') + '" onclick="v74McStPreset(' + pr[0] + ',' + pr[1] + ',event)">' + pr[0] + ',' + pr[1] + '</button>';
          }).join('')
        + '</div>'
        + '<div class="mc-lbl" style="margin-top:4px;"><span>एंट्री नियम (क्लोजिंग फ्लिप)</span></div>'
        + '<div class="mc-grid-2">'
        + '  <button class="mc-chip ' + (c.st_signal_engine === 'classic' ? 'active' : '') + '" onclick="v74McSet(\'st_signal_engine\',\'classic\',event)">केवल ST क्लोज़ फ्लिप</button>'
        + '  <button class="mc-chip ' + (c.st_signal_engine === 'engulfing_adv' ? 'active' : '') + '" onclick="v74McSet(\'st_signal_engine\',\'engulfing_adv\',event)">एडवांस एंगल्फिंग</button>'
        + '</div>'
        + '<div class="mc-grid-2" style="margin-top:4px;">'
        + '  <div><div class="mc-lbl"><span>कीमत स्रोत</span></div><div class="mc-chips">'
        + ['hl2','close','hlc3','ohlc4'].map(function(s){ return '<button class="mc-chip ' + (c.st_source===s?'active':'') + '" onclick="v74McSet(\'st_source\',\''+s+'\',event)">'+s+'</button>'; }).join('')
        + '  </div></div>'
        + '  <div><div class="mc-lbl"><span>एटीआर विधि</span></div><div class="mc-chips">'
        + ['rma','sma'].map(function(a){ return '<button class="mc-chip ' + (c.st_atr_method===a?'active':'') + '" onclick="v74McSet(\'st_atr_method\',\''+a+'\',event)">'+a.toUpperCase()+'</button>'; }).join('')
        + '  </div></div>'
        + '</div>'
        + '</div>';

      h += '<div class="bk-card">'
        + '<div class="bk-card-hd"><span>🛡️ लॉट, लीवरेज, गति व सुरक्षा ताले</span></div>'
        + '<div class="mc-grid-2">'
        + '  <button class="mc-chip ' + (c.lot_mode === 'fixed' ? 'active' : '') + '" onclick="v74McSet(\'lot_mode\',\'fixed\',event)">तय लॉट संख्या</button>'
        + '  <button class="mc-chip ' + (c.lot_mode === 'auto_pct' ? 'active' : '') + '" onclick="v74McSet(\'lot_mode\',\'auto_pct\',event)">ऑटो % फंड</button>'
        + '</div>'
        + '<div class="mc-lbl" style="margin-top:4px;"><span>🎯 बॉट टीएसएल/टीपी (इधर बॉट में · एक्सचेंज पर 0 SL)</span><span style="color:#00FFAA;">' + (c.smart_tsl_limit_mode ? 'चालू (60% कम शुल्क)' : 'बंद') + '</span></div>'
        + '<div class="mc-grid-2">'
        + '  <button class="mc-chip ' + (c.smart_tsl_limit_mode ? 'active' : '') + '" onclick="v74McSet(\'smart_tsl_limit_mode\',true,event)">🎯 स्मार्ट टीएसएल + लिमिट (चालू)</button>'
        + '  <button class="mc-chip ' + (!c.smart_tsl_limit_mode ? 'active' : '') + '" onclick="v74McSet(\'smart_tsl_limit_mode\',false,event)">सामान्य मार्केट मोड</button>'
        + '</div>'
        + '<div class="mc-grid-3" style="margin-top:4px;">'
        + '  <div><div class="mc-lbl"><span>तय लॉट</span></div><input class="mc-inp" type="number" min="1" max="100000" step="1" value="' + c.fixed_lots + '" oninput="v74McInp(\'fixed_lots\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>लीवरेज (x)</span></div><input class="mc-inp" type="number" min="1" max="100" step="1" value="' + c.leverage + '" oninput="v74McInp(\'leverage\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>जांच गति (से.)</span></div><input class="mc-inp" type="number" min="1" max="30" step="0.5" value="' + c.poll_sec + '" oninput="v74McInp(\'poll_sec\',this.value,true)" /></div>'
        + '</div>'
        + '<div class="mc-grid-3" style="margin-top:4px;">'
        + '  <div><div class="mc-lbl"><span>फ्यूचर्स ताला ₹</span></div><input class="mc-inp" type="number" min="0" max="1000000" step="50" value="' + c.futures_min_inr + '" oninput="v74McInp(\'futures_min_inr\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>स्पाइक SL % (0=बंद)</span></div><input class="mc-inp" type="number" min="0" max="95" step="1" value="' + c.spike_sl_pct + '" oninput="v74McInp(\'spike_sl_pct\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>डॉलर दर ₹</span></div><input class="mc-inp" type="number" min="50" max="200" step="0.5" value="' + c.usd_inr + '" oninput="v74McInp(\'usd_inr\',this.value,true)" /></div>'
        + '</div>'
        + '<div class="mc-grid-2" style="margin-top:4px;">'
        + '  <div><div class="mc-lbl"><span>ऑप्शन अधिकतम $</span></div><input class="mc-inp" type="number" min="1" max="10000" step="1" value="' + c.opt_max_prem_usd + '" oninput="v74McInp(\'opt_max_prem_usd\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>ऑटो फंड उपयोग %</span></div><input class="mc-inp" type="number" min="1" max="100" step="1" value="' + c.auto_pct + '" oninput="v74McInp(\'auto_pct\',this.value,true)" /></div>'
        + '</div>'
        + '<div class="mc-grid-3" style="margin-top:5px;">'
        + '  <button class="mc-chip ' + (c.opt_expiry_guard ? 'active' : '') + '" onclick="v74McSet(\'opt_expiry_guard\',' + (!c.opt_expiry_guard) + ',event)">5:30 गार्ड: ' + (c.opt_expiry_guard ? 'चालू' : 'बंद') + '</button>'
        + '  <button class="mc-chip ' + (c.bank_alert_enabled ? 'active' : '') + '" onclick="v74McSet(\'bank_alert_enabled\',' + (!c.bank_alert_enabled) + ',event)">बैंक अलर्ट: ' + (c.bank_alert_enabled ? 'चालू' : 'बंद') + '</button>'
        + '  <button class="mc-chip ' + (c.same_dir_lock ? 'active' : '') + '" onclick="v74McSet(\'same_dir_lock\',' + (!c.same_dir_lock) + ',event)">दिशा लॉक: ' + (c.same_dir_lock ? 'चालू' : 'बंद') + '</button>'
        + '</div>'
        + '</div>';

      h += '<div class="bk-card">'
        + '<div class="bk-card-hd"><span>🎛️ ऐप पट्टी व गिटहब ऑटो-सिंक</span></div>'
        + '<div class="bk-row"><div><span class="bk-row-t">ऊपर की 4-सेक्शन पट्टी छिपाना</span><span class="bk-row-s">डबल टैप से नीचे खरीद-बिक्री संग दिखे, 1 टैप से छिपे</span></div>'
        + '  <button class="bk-tog ' + (c.auto_hide_top_bar ? 'on' : '') + '" onclick="v74McSet(\'auto_hide_top_bar\',' + (!c.auto_hide_top_bar) + ',event)">' + (c.auto_hide_top_bar ? 'ON' : 'OFF') + '</button></div>'
        + '<div class="bk-row"><div><span class="bk-row-t">गिटहब ऑटो-सिंक (सेव पर कमिट)</span><span class="bk-row-s">' + (brokerState.ghTokenSaved ? '✅ गिटहब टोकन वीपीएस वॉल्ट में सेव है' : 'वैकल्पिक: 1 बार गिटहब टोकन नीचे डालें') + '</span></div>'
        + '  <button class="bk-tog ' + (c.github_sync_enabled ? 'on' : '') + '" onclick="v74McSet(\'github_sync_enabled\',' + (!c.github_sync_enabled) + ',event)">' + (c.github_sync_enabled ? 'ON' : 'OFF') + '</button></div>'
        + '<div style="margin-top:4px;"><div class="mc-lbl"><span>गिटहब टोकन (केवल 1 बार — वीपीएस वॉल्ट में लॉक)</span></div>'
        + '  <input id="mcGhTokInp" class="mc-inp" type="password" autocomplete="off" placeholder="' + (brokerState.ghTokenSaved ? 'पहले से सुरक्षित सेव (बदलने हेतु नया डालें)' : 'ghp_... (वैकल्पिक)') + '" /></div>'
        + (typeof window.v81RenderMasterCleanWsAndPipeline === 'function' ? window.v81RenderMasterCleanWsAndPipeline(c) : '')
        + (typeof window.v80RenderVpsAutoUpdaterCard === 'function' ? window.v80RenderVpsAutoUpdaterCard() : '')
        + '<div class="mc-grid-2" style="margin-top:7px;">'
        + '  <button class="bk-btn green" style="height:34px;font-size:10px;" onclick="v74SaveMasterConfigAll(event)">💾 सभी जगह सेव करें</button>'
        + '  <button class="bk-btn" style="height:34px;font-size:10px;" onclick="v74PullMasterConfigFromVps(event)">↻ वीपीएस से लाएँ</button>'
        + '</div>'
        + '</div>';
      return h;
    };

    window.onDsmLiveBrokerTick = function(sym, px) {
      if (!sym || !isFinite(px) || px <= 0) return;
      if (typeof brokerState === 'undefined' || !brokerState || !Array.isArray(brokerState.positions) || !brokerState.positions.length) return;
      var matched = false;
      var totalUpnl = 0;
      for (var i = 0; i < brokerState.positions.length; i++) {
        var p = brokerState.positions[i];
        if (!p) continue;
        if (p.symbol === sym) {
          matched = true;
          p.mark_price = px;
          var cval = Number(p.contract_value || (String(sym).indexOf('ETH') !== -1 ? 0.01 : 0.001));
          var signedSz = (p.side === 'short') ? -Math.abs(Number(p.size || 0)) : Math.abs(Number(p.size || 0));
          var entryPx = Number(p.entry_price || 0);
          if (entryPx > 0) {
            p.unrealized_pnl_usd = (px - entryPx) * signedSz * cval;
          }
          if (brokerOpen && brokerState.activeTab === 'wallet') {
            var pIdSafe = String(sym).replace(/[^A-Za-z0-9_-]/g, '_');
            var mEl = document.getElementById('bkPosMark_' + pIdSafe);
            var pnlEl = document.getElementById('bkPosPnl_' + pIdSafe);
            if (mEl) mEl.textContent = Number(px).toFixed(2);
            if (pnlEl) {
              var u = Number(p.unrealized_pnl_usd || 0);
              pnlEl.style.color = u >= 0 ? '#00FFAA' : '#FF4D6A';
              pnlEl.textContent = fmtSignedUsd(u) + ' (' + fmtSignedInr(u * USD_INR) + ')';
            }
          }
        }
        totalUpnl += Number(p.unrealized_pnl_usd || 0);
      }
      if (matched) {
        if (brokerState.wallet) brokerState.wallet.upnl_usd = totalUpnl;
        if (brokerOpen && brokerState.activeTab === 'wallet') {
          var wU = document.getElementById('bkWalletUpnlUsd');
          var wI = document.getElementById('bkWalletUpnlInr');
          if (wU) {
            wU.className = 'bk-sv ' + (totalUpnl >= 0 ? 'up' : 'dn');
            wU.textContent = fmtSignedUsd(totalUpnl);
          }
          if (wI) wI.textContent = fmtSignedInr(totalUpnl * USD_INR);
        }
      }
    };

    (function v74InitMasterControl() {
      try {
        var raw = JSON.parse(window.__dsmLS.getItem(V74_MC_STORE_KEY) || 'null');
        v74ApplyMasterConfigLocally(raw || V74_MC_DEFAULT, false);
      } catch (e) {
        v74ApplyMasterConfigLocally(V74_MC_DEFAULT, false);
      }
      setTimeout(function() {
        if (brokerState && brokerState.url) {
          brokerFetch('/api/master-config', 'GET').then(function(j) {
            if (j && j.ok && j.config) {
              brokerState.ghTokenSaved = !!j.gh_token_saved;
              if (j.last_note) brokerState.lastBotNote = j.last_note;
              window.v74AdoptMasterConfigFromVps(j.config, true);
            }
          }).catch(function() {});
        } else {
          fetch('./dsm_master_config.json?v=74', { cache: 'no-store' }).then(function(r) {
            return r.ok ? r.json() : null;
          }).then(function(cfg) {
            if (cfg && typeof cfg === 'object') window.v74AdoptMasterConfigFromVps(cfg, false);
          }).catch(function() {});
        }
      }, 650);
    })();
