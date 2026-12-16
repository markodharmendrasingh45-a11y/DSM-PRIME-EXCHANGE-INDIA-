/* DSM PRIME EXCHANGE INDIA v59 — MODULE: option_split.js */
'use strict';

/* ================= DELTA EXCHANGE INDIA ORIGINAL OPTION CHAIN + MULTI-CHART ENGINE ================= */
    var elOptChainBtn = document.getElementById('optChainBtn');
    var elOptChainBackdrop = document.getElementById('optChainBackdrop');
    var elOptChainPanel = document.getElementById('optChainPanel');
    var elOcSpotLbl = document.getElementById('ocSpotLbl');
    var elOcTteLbl = document.getElementById('ocTteLbl');
    var elOcOiRangeBadge = document.getElementById('ocOiRangeBadge');
    var elOcExpTabs = document.getElementById('ocExpTabs');
    var elOcViewport = document.getElementById('ocViewport');
    var elOcTableBody = document.getElementById('ocTableBody');
    var elOcRangeBtn = document.getElementById('ocRangeBtn');
    var elOcActionFooter = document.getElementById('ocActionFooter');

    var elMultiChartBtn = document.getElementById('multiChartBtn');
    var elMultiMiniLbl = document.getElementById('multiMiniLbl');
    var elMultiPopover = document.getElementById('multiPopover');
    var elMcLayoutGrid = document.getElementById('mcLayoutGrid');
    var elMcCurLbl = document.getElementById('mcCurLbl');
    var elExtraPanesLayer = document.getElementById('extraPanesLayer');
    var elPane1QuickBar = document.getElementById('pane1QuickBar');

    var optState = {
      open: false,
      underlying: 'BTC', /* 'BTC' | 'ETH' */
      expiries: [],
      selectedExp: '',
      contractsByExp: {}, /* expKey -> { strikes: [num], calls: {strike: obj}, puts: {strike: obj} } */
      selectedOptKey: null, /* 'C|46000' or 'P|44800' */
      rangeMode: 'auto_oi', /* 'auto_oi' (auto-detect open OI bounds) | 'all' | 'atm' */
      mirrorSync: true, /* true = दोनों तरफ बराबर मिरर स्लाइड · false = अलग स्लाइड */
      needCenterScroll: true,
      pollTimer: null,
      tteTimer: null,
      lastFetchMs: 0,
      lastLiveUiMs: 0
    };

    var MULTI_LAYOUTS = [
      { id: '1',  name: 'Single 1×1', short: '1x1', count: 1, boxes: [{ l:0, t:0, w:100, h:100 }],
        svg: '<rect x="3" y="3" width="18" height="18" rx="2"/>' },
      { id: '2V', name: '2 Split (V)', short: '2V', count: 2, boxes: [{ l:0, t:0, w:50, h:100 }, { l:50, t:0, w:50, h:100 }],
        svg: '<rect x="3" y="3" width="8" height="18" rx="1.5"/><rect x="13" y="3" width="8" height="18" rx="1.5"/>' },
      { id: '2H', name: '2 Split (H)', short: '2H', count: 2, boxes: [{ l:0, t:0, w:100, h:50 }, { l:0, t:50, w:100, h:50 }],
        svg: '<rect x="3" y="3" width="18" height="8" rx="1.5"/><rect x="3" y="13" width="18" height="8" rx="1.5"/>' },
      { id: '3L', name: '3 (1L+2R)', short: '3L', count: 3, boxes: [{ l:0, t:0, w:50, h:100 }, { l:50, t:0, w:50, h:50 }, { l:50, t:50, w:50, h:50 }],
        svg: '<rect x="3" y="3" width="8" height="18" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>' },
      { id: '3T', name: '3 (1T+2B)', short: '3T', count: 3, boxes: [{ l:0, t:0, w:100, h:50 }, { l:0, t:50, w:50, h:50 }, { l:50, t:50, w:50, h:50 }],
        svg: '<rect x="3" y="3" width="18" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>' },
      { id: '3C', name: '3 Columns', short: '3C', count: 3, boxes: [{ l:0, t:0, w:33.33, h:100 }, { l:33.33, t:0, w:33.33, h:100 }, { l:66.66, t:0, w:33.34, h:100 }],
        svg: '<rect x="2" y="3" width="5.5" height="18" rx="1"/><rect x="9.2" y="3" width="5.5" height="18" rx="1"/><rect x="16.5" y="3" width="5.5" height="18" rx="1"/>' },
      { id: '4G', name: '4 Grid (2×2)', short: '2x2', count: 4, boxes: [{ l:0, t:0, w:50, h:50 }, { l:50, t:0, w:50, h:50 }, { l:0, t:50, w:50, h:50 }, { l:50, t:50, w:50, h:50 }],
        svg: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>' },
      { id: '6G', name: '6 Grid (3×2)', short: '3x2', count: 6, boxes: [
          { l:0, t:0, w:33.33, h:50 }, { l:33.33, t:0, w:33.33, h:50 }, { l:66.66, t:0, w:33.34, h:50 },
          { l:0, t:50, w:33.33, h:50 }, { l:33.33, t:50, w:33.33, h:50 }, { l:66.66, t:50, w:33.34, h:50 }
        ],
        svg: '<rect x="2" y="3" width="5.5" height="8" rx="1"/><rect x="9.2" y="3" width="5.5" height="8" rx="1"/><rect x="16.5" y="3" width="5.5" height="8" rx="1"/><rect x="2" y="13" width="5.5" height="8" rx="1"/><rect x="9.2" y="13" width="5.5" height="8" rx="1"/><rect x="16.5" y="13" width="5.5" height="8" rx="1"/>' },
      { id: '8G', name: '8 Grid (4×2)', short: '4x2', count: 8, boxes: [
          { l:0, t:0, w:25, h:50 }, { l:25, t:0, w:25, h:50 }, { l:50, t:0, w:25, h:50 }, { l:75, t:0, w:25, h:50 },
          { l:0, t:50, w:25, h:50 }, { l:25, t:50, w:25, h:50 }, { l:50, t:50, w:25, h:50 }, { l:75, t:50, w:25, h:50 }
        ],
        svg: '<rect x="1.5" y="3" width="4.2" height="8" rx="0.8"/><rect x="7" y="3" width="4.2" height="8" rx="0.8"/><rect x="12.5" y="3" width="4.2" height="8" rx="0.8"/><rect x="18" y="3" width="4.2" height="8" rx="0.8"/><rect x="1.5" y="13" width="4.2" height="8" rx="0.8"/><rect x="7" y="13" width="4.2" height="8" rx="0.8"/><rect x="12.5" y="13" width="4.2" height="8" rx="0.8"/><rect x="18" y="13" width="4.2" height="8" rx="0.8"/>' }
    ];
    var MULTI_MAP = {};
    for (var mli = 0; mli < MULTI_LAYOUTS.length; mli++) MULTI_MAP[MULTI_LAYOUTS[mli].id] = MULTI_LAYOUTS[mli];

    var multiMenuOpen = false;
    var multiLayout = '1';
    var maximizedExtraIdx = -1; /* -1 = none; 0..6 = extraPanes[idx] expanded to Full Single Screen */
    var focusedPaneIdx = 0;     /* 0 = Main #stage; 1..7 = extra panes */
    var extraPanes = [];        /* [{ id, el, chart, series, sym, tf, isOpt, optMeta, candles, livePx, prevOpen }] */

    /* ---- Institutional Black-76 Option Pricing & Greeks Engine (Exact Match to Delta Exchange India) ---- */
    function normCdf(x) {
      var t = 1 / (1 + 0.2316419 * Math.abs(x));
      var d = 0.3989422804014327 * Math.exp(-x * x / 2);
      var p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
      return x > 0 ? 1 - p : p;
    }

    function normPdf(x) {
      return 0.3989422804014327 * Math.exp(-0.5 * x * x);
    }

    /* Exact Black-76 (r = 0) used by Delta Exchange India Crypto Options */
    function bsOptionPrice(F, K, Tyears, iv, isCall) {
      F = Math.max(0.01, Number(F) || 1);
      K = Math.max(0.01, Number(K) || 1);
      var intrinsic = isCall ? Math.max(0, F - K) : Math.max(0, K - F);
      Tyears = Math.max(1e-7, Number(Tyears) || 1e-7);
      iv = Math.max(0.05, Math.min(4.5, Number(iv) || 0.65));
      var sqrtT = Math.sqrt(Tyears);
      var denom = iv * sqrtT;
      if (denom < 1e-7) {
        return { price: Math.max(0.1, intrinsic), intrinsic: intrinsic, timeVal: 0, delta: isCall ? (F > K ? 1 : 0) : (F < K ? -1 : 0), gamma: 0, thetaDay: 0, vega1: 0 };
      }
      var d1 = (Math.log(F / K) + 0.5 * iv * iv * Tyears) / denom;
      var d2 = d1 - denom;
      var nd1 = normCdf(d1);
      var pdf1 = normPdf(d1);
      var px, delta;
      if (isCall) {
        px = F * nd1 - K * normCdf(d2);
        delta = nd1;
      } else {
        px = K * normCdf(-d2) - F * normCdf(-d1);
        delta = nd1 - 1.0;
      }
      px = Math.max(0.1, Math.max(intrinsic, px));
      var gamma = pdf1 / (F * denom);
      var thetaDay = -(F * pdf1 * iv) / (2 * sqrtT) / 365.0;
      var vega1 = (F * pdf1 * sqrtT) / 100.0;
      return {
        price: px,
        intrinsic: intrinsic,
        timeVal: Math.max(0, px - intrinsic),
        delta: delta,
        gamma: gamma,
        thetaDay: thetaDay,
        vega1: vega1
      };
    }

    function getOptRefNowMs() {
      if (replayState.active && replayState.phase !== 'cut' && replayState.simTime > 0) {
        return replayState.simTime * 1000;
      }
      return Date.now();
    }

    function getLiveUnderlyingSpot(und) {
      var sObj = SYMBOLS[und + 'USD'] || SYMBOLS.BTCUSD;
      if (replayState.active && replayState.phase !== 'cut' && currentSym === (und + 'USD')) {
        return sObj.price || sObj.seed;
      }
      /* Keep Delta Spot Index Basis synced on every Perp tick! */
      var perpPx = sObj.price || sObj.seed;
      if (isFinite(sObj.spotBasis) && Math.abs(sObj.spotBasis) < perpPx * 0.03) {
        return perpPx + sObj.spotBasis;
      }
      return sObj.spotPrice || perpPx;
    }

    /* Dynamically reprice ANY Option Contract for current Spot, Forward Basis, IV & Exact Remaining Time to Expiry!
       - In Live Mode: Anchored Black-76 keeps 0.0 error vs Delta Exchange India at anchor + instant real-time reaction on every tick!
       - In Bar Replay Mode: Full Black-76 recalculation for historical price & remaining expiry! */
    function repriceOptContract(optObj, spotPx, fwdBasis, nowMs, isReplay) {
      if (!optObj) return;
      var dec = optObj.und === 'ETH' ? 2 : 1;
      var F = Math.max(1, spotPx + (isFinite(fwdBasis) ? fwdBasis : 0));
      var expMs = optObj.expTs || (nowMs + 86400000);
      var remMs = Math.max(60000, expMs - nowMs);
      var T = remMs / (365 * 86400000);
      var ivDec = Math.max(0.10, Math.min(4.0, (optObj.iv || 65) / 100));

      var bsNow = bsOptionPrice(F, optObj.strike, T, ivDec, optObj.isCall);
      var newMark;

      if (!isReplay && !optObj.isSynthetic && isFinite(optObj.anchorMark) && optObj.anchorMark > 0 && isFinite(optObj.anchorBs) && optObj.anchorBs > 0) {
        /* Anchored Black-76: Exact Delta Exchange India Mark at anchor + exact BS-76 change for spot & time movement! */
        var residual = optObj.anchorMark - optObj.anchorBs;
        /* Clamp residual so deep moves stay clean & arbitrage-free */
        var minIntr = optObj.isCall ? Math.max(0, F - optObj.strike) : Math.max(0, optObj.strike - F);
        newMark = Math.max(0.1, Math.max(minIntr, bsNow.price + residual));
      } else {
        newMark = bsNow.price;
      }

      var oldMark = optObj.mark || newMark;
      optObj.mark = Number(newMark.toFixed(dec));
      optObj.intrinsic = Number(bsNow.intrinsic.toFixed(dec));
      optObj.timeVal = Number(Math.max(0, newMark - bsNow.intrinsic).toFixed(dec));
      optObj.delta = bsNow.delta;
      optObj.gamma = bsNow.gamma;
      optObj.thetaDay = bsNow.thetaDay;
      optObj.vega1 = bsNow.vega1;

      /* Keep live Bid & Ask tightly synced around Mark using Delta's real observed spread */
      var bSpr = (isFinite(optObj.bidSpread) && optObj.bidSpread >= 0) ? optObj.bidSpread : Math.max(0.2, newMark * 0.006);
      var aSpr = (isFinite(optObj.askSpread) && optObj.askSpread >= 0) ? optObj.askSpread : Math.max(0.2, newMark * 0.006);
      if (optObj.bid > 0 || optObj.isSynthetic || isReplay) {
        optObj.bid = Number(Math.max(0.1, newMark - bSpr).toFixed(dec));
      }
      if (optObj.ask > 0 || optObj.isSynthetic || isReplay) {
        optObj.ask = Number(Math.max(optObj.bid + (dec === 1 ? 0.1 : 0.01), newMark + aSpr).toFixed(dec));
      }
      return optObj.mark - oldMark;
    }

    function fmtDeltaOiUsd(usdVal) {
      var v = Number(usdVal || 0);
      if (!isFinite(v) || v <= 0.005) return '$0.00';
      if (v >= 1e6) return '$' + (v / 1e6).toFixed(2) + 'M';
      if (v >= 1e3) return '$' + (v / 1e3).toFixed(2) + 'K';
      return '$' + v.toFixed(2);
    }

    function fmtDeltaQty(q) {
      var v = Number(q || 0);
      if (!isFinite(v) || v <= 0) return '--';
      if (v >= 100) return v.toFixed(1);
      return v.toFixed(3);
    }

    function fmtDeltaTte(expTsMs) {
      var nowMs = getOptRefNowMs();
      var rem = Math.max(0, Math.floor((expTsMs - nowMs) / 1000));
      var d = Math.floor(rem / 86400);
      var h = Math.floor((rem % 86400) / 3600);
      var m = Math.floor((rem % 3600) / 60);
      return d + 'd:' + String(h).padStart(2, '0') + 'h:' + String(m).padStart(2, '0') + 'm';
    }

    function fmtDeltaExpDate(dtObj) {
      var dd = String(dtObj.getUTCDate()).padStart(2, '0');
      var mm = String(dtObj.getUTCMonth() + 1).padStart(2, '0');
      var yy = String(dtObj.getUTCFullYear()).slice(-2);
      var mos = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      return { code: dd + mm + yy, label: dd + ' ' + mos[dtObj.getUTCMonth()] + ' ' + yy, ts: dtObj.getTime() };
    }

    function parseDeltaOptSymbol(sym) {
      /* Authentic Delta Exchange India Option Symbol: C-BTC-46000-121226 or P-ETH-1460-191226 */
      var parts = String(sym || '').split('-');
      if (parts.length < 4) return null;
      var cp = parts[0];
      if (cp !== 'C' && cp !== 'P') return null;
      var und = parts[1];
      var strike = Number(parts[2]);
      var expCode = parts[3];
      if (!isFinite(strike) || expCode.length < 6) return null;
      var dd = Number(expCode.slice(0, 2));
      var mm = Number(expCode.slice(2, 4));
      var yy = 2000 + Number(expCode.slice(4, 6));
      var mos = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      /* Delta Exchange India options settle at 12:00 UTC (5:30 PM IST) */
      var expTs = Date.UTC(yy, Math.max(0, mm - 1), dd, 12, 0, 0);
      return {
        symbol: sym,
        isCall: cp === 'C',
        cp: cp,
        und: und,
        strike: strike,
        expCode: expCode,
        expLabel: String(dd).padStart(2, '0') + ' ' + (mos[mm - 1] || '') + ' ' + String(yy).slice(-2),
        expTs: expTs
      };
    }

    /* Build realistic Delta Exchange India Option Chain anchored to live/replay BTC/ETH price (fallback only if offline) */
    function buildSyntheticDeltaChain(und) {
      var spot = getLiveUnderlyingSpot(und);
      var nowMs = getOptRefNowMs();
      var step = und === 'BTC' ? 200 : 20;
      var atm = Math.round(spot / step) * step;

      var now = new Date(nowMs);
      var expDates = [];
      var d1 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 12, 0, 0));
      var d2 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 2, 12, 0, 0));
      var d3 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 7, 12, 0, 0));
      var d4 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 14, 12, 0, 0));
      [d1, d2, d3, d4].forEach(function(dt) { expDates.push(fmtDeltaExpDate(dt)); });

      var map = {};
      var expList = [];
      for (var ei = 0; ei < expDates.length; ei++) {
        var ex = expDates[ei];
        var dteDays = Math.max(0.15, (ex.ts - nowMs) / 86400000);
        var T = dteDays / 365;
        var baseIv = (und === 'BTC' ? 0.65 : 0.74) + ei * 0.025;
        var strikes = [];
        var calls = {}, puts = {};
        for (var k = -12; k <= 14; k++) {
          var K = Math.max(step, atm + k * step);
          strikes.push(K);
          var moneyness = Math.abs(K - spot) / spot;
          var ivC = (baseIv + moneyness * 0.72) * 100;
          var ivP = (baseIv + moneyness * 0.78) * 100;
          var cBS = bsOptionPrice(spot, K, T, ivC / 100, true);
          var pBS = bsOptionPrice(spot, K, T, ivP / 100, false);
          var oiUsdC = Math.round((und === 'BTC' ? 900000 : 420000) * Math.max(0.05, 1.35 - Math.abs(k - 2) * 0.08));
          var oiUsdP = Math.round((und === 'BTC' ? 1100000 : 480000) * Math.max(0.05, 1.35 - Math.abs(k + 2) * 0.08));
          var decOpt = und === 'BTC' ? 1 : 2;
          calls[K] = {
            symbol: 'C-' + und + '-' + K + '-' + ex.code,
            isCall: true, und: und, strike: K, expCode: ex.code, expLabel: ex.label, expTs: ex.ts,
            mark: Number(cBS.price.toFixed(decOpt)),
            bid: Number(Math.max(0.1, cBS.price * 0.992).toFixed(decOpt)),
            ask: Number((cBS.price * 1.008).toFixed(decOpt)),
            bidSpread: cBS.price * 0.008, askSpread: cBS.price * 0.008,
            bidQty: 20.328, askQty: 13.785,
            bidIv: ivC - 0.5, iv: ivC, askIv: ivC + 0.8,
            delta: cBS.delta, gamma: cBS.gamma, thetaDay: cBS.thetaDay, vega1: cBS.vega1,
            intrinsic: cBS.intrinsic, timeVal: cBS.timeVal,
            oiUsd: oiUsdC, chgOiUsd: Math.round((und === 'BTC' ? 140000 : 65000) * Math.sin(k * 0.8 + ei)), isSynthetic: true
          };
          puts[K] = {
            symbol: 'P-' + und + '-' + K + '-' + ex.code,
            isCall: false, und: und, strike: K, expCode: ex.code, expLabel: ex.label, expTs: ex.ts,
            mark: Number(pBS.price.toFixed(decOpt)),
            bid: Number(Math.max(0.1, pBS.price * 0.992).toFixed(decOpt)),
            ask: Number((pBS.price * 1.008).toFixed(decOpt)),
            bidSpread: pBS.price * 0.008, askSpread: pBS.price * 0.008,
            bidQty: 20.677, askQty: 13.785,
            bidIv: ivP - 0.5, iv: ivP, askIv: ivP + 0.8,
            delta: pBS.delta, gamma: pBS.gamma, thetaDay: pBS.thetaDay, vega1: pBS.vega1,
            intrinsic: pBS.intrinsic, timeVal: pBS.timeVal,
            oiUsd: oiUsdP, chgOiUsd: Math.round((und === 'BTC' ? 160000 : 75000) * Math.cos(k * 0.7 - ei)), isSynthetic: true
          };
        }
        map[ex.code] = { expCode: ex.code, expLabel: ex.label, expTs: ex.ts, forwardBasis: 0, strikes: strikes, calls: calls, puts: puts };
        expList.push({ code: ex.code, label: ex.label, ts: ex.ts });
      }
      return { expiries: expList, map: map };
    }

    var activeOptWsSyms = [];
    function subscribeOptionWsTickers(syms) {
      if (!ws || ws.readyState !== 1) return;
      var uniq = [];
      var seen = {};
      for (var i = 0; i < syms.length; i++) {
        if (syms[i] && !seen[syms[i]]) { seen[syms[i]] = true; uniq.push(syms[i]); }
      }
      if (!uniq.length) return;
      try {
        ws.send(JSON.stringify({ type: 'subscribe', payload: { channels: [{ name: 'v2/ticker', symbols: uniq }] } }));
        activeOptWsSyms = uniq;
      } catch (e) {}
    }

    function subscribeVisibleAtmOptionsWs() {
      if (replayState.active || !optState.open) return;
      var grp = optState.contractsByExp[optState.selectedExp];
      if (!grp || !grp.strikes.length) return;
      var spot = getLiveUnderlyingSpot(optState.underlying);
      var atmI = 0, bestD = Infinity;
      for (var i = 0; i < grp.strikes.length; i++) {
        var d = Math.abs(grp.strikes[i] - spot);
        if (d < bestD) { bestD = d; atmI = i; }
      }
      var syms = [];
      for (var k = Math.max(0, atmI - 6); k <= Math.min(grp.strikes.length - 1, atmI + 6); k++) {
        var K = grp.strikes[k];
        if (grp.calls[K]) syms.push(grp.calls[K].symbol);
        if (grp.puts[K])  syms.push(grp.puts[K].symbol);
      }
      subscribeOptionWsTickers(syms);
    }

    /* Handle Live Millisecond-Accurate Delta Exchange India Option WebSocket v2/ticker Updates */
    function onOptionWsTicker(msg) {
      var meta = parseDeltaOptSymbol(msg.symbol);
      if (!meta) return;
      var decOpt = meta.und === 'BTC' ? 1 : 2;
      var cVal = Number(msg.contract_value || (meta.und === 'BTC' ? 0.001 : 0.01));
      var q = msg.quotes || {};
      var spotNow = Number(msg.spot_price || getLiveUnderlyingSpot(meta.und));
      var sUnd = SYMBOLS[meta.und + 'USD'];
      if (sUnd && spotNow > 0 && sUnd.price > 0) {
        sUnd.spotPrice = spotNow;
        sUnd.spotBasis = spotNow - sUnd.price;
      }

      var markPx = Number(msg.mark_price || msg.close || q.best_bid || 0);
      if (!isFinite(markPx) || markPx <= 0) return;

      /* 1. Update Option Chain contract in-place */
      var grp = optState.contractsByExp[meta.expCode];
      if (grp && optState.underlying === meta.und) {
        var target = meta.isCall ? grp.calls[meta.strike] : grp.puts[meta.strike];
        if (target) {
          var bestBid = Number(q.best_bid || 0);
          var bestAsk = Number(q.best_ask || 0);
          function nIv(v) { var n = Number(v || 0); return (!isFinite(n) || n <= 0) ? 0 : (n > 10 ? n : n * 100); }
          var mIv = nIv(q.mark_iv || msg.mark_iv) || target.iv;
          var bIv = nIv(q.bid_iv) || mIv;
          var aIv = nIv(q.ask_iv) || mIv;

          target.mark = Number(markPx.toFixed(decOpt));
          if (bestBid > 0) { target.bid = Number(bestBid.toFixed(decOpt)); target.bidSpread = Math.max(0, markPx - bestBid); }
          if (bestAsk > 0) { target.ask = Number(bestAsk.toFixed(decOpt)); target.askSpread = Math.max(0, bestAsk - markPx); }
          if (q.bid_size && Number(q.bid_size) > 0) target.bidQty = Number(q.bid_size) * cVal;
          if (q.ask_size && Number(q.ask_size) > 0) target.askQty = Number(q.ask_size) * cVal;
          target.iv = mIv; target.bidIv = bIv; target.askIv = aIv;
          if (msg.oi_value_usd && Number(msg.oi_value_usd) > 0) target.oiUsd = Number(msg.oi_value_usd);

          var T = Math.max(60000, target.expTs - Date.now()) / (365 * 86400000);
          var F = spotNow + (grp.forwardBasis || 0);
          var bsNow = bsOptionPrice(F, target.strike, T, mIv / 100, target.isCall);
          target.anchorMark = markPx;
          target.anchorBs = bsNow.price;
          target.anchorSpot = spotNow;
          target.lastWsMs = Date.now();
          target.delta = (msg.greeks && isFinite(Number(msg.greeks.delta))) ? Number(msg.greeks.delta) : bsNow.delta;
          target.gamma = (msg.greeks && isFinite(Number(msg.greeks.gamma))) ? Number(msg.greeks.gamma) : bsNow.gamma;
          target.thetaDay = (msg.greeks && isFinite(Number(msg.greeks.theta))) ? Number(msg.greeks.theta) : bsNow.thetaDay;
          target.intrinsic = Number(bsNow.intrinsic.toFixed(decOpt));
          target.timeVal = Number(Math.max(0, markPx - bsNow.intrinsic).toFixed(decOpt));
          target.isSynthetic = false;
        }
      }

      /* 1.5 If Main Pro Chart (#stage) is displaying this exact Option, update live candle, UPNL & dock! */
      if (SYMBOLS[msg.symbol] && SYMBOLS[msg.symbol].isOpt) {
        var sMainO = SYMBOLS[msg.symbol];
        sMainO.price = Number(markPx.toFixed(decOpt));
        if (sMainO.optMeta) {
          sMainO.optMeta.mark = sMainO.price;
          if (q.best_bid && Number(q.best_bid) > 0) sMainO.optMeta.bid = Number(Number(q.best_bid).toFixed(decOpt));
          if (q.best_ask && Number(q.best_ask) > 0) sMainO.optMeta.ask = Number(Number(q.best_ask).toFixed(decOpt));
          sMainO.optMeta.lastWsMs = Date.now();
        }
        if (currentSym === msg.symbol && !replayState.active) {
          pushLivePrice(msg.symbol, sMainO.price, 0);
        }
      }

      /* 2. Push exact live Delta Mark Price straight to any open Option Chart pane! */
      for (var i = 0; i < extraPanes.length; i++) {
        var p = extraPanes[i];
        if (p.isOpt && p.sym === msg.symbol) {
          if (p.optMeta) {
            var mIv2 = (q.mark_iv && Number(q.mark_iv) > 0) ? (Number(q.mark_iv) > 10 ? Number(q.mark_iv) : Number(q.mark_iv) * 100) : (p.optMeta.iv || 65);
            p.optMeta.iv = mIv2;
            p.optMeta.mark = Number(markPx.toFixed(decOpt));
            var T2 = Math.max(60000, (p.optMeta.expTs || (Date.now() + 86400000)) - Date.now()) / (365 * 86400000);
            var bs2 = bsOptionPrice(spotNow + (grp ? (grp.forwardBasis || 0) : 0), p.optMeta.strike, T2, mIv2 / 100, p.optMeta.isCall);
            p.optMeta.anchorMark = markPx;
            p.optMeta.anchorBs = bs2.price;
            p.optMeta.forwardBasis = grp ? (grp.forwardBasis || 0) : 0;
            p.optMeta.lastWsMs = Date.now();
          }
          pushTickToExtraPane(p, Number(markPx.toFixed(decOpt)));
        }
      }
    }

    /* Fetch 100% Authentic Live Option Chain from Delta Exchange India API */
    async function loadDeltaOptionChain(und, silent) {
      optState.underlying = und || optState.underlying || 'BTC';
      if (replayState.active && replayState.phase !== 'cut') {
        /* In Bar Replay mode, NEVER overwrite with today's live REST prices; recalculate dynamically from Replay candle! */
        if (!optState.expiries.length) {
          var synR = buildSyntheticDeltaChain(optState.underlying);
          optState.expiries = synR.expiries;
          optState.contractsByExp = synR.map;
          optState.selectedExp = synR.expiries[0].code;
        }
        repriceActiveOptionChainNow();
        if (optState.open) renderOptionChainUi();
        return;
      }

      var syn = buildSyntheticDeltaChain(optState.underlying);
      if (!optState.expiries.length || !optState.contractsByExp[optState.selectedExp]) {
        optState.expiries = syn.expiries;
        optState.contractsByExp = syn.map;
        optState.selectedExp = syn.expiries[0].code;
        if (optState.open) renderOptionChainUi();
      }

      var urls = [
        'https://api.india.delta.exchange/v2/tickers?contract_types=call_options,put_options&underlying_asset_symbols=' + optState.underlying,
        'https://cdn.india.deltaex.org/v2/tickers?contract_types=call_options,put_options&underlying_asset_symbols=' + optState.underlying
      ];
      var cMult = (optState.underlying === 'BTC') ? 0.001 : 0.01;

      for (var u = 0; u < urls.length; u++) {
        try {
          var ctrl = new AbortController(); setTimeout(function() { ctrl.abort(); }, 6000);
          var r = await fetch(urls[u], { signal: ctrl.signal, cache: 'no-store' });
          if (!r.ok) continue;
          var j = await r.json();
          if (replayState.active && replayState.phase !== 'cut') return;
          if (j && j.success && Array.isArray(j.result) && j.result.length >= 6) {
            var map = {};
            var expSeen = {};
            var expArr = [];
            var decOpt = optState.underlying === 'BTC' ? 1 : 2;
            var sUnd = SYMBOLS[optState.underlying + 'USD'] || SYMBOLS.BTCUSD;
            var fallbackSpot = sUnd.price || 46000;
            var latestSpot = 0;
            var nowMs = Date.now();

            for (var i = 0; i < j.result.length; i++) {
              var it = j.result[i];
              var meta = parseDeltaOptSymbol(it.symbol);
              if (!meta || meta.und !== optState.underlying) continue;

              var expTsFinal = meta.expTs;
              if (it.settlement_time) {
                var parsedSett = Date.parse(it.settlement_time);
                if (isFinite(parsedSett) && parsedSett > 0) expTsFinal = parsedSett;
              }
              if (!map[meta.expCode]) {
                map[meta.expCode] = { expCode: meta.expCode, expLabel: meta.expLabel, expTs: expTsFinal, forwardBasis: 0, strikes: [], strikeSet: {}, calls: {}, puts: {} };
              }
              var grp = map[meta.expCode];
              if (!grp.strikeSet[meta.strike]) {
                grp.strikeSet[meta.strike] = true;
                grp.strikes.push(meta.strike);
              }
              if (!expSeen[meta.expCode]) {
                expSeen[meta.expCode] = true;
                expArr.push({ code: meta.expCode, label: meta.expLabel, ts: expTsFinal });
              }

              var spotNow = Number(it.spot_price || fallbackSpot) || fallbackSpot;
              if (spotNow > 0) latestSpot = spotNow;
              var q = it.quotes || {};
              var markPx = Number(it.mark_price || it.close || q.best_bid || 0);
              var bestBid = Number(q.best_bid || 0);
              var bestAsk = Number(q.best_ask || 0);

              /* Exact Bid/Ask Qty in underlying (BTC / ETH) matching Delta Exchange India */
              var rawBidSz = Number(q.bid_size || 0);
              var rawAskSz = Number(q.ask_size || 0);
              var cVal = Number(it.contract_value || cMult) || cMult;
              var bidQty = rawBidSz > 0 ? (rawBidSz * cVal) : 0;
              var askQty = rawAskSz > 0 ? (rawAskSz * cVal) : 0;

              function normIv(v) {
                var num = Number(v || 0);
                if (!isFinite(num) || num <= 0) return 0;
                return num > 10 ? num : (num * 100);
              }
              var markIv = normIv(q.mark_iv || it.mark_iv || q.ask_iv || q.bid_iv);
              var bidIv  = normIv(q.bid_iv) || markIv;
              var askIv  = normIv(q.ask_iv) || markIv;
              var deltaV = Number((it.greeks && it.greeks.delta) || (meta.isCall ? 0.5 : -0.5));
              var gammaV = Number((it.greeks && it.greeks.gamma) || 0);
              var thetaV = Number((it.greeks && it.greeks.theta) || 0);
              var vegaV  = Number((it.greeks && it.greeks.vega)  || 0);

              /* Exact Delta Exchange India Open Interest in $ USD */
              var oiUsd = Number(it.oi_value_usd || 0);
              if (!isFinite(oiUsd) || oiUsd <= 0) {
                var oiBase = Number(it.oi || 0);
                if (isFinite(oiBase) && oiBase > 0) oiUsd = oiBase * spotNow;
                else {
                  var oiC = Number(it.oi_contracts || 0);
                  if (isFinite(oiC) && oiC > 0) oiUsd = oiC * cVal * spotNow;
                  else oiUsd = 0;
                }
              }

              var obj = {
                symbol: it.symbol,
                isCall: meta.isCall,
                und: meta.und,
                strike: meta.strike,
                expCode: meta.expCode,
                expLabel: meta.expLabel,
                expTs: expTsFinal,
                mark: Number(markPx.toFixed(decOpt)),
                bid: bestBid > 0 ? Number(bestBid.toFixed(decOpt)) : 0,
                ask: bestAsk > 0 ? Number(bestAsk.toFixed(decOpt)) : 0,
                bidSpread: (bestBid > 0 && markPx > 0) ? Math.max(0, markPx - bestBid) : Math.max(0.2, markPx * 0.006),
                askSpread: (bestAsk > 0 && markPx > 0) ? Math.max(0, bestAsk - markPx) : Math.max(0.2, markPx * 0.006),
                bidQty: bidQty,
                askQty: askQty,
                bidIv: bidIv,
                iv: markIv,
                askIv: askIv,
                delta: isFinite(deltaV) ? deltaV : (meta.isCall ? 0.5 : -0.5),
                gamma: isFinite(gammaV) ? gammaV : 0,
                thetaDay: isFinite(thetaV) ? thetaV : 0,
                vega1: isFinite(vegaV) ? vegaV : 0,
                oiUsd: oiUsd,
                anchorMark: markPx,
                anchorSpot: spotNow,
                anchorBs: markPx,
                isSynthetic: false
              };
              if (meta.isCall) grp.calls[meta.strike] = obj;
              else grp.puts[meta.strike] = obj;
            }

            if (expArr.length) {
              if (latestSpot > 0) {
                sUnd.spotPrice = latestSpot;
                if (sUnd.price > 0) sUnd.spotBasis = latestSpot - sUnd.price;
              }
              var refSpot = latestSpot || fallbackSpot;
              expArr.sort(function(a, b) { return a.ts - b.ts; });

              /* Calibrate exact Put-Call Parity Forward Basis & BS-76 Anchors for EVERY expiry! */
              expArr.forEach(function(ex) {
                var g = map[ex.code];
                g.strikes.sort(function(a, b) { return a - b; });
                /* Find ATM strike with both Call & Put mark > 0 to derive exact Forward F = K + C - P */
                var bestBasis = 0, bestDist = Infinity;
                for (var si = 0; si < g.strikes.length; si++) {
                  var K = g.strikes[si];
                  var cO = g.calls[K], pO = g.puts[K];
                  if (cO && pO && cO.mark > 0 && pO.mark > 0) {
                    var dist = Math.abs(K - refSpot);
                    if (dist < bestDist) {
                      bestDist = dist;
                      var fImplied = K + (cO.mark - pO.mark);
                      var candBasis = fImplied - refSpot;
                      if (Math.abs(candBasis) < refSpot * 0.05) bestBasis = candBasis;
                    }
                  }
                }
                g.forwardBasis = bestBasis;
                var Fref = refSpot + bestBasis;
                var Tref = Math.max(60000, g.expTs - nowMs) / (365 * 86400000);
                for (var sj = 0; sj < g.strikes.length; sj++) {
                  var K2 = g.strikes[sj];
                  var c2 = g.calls[K2], p2 = g.puts[K2];
                  if (c2) {
                    var bsC = bsOptionPrice(Fref, K2, Tref, (c2.iv || 65) / 100, true);
                    c2.anchorBs = bsC.price;
                    c2.intrinsic = Number(bsC.intrinsic.toFixed(decOpt));
                    c2.timeVal = Number(Math.max(0, c2.mark - bsC.intrinsic).toFixed(decOpt));
                    if (!c2.thetaDay) c2.thetaDay = bsC.thetaDay;
                  }
                  if (p2) {
                    var bsP = bsOptionPrice(Fref, K2, Tref, (p2.iv || 65) / 100, false);
                    p2.anchorBs = bsP.price;
                    p2.intrinsic = Number(bsP.intrinsic.toFixed(decOpt));
                    p2.timeVal = Number(Math.max(0, p2.mark - bsP.intrinsic).toFixed(decOpt));
                    if (!p2.thetaDay) p2.thetaDay = bsP.thetaDay;
                  }
                }
              });

              optState.expiries = expArr.slice(0, 10);
              optState.contractsByExp = map;
              if (!map[optState.selectedExp]) optState.selectedExp = optState.expiries[0].code;
              optState.lastFetchMs = Date.now();
              if (optState.open) {
                renderOptionChainUi();
                subscribeVisibleAtmOptionsWs();
              }
              if (!silent) showSmartToast('✓ Delta Live Option Chain (' + optState.underlying + ') synced');
              return;
            }
          }
        } catch (e) {}
      }
    }

    /* Instantly recalculate EVERY strike in the active Option Chain for current Live OR Replay Spot & Expiry */
    function repriceActiveOptionChainNow() {
      var und = optState.underlying;
      var grp = optState.contractsByExp[optState.selectedExp];
      if (!grp || !grp.strikes.length) return;
      var isRpl = !!(replayState.active && replayState.phase !== 'cut');
      var nowMs = getOptRefNowMs();

      /* In Replay mode, if selected expiry is already expired before simTime, pick first future expiry */
      if (isRpl && grp.expTs <= nowMs + 60000) {
        for (var ei = 0; ei < optState.expiries.length; ei++) {
          if (optState.expiries[ei].ts > nowMs + 300000) {
            optState.selectedExp = optState.expiries[ei].code;
            grp = optState.contractsByExp[optState.selectedExp];
            break;
          }
        }
      }

      var spot = getLiveUnderlyingSpot(und);
      var fwdBasis = isRpl ? 0 : (grp.forwardBasis || 0);
      for (var i = 0; i < grp.strikes.length; i++) {
        var K = grp.strikes[i];
        if (grp.calls[K]) repriceOptContract(grp.calls[K], spot, fwdBasis, nowMs, isRpl);
        if (grp.puts[K])  repriceOptContract(grp.puts[K],  spot, fwdBasis, nowMs, isRpl);
      }
    }

    function updateOptTteLabel() {
      if (!optState.open || !elOcTteLbl) return;
      var grp = optState.contractsByExp[optState.selectedExp];
      if (grp && grp.expTs) {
        elOcTteLbl.textContent = 'Exp ' + fmtDeltaTte(grp.expTs);
      }
    }

    function startOptLiveTimers() {
      stopOptLiveTimers();
      optState.pollTimer = setInterval(function() {
        if (optState.open && !(replayState.active && replayState.phase !== 'cut')) {
          loadDeltaOptionChain(optState.underlying, true);
        }
      }, 2800);
      optState.tteTimer = setInterval(updateOptTteLabel, 1000);
    }

    function stopOptLiveTimers() {
      if (optState.pollTimer) { clearInterval(optState.pollTimer); optState.pollTimer = null; }
      if (optState.tteTimer)  { clearInterval(optState.tteTimer);  optState.tteTimer = null; }
    }

    var ocScrollDriver = null;
    var ocScrollLockTimer = null;
    var ocListenersBound = false;

    function setOcScrollDriver(drv) {
      ocScrollDriver = drv;
      if (ocScrollLockTimer) clearTimeout(ocScrollLockTimer);
      ocScrollLockTimer = setTimeout(function() { ocScrollDriver = null; }, 110);
    }

    function bindOcMirrorScrollListeners() {
      if (ocListenersBound) return;
      var elC = document.getElementById('ocCallBodyScroll');
      var elP = document.getElementById('ocPutBodyScroll');
      if (!elC || !elP) return;
      ocListenersBound = true;
      elC.addEventListener('scroll', function() { syncOcSideFrom('call'); }, { passive: true });
      elP.addEventListener('scroll', function() { syncOcSideFrom('put'); }, { passive: true });
    }

    function syncOcSideFrom(driverSide) {
      var elC = document.getElementById('ocCallBodyScroll');
      var elP = document.getElementById('ocPutBodyScroll');
      var elCH = document.getElementById('ocCallHeadScroll');
      var elPH = document.getElementById('ocPutHeadScroll');
      if (!elC || !elP) return;
      if (ocScrollDriver && ocScrollDriver !== driverSide) return;
      setOcScrollDriver(driverSide);
      var maxC = Math.max(0, elC.scrollWidth - elC.clientWidth);
      var maxP = Math.max(0, elP.scrollWidth - elP.clientWidth);
      if (driverSide === 'call') {
        var cSL = elC.scrollLeft;
        if (elCH) elCH.scrollLeft = cSL;
        if (optState.mirrorSync) {
          var targetP = Math.max(0, Math.min(maxP, maxC - cSL));
          if (Math.abs(elP.scrollLeft - targetP) > 0.5) elP.scrollLeft = targetP;
          if (elPH) elPH.scrollLeft = elP.scrollLeft;
        }
      } else {
        var pSL = elP.scrollLeft;
        if (elPH) elPH.scrollLeft = pSL;
        if (optState.mirrorSync) {
          var targetC = Math.max(0, Math.min(maxC, maxC - pSL));
          if (Math.abs(elC.scrollLeft - targetC) > 0.5) elC.scrollLeft = targetC;
          if (elCH) elCH.scrollLeft = elC.scrollLeft;
        }
      }
    }

    window.toggleOptMirrorSync = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      optState.mirrorSync = !optState.mirrorSync;
      var sBtn = document.getElementById('ocSyncBtn');
      if (sBtn) {
        sBtn.classList.toggle('free', !optState.mirrorSync);
        sBtn.textContent = optState.mirrorSync ? '⇄ सिंक ON' : '⇄ अलग स्लाइड';
      }
      if (optState.mirrorSync) {
        ocScrollDriver = null;
        syncOcSideFrom('put');
      }
      showSmartToast(optState.mirrorSync ? '⇄ दोनों तरफ बराबर मिरर स्लाइड चालू' : '⇄ कॉल व पुट अलग-अलग स्लाइड चालू');
    };

    function centerOptViewport(includeVertical) {
      bindOcMirrorScrollListeners();
      var elC = document.getElementById('ocCallBodyScroll');
      var elP = document.getElementById('ocPutBodyScroll');
      var elCH = document.getElementById('ocCallHeadScroll');
      var elPH = document.getElementById('ocPutHeadScroll');

      /* Position OI & Mark right next to the Locked Center Strike on BOTH sides (d = 0) */
      if (elC && elP) {
        ocScrollDriver = 'init';
        var maxC = Math.max(0, elC.scrollWidth - elC.clientWidth);
        elC.scrollLeft = maxC;
        elP.scrollLeft = 0;
        if (elCH) elCH.scrollLeft = maxC;
        if (elPH) elPH.scrollLeft = 0;
        setTimeout(function() { if (ocScrollDriver === 'init') ocScrollDriver = null; }, 60);
      }

      if (includeVertical && elOcViewport) {
        var spotEl = document.getElementById('ocSpotDividerLine');
        if (spotEl) {
          var vh = elOcViewport.clientHeight || 360;
          elOcViewport.scrollTop = Math.max(0, Math.round(spotEl.offsetTop - vh * 0.48));
        }
      }
    }

    window.scrollOptSide = function(where, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      bindOcMirrorScrollListeners();
      var elC = document.getElementById('ocCallBodyScroll');
      var elP = document.getElementById('ocPutBodyScroll');
      var elCH = document.getElementById('ocCallHeadScroll');
      var elPH = document.getElementById('ocPutHeadScroll');
      if (!elC || !elP) return;

      var maxC = Math.max(0, elC.scrollWidth - elC.clientWidth);
      var maxP = Math.max(0, elP.scrollWidth - elP.clientWidth);
      ocScrollDriver = 'btn';

      if (where === 'center') {
        try { elC.scrollTo({ left: maxC, behavior: 'smooth' }); } catch (e) { elC.scrollLeft = maxC; }
        try { elP.scrollTo({ left: 0, behavior: 'smooth' }); } catch (e) { elP.scrollLeft = 0; }
        if (elCH) elCH.scrollLeft = maxC;
        if (elPH) elPH.scrollLeft = 0;
        var spotEl = document.getElementById('ocSpotDividerLine');
        if (spotEl && elOcViewport) {
          var vh = elOcViewport.clientHeight || 360;
          try { elOcViewport.scrollTo({ top: Math.max(0, Math.round(spotEl.offsetTop - vh * 0.48)), behavior: 'smooth' }); }
          catch (e2) { elOcViewport.scrollTop = Math.max(0, Math.round(spotEl.offsetTop - vh * 0.48)); }
        }
      } else if (where === 'calls') {
        try { elC.scrollTo({ left: 0, behavior: 'smooth' }); } catch (e) { elC.scrollLeft = 0; }
        if (elCH) elCH.scrollLeft = 0;
        if (optState.mirrorSync) {
          try { elP.scrollTo({ left: maxP, behavior: 'smooth' }); } catch (e) { elP.scrollLeft = maxP; }
          if (elPH) elPH.scrollLeft = maxP;
        }
      } else if (where === 'puts') {
        try { elP.scrollTo({ left: maxP, behavior: 'smooth' }); } catch (e) { elP.scrollLeft = maxP; }
        if (elPH) elPH.scrollLeft = maxP;
        if (optState.mirrorSync) {
          try { elC.scrollTo({ left: 0, behavior: 'smooth' }); } catch (e) { elC.scrollLeft = 0; }
          if (elCH) elCH.scrollLeft = 0;
        }
      }
      setTimeout(function() { if (ocScrollDriver === 'btn') ocScrollDriver = null; }, 320);
    };

    function renderOptActionFooter() {
      if (!elOcActionFooter) return;
      if (!optState.selectedOptKey) {
        elOcActionFooter.classList.remove('open');
        elOcActionFooter.innerHTML = '';
        return;
      }
      var grp = optState.contractsByExp[optState.selectedExp];
      if (!grp) { elOcActionFooter.classList.remove('open'); return; }
      var parts = optState.selectedOptKey.split('|');
      var cp = parts[0], K = Number(parts[1]);
      var selO = (cp === 'C') ? grp.calls[K] : grp.puts[K];
      if (!selO) { elOcActionFooter.classList.remove('open'); return; }

      var decOpt = optState.underlying === 'BTC' ? 1 : 2;
      var spot = getLiveUnderlyingSpot(optState.underlying);
      var isRpl = !!(replayState.active && replayState.phase !== 'cut');
      var inrPx = selO.mark * USD_INR;
      var distPx = selO.strike - spot;
      var distPct = spot > 0 ? (distPx / spot) * 100 : 0;
      var moneyTag = Math.abs(distPct) < 0.25 ? 'ATM' : ((selO.isCall ? (spot > selO.strike) : (spot < selO.strike)) ? 'ITM' : 'OTM');
      var intr = isFinite(selO.intrinsic) ? selO.intrinsic : (selO.isCall ? Math.max(0, spot - selO.strike) : Math.max(0, selO.strike - spot));
      var tVal = Math.max(0, selO.mark - intr);
      var thetaStr = isFinite(selO.thetaDay) ? ('-$' + Math.abs(selO.thetaDay).toFixed(1) + '/d') : '--';

      elOcActionFooter.innerHTML =
        '<div class="oc-act-top">' +
          '<span class="oc-act-sym">' +
            '<span class="mc-opt-tag ' + (selO.isCall ? 'call' : 'put') + '">' + (selO.isCall ? 'CALL' : 'PUT') + '</span>' +
            '<span>' + selO.symbol + '</span>' +
            '<span class="oc-mode-tag ' + (isRpl ? 'rpl' : 'live') + '">' + (isRpl ? 'REPLAY BS-76' : '● LIVE') + '</span>' +
          '</span>' +
          '<span class="oc-act-stats">$' + selO.mark.toFixed(decOpt) + ' (' + fmtInr(inrPx) + ')</span>' +
        '</div>' +
        '<div class="oc-act-breakdown">' +
          '<div><span class="oc-ab-k">Strike Dist (' + moneyTag + ')</span><span class="oc-ab-v gold">' + (distPx >= 0 ? '+' : '') + Math.round(distPx) + ' (' + (distPct >= 0 ? '+' : '') + distPct.toFixed(2) + '%)</span></div>' +
          '<div><span class="oc-ab-k">Intrinsic + Time</span><span class="oc-ab-v up">$' + intr.toFixed(decOpt) + ' + $' + tVal.toFixed(decOpt) + '</span></div>' +
          '<div><span class="oc-ab-k">Δ / Θ / IV</span><span class="oc-ab-v">' + (selO.delta >= 0 ? '+' : '') + Number(selO.delta || 0).toFixed(2) + ' · ' + thetaStr + ' · ' + Number(selO.iv || 0).toFixed(0) + '%</span></div>' +
        '</div>' +
        '<div class="oc-act-btns">' +
          '<button class="oc-open-chart-btn ' + (selO.isCall ? '' : 'put') + '" onclick="openOptionInSplitChart(\'' + selO.symbol + '\',false,event)">📈 Open Chart (Split)</button>' +
          '<button class="oc-full-chart-btn" onclick="openOptionInSplitChart(\'' + selO.symbol + '\',true,event)">⤢ Single Screen</button>' +
          '<button class="wl-icon-act" onclick="selectOptContract(null,0,event)" title="Dismiss">✕</button>' +
        '</div>';
      elOcActionFooter.classList.add('open');
    }

    function renderOptionChainUi() {
      bindOcMirrorScrollListeners();
      var elCallRows = document.getElementById('ocCallRows');
      var elStrikeRows = document.getElementById('ocStrikeRows');
      var elPutRows = document.getElementById('ocPutRows');
      var elLoadMsg = document.getElementById('ocLoadingMsg');
      var elCScroll = document.getElementById('ocCallBodyScroll');
      var elPScroll = document.getElementById('ocPutBodyScroll');
      var elCHScroll = document.getElementById('ocCallHeadScroll');
      var elPHScroll = document.getElementById('ocPutHeadScroll');
      if (!elCallRows || !elStrikeRows || !elPutRows) return;

      var und = optState.underlying;
      var spot = getLiveUnderlyingSpot(und);
      var decOpt = und === 'BTC' ? 1 : 2;
      var isRpl = !!(replayState.active && replayState.phase !== 'cut');

      var prevCallSL = elCScroll ? elCScroll.scrollLeft : 0;
      var prevPutSL = elPScroll ? elPScroll.scrollLeft : 0;
      var prevST = elOcViewport ? elOcViewport.scrollTop : 0;

      var bBtc = document.getElementById('ocUnd_BTC');
      var bEth = document.getElementById('ocUnd_ETH');
      if (bBtc) bBtc.classList.toggle('active', und === 'BTC');
      if (bEth) bEth.classList.toggle('active', und === 'ETH');
      var sBtn = document.getElementById('ocSyncBtn');
      if (sBtn) {
        sBtn.classList.toggle('free', !optState.mirrorSync);
        sBtn.textContent = optState.mirrorSync ? '⇄ सिंक ON' : '⇄ अलग स्लाइड';
      }
      if (elOcSpotLbl) elOcSpotLbl.textContent = (isRpl ? '⏪ ' : '') + und + ' $' + fmtPrice(spot, und + 'USD', false);
      ['ocUnitC1','ocUnitC2','ocUnitP1','ocUnitP2'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.textContent = und;
      });

      if (elOcRangeBtn) {
        elOcRangeBtn.textContent = optState.rangeMode === 'auto_oi' ? 'AUTO OI' : (optState.rangeMode === 'all' ? 'ALL' : 'ATM ±7');
      }

      /* Render Expiry Tabs */
      if (elOcExpTabs) {
        elOcExpTabs.innerHTML = optState.expiries.map(function(ex) {
          return '<button class="oc-exp-btn ' + (ex.code === optState.selectedExp ? 'active' : '') + '" onclick="setOptExpiry(\'' + ex.code + '\',event)">' + ex.label + '</button>';
        }).join('');
      }

      var grp = optState.contractsByExp[optState.selectedExp];
      if (!grp || !grp.strikes.length) {
        if (elLoadMsg) elLoadMsg.style.display = 'block';
        if (elOcTableBody) elOcTableBody.style.display = 'none';
        return;
      }
      if (elLoadMsg) elLoadMsg.style.display = 'none';
      if (elOcTableBody) elOcTableBody.style.display = 'grid';
      updateOptTteLabel();

      var allStrikes = grp.strikes;

      var minOiIdx = -1, maxOiIdx = -1;
      var maxCallOi = 0, maxPutOi = 0;
      var atmIdx = 0, bestDiff = Infinity;

      for (var ai = 0; ai < allStrikes.length; ai++) {
        var sk = allStrikes[ai];
        var df = Math.abs(sk - spot);
        if (df < bestDiff) { bestDiff = df; atmIdx = ai; }

        var cTmp = grp.calls[sk], pTmp = grp.puts[sk];
        var cOi = cTmp ? (cTmp.oiUsd || 0) : 0;
        var pOi = pTmp ? (pTmp.oiUsd || 0) : 0;
        if (cOi > maxCallOi) maxCallOi = cOi;
        if (pOi > maxPutOi) maxPutOi = pOi;
        if (cOi > 0 || pOi > 0) {
          if (minOiIdx === -1) minOiIdx = ai;
          maxOiIdx = ai;
        }
      }

      var viewStrikes;
      if (optState.rangeMode === 'all') {
        viewStrikes = allStrikes;
      } else if (optState.rangeMode === 'atm') {
        viewStrikes = allStrikes.slice(Math.max(0, atmIdx - 7), Math.min(allStrikes.length, atmIdx + 8));
      } else {
        if (minOiIdx !== -1 && maxOiIdx !== -1) {
          var loI = Math.min(minOiIdx, Math.max(0, atmIdx - 5));
          var hiI = Math.max(maxOiIdx, Math.min(allStrikes.length - 1, atmIdx + 5));
          viewStrikes = allStrikes.slice(loI, hiI + 1);
        } else {
          viewStrikes = allStrikes;
        }
      }

      if (elOcOiRangeBadge && viewStrikes.length) {
        var loK = minOiIdx !== -1 ? allStrikes[minOiIdx] : viewStrikes[0];
        var hiK = maxOiIdx !== -1 ? allStrikes[maxOiIdx] : viewStrikes[viewStrikes.length - 1];
        elOcOiRangeBadge.textContent = (isRpl ? 'RPL ' : 'OI ') + loK.toLocaleString('en-US') + '–' + hiK.toLocaleString('en-US');
      }

      var maxBarRef = Math.max(1, maxCallOi, maxPutOi);
      var atmStrike = allStrikes[atmIdx];
      var callHtml = '';
      var strikeHtml = '';
      var putHtml = '';
      var spotInserted = false;

      for (var i = 0; i < viewStrikes.length; i++) {
        var K = viewStrikes[i];
        if (!spotInserted && K >= spot) {
          spotInserted = true;
          callHtml   += '<div class="oc-spot-line"></div>';
          strikeHtml += '<div id="ocSpotDividerLine" class="oc-spot-line"></div>';
          putHtml    += '<div class="oc-spot-line"></div>';
        }
        var cObj = grp.calls[K] || null;
        var pObj = grp.puts[K] || null;
        var cItm = K < spot;
        var pItm = K > spot;
        var cSel = optState.selectedOptKey === ('C|' + K);
        var pSel = optState.selectedOptKey === ('P|' + K);

        var cCls = 'oc-cell oc-call-zone ' + (cObj ? (cItm ? 'itm ' : '') : 'empty ') + (cSel ? 'selected' : '');
        var pCls = 'oc-cell oc-put-zone '  + (pObj ? (pItm ? 'itm ' : '') : 'empty ') + (pSel ? 'selected' : '');
        var cClick = cObj ? (' onclick="selectOptContract(\'C\',' + K + ',event)"') : '';
        var pClick = pObj ? (' onclick="selectOptContract(\'P\',' + K + ',event)"') : '';

        var cOiW = (cObj && cObj.oiUsd > 0) ? Math.max(4, Math.min(96, Math.round((cObj.oiUsd / maxBarRef) * 96))) : 0;
        var pOiW = (pObj && pObj.oiUsd > 0) ? Math.max(4, Math.min(96, Math.round((pObj.oiUsd / maxBarRef) * 96))) : 0;
        var cIsMax = cObj && maxCallOi > 0 && cObj.oiUsd >= maxCallOi * 0.999;
        var pIsMax = pObj && maxPutOi > 0 && pObj.oiUsd >= maxPutOi * 0.999;

        /* CALLS MIRROR ORDER (Outer -> Inner toward Strike): Ask Qty | Bid Qty | Ask | Bid | Mark | OI */
        callHtml += '<div class="oc-row oc-side-cols-call">' +
          '<div class="' + cCls + '"' + cClick + '><span class="oc-qty-v">' + (cObj ? fmtDeltaQty(cObj.askQty) : '') + '</span></div>' +
          '<div class="' + cCls + '"' + cClick + '><span class="oc-qty-v">' + (cObj ? fmtDeltaQty(cObj.bidQty) : '') + '</span></div>' +
          '<div class="' + cCls + '"' + cClick + '>' + (cObj ? ('<span class="oc-ask-p">' + (cObj.ask > 0 ? '$' + cObj.ask.toFixed(decOpt) : '--') + '</span><span class="oc-iv-sub">' + (cObj.askIv > 0 ? cObj.askIv.toFixed(1) + '%' : '--') + '</span>') : '') + '</div>' +
          '<div class="' + cCls + '"' + cClick + '>' + (cObj ? ('<span class="oc-bid-p">' + (cObj.bid > 0 ? '$' + cObj.bid.toFixed(decOpt) : '--') + '</span><span class="oc-iv-sub">' + (cObj.bidIv > 0 ? cObj.bidIv.toFixed(1) + '%' : '--') + '</span>') : '') + '</div>' +
          '<div class="' + cCls + '"' + cClick + '>' + (cObj ? ('<span class="oc-mrk-p">$' + cObj.mark.toFixed(decOpt) + '</span><span class="oc-iv-sub">' + (cObj.iv > 0 ? cObj.iv.toFixed(1) + '%' : '--') + '</span>') : '') + '</div>' +
          '<div class="' + cCls + ' oc-oi-cell"' + cClick + '>' +
            (cOiW > 0 ? ('<span class="oc-oi-bar call" style="width:' + cOiW + '%;"></span>') : '') +
            '<span class="oc-oi-txt ' + (cIsMax ? 'oc-oi-max' : '') + '">' + (cObj ? fmtDeltaOiUsd(cObj.oiUsd) : '') + '</span>' +
          '</div>' +
        '</div>';

        /* CENTER LOCKED STRIKE */
        strikeHtml += '<div class="oc-cell oc-strike-cell ' + (K === atmStrike ? 'atm' : '') + '">' + K + '</div>';

        /* PUTS MIRROR ORDER (Inner away from Strike -> Outer): OI | Mark | Bid | Ask | Bid Qty | Ask Qty */
        putHtml += '<div class="oc-row oc-side-cols-put">' +
          '<div class="' + pCls + ' oc-oi-cell put"' + pClick + '>' +
            (pOiW > 0 ? ('<span class="oc-oi-bar put" style="width:' + pOiW + '%;"></span>') : '') +
            '<span class="oc-oi-txt ' + (pIsMax ? 'oc-oi-max' : '') + '">' + (pObj ? fmtDeltaOiUsd(pObj.oiUsd) : '') + '</span>' +
          '</div>' +
          '<div class="' + pCls + '"' + pClick + '>' + (pObj ? ('<span class="oc-mrk-p">$' + pObj.mark.toFixed(decOpt) + '</span><span class="oc-iv-sub">' + (pObj.iv > 0 ? pObj.iv.toFixed(1) + '%' : '--') + '</span>') : '') + '</div>' +
          '<div class="' + pCls + '"' + pClick + '>' + (pObj ? ('<span class="oc-bid-p">' + (pObj.bid > 0 ? '$' + pObj.bid.toFixed(decOpt) : '--') + '</span><span class="oc-iv-sub">' + (pObj.bidIv > 0 ? pObj.bidIv.toFixed(1) + '%' : '--') + '</span>') : '') + '</div>' +
          '<div class="' + pCls + '"' + pClick + '>' + (pObj ? ('<span class="oc-ask-p">' + (pObj.ask > 0 ? '$' + pObj.ask.toFixed(decOpt) : '--') + '</span><span class="oc-iv-sub">' + (pObj.askIv > 0 ? pObj.askIv.toFixed(1) + '%' : '--') + '</span>') : '') + '</div>' +
          '<div class="' + pCls + '"' + pClick + '><span class="oc-qty-v">' + (pObj ? fmtDeltaQty(pObj.bidQty) : '') + '</span></div>' +
          '<div class="' + pCls + '"' + pClick + '><span class="oc-qty-v">' + (pObj ? fmtDeltaQty(pObj.askQty) : '') + '</span></div>' +
        '</div>';
      }

      if (!spotInserted) {
        callHtml   += '<div class="oc-spot-line"></div>';
        strikeHtml += '<div id="ocSpotDividerLine" class="oc-spot-line"></div>';
        putHtml    += '<div class="oc-spot-line"></div>';
      }

      elCallRows.innerHTML = callHtml;
      elStrikeRows.innerHTML = strikeHtml;
      elPutRows.innerHTML = putHtml;
      renderOptActionFooter();

      if (optState.needCenterScroll) {
        optState.needCenterScroll = false;
        requestAnimationFrame(function() { centerOptViewport(true); });
      } else {
        if (elCScroll) elCScroll.scrollLeft = prevCallSL;
        if (elPScroll) elPScroll.scrollLeft = prevPutSL;
        if (elCHScroll) elCHScroll.scrollLeft = prevCallSL;
        if (elPHScroll) elPHScroll.scrollLeft = prevPutSL;
        if (elOcViewport) elOcViewport.scrollTop = prevST;
      }
    }

    function findOptObjBySymbol(sym) {
      var exKeys = Object.keys(optState.contractsByExp);
      for (var i = 0; i < exKeys.length; i++) {
        var grp = optState.contractsByExp[exKeys[i]];
        if (!grp) continue;
        for (var j = 0; j < grp.strikes.length; j++) {
          var K = grp.strikes[j];
          if (grp.calls[K] && grp.calls[K].symbol === sym) {
            grp.calls[K].forwardBasis = grp.forwardBasis || 0;
            return grp.calls[K];
          }
          if (grp.puts[K] && grp.puts[K].symbol === sym) {
            grp.puts[K].forwardBasis = grp.forwardBasis || 0;
            return grp.puts[K];
          }
        }
      }
      return parseDeltaOptSymbol(sym);
    }

    /* ---------- OPTION CHAIN HANDLERS ---------- */
    window.toggleOptionChain = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (replayState.active) {
        showSmartToast('⛔ रीप्ले केवल फ्यूचर्स (DSMAUTOBOT + ST 100,1) के लिए है — ऑप्शन के लिए लाइव चार्ट पर लौटें');
        return;
      }
      optState.open = !optState.open;
      if (optState.open) {
        closeAllPopovers();
        closeWalletModal();
        if (typeof autoTradeOpen !== 'undefined' && autoTradeOpen) closeAutoTradePanel();
        closeDrawSettings();
        closeAutoStratPop();
        if (typeof calcOpen !== 'undefined' && calcOpen) closeCalcPanel();
        if (typeof newsOpen !== 'undefined' && newsOpen) closeNewsPanel();
        if (typeof brokerOpen !== 'undefined' && brokerOpen) closeBrokerPanel();
        optState.underlying = currentSym === 'ETHUSD' ? 'ETH' : 'BTC';
        optState.needCenterScroll = true;
        if (elOptChainBtn) elOptChainBtn.classList.add('active');
        if (elOptChainPanel) elOptChainPanel.classList.toggle('patti-closed', !pattiOpen);
        if (elOptChainBackdrop) elOptChainBackdrop.classList.add('open');
        loadDeltaOptionChain(optState.underlying, true);
        renderOptionChainUi();
        startOptLiveTimers();
        if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
      } else {
        closeOptionChain();
      }
    };

    function closeOptionChain(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      optState.open = false;
      stopOptLiveTimers();
      if (elOptChainBtn) elOptChainBtn.classList.remove('active');
      if (elOptChainBackdrop) elOptChainBackdrop.classList.remove('open');
    }
    window.closeOptionChain = closeOptionChain;

    window.setOptUnderlying = function(und, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      optState.underlying = und;
      optState.selectedOptKey = null;
      optState.expiries = [];
      optState.contractsByExp = {};
      optState.needCenterScroll = true;
      loadDeltaOptionChain(und, false);
      renderOptionChainUi();
    };

    window.setOptExpiry = function(code, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      optState.selectedExp = code;
      optState.selectedOptKey = null;
      optState.needCenterScroll = true;
      repriceActiveOptionChainNow();
      renderOptionChainUi();
      subscribeVisibleAtmOptionsWs();
    };

    window.toggleOptStrikeRange = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (optState.rangeMode === 'auto_oi') optState.rangeMode = 'all';
      else if (optState.rangeMode === 'all') optState.rangeMode = 'atm';
      else optState.rangeMode = 'auto_oi';
      optState.needCenterScroll = true;
      renderOptionChainUi();
      showSmartToast(optState.rangeMode === 'auto_oi' ? '🎯 Auto Active OI Range' : (optState.rangeMode === 'all' ? '📋 All Delta Strikes' : '⚡ ATM ±7 Strikes'));
    };

    window.refreshOptionChain = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      loadDeltaOptionChain(optState.underlying, false);
    };

    window.selectOptContract = function(cp, strike, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!cp) {
        optState.selectedOptKey = null;
      } else {
        var key = cp + '|' + strike;
        optState.selectedOptKey = (optState.selectedOptKey === key) ? null : key;
      }
      renderOptionChainUi();
    };

    /* Register Option Contract as a First-Class Symbol in SYMBOLS so ALL Futures Pro tools work on it! */
    function registerOptionSymbol(optSym, optMeta) {
      var meta = optMeta || findOptObjBySymbol(optSym) || parseDeltaOptSymbol(optSym);
      if (!meta || !meta.und) return null;
      var dec = meta.und === 'ETH' ? 2 : 1;
      var cSize = meta.und === 'ETH' ? 0.01 : 0.001;
      var px = Number(meta.mark || 100);
      if (!SYMBOLS[optSym]) {
        SYMBOLS[optSym] = {
          id: optSym,
          name: meta.und + ' ' + meta.strike + ' ' + (meta.isCall ? 'CALL' : 'PUT') + ' (' + (meta.expLabel || meta.expCode) + ')',
          exch: 'Delta Opt',
          cur: '$',
          dec: dec,
          contractSize: cSize,
          slBuf: Math.max(1, Number((px * 0.025).toFixed(dec))),
          isOpt: true,
          und: meta.und,
          isCall: meta.isCall,
          strike: meta.strike,
          expTs: meta.expTs,
          optMeta: meta,
          price: px,
          open24: px,
          chg24: 0,
          seed: px
        };
      } else {
        SYMBOLS[optSym].optMeta = meta;
        if (px > 0) SYMBOLS[optSym].price = px;
      }
      if (!drawingsBySym[optSym]) drawingsBySym[optSym] = [];
      return SYMBOLS[optSym];
    }

    window.returnToUnderlyingFutures = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var s = getSymObj();
      var targetFut = (s.und === 'ETH') ? 'ETHUSD' : 'BTCUSD';
      window.selectSym(targetFut);
      showSmartToast('📈 Back to ' + targetFut + ' Futures');
    };

    /* Open Tapped Option Directly in Split Screen OR Full Pro Single Screen */
    window.openOptionInSplitChart = function(optSym, startFullScreen, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (replayState.active) {
        showSmartToast('⛔ रीप्ले में ऑप्शन चार्ट बंद है — केवल फ्यूचर्स रीप्ले उपलब्ध है');
        return;
      }
      var optMeta = findOptObjBySymbol(optSym);
      registerOptionSymbol(optSym, optMeta);
      closeOptionChain();

      if (startFullScreen) {
        /* Full Single Screen -> Load Option natively in Main Pro #stage (100% of Futures Features + Bottom-to-Top Buy/Sell Drawer!) */
        maximizedExtraIdx = -1;
        if (multiLayout !== '1') applyMultiLayout('1');
        window.selectSym(optSym);
        showSmartToast('⤢ Full Pro Option Chart: ' + optSym);
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
        return;
      }

      /* Split Screen: Pane 1 = Futures (or current main), Pane 2 = Option with Bottom-to-Top Slide-Up Buy/Sell/Limit Drawer */
      var splitId = (window.innerWidth >= window.innerHeight) ? '2V' : '2H';
      if (multiLayout === '1') {
        applyMultiLayout(splitId, [{ sym: optSym, tf: currentTf, isOpt: true, optMeta: optMeta }]);
      } else {
        if (extraPanes.length) {
          setExtraPaneSymbol(0, optSym, true, optMeta);
        } else {
          applyMultiLayout(splitId, [{ sym: optSym, tf: currentTf, isOpt: true, optMeta: optMeta }]);
        }
      }
      maximizedExtraIdx = -1;
      applyPaneGeometry();
      showSmartToast('◫ Split Screen: ' + currentSym + ' + ' + optSym);
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
    };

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

    function applyPaneGeometry() {
      var lay = MULTI_MAP[multiLayout] || MULTI_LAYOUTS[0];
      var b0 = lay.boxes[0];

      /* Pane 1 (#stage) exact layout box */
      if (multiLayout === '1') {
        elStage.style.left = '0';
        elStage.style.top = '0';
        elStage.style.width = '100vw';
        elStage.style.height = '100dvh';
      } else {
        elStage.style.left = b0.l + 'vw';
        elStage.style.top = b0.t + 'dvh';
        elStage.style.width = b0.w + 'vw';
        elStage.style.height = b0.h + 'dvh';
      }
      elStage.classList.toggle('pane-focused', multiLayout !== '1' && focusedPaneIdx === 0);

      /* Extra Panes exact layout boxes */
      for (var i = 0; i < extraPanes.length; i++) {
        var p = extraPanes[i];
        var box = lay.boxes[i + 1] || { l: 50, t: 0, w: 50, h: 100 };
        var isMax = (maximizedExtraIdx === i);
        p.el.classList.toggle('maximized', isMax);
        p.el.classList.toggle('pane-focused', focusedPaneIdx === (i + 1));
        if (!isMax) {
          p.el.style.left = box.l + 'vw';
          p.el.style.top = box.t + 'dvh';
          p.el.style.width = box.w + 'vw';
          p.el.style.height = box.h + 'dvh';
        }
        var maxBtn = document.getElementById('mcMaxBtn_' + p.uid);
        if (maxBtn) {
          maxBtn.textContent = isMax ? '◫ Split' : '⤢';
          maxBtn.title = isMax ? 'Back to Split Screen' : 'Expand to Single Full Screen';
        }
      }

      /* Resize all LightweightCharts instances cleanly after DOM layout settles */
      requestAnimationFrame(function() {
        if (lwChart && elStage) {
          lwChart.applyOptions({ width: elStage.clientWidth, height: elStage.clientHeight });
          updateLiveOverlay();
          renderDrawings();
        } else if (candles.length) {
          drawFallback();
        }
        resizeExtraPanes();
      });
    }

    function resizeExtraPanes() {
      for (var i = 0; i < extraPanes.length; i++) {
        var p = extraPanes[i];
        if (p.chart && p.chartBox) {
          var w = p.chartBox.clientWidth;
          var h = p.chartBox.clientHeight;
          if (w > 20 && h > 20) p.chart.applyOptions({ width: w, height: h });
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
              ['1m','3m','5m','15m','30m','1h','4h','1d'].map(function(t) {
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
      var start = end - baseSec * 140;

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
            if (parsed.length >= 4) {
              applyExtraPaneData(p, parsed);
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
              applyExtraPaneData(p, bArr);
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
      if (typeof window.v60SyncAutoChartCrosshair === 'function') window.v60SyncAutoChartCrosshair(null);
      if (isSyncingXh) return;
      isSyncingXh = true;
      try {
        if (sourceUid !== null && (inspectState.active || xh.visible)) {
          inspectState.active = false;
          inspectState.candleIdx = -1;
          xh.visible = false;
          xh.mode = 'draw';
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
          if (ep.inspectState.active || ep.xh.visible) {
            runInExtraPane(ep, function() {
              inspectState.active = false;
              inspectState.candleIdx = -1;
              xh.visible = false;
              xh.mode = 'draw';
              elCib.classList.remove('open');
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
