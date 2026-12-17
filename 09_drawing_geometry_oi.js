/* DSM PRIME v84 — 09: लाइन ड्रॉइंग ज्यामिति, क्रॉसहेयर रेंडर व दाईं ओपन इंटरेस्ट बार */
    /* ================= DRAWING GEOMETRY & HIT-TESTING ================= */
    function isPosEntryLocked(d) {
      if (!d || (d.type !== 'longpos' && d.type !== 'shortpos')) return false;
      return d.entryLocked !== false;
    }

    function getPosRightX(pts) {
      return Math.max(pts[0].x + 44, pts[1].x);
    }

    function getSelectedDrawing() {
      if (!selectedId) return null;
      var list = getDrawings();
      for (var i = 0; i < list.length; i++) if (list[i].id === selectedId) return list[i];
      return null;
    }

    function distPointToSeg(px, py, x1, y1, x2, y2) {
      var dx = x2 - x1, dy = y2 - y1;
      var len2 = dx * dx + dy * dy;
      if (len2 < 0.0001) return Math.hypot(px - x1, py - y1);
      var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function getExtendedSegment(x1, y1, x2, y2, extLeft, extRight, W, H) {
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.hypot(dx, dy);
      if (len < 0.001) return { ax: x1, ay: y1, bx: x2, by: y2 };
      var span = Math.max(W, H) * 2.5;
      var ux = dx / len, uy = dy / len;
      var ax = extLeft ? (x1 - ux * span) : x1;
      var ay = extLeft ? (y1 - uy * span) : y1;
      var bx = extRight ? (x2 + ux * span) : x2;
      var by = extRight ? (y2 + uy * span) : y2;
      return { ax: ax, ay: ay, bx: bx, by: by };
    }

    function getDrawingScreenPts(d) {
      var out = [];
      for (var i = 0; i < d.pts.length; i++) {
        var sx = timeToX(d.pts[i].t);
        var sy = priceToY(d.pts[i].p);
        if (sx === null || sy === null) return null;
        out.push({ x: sx, y: sy });
      }
      return out;
    }

    function hitTestDrawings(mx, my) {
      var list = getDrawings();
      var b = getPlotBounds();

      var sel = getSelectedDrawing();
      if (sel && sel.type !== 'longpos' && sel.type !== 'shortpos') {
        var sPts = getDrawingScreenPts(sel);
        if (sPts) {
          for (var hi = 0; hi < sPts.length; hi++) {
            if (Math.hypot(mx - sPts[hi].x, my - sPts[hi].y) <= 22) {
              return { drawing: sel, part: 'handle', idx: hi };
            }
          }
        }
      }

      var HIT_R = 18;
      for (var i = list.length - 1; i >= 0; i--) {
        var d = list[i];
        var pts = getDrawingScreenPts(d);
        if (!pts) continue;

        if ((d.type === 'longpos' || d.type === 'shortpos') && pts.length >= 3) {
          var leftX = pts[0].x;
          var xEnd = getPosRightX(pts);
          var eY = pts[0].y, tpY = pts[1].y, slY = pts[2].y;
          var minY = Math.min(eY, tpY, slY), maxY = Math.max(eY, tpY, slY);

          /* 1. Highest priority: Right-Side Manual Width Handle ('↔' pill at xEnd, eY + vertical right border) */
          if (Math.hypot(mx - xEnd, my - eY) <= 26) {
            return { drawing: d, part: 'handle', idx: 3 };
          }
          if (Math.abs(mx - xEnd) <= 16 && my >= minY - 10 && my <= maxY + 10) {
            return { drawing: d, part: 'handle', idx: 3 };
          }

          /* 2. Target & Stop Loss edge handles (vertical slide ONLY) */
          if (mx >= leftX - 10 && mx <= xEnd + 10) {
            if (Math.abs(my - tpY) <= 18) return { drawing: d, part: 'handle', idx: 1 };
            if (Math.abs(my - slY) <= 18) return { drawing: d, part: 'handle', idx: 2 };
          }

          /* 3. Entry line: if Entry is LOCKED (default), return 'pos_select' (tap selects, slide NEVER moves entry!)
                If user intentionally unlocked Entry in Settings, allow dragging Entry handle (idx: 0) */
          if (Math.abs(my - eY) <= 15) {
            if (!isPosEntryLocked(d) && mx >= leftX - 16 && mx <= xEnd + 10) {
              return { drawing: d, part: 'handle', idx: 0 };
            }
            return { drawing: d, part: 'pos_select', idx: -1 };
          }

          /* Shaded red/green interior intentionally passes through -> chart scrolls smoothly, position stays locked! */
        } else if (d.type === 'entryline' || d.type === 'limitorder') {
          if (Math.abs(my - pts[0].y) <= 20) return { drawing: d, part: 'body', idx: -1 };
        } else if (d.type === 'hline') {
          if (Math.abs(my - pts[0].y) <= HIT_R) return { drawing: d, part: 'body', idx: -1 };
        } else if (d.type === 'hray') {
          if (mx >= pts[0].x - HIT_R && Math.abs(my - pts[0].y) <= HIT_R) return { drawing: d, part: 'body', idx: -1 };
        } else if (d.type === 'vline') {
          if (Math.abs(mx - pts[0].x) <= HIT_R) return { drawing: d, part: 'body', idx: -1 };
        } else if (d.type === 'cross') {
          if (Math.abs(mx - pts[0].x) <= HIT_R || Math.abs(my - pts[0].y) <= HIT_R) return { drawing: d, part: 'body', idx: -1 };
        } else if (d.type === 'channel' && pts.length >= 3) {
          var eL = !!d.extLeft, eR = !!d.extRight;
          var s1 = getExtendedSegment(pts[0].x, pts[0].y, pts[1].x, pts[1].y, eL, eR, b.plotW, b.plotH);
          var offX = pts[2].x - pts[0].x, offY = pts[2].y - pts[0].y;
          var s2 = getExtendedSegment(pts[0].x + offX, pts[0].y + offY, pts[1].x + offX, pts[1].y + offY, eL, eR, b.plotW, b.plotH);
          var dist1 = distPointToSeg(mx, my, s1.ax, s1.ay, s1.bx, s1.by);
          var dist2 = distPointToSeg(mx, my, s2.ax, s2.ay, s2.bx, s2.by);
          if (Math.min(dist1, dist2) <= HIT_R) return { drawing: d, part: 'body', idx: -1 };
        } else if (pts.length >= 2) {
          var isUserTlHit = (d.type === 'trend' || d.type === 'ray' || d.type === 'ext');
          var endHitPt = (isUserTlHit && pts.length >= 3) ? pts[2] : pts[1];
          var extL = isUserTlHit ? false : !!d.extLeft;
          var extR = isUserTlHit ? false : !!d.extRight;
          var seg = getExtendedSegment(pts[0].x, pts[0].y, endHitPt.x, endHitPt.y, extL, extR, b.plotW, b.plotH);
          if (distPointToSeg(mx, my, seg.ax, seg.ay, seg.bx, seg.by) <= HIT_R) {
            return { drawing: d, part: 'body', idx: -1 };
          }
        }
      }
      return null;
    }

    /* ================= RENDER DRAWINGS + PRECISION CROSSHAIR ("CROCIA") ================= */
    function setLineDashStyle(ctx, style) {
      if (style === 'dashed') ctx.setLineDash([7, 5]);
      else if (style === 'dotted') ctx.setLineDash([2, 4]);
      else ctx.setLineDash([]);
    }

    function drawSingleShape(ctx, d, pts, isSelected, b) {
      if (!pts || !pts.length) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, b.plotW, b.plotH);
      ctx.clip();

      ctx.strokeStyle = d.color || '#FFE047';
      ctx.fillStyle = d.color || '#FFE047';
      ctx.lineWidth = d.width || 2;
      ctx.globalAlpha = (d.opacity != null ? d.opacity : 1);
      setLineDashStyle(ctx, d.style || 'solid');

      var labelX = pts[0].x, labelY = pts[0].y;

      if ((d.type === 'longpos' || d.type === 'shortpos') && pts.length >= 3) {
        var isLongP = d.type === 'longpos';
        var pm = calcPosMetrics(d);
        var xL = pts[0].x;
        var xR = getPosRightX(pts);
        var boxW = Math.max(24, xR - xL);
        var eY = pts[0].y, tpY = pts[1].y, slY = pts[2].y;
        var liveY = priceToY(pm.livePx);

        /* Keep Long/Short box anchored RIGHT ON the exact entry candle (xL),
           and ONLY shift the text pills slightly to the side so running candle movement stays 100% clear! */
        var liveX = candles.length ? timeToX(candles[candles.length - 1].time) : null;
        var prevX = candles.length > 1 ? timeToX(candles[candles.length - 2].time) : null;
        var candleHalfW = (liveX !== null && prevX !== null && Math.abs(liveX - prevX) > 3)
          ? Math.max(7, Math.min(20, Math.abs(liveX - prevX) * 0.58))
          : 10;
        var liveClearR = (liveX !== null) ? (liveX + candleHalfW + 8) : null;

        var safeTxtX = xL + 6;
        if (liveX !== null && liveClearR !== null && liveX >= xL - candleHalfW - 8 && liveX <= xR + 6) {
          if (safeTxtX < liveClearR) safeTxtX = liveClearR;
        }

        /* ================= DYNAMIC LIVE COLOR BOOST ENGINE =================
           Balanced base visibility + Live momentum boost as candle moves up/down inside/outside position! */
        var isProfitNow = pm.pnlUsd >= 0;
        var rawGainPts = isLongP ? (pm.livePx - pm.entry) : (pm.entry - pm.livePx);
        var tpRatio = isProfitNow ? Math.max(0, Math.min(1.35, rawGainPts / Math.max(0.01, pm.rewPts))) : 0;
        var slRatio = !isProfitNow ? Math.max(0, Math.min(1.35, Math.abs(rawGainPts) / Math.max(0.01, pm.riskPts))) : 0;

        /* Subtle live candle movement energy (boosts even on early candle push up/down inside the box) */
        var liveBar = candles.length ? candles[candles.length - 1] : null;
        var barEnergy = 0;
        if (liveBar && pm.entry > 0) {
          var barMoveRatio = Math.abs(liveBar.close - liveBar.open) / Math.max(0.01, pm.riskPts);
          barEnergy = Math.min(0.08, barMoveRatio * 0.09);
        }

        /* Balanced base alpha (rich & clearly visible) + Dynamic Boost on active side */
        var tpFillAlpha = isProfitNow
          ? Math.min(0.46, 0.23 + tpRatio * 0.17 + barEnergy)
          : 0.19;
        var slFillAlpha = !isProfitNow
          ? Math.min(0.48, 0.24 + slRatio * 0.18 + barEnergy)
          : 0.20;

        /* 1. Target Zone (Balanced High-Contrast Emerald + Live Boost Gradient when moving in profit) */
        ctx.setLineDash([]);
        var tpTopY = Math.min(eY, tpY), tpH = Math.abs(tpY - eY);
        ctx.fillStyle = 'rgba(0, 245, 160, ' + tpFillAlpha.toFixed(3) + ')';
        ctx.fillRect(xL, tpTopY, boxW, tpH);

        /* Extra Live Boost Surge Fill between Entry and Live Candle Price when in Profit */
        if (isProfitNow && liveY !== null && isFinite(liveY) && Math.abs(liveY - eY) > 1) {
          var clampedLiveTpY = isLongP ? Math.max(tpY, Math.min(eY, liveY)) : Math.min(tpY, Math.max(eY, liveY));
          var boostTpH = Math.abs(clampedLiveTpY - eY);
          if (boostTpH > 1) {
            var tpGrad = ctx.createLinearGradient(0, eY, 0, clampedLiveTpY);
            var peakTpA = Math.min(0.42, 0.16 + tpRatio * 0.22 + barEnergy);
            tpGrad.addColorStop(0, 'rgba(0, 255, 170, 0.08)');
            tpGrad.addColorStop(1, 'rgba(0, 255, 170, ' + peakTpA.toFixed(3) + ')');
            ctx.fillStyle = tpGrad;
            ctx.fillRect(xL, Math.min(eY, clampedLiveTpY), boxW, boostTpH);
          }
        }

        /* High-Contrast Target Border with Live Glow Boost */
        ctx.save();
        ctx.strokeStyle = isProfitNow ? '#00FFAA' : '#00F5A0';
        ctx.lineWidth = isProfitNow ? (2.0 + Math.min(1.2, tpRatio * 1.1)) : 1.9;

        ctx.beginPath(); ctx.moveTo(xL, tpY); ctx.lineTo(xR, tpY); ctx.stroke();
        ctx.restore();

        /* 2. Stop Loss Zone (Balanced High-Contrast Crimson + Live Boost Gradient when moving toward SL) */
        var slTopY = Math.min(eY, slY), slH = Math.abs(slY - eY);
        ctx.fillStyle = 'rgba(255, 51, 85, ' + slFillAlpha.toFixed(3) + ')';
        ctx.fillRect(xL, slTopY, boxW, slH);

        /* Extra Live Boost Surge Fill between Entry and Live Candle Price when in Loss */
        if (!isProfitNow && liveY !== null && isFinite(liveY) && Math.abs(liveY - eY) > 1) {
          var clampedLiveSlY = isLongP ? Math.min(slY, Math.max(eY, liveY)) : Math.max(slY, Math.min(eY, liveY));
          var boostSlH = Math.abs(clampedLiveSlY - eY);
          if (boostSlH > 1) {
            var slGrad = ctx.createLinearGradient(0, eY, 0, clampedLiveSlY);
            var peakSlA = Math.min(0.44, 0.17 + slRatio * 0.23 + barEnergy);
            slGrad.addColorStop(0, 'rgba(255, 51, 85, 0.08)');
            slGrad.addColorStop(1, 'rgba(255, 51, 85, ' + peakSlA.toFixed(3) + ')');
            ctx.fillStyle = slGrad;
            ctx.fillRect(xL, Math.min(eY, clampedLiveSlY), boxW, boostSlH);
          }
        }

        /* High-Contrast Stop Loss Border with Live Glow Boost */
        ctx.save();
        ctx.strokeStyle = !isProfitNow ? '#FF2E54' : '#FF3355';
        ctx.lineWidth = !isProfitNow ? (2.0 + Math.min(1.2, slRatio * 1.1)) : 1.9;

        ctx.beginPath(); ctx.moveTo(xL, slY); ctx.lineTo(xR, slY); ctx.stroke();
        ctx.restore();

        /* 3. High-Contrast Horizontal Entry Line (Full Chart Width + Solid Crisp Gold Anchor on Box) */
        ctx.strokeStyle = isProfitNow ? 'rgba(0, 255, 170, 0.92)' : 'rgba(255, 51, 85, 0.92)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(0, eY); ctx.lineTo(b.plotW, eY); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#FFE047';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(xL, eY); ctx.lineTo(xR, eY); ctx.stroke();

        /* 4. High-Contrast Target Edge Pill (shifted neatly off running candle) */
        var tpTxt = '⇅ TARGET ' + fmtPrice(pm.tp, currentSym, false) + ' · ' + fmtSignedUsd(pm.tpUsd) + ' (' + fmtSignedInr(pm.tpInr) + ') · 1:' + pm.rr.toFixed(1);
        ctx.font = '900 9.8px ui-monospace, monospace';
        var tpTw = ctx.measureText(tpTxt).width + 12;
        var tpBx = Math.max(4, Math.min(b.plotW - tpTw - 4, safeTxtX));
        var tpBy = isLongP ? (tpY - 19) : (tpY + 4);
        ctx.fillStyle = '#00FFAA';
        ctx.fillRect(tpBx, tpBy, tpTw, 15.5);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;
        ctx.strokeRect(tpBx, tpBy, tpTw, 15.5);
        ctx.fillStyle = '#000000';
        ctx.fillText(tpTxt, tpBx + 6, tpBy + 11.5);

        /* 5. High-Contrast Stop Loss Edge Pill (shifted neatly off running candle) */
        var slTag = (d.trailMoves > 0 ? '⇅ TSL ' : '⇅ SL ');
        var slTxt = slTag + fmtPrice(pm.sl, currentSym, false) + ' · ' + fmtSignedUsd(pm.slUsd) + ' (' + fmtSignedInr(pm.slInr) + ')';
        var slTw = ctx.measureText(slTxt).width + 12;
        var slBx = Math.max(4, Math.min(b.plotW - slTw - 4, safeTxtX));
        var slBy = isLongP ? (slY + 4) : (slY - 19);
        ctx.fillStyle = '#FF3355';
        ctx.fillRect(slBx, slBy, slTw, 15.5);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;
        ctx.strokeRect(slBx, slBy, slTw, 15.5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(slTxt, slBx + 6, slBy + 11.5);

        /* 5b. Real Liquidation Price Dashed Line & Badge on Chart (Futures) */
        if (pm.liqPx && pm.liqPx > 0) {
          var liqY = priceToY(pm.liqPx);
          if (liqY !== null && isFinite(liqY) && liqY >= 8 && liqY <= b.plotH - 8) {
            ctx.save();
            ctx.strokeStyle = '#FF9F1C';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 4]);
            ctx.beginPath(); ctx.moveTo(xL, liqY); ctx.lineTo(b.plotW, liqY); ctx.stroke();
            ctx.setLineDash([]);
            var liqTxt = '⚡ LIQ $' + fmtPrice(pm.liqPx, currentSym, false) + ' (' + (d.leverage || 10) + 'x)';
            ctx.font = '900 9.4px ui-monospace, monospace';
            var lqW = ctx.measureText(liqTxt).width + 10;
            var lqX = Math.max(4, Math.min(b.plotW - lqW - 4, safeTxtX));
            var lqY = Math.max(14, Math.min(b.plotH - 18, liqY - 7.5));
            ctx.fillStyle = '#FF9F1C';
            ctx.fillRect(lqX, lqY, lqW, 15);
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 1;
            ctx.strokeRect(lqX, lqY, lqW, 15);
            ctx.fillStyle = '#000000';
            ctx.fillText(liqTxt, lqX + 5, lqY + 11);
            ctx.restore();
          }
        }

        /* 6. Compact Box Info Pill: cleanly shifted right of the running candle so candle movement is 100% unobstructed! */
        var infoStrip = (isLongP ? 'LONG' : 'SHORT') + ' · ' + d.lots + 'L · ' + fmtInr(pm.mInr) + ' (' + d.leverage + 'x)';
        var isW = ctx.measureText(infoStrip).width + 12;
        var isX = safeTxtX;
        /* If right side inside box is narrow, place pill just outside right or left of candle cleanly */
        if (isX + isW > xR - 16) {
          isX = Math.max(safeTxtX, Math.min(b.plotW - isW - 6, safeTxtX));
        }
        var isY = isLongP ? (eY - 18) : (eY + 3.5);
        ctx.fillStyle = '#000000';
        ctx.fillRect(isX, isY, isW, 15);
        ctx.strokeStyle = '#FFE047';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(isX, isY, isW, 15);
        ctx.fillStyle = '#FFE047';
        ctx.fillText(infoStrip, isX + 6, isY + 11);

        /* 7. Crisp Right-Edge Resize Rail & '↔' Width Pill Handle */
        var minBoxY = Math.min(eY, tpY, slY), maxBoxY = Math.max(eY, tpY, slY);
        var isWidthDragging = (dragState && dragState.kind === 'handle' && dragState.drawing && dragState.drawing.id === d.id && dragState.handleIdx === 3) || (aimMode === 'edit' && selectedId === d.id && editTarget === 3);

        ctx.save();
        ctx.strokeStyle = isWidthDragging ? '#FFE047' : 'rgba(255, 224, 71, 0.85)';
        ctx.lineWidth = isWidthDragging ? 2.4 : 1.5;
        ctx.setLineDash(isWidthDragging ? [] : [4, 3]);
        ctx.beginPath(); ctx.moveTo(xR, minBoxY); ctx.lineTo(xR, maxBoxY); ctx.stroke();
        ctx.setLineDash([]);

        var rwW = 24, rwH = 18;
        var rwX = Math.min(b.plotW - rwW - 2, xR - rwW * 0.5);
        var rwY = eY - rwH * 0.5;
        ctx.fillStyle = isWidthDragging ? '#FFE047' : '#000000';
        ctx.strokeStyle = '#FFE047';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(rwX, rwY, rwW, rwH, 6) : ctx.rect(rwX, rwY, rwW, rwH);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isWidthDragging ? '#000000' : '#FFE047';
        ctx.font = '900 11.5px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('↔', rwX + rwW * 0.5, rwY + rwH * 0.5 + 0.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        if (isWidthDragging) {
          var tfSecW = getTfObj().sec || 300;
          var barCnt = Math.max(1, Math.round((d.pts[1].t - d.pts[0].t) / tfSecW));
          var wLbl = barCnt + ' bars';
          ctx.font = '900 9.5px ui-monospace, monospace';
          var wTw = ctx.measureText(wLbl).width + 10;
          var wBx = Math.max(4, Math.min(b.plotW - wTw - 4, xR - wTw * 0.5));
          var wBy = Math.max(18, rwY - 19);
          ctx.fillStyle = '#FFE047';
          ctx.fillRect(wBx, wBy, wTw, 15);
          ctx.fillStyle = '#000000';
          ctx.fillText(wLbl, wBx + 5, wBy + 11);
        }
        ctx.restore();

        /* TP & SL center vertical handles (keep running candle cleanly unobstructed!) */
        var midX = Math.max(safeTxtX + 10, (xL + xR) * 0.5);
        if (midX > xR - 14) midX = (xL + xR) * 0.5;
        var handles = [
          { x: midX, y: tpY, col: '#00FFAA', filled: false },
          { x: midX, y: slY, col: '#FF3355', filled: false }
        ];
        /* Small unobtrusive entry anchor dot only when Entry is unlocked or candle is clear */
        if (!isPosEntryLocked(d) || liveX === null || Math.abs(xL - liveX) > candleHalfW + 4) {
          handles.unshift({ x: xL, y: eY, col: '#FFE047', filled: isPosEntryLocked(d) });
        }
        for (var ph = 0; ph < handles.length; ph++) {
          ctx.beginPath();
          ctx.arc(handles[ph].x, handles[ph].y, isSelected ? 5.2 : 4, 0, Math.PI * 2);
          ctx.fillStyle = handles[ph].filled ? '#FFE047' : '#000000';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = handles[ph].col;
          ctx.stroke();
        }
        if (d.locked) {
          ctx.font = '900 9.5px -apple-system, sans-serif';
          ctx.fillStyle = '#FFE047';
          ctx.fillText('🔒 LOCKED', safeTxtX, Math.min(eY, tpY, slY) - 22);
        }
        ctx.restore();
        return;
      } else if (d.type === 'entryline') {
        var eyL = pts[0].y;
        ctx.save();
        ctx.strokeStyle = '#FFE047';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 4]);
        ctx.beginPath(); ctx.moveTo(0, eyL); ctx.lineTo(b.plotW, eyL); ctx.stroke();
        ctx.setLineDash([]);
        var eTxt = '📍 MANUAL ENTRY · ' + fmtPrice(d.pts[0].p, currentSym, false);
        ctx.font = '900 9.5px ui-monospace, monospace';
        var eTw = ctx.measureText(eTxt).width + 12;
        var eBx = Math.max(8, Math.min(b.plotW - eTw - 8, 14));
        var eBy = Math.max(18, eyL - 17);
        ctx.fillStyle = '#FFE047';
        ctx.fillRect(eBx, eBy, eTw, 15);
        ctx.fillStyle = '#000000';
        ctx.fillText(eTxt, eBx + 6, eBy + 11);
        ctx.restore();
        ctx.restore();
        return;
      } else if (d.type === 'limitorder') {
        var isLongLim = d.side === 'long';
        var limY = pts[0].y;
        var limCol = isLongLim ? '#00F5A0' : '#FF3355';
        ctx.save();
        /* Main Limit Order Horizontal Line */
        ctx.strokeStyle = limCol;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 4]);
        ctx.beginPath(); ctx.moveTo(0, limY); ctx.lineTo(b.plotW, limY); ctx.stroke();

        /* Subtle preview lines for attached SL & TP */
        if (d.tpPrice && isFinite(d.tpPrice)) {
          var tpLimY = priceToY(d.tpPrice);
          if (tpLimY !== null) {
            ctx.strokeStyle = 'rgba(0, 255, 170, 0.88)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([3, 4]);
            ctx.beginPath(); ctx.moveTo(0, tpLimY); ctx.lineTo(b.plotW, tpLimY); ctx.stroke();
          }
        }
        if (d.slPrice && isFinite(d.slPrice)) {
          var slLimY = priceToY(d.slPrice);
          if (slLimY !== null) {
            ctx.strokeStyle = 'rgba(255, 51, 85, 0.88)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([3, 4]);
            ctx.beginPath(); ctx.moveTo(0, slLimY); ctx.lineTo(b.plotW, slLimY); ctx.stroke();
          }
        }

        /* Crisp Left Tag on Limit Line */
        ctx.setLineDash([]);
        var ordTag = (d.orderType === 'stop' ? 'STOP ' : 'LIMIT ') + (isLongLim ? 'LONG ▲ ' : 'SHORT ▼ ') + fmtPrice(d.pts[0].p, currentSym, false) + ' · ' + d.lots + 'L · ' + fmtInr(d.marginInr);
        ctx.font = '900 9.5px ui-monospace, monospace';
        var oTw = ctx.measureText(ordTag).width + 12;
        var oBx = 10;
        var oBy = Math.max(16, limY - 16);
        ctx.fillStyle = limCol;
        ctx.fillRect(oBx, oBy, oTw, 15);
        ctx.fillStyle = isLongLim ? '#000000' : '#FFFFFF';
        ctx.fillText(ordTag, oBx + 6, oBy + 11);
        ctx.restore();
        ctx.restore();
        return;
      } else if (d.type === 'hline') {
        ctx.beginPath(); ctx.moveTo(0, pts[0].y); ctx.lineTo(b.plotW, pts[0].y); ctx.stroke();
        labelX = b.plotW - 12; labelY = pts[0].y - 8;
      } else if (d.type === 'hray') {
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(b.plotW, pts[0].y); ctx.stroke();
        labelX = pts[0].x + 12; labelY = pts[0].y - 8;
      } else if (d.type === 'vline') {
        ctx.beginPath(); ctx.moveTo(pts[0].x, 0); ctx.lineTo(pts[0].x, b.plotH); ctx.stroke();
        labelX = pts[0].x + 8; labelY = 24;
      } else if (d.type === 'cross') {
        ctx.beginPath(); ctx.moveTo(0, pts[0].y); ctx.lineTo(b.plotW, pts[0].y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pts[0].x, 0); ctx.lineTo(pts[0].x, b.plotH); ctx.stroke();
        labelX = pts[0].x + 10; labelY = pts[0].y - 8;
      } else if (d.type === 'channel' && pts.length >= 2) {
        var eL = !!d.extLeft, eR = !!d.extRight;
        var s1 = getExtendedSegment(pts[0].x, pts[0].y, pts[1].x, pts[1].y, eL, eR, b.plotW, b.plotH);
        ctx.beginPath(); ctx.moveTo(s1.ax, s1.ay); ctx.lineTo(s1.bx, s1.by); ctx.stroke();
        if (pts.length >= 3) {
          var dxC = pts[2].x - pts[0].x, dyC = pts[2].y - pts[0].y;
          var s2 = getExtendedSegment(pts[0].x + dxC, pts[0].y + dyC, pts[1].x + dxC, pts[1].y + dyC, eL, eR, b.plotW, b.plotH);
          ctx.beginPath(); ctx.moveTo(s2.ax, s2.ay); ctx.lineTo(s2.bx, s2.by); ctx.stroke();
          ctx.save();
          ctx.setLineDash([]);
          ctx.globalAlpha = 0.08 * (d.opacity != null ? d.opacity : 1);
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          ctx.lineTo(pts[1].x + dxC, pts[1].y + dyC);
          ctx.lineTo(pts[0].x + dxC, pts[0].y + dyC);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 0.45 * (d.opacity != null ? d.opacity : 1);
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pts[0].x + dxC * 0.5, pts[0].y + dyC * 0.5);
          ctx.lineTo(pts[1].x + dxC * 0.5, pts[1].y + dyC * 0.5);
          ctx.stroke();
          ctx.restore();
        }
        labelX = (pts[0].x + pts[1].x) * 0.5; labelY = (pts[0].y + pts[1].y) * 0.5 - 10;
      } else if (pts.length >= 2) {
        var isUserTlDraw = (d.type === 'trend' || d.type === 'ray' || d.type === 'ext');
        var endDrawPt = (isUserTlDraw && pts.length >= 3) ? pts[2] : pts[1];
        var extL = isUserTlDraw ? false : !!d.extLeft;
        var extR = isUserTlDraw ? false : !!d.extRight;
        var seg = getExtendedSegment(pts[0].x, pts[0].y, endDrawPt.x, endDrawPt.y, extL, extR, b.plotW, b.plotH);
        ctx.beginPath(); ctx.moveTo(seg.ax, seg.ay); ctx.lineTo(seg.bx, seg.by); ctx.stroke();

        labelX = (pts[0].x + pts[1].x) * 0.5;
        labelY = (pts[0].y + pts[1].y) * 0.5 - 10;

        if (d.type === 'angle') {
          var angRad = Math.atan2(-(pts[1].y - pts[0].y), pts[1].x - pts[0].x);
          var angDeg = (angRad * 180 / Math.PI);
          ctx.save();
          ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.globalAlpha = 0.65;
          ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[0].x + 56, pts[0].y); ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(pts[0].x, pts[0].y, 26, 0, -angRad, angRad > 0);
          ctx.stroke();
          ctx.font = '800 10.5px ui-monospace, monospace';
          ctx.globalAlpha = 1;
          ctx.fillText(angDeg.toFixed(1) + '°', pts[0].x + 32, pts[0].y - (angRad >= 0 ? 6 : -12));
          ctx.restore();
        }

        if (d.type === 'info' && d.pts && d.pts.length >= 2) {
          var dp = d.pts[1].p - d.pts[0].p;
          var pct = d.pts[0].p ? (dp / d.pts[0].p) * 100 : 0;
          var bars = Math.round(Math.abs(timeToLogical(d.pts[1].t) - timeToLogical(d.pts[0].t)));
          var infoTxt = (dp >= 0 ? '+' : '') + dp.toFixed(getSymObj().dec) + ' (' + (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%) · ' + bars + ' bars';
          ctx.save();
          ctx.setLineDash([]);
          ctx.globalAlpha = 0.92;
          ctx.font = '800 10px ui-monospace, monospace';
          var tw = ctx.measureText(infoTxt).width + 12;
          var bx = Math.max(6, Math.min(b.plotW - tw - 6, pts[1].x + 8));
          var by = Math.max(20, Math.min(b.plotH - 22, pts[1].y - 12));
          ctx.fillStyle = '#000000';
          ctx.strokeStyle = d.color || '#FFE047';
          ctx.lineWidth = 1;
          ctx.fillRect(bx, by - 11, tw, 18);
          ctx.strokeRect(bx, by - 11, tw, 18);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(infoTxt, bx + 6, by + 1);
          ctx.restore();
        }
      }

      if (d.label || (d.showPrice && (d.type === 'hline' || d.type === 'hray' || d.type === 'cross'))) {
        var txt = (d.label ? d.label : '') + (d.showPrice ? ((d.label ? ' · ' : '') + fmtPrice(d.pts[0].p, currentSym, false)) : '');
        if (txt) {
          ctx.save();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
          ctx.font = '800 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
          var tx = (d.type === 'hline') ? Math.max(8, labelX - ctx.measureText(txt).width) : Math.max(8, Math.min(b.plotW - ctx.measureText(txt).width - 8, labelX));
          var ty = Math.max(16, Math.min(b.plotH - 8, labelY));
          ctx.fillStyle = 'rgba(0,0,0,0.72)';
          ctx.fillRect(tx - 3, ty - 11, ctx.measureText(txt).width + 6, 14);
          ctx.fillStyle = d.color || '#FFE047';
          ctx.fillText(txt, tx, ty);
          ctx.restore();
        }
      }

      if (isSelected) {
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        for (var hi = 0; hi < pts.length; hi++) {
          var isActiveHandle = (aimMode === 'edit' && editTarget === hi);
          ctx.beginPath();
          ctx.arc(pts[hi].x, pts[hi].y, isActiveHandle ? 6 : 4.5, 0, Math.PI * 2);
          ctx.fillStyle = d.locked ? '#FFE047' : (isActiveHandle ? '#FFE047' : '#000000');
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = isActiveHandle ? '#FFFFFF' : (d.color || '#FFE047');
          ctx.stroke();

          if (pts.length > 1) {
            ctx.font = '900 8.5px ui-monospace, monospace';
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText('P' + (hi + 1), pts[hi].x + 8, pts[hi].y - 6);
          }
        }
        if (d.locked) {
          ctx.font = '800 9.5px -apple-system, sans-serif';
          ctx.fillStyle = '#FFE047';
          ctx.fillText('🔒 LOCKED', Math.max(8, pts[0].x - 24), Math.max(16, pts[0].y - 14));
        }
      }

      ctx.restore();
    }

    /* ================= v90 CRISP VECTOR HAND-FINGER MOUSE POINTER (EXACT TIP AT cx, cy · 60FPS) ================= */
    window.v90DrawHandPointer = function(ctx, cx, cy, accentCol, isActive) {
      var col = accentCol || '#00E5FF';
      ctx.save();
      /* 1. Exact pinpoint target dot + halo ring right at (cx, cy) */
      ctx.beginPath();
      ctx.arc(cx, cy, isActive ? 7.5 : 5.2, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = isActive ? 1.8 : 1.35;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      /* 2. Clean pointing-finger hand silhouette positioned directly below-right so fingertip kisses (cx, cy) without blocking candles! */
      ctx.translate(cx, cy + 2);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#030712';
      ctx.lineWidth = 1.65;

      ctx.beginPath();
      /* Index finger pointing straight up to (0, 0) */
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(2.4, 0.2, 2.4, 2.8);
      ctx.lineTo(2.4, 9.2);
      /* Middle finger bump */
      ctx.quadraticCurveTo(4.2, 7.6, 5.8, 9.2);
      ctx.lineTo(5.8, 10.6);
      /* Ring finger bump */
      ctx.quadraticCurveTo(7.4, 9.2, 8.9, 10.7);
      ctx.lineTo(8.9, 12.2);
      /* Pinky bump */
      ctx.quadraticCurveTo(10.4, 11.1, 11.4, 12.6);
      ctx.lineTo(11.4, 16.8);
      /* Palm curve down to wrist */
      ctx.quadraticCurveTo(11.1, 21.4, 6.2, 22.0);
      ctx.lineTo(1.2, 22.0);
      ctx.quadraticCurveTo(-2.4, 21.6, -4.4, 18.2);
      /* Thumb out to left */
      ctx.lineTo(-6.8, 14.3);
      ctx.quadraticCurveTo(-7.8, 12.5, -6.1, 11.6);
      ctx.quadraticCurveTo(-4.7, 11.0, -3.2, 12.6);
      ctx.lineTo(-2.3, 13.8);
      /* Left side of index finger back to tip */
      ctx.lineTo(-2.3, 2.8);
      ctx.quadraticCurveTo(-2.3, 0.2, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Subtle accent cuff stripe on wrist */
      ctx.beginPath();
      ctx.moveTo(-0.5, 19.6);
      ctx.lineTo(7.8, 19.6);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.restore();
    };

    function drawCrosshairOverlay(ctx, b) {
      if (!xh.visible) {
        var inRplCut = (!activeCtxPaneUid && replayState && replayState.active && replayState.phase === 'cut');
        if (!inRplCut) {
          elXhPrice.style.display = 'none';
          elXhTime.style.display = 'none';
        }
        if (elXhPlusBtn) elXhPlusBtn.classList.remove('open');
        if (!loState.open || loTargetPaneUid === activeCtxPaneUid) updateLoXhHoverVisual();
        return;
      }
      var cx = Math.max(4, Math.min(b.plotW - 4, xh.x));
      var cy = Math.max(4, Math.min(b.plotH - 4, xh.y));
      var isInspect = (xh.mode === 'inspect');
      var snapped = !isInspect && !!xh.snapKind;
      var accent = isInspect
        ? '#FFFFFF'
        : (xh.snapKind === 'LOW' ? '#00FFAA' : (xh.snapKind === 'HIGH' ? '#FF3355' : '#FFE047'));
      var lineCol = isInspect
        ? 'rgba(255, 255, 255, 0.90)'
        : (xh.snapKind === 'LOW' ? 'rgba(0, 255, 170, 0.98)' : (xh.snapKind === 'HIGH' ? 'rgba(255, 51, 85, 0.98)' : 'rgba(255, 224, 71, 0.98)'));

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();

      /* Clean 2-line Crosshair — NO circle, crisp intersecting lines */
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 1.35;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(b.plotW, cy);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, b.plotH);
      ctx.stroke();

      /* v90 Automatic Hand-Finger Mouse Pointer right at Crosshair Center (0% lag Canvas Vector) */
      ctx.setLineDash([]);
      ctx.strokeStyle = isInspect ? '#FFE047' : accent;
      ctx.lineWidth = snapped ? 2.1 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy); ctx.lineTo(cx + 9, cy);
      ctx.moveTo(cx, cy - 9); ctx.lineTo(cx, cy + 9);
      ctx.stroke();
      if (typeof window.v90DrawHandPointer === 'function') {
        var _pActive = !!(window.__v90ClickPulseTs && (Date.now() - window.__v90ClickPulseTs) < 180);
        window.v90DrawHandPointer(ctx, cx, cy, isInspect ? '#00E5FF' : accent, _pActive || snapped);
      }

      /* Compact snap pill for LOW / HIGH / MAGNETIC ENTRY */
      if (snapped) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
        ctx.fill();

        var badgeTxt = xh.snapKind === 'ENTRY' ? '🧲 ENTRY' : (xh.snapKind === 'LOW' ? 'LOW' : 'HIGH');
        ctx.font = '900 9px ui-monospace, monospace';
        var bw = ctx.measureText(badgeTxt).width + 10;
        var bh = 15;
        var bx = (cx + 12 + bw < b.plotW - 4) ? (cx + 12) : (cx - 12 - bw);
        var by = xh.snapKind === 'LOW' ? Math.min(b.plotH - bh - 4, cy + 8) : Math.max(4, cy - bh - 8);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 4) : ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.fillText(badgeTxt, bx + 5, by + 10.5);
      }

      /* Brief magnetic flash line when a Long/Short box snaps onto Manual Entry */
      if (magEntryFlash.active && Date.now() < magEntryFlash.until && magEntryFlash.price) {
        var fy = priceToY(magEntryFlash.price);
        if (fy !== null) {
          ctx.strokeStyle = '#FFE047';
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(b.plotW, fy); ctx.stroke();
        }
      }

      ctx.restore();

      var pVal = (xh.snapPrice !== null && isFinite(xh.snapPrice)) ? xh.snapPrice : yToPrice(cy);
      var tVal = xh.snapCandleTime ? xh.snapCandleTime : xToTime(cx);
      elXhPrice.textContent = fmtPrice(pVal, currentSym, false);
      elXhPrice.style.background = isInspect ? '#0B0F19' : accent;
      elXhPrice.style.borderColor = isInspect ? '#FFE047' : '#000000';
      elXhPrice.style.color = isInspect ? '#FFFFFF' : '#000000';
      elXhPrice.style.width = b.axisW + 'px';
      var tagTop = Math.max(14, Math.min(b.plotH - 14, cy));
      elXhPrice.style.top = tagTop + 'px';
      elXhPrice.style.display = 'block';

      if (elXhPlusBtn) {
        if (loState.open) {
          elXhPlusBtn.classList.remove('open');
        } else {
          var safeAxisW = Math.max(activeCtxPaneUid ? 68 : 76, Math.ceil(b.axisW || 74));
          elXhPlusBtn.style.right = (safeAxisW + 18) + 'px';
          elXhPlusBtn.style.top = tagTop + 'px';
          elXhPlusBtn.classList.add('open');
          elXhPlusBtn.classList.toggle('moving', xhIsActivelyMoving);
        }
      }
      if (!loState.open || loTargetPaneUid === activeCtxPaneUid) updateLoXhHoverVisual();

      elXhTime.textContent = fmtIstTime(tVal);
      elXhTime.style.background = isInspect ? '#0B0F19' : accent;
      elXhTime.style.borderColor = isInspect ? '#FFE047' : '#000000';
      elXhTime.style.color = isInspect ? '#FFFFFF' : '#000000';
      elXhTime.style.left = Math.max(46, Math.min(b.plotW - 46, cx)) + 'px';
      elXhTime.style.display = 'block';
    }

    /* ================= RIGHT-SIDE OPEN INTEREST & CHANGE IN OI BARS (80% COLOR CONTRAST) ================= */
    var elOiBtn = document.getElementById('oiBtn');
    var elOiMiniLbl = document.getElementById('oiMiniLbl');
    var elOiQuickPill = document.getElementById('oiQuickPill');
    var elOiModeSwitchBtn = document.getElementById('oiModeSwitchBtn');
    var elOiToggleOffBtn = document.getElementById('oiToggleOffBtn');

    var oiProfileState = {
      enabled: false,
      mode: 'both',       /* 'both' (OI + ΔOI) | 'doi' (Change in OI only) */
      pulsePhase: 0,
      lastDriftTs: 0
    };

    try {
      var sOi = JSON.parse(window.__dsmLS.getItem('dsm_oi_profile_v1') || 'null');
      if (sOi && typeof sOi === 'object') {
        oiProfileState.enabled = !!sOi.enabled;
        if (sOi.mode === 'both' || sOi.mode === 'doi') oiProfileState.mode = sOi.mode;
      }
    } catch (e) {}

    function saveOiProfileState() {
      try {
        window.__dsmLS.setItem('dsm_oi_profile_v1', JSON.stringify({
          enabled: !!oiProfileState.enabled,
          mode: oiProfileState.mode
        }));
      } catch (e) {}
    }

    function syncOiUi() {
      var on = !!oiProfileState.enabled;
      var isDoi = on && oiProfileState.mode === 'doi';
      if (elOiBtn) {
        elOiBtn.classList.toggle('active', false);
        elOiBtn.classList.toggle('oi-on', on && !isDoi);
        elOiBtn.classList.toggle('oi-doi', isDoi);
      }
      if (elOiMiniLbl) {
        elOiMiniLbl.textContent = !on ? 'OI' : (isDoi ? 'ΔOI' : 'OI+Δ');
      }
      if (elOiQuickPill) {
        var b = getPlotBounds();
        elOiQuickPill.style.right = (b.axisW + 8) + 'px';
        elOiQuickPill.classList.toggle('open', on);
        elOiQuickPill.classList.toggle('active-oi', on && !isDoi);
        elOiQuickPill.classList.toggle('active-doi', isDoi);
      }
      if (elOiModeSwitchBtn) {
        elOiModeSwitchBtn.textContent = isDoi ? 'ΔOI ONLY' : 'OI+ΔOI';
        elOiModeSwitchBtn.className = 'oi-qbtn ' + (isDoi ? 'doi' : 'on');
      }
      if (typeof syncSt100Ui === 'function') syncSt100Ui();
    }

    window.setOiBarsEnabled = function(flag, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      oiProfileState.enabled = !!flag;
      saveOiProfileState();
      syncOiUi();
      renderDrawings();
      showSmartToast(oiProfileState.enabled
        ? ('📊 Right-Side OI Bars ON (' + (oiProfileState.mode === 'doi' ? 'केवल ΔOI' : 'OI + ΔOI') + ' · 80% कॉन्ट्रास्ट)')
        : '📊 Right-Side OI Bars OFF');
    };

    /* Tap OI Icon: OFF -> ON (OI+ΔOI), Tap again -> OFF (or switch mode cleanly) */
    window.toggleOiProfileMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!oiProfileState.enabled) {
        oiProfileState.enabled = true;
        saveOiProfileState();
        syncOiUi();
        renderDrawings();
        showSmartToast('📊 Right-Side OI + ΔOI Bars ON (80% कॉन्ट्रास्ट)');
      } else {
        oiProfileState.enabled = false;
        saveOiProfileState();
        syncOiUi();
        renderDrawings();
        showSmartToast('📊 Right-Side OI Bars OFF');
      }
    };

    /* Toggle between Combined (OI + ΔOI) and Pure Change in OI (ΔOI) */
    window.cycleOiDisplayMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      oiProfileState.enabled = true;
      oiProfileState.mode = (oiProfileState.mode === 'both') ? 'doi' : 'both';
      saveOiProfileState();
      syncOiUi();
      renderDrawings();
      showSmartToast(oiProfileState.mode === 'doi' ? '⚡ मोड: केवल Change in OI (ΔOI)' : '📊 मोड: OI + Change in OI (ΔOI)');
    };

    function fmtCompactOiUsd(v) {
      var n = Math.abs(Number(v || 0));
      var sign = Number(v || 0) < 0 ? '-' : (Number(v || 0) > 0 ? '+' : '');
      if (n >= 1e6) return sign + '$' + (n / 1e6).toFixed(2) + 'M';
      if (n >= 1e3) return sign + '$' + (n / 1e3).toFixed(0) + 'K';
      return sign + '$' + Math.round(n);
    }

    function fmtCompactOiRaw(v) {
      var n = Math.abs(Number(v || 0));
      var sign = Number(v || 0) < 0 ? '-' : (Number(v || 0) > 0 ? '+' : '');
      if (n >= 1e6) return sign + (n / 1e6).toFixed(2) + 'M';
      if (n >= 1e3) return sign + (n / 1e3).toFixed(1) + 'K';
      return sign + Math.round(n);
    }

    /* Gently breathe live Change in OI as market moves so addition (+) & unwinding (-) stay dynamic */
    function getStrikeContractPair(grp, K) {
      if (!grp) return null;
      var cObj = grp.calls ? grp.calls[K] : (grp.byStrike && grp.byStrike[K] ? grp.byStrike[K].call : null);
      var pObj = grp.puts  ? grp.puts[K]  : (grp.byStrike && grp.byStrike[K] ? grp.byStrike[K].put  : null);
      if (!cObj && !pObj) return null;
      return { call: cObj || null, put: pObj || null };
    }

    function stepLiveOiDrift() {
      if (!oiProfileState.enabled) return;
      var now = Date.now();
      if (now - oiProfileState.lastDriftTs < 1200) return;
      oiProfileState.lastDriftTs = now;
      oiProfileState.pulsePhase = (oiProfileState.pulsePhase + 1) % 360;

      var und = currentSym.indexOf('ETH') !== -1 ? 'ETH' : 'BTC';
      if (!optState.expiries.length || optState.underlying !== und) {
        var syn = buildSyntheticDeltaChain(und);
        optState.underlying = und;
        optState.expiries = syn.expiries;
        optState.contractsByExp = syn.map;
        optState.selectedExp = syn.expiries[0].code;
      }
      var grp = optState.contractsByExp[optState.selectedExp];
      if (!grp || !grp.strikes.length) return;
      var spot = getLiveUnderlyingSpot(und);
      for (var i = 0; i < grp.strikes.length; i++) {
        var K = grp.strikes[i];
        var pair = getStrikeContractPair(grp, K);
        if (!pair) continue;
        var wave = Math.sin(oiProfileState.pulsePhase * 0.25 + i * 0.7);
        if (pair.call) {
          var dC = Math.round(wave * (Math.abs(K - spot) < spot * 0.025 ? 38000 : 14000));
          pair.call.chgOiUsd = (pair.call.chgOiUsd || 0) + dC;
          pair.call.oiUsd = Math.max(12000, (pair.call.oiUsd || 150000) + dC);
        }
        if (pair.put) {
          var dP = Math.round(-wave * (Math.abs(K - spot) < spot * 0.025 ? 42000 : 15000));
          pair.put.chgOiUsd = (pair.put.chgOiUsd || 0) + dP;
          pair.put.oiUsd = Math.max(12000, (pair.put.oiUsd || 150000) + dP);
        }
      }
    }

    /* Draw Right-Side Horizontal OI & Change in OI Bars at 80% Color Contrast */
    function drawRightSideOiBars(ctx, b) {
      if (!oiProfileState.enabled) return;

      var und = currentSym.indexOf('ETH') !== -1 ? 'ETH' : 'BTC';
      if (getSymObj().isOpt && optState.activeContract && optState.activeContract.und) {
        und = optState.activeContract.und;
      }
      if (!optState.expiries.length || optState.underlying !== und) {
        var syn = buildSyntheticDeltaChain(und);
        optState.underlying = und;
        optState.expiries = syn.expiries;
        optState.contractsByExp = syn.map;
        optState.selectedExp = syn.expiries[0].code;
      }
      var grp = optState.contractsByExp[optState.selectedExp];
      if (!grp || !grp.strikes.length) return;

      var yTopVis = yToPrice(10);
      var yBotVis = yToPrice(b.plotH - 10);
      var pHi = isFinite(yTopVis) ? Math.max(yTopVis, yBotVis) : Infinity;
      var pLo = isFinite(yBotVis) ? Math.min(yTopVis, yBotVis) : -Infinity;

      var visibleRows = [];
      var maxMag = 1;
      var maxCallOi = -1, maxPutOi = -1;
      var maxCallStrike = null, maxPutStrike = null;
      var totalCallOi = 0, totalPutOi = 0, totalCallChg = 0, totalPutChg = 0;

      for (var i = 0; i < grp.strikes.length; i++) {
        var K = grp.strikes[i];
        var pair = getStrikeContractPair(grp, K);
        if (!pair) continue;
        var cOi = pair.call ? Math.max(0, Number(pair.call.oiUsd || 0)) : 0;
        var pOi = pair.put  ? Math.max(0, Number(pair.put.oiUsd || 0))  : 0;
        var cChg = pair.call ? Number(pair.call.chgOiUsd || 0) : 0;
        var pChg = pair.put  ? Number(pair.put.chgOiUsd || 0)  : 0;

        totalCallOi += cOi; totalPutOi += pOi;
        totalCallChg += cChg; totalPutChg += pChg;
        if (cOi > maxCallOi) { maxCallOi = cOi; maxCallStrike = K; }
        if (pOi > maxPutOi)  { maxPutOi = pOi;  maxPutStrike = K; }

        if (K >= pLo && K <= pHi) {
          var sy = priceToY(K);
          if (sy !== null && isFinite(sy) && sy >= 14 && sy <= b.plotH - 14) {
            var magC = oiProfileState.mode === 'doi' ? Math.abs(cChg) : cOi;
            var magP = oiProfileState.mode === 'doi' ? Math.abs(pChg) : pOi;
            if (magC > maxMag) maxMag = magC;
            if (magP > maxMag) maxMag = magP;
            visibleRows.push({
              strike: K, y: sy,
              cOi: cOi, pOi: pOi, cChg: cChg, pChg: pChg,
              magC: magC, magP: magP
            });
          }
        }
      }

      if (!visibleRows.length) return;

      /* Compute clean bar thickness based on average strike spacing */
      var avgGap = 28;
      if (visibleRows.length >= 2) {
        var sumG = 0, cntG = 0;
        for (var g = 1; g < visibleRows.length; g++) {
          var gd = Math.abs(visibleRows[g].y - visibleRows[g - 1].y);
          if (gd > 6 && gd < 120) { sumG += gd; cntG++; }
        }
        if (cntG > 0) avgGap = sumG / cntG;
      }
      var maxBarSpan = Math.min(138, Math.max(48, b.plotW * 0.20));
      var rightEdgeX = b.plotW; /* Bars originate right at the Price Axis (Right Side) moving inward left */

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, b.plotW, b.plotH);
      ctx.clip();

      for (var r = 0; r < visibleRows.length; r++) {
        var row = visibleRows[r];
        var isDoiMode = oiProfileState.mode === 'doi';
        var barH = isDoiMode
          ? Math.max(7, Math.min(18, avgGap * 0.62))
          : Math.max(9, Math.min(22, avgGap * 0.72));

        /* Primary bar length: in 'both' mode uses OI; in 'doi' mode uses |Change in OI| */
        var ratioC = Math.max(0.06, Math.min(1, row.magC / maxMag));
        var ratioP = Math.max(0.06, Math.min(1, row.magP / maxMag));
        var wC = ratioC * maxBarSpan;
        var wP = ratioP * maxBarSpan;

        /* Unwinding / Negative Change scaling: shrinks slightly when OI decreases (-) */
        var cUnwinding = row.cChg < 0;
        var pUnwinding = row.pChg < 0;
        if (!isDoiMode && cUnwinding) wC = Math.max(8, wC * 0.84);
        if (!isDoiMode && pUnwinding) wP = Math.max(8, wP * 0.84);

        if (isDoiMode) {
          var halfH = Math.max(4, barH * 0.48);
          /* Call ΔOI top half (Red 80% contrast) */
          if (Math.abs(row.cChg) > 100) {
            var xStartC = rightEdgeX - wC;
            ctx.fillStyle = cUnwinding ? 'rgba(255, 51, 85, 0.48)' : 'rgba(255, 51, 85, 0.80)';
            ctx.fillRect(xStartC, row.y - halfH, wC, halfH);
            if (cUnwinding) {
              ctx.save();
              ctx.strokeStyle = '#FFE047';
              ctx.lineWidth = 1.2;
              ctx.setLineDash([3, 2]);
              ctx.strokeRect(xStartC, row.y - halfH, wC, halfH);
              ctx.restore();
            }
          }
          /* Put ΔOI bottom half (Green 80% contrast) */
          if (Math.abs(row.pChg) > 100) {
            var xStartP = rightEdgeX - wP;
            ctx.fillStyle = pUnwinding ? 'rgba(0, 245, 160, 0.48)' : 'rgba(0, 245, 160, 0.80)';
            ctx.fillRect(xStartP, row.y + 0.5, wP, halfH);
            if (pUnwinding) {
              ctx.save();
              ctx.strokeStyle = '#00F0FF';
              ctx.lineWidth = 1.2;
              ctx.setLineDash([3, 2]);
              ctx.strokeRect(xStartP, row.y + 0.5, wP, halfH);
              ctx.restore();
            }
          }
          /* Clean mode: zero numbers beside ΔOI bars */
        } else {
          /* Combined Mode ('both'): Call OI (Red 80%) & Put OI (Green 80%) + Live ΔOI pill */
          var cIsMax = (row.strike === maxCallStrike);
          var pIsMax = (row.strike === maxPutStrike);

          /* Draw Call OI bar (Red 80% contrast) */
          var xC = rightEdgeX - wC;
          ctx.fillStyle = 'rgba(255, 51, 85, 0.80)';
          ctx.fillRect(xC, row.y - barH * 0.52, wC, barH * 0.50);
          if (cIsMax || cUnwinding) {
            ctx.save();
            ctx.strokeStyle = cIsMax ? '#FFE047' : '#FFB3C1';
            ctx.lineWidth = cIsMax ? 1.5 : 1.1;
            if (cUnwinding) ctx.setLineDash([3, 2]);
            ctx.strokeRect(xC, row.y - barH * 0.52, wC, barH * 0.50);
            ctx.restore();
          }

          /* Draw Put OI bar (Green 80% contrast) */
          var xP = rightEdgeX - wP;
          ctx.fillStyle = 'rgba(0, 245, 160, 0.80)';
          ctx.fillRect(xP, row.y + 0.5, wP, barH * 0.50);
          if (pIsMax || pUnwinding) {
            ctx.save();
            ctx.strokeStyle = pIsMax ? '#FFE047' : '#99F6E4';
            ctx.lineWidth = pIsMax ? 1.5 : 1.1;
            if (pUnwinding) ctx.setLineDash([3, 2]);
            ctx.strokeRect(xP, row.y + 0.5, wP, barH * 0.50);
            ctx.restore();
          }

          /* Clean mode: zero numbers beside OI bars */
        }
      }

      /* Top-Right Compact PCR & Mode Summary Tag inside Plot */
      var pcr = totalCallOi > 0 ? (totalPutOi / totalCallOi) : 1;
      var pcrTxt = (oiProfileState.mode === 'doi' ? 'ΔOI ' : 'OI ') + und + ' · PCR ' + pcr.toFixed(2);
      ctx.font = '900 8.8px ui-monospace, monospace';
      var pw = ctx.measureText(pcrTxt).width + 10;
      var pxBox = Math.max(8, rightEdgeX - pw - 6);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(pxBox, 36, pw, 15);
      ctx.strokeStyle = oiProfileState.mode === 'doi' ? '#FFE047' : '#00FFAA';
      ctx.lineWidth = 1;
      ctx.strokeRect(pxBox, 36, pw, 15);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(pcrTxt, pxBox + 5, 46.5);

      ctx.restore();
    }

    function hasActiveCanvasOverlays() {
      if (!lwChart) return true;
      var list = getDrawings();
      if (list && list.length > 0) return true;
      if (aimMode || xh.visible) return true;
      if (typeof v75HasPencilContent === 'function' && v75HasPencilContent()) return true;
      if (oiProfileState && oiProfileState.enabled) return true;
      if (typeof brokerState !== 'undefined' && brokerState.connected && brokerState.showOnChart && brokerState.positions && brokerState.positions.length > 0) return true;
      if (replayState && replayState.active) return true;
      if (!activeCtxPaneUid && typeof isMainRenkoMode === 'function' && isMainRenkoMode()) return true;
      if (activeCtxPaneUid) {
        var epOv = getExtraPaneByUid(activeCtxPaneUid);
        if (epOv && epOv.chartType === 'renko') return true;
      }
      return false;
    }

    function scheduleMainRender() {
      if (mainRenderRaf) return;
      mainRenderRaf = requestAnimationFrame(function() {
        mainRenderRaf = 0;
        updateLiveOverlay();
        renderDrawings();
      });
    }

    function renderDrawings() {
      if (!hasActiveCanvasOverlays()) {
        if (elDrawCanvas._hasPaint) {
          drawCtx.setTransform(1, 0, 0, 1, 0, 0);
          drawCtx.clearRect(0, 0, elDrawCanvas.width, elDrawCanvas.height);
          elDrawCanvas._hasPaint = false;
        }
        updatePosDock();
        renderPendingLimitDocks();
        return;
      }
      var b = getPlotBounds();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var targetW = Math.floor(b.w * dpr), targetH = Math.floor(b.h * dpr);
      if (elDrawCanvas.width !== targetW || elDrawCanvas.height !== targetH) {
        elDrawCanvas.width = targetW;
        elDrawCanvas.height = targetH;
      }
      drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawCtx.clearRect(0, 0, b.w, b.h);
      elDrawCanvas._hasPaint = true;

      /* Draw subtle live Supertrend(10, 2) band when active position uses ST 10,2 */
      var actP = getActivePosition();
      if (false && actP && actP.strategy === 'st102' && candles.length >= 12) {
        if (supertrendCache.length !== candles.length) computeSupertrend10_2();
        drawCtx.save();
        drawCtx.beginPath(); drawCtx.rect(0, 0, b.plotW, b.plotH); drawCtx.clip();
        drawCtx.lineWidth = 2.2;
        for (var si = 1; si < supertrendCache.length; si++) {
          var a = supertrendCache[si - 1], cSt = supertrendCache[si];
          if (a.dir !== cSt.dir) continue;
          var sx1 = timeToX(a.time), sy1 = priceToY(a.val);
          var sx2 = timeToX(cSt.time), sy2 = priceToY(cSt.val);
          if (sx1 === null || sy1 === null || sx2 === null || sy2 === null) continue;
          drawCtx.strokeStyle = cSt.dir === 1 ? '#00FFAA' : '#FF3355';
          drawCtx.beginPath(); drawCtx.moveTo(sx1, sy1); drawCtx.lineTo(sx2, sy2); drawCtx.stroke();
        }
        drawCtx.restore();
      }

      var list = getDrawings();
      for (var i = 0; i < list.length; i++) {
        var d = list[i];
        var pts = getDrawingScreenPts(d);
        if (!pts) continue;
        drawSingleShape(drawCtx, d, pts, d.id === selectedId, b);
      }

      if (aimMode === 'place' && activeToolId && xh.visible) {
        if (activeToolId === 'longpos' || activeToolId === 'shortpos') {
          var pSide = activeToolId === 'longpos' ? 'long' : 'short';
          var pEntT = xh.snapCandleTime ? xh.snapCandleTime : xToTime(xh.x);
          var pEntP = (xh.snapPrice !== null && isFinite(xh.snapPrice)) ? xh.snapPrice : yToPrice(xh.y);
          var pSltp = computeSmartSlTp(pSide, pEntP, pEntT, posCfg.strategy || 'candle');
          var pCalc = calcLotsFor(pEntP, posCfg.marginInr, posCfg.leverage, currentSym);
          var tfS = getTfObj().sec || 300;
          var mockPos = {
            type: activeToolId,
            side: pSide,
            pts: [{ t: pEntT, p: pEntP }, { t: pEntT + tfS * 20, p: pSltp.tp }, { t: pEntT, p: pSltp.sl }],
            lots: pCalc.lots, marginInr: pCalc.marginInr, marginUsd: pCalc.marginUsd,
            leverage: pCalc.leverage, contractSize: getSymObj().contractSize,
            strategy: posCfg.strategy || 'candle', trailMoves: 0, locked: false
          };
          var mPts = getDrawingScreenPts(mockPos);
          if (mPts) drawSingleShape(drawCtx, mockPos, mPts, true, b);
        } else {
        var curRawPt = {
          t: xh.snapCandleTime ? xh.snapCandleTime : xToTime(xh.x),
          p: (xh.snapPrice !== null && isFinite(xh.snapPrice)) ? xh.snapPrice : yToPrice(xh.y)
        };
        var isTlTool = (activeToolId === 'trend' || activeToolId === 'ray' || activeToolId === 'ext');
        var tempPtsData = draftPoints.concat([curRawPt]);
        if (isTlTool && draftPoints.length >= 2 && typeof dsmProjectPointOnTrendRay === 'function') {
          tempPtsData[2] = dsmProjectPointOnTrendRay(draftPoints[0], draftPoints[1], curRawPt);
        }
        var previewPts = [];
        for (var pi = 0; pi < tempPtsData.length; pi++) {
          var px = timeToX(tempPtsData[pi].t), py = priceToY(tempPtsData[pi].p);
          if (px !== null && py !== null) previewPts.push({ x: px, y: py });
        }
        var draftColor = '#FFE047';
        if (isTlTool && tempPtsData.length >= 2 && typeof dsmClassifyTrendline === 'function') {
          draftColor = dsmClassifyTrendline(tempPtsData[0], tempPtsData[1]).color;
        }
        var draftObj = {
          type: activeToolId,
          pts: tempPtsData,
          color: draftColor,
          width: 2.2,
          style: 'solid',
          opacity: 0.96
        };
        drawSingleShape(drawCtx, draftObj, previewPts, true, b);
        if (isTlTool && previewPts.length >= 2) {
          for (var dpi = 0; dpi < previewPts.length; dpi++) {
            drawCtx.save();
            drawCtx.fillStyle = '#000000';
            drawCtx.strokeStyle = (dpi === 1) ? '#00FFAA' : '#FFE047';
            drawCtx.lineWidth = 2.2;
            drawCtx.beginPath();
            drawCtx.arc(previewPts[dpi].x, previewPts[dpi].y, (dpi === 1 ? 6 : 5), 0, Math.PI * 2);
            drawCtx.fill();
            drawCtx.stroke();
            drawCtx.restore();
          }
        }
        }
      }

      if (typeof drawRenkoProjectionOverlay === 'function') drawRenkoProjectionOverlay(drawCtx, b);
      if (typeof drawSupertrend100_1Overlay === 'function') drawSupertrend100_1Overlay(drawCtx, b);
      drawRightSideOiBars(drawCtx, b);
      if (typeof drawBrokerLiveOverlay === 'function') drawBrokerLiveOverlay(drawCtx, b);
      if (typeof drawDsmAiTrendlineOverlay === 'function') drawDsmAiTrendlineOverlay(drawCtx, b);
      if (typeof drawSmartTrendlinesAndMeasureOverlay === 'function') drawSmartTrendlinesAndMeasureOverlay(drawCtx, b);
      if (typeof drawV59BrainOverlay === 'function') drawV59BrainOverlay(drawCtx, b);
      if (typeof drawReplayAutoBotOverlay === 'function') drawReplayAutoBotOverlay(drawCtx, b);
      drawReplayCutOverlay(drawCtx, b);
      if (typeof v75RenderPencilStrokes === 'function') v75RenderPencilStrokes(drawCtx, b);
      drawCrosshairOverlay(drawCtx, b);
      updatePosDock();
      renderPendingLimitDocks();
      if (selectedId && !aimMode && selTargetPaneUid === activeCtxPaneUid && elFloatBar.classList.contains('open')) positionFloatBar();
    }

