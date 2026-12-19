/* DSM PRIME v84 — 17: मल्टी-चार्ट स्प्लिट स्क्रीन व सिंक्रोनाइज़्ड रीप्ले पेन */
    /* ================= MULTI-CHART LAYOUTS & LIVE SECONDARY PANES ENGINE ================= */
    function renderMultiChartMenu() {
      if (!elMcLayoutGrid) return;
      var cur = MULTI_MAP[multiLayout] || MULTI_LAYOUTS[0];
      if (elMcCurLbl) elMcCurLbl.textContent = cur.name;
      elMcLayoutGrid.innerHTML = MULTI_LAYOUTS.map(function(lay) {
        return '<button class="mc-lay-btn ' + (lay.id === multiLayout ? 'active' : '') + '" onclick="setMultiLayout(\'' + lay.id + '\',event)">' +
          '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">' + lay.svg + '</svg>' +
          '<span>' + lay.name + '</span>' +
        '</button>';
      }).join('');
    }

    window.toggleMultiChartMenu = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var next = !multiMenuOpen;
      closeAllPopovers();
      multiMenuOpen = next;
      if (multiMenuOpen) renderMultiChartMenu();
      if (elMultiPopover) elMultiPopover.classList.toggle('open', multiMenuOpen);
      if (elMultiChartBtn) elMultiChartBtn.classList.toggle('active', multiMenuOpen || multiLayout !== '1');
    };

    window.setMultiLayout = function(layId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!MULTI_MAP[layId]) return;
      closeAllPopovers();
      maximizedExtraIdx = -1;
      applyMultiLayout(layId);
      showSmartToast('⊞ Layout: ' + MULTI_MAP[layId].name);
    };

    window.toggleSplitOrientation = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      maximizedExtraIdx = -1;
      if (multiLayout === '2V') applyMultiLayout('2H');
      else if (multiLayout === '2H') applyMultiLayout('2V');
      else if (multiLayout === '3L') applyMultiLayout('3T');
      else if (multiLayout === '3T') applyMultiLayout('3L');
      else applyMultiLayout(window.innerWidth >= window.innerHeight ? '2V' : '2H');
    };

    function destroyExtraPane(p) {
      if (!p) return;
      try { if (p.chart) p.chart.remove(); } catch (e) {}
      if (p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el);
    }

    function applyMultiLayout(layId, presetConfigs) {
      var lay = MULTI_MAP[layId] || MULTI_LAYOUTS[0];
      multiLayout = lay.id;
      var neededExtras = Math.max(0, lay.count - 1);

      /* Trim excess extra panes */
      while (extraPanes.length > neededExtras) {
        destroyExtraPane(extraPanes.pop());
      }

      /* Create missing extra panes with smart default symbols/timeframes */
      var defaultSpecs = [
        { sym: currentSym === 'BTCUSD' ? 'ETHUSD' : 'BTCUSD', tf: currentTf },
        { sym: currentSym, tf: '15m' },
        { sym: currentSym, tf: '1h' },
        { sym: 'ETHUSD', tf: '15m' },
        { sym: 'BTCUSD', tf: '4h' },
        { sym: 'ETHUSD', tf: '1h' },
        { sym: 'BTCUSD', tf: '1d' }
      ];
      while (extraPanes.length < neededExtras) {
        var idx = extraPanes.length;
        var preset = (presetConfigs && presetConfigs[idx]) ? presetConfigs[idx] : defaultSpecs[idx % defaultSpecs.length];
        createExtraPane(idx, preset.sym, preset.tf || currentTf, !!preset.isOpt, preset.optMeta || null);
      }

      if (elMultiMiniLbl) elMultiMiniLbl.textContent = lay.short;
      if (elMultiChartBtn) elMultiChartBtn.classList.toggle('active', multiLayout !== '1');
      if (elPane1QuickBar) elPane1QuickBar.classList.toggle('open', multiLayout !== '1');
      if (elExtraPanesLayer) elExtraPanesLayer.classList.toggle('open', neededExtras > 0);
      if (elStage) elStage.classList.toggle('multi-active', neededExtras > 0);

      if (multiLayout === '1' || focusedPaneIdx > extraPanes.length) focusedPaneIdx = 0;
      applyPaneGeometry();
      if (typeof syncChartTypeUi === 'function') syncChartTypeUi();
      if (typeof renderTfMenu === 'function') renderTfMenu();
      if (multiMenuOpen) renderMultiChartMenu();
    }

    function setFocusedPane(idx) {
      if (typeof idx !== 'number' || idx < 0) idx = 0;
      if (idx > extraPanes.length) idx = 0;
      var changed = (focusedPaneIdx !== idx);
      focusedPaneIdx = idx;
      /* Highlight touched chart with crisp GREEN border line (works on both single & multi/split!) */
      MAIN_STAGE_EL.classList.toggle('pane-focused', focusedPaneIdx === 0);
      for (var i = 0; i < extraPanes.length; i++) {
        extraPanes[i].el.classList.toggle('pane-focused', focusedPaneIdx === (i + 1));
      }
      if (typeof updateTopQuickTradeBar === 'function') updateTopQuickTradeBar();
      if (changed) {
        if (typeof syncChartTypeUi === 'function') syncChartTypeUi();
        if (typeof renderTfMenu === 'function') renderTfMenu();
      }
    }
    MAIN_STAGE_EL.addEventListener('mousedown', function(ev) { if (!isUiElement(ev.target)) setFocusedPane(0); }, { passive: true });
    MAIN_STAGE_EL.addEventListener('touchstart', function(ev) { if (!isUiElement(ev.target)) setFocusedPane(0); }, { passive: true });

    var _v133SyncingDraw = false;
    window.v133SyncSplitDrawings = function() {
      if (_v133SyncingDraw || !extraPanes || !extraPanes.length) return;
      _v133SyncingDraw = true;
      requestAnimationFrame(function() {
        try {
          if (!activeCtxPaneUid) {
            for (var i = 0; i < extraPanes.length; i++) {
              var ep = extraPanes[i];
              if (ep && ep.chart) {
                runInExtraPane(ep, function() { renderDrawings(); });
              }
            }
          } else {
            /* Drawing changed inside an extra pane -> also repaint main pane + other panes */
            var curU = activeCtxPaneUid;
            try { renderDrawings(); } catch (e0) {}
            for (var j = 0; j < extraPanes.length; j++) {
              var ep2 = extraPanes[j];
              if (ep2 && ep2.chart && ep2.uid !== curU) {
                runInExtraPane(ep2, function() { renderDrawings(); });
              }
            }
          }
        } catch (eS) {}
        _v133SyncingDraw = false;
      });
    };

    function v133GetSplitBaseDims() {
      var lockH = 0;
      try {
        var cssH = getComputedStyle(document.documentElement).getPropertyValue('--dsm-lock-h');
        lockH = parseInt(cssH, 10) || 0;
      } catch (e) {}
      var h = lockH > 200 ? lockH : (window.innerHeight || document.documentElement.clientHeight || 760);
      var fullW = window.innerWidth || document.documentElement.clientWidth || 360;
      var dockW = Number(window.__v135ChromeDockPx || 0) || 0;
      var w = Math.max(120, fullW - dockW);
      return { w: Math.round(w), h: Math.round(h) };
    }

    function v133ReflowChartsNow() {
      if (lwChart && elStage) {
        var sw = elStage.clientWidth;
        var sh = elStage.clientHeight;
        if (sw > 40 && sh > 40) {
          lwChart.applyOptions({
            width: sw,
            height: sh,
            rightPriceScale: { visible: true }
          });
        }
        updateLiveOverlay();
        renderDrawings();
      } else if (candles.length) {
        drawFallback();
      }
      resizeExtraPanes();
    }

    function applyPaneGeometry() {
      var lay = MULTI_MAP[multiLayout] || MULTI_LAYOUTS[0];
      var b0 = lay.boxes[0];
      var dims = v133GetSplitBaseDims();

      /* Pane 1 (#stage) exact pixel layout box so right price bar is 100% visible in split mode! */
      if (multiLayout === '1') {
        elStage.style.left = '0px';
        elStage.style.top = '0px';
        elStage.style.right = '0px';
        elStage.style.width = dims.w + 'px';
        elStage.style.height = dims.h + 'px';
      } else {
        elStage.style.right = 'auto';
        elStage.style.bottom = 'auto';
        elStage.style.left = Math.round(dims.w * b0.l / 100) + 'px';
        elStage.style.top = Math.round(dims.h * b0.t / 100) + 'px';
        elStage.style.width = Math.round(dims.w * b0.w / 100) + 'px';
        elStage.style.height = Math.round(dims.h * b0.h / 100) + 'px';
      }
      elStage.classList.toggle('pane-focused', multiLayout !== '1' && focusedPaneIdx === 0);

      /* Extra Panes exact pixel layout boxes */
      for (var i = 0; i < extraPanes.length; i++) {
        var p = extraPanes[i];
        var box = lay.boxes[i + 1] || { l: 50, t: 0, w: 50, h: 100 };
        var isMax = (maximizedExtraIdx === i);
        p.el.classList.toggle('maximized', isMax);
        p.el.classList.toggle('pane-focused', focusedPaneIdx === (i + 1));
        if (!isMax) {
          p.el.style.left = Math.round(dims.w * box.l / 100) + 'px';
          p.el.style.top = Math.round(dims.h * box.t / 100) + 'px';
          p.el.style.width = Math.round(dims.w * box.w / 100) + 'px';
          p.el.style.height = Math.round(dims.h * box.h / 100) + 'px';
        }
        var maxBtn = document.getElementById('mcMaxBtn_' + p.uid);
        if (maxBtn) {
          maxBtn.textContent = isMax ? '◫ Split' : '⤢';
          maxBtn.title = isMax ? 'Back to Split Screen' : 'Expand to Single Full Screen';
        }
      }

      /* Dual-pass resize (rAF + 120ms settle) guarantees left chart price bar & drawings always align cleanly! */
      requestAnimationFrame(v133ReflowChartsNow);
      setTimeout(v133ReflowChartsNow, 130);
    }

    window.v133ReapplyMultiGeometry = function() {
      if (typeof multiLayout !== 'undefined' && multiLayout && multiLayout !== '1') {
        applyPaneGeometry();
      }
    };

    function resizeExtraPanes() {
      for (var i = 0; i < extraPanes.length; i++) {
        var p = extraPanes[i];
        if (p.chart && p.chartBox) {
          var w = p.chartBox.clientWidth;
          var h = p.chartBox.clientHeight;
          if (w > 20 && h > 20) {
            p.chart.applyOptions({ width: w, height: h, rightPriceScale: { visible: true } });
            if (typeof syncNativeSt100All === 'function' && p.st100Series && p.candles && p.candles.length >= 2) {
              try { syncNativeSt100All(p.candles, p.sym, p.st100HaloSeries, p.st100Series, false); } catch (eSt) {}
            }
            runInExtraPane(p, function() {
              updateLiveOverlay();
              renderDrawings();
            });
          }
        }
      }
    }

    var extraPaneSeq = 1;
    function createExtraPane(idx, sym, tf, isOpt, optMeta) {
      var uid = 'EP' + (extraPaneSeq++);
      var el = document.createElement('div');
      el.className = 'mc-pane';
      el.id = 'mcPane_' + uid;
      el.addEventListener('mousedown', function() { setFocusedPane(extraPanes.indexOf(paneObj) + 1); });
      el.addEventListener('touchstart', function() { setFocusedPane(extraPanes.indexOf(paneObj) + 1); }, { passive: true });

      var tagCls = isOpt ? (optMeta && optMeta.isCall ? 'call' : 'put') : 'perp';
      var tagTxt = isOpt ? (optMeta && optMeta.isCall ? 'CE' : 'PE') : 'PERP';

      if (isOpt) registerOptionSymbol(sym, optMeta);
      el.innerHTML =
        '<div class="mc-pane-head">' +
          '<div class="mc-pane-left">' +
            '<span id="mcTag_' + uid + '" class="mc-opt-tag ' + tagCls + '">' + tagTxt + '</span>' +
            '<span id="mcSym_' + uid + '" class="mc-sym-badge">' + sym + '</span>' +
            '<span id="mcPx_' + uid + '" class="mc-px-live up">$--</span>' +
          '</div>' +
          '<div class="mc-pane-right">' +
            '<select id="mcSymSel_' + uid + '" class="mc-sel" onchange="onExtraPaneSymPick(\'' + uid + '\',this.value)" title="Switch Symbol">' +
              '<option value="BTCUSD"' + (sym === 'BTCUSD' ? ' selected' : '') + '>BTC</option>' +
              '<option value="ETHUSD"' + (sym === 'ETHUSD' ? ' selected' : '') + '>ETH</option>' +
              (isOpt ? ('<option value="' + sym + '" selected>OPT</option>') : '') +
            '</select>' +
            '<select id="mcTfSel_' + uid + '" class="mc-sel" onchange="onExtraPaneTfPick(\'' + uid + '\',this.value)" title="Timeframe">' +
              ['5s','1m','3m','5m','10m','15m','30m','1h','4h','1d'].map(function(t) {
                return '<option value="' + t + '"' + (t === tf ? ' selected' : '') + '>' + t + '</option>';
              }).join('') +
            '</select>' +
            '<button id="mcCtBtn_' + uid + '" class="mc-act-btn ct-candle" onclick="toggleExtraPaneChartType(\'' + uid + '\',event)" title="इस पैन को कैंडल या रेंको में बदलें">कैंडल</button>' +
            '<button class="mc-act-btn gold" onclick="swapExtraPaneToMainPro(\'' + uid + '\',false,event)" title="Swap Panes">⇄</button>' +
            '<button id="mcMaxBtn_' + uid + '" class="mc-act-btn gold" onclick="swapExtraPaneToMainPro(\'' + uid + '\',true,event)" title="Open Full Single Screen">⤢</button>' +
            '<button class="mc-act-btn red" onclick="closeExtraPaneByUid(\'' + uid + '\',event)" title="Close Pane">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="mc-chart-box" id="mcChart_' + uid + '">' +
          '<canvas class="mc-draw-canvas" id="mcDraw_' + uid + '"></canvas>' +
          '<div class="mc-live-line" id="mcLiveLine_' + uid + '"></div>' +
          '<div class="mc-live-tag up" id="mcLiveTag_' + uid + '"><div id="mcLtPx_' + uid + '" class="mc-lt-px">--</div><div id="mcLtTmr_' + uid + '" class="mc-lt-tmr">00:00:00</div></div>' +
          '<div class="mc-xh-price" id="mcXhPx_' + uid + '">--</div>' +
          '<button class="mc-xh-plus" id="mcXhPlus_' + uid + '" onclick="openLimitOrderTicket(event,\'' + uid + '\')" title="Place Limit / Long / Short Order at this Price">+</button>' +
          '<div class="mc-xh-time" id="mcXhTm_' + uid + '">--</div>' +
          '<div class="mc-lim-dock" id="mcLimDock_' + uid + '"></div>' +
          '<div class="mc-cib bull" id="mcCib_' + uid + '">' +
            '<div class="cib-head"><span class="cib-name" id="mcCibName_' + uid + '">--</span><span class="cib-time" id="mcCibTime_' + uid + '">--</span></div>' +
            '<div class="cib-stats bull" id="mcCibStats_' + uid + '"><span id="mcCibMove_' + uid + '">--</span><span class="cib-vol" id="mcCibVol_' + uid + '">Vol --</span></div>' +
            '<div class="cib-ohlc" id="mcCibOhlc_' + uid + '">--</div>' +
          '</div>' +
          '<div class="mc-pos-dock" id="mcPosDock_' + uid + '">' +
            '<div class="pnl-pro-card up" id="mcPnlBox_' + uid + '">' +
              '<div class="pnl-pro-top">' +
                '<div class="pnl-pro-left" onclick="focusActivePosition(event,\'' + uid + '\')">' +
                  '<span class="pos-side-tag long" id="mcSideTag_' + uid + '">LONG</span>' +
                  '<div class="pos-pnl-vals up pnl-pro-nums" id="mcPnlVals_' + uid + '"><span id="mcUsdVal_' + uid + '" class="pnl-pro-usd">+$0.00</span><span class="pnl-pro-inr" id="mcInrVal_' + uid + '">(+₹0)</span></div>' +
                  '<span class="pnl-pro-roi" id="mcRoiVal_' + uid + '">+0.0%</span>' +
                '</div>' +
                '<div class="pnl-pro-acts">' +
                  '<button class="pos-mini-btn auto-on" id="mcAutoBtn_' + uid + '" onclick="toggleAutoStratPop(event,\'' + uid + '\')" title="ऑटो SL/TP रणनीति">⚡</button>' +
                  '<button class="pos-mini-btn cut" id="mcCutBtn_' + uid + '" onclick="openPsychologyGuard(event,\'' + uid + '\')" title="पोजीशन काटें">✕</button>' +
                '</div>' +
              '</div>' +
              '<div class="pnl-pro-levels">' +
                '<button class="pnl-lvl-chip tp" id="mcDockTop_' + uid + '" data-role="tp" title="स्लाइड करके TP बदलें"><span id="mcDockTopLbl_' + uid + '">TP --</span><span class="pnl-lvl-edit">⇅</span></button>' +
                '<button class="pnl-lvl-chip sl" id="mcDockBot_' + uid + '" data-role="sl" title="स्लाइड करके SL बदलें"><span id="mcDockBotLbl_' + uid + '">SL --</span><span class="pnl-lvl-edit">⇅</span></button>' +
              '</div>' +
              '<div class="pnl-pro-foot">' +
                '<span class="pnl-pro-entry" id="mcEntryVal_' + uid + '">E --</span>' +
                '<span id="mcPnlMeta_' + uid + '">--</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      elExtraPanesLayer.appendChild(el);
      var chartBox = document.getElementById('mcChart_' + uid);
      var drawCvs = document.getElementById('mcDraw_' + uid);

      var paneObj = {
        uid: uid,
        el: el,
        chartBox: chartBox,
        drawCanvas: drawCvs,
        drawCtx: drawCvs ? drawCvs.getContext('2d') : null,
        elLiveLine: document.getElementById('mcLiveLine_' + uid),
        elLiveTag: document.getElementById('mcLiveTag_' + uid),
        elLtPx: document.getElementById('mcLtPx_' + uid),
        elLtTmr: document.getElementById('mcLtTmr_' + uid),
        elXhPx: document.getElementById('mcXhPx_' + uid),
        elXhPlus: document.getElementById('mcXhPlus_' + uid),
        elXhTm: document.getElementById('mcXhTm_' + uid),
        elLimDock: document.getElementById('mcLimDock_' + uid),
        elCib: document.getElementById('mcCib_' + uid),
        elCibName: document.getElementById('mcCibName_' + uid),
        elCibTime: document.getElementById('mcCibTime_' + uid),
        elCibStats: document.getElementById('mcCibStats_' + uid),
        elCibMove: document.getElementById('mcCibMove_' + uid),
        elCibVol: document.getElementById('mcCibVol_' + uid),
        elCibOhlc: document.getElementById('mcCibOhlc_' + uid),
        elPosDock: document.getElementById('mcPosDock_' + uid),
        elDockTop: document.getElementById('mcDockTop_' + uid),
        elDockTopLbl: document.getElementById('mcDockTopLbl_' + uid),
        elDockBot: document.getElementById('mcDockBot_' + uid),
        elDockBotLbl: document.getElementById('mcDockBotLbl_' + uid),
        elPnlBox: document.getElementById('mcPnlBox_' + uid),
        elSideTag: document.getElementById('mcSideTag_' + uid),
        elPnlVals: document.getElementById('mcPnlVals_' + uid),
        elUsdVal: document.getElementById('mcUsdVal_' + uid),
        elInrVal: document.getElementById('mcInrVal_' + uid),
        elRoiVal: document.getElementById('mcRoiVal_' + uid),
        elEntryVal: document.getElementById('mcEntryVal_' + uid),
        elPnlMeta: document.getElementById('mcPnlMeta_' + uid),
        elAutoBtn: document.getElementById('mcAutoBtn_' + uid),
        chart: null,
        series: null,
        volSeries: null,
        sym: sym,
        tf: tf,
        isOpt: isOpt,
        optMeta: optMeta || (isOpt ? parseDeltaOptSymbol(sym) : null),
        candles: [],
        rawCandles: [],
        chartType: 'candle',
        renkoCfg: dsmDefaultRenkoCfg(),
        candleCfg: dsmDefaultCandleCfg(),
        renkoOrigTimeMap: {},
        renkoMeta: dsmDefaultRenkoMeta(),
        stCache: [],
        livePx: 0,
        fetchSeq: 0,
        lastSyncSig: '',
        activePosId: null,
        selectedId: null,
        xh: { x: 140, y: 120, rawX: 140, rawY: 120, visible: false, snapKind: null, snapCandleTime: null, snapPrice: null, mode: 'draw' },
        inspectState: { active: false, candleIdx: -1, holdTimer: null },
        xhMoving: false
      };
      extraPanes.push(paneObj);

      if (window.LightweightCharts && chartBox) {
        var dec = isOpt ? ((paneObj.optMeta && paneObj.optMeta.und === 'ETH') ? 2 : 1) : (SYMBOLS[sym] ? SYMBOLS[sym].dec : 1);
        paneObj.chart = LightweightCharts.createChart(chartBox, {
          width: Math.max(120, chartBox.clientWidth || 240),
          height: Math.max(100, chartBox.clientHeight || 200),
          layout: { background: { type: 'solid', color: '#000000' }, textColor: '#FFFFFF', fontSize: 10.5, attributionLogo: false },
          grid: { vertLines: { visible: false }, horzLines: { visible: false } },
          crosshair: { mode: 0, vertLine: { visible: false }, horzLine: { visible: false } },
          rightPriceScale: { autoScale: true, borderColor: '#4A556E', textColor: '#FFFFFF', minimumWidth: 66, scaleMargins: { top: 0.10, bottom: 0.22 } },
          timeScale: {
            borderColor: '#4A556E',
            timeVisible: (TF_MAP[tf] ? TF_MAP[tf].intraday : true),
            secondsVisible: false,
            rightOffset: 8,
            barSpacing: 7,
            tickMarkFormatter: function(time, tickMarkType) { return dsmFmtIstAxisTick(time, tickMarkType, paneObj.tf, paneObj.renkoOrigTimeMap, paneObj.chartType === 'renko'); }
          },
          localization: { timeFormatter: function(ts) { return fmtIstTime(dsmResolveOrigTime(ts, paneObj.renkoOrigTimeMap, paneObj.chartType === 'renko')); } }
        });
        paneObj.series = paneObj.chart.addCandlestickSeries({
          upColor: '#00FFAA', downColor: '#FF2E54',
          borderUpColor: '#00FFAA', borderDownColor: '#FF3B5C',
          wickUpColor: '#00FFAA', wickDownColor: '#FF4769',
          priceLineVisible: false,
          lastValueVisible: false,
          priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 },
          autoscaleInfoProvider: function(orig) {
            var res = orig();
            if (res && res.priceRange && paneObj.isOpt) {
              res.priceRange.minValue = Math.max(0.1, res.priceRange.minValue);
            }
            return res;
          }
        });
        paneObj.volSeries = paneObj.chart.addHistogramSeries({
          priceFormat: { type: 'volume' },
          priceScaleId: 'vol',
          lastValueVisible: false,
          priceLineVisible: false
        });
        paneObj.chart.priceScale('vol').applyOptions({
          scaleMargins: { top: 0.80, bottom: 0 }
        });
        paneObj.st100HaloSeries = paneObj.chart.addLineSeries({
          color: '#000000',
          lineWidth: 4,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
          autoscaleInfoProvider: function() { return null; }
        });
        paneObj.st100Series = paneObj.chart.addLineSeries({
          color: '#00FF66',
          lineWidth: 2.5,
          title: '',
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
          priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 },
          autoscaleInfoProvider: function() { return null; }
        });
        paneObj.renderRaf = 0;
        paneObj.chart.timeScale().subscribeVisibleLogicalRangeChange(function() {
          if (paneObj.renderRaf) return;
          paneObj.renderRaf = requestAnimationFrame(function() {
            paneObj.renderRaf = 0;
            runInExtraPane(paneObj, function() {
              updateLiveOverlay();
              renderDrawings();
            });
          });
        });
      }

      bindExtraPaneFullInteractions(paneObj);
      loadExtraPaneCandles(paneObj);
      return paneObj;
    }

    function setExtraPaneSymbol(idx, sym, isOpt, optMeta) {
      var p = extraPanes[idx];
      if (!p) return;
      p.sym = sym;
      p.isOpt = !!isOpt;
      p.optMeta = optMeta || (isOpt ? parseDeltaOptSymbol(sym) : null);

      var tagEl = document.getElementById('mcTag_' + p.uid);
      var symEl = document.getElementById('mcSym_' + p.uid);
      var selEl = document.getElementById('mcSymSel_' + p.uid);
      if (tagEl) {
        tagEl.className = 'mc-opt-tag ' + (p.isOpt ? (p.optMeta && p.optMeta.isCall ? 'call' : 'put') : 'perp');
        tagEl.textContent = p.isOpt ? (p.optMeta && p.optMeta.isCall ? 'CE' : 'PE') : 'PERP';
      }
      if (symEl) symEl.textContent = sym;
      if (selEl) {
        selEl.innerHTML =
          '<option value="BTCUSD"' + (sym === 'BTCUSD' ? ' selected' : '') + '>BTC</option>' +
          '<option value="ETHUSD"' + (sym === 'ETHUSD' ? ' selected' : '') + '>ETH</option>' +
          (p.isOpt ? ('<option value="' + sym + '" selected>OPT</option>') : '');
      }
      if (p.series) {
        var dec = p.isOpt ? ((p.optMeta && p.optMeta.und === 'ETH') ? 2 : 1) : (SYMBOLS[sym] ? SYMBOLS[sym].dec : 1);
        p.series.applyOptions({ priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 } });
      }
      loadExtraPaneCandles(p);
    }

    function updateExtraPaneHeaderPrice(p, px, openPx) {
      var pxEl = document.getElementById('mcPx_' + p.uid);
      if (!pxEl || !isFinite(px)) return;
      var dec = p.isOpt ? ((p.optMeta && p.optMeta.und === 'ETH') ? 2 : 1) : (SYMBOLS[p.sym] ? SYMBOLS[p.sym].dec : 1);
      var isUp = openPx ? (px >= openPx) : true;
      pxEl.textContent = '$' + Number(px).toFixed(dec);
      pxEl.className = 'mc-px-live ' + (isUp ? 'up' : 'dn');
      if (SYMBOLS[p.sym]) SYMBOLS[p.sym].price = Number(px);
    }

    /* Derive realistic Option OHLC candles from underlying candles if Delta history is sparse/offline */
    function buildDerivedOptionCandles(optMeta, tfObj) {
      var undSym = (optMeta && optMeta.und ? optMeta.und : 'BTC') + 'USD';
      var baseArr = (undSym === currentSym && candles.length >= 10) ? candles : buildOfflineFallback(SYMBOLS[undSym] || SYMBOLS.BTCUSD, tfObj);
      var K = (optMeta && optMeta.strike) ? optMeta.strike : (SYMBOLS[undSym].price || 47000);
      var isCall = optMeta ? !!optMeta.isCall : true;
      var iv = (optMeta && optMeta.iv) ? (optMeta.iv / 100) : 0.62;
      var expTsSec = (optMeta && optMeta.expTs) ? Math.floor(optMeta.expTs / 1000) : (Math.floor(Date.now() / 1000) + 86400 * 3);
      var dec = (optMeta && optMeta.und === 'ETH') ? 2 : 1;

      var out = [];
      for (var i = 0; i < baseArr.length; i++) {
        var b = baseArr[i];
        var T = Math.max(0.0005, (expTsSec - b.time) / (86400 * 365));
        var po = bsOptionPrice(b.open, K, T, iv, isCall).price;
        var ph = bsOptionPrice(isCall ? b.high : b.low, K, T, iv, isCall).price;
        var pl = bsOptionPrice(isCall ? b.low : b.high, K, T, iv, isCall).price;
        var pc = bsOptionPrice(b.close, K, T, iv, isCall).price;
        var hi = Math.max(po, ph, pl, pc);
        var lo = Math.max(0.2, Math.min(po, ph, pl, pc));
        out.push({
          time: b.time,
          open: Number(po.toFixed(dec)),
          high: Number(hi.toFixed(dec)),
          low: Number(lo.toFixed(dec)),
          close: Number(pc.toFixed(dec)),
          volume: Number(b.volume || 0)
        });
      }
      return out;
    }

    async function loadExtraPaneCandles(p) {
      var seq = ++p.fetchSeq;
      var tfObj = TF_MAP[p.tf] || TF_MAP['5m'];
      var end = Math.floor(Date.now() / 1000);
      var baseSec = (TF_MAP[tfObj.deltaRes] ? TF_MAP[tfObj.deltaRes].sec : tfObj.sec);
      var multTf = Math.max(1, Math.round((tfObj.sec || baseSec) / Math.max(1, baseSec)));
      var needBase = Math.min(800, 180 * multTf);
      var start = end - baseSec * needBase;

      /* Subscribe Delta WebSocket to BOTH v2/ticker (exact live Mark/Bid/Ask/IV) AND all_trades for this Option! */
      if (p.isOpt && ws && ws.readyState === 1) {
        try {
          ws.send(JSON.stringify({ type: 'subscribe', payload: { channels: [
            { name: 'v2/ticker', symbols: [p.sym] },
            { name: 'all_trades', symbols: [p.sym] }
          ] } }));
        } catch (e) {}
      }
      /* In Bar Replay mode, derive historical Option candles synchronously from the Replay underlying candles */
      if (p.isOpt && replayState.active && replayState.phase !== 'cut') {
        applyExtraPaneData(p, buildDerivedOptionCandles(p.optMeta, tfObj));
        return;
      }

      var urls = [
        'https://api.india.delta.exchange/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(p.sym) + '&start=' + start + '&end=' + end,
        'https://cdn.india.deltaex.org/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(p.sym) + '&start=' + start + '&end=' + end
      ];

      for (var i = 0; i < urls.length; i++) {
        try {
          var ctrl = new AbortController(); setTimeout(function() { ctrl.abort(); }, 5500);
          var r = await fetch(urls[i], { signal: ctrl.signal, cache: 'no-store' });
          if (seq !== p.fetchSeq) return;
          if (!r.ok) continue;
          var j = await r.json();
          if (j && j.success && Array.isArray(j.result) && j.result.length >= 4) {
            var parsed = j.result.map(function(x) {
              return { time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) };
            }).filter(function(c) { return c.time && isFinite(c.open) && isFinite(c.close); });
            parsed.sort(function(a, b) { return a.time - b.time; });
            var aggBars = (typeof aggregateCandles === 'function') ? aggregateCandles(parsed, tfObj) : parsed;
            if (aggBars && aggBars.length >= 4) {
              applyExtraPaneData(p, aggBars);
              return;
            }
          }
        } catch (e) {}
      }

      /* Fallback: Binance for Perps, Black-Scholes Live-Derived Candles for Options */
      if (!p.isOpt && SYMBOLS[p.sym]) {
        try {
          var r2 = await fetch('https://data-api.binance.vision/api/v3/klines?symbol=' + SYMBOLS[p.sym].binSym + '&interval=' + tfObj.binRes + '&limit=120', { cache: 'no-store' });
          if (seq !== p.fetchSeq) return;
          if (r2.ok) {
            var a2 = await r2.json();
            if (Array.isArray(a2) && a2.length >= 6) {
              var bArr = a2.map(function(k) {
                return { time: Math.floor(Number(k[0]) / 1000), open: Number(k[1]), high: Number(k[2]), low: Number(k[3]), close: Number(k[4]) };
              });
              var bAgg = (typeof aggregateCandles === 'function') ? aggregateCandles(bArr, tfObj) : bArr;
              applyExtraPaneData(p, (bAgg && bAgg.length >= 4) ? bAgg : bArr);
              return;
            }
          }
        } catch (e) {}
      }

      if (seq !== p.fetchSeq) return;
      var fb = p.isOpt
        ? buildDerivedOptionCandles(p.optMeta, tfObj)
        : buildOfflineFallback(SYMBOLS[p.sym] || SYMBOLS.BTCUSD, tfObj);
      applyExtraPaneData(p, fb);
    }

    function applyExtraPaneData(p, bars) {
      if (!bars || !bars.length) return;
      var clean = [], lt = -1;
      for (var i = 0; i < bars.length; i++) {
        if (bars[i].time === lt) continue;
        lt = bars[i].time;
        clean.push(bars[i]);
      }
      p.rawCandles = clean;
      dsmRenderExtraPaneFromRaw(p, true);
    }

    function pushTickToExtraPane(p, px) {
      if (!p || !p.candles.length || !isFinite(px) || px <= 0) return;
      var tfObj = TF_MAP[p.tf] || TF_MAP['5m'];
      var nowSec = Math.floor(Date.now() / 1000);
      var barStart = getBarStart(nowSec, tfObj);
      if (!p.rawCandles || !p.rawCandles.length) p.rawCandles = p.candles.slice();
      var rLast = p.rawCandles[p.rawCandles.length - 1];
      var closedEpPrev = null;
      if (barStart > rLast.time) {
        closedEpPrev = { time: rLast.time, close: rLast.close, volume: rLast.volume || 100 };
        var nbR = { time: barStart, open: rLast.close, high: Math.max(rLast.close, px), low: Math.min(rLast.close, px), close: px, volume: Math.max(1, Math.abs(px - rLast.close) * 20 + 2) };
        p.rawCandles.push(nbR);
      } else {
        rLast.close = px;
        if (px > rLast.high) rLast.high = px;
        if (px < rLast.low) rLast.low = px;
      }

      if (p.chartType === 'renko') {
        if (closedEpPrev) {
          dsmSyncRenkoLiveTickFor(p.candles, p.series, p.volSeries, p.st100HaloSeries, p.st100Series, p.sym, p.renkoCfg, p.renkoOrigTimeMap, p.renkoMeta, closedEpPrev.close, closedEpPrev.time, closedEpPrev.volume, true, false);
        }
        dsmSyncRenkoLiveTickFor(p.candles, p.series, p.volSeries, p.st100HaloSeries, p.st100Series, p.sym, p.renkoCfg, p.renkoOrigTimeMap, p.renkoMeta, px, barStart, 5, false, false);
        var curR = p.rawCandles[p.rawCandles.length - 1];
        updateExtraPaneHeaderPrice(p, px, curR ? curR.open : px);
      } else {
        var last = p.candles[p.candles.length - 1];
        if (barStart > last.time) {
          var nb = { time: barStart, open: last.close, high: Math.max(last.close, px), low: Math.min(last.close, px), close: px, volume: Math.max(1, Math.abs(px - last.close) * 20 + 2) };
          p.candles.push(nb);
          if (p.series) { p.series.update(nb); if (p.volSeries) { try { p.volSeries.update(candleToVolBar(nb)); } catch (e) {} } if (typeof syncNativeSt100Tick === 'function' && p.st100Series) syncNativeSt100Tick(p.candles, p.sym, p.st100HaloSeries, p.st100Series, false); }
          updateExtraPaneHeaderPrice(p, px, nb.open);
        } else {
          last.close = px;
          if (px > last.high) last.high = px;
          if (px < last.low) last.low = px;
          if (p.series) { p.series.update(last); if (p.volSeries) { try { p.volSeries.update(candleToVolBar(last)); } catch (e) {} } if (typeof syncNativeSt100Tick === 'function' && p.st100Series) syncNativeSt100Tick(p.candles, p.sym, p.st100HaloSeries, p.st100Series, false); }
          updateExtraPaneHeaderPrice(p, px, last.open);
        }
      }
      p.livePx = px;
      if (typeof onExtraPaneLivePriceTick === 'function') onExtraPaneLivePriceTick(p, px);
    }

    function onOptionDirectWsTick(optSym, px) {
      for (var i = 0; i < extraPanes.length; i++) {
        if (extraPanes[i].sym === optSym) pushTickToExtraPane(extraPanes[i], px);
      }
      if (typeof onAutoChartExternalTick === 'function') onAutoChartExternalTick(optSym, px, 0);
      if (typeof window.onDsmLiveBrokerTick === 'function') window.onDsmLiveBrokerTick(optSym, px);
    }

    function onUnderlyingLiveTickForExtras(symId, px) {
      var undCode = symId.replace('USD', '');
      var isRpl = !!(replayState.active && replayState.phase !== 'cut');
      var nowMs = getOptRefNowMs();
      var spot = getLiveUnderlyingSpot(undCode);
      var grpCur = optState.contractsByExp[optState.selectedExp];

      /* 1. Live update all secondary Multi-Chart & Option Chart panes using Exact Anchored Black-76 */
      for (var i = 0; i < extraPanes.length; i++) {
        var p = extraPanes[i];
        if (!p.isOpt && p.sym === symId) {
          pushTickToExtraPane(p, px);
        } else if (p.isOpt && p.optMeta && p.optMeta.und === undCode) {
          /* In Live Mode: if direct Delta v2/ticker WS updated this option within last 1.5s, trust WS exact mark;
             otherwise seamlessly compute Anchored Black-76 micro-tick! In Replay Mode: always compute exact Black-76! */
          if (!isRpl && p.optMeta.lastWsMs && (Date.now() - p.optMeta.lastWsMs < 1500)) continue;
          var fwdB = isRpl ? 0 : (p.optMeta.forwardBasis || (grpCur ? (grpCur.forwardBasis || 0) : 0));
          repriceOptContract(p.optMeta, spot, fwdB, nowMs, isRpl);
          if (isFinite(p.optMeta.mark) && p.optMeta.mark > 0) {
            if (isRpl && candles.length) {
              /* Sync Replay Option candle timestamp exactly with running Replay BTC/ETH candle */
              var curBarT = candles[candles.length - 1].time;
              var lastP = p.candles.length ? p.candles[p.candles.length - 1] : null;
              var oPx = p.optMeta.mark;
              if (!lastP || curBarT > lastP.time) {
                var nb = { time: curBarT, open: lastP ? lastP.close : oPx, high: oPx, low: oPx, close: oPx };
                if (nb.open > nb.high) nb.high = nb.open;
                if (nb.open < nb.low) nb.low = nb.open;
                p.candles.push(nb);
                if (p.series) { p.series.update(nb); if (p.volSeries) { try { p.volSeries.update(candleToVolBar(nb)); } catch (e) {} } if (typeof syncNativeSt100Tick === 'function' && p.st100Series) syncNativeSt100Tick(p.candles, p.sym, p.st100HaloSeries, p.st100Series, false); }
                updateExtraPaneHeaderPrice(p, oPx, nb.open);
              } else {
                lastP.close = oPx;
                if (oPx > lastP.high) lastP.high = oPx;
                if (oPx < lastP.low) lastP.low = oPx;
                if (p.series) { p.series.update(lastP); if (p.volSeries) { try { p.volSeries.update(candleToVolBar(lastP)); } catch (e) {} } if (typeof syncNativeSt100Tick === 'function' && p.st100Series) syncNativeSt100Tick(p.candles, p.sym, p.st100HaloSeries, p.st100Series, false); }
                updateExtraPaneHeaderPrice(p, oPx, lastP.open);
              }
              p.livePx = oPx;
            } else {
              pushTickToExtraPane(p, p.optMeta.mark);
            }
          }
        }
      }

      /* 2. Live update EVERY contract in the open Option Chain (Real + Synthetic + Replay) dynamically! */
      if (optState.open && optState.underlying === undCode) {
        if (elOcSpotLbl) elOcSpotLbl.textContent = (isRpl ? '⏪ ' : '') + undCode + ' $' + fmtPrice(spot, symId, false);
        var wallNow = Date.now();
        if (wallNow - optState.lastLiveUiMs > (isRpl ? 180 : 420)) {
          optState.lastLiveUiMs = wallNow;
          repriceActiveOptionChainNow();
          renderOptionChainUi();
        }
      }
    }

    window.onExtraPaneSymPick = function(uid, val) {
      for (var i = 0; i < extraPanes.length; i++) {
        if (extraPanes[i].uid === uid) {
          setFocusedPane(i + 1);
          var isO = val.indexOf('C-') === 0 || val.indexOf('P-') === 0;
          setExtraPaneSymbol(i, val, isO, isO ? findOptObjBySymbol(val) : null);
          syncChartTypeUi();
          break;
        }
      }
    };

    window.onExtraPaneTfPick = function(uid, tfVal) {
      for (var i = 0; i < extraPanes.length; i++) {
        if (extraPanes[i].uid === uid) {
          setFocusedPane(i + 1);
          extraPanes[i].tf = tfVal;
          loadExtraPaneCandles(extraPanes[i]);
          renderTfMenu();
          break;
        }
      }
    };

    window.toggleMaximizeExtraPane = function(uid, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      for (var i = 0; i < extraPanes.length; i++) {
        if (extraPanes[i].uid === uid) {
          maximizedExtraIdx = (maximizedExtraIdx === i) ? -1 : i;
          applyPaneGeometry();
          showSmartToast(maximizedExtraIdx === i ? ('⤢ Single Screen: ' + extraPanes[i].sym) : '◫ Back to Split Screen');
          break;
        }
      }
    };

    window.closeExtraPaneByUid = function(uid, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (extraPanes.length <= 1) {
        maximizedExtraIdx = -1;
        applyMultiLayout('1');
        showSmartToast('⤢ Single Screen Active');
        return;
      }
      var targetIdx = -1;
      for (var i = 0; i < extraPanes.length; i++) if (extraPanes[i].uid === uid) { targetIdx = i; break; }
      if (targetIdx !== -1) {
        destroyExtraPane(extraPanes.splice(targetIdx, 1)[0]);
        maximizedExtraIdx = -1;
        var nextLay = extraPanes.length === 1 ? '2V' : (extraPanes.length === 2 ? '3L' : (extraPanes.length <= 3 ? '4G' : '6G'));
        applyMultiLayout(nextLay);
      }
    };


    /* ================= UNIFIED FUTURES-PARITY SECONDARY PANE ENGINE & TWO-WAY CROSSHAIR SYNC ================= */
    function getExtraPaneByUid(uid) {
      if (!uid) return null;
      for (var i = 0; i < extraPanes.length; i++) if (extraPanes[i].uid === uid) return extraPanes[i];
      return null;
    }

    /* Exception-safe Context Switcher: executes ANY Futures engine function natively inside Secondary Pane p! */
    function runInExtraPane(p, fn) {
      if (!p) return fn();
      if (p.isOpt) registerOptionSymbol(p.sym, p.optMeta);
      var m = {
        activeCtxPaneUid: activeCtxPaneUid,
        currentSym: currentSym, currentTf: currentTf, candles: candles,
        lwChart: lwChart, candleSeries: candleSeries, supertrendCache: supertrendCache,
        elStage: elStage, elDrawCanvas: elDrawCanvas, drawCtx: drawCtx,
        elLine: elLine, elTag: elTag, elPrice: elPrice, elTimer: elTimer,
        elXhPrice: elXhPrice, elXhTime: elXhTime, elXhPlusBtn: elXhPlusBtn,
        elCib: elCib, elCibName: elCibName, elCibTime: elCibTime, elCibStats: elCibStats,
        elCibMove: elCibMove, elCibVol: elCibVol, elCibOhlc: elCibOhlc,
        elPosDock: elPosDock, elDockTopSlide: elDockTopSlide, elDockTopLbl: elDockTopLbl,
        elDockBotSlide: elDockBotSlide, elDockBotLbl: elDockBotLbl,
        elPosPnlBox: elPosPnlBox, elPosSideTag: elPosSideTag, elPosPnlVals: elPosPnlVals,
        elPosUsdVal: elPosUsdVal, elPosInrVal: elPosInrVal, elPosRoiVal: elPosRoiVal, elPosEntryVal: elPosEntryVal, elPosPnlMeta: elPosPnlMeta,
        elAutoStratBtn: elAutoStratBtn, elPendingLimitDock: elPendingLimitDock,
        xh: xh, inspectState: inspectState, activePosId: activePosId,
        selectedId: selectedId, xhIsActivelyMoving: xhIsActivelyMoving
      };
      try {
        activeCtxPaneUid = p.uid;
        currentSym = p.sym;
        currentTf = p.tf;
        candles = p.candles;
        lwChart = p.chart;
        candleSeries = p.series;
        supertrendCache = p.stCache;
        elStage = p.chartBox;
        elDrawCanvas = p.drawCanvas;
        drawCtx = p.drawCtx;
        elLine = p.elLiveLine;
        elTag = p.elLiveTag;
        elPrice = p.elLtPx;
        elTimer = p.elLtTmr;
        elXhPrice = p.elXhPx;
        elXhTime = p.elXhTm;
        elXhPlusBtn = p.elXhPlus;
        elCib = p.elCib;
        elCibName = p.elCibName;
        elCibTime = p.elCibTime;
        elCibStats = p.elCibStats;
        elCibMove = p.elCibMove;
        elCibVol = p.elCibVol;
        elCibOhlc = p.elCibOhlc;
        elPosDock = p.elPosDock;
        elDockTopSlide = p.elDockTop;
        elDockTopLbl = p.elDockTopLbl;
        elDockBotSlide = p.elDockBot;
        elDockBotLbl = p.elDockBotLbl;
        elPosPnlBox = p.elPnlBox;
        elPosSideTag = p.elSideTag;
        elPosPnlVals = p.elPnlVals;
        elPosUsdVal = p.elUsdVal;
        elPosInrVal = p.elInrVal;
        elPosRoiVal = p.elRoiVal;
        elPosEntryVal = p.elEntryVal;
        elPosPnlMeta = p.elPnlMeta;
        elAutoStratBtn = p.elAutoBtn;
        elPendingLimitDock = p.elLimDock;
        xh = p.xh;
        inspectState = p.inspectState;
        activePosId = p.activePosId;
        selectedId = p.selectedId;
        xhIsActivelyMoving = p.xhMoving;
        return fn();
      } finally {
        p.stCache = supertrendCache;
        p.activePosId = activePosId;
        p.selectedId = selectedId;
        p.xhMoving = xhIsActivelyMoving;

        activeCtxPaneUid = m.activeCtxPaneUid;
        currentSym = m.currentSym; currentTf = m.currentTf; candles = m.candles;
        lwChart = m.lwChart; candleSeries = m.candleSeries; supertrendCache = m.supertrendCache;
        elStage = m.elStage; elDrawCanvas = m.elDrawCanvas; drawCtx = m.drawCtx;
        elLine = m.elLine; elTag = m.elTag; elPrice = m.elPrice; elTimer = m.elTimer;
        elXhPrice = m.elXhPrice; elXhTime = m.elXhTime; elXhPlusBtn = m.elXhPlusBtn;
        elCib = m.elCib; elCibName = m.elCibName; elCibTime = m.elCibTime; elCibStats = m.elCibStats;
        elCibMove = m.elCibMove; elCibVol = m.elCibVol; elCibOhlc = m.elCibOhlc;
        elPosDock = m.elPosDock; elDockTopSlide = m.elDockTopSlide; elDockTopLbl = m.elDockTopLbl;
        elDockBotSlide = m.elDockBotSlide; elDockBotLbl = m.elDockBotLbl;
        elPosPnlBox = m.elPosPnlBox; elPosSideTag = m.elPosSideTag; elPosPnlVals = m.elPosPnlVals;
        elPosUsdVal = m.elPosUsdVal; elPosInrVal = m.elPosInrVal; elPosRoiVal = m.elPosRoiVal; elPosEntryVal = m.elPosEntryVal; elPosPnlMeta = m.elPosPnlMeta;
        elAutoStratBtn = m.elAutoStratBtn; elPendingLimitDock = m.elPendingLimitDock;
        xh = m.xh; inspectState = m.inspectState; activePosId = m.activePosId;
        selectedId = m.selectedId; xhIsActivelyMoving = m.xhIsActivelyMoving;
      }
    }

    function withTargetPane(uid, fn) {
      if (!uid || activeCtxPaneUid === uid) return fn();
      var p = getExtraPaneByUid(uid);
      if (!p) return fn();
      return runInExtraPane(p, fn);
    }

    /* ================= TWO-WAY REAL-TIME CROSSHAIR & CANDLE SYNC ACROSS ALL PANES ================= */
    function findNearestCandleIdxByTime(arr, tsSec) {
      if (!arr || !arr.length) return -1;
      if (tsSec <= arr[0].time) return 0;
      if (tsSec >= arr[arr.length - 1].time) return arr.length - 1;
      var lo = 0, hi = arr.length - 1;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        if (arr[mid].time === tsSec) return mid;
        if (arr[mid].time < tsSec) lo = mid + 1;
        else hi = mid - 1;
      }
      var i0 = Math.max(0, hi), i1 = Math.min(arr.length - 1, lo);
      return (Math.abs(tsSec - arr[i0].time) <= Math.abs(arr[i1].time - tsSec)) ? i0 : i1;
    }

    var isSyncingXh = false;
    var v60SyncRaf = 0;
    var v60PendingSync = null;
    function syncCrosshairAcrossPanes(sourceUid, tsSec, isMoving, srcPrice, srcYRatio, srcSym) {
      if (isSyncingXh || !isFinite(tsSec)) return;
      v60PendingSync = {
        sourceUid: sourceUid,
        tsSec: tsSec,
        isMoving: !!isMoving,
        srcPrice: isFinite(srcPrice) ? Number(srcPrice) : null,
        srcYRatio: isFinite(srcYRatio) ? Math.max(0.02, Math.min(0.98, Number(srcYRatio))) : 0.5,
        srcSym: srcSym || ''
      };
      if (v60SyncRaf) return;
      v60SyncRaf = requestAnimationFrame(function() {
        v60SyncRaf = 0;
        if (!v60PendingSync) return;
        var req = v60PendingSync;
        v60PendingSync = null;
        _syncCrosshairAcrossPanesNow(req.sourceUid, req.tsSec, req.isMoving, req.srcPrice, req.srcYRatio, req.srcSym);
      });
    }
    function _syncCrosshairAcrossPanesNow(sourceUid, tsSec, isMoving, srcPrice, srcYRatio, srcSym) {
      if (isSyncingXh || !isFinite(tsSec)) return;
      isSyncingXh = true;
      try {
        function resolve4WayY(targetSym, fallbackClose) {
          var tb = getPlotBounds();
          var ph = (tb && tb.plotH > 20) ? tb.plotH : 260;
          /* Same Coin (e.g. BTC 5m + BTC 15m): Match EXACT Price vertically; Different Coin: Match smooth proportional height! */
          if (srcSym && targetSym === srcSym && srcPrice !== null && isFinite(srcPrice)) {
            var pyExact = priceToY(srcPrice);
            if (pyExact !== null && isFinite(pyExact) && pyExact >= 4 && pyExact <= ph - 4) {
              return { y: pyExact, p: srcPrice };
            }
          }
          if (isFinite(srcYRatio)) {
            var pyProp = Math.max(6, Math.min(ph - 6, srcYRatio * ph));
            var pProp = yToPrice(pyProp);
            return { y: pyProp, p: isFinite(pProp) ? pProp : fallbackClose };
          }
          var pyDef = priceToY(fallbackClose);
          return { y: (pyDef !== null && isFinite(pyDef)) ? pyDef : (ph * 0.5), p: fallbackClose };
        }

        /* 1. Sync 4-Way to Main Pane (#stage) if source was a Secondary Pane */
        if (sourceUid !== null && candles.length) {
          var mIdx = findNearestCandleIdxByTime(candles, tsSec);
          if (mIdx >= 0) {
            var mc = candles[mIdx];
            var mx = timeToX(mc.time);
            if (mx === null && lwChart) {
              try {
                var vrM = lwChart.timeScale().getVisibleLogicalRange();
                var spanM = (vrM && isFinite(vrM.to - vrM.from)) ? Math.max(20, vrM.to - vrM.from) : 55;
                lwChart.timeScale().setVisibleLogicalRange({ from: mIdx - spanM * 0.5, to: mIdx + spanM * 0.5 });
                mx = timeToX(mc.time);
              } catch (e) {}
            }
            var mRes = resolve4WayY(currentSym, mc.close);
            if (mx !== null && isFinite(mRes.y)) {
              inspectState.active = true;
              inspectState.candleIdx = mIdx;
              xh.mode = 'inspect';
              xh.x = xh.rawX = mx;
              xh.y = xh.rawY = mRes.y;
              xh.snapKind = null;
              xh.snapCandleTime = mc.time;
              xh.snapPrice = mRes.p;
              xh.visible = true;
              xhIsActivelyMoving = !!isMoving;
              updateHudCandle(mc);
              renderInspectBubble(mIdx);
              renderDrawings();
            }
          }
        }
        /* 2. Sync 4-Way to ALL Secondary Panes except sourceUid */
        for (var i = 0; i < extraPanes.length; i++) {
          var ep = extraPanes[i];
          if (ep.uid === sourceUid || !ep.candles.length) continue;
          runInExtraPane(ep, function() {
            var eIdx = findNearestCandleIdxByTime(candles, tsSec);
            if (eIdx < 0) return;
            var ec = candles[eIdx];
            var ex = timeToX(ec.time);
            if (ex === null && lwChart) {
              try {
                var vrE = lwChart.timeScale().getVisibleLogicalRange();
                var spanE = (vrE && isFinite(vrE.to - vrE.from)) ? Math.max(20, vrE.to - vrE.from) : 55;
                lwChart.timeScale().setVisibleLogicalRange({ from: eIdx - spanE * 0.5, to: eIdx + spanE * 0.5 });
                ex = timeToX(ec.time);
              } catch (e) {}
            }
            var eRes = resolve4WayY(currentSym, ec.close);
            if (ex === null || !isFinite(eRes.y)) return;
            inspectState.active = true;
            inspectState.candleIdx = eIdx;
            xh.mode = 'inspect';
            xh.x = xh.rawX = ex;
            xh.y = xh.rawY = eRes.y;
            xh.snapKind = null;
            xh.snapCandleTime = ec.time;
            xh.snapPrice = eRes.p;
            xh.visible = true;
            xhIsActivelyMoving = !!isMoving;
            renderInspectBubble(eIdx);
            renderDrawings();
          });
        }
        /* 3. Sync Timestamp Crosshair to Dedicated Auto-Chart Window (#autoChartWin) */
        if (typeof window.v60SyncAutoChartCrosshair === 'function') {
          window.v60SyncAutoChartCrosshair(tsSec);
        }
      } finally {
        isSyncingXh = false;
      }
    }

    function clearSyncedCrosshairsExcept(sourceUid) {
      /* v134: Cancel any queued rAF sync immediately so the opposite pane NEVER pops back on 16ms later! */
      if (v60SyncRaf) {
        try { cancelAnimationFrame(v60SyncRaf); } catch (e) {}
        v60SyncRaf = 0;
      }
      v60PendingSync = null;
      if (typeof window.v60SyncAutoChartCrosshair === 'function') window.v60SyncAutoChartCrosshair(null);
      if (isSyncingXh) return;
      isSyncingXh = true;
      try {
        if (sourceUid !== null && (inspectState.active || xh.visible)) {
          inspectState.active = false;
          inspectState.candleIdx = -1;
          xh.visible = false;
          xh.mode = 'draw';
          xh.snapCandleTime = null;
          xh.snapPrice = null;
          if (elCib) elCib.classList.remove('open');
          if (elXhPlusBtn) elXhPlusBtn.classList.remove('open', 'moving');
          if (elXhPrice) elXhPrice.style.display = 'none';
          if (elXhTime) elXhTime.style.display = 'none';
          setChartInteractive(true);
          if (candles.length) updateHudCandle(candles[candles.length - 1]);
          renderDrawings();
        }
        for (var i = 0; i < extraPanes.length; i++) {
          var ep = extraPanes[i];
          if (ep.uid === sourceUid) continue;
          if (ep.inspectState.active || ep.xh.visible || (ep.elXhPx && ep.elXhPx.style.display !== 'none')) {
            runInExtraPane(ep, function() {
              inspectState.active = false;
              inspectState.candleIdx = -1;
              xh.visible = false;
              xh.mode = 'draw';
              xh.snapCandleTime = null;
              xh.snapPrice = null;
              if (elCib) elCib.classList.remove('open');
              if (elXhPlusBtn) elXhPlusBtn.classList.remove('open', 'moving');
              if (elXhPrice) elXhPrice.style.display = 'none';
              if (elXhTime) elXhTime.style.display = 'none';
              setChartInteractive(true);
              renderDrawings();
            });
          }
        }
      } finally {
        isSyncingXh = false;
      }
    }

    function syncExtraPaneTradeOverlays(p) {
      if (!p || !p.candles.length) return;
      runInExtraPane(p, function() {
        computeSupertrend10_2();
        updateLiveOverlay();
        renderDrawings();
      });
    }

    function onExtraPaneLivePriceTick(p, px) {
      if (!p || !isFinite(px) || px <= 0) return;
      runInExtraPane(p, function() {
        computeSupertrend10_2();
        checkPendingLimitFills(px);
        runPositionAutoTrail();
        updateLiveOverlay();
        renderDrawings();
      });
      if (loState.open && loTargetPaneUid === p.uid) {
        withTargetPane(p.uid, function() {
          elLoLiveSub.textContent = 'Delta Live: $' + fmtPrice(px, currentSym, false) + ' · ₹' + USD_INR + '/$';
          if (loState.orderType === 'market') syncLoTicketUi();
        });
      }
      if (walletOpen) renderWalletLiveNumbers();
    }

    /* ================= FULL TOUCH / MOUSE INTERACTION BINDING FOR SECONDARY PANES ================= */
    var activeEpDragPane = null;
    var activeEpDockSlidePane = null;
    var activeEpLimDragPane = null;

    function isExtraPaneUiEl(target) {
      if (!target || !target.closest) return false;
      return !!(
        target.closest('.mc-pane-head') ||
        target.closest('.mc-xh-plus') ||
        target.closest('.mc-pos-dock') ||
        target.closest('.mc-lim-dock') ||
        isUiElement(target)
      );
    }

    function bindExtraPaneFullInteractions(p) {
      /* 1. Direct Chart Canvas Interactions (Hold Crosshair + Sync + Draw Aim + Box/Line Handles + Body Tap) */
      function onEpDown(ev) {
        if (ev.type.indexOf('touch') === 0) lastTouchTs = Date.now();
        else if (Date.now() - lastTouchTs < 300) return;
        if (ev.type === 'mousedown' && ev.button !== 0) return;
        if (isExtraPaneUiEl(ev.target)) return;
        setFocusedPane(extraPanes.indexOf(p) + 1);
        activeEpDragPane = p;
        runInExtraPane(p, function() { onStageDown(ev); });
      }
      p.chartBox.addEventListener('touchstart', onEpDown, { capture: true, passive: false });
      p.chartBox.addEventListener('mousedown',  onEpDown, { capture: true });

      /* 2. Direct Vertical Touch-Slide on Secondary Pane's Floating UPNL Dock TP/SL Strips */
      function bindEpDockStrip(stripEl) {
        if (!stripEl) return;
        function startEpSlide(ev) {
          if (ev.type.indexOf('touch') === 0) lastTouchTs = Date.now();
          else if (Date.now() - lastTouchTs < 300) return;
          runInExtraPane(p, function() {
            var pos = getActivePosition();
            if (!pos) return;
            ev.preventDefault(); ev.stopPropagation();
            if (pos.locked) { showSmartToast('🔒 पहले पोजीशन अनलॉक करें'); return; }
            setChartInteractive(false);
            var pt = getClientXY(ev);
            var rect = elStage.getBoundingClientRect();
            var startSy = pt.y - rect.top;
            var role = stripEl.dataset.role || (stripEl.id.indexOf('Top') !== -1 ? 'tp' : 'sl');
            var ptIdx = role === 'tp' ? 1 : 2;
            var origPrice = pos.pts[ptIdx].p;
            var refPriceAtStart = yToPrice(startSy);
            stripEl.classList.add('sliding');
            activeEpDockSlidePane = p;
            dockSlideState = {
              el: stripEl, pos: pos, ptIdx: ptIdx, role: role,
              paneUid: p.uid,
              startY: pt.y, startSy: startSy,
              origPrice: origPrice,
              refPriceAtStart: isFinite(refPriceAtStart) ? refPriceAtStart : origPrice,
              moved: false
            };
          });
        }
        stripEl.addEventListener('touchstart', startEpSlide, { passive: false });
        stripEl.addEventListener('mousedown', startEpSlide);
      }
      bindEpDockStrip(p.elDockTop);
      bindEpDockStrip(p.elDockBot);

      /* 3. Direct Vertical Touch-Slide on Secondary Pane's Pending Limit Dock Pills */
      if (p.elLimDock) {
        function startEpLim(ev) {
          var dragEl = ev.target && ev.target.closest ? ev.target.closest('[data-lim-drag]') : null;
          if (!dragEl) return;
          ev.preventDefault(); ev.stopPropagation();
          var id = dragEl.getAttribute('data-lim-drag');
          runInExtraPane(p, function() {
            var list = getDrawings();
            var ord = null;
            for (var i = 0; i < list.length; i++) if (list[i].id === id) { ord = list[i]; break; }
            if (!ord) return;
            setChartInteractive(false);
            var pt = getClientXY(ev);
            activeEpLimDragPane = p;
            limDragState = { ord: ord, startY: pt.y, origY: priceToY(ord.pts[0].p) || pt.y };
          });
        }
        p.elLimDock.addEventListener('touchstart', startEpLim, { passive: false });
        p.elLimDock.addEventListener('mousedown', startEpLim);
      }
    }

    /* Global Move/Up forwarding for Secondary Pane active drags */
    function onEpGlobalMove(ev) {
      if (activeEpDragPane) {
        runInExtraPane(activeEpDragPane, function() { onStageMove(ev); });
      }
      if (activeEpDockSlidePane && dockSlideState) {
        runInExtraPane(activeEpDockSlidePane, function() { onDockSlideMove(ev); });
      }
      if (activeEpLimDragPane && limDragState) {
        runInExtraPane(activeEpLimDragPane, function() { onLimDragMove(ev); });
      }
    }
    function onEpGlobalUp(ev) {
      if (activeEpDragPane) {
        var dp = activeEpDragPane;
        activeEpDragPane = null;
        runInExtraPane(dp, function() { onStageUp(ev); });
      }
      if (activeEpDockSlidePane) {
        var sp = activeEpDockSlidePane;
        activeEpDockSlidePane = null;
        runInExtraPane(sp, function() { onDockSlideEnd(); });
      }
      if (activeEpLimDragPane) {
        var lp = activeEpLimDragPane;
        activeEpLimDragPane = null;
        runInExtraPane(lp, function() { onLimDragEnd(); });
      }
    }
    window.addEventListener('touchmove', onEpGlobalMove, { capture: true, passive: false });
    window.addEventListener('touchend',  onEpGlobalUp,   { capture: true, passive: false });
    window.addEventListener('touchcancel', onEpGlobalUp, { capture: true, passive: false });
    window.addEventListener('mousemove', onEpGlobalMove, { capture: true });
    window.addEventListener('mouseup',   onEpGlobalUp,   { capture: true });

    /* 1-Tap Swap Option Pane into Main #stage (keep Split OR open Full Single Screen) */
    window.swapExtraPaneToMainPro = function(uid, goSingleScreen, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var pIdx = -1;
      for (var i = 0; i < extraPanes.length; i++) if (extraPanes[i].uid === uid) { pIdx = i; break; }
      if (pIdx === -1) return;
      var p = extraPanes[pIdx];
      var targetSym = p.sym;
      var targetIsOpt = p.isOpt;
      var targetMeta = p.optMeta;
      var oldMainSym = currentSym;
      var oldMainObj = getSymObj(oldMainSym);

      if (targetIsOpt) registerOptionSymbol(targetSym, targetMeta);

      var epCt = p.chartType || 'candle';
      var epRnk = Object.assign(dsmDefaultRenkoCfg(), p.renkoCfg || {});
      var epCnd = Object.assign(dsmDefaultCandleCfg(), p.candleCfg || {});
      var mainCt = chartTypeState.mode;
      var mainRnk = Object.assign(dsmDefaultRenkoCfg(), chartTypeState);
      var mainCnd = Object.assign(dsmDefaultCandleCfg(), mainCandleCfg);

      if (goSingleScreen) {
        maximizedExtraIdx = -1;
        applyMultiLayout('1');
        Object.assign(chartTypeState, epRnk, { mode: epCt });
        Object.assign(mainCandleCfg, epCnd);
        saveChartTypeState();
        window.selectSym(targetSym, true);
        dsmRenderChartTypeFromRaw(true);
        showSmartToast('⤢ Single Screen: ' + targetSym);
      } else {
        p.chartType = mainCt;
        p.renkoCfg = mainRnk;
        p.candleCfg = mainCnd;
        Object.assign(chartTypeState, epRnk, { mode: epCt });
        Object.assign(mainCandleCfg, epCnd);
        saveChartTypeState();
        setExtraPaneSymbol(pIdx, oldMainSym, !!oldMainObj.isOpt, oldMainObj.optMeta || null);
        window.selectSym(targetSym, true);
        dsmRenderChartTypeFromRaw(true);
        showSmartToast('⇄ Swapped: ' + targetSym + ' ↔ ' + oldMainSym);
      }
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
    };


    /* ================= v65 SYNCHRONIZED MULTI-PANE REPLAY TICK FEEDER (MANUAL SPLIT CONTROL) ================= */
    window.v65SyncReplayToExtraPanes = function(curBar, isCandleClose) {
      if (!extraPanes || !extraPanes.length || !curBar) return;
      for (var i = 0; i < extraPanes.length; i++) {
        var ep = extraPanes[i];
        if (!ep || !ep.candleSeries) continue;
        /* Only sync same-symbol secondary panes (different timeframes) cleanly to exact Replay clock */
        if (ep.sym === currentSym) {
          var epTfSec = (TF_MAP[ep.tf] && TF_MAP[ep.tf].sec) ? TF_MAP[ep.tf].sec : 300;
          var bucketT = Math.floor(curBar.time / epTfSec) * epTfSec;
          var arr = ep.candles || [];
          var lastE = arr.length ? arr[arr.length - 1] : null;
          if (!lastE || bucketT > lastE.time) {
            var nb = { time: bucketT, open: curBar.open, high: curBar.high, low: curBar.low, close: curBar.close, volume: curBar.volume || 0 };
            arr.push(nb);
            ep.candles = arr;
            try { ep.candleSeries.update(nb); } catch (e) {}
          } else if (bucketT === lastE.time) {
            if (curBar.high > lastE.high) lastE.high = curBar.high;
            if (curBar.low < lastE.low) lastE.low = curBar.low;
            lastE.close = curBar.close;
            lastE.volume = (lastE.volume || 0) + (curBar.volume || 0);
            try { ep.candleSeries.update(lastE); } catch (e) {}
          }
          if (typeof updateExtraPaneHeaderPrice === 'function') updateExtraPaneHeaderPrice(ep, curBar.close);
          runInExtraPane(ep, function() { if (typeof updatePosDock === 'function') updatePosDock(); });
        }
      }
    };


    /* ================= v70 RESET OPEN MULTI-CHART PANES TO EXACT REPLAY CUT POINT ================= */
    window.v70ResetExtraPanesToReplayCut = function(cutTimeSec) {
      if (!extraPanes || !extraPanes.length || !isFinite(cutTimeSec)) return;
      for (var i = 0; i < extraPanes.length; i++) {
        var ep = extraPanes[i];
        if (!ep || !ep.candleSeries) continue;
        if (ep.sym === currentSym && Array.isArray(rawCandles) && rawCandles.length) {
          var epTfObj = TF_MAP[ep.tf] || TF_MAP['5m'];
          var epSec = epTfObj.sec || 300;
          var byBk = {};
          for (var k = 0; k < rawCandles.length; k++) {
            var rb = rawCandles[k];
            if (rb.time > cutTimeSec) break;
            var bk = Math.floor(rb.time / epSec) * epSec;
            if (!byBk[bk]) byBk[bk] = { time: bk, open: rb.open, high: rb.high, low: rb.low, close: rb.close, volume: rb.volume || 0 };
            else {
              if (rb.high > byBk[bk].high) byBk[bk].high = rb.high;
              if (rb.low < byBk[bk].low) byBk[bk].low = rb.low;
              byBk[bk].close = rb.close;
              byBk[bk].volume += (rb.volume || 0);
            }
          }
          var ks = Object.keys(byBk).map(Number).sort(function(a, b) { return a - b; });
          var synced = ks.map(function(t) { return byBk[t]; });
          ep.candles = synced;
          try { ep.candleSeries.setData(synced); } catch (e) {}
          runInExtraPane(ep, function() { if (typeof updatePosDock === 'function') updatePosDock(); });
        }
      }
    };
