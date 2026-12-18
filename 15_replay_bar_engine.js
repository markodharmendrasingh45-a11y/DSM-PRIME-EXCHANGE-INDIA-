/* DSM PRIME v84 — 15: लाइव-कैंडल बार रीप्ले इंजन (1x से 5000x) व रोलिंग स्ट्रीमर */
    /* ================= REALISTIC LIVE-CANDLE BAR REPLAY ENGINE (ALL TIMEFRAMES) ================= */
    var elReplayBtn = document.getElementById('replayBtn');
    var elReplayBar = document.getElementById('replayBar');
    var elRplDot = document.getElementById('rplDot');
    var elRplStateTxt = document.getElementById('rplStateTxt');
    var elRplCutBtn = document.getElementById('rplCutBtn');
    var elRplQuick30Btn = document.getElementById('rplQuick30Btn');
    var elRplPlayBtn = document.getElementById('rplPlayBtn');
    var elRplStepBtn = document.getElementById('rplStepBtn');
    var elRplSpeedSel = document.getElementById('rplSpeedSel');
    var elRplInfoTxt = document.getElementById('rplInfoTxt');

    var replayState = {
      active: false,
      phase: 'off', /* 'off' | 'cut' | 'paused' | 'playing' */
      allCandles: [],
      futureCandles: [],
      cutPreviewIdx: -1,
      cutPreviewY: -1,
      curTarget: null,
      tickPath: [],
      tickIdx: 0,
      speed: '1', /* 'real' | '0.5' | '1' | '2' | '5' | '10' */
      timer: null,
      remainSec: 0,
      simTime: 0,
      pendingTfSync: false,
      wasPlayingBeforeTf: false
    };

    function pauseReplayTimer() {
      if (replayState.timer) { clearTimeout(replayState.timer); replayState.timer = null; }
    }

    /* Generate realistic intra-candle live tick path (exact Open -> organic Wicks/Swings -> High & Low -> exact Close) */
    function buildCandleTickPath(c, steps) {
      var o = c.open, h = c.high, l = c.low, cl = c.close;
      var dec = getSymObj().dec;
      var isBull = cl >= o;
      var rng = Math.max(0.0001, h - l);
      var path = [];

      /* Key waypoints mirroring genuine market candle formation:
         Bull candle: Open -> dip to Low -> rally to High -> settle to Close
         Bear candle: Open -> push to High -> drop to Low -> settle to Close */
      var firstExt = isBull ? l : h;
      var secondExt = isBull ? h : l;
      var wp1 = Math.max(3, Math.round(steps * (0.20 + Math.random() * 0.14)));
      var wp2 = Math.max(wp1 + 4, Math.round(steps * (0.68 + Math.random() * 0.15)));
      if (wp2 >= steps - 1) wp2 = steps - 2;

      for (var i = 0; i <= steps; i++) {
        var baseP;
        if (i === 0) baseP = o;
        else if (i === wp1) baseP = firstExt;
        else if (i === wp2) baseP = secondExt;
        else if (i === steps) baseP = cl;
        else if (i < wp1) {
          var f1 = i / wp1;
          baseP = o + (firstExt - o) * (0.5 - 0.5 * Math.cos(Math.PI * f1));
        } else if (i < wp2) {
          var f2 = (i - wp1) / (wp2 - wp1);
          baseP = firstExt + (secondExt - firstExt) * f2;
          /* Add realistic mid-candle pullback/oscillation wave */
          baseP += Math.sin(f2 * Math.PI * 3) * rng * 0.09;
        } else {
          var f3 = (i - wp2) / Math.max(1, (steps - wp2));
          baseP = secondExt + (cl - secondExt) * f3;
        }

        /* Add organic live market micro-fluctuation on non-anchor ticks */
        if (i > 0 && i < steps && i !== wp1 && i !== wp2) {
          baseP += (Math.random() - 0.5) * rng * 0.14;
        }
        /* Strictly clamp inside candle's authentic [low, high] */
        baseP = Math.max(l, Math.min(h, baseP));
        path.push(Number(baseP.toFixed(dec)));
      }
      return path;
    }

    function getReplayTickSpec() {
      var tfSec = getTfObj().sec || 300;
      var rawSpd = replayState.speed === 'real' ? 1 : Number(replayState.speed);
      var spd = Math.max(0.5, Math.min(5000, isFinite(rawSpd) && rawSpd > 0 ? rawSpd : 1));
      /* v65 TRUE 1x to 5000x SPEED: Zero artificial 70ms floor!
         - 1x..100x: Smooth authentic O->L/H->C intra-candle formation
         - 101x..5000x: Exact proportional multi-candle stepping per 24ms frame! */
      var rawCandleMs = (tfSec * 1000) / spd;
      if (rawCandleMs < 26) {
        var barsPerFrame = Math.max(1, Math.min(80, Math.round(26 / Math.max(0.3, rawCandleMs))));
        return { steps: 3, tickMs: 24, candleMs: rawCandleMs, spd: spd, fastBatch: barsPerFrame };
      }
      var targetTickMs;
      if (rawCandleMs >= 60000) targetTickMs = Math.max(250, Math.min(850, Math.round(850 / Math.min(3, spd))));
      else if (rawCandleMs >= 10000) targetTickMs = 160;
      else if (rawCandleMs >= 2000) targetTickMs = 80;
      else if (rawCandleMs >= 450) targetTickMs = 42;
      else targetTickMs = 20;

      var steps = Math.max(3, Math.min(3600, Math.round(rawCandleMs / targetTickMs)));
      var exactTickMs = Math.max(16, Math.round(rawCandleMs / steps));
      return { steps: steps, tickMs: exactTickMs, candleMs: rawCandleMs, spd: spd, fastBatch: 0 };
    }

    function updateReplayBarUi() {
      if (!elReplayBar) return;
      elReplayBar.classList.toggle('open', replayState.active);
      if (document.body) document.body.classList.toggle('v65-replay-open', !!replayState.active);
      if (elReplayBtn) elReplayBtn.classList.toggle('active', replayState.active);
      if (!replayState.active) return;

      var isCut = replayState.phase === 'cut';
      var isPlaying = replayState.phase === 'playing';

      elRplDot.classList.toggle('live', isPlaying);
      elRplStateTxt.textContent = isCut ? 'CUT POINT' : (isPlaying ? ('REPLAY ' + currentTf) : ('PAUSED ' + currentTf));
      var elConfirmCut = document.getElementById('rplConfirmCutBtn');
      if (elConfirmCut) elConfirmCut.style.display = isCut ? 'inline-flex' : 'none';
      elRplQuick30Btn.style.display = isCut ? 'inline-flex' : 'none';
      elRplPlayBtn.style.display = isCut ? 'none' : 'inline-flex';
      elRplStepBtn.style.display = isCut ? 'none' : 'inline-flex';
      elRplSpeedSel.style.display = 'inline-flex';

      elRplPlayBtn.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
      elRplPlayBtn.classList.toggle('paused', !isPlaying);
      elRplSpeedSel.value = String(replayState.speed);

      if (isCut) {
        var pv = (replayState.cutPreviewIdx >= 0 && replayState.cutPreviewIdx < candles.length)
          ? fmtIstTime(candles[replayState.cutPreviewIdx].time)
          : 'Tap candle to cut';
        elRplInfoTxt.textContent = pv;
      } else {
        var remCount = replayState.futureCandles.length + (replayState.curTarget ? 1 : 0);
        var curT = candles.length ? fmtIstTime(candles[candles.length - 1].time) : '--';
        elRplInfoTxt.textContent = curT + ' · ' + remCount + ' left';
      }
    }

    function updateReplayCutPreviewAt(screenX, screenY) {
      if (!candles.length) return;
      var tRaw = xToTime(screenX);
      var idx = Math.max(5, Math.min(candles.length - 2, Math.round(timeToLogical(tRaw))));
      replayState.cutPreviewIdx = idx;
      if (typeof screenY === 'number' && isFinite(screenY)) {
        replayState.cutPreviewY = screenY;
      } else {
        var cY = priceToY(candles[idx].close);
        replayState.cutPreviewY = (cY !== null && isFinite(cY)) ? cY : (getPlotBounds().plotH * 0.5);
      }
      updateHudCandle(candles[idx]);
      updateReplayBarUi();
      renderDrawings();
    }

    function drawReplayCutOverlay(ctx, b) {
      if (!replayState.active || replayState.phase !== 'cut' || !candles.length) return;
      var idx = replayState.cutPreviewIdx;
      if (idx < 0 || idx >= candles.length) idx = Math.max(5, candles.length - 30);
      var cutC = candles[idx];
      var cx = timeToX(cutC.time);
      if (cx === null || !isFinite(cx)) return;
      var rawCy = (replayState.cutPreviewY > 0 && isFinite(replayState.cutPreviewY))
        ? replayState.cutPreviewY
        : priceToY(cutC.close);
      var cy = Math.max(12, Math.min(b.plotH - 12, isFinite(rawCy) ? rawCy : (b.plotH * 0.5)));

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();

      ctx.fillStyle = 'rgba(255, 122, 24, 0.08)';
      ctx.fillRect(cx, 0, Math.max(0, b.plotW - cx), b.plotH);

      /* EXACT SAME Live 2-Line Crosshair (Horizontal Price Line + Vertical Cut Time Line + Crisp Center Hair) */
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
      ctx.lineWidth = 1.35;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(b.plotW, cy);
      ctx.stroke();

      ctx.strokeStyle = '#FFE047';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, b.plotH);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = '#FFE047';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy);
      ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy + 7);
      ctx.stroke();

      var lbl = '✂ टैप करके रीप्ले शुरू करें · ' + fmtIstTime(cutC.time);
      ctx.font = '900 10px ui-monospace, monospace';
      var tw = ctx.measureText(lbl).width + 14;
      var bx = Math.max(8, Math.min(b.plotW - tw - 8, cx - tw * 0.5));
      ctx.fillStyle = '#FFE047';
      ctx.fillRect(bx, 48, tw, 18);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, 48, tw, 18);
      ctx.fillStyle = '#000000';
      ctx.fillText(lbl, bx + 7, 60.5);
      ctx.restore();

      var pVal = yToPrice(cy);
      if (isFinite(pVal) && elXhPrice) {
        elXhPrice.textContent = fmtPrice(pVal, currentSym, false);
        elXhPrice.style.background = '#0B0F19';
        elXhPrice.style.borderColor = '#FFE047';
        elXhPrice.style.color = '#FFFFFF';
        elXhPrice.style.width = b.axisW + 'px';
        elXhPrice.style.top = Math.max(14, Math.min(b.plotH - 14, cy)) + 'px';
        elXhPrice.style.display = 'block';
      }
      if (elXhTime) {
        elXhTime.textContent = fmtIstTime(cutC.time);
        elXhTime.style.background = '#0B0F19';
        elXhTime.style.borderColor = '#FFE047';
        elXhTime.style.color = '#FFFFFF';
        elXhTime.style.left = Math.max(42, Math.min(b.plotW - 42, cx)) + 'px';
        elXhTime.style.display = 'block';
      }
      if (typeof renderInspectBubble === 'function') renderInspectBubble(idx);
    }

    function startNextReplayCandle() {
      if (!replayState.futureCandles.length) {
        pauseReplayTimer();
        replayState.curTarget = null;
        replayState.phase = 'paused';
        replayState.remainSec = 0;
        updateReplayBarUi();
        updateLiveOverlay();
        showSmartToast('✅ Replay completed! All candles replayed');
        return false;
      }
      var target = replayState.futureCandles.shift();
      var spec = getReplayTickSpec();
      replayState.curTarget = target;
      replayState.tickPath = buildCandleTickPath(target, spec.steps);
      replayState.tickIdx = 0;
      replayState.simTime = target.time;
      replayState.remainSec = getTfObj().sec || 300;

      /* Spawn brand-new candle right at its exact Opening price (just like a real candle opening!) */
      var openBar = {
        time: target.time,
        open: target.open,
        high: target.open,
        low: target.open,
        close: target.open,
        volume: Math.max(1, Math.round((target.volume || 100) * 0.04))
      };
      rawCandles.push(openBar);
      if (isMainRenkoMode()) {
        dsmSyncRenkoLiveTick(openBar.open, openBar.time, openBar.volume, false);
        applyReplayTickVisuals(openBar, false);
      } else {
        candles.push(openBar);
        if (candleSeries) { candleSeries.update({ time: openBar.time, open: openBar.open, high: openBar.high, low: openBar.low, close: openBar.close }); syncMainVolumeBar(openBar); }
        applyReplayTickVisuals(openBar, false);
      }
      return true;
    }

    function applyReplayTickVisuals(curBar, isCandleClose) {
      var s = getSymObj();
      s.price = curBar.close;
      if (s.open24 > 0) s.chg24 = ((curBar.close - s.open24) / s.open24) * 100;
      updateSymMenuRowDom(currentSym);

      checkPendingLimitFills(curBar.close);
      runPositionAutoTrail();
      if (typeof onReplayAutoBotTick === 'function') onReplayAutoBotTick(curBar, !!isCandleClose);
      if (typeof window.v65SyncReplayToExtraPanes === 'function') window.v65SyncReplayToExtraPanes(curBar, !!isCandleClose);
      if (typeof onV59ReplayTick === 'function') onV59ReplayTick(curBar, !!isCandleClose);
      if (typeof onAutoTradeMarketTick === 'function') onAutoTradeMarketTick(curBar.close, !!isCandleClose);
      updateHudTop();
      if (loState.open) {
        elLoLiveSub.textContent = 'Replay Live: $' + fmtPrice(s.price, currentSym, false) + ' · ₹' + USD_INR + '/$';
        if (loState.orderType === 'market') syncLoTicketUi();
      }
      if (!isHovering && !inspectState.active) updateHudCandle(curBar);
      if (!lwChart) drawFallback();
      updateLiveOverlay();
      renderDrawings();
      updatePosDock();
      if (walletOpen) renderWalletLiveNumbers();
      onUnderlyingLiveTickForExtras(currentSym, curBar.close);
      updateReplayBarUi();
    }

    function scheduleNextReplayTick() {
      pauseReplayTimer();
      if (!replayState.active || replayState.phase !== 'playing') return;

      if (typeof window.v70MaybeStreamNextReplayChunk === 'function') window.v70MaybeStreamNextReplayChunk();
      if (!replayState.curTarget) {
        if (!startNextReplayCandle()) return;
      }

      var spec = getReplayTickSpec();
      if (spec.fastBatch && spec.fastBatch >= 1) {
        replayState.timer = setTimeout(function() {
          replayState.timer = null;
          if (!replayState.active || replayState.phase !== 'playing') return;
          var isRnkFast = isMainRenkoMode();
          var processed = 0;
          var lastBarDone = null;
          while (processed < spec.fastBatch) {
            var nxtBar = replayState.curTarget || (replayState.futureCandles.length ? replayState.futureCandles.shift() : null);
            replayState.curTarget = null;
            replayState.tickPath = [];
            replayState.tickIdx = 0;
            if (!nxtBar) break;
            rawCandles.push({ time: nxtBar.time, open: nxtBar.open, high: nxtBar.high, low: nxtBar.low, close: nxtBar.close, volume: nxtBar.volume || 0 });
            if (isRnkFast) {
              /* Authentic O -> L/H -> C path inside Renko even at high speed + fresh SuperTrend! */
              var isB = nxtBar.close >= nxtBar.open;
              dsmSyncRenkoLiveTick(isB ? nxtBar.low : nxtBar.high, nxtBar.time, (nxtBar.volume || 0) * 0.3, false);
              dsmSyncRenkoLiveTick(isB ? nxtBar.high : nxtBar.low, nxtBar.time, (nxtBar.volume || 0) * 0.6, false);
              dsmSyncRenkoLiveTick(nxtBar.close, nxtBar.time, nxtBar.volume || 0, true);
              computeSupertrend10_2();
            } else {
              candles.push({ time: nxtBar.time, open: nxtBar.open, high: nxtBar.high, low: nxtBar.low, close: nxtBar.close, volume: nxtBar.volume || 0 });
              if (candleSeries) { candleSeries.update({ time: nxtBar.time, open: nxtBar.open, high: nxtBar.high, low: nxtBar.low, close: nxtBar.close }); syncMainVolumeBar(nxtBar); }
            }
            if (typeof onReplayAutoBotTick === 'function') onReplayAutoBotTick(nxtBar, true);
            if (typeof window.v65SyncReplayToExtraPanes === 'function') window.v65SyncReplayToExtraPanes(nxtBar, true);
            lastBarDone = nxtBar;
            processed++;
          }
          if (lastBarDone) {
            replayState.simTime = lastBarDone.time;
            replayState.remainSec = 0;
            if (!isRnkFast) computeSupertrend10_2();
            applyReplayTickVisuals(lastBarDone, true);
          }
          if (!replayState.futureCandles.length) {
            replayState.phase = 'paused';
            updateReplayBarUi();
            showSmartToast('✅ पूरा रीप्ले समाप्त हुआ!');
            return;
          }
          scheduleNextReplayTick();
        }, spec.tickMs);
        return;
      }
      replayState.timer = setTimeout(function() {
        replayState.timer = null;
        if (!replayState.active || replayState.phase !== 'playing') return;

        var target = replayState.curTarget;
        var path = replayState.tickPath;
        if (!target || !path.length) {
          scheduleNextReplayTick();
          return;
        }

        replayState.tickIdx++;
        var total = path.length - 1;
        var curRaw = rawCandles[rawCandles.length - 1];
        var curBar = candles[candles.length - 1];

        if (replayState.tickIdx >= total) {
          /* Exact Authentic Candle Close (00:00:00) on that Timeframe! */
          if (curRaw) { curRaw.high = target.high; curRaw.low = target.low; curRaw.close = target.close; curRaw.volume = target.volume; }
          replayState.remainSec = 0;
          if (isMainRenkoMode()) {
            dsmSyncRenkoLiveTick(target.close, target.time, target.volume, true);
            applyReplayTickVisuals(curRaw || target, true);
          } else {
            curBar.high = target.high; curBar.low = target.low; curBar.close = target.close; curBar.volume = target.volume;
            if (candleSeries) { candleSeries.update({ time: curBar.time, open: curBar.open, high: curBar.high, low: curBar.low, close: curBar.close }); syncMainVolumeBar(curBar); }
            computeSupertrend10_2();
            applyReplayTickVisuals(curBar, true);
          }
          replayState.curTarget = null;
          replayState.tickPath = [];
          replayState.tickIdx = 0;
          scheduleNextReplayTick();
          return;
        }

        /* Intra-candle Live Price Tick */
        var px = path[replayState.tickIdx];
        var frac = replayState.tickIdx / Math.max(1, total);
        var tfSec = getTfObj().sec || 300;
        replayState.remainSec = Math.max(1, Math.round(tfSec * (1 - frac)));
        if (curRaw) {
          curRaw.close = px;
          if (px > curRaw.high) curRaw.high = px;
          if (px < curRaw.low) curRaw.low = px;
          curRaw.volume = Math.round((target.volume || 100) * frac);
        }

        if (isMainRenkoMode()) {
          var ghostChanged = dsmSyncRenkoLiveTick(px, target.time, Math.max(1, Math.round((target.volume || 100) / Math.max(1, total))), false);
          applyReplayTickVisuals(candles[candles.length - 1] || curRaw, !!ghostChanged);
        } else {
          curBar.close = px;
          if (px > curBar.high) curBar.high = px;
          if (px < curBar.low) curBar.low = px;
          curBar.volume = Math.round((target.volume || 100) * frac);
          if (candleSeries) { candleSeries.update({ time: curBar.time, open: curBar.open, high: curBar.high, low: curBar.low, close: curBar.close }); syncMainVolumeBar(curBar); }
          applyReplayTickVisuals(curBar, false);
        }
        scheduleNextReplayTick();
      }, spec.tickMs);
    }

    function commitReplayCutAt(cutIdx, isRawIdx) {
      var full = replayState.allCandles.length ? replayState.allCandles : (rawCandles.length ? rawCandles.slice() : candles.slice());
      if (full.length < 10) {
        showSmartToast('रीप्ले के लिए और कैंडल लोड होने दें');
        return;
      }
      var resolvedRawIdx = Number(cutIdx);
      /* v102 CRITICAL FIX: Map selected Renko brick index -> exact raw OHLC candle index via origTime! */
      if (!isRawIdx && isMainRenkoMode() && candles && candles.length && cutIdx >= 0 && cutIdx < candles.length) {
        var selBrick = candles[cutIdx];
        var mappedOrigT = (selBrick && selBrick.origTime) ? Number(selBrick.origTime) : ((typeof renkoOrigTimeMap !== 'undefined' && selBrick && renkoOrigTimeMap[selBrick.time]) ? Number(renkoOrigTimeMap[selBrick.time]) : Number(selBrick ? selBrick.time : 0));
        if (mappedOrigT > 0) {
          var bestR = 5;
          for (var ri = 0; ri < full.length; ri++) {
            if (Number(full[ri].time) <= mappedOrigT) bestR = ri;
            else break;
          }
          resolvedRawIdx = bestR;
        }
      }
      if (!isFinite(resolvedRawIdx)) resolvedRawIdx = Math.max(5, full.length - 30);
      var idx = Math.max(5, Math.min(full.length - 2, Math.round(resolvedRawIdx)));
      replayState.allCandles = full.slice();
      rawCandles = full.slice(0, idx + 1);
      replayState.futureCandles = full.slice(idx + 1);
      replayState.curTarget = null;
      replayState.tickPath = [];
      replayState.tickIdx = 0;
      replayState.cutMovedByTouchpad = false;
      replayState.simTime = rawCandles[rawCandles.length - 1].time;
      replayState.remainSec = getTfObj().sec || 300;
      replayState.cutPreviewY = -1;
      replayState.phase = 'playing';
      if (elCib) elCib.classList.remove('open');

      if (isMainRenkoMode()) {
        candles = dsmBuildOriginalRenko(rawCandles, getSymObj());
      } else {
        candles = rawCandles.slice();
      }

      setChartInteractive(true);
      if (typeof st100State !== 'undefined' && st100State) { st100State.cacheKey = ''; st100State.fastBaseKey = ''; }
      computeSupertrend10_2();
      if (typeof window.v70ResetExtraPanesToReplayCut === 'function') window.v70ResetExtraPanesToReplayCut(replayState.simTime);

      if (lwChart && candleSeries) {
        candleSeries.setData(candles.map(dsmMapBarForLw));
        syncMainVolumeAll();
        var n = candles.length;
        if (n > 55) lwChart.timeScale().setVisibleLogicalRange({ from: n - 55, to: n + 14 });
      } else {
        drawFallback();
      }

      /* v102: Always ensure Replay Auto-Bot is initialized & synced (unless user explicitly paused) */
      if (typeof rplBot !== 'undefined' && rplBot) {
        if (!rplBot.userPausedBot) rplBot.enabled = true;
        if (typeof window.dsmautospEnsureReplayInit === 'function') window.dsmautospEnsureReplayInit();
        if (typeof dsmautospRpl !== 'undefined' && dsmautospRpl) {
          dsmautospRpl.lastClosedBarTime = 0;
          dsmautospRpl.lastClosedBarKey = '';
          dsmautospRpl.lastProcessedIdx = Math.max(0, candles.length - 2);
        }
        if (typeof syncReplayBotChrome === 'function') syncReplayBotChrome();
      }
      applyReplayTickVisuals(candles[candles.length - 1], false);
      if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
      showSmartToast('▶ रीप्ले शुरू (' + (isMainRenkoMode() ? ('रेंको ' + (chartTypeState.boxSize || 10) + 'pt') : currentTf) + ' · ' + rplBot.leverage + 'x · ' + replayState.futureCandles.length + ' कैंडल)');
      scheduleNextReplayTick();
    }

    function exitReplayModeSilently() {
      pauseReplayTimer();
      replayState.active = false;
      replayState.phase = 'off';
      replayState.curTarget = null;
      replayState.tickPath = [];
      replayState.tickIdx = 0;
      replayState.futureCandles = [];
      replayState.pendingTfSync = false;
      replayState.cutPreviewY = -1;
      if (elCib && !inspectState.active) elCib.classList.remove('open');
      setChartInteractive(true);
      if (elReplayBar) elReplayBar.classList.remove('open');
      if (elReplayBtn) elReplayBtn.classList.remove('active');
      if (typeof onExitReplayBotCleanup === 'function') onExitReplayBotCleanup();
    }

    /* ---------- BAR REPLAY EXPORTED HANDLERS ---------- */
    window.toggleReplayMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      /* v68: Tapping #replayBtn opens Replay Window right beside #replayBtn — tapping it again closes the window! */
      if (typeof window.toggleReplayBotPanel === 'function') {
        window.toggleReplayBotPanel(ev);
        return;
      }
      if (replayState.active) {
        window.exitReplayMode();
        return;
      }
      if (getSymObj().isOpt) {
        var baseFut = (getSymObj().und === 'ETH') ? 'ETHUSD' : 'BTCUSD';
        window.selectSym(baseFut);
        showSmartToast('📈 रीप्ले केवल फ्यूचर्स चार्ट पर चलता है — ' + baseFut + ' लोड हुआ, अब रीप्ले दबाएं');
        return;
      }
      rplBot.optUnder100Mode = false;
      rplBot.replayInstMode = 'futures';
      if (candles.length < 10) {
        showSmartToast('चार्ट लोड हो रहा है, 1 सेकंड रुकें');
        return;
      }
      closeAllPopovers();
      if (typeof walletOpen !== 'undefined' && walletOpen) closeWalletModal();
      if (typeof optState !== 'undefined' && optState.open) closeOptionChain();
      if (typeof autoTradeOpen !== 'undefined' && autoTradeOpen) closeAutoTradePanel();
      if (typeof calcOpen !== 'undefined' && calcOpen) closeCalcPanel();
      if (typeof newsOpen !== 'undefined' && newsOpen) closeNewsPanel();
      if (typeof brokerOpen !== 'undefined' && brokerOpen) closeBrokerPanel();
      stopInspectMode();
      if (aimMode) window.cancelAimMode();
      selectedId = null;
      elFloatBar.classList.remove('open');
      closeDrawSettings();

      replayState.active = true;
      if (typeof rplBot !== 'undefined' && rplBot) { rplBot.enabled = true; if (typeof window.dsmautospEnsureReplayInit === 'function') window.dsmautospEnsureReplayInit(); }
      replayState.allCandles = (rawCandles.length ? rawCandles : candles).slice();
      replayState.futureCandles = [];
      replayState.curTarget = null;
      replayState.phase = 'cut';
      replayState.cutPreviewIdx = Math.max(5, candles.length - 30);
      setChartInteractive(false);
      updateReplayBarUi();
      renderDrawings();
      if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
      showSmartToast('✂ किसी भी कैंडल पर टैप करके रीप्ले शुरू करें!');
    };

    window.v102ConfirmReplayCutHere = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active || replayState.phase !== 'cut') return;
      commitReplayCutAt(replayState.cutPreviewIdx, false);
    };

    window.startReplayCutMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      pauseReplayTimer();
      if (replayState.allCandles.length) {
        rawCandles = replayState.allCandles.slice();
        candles = isMainRenkoMode() ? dsmBuildOriginalRenko(rawCandles, getSymObj()) : rawCandles.slice();
        if (lwChart && candleSeries) {
          candleSeries.setData(candles.map(dsmMapBarForLw));
          syncMainVolumeAll();
        }
      }
      replayState.curTarget = null;
      replayState.futureCandles = [];
      replayState.phase = 'cut';
      replayState.cutMovedByTouchpad = false;
      replayState.cutPreviewIdx = Math.max(5, candles.length - 30);
      setChartInteractive(false);
      if (typeof inspectState !== 'undefined' && inspectState && inspectState.active && typeof xh !== 'undefined') {
        updateReplayCutPreviewAt(xh.x, xh.y);
      }
      updateReplayBarUi();
      renderDrawings();
      showSmartToast('✂ हाथ-माउस क्रॉसहेयर या उँगली से किसी भी कैंडल पर टैप करें');
    };

    window.quickStartReplay = function(barsBack, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var full = replayState.allCandles.length ? replayState.allCandles : (rawCandles.length ? rawCandles.slice() : candles.slice());
      var idx = Math.max(5, full.length - (Number(barsBack) || 30));
      commitReplayCutAt(idx, true);
    };

    window.toggleReplayPlay = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active || replayState.phase === 'cut') return;
      if (replayState.phase === 'playing') {
        pauseReplayTimer();
        replayState.phase = 'paused';
        updateReplayBarUi();
      } else {
        if (!replayState.curTarget && !replayState.futureCandles.length) {
          showSmartToast('सभी कैंडल रीप्ले हो चुकी हैं · ✂ कट से दोबारा शुरू करें');
          return;
        }
        replayState.phase = 'playing';
        updateReplayBarUi();
        scheduleNextReplayTick();
      }
    };

    window.stepReplayCandle = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active || replayState.phase === 'cut') return;
      pauseReplayTimer();
      replayState.phase = 'paused';

      /* If mid-candle, finish closing current candle immediately; otherwise step next full candle */
      if (replayState.curTarget) {
        var t = replayState.curTarget;
        var curR = rawCandles[rawCandles.length - 1];
        if (curR) { curR.high = t.high; curR.low = t.low; curR.close = t.close; curR.volume = t.volume; }
        replayState.curTarget = null;
        replayState.tickPath = [];
        replayState.tickIdx = 0;
        replayState.remainSec = 0;
        if (isMainRenkoMode()) {
          dsmSyncRenkoLiveTick(t.close, t.time, t.volume, true);
          applyReplayTickVisuals(curR || t, true);
        } else {
          var cur = candles[candles.length - 1];
          cur.high = t.high; cur.low = t.low; cur.close = t.close; cur.volume = t.volume;
          if (candleSeries) { candleSeries.update({ time: cur.time, open: cur.open, high: cur.high, low: cur.low, close: cur.close }); syncMainVolumeBar(cur); }
          computeSupertrend10_2();
          applyReplayTickVisuals(cur, true);
        }
      } else if (replayState.futureCandles.length) {
        var nxt = replayState.futureCandles.shift();
        var nxtCopy = { time: nxt.time, open: nxt.open, high: nxt.high, low: nxt.low, close: nxt.close, volume: nxt.volume };
        rawCandles.push(nxtCopy);
        replayState.simTime = nxt.time;
        replayState.remainSec = 0;
        if (isMainRenkoMode()) {
          dsmSyncRenkoLiveTick(nxt.close, nxt.time, nxt.volume, true);
          applyReplayTickVisuals(nxtCopy, true);
        } else {
          candles.push(nxtCopy);
          if (candleSeries) { candleSeries.update({ time: nxt.time, open: nxt.open, high: nxt.high, low: nxt.low, close: nxt.close }); syncMainVolumeBar(nxt); }
          computeSupertrend10_2();
          applyReplayTickVisuals(candles[candles.length - 1], true);
        }
      } else {
        showSmartToast('अंतिम कैंडल पर पहुँच गए हैं');
      }
      updateReplayBarUi();
    };

    window.onReplaySpeedChange = function(val) {
      replayState.speed = String(val || '1');
      /* Immediately re-time active candle path at the new speed while preserving current progress! */
      if (replayState.active && replayState.curTarget && replayState.tickPath.length > 1) {
        var frac = Math.max(0, Math.min(0.96, replayState.tickIdx / Math.max(1, replayState.tickPath.length - 1)));
        var spec = getReplayTickSpec();
        var newPath = buildCandleTickPath(replayState.curTarget, spec.steps);
        var newIdx = Math.min(newPath.length - 2, Math.max(0, Math.round(frac * (newPath.length - 1))));
        replayState.tickPath = newPath;
        replayState.tickIdx = newIdx;
      }
      if (replayState.active && replayState.phase === 'playing') {
        scheduleNextReplayTick();
      }
      if (elRplSpeedSel) elRplSpeedSel.value = String(replayState.speed);
      if (typeof rplBot !== 'undefined' && rplBot.panelOpen && typeof renderReplayBotPanel === 'function') renderReplayBotPanel();
      var sNum = Number(replayState.speed) || 1;
      showSmartToast('⚡ रीप्ले गति: ' + sNum + 'x' + (sNum === 1 ? ' (असली लाइव कैंडल)' : ''));
    };

    window.exitReplayMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      exitReplayModeSilently();
      loadDeltaCandles();
      subscribeWsForCurrent();
      showSmartToast('🟢 Back to Live Delta Market');
    };


    window.v68StartCutPointReplay = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof closeReplayBotPanel === 'function') closeReplayBotPanel();
      if (getSymObj().isOpt) {
        var baseFut = (getSymObj().und === 'ETH') ? 'ETHUSD' : 'BTCUSD';
        window.selectSym(baseFut);
        showSmartToast('📈 रीप्ले केवल फ्यूचर्स चार्ट पर चलता है — ' + baseFut + ' लोड हुआ');
        return;
      }
      if (candles.length < 10) { showSmartToast('चार्ट लोड हो रहा है, 1 सेकंड रुकें'); return; }
      closeAllPopovers();
      /* v102: Do NOT turn off Hand-Mouse Crosshair (inspectState) so user can steer & tap ANY candle with Hand-Mouse! */
      if (aimMode) window.cancelAimMode();
      selectedId = null;
      if (elFloatBar) elFloatBar.classList.remove('open');
      closeDrawSettings();
      replayState.active = true;
      if (typeof rplBot !== 'undefined' && rplBot) {
        rplBot.enabled = true;
        rplBot.userPausedBot = false;
        if (typeof window.dsmautospEnsureReplayInit === 'function') window.dsmautospEnsureReplayInit();
        if (typeof syncReplayBotChrome === 'function') syncReplayBotChrome();
      }
      replayState.allCandles = (rawCandles.length ? rawCandles : candles).slice();
      replayState.futureCandles = [];
      replayState.curTarget = null;
      replayState.phase = 'cut';
      replayState.cutMovedByTouchpad = false;
      replayState.cutPreviewIdx = Math.max(5, candles.length - 30);
      setChartInteractive(false);
      if (typeof inspectState !== 'undefined' && inspectState && inspectState.active && typeof xh !== 'undefined') {
        updateReplayCutPreviewAt(xh.x, xh.y);
      }
      updateReplayBarUi();
      renderDrawings();
      showSmartToast('✂ हाथ-माउस क्रॉसहेयर या उँगली से किसी भी कैंडल पर टैप करें!');
    };


    /* ================= v70 ROLLING ORIGINAL DELTA INDIA STREAMER FOR REPLAY ================= */
    var __v70StreamBusy = false;
    window.v70MaybeStreamNextReplayChunk = function() {
      if (__v70StreamBusy || !replayState || !replayState.active || !replayState.futureCandles) return;
      if (replayState.futureCandles.length > 420) return;
      var lastAll = replayState.allCandles && replayState.allCandles.length ? replayState.allCandles[replayState.allCandles.length - 1] : null;
      if (!lastAll || !isFinite(lastAll.time)) return;
      var tfObj = getTfObj();
      var baseTf = TF_MAP[tfObj.deltaRes] || tfObj;
      var baseSec = baseTf.sec || 300;
      var nowS = Math.floor(Date.now() / 1000);
      var maxEnd = (typeof dsmautospRpl !== 'undefined' && dsmautospRpl.rangeMode === '2025_1y') ? Math.min(nowS, DSM_2025_END_SEC) : nowS;
      if (lastAll.time + baseSec * 2 >= maxEnd) return;

      __v70StreamBusy = true;
      var nextStart = lastAll.time + baseSec;
      var nextEnd = Math.min(maxEnd, nextStart + baseSec * 1500);
      var symObj = getSymObj();
      var url = 'https://api.india.delta.exchange/v2/history/candles?resolution=' + tfObj.deltaRes +
        '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + Math.floor(nextStart) + '&end=' + Math.floor(nextEnd);
      fetch(url, { cache: 'no-store' })
        .then(function(r) { return r.json(); })
        .then(function(j) {
          var rows = (j && j.success && Array.isArray(j.result)) ? j.result : [];
          if (!rows.length) return;
          var fresh = rows.map(function(x) {
            return { time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) };
          }).filter(function(b) { return b.time > lastAll.time; }).sort(function(a, b) { return a.time - b.time; });
          if (typeof v65AggregateBars === 'function' && (tfObj.aggSec || tfObj.isMonth)) {
            fresh = v65AggregateBars(fresh, tfObj);
          }
          if (fresh.length) {
            for (var i = 0; i < fresh.length; i++) {
              replayState.allCandles.push(fresh[i]);
              replayState.futureCandles.push(fresh[i]);
            }
          }
        })
        .catch(function() {})
        .finally(function() { __v70StreamBusy = false; });
    };
