/* DSM PRIME v84 — 23: स्मार्ट ट्रेंडलाइन, मैनुअल माप ड्रैग, 1-क्लिक साफ़ व रीप्ले बैंक */
    /* ================= v47 DSM AI TRENDLINE BREAKOUT & PRE-MEASURED TARGET/SL ENGINE =================
       - Connects last 2 confirmed Swing Highs -> Extended Upper Resistance Trendline
       - Connects last 2 confirmed Swing Lows  -> Extended Lower Support Trendline
       - Pre-measures BOTH sides' Target (measured swing height) & Stop Loss BEFORE breakout
       - On confirmed breakout of either line -> fires Long or Short with exact measured TP & SL!
       - Stores live geometry in `dsmAiTrendlineState` so Chart Canvas draws both trendlines + pre-measured TP/SL! */
    var dsmAiTrendlineState = {
      symId: '',
      barTime: 0,
      upper: null,   /* { i1, t1, p1, i2, t2, p2, slope, curY, prevY } */
      lower: null,   /* { i1, t1, p1, i2, t2, p2, slope, curY, prevY } */
      swingH: 0,
      longPlan: null,  /* { entry, tp, sl } */
      shortPlan: null, /* { entry, tp, sl } */
      breakout: null   /* { side, entry, tp, sl, levelKey, reason } */
    };

    function dsmAiBuildTrendlinePlan(bars, idx, symId, saveForChart) {
      if (!bars || idx < 6 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var isRnk = !!c.isRenko;
      var startI = Math.max(1, idx - 80);
      var endI = idx - 1;
      var highs = [];
      var lows = [];

      if (isRnk) {
        /* DEDICATED RENKO BODY-REVERSAL PIVOTS (100% Wick-Immune — Exact Body Corners!)
           - Swing High = Last GREEN brick right before a RED reversal brick -> exact body top `max(open, close)`
           - Swing Low  = Last RED brick right before a GREEN reversal brick -> exact body bottom `min(open, close)` */
        for (var i = startI; i <= endI; i++) {
          var b = bars[i];
          var nxt = bars[i + 1];
          if (!b || !nxt || b.isLiveForming || nxt.isLiveForming) continue;
          var bG = b.close > b.open;
          var bR = b.close < b.open;
          var nG = nxt.close > nxt.open;
          var nR = nxt.close < nxt.open;
          if (bG && nR) {
            highs.push({ i: i, t: b.time, p: Math.max(b.open, b.close) });
          } else if (bR && nG) {
            lows.push({ i: i, t: b.time, p: Math.min(b.open, b.close) });
          }
        }
      } else {
        /* Standard Candlestick 2-Bar Swing Pivots */
        for (var j = Math.max(2, startI); j <= idx - 2; j++) {
          var bc = bars[j];
          if (!bc) continue;
          if (bc.high >= bars[j - 1].high && bc.high >= bars[j - 2].high && bc.high >= bars[j + 1].high && bc.high >= bars[j + 2].high) {
            if (!highs.length || (j - highs[highs.length - 1].i) >= 3) highs.push({ i: j, t: bc.time, p: bc.high });
            else if (bc.high > highs[highs.length - 1].p) highs[highs.length - 1] = { i: j, t: bc.time, p: bc.high };
          }
          if (bc.low <= bars[j - 1].low && bc.low <= bars[j - 2].low && bc.low <= bars[j + 1].low && bc.low <= bars[j + 2].low) {
            if (!lows.length || (j - lows[lows.length - 1].i) >= 3) lows.push({ i: j, t: bc.time, p: bc.low });
            else if (bc.low < lows[lows.length - 1].p) lows[lows.length - 1] = { i: j, t: bc.time, p: bc.low };
          }
        }
      }

      /* Build Clean Upper Resistance Trendline (prefer last 2 descending/flat swing highs; fallback to last 2) */
      var upper = null;
      if (highs.length >= 2) {
        var uh2 = highs[highs.length - 1];
        var uh1 = highs[highs.length - 2];
        for (var hk = highs.length - 2; hk >= Math.max(0, highs.length - 5); hk--) {
          if (uh2.p <= highs[hk].p * 1.004 && (uh2.i - highs[hk].i) >= 2) {
            uh1 = highs[hk];
            break;
          }
        }
        var spH = uh2.i - uh1.i;
        if (spH >= 2 && (idx - uh2.i) <= 45) {
          var slH = (uh2.p - uh1.p) / spH;
          upper = {
            i1: uh1.i, t1: uh1.t, p1: uh1.p,
            i2: uh2.i, t2: uh2.t, p2: uh2.p,
            slope: slH,
            curY: uh2.p + slH * (idx - uh2.i),
            prevY: uh2.p + slH * (idx - 1 - uh2.i)
          };
        }
      }

      /* Build Clean Lower Support Trendline (prefer last 2 ascending/flat swing lows; fallback to last 2) */
      var lower = null;
      if (lows.length >= 2) {
        var ll2 = lows[lows.length - 1];
        var ll1 = lows[lows.length - 2];
        for (var lk = lows.length - 2; lk >= Math.max(0, lows.length - 5); lk--) {
          if (ll2.p >= lows[lk].p * 0.996 && (ll2.i - lows[lk].i) >= 2) {
            ll1 = lows[lk];
            break;
          }
        }
        var spL = ll2.i - ll1.i;
        if (spL >= 2 && (idx - ll2.i) <= 45) {
          var slL = (ll2.p - ll1.p) / spL;
          lower = {
            i1: ll1.i, t1: ll1.t, p1: ll1.p,
            i2: ll2.i, t2: ll2.t, p2: ll2.p,
            slope: slL,
            curY: ll2.p + slL * (idx - ll2.i),
            prevY: ll2.p + slL * (idx - 1 - ll2.i)
          };
        }
      }

      if (!upper && !lower) return null;

      /* Pre-Measure Swing Height (Distance between Upper & Lower Trendlines -> Exact Measured Target!) */
      var minH = Math.max(buf * 2.5, c.close * 0.006);
      var maxH = c.close * 0.065;
      var rawH = 0;
      if (upper && lower) {
        rawH = Math.abs(Math.max(upper.p1, upper.p2) - Math.min(lower.p1, lower.p2));
      } else {
        var wHi = -Infinity, wLo = Infinity;
        for (var k = Math.max(0, idx - 24); k <= idx; k++) {
          var bHi = isRnk ? Math.max(bars[k].open, bars[k].close) : bars[k].high;
          var bLo = isRnk ? Math.min(bars[k].open, bars[k].close) : bars[k].low;
          if (bHi > wHi) wHi = bHi;
          if (bLo < wLo) wLo = bLo;
        }
        rawH = wHi - wLo;
      }
      var swingH = Math.max(minH, Math.min(maxH, rawH));

      /* Pre-Measure BOTH Sides (TP & SL) BEFORE Breakout! */
      var cBodyLo = isRnk ? Math.min(c.open, c.close) : c.low;
      var cBodyHi = isRnk ? Math.max(c.open, c.close) : c.high;
      var p1BodyLo = isRnk ? Math.min(p1.open, p1.close) : p1.low;
      var p1BodyHi = isRnk ? Math.max(p1.open, p1.close) : p1.high;

      var longPlan = null;
      if (upper && isFinite(upper.curY) && upper.curY > 0) {
        var lEnt = Number(upper.curY.toFixed(dec));
        var lSlBase = lower ? Math.min(lower.curY, cBodyLo, p1BodyLo) : Math.min(cBodyLo, p1BodyLo);
        var lRisk = Math.max(buf * 1.5, Math.min(swingH * 0.65, Math.abs(lEnt - lSlBase) + buf * 0.4));
        longPlan = {
          entry: lEnt,
          tp: Number((lEnt + swingH).toFixed(dec)),
          sl: Number(Math.max(0.1, lEnt - lRisk).toFixed(dec)),
          risk: lRisk
        };
      }

      var shortPlan = null;
      if (lower && isFinite(lower.curY) && lower.curY > 0) {
        var sEnt = Number(lower.curY.toFixed(dec));
        var sSlBase = upper ? Math.max(upper.curY, cBodyHi, p1BodyHi) : Math.max(cBodyHi, p1BodyHi);
        var sRisk = Math.max(buf * 1.5, Math.min(swingH * 0.65, Math.abs(sSlBase - sEnt) + buf * 0.4));
        shortPlan = {
          entry: sEnt,
          tp: Number(Math.max(0.1, sEnt - swingH).toFixed(dec)),
          sl: Number((sEnt + sRisk).toFixed(dec)),
          risk: sRisk
        };
      }

      /* Detect Confirmed Breakout on Closed Brick */
      var breakout = null;
      if (upper && longPlan && c.close > c.open && c.close > upper.curY && p1.close <= upper.prevY) {
        var entL = Number(c.close.toFixed(dec));
        var slL2 = Number(Math.min(longPlan.sl, Math.min(cBodyLo, p1BodyLo) - buf * 0.3).toFixed(dec));
        var tpL2 = Number((entL + swingH).toFixed(dec));
        breakout = {
          stratId: 'dsmautobot',
          side: 'long',
          isStFlip: false,
          pureStLoop: false,
          entry: entL,
          exactSl: slL2,
          exactTp: tpL2,
          levelKey: Math.round(upper.curY),
          reason: '📐 डीएसएम एआई · ऊपरी ट्रेंडलाइन ब्रेकआउट LONG · नापा TP ' + tpL2 + ' · SL ' + slL2
        };
      } else if (lower && shortPlan && c.close < c.open && c.close < lower.curY && p1.close >= lower.prevY) {
        var entS = Number(c.close.toFixed(dec));
        var slS2 = Number(Math.max(shortPlan.sl, Math.max(cBodyHi, p1BodyHi) + buf * 0.3).toFixed(dec));
        var tpS2 = Number(Math.max(0.1, entS - swingH).toFixed(dec));
        breakout = {
          stratId: 'dsmautobot',
          side: 'short',
          isStFlip: false,
          pureStLoop: false,
          entry: entS,
          exactSl: slS2,
          exactTp: tpS2,
          levelKey: Math.round(lower.curY),
          reason: '📐 डीएसएम एआई · निचली ट्रेंडलाइन ब्रेकडाउन SHORT · नापा TP ' + tpS2 + ' · SL ' + slS2
        };
      }

      var plan = {
        symId: symId,
        barTime: c.time,
        upper: upper,
        lower: lower,
        swingH: swingH,
        longPlan: longPlan,
        shortPlan: shortPlan,
        breakout: breakout
      };
      if (saveForChart) dsmAiTrendlineState = plan;
      return plan;
    }


    /* ================= v49 SMART TRENDLINE (SUPPORT / RESISTANCE / INTERSECTION PATTERN) + MEASURE TOOLS + TOP DOCK TOGGLE ================= */
    var topDockVisible = true;
    try {
      var savedTopVis = window.__dsmLS.getItem('dsm_top_dock_vis_v49');
      if (savedTopVis === '0') topDockVisible = false;
    } catch (e) {}

    function applyTopDockVisibility() {
      var wrap = document.getElementById('dsmTopDockWrap');
      var btn = document.getElementById('dsmTopVisBtn');
      if (wrap) wrap.classList.toggle('hidden-dock', !topDockVisible);
      if (btn) {
        btn.classList.toggle('active', topDockVisible);
        btn.textContent = topDockVisible ? '👁' : '👁‍🗨';
        btn.title = topDockVisible ? 'ऊपर की तीनों पट्टियों को छुपाएँ (पारदर्शी)' : 'ऊपर की तीनों पट्टियों को दिखाएँ';
      }
    }

    window.toggleTopDockVisibility = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      topDockVisible = !topDockVisible;
      try { window.__dsmLS.setItem('dsm_top_dock_vis_v49', topDockVisible ? '1' : '0'); } catch (e) {}
      applyTopDockVisibility();
      showSmartToast(topDockVisible ? '👁 ऊपर की पट्टियां दिख रही हैं' : '👁‍🗨 ऊपर की पट्टियां छुपाई गईं');
    };
    setTimeout(applyTopDockVisibility, 120);

    function dsmFindSnapLowHighNear(sx, sy, preferSide) {
      if (!candles || !candles.length) return null;
      var tRaw = xToTime(sx);
      var lgFloat = timeToLogical(tRaw);
      var centerIdx = Math.round(lgFloat);
      var bestIdx = -1, bestHorz = Infinity;
      for (var k = centerIdx - 2; k <= centerIdx + 2; k++) {
        if (k < 0 || k >= candles.length) continue;
        var cxTry = timeToX(candles[k].time);
        if (cxTry === null) continue;
        var hd = Math.abs(cxTry - sx);
        if (hd < bestHorz) { bestHorz = hd; bestIdx = k; }
      }
      if (bestIdx >= 0 && bestHorz <= 48) {
        var c = candles[bestIdx];
        var cx = timeToX(c.time);
        var yH = priceToY(c.high);
        var yL = priceToY(c.low);
        if (cx !== null && yH !== null && yL !== null) {
          var dH = Math.abs(sy - yH);
          var dL = Math.abs(sy - yL);
          if (preferSide === 'high' && dH <= 110) return { x: cx, y: yH, t: c.time, p: c.high, kind: 'HIGH' };
          if (preferSide === 'low'  && dL <= 110) return { x: cx, y: yL, t: c.time, p: c.low,  kind: 'LOW'  };
          if (dL <= dH && dL <= 110) return { x: cx, y: yL, t: c.time, p: c.low,  kind: 'LOW'  };
          if (dH <= 110) return { x: cx, y: yH, t: c.time, p: c.high, kind: 'HIGH' };
        }
      }
      return null;
    }

    function dsmClassifyTrendline(pA, pB) {
      if (!pA || !pB) return { kind: 'support', color: '#00FFAA', label: 'सपोर्ट' };
      /* Sort left-to-right by time so slope is always consistent */
      var leftP = (pA.t <= pB.t) ? pA : pB;
      var rightP = (pA.t <= pB.t) ? pB : pA;

      /* Check candle position: is the line drawn ABOVE candles (Resistance) or BELOW candles (Support)? */
      var aboveVotes = 0, belowVotes = 0;
      if (candles && candles.length >= 2) {
        var idx1 = dsmFindNearestCandleIdxByTime(leftP.t);
        var idx2 = dsmFindNearestCandleIdxByTime(rightP.t);
        if (idx1 >= 0 && candles[idx1]) {
          var c1 = candles[idx1];
          var mid1 = (c1.high + c1.low) * 0.5;
          if (leftP.p >= mid1) aboveVotes++; else belowVotes++;
        }
        if (idx2 >= 0 && candles[idx2]) {
          var c2 = candles[idx2];
          var mid2 = (c2.high + c2.low) * 0.5;
          if (rightP.p >= mid2) aboveVotes++; else belowVotes++;
        }
      }

      /* Rule 1: Both points ABOVE candles -> ALWAYS RED RESISTANCE (even if flat or slightly rising!) */
      if (aboveVotes >= 2) {
        return { kind: 'resistance', color: '#FF3355', label: 'रेजिस्टेंस' };
      }
      /* Rule 2: Both points BELOW candles -> ALWAYS GREEN SUPPORT (even if flat or slightly falling!) */
      if (belowVotes >= 2) {
        return { kind: 'support', color: '#00FFAA', label: 'सपोर्ट' };
      }
      /* Rule 3: Mixed / open space -> decide cleanly by left-to-right slope */
      var dy = rightP.p - leftP.p;
      if (dy < 0) {
        return { kind: 'resistance', color: '#FF3355', label: 'रेजिस्टेंस' };
      }
      return { kind: 'support', color: '#00FFAA', label: 'सपोर्ट' };
    }

    function dsmFindNearestCandleIdxByTime(tSec) {
      if (!candles || !candles.length) return -1;
      var best = 0, bestD = Infinity;
      for (var i = 0; i < candles.length; i++) {
        var d = Math.abs(candles[i].time - tSec);
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    }

    var v60MeasSlPreset = { btc: 200, eth: 50 };
    try {
      var _svSl = JSON.parse(window.__dsmLS.getItem('dsm_v60_meas_sl_v1') || 'null');
      if (_svSl && typeof _svSl === 'object') {
        if (_svSl.btc === 200 || _svSl.btc === 400) v60MeasSlPreset.btc = _svSl.btc;
        if (_svSl.eth === 40 || _svSl.eth === 50 || _svSl.eth === 60) v60MeasSlPreset.eth = _svSl.eth;
      }
    } catch (e) {}

    window.v60CycleMeasureSlPreset = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var isEth = (String(currentSym || '').indexOf('ETH') !== -1);
      if (isEth) {
        v60MeasSlPreset.eth = (v60MeasSlPreset.eth === 40) ? 50 : (v60MeasSlPreset.eth === 50 ? 60 : 40);
      } else {
        v60MeasSlPreset.btc = (v60MeasSlPreset.btc === 200) ? 400 : 200;
      }
      try { window.__dsmLS.setItem('dsm_v60_meas_sl_v1', JSON.stringify(v60MeasSlPreset)); } catch (e) {}
      var lbl = document.getElementById('v60MeasSlLbl');
      if (lbl) lbl.textContent = v60MeasSlPreset.btc + '/' + v60MeasSlPreset.eth;
      showSmartToast('📏 नाप SL: बीटीसी ' + v60MeasSlPreset.btc + ' पॉइंट · ईटीएच ' + v60MeasSlPreset.eth + ' पॉइंट');
    };

    function dsmComputeAutoMeasureSl(isLong, candleIdx, entryPx) {
      var prevIdx = Math.max(0, candleIdx - 1);
      var prevB = (candles && candles[prevIdx]) ? candles[prevIdx] : null;
      var dec = getSymObj().dec || 1;
      var isEth = (String(currentSym || '').indexOf('ETH') !== -1);
      var slOffset = isEth ? (v60MeasSlPreset.eth || 50) : (v60MeasSlPreset.btc || 200);
      if (prevB) {
        if (isLong) return Number(Math.max(0.1, prevB.low - slOffset).toFixed(dec));
        return Number((prevB.high + slOffset).toFixed(dec));
      }
      return Number((isLong ? Math.max(0.1, entryPx - slOffset) : (entryPx + slOffset)).toFixed(dec));
    }

    function createManualMeasurePosition(toolId, pt) {
      var isLong = (toolId === 'mlong');
      var dec = getSymObj().dec || 1;
      var cIdx = dsmFindNearestCandleIdxByTime(pt.t);
      var cBar = (cIdx >= 0 && candles[cIdx]) ? candles[cIdx] : null;
      var entPx = cBar ? Number(cBar.close.toFixed(dec)) : Number(pt.p.toFixed(dec));
      var entTime = cBar ? cBar.time : pt.t;
      var slPx = dsmComputeAutoMeasureSl(isLong, cIdx >= 0 ? cIdx : 0, entPx);
      var riskPts = Math.max(1, Math.abs(entPx - slPx));
      var tpDist = Math.max(200, Math.min(400, riskPts * 2.0));
      var tpPx = Number((isLong ? (entPx + tpDist) : Math.max(0.1, entPx - tpDist)).toFixed(dec));

      var newM = {
        id: 'M' + Date.now() + Math.floor(Math.random() * 999),
        type: toolId,
        pts: [
          { t: entTime, p: entPx },
          { t: entTime, p: slPx },
          { t: entTime, p: tpPx }
        ],
        spanBars: 24,
        color: isLong ? '#00FFAA' : '#FF3355',
        width: 2,
        style: 'solid',
        opacity: 1,
        locked: false,
        slCustom: false,
        tpCustom: false
      };
      getDrawings().push(newM);
      saveDrawings();
      return newM;
    }

    function dsmAnalyzeInsideTrendlines(l1, l2) {
      if (!candles || candles.length < 4 || !l1 || !l2 || !l1.d || !l2.d) return null;
      var tStart = Math.min(l1.d.pts[0].t, l2.d.pts[0].t);
      var iStart = dsmFindNearestCandleIdxByTime(tStart);
      if (iStart < 0) iStart = Math.max(0, candles.length - 30);

      function linePriceAt(dObj, tVal) {
        var a = dObj.pts[0], b2 = dObj.pts[1];
        if (!a || !b2 || b2.t === a.t) return a ? a.p : 0;
        return a.p + ((b2.p - a.p) / (b2.t - a.t)) * (tVal - a.t);
      }

      var total = 0, greens = 0, reds = 0;
      var firstGap = null, lastGap = null;
      for (var i = iStart; i < candles.length; i++) {
        var c = candles[i];
        if (!c) continue;
        var p1 = linePriceAt(l1.d, c.time);
        var p2 = linePriceAt(l2.d, c.time);
        var hiL = Math.max(p1, p2);
        var loL = Math.min(p1, p2);
        var gap = hiL - loL;
        if (firstGap === null) firstGap = gap;
        lastGap = gap;
        /* Count candles whose body/mid sits inside the two trendlines */
        var midC = (c.open + c.close) * 0.5;
        if (midC <= hiL * 1.002 && midC >= loL * 0.998) {
          total++;
          if (c.close >= c.open) greens++;
          else reds++;
        }
      }
      var pressure = (greens > reds) ? 'खरीदार हावी' : (reds > greens ? 'विक्रेता हावी' : 'बराबर दबाव');
      var squeeze = (firstGap !== null && lastGap !== null && lastGap < firstGap * 0.85) ? 'सिमटाव (ब्रेकआउट तैयारी)' : 'खुली चाल';
      return { total: total, greens: greens, reds: reds, pressure: pressure, squeeze: squeeze };
    }

    function dsmDetectTrendlineIntersectionPattern(linesList, b) {
      if (!linesList || linesList.length < 2) return null;
      var supLine = null, resLine = null;
      for (var i = 0; i < linesList.length; i++) {
        var it = linesList[i];
        if (!it.s1 || !it.s2) continue;
        if (it.meta.kind === 'support' && !supLine) supLine = it;
        else if (it.meta.kind === 'resistance' && !resLine) resLine = it;
      }
      var l1 = resLine || linesList[linesList.length - 2];
      var l2 = supLine || linesList[linesList.length - 1];
      if (!l1 || !l2 || !l1.s1 || !l1.s2 || !l2.s1 || !l2.s2) return null;

      var inside = dsmAnalyzeInsideTrendlines(l1, l2);
      var x1 = l1.s1.x, y1 = l1.s1.y, x2 = l1.s2.x, y2 = l1.s2.y;
      var x3 = l2.s1.x, y3 = l2.s1.y, x4 = l2.s2.x, y4 = l2.s2.y;
      var denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);

      var s1Slope = (x2 - x1) !== 0 ? ((y2 - y1) / (x2 - x1)) : 0;
      var s2Slope = (x4 - x3) !== 0 ? ((y4 - y3) / (x4 - x3)) : 0;
      if (Math.abs(denom) < 1e-4 || Math.abs(s1Slope - s2Slope) < 0.035) {
        return {
          x: Math.min(b.plotW - 150, Math.max(14, (Math.max(x2, x4) + b.plotW) * 0.45)),
          y: Math.min(b.plotH - 44, Math.max(26, (Math.min(y2, y4) + Math.max(y2, y4)) * 0.5)),
          patternName: 'पैरालल चैनल',
          inside: inside
        };
      }

      var ix = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / denom;
      var iy = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / denom;

      var minStartX = Math.min(x1, x3);
      if (!isFinite(ix) || !isFinite(iy) || ix < minStartX - 10 || ix > b.plotW + 260) return null;

      var resFalling = (y2 - y1) > 0.04 * Math.max(1, Math.abs(x2 - x1));
      var supRising  = (y4 - y3) < -0.04 * Math.max(1, Math.abs(x4 - x3));
      var resFlat    = Math.abs(y2 - y1) <= 0.04 * Math.max(1, Math.abs(x2 - x1));
      var supFlat    = Math.abs(y4 - y3) <= 0.04 * Math.max(1, Math.abs(x4 - x3));

      var patName = 'ट्रेंडलाइन मीटिंग पैटर्न';
      if (resFalling && supRising) patName = 'सिमेट्रिकल ट्रायंगल';
      else if (resFlat && supRising) patName = 'असेंडिंग ट्रायंगल';
      else if (resFalling && supFlat) patName = 'डिसेंडिंग ट्रायंगल';
      else if (!resFalling && !resFlat && supRising) patName = 'राइजिंग वेज';
      else if (resFalling && !supRising && !supFlat) patName = 'फॉलिंग वेज';

      return {
        x: Math.max(10, Math.min(b.plotW - 180, ix)),
        y: Math.max(26, Math.min(b.plotH - 44, iy)),
        patternName: patName,
        inside: inside
      };
    }

    /* ================= INTERACTIVE FREE DRAG ENGINE FOR MANUAL MEASURE LONG/SHORT (NEVER STUCK!) ================= */
    var measDrag = { active: false, d: null, part: null, origSpan: 24, startX: 0 };

    function getMeasureBoxRect(d, b) {
      if (!d || (d.type !== 'mlong' && d.type !== 'mshort') || !d.pts || !d.pts.length) return null;
      var isML = (d.type === 'mlong');
      var entP = Number(d.pts[0].p);
      var slP  = (d.pts[1] && isFinite(d.pts[1].p)) ? Number(d.pts[1].p) : (isML ? entP - 200 : entP + 200);
      var tpP  = (d.pts[2] && isFinite(d.pts[2].p)) ? Number(d.pts[2].p) : (isML ? entP + 300 : Math.max(0.1, entP - 300));
      var xL = timeToX(d.pts[0].t);
      if (xL === null) xL = Math.max(14, b.plotW * 0.42);
      var xR = Math.min(b.plotW - 8, Math.max(xL + 84, xL + (d.spanBars || 24) * 8));
      var yE = priceToY(entP);
      var yT = priceToY(tpP);
      var yS = priceToY(slP);
      if (yE === null || yT === null || yS === null) return null;
      return { xL: xL, xR: xR, yE: yE, yT: yT, yS: yS, entP: entP, slP: slP, tpP: tpP, isML: isML };
    }

    function hitTestMeasureHandle(px, py) {
      var b = getPlotBounds();
      var list = getDrawings();
      for (var i = list.length - 1; i >= 0; i--) {
        var d = list[i];
        if (!d || (d.type !== 'mlong' && d.type !== 'mshort') || d.locked) continue;
        var r = getMeasureBoxRect(d, b);
        if (!r) continue;
        if (px < r.xL - 16 || px > r.xR + 18) continue;
        /* Priority: TP handle, SL handle, Right-edge width handle, Entry/Move handle */
        if (Math.abs(py - r.yT) <= 16) return { d: d, part: 'tp', r: r };
        if (Math.abs(py - r.yS) <= 16) return { d: d, part: 'sl', r: r };
        if (Math.abs(px - r.xR) <= 16 && py >= Math.min(r.yT, r.yS) - 10 && py <= Math.max(r.yT, r.yS) + 10) return { d: d, part: 'width', r: r };
        if (Math.abs(py - r.yE) <= 18) return { d: d, part: 'entry', r: r };
      }
      return null;
    }

    (function bindMeasureDragEvents() {
      if (!elStage || elStage.__v53MeasBound) return;
      elStage.__v53MeasBound = true;

      function getStagePt(ev) {
        var rect = elStage.getBoundingClientRect();
        var src = (ev.touches && ev.touches[0]) ? ev.touches[0] : ev;
        return { x: src.clientX - rect.left, y: src.clientY - rect.top };
      }

      function onMeasDown(ev) {
        if (aimMode || (typeof isUiElement === 'function' && isUiElement(ev.target))) return;
        var pt = getStagePt(ev);
        var hit = hitTestMeasureHandle(pt.x, pt.y);
        if (!hit) return;
        ev.preventDefault();
        ev.stopPropagation();
        selectedId = hit.d.id;
        measDrag = {
          active: true,
          moved: false,
          d: hit.d,
          part: hit.part,
          origSpan: hit.d.spanBars || 24,
          startX: pt.x,
          startY: pt.y,
          origPts: JSON.parse(JSON.stringify(hit.d.pts))
        };
        setChartInteractive(false);
        renderDrawings();
      }

      function onMeasMove(ev) {
        if (!measDrag.active || !measDrag.d) return;
        ev.preventDefault();
        ev.stopPropagation();
        var pt = getStagePt(ev);
        var dist = Math.hypot(pt.x - measDrag.startX, pt.y - measDrag.startY);
        /* 6px deadzone: tapping/selecting NEVER causes a sudden jump/flee! */
        if (!measDrag.moved && dist < 6) return;
        measDrag.moved = true;

        var d = measDrag.d;
        var isML = (d.type === 'mlong');
        var dec = getSymObj().dec || 1;
        var origP0 = measDrag.origPts[0];
        var origX0 = timeToX(origP0.t);
        var origY0 = priceToY(origP0.p);
        var dx = pt.x - measDrag.startX;
        var dy = pt.y - measDrag.startY;
        var adjX = (origX0 !== null ? origX0 : pt.x) + dx;
        var adjY = (origY0 !== null ? origY0 : pt.y) + dy;
        var newP = yToPrice(adjY);
        var newT = xToTime(adjX);

        if (measDrag.part === 'entry') {
          var cIdx = dsmFindNearestCandleIdxByTime(newT);
          var cBar = (cIdx >= 0 && candles[cIdx]) ? candles[cIdx] : null;
          var cx = cBar ? timeToX(cBar.time) : null;
          var cyClose = cBar ? priceToY(cBar.close) : null;
          if (cBar && cx !== null && cyClose !== null && Math.abs(adjX - cx) <= 24 && Math.abs(adjY - cyClose) <= 24) {
            d.pts[0].t = cBar.time;
            d.pts[0].p = Number(cBar.close.toFixed(dec));
            if (!d.slCustom) {
              d.pts[1].t = cBar.time;
              d.pts[1].p = dsmComputeAutoMeasureSl(isML, cIdx, d.pts[0].p);
            }
          } else {
            var deltaP = newP - measDrag.origPts[0].p;
            d.pts[0].t = newT;
            d.pts[0].p = Number(newP.toFixed(dec));
            if (!d.slCustom) d.pts[1].p = Number((measDrag.origPts[1].p + deltaP).toFixed(dec));
            if (!d.tpCustom) d.pts[2].p = Number((measDrag.origPts[2].p + deltaP).toFixed(dec));
          }
          d.pts[1].t = d.pts[0].t;
          d.pts[2].t = d.pts[0].t;
        } else if (measDrag.part === 'tp') {
          d.tpCustom = true;
          var tpY = (priceToY(measDrag.origPts[2].p) !== null ? priceToY(measDrag.origPts[2].p) : pt.y) + dy;
          /* Short Target snaps to hovered candle LOW; Long Target snaps to hovered candle HIGH */
          var tpIdx = dsmFindNearestCandleIdxByTime(xToTime(pt.x));
          var tpBar = (tpIdx >= 0 && candles[tpIdx]) ? candles[tpIdx] : null;
          if (tpBar) {
            var targetEdgePx = isML ? tpBar.high : tpBar.low;
            var targetEdgeY = priceToY(targetEdgePx);
            if (targetEdgeY !== null && Math.abs(tpY - targetEdgeY) <= 36) {
              d.pts[2].p = Number(targetEdgePx.toFixed(dec));
            } else {
              d.pts[2].p = Number(yToPrice(tpY).toFixed(dec));
            }
          } else {
            d.pts[2].p = Number(yToPrice(tpY).toFixed(dec));
          }
        } else if (measDrag.part === 'sl') {
          /* Red Stop-Loss moves 100% freely — NEVER stuck to candle wicks */
          d.slCustom = true;
          var slY = (priceToY(measDrag.origPts[1].p) !== null ? priceToY(measDrag.origPts[1].p) : pt.y) + dy;
          d.pts[1].p = Number(Math.max(0.1, yToPrice(slY)).toFixed(dec));
        } else if (measDrag.part === 'width') {
          d.spanBars = Math.max(8, Math.min(90, Math.round(measDrag.origSpan + dx / 8)));
        }
        renderDrawings();
      }

      function onMeasUp(ev) {
        if (!measDrag.active) return;
        ev.preventDefault();
        ev.stopPropagation();
        var didMove = !!measDrag.moved;
        measDrag.active = false;
        measDrag.moved = false;
        measDrag.d = null;
        measDrag.part = null;
        if (didMove) saveDrawings();
        setChartInteractive(true);
        renderDrawings();
        positionFloatBar(true);
      }

      elStage.addEventListener('touchstart', onMeasDown, { passive: false, capture: true });
      elStage.addEventListener('touchmove', onMeasMove, { passive: false, capture: true });
      elStage.addEventListener('touchend', onMeasUp, { passive: false, capture: true });
      elStage.addEventListener('mousedown', onMeasDown, true);
      window.addEventListener('mousemove', onMeasMove, true);
      window.addEventListener('mouseup', onMeasUp, true);
    })();


    /* ================= v52 1-CLICK CLEAR ALL DRAWINGS + 3-POINT EXACT-STOP TRENDLINE CONTROLLER ================= */
    window.clearAllDrawingsInstant = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      drawingsBySym[getDrawingScopeKey()] = [];
      if (typeof v75ClearPencilSilent === 'function') v75ClearPencilSilent();
      draftPoints = [];
      selectedId = null;
      aimMode = null;
      activeToolId = null;
      xh.visible = false;
      xh.snapKind = null;
      xh.snapCandleTime = null;
      xh.snapPrice = null;
      if (elFloatBar) elFloatBar.classList.remove('open');
      if (typeof closeDrawSettings === 'function') closeDrawSettings();
      if (typeof updateAimUi === 'function') updateAimUi();
      saveDrawings();
      setChartInteractive(true);
      renderDrawings();
      if (typeof updatePosDock === 'function') updatePosDock();
      showSmartToast('🗑 चार्ट की सभी ड्रॉइंग और ट्रेंडलाइन साफ हो गईं');
    };

    function dsmProjectPointOnTrendRay(p0, p1, pRaw) {
      if (!p0 || !p1 || !pRaw) return pRaw || p1;
      var dt = p1.t - p0.t;
      if (Math.abs(dt) < 1) {
        return { t: p0.t, p: pRaw.p };
      }
      var slope = (p1.p - p0.p) / dt;
      /* Clamp 3rd point so it never flips behind p0, stops EXACTLY where user placed/dragged it! */
      var targetT = pRaw.t;
      if (dt > 0 && targetT < p1.t) targetT = p1.t;
      if (dt < 0 && targetT > p1.t) targetT = p1.t;
      var dec = (getSymObj().dec || 1);
      return {
        t: Math.round(targetT),
        p: Number((p0.p + slope * (targetT - p0.t)).toFixed(dec))
      };
    }

    var tlDragV51 = { active: false, d: null, ptIdx: -1 };

    function dsmSnapTrendlinePoint(sx, sy, otherPt) {
      if (!candles || !candles.length) return { t: xToTime(sx), p: yToPrice(sy), snapped: false };
      var prefer = null;
      if (otherPt) {
        var oIdx = dsmFindNearestCandleIdxByTime(otherPt.t);
        if (oIdx >= 0 && candles[oIdx]) {
          var oc = candles[oIdx];
          prefer = (otherPt.p >= (oc.high + oc.low) * 0.5) ? 'high' : 'low';
        }
      }
      var sn = dsmFindSnapLowHighNear(sx, sy, prefer);
      if (sn && Math.abs(sy - sn.y) <= 42) {
        return { t: sn.t, p: sn.p, snapped: true, kind: sn.kind };
      }
      return { t: xToTime(sx), p: yToPrice(sy), snapped: false, kind: null };
    }

    function hitTestTrendlinePointV51(px, py) {
      var list = getDrawings();
      for (var i = list.length - 1; i >= 0; i--) {
        var d = list[i];
        if (!d || (d.type !== 'trend' && d.type !== 'ray' && d.type !== 'ext') || d.locked || !d.pts || d.pts.length < 2) continue;
        /* Priority 1: 3rd End-Length Handle (pts[2]) */
        if (d.pts.length >= 3) {
          var x3 = timeToX(d.pts[2].t), y3 = priceToY(d.pts[2].p);
          if (x3 !== null && y3 !== null && Math.hypot(px - x3, py - y3) <= 22) return { d: d, ptIdx: 2 };
        }
        /* Priority 2: Middle 2nd Support/Resistance Handle (pts[1]) */
        var x2 = timeToX(d.pts[1].t), y2 = priceToY(d.pts[1].p);
        if (x2 !== null && y2 !== null && Math.hypot(px - x2, py - y2) <= 22) return { d: d, ptIdx: 1 };
        /* Priority 3: Start Handle (pts[0]) */
        var x1 = timeToX(d.pts[0].t), y1 = priceToY(d.pts[0].p);
        if (x1 !== null && y1 !== null && Math.hypot(px - x1, py - y1) <= 22) return { d: d, ptIdx: 0 };
      }
      return null;
    }

    (function bindTrendlineMidSnapV51() {
      if (!elStage || elStage.__v51TlBound) return;
      elStage.__v51TlBound = true;

      function getPt(ev) {
        var rect = elStage.getBoundingClientRect();
        var src = (ev.touches && ev.touches[0]) ? ev.touches[0] : ev;
        return { x: src.clientX - rect.left, y: src.clientY - rect.top };
      }

      function onTlDown(ev) {
        if (aimMode || (typeof measDrag !== 'undefined' && measDrag.active) || (typeof isUiElement === 'function' && isUiElement(ev.target))) return;
        var pt = getPt(ev);
        var hit = hitTestTrendlinePointV51(pt.x, pt.y);
        if (!hit) return;
        ev.preventDefault();
        ev.stopPropagation();
        selectedId = hit.d.id;
        var pObj = hit.d.pts[hit.ptIdx] || hit.d.pts[0];
        var hx = timeToX(pObj.t);
        var hy = priceToY(pObj.p);
        if (hx === null || !isFinite(hx)) hx = pt.x;
        if (hy === null || !isFinite(hy)) hy = pt.y;
        tlDragV51 = {
          active: true, d: hit.d, ptIdx: hit.ptIdx,
          startX: pt.x, startY: pt.y, lastX: pt.x, lastY: pt.y, lastTime: Date.now(),
          curX: hx, curY: hy, moved: false
        };
        setChartInteractive(false);
        xh.mode = 'draw';
        xh.rawX = xh.x = hx;
        xh.rawY = xh.y = hy;
        xh.snapKind = null;
        xh.visible = true;
        if (typeof window.v90ScheduleDraw === 'function') window.v90ScheduleDraw();
        else renderDrawings();
      }

      function onTlMove(ev) {
        if (!tlDragV51.active || !tlDragV51.d) return;
        ev.preventDefault();
        ev.stopPropagation();
        var pt = getPt(ev);
        if (Math.hypot(pt.x - tlDragV51.startX, pt.y - tlDragV51.startY) >= 7) tlDragV51.moved = true;
        var nowT = Date.now();
        var ad = (typeof calcAdaptiveDelta === 'function')
          ? calcAdaptiveDelta(pt.x - tlDragV51.lastX, pt.y - tlDragV51.lastY, nowT - tlDragV51.lastTime)
          : { dx: pt.x - tlDragV51.lastX, dy: pt.y - tlDragV51.lastY };
        tlDragV51.lastX = pt.x;
        tlDragV51.lastY = pt.y;
        tlDragV51.lastTime = nowT;
        var bTl = getPlotBounds();
        tlDragV51.curX = Math.max(6, Math.min(bTl.plotW - 6, tlDragV51.curX + ad.dx));
        tlDragV51.curY = Math.max(8, Math.min(bTl.plotH - 8, tlDragV51.curY + ad.dy));
        var d = tlDragV51.d;
        var tx = tlDragV51.curX, ty = tlDragV51.curY;
        if (tlDragV51.ptIdx === 2) {
          var sn3 = dsmSnapTrendlinePoint(tx, ty, d.pts[1]);
          if (sn3 && sn3.snapped) {
            d.pts[2] = { t: sn3.t, p: sn3.p };
            xh.snapKind = sn3.kind || null;
          } else {
            var rawEnd = { t: xToTime(tx), p: yToPrice(ty) };
            d.pts[2] = dsmProjectPointOnTrendRay(d.pts[0], d.pts[1], rawEnd);
            xh.snapKind = null;
          }
        } else {
          var otherIdx = (tlDragV51.ptIdx === 0) ? 1 : 0;
          var snapped = dsmSnapTrendlinePoint(tx, ty, d.pts[otherIdx]);
          d.pts[tlDragV51.ptIdx].t = snapped.t;
          d.pts[tlDragV51.ptIdx].p = snapped.p;
          xh.snapKind = snapped.snapped ? (snapped.kind || null) : null;
          if (d.pts.length >= 3) {
            d.pts[2] = dsmProjectPointOnTrendRay(d.pts[0], d.pts[1], d.pts[2]);
          }
        }
        var cls = dsmClassifyTrendline(d.pts[0], d.pts[1]);
        d.color = cls.color;
        var np = d.pts[tlDragV51.ptIdx];
        var nx = timeToX(np.t), ny = priceToY(np.p);
        xh.rawX = xh.x = (nx !== null && isFinite(nx)) ? nx : tx;
        xh.rawY = xh.y = (ny !== null && isFinite(ny)) ? ny : ty;
        xh.visible = true;
        if (typeof window.v90ScheduleDraw === 'function') window.v90ScheduleDraw();
        else renderDrawings();
      }

      function onTlUp(ev) {
        if (!tlDragV51.active) return;
        ev.preventDefault();
        ev.stopPropagation();
        var wasMoved = tlDragV51.moved;
        var ptIdxHit = tlDragV51.ptIdx;
        tlDragV51.active = false;
        tlDragV51.d = null;
        tlDragV51.ptIdx = -1;
        /* v90: Quick tap on any existing trendline point opens full Empty-Space Hand-Mouse Trackpad control! */
        if (!wasMoved && typeof enterEditCrosshairFor === 'function') {
          enterEditCrosshairFor(ptIdxHit);
          return;
        }
        xh.visible = false;
        xh.snapKind = null;
        saveDrawings();
        setChartInteractive(true);
        renderDrawings();
        positionFloatBar(true);
      }

      elStage.addEventListener('touchstart', onTlDown, { passive: false, capture: true });
      elStage.addEventListener('touchmove', onTlMove, { passive: false, capture: true });
      elStage.addEventListener('touchend', onTlUp, { passive: false, capture: true });
      elStage.addEventListener('mousedown', onTlDown, true);
      window.addEventListener('mousemove', onTlMove, true);
      window.addEventListener('mouseup', onTlUp, true);
    })();

    function drawSmartTrendlinesAndMeasureOverlay(ctx, b) {
      var list = getDrawings();
      var drawnLineItems = [];

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();

      for (var i = 0; i < list.length; i++) {
        var d = list[i];
        if (!d || !d.pts || !d.pts.length) continue;

        /* 1. User-Controlled 3-Point Support / Resistance Trendline (NEVER Auto-Shoots to Edge!) */
        if ((d.type === 'trend' || d.type === 'ray' || d.type === 'ext') && d.pts.length >= 2) {
          var pA = d.pts[0], pB = d.pts[1];
          var pEnd = (d.pts.length >= 3 && d.pts[2]) ? dsmProjectPointOnTrendRay(pA, pB, d.pts[2]) : pB;
          if (d.pts.length >= 3) d.pts[2] = pEnd;

          var x1 = timeToX(pA.t), y1 = priceToY(pA.p);
          var x2 = timeToX(pB.t), y2 = priceToY(pB.p);
          var x3 = timeToX(pEnd.t), y3 = priceToY(pEnd.p);
          if (x1 !== null && y1 !== null && x2 !== null && y2 !== null && x3 !== null && y3 !== null) {
            var cls = dsmClassifyTrendline(pA, pB);
            d.color = cls.color;

            /* Draw ONLY from P1 -> P3 (exact user-controlled end point, zero infinite runaway!) */
            ctx.strokeStyle = cls.color;
            ctx.lineWidth = (d.id === selectedId) ? 3.0 : 2.4;
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x3, y3);
            ctx.stroke();

            /* Clear Anchor Dots: P1 (Start), P2 (Middle 2nd Support/Resistance), P3 (User End Stop) */
            var anchors = [{ ax: x1, ay: y1, r: 4.5, c: cls.color }, { ax: x2, ay: y2, r: 4.5, c: cls.color }];
            anchors.push({ ax: x3, ay: y3, r: 5.0, c: '#FFE047' });
            anchors.forEach(function(ap) {
              ctx.fillStyle = '#000000';
              ctx.beginPath(); ctx.arc(ap.ax, ap.ay, ap.r, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = ap.c; ctx.lineWidth = 2.0;
              ctx.beginPath(); ctx.arc(ap.ax, ap.ay, ap.r, 0, Math.PI * 2); ctx.stroke();
            });

            var mx = (x1 + x3) * 0.5;
            var my = (y1 + y3) * 0.5;
            ctx.font = '900 9px ui-monospace, monospace';
            var lblTxt = (cls.kind === 'support') ? 'सपोर्ट' : (cls.kind === 'resistance' ? 'रेजिस्टेंस' : 'लेवल');
            var mw = ctx.measureText(lblTxt).width + 12;
            var bx = Math.max(8, Math.min(b.plotW - mw - 8, mx - mw * 0.5));
            var by = Math.max(18, Math.min(b.plotH - 20, my - 10));
            ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
            ctx.fillRect(bx, by, mw, 16);
            ctx.strokeStyle = cls.color;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(bx, by, mw, 16);
            ctx.fillStyle = cls.color;
            ctx.fillText(lblTxt, bx + 6, by + 11.5);

            drawnLineItems.push({ d: d, s1: { x: x1, y: y1 }, s2: { x: x3, y: y3 }, meta: cls });
          }
        }

        /* 2. Pure Manual Measure Long / Short Tool (Full Free Drag Handles on Entry, TP, SL, Width!) */
        if ((d.type === 'mlong' || d.type === 'mshort') && d.pts.length >= 1) {
          var r = getMeasureBoxRect(d, b);
          if (r) {
            var riskPts = Math.max(1, Math.abs(r.entP - r.slP));
            var rewPts  = Math.max(1, Math.abs(r.tpP - r.entP));
            var rrTxt   = (rewPts / riskPts).toFixed(2);
            var rewPct  = ((rewPts / Math.max(0.01, r.entP)) * 100).toFixed(2);
            var slPct   = ((riskPts / Math.max(0.01, r.entP)) * 100).toFixed(2);

            ctx.fillStyle = 'rgba(0, 255, 170, 0.14)';
            ctx.fillRect(r.xL, Math.min(r.yE, r.yT), r.xR - r.xL, Math.abs(r.yT - r.yE));
            ctx.fillStyle = 'rgba(255, 51, 85, 0.16)';
            ctx.fillRect(r.xL, Math.min(r.yE, r.yS), r.xR - r.xL, Math.abs(r.yS - r.yE));

            ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(r.xL, r.yE); ctx.lineTo(r.xR, r.yE); ctx.stroke();

            ctx.strokeStyle = '#00FFAA'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(r.xL, r.yT); ctx.lineTo(r.xR, r.yT); ctx.stroke();

            ctx.strokeStyle = '#FF3355'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(r.xL, r.yS); ctx.lineTo(r.xR, r.yS); ctx.stroke();

            var mxBox = (r.xL + r.xR) * 0.5;
            [
              { x: mxBox, y: r.yT, c: '#00FFAA' },
              { x: mxBox, y: r.yE, c: '#FFE047' },
              { x: mxBox, y: r.yS, c: '#FF3355' },
              { x: r.xR,  y: r.yE, c: '#FFFFFF' }
            ].forEach(function(h) {
              ctx.fillStyle = '#000000';
              ctx.beginPath(); ctx.arc(h.x, h.y, 4.5, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = h.c; ctx.lineWidth = 1.8;
              ctx.beginPath(); ctx.arc(h.x, h.y, 4.5, 0, Math.PI * 2); ctx.stroke();
            });

            ctx.font = '900 8.8px ui-monospace, monospace';
            ctx.fillStyle = '#00FFAA';
            ctx.fillText('टारगेट ' + r.tpP.toFixed(1) + ' (+' + rewPts.toFixed(0) + ' | ' + rewPct + '% | 1:' + rrTxt + ')', r.xL + 4, r.yT - 4);
            ctx.fillStyle = '#FFE047';
            ctx.fillText('एंट्री ' + r.entP.toFixed(1), r.xL + 4, r.yE - 4);
            ctx.fillStyle = '#FF4D6A';
            ctx.fillText('स्टॉपलॉस ' + r.slP.toFixed(1) + ' (-' + riskPts.toFixed(0) + ' | ' + slPct + '%)', r.xL + 4, r.yS + 11);
          }
        }
      }

      /* v62: सभी पुराने ऑटो-पैटर्न बॉक्स हटाए गए — मैनुअल ट्रेंडलाइन 100% साफ़ रहेगी */
      var inter = null;
      if (false && inter) {
        ctx.font = '900 9.5px ui-monospace, monospace';
        var line1 = '◈ ' + inter.patternName;
        var line2 = inter.inside
          ? ('अंदर ' + inter.inside.total + ' कैंडल · ' + inter.inside.greens + ' हरी / ' + inter.inside.reds + ' लाल · ' + inter.inside.pressure)
          : '';
        var w1 = ctx.measureText(line1).width;
        ctx.font = '800 8.4px ui-monospace, monospace';
        var w2 = line2 ? ctx.measureText(line2).width : 0;
        var bw = Math.max(w1, w2) + 16;
        var bh = line2 ? 32 : 19;
        var bx2 = Math.max(8, Math.min(b.plotW - bw - 8, inter.x));
        var by2 = Math.max(18, Math.min(b.plotH - bh - 8, inter.y - bh * 0.5));

        ctx.fillStyle = 'rgba(6, 10, 18, 0.94)';
        ctx.fillRect(bx2, by2, bw, bh);
        ctx.strokeStyle = '#FFE047';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx2, by2, bw, bh);

        ctx.font = '900 9.5px ui-monospace, monospace';
        ctx.fillStyle = '#FFE047';
        ctx.fillText(line1, bx2 + 8, by2 + 12.5);
        if (line2) {
          ctx.font = '800 8.4px ui-monospace, monospace';
          ctx.fillStyle = '#00FFAA';
          ctx.fillText(line2, bx2 + 8, by2 + 25.5);
        }
      }

      ctx.restore();
    }

    function drawDsmAiTrendlineOverlay(ctx, b) {
      /* v52: ऑटो ट्रेंडलाइन चार्ट पर अपने-आप नहीं खिंचेगी — केवल यूज़र द्वारा खींची गई रेखाएँ दिखेंगी! */
      return;
      var showTl = (typeof rplBot !== 'undefined' && replayState.active && rplBot.enabled)
                || (typeof autoTrade !== 'undefined' && autoTrade.enabled && autoTrade.strategies && autoTrade.strategies.dsmautobot);
      if (!showTl) return;
      var lastIdx = candles.length - 1;
      if (candles[lastIdx] && candles[lastIdx].isLiveForming && lastIdx >= 20) lastIdx--;
      var plan = dsmAiBuildTrendlinePlan(candles, lastIdx, currentSym, true);
      if (!plan) return;

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();
      ctx.font = '900 8.5px ui-monospace, monospace';

      function drawExtendedRay(ln, col, lbl) {
        if (!ln) return;
        var x1 = timeToX(ln.t1), y1 = priceToY(ln.p1);
        var x2 = timeToX(ln.t2), y2 = priceToY(ln.p2);
        if (x1 === null || y1 === null || x2 === null || y2 === null || Math.abs(x2 - x1) < 1) return;
        var xEnd = b.plotW - 4;
        var yEnd = y1 + ((y2 - y1) / (x2 - x1)) * (xEnd - x1);

        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(xEnd, yEnd);
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(x1, y1, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x2, y2, 3.2, 0, Math.PI * 2); ctx.fill();

        var ly = Math.max(16, Math.min(b.plotH - 14, yEnd - 5));
        ctx.fillText(lbl, Math.max(8, xEnd - 110), ly);
      }

      drawExtendedRay(plan.upper, '#00FFAA', '📐 DSM ऊपरी ट्रेंडलाइन');
      drawExtendedRay(plan.lower, '#FF4D6A', '📐 DSM निचली ट्रेंडलाइन');

      /* Pre-Measured Both-Side Target & SL Preview Dashed Lines BEFORE Breakout */
      if (plan.longPlan) {
        var tpLY = priceToY(plan.longPlan.tp);
        if (tpLY !== null) {
          ctx.strokeStyle = 'rgba(0, 255, 170, 0.50)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(b.plotW * 0.62, tpLY); ctx.lineTo(b.plotW, tpLY); ctx.stroke();
          ctx.fillStyle = '#00FFAA';
          ctx.fillText('▲ नापा TP ' + plan.longPlan.tp, b.plotW * 0.63, tpLY - 3);
        }
      }
      if (plan.shortPlan) {
        var tpSY = priceToY(plan.shortPlan.tp);
        if (tpSY !== null) {
          ctx.strokeStyle = 'rgba(255, 77, 106, 0.50)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(b.plotW * 0.62, tpSY); ctx.lineTo(b.plotW, tpSY); ctx.stroke();
          ctx.fillStyle = '#FF4D6A';
          ctx.fillText('▼ नापा TP ' + plan.shortPlan.tp, b.plotW * 0.63, tpSY + 10);
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    function rbDetectSignalsAt(bars, idx, symId, stArr, st100Arr) {
      return []; /* v62: सभी पुरानी रणनीतियाँ हटा दी गईं */
      if (!bars || idx < 22 || idx >= bars.length) return [];
      var curB = bars[idx];
      if (curB && curB.isLiveForming) {
        if (idx - 1 >= 22) { idx = idx - 1; curB = bars[idx]; }
        else return [];
      }
      var prevB = bars[idx - 1];
      var isEth = (String(symId || '').indexOf('ETH') !== -1);
      var dec = isEth ? 2 : 1;

      var hi6 = -Infinity, lo6 = Infinity, rng20 = 0, avgVol = 0;
      for (var k = idx - 5; k <= idx; k++) {
        if (bars[k].high > hi6) hi6 = bars[k].high;
        if (bars[k].low < lo6) lo6 = bars[k].low;
      }
      for (var j = idx - 19; j <= idx; j++) {
        rng20 += (bars[j].high - bars[j].low);
        avgVol += Math.max(1, Number(bars[j].volume) || 1);
      }
      rng20 /= 20; avgVol /= 20;
      if (v59Cfg.sidewaysAutoCut && (hi6 - lo6) < rng20 * 1.45 && (Number(curB.volume) || 1) < avgVol * 0.7) {
        return [];
      }

      var stDir = 0;
      if (st100Arr && st100Arr[idx]) stDir = st100Arr[idx].dir || 0;
      else if (stArr && stArr[idx]) stDir = stArr[idx].dir || 0;

      var entry = Number(curB.close.toFixed(dec));
      var minSl = isEth ? 45 : 200;
      var out = [];

      var tlPlan = dsmAiBuildTrendlinePlan(bars, idx, symId, false);
      if (tlPlan && tlPlan.breakout) {
        var bo = tlPlan.breakout;
        var ln = tlPlan.line;
        bo.stratId = 'dsmautobot';
        bo.pureStLoop = false;
        bo.patternDraw = ln ? {
          kind: 'trendline',
          label: '📐 ट्रेंडलाइन ब्रेकआउट',
          pts: [{ t: ln.t1, p: ln.p1 }, { t: ln.t2, p: ln.p2 }, { t: curB.time, p: entry }]
        } : { kind: 'trendline', label: '📐 ट्रेंडलाइन ब्रेकआउट', pts: [{ t: bars[idx - 8].time, p: bars[idx - 8].close }, { t: curB.time, p: entry }] };
        out.push(bo);
        return out;
      }

      var bsl = -Infinity, ssl = Infinity, bslT = bars[idx - 16].time, sslT = bars[idx - 16].time;
      for (var li = idx - 16; li < idx; li++) {
        if (bars[li].high > bsl) { bsl = bars[li].high; bslT = bars[li].time; }
        if (bars[li].low < ssl)  { ssl = bars[li].low;  sslT = bars[li].time; }
      }
      var body = Math.abs(curB.close - curB.open);
      var lWick = Math.min(curB.open, curB.close) - curB.low;
      var uWick = curB.high - Math.max(curB.open, curB.close);

      if (curB.low < ssl && curB.close > ssl && lWick > body * 0.85) {
        var slS = Number(Math.min(curB.low, entry - minSl).toFixed(dec));
        var rS = Math.max(minSl, entry - slS);
        out.push({
          stratId: 'dsmautobot', side: 'long', pureStLoop: false,
          exactSl: slS, exactTp: Number((entry + rS * 3).toFixed(dec)),
          reason: '⚡ DSMAUTOBOT · ऑपरेटर SSL स्वीप खरीद',
          patternDraw: { kind: 'liq', label: '⚡ ऑपरेटर SSL स्वीप', level: ssl, t1: sslT, t2: curB.time, sweep: curB.low }
        });
        return out;
      }
      if (curB.high > bsl && curB.close < bsl && uWick > body * 0.85) {
        var slB = Number(Math.max(curB.high, entry + minSl).toFixed(dec));
        var rB = Math.max(minSl, slB - entry);
        out.push({
          stratId: 'dsmautobot', side: 'short', pureStLoop: false,
          exactSl: slB, exactTp: Number(Math.max(0.1, entry - rB * 3).toFixed(dec)),
          reason: '⚡ DSMAUTOBOT · ऑपरेटर BSL स्वीप बिक्री',
          patternDraw: { kind: 'liq', label: '⚡ ऑपरेटर BSL स्वीप', level: bsl, t1: bslT, t2: curB.time, sweep: curB.high }
        });
        return out;
      }

      var peaks = [], troughs = [];
      for (var si = idx - 22; si <= idx - 2; si++) {
        if (si < 2) continue;
        if (bars[si].high >= bars[si - 1].high && bars[si].high >= bars[si + 1].high) peaks.push(bars[si]);
        if (bars[si].low <= bars[si - 1].low && bars[si].low <= bars[si + 1].low) troughs.push(bars[si]);
      }
      if (troughs.length >= 2 && curB.close > curB.open && stDir >= 0) {
        var w1 = troughs[troughs.length - 2], w2 = troughs[troughs.length - 1];
        if (Math.abs(w1.low - w2.low) / Math.max(1, w1.low) < 0.005 && entry > w2.low + rng20 * 0.8) {
          var slW = Number(Math.min(w1.low, w2.low, entry - minSl).toFixed(dec));
          var rW = Math.max(minSl, entry - slW);
          out.push({
            stratId: 'dsmautobot', side: 'long', pureStLoop: false,
            exactSl: slW, exactTp: Number((entry + rW * 3).toFixed(dec)),
            reason: '📊 DSMAUTOBOT · डबल बॉटम (W पैटर्न)',
            patternDraw: { kind: 'double', label: '📊 डबल बॉटम (W)', pts: [{ t: w1.time, p: w1.low }, { t: w2.time, p: w2.low }, { t: curB.time, p: entry }] }
          });
          return out;
        }
      }
      if (peaks.length >= 2 && curB.close < curB.open && stDir <= 0) {
        var m1 = peaks[peaks.length - 2], m2 = peaks[peaks.length - 1];
        if (Math.abs(m1.high - m2.high) / Math.max(1, m1.high) < 0.005 && entry < m2.high - rng20 * 0.8) {
          var slM = Number(Math.max(m1.high, m2.high, entry + minSl).toFixed(dec));
          var rM = Math.max(minSl, slM - entry);
          out.push({
            stratId: 'dsmautobot', side: 'short', pureStLoop: false,
            exactSl: slM, exactTp: Number(Math.max(0.1, entry - rM * 3).toFixed(dec)),
            reason: '📊 DSMAUTOBOT · डबल टॉप (M पैटर्न)',
            patternDraw: { kind: 'double', label: '📊 डबल टॉप (M)', pts: [{ t: m1.time, p: m1.high }, { t: m2.time, p: m2.high }, { t: curB.time, p: entry }] }
          });
          return out;
        }
      }

      var pBody = Math.abs(prevB.close - prevB.open);
      if (stDir === 1 && curB.close > curB.open && prevB.close < prevB.open && curB.close >= prevB.open && body > pBody * 1.15) {
        var slE1 = Number(Math.min(curB.low, prevB.low, entry - minSl).toFixed(dec));
        var rE1 = Math.max(minSl, entry - slE1);
        out.push({
          stratId: 'dsmautobot', side: 'long', pureStLoop: false,
          exactSl: slE1, exactTp: Number((entry + rE1 * 3).toFixed(dec)),
          reason: '🕯 DSMAUTOBOT · बुलिश एंगल्फिंग + ऑर्डर ब्लॉक',
          patternDraw: { kind: 'ob', label: '🕯 बुलिश एंगल्फिंग OB', t1: prevB.time, t2: curB.time, high: Math.max(prevB.high, curB.high), low: Math.min(prevB.low, curB.low) }
        });
        return out;
      }
      if (stDir === -1 && curB.close < curB.open && prevB.close > prevB.open && curB.close <= prevB.open && body > pBody * 1.15) {
        var slE2 = Number(Math.max(curB.high, prevB.high, entry + minSl).toFixed(dec));
        var rE2 = Math.max(minSl, slE2 - entry);
        out.push({
          stratId: 'dsmautobot', side: 'short', pureStLoop: false,
          exactSl: slE2, exactTp: Number(Math.max(0.1, entry - rE2 * 3).toFixed(dec)),
          reason: '🕯 DSMAUTOBOT · बियरिश एंगल्फिंग + ऑर्डर ब्लॉक',
          patternDraw: { kind: 'ob', label: '🕯 बियरिश एंगल्फिंग OB', t1: prevB.time, t2: curB.time, high: Math.max(prevB.high, curB.high), low: Math.min(prevB.low, curB.low) }
        });
        return out;
      }
      return out;
    }

    function rbCalcSlTp(bars, idx, side, entryPx, symObj, stArr, liqPct) {
      var dec = symObj.dec || 1;
      var buf = symObj.slBuf || 10;
      var slPx = side === 'long' ? (entryPx - buf * 3) : (entryPx + buf * 3);
      var lo = Infinity, hi = -Infinity;
      for (var i = Math.max(0, idx - 4); i <= idx; i++) {
        if (bars[i].low < lo) lo = bars[i].low;
        if (bars[i].high > hi) hi = bars[i].high;
      }
      if (side === 'long') {
        slPx = Math.min(lo - buf * 0.5, entryPx - buf * 1.6);
        if (stArr && stArr[idx] && stArr[idx].dir === 1 && stArr[idx].val < entryPx) {
          slPx = Math.max(slPx, stArr[idx].val - buf * 0.35);
        }
      } else {
        slPx = Math.max(hi + buf * 0.5, entryPx + buf * 1.6);
        if (stArr && stArr[idx] && stArr[idx].dir === -1 && stArr[idx].val > entryPx) {
          slPx = Math.min(slPx, stArr[idx].val + buf * 0.35);
        }
      }
      var risk = Math.abs(entryPx - slPx);
      var minRisk = Math.max(buf * 1.2, entryPx * 0.0028);
      /* Real Market Structure SL (0.28% - 2.5%): At 25x (Liq 3.75%) SL protects safely;
         at 100x (Liq 0.75%) or 200x (Liq 0.40%) Liquidation naturally comes closer & hits first if market spikes! */
      var maxRisk = entryPx * 0.025;
      risk = Math.max(minRisk, Math.min(maxRisk, risk));
      slPx = Number((side === 'long' ? (entryPx - risk) : (entryPx + risk)).toFixed(dec));
      var tpPx = Number((side === 'long' ? (entryPx + risk * rplBot.rrTarget) : (entryPx - risk * rplBot.rrTarget)).toFixed(dec));
      return { sl: slPx, tp: tpPx, risk: risk };
    }

    /* Unified 100% Authentic Delta Exchange India Futures P&L Engine (Pure Futures Replay: DSMAUTOBOT + ST 100,1) */
    function rbCalcPositionPnl(pos, currentPx, curTimeSec) {
      if (!pos || !isFinite(currentPx) || currentPx <= 0) return { grossUsd: 0, feeUsd: 0, fundingUsd: 0, netInr: 0, optNowUsd: 0 };
      var isLong = pos.side === 'long';
      var qty = pos.lots * pos.lotSize;
      /* Exact Delta Exchange India Futures Formula:
         Qty * Price Diff - 0.05% Taker + 18% GST (Both Legs) - 8-Hour Funding Charge (0.01% per 8h interval crossed) */
      var grossUsdFut = (isLong ? (currentPx - pos.entry) : (pos.entry - currentPx)) * qty;
      var feeUsdFut   = ((pos.entry * qty) + (currentPx * qty)) * rbActiveLegFeeRate();
      var fundSteps   = (curTimeSec && pos.entryTime && curTimeSec > pos.entryTime)
                        ? Math.max(0, Math.floor(curTimeSec / 28800) - Math.floor(pos.entryTime / 28800))
                        : 0;
      var fundingUsdFut = (pos.entry * qty) * RB_FUNDING_8H * fundSteps;
      var netInrFut   = (grossUsdFut - feeUsdFut - fundingUsdFut) * USD_INR;
      if (netInrFut < -pos.usedTotalInr) netInrFut = -pos.usedTotalInr;
      return {
        grossUsd: grossUsdFut,
        feeUsd: feeUsdFut,
        fundingUsd: fundingUsdFut,
        netInr: Number(netInrFut.toFixed(2)),
        optNowUsd: 0
      };
    }

    /* Exact Delta Exchange India Real Lot P&L + Fee + Isolated Liquidation + Replay Compounding Bank Settlement */
    function rbSettleClosedPos(stateObj, sid, pos, exitPx, exitTime, hitKind, recordLog) {
      var st = stateObj.statsByStrat[sid];
      var netInr = 0;
      var totalFeesInr = 0;
      var totalFundingInr = 0;
      var tagTxt = hitKind;

      if (hitKind === 'LIQ') {
        /* Isolated Margin Liquidation: max loss = isolated margin + fees used for this trade */
        netInr = -Number(Math.min(st.fund, pos.usedTotalInr).toFixed(2));
        totalFeesInr = Number((pos.usedFeeUsd * USD_INR).toFixed(2));
        st.liqHits++;
        st.status = 'LIQUIDATED';
        tagTxt = '⚡ LIQ';
      } else {
        var resP = rbCalcPositionPnl(pos, exitPx, exitTime);
        totalFeesInr = Number((resP.feeUsd * USD_INR).toFixed(2));
        totalFundingInr = Number(((resP.fundingUsd || 0) * USD_INR).toFixed(2));
        netInr = resP.netInr;
        /* Isolated Margin Cap: cannot lose more than isolated funds put into the position */
        if (netInr < -pos.usedTotalInr) netInr = -Number(pos.usedTotalInr.toFixed(2));
        if (netInr < -st.fund) netInr = -Number(st.fund.toFixed(2));
        if (hitKind === 'FLIP') {
          tagTxt = '🔄 FLIP';
        } else if (hitKind === 'TSL_STEP') {
          tagTxt = '🎯 1:' + Number(pos.tslStep || 3).toFixed((pos.tslStep % 1) ? 1 : 0) + '+';
          st.tslSaves++;
        } else if (hitKind === 'EXP') {
          tagTxt = '⏱ 5:30 EXP';
        } else if (hitKind === 'SL' && pos.trailMoves > 0 && netInr > 0) {
          tagTxt = '🛡 TSL';
          st.tslSaves++;
        } else if (hitKind === 'TP') {
          tagTxt = '🎯 TP 1:' + (pos.rrMult || 2);
        } else {
          tagTxt = '🛑 SL';
        }
        st.status = 'READY';
      }

      var newFund = Math.max(0, Number((st.fund + netInr).toFixed(2)));
      st.fund = newFund;
      st.trades++;
      st.feesInr = Number((st.feesInr + totalFeesInr).toFixed(2));
      st.fundingInr = Number(((st.fundingInr || 0) + totalFundingInr).toFixed(2));
      var investedSoFar = st.startFund + Number(st.pocketReloadedInr || 0);
      st.pnlInr = Number(((st.fund + (st.bankLockedInr || 0)) - investedSoFar).toFixed(2));
      var curEqTot = Number((st.fund + (st.bankLockedInr || 0)).toFixed(2));
      if (curEqTot > st.peakFund) st.peakFund = curEqTot;
      var dd = Math.max(0, Number((st.peakFund - curEqTot).toFixed(2)));
      if (dd > st.maxDd) st.maxDd = dd;
      var curDdPct = st.peakFund > 0 ? Number(((dd / st.peakFund) * 100).toFixed(3)) : 0;
      st.curDdPct = curDdPct;
      if (curDdPct > (st.maxDdPct || 0)) st.maxDdPct = curDdPct;
      if (netInr > 0) {
        st.consecLosses = 0;
      } else if (netInr < 0) {
        st.consecLosses = (st.consecLosses || 0) + 1;
      }

      var rbBankTake = 0;
      if (netInr > 0) {
        st.wins++; st.grossWin += netInr;
        var rbRoiPct = pos.usedTotalInr > 0 ? ((netInr / pos.usedTotalInr) * 100) : 0;
        /* EXACT 33.33% / 33.33% / 33.33% NET PROFIT SPLIT AFTER ALL DELTA CHARGES (FEES + 18% GST + 8H FUNDING):
           - 33.33% -> Fresh Chance 1 Compounding (capped <= 50% of active fund)
           - 33.33% -> Bank Withdrawal Queue (Min ₹500, Max Unlimited, preserving >= 1 lot active buffer!)
           - 33.33% -> Fresh Chance 2 Backup Compounding (capped <= 50% of active fund) */
        var rbP1 = Number((netInr / 3).toFixed(2));
        var rbP2 = Number((netInr / 3).toFixed(2));
        var rbP3 = Number((netInr - rbP1 - rbP2).toFixed(2));

        if (rplBot.freshChanceMode !== false) {
          st.compChance1Inr = rbP1;
          st.compChance2Inr = rbP3;
        } else {
          st.compChance1Inr = Number(((st.compChance1Inr || 0) + rbP1).toFixed(2));
          st.compChance2Inr = Number(((st.compChance2Inr || 0) + rbP3).toFixed(2));
        }
        st.bankPendingInr = Number(((st.bankPendingInr || 0) + rbP2).toFixed(2));
        st.activeChanceSlot = 1;
        st.compStreak = (st.compStreak || 0) + 1;

        if (rplBot.bankAutoWithdraw !== false && st.bankPendingInr >= DSM_BANK_MIN_WITHDRAW_INR) {
          var wantWd = Number(st.bankPendingInr.toFixed(2));
          /* Keep safe minimum active buffer (~₹450 / 1 lot) so bank sweep never artificially empties active fund to 0! */
          var minKeepActive = Math.min(450, Math.round(st.startFund * 0.25));
          var availForBank = Math.max(0, Number((st.fund - minKeepActive).toFixed(2)));
          rbBankTake = Math.min(availForBank, wantWd);
          if (rbBankTake >= DSM_BANK_MIN_WITHDRAW_INR) {
            st.fund = Math.max(0, Number((st.fund - rbBankTake).toFixed(2)));
            newFund = st.fund;
            st.bankPendingInr = Math.max(0, Number((wantWd - rbBankTake).toFixed(2)));
            st.bankLockedInr = Number(((st.bankLockedInr || 0) + rbBankTake).toFixed(2));
            st.bankWithdrawCount = (st.bankWithdrawCount || 0) + 1;
            st.pnlInr = Number(((st.fund + st.bankLockedInr) - investedSoFar).toFixed(2));
            if (recordLog && Array.isArray(stateObj.bankLedger)) {
              stateObj.bankLedger.unshift({
                id: 'RBL' + exitTime + '_' + sid + '_' + st.bankWithdrawCount,
                tsSec: exitTime,
                kind: 'WITHDRAW',
                stratId: sid,
                stratShort: rbMetaById(sid).short,
                side: pos.side,
                roiPct: Math.round(rbRoiPct),
                marginInr: Number(pos.usedTotalInr.toFixed(2)),
                profitInr: Number(netInr.toFixed(2)),
                withdrawnInr: Number(rbBankTake.toFixed(2)),
                bankAfterInr: st.bankLockedInr,
                fundAfterInr: newFund
              });
              if (stateObj.bankLedger.length > 250) stateObj.bankLedger.length = 250;
            }
          }
        }
        /* Re-sync & cap Chance 1 / Chance 2 strictly <= 50% of post-withdrawal active fund (preserves 25% safety!) */
        var maxBonusCap = Number((st.fund * 0.50).toFixed(2));
        st.compChance1Inr = Math.min(st.compChance1Inr, maxBonusCap);
        st.compChance2Inr = Math.min(st.compChance2Inr, maxBonusCap);
        st.compCarryInr = st.compChance1Inr;
      } else if (netInr < 0) {
        st.losses++; st.grossLoss += Math.abs(netInr);
        if (st.activeChanceSlot === 1) {
          st.compChance1Inr = 0;
          if ((st.compChance2Inr || 0) > 0) {
            st.activeChanceSlot = 2; /* मौका 1 गया -> मौका 2 बैकअप चालू */
            st.compCarryInr = st.compChance2Inr;
          } else {
            st.activeChanceSlot = 0;
            st.compCarryInr = 0;
          }
        } else if (st.activeChanceSlot === 2) {
          st.compChance1Inr = 0;
          st.compChance2Inr = 0;
          st.activeChanceSlot = 0; /* दोनों मौके गए -> 3रे ट्रेड में केवल 25% बेस! */
          st.compCarryInr = 0;
        } else {
          st.compChance1Inr = 0;
          st.compChance2Inr = 0;
          st.activeChanceSlot = 0;
          st.compCarryInr = 0;
        }
        st.compStreak = 0;
      } else {
        st.wins++;
      }

      if (recordLog) {
        stateObj.closedTrades.unshift({
          id: 'RBT' + exitTime + '_' + sid + '_' + st.trades,
          stratId: sid,
          side: pos.side,
          lots: pos.lots,
          leverage: pos.leverage,
          entry: pos.entry,
          exit: exitPx,
          entryTime: pos.entryTime,
          exitTime: exitTime,
          hit: tagTxt,
          marginInr: pos.usedTotalInr,
          pnlInr: netInr,
          bankTakeInr: rbBankTake,
          newFund: newFund,
          reason: pos.reason,
          sl: pos.sl,
          tp: pos.tp,
          patternDraw: pos.patternDraw || null
        });
        if (stateObj.closedTrades.length > 220) stateObj.closedTrades.length = 220;
        if (typeof scheduleReplayBankUiSync === 'function') scheduleReplayBankUiSync(false, rbBankTake > 0);
      }
      delete stateObj.openByStrat[sid];
    }

    /* Helper: Step-by-Step Trailing SL Ladder (1:2 -> 1:1, 1:3 -> 1:2, 1:4 -> 1:3, 1:N -> 1:(N-1)) */
    function rbApplyStepTslUpgrade(pos, favPx, dec) {
      if (!pos) return false;
      var riskR = Math.max(0.01, Number(pos.initRisk) || 1);
      var isLong = pos.side === 'long';
      var gainPts = isLong ? (favPx - pos.entry) : (pos.entry - favPx);
      var rMult = gainPts / riskR;
      if (rMult > (pos.maxR || 0)) pos.maxR = rMult;
      /* STRICT v29 RULE: Minimum 1:3 target required before ANY lock!
         Once price hits >= 1:3.0, lock 1:3.0 immediately and trail unlimitedly (1:3 -> 1:3.5 -> 1:4 -> 1:6 -> 1:10+)! */
      if (pos.maxR >= 3.0) {
        var lockR = Math.max(3.0, Math.floor((pos.maxR - 0.75) * 2) / 2);
        if (lockR > (pos.tslStep || 0)) {
          pos.tslStep = lockR;
          pos.tslPx = Number((isLong ? (pos.entry + lockR * riskR) : (pos.entry - lockR * riskR)).toFixed(dec));
          pos.sl = pos.tslPx;
          var nextDispR = Math.max(4, Math.floor(pos.maxR) + 2);
          pos.tp = Number((isLong ? (pos.entry + nextDispR * riskR) : (pos.entry - nextDispR * riskR)).toFixed(dec));
          pos.trailMoves = (pos.trailMoves || 0) + 1;
          return true;
        }
      }
      return false;
    }

    function rbStepBarOnState(stateObj, bars, idx, symObj, stArr, recordLog, st100Arr) {
      var curBar = bars[idx];
      var dec = symObj.dec || 1;
      var buf = symObj.slBuf || 10;
      var openMap = stateObj.openByStrat;
      var statsMap = stateObj.statsByStrat;
      var useStepTsl = (rplBot.stepTslEnabled !== false);

      /* A. Manage open positions (LIQ + Step-TSL 1:2->1:1, 1:3->1:2, 1:4->1:3 + Reversal Hold before 1:2) */
      for (var sIdx = 0; sIdx < RB_STRAT_META.length; sIdx++) {
        var sid = RB_STRAT_META[sIdx].id;
        var pos = openMap[sid];
        if (!pos) continue;
        var isLong = pos.side === 'long';
        var isPost = curBar.time > pos.entryTime;
        var hiCheck = isPost ? curBar.high : curBar.close;
        var loCheck = isPost ? curBar.low  : curBar.close;

        /* 1. Manage Open Position:
              - For Supertrend (100,1) pureStLoop: STRICT NO SL, NO TSL, NO SHORT TP -> ONLY Isolated LIQ (25% margin) or ST Close Flip!
              - For DSMAUTOBOT: Full SL/TP/TSL + Isolated LIQ! */
        var hit = null;
        var exitP = curBar.close;
        if (pos.pureStLoop) {
          if (isLong && loCheck <= pos.liqPx) { hit = 'LIQ'; exitP = pos.liqPx; }
          else if (!isLong && hiCheck >= pos.liqPx) { hit = 'LIQ'; exitP = pos.liqPx; }
        } else if (isLong) {
          if (pos.tslStep >= 1 && pos.tslPx !== null && loCheck <= pos.tslPx) {
            hit = 'TSL_STEP'; exitP = pos.tslPx;
          } else if (loCheck <= pos.liqPx) {
            hit = 'LIQ'; exitP = pos.liqPx;
          } else if (pos.tslStep === 0 && loCheck <= pos.sl) {
            hit = 'SL'; exitP = pos.sl;
          } else if (!useStepTsl && hiCheck >= pos.tp) {
            hit = 'TP'; exitP = pos.tp;
          }
        } else {
          if (pos.tslStep >= 1 && pos.tslPx !== null && hiCheck >= pos.tslPx) {
            hit = 'TSL_STEP'; exitP = pos.tslPx;
          } else if (hiCheck >= pos.liqPx) {
            hit = 'LIQ'; exitP = pos.liqPx;
          } else if (pos.tslStep === 0 && hiCheck >= pos.sl) {
            hit = 'SL'; exitP = pos.sl;
          } else if (!useStepTsl && loCheck <= pos.tp) {
            hit = 'TP'; exitP = pos.tp;
          }
        }

        if (hit) {
          rbSettleClosedPos(stateObj, sid, pos, exitP, curBar.time, hit, recordLog);
          continue;
        }

        /* v47: No 1.5R breakeven lock, no step-TSL — DSM AI waits cleanly for Measured TP or SL; SuperTrend waits for Opposite Signal! */
      }

      /* B. Scan v47 Bots (DSM AI Trendline Breakout + SuperTrend Own-Signal Flip) -> 100% Full Account Balance! */
      if (!st100Arr && typeof computeSupertrend100_1 === 'function') st100Arr = computeSupertrend100_1(bars, symObj.id);
      var sigs = rbDetectSignalsAt(bars, idx, symObj.id, stArr, st100Arr);
      for (var k = 0; k < sigs.length; k++) {
        var sg = sigs[k];
        var stObj = statsMap[sg.stratId];
        if (!stObj) continue;

        /* SuperTrend Flip-Reverse: immediately cut opposite position and enter new direction! */
        if (openMap[sg.stratId]) {
          if (sg.isStFlip && openMap[sg.stratId].side !== sg.side) {
            rbSettleClosedPos(stateObj, sg.stratId, openMap[sg.stratId], Number(curBar.close.toFixed(dec)), curBar.time, 'FLIP', recordLog);
          } else {
            continue;
          }
        }
        if (stObj.lastBarT === curBar.time) continue;
        if (sg.levelKey && stObj.lastPatLevelKey === sg.levelKey && stObj.lastPatSide === sg.side && (idx - (stObj.lastPatIdx || -99)) <= 5) continue;

        stObj.lastEvalIdx = idx;
        var entryPx = Number(curBar.close.toFixed(dec));
        rplBot.optUnder100Mode = false;
        rplBot.replayInstMode = 'futures';

        /* 100% Full Balance Deployment (NO DD Lock, NO Cooldown, NO 0.25% Cap!) */
        var ord = rbCalcRealDeltaOrder(stObj.fund, entryPx, rplBot.leverage, symObj, rplBot.autoLevBoost !== false);
        if (!ord || ord.lots < 1) {
          stObj.status = 'LOW_FUND';
          continue;
        }

        var isPureSt = !!sg.pureStLoop;
        var posSl = isPureSt ? null : Number(sg.exactSl);
        var posTp = isPureSt ? null : Number(sg.exactTp);
        var riskR = (!isPureSt && isFinite(posSl)) ? Math.max(0.01, Math.abs(entryPx - posSl)) : Math.max(0.01, entryPx * 0.01);
        var rrVal = (!isPureSt && isFinite(posTp)) ? Number((Math.abs(posTp - entryPx) / riskR).toFixed(2)) : 0;
        var liqPx = Number((sg.side === 'long' ? entryPx * (1 - ord.liqPct) : entryPx * (1 + ord.liqPct)).toFixed(dec));

        if (ord.lots > stObj.maxLotsUsed) stObj.maxLotsUsed = ord.lots;
        stObj.lastLev = ord.lev;
        stObj.lastLiqPct = ord.liqPct;
        stObj.status = 'ACTIVE';

        openMap[sg.stratId] = {
          stratId: sg.stratId,
          side: sg.side,
          isOptSim: false,
          pureStLoop: isPureSt,
          beLocked: false,
          rrMult: rrVal,
          lots: ord.lots,
          lotSize: ord.lotSize,
          leverage: ord.lev,
          usedImInr: ord.usedImInr,
          usedFeeUsd: ord.usedFeeUsd,
          usedTotalInr: ord.usedTotalInr,
          entry: entryPx,
          entryTime: curBar.time,
          sl: posSl,
          tp: posTp,
          liqPx: liqPx,
          initRisk: riskR,
          tslStep: 0,
          tslPx: null,
          maxR: 0,
          trailMoves: 0,
          reason: sg.reason + ' · 100% फंड (' + ord.lots + 'L·' + ord.lev + 'x)',
          patternDraw: sg.patternDraw || null
        };
        stObj.lastBarT = curBar.time;
        stObj.lastPatLevelKey = sg.levelKey || 0;
        stObj.lastPatSide = sg.side;
        stObj.lastPatIdx = idx;
      }
    }

    /* Called on every Replay tick (live TP/SL/LIQ snap) AND on exact Candle Close (100% Parity with 4-TF Matrix) */
    function onReplayAutoBotTick(curBar, isCandleClose) {
      if (typeof window.dsmautospOnReplayTick === 'function') {
        window.dsmautospOnReplayTick(curBar, isCandleClose);
      }
      return;
      if (!replayState.active || !rplBot.enabled || !curBar || candles.length < 6) return;
      var s = getSymObj();
      /* Use latest CLOSED bar (skip unfinished live-forming Ghost Renko brick!) */
      var idx = candles.length - 1;
      if (candles[idx] && candles[idx].isLiveForming && idx > 2) idx = idx - 1;
      var closedB = candles[idx];
      var evalKey = closedB ? (closedB.time + '_' + idx) : '';
      if (isCandleClose || (evalKey && evalKey !== rplBot.lastBarTimeProcessed)) {
        if (evalKey && evalKey !== rplBot.lastBarTimeProcessed) {
          rplBot.lastBarTimeProcessed = evalKey;
          if (rplBot.startTimeSec > 0 && closedB.time >= rplBot.startTimeSec) {
            rplBot.done14dBars = Math.min(rplBot.total14dBars || 999999, rplBot.done14dBars + 1);
          }
          var stArr = (supertrendCache.length === candles.length) ? supertrendCache : computeAutoSupertrend(candles);
          var st100ArrNow = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(candles, s.id) : null;
          rbStepBarOnState(rplBot, candles, idx, s, stArr, true, st100ArrNow);
        }
      }
      if (!isCandleClose) {
        /* Instant intra-candle live tick check: Step-TSL Upgrade (1:2->1:1, 1:3->1:2, 1:4->1:3) + Locked TSL / LIQ Hit */
        var decTick = s.dec || 1;
        var useStepTick = (rplBot.stepTslEnabled !== false);
        for (var i = 0; i < RB_STRAT_META.length; i++) {
          var sid = RB_STRAT_META[i].id;
          var pos = rplBot.openByStrat[sid];
          if (!pos || curBar.time <= pos.entryTime) continue;
          var isLong = pos.side === 'long';
          if (!pos.pureStLoop && useStepTick) rbApplyStepTslUpgrade(pos, curBar.close, decTick);
          var hit = null;
          var exP = curBar.close;
          if (pos.pureStLoop) {
            if (isLong && curBar.close <= pos.liqPx) { hit = 'LIQ'; exP = pos.liqPx; }
            else if (!isLong && curBar.close >= pos.liqPx) { hit = 'LIQ'; exP = pos.liqPx; }
          } else if (isLong) {
            if (pos.tslStep >= 1 && pos.tslPx !== null && curBar.close <= pos.tslPx) { hit = 'TSL_STEP'; exP = pos.tslPx; }
            else if (curBar.close <= pos.liqPx) { hit = 'LIQ'; exP = pos.liqPx; }
            else if (!pos.pureStLoop && pos.tslStep === 0 && curBar.close <= pos.sl) { hit = 'SL'; exP = pos.sl; }
            else if (!useStepTick && !pos.pureStLoop && curBar.close >= pos.tp) { hit = 'TP'; exP = pos.tp; }
          } else {
            if (pos.tslStep >= 1 && pos.tslPx !== null && curBar.close >= pos.tslPx) { hit = 'TSL_STEP'; exP = pos.tslPx; }
            else if (curBar.close >= pos.liqPx) { hit = 'LIQ'; exP = pos.liqPx; }
            else if (!pos.pureStLoop && pos.tslStep === 0 && curBar.close >= pos.sl) { hit = 'SL'; exP = pos.sl; }
            else if (!useStepTick && !pos.pureStLoop && curBar.close <= pos.tp) { hit = 'TP'; exP = pos.tp; }
          }
          if (hit) {
            rbSettleClosedPos(rplBot, sid, pos, exP, curBar.time, hit, true);
          }
        }
      }
      if (typeof scheduleReplayBankUiSync === 'function') scheduleReplayBankUiSync(false, false);
      if (rplBot.panelOpen && !rplBot.matrixBusy) renderReplayBotPanel();
    }

    function drawReplayAutoBotOverlay(ctx, b) {
      if (typeof window.dsmautospDrawReplayOverlay === 'function') {
        window.dsmautospDrawReplayOverlay(ctx, b);
      }
      return;
      if (!replayState.active || (!rplBot.enabled && !rplBot.closedTrades.length)) return;
      var s = getSymObj();
      var livePx = (candles.length ? candles[candles.length - 1].close : (s.price || s.seed));

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();

      function drawV61ReplayPattern(pd) {
        if (!pd) return;
        ctx.save();
        if ((pd.kind === 'trendline' || pd.kind === 'double') && pd.pts && pd.pts.length >= 2) {
          var scr = [];
          for (var pi = 0; pi < pd.pts.length; pi++) {
            var sx = timeToX(pd.pts[pi].t), sy = priceToY(pd.pts[pi].p);
            if (sx !== null && sy !== null) scr.push({ x: sx, y: sy });
          }
          if (scr.length >= 2) {
            ctx.strokeStyle = '#FFE047';
            ctx.lineWidth = 2.0;
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.moveTo(scr[0].x, scr[0].y);
            for (var si = 1; si < scr.length; si++) ctx.lineTo(scr[si].x, scr[si].y);
            ctx.stroke();
            scr.forEach(function(ptP) {
              ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.arc(ptP.x, ptP.y, 4, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 1.8; ctx.stroke();
            });
            ctx.fillStyle = '#FFE047';
            ctx.font = '900 9px sans-serif';
            ctx.fillText(pd.label || 'पैटर्न', scr[scr.length - 1].x - 36, Math.max(14, scr[scr.length - 1].y - 8));
          }
        } else if (pd.kind === 'liq' && isFinite(pd.level)) {
          var lx1 = timeToX(pd.t1), lx2 = timeToX(pd.t2), ly = priceToY(pd.level);
          if (ly !== null) {
            ctx.strokeStyle = '#00E5FF'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.moveTo(lx1 !== null ? lx1 : 10, ly); ctx.lineTo(lx2 !== null ? lx2 + 24 : b.plotW - 10, ly); ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#00E5FF'; ctx.font = '900 9px sans-serif';
            ctx.fillText(pd.label || 'एसएल स्वीप', (lx2 !== null ? lx2 : 40) - 34, Math.max(14, ly - 5));
          }
        } else if (pd.kind === 'ob') {
          var ox1 = timeToX(pd.t1), ox2 = timeToX(pd.t2), oy1 = priceToY(pd.high), oy2 = priceToY(pd.low);
          if (ox1 !== null && oy1 !== null && oy2 !== null) {
            var ow = Math.max(28, ((ox2 !== null ? ox2 : ox1 + 28) - ox1) + 22);
            ctx.fillStyle = 'rgba(255, 224, 71, 0.14)'; ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 1.4;
            ctx.fillRect(ox1, Math.min(oy1, oy2), ow, Math.max(8, Math.abs(oy2 - oy1)));
            ctx.strokeRect(ox1, Math.min(oy1, oy2), ow, Math.max(8, Math.abs(oy2 - oy1)));
            ctx.fillStyle = '#FFE047'; ctx.font = '900 8.8px sans-serif';
            ctx.fillText(pd.label || 'ऑर्डर ब्लॉक', ox1 + 2, Math.max(14, Math.min(oy1, oy2) - 4));
          }
        }
        ctx.restore();
      }

      var closed = rplBot.closedTrades;
      var maxClosed = Math.min(closed.length, 12);
      ctx.font = '900 8.5px ui-monospace, monospace';
      for (var ci = 0; ci < maxClosed; ci++) {
        var tr = closed[ci];
        if (tr.patternDraw) drawV61ReplayPattern(tr.patternDraw);
        var ex = timeToX(tr.entryTime), ey = priceToY(tr.entry);
        var xx = timeToX(tr.exitTime),  xy = priceToY(tr.exit);
        if (ex === null || ey === null) continue;
        var win = tr.pnlInr >= 0;
        var boxWCl = (xx !== null && xx > ex + 10) ? Math.min(180, xx - ex) : 34;
        if (isFinite(tr.tp) && tr.tp > 0 && isFinite(tr.sl) && tr.sl > 0) {
          var tpYCl = priceToY(tr.tp), slYCl = priceToY(tr.sl);
          if (tpYCl !== null && slYCl !== null) {
            ctx.fillStyle = 'rgba(0, 255, 170, 0.13)';
            ctx.fillRect(ex, Math.min(ey, tpYCl), boxWCl, Math.abs(tpYCl - ey));
            ctx.fillStyle = 'rgba(255, 51, 85, 0.14)';
            ctx.fillRect(ex, Math.min(ey, slYCl), boxWCl, Math.abs(slYCl - ey));
            ctx.strokeStyle = '#00FFAA'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(ex, tpYCl); ctx.lineTo(ex + boxWCl, tpYCl); ctx.stroke();
            ctx.strokeStyle = '#FF3355';
            ctx.beginPath(); ctx.moveTo(ex, slYCl); ctx.lineTo(ex + boxWCl, slYCl); ctx.stroke();
          }
        }
        ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + boxWCl, ey); ctx.stroke();
        if (xx !== null && xy !== null) {
          ctx.fillStyle = win ? '#00FFAA' : '#FF3355';
          ctx.beginPath(); ctx.arc(xx, xy, 3.6, 0, Math.PI * 2); ctx.fill();
        }
      }

      if (rplBot.openByStrat && rplBot.openByStrat.dsmautobot) {
        var actRb = rplBot.openByStrat.dsmautobot;
        if (actRb.patternDraw) drawV61ReplayPattern(actRb.patternDraw);
        var aEx = timeToX(actRb.entryTime), aEy = priceToY(actRb.entry);
        var aTpY = isFinite(actRb.tp) ? priceToY(actRb.tp) : null;
        var aSlY = isFinite(actRb.sl) ? priceToY(actRb.sl) : null;
        if (aEx !== null && aEy !== null && aTpY !== null && aSlY !== null) {
          var aW = Math.max(48, Math.min(b.plotW - aEx - 10, 140));
          ctx.fillStyle = 'rgba(0, 255, 170, 0.22)';
          ctx.fillRect(aEx, Math.min(aEy, aTpY), aW, Math.abs(aTpY - aEy));
          ctx.fillStyle = 'rgba(255, 51, 85, 0.22)';
          ctx.fillRect(aEx, Math.min(aEy, aSlY), aW, Math.abs(aSlY - aEy));
          ctx.strokeStyle = '#00FFAA'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(aEx, aTpY); ctx.lineTo(aEx + aW, aTpY); ctx.stroke();
          ctx.strokeStyle = '#FF3355'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(aEx, aSlY); ctx.lineTo(aEx + aW, aSlY); ctx.stroke();
          ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.moveTo(aEx, aEy); ctx.lineTo(aEx + aW, aEy); ctx.stroke();
          ctx.fillStyle = '#00FFAA'; ctx.font = '900 8.8px ui-monospace, monospace';
          ctx.fillText('TP ' + actRb.tp, aEx + 4, aTpY - 3);
          ctx.fillStyle = '#FF4D6A';
          ctx.fillText('SL ' + actRb.sl, aEx + 4, aSlY + 10);
        }
      }

      var rowOffset = 0;
      for (var i = 0; i < RB_STRAT_META.length; i++) {
        var m = RB_STRAT_META[i];
        var pos = rplBot.openByStrat[m.id];
        if (!pos) continue;
        var eX = timeToX(pos.entryTime);
        var eY = priceToY(pos.entry);
        var tpY = (pos.tp !== null && isFinite(pos.tp)) ? priceToY(pos.tp) : null;
        var slY = (pos.sl !== null && isFinite(pos.sl)) ? priceToY(pos.sl) : null;
        if (eY === null) continue;
        var xStart = (eX !== null && isFinite(eX)) ? Math.max(4, Math.min(b.plotW - 24, eX)) : 10;
        var isLong = pos.side === 'long';
        var curTBar = candles.length ? candles[candles.length - 1].time : pos.entryTime;
        var uInr = rbCalcPositionPnl(pos, livePx, curTBar).netInr;

        if (tpY !== null) {
          ctx.fillStyle = 'rgba(0, 255, 170, 0.05)';
          ctx.fillRect(xStart, Math.min(eY, tpY), b.plotW - xStart, Math.abs(tpY - eY));
          ctx.strokeStyle = 'rgba(0, 255, 170, 0.78)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(xStart, tpY); ctx.lineTo(b.plotW, tpY); ctx.stroke();
          ctx.setLineDash([]);
        }
        if (slY !== null) {
          ctx.fillStyle = 'rgba(255, 51, 85, 0.05)';
          ctx.fillRect(xStart, Math.min(eY, slY), b.plotW - xStart, Math.abs(slY - eY));
          ctx.strokeStyle = pos.trailMoves > 0 ? '#FFE047' : 'rgba(255, 51, 85, 0.80)';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(xStart, slY); ctx.lineTo(b.plotW, slY); ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.strokeStyle = m.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(xStart, eY); ctx.lineTo(b.plotW, eY); ctx.stroke();

        var tslTag = pos.tslStep >= 1 ? (' 🛡1:' + pos.tslStep) : (pos.pureStLoop ? ' 🔄' : '');
        var tag = '🤖 ' + m.short + ' ' + (isLong ? '▲L' : '▼S') + ' ' + pos.lots + 'L' + tslTag + ' ' + fmtSignedInr(uInr);
        ctx.font = '900 9px ui-monospace, monospace';
        var tw = ctx.measureText(tag).width + 12;
        var bx = Math.max(8, Math.min(b.plotW - tw - 8, b.plotW - tw - 10));
        var by = Math.max(46, Math.min(b.plotH - 28, eY - 10 + (rowOffset * 18)));
        rowOffset++;
        ctx.fillStyle = 'rgba(2, 4, 8, 0.94)';
        ctx.fillRect(bx, by, tw, 17);
        ctx.strokeStyle = uInr >= 0 ? '#00FFAA' : '#FF3355';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, by, tw, 17);
        ctx.fillStyle = uInr >= 0 ? '#00FFAA' : '#FF4D6A';
        ctx.fillText(tag, bx + 6, by + 11.5);
      }

      ctx.restore();
    }

    function rbGetRankedStrategies(statsMap, openMap, symObj, livePx) {
      var arr = [];
      for (var i = 0; i < RB_STRAT_META.length; i++) {
        var meta = RB_STRAT_META[i];
        var st = statsMap[meta.id] || {
          startFund: rplBot.startFundInr, fund: rplBot.startFundInr, status: 'READY',
          tslSaves: 0, liqHits: 0, maxLotsUsed: 0, trades: 0, wins: 0, losses: 0, pnlInr: 0, grossWin: 0, grossLoss: 0, maxDd: 0
        };
        var openPos = openMap ? openMap[meta.id] : null;
        var floatInr = 0;
        if (openPos && isFinite(livePx) && livePx > 0) {
          var curTNow = candles.length ? candles[candles.length - 1].time : openPos.entryTime;
          floatInr = rbCalcPositionPnl(openPos, livePx, curTNow).netInr;
        }
        var bankLocked = Number(st.bankLockedInr || 0);
        var pocketReload = Number(st.pocketReloadedInr || 0);
        var bankReload = Number(st.bankReloadedInr || 0);
        var totalInvested = Number((st.startFund + pocketReload).toFixed(2));
        var liveFund = Math.max(0, Number((st.fund + floatInr).toFixed(2)));
        var totalWorth = Number((liveFund + bankLocked).toFixed(2));
        var totalInr = Number((totalWorth - totalInvested).toFixed(2)); /* असली शुद्ध लाभ = (बैंक + खाता) - (शुरुआती + जेब रीलोड)! */
        var winRate = st.trades > 0 ? ((st.wins / st.trades) * 100) : 0;
        var nextOrd = (isFinite(livePx) && livePx > 0) ? rbCalcRealDeltaOrder(st.fund, livePx, rplBot.leverage, symObj, rplBot.autoLevBoost) : { lots: 0, lev: rplBot.leverage, liqPct: 0.0375, boosted: false };
        arr.push({
          id: meta.id, name: meta.name, short: meta.short, color: meta.color,
          startFund: st.startFund, fund: st.fund, liveFund: liveFund,
          bankLocked: bankLocked, totalWorth: totalWorth, bankWithdrawCount: st.bankWithdrawCount || 0,
          nextLots: nextOrd.lots,
          nextLev: nextOrd.lev,
          nextLiqPct: nextOrd.liqPct,
          nextBoosted: !!nextOrd.boosted,
          maxLotsUsed: st.maxLotsUsed || 0,
          tslSaves: st.tslSaves || 0,
          liqHits: st.liqHits || 0,
          bankPendingInr: Number(st.bankPendingInr || 0),
          compChance1Inr: Number(st.compChance1Inr || 0),
          compChance2Inr: Number(st.compChance2Inr || 0),
          activeChanceSlot: Number(st.activeChanceSlot || 0),
          zeroCount: st.zeroCount || 0,
          totalReloadedInr: st.totalReloadedInr || 0,
          pocketReloadedInr: pocketReload,
          bankReloadedInr: bankReload,
          totalInvestedInr: totalInvested,
          feesInr: Number(st.feesInr || 0),
          fundingInr: Number(st.fundingInr || 0),
          maxDdPct: Number(st.maxDdPct || 0),
          curDdPct: Number(st.curDdPct || 0),
          ddHalted: !!st.ddHalted,
          ddSkips: Number(st.ddSkips || 0),
          qualified: Number(st.maxDdPct || 0) <= DSM_DD_QUALIFY_MAX,
          status: st.status,
          trades: st.trades, wins: st.wins, losses: st.losses, winRate: winRate,
          realizedInr: st.pnlInr, floatInr: floatInr, totalInr: totalInr,
          maxDd: st.maxDd || 0, openPos: openPos
        });
      }
      arr.sort(function(a, b) {
        if (b.totalWorth !== a.totalWorth) return b.totalWorth - a.totalWorth;
        return b.winRate - a.winRate;
      });
      return arr;
    }

    window.start14DayReplayAutoBot = async function(tfId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (rplBot.loading || rplBot.matrixBusy) return;
      var useTf = tfId || rplBot.selectedTf || '1h';
      rplBot.selectedTf = useTf;
      rplBot.startFundInr = Math.min(RB_MAX_FUND_INR, Math.max(100, Number(rplBot.startFundInr) || 500));
      rplBot.loading = true;
      var rTagLbl = rplBot.rangeMode === '2025_1y' ? '2025 (1 साल)' : (rplBot.rangeMode === '2025_now' ? '2025→आज' : '14 दिन');
      rplBot.loadingMsg = useTf + ' पर ' + rTagLbl + ' की असली डेल्टा कैंडल लोड हो रही हैं...';
      syncReplayBotChrome();
      renderReplayBotPanel();

      if (currentTf !== useTf && TF_MAP[useTf]) {
        currentTf = useTf;
        try { window.__dsmLS.setItem('dsm_clean_tf_v1', currentTf); } catch (e) {}
        if (typeof elTfMiniLbl !== 'undefined' && elTfMiniLbl) elTfMiniLbl.textContent = currentTf;
        if (typeof elTfPopCur !== 'undefined' && elTfPopCur) elTfPopCur.textContent = currentTf;
        if (typeof renderTfGrid === 'function') renderTfGrid();
      if (typeof syncChartTypeUi === 'function') syncChartTypeUi();
      }

      var symObj = getSymObj();
      var res = await fetchExact14DayCandles(symObj, useTf);
      rplBot.loading = false;
      rplBot.loadingMsg = '';

      if (!res || !res.bars || res.bars.length < 36) {
        showSmartToast('14 दिन का डेटा लोड नहीं हो सका');
        syncReplayBotChrome();
        renderReplayBotPanel();
        return;
      }

      replayState.active = true;
      replayState.allCandles = res.bars.slice();
      if (!replayState.speed || replayState.speed === 'real') replayState.speed = '1';
      var total14d = res.bars.length - 1 - res.cutIdx;
      rbResetSession(total14d, res.bars[res.cutIdx].time);
      rplBot.enabled = true;

      commitReplayCutAt(res.cutIdx);
      syncReplayBotChrome();
      renderReplayBotPanel();
      var rTagDone = rplBot.rangeMode === '2025_1y' ? '2025 (1 साल)' : (rplBot.rangeMode === '2025_now' ? '2025→आज' : '14 दिन');
      showSmartToast('🔄 ' + rTagDone + ' (' + useTf + ' · ' + total14d + ' कैंडल · ' + rplBot.leverage + 'x · ' + res.src + ') शुरू!');
    };
    window.start7DayReplayAutoBot = window.start14DayReplayAutoBot;

    window.fastForward14DayReplay = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active || !replayState.futureCandles.length) {
        window.start14DayReplayAutoBot(rplBot.selectedTf, null).then(function() {
          setTimeout(function() { window.fastForward14DayReplay(); }, 180);
        });
        return;
      }
      pauseReplayTimer();
      replayState.phase = 'paused';
      rplBot.enabled = true;
      rplBot.fastRunning = true;
      syncReplayBotChrome();

      if (replayState.curTarget) {
        var t = replayState.curTarget;
        var cur = candles[candles.length - 1];
        cur.high = t.high; cur.low = t.low; cur.close = t.close; cur.volume = t.volume;
        replayState.curTarget = null;
        replayState.tickPath = [];
        replayState.tickIdx = 0;
      }

      var symObj = getSymObj();
      var startLen = candles.length;
      while (replayState.futureCandles.length) {
        var nxt = replayState.futureCandles.shift();
        candles.push(nxt);
      }
      var stArr = computeAutoSupertrend(candles);
      var st100Arr = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(candles, symObj.id) : null;
      for (var i = Math.max(26, startLen); i < candles.length; i++) {
        rbStepBarOnState(rplBot, candles, i, symObj, stArr, true, st100Arr);
        if (rplBot.startTimeSec > 0 && candles[i].time >= rplBot.startTimeSec) {
          rplBot.done14dBars = Math.min(rplBot.total14dBars || candles.length, rplBot.done14dBars + 1);
        }
      }
      rplBot.lastBarTimeProcessed = candles[candles.length - 1].time;
      rplBot.fastRunning = false;

      supertrendCache = stArr;
      var lastB = candles[candles.length - 1];
      symObj.price = lastB.close;
      if (lwChart && candleSeries) {
        candleSeries.setData(candles.map(function(b) { return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }; }));
        syncMainVolumeAll();
      }
      updateHudTop();
      updateHudCandle(lastB);
      updateLiveOverlay();
      renderDrawings();
      updateReplayBarUi();
      syncReplayBotChrome();
      renderReplayBotPanel();

      var ranked = rbGetRankedStrategies(rplBot.statsByStrat, rplBot.openByStrat, symObj, lastB.close);
      if (typeof scheduleReplayBankUiSync === 'function') scheduleReplayBankUiSync(true, true);
      showSmartToast('🏆 14D टेस्ट पूरा! #1: ' + ranked[0].name + ' (₹' + rplBot.startFundInr + ' → ₹' + ranked[0].totalWorth.toFixed(0) + ' · बैंक ₹' + Math.round(ranked[0].bankLocked || 0) + ')');
    };
    window.fastForward7DayReplay = window.fastForward14DayReplay;

    /* ================= DEDICATED REPLAY COMPOUNDING BANK (1x TO 5000x LIVE SYNC) ================= */
    function getReplayBankTotals(tabKey) {
      var tab = tabKey || rplBot.bankTab || 'all';
      var symObj = getSymObj();
      var livePx = candles.length ? candles[candles.length - 1].close : (symObj.price || symObj.seed);
      var ranked = rbGetRankedStrategies(rplBot.statsByStrat, rplBot.openByStrat, symObj, livePx);

      var locked = 0, active = 0, start = 0, pocketRel = 0, bankRel = 0, pending = 0, feesTot = 0, fundTot = 0, zeros = 0, withdrawals = 0, trades = 0, wins = 0;
      for (var i = 0; i < ranked.length; i++) {
        var r = ranked[i];
        if (tab !== 'all' && r.id !== tab) continue;
        locked += Number(r.bankLocked || 0);
        active += Number(r.liveFund || 0);
        start  += Number(r.startFund || rplBot.startFundInr || 2000);
        pocketRel += Number(r.pocketReloadedInr || 0);
        bankRel += Number(r.bankReloadedInr || 0);
        pending += Number(r.bankPendingInr || 0);
        feesTot += Number(r.feesInr || 0);
        fundTot += Number(r.fundingInr || 0);
        zeros += Number(r.zeroCount || 0);
        withdrawals += Number(r.bankWithdrawCount || 0);
        trades += Number(r.trades || 0);
        wins   += Number(r.wins || 0);
      }
      var totalInvested = Number((start + pocketRel).toFixed(2));
      var netWorth = Number((locked + active).toFixed(2));
      var trueNetProfit = Number((netWorth - totalInvested).toFixed(2));
      var growthPct = totalInvested > 0 ? ((trueNetProfit / totalInvested) * 100) : 0;
      var winRate = trades > 0 ? Math.round((wins / trades) * 100) : 0;
      return {
        tab: tab,
        lockedInr: Number(locked.toFixed(2)),
        activeFundInr: Number(active.toFixed(2)),
        startFundInr: Number(start.toFixed(2)),
        pocketReloadedInr: Number(pocketRel.toFixed(2)),
        bankReloadedInr: Number(bankRel.toFixed(2)),
        totalInvestedInr: totalInvested,
        pendingInr: Number(pending.toFixed(2)),
        feesInr: Number(feesTot.toFixed(2)),
        fundingInr: Number(fundTot.toFixed(2)),
        zeroCount: zeros,
        netWorthInr: netWorth,
        trueNetProfitInr: trueNetProfit,
        growthPct: growthPct,
        withdrawals: withdrawals,
        trades: trades,
        wins: wins,
        winRate: winRate,
        ranked: ranked
      };
    }

    function syncReplayBankHandleNow(pulseHit) {
      var elTxt = document.getElementById('dsmReplayBankHandleTxt');
      var elH = document.getElementById('dsmReplayBankPullHandle');
      if (!elTxt) return;
      var tot = getReplayBankTotals('all');
      var rLock = Number(tot.lockedInr || 0);
      elTxt.textContent = rLock >= 100000 ? ('₹' + (rLock / 100000).toFixed(1) + 'L') : ('₹' + Math.round(rLock).toLocaleString('en-IN'));
      if (elH) {
        elH.classList.toggle('open', !!rplBot.bankOpen);
        elH.classList.toggle('running', !!(replayState.active && replayState.phase === 'playing' && rplBot.enabled));
        if (pulseHit) {
          elH.classList.add('pulse-hit');
          setTimeout(function() { if (elH) elH.classList.remove('pulse-hit'); }, 320);
        }
      }
    }

    function scheduleReplayBankUiSync(forceNow, pulseHit) {
      var now = Date.now();
      if (forceNow || (now - (rplBot.bankLastUiMs || 0) >= 80)) {
        rplBot.bankLastUiMs = now;
        if (rplBot.bankUiTimer) { clearTimeout(rplBot.bankUiTimer); rplBot.bankUiTimer = null; }
        syncReplayBankHandleNow(pulseHit);
        if (rplBot.bankOpen) renderReplayBankDrawer();
        return;
      }
      if (!rplBot.bankUiTimer) {
        rplBot.bankUiTimer = setTimeout(function() {
          rplBot.bankUiTimer = null;
          rplBot.bankLastUiMs = Date.now();
          syncReplayBankHandleNow(pulseHit);
          if (rplBot.bankOpen) renderReplayBankDrawer();
        }, 85);
      }
    }

    function renderReplayBankDrawer() {
      var body = document.getElementById('dsmReplayBankBody');
      if (!body) return;
      var curTab = rplBot.bankTab || 'all';
      ['all', 'dsmautobot', 'st1001'].forEach(function(k) {
        var b = document.getElementById('rbnkTab_' + k);
        if (b) b.classList.toggle('active', curTab === k);
      });

      var curSpd = replayState.speed === 'real' ? 1 : (Number(replayState.speed) || 1);
      var subEl = document.getElementById('rbnkHeadSub');
      if (subEl) {
        var rmLbl = 'शुद्ध फ्यूचर्स ' + rplBot.leverage + 'x · दोनों बॉट ज़ीरो शक्ति (स्टैंड-बाय)';
        subEl.textContent = 'गति ' + curSpd + 'x · ' + rmLbl + ' · 33.33% × 3 · न्यूनतम ₹500 बैंक';
      }

      var tot = getReplayBankTotals(curTab);
      var rows = (rplBot.bankLedger || []).filter(function(r) {
        return curTab === 'all' || r.stratId === curTab;
      });

      var ledgerHtml = rows.length
        ? rows.slice(0, 80).map(function(r) {
            var isRelOut = (r.kind === 'BANK_RELOAD' || Number(r.withdrawnInr) < 0);
            return '<tr>' +
              '<td>' + fmtIstTime(r.tsSec) + '</td>' +
              '<td>' + r.stratShort + (isRelOut ? ' (बैंक→खाता रीलोड)' : (' (+' + r.roiPct + '%)')) + '<br><span style="color:#94A3B8;font-size:8px;">' + (isRelOut ? 'खाता ज़ीरो होने पर बैंक से भराई' : ('मार्जिन ₹' + Math.round(r.marginInr) + ' · शुद्ध लाभ +₹' + Math.round(r.profitInr))) + '</span></td>' +
              '<td style="color:' + (isRelOut ? '#FF9F1C' : '#00FFAA') + ';">' + (isRelOut ? '-' : '+') + '₹' + Math.round(Math.abs(r.withdrawnInr)).toLocaleString('en-IN') + '</td>' +
              '<td style="color:#FFE047;">₹' + Math.round(r.fundAfterInr).toLocaleString('en-IN') + '</td>' +
            '</tr>';
          }).join('')
        : '<tr><td colspan="4" style="text-align:center;color:#94A3B8;padding:14px;">अभी कोई रीप्ले निकासी दर्ज नहीं हुई है। 14 दिन रीप्ले शुरू करें — हर 200% मुनाफे पर 1/3 हिस्सा यहाँ लाइव जमा होगा!</td></tr>';

      var stratSplitHtml = '';
      if (curTab === 'all') {
        stratSplitHtml = '<div class="bnk-card">' +
          '<div class="bk-card-hd"><span style="color:#7CE8FF;">📊 दोनों रणनीतियों का अलग-अलग बैंक हिसाब</span></div>' +
          '<div class="bnk-split-grid">' +
          tot.ranked.map(function(it) {
            return '<div class="bnk-sbox" style="border-color:rgba(0,229,255,0.35);">' +
              '<span class="bnk-sk" style="color:#FFE047;">' + it.short + ' (' + it.trades + ' ट्रेड · ' + it.winRate.toFixed(0) + '%)</span>' +
              '<span class="bnk-sv up" style="font-size:12px;">🏦 बैंक: ₹' + Math.round(it.bankLocked || 0).toLocaleString('en-IN') + '</span>' +
              '<span style="display:block;font-size:9px;color:#CBD5E1;margin-top:2px;">सक्रिय खाता: ₹' + Math.round(it.liveFund).toLocaleString('en-IN') + ' (' + (it.bankWithdrawCount || 0) + ' विड्रॉल)</span>' +
              '<span style="display:block;font-size:8.5px;font-weight:900;margin-top:2px;color:#00FFAA;">⚡ 100% पूंजी सक्रिय</span>' +
            '</div>';
          }).join('') +
          '</div></div>';
      }

      body.innerHTML =
        '<div class="bnk-passbook replay">' +
          '<div class="bnk-pb-top">' +
            '<span style="color:#7CE8FF;">⏪ रीप्ले कम्पाउंडिंग बैंक पासबुक (' + curSpd + 'x लाइव)</span>' +
            '<span style="color:' + (tot.growthPct >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (tot.growthPct >= 0 ? '+' : '') + tot.growthPct.toFixed(1) + '% कुल ग्रोथ</span>' +
          '</div>' +
          '<div>' +
            '<div style="font-size:9.5px;color:#CBD5E1;font-weight:800;">रीप्ले बैंक में सुरक्षित लॉक जमा (100% नुकसान में भी सुरक्षित)</div>' +
            '<div class="bnk-big-bal" style="color:#7CE8FF;">₹' + tot.lockedInr.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</div>' +
            '<div class="bnk-big-sub">' +
              '<span>≈ $' + (tot.lockedInr / USD_INR).toFixed(2) + ' USD · ' + tot.withdrawals + ' बार ऑटो निकासी</span>' +
              '<span style="color:#FFE047;">नेटवर्थ: ₹' + Math.round(tot.netWorthInr).toLocaleString('en-IN') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="bnk-split-grid">' +
            '<div class="bnk-sbox">' +
              '<span class="bnk-sk">सक्रिय खाता · बैंक कतार</span>' +
              '<span class="bnk-sv gold">₹' + tot.activeFundInr.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</span>' +
              '<span style="display:block;font-size:8.1px;color:#7CE8FF;margin-top:2px;">' + (curTab === 'all' ? ('कतार: ' + tot.ranked.map(function(x) { return x.short + ' ₹' + Math.round(x.bankPendingInr || 0); }).join(' + ') + ' (प्रति खाता ₹500)') : ('कतार: ₹' + Math.round(tot.pendingInr || 0) + ' / ₹500')) + '</span>' +
            '</div>' +
            '<div class="bnk-sbox">' +
              '<span class="bnk-sk">असली शुद्ध मुनाफा (रीलोड घटाकर)</span>' +
              '<span class="bnk-sv ' + (tot.trueNetProfitInr >= 0 ? 'up' : 'dn') + '" style="color:' + (tot.trueNetProfitInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(tot.trueNetProfitInr) + '</span>' +
              '<span style="display:block;font-size:8.4px;color:#CBD5E1;margin-top:2px;">' + tot.trades + ' ट्रेड · ' + tot.winRate + '% जीत (' + tot.wins + 'W/' + (tot.trades - tot.wins) + 'L)</span>' +
            '</div>' +
            '<div class="bnk-sbox">' +
              '<span class="bnk-sk">जेब से कुल पूंजी (शुरुआती + रीलोड)</span>' +
              '<span class="bnk-sv">₹' + Math.round(tot.totalInvestedInr).toLocaleString('en-IN') + '</span>' +
              '<span style="display:block;font-size:8.2px;color:#94A3B8;margin-top:2px;">शुरुआती ₹' + Math.round(tot.startFundInr) + ' + जेब ₹' + Math.round(tot.pocketReloadedInr) + '</span>' +
            '</div>' +
            '<div class="bnk-sbox">' +
              '<span class="bnk-sk">बैंक रीलोड · कुल चार्ज (फीस+फंडिंग)</span>' +
              '<span class="bnk-sv" style="color:#FF9F1C;">₹' + Math.round(tot.bankReloadedInr).toLocaleString('en-IN') + ' (' + tot.zeroCount + 'x ज़ीरो)</span>' +
              '<span style="display:block;font-size:8.2px;color:#FF8095;margin-top:2px;">फीस ₹' + Math.round(tot.feesInr) + ' + 8h फंडिंग ₹' + Math.round(tot.fundingInr) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        stratSplitHtml +

        '<div class="bnk-card">' +
          '<div class="bk-row" style="padding:5px 7px;">' +
            '<div>' +
              '<span class="bk-row-t">⚡ 33.33% ऑटो रीप्ले बैंक (न्यूनतम ₹500 · मैक्स असीमित)</span>' +
              '<span class="bk-row-s">1x से 5000x तक हर ट्रेड पर तुरंत बैंक लॉक + शेष खाता अपडेट</span>' +
            '</div>' +
            '<button class="bk-tog ' + (rplBot.bankAutoWithdraw !== false ? 'on' : '') + '" onclick="toggleReplayBankAutoRule(event)">' + (rplBot.bankAutoWithdraw !== false ? 'ON' : 'OFF') + '</button>' +
          '</div>' +
          '<div class="bnk-btn-row">' +
            '<button class="bnk-act-btn green" onclick="copyReplayBankStatement(event)">📋 रीप्ले पासबुक कॉपी</button>' +
            '<button class="bnk-act-btn gold" onclick="closeReplayBankDrawer(event);toggleReplayBotPanel(event);">🏆 14D रीप्ले पैनल</button>' +
          '</div>' +
        '</div>' +

        buildContractSpecsSectionHtml('replayBank', tot.activeFundInr, 'रीप्ले बैंक कॉन्ट्रैक्ट व ऑटो लॉट नियम', true) +
        '<div class="bnk-card">' +
          '<div class="bk-card-hd"><span style="color:#7CE8FF;">📜 रीप्ले बैंक विड्रॉल लेजर (' + rows.length + ' रसीदें)</span><span style="color:#94A3B8;font-size:8.6px;">समय · लाभ% · निकासी · शेष खाता</span></div>' +
          '<div class="bnk-ledger-wrap"><table class="bnk-tbl"><thead><tr><th>कैंडल समय</th><th>रणनीति / लाभ</th><th>बैंक जमा</th><th>शेष खाता</th></tr></thead><tbody>' + ledgerHtml + '</tbody></table></div>' +
        '</div>';
    }

    window.toggleReplayBankDrawer = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.toggleDsmBankDrawer === 'function') { window.toggleDsmBankDrawer(ev); return; }
      if (dsmBankOpen) window.closeDsmBankDrawer();
      rplBot.bankOpen = !rplBot.bankOpen;
      if (rplBot.bankOpen && typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept('replaybank');
      var bd = document.getElementById('dsmReplayBankBackdrop');
      if (bd) bd.classList.toggle('open', rplBot.bankOpen);
      if (rplBot.bankOpen) renderReplayBankDrawer();
      syncReplayBankHandleNow(false);
    };

    window.closeReplayBankDrawer = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.bankOpen = false;
      var bd = document.getElementById('dsmReplayBankBackdrop');
      if (bd) bd.classList.remove('open');
      syncReplayBankHandleNow(false);
    };

    window.setReplayBankTab = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.bankTab = (tab === 'dsmautobot' || tab === 'st1001') ? tab : 'all';
      renderReplayBankDrawer();
    };

    window.toggleReplayBankAutoRule = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.bankAutoWithdraw = (rplBot.bankAutoWithdraw === false);
      renderReplayBankDrawer();
      showSmartToast(rplBot.bankAutoWithdraw ? '⏪ रीप्ले बैंक 200% → 1/3 ऑटो निकासी चालू' : '⏸ रीप्ले बैंक ऑटो निकासी बंद');
    };

    window.toggleReplayStInstant = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.stPureCloseLoop = !(rplBot.stPureCloseLoop !== false);
      rplBot.stInstantExec = !rplBot.stPureCloseLoop;
      renderReplayBotPanel();
      showSmartToast(rplBot.stPureCloseLoop
        ? '🔄 ST(100,1) शुद्ध क्लोज़-टू-क्लोज़ रिवर्सल लूप ON (हरा क्लोज़ BUY ↔ लाल क्लोज़ SELL)'
        : '🚀 ST(100,1) 1:3 TSL + क्रॉसओवर मोड ON');
    };

    window.setReplayRangeMode = function(rMode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (rMode !== '2025_1y' && rMode !== '2025_now' && rMode !== '14d') rMode = '2025_1y';
      rplBot.rangeMode = rMode;
      renderReplayBotPanel();
      var lbl = rMode === '2025_1y' ? '1 जन 2025 – 31 दिस 2025 (1 साल)' : (rMode === '2025_now' ? '1 जन 2025 – आज तक' : 'पिछले 14 दिन');
      showSmartToast('📅 रीप्ले अवधि चुनी: ' + lbl);
    };

    window.toggleReplayAutoReload = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.autoReloadLowFund = !rplBot.autoReloadLowFund;
      renderReplayBotPanel();
      showSmartToast(rplBot.autoReloadLowFund ? '🔄 कम फंड पर ऑटो-रीलोड ₹500 ON (पूरे साल निरंतर रिवर्सल)' : '🛡 कम फंड पर सख्त डेल्टा लॉक (ऑटो-रीलोड OFF)');
    };

    window.toggleReplayPatternEntryMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.patternEntryMode = (rplBot.patternEntryMode === 'retest') ? 'breakout' : 'retest';
      renderReplayBotPanel();
      showSmartToast(rplBot.patternEntryMode === 'retest'
        ? '🔄 पैटर्न एंट्री मोड: ब्रेकआउट के बाद रीटेस्ट कन्फर्मेशन'
        : '⚡ पैटर्न एंट्री मोड: सीधी पक्की ब्रेकआउट क्लोज़िंग');
    };

    window.toggleReplayChopFilter = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.chopFilterEnabled = !rplBot.chopFilterEnabled;
      renderReplayBotPanel();
      showSmartToast(rplBot.chopFilterEnabled
        ? '🛡 साइडवेज़/चॉप सुरक्षा फ़िल्टर ON (नकली पलटी व फालतू फीस कम होगी)'
        : '🔄 साइडवेज़ फ़िल्टर OFF (शुद्ध हर पलटी सुपरट्रेंड 100,1)');
    };

    window.toggleReplayMakerFee = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.useMakerFee = !rplBot.useMakerFee;
      renderReplayBotPanel();
      showSmartToast(rplBot.useMakerFee
        ? '💸 मेकर लिमिट फीस ON (0.02% + 18% GST · 60% फीस बचत!)'
        : '💸 टेकर मार्केट फीस ON (0.05% + 18% GST)');
    };

    window.toggleReplayBankFirstReload = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.bankFirstReload = !(rplBot.bankFirstReload !== false);
      renderReplayBotPanel();
      showSmartToast(rplBot.bankFirstReload
        ? '🏦 रीलोड स्रोत: पहले रीप्ले बैंक से, खाली होने पर जेब से'
        : '👛 रीलोड स्रोत: सीधे जेब से नया फंड (कुल पूंजी में जुड़ेगा)');
    };

    window.toggleReplayStepTsl = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.stepTslEnabled = !(rplBot.stepTslEnabled !== false);
      renderReplayBotPanel();
      showSmartToast(rplBot.stepTslEnabled ? '🛡 चरणबद्ध TSL ON (1:2→1:1 · 1:3→1:2 · 1:4→1:3)' : '🔄 चरणबद्ध TSL OFF (केवल पलटी पर एग्जिट)');
    };

    window.copyReplayBankStatement = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var tot = getReplayBankTotals(rplBot.bankTab || 'all');
      var lines = [
        'DSM REPLAY COMPOUNDING BANK (शुद्ध फ्यूचर्स)',
        'बैंक में सुरक्षित लॉक: ₹' + tot.lockedInr + ' | सक्रिय खाता: ₹' + tot.activeFundInr + ' | कुल नेटवर्थ: ₹' + tot.netWorthInr
      ];
      var rows = rplBot.bankLedger || [];
      for (var i = 0; i < Math.min(40, rows.length); i++) {
        var r = rows[i];
        lines.push((i + 1) + ') ' + fmtIstTime(r.tsSec) + ' | ' + r.stratShort + ' (+' + r.roiPct + '%) | बैंक +₹' + r.withdrawnInr + ' | शेष खाता ₹' + r.fundAfterInr);
      }
      var txt = lines.join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(function() {});
      showSmartToast('📋 रीप्ले बैंक पासबुक कॉपी हो गई!');
    };

    /* Touch Swipe-Down on Replay Bank Handle & Swipe-Up on Grab Bar */
    (function bindReplayBankSwipe() {
      var hEl = document.getElementById('dsmReplayBankPullHandle');
      var gEl = document.getElementById('dsmReplayBankGrabFoot');
      var sy = 0;
      if (hEl) {
        hEl.addEventListener('touchstart', function(ev) {
          if (ev.touches && ev.touches.length) sy = ev.touches[0].clientY;
        }, { passive: true });
        hEl.addEventListener('touchend', function(ev) {
          if (ev.changedTouches && ev.changedTouches.length) {
            if (ev.changedTouches[0].clientY - sy > 24 && !rplBot.bankOpen) window.toggleReplayBankDrawer();
          }
        }, { passive: true });
      }
      if (gEl) {
        gEl.addEventListener('touchstart', function(ev) {
          if (ev.touches && ev.touches.length) sy = ev.touches[0].clientY;
        }, { passive: true });
        gEl.addEventListener('touchend', function(ev) {
          if (ev.changedTouches && ev.changedTouches.length) {
            if (ev.changedTouches[0].clientY - sy < -24 && rplBot.bankOpen) window.closeReplayBankDrawer();
          }
        }, { passive: true });
      }
    })();


    window.runAll4Tf14DayMatrix = async function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (rplBot.matrixBusy) return;
      rplBot.startFundInr = Math.min(RB_MAX_FUND_INR, Math.max(100, Number(rplBot.startFundInr) || 500));
      rplBot.matrixBusy = true;
      rplBot.matrixProgress = 5;
      rplBot.matrixStatus = 'चारों टाइमफ्रेम (1h, 30m, 15m, 5m) का 14 दिन डेटा लोड हो रहा है...';
      rplBot.tab = 'matrix';
      syncReplayBotChrome();
      renderReplayBotPanel();

      var symObj = getSymObj();
      var byTf = {};
      var combined = {};
      for (var m = 0; m < RB_STRAT_META.length; m++) {
        combined[RB_STRAT_META[m].id] = {
          id: RB_STRAT_META[m].id,
          startFund: rplBot.startFundInr * RB_TFS.length,
          fund: rplBot.startFundInr * RB_TFS.length,
          status: 'READY', tslSaves: 0, liqHits: 0, maxLotsUsed: 0,
          trades: 0, wins: 0, losses: 0, pnlInr: 0, grossWin: 0, grossLoss: 0, maxDd: 0
        };
      }

      for (var ti = 0; ti < RB_TFS.length; ti++) {
        var tf = RB_TFS[ti];
        rplBot.matrixStatus = (ti + 1) + '/4 · ' + tf.lbl + ' (' + tf.bars + ' कैंडल · ₹' + rplBot.startFundInr + ' · ' + rplBot.leverage + 'x) स्कैन...';
        rplBot.matrixProgress = Math.round(((ti + 0.35) / RB_TFS.length) * 100);
        renderReplayBotPanel();

        var res = await fetchExact14DayCandles(symObj, tf.id);
        var bars = res.bars;
        var stArr = computeAutoSupertrend(bars);
        var st100Arr = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(bars, symObj.id) : null;
        var simState = { openByStrat: {}, statsByStrat: rbFreshStratStats(rplBot.startFundInr), closedTrades: [] };
        for (var bi = res.cutIdx; bi < bars.length; bi++) {
          rbStepBarOnState(simState, bars, bi, symObj, stArr, false, st100Arr);
        }
        var lastPx = bars[bars.length - 1].close;
        var ranked = rbGetRankedStrategies(simState.statsByStrat, simState.openByStrat, symObj, lastPx);
        byTf[tf.id] = {
          tfId: tf.id,
          barsCount: bars.length - res.cutIdx,
          src: res.src,
          ranked: ranked,
          winner: ranked[0]
        };

        for (var rk = 0; rk < ranked.length; rk++) {
          var rItem = ranked[rk];
          var c = combined[rItem.id];
          c.trades += rItem.trades;
          c.wins += rItem.wins;
          c.losses += rItem.losses;
          c.tslSaves += rItem.tslSaves;
          c.liqHits += rItem.liqHits;
          if (rItem.maxLotsUsed > c.maxLotsUsed) c.maxLotsUsed = rItem.maxLotsUsed;
          c.pnlInr = Number((c.pnlInr + rItem.totalInr).toFixed(2));
          c.fund = Number((c.startFund + c.pnlInr).toFixed(2));
          if (rItem.maxDd > c.maxDd) c.maxDd = rItem.maxDd;
        }
        rplBot.matrixProgress = Math.round(((ti + 1) / RB_TFS.length) * 100);
      }

      var overallRanked = rbGetRankedStrategies(combined, null, symObj, 0);
      rplBot.matrixResults = {
        sym: symObj.id,
        startFund: rplBot.startFundInr,
        leverage: rplBot.leverage,
        ts: Date.now(),
        byTf: byTf,
        overall: overallRanked
      };
      rplBot.matrixBusy = false;
      rplBot.matrixStatus = '';
      syncReplayBotChrome();
      renderReplayBotPanel();
      showSmartToast('🏆 14D (' + rplBot.leverage + 'x · 100%) विजेता: ' + overallRanked[0].name + ' (' + fmtSignedInr(overallRanked[0].totalInr) + ')');
    };
    window.runAll4Tf7DayMatrix = window.runAll4Tf14DayMatrix;

    function v67SyncReplaySplitLayout() {
      if (document.body) document.body.classList.remove('v67-rpl-split');
      if (!elRplBotPanel) return;
      elRplBotPanel.style.top = '';
    }

    window.toggleReplayBotPanel = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (rplBot.panelOpen) { closeReplayBotPanel(); return; }
      rplBot.panelOpen = true;
      if (['1h','30m','15m','5m'].indexOf(currentTf) !== -1) rplBot.selectedTf = currentTf;
      syncReplayBotPattiPos();
      if (typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept('replaybot');
      if (elRplBotBackdrop) elRplBotBackdrop.classList.add('open');
      var _rBtnO = document.getElementById('replayBtn');
      if (_rBtnO) _rBtnO.classList.add('active');
      v67SyncReplaySplitLayout();
      syncReplayBotChrome();
      renderReplayBotPanel();
    };

    window.closeReplayBotPanel = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.panelOpen = false;
      if (elRplBotBackdrop) elRplBotBackdrop.classList.remove('open');
      var _rBtnC = document.getElementById('replayBtn');
      if (_rBtnC && (!replayState || !replayState.active)) _rBtnC.classList.remove('active');
      v67SyncReplaySplitLayout();
    };

    window.toggleReplayBotFull = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.fullscreen = !rplBot.fullscreen;
      if (elRplBotPanel) elRplBotPanel.classList.toggle('fullscreen', rplBot.fullscreen);
      v67SyncReplaySplitLayout();
    };

    window.toggleReplayAutoBotRun = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active) { window.toggleReplayBotPanel(); return; }
      rplBot.enabled = !rplBot.enabled;
      rplBot.userPausedBot = !rplBot.enabled;
      if (rplBot.enabled && typeof window.dsmautospEnsureReplayInit === 'function') window.dsmautospEnsureReplayInit();
      syncReplayBotChrome();
      if (typeof updateReplayBarUi === 'function') updateReplayBarUi();
      renderDrawings();
      if (rplBot.panelOpen) renderReplayBotPanel();
      showSmartToast(rplBot.enabled ? '⚡ रीप्ले में DSMAUTOSP चालू (केवल फ्यूचर्स · 25x · 25% स्पाइक SL)' : '⏸ रीप्ले DSMAUTOSP रोका गया');
      return;
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active) {
        window.toggleReplayBotPanel();
        return;
      }
      rplBot.enabled = !rplBot.enabled;
      rplBot.userPausedBot = !rplBot.enabled;
      if (rplBot.enabled && (!rplBot.statsByStrat || !rplBot.statsByStrat.st1001)) {
        rbResetSession(replayState.futureCandles.length, candles.length ? candles[candles.length - 1].time : 0);
      }
      syncReplayBotChrome();
      renderDrawings();
      if (rplBot.panelOpen) renderReplayBotPanel();
      showSmartToast(rplBot.enabled ? '🤖 रीप्ले ऑटो-बॉट चालू हो गया!' : '⏸ रीप्ले ऑटो-बॉट रोका गया');
    };

    window.setReplayBotTab = function(t, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.tab = t;
      renderReplayBotPanel();
    };

    window.selectReplayBotTf = function(tfId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.selectedTf = tfId;
      renderReplayBotPanel();
    };

    window.selectReplayBotLev = function(levVal, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var lv = Math.max(5, Math.min(200, Number(levVal) || 25));
      rplBot.leverage = lv;
      syncReplayBotChrome();
      renderReplayBotPanel();
      var liqD = Math.max(0.4, (100 / lv) - 0.25).toFixed(2);
      showSmartToast('⚙ लेवरेज: ' + lv + 'x · लिक्विडेशन दूरी ~' + liqD + '%');
    };

    window.toggleReplayAutoLevBoost = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.autoLevBoost = !rplBot.autoLevBoost;
      renderReplayBotPanel();
      showSmartToast(rplBot.autoLevBoost
        ? '⚡ ऑटो लेवरेज ON (कम फंड पर 200x तक बढ़ेगा · लिक्विडेशन खतरा भी बढ़ेगा)'
        : '🛡 सख्त डेल्टा लॉक ON (1 लॉट से कम फंड = 0 एंट्री)');
    };

    window.toggleReplayCalcRules = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.useCalcRules = !rplBot.useCalcRules;
      renderReplayBotPanel();
      showSmartToast(rplBot.useCalcRules ? '🧮 रीप्ले कैलकुलेटर नियम ON (2% + 200% कंपाउंडिंग)' : '🧮 रीप्ले 100% फुल फंड मोड ON');
    };

    window.toggleReplayOpt100Mode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.optUnder100Mode = false;
      rplBot.replayInstMode = 'futures';
      renderReplayBotPanel();
      if (typeof scheduleReplayBankUiSync === 'function') scheduleReplayBankUiSync(true, false);
      showSmartToast('📈 रीप्ले केवल शुद्ध फ्यूचर्स (DSMAUTOBOT + सुपरट्रेंड 100,1) पर लॉक है');
    };

    window.setReplayBotLiveSpeed = function(spdVal, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.onReplaySpeedChange(String(spdVal));
    };

    window.onReplayBotCfgInput = function(field, val) {
      var v = Number(val);
      if (!isFinite(v)) return;
      if (field === 'fund') {
        rplBot.startFundInr = Math.min(RB_MAX_FUND_INR, Math.max(100, Math.round(v)));
        if (!replayState.active || rplBot.closedTrades.length === 0) rbResetSession(rplBot.total14dBars, rplBot.startTimeSec);
        if (v > RB_MAX_FUND_INR) showSmartToast('⛔ प्रत्येक स्ट्रेटजी को अधिकतम ₹500 ही मिलेंगे!');
        renderReplayBotPanel();
      }
      if (field === 'lev') {
        rplBot.leverage = Math.max(5, Math.min(200, Math.round(v)));
        syncReplayBotChrome();
        renderReplayBotPanel();
      }
    };

    function renderReplayBotPanel() {
      if (!elRbBody) return;
      if (typeof window.dsmautospRenderReplayPanel === 'function') {
        window.dsmautospRenderReplayPanel(elRbBody);
      }
      return;
      if (!elRbBody) return;
      var tL = document.getElementById('rbTabLive');
      var tM = document.getElementById('rbTabMatrix');
      var tT = document.getElementById('rbTabTrades');
      if (tL) tL.classList.toggle('active', rplBot.tab === 'live');
      if (tM) tM.classList.toggle('active', rplBot.tab === 'matrix');
      if (tT) tT.classList.toggle('active', rplBot.tab === 'trades');

      var symObj = getSymObj();
      var livePx = candles.length ? candles[candles.length - 1].close : (symObj.price || symObj.seed);
      var preview = rbCalcRealDeltaOrder(rplBot.startFundInr, livePx, rplBot.leverage, symObj);
      var curSpdNum = replayState.speed === 'real' ? 1 : (Number(replayState.speed) || 1);
      var out = '';

      if (rplBot.tab === 'live') {
        out += '<div class="rb-card">';
        var curRM = rplBot.rangeMode || '2025_1y';
        var curRMTitle = curRM === '2025_1y' ? '2025 (1 साल)' : (curRM === '2025_now' ? '2025→आज' : '14 दिन');
        out += '<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:900;color:#FFE047;">' +
               '<span>📅 ' + curRMTitle + ' रीप्ले · शुद्ध फ्यूचर्स</span>' +
               '<span style="color:#00FFAA;">' + '📐 DSM ट्रेंडलाइन + ⚡ ST फ्लिप (100%)' + '</span></div>';
        out += '<div class="rb-pill-row">' +
               '<button class="rb-mini-chip ' + (curRM === '2025_1y' ? 'active' : '') + '" onclick="setReplayRangeMode(\'2025_1y\',event)">📅 2025 (1Y)</button>' +
               '<button class="rb-mini-chip ' + (curRM === '2025_now' ? 'active' : '') + '" onclick="setReplayRangeMode(\'2025_now\',event)">📅 2025→आज</button>' +
               '<button class="rb-mini-chip ' + (curRM === '14d' ? 'gold-act' : '') + '" onclick="setReplayRangeMode(\'14d\',event)">⚡ 14 दिन</button>' +
               '</div>';

        out += '<div class="rb-tf-row">';
        for (var i = 0; i < RB_TFS.length; i++) {
          var tf = RB_TFS[i];
          out += '<button class="rb-tf-btn ' + (rplBot.selectedTf === tf.id ? 'active' : '') + '" onclick="selectReplayBotTf(\'' + tf.id + '\',event)">' +
                 '<span>' + tf.lbl + '</span><small>' + tf.bars + ' बार</small></button>';
        }
        out += '</div>';

        /* Quick Start Fund (25% = 4 Chances) & Leverage Selector (10x / 25x / 50x / 100x / 200x Official Delta Futures) */
        out += '<div style="font-size:8.6px;font-weight:900;color:#CBD5E1;display:flex;justify-content:space-between;">' +
               '<span>💰 शुरुआती पूंजी (दोनों को ₹' + rplBot.startFundInr + ' - ₹' + rplBot.startFundInr + ' · 100% उपयोग)</span>' +
               '<span style="color:#FFE047;">' + symObj.id + ' $' + fmtPrice(livePx, symObj.id, false) + '</span></div>';
        out += '<div class="rb-pill-row">' +
               [500, 1000, 2500, 5000].map(function(fv) {
                 return '<button class="rb-mini-chip ' + (rplBot.startFundInr === fv ? 'active' : '') + '" onclick="onReplayBotCfgInput(\'fund\',' + fv + ')">₹' + fv + '</button>';
               }).join('') +
               '</div>';
        out += '<div style="font-size:8.4px;font-weight:900;color:#94A3B8;display:flex;justify-content:space-between;">' +
               '<span>⚙ लीवरेज (डेल्टा फ्यूचर्स आधिकारिक 200x तक)</span>' +
               '<span style="color:#00FFAA;">चुना: ' + rplBot.leverage + 'x</span></div>';
        out += '<div class="rb-pill-row">';
        for (var lvI = 0; lvI < RB_LEV_PRESETS.length; lvI++) {
          var lv = RB_LEV_PRESETS[lvI];
          out += '<button class="rb-mini-chip ' + (rplBot.leverage === lv ? 'gold-act' : '') + '" onclick="selectReplayBotLev(' + lv + ',event)">' + lv + 'x</button>';
        }
        out += '</div>';

        /* Exact Delta Exchange India Live Margin & Integer Lot Breakdown Box */
        out += '<div class="rb-delta-preview">' +
               '<div><span class="rb-dp-k">1 लॉट लागत</span><span class="rb-dp-v">₹' + preview.perLotTotalInr.toFixed(0) + ' ($' + preview.perLotTotalUsd.toFixed(2) + ')</span></div>' +
               '<div><span class="rb-dp-k">₹' + rplBot.startFundInr + ' में लॉट</span><span class="rb-dp-v ' + (preview.lots > 0 ? 'up' : 'dn') + '">' + preview.lots + ' लॉट</span></div>' +
               '<div><span class="rb-dp-k">मार्जिन लगेगा</span><span class="rb-dp-v gold">₹' + preview.usedTotalInr.toFixed(0) + ' ($' + preview.usedTotalUsd.toFixed(2) + ')</span></div>' +
               '<div><span class="rb-dp-k">~लिक्विडेशन</span><span class="rb-dp-v dn">' + (preview.liqPct * 100).toFixed(2) + '%</span></div>' +
               '</div>';

        out += '<div class="rb-act-grid">' +
               '<button class="rb-btn gold" style="height:26px;font-size:9px;" onclick="toggleReplayOpt100Mode(event)">📈 शुद्ध फ्यूचर्स लॉक (' + rplBot.leverage + 'x)</button>' +
               '<button class="rb-btn ' + (rplBot.useCalcRules ? 'green' : '') + '" style="height:26px;font-size:9px;" onclick="toggleReplayCalcRules(event)">' + (rplBot.useCalcRules ? '🧮 2% कंपाउंडिंग ON' : '🧮 100% फंड मोड') + '</button>' +
               '</div>';
        out += '<div class="rb-act-grid">' +
               '<button class="rb-btn ' + (rplBot.stPureCloseLoop !== false ? 'green' : 'gold') + '" style="height:26px;font-size:9px;" onclick="toggleReplayStInstant(event)">' + (rplBot.stPureCloseLoop !== false ? '🔄 ST क्लोज़ BUY↔SELL लूप' : '🛡 ST 1:3 TSL मोड') + '</button>' +
               '<button class="rb-btn" style="height:26px;font-size:9px;border-color:#00E5FF;color:#7CE8FF;background:rgba(0,229,255,0.12);" onclick="toggleReplayBankDrawer(event)">⏪ रीप्ले बैंक खोलें</button>' +
               '</div>';
        out += '<button class="rb-btn ' + (rplBot.autoLevBoost ? 'gold' : '') + '" style="height:26px;font-size:9.1px;border-color:' + (rplBot.autoLevBoost ? '#FF7A18' : '#00FFAA') + ';color:' + (rplBot.autoLevBoost ? '#FFE047' : '#00FFAA') + ';" onclick="toggleReplayAutoLevBoost(event)">' +
               (rplBot.autoLevBoost
                 ? '⚡ कम फंड नियम: ऑटो लेवरेज ON (200x तक · करीबी लिक्विडेशन)'
                 : '🛡 कम फंड नियम: सख्त डेल्टा लॉक (1 लॉट से कम = एंट्री बंद)') +
               '</button>';

        /* Live Running Speed Quick Strip (Change 1x..1000x anytime mid-trade!) */
        out += '<div style="font-size:8.6px;font-weight:900;color:#CBD5E1;display:flex;justify-content:space-between;">' +
               '<span>⚡ लाइव रनिंग गति (ट्रेड के बीच कभी भी बदलें)</span>' +
               '<span style="color:#00FFAA;">' + curSpdNum + 'x' + (curSpdNum === 1 ? ' (Live)' : '') + '</span></div>';
        out += '<div class="rb-pill-row">';
        for (var spI = 0; spI < RB_SPD_PRESETS.length; spI++) {
          var sp = RB_SPD_PRESETS[spI];
          out += '<button class="rb-mini-chip ' + (curSpdNum === sp ? 'active' : '') + '" onclick="setReplayBotLiveSpeed(' + sp + ',event)">' + sp + 'x</button>';
        }
        out += '</div>';

        out += '<div class="rb-act-grid">' +
               '<button class="rb-btn green" onclick="start14DayReplayAutoBot(\'' + rplBot.selectedTf + '\',event)">▶ ' + curRMTitle + ' लाइव शुरू</button>' +
               '<button class="rb-btn gold" onclick="fastForward14DayReplay(event)">⚡ पूरा ' + curRMTitle + ' तुरंत</button>' +
               '</div>';
        out += '<div class="rb-act-grid">' +
               '<button class="rb-btn ' + (rplBot.bankFirstReload !== false ? 'green' : 'gold') + '" style="height:25px;font-size:8.4px;" onclick="toggleReplayBankFirstReload(event)">' + (rplBot.bankFirstReload !== false ? '🏦 रीलोड: बैंक पहले' : '👛 रीलोड: जेब से') + '</button>' +
               '<button class="rb-btn ' + (rplBot.autoReloadLowFund ? 'green' : '') + '" style="height:25px;font-size:8.4px;" onclick="toggleReplayAutoReload(event)">' + (rplBot.autoReloadLowFund ? '🔄 ज़ीरो पर रीलोड ON' : '🛡 रीलोड OFF') + '</button>' +
               '</div>';
        out += '<div class="rb-act-grid">' +
               '<button class="rb-btn ' + (rplBot.chopFilterEnabled ? 'green' : '') + '" style="height:25px;font-size:8.3px;" onclick="toggleReplayChopFilter(event)">' + (rplBot.chopFilterEnabled ? '🛡 साइडवेज़ फ़िल्टर ON' : '🔄 साइडवेज़ फ़िल्टर OFF') + '</button>' +
               '<button class="rb-btn ' + (rplBot.useMakerFee ? 'gold' : '') + '" style="height:25px;font-size:8.3px;" onclick="toggleReplayMakerFee(event)">' + (rplBot.useMakerFee ? '💸 मेकर 0.02% ON' : '💸 टेकर 0.05%') + '</button>' +
               '</div>';

        out += '<button class="rb-btn" style="border-color:#FF3355;color:#FF4D6A;height:26px;font-size:9.3px;" onclick="resetAllWalletAndTrades500(event)">🗑 वॉलेट व सभी पुराने ट्रेड रीसेट करें (₹500)</button>';

        if (rplBot.loading) {
          out += '<div style="font-size:10px;font-weight:900;color:#FFE047;text-align:center;padding:4px;">⏳ ' + rplBot.loadingMsg + '</div>';
        } else if (rplBot.total14dBars > 0) {
          var pct = Math.min(100, Math.round((rplBot.done14dBars / Math.max(1, rplBot.total14dBars)) * 100));
          out += '<div style="display:flex;justify-content:space-between;font-size:9px;font-weight:800;color:#CBD5E1;font-family:ui-monospace,monospace;">' +
                 '<span>प्रगति (' + currentTf + ' · ' + curSpdNum + 'x): ' + rplBot.done14dBars + '/' + rplBot.total14dBars + ' कैंडल</span>' +
                 '<span style="color:#00FFAA;">' + pct + '%</span></div>' +
                 '<div class="rb-prog-bar"><div class="rb-prog-fill" style="width:' + pct + '%;"></div></div>';
        }
        out += '</div>';

        var ranked = rbGetRankedStrategies(rplBot.statsByStrat, rplBot.openByStrat, symObj, livePx);
        var maxFund = rplBot.startFundInr;
        for (var j = 0; j < ranked.length; j++) if (ranked[j].liveFund > maxFund) maxFund = ranked[j].liveFund;

        out += '<div class="rb-card">';
        out += '<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:900;color:#FFE047;">' +
               '<span>🧠 DSMAUTOBOT व ST(100,1) (₹' + rplBot.startFundInr + ' · ' + rplBot.leverage + 'x)</span>' +
               '<span style="color:#CBD5E1;">बंद: ' + rplBot.closedTrades.length + '</span></div>';

        for (var r = 0; r < ranked.length; r++) {
          var it = ranked[r];
          var isUp = it.totalInr >= 0;
          var barW = Math.max(4, Math.min(100, Math.round((it.liveFund / Math.max(1, maxFund)) * 100)));
          var badge = r === 0 && (it.trades > 0 || it.openPos) ? '👑 #1' : ('#' + (r + 1));
          var statusTxt = it.openPos
            ? ('<span style="color:' + (it.openPos.side === 'long' ? '#00FFAA' : '#FF4D6A') + ';">● ' + it.openPos.lots + 'L·' + it.openPos.leverage + 'x ' + fmtSignedInr(it.floatInr) + '</span>')
            : (it.nextLots < 1
                ? '<span style="color:#FF4D6A;">🔒 फंड &lt; 1L</span>'
                : (it.nextBoosted
                    ? '<span style="color:#FFE047;">⚡' + it.nextLev + 'x (' + it.nextLots + 'L·Liq ' + (it.nextLiqPct * 100).toFixed(2) + '%)</span>'
                    : '<span style="color:#94A3B8;">तैयार (' + it.nextLots + 'L·' + it.nextLev + 'x)</span>'));

          out += '<div class="rb-rank-row ' + (r === 0 && it.trades > 0 ? 'rank1 ' : '') + (isUp ? 'up' : 'dn') + '">' +
                 '<div class="rb-rk-top">' +
                   '<span class="rb-rk-name"><span style="color:#FFE047;">' + badge + '</span>' + it.name + '</span>' +
                   '<span class="rb-rk-pnl ' + (isUp ? 'up' : 'dn') + '">₹' + it.totalWorth.toFixed(0) + ' <small>(' + fmtSignedInr(it.totalInr) + ')</small></span>' +
                 '</div>' +
                 '<div style="display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:8.6px;font-weight:900;background:#04070D;border:1px solid #223047;border-radius:5px;padding:3px 6px;">' +
                   '<span style="color:#FFE047;">सक्रिय खाता: ₹' + Math.round(it.liveFund).toLocaleString('en-IN') + '</span>' +
                   '<span style="color:#7CE8FF;">🏦 बैंक: ₹' + Math.round(it.bankLocked || 0).toLocaleString('en-IN') + ' (कतार ₹' + Math.round(it.bankPendingInr || 0) + '/₹500)</span>' +
                 '</div>' +
                 '<div style="display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:8.4px;font-weight:900;background:#03060C;border:1px solid rgba(0,255,170,0.42);border-radius:5px;padding:3px 6px;">' +
                   '<span style="color:#00FFAA;">' + (it.id === 'dsmautobot' ? '📐 ट्रेंडलाइन ब्रेकआउट · नापा TP/SL' : '⚡ BUY↔SELL फ्लिप · SL = उल्टा सिग्नल') + '</span>' +
                   '<span style="color:#FFE047;">100% बैलेंस उपयोग</span>' +
                 '</div>' +
                 '<div style="display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:8.2px;font-weight:800;color:#CBD5E1;padding:0 2px;">' +
                   '<span style="color:#00FFAA;">मौका1: ₹' + Math.round(it.compChance1Inr || 0) + '</span>' +
                   '<span style="color:#FFE047;">मौका2: ₹' + Math.round(it.compChance2Inr || 0) + '</span>' +
                   '<span style="color:#7CE8FF;">सक्रिय: ' + (it.activeChanceSlot === 1 ? 'मौका 1' : (it.activeChanceSlot === 2 ? 'मौका 2' : '25% बेस')) + '</span>' +
                 '</div>' +
                 '<div style="display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:8px;font-weight:800;color:#94A3B8;padding:0 2px;">' +
                   '<span>जेब पूंजी: ₹' + Math.round(it.totalInvestedInr || it.startFund).toLocaleString('en-IN') + ' (बैंक रीलोड ₹' + Math.round(it.bankReloadedInr || 0) + ')</span>' +
                   '<span style="color:#FF8095;">चार्ज: ₹' + Math.round((it.feesInr || 0) + (it.fundingInr || 0)).toLocaleString('en-IN') + '</span>' +
                 '</div>' +
                 '<div class="rb-rk-stats">' +
                   '<span>ट्रेड: ' + it.trades + ' (' + it.wins + 'W/' + it.losses + 'L)</span>' +
                   '<span>जीत%: ' + it.winRate.toFixed(0) + '%</span>' +
                   '<span style="color:' + ((it.zeroCount || 0) > 0 ? '#FF4D6A' : '#00FFAA') + ';">ज़ीरो:' + (it.zeroCount || 0) + ' बार · ⚡' + it.liqHits + '</span>' +
                   '<span style="text-align:right;">' + statusTxt + '</span>' +
                 '</div>' +
                 '<div class="rb-bar-track"><div class="rb-bar-fill ' + (isUp ? '' : 'dn') + '" style="width:' + barW + '%;"></div></div>' +
                 '</div>';
        }
        out += '</div>';
      } else if (rplBot.tab === 'matrix') {
        out += '<div class="rb-card">';
        out += '<div style="font-size:10.4px;font-weight:900;color:#FFE047;">🏆 4 टाइमफ्रेम · DSMAUTOBOT बनाम ST(100, 1) (पिछले 14 दिन · ₹' + rplBot.startFundInr + ' · ' + rplBot.leverage + 'x · 100%)</div>';
        out += '<div style="font-size:9.3px;color:#CBD5E1;line-height:1.4;">चारों टाइमफ्रेम (1h, 30m, 15m, 5m) पर पिछले 14 दिन की सभी कैंडल में असली डेल्टा पूर्णांक लॉट, ट्रेलिंग SL, ऑपरेटर सिग्नल व कैलकुलेटर नियम के साथ DSMAUTOBOT प्रो और सुपरट्रेंड (10, 2) का 14 दिन का तुलनात्मक प्रदर्शन।</div>';
        out += '<div class="rb-pill-row">';
        for (var mLv = 0; mLv < RB_LEV_PRESETS.length; mLv++) {
          var lvm = RB_LEV_PRESETS[mLv];
          out += '<button class="rb-mini-chip ' + (rplBot.leverage === lvm ? 'gold-act' : '') + '" onclick="selectReplayBotLev(' + lvm + ',event)">' + lvm + 'x</button>';
        }
        out += '</div>';
        out += '<button class="rb-btn ' + (rplBot.autoLevBoost ? 'gold' : '') + '" style="height:26px;font-size:9.1px;border-color:' + (rplBot.autoLevBoost ? '#FF7A18' : '#00FFAA') + ';color:' + (rplBot.autoLevBoost ? '#FFE047' : '#00FFAA') + ';" onclick="toggleReplayAutoLevBoost(event)">' +
               (rplBot.autoLevBoost ? '⚡ ऑटो लेवरेज ON (200x तक · करीबी लिक्विडेशन)' : '🛡 सख्त डेल्टा लॉक (1 लॉट से कम = एंट्री बंद)') + '</button>';
        out += '<button class="rb-btn orange" onclick="runAll4Tf14DayMatrix(event)">🚀 चारों टाइमफ्रेम 14D (' + rplBot.leverage + 'x · ' + (rplBot.autoLevBoost ? 'ऑटो-Lev' : 'सख्त लॉक') + ') टेस्ट चलाएं</button>';
        if (rplBot.matrixBusy) {
          out += '<div style="font-size:9.8px;font-weight:900;color:#00FFAA;">⏳ ' + rplBot.matrixStatus + ' (' + rplBot.matrixProgress + '%)</div>' +
                 '<div class="rb-prog-bar"><div class="rb-prog-fill" style="width:' + rplBot.matrixProgress + '%;"></div></div>';
        }
        out += '</div>';

        if (rplBot.matrixResults) {
          var mr = rplBot.matrixResults;
          var champ = mr.overall[0];
          out += '<div class="rb-card champ">' +
                 '<div style="font-size:9.6px;font-weight:900;color:#FFE047;">👑 14 दिन कुल नंबर 1 विजेता (' + mr.sym + ' · ₹' + mr.startFund + ' · ' + mr.leverage + 'x)</div>' +
                 '<div style="display:flex;justify-content:space-between;align-items:baseline;">' +
                   '<span style="font-size:13.5px;font-weight:900;color:#FFFFFF;">' + champ.name + '</span>' +
                   '<span style="font-size:14px;font-weight:900;font-family:ui-monospace,monospace;color:' + (champ.totalInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(champ.totalInr) + '</span>' +
                 '</div>' +
                 '<div style="font-size:9.4px;font-weight:800;color:#E2E8F0;font-family:ui-monospace,monospace;">कुल ट्रेड: ' + champ.trades + ' · जीत: ' + champ.wins + ' · हार: ' + champ.losses + ' · जीत%: ' + champ.winRate.toFixed(1) + '% · मैक्स लॉट: ' + champ.maxLotsUsed + 'L</div>' +
                 '</div>';

          out += '<div class="rb-card">';
          out += '<div style="font-size:10px;font-weight:900;color:#FFE047;">⏱ हर टाइमफ्रेम का नंबर 1 विजेता (₹' + mr.startFund + ' → अंतिम फंड)</div>';
          out += '<div class="rb-mtx-wrap"><table class="rb-mtx"><thead><tr><th>TF</th><th>कैंडल</th><th>नंबर 1 स्ट्रेटजी</th><th>अंतिम ₹</th><th>शुद्ध लाभ</th></tr></thead><tbody>';
          for (var ti = 0; ti < RB_TFS.length; ti++) {
            var tfRow = mr.byTf[RB_TFS[ti].id];
            if (!tfRow) continue;
            var w = tfRow.winner;
            out += '<tr>' +
                   '<td style="color:#FFE047;font-weight:900;">' + tfRow.tfId + '</td>' +
                   '<td>' + tfRow.barsCount + '</td>' +
                   '<td style="color:#FFFFFF;font-weight:900;">' + w.short + ' (' + w.trades + 'T · ' + w.winRate.toFixed(0) + '%)</td>' +
                   '<td style="color:#FFE047;font-weight:900;">₹' + w.liveFund.toFixed(0) + '</td>' +
                   '<td style="color:' + (w.totalInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';font-weight:900;">' + fmtSignedInr(w.totalInr) + '</td>' +
                   '</tr>';
          }
          out += '</tbody></table></div></div>';

          out += '<div class="rb-card">';
          out += '<div style="font-size:10px;font-weight:900;color:#FFE047;">📊 पूरा 5 × 4 स्कोरकार्ड (₹' + mr.startFund + ' से बना अंतिम फंड)</div>';
          out += '<div class="rb-mtx-wrap"><table class="rb-mtx"><thead><tr><th>स्ट्रेटजी</th><th>1h</th><th>30m</th><th>15m</th><th>5m</th><th>कुल लाभ</th></tr></thead><tbody>';
          for (var oi = 0; oi < mr.overall.length; oi++) {
            var ov = mr.overall[oi];
            out += '<tr><td style="font-weight:900;color:' + (oi === 0 ? '#FFE047' : '#FFFFFF') + ';">' + (oi === 0 ? '👑 ' : '') + ov.short + '</td>';
            for (var tj = 0; tj < RB_TFS.length; tj++) {
              var tfR = mr.byTf[RB_TFS[tj].id];
              var cellFund = mr.startFund, cellPnl = 0;
              if (tfR) {
                for (var ck = 0; ck < tfR.ranked.length; ck++) if (tfR.ranked[ck].id === ov.id) { cellFund = tfR.ranked[ck].liveFund; cellPnl = tfR.ranked[ck].totalInr; break; }
              }
              out += '<td style="color:' + (cellPnl >= 0 ? '#00FFAA' : '#FF4D6A') + ';">₹' + cellFund.toFixed(0) + '</td>';
            }
            out += '<td style="font-weight:900;color:' + (ov.totalInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(ov.totalInr) + '</td></tr>';
          }
          out += '</tbody></table></div></div>';
        }
      } else {
        if (!rplBot.closedTrades.length) {
          out += '<div class="wl-empty">अभी कोई 14D रीप्ले ऑटो-बॉट ट्रेड बंद नहीं हुआ है।<br/>पहले <b>5 स्ट्रेटजी स्कोर</b> टैब से 14D लाइव रीप्ले शुरू करें।</div>';
        } else {
          out += '<div class="rb-card"><div style="font-size:10px;font-weight:900;color:#FFE047;">📜 14D असली लॉट ट्रेड लॉग (नवीनतम ' + Math.min(50, rplBot.closedTrades.length) + ')</div>';
          var lim = Math.min(50, rplBot.closedTrades.length);
          for (var li = 0; li < lim; li++) {
            var tr = rplBot.closedTrades[li];
            var metaT = rbMetaById(tr.stratId);
            var upT = tr.pnlInr >= 0;
            out += '<div class="at-log-item ' + (tr.side === 'long' ? 'buy' : 'sell') + '">' +
                   '<div class="at-log-top">' +
                     '<span>' + metaT.short + ' · ' + (tr.side === 'long' ? '▲ L' : '▼ S') + ' · ' + tr.lots + ' लॉट (' + tr.leverage + 'x) · ' + tr.hit + '</span>' +
                     '<span style="color:' + (upT ? '#00FFAA' : '#FF4D6A') + ';font-family:ui-monospace,monospace;">' + fmtSignedInr(tr.pnlInr) + '</span>' +
                   '</div>' +
                   '<div class="at-log-msg">मार्जिन ₹' + tr.marginInr.toFixed(0) + ' → नया फंड ₹' + tr.newFund.toFixed(0) + ' · एंट्री ' + fmtPrice(tr.entry, symObj.id, false) + ' → ' + fmtPrice(tr.exit, symObj.id, false) + '</div>' +
                   '<div class="at-log-tm">' + fmtIstTime(tr.entryTime) + ' → ' + fmtIstTime(tr.exitTime) + ' · ' + tr.reason + '</div>' +
                   '</div>';
          }
          out += '</div>';
        }
      }

      elRbBody.innerHTML = out;
    }

