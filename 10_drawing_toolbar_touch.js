/* DSM PRIME v84 — 10: फ्लोटिंग ड्रॉइंग बार, कस्टमाइज़ सेटिंग व एकीकृत टच/माउस इंजन */
    /* ================= RIGHT-SIDE FLOATING TOOLBAR & SETTINGS POSITIONING ================= */
    function positionFloatBar(pulse) {
      var d = getSelectedDrawing();
      if (!d) {
        if (selTargetPaneUid === activeCtxPaneUid) {
          elFloatBar.classList.remove('open');
          closeDrawSettings();
        }
        return;
      }
      var pts = getDrawingScreenPts(d);
      if (!pts || !pts.length) {
        if (selTargetPaneUid === activeCtxPaneUid) elFloatBar.classList.remove('open');
        return;
      }

      var b = getPlotBounds();
      var anchorX = pts[0].x, anchorY = pts[0].y;
      if (d.type === 'hline' || d.type === 'hray') {
        anchorX = Math.min(b.plotW - 180, Math.max(pts[0].x, b.plotW * 0.45));
        anchorY = pts[0].y;
      } else if (d.type === 'longpos' || d.type === 'shortpos') {
        anchorX = getPosRightX(pts);
        anchorY = Math.min(pts[0].y, pts[1].y, pts[2].y) + 18;
      } else if (pts.length >= 2) {
        var rIdx = pts[1].x >= pts[0].x ? 1 : 0;
        anchorX = pts[rIdx].x;
        anchorY = pts[rIdx].y;
      }

      elFloatBar.classList.add('open');
      if (pulse) {
        elFloatBar.classList.remove('pulse');
        void elFloatBar.offsetWidth;
        elFloatBar.classList.add('pulse');
      }

      var isPosSel = (d.type === 'longpos' || d.type === 'shortpos');
      if (elFltNarrowBtn) elFltNarrowBtn.style.display = isPosSel ? 'inline-flex' : 'none';
      if (elFltWidenBtn) elFltWidenBtn.style.display = isPosSel ? 'inline-flex' : 'none';
      elFltLockBtn.innerHTML = d.locked ? SVG_LOCKED : SVG_UNLOCKED;
      elFltLockBtn.classList.toggle('locked', !!d.locked);
      elFltLockBtn.title = d.locked ? 'Unlock Drawing' : 'Lock Drawing';
      elFltSetBtn.classList.toggle('active', settingsOpen);
      elFltAimBtn.classList.toggle('active', aimMode === 'edit');
      elFltAimBtn.style.opacity = d.locked ? '0.35' : '1';

      var stRect = elStage.getBoundingClientRect();
      var barW = elFloatBar.offsetWidth || 148;
      var barH = elFloatBar.offsetHeight || 42;
      var left = anchorX + 12;
      if (left + barW > b.plotW - 6) {
        left = Math.max(8, Math.min(anchorX - barW - 12, b.plotW - barW - 6));
      }
      if (elStage === MAIN_STAGE_EL && pattiOpen && left < 60) left = 60;
      var top = Math.max(barH / 2 + 8, Math.min(b.plotH - barH / 2 - 8, anchorY));

      var vLeft = Math.max(6, Math.min((window.innerWidth || 600) - barW - 6, stRect.left + left));
      var vTop  = Math.max(barH / 2 + 6, Math.min((window.innerHeight || 400) - barH / 2 - 6, stRect.top + top));
      elFloatBar.style.left = Math.round(vLeft) + 'px';
      elFloatBar.style.top = Math.round(vTop) + 'px';

      if (settingsOpen) positionSettingsPop(vLeft, vTop, barW, barH, { w: window.innerWidth || b.w, h: window.innerHeight || b.h });
    }

    function positionSettingsPop(barLeft, barTop, barW, barH, b) {
      var popW = 236;
      var popH = elSettingsPop.offsetHeight || 280;
      var sLeft = barLeft + barW + 8;
      if (sLeft + popW > b.w - 8) {
        sLeft = barLeft - popW - 8;
      }
      if (sLeft < 8) {
        sLeft = Math.max(8, Math.min(b.w - popW - 8, barLeft));
      }
      var sTop = Math.max(10, Math.min(b.h - popH - 10, barTop - popH / 2));
      elSettingsPop.style.left = Math.round(sLeft) + 'px';
      elSettingsPop.style.top = Math.round(sTop) + 'px';
    }

    /* ================= DRAWING CUSTOMIZE SETTINGS PANEL ================= */
    function renderSettingsPanel() {
      var d = getSelectedDrawing();
      if (!d) return;
      var tool = TOOL_MAP[d.type] || { name: 'Line' };
      elSetTitle.textContent = tool.name + ' Settings';

      var colHtml = DRAW_COLORS.map(function(c) {
        return '<button class="col-dot ' + ((d.color || '#FFE047').toLowerCase() === c.toLowerCase() ? 'active' : '') + '" style="background:' + c + ';" onclick="updateSelProp(\'color\',\'' + c + '\')"></button>';
      }).join('');

      var wHtml = [1, 2, 3, 4].map(function(w) {
        return '<button class="seg-btn ' + ((d.width || 2) === w ? 'active' : '') + '" onclick="updateSelProp(\'width\',' + w + ')">' + w + 'px</button>';
      }).join('');

      var stHtml = [
        { k: 'solid',  l: 'Solid' },
        { k: 'dashed', l: 'Dash' },
        { k: 'dotted', l: 'Dot' }
      ].map(function(s) {
        return '<button class="seg-btn ' + ((d.style || 'solid') === s.k ? 'active' : '') + '" onclick="updateSelProp(\'style\',\'' + s.k + '\')">' + s.l + '</button>';
      }).join('');

      var opPct = Math.round((d.opacity != null ? d.opacity : 1) * 100);
      var showExtend = (d.type === 'trend' || d.type === 'info' || d.type === 'angle' || d.type === 'channel');
      var dec = getSymObj().dec;

      if (d.type === 'longpos' || d.type === 'shortpos') {
        var pmS = calcPosMetrics(d);
        elSettingsBody.innerHTML =
          '<div class="set-sec"><div class="set-lbl"><span>Margin (₹ INR · ₹' + USD_INR + '=$1)</span><span style="color:#FFE047;">$' + pmS.mUsd.toFixed(2) + '</span></div>' +
            '<input class="set-inp" type="number" min="100" step="100" value="' + Math.round(pmS.mInr) + '" onchange="updatePosParam(\'marginInr\',this.value)" />' +
          '</div>' +
          '<div class="set-sec"><div class="set-lbl"><span>Leverage (Max 25x)</span><span style="color:#00F5A0;">' + d.lots + ' Lots' + (pmS.liqPx > 0 ? (' · ⚡LIQ $' + fmtPrice(pmS.liqPx, currentSym, false)) : '') + '</span></div><div class="lo-lev-row">' +
            [5, 10, 15, 20, 25].map(function(lv) {
              return '<button class="seg-btn ' + (d.leverage === lv ? 'active' : '') + '" onclick="updatePosParam(\'leverage\',' + lv + ')">' + lv + 'x</button>';
            }).join('') +
          '</div></div>' +
          '<div class="set-sec"><div class="set-lbl"><span>Exact Prices (1:' + pmS.rr.toFixed(1) + ')</span></div><div class="price-grid">' +
            '<div><div class="set-lbl"><span>Entry</span></div><input class="set-inp" type="number" step="any" value="' + Number(d.pts[0].p).toFixed(dec) + '" onchange="updateSelPrice(0,this.value)" /></div>' +
            '<div><div class="set-lbl"><span style="color:#00F5A0;">Target</span></div><input class="set-inp" type="number" step="any" value="' + Number(d.pts[1].p).toFixed(dec) + '" onchange="updateSelPrice(1,this.value)" /></div>' +
          '</div><div style="margin-top:5px;"><div class="set-lbl"><span style="color:#FF3355;">Stop Loss</span><span style="color:#FF3355;">' + fmtSignedInr(pmS.slInr) + '</span></div>' +
            '<input class="set-inp" type="number" step="any" value="' + Number(d.pts[2].p).toFixed(dec) + '" onchange="updateSelPrice(2,this.value)" />' +
          '</div></div>' +
          '<div class="set-sec"><div class="set-lbl"><span>Auto Trailing &amp; Trend TP</span></div><div class="chk-row">' +
            '<button class="chk-pill ' + (d.autoTrail ? 'on' : '') + '" onclick="togglePosAutoTrail(event)">🛡 Auto TSL</button>' +
            '<button class="chk-pill ' + (d.autoExtend ? 'on' : '') + '" onclick="togglePosAutoExtend(event)">🚀 Auto TP</button>' +
          '</div></div>' +
          '<div class="set-sec"><div class="set-lbl"><span>Entry Position Lock</span></div><div class="chk-row">' +
            '<button class="chk-pill ' + (isPosEntryLocked(d) ? 'on' : '') + '" onclick="togglePosEntryLock(event)">' + (isPosEntryLocked(d) ? '🔒 Entry Locked (Fixed)' : '🔓 Entry Unlocked') + '</button>' +
          '</div></div>' +
          '<div class="set-sec"><div class="set-lbl"><span>Right Side Width</span></div><div class="chk-row">' +
            '<button class="chk-pill" onclick="nudgePosWidth(-5,event)">◀ कम करें</button>' +
            '<button class="chk-pill on" onclick="nudgePosWidth(6,event)">फैलाएँ ▶</button>' +
          '</div></div>' +
          '<div class="set-sec"><div class="set-lbl"><span>Reset to 1:3 Auto</span></div><div class="chk-row">' +
            '<button class="chk-pill on" onclick="applyAutoStrategy(\'' + (d.strategy || 'candle') + '\',event)">⚡ Re-Apply 1:3 (' + (d.strategy || 'candle').toUpperCase() + ')</button>' +
          '</div></div>';
        return;
      }

      var priceInputs = '<div class="price-grid">' +
        '<div><div class="set-lbl"><span>Price 1</span></div><input class="set-inp" type="number" step="any" value="' + Number(d.pts[0].p).toFixed(dec) + '" onchange="updateSelPrice(0,this.value)" /></div>' +
        (d.pts.length >= 2 ? ('<div><div class="set-lbl"><span>Price 2</span></div><input class="set-inp" type="number" step="any" value="' + Number(d.pts[1].p).toFixed(dec) + '" onchange="updateSelPrice(1,this.value)" /></div>') : '') +
      '</div>';

      elSettingsBody.innerHTML =
        '<div class="set-sec"><div class="set-lbl"><span>Color</span></div><div class="color-row">' + colHtml + '</div></div>' +
        '<div class="set-sec"><div class="set-lbl"><span>Thickness</span></div><div class="seg-row">' + wHtml + '</div></div>' +
        '<div class="set-sec"><div class="set-lbl"><span>Line Style</span></div><div class="seg-row-3">' + stHtml + '</div></div>' +
        '<div class="set-sec"><div class="set-lbl"><span>Opacity</span><span id="opValTxt" style="color:#FFE047;">' + opPct + '%</span></div>' +
          '<input type="range" min="20" max="100" value="' + opPct + '" style="width:100%;accent-color:#FFE047;" oninput="updateSelOpacity(this.value)" />' +
        '</div>' +
        (showExtend ? (
          '<div class="set-sec"><div class="set-lbl"><span>Extend</span></div><div class="chk-row">' +
            '<button class="chk-pill ' + (d.extLeft ? 'on' : '') + '" onclick="toggleSelBool(\'extLeft\')">← Left</button>' +
            '<button class="chk-pill ' + (d.extRight ? 'on' : '') + '" onclick="toggleSelBool(\'extRight\')">Right →</button>' +
          '</div></div>'
        ) : '') +
        '<div class="set-sec"><div class="set-lbl"><span>Price Tag</span></div><div class="chk-row">' +
          '<button class="chk-pill ' + (d.showPrice ? 'on' : '') + '" onclick="toggleSelBool(\'showPrice\')">Show Price Label</button>' +
        '</div></div>' +
        '<div class="set-sec"><div class="set-lbl"><span>Custom Label</span></div>' +
          '<input class="set-inp" type="text" placeholder="e.g. Support / Resistance" value="' + String(d.label || '').split('"').join('&quot;') + '" oninput="updateSelProp(\'label\',this.value)" />' +
        '</div>' +
        '<div class="set-sec">' + priceInputs + '</div>';
    }

    /* ================= THUMB-SAFE CROSSHAIR ("CROCIA") PLACEMENT & EDITING ================= */
    function getSnapLabelShort() {
      if (snapMode === 'p1') return '🧲 P1';
      if (snapMode === 'all') return '🧲 ALL';
      return '🧲 OFF';
    }

    /* ================= v90 60FPS ZERO-LAG CANVAS SCHEDULER & LIGHTWEIGHT HINT UPDATER ================= */
    var v90DrawRafId = 0;
    var v90LastAimHintTxt = '';
    var v90LastAimHintCol = '';
    var v90LastAimBtnTxt = '';

    window.v90ScheduleDraw = function() {
      if (v90DrawRafId) return;
      v90DrawRafId = requestAnimationFrame(function() {
        v90DrawRafId = 0;
        renderDrawings();
      });
    };

    function v90UpdateAimHintFast() {
      if (!aimMode || !elAimHint) return;
      var txt = '', col = '#CBD5E1', bTxt = '';
      if (aimMode === 'place') {
        var tool = TOOL_MAP[activeToolId];
        var nextIdx = draftPoints.length + 1;
        if (activeToolId === 'longpos' || activeToolId === 'shortpos') {
          if (xh.snapKind === 'ENTRY') {
            txt = '🧲 एंट्री पकड़ी! टैप पर 1:3 सेट होगा'; col = '#FFE047'; bTxt = '✓ Lock 1:3';
          } else {
            txt = (activeToolId === 'longpos' ? '▲ लॉन्ग' : '▼ शॉर्ट') + ' एंट्री के पास लाएँ → टैप करें';
            col = activeToolId === 'longpos' ? '#00F5A0' : '#FF3355'; bTxt = '✓ Plot 1:3';
          }
        } else if (draftPoints.length === 0) {
          if (xh.snapKind) {
            txt = '👆 ' + xh.snapKind + ' पकड़ा · कहीं भी टैप पर लगाएँ';
            col = xh.snapKind === 'LOW' ? '#00F5A0' : '#FF3355';
          } else {
            txt = isSnapActiveNow()
              ? '👆 खाली जगह से माउस चलाएँ (कैंडल पकड़) → टैप पर लगाएँ'
              : '👆 कहीं भी खाली जगह से माउस चलाएँ → टैप पर लगाएँ';
            col = '#CBD5E1';
          }
          bTxt = (tool && tool.pts === 1) ? '✓ Plot' : '✓ Plot P1';
        } else {
          txt = '👆 P' + nextIdx + '/' + (tool ? tool.pts : 2) + ' · खाली जगह से चलाएँ → टैप पर लॉक';
          col = '#FFE047';
          bTxt = '✓ Plot P' + nextIdx;
        }
      } else if (aimMode === 'edit') {
        txt = '👆 खाली जगह से माउस चलाएँ → 1 टैप पर लॉक';
        col = '#CBD5E1';
        bTxt = '✓ Lock';
      }
      if (txt !== v90LastAimHintTxt) { elAimHint.textContent = txt; v90LastAimHintTxt = txt; }
      if (col !== v90LastAimHintCol) { elAimHint.style.color = col; v90LastAimHintCol = col; }
      if (bTxt && bTxt !== v90LastAimBtnTxt && elAimConfirmBtn) { elAimConfirmBtn.textContent = bTxt; v90LastAimBtnTxt = bTxt; }
    }

    function updateAimUi() {
      elAimMagBtn.classList.toggle('on', snapMode !== 'off');
      elAimMagBtn.textContent = getSnapLabelShort();
      var popMag = document.getElementById('popMagBtn');
      if (popMag) {
        popMag.classList.toggle('on', snapMode !== 'off');
        popMag.textContent = snapMode === 'p1' ? '🧲 Auto Low P1' : (snapMode === 'all' ? '🧲 Snap All' : '🧲 Snap OFF');
      }

      if (!aimMode) {
        elAimBar.classList.remove('open');
        xh.visible = false;
        xh.snapKind = null;
        xh.snapCandleTime = null;
        xh.snapPrice = null;
        setChartInteractive(true);
        elDrawMiniLbl.textContent = 'LINE';
        elDrawBtn.classList.toggle('active', drawMenuOpen);
        renderDrawings();
        return;
      }

      elAimBar.classList.add('open');
      setChartInteractive(false);

      if (aimMode === 'place') {
        var tool = TOOL_MAP[activeToolId];
        var nextIdx = draftPoints.length + 1;
        elDrawMiniLbl.textContent = tool.short;
        elDrawBtn.classList.add('active');
        elAimTargetBtn.style.display = 'none';

        if (activeToolId === 'longpos' || activeToolId === 'shortpos') {
          if (xh.snapKind === 'ENTRY') {
            elAimHint.textContent = '🧲 एंट्री पकड़ी! टैप पर 1:3 सेट होगा';
            elAimHint.style.color = '#FFE047';
            elAimConfirmBtn.textContent = '✓ Lock 1:3';
          } else {
            elAimHint.textContent = (activeToolId === 'longpos' ? '▲ लॉन्ग' : '▼ शॉर्ट') + ' एंट्री के पास लाएँ → टैप करें';
            elAimHint.style.color = activeToolId === 'longpos' ? '#00F5A0' : '#FF3355';
            elAimConfirmBtn.textContent = '✓ Plot 1:3';
          }
        } else if (draftPoints.length === 0) {
          if (xh.snapKind) {
            elAimHint.textContent = xh.snapKind + ' पकड़ा · प्लॉट के लिए टैप करें';
            elAimHint.style.color = xh.snapKind === 'LOW' ? '#00F5A0' : '#FF3355';
          } else {
            var _mSpdP1 = document.getElementById('aimMouseSpdBtn');
            if (_mSpdP1) _mSpdP1.textContent = '🖱 ' + (Number(window.v86MouseSpeed || 1.0)) + 'x';
            elAimHint.textContent = isSnapActiveNow()
              ? '🖱 कहीं से भी स्लाइड करें (कैंडल पकड़) → टैप पर लगाएँ'
              : '🖱 कहीं भी खाली जगह से माउस की तरह चलाएँ → टैप';
            elAimHint.style.color = '#CBD5E1';
          }
          elAimConfirmBtn.textContent = tool.pts === 1 ? '✓ Plot' : '✓ Plot P1';
        } else {
          elAimHint.textContent = 'P' + nextIdx + '/' + tool.pts + ' Free · Slide → Tap';
          elAimHint.style.color = '#FFE047';
          elAimConfirmBtn.textContent = '✓ Plot P' + nextIdx;
        }
      } else if (aimMode === 'edit') {
        var d = getSelectedDrawing();
        if (!d) { cancelAimMode(); return; }
        elAimTargetBtn.style.display = d.pts.length > 1 ? 'inline-flex' : 'none';
        if (d.type === 'longpos' || d.type === 'shortpos') {
          elAimTargetBtn.textContent = editTarget === 3 ? 'Right Width ↔' : (editTarget === 1 ? 'Target (TP)' : (editTarget === 2 ? 'Stop Loss' : 'Entry'));
        } else {
          elAimTargetBtn.textContent = editTarget === 'all' ? 'Move: All' : ('Move: P' + (editTarget + 1));
        }
        var _mSpdEl = document.getElementById('aimMouseSpdBtn');
        if (_mSpdEl) _mSpdEl.textContent = '🖱 ' + (Number(window.v86MouseSpeed || 1.0)) + 'x';
        elAimHint.textContent = '🖱 कहीं भी खाली जगह से माउस की तरह चलाएँ → टैप पर लॉक';
        elAimHint.style.color = '#CBD5E1';
        elAimConfirmBtn.textContent = '✓ Lock';
      }
      renderDrawings();
    }

    function startPlaceTool(toolId) {
      stopInspectMode();
      if (!TOOL_MAP[toolId]) return;
      closeAllPopovers();
      selectedId = null;
      elFloatBar.classList.remove('open');
      closeDrawSettings();

      activeToolId = toolId;
      draftPoints = [];
      aimMode = 'place';

      var b = getPlotBounds();
      /* Place initial crosshair cleanly near recent candles lower area so user sees it right away */
      setXhRaw(Math.round(b.plotW * 0.52), Math.round(b.plotH * 0.56));
      xh.visible = true;
      updateAimUi();
    }

    function finishAimEdit(keepSelected) {
      var editedD = getSelectedDrawing();
      var editedTgt = editTarget;
      aimMode = null;
      xh.visible = false;
      saveDrawings();
      if (editedD && (editedD.type === 'longpos' || editedD.type === 'shortpos') && (editedTgt === 1 || editedTgt === 2)) {
        if ((window.__DSM_APP_MODE || 'manual') === 'real' && typeof brokerState !== 'undefined' && brokerState.connected && brokerState.routeManual && editedD.pts && editedD.pts.length >= 3) {
          brokerFetch('/api/delta/modify_sltp', 'POST', {
            symbol: currentSym,
            sl_price: editedTgt === 2 ? Number(editedD.pts[2].p.toFixed(2)) : null,
            tp_price: editedTgt === 1 ? Number(editedD.pts[1].p.toFixed(2)) : null
          }).then(function(j) {
            if (j && j.ok) showSmartToast('🔗 Delta India पर नया ' + (editedTgt === 1 ? 'TP' : 'SL') + ' अपडेट हो गया!');
          }).catch(function() {});
        }
      }
      if (!keepSelected) {
        selectedId = null;
        elFloatBar.classList.remove('open');
        closeDrawSettings();
      }
      updateAimUi();
      if (keepSelected && selectedId) positionFloatBar();
    }

    function enterEditCrosshairFor(target) {
      var d = getSelectedDrawing();
      if (!d || d.locked) return;
      closeAllPopovers();
      closeDrawSettings();
      elFloatBar.classList.remove('open');

      var pts = getDrawingScreenPts(d);
      if (!pts || !pts.length) return;

      aimMode = 'edit';
      if (d.type === 'longpos' || d.type === 'shortpos') {
        var tgtP = (target === 1 || target === 2 || target === 3) ? target : 3;
        if (target === 0 && !isPosEntryLocked(d)) tgtP = 0;
        editTarget = tgtP;
        var xRNow = getPosRightX(pts);
        if (editTarget === 3) { xh.rawX = xh.x = xRNow; xh.rawY = xh.y = pts[0].y; }
        else if (editTarget === 1) { xh.rawX = xh.x = (pts[0].x + xRNow) * 0.5; xh.rawY = xh.y = pts[1].y; }
        else if (editTarget === 2) { xh.rawX = xh.x = (pts[0].x + xRNow) * 0.5; xh.rawY = xh.y = pts[2].y; }
        else { xh.rawX = xh.x = pts[0].x; xh.rawY = xh.y = pts[0].y; }
      } else {
        editTarget = (target !== undefined) ? target : 'all';
        if (editTarget === 'all') {
          var sx = 0, sy = 0;
          for (var i = 0; i < pts.length; i++) { sx += pts[i].x; sy += pts[i].y; }
          xh.rawX = xh.x = sx / pts.length;
          xh.rawY = xh.y = sy / pts.length;
        } else {
          var idx = Math.max(0, Math.min(pts.length - 1, Number(editTarget) || 0));
          editTarget = idx;
          xh.rawX = xh.x = pts[idx].x;
          xh.rawY = xh.y = pts[idx].y;
        }
      }
      xh.visible = true;
      updateAimUi();
    }

    function applyOffsetFromOrigin(d, target, origPts, origXh, totalDx, totalDy) {
      if (!d || d.locked || !origPts) return;
      var b = getPlotBounds();
      if (target === 'all') {
        if ((d.type === 'longpos' || d.type === 'shortpos') && d.pts.length >= 3) {
          /* If Entry is locked (default), NEVER move the entire position box! */
          if (isPosEntryLocked(d)) return;
          var newEntX = origPts[0].x + totalDx;
          var newEntY = origPts[0].y + totalDy;
          var magT = findMagneticEntryTarget(newEntY);
          var newEntT = xToTime(newEntX);
          var oldSpanT = Math.max((getTfObj().sec || 300) * 14, (d.pts[1].t - d.pts[0].t));

          if (magT) {
            /* Chumbak Snap onto Manual Entry! Auto-set Entry + Smart 1:3 SL/TP + Lots */
            var wasSnapped = d._magSnappedPrice === magT.price;
            d._magSnappedPrice = magT.price;
            d._magSnappedKind = magT.kind;
            var snappedEntP = magT.price;
            var sltpM = computeSmartSlTp(d.type === 'longpos' ? 'long' : 'short', snappedEntP, newEntT, d.strategy || 'candle');
            var cMag = calcLotsFor(snappedEntP, d.marginInr, d.leverage, currentSym);
            d.pts[0].t = newEntT;
            d.pts[0].p = snappedEntP;
            d.pts[1].t = newEntT + oldSpanT;
            d.pts[1].p = sltpM.tp;
            d.pts[2].t = newEntT;
            d.pts[2].p = sltpM.sl;
            d.initRisk = sltpM.risk;
            d.slReason = sltpM.reason;
            d.lots = cMag.lots;
            d.trailMoves = 0;
            if (!wasSnapped) {
              magEntryFlash = { active: true, price: snappedEntP, until: Date.now() + 550 };
              if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
              showSmartToast('🧲 ' + magT.kind + ' @ ' + fmtPrice(snappedEntP, currentSym, false) + ' पर 1:3 ऑटो-सेट हुआ!');
            }
            xh.rawX = xh.x = Math.max(4, Math.min(b.plotW - 4, newEntX));
            xh.rawY = xh.y = magT.y;
            updatePosDock();
          } else {
            d._magSnappedPrice = null;
            for (var pi = 0; pi < d.pts.length; pi++) {
              d.pts[pi].t = xToTime(origPts[pi].x + totalDx);
              d.pts[pi].p = yToPrice(origPts[pi].y + totalDy);
            }
            var cFree = calcLotsFor(d.pts[0].p, d.marginInr, d.leverage, currentSym);
            d.lots = cFree.lots;
            xh.rawX = xh.x = Math.max(4, Math.min(b.plotW - 4, origXh.x + totalDx));
            xh.rawY = xh.y = Math.max(4, Math.min(b.plotH - 4, origXh.y + totalDy));
            updatePosDock();
          }
        } else {
          for (var i = 0; i < d.pts.length; i++) {
            var nx = origPts[i].x + totalDx;
            var ny = origPts[i].y + totalDy;
            d.pts[i].t = xToTime(nx);
            d.pts[i].p = yToPrice(ny);
          }
          xh.rawX = xh.x = Math.max(4, Math.min(b.plotW - 4, origXh.x + totalDx));
          xh.rawY = xh.y = Math.max(4, Math.min(b.plotH - 4, origXh.y + totalDy));
        }
      } else {
        var idx = Number(target);
        if ((d.type === 'longpos' || d.type === 'shortpos') && d.pts.length >= 3) {
          var isL = d.type === 'longpos';
          if (idx === 3) {
            /* PURE Horizontal Right-Side Width Resize (Expand / Shrink ONLY — Entry, SL, TP stay 100% locked!) */
            var origXR = getPosRightX(origPts);
            var minXR = origPts[0].x + 44;
            var newXR = Math.max(minXR, Math.min(b.plotW - 4, origXR + totalDx));
            var tfS = getTfObj().sec || 300;
            var newEndT = Math.max(d.pts[0].t + tfS * 2, xToTime(newXR));
            d.pts[1].t = newEndT;
            xh.rawX = xh.x = newXR;
            xh.rawY = xh.y = origPts[0].y;
            updatePosDock();
          } else if (idx === 1) {
            /* PURE Vertical Target Slide (Entry & Right-Side Width stay 100% locked!) */
            var newYTp = Math.max(12, Math.min(b.plotH - 12, origPts[1].y + totalDy));
            var newPTp = yToPrice(newYTp);
            if ((isL && newPTp > d.pts[0].p + 1) || (!isL && newPTp < d.pts[0].p - 1)) d.pts[1].p = newPTp;
            xh.rawX = xh.x = (origPts[0].x + getPosRightX(origPts)) * 0.5;
            xh.rawY = xh.y = newYTp;
            updatePosDock();
          } else if (idx === 2) {
            /* PURE Vertical Stop Loss Slide (Entry & Right-Side Width stay 100% locked!) */
            var newYSl = Math.max(12, Math.min(b.plotH - 12, origPts[2].y + totalDy));
            var newPSl = yToPrice(newYSl);
            if ((isL && newPSl < d.pts[0].p - 1) || (!isL && newPSl > d.pts[0].p + 1)) d.pts[2].p = newPSl;
            xh.rawX = xh.x = (origPts[0].x + getPosRightX(origPts)) * 0.5;
            xh.rawY = xh.y = newYSl;
            updatePosDock();
          } else if (idx === 0 && !isPosEntryLocked(d)) {
            /* Entry handle slide (ONLY if user explicitly unlocked Entry in Settings) */
            var newY = Math.max(12, Math.min(b.plotH - 12, origPts[0].y + totalDy));
            var newP = yToPrice(newY);
            var magH = findMagneticEntryTarget(newY);
            if (magH) {
              var wasH = d._magSnappedPrice === magH.price;
              d._magSnappedPrice = magH.price;
              var sltpH = computeSmartSlTp(isL ? 'long' : 'short', magH.price, d.pts[0].t, d.strategy || 'candle');
              d.pts[0].p = magH.price;
              d.pts[1].p = sltpH.tp;
              d.pts[2].p = sltpH.sl;
              d.initRisk = sltpH.risk;
              d.slReason = sltpH.reason;
              d.lots = calcLotsFor(magH.price, d.marginInr, d.leverage, currentSym).lots;
              newY = magH.y;
              if (!wasH) {
                magEntryFlash = { active: true, price: magH.price, until: Date.now() + 550 };
                if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
                showSmartToast('🧲 ' + magH.kind + ' @ ' + fmtPrice(magH.price, currentSym, false) + ' पर लॉक हुआ!');
              }
            } else {
              d._magSnappedPrice = null;
              var dPrice = newP - d.pts[0].p;
              d.pts[0].p = newP;
              d.pts[1].p = Number((d.pts[1].p + dPrice).toFixed(getSymObj().dec));
              d.pts[2].p = Number((d.pts[2].p + dPrice).toFixed(getSymObj().dec));
              d.lots = calcLotsFor(newP, d.marginInr, d.leverage, currentSym).lots;
            }
            xh.rawX = xh.x = Math.max(4, Math.min(b.plotW - 4, origPts[0].x + totalDx));
            xh.rawY = xh.y = newY;
            updatePosDock();
          }
        } else if (idx >= 0 && idx < d.pts.length) {
          {
            var sn = setXhRaw(origPts[idx].x + totalDx, origPts[idx].y + totalDy);
            d.pts[idx].t = sn.t;
            d.pts[idx].p = sn.p;
          }
        }
      }
    }

    /* ================= UNIFIED TOUCH / MOUSE INTERACTION ENGINE ================= */
    var dragState = null;

    function isUiElement(target) {
      if (!target || !target.closest) return false;
      return !!(
        target.closest('#leftPatti') ||
        target.closest('#pattiToggle') ||
        target.closest('#chartHud') ||
        target.closest('#symPopover') ||
        target.closest('#tfPopover') ||
        target.closest('#chartTypePopover') ||
        target.closest('#barSettingsBackdrop') ||
        target.closest('#dsmTopBankDock') ||
        target.closest('#dsmRenkoTopGroup') ||
        target.closest('#hudChartTypePill') ||
        target.closest('#drawPopover') ||
        target.closest('#drawFloatBar') ||
        target.closest('#drawSettingsPop') ||
        target.closest('#aimBar') ||
        target.closest('#posPnlDock') ||
        target.closest('#autoStratPop') ||
        target.closest('#psychOverlay') ||
        target.closest('#xhPlusBtn') ||
        target.closest('#topQuickTradeBar') ||
        target.closest('#v75PencilBar') ||
        target.closest('#dsmSplashScreen') ||
        target.closest('#pendingLimitDock') ||
        target.closest('#limitOrderOverlay') ||
        target.closest('#walletBackdrop') ||
        target.closest('#replayBar') ||
        target.closest('#rplBotBackdrop') ||
        target.closest('#optChainBackdrop') ||
        target.closest('#multiPopover') ||
        target.closest('#pane1QuickBar') ||
        target.closest('#optTradeWrap') ||
        target.closest('#autoTradeBackdrop') ||
        target.closest('#autoChartWin') ||
        target.closest('#oiQuickPill') ||
        target.closest('#calcBackdrop') ||
        target.closest('#newsBackdrop') ||
        target.closest('#brokerBackdrop') ||
        target.closest('#tvBrandBadge') ||
        target.closest('#logoShowcaseOverlay') ||
        target.closest('#dsmBankPullHandle') ||
        target.closest('#dsmBankBackdrop') ||
        target.closest('#dsmTopBankDock') ||
        target.closest('#dsmReplayBankPullHandle') ||
        target.closest('#dsmReplayBankBackdrop') ||
        target.closest('#dsmautospBankNotif') ||
        target.closest('#rplBotPanel') ||
        target.closest('#dsmV15HubOverlay') ||
        target.closest('#dsmBankDrawer') ||
        target.closest('#dsmWinNavBar')
      );
    }

    function getClientXY(ev) {
      if (ev.touches && ev.touches.length) return { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
      if (ev.changedTouches && ev.changedTouches.length) return { x: ev.changedTouches[0].clientX, y: ev.changedTouches[0].clientY };
      return { x: ev.clientX, y: ev.clientY };
    }

    function clearHoldTimer() {
      if (dragState && dragState.holdTimer) {
        clearTimeout(dragState.holdTimer);
        dragState.holdTimer = null;
      }
    }

    window.v86CycleMouseSpeed = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var steps = [0.7, 1.0, 1.25, 1.6];
      var cur = Number(window.v86MouseSpeed || 1.0);
      var idxS = 1;
      for (var si = 0; si < steps.length; si++) {
        if (Math.abs(steps[si] - cur) < 0.08) { idxS = (si + 1) % steps.length; break; }
      }
      window.v86MouseSpeed = steps[idxS];
      try { window.__dsmLS.setItem('dsm_v86_mouse_spd', String(window.v86MouseSpeed)); } catch (e) {}
      var btn = document.getElementById('aimMouseSpdBtn');
      if (btn) btn.textContent = '🖱 ' + window.v86MouseSpeed + 'x';
      if (typeof showSmartToast === 'function') showSmartToast('🖱 माउस गति: ' + window.v86MouseSpeed + 'x (कहीं से भी खाली जगह पर स्लाइड करें)');
    };

    function calcAdaptiveDelta(stepDx, stepDy, dtMs) {
      var dist = Math.hypot(stepDx, stepDy);
      var speed = dist / Math.max(8, dtMs); /* px per ms */
      var uSpd = Math.max(0.5, Math.min(2.2, Number(window.v86MouseSpeed || 1.0)));
      /* v86 Smooth Mouse-Trackpad Curve: crisp micro control + effortless full-screen reach from ANY empty side! */
      var gain = 1.05;
      if (speed < 0.18) gain = 0.78;
      else if (speed < 0.45) gain = 0.78 + ((speed - 0.18) / 0.27) * 0.27;
      else if (speed > 0.75) gain = Math.min(1.68, 1.05 + (speed - 0.75) * 0.55);
      return { dx: stepDx * gain * uSpd, dy: stepDy * gain * uSpd };
    }

    /* Thumb-Clear Crosshair Offset: Always keeps crosshair center 78px ABOVE thumb (or cleanly sideways at top edge) so thumb NEVER hides center! */
    function computeThumbClearPoint(sx, sy, b) {
      var offY = Math.min(78, Math.max(46, Math.round(b.plotH * 0.24)));
      var tx = sx;
      var ty = sy - offY;
      if (ty < 24) {
        ty = Math.max(18, Math.min(b.plotH - 18, sy));
        var offX = Math.min(78, Math.max(52, Math.round(b.plotW * 0.22)));
        tx = (sx - offX >= 18) ? (sx - offX) : Math.min(b.plotW - 18, sx + offX);
      }
      return {
        x: Math.max(8, Math.min(b.plotW - 8, tx)),
        y: Math.max(12, Math.min(b.plotH - 12, ty))
      };
    }

    /* ================= v91 2-FINGER 4-WAY CHART PAN (UP/DOWN/LEFT/RIGHT) + PINCH ZOOM + 250ms ANTI-DOT GUARD ================= */
    var v91PinchState = { active: false, lastMidX: 0, lastMidY: 0, lastDist: 0, guardUntil: 0 };

    function v91CanTwoFingerNavNow() {
      var penLifted = (typeof v75PencilState !== 'undefined' && v75PencilState.active && v75PencilState.mouseMode && !v75PencilState.penDown && !activeCtxPaneUid);
      var inLineAim = (!!aimMode && !activeCtxPaneUid);
      return penLifted || inLineAim;
    }

    function v91StartTwoFingerNav(ev) {
      if (!ev.touches || ev.touches.length < 2 || !lwChart) return false;
      var t0 = ev.touches[0], t1 = ev.touches[1];
      v91PinchState.active = true;
      v91PinchState.lastMidX = (t0.clientX + t1.clientX) * 0.5;
      v91PinchState.lastMidY = (t0.clientY + t1.clientY) * 0.5;
      v91PinchState.lastDist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
      v91PinchState.guardUntil = Date.now() + 260;
      if (typeof v75PencilState !== 'undefined' && v75PencilState.curStroke) {
        v75PencilState.curStroke = null;
      }
      dragState = null;
      return true;
    }

    function v91StepTwoFingerNav(ev) {
      if (!v91PinchState.active || !ev.touches || ev.touches.length < 2 || !lwChart) return false;
      ev.preventDefault();
      ev.stopPropagation();
      var t0 = ev.touches[0], t1 = ev.touches[1];
      var midX = (t0.clientX + t1.clientX) * 0.5;
      var midY = (t0.clientY + t1.clientY) * 0.5;
      var dist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
      var dx = midX - v91PinchState.lastMidX;
      var dy = midY - v91PinchState.lastMidY;
      var ratio = dist / Math.max(10, v91PinchState.lastDist);
      v91PinchState.lastMidX = midX;
      v91PinchState.lastMidY = midY;
      v91PinchState.lastDist = dist;
      v91PinchState.guardUntil = Date.now() + 260;

      try {
        var b = getPlotBounds();
        var plotW = Math.max(120, b.plotW || 320);
        var plotH = Math.max(120, b.plotH || 360);
        var ts = lwChart.timeScale();
        var vr = ts.getVisibleLogicalRange();
        if (vr && isFinite(vr.from) && isFinite(vr.to)) {
          var span = Math.max(8, vr.to - vr.from);
          var pxPerBar = plotW / span;
          var shiftBars = dx / Math.max(1.5, pxPerBar);
          var newFrom = vr.from - shiftBars;
          var newTo = vr.to - shiftBars;
          if (Math.abs(ratio - 1.0) > 0.004) {
            var clampedR = Math.max(0.85, Math.min(1.18, ratio));
            var newSpan = Math.max(10, Math.min(900, (newTo - newFrom) / clampedR));
            var rect = elStage.getBoundingClientRect();
            var anchorFrac = Math.max(0.05, Math.min(0.95, (midX - rect.left) / plotW));
            var anchorLog = newFrom + (newTo - newFrom) * anchorFrac;
            newFrom = anchorLog - newSpan * anchorFrac;
            newTo = anchorLog + newSpan * (1.0 - anchorFrac);
          }
          ts.setVisibleLogicalRange({ from: newFrom, to: newTo });
        }
        /* Smooth 4-Way Vertical Pan (UP & DOWN) via rightPriceScale scaleMargins */
        if (Math.abs(dy) > 0.4) {
          var ps = lwChart.priceScale('right');
          var curM = (ps && ps.options && ps.options().scaleMargins) ? ps.options().scaleMargins : { top: 0.12, bottom: 0.22 };
          var deltaF = dy / plotH;
          var curSpanV = Math.max(0.18, 1.0 - (curM.top || 0.12) - (curM.bottom || 0.22));
          var nextTop = Math.max(0.02, Math.min(1.0 - curSpanV - 0.02, (curM.top || 0.12) + deltaF));
          var nextBot = Math.max(0.02, Math.min(0.80, 1.0 - curSpanV - nextTop));
          ps.applyOptions({ autoScale: true, scaleMargins: { top: Number(nextTop.toFixed(4)), bottom: Number(nextBot.toFixed(4)) } });
        }
      } catch (e) {}
      if (typeof window.v90ScheduleDraw === 'function') window.v90ScheduleDraw();
      return true;
    }

    function onStageDown(ev) {
      if (ev.type.indexOf('touch') === 0) lastTouchTs = Date.now();
      else if (Date.now() - lastTouchTs < 650) return;

      if (ev.type === 'mousedown' && ev.button !== 0) return;
      if (ev.touches && ev.touches.length > 1) {
        if (v91CanTwoFingerNavNow()) {
          ev.preventDefault();
          ev.stopPropagation();
          v91StartTwoFingerNav(ev);
          return;
        }
        if (aimMode || inspectState.active) { ev.preventDefault(); ev.stopPropagation(); }
        if (inspectState.holdTimer) { clearTimeout(inspectState.holdTimer); inspectState.holdTimer = null; }
        dragState = null;
        return;
      }
      if (Date.now() < v91PinchState.guardUntil) {
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      if (isUiElement(ev.target)) return;

      var pt = getClientXY(ev);
      /* v109 Android Back-Swipe Edge Guard: never arm chart drag/hold when finger starts on left/right system gesture edge! */
      if (ev.type === 'touchstart') {
        var _vw109 = window.innerWidth || document.documentElement.clientWidth || 360;
        if (!aimMode && !inspectState.active && (pt.x <= 26 || pt.x >= (_vw109 - 26))) {
          v91PinchState.guardUntil = Date.now() + 260;
          return;
        }
        window.__v109UserTouching = true;
        if (window.__v109TouchClearTmr) { clearTimeout(window.__v109TouchClearTmr); window.__v109TouchClearTmr = null; }
      }
      var rect = elStage.getBoundingClientRect();
      var sx = pt.x - rect.left;
      var sy = pt.y - rect.top;
      var b = getPlotBounds();

      if (typeof v75PencilState !== 'undefined' && v75PencilState.active && !activeCtxPaneUid) {
        ev.preventDefault();
        ev.stopPropagation();
        v75OnPencilDown(sx, sy);
        dragState = { kind: 'v75_pencil', startX: sx, startY: sy, lastX: sx, lastY: sy, lastTime: Date.now(), moved: false };
        return;
      }

      if (!aimMode && !inspectState.active && sx > b.plotW) return;

      /* CASE 0: Bar Replay Cut Mode -> Touchpad 4-way control from ANY empty space (center never jumps under thumb!) */
      /* CASE 0.6 (v102): Hand-Mouse Crosshair works EVERYWHERE — including Replay Cut Mode! */
      if (inspectState.active) {
        ev.preventDefault();
        ev.stopPropagation();
        xh.rawX = xh.x;
        xh.rawY = xh.y;
        if (loState.open && isPointOnLoHeader(xh.x, xh.y)) {
          scheduleLoHeaderGrab(false);
        }
        dragState = {
          kind: 'inspect',
          fromHold: false,
          startX: sx, startY: sy,
          lastX: sx, lastY: sy, lastTime: Date.now(),
          accDx: 0, accDy: 0,
          moved: false,
          origXh: { x: xh.rawX, y: xh.rawY }
        };
        return;
      }

      /* CASE 0.7: Replay Cut Mode (without Hand-Mouse) -> Slide anywhere OR direct tap any candle! */
      if (replayState.active && replayState.phase === 'cut') {
        ev.preventDefault();
        ev.stopPropagation();
        var curCutX = (replayState.cutPreviewIdx >= 0 && replayState.cutPreviewIdx < candles.length)
          ? timeToX(candles[replayState.cutPreviewIdx].time)
          : null;
        var curCutY = (replayState.cutPreviewY > 0 && isFinite(replayState.cutPreviewY)) ? replayState.cutPreviewY : null;
        if (curCutX === null || !isFinite(curCutX) || curCutY === null) {
          var clrCut = computeThumbClearPoint(sx, sy, b);
          curCutX = clrCut.x;
          curCutY = clrCut.y;
          updateReplayCutPreviewAt(curCutX, curCutY);
        }
        dragState = {
          kind: 'replay_cut',
          startX: sx, startY: sy,
          lastX: sx, lastY: sy, lastTime: Date.now(),
          accDx: 0, accDy: 0,
          origCut: { x: curCutX, y: curCutY },
          moved: false
        };
        return;
      }

            /* CASE 1: Advanced Adaptive Thumb Slider Control ('place' or 'edit') -> Slide ANYWHERE to guide crosshair! */
      if (aimMode) {
        ev.preventDefault();
        ev.stopPropagation();
        var selObj = aimMode === 'edit' ? getSelectedDrawing() : null;
        var oPts = selObj ? getDrawingScreenPts(selObj) : null;
        xh.rawX = xh.x;
        xh.rawY = xh.y;
        dragState = {
          kind: 'aim',
          startX: sx, startY: sy,
          lastX: sx, lastY: sy, lastTime: Date.now(),
          accDx: 0, accDy: 0,
          moved: false,
          origXh: { x: xh.rawX, y: xh.rawY },
          origPts: oPts
        };
        return;
      }

      /* CASE 2: Hit-test existing drawings */
      var hit = hitTestDrawings(sx, sy);
      if (hit) {
        var dr = hit.drawing;

        /* Locked Position Entry Line: do NOT freeze chart on slide! Quick tap selects & opens toolbar! */
        if (hit.part === 'pos_select') {
          dragState = {
            kind: 'pos_select',
            drawing: dr,
            startX: sx, startY: sy,
            moved: false,
            startTime: Date.now()
          };
          return;
        }

        ev.preventDefault();
        ev.stopPropagation();
        setChartInteractive(false);

        selTargetPaneUid = activeCtxPaneUid;
        selectedId = dr.id;
        if (dr.type === 'longpos' || dr.type === 'shortpos') activePosId = dr.id;
        var origPts = getDrawingScreenPts(dr);

        if (hit.part === 'handle') {
          var hx = sx, hy = sy;
          if ((dr.type === 'longpos' || dr.type === 'shortpos') && origPts && origPts.length >= 3) {
            if (hit.idx === 3) { hx = getPosRightX(origPts); hy = origPts[0].y; }
            else if (hit.idx === 1) { hx = (origPts[0].x + getPosRightX(origPts)) * 0.5; hy = origPts[1].y; }
            else if (hit.idx === 2) { hx = (origPts[0].x + getPosRightX(origPts)) * 0.5; hy = origPts[2].y; }
            else { hx = origPts[0].x; hy = origPts[0].y; }
          } else if (origPts && origPts[hit.idx]) {
            hx = origPts[hit.idx].x;
            hy = origPts[hit.idx].y;
          }
          dragState = {
            kind: 'handle', drawing: dr, handleIdx: hit.idx,
            startX: sx, startY: sy, lastX: sx, lastY: sy, lastTime: Date.now(),
            accDx: 0, accDy: 0, moved: false,
            origPts: origPts, origXh: { x: hx, y: hy }
          };
          if (!dr.locked) {
            xh.mode = 'draw';
            xh.rawX = xh.x = hx;
            xh.rawY = xh.y = hy;
            xh.snapKind = null;
            xh.visible = true;
          }
          renderDrawings();
          return;
        }

        var cxMid = origPts ? origPts[0].x : sx;
        var cyMid = origPts ? origPts[0].y : sy;
        dragState = {
          kind: 'body', drawing: dr, handleIdx: -1,
          startX: sx, startY: sy, lastX: sx, lastY: sy, lastTime: Date.now(),
          accDx: 0, accDy: 0, moved: false,
          origPts: origPts, origXh: { x: cxMid, y: cyMid },
          holdTriggered: false,
          holdTimer: setTimeout(function() {
            if (dragState && !dragState.moved) {
              dragState.holdTriggered = true;
              if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
              positionFloatBar(true);
            }
          }, 220)
        };
        renderDrawings();
        return;
      }

      /* CASE 3: Empty chart touch -> Normal pan/scroll immediately, OR light hold (240ms) activates Inspect Crosshair! */
      if (inspectState.holdTimer) { clearTimeout(inspectState.holdTimer); inspectState.holdTimer = null; }
      dragState = {
        kind: 'empty',
        startX: sx, startY: sy,
        lastX: sx, lastY: sy, lastTime: Date.now(),
        accDx: 0, accDy: 0,
        moved: false,
        startTime: Date.now()
      };
      var _holdPaneUid = activeCtxPaneUid;
      inspectState.holdTimer = setTimeout(function() {
        var _runHold = function() {
          inspectState.holdTimer = null;
          if (dragState && dragState.kind === 'empty' && !dragState.moved) {
            /* Halka sa hold detected -> Activate balanced Inspect Crosshair & Candle Details Bubble on EXACT touched pane! */
            closeAllPopovers();
            closeDrawSettings();
            closeAutoStratPop();
            selectedId = null;
            elFloatBar.classList.remove('open');

            inspectState.active = true;
            setChartInteractive(false);
            if (navigator.vibrate) { try { navigator.vibrate(9); } catch (e) {} }

            var bHold = getPlotBounds();
            var clrHold = computeThumbClearPoint(dragState.startX, dragState.startY, bHold);
            dragState.kind = 'inspect';
            dragState.fromHold = true;
            dragState.origXh = { x: clrHold.x, y: clrHold.y };
            dragState.lastX = dragState.startX;
            dragState.lastY = dragState.startY;
            dragState.lastTime = Date.now();
            dragState.accDx = 0;
            dragState.accDy = 0;
            markXhStopped();
            updateInspectAt(clrHold.x, clrHold.y);
          }
        };
        if (_holdPaneUid && typeof withTargetPane === 'function') withTargetPane(_holdPaneUid, _runHold);
        else _runHold();
      }, 220);
    }

    function onStageMove(ev) {
      if (v91PinchState.active) {
        if (ev.touches && ev.touches.length >= 2) {
          v91StepTwoFingerNav(ev);
          return;
        }
        v91PinchState.active = false;
        v91PinchState.guardUntil = Date.now() + 250;
        return;
      }
      if (ev.touches && ev.touches.length >= 2 && v91CanTwoFingerNavNow()) {
        v91StartTwoFingerNav(ev);
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      if (!dragState || (activeEpDragPane && !activeCtxPaneUid)) return;
      if (ev.type.indexOf('touch') === 0) lastTouchTs = Date.now();
      else if (Date.now() - lastTouchTs < 650) return;

      var pt = getClientXY(ev);
      var rect = elStage.getBoundingClientRect();
      var sx = pt.x - rect.left;
      var sy = pt.y - rect.top;
      var totalRawDist = Math.hypot(sx - dragState.startX, sy - dragState.startY);
      if (totalRawDist >= 8) {
        dragState.moved = true;
        if (dragState.kind === 'empty' && inspectState.holdTimer) {
          clearTimeout(inspectState.holdTimer);
          inspectState.holdTimer = null;
        }
      }

      if (dragState.kind === 'v75_pencil') {
        ev.preventDefault();
        ev.stopPropagation();
        var nowPm = Date.now();
        var adPm = calcAdaptiveDelta(sx - dragState.lastX, sy - dragState.lastY, nowPm - dragState.lastTime);
        dragState.lastX = sx;
        dragState.lastY = sy;
        dragState.lastTime = nowPm;
        v75OnPencilMove(sx, sy, adPm.dx, adPm.dy);
        return;
      }

      if (dragState.kind === 'replay_cut') {
        ev.preventDefault();
        ev.stopPropagation();
        var nowRc = Date.now();
        var sDxRc = sx - dragState.lastX;
        var sDyRc = sy - dragState.lastY;
        var dtRc = nowRc - dragState.lastTime;
        dragState.lastX = sx;
        dragState.lastY = sy;
        dragState.lastTime = nowRc;
        var adRc = calcAdaptiveDelta(sDxRc, sDyRc, dtRc);
        dragState.accDx += adRc.dx;
        dragState.accDy += adRc.dy;
        var bCutM = getPlotBounds();
        var nxCut = Math.max(8, Math.min(bCutM.plotW - 8, dragState.origCut.x + dragState.accDx));
        var nyCut = Math.max(12, Math.min(bCutM.plotH - 12, dragState.origCut.y + dragState.accDy));
        if (dragState.moved) replayState.cutMovedByTouchpad = true;
        updateReplayCutPreviewAt(nxCut, nyCut);
        return;
      }

            if (dragState.kind === 'inspect') {
        ev.preventDefault();
        ev.stopPropagation();
        var nowI = Date.now();
        var sDxI = sx - dragState.lastX;
        var sDyI = sy - dragState.lastY;
        var dtI = nowI - dragState.lastTime;
        dragState.lastX = sx;
        dragState.lastY = sy;
        dragState.lastTime = nowI;
        var adI = calcAdaptiveDelta(sDxI, sDyI, dtI);
        dragState.accDx += adI.dx;
        dragState.accDy += adI.dy;
        if (dragState.moved) markXhMoving();
        updateInspectAt(dragState.origXh.x + dragState.accDx, dragState.origXh.y + dragState.accDy);
        if (replayState && replayState.active && replayState.phase === 'cut' && typeof updateReplayCutPreviewAt === 'function') {
          updateReplayCutPreviewAt(xh.x, xh.y);
        }
        return;
      }

      if (dragState.kind === 'aim') {
        ev.preventDefault();
        ev.stopPropagation();
        var nowMs = Date.now();
        var stepDx = sx - dragState.lastX;
        var stepDy = sy - dragState.lastY;
        var dtMs = nowMs - dragState.lastTime;
        dragState.lastX = sx;
        dragState.lastY = sy;
        dragState.lastTime = nowMs;

        var ad = calcAdaptiveDelta(stepDx, stepDy, dtMs);
        dragState.accDx += ad.dx;
        dragState.accDy += ad.dy;

        if (aimMode === 'place') {
          if (dragState.moved) markXhMoving();
          setXhRaw(dragState.origXh.x + dragState.accDx, dragState.origXh.y + dragState.accDy);
          v90UpdateAimHintFast();
          window.v90ScheduleDraw();
        } else if (aimMode === 'edit') {
          var selD = getSelectedDrawing();
          applyOffsetFromOrigin(selD, editTarget, dragState.origPts, dragState.origXh, dragState.accDx, dragState.accDy);
          window.v90ScheduleDraw();
        }
        return;
      }

      if (dragState.kind === 'handle' || dragState.kind === 'body') {
        ev.preventDefault();
        ev.stopPropagation();
        if (dragState.moved) {
          clearHoldTimer();
          var d = dragState.drawing;
          if (!d.locked) {
            elFloatBar.classList.remove('open');
            closeDrawSettings();
            var nowHd = Date.now();
            var adHd = calcAdaptiveDelta(sx - dragState.lastX, sy - dragState.lastY, nowHd - dragState.lastTime);
            dragState.lastX = sx; dragState.lastY = sy; dragState.lastTime = nowHd;
            dragState.accDx += adHd.dx; dragState.accDy += adHd.dy;
            var tgt = dragState.kind === 'handle' ? dragState.handleIdx : 'all';
            applyOffsetFromOrigin(d, tgt, dragState.origPts, dragState.origXh, dragState.accDx, dragState.accDy);
            window.v90ScheduleDraw();
          }
        }
        return;
      }
    }

    function v109ResetTouchState(isCancel) {
      if (inspectState.holdTimer) { clearTimeout(inspectState.holdTimer); inspectState.holdTimer = null; }
      if (typeof clearHoldTimer === 'function') clearHoldTimer();
      dragState = null;
      v91PinchState.active = false;
      if (isCancel) {
        v91PinchState.guardUntil = Date.now() + 220;
        window.__v109UserTouching = false;
        if (window.__v109TouchClearTmr) { clearTimeout(window.__v109TouchClearTmr); window.__v109TouchClearTmr = null; }
      }
    }
    window.addEventListener('blur', function() { v109ResetTouchState(true); });
    document.addEventListener('visibilitychange', function() { if (document.hidden) v109ResetTouchState(true); });

    function onStageUp(ev) {
      if (ev && ev.type === 'touchcancel') {
        v109ResetTouchState(true);
        return;
      }
      if (ev && ev.type === 'touchend') {
        if (window.__v109TouchClearTmr) clearTimeout(window.__v109TouchClearTmr);
        window.__v109TouchClearTmr = setTimeout(function() {
          window.__v109UserTouching = false;
          window.__v109TouchClearTmr = null;
          if (window.__v109DeferredChartRefresh) {
            window.__v109DeferredChartRefresh = false;
            if (typeof window.dsmRenderChartTypeFromRaw === 'function') {
              try { window.dsmRenderChartTypeFromRaw(false); } catch (_eDr) {}
            }
          }
        }, 320);
      }
      if (v91PinchState.active) {
        if (!ev.touches || ev.touches.length < 2) {
          v91PinchState.active = false;
          v91PinchState.guardUntil = Date.now() + 250;
        }
        return;
      }
      if (activeEpDragPane && !activeCtxPaneUid) return;
      if (inspectState.holdTimer) { clearTimeout(inspectState.holdTimer); inspectState.holdTimer = null; }
      if (!dragState) return;
      if (ev.type.indexOf('touch') === 0) lastTouchTs = Date.now();
      else if (Date.now() - lastTouchTs < 650) return;

      var st = dragState;
      clearHoldTimer();
      dragState = null;

      if (st.kind === 'v75_pencil') {
        ev.preventDefault();
        ev.stopPropagation();
        v75OnPencilUp(!st.moved);
        return;
      }

      if (st.kind === 'replay_cut') {
        ev.preventDefault();
        ev.stopPropagation();
        if (!st.moved) {
          if (!replayState.cutMovedByTouchpad) {
            updateReplayCutPreviewAt(st.startX, st.startY);
          }
          replayState.cutMovedByTouchpad = false;
          commitReplayCutAt(replayState.cutPreviewIdx, false);
        }
        return;
      }

            if (st.kind === 'inspect') {
        ev.preventDefault();
        ev.stopPropagation();
        clearLoXhGrabTimer();
        if (loXhCtrl.grabbed) {
          loXhCtrl.grabbed = false;
          updateLoXhHoverVisual();
          markXhStopped();
          return;
        }
        /* v91 Full Universal Hand-Mouse Click: click ANY button/tab/input OR select ANY chart drawing under fingertip! */
        var onHeaderAtUp = loState.open && isPointOnLoHeader(xh.x, xh.y);
        if (!st.fromHold && !st.moved && !onHeaderAtUp) {
          window.__v90ClickPulseTs = Date.now();
          var mouseTgt = (!activeCtxPaneUid && typeof findClickableAt === 'function') ? findClickableAt(xh.x, xh.y) : null;
          if (mouseTgt) {
            try {
              if (elXhOverReticle) {
                elXhOverReticle.classList.add('v91-clicking');
                setTimeout(function() { if (elXhOverReticle) elXhOverReticle.classList.remove('v91-clicking'); }, 150);
              }
              if (mouseTgt.tagName === 'INPUT' || mouseTgt.tagName === 'TEXTAREA' || mouseTgt.tagName === 'SELECT') {
                mouseTgt.focus();
              }
              mouseTgt.click();
            } catch (e) {}
            if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
            markXhStopped();
            if (typeof updateMouseCursorVisual === 'function') setTimeout(updateMouseCursorVisual, 60);
          } else if (replayState && replayState.active && replayState.phase === 'cut') {
            /* v102 Hand-Mouse Crosshair 1-Tap Candle Cut from ANYWHERE on screen! */
            if (typeof updateReplayCutPreviewAt === 'function') updateReplayCutPreviewAt(xh.x, xh.y);
            if (typeof commitReplayCutAt === 'function') commitReplayCutAt(replayState.cutPreviewIdx, false);
            if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
            markXhStopped();
          } else {
            var drawHit = (typeof hitTestDrawings === 'function') ? hitTestDrawings(xh.x, xh.y) : null;
            if (drawHit && drawHit.drawing) {
              selectedId = drawHit.drawing.id;
              if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
              stopInspectMode();
              if (drawHit.kind === 'handle' && typeof enterEditCrosshairFor === 'function') {
                enterEditCrosshairFor(drawHit.handleIdx);
              } else {
                renderDrawings();
                if (typeof positionFloatBar === 'function') positionFloatBar(true);
              }
            } else {
              stopInspectMode();
            }
          }
        } else {
          /* v134: Turn off crosshair on BOTH split panes immediately when finger lifts (unless Limit Ticket or Replay Cut is active)! */
          var keepXhOpen = !!(loState.open || (replayState && replayState.active && replayState.phase === 'cut'));
          if (!keepXhOpen) {
            stopInspectMode();
          } else {
            markXhStopped();
            updateLoXhHoverVisual();
            if (typeof updateMouseCursorVisual === 'function') updateMouseCursorVisual();
          }
        }
        return;
      }

      if (st.kind === 'aim') {
        ev.preventDefault();
        ev.stopPropagation();
        markXhStopped();
        if (!st.moved) {
          window.__v90ClickPulseTs = Date.now();
          if (aimMode === 'place') {
            if (activeToolId === 'longpos' || activeToolId === 'shortpos') {
              showSmartToast('👆 नीचे पीला "✓ Set" बटन दबाकर पोजीशन लगाएं');
            } else {
              window.confirmAimPoint();
            }
          } else if (aimMode === 'edit') {
            if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
            finishAimEdit(true);
          }
        }
        return;
      }

      if (st.kind === 'handle') {
        ev.preventDefault();
        ev.stopPropagation();
        xh.visible = false;
        if (st.moved) {
          saveDrawings();
          setChartInteractive(true);
          renderDrawings();
          positionFloatBar();
        } else if (!st.drawing.locked) {
          enterEditCrosshairFor(st.handleIdx);
        } else {
          setChartInteractive(true);
          positionFloatBar(true);
        }
        return;
      }

      if (st.kind === 'body') {
        ev.preventDefault();
        ev.stopPropagation();
        setChartInteractive(true);
        if (st.moved && !st.drawing.locked) {
          saveDrawings();
        }
        renderDrawings();
        positionFloatBar(st.holdTriggered || !st.moved);
        return;
      }

      if (st.kind === 'pos_select') {
        if (!st.moved && (Date.now() - st.startTime < 450)) {
          selTargetPaneUid = activeCtxPaneUid;
          selectedId = st.drawing.id;
          activePosId = st.drawing.id;
          renderDrawings();
          positionFloatBar(true);
        }
        return;
      }

      if (st.kind === 'empty') {
        if (!st.moved && (Date.now() - st.startTime < 350)) {
          var _anyWinOpen = (typeof window.v95HasAnyOpenWindow === 'function') ? window.v95HasAnyOpenWindow() : false;
          var hadAnything = !!(selectedId || elFloatBar.classList.contains('open') || _anyWinOpen);
          if (hadAnything) {
            if (typeof window.dsmCloseAllModalsExcept === 'function') {
              window.dsmCloseAllModalsExcept(null);
            } else {
              closeAllPopovers();
              closeDrawSettings();
              closeAutoStratPop();
            }
            selectedId = null;
            elFloatBar.classList.remove('open');
            renderDrawings();
            return;
          } else {
            var tapNow = Date.now();
            var tapPaneKey = activeCtxPaneUid || 'MAIN';
            if (!window.__dsmBarDblTap) window.__dsmBarDblTap = { ts: 0, x: 0, y: 0, paneKey: '' };
            var dt = window.__dsmBarDblTap;
            var isDbl = (dt.ts && (tapNow - dt.ts) < 350 && dt.paneKey === tapPaneKey && Math.hypot(st.startX - dt.x, st.startY - dt.y) <= 30);
            if (isDbl) {
              dt.ts = 0;
              /* v44 Priority 1: Double-tap on ANY Indicator Line (SuperTrend or future indicators) -> Open Original Indicator Settings! */
              var hitIndId = (typeof hitTestChartIndicator === 'function') ? hitTestChartIndicator(st.startX, st.startY) : null;
              if (hitIndId) {
                if (typeof topQuickState !== 'undefined') {
                  if (topQuickState.singleTapTimer) { clearTimeout(topQuickState.singleTapTimer); topQuickState.singleTapTimer = null; }
                  topQuickState.lastTapTs = 0;
                }
                openIndicatorSettingsModal(hitIndId);
                if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
                return;
              }
              /* Priority 2: Double-tap on Candle or Renko / Ghost Brick -> Open Full Manual Candle/Renko Settings! */
              var hitBarIdx = (typeof hitTestCandleOrBrick === 'function') ? hitTestCandleOrBrick(st.startX, st.startY) : -1;
              if (hitBarIdx >= 0) {
                if (typeof topQuickState !== 'undefined') {
                  if (topQuickState.singleTapTimer) { clearTimeout(topQuickState.singleTapTimer); topQuickState.singleTapTimer = null; }
                  topQuickState.lastTapTs = 0;
                }
                var targetIdx = 0;
                if (activeCtxPaneUid && typeof extraPanes !== 'undefined') {
                  for (var pi = 0; pi < extraPanes.length; pi++) {
                    if (extraPanes[pi].uid === activeCtxPaneUid) { targetIdx = pi + 1; break; }
                  }
                }
                setFocusedPane(targetIdx);
                var pDesc = dsmGetPaneDesc(targetIdx);
                openBarSettingsModal(targetIdx, pDesc.getMode());
                if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
                return;
              }
            } else {
              dt.ts = tapNow; dt.x = st.startX; dt.y = st.startY; dt.paneKey = tapPaneKey;
            }
            if (typeof handleTopQuickBarEmptyTap === 'function') {
              handleTopQuickBarEmptyTap();
            }
          }
        }
      }
    }

    elStage.addEventListener('touchstart' , onStageDown, { capture: true, passive: false });
    elStage.addEventListener('touchmove',  onStageMove, { capture: true, passive: false });
    elStage.addEventListener('touchend',   onStageUp,   { capture: true, passive: false });
    elStage.addEventListener('touchcancel',onStageUp,   { capture: true, passive: false });
    elStage.addEventListener('mousedown',  onStageDown, { capture: true });
    window.addEventListener('mousemove',   onStageMove, { capture: true });
    window.addEventListener('mouseup',     onStageUp,   { capture: true });

