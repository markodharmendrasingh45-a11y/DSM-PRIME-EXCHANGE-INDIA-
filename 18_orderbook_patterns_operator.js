/* DSM PRIME v84 — 18: एल-2 ऑर्डरबुक, ट्रेंडलाइन ब्रेकआउट, 10 कैंडलस्टिक पैटर्न व 6-लेयर ऑपरेटर इंजन */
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

