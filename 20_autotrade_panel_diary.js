/* DSM PRIME v84 — 20: स्वतंत्र ऑटो-ट्रेड निष्पादन, किल स्विच, बायाँ बॉट पैनल व हिंदी निर्णय डायरी */
    /* ================= EXECUTE ISOLATED AUTO-TRADE (NEVER DRAWS ON MANUAL CHART!) ================= */
    function executeAutoTradeSignal(side, stratId, reason, isManualTest, sigMeta) {
      showSmartToast('🧹 सभी पुरानी रणनीतियाँ हटा दी गई हैं — नई रणनीति मीटिंग के बाद जोड़ी जाएगी');
      return;
      if (!isManualTest) {
        if (autoTrade.direction === 'long' && side !== 'long') return;
        if (autoTrade.direction === 'short' && side !== 'short') return;
      }

      var rg = checkAutoTradeRiskGuard();
      if (!rg.ok) { showSmartToast('⛔ ' + rg.reason); return; }

      var metaObj = sigMeta ? Object.assign({}, sigMeta) : {};
      var baseFutSym = metaObj.symOverride || ((!autoChart.isOpt && autoChart.sym) ? autoChart.sym : (currentSym.indexOf('ETH') !== -1 ? 'ETHUSD' : 'BTCUSD'));
      if (baseFutSym.indexOf('ETH') !== -1) baseFutSym = 'ETHUSD';
      else baseFutSym = 'BTCUSD';

      /* 50/50 DUAL MODE: Execute BOTH Options leg (50% Pool · 2% Base) AND Futures leg (50% Pool · 10% Base · 25x) */
      if (autoTrade.targetMode === 'both_50_50' && !metaObj.forceInstrument) {
        if (!hasActiveAutoPosFor(baseFutSym, true)) {
          executeAutoTradeSignal(side, stratId, reason + ' · [50% ऑप्शन पूल]', isManualTest, Object.assign({}, metaObj, { forceInstrument: 'option', symOverride: baseFutSym }));
        }
        if (!hasActiveAutoPosFor(baseFutSym, false)) {
          executeAutoTradeSignal(side, stratId, reason + ' · [50% फ्यूचर्स पूल 25x]', isManualTest, Object.assign({}, metaObj, { forceInstrument: 'futures', symOverride: baseFutSym }));
        }
        return;
      }

      var targetSym = baseFutSym;
      var isOpt = false;
      var optMeta = null;
      var posSide = side;

      if (autoTrade.targetMode !== 'both_50_50' && autoTrade.targetMode !== 'cepe_under100' && autoTrade.targetMode !== 'atm_option' && autoTrade.targetMode !== 'futures') autoTrade.targetMode = 'both_50_50';
      var wantOption = (metaObj.forceInstrument === 'option') || (!metaObj.forceInstrument && (autoTrade.targetMode === 'cepe_under100' || autoTrade.targetMode === 'atm_option'));
      var useUnder100Opt = (metaObj.forceInstrument === 'option') || (autoTrade.targetMode === 'cepe_under100');

      if (wantOption) {
        if (hasActiveAutoPosFor(baseFutSym, true) && !isManualTest) return;
        var undPick = (baseFutSym === 'ETHUSD') ? 'ETH' : 'BTC';
        var optObj = useUnder100Opt ? findBestUnder100Option(side, undPick) : findAtmOptionContract(side);
        if (!optObj) {
          addAutoTradeLog('risk', '⚠ योग्य CE/PE नहीं मिला (' + undPick + ')', '$100 से नीचे योग्य ऑप्शन उपलब्ध नहीं');
          if (isManualTest) showSmartToast('$100 से नीचे योग्य CE/PE कॉन्ट्रैक्ट नहीं मिला');
          return;
        }
        var optSymCode = optObj.symbol || optObj.sym;
        optObj.sym = optSymCode;
        registerOptionSymbol(optSymCode, optObj);
        targetSym = optSymCode;
        isOpt = true;
        optMeta = optObj;
        posSide = 'long';
      } else {
        if (hasActiveAutoPosFor(baseFutSym, false) && !isManualTest) return;
        targetSym = baseFutSym;
        isOpt = false;
      }

      var exactMarginInr = getAutoTradePerStratMarginInr(isOpt);
      var allocNow = getDualPoolAllocation();

      var sObj = SYMBOLS[targetSym] || registerOptionSymbol(targetSym, optMeta) || SYMBOLS.BTCUSD;
      var refBars = (autoChart.sym === targetSym && autoChart.candles.length >= 5) ? autoChart.candles : (targetSym === currentSym ? candles : (autoScanBarsBySym[targetSym] || []));
      var entryPx = isOpt ? Number((optMeta.mark || sObj.price || 50).toFixed(sObj.dec || 1)) : Number((sObj.price || (refBars.length ? refBars[refBars.length - 1].close : sObj.seed)).toFixed(sObj.dec || 1));
      var entryTime = refBars.length ? refBars[refBars.length - 1].time : Math.floor(Date.now() / 1000);
      var sltp;
      if (isOpt) {
        sltp = {
          sl: Number(Math.max(0.2, entryPx * 0.62).toFixed(sObj.dec || 1)),
          tp: Number((entryPx * 3.0).toFixed(sObj.dec || 1)),
          risk: Math.max(0.5, entryPx * 0.38)
        };
      } else if (metaObj.exactSl && metaObj.exactTp && isFinite(metaObj.exactSl) && isFinite(metaObj.exactTp)) {
        sltp = {
          sl: Number(metaObj.exactSl.toFixed(sObj.dec || 1)),
          tp: Number(metaObj.exactTp.toFixed(sObj.dec || 1)),
          risk: Math.max(1, Math.abs(entryPx - metaObj.exactSl))
        };
      } else {
        sltp = computeIsolatedAutoSlTp(posSide, entryPx, targetSym, refBars, stratId);
      }

      /* Futures strictly max 25x · Option BUY strictly 1x */
      var lev = isOpt ? 1 : Math.max(1, Math.min(25, Number(autoTrade.futLeverage || autoTrade.leverage || 25)));
      var realLockedGuard = (typeof dsmBankState !== 'undefined' && dsmBankState.real) ? Math.max(0, Number(dsmBankState.real.lockedInr || 0)) : 0;
      var totalTradableWallet = allocNow.isRealLive
        ? Math.max(0, Number(((brokerState.wallet.available_usd || brokerState.wallet.balance_usd || 0) * USD_INR) - realLockedGuard))
        : (function() {
            var sn = (typeof getPortfolioSnapshot === 'function') ? getPortfolioSnapshot() : { autoAvailInr: exactMarginInr };
            return Math.max(0, Number(sn.autoAvailInr != null ? sn.autoAvailInr : sn.availInr) || 0);
          })();

      var poolCapInr = isOpt ? allocNow.optAvailInr : allocNow.futAvailInr;
      var availAt = Math.min(poolCapInr, totalTradableWallet);
      var useAtMargin = Math.min(exactMarginInr, availAt);
      var calc = calcLotsFor(entryPx, useAtMargin, lev, targetSym);

      /* SMART MINIMUM 1-LOT ENGINE: Fixes ₹500 accounts silently stalling at 0 lots! Never touches Locked Bank Vault! */
      if (calc.lots < 1 && autoTrade.smartMinLot !== false && totalTradableWallet > 0) {
        var minCheck = calcLotsFor(entryPx, totalTradableWallet, lev, targetSym);
        if (minCheck.lots >= 1) {
          useAtMargin = Math.min(totalTradableWallet, Math.ceil(minCheck.perLotTotalInr * 1.02));
          calc = calcLotsFor(entryPx, useAtMargin, lev, targetSym);
        }
      }

      if (!allocNow.isRealLive && calc.lots < 1 && typeof checkDemoWalletAutoReload === 'function' && checkDemoWalletAutoReload('ऑटो बॉट में लॉट कम पड़ने पर', targetSym, lev, 'auto')) {
        allocNow = getDualPoolAllocation();
        var sn2 = getPortfolioSnapshot();
        totalTradableWallet = Math.max(0, Number(sn2.autoAvailInr != null ? sn2.autoAvailInr : sn2.availInr) || 0);
        useAtMargin = Math.min(totalTradableWallet, Math.max(exactMarginInr, Math.ceil(calc.perLotTotalInr * 1.02)));
        calc = calcLotsFor(entryPx, useAtMargin, lev, targetSym);
      }
      if (calc.lots < 1) {
        autoTrade.lastStatusNote = '⛔ मार्जिन कम (' + targetSym + '): उपलब्ध सक्रिय फंड ₹' + Math.floor(totalTradableWallet) + ' · 1 लॉट लागत ₹' + Math.ceil(calc.perLotTotalInr) + ' (' + lev + 'x)';
        autoTrade.lastStatusLevel = 'err';
        addAutoTradeLog('risk', '⛔ कम मार्जिन (' + targetSym + ')', 'उपलब्ध ₹' + Math.floor(totalTradableWallet) + ' · 1 लॉट लागत ₹' + Math.ceil(calc.perLotTotalInr) + ' (' + lev + 'x)');
        if (autoTradeOpen) renderAutoTradePanel();
        return;
      }
      /* v60: सख्त ₹2,000 फ्यूचर्स गेट, अधिकतम 25x लेवरेज व शून्य SL/TP निषेध */
      lev = Math.min(25, Math.max(1, Number(lev) || 10));
      if (!isOpt) {
        var _liveTotFund = (typeof getTotalCapitalInr === 'function') ? Number(getTotalCapitalInr() || 0) : 0;
        if (_liveTotFund <= 2000 && !isManualTest) {
          autoTrade.lastStatusNote = '🔒 पूंजी ₹' + Math.round(_liveTotFund) + ' (₹2,000 तक केवल 5m ऑप्शंस चालू — फ्यूचर्स लॉक)';
          autoTrade.lastStatusLevel = 'warn';
          if (autoTradeOpen) renderAutoTradePanel();
          return;
        }
      }
      if (!isOpt) {
        var fullOrdLive = rbCalcRealDeltaOrder(totalTradableWallet, entryPx, lev, sObj, true);
        if (fullOrdLive && fullOrdLive.lots >= 1) {
          calc.lots = fullOrdLive.lots;
          calc.usedTotalInr = fullOrdLive.usedTotalInr;
          lev = fullOrdLive.lev;
        }
        if (!sltp || !isFinite(sltp.sl) || sltp.sl <= 0 || !isFinite(sltp.tp) || sltp.tp <= 0) {
          var _symBtc = (String(targetSym || '').indexOf('ETH') === -1);
          var _defRisk = _symBtc ? Math.max(200, entryPx * 0.0045) : Math.max(45, entryPx * 0.0085);
          var _slVal = (posSide === 'long') ? Math.max(0.1, entryPx - _defRisk) : (entryPx + _defRisk);
          var _tpVal = (posSide === 'long') ? (entryPx + _defRisk * 3.0) : Math.max(0.1, entryPx - _defRisk * 3.0);
          sltp = { sl: Number(_slVal.toFixed(sObj.dec || 1)), tp: Number(_tpVal.toFixed(sObj.dec || 1)), risk: _defRisk };
        }
      }
      autoTrade.lastStatusNote = (stratId === 'st1001' ? '⚡ सुपरट्रेंड फ्लिप' : '📐 डीएसएम एआई ट्रेंडलाइन') + ' (100% फंड): ' + targetSym + ' (' + calc.lots + ' लॉट · ' + lev + 'x)';
      autoTrade.lastStatusLevel = 'ok';
      exactMarginInr = Number(calc.usedTotalInr.toFixed(2));

      var autoPos = {
        id: 'APOS' + Date.now() + Math.floor(Math.random() * 999),
        symId: targetSym,
        isOpt: isOpt,
        optMeta: optMeta,
        side: posSide,
        entry: entryPx,
        entryTime: entryTime,
        sl: sltp.sl,
        tp: sltp.tp,
        initRisk: sltp.risk,
        marginInr: exactMarginInr,
        marginUsd: exactMarginInr / USD_INR,
        leverage: lev,
        lots: calc.lots,
        contractSize: sObj.contractSize,
        stratId: stratId || 'dsmautobot',
        signalTf: (metaObj && metaObj.signalTf) ? metaObj.signalTf : (isOpt ? (autoChart.tf || '5m') : '1h'),
        isPreMomentum: !!(reason && reason.indexOf('प्री-मोमेंटम') !== -1),
        peakGain: 0,
        basisReason: reason,
        autoTrail: !!autoTrade.autoTrail,
        trailMoves: 0,
        targetExtends: 0,
        openTs: Date.now()
      };

      autoTrade.positions.push(autoPos);
      autoTrade.focusAutoPosId = autoPos.id;
      autoTrade.tradesToday++;
      autoTrade.lastSignalBarTime = entryTime;
      if (!autoTrade.lastSignalBarByStrat) autoTrade.lastSignalBarByStrat = {};
      autoTrade.lastSignalBarByStrat[autoPos.stratId] = entryTime;
      saveAutoTradeState();

      addAutoTradeLog(posSide === 'long' ? 'buy' : 'sell',
        '🤖 DSMAUTOBOT ' + (isOpt ? (side === 'long' ? 'CE <$100 ▲' : 'PE <$100 ▼') : (posSide === 'long' ? 'LONG ▲' : 'SHORT ▼')) + ' ' + targetSym,
        'एंट्री $' + fmtPrice(entryPx, targetSym, false) + ' · ' + fmtInr(exactMarginInr) + ' (' + calc.lots + ' लॉट) · आधार: ' + reason);

      sendToBridgeWebhook({
        action: 'ENTRY', symbol: targetSym, side: posSide, entryPrice: entryPx,
        sl: sltp.sl, tp: sltp.tp, lots: calc.lots, marginInr: exactMarginInr,
        capitalPct: autoTrade.use25PctCapital ? autoTrade.capitalPct : 0,
        leverage: lev, strategy: stratId, reason: reason, timestamp: Date.now()
      });

      /* Automatically sync/open the Separate Auto-Trade Chart Window on this symbol (NEVER touching Manual Chart!) */
      if (isManualTest || autoChart.open) {
        openAutoChartWindowFor(targetSym, isOpt, optMeta);
      } else {
        autoChart.sym = targetSym;
        autoChart.isOpt = isOpt;
        autoChart.optMeta = optMeta;
      }

      syncAutoTradeChrome();
      if (autoTradeOpen) renderAutoTradePanel();
      if (walletOpen) renderWalletPanel();
      showSmartToast('🤖 अलग ऑटो चार्ट में ' + targetSym + ' (' + fmtInr(exactMarginInr) + ') ट्रेड लगा!');
    }

    function onAutoTradeMarketTick(px, isNewBar) {
      if (typeof window.dsmautospOnLiveTick === 'function') {
        window.dsmautospOnLiveTick(px, isNewBar);
      }
      return;
      autoTrade.lastScanMs = Date.now();
      syncAutoTradeChrome();
      if (!autoTrade.enabled) {
        autoTrade.lastStatusNote = '⏸ ऑटो-ट्रेड बंद है — ऊपर हरा "चालू करें" बटन दबाएं';
        autoTrade.lastStatusLevel = 'warn';
        if (autoTradeOpen && autoTradeTab === 'live') renderAutoTradePanel();
        return;
      }
      if (autoTrade.halted) {
        autoTrade.lastStatusNote = '🛑 रिस्क गार्ड रुकावट: ' + (autoTrade.haltReason || 'सीमा पूर्ण');
        autoTrade.lastStatusLevel = 'err';
        if (autoTradeOpen && autoTradeTab === 'live') renderAutoTradePanel();
        return;
      }

      var maxOpenCap = (autoTrade.targetMode === 'both_50_50') ? 4 : AT_STRAT_META.length;
      if (!autoTrade.lastSignalBarByStrat) autoTrade.lastSignalBarByStrat = {};
      var bySt = autoTrade.lastSignalBarByStrat;
      var sigs = detectAllAutoStrategySignals();

      if (!sigs.length) {
        var alLive = getDualPoolAllocation();
        var lockNow = isRealDeltaLiveNow() ? Number(dsmBankState.real.lockedInr || 0) : Number(dsmBankState.demo.lockedInr || 0);
        autoTrade.lastStatusNote = '🟢 24x7 स्कैन सक्रिय · सक्रिय फंड ₹' + Math.round(alLive.totalInr) + ' · 🏦 बैंक लॉक ₹' + Math.round(lockNow) + ' · प्रतीक्षा: सुपरट्रेंड क्रॉस या सेटअप';
        autoTrade.lastStatusLevel = 'ok';
      }

      for (var si = 0; si < sigs.length; si++) {
        var sig = sigs[si];
        var sigSym = sig.symOverride || autoChart.sym || currentSym || 'BTCUSD';
        var sigInst = sig.forceInstrument || (autoTrade.targetMode === 'futures' ? 'futures' : 'option');
        var sigTf = sig.signalTf || (sigInst === 'futures' ? (currentTf || '5m') : (autoChart.tf || '5m'));
        var tfSecSig = (TF_MAP[sigTf] ? TF_MAP[sigTf].sec : 300);
        var coolSecSig = sig.isStFlip ? tfSecSig : (tfSecSig * Math.max(1, autoTrade.cooldownBars || 1));
        var coolKey = sig.stratId + '_' + sigSym + '_' + sigInst + '_' + sigTf;

        /* Supertrend Flip-Reverse: close opposite open position on this symbol immediately on opposite BUY/SELL signal! */
        if (sig.isStFlip && autoTrade.stFlipReverse !== false) {
          var wantBase = sigSym.indexOf('ETH') !== -1 ? 'ETH' : 'BTC';
          for (var rp = autoTrade.positions.length - 1; rp >= 0; rp--) {
            var op = autoTrade.positions[rp];
            var opBase = (String(op.symId || '').indexOf('ETH') !== -1) ? 'ETH' : 'BTC';
            if (opBase === wantBase && !!op.isOpt === (sigInst === 'option')) {
              var opDir = op.isOpt ? (String(op.symId || '').indexOf('C-') === 0 ? 'long' : 'short') : op.side;
              if (opDir !== sig.side) {
                window.closeAutoTradeById(op.symId, op.id);
              }
            }
          }
        }

        if (autoTrade.positions.length >= maxOpenCap) break;
        if (sigInst === 'futures' && hasActiveAutoPosFor(sigSym, false)) continue;
        if (sigInst === 'option' && hasActiveAutoPosFor(sigSym, true)) continue;
        var lastSideKey = coolKey + '_side';
        var lastSigKey = coolKey + '_sig';
        var sigIdStr = (sig.origTime || sig.barTime) + '_' + sig.side + '_' + (sig.brickClosePx || sig.entryPx || 0);
        /* Never double-enter on the same Ghost/Confirmed brick or same direction without a genuine SuperTrend flip! */
        if (bySt[lastSigKey] === sigIdStr) continue;
        if (bySt[lastSideKey] === sig.side && Number(bySt[coolKey] || 0) >= (sig.origTime || sig.barTime)) continue;
        executeAutoTradeSignal(sig.side, sig.stratId, sig.reason, false, sig);
        bySt[coolKey] = (sig.origTime || sig.barTime);
        bySt[lastSideKey] = sig.side;
        bySt[lastSigKey] = sigIdStr;
        if (autoTrade.halted || autoTrade.positions.length >= maxOpenCap) break;
      }
      if (autoTradeOpen && autoTradeTab === 'live') renderAutoTradePanel();
    }

    /* 24-Hour Continuous Scanner & Live Timer Watchdog for Isolated Auto Chart */
    setInterval(function() {
      if (autoChart.open && autoChart.candles.length) renderAutoChartOverlays();
      if (!autoTrade.enabled || autoTrade.halted) return;
      if (!replayState.active) {
        var scanSym = autoChart.sym || currentSym;
        var px = (autoChart.livePx > 0) ? autoChart.livePx : (SYMBOLS[scanSym] ? SYMBOLS[scanSym].price : 0);
        if (px > 0) onAutoTradeMarketTick(px, false);
      }
    }, 2000);

    window.closeAutoTradeById = function(symId, posId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var idx = -1;
      for (var i = 0; i < autoTrade.positions.length; i++) {
        if (autoTrade.positions[i].id === posId) { idx = i; break; }
      }
      if (idx === -1) return;
      var pos = autoTrade.positions.splice(idx, 1)[0];
      var m = calcAutoPosMetrics(pos);

      var prevCur = currentSym;
      currentSym = pos.symId;
      settleClosedTradeToWallet({ type: pos.side === 'long' ? 'longpos' : 'shortpos', lots: pos.lots, leverage: pos.leverage, isAutoBot: true, isOpt: !!pos.isOpt, signalTf: pos.signalTf || (pos.isOpt ? 'MTF' : '1h'), basisReason: pos.basisReason || '', marginInr: pos.marginInr }, m, true);
      currentSym = prevCur;

      autoTrade.dailyPnlInr = Number((autoTrade.dailyPnlInr + m.pnlInr).toFixed(2));
      if (m.pnlInr >= 0) { autoTrade.winsToday++; autoTrade.consecLosses = 0; }
      else { autoTrade.lossesToday++; autoTrade.consecLosses++; }
      recordDailyWeeklyArchive(pos.stratId, m.pnlInr); var _bkNote = (typeof applyDsmBankAutoWithdrawOnClose === 'function') ? applyDsmBankAutoWithdrawOnClose(pos, m.pnlInr) : ''; if (_bkNote) addAutoTradeLog('buy', '🏦 DSM कम्पाउंडिंग बैंक', _bkNote); var _crNote = applyDsmCalculatorRuleOnClose(pos.marginInr, m.pnlInr, !!pos.isOpt); if (_crNote) addAutoTradeLog(m.pnlInr >= 0 ? 'buy' : 'risk', '🧮 कैलकुलेटर नियम अपडेट', _crNote);
      autoTrade.closedHistory.unshift({
        id: 'ACH' + Date.now(), date: getTodayDateKey(), tm: fmtIstClock(Date.now()),
        sym: pos.symId, side: pos.side === 'long' ? 'LONG' : 'SHORT',
        stratId: pos.stratId, basis: pos.basisReason,
        entry: pos.entry, exit: m.livePx, lots: pos.lots, marginInr: pos.marginInr,
        pnlInr: Number(m.pnlInr.toFixed(2)), pnlUsd: Number(m.pnlUsd.toFixed(2)), exitTag: 'MANUAL'
      });
      saveAutoTradeState();
      if (autoChart.open) renderAutoChartOverlays();
      if (walletOpen) renderWalletPanel();
      syncAutoTradeChrome();
      if (autoTradeOpen) renderAutoTradePanel();
      showSmartToast('ऑटो ट्रेड बंद: ' + pos.symId + ' · ' + fmtSignedInr(m.pnlInr));
    };

    window.focusAutoTradeOnChart = function(symId, posId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTrade.focusAutoPosId = posId || null;
      window.jumpToAutoTradeChart(symId, ev);
    };

    window.triggerAll5AutoTest = function(side, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      showSmartToast('🧹 पुरानी टेस्ट रणनीति हटा दी गई है');
      return;
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var sid = autoTrade.strategies.dsmautobot ? 'dsmautobot' : 'st1001';
      if (hasActiveAutoPosForStrat(sid)) {
        showSmartToast(getAtStratNameHi(sid) + ' में ऑटो ट्रेड पहले से चल रहा है');
        return;
      }
      executeAutoTradeSignal(side, sid, getAtStratNameHi(sid) + ' (1-टैप टेस्ट · ' + (side === 'long' ? 'CE/LONG ▲' : 'PE/SHORT ▼') + ')', true);
      showSmartToast('🧠 ' + getAtStratNameHi(sid) + ' ट्रेड चालू (' + fmtInr(getAutoTradePerStratMarginInr()) + ')');
    };

    window.resetDsmCompoundingPool = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTrade.compoundingCarryInr = 0;
      autoTrade.compoundingStreak = 0;
      autoTrade.futCompoundingCarryInr = 0;
      autoTrade.futCompoundingStreak = 0;
      saveAutoTradeState();
      if (autoTradeOpen) renderAutoTradePanel();
      showSmartToast('🔄 दोनों कंपाउंडिंग पूल रीसेट: ऑप्शन 2% और फ्यूचर्स 10% बेस पर');
    };

    window.jumpToAutoTradeChart = function(symId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var pos = null;
      for (var i = 0; i < autoTrade.positions.length; i++) {
        if (autoTrade.positions[i].symId === symId) { pos = autoTrade.positions[i]; break; }
      }
      openAutoChartWindowFor(symId, pos ? pos.isOpt : false, pos ? pos.optMeta : null);
    };

    /* ================= EMERGENCY KILL SWITCH (CLOSES ALL ISOLATED AUTO-TRADES ONLY · MANUAL SAFE!) ================= */
    window.triggerAutoKillSwitch = function(ev) {
      if (typeof window.dsmautospKillAll === 'function') window.dsmautospKillAll(ev);
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTrade.enabled = false;
      autoTrade.halted = true;
      autoTrade.haltReason = 'इमरजेंसी KILL SWITCH दबाया गया';

      var closedCount = 0;
      for (var i = autoTrade.positions.length - 1; i >= 0; i--) {
        var pos = autoTrade.positions.splice(i, 1)[0];
        var m = calcAutoPosMetrics(pos);
        var prevCur = currentSym;
        currentSym = pos.symId;
        settleClosedTradeToWallet({ type: pos.side === 'long' ? 'longpos' : 'shortpos', lots: pos.lots, leverage: pos.leverage, isAutoBot: true, isOpt: !!pos.isOpt, signalTf: pos.signalTf || (pos.isOpt ? 'MTF' : '1h'), basisReason: pos.basisReason || '', marginInr: pos.marginInr }, m, true);
        currentSym = prevCur;
        autoTrade.dailyPnlInr = Number((autoTrade.dailyPnlInr + m.pnlInr).toFixed(2));
        recordDailyWeeklyArchive(pos.stratId, m.pnlInr); var _bkNote = (typeof applyDsmBankAutoWithdrawOnClose === 'function') ? applyDsmBankAutoWithdrawOnClose(pos, m.pnlInr) : ''; if (_bkNote) addAutoTradeLog('buy', '🏦 DSM कम्पाउंडिंग बैंक', _bkNote); var _crNote = applyDsmCalculatorRuleOnClose(pos.marginInr, m.pnlInr, !!pos.isOpt); if (_crNote) addAutoTradeLog(m.pnlInr >= 0 ? 'buy' : 'risk', '🧮 कैलकुलेटर नियम अपडेट', _crNote);
        autoTrade.closedHistory.unshift({
          id: 'ACH' + Date.now() + i, date: getTodayDateKey(), tm: fmtIstClock(Date.now()),
          sym: pos.symId, side: pos.side === 'long' ? 'LONG' : 'SHORT',
          stratId: pos.stratId, basis: pos.basisReason,
          entry: pos.entry, exit: m.livePx, lots: pos.lots, marginInr: pos.marginInr,
          pnlInr: Number(m.pnlInr.toFixed(2)), pnlUsd: Number(m.pnlUsd.toFixed(2)), exitTag: 'KILL'
        });
        closedCount++;
      }

      sendToBridgeWebhook({ action: 'KILL_SWITCH', closedPositions: closedCount, timestamp: Date.now() });
      saveAutoTradeState();
      addAutoTradeLog('risk', '🛑 KILL SWITCH सक्रिय!', closedCount + ' ऑटो पोजीशन बंद की गईं (मैनुअल चार्ट सुरक्षित है)।');
      syncAutoTradeChrome();
      if (autoChart.open) renderAutoChartOverlays();
      if (walletOpen) renderWalletPanel();
      if (autoTradeOpen) renderAutoTradePanel();
      showSmartToast('🛑 KILL SWITCH: ' + closedCount + ' ऑटो पोजीशन बंद!');
      if (navigator.vibrate) { try { navigator.vibrate([40, 40, 40]); } catch (e) {} }
    };

    /* ================= LEFT-SIDE CRYSTAL-CLEAR AUTO-TRADE PANEL CONTROLS ================= */
    window.toggleAutoTradePanel = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTradeOpen = !autoTradeOpen;
      if (autoTradeOpen) {
        closeAllPopovers();
        if (walletOpen) closeWalletModal();
        if (optState.open) closeOptionChain();
        if (typeof calcOpen !== 'undefined' && calcOpen) closeCalcPanel();
        if (typeof newsOpen !== 'undefined' && newsOpen) closeNewsPanel();
        if (typeof brokerOpen !== 'undefined' && brokerOpen) closeBrokerPanel();
        closeDrawSettings();
        closeAutoStratPop();
        elAutoTradePanel.classList.toggle('patti-closed', !pattiOpen);
        elAutoTradeBackdrop.classList.add('open');
        renderAutoTradePanel();
      } else {
        elAutoTradeBackdrop.classList.remove('open');
      }
      syncAutoTradeChrome();
    };

    window.closeAutoTradePanel = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTradeOpen = false;
      elAutoTradeBackdrop.classList.remove('open');
      syncAutoTradeChrome();
    };

    window.setAutoTradeTab = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTradeTab = tab;
      ['live', 'patterns', 'rules', 'weekly', 'risk'].forEach(function(k) {
        var b = document.getElementById('atTab_' + k);
        if (b) b.classList.toggle('active', k === tab);
      });
      renderAutoTradePanel();
    };

    window.toggleAutoTradeEngine = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.dsmautospToggleMaster === 'function') {
        window.dsmautospToggleMaster(ev);
      }
      return;
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (autoTrade.halted) {
        autoTrade.halted = false;
        autoTrade.haltReason = '';
        autoTrade.consecLosses = 0;
        var rgCheck = checkAutoTradeRiskGuard();
        if (!rgCheck.ok) { showSmartToast('पहले रिस्क गार्ड रीसेट करें: ' + rgCheck.reason); return; }
      }
      autoTrade.enabled = !autoTrade.enabled;
      autoTrade.userExplicitStart = !!autoTrade.enabled;
      saveAutoTradeState();
      addAutoTradeLog(autoTrade.enabled ? 'buy' : 'risk',
        autoTrade.enabled ? '▶ 24x7 ऑटो-ट्रेड इंजन चालू हुआ' : '⏸ ऑटो-ट्रेड इंजन बंद किया गया',
        'सक्रिय स्ट्रेटेजी: ' + countActiveAtStrategies() + '/' + AT_STRAT_META.length + ' · मार्जिन: 25% (' + fmtInr(getAutoTradeMarginInr()) + ')');
      syncAutoTradeChrome();
      renderAutoTradePanel();
      showSmartToast(autoTrade.enabled ? '🤖 24x7 ऑटो-ट्रेड चालू हो गया!' : '⏸ ऑटो-ट्रेड बंद किया गया');
    };

    window.toggleAtStrategy = function(stId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTrade.strategies[stId] = !autoTrade.strategies[stId];
      if (countActiveAtStrategies() === 0) {
        autoTrade.strategies[stId] = true;
        showSmartToast('कम से कम 1 स्ट्रेटेजी चालू रहना आवश्यक है');
        return;
      }
      saveAutoTradeState();
      syncAutoTradeChrome();
      renderAutoTradePanel();
    };

    window.enableAll5AtStrategies = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTrade.strategies = { dsmautobot: true, st1001: true, opt2pct: true };
      saveAutoTradeState();
      syncAutoTradeChrome();
      renderAutoTradePanel();
      showSmartToast('तीनों रणनीतियाँ (ऑप्शन 2% + 100% शुद्ध लाभ सहित) चालू!');
    };

    window.enableOnlySt1001Strategy = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTrade.strategies = { dsmautobot: true, st1001: false };
      saveAutoTradeState();
      syncAutoTradeChrome();
      renderAutoTradePanel();
      showSmartToast('🧠 केवल DSMAUTOBOT प्रो (ऑपरेटर + <$100 CE/PE) चालू!');
    };

    window.setAtField = function(key, val, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (key === 'leverage' || key === 'futLeverage') val = Math.max(1, Math.min(25, Number(val) || 10));
      autoTrade[key] = val;
      saveAutoTradeState();
      syncAutoTradeChrome();
      renderAutoTradePanel();
    };

    window.onAtNumInput = function(key, val) {
      var num = Number(val);
      if (isFinite(num) && num >= 0) {
        autoTrade[key] = num;
        saveAutoTradeState();
        syncAutoTradeChrome();
      }
    };

    window.onAtTextInput = function(key, val) {
      autoTrade[key] = String(val || '').trim();
      saveAutoTradeState();
    };

    window.toggleAtBool = function(key, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTrade[key] = !autoTrade[key];
      saveAutoTradeState();
      syncAutoTradeChrome();
      renderAutoTradePanel();
    };

    window.resetAutoTradeRiskToday = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTrade.statsDate = getTodayDateKey();
      autoTrade.tradesToday = 0;
      autoTrade.winsToday = 0;
      autoTrade.lossesToday = 0;
      autoTrade.consecLosses = 0;
      autoTrade.dailyPnlInr = 0;
      autoTrade.halted = false;
      autoTrade.haltReason = '';
      autoTrade.lastSignalBarTime = 0;
      saveAutoTradeState();
      addAutoTradeLog('buy', '↻ दैनिक रिस्क गार्ड रीसेट', 'आज के सभी रिस्क काउंटर 0 पर रीसेट कर दिए गए।');
      syncAutoTradeChrome();
      renderAutoTradePanel();
      showSmartToast('✓ आज का रिस्क गार्ड रीसेट हो गया');
    };

    window.triggerManualAutoTest = function(side, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      showSmartToast('🧹 पुरानी टेस्ट रणनीति हटा दी गई है');
      return;
      if (ev && ev.stopPropagation) ev.stopPropagation();
      executeAutoTradeSignal(side, 'dsmautobot', 'DSMAUTOBOT प्रो (1-टैप टेस्ट)', true);
    };

    window.clearAutoTradeLogs = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTrade.logs = [];
      saveAutoTradeState();
      renderAutoTradePanel();
      showSmartToast('लॉग साफ़ कर दिए गए');
    };

    window.testBridgeConnection = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!autoTrade.bridgeUrl) { showSmartToast('पहले ब्रिज सर्वर URL दर्ज करें'); return; }
      var healthUrl = autoTrade.bridgeUrl.replace(/\/webhook\/?$/i, '') + '/health';
      autoTrade.bridgeStatus = 'checking';
      renderAutoTradePanel();
      fetch(healthUrl, { cache: 'no-store' }).then(function(r) {
        autoTrade.bridgeStatus = r.ok ? 'connected' : 'error';
        addAutoTradeLog(r.ok ? 'buy' : 'risk', r.ok ? '✓ ब्रिज सर्वर जुड़ा हुआ है' : '⚠ ब्रिज सर्वर त्रुटि', healthUrl);
        renderAutoTradePanel();
      }).catch(function() {
        autoTrade.bridgeStatus = 'offline';
        addAutoTradeLog('risk', '⚠ ब्रिज सर्वर नहीं मिला', 'ब्रिज सर्वर चालू करने के बाद पुनः जांचें।');
        renderAutoTradePanel();
      });
    };


    /* ================= v56 DSMAUTOBOT A-TO-Z ALL-BRAIN ENGINE + HINDI DECISION DIARY ================= */
    var opt2pctCfg = {
      coin: 'BTC',              /* 'BTC' (0.001 = 1000 lots/BTC) | 'ETH' (0.01 = 100 lots/ETH) */
      totalFundInr: 10000,      /* Total 100% Account Fund (INR) */
      prevNetProfitInr: 0,      /* 100% of Previous Net Profit carried into active trade */
      entryUsd: 10,             /* Default Option Entry Premium ($) */
      exitUsd: 35,              /* Default 250% Target Exit Premium ($) */
      usdRate: 85,              /* ₹85 per $1 */
      streak: 0,
      auto24x7: false,          /* 24x7 Live Options Execution Switch (NEVER runs in Replay!) */
      useRealWallet: false,     /* Sync Total Capital & Route Orders to Real Delta Exchange India VPS Bridge */
      sidePolicy: 'auto',       /* 'auto' (High conf = 2% 1-side, Else = 1%+1% both) | 'single2' | 'both11' */
      minPremUsd: 1,            /* Strictly $1 to <$100 strikes */
      maxPremUsd: 100,
      bookTargetPct: 250,       /* Book at 250% OR activate Trailing SL at 210% on strong momentum */
      trailLockPct: 210,        /* Initial Trailing SL lock once 250% is touched */
      timeStopMin: 18,          /* 15-20 min Time SL for 1-side trades to avoid theta decay */
      safetySlPct: 50,          /* 50% Safety SL for 1-side trades */
      newsPreMin: 5,            /* Enter 5 minutes before high-impact USA Macro News */
      momPreMin: 2,             /* Detect buildup 2-3 minutes before big breakout candle */
      diary: [],                /* Complete Hindi A-to-Z Entry/Exit Decision Journal */
      lastAction: 'डीएसएमऑटोबॉट ए टू ज़ेड दिमाग तैयार · सभी पैटर्न, सभी टाइमफ्रेम व रेंको री-चेक सक्रिय'
    };

    var opt2pctLive = {
      scanning: false,
      lastScanTs: 0,
      lastMtfFetchTs: 0,
      mtfCache: {},             /* { '1m':'तेज़ी', '3m':'तेज़ी', '5m':'मंदी', '15m':'तेज़ी', '30m':'तेज़ी', '1h':'तेज़ी', '4h':'तेज़ी' } */
      topCall: null,
      topPut: null,
      brainReport: null,        /* Full A-to-Z live analysis snapshot */
      momSignal: { dir: 'neutral', score: 0, reason: 'कैंडल व वॉल्यूम जांच जारी...' },
      newsSignal: { active: false, name: '--', secLeft: 999999 },
      openTrades: [],
      loopTimer: null
    };

    try {
      var savedOpt2 = JSON.parse(window.__dsmLS.getItem('dsm_opt2pct_cfg_v54') || 'null');
      if (savedOpt2 && typeof savedOpt2 === 'object') {
        Object.assign(opt2pctCfg, savedOpt2);
        if (!Array.isArray(opt2pctCfg.diary)) opt2pctCfg.diary = [];
      }
    } catch (e) {}

    function saveOpt2PctCfg() {
      try {
        if (opt2pctCfg.diary && opt2pctCfg.diary.length > 35) opt2pctCfg.diary.length = 35;
        window.__dsmLS.setItem('dsm_opt2pct_cfg_v54', JSON.stringify(opt2pctCfg));
      } catch (e) {}
    }

    function fmtHindiDayDateTimeIst(tsMs) {
      var d = new Date((tsMs || Date.now()) + 19800000);
      var days = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
      var months = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
      var dayName = days[d.getUTCDay()];
      var dd = d.getUTCDate();
      var mon = months[d.getUTCMonth()];
      var yr = d.getUTCFullYear();
      var hh = String(d.getUTCHours()).padStart(2, '0');
      var mm = String(d.getUTCMinutes()).padStart(2, '0');
      var ss = String(d.getUTCSeconds()).padStart(2, '0');
      return {
        dayDate: dayName + ', ' + dd + ' ' + mon + ' ' + yr,
        timeStr: hh + ':' + mm + ':' + ss + ' IST'
      };
    }

    function getOpt2PctEffectiveFundInr() {
      if (opt2pctCfg.useRealWallet && typeof isRealDeltaLiveNow === 'function' && isRealDeltaLiveNow()) {
        var realUsd = Number((brokerState && brokerState.wallet && brokerState.wallet.balance_usd) || 0);
        if (realUsd > 0) return Number((realUsd * (Number(opt2pctCfg.usdRate) || 85)).toFixed(2));
      }
      return Math.max(100, Number(opt2pctCfg.totalFundInr) || 10000);
    }

    function computeOpt2PctMetrics() {
      var fund = getOpt2PctEffectiveFundInr();
      var carry = Math.max(0, Number(opt2pctCfg.prevNetProfitInr) || 0);
      var entry = Math.max(0.1, Number(opt2pctCfg.entryUsd) || 10);
      var targetPct = Math.max(100, Number(opt2pctCfg.bookTargetPct) || 250);
      var exitP = Math.max(0.1, Number(opt2pctCfg.exitUsd) || Number((entry * (1 + targetPct / 100)).toFixed(2)));
      var rate = Math.max(50, Number(opt2pctCfg.usdRate) || 85);
      var cSize = (opt2pctCfg.coin === 'ETH') ? 0.01 : 0.001;
      var underPx = (opt2pctCfg.coin === 'ETH') ? (SYMBOLS.ETHUSD ? SYMBOLS.ETHUSD.price : 2500) : (SYMBOLS.BTCUSD ? SYMBOLS.BTCUSD.price : 90000);

      var base2Inr = Number((fund * 0.02).toFixed(2));
      var base1Inr = Number((fund * 0.01).toFixed(2));
      var activeMarginInr = Number((base2Inr + carry).toFixed(2));
      var perLegMarginInr = Number((activeMarginInr * 0.5).toFixed(2));
      var perLotCostInr = entry * cSize * rate;
      var lots = Math.max(1, Math.floor(activeMarginInr / Math.max(0.01, perLotCostInr)));
      var perLegLots = Math.max(1, Math.floor(perLegMarginInr / Math.max(0.01, perLotCostInr)));
      var usedMarginInr = Number((lots * perLotCostInr).toFixed(2));

      var gpPct = ((exitP - entry) / entry) * 100;
      var grossProfitInr = Number((lots * (exitP - entry) * cSize * rate).toFixed(2));

      var notionalInr = lots * cSize * underPx * rate;
      var entryPremInr = lots * entry * cSize * rate;
      var exitPremInr = lots * exitP * cSize * rate;
      var feeLeg1 = Math.min(notionalInr * 0.0001, entryPremInr * 0.035);
      var feeLeg2 = Math.min(notionalInr * 0.0001, exitPremInr * 0.035);
      var totalFeeGstInr = Number(((feeLeg1 + feeLeg2) * 1.18).toFixed(2));

      var netProfitInr = Number((grossProfitInr - totalFeeGstInr).toFixed(2));
      var npPct = usedMarginInr > 0 ? ((netProfitInr / usedMarginInr) * 100) : 0;

      var newTotalFundInr = Number(Math.max(0, fund + netProfitInr).toFixed(2));
      var ndtBase2Inr = Number((newTotalFundInr * 0.02).toFixed(2));
      var ndtMarginInr = Number((ndtBase2Inr + Math.max(0, netProfitInr)).toFixed(2));
      var ndtLots = Math.max(1, Math.floor(ndtMarginInr / Math.max(0.01, perLotCostInr)));

      var lossRemFundInr = Number(Math.max(0, fund - usedMarginInr).toFixed(2));
      var lossNext2Inr = Number((lossRemFundInr * 0.02).toFixed(2));

      return {
        fund: fund, carry: carry, entry: entry, exitP: exitP, rate: rate,
        base2Inr: base2Inr, base1Inr: base1Inr, activeMarginInr: activeMarginInr,
        perLegMarginInr: perLegMarginInr, usedMarginInr: usedMarginInr,
        lots: lots, perLegLots: perLegLots, gpPct: gpPct, grossProfitInr: grossProfitInr,
        totalFeeGstInr: totalFeeGstInr, netProfitInr: netProfitInr, npPct: npPct,
        newTotalFundInr: newTotalFundInr, ndtBase2Inr: ndtBase2Inr,
        ndtMarginInr: ndtMarginInr, ndtLots: ndtLots,
        lossRemFundInr: lossRemFundInr, lossNext2Inr: lossNext2Inr
      };
    }

    /* ================= A-TO-Z ALL-BRAIN ANALYZER (CANDLE + CHART + TRENDLINE + LIQ + OB + MTF + RENKO RE-CHECK) ================= */
    function detectCandlestickPatternHi(arr) {
      if (!arr || arr.length < 3) return { name: 'सामान्य प्राइस बार', dir: 'neutral', pts: 0 };
      var c0 = arr[arr.length - 1];
      var c1 = arr[arr.length - 2];
      var c2 = arr[arr.length - 3];
      var body0 = Math.abs(c0.close - c0.open);
      var rng0 = Math.max(0.0001, c0.high - c0.low);
      var upWick0 = c0.high - Math.max(c0.open, c0.close);
      var dnWick0 = Math.min(c0.open, c0.close) - c0.low;
      var body1 = Math.abs(c1.close - c1.open);

      /* Bullish / Bearish Marubozu */
      if (body0 >= rng0 * 0.78) {
        return c0.close > c0.open
          ? { name: 'बुलिश मारुबोज़ू (तेज़ खरीदारी कैंडल)', dir: 'call', pts: 22 }
          : { name: 'बियरिश मारुबोज़ू (तेज़ बिकवाली कैंडल)', dir: 'put', pts: 22 };
      }
      /* Bullish / Bearish Engulfing */
      if (c0.close > c0.open && c1.close < c1.open && c0.close >= c1.open && c0.open <= c1.close && body0 > body1) {
        return { name: 'बुलिश एंगल्फिंग पैटर्न', dir: 'call', pts: 24 };
      }
      if (c0.close < c0.open && c1.close > c1.open && c0.open >= c1.close && c0.close <= c1.open && body0 > body1) {
        return { name: 'बियरिश एंगल्फिंग पैटर्न', dir: 'put', pts: 24 };
      }
      /* Morning Star / Evening Star */
      if (c2.close < c2.open && body1 < Math.abs(c2.close - c2.open) * 0.45 && c0.close > c0.open && c0.close > (c2.open + c2.close) / 2) {
        return { name: 'मॉर्निंग स्टार रिवर्सल पैटर्न', dir: 'call', pts: 25 };
      }
      if (c2.close > c2.open && body1 < Math.abs(c2.close - c2.open) * 0.45 && c0.close < c0.open && c0.close < (c2.open + c2.close) / 2) {
        return { name: 'ईवनिंग स्टार रिवर्सल पैटर्न', dir: 'put', pts: 25 };
      }
      /* Hammer / Pin Bar & Shooting Star */
      if (dnWick0 >= body0 * 2.1 && upWick0 <= body0 * 0.6) {
        return { name: 'बुलिश हैमर / पिन बार (नीचे से खरीदारी)', dir: 'call', pts: 20 };
      }
      if (upWick0 >= body0 * 2.1 && dnWick0 <= body0 * 0.6) {
        return { name: 'शूटिंग स्टार / इनवर्टेड पिन बार (ऊपर से दबाव)', dir: 'put', pts: 20 };
      }
      /* Inside Bar Breakout */
      if (c1.high < c2.high && c1.low > c2.low) {
        if (c0.close > c1.high) return { name: 'इनसाइड बार ऊपर ब्रेकआउट', dir: 'call', pts: 19 };
        if (c0.close < c1.low) return { name: 'इनसाइड बार नीचे ब्रेकडाउन', dir: 'put', pts: 19 };
      }
      return { name: c0.close >= c0.open ? 'हरी प्राइस एक्शन कैंडल' : 'लाल प्राइस एक्शन कैंडल', dir: c0.close >= c0.open ? 'call' : 'put', pts: 8 };
    }

    function detectChartAndTrendlinePatternHi(arr) {
      if (!arr || arr.length < 24) return { chartPat: 'रेंज कंसोलिडेशन', tlStatus: 'सपोर्ट-रेजिस्टेंस जांच', liqOb: 'सामान्य ज़ोन', dir: 'neutral', pts: 0 };
      var n = arr.length;
      var last = arr[n - 1];
      var slice = arr.slice(n - 24);
      var hi1 = -Infinity, lo1 = Infinity, hi2 = -Infinity, lo2 = Infinity;
      for (var i = 0; i < 12; i++) {
        if (slice[i].high > hi1) hi1 = slice[i].high;
        if (slice[i].low < lo1) lo1 = slice[i].low;
      }
      for (var j = 12; j < 23; j++) {
        if (slice[j].high > hi2) hi2 = slice[j].high;
        if (slice[j].low < lo2) lo2 = slice[j].low;
      }
      var chartPat = 'प्राइस एक्शन चैनल';
      var dir = 'neutral';
      var pts = 0;

      /* Double Bottom / Double Top / Ascending & Descending Triangle / Flag */
      var tol = Math.max(1, last.close * 0.0018);
      if (Math.abs(lo1 - lo2) <= tol && last.close > (hi2 + lo2) * 0.5) {
        chartPat = 'डबल बॉटम (W पैटर्न) ब्रेकआउट';
        dir = 'call'; pts += 20;
      } else if (Math.abs(hi1 - hi2) <= tol && last.close < (hi2 + lo2) * 0.5) {
        chartPat = 'डबल टॉप (M पैटर्न) ब्रेकडाउन';
        dir = 'put'; pts += 20;
      } else if (Math.abs(hi1 - hi2) <= tol && lo2 > lo1 + tol && last.close >= hi2) {
        chartPat = 'असेंडिंग ट्रायंगल ऊपर ब्रेकआउट';
        dir = 'call'; pts += 22;
      } else if (Math.abs(lo1 - lo2) <= tol && hi2 < hi1 - tol && last.close <= lo2) {
        chartPat = 'डिसेंडिंग ट्रायंगल नीचे ब्रेकडाउन';
        dir = 'put'; pts += 22;
      } else if (hi2 < hi1 && lo2 > lo1) {
        chartPat = 'सिमेट्रिकल ट्रायंगल / बुल-बियर फ्लैग दबाव';
        pts += 12;
      }

      /* Trendline Slope & Breakout Check (Drawn Trendlines + Auto Swing Trendline) */
      var tlStatus = 'ऑटो ट्रेंडलाइन दिशा में';
      var slopeUp = (lo2 > lo1 && hi2 >= hi1);
      var slopeDn = (hi2 < hi1 && lo2 <= lo1);
      if (last.close > hi2) {
        tlStatus = 'रेजिस्टेंस ट्रेंडलाइन ऊपर ब्रेकआउट';
        if (dir === 'neutral') dir = 'call';
        pts += 16;
      } else if (last.close < lo2) {
        tlStatus = 'सपोर्ट ट्रेंडलाइन नीचे ब्रेकडाउन';
        if (dir === 'neutral') dir = 'put';
        pts += 16;
      } else if (slopeUp) {
        tlStatus = 'अप-ट्रेंडलाइन सपोर्ट पर मज़बूत';
        if (dir === 'neutral') dir = 'call';
        pts += 10;
      } else if (slopeDn) {
        tlStatus = 'डाउन-ट्रेंडलाइन दबाव में';
        if (dir === 'neutral') dir = 'put';
        pts += 10;
      }

      /* Liquidation Sweep + Order Block (OB) Detection */
      var liqOb = 'ऑर्डर ब्लॉक संतुलित';
      if (last.low < lo2 && last.close > lo2) {
        liqOb = 'नीचे का लिक्विडेशन स्वीप + बुलिश ऑर्डर ब्लॉक (OB) बाउंस';
        dir = 'call'; pts += 22;
      } else if (last.high > hi2 && last.close < hi2) {
        liqOb = 'ऊपर का लिक्विडेशन स्वीप + बियरिश ऑर्डर ब्लॉक (OB) रिजेक्शन';
        dir = 'put'; pts += 22;
      } else if (last.close > last.open && (last.close - last.open) > (hi2 - lo2) * 0.35) {
        liqOb = 'ताज़ा डिमांड ऑर्डर ब्लॉक (OB) सक्रिय';
        if (dir === 'neutral') dir = 'call';
        pts += 12;
      } else if (last.close < last.open && (last.open - last.close) > (hi2 - lo2) * 0.35) {
        liqOb = 'ताज़ा सप्लाई ऑर्डर ब्लॉक (OB) सक्रिय';
        if (dir === 'neutral') dir = 'put';
        pts += 12;
      }

      return { chartPat: chartPat, tlStatus: tlStatus, liqOb: liqOb, dir: dir, pts: pts };
    }

    function computeRenkoRecheckDirectionHi(arr) {
      if (!arr || arr.length < 15) return { dir: 'neutral', text: 'रेंको बॉक्स गणना जारी', aligned: false };
      var atr = 0;
      for (var i = arr.length - 14; i < arr.length; i++) {
        var tr = Math.max(arr[i].high - arr[i].low, Math.abs(arr[i].high - arr[i - 1].close), Math.abs(arr[i].low - arr[i - 1].close));
        atr += tr;
      }
      var box = Math.max(0.5, atr / 14);
      var brickClose = arr[arr.length - 15].close;
      var bricks = [];
      for (var k = arr.length - 14; k < arr.length; k++) {
        var c = arr[k].close;
        while (c - brickClose >= box) {
          brickClose += box;
          bricks.push('up');
        }
        while (brickClose - c >= box) {
          brickClose -= box;
          bricks.push('dn');
        }
      }
      if (!bricks.length) return { dir: 'neutral', text: 'रेंको बॉक्स कंसोलिडेशन', aligned: false };
      var lastB = bricks[bricks.length - 1];
      var streak = 1;
      for (var s = bricks.length - 2; s >= 0; s--) {
        if (bricks[s] === lastB) streak++; else break;
      }
      return lastB === 'up'
        ? { dir: 'call', text: 'रेंको हरी ईंट (' + streak + ' लगातार ऊपर — तेज़ी पुष्ट)', aligned: true }
        : { dir: 'put',  text: 'रेंको लाल ईंट (' + streak + ' लगातार नीचे — मंदी पुष्ट)', aligned: true };
    }

    function refreshAllTimeframesTrendCacheV56() {
      if (Date.now() - opt2pctLive.lastMtfFetchTs < 25000) return;
      opt2pctLive.lastMtfFetchTs = Date.now();
      var binSym = (opt2pctCfg.coin === 'ETH') ? 'ETHUSDT' : 'BTCUSDT';
      var tfs = ['1m', '3m', '5m', '15m', '30m', '1h', '4h'];
      tfs.forEach(function(tf) {
        fetch('https://api.binance.com/api/v3/klines?symbol=' + binSym + '&interval=' + tf + '&limit=12')
          .then(function(r) { return r.json(); })
          .then(function(rows) {
            if (!Array.isArray(rows) || rows.length < 5) return;
            var firstO = Number(rows[0][1]);
            var lastC = Number(rows[rows.length - 1][4]);
            var emaSum = 0;
            for (var i = rows.length - 5; i < rows.length; i++) emaSum += Number(rows[i][4]);
            var avg5 = emaSum / 5;
            opt2pctLive.mtfCache[tf] = (lastC >= avg5 && lastC >= firstO) ? 'तेज़ी' : ((lastC < avg5 && lastC < firstO) ? 'मंदी' : 'साइडवेज़');
          })
          .catch(function() {});
      });
    }

    function buildFullBrainAnalysisV56() {
      refreshAllTimeframesTrendCacheV56();
      var arr = candles || [];
      var cPat = detectCandlestickPatternHi(arr);
      var gPat = detectChartAndTrendlinePatternHi(arr);
      var renkoChk = computeRenkoRecheckDirectionHi(arr);
      var nw = checkUsaNewsPreWindowV55();

      /* Volume & Momentum Buildup (2-3 min before big candle) */
      var volTxt = 'सामान्य वॉल्यूम';
      var momPts = 0;
      var momDir = 'neutral';
      if (arr.length >= 12) {
        var avgV = 0, avgR = 0;
        for (var i = arr.length - 11; i < arr.length - 1; i++) {
          avgV += Number(arr[i].volume || 0);
          avgR += Math.max(0.0001, arr[i].high - arr[i].low);
        }
        avgV = Math.max(1, avgV / 10);
        avgR /= 10;
        var last = arr[arr.length - 1];
        var prev = arr[arr.length - 2];
        var vRatio = Number(last.volume || 0) / avgV;
        var squeeze = (prev.high - prev.low) < avgR * 0.72;
        if (vRatio >= 1.35) {
          volTxt = 'तेज़ वॉल्यूम उछाल (' + vRatio.toFixed(1) + 'x औसत से अधिक)';
          momPts += 24;
          momDir = last.close >= last.open ? 'call' : 'put';
        } else if (squeeze) {
          volTxt = 'कैंडल सिमटाव + मोमेंटम विस्फोट तैयारी';
          momPts += 16;
          momDir = last.close >= last.open ? 'call' : 'put';
        }
      }

      /* Order Book Pressure */
      var symKey = (opt2pctCfg.coin === 'ETH') ? 'ETHUSD' : 'BTCUSD';
      var ob = (typeof dsmOrderFlow !== 'undefined' && dsmOrderFlow.book) ? dsmOrderFlow.book[symKey] : null;
      var obTxt = 'ऑर्डर बुक संतुलित';
      if (ob && isFinite(ob.bidPct)) {
        if (ob.bidPct >= 57) { obTxt = 'ऑर्डर बुक खरीदार दबाव (' + Math.round(ob.bidPct) + '% बायर)'; momPts += 14; if (momDir === 'neutral') momDir = 'call'; }
        else if (ob.bidPct <= 43) { obTxt = 'ऑर्डर बुक विक्रेता दबाव (' + Math.round(100 - ob.bidPct) + '% सेलर)'; momPts += 14; if (momDir === 'neutral') momDir = 'put'; }
      }

      /* Multi-Timeframe Summary (1m to 4h) */
      var mtfKeys = ['1m', '3m', '5m', '10m', '15m', '30m', '1h', '4h'];
      var bullCnt = 0, bearCnt = 0, mtfParts = [];
      for (var k = 0; k < mtfKeys.length; k++) {
        var tf = mtfKeys[k];
        var st = opt2pctLive.mtfCache[tf] || (tf === currentTf && arr.length > 2 ? (arr[arr.length - 1].close >= arr[arr.length - 2].close ? 'तेज़ी' : 'मंदी') : 'जांच');
        if (st === 'तेज़ी') bullCnt++;
        if (st === 'मंदी') bearCnt++;
        mtfParts.push(tf + ':' + st);
      }
      var mtfDir = bullCnt > bearCnt ? 'call' : (bearCnt > bullCnt ? 'put' : 'neutral');
      var mtfSummary = 'तेज़ी ' + bullCnt + ' / मंदी ' + bearCnt + ' (' + mtfParts.join(', ') + ')';

      /* Vote Tally: Whichever setup forms first with strong alignment triggers! */
      var callScore = 0, putScore = 0;
      if (cPat.dir === 'call') callScore += cPat.pts;
      if (cPat.dir === 'put')  putScore += cPat.pts;
      if (gPat.dir === 'call') callScore += gPat.pts;
      if (gPat.dir === 'put')  putScore += gPat.pts;
      if (renkoChk.dir === 'call') callScore += 18;
      if (renkoChk.dir === 'put')  putScore += 18;
      if (momDir === 'call') callScore += momPts;
      if (momDir === 'put')  putScore += momPts;
      if (mtfDir === 'call') callScore += 16;
      if (mtfDir === 'put')  putScore += 16;

      var finalDir = 'neutral';
      var topScore = Math.max(callScore, putScore);
      if (callScore >= 62 && callScore > putScore + 8) finalDir = 'call';
      else if (putScore >= 62 && putScore > callScore + 8) finalDir = 'put';

      /* Identify First Triggering Catalyst */
      var firstTrigger = 'मल्टी-कन्फर्मेशन प्राइस एक्शन';
      if (nw.active) firstTrigger = 'यूएसए न्यूज़ डेटा (5 मिनट पहले)';
      else if (momPts >= 20) firstTrigger = 'मोमेंटम विस्फोट (2-3 मिनट पहले)';
      else if (gPat.liqOb.indexOf('लिक्विडेशन') !== -1) firstTrigger = gPat.liqOb;
      else if (cPat.pts >= 20) firstTrigger = cPat.name;
      else if (gPat.pts >= 18) firstTrigger = gPat.chartPat;

      var report = {
        dir: finalDir,
        score: Math.min(100, topScore),
        callScore: callScore,
        putScore: putScore,
        firstTrigger: firstTrigger,
        candlePattern: cPat.name,
        chartPattern: gPat.chartPat,
        trendlineStatus: gPat.tlStatus,
        liqObStatus: gPat.liqOb,
        volumeStatus: volTxt + ' · ' + obTxt,
        mtfSummary: mtfSummary,
        renkoRecheck: renkoChk.text,
        newsStatus: nw.active ? ('सक्रिय (' + nw.name + ')') : nw.name
      };
      opt2pctLive.brainReport = report;
      opt2pctLive.momSignal = { dir: finalDir, score: report.score, reason: firstTrigger };
      opt2pctLive.newsSignal = nw;
      return report;
    }

    function detectPreMomentumSignalV55() {
      var rep = buildFullBrainAnalysisV56();
      return { dir: rep.dir, score: rep.score, reason: rep.firstTrigger };
    }

    function checkUsaNewsPreWindowV55() {
      try {
        if (typeof getUpcomingUsaEvents === 'function') {
          var evs = getUpcomingUsaEvents();
          if (evs && evs.length) {
            var nxt = evs[0];
            var secLeft = Math.floor((nxt.ts - Date.now()) / 1000);
            var preSec = Math.max(60, (Number(opt2pctCfg.newsPreMin) || 5) * 60);
            var active = (secLeft > 0 && secLeft <= preSec);
            return { active: active, name: nxt.hindiName || nxt.title || 'यूएसए न्यूज़', secLeft: secLeft };
          }
        }
      } catch (e) {}
      return { active: false, name: 'कोई नजदीकी डेटा नहीं', secLeft: 999999 };
    }

    /* Live Delta Exchange India Option Chain Scanner ($1 to <$100 Most Active Strikes) */
    window.scanActiveOptionsUnder100 = function(manualToast, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (opt2pctLive.scanning) return;
      opt2pctLive.scanning = true;
      var und = (opt2pctCfg.coin === 'ETH') ? 'ETH' : 'BTC';
      var minP = Math.max(0.5, Number(opt2pctCfg.minPremUsd) || 1);
      var maxP = Math.max(minP + 1, Number(opt2pctCfg.maxPremUsd) || 100);
      var url = 'https://api.india.delta.exchange/v2/tickers?contract_types=call_options,put_options&underlying_asset_symbols=' + und;

      fetch(url).then(function(r) { return r.json(); }).then(function(j) {
        opt2pctLive.scanning = false;
        opt2pctLive.lastScanTs = Date.now();
        var arr = (j && Array.isArray(j.result)) ? j.result : [];
        var bestC = null, bestP = null;
        for (var i = 0; i < arr.length; i++) {
          var it = arr[i];
          var sym = String(it.symbol || '');
          var mark = Number(it.mark_price || it.close || 0);
          if (!isFinite(mark) || mark < minP || mark >= maxP) continue;
          var bid = Number((it.quotes && it.quotes.best_bid) || mark * 0.97);
          var ask = Number((it.quotes && it.quotes.best_ask) || mark * 1.03);
          var spreadPct = (ask > 0 && bid > 0) ? (((ask - bid) / ask) * 100) : 99;
          if (spreadPct > 28) continue;
          var vol = Number(it.volume || it.turnover || 0);
          var oi = Number(it.oi_value_usd || it.oi || 0);
          var chg = Math.abs(Number(it.mark_change_24h || 0));
          var score = (vol * 1.8) + (oi * 0.002) + (chg * 12) - (spreadPct * 5);
          var row = {
            symbol: sym,
            strike: Number(it.strike_price || 0),
            mark: Number(mark.toFixed(2)),
            bid: Number(bid.toFixed(2)),
            ask: Number(ask.toFixed(2)),
            vol: Math.round(vol),
            oi: Math.round(oi),
            spreadPct: Number(spreadPct.toFixed(1)),
            score: score
          };
          if (sym.indexOf('C-') === 0) {
            if (!bestC || row.score > bestC.score) bestC = row;
          } else if (sym.indexOf('P-') === 0) {
            if (!bestP || row.score > bestP.score) bestP = row;
          }
        }
        opt2pctLive.topCall = bestC;
        opt2pctLive.topPut = bestP;
        if (bestC && !opt2pctLive.openTrades.length) {
          opt2pctCfg.entryUsd = bestC.mark;
          opt2pctCfg.exitUsd = Number((bestC.mark * (1 + (opt2pctCfg.bookTargetPct || 250) / 100)).toFixed(2));
        }
        for (var k = 0; k < opt2pctLive.openTrades.length; k++) {
          var tr = opt2pctLive.openTrades[k];
          for (var q = 0; q < arr.length; q++) {
            if (arr[q].symbol === tr.symbol) {
              var mNow = Number(arr[q].mark_price || arr[q].close || tr.curUsd);
              if (isFinite(mNow) && mNow > 0) tr.curUsd = Number(mNow.toFixed(2));
              break;
            }
          }
        }
        evaluateOpenOpt2PctTradesV55();
        if (manualToast) {
          showSmartToast('🔍 सक्रिय स्ट्राइक मिले: ' + (bestC ? bestC.symbol + ' ($' + bestC.mark + ')' : '--') + ' | ' + (bestP ? bestP.symbol + ' ($' + bestP.mark + ')' : '--'));
        }
        if (autoTradeOpen && autoTradeTab === 'rules') renderAutoTradePanel();
      }).catch(function() {
        opt2pctLive.scanning = false;
        if (manualToast) showSmartToast('ऑप्शन चेन स्कैन में नेटवर्क देरी — पुनः प्रयास करें');
      });
    };

    /* Execute Entry & Write Complete Hindi A-to-Z Journal Entry */
    window.executeOpt2PctEntryV55 = function(forceMode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      showSmartToast('🧹 सभी पुरानी रणनीतियाँ हटा दी गई हैं — 2% नियम अभी केवल कैलकुलेटर में है');
      return;
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof replay !== 'undefined' && replay && replay.active) {
        showSmartToast('रीप्ले मोड में डीएसएमऑटोबॉट ऑप्शन ट्रेड नहीं लगाएगा');
        return;
      }
      var m = computeOpt2PctMetrics();
      var brain = buildFullBrainAnalysisV56();
      var mode = forceMode || opt2pctCfg.sidePolicy || 'auto';
      if (mode === 'auto') {
        mode = (brain.score >= 76 && brain.dir !== 'neutral') ? 'single2' : 'both11';
      }

      var legs = [];
      var cPick = opt2pctLive.topCall || { symbol: 'C-' + opt2pctCfg.coin + '-ACTIVE', mark: m.entry, strike: 0 };
      var pPick = opt2pctLive.topPut || { symbol: 'P-' + opt2pctCfg.coin + '-ACTIVE', mark: m.entry, strike: 0 };

      if (mode === 'both11') {
        legs.push({ side: 'call', pick: cPick, marginInr: m.perLegMarginInr, lots: m.perLegLots, mode: 'both11', pctLabel: '1%' });
        legs.push({ side: 'put',  pick: pPick, marginInr: m.perLegMarginInr, lots: m.perLegLots, mode: 'both11', pctLabel: '1%' });
      } else {
        var useDir = (brain.dir === 'put') ? 'put' : 'call';
        legs.push({ side: useDir, pick: useDir === 'put' ? pPick : cPick, marginInr: m.activeMarginInr, lots: m.lots, mode: 'single2', pctLabel: '2%' });
      }

      var routeReal = false; /* v85 Strict Lock: Real Delta orders come ONLY from 24x7 Mumbai VPS DSMAUTOSP! */
      var dtInfo = fmtHindiDayDateTimeIst(Date.now());

      legs.forEach(function(lg) {
        var tr = {
          id: 'OPT56_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          symbol: lg.pick.symbol,
          side: lg.side,
          mode: lg.mode,
          entryUsd: lg.pick.mark,
          curUsd: lg.pick.mark,
          peakPct: 0,
          trailSlPct: null,
          lots: lg.lots,
          marginInr: lg.marginInr,
          openedAt: Date.now(),
          isReal: routeReal
        };
        opt2pctLive.openTrades.push(tr);

        /* Record A-to-Z Hindi Decision Diary Entry */
        opt2pctCfg.diary.unshift({
          id: tr.id,
          status: 'चालू (OPEN)',
          dayDate: dtInfo.dayDate,
          timeStr: dtInfo.timeStr,
          coin: opt2pctCfg.coin,
          symbol: tr.symbol,
          sideHi: lg.side === 'call' ? 'कॉल (CALL)' : 'पुट (PUT)',
          capRuleHi: lg.pctLabel + ' पूंजी (₹' + Math.round(lg.marginInr) + ')',
          entryUsd: tr.entryUsd,
          lots: tr.lots,
          score: brain.score,
          firstTrigger: brain.firstTrigger,
          candlePattern: brain.candlePattern,
          chartPattern: brain.chartPattern,
          trendlineStatus: brain.trendlineStatus,
          liqObStatus: brain.liqObStatus,
          volumeStatus: brain.volumeStatus,
          mtfSummary: brain.mtfSummary,
          renkoRecheck: brain.renkoRecheck,
          newsStatus: brain.newsStatus,
          walletMode: routeReal ? 'रियल डेल्टा वॉलेट' : 'डेमो चार्ट वॉलेट',
          exitSummary: 'ट्रेड सक्रिय है — 250% लक्ष्य या 210% ट्रेलिंग SL की निगरानी जारी'
        });

        if (routeReal && typeof brokerFetch === 'function') {
          brokerFetch('/api/delta/order', 'POST', {
            symbol: tr.symbol,
            side: 'buy',
            order_type: 'market_order',
            size: tr.lots
          }).catch(function() {});
        }
      });

      opt2pctCfg.lastAction = (mode === 'both11' ? 'दोनों तरफ (1% कॉल + 1% पुट) एंट्री लगी' : '1 दिशा (2% कन्फर्म) एंट्री लगी') + ' · कारण: ' + brain.firstTrigger;
      saveOpt2PctCfg();
      renderAutoTradePanel();
      showSmartToast(opt2pctCfg.lastAction);
    };

    /* 3-Tier Stop Loss + 250% Booking OR 210% Trailing Stop Loss Manager */
    function evaluateOpenOpt2PctTradesV55() {
      if (!opt2pctLive.openTrades.length) return;
      var brain = buildFullBrainAnalysisV56();
      var bookPct = Math.max(150, Number(opt2pctCfg.bookTargetPct) || 250);
      var trailLock = Math.max(100, Number(opt2pctCfg.trailLockPct) || 210);
      var timeLimMs = Math.max(5, Number(opt2pctCfg.timeStopMin) || 18) * 60000;
      var safeSl = Math.max(20, Number(opt2pctCfg.safetySlPct) || 50);

      for (var i = opt2pctLive.openTrades.length - 1; i >= 0; i--) {
        var tr = opt2pctLive.openTrades[i];
        var roiPct = tr.entryUsd > 0 ? (((tr.curUsd - tr.entryUsd) / tr.entryUsd) * 100) : 0;
        if (roiPct > tr.peakPct) tr.peakPct = roiPct;

        var exitReason = null;
        if (roiPct >= bookPct) {
          if (brain.score >= 70) {
            var newTrail = Math.max(trailLock, Number((roiPct - 40).toFixed(1)));
            if (tr.trailSlPct === null || newTrail > tr.trailSlPct) tr.trailSlPct = newTrail;
          } else {
            exitReason = '250% लक्ष्य पूरा — मुनाफा बुक';
          }
        }
        if (!exitReason && tr.trailSlPct !== null && roiPct <= tr.trailSlPct) {
          exitReason = 'ट्रेलिंग स्टॉपलॉस (' + tr.trailSlPct + '%) हिट — मुनाफा सुरक्षित';
        }
        if (!exitReason && tr.mode === 'single2') {
          if (roiPct <= -safeSl) exitReason = '50% सुरक्षा स्टॉपलॉस (आधी पूंजी सुरक्षित)';
          else if ((Date.now() - tr.openedAt) >= timeLimMs && roiPct < 35) exitReason = 'समय स्टॉपलॉस (' + opt2pctCfg.timeStopMin + ' मिनट — प्रीमियम बचाव)';
        }
        if (!exitReason && tr.mode === 'both11' && roiPct <= -95) {
          exitReason = '1% सीमा पूर्ण (नियम 1)';
        }

        if (exitReason) {
          if (tr.isReal && typeof brokerFetch === 'function') {
            brokerFetch('/api/delta/order', 'POST', {
              symbol: tr.symbol,
              side: 'sell',
              order_type: 'market_order',
              size: tr.lots,
              reduce_only: true
            }).catch(function() {});
          }
          var pnlInr = Number((tr.marginInr * (roiPct / 100)).toFixed(2));
          if (pnlInr > 0) {
            opt2pctCfg.totalFundInr = Number((opt2pctCfg.totalFundInr + pnlInr).toFixed(2));
            opt2pctCfg.prevNetProfitInr = pnlInr;
            opt2pctCfg.streak = (opt2pctCfg.streak || 0) + 1;
          } else {
            opt2pctCfg.totalFundInr = Number(Math.max(0, opt2pctCfg.totalFundInr + pnlInr).toFixed(2));
            if (roiPct <= -90) {
              opt2pctCfg.prevNetProfitInr = 0;
              opt2pctCfg.streak = 0;
            }
          }

          /* Update Hindi Decision Diary Entry with Final Exit Details */
          var exDt = fmtHindiDayDateTimeIst(Date.now());
          for (var dIdx = 0; dIdx < opt2pctCfg.diary.length; dIdx++) {
            if (opt2pctCfg.diary[dIdx].id === tr.id) {
              opt2pctCfg.diary[dIdx].status = pnlInr >= 0 ? 'लाभ बुक (WIN)' : 'बंद (EXIT)';
              opt2pctCfg.diary[dIdx].exitSummary = exDt.timeStr + ' पर बंद · कारण: ' + exitReason + ' · परिणाम: ' + (pnlInr >= 0 ? '+₹' : '-₹') + Math.abs(Math.round(pnlInr)) + ' (' + (roiPct >= 0 ? '+' : '') + roiPct.toFixed(1) + '%)';
              break;
            }
          }

          opt2pctCfg.lastAction = tr.symbol + ' बंद: ' + exitReason + ' (' + (pnlInr >= 0 ? '+₹' : '-₹') + Math.abs(Math.round(pnlInr)) + ')';
          opt2pctLive.openTrades.splice(i, 1);
          saveOpt2PctCfg();
          showSmartToast(opt2pctCfg.lastAction);
        }
      }
    }

    function runOpt2Pct24x7CycleV55() {
      opt2pctCfg.auto24x7 = false;
      return;
      if (typeof replay !== 'undefined' && replay && replay.active) return;
      var brain = buildFullBrainAnalysisV56();
      if (!opt2pctCfg.auto24x7) return;
      if (Date.now() - opt2pctLive.lastScanTs > 18000) {
        window.scanActiveOptionsUnder100(false);
      }
      if (!opt2pctLive.openTrades.length) {
        if (opt2pctLive.newsSignal && opt2pctLive.newsSignal.active) {
          window.executeOpt2PctEntryV55(opt2pctCfg.sidePolicy === 'single2' ? 'single2' : 'both11');
        } else if (brain.score >= 65 && brain.dir !== 'neutral') {
          window.executeOpt2PctEntryV55(opt2pctCfg.sidePolicy);
        }
      } else {
        evaluateOpenOpt2PctTradesV55();
      }
    }
    /* v62: पुरानी 24x7 ऑप्शन रणनीति लूप हटाई गई (2% नियम केवल कैलकुलेटर में सुरक्षित है) */
    opt2pctCfg.auto24x7 = false;

    window.clearOpt2PctDiary = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      opt2pctCfg.diary = [];
      saveOpt2PctCfg();
      renderAutoTradePanel();
      showSmartToast('हिंदी निर्णय डायरी साफ कर दी गई');
    };

    window.onOpt2PctInput = function(field, val) {
      if (field === 'coin') {
        opt2pctCfg.coin = (val === 'ETH') ? 'ETH' : 'BTC';
      } else if (field === 'sidePolicy') {
        opt2pctCfg.sidePolicy = val;
      } else {
        var n = parseFloat(val);
        if (isFinite(n) && n >= 0) opt2pctCfg[field] = n;
      }
      saveOpt2PctCfg();
      renderAutoTradePanel();
    };

    window.toggleOpt2PctBool = function(field, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      opt2pctCfg[field] = !opt2pctCfg[field];
      saveOpt2PctCfg();
      renderAutoTradePanel();
      if (field === 'auto24x7' && opt2pctCfg.auto24x7) {
        window.scanActiveOptionsUnder100(true);
      }
    };

    window.applyOpt2PctRule2Win = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var m = computeOpt2PctMetrics();
      opt2pctCfg.totalFundInr = m.newTotalFundInr;
      opt2pctCfg.prevNetProfitInr = Math.max(0, m.netProfitInr);
      opt2pctCfg.streak = (opt2pctCfg.streak || 0) + 1;
      opt2pctCfg.lastAction = 'नियम 2 (250% लाभ): +₹' + Math.round(m.netProfitInr) + ' शुद्ध लाभ जुड़ा · अगला ट्रेड 2% + 100% शुद्ध लाभ से कम्पाउंड होगा';
      autoTrade.compoundingCarryInr = opt2pctCfg.prevNetProfitInr;
      autoTrade.compoundingStreak = opt2pctCfg.streak;
      saveOpt2PctCfg();
      saveAutoTradeState();
      renderAutoTradePanel();
      showSmartToast('नियम 2 लागू: नया फंड ₹' + Math.round(opt2pctCfg.totalFundInr) + ' (कम्पाउंडिंग चालू)');
    };

    window.applyOpt2PctRule1Loss = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var m = computeOpt2PctMetrics();
      opt2pctCfg.totalFundInr = m.lossRemFundInr;
      opt2pctCfg.prevNetProfitInr = 0;
      opt2pctCfg.streak = 0;
      opt2pctCfg.lastAction = 'नियम 1 (100% नुकसान): डी-कम्पाउंडिंग चालू · अगला ट्रेड बचे फंड के केवल 2% (₹' + Math.round(m.lossNext2Inr) + ') से होगा';
      autoTrade.compoundingCarryInr = 0;
      autoTrade.compoundingStreak = 0;
      saveOpt2PctCfg();
      saveAutoTradeState();
      renderAutoTradePanel();
      showSmartToast('नियम 1 लागू: वापस 2% आधार फंड (₹' + Math.round(m.lossNext2Inr) + ') पर रीसेट');
    };

    window.lockOpt2PctOnlyOptionsMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoTrade.targetMode = 'cepe_under100';
      autoTrade.strategies.opt2pct = true;
      autoTrade.useCalcRules = true;
      autoTrade.calcBaseRiskPct = 2;
      saveAutoTradeState();
      syncAutoTradeChrome();
      renderAutoTradePanel();
      showSmartToast('केवल ऑप्शंस ($1-$100) + 2% पूंजी नियम लॉक हो गया');
    };

    function buildOpt2PctCardHtml() {
      var m = computeOpt2PctMetrics();
      var brain = buildFullBrainAnalysisV56();
      var isOptLocked = (autoTrade.targetMode === 'atm_option' || autoTrade.targetMode === 'cepe_under100');
      var topCTxt = opt2pctLive.topCall ? (opt2pctLive.topCall.symbol + ' · $' + opt2pctLive.topCall.mark + ' (वॉल्यूम ' + opt2pctLive.topCall.vol + ')') : 'स्कैन दबाएँ ($1-$100 कॉल)';
      var topPTxt = opt2pctLive.topPut ? (opt2pctLive.topPut.symbol + ' · $' + opt2pctLive.topPut.mark + ' (वॉल्यूम ' + opt2pctLive.topPut.vol + ')') : 'स्कैन दबाएँ ($1-$100 पुट)';

      var openHtml = opt2pctLive.openTrades.length ? opt2pctLive.openTrades.map(function(tr) {
        var r = tr.entryUsd > 0 ? (((tr.curUsd - tr.entryUsd) / tr.entryUsd) * 100) : 0;
        return '<div style="background:#050810;border:1px solid ' + (r >= 0 ? '#00FFAA' : '#FF3355') + ';border-radius:7px;padding:5px 7px;font-size:9px;display:flex;justify-content:space-between;align-items:center;">' +
          '<span><strong>' + tr.symbol + '</strong> (' + (tr.mode === 'both11' ? '1%' : '2%') + ' · ' + tr.lots + ' लॉट)</span>' +
          '<span style="color:' + (r >= 0 ? '#00FFAA' : '#FF4D6A') + ';font-weight:900;">$' + tr.entryUsd + '→$' + tr.curUsd + ' (' + (r >= 0 ? '+' : '') + r.toFixed(1) + '%)' + (tr.trailSlPct !== null ? ' · TSL ' + tr.trailSlPct + '%' : '') + '</span>' +
        '</div>';
      }).join('') : '';

      var diaryHtml = (opt2pctCfg.diary && opt2pctCfg.diary.length)
        ? opt2pctCfg.diary.slice(0, 8).map(function(d) {
            var isWin = d.status && d.status.indexOf('WIN') !== -1;
            var isOpen = d.status && d.status.indexOf('OPEN') !== -1;
            var bCol = isOpen ? '#FFE047' : (isWin ? '#00FFAA' : '#FF4D6A');
            return '<div style="background:#050810;border:1px solid #2A354D;border-left:3px solid ' + bCol + ';border-radius:8px;padding:7px 8px;font-size:8.9px;line-height:1.48;color:#F8FAFC;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">' +
                '<strong style="color:' + bCol + ';font-size:9.6px;">📌 ' + d.symbol + ' · ' + d.sideHi + '</strong>' +
                '<span style="color:#FFE047;font-weight:900;">' + d.status + '</span>' +
              '</div>' +
              '<div><strong>1. दिन व समय:</strong> ' + d.dayDate + ' · ' + d.timeStr + '</div>' +
              '<div><strong>2. लॉट, भाव व पूंजी:</strong> ' + d.lots + ' लॉट · एंट्री $' + d.entryUsd + ' · ' + d.capRuleHi + ' (' + d.walletMode + ')</div>' +
              '<div><strong>3. पहला मुख्य कारण (कन्फर्मेशन ' + d.score + '/100):</strong> ' + d.firstTrigger + '</div>' +
              '<div><strong>4. कैंडलस्टिक पैटर्न:</strong> ' + d.candlePattern + '</div>' +
              '<div><strong>5. चार्ट व ट्रेंडलाइन:</strong> ' + d.chartPattern + ' · ' + d.trendlineStatus + '</div>' +
              '<div><strong>6. लिक्विडेशन व ऑर्डर ब्लॉक (OB):</strong> ' + d.liqObStatus + '</div>' +
              '<div><strong>7. वॉल्यूम व ऑर्डर बुक:</strong> ' + d.volumeStatus + '</div>' +
              '<div><strong>8. सभी टाइमफ्रेम (1m-4h) मिलान:</strong> ' + d.mtfSummary + '</div>' +
              '<div><strong>9. रेंको री-चेक व न्यूज़:</strong> ' + d.renkoRecheck + ' · न्यूज़: ' + d.newsStatus + '</div>' +
              '<div style="margin-top:3px;padding-top:3px;border-top:1px dashed #2A354D;color:#00E5FF;"><strong>10. परिणाम / स्थिति:</strong> ' + d.exitSummary + '</div>' +
            '</div>';
          }).join('')
        : '<div style="font-size:8.8px;color:#94A3B8;text-align:center;padding:8px;">अभी कोई ट्रेड दर्ज नहीं है — जैसे ही एंट्री लगेगी, दिन, समय, कैंडल, पैटर्न, लॉट और कारण की पूरी ए टू ज़ेड हिंदी रिपोर्ट यहाँ दिखेगी।</div>';

      return '<div class="at-card" style="border-color:rgba(255,224,71,0.72);background:linear-gradient(180deg,#12100A 0%,#080B12 100%);">' +
        '<div class="at-card-lbl"><span>💎 डीएसएमऑटोबॉट 24x7 (केवल ऑप्शंस $1-$100)</span><span style="font-size:8.6px;color:#00FFAA;">स्ट्रीक ' + (opt2pctCfg.streak || 0) + '</span></div>' +
        '<div class="at-seg-2">' +
          '<button class="at-opt-btn ' + (opt2pctCfg.auto24x7 ? 'active' : '') + '" onclick="toggleOpt2PctBool(\'auto24x7\',event)">' + (opt2pctCfg.auto24x7 ? '🟢 24x7 ऑटो चालू' : '⚪ 24x7 ऑटो बंद') + '</button>' +
          '<button class="at-opt-btn ' + (opt2pctCfg.useRealWallet ? 'gold-act' : '') + '" onclick="toggleOpt2PctBool(\'useRealWallet\',event)">' + (opt2pctCfg.useRealWallet ? '🏦 रियल डेल्टा वॉलेट' : '🧪 डेमो चार्ट वॉलेट') + '</button>' +
        '</div>' +

        /* Live A-to-Z All-Brain Intelligence Box */
        '<div style="background:#04070E;border:1.2px solid #00E5FF;border-radius:8px;padding:7px 8px;font-size:8.8px;line-height:1.45;display:flex;flex-direction:column;gap:3px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;"><strong style="color:#00E5FF;font-size:9.6px;">🧠 लाइव ए टू ज़ेड दिमाग स्कैन</strong><span style="color:#FFE047;font-weight:900;">स्कोर ' + brain.score + '/100 (' + (brain.dir === 'call' ? 'कॉल तेज़ी' : (brain.dir === 'put' ? 'पुट मंदी' : 'प्रतीक्षा')) + ')</span></div>' +
          '<div><strong>• पहला सक्रिय संकेत:</strong> <span style="color:#00FFAA;">' + brain.firstTrigger + '</span></div>' +
          '<div><strong>• कैंडलस्टिक पैटर्न:</strong> ' + brain.candlePattern + '</div>' +
          '<div><strong>• चार्ट व ट्रेंडलाइन:</strong> ' + brain.chartPattern + ' · ' + brain.trendlineStatus + '</div>' +
          '<div><strong>• लिक्विडेशन व ऑर्डर ब्लॉक:</strong> ' + brain.liqObStatus + '</div>' +
          '<div><strong>• वॉल्यूम व ऑर्डर बुक:</strong> ' + brain.volumeStatus + '</div>' +
          '<div><strong>• सभी टाइमफ्रेम (1m-4h):</strong> ' + brain.mtfSummary + '</div>' +
          '<div><strong>• रेंको री-चेक व यूएसए न्यूज़:</strong> ' + brain.renkoRecheck + ' · ' + brain.newsStatus + '</div>' +
          '<div style="color:#00FFAA;"><strong>▲ सक्रिय कॉल (&lt;$100):</strong> ' + topCTxt + '</div>' +
          '<div style="color:#FF4D6A;"><strong>▼ सक्रिय पुट (&lt;$100):</strong> ' + topPTxt + '</div>' +
        '</div>' +

        '<div class="at-seg-2">' +
          '<button class="at-opt-btn gold-act" onclick="scanActiveOptionsUnder100(true,event)">🔍 $1-$100 स्ट्राइक स्कैन</button>' +
          '<button class="at-opt-btn active" onclick="executeOpt2PctEntryV55(null,event)">▶ अभी एंट्री जांचें</button>' +
        '</div>' +
        openHtml +

        '<div class="at-field-grid">' +
          '<div class="at-field"><label>कॉइन (केवल ऑप्शंस)</label><select class="at-inp" onchange="onOpt2PctInput(\'coin\',this.value)"><option value="BTC"' + (opt2pctCfg.coin === 'BTC' ? ' selected' : '') + '>बीटीसी (1,000 लॉट)</option><option value="ETH"' + (opt2pctCfg.coin === 'ETH' ? ' selected' : '') + '>ईटीएच (100 लॉट)</option></select></div>' +
          '<div class="at-field"><label>दिशा नियम</label><select class="at-inp" onchange="onOpt2PctInput(\'sidePolicy\',this.value)"><option value="auto"' + (opt2pctCfg.sidePolicy === 'auto' ? ' selected' : '') + '>ऑटो (2% या 1%+1%)</option><option value="single2"' + (opt2pctCfg.sidePolicy === 'single2' ? ' selected' : '') + '>केवल 1 दिशा (2%)</option><option value="both11"' + (opt2pctCfg.sidePolicy === 'both11' ? ' selected' : '') + '>दोनों तरफ (1%+1%)</option></select></div>' +
          '<div class="at-field"><label>कुल 100% फंड (₹)</label><input class="at-inp" type="number" min="100" step="100" value="' + m.fund + '" onchange="onOpt2PctInput(\'totalFundInr\',this.value)" /></div>' +
          '<div class="at-field"><label>लक्ष्य बुकिंग (%)</label><input class="at-inp" type="number" min="150" max="500" step="10" value="' + opt2pctCfg.bookTargetPct + '" onchange="onOpt2PctInput(\'bookTargetPct\',this.value)" /></div>' +
          '<div class="at-field"><label>समय SL (मिनट)</label><input class="at-inp" type="number" min="5" max="60" step="1" value="' + opt2pctCfg.timeStopMin + '" onchange="onOpt2PctInput(\'timeStopMin\',this.value)" /></div>' +
          '<div class="at-field"><label>सुरक्षा SL (%)</label><input class="at-inp" type="number" min="20" max="90" step="5" value="' + opt2pctCfg.safetySlPct + '" onchange="onOpt2PctInput(\'safetySlPct\',this.value)" /></div>' +
        '</div>' +
        '<div class="at-tgrid">' +
          '<div><span class="at-tg-k">2% सक्रिय</span><span class="at-tg-v" style="color:#FFE047;">₹' + Math.round(m.activeMarginInr).toLocaleString('en-IN') + '</span></div>' +
          '<div><span class="at-tg-k">1%+1% प्रति तरफ</span><span class="at-tg-v" style="color:#00FFAA;">₹' + Math.round(m.perLegMarginInr).toLocaleString('en-IN') + '</span></div>' +
          '<div><span class="at-tg-k">लॉट (2%/1%)</span><span class="at-tg-v">' + m.lots + '/' + m.perLegLots + '</span></div>' +
          '<div><span class="at-tg-k">फीस + 18% GST</span><span class="at-tg-v" style="color:#FF4D6A;">₹' + m.totalFeeGstInr.toFixed(1) + '</span></div>' +
        '</div>' +
        '<div class="at-tgrid">' +
          '<div><span class="at-tg-k">सकल लाभ %</span><span class="at-tg-v" style="color:#00FFAA;">' + m.gpPct.toFixed(1) + '%</span></div>' +
          '<div><span class="at-tg-k">शुद्ध लाभ %</span><span class="at-tg-v" style="color:#00FFAA;">' + m.npPct.toFixed(1) + '%</span></div>' +
          '<div><span class="at-tg-k">नया 100% फंड</span><span class="at-tg-v" style="color:#FFE047;">₹' + Math.round(m.newTotalFundInr).toLocaleString('en-IN') + '</span></div>' +
          '<div><span class="at-tg-k">अगला ट्रेड लॉट</span><span class="at-tg-v" style="color:#00E5FF;">' + m.ndtLots + '</span></div>' +
        '</div>' +
        '<div class="at-seg-2">' +
          '<button class="at-opt-btn active" onclick="applyOpt2PctRule2Win(event)">✓ नियम 2 (250% लाभ → कम्पाउंड)</button>' +
          '<button class="at-opt-btn" style="border-color:#FF3355;color:#FF4D6A;background:rgba(255,51,85,0.12);" onclick="applyOpt2PctRule1Loss(event)">✕ नियम 1 (100% नुकसान → 2%)</button>' +
        '</div>' +
        '<button class="at-opt-btn ' + (isOptLocked ? 'gold-act' : '') + '" style="width:100%;" onclick="lockOpt2PctOnlyOptionsMode(event)">' + (isOptLocked ? '✓ केवल ऑप्शंस ($1-$100) मोड सक्रिय (रीप्ले से अलग)' : '🎯 केवल ऑप्शंस ($1-$100) मोड लॉक करें') + '</button>' +

        /* A-to-Z Hindi Decision Diary Section */
        '<div style="margin-top:4px;border-top:1.4px solid #354058;padding-top:7px;display:flex;flex-direction:column;gap:6px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<strong style="color:#FFE047;font-size:9.8px;">📖 ए टू ज़ेड हिंदी निर्णय डायरी (' + (opt2pctCfg.diary ? opt2pctCfg.diary.length : 0) + ')</strong>' +
            '<button onclick="clearOpt2PctDiary(event)" style="font-size:8.6px;color:#FF4D6A;font-weight:900;">🗑 डायरी साफ</button>' +
          '</div>' +
          diaryHtml +
        '</div>' +
        '<div style="font-size:8.6px;color:#CBD5E1;text-align:center;">' + opt2pctCfg.lastAction + '</div>' +
      '</div>';
    }

    function renderAutoTradePanel() {
      if (!elAutoTradeBody) return;
      if (autoTradeTab !== 'risk' && typeof window.dsmautospRenderBotPanel === 'function') {
        window.dsmautospRenderBotPanel(elAutoTradeBody, autoTradeTab);
        return;
      }
      syncAutoTradeChrome();
      var totCap = getTotalCapitalInr();
      var margin25 = getAutoTradeMarginInr();
      var perStratMargin = getAutoTradePerStratMarginInr();
      var running = getRunningAutoPositions();
      var leaderboard = buildStrategyLeaderboard();

      if (autoTradeTab === 'live') {
        var _bkLiveRef = isRealDeltaLiveNow() ? dsmBankState.real : dsmBankState.demo;
        var _diagCls = autoTrade.lastStatusLevel === 'err' ? 'err' : (autoTrade.lastStatusLevel === 'warn' ? 'warn' : '');
        var _diagBannerHtml =
          '<div class="at-status-diag ' + _diagCls + '">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:3px;">' +
              '<span>' + (autoTrade.lastStatusNote || '🟢 बॉट स्कैन तैयार') + '</span>' +
              '<button class="bk-btn gold" style="height:21px;padding:0 7px;font-size:9px;flex-shrink:0;" onclick="toggleDsmBankDrawer(event)">🏦 बैंक ₹' + Math.round(_bkLiveRef.lockedInr || 0).toLocaleString('en-IN') + '</button>' +
            '</div>' +
            '<div style="font-size:8.7px;color:#94A3B8;">सुपरट्रेंड (10, 2): ' + (autoTrade.stInstantExec !== false ? '⚡ तुरंत क्रॉस ऑर्डर चालू' : '🕯 कैंडल क्लोज़ ऑर्डर') + ' · स्मार्ट 1-लॉट: ' + (autoTrade.smartMinLot !== false ? 'ON' : 'OFF') + '</div>' +
          '</div>';
        var _v59LiveCard = (typeof renderV59LiveDashboardCard === 'function') ? renderV59LiveDashboardCard() : '';
        var runHtml = _diagBannerHtml + _v59LiveCard + (running.length
          ? running.map(function(r) {
              var up = r.pnlInr >= 0;
              return '<div class="at-trade-card ' + (r.isLong ? 'long' : 'short') + '">' +
                '<div class="wl-row-between">' +
                  '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">' +
                    '<span class="pos-side-tag ' + (r.isLong ? 'long' : 'short') + '">' + (r.isLong ? 'LONG ▲' : 'SHORT ▼') + '</span>' +
                    '<strong style="font-size:11px;color:#FFFFFF;">' + r.symId + '</strong>' +
                    '<span class="mc-opt-tag ' + (r.isOpt ? 'call' : 'perp') + '">' + fmtInr(r.marginInr) + '</span>' +
                  '</div>' +
                  '<span class="at-rv ' + (up ? 'up' : 'dn') + '" style="margin:0;font-size:11.5px;">' + fmtSignedInr(r.pnlInr) + '</span>' +
                '</div>' +
                '<span class="at-basis-pill">📌 ' + r.basisReason + '</span>' +
                '<div class="at-tgrid">' +
                  '<div><span class="at-tg-k">एंट्री</span><span class="at-tg-v">' + fmtPrice(r.entry, r.symId, false) + '</span></div>' +
                  '<div><span class="at-tg-k">लाइव</span><span class="at-tg-v" style="color:#FFE047;">' + fmtPrice(r.livePx, r.symId, false) + '</span></div>' +
                  '<div><span class="at-tg-k">SL/TSL</span><span class="at-tg-v" style="color:#FF4D6A;">' + fmtPrice(r.sl, r.symId, false) + '</span></div>' +
                  '<div><span class="at-tg-k">TP</span><span class="at-tg-v" style="color:#00FFAA;">' + fmtPrice(r.tp, r.symId, false) + '</span></div>' +
                '</div>' +
                (!r.isOpt ? ('<div style="font-family:monospace;font-size:9.3px;font-weight:900;color:#FF9F1C;background:rgba(255,159,28,0.10);border:1px solid rgba(255,159,28,0.42);border-radius:5px;padding:2px 6px;display:flex;justify-content:space-between;"><span>⚡ Liquidation (' + (r.leverage || 10) + 'x)</span><span>$' + fmtPrice(calcIsolatedLiqPx(r.entry, r.leverage || 10, r.isLong, r.symId), r.symId, false) + '</span></div>') : '') +
                '<div class="wl-item-acts">' +
                  '<button class="wl-sm-btn gold" onclick="focusAutoTradeOnChart(\'' + r.symId + '\',\'' + r.id + '\',event)">📈 ऑटो चार्ट देखें</button>' +
                  '<button class="wl-sm-btn red" onclick="closeAutoTradeById(\'' + r.symId + '\',\'' + r.id + '\',event)">✕ बंद करें</button>' +
                '</div>' +
              '</div>';
            }).join('')
          : '<div class="wl-empty">🧠 DSMAUTOBOT व सुपरट्रेंड (10, 2) 24x7 स्कैन कर रहे हैं!<br/>सिग्नल आते ही <strong>' + fmtInr(perStratMargin) + '</strong> से ' + (autoTrade.targetMode === 'cepe_under100' ? '<strong>$100 से नीचे का CE/PE</strong>' : (autoTrade.targetMode === 'atm_option' ? '<strong>ATM ऑप्शन</strong>' : '<strong>फ्यूचर्स</strong>')) + ' ट्रेड लगेगा।</div>');

        var liveBarsForIntel = (autoChart.candles.length >= 30 && !autoChart.isOpt) ? autoChart.candles : candles;
        var intelSym = (autoChart.candles.length >= 30 && !autoChart.isOpt) ? autoChart.sym : currentSym;
        var intel = analyzeDsmOperatorEngine(liveBarsForIntel, intelSym, false);
        var expSt = getIstExpiryStatus();
        var scoreCol = intel.isFakeTrap ? '#FF4D6A' : (intel.score >= (autoTrade.dsmMinScore || 76) ? '#00FFAA' : (intel.score >= 58 ? '#FFE047' : '#CBD5E1'));
        var ceTxt = intel.bestCe ? ((intel.bestCe.strike || '') + ' CE · $' + intel.bestCe.mark + ' (Δ' + Math.abs(Number(intel.bestCe.delta || 0)).toFixed(2) + ')') : 'स्कैन हो रहा...';
        var peTxt = intel.bestPe ? ((intel.bestPe.strike || '') + ' PE · $' + intel.bestPe.mark + ' (Δ' + Math.abs(Number(intel.bestPe.delta || 0)).toFixed(2) + ')') : 'स्कैन हो रहा...';
        var base2Inr = Math.max(25, Math.round(totCap * ((autoTrade.calcBaseRiskPct || 2) / 100)));

        var _a2zLivePreview = (typeof buildOpt2PctCardHtml === 'function') ? buildOpt2PctCardHtml() : '';
        elAutoTradeBody.innerHTML =
          '<div class="at-card" style="border-color:' + scoreCol + ';">' +
            '<div class="at-card-lbl"><span>🧠 DSMAUTOBOT 6-लेयर लाइव रडार</span><span style="color:' + scoreCol + ';font-size:11px;">' + intel.score + '/100</span></div>' +
            '<div style="font-size:10.3px;font-weight:900;color:' + scoreCol + ';background:#04070D;border:1px solid #263147;border-radius:6px;padding:5px 7px;">' + intel.verdict + '</div>' +
            '<div style="display:flex;flex-direction:column;gap:4px;background:#03050A;border:1px solid #28334A;border-radius:7px;padding:6px 7px;font-size:9.6px;line-height:1.38;">' +
              '<div style="color:#E2E8F0;"><strong style="color:#FFE047;">👁 अभी क्या हो रहा है:</strong> ' + intel.happeningNow + '</div>' +
              '<div style="color:#FFFFFF;"><strong style="color:#00FFAA;">🔮 आगे क्या होने वाला है:</strong> ' + intel.aboutToHappen + '</div>' +
            '</div>' +
            '<div class="at-risk-grid">' +
              '<div class="at-risk-box"><span class="at-rk">कैंडल साइकोलॉजी</span><span class="at-rv" style="font-size:9.6px;">' + intel.candleType + '</span></div>' +
              '<div class="at-risk-box"><span class="at-rk">ऑर्डर बुक व डेल्टा</span><span class="at-rv ' + (intel.obBidPct >= 55 ? 'up' : (intel.obBidPct <= 45 ? 'dn' : 'gold')) + '" style="font-size:9.8px;">' + intel.obBidPct + '% बिड · ' + (intel.deltaPct >= 0 ? '+' : '') + intel.deltaPct + '%Δ</span></div>' +
              '<div class="at-risk-box"><span class="at-rk">बेस्ट &lt;$100 CE (कॉल)</span><span class="at-rv up" style="font-size:9.3px;">' + ceTxt + '</span></div>' +
              '<div class="at-risk-box"><span class="at-rk">बेस्ट &lt;$100 PE (पुट)</span><span class="at-rv dn" style="font-size:9.3px;">' + peTxt + '</span></div>' +
            '</div>' +
            '<div style="font-size:9.3px;font-weight:900;color:' + (intel.stExhaustionWarn ? '#FF9F1C' : '#00FFAA') + ';margin-top:2px;">' + (intel.stTrendStatus || 'ST(100,1) ट्रेंड जाँच') + '</div>' +
            '<div style="font-size:8.9px;font-weight:800;color:#FFE047;">' + (intel.srNote || '') + ' · ' + (intel.maxPainNote || '') + '</div>' +
            '<div style="display:flex;justify-content:space-between;font-size:8.8px;font-weight:800;color:#CBD5E1;">' +
              '<span>🎯 ' + intel.liqNote + '</span>' +
              '<span style="color:' + (expSt.inDangerZone ? '#FF4D6A' : '#FFE047') + ';">⏱ 5:30 PM: ' + expSt.label + '</span>' +
            '</div>' +
            (function() {
              var mtfNow = analyzeMultiTimeframeIntel(intelSym);
              var cells = MTF_ALL_TFS.map(function(tfId) {
                var e = mtfNow.byTf[tfId] || { loaded: false, dir: 0, score: 0 };
                var cls = !e.loaded ? '' : (e.dir === 1 ? 'bull' : (e.dir === -1 ? 'bear' : ''));
                var is1h = tfId === '1h';
                var dTxt = !e.loaded ? '...' : (e.dir === 1 ? '▲ तेज़ी' : (e.dir === -1 ? '▼ मंदी' : '—'));
                var dCol = !e.loaded ? '#94A3B8' : (e.dir === 1 ? '#00FFAA' : '#FF4D6A');
                return '<div class="mtf-cell ' + cls + (is1h ? ' fut1h' : '') + '">' +
                  '<span class="mtf-tf">' + tfId + (is1h ? ' ★' : '') + '</span>' +
                  '<span class="mtf-dir" style="color:' + dCol + ';">' + dTxt + '</span>' +
                  '<span class="mtf-sc">' + (e.loaded ? (e.score + '/100') : 'लोड') + '</span>' +
                '</div>';
              }).join('');
              return '<div style="margin-top:3px;padding:6px 7px;background:#03060D;border:1px solid #2A3856;border-radius:8px;display:flex;flex-direction:column;gap:5px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;font-size:9px;font-weight:900;">' +
                  '<span style="color:#FFE047;">🌐 14-टाइमफ्रेम स्मार्ट रडार (' + mtfNow.sym + ')</span>' +
                  '<span style="color:#00FFAA;">' + mtfNow.summaryTxt + '</span>' +
                '</div>' +
                '<div class="mtf-grid">' + cells + '</div>' +
                '<div style="font-size:8.4px;color:#CBD5E1;display:flex;justify-content:space-between;">' +
                  '<span>★ फ्यूचर्स एंट्री: केवल 1h पक्का सेटअप</span>' +
                  '<span>⚡ ऑप्शन: ' + (mtfNow.bestOptTf ? (mtfNow.bestOptTf + ' बेस्ट मोमेंटम') : '1m-30m डायनामिक') + '</span>' +
                '</div>' +
              '</div>';
            })() +
            '<button class="wl-sm-btn gold" style="width:100%;margin-top:3px;" onclick="openWalletAnalyticsFor(\'auto\',event)">📊 ऑटो-बॉट प्रो PNL एनालिटिक्स खोलें ↗</button>' +
            (function() {
              var bt = runDsmTrendlineSelfBacktest(liveBarsForIntel, intelSym, false);
              var tlObj = intel.tlIntel;
              var tlTxt = (tlObj && tlObj.line)
                ? ((tlObj.line.type === 'support' ? '📉 2+ लो सपोर्ट लाइन' : '📈 2+ हाई रेजिस्टेंस लाइन') + ' · मापा टारगेट: $' + (tlObj.preMeasuredTarget || '--'))
                : '📐 2+ कैंडल लो/हाई ट्रेंडलाइन स्कैन जारी...';
              return '<div style="margin-top:2px;padding:5px 7px;background:#040812;border:1px solid #2D3D5E;border-radius:7px;font-size:9px;display:flex;flex-direction:column;gap:3px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">' +
                  '<span style="color:#00FFAA;font-weight:900;">' + tlTxt + '</span>' +
                  '<button onclick="runManualDsmSelfBacktest(event)" style="font-size:8.5px;font-weight:900;color:#FFE047;background:rgba(255,224,71,0.14);border:1px solid #FFE047;border-radius:4px;padding:1px 5px;">🧪 बैकटेस्ट</button>' +
                '</div>' +
                '<div style="color:#E2E8F0;font-weight:800;">📊 सेल्फ-बैकटेस्ट: ' + bt.lastNote + (bt.bestRr > 0 ? (' · बेस्ट 1:' + bt.bestRr) : '') + '</div>' +
              '</div>';
            })() +
          '</div>' +
          '<div class="at-card">' +
            '<div class="at-card-lbl"><span>🧮 कैलकुलेटर नियम (2% + 200% कंपाउंडिंग)</span><span style="color:#00FFAA;">' + fmtIstClock(autoTrade.lastScanMs || Date.now()) + '</span></div>' +
            '<div class="at-risk-grid">' +
              '<div class="at-risk-box"><span class="at-rk">अगला ट्रेड मार्जिन</span><span class="at-rv gold">' + fmtInr(margin25) + '</span></div>' +
              '<div class="at-risk-box"><span class="at-rk">बेस (2%) + कंपाउंडिंग</span><span class="at-rv up">₹' + base2Inr + ' + ₹' + Math.round(autoTrade.compoundingCarryInr || 0) + '</span></div>' +
              '<div class="at-risk-box"><span class="at-rk">आज का ऑटो PNL</span><span class="at-rv ' + (autoTrade.dailyPnlInr >= 0 ? 'up' : 'dn') + '">' + fmtSignedInr(autoTrade.dailyPnlInr) + '</span></div>' +
              '<div class="at-risk-box"><span class="at-rk">सक्रिय / जीत-हार</span><span class="at-rv">' + running.length + '/' + AT_STRAT_META.length + ' · ' + autoTrade.winsToday + 'W/' + autoTrade.lossesToday + 'L</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="at-card">' +
            '<div class="at-card-lbl"><span>🏆 लाइव स्ट्रेटेजी प्रदर्शन</span><span style="color:#FFE047;font-size:9px;">नेट लाभ / हानि</span></div>' +
            '<div style="display:flex;flex-direction:column;gap:4px;">' + renderLeaderboardHtml(leaderboard) + '</div>' +
          '</div>' +
          '<div class="at-card">' +
            '<div class="at-card-lbl"><span>चल रहे ऑटो ट्रेड (' + running.length + ')</span><span style="color:#00FFAA;font-size:9px;">' + (autoTrade.targetMode === 'cepe_under100' ? 'CE/PE <$100' : (autoTrade.targetMode === 'atm_option' ? 'ATM ऑप्शन' : 'फ्यूचर्स')) + '</span></div>' +
            runHtml +
          '</div>' +
          '<div class="at-card">' +
            '<div class="at-card-lbl"><span>डीएसएमऑटोबॉट 1-टैप कैलकुलेटर टेस्ट (' + (typeof v60GetOptCalcLabel === 'function' ? v60GetOptCalcLabel() : fmtInr(perStratMargin)) + ')</span></div>' +
            '<div class="at-seg-2">' +
              '<button class="wl-sm-btn green" style="height:31px;" onclick="triggerAll5AutoTest(\'long\',event)">▲ ' + (autoTrade.targetMode === 'futures' ? 'Long टेस्ट' : 'CE <$100 खरीदें') + '</button>' +
              '<button class="wl-sm-btn red" style="height:31px;" onclick="triggerAll5AutoTest(\'short\',event)">▼ ' + (autoTrade.targetMode === 'futures' ? 'Short टेस्ट' : 'PE <$100 खरीदें') + '</button>' +
            '</div>' +
          '</div>';
        return;
      }

      if (autoTradeTab === 'patterns') {
        if (typeof renderV59PatternHubHtml === 'function') {
          elAutoTradeBody.innerHTML = renderV59PatternHubHtml();
          return;
        }
      }

      if (autoTradeTab === 'rules') {
        var cPrev = calcLotsFor(getSymObj(autoChart.sym).price, margin25, autoTrade.leverage, autoChart.sym);
        var stratListHtml = AT_STRAT_META.map(function(st) {
          var isOn = !!autoTrade.strategies[st.id];
          return '<button class="at-strat-row ' + (isOn ? 'on' : '') + '" onclick="toggleAtStrategy(\'' + st.id + '\',event)">' +
            '<div><span class="at-strat-n">' + st.num + '. ' + st.icon + ' ' + st.name + '</span><span class="at-strat-d">' + st.desc + '</span></div>' +
            '<span class="at-strat-chk">' + (isOn ? '✓ चालू' : 'बंद') + '</span>' +
          '</button>';
        }).join('');

        elAutoTradeBody.innerHTML =
          '<div class="at-card">' +
            '<div class="at-card-lbl"><span>सक्रिय ऑटो रणनीति (' + countActiveAtStrategies() + '/' + AT_STRAT_META.length + ' चालू)</span><button onclick="enableAll5AtStrategies(event)" style="font-size:9.2px;font-weight:900;color:#00FFAA;">सभी चालू</button></div>' +
            stratListHtml +
            '<div class="at-seg-2" style="margin-top:4px;">' +
              '<button class="at-opt-btn ' + (autoTrade.stInstantExec !== false ? 'active' : '') + '" onclick="toggleAtBool(\'stInstantExec\',event)">' + (autoTrade.stInstantExec !== false ? '⚡ ST तुरंत क्रॉस: ON' : '🕯 ST कैंडल क्लोज़ पर') + '</button>' +
              '<button class="at-opt-btn ' + (autoTrade.stFlipReverse !== false ? 'gold-act' : '') + '" onclick="toggleAtBool(\'stFlipReverse\',event)">' + (autoTrade.stFlipReverse !== false ? '🔄 ST फ्लिप रिवर्स: ON' : 'ST फ्लिप रिवर्स: OFF') + '</button>' +
            '</div>' +
            '<div class="at-seg-2">' +
              '<button class="at-opt-btn ' + (autoTrade.smartMinLot !== false ? 'active' : '') + '" onclick="toggleAtBool(\'smartMinLot\',event)">' + (autoTrade.smartMinLot !== false ? '✓ स्मार्ट 1-लॉट (₹500) ON' : 'स्मार्ट 1-लॉट OFF') + '</button>' +
              '<button class="at-opt-btn gold-act" onclick="toggleDsmBankDrawer(event)">🏦 DSM बैंक खोलें</button>' +
            '</div>' +
          '</div>' +
          buildOpt2PctCardHtml() +
          (function() {
            var al = getDualPoolAllocation();
            return '<div class="at-card" style="border-color:rgba(0,255,170,0.52);">' +
              '<div class="at-card-lbl"><span>⚖️ 50/50 रियल व डेमो पूल (' + (al.isRealLive ? '🟢 रियल Delta' : '🧪 डेमो बॉट') + ' ' + fmtInr(al.totalInr) + ')</span><button onclick="resetDsmCompoundingPool(event)" style="font-size:9px;font-weight:900;color:#FFE047;">🔄 पूल रीसेट</button></div>' +
              '<div class="at-risk-grid">' +
                '<div class="at-risk-box"><span class="at-rk">50% ऑप्शन पूल (BTC+ETH)</span><span class="at-rv up">' + fmtInr(al.optPoolInr) + '</span><span style="font-size:8.4px;color:#CBD5E1;">अगला ट्रेड (' + al.optPct + '%): ' + fmtInr(al.optNextInr) + ' · स्ट्रीक ' + (autoTrade.compoundingStreak || 0) + '</span></div>' +
                '<div class="at-risk-box"><span class="at-rk">50% फ्यूचर्स पूल (25x)</span><span class="at-rv gold">' + fmtInr(al.futPoolInr) + '</span><span style="font-size:8.4px;color:#CBD5E1;">अगला ट्रेड (' + al.futPct + '%): ' + fmtInr(al.futNextInr) + ' · स्ट्रीक ' + (autoTrade.futCompoundingStreak || 0) + '</span></div>' +
              '</div>' +
              '<div class="at-seg-2">' +
                '<button class="at-opt-btn ' + (autoTrade.useCalcRules ? 'active' : '') + '" onclick="toggleAtBool(\'useCalcRules\',event)">' + (autoTrade.useCalcRules ? '✓ 2% / 10% कंपाउंडिंग ON' : 'कंपाउंडिंग नियम OFF') + '</button>' +
                '<button class="at-opt-btn ' + (autoTrade.expiryGuard530 ? 'gold-act' : '') + '" onclick="toggleAtBool(\'expiryGuard530\',event)">' + (autoTrade.expiryGuard530 ? '⏱ 5:30 PM गार्ड ON' : '5:30 PM गार्ड OFF') + '</button>' +
              '</div>' +
              '<div class="at-field-grid">' +
                '<div class="at-field"><label>ऑप्शन बेस (% फंड)</label><input class="at-inp" type="number" min="1" max="50" step="0.5" value="' + (autoTrade.calcBaseRiskPct || 2) + '" oninput="onAtNumInput(\'calcBaseRiskPct\',this.value)" /></div>' +
                '<div class="at-field"><label>फ्यूचर्स बेस (% फंड)</label><input class="at-inp" type="number" min="1" max="50" step="1" value="' + (autoTrade.futBaseRiskPct || 10) + '" oninput="onAtNumInput(\'futBaseRiskPct\',this.value)" /></div>' +
              '</div>' +
              '<div class="at-field-grid">' +
                '<div class="at-field"><label>अधिकतम CE/PE भाव ($)</label><input class="at-inp" type="number" min="20" max="300" step="5" value="' + (autoTrade.maxOptPremiumUsd || 100) + '" oninput="onAtNumInput(\'maxOptPremiumUsd\',this.value)" /></div>' +
                '<div class="at-field"><label>न्यूनतम स्कोर (0-100)</label><input class="at-inp" type="number" min="55" max="95" step="1" value="' + (autoTrade.dsmMinScore || 76) + '" oninput="onAtNumInput(\'dsmMinScore\',this.value)" /></div>' +
              '</div>' +
              '<div style="font-size:8.8px;color:#FFE047;font-weight:800;">फ्यूचर्स लीवरेज (अधिकतम 25x ताला · डिफ़ॉल्ट 25x)</div>' +
              '<div class="lo-lev-row">' +
                [5, 10, 15, 20, 25].map(function(lv) {
                  var curFL = Number(autoTrade.futLeverage || 25);
                  return '<button class="seg-btn ' + (curFL === lv ? 'active' : '') + '" onclick="setAtField(\'futLeverage\',' + lv + ',event)">' + lv + 'x</button>';
                }).join('') +
              '</div>' +
            '</div>';
          })() +
          '<div class="at-card">' +
            '<div class="at-card-lbl"><span>इंस्ट्रूमेंट (50/50 दोनों · CE/PE · फ्यूचर्स)</span></div>' +
            '<button class="at-opt-btn ' + (autoTrade.targetMode === 'both_50_50' ? 'active' : '') + '" style="width:100%;" onclick="setAtField(\'targetMode\',\'both_50_50\',event)">⚖️ 50/50 दोनों (BTC+ETH ऑप्शन 2% + फ्यूचर्स 10% · 25x)</button>' +
            '<div class="at-seg-3">' +
              '<button class="at-opt-btn ' + (autoTrade.targetMode === 'cepe_under100' ? 'gold-act' : '') + '" onclick="setAtField(\'targetMode\',\'cepe_under100\',event)">⚡ CE/PE &lt;$100</button>' +
              '<button class="at-opt-btn ' + (autoTrade.targetMode === 'atm_option' ? 'active' : '') + '" onclick="setAtField(\'targetMode\',\'atm_option\',event)">🎯 ATM ऑप्शन</button>' +
              '<button class="at-opt-btn ' + (autoTrade.targetMode === 'futures' ? 'active' : '') + '" onclick="setAtField(\'targetMode\',\'futures\',event)">📈 फ्यूचर्स</button>' +
            '</div>' +
            '<div class="at-seg-3">' +
              '<button class="at-opt-btn ' + (autoTrade.direction === 'both' ? 'gold-act' : '') + '" onclick="setAtField(\'direction\',\'both\',event)">दोनों दिशा</button>' +
              '<button class="at-opt-btn ' + (autoTrade.direction === 'long' ? 'active' : '') + '" onclick="setAtField(\'direction\',\'long\',event)">▲ केवल Long</button>' +
              '<button class="at-opt-btn ' + (autoTrade.direction === 'short' ? 'active' : '') + '" onclick="setAtField(\'direction\',\'short\',event)">▼ केवल Short</button>' +
            '</div>' +
            '<div class="at-seg-3">' +
              '<button class="at-opt-btn ' + (autoTrade.mtfSmartEnabled ? 'active' : '') + '" onclick="toggleAtBool(\'mtfSmartEnabled\',event)">🌐 8-TF स्मार्ट</button>' +
              '<button class="at-opt-btn ' + (autoTrade.futuresStrict1h ? 'gold-act' : '') + '" onclick="toggleAtBool(\'futuresStrict1h\',event)">📈 फ्यूचर्स 1h</button>' +
              '<button class="at-opt-btn ' + (autoTrade.optionsDynamicTf ? 'active' : '') + '" onclick="toggleAtBool(\'optionsDynamicTf\',event)">⚡ ऑप्शन MTF</button>' +
            '</div>' +
            '<div class="at-seg-3">' +
              '<button class="at-opt-btn ' + (autoTrade.autoTrail ? 'active' : '') + '" onclick="toggleAtBool(\'autoTrail\',event)">🛡 ऑटो TSL</button>' +
              '<button class="at-opt-btn ' + (autoTrade.autoExtend ? 'active' : '') + '" onclick="toggleAtBool(\'autoExtend\',event)">🚀 ऑटो TP</button>' +
              '<button class="at-opt-btn ' + (autoTrade.autoCloseSlTp ? 'gold-act' : '') + '" onclick="toggleAtBool(\'autoCloseSlTp\',event)">🎯 SL/TP क्लोज़</button>' +
            '</div>' +
          '</div>' + build3SplitPanelHtml(isRealDeltaLiveNow() ? 'autoReal' : 'autoDemo', (typeof getDualPoolAllocation === 'function' ? getDualPoolAllocation().totalInr : 500), 'DSM एआई व सुपरट्रेंड 33.33% × 3 कम्पाउंडिंग') + buildContractSpecsSectionHtml('bot', (typeof getDualPoolAllocation === 'function' ? getDualPoolAllocation().totalInr : 500), 'DSM एआई व सुपरट्रेंड ऑटो कॉन्ट्रैक्ट इंजन', true);
        return;
      }

      if (autoTradeTab === 'weekly') {
        var todayK = getTodayDateKey();
        var weekDates = [], nowIst = Date.now() + 19800000;
        for (var di = 0; di < 7; di++) {
          var dt = new Date(nowIst - di * 86400000);
          weekDates.push(dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '-' + String(dt.getUTCDate()).padStart(2, '0'));
        }
        var wkTrades = 0, wkWins = 0, wkLosses = 0, wkPnl = 0, stratTotals = {}, wkRowsHtml = '';
        for (var wi = 0; wi < weekDates.length; wi++) {
          var dk = weekDates[wi];
          var r = autoTrade.dailyArchive[dk] || { trades: 0, wins: 0, losses: 0, pnlInr: 0, byStrat: {} };
          wkTrades += r.trades; wkWins += r.wins; wkLosses += r.losses; wkPnl += r.pnlInr;
          var bs = r.byStrat || {};
          Object.keys(bs).forEach(function(sk) {
            if (!stratTotals[sk]) stratTotals[sk] = { trades: 0, wins: 0, pnlInr: 0 };
            stratTotals[sk].trades += bs[sk].trades; stratTotals[sk].wins += bs[sk].wins; stratTotals[sk].pnlInr += bs[sk].pnlInr;
          });
          wkRowsHtml += '<tr><td>' + (dk === todayK ? ('आज (' + dk.slice(5) + ')') : dk) + '</td><td>' + r.trades + '</td><td>' + r.wins + 'W/' + r.losses + 'L</td><td style="color:' + (r.pnlInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(r.pnlInr) + '</td></tr>';
        }
        var wkWinRate = wkTrades > 0 ? Math.round((wkWins / wkTrades) * 100) : 0;
        var stratBreakHtml = AT_STRAT_META.map(function(st) {
          var stR = stratTotals[st.id] || { trades: 0, wins: 0, pnlInr: 0 };
          return '<div class="at-risk-box" style="display:flex;justify-content:space-between;align-items:center;">' +
            '<span style="font-size:9.8px;font-weight:800;color:#FFFFFF;">' + st.icon + ' ' + getAtStratNameHi(st.id) + ' (' + stR.trades + ')</span>' +
            '<span style="font-family:ui-monospace,monospace;font-size:10px;font-weight:900;color:' + (stR.pnlInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(stR.pnlInr) + '</span>' +
          '</div>';
        }).join('');
        var recentClosed = autoTrade.closedHistory.slice(0, 12);
        var closedHtml = recentClosed.length
          ? recentClosed.map(function(ch) {
              return '<div class="at-log-item ' + (ch.pnlInr >= 0 ? 'buy' : 'sell') + '">' +
                '<div class="at-log-top"><span>' + ch.sym + ' ' + ch.side + ' (' + ch.exitTag + ') · ' + fmtSignedInr(ch.pnlInr) + '</span><span class="at-log-tm">' + ch.date.slice(5) + ' ' + ch.tm + '</span></div>' +
                '<div class="at-log-msg">आधार: ' + ch.basis + ' · ' + fmtPrice(ch.entry, ch.sym, false) + ' → ' + fmtPrice(ch.exit, ch.sym, false) + '</div>' +
              '</div>';
            }).join('')
          : '<div class="wl-empty">हर दिन और हर सप्ताह के बंद ऑटो-ट्रेड यहाँ अपने आप अपडेट होंगे।</div>';

        elAutoTradeBody.innerHTML =
          '<div class="at-card">' +
            '<div class="at-card-lbl"><span>साप्ताहिक रिपोर्ट (7 दिन)</span><span style="color:#00FFAA;">जीत दर: ' + wkWinRate + '%</span></div>' +
            '<div class="at-risk-grid">' +
              '<div class="at-risk-box"><span class="at-rk">7 दिन का कुल PNL</span><span class="at-rv ' + (wkPnl >= 0 ? 'up' : 'dn') + '">' + fmtSignedInr(wkPnl) + '</span></div>' +
              '<div class="at-risk-box"><span class="at-rk">7 दिन के ट्रेड</span><span class="at-rv gold">' + wkTrades + ' (' + wkWins + 'W / ' + wkLosses + 'L)</span></div>' +
            '</div>' +
            '<table class="at-wk-table"><thead><tr><th>तारीख</th><th>ट्रेड</th><th>जीत/हार</th><th>PNL</th></tr></thead><tbody>' + wkRowsHtml + '</tbody></table>' +
          '</div>' +
          '<div class="at-card"><div class="at-card-lbl"><span>🏆 स्ट्रेटेजी रैंकिंग (#1 से #5 · लाइव + बंद)</span></div><div style="display:flex;flex-direction:column;gap:4px;">' + renderLeaderboardHtml(leaderboard) + '</div></div>' +
          '<div class="at-card"><div class="at-card-lbl"><span>बंद हुए ऑटो ट्रेड (' + recentClosed.length + ')</span></div>' + closedHtml + '</div>';
        return;
      }

      var usedLoss = autoTrade.dailyPnlInr < 0 ? Math.abs(autoTrade.dailyPnlInr) : 0;
      var lossPct = autoTrade.dailyMaxLossInr > 0 ? Math.min(100, (usedLoss / autoTrade.dailyMaxLossInr) * 100) : 0;
      var remBuf = Math.max(0, autoTrade.dailyMaxLossInr - usedLoss);
      var bStTxt = autoTrade.bridgeStatus === 'connected' ? '🟢 जुड़ा हुआ है' : (autoTrade.bridgeStatus === 'checking' ? '⏳ जांच जारी...' : (autoTrade.bridgeStatus === 'offline' ? '🔴 सर्वर ऑफ़लाइन' : '⚪ ब्रिज रेडी'));
      var logsHtml = autoTrade.logs.length
        ? autoTrade.logs.slice(0, 18).map(function(lg) {
            return '<div class="at-log-item ' + lg.kind + '">' +
              '<div class="at-log-top"><span>' + lg.title + '</span><span class="at-log-tm">' + lg.tm + '</span></div>' +
              '<div class="at-log-msg">' + lg.msg + '</div>' +
            '</div>';
          }).join('')
        : '<div class="wl-empty">अभी कोई लॉग दर्ज नहीं है।</div>';

      elAutoTradeBody.innerHTML =
        '<div class="at-card">' +
          '<div class="at-card-lbl"><span>दैनिक रिस्क गार्ड सुरक्षा</span><span style="color:' + (autoTrade.halted ? '#FF4D6A' : '#00FFAA') + ';">' + (autoTrade.halted ? '⛔ लॉक' : '✓ सुरक्षित') + '</span></div>' +
          (autoTrade.halted ? ('<div style="font-size:9.8px;font-weight:900;color:#FF4D6A;background:rgba(255,51,85,0.14);border:1px solid #FF3355;border-radius:6px;padding:5px 7px;">⛔ कारण: ' + autoTrade.haltReason + '</div>') : '') +
          '<div style="display:flex;justify-content:space-between;font-size:9.2px;font-weight:800;color:#CBD5E1;"><span>लॉस सीमा उपयोग: ' + lossPct.toFixed(0) + '%</span><span style="color:#FFE047;">शेष: ₹' + Math.round(remBuf).toLocaleString('en-IN') + '</span></div>' +
          '<div class="at-progress-track"><div class="at-progress-fill ' + (lossPct >= 65 ? 'danger' : '') + '" style="width:' + Math.max(4, lossPct).toFixed(0) + '%;"></div></div>' +
          '<div class="at-field-grid">' +
            '<div class="at-field"><label>दैनिक अधिकतम लॉस (₹)</label><input class="at-inp" type="number" min="0" step="500" value="' + Math.round(autoTrade.dailyMaxLossInr) + '" oninput="onAtNumInput(\'dailyMaxLossInr\',this.value)" /></div>' +
            '<div class="at-field"><label>दैनिक प्रॉफिट लक्ष्य (₹)</label><input class="at-inp" type="number" min="0" step="500" value="' + Math.round(autoTrade.dailyProfitTargetInr) + '" oninput="onAtNumInput(\'dailyProfitTargetInr\',this.value)" /></div>' +
            '<div class="at-field"><label>अधिकतम ट्रेड / दिन</label><input class="at-inp" type="number" min="1" max="50" step="1" value="' + autoTrade.maxTradesPerDay + '" oninput="onAtNumInput(\'maxTradesPerDay\',this.value)" /></div>' +
            '<div class="at-field"><label>लगातार लॉस सीमा</label><input class="at-inp" type="number" min="1" max="10" step="1" value="' + autoTrade.maxConsecLoss + '" oninput="onAtNumInput(\'maxConsecLoss\',this.value)" /></div>' +
          '</div>' +
          '<button class="wl-sm-btn gold" style="height:30px;" onclick="resetAutoTradeRiskToday(event)">↻ आज का रिस्क गार्ड रीसेट करें</button>' +
        '</div>' +
        '<div class="at-card">' +
          '<div class="at-card-lbl"><span>मोड व ब्रिज सर्वर कनेक्शन</span><span>' + bStTxt + '</span></div>' +
          '<div class="at-seg-2">' +
            '<button class="at-opt-btn ' + (autoTrade.execMode === 'paper' ? 'active' : '') + '" onclick="setAtField(\'execMode\',\'paper\',event)">📄 पेपर / रीप्ले</button>' +
            '<button class="at-opt-btn ' + (autoTrade.execMode === 'bridge' ? 'gold-act' : '') + '" onclick="setAtField(\'execMode\',\'bridge\',event)">🔗 ब्रिज सर्वर</button>' +
          '</div>' +
          '<div class="at-field"><label>ब्रिज Webhook URL</label><input class="at-inp" type="text" placeholder="http://127.0.0.1:8787/webhook" value="' + String(autoTrade.bridgeUrl || '').split('"').join('&quot;') + '" oninput="onAtTextInput(\'bridgeUrl\',this.value)" /></div>' +
          '<div class="at-field"><label>ब्रिज सीक्रेट टोकन</label><input class="at-inp" type="password" placeholder="सर्वर टोकन" value="' + String(autoTrade.bridgeToken || '').split('"').join('&quot;') + '" oninput="onAtTextInput(\'bridgeToken\',this.value)" /></div>' +
          '<button class="wl-sm-btn gold" style="height:29px;" onclick="testBridgeConnection(event)">📡 ब्रिज कनेक्शन जांचें</button>' +
        '</div>' +
        '<div class="at-card">' +
          '<div class="at-card-lbl"><span>लाइव सिग्नल लॉग (' + autoTrade.logs.length + ')</span><button onclick="clearAutoTradeLogs(event)" style="font-size:9.2px;font-weight:900;color:#FF4D6A;">साफ़ करें</button></div>' +
          logsHtml +
        '</div>';
    }


    /* ================= v61 TWO-WAY AUTO-CHART CROSSHAIR + '+' BUTTON + SIDE MAIN BTC/ETH PRICE BAR ================= */
    var v60AcSyncTs = null;
    var v61AcXh = { visible: false, x: 0, y: 0, price: 0, time: 0 };

    function v61UpdateAutoChartSideMainPriceBar() {
      var bar = document.getElementById('acMainPriceBar');
      if (!bar) return;
      if (!autoChart || !autoChart.open) { bar.classList.remove('open'); return; }
      var symStr = String(autoChart.sym || '');
      var isOptNow = !!(autoChart.isOpt || symStr.indexOf('C-') === 0 || symStr.indexOf('P-') === 0);
      if (!isOptNow) { bar.classList.remove('open'); return; }
      bar.classList.add('open');
      var baseUnd = (symStr.indexOf('ETH') !== -1) ? 'ETHUSD' : 'BTCUSD';
      var uObj = SYMBOLS[baseUnd] || SYMBOLS.BTCUSD;
      var uPx = Number(uObj.price || uObj.seed || 0);
      var uChg = Number(uObj.chg24 || 0);
      var decU = uObj.dec || 1;
      var stepU = (baseUnd === 'ETHUSD') ? 25 : 400;

      var elSym = document.getElementById('acMpbSym');
      var elLive = document.getElementById('acMpbLive');
      var elChg = document.getElementById('acMpbChg');
      var elTicks = document.getElementById('acMpbTicks');
      if (elSym) elSym.textContent = baseUnd === 'ETHUSD' ? 'ETH मुख्य' : 'BTC मुख्य';
      if (elLive) {
        elLive.textContent = '$' + uPx.toFixed(decU);
        elLive.classList.toggle('dn', uChg < 0);
      }
      if (elChg) {
        elChg.textContent = (uChg >= 0 ? '+' : '') + uChg.toFixed(2) + '%';
        elChg.classList.toggle('dn', uChg < 0);
      }
      if (elTicks && uPx > 0) {
        var tks = [uPx + stepU * 2, uPx + stepU, uPx, uPx - stepU, uPx - stepU * 2];
        elTicks.innerHTML = tks.map(function(v, idxT) {
          var isMid = idxT === 2;
          return '<div style="color:' + (isMid ? '#FFE047' : '#94A3B8') + ';font-weight:' + (isMid ? '900' : '700') + ';">' + v.toFixed(0) + '</div>';
        }).join('');
      }
    }

    function v61PaintAutoChartCrosshairUi(xA, yA, priceVal, timeSec) {
      var elP = document.getElementById('acXhPriceTag');
      var elT = document.getElementById('acXhTimeTag');
      var elPlus = document.getElementById('acXhPlusBtn');
      if (!v61AcXh.visible || !elAcChartWrap || !autoChart.open) {
        if (elP) elP.style.display = 'none';
        if (elT) elT.style.display = 'none';
        if (elPlus) elPlus.classList.remove('open');
        return;
      }
      var w = elAcChartWrap.clientWidth || 360;
      var h = elAcChartWrap.clientHeight || 260;
      var plotW = Math.max(80, w - 72);
      var plotH = Math.max(80, h - 24);
      var cx = Math.max(6, Math.min(plotW - 6, xA));
      var cy = Math.max(12, Math.min(plotH - 12, yA));

      if (elAcDrawCanvas && acDrawCtx) {
        acDrawCtx.save();
        acDrawCtx.strokeStyle = 'rgba(255, 224, 71, 0.88)';
        acDrawCtx.lineWidth = 1.15;
        acDrawCtx.setLineDash([4, 3]);
        acDrawCtx.beginPath(); acDrawCtx.moveTo(cx, 0); acDrawCtx.lineTo(cx, plotH); acDrawCtx.stroke();
        acDrawCtx.beginPath(); acDrawCtx.moveTo(0, cy); acDrawCtx.lineTo(plotW, cy); acDrawCtx.stroke();
        acDrawCtx.setLineDash([]);
        acDrawCtx.fillStyle = '#FFE047';
        acDrawCtx.beginPath(); acDrawCtx.arc(cx, cy, 4, 0, Math.PI * 2); acDrawCtx.fill();
        acDrawCtx.restore();
      }
      if (elP) {
        elP.textContent = fmtPrice(priceVal, autoChart.sym, false);
        elP.style.top = cy + 'px';
        elP.style.display = 'block';
      }
      if (elT) {
        var dT = new Date((timeSec || 0) * 1000 + 19800000);
        var hhT = String(dT.getUTCHours()).padStart(2, '0');
        var mmT = String(dT.getUTCMinutes()).padStart(2, '0');
        elT.textContent = dT.getUTCDate() + ' · ' + hhT + ':' + mmT;
        elT.style.left = Math.max(42, Math.min(plotW - 42, cx)) + 'px';
        elT.style.display = 'block';
      }
      if (elPlus) {
        elPlus.style.top = cy + 'px';
        elPlus.classList.add('open');
      }
    }

    window.v61OpenOrderFromAutoChart = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var px = v61AcXh.price || (autoChart.candles.length ? autoChart.candles[autoChart.candles.length - 1].close : 0);
      if (typeof window.openLimitOrderTicket === 'function') {
        window.openLimitOrderTicket(ev);
        if (isFinite(px) && px > 0 && typeof loState !== 'undefined') {
          loState.price = Number(px.toFixed(2));
          if (typeof syncLoTicketUi === 'function') syncLoTicketUi();
        }
      }
    };

    window.v60SyncAutoChartCrosshair = function(tsSec) {
      v60AcSyncTs = (tsSec && isFinite(tsSec)) ? Number(tsSec) : null;
      v61UpdateAutoChartSideMainPriceBar();
      if (!autoChart || !autoChart.open) return;
      if (typeof renderAutoChartOverlays === 'function') renderAutoChartOverlays();
      if (v60AcSyncTs && autoChart.candles && autoChart.candles.length) {
        var idxA = findNearestCandleIdxByTime(autoChart.candles, v60AcSyncTs);
        if (idxA >= 0) {
          var acC = autoChart.candles[idxA];
          var xA = acTimeToX(acC.time);
          var yA = acPriceToY(acC.close);
          if (xA !== null && yA !== null) {
            v61AcXh = { visible: true, x: xA, y: yA, price: acC.close, time: acC.time };
            v61PaintAutoChartCrosshairUi(xA, yA, acC.close, acC.time);
            return;
          }
        }
      }
      v61AcXh.visible = false;
      v61PaintAutoChartCrosshairUi(0, 0, 0, 0);
    };

    (function bindAutoChartCrosshairV61() {
      var wrap = document.getElementById('acChartWrap');
      if (!wrap || wrap.__v61XhBound) return;
      wrap.__v61XhBound = true;
      var acHoldTmr = null, acDragging = false, startPt = null;

      function getAcPt(ev) {
        var r = wrap.getBoundingClientRect();
        var s = (ev.touches && ev.touches[0]) ? ev.touches[0] : ev;
        return { x: s.clientX - r.left, y: s.clientY - r.top };
      }
      function updateAcXhAt(px, py, isMoving) {
        if (!autoChart || !autoChart.chart || !autoChart.series || !autoChart.candles.length) return;
        var tRaw = null, pRaw = null;
        try { tRaw = autoChart.chart.timeScale().coordinateToTime(px); } catch (e) {}
        try { pRaw = autoChart.series.coordinateToPrice(py); } catch (e) {}
        var idx = tRaw ? findNearestCandleIdxByTime(autoChart.candles, Number(tRaw)) : (autoChart.candles.length - 1);
        if (idx < 0) idx = autoChart.candles.length - 1;
        var bar = autoChart.candles[idx];
        var exactPx = (pRaw !== null && isFinite(pRaw)) ? Number(pRaw) : bar.close;
        v61AcXh = { visible: true, x: px, y: py, price: exactPx, time: bar.time };
        if (typeof renderAutoChartOverlays === 'function') renderAutoChartOverlays();
        v61PaintAutoChartCrosshairUi(px, py, exactPx, bar.time);
        if (typeof syncCrosshairAcrossPanes === 'function') {
          syncCrosshairAcrossPanes('AUTO_CHART', bar.time, isMoving);
        }
      }

      wrap.addEventListener('touchstart', function(ev) {
        if (ev.target && ev.target.closest && ev.target.closest('#acXhPlusBtn, #acPosDock')) return;
        var p = getAcPt(ev); startPt = p;
        if (acHoldTmr) clearTimeout(acHoldTmr);
        acHoldTmr = setTimeout(function() {
          acHoldTmr = null; acDragging = true;
          try { if (autoChart.chart) autoChart.chart.applyOptions({ handleScroll: false, handleScale: false }); } catch (e) {}
          updateAcXhAt(p.x, p.y, false);
        }, 220);
      }, { passive: true });
      wrap.addEventListener('touchmove', function(ev) {
        var p = getAcPt(ev);
        if (!acDragging && startPt && Math.hypot(p.x - startPt.x, p.y - startPt.y) > 8) {
          if (acHoldTmr) { clearTimeout(acHoldTmr); acHoldTmr = null; }
          return;
        }
        if (acDragging) {
          ev.preventDefault();
          updateAcXhAt(p.x, p.y, true);
        }
      }, { passive: false });
      wrap.addEventListener('touchend', function() {
        if (acHoldTmr) { clearTimeout(acHoldTmr); acHoldTmr = null; }
        if (acDragging) {
          acDragging = false;
          try { if (autoChart.chart) autoChart.chart.applyOptions({ handleScroll: true, handleScale: true }); } catch (e) {}
          updateAcXhAt(v61AcXh.x, v61AcXh.y, false);
        }
      }, { passive: true });
      setInterval(v61UpdateAutoChartSideMainPriceBar, 1500);
    })();

    /* One-time v60 cleaner: remove any stale broken demo positions with SL<=0 or TP<=0 (never touches Real Delta Bank or Drawings!) */
    (function v60CleanBrokenZeroSlPositions() {
      try {
        if (autoTrade && Array.isArray(autoTrade.positions) && autoTrade.positions.length) {
          var beforeN = autoTrade.positions.length;
          autoTrade.positions = autoTrade.positions.filter(function(p) {
            return p && isFinite(p.sl) && Number(p.sl) > 0 && isFinite(p.tp) && Number(p.tp) > 0;
          });
          if (autoTrade.positions.length !== beforeN && typeof saveAutoTradeState === 'function') {
            saveAutoTradeState();
          }
        }
      } catch (e) {}
    })();


    

    function v62WipeOldAutoStrategies() {}

