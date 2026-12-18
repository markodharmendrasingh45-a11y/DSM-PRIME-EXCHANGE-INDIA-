/* DSM PRIME v84 — 11: बाईं टूलबार पॉपओवर व 1-क्लिक क्विक ट्रेड बार */
    /* ================= UI RENDERERS & POPOVERS ================= */
    function closeAllPopovers() {
      tfMenuOpen = false;
      elTfPopover.classList.remove('open');
      elTfBtn.classList.remove('active');

      chartTypeMenuOpen = false;
      if (elChartTypePopover) elChartTypePopover.classList.remove('open');
      if (elChartTypeBtn) elChartTypeBtn.classList.remove('active');

      symMenuOpen = false;
      elSymPopover.classList.remove('open');
      elSymTriggerBtn.classList.remove('open');

      drawMenuOpen = false;
      elDrawPopover.classList.remove('open');
      if (!aimMode) elDrawBtn.classList.remove('active');

      if (typeof multiMenuOpen !== 'undefined') {
        multiMenuOpen = false;
        if (elMultiPopover) elMultiPopover.classList.remove('open');
        if (elMultiChartBtn) elMultiChartBtn.classList.toggle('active', multiLayout !== '1');
      }
    }

    function updateDrawCountUi() {
      var cnt = getDrawings().length;
      if (elDrawCountTxt) elDrawCountTxt.textContent = cnt + ' drawn';
    }

    function renderDrawMenu() {
      updateDrawCountUi();
      updateCfgPreview();
      var bl = document.getElementById('btnLongPos');
      var bs = document.getElementById('btnShortPos');
      if (bl) bl.classList.toggle('active', activeToolId === 'longpos' && aimMode === 'place');
      if (bs) bs.classList.toggle('active', activeToolId === 'shortpos' && aimMode === 'place');
      var grid = document.getElementById('drawGrid');
      grid.innerHTML = LINE_TOOLS.map(function(t) {
        return '<button class="draw-tool-opt ' + (activeToolId === t.id && aimMode === 'place' ? 'active' : '') + '" onclick="pickDrawTool(\'' + t.id + '\',event)">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">' + t.svg + '</svg>' +
          '<span>' + t.name + '</span>' +
        '</button>';
      }).join('');
      var popMag = document.getElementById('popMagBtn');
      if (popMag) {
        popMag.classList.toggle('on', snapMode !== 'off');
        popMag.textContent = snapMode === 'p1' ? '🧲 Auto Low P1' : (snapMode === 'all' ? '🧲 Snap All' : '🧲 Snap OFF');
      }
    }

    function updateHudTop() {
      var s = getSymObj();
      elHudSymName.textContent = s.id;
      if (typeof topQuickState !== 'undefined' && topQuickState.open && typeof updateTopQuickTradeBar === 'function') updateTopQuickTradeBar();
      var rnkSuffix = '';
      if (isMainRenkoMode()) {
        rnkSuffix = (chartTypeState.renkoMethod === 'atr')
          ? (' · Renko [ATR, ' + chartTypeState.atrLength + ']')
          : (' · Renko [Traditional, ' + chartTypeState.boxSize + ']');
      }
      elHudMetaRow.textContent = s.id + ' · ' + currentTf + ' · ' + s.exch + rnkSuffix;
      elHudStarBtn.classList.toggle('fav', !!favMap[s.id]);
      elHudLivePx.textContent = s.cur + fmtPrice(s.price, s.id, true);

      var isUp = s.chg24 >= 0;
      if (candles.length) {
        var last = candles[candles.length - 1];
        isUp = last.close >= last.open;
      }
      elHudLiveWrap.className = 'hud-live-px-wrap ' + (isUp ? 'up' : 'dn');
      var backBtn = document.getElementById('hudBackFutBtn');
      if (backBtn) {
        if (s.isOpt) {
          backBtn.textContent = '← ' + (s.und || 'BTC') + 'USD';
          backBtn.classList.add('open');
        } else {
          backBtn.classList.remove('open');
        }
      }
    }

    function updateHudCandle(c) {
      if (!c) return;
      var s = getSymObj();
      var baseRef = (c.isRenko && isFinite(c.prevClose) && c.prevClose > 0) ? c.prevClose : c.open;
      var diff = c.close - baseRef;
      var pct = baseRef ? (diff / baseRef) * 100 : 0;
      var isUp = diff >= 0;
      var sign = diff > 0 ? '+' : '';

      elHudBarPx.textContent = fmtPrice(c.close, s.id, false);
      elHudBarPts.textContent = sign + diff.toFixed(s.dec);
      elHudBarPct.textContent = '(' + sign + pct.toFixed(2) + '%)';
      elHudSubRow.className = 'hud-sub-row ' + (isUp ? 'up' : 'dn');
    }

    function renderSymMenu() {
      var box = document.getElementById('symList');
      box.innerHTML = SYM_LIST.map(function(id) {
        var s = SYMBOLS[id];
        var up = s.chg24 >= 0;
        return '<button class="sym-opt ' + (id === currentSym ? 'active' : '') + '" onclick="selectSym(\'' + id + '\')">' +
          '<div class="sym-opt-left">' +
            '<span class="sym-opt-code">' + s.id + '</span>' +
            '<span class="sym-opt-exch">' + s.name + '</span>' +
          '</div>' +
          '<div class="sym-opt-right">' +
            '<span class="sym-opt-px" id="spx_' + id + '">' + s.cur + fmtPrice(s.price, id, true) + '</span>' +
            '<span class="sym-opt-chg ' + (up ? 'c-up' : 'c-dn') + '" id="schg_' + id + '">' + (up ? '+' : '') + s.chg24.toFixed(2) + '%</span>' +
          '</div>' +
        '</button>';
      }).join('');
    }

    function updateSymMenuRowDom(symId) {
      var s = SYMBOLS[symId];
      if (!s) return;
      var pEl = document.getElementById('spx_' + symId);
      var cEl = document.getElementById('schg_' + symId);
      if (pEl) pEl.textContent = s.cur + fmtPrice(s.price, symId, true);
      if (cEl) {
        var up = s.chg24 >= 0;
        cEl.textContent = (up ? '+' : '') + s.chg24.toFixed(2) + '%';
        cEl.className = 'sym-opt-chg ' + (up ? 'c-up' : 'c-dn');
      }
    }

    function renderTfMenu() {
      var focDescTf = (typeof dsmGetFocusedPaneDesc === 'function') ? dsmGetFocusedPaneDesc() : null;
      var activeTfDisp = focDescTf ? focDescTf.getTfId() : currentTf;
      elTfMiniLbl.textContent = activeTfDisp;
      elTfPopCur.textContent = (typeof multiLayout !== 'undefined' && multiLayout !== '1' && focDescTf) ? (focDescTf.label + ' · ' + activeTfDisp) : activeTfDisp;
      var grid = document.getElementById('tfGrid');
      grid.innerHTML = TIMEFRAMES.map(function(t) {
        return '<button class="tf-opt ' + (t.id === activeTfDisp ? 'active' : '') + '" onclick="selectTf(\'' + t.id + '\')">' + t.label + '</button>';
      }).join('');
    }

    /* ================= EXPORTED WINDOW HANDLERS ================= */
    /* ================= TOP-OPENING 1-CLICK LIMIT / MARKET QUICK TRADE BAR LOGIC ================= */
    var topQuickState = {
      open: false,
      mode: 'limit', /* 'limit' | 'market' */
      lastTapTs: 0,
      singleTapTimer: null
    };

    function getTopQuickTargetPrice(side) {
      var s = getSymObj();
      var livePx = s.price || (candles.length ? candles[candles.length - 1].close : s.seed);
      if (topQuickState.mode === 'market') return Number(livePx.toFixed(s.dec));
      if (xh.visible && isFinite(xh.snapPrice) && xh.snapPrice > 0) {
        return Number(xh.snapPrice.toFixed(s.dec));
      }
      var step = s.isOpt ? Math.max(0.1, Number((livePx * 0.005).toFixed(s.dec))) : Math.max(s.dec === 1 ? 0.5 : 0.05, Number((livePx * 0.0003).toFixed(s.dec)));
      var limPx = side === 'long' ? Math.max(0.1, livePx - step) : (livePx + step);
      return Number(limPx.toFixed(s.dec));
    }

    function updateTopQuickTradeBar() {
      var elBar = document.getElementById('topQuickTradeBar');
      if (!elBar) return;
      var focUid = (typeof focusedPaneIdx !== 'undefined' && focusedPaneIdx > 0 && typeof extraPanes !== 'undefined' && extraPanes[focusedPaneIdx - 1])
        ? extraPanes[focusedPaneIdx - 1].uid : null;
      if (focUid && activeCtxPaneUid !== focUid && typeof withTargetPane === 'function') {
        withTargetPane(focUid, function() { updateTopQuickTradeBar(); });
        return;
      }
      var s = getSymObj();
      var isMkt = (topQuickState.mode === 'market');
      var buyPx = getTopQuickTargetPrice('long');
      var sellPx = getTopQuickTargetPrice('short');

      var elBuyLbl = document.getElementById('tqtBuyLbl');
      var elSellLbl = document.getElementById('tqtSellLbl');
      var elBuyPx = document.getElementById('tqtBuyPx');
      var elSellPx = document.getElementById('tqtSellPx');
      var elModeBtn = document.getElementById('tqtModeBtn');
      var elModeLbl = document.getElementById('tqtModeLbl');
      var elReqM = document.getElementById('tqtReqMargin');
      var elLots = document.getElementById('tqtLots');
      var elLev = document.getElementById('tqtLev');
      var elPct = document.getElementById('tqtMarginPct');

      var symTagTqt = (s && s.id) ? (' · ' + s.id) : '';
      if (elBuyLbl) elBuyLbl.textContent = (isMkt ? '▲ BUY' : '▲ LIMIT BUY') + symTagTqt;
      if (elSellLbl) elSellLbl.textContent = (isMkt ? '▼ SELL' : '▼ LIMIT SELL') + symTagTqt;
      if (elBuyPx) elBuyPx.textContent = '@ $' + fmtPrice(buyPx, currentSym, false);
      if (elSellPx) elSellPx.textContent = '@ $' + fmtPrice(sellPx, currentSym, false);
      if (elModeBtn) elModeBtn.classList.toggle('mkt', isMkt);
      if (elModeLbl) elModeLbl.textContent = isMkt ? 'MARKET' : 'LIMIT';

      var snap = (typeof getPortfolioSnapshot === 'function') ? getPortfolioSnapshot() : { availInr: 2500, totalInr: 2500 };
      var availInr = Math.max(0, Number(snap.availInr) || 0);
      var totalInr = Math.max(availInr, Number(snap.totalInr) || availInr || 1);
      var cfgM = Math.max(50, Number(posCfg.marginInr) || 500);
      var effLev = s.isOpt ? 1 : Math.max(1, Math.min(25, Number(posCfg.leverage) || 10));
      var calc = (typeof calcLotsFor === 'function') ? calcLotsFor(buyPx, Math.min(cfgM, availInr > 0 ? availInr : cfgM), effLev, currentSym) : { lots: 1, perLotTotalInr: cfgM };
      var lots = Math.max(0, calc.lots || 0);
      if (lots < 1 && availInr >= (calc.perLotTotalInr || 999999)) {
        lots = Math.max(1, Math.floor(availInr / Math.max(1, calc.perLotTotalInr)));
      }
      var reqInr = lots > 0 ? (lots * calc.perLotTotalInr) : (calc.perLotTotalInr || cfgM);
      var reqUsd = reqInr / USD_INR;
      var usedPct = totalInr > 0 ? Math.min(100, (reqInr / totalInr) * 100) : 0;

      if (elReqM) elReqM.textContent = '₹' + Math.round(reqInr).toLocaleString('en-IN') + ' ($' + reqUsd.toFixed(1) + ')';
      if (elLots) elLots.textContent = lots > 0 ? (lots + 'L') : '1L (न्यूनतम)';
      if (elLev) elLev.textContent = effLev + 'x';
      if (elPct) {
        elPct.textContent = usedPct.toFixed(1) + '%';
        elPct.className = 'tqt-mv ' + (usedPct > 80 ? 'warn' : 'up');
      }
    }

    function setTopQuickBarOpen(openFlag) {
      topQuickState.open = !!openFlag;
      var elBar = document.getElementById('topQuickTradeBar');
      if (elBar) {
        var rplOpen = !!(document.getElementById('replayBar') && document.getElementById('replayBar').classList.contains('open'));
        var aimOpen = !!(elAimBar && elAimBar.classList.contains('open'));
        elBar.classList.toggle('open', topQuickState.open);
        elBar.classList.toggle('shifted', pattiOpen);
        elBar.classList.toggle('lifted', rplOpen || aimOpen);
        if (topQuickState.open) updateTopQuickTradeBar();
      }
      /* v110 Locked Layout: ONLY toggle top bar if user explicitly enabled auto-hide! Otherwise keep 100% locked! */
      var _isAutoHide110 = !!(document.body && document.body.classList.contains('v74-autohide-top'));
      if (_isAutoHide110) {
        var elNav = document.getElementById('dsmWinNavBar');
        if (elNav) elNav.classList.toggle('v74-nav-open', topQuickState.open);
        if (document.body) document.body.classList.toggle('v87-nav-showing', !!topQuickState.open);
      }
    }

    function handleTopQuickBarEmptyTap() {
      var now = Date.now();
      if (topQuickState.lastTapTs && (now - topQuickState.lastTapTs) < 320) {
        if (topQuickState.singleTapTimer) { clearTimeout(topQuickState.singleTapTimer); topQuickState.singleTapTimer = null; }
        topQuickState.lastTapTs = 0;
        setTopQuickBarOpen(true);
        if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
        return;
      }
      topQuickState.lastTapTs = now;
      if (topQuickState.open) {
        if (topQuickState.singleTapTimer) clearTimeout(topQuickState.singleTapTimer);
        topQuickState.singleTapTimer = setTimeout(function() {
          topQuickState.singleTapTimer = null;
          setTopQuickBarOpen(false);
        }, 250);
      }
    }

    window.toggleTopQuickMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      topQuickState.mode = (topQuickState.mode === 'limit') ? 'market' : 'limit';
      updateTopQuickTradeBar();
      if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
    };

    window.cycleTopQuickMargin = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var steps = [100, 200, 300, 400, 500];
      var cur = Number(posCfg.marginInr) || 500;
      var next = steps[0];
      for (var i = 0; i < steps.length; i++) {
        if (steps[i] > cur + 1) { next = steps[i]; break; }
      }
      posCfg.marginInr = next;
      try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}
      var elCfgM = document.getElementById('cfgMarginInr');
      if (elCfgM) elCfgM.value = String(next);
      updateTopQuickTradeBar();
      showSmartToast('💰 मार्जिन: ₹' + next.toLocaleString('en-IN'));
    };

    window.cycleTopQuickLev = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var s = getSymObj();
      if (s.isOpt) { showSmartToast('ऑप्शन में लीवरेज 1x स्थिर रहता है'); return; }
      var levs = [5, 10, 15, 20, 25];
      var cur = Math.min(25, Number(posCfg.leverage) || 10);
      var idx = levs.indexOf(cur);
      var next = levs[(idx + 1) % levs.length];
      posCfg.leverage = next;
      try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}
      var elCfgL = document.getElementById('cfgLeverage');
      if (elCfgL) elCfgL.value = String(next);
      updateTopQuickTradeBar();
      showSmartToast('⚡ लीवरेज: ' + next + 'x');
    };

    window.executeTopQuickTrade = function(side, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var focUid = (typeof focusedPaneIdx !== 'undefined' && focusedPaneIdx > 0 && extraPanes[focusedPaneIdx - 1]) ? extraPanes[focusedPaneIdx - 1].uid : null;
      withTargetPane(focUid, function() {
        var s = getSymObj();
        var livePx = s.price || (candles.length ? candles[candles.length - 1].close : s.seed);
        var entryPx = getTopQuickTargetPrice(side);
        var nowT = candles.length ? candles[candles.length - 1].time : Math.floor(Date.now() / 1000);
        var effLev = s.isOpt ? 1 : Math.max(1, Math.min(25, Number(posCfg.leverage) || 10));

        var isRealProf = ((window.__DSM_APP_MODE || 'manual') === 'real') && !!(typeof brokerState !== 'undefined' && brokerState && brokerState.connected);
        var snapChk = (typeof getPortfolioSnapshot === 'function') ? getPortfolioSnapshot() : { availInr: 500 };
        var availInr = isRealProf
          ? Math.max(0, Number((brokerState.wallet && brokerState.wallet.available_usd || 0) * (Number(USD_INR) || 85)))
          : Math.max(0, Number(snapChk.availInr) || 0);
        var reqMarginTarget = Math.max(50, Number(posCfg.marginInr) || 500);
        var effMargin = Math.min(reqMarginTarget, availInr);
        var realCalc = calcLotsFor(entryPx, effMargin, effLev, currentSym);
        /* v81 Unlock Manual: if ₹500 wallet is healthy but default 10x leverage can't fit 1 lot (e.g. BTC), cleanly step up leverage up to 200x! */
        if (!isRealProf && !s.isOpt && realCalc.lots < 1 && availInr >= 40) {
          var stepLevs = [25, 50, 100, 150, 200];
          for (var li = 0; li < stepLevs.length; li++) {
            if (stepLevs[li] <= effLev) continue;
            var tryC = calcLotsFor(entryPx, availInr, stepLevs[li], currentSym);
            if (tryC.lots >= 1) { effLev = stepLevs[li]; effMargin = availInr; realCalc = tryC; break; }
          }
        }
        if (!isRealProf && realCalc.lots < 1 && typeof checkDemoWalletAutoReload === 'function' && checkDemoWalletAutoReload('क्विक ऑर्डर में लॉट कम पड़ने पर', currentSym, effLev, 'manual')) {
          snapChk = getPortfolioSnapshot();
          availInr = Math.max(0, Number(snapChk.availInr) || 0);
          effMargin = Math.min(reqMarginTarget, availInr);
          realCalc = calcLotsFor(entryPx, effMargin, effLev, currentSym);
        }

        if (realCalc.lots < 1 || (realCalc.lots * realCalc.perLotTotalInr) > availInr + 0.5) {
          var sugTxt = realCalc.suggestLev ? (' · ' + realCalc.suggestLev + 'x लीवरेज चुनें') : '';
          showSmartToast('⛔ उपलब्ध फंड कम है: ₹' + Math.floor(availInr) + ' · 1 लॉट लागत ₹' + Math.ceil(realCalc.perLotTotalInr) + sugTxt);
          return;
        }

        var finalLots = realCalc.lots;
        var finalUsedInr = Number((finalLots * realCalc.perLotTotalInr).toFixed(2));
        var sltp = computeSmartSlTp(side, entryPx, nowT, posCfg.strategy || 'st1001');
        var finalSl = sltp.sl, finalTp = sltp.tp;

        if (topQuickState.mode === 'market') {
          /* v85 Fix: In REAL Delta profile, send order directly to Mumbai VPS WITHOUT creating a fake duplicate local box! */
          if (isRealProf && typeof brokerRouteManualOrder === 'function') {
            brokerRouteManualOrder({ symbol: s.id, side: side, size: finalLots, order_type: 'market_order', leverage: effLev });
            showSmartToast((side === 'long' ? '🔗 रियल बाय भेजा: ' : '🔗 रियल सेल भेजा: ') + finalLots + 'L');
            return;
          }
          var mPos = createSmartPosition(side === 'long' ? 'longpos' : 'shortpos', { t: nowT, p: entryPx });
          if (!mPos) return;
          mPos.lots = finalLots;
          mPos.marginInr = finalUsedInr;
          mPos.marginUsd = finalUsedInr / USD_INR;
          mPos.leverage = effLev;
          mPos.pts[2].p = finalSl;
          mPos.pts[1].p = finalTp;
          mPos.initRisk = Math.max(0.2, Math.abs(entryPx - finalSl));
          mPos.autoTrail = !!posCfg.autoTrail;
          mPos.autoExtend = !!posCfg.autoExtend;
          saveDrawings();
          renderDrawings();
          updatePosDock();
          if (walletOpen) renderWalletPanel();
          showSmartToast((side === 'long' ? '🟢 मार्केट बाय: ' : '🔴 मार्केट सेल: ') + finalLots + 'L @ $' + fmtPrice(entryPx, currentSym, false));
        } else {
          var triggerDir = (entryPx <= livePx) ? 'lte' : 'gte';
          var limOrd = {
            id: 'LIM' + Date.now() + Math.floor(Math.random() * 999),
            type: 'limitorder',
            orderType: 'limit',
            side: side,
            triggerDir: triggerDir,
            pts: [{ t: nowT, p: entryPx }],
            slPrice: finalSl,
            tpPrice: finalTp,
            slMode: 'auto',
            strategy: posCfg.strategy || 'st1001',
            marginInr: finalUsedInr,
            marginUsd: finalUsedInr / USD_INR,
            leverage: effLev,
            lots: finalLots,
            autoTrail: !!posCfg.autoTrail,
            autoExtend: !!posCfg.autoExtend,
            locked: false,
            color: side === 'long' ? '#00F5A0' : '#FF3355',
            width: 2,
            style: 'dashed',
            opacity: 1
          };
          getDrawings().push(limOrd);
          saveDrawings();
          renderDrawings();
          renderPendingLimitDocks();
          if (walletOpen) renderWalletPanel();
          if (typeof brokerRouteManualOrder === 'function') {
            brokerRouteManualOrder({ symbol: s.id, side: side, size: limOrd.lots, order_type: 'limit_order', limit_price: entryPx, leverage: effLev, sl_price: finalSl, tp_price: finalTp });
          }
          showSmartToast((side === 'long' ? '🟢 लिमिट इंस्टेंट बाय: ' : '🔴 लिमिट इंस्टेंट सेल: ') + finalLots + 'L @ $' + fmtPrice(entryPx, currentSym, false));
        }
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
        updateTopQuickTradeBar();
      });
    };

    window.toggleLeftPatti = function() {
      pattiOpen = !pattiOpen;
      if (document.body) document.body.classList.toggle('v69-patti-closed', !pattiOpen);
      elPatti.classList.toggle('open', pattiOpen);
      elToggle.classList.toggle('open', pattiOpen);
      elChartHud.classList.toggle('shifted', pattiOpen);
      if (elTvBrandBadge) elTvBrandBadge.classList.toggle('shifted', pattiOpen);
      var elTqtBarShift = document.getElementById('topQuickTradeBar');
      if (elTqtBarShift) elTqtBarShift.classList.toggle('shifted', pattiOpen);
      elSymPopover.classList.toggle('shifted', pattiOpen);
      if (elWalletPanel) elWalletPanel.classList.toggle('patti-closed', !pattiOpen);
      if (elOptChainPanel) elOptChainPanel.classList.toggle('patti-closed', !pattiOpen);
      if (typeof elAutoTradePanel !== 'undefined' && elAutoTradePanel) elAutoTradePanel.classList.toggle('patti-closed', !pattiOpen);
      if (typeof elCalcPanel !== 'undefined' && elCalcPanel) elCalcPanel.classList.toggle('patti-closed', !pattiOpen);
      if (typeof elNewsPanel !== 'undefined' && elNewsPanel) elNewsPanel.classList.toggle('patti-closed', !pattiOpen);
      if (typeof elBrokerPanel !== 'undefined' && elBrokerPanel) elBrokerPanel.classList.toggle('patti-closed', !pattiOpen);
      if (typeof syncReplayBotPattiPos === 'function') syncReplayBotPattiPos();
      if (!pattiOpen) {
        tfMenuOpen = false; elTfPopover.classList.remove('open'); elTfBtn.classList.remove('active');
        drawMenuOpen = false; elDrawPopover.classList.remove('open');
        if (!aimMode) elDrawBtn.classList.remove('active');
      }
      if (selectedId && !aimMode) positionFloatBar();
    };


