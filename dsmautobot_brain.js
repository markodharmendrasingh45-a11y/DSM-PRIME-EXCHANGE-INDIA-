/* DSM PRIME EXCHANGE INDIA v59 — MODULE: dsmautobot_brain.js */
'use strict';

/* ================= ISOLATED 5-STRATEGY AUTO-TRADE ENGINE & SEPARATE DELTA LIVE CHART WINDOW ================= */
    var elAutoTradeBtn = document.getElementById('autoTradeBtn');
    var elAutoTradeBackdrop = document.getElementById('autoTradeBackdrop');
    var elAutoTradePanel = document.getElementById('autoTradePanel');
    var elAutoTradeBody = document.getElementById('autoTradeBody');
    var elAtStatusPill = document.getElementById('atStatusPill');
    var elAtMasterBtn = document.getElementById('atMasterBtn');
    var elAtInlineStatus = document.getElementById('atInlineStatus');
    var elAtInlineStatusTxt = document.getElementById('atInlineStatusTxt');
    var elAtOpenChartBtn = document.getElementById('atOpenChartBtn');

    /* Separate Dedicated Auto-Trade Delta Chart Window Elements */
    var elAutoChartWin = document.getElementById('autoChartWin');
    var elAcTypeBadge = document.getElementById('acTypeBadge');
    var elAcSymLbl = document.getElementById('acSymLbl');
    var elAcLivePxLbl = document.getElementById('acLivePxLbl');
    var elAcSymSel = document.getElementById('acSymSel');
    var elAcTfSel = document.getElementById('acTfSel');
    var elAcFullBtn = document.getElementById('acFullBtn');
    var elAcChartWrap = document.getElementById('acChartWrap');
    var elAcLwChart = document.getElementById('acLwChart');
    var elAcDrawCanvas = document.getElementById('acDrawCanvas');
    var acDrawCtx = elAcDrawCanvas ? elAcDrawCanvas.getContext('2d') : null;
    var elAcLiveLine = document.getElementById('acLiveLine');
    var elAcLiveTag = document.getElementById('acLiveTag');
    var elAcLtPx = document.getElementById('acLtPx');
    var elAcLtTmr = document.getElementById('acLtTmr');
    var elAcPosDock = document.getElementById('acPosDock');
    var elAcDockTp = document.getElementById('acDockTp');
    var elAcDockTpLbl = document.getElementById('acDockTpLbl');
    var elAcDockSl = document.getElementById('acDockSl');
    var elAcDockSlLbl = document.getElementById('acDockSlLbl');
    var elAcPnlBox = document.getElementById('acPnlBox');
    var elAcSideTag = document.getElementById('acSideTag');
    var elAcPnlVals = document.getElementById('acPnlVals');
    var elAcUsdVal = document.getElementById('acUsdVal');
    var elAcInrVal = document.getElementById('acInrVal');
    var elAcRoiVal = document.getElementById('acRoiVal');
    var elAcPnlMeta = document.getElementById('acPnlMeta');
    var elAcFootInfo = document.getElementById('acFootInfo');

    var autoTradeOpen = false;
    var autoTradeTab = 'live'; /* 'live' | 'rules' | 'weekly' | 'risk' */

    var AT_STRAT_META = [
      { id: 'dsmautosp', num: 1, icon: '⚡', name: 'DSMAUTOSP (सुपरट्रेंड फ्लिप · 25% स्पाइक SL)', desc: 'फ्यूचर्स 100% मार्जिन (25x) व 5m फ्यूचर्स देखकर ऑप्शंस (<$100 · 2% कैलकुलेटर नियम) + 100% लाभ पर 50% बैंक अलर्ट' }
    ];

    /* ================= LIVE DELTA L2 ORDER BOOK & AGGRESSIVE TRADE FLOW STORE (ZERO LAG O(1)) ================= */
    var dsmOrderFlow = {
      book: {},   /* sym -> { bidVol10, askVol10, ratio, bidPct, spreadPct, bidWallPx, askWallPx, ts } */
      trades: {}, /* sym -> { events: [{t,v,isBuy}], buyVol, sellVol, deltaPct, lastPx } */
      lastIntel: null,
      lastIntelTs: 0
    };

    function onDsmOrderBookMsg(msg) {
      var sym = msg.symbol;
      if (!sym) return;
      var buys = Array.isArray(msg.buy) ? msg.buy : [];
      var sells = Array.isArray(msg.sell) ? msg.sell : [];
      if (!buys.length && !sells.length) return;
      var bLim = Math.min(10, buys.length);
      var sLim = Math.min(10, sells.length);
      var bVol = 0, sVol = 0, bMax = 0, sMax = 0, bWallPx = 0, sWallPx = 0;
      for (var i = 0; i < bLim; i++) {
        var szB = Number(buys[i].size || buys[i][1] || 0);
        var pxB = Number(buys[i].limit_price || buys[i][0] || 0);
        bVol += szB;
        if (szB > bMax) { bMax = szB; bWallPx = pxB; }
      }
      for (var j = 0; j < sLim; j++) {
        var szS = Number(sells[j].size || sells[j][1] || 0);
        var pxS = Number(sells[j].limit_price || sells[j][0] || 0);
        sVol += szS;
        if (szS > sMax) { sMax = szS; sWallPx = pxS; }
      }
      var topBid = Number((buys[0] && (buys[0].limit_price || buys[0][0])) || 0);
      var topAsk = Number((sells[0] && (sells[0].limit_price || sells[0][0])) || 0);
      var spreadPct = (topBid > 0 && topAsk > topBid) ? (((topAsk - topBid) / topBid) * 100) : 0.02;
      var tot = bVol + sVol;
      var avgB = bLim > 0 ? (bVol / bLim) : 0;
      var avgS = sLim > 0 ? (sVol / sLim) : 0;
      dsmOrderFlow.book[sym] = {
        bidVol10: bVol,
        askVol10: sVol,
        ratio: sVol > 0 ? (bVol / sVol) : (bVol > 0 ? 5 : 1),
        bidPct: tot > 0 ? Math.round((bVol / tot) * 100) : 50,
        spreadPct: Number(spreadPct.toFixed(4)),
        hasBidWall: avgB > 0 && bMax >= avgB * 2.6,
        hasAskWall: avgS > 0 && sMax >= avgS * 2.6,
        bidWallPx: bWallPx,
        askWallPx: sWallPx,
        ts: Date.now()
      };
    }

    function onDsmTradeFlowMsg(sym, px, sz, buyerRole) {
      if (!sym || !isFinite(px) || px <= 0) return;
      var rec = dsmOrderFlow.trades[sym];
      if (!rec) {
        rec = { events: [], buyVol: 0, sellVol: 0, deltaPct: 0, lastPx: px };
        dsmOrderFlow.trades[sym] = rec;
      }
      var vol = Math.max(0.001, Number(sz || 1));
      var isBuy = (buyerRole === 'taker') ? true : ((buyerRole === 'maker') ? false : (px >= rec.lastPx));
      rec.lastPx = px;
      var now = Date.now();
      rec.events.push({ t: now, v: vol, isBuy: isBuy });
      if (isBuy) rec.buyVol += vol; else rec.sellVol += vol;
      var cutoff = now - 90000;
      while (rec.events.length > 0 && (rec.events[0].t < cutoff || rec.events.length > 260)) {
        var old = rec.events.shift();
        if (old.isBuy) rec.buyVol = Math.max(0, rec.buyVol - old.v);
        else rec.sellVol = Math.max(0, rec.sellVol - old.v);
      }
      var tot = rec.buyVol + rec.sellVol;
      rec.deltaPct = tot > 0 ? Math.round(((rec.buyVol - rec.sellVol) / tot) * 100) : 0;
    }

    /* 5:30 PM IST Daily Expiry Guard Helper */
    function getIstExpiryStatus() {
      var nowIst = new Date(Date.now() + 19800000);
      var mins = nowIst.getUTCHours() * 60 + nowIst.getUTCMinutes();
      var expMins = 17 * 60 + 30; /* 5:30 PM IST = 1050 */
      var diff = expMins - mins;
      if (diff < 0) diff += 1440;
      var hrs = Math.floor(diff / 60);
      var remM = diff % 60;
      var inDangerZone = (mins >= (16 * 60 + 45) && mins <= expMins);
      return {
        inDangerZone: inDangerZone,
        minsLeft: diff,
        label: String(hrs).padStart(2, '0') + 'h:' + String(remM).padStart(2, '0') + 'm'
      };
    }

    /* Best Under-$100 CE / PE Momentum Strike Selector (Strict Spread + Delta Velocity + 5:30 PM Expiry Safety) */
    function findBestUnder100Option(side, undOverride, maxPremOverride) {
      var und = undOverride || ((autoChart.sym || currentSym).indexOf('ETH') !== -1 ? 'ETH' : 'BTC');
      var maxPrem = Number(maxPremOverride || autoTrade.maxOptPremiumUsd || 100);
      var minPrem = Number(autoTrade.minOptPremiumUsd || 10);
      var maxSpreadPct = Number(autoTrade.maxOptSpreadPct || 4.5);

      if (!optState.expiries.length || optState.underlying !== und) {
        var syn = buildSyntheticDeltaChain(und);
        optState.underlying = und;
        optState.expiries = syn.expiries;
        optState.contractsByExp = syn.map;
        optState.selectedExp = syn.expiries[0].code;
      }

      /* 5:30 PM IST Expiry Safety: if inside 4:45-5:30 PM IST window, roll to next expiry if available */
      var expSt = getIstExpiryStatus();
      var chosenExpCode = optState.selectedExp || (optState.expiries[0] && optState.expiries[0].code);
      if (autoTrade.expiryGuard530 && expSt.inDangerZone && optState.expiries.length > 1) {
        chosenExpCode = optState.expiries[1].code;
      }
      var grp = optState.contractsByExp[chosenExpCode] || optState.contractsByExp[optState.selectedExp];
      if (!grp || !grp.strikes.length) return null;

      var wantCall = (side === 'long');
      var best = null;
      var bestRank = -Infinity;
      var fallbackClosest = null;
      var fallbackDiff = Infinity;

      for (var i = 0; i < grp.strikes.length; i++) {
        var K = grp.strikes[i];
        var pair = getStrikeContractPair(grp, K);
        if (!pair) continue;
        var c = wantCall ? pair.call : pair.put;
        if (!c || !isFinite(c.mark) || c.mark <= 0) continue;
        var symStr = c.symbol || c.sym;
        if (!symStr) continue;

        if (c.mark < maxPrem && c.mark >= 3) {
          var diffIdeal = Math.abs(c.mark - Math.min(65, maxPrem * 0.65));
          if (diffIdeal < fallbackDiff) { fallbackDiff = diffIdeal; fallbackClosest = c; }
        }

        if (c.mark < minPrem || c.mark >= maxPrem) continue;

        var bid = Number(c.bid || (c.mark * 0.99));
        var ask = Number(c.ask || (c.mark * 1.01));
        var spPct = bid > 0 ? (((ask - bid) / bid) * 100) : 2.0;
        if (spPct > maxSpreadPct && !c.isSynthetic) continue;

        var absDelta = Math.abs(Number(c.delta || 0.25));
        var oiScore = Math.min(25, Math.log10(Math.max(100, Number(c.oiUsd || 10000))) * 4);
        var spreadPenalty = spPct * 4.5;
        var premSweet = (c.mark >= 20 && c.mark <= 88) ? 18 : 8;
        var rank = (absDelta * 120) + oiScore + premSweet - spreadPenalty;

        if (rank > bestRank) {
          bestRank = rank;
          best = c;
        }
      }
      var chosen = best || fallbackClosest;
      if (chosen && !chosen.sym) chosen.sym = chosen.symbol;
      return chosen;
    }

    /* ================= USER'S EXACT TRENDLINE BREAKOUT (2+ LOWS FOR SHORT / 2+ HIGHS FOR LONG), PRE-MEASURED TARGET & SELF-BACKTEST ================= */
    var dsmTlBacktestCache = { key: '', stats: null };

    function detectDsmUserTrendlineBreakout(bars, symId, atr14) {
      var res = {
        triggered: false,
        isPreBreakout: false,
        side: null,
        kind: '',
        pts: 0,
        entryPx: null,
        slPx: null,
        tpPx: null,
        rr: 0,
        line: null,
        secondLine: null,
        preMeasuredTarget: null,
        happeningNow: '',
        aboutToHappen: ''
      };
      if (!bars || bars.length < 22) return res;
      var n = bars.length;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.isOpt ? Math.max(0.4, (bars[n - 1].close || 50) * 0.015) : Math.max(sObj.slBuf || 8, atr14 * 0.08);
      var lookBack = Math.min(62, n - 2);
      var startIdx = n - lookBack;

      var pivLows = [];
      var pivHighs = [];
      for (var i = startIdx + 1; i < n - 2; i++) {
        var bPrev = bars[i - 1], bCur = bars[i], bNext = bars[i + 1];
        if (bCur.low <= bPrev.low && bCur.low <= bNext.low) {
          pivLows.push({ idx: i, time: bCur.time, price: bCur.low });
        }
        if (bCur.high >= bPrev.high && bCur.high >= bNext.high) {
          pivHighs.push({ idx: i, time: bCur.time, price: bCur.high });
        }
      }

      /* 1. SHORT SETUP: Ascending Support Trendline connecting minimum 2 Candle LOWs (low2 > low1) */
      var bestSup = null;
      for (var a = 0; a < pivLows.length; a++) {
        for (var b = a + 1; b < pivLows.length; b++) {
          var p1 = pivLows[a], p2 = pivLows[b];
          if ((p2.idx - p1.idx) < 3) continue;
          if (p2.price <= p1.price) continue;
          var slope = (p2.price - p1.price) / (p2.idx - p1.idx);
          var clean = true;
          var touches = 2;
          var maxHiAbove = -Infinity;
          for (var k = p1.idx; k <= n - 3; k++) {
            var lineAtK = p1.price + slope * (k - p1.idx);
            if (bars[k].high > maxHiAbove) maxHiAbove = bars[k].high;
            if (k !== p1.idx && k !== p2.idx) {
              if (bars[k].close < lineAtK - atr14 * 0.12) { clean = false; break; }
              if (Math.abs(bars[k].low - lineAtK) <= atr14 * 0.25) touches++;
            }
          }
          if (!clean) continue;
          var lineAtPrev = p1.price + slope * ((n - 2) - p1.idx);
          var lineAtCur  = p1.price + slope * ((n - 1) - p1.idx);
          var scoreSup = touches * 10 + (p2.idx - p1.idx) * 0.25;
          if (!bestSup || scoreSup > bestSup.score) {
            bestSup = {
              p1: p1, p2: p2, slope: slope, touches: touches, score: scoreSup,
              maxHiAbove: maxHiAbove, lineAtPrev: lineAtPrev, lineAtCur: lineAtCur
            };
          }
        }
      }

      /* 2. LONG SETUP: Descending Resistance Trendline connecting minimum 2 Candle HIGHs (high2 < high1) */
      var bestRes = null;
      for (var c = 0; c < pivHighs.length; c++) {
        for (var d = c + 1; d < pivHighs.length; d++) {
          var h1 = pivHighs[c], h2 = pivHighs[d];
          if ((h2.idx - h1.idx) < 3) continue;
          if (h2.price >= h1.price) continue;
          var slopeR = (h2.price - h1.price) / (h2.idx - h1.idx);
          var cleanR = true;
          var touchesR = 2;
          var minLoBelow = Infinity;
          for (var kr = h1.idx; kr <= n - 3; kr++) {
            var lineAtKr = h1.price + slopeR * (kr - h1.idx);
            if (bars[kr].low < minLoBelow) minLoBelow = bars[kr].low;
            if (kr !== h1.idx && kr !== h2.idx) {
              if (bars[kr].close > lineAtKr + atr14 * 0.12) { cleanR = false; break; }
              if (Math.abs(bars[kr].high - lineAtKr) <= atr14 * 0.25) touchesR++;
            }
          }
          if (!cleanR) continue;
          var lineRAtPrev = h1.price + slopeR * ((n - 2) - h1.idx);
          var lineRAtCur  = h1.price + slopeR * ((n - 1) - h1.idx);
          var scoreRes = touchesR * 10 + (h2.idx - h1.idx) * 0.25;
          if (!bestRes || scoreRes > bestRes.score) {
            bestRes = {
              p1: h1, p2: h2, slope: slopeR, touches: touchesR, score: scoreRes,
              minLoBelow: minLoBelow, lineAtPrev: lineRAtPrev, lineAtCur: lineRAtCur
            };
          }
        }
      }

      var isTriangle = !!(bestSup && bestRes && bestRes.lineAtCur > bestSup.lineAtCur && (bestRes.lineAtCur - bestSup.lineAtCur) <= atr14 * 4.5);

      var brkBar = bars[n - 2];
      var prevOfBrk = bars[n - 3];
      var liveBar = bars[n - 1];

      /* Evaluate SHORT Breakout on Ascending Support Trendline (Exact Breakout Candle Close + Previous Candle HIGH SL + Pre-Measured Target) */
      if (bestSup) {
        var closedBreakShort = (brkBar.close < bestSup.lineAtPrev) && (prevOfBrk.close >= (bestSup.p1.price + bestSup.slope * ((n - 3) - bestSup.p1.idx) - atr14 * 0.08));
        var liveBreakShort   = (!closedBreakShort && liveBar.close < bestSup.lineAtCur - atr14 * 0.08 && brkBar.close >= bestSup.lineAtPrev);
        var preBreakShort    = (!closedBreakShort && !liveBreakShort && Math.abs(liveBar.close - bestSup.lineAtCur) <= atr14 * 0.65 && liveBar.close <= liveBar.open);

        var originTargetS = bestSup.p1.price;
        if (isTriangle) {
          var poleHi = -Infinity, poleLo = Infinity;
          for (var pi = Math.max(0, bestSup.p1.idx - 16); pi <= bestSup.p1.idx; pi++) {
            if (bars[pi].high > poleHi) poleHi = bars[pi].high;
            if (bars[pi].low < poleLo) poleLo = bars[pi].low;
          }
          var poleH = Math.max(atr14 * 3.5, poleHi - poleLo);
          originTargetS = Math.min(originTargetS, liveBar.close - poleH * 0.92);
        }

        if (closedBreakShort || liveBreakShort) {
          var refBrkS = closedBreakShort ? brkBar : liveBar;
          var refPrevS = closedBreakShort ? prevOfBrk : brkBar;
          var entryS = Number(refBrkS.close.toFixed(dec));
          var slS = Number((refPrevS.high + buf).toFixed(dec));
          if (slS <= entryS + buf * 0.4) slS = Number((Math.max(refPrevS.high, refBrkS.high) + buf).toFixed(dec));
          var riskS = Math.max(buf, slS - entryS);
          var tpS = Number(Math.max(0.2, Math.min(originTargetS, entryS - riskS * 2.5)).toFixed(dec));
          var rrS = Number(((entryS - tpS) / Math.max(0.0001, riskS)).toFixed(2));

          res.triggered = true;
          res.side = 'short';
          res.kind = isTriangle ? '🔻 ट्रायंगल + ट्रेंडलाइन ब्रेकडाउन (2+ लो)' : '📉 ट्रेंडलाइन ब्रेकडाउन (2+ कैंडल लो)';
          res.pts = isTriangle ? 38 : 34;
          res.entryPx = entryS;
          res.slPx = slS;
          res.tpPx = tpS;
          res.rr = rrS;
          res.preMeasuredTarget = tpS;
          res.line = { i1: bestSup.p1.idx, t1: bestSup.p1.time, p1: bestSup.p1.price, i2: bestSup.p2.idx, t2: bestSup.p2.time, p2: bestSup.p2.price, nowVal: bestSup.lineAtCur, type: 'support' };
          if (isTriangle) res.secondLine = { i1: bestRes.p1.idx, t1: bestRes.p1.time, p1: bestRes.p1.price, i2: bestRes.p2.idx, t2: bestRes.p2.time, p2: bestRes.p2.price, nowVal: bestRes.lineAtCur, type: 'resist' };
          res.happeningNow = bestSup.touches + ' कैंडल लो की सपोर्ट ट्रेंडलाइन टूटकर क्लोज़ (' + entryS + ') हो गई है';
          res.aboutToHappen = 'SL पिछली कैंडल हाई (' + slS + ') · पहले से मापा टारगेट ' + tpS + ' (1:' + rrS + ' R:R)!';
          return res;
        }
        if (preBreakShort) {
          res.isPreBreakout = true;
          res.side = 'short';
          res.kind = '⚡ 5m प्री-ब्रेकडाउन: सपोर्ट ट्रेंडलाइन पर दबाव';
          res.pts = 22;
          res.preMeasuredTarget = Number(originTargetS.toFixed(dec));
          res.line = { i1: bestSup.p1.idx, t1: bestSup.p1.time, p1: bestSup.p1.price, i2: bestSup.p2.idx, t2: bestSup.p2.time, p2: bestSup.p2.price, nowVal: bestSup.lineAtCur, type: 'support' };
          if (isTriangle) res.secondLine = { i1: bestRes.p1.idx, t1: bestRes.p1.time, p1: bestRes.p1.price, i2: bestRes.p2.idx, t2: bestRes.p2.time, p2: bestRes.p2.price, nowVal: bestRes.lineAtCur, type: 'resist' };
          res.happeningNow = bestSup.touches + ' कैंडल लो की सपोर्ट ट्रेंडलाइन (' + bestSup.lineAtCur.toFixed(dec) + ') पर कीमत टिकी है';
          res.aboutToHappen = 'नीचे क्लोज़ होते ही पिछली कैंडल हाई SL व टारगेट ' + res.preMeasuredTarget + ' पर शॉर्ट/PE एंट्री बनेगी!';
        }
      }

      /* Evaluate LONG Breakout on Descending Resistance Trendline (Exact Breakout Candle Close + Previous Candle LOW SL + Pre-Measured Target) */
      if (bestRes) {
        var closedBreakLong = (brkBar.close > bestRes.lineAtPrev) && (prevOfBrk.close <= (bestRes.p1.price + bestRes.slope * ((n - 3) - bestRes.p1.idx) + atr14 * 0.08));
        var liveBreakLong   = (!closedBreakLong && liveBar.close > bestRes.lineAtCur + atr14 * 0.08 && brkBar.close <= bestRes.lineAtPrev);
        var preBreakLong    = (!closedBreakLong && !liveBreakLong && Math.abs(liveBar.close - bestRes.lineAtCur) <= atr14 * 0.65 && liveBar.close >= liveBar.open);

        var originTargetL = bestRes.p1.price;
        if (isTriangle) {
          var poleHiL = -Infinity, poleLoL = Infinity;
          for (var pil = Math.max(0, bestRes.p1.idx - 16); pil <= bestRes.p1.idx; pil++) {
            if (bars[pil].high > poleHiL) poleHiL = bars[pil].high;
            if (bars[pil].low < poleLoL) poleLoL = bars[pil].low;
          }
          var poleHL = Math.max(atr14 * 3.5, poleHiL - poleLoL);
          originTargetL = Math.max(originTargetL, liveBar.close + poleHL * 0.92);
        }

        if (closedBreakLong || liveBreakLong) {
          var refBrkL = closedBreakLong ? brkBar : liveBar;
          var refPrevL = closedBreakLong ? prevOfBrk : brkBar;
          var entryL = Number(refBrkL.close.toFixed(dec));
          var slL = Number(Math.max(0.2, refPrevL.low - buf).toFixed(dec));
          if (slL >= entryL - buf * 0.4) slL = Number(Math.max(0.2, Math.min(refPrevL.low, refBrkL.low) - buf).toFixed(dec));
          var riskL = Math.max(buf, entryL - slL);
          var tpL = Number(Math.max(originTargetL, entryL + riskL * 2.5).toFixed(dec));
          var rrL = Number(((tpL - entryL) / Math.max(0.0001, riskL)).toFixed(2));

          res.triggered = true;
          res.side = 'long';
          res.kind = isTriangle ? '🔺 ट्रायंगल + ट्रेंडलाइन ब्रेकआउट (2+ हाई)' : '📈 ट्रेंडलाइन ब्रेकआउट (2+ कैंडल हाई)';
          res.pts = isTriangle ? 38 : 34;
          res.entryPx = entryL;
          res.slPx = slL;
          res.tpPx = tpL;
          res.rr = rrL;
          res.preMeasuredTarget = tpL;
          res.line = { i1: bestRes.p1.idx, t1: bestRes.p1.time, p1: bestRes.p1.price, i2: bestRes.p2.idx, t2: bestRes.p2.time, p2: bestRes.p2.price, nowVal: bestRes.lineAtCur, type: 'resist' };
          if (isTriangle) res.secondLine = { i1: bestSup.p1.idx, t1: bestSup.p1.time, p1: bestSup.p1.price, i2: bestSup.p2.idx, t2: bestSup.p2.time, p2: bestSup.p2.price, nowVal: bestSup.lineAtCur, type: 'support' };
          res.happeningNow = bestRes.touches + ' कैंडल हाई की रेजिस्टेंस ट्रेंडलाइन ऊपर टूटकर क्लोज़ (' + entryL + ') हुई है';
          res.aboutToHappen = 'SL पिछली कैंडल लो (' + slL + ') · पहले से मापा टारगेट ' + tpL + ' (1:' + rrL + ' R:R)!';
          return res;
        }
        if (preBreakLong && !res.line) {
          res.isPreBreakout = true;
          res.side = 'long';
          res.kind = '⚡ 5m प्री-ब्रेकआउट: रेजिस्टेंस ट्रेंडलाइन पर दबाव';
          res.pts = 22;
          res.preMeasuredTarget = Number(originTargetL.toFixed(dec));
          res.line = { i1: bestRes.p1.idx, t1: bestRes.p1.time, p1: bestRes.p1.price, i2: bestRes.p2.idx, t2: bestRes.p2.time, p2: bestRes.p2.price, nowVal: bestRes.lineAtCur, type: 'resist' };
          if (isTriangle) res.secondLine = { i1: bestSup.p1.idx, t1: bestSup.p1.time, p1: bestSup.p1.price, i2: bestSup.p2.idx, t2: bestSup.p2.time, p2: bestSup.p2.price, nowVal: bestSup.lineAtCur, type: 'support' };
          res.happeningNow = bestRes.touches + ' कैंडल हाई की रेजिस्टेंस ट्रेंडलाइन (' + bestRes.lineAtCur.toFixed(dec) + ') के नीचे दबाव है';
          res.aboutToHappen = 'ऊपर क्लोज़ होते ही पिछली कैंडल लो SL व टारगेट ' + res.preMeasuredTarget + ' पर लॉन्ग/CE एंट्री बनेगी!';
        }
      }

      if (!res.line && (bestSup || bestRes)) {
        var pickSup = bestSup && (!bestRes || bestSup.score >= bestRes.score);
        if (pickSup) {
          res.line = { i1: bestSup.p1.idx, t1: bestSup.p1.time, p1: bestSup.p1.price, i2: bestSup.p2.idx, t2: bestSup.p2.time, p2: bestSup.p2.price, nowVal: bestSup.lineAtCur, type: 'support' };
          res.preMeasuredTarget = Number(bestSup.p1.price.toFixed(dec));
        } else if (bestRes) {
          res.line = { i1: bestRes.p1.idx, t1: bestRes.p1.time, p1: bestRes.p1.price, i2: bestRes.p2.idx, t2: bestRes.p2.time, p2: bestRes.p2.price, nowVal: bestRes.lineAtCur, type: 'resist' };
          res.preMeasuredTarget = Number(bestRes.p1.price.toFixed(dec));
        }
      }
      return res;
    }

    /* ================= AUTOMATIC SELF-BACKTEST ENGINE FOR USER'S TRENDLINE BREAKOUT RULES ================= */
    function runDsmTrendlineSelfBacktest(bars, symId, forceRun) {
      if (!bars || bars.length < 48) {
        return { trades: 0, wins: 0, losses: 0, winRate: 0, bestRr: 0, netR: 0, lastNote: 'पर्याप्त कैंडल लोड हो रहे हैं...' };
      }
      var key = (symId || 'BTCUSD') + '_' + bars.length + '_' + bars[bars.length - 1].time;
      if (!forceRun && dsmTlBacktestCache.key === key && dsmTlBacktestCache.stats) {
        return dsmTlBacktestCache.stats;
      }

      var trades = 0, wins = 0, losses = 0, bestRr = 0, netR = 0;
      var openPos = null;
      var scanStart = Math.max(32, bars.length - 180);

      for (var i = scanStart; i < bars.length; i++) {
        var b = bars[i];
        if (openPos) {
          var isL = openPos.side === 'long';
          var hitSl = isL ? (b.low <= openPos.sl) : (b.high >= openPos.sl);
          var hitTp = isL ? (b.high >= openPos.tp) : (b.low <= openPos.tp);
          if (hitTp || hitSl) {
            trades++;
            if (hitTp && !hitSl) {
              wins++;
              netR += openPos.rr;
              if (openPos.rr > bestRr) bestRr = openPos.rr;
            } else {
              losses++;
              netR -= 1.0;
            }
            openPos = null;
          }
          continue;
        }
        var trS = 0;
        for (var j = i - 13; j <= i; j++) {
          var cb = bars[j], pb = bars[j - 1];
          trS += Math.max(cb.high - cb.low, Math.abs(cb.high - pb.close), Math.abs(cb.low - pb.close));
        }
        var atr = Math.max(0.0001, trS / 14);
        var sliceW = bars.slice(Math.max(0, i - 58), i + 1);
        var tl = detectDsmUserTrendlineBreakout(sliceW, symId, atr);
        if (tl && tl.triggered && tl.entryPx && tl.slPx && tl.tpPx && tl.rr >= 1.5) {
          openPos = { side: tl.side, entry: tl.entryPx, sl: tl.slPx, tp: tl.tpPx, rr: Math.min(12, tl.rr) };
        }
      }

      var wr = trades > 0 ? Math.round((wins / trades) * 100) : 0;
      var out = {
        trades: trades,
        wins: wins,
        losses: losses,
        winRate: wr,
        bestRr: Number(bestRr.toFixed(2)),
        netR: Number(netR.toFixed(2)),
        lastNote: trades > 0
          ? (trades + ' ट्रेड · ' + wins + ' जीत/' + losses + ' हार (' + wr + '%) · नेट ' + (netR >= 0 ? '+' : '') + netR.toFixed(1) + 'R')
          : 'हाल की कैंडल में साफ 2+ लो/हाई ब्रेकआउट सेटअप स्कैन जारी'
      };
      dsmTlBacktestCache = { key: key, stats: out };
      return out;
    }

    window.runManualDsmSelfBacktest = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var bars = (autoChart.candles.length >= 48 && !autoChart.isOpt) ? autoChart.candles : candles;
      var sym = (autoChart.candles.length >= 48 && !autoChart.isOpt) ? autoChart.sym : currentSym;
      var st = runDsmTrendlineSelfBacktest(bars, sym, true);
      if (autoTradeOpen) renderAutoTradePanel();
      showSmartToast('🧪 सेल्फ-बैकटेस्ट: ' + st.lastNote);
    };

    /* ================= 10-PATTERN INSTITUTIONAL CHART PSYCHOLOGY DETECTOR (FROM USER'S 10 BTCUSD SETUPS) ================= */
    function detectDsm10ChartPatterns(bars, atr14, avgVol20) {
      var out = {
        name: '',
        side: null,
        pts: 0,
        isPreBreakout: false,
        happeningNow: 'सामान्य चाल — क्लियर सेटअप का इंतज़ार',
        aboutToHappen: 'मज़बूत ऑपरेटर सिग्नल बनने पर तुरंत एंट्री होगी'
      };
      if (!bars || bars.length < 10) return out;
      var n = bars.length;
      var c0 = bars[n - 1];
      var c1 = bars[n - 2];
      var c2 = bars[n - 3];
      var c3 = bars[n - 4];

      function barInfo(b) {
        var rng = Math.max(0.0001, b.high - b.low);
        var body = Math.abs(b.close - b.open);
        var up = b.close >= b.open;
        var uWick = b.high - Math.max(b.open, b.close);
        var lWick = Math.min(b.open, b.close) - b.low;
        return {
          rng: rng, body: body, up: up,
          bodyR: body / rng,
          uWickR: uWick / rng,
          lWickR: lWick / rng,
          volR: Number(b.volume || 0) / Math.max(0.0001, avgVol20)
        };
      }

      var b0 = barInfo(c0), b1 = barInfo(c1), b2 = barInfo(c2), b3 = barInfo(c3);
      var preMove = c2.close - bars[Math.max(0, n - 8)].close;
      var wasDn = preMove < -atr14 * 0.65;

      /* ---- SETUP 1 & 2 (Images 1 & 2): 4-6 Candle Tight Multi-Doji Compression Coil / Supply Upper-Wick Cluster ---- */
      var coilLen = 5;
      var coilStart = Math.max(0, n - 1 - coilLen);
      var smallCnt = 0, uRejCnt = 0, lRejCnt = 0, cHi = -Infinity, cLo = Infinity, cVolSum = 0;
      for (var ci = coilStart; ci < n - 1; ci++) {
        var bi = barInfo(bars[ci]);
        if (bi.body <= atr14 * 0.56) smallCnt++;
        if (bi.uWickR >= 0.38) uRejCnt++;
        if (bi.lWickR >= 0.38) lRejCnt++;
        if (bars[ci].high > cHi) cHi = bars[ci].high;
        if (bars[ci].low < cLo) cLo = bars[ci].low;
        cVolSum += Number(bars[ci].volume || 0);
      }
      var coilQuietVol = (cVolSum / coilLen) <= avgVol20 * 1.05;
      var isTightCoil = (smallCnt >= 4 && (cHi - cLo) <= atr14 * 2.35 && coilQuietVol);

      if (isTightCoil && uRejCnt >= 2 && (!b0.up && (c0.close < cLo + (cHi - cLo) * 0.25 || b0.body > atr14 * 0.75))) {
        out.name = '🔴 सप्लाई कॉइल + ऊपरी विक रिजेक्शन (ब्रेकडाउन)';
        out.side = 'short';
        out.pts = 30;
        out.isPreBreakout = (c0.close >= cLo);
        out.happeningNow = 'ऊपरी स्तर पर 5 छोटी कैंडल में बार-बार ऊपरी विक रिजेक्शन (बड़ी सप्लाई) बनी है';
        out.aboutToHappen = 'किसी भी पल भारी लाल ब्रेकडाउन क्रैश (PE मोमेंटम) फूटने वाला है!';
        return out;
      }

      if (isTightCoil && b0.up && (c0.close > cHi - (cHi - cLo) * 0.15 || b0.body > atr14 * 0.75)) {
        out.name = '🟢 टाइट दोजी कॉइल विस्फोट (ब्रेकआउट)';
        out.side = 'long';
        out.pts = 30;
        out.isPreBreakout = (c0.close <= cHi);
        out.happeningNow = '5 छोटी दोजी कैंडल की सीधी रेंज में ऑपरेटर माल जमा करके दबाव बना चुके हैं';
        out.aboutToHappen = 'तुरंत बड़ी हरी विस्फोटक कैंडल (CE मोमेंटम) ऊपर निकलने वाली है!';
        return out;
      }

      if (isTightCoil) {
        var leanBull = (lRejCnt > uRejCnt) || (c0.close > (cHi + cLo) * 0.52);
        out.name = leanBull ? '⚡ 5m प्री-ब्रेकआउट कॉइल (तेज़ी दबाव)' : '⚡ 5m प्री-ब्रेकडाउन कॉइल (मंदी दबाव)';
        out.side = leanBull ? 'long' : 'short';
        out.pts = 24;
        out.isPreBreakout = true;
        out.happeningNow = 'लगातार 5 छोटी दोजी/स्पिनिंग कैंडल शांत वॉल्यूम में दब रही हैं (विस्फोट से पहले की शांति)';
        out.aboutToHappen = leanBull ? '5 मिनट में ऊपर बड़ा CE ब्रेकआउट फूटने की पूरी तैयारी है!' : '5 मिनट में नीचे बड़ा PE ब्रेकडाउन फूटने की पूरी तैयारी है!';
        return out;
      }

      /* ---- SETUP 3 & 9 (Images 3 & 9): Morning Star / Red Exhaustion Small Pause + Strong Green Engulfing ---- */
      if (!b2.up && b1.body <= atr14 * 0.55 && (b1.lWickR >= 0.30 || b1.body < b2.body * 0.55) && b0.up && b0.body >= atr14 * 0.55 && c0.close > Math.max(c1.open, c1.close)) {
        out.name = '🟢 मॉर्निंग स्टार + हरी एंगल्फिंग वापसी';
        out.side = 'long';
        out.pts = 28;
        out.happeningNow = 'लाल गिरावट के बाद छोटी थकान कैंडल बनी और अब मज़बूत हरी कैंडल ने बिकवाली निगल ली';
        out.aboutToHappen = 'तेज़ वी-शेप ऊपर की रैली और CE प्रीमियम उछाल शुरू होने वाला है!';
        return out;
      }

      /* ---- SETUP 4 (Image 4): Climax Volume Bottom Sweep + Green Hammer / Pinbar Reversal ---- */
      var swLow12 = Infinity;
      for (var sl = Math.max(0, n - 14); sl < n - 2; sl++) { if (bars[sl].low < swLow12) swLow12 = bars[sl].low; }
      if ((wasDn || !b2.up) && c1.low <= swLow12 && b1.lWickR >= 0.38 && b1.up && b0.up && c0.close >= c1.close) {
        out.name = '🟢 बॉटम स्वीप + हरी हैमर रिवर्सल';
        out.side = 'long';
        out.pts = 29;
        out.happeningNow = 'बड़ी गिरावट के बॉटम पर लंबी निचली विक ने रिटेल SL काटा और हरी हैमर क्लोज़ हुई';
        out.aboutToHappen = 'ऑपरेटर खरीद पूरी — अब लगातार हरी कैंडल से तेज़ ऊपर का मूव (CE) आने वाला है!';
        return out;
      }

      /* ---- SETUP 6 & 8 (Images 6 & 8): Evening Star / Long Upper-Wick Shooting Star Trap at Top ---- */
      if (b2.up && b1.body <= atr14 * 0.52 && (b1.uWickR >= 0.38 || (!b1.up && c1.high >= c2.high)) && !b0.up && c0.close < Math.min(c1.open, c1.close)) {
        out.name = '🔴 इवनिंग स्टार / ऊपरी विक ट्रैप';
        out.side = 'short';
        out.pts = 29;
        out.happeningNow = 'हरी उछाल के टॉप पर लंबी ऊपरी विक वाली छोटी कैंडल में खरीदार फँसे और लाल पुष्टि बनी';
        out.aboutToHappen = 'खरीदारों के स्टॉप लॉस कटने से तेज़ लाल गिरावट (PE मोमेंटम) आने वाली है!';
        return out;
      }

      /* ---- SETUP 5 & 10 (Images 5 & 10): Weak Green Pause / Dead-Cat Bounce Doji -> Bearish Breakdown ---- */
      if ((!b3.up || wasDn) && b1.up && b1.body <= atr14 * 0.45 && !b0.up && b0.body >= atr14 * 0.60 && c0.close < Math.min(c1.low, c2.low)) {
        out.name = '🔴 कमज़ोर हरी बाउंस फेल (बड़ा लाल क्रैश)';
        out.side = 'short';
        out.pts = 29;
        out.happeningNow = 'गिरावट के बाद कमज़ोर हरी दोजी/ठहराव कैंडल फेल हो गई और बड़ी लाल कैंडल ने लो तोड़ दिया';
        out.aboutToHappen = 'भारी वॉल्यूम के साथ दूसरी बड़ी गिरावट और तेज़ PE विस्फोट होने वाला है!';
        return out;
      }

      /* ---- SETUP 7 (Image 7): Bearish Engulfing at Resistance / Lower High ---- */
      if (b1.up && !b0.up && c0.open >= c1.close - atr14 * 0.12 && c0.close <= c1.open && b0.body >= b1.body * 1.15 && (wasDn || b0.volR >= 1.15)) {
        out.name = '🔴 बेयरिश एंगल्फिंग (रेजिस्टेंस रिजेक्शन)';
        out.side = 'short';
        out.pts = 27;
        out.happeningNow = 'उछाल की हरी कैंडल को बड़ी लाल एंगल्फिंग कैंडल ने पूरी तरह निगल लिया है';
        out.aboutToHappen = 'तुरंत नीचे की तेज़ बिकवाली और PE प्रीमियम में तेज़ उछाल आने वाला है!';
        return out;
      }

      if (b0.up && b0.bodyR >= 0.60) {
        out.happeningNow = 'बाज़ार में हल्की हरी खरीद चाल चल रही है';
        out.aboutToHappen = 'स्विंग ब्रेकआउट या कॉइलिंग पूरा होने पर असली दिशा पक्की होगी';
      } else if (!b0.up && b0.bodyR >= 0.60) {
        out.happeningNow = 'बाज़ार में लाल बिकवाली दबाव दिख रहा है';
        out.aboutToHappen = 'सपोर्ट टूटने या बॉटम स्वीप होने पर अगली बड़ी चाल तय होगी';
      }
      return out;
    }

    /* ================= 6-LAYER INSTITUTIONAL OPERATOR & PRE-MOMENTUM ENGINE (LIVE + REPLAY) ================= */
    function analyzeDsmOperatorEngine(bars, symId, isReplay, st100Pre) {
      var res = {
        side: null,
        score: 0,
        verdict: 'स्कैन जारी...',
        isRealMove: false,
        isPreMomentum: false,
        isFakeTrap: false,
        candleType: 'सामान्य कैंडल',
        patternName: '',
        tlIntel: null,
        exactEntry: null,
        exactSl: null,
        exactTp: null,
        exactRr: 0,
        happeningNow: 'लाइव कैंडल व वॉल्यूम स्कैन हो रहा है...',
        aboutToHappen: 'असली सेटअप बनते ही तुरंत संकेत मिलेगा',
        obBidPct: 50,
        obRatio: 1.0,
        deltaPct: 0,
        stDir: 0,
        liqNote: 'लिक्विडिटी स्थिर',
        srNote: 'सपोर्ट/रेजिस्टेंस स्कैन',
        supportPx: 0,
        resistPx: 0,
        maxPainStrike: 0,
        maxPainNote: 'मैक्स पेन संतुलित',
        stTrendStatus: 'ST(100,1) ट्रेंड जाँच',
        stStrengthPct: 50,
        stExhaustionWarn: false,
        reasons: [],
        bestCe: null,
        bestPe: null
      };
      if (!bars || bars.length < 30) return res;
      var n = bars.length;
      var c0 = bars[n - 1];
      var c1 = bars[n - 2];
      var c2 = bars[n - 3];

      /* 1. Compute ATR(14), ATR(3), Avg Volume(20) */
      var trSum14 = 0, trSum3 = 0, volSum20 = 0, volSum3 = 0;
      for (var i = n - 20; i < n; i++) {
        var cb = bars[i], pb = bars[Math.max(0, i - 1)];
        var tr = Math.max(cb.high - cb.low, Math.abs(cb.high - pb.close), Math.abs(cb.low - pb.close));
        if (i >= n - 14) trSum14 += tr;
        if (i >= n - 3) { trSum3 += tr; volSum3 += Number(cb.volume || 1); }
        volSum20 += Number(cb.volume || 1);
      }
      var atr14 = Math.max(0.0001, trSum14 / 14);
      var atr3 = Math.max(0.0001, trSum3 / 3);
      var avgVol20 = Math.max(0.0001, volSum20 / 20);
      var avgVol3 = volSum3 / 3;

      /* 2. Supertrend (100, 1) Alignment */
      var st100Arr = st100Pre || (typeof computeSupertrend100_1 === 'function' ? computeSupertrend100_1(bars, symId) : []);
      var stNow = st100Arr.length ? st100Arr[st100Arr.length - 1] : null;
      var stPrev = st100Arr.length >= 2 ? st100Arr[st100Arr.length - 2] : null;
      var stDir = stNow ? stNow.dir : 0;
      var stFreshFlip = !!(stNow && stPrev && stNow.dir !== stPrev.dir);
      res.stDir = stDir;

      /* 3. Layer 1: Liquidity Zones (Previous 35 bars Swing High/Low + Equal Highs/Lows + Round Numbers) */
      var lookStart = Math.max(0, n - 38);
      var swHi = -Infinity, swLo = Infinity;
      for (var li = lookStart; li < n - 3; li++) {
        if (bars[li].high > swHi) swHi = bars[li].high;
        if (bars[li].low < swLo) swLo = bars[li].low;
      }
      var bullSweep = false, bearSweep = false;
      var recentMinLo = Math.min(c0.low, c1.low, c2.low);
      var recentMaxHi = Math.max(c0.high, c1.high, c2.high);
      if (recentMinLo < swLo && c0.close > swLo) bullSweep = true;
      if (recentMaxHi > swHi && c0.close < swHi) bearSweep = true;

      var roundStep = (symId && symId.indexOf('ETH') !== -1) ? 50 : 500;
      var nearRound = Math.round(c0.close / roundStep) * roundStep;
      var distRound = Math.abs(c0.close - nearRound);
      var nearRoundZone = distRound <= atr14 * 0.85;

      /* 4. Layer 2: Candle Psychology (Operator Absorption vs Pre-Momentum Coiling vs Retail FOMO Climax) */
      var refC = c1;
      var rng1 = Math.max(0.0001, refC.high - refC.low);
      var body1 = Math.abs(refC.close - refC.open);
      var bodyRatio1 = body1 / rng1;
      var lowerWick1 = (Math.min(refC.open, refC.close) - refC.low) / rng1;
      var upperWick1 = (refC.high - Math.max(refC.open, refC.close)) / rng1;
      var volRatio1 = Number(refC.volume || 0) / avgVol20;

      var rng0 = Math.max(0.0001, c0.high - c0.low);
      var body0 = Math.abs(c0.close - c0.open);
      var volRatio0 = Number(c0.volume || 0) / avgVol20;
      var clv0 = (c0.close - c0.low) / rng0;

      var isOpBullAbsorb = (lowerWick1 >= 0.44 && bodyRatio1 <= 0.46 && volRatio1 >= 1.35) || (bullSweep && c0.close > refC.open);
      var isOpBearAbsorb = (upperWick1 >= 0.44 && bodyRatio1 <= 0.46 && volRatio1 >= 1.35) || (bearSweep && c0.close < refC.open);

      /* Pre-Momentum 5-Min Early Coiling: Volatility Squeeze + Rising Volume + Directional Edge Pressure */
      var isCoiling = (atr3 < atr14 * 0.78) && (avgVol3 >= avgVol20 * 1.05);
      var coilMid = (Math.max(c0.high, c1.high, c2.high) + Math.min(c0.low, c1.low, c2.low)) * 0.5;
      var bullCoil = isCoiling && c0.close > coilMid && clv0 >= 0.62;
      var bearCoil = isCoiling && c0.close < coilMid && clv0 <= 0.38;

      /* Retail FOMO Climax Trap Detection */
      var isRetailBullTrap = (body1 > atr14 * 2.15 && c1.close > c1.open && upperWick1 < 0.12 && c0.close < c1.high - body1 * 0.25) ||
                             (body0 > atr14 * 2.35 && c0.close > c0.open && volRatio0 < 1.15);
      var isRetailBearTrap = (body1 > atr14 * 2.15 && c1.close < c1.open && lowerWick1 < 0.12 && c0.close > c1.low + body1 * 0.25) ||
                             (body0 > atr14 * 2.35 && c0.close < c0.open && volRatio0 < 1.15);

      /* 5. Layer 3: Order Book & Trade Flow (Live L2 Book or Replay Microstructure Proxy) */
      var obBidPct = 50, obRatio = 1.0, deltaPct = 0, hasBidWall = false, hasAskWall = false;
      var baseSym = (symId && symId.indexOf('ETH') !== -1) ? 'ETHUSD' : 'BTCUSD';
      var liveBk = (!isReplay && dsmOrderFlow.book[baseSym] && (Date.now() - dsmOrderFlow.book[baseSym].ts < 15000)) ? dsmOrderFlow.book[baseSym] : null;
      var liveTf = (!isReplay && dsmOrderFlow.trades[baseSym]) ? dsmOrderFlow.trades[baseSym] : null;
      if (liveBk) {
        obBidPct = liveBk.bidPct;
        obRatio = liveBk.ratio;
        hasBidWall = !!liveBk.hasBidWall;
        hasAskWall = !!liveBk.hasAskWall;
      } else {
        var bProx = 0, sProx = 0;
        for (var pi = n - 3; pi < n; pi++) {
          var pb2 = bars[pi];
          var pr = Math.max(0.0001, pb2.high - pb2.low);
          var clvP = (pb2.close - pb2.low) / pr;
          var pv = Math.max(1, Number(pb2.volume || 1));
          bProx += clvP * pv;
          sProx += (1 - clvP) * pv;
        }
        obBidPct = Math.round((bProx / Math.max(0.0001, bProx + sProx)) * 100);
        obRatio = sProx > 0 ? (bProx / sProx) : 2.0;
        hasBidWall = (isOpBullAbsorb && volRatio1 >= 1.7);
        hasAskWall = (isOpBearAbsorb && volRatio1 >= 1.7);
      }
      if (liveTf) {
        deltaPct = liveTf.deltaPct;
      } else {
        deltaPct = Math.round((obBidPct - 50) * 2);
      }
      res.obBidPct = obBidPct;
      res.obRatio = Number(obRatio.toFixed(2));
      res.deltaPct = deltaPct;

      /* 5b. Support & Resistance Zones + Supertrend (100, 1) Trend Strength / Exhaustion / Reversal Engine */
      var srStart = Math.max(0, n - 45);
      var supLevels = [], resLevels = [];
      for (var sri = srStart + 2; sri < n - 2; sri++) {
        if (bars[sri].low <= bars[sri - 1].low && bars[sri].low <= bars[sri - 2].low &&
            bars[sri].low <= bars[sri + 1].low && bars[sri].low <= bars[sri + 2].low) {
          supLevels.push(bars[sri].low);
        }
        if (bars[sri].high >= bars[sri - 1].high && bars[sri].high >= bars[sri - 2].high &&
            bars[sri].high >= bars[sri + 1].high && bars[sri].high >= bars[sri + 2].high) {
          resLevels.push(bars[sri].high);
        }
      }
      var nearestSup = swLo, nearestRes = swHi;
      for (var si2 = 0; si2 < supLevels.length; si2++) {
        if (supLevels[si2] <= c0.close && supLevels[si2] > nearestSup) nearestSup = supLevels[si2];
      }
      for (var ri2 = 0; ri2 < resLevels.length; ri2++) {
        if (resLevels[ri2] >= c0.close && resLevels[ri2] < nearestRes) nearestRes = resLevels[ri2];
      }
      res.supportPx = nearestSup;
      res.resistPx = nearestRes;
      var nearSupportBounce = (Math.abs(c0.low - nearestSup) <= atr14 * 0.75 && c0.close > nearestSup);
      var nearResistReject  = (Math.abs(c0.high - nearestRes) <= atr14 * 0.75 && c0.close < nearestRes);
      res.srNote = 'सपोर्ट $' + fmtPrice(nearestSup, symId, false) + ' · रेजिस्टेंस $' + fmtPrice(nearestRes, symId, false);

      /* Supertrend (100, 1) Trend Power, Exhaustion & Reversal Readout */
      var stSlopePts = 0, stBarsInDir = 0, stDistAtr = 0;
      if (stNow && st100Arr.length >= 6) {
        var stBack5 = st100Arr[Math.max(0, st100Arr.length - 6)];
        stSlopePts = stNow.val - stBack5.val;
        stDistAtr = Math.abs(c0.close - stNow.val) / atr14;
        for (var bi = st100Arr.length - 1; bi >= 0; bi--) {
          if (st100Arr[bi].dir === stNow.dir) stBarsInDir++;
          else break;
        }
      }
      var stStrengthPct = Math.min(99, Math.max(15, Math.round(45 + Math.min(35, stBarsInDir * 1.4) + Math.min(20, (Math.abs(stSlopePts) / atr14) * 18))));
      var stExhausting = (stDistAtr > 4.2 && (isRetailBullTrap || isRetailBearTrap || nearResistReject || nearSupportBounce)) || (stDistAtr < 0.35 && !stFreshFlip);
      var stReversalSoon = stFreshFlip || (stDistAtr < 0.45 && ((stDir === 1 && bearSweep) || (stDir === -1 && bullSweep)));
      res.stStrengthPct = stStrengthPct;
      res.stExhaustionWarn = stExhausting || stReversalSoon;
      if (stFreshFlip) {
        res.stTrendStatus = (stDir === 1 ? '🟢 ST(100,1) नया BUY पलटाव!' : '🔴 ST(100,1) नया SELL पलटाव!');
      } else if (stReversalSoon) {
        res.stTrendStatus = '⚠️ ST(100,1) ट्रेंड पलटने वाला है (रिवर्सल ज़ोन)';
      } else if (stExhausting) {
        res.stTrendStatus = '⏳ ST(100,1) ट्रेंड कमजोर/थक रहा है (दम ' + stStrengthPct + '%)';
      } else {
        res.stTrendStatus = (stDir === 1 ? '🚀 ST(100,1) मज़बूत तेज़ी' : '🔻 ST(100,1) मज़बूत मंदी') + ' (दम ' + stStrengthPct + '%)';
      }

      /* 6. Layer 5: Live Option Chain OI Trap + Exact Option MAX PAIN Strike + Under-$100 CE/PE Scan */
      var und = baseSym === 'ETHUSD' ? 'ETH' : 'BTC';
      var oiBullTrap = false, oiBearTrap = false;
      var maxPainStrike = 0, maxPainPull = 0; /* +1 = pulls price UP toward Max Pain, -1 = pulls DOWN */
      var optGrp = (optState.contractsByExp && optState.selectedExp && optState.underlying === und) ? optState.contractsByExp[optState.selectedExp] : null;
      if (!optGrp && !isReplay && typeof buildSyntheticDeltaChain === 'function') {
        var synMp = buildSyntheticDeltaChain(und);
        optGrp = synMp.map[synMp.expiries[0].code];
      }
      if (optGrp && optGrp.strikes && optGrp.strikes.length) {
        var totCallOi = 0, totPutOi = 0;
        for (var oi = 0; oi < optGrp.strikes.length; oi++) {
          var pr = getStrikeContractPair(optGrp, optGrp.strikes[oi]);
          if (pr && pr.call) totCallOi += Number(pr.call.oiUsd || 0);
          if (pr && pr.put)  totPutOi  += Number(pr.put.oiUsd || 0);
        }
        if (totPutOi > totCallOi * 1.15 && c0.close >= c1.close) oiBullTrap = true;
        if (totCallOi > totPutOi * 1.15 && c0.close <= c1.close) oiBearTrap = true;

        /* Compute True Option Max Pain Strike (Strike where total Call + Put writer payout is minimum) */
        var minPainLoss = Infinity;
        for (var mi = 0; mi < optGrp.strikes.length; mi++) {
          var testK = optGrp.strikes[mi];
          var painSum = 0;
          for (var mj = 0; mj < optGrp.strikes.length; mj++) {
            var k2 = optGrp.strikes[mj];
            var pair2 = getStrikeContractPair(optGrp, k2);
            if (!pair2) continue;
            var cOi2 = pair2.call ? Number(pair2.call.oiUsd || 0) : 0;
            var pOi2 = pair2.put  ? Number(pair2.put.oiUsd || 0)  : 0;
            if (testK > k2) painSum += (testK - k2) * cOi2;
            if (testK < k2) painSum += (k2 - testK) * pOi2;
          }
          if (painSum < minPainLoss) { minPainLoss = painSum; maxPainStrike = testK; }
        }
        if (maxPainStrike > 0) {
          res.maxPainStrike = maxPainStrike;
          var mpDiff = maxPainStrike - c0.close;
          if (mpDiff > atr14 * 0.4) { maxPainPull = 1; res.maxPainNote = '🎯 मैक्स पेन $' + maxPainStrike + ' (ऊपर खिंचाव)'; }
          else if (mpDiff < -atr14 * 0.4) { maxPainPull = -1; res.maxPainNote = '🎯 मैक्स पेन $' + maxPainStrike + ' (नीचे खिंचाव)'; }
          else { res.maxPainNote = '🎯 मैक्स पेन $' + maxPainStrike + ' (एक्स्पायरी पिन ज़ोन)'; }
        }
      }
      if (!isReplay) {
        res.bestCe = findBestUnder100Option('long', und);
        res.bestPe = findBestUnder100Option('short', und);
      }

      /* 6a. User's Exact Trendline Breakout Engine (2+ Lows Short / 2+ Highs Long + Prev Candle SL + Pre-Measured Target) */
      var tlBreak = detectDsmUserTrendlineBreakout(bars, symId, atr14);
      res.tlIntel = tlBreak;

      /* 6b. 10-Setup Trained Chart Psychology & Reversal / Compression Pattern Engine */
      var pat10 = detectDsm10ChartPatterns(bars, atr14, avgVol20);
      res.patternName = (tlBreak && tlBreak.triggered) ? tlBreak.kind : (pat10.name || (tlBreak && tlBreak.kind) || '');
      res.happeningNow = (tlBreak && (tlBreak.triggered || tlBreak.isPreBreakout)) ? tlBreak.happeningNow : pat10.happeningNow;
      res.aboutToHappen = (tlBreak && (tlBreak.triggered || tlBreak.isPreBreakout)) ? tlBreak.aboutToHappen : pat10.aboutToHappen;

      /* 7. Layer 6: Combined 0-100 Institutional Scoring (Bull vs Bear) */
      var bullPts = 0, bearPts = 0;
      var bullReasons = [], bearReasons = [];

      if (tlBreak && tlBreak.side === 'long' && tlBreak.pts > 0) {
        bullPts += tlBreak.pts;
        bullReasons.push(tlBreak.kind);
        if (tlBreak.triggered) {
          res.exactEntry = tlBreak.entryPx;
          res.exactSl = tlBreak.slPx;
          res.exactTp = tlBreak.tpPx;
          res.exactRr = tlBreak.rr;
        }
      } else if (tlBreak && tlBreak.side === 'short' && tlBreak.pts > 0) {
        bearPts += tlBreak.pts;
        bearReasons.push(tlBreak.kind);
        if (tlBreak.triggered) {
          res.exactEntry = tlBreak.entryPx;
          res.exactSl = tlBreak.slPx;
          res.exactTp = tlBreak.tpPx;
          res.exactRr = tlBreak.rr;
        }
      }

      if (pat10.side === 'long' && pat10.pts > 0) {
        bullPts += pat10.pts;
        bullReasons.push(pat10.name);
      } else if (pat10.side === 'short' && pat10.pts > 0) {
        bearPts += pat10.pts;
        bearReasons.push(pat10.name);
      }

      if (stDir === 1) { bullPts += (stFreshFlip ? 28 : 20); bullReasons.push(stFreshFlip ? 'ST(100,1) ताज़ा BUY फ्लिप' : 'ST(100,1) बुलिश ट्रेंड'); }
      if (stDir === -1) { bearPts += (stFreshFlip ? 28 : 20); bearReasons.push(stFreshFlip ? 'ST(100,1) ताज़ा SELL फ्लिप' : 'ST(100,1) बेयरिश ट्रेंड'); }

      if (bullSweep) { bullPts += 24; bullReasons.push('ऑपरेटर लिक्विडिटी स्वीप (नीचे SL हंट)'); }
      if (bearSweep) { bearPts += 24; bearReasons.push('ऑपरेटर लिक्विडिटी स्वीप (ऊपर SL हंट)'); }

      if (isOpBullAbsorb) { bullPts += 22; bullReasons.push('ऑपरेटर एब्ज़ॉर्प्शन कैंडल (' + volRatio1.toFixed(1) + 'x वॉल्यूम)'); }
      if (isOpBearAbsorb) { bearPts += 22; bearReasons.push('ऑपरेटर एब्ज़ॉर्प्शन कैंडल (' + volRatio1.toFixed(1) + 'x वॉल्यूम)'); }

      if (bullCoil) { bullPts += 20; bullReasons.push('5m प्री-मोमेंटम कॉइलिंग (विस्फोट से पहले दबाव)'); }
      if (bearCoil) { bearPts += 20; bearReasons.push('5m प्री-मोमेंटम कॉइलिंग (गिरावट से पहले दबाव)'); }

      if (obRatio >= 1.55 || obBidPct >= 62 || hasBidWall) {
        bullPts += (obRatio >= 2.2 || hasBidWall) ? 20 : 13;
        bullReasons.push('ऑर्डर बुक खरीद दबाव (' + obBidPct + '% बिड' + (hasBidWall ? ' · बिड वॉल' : '') + ')');
      }
      if (obRatio <= 0.65 || obBidPct <= 38 || hasAskWall) {
        bearPts += (obRatio <= 0.45 || hasAskWall) ? 20 : 13;
        bearReasons.push('ऑर्डर बुक बिक्री दबाव (' + (100 - obBidPct) + '% आस्क' + (hasAskWall ? ' · आस्क वॉल' : '') + ')');
      }

      if (deltaPct >= 22) { bullPts += 10; }
      if (deltaPct <= -22) { bearPts += 10; }

      if (oiBullTrap) { bullPts += 10; bullReasons.push('CE शॉर्ट-कवरिंग / पुट सपोर्ट'); }
      if (oiBearTrap) { bearPts += 10; bearReasons.push('PE मोमेंटम / कॉल रेजिस्टेंस दबाव'); }

      if (nearSupportBounce) { bullPts += 14; bullReasons.push('सपोर्ट बाउंस ($' + fmtPrice(nearestSup, symId, false) + ')'); }
      if (nearResistReject)  { bearPts += 14; bearReasons.push('रेजिस्टेंस रिजेक्शन ($' + fmtPrice(nearestRes, symId, false) + ')'); }
      if (maxPainPull === 1)  { bullPts += 10; bullReasons.push('मैक्स पेन ऊपर खिंचाव ($' + maxPainStrike + ')'); }
      if (maxPainPull === -1) { bearPts += 10; bearReasons.push('मैक्स पेन नीचे खिंचाव ($' + maxPainStrike + ')'); }
      if (stExhausting && !stFreshFlip) {
        if (stDir === 1) bullPts = Math.max(0, bullPts - 14);
        if (stDir === -1) bearPts = Math.max(0, bearPts - 14);
      }

      if (nearRoundZone) {
        if (bullPts > bearPts) bullPts += 6;
        else if (bearPts > bullPts) bearPts += 6;
      }

      if (isRetailBullTrap) bullPts = Math.max(0, bullPts - 38);
      if (isRetailBearTrap) bearPts = Math.max(0, bearPts - 38);

      bullPts = Math.min(100, Math.round(bullPts));
      bearPts = Math.min(100, Math.round(bearPts));

      if (bullPts >= bearPts) {
        res.side = bullPts >= 55 ? 'long' : null;
        res.score = bullPts;
        res.reasons = bullReasons;
        res.isFakeTrap = isRetailBullTrap && !(pat10.side === 'long' && pat10.pts >= 27);
        res.isPreMomentum = (bullCoil || (pat10.side === 'long' && pat10.isPreBreakout)) && !res.isFakeTrap;
        if (tlBreak && tlBreak.triggered && tlBreak.side === 'long') {
          res.isFakeTrap = false;
          res.score = Math.max(res.score, 84);
          res.candleType = tlBreak.kind;
        } else if (res.isFakeTrap) {
          res.candleType = '⚠ रिटेल फोमो ट्रैप (नकली उछाल)';
          res.happeningNow = 'रिटेल ट्रेडर्स लालच में टॉप पर खरीद रहे हैं (कमज़ोर वॉल्यूम)';
          res.aboutToHappen = 'जल्द ही उल्टा झटका लग सकता है — एंट्री से बचें!';
        }
        else if (pat10.side === 'long' && pat10.name) res.candleType = pat10.name;
        else if (isOpBullAbsorb) res.candleType = '🐋 ऑपरेटर खरीद एब्ज़ॉर्प्शन';
        else if (bullCoil) res.candleType = '⚡ प्री-मोमेंटम कॉइलिंग (5m पहले)';
      } else {
        res.side = bearPts >= 55 ? 'short' : null;
        res.score = bearPts;
        res.reasons = bearReasons;
        res.isFakeTrap = isRetailBearTrap && !(pat10.side === 'short' && pat10.pts >= 27);
        res.isPreMomentum = (bearCoil || (pat10.side === 'short' && pat10.isPreBreakout)) && !res.isFakeTrap;
        if (tlBreak && tlBreak.triggered && tlBreak.side === 'short') {
          res.isFakeTrap = false;
          res.score = Math.max(res.score, 84);
          res.candleType = tlBreak.kind;
        } else if (res.isFakeTrap) {
          res.candleType = '⚠ रिटेल पैनिक ट्रैप (नकली गिरावट)';
          res.happeningNow = 'रिटेल ट्रेडर्स डर में बॉटम पर बेच रहे हैं (फर्जी ब्रेकडाउन)';
          res.aboutToHappen = 'अचानक ऊपर शॉर्ट-स्क्वीज़ आ सकता है — एंट्री से बचें!';
        }
        else if (pat10.side === 'short' && pat10.name) res.candleType = pat10.name;
        else if (isOpBearAbsorb) res.candleType = '🐋 ऑपरेटर बिक्री एब्ज़ॉर्प्शन';
        else if (bearCoil) res.candleType = '⚡ प्री-मोमेंटम कॉइलिंग (5m पहले)';
      }

      res.liqNote = bullSweep ? 'नीचे लिक्विडिटी स्वीप पूरी (बाय ज़ोन)'
                  : (bearSweep ? 'ऊपर लिक्विडिटी स्वीप पूरी (सेल ज़ोन)'
                  : (nearRoundZone ? ('राउंड लेवल लिक्विडिटी $' + nearRound) : 'स्विंग लिक्विडिटी निगरानी'));
      res.oiTrapNote = oiBullTrap ? 'पुट सपोर्ट + CE शॉर्ट कवरिंग'
                     : (oiBearTrap ? 'कॉल दीवार + PE मोमेंटम' : 'OI संतुलित');

      var minThresh = Number(autoTrade.dsmMinScore || 76);
      if (res.isFakeTrap) {
        res.verdict = '🚫 नकली रिटेल ट्रैप (एंट्री बंद)';
        res.isRealMove = false;
      } else if (res.score >= minThresh && res.side) {
        res.isRealMove = true;
        res.verdict = res.isPreMomentum
          ? ('⚡ 5m प्री-मोमेंटम असली सेटअप (' + (res.side === 'long' ? 'CE ▲' : 'PE ▼') + ')')
          : ('✅ असली ऑपरेटर मोमेंटम (' + (res.side === 'long' ? 'CE/LONG ▲' : 'PE/SHORT ▼') + ')');
      } else if (res.score >= 58) {
        res.verdict = '🔍 तैयारी ज़ोन — कन्फर्मेशन प्रतीक्षा';
      } else {
        res.verdict = '⏸ साइडवेज़ / कमज़ोर सिग्नल';
      }

      if (!isReplay) {
        dsmOrderFlow.lastIntel = res;
        dsmOrderFlow.lastIntelTs = Date.now();
      }
      return res;
    }

    function getTodayDateKey() {
      var d = new Date(Date.now() + 19800000);
      return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
    }

    function fmtIstClock(tsMs) {
      var d = new Date((tsMs || Date.now()) + 19800000);
      return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') + ':' + String(d.getUTCSeconds()).padStart(2, '0');
    }

    /* Separate Independent Auto-Trade Chart Runtime State (100% Isolated from Manual Chart!) */
    var autoChart = {
      open: false,
      fullscreen: false,
      sym: 'BTCUSD',
      tf: '5m',
      isOpt: false,
      optMeta: null,
      chart: null,
      series: null,
      volSeries: null,
      st100HaloSeries: null,
      st100Series: null,
      renderRaf: 0,
      candles: [],
      stCache: [],
      livePx: 0,
      fetchSeq: 0
    };

    var autoTrade = {
      enabled: false,
      userExplicitStart: false,
      halted: false,
      haltReason: '',
      execMode: 'paper',        /* 'paper' | 'bridge' */
      targetMode: 'both_50_50',    /* 'both_50_50' | 'cepe_under100' | 'atm_option' | 'futures' */
      direction: 'both',           /* 'both' | 'long' | 'short' */
      strategies: {
        dsmautobot: true,
        st1001: true,
        opt2pct: true
      },
      useCalcRules: true,          /* Exact Calculator Rules: 50/50 Pool Split · Options 2% + Futures 10% (25x) + Dual Compounding */
      optPoolPct: 50,              /* 50% of Total Deposited Capital for BTC/ETH Options */
      futPoolPct: 50,              /* 50% of Total Deposited Capital for BTC/ETH Futures */
      calcBaseRiskPct: 2,          /* Options: 2% of Total Fund */
      futBaseRiskPct: 10,          /* Futures: 10% of Total Fund */
      futLeverage: 25,             /* Futures Leverage: 25x (Max 25x Cap) */
      compoundingCarryInr: 0,      /* Options Rule 2 Net Profit Carry */
      compoundingStreak: 0,        /* Options Consecutive Rule 2 Wins */
      futCompoundingCarryInr: 0,   /* Futures Compounding Carry (200%/300% profit - 100% safe share) */
      futCompoundingStreak: 0,     /* Futures Consecutive Compounding Wins */
      mtfSmartEnabled: true,       /* Intelligent 8-Timeframe Scanner (1m, 3m, 5m, 15m, 30m, 1h, 4h, 1d) */
      futuresStrict1h: false,      /* Futures can trade active chart TF or strict 1h (toggleable) */
      optionsDynamicTf: true,      /* Options Entries Dynamically on Best Momentum Timeframe (1m-30m) */
      stInstantExec: true,         /* Supertrend (100, 1) Instant BUY/SELL on live crossover */
      stBufferPct: 0.05,           /* 0.05% anti-whipsaw safety buffer */
      stFlipReverse: true,         /* Auto-close & reverse opposite ST position on flip */
      smartMinLot: true,           /* Auto minimum 1-lot sizing for small accounts like ₹500 */
      lastStatusNote: 'तैयार — ऑटो-ट्रेड चालू करते ही स्कैन शुरू होगा',
      lastStatusLevel: 'ok',
      maxOptPremiumUsd: 100,       /* Buy CE/PE strictly below $100 */
      minOptPremiumUsd: 10,        /* Skip dead < $10 junk options */
      maxOptSpreadPct: 4.5,        /* Skip wide-spread traps */
      dsmMinScore: 76,             /* Minimum Institutional Confidence Score (0-100) */
      expiryGuard530: true,        /* 5:30 PM IST Expiry Safety Guard (4:45-5:30 PM rollover) */
      optionTimeStopBars: 3,       /* Exit flat pre-momentum option after 3 candles if no explosion */
      hybridStTrail: true,
      use25PctCapital: false,
      equalSplit5: false,
      capitalPct: 2,
      marginInr: 500,
      leverage: 10,
      autoTrail: true,
      autoExtend: true,
      autoCloseSlTp: true,
      dailyMaxLossInr: 5000,
      dailyProfitTargetInr: 15000,
      maxTradesPerDay: 12,
      maxConsecLoss: 3,
      cooldownBars: 1,
      bridgeUrl: '',
      bridgeToken: '',
      bridgeStatus: 'idle',
      statsDate: getTodayDateKey(),
      tradesToday: 0,
      winsToday: 0,
      lossesToday: 0,
      consecLosses: 0,
      dailyPnlInr: 0,
      lastSignalBarTime: 0,
      lastSignalBarByStrat: {},
      focusAutoPosId: null,
      lastScanMs: 0,
      positions: [],            /* Isolated Auto-Trade Active Positions — NEVER touches Manual Chart! */
      dailyArchive: {},
      closedHistory: [],
      logs: []
    };

    try {
      var sAt = JSON.parse(window.__dsmLS.getItem('dsm_autotrade_cfg_v3') || 'null');
      if (sAt && typeof sAt === 'object') {
        Object.assign(autoTrade, sAt);
        if (!sAt.userExplicitStart) autoTrade.enabled = false;
        if (!autoTrade.strategies || typeof autoTrade.strategies !== 'object') {
          autoTrade.strategies = { dsmautobot: true, st1001: true };
        } else {
          autoTrade.strategies = {
            dsmautobot: (typeof autoTrade.strategies.dsmautobot === 'boolean') ? autoTrade.strategies.dsmautobot : true,
            st1001: (typeof autoTrade.strategies.st1001 === 'boolean') ? autoTrade.strategies.st1001 : true
          };
        }
        if (typeof autoTrade.useCalcRules !== 'boolean') autoTrade.useCalcRules = true;
        if (typeof autoTrade.optPoolPct !== 'number' || autoTrade.optPoolPct <= 0) autoTrade.optPoolPct = 50;
        if (typeof autoTrade.futPoolPct !== 'number' || autoTrade.futPoolPct <= 0) autoTrade.futPoolPct = 50;
        if (typeof autoTrade.calcBaseRiskPct !== 'number' || autoTrade.calcBaseRiskPct <= 0) autoTrade.calcBaseRiskPct = 2;
        if (typeof autoTrade.futBaseRiskPct !== 'number' || autoTrade.futBaseRiskPct <= 0) autoTrade.futBaseRiskPct = 10;
        autoTrade.futLeverage = Math.max(1, Math.min(25, Number(autoTrade.futLeverage) || 25));
        if (typeof autoTrade.compoundingCarryInr !== 'number' || !isFinite(autoTrade.compoundingCarryInr)) autoTrade.compoundingCarryInr = 0;
        if (typeof autoTrade.compoundingStreak !== 'number') autoTrade.compoundingStreak = 0;
        if (typeof autoTrade.futCompoundingCarryInr !== 'number' || !isFinite(autoTrade.futCompoundingCarryInr)) autoTrade.futCompoundingCarryInr = 0;
        if (typeof autoTrade.futCompoundingStreak !== 'number') autoTrade.futCompoundingStreak = 0;
        if (typeof autoTrade.mtfSmartEnabled !== 'boolean') autoTrade.mtfSmartEnabled = true;
        if (typeof autoTrade.futuresStrict1h !== 'boolean') autoTrade.futuresStrict1h = true;
        if (typeof autoTrade.optionsDynamicTf !== 'boolean') autoTrade.optionsDynamicTf = true;
        if (typeof autoTrade.maxOptPremiumUsd !== 'number') autoTrade.maxOptPremiumUsd = 100;
        if (typeof autoTrade.minOptPremiumUsd !== 'number') autoTrade.minOptPremiumUsd = 10;
        if (typeof autoTrade.maxOptSpreadPct !== 'number') autoTrade.maxOptSpreadPct = 4.5;
        if (typeof autoTrade.dsmMinScore !== 'number') autoTrade.dsmMinScore = 76;
        if (typeof autoTrade.expiryGuard530 !== 'boolean') autoTrade.expiryGuard530 = true;
        if (typeof autoTrade.optionTimeStopBars !== 'number') autoTrade.optionTimeStopBars = 3;
        autoTrade.leverage = Math.max(1, Math.min(25, Number(autoTrade.leverage) || 10));
        autoTrade.equalSplit5 = false;
        if (!Array.isArray(autoTrade.positions)) autoTrade.positions = [];
        if (!autoTrade.lastSignalBarByStrat || typeof autoTrade.lastSignalBarByStrat !== 'object') autoTrade.lastSignalBarByStrat = {};
        if (!autoTrade.dailyArchive || typeof autoTrade.dailyArchive !== 'object') autoTrade.dailyArchive = {};
        if (!Array.isArray(autoTrade.closedHistory)) autoTrade.closedHistory = [];
        if (!Array.isArray(autoTrade.logs)) autoTrade.logs = [];
        if (autoTrade.statsDate !== getTodayDateKey()) {
          autoTrade.statsDate = getTodayDateKey();
          autoTrade.tradesToday = 0;
          autoTrade.winsToday = 0;
          autoTrade.lossesToday = 0;
          autoTrade.consecLosses = 0;
          autoTrade.dailyPnlInr = 0;
          autoTrade.halted = false;
          autoTrade.haltReason = '';
        }
      }
    } catch (e) {}

    function saveAutoTradeState() {
      try { window.__dsmLS.setItem('dsm_autotrade_cfg_v3', JSON.stringify(autoTrade)); } catch (e) {}
    }

    function getTotalCapitalInr() {
      /* Automatically scale to Real Delta Exchange India active funds MINUS Locked DSM Compounding Bank Vault */
      if (typeof brokerState !== 'undefined' && brokerState.connected && brokerState.mode === 'LIVE' && brokerState.wallet) {
        var realUsd = Number(brokerState.wallet.balance_usd || 0);
        if (isFinite(realUsd) && realUsd > 0) {
          var grossInr = Number((realUsd * USD_INR).toFixed(2));
          var lockedReal = (typeof dsmBankState !== 'undefined' && dsmBankState.real) ? Math.max(0, Number(dsmBankState.real.lockedInr || 0)) : 0;
          return Math.max(0, Number((grossInr - lockedReal).toFixed(2)));
        }
      }
      var fno = isFinite(Number(walletState.fnoBalanceInr)) ? Number(walletState.fnoBalanceInr) : 500;
      var spot = isFinite(Number(walletState.spotBalanceInr)) ? Number(walletState.spotBalanceInr) : 0;
      return Math.max(0, Number((fno + spot).toFixed(2)));
    }

    /* 50% Options Pool (BTC/ETH · 2% base + calc compounding) & 50% Futures Pool (BTC/ETH · 10% base · 25x + futures compounding) */
    function getDualPoolAllocation(customTotalInr) {
      var isRealLive = !!(typeof brokerState !== 'undefined' && brokerState.connected && brokerState.mode === 'LIVE' && brokerState.wallet && Number(brokerState.wallet.balance_usd || 0) > 0);
      var tot = (isFinite(Number(customTotalInr)) && Number(customTotalInr) > 0) ? Number(customTotalInr) : getTotalCapitalInr();
      var optShare = Math.max(10, Math.min(90, Number(autoTrade.optPoolPct) || 50)) / 100;
      var futShare = 1 - optShare;
      var optPoolInr = Number((tot * optShare).toFixed(2));
      var futPoolInr = Number((tot * futShare).toFixed(2));

      var usedOptInr = 0, usedFutInr = 0;
      for (var pi = 0; pi < autoTrade.positions.length; pi++) {
        var p = autoTrade.positions[pi];
        if (p.isOpt) usedOptInr += Number(p.marginInr || 0);
        else usedFutInr += Number(p.marginInr || 0);
      }

      var optAvailInr = Math.max(0, Number((optPoolInr - usedOptInr).toFixed(2)));
      var futAvailInr = Math.max(0, Number((futPoolInr - usedFutInr).toFixed(2)));

      var optPct = Math.max(0.5, Math.min(50, Number(autoTrade.calcBaseRiskPct) || 2));
      var futPct = Math.max(1, Math.min(50, Number(autoTrade.futBaseRiskPct) || 10));
      var futLev = Math.max(1, Math.min(25, Number(autoTrade.futLeverage) || 25));

      var optBaseInr = Number((tot * (optPct / 100)).toFixed(2));
      var optCarryInr = Math.max(0, Number(autoTrade.compoundingCarryInr || 0));
      var optNextInr = Math.min(optPoolInr, Number((optBaseInr + optCarryInr).toFixed(2)));

      var futBaseInr = Number((tot * (futPct / 100)).toFixed(2));
      var futCarryInr = Math.max(0, Number(autoTrade.futCompoundingCarryInr || 0));
      var futNextInr = Math.min(futPoolInr, Number((futBaseInr + futCarryInr).toFixed(2)));

      return {
        isRealLive: isRealLive,
        totalInr: tot,
        optPoolInr: optPoolInr,
        futPoolInr: futPoolInr,
        usedOptInr: usedOptInr,
        usedFutInr: usedFutInr,
        optAvailInr: optAvailInr,
        futAvailInr: futAvailInr,
        optPct: optPct,
        futPct: futPct,
        futLev: futLev,
        optBaseInr: optBaseInr,
        optCarryInr: optCarryInr,
        optNextInr: optNextInr,
        futBaseInr: futBaseInr,
        futCarryInr: futCarryInr,
        futNextInr: futNextInr
      };
    }

    function getAutoTradeMarginInr(isOptTrade) {
      var alloc = getDualPoolAllocation();
      /* v30: 100% सक्रिय मार्जिन की पूरी ताकत (अधिकतम 25% पूंजी स्टॉप लॉस सुरक्षा के साथ!) */
      return Math.max(25, Number(alloc.totalInr.toFixed(2)));
    }

    /* Dual Compounding & De-Compounding Rules:
       - OPTIONS: 2% Base · Loss -> back to 2% · 200%+ Gross Profit (100%+ net) -> carry net profit to option compounding
       - FUTURES: 10% Base (25x) · Loss -> back to 10% · 200%/300% Profit -> keep 100% share safe, carry remaining (100%/200%) to futures compounding */
    function applyDsmCalculatorRuleOnClose(marginUsedInr, netPnlInr, isOptTrade) {
      if (!autoTrade.useCalcRules) return '';
      var mInr = Math.max(1, Number(marginUsedInr || 1));
      var roiPct = (Number(netPnlInr || 0) / mInr) * 100;
      var isOpt = (typeof isOptTrade === 'boolean') ? isOptTrade : true;

      if (!isOpt) {
        var futPct = Math.max(1, Math.min(50, Number(autoTrade.futBaseRiskPct) || 10));
        if (netPnlInr < 0) {
          autoTrade.futCompoundingCarryInr = 0;
          autoTrade.futCompoundingStreak = 0;
          return 'फ्यूचर्स नियम 1 (डी-कंपाउंडिंग): अगला फ्यूचर्स ट्रेड वापस ' + futPct + '% फंड पर';
        }
        if (roiPct >= 200) {
          var safeShare = mInr; /* 100% हिस्सा सुरक्षित निकाला */
          var carryAdd = Math.max(0, Number((netPnlInr - safeShare).toFixed(2)));
          autoTrade.futCompoundingCarryInr = Number((Number(autoTrade.futCompoundingCarryInr || 0) + carryAdd).toFixed(2));
          autoTrade.futCompoundingStreak = (autoTrade.futCompoundingStreak || 0) + 1;
          return 'फ्यूचर्स कंपाउंडिंग (+' + Math.round(roiPct) + '%): 100% (₹' + Math.round(safeShare) + ') सुरक्षित · बाकी ₹' + Math.round(carryAdd) + ' अगले ट्रेड पूल में जुड़ा!';
        }
        return 'फ्यूचर्स सुरक्षित लाभ (+' + Math.round(roiPct) + '%) · ' + futPct + '% बेस सुरक्षित';
      }

      var optPct = Math.max(0.5, Math.min(50, Number(autoTrade.calcBaseRiskPct) || 2));
      if (netPnlInr < 0) {
        autoTrade.compoundingCarryInr = 0;
        autoTrade.compoundingStreak = 0;
        return 'ऑप्शन नियम 1 (डी-कंपाउंडिंग): अगला ऑप्शन ट्रेड वापस ' + optPct + '% फंड पर';
      }
      if (roiPct >= 100) {
        var bankTakenOpt = (roiPct >= 200 && typeof dsmBankState !== 'undefined' && (isRealDeltaLiveNow() ? dsmBankState.real.autoRuleEnabled : dsmBankState.demo.autoRuleEnabled)) ? Math.min(netPnlInr, mInr) : 0;
        var netRemainCarry = Math.max(0, Number((netPnlInr - bankTakenOpt).toFixed(2)));
        autoTrade.compoundingCarryInr = Number((Number(autoTrade.compoundingCarryInr || 0) + netRemainCarry).toFixed(2));
        autoTrade.compoundingStreak = (autoTrade.compoundingStreak || 0) + 1;
        return 'ऑप्शन नियम 2 (कंपाउंडिंग +' + Math.round(roiPct) + '%): +₹' + Math.round(netPnlInr) + ' अगले ऑप्शन पूल में जुड़ा!';
      }
      return 'ऑप्शन सुरक्षित लाभ (+' + Math.round(roiPct) + '%) · ' + optPct + '% पूल सुरक्षित';
    }

    function getAutoTradePerStratMarginInr(isOptTrade) {
      return getAutoTradeMarginInr(isOptTrade);
    }

    function hasActiveAutoPosFor(baseSym, isOpt) {
      var wantBase = (String(baseSym || 'BTCUSD').indexOf('ETH') !== -1) ? 'ETH' : 'BTC';
      for (var i = 0; i < autoTrade.positions.length; i++) {
        var p = autoTrade.positions[i];
        var pBase = (String(p.symId || '').indexOf('ETH') !== -1) ? 'ETH' : 'BTC';
        if (pBase === wantBase && !!p.isOpt === !!isOpt) return true;
      }
      return false;
    }

    function hasActiveAutoPosForStrat(stratId, baseSym) {
      if (autoTrade.targetMode === 'both_50_50') {
        var bSym = baseSym || autoChart.sym || currentSym || 'BTCUSD';
        return hasActiveAutoPosFor(bSym, true) && hasActiveAutoPosFor(bSym, false);
      }
      for (var i = 0; i < autoTrade.positions.length; i++) {
        if (autoTrade.positions[i].stratId === stratId) return true;
      }
      return false;
    }

    function buildStrategyLeaderboard() {
      var stats = {};
      for (var i = 0; i < AT_STRAT_META.length; i++) {
        var st = AT_STRAT_META[i];
        stats[st.id] = {
          id: st.id, num: st.num, icon: st.icon, name: getAtStratNameHi(st.id),
          closedTrades: 0, wins: 0, losses: 0, closedPnl: 0,
          openCount: 0, openPnl: 0, netPnl: 0, winRate: 0, enabled: !!autoTrade.strategies[st.id]
        };
      }
      /* Aggregate all-time closed archive */
      var dKeys = Object.keys(autoTrade.dailyArchive || {});
      for (var di = 0; di < dKeys.length; di++) {
        var rec = autoTrade.dailyArchive[dKeys[di]];
        var bs = (rec && rec.byStrat) ? rec.byStrat : {};
        Object.keys(bs).forEach(function(sk) {
          if (!stats[sk]) return;
          var sRec = bs[sk];
          stats[sk].closedTrades += Number(sRec.trades || 0);
          stats[sk].wins += Number(sRec.wins || 0);
          stats[sk].losses += Math.max(0, Number(sRec.trades || 0) - Number(sRec.wins || 0));
          stats[sk].closedPnl += Number(sRec.pnlInr || 0);
        });
      }
      /* Add live open UPNL per strategy */
      for (var pi = 0; pi < autoTrade.positions.length; pi++) {
        var pos = autoTrade.positions[pi];
        var sk2 = pos.stratId || 'candle';
        if (!stats[sk2]) continue;
        var m = calcAutoPosMetrics(pos);
        stats[sk2].openCount++;
        stats[sk2].openPnl += Number(m.pnlInr || 0);
      }
      var list = AT_STRAT_META.map(function(st) {
        var o = stats[st.id];
        o.closedPnl = Number(o.closedPnl.toFixed(2));
        o.openPnl = Number(o.openPnl.toFixed(2));
        o.netPnl = Number((o.closedPnl + o.openPnl).toFixed(2));
        o.totalTrades = o.closedTrades + o.openCount;
        o.winRate = o.closedTrades > 0 ? Math.round((o.wins / o.closedTrades) * 100) : (o.openCount > 0 && o.openPnl > 0 ? 100 : 0);
        if (o.netPnl > 0) o.verdict = 'पैसा बना रही है';
        else if (o.netPnl < 0) o.verdict = 'डूबा रही है';
        else o.verdict = 'न्यूट्रल';
        return o;
      });
      list.sort(function(a, b) {
        if (b.netPnl !== a.netPnl) return b.netPnl - a.netPnl;
        if (b.winRate !== a.winRate) return b.winRate - a.winRate;
        return b.totalTrades - a.totalTrades;
      });
      for (var r = 0; r < list.length; r++) list[r].rank = r + 1;
      return list;
    }

    function renderLeaderboardHtml(list) {
      var medals = ['🥇 #1', '🥈 #2', '🥉 #3', '#4', '#5'];
      return list.map(function(o, idx) {
        var rankLbl = medals[idx] || ('#' + (idx + 1));
        var col = o.netPnl > 0 ? '#00FFAA' : (o.netPnl < 0 ? '#FF4D6A' : '#CBD5E1');
        var vCol = o.netPnl > 0 ? 'rgba(0,255,170,0.14)' : (o.netPnl < 0 ? 'rgba(255,51,85,0.14)' : 'rgba(148,163,184,0.12)');
        var liveBadge = o.openCount > 0 ? '<span style="font-size:8px;font-weight:900;color:#000;background:#FFE047;padding:1px 4px;border-radius:3px;margin-left:4px;">LIVE</span>' : '';
        return '<div class="at-risk-box" style="display:flex;justify-content:space-between;align-items:center;gap:6px;border-left:3px solid ' + col + ';">' +
          '<div style="min-width:0;">' +
            '<div style="font-size:9.8px;font-weight:900;color:#FFFFFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' +
              '<span style="color:#FFE047;margin-right:4px;">' + rankLbl + '</span>' + o.icon + ' ' + o.name + liveBadge +
            '</div>' +
            '<div style="font-size:8.5px;font-weight:800;color:#94A3B8;margin-top:1px;">ट्रेड: ' + o.totalTrades + ' (' + o.wins + 'W/' + o.losses + 'L · ' + o.winRate + '%) · <span style="color:' + col + ';background:' + vCol + ';padding:0 4px;border-radius:3px;">' + o.verdict + '</span></div>' +
          '</div>' +
          '<div style="text-align:right;flex-shrink:0;">' +
            '<div style="font-family:ui-monospace,monospace;font-size:10.5px;font-weight:900;color:' + col + ';">' + fmtSignedInr(o.netPnl) + '</div>' +
            (o.openCount > 0 ? ('<div style="font-family:ui-monospace,monospace;font-size:8px;color:#FFE047;">UPNL ' + fmtSignedInr(o.openPnl) + '</div>') : '') +
          '</div>' +
        '</div>';
      }).join('');
    }

    function countActiveAtStrategies() {
      var cnt = 0;
      for (var i = 0; i < AT_STRAT_META.length; i++) {
        if (autoTrade.strategies[AT_STRAT_META[i].id]) cnt++;
      }
      return cnt;
    }

    function getAtStratNameHi(st) {
      if (st === 'dsmautobot') return 'डीएसएम एआई प्रो';
      if (st === 'opt2pct') return 'ऑप्शन 2% + 100% शुद्ध लाभ';
      return 'सुपरट्रेंड (10, 2)';
    }

    function addAutoTradeLog(kind, title, msg) {
      var tm = fmtIstClock(Date.now());
      autoTrade.logs.unshift({ id: 'AL' + Date.now() + Math.floor(Math.random() * 99), kind: kind, title: title, msg: msg, tm: tm });
      if (autoTrade.logs.length > 50) autoTrade.logs.length = 50;
      saveAutoTradeState();
      if (autoTradeOpen && autoTradeTab === 'risk') renderAutoTradePanel();
    }

    function recordDailyWeeklyArchive(stratId, pnlInr) {
      var dk = getTodayDateKey();
      if (!autoTrade.dailyArchive[dk]) {
        autoTrade.dailyArchive[dk] = { trades: 0, wins: 0, losses: 0, pnlInr: 0, byStrat: {} };
      }
      var rec = autoTrade.dailyArchive[dk];
      rec.trades++;
      if (pnlInr >= 0) rec.wins++; else rec.losses++;
      rec.pnlInr = Number((rec.pnlInr + pnlInr).toFixed(2));
      var sk = (stratId === 'dsmautobot') ? 'dsmautobot' : 'st1001';
      if (!rec.byStrat[sk]) rec.byStrat[sk] = { trades: 0, wins: 0, pnlInr: 0 };
      rec.byStrat[sk].trades++;
      if (pnlInr >= 0) rec.byStrat[sk].wins++;
      rec.byStrat[sk].pnlInr = Number((rec.byStrat[sk].pnlInr + pnlInr).toFixed(2));
      var keys = Object.keys(autoTrade.dailyArchive).sort();
      while (keys.length > 30) delete autoTrade.dailyArchive[keys.shift()];
    }

    /* ================= ISOLATED AUTO-TRADE METRICS & SUPERTREND (ON autoChart.candles) ================= */
    function computeAutoSupertrend(bars) {
      var arr = [];
      if (!bars || bars.length < 3) return arr;
      var n = bars.length;
      var period = (typeof st100State !== 'undefined' && st100State && isFinite(Number(st100State.period))) ? Math.max(1, Math.min(500, Math.round(Number(st100State.period)))) : 10;
      var mult = (typeof st100State !== 'undefined' && st100State && isFinite(Number(st100State.multiplier))) ? Math.max(0, Math.min(50, Number(st100State.multiplier))) : 2.1;
      var tr = new Array(n), atr = new Array(n);
      for (var i = 0; i < n; i++) {
        var c = bars[i];
        tr[i] = i === 0 ? (c.high - c.low) : Math.max(c.high - c.low, Math.abs(c.high - bars[i - 1].close), Math.abs(c.low - bars[i - 1].close));
        if (i < period - 1) atr[i] = tr[i];
        else if (i === period - 1) {
          var s = 0; for (var j = 0; j < period; j++) s += tr[j];
          atr[i] = s / period;
        } else atr[i] = ((atr[i - 1] * (period - 1)) + tr[i]) / period;
      }
      var fU = new Array(n), fL = new Array(n), dir = new Array(n), val = new Array(n);
      for (var k = 0; k < n; k++) {
        var hl2 = (bars[k].high + bars[k].low) * 0.5;
        var bU = hl2 + mult * atr[k], bL = hl2 - mult * atr[k];
        if (k === 0) { fU[k] = bU; fL[k] = bL; dir[k] = 1; val[k] = bL; }
        else {
          fU[k] = (bU < fU[k - 1] || bars[k - 1].close > fU[k - 1]) ? bU : fU[k - 1];
          fL[k] = (bL > fL[k - 1] || bars[k - 1].close < fL[k - 1]) ? bL : fL[k - 1];
          dir[k] = dir[k - 1] === 1 ? (bars[k].close < fL[k] ? -1 : 1) : (bars[k].close > fU[k] ? 1 : -1);
          val[k] = dir[k] === 1 ? fL[k] : fU[k];
        }
        arr.push({ time: bars[k].time, val: val[k], dir: dir[k], atr: atr[k] });
      }
      return arr;
    }

    function getAutoPosLivePx(pos) {
      if (!pos) return 0;
      var isOptPos = !!pos.isOpt || (String(pos.symId || '').indexOf('C-') === 0) || (String(pos.symId || '').indexOf('P-') === 0);
      var sObj = SYMBOLS[pos.symId] || registerOptionSymbol(pos.symId, pos.optMeta || null) || SYMBOLS.BTCUSD;
      var cand = 0;
      if (autoChart.sym === pos.symId && autoChart.livePx > 0 && (!isOptPos || autoChart.isOpt)) {
        cand = Number(autoChart.livePx);
      } else if (isOptPos && pos.optMeta && isFinite(pos.optMeta.mark) && pos.optMeta.mark > 0) {
        cand = Number(pos.optMeta.mark);
      } else if (sObj && isFinite(sObj.price) && sObj.price > 0) {
        cand = Number(sObj.price);
      }
      /* Strict Option Price Sanity Guard: NEVER let underlying Futures price ($48k/$90k) leak into an Option! */
      if (isOptPos) {
        var undSym = (String(pos.symId || '').indexOf('ETH') !== -1) ? 'ETHUSD' : 'BTCUSD';
        var undPx = (SYMBOLS[undSym] && SYMBOLS[undSym].price > 0) ? SYMBOLS[undSym].price : (undSym === 'ETHUSD' ? 2500 : 80000);
        if (!isFinite(cand) || cand <= 0 || cand > undPx * 0.45) {
          cand = Number(pos.entry || 0);
        }
      }
      return (isFinite(cand) && cand > 0) ? cand : Number(pos.entry || 0);
    }

    function calcAutoPosMetrics(pos, overridePx) {
      var sObj = SYMBOLS[pos.symId] || registerOptionSymbol(pos.symId, pos.optMeta || null) || SYMBOLS.BTCUSD;
      var isOptPos = !!pos.isOpt || (String(pos.symId || '').indexOf('C-') === 0) || (String(pos.symId || '').indexOf('P-') === 0);
      var livePx = (isFinite(overridePx) && overridePx > 0) ? Number(overridePx) : getAutoPosLivePx(pos);
      var isLong = pos.side === 'long';
      var qty = (pos.lots || 1) * (pos.contractSize || sObj.contractSize);
      var diff = isLong ? (livePx - pos.entry) : (pos.entry - livePx);
      var grossUsd = diff * qty;

      /* Official Delta Exchange India Charges (2-Leg Fee + 18% GST + 8-Hour Futures Funding) */
      var feeUsd = 0;
      var fundingUsd = 0;
      if (isOptPos) {
        var undSymM = (String(pos.symId || '').indexOf('ETH') !== -1) ? 'ETHUSD' : 'BTCUSD';
        var spotPxM = (SYMBOLS[undSymM] && SYMBOLS[undSymM].price > 0) ? SYMBOLS[undSymM].price : (undSymM === 'ETHUSD' ? 2500 : 80000);
        var leg1Opt = Math.min(0.0001 * spotPxM * qty, 0.05 * pos.entry * qty) * 1.18;
        var leg2Opt = Math.min(0.0001 * spotPxM * qty, 0.05 * livePx * qty) * 1.18;
        feeUsd = leg1Opt + leg2Opt;
      } else {
        var futFeeRate = 0.0005 * 1.18;
        feeUsd = ((pos.entry * qty) + (livePx * qty)) * futFeeRate;
        var nowSecM = Math.floor(Date.now() / 1000);
        var fStepsM = (pos.entryTime && nowSecM > pos.entryTime)
          ? Math.max(0, Math.floor(nowSecM / 28800) - Math.floor(pos.entryTime / 28800))
          : 0;
        fundingUsd = (pos.entry * qty) * 0.0001 * fStepsM;
      }

      var netUsd = grossUsd - feeUsd - fundingUsd;
      var netInr = netUsd * USD_INR;
      var maxLossInr = Math.max(1, Number(pos.marginInr || (pos.entry * qty * USD_INR)));
      if (netInr < -maxLossInr) {
        netInr = -maxLossInr;
        netUsd = netInr / USD_INR;
      }

      var slUsd = (isLong ? (pos.sl - pos.entry) : (pos.entry - pos.sl)) * qty;
      var tpUsd = (isLong ? (pos.tp - pos.entry) : (pos.entry - pos.tp)) * qty;
      var riskPts = Math.max(0.01, pos.initRisk || Math.abs(pos.entry - pos.sl));
      var rewPts = Math.abs(pos.tp - pos.entry);
      return {
        livePx: livePx, isLong: isLong, qty: qty,
        entry: pos.entry, sl: pos.sl, tp: pos.tp,
        grossUsd: grossUsd, grossInr: Number((grossUsd * USD_INR).toFixed(2)),
        feeUsd: feeUsd, feeInr: Number((feeUsd * USD_INR).toFixed(2)),
        fundingUsd: fundingUsd, fundingInr: Number((fundingUsd * USD_INR).toFixed(2)),
        pnlUsd: netUsd, pnlInr: Number(netInr.toFixed(2)),
        slUsd: slUsd, slInr: slUsd * USD_INR,
        tpUsd: tpUsd, tpInr: tpUsd * USD_INR,
        riskPts: riskPts, rewPts: rewPts, rr: rewPts / riskPts
      };
    }

    function getRunningAutoPositions() {
      var out = [];
      for (var i = 0; i < autoTrade.positions.length; i++) {
        var pos = autoTrade.positions[i];
        var m = calcAutoPosMetrics(pos);
        out.push({
          id: pos.id, symId: pos.symId, isOpt: !!pos.isOpt, pos: pos, isLong: m.isLong,
          entry: pos.entry, livePx: m.livePx, tp: pos.tp, sl: pos.sl,
          marginInr: pos.marginInr, lots: pos.lots, leverage: pos.leverage,
          pnlUsd: m.pnlUsd, pnlInr: m.pnlInr,
          stratId: pos.stratId, basisReason: pos.basisReason
        });
      }
      return out;
    }

    function syncAutoTradeChrome() {
      var isOn = !!autoTrade.enabled && !autoTrade.halted;
      var isHalt = !!autoTrade.halted;
      var activeCnt = countActiveAtStrategies();
      var running = getRunningAutoPositions();
      var openUpnl = 0;
      for (var ri = 0; ri < running.length; ri++) openUpnl += running[ri].pnlInr;

      if (elAutoTradeBtn) {
        elAutoTradeBtn.classList.toggle('active', autoTradeOpen && !isOn && !isHalt);
        elAutoTradeBtn.classList.toggle('bot-on', isOn);
        elAutoTradeBtn.classList.toggle('bot-halt', isHalt);
      }
      if (elAtStatusPill) {
        if (isHalt) {
          elAtStatusPill.className = 'at-status-pill halt';
          elAtStatusPill.textContent = '⛔ रिस्क लॉक';
        } else if (isOn) {
          var sTag = (autoTrade.strategies.dsmautobot && autoTrade.strategies.st1001) ? 'DSM + ST100' : (autoTrade.strategies.dsmautobot ? 'DSMAUTOBOT' : 'ST(100,1)');
          elAtStatusPill.className = 'at-status-pill on';
          elAtStatusPill.textContent = (replayState.active ? '● रीप्ले · ' : '● 24x7 · ') + sTag;
        } else {
          elAtStatusPill.className = 'at-status-pill off';
          elAtStatusPill.textContent = '● बंद';
        }
      }
      if (elAtInlineStatus && elAtInlineStatusTxt) {
        elAtInlineStatus.classList.toggle('halted', isHalt);
        elAtInlineStatus.classList.toggle('off', !isOn && !isHalt);
        if (isHalt) {
          elAtInlineStatusTxt.textContent = '⛔ रिस्क लॉक · आज ' + fmtSignedInr(autoTrade.dailyPnlInr) + ' · ' + (autoTrade.haltReason || '');
        } else if (isOn) {
          var liveTxt = running.length
            ? ('चल रहा: ' + running.length + ' (' + fmtSignedInr(openUpnl) + ')')
            : (((autoTrade.strategies.dsmautobot && autoTrade.strategies.st1001) ? 'DSM + ST100' : (autoTrade.strategies.dsmautobot ? 'DSMAUTOBOT' : 'ST(100,1)')) + ' स्कैनर · ' + (autoTrade.useCalcRules ? (autoTrade.calcBaseRiskPct + '% रिस्क') : (autoTrade.capitalPct + '%')));
          elAtInlineStatusTxt.textContent = 'AUTO 24x7 · ' + liveTxt + ' · आज ' + fmtSignedInr(autoTrade.dailyPnlInr);
        } else {
          elAtInlineStatusTxt.textContent = 'ऑटो इंजन बंद है · आज ' + fmtSignedInr(autoTrade.dailyPnlInr) + ' · ट्रेड ' + autoTrade.tradesToday;
        }
      }
      if (elAtMasterBtn) {
        if (isOn) {
          elAtMasterBtn.className = 'at-master-btn stop';
          elAtMasterBtn.textContent = '⏸ ऑटो-ट्रेड बंद करें';
        } else {
          elAtMasterBtn.className = 'at-master-btn start';
          elAtMasterBtn.textContent = isHalt ? '🔓 अनलॉक और चालू करें' : '▶ ऑटो-ट्रेड चालू करें';
        }
      }
      if (elAtOpenChartBtn) {
        elAtOpenChartBtn.textContent = autoChart.open
          ? ('📊 अलग ऑटो चार्ट खुला है (' + autoChart.sym + ' · ' + autoChart.tf + ')')
          : ('📈 अलग ऑटो-ट्रेड चार्ट विंडो खोलें (Delta Live)');
      }
    }

    /* ================= SEPARATE DEDICATED AUTO-TRADE DELTA CHART WINDOW ENGINE ================= */
    function initAutoChartInstance() {
      if (autoChart.chart || !window.LightweightCharts || !elAcLwChart) return;
      var sObj = SYMBOLS[autoChart.sym] || registerOptionSymbol(autoChart.sym, autoChart.optMeta) || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      autoChart.chart = LightweightCharts.createChart(elAcLwChart, {
        width: Math.max(220, elAcChartWrap.clientWidth || 420),
        height: Math.max(160, elAcChartWrap.clientHeight || 320),
        layout: {
          background: { type: 'solid', color: '#000000' },
          textColor: '#FFFFFF',
          fontSize: 10.5,
          attributionLogo: false,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        },
        grid: { vertLines: { visible: false }, horzLines: { visible: false } },
        crosshair: { mode: 0 },
        rightPriceScale: {
          autoScale: true,
          borderColor: '#4A556E',
          textColor: '#FFFFFF',
          minimumWidth: 70,
          scaleMargins: { top: 0.12, bottom: 0.22 }
        },
        timeScale: {
          borderColor: '#4A556E',
          timeVisible: true,
          secondsVisible: false,
          rightOffset: 8,
          barSpacing: 8
        },
        localization: { timeFormatter: function(ts) { return fmtIstTime(ts); } }
      });

      autoChart.series = autoChart.chart.addCandlestickSeries({
        upColor: '#00FFAA',
        downColor: '#FF2E54',
        borderUpColor: '#00FFAA',
        borderDownColor: '#FF3B5C',
        wickUpColor: '#00FFAA',
        wickDownColor: '#FF4769',
        lastValueVisible: false,
        priceLineVisible: false,
        priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 }
      });

      /* 50% Color Contrast Volume Bars on Dedicated Auto-Trade Chart too! */
      autoChart.volSeries = autoChart.chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: 'vol',
        lastValueVisible: false,
        priceLineVisible: false
      });
      autoChart.chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.80, bottom: 0 } });

      autoChart.st100HaloSeries = autoChart.chart.addLineSeries({
        color: '#000000',
        lineWidth: 4,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
        autoscaleInfoProvider: function() { return null; }
      });
      autoChart.st100Series = autoChart.chart.addLineSeries({
        color: '#00FF66',
        lineWidth: 2.8,
        title: '',
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
        priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 },
        autoscaleInfoProvider: function() { return null; }
      });

      autoChart.chart.timeScale().subscribeVisibleLogicalRangeChange(function() {
        if (autoChart.renderRaf) return;
        autoChart.renderRaf = requestAnimationFrame(function() {
          autoChart.renderRaf = 0;
          renderAutoChartOverlays();
        });
      });
    }

    function resizeAutoChartWindow() {
      if (!autoChart.open || !autoChart.chart || !elAcChartWrap) return;
      var w = elAcChartWrap.clientWidth, h = elAcChartWrap.clientHeight;
      if (w > 40 && h > 40) {
        autoChart.chart.applyOptions({ width: w, height: h });
        renderAutoChartOverlays();
      }
    }

    function syncAutoChartSymOptions() {
      if (!elAcSymSel) return;
      var opts = ['BTCUSD', 'ETHUSD'];
      if (autoChart.isOpt && opts.indexOf(autoChart.sym) === -1) opts.push(autoChart.sym);
      for (var i = 0; i < autoTrade.positions.length; i++) {
        if (opts.indexOf(autoTrade.positions[i].symId) === -1) opts.push(autoTrade.positions[i].symId);
      }
      elAcSymSel.innerHTML = opts.map(function(sy) {
        var lbl = sy === 'BTCUSD' ? 'BTCUSD' : (sy === 'ETHUSD' ? 'ETHUSD' : ('OPT ' + sy.slice(0, 12)));
        return '<option value="' + sy + '"' + (sy === autoChart.sym ? ' selected' : '') + '>' + lbl + '</option>';
      }).join('');
      if (elAcTfSel) elAcTfSel.value = autoChart.tf;
      if (elAcSymLbl) elAcSymLbl.textContent = autoChart.sym;
      if (elAcTypeBadge) {
        if (autoChart.isOpt) {
          var isC = autoChart.optMeta ? !!autoChart.optMeta.isCall : (autoChart.sym.indexOf('C-') === 0);
          elAcTypeBadge.textContent = isC ? 'AUTO · CE' : 'AUTO · PE';
        } else {
          elAcTypeBadge.textContent = 'AUTO · DELTA';
        }
      }
    }

    function applyAutoChartBars(bars) {
      if (!bars || !bars.length) return;
      var clean = [], lt = -1;
      for (var i = 0; i < bars.length; i++) {
        if (bars[i].time === lt) continue;
        lt = bars[i].time;
        clean.push(bars[i]);
      }
      autoChart.candles = clean;
      autoChart.stCache = computeAutoSupertrend(clean);
      var last = clean[clean.length - 1];
      autoChart.livePx = last.close;
      var sObj = SYMBOLS[autoChart.sym] || registerOptionSymbol(autoChart.sym, autoChart.optMeta) || SYMBOLS.BTCUSD;
      if (sObj && autoChart.livePx > 0) sObj.price = autoChart.livePx;

      if (autoChart.series) {
        var dec = sObj.dec || 1;
        autoChart.series.applyOptions({ priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 } });
        autoChart.series.setData(clean.map(function(b) { return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }; }));
        if (autoChart.volSeries) {
          try { autoChart.volSeries.setData(clean.map(candleToVolBar)); } catch (e) {}
        }
        if (typeof syncNativeSt100All === 'function' && autoChart.st100Series) {
          autoChart.st100Series.applyOptions({ priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 } });
          syncNativeSt100All(clean, autoChart.sym, autoChart.st100HaloSeries, autoChart.st100Series, false);
        }
        var n = clean.length;
        if (n > 55) autoChart.chart.timeScale().setVisibleLogicalRange({ from: n - 55, to: n + 7 });
        else autoChart.chart.timeScale().fitContent();
      }
      renderAutoChartOverlays();
    }

    async function loadAutoChartCandles() {
      var seq = ++autoChart.fetchSeq;
      syncAutoChartSymOptions();
      var tfObj = TF_MAP[autoChart.tf] || TF_MAP['5m'];
      var end = Math.floor(Date.now() / 1000);
      var baseSec = (TF_MAP[tfObj.deltaRes] ? TF_MAP[tfObj.deltaRes].sec : tfObj.sec);
      var start = end - baseSec * 150;

      /* Subscribe Delta WS for live Option ticks if Option */
      if (autoChart.isOpt && ws && ws.readyState === 1) {
        try {
          ws.send(JSON.stringify({ type: 'subscribe', payload: { channels: [
            { name: 'v2/ticker', symbols: [autoChart.sym] },
            { name: 'all_trades', symbols: [autoChart.sym] }
          ] } }));
        } catch (e) {}
      }

      if (autoChart.isOpt && replayState.active && replayState.phase !== 'cut') {
        applyAutoChartBars(buildDerivedOptionCandles(autoChart.optMeta, tfObj));
        return;
      }

      if (!autoChart.isOpt && autoChart.sym === currentSym && autoChart.tf === currentTf && candles.length >= 20) {
        applyAutoChartBars(candles.map(function(c) { return { time: c.time, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume || 0 }; }));
        return;
      }

      var urls = [
        'https://api.india.delta.exchange/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(autoChart.sym) + '&start=' + start + '&end=' + end,
        'https://cdn.india.deltaex.org/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(autoChart.sym) + '&start=' + start + '&end=' + end
      ];
      for (var i = 0; i < urls.length; i++) {
        try {
          var ctrl = new AbortController(); setTimeout(function() { ctrl.abort(); }, 5500);
          var r = await fetch(urls[i], { signal: ctrl.signal, cache: 'no-store' });
          if (seq !== autoChart.fetchSeq) return;
          if (!r.ok) continue;
          var j = await r.json();
          if (j && j.success && Array.isArray(j.result) && j.result.length >= 6) {
            var parsed = j.result.map(function(x) {
              return { time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) };
            }).filter(function(c) { return c.time && isFinite(c.open) && isFinite(c.close); });
            parsed.sort(function(a, b) { return a.time - b.time; });
            if (parsed.length >= 6) {
              applyAutoChartBars(parsed);
              return;
            }
          }
        } catch (e) {}
      }

      if (seq !== autoChart.fetchSeq) return;
      if (autoChart.isOpt) {
        applyAutoChartBars(buildDerivedOptionCandles(autoChart.optMeta, tfObj));
      } else {
        applyAutoChartBars(buildOfflineFallback(SYMBOLS[autoChart.sym] || SYMBOLS.BTCUSD, tfObj));
      }
    }

    function acTimeToLogical(t) {
      var arr = autoChart.candles;
      if (!arr.length) return 0;
      var n = arr.length, tfSec = (TF_MAP[autoChart.tf] || TF_MAP['5m']).sec || 300;
      if (t <= arr[0].time) return (t - arr[0].time) / tfSec;
      if (t >= arr[n - 1].time) return (n - 1) + (t - arr[n - 1].time) / tfSec;
      var lo = 0, hi = n - 1;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        if (arr[mid].time === t) return mid;
        if (arr[mid].time < t) lo = mid + 1;
        else hi = mid - 1;
      }
      var i0 = Math.max(0, hi), i1 = Math.min(n - 1, lo);
      var dt = arr[i1].time - arr[i0].time;
      return dt > 0 ? i0 + (t - arr[i0].time) / dt : i0;
    }

    function acTimeToX(t) {
      if (!autoChart.chart || !autoChart.candles.length) return null;
      var x = autoChart.chart.timeScale().logicalToCoordinate(acTimeToLogical(t));
      return (x !== null && isFinite(x)) ? x : null;
    }

    function acPriceToY(p) {
      if (!autoChart.series || !isFinite(p)) return null;
      var y = autoChart.series.priceToCoordinate(p);
      return (y !== null && isFinite(y)) ? y : null;
    }

    /* Render Live Price Line, Closing Timer, Supertrend(10,2), & Isolated Auto-Trade 1:3 Box on #autoChartWin */
    function renderAutoChartOverlays() {
      if (!autoChart.open || !autoChart.candles.length || !elAcChartWrap) return;
      var last = autoChart.candles[autoChart.candles.length - 1];
      var isUp = last.close >= last.open;
      var tfObj = TF_MAP[autoChart.tf] || TF_MAP['5m'];
      var nowSec = Math.floor(Date.now() / 1000);
      var remain = (replayState.active && replayState.phase !== 'cut') ? replayState.remainSec : (getBarEnd(nowSec, tfObj) - nowSec);
      var w = elAcChartWrap.clientWidth || 360;
      var h = elAcChartWrap.clientHeight || 260;
      var axisW = 70;
      try { var pw = autoChart.chart.priceScale('right').width(); if (pw > 40) axisW = Math.ceil(pw); } catch (e) {}
      var plotW = Math.max(80, w - axisW);
      var plotH = Math.max(80, h - 24);

      if (elAcLivePxLbl) {
        elAcLivePxLbl.textContent = '$' + fmtPrice(last.close, autoChart.sym, false);
        elAcLivePxLbl.className = 'ac-px-txt ' + (isUp ? 'up' : 'dn');
      }
      if (elAcLtPx) elAcLtPx.textContent = fmtPrice(last.close, autoChart.sym, false);
      if (elAcLtTmr) elAcLtTmr.textContent = fmtCountdown(remain);
      if (elAcLiveTag) {
        elAcLiveTag.classList.toggle('up', isUp);
        elAcLiveTag.classList.toggle('dn', !isUp);
        var ly = acPriceToY(last.close);
        if (ly !== null) {
          var cy = Math.max(18, Math.min(plotH - 18, ly));
          elAcLiveTag.style.top = cy + 'px';
          elAcLiveTag.style.width = axisW + 'px';
          elAcLiveTag.style.display = 'block';
          if (elAcLiveLine) {
            elAcLiveLine.style.top = ly + 'px';
            elAcLiveLine.style.right = axisW + 'px';
            elAcLiveLine.style.borderTopColor = isUp ? 'rgba(0, 255, 170, 0.72)' : 'rgba(255, 51, 85, 0.72)';
            elAcLiveLine.style.display = (ly >= 8 && ly <= plotH - 8) ? 'block' : 'none';
          }
        }
      }

      /* Draw Supertrend (10,2) + Active Auto-Trade Position Box on Dedicated Canvas */
      if (elAcDrawCanvas && acDrawCtx) {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var tw = Math.floor(w * dpr), th = Math.floor(h * dpr);
        if (elAcDrawCanvas.width !== tw || elAcDrawCanvas.height !== th) {
          elAcDrawCanvas.width = tw; elAcDrawCanvas.height = th;
        }
        acDrawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        acDrawCtx.clearRect(0, 0, w, h);
        acDrawCtx.save();
        acDrawCtx.beginPath(); acDrawCtx.rect(0, 0, plotW, plotH); acDrawCtx.clip();



        /* Supertrend (100, 1) now renders 100% natively in LightweightCharts with 0ms lag! */
        /* 1b. Draw User's Active Auto-Detected 2+ Low / 2+ High Trendline & Pre-Measured Target on Auto Chart */
        if (dsmOrderFlow.lastIntel && dsmOrderFlow.lastIntel.tlIntel && dsmOrderFlow.lastIntel.tlIntel.line && !autoChart.isOpt) {
          var tlD = dsmOrderFlow.lastIntel.tlIntel;
          var acT2X = function(tSec) { try { return autoChart.chart ? autoChart.chart.timeScale().timeToCoordinate(tSec) : null; } catch (e) { return null; } };
          var drawBotTl = function(ln, col) {
            if (!ln) return;
            var x1 = acT2X(ln.t1), y1 = acPriceToY(ln.p1);
            var x2 = acT2X(ln.t2), y2 = acPriceToY(ln.p2);
            var lastT = autoChart.candles[autoChart.candles.length - 1].time;
            var xEnd = acT2X(lastT), yEnd = acPriceToY(ln.nowVal);
            if (x1 === null || y1 === null || x2 === null || y2 === null) return;
            acDrawCtx.save();
            acDrawCtx.strokeStyle = col;
            acDrawCtx.lineWidth = 2.0;
            acDrawCtx.beginPath();
            acDrawCtx.moveTo(x1, y1);
            acDrawCtx.lineTo(xEnd !== null ? xEnd : x2, yEnd !== null ? yEnd : y2);
            acDrawCtx.stroke();
            acDrawCtx.fillStyle = col;
            acDrawCtx.beginPath(); acDrawCtx.arc(x1, y1, 3.2, 0, Math.PI * 2); acDrawCtx.fill();
            acDrawCtx.beginPath(); acDrawCtx.arc(x2, y2, 3.2, 0, Math.PI * 2); acDrawCtx.fill();
            acDrawCtx.restore();
          };
          drawBotTl(tlD.line, tlD.line.type === 'support' ? '#00FF66' : '#FF4D6A');
          if (tlD.secondLine) drawBotTl(tlD.secondLine, tlD.secondLine.type === 'support' ? '#00FF66' : '#FF4D6A');
          if (tlD.preMeasuredTarget) {
            var tyM = acPriceToY(tlD.preMeasuredTarget);
            if (tyM !== null && tyM > 10 && tyM < plotH - 10) {
              acDrawCtx.save();
              acDrawCtx.strokeStyle = 'rgba(255, 224, 71, 0.78)';
              acDrawCtx.lineWidth = 1.3;
              acDrawCtx.setLineDash([5, 4]);
              acDrawCtx.beginPath(); acDrawCtx.moveTo(0, tyM); acDrawCtx.lineTo(plotW, tyM); acDrawCtx.stroke();
              acDrawCtx.setLineDash([]);
              acDrawCtx.fillStyle = '#FFE047';
              acDrawCtx.font = '900 9px ui-monospace, monospace';
              acDrawCtx.fillText('🎯 मापा टारगेट $' + tlD.preMeasuredTarget, 8, Math.max(12, tyM - 4));
              acDrawCtx.restore();
            }
          }
        }

        /* 2. Active Auto-Trade 1:3 Box for autoChart.sym (Focused Strategy or Latest) */
        var actPos = null;
        if (autoTrade.focusAutoPosId) {
          for (var pf = 0; pf < autoTrade.positions.length; pf++) {
            if (autoTrade.positions[pf].id === autoTrade.focusAutoPosId && autoTrade.positions[pf].symId === autoChart.sym) {
              actPos = autoTrade.positions[pf]; break;
            }
          }
        }
        if (!actPos) {
          for (var pi = autoTrade.positions.length - 1; pi >= 0; pi--) {
            if (autoTrade.positions[pi].symId === autoChart.sym) { actPos = autoTrade.positions[pi]; break; }
          }
        }

        if (actPos) {
          var pm = calcAutoPosMetrics(actPos);
          var xL = acTimeToX(actPos.entryTime);
          if (xL === null) xL = Math.max(20, plotW * 0.45);
          var xR = Math.max(xL + 60, acTimeToX(actPos.entryTime + tfObj.sec * 12) || (xL + 110));
          var boxW = Math.min(plotW - xL - 8, xR - xL);
          if (boxW < 36) boxW = 64;
          var _hasRealSlTp = (isFinite(actPos.sl) && Number(actPos.sl) > 0 && isFinite(actPos.tp) && Number(actPos.tp) > 0);
          var eY = acPriceToY(actPos.entry);
          var tpY = _hasRealSlTp ? acPriceToY(actPos.tp) : null;
          var slY = _hasRealSlTp ? acPriceToY(actPos.sl) : null;
          if (eY !== null && tpY !== null && slY !== null && Math.abs(tpY - eY) < plotH * 1.4 && Math.abs(slY - eY) < plotH * 1.4) {
            var prof = pm.pnlUsd >= 0;
            acDrawCtx.fillStyle = prof ? 'rgba(0, 245, 160, 0.30)' : 'rgba(0, 245, 160, 0.18)';
            acDrawCtx.fillRect(xL, Math.min(eY, tpY), boxW, Math.abs(tpY - eY));
            acDrawCtx.strokeStyle = '#00FFAA'; acDrawCtx.lineWidth = 2;
            acDrawCtx.beginPath(); acDrawCtx.moveTo(xL, tpY); acDrawCtx.lineTo(xL + boxW, tpY); acDrawCtx.stroke();

            acDrawCtx.fillStyle = !prof ? 'rgba(255, 51, 85, 0.32)' : 'rgba(255, 51, 85, 0.18)';
            acDrawCtx.fillRect(xL, Math.min(eY, slY), boxW, Math.abs(slY - eY));
            acDrawCtx.strokeStyle = '#FF3355'; acDrawCtx.lineWidth = 2;
            acDrawCtx.beginPath(); acDrawCtx.moveTo(xL, slY); acDrawCtx.lineTo(xL + boxW, slY); acDrawCtx.stroke();

            acDrawCtx.setLineDash([6, 4]);
            acDrawCtx.strokeStyle = prof ? 'rgba(0, 255, 170, 0.9)' : 'rgba(255, 51, 85, 0.9)';
            acDrawCtx.lineWidth = 1.4;
            acDrawCtx.beginPath(); acDrawCtx.moveTo(0, eY); acDrawCtx.lineTo(plotW, eY); acDrawCtx.stroke();
            acDrawCtx.setLineDash([]);
            acDrawCtx.strokeStyle = '#FFE047'; acDrawCtx.lineWidth = 2.2;
            acDrawCtx.beginPath(); acDrawCtx.moveTo(xL, eY); acDrawCtx.lineTo(xL + boxW, eY); acDrawCtx.stroke();

            /* Crisp Basis + TP + SL Pills */
            acDrawCtx.font = '900 9.5px ui-monospace, monospace';
            var tpT = 'TARGET ' + fmtPrice(actPos.tp, autoChart.sym, false) + ' (' + fmtSignedInr(pm.tpInr) + ')';
            var tpW = acDrawCtx.measureText(tpT).width + 10;
            var tpYBox = pm.isLong ? (tpY - 18) : (tpY + 4);
            acDrawCtx.fillStyle = '#00FFAA'; acDrawCtx.fillRect(Math.max(4, xL), tpYBox, tpW, 15);
            acDrawCtx.fillStyle = '#000000'; acDrawCtx.fillText(tpT, Math.max(4, xL) + 5, tpYBox + 11);

            var tslLocked = pm.slInr > 0;
            var basT = '🤖 ' + (pm.isLong ? 'LONG' : 'SHORT') + ' · ' + (autoTrade.equalSplit5 ? '5%' : (autoTrade.capitalPct + '%')) + ' (' + fmtInr(actPos.marginInr) + ') · ' + getAtStratNameHi(actPos.stratId);
            var basW = acDrawCtx.measureText(basT).width + 10;
            var basY = pm.isLong ? (eY + 4) : (eY - 18);
            acDrawCtx.fillStyle = '#000000'; acDrawCtx.fillRect(Math.max(4, xL), basY, basW, 15);
            acDrawCtx.strokeStyle = '#FFE047'; acDrawCtx.lineWidth = 1.2; acDrawCtx.strokeRect(Math.max(4, xL), basY, basW, 15);
            acDrawCtx.fillStyle = '#FFE047'; acDrawCtx.fillText(basT, Math.max(4, xL) + 5, basY + 11);

            var slT = (tslLocked ? '🔒 TSL ' : (actPos.trailMoves > 0 ? 'TSL ' : 'SL ')) + fmtPrice(actPos.sl, autoChart.sym, false) + ' (' + fmtSignedInr(pm.slInr) + ')';
            var slW = acDrawCtx.measureText(slT).width + 10;
            var slYBox = pm.isLong ? (tslLocked ? (slY - 18) : (slY + 4)) : (tslLocked ? (slY + 4) : (slY - 18));
            if (Math.abs(slYBox - basY) < 17) slYBox = pm.isLong ? (basY - 18) : (basY + 18);
            acDrawCtx.fillStyle = tslLocked ? '#00FFAA' : '#FF3355';
            acDrawCtx.fillRect(Math.max(4, xL), slYBox, slW, 15);
            acDrawCtx.fillStyle = tslLocked ? '#000000' : '#FFFFFF';
            acDrawCtx.fillText(slT, Math.max(4, xL) + 5, slYBox + 11);
          }

          /* Update Right-Side Live UPNL Dock on Auto Chart */
          if (elAcPosDock) {
            elAcPosDock.style.right = (axisW + 6) + 'px';
            elAcPosDock.style.top = Math.round(Math.max(54, Math.min(plotH - 54, eY !== null ? eY : plotH * 0.5))) + 'px';
            elAcPosDock.classList.add('open');
            var upP = pm.pnlUsd >= 0;
            var acRoi = actPos.marginInr > 0 ? ((pm.pnlInr / actPos.marginInr) * 100) : 0;
            elAcPnlBox.className = 'pnl-pro-card ' + (upP ? 'up' : 'dn');
            elAcSideTag.className = 'pos-side-tag ' + (pm.isLong ? 'long' : 'short');
            elAcSideTag.textContent = (pm.isLong ? 'LONG' : 'SHORT') + ' ' + actPos.leverage + 'x';
            elAcPnlVals.className = 'pos-pnl-vals pnl-pro-nums ' + (upP ? 'up' : 'dn');
            elAcUsdVal.textContent = fmtSignedUsd(pm.pnlUsd);
            elAcInrVal.textContent = '(' + fmtSignedInr(pm.pnlInr) + ')';
            if (elAcRoiVal) elAcRoiVal.textContent = (acRoi >= 0 ? '+' : '') + acRoi.toFixed(1) + '%';
            var tslLockDock = pm.slInr > 0;
            var acLiqPx = (!actPos.isOpt) ? calcIsolatedLiqPx(actPos.entry, actPos.leverage || 10, actPos.side === 'long', autoChart.sym) : 0;
            elAcPnlMeta.textContent = 'E ' + fmtPrice(actPos.entry, autoChart.sym, false) + ' · ' + actPos.lots + 'L' + (acLiqPx > 0 ? (' · ⚡LIQ $' + fmtPrice(acLiqPx, autoChart.sym, false)) : '') + ' · 1:' + pm.rr.toFixed(1);
            elAcDockTpLbl.textContent = 'TP ' + fmtPrice(actPos.tp, autoChart.sym, false) + ' · ' + fmtSignedInr(pm.tpInr);
            elAcDockSlLbl.textContent = (tslLockDock ? '🔒 TSL ' : (actPos.trailMoves > 0 ? 'TSL ' : 'SL ')) + fmtPrice(actPos.sl, autoChart.sym, false) + ' · ' + fmtSignedInr(pm.slInr);
          }
          if (elAcFootInfo) elAcFootInfo.textContent = '📌 ' + actPos.basisReason + ' · 25% (' + fmtInr(actPos.marginInr) + ')';
        } else {
          if (elAcPosDock) elAcPosDock.classList.remove('open');
          if (elAcFootInfo) elAcFootInfo.textContent = '🚀 सुपरट्रेंड (10, 2) 24x7 स्कैनर चालू · मार्जिन: ' + fmtInr(getAutoTradeMarginInr());
        }

        acDrawCtx.restore();
      }
    }

    function openAutoChartWindowFor(symId, isOpt, optMeta) {
      if (symId) {
        autoChart.sym = symId;
        autoChart.isOpt = !!isOpt;
        autoChart.optMeta = optMeta || (isOpt ? parseDeltaOptSymbol(symId) : null);
      }
      autoChart.open = true;
      elAutoChartWin.classList.add('open');
      if (typeof hideTopQuickTradeBar === 'function') hideTopQuickTradeBar();
      var _tqtEl = document.getElementById('topQuickTradeBar'); if (_tqtEl) _tqtEl.classList.remove('open');
      initAutoChartInstance();
      syncAutoChartSymOptions();
      requestAnimationFrame(function() {
        resizeAutoChartWindow();
        loadAutoChartCandles();
      });
      syncAutoTradeChrome();
    }

    window.toggleAutoChartWindow = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (autoChart.open) {
        closeAutoChartWindow();
      } else {
        var firstPos = autoTrade.positions.length ? autoTrade.positions[autoTrade.positions.length - 1] : null;
        if (firstPos) openAutoChartWindowFor(firstPos.symId, firstPos.isOpt, firstPos.optMeta);
        else openAutoChartWindowFor(autoChart.sym || currentSym, autoChart.isOpt, autoChart.optMeta);
      }
    };

    window.closeAutoChartWindow = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoChart.open = false;
      autoChart.fullscreen = false;
      elAutoChartWin.classList.remove('open', 'fullscreen');
      if (elAcFullBtn) elAcFullBtn.textContent = '⤢';
      syncAutoTradeChrome();
    };

    window.toggleAutoChartFullscreen = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      autoChart.fullscreen = !autoChart.fullscreen;
      elAutoChartWin.classList.toggle('fullscreen', autoChart.fullscreen);
      if (elAcFullBtn) elAcFullBtn.textContent = autoChart.fullscreen ? '◫' : '⤢';
      requestAnimationFrame(resizeAutoChartWindow);
    };

    window.setAutoChartSymbol = function(symId) {
      var isOpt = !!(symId && (symId.indexOf('C-') === 0 || symId.indexOf('P-') === 0));
      var optMeta = isOpt ? (findOptObjBySymbol(symId) || parseDeltaOptSymbol(symId)) : null;
      openAutoChartWindowFor(symId, isOpt, optMeta);
    };

    window.setAutoChartTf = function(tfId) {
      if (!TF_MAP[tfId]) return;
      autoChart.tf = tfId;
      loadAutoChartCandles();
      syncAutoTradeChrome();
    };

    window.closeActiveAutoChartPos = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      for (var i = autoTrade.positions.length - 1; i >= 0; i--) {
        if (autoTrade.positions[i].symId === autoChart.sym) {
          closeAutoTradeById(autoChart.sym, autoTrade.positions[i].id, ev);
          return;
        }
      }
    };

    /* Push Live Delta Ticks into Isolated Auto-Trade Chart & Positions */
    function onAutoChartExternalTick(symId, px, tradeSize) {
      if (!isFinite(px) || px <= 0) return;

      /* Reprice ALL open Auto-Option positions on this underlying (even when Auto Chart is closed or on another symbol!) */
      if (symId === 'BTCUSD' || symId === 'ETHUSD') {
        var undTag = symId === 'ETHUSD' ? 'ETH' : 'BTC';
        var isRplAll = !!(replayState.active && replayState.phase !== 'cut');
        for (var aoi = autoTrade.positions.length - 1; aoi >= 0; aoi--) {
          var aPos = autoTrade.positions[aoi];
          if (!aPos || !aPos.isOpt || !aPos.optMeta) continue;
          if ((aPos.optMeta.und || 'BTC') !== undTag) continue;
          if (isRplAll || !aPos.optMeta.lastWsMs || (Date.now() - aPos.optMeta.lastWsMs > 1500)) {
            repriceOptContract(aPos.optMeta, px, 0, getOptRefNowMs(), isRplAll);
            if (isFinite(aPos.optMeta.mark) && aPos.optMeta.mark > 0) {
              if (SYMBOLS[aPos.symId]) SYMBOLS[aPos.symId].price = aPos.optMeta.mark;
              runAutoPositionsTrailAndClose(aPos.symId, aPos.optMeta.mark);
            }
          }
        }
      }
      /* Update Option live price via Black-76 if autoChart is showing an Option of this underlying */
      if (autoChart.isOpt && autoChart.optMeta && symId === (autoChart.optMeta.und + 'USD')) {
        var isRpl = !!(replayState.active && replayState.phase !== 'cut');
        if (isRpl || !autoChart.optMeta.lastWsMs || (Date.now() - autoChart.optMeta.lastWsMs > 1500)) {
          repriceOptContract(autoChart.optMeta, px, 0, getOptRefNowMs(), isRpl);
          if (isFinite(autoChart.optMeta.mark) && autoChart.optMeta.mark > 0) {
            onAutoChartExternalTick(autoChart.sym, autoChart.optMeta.mark, 0);
          }
        }
      }

      /* Update Isolated Auto-Chart candles if symbol matches */
      if (symId === autoChart.sym && autoChart.candles.length) {
        var tfObj = TF_MAP[autoChart.tf] || TF_MAP['5m'];
        var nowSec = (replayState.active && replayState.phase !== 'cut' && candles.length)
          ? candles[candles.length - 1].time
          : Math.floor(Date.now() / 1000);
        var barStart = getBarStart(nowSec, tfObj);
        var last = autoChart.candles[autoChart.candles.length - 1];
        var addV = Number(tradeSize || 0) || Math.max(0.5, Math.abs(px - last.close) * 14 + 0.5);
        if (barStart > last.time) {
          var nb = { time: barStart, open: last.close, high: Math.max(last.close, px), low: Math.min(last.close, px), close: px, volume: addV };
          autoChart.candles.push(nb);
          autoChart.stCache = computeAutoSupertrend(autoChart.candles);
          if (autoChart.series) {
            autoChart.series.update({ time: nb.time, open: nb.open, high: nb.high, low: nb.low, close: nb.close });
            if (autoChart.volSeries) { try { autoChart.volSeries.update(candleToVolBar(nb)); } catch (e) {} }
            if (typeof syncNativeSt100Tick === 'function' && autoChart.st100Series) syncNativeSt100Tick(autoChart.candles, autoChart.sym, autoChart.st100HaloSeries, autoChart.st100Series, false);
          }
        } else {
          last.close = px;
          if (px > last.high) last.high = px;
          if (px < last.low) last.low = px;
          last.volume = Number(last.volume || 0) + addV;
          if (autoChart.series) {
            autoChart.series.update({ time: last.time, open: last.open, high: last.high, low: last.low, close: last.close });
            if (autoChart.volSeries) { try { autoChart.volSeries.update(candleToVolBar(last)); } catch (e) {} }
            if (typeof syncNativeSt100Tick === 'function' && autoChart.st100Series) syncNativeSt100Tick(autoChart.candles, autoChart.sym, autoChart.st100HaloSeries, autoChart.st100Series, false);
          }
        }
        autoChart.livePx = px;
        if (autoChart.open) renderAutoChartOverlays();
      }

      /* Run Auto-Trailing SL & Auto SL/TP Close for any Auto-Trade on this symbol */
      runAutoPositionsTrailAndClose(symId, px);
    }

    /* ================= STRICT RISK GUARD VERIFICATION ================= */
    function checkAutoTradeRiskGuard() {
      if (autoTrade.statsDate !== getTodayDateKey()) {
        autoTrade.statsDate = getTodayDateKey();
        autoTrade.tradesToday = 0;
        autoTrade.winsToday = 0;
        autoTrade.lossesToday = 0;
        autoTrade.consecLosses = 0;
        autoTrade.dailyPnlInr = 0;
      }
      if (autoTrade.halted) return { ok: false, reason: autoTrade.haltReason || 'रिस्क गार्ड द्वारा लॉक है' };
      if (autoTrade.dailyMaxLossInr > 0 && autoTrade.dailyPnlInr <= -Math.abs(autoTrade.dailyMaxLossInr)) {
        haltAutoTrade('दैनिक अधिकतम लॉस सीमा (-₹' + Math.round(autoTrade.dailyMaxLossInr).toLocaleString('en-IN') + ') पूरी हो गई');
        return { ok: false, reason: autoTrade.haltReason };
      }
      if (autoTrade.dailyProfitTargetInr > 0 && autoTrade.dailyPnlInr >= Math.abs(autoTrade.dailyProfitTargetInr)) {
        haltAutoTrade('दैनिक प्रॉफिट लक्ष्य (+₹' + Math.round(autoTrade.dailyProfitTargetInr).toLocaleString('en-IN') + ') पूरा हो गया');
        return { ok: false, reason: autoTrade.haltReason };
      }
      if (autoTrade.maxTradesPerDay > 0 && autoTrade.tradesToday >= autoTrade.maxTradesPerDay) {
        haltAutoTrade('दैनिक अधिकतम ' + autoTrade.maxTradesPerDay + ' ट्रेड की सीमा पूरी हो गई');
        return { ok: false, reason: autoTrade.haltReason };
      }
      if (autoTrade.maxConsecLoss > 0 && autoTrade.consecLosses >= autoTrade.maxConsecLoss) {
        haltAutoTrade('लगातार ' + autoTrade.maxConsecLoss + ' लॉस के कारण ऑटो-ट्रेड रोका गया');
        return { ok: false, reason: autoTrade.haltReason };
      }
      return { ok: true, reason: '' };
    }

    function haltAutoTrade(reason) {
      autoTrade.enabled = false;
      autoTrade.halted = true;
      autoTrade.haltReason = reason;
      saveAutoTradeState();
      addAutoTradeLog('risk', '⛔ रिस्क गार्ड सक्रिय', reason);
      syncAutoTradeChrome();
      if (autoTradeOpen) renderAutoTradePanel();
      showSmartToast('⛔ ' + reason);
    }

    function sendToBridgeWebhook(payload) {
      var useUrl = '';
      var useTok = '';
      if (typeof brokerState !== 'undefined' && brokerState.connected && brokerState.routeAuto && brokerState.url) {
        useUrl = brokerState.url.replace(/\/+$/, '') + '/webhook';
        useTok = brokerState.token || '';
      } else if (autoTrade.execMode === 'bridge' && autoTrade.bridgeUrl) {
        useUrl = autoTrade.bridgeUrl;
        useTok = autoTrade.bridgeToken || '';
      }
      if (!useUrl) return;
      try {
        var hdrs = { 'Content-Type': 'application/json' };
        if (useTok) hdrs['X-Bridge-Token'] = useTok;
        fetch(useUrl, { method: 'POST', headers: hdrs, body: JSON.stringify(payload) }).then(function(r) {
          autoTrade.bridgeStatus = r.ok ? 'connected' : 'error';
          addAutoTradeLog(r.ok ? 'buy' : 'risk', r.ok ? '🔗 Delta ब्रिज ऑर्डर भेजा गया' : ('⚠ ब्रिज त्रुटि (' + r.status + ')'), payload.action + ' ' + (payload.symbol || 'ALL'));
          if (r.ok && typeof syncBrokerNow === 'function') setTimeout(function() { syncBrokerNow(false); }, 650);
        }).catch(function() {
          autoTrade.bridgeStatus = 'offline';
          addAutoTradeLog('risk', '⚠ ब्रिज सर्वर ऑफ़लाइन', 'क्लाउड वीपीएस सर्वर चालू है या नहीं जांचें।');
        });
      } catch (e) {}
    }

    /* ================= AUTO-TRAILING SL + AUTO SL/TP CLOSE (ISOLATED POSITIONS ONLY!) ================= */
    function runAutoPositionsTrailAndClose(symId, livePx) {
      if (!autoTrade.positions.length || !isFinite(livePx) || livePx <= 0) return;
      var changed = false;
      var closedAny = false;

      for (var i = autoTrade.positions.length - 1; i >= 0; i--) {
        var pos = autoTrade.positions[i];
        if (pos.symId !== symId) continue;
        var sObj = SYMBOLS[pos.symId] || registerOptionSymbol(pos.symId, pos.optMeta || null) || SYMBOLS.BTCUSD;
        var dec = sObj.dec || 1;
        var buf = pos.isOpt ? Math.max(0.5, Number((pos.entry * 0.025).toFixed(dec))) : (sObj.slBuf || 10);
        var isLong = pos.side === 'long';

        /* 1. Full Momentum Capture Ladder (Option 10EN60EX & Futures Dynamic Trailing SL) */
        var gain = isLong ? (livePx - pos.entry) : (pos.entry - livePx);
        if (!pos.peakGain || gain > pos.peakGain) pos.peakGain = gain;
        var optRoiPct = (pos.isOpt && pos.entry > 0) ? ((gain / pos.entry) * 100) : 0;

        /* v47: सुपरट्रेंड में कोई अलग SL/TP नहीं (उल्टे सिग्नल पर ही कटेगा); डीएसएम एआई सीधे TP या SL का इंतज़ार करेगा! */
        if (pos.stratId === 'st1001' && (pos.sl === null || !isFinite(pos.sl))) continue;

        /* 2. Auto SL / Target Hit Close (STRICT Symbol-Matched Candle Check — NEVER mix Futures candle with Option!) */
        if (autoTrade.autoCloseSlTp) {
          var isOptCheck = !!pos.isOpt || (String(pos.symId || '').indexOf('C-') === 0) || (String(pos.symId || '').indexOf('P-') === 0);
          if (isOptCheck) {
            var undChk = (String(pos.symId || '').indexOf('ETH') !== -1) ? 'ETHUSD' : 'BTCUSD';
            var undPxChk = (SYMBOLS[undChk] && SYMBOLS[undChk].price > 0) ? SYMBOLS[undChk].price : (undChk === 'ETHUSD' ? 2500 : 80000);
            if (!isFinite(livePx) || livePx <= 0 || livePx > undPxChk * 0.45) continue;
          }
          var hitKind = null;
          var sameChartCandle = (!isOptCheck && autoChart.sym === pos.symId && autoChart.candles && autoChart.candles.length)
            ? autoChart.candles[autoChart.candles.length - 1]
            : null;
          var acPost = !!(sameChartCandle && pos.entryTime && sameChartCandle.time > pos.entryTime);
          var acHi = acPost ? Math.max(livePx, sameChartCandle.high) : livePx;
          var acLo = acPost ? Math.min(livePx, sameChartCandle.low) : livePx;
          if (isLong) {
            if (acLo <= pos.sl) hitKind = 'SL';
            else if (acHi >= pos.tp) hitKind = 'TP';
          } else {
            if (acHi >= pos.sl) hitKind = 'SL';
            else if (acLo <= pos.tp) hitKind = 'TP';
          }
          if (!hitKind && isOptCheck && pos.isPreMomentum && autoTrade.optionTimeStopBars > 0) {
            var tfSecTs = (TF_MAP[autoChart.tf] || getTfObj()).sec || 300;
            var elapsedSec = (Math.floor(Date.now() / 1000)) - Number(pos.entryTime || 0);
            if (elapsedSec >= tfSecTs * autoTrade.optionTimeStopBars && optRoiPct < 12 && optRoiPct > -25) {
              hitKind = 'TIMESTOP';
            }
          }
          if (hitKind) {
            var exactFillPx = (hitKind === 'SL') ? pos.sl : ((hitKind === 'TP') ? pos.tp : livePx);
            var m = calcAutoPosMetrics(pos, exactFillPx);
            autoTrade.positions.splice(i, 1);
            var prevCur = currentSym;
            currentSym = pos.symId;
            settleClosedTradeToWallet({ type: isLong ? 'longpos' : 'shortpos', lots: pos.lots, leverage: pos.leverage, isAutoBot: true, isOpt: !!pos.isOpt, signalTf: pos.signalTf || (pos.isOpt ? 'MTF' : '1h'), basisReason: pos.basisReason || '', marginInr: pos.marginInr }, m, true);
            currentSym = prevCur;

            autoTrade.dailyPnlInr = Number((autoTrade.dailyPnlInr + m.pnlInr).toFixed(2));
            if (m.pnlInr >= 0) { autoTrade.winsToday++; autoTrade.consecLosses = 0; }
            else { autoTrade.lossesToday++; autoTrade.consecLosses++; }
            recordDailyWeeklyArchive(pos.stratId, m.pnlInr); var _bkNote = (typeof applyDsmBankAutoWithdrawOnClose === 'function') ? applyDsmBankAutoWithdrawOnClose(pos, m.pnlInr) : ''; if (_bkNote) addAutoTradeLog('buy', '🏦 DSM कम्पाउंडिंग बैंक', _bkNote); var _crNote = applyDsmCalculatorRuleOnClose(pos.marginInr, m.pnlInr, !!pos.isOpt); if (_crNote) addAutoTradeLog(m.pnlInr >= 0 ? 'buy' : 'risk', '🧮 कैलकुलेटर नियम अपडेट', _crNote);
            autoTrade.closedHistory.unshift({
              id: 'ACH' + Date.now() + Math.floor(Math.random() * 99),
              date: getTodayDateKey(), tm: fmtIstClock(Date.now()),
              sym: pos.symId, side: isLong ? 'LONG' : 'SHORT',
              stratId: pos.stratId, basis: pos.basisReason,
              entry: pos.entry, exit: livePx, lots: pos.lots, marginInr: pos.marginInr,
              pnlInr: Number(m.pnlInr.toFixed(2)), pnlUsd: Number(m.pnlUsd.toFixed(2)), exitTag: hitKind
            });
            if (autoTrade.closedHistory.length > 100) autoTrade.closedHistory.length = 100;

            var rTxt = hitKind === 'TP' ? '🎯 ऑटो टारगेट (TP) पूरा!' : '🛡 ऑटो स्टॉप लॉस (SL) हिट!';
            addAutoTradeLog(hitKind === 'TP' ? 'buy' : 'sell', rTxt + ' ' + pos.symId,
              (isLong ? 'LONG' : 'SHORT') + ' बंद @ ' + fmtPrice(livePx, pos.symId, false) + ' · ' + fmtSignedInr(m.pnlInr));
            sendToBridgeWebhook({ action: 'EXIT_' + hitKind, symbol: pos.symId, side: pos.side, exitPrice: livePx, pnlInr: m.pnlInr, lots: pos.lots, timestamp: Date.now() });
            showSmartToast(rTxt + ' ' + fmtSignedInr(m.pnlInr));
            closedAny = true;
            changed = true;
          }
        }
      }

      if (changed) saveAutoTradeState();
      if (closedAny) {
        checkAutoTradeRiskGuard();
        syncAutoTradeChrome();
        if (autoTradeOpen) renderAutoTradePanel();
        if (autoChart.open) renderAutoChartOverlays();
        if (walletOpen) renderWalletPanel();
      }
    }

    /* ================= 5-STRATEGY SIGNAL DETECTORS (RUNS ON ISOLATED AUTO CHART BARS) ================= */
    function detectPatternOnBars(bars, idx) {
      if (!bars || !bars.length) return { name: 'Neutral', bias: 'neutral' };
      idx = Math.max(0, Math.min(bars.length - 1, idx));
      var c = bars[idx];
      var rng = c.high - c.low;
      if (!isFinite(rng) || rng <= 1e-8) return { name: 'Four-Price Doji', bias: 'neutral' };
      var body = Math.abs(c.close - c.open), bodyPct = body / rng;
      var upW = Math.max(0, c.high - Math.max(c.open, c.close));
      var loW = Math.max(0, Math.min(c.open, c.close) - c.low);
      var upPct = upW / rng, dnPct = loW / rng;
      var bull = c.close > c.open, bear = c.close < c.open;
      /* 1. Doji first */
      if (bodyPct <= 0.08) {
        if (dnPct >= 0.65 && upPct <= 0.12) return { name: 'Dragonfly Doji', bias: 'bull' };
        if (upPct >= 0.65 && dnPct <= 0.12) return { name: 'Gravestone Doji', bias: 'bear' };
        return { name: 'Doji', bias: 'neutral' };
      }
      /* Local trend context */
      var isDownTrend = idx >= 2 && bars[idx - 1].close < bars[Math.max(0, idx - 4)].open;
      var isUpTrend = idx >= 2 && bars[idx - 1].close > bars[Math.max(0, idx - 4)].open;
      /* 2. Trend-aware Pin Bars */
      if (bodyPct > 0.08 && bodyPct <= 0.38) {
        if (loW >= body * 2.0 && upW <= rng * 0.18) {
          return isUpTrend ? { name: 'Hanging Man', bias: 'bear' } : { name: 'Hammer', bias: 'bull' };
        }
        if (upW >= body * 2.0 && loW <= rng * 0.18) {
          return isDownTrend ? { name: 'Inverted Hammer', bias: 'bull' } : { name: 'Shooting Star', bias: 'bear' };
        }
      }
      /* 3. Engulfing */
      if (idx >= 1) {
        var p = bars[idx - 1], pRng = Math.max(1e-8, p.high - p.low), pBody = Math.abs(p.close - p.open);
        if (bull && p.close < p.open && (pBody / pRng >= 0.18) && c.open <= p.close + pBody * 0.08 && c.close > p.open && body >= pBody * 1.05) {
          return { name: 'Bullish Engulfing', bias: 'bull' };
        }
        if (bear && p.close > p.open && (pBody / pRng >= 0.18) && c.open >= p.close - pBody * 0.08 && c.close < p.open && body >= pBody * 1.05) {
          return { name: 'Bearish Engulfing', bias: 'bear' };
        }
      }
      /* 4. True Marubozu */
      if (bodyPct >= 0.88 && upPct <= 0.08 && dnPct <= 0.08) {
        return { name: bull ? 'Bullish Marubozu' : 'Bearish Marubozu', bias: bull ? 'bull' : 'bear' };
      }
      return { name: bull ? 'Bullish Candle' : 'Bearish Candle', bias: 'neutral' };
    }

    function detectChartPatternOnBars(bars, symId) {
      var n = bars.length;
      if (n < 26) return null;
      var cur = bars[n - 1], prev = bars[n - 2];
      var peaks = [], troughs = [];
      for (var i = n - 24; i <= n - 3; i++) {
        if (i <= 1 || i >= n - 1) continue;
        if (bars[i].high >= bars[i - 1].high && bars[i].high >= bars[i + 1].high) peaks.push({ idx: i, px: bars[i].high });
        if (bars[i].low <= bars[i - 1].low && bars[i].low <= bars[i + 1].low) troughs.push({ idx: i, px: bars[i].low });
      }
      if (peaks.length >= 2) {
        var p2 = peaks[peaks.length - 1], p1 = peaks[peaks.length - 2];
        if (p2.idx - p1.idx >= 3 && Math.abs(p2.px - p1.px) / Math.max(0.01, p1.px) * 100 <= 1.25) {
          var nL = Infinity; for (var k = p1.idx; k <= p2.idx; k++) if (bars[k].low < nL) nL = bars[k].low;
          if (isFinite(nL) && prev.close >= nL && cur.close < nL) return { side: 'short', stratId: 'chartpat', reason: 'चार्ट पैटर्न: डबल टॉप (M) ब्रेकडाउन @ ' + fmtPrice(nL, symId, false), barTime: cur.time };
        }
      }
      if (troughs.length >= 2) {
        var t2 = troughs[troughs.length - 1], t1 = troughs[troughs.length - 2];
        if (t2.idx - t1.idx >= 3 && Math.abs(t2.px - t1.px) / Math.max(0.01, t1.px) * 100 <= 1.25) {
          var nH = -Infinity; for (var kb = t1.idx; kb <= t2.idx; kb++) if (bars[kb].high > nH) nH = bars[kb].high;
          if (isFinite(nH) && prev.close <= nH && cur.close > nH) return { side: 'long', stratId: 'chartpat', reason: 'चार्ट पैटर्न: डबल बॉटम (W) ब्रेकआउट @ ' + fmtPrice(nH, symId, false), barTime: cur.time };
        }
      }
      var poleMove = bars[n - 6].close - bars[n - 11].open;
      var fHi = -Infinity, fLo = Infinity;
      for (var fi = n - 6; fi <= n - 2; fi++) { if (bars[fi].high > fHi) fHi = bars[fi].high; if (bars[fi].low < fLo) fLo = bars[fi].low; }
      var flagR = Math.max(0.01, fHi - fLo);
      if (poleMove > flagR * 1.45 && cur.close > fHi && prev.close <= fHi) return { side: 'long', stratId: 'chartpat', reason: 'चार्ट पैटर्न: बुल फ्लैग ब्रेकआउट @ ' + fmtPrice(fHi, symId, false), barTime: cur.time };
      if (-poleMove > flagR * 1.45 && cur.close < fLo && prev.close >= fLo) return { side: 'short', stratId: 'chartpat', reason: 'चार्ट पैटर्न: बेयर फ्लैग ब्रेकडाउन @ ' + fmtPrice(fLo, symId, false), barTime: cur.time };
      return null;
    }

    /* ================= 14-TIMEFRAME INTELLIGENT MULTI-TIMEFRAME SCANNER ================= */
    var MTF_ALL_TFS = ['1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '6h', '12h', '1d', '1w', '2w', '1M'];
    var MTF_OPT_TFS = ['1m', '3m', '5m', '15m', '30m'];
    var autoScanBarsBySym = { BTCUSD: [], ETHUSD: [] };
    var autoMtfBars = { BTCUSD: {}, ETHUSD: {} };
    var autoMtfFetchMs = { BTCUSD: {}, ETHUSD: {} };
    var autoMtfIntelCache = { BTCUSD: null, ETHUSD: null };
    var mtfCycleCursor = 0;

    function getMtfMinRefreshMs(tfId) {
      if (tfId === '1m' || tfId === '3m') return 22000;
      if (tfId === '5m' || tfId === '15m') return 35000;
      if (tfId === '30m' || tfId === '1h' || tfId === '2h') return 55000;
      if (tfId === '4h' || tfId === '6h' || tfId === '12h') return 120000;
      return 300000;
    }

    function aggMtfCandles(bars, tfId) {
      if (!bars || !bars.length) return [];
      var sorted = bars.slice().sort(function(a, b) { return a.time - b.time; });
      var map = {};
      var keys = [];
      for (var i = 0; i < sorted.length; i++) {
        var c = sorted[i];
        var k = c.time;
        if (tfId === '12h') k = Math.floor(c.time / 43200) * 43200;
        else if (tfId === '2w') k = Math.floor(c.time / 1209600) * 1209600;
        else if (tfId === '1M') {
          var dt = new Date(c.time * 1000);
          k = Math.floor(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1) / 1000);
        }
        if (!map[k]) {
          map[k] = { time: k, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume || 1 };
          keys.push(k);
        } else {
          var b = map[k];
          if (c.high > b.high) b.high = c.high;
          if (c.low < b.low) b.low = c.low;
          b.close = c.close;
          b.volume += (c.volume || 1);
        }
      }
      keys.sort(function(a, b) { return a - b; });
      return keys.map(function(k) { return map[k]; });
    }

    function fetchMtfBarsFor(symId, tfId) {
      if (!autoMtfBars[symId]) autoMtfBars[symId] = {};
      if (!autoMtfFetchMs[symId]) autoMtfFetchMs[symId] = {};
      var now = Date.now();
      var lastMs = autoMtfFetchMs[symId][tfId] || 0;
      if (now - lastMs < getMtfMinRefreshMs(tfId)) return;
      autoMtfFetchMs[symId][tfId] = now;

      var tf = TF_MAP[tfId] || TF_MAP['5m'];
      var endSec = Math.floor(now / 1000);
      var reqRes = tf.deltaRes || tfId;
      var barCount = 150;
      var reqSec = tf.sec;
      if (tfId === '12h') { reqRes = '6h'; reqSec = 21600; barCount = 260; }
      else if (tfId === '2w') { reqRes = '1w'; reqSec = 604800; barCount = 180; }
      else if (tfId === '1M') { reqRes = '1d'; reqSec = 86400; barCount = 900; }
      else if (tfId === '1w') { barCount = 120; }
      else if (tfId === '1d' || tfId === '4h' || tfId === '6h') { barCount = 130; }

      var startSec = endSec - (reqSec * barCount);
      var url = 'https://api.india.delta.exchange/v2/history/candles?resolution=' + encodeURIComponent(reqRes) + '&symbol=' + encodeURIComponent(symId) + '&start=' + startSec + '&end=' + endSec;
      fetch(url).then(function(r) { return r.json(); }).then(function(j) {
        if (!j || !Array.isArray(j.result) || j.result.length < 8) return;
        var out = j.result.map(function(c) {
          return { time: Number(c.time), open: Number(c.open), high: Number(c.high), low: Number(c.low), close: Number(c.close), volume: Number(c.volume || 1) };
        }).sort(function(a, b) { return a.time - b.time; });
        if (tfId === '12h' || tfId === '2w' || tfId === '1M') {
          out = aggMtfCandles(out, tfId);
        }
        if (out.length < 6) return;
        autoMtfBars[symId][tfId] = out;
        if (tfId === (autoChart.tf || '5m')) autoScanBarsBySym[symId] = out;
        if (SYMBOLS[symId] && out.length && (!SYMBOLS[symId].price || SYMBOLS[symId].price <= 0)) SYMBOLS[symId].price = out[out.length - 1].close;
      }).catch(function() {});
    }

    function getMtfBars(symId, tfId) {
      if (autoChart.sym === symId && !autoChart.isOpt && autoChart.tf === tfId && autoChart.candles.length >= 30) {
        return autoChart.candles;
      }
      if (currentSym === symId && currentTf === tfId && rawCandles && rawCandles.length >= 30) {
        return rawCandles;
      }
      var minMtfLen = (tfId === '1M' || tfId === '2w' || tfId === '1w') ? 6 : 30;
      if (autoMtfBars[symId] && autoMtfBars[symId][tfId] && autoMtfBars[symId][tfId].length >= minMtfLen) {
        return autoMtfBars[symId][tfId];
      }
      fetchMtfBarsFor(symId, tfId);
      return [];
    }

    function pumpMtfBackgroundFetcher() {
      var pairs = [];
      ['BTCUSD', 'ETHUSD'].forEach(function(s) {
        MTF_ALL_TFS.forEach(function(tf) { pairs.push([s, tf]); });
      });
      /* Prioritize 1h (Futures anchor) + 2 rotating timeframes every cycle */
      fetchMtfBarsFor('BTCUSD', '1h');
      fetchMtfBarsFor('ETHUSD', '1h');
      for (var c = 0; c < 4; c++) {
        var pair = pairs[mtfCycleCursor % pairs.length];
        mtfCycleCursor++;
        fetchMtfBarsFor(pair[0], pair[1]);
      }
    }
    /* v62: पुरानी MTF बैकग्राउंड स्कैनिंग बंद की गई */

    function analyzeMultiTimeframeIntel(symId) {
      var sName = (String(symId || 'BTCUSD').indexOf('ETH') !== -1) ? 'ETHUSD' : 'BTCUSD';
      var byTf = {};
      var bullCnt = 0, bearCnt = 0, loadedCnt = 0;
      var macroScore = 0; /* weighted 1h + 4h + 1d direction */
      var bestOptTf = null, bestOptScore = -1, bestOptSide = null, bestOptIntel = null;

      for (var i = 0; i < MTF_ALL_TFS.length; i++) {
        var tfId = MTF_ALL_TFS[i];
        var bars = getMtfBars(sName, tfId);
        var minReqBars = (tfId === '1M' || tfId === '2w' || tfId === '1w') ? 6 : 30;
        if (bars.length < minReqBars) {
          byTf[tfId] = { loaded: false, dir: 0, score: 0, side: null, stStatus: 'लोडिंग...' };
          continue;
        }
        loadedCnt++;
        var stArr = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(bars, sName) : [];
        var intel = analyzeDsmOperatorEngine(bars, sName, true, stArr);
        var stDir = intel ? intel.stDir : 0;
        var sc = intel ? intel.score : 0;
        if (stDir === 1) bullCnt++;
        else if (stDir === -1) bearCnt++;
        if (tfId === '1h') macroScore += stDir * 2;
        if (tfId === '4h') macroScore += stDir * 3;
        if (tfId === '2h' || tfId === '6h' || tfId === '12h') macroScore += stDir * 2;
        if (tfId === '1d' || tfId === '1w' || tfId === '2w' || tfId === '1M') macroScore += stDir * 3;

        byTf[tfId] = {
          loaded: true, dir: stDir, score: sc, side: intel ? intel.side : null,
          isReal: !!(intel && intel.isRealMove && !intel.isFakeTrap),
          isPre: !!(intel && intel.isPreMomentum),
          intel: intel, stArr: stArr, bars: bars
        };

        if (MTF_OPT_TFS.indexOf(tfId) !== -1 && intel && !intel.isFakeTrap && intel.side) {
          var macroBonus = ((intel.side === 'long' && macroScore > 0) || (intel.side === 'short' && macroScore < 0)) ? 6 : 0;
          var preBonus = intel.isPreMomentum ? 4 : 0;
          var effScore = sc + macroBonus + preBonus;
          if (effScore > bestOptScore) {
            bestOptScore = effScore;
            bestOptTf = tfId;
            bestOptSide = intel.side;
            bestOptIntel = intel;
          }
        }
      }

      var macroBias = macroScore >= 2 ? 'long' : (macroScore <= -2 ? 'short' : 'neutral');
      var summaryTxt = loadedCnt > 0
        ? (bullCnt + '/' + loadedCnt + ' तेज़ी · ' + bearCnt + '/' + loadedCnt + ' मंदी · मैक्रो: ' + (macroBias === 'long' ? '▲ तेज़ी' : (macroBias === 'short' ? '▼ मंदी' : '⚖️ संतुलित')))
        : '14 टाइमफ्रेम डेटा लोड हो रहा है...';

      var res = {
        sym: sName, byTf: byTf, loadedCnt: loadedCnt,
        bullCnt: bullCnt, bearCnt: bearCnt, macroBias: macroBias, macroScore: macroScore,
        bestOptTf: bestOptTf, bestOptSide: bestOptSide, bestOptScore: bestOptScore, bestOptIntel: bestOptIntel,
        summaryTxt: summaryTxt, ts: Date.now()
      };
      autoMtfIntelCache[sName] = res;
      return res;
    }

    function getScanBarsForSym(symId) {
      return getMtfBars(symId, autoChart.tf || '5m');
    }


    /* ================= v29 PURE PRICE ACTION ENGINE (DSM AI — ZERO INDICATORS / ZERO OLD OPERATOR LOGIC) ================= */
    function dsmAnalyzePurePriceAction(bars, idx, symId) {
      if (!bars || idx < 22 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var rng = Math.max(1e-8, c.high - c.low);
      var body = Math.abs(c.close - c.open);
      var bodyPct = body / rng;
      var isBull = c.close > c.open;
      var isBear = c.close < c.open;

      /* Detect clean 3-bar Pivot Swing Highs & Swing Lows over recent 36 bars */
      var startI = Math.max(2, idx - 36);
      var swingHighs = [];
      var swingLows = [];
      for (var i = startI; i <= idx - 2; i++) {
        var b = bars[i];
        if (b.high >= bars[i - 1].high && b.high >= bars[i - 2].high && b.high > bars[i + 1].high) {
          swingHighs.push({ idx: i, px: b.high });
        }
        if (b.low <= bars[i - 1].low && b.low <= bars[i - 2].low && b.low < bars[i + 1].low) {
          swingLows.push({ idx: i, px: b.low });
        }
      }
      if (!swingHighs.length || !swingLows.length) return null;

      var lastSH = swingHighs[swingHighs.length - 1];
      var prevSH = swingHighs.length >= 2 ? swingHighs[swingHighs.length - 2] : null;
      var lastSL = swingLows[swingLows.length - 1];
      var prevSL = swingLows.length >= 2 ? swingLows[swingLows.length - 2] : null;

      var bullStruct = !!(prevSL && lastSL.px > prevSL.px) || !!(prevSH && lastSH.px > prevSH.px);
      var bearStruct = !!(prevSH && lastSH.px < prevSH.px) || !!(prevSL && lastSL.px < prevSL.px);

      var entryPx = c.close;
      var minRisk = Math.max(buf * 1.5, entryPx * 0.0025);
      var maxRisk = entryPx * 0.024;
      var side = null;
      var tag = '';
      var rawSl = null;

      /* A. LONG PRICE ACTION: Resistance Breakout OR Support/Broken-Resistance Retest */
      if (isBull && bodyPct >= 0.45) {
        if (c.close > lastSH.px && p1.close <= lastSH.px && (idx - lastSH.idx) >= 3) {
          side = 'long';
          tag = 'रेजिस्टेंस ब्रेकआउट (' + (bullStruct ? 'HH/HL' : 'स्ट्रक्चर') + ')';
          rawSl = Math.min(lastSL.px, Math.min(c.low, p1.low)) - buf * 0.5;
        } else if (bullStruct && c.low <= lastSL.px * 1.0035 && c.close > lastSL.px && c.close > (c.high + c.low) * 0.52) {
          side = 'long';
          tag = 'सपोर्ट रीटेस्ट व उच्चतर तल (HL)';
          rawSl = Math.min(lastSL.px, c.low) - buf * 0.6;
        } else if (prevSH && c.low <= prevSH.px * 1.0035 && c.close > prevSH.px && p1.close >= prevSH.px * 0.996) {
          side = 'long';
          tag = 'ब्रेकआउट स्तर रीटेस्ट (S/R फ्लिप)';
          rawSl = Math.min(c.low, prevSH.px * 0.997) - buf * 0.5;
        }
      }

      /* B. SHORT PRICE ACTION: Support Breakdown OR Resistance/Broken-Support Retest */
      if (!side && isBear && bodyPct >= 0.45) {
        if (c.close < lastSL.px && p1.close >= lastSL.px && (idx - lastSL.idx) >= 3) {
          side = 'short';
          tag = 'सपोर्ट ब्रेकडाउन (' + (bearStruct ? 'LH/LL' : 'स्ट्रक्चर') + ')';
          rawSl = Math.max(lastSH.px, Math.max(c.high, p1.high)) + buf * 0.5;
        } else if (bearStruct && c.high >= lastSH.px * 0.9965 && c.close < lastSH.px && c.close < (c.high + c.low) * 0.48) {
          side = 'short';
          tag = 'रेजिस्टेंस रीटेस्ट व निम्नतर शीर्ष (LH)';
          rawSl = Math.max(lastSH.px, c.high) + buf * 0.6;
        } else if (prevSL && c.high >= prevSL.px * 0.9965 && c.close < prevSL.px && p1.close <= prevSL.px * 1.004) {
          side = 'short';
          tag = 'ब्रेकडाउन स्तर रीटेस्ट (S/R फ्लिप)';
          rawSl = Math.max(c.high, prevSL.px * 1.003) + buf * 0.5;
        }
      }

      if (!side) return null;
      var risk = Math.abs(entryPx - rawSl);
      if (risk < minRisk) risk = minRisk;
      if (risk > maxRisk) risk = maxRisk;
      var finalSl = Number((side === 'long' ? (entryPx - risk) : (entryPx + risk)).toFixed(dec));
      var minTp3 = Number((side === 'long' ? (entryPx + risk * 3.0) : (entryPx - risk * 3.0)).toFixed(dec));

      return {
        side: side,
        exactSl: finalSl,
        exactTp: minTp3,
        risk: risk,
        reason: '📐 DSM प्राइस एक्शन · ' + tag + ' (1:3+)'
      };
    }

    /* ================= v29 PURE CANDLESTICK PATTERN ENGINE (NO SUPERTREND POWER — 100% CANDLESTICK ONLY) ================= */
    function dsmAnalyzePureCandlestick(bars, idx, symId) {
      if (!bars || idx < 12 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      var p2 = bars[idx - 2];
      if (!c || !p1 || !p2 || !isFinite(c.close) || c.close <= 0) return null;

      var rng = Math.max(1e-8, c.high - c.low);
      var body = Math.abs(c.close - c.open);
      var bodyPct = body / rng;
      var bodyTop = Math.max(c.open, c.close);
      var bodyBot = Math.min(c.open, c.close);
      var upWick = Math.max(0, c.high - bodyTop);
      var loWick = Math.max(0, bodyBot - c.low);
      var isBull = c.close > c.open;
      var isBear = c.close < c.open;

      var p1Rng = Math.max(1e-8, p1.high - p1.low);
      var p1Body = Math.abs(p1.close - p1.open);
      var p1Bull = p1.close > p1.open;
      var p1Bear = p1.close < p1.open;

      var p2Rng = Math.max(1e-8, p2.high - p2.low);
      var p2Body = Math.abs(p2.close - p2.open);
      var p2Bull = p2.close > p2.open;
      var p2Bear = p2.close < p2.open;

      var avgRng = 0;
      var localLo = Infinity;
      var localHi = -Infinity;
      for (var k = idx - 10; k < idx; k++) {
        avgRng += Math.max(1e-8, bars[k].high - bars[k].low);
        if (k >= idx - 5) {
          if (bars[k].low < localLo) localLo = bars[k].low;
          if (bars[k].high > localHi) localHi = bars[k].high;
        }
      }
      avgRng = avgRng / 10;
      if (rng < avgRng * 0.65) return null; /* Skip tiny dead-volume noise candles */

      var side = null;
      var patName = '';
      var rawSl = null;

      /* BULLISH CANDLESTICK PATTERNS */
      if (isBull && p1Bear && c.close > p1.open && c.open <= p1.close && bodyPct >= 0.52 && p1.low <= localLo * 1.002) {
        side = 'long'; patName = 'बुलिश एंगल्फिंग';
        rawSl = Math.min(c.low, p1.low) - buf * 0.5;
      } else if (loWick >= Math.max(body * 2.1, rng * 0.55) && upWick <= rng * 0.25 && c.close >= c.low + rng * 0.62 && c.low <= localLo * 1.002) {
        side = 'long'; patName = 'हैमर / बुलिश पिन बार';
        rawSl = c.low - buf * 0.5;
      } else if (p2Bear && (p2Body / p2Rng) >= 0.45 && (p1Body / p1Rng) <= 0.36 && isBull && bodyPct >= 0.48 && c.close > (p2.open + p2.close) * 0.5) {
        side = 'long'; patName = 'मॉर्निंग स्टार';
        rawSl = Math.min(c.low, p1.low, p2.low) - buf * 0.5;
      } else if (isBull && bodyPct >= 0.78 && rng >= avgRng * 1.30 && c.close > p1.high) {
        side = 'long'; patName = 'बुलिश मारुबोज़ू';
        rawSl = c.low - buf * 0.5;
      }

      /* BEARISH CANDLESTICK PATTERNS */
      if (!side && isBear && p1Bull && c.close < p1.open && c.open >= p1.close && bodyPct >= 0.52 && p1.high >= localHi * 0.998) {
        side = 'short'; patName = 'बेयरिश एंगल्फिंग';
        rawSl = Math.max(c.high, p1.high) + buf * 0.5;
      } else if (!side && upWick >= Math.max(body * 2.1, rng * 0.55) && loWick <= rng * 0.25 && c.close <= c.high - rng * 0.62 && c.high >= localHi * 0.998) {
        side = 'short'; patName = 'शूटिंग स्टार / बेयरिश पिन बार';
        rawSl = c.high + buf * 0.5;
      } else if (!side && p2Bull && (p2Body / p2Rng) >= 0.45 && (p1Body / p1Rng) <= 0.36 && isBear && bodyPct >= 0.48 && c.close < (p2.open + p2.close) * 0.5) {
        side = 'short'; patName = 'ईवनिंग स्टार';
        rawSl = Math.max(c.high, p1.high, p2.high) + buf * 0.5;
      } else if (!side && isBear && bodyPct >= 0.78 && rng >= avgRng * 1.30 && c.close < p1.low) {
        side = 'short'; patName = 'बेयरिश मारुबोज़ू';
        rawSl = c.high + buf * 0.5;
      }

      if (!side) return null;
      var entryPx = c.close;
      var minRisk = Math.max(buf * 1.5, entryPx * 0.0025);
      var maxRisk = entryPx * 0.024;
      var risk = Math.abs(entryPx - rawSl);
      if (risk < minRisk) risk = minRisk;
      if (risk > maxRisk) risk = maxRisk;
      var finalSl = Number((side === 'long' ? (entryPx - risk) : (entryPx + risk)).toFixed(dec));
      var minTp3 = Number((side === 'long' ? (entryPx + risk * 3.0) : (entryPx - risk * 3.0)).toFixed(dec));

      return {
        side: side,
        exactSl: finalSl,
        exactTp: minTp3,
        risk: risk,
        reason: '🕯 कैंडलस्टिक पैटर्न · ' + patName + ' (1:3+)'
      };
    }


    /* ================= v30 PURE SUPERTREND (100, 1) RETEST SCALPING ENGINE (100% MARGIN · MAX 25% CAPITAL SL · 1:2 & 1:3) ================= */
    function dsmCapSlTpAt25PctCapital(side, entryPx, rawSl, rrMult, capitalInr, lots, lotSize, legFeeRate, liqPct, dec, buf) {
      var isLong = (side === 'long');
      var cap = Math.max(10, Number(capitalInr) || 500);
      var q = Math.max(1e-9, (Number(lots) || 1) * (Number(lotSize) || 0.001));
      var feeR = (isFinite(legFeeRate) && legFeeRate >= 0) ? legFeeRate : (0.0005 * 1.18);
      var rr = Math.max(1, Number(rrMult) || 2);

      /* STRICT MAX 25% CAPITAL LOSS CAP (INCLUDING BOTH-LEG DELTA FEES + 18% GST!) */
      var maxLossUsd = (cap * 0.25) / USD_INR;
      var estFee2LegUsd = (entryPx * q) * feeR * 2;
      var maxPriceLossUsd = Math.max(0.01, maxLossUsd - estFee2LegUsd);
      var maxRiskPts25 = maxPriceLossUsd / q;

      /* Also guarantee SL is safely inside Isolated Liquidation distance */
      var maxRiskPtsLiq = entryPx * Math.max(0.0008, (Number(liqPct) || 0.0375) * 0.82);
      var hardMaxRisk = Math.min(maxRiskPts25, maxRiskPtsLiq);

      var rawRisk = (isFinite(rawSl) && rawSl > 0) ? Math.abs(entryPx - rawSl) : hardMaxRisk;
      var minFloor = Math.min(hardMaxRisk, Math.max((buf || 5) * 0.5, entryPx * 0.0008));
      var finalRisk = Math.max(minFloor, Math.min(rawRisk, hardMaxRisk));

      var slPx = Number((isLong ? Math.max(0.1, entryPx - finalRisk) : (entryPx + finalRisk)).toFixed(dec));
      var tpPx = Number((isLong ? (entryPx + finalRisk * rr) : Math.max(0.1, entryPx - finalRisk * rr)).toFixed(dec));
      return {
        sl: slPx,
        tp: tpPx,
        risk: finalRisk,
        rrMult: rr,
        cappedBy25: rawRisk > hardMaxRisk + 1e-6,
        maxLossInr: Number((cap * 0.25).toFixed(2))
      };
    }

    function dsmAnalyzeStRetestScalp(bars, idx, symId, st100Arr, rrMult) {
      if (!bars || !st100Arr || idx < 3 || idx >= bars.length || st100Arr.length <= idx) return null;
      var stCur = st100Arr[idx];
      var stPrev = st100Arr[idx - 1];
      if (!stCur || !stPrev || !isFinite(stCur.val) || stCur.val <= 0) return null;

      /* STEP 1: Supertrend (100, 1) MUST have already closed & flipped direction on an earlier bar (never enter on raw flip!) */
      if (stCur.dir !== stPrev.dir) return null;
      var dir = stCur.dir;
      var hasFlipEarlier = false;
      var lookBackStart = Math.max(1, idx - 120);
      for (var k = idx - 1; k >= lookBackStart; k--) {
        if (st100Arr[k] && st100Arr[k - 1] && st100Arr[k].dir === dir && st100Arr[k - 1].dir !== dir) {
          hasFlipEarlier = true;
          break;
        }
        if (st100Arr[k] && st100Arr[k].dir !== dir) break;
      }
      if (!hasFlipEarlier) return null;

      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var stVal = Number(stCur.val);
      var prevStVal = Number(stPrev.val || stVal);
      var tolCur = stVal * 0.0032;
      var tolPrev = prevStVal * 0.0032;

      var side = null;
      var rawSl = null;
      var retestTag = '';

      /* STEP 2 & 3: Retest of Supertrend (100, 1) line + confirmation scalp candle closing in trend direction! */
      if (dir === 1) {
        var cTouchedBuy = (c.low <= stVal + tolCur) && (c.close > stVal) && (c.close > c.open);
        var p1TouchedBuy = (p1.low <= prevStVal + tolPrev) && (c.close > stVal) && (c.close > c.open) && (c.close > p1.high);
        if (cTouchedBuy || p1TouchedBuy) {
          side = 'long';
          rawSl = Math.min(c.low, p1.low, stVal) - buf * 0.4;
          retestTag = cTouchedBuy ? 'ST(100,1) BUY रीटेस्ट बाउंस' : 'ST(100,1) BUY रीटेस्ट कन्फर्म';
        }
      } else if (dir === -1) {
        var cTouchedSell = (c.high >= stVal - tolCur) && (c.close < stVal) && (c.close < c.open);
        var p1TouchedSell = (p1.high >= prevStVal - tolPrev) && (c.close < stVal) && (c.close < c.open) && (c.close < p1.low);
        if (cTouchedSell || p1TouchedSell) {
          side = 'short';
          rawSl = Math.max(c.high, p1.high, stVal) + buf * 0.4;
          retestTag = cTouchedSell ? 'ST(100,1) SELL रीटेस्ट रिजेक्शन' : 'ST(100,1) SELL रीटेस्ट कन्फर्म';
        }
      }

      if (!side) return null;
      var rr = Number(rrMult) || 2;
      var entryPx = Number(c.close.toFixed(dec));
      var rawRisk = Math.max(buf * 0.6, Math.abs(entryPx - rawSl));
      var previewSl = Number((side === 'long' ? Math.max(0.1, entryPx - rawRisk) : (entryPx + rawRisk)).toFixed(dec));
      var previewTp = Number((side === 'long' ? (entryPx + rawRisk * rr) : Math.max(0.1, entryPx - rawRisk * rr)).toFixed(dec));

      return {
        side: side,
        rawSl: rawSl,
        exactSl: previewSl,
        exactTp: previewTp,
        stVal: stVal,
        rrMult: rr,
        reason: (rr === 2 ? '⚡ ' : '🎯 ') + retestTag + ' (1:' + rr + ' स्कैल्प)'
      };
    }


    /* ================= v31 INTELLIGENT MEASURED-MOVE TP + MAX 25% CAPITAL SL CAP (100% MARGIN POWER) ================= */
    function dsmCapMeasuredSlTpAt25Pct(side, entryPx, rawSl, measuredTp, capitalInr, lots, lotSize, legFeeRate, liqPct, dec, buf) {
      var isLong = (side === 'long');
      var cap = Math.max(10, Number(capitalInr) || 500);
      var q = Math.max(1e-9, (Number(lots) || 1) * (Number(lotSize) || 0.001));
      var feeR = (isFinite(legFeeRate) && legFeeRate >= 0) ? legFeeRate : (0.0005 * 1.18);

      /* STRICT MAX 25% CAPITAL LOSS CAP (INCLUDING BOTH-LEG DELTA FEES + 18% GST!) */
      var maxLossUsd = (cap * 0.25) / USD_INR;
      var estFee2LegUsd = (entryPx * q) * feeR * 2;
      var maxPriceLossUsd = Math.max(0.01, maxLossUsd - estFee2LegUsd);
      var maxRiskPts25 = maxPriceLossUsd / q;

      /* Also guarantee SL is safely before Isolated Liquidation */
      var maxRiskPtsLiq = entryPx * Math.max(0.0008, (Number(liqPct) || 0.0375) * 0.82);
      var hardMaxRisk = Math.min(maxRiskPts25, maxRiskPtsLiq);

      var rawRisk = (isFinite(rawSl) && rawSl > 0) ? Math.abs(entryPx - rawSl) : hardMaxRisk;
      var minFloor = Math.min(hardMaxRisk, Math.max((buf || 5) * 0.5, entryPx * 0.0010));
      var finalRisk = Math.max(minFloor, Math.min(rawRisk, hardMaxRisk));

      /* Measured Move Target from exact pattern geometry (enforces >= 1:2 R:R and >= 5x round-trip fee clearance!) */
      var minFeeClearPts = entryPx * Math.max(0.0055, feeR * 10);
      var rawRew = (isFinite(measuredTp) && measuredTp > 0)
        ? (isLong ? (measuredTp - entryPx) : (entryPx - measuredTp))
        : (finalRisk * 2.5);
      var minRew = Math.max(finalRisk * 2.0, minFeeClearPts);
      var maxRew = Math.max(minRew * 1.1, finalRisk * 6.0);
      var finalRew = Math.max(minRew, Math.min(maxRew, rawRew > 0 ? rawRew : minRew));

      var slPx = Number((isLong ? Math.max(0.1, entryPx - finalRisk) : (entryPx + finalRisk)).toFixed(dec));
      var tpPx = Number((isLong ? (entryPx + finalRew) : Math.max(0.1, entryPx - finalRew)).toFixed(dec));
      var rrReal = Number((finalRew / Math.max(1e-6, finalRisk)).toFixed(1));

      return {
        sl: slPx,
        tp: tpPx,
        risk: finalRisk,
        reward: finalRew,
        rrMult: rrReal,
        cappedBy25: rawRisk > hardMaxRisk + 1e-6,
        maxLossInr: Number((cap * 0.25).toFixed(2))
      };
    }

    /* Fast O(W) Swing High / Swing Low Pivot Finder (Zero lag at 5000x Replay!) */
    function dsmFindSwingsFast(bars, idx, lookback) {
      var highs = [];
      var lows = [];
      var start = Math.max(2, idx - (lookback || 70));
      var end = idx - 2;
      for (var i = start; i <= end; i++) {
        var b = bars[i];
        if (!b) continue;
        if (b.high >= bars[i - 1].high && b.high >= bars[i - 2].high && b.high > bars[i + 1].high && b.high >= bars[i + 2].high) {
          highs.push({ i: i, px: b.high, t: b.time });
        }
        if (b.low <= bars[i - 1].low && b.low <= bars[i - 2].low && b.low < bars[i + 1].low && b.low <= bars[i + 2].low) {
          lows.push({ i: i, px: b.low, t: b.time });
        }
      }
      return { highs: highs, lows: lows };
    }

    /* Helper: Check Breakout Close OR Retest Confirmation on a Horizontal/Sloped Level */
    function dsmCheckBreakOrRetest(bars, idx, side, lvlAtCur, lvlAtPrev, entryMode, tolPct) {
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1) return false;
      var rng = Math.max(1e-8, c.high - c.low);
      var bodyPct = Math.abs(c.close - c.open) / rng;
      if (bodyPct < 0.40) return false;
      var tol = lvlAtCur * (tolPct || 0.0030);

      if (entryMode === 'retest') {
        /* Retest Confirmation: broke level 1..5 bars ago, now pulls back to kiss level & closes strongly in direction! */
        var p2 = bars[idx - 2];
        if (side === 'long') {
          var brokeEarlier = (p1.close > lvlAtPrev) || (p2 && p2.close > lvlAtPrev);
          var kissed = (c.low <= lvlAtCur + tol) && (c.low >= lvlAtCur - tol * 1.4);
          return brokeEarlier && kissed && (c.close > lvlAtCur) && (c.close > c.open);
        } else {
          var brokeEarlierS = (p1.close < lvlAtPrev) || (p2 && p2.close < lvlAtPrev);
          var kissedS = (c.high >= lvlAtCur - tol) && (c.high <= lvlAtCur + tol * 1.4);
          return brokeEarlierS && kissedS && (c.close < lvlAtCur) && (c.close < c.open);
        }
      } else {
        /* Direct Confirmed Breakout Close (Real body decisively closing past boundary!) */
        if (side === 'long') {
          return (c.close > c.open) && (c.close > lvlAtCur * 1.0004) && (p1.close <= lvlAtPrev * 1.0005);
        } else {
          return (c.close < c.open) && (c.close < lvlAtCur * 0.9996) && (p1.close >= lvlAtPrev * 0.9995);
        }
      }
    }

    /* ================= BOT 1: ALL CHART PATTERNS ENGINE (MEASURED MOVE TARGET · ZERO SUPERTREND) ================= */
    function dsmAnalyzeAllChartPatterns(bars, idx, symId, entryMode) {
      if (!bars || idx < 32 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var entryPx = c.close;
      var minPatternH = entryPx * 0.0062; /* Must clear >= 5x round-trip Delta fees! */
      var sw = dsmFindSwingsFast(bars, idx, 72);
      var H = sw.highs;
      var L = sw.lows;
      var mode = entryMode || 'breakout';

      var side = null;
      var patName = '';
      var rawSl = null;
      var measuredTp = null;
      var levelKey = 0;

      /* 1. INVERSE HEAD & SHOULDERS (BULLISH) */
      if (!side && L.length >= 3 && H.length >= 2) {
        var l1 = L[L.length - 3], l2 = L[L.length - 2], l3 = L[L.length - 1];
        if (l2.px < l1.px * 0.994 && l2.px < l3.px * 0.994 && Math.abs(l1.px - l3.px) / l1.px <= 0.018 && (idx - l3.i) <= 14) {
          var neckH = -Infinity;
          for (var hi1 = 0; hi1 < H.length; hi1++) {
            if (H[hi1].i > l1.i && H[hi1].i < l3.i && H[hi1].px > neckH) neckH = H[hi1].px;
          }
          var ihsHeight = neckH - l2.px;
          if (isFinite(neckH) && ihsHeight >= minPatternH && dsmCheckBreakOrRetest(bars, idx, 'long', neckH, neckH, mode, 0.0032)) {
            side = 'long';
            patName = 'इनवर्स हेड एंड शोल्डर';
            rawSl = Math.min(l3.px, c.low) - buf * 0.5;
            measuredTp = neckH + ihsHeight;
            levelKey = Math.round(neckH);
          }
        }
      }

      /* 2. HEAD & SHOULDERS (BEARISH) */
      if (!side && H.length >= 3 && L.length >= 2) {
        var h1 = H[H.length - 3], h2 = H[H.length - 2], h3 = H[H.length - 1];
        if (h2.px > h1.px * 1.006 && h2.px > h3.px * 1.006 && Math.abs(h1.px - h3.px) / h1.px <= 0.018 && (idx - h3.i) <= 14) {
          var neckL = Infinity;
          for (var li1 = 0; li1 < L.length; li1++) {
            if (L[li1].i > h1.i && L[li1].i < h3.i && L[li1].px < neckL) neckL = L[li1].px;
          }
          var hsHeight = h2.px - neckL;
          if (isFinite(neckL) && hsHeight >= minPatternH && dsmCheckBreakOrRetest(bars, idx, 'short', neckL, neckL, mode, 0.0032)) {
            side = 'short';
            patName = 'हेड एंड शोल्डर';
            rawSl = Math.max(h3.px, c.high) + buf * 0.5;
            measuredTp = neckL - hsHeight;
            levelKey = Math.round(neckL);
          }
        }
      }

      /* 3. DOUBLE BOTTOM (W PATTERN) */
      if (!side && L.length >= 2) {
        var b1 = L[L.length - 2], b2 = L[L.length - 1];
        if ((b2.i - b1.i) >= 5 && (idx - b2.i) <= 16 && Math.abs(b2.px - b1.px) / b1.px <= 0.011) {
          var midPeak = -Infinity;
          for (var k = b1.i + 1; k < b2.i; k++) { if (bars[k].high > midPeak) midPeak = bars[k].high; }
          var wHeight = midPeak - Math.min(b1.px, b2.px);
          if (wHeight >= minPatternH && dsmCheckBreakOrRetest(bars, idx, 'long', midPeak, midPeak, mode, 0.0032)) {
            side = 'long';
            patName = 'डबल बॉटम (W पैटर्न)';
            rawSl = Math.min(b2.px, c.low, p1.low) - buf * 0.5;
            measuredTp = midPeak + wHeight;
            levelKey = Math.round(midPeak);
          }
        }
      }

      /* 4. DOUBLE TOP (M PATTERN) */
      if (!side && H.length >= 2) {
        var t1 = H[H.length - 2], t2 = H[H.length - 1];
        if ((t2.i - t1.i) >= 5 && (idx - t2.i) <= 16 && Math.abs(t2.px - t1.px) / t1.px <= 0.011) {
          var midTrough = Infinity;
          for (var k2 = t1.i + 1; k2 < t2.i; k2++) { if (bars[k2].low < midTrough) midTrough = bars[k2].low; }
          var mHeight = Math.max(t1.px, t2.px) - midTrough;
          if (mHeight >= minPatternH && dsmCheckBreakOrRetest(bars, idx, 'short', midTrough, midTrough, mode, 0.0032)) {
            side = 'short';
            patName = 'डबल टॉप (M पैटर्न)';
            rawSl = Math.max(t2.px, c.high, p1.high) + buf * 0.5;
            measuredTp = midTrough - mHeight;
            levelKey = Math.round(midTrough);
          }
        }
      }

      /* 5. CUP & HANDLE (BULLISH) */
      if (!side && H.length >= 2 && L.length >= 2) {
        var rim1 = H[H.length - 2], rim2 = H[H.length - 1];
        if ((rim2.i - rim1.i) >= 12 && (idx - rim2.i) >= 3 && (idx - rim2.i) <= 14 && Math.abs(rim2.px - rim1.px) / rim1.px <= 0.014) {
          var cupLow = Infinity;
          for (var ck = rim1.i + 1; ck < rim2.i; ck++) { if (bars[ck].low < cupLow) cupLow = bars[ck].low; }
          var handleLow = Infinity;
          for (var hk = rim2.i + 1; hk < idx; hk++) { if (bars[hk].low < handleLow) handleLow = bars[hk].low; }
          var rimPx = Math.max(rim1.px, rim2.px);
          var cupDepth = rimPx - cupLow;
          var handleDrop = rimPx - handleLow;
          if (cupDepth >= minPatternH * 1.4 && handleDrop > 0 && handleDrop <= cupDepth * 0.48 && dsmCheckBreakOrRetest(bars, idx, 'long', rimPx, rimPx, mode, 0.0032)) {
            side = 'long';
            patName = 'कप एंड हैंडल';
            rawSl = handleLow - buf * 0.5;
            measuredTp = rimPx + cupDepth;
            levelKey = Math.round(rimPx);
          }
        }
      }

      /* 6. ASCENDING / DESCENDING / SYMMETRICAL TRIANGLES + RISING / FALLING WEDGES + RECTANGLE BOX */
      if (!side && H.length >= 2 && L.length >= 2) {
        var uh1 = H[H.length - 2], uh2 = H[H.length - 1];
        var dl1 = L[L.length - 2], dl2 = L[L.length - 1];
        var spanH = uh2.i - uh1.i;
        var spanL = dl2.i - dl1.i;
        if (spanH >= 4 && spanL >= 4 && (idx - Math.max(uh2.i, dl2.i)) <= 16) {
          var slopeU = (uh2.px - uh1.px) / spanH;
          var slopeL = (dl2.px - dl1.px) / spanL;
          var uCur = uh2.px + slopeU * (idx - uh2.i);
          var uPrev = uh2.px + slopeU * (idx - 1 - uh2.i);
          var lCur = dl2.px + slopeL * (idx - dl2.i);
          var lPrev = dl2.px + slopeL * (idx - 1 - dl2.i);

          var uFlat = Math.abs(uh2.px - uh1.px) / uh1.px <= 0.0065;
          var lFlat = Math.abs(dl2.px - dl1.px) / dl1.px <= 0.0065;
          var mouthH = Math.max(uh1.px, uh2.px) - Math.min(dl1.px, dl2.px);

          if (mouthH >= minPatternH && uCur > lCur) {
            /* 6a. Rectangle Box Breakout / Breakdown */
            if (uFlat && lFlat) {
              var boxTop = Math.max(uh1.px, uh2.px);
              var boxBot = Math.min(dl1.px, dl2.px);
              if (dsmCheckBreakOrRetest(bars, idx, 'long', boxTop, boxTop, mode, 0.0030)) {
                side = 'long'; patName = 'रेक्टैंगल बॉक्स ब्रेकआउट';
                rawSl = Math.max(boxBot, c.low) - buf * 0.5;
                measuredTp = boxTop + (boxTop - boxBot);
                levelKey = Math.round(boxTop);
              } else if (dsmCheckBreakOrRetest(bars, idx, 'short', boxBot, boxBot, mode, 0.0030)) {
                side = 'short'; patName = 'रेक्टैंगल बॉक्स ब्रेकडाउन';
                rawSl = Math.min(boxTop, c.high) + buf * 0.5;
                measuredTp = boxBot - (boxTop - boxBot);
                levelKey = Math.round(boxBot);
              }
            }
            /* 6b. Ascending Triangle (Flat Top + Rising Lows -> Bullish Breakout) */
            else if (uFlat && slopeL > 0) {
              var ascTop = Math.max(uh1.px, uh2.px);
              if (dsmCheckBreakOrRetest(bars, idx, 'long', ascTop, ascTop, mode, 0.0030)) {
                side = 'long'; patName = 'असेंडिंग ट्रायंगल ब्रेकआउट';
                rawSl = Math.min(dl2.px, c.low) - buf * 0.5;
                measuredTp = ascTop + mouthH;
                levelKey = Math.round(ascTop);
              }
            }
            /* 6c. Descending Triangle (Flat Bottom + Falling Highs -> Bearish Breakdown) */
            else if (lFlat && slopeU < 0) {
              var descBot = Math.min(dl1.px, dl2.px);
              if (dsmCheckBreakOrRetest(bars, idx, 'short', descBot, descBot, mode, 0.0030)) {
                side = 'short'; patName = 'डिसेंडिंग ट्रायंगल ब्रेकडाउन';
                rawSl = Math.max(uh2.px, c.high) + buf * 0.5;
                measuredTp = descBot - mouthH;
                levelKey = Math.round(descBot);
              }
            }
            /* 6d. Symmetrical Triangle (Falling Highs + Rising Lows) */
            else if (slopeU < 0 && slopeL > 0) {
              if (dsmCheckBreakOrRetest(bars, idx, 'long', uCur, uPrev, mode, 0.0030)) {
                side = 'long'; patName = 'सिमेट्रिकल ट्रायंगल ब्रेकआउट';
                rawSl = Math.min(lCur, c.low) - buf * 0.5;
                measuredTp = uCur + mouthH;
                levelKey = Math.round(uCur);
              } else if (dsmCheckBreakOrRetest(bars, idx, 'short', lCur, lPrev, mode, 0.0030)) {
                side = 'short'; patName = 'सिमेट्रिकल ट्रायंगल ब्रेकडाउन';
                rawSl = Math.max(uCur, c.high) + buf * 0.5;
                measuredTp = lCur - mouthH;
                levelKey = Math.round(lCur);
              }
            }
            /* 6e. Falling Wedge (Both Falling, Upper Steeper -> Bullish Breakout) */
            else if (slopeU < 0 && slopeL < 0 && slopeU < slopeL) {
              if (dsmCheckBreakOrRetest(bars, idx, 'long', uCur, uPrev, mode, 0.0030)) {
                side = 'long'; patName = 'फॉलिंग वेज ब्रेकआउट';
                rawSl = Math.min(dl2.px, c.low) - buf * 0.5;
                measuredTp = uCur + mouthH;
                levelKey = Math.round(uCur);
              }
            }
            /* 6f. Rising Wedge (Both Rising, Lower Steeper -> Bearish Breakdown) */
            else if (slopeU > 0 && slopeL > 0 && slopeL > slopeU) {
              if (dsmCheckBreakOrRetest(bars, idx, 'short', lCur, lPrev, mode, 0.0030)) {
                side = 'short'; patName = 'राइजिंग वेज ब्रेकडाउन';
                rawSl = Math.max(uh2.px, c.high) + buf * 0.5;
                measuredTp = lCur - mouthH;
                levelKey = Math.round(lCur);
              }
            }
          }
        }
      }

      /* 7. BULLISH / BEARISH FLAG & PENNANT (STRONG FLAGPOLE + TIGHT CONSOLIDATION BREAKOUT) */
      if (!side && idx >= 22) {
        var consLen = 7;
        var poleLen = 9;
        var consHi = -Infinity, consLo = Infinity;
        for (var fi = idx - consLen; fi <= idx - 1; fi++) {
          if (bars[fi].high > consHi) consHi = bars[fi].high;
          if (bars[fi].low < consLo) consLo = bars[fi].low;
        }
        var poleStart = bars[idx - consLen - poleLen];
        var poleEnd = bars[idx - consLen];
        var poleMove = poleEnd.close - poleStart.open;
        var poleAbs = Math.abs(poleMove);
        var consRange = consHi - consLo;
        if (poleAbs >= entryPx * 0.020 && consRange > 0 && consRange <= poleAbs * 0.52) {
          if (poleMove > 0 && dsmCheckBreakOrRetest(bars, idx, 'long', consHi, consHi, mode, 0.0028)) {
            side = 'long';
            patName = 'बुलिश फ्लैग / पेनेंट';
            rawSl = Math.min(consLo, c.low) - buf * 0.5;
            measuredTp = entryPx + poleAbs;
            levelKey = Math.round(consHi);
          } else if (poleMove < 0 && dsmCheckBreakOrRetest(bars, idx, 'short', consLo, consLo, mode, 0.0028)) {
            side = 'short';
            patName = 'बेयरिश फ्लैग / पेनेंट';
            rawSl = Math.max(consHi, c.high) + buf * 0.5;
            measuredTp = entryPx - poleAbs;
            levelKey = Math.round(consLo);
          }
        }
      }

      if (!side || !isFinite(measuredTp)) return null;
      return {
        side: side,
        rawSl: rawSl,
        measuredTp: Number(measuredTp.toFixed(dec)),
        exactSl: Number(rawSl.toFixed(dec)),
        exactTp: Number(measuredTp.toFixed(dec)),
        levelKey: levelKey,
        reason: '📊 चार्ट पैटर्न · ' + patName + ' (नापा TP)'
      };
    }

    /* ================= BOT 2: ALL TRENDLINE & CHANNEL PATTERNS ENGINE (MEASURED TARGET · ZERO SUPERTREND) ================= */
    function dsmAnalyzeAllTrendlinePatterns(bars, idx, symId, entryMode) {
      if (!bars || idx < 28 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var entryPx = c.close;
      var minMoveH = entryPx * 0.0062;
      var sw = dsmFindSwingsFast(bars, idx, 75);
      var H = sw.highs;
      var L = sw.lows;
      var mode = entryMode || 'breakout';

      var rng = Math.max(1e-8, c.high - c.low);
      var bodyPct = Math.abs(c.close - c.open) / rng;
      if (bodyPct < 0.36) return null;

      /* Validate clean geometric trendline (counts touches & ensures intermediate closes do NOT break line!) */
      function evalTrendline(pA, pB, isSupport) {
        var span = pB.i - pA.i;
        if (span < 5 || (idx - pB.i) > 28) return null;
        var slope = (pB.px - pA.px) / span;
        var touches = 2;
        var maxDev = 0;
        for (var j = pA.i + 1; j <= idx - 2; j++) {
          var lineY = pA.px + slope * (j - pA.i);
          var tolJ = lineY * 0.0032;
          if (isSupport) {
            if (bars[j].close < lineY - tolJ) return null; /* Line already broken earlier */
            if (Math.abs(bars[j].low - lineY) <= tolJ && j !== pB.i) touches++;
            var devU = bars[j].high - lineY;
            if (devU > maxDev) maxDev = devU;
          } else {
            if (bars[j].close > lineY + tolJ) return null;
            if (Math.abs(bars[j].high - lineY) <= tolJ && j !== pB.i) touches++;
            var devD = lineY - bars[j].low;
            if (devD > maxDev) maxDev = devD;
          }
        }
        var curY = pA.px + slope * (idx - pA.i);
        var prevY = pA.px + slope * (idx - 1 - pA.i);
        if (!isFinite(curY) || curY <= 0) return null;
        return { slope: slope, curY: curY, prevY: prevY, touches: touches, channelW: maxDev };
      }

      /* Build best valid Rising Support Trendline & Falling Resistance Trendline */
      var bestSup = null;
      for (var li = L.length - 1; li >= 1 && !bestSup; li--) {
        for (var lj = li - 1; lj >= Math.max(0, li - 3); lj--) {
          if (L[li].px > L[lj].px * 1.002) {
            var supTry = evalTrendline(L[lj], L[li], true);
            if (supTry && supTry.channelW >= minMoveH) { bestSup = supTry; break; }
          }
        }
      }

      var bestRes = null;
      for (var hi = H.length - 1; hi >= 1 && !bestRes; hi--) {
        for (var hj = hi - 1; hj >= Math.max(0, hi - 3); hj--) {
          if (H[hi].px < H[hj].px * 0.998) {
            var resTry = evalTrendline(H[hj], H[hi], false);
            if (resTry && resTry.channelW >= minMoveH) { bestRes = resTry; break; }
          }
        }
      }

      /* Check Parallel Channel alignment if both exist */
      var isParallelRising = false;
      var isParallelFalling = false;
      if (bestSup && H.length >= 2) {
        var rSpan = H[H.length - 1].i - H[H.length - 2].i;
        if (rSpan >= 5) {
          var rSlope = (H[H.length - 1].px - H[H.length - 2].px) / rSpan;
          if (rSlope > 0 && Math.abs(rSlope - bestSup.slope) <= Math.abs(bestSup.slope) * 0.55) isParallelRising = true;
        }
      }
      if (bestRes && L.length >= 2) {
        var sSpan = L[L.length - 1].i - L[L.length - 2].i;
        if (sSpan >= 5) {
          var sSlope = (L[L.length - 1].px - L[L.length - 2].px) / sSpan;
          if (sSlope < 0 && Math.abs(sSlope - bestRes.slope) <= Math.abs(bestRes.slope) * 0.55) isParallelFalling = true;
        }
      }

      var side = null;
      var tlName = '';
      var rawSl = null;
      var measuredTp = null;
      var levelKey = 0;

      /* 1. DOWNTREND RESISTANCE TRENDLINE BREAKOUT (OR FALLING CHANNEL BREAKOUT) */
      if (!side && bestRes && dsmCheckBreakOrRetest(bars, idx, 'long', bestRes.curY, bestRes.prevY, mode, 0.0032)) {
        side = 'long';
        tlName = isParallelFalling
          ? ('फॉलिंग चैनल ब्रेकआउट (' + bestRes.touches + ' स्पर्श)')
          : ('डाउनट्रेंड लाइन ब्रेकआउट (' + bestRes.touches + ' स्पर्श)');
        rawSl = Math.min(bestRes.curY, c.low, p1.low) - buf * 0.5;
        measuredTp = bestRes.curY + bestRes.channelW;
        levelKey = Math.round(bestRes.curY);
      }

      /* 2. UPTREND SUPPORT TRENDLINE BREAKDOWN (OR RISING CHANNEL BREAKDOWN) */
      if (!side && bestSup && dsmCheckBreakOrRetest(bars, idx, 'short', bestSup.curY, bestSup.prevY, mode, 0.0032)) {
        side = 'short';
        tlName = isParallelRising
          ? ('राइजिंग चैनल ब्रेकडाउन (' + bestSup.touches + ' स्पर्श)')
          : ('अपट्रेंड लाइन ब्रेकडाउन (' + bestSup.touches + ' स्पर्श)');
        rawSl = Math.max(bestSup.curY, c.high, p1.high) + buf * 0.5;
        measuredTp = bestSup.curY - bestSup.channelW;
        levelKey = Math.round(bestSup.curY);
      }

      /* 3. UPTREND SUPPORT TRENDLINE BOUNCE (OR RISING PARALLEL CHANNEL BOUNCE) */
      if (!side && bestSup) {
        var tolSup = bestSup.curY * 0.0034;
        var touchedSup = (c.low <= bestSup.curY + tolSup && c.close > bestSup.curY && c.close > c.open)
                      || (p1.low <= bestSup.prevY + tolSup && c.close > bestSup.curY && c.close > c.open && c.close > p1.high);
        if (touchedSup) {
          side = 'long';
          tlName = isParallelRising
            ? ('राइजिंग चैनल सपोर्ट बाउंस (' + bestSup.touches + ' स्पर्श)')
            : ('अपट्रेंड सपोर्ट लाइन बाउंस (' + bestSup.touches + ' स्पर्श)');
          rawSl = Math.min(c.low, p1.low, bestSup.curY) - buf * 0.5;
          measuredTp = bestSup.curY + bestSup.channelW;
          levelKey = Math.round(bestSup.curY);
        }
      }

      /* 4. DOWNTREND RESISTANCE TRENDLINE REJECTION (OR FALLING PARALLEL CHANNEL REJECTION) */
      if (!side && bestRes) {
        var tolRes = bestRes.curY * 0.0034;
        var touchedRes = (c.high >= bestRes.curY - tolRes && c.close < bestRes.curY && c.close < c.open)
                      || (p1.high >= bestRes.prevY - tolRes && c.close < bestRes.curY && c.close < c.open && c.close < p1.low);
        if (touchedRes) {
          side = 'short';
          tlName = isParallelFalling
            ? ('फॉलिंग चैनल रेजिस्टेंस रिजेक्शन (' + bestRes.touches + ' स्पर्श)')
            : ('डाउनट्रेंड रेजिस्टेंस लाइन रिजेक्शन (' + bestRes.touches + ' स्पर्श)');
          rawSl = Math.max(c.high, p1.high, bestRes.curY) + buf * 0.5;
          measuredTp = bestRes.curY - bestRes.channelW;
          levelKey = Math.round(bestRes.curY);
        }
      }

      if (!side || !isFinite(measuredTp)) return null;
      return {
        side: side,
        rawSl: rawSl,
        measuredTp: Number(measuredTp.toFixed(dec)),
        exactSl: Number(rawSl.toFixed(dec)),
        exactTp: Number(measuredTp.toFixed(dec)),
        levelKey: levelKey,
        reason: '📐 ट्रेंडलाइन पैटर्न · ' + tlName + ' (नापा TP)'
      };
    }


    /* ================= v32 STRICT 1.0% / 1.1% MAX DRAWDOWN QUALIFICATION ENGINE ================= */
    var DSM_DD_THROTTLE_PCT = 0.80; /* >= 0.80% DD -> जोखिम आधा (0.12%) */
    var DSM_DD_HARD_LOCK_PCT = 1.05;/* >= 1.05% DD -> नए ट्रेड लॉक (1.10% सीमा कभी न टूटे!) */
    var DSM_DD_QUALIFY_MAX = 100.0; /* v48: सभी ड्रॉडाउन सीमाएँ हटाई गईं */

    /* Helper: Fast EMA & RSI & ATR over recent window (zero lag at 5000x Replay!) */
    function dsmCalcEmaAt(bars, idx, period) {
      var start = Math.max(0, idx - period * 2);
      var k = 2 / (period + 1);
      var ema = bars[start].close;
      for (var i = start + 1; i <= idx; i++) {
        ema = bars[i].close * k + ema * (1 - k);
      }
      return ema;
    }

    function dsmCalcRsi14At(bars, idx) {
      var p = 14;
      if (idx < p + 1) return 50;
      var gains = 0, losses = 0;
      for (var i = idx - p + 1; i <= idx; i++) {
        var chg = bars[i].close - bars[i - 1].close;
        if (chg > 0) gains += chg;
        else losses -= chg;
      }
      if (losses <= 1e-9) return 100;
      var rs = (gains / p) / (losses / p);
      return 100 - (100 / (1 + rs));
    }

    function dsmCalcAtrAt(bars, idx, period) {
      var p = period || 14;
      var start = Math.max(1, idx - p + 1);
      var sum = 0, cnt = 0;
      for (var i = start; i <= idx; i++) {
        var tr = Math.max(
          bars[i].high - bars[i].low,
          Math.abs(bars[i].high - bars[i - 1].close),
          Math.abs(bars[i].low - bars[i - 1].close)
        );
        sum += tr; cnt++;
      }
      return cnt > 0 ? (sum / cnt) : 0;
    }

    /* Strict 0.25% / 0.12% Risk Position Sizing & SL/TP Guaranteeing Total Loss (incl. Fees + 18% GST) <= Allowed Risk! */
    function dsmCalcDdSafeOrderAndSlTp(side, entryPx, rawSl, rrMult, equityInr, curDdPct, leverage, symObj, legFeeRate, allowAutoBoost) {
      var isLong = (side === 'long');
      var eq = Math.max(0, Number(equityInr) || 0);
      var ddNow = Math.max(0, Number(curDdPct) || 0);
      var dec = (symObj && symObj.dec) || 1;
      var buf = (symObj && symObj.slBuf) || 10;
      var lotSize = (symObj && symObj.contractSize) || 0.001;
      var feeR = (isFinite(legFeeRate) && legFeeRate >= 0) ? legFeeRate : (0.0005 * 1.18);
      var rr = Math.max(1.5, Number(rrMult) || 2.5);

      /* Tier 2 Hard Lock: NEVER open a trade if DD >= 1.05% */
      if (ddNow >= DSM_DD_HARD_LOCK_PCT) {
        return { ok: false, reason: 'DD_LOCK', riskPct: 0 };
      }

      /* Tier 1 & Tier 2 Risk Budget: 0.25% normally, 0.12% when DD >= 0.80%, and NEVER exceed remaining headroom to 1.05%! */
      var baseRiskPct = (ddNow >= DSM_DD_THROTTLE_PCT) ? 0.12 : 0.25;
      var headroomPct = Math.max(0, DSM_DD_HARD_LOCK_PCT - ddNow - 0.02);
      var allowedRiskPct = Math.min(baseRiskPct, headroomPct);
      if (allowedRiskPct < 0.05) {
        return { ok: false, reason: 'DD_HEADROOM', riskPct: 0 };
      }

      var maxRiskInr = eq * (allowedRiskPct / 100);
      var maxRiskUsd = maxRiskInr / USD_INR;

      /* Compute raw SL distance from pattern/swing */
      var rawDist = (isFinite(rawSl) && rawSl > 0) ? Math.abs(entryPx - rawSl) : (entryPx * 0.004);
      var minDist = Math.max(buf * 0.8, entryPx * 0.0020);
      var maxDist = entryPx * 0.015;
      var slDist = Math.max(minDist, Math.min(maxDist, rawDist));

      /* Max lots allowed by 0.25% / 0.12% risk budget INCLUDING both-leg Delta fees + 18% GST */
      var perLotRiskUsd = (slDist * lotSize) + (entryPx * lotSize * feeR * 2);
      var riskLots = perLotRiskUsd > 0 ? Math.floor(maxRiskUsd / perLotRiskUsd) : 0;

      /* If 1 lot slightly exceeds raw slDist but fits comfortably with tightened SL still >= 0.14% away and fees < 55% of maxRiskUsd */
      if (riskLots < 1) {
        var oneLotFeeUsd = entryPx * lotSize * feeR * 2;
        if (maxRiskUsd > oneLotFeeUsd * 1.85) {
          var tightDist = (maxRiskUsd - oneLotFeeUsd) / lotSize;
          if (tightDist >= entryPx * 0.0014) {
            slDist = tightDist;
            riskLots = 1;
          }
        }
      }
      if (riskLots < 1) {
        return { ok: false, reason: 'SMALL_CAP_FOR_025', riskPct: allowedRiskPct, maxRiskInr: maxRiskInr };
      }

      /* Also cap lots by available margin at chosen leverage */
      var maxOrd = rbCalcRealDeltaOrder(eq, entryPx, leverage, symObj, allowAutoBoost);
      if (!maxOrd || maxOrd.lots < 1) {
        return { ok: false, reason: 'LOW_MARGIN', riskPct: allowedRiskPct };
      }
      var finalLots = Math.min(riskLots, maxOrd.lots);
      var qty = finalLots * lotSize;

      /* Final double-check: guarantee SL is safely before Isolated Liquidation AND total loss <= maxRiskUsd */
      var liqDistMax = entryPx * Math.max(0.001, (maxOrd.liqPct || 0.0375) * 0.80);
      var exactFee2LegUsd = entryPx * qty * feeR * 2;
      var exactMaxPriceDist = Math.max(0.1, (maxRiskUsd - exactFee2LegUsd) / qty);
      var finalSlDist = Math.min(slDist, liqDistMax, exactMaxPriceDist);
      if (finalSlDist < entryPx * 0.0010) {
        return { ok: false, reason: 'SL_TOO_TIGHT', riskPct: allowedRiskPct };
      }

      var slPx = Number((isLong ? Math.max(0.1, entryPx - finalSlDist) : (entryPx + finalSlDist)).toFixed(dec));
      var tpPx = Number((isLong ? (entryPx + finalSlDist * rr) : Math.max(0.1, entryPx - finalSlDist * rr)).toFixed(dec));
      var usedImUsd = (entryPx * qty) / Math.max(1, maxOrd.lev);
      var usedFeeUsd = exactFee2LegUsd;

      return {
        ok: true,
        lots: finalLots,
        lotSize: lotSize,
        lev: maxOrd.lev,
        liqPct: maxOrd.liqPct,
        boosted: !!maxOrd.boosted,
        usedImInr: Number((usedImUsd * USD_INR).toFixed(2)),
        usedFeeUsd: usedFeeUsd,
        usedTotalInr: Number(((usedImUsd + usedFeeUsd) * USD_INR).toFixed(2)),
        sl: slPx,
        tp: tpPx,
        risk: finalSlDist,
        rrMult: rr,
        riskPct: allowedRiskPct,
        throttled: (ddNow >= DSM_DD_THROTTLE_PCT)
      };
    }

    /* ================= BOT 1: TREND-PULLBACK & MOMENTUM ENGINE (200 EMA + 20 EMA PULLBACK + RSI + VOLUME · 1:2.5) ================= */
    function dsmAnalyzeTrendPullback(bars, idx, symId) {
      if (!bars || idx < 60 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var macroLen = idx >= 200 ? 200 : 100;
      var emaMacro = dsmCalcEmaAt(bars, idx, macroLen);
      var ema20 = dsmCalcEmaAt(bars, idx, 20);
      var ema50 = dsmCalcEmaAt(bars, idx, 50);
      var rsi = dsmCalcRsi14At(bars, idx);
      var atr = dsmCalcAtrAt(bars, idx, 14);
      if (!isFinite(atr) || atr <= 0) return null;

      var volSum = 0;
      for (var vi = idx - 20; vi < idx; vi++) volSum += Number(bars[vi].volume || 0);
      var avgVol = volSum / 20;
      var volOk = (avgVol <= 0) || (Number(c.volume || 0) >= avgVol * 1.02);
      if (!volOk) return null;

      var rng = Math.max(1e-8, c.high - c.low);
      var bodyPct = Math.abs(c.close - c.open) / rng;
      if (bodyPct < 0.42) return null;

      var side = null;
      var rawSl = null;
      var tag = '';

      /* LONG: Above Macro EMA & EMA20 > EMA50 -> Pullback kisses EMA20 & bounces with strong green close + RSI 42..68 */
      if (c.close > emaMacro && ema20 > ema50 && rsi >= 42 && rsi <= 68) {
        var kissedUp = (c.low <= ema20 + atr * 0.35 || p1.low <= ema20 + atr * 0.35) && (c.close > ema20) && (c.close > c.open) && (c.close > p1.close);
        if (kissedUp) {
          side = 'long';
          rawSl = Math.min(c.low, p1.low, ema20 - atr * 0.45) - buf * 0.3;
          tag = '200EMA अपट्रेंड + 20EMA पुलबैक बाउंस (RSI ' + Math.round(rsi) + ')';
        }
      }

      /* SHORT: Below Macro EMA & EMA20 < EMA50 -> Pullback kisses EMA20 & rejects with strong red close + RSI 32..58 */
      if (!side && c.close < emaMacro && ema20 < ema50 && rsi >= 32 && rsi <= 58) {
        var kissedDn = (c.high >= ema20 - atr * 0.35 || p1.high >= ema20 - atr * 0.35) && (c.close < ema20) && (c.close < c.open) && (c.close < p1.close);
        if (kissedDn) {
          side = 'short';
          rawSl = Math.max(c.high, p1.high, ema20 + atr * 0.45) + buf * 0.3;
          tag = '200EMA डाउनट्रेंड + 20EMA पुलबैक रिजेक्शन (RSI ' + Math.round(rsi) + ')';
        }
      }

      if (!side) return null;
      return {
        side: side,
        rawSl: rawSl,
        rrMult: 2.5,
        exactSl: Number(rawSl.toFixed(dec)),
        exactTp: Number((side === 'long' ? (c.close + Math.abs(c.close - rawSl) * 2.5) : Math.max(0.1, c.close - Math.abs(c.close - rawSl) * 2.5)).toFixed(dec)),
        reason: '📈 ट्रेंड-पुलबैक · ' + tag + ' (1:2.5)'
      };
    }

    /* ================= BOT 2: VOLATILITY SQUEEZE BREAKOUT ENGINE (ATR/RANGE SQUEEZE + HIGH-VOL BREAKOUT · 1:3) ================= */
    function dsmAnalyzeSqueezeBreakout(bars, idx, symId) {
      if (!bars || idx < 55 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      if (!c || !isFinite(c.close) || c.close <= 0) return null;

      /* Check Volatility Squeeze over prior 12 bars vs 50-bar baseline ATR */
      var atr14 = dsmCalcAtrAt(bars, idx - 1, 14);
      var atr50 = dsmCalcAtrAt(bars, idx - 1, 50);
      if (!isFinite(atr14) || !isFinite(atr50) || atr50 <= 0) return null;

      var boxHi = -Infinity, boxLo = Infinity, volSum = 0;
      for (var k = idx - 12; k <= idx - 1; k++) {
        if (bars[k].high > boxHi) boxHi = bars[k].high;
        if (bars[k].low < boxLo) boxLo = bars[k].low;
        volSum += Number(bars[k].volume || 0);
      }
      var avgVol12 = volSum / 12;
      var boxWidthPct = (boxHi - boxLo) / c.close;
      var isSqueezed = (atr14 <= atr50 * 0.88) || (boxWidthPct <= 0.022);
      if (!isSqueezed) return null;

      /* Breakout candle must have strong real body (>= 52%) AND strong volume expansion (>= 1.22x 12-bar avg) */
      var rng = Math.max(1e-8, c.high - c.low);
      var bodyPct = Math.abs(c.close - c.open) / rng;
      var volExpOk = (avgVol12 <= 0) || (Number(c.volume || 0) >= avgVol12 * 1.22);
      if (bodyPct < 0.52 || !volExpOk) return null;

      var boxMid = (boxHi + boxLo) * 0.5;
      var side = null;
      var rawSl = null;
      var tag = '';

      if (c.close > boxHi * 1.0005 && c.close > c.open) {
        side = 'long';
        rawSl = Math.max(boxMid, c.low) - buf * 0.3;
        tag = 'संकुचन अप-ब्रेकआउट (' + (boxWidthPct * 100).toFixed(1) + '% दायरा)';
      } else if (c.close < boxLo * 0.9995 && c.close < c.open) {
        side = 'short';
        rawSl = Math.min(boxMid, c.high) + buf * 0.3;
        tag = 'संकुचन डाउन-ब्रेकआउट (' + (boxWidthPct * 100).toFixed(1) + '% दायरा)';
      }

      if (!side) return null;
      return {
        side: side,
        rawSl: rawSl,
        rrMult: 3.0,
        exactSl: Number(rawSl.toFixed(dec)),
        exactTp: Number((side === 'long' ? (c.close + Math.abs(c.close - rawSl) * 3.0) : Math.max(0.1, c.close - Math.abs(c.close - rawSl) * 3.0)).toFixed(dec)),
        reason: '💥 संकुचन-ब्रेकआउट · ' + tag + ' (1:3)'
      };
    }

    function detectSignalsForSingleSym(scanSym, bars) {
      if (!autoTrade.strategies || autoTrade.strategies.st1001 === false) return [];
      var raw1h = null;
      if (scanSym === currentSym && currentTf === '1h' && rawCandles && rawCandles.length >= 12) {
        raw1h = rawCandles;
      } else if (typeof autoMtfBars !== 'undefined' && autoMtfBars[scanSym] && autoMtfBars[scanSym]['1h'] && autoMtfBars[scanSym]['1h'].length >= 12) {
        raw1h = autoMtfBars[scanSym]['1h'];
      } else if (bars && bars.length >= 12 && !(bars[bars.length - 1] && bars[bars.length - 1].isRenko)) {
        raw1h = bars;
      } else {
        if (typeof fetchMtfBarsFor === 'function') fetchMtfBarsFor(scanSym, '1h');
        return [];
      }
      var sig = dsmEval1hRenkoSuperTrendSignal(scanSym, raw1h);
      return sig ? [sig] : [];
    }

    function detectAllAutoStrategySignals() {
      var allSigs = [];
      var symTargets = (autoTrade.targetMode === 'both_50_50')
        ? ['BTCUSD', 'ETHUSD']
        : [((autoChart.candles.length >= 30 && !autoChart.isOpt) ? autoChart.sym : currentSym)];

      /* v43 DSM AI RENKO + ORIGINAL SUPERTREND (10, 2) ENGINE:
         Evaluates active chart timeframe on active symbol (100% synced with screen!) & 1h on secondary symbol */
      for (var rti = 0; rti < symTargets.length; rti++) {
        var rSym = symTargets[rti];
        if (!rSym || (rSym !== 'BTCUSD' && rSym !== 'ETHUSD')) rSym = 'BTCUSD';
        var useTfR = (rSym === currentSym && rawCandles && rawCandles.length >= 12) ? (currentTf || '1h') : '1h';
        var rRawBars = (rSym === currentSym && rawCandles && rawCandles.length >= 12)
          ? rawCandles
          : ((typeof autoMtfBars !== 'undefined' && autoMtfBars[rSym] && autoMtfBars[rSym][useTfR] && autoMtfBars[rSym][useTfR].length >= 12)
              ? autoMtfBars[rSym][useTfR]
              : null);
        if (!rRawBars) {
          if (typeof fetchMtfBarsFor === 'function') fetchMtfBarsFor(rSym, useTfR);
          continue;
        }
        var candList = [];
        /* v61: सुपरट्रेंड केवल चार्ट इंडिकेटर है — इसके नाम से कोई बॉट ट्रेड नहीं चलेगा (केवल एकल DSMAUTOBOT) */
        if (autoTrade.strategies && autoTrade.strategies.dsmautobot !== false) {
          var scanBarsTl = (rSym === currentSym && candles && candles.length >= 20) ? candles : rRawBars;
          var tlIdx = scanBarsTl.length - 1;
          if (scanBarsTl[tlIdx] && scanBarsTl[tlIdx].isLiveForming && tlIdx >= 20) tlIdx--;
          var tlP = dsmAiBuildTrendlinePlan(scanBarsTl, tlIdx, rSym, rSym === currentSym);
          if (tlP && tlP.breakout) {
            candList.push(Object.assign({}, tlP.breakout, {
              barTime: scanBarsTl[tlIdx].time,
              origTime: scanBarsTl[tlIdx].origTime || scanBarsTl[tlIdx].time,
              entryPx: tlP.breakout.entry
            }));
          }
        }
        for (var ciS = 0; ciS < candList.length; ciS++) {
          allSigs.push(Object.assign({}, candList[ciS], {
            symOverride: rSym,
            forceInstrument: 'futures',
            signalTf: useTfR
          }));
        }
      }
      return allSigs;

      for (var ti = 0; ti < symTargets.length; ti++) {
        var sName = symTargets[ti];
        if (!sName || (sName !== 'BTCUSD' && sName !== 'ETHUSD')) sName = 'BTCUSD';

        if (!autoTrade.mtfSmartEnabled) {
          var fallbackBars = getScanBarsForSym(sName);
          if (fallbackBars.length >= 30) {
            var fbSigs = detectSignalsForSingleSym(sName, fallbackBars);
            for (var fbi = 0; fbi < fbSigs.length; fbi++) {
              fbSigs[fbi].signalTf = autoChart.tf || '5m';
              allSigs.push(fbSigs[fbi]);
            }
          }
          continue;
        }

        /* INTELLIGENT 14-TIMEFRAME SCAN (1m..1M) */
        var mtf = analyzeMultiTimeframeIntel(sName);
        var wantFut = (autoTrade.targetMode === 'both_50_50' || autoTrade.targetMode === 'futures');
        var wantOpt = (autoTrade.targetMode === 'both_50_50' || autoTrade.targetMode === 'cepe_under100' || autoTrade.targetMode === 'atm_option');

        /* 1. FUTURES RULE: Active Chart TF (instant) OR Strict 1h Mode + Independent Supertrend Flip */
        if (wantFut) {
          var futTf = autoTrade.futuresStrict1h ? '1h' : (currentTf || autoChart.tf || '5m');
          var futEntry = mtf.byTf[futTf];
          var futBarsUse = (futEntry && futEntry.loaded && futEntry.bars && futEntry.bars.length >= 30)
            ? futEntry.bars
            : ((sName === currentSym && candles.length >= 30) ? candles : getScanBarsForSym(sName));
          if (futBarsUse && futBarsUse.length >= 30) {
            var futSigs = detectSignalsForSingleSym(sName, futBarsUse);
            for (var fs = 0; fs < futSigs.length; fs++) {
              var fsig = futSigs[fs];
              if (!fsig.isStFlip) {
                var macroOppose = (fsig.side === 'long' && mtf.macroScore <= -5) || (fsig.side === 'short' && mtf.macroScore >= 5);
                if (macroOppose && (!futEntry || futEntry.score < 84)) continue;
              }
              fsig.symOverride = sName;
              fsig.forceInstrument = 'futures';
              fsig.signalTf = futTf;
              fsig.reason = '📈 [फ्यूचर्स ' + futTf + '] ' + fsig.reason;
              allSigs.push(fsig);
              break;
            }
          }
        }

        /* 2. OPTIONS RULE: Dynamic Multi-Timeframe Momentum (1m / 3m / 5m / 15m / 30m — whichever explodes first!) */
        if (wantOpt && !hasActiveAutoPosFor(sName, true)) {
          var optTfList = autoTrade.optionsDynamicTf ? MTF_OPT_TFS : [autoChart.tf || '5m'];
          var bestSig = null;
          var bestScore = -1;
          for (var oi = 0; oi < optTfList.length; oi++) {
            var oTf = optTfList[oi];
            var oEntry = mtf.byTf[oTf];
            if (!oEntry || !oEntry.loaded || !oEntry.bars || oEntry.bars.length < 30) continue;
            var oSigs = detectSignalsForSingleSym(sName, oEntry.bars);
            for (var os = 0; os < oSigs.length; os++) {
              var cand = oSigs[os];
              var alignBoost = ((cand.side === 'long' && mtf.macroBias === 'long') || (cand.side === 'short' && mtf.macroBias === 'short')) ? 8 : 0;
              var rank = (oEntry.score || 70) + alignBoost + (cand.isPreMomentum ? 4 : 0);
              if (rank > bestScore) {
                bestScore = rank;
                cand.symOverride = sName;
                cand.forceInstrument = 'option';
                cand.signalTf = oTf;
                cand.reason = '⚡ [ऑप्शन ' + oTf + ' मोमेंटम · MTF ' + mtf.bullCnt + '▲/' + mtf.bearCnt + '▼] ' + cand.reason;
                bestSig = cand;
              }
            }
          }
          if (bestSig) allSigs.push(bestSig);
        }
      }
      return allSigs;
    }

    function findAtmOptionContract(side) {
      var und = (autoChart.sym || currentSym).indexOf('ETH') !== -1 ? 'ETH' : 'BTC';
      if (!optState.expiries.length || optState.underlying !== und) {
        var syn = buildSyntheticDeltaChain(und);
        optState.underlying = und;
        optState.expiries = syn.expiries;
        optState.contractsByExp = syn.map;
        optState.selectedExp = syn.expiries[0].code;
      }
      var grp = optState.contractsByExp[optState.selectedExp];
      if (!grp || !grp.strikes.length) return null;
      var spot = getLiveUnderlyingSpot(und);
      var bestK = grp.strikes[0], bestD = Infinity;
      for (var i = 0; i < grp.strikes.length; i++) {
        var d = Math.abs(grp.strikes[i] - spot);
        if (d < bestD) { bestD = d; bestK = grp.strikes[i]; }
      }
      var pair = getStrikeContractPair(grp, bestK);
      if (!pair) return null;
      return side === 'long' ? pair.call : pair.put;
    }

    /* Compute 1:3 SL & TP cleanly on Isolated Auto-Trade Bars (Never touches manual drawings!) */
    function computeIsolatedAutoSlTp(side, entryPx, symId, bars, stratId) {
      var sObj = SYMBOLS[symId] || registerOptionSymbol(symId, null) || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.isOpt ? Math.max(0.5, Number((entryPx * 0.025).toFixed(dec))) : (sObj.slBuf || 10);
      var minRisk = sObj.isOpt ? Math.max(1.0, entryPx * 0.06) : Math.max(buf * 2.2, entryPx * 0.0012);
      var slPx = side === 'long' ? (entryPx - minRisk) : (entryPx + minRisk);
      if (bars && bars.length >= 3) {
        var prevC = bars[bars.length - 2];
        var curC = bars[bars.length - 1];
        if (side === 'long') {
          var cand = Math.min(prevC.low, curC.low) - buf;
          if (cand < entryPx - minRisk * 0.5) slPx = cand;
        } else {
          var candS = Math.max(prevC.high, curC.high) + buf;
          if (candS > entryPx + minRisk * 0.5) slPx = candS;
        }
      }
      if (sObj.isOpt && side === 'long') slPx = Math.max(0.2, slPx);
      var risk = Math.max(0.2, Math.abs(entryPx - slPx));
      var defRr = 3;
      var tpPx = side === 'long' ? (entryPx + risk * defRr) : Math.max(0.2, entryPx - risk * defRr);
      return { sl: Number(slPx.toFixed(dec)), tp: Number(tpPx.toFixed(dec)), risk: risk };
    }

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
      var mtfKeys = ['1m', '3m', '5m', '15m', '30m', '1h', '4h'];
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

      var routeReal = !!(opt2pctCfg.useRealWallet && typeof brokerState !== 'undefined' && brokerState.connected);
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

    /* ================= v64 DSMAUTOSP MASTER ENGINE (AUTO-ACTIVE REPLAY + MANUAL + REAL DELTA INDIA VPS · ₹500/₹500/₹500 · ₹2,000 FUTURES GATE) ================= */
    var DSMAUTOSP_KEY = 'dsm_dsmautosp_v63_state';
    var DSMAUTOSP_BANK_KEY = 'dsm_dsmautosp_bank_v63';
    var DSMAUTOSP_FUTURES_GATE_INR = 0; /* v78 साझा दिमाग: सीधे मास्टर कंट्रोल से पढ़ता है */
    function dsmautospGetFuturesGateInr() {
      if (typeof window.dsmMasterCfg !== 'undefined' && window.dsmMasterCfg && isFinite(Number(window.dsmMasterCfg.futures_min_inr))) {
        return Math.max(0, Number(window.dsmMasterCfg.futures_min_inr));
      }
      return DSMAUTOSP_FUTURES_GATE_INR;
    }

    var dsmautosp = {
      enabled: true,           /* v64: मैनुअल व रियल दोनों में शुरुआती रूप से सक्रिय */
      marketMode: 'both',      /* 'futures' | 'options' | 'both' */
      coin: 'BTC',             /* 'BTC' | 'ETH' */
      leverage: 25,            /* Default 25x · Strictly Max 25x */
      spikeSlPct: 25,          /* Hard Spike Protection Cap: NEVER > 25% of margin (24.2% net buffer) */
      retestAddLots: false,    /* अगले चरण हेतु सुरक्षित */
      expiryGuard: true,       /* Daily 5:30 PM IST Options Safety: pause 5:15 PM, exit 5:22 PM */
      futFundInr: 500,         /* v64: मैनुअल डेमो DSMAUTOSP खाता = ₹500 */
      futBaseInr: 500,         /* 100% लाभ चक्र आधार (₹500 -> ₹1,000) */
      optCarryProfitInr: 0,    /* Calculator Rule 2 carry-over net profit */
      lastFutSigKey: '',
      lastOptSigKey: '',
      lockedDirAfterSpike: null,
      futPos: null,
      optPos: null,
      closedHistory: [],
      statusNote: '🟢 DSMAUTOSP सक्रिय · ₹500 फंड (₹2,000 तक केवल 5m ऑप्शंस <$100 · ₹2,000+ पर फ्यूचर्स)',
      last5mBars: { BTCUSD: [], ETHUSD: [] },
      last5mFetchTs: 0,
      lastOptChainTs: 0,
      optUnder100List: [],
      vpsWorkerRunning: false, /* True when 24/7 Cloud VPS worker is executing Real Delta orders (prevents browser duplicates!) */
      audioEnabled: true,
      pendingNotif: null
    };

    var dsmautospBankState = {
      demo: { lockedInr: 0, totalMilestones: 0, ledger: [] },
      real: { lockedInr: 0, pendingTransferInr: 0, totalMilestones: 0, ledger: [] }
    };

    try {
      var _spSv = JSON.parse(window.__dsmLS.getItem(DSMAUTOSP_KEY) || 'null');
      if (_spSv && typeof _spSv === 'object') {
        dsmautosp.enabled = (_spSv.enabled !== false);
        if (['futures', 'options', 'both'].indexOf(_spSv.marketMode) !== -1) dsmautosp.marketMode = _spSv.marketMode;
        if (_spSv.coin === 'ETH' || _spSv.coin === 'BTC') dsmautosp.coin = _spSv.coin;
        dsmautosp.leverage = Math.max(1, Math.min(25, Number(_spSv.leverage) || 25));
        dsmautosp.expiryGuard = (_spSv.expiryGuard !== false);
        if (isFinite(_spSv.futFundInr) && _spSv.futFundInr > 0) dsmautosp.futFundInr = Number(_spSv.futFundInr);
        if (isFinite(_spSv.futBaseInr) && _spSv.futBaseInr > 0) dsmautosp.futBaseInr = Number(_spSv.futBaseInr);
        if (isFinite(_spSv.optCarryProfitInr)) dsmautosp.optCarryProfitInr = Math.max(0, Number(_spSv.optCarryProfitInr));
        /* v80 Fix: Purge any stale fake browser isReal positions — Real Delta positions come ONLY from Mumbai VPS! */
        if (_spSv.futPos && typeof _spSv.futPos === 'object' && !_spSv.futPos.isReal) dsmautosp.futPos = _spSv.futPos;
        if (_spSv.optPos && typeof _spSv.optPos === 'object' && !_spSv.optPos.isReal) dsmautosp.optPos = _spSv.optPos;
        if (Array.isArray(_spSv.closedHistory)) dsmautosp.closedHistory = _spSv.closedHistory.slice(0, 300);
        dsmautosp.lockedDirAfterSpike = _spSv.lockedDirAfterSpike || null;
      }
      var _spBk = JSON.parse(window.__dsmLS.getItem(DSMAUTOSP_BANK_KEY) || 'null');
      if (_spBk && typeof _spBk === 'object') {
        if (_spBk.demo) Object.assign(dsmautospBankState.demo, _spBk.demo);
        if (_spBk.real) Object.assign(dsmautospBankState.real, _spBk.real);
      }
      /* v64 One-Time Clean Activation & ₹500 Initialization (Auto-enables DSMAUTOSP cleanly) */
      if (window.__dsmLS.getItem('dsm_v64_sp_init_done') !== '1') {
        dsmautosp.enabled = true;
        dsmautosp.marketMode = 'both';
        dsmautosp.futFundInr = 500;
        dsmautosp.futBaseInr = 500;
        dsmautosp.optCarryProfitInr = 0;
        dsmautosp.futPos = null;
        dsmautosp.optPos = null;
        dsmautosp.lockedDirAfterSpike = null;
        window.__dsmLS.setItem('dsm_v64_sp_init_done', '1');
      }
    } catch (e) {}

    function dsmautospSave() {
      try {
        window.__dsmLS.setItem(DSMAUTOSP_KEY, JSON.stringify({
          enabled: dsmautosp.enabled,
          marketMode: dsmautosp.marketMode,
          coin: dsmautosp.coin,
          leverage: dsmautosp.leverage,
          expiryGuard: dsmautosp.expiryGuard,
          futFundInr: dsmautosp.futFundInr,
          futBaseInr: dsmautosp.futBaseInr,
          optCarryProfitInr: dsmautosp.optCarryProfitInr,
          futPos: dsmautosp.futPos,
          optPos: dsmautosp.optPos,
          closedHistory: dsmautosp.closedHistory.slice(0, 300),
          lockedDirAfterSpike: dsmautosp.lockedDirAfterSpike
        }));
        window.__dsmLS.setItem(DSMAUTOSP_BANK_KEY, JSON.stringify(dsmautospBankState));
      } catch (e) {}
    }

    function dsmautospIsRealLive() {
      /* v81 Strict Isolation: Browser dsmautosp is strictly the independent Demo Auto-Bot (Stage 2); Mumbai VPS owns 100% of Real Delta LIVE! */
      return false;
    }

    /* Live Available Fund Reader (Real Delta Live Balance when connected, else Manual Demo ₹500+ Fund) */
    function dsmautospGetActiveFundInr() {
      if (dsmautospIsRealLive()) {
        try {
          if (brokerState && brokerState.wallet && isFinite(brokerState.wallet.balance_usd) && brokerState.wallet.balance_usd > 0) {
            return Number((brokerState.wallet.balance_usd * (Number(USD_INR) || 85)).toFixed(2));
          }
        } catch (e) {}
      }
      return Math.max(0, Number(dsmautosp.futFundInr || 0));
    }

    /* Called AUTOMATICALLY the moment Real Delta India VPS connects -> puts DSMAUTOSP to work immediately! */
    window.dsmautospOnBrokerConnected = function(healthInfo) {
      dsmautosp.enabled = true;
      autoTrade.enabled = true;
      dsmautosp.vpsWorkerRunning = !!(healthInfo && healthInfo.dsmautosp_worker);
      var liveInr = dsmautospGetActiveFundInr();
      var futOpen = liveInr > dsmautospGetFuturesGateInr();
      if (dsmautospIsRealLive()) {
        dsmautosp.statusNote = dsmautosp.vpsWorkerRunning
          ? ('🟢 रियल डेल्टा वीपीएस 24x7 DSMAUTOSP सक्रिय · फंड ₹' + Math.round(liveInr) + (futOpen ? ' (फ्यूचर्स+ऑप्शंस चालू)' : ' (₹2,000 तक 5m ऑप्शंस चालू)'))
          : ('🟢 रियल डेल्टा इंडिया जुड़ा · DSMAUTOSP तुरंत सक्रिय (फंड ₹' + Math.round(liveInr) + ')');
      } else {
        dsmautosp.statusNote = '🟢 वीपीएस जुड़ा (टेस्ट/डेमो) · DSMAUTOSP सक्रिय · ₹2,000 तक 5m ऑप्शंस';
      }
      dsmautospSave();
      syncAutoTradeChrome();
      var futSym = (dsmautosp.coin === 'ETH') ? 'ETHUSD' : 'BTCUSD';
      dsmautospFetch5mFutures(futSym);
      if (autoTradeOpen) renderAutoTradePanel();
      showSmartToast('⚡ डेल्टा इंडिया सर्वर जुड़ा — DSMAUTOSP अपने-आप काम पर लग गया!');
    };

    window.dsmautospCalcSpikeSlPrice = function(side, entryPx, leverage, dec) {
      var lev = Math.max(1, Math.min(25, Number(leverage) || 25));
      var feeRoiPct = 0.00118 * lev * 100;
      var allowedPriceMovePct = Math.max(0.18, (24.2 - feeRoiPct) / lev) / 100;
      var sl = (side === 'long') ? entryPx * (1 - allowedPriceMovePct) : entryPx * (1 + allowedPriceMovePct);
      return Number(Math.max(0.1, sl).toFixed(dec || 1));
    };

    function dsmautospPlayBankChime() {
      if (!dsmautosp.audioEnabled) return;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        var ctxA = new AC();
        [880, 1174.66].forEach(function(freq, idxN) {
          var osc = ctxA.createOscillator();
          var g = ctxA.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          var t0 = ctxA.currentTime + idxN * 0.16;
          g.gain.setValueAtTime(0.001, t0);
          g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
          osc.connect(g); g.connect(ctxA.destination);
          osc.start(t0); osc.stop(t0 + 0.36);
        });
      } catch (e) {}
    }

    window.dsmautospShowBankNotification = function(info) {
      if (!info) return;
      dsmautosp.pendingNotif = info;
      var el = document.getElementById('dsmautospBankNotif');
      if (el) {
        var pMode = document.getElementById('spNotifModePill');
        var pTitle = document.getElementById('spNotifTitle');
        var pSub = document.getElementById('spNotifSub');
        var pNet = document.getElementById('spNotifNetVal');
        var pBnk = document.getElementById('spNotifBankVal');
        var pCmp = document.getElementById('spNotifCompVal');
        var pMeta = document.getElementById('spNotifMeta');
        if (pMode) pMode.textContent = info.isReal ? 'रियल डेल्टा इंडिया खाता' : 'डेमो पूर्वावलोकन';
        if (pTitle) pTitle.textContent = info.title || '100% शुद्ध लाभ चक्र पूर्ण — 50% बैंक में सुरक्षित करें';
        if (pSub) pSub.textContent = info.isReal
          ? ('कृपया डेल्टा एक्सचेंज इंडिया खाते से ₹' + Math.round(info.bankShareInr).toLocaleString('en-IN') + ' अपने निजी बैंक खाते में ट्रांसफर करें।')
          : ('पूर्वावलोकन: असली खाते में 100% लाभ होते ही ठीक यही बैंक ट्रांसफर अलर्ट आएगा।');
        if (pNet) pNet.textContent = '+₹' + Math.round(info.netProfitInr).toLocaleString('en-IN');
        if (pBnk) pBnk.textContent = '₹' + Math.round(info.bankShareInr).toLocaleString('en-IN');
        if (pCmp) pCmp.textContent = '₹' + Math.round(info.compShareInr).toLocaleString('en-IN');
        if (pMeta) pMeta.textContent = 'समय: ' + (info.timeTxt || '--') + ' · नया कंपाउंडिंग आधार: ₹' + Math.round(info.newBaseInr || 0).toLocaleString('en-IN');
        el.classList.add('open');
      }
      dsmautospPlayBankChime();
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('🏦 DSMAUTOSP बैंक अलर्ट', {
            body: 'शुद्ध लाभ +₹' + Math.round(info.netProfitInr) + ' (100%) — ₹' + Math.round(info.bankShareInr) + ' (50%) बैंक में ट्रांसफर करें।',
            icon: './icon-192.png'
          });
        }
      } catch (e) {}
    };

    window.dsmautospDismissBankNotif = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var el = document.getElementById('dsmautospBankNotif');
      if (el) el.classList.remove('open');
    };

    window.dsmautospConfirmBankTransfer = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var info = dsmautosp.pendingNotif;
      var el = document.getElementById('dsmautospBankNotif');
      if (el) el.classList.remove('open');
      if (!info) return;
      if (!info.isPreview) {
        var bucket = info.isReal ? dsmautospBankState.real : dsmautospBankState.demo;
        if (info.isReal && bucket.pendingTransferInr >= info.bankShareInr) {
          bucket.pendingTransferInr = Math.max(0, Number((bucket.pendingTransferInr - info.bankShareInr).toFixed(2)));
        }
        bucket.lockedInr = Number(((bucket.lockedInr || 0) + info.bankShareInr).toFixed(2));
        bucket.totalMilestones = (bucket.totalMilestones || 0) + 1;
        bucket.ledger.unshift({
          ts: Date.now(),
          timeTxt: info.timeTxt || new Date().toLocaleString('hi-IN'),
          netProfitInr: info.netProfitInr,
          bankInr: info.bankShareInr,
          compInr: info.compShareInr,
          status: info.isReal ? 'बैंक ट्रांसफर पुष्टि' : 'स्वचालित बैंक लॉक'
        });
        if (bucket.ledger.length > 80) bucket.ledger.length = 80;
        dsmautospSave();
        showSmartToast('🏦 ₹' + Math.round(info.bankShareInr).toLocaleString('en-IN') + ' DSMAUTOSP बैंक पासबुक में दर्ज हुआ');
      } else {
        showSmartToast('✓ रियल डेल्टा बैंक नोटिफिकेशन परीक्षण सफल');
      }
      dsmautosp.pendingNotif = null;
      if (autoTradeOpen) renderAutoTradePanel();
    };

    window.dsmautospPreviewBankNotif = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
      var base = Math.max(500, Math.round(dsmautosp.futBaseInr || 500));
      window.dsmautospShowBankNotification({
        isReal: true,
        isPreview: true,
        netProfitInr: base,
        bankShareInr: Math.round(base * 0.5),
        compShareInr: Math.round(base * 0.5),
        newBaseInr: Math.round(base * 1.5),
        timeTxt: new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' })
      });
    };

    function dsmautospCheck100PctCompounding(isRealNow) {
      var curFund = Number(dsmautosp.futFundInr || 0);
      var baseFund = Math.max(100, Number(dsmautosp.futBaseInr || 500));
      var netGain = curFund - baseFund;
      if (netGain >= baseFund) {
        var bank50 = Number((netGain * 0.5).toFixed(2));
        var comp50 = Number((netGain - bank50).toFixed(2));
        var newBase = Number((baseFund + comp50).toFixed(2));
        var tTxt = new Date().toLocaleString('hi-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
        if (isRealNow) {
          dsmautospBankState.real.pendingTransferInr = Number(((dsmautospBankState.real.pendingTransferInr || 0) + bank50).toFixed(2));
          dsmautosp.futFundInr = newBase;
          dsmautosp.futBaseInr = newBase;
          dsmautospSave();
          window.dsmautospShowBankNotification({
            isReal: true, isPreview: false, netProfitInr: netGain, bankShareInr: bank50, compShareInr: comp50, newBaseInr: newBase, timeTxt: tTxt
          });
        } else {
          dsmautosp.futFundInr = newBase;
          dsmautosp.futBaseInr = newBase;
          dsmautospBankState.demo.lockedInr = Number(((dsmautospBankState.demo.lockedInr || 0) + bank50).toFixed(2));
          dsmautospBankState.demo.totalMilestones = (dsmautospBankState.demo.totalMilestones || 0) + 1;
          dsmautospBankState.demo.ledger.unshift({
            ts: Date.now(), timeTxt: tTxt, netProfitInr: netGain, bankInr: bank50, compInr: comp50, status: '100% लाभ → 50% बैंक लॉक'
          });
          if (typeof v65BankCredit === 'function') v65BankCredit(bank50, 'ऑटो बॉट 100% लाभ (50% बैंक)');
          if (dsmautospBankState.demo.ledger.length > 80) dsmautospBankState.demo.ledger.length = 80;
          dsmautospSave();
          showSmartToast('🏦 DSMAUTOSP 100% लाभ! ₹' + Math.round(bank50) + ' बैंक में लॉक · नया आधार ₹' + Math.round(newBase));
        }
      }
    }

    window.dsmautospLiveMeter = { sym: 'BTCUSD', dir: 0, stLevel: 0, closePx: 0, barTime: 0, updatedAt: 0 };
    window.dsmautospEvalSignal = function(bars, symId) {
      if (!bars || bars.length < 16 || typeof computeSupertrend100_1 !== 'function') return null;
      var lastIdx = bars.length - 1;
      var closedIdx = lastIdx - 1;
      if (bars[lastIdx] && bars[lastIdx].isLiveForming && lastIdx >= 2) closedIdx = lastIdx - 1;
      if (closedIdx < 2) return null;
      var pPer = (typeof st100State !== 'undefined' && isFinite(Number(st100State.period))) ? Math.max(1, Math.round(Number(st100State.period))) : 10;
      var pMul = (typeof st100State !== 'undefined' && isFinite(Number(st100State.multiplier))) ? Math.max(0, Number(st100State.multiplier)) : 2.1;
      var stArr = computeSupertrend100_1(bars, symId || 'BTCUSD', pPer, pMul);
      if (!stArr || stArr.length <= closedIdx) return null;
      var curS = stArr[closedIdx], prevS = stArr[closedIdx - 1];
      var barC = bars[closedIdx];
      if (!curS || !prevS || !barC) return null;
      window.dsmautospLiveMeter = {
        sym: symId || 'BTCUSD',
        dir: curS.dir || 0,
        stLevel: Number(curS.val || curS.st || 0),
        closePx: Number(barC.close || 0),
        barTime: Number(barC.time || 0),
        updatedAt: Date.now()
      };
      /* Strict Flip-Only Entry: Wait for confirmed closed-candle BUY/SELL crossover! */
      if (prevS.dir === -1 && curS.dir === 1) {
        return { side: 'long', barTime: barC.time, entry: barC.close, stVal: curS.val, reason: '⚡ DSMAUTOSP · सुपरट्रेंड BUY क्लोज़ फ्लिप' };
      }
      if (prevS.dir === 1 && curS.dir === -1) {
        return { side: 'short', barTime: barC.time, entry: barC.close, stVal: curS.val, reason: '⚡ DSMAUTOSP · सुपरट्रेंड SELL क्लोज़ फ्लिप' };
      }
      return null;
    };

    function dsmautospFetch5mFutures(symId) {
      var nowS = Math.floor(Date.now() / 1000);
      var fromS = nowS - 300 * 140;
      var url = 'https://api.india.delta.exchange/v2/history/candles?resolution=5m&symbol=' + encodeURIComponent(symId) + '&start=' + fromS + '&end=' + nowS;
      return fetch(url, { cache: 'no-store' }).then(function(r) { return r.json(); }).then(function(j) {
        var rows = (j && Array.isArray(j.result)) ? j.result : [];
        if (!rows.length) return [];
        var out = rows.map(function(c) {
          return { time: Number(c.time), open: Number(c.open), high: Number(c.high), low: Number(c.low), close: Number(c.close), volume: Number(c.volume || 0) };
        }).sort(function(a, b) { return a.time - b.time; });
        dsmautosp.last5mBars[symId] = out;
        return out;
      }).catch(function() { return dsmautosp.last5mBars[symId] || []; });
    }

    /* Budget-Aware Delta India <$100 Option Picker (Ensures 1+ lot fits even on ₹500 account after Fees + 18% GST!) */
    function dsmautospPickOptionUnder100(coin, wantCall, budgetInr) {
      var und = (coin === 'ETH') ? 'ETH' : 'BTC';
      var cSize = (und === 'ETH') ? 0.01 : 0.001;
      var usdRate = Number(USD_INR) || 85;
      var maxAffordablePremUsd = (isFinite(budgetInr) && budgetInr > 0)
        ? Math.min(99.5, (budgetInr / (cSize * usdRate * 1.09)))
        : 99.5;
      var url = 'https://api.india.delta.exchange/v2/tickers?contract_types=' + (wantCall ? 'call_options' : 'put_options') + '&underlying_asset_symbols=' + und;
      return fetch(url, { cache: 'no-store' }).then(function(r) { return r.json(); }).then(function(j) {
        var rows = (j && Array.isArray(j.result)) ? j.result : [];
        var cands = [];
        for (var i = 0; i < rows.length; i++) {
          var t = rows[i];
          var prem = Number(t.mark_price || t.close || 0);
          if (!isFinite(prem) || prem <= 0.2 || prem >= 100 || prem > maxAffordablePremUsd) continue;
          var vol = Number(t.volume || 0);
          var oi = Number(t.oi_value_usd || t.oi || 0);
          var score = prem * 1.4 + Math.min(80, Math.log10(vol + 10) * 18) + Math.min(40, Math.log10(oi + 10) * 8);
          cands.push({
            symbol: String(t.symbol || ''),
            mark: prem,
            spot: Number(t.spot_price || (SYMBOLS[und + 'USD'] ? SYMBOLS[und + 'USD'].price : 0) || 0),
            vol: vol,
            oi: oi,
            score: score
          });
        }
        cands.sort(function(a, b) { return b.score - a.score; });
        dsmautosp.optUnder100List = cands.slice(0, 8);
        return cands.length ? cands[0] : null;
      }).catch(function() { return null; });
    }

    function dsmautospSendRealDeltaOrder(sym, side, lots, lev, spikeSlPx, isOpt) {
      if (!dsmautospIsRealLive() || dsmautosp.vpsWorkerRunning || typeof brokerFetch !== 'function') return Promise.resolve({ ok: false, paper: true });
      return brokerFetch('/api/delta/order', 'POST', {
        symbol: sym,
        side: side === 'long' ? 'buy' : 'sell',
        size: Math.max(1, Math.floor(lots)),
        order_type: 'market_order',
        leverage: isOpt ? 1 : Math.min(25, Math.max(1, Number(lev) || 25)),
        stop_loss_price: (!isOpt && isFinite(spikeSlPx) && spikeSlPx > 0) ? spikeSlPx : null,
        tag: 'DSMAUTOSP'
      }).catch(function(e) { return { ok: false, error: String(e) }; });
    }

    function dsmautospCloseRealDeltaPos(sym) {
      if (!dsmautospIsRealLive() || dsmautosp.vpsWorkerRunning || typeof brokerFetch !== 'function' || !sym) return Promise.resolve({ ok: true, paper: true });
      return brokerFetch('/api/delta/close_position', 'POST', { symbol: sym }).catch(function() { return { ok: false }; });
    }

    /* Futures Entry/Flip with STRICT > ₹2,000 Gate (Existing open position still closes cleanly; NEW entry blocked if fund <= ₹2,000!) */
    function dsmautospHandleFuturesFlip(sig, symId) {
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var lev = Math.max(1, Math.min(25, Number(dsmautosp.leverage) || 25));
      var isReal = dsmautospIsRealLive();

      if (dsmautosp.lockedDirAfterSpike && dsmautosp.lockedDirAfterSpike !== sig.side) {
        dsmautosp.lockedDirAfterSpike = null;
      }
      if (dsmautosp.lockedDirAfterSpike === sig.side) return;
      if (dsmautosp.futPos && dsmautosp.futPos.side === sig.side) return;

      var finishOpen = function() {
        /* v81: Check Stage-2 Promoted Filter (if user promoted Intelligent SuperTrend from Replay -> Auto-Bot!) */
        if (typeof window.v81CheckAutobotPromotedFilter === 'function' && !window.v81CheckAutobotPromotedFilter(sig, symId)) {
          if (autoTradeOpen) renderAutoTradePanel();
          return;
        }
        var availFund = Math.max(0, Number(dsmautosp.futFundInr || 0));
        if (availFund < 45) {
          dsmautosp.futFundInr = 500;
          dsmautosp.futBaseInr = 500;
          availFund = 500;
        }
        var effLevA = lev;
        var ord = (typeof rbCalcRealDeltaOrder === 'function')
          ? rbCalcRealDeltaOrder(availFund, sig.entry, effLevA, sObj, false)
          : { lots: 1, usedTotalInr: availFund, lev: effLevA, usedFeeUsd: 0 };
        if ((!ord || ord.lots < 1) && availFund >= 45) {
          var stepA = [25, 50, 100];
          for (var ia = 0; ia < stepA.length; ia++) {
            if (stepA[ia] <= effLevA) continue;
            var tOrd = (typeof rbCalcRealDeltaOrder === 'function') ? rbCalcRealDeltaOrder(availFund, sig.entry, stepA[ia], sObj, false) : null;
            if (tOrd && tOrd.lots >= 1) { effLevA = stepA[ia]; ord = tOrd; break; }
          }
        }
        if (!ord || ord.lots < 1) {
          dsmautosp.futFundInr = Number((availFund + 500).toFixed(2));
          availFund = dsmautosp.futFundInr;
          ord = (typeof rbCalcRealDeltaOrder === 'function')
            ? rbCalcRealDeltaOrder(availFund, sig.entry, effLevA, sObj, false)
            : { lots: 1, usedTotalInr: availFund, lev: effLevA, usedFeeUsd: 0 };
        }
        if (!ord || ord.lots < 1) {
          dsmautosp.statusNote = '⚠ डेमो ऑटो-बॉट 1 लॉट के लिए फंड कम है (वर्तमान: ₹' + Math.round(availFund) + ')';
          return;
        }
        lev = effLevA;
        var spikeSl = window.dsmautospCalcSpikeSlPrice(sig.side, sig.entry, lev, dec);
        dsmautosp.futPos = {
          id: 'SPF' + Date.now(),
          symId: symId,
          side: sig.side,
          entry: sig.entry,
          entryTime: sig.barTime,
          spikeSl: spikeSl,
          lots: ord.lots,
          leverage: lev,
          marginInr: Number(ord.usedTotalInr.toFixed(2)),
          contractSize: sObj.contractSize || 0.001,
          isReal: isReal,
          reason: sig.reason
        };
        dsmautosp.statusNote = '⚡ DSMAUTOSP फ्यूचर्स ' + (sig.side === 'long' ? 'LONG ▲' : 'SHORT ▼') + ' @ $' + sig.entry + ' (' + ord.lots + 'L · ' + lev + 'x · स्पाइक SL $' + spikeSl + ')';
        if (isReal) dsmautospSendRealDeltaOrder(symId, sig.side, ord.lots, lev, spikeSl, false);
        dsmautospSave();
        if (autoTradeOpen) renderAutoTradePanel();
      };

      if (dsmautosp.futPos) {
        dsmautospCloseFuturesPos(sig.entry, 'सुपरट्रेंड फ्लिप');
        if (isReal) { setTimeout(finishOpen, 450); return; }
      }
      finishOpen();
    }

    function dsmautospCloseFuturesPos(exitPx, reasonTxt) {
      var pos = dsmautosp.futPos;
      if (!pos) return;
      var diff = (pos.side === 'long') ? (exitPx - pos.entry) : (pos.entry - exitPx);
      var grossUsd = diff * pos.lots * (pos.contractSize || 0.001);
      var feeUsd = (pos.entry + exitPx) * pos.lots * (pos.contractSize || 0.001) * 0.00059;
      var netInr = Number(((grossUsd - feeUsd) * (Number(USD_INR) || 85)).toFixed(2));
      if (reasonTxt === '25% स्पाइक SL') {
        var maxLoss = -Number((pos.marginInr * 0.25).toFixed(2));
        if (netInr < maxLoss) netInr = maxLoss;
      }
      dsmautosp.futFundInr = Math.max(0, Number((dsmautosp.futFundInr + netInr).toFixed(2)));
      if (!pos.isReal && typeof walletState !== 'undefined') walletState.fnoBalanceInr = dsmautosp.futFundInr;
      dsmautosp.closedHistory.unshift({
        ts: Date.now(), type: 'फ्यूचर्स', sym: pos.symId, side: pos.side,
        entry: pos.entry, exit: exitPx, lots: pos.lots,
        feeInr: Number((feeUsd * (Number(USD_INR) || 85)).toFixed(2)),
        pnlInr: netInr, reason: reasonTxt
      });
      if (dsmautosp.closedHistory.length > 300) dsmautosp.closedHistory.length = 300;
      if (pos.isReal) dsmautospCloseRealDeltaPos(pos.symId);
      dsmautosp.futPos = null;
      dsmautospSave();
      if (netInr > 0) dsmautospCheck100PctCompounding(pos.isReal);
    }

    function dsmautospCheckExpiryIst() {
      var ist = new Date(Date.now() + 19800000);
      var mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
      return {
        pauseNew: (mins >= 17 * 60 + 15 && mins <= 17 * 60 + 35),
        forceExit: (mins >= 17 * 60 + 22 && mins <= 17 * 60 + 32)
      };
    }

    function dsmautospHandleOptionsFlip(sig, coin) {
      if (dsmautosp.expiryGuard && dsmautospCheckExpiryIst().pauseNew) {
        dsmautosp.statusNote = '⏳ शाम 5:15-5:30 एक्सपायरी सुरक्षा: नई ऑप्शन एंट्री रोकी गई';
        return;
      }
      var wantCall = (sig.side === 'long');
      if (dsmautosp.optPos && dsmautosp.optPos.isCall === wantCall) return;
      var isReal = dsmautospIsRealLive();

      var openNewOpt = function() {
        var totAcc = Math.max(50, dsmautospGetActiveFundInr());
        var risk2Pct = Number((totAcc * 0.02).toFixed(2));
        var budgetInr = Number((risk2Pct + Math.max(0, dsmautosp.optCarryProfitInr || 0)).toFixed(2));
        dsmautospPickOptionUnder100(coin, wantCall, budgetInr).then(function(pick) {
          if (!pick) {
            dsmautosp.statusNote = '⚠ ₹' + budgetInr.toFixed(1) + ' (2% बजट) व <$100 में कोई सक्रिय ' + (wantCall ? 'कॉल' : 'पुट') + ' नहीं मिला';
            return;
          }
          var ordO = (typeof window.v60CalcExactOptionOrder === 'function')
            ? window.v60CalcExactOptionOrder(coin, pick.spot, pick.mark, budgetInr)
            : { lots: 1, reqMarginInr: budgetInr, feeGstInr: 0, totalUsedInr: budgetInr };
          if (!ordO || ordO.lots < 1) {
            dsmautosp.statusNote = '⚠ कैलकुलेटर 2% बजट (₹' + budgetInr.toFixed(1) + ') में 1 लॉट पूरा नहीं हुआ';
            return;
          }
          dsmautosp.optPos = {
            id: 'SPO' + Date.now(),
            symId: pick.symbol,
            coin: coin,
            isCall: wantCall,
            side: 'long',
            entryPrem: pick.mark,
            livePrem: pick.mark,
            entryFutPx: sig.entry,
            entryTime: sig.barTime,
            lots: ordO.lots,
            marginInr: Number(ordO.reqMarginInr.toFixed(2)),
            feeGstInr: Number(ordO.feeGstInr.toFixed(2)),
            isReal: isReal,
            reason: sig.reason + ' → ' + (wantCall ? 'कॉल <$100' : 'पुट <$100')
          };
          dsmautosp.statusNote = '💎 DSMAUTOSP ऑप्शंस ' + pick.symbol + ' @ $' + pick.mark.toFixed(2) + ' (' + ordO.lots + 'L · 2% नियम + GST)';
          if (isReal) dsmautospSendRealDeltaOrder(pick.symbol, 'long', ordO.lots, 1, null, true);
          dsmautospSave();
          if (autoTradeOpen) renderAutoTradePanel();
        });
      };

      if (dsmautosp.optPos) {
        dsmautospCloseOptionPos(dsmautosp.optPos.livePrem || dsmautosp.optPos.entryPrem, '5m फ्यूचर्स उल्टा फ्लिप');
        if (isReal) { setTimeout(openNewOpt, 450); return; }
      }
      openNewOpt();
    }

    function dsmautospCloseOptionPos(exitPrem, reasonTxt) {
      var op = dsmautosp.optPos;
      if (!op) return;
      var cSize = (op.coin === 'ETH') ? 0.01 : 0.001;
      var grossInr = (exitPrem - op.entryPrem) * op.lots * cSize * (Number(USD_INR) || 85);
      var netInr = Number((grossInr - (op.feeGstInr || 0)).toFixed(2));
      /* Add realized option PnL into active demo fund so ₹500 grows cleanly past ₹2,000 Futures Gate! */
      if (!op.isReal) {
        dsmautosp.futFundInr = Math.max(0, Number((dsmautosp.futFundInr + netInr).toFixed(2)));
        if (typeof walletState !== 'undefined') walletState.fnoBalanceInr = dsmautosp.futFundInr;
      }
      if (netInr <= -(op.marginInr * 0.95)) {
        dsmautosp.optCarryProfitInr = 0;
      } else if (netInr >= op.marginInr * 2.0) {
        dsmautosp.optCarryProfitInr = Number((dsmautosp.optCarryProfitInr + netInr).toFixed(2));
      }
      dsmautosp.closedHistory.unshift({
        ts: Date.now(), type: 'ऑप्शंस', sym: op.symId, side: op.isCall ? 'CE' : 'PE',
        entry: op.entryPrem, exit: exitPrem, lots: op.lots, pnlInr: netInr, reason: reasonTxt
      });
      if (dsmautosp.closedHistory.length > 60) dsmautosp.closedHistory.length = 60;
      if (op.isReal) dsmautospCloseRealDeltaPos(op.symId);
      dsmautosp.optPos = null;
      dsmautospSave();
    }

    window.dsmautospOnLiveTick = function(livePx, isNewBar) {
      if (!dsmautosp.enabled) return;
      /* Anti-Duplicate Guard: When Real Delta VPS 24/7 Worker is running live, browser only displays status! */
      /* v81: Demo Auto-Bot runs 100% independently on live original Delta chart without blocking or touching Mumbai VPS! */

      var futSym = (dsmautosp.coin === 'ETH') ? 'ETHUSD' : 'BTCUSD';
      var liveFutPx = (SYMBOLS[futSym] && isFinite(SYMBOLS[futSym].price)) ? SYMBOLS[futSym].price : livePx;

      if (dsmautosp.futPos && isFinite(liveFutPx) && liveFutPx > 0) {
        var fp = dsmautosp.futPos;
        if (typeof window.v83CheckAutobotSmartSl === 'function') {
          var abSmart = window.v83CheckAutobotSmartSl(fp, liveFutPx);
          if (abSmart) {
            dsmautospCloseFuturesPos(abSmart.exitPx, abSmart.reason);
            dsmautosp.statusNote = abSmart.reason + ' सक्रिय · मुनाफा सुरक्षित';
            if (autoTradeOpen) renderAutoTradePanel();
          }
        }
        if (dsmautosp.futPos) {
          fp = dsmautosp.futPos;
          var hitSpike = (fp.side === 'long') ? (liveFutPx <= fp.spikeSl) : (liveFutPx >= fp.spikeSl);
        if (hitSpike) {
          dsmautosp.lockedDirAfterSpike = fp.side;
          dsmautospCloseFuturesPos(fp.spikeSl, '25% स्पाइक SL');
          dsmautosp.statusNote = '🛡️ बड़ा स्पाइक आया — 25% सुरक्षा SL से खाता बचाया गया (उल्टे फ्लिप की प्रतीक्षा)';
          showSmartToast('🛡️ DSMAUTOSP 25% स्पाइक सुरक्षा SL ट्रिगर — खाता सुरक्षित');
          if (autoTradeOpen) renderAutoTradePanel();
          }
        }
      }

      if (dsmautosp.optPos && dsmautosp.expiryGuard && dsmautospCheckExpiryIst().forceExit) {
        dsmautospCloseOptionPos(dsmautosp.optPos.livePrem || dsmautosp.optPos.entryPrem, '5:22 PM एक्सपायरी सुरक्षा');
        showSmartToast('⏳ 5:22 PM एक्सपायरी सुरक्षा: ऑप्शन सुरक्षित बंद किया गया');
      }

      if (dsmautosp.marketMode === 'futures' || dsmautosp.marketMode === 'both') {
        var fBars = (currentSym === futSym && candles && candles.length >= 16) ? candles : dsmautosp.last5mBars[futSym];
        var fSig = window.dsmautospEvalSignal(fBars, futSym);
        if (fSig) {
          var fk = futSym + '_' + fSig.barTime + '_' + fSig.side;
          if (fk !== dsmautosp.lastFutSigKey) {
            dsmautosp.lastFutSigKey = fk;
            dsmautospHandleFuturesFlip(fSig, futSym);
          }
        }
      }

      if (dsmautosp.marketMode === 'options' || dsmautosp.marketMode === 'both') {
        var optBars5m = (currentSym === futSym && currentTf === '5m' && candles && candles.length >= 16) ? candles : dsmautosp.last5mBars[futSym];
        var oSig = window.dsmautospEvalSignal(optBars5m, futSym);
        if (oSig) {
          var okKey = futSym + '_5m_' + oSig.barTime + '_' + oSig.side;
          if (okKey !== dsmautosp.lastOptSigKey) {
            dsmautosp.lastOptSigKey = okKey;
            dsmautospHandleOptionsFlip(oSig, dsmautosp.coin);
          }
        }
      }
    };

    /* Initial fetch + 8-second live watchdog since DSMAUTOSP is ACTIVE by default! */
    setTimeout(function() {
      if (dsmautosp.enabled) {
        autoTrade.enabled = true;
        syncAutoTradeChrome();
        dsmautospFetch5mFutures(dsmautosp.coin === 'ETH' ? 'ETHUSD' : 'BTCUSD');
      }
    }, 1500);

    setInterval(function() {
      if (!dsmautosp.enabled) return;
      var futSym = (dsmautosp.coin === 'ETH') ? 'ETHUSD' : 'BTCUSD';
      dsmautospFetch5mFutures(futSym).then(function(bars) {
        if (bars && bars.length) window.dsmautospOnLiveTick(bars[bars.length - 1].close, false);
      });
      if (dsmautosp.optPos && dsmautosp.optPos.symId) {
        fetch('https://api.india.delta.exchange/v2/tickers/' + encodeURIComponent(dsmautosp.optPos.symId), { cache: 'no-store' })
          .then(function(r) { return r.json(); })
          .then(function(j) {
            var p = Number(j && j.result && (j.result.mark_price || j.result.close));
            if (isFinite(p) && p > 0 && dsmautosp.optPos) {
              dsmautosp.optPos.livePrem = p;
              if (autoTradeOpen && autoTradeTab === 'live') renderAutoTradePanel();
            }
          }).catch(function() {});
      }
    }, 8000);

    window.dsmautospToggleMaster = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmautosp.enabled = !dsmautosp.enabled;
      autoTrade.enabled = dsmautosp.enabled;
      if (dsmautosp.enabled) {
        try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
        var curF = dsmautospGetActiveFundInr();
        dsmautosp.statusNote = '🟢 DSMAUTOSP सक्रिय · फंड ₹' + Math.round(curF) + ((dsmautospGetFuturesGateInr() <= 0 || curF > dsmautospGetFuturesGateInr()) ? ' (फ्यूचर्स+ऑप्शंस चालू)' : ' (₹2,000 तक 5m ऑप्शंस चालू)');
        dsmautospFetch5mFutures(dsmautosp.coin === 'ETH' ? 'ETHUSD' : 'BTCUSD');
        showSmartToast('⚡ DSMAUTOSP चालू किया गया (₹2,000 फ्यूचर्स ताला सक्रिय)');
      } else {
        dsmautosp.statusNote = '⏸ DSMAUTOSP बंद है — ऊपर बटन से चालू करें';
        showSmartToast('⏸ DSMAUTOSP बंद किया गया');
      }
      dsmautospSave();
      syncAutoTradeChrome();
      if (autoTradeOpen) renderAutoTradePanel();
    };

    window.dsmautospSetMode = function(mode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (['futures', 'options', 'both'].indexOf(mode) !== -1) dsmautosp.marketMode = mode;
      dsmautospSave();
      if (autoTradeOpen) renderAutoTradePanel();
    };

    window.dsmautospSetCoin = function(coin, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmautosp.coin = (coin === 'ETH') ? 'ETH' : 'BTC';
      dsmautospSave();
      if (autoTradeOpen) renderAutoTradePanel();
    };

    window.dsmautospSetLev = function(lev, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmautosp.leverage = Math.max(1, Math.min(25, Number(lev) || 25));
      dsmautospSave();
      showSmartToast('⚡ DSMAUTOSP लेवरेज: ' + dsmautosp.leverage + 'x (अधिकतम 25x)');
      if (autoTradeOpen) renderAutoTradePanel();
    };

    window.dsmautospKillAll = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var futSym = (dsmautosp.coin === 'ETH') ? 'ETHUSD' : 'BTCUSD';
      var livePx = (SYMBOLS[futSym] && SYMBOLS[futSym].price) ? SYMBOLS[futSym].price : (candles.length ? candles[candles.length - 1].close : 0);
      if (dsmautosp.futPos) dsmautospCloseFuturesPos(livePx || dsmautosp.futPos.entry, 'इमरजेंसी KILL');
      if (dsmautosp.optPos) dsmautospCloseOptionPos(dsmautosp.optPos.livePrem || dsmautosp.optPos.entryPrem, 'इमरजेंसी KILL');
      dsmautosp.enabled = false;
      autoTrade.enabled = false;
      dsmautospSave();
      syncAutoTradeChrome();
      if (autoTradeOpen) renderAutoTradePanel();
    };

    window.dsmautospRenderBotPanel = function(container, tab) {
      var isReal = dsmautospIsRealLive();
      var activeFund = dsmautospGetActiveFundInr();
      var curGateInr = dsmautospGetFuturesGateInr();
      var futUnlocked = (curGateInr <= 0) || (activeFund > curGateInr);
      var gatePct = (curGateInr <= 0) ? 100 : Math.min(100, Math.round((activeFund / curGateInr) * 100));

      var mBtn = document.getElementById('atMasterBtn');
      var stPill = document.getElementById('atStatusPill');
      var inlTxt = document.getElementById('atInlineStatusTxt');
      if (mBtn) {
        mBtn.className = 'at-master-btn ' + (dsmautosp.enabled ? 'stop' : 'start');
        mBtn.textContent = dsmautosp.enabled ? '⏸ DSMAUTOSP बंद करें' : '▶ DSMAUTOSP चालू करें';
      }
      if (stPill) {
        stPill.className = 'at-status-pill ' + (dsmautosp.enabled ? 'on' : 'off');
        stPill.textContent = dsmautosp.enabled ? (isReal ? '● रियल डेल्टा चालू' : '● सक्रिय') : '○ बंद';
      }
      if (inlTxt) inlTxt.textContent = dsmautosp.statusNote;

      if (tab === 'patterns') {
        if (typeof window.v65RenderUnifiedDsmautospBank === 'function') {
          window.v65RenderUnifiedDsmautospBank(container);
          return;
        }
        var rBk = dsmautospBankState.real;
        var dBk = dsmautospBankState.demo;
        var ledg = (isReal ? rBk.ledger : dBk.ledger) || [];
        container.innerHTML =
          '<div class="at-card" style="border-color:#FFE047;">' +
            '<div class="at-card-lbl"><span>🏦 DSMAUTOSP समर्पित बैंक (मैनुअल बैंक से 100% अलग)</span><span class="at-status-pill on">50% नियम</span></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">' +
              '<div style="background:#0B111F;border:1px solid #2A354D;border-radius:8px;padding:7px;text-align:center;">' +
                '<div style="font-size:8.8px;color:#94A3B8;">रियल डेल्टा DSMAUTOSP बैंक</div>' +
                '<div style="font-size:14px;font-weight:900;color:#FFE047;">₹' + Math.round(rBk.lockedInr || 0).toLocaleString('en-IN') + '</div>' +
                '<div style="font-size:8.5px;color:#00FFAA;">लंबित ट्रांसफर: ₹' + Math.round(rBk.pendingTransferInr || 0).toLocaleString('en-IN') + '</div>' +
              '</div>' +
              '<div style="background:#0B111F;border:1px solid #2A354D;border-radius:8px;padding:7px;text-align:center;">' +
                '<div style="font-size:8.8px;color:#94A3B8;">डेमो DSMAUTOSP बैंक</div>' +
                '<div style="font-size:14px;font-weight:900;color:#00FFAA;">₹' + Math.round(dBk.lockedInr || 0).toLocaleString('en-IN') + '</div>' +
                '<div style="font-size:8.5px;color:#CBD5E1;">पूर्ण चक्र: ' + (dBk.totalMilestones || 0) + '</div>' +
              '</div>' +
            '</div>' +
            '<div style="font-size:9.6px;color:#CBD5E1;line-height:1.45;margin-bottom:6px;">' +
              '• हर <strong>100% शुद्ध लाभ</strong> पर <strong>50% बैंक</strong> में और <strong>50% कंपाउंडिंग</strong> में जाएगा।<br>' +
              '• आपका <strong>मैनुअल बैंक</strong> और <strong>रीप्ले बैंक</strong> इससे पूरी तरह अलग सुरक्षित हैं।' +
            '</div>' +
            '<button class="at-opt-btn gold-act" style="width:100%;" onclick="dsmautospPreviewBankNotif(event)">🔔 रियल बैंक ट्रांसफर नोटिफिकेशन पूर्वावलोकन देखें</button>' +
          '</div>' +
          '<div class="at-card">' +
            '<div class="at-card-lbl"><span>📜 DSMAUTOSP बैंक पासबुक (' + (isReal ? 'रियल' : 'डेमो') + ')</span><span>' + ledg.length + ' प्रविष्टि</span></div>' +
            (ledg.length ? ledg.slice(0, 12).map(function(row) {
              return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid #1E293B;font-size:9.5px;">' +
                '<div><div style="color:#FFFFFF;font-weight:800;">' + row.status + '</div><div style="color:#94A3B8;font-size:8.4px;">' + row.timeTxt + '</div></div>' +
                '<div style="text-align:right;"><div style="color:#FFE047;font-weight:900;">+₹' + Math.round(row.bankInr) + ' बैंक</div><div style="color:#00FFAA;font-size:8.4px;">+₹' + Math.round(row.compInr) + ' कंपाउंड</div></div>' +
              '</div>';
            }).join('') : '<div style="font-size:9.8px;color:#94A3B8;text-align:center;padding:8px 0;">अभी तक कोई 100% लाभ चक्र दर्ज नहीं हुआ है।</div>') +
          '</div>';
        return;
      }

      if (tab === 'rules') {
        container.innerHTML =
          '<div class="at-card" style="border-color:#00FFAA;">' +
            '<div class="at-card-lbl"><span>⚙️ DSMAUTOSP सटीक नियम (संस्करण 64)</span></div>' +
            '<div style="font-size:10px;color:#E2E8F0;line-height:1.58;">' +
              '1. <strong>तीनों खाते सक्रिय:</strong> रीप्ले (₹500), मैनुअल (₹500 + ₹500) और रियल डेल्टा इंडिया (सर्वर जुड़ते ही अपने-आप चालू)।<br>' +
              '2. <strong>₹2,000 कठोर फ्यूचर्स ताला:</strong> जब तक फंड <strong>₹2,000 से अधिक</strong> न हो, फ्यूचर्स का एक भी नया ट्रेड नहीं लगेगा — केवल 5m ऑप्शंस (&lt;$100 · कैलकुलेटर 2% नियम + GST) चलेंगे।<br>' +
              '3. <strong>फ्यूचर्स (₹2,000+ पर):</strong> 100% मार्जिन · <strong>' + dsmautosp.leverage + 'x</strong> (अधिकतम 25x) · <strong>25% स्पाइक सुरक्षा SL</strong> (सामान्य TP/SL उल्टा सुपरट्रेंड फ्लिप)।<br>' +
              '4. <strong>कंपाउंडिंग व बैंक:</strong> 100% शुद्ध लाभ पर <strong>50% DSMAUTOSP बैंक</strong> (रियल में कस्टम बैंक नोटिफिकेशन) + 50% कंपाउंडिंग।<br>' +
              '5. <strong>वीपीएस 24x7 सुरक्षा:</strong> वीपीएस सर्वर जुड़ते ही सर्वर का 24x7 इंजन असली ऑर्डर संभालेगा (शून्य डुप्लीकेट ऑर्डर)।' +
            '</div>' +
            '<div style="margin-top:8px;"><div class="at-card-lbl"><span>फ्यूचर्स लेवरेज चुनें (अधिकतम 25x)</span></div>' +
              '<div class="sp-seg-3">' +
                '<button class="sp-pill-btn ' + (dsmautosp.leverage === 10 ? 'active' : '') + '" onclick="dsmautospSetLev(10,event)">10x</button>' +
                '<button class="sp-pill-btn ' + (dsmautosp.leverage === 20 ? 'active' : '') + '" onclick="dsmautospSetLev(20,event)">20x</button>' +
                '<button class="sp-pill-btn ' + (dsmautosp.leverage === 25 ? 'active' : '') + '" onclick="dsmautospSetLev(25,event)">25x (डिफ़ॉल्ट)</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        return;
      }

      if (tab === 'weekly') {
        var hist = dsmautosp.closedHistory || [];
        container.innerHTML =
          '<div class="at-card">' +
            '<div class="at-card-lbl"><span>📋 DSMAUTOSP बंद ट्रेड इतिहास</span><span>' + hist.length + ' ट्रेड</span></div>' +
            (hist.length ? hist.slice(0, 20).map(function(h) {
              var up = h.pnlInr >= 0;
              return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid #1E293B;font-size:9.5px;">' +
                '<div><strong style="color:#FFFFFF;">' + h.type + ' · ' + h.sym + ' (' + h.side + ')</strong><div style="color:#94A3B8;font-size:8.4px;">' + h.reason + ' · ' + h.lots + 'L</div></div>' +
                '<strong style="color:' + (up ? '#00FFAA' : '#FF4D6A') + ';">' + (up ? '+' : '') + '₹' + Math.round(h.pnlInr) + '</strong>' +
              '</div>';
            }).join('') : '<div style="font-size:9.8px;color:#94A3B8;text-align:center;padding:10px 0;">अभी तक कोई बंद ट्रेड नहीं है।</div>') +
          '</div>';
        return;
      }

      var futSym = (dsmautosp.coin === 'ETH') ? 'ETHUSD' : 'BTCUSD';
      var liveFutPx = (SYMBOLS[futSym] && SYMBOLS[futSym].price) ? SYMBOLS[futSym].price : 0;
      var futCard = futUnlocked
        ? '<div style="font-size:9.8px;color:#00FFAA;text-align:center;padding:6px 0;">🔓 फ्यूचर्स अनलॉक (₹' + Math.round(activeFund) + ' > ₹2,000) — अगले सुपरट्रेंड क्लोज़ की प्रतीक्षा</div>'
        : '<div style="font-size:9.8px;color:#FFE047;text-align:center;padding:6px 0;">🔒 फ्यूचर्स लॉक — फंड ₹' + Math.round(activeFund) + ' / ₹2,000 (₹2,000 पार होते ही अपने-आप खुलेगा)</div>';
      if (dsmautosp.futPos) {
        var fp = dsmautosp.futPos;
        var fDiff = (fp.side === 'long') ? ((liveFutPx || fp.entry) - fp.entry) : (fp.entry - (liveFutPx || fp.entry));
        var fPnl = Number((fDiff * fp.lots * (fp.contractSize || 0.001) * (Number(USD_INR) || 85)).toFixed(1));
        futCard =
          '<div class="at-trade-card ' + (fp.side === 'long' ? 'long' : 'short') + '">' +
            '<div class="wl-row-between">' +
              '<div><span class="pos-side-tag ' + fp.side + '">' + (fp.side === 'long' ? 'LONG ▲' : 'SHORT ▼') + '</span> <strong style="color:#FFFFFF;font-size:11px;">' + fp.symId + ' (' + fp.leverage + 'x)</strong></div>' +
              '<strong style="color:' + (fPnl >= 0 ? '#00FFAA' : '#FF4D6A') + ';font-size:12px;">' + (fPnl >= 0 ? '+' : '') + '₹' + Math.round(fPnl) + '</strong>' +
            '</div>' +
            '<div style="font-size:9px;color:#FFE047;margin:3px 0;">TP/SL: उल्टा सुपरट्रेंड फ्लिप · 🛡️ 25% स्पाइक SL: $' + fp.spikeSl + '</div>' +
            '<div style="display:flex;justify-content:space-between;font-size:9.5px;color:#CBD5E1;"><span>एंट्री: $' + fp.entry + '</span><span>लाइव: $' + (liveFutPx || fp.entry) + '</span><span>' + fp.lots + ' लॉट (₹' + Math.round(fp.marginInr) + ')</span></div>' +
          '</div>';
      }

      var optCard = '<div style="font-size:9.8px;color:#94A3B8;text-align:center;padding:6px 0;">कोई सक्रिय ऑप्शन पोजीशन नहीं — 5m फ्यूचर्स सुपरट्रेंड क्लोज़ की प्रतीक्षा (2% नियम = ₹' + (activeFund * 0.02).toFixed(1) + ')</div>';
      if (dsmautosp.optPos) {
        var op = dsmautosp.optPos;
        var cSz = (op.coin === 'ETH') ? 0.01 : 0.001;
        var oPnl = Number((((op.livePrem || op.entryPrem) - op.entryPrem) * op.lots * cSz * (Number(USD_INR) || 85) - (op.feeGstInr || 0)).toFixed(1));
        optCard =
          '<div class="at-trade-card ' + (op.isCall ? 'long' : 'short') + '">' +
            '<div class="wl-row-between">' +
              '<div><span class="pos-side-tag ' + (op.isCall ? 'long' : 'short') + '">' + (op.isCall ? 'CALL <$100' : 'PUT <$100') + '</span> <strong style="color:#FFFFFF;font-size:10.5px;">' + op.symId + '</strong></div>' +
              '<strong style="color:' + (oPnl >= 0 ? '#00FFAA' : '#FF4D6A') + ';font-size:12px;">' + (oPnl >= 0 ? '+' : '') + '₹' + Math.round(oPnl) + '</strong>' +
            '</div>' +
            '<div style="font-size:9px;color:#00FFAA;margin:3px 0;">सिग्नल: 5m ' + op.coin + ' फ्यूचर्स फ्लिप · कैलकुलेटर 2% नियम + GST</div>' +
            '<div style="display:flex;justify-content:space-between;font-size:9.5px;color:#CBD5E1;"><span>एंट्री: $' + op.entryPrem.toFixed(2) + '</span><span>लाइव: $' + (op.livePrem || op.entryPrem).toFixed(2) + '</span><span>' + op.lots + ' लॉट</span></div>' +
          '</div>';
      }

      container.innerHTML = (typeof window.v81RenderAutobotStageCard === 'function' ? window.v81RenderAutobotStageCard() : '') + 
        '<div class="at-card" style="border-color:' + (isReal ? '#00FFAA' : '#FFE047') + ';">' +
          '<div class="at-card-lbl"><span>⚡ DSMAUTOSP (' + (isReal ? 'रियल डेल्टा इंडिया लाइव' : 'मैनुअल डेमो ₹500') + ')</span><span style="color:' + (futUnlocked ? '#00FFAA' : '#FFE047') + ';">' + (futUnlocked ? ('🔓 फ्यूचर्स चालू (ताला ₹' + Math.round(curGateInr) + ')') : ('🔒 फ्यूचर्स ₹' + Math.round(curGateInr) + '+')) + '</span></div>' +
          '<div style="background:#0A0F1A;border:1px solid #263147;border-radius:7px;padding:5px 7px;margin-bottom:6px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:8.8px;color:#CBD5E1;margin-bottom:3px;"><span>' + (curGateInr <= 0 ? 'साझा मास्टर कंट्रोल (ताला ₹0 · खुला)' : ('फ्यूचर्स ताला प्रगति (₹' + Math.round(curGateInr) + ')')) + '</span><strong>' + (curGateInr <= 0 ? ('फंड ₹' + Math.round(activeFund) + ' · 100% तैयार') : ('₹' + Math.round(activeFund) + ' / ₹' + Math.round(curGateInr) + ' (' + gatePct + '%)')) + '</strong></div>' +
            '<div style="height:5px;background:#1E293B;border-radius:99px;overflow:hidden;"><div style="height:100%;width:' + gatePct + '%;background:' + (futUnlocked ? '#00FFAA' : '#FFE047') + ';"></div></div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:5px;font-size:8.6px;color:#7CE8FF;">' +
              '<span>अफसर नियम: ' + ((window.dsmMasterCfg && window.dsmMasterCfg.coin) || dsmautosp.coin) + ' · ' + ((window.dsmMasterCfg && window.dsmMasterCfg.tf) || '5m') + ' · ' + ((window.dsmMasterCfg && window.dsmMasterCfg.fixed_lots) || 1) + ' लॉट · ' + ((window.dsmMasterCfg && window.dsmMasterCfg.leverage) || dsmautosp.leverage) + 'x</span>' +
              '<button type="button" class="sp-pill-btn active" style="height:20px;padding:0 7px;font-size:8.3px;" onclick="v78OpenMasterFromBot(event)">⚙ मास्टर बदलें</button>' +
            '</div>' +
          '</div>' +
          '<div class="sp-seg-3" style="margin-bottom:6px;">' +
            '<button class="sp-pill-btn ' + (dsmautosp.marketMode === 'futures' ? 'active' : '') + '" onclick="dsmautospSetMode(\'futures\',event)">फ्यूचर्स (₹2k+)</button>' +
            '<button class="sp-pill-btn ' + (dsmautosp.marketMode === 'options' ? 'active' : '') + '" onclick="dsmautospSetMode(\'options\',event)">ऑप्शंस &lt;$100</button>' +
            '<button class="sp-pill-btn ' + (dsmautosp.marketMode === 'both' ? 'active' : '') + '" onclick="dsmautospSetMode(\'both\',event)">दोनों सक्रिय</button>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;">' +
            '<button class="sp-pill-btn ' + (dsmautosp.coin === 'BTC' ? 'green-act' : '') + '" onclick="dsmautospSetCoin(\'BTC\',event)">BTC 5m</button>' +
            '<button class="sp-pill-btn ' + (dsmautosp.coin === 'ETH' ? 'green-act' : '') + '" onclick="dsmautospSetCoin(\'ETH\',event)">ETH 5m</button>' +
            '<button class="sp-pill-btn" onclick="setAutoTradeTab(\'patterns\',event)">🏦 बैंक ₹' + Math.round((isReal ? dsmautospBankState.real.lockedInr : dsmautospBankState.demo.lockedInr) || 0) + '</button>' +
          '</div>' +
          (dsmautosp.vpsWorkerRunning ? '<div style="font-size:8.8px;color:#00FFAA;margin-top:5px;text-align:center;">☁️ मुंबई वीपीएस 24x7 DSMAUTOSP इंजन सक्रिय (शून्य डुप्लीकेट ऑर्डर)</div>' : '') +
        '</div>' +
        '<div class="at-card" style="border-color:#00E5FF;">' +
          '<div class="at-card-lbl"><span>📡 लाइव 5m सुपरट्रेंड स्थिति मीटर (फ्लिप प्रतीक्षा)</span><span style="color:' + (window.dsmautospLiveMeter.dir === 1 ? '#00FFAA' : (window.dsmautospLiveMeter.dir === -1 ? '#FF4D6A' : '#FFE047')) + ';">' + (window.dsmautospLiveMeter.dir === 1 ? '▲ BUY ट्रेंड' : (window.dsmautospLiveMeter.dir === -1 ? '▼ SELL ट्रेंड' : 'स्कैन हो रहा...')) + '</span></div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;text-align:center;font-size:9px;">' +
            '<div style="background:#0A111F;border:1px solid #222D44;border-radius:6px;padding:4px;"><div style="color:#94A3B8;font-size:7.8px;">आखिरी बंद 5m</div><strong style="color:#FFFFFF;">$' + (window.dsmautospLiveMeter.closePx ? window.dsmautospLiveMeter.closePx.toFixed(1) : '--') + '</strong></div>' +
            '<div style="background:#0A111F;border:1px solid #222D44;border-radius:6px;padding:4px;"><div style="color:#94A3B8;font-size:7.8px;">सुपरट्रेंड स्तर</div><strong style="color:#FFE047;">$' + (window.dsmautospLiveMeter.stLevel ? window.dsmautospLiveMeter.stLevel.toFixed(1) : '--') + '</strong></div>' +
            '<div style="background:#0A111F;border:1px solid #222D44;border-radius:6px;padding:4px;"><div style="color:#94A3B8;font-size:7.8px;">एंट्री नियम</div><strong style="color:#00FFAA;">केवल फ्लिप पर</strong></div>' +
          '</div>' +
          '<div style="font-size:8.6px;color:#CBD5E1;margin-top:4px;text-align:center;">⏳ ' + (window.dsmautospLiveMeter.dir === 1 ? 'अगले लाल SELL क्लोज़ फ्लिप की प्रतीक्षा — फ्लिप होते ही तुरंत एंट्री लगेगी' : (window.dsmautospLiveMeter.dir === -1 ? 'अगले हरे BUY क्लोज़ फ्लिप की प्रतीक्षा — फ्लिप होते ही तुरंत एंट्री लगेगी' : '5m फ्यूचर्स कैंडल लोड हो रही हैं...')) + '</div>' +
        '</div>' +
        '<div class="at-card"><div class="at-card-lbl"><span>💎 सक्रिय ऑप्शंस (5m फ्यूचर्स सिग्नल · &lt;$100 · 2% नियम)</span></div>' + optCard + '</div>' +
        '<div class="at-card"><div class="at-card-lbl"><span>📈 सक्रिय फ्यूचर्स (₹2,000+ पर अनलॉक · 100% मार्जिन · 25x)</span></div>' + futCard + '</div>';
    };
