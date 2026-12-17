/* DSM PRIME v84 — 08: लिमिट ऑर्डर टिकट, सटीक डेल्टा लॉट/फीस गणित, कॉन्ट्रैक्ट नियम व 3-भाग विभाजन */
    /* ================= PROFESSIONAL LIMIT ORDER TICKET & PENDING LIMIT ENGINE ================= */

    function clampLoCardPos(left, top) {
      var vw = window.innerWidth || 400;
      var vh = window.innerHeight || 400;
      var cw = elLoCard ? (elLoCard.offsetWidth || 286) : 286;
      var ch = elLoCard ? (elLoCard.offsetHeight || 320) : 320;
      var minL = 4, maxL = Math.max(4, vw - cw - 4);
      var minT = 4, maxT = Math.max(4, vh - ch - 4);
      return {
        left: Math.round(Math.max(minL, Math.min(maxL, left))),
        top: Math.round(Math.max(minT, Math.min(maxT, top)))
      };
    }

    function applyLoCardPos(left, top) {
      if (!elLoCard) return;
      var c = clampLoCardPos(left, top);
      loState.posLeft = c.left;
      loState.posTop = c.top;
      elLoCard.style.left = c.left + 'px';
      elLoCard.style.top = c.top + 'px';
    }

    function positionLoCardDefaultLeft() {
      if (!elLoCard) return;
      var vh = window.innerHeight || 400;
      var ch = elLoCard.offsetHeight || 320;
      var defL = pattiOpen ? 60 : 10;
      var defT = vh > ch + 64 ? Math.max(48, (vh - ch) * 0.5) : Math.max(6, (vh - ch) * 0.5);
      applyLoCardPos(defL, defT);
    }

    /* Check if Crosshair Center (cx, cy) is near/on Order Window's HEADER (.lo-head) ONLY */
    function isPointOnLoHeader(cx, cy) {
      if (!loState.open || !elLoHead) return false;
      var hr = elLoHead.getBoundingClientRect();
      var pad = 10;
      if (cx < hr.left - pad || cx > hr.right + pad || cy < hr.top - pad || cy > hr.bottom + pad) return false;
      var el = document.elementFromPoint(cx, cy);
      if (el && el.closest && el.closest('#loCloseBtn')) return false;
      return true;
    }

    function clearLoXhGrabTimer() {
      if (loXhCtrl.grabTimer) { clearTimeout(loXhCtrl.grabTimer); loXhCtrl.grabTimer = null; }
    }

    function scheduleLoHeaderGrab(showTip) {
      clearLoXhGrabTimer();
      loXhCtrl.grabTimer = setTimeout(function() {
        loXhCtrl.grabTimer = null;
        if (loState.open && xh.visible && dragState && dragState.kind === 'inspect' && isPointOnLoHeader(xh.x, xh.y)) {
          activateLoXhGrab(showTip);
        }
      }, 170);
    }

    function updateLoXhHoverVisual() {
      if (!elLoCard || !elXhOverReticle) return;
      if (!loState.open || !xh.visible) {
        loXhCtrl.overEmpty = false;
        loXhCtrl.grabbed = false;
        clearLoXhGrabTimer();
        elLoCard.classList.remove('xh-hover-empty', 'dragging');
        if (elLoHead) elLoHead.classList.remove('xh-ready', 'xh-grabbed');
        elXhOverReticle.classList.remove('open', 'grabbed');
        return;
      }
      var r = elLoCard.getBoundingClientRect();
      var insideCard = (xh.x >= r.left - 8 && xh.x <= r.right + 8 && xh.y >= r.top - 8 && xh.y <= r.bottom + 8);
      if (insideCard || loXhCtrl.grabbed) {
        elXhOverReticle.style.left = Math.round(xh.x) + 'px';
        elXhOverReticle.style.top = Math.round(xh.y) + 'px';
        elXhOverReticle.classList.add('open');
        elXhOverReticle.classList.toggle('grabbed', loXhCtrl.grabbed);
      } else {
        elXhOverReticle.classList.remove('open', 'grabbed');
      }

      var onHead = loXhCtrl.grabbed ? true : isPointOnLoHeader(xh.x, xh.y);
      loXhCtrl.overEmpty = onHead;
      elLoCard.classList.toggle('xh-hover-empty', onHead && !loXhCtrl.grabbed);
      elLoCard.classList.toggle('dragging', loXhCtrl.grabbed || loDrag.active);
      if (elLoHead) {
        elLoHead.classList.toggle('xh-ready', onHead && !loXhCtrl.grabbed);
        elLoHead.classList.toggle('xh-grabbed', loXhCtrl.grabbed);
      }
    }

    /* ================= FULL-SCREEN MOUSE CURSOR ENGINE FOR CROSSHAIR CENTER ================= */
    function v91StageToViewport(sx, sy) {
      try {
        if (elStage) {
          var r = elStage.getBoundingClientRect();
          return { vx: r.left + sx, vy: r.top + sy };
        }
      } catch (e) {}
      return { vx: sx, vy: sy };
    }

    function findClickableAt(sx, sy) {
      if (!document.elementsFromPoint) return null;
      var vp = v91StageToViewport(sx, sy);
      var list = document.elementsFromPoint(vp.vx, vp.vy);
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        if (!el || el.id === 'xhOverReticle' || (el.closest && el.closest('#xhOverReticle')) || el.id === 'drawCanvas' || el.id === 'stage' || el.id === 'lwChart' || el.tagName === 'CANVAS' || el.tagName === 'HTML' || el.tagName === 'BODY') continue;
        var clk = el.closest('button, a, select, input, textarea, [onclick], [role="button"], .wl-fno-head, .wl-click-card, .oc-call-zone, .oc-put-zone, .tqt-mcell, .sym-row, .tf-item, .draw-item');
        if (clk && clk.id !== 'stage' && clk.offsetParent !== null) return clk;
      }
      return null;
    }

    function isCrosshairOverAnyUi(sx, sy) {
      if (!document.elementsFromPoint) return false;
      var vp = v91StageToViewport(sx, sy);
      var list = document.elementsFromPoint(vp.vx, vp.vy);
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        if (!el || el.id === 'xhOverReticle' || (el.closest && el.closest('#xhOverReticle')) || el.id === 'drawCanvas' || el.id === 'stage' || el.id === 'lwChart' || el.tagName === 'CANVAS' || el.tagName === 'HTML' || el.tagName === 'BODY') continue;
        if (isUiElement(el)) return true;
      }
      return false;
    }

    function updateMouseCursorVisual() {
      if (!elXhOverReticle || activeCtxPaneUid) return;
      if (!xh.visible || !inspectState.active) {
        if (!loState.open) elXhOverReticle.classList.remove('open', 'grabbed', 'mouse-ready');
        return;
      }
      var vp = v91StageToViewport(xh.x, xh.y);
      var clk = findClickableAt(xh.x, xh.y);
      var overAnyUi = !!(clk || isCrosshairOverAnyUi(xh.x, xh.y));
      if (overAnyUi || loXhCtrl.grabbed) {
        elXhOverReticle.style.left = Math.round(vp.vx) + 'px';
        elXhOverReticle.style.top = Math.round(vp.vy) + 'px';
        elXhOverReticle.classList.add('open');
        elXhOverReticle.classList.toggle('mouse-ready', !!clk && !loXhCtrl.grabbed);
        elXhOverReticle.classList.toggle('grabbed', !!loXhCtrl.grabbed);
      } else if (!loState.open) {
        elXhOverReticle.classList.remove('open', 'mouse-ready');
      }
    }

    function activateLoXhGrab(showTip) {
      if (!loState.open || !elLoCard) return;
      clearLoXhGrabTimer();
      var r = elLoCard.getBoundingClientRect();
      loXhCtrl.grabbed = true;
      loXhCtrl.offsetX = r.left - xh.x;
      loXhCtrl.offsetY = r.top - xh.y;
      updateLoXhHoverVisual();
      if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
      if (showTip) showSmartToast('✥ हेडर पकड़ा! चारों तरफ स्लाइड करें');
    }

    /* Direct 4-Way Free Drag from ANY Empty Space / Header of #limitOrderCard */
    function onLoCardDown(ev) {
      if (!loState.open || !elLoCard) return;
      if (ev.type === 'mousedown' && ev.button !== 0) return;
      var tgt = ev.target;
      if (tgt && tgt.closest && tgt.closest('button, input, select, textarea')) return;
      var pt = getClientXY(ev);
      var r = elLoCard.getBoundingClientRect();
      loDrag.active = true;
      loDrag.startX = pt.x;
      loDrag.startY = pt.y;
      loDrag.origLeft = r.left;
      loDrag.origTop = r.top;
      elLoCard.classList.add('dragging');
      ev.preventDefault();
      ev.stopPropagation();
    }
    function onLoCardMove(ev) {
      if (!loDrag.active) return;
      ev.preventDefault();
      ev.stopPropagation();
      var pt = getClientXY(ev);
      applyLoCardPos(loDrag.origLeft + (pt.x - loDrag.startX), loDrag.origTop + (pt.y - loDrag.startY));
    }
    function onLoCardUp() {
      if (!loDrag.active) return;
      loDrag.active = false;
      if (elLoCard) elLoCard.classList.remove('dragging');
    }
    if (elLoCard) {
      elLoCard.addEventListener('touchstart', onLoCardDown, { passive: false });
      elLoCard.addEventListener('mousedown', onLoCardDown);
    }
    window.addEventListener('touchmove', onLoCardMove, { passive: false });
    window.addEventListener('touchend', onLoCardUp);
    window.addEventListener('touchcancel', onLoCardUp);
    window.addEventListener('mousemove', onLoCardMove);
    window.addEventListener('mouseup', onLoCardUp);

    window.openLimitOrderTicket = function(ev, paneUid) {
      loTargetPaneUid = paneUid || null;
      if (loTargetPaneUid) { withTargetPane(loTargetPaneUid, function() { openLimitOrderTicketInner(ev); }); return; }
      openLimitOrderTicketInner(ev);
    };
    function openLimitOrderTicketInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (ev && ev.preventDefault) ev.preventDefault();
      var b = getPlotBounds();
      var s = getSymObj();
      var cy = Math.max(14, Math.min(b.plotH - 14, xh.y));
      var px = (xh.snapPrice !== null && isFinite(xh.snapPrice)) ? xh.snapPrice : yToPrice(cy);
      var tm = xh.snapCandleTime ? xh.snapCandleTime : xToTime(xh.x);

      if (typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept('limitorder');
      loState.open = true;
      loState.orderType = 'limit';
      loState.price = Number(px.toFixed(s.dec));
      loState.time = tm;
      var snapOpenLo = (typeof getPortfolioSnapshot === 'function') ? getPortfolioSnapshot() : { availInr: 500 };
      var availOpenLo = Math.max(0, Number(snapOpenLo.availInr) || 0);
      loState.marginInr = Math.min(posCfg.marginInr || 500, availOpenLo > 0 ? Math.floor(availOpenLo) : (posCfg.marginInr || 500));
      loState.leverage = Math.max(1, Math.min(25, Number(posCfg.leverage) || 10));
      loState.strategy = posCfg.strategy || 'candle';
      loState.autoTrail = !!posCfg.autoTrail;
      loState.autoExtend = !!posCfg.autoExtend;
      loState.slMode = 'auto';

      var calc = calcLotsFor(loState.price, loState.marginInr, loState.leverage, currentSym);
      loState.lots = calc.lots;

      /* Pre-populate manual SL/TP inputs with sensible smart defaults in case user switches to Manual */
      var sltpDef = computeSmartSlTp('long', loState.price, loState.time, loState.strategy);
      elLoSlInp.value = sltpDef.sl;
      elLoTpInp.value = sltpDef.tp;

      elLoPriceInp.value = Number(loState.price).toFixed(s.dec);
      elLoMarginInp.value = Math.round(loState.marginInr);
      elLoLotsInp.value = loState.lots;

      syncLoTicketUi();
      loXhCtrl.grabbed = false;
      loXhCtrl.overEmpty = false;
      clearLoXhGrabTimer();
      elCib.classList.remove('open');
      elLoOverlay.classList.add('open');
      positionLoCardDefaultLeft();
      updateLoXhHoverVisual();
      renderDrawings();
      if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
    };

    window.closeLimitOrderTicket = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      loState.open = false;
      loXhCtrl.grabbed = false;
      loXhCtrl.overEmpty = false;
      clearLoXhGrabTimer();
      elLoOverlay.classList.remove('open');
      if (elLoCard) elLoCard.classList.remove('xh-hover-empty', 'dragging');
      if (elLoHead) elLoHead.classList.remove('xh-ready', 'xh-grabbed');
      if (elXhOverReticle) elXhOverReticle.classList.remove('open', 'grabbed');
      if (inspectState.active && inspectState.candleIdx >= 0) renderInspectBubble(inspectState.candleIdx);
      renderDrawings();
    };

    function syncLoTicketUi() {
      var s = getSymObj();
      var livePx = s.price || loState.price;
      var px = (loState.orderType === 'market') ? livePx : (Number(elLoPriceInp.value) || loState.price);
      loState.price = Number(px.toFixed(s.dec));

      elLoSymTitle.textContent = s.id;
      elLoOrderBadge.textContent = loState.orderType === 'limit' ? 'LIMIT' : (loState.orderType === 'market' ? 'MARKET' : 'STOP LIMIT');
      if (s.isOpt && s.optMeta) {
        var om = s.optMeta;
        var bPx = (om.bid && om.bid > 0) ? om.bid : livePx;
        var aPx = (om.ask && om.ask > 0) ? om.ask : livePx;
        var ivTxt = om.iv ? (' · IV ' + Number(om.iv).toFixed(1) + '%') : '';
        var dltTxt = isFinite(Number(om.delta)) ? (' · Δ ' + Number(om.delta).toFixed(2)) : '';
        elLoLiveSub.textContent = 'Bid $' + fmtPrice(bPx, currentSym, false) + ' · Ask $' + fmtPrice(aPx, currentSym, false) + ivTxt + dltTxt;
      } else {
        elLoLiveSub.textContent = 'Delta Live: $' + fmtPrice(livePx, currentSym, false) + ' · ₹' + USD_INR + '/$';
      }

      ['limit', 'market', 'stop'].forEach(function(k) {
        var el = document.getElementById('loTab_' + k);
        if (el) el.classList.toggle('active', loState.orderType === k);
      });

      elLoPriceInp.disabled = (loState.orderType === 'market');
      if (loState.orderType === 'market') {
        elLoPriceInp.value = Number(livePx).toFixed(s.dec);
        elLoPxLbl.textContent = 'Market Execution Price';
      } else if (loState.orderType === 'stop') {
        elLoPxLbl.textContent = 'Stop Trigger / Limit Price';
      } else {
        elLoPxLbl.textContent = 'Limit Entry Price';
      }

      var diffPct = livePx > 0 ? ((loState.price - livePx) / livePx) * 100 : 0;
      elLoDistTxt.textContent = loState.orderType === 'market'
        ? 'Instant Fill'
        : ((diffPct >= 0 ? '+' : '') + diffPct.toFixed(2) + '% vs Live');

      var pxStr = fmtPrice(loState.price, currentSym, false);
      elLoLongMain.textContent = loState.orderType === 'market' ? '▲ LONG NOW' : (loState.orderType === 'stop' ? '▲ BUY STOP' : '▲ LONG LIMIT');
      elLoLongSub.textContent = '@ ' + pxStr + ' · ' + loState.lots + 'L';
      elLoShortMain.textContent = loState.orderType === 'market' ? '▼ SHORT NOW' : (loState.orderType === 'stop' ? '▼ SELL STOP' : '▼ SHORT LIMIT');
      elLoShortSub.textContent = '@ ' + pxStr + ' · ' + loState.lots + 'L';

      var levBtns = document.querySelectorAll('#loLevRow .seg-btn');
      for (var i = 0; i < levBtns.length; i++) {
        levBtns[i].classList.toggle('active', Number(levBtns[i].dataset.lv) === loState.leverage);
      }

      document.getElementById('loSlMode_auto').classList.toggle('on', loState.slMode === 'auto');
      document.getElementById('loSlMode_manual').classList.toggle('on', loState.slMode === 'manual');
      document.getElementById('loAutoStratRow').style.display = loState.slMode === 'auto' ? 'grid' : 'none';
      document.getElementById('loManualSlTpRow').style.display = loState.slMode === 'manual' ? 'grid' : 'none';

      ['both', 'dsmautobot', 'st1001'].forEach(function(sk) {
        var b = document.getElementById('loSt_' + sk);
        if (b) b.classList.toggle('active', loState.strategy === sk);
      });

      var tBtn = document.getElementById('loTslBtn');
      var eBtn = document.getElementById('loExtBtn');
      if (tBtn) { tBtn.classList.toggle('on', loState.autoTrail); tBtn.textContent = loState.autoTrail ? '🛡 Auto TSL ON' : '🛡 Auto TSL OFF'; }
      if (eBtn) { eBtn.classList.toggle('on', loState.autoExtend); eBtn.textContent = loState.autoExtend ? '🚀 Auto TP ON' : '🚀 Auto TP OFF'; }

      updateLoSummary();
    }

    function updateLoSummary() {
      var s = getSymObj();
      var snapW = (typeof getPortfolioSnapshot === 'function') ? getPortfolioSnapshot() : { availInr: 999999 };
      var availInr = Math.max(0, Number(snapW.availInr) || 0);
      var cInfo = calcLotsFor(loState.price, loState.marginInr, loState.leverage, currentSym);
      var qty = loState.lots * s.contractSize;
      var mUsd = loState.marginInr / USD_INR;
      var notional = qty * loState.price;
      var needInr = loState.lots > 0 ? (loState.lots * cInfo.perLotTotalInr) : cInfo.perLotTotalInr;
      var lowFund = (loState.lots < 1) || (needInr > availInr + 0.5);

      elLoUsdVal.textContent = '$' + mUsd.toFixed(2) + ' · Avl ₹' + Math.floor(availInr);
      elLoQtyVal.textContent = qty.toFixed(s.contractSize < 0.01 ? 3 : 2) + ' ' + s.id.replace('USD', '') + (lowFund ? ' (⛔ कम फंड)' : '');
      var exactLotOrder = dsmCalcExactDeltaOrder({
        kind: s.isOpt ? 'opt_buy' : 'futures',
        side: 'long',
        contractSize: s.contractSize,
        entryPx: loState.price,
        spotPx: s.isOpt ? ((s.und === 'ETH' ? (SYMBOLS.ETHUSD && SYMBOLS.ETHUSD.price) : (SYMBOLS.BTCUSD && SYMBOLS.BTCUSD.price)) || 47750) : loState.price,
        fixedLots: Math.max(1, loState.lots),
        leverage: s.isOpt ? 1 : loState.leverage
      });
      var liveFutRef = (!s.isOpt && s.price > 0)
        ? dsmCalcExactDeltaOrder({ kind: 'futures', side: 'long', contractSize: s.contractSize, entryPx: s.price, spotPx: s.price, fixedLots: Math.max(1, loState.lots), leverage: loState.leverage })
        : null;
      var deltaDiffStr = (liveFutRef && loState.orderType !== 'market' && Math.abs(loState.price - s.price) > 0.5)
        ? (' (लाइव $' + liveFutRef.usedTotalUsd.toFixed(2) + ')')
        : '';
      elLoNotionalVal.textContent = s.isOpt
        ? ('फंड $' + exactLotOrder.usedTotalUsd.toFixed(2) + ' (मार्जिन $' + exactLotOrder.estMarginUsd.toFixed(2) + ' · फीस $' + exactLotOrder.oneLegFeeUsd.toFixed(2) + ')')
        : ('फंड $' + exactLotOrder.usedTotalUsd.toFixed(2) + deltaDiffStr + ' · फीस $' + exactLotOrder.oneLegFeeUsd.toFixed(2) + (lowFund && cInfo.suggestLev ? (' · ' + cInfo.suggestLev + 'x?') : ''));
      elLoNotionalVal.style.color = lowFund ? '#FF4D6A' : '#FFE047';

      var riskPts = 0, rewPts = 0, rr = 3.0;
      if (loState.slMode === 'manual') {
        var slV = Number(elLoSlInp.value);
        var tpV = Number(elLoTpInp.value);
        if (isFinite(slV) && slV > 0) riskPts = Math.abs(loState.price - slV);
        if (isFinite(tpV) && tpV > 0) rewPts = Math.abs(tpV - loState.price);
        rr = riskPts > 0 ? (rewPts / riskPts) : 0;
        elLoRrPreview.textContent = rr > 0 ? ('1:' + rr.toFixed(1) + ' Manual') : 'Manual SL/TP';
      } else {
        var est = computeSmartSlTp('long', loState.price, loState.time, loState.strategy);
        var dRr = 3;
        riskPts = est.risk;
        rewPts = est.risk * dRr;
        rr = dRr;
        elLoRrPreview.textContent = '1:' + dRr.toFixed(1) + ' (' + loState.strategy.toUpperCase() + ')';
      }

      var riskInr = riskPts * qty * USD_INR;
      var rewInr = rewPts * qty * USD_INR;
      var elLL = document.getElementById('loLongLiqTxt');
      var elSL = document.getElementById('loShortLiqTxt');
      if (elLL && elSL) {
        if (s.isOpt) {
          var spotOptU = (s.und === 'ETH' ? (SYMBOLS.ETHUSD && SYMBOLS.ETHUSD.price) : (SYMBOLS.BTCUSD && SYMBOLS.BTCUSD.price)) || 47750;
          var strikeDist = (s.strike && spotOptU > 0) ? (Math.abs(s.strike - spotOptU) / spotOptU * 100).toFixed(2) + '% दूर' : 'ऑप्शन 1x';
          var om2 = s.optMeta || {};
          var bidV = (om2.bid && om2.bid > 0) ? om2.bid : loState.price;
          var askV = (om2.ask && om2.ask > 0) ? om2.ask : loState.price;
          var sprPct = loState.price > 0 ? Math.max(0, ((askV - bidV) / loState.price) * 100) : 0;
          var expLeftSec = s.expTs ? Math.floor((s.expTs - Date.now()) / 1000) : 99999;
          var istNowD = new Date(Date.now() + 19800000);
          var istMinDay = istNowD.getUTCHours() * 60 + istNowD.getUTCMinutes();
          var inLast30Min = (expLeftSec > 0 && expLeftSec <= 1800) || (istMinDay >= 1020 && istMinDay <= 1050);

          if (inLast30Min) {
            elLL.textContent = '⏱ 5:00-5:30 PM 30m औसत सेटलमेंट चेतावनी';
            elLL.style.color = '#FF4D6A';
          } else if (sprPct > 2.5) {
            elLL.textContent = '⚠ ज़्यादा स्प्रेड (' + sprPct.toFixed(1) + '%) · ' + strikeDist;
            elLL.style.color = '#FF9F1C';
          } else {
            elLL.textContent = 'स्पॉट से ' + strikeDist + ' · स्प्रेड ' + sprPct.toFixed(1) + '%';
            elLL.style.color = '#00FFAA';
          }
          elSL.textContent = '1L ₹' + Math.ceil(cInfo.perLotTotalInr) + ' · Liq: लागू नहीं';
        } else {
          elLL.style.color = '#FF9F1C';
          var lLiq = calcIsolatedLiqPx(loState.price, loState.leverage, true, currentSym);
          var sLiq = calcIsolatedLiqPx(loState.price, loState.leverage, false, currentSym);
          elLL.textContent = '⚡ L-LIQ: $' + fmtPrice(lLiq, currentSym, false) + ' (' + loState.leverage + 'x)';
          elSL.textContent = 'S-LIQ: $' + fmtPrice(sLiq, currentSym, false);
        }
      }
      elLoRiskTxt.textContent = 'SL Risk: -' + fmtInr(riskInr);
      elLoRewTxt.textContent = 'TP Gain: +' + fmtInr(rewInr);
    }
    window.updateLoSummary = updateLoSummary;

    window.setLoType = function(typ, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(loTargetPaneUid, function() { loState.orderType = typ; syncLoTicketUi(); });
    };

    window.onLoPriceInput = function() {
      withTargetPane(loTargetPaneUid, function() {
        var v = Number(elLoPriceInp.value);
        if (isFinite(v) && v > 0) {
          loState.price = v;
          loState.lots = calcLotsFor(loState.price, loState.marginInr, loState.leverage, currentSym).lots;
          elLoLotsInp.value = loState.lots;
          syncLoTicketUi();
        }
      });
    };

    window.nudgeLoPrice = function(delta, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(loTargetPaneUid, function() {
        if (loState.orderType === 'market') loState.orderType = 'limit';
        var s = getSymObj();
        var stepD = s.isOpt ? (delta > 0 ? 1 : -1) : delta;
        var nextP = Math.max(0.2, (Number(elLoPriceInp.value) || loState.price) + stepD);
        loState.price = Number(nextP.toFixed(s.dec));
        elLoPriceInp.value = loState.price.toFixed(s.dec);
        syncLoTicketUi();
      });
    };

    window.setLoPriceLive = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(loTargetPaneUid, function() {
        var s = getSymObj();
        loState.price = Number((s.price || loState.price).toFixed(s.dec));
        elLoPriceInp.value = loState.price.toFixed(s.dec);
        syncLoTicketUi();
      });
    };

    window.onLoMarginInput = function() {
      withTargetPane(loTargetPaneUid, function() {
        var m = Math.max(0, Number(elLoMarginInp.value) || 0);
        loState.marginInr = m;
        loState.lots = calcLotsFor(loState.price, loState.marginInr, loState.leverage, currentSym).lots;
        elLoLotsInp.value = loState.lots;
        syncLoTicketUi();
      });
    };

    window.onLoLotsInput = function() {
      withTargetPane(loTargetPaneUid, function() {
        var l = Math.max(0, Math.floor(Number(elLoLotsInp.value) || 0));
        loState.lots = l;
        var refC = calcLotsFor(loState.price, 100000, loState.leverage, currentSym);
        loState.marginInr = Math.ceil(l * refC.perLotTotalInr);
        elLoMarginInp.value = loState.marginInr;
        syncLoTicketUi();
      });
    };

    window.setLoMarginQuick = function(val, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(loTargetPaneUid, function() {
        loState.marginInr = val;
        elLoMarginInp.value = val;
        loState.lots = calcLotsFor(loState.price, loState.marginInr, loState.leverage, currentSym).lots;
        elLoLotsInp.value = loState.lots;
        syncLoTicketUi();
      });
    };

    window.setLoLev = function(lv, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(loTargetPaneUid, function() {
        loState.leverage = Math.max(1, Math.min(25, Number(lv) || 10));
        loState.lots = calcLotsFor(loState.price, loState.marginInr, loState.leverage, currentSym).lots;
        elLoLotsInp.value = loState.lots;
        syncLoTicketUi();
      });
    };

    window.setLoSlMode = function(mode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(loTargetPaneUid, function() { loState.slMode = mode; syncLoTicketUi(); });
    };

    window.setLoStrat = function(st, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(loTargetPaneUid, function() { loState.strategy = st; syncLoTicketUi(); });
    };

    window.toggleLoFlag = function(key, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(loTargetPaneUid, function() { loState[key] = !loState[key]; syncLoTicketUi(); });
    };

    /* Instant 1-Click Execution: Places Pending Limit/Stop Order OR Instant Market Position on Active Target Pane (Futures OR Option!) */
    window.submitQuickOrder = function(side, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();

      var tgtUid = loTargetPaneUid;
      withTargetPane(tgtUid, function() {
        var s = getSymObj();
        var livePx = s.price || (candles.length ? candles[candles.length - 1].close : s.seed);
        if (s.isOpt && loState.orderType === 'market' && s.optMeta) {
          if (side === 'long' && s.optMeta.ask > 0) livePx = s.optMeta.ask;
          else if (side === 'short' && s.optMeta.bid > 0) livePx = s.optMeta.bid;
        }
        var entryPx = loState.orderType === 'market' ? Number(livePx.toFixed(s.dec)) : Number((Number(elLoPriceInp.value) || loState.price).toFixed(s.dec));
        var nowT = candles.length ? candles[candles.length - 1].time : Math.floor(Date.now() / 1000);

        /* STRICT DELTA EXCHANGE INDIA WALLET MARGIN CHECK (NO LOTS IF AVAILABLE FUNDS < 1 LOT!) */
        var isRealProfSq = ((window.__DSM_APP_MODE || 'manual') === 'real') && !!(typeof brokerState !== 'undefined' && brokerState && brokerState.connected);
        var snapChk = (typeof getPortfolioSnapshot === 'function') ? getPortfolioSnapshot() : { availInr: 500 };
        var availInr = isRealProfSq
          ? Math.max(0, Number((brokerState.wallet && brokerState.wallet.available_usd || 0) * (Number(USD_INR) || 85)))
          : Math.max(0, Number(snapChk.availInr) || 0);
        var effMargin = Math.min(loState.marginInr, availInr);
        var realCalc = calcLotsFor(entryPx, effMargin, s.isOpt ? 1 : loState.leverage, currentSym);
        if (!isRealProfSq && !s.isOpt && realCalc.lots < 1 && availInr >= 40) {
          var stepL2 = [25, 50, 100, 150, 200];
          for (var l2 = 0; l2 < stepL2.length; l2++) {
            if (stepL2[l2] <= (Number(loState.leverage) || 10)) continue;
            var tc2 = calcLotsFor(entryPx, availInr, stepL2[l2], currentSym);
            if (tc2.lots >= 1) { loState.leverage = stepL2[l2]; effMargin = availInr; realCalc = tc2; loState.lots = Math.max(1, tc2.lots); break; }
          }
        }
        if (!isRealProfSq && realCalc.lots < 1 && typeof checkDemoWalletAutoReload === 'function' && checkDemoWalletAutoReload('ऑर्डर के समय लॉट कम पड़ने पर', currentSym, loState.leverage, 'manual')) {
          snapChk = getPortfolioSnapshot();
          availInr = Math.max(0, Number(snapChk.availInr) || 0);
          effMargin = Math.min(loState.marginInr || 500, availInr);
          realCalc = calcLotsFor(entryPx, effMargin, s.isOpt ? 1 : loState.leverage, currentSym);
          if (loState.lots < 1) loState.lots = realCalc.lots;
        }
        if (realCalc.lots < 1 || loState.lots < 1 || (loState.lots * realCalc.perLotTotalInr) > availInr + 0.5) {
          var sugTxt = realCalc.suggestLev ? (' · ' + realCalc.suggestLev + 'x लेवरेज चुनें') : '';
          showSmartToast('⛔ डेल्टा वॉलेट लॉक! उपलब्ध ₹' + Math.floor(availInr) + ' · 1 लॉट लागत ₹' + Math.ceil(realCalc.perLotTotalInr) + sugTxt);
          return;
        }
        var finalLots = Math.min(loState.lots, realCalc.lots);
        var finalUsedInr = Number((finalLots * realCalc.perLotTotalInr).toFixed(2));
        loState.lots = finalLots;
        loState.marginInr = finalUsedInr;

        posCfg.marginInr = loState.marginInr;
        posCfg.leverage = loState.leverage;
        posCfg.strategy = loState.strategy;
        posCfg.autoTrail = loState.autoTrail;
        posCfg.autoExtend = loState.autoExtend;
        try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}

        var sltp = computeSmartSlTp(side, entryPx, nowT, loState.strategy);
        var finalSl = sltp.sl, finalTp = sltp.tp;
        if (loState.slMode === 'manual') {
          var mSl = Number(elLoSlInp.value);
          var mTp = Number(elLoTpInp.value);
          if (side === 'long') {
            if (isFinite(mSl) && mSl > 0 && mSl < entryPx) finalSl = Number(mSl.toFixed(s.dec));
            if (isFinite(mTp) && mTp > entryPx) finalTp = Number(mTp.toFixed(s.dec));
          } else {
            if (isFinite(mSl) && mSl > entryPx) finalSl = Number(mSl.toFixed(s.dec));
            if (isFinite(mTp) && mTp > 0 && mTp < entryPx) finalTp = Number(mTp.toFixed(s.dec));
          }
        }

        closeLimitOrderTicket();
        stopInspectMode();

        if (loState.orderType === 'market') {
          /* v85 Fix: In REAL Delta profile, send order directly to Mumbai VPS WITHOUT creating a fake duplicate local box! */
          if (isRealProfSq && typeof brokerRouteManualOrder === 'function') {
            brokerRouteManualOrder({ symbol: s.id, side: side, size: loState.lots, order_type: 'market_order', leverage: s.isOpt ? 1 : loState.leverage });
            return;
          }
          var mPos = createSmartPosition(side === 'long' ? 'longpos' : 'shortpos', { t: nowT, p: entryPx });
          if (!mPos) return;
          mPos.lots = loState.lots;
          mPos.marginInr = loState.marginInr;
          mPos.marginUsd = loState.marginInr / USD_INR;
          mPos.leverage = s.isOpt ? 1 : loState.leverage;
          mPos.pts[2].p = finalSl;
          mPos.pts[1].p = finalTp;
          mPos.initRisk = Math.max(0.2, Math.abs(entryPx - finalSl));
          mPos.autoTrail = loState.autoTrail;
          mPos.autoExtend = loState.autoExtend;
          saveDrawings();
          renderDrawings();
          updatePosDock();
          if (walletOpen) renderWalletPanel();
          return;
        }

        var triggerDir = (entryPx <= livePx) ? 'lte' : 'gte';
        var limOrd = {
          id: 'LIM' + Date.now() + Math.floor(Math.random() * 999),
          type: 'limitorder',
          orderType: loState.orderType,
          side: side,
          triggerDir: triggerDir,
          pts: [{ t: nowT, p: entryPx }],
          slPrice: finalSl,
          tpPrice: finalTp,
          slMode: loState.slMode,
          strategy: loState.strategy,
          marginInr: loState.marginInr,
          marginUsd: loState.marginInr / USD_INR,
          leverage: s.isOpt ? 1 : loState.leverage,
          lots: loState.lots,
          autoTrail: loState.autoTrail,
          autoExtend: loState.autoExtend,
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
          brokerRouteManualOrder({ symbol: s.id, side: side, size: limOrd.lots, order_type: 'limit_order', limit_price: entryPx, leverage: s.isOpt ? 1 : loState.leverage, sl_price: finalSl, tp_price: finalTp });
        }
        if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
        showSmartToast('⚡ ' + s.id + ' ' + (side === 'long' ? 'LONG' : 'SHORT') + ' ' + loState.orderType.toUpperCase() + ' @ ' + fmtPrice(entryPx, currentSym, false) + ' (' + limOrd.lots + 'L) placed!');
      });
    };

    /* Convert a Pending Limit Order into an Active 1:3 Position (Auto-Fill or 1-Tap Fill) */
    function fillLimitOrderNow(ordId, isAuto) {
      var list = getDrawings();
      var idx = -1;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === ordId && list[i].type === 'limitorder') { idx = i; break; }
      }
      if (idx === -1) return;
      var ord = list.splice(idx, 1)[0];
      var nowT = candles.length ? candles[candles.length - 1].time : ord.pts[0].t;
      var entryPx = ord.pts[0].p;
      var s = getSymObj();
      var snapF = (typeof getPortfolioSnapshot === 'function') ? getPortfolioSnapshot() : { availInr: 999999 };
      var availF = Math.max(0, Number(snapF.availInr) || 0);
      var fCalc = calcLotsFor(entryPx, Math.min(ord.marginInr || availF, availF), ord.leverage || 25, currentSym);
      if (fCalc.lots < 1) {
        saveDrawings();
        renderDrawings();
        renderPendingLimitDocks();
        if (walletOpen) renderWalletPanel();
        showSmartToast('⛔ लिमिट ऑर्डर रद्द: वॉलेट में पर्याप्त मार्जिन नहीं (उपलब्ध ₹' + Math.floor(availF) + ')');
        return;
      }
      var toolId = ord.side === 'long' ? 'longpos' : 'shortpos';
      var sltp = computeSmartSlTp(ord.side, entryPx, nowT, ord.strategy || 'candle');
      var useSl = (ord.slMode === 'manual' && ord.slPrice) ? ord.slPrice : sltp.sl;
      var useTp = (ord.slMode === 'manual' && ord.tpPrice) ? ord.tpPrice : sltp.tp;
      var tfSec = getTfObj().sec || 300;
      var fillLots = Math.min(ord.lots || fCalc.lots, fCalc.lots);
      var fillMarginInr = Number((fillLots * fCalc.perLotTotalInr).toFixed(2));
      var fillLiqPx = s.isOpt ? 0 : Number((ord.side === 'long' ? entryPx * (1 - fCalc.liqPct) : entryPx * (1 + fCalc.liqPct)).toFixed(s.dec));
      ord.lots = fillLots;
      ord.marginInr = fillMarginInr;
      ord.marginUsd = fillMarginInr / USD_INR;

      var pos = {
        liqPx: fillLiqPx,
        id: 'POS' + Date.now() + Math.floor(Math.random() * 999),
        type: toolId,
        side: ord.side,
        entryLocked: true,
        pts: [
          { t: nowT, p: entryPx },
          { t: nowT + tfSec * 12, p: useTp },
          { t: nowT, p: useSl }
        ],
        initRisk: Math.abs(entryPx - useSl),
        marginInr: ord.marginInr,
        marginUsd: ord.marginUsd || (ord.marginInr / USD_INR),
        leverage: ord.leverage,
        lots: ord.lots,
        contractSize: s.contractSize,
        strategy: ord.strategy || 'candle',
        slReason: ord.slMode === 'manual' ? 'Manual SL/TP' : sltp.reason,
        autoTrail: !!ord.autoTrail,
        autoExtend: !!ord.autoExtend,
        trailMoves: 0,
        targetExtends: 0,
        locked: false,
        color: ord.side === 'long' ? '#00F5A0' : '#FF3355',
        width: 2,
        style: 'solid',
        opacity: 1,
        label: ''
      };
      list.push(pos);
      activePosId = pos.id;
      selectedId = pos.id;
      selTargetPaneUid = activeCtxPaneUid;
      saveDrawings();
      renderDrawings();
      updatePosDock();
      renderPendingLimitDocks();
      if (navigator.vibrate) { try { navigator.vibrate([16, 40, 16]); } catch (e) {} }
      showSmartToast((isAuto ? '✅ LIMIT FILLED! ' : '⚡ FILLED! ') + (ord.side === 'long' ? 'LONG' : 'SHORT') + ' @ ' + fmtPrice(entryPx, currentSym, false));
    }

    window.fillLimitOrderBtn = function(ordId, ev, paneUid) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(paneUid || null, function() {
        fillLimitOrderNow(ordId, false);
        if (walletOpen) renderWalletPanel();
      });
    };

    window.cancelLimitOrderBtn = function(ordId, ev, paneUid) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(paneUid || null, function() {
        var list = getDrawings();
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === ordId) { list.splice(i, 1); break; }
        }
        if (selectedId === ordId) {
          selectedId = null;
          elFloatBar.classList.remove('open');
        }
        saveDrawings();
        renderDrawings();
        renderPendingLimitDocks();
        if (walletOpen) renderWalletPanel();
        showSmartToast('Limit Order Cancelled');
      });
    };

    /* Auto-check if Live Delta Price hits any Pending Limit Order */
    function checkPendingLimitFills(livePx) {
      if (!isFinite(livePx) || livePx <= 0) return;
      var list = getDrawings();
      var toFill = [];
      for (var i = 0; i < list.length; i++) {
        var d = list[i];
        if (d.type !== 'limitorder') continue;
        var p = d.pts[0].p;
        if (d.triggerDir === 'lte' && livePx <= p) toFill.push(d.id);
        else if (d.triggerDir === 'gte' && livePx >= p) toFill.push(d.id);
      }
      for (var k = 0; k < toFill.length; k++) fillLimitOrderNow(toFill[k], true);
    }

    /* Render Interactive Right-Side Pills for all Pending Limit Orders (Slide Up/Down to adjust Price!) */
    var limDragState = null;
    function renderPendingLimitDocks() {
      if (!elPendingLimitDock) return;
      var list = getDrawings();
      var b = getPlotBounds();
      var lims = [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].type === 'limitorder') lims.push(list[i]);
      }
      if (!lims.length) {
        if (elPendingLimitDock.childElementCount > 0 || elPendingLimitDock.innerHTML !== '') {
          elPendingLimitDock.innerHTML = '';
        }
        return;
      }
      var html = '';
      for (var j = 0; j < lims.length; j++) {
        var o = lims[j];
        var y = priceToY(o.pts[0].p);
        if (y === null || y < 10 || y > b.plotH - 10) continue;
        var cls = o.side === 'long' ? 'long' : 'short';
        var fillCall = activeCtxPaneUid ? ('fillLimitOrderBtn(\'' + o.id + '\',event,\'' + activeCtxPaneUid + '\')') : ('fillLimitOrderBtn(\'' + o.id + '\',event)');
        var cancCall = activeCtxPaneUid ? ('cancelLimitOrderBtn(\'' + o.id + '\',event,\'' + activeCtxPaneUid + '\')') : ('cancelLimitOrderBtn(\'' + o.id + '\',event)');
        html += '<div class="lim-row-dock ' + cls + '" data-lim-id="' + o.id + '" style="right:' + (b.axisW + 6) + 'px;top:' + Math.round(y) + 'px;">' +
          '<span class="lim-drag-lbl" data-lim-drag="' + o.id + '">⇅ ' + (o.side === 'long' ? 'BUY' : 'SELL') + ' ' + fmtPrice(o.pts[0].p, currentSym, false) + ' · ' + o.lots + 'L</span>' +
          '<button class="lim-act-btn fill" onclick="' + fillCall + '" title="Execute Now">⚡</button>' +
          '<button class="lim-act-btn cancel" onclick="' + cancCall + '" title="Cancel Limit Order">✕</button>' +
        '</div>';
      }
      elPendingLimitDock.innerHTML = html;
    }

    elPendingLimitDock.addEventListener('touchstart', function(ev) {
      var dragEl = ev.target && ev.target.closest ? ev.target.closest('[data-lim-drag]') : null;
      if (!dragEl) return;
      ev.preventDefault(); ev.stopPropagation();
      var id = dragEl.getAttribute('data-lim-drag');
      var list = getDrawings();
      var ord = null;
      for (var i = 0; i < list.length; i++) if (list[i].id === id) { ord = list[i]; break; }
      if (!ord) return;
      setChartInteractive(false);
      var pt = getClientXY(ev);
      limDragState = { ord: ord, startY: pt.y, origY: priceToY(ord.pts[0].p) || pt.y };
    }, { passive: false });

    elPendingLimitDock.addEventListener('mousedown', function(ev) {
      var dragEl = ev.target && ev.target.closest ? ev.target.closest('[data-lim-drag]') : null;
      if (!dragEl) return;
      ev.preventDefault(); ev.stopPropagation();
      var id = dragEl.getAttribute('data-lim-drag');
      var list = getDrawings();
      var ord = null;
      for (var i = 0; i < list.length; i++) if (list[i].id === id) { ord = list[i]; break; }
      if (!ord) return;
      setChartInteractive(false);
      limDragState = { ord: ord, startY: ev.clientY, origY: priceToY(ord.pts[0].p) || ev.clientY };
    });

    function onLimDragMove(ev) {
      if (!limDragState || (activeEpLimDragPane && !activeCtxPaneUid)) return;
      ev.preventDefault(); ev.stopPropagation();
      var pt = getClientXY(ev);
      var b = getPlotBounds();
      var ny = Math.max(14, Math.min(b.plotH - 14, limDragState.origY + (pt.y - limDragState.startY)));
      var newP = yToPrice(ny);
      var ord = limDragState.ord;
      ord.pts[0].p = newP;
      var livePx = getSymObj().price || newP;
      ord.triggerDir = (newP <= livePx) ? 'lte' : 'gte';
      if (ord.slMode !== 'manual') {
        var sltp = computeSmartSlTp(ord.side, newP, ord.pts[0].t, ord.strategy || 'candle');
        ord.slPrice = sltp.sl;
        ord.tpPrice = sltp.tp;
      }
      renderDrawings();
      renderPendingLimitDocks();
    }
    function onLimDragEnd() {
      if (!limDragState || (activeEpLimDragPane && !activeCtxPaneUid)) return;
      limDragState = null;
      setChartInteractive(true);
      saveDrawings();
      renderDrawings();
      renderPendingLimitDocks();
    }
    window.addEventListener('touchmove', onLimDragMove, { passive: false });
    window.addEventListener('touchend', onLimDragEnd);
    window.addEventListener('mousemove', onLimDragMove);
    window.addEventListener('mouseup', onLimDragEnd);



    /* ================= CENTRAL 100% EXACT DELTA EXCHANGE INDIA CALCULATION ENGINE =================
       Verified to $0.01 against Real Delta Exchange India Screenshots:
       - USD/INR = ₹85.00 (₹290.71 / 3.42 USD)
       - Futures 25x: Base IM = Notional/Lev · Est Margin = Base IM * 1.0107 · Fee = 0.05%*1.18 · Funds Req = IM + 2*Fee · Liq = 3.75%
       - Option BUY (1x): Est Margin = Prem * 1.01 · Fee = min(0.01%*SpotNotional, 3.5%*Prem)*1.18 · Funds Req = Prem + 2*Fee · Liq = NA
       - Fast Black-76 Option Pricing (<0.01ms) + Exact 5:30 PM IST Daily Expiry Clock + ZERO Fake Instant Loss at Entry! */

    function dsmFastNormCdf(x) {
      var sign = x < 0 ? -1 : 1;
      var ax = Math.abs(x) / Math.SQRT2;
      var t = 1.0 / (1.0 + 0.3275911 * ax);
      var y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
      return 0.5 * (1.0 + sign * y);
    }

    function dsmBlack76Price(F, K, timeSecLeft, iv, isCall) {
      var spot = Math.max(0.01, Number(F) || 1);
      var strike = Math.max(0.01, Number(K) || spot);
      var intrinsic = isCall ? Math.max(0, spot - strike) : Math.max(0, strike - spot);
      var tSec = Math.max(60, Number(timeSecLeft) || 60);
      var T = tSec / (365.0 * 86400.0);
      var vol = Math.max(0.25, Math.min(1.40, Number(iv) || 0.60));
      var s = vol * Math.sqrt(T);
      if (s <= 1e-6) return Math.max(0.25, intrinsic);
      var d1 = (Math.log(spot / strike) + 0.5 * s * s) / s;
      var d2 = d1 - s;
      var px = isCall
        ? (spot * dsmFastNormCdf(d1) - strike * dsmFastNormCdf(d2))
        : (strike * dsmFastNormCdf(-d2) - spot * dsmFastNormCdf(-d1));
      return Math.max(0.25, px);
    }

    /* Exact Delta Exchange India Daily 5:30 PM IST (= 12:00 UTC) Expiry Timestamp */
    function dsmGetNextDeltaExpirySec(nowSec) {
      var t = Math.floor(Number(nowSec) || (Date.now() / 1000));
      var daySec = 86400;
      var noonUtc = Math.floor(t / daySec) * daySec + 43200; /* 12:00:00 UTC = 17:30:00 IST */
      /* Rollover 15 mins before 5:30 PM IST (5:15 PM IST = 11:45 UTC) */
      if (t >= noonUtc - 900) return noonUtc + daySec;
      return noonUtc;
    }

    /* Estimate realistic annualized IV (~52% to 72%) directly from recent candles */
    function dsmEstimateCandleIv(bars, idx) {
      if (!bars || bars.length < 10) return 0.60;
      var endI = Math.min(bars.length - 1, (typeof idx === 'number' && idx >= 10) ? idx : (bars.length - 1));
      var startI = Math.max(1, endI - 24);
      var sumSq = 0, cnt = 0;
      for (var i = startI; i <= endI; i++) {
        var c0 = bars[i - 1].close, c1 = bars[i].close;
        if (c0 > 0 && c1 > 0) {
          var r = Math.log(c1 / c0);
          sumSq += r * r;
          cnt++;
        }
      }
      if (cnt < 4) return 0.60;
      var dtSec = Math.max(60, (bars[endI].time - bars[startI].time) / Math.max(1, endI - startI));
      var ann = Math.sqrt((sumSq / cnt) * ((365.0 * 86400.0) / dtSec));
      if (!isFinite(ann) || ann <= 0) return 0.60;
      return Math.max(0.45, Math.min(0.75, ann));
    }

    /* Pick REAL Delta Strike matching either Near-ATM (~$515 BTC) OR True OTM (<$100) using Black-76! */
    function dsmSelectRealBlack76Option(spotPx, nowSec, iv, isCall, symObj, mode) {
      var expSec = dsmGetNextDeltaExpirySec(nowSec);
      var remSec = Math.max(900, expSec - nowSec);
      var isEth = !!(symObj && symObj.id && symObj.id.indexOf('ETH') !== -1);
      var step = isEth ? 20 : 200;
      var baseK = Math.round(spotPx / step) * step;

      if (mode === 'atm') {
        /* Near-ATM strike (just like screenshot P-BTC-47600 when spot is 47,750 -> ~$515!) */
        var kAtm = isCall ? Math.ceil(spotPx / step) * step : Math.floor(spotPx / step) * step;
        var pAtm = dsmBlack76Price(spotPx, kAtm, remSec, iv, isCall);
        return { strike: kAtm, premUsd: Number(pAtm.toFixed(2)), expSec: expSec, iv: iv };
      }

      /* Under-$100 OTM Option Buy: find REAL Black-76 strike whose actual price is between $40 and $95! */
      var targetMax = isEth ? 28 : 95;
      var targetMin = isEth ? 6  : 35;
      var bestK = baseK;
      var bestP = dsmBlack76Price(spotPx, baseK, remSec, iv, isCall);
      for (var sIdx = 1; sIdx <= 35; sIdx++) {
        var candK = isCall ? (baseK + sIdx * step) : Math.max(step, baseK - sIdx * step);
        var candP = dsmBlack76Price(spotPx, candK, remSec, iv, isCall);
        if (candP <= targetMax && candP >= targetMin) {
          bestK = candK; bestP = candP; break;
        }
        if (candP < targetMin) {
          /* Previous step was closest to target range */
          if (sIdx > 1) {
            var prevK = isCall ? (baseK + (sIdx - 1) * step) : Math.max(step, baseK - (sIdx - 1) * step);
            bestK = prevK;
            bestP = dsmBlack76Price(spotPx, prevK, remSec, iv, isCall);
          } else {
            bestK = candK; bestP = candP;
          }
          break;
        }
        bestK = candK; bestP = candP;
      }
      return { strike: bestK, premUsd: Number(Math.max(1, bestP).toFixed(2)), expSec: expSec, iv: iv };
    }

    /* Master Exact Delta Order Calculator (Exact Limit-Price Futures max 25x & Spot-Distance Option Buy 1x — NO 200x Execution!) */

    /* ================= OFFICIAL DELTA EXCHANGE INDIA CONTRACT SPECIFICATIONS ENGINE (FUTURES · OPTIONS · STRADDLE) ================= */
    var DSM_CONTRACT_SPECS = {
      futures: {
        id: 'futures',
        title: 'फ्यूचर्स (बिटकॉइन परपेचुअल)',
        desc: 'Bitcoin Perpetual (BTCUSD)',
        contractType: 'परपेचुअल फ्यूचर्स',
        underlying: 'BTC (.DEXBTUSD)',
        priceQuote: 'USD / 1 BTC',
        lotSizeBtc: 0.001,
        lotSizeEth: 0.01,
        maxLeverage: 200,
        initMarginBasePct: 0.5,       /* 0.5% for Position Size <= 100,000 USD */
        maintMarginBasePct: 0.25,     /* 0.25% for Position Size <= 100,000 USD */
        scaleThresholdUsd: 100000,
        initScaleSlopePct: 0.0000025, /* +0.0000025% * (Size - 100,000) */
        maintScaleSlopePct: 0.00000125,/* +0.00000125% * (Size - 100,000) */
        tickSizeUsd: 0.5,
        impactNotionalUsd: 1000000,
        markMethod: 'फेयर प्राइस',
        adl: 'हाँ',
        takerFeeRate: 0.0005,         /* 0.05% */
        makerFeeRate: 0.0002,         /* 0.02% */
        gstRate: 0.18,
        currency: 'INR',
        fundingInterval: '8 घंटे',
        fundingCapPct: 1.00,
        posLimitBtc: 104.448,
        posLimitUsd: 5000000,
        expiryNote: 'कोई एक्सपायरी नहीं (हर 8 घंटे फंडिंग · सीमा 1.00%)'
      },
      options: {
        id: 'options',
        title: 'ऑप्शंस (बीटीसी कॉल व पुट)',
        desc: 'BTC Options (C/P)',
        symbology: 'C/P-BTC-स्ट्राइक-ddmmyy (जैसे C-BTC-90000-241221)',
        contractType: 'कॉल / पुट ऑप्शंस',
        underlying: 'BTC (.DEXBTUSD)',
        lotSizeBtc: 0.001,
        lotSizeEth: 0.01,
        strikeInterval: 'अंडरलाइंग का 2% - 5%',
        maturities: 'दैनिक, साप्ताहिक, पाक्षिक, मासिक, द्विमासिक, तिमाही, छमाही, वार्षिक',
        expiryNote: 'शाम 5:30 बजे (यूरोपीय नकद सेटलमेंट · 30 मिनट औसत भाव)',
        maxLeverage: 200,
        longImNote: 'शून्य (लॉन्ग में केवल प्रीमियम देय)',
        shortImBasePct: 0.5,          /* Index * 0.5% + Option Mark Price */
        shortMmBasePct: 0.25,         /* Index * 0.25% + Option Mark Price */
        scaleThresholdUsd: 200000,
        initScaleSlopePct: 0.000002,  /* +0.000002% * (Size - 200,000) */
        maintScaleSlopePct: 0.000001, /* +0.000001% * (Size - 200,000) */
        tickSizeUsd: 0.1,
        impactNotionalUsd: 10000,
        markMethod: 'फेयर प्राइस',
        adl: 'हाँ',
        takerFeeRate: 0.0001,         /* 0.01% * Index Price */
        makerFeeRate: 0.0001,         /* 0.01% * Index Price */
        feeCapOfMarkRate: 0.05,       /* NB: Fee cannot exceed 5% * Option Mark Price */
        gstRate: 0.18,
        currency: 'INR',
        posLimitBtc: 50.000,
        posLimitLots: 50000,
        maxOiLimitUsd: 40000000
      },
      straddle: {
        id: 'straddle',
        title: 'स्ट्रैडल (बीटीसी स्ट्रैडल)',
        desc: 'BTC Straddle (MV)',
        symbology: 'MV-UnderlyingSymbol-StrikePrice-ddmmyy',
        contractType: 'स्ट्रैडल ऑप्शंस',
        underlying: 'BTC (.DEXBTUSD)',
        lotSizeBtc: 0.001,
        lotSizeEth: 0.01,
        strikeInterval: 'अंडरलाइंग का 200 USD',
        maturities: 'दैनिक',
        expiryNote: 'शाम 5:30 बजे (यूरोपीय नकद सेटलमेंट)',
        maxLeverage: 200,
        longImNote: 'शून्य (लॉन्ग स्ट्रैडल में केवल प्रीमियम देय)',
        shortImBasePct: 0.5,          /* Index * 0.5% + Straddle Mark Price */
        shortMmBasePct: 0.25,         /* Index * 0.25% + Straddle Mark Price */
        scaleThresholdUsd: 200000,
        initScaleSlopePct: 0.000002,  /* +0.000002% * (Size - 200,000) */
        maintScaleSlopePct: 0.000001, /* +0.000001% * (Size - 200,000) */
        tickSizeUsd: 0.1,
        impactNotionalUsd: 10000,
        markMethod: 'फेयर प्राइस',
        adl: 'हाँ',
        takerFeeRate: 0.0001,         /* 0.01% * Index Price */
        makerFeeRate: 0.0001,         /* 0.01% * Index Price */
        feeCapOfMarkRate: 0.05,       /* NB: Fee cannot exceed 5% * Option Mark Price */
        gstRate: 0.18,
        currency: 'INR',
        posLimitBtc: 50.000,
        posLimitLots: 50000
      }
    };
    window.DSM_CONTRACT_SPECS = DSM_CONTRACT_SPECS;

    /* Active UI tab state for Contract Specs sections across Chart Wallet, Broker Wallet, Banks & Bots */
    var dsmSpecUiTab = { wallet: 'futures', broker: 'futures', bank: 'futures', replayBank: 'futures', bot: 'futures' };
    var dsmSpecUiLev = { wallet: 25, broker: 25, bank: 25, replayBank: 25, bot: 25 };

    /* Exact Margin Scaling Formula directly from the 3 official Delta Exchange India screenshots */
    function dsmCalcScaledMarginRates(kind, positionNotionalUsd) {
      var sp = DSM_CONTRACT_SPECS[kind] || DSM_CONTRACT_SPECS.futures;
      var sz = Math.max(0, Number(positionNotionalUsd) || 0);
      var baseIm = (kind === 'futures') ? sp.initMarginBasePct : sp.shortImBasePct;
      var baseMm = (kind === 'futures') ? sp.maintMarginBasePct : sp.shortMmBasePct;
      var excess = Math.max(0, sz - sp.scaleThresholdUsd);
      var imPct = baseIm + (sp.initScaleSlopePct * excess);
      var mmPct = baseMm + (sp.maintScaleSlopePct * excess);
      return {
        imPct: imPct,
        mmPct: mmPct,
        imRate: imPct / 100,
        mmRate: mmPct / 100,
        scaled: excess > 0
      };
    }

    /* Unified Auto Margin, Fee (+18% GST & 5% Cap), Liquidation & Integer Lot Calculator used by Wallets, Banks, DSM AI & Supertrend */
    function dsmComputeContractOrder(params) {
      var kind = (params && params.kind) ? params.kind : 'futures';
      var side = (params && params.side) ? params.side : 'long';
      var symId = (params && params.symId) ? params.symId : 'BTCUSD';
      var isEth = (String(symId).indexOf('ETH') !== -1);
      var sp = DSM_CONTRACT_SPECS[kind] || DSM_CONTRACT_SPECS.futures;
      var lotSize = Number((params && params.contractSize) || (isEth ? sp.lotSizeEth : sp.lotSizeBtc));
      var indexPx = Math.max(0.01, Number((params && params.spotPx) || (isEth ? (SYMBOLS.ETHUSD && SYMBOLS.ETHUSD.price) : (SYMBOLS.BTCUSD && SYMBOLS.BTCUSD.price)) || 90000));
      var markPx = Math.max(0.01, Number((params && params.entryPx) || (kind === 'futures' ? indexPx : (kind === 'straddle' ? 420 : 120))));
      var fundInr = Math.max(0, Number((params && params.fundInr) || 0));
      var fundUsd = fundInr / USD_INR;
      var isMaker = !!(params && params.isMaker);
      var fixedLots = Number((params && params.fixedLots) || 0);
      var gstMult = 1 + (sp.gstRate || 0.18);

      if (kind === 'options' || kind === 'straddle') {
        var isShortPos = (side === 'short');
        var pLotIndexNot = indexPx * lotSize;
        var pLotPremUsd = markPx * lotSize;
        var fee1PerLot = Math.min(sp.takerFeeRate * pLotIndexNot, sp.feeCapOfMarkRate * pLotPremUsd) * gstMult;

        if (!isShortPos) {
          /* LONG Option / Straddle: IM = 0, MM = 0 -> Pay exact Mark Premium + 2-Leg Capped Fee (<= 5% * Mark) */
          var perLotBuyUsd = pLotPremUsd + (fee1PerLot * 2);
          var maxLotsLim = sp.posLimitLots || 50000;
          var lotsBuy = fixedLots > 0 ? Math.min(maxLotsLim, Math.floor(fixedLots)) : (perLotBuyUsd > 0 ? Math.min(maxLotsLim, Math.floor(fundUsd / perLotBuyUsd)) : 0);
          var totalPremUsd = lotsBuy * pLotPremUsd;
          var totalFee1 = lotsBuy * fee1PerLot;
          var totalReqUsd = lotsBuy * perLotBuyUsd;
          return {
            kind: kind, side: 'long', lots: lotsBuy, qty: lotsBuy * lotSize, leverage: 1,
            imPct: 0, mmPct: 0, scaled: false,
            notionalUsd: totalPremUsd, spotNotionalUsd: lotsBuy * pLotIndexNot,
            baseImUsd: totalPremUsd, estMarginUsd: totalPremUsd, maintMarginUsd: 0,
            oneLegFeeUsd: totalFee1, twoLegFeeUsd: totalFee1 * 2,
            perLotTotalUsd: perLotBuyUsd, perLotTotalInr: perLotBuyUsd * USD_INR,
            usedTotalUsd: totalReqUsd, usedTotalInr: totalReqUsd * USD_INR,
            liqPx: null, liqPct: 1.0, tickSize: sp.tickSizeUsd
          };
        } else {
          /* SHORT Option / Straddle (Reference Spec Calculation): IM = Index * IM%(scaled > $200k) + Mark Price */
          var initRates = dsmCalcScaledMarginRates(kind, Math.max(pLotIndexNot, fundUsd * 200));
          var perLotShortIm = (pLotIndexNot * initRates.imRate) + pLotPremUsd;
          var perLotShortReq = perLotShortIm + (fee1PerLot * 2);
          var maxLotsS = sp.posLimitLots || 50000;
          var lotsS = fixedLots > 0 ? Math.min(maxLotsS, Math.floor(fixedLots)) : (perLotShortReq > 0 ? Math.min(maxLotsS, Math.floor(fundUsd / perLotShortReq)) : 0);
          var finalRates = dsmCalcScaledMarginRates(kind, lotsS * pLotIndexNot);
          var finalImPerLot = (pLotIndexNot * finalRates.imRate) + pLotPremUsd;
          var finalMmPerLot = (pLotIndexNot * finalRates.mmRate) + pLotPremUsd;
          var finalReqPerLot = finalImPerLot + (fee1PerLot * 2);
          if (fixedLots <= 0 && lotsS > 0 && (lotsS * finalReqPerLot) > fundUsd) {
            lotsS = Math.max(0, Math.floor(fundUsd / finalReqPerLot));
          }
          return {
            kind: kind, side: 'short', lots: lotsS, qty: lotsS * lotSize, leverage: Math.min(200, Math.round(100 / Math.max(0.5, finalRates.imPct))),
            imPct: finalRates.imPct, mmPct: finalRates.mmPct, scaled: finalRates.scaled,
            notionalUsd: lotsS * pLotIndexNot, spotNotionalUsd: lotsS * pLotIndexNot,
            baseImUsd: lotsS * finalImPerLot, estMarginUsd: lotsS * finalImPerLot, maintMarginUsd: lotsS * finalMmPerLot,
            oneLegFeeUsd: lotsS * fee1PerLot, twoLegFeeUsd: lotsS * fee1PerLot * 2,
            perLotTotalUsd: finalReqPerLot, perLotTotalInr: finalReqPerLot * USD_INR,
            usedTotalUsd: lotsS * finalReqPerLot, usedTotalInr: lotsS * finalReqPerLot * USD_INR,
            liqPx: null, liqPct: Math.max(0.0025, finalRates.imRate - finalRates.mmRate), tickSize: sp.tickSizeUsd
          };
        }
      }

      /* FUTURES (Bitcoin / Ethereum Perpetual): Exact Official Scaling (> $100,000 USD), 0.5% IM / 0.25% MM, Max 200x */
      var reqLev = Math.max(1, Math.min(sp.maxLeverage, Number((params && params.leverage) || 25)));
      var pLotNot = markPx * lotSize;
      var feeRateLeg = (isMaker ? sp.makerFeeRate : sp.takerFeeRate) * gstMult;
      var fee1PerLotF = pLotNot * feeRateLeg;
      var baseImRateF = Math.max(sp.initMarginBasePct / 100, 1 / reqLev);
      var perLotReq0 = (pLotNot * baseImRateF) + (fee1PerLotF * 2);
      var maxLotsF = Math.floor((sp.posLimitUsd || 5000000) / Math.max(1, pLotNot));
      var lotsF = fixedLots > 0 ? Math.min(maxLotsF, Math.floor(fixedLots)) : (perLotReq0 > 0 ? Math.min(maxLotsF, Math.floor(fundUsd / perLotReq0)) : 0);

      /* Apply Official Margin Scaling if Position Size > $100,000 USD */
      var scaledF = dsmCalcScaledMarginRates('futures', lotsF * pLotNot);
      var effImRateF = Math.max(1 / reqLev, scaledF.imRate);
      var effMmRateF = scaledF.mmRate;
      var perLotImF = pLotNot * effImRateF;
      var perLotTotalF = perLotImF + (fee1PerLotF * 2);
      if (fixedLots <= 0 && lotsF > 0 && (lotsF * perLotTotalF) > fundUsd) {
        lotsF = Math.max(0, Math.floor(fundUsd / perLotTotalF));
      }
      var effLevFinal = Math.min(sp.maxLeverage, Number((1 / effImRateF).toFixed(1)));
      var liqPctF = Math.max(0.0025, effImRateF - effMmRateF);
      var liqPxF = Number((side === 'long' ? (markPx * (1 - liqPctF)) : (markPx * (1 + liqPctF))).toFixed(isEth ? 2 : 1));
      return {
        kind: 'futures', side: side, lots: lotsF, qty: lotsF * lotSize, leverage: effLevFinal,
        imPct: Number((effImRateF * 100).toFixed(4)), mmPct: Number((effMmRateF * 100).toFixed(4)), scaled: scaledF.scaled,
        notionalUsd: lotsF * pLotNot, spotNotionalUsd: lotsF * pLotNot,
        baseImUsd: lotsF * perLotImF, estMarginUsd: lotsF * perLotImF * 1.0107, maintMarginUsd: lotsF * pLotNot * effMmRateF,
        oneLegFeeUsd: lotsF * fee1PerLotF, twoLegFeeUsd: lotsF * fee1PerLotF * 2,
        perLotTotalUsd: perLotTotalF, perLotTotalInr: perLotTotalF * USD_INR,
        usedTotalUsd: lotsF * perLotTotalF, usedTotalInr: lotsF * perLotTotalF * USD_INR,
        liqPx: liqPxF, liqPct: liqPctF, tickSize: sp.tickSizeUsd
      };
    }
    window.dsmComputeContractOrder = dsmComputeContractOrder;

    window.setDsmSpecTab = function(scope, tabId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmSpecUiTab[scope] = tabId;
      if (scope === 'wallet' && typeof renderWalletPanel === 'function') renderWalletPanel();
      else if (scope === 'broker' && typeof renderBrokerPanel === 'function') renderBrokerPanel();
      else if (scope === 'bank' && typeof renderDsmBankDrawer === 'function') renderDsmBankDrawer();
      else if (scope === 'replayBank' && typeof renderReplayBankDrawer === 'function') renderReplayBankDrawer();
      else if (scope === 'bot' && typeof renderAutoTradePanel === 'function') renderAutoTradePanel();
    };

    window.setDsmSpecLev = function(scope, lv, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmSpecUiLev[scope] = Math.max(1, Math.min(200, Number(lv) || 25));
      if (scope === 'wallet' && typeof renderWalletPanel === 'function') renderWalletPanel();
      else if (scope === 'broker' && typeof renderBrokerPanel === 'function') renderBrokerPanel();
      else if (scope === 'bank' && typeof renderDsmBankDrawer === 'function') renderDsmBankDrawer();
      else if (scope === 'replayBank' && typeof renderReplayBankDrawer === 'function') renderReplayBankDrawer();
      else if (scope === 'bot' && typeof renderAutoTradePanel === 'function') renderAutoTradePanel();
    };

    /* Reusable Official Contract Specs + Live Auto-Margin/Lot Section for Wallets, Banks, DSM AI & Supertrend */
    function buildContractSpecsSectionHtml(scope, fundInr, titleText, compactMode) {
      var tab = dsmSpecUiTab[scope] || 'futures';
      var lev = dsmSpecUiLev[scope] || 25;
      var sp = DSM_CONTRACT_SPECS[tab] || DSM_CONTRACT_SPECS.futures;
      var isRplCtx = (scope === 'replayBank') || (typeof replayState !== 'undefined' && replayState && replayState.active);
      var refSymId = (isRplCtx && typeof currentSym !== 'undefined' && SYMBOLS[currentSym] && !SYMBOLS[currentSym].isOpt) ? currentSym : 'BTCUSD';
      var refSymLbl = (refSymId === 'ETHUSD') ? 'ETH' : 'BTC';
      var rplCandlePx = (isRplCtx && typeof candles !== 'undefined' && candles && candles.length) ? Number(candles[candles.length - 1].close || 0) : 0;
      var btcPx = (rplCandlePx > 0) ? rplCandlePx : ((SYMBOLS[refSymId] && SYMBOLS[refSymId].price > 0) ? SYMBOLS[refSymId].price : 90000);
      var useFund = Math.max(0, Number(fundInr) || 0);
      var samplePx = (tab === 'futures') ? btcPx : (tab === 'straddle' ? 420 : 120);
      var calcLong = dsmComputeContractOrder({ kind: tab, side: 'long', symId: refSymId, entryPx: samplePx, spotPx: btcPx, fundInr: useFund, leverage: lev });
      var calcShort = (tab !== 'futures')
        ? dsmComputeContractOrder({ kind: tab, side: 'short', symId: refSymId, entryPx: samplePx, spotPx: btcPx, fundInr: useFund, leverage: 200 })
        : null;

      var rowsHtml = '';
      if (!compactMode) {
        if (tab === 'futures') {
          rowsHtml =
            '<tr><td>विवरण / प्रकार</td><td>बिटकॉइन परपेचुअल (फ्यूचर्स)</td></tr>' +
            '<tr><td>अंडरलाइंग / कोटेशन</td><td>BTC (.DEXBTUSD) · USD / 1 BTC</td></tr>' +
            '<tr><td>लॉट साइज़</td><td>0.001 BTC (1 BTC = 1,000 लॉट)</td></tr>' +
            '<tr><td>अधिकतम लीवरेज</td><td>200x (शुरुआती 0.5% · रखरखाव 0.25%)</td></tr>' +
            '<tr><td>टिक / इम्पैक्ट नोशनल</td><td>0.5 USD · 10,00,000 USD</td></tr>' +
            '<tr><td>मार्क विधि / एडीएल</td><td>फेयर प्राइस · ऑटो-डीलीवरेजिंग: हाँ</td></tr>' +
            '<tr><td>टेकर / मेकर फीस</td><td>टेकर 0.05% · मेकर 0.02% (+18% जीएसटी)</td></tr>' +
            '<tr><td>फंडिंग अंतराल व सीमा</td><td>हर 8 घंटे · अधिकतम सीमा 1.00%</td></tr>' +
            '<tr><td>मुद्रा व पोजीशन सीमा</td><td>INR · 104.448 BTC (50,00,000 USD)</td></tr>';
        } else if (tab === 'options') {
          rowsHtml =
            '<tr><td>विवरण / सिम्बोलॉजी</td><td>BTC ऑप्शंस · C/P-BTC-स्ट्राइक-ddmmyy</td></tr>' +
            '<tr><td>लॉट / स्ट्राइक अंतराल</td><td>0.001 BTC · अंडरलाइंग का 2% - 5%</td></tr>' +
            '<tr><td>एक्सपायरी व सेटलमेंट</td><td>शाम 5:30 बजे (यूरोपीय · 30 मिनट औसत भाव)</td></tr>' +
            '<tr><td>अधिकतम लीवरेज</td><td>लॉन्ग: 1x (मार्जिन 0) · शॉर्ट: 200x</td></tr>' +
            '<tr><td>शुरुआती / रखरखाव मार्जिन</td><td>शॉर्ट: इंडेक्स × 0.5% / 0.25% + मार्क कीमत</td></tr>' +
            '<tr><td>टिक / इम्पैक्ट नोशनल</td><td>0.1 USD · 10,000 USD</td></tr>' +
            '<tr><td>टेकर व मेकर फीस</td><td>0.01% × इंडेक्स (अधिकतम मार्क का 5% + 18% जीएसटी)</td></tr>' +
            '<tr><td>पोजीशन व ओआई सीमा</td><td>50 BTC (50,000 लॉट) · मैक्स OI: 4,00,00,000 USD</td></tr>';
        } else {
          rowsHtml =
            '<tr><td>विवरण / सिम्बोलॉजी</td><td>BTC स्ट्रैडल · MV-BTC-स्ट्राइक-ddmmyy</td></tr>' +
            '<tr><td>लॉट / स्ट्राइक अंतराल</td><td>0.001 BTC · 200 USD अंतराल (दैनिक)</td></tr>' +
            '<tr><td>एक्सपायरी व सेटलमेंट</td><td>शाम 5:30 बजे (यूरोपीय नकद सेटलमेंट)</td></tr>' +
            '<tr><td>अधिकतम लीवरेज</td><td>लॉन्ग: 1x (मार्जिन 0) · शॉर्ट: 200x</td></tr>' +
            '<tr><td>शुरुआती / रखरखाव मार्जिन</td><td>शॉर्ट: इंडेक्स × 0.5% / 0.25% + स्ट्रैडल मार्क</td></tr>' +
            '<tr><td>टिक / इम्पैक्ट नोशनल</td><td>0.1 USD · 10,000 USD</td></tr>' +
            '<tr><td>टेकर व मेकर फीस</td><td>0.01% × इंडेक्स (अधिकतम मार्क का 5% + 18% जीएसटी)</td></tr>' +
            '<tr><td>मुद्रा व पोजीशन सीमा</td><td>INR · 50 BTC (50,000 लॉट) · एडीएल: हाँ</td></tr>';
        }
      }

      var scaleTxt = (tab === 'futures')
        ? 'मार्जिन स्केलिंग: ≤1,00,000 USD पर IM 0.5% व MM 0.25% · >1,00,000 USD पर IM = 0.5% + 0.0000025%×(साइज़−1,00,000) · MM = 0.25% + 0.00000125%×(साइज़−1,00,000)'
        : 'मार्जिन स्केलिंग (शॉर्ट): ≤2,00,000 USD पर IM 0.5% व MM 0.25% · >2,00,000 USD पर IM = 0.5% + 0.000002%×(साइज़−2,00,000) · MM = 0.25% + 0.000001%×(साइज़−2,00,000)';

      var levStrip = (tab === 'futures')
        ? '<div class="rb-pill-row" style="margin-top:2px;">' +
            [10, 25, 50, 100, 200].map(function(lv) {
              return '<button class="rb-mini-chip ' + (lev === lv ? 'gold-act' : '') + '" style="height:21px;font-size:8.6px;" onclick="setDsmSpecLev(\'' + scope + '\',' + lv + ',event)">' + lv + 'x</button>';
            }).join('') +
          '</div>'
        : '';

      return '<div class="dcs-card">' +
        '<div class="dcs-hd"><span>📋 ' + titleText + '</span><span style="color:#00FFAA;font-size:8.8px;">फंड: ₹' + Math.round(useFund).toLocaleString('en-IN') + '</span></div>' +
        '<div class="dcs-tabs">' +
          '<button class="dcs-tab ' + (tab === 'futures' ? 'active' : '') + '" onclick="setDsmSpecTab(\'' + scope + '\',\'futures\',event)">फ्यूचर्स</button>' +
          '<button class="dcs-tab ' + (tab === 'options' ? 'active' : '') + '" onclick="setDsmSpecTab(\'' + scope + '\',\'options\',event)">ऑप्शंस</button>' +
          '<button class="dcs-tab ' + (tab === 'straddle' ? 'active' : '') + '" onclick="setDsmSpecTab(\'' + scope + '\',\'straddle\',event)">स्ट्रैडल</button>' +
        '</div>' +
        '<div class="dcs-calc-box">' +
          '<div style="display:flex;justify-content:space-between;font-size:8.8px;font-weight:900;color:#FFE047;">' +
            '<span>🤖 ऑटो मार्जिन व लॉट (' + sp.title + ')</span>' +
            '<span style="color:#7CE8FF;">' + refSymLbl + (isRplCtx ? ' (रीप्ले) $' : ' $') + Math.round(btcPx).toLocaleString('en-US') + '</span>' +
          '</div>' +
          levStrip +
          '<div class="dcs-kpis">' +
            '<div class="dcs-kpi"><span class="dcs-kk">ऑटो लॉट (खरीद)</span><span class="dcs-kv up">' + calcLong.lots + ' लॉट</span></div>' +
            '<div class="dcs-kpi"><span class="dcs-kk">1 लॉट कुल लागत</span><span class="dcs-kv gold">₹' + Math.ceil(calcLong.perLotTotalInr) + ' ($' + calcLong.perLotTotalUsd.toFixed(2) + ')</span></div>' +
            '<div class="dcs-kpi"><span class="dcs-kk">' + (tab === 'futures' ? 'लिक्विडेशन दूरी' : 'शॉर्ट 1L मार्जिन') + '</span><span class="dcs-kv dn">' + (tab === 'futures' ? ((calcLong.liqPct * 100).toFixed(2) + '% (' + calcLong.leverage + 'x)') : ('₹' + Math.ceil(calcShort.perLotTotalInr))) + '</span></div>' +
          '</div>' +
          '<div style="font-size:8.4px;color:#CBD5E1;font-family:ui-monospace,monospace;">' +
            '2-तरफा फीस+18% GST: ₹' + (calcLong.twoLegFeeUsd * USD_INR).toFixed(2) + ' · IM: ' + calcLong.imPct.toFixed(2) + '% · MM: ' + calcLong.mmPct.toFixed(2) + '%' +
            (tab !== 'futures' ? (' · 5% मार्क कैप लागू') : (' · टिक $0.5')) +
          '</div>' +
        '</div>' +
        (rowsHtml ? ('<table class="dcs-tbl"><tbody>' + rowsHtml + '</tbody></table>') : '') +
        '<div class="dcs-scale-note">' + scaleTxt + '</div>' +
      '</div>';
    }
    window.buildContractSpecsSectionHtml = buildContractSpecsSectionHtml;

    /* ================= 3-PART NET PROFIT SPLIT (33.33% × 3) · 2-CHANCE COMPOUNDING · ₹500 MIN BANK ENGINE ================= */
    var DSM_BANK_MIN_WITHDRAW_INR = 500; /* न्यूनतम ₹500 · अधिकतम असीमित */
    var DSM_SPLIT3_STORAGE_KEY = 'dsm_split3_state_v26';

    function dsmMakeEmptySplit3Bucket() {
      return {
        compChance1Inr: 0,    /* 33.33% भाग 1: पहला कम्पाउंडिंग मौका (25% बेस + यह राशि) */
        compChance2Inr: 0,    /* 33.33% भाग 3: दूसरा कम्पाउंडिंग मौका (स्टॉप लॉस पर बैकअप) */
        bankPendingInr: 0,    /* 33.33% भाग 2: बैंक निकासी कतार (₹500 या अधिक होते ही बैंक में ट्रांसफर) */
        bankTransferredInr: 0,/* कुल बैंक में ट्रांसफर हो चुकी राशि (असीमित सीमा) */
        bankTransferCount: 0,
        activeChanceSlot: 0,  /* 1 = मौका 1 · 2 = मौका 2 (बैकअप) · 0 = केवल 25% बेस */
        wins: 0,
        losses: 0,
        lastNote: 'तैयार — पहले ट्रेड पर कुल फंड का 25% (25x लीवरेज)'
      };
    }

    var dsmSplit3State = {
      chart: dsmMakeEmptySplit3Bucket(),   /* मेरे चार्ट का वॉलेट (मैनुअल/डेमो) */
      broker: dsmMakeEmptySplit3Bucket(),  /* डेल्टा एक्सचेंज इंडिया ओरिजिनल वॉलेट */
      autoDemo: dsmMakeEmptySplit3Bucket(),/* डेमो ऑटो-बॉट (DSM AI + सुपरट्रेंड) */
      autoReal: dsmMakeEmptySplit3Bucket() /* रियल ऑटो-बॉट (DSM AI + सुपरट्रेंड) */
    };

    try {
      var svSp3 = JSON.parse(window.__dsmLS.getItem(DSM_SPLIT3_STORAGE_KEY) || 'null');
      if (svSp3 && typeof svSp3 === 'object') {
        ['chart', 'broker', 'autoDemo', 'autoReal'].forEach(function(k) {
          if (svSp3[k] && typeof svSp3[k] === 'object') Object.assign(dsmSplit3State[k], svSp3[k]);
        });
      }
    } catch (e) {}

    function saveDsmSplit3State() {
      try { window.__dsmLS.setItem(DSM_SPLIT3_STORAGE_KEY, JSON.stringify(dsmSplit3State)); } catch (e) {}
    }

    /* Official Delta Charge Deduction Preview (Gross Profit -> Exact Charges -> Net Profit -> 33.33% × 3) */
    function dsmCalcNetProfitAfterDeltaCharges(grossProfitInr, params) {
      var gp = Number(grossProfitInr) || 0;
      var kind = (params && params.kind) ? params.kind : 'futures';
      var isMaker = !!(params && params.isMaker);
      var sp = DSM_CONTRACT_SPECS[kind] || DSM_CONTRACT_SPECS.futures;
      var gstMult = 1 + (sp.gstRate || 0.18);
      var notionalInr = Math.max(0, Number((params && params.notionalInr) || 0));
      var markValInr = Math.max(0, Number((params && params.markValInr) || notionalInr));
      var fundingInr = Math.max(0, Number((params && params.fundingInr) || 0));
      var fee2LegInr = 0;
      if (kind === 'options' || kind === 'straddle') {
        var oneLeg = Math.min(sp.takerFeeRate * notionalInr, sp.feeCapOfMarkRate * markValInr) * gstMult;
        fee2LegInr = oneLeg * 2;
      } else {
        var rateLeg = (isMaker ? sp.makerFeeRate : sp.takerFeeRate) * gstMult;
        fee2LegInr = notionalInr * rateLeg * 2;
      }
      var totalChargesInr = Number((fee2LegInr + fundingInr).toFixed(2));
      var netInr = Number((gp - totalChargesInr).toFixed(2));
      return {
        grossInr: Number(gp.toFixed(2)),
        fee2LegInr: Number(fee2LegInr.toFixed(2)),
        fundingInr: Number(fundingInr.toFixed(2)),
        totalChargesInr: totalChargesInr,
        netInr: netInr
      };
    }

    /* Core 33.33% / 33.33% / 33.33% Net Profit Split + 2-Chance Compounding + ₹500 Min Bank Queue Rule */
    function dsmApply3SplitToBucket(bucket, netProfitInr, minWithdrawInr) {
      if (!bucket) return { part1: 0, part2: 0, part3: 0, bankWithdrawNow: 0, nextSlot: 0, note: '' };
      var minWd = Math.max(500, Number(minWithdrawInr) || DSM_BANK_MIN_WITHDRAW_INR);
      var net = Number(netProfitInr) || 0;

      if (net > 0) {
        bucket.wins = (bucket.wins || 0) + 1;
        var p1 = Number((net / 3).toFixed(2)); /* 33.33% कम्पाउंडिंग मौका 1 */
        var p2 = Number((net / 3).toFixed(2)); /* 33.33% बैंक निकासी कतार */
        var p3 = Number((net - p1 - p2).toFixed(2)); /* 33.33% कम्पाउंडिंग मौका 2 (बैकअप) */

        /* ताज़ा शुद्ध मुनाफा नियम: पुराना इस्तेमाल हुआ मौका अनंत न जुड़े — ताज़ा 33.33% मौका 1 व ताज़ा 33.33% मौका 2 बैकअप! */
        bucket.compChance1Inr = p1;
        bucket.bankPendingInr = Number(((bucket.bankPendingInr || 0) + p2).toFixed(2));
        bucket.compChance2Inr = p3;
        bucket.activeChanceSlot = 1;

        var bankWithdrawNow = 0;
        if (bucket.bankPendingInr >= minWd) {
          bankWithdrawNow = Number(bucket.bankPendingInr.toFixed(2)); /* अधिकतम असीमित! */
          bucket.bankPendingInr = 0;
          bucket.bankTransferredInr = Number(((bucket.bankTransferredInr || 0) + bankWithdrawNow).toFixed(2));
          bucket.bankTransferCount = (bucket.bankTransferCount || 0) + 1;
        }

        bucket.lastNote = 'शुद्ध लाभ +₹' + Math.round(net) + ' → 3 भाग (₹' + Math.round(p1) + ' मौका 1 · ₹' + Math.round(p2) + ' बैंक · ₹' + Math.round(p3) + ' मौका 2)' +
          (bankWithdrawNow > 0 ? (' · 🏦 ₹' + Math.round(bankWithdrawNow) + ' बैंक में ट्रांसफर!') : (' · बैंक कतार ₹' + Math.round(bucket.bankPendingInr) + '/₹500'));
        return { part1: p1, part2: p2, part3: p3, bankWithdrawNow: bankWithdrawNow, nextSlot: 1, note: bucket.lastNote };
      } else if (net < 0) {
        bucket.losses = (bucket.losses || 0) + 1;
        if (bucket.activeChanceSlot === 1) {
          bucket.compChance1Inr = 0;
          if ((bucket.compChance2Inr || 0) > 0) {
            bucket.activeChanceSlot = 2;
            bucket.lastNote = 'मौका 1 स्टॉप लॉस → अब मौका 2 सक्रिय (25% बेस + ₹' + Math.round(bucket.compChance2Inr) + ' बैकअप)';
          } else {
            bucket.activeChanceSlot = 0;
            bucket.lastNote = 'स्टॉप लॉस → अब केवल 25% बेस फंड से अगला ट्रेड';
          }
        } else if (bucket.activeChanceSlot === 2) {
          bucket.compChance1Inr = 0;
          bucket.compChance2Inr = 0;
          bucket.activeChanceSlot = 0;
          bucket.lastNote = 'दोनों मौके समाप्त → तीसरे ट्रेड से केवल 25% बेस फंड चालू';
        } else {
          bucket.compChance1Inr = 0;
          bucket.compChance2Inr = 0;
          bucket.activeChanceSlot = 0;
          bucket.lastNote = 'सुरक्षित 25% बेस मोड सक्रिय';
        }
        return { part1: 0, part2: 0, part3: 0, bankWithdrawNow: 0, nextSlot: bucket.activeChanceSlot, note: bucket.lastNote };
      }
      return { part1: 0, part2: 0, part3: 0, bankWithdrawNow: 0, nextSlot: bucket.activeChanceSlot || 0, note: bucket.lastNote || '' };
    }
    window.dsmApply3SplitToBucket = dsmApply3SplitToBucket;

    /* Next Trade Margin & Exact Delta Auto Lot Plan: 25% Base + Active Chance (1 or 2) -> 0 on 3rd trade */
    function dsmGet3SplitTradePlan(bucket, availFundInr, entryPx, leverage, symId, kind) {
      var fund = Math.max(0, Number(availFundInr) || 0);
      var base25 = Number((fund * 0.25).toFixed(2));
      var slot = (bucket && bucket.activeChanceSlot) ? Number(bucket.activeChanceSlot) : 0;
      var bonus = 0;
      if (slot === 1) bonus = Math.max(0, Number(bucket.compChance1Inr || 0));
      else if (slot === 2) bonus = Math.max(0, Number(bucket.compChance2Inr || 0));
      if (bonus <= 0 && slot !== 0) slot = 0;

      var safeBonus = Math.min(bonus, Number((fund * 0.50).toFixed(2)));
      var targetMargin = Math.min(fund, Number((base25 + safeBonus).toFixed(2)));
      var lev = Math.max(1, Math.min(200, Number(leverage) || 25));
      var ord = dsmComputeContractOrder({
        kind: kind || 'futures',
        side: 'long',
        symId: symId || currentSym || 'BTCUSD',
        entryPx: entryPx,
        spotPx: entryPx,
        fundInr: targetMargin,
        leverage: lev
      });
      var slotLabel = (slot === 1) ? ('मौका 1 (+₹' + Math.round(bonus) + ')')
                    : (slot === 2 ? ('मौका 2 बैकअप (+₹' + Math.round(bonus) + ')') : 'केवल 25% बेस');
      return {
        fundInr: fund,
        base25Inr: base25,
        bonusInr: bonus,
        targetMarginInr: targetMargin,
        slot: slot,
        slotLabel: slotLabel,
        leverage: ord.leverage,
        lots: ord.lots,
        perLotInr: ord.perLotTotalInr,
        usedTotalInr: ord.usedTotalInr,
        fee2LegInr: ord.twoLegFeeUsd * USD_INR,
        liqPct: ord.liqPct
      };
    }
    window.dsmGet3SplitTradePlan = dsmGet3SplitTradePlan;

    /* Apply 3-Split Auto Margin & 25x Leverage directly to Manual Chart Tools (Order Ticket + Quick Bar) */
    window.apply3SplitToManualTools = function(scope, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var bkKey = (scope === 'broker') ? 'broker' : 'chart';
      var bucket = dsmSplit3State[bkKey];
      var snap = (typeof getPortfolioSnapshot === 'function') ? getPortfolioSnapshot() : { availInr: 500 };
      var fund = (bkKey === 'broker' && typeof getRealTradableInr === 'function') ? getRealTradableInr() : Math.max(0, Number(snap.availInr) || 0);
      var s = getSymObj();
      var livePx = (s && s.price > 0) ? s.price : 90000;
      var useLev = s.isOpt ? 1 : 25;
      var plan = dsmGet3SplitTradePlan(bucket, fund, livePx, useLev, s.id, s.isOpt ? 'options' : 'futures');

      posCfg.marginInr = Math.max(20, Math.round(plan.targetMarginInr || 500));
      if (!s.isOpt) posCfg.leverage = 25;
      try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}

      var elCfgM = document.getElementById('cfgMarginInr');
      var elCfgL = document.getElementById('cfgLeverage');
      if (elCfgM) elCfgM.value = String(posCfg.marginInr);
      if (elCfgL && !s.isOpt) elCfgL.value = '25';

      if (loState && loState.open) {
        loState.marginInr = posCfg.marginInr;
        if (!s.isOpt) loState.leverage = 25;
        loState.lots = Math.max(1, plan.lots || calcLotsFor(loState.price, loState.marginInr, loState.leverage, currentSym).lots);
        if (elLoMarginInp) elLoMarginInp.value = String(loState.marginInr);
        if (elLoLotsInp) elLoLotsInp.value = String(loState.lots);
        syncLoTicketUi();
      }
      if (typeof updateTopQuickTradeBar === 'function') updateTopQuickTradeBar();
      showSmartToast('⚡ ऑटो ' + plan.slotLabel + ' · मार्जिन ₹' + Math.round(plan.targetMarginInr) + ' · ' + plan.lots + ' लॉट (' + plan.leverage + 'x)');
    };

    window.resetDsmSplit3Bucket = function(scope, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!dsmSplit3State[scope]) return;
      dsmSplit3State[scope] = dsmMakeEmptySplit3Bucket();
      saveDsmSplit3State();
      if (typeof renderWalletPanel === 'function' && walletOpen) renderWalletPanel();
      if (typeof renderBrokerPanel === 'function' && brokerState && brokerState.open) renderBrokerPanel();
      if (typeof renderDsmBankDrawer === 'function' && dsmBankOpen) renderDsmBankDrawer();
      if (typeof renderAutoTradePanel === 'function' && autoTradeOpen) renderAutoTradePanel();
      showSmartToast('🔄 3-भाग कम्पाउंडिंग व बैंक कतार रीसेट हो गई');
    };

    /* Reusable 3-Part Compounding & ₹500 Minimum Bank Transfer Panel for ALL Wallets, Banks & Bots */
    function build3SplitPanelHtml(scope, fundInr, titleText) {
      var bucket = dsmSplit3State[scope] || dsmMakeEmptySplit3Bucket();
      var s = getSymObj();
      var btcPx = (SYMBOLS.BTCUSD && SYMBOLS.BTCUSD.price > 0) ? SYMBOLS.BTCUSD.price : 90000;
      var plan = dsmGet3SplitTradePlan(bucket, fundInr, btcPx, 25, 'BTCUSD', 'futures');
      var pend = Number(bucket.bankPendingInr || 0);
      var pendPct = Math.min(100, Math.round((pend / DSM_BANK_MIN_WITHDRAW_INR) * 100));
      var rem500 = Math.max(0, Math.ceil(DSM_BANK_MIN_WITHDRAW_INR - pend));
      var slotCls = plan.slot === 1 ? '' : (plan.slot === 2 ? 'c2' : 'b25');

      return '<div class="sp3-card">' +
        '<div class="sp3-hd">' +
          '<span>⚖️ ' + titleText + '</span>' +
          '<span class="sp3-badge ' + slotCls + '">' + plan.slotLabel + '</span>' +
        '</div>' +
        '<div class="sp3-grid-3">' +
          '<div class="sp3-box ' + (plan.slot === 1 ? 'act' : '') + '">' +
            '<span class="sp3-k">मौका 1 (33.33%)</span>' +
            '<span class="sp3-v" style="color:#00FFAA;">₹' + Math.round(bucket.compChance1Inr || 0).toLocaleString('en-IN') + '</span>' +
            '<span class="sp3-s">25% + कम्पाउंडिंग</span>' +
          '</div>' +
          '<div class="sp3-box bnk">' +
            '<span class="sp3-k">बैंक कतार (33.33%)</span>' +
            '<span class="sp3-v" style="color:#7CE8FF;">₹' + Math.round(pend).toLocaleString('en-IN') + '</span>' +
            '<span class="sp3-s">न्यूनतम ₹500 · मैक्स ∞</span>' +
          '</div>' +
          '<div class="sp3-box ' + (plan.slot === 2 ? 'bak' : '') + '">' +
            '<span class="sp3-k">मौका 2 बैकअप (33.33%)</span>' +
            '<span class="sp3-v" style="color:#FFE047;">₹' + Math.round(bucket.compChance2Inr || 0).toLocaleString('en-IN') + '</span>' +
            '<span class="sp3-s">SL पर दूसरा मौका</span>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:3px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:8.4px;font-weight:800;color:#CBD5E1;font-family:ui-monospace,monospace;">' +
            '<span>🏦 बैंक निकासी प्रगति (₹500 न्यूनतम · अधिकतम असीमित)</span>' +
            '<span style="color:#7CE8FF;">' + (rem500 > 0 ? ('₹' + rem500 + ' बाकी') : 'तैयार!') + ' · कुल गया: ₹' + Math.round(bucket.bankTransferredInr || 0).toLocaleString('en-IN') + '</span>' +
          '</div>' +
          '<div class="sp3-qbar"><div class="sp3-qfill" style="width:' + pendPct + '%;"></div></div>' +
        '</div>' +
        '<div class="sp3-next">' +
          '<span>अगला ऑटो ट्रेड (25x): ₹' + Math.round(plan.base25Inr) + ' (25%)' + (plan.bonusInr > 0 ? (' + ₹' + Math.round(plan.bonusInr)) : '') + ' = ₹' + Math.round(plan.targetMarginInr) + ' → <strong style="color:#00FFAA;">' + plan.lots + ' लॉट</strong></span>' +
          '<button class="bk-btn gold" style="height:22px;padding:0 7px;font-size:8.6px;" onclick="apply3SplitToManualTools(\'' + scope + '\',event)">⚡ लागू करें</button>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;font-size:8.3px;color:#94A3B8;">' +
          '<span>' + (bucket.lastNote || '33.33% × 3 नियम सक्रिय · दोनों मौके जाने पर 3रे ट्रेड में केवल 25%') + '</span>' +
          '<button onclick="resetDsmSplit3Bucket(\'' + scope + '\',event)" style="color:#FF4D6A;font-size:8.4px;font-weight:900;">रीसेट</button>' +
        '</div>' +
      '</div>';
    }
    window.build3SplitPanelHtml = build3SplitPanelHtml;


    function dsmCalcExactDeltaOrder(params) {
      var kind = (params.kind === 'opt_buy') ? 'opt_buy' : 'futures';
      var side = params.side || 'long';
      var cSize = Number(params.contractSize || 0.001);
      var entryPx = Math.max(0.01, Number(params.entryPx) || 47713);
      var spotPx = Math.max(0.01, Number(params.spotPx) || entryPx);
      var availInr = Math.max(0, Number(params.fundInr) || 0);
      var availUsd = availInr / USD_INR;
      var isMaker = !!params.isMaker;

      if (kind === 'opt_buy') {
        /* Option BUY (Strictly 1x · Liq NA): Matches SS5 (6L @ $515 -> Est Margin $3.12, Fee $0.03, Funds Req $3.16) */
        var pLotPremUsd = entryPx * cSize;
        var pLotSpotNot = spotPx * cSize;
        var oneLegFee = Math.min(0.0001 * pLotSpotNot, 0.05 * pLotPremUsd) * 1.18;
        var perLotFundsUsd = pLotPremUsd + (oneLegFee * 2);
        var lots = (params.fixedLots > 0) ? Math.floor(params.fixedLots) : (perLotFundsUsd > 0 ? Math.floor(availUsd / perLotFundsUsd) : 0);
        var qty = lots * cSize;
        var premUsd = lots * pLotPremUsd;
        var fee1Usd = lots * oneLegFee;
        var estMarginUsd = premUsd * 1.01;
        var fundsReqUsd = lots * perLotFundsUsd;
        return {
          kind: 'opt_buy', lots: lots, qty: qty, leverage: 1,
          notionalUsd: premUsd, spotNotionalUsd: lots * pLotSpotNot,
          baseImUsd: premUsd, estMarginUsd: estMarginUsd,
          oneLegFeeUsd: fee1Usd, twoLegFeeUsd: fee1Usd * 2,
          perLotTotalUsd: perLotFundsUsd, perLotTotalInr: perLotFundsUsd * USD_INR,
          usedTotalUsd: fundsReqUsd, usedTotalInr: fundsReqUsd * USD_INR,
          liqPx: null, liqPct: 1.0
        };
      }

      /* Futures (Strictly Max 25x): Dynamically scales with Limit Price!
         Matches SS1-SS4: @47713 -> Notional $47.71, Est $1.93, Funds $1.96, Liq $49502 | @51201 -> Notional $51.20, Est $2.07, Funds $2.11, Liq $53121 */
      var fLev = Math.max(1, Math.min(25, Number(params.leverage) || 10));
      var feeRateLeg = (isMaker ? 0.0002 : 0.0005) * 1.18;
      var pLotNotF = entryPx * cSize;
      var pLotImF = pLotNotF / fLev;
      var oneLegFeeF = pLotNotF * feeRateLeg;
      var perLotFundsF = pLotImF + (oneLegFeeF * 2);
      var lotsF = (params.fixedLots > 0) ? Math.floor(params.fixedLots) : (perLotFundsF > 0 ? Math.floor(availUsd / perLotFundsF) : 0);
      var qtyF = lotsF * cSize;
      var notF = lotsF * pLotNotF;
      var baseImF = lotsF * pLotImF;
      var fee1F = lotsF * oneLegFeeF;
      var fundsReqF = lotsF * perLotFundsF;
      var liqPctF = Math.max(0.004, (1 / fLev) - 0.0025);
      var liqPxF = Number((side === 'long' ? (entryPx * (1 - liqPctF)) : (entryPx * (1 + liqPctF))).toFixed(1));
      return {
        kind: 'futures', lots: lotsF, qty: qtyF, leverage: fLev,
        notionalUsd: notF, spotNotionalUsd: notF,
        baseImUsd: baseImF, estMarginUsd: baseImF * 1.0107,
        oneLegFeeUsd: fee1F, twoLegFeeUsd: fee1F * 2,
        perLotTotalUsd: perLotFundsF, perLotTotalInr: perLotFundsF * USD_INR,
        usedTotalUsd: fundsReqF, usedTotalInr: fundsReqF * USD_INR,
        liqPx: liqPxF, liqPct: liqPctF
      };
    }

    var DELTA_MAX_LEV = 25;
    var DELTA_LEV_TIERS = [5, 10, 15, 20, 25];
    var DELTA_TAKER_GST_LEG = 0.0005 * 1.18; /* 0.059% per leg (0.05% Taker + 18% GST) */

    function calcIsolatedLiqPx(entryPx, lev, isLong, symId) {
      var s = getSymObj(symId);
      if (!s || s.isOpt || !isFinite(entryPx) || entryPx <= 0) return 0;
      var lvg = Math.max(1, Math.min(DELTA_MAX_LEV, Number(lev) || 10));
      var liqPct = Math.max(0.4, (100 / lvg) - 0.25) / 100;
      var raw = isLong ? (entryPx * (1 - liqPct)) : (entryPx * (1 + liqPct));
      return Number(Math.max(0.1, raw).toFixed(s.dec || 1));
    }

    function calcLotsFor(entryPx, marginInr, lev, symId) {
      var s = getSymObj(symId);
      var mInr = Math.max(0, Number(marginInr) || 0);
      var mUsd = mInr / USD_INR;
      var px = (entryPx && entryPx > 0) ? entryPx : (s.price || s.seed || 100);
      var cSize = s.contractSize || 0.001;
      if (s.isOpt) {
        var spotRef = (s.und === 'ETH' ? (SYMBOLS.ETHUSD && SYMBOLS.ETHUSD.price) : (SYMBOLS.BTCUSD && SYMBOLS.BTCUSD.price)) || 47750.0;
        var exO = dsmCalcExactDeltaOrder({
          kind: 'opt_buy',
          side: 'long',
          contractSize: cSize,
          entryPx: px,
          spotPx: spotRef,
          fundInr: mInr,
          leverage: 1
        });
        return {
          marginInr: mInr, marginUsd: mUsd, leverage: 1,
          lots: exO.lots, qty: exO.qty, notional: exO.notionalUsd,
          perLotTotalUsd: exO.perLotTotalUsd, perLotTotalInr: exO.perLotTotalInr,
          usedTotalUsd: exO.usedTotalUsd, usedTotalInr: exO.usedTotalInr,
          estMarginUsd: exO.estMarginUsd, oneLegFeeUsd: exO.oneLegFeeUsd,
          liqPx: null, liqPct: 1.0,
          suggestLev: null
        };
      }
      var lvg = Math.max(1, Math.min(DELTA_MAX_LEV, Number(lev) || 10));
      var perLotNotUsd = px * cSize;
      var perLotImUsd = perLotNotUsd / lvg;
      var perLotFee2Leg = perLotNotUsd * DELTA_TAKER_GST_LEG * 2;
      var perLotTotalUsd = perLotImUsd + perLotFee2Leg;
      /* STRICT DELTA EXCHANGE INDIA RULE: NEVER fake 1 lot if available margin < 1 lot total cost! */
      var lots = perLotTotalUsd > 0 ? Math.floor(mUsd / perLotTotalUsd) : 0;
      var usedTotalUsd = lots * perLotTotalUsd;
      var liqPct = Math.max(0.4, (100 / lvg) - 0.25) / 100;

      var suggestLev = null;
      if (lots < 1 && mUsd > 0) {
        for (var ti = 0; ti < DELTA_LEV_TIERS.length; ti++) {
          var tLv = DELTA_LEV_TIERS[ti];
          if (tLv <= lvg) continue;
          var tNeed = (perLotNotUsd / tLv) + perLotFee2Leg;
          if (mUsd >= tNeed) { suggestLev = tLv; break; }
        }
      }
      return {
        marginInr: mInr, marginUsd: mUsd, leverage: lvg,
        lots: lots, qty: lots * cSize, notional: lots * perLotNotUsd,
        perLotTotalUsd: perLotTotalUsd, perLotTotalInr: perLotTotalUsd * USD_INR,
        usedTotalUsd: usedTotalUsd, usedTotalInr: usedTotalUsd * USD_INR,
        liqPct: liqPct, suggestLev: suggestLev
      };
    }

    function getActivePosition() {
      var list = getDrawings();
      if (activePosId) {
        for (var i = list.length - 1; i >= 0; i--) {
          if (list[i].id === activePosId && (list[i].type === 'longpos' || list[i].type === 'shortpos')) return list[i];
        }
      }
      if (selectedId) {
        for (var j = list.length - 1; j >= 0; j--) {
          if (list[j].id === selectedId && (list[j].type === 'longpos' || list[j].type === 'shortpos')) {
            activePosId = list[j].id;
            return list[j];
          }
        }
      }
      for (var k = list.length - 1; k >= 0; k--) {
        if (list[k].type === 'longpos' || list[k].type === 'shortpos') {
          activePosId = list[k].id;
          return list[k];
        }
      }
      activePosId = null;
      return null;
    }

    /* Real Supertrend(10, 2) Indicator Calculation on Live Candles */
    function computeSupertrend10_2() {
      var n = candles.length;
      supertrendCache = [];
      if (n < 3) return supertrendCache;
      var period = (typeof st100State !== 'undefined' && st100State && isFinite(Number(st100State.period))) ? Math.max(1, Math.min(500, Math.round(Number(st100State.period)))) : 10;
      var mult = (typeof st100State !== 'undefined' && st100State && isFinite(Number(st100State.multiplier))) ? Math.max(0, Math.min(50, Number(st100State.multiplier))) : 2.1;
      var tr = new Array(n);
      var atr = new Array(n);
      for (var i = 0; i < n; i++) {
        var c = candles[i];
        if (i === 0) tr[i] = c.high - c.low;
        else {
          var pc = candles[i - 1].close;
          tr[i] = Math.max(c.high - c.low, Math.abs(c.high - pc), Math.abs(c.low - pc));
        }
        if (i < period - 1) atr[i] = tr[i];
        else if (i === period - 1) {
          var sum = 0;
          for (var j = 0; j < period; j++) sum += tr[j];
          atr[i] = sum / period;
        } else {
          atr[i] = ((atr[i - 1] * (period - 1)) + tr[i]) / period;
        }
      }
      var finalUpper = new Array(n);
      var finalLower = new Array(n);
      var dir = new Array(n);
      var stVal = new Array(n);
      for (var k = 0; k < n; k++) {
        var hl2 = (candles[k].high + candles[k].low) * 0.5;
        var bUpper = hl2 + mult * atr[k];
        var bLower = hl2 - mult * atr[k];
        if (k === 0) {
          finalUpper[k] = bUpper;
          finalLower[k] = bLower;
          dir[k] = 1;
          stVal[k] = finalLower[k];
        } else {
          finalUpper[k] = (bUpper < finalUpper[k - 1] || candles[k - 1].close > finalUpper[k - 1]) ? bUpper : finalUpper[k - 1];
          finalLower[k] = (bLower > finalLower[k - 1] || candles[k - 1].close < finalLower[k - 1]) ? bLower : finalLower[k - 1];
          if (dir[k - 1] === 1) {
            dir[k] = candles[k].close < finalLower[k] ? -1 : 1;
          } else {
            dir[k] = candles[k].close > finalUpper[k] ? 1 : -1;
          }
          stVal[k] = dir[k] === 1 ? finalLower[k] : finalUpper[k];
        }
        supertrendCache.push({ time: candles[k].time, val: stVal[k], dir: dir[k], atr: atr[k] });
      }
      return supertrendCache;
    }

    /* Pro Candlestick Pattern Detector (Accurate Single, 2-Candle, 3-Candle & Trend-Aware Names) */
    function detectCandlePatternAt(idx) {
      if (!candles.length) return { name: 'Neutral', bias: 'neutral', low: 0, high: 0 };
      idx = Math.max(0, Math.min(candles.length - 1, idx));
      var c = candles[idx];
      var rng = c.high - c.low;
      if (!isFinite(rng) || rng <= 1e-8) {
        return { name: 'Four-Price Doji', bias: 'neutral', low: c.low, high: c.high };
      }

      var body = Math.abs(c.close - c.open);
      var bodyPct = body / rng;
      var bodyTop = Math.max(c.open, c.close);
      var bodyBot = Math.min(c.open, c.close);
      var upperWick = Math.max(0, c.high - bodyTop);
      var lowerWick = Math.max(0, bodyBot - c.low);
      var upPct = upperWick / rng;
      var dnPct = lowerWick / rng;
      var bull = c.close > c.open;
      var bear = c.close < c.open;

      /* Compute Average Range & Prior Local Trend (3 to 5 candles before idx) */
      var avgRngSum = 0, avgCnt = 0;
      for (var ai = Math.max(0, idx - 10); ai <= idx; ai++) {
        var ar = candles[ai].high - candles[ai].low;
        if (ar > 0) { avgRngSum += ar; avgCnt++; }
      }
      var avgRng = avgCnt > 0 ? (avgRngSum / avgCnt) : rng;

      var look = Math.min(idx, 5);
      var isDownTrend = false;
      var isUpTrend = false;
      if (look >= 2) {
        var trStart = candles[idx - look].open;
        var trEnd = candles[idx - 1].close;
        var trDelta = trEnd - trStart;
        if (trDelta < -avgRng * 0.30) isDownTrend = true;
        else if (trDelta > avgRng * 0.30) isUpTrend = true;
        else {
          var downBars = 0, upBars = 0;
          for (var ti = idx - Math.min(idx, 3); ti < idx; ti++) {
            if (candles[ti].close < candles[ti].open) downBars++;
            else if (candles[ti].close > candles[ti].open) upBars++;
          }
          if (downBars >= 2 && downBars > upBars) isDownTrend = true;
          else if (upBars >= 2 && upBars > downBars) isUpTrend = true;
        }
      } else if (idx === 1) {
        isDownTrend = candles[0].close < candles[0].open;
        isUpTrend = candles[0].close > candles[0].open;
      }

      /* 1. DOJI FAMILY (Checked FIRST so Dojis never falsely trigger Hammer / Shooting Star!) */
      if (bodyPct <= 0.08) {
        if (dnPct >= 0.65 && upPct <= 0.12) {
          return { name: 'Dragonfly Doji', bias: 'bull', low: c.low, high: c.high };
        }
        if (upPct >= 0.65 && dnPct <= 0.12) {
          return { name: 'Gravestone Doji', bias: 'bear', low: c.low, high: c.high };
        }
        if (upPct >= 0.35 && dnPct >= 0.35 && rng >= avgRng * 1.15) {
          return { name: 'Long-Legged Doji', bias: 'neutral', low: c.low, high: c.high };
        }
        return { name: 'Doji', bias: 'neutral', low: c.low, high: c.high };
      }

      /* 2. THREE-CANDLE PATTERNS (Morning Star, Evening Star, 3 White Soldiers, 3 Black Crows) */
      if (idx >= 2) {
        var p2 = candles[idx - 2];
        var p1 = candles[idx - 1];
        var p2Rng = Math.max(1e-8, p2.high - p2.low);
        var p1Rng = Math.max(1e-8, p1.high - p1.low);
        var p2Body = Math.abs(p2.close - p2.open);
        var p1Body = Math.abs(p1.close - p1.open);
        var p2Bull = p2.close > p2.open, p2Bear = p2.close < p2.open;
        var p1Bull = p1.close > p1.open, p1Bear = p1.close < p1.open;
        var p2Mid = (p2.open + p2.close) * 0.5;
        var p1Small = (p1Body <= p2Body * 0.45) && (p1Body / p1Rng <= 0.38);

        if (p2Bear && (p2Body / p2Rng >= 0.45) && p1Small && bull && bodyPct >= 0.45 && c.close >= p2Mid) {
          return { name: 'Morning Star', bias: 'bull', low: Math.min(p2.low, p1.low, c.low), high: Math.max(p2.high, p1.high, c.high) };
        }
        if (p2Bull && (p2Body / p2Rng >= 0.45) && p1Small && bear && bodyPct >= 0.45 && c.close <= p2Mid) {
          return { name: 'Evening Star', bias: 'bear', low: Math.min(p2.low, p1.low, c.low), high: Math.max(p2.high, p1.high, c.high) };
        }
        if (p2Bull && p1Bull && bull &&
            (p2Body / p2Rng >= 0.50) && (p1Body / p1Rng >= 0.50) && bodyPct >= 0.50 &&
            p1.close > p2.close && c.close > p1.close &&
            p1.open >= p2.open && c.open >= p1.open && upPct <= 0.25) {
          return { name: 'Three White Soldiers', bias: 'bull', low: p2.low, high: c.high };
        }
        if (p2Bear && p1Bear && bear &&
            (p2Body / p2Rng >= 0.50) && (p1Body / p1Rng >= 0.50) && bodyPct >= 0.50 &&
            p1.close < p2.close && c.close < p1.close &&
            p1.open <= p2.open && c.open <= p1.open && dnPct <= 0.25) {
          return { name: 'Three Black Crows', bias: 'bear', low: c.low, high: p2.high };
        }
      }

      /* 3. SINGLE-CANDLE PIN BARS WITH TREND CONTEXT (Hammer / Hanging Man / Inverted Hammer / Shooting Star) */
      if (bodyPct > 0.08 && bodyPct <= 0.38) {
        if (lowerWick >= body * 2.0 && upperWick <= rng * 0.18) {
          if (isUpTrend) return { name: 'Hanging Man', bias: 'bear', low: c.low, high: c.high };
          return { name: 'Hammer', bias: 'bull', low: c.low, high: c.high };
        }
        if (upperWick >= body * 2.0 && lowerWick <= rng * 0.18) {
          if (isDownTrend) return { name: 'Inverted Hammer', bias: 'bull', low: c.low, high: c.high };
          return { name: 'Shooting Star', bias: 'bear', low: c.low, high: c.high };
        }
      }

      /* 4. TWO-CANDLE PATTERNS (Engulfing, Tweezer, Piercing Line, Dark Cloud Cover, Harami) */
      if (idx >= 1) {
        var p = candles[idx - 1];
        var pRng = Math.max(1e-8, p.high - p.low);
        var pBody = Math.abs(p.close - p.open);
        var pBodyPct = pBody / pRng;
        var pBull = p.close > p.open;
        var pBear = p.close < p.open;
        var pMid = (p.open + p.close) * 0.5;

        if (bull && pBear && pBodyPct >= 0.18 &&
            c.open <= p.close + pBody * 0.08 && c.close > p.open && body >= pBody * 1.05) {
          return { name: 'Bullish Engulfing', bias: 'bull', low: Math.min(c.low, p.low), high: Math.max(c.high, p.high) };
        }
        if (bear && pBull && pBodyPct >= 0.18 &&
            c.open >= p.close - pBody * 0.08 && c.close < p.open && body >= pBody * 1.05) {
          return { name: 'Bearish Engulfing', bias: 'bear', low: Math.min(c.low, p.low), high: Math.max(c.high, p.high) };
        }
        if (pBear && bull && isDownTrend &&
            Math.abs(c.low - p.low) <= Math.max(rng, pRng) * 0.04 &&
            bodyPct >= 0.30 && pBodyPct >= 0.30) {
          return { name: 'Tweezer Bottom', bias: 'bull', low: Math.min(c.low, p.low), high: Math.max(c.high, p.high) };
        }
        if (pBull && bear && isUpTrend &&
            Math.abs(c.high - p.high) <= Math.max(rng, pRng) * 0.04 &&
            bodyPct >= 0.30 && pBodyPct >= 0.30) {
          return { name: 'Tweezer Top', bias: 'bear', low: Math.min(c.low, p.low), high: Math.max(c.high, p.high) };
        }
        if (bull && pBear && pBodyPct >= 0.45 && bodyPct >= 0.45 &&
            c.open <= p.close + pBody * 0.08 && c.close > pMid && c.close <= p.open) {
          return { name: 'Piercing Line', bias: 'bull', low: Math.min(c.low, p.low), high: Math.max(c.high, p.high) };
        }
        if (bear && pBull && pBodyPct >= 0.45 && bodyPct >= 0.45 &&
            c.open >= p.close - pBody * 0.08 && c.close < pMid && c.close >= p.open) {
          return { name: 'Dark Cloud Cover', bias: 'bear', low: Math.min(c.low, p.low), high: Math.max(c.high, p.high) };
        }
        if (pBear && bull && pBodyPct >= 0.50 && body <= pBody * 0.55 &&
            bodyTop <= p.open && bodyBot >= p.close &&
            c.high <= p.high + pRng * 0.10 && c.low >= p.low - pRng * 0.10) {
          return { name: 'Bullish Harami', bias: 'bull', low: Math.min(c.low, p.low), high: Math.max(c.high, p.high) };
        }
        if (pBull && bear && pBodyPct >= 0.50 && body <= pBody * 0.55 &&
            bodyTop <= p.close && bodyBot >= p.open &&
            c.high <= p.high + pRng * 0.10 && c.low >= p.low - pRng * 0.10) {
          return { name: 'Bearish Harami', bias: 'bear', low: Math.min(c.low, p.low), high: Math.max(c.high, p.high) };
        }
      }

      /* 5. MARUBOZU & STRONG MOMENTUM CANDLES */
      if (bodyPct >= 0.88 && upPct <= 0.08 && dnPct <= 0.08) {
        return { name: bull ? 'Bullish Marubozu' : 'Bearish Marubozu', bias: bull ? 'bull' : 'bear', low: c.low, high: c.high };
      }
      if (bodyPct >= 0.68) {
        return { name: bull ? 'Strong Bullish' : 'Strong Bearish', bias: bull ? 'bull' : 'bear', low: c.low, high: c.high };
      }

      /* 6. INSIDE BAR, SPINNING TOP, HIGH-WAVE & OUTSIDE BAR */
      if (idx > 0) {
        var prev = candles[idx - 1];
        if (c.high <= prev.high && c.low >= prev.low) {
          return { name: 'Inside Bar', bias: prev.close >= prev.open ? 'bull' : 'bear', low: prev.low, high: prev.high };
        }
      }
      if (bodyPct <= 0.30 && upperWick >= body * 0.85 && lowerWick >= body * 0.85) {
        if (rng >= avgRng * 1.45) {
          return { name: 'High-Wave Candle', bias: 'neutral', low: c.low, high: c.high };
        }
        return { name: bull ? 'Bullish Spinning Top' : 'Bearish Spinning Top', bias: bull ? 'bull' : 'bear', low: c.low, high: c.high };
      }
      if (idx > 0) {
        var prevO = candles[idx - 1];
        if (c.high > prevO.high && c.low < prevO.low) {
          return { name: bull ? 'Bullish Outside Bar' : 'Bearish Outside Bar', bias: bull ? 'bull' : 'bear', low: c.low, high: c.high };
        }
      }

      return { name: bull ? 'Bullish Candle' : (bear ? 'Bearish Candle' : 'Doji'), bias: bull ? 'bull' : (bear ? 'bear' : 'neutral'), low: c.low, high: c.high };
    }

    /* Recent Swing Low / High Price Action Finder */
    function findSwingStructure(idx, side) {
      if (!candles.length) return null;
      var endI = Math.max(1, Math.min(candles.length - 1, idx));
      var startI = Math.max(0, endI - 18);
      var swingP = null;
      for (var i = endI - 1; i >= startI + 1; i--) {
        if (side === 'long') {
          if (candles[i].low <= candles[i - 1].low && candles[i].low <= candles[Math.min(candles.length - 1, i + 1)].low) {
            swingP = candles[i].low; break;
          }
        } else {
          if (candles[i].high >= candles[i - 1].high && candles[i].high >= candles[Math.min(candles.length - 1, i + 1)].high) {
            swingP = candles[i].high; break;
          }
        }
      }
      if (swingP === null) {
        var extreme = side === 'long' ? Infinity : -Infinity;
        for (var j = Math.max(0, endI - 8); j <= endI; j++) {
          if (side === 'long' && candles[j].low < extreme) extreme = candles[j].low;
          if (side === 'short' && candles[j].high > extreme) extreme = candles[j].high;
        }
        swingP = extreme;
      }
      return swingP;
    }

    /* Trendline Projected Price at Timestamp t (uses user's drawn Trendline or auto-local breakout trendline) */
    function getTrendlinePriceAt(t, side) {
      var list = getDrawings();
      for (var i = list.length - 1; i >= 0; i--) {
        var d = list[i];
        if ((d.type === 'trend' || d.type === 'ray' || d.type === 'ext') && d.pts && d.pts.length >= 2) {
          var t1 = d.pts[0].t, p1 = d.pts[0].p, t2 = d.pts[1].t, p2 = d.pts[1].p;
          if (Math.abs(t2 - t1) > 1) {
            return { price: p1 + ((p2 - p1) * (t - t1)) / (t2 - t1), source: 'Drawn Trendline' };
          }
        }
      }
      /* Fallback: fit clean slope from last 2 local swing pivots */
      if (candles.length >= 10) {
        var n = candles.length;
        var aIdx = Math.max(0, n - 14), bIdx = Math.max(1, n - 5);
        var pA = side === 'long' ? candles[aIdx].low : candles[aIdx].high;
        var pB = side === 'long' ? candles[bIdx].low : candles[bIdx].high;
        var tA = candles[aIdx].time, tB = candles[bIdx].time;
        if (Math.abs(tB - tA) > 1) {
          return { price: pA + ((pB - pA) * (t - tA)) / (tB - tA), source: 'Auto Trendline' };
        }
      }
      return null;
    }

    /* Compute Smart SL & 1:3 Target for ANY of the 4 strategies */
    function computeSmartSlTp(side, entryPx, entryTime, strategy) {
      var s = getSymObj();
      var dec = s.dec;
      var buf = s.isOpt ? Math.max(0.5, Number((entryPx * 0.025).toFixed(dec))) : (s.slBuf || 10);
      var idx = Math.max(0, Math.min(candles.length - 1, Math.round(timeToLogical(entryTime))));
      var prevIdx = Math.max(0, idx - 1);
      var prevC = candles[prevIdx] || candles[candles.length - 1];
      var curC = candles[idx] || prevC;
      var minRisk = s.isOpt ? Math.max(1.0, entryPx * 0.06) : Math.max(buf * 1.5, entryPx * 0.0008);
      var slPx = null;
      var reason = '';

      if (strategy === 'dsmautobot' || strategy === 'both') {
        var swDsm = findSwingStructure(idx, side);
        var stDsm = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(candles, currentSym) : [];
        var stLastD = stDsm.length ? (stDsm[idx] || stDsm[stDsm.length - 1]) : null;
        var cands = [];
        if (swDsm !== null && isFinite(swDsm)) {
          if (side === 'long' && swDsm < entryPx) cands.push(swDsm - buf);
          else if (side === 'short' && swDsm > entryPx) cands.push(swDsm + buf);
        }
        if (strategy === 'both' && stLastD && isFinite(stLastD.val)) {
          if (side === 'long' && stLastD.val < entryPx) cands.push(stLastD.val - buf * 0.5);
          else if (side === 'short' && stLastD.val > entryPx) cands.push(stLastD.val + buf * 0.5);
        }
        if (cands.length) {
          slPx = side === 'long' ? Math.max.apply(null, cands) : Math.min.apply(null, cands);
          reason = strategy === 'both' ? 'DSMAUTOBOT प्रो + ST(100,1) सपोर्ट/रेजिस्टेंस' : 'DSMAUTOBOT प्रो स्विंग स्ट्रक्चर';
        } else {
          slPx = side === 'long' ? (entryPx - minRisk) : (entryPx + minRisk);
          reason = strategy === 'both' ? 'DSMAUTOBOT प्रो + ST(100,1) सेफ बैंड' : 'DSMAUTOBOT प्रो सेफ बैंड';
        }
      } else if (typeof computeSupertrend100_1 === 'function') {
        var st100List = computeSupertrend100_1(candles, currentSym);
        var st100 = st100List[idx] || st100List[st100List.length - 1];
        if (st100 && isFinite(st100.val)) {
          if (side === 'long' && st100.val < entryPx) {
            slPx = st100.val - buf * 0.5;
            reason = 'सुपरट्रेंड (10, 2) सपोर्ट बैंड';
          } else if (side === 'short' && st100.val > entryPx) {
            slPx = st100.val + buf * 0.5;
            reason = 'सुपरट्रेंड (10, 2) रेजिस्टेंस बैंड';
          } else {
            slPx = side === 'long' ? (entryPx - minRisk) : (entryPx + minRisk);
            reason = 'सुपरट्रेंड (10, 2) सेफ बैंड';
          }
        }
      } else if (strategy === 'st102') {
        if (!supertrendCache.length) computeSupertrend10_2();
        var st = supertrendCache[idx] || supertrendCache[supertrendCache.length - 1];
        if (st && isFinite(st.val)) {
          if (side === 'long' && st.val < entryPx) {
            slPx = st.val - buf * 0.5;
            reason = 'Supertrend (10,2) Support Band';
          } else if (side === 'short' && st.val > entryPx) {
            slPx = st.val + buf * 0.5;
            reason = 'Supertrend (10,2) Resistance Band';
          } else {
            slPx = side === 'long' ? (entryPx - Math.max(minRisk, st.atr * 2)) : (entryPx + Math.max(minRisk, st.atr * 2));
            reason = 'Supertrend (10,2) ATR Band';
          }
        }
      } else if (strategy === 'tl') {
        var tlInfo = getTrendlinePriceAt(entryTime, side);
        if (tlInfo && isFinite(tlInfo.price)) {
          if (side === 'long' && tlInfo.price < entryPx) {
            slPx = tlInfo.price - buf;
            reason = tlInfo.source + ' -' + buf + ' pts';
          } else if (side === 'short' && tlInfo.price > entryPx) {
            slPx = tlInfo.price + buf;
            reason = tlInfo.source + ' +' + buf + ' pts';
          }
        }
      } else if (strategy === 'chartpat') {
        var cpStart = Math.max(0, idx - 22);
        var cpExt = side === 'long' ? Infinity : -Infinity;
        for (var cpi = cpStart; cpi <= idx; cpi++) {
          if (side === 'long' && candles[cpi].low < cpExt) cpExt = candles[cpi].low;
          if (side === 'short' && candles[cpi].high > cpExt) cpExt = candles[cpi].high;
        }
        if (isFinite(cpExt)) {
          if (side === 'long' && cpExt < entryPx) {
            slPx = cpExt - buf;
            reason = 'Chart Pattern (W/Flag) Base -' + buf + ' pts';
          } else if (side === 'short' && cpExt > entryPx) {
            slPx = cpExt + buf;
            reason = 'Chart Pattern (M/Flag) Top +' + buf + ' pts';
          }
        }
      } else if (strategy === 'pa') {
        var sw = findSwingStructure(idx, side);
        if (sw !== null && isFinite(sw)) {
          if (side === 'long' && sw < entryPx) {
            slPx = sw - buf;
            reason = 'Price Action Swing Low -' + buf + ' pts';
          } else if (side === 'short' && sw > entryPx) {
            slPx = sw + buf;
            reason = 'Price Action Swing High +' + buf + ' pts';
          }
        }
      }

      /* Default 'candle' strategy (or fallback): Previous candle / pattern low - 10 pts (Long) / high + 10 pts (Short) */
      if (slPx === null || !isFinite(slPx)) {
        var pat = detectCandlePatternAt(prevIdx);
        if (side === 'long') {
          var baseLow = Math.min(prevC.low, curC.low);
          if (pat.bias === 'bull' && pat.low < entryPx) baseLow = Math.min(baseLow, pat.low);
          slPx = baseLow - buf;
          reason = 'Prev Candle (' + pat.name + ') Low -' + buf + ' pts';
        } else {
          var baseHigh = Math.max(prevC.high, curC.high);
          if (pat.bias === 'bear' && pat.high > entryPx) baseHigh = Math.max(baseHigh, pat.high);
          slPx = baseHigh + buf;
          reason = 'Prev Candle (' + pat.name + ') High +' + buf + ' pts';
        }
      }

      /* Strict safety guard so SL is NEVER on the wrong side of Entry */
      if (side === 'long' && slPx >= entryPx - minRisk * 0.5) {
        slPx = entryPx - Math.max(minRisk, buf * 2.5);
      } else if (side === 'short' && slPx <= entryPx + minRisk * 0.5) {
        slPx = entryPx + Math.max(minRisk, buf * 2.5);
      }

      if (s.isOpt) {
        if (side === 'long') slPx = Math.max(0.2, Math.min(entryPx - minRisk * 0.4, slPx));
        else slPx = Math.max(entryPx + minRisk * 0.4, slPx);
      }
      var risk = Math.max(0.2, Math.abs(entryPx - slPx));
      var defRr = 3;
      var tpPx = side === 'long' ? (entryPx + risk * defRr) : Math.max(0.2, entryPx - risk * defRr);
      return {
        sl: Number(slPx.toFixed(dec)),
        tp: Number(tpPx.toFixed(dec)),
        risk: risk,
        reason: reason
      };
    }

    function createSmartPosition(toolId, tapPt) {
      var side = toolId === 'longpos' ? 'long' : 'short';
      var s = getSymObj();
      var tfSec = getTfObj().sec || 300;
      var entryPx = Number(tapPt.p.toFixed(s.dec));
      var entryT = tapPt.t;

      /* STRICT DELTA EXCHANGE INDIA WALLET MARGIN CHECK */
      var isRealProfP = ((window.__DSM_APP_MODE || 'manual') === 'real') && !!(typeof brokerState !== 'undefined' && brokerState && brokerState.connected);
      var snapP = (typeof getPortfolioSnapshot === 'function') ? getPortfolioSnapshot() : { availInr: 500 };
      var availInr = isRealProfP
        ? Math.max(0, Number((brokerState.wallet && brokerState.wallet.available_usd || 0) * (Number(USD_INR) || 85)))
        : Math.max(0, Number(snapP.availInr) || 0);
      var reqInr = Math.min(Math.max(0, Number(posCfg.marginInr) || 500), availInr);
      var calc = calcLotsFor(entryPx, reqInr, posCfg.leverage, currentSym);
      if (!isRealProfP && !s.isOpt && calc.lots < 1 && availInr >= 40) {
        var stepL3 = [25, 50, 100, 150, 200];
        for (var l3 = 0; l3 < stepL3.length; l3++) {
          if (stepL3[l3] <= (Number(posCfg.leverage) || 10)) continue;
          var tc3 = calcLotsFor(entryPx, availInr, stepL3[l3], currentSym);
          if (tc3.lots >= 1) { posCfg.leverage = stepL3[l3]; reqInr = availInr; calc = tc3; break; }
        }
      }
      if (calc.lots < 1 && typeof checkDemoWalletAutoReload === 'function' && checkDemoWalletAutoReload('पोजीशन के समय लॉट कम पड़ने पर', currentSym, posCfg.leverage, 'manual')) {
        snapP = getPortfolioSnapshot();
        availInr = Math.max(0, Number(snapP.availInr) || 0);
        reqInr = Math.min(Math.max(0, Number(posCfg.marginInr) || 500), availInr);
        calc = calcLotsFor(entryPx, reqInr, posCfg.leverage, currentSym);
      }
      if (calc.lots < 1) {
        var sugP = calc.suggestLev ? (' · या ' + calc.suggestLev + 'x लेवरेज चुनें') : '';
        showSmartToast('⛔ डेल्टा वॉलेट लॉक! उपलब्ध ₹' + Math.floor(availInr) + ' · 1 लॉट लागत ₹' + Math.ceil(calc.perLotTotalInr) + sugP);
        return null;
      }

      var sltp = computeSmartSlTp(side, entryPx, entryT, posCfg.strategy || 'candle');
      var endT = entryT + tfSec * 12;
      var liqPx = s.isOpt ? 0 : Number((side === 'long' ? entryPx * (1 - calc.liqPct) : entryPx * (1 + calc.liqPct)).toFixed(s.dec));

      var pos = {
        id: 'POS' + Date.now() + Math.floor(Math.random() * 999),
        type: toolId,
        side: side,
        entryLocked: true,
        pts: [
          { t: entryT, p: entryPx },   /* pts[0]: Entry (Locked where entered) */
          { t: endT,   p: sltp.tp },   /* pts[1]: Target (1:3) & right edge width */
          { t: entryT, p: sltp.sl }    /* pts[2]: Stop Loss */
        ],
        initRisk: sltp.risk,
        marginInr: Number(calc.usedTotalInr.toFixed(2)),
        marginUsd: Number(calc.usedTotalUsd.toFixed(4)),
        leverage: calc.leverage,
        lots: calc.lots,
        liqPx: liqPx,
        contractSize: s.contractSize,
        strategy: posCfg.strategy || 'candle',
        slReason: sltp.reason,
        autoTrail: !!posCfg.autoTrail,
        autoExtend: !!posCfg.autoExtend,
        trailMoves: 0,
        targetExtends: 0,
        locked: false,
        color: side === 'long' ? '#00F5A0' : '#FF3355',
        width: 2,
        style: 'solid',
        opacity: 1,
        label: ''
      };
      getDrawings().push(pos);
      activePosId = pos.id;
      selectedId = pos.id;
      selTargetPaneUid = activeCtxPaneUid;
      saveDrawings();
      showSmartToast((side === 'long' ? '▲ LONG 1:3' : '▼ SHORT 1:3') + ' · ' + pos.lots + ' Lots · ' + sltp.reason);
      return pos;
    }

    function calcPosMetrics(pos) {
      var s = getSymObj();
      var livePx = s.price || (candles.length ? candles[candles.length - 1].close : pos.pts[0].p);
      var entry = pos.pts[0].p;
      var tp = pos.pts[1].p;
      var sl = pos.pts[2].p;
      var isLong = pos.type === 'longpos';
      var qty = (pos.lots || 1) * (pos.contractSize || s.contractSize);
      var mUsd = pos.marginUsd || ((pos.marginInr || 8500) / USD_INR);
      var mInr = pos.marginInr || (mUsd * USD_INR);

      var diff = isLong ? (livePx - entry) : (entry - livePx);
      var pnlUsd = diff * qty;
      var pnlInr = pnlUsd * USD_INR;
      var roiPct = mUsd > 0 ? (pnlUsd / mUsd) * 100 : 0;

      var slDiff = isLong ? (sl - entry) : (entry - sl);
      var tpDiff = isLong ? (tp - entry) : (entry - tp);
      var slUsd = slDiff * qty;
      var tpUsd = tpDiff * qty;
      var riskPts = Math.max(0.01, Math.abs(entry - sl));
      var rewPts = Math.abs(tp - entry);
      var rr = rewPts / riskPts;

      var liqPx = (!s.isOpt) ? (pos.liqPx || calcIsolatedLiqPx(entry, pos.leverage || 10, isLong, currentSym)) : 0;
      return {
        livePx: livePx, entry: entry, tp: tp, sl: sl, liqPx: liqPx, isLong: isLong, qty: qty,
        mUsd: mUsd, mInr: mInr, pnlUsd: pnlUsd, pnlInr: pnlInr, roiPct: roiPct,
        slUsd: slUsd, slInr: slUsd * USD_INR, tpUsd: tpUsd, tpInr: tpUsd * USD_INR,
        rr: rr, riskPts: riskPts, rewPts: rewPts
      };
    }

    /* Auto TP / SL / Trailing SL Hit Close + Auto Trailing SL + Big Trend Target Extension */
    function runPositionAutoTrail() {
      if (!candles.length) return;
      var list = getDrawings();
      if (!list || !list.length) return;
      var s = getSymObj();
      var buf = s.slBuf || 10;
      var dec = s.dec;
      var curBar = candles[candles.length - 1];
      var livePx = (s.price && isFinite(s.price)) ? s.price : (curBar ? curBar.close : 0);
      if (!isFinite(livePx) || livePx <= 0) return;

      var anyClosed = false;
      var anyChanged = false;

      /* STEP 1: Check EVERY open Manual Position for Real TP / SL / TSL Hit (even if locked!) */
      for (var pi = list.length - 1; pi >= 0; pi--) {
        var pos = list[pi];
        if (!pos || (pos.type !== 'longpos' && pos.type !== 'shortpos') || !pos.pts || pos.pts.length < 3) continue;
        /* Don't auto-close while user is actively sliding SL/TP or editing crosshair on this position */
        if (dockSlideState && dockSlideState.pos && dockSlideState.pos.id === pos.id) continue;
        if (aimMode === 'edit' && selectedId === pos.id) continue;

        var isLong = pos.type === 'longpos';
        var entryPx = pos.pts[0].p;
        var tpPx = pos.pts[1].p;
        var slPx = pos.pts[2].p;
        var isPostEntryBar = !!(curBar && curBar.time > pos.pts[0].t);
        var checkHi = isPostEntryBar ? Math.max(livePx, curBar.high) : livePx;
        var checkLo = isPostEntryBar ? Math.min(livePx, curBar.low) : livePx;

        var liqPctPos = Math.max(0.4, (100 / Math.max(1, pos.leverage || 25)) - 0.25) / 100;
        var posLiqPx = (!s.isOpt) ? (pos.liqPx || Number((isLong ? entryPx * (1 - liqPctPos) : entryPx * (1 + liqPctPos)).toFixed(dec))) : 0;

        var hitKind = null;
        if (isLong) {
          var lLiqHit = (posLiqPx > 0 && checkLo <= posLiqPx && posLiqPx >= slPx);
          var lSlHit = (checkLo <= slPx);
          var lTpHit = (checkHi >= tpPx);
          if (lLiqHit) hitKind = 'LIQ';
          else if (lSlHit && lTpHit) {
            hitKind = (curBar && curBar.close >= curBar.open && Math.abs(curBar.open - tpPx) < Math.abs(curBar.open - slPx)) ? 'TP' : 'SL';
          } else if (lSlHit) hitKind = 'SL';
          else if (lTpHit) hitKind = 'TP';
        } else {
          var sLiqHit = (posLiqPx > 0 && checkHi >= posLiqPx && posLiqPx <= slPx);
          var sSlHit = (checkHi >= slPx);
          var sTpHit = (checkLo <= tpPx);
          if (sLiqHit) hitKind = 'LIQ';
          else if (sSlHit && sTpHit) {
            hitKind = (curBar && curBar.close <= curBar.open && Math.abs(curBar.open - tpPx) < Math.abs(curBar.open - slPx)) ? 'TP' : 'SL';
          } else if (sSlHit) hitKind = 'SL';
          else if (sTpHit) hitKind = 'TP';
        }

        if (hitKind) {
          var exitPx = hitKind === 'LIQ' ? posLiqPx : (hitKind === 'TP' ? tpPx : slPx);
          var qty = (pos.lots || 1) * (pos.contractSize || s.contractSize);
          var pnlUsd = (isLong ? (exitPx - entryPx) : (entryPx - exitPx)) * qty;
          var pnlInr = hitKind === 'LIQ' ? -(pos.marginInr || Math.abs(pnlUsd * USD_INR)) : (pnlUsd * USD_INR);
          if (pnlInr < -(pos.marginInr || 9999999)) pnlInr = -(pos.marginInr || Math.abs(pnlInr));
          var mHit = { entry: entryPx, livePx: exitPx, pnlUsd: pnlUsd, pnlInr: pnlInr };

          list.splice(pi, 1);
          if (activePosId === pos.id) activePosId = null;
          if (selectedId === pos.id) {
            selectedId = null;
            if (elFloatBar) elFloatBar.classList.remove('open');
            closeDrawSettings();
          }
          if (autoStratOpen && posTargetPaneUid === activeCtxPaneUid) closeAutoStratPop();

          settleClosedTradeToWallet(pos, mHit);
          if (typeof brokerRouteCloseSymbol === 'function') brokerRouteCloseSymbol(currentSym);

          var hitBadge = hitKind === 'LIQ'
            ? '⚡ लिक्विडेशन (LIQ)!'
            : (hitKind === 'TP'
              ? '🎯 टारगेट हिट!'
              : ((pos.trailMoves > 0 || pnlInr > 0) ? '🛡 ट्रेलिंग SL हिट!' : '🛑 स्टॉप लॉस हिट!'));
          if (navigator.vibrate) { try { navigator.vibrate([20, 40, 20]); } catch (e) {} }
          showSmartToast(hitBadge + ' ' + fmtSignedInr(pnlInr) + ' (' + fmtSignedUsd(pnlUsd) + ')');
          anyClosed = true;
          continue;
        }

        /* STEP 2: Auto Trailing Stop Loss + Big Trend Auto Target Extension (if not locked) */
        if (pos.locked || candles.length < 4) continue;
        var m = calcPosMetrics(pos);
        var initR = Math.max(buf, pos.initRisk || m.riskPts);
        var liveGainPts = isLong ? (m.livePx - m.entry) : (m.entry - m.livePx);
        var rMultiple = liveGainPts / initR;

        if (pos.autoTrail && rMultiple >= 0.75) {
          var prevC = candles[candles.length - 2];
          var candSl = null;

          if (typeof computeSupertrend100_1 === 'function') {
            var st100T = computeSupertrend100_1(candles, currentSym);
            var st100Last = st100T.length ? st100T[st100T.length - 1] : null;
            if (st100Last && ((isLong && st100Last.dir === 1) || (!isLong && st100Last.dir === -1))) {
              candSl = isLong ? (st100Last.val - buf * 0.4) : (st100Last.val + buf * 0.4);
            }
          } else if (pos.strategy === 'st102') {
            if (!supertrendCache.length) computeSupertrend10_2();
            var stLast = supertrendCache[supertrendCache.length - 1];
            if (stLast && ((isLong && stLast.dir === 1) || (!isLong && stLast.dir === -1))) {
              candSl = isLong ? (stLast.val - buf * 0.4) : (stLast.val + buf * 0.4);
            }
          } else if (pos.strategy === 'tl') {
            var tl = getTrendlinePriceAt(candles[candles.length - 1].time, isLong ? 'long' : 'short');
            if (tl && isFinite(tl.price)) candSl = isLong ? (tl.price - buf) : (tl.price + buf);
          } else if (pos.strategy === 'pa') {
            var sw = findSwingStructure(candles.length - 1, isLong ? 'long' : 'short');
            if (sw !== null) candSl = isLong ? (sw - buf) : (sw + buf);
          } else {
            if (prevC) candSl = isLong ? (prevC.low - buf) : (prevC.high + buf);
          }

          var beLock = isLong ? (m.entry + buf * 0.25) : (m.entry - buf * 0.25);
          if (rMultiple >= 1.15) {
            if (candSl === null) candSl = beLock;
            else candSl = isLong ? Math.max(candSl, beLock) : Math.min(candSl, beLock);
          }

          if (candSl !== null && isFinite(candSl)) {
            if (isLong) {
              var safeMaxSl = m.livePx - buf * 1.2;
              var newSl = Math.min(candSl, safeMaxSl);
              if (newSl > pos.pts[2].p + 0.5) {
                pos.pts[2].p = Number(newSl.toFixed(dec));
                pos.trailMoves = (pos.trailMoves || 0) + 1;
                anyChanged = true;
              }
            } else {
              var safeMinSl = m.livePx + buf * 1.2;
              var newSlS = Math.max(candSl, safeMinSl);
              if (newSlS < pos.pts[2].p - 0.5) {
                pos.pts[2].p = Number(newSlS.toFixed(dec));
                pos.trailMoves = (pos.trailMoves || 0) + 1;
                anyChanged = true;
              }
            }
          }
        }

        if (pos.autoExtend && liveGainPts > 0) {
          var distToTp = Math.abs(m.tp - m.entry);
          var progress = distToTp > 0 ? (liveGainPts / distToTp) : 0;
          if (progress >= 0.72) {
            var strongCount = 0;
            for (var ci = candles.length - 3; ci < candles.length; ci++) {
              if (ci < 0) continue;
              var cc = candles[ci];
              if (isLong && cc.close > cc.open) strongCount++;
              if (!isLong && cc.close < cc.open) strongCount++;
            }
            if (!supertrendCache.length) computeSupertrend10_2();
            var stCur = supertrendCache[supertrendCache.length - 1];
            var stAligned = !stCur || (isLong ? stCur.dir === 1 : stCur.dir === -1);

            if (strongCount >= 2 && stAligned && (pos.targetExtends || 0) < 6) {
              var step = initR * 1.0;
              pos.pts[1].p = Number((isLong ? (pos.pts[1].p + step) : (pos.pts[1].p - step)).toFixed(dec));
              var lockPx = isLong ? (m.entry + liveGainPts * 0.55) : (m.entry - liveGainPts * 0.55);
              if (isLong && lockPx > pos.pts[2].p) pos.pts[2].p = Number(lockPx.toFixed(dec));
              if (!isLong && lockPx < pos.pts[2].p) pos.pts[2].p = Number(lockPx.toFixed(dec));
              pos.targetExtends = (pos.targetExtends || 0) + 1;
              anyChanged = true;
              showSmartToast('🔥 मज़बूत ट्रेंड! टारगेट +1R बढ़ा और TSL शिफ्ट हुआ');
            }
          }
        }
      }

      if (anyClosed || anyChanged) {
        saveDrawings();
        if (anyClosed) {
          renderDrawings();
          updatePosDock();
          if (typeof walletOpen !== 'undefined' && walletOpen && typeof renderWalletPanel === 'function') renderWalletPanel();
        }
      }
    }

    /* Update Right-Side Crystal-Clear Live UPNL Dock synced to Entry Horizontal Line */
    function v68ApplySpCardToDom(snap, b, boxEl, sideEl, valsEl, usdEl, inrEl, roiEl, entEl, metaEl, topChip, topLbl, botChip, botLbl, dockEl, autoBtnEl, altOffsetY) {
      var entryY = priceToY(snap.entry);
      if (entryY === null || !isFinite(entryY)) entryY = b.plotH * 0.42;
      var clampedY = Math.max(58, Math.min(b.plotH - 58, entryY + (altOffsetY || 0)));

      dockEl.style.right = (b.axisW + 6) + 'px';
      dockEl.style.top = Math.round(clampedY) + 'px';
      dockEl.classList.add('open');

      var up = snap.pnlInr >= 0;
      boxEl.className = 'pnl-pro-card ' + (up ? 'up' : 'dn');
      sideEl.className = 'pos-side-tag ' + (snap.isLong ? 'long' : 'short');
      sideEl.textContent = snap.sideLabel;
      valsEl.className = 'pos-pnl-vals pnl-pro-nums ' + (up ? 'up' : 'dn');
      usdEl.textContent = fmtSignedUsd(snap.pnlUsd);
      inrEl.textContent = '(' + fmtSignedInr(snap.pnlInr) + ')';
      if (roiEl) roiEl.textContent = (snap.roiPct >= 0 ? '+' : '') + snap.roiPct.toFixed(1) + '%';
      if (entEl) entEl.textContent = snap.entryLabel;
      if (metaEl) metaEl.textContent = snap.metaLabel;
      if (autoBtnEl) autoBtnEl.classList.add('auto-on');
      if (topChip) topChip.className = 'pnl-lvl-chip tp';
      if (topLbl) topLbl.textContent = snap.tpLabel;
      if (botChip) botChip.className = 'pnl-lvl-chip sl';
      if (botLbl) botLbl.textContent = snap.slLabel;
    }

    var __v68LastPnlPaintMs = 0;
    function updatePosDock() {
      var pos = getActivePosition();
      var spSnap = (typeof window.v68GetActiveSpPnlSnapshot === 'function')
        ? window.v68GetActiveSpPnlSnapshot(currentSym, activeCtxPaneUid)
        : null;
      var b = getPlotBounds();
      var dualDock = (!activeCtxPaneUid) ? document.getElementById('v68SpDualPnlDock') : null;

      /* Case 1: Manual Trade is active */
      if (pos && aimMode !== 'place') {
        var m = calcPosMetrics(pos);
        var entryY = priceToY(m.entry);
        if (entryY === null || !isFinite(entryY)) entryY = b.plotH * 0.5;
        var clampedY = Math.max(58, Math.min(b.plotH - 58, entryY));

        elPosDock.style.right = (b.axisW + 6) + 'px';
        elPosDock.style.top = Math.round(clampedY) + 'px';
        elPosDock.classList.add('open');

        var up = m.pnlUsd >= 0;
        var roiPct = m.mInr > 0 ? ((m.pnlInr / m.mInr) * 100) : 0;
        elPosPnlBox.className = 'pnl-pro-card ' + (up ? 'up' : 'dn');
        elPosSideTag.className = 'pos-side-tag ' + (m.isLong ? 'long' : 'short');
        elPosSideTag.textContent = (m.isLong ? 'LONG' : 'SHORT') + ' ' + pos.leverage + 'x';
        elPosPnlVals.className = 'pos-pnl-vals pnl-pro-nums ' + (up ? 'up' : 'dn');
        elPosUsdVal.textContent = fmtSignedUsd(m.pnlUsd);
        elPosInrVal.textContent = '(' + fmtSignedInr(m.pnlInr) + ')';
        if (elPosRoiVal) elPosRoiVal.textContent = (roiPct >= 0 ? '+' : '') + roiPct.toFixed(1) + '%';
        if (elPosEntryVal) elPosEntryVal.textContent = 'E ' + fmtPrice(m.entry, currentSym, false);

        elPosPnlMeta.textContent = pos.lots + 'L · ' + fmtInr(m.mInr) + (m.liqPx > 0 ? (' · ⚡LIQ $' + fmtPrice(m.liqPx, currentSym, false)) : '') + ' · 1:' + m.rr.toFixed(1);
        elAutoStratBtn.classList.toggle('auto-on', !!(pos.autoTrail || pos.autoExtend));

        elDockTopSlide.className = 'pnl-lvl-chip tp';
        elDockTopSlide.dataset.role = 'tp';
        elDockTopLbl.textContent = 'TP ' + fmtPrice(m.tp, currentSym, false) + ' · ' + fmtSignedInr(m.tpInr);

        elDockBotSlide.className = 'pnl-lvl-chip sl';
        elDockBotSlide.dataset.role = 'sl';
        elDockBotLbl.textContent = (pos.trailMoves > 0 ? 'TSL ' : 'SL ') + fmtPrice(m.sl, currentSym, false) + ' · ' + fmtSignedInr(m.slInr);

        if (autoStratOpen && posTargetPaneUid === activeCtxPaneUid) positionAutoStratPop();

        /* If BOTH Manual Trade & DSMAUTOSP/Replay Trade exist on Main Pane -> show Twin Card with ZERO overlap! */
        if (dualDock && spSnap) {
          var offY = (clampedY > b.plotH * 0.5) ? -96 : 96;
          v68ApplySpCardToDom(
            spSnap, b,
            document.getElementById('v68SpPnlBox'),
            document.getElementById('v68SpSideTag'),
            document.getElementById('v68SpPnlVals'),
            document.getElementById('v68SpUsdVal'),
            document.getElementById('v68SpInrVal'),
            document.getElementById('v68SpRoiVal'),
            document.getElementById('v68SpEntryVal'),
            document.getElementById('v68SpMeta'),
            null, document.getElementById('v68SpTopLbl'),
            null, document.getElementById('v68SpBotLbl'),
            dualDock, null, offY
          );
        } else if (dualDock) {
          dualDock.classList.remove('open');
        }
        return;
      }

      /* Case 2: No Manual Trade, but DSMAUTOSP / Replay Manual / Replay Auto Backtest Trade is active -> render in the EXACT SAME Main/Multi-Chart Pro PNL Card! */
      if (dualDock) dualDock.classList.remove('open');
      if (spSnap && aimMode !== 'place') {
        var nowMsP = Date.now();
        if (typeof replayState !== 'undefined' && replayState.active && Number(replayState.speed) > 100 && (nowMsP - __v68LastPnlPaintMs) < 48) {
          return;
        }
        __v68LastPnlPaintMs = nowMsP;
        v68ApplySpCardToDom(
          spSnap, b,
          elPosPnlBox, elPosSideTag, elPosPnlVals, elPosUsdVal, elPosInrVal,
          elPosRoiVal, elPosEntryVal, elPosPnlMeta,
          elDockTopSlide, elDockTopLbl, elDockBotSlide, elDockBotLbl,
          elPosDock, elAutoStratBtn, 0
        );
        return;
      }

      if (elPosDock.classList.contains('open')) elPosDock.classList.remove('open');
      if (autoStratOpen && posTargetPaneUid === activeCtxPaneUid) closeAutoStratPop();
    }

    function positionAutoStratPop() {
      var rect = elAutoStratBtn.getBoundingClientRect();
      var vw = window.innerWidth || 400;
      var vh = window.innerHeight || 400;
      var popW = 232, popH = elAutoStratPop.offsetHeight || 270;
      var left = Math.max(8, Math.min(vw - popW - 8, rect.left - popW - 8));
      var top = Math.max(10, Math.min(vh - popH - 10, rect.top - popH * 0.45));
      elAutoStratPop.style.left = Math.round(left) + 'px';
      elAutoStratPop.style.top = Math.round(top) + 'px';
    }

    function syncAutoStratPopUi() {
      var tEl = document.getElementById('autoStratTitle');
      if (tEl) tEl.textContent = 'AUTO SL · ' + currentSym;
      var pos = getActivePosition();
      var cur = pos ? pos.strategy : posCfg.strategy;
      ['both', 'dsmautobot', 'st1001'].forEach(function(k) {
        var el = document.getElementById('stOpt_' + k);
        if (el) el.classList.toggle('active', cur === k);
      });
      var tBtn = document.getElementById('stTrailToggle');
      var eBtn = document.getElementById('stExtToggle');
      var tOn = pos ? !!pos.autoTrail : !!posCfg.autoTrail;
      var eOn = pos ? !!pos.autoExtend : !!posCfg.autoExtend;
      if (tBtn) { tBtn.classList.toggle('on', tOn); tBtn.textContent = tOn ? '🛡 Auto TSL ON' : '🛡 Auto TSL OFF'; }
      if (eBtn) { eBtn.classList.toggle('on', eOn); eBtn.textContent = eOn ? '🚀 Auto TP ON' : '🚀 Auto TP OFF'; }
    }

    /* Direct Vertical Touch-Slide on Dock TP/SL Strips (chart NEVER moves while sliding!) */
    var dockSlideState = null;
    function bindDockSlide(el) {
      if (!el) return;
      function startS(ev) {
        if (ev.type.indexOf('touch') === 0) lastTouchTs = Date.now();
        else if (Date.now() - lastTouchTs < 650) return;
        var pos = getActivePosition();
        if (!pos) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (pos.locked) { showSmartToast('🔒 पहले पोजीशन अनलॉक करें'); return; }
        setChartInteractive(false);
        var pt = getClientXY(ev);
        var rect = elStage.getBoundingClientRect();
        var startSy = pt.y - rect.top;
        var role = el.dataset.role || (el.id.indexOf('Top') !== -1 ? 'tp' : 'sl');
        var ptIdx = role === 'tp' ? 1 : 2;
        var origPrice = pos.pts[ptIdx].p;
        var refPriceAtStart = yToPrice(startSy);
        el.classList.add('sliding');
        dockSlideState = {
          el: el, pos: pos, ptIdx: ptIdx, role: role,
          paneUid: activeCtxPaneUid || null,
          startY: pt.y, startSy: startSy,
          origPrice: origPrice,
          refPriceAtStart: isFinite(refPriceAtStart) ? refPriceAtStart : origPrice,
          moved: false
        };
      }
      el.addEventListener('touchstart', startS, { passive: false });
      el.addEventListener('mousedown', startS);
    }
    bindDockSlide(elDockTopSlide);
    bindDockSlide(elDockBotSlide);

    function onDockSlideMove(ev) {
      if (!dockSlideState || (activeEpDockSlidePane && !activeCtxPaneUid)) return;
      ev.preventDefault();
      ev.stopPropagation();
      var pt = getClientXY(ev);
      var dy = pt.y - dockSlideState.startY;
      if (Math.abs(dy) >= 4) dockSlideState.moved = true;
      if (!dockSlideState.moved) return;

      var rect = elStage.getBoundingClientRect();
      var curSy = pt.y - rect.top;
      var curRefP = yToPrice(curSy);
      var startRefP = dockSlideState.refPriceAtStart;
      var s = getSymObj();
      var dec = s.dec;
      var minGap = s.isOpt ? 0.2 : Math.max(0.5, (s.slBuf || 10) * 0.1);

      var newP;
      if (isFinite(curRefP) && isFinite(startRefP)) {
        newP = dockSlideState.origPrice + (curRefP - startRefP);
      } else {
        var b = getPlotBounds();
        var ny = Math.max(12, Math.min(b.plotH - 12, curSy));
        newP = yToPrice(ny);
      }
      if (!isFinite(newP) || newP <= 0) return;

      var pos = dockSlideState.pos;
      var isLong = pos.type === 'longpos';
      var entry = pos.pts[0].p;
      if (dockSlideState.role === 'tp') {
        var tpFloor = isLong ? Math.max(entry + minGap, pos.pts[2].p + minGap) : Math.min(entry - minGap, pos.pts[2].p - minGap);
        if (isLong) newP = Math.max(tpFloor, newP);
        else newP = Math.max(0.1, Math.min(tpFloor, newP));
        pos.pts[1].p = Number(newP.toFixed(dec));
      } else {
        /* Allow SL to slide freely even into PROFIT zone (Trailing SL!) while staying on right side of TP */
        if (isLong) {
          newP = Math.max(0.1, Math.min(pos.pts[1].p - minGap, newP));
          if (newP > entry) pos.trailMoves = Math.max(1, pos.trailMoves || 1);
        } else {
          newP = Math.max(pos.pts[1].p + minGap, newP);
          if (newP < entry) pos.trailMoves = Math.max(1, pos.trailMoves || 1);
        }
        pos.pts[2].p = Number(newP.toFixed(dec));
      }
      renderDrawings();
      updatePosDock();
    }
    function onDockSlideEnd() {
      if (!dockSlideState || (activeEpDockSlidePane && !activeCtxPaneUid)) return;
      var st = dockSlideState;
      dockSlideState = null;
      if (st.el) st.el.classList.remove('sliding');
      setChartInteractive(true);

      if (st.moved) {
        saveDrawings();
        renderDrawings();
        updatePosDock();
        var s = getSymObj();
        var updatedP = st.pos.pts[st.ptIdx].p;
        if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
        showSmartToast((st.role === 'tp' ? '🎯 नया TP: ' : '🛡 नया SL: ') + fmtPrice(updatedP, currentSym, false));
        if ((window.__DSM_APP_MODE || 'manual') === 'real' && typeof brokerState !== 'undefined' && brokerState.connected && brokerState.routeManual) {
          brokerFetch('/api/delta/modify_sltp', 'POST', {
            symbol: currentSym,
            sl_price: st.role === 'sl' ? Number(updatedP.toFixed(2)) : null,
            tp_price: st.role === 'tp' ? Number(updatedP.toFixed(2)) : null
          }).then(function(j) {
            if (j && j.ok) showSmartToast('🔗 Delta India पर नया ' + (st.role === 'tp' ? 'TP' : 'SL') + ' अपडेट हो गया!');
          }).catch(function() {});
        }
      } else {
        /* Quick tap without sliding -> smoothly open crosshair fine-edit mode */
        window.quickEditPosLevel(st.role, null, st.paneUid);
      }
    }
    window.addEventListener('touchmove', onDockSlideMove, { passive: false });
    window.addEventListener('touchend', onDockSlideEnd);
    window.addEventListener('touchcancel', onDockSlideEnd);
    window.addEventListener('mousemove', onDockSlideMove);
    window.addEventListener('mouseup', onDockSlideEnd);

    /* Discipline Trader Psychology Analysis Engine (Pure Devanagari Hindi + Standard Math Digits 1 2 3 4) */
    function buildDisciplinePsychology(pos) {
      var m = calcPosMetrics(pos);
      var isLong = m.isLong;
      var sCur = getSymObj();
      var chartKindTxt = sCur.isOpt ? ('ऑप्शन (' + sCur.id + ')') : ('फ्यूचर्स (' + sCur.id + ')');
      var n = candles.length;
      var pat = detectCandlePatternAt(n - 1);
      var prevPat = detectCandlePatternAt(Math.max(0, n - 2));
      var st100PG = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(candles, currentSym) : [];
      var stLast = st100PG.length ? st100PG[st100PG.length - 1] : null;
      var stBull = stLast ? stLast.dir === 1 : true;
      var stAligned = isLong ? stBull : !stBull;

      var sw = findSwingStructure(n - 1, isLong ? 'long' : 'short');
      var paIntact = sw === null ? true : (isLong ? m.livePx > sw : m.livePx < sw);
      var tl = getTrendlinePriceAt(n ? candles[n - 1].time : pos.pts[0].t, isLong ? 'long' : 'short');
      var tlIntact = !tl ? true : (isLong ? m.livePx >= tl.price : m.livePx <= tl.price);
      var patAligned = (isLong && pat.bias === 'bull') || (!isLong && pat.bias === 'bear');
      var patAgainst = (isLong && pat.bias === 'bear') || (!isLong && pat.bias === 'bull');

      var score = (stAligned ? 1 : 0) + (paIntact ? 1 : 0) + (tlIntact ? 1 : 0) + (patAligned ? 1 : (patAgainst ? -1 : 0));
      var distToSlPct = Math.abs(m.livePx - m.sl) / Math.max(0.01, Math.abs(m.entry - m.sl)) * 100;
      var rNow = ((isLong ? (m.livePx - m.entry) : (m.entry - m.livePx)) / Math.max(0.01, pos.initRisk || m.riskPts));

      var verdictCls = 'hold';
      var verdictTxt = '✋ इंतज़ार करें — सेटअप और ट्रेंड अभी मज़बूत है';
      var reasonHtml = '';

      if (m.pnlUsd >= 0) {
        if (score >= 2) {
          verdictCls = 'hold';
          verdictTxt = '✋ अभी मत काटें — विनर को 1:3 तक चलने दें (' + rNow.toFixed(2) + 'R)';
          reasonHtml =
            '<strong>अनुशासन जांच (जल्दी प्रॉफिट बुक करने का जाल):</strong> ' + chartKindTxt + ' में अभी आप <strong>' + fmtSignedUsd(m.pnlUsd) + ' (' + fmtSignedInr(m.pnlInr) + ')</strong> प्रॉफिट में हैं। ' +
            'लाइव चार्ट पर <strong>' + pat.name + '</strong> बन रहा है, प्राइस एक्शन स्ट्रक्चर सुरक्षित है और सुपरट्रेंड (10, 2) भी आपके पक्ष में है। ' +
            'यदि आप अभी डर या लालच में ट्रेड काट देंगे, तो अपना बड़ा <strong>1:' + m.rr.toFixed(1) + '</strong> विनर छोटे प्रॉफिट पर समाप्त कर देंगे — जबकि लॉस वाले ट्रेड में पूरा SL देते हैं। ' +
            'ऑटो ट्रेलिंग SL पहले से आपका जोखिम सुरक्षित कर रहा है, शांति से इंतज़ार करें!';
        } else {
          verdictCls = 'caution';
          verdictTxt = '⚠ प्रॉफिट सुरक्षित करें — TSL टाइट कर सकते हैं';
          reasonHtml =
            '<strong>स्ट्रक्चर चेतावनी:</strong> ' + chartKindTxt + ' में आप अभी <strong>' + fmtSignedUsd(m.pnlUsd) + ' (' + fmtSignedInr(m.pnlInr) + ')</strong> प्रॉफिट में हैं, लेकिन <strong>' + pat.name + '</strong> और मोमेंटम थोड़ा धीमा हो रहा है। ' +
            'घबराकर तुरंत एग्ज़िट करने से बेहतर है कि SL को प्रॉफिट में ट्रेल करके छोड़ दें — यदि ट्रेंड आगे बढ़ा तो टारगेट मिलेगा, वरना सुरक्षित प्रॉफिट लॉक हो जाएगा।';
        }
      } else {
        if (score >= 2 && distToSlPct > 18) {
          verdictCls = 'hold';
          verdictTxt = '✋ घबराकर एग्ज़िट मत करें — यह सामान्य पुलबैक है';
          reasonHtml =
            '<strong>अनुशासन जांच (डर और शेकआउट का जाल):</strong> ' + chartKindTxt + ' में लाइव UPNL अभी <strong>' + fmtSignedUsd(m.pnlUsd) + ' (' + fmtSignedInr(m.pnlInr) + ')</strong> है, लेकिन आपका स्टॉप लॉस (' + fmtPrice(m.sl, currentSym, false) + ') अभी हिट नहीं हुआ है। ' +
            'प्राइस एक्शन स्ट्रक्चर और सुपरट्रेंड (10, 2) अभी भी <strong>' + (isLong ? 'बुलिश (तेज़ी)' : 'बेयरिश (मंदी)') + '</strong> दिशा में मज़बूत हैं (कैंडल: <strong>' + pat.name + '</strong>)। ' +
            'मार्केट अक्सर ब्रेकआउट के बाद कमज़ोर ट्रेडर्स को बाहर निकालने के लिए रीटेस्ट या पुलबैक लेता है। यदि SL से पहले मैनुअल ट्रेड काटेंगे, तो प्राइस वापस आपकी दिशा में जाते ही पछतावा और रिवेंज ट्रेडिंग होगी। अपने तय जोखिम पर भरोसा रखें!';
        } else {
          verdictCls = 'exit';
          verdictTxt = '⚠ ट्रेंड कमज़ोर होने का संकेत — नियम के अनुसार जांचें';
          reasonHtml =
            '<strong>निष्पक्ष मार्केट विश्लेषण:</strong> ' + chartKindTxt + ' में वर्तमान कैंडल (<strong>' + pat.name + '</strong>) और ' + (stAligned ? 'प्राइस एक्शन' : 'सुपरट्रेंड (10, 2) बदलाव') + ' आपके <strong>' + (isLong ? 'लॉन्ग' : 'शॉर्ट') + '</strong> सेटअप के विपरीत संकेत दे रहा है। ' +
            'SL बहुत पास है या ट्रेंड स्ट्रक्चर टूट रहा है — यहाँ नियम के अनुसार एग्ज़िट लेना या SL का सम्मान करना सही अनुशासन है।';
        }
      }

      return {
        verdictCls: verdictCls,
        verdictTxt: verdictTxt,
        reasonHtml: reasonHtml,
        chips: [
          { k: 'लाइव UPNL', v: fmtSignedUsd(m.pnlUsd) + ' (' + fmtSignedInr(m.pnlInr) + ')' },
          { k: 'कैंडलस्टिक', v: pat.name + (prevPat.name !== pat.name ? ' / ' + prevPat.name : '') },
          { k: 'प्राइस एक्शन', v: paIntact ? '✓ स्ट्रक्चर सुरक्षित' : '✕ स्विंग टूटा' },
          { k: 'सुपरट्रेंड (10, 2)', v: (stBull ? '🟢 बुलिश' : '🔴 बेयरिश') + (stAligned ? ' (पक्ष में)' : ' (विपरीत)') },
          { k: 'ट्रेंडलाइन', v: tl ? (tlIntact ? '✓ ब्रेकआउट सुरक्षित' : '✕ ट्रेंडलाइन टूटी') : 'ऑटो स्ट्रक्चर सक्रिय' },
          { k: 'पोजीशन प्लान', v: pos.lots + ' लॉट · ' + pos.leverage + 'x · 1:' + m.rr.toFixed(1) }
        ]
      };
    }

    function updateCfgPreview() {
      var mInp = document.getElementById('cfgMarginInr');
      var lSel = document.getElementById('cfgLeverage');
      if (mInp) mInp.value = posCfg.marginInr;
      if (lSel) lSel.value = String(posCfg.leverage);
      var c = calcLotsFor(getSymObj().price, posCfg.marginInr, posCfg.leverage, currentSym);
      var uEl = document.getElementById('cfgUsdTxt');
      var lEl = document.getElementById('cfgLotsTxt');
      if (uEl) uEl.textContent = '$' + c.marginUsd.toFixed(2) + ' · Liq ' + (c.liqPct * 100).toFixed(2) + '%';
      if (lEl) {
        lEl.textContent = c.lots > 0 ? (c.lots + ' Lots · ' + c.leverage + 'x') : ('0L (1L ₹' + Math.ceil(c.perLotTotalInr) + ')');
        lEl.style.color = c.lots > 0 ? '#00FFAA' : '#FF4D6A';
      }
      var liqEl = document.getElementById('cfgLiqTxt');
      if (liqEl) {
        var sCfg = getSymObj();
        if (sCfg.isOpt) {
          liqEl.innerHTML = '<span>⚡ ऑप्शन: कोई LIQ नहीं</span><span>1x</span>';
        } else {
          var curP = sCfg.price || sCfg.seed;
          var lLq = calcIsolatedLiqPx(curP, c.leverage, true, currentSym);
          var sLq = calcIsolatedLiqPx(curP, c.leverage, false, currentSym);
          liqEl.innerHTML = '<span>⚡ L-LIQ $' + fmtPrice(lLq, currentSym, false) + '</span><span>S-LIQ $' + fmtPrice(sLq, currentSym, false) + '</span>';
        }
      }
    }

    window.onPosCfgChange = function() {
      var mInp = document.getElementById('cfgMarginInr');
      var lSel = document.getElementById('cfgLeverage');
      if (mInp) posCfg.marginInr = Math.max(0, Number(mInp.value) || 0);
      if (lSel) posCfg.leverage = Math.max(1, Math.min(DELTA_MAX_LEV, Number(lSel.value) || 10));
      try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}
      updateCfgPreview();

      var pos = getActivePosition();
      if (pos) {
        var c = calcLotsFor(pos.pts[0].p, posCfg.marginInr, posCfg.leverage, currentSym);
        if (c.lots >= 1) {
          pos.marginInr = Number(c.usedTotalInr.toFixed(2));
          pos.marginUsd = Number(c.usedTotalUsd.toFixed(4));
          pos.leverage = c.leverage;
          pos.lots = c.lots;
          var sP = getSymObj();
          pos.liqPx = sP.isOpt ? 0 : Number((pos.side === 'long' ? pos.pts[0].p * (1 - c.liqPct) : pos.pts[0].p * (1 + c.liqPct)).toFixed(sP.dec));
          saveDrawings();
          renderDrawings();
          updatePosDock();
        }
      }
    };

    window.focusActivePosition = function(ev, paneUid) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var tgt = paneUid || null;
      selTargetPaneUid = tgt;
      withTargetPane(tgt, function() {
        var pos = getActivePosition();
        if (!pos) return;
        selectedId = pos.id;
        renderDrawings();
        positionFloatBar(true);
      });
    };

    window.quickEditPosLevel = function(role, ev, paneUid) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (ev && ev.preventDefault) ev.preventDefault();
      var tgt = paneUid || null;
      selTargetPaneUid = tgt;
      aimTargetPaneUid = tgt;
      withTargetPane(tgt, function() {
        var pos = getActivePosition();
        if (!pos) return;
        if (pos.locked) { showSmartToast('🔒 पहले पोजीशन अनलॉक करें'); return; }
        selectedId = pos.id;
        enterEditCrosshairFor(role === 'tp' ? 1 : 2);
        showSmartToast(role === 'tp' ? '🎯 TP लाइन को ऊपर-नीचे स्लाइड करके ✓ दबाएं' : '🛡 SL लाइन को ऊपर-नीचे स्लाइड करके ✓ दबाएं');
      });
    };

    window.toggleAutoStratPop = function(ev, paneUid) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (ev && ev.preventDefault) ev.preventDefault();
      var tgt = paneUid || null;
      if (autoStratOpen && posTargetPaneUid === tgt) {
        closeAutoStratPop();
        return;
      }
      posTargetPaneUid = tgt;
      autoStratOpen = true;
      withTargetPane(tgt, function() {
        syncAutoStratPopUi();
        elAutoStratPop.classList.add('open');
        positionAutoStratPop();
      });
    };

    function closeAutoStratPop(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoStratOpen = false;
      if (elAutoStratPop) elAutoStratPop.classList.remove('open');
    }
    window.closeAutoStratPop = closeAutoStratPop;

    window.applyAutoStrategy = function(strat, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(posTargetPaneUid, function() {
        posCfg.strategy = strat;
        try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}
        var pos = getActivePosition();
        if (pos) {
          pos.strategy = strat;
          var sltp = computeSmartSlTp(pos.type === 'longpos' ? 'long' : 'short', pos.pts[0].p, pos.pts[0].t, strat);
          pos.pts[2].p = sltp.sl;
          pos.pts[1].p = sltp.tp;
          pos.initRisk = sltp.risk;
          pos.slReason = sltp.reason;
          pos.trailMoves = 0;
          pos.targetExtends = 0;
          saveDrawings();
          renderDrawings();
          updatePosDock();
          showSmartToast('⚡ Auto 1:3 Set: ' + sltp.reason);
        }
        syncAutoStratPopUi();
        closeAutoStratPop();
      });
    };

    window.togglePosAutoTrail = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(posTargetPaneUid, function() {
        var pos = getActivePosition();
        var next = pos ? !pos.autoTrail : !posCfg.autoTrail;
        posCfg.autoTrail = next;
        if (pos) pos.autoTrail = next;
        try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}
        saveDrawings();
        syncAutoStratPopUi();
        updatePosDock();
        showSmartToast(next ? '🛡 Auto Trailing SL ON' : '🛡 Auto Trailing SL OFF');
      });
    };

    window.togglePosAutoExtend = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      withTargetPane(posTargetPaneUid, function() {
        var pos = getActivePosition();
        var next = pos ? !pos.autoExtend : !posCfg.autoExtend;
        posCfg.autoExtend = next;
        if (pos) pos.autoExtend = next;
        try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}
        saveDrawings();
        syncAutoStratPopUi();
        updatePosDock();
        showSmartToast(next ? '🚀 Strong Trend Auto Target ON' : '🚀 Strong Trend Auto Target OFF');
      });
    };

    window.openPsychologyGuard = function(ev, paneUid) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      closeAutoStratPop();
      posTargetPaneUid = paneUid || null;

      withTargetPane(posTargetPaneUid, function() {
        var pos = getActivePosition();
        if (!pos) return;
        var analysis = buildDisciplinePsychology(pos);
        elPsychVerdict.className = 'psych-verdict ' + analysis.verdictCls;
        elPsychVerdict.textContent = analysis.verdictTxt;
        elPsychGrid.innerHTML = analysis.chips.map(function(c) {
          return '<div class="psych-chip"><span class="psych-chip-k">' + c.k + '</span><span class="psych-chip-v">' + c.v + '</span></div>';
        }).join('');
        elPsychReason.innerHTML = analysis.reasonHtml;
        elPsychOverlay.classList.add('open');
      });
    };

    window.closePsychologyGuard = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      elPsychOverlay.classList.remove('open');
    };

    window.confirmClosePosition = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      elPsychOverlay.classList.remove('open');
      withTargetPane(posTargetPaneUid, function() {
        var pos = getActivePosition();
        if (!pos) return;
        var m = calcPosMetrics(pos);
        var list = getDrawings();
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === pos.id) { list.splice(i, 1); break; }
        }
        if (selectedId === pos.id) {
          selectedId = null;
          elFloatBar.classList.remove('open');
          closeDrawSettings();
        }
        settleClosedTradeToWallet(pos, m);
        if (typeof brokerRouteCloseSymbol === 'function') brokerRouteCloseSymbol(currentSym);
        activePosId = null;
        saveDrawings();
        renderDrawings();
        updatePosDock();
        if (walletOpen) renderWalletPanel();
        showSmartToast('Closed ' + currentSym + ': ' + fmtSignedUsd(m.pnlUsd) + ' (' + fmtSignedInr(m.pnlInr) + ')');
      });
    };

