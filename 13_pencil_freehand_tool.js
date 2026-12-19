/* DSM PRIME v84 — 13: स्मूद फ्रीहैंड पेंसिल ड्रॉइंग (1 से 24 आकार व रबर) */
    /* ================= v75 SMOOTH FREEHAND PENCIL DRAWING ENGINE (ALL SIZES 1..24 + EASY ERASE) ================= */
    var V75_PENCIL_STORE_KEY = 'dsm_v75_pencil_strokes_v1';
    var v75PencilState = {
      active: false,
      tool: 'draw',      /* 'draw' | 'erase' */
      size: 3,           /* 1..24 */
      color: '#FFE047',
      mouseMode: false,  /* v86: Steer pencil tip from ANY empty space like a mouse! */
      penDown: true,     /* true = लिखें · false = उठाएँ (केवल कर्सर घुमाएँ) */
      curX: null,
      curY: null,
      strokesByScope: {},
      curStroke: null,
      erasePt: null,
      rafId: 0
    };

    (function v75LoadPencilStore() {
      try {
        var raw = JSON.parse(window.__dsmLS.getItem(V75_PENCIL_STORE_KEY) || 'null');
        if (raw && typeof raw === 'object') {
          if (raw.strokesByScope && typeof raw.strokesByScope === 'object') v75PencilState.strokesByScope = raw.strokesByScope;
          if (isFinite(Number(raw.size))) v75PencilState.size = Math.max(1, Math.min(24, Math.round(Number(raw.size))));
          if (raw.color && typeof raw.color === 'string') v75PencilState.color = raw.color;
        }
      } catch (e) {}
    })();

    function v75SavePencilStore() {
      try {
        window.__dsmLS.setItem(V75_PENCIL_STORE_KEY, JSON.stringify({
          size: v75PencilState.size,
          color: v75PencilState.color,
          strokesByScope: v75PencilState.strokesByScope
        }));
      } catch (e) {}
      if (typeof window.v133SyncSplitDrawings === 'function') window.v133SyncSplitDrawings();
    }

    function v75GetPencilScope() {
      return (typeof getDrawingScopeKey === 'function') ? getDrawingScopeKey() : (currentSym || 'BTCUSD');
    }

    function v75GetStrokes() {
      var k = v75GetPencilScope();
      if (!Array.isArray(v75PencilState.strokesByScope[k])) v75PencilState.strokesByScope[k] = [];
      return v75PencilState.strokesByScope[k];
    }

    function v75HasPencilContent() {
      if (v75PencilState.curStroke || v75PencilState.erasePt) return true;
      var arr = v75PencilState.strokesByScope[v75GetPencilScope()];
      return !!(arr && arr.length > 0);
    }

    function v75SchedulePencilPaint() {
      if (v75PencilState.rafId) return;
      v75PencilState.rafId = requestAnimationFrame(function() {
        v75PencilState.rafId = 0;
        renderDrawings();
      });
    }

    function v75SyncPencilUi() {
      var btn = document.getElementById('freeDrawBtn');
      var bar = document.getElementById('v75PencilBar');
      var dBtn = document.getElementById('v75ModeDrawBtn');
      var eBtn = document.getElementById('v75ModeEraseBtn');
      var sl = document.getElementById('v75SizeSlider');
      var sv = document.getElementById('v75SizeVal');
      var dot = document.getElementById('v75SizePreview');
      var cp = document.getElementById('v75ColorPick');

      if (btn) {
        btn.classList.toggle('active', v75PencilState.active && v75PencilState.tool === 'draw');
        btn.classList.toggle('erase-active', v75PencilState.active && v75PencilState.tool === 'erase');
      }
      if (bar) {
        bar.classList.toggle('open', v75PencilState.active);
        bar.classList.toggle('shifted', !!(typeof pattiOpen !== 'undefined' && pattiOpen));
      }
      if (dBtn) dBtn.classList.toggle('active', v75PencilState.tool === 'draw');
      var mBtn = document.getElementById('v75MouseModeBtn');
      var lBtn = document.getElementById('v75PenLiftBtn');
      if (mBtn) {
        mBtn.classList.toggle('active', !!v75PencilState.mouseMode);
        mBtn.textContent = v75PencilState.mouseMode ? '🖱 माउस: ON' : '🖱 माउस';
      }
      if (lBtn) {
        lBtn.style.display = v75PencilState.mouseMode ? 'inline-flex' : 'none';
        lBtn.classList.toggle('active', !!v75PencilState.penDown);
        lBtn.textContent = v75PencilState.penDown ? '✏️ लिख रहा' : '✋ उठा हुआ';
      }
      if (eBtn) {
        eBtn.classList.toggle('active', false);
        eBtn.classList.toggle('erase-on', v75PencilState.tool === 'erase');
      }
      if (sl) sl.value = String(v75PencilState.size);
      if (sv) sv.textContent = String(v75PencilState.size);
      if (dot) {
        var px = Math.max(4, Math.min(18, v75PencilState.size));
        dot.style.width = px + 'px';
        dot.style.height = px + 'px';
        dot.style.background = v75PencilState.color;
      }
      if (cp) cp.value = v75PencilState.color;

      var szChips = document.querySelectorAll('#v75PencilBar .v75-sz-chip');
      for (var i = 0; i < szChips.length; i++) {
        szChips[i].classList.toggle('active', Number(szChips[i].getAttribute('data-sz')) === v75PencilState.size);
      }
      var colDots = document.querySelectorAll('#v75PencilBar .v75-col-dot');
      for (var j = 0; j < colDots.length; j++) {
        colDots[j].classList.toggle('active', String(colDots[j].getAttribute('data-col')).toLowerCase() === String(v75PencilState.color).toLowerCase());
      }
    }

    window.v75TogglePencilMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v75PencilState.active = !v75PencilState.active;
      if (document.body) document.body.classList.toggle('v75-pencil-on', !!v75PencilState.active);
      v75PencilState.curStroke = null;
      v75PencilState.erasePt = null;
      if (v75PencilState.active) {
        v75PencilState.tool = 'draw';
        if (typeof closeAllPopovers === 'function') closeAllPopovers();
        if (typeof setTopQuickBarOpen === 'function') setTopQuickBarOpen(false);
        if (typeof setChartInteractive === 'function') setChartInteractive(false);
        showSmartToast('✏️ पेंसिल चालू — चार्ट पर कहीं भी ड्रॉ करें');
      } else {
        if (typeof setChartInteractive === 'function') setChartInteractive(true);
        showSmartToast('✓ पेंसिल बंद — चार्ट सामान्य मोड में');
      }
      v75SyncPencilUi();
      renderDrawings();
    };

    window.v75SetPencilTool = function(t, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v75PencilState.tool = (t === 'erase') ? 'erase' : 'draw';
      v75PencilState.curStroke = null;
      v75PencilState.erasePt = null;
      v75SyncPencilUi();
      if (v75PencilState.tool === 'erase') showSmartToast('🧽 रबर चालू — जिस लाइन को छूएँगे वह तुरंत मिटेगी');
    };

    window.v75SetPencilSize = function(val, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var n = Math.max(1, Math.min(24, Math.round(Number(val) || 3)));
      v75PencilState.size = n;
      v75PencilState.tool = 'draw';
      v75SavePencilStore();
      v75SyncPencilUi();
    };

    window.v75SetPencilColor = function(col, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!col) return;
      v75PencilState.color = String(col);
      v75PencilState.tool = 'draw';
      v75SavePencilStore();
      v75SyncPencilUi();
    };

    window.v75UndoPencil = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var arr = v75GetStrokes();
      if (arr.length > 0) {
        arr.pop();
        v75SavePencilStore();
        renderDrawings();
        showSmartToast('↩ पिछली पेंसिल लाइन हटाई गई');
      } else {
        showSmartToast('हटाने के लिए कोई पेंसिल लाइन नहीं है');
      }
    };

    window.v75ClearPencilSilent = function() {
      v75PencilState.strokesByScope[v75GetPencilScope()] = [];
      v75PencilState.curStroke = null;
      v75PencilState.erasePt = null;
      v75SavePencilStore();
    };

    window.v75ClearPencil = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v75ClearPencilSilent();
      renderDrawings();
      showSmartToast('🗑 सभी पेंसिल ड्रॉइंग साफ़ हो गईं');
    };

    function v75PointSegDist(px, py, x1, y1, x2, y2) {
      var dx = x2 - x1, dy = y2 - y1;
      var l2 = dx * dx + dy * dy;
      if (l2 === 0) return Math.hypot(px - x1, py - y1);
      var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function v75EraseAtPoint(sx, sy) {
      var arr = v75GetStrokes();
      if (!arr.length) return false;
      var radius = Math.max(16, v75PencilState.size + 10);
      var removed = false;
      for (var i = arr.length - 1; i >= 0; i--) {
        var st = arr[i];
        if (!st || !st.pts || !st.pts.length) continue;
        var hit = false;
        var prevX = null, prevY = null;
        for (var j = 0; j < st.pts.length; j++) {
          var pt = st.pts[j];
          var cx = timeToX(pt.t);
          var cy = priceToY(pt.p);
          if (cx === null || cy === null) { prevX = null; prevY = null; continue; }
          if (prevX === null) {
            if (Math.hypot(sx - cx, sy - cy) <= radius) { hit = true; break; }
          } else {
            if (v75PointSegDist(sx, sy, prevX, prevY, cx, cy) <= radius) { hit = true; break; }
          }
          prevX = cx; prevY = cy;
        }
        if (hit) {
          arr.splice(i, 1);
          removed = true;
        }
      }
      if (removed) {
        v75SavePencilStore();
        if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
      }
      return removed;
    }

    function v75MakeChartPt(sx, sy) {
      return {
        t: xToTime(sx),
        p: yToPrice(sy),
        _sx: sx,
        _sy: sy
      };
    }

    window.v86TogglePencilMouseMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v75PencilState.mouseMode = !v75PencilState.mouseMode;
      if (v75PencilState.mouseMode) {
        var b = (typeof getPlotBounds === 'function') ? getPlotBounds() : { plotW: 320, plotH: 420 };
        if (v75PencilState.curX === null || !isFinite(v75PencilState.curX)) v75PencilState.curX = Math.round(b.plotW * 0.5);
        if (v75PencilState.curY === null || !isFinite(v75PencilState.curY)) v75PencilState.curY = Math.round(b.plotH * 0.45);
        v75PencilState.penDown = false; /* Start lifted so user positions tip cleanly, then 1 tap writes! */
        if (typeof showSmartToast === 'function') showSmartToast('🖱 पेंसिल माउस चालू — कहीं भी खाली जगह से चलाएँ, 1 टैप से लिखें/उठाएँ');
      } else {
        v75PencilState.curStroke = null;
        if (typeof showSmartToast === 'function') showSmartToast('✏️ सामान्य पेंसिल मोड चालू');
      }
      v75SyncPencilUi();
      renderDrawings();
    };

    window.v86TogglePencilPenLift = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v75PencilState.penDown = !v75PencilState.penDown;
      if (!v75PencilState.penDown) {
        v75OnPencilUp(false);
        if (typeof showSmartToast === 'function') showSmartToast('✋ उठा हुआ — 2 उँगली से चार्ट ऊपर-नीचे व दाएँ-बाएँ हिलाएँ, 1 उँगली से माउस चलाएँ');
      } else {
        if (typeof showSmartToast === 'function') showSmartToast('✏️ लिख रहा — अब खाली जगह से माउस घुमाकर ड्रॉइंग करें');
      }
      v75SyncPencilUi();
      renderDrawings();
    };

    function v75OnPencilDown(sx, sy) {
      if (v75PencilState.mouseMode) {
        var bM = (typeof getPlotBounds === 'function') ? getPlotBounds() : { plotW: 320, plotH: 420 };
        if (v75PencilState.curX === null || !isFinite(v75PencilState.curX)) v75PencilState.curX = Math.round(bM.plotW * 0.5);
        if (v75PencilState.curY === null || !isFinite(v75PencilState.curY)) v75PencilState.curY = Math.round(bM.plotH * 0.45);
        var mx = v75PencilState.curX, my = v75PencilState.curY;
        if (v75PencilState.tool === 'erase' && v75PencilState.penDown) {
          v75PencilState.erasePt = { x: mx, y: my };
          v75EraseAtPoint(mx, my);
        } else if (v75PencilState.tool === 'draw' && v75PencilState.penDown) {
          v75PencilState.curStroke = { color: v75PencilState.color, size: v75PencilState.size, pts: [v75MakeChartPt(mx, my)] };
        }
        v75SchedulePencilPaint();
        return;
      }
      if (v75PencilState.tool === 'erase') {
        v75PencilState.erasePt = { x: sx, y: sy };
        v75EraseAtPoint(sx, sy);
        v75SchedulePencilPaint();
        return;
      }
      var pt = v75MakeChartPt(sx, sy);
      v75PencilState.curStroke = {
        color: v75PencilState.color,
        size: v75PencilState.size,
        pts: [pt]
      };
      v75SchedulePencilPaint();
    }

    function v75OnPencilMove(sx, sy, adx, ady) {
      if (v75PencilState.mouseMode) {
        var bM = (typeof getPlotBounds === 'function') ? getPlotBounds() : { plotW: 320, plotH: 420 };
        var dxM = isFinite(adx) ? adx : 0;
        var dyM = isFinite(ady) ? ady : 0;
        v75PencilState.curX = Math.max(6, Math.min(bM.plotW - 6, (v75PencilState.curX || 120) + dxM));
        v75PencilState.curY = Math.max(8, Math.min(bM.plotH - 8, (v75PencilState.curY || 120) + dyM));
        var mx = v75PencilState.curX, my = v75PencilState.curY;
        if (v75PencilState.tool === 'erase' && v75PencilState.penDown) {
          v75PencilState.erasePt = { x: mx, y: my };
          v75EraseAtPoint(mx, my);
        } else if (v75PencilState.tool === 'draw' && v75PencilState.penDown) {
          if (!v75PencilState.curStroke) {
            v75PencilState.curStroke = { color: v75PencilState.color, size: v75PencilState.size, pts: [v75MakeChartPt(mx, my)] };
          } else {
            var lastM = v75PencilState.curStroke.pts[v75PencilState.curStroke.pts.length - 1];
            if (!lastM || Math.hypot(mx - lastM._sx, my - lastM._sy) >= 2.0) {
              v75PencilState.curStroke.pts.push(v75MakeChartPt(mx, my));
            }
          }
        }
        v75SchedulePencilPaint();
        return;
      }
      if (v75PencilState.tool === 'erase') {
        v75PencilState.erasePt = { x: sx, y: sy };
        v75EraseAtPoint(sx, sy);
        v75SchedulePencilPaint();
        return;
      }
      var st = v75PencilState.curStroke;
      if (!st) return;
      var last = st.pts[st.pts.length - 1];
      if (last && Math.hypot(sx - last._sx, sy - last._sy) < 2.2) return;
      st.pts.push(v75MakeChartPt(sx, sy));
      v75SchedulePencilPaint();
    }

    function v75OnPencilUp(wasQuickTap) {
      if (v75PencilState.mouseMode && wasQuickTap) {
        v75PencilState.penDown = !v75PencilState.penDown;
        v75SyncPencilUi();
        if (typeof showSmartToast === 'function') showSmartToast(v75PencilState.penDown ? '✏️ लिख रहा — अब खाली जगह से ड्रॉइंग होगी' : '✋ उठा हुआ — 2 उँगली से चार्ट हिलाएँ, 1 उँगली से कर्सर चलाएँ');
      }
      if (v75PencilState.tool === 'erase') {
        v75PencilState.erasePt = null;
        renderDrawings();
        return;
      }
      var st = v75PencilState.curStroke;
      v75PencilState.curStroke = null;
      if (st && st.pts && st.pts.length > 0) {
        var cleanPts = st.pts.map(function(p) { return { t: p.t, p: p.p }; });
        var arr = v75GetStrokes();
        arr.push({ color: st.color, size: st.size, pts: cleanPts });
        if (arr.length > 180) arr.splice(0, arr.length - 180);
        v75SavePencilStore();
      }
      renderDrawings();
    }

    function v75DrawSingleSmoothStroke(ctx, coords, color, size) {
      if (!coords.length) return;
      ctx.save();
      ctx.strokeStyle = color || '#FFE047';
      ctx.fillStyle = color || '#FFE047';
      ctx.lineWidth = Math.max(1, Number(size) || 3);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (coords.length === 1) {
        ctx.beginPath();
        ctx.arc(coords[0].x, coords[0].y, Math.max(1, (Number(size) || 3) * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(coords[0].x, coords[0].y);
      for (var i = 1; i < coords.length - 1; i++) {
        var midX = (coords[i].x + coords[i + 1].x) * 0.5;
        var midY = (coords[i].y + coords[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(coords[i].x, coords[i].y, midX, midY);
      }
      var lastC = coords[coords.length - 1];
      ctx.lineTo(lastC.x, lastC.y);
      ctx.stroke();
      ctx.restore();
    }

    function v75RenderPencilStrokes(ctx, b) {
      if (activeCtxPaneUid) return;
      var arr = v75PencilState.strokesByScope[v75GetPencilScope()] || [];
      for (var i = 0; i < arr.length; i++) {
        var st = arr[i];
        if (!st || !st.pts || !st.pts.length) continue;
        var coords = [];
        for (var j = 0; j < st.pts.length; j++) {
          var cx = timeToX(st.pts[j].t);
          var cy = priceToY(st.pts[j].p);
          if (cx !== null && cy !== null && isFinite(cx) && isFinite(cy)) {
            coords.push({ x: cx, y: cy });
          }
        }
        v75DrawSingleSmoothStroke(ctx, coords, st.color, st.size);
      }
      if (v75PencilState.curStroke && v75PencilState.curStroke.pts.length) {
        var curCoords = v75PencilState.curStroke.pts.map(function(p) { return { x: p._sx, y: p._sy }; });
        v75DrawSingleSmoothStroke(ctx, curCoords, v75PencilState.curStroke.color, v75PencilState.curStroke.size);
      }
      if (v75PencilState.active && v75PencilState.tool === 'erase' && v75PencilState.erasePt) {
        var ep = v75PencilState.erasePt;
        var r = Math.max(16, v75PencilState.size + 10);
        ctx.save();
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 46, 84, 0.16)';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#FF2E54';
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();
      }
      if (v75PencilState.active && v75PencilState.mouseMode && isFinite(v75PencilState.curX) && isFinite(v75PencilState.curY)) {
        var pmx = v75PencilState.curX, pmy = v75PencilState.curY;
        var pCol = v75PencilState.tool === 'erase' ? '#FF2E54' : (v75PencilState.penDown ? '#00FFAA' : '#00E5FF');
        ctx.save();
        ctx.strokeStyle = pCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pmx - 9, pmy); ctx.lineTo(pmx + 9, pmy);
        ctx.moveTo(pmx, pmy - 9); ctx.lineTo(pmx, pmy + 9);
        ctx.stroke();
        ctx.restore();
        if (typeof window.v90DrawHandPointer === 'function') {
          window.v90DrawHandPointer(ctx, pmx, pmy, pCol, !!v75PencilState.penDown);
        }
      }
    }

    setTimeout(v75SyncPencilUi, 200);
