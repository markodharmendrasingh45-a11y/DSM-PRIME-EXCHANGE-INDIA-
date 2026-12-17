/* DSM PRIME EXCHANGE INDIA v59 — MODULE: chart_engine.js */
'use strict';

/* ================= INSTRUMENTS & TIMEFRAMES ================= */
    var USD_INR = 85;
    var SYMBOLS = {
      BTCUSD: { id: 'BTCUSD', name: 'Bitcoin Perpetual', exch: 'Delta', cur: '$', dec: 1, contractSize: 0.001, slBuf: 10, binSym: 'BTCUSDT', price: 46780.0, open24: 47200.0, chg24: -0.89, seed: 46780.0 },
      ETHUSD: { id: 'ETHUSD', name: 'Ethereum Perpetual', exch: 'Delta', cur: '$', dec: 2, contractSize: 0.01,  slBuf: 10, binSym: 'ETHUSDT', price: 1450.00, open24: 1470.00, chg24: -1.36, seed: 1450.00 }
    };
    var SYM_LIST = ['BTCUSD', 'ETHUSD'];

    var TIMEFRAMES = [
      { id: '1m',  label: '1m',  sec: 60,      deltaRes: '1m',  binRes: '1m',  wsNative: true,  intraday: true },
      { id: '3m',  label: '3m',  sec: 180,     deltaRes: '3m',  binRes: '3m',  wsNative: true,  intraday: true },
      { id: '5m',  label: '5m',  sec: 300,     deltaRes: '5m',  binRes: '5m',  wsNative: true,  intraday: true },
      { id: '10m', label: '10m', sec: 600,     deltaRes: '5m',  binRes: '5m',  wsNative: false, intraday: true,  aggSec: 600 },
      { id: '15m', label: '15m', sec: 900,     deltaRes: '15m', binRes: '15m', wsNative: true,  intraday: true },
      { id: '30m', label: '30m', sec: 1800,    deltaRes: '30m', binRes: '30m', wsNative: true,  intraday: true },
      { id: '45m', label: '45m', sec: 2700,    deltaRes: '15m', binRes: '15m', wsNative: false, intraday: true,  aggSec: 2700 },
      { id: '75m', label: '75m', sec: 4500,    deltaRes: '15m', binRes: '15m', wsNative: false, intraday: true,  aggSec: 4500 },
      { id: '1h',  label: '1h',  sec: 3600,    deltaRes: '1h',  binRes: '1h',  wsNative: true,  intraday: true },
      { id: '2h',  label: '2h',  sec: 7200,    deltaRes: '2h',  binRes: '2h',  wsNative: true,  intraday: true },
      { id: '4h',  label: '4h',  sec: 14400,   deltaRes: '4h',  binRes: '4h',  wsNative: true,  intraday: true },
      { id: '6h',  label: '6h',  sec: 21600,   deltaRes: '6h',  binRes: '6h',  wsNative: true,  intraday: true },
      { id: '12h', label: '12h', sec: 43200,   deltaRes: '12h', binRes: '12h', wsNative: true,  intraday: true },
      { id: '1d',  label: '1d',  sec: 86400,   deltaRes: '1d',  binRes: '1d',  wsNative: true,  intraday: false },
      { id: '1w',  label: '1w',  sec: 604800,  deltaRes: '1w',  binRes: '1w',  wsNative: true,  intraday: false },
      { id: '2w',  label: '2w',  sec: 1209600, deltaRes: '1w',  binRes: '1w',  wsNative: false, intraday: false, aggSec: 1209600 },
      { id: '1M',  label: '1M',  sec: 2592000, deltaRes: '1d',  binRes: '1M',  wsNative: false, intraday: false, isMonth: true }
    ];
    var TF_MAP = {};
    for (var ti = 0; ti < TIMEFRAMES.length; ti++) TF_MAP[TIMEFRAMES[ti].id] = TIMEFRAMES[ti];

    /* ================= ALL LINE DRAWING TOOLS ================= */
    var LINE_TOOLS = [
      { id: 'trend',   name: 'Trend Line',     short: 'TL', pts: 3, svg: '<line x1="4" y1="20" x2="20" y2="4"/><circle cx="4" cy="20" r="2" fill="currentColor"/><circle cx="20" cy="4" r="2" fill="currentColor"/>' },
      { id: 'ray',     name: 'Ray',            short: 'RY', pts: 2, svg: '<line x1="4" y1="20" x2="21" y2="3"/><circle cx="4" cy="20" r="2" fill="currentColor"/><polyline points="15 3 21 3 21 9"/>' },
      { id: 'ext',     name: 'Extended Line',  short: 'EX', pts: 2, svg: '<line x1="2" y1="22" x2="22" y2="2"/><circle cx="8" cy="16" r="2" fill="currentColor"/><circle cx="16" cy="8" r="2" fill="currentColor"/>' },
      { id: 'info',    name: 'Info Line',      short: 'IN', pts: 2, svg: '<line x1="4" y1="19" x2="19" y2="5"/><rect x="12" y="13" width="9" height="6" rx="1"/>' },
      { id: 'angle',   name: 'Trend Angle',    short: 'AN', pts: 2, svg: '<line x1="4" y1="19" x2="20" y2="19" stroke-dasharray="2 2"/><line x1="4" y1="19" x2="19" y2="5"/><path d="M11 19a7 7 0 0 0-2-5"/>' },
      { id: 'hline',   name: 'Horizontal Line',short: 'HL', pts: 1, svg: '<line x1="2" y1="12" x2="22" y2="12"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/>' },
      { id: 'hray',    name: 'Horizontal Ray', short: 'HR', pts: 1, svg: '<line x1="6" y1="12" x2="22" y2="12"/><circle cx="6" cy="12" r="2.2" fill="currentColor"/>' },
      { id: 'vline',   name: 'Vertical Line',  short: 'VL', pts: 1, svg: '<line x1="12" y1="2" x2="12" y2="22"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/>' },
      { id: 'cross',   name: 'Cross Line',     short: 'CR', pts: 1, svg: '<line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><circle cx="12" cy="12" r="2" fill="currentColor"/>' },
      { id: 'channel', name: 'Parallel Chnl',  short: 'CH', pts: 3, svg: '<line x1="3" y1="16" x2="18" y2="4"/><line x1="6" y1="20" x2="21" y2="8"/>' }
    ];
    var TOOL_MAP = {};
    for (var lti = 0; lti < LINE_TOOLS.length; lti++) TOOL_MAP[LINE_TOOLS[lti].id] = LINE_TOOLS[lti];
    TOOL_MAP.longpos  = { id: 'longpos',  name: 'Long Position 1:3',  short: 'LONG',  pts: 1, isPos: true };
    TOOL_MAP.shortpos  = { id: 'shortpos',  name: 'Short Position 1:3', short: 'SHORT', pts: 1, isPos: true };
    TOOL_MAP.entryline  = { id: 'entryline',  name: 'Manual Entry Line', short: 'ENT',   pts: 1 };
    TOOL_MAP.limitorder = { id: 'limitorder', name: 'Limit Order',       short: 'LIM',   pts: 1 };
    TOOL_MAP.mlong      = { id: 'mlong',      name: 'Measure Long (200%/200-400pt)', short: 'MLONG',  pts: 1, isMeasure: true, side: 'long' };
    TOOL_MAP.mshort     = { id: 'mshort',     name: 'Measure Short (200%/200-400pt)', short: 'MSHORT', pts: 1, isMeasure: true, side: 'short' };

    var DRAW_COLORS = ['#FFE047', '#FFFFFF', '#00FFAA', '#FF3355', '#00F0FF', '#4D9FFF', '#FF9F1C', '#E082FF'];

    var SVG_UNLOCKED = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.6"/></svg>';
    var SVG_LOCKED   = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

    /* ================= PERSISTENT STATE ================= */
    var currentSym = 'BTCUSD';
    var currentTf = '5m';
    var favMap = { BTCUSD: false, ETHUSD: false };
    var drawingsBySym = { BTCUSD: [], ETHUSD: [] };
    var snapMode = 'p1'; /* 'p1' = Auto-Snap Candle Low/High on 1st point, Free on 2nd | 'all' | 'off' */
    /* ================= ONE-TIME v34 CLEAN RESET (WIPE OLD WALLET & TRADES -> 5 × ₹500 @ 25x ISOLATED) ================= */
    try {
      if (window.__dsmLS.getItem('dsm_v34_100pct_25x_reset_v1') !== 'done') {
        var oldDrw = JSON.parse(window.__dsmLS.getItem('dsm_clean_drawings_v1') || '{}');
        if (oldDrw && typeof oldDrw === 'object') {
          Object.keys(oldDrw).forEach(function(k) {
            if (Array.isArray(oldDrw[k])) {
              oldDrw[k] = oldDrw[k].filter(function(d) {
                return d && d.type !== 'longpos' && d.type !== 'shortpos' && d.type !== 'limitorder';
              });
            }
          });
          window.__dsmLS.setItem('dsm_clean_drawings_v1', JSON.stringify(oldDrw));
        }
        window.__dsmLS.removeItem('dsm_clean_wallet_v1');
        window.__dsmLS.removeItem('dsm_autotrade_cfg_v3');
        window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify({ marginInr: 500, leverage: 25, strategy: 'st1001', autoTrail: true, autoExtend: true }));
        window.__dsmLS.setItem('dsm_v34_100pct_25x_reset_v1', 'done');
      }
      if (window.__dsmLS.getItem('dsm_v35_500_sep_reset_v1') !== 'done') {
        window.__dsmLS.removeItem('dsm_clean_wallet_v1');
        window.__dsmLS.setItem('dsm_v35_500_sep_reset_v1', 'done');
      }
      if (window.__dsmLS.getItem('dsm_v36_both_strats_reload_v1') !== 'done') {
        var oldAt36 = JSON.parse(window.__dsmLS.getItem('dsm_autotrade_cfg_v3') || 'null');
        if (oldAt36 && typeof oldAt36 === 'object') {
          oldAt36.strategies = { dsmautobot: true, st1001: true };
          window.__dsmLS.setItem('dsm_autotrade_cfg_v3', JSON.stringify(oldAt36));
        }
        var oldWl36 = JSON.parse(window.__dsmLS.getItem('dsm_clean_wallet_v1') || 'null');
        if (oldWl36 && typeof oldWl36 === 'object') {
          if (Number(oldWl36.fnoBalanceInr) === 2500) oldWl36.fnoBalanceInr = 500.00;
          oldWl36.autoReload500 = true;
          window.__dsmLS.setItem('dsm_clean_wallet_v1', JSON.stringify(oldWl36));
        }
        window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify({ marginInr: 500, leverage: 10, strategy: 'both', autoTrail: true, autoExtend: true }));
        window.__dsmLS.setItem('dsm_v36_both_strats_reload_v1', 'done');
      }
      if (window.__dsmLS.getItem('dsm_v37_lev10_max25_liq_v1') !== 'done') {
        var oldPc37 = JSON.parse(window.__dsmLS.getItem('dsm_clean_poscfg_v1') || 'null') || {};
        oldPc37.marginInr = Math.min(500, Math.max(20, Number(oldPc37.marginInr) || 500));
        oldPc37.leverage = 10;
        oldPc37.strategy = oldPc37.strategy || 'both';
        window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(oldPc37));
        var oldAt37 = JSON.parse(window.__dsmLS.getItem('dsm_autotrade_cfg_v3') || 'null');
        if (oldAt37 && typeof oldAt37 === 'object') {
          oldAt37.leverage = 10;
          oldAt37.calcBaseRiskPct = 2;
          window.__dsmLS.setItem('dsm_autotrade_cfg_v3', JSON.stringify(oldAt37));
        }
        window.__dsmLS.setItem('dsm_v37_lev10_max25_liq_v1', 'done');
      }
      if (window.__dsmLS.getItem('dsm_v38_dual500_merged_bot_v1') !== 'done') {
        var oldWl38 = JSON.parse(window.__dsmLS.getItem('dsm_clean_wallet_v1') || 'null') || {};
        oldWl38.manualBalanceInr = 500.00;
        oldWl38.fnoBalanceInr = 500.00;
        oldWl38.manualAutoReload500 = true;
        oldWl38.autoReload500 = true;
        oldWl38.manualRealizedPnlInr = 0.00;
        oldWl38.autoRealizedPnlInr = 0.00;
        window.__dsmLS.setItem('dsm_clean_wallet_v1', JSON.stringify(oldWl38));
        var oldAt38 = JSON.parse(window.__dsmLS.getItem('dsm_autotrade_cfg_v3') || 'null');
        if (oldAt38 && typeof oldAt38 === 'object') {
          oldAt38.strategies = { dsmautobot: true, st1001: true };
          oldAt38.mergedMode = true;
          window.__dsmLS.setItem('dsm_autotrade_cfg_v3', JSON.stringify(oldAt38));
        }
        window.__dsmLS.setItem('dsm_v38_dual500_merged_bot_v1', 'done');
      }
      if (window.__dsmLS.getItem('dsm_v39_real_50_50_opt2_fut10_v1') !== 'done') {
        var oldAt39 = JSON.parse(window.__dsmLS.getItem('dsm_autotrade_cfg_v3') || 'null');
        if (oldAt39 && typeof oldAt39 === 'object') {
          oldAt39.targetMode = 'both_50_50';
          oldAt39.useCalcRules = true;
          oldAt39.calcBaseRiskPct = 2;
          oldAt39.futBaseRiskPct = 10;
          oldAt39.futLeverage = 25;
          oldAt39.optPoolPct = 50;
          oldAt39.futPoolPct = 50;
          oldAt39.futCompoundingCarryInr = 0;
          oldAt39.futCompoundingStreak = 0;
          oldAt39.strategies = { dsmautobot: true, st1001: true };
          window.__dsmLS.setItem('dsm_autotrade_cfg_v3', JSON.stringify(oldAt39));
        }
        window.__dsmLS.setItem('dsm_v39_real_50_50_opt2_fut10_v1', 'done');
      }
      if (window.__dsmLS.getItem('dsm_v40_mtf_1h_fut_dyn_opt_analytics_v1') !== 'done') {
        var oldAt40 = JSON.parse(window.__dsmLS.getItem('dsm_autotrade_cfg_v3') || 'null');
        if (oldAt40 && typeof oldAt40 === 'object') {
          oldAt40.mtfSmartEnabled = true;
          oldAt40.futuresStrict1h = true;
          oldAt40.optionsDynamicTf = true;
          window.__dsmLS.setItem('dsm_autotrade_cfg_v3', JSON.stringify(oldAt40));
        }
        window.__dsmLS.setItem('dsm_v40_mtf_1h_fut_dyn_opt_analytics_v1', 'done');
      }
      if (window.__dsmLS.getItem('dsm_v28_clean_demo_bank_reset_v1') !== 'done') {
        /* Wipe stale pre-v28 demo ₹24 bank & fake option-vs-futures trades; NEVER touch Real Delta Bank or Chart Drawings! */
        window.__dsmLS.removeItem('dsm_clean_wallet_v1');
        var oldBk28 = JSON.parse(window.__dsmLS.getItem('dsm_compounding_bank_v1') || 'null');
        if (oldBk28 && typeof oldBk28 === 'object') {
          oldBk28.demo = { lockedInr: 0, totalDepositedInr: 0, totalUnlockedInr: 0, startFundInr: 500, autoRuleEnabled: true, triggerRoiPct: 200, withdrawSharePct: 100, ledger: [] };
          window.__dsmLS.setItem('dsm_compounding_bank_v1', JSON.stringify(oldBk28));
        }
        var oldSp28 = JSON.parse(window.__dsmLS.getItem('dsm_split3_state_v26') || 'null');
        if (oldSp28 && typeof oldSp28 === 'object') {
          delete oldSp28.chart;
          delete oldSp28.autoDemo;
          window.__dsmLS.setItem('dsm_split3_state_v26', JSON.stringify(oldSp28));
        }
        var oldAt28 = JSON.parse(window.__dsmLS.getItem('dsm_autotrade_cfg_v3') || 'null');
        if (oldAt28 && typeof oldAt28 === 'object') {
          oldAt28.positions = [];
          oldAt28.dailyPnlInr = 0;
          oldAt28.winsToday = 0;
          oldAt28.lossesToday = 0;
          oldAt28.consecLosses = 0;
          oldAt28.compoundingCarryInr = 0;
          oldAt28.compoundingStreak = 0;
          oldAt28.futCompoundingCarryInr = 0;
          oldAt28.futCompoundingStreak = 0;
          window.__dsmLS.setItem('dsm_autotrade_cfg_v3', JSON.stringify(oldAt28));
        }
        window.__dsmLS.setItem('dsm_v28_clean_demo_bank_reset_v1', 'done');
      }
    } catch (e) {}

    var posCfg = { marginInr: 500, leverage: 10, strategy: 'both', autoTrail: true, autoExtend: true };
    var autoStratOpen = false;
    var activePosId = null;
    var supertrendCache = [];
    var toastTimer = null;

    try {
      var sSym = window.__dsmLS.getItem('dsm_clean_sym_v1');
      if (sSym && SYMBOLS[sSym]) currentSym = sSym;
      var sTf = window.__dsmLS.getItem('dsm_clean_tf_v1');
      if (sTf && TF_MAP[sTf]) currentTf = sTf;
      var sFav = JSON.parse(window.__dsmLS.getItem('dsm_clean_fav_v1') || 'null');
      if (sFav && typeof sFav === 'object') Object.assign(favMap, sFav);
      var sSn = window.__dsmLS.getItem('dsm_clean_snap_v1');
      if (sSn === 'p1' || sSn === 'all' || sSn === 'off') snapMode = sSn;
      var sPc = JSON.parse(window.__dsmLS.getItem('dsm_clean_poscfg_v1') || 'null');
      if (sPc && typeof sPc === 'object') { Object.assign(posCfg, sPc); posCfg.leverage = Math.max(1, Math.min(25, Number(posCfg.leverage) || 10)); if (posCfg.strategy !== 'both' && posCfg.strategy !== 'dsmautobot' && posCfg.strategy !== 'st1001') posCfg.strategy = 'both'; }
      var sDr = JSON.parse(window.__dsmLS.getItem('dsm_clean_drawings_v1') || 'null');
      if (sDr && typeof sDr === 'object') {
        Object.keys(sDr).forEach(function(k) {
          if (Array.isArray(sDr[k])) {
            sDr[k].forEach(function(item) {
              if (item && (item.type === 'trend' || item.type === 'ray' || item.type === 'ext')) {
                item.extLeft = false;
                item.extRight = false;
              }
            });
            drawingsBySym[k] = sDr[k];
          }
        });
      }
    } catch (e) {}

    function saveDrawings() {
      try { window.__dsmLS.setItem('dsm_clean_drawings_v1', JSON.stringify(drawingsBySym)); } catch (e) {}
      updateDrawCountUi();
    }

    function getDrawingScopeKey() {
      var base = currentSym || 'BTCUSD';
      var prof = (typeof window.__DSM_APP_MODE === 'string' && window.__DSM_APP_MODE) ? window.__DSM_APP_MODE : 'manual';
      if (activeCtxPaneUid) return 'P_' + prof + '_PANE_' + activeCtxPaneUid + '_' + base;
      if (typeof replayState !== 'undefined' && replayState && replayState.active) return 'P_replay_' + base;
      if (prof === 'manual') return base;
      return 'P_' + prof + '_' + base;
    }
    function getDrawings() {
      var k = getDrawingScopeKey();
      if (!drawingsBySym[k]) drawingsBySym[k] = [];
      return drawingsBySym[k];
    }

    /* ================= RUNTIME STATE ================= */
    var lwChart = null;
    var candleSeries = null;
    var volumeSeries = null;
    var st100HaloSeries = null;
    var st100Series = null;
    var mainRenderRaf = 0;
    var candles = [];
    var ws = null;
    var activeWsCandlesChan = null;

    var pattiOpen = false;
    var tfMenuOpen = false;
    var symMenuOpen = false;
    var drawMenuOpen = false;
    var settingsOpen = false;
    var isHovering = false;
    var fetchToken = 0;

    /* Drawing & Thumb-Safe Crosshair State */
    var selectedId = null;
    var aimMode = null; /* null | 'place' | 'edit' */
    var activeToolId = null;
    var draftPoints = []; /* [{t, p}, ...] while placing */
    var editTarget = 'all'; /* 'all' | 0 | 1 | 2 */
    var xh = { x: 200, y: 150, rawX: 200, rawY: 150, visible: false, snapKind: null, snapCandleTime: null, snapPrice: null, mode: 'draw' };
    var inspectState = { active: false, candleIdx: -1, holdTimer: null };
    var magEntryFlash = { active: false, price: null, until: 0 };
    var lastTouchTs = 0;
    var lastSyncSig = '';

    /* DOM Cache */
    var elStage = document.getElementById('stage');
    var MAIN_STAGE_EL = elStage;
    var activeCtxPaneUid = null;  /* null = Main #stage; 'EPx' = running inside Extra Pane context */
    var loTargetPaneUid = null;   /* Which pane owns the open #limitOrderOverlay */
    var posTargetPaneUid = null;  /* Which pane owns #autoStratPop / #psychOverlay */
    var selTargetPaneUid = null;  /* Which pane owns #drawFloatBar / #drawSettingsPop */
    var aimTargetPaneUid = null;  /* Which pane owns #aimBar (place / edit) */
    var elDrawCanvas = document.getElementById('drawCanvas');
    var drawCtx = elDrawCanvas.getContext('2d');
    var elXhPrice = document.getElementById('xhPriceTag');
    var elXhTime = document.getElementById('xhTimeTag');

    var elLine = document.getElementById('liveLine');
    var elTag = document.getElementById('liveTag');
    var elPrice = document.getElementById('ltPrice');
    var elTimer = document.getElementById('ltTimer');

    var elPatti = document.getElementById('leftPatti');
    var elToggle = document.getElementById('pattiToggle');
    var elTfBtn = document.getElementById('tfBtn');
    var elTfPopover = document.getElementById('tfPopover');
    var elTfMiniLbl = document.getElementById('tfMiniLbl');
    var elTfPopCur = document.getElementById('tfPopCur');
    var elChartTypeBtn = document.getElementById('chartTypeBtn');
    var elChartTypePopover = document.getElementById('chartTypePopover');
    var elChartTypeMiniLbl = document.getElementById('chartTypeMiniLbl');
    var elHudChartTypePill = document.getElementById('hudChartTypePill');
    var chartTypeMenuOpen = false;
    var rawCandles = [];

    var elDrawBtn = document.getElementById('drawBtn');
    var elDrawPopover = document.getElementById('drawPopover');
    var elDrawMiniLbl = document.getElementById('drawMiniLbl');
    var elDrawCountTxt = document.getElementById('drawCountTxt');

    var elAimBar = document.getElementById('aimBar');
    var elAimHint = document.getElementById('aimHint');
    var elAimTargetBtn = document.getElementById('aimTargetBtn');
    var elAimConfirmBtn = document.getElementById('aimConfirmBtn');
    var elAimMagBtn = document.getElementById('aimMagBtn');

    var elFloatBar = document.getElementById('drawFloatBar');
    var elFltNarrowBtn = document.getElementById('fltNarrowBtn');
    var elFltWidenBtn = document.getElementById('fltWidenBtn');
    var elFltAimBtn = document.getElementById('fltAimBtn');
    var elFltSetBtn = document.getElementById('fltSetBtn');
    var elFltLockBtn = document.getElementById('fltLockBtn');
    var elSettingsPop = document.getElementById('drawSettingsPop');
    var elSettingsBody = document.getElementById('drawSettingsBody');
    var elSetTitle = document.getElementById('setTitle');
    var elPosDock = document.getElementById('posPnlDock');
    var elDockTopSlide = document.getElementById('dockTopSlide');
    var elDockTopLbl = document.getElementById('dockTopLbl');
    var elDockBotSlide = document.getElementById('dockBotSlide');
    var elDockBotLbl = document.getElementById('dockBotLbl');
    var elPosPnlBox = document.getElementById('posPnlBox');
    var elPosSideTag = document.getElementById('posSideTag');
    var elPosPnlVals = document.getElementById('posPnlVals');
    var elPosUsdVal = document.getElementById('posUsdVal');
    var elPosInrVal = document.getElementById('posInrVal');
    var elPosRoiVal = document.getElementById('posRoiVal');
    var elPosEntryVal = document.getElementById('posEntryVal');
    var elPosPnlMeta = document.getElementById('posPnlMeta');
    var elAutoStratBtn = document.getElementById('autoStratBtn');
    var elAutoStratPop = document.getElementById('autoStratPop');
    var elPsychOverlay = document.getElementById('psychOverlay');
    var elPsychVerdict = document.getElementById('psychVerdict');
    var elPsychGrid = document.getElementById('psychGrid');
    var elPsychReason = document.getElementById('psychReason');
    var elSmartToast = document.getElementById('smartToast');
    var elCib = document.getElementById('candleInspectBubble');
    var elCibName = document.getElementById('cibName');
    var elCibTime = document.getElementById('cibTime');
    var elCibStats = document.getElementById('cibStats');
    var elCibMove = document.getElementById('cibMove');
    var elCibVol = document.getElementById('cibVol');
    var elCibOhlc = document.getElementById('cibOhlc');
    var elXhPlusBtn = document.getElementById('xhPlusBtn');
    var elPendingLimitDock = document.getElementById('pendingLimitDock');
    var elLoOverlay = document.getElementById('limitOrderOverlay');
    var elLoCard = document.getElementById('limitOrderCard');
    var elLoHead = document.getElementById('loCardHead');
    var elXhOverReticle = document.getElementById('xhOverReticle');
    var elLoSymTitle = document.getElementById('loSymTitle');
    var elLoOrderBadge = document.getElementById('loOrderBadge');
    var elLoLiveSub = document.getElementById('loLiveSub');
    var elLoLongMain = document.getElementById('loLongMain');
    var elLoLongSub = document.getElementById('loLongSub');
    var elLoShortMain = document.getElementById('loShortMain');
    var elLoShortSub = document.getElementById('loShortSub');
    var elLoPxLbl = document.getElementById('loPxLbl');
    var elLoDistTxt = document.getElementById('loDistTxt');
    var elLoPriceInp = document.getElementById('loPriceInp');
    var elLoMarginInp = document.getElementById('loMarginInp');
    var elLoLotsInp = document.getElementById('loLotsInp');
    var elLoUsdVal = document.getElementById('loUsdVal');
    var elLoQtyVal = document.getElementById('loQtyVal');
    var elLoNotionalVal = document.getElementById('loNotionalVal');
    var elLoRrPreview = document.getElementById('loRrPreview');
    var elLoSlInp = document.getElementById('loSlInp');
    var elLoTpInp = document.getElementById('loTpInp');
    var elLoRiskTxt = document.getElementById('loRiskTxt');
    var elLoRewTxt = document.getElementById('loRewTxt');

    var xhMovePauseTimer = null;
    var xhIsActivelyMoving = false;
    var loState = {
      open: false,
      orderType: 'limit', /* 'limit' | 'market' | 'stop' */
      price: 0,
      time: 0,
      marginInr: 500,
      leverage: 10,
      lots: 1,
      slMode: 'auto', /* 'auto' | 'manual' */
      strategy: 'both',
      autoTrail: true,
      autoExtend: true,
      posLeft: 10,
      posTop: 52
    };
    var loDrag = { active: false, startX: 0, startY: 0, origLeft: 10, origTop: 52 };
    var loXhCtrl = { overEmpty: false, grabbed: false, grabTimer: null, offsetX: 0, offsetY: 0 };

    var elChartHud = document.getElementById('chartHud');
    var elTvBrandBadge = document.getElementById('tvBrandBadge');
    var elLogoShowcase = document.getElementById('logoShowcaseOverlay');
    var elSymPopover = document.getElementById('symPopover');
    var elSymTriggerBtn = document.getElementById('symTriggerBtn');
    var elHudStarBtn = document.getElementById('hudStarBtn');
    var elHudSymName = document.getElementById('hudSymName');
    var elHudLiveWrap = document.getElementById('hudLiveWrap');
    var elHudLivePx = document.getElementById('hudLivePx');
    var elHudMetaRow = document.getElementById('hudMetaRow');
    var elHudSubRow = document.getElementById('hudSubRow');
    var elHudBarPx = document.getElementById('hudBarPx');
    var elHudBarPts = document.getElementById('hudBarPts');
    var elHudBarPct = document.getElementById('hudBarPct');

    /* ================= HELPERS ================= */
    function getSymObj(symId) { return SYMBOLS[symId || currentSym] || SYMBOLS.BTCUSD; }
    function getTfObj() { return TF_MAP[currentTf] || TF_MAP['5m']; }

    function getBarStart(sec, tfObj) {
      if (tfObj.isMonth) {
        var d = new Date(sec * 1000);
        return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000);
      }
      if (tfObj.id === '1w') {
        var wOff = 345600;
        return Math.floor((sec - wOff) / 604800) * 604800 + wOff;
      }
      if (tfObj.id === '2w') {
        var wOff2 = 345600;
        return Math.floor((sec - wOff2) / 1209600) * 1209600 + wOff2;
      }
      return Math.floor(sec / tfObj.sec) * tfObj.sec;
    }

    function getBarEnd(nowSec, tfObj) {
      if (tfObj.isMonth) {
        var d = new Date(nowSec * 1000);
        return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / 1000);
      }
      return getBarStart(nowSec, tfObj) + tfObj.sec;
    }

    function fmtPrice(v, symId, noComma) {
      var s = getSymObj(symId);
      if (!isFinite(v)) return '--';
      if (noComma) return Number(v).toFixed(s.dec);
      return Number(v).toLocaleString('en-US', { minimumFractionDigits: s.dec, maximumFractionDigits: s.dec });
    }

    function fmtCountdown(secLeft) {
      secLeft = Math.max(0, Math.floor(secLeft));
      if (secLeft >= 86400) {
        var days = Math.floor(secLeft / 86400);
        var rem = secLeft % 86400;
        var hh = String(Math.floor(rem / 3600)).padStart(2, '0');
        var mm = String(Math.floor((rem % 3600) / 60)).padStart(2, '0');
        return days + 'd ' + hh + ':' + mm;
      }
      var h = String(Math.floor(secLeft / 3600)).padStart(2, '0');
      var m = String(Math.floor((secLeft % 3600) / 60)).padStart(2, '0');
      var s = String(secLeft % 60).padStart(2, '0');
      return h + ':' + m + ':' + s;
    }

    function fmtIstTime(tsSec) {
      if (!isFinite(tsSec)) return '--';
      var tzOffMs = 19800000;
      var d = new Date(tsSec * 1000 + tzOffMs);
      var mos = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      var dd = String(d.getUTCDate()).padStart(2, '0');
      var tfObj = getTfObj();
      if (!tfObj.intraday) {
        return dd + ' ' + mos[d.getUTCMonth()] + ' ' + String(d.getUTCFullYear()).slice(-2);
      }
      var hh = String(d.getUTCHours()).padStart(2, '0');
      var mm = String(d.getUTCMinutes()).padStart(2, '0');
      return dd + ' ' + mos[d.getUTCMonth()] + ' ' + hh + ':' + mm;
    }

    function getAxisWidth() {
      if (lwChart) {
        try {
          var w = lwChart.priceScale('right').width();
          if (w && w > 40) return Math.ceil(w);
        } catch (e) {}
      }
      return 74;
    }

    function getPlotBounds() {
      var w = elStage.clientWidth || window.innerWidth;
      var h = elStage.clientHeight || window.innerHeight;
      var axisW = getAxisWidth();
      return { w: w, h: h, plotW: Math.max(80, w - axisW), plotH: Math.max(80, h - 26), axisW: axisW };
    }

    /* ================= CHART LOCK (FREEZE CHART DURING DRAWING / MOVING) ================= */
    function setChartInteractive(allow) {
      if (lwChart) {
        lwChart.applyOptions({
          handleScroll: allow,
          handleScale: allow
        });
      }
      elDrawCanvas.classList.toggle('capturing', !allow);
    }

    /* ================= COORDINATE CONVERSION (SUPPORTS PAST + FUTURE SPACE) ================= */
    function timeToLogical(t) {
      if (!candles.length) return 0;
      var n = candles.length;
      var tfSec = getTfObj().sec || 300;
      if (t <= candles[0].time) return (t - candles[0].time) / tfSec;
      if (t >= candles[n - 1].time) return (n - 1) + (t - candles[n - 1].time) / tfSec;
      var lo = 0, hi = n - 1;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        if (candles[mid].time === t) return mid;
        if (candles[mid].time < t) lo = mid + 1;
        else hi = mid - 1;
      }
      var i0 = Math.max(0, hi);
      var i1 = Math.min(n - 1, lo);
      var dt = candles[i1].time - candles[i0].time;
      return dt > 0 ? i0 + (t - candles[i0].time) / dt : i0;
    }

    function logicalToTime(logical) {
      if (!candles.length) return Math.floor(Date.now() / 1000);
      var n = candles.length;
      var tfSec = getTfObj().sec || 300;
      if (logical <= 0) return Math.round(candles[0].time + logical * tfSec);
      if (logical >= n - 1) return Math.round(candles[n - 1].time + (logical - (n - 1)) * tfSec);
      var i0 = Math.floor(logical);
      var frac = logical - i0;
      var t0 = candles[i0].time;
      var t1 = candles[Math.min(n - 1, i0 + 1)].time;
      return Math.round(t0 + frac * (t1 - t0));
    }

    function timeToX(t) {
      if (!candles.length) return null;
      if (lwChart) {
        var lg = timeToLogical(t);
        var x = lwChart.timeScale().logicalToCoordinate(lg);
        return (x !== null && isFinite(x)) ? x : null;
      }
      var b = getPlotBounds();
      var slice = candles.slice(-70);
      if (!slice.length) return null;
      var step = b.plotW / slice.length;
      var idx = timeToLogical(t) - Math.max(0, candles.length - 70);
      return idx * step + step / 2;
    }

    function xToTime(x) {
      if (!candles.length) return Math.floor(Date.now() / 1000);
      if (lwChart) {
        var lg = lwChart.timeScale().coordinateToLogical(x);
        if (lg !== null && isFinite(lg)) return logicalToTime(lg);
      }
      var b = getPlotBounds();
      var sliceLen = Math.min(70, candles.length);
      var step = b.plotW / Math.max(1, sliceLen);
      var rel = (x - step / 2) / step;
      return logicalToTime(Math.max(0, candles.length - sliceLen) + rel);
    }

    function priceToY(p) {
      if (!isFinite(p)) return null;
      if (lwChart && candleSeries) {
        var y = candleSeries.priceToCoordinate(p);
        return (y !== null && isFinite(y)) ? y : null;
      }
      var b = getPlotBounds();
      var slice = candles.slice(-70);
      if (!slice.length) return null;
      var lo = Infinity, hi = -Infinity;
      for (var i = 0; i < slice.length; i++) {
        if (slice[i].low < lo) lo = slice[i].low;
        if (slice[i].high > hi) hi = slice[i].high;
      }
      var rng = hi - lo || 1;
      return 48 + ((hi - p) / rng) * (b.plotH - 68);
    }

    function yToPrice(y) {
      if (lwChart && candleSeries) {
        var p = candleSeries.coordinateToPrice(y);
        if (p !== null && isFinite(p)) return Number(p.toFixed(getSymObj().dec));
      }
      var b = getPlotBounds();
      var slice = candles.slice(-70);
      if (!slice.length) return getSymObj().price;
      var lo = Infinity, hi = -Infinity;
      for (var i = 0; i < slice.length; i++) {
        if (slice[i].low < lo) lo = slice[i].low;
        if (slice[i].high > hi) hi = slice[i].high;
      }
      var rng = hi - lo || 1;
      var p2 = hi - ((y - 48) / Math.max(1, b.plotH - 68)) * rng;
      return Number(p2.toFixed(getSymObj().dec));
    }

    function isSnapActiveNow() {
      if (snapMode === 'off') return false;
      if (snapMode === 'all') return true;
      /* v50: Trendline/Ray/Ext auto-snap BOTH P1 and P2 onto Support/Resistance candle Low/High (gentle release when moved away!) */
      if (aimMode === 'place') {
        if (activeToolId === 'trend' || activeToolId === 'ray' || activeToolId === 'ext') return draftPoints.length <= 1;
        return draftPoints.length === 0;
      }
      return false;
    }

    function applyMagnetToScreenPt(sx, sy, forceSnap) {
      var active = (forceSnap !== undefined) ? forceSnap : isSnapActiveNow();
      if (!active || !candles.length) {
        return { x: sx, y: sy, t: xToTime(sx), p: yToPrice(sy), snapKind: null, snapCandleTime: null };
      }

      /* Search nearest candle within horizontal tolerance (handles slight thumb offset below a candle) */
      var tRaw = xToTime(sx);
      var lgFloat = timeToLogical(tRaw);
      var centerIdx = Math.round(lgFloat);
      var bestIdx = -1, bestHorz = Infinity;

      for (var k = centerIdx - 1; k <= centerIdx + 1; k++) {
        if (k < 0 || k >= candles.length) continue;
        var cxTry = timeToX(candles[k].time);
        if (cxTry === null) continue;
        var hd = Math.abs(cxTry - sx);
        if (hd < bestHorz) { bestHorz = hd; bestIdx = k; }
      }

      if (bestIdx >= 0 && bestHorz <= 34) {
        var c = candles[bestIdx];
        var cx = timeToX(c.time);
        var yHigh = priceToY(c.high);
        var yLow = priceToY(c.low);

        if (cx !== null && yHigh !== null && yLow !== null) {
          /* Note: on screen canvas, smaller Y = higher price, larger Y = lower price! */
          var dLow = Math.abs(sy - yLow);
          var dHigh = Math.abs(sy - yHigh);

          /* Below candle low (up to 95px under the wick) -> AUTOMATICALLY grab candle's exact LOW */
          if (sy >= yLow - 10 && sy <= yLow + 95) {
            return { x: cx, y: yLow, t: c.time, p: c.low, snapKind: 'LOW', snapCandleTime: c.time };
          }
          /* Above candle high (up to 95px above the wick) -> AUTOMATICALLY grab candle's exact HIGH */
          if (sy <= yHigh + 10 && sy >= yHigh - 95) {
            return { x: cx, y: yHigh, t: c.time, p: c.high, snapKind: 'HIGH', snapCandleTime: c.time };
          }
          /* Inside candle vertical range -> grab closer of Low or High wick */
          if (sy > yHigh + 10 && sy < yLow - 10) {
            if (dLow <= dHigh) {
              return { x: cx, y: yLow, t: c.time, p: c.low, snapKind: 'LOW', snapCandleTime: c.time };
            } else {
              return { x: cx, y: yHigh, t: c.time, p: c.high, snapKind: 'HIGH', snapCandleTime: c.time };
            }
          }
        }
      }

      return { x: sx, y: sy, t: tRaw, p: yToPrice(sy), snapKind: null, snapCandleTime: null };
    }

    function setXhRaw(rx, ry, forceSnap) {
      var b = getPlotBounds();
      xh.mode = 'draw';
      xh.rawX = Math.max(8, Math.min(b.plotW - 8, rx));
      xh.rawY = Math.max(12, Math.min(b.plotH - 12, ry));
      var prevCandle = xh.snapCandleTime;
      var prevKind = xh.snapKind;

      /* Magnetic ("Chumbak") Pull onto Manual Entry when placing Long 1:3 / Short 1:3! */
      if (aimMode === 'place' && (activeToolId === 'longpos' || activeToolId === 'shortpos')) {
        var magE = findMagneticEntryTarget(xh.rawY);
        if (magE) {
          xh.x = xh.rawX;
          xh.y = magE.y;
          xh.snapKind = 'ENTRY';
          xh.snapCandleTime = xToTime(xh.rawX);
          xh.snapPrice = magE.price;
          if (prevKind !== 'ENTRY') {
            if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
          }
          return { x: xh.x, y: xh.y, t: xh.snapCandleTime, p: magE.price, snapKind: 'ENTRY', snapCandleTime: xh.snapCandleTime };
        }
      }

      var sn = applyMagnetToScreenPt(xh.rawX, xh.rawY, forceSnap);
      xh.x = sn.x;
      xh.y = sn.y;
      xh.snapKind = sn.snapKind;
      xh.snapCandleTime = sn.snapCandleTime;
      xh.snapPrice = sn.snapKind ? sn.p : null;

      /* Subtle tactile tick when snapping onto a new candle's Low/High */
      if (sn.snapKind && (sn.snapCandleTime !== prevCandle || sn.snapKind !== prevKind)) {
        if (navigator.vibrate) { try { navigator.vibrate(6); } catch (e) {} }
      }
      return sn;
    }


    /* ================= SMART 1:3 POSITION, STRATEGY (CANDLE / PA / TL / ST 10,2) & PSYCHOLOGY ENGINE ================= */
    function showSmartToast(msg) {
      if (!elSmartToast) return;
      elSmartToast.textContent = msg;
      elSmartToast.classList.add('open');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function() { elSmartToast.classList.remove('open'); }, 2800);
    }

    function fmtInr(v) {
      if (!isFinite(v)) return '₹0';
      var abs = Math.abs(Math.round(v));
      return (v < 0 ? '-' : '') + '₹' + abs.toLocaleString('en-IN');
    }

    function fmtSignedUsd(v) {
      if (!isFinite(v)) return '$0.00';
      return (v >= 0 ? '+$' : '-$') + Math.abs(v).toFixed(2);
    }

    function fmtSignedInr(v) {
      if (!isFinite(v)) return '₹0';
      var abs = Math.abs(Math.round(v));
      return (v >= 0 ? '+₹' : '-₹') + abs.toLocaleString('en-IN');
    }

    function fmtVol(v) {
      var n = Number(v || 0);
      if (!isFinite(n) || n <= 0) return '0';
      if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
      if (n >= 1e3) return (n / 1e3).toFixed(2) + 'K';
      return n >= 10 ? Math.round(n).toLocaleString('en-US') : n.toFixed(2);
    }

    /* Find closest Manual Entry anchor (Manual Entry line > H-Line > Live Delta Price) for Magnetic ("Chumbak") Snap */
    function findMagneticEntryTarget(screenY) {
      var list = getDrawings();
      var best = null;

      /* 1. Highest priority: Manual Entry Line OR Pending Limit Order (strong 42px magnetic pull!) */
      for (var i = list.length - 1; i >= 0; i--) {
        var d = list[i];
        if ((d.type === 'entryline' || d.type === 'limitorder') && d.pts && d.pts.length) {
          var ey = priceToY(d.pts[0].p);
          if (ey !== null && Math.abs(screenY - ey) <= 42) {
            return { price: d.pts[0].p, y: ey, time: d.pts[0].t, kind: 'MANUAL ENTRY' };
          }
        }
      }

      /* 2. Next priority: any user-drawn Horizontal Line / Horizontal Ray (32px pull) */
      var bestDist = 33;
      for (var j = list.length - 1; j >= 0; j--) {
        var h = list[j];
        if ((h.type === 'hline' || h.type === 'hray') && h.pts && h.pts.length) {
          var hy = priceToY(h.pts[0].p);
          if (hy !== null) {
            var hd = Math.abs(screenY - hy);
            if (hd < bestDist) {
              bestDist = hd;
              best = { price: h.pts[0].p, y: hy, time: h.pts[0].t, kind: 'ENTRY LINE' };
            }
          }
        }
      }
      if (best) return best;

      /* 3. Gentle pull onto current Live Delta Price (18px pull) */
      var liveP = getSymObj().price;
      if (liveP > 0) {
        var ly = priceToY(liveP);
        if (ly !== null && Math.abs(screenY - ly) <= 18) {
          var lastT = candles.length ? candles[candles.length - 1].time : Math.floor(Date.now() / 1000);
          return { price: liveP, y: ly, time: lastT, kind: 'LIVE ENTRY' };
        }
      }
      return null;
    }

    /* Mark Manual Entry right on chart (at current Live Delta Price; user can slide it too) */
    window.markManualEntry = function(ev) {
      var focUid = (focusedPaneIdx > 0 && extraPanes[focusedPaneIdx - 1]) ? extraPanes[focusedPaneIdx - 1].uid : null;
      withTargetPane(focUid, function() { markManualEntryInner(ev); });
    };
    function markManualEntryInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      closeAllPopovers();
      var s = getSymObj();
      var livePx = Number((s.price || (candles.length ? candles[candles.length - 1].close : s.seed)).toFixed(s.dec));
      var nowT = candles.length ? candles[candles.length - 1].time : Math.floor(Date.now() / 1000);
      var list = getDrawings();

      /* Replace existing manual entryline if present so chart stays clean */
      var existing = null;
      for (var i = list.length - 1; i >= 0; i--) {
        if (list[i].type === 'entryline') { existing = list[i]; break; }
      }
      if (existing) {
        existing.pts[0] = { t: nowT, p: livePx };
        selectedId = existing.id;
      } else {
        var ent = {
          id: 'ENT' + Date.now(),
          type: 'entryline',
          pts: [{ t: nowT, p: livePx }],
          color: '#FFE047',
          width: 1.8,
          style: 'dashed',
          opacity: 1,
          locked: false,
          showPrice: true,
          label: 'MANUAL ENTRY'
        };
        list.push(ent);
        selectedId = ent.id;
      }
      saveDrawings();
      renderDrawings();
      showSmartToast('📍 मैनुअल एंट्री सेट @ ' + fmtPrice(livePx, currentSym, false) + ' · अब लॉन्ग/शॉर्ट पास लाएँ!');
    };

    /* Candle Inspect Mode (Hold anywhere on empty chart -> Clean Crosshair + Details Bubble just above candle) */
    function updateInspectAt(rx, ry) {
      if (!candles.length) return;
      var b = getPlotBounds();
      var fullW = activeCtxPaneUid ? b.plotW : (window.innerWidth || b.plotW);
      var fullH = activeCtxPaneUid ? b.plotH : (window.innerHeight || b.plotH);
      xh.rawX = Math.max(6, Math.min(fullW - 6, rx));
      xh.rawY = Math.max(6, Math.min(fullH - 6, ry));

      var clampedPlotX = Math.max(8, Math.min(b.plotW - 8, xh.rawX));
      var tRaw = xToTime(clampedPlotX);
      var idx = Math.max(0, Math.min(candles.length - 1, Math.round(timeToLogical(tRaw))));
      var c = candles[idx];
      var cx = timeToX(c.time);
      var cy = xh.rawY;

      inspectState.candleIdx = idx;
      xh.mode = 'inspect';
      /* When Order Window is open, let crosshair center glide pixel-smoothly in X & Y so it can accurately touch window's empty space & drag 4-way! */
      var overUiNow = (!activeCtxPaneUid && typeof isCrosshairOverAnyUi === 'function' && isCrosshairOverAnyUi(xh.rawX, xh.rawY));
      xh.x = (loState.open || overUiNow) ? xh.rawX : ((cx !== null && isFinite(cx)) ? cx : xh.rawX);
      xh.y = overUiNow ? xh.rawY : cy;
      xh.snapKind = null;
      xh.snapCandleTime = c.time;
      xh.snapPrice = yToPrice(cy);
      xh.visible = true;

      if (loState.open) {
        if (loXhCtrl.grabbed) {
          /* Crosshair center has grabbed Order Window Header -> slide window smoothly in all 4 directions! */
          applyLoCardPos(xh.x + loXhCtrl.offsetX, xh.y + loXhCtrl.offsetY);
        } else {
          var onHeadNow = isPointOnLoHeader(xh.x, xh.y);
          clearLoXhGrabTimer();
          if (onHeadNow) {
            /* Crosshair center brought near/over Header -> pause ~170ms to grab Header & slide 4-way! */
            scheduleLoHeaderGrab(true);
          } else if (loState.orderType !== 'market' && isFinite(xh.snapPrice) && xh.snapPrice > 0) {
            var sObj = getSymObj();
            loState.price = Number(xh.snapPrice.toFixed(sObj.dec));
            elLoPriceInp.value = loState.price.toFixed(sObj.dec);
            loState.lots = calcLotsFor(loState.price, loState.marginInr, loState.leverage, currentSym).lots;
            elLoLotsInp.value = loState.lots;
            syncLoTicketUi();
          }
        }
        updateLoXhHoverVisual();
      }

      if (!activeCtxPaneUid) updateHudCandle(c);
      renderInspectBubble(idx);
      renderDrawings();
      if (typeof updateMouseCursorVisual === 'function') updateMouseCursorVisual();
      if (typeof topQuickState !== 'undefined' && topQuickState.open && typeof updateTopQuickTradeBar === 'function') updateTopQuickTradeBar();
      if (typeof syncCrosshairAcrossPanes === 'function') {
        syncCrosshairAcrossPanes(activeCtxPaneUid, c.time, xhIsActivelyMoving, xh.snapPrice, (b && b.plotH > 0 ? Math.max(0.02, Math.min(0.98, cy / b.plotH)) : 0.5), currentSym);
      }
    }

    function renderInspectBubble(idx) {
      var inCutMode = (!activeCtxPaneUid && replayState && replayState.active && replayState.phase === 'cut');
      if (loState.open || (!inspectState.active && !inCutMode) || idx < 0 || idx >= candles.length) {
        elCib.classList.remove('open');
        return;
      }
      var c = candles[idx];
      var s = getSymObj();
      var b = getPlotBounds();
      var cx = timeToX(c.time);
      var yHigh = priceToY(c.high);
      var yLow = priceToY(c.low);
      if (cx === null || yHigh === null) {
        elCib.classList.remove('open');
        return;
      }

      var pat = detectCandlePatternAt(idx);
      var baseRefC = (c.isRenko && isFinite(c.prevClose) && c.prevClose > 0) ? c.prevClose : c.open;
      var diff = c.close - baseRefC;
      var pct = baseRefC ? (diff / baseRefC) * 100 : 0;
      var isBull = (c.close >= c.open);
      var sign = diff > 0 ? '+' : '';

      elCibName.textContent = c.isRenko ? (isBull ? 'Renko Up Brick' : 'Renko Down Brick') : pat.name;
      elCibTime.textContent = fmtIstTime(c.origTime || c.time);
      elCibStats.className = 'cib-stats ' + (isBull ? 'bull' : 'bear');
      elCibMove.textContent = sign + diff.toFixed(s.dec) + ' pts (' + sign + pct.toFixed(2) + '%)';
      elCibVol.textContent = 'Vol ' + fmtVol(c.volume);
      elCibOhlc.textContent = 'O ' + fmtPrice(c.open, currentSym, true) + ' · H ' + fmtPrice(c.high, currentSym, true) + ' · L ' + fmtPrice(c.low, currentSym, true) + ' · C ' + fmtPrice(c.close, currentSym, true);

      elCib.classList.add('open');
      elCib.classList.toggle('bull', isBull);
      elCib.classList.toggle('bear', !isBull);

      var bw = elCib.offsetWidth || 190;
      var bh = elCib.offsetHeight || 62;
      var minLeft = ((elStage === MAIN_STAGE_EL && pattiOpen) ? 62 : 10) + bw * 0.5;
      var maxLeft = b.plotW - bw * 0.5 - 6;
      var clampedX = Math.max(minLeft, Math.min(maxLeft, cx));

      /* Keep Candle Bubble safely clear of BOTH the candle high/low AND the Crosshair Center! */
      var activeCy = inCutMode
        ? ((replayState.cutPreviewY > 0 && isFinite(replayState.cutPreviewY)) ? replayState.cutPreviewY : yHigh)
        : (xh.visible && isFinite(xh.y) ? xh.y : yHigh);
      var refTop = Math.min(yHigh, activeCy);
      var refBot = Math.max(yLow !== null ? yLow : yHigh, activeCy);
      var topSafeLimit = inCutMode ? 72 : 50;

      var placeBelow = false;
      var topY = refTop - 16;
      if ((refTop - bh - 16) < topSafeLimit) {
        if ((refBot + 18 + bh) <= (b.plotH - 8)) {
          placeBelow = true;
          topY = refBot + 18;
        } else {
          /* Tight screen fallback: dock bubble cleanly sideways so crosshair center stays 100% open */
          placeBelow = true;
          topY = topSafeLimit;
          if (cx > b.plotW * 0.5) clampedX = Math.max(minLeft, Math.min(maxLeft, cx - bw * 0.72));
          else clampedX = Math.max(minLeft, Math.min(maxLeft, cx + bw * 0.72));
        }
      }
      elCib.classList.toggle('below', placeBelow);

      elCib.style.left = Math.round(clampedX) + 'px';
      elCib.style.top = Math.round(topY) + 'px';
      var caretPct = Math.max(12, Math.min(88, 50 + ((cx - clampedX) / Math.max(1, bw)) * 100));
      elCib.style.setProperty('--caret-x', caretPct.toFixed(1) + '%');
    }

    function hideAllXhPlusButtons() {
      if (xhMovePauseTimer) { clearTimeout(xhMovePauseTimer); xhMovePauseTimer = null; }
      xhIsActivelyMoving = false;
      if (elXhPlusBtn) elXhPlusBtn.classList.remove('open', 'moving');
      var mainPlus = document.getElementById('xhPlusBtn');
      if (mainPlus && !xh.visible) mainPlus.classList.remove('open', 'moving');
      if (elXhOverReticle && !xh.visible) elXhOverReticle.classList.remove('open', 'grabbed', 'mouse-ready');
    }

    function stopInspectMode() {
      if (inspectState.holdTimer) { clearTimeout(inspectState.holdTimer); inspectState.holdTimer = null; }
      inspectState.active = false;
      inspectState.candleIdx = -1;
      xh.visible = false;
      xh.mode = 'draw';
      xh.snapCandleTime = null;
      xh.snapPrice = null;
      if (elCib) elCib.classList.remove('open');
      if (elXhPrice) elXhPrice.style.display = 'none';
      if (elXhTime) elXhTime.style.display = 'none';
      hideAllXhPlusButtons();
      setChartInteractive(true);
      if (!activeCtxPaneUid && candles.length) updateHudCandle(candles[candles.length - 1]);
      renderDrawings();
      if (typeof clearSyncedCrosshairsExcept === 'function') clearSyncedCrosshairsExcept(activeCtxPaneUid);
    }

    /* ================= CROSSHAIR '+' VISIBILITY (INVISIBLE ON SLIDE, VISIBLE ON HOLD/STOP) ================= */
    function markXhMoving() {
      xhIsActivelyMoving = true;
      var btnRef = elXhPlusBtn;
      var pRef = activeCtxPaneUid ? getExtraPaneByUid(activeCtxPaneUid) : null;
      if (btnRef) btnRef.classList.add('moving');
      if (xhMovePauseTimer) clearTimeout(xhMovePauseTimer);
      xhMovePauseTimer = setTimeout(function() {
        xhMovePauseTimer = null;
        if (pRef) {
          pRef.xhMoving = false;
          if (pRef.xh.visible && pRef.elXhPlus) pRef.elXhPlus.classList.remove('moving');
        } else {
          xhIsActivelyMoving = false;
          if (xh.visible && elXhPlusBtn) elXhPlusBtn.classList.remove('moving');
        }
        for (var i = 0; i < extraPanes.length; i++) {
          extraPanes[i].xhMoving = false;
          if (extraPanes[i].xh.visible && extraPanes[i].elXhPlus) extraPanes[i].elXhPlus.classList.remove('moving');
        }
        if (elXhPlusBtn) {
          if (xh.visible) elXhPlusBtn.classList.remove('moving');
          else elXhPlusBtn.classList.remove('open', 'moving');
        }
      }, 180);
    }

    function markXhStopped() {
      if (xhMovePauseTimer) { clearTimeout(xhMovePauseTimer); xhMovePauseTimer = null; }
      xhIsActivelyMoving = false;
      if (xh.visible && elXhPlusBtn) elXhPlusBtn.classList.remove('moving');
      for (var i = 0; i < extraPanes.length; i++) {
        extraPanes[i].xhMoving = false;
        if (extraPanes[i].xh.visible && extraPanes[i].elXhPlus) extraPanes[i].elXhPlus.classList.remove('moving');
      }
    }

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
    function findClickableAt(vx, vy) {
      if (!document.elementsFromPoint) return null;
      var list = document.elementsFromPoint(vx, vy);
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        if (!el || el.id === 'xhOverReticle' || el.id === 'drawCanvas' || el.id === 'stage' || el.id === 'lwChart' || el.tagName === 'CANVAS' || el.tagName === 'HTML' || el.tagName === 'BODY') continue;
        var clk = el.closest('button, a, select, input, [onclick], .wl-fno-head, .wl-click-card, .oc-call-zone, .oc-put-zone, .tqt-mcell');
        if (clk && clk.id !== 'stage' && clk.offsetParent !== null) return clk;
      }
      return null;
    }

    function isCrosshairOverAnyUi(vx, vy) {
      if (!document.elementsFromPoint) return false;
      var list = document.elementsFromPoint(vx, vy);
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        if (!el || el.id === 'xhOverReticle' || el.id === 'drawCanvas' || el.id === 'stage' || el.id === 'lwChart' || el.tagName === 'CANVAS' || el.tagName === 'HTML' || el.tagName === 'BODY') continue;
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
      var clk = findClickableAt(xh.x, xh.y);
      var overAnyUi = !!(clk || isCrosshairOverAnyUi(xh.x, xh.y));
      if (overAnyUi || loXhCtrl.grabbed) {
        elXhOverReticle.style.left = Math.round(xh.x) + 'px';
        elXhOverReticle.style.top = Math.round(xh.y) + 'px';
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
          if (typeof brokerRouteManualOrder === 'function') {
            brokerRouteManualOrder({ symbol: s.id, side: side, size: loState.lots, order_type: 'market_order', leverage: s.isOpt ? 1 : loState.leverage, sl_price: finalSl, tp_price: finalTp });
          }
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
        if (typeof brokerState !== 'undefined' && brokerState.connected && brokerState.routeManual) {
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

      /* Crisp solid center intersection hair (zero circle) */
      ctx.setLineDash([]);
      ctx.strokeStyle = isInspect ? '#FFE047' : accent;
      ctx.lineWidth = snapped ? 2.2 : 1.85;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy);
      ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy + 7);
      ctx.stroke();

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
            elAimHint.textContent = isSnapActiveNow()
              ? 'P1: कैंडल के नीचे लाएँ → टैप करें'
              : 'P1: Slide → Tap to Plot';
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
        elAimHint.textContent = 'स्लाइड करें → टैप पर लॉक होगा';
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
        if (typeof brokerState !== 'undefined' && brokerState.connected && brokerState.routeManual && editedD.pts && editedD.pts.length >= 3) {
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

    function calcAdaptiveDelta(stepDx, stepDy, dtMs) {
      var dist = Math.hypot(stepDx, stepDy);
      var speed = dist / Math.max(8, dtMs); /* px per ms */
      /* Slow careful thumb -> 0.58x micro precision; normal -> 1.0x; fast flick -> 1.48x quick reach */
      var gain = 1.0;
      if (speed < 0.22) gain = 0.58;
      else if (speed < 0.45) gain = 0.58 + ((speed - 0.22) / 0.23) * 0.42;
      else if (speed > 0.85) gain = Math.min(1.52, 1.0 + (speed - 0.85) * 0.45);
      return { dx: stepDx * gain, dy: stepDy * gain };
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

    function onStageDown(ev) {
      if (ev.type.indexOf('touch') === 0) lastTouchTs = Date.now();
      else if (Date.now() - lastTouchTs < 650) return;

      if (ev.type === 'mousedown' && ev.button !== 0) return;
      if (ev.touches && ev.touches.length > 1) {
        if (aimMode || inspectState.active) { ev.preventDefault(); ev.stopPropagation(); }
        if (inspectState.holdTimer) { clearTimeout(inspectState.holdTimer); inspectState.holdTimer = null; }
        dragState = null;
        return;
      }
      if (isUiElement(ev.target)) return;

      var pt = getClientXY(ev);
      var rect = elStage.getBoundingClientRect();
      var sx = pt.x - rect.left;
      var sy = pt.y - rect.top;
      var b = getPlotBounds();

      if (typeof v75PencilState !== 'undefined' && v75PencilState.active && !activeCtxPaneUid) {
        ev.preventDefault();
        ev.stopPropagation();
        v75OnPencilDown(sx, sy);
        dragState = { kind: 'v75_pencil', startX: sx, startY: sy, moved: false };
        return;
      }

      if (!aimMode && !inspectState.active && sx > b.plotW) return;

      /* CASE 0: Bar Replay Cut Mode -> Touchpad 4-way control from ANY empty space (center never jumps under thumb!) */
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

      /* CASE 1.5: Inspect Crosshair is currently active -> Slide anywhere to guide crosshair (or move Order Window if center is on its empty space!) */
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
        v75OnPencilMove(sx, sy);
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
          updateAimUi();
        } else if (aimMode === 'edit') {
          var selD = getSelectedDrawing();
          applyOffsetFromOrigin(selD, editTarget, dragState.origPts, dragState.origXh, dragState.accDx, dragState.accDy);
          renderDrawings();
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
            var totalDx = sx - dragState.startX;
            var totalDy = sy - dragState.startY;
            var tgt = dragState.kind === 'handle' ? dragState.handleIdx : 'all';
            applyOffsetFromOrigin(d, tgt, dragState.origPts, dragState.origXh, totalDx, totalDy);
            renderDrawings();
          }
        }
        return;
      }
    }

    function onStageUp(ev) {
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
        v75OnPencilUp();
        return;
      }

      if (st.kind === 'replay_cut') {
        ev.preventDefault();
        ev.stopPropagation();
        if (!st.moved) {
          commitReplayCutAt(replayState.cutPreviewIdx);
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
        /* Mouse-Click Mode: If quick tap while crosshair center is over ANY button/tab/close/icon -> click it like a mouse! */
        var onHeaderAtUp = loState.open && isPointOnLoHeader(xh.x, xh.y);
        if (!st.fromHold && !st.moved && !onHeaderAtUp) {
          var mouseTgt = (!activeCtxPaneUid && typeof findClickableAt === 'function') ? findClickableAt(xh.x, xh.y) : null;
          if (mouseTgt) {
            try { mouseTgt.click(); } catch (e) {}
            if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
            markXhStopped();
            if (typeof updateMouseCursorVisual === 'function') updateMouseCursorVisual();
          } else {
            stopInspectMode();
          }
        } else {
          markXhStopped();
          updateLoXhHoverVisual();
          if (typeof updateMouseCursorVisual === 'function') updateMouseCursorVisual();
        }
        return;
      }

      if (st.kind === 'aim') {
        ev.preventDefault();
        ev.stopPropagation();
        markXhStopped();
        if (!st.moved) {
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
          var _anyWinOpen = !!(
            (typeof rplBot !== 'undefined' && rplBot && rplBot.panelOpen) ||
            (typeof walletOpen !== 'undefined' && walletOpen) ||
            (typeof brokerOpen !== 'undefined' && brokerOpen) ||
            (typeof autoTradeOpen !== 'undefined' && autoTradeOpen) ||
            (typeof optState !== 'undefined' && optState && optState.open) ||
            (typeof calcOpen !== 'undefined' && calcOpen) ||
            (typeof newsOpen !== 'undefined' && newsOpen) ||
            (typeof dsmBankOpen !== 'undefined' && dsmBankOpen) ||
            (document.getElementById('dsmV15HubOverlay') && document.getElementById('dsmV15HubOverlay').classList.contains('open'))
          );
          var hadAnything = !!(selectedId || elFloatBar.classList.contains('open') || settingsOpen || tfMenuOpen || symMenuOpen || drawMenuOpen || autoStratOpen || chartTypeMenuOpen || _anyWinOpen);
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
        return '<button class="tf-opt ' + (t.id === currentTf ? 'active' : '') + '" onclick="selectTf(\'' + t.id + '\')">' + t.label + '</button>';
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
      var reqInr = lots > 0 ? (lots * calc.perLotTotalInr) : (calc.perLotTotalInr || cfgM);
      var reqUsd = reqInr / USD_INR;
      var usedPct = totalInr > 0 ? Math.min(100, (reqInr / totalInr) * 100) : 0;

      if (elReqM) elReqM.textContent = '₹' + Math.round(reqInr).toLocaleString('en-IN') + ' ($' + reqUsd.toFixed(1) + ')';
      if (elLots) elLots.textContent = lots + 'L';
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
      var elNav = document.getElementById('dsmWinNavBar');
      if (elNav) elNav.classList.toggle('v74-nav-open', topQuickState.open);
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
          if (typeof brokerRouteManualOrder === 'function') {
            brokerRouteManualOrder({ symbol: s.id, side: side, size: finalLots, order_type: 'market_order', leverage: effLev, sl_price: finalSl, tp_price: finalTp });
          }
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


    /* ================= v39 MULTI-PANE INDEPENDENT ORIGINAL DELTA RENKO (DEFAULT ATR 14) + DOUBLE-TAP SETTINGS ENGINE ================= */
    var DSM_RENKO_MAX_BARS = 2200;
    var renkoOrigTimeMap = {}; /* Main pane monotonic brick ts -> true candle origTime */
    var BAR_STYLE_COLORS = ['#089981', '#00FFAA', '#26A69A', '#00E5FF', '#F23645', '#FF2E54', '#FF7A18', '#FFE047'];

    function dsmDefaultCandleCfg() {
      return {
        upColor: '#00FFAA',
        downColor: '#FF2E54',
        borderUpColor: '#00FFAA',
        borderDownColor: '#FF3B5C',
        wickUpColor: '#00FFAA',
        wickDownColor: '#FF4769',
        syncBorder: true,
        syncWick: true
      };
    }

    /* v45 Engulfing Full-Body Renko (Default) + Manual Original Renko & Point/TF Close Controls + SuperTrend (10, 2) */
    function dsmDefaultRenkoCfg() {
      return {
        renkoStyle: 'engulfing', /* 'engulfing' = पिछली क्लोज़िंग से फुल बॉडी एंगल्फिंग (डिफ़ॉल्ट) | 'original' = सामान्य रेंको */
        closeMode: 'box_close',  /* 'box_close' = तय एटीआर/पॉइंट क्लोज़ (डिफ़ॉल्ट) | 'tf_close' = 1h/TF अधूरा सटीक क्लोज़ */
        renkoMethod: 'atr',     /* Authentic Delta Exchange India Default = ATR (14) */
        atrLength: 14,          /* Default = 14 (User editable!) */
        boxSize: 10,            /* Traditional fallback (User editable!) */
        effectiveBox: 10,
        showWicks: false,       /* Confirmed Brick Wicks (User editable!) */
        upColor: '#089981',     /* Confirmed Up Color (User editable!) */
        downColor: '#F23645',   /* Confirmed Down Color (User editable!) */
        borderUpColor: '#089981',
        borderDownColor: '#F23645',
        wickUpColor: '#089981',
        wickDownColor: '#F23645',
        ghostSameColor: true,   /* Default = Ghost Candle uses EXACT SAME color as Confirmed Candle (100% manual control!) */
        ghostOpacity: 1.0,      /* Default = 1.0 (100% Solid Same Color; User can set 100%, 75%, 50%, 35%) */
        ghostUpColor: '#089981',
        ghostDownColor: '#F23645',
        ghostShowWicks: true,   /* Live Ghost Candle shows up/down movement wick (User editable!) */
        stPeriod: 10,           /* Original SuperTrend Default Reset -> Set to (10, 2) */
        stMult: 2.0
      };
    }

    function dsmDefaultRenkoMeta() {
      return {
        box: 10,
        dec: 1,
        lastClose: 0,
        dir: 0,
        lastTs: 0,
        confirmedLastClose: 0,
        confirmedDir: 0,
        confirmedLastTs: 0,
        confirmedPendHi: -Infinity,
        confirmedPendLo: Infinity,
        ghostCount: 0,
        ghostSig: '',
        formingHigh: -Infinity,
        formingLow: Infinity,
        pendingHigh: -Infinity,
        pendingLow: Infinity,
        livePx: 0,
        liveTime: 0,
        lastClosedCandleTime: 0
      };
    }

    var chartTypeState = Object.assign({ mode: 'renko' }, dsmDefaultRenkoCfg());
    var mainCandleCfg = dsmDefaultCandleCfg();
    var renkoLiveMeta = dsmDefaultRenkoMeta();
    var barSettingsCtx = { open: false, paneIdx: 0, tabMode: 'renko' };

    try {
      var savedCt45 = JSON.parse(window.__dsmLS.getItem('dsm_chart_type_v45') || 'null');
      if (savedCt45 && typeof savedCt45 === 'object') {
        if (savedCt45.mode === 'candle' || savedCt45.mode === 'renko') chartTypeState.mode = savedCt45.mode;
        if (savedCt45.renkoStyle === 'engulfing' || savedCt45.renkoStyle === 'original') chartTypeState.renkoStyle = savedCt45.renkoStyle;
        if (savedCt45.closeMode === 'tf_close' || savedCt45.closeMode === 'box_close') chartTypeState.closeMode = savedCt45.closeMode;
        if (savedCt45.renkoMethod === 'traditional' || savedCt45.renkoMethod === 'atr') chartTypeState.renkoMethod = savedCt45.renkoMethod;
        if (isFinite(Number(savedCt45.boxSize)) && Number(savedCt45.boxSize) > 0) chartTypeState.boxSize = Number(savedCt45.boxSize);
        if (isFinite(Number(savedCt45.atrLength)) && Number(savedCt45.atrLength) >= 1) chartTypeState.atrLength = Math.max(1, Math.min(200, Math.round(Number(savedCt45.atrLength))));
        if (typeof savedCt45.showWicks === 'boolean') chartTypeState.showWicks = savedCt45.showWicks;
        if (savedCt45.upColor) chartTypeState.upColor = savedCt45.upColor;
        if (savedCt45.downColor) chartTypeState.downColor = savedCt45.downColor;
        if (savedCt45.borderUpColor) chartTypeState.borderUpColor = savedCt45.borderUpColor;
        if (savedCt45.borderDownColor) chartTypeState.borderDownColor = savedCt45.borderDownColor;
        if (savedCt45.wickUpColor) chartTypeState.wickUpColor = savedCt45.wickUpColor;
        if (savedCt45.wickDownColor) chartTypeState.wickDownColor = savedCt45.wickDownColor;
        if (typeof savedCt45.ghostSameColor === 'boolean') chartTypeState.ghostSameColor = savedCt45.ghostSameColor;
        if (isFinite(Number(savedCt45.ghostOpacity))) chartTypeState.ghostOpacity = Math.max(0.2, Math.min(1.0, Number(savedCt45.ghostOpacity)));
        if (savedCt45.ghostUpColor) chartTypeState.ghostUpColor = savedCt45.ghostUpColor;
        if (savedCt45.ghostDownColor) chartTypeState.ghostDownColor = savedCt45.ghostDownColor;
        if (typeof savedCt45.ghostShowWicks === 'boolean') chartTypeState.ghostShowWicks = savedCt45.ghostShowWicks;
        if (isFinite(Number(savedCt45.stPeriod)) && Number(savedCt45.stPeriod) >= 2) chartTypeState.stPeriod = Math.max(2, Math.min(200, Math.round(Number(savedCt45.stPeriod))));
        if (isFinite(Number(savedCt45.stMult)) && Number(savedCt45.stMult) >= 0.5) chartTypeState.stMult = Math.max(0.5, Math.min(10, Number(savedCt45.stMult)));
      }
      var savedCnd39 = JSON.parse(window.__dsmLS.getItem('dsm_candle_style_v39') || 'null');
      if (savedCnd39 && typeof savedCnd39 === 'object') {
        Object.assign(mainCandleCfg, savedCnd39);
      }
    } catch (e) {}

    function saveChartTypeState() {
      try {
        window.__dsmLS.setItem('dsm_chart_type_v45', JSON.stringify({
          mode: chartTypeState.mode,
          renkoStyle: chartTypeState.renkoStyle || 'engulfing',
          closeMode: chartTypeState.closeMode || 'box_close',
          renkoMethod: chartTypeState.renkoMethod,
          boxSize: chartTypeState.boxSize,
          atrLength: chartTypeState.atrLength,
          showWicks: !!chartTypeState.showWicks,
          upColor: chartTypeState.upColor,
          downColor: chartTypeState.downColor,
          borderUpColor: chartTypeState.borderUpColor,
          borderDownColor: chartTypeState.borderDownColor,
          wickUpColor: chartTypeState.wickUpColor,
          wickDownColor: chartTypeState.wickDownColor,
          ghostSameColor: chartTypeState.ghostSameColor !== false,
          ghostOpacity: isFinite(Number(chartTypeState.ghostOpacity)) ? Number(chartTypeState.ghostOpacity) : 1.0,
          ghostUpColor: chartTypeState.ghostUpColor || chartTypeState.upColor,
          ghostDownColor: chartTypeState.ghostDownColor || chartTypeState.downColor,
          ghostShowWicks: chartTypeState.ghostShowWicks !== false,
          stPeriod: chartTypeState.stPeriod || 10,
          stMult: chartTypeState.stMult || 2.0
        }));
        window.__dsmLS.setItem('dsm_candle_style_v39', JSON.stringify(mainCandleCfg));
      } catch (e) {}
    }

    function isMainRenkoMode() {
      return chartTypeState.mode === 'renko';
    }

    /* Uniform Pane Descriptor for Pane 0 (Main) OR Extra Pane 1..N */
    function dsmGetPaneDesc(paneIdx) {
      var idx = (typeof paneIdx === 'number' && paneIdx >= 0) ? paneIdx : ((typeof multiLayout !== 'undefined' && multiLayout !== '1' && typeof focusedPaneIdx === 'number') ? focusedPaneIdx : 0);
      if (idx > 0 && typeof extraPanes !== 'undefined' && extraPanes[idx - 1]) {
        var ep = extraPanes[idx - 1];
        if (!ep.renkoCfg) ep.renkoCfg = dsmDefaultRenkoCfg();
        if (!ep.candleCfg) ep.candleCfg = dsmDefaultCandleCfg();
        if (!ep.renkoMeta) ep.renkoMeta = dsmDefaultRenkoMeta();
        if (!ep.renkoOrigTimeMap) ep.renkoOrigTimeMap = {};
        if (!ep.rawCandles) ep.rawCandles = ep.candles ? ep.candles.slice() : [];
        if (!ep.chartType) ep.chartType = 'candle';
        return {
          idx: idx,
          isMain: false,
          pane: ep,
          uid: ep.uid,
          label: 'पैन ' + (idx + 1),
          getSymId: function() { return ep.sym; },
          getTfId: function() { return ep.tf; },
          getMode: function() { return ep.chartType === 'renko' ? 'renko' : 'candle'; },
          setMode: function(m) { ep.chartType = (m === 'renko') ? 'renko' : 'candle'; },
          getRenkoCfg: function() { return ep.renkoCfg; },
          getCandleCfg: function() { return ep.candleCfg; },
          getRenkoMeta: function() { return ep.renkoMeta; },
          getOrigMap: function() { return ep.renkoOrigTimeMap; },
          getRawCandles: function() { return ep.rawCandles; },
          renderFromRaw: function(resetRange) { dsmRenderExtraPaneFromRaw(ep, resetRange); }
        };
      }
      return {
        idx: 0,
        isMain: true,
        pane: null,
        uid: null,
        label: 'पैन 1',
        getSymId: function() { return currentSym; },
        getTfId: function() { return currentTf; },
        getMode: function() { return chartTypeState.mode === 'renko' ? 'renko' : 'candle'; },
        setMode: function(m) { chartTypeState.mode = (m === 'renko') ? 'renko' : 'candle'; saveChartTypeState(); },
        getRenkoCfg: function() { return chartTypeState; },
        getCandleCfg: function() { return mainCandleCfg; },
        getRenkoMeta: function() { return renkoLiveMeta; },
        getOrigMap: function() { return renkoOrigTimeMap; },
        getRawCandles: function() { return rawCandles; },
        renderFromRaw: function(resetRange) { saveChartTypeState(); dsmRenderChartTypeFromRaw(resetRange); }
      };
    }

    function dsmGetFocusedPaneDesc() {
      var idx = (typeof multiLayout !== 'undefined' && multiLayout !== '1' && typeof focusedPaneIdx === 'number' && focusedPaneIdx > 0 && typeof extraPanes !== 'undefined' && extraPanes[focusedPaneIdx - 1])
        ? focusedPaneIdx
        : 0;
      return dsmGetPaneDesc(idx);
    }

    function dsmApplyCandleStyleToSeries(ser, cfg) {
      if (!ser || !cfg) return;
      try {
        ser.applyOptions({
          upColor: cfg.upColor || '#00FFAA',
          downColor: cfg.downColor || '#FF2E54',
          borderUpColor: cfg.syncBorder ? (cfg.upColor || '#00FFAA') : (cfg.borderUpColor || cfg.upColor || '#00FFAA'),
          borderDownColor: cfg.syncBorder ? (cfg.downColor || '#FF2E54') : (cfg.borderDownColor || cfg.downColor || '#FF3B5C'),
          wickUpColor: cfg.syncWick ? (cfg.upColor || '#00FFAA') : (cfg.wickUpColor || cfg.upColor || '#00FFAA'),
          wickDownColor: cfg.syncWick ? (cfg.downColor || '#FF2E54') : (cfg.wickDownColor || cfg.downColor || '#FF4769')
        });
      } catch (e) {}
    }

    /* Resolve true candle timestamp for monotonic Renko bars (Main OR Extra Pane) */
    function dsmResolveOrigTime(ts, customMap, isRnkOverride) {
      var n = Number(ts);
      if (!isFinite(n)) return ts;
      var useRnk = (isRnkOverride !== undefined) ? !!isRnkOverride : isMainRenkoMode();
      var mp = customMap || renkoOrigTimeMap;
      if (useRnk && mp && Object.prototype.hasOwnProperty.call(mp, n)) {
        return mp[n];
      }
      return n;
    }

    /* Exact Indian Standard Time (IST = UTC+5:30) Bottom Time Axis Formatter matching Delta Exchange India */
    function dsmFmtIstAxisTick(time, tickMarkType, tfIdOverride, customMap, isRnkOverride) {
      var ts = (typeof time === 'number') ? dsmResolveOrigTime(time, customMap, isRnkOverride) : Number(time);
      if (!isFinite(ts)) return '';
      var d = new Date(ts * 1000 + 19800000); /* +5h 30m IST */
      var mos = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      var dd = d.getUTCDate();
      var hh = String(d.getUTCHours()).padStart(2, '0');
      var mm = String(d.getUTCMinutes()).padStart(2, '0');
      var tfObj = tfIdOverride ? (TF_MAP[tfIdOverride] || getTfObj()) : getTfObj();

      if (!tfObj || !tfObj.intraday) {
        if (tickMarkType === 0) return String(d.getUTCFullYear());
        if (tickMarkType === 1) return mos[d.getUTCMonth()];
        return String(dd).padStart(2, '0') + ' ' + mos[d.getUTCMonth()];
      }
      if (tickMarkType === 0) return String(d.getUTCFullYear());
      if (tickMarkType === 1) return mos[d.getUTCMonth()];
      if (tickMarkType === 2 || (hh === '00' && mm === '00')) return String(dd);
      return hh + ':' + mm;
    }

    /* Exact Wilder's RMA ATR(len) for Original Delta/TradingView ATR Renko */
    function dsmCalcWilderAtr(ohlcBars, len) {
      if (!ohlcBars || ohlcBars.length < 2) return 10;
      var p = Math.max(1, Math.min(200, Math.round(Number(len) || 14)));
      var n = ohlcBars.length;
      var trs = new Array(n);
      for (var i = 0; i < n; i++) {
        var b = ohlcBars[i];
        trs[i] = (i === 0)
          ? Math.max(0, b.high - b.low)
          : Math.max(b.high - b.low, Math.abs(b.high - ohlcBars[i - 1].close), Math.abs(b.low - ohlcBars[i - 1].close));
      }
      var initN = Math.min(p, n);
      var sum = 0;
      for (var j = 0; j < initN; j++) sum += trs[j];
      var atr = sum / Math.max(1, initN);
      for (var k = initN; k < n; k++) {
        atr = ((atr * (p - 1)) + trs[k]) / p;
      }
      return (isFinite(atr) && atr > 0) ? atr : 10;
    }

    function dsmResolveRenkoBoxSize(ohlcBars, symObj, rCfg) {
      var cfg = rCfg || chartTypeState;
      var dec = (symObj && typeof symObj.dec === 'number') ? symObj.dec : 1;
      var minTick = Math.pow(10, -dec);
      var box;
      if (cfg.renkoMethod === 'atr') {
        box = dsmCalcWilderAtr(ohlcBars, cfg.atrLength);
      } else {
        box = Number(cfg.boxSize);
        if (!isFinite(box) || box <= 0) box = 10;
      }
      box = Math.max(minTick, Number(box.toFixed(dec)));
      cfg.effectiveBox = box;
      return box;
    }

    function dsmHexToRgba(hex, alpha) {
      var h = String(hex || '').replace('#', '').trim();
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      if (h.length !== 6) return hex || 'rgba(8, 153, 129, 0.34)';
      var r = parseInt(h.slice(0, 2), 16);
      var g = parseInt(h.slice(2, 4), 16);
      var b = parseInt(h.slice(4, 6), 16);
      if (!isFinite(r) || !isFinite(g) || !isFinite(b)) return hex;
      return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
    }

    /* v44 Advance Intelligent Renko + Full Manual Ghost Candle Color/Opacity/Wick Rendering:
       - Confirmed bricks -> 100% solid user-selected colors
       - Ghost / Live Forming bricks -> defaults to EXACT SAME solid color (ghostSameColor: true, ghostOpacity: 1.0)
         and obeys every manual setting the user picks in Renko Settings! */
    function dsmMapBarForLw(b, rCfg) {
      if (!b) return null;
      var isBull = Number(b.close) >= Number(b.open);
      if (b.isRenko) {
        var cfg = rCfg || chartTypeState;
        var upC = cfg.upColor || '#089981';
        var dnC = cfg.downColor || '#F23645';
        var isG = !!(b.isGhost || b.isLiveForming);
        var baseC = isG
          ? ((cfg.ghostSameColor !== false) ? (isBull ? upC : dnC) : (isBull ? (cfg.ghostUpColor || upC) : (cfg.ghostDownColor || dnC)))
          : (isBull ? upC : dnC);
        var gOp = isFinite(Number(cfg.ghostOpacity)) ? Math.max(0.2, Math.min(1.0, Number(cfg.ghostOpacity))) : 1.0;
        var fillC = (isG && gOp < 0.99) ? dsmHexToRgba(baseC, gOp) : baseC;
        var borderC = isG
          ? baseC
          : (isBull ? (cfg.borderUpColor || upC) : (cfg.borderDownColor || dnC));
        var wickC = isG
          ? baseC
          : (isBull ? (cfg.wickUpColor || upC) : (cfg.wickDownColor || dnC));
        var oV = b.open, cV = b.close, hV = b.high, lV = b.low;
        if (b.isLiveForming && cfg.ghostShowWicks === false) {
          hV = Math.max(oV, cV);
          lV = Math.min(oV, cV);
        }
        return {
          time: b.time,
          open: oV,
          high: hV,
          low: lV,
          close: cV,
          color: fillC,
          borderColor: borderC,
          wickColor: wickC
        };
      }
      return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close };
    }

    function dsmIsLastRawCandleOpen(ohlcBars, tfObjOverride) {
      if (!ohlcBars || ohlcBars.length < 2) return false;
      if (!tfObjOverride && replayState && replayState.active) {
        return !!(replayState.curTarget && replayState.remainSec > 0);
      }
      var tfObj = tfObjOverride || getTfObj();
      var nowSec = Math.floor(Date.now() / 1000);
      var curBarStart = getBarStart(nowSec, tfObj);
      var lastT = Math.floor(Number(ohlcBars[ohlcBars.length - 1].time) || 0);
      return lastT >= curBarStart;
    }

    /* Shared Pure Original + Live Ghost Renko Brick Generator (Both 100% Solid Identical Color · Treated as Closed by SuperTrend!) */
    /* v45 Engulfing Full-Body Renko + Original Renko Brick Generator:
       - Continuation in same direction: opens at previous close -> closes 1 full box ahead (e.g. 30 pts)
       - Reversal when engulfingFlag = true (Default): opens RIGHT AT previous close (ZERO GAP!) and closes
         1 full box beyond previous candle's opposite end (2 * box full body, e.g. 60 pts) — cleanly engulfing
         the previous candle like a Bullish Engulfing or Bearish Engulfing candle!
       - Reversal when engulfingFlag = false (Manual Original mode): standard 1-box reversal brick. */
    function dsmEmitRenkoStepsFromState(startClose, startDir, startTs, targetPx, origT, box, dec, showWicks, pendHi, pendLo, volAmt, isGhostFlag, engulfingFlag) {
      var out = [];
      var curClose = startClose;
      var curDir = startDir;
      var curTs = startTs;
      var guard = 0;
      var firstInBar = true;
      var useEngulf = (engulfingFlag !== false);
      var vBar = Math.max(1, Math.round(Number(volAmt) || 100));

      function pushB(o, c, prevBrickClose, useWick, isEngRev) {
        var t = Math.max(origT, curTs + 1);
        curTs = t;
        var oF = Number(o.toFixed(dec));
        var cF = Number(c.toFixed(dec));
        var hi = Math.max(oF, cF);
        var lo = Math.min(oF, cF);
        if (showWicks && useWick) {
          if (isFinite(pendHi)) hi = Math.max(hi, Number(pendHi.toFixed(dec)));
          if (isFinite(pendLo)) lo = Math.min(lo, Number(pendLo.toFixed(dec)));
        }
        out.push({
          time: t,
          origTime: origT,
          open: oF,
          high: hi,
          low: lo,
          close: cF,
          prevClose: Number(prevBrickClose.toFixed(dec)),
          volume: vBar,
          isRenko: true,
          isGhost: !!isGhostFlag,
          isEngulfingReversal: !!isEngRev,
          brickBox: box,
          brickDir: (cF >= oF) ? 1 : -1
        });
      }

      if (curDir === 0) {
        while (targetPx >= curClose + box && guard++ < 400) {
          pushB(curClose, curClose + box, curClose, firstInBar, false);
          curClose += box; curDir = 1; firstInBar = false;
        }
        while (curDir === 0 && targetPx <= curClose - box && guard++ < 400) {
          pushB(curClose, curClose - box, curClose, firstInBar, false);
          curClose -= box; curDir = -1; firstInBar = false;
        }
      } else if (curDir === 1) {
        while (targetPx >= curClose + box && guard++ < 400) {
          pushB(curClose, curClose + box, curClose, firstInBar, false);
          curClose += box; firstInBar = false;
        }
        if (targetPx <= curClose - 2 * box) {
          var revOpenDn = useEngulf ? curClose : (curClose - box);
          pushB(revOpenDn, curClose - 2 * box, curClose, firstInBar, useEngulf);
          curClose -= 2 * box; curDir = -1; firstInBar = false;
          while (targetPx <= curClose - box && guard++ < 400) {
            pushB(curClose, curClose - box, curClose, false, false);
            curClose -= box;
          }
        }
      } else if (curDir === -1) {
        while (targetPx <= curClose - box && guard++ < 400) {
          pushB(curClose, curClose - box, curClose, firstInBar, false);
          curClose -= box; firstInBar = false;
        }
        if (targetPx >= curClose + 2 * box) {
          var revOpenUp = useEngulf ? curClose : (curClose + box);
          pushB(revOpenUp, curClose + 2 * box, curClose, firstInBar, useEngulf);
          curClose += 2 * box; curDir = 1; firstInBar = false;
          while (targetPx >= curClose + box && guard++ < 400) {
            pushB(curClose, curClose + box, curClose, false, false);
            curClose += box;
          }
        }
      }

      return { bricks: out, lastClose: curClose, dir: curDir, lastTs: curTs };
    }

    /* v43: Build 1 Live Opening/Moving Ghost Renko Candle that opens at the last brick's close
       and moves up/down in real time on every single tick just like a regular candle! */
    function dsmMakeLiveFormingRenkoBrick(anchorClose, anchorTs, livePx, origT, box, dec, formHi, formLo, volAmt) {
      var oF = Number(Number(anchorClose).toFixed(dec));
      var cF = Number(Number(livePx).toFixed(dec));
      var hi = Math.max(oF, cF);
      var lo = Math.min(oF, cF);
      if (isFinite(formHi)) hi = Math.max(hi, Number(Number(formHi).toFixed(dec)));
      if (isFinite(formLo)) lo = Math.min(lo, Number(Number(formLo).toFixed(dec)));
      var t = Math.max(Math.floor(Number(origT) || 0), Math.floor(Number(anchorTs) || 0) + 1);
      return {
        time: t,
        origTime: Math.floor(Number(origT) || t),
        open: oF,
        high: hi,
        low: lo,
        close: cF,
        prevClose: oF,
        volume: Math.max(1, Math.round(Number(volAmt) || 10)),
        isRenko: true,
        isGhost: true,
        isLiveForming: true,
        brickBox: box,
        brickDir: (cF >= oF) ? 1 : -1
      };
    }

    function dsmStripTailGhosts(dispArr, rMap) {
      var removed = 0;
      while (dispArr && dispArr.length && dispArr[dispArr.length - 1].isGhost) {
        var popped = dispArr.pop();
        if (rMap && popped && Object.prototype.hasOwnProperty.call(rMap, popped.time)) {
          delete rMap[popped.time];
        }
        removed++;
      }
      return removed;
    }

    function dsmBuildOriginalRenkoFor(ohlcBars, symObj, rCfg, outOrigMap, outMeta, tfObjOverride) {
      if (!ohlcBars || !ohlcBars.length) return [];
      var cfg = rCfg || chartTypeState;
      var dec = (symObj && typeof symObj.dec === 'number') ? symObj.dec : 1;
      var lastRawOpen = dsmIsLastRawCandleOpen(ohlcBars, tfObjOverride);
      var closedCount = lastRawOpen ? (ohlcBars.length - 1) : ohlcBars.length;
      if (closedCount < 1) closedCount = ohlcBars.length;

      var closedSlice = ohlcBars.slice(0, closedCount);
      var box = dsmResolveRenkoBoxSize(closedSlice, symObj, cfg);
      var showWicks = !!cfg.showWicks;

      var bricks = [];
      if (outOrigMap) {
        for (var mk in outOrigMap) { if (Object.prototype.hasOwnProperty.call(outOrigMap, mk)) delete outOrigMap[mk]; }
      }
      var lastClose = Math.round(Number(closedSlice[0].close) / box) * box;
      var dir = 0;
      var lastTs = Math.floor(Number(closedSlice[0].time) || 0) - 1;
      var pendHi = Number(closedSlice[0].high || closedSlice[0].close);
      var pendLo = Number(closedSlice[0].low || closedSlice[0].close);

      for (var i = 0; i < closedSlice.length; i++) {
        var b = closedSlice[i];
        if (!b || !isFinite(b.close)) continue;
        var origT = Math.floor(Number(b.time) || 0);
        var p = Number(b.close);
        if (b.high > pendHi) pendHi = b.high;
        if (b.low < pendLo) pendLo = b.low;

        var step = dsmEmitRenkoStepsFromState(lastClose, dir, lastTs, p, origT, box, dec, showWicks, pendHi, pendLo, b.volume, false, (cfg.renkoStyle !== 'original'));
        if (step.bricks.length) {
          for (var k = 0; k < step.bricks.length; k++) {
            var nb = step.bricks[k];
            if (outOrigMap) outOrigMap[nb.time] = nb.origTime;
            bricks.push(nb);
          }
          lastClose = step.lastClose;
          dir = step.dir;
          lastTs = step.lastTs;
          pendHi = lastClose;
          pendLo = lastClose;
        }
        /* v44 Intelligent 1h/TF Exact Close Mode: Wherever the timeframe candle closes, lock the closing brick RIGHT THERE
           so the very next candle opens immediately from that exact closing price! */
        if ((cfg.closeMode || 'box_close') === 'tf_close') {
          var pCloseF = Number(p.toFixed(dec));
          var minTickC = Math.pow(10, -dec);
          if (Math.abs(pCloseF - lastClose) >= minTickC * 0.5) {
            var tLock = Math.max(origT, lastTs + 1);
            var oLock = Number(lastClose.toFixed(dec));
            var hiLock = Math.max(oLock, pCloseF);
            var loLock = Math.min(oLock, pCloseF);
            if (showWicks) {
              if (isFinite(pendHi)) hiLock = Math.max(hiLock, Number(pendHi.toFixed(dec)));
              if (isFinite(pendLo)) loLock = Math.min(loLock, Number(pendLo.toFixed(dec)));
            }
            var lockB = {
              time: tLock,
              origTime: origT,
              open: oLock,
              high: hiLock,
              low: loLock,
              close: pCloseF,
              prevClose: oLock,
              volume: Math.max(1, Math.round(Number(b.volume) || 100)),
              isRenko: true,
              isGhost: false,
              isTfCloseBrick: true,
              brickBox: box,
              brickDir: (pCloseF >= oLock) ? 1 : -1
            };
            if (outOrigMap) outOrigMap[tLock] = origT;
            bricks.push(lockB);
            lastClose = pCloseF;
            dir = lockB.brickDir;
            lastTs = tLock;
            pendHi = pCloseF;
            pendLo = pCloseF;
          }
        }
      }

      if (!bricks.length && closedSlice.length) {
        var b0 = closedSlice[closedSlice.length - 1];
        var t0 = Math.floor(Number(b0.time) || 0);
        if (outOrigMap) outOrigMap[t0] = t0;
        bricks.push({
          time: t0, origTime: t0,
          open: Number(b0.open.toFixed(dec)), high: Number(b0.high.toFixed(dec)),
          low: Number(b0.low.toFixed(dec)), close: Number(b0.close.toFixed(dec)),
          prevClose: Number(b0.open.toFixed(dec)),
          volume: Math.max(1, Math.round(b0.volume || 10)),
          isRenko: true, isGhost: false, brickBox: box, brickDir: (b0.close >= b0.open) ? 1 : -1
        });
        lastClose = Number(b0.close.toFixed(dec));
        dir = (b0.close >= b0.open) ? 1 : -1;
        lastTs = t0;
      }

      /* Save exact Confirmed State BEFORE appending Live Ghost Renko Bricks! */
      var confClose = lastClose;
      var confDir = dir;
      var confTs = lastTs;
      var confPendHi = pendHi;
      var confPendLo = pendLo;

      var lastRaw = ohlcBars[ohlcBars.length - 1];
      var lastClosed = closedSlice[closedSlice.length - 1];
      var livePxNow = Number((lastRaw ? lastRaw.close : confClose).toFixed(dec));
      var liveOrigT = Math.floor(Number(lastRaw ? lastRaw.time : confTs) || 0);
      var ghostCount = 0;
      var ghostSig = '0|0';

      /* v43: Append Completed Intra-Candle Ghost Bricks + 1 Live Opening/Moving Ghost Candle (moves up/down every tick!) */
      var formHiInit = livePxNow;
      var formLoInit = livePxNow;
      if (lastRaw && isFinite(livePxNow) && livePxNow > 0) {
        if (lastRawOpen) {
          var gHi = Math.max(confPendHi, Number(lastRaw.high || livePxNow));
          var gLo = Math.min(confPendLo, Number(lastRaw.low || livePxNow));
          var gRes = dsmEmitRenkoStepsFromState(confClose, confDir, confTs, livePxNow, liveOrigT, box, dec, showWicks, gHi, gLo, lastRaw.volume || 100, true, (cfg.renkoStyle !== 'original'));
          if (gRes.bricks.length) {
            for (var gi = 0; gi < gRes.bricks.length; gi++) {
              var gb = gRes.bricks[gi];
              if (outOrigMap) outOrigMap[gb.time] = gb.origTime;
              bricks.push(gb);
            }
            lastClose = gRes.lastClose;
            dir = gRes.dir;
            lastTs = gRes.lastTs;
            ghostCount = gRes.bricks.length;
            var lastG = gRes.bricks[gRes.bricks.length - 1];
            ghostSig = ghostCount + '|' + lastG.close + '_' + lastG.brickDir;
          } else {
            formHiInit = Math.max(livePxNow, Number(lastRaw.high || livePxNow));
            formLoInit = Math.min(livePxNow, Number(lastRaw.low || livePxNow));
          }
        }
        /* Always open 1 Live Forming Ghost Candle right at lastClose -> moves up/down like a normal candle! */
        var formBrick = dsmMakeLiveFormingRenkoBrick(lastClose, lastTs, livePxNow, liveOrigT, box, dec, formHiInit, formLoInit, lastRaw.volume || 10);
        if (outOrigMap) outOrigMap[formBrick.time] = formBrick.origTime;
        bricks.push(formBrick);
      }

      if (bricks.length > DSM_RENKO_MAX_BARS) {
        bricks = bricks.slice(bricks.length - DSM_RENKO_MAX_BARS);
      }

      if (outMeta) {
        outMeta.box = box;
        outMeta.dec = dec;
        outMeta.confirmedLastClose = confClose;
        outMeta.confirmedDir = confDir;
        outMeta.confirmedLastTs = confTs;
        outMeta.confirmedPendHi = confPendHi;
        outMeta.confirmedPendLo = confPendLo;
        outMeta.ghostCount = ghostCount;
        outMeta.ghostSig = ghostSig;
        outMeta.formingHigh = formHiInit;
        outMeta.formingLow = formLoInit;
        outMeta.lastClose = lastClose;
        outMeta.dir = dir;
        outMeta.lastTs = lastTs;
        outMeta.pendingHigh = lastRawOpen ? Number(lastRaw.high || livePxNow) : confPendHi;
        outMeta.pendingLow = lastRawOpen ? Number(lastRaw.low || livePxNow) : confPendLo;
        outMeta.livePx = livePxNow;
        outMeta.liveTime = liveOrigT;
        outMeta.lastClosedCandleTime = lastClosed ? Math.floor(Number(lastClosed.time) || 0) : 0;
      }
      return bricks;
    }

    function dsmBuildOriginalRenko(ohlcBars, symObj) {
      return dsmBuildOriginalRenkoFor(ohlcBars, symObj, chartTypeState, renkoOrigTimeMap, renkoLiveMeta, null);
    }

    /* v43 Live Opening/Moving Ghost Renko Candle + Confirmed Close Sync:
       - Every live tick updates the open Ghost Renko candle smoothly (O(1) 60 FPS) just like a regular candle!
       - When a full Renko brick completes OR timeframe candle closes -> locks brick, updates SuperTrend (10, 2),
         opens the next live Ghost candle immediately, and triggers DSM AI on closed signal! */
    function dsmSyncRenkoLiveTickFor(dispArr, seriesObj, volSerObj, stHaloSer, stMainSer, symId, rCfg, rMap, rMeta, px, origT, volAmt, isCandleClose, isMainPane) {
      if (!isFinite(px) || px <= 0 || !rMeta) return false;
      var dec = rMeta.dec || 1;
      var box = rMeta.box || 10;
      var pNow = Number(px.toFixed(dec));
      var cOrigT = Math.floor(Number(origT) || 0);
      var cVol = Math.max(1, Math.round(Number(volAmt) || 100));

      rMeta.livePx = pNow;
      rMeta.liveTime = cOrigT;
      if (pNow > rMeta.pendingHigh) rMeta.pendingHigh = pNow;
      if (pNow < rMeta.pendingLow) rMeta.pendingLow = pNow;
      if (!isFinite(rMeta.formingHigh) || pNow > rMeta.formingHigh) rMeta.formingHigh = pNow;
      if (!isFinite(rMeta.formingLow) || pNow < rMeta.formingLow) rMeta.formingLow = pNow;

      var baseClose = (isFinite(rMeta.confirmedLastClose) && rMeta.confirmedLastClose > 0) ? rMeta.confirmedLastClose : rMeta.lastClose;
      var baseDir = (rMeta.confirmedDir !== undefined) ? rMeta.confirmedDir : rMeta.dir;
      var baseTs = (rMeta.confirmedLastTs > 0) ? rMeta.confirmedLastTs : rMeta.lastTs;

      if (!isCandleClose) {
        var gRes = dsmEmitRenkoStepsFromState(baseClose, baseDir, baseTs, pNow, cOrigT, box, dec, !!rCfg.showWicks, rMeta.pendingHigh, rMeta.pendingLow, cVol, true, (rCfg.renkoStyle !== 'original'));
        var gLen = gRes.bricks.length;
        var nextSig = gLen + '|' + (gLen ? (gRes.bricks[gLen - 1].close + '_' + gRes.bricks[gLen - 1].brickDir) : '0');

        /* O(1) Ultra-Fast Path: Update the live opening/moving Ghost Candle in-place on every tick! */
        if (nextSig === rMeta.ghostSig && dispArr.length && dispArr[dispArr.length - 1].isLiveForming) {
          var liveB = dispArr[dispArr.length - 1];
          liveB.close = pNow;
          if (pNow > liveB.high) liveB.high = pNow;
          if (pNow < liveB.low) liveB.low = pNow;
          liveB.brickDir = (liveB.close >= liveB.open) ? 1 : -1;
          liveB.volume = Math.max(1, Math.round(Number(liveB.volume || 0) + Math.max(1, cVol * 0.25)));
          if (seriesObj) {
            try { seriesObj.update(dsmMapBarForLw(liveB, rCfg)); } catch (e) {}
          }
          if (volSerObj) {
            try { volSerObj.update(candleToVolBar(liveB)); } catch (e) {}
          }
          if (typeof syncNativeSt100Tick === 'function' && stMainSer && dispArr.length >= 2) {
            syncNativeSt100Tick(dispArr, symId, stHaloSer, stMainSer, isMainPane);
          }
          return false;
        }

        /* Full Ghost box completed or retracted -> Rebuild tail cleanly & open fresh Live Forming Ghost Candle! */
        var prevGhostCount = Number(rMeta.ghostCount || 0);
        dsmStripTailGhosts(dispArr, rMap);
        for (var gi = 0; gi < gLen; gi++) {
          var gb = gRes.bricks[gi];
          if (rMap) rMap[gb.time] = gb.origTime;
          dispArr.push(gb);
        }
        rMeta.formingHigh = pNow;
        rMeta.formingLow = pNow;
        var formBrick = dsmMakeLiveFormingRenkoBrick(gRes.lastClose, gRes.lastTs, pNow, cOrigT, box, dec, pNow, pNow, cVol);
        if (rMap) rMap[formBrick.time] = formBrick.origTime;
        dispArr.push(formBrick);

        rMeta.ghostCount = gLen;
        rMeta.ghostSig = nextSig;
        rMeta.lastClose = gRes.lastClose;
        rMeta.dir = gRes.dir;
        rMeta.lastTs = gRes.lastTs;

        if (seriesObj) {
          try { seriesObj.setData(dispArr.map(function(b) { return dsmMapBarForLw(b, rCfg); })); } catch (e) {}
        }
        if (volSerObj) {
          try { volSerObj.setData(dispArr.map(candleToVolBar)); } catch (e) {}
        }
        if (typeof st100State !== 'undefined' && isMainPane) { st100State.cacheKey = ''; st100State.fastBaseKey = ''; }
        if (typeof syncNativeSt100All === 'function' && stMainSer && dispArr.length) {
          syncNativeSt100All(dispArr, symId, stHaloSer, stMainSer, isMainPane);
        }
        if (isMainPane) {
          computeSupertrend10_2();
          if (gLen > prevGhostCount && !replayState.active && typeof onAutoTradeMarketTick === 'function' && typeof autoTrade !== 'undefined' && autoTrade.enabled && !autoTrade.halted) {
            setTimeout(function() { try { onAutoTradeMarketTick(pNow, true); } catch (e) {} }, 0);
          }
        }
        return (gLen !== prevGhostCount);
      }

      /* Timeframe candle JUST CLOSED -> Lock permanent Confirmed Renko bricks (and exact TF Close brick if closeMode === 'tf_close'),
         then immediately open next Live Ghost Candle RIGHT at that exact closing price! */
      dsmStripTailGhosts(dispArr, rMap);
      var cRes = dsmEmitRenkoStepsFromState(baseClose, baseDir, baseTs, pNow, cOrigT, box, dec, !!rCfg.showWicks, rMeta.pendingHigh, rMeta.pendingLow, cVol, false, (rCfg.renkoStyle !== 'original'));
      var cLen = cRes.bricks.length;
      for (var ci = 0; ci < cLen; ci++) {
        var cb = cRes.bricks[ci];
        if (rMap) rMap[cb.time] = cb.origTime;
        dispArr.push(cb);
      }
      var finalClosePx = cRes.lastClose;
      var finalCloseDir = cRes.dir;
      var finalCloseTs = cRes.lastTs;

      if ((rCfg.closeMode || 'box_close') === 'tf_close') {
        var minTickLive = Math.pow(10, -dec);
        if (Math.abs(pNow - finalClosePx) >= minTickLive * 0.5) {
          var tLockL = Math.max(cOrigT, finalCloseTs + 1);
          var oLockL = Number(finalClosePx.toFixed(dec));
          var hiLockL = Math.max(oLockL, pNow);
          var loLockL = Math.min(oLockL, pNow);
          if (rCfg.showWicks) {
            if (isFinite(rMeta.pendingHigh)) hiLockL = Math.max(hiLockL, Number(rMeta.pendingHigh.toFixed(dec)));
            if (isFinite(rMeta.pendingLow)) loLockL = Math.min(loLockL, Number(rMeta.pendingLow.toFixed(dec)));
          }
          var lockLiveB = {
            time: tLockL,
            origTime: cOrigT,
            open: oLockL,
            high: hiLockL,
            low: loLockL,
            close: pNow,
            prevClose: oLockL,
            volume: cVol,
            isRenko: true,
            isGhost: false,
            isTfCloseBrick: true,
            brickBox: box,
            brickDir: (pNow >= oLockL) ? 1 : -1
          };
          if (rMap) rMap[tLockL] = cOrigT;
          dispArr.push(lockLiveB);
          finalClosePx = pNow;
          finalCloseDir = lockLiveB.brickDir;
          finalCloseTs = tLockL;
          cLen++;
        }
      }

      rMeta.confirmedLastClose = finalClosePx;
      rMeta.confirmedDir = finalCloseDir;
      rMeta.confirmedLastTs = finalCloseTs;
      rMeta.confirmedPendHi = cLen > 0 ? finalClosePx : rMeta.pendingHigh;
      rMeta.confirmedPendLo = cLen > 0 ? finalClosePx : rMeta.pendingLow;
      rMeta.ghostCount = 0;
      rMeta.ghostSig = '0|0';
      rMeta.formingHigh = pNow;
      rMeta.formingLow = pNow;
      rMeta.lastClose = finalClosePx;
      rMeta.dir = finalCloseDir;
      rMeta.lastTs = finalCloseTs;
      rMeta.pendingHigh = cLen > 0 ? pNow : rMeta.pendingHigh;
      rMeta.pendingLow = cLen > 0 ? pNow : rMeta.pendingLow;
      rMeta.lastClosedCandleTime = cOrigT;

      /* Open the next Live Forming Ghost Candle IMMEDIATELY at exact closing price! */
      var nextFormB = dsmMakeLiveFormingRenkoBrick(finalClosePx, finalCloseTs, pNow, cOrigT, box, dec, pNow, pNow, 10);
      if (rMap) rMap[nextFormB.time] = nextFormB.origTime;
      dispArr.push(nextFormB);

      if (seriesObj) {
        try { seriesObj.setData(dispArr.map(function(b) { return dsmMapBarForLw(b, rCfg); })); } catch (e) {}
      }
      if (volSerObj) {
        try { volSerObj.setData(dispArr.map(candleToVolBar)); } catch (e) {}
      }
      if (typeof st100State !== 'undefined' && isMainPane) { st100State.cacheKey = ''; st100State.fastBaseKey = ''; }
      if (typeof syncNativeSt100All === 'function' && stMainSer && dispArr.length) {
        syncNativeSt100All(dispArr, symId, stHaloSer, stMainSer, isMainPane);
      }
      if (isMainPane) {
        computeSupertrend10_2();
        if (cLen > 0 && !replayState.active && typeof onAutoTradeMarketTick === 'function' && typeof autoTrade !== 'undefined' && autoTrade.enabled && !autoTrade.halted) {
          setTimeout(function() { try { onAutoTradeMarketTick(pNow, true); } catch (e) {} }, 0);
        }
      }
      return cLen > 0;
    }

    function dsmSyncRenkoLiveTick(px, origT, volAmt, isCandleClose) {
      if (!isMainRenkoMode()) return false;
      var ok = dsmSyncRenkoLiveTickFor(candles, candleSeries, volumeSeries, st100HaloSeries, st100Series, currentSym, chartTypeState, renkoOrigTimeMap, renkoLiveMeta, px, origT, volAmt, isCandleClose, true);
      if (ok && candles.length > DSM_RENKO_MAX_BARS + 250) {
        candles = candles.slice(candles.length - DSM_RENKO_MAX_BARS);
        if (lwChart && candleSeries) {
          candleSeries.setData(candles.map(function(b) { return dsmMapBarForLw(b, chartTypeState); }));
          syncMainVolumeAll();
        }
      }
      return ok;
    }

    /* Crisp Delta Exchange India Dotted Projection Line (Works on BOTH Main Pane & Extra Panes!) */
    function drawRenkoProjectionOverlay(ctx, b) {
      return; /* v42: Pure Delta Exchange India renders genuine translucent Projection Bricks natively — no fake dotted line! */
      var rMeta = null, rCfg = null, isRnk = false;
      if (activeCtxPaneUid) {
        var ep = getExtraPaneByUid(activeCtxPaneUid);
        if (!ep || ep.chartType !== 'renko') return;
        isRnk = true;
        rMeta = ep.renkoMeta;
        rCfg = ep.renkoCfg;
      } else {
        if (!isMainRenkoMode()) return;
        isRnk = true;
        rMeta = renkoLiveMeta;
        rCfg = chartTypeState;
      }
      if (!isRnk || !candles.length || !rMeta) return;
      var lastB = candles[candles.length - 1];
      var livePx = (isFinite(rMeta.livePx) && rMeta.livePx > 0) ? rMeta.livePx : getSymObj().price;
      if (!lastB || !isFinite(livePx) || livePx <= 0) return;

      var x0 = timeToX(lastB.time);
      var y0 = priceToY(lastB.close);
      var y1 = priceToY(livePx);
      if (x0 === null || y0 === null || y1 === null) return;
      if (Math.abs(livePx - lastB.close) < 0.05) return;

      var box = Math.max(0.1, rMeta.box || (rCfg && rCfg.effectiveBox) || 10);
      var stepPx = 9;
      if (candles.length >= 2) {
        var xp = timeToX(candles[candles.length - 2].time);
        if (xp !== null && isFinite(xp) && (x0 - xp) > 0.5) stepPx = (x0 - xp);
      }
      var projBricks = Math.max(1, Math.min(80, Math.abs(livePx - lastB.close) / box));
      var x1 = Math.min(b.plotW - 4, x0 + Math.max(10, projBricks * stepPx));
      if (x1 <= x0 + 2) return;

      var isUpProj = livePx >= lastB.close;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, b.plotW, b.plotH);
      ctx.clip();
      ctx.strokeStyle = isUpProj ? 'rgba(220, 232, 244, 0.72)' : 'rgba(255, 110, 130, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = isUpProj ? '#00FFAA' : '#FF3355';
      ctx.beginPath();
      ctx.arc(x1, y1, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function syncExtraPaneChartTypeBtn(p) {
      if (!p) return;
      var btn = document.getElementById('mcCtBtn_' + p.uid);
      if (!btn) return;
      var isRnk = (p.chartType === 'renko');
      btn.className = 'mc-act-btn ' + (isRnk ? 'ct-renko' : 'ct-candle');
      var rCfg = p.renkoCfg || dsmDefaultRenkoCfg();
      btn.textContent = isRnk ? ('रेंको ' + (rCfg.renkoMethod === 'atr' ? ('A' + rCfg.atrLength) : rCfg.boxSize)) : 'कैंडल';
    }

    function dsmRenderExtraPaneFromRaw(p, resetRange) {
      if (!p) return;
      if (!p.rawCandles || !p.rawCandles.length) return;
      if (!p.renkoCfg) p.renkoCfg = dsmDefaultRenkoCfg();
      if (!p.candleCfg) p.candleCfg = dsmDefaultCandleCfg();
      if (!p.renkoMeta) p.renkoMeta = dsmDefaultRenkoMeta();
      if (!p.renkoOrigTimeMap) p.renkoOrigTimeMap = {};
      var symObj = SYMBOLS[p.sym] || { dec: p.isOpt ? ((p.optMeta && p.optMeta.und === 'ETH') ? 2 : 1) : 1 };
      var tfObj = TF_MAP[p.tf] || TF_MAP['5m'];

      if (p.chartType === 'renko') {
        p.candles = dsmBuildOriginalRenkoFor(p.rawCandles, symObj, p.renkoCfg, p.renkoOrigTimeMap, p.renkoMeta, tfObj);
      } else {
        p.candles = p.rawCandles.slice();
        dsmApplyCandleStyleToSeries(p.series, p.candleCfg);
      }

      var lastRaw = p.rawCandles[p.rawCandles.length - 1];
      if (lastRaw) {
        p.livePx = lastRaw.close;
        updateExtraPaneHeaderPrice(p, lastRaw.close, lastRaw.open);
      }
      if (p.series) {
        p.series.setData(p.candles.map(function(b) { return dsmMapBarForLw(b, p.renkoCfg); }));
        if (p.volSeries) { try { p.volSeries.setData(p.candles.map(candleToVolBar)); } catch (e) {} }
        if (typeof syncNativeSt100All === 'function' && p.st100Series) {
          syncNativeSt100All(p.candles, p.sym, p.st100HaloSeries, p.st100Series, false);
        }
        if (resetRange && p.chart) {
          var n = p.candles.length;
          if (n > 45) p.chart.timeScale().setVisibleLogicalRange({ from: n - 45, to: n + 10 });
          else p.chart.timeScale().fitContent();
        }
      }
      syncExtraPaneChartTypeBtn(p);
      if (typeof syncExtraPaneTradeOverlays === 'function') syncExtraPaneTradeOverlays(p);
      syncChartTypeUi();
    }

    function syncChartTypeUi() {
      var desc = dsmGetFocusedPaneDesc();
      var isRnk = (desc.getMode() === 'renko');
      var rCfg = desc.getRenkoCfg();
      var sObj = SYMBOLS[desc.getSymId()] || getSymObj();
      var dec = (sObj && typeof sObj.dec === 'number') ? sObj.dec : 1;
      var rawArr = desc.getRawCandles();
      var effBox = (rawArr && rawArr.length) ? dsmResolveRenkoBoxSize(rawArr, sObj, rCfg) : (rCfg.effectiveBox || rCfg.boxSize || 10);
      var isEngStyle = (rCfg.renkoStyle !== 'original');
      var stPref = isEngStyle ? 'एंगल्फिंग रेंको' : 'सामान्य रेंको';
      var specTxt = (rCfg.renkoMethod === 'atr')
        ? (stPref + ' [ATR ' + rCfg.atrLength + ' · ' + effBox.toFixed(dec) + ']')
        : (stPref + ' [पॉइंट ' + Number(rCfg.boxSize || 10) + ']');
      var isMulti = (typeof multiLayout !== 'undefined' && multiLayout !== '1');
      var pPref = isMulti ? ('P' + (desc.idx + 1) + ' ') : '';

      var elTopGrp = document.getElementById('dsmRenkoTopGroup');
      if (elTopGrp) elTopGrp.classList.toggle('renko-on', isRnk);
      if (elChartTypeBtn) elChartTypeBtn.classList.toggle('renko-on', isRnk);
      if (elHudChartTypePill) elHudChartTypePill.classList.toggle('renko', isRnk);
      if (elChartTypeMiniLbl) {
        elChartTypeMiniLbl.textContent = isRnk ? 'रेंको' : 'कैंडल';
      }

      var pBadge = document.getElementById('ctPaneBadge');
      if (pBadge) pBadge.textContent = desc.label + ' · ' + desc.getSymId();
      var elCur = document.getElementById('ctPopCur');
      if (elCur) {
        elCur.textContent = isRnk ? 'रेंको' : 'कैंडल';
        elCur.style.color = isRnk ? '#00FFAA' : '#FFE047';
      }
      var bCnd = document.getElementById('ctModeCandleBtn');
      var bRnk = document.getElementById('ctModeRenkoBtn');
      if (bCnd) bCnd.classList.toggle('active', !isRnk);
      if (bRnk) bRnk.classList.toggle('active-renko', isRnk);

      var bEng = document.getElementById('ctStyleEngBtn');
      var bOrg = document.getElementById('ctStyleOrigBtn');
      var sBdg = document.getElementById('ctStyleBadge');
      if (bEng) bEng.classList.toggle('active', isEngStyle);
      if (bOrg) bOrg.classList.toggle('active', !isEngStyle);
      if (sBdg) sBdg.textContent = isEngStyle ? 'फुल बॉडी' : 'गैप (मूल)';

      var bTr = document.getElementById('ctMethTradBtn');
      var bAt = document.getElementById('ctMethAtrBtn');
      if (bTr) bTr.classList.toggle('active', rCfg.renkoMethod === 'traditional');
      if (bAt) bAt.classList.toggle('active', rCfg.renkoMethod === 'atr');

      var rTr = document.getElementById('ctTradRow');
      var rAt = document.getElementById('ctAtrRow');
      if (rTr) rTr.style.display = (rCfg.renkoMethod === 'traditional') ? 'block' : 'none';
      if (rAt) rAt.style.display = (rCfg.renkoMethod === 'atr') ? 'block' : 'none';

      var inpBox = document.getElementById('ctBoxSizeInp');
      if (inpBox && document.activeElement !== inpBox) inpBox.value = rCfg.boxSize;
      var inpAtr = document.getElementById('ctAtrLenInp');
      if (inpAtr && document.activeElement !== inpAtr) inpAtr.value = rCfg.atrLength;

      var effEl = document.getElementById('ctEffBoxLbl');
      if (effEl) effEl.textContent = effBox.toFixed(dec) + ' पॉइंट';
      var sumEl = document.getElementById('ctMetaSummary');
      if (sumEl) sumEl.textContent = specTxt;
      var wBtn = document.getElementById('ctWickBtn');
      if (wBtn) {
        wBtn.textContent = rCfg.showWicks ? 'विक: ON' : 'विक: OFF';
        wBtn.classList.toggle('active', !!rCfg.showWicks);
      }

      if (elChartTypePopover) {
        var boxChips = elChartTypePopover.querySelectorAll('.ct-chip[data-box]');
        for (var i = 0; i < boxChips.length; i++) {
          boxChips[i].classList.toggle('active', Number(boxChips[i].getAttribute('data-box')) === Number(rCfg.boxSize));
        }
        var atrChips = elChartTypePopover.querySelectorAll('.ct-chip[data-atr]');
        for (var j = 0; j < atrChips.length; j++) {
          atrChips[j].classList.toggle('active', Number(atrChips[j].getAttribute('data-atr')) === Number(rCfg.atrLength));
        }
      }
      if (typeof extraPanes !== 'undefined' && extraPanes) {
        for (var k = 0; k < extraPanes.length; k++) syncExtraPaneChartTypeBtn(extraPanes[k]);
      }
    }

    function dsmRenderChartTypeFromRaw(resetVisibleRange) {
      if (!rawCandles || !rawCandles.length) return;
      var symObj = getSymObj();
      if (isMainRenkoMode()) {
        candles = dsmBuildOriginalRenko(rawCandles, symObj);
      } else {
        candles = rawCandles.slice();
      }
      computeSupertrend10_2();

      var lastRaw = rawCandles[rawCandles.length - 1];
      var lastDisp = candles[candles.length - 1];
      symObj.price = lastRaw ? lastRaw.close : (lastDisp ? lastDisp.close : symObj.price);

      if (initChart()) {
        document.getElementById('fallbackCanvas').style.display = 'none';
        if (!isMainRenkoMode()) dsmApplyCandleStyleToSeries(candleSeries, mainCandleCfg);
        candleSeries.setData(candles.map(function(b) { return dsmMapBarForLw(b, chartTypeState); }));
        if (typeof st100State !== 'undefined') st100State.cacheKey = '';
        syncMainVolumeAll();
        if (resetVisibleRange) {
          lwChart.priceScale('right').applyOptions({ autoScale: true, scaleMargins: { top: 0.12, bottom: 0.22 } });
          var n = candles.length;
          if (n > 65) lwChart.timeScale().setVisibleLogicalRange({ from: n - 65, to: n + 14 });
          else lwChart.timeScale().fitContent();
        }
      } else {
        drawFallback();
      }
      syncChartTypeUi();
      updateHudTop();
      if (!isHovering && lastDisp) updateHudCandle(lastDisp);
      updateLiveOverlay();
      renderDrawings();
    }

    window.toggleChartTypeMenu = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var next = !chartTypeMenuOpen;
      closeAllPopovers();
      chartTypeMenuOpen = next;
      if (chartTypeMenuOpen) syncChartTypeUi();
      if (elChartTypePopover) elChartTypePopover.classList.toggle('open', chartTypeMenuOpen);
      if (elChartTypeBtn) elChartTypeBtn.classList.toggle('active', chartTypeMenuOpen);
    };

    window.setChartTypeMode = function(mode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var nextMode = (mode === 'renko') ? 'renko' : 'candle';
      desc.setMode(nextMode);
      desc.renderFromRaw(true);
      var rCfg = desc.getRenkoCfg();
      var lbl = (nextMode === 'renko')
        ? ('🧱 ' + desc.label + ' · ओरिजिनल रेंको (' + (rCfg.renkoMethod === 'atr' ? ('ATR ' + rCfg.atrLength) : ('ट्रेडिशनल ' + rCfg.boxSize)) + ')')
        : ('🕯 ' + desc.label + ' · कैंडल चार्ट');
      showSmartToast(lbl);
    };

    window.quickFlipChartType = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      window.setChartTypeMode(desc.getMode() === 'renko' ? 'candle' : 'renko', ev);
    };

    window.toggleExtraPaneChartType = function(uid, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      for (var i = 0; i < extraPanes.length; i++) {
        if (extraPanes[i].uid === uid) {
          setFocusedPane(i + 1);
          var nextM = (extraPanes[i].chartType === 'renko') ? 'candle' : 'renko';
          window.setChartTypeMode(nextM, ev);
          break;
        }
      }
    };

    window.setRenkoStyle = function(styleName, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoStyle = (styleName === 'original') ? 'original' : 'engulfing';
      if (desc.isMain) saveChartTypeState();
      desc.setMode('renko');
      desc.renderFromRaw(true);
      showSmartToast(rCfg.renkoStyle === 'engulfing'
        ? ('🧱 ' + desc.label + ' · एंगल्फिंग फुल-बॉडी रेंको लागू')
        : ('🧱 ' + desc.label + ' · सामान्य रेंको लागू'));
    };

    window.setRenkoMethod = function(meth, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoMethod = (meth === 'traditional') ? 'traditional' : 'atr';
      desc.setMode('renko');
      desc.renderFromRaw(true);
      showSmartToast(rCfg.renkoMethod === 'atr'
        ? ('🧱 ' + desc.label + ' · रेंको ATR (' + rCfg.atrLength + ') · बॉक्स ' + rCfg.effectiveBox)
        : ('🧱 ' + desc.label + ' · रेंको ट्रेडिशनल (' + rCfg.boxSize + ' पॉइंट)'));
    };

    window.setRenkoBoxQuick = function(val, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      var v = Math.max(0.1, Number(val) || 10);
      rCfg.renkoMethod = 'traditional';
      rCfg.boxSize = v;
      desc.setMode('renko');
      var inp = document.getElementById('ctBoxSizeInp');
      if (inp) inp.value = v;
      desc.renderFromRaw(true);
      showSmartToast('🧱 ' + desc.label + ' · ट्रेडिशनल बॉक्स: ' + v + ' पॉइंट');
    };

    window.setRenkoAtrQuick = function(len, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      var l = Math.max(1, Math.min(200, Math.round(Number(len) || 14)));
      rCfg.renkoMethod = 'atr';
      rCfg.atrLength = l;
      desc.setMode('renko');
      var inp = document.getElementById('ctAtrLenInp');
      if (inp) inp.value = l;
      desc.renderFromRaw(true);
      showSmartToast('🧱 ' + desc.label + ' · ATR लंबाई: ' + l + ' · बॉक्स ' + rCfg.effectiveBox);
    };

    window.applyRenkoSettingsFromInputs = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      if (rCfg.renkoMethod === 'atr') {
        var inpA = document.getElementById('ctAtrLenInp');
        var l = Math.max(1, Math.min(200, Math.round(Number(inpA ? inpA.value : 14) || 14)));
        rCfg.atrLength = l;
        if (inpA) inpA.value = l;
      } else {
        var inpB = document.getElementById('ctBoxSizeInp');
        var v = Math.max(0.1, Number(inpB ? inpB.value : 10) || 10);
        rCfg.boxSize = v;
        if (inpB) inpB.value = v;
      }
      desc.setMode('renko');
      desc.renderFromRaw(true);
      showSmartToast(rCfg.renkoMethod === 'atr'
        ? ('✅ ' + desc.label + ' · ATR (' + rCfg.atrLength + ') लागू')
        : ('✅ ' + desc.label + ' · ट्रेडिशनल (' + rCfg.boxSize + ' पॉइंट) लागू'));
    };

    window.toggleRenkoWicks = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      var rCfg = desc.getRenkoCfg();
      rCfg.showWicks = !rCfg.showWicks;
      if (desc.isMain) saveChartTypeState();
      if (desc.getMode() === 'renko') desc.renderFromRaw(false);
      else syncChartTypeUi();
      showSmartToast(rCfg.showWicks ? '🧱 रेंको विक चालू' : '🧱 रेंको विक बंद (शुद्ध ईंटें)');
    };

    /* ================= DOUBLE-TAP HIT TEST ON CANDLE OR RENKO BRICK + DEDICATED SETTINGS MODAL ================= */
    function hitTestCandleOrBrick(sx, sy) {
      if (!candles || !candles.length) return -1;
      var tRaw = xToTime(sx);
      var lg = timeToLogical(tRaw);
      var cIdx = Math.round(lg);

      /* Estimate bar pixel spacing so touch hit-box scales naturally at any zoom level */
      var stepPx = 10;
      if (cIdx >= 1 && cIdx < candles.length) {
        var xA = timeToX(candles[cIdx].time);
        var xB = timeToX(candles[cIdx - 1].time);
        if (xA !== null && xB !== null && Math.abs(xA - xB) > 1) stepPx = Math.abs(xA - xB);
      }
      var halfW = Math.max(16, Math.min(34, stepPx * 0.62));

      var bestIdx = -1, bestDist = Infinity;
      for (var k = cIdx - 2; k <= cIdx + 2; k++) {
        if (k < 0 || k >= candles.length) continue;
        var bar = candles[k];
        var bx = timeToX(bar.time);
        var yHi = priceToY(bar.high);
        var yLo = priceToY(bar.low);
        if (bx === null || yHi === null || yLo === null) continue;
        var dx = Math.abs(sx - bx);
        if (dx > halfW) continue;
        var yTop = Math.min(yHi, yLo) - 18;
        var yBot = Math.max(yHi, yLo) + 18;
        if (sy >= yTop && sy <= yBot) {
          var cy = (yTop + yBot) * 0.5;
          var dist = dx + Math.abs(sy - cy) * 0.35;
          if (dist < bestDist) { bestDist = dist; bestIdx = k; }
        }
      }
      return bestIdx;
    }

    function openBarSettingsModal(paneIdx, modeOverride) {
      closeAllPopovers();
      var desc = dsmGetPaneDesc(paneIdx);
      barSettingsCtx.open = true;
      barSettingsCtx.paneIdx = desc.idx;
      barSettingsCtx.tabMode = (modeOverride === 'candle' || modeOverride === 'renko') ? modeOverride : desc.getMode();
      renderBarSettingsModal();
      var bd = document.getElementById('barSettingsBackdrop');
      if (bd) bd.classList.add('open');
    }

    window.openBarSettingsForFocused = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetFocusedPaneDesc();
      openBarSettingsModal(desc.idx, desc.getMode());
    };

    window.closeBarSettingsModal = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      barSettingsCtx.open = false;
      var bd = document.getElementById('barSettingsBackdrop');
      if (bd) bd.classList.remove('open');
    };

    function renderBarSettingsModal() {
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var isRnk = (barSettingsCtx.tabMode === 'renko');
      var modal = document.getElementById('barSettingsModal');
      var titleEl = document.getElementById('bsTitle');
      var subEl = document.getElementById('bsSub');
      var bodyEl = document.getElementById('bsBody');
      if (!modal || !bodyEl) return;

      modal.classList.toggle('candle-mode', !isRnk);
      if (titleEl) titleEl.textContent = isRnk ? '🧱 ओरिजिनल रेंको चार्ट सेटिंग' : '🕯 कैंडल चार्ट सेटिंग';
      if (subEl) subEl.textContent = desc.label + ' · ' + desc.getSymId() + ' · ' + desc.getTfId();

      function colorDotsHtml(activeCol, kindKey) {
        return BAR_STYLE_COLORS.map(function(col) {
          var act = (String(activeCol).toLowerCase() === col.toLowerCase()) ? ' active' : '';
          return '<button class="bs-dot' + act + '" style="background:' + col + ';" onclick="setBarStyleColor(\'' + kindKey + '\',\'' + col + '\',event)"></button>';
        }).join('') + '<input class="bs-col-pick" type="color" value="' + (activeCol || '#00FFAA') + '" onchange="setBarStyleColor(\'' + kindKey + '\',this.value,event)" />';
      }

      if (isRnk) {
        var rCfg = desc.getRenkoCfg();
        var sObj = SYMBOLS[desc.getSymId()] || getSymObj();
        var dec = (sObj && typeof sObj.dec === 'number') ? sObj.dec : 1;
        var rawArr = desc.getRawCandles();
        var effBox = (rawArr && rawArr.length) ? dsmResolveRenkoBoxSize(rawArr, sObj, rCfg) : (rCfg.effectiveBox || rCfg.boxSize || 10);
        var isAtr = (rCfg.renkoMethod === 'atr');
        var isEngulf = (rCfg.renkoStyle !== 'original');
        var isTfClose = ((rCfg.closeMode || 'box_close') === 'tf_close');
        var gSame = (rCfg.ghostSameColor !== false);
        var gOpPct = Math.round((isFinite(Number(rCfg.ghostOpacity)) ? Number(rCfg.ghostOpacity) : 1.0) * 100);
        var gWickOn = (rCfg.ghostShowWicks !== false);
        bodyEl.innerHTML =
          '<div class="bs-sec" style="border-color:rgba(0,255,170,0.48);">' +
            '<div class="bs-lbl"><span style="color:#00FFAA;">रेंको बॉडी स्टाइल (Engulfing / Normal)</span><span style="color:#FFE047;">' + (isEngulf ? 'फुल बॉडी एंगल्फिंग' : 'सामान्य रेंको') + '</span></div>' +
            '<div class="ct-meth-row">' +
              '<button class="ct-meth-btn' + (isEngulf ? ' active' : '') + '" onclick="bsSetRenkoStyle(\'engulfing\',event)">एंगल्फिंग (डिफ़ॉल्ट)</button>' +
              '<button class="ct-meth-btn' + (!isEngulf ? ' active' : '') + '" onclick="bsSetRenkoStyle(\'original\',event)">सामान्य रेंको</button>' +
            '</div>' +
            '<div class="bs-lbl" style="margin-top:3px;"><span>क्लोज़िंग नियम (Close Mode)</span><span style="color:#00FFAA;">' + (isTfClose ? '1h/TF अधूरा' : 'तय पॉइंट क्लोज़') + '</span></div>' +
            '<div class="ct-meth-row">' +
              '<button class="ct-meth-btn' + (!isTfClose ? ' active' : '') + '" onclick="bsSetRenkoCloseMode(\'box_close\',event)">तय पॉइंट क्लोज़</button>' +
              '<button class="ct-meth-btn' + (isTfClose ? ' active' : '') + '" onclick="bsSetRenkoCloseMode(\'tf_close\',event)">1h/TF सटीक क्लोज़</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>बॉक्स तरीका (Box Method)</span><span style="color:#00FFAA;">' + effBox.toFixed(dec) + ' पॉइंट</span></div>' +
            '<div class="ct-meth-row">' +
              '<button class="ct-meth-btn' + (isAtr ? ' active' : '') + '" onclick="bsSetRenkoMethod(\'atr\',event)">एटीआर (ATR)</button>' +
              '<button class="ct-meth-btn' + (!isAtr ? ' active' : '') + '" onclick="bsSetRenkoMethod(\'traditional\',event)">ट्रेडिशनल</button>' +
            '</div>' +
            (isAtr
              ? ('<div class="bs-lbl"><span>एटीआर लंबाई (ATR Length)</span><span style="color:#FFE047;">डिफ़ॉल्ट 14</span></div>' +
                 '<div class="ct-inp-row">' +
                   '<input id="bsAtrLenInp" class="ct-inp" type="number" min="1" max="200" step="1" value="' + rCfg.atrLength + '" onchange="bsApplyRenkoNumbers(event)" />' +
                   '<button class="ct-apply-btn" onclick="bsApplyRenkoNumbers(event)">लागू</button>' +
                 '</div>' +
                 '<div class="ct-chips" style="grid-template-columns:repeat(4,1fr);">' +
                   [7, 14, 20, 50].map(function(v) {
                     return '<button class="ct-chip' + (Number(rCfg.atrLength) === v ? ' active' : '') + '" onclick="bsQuickAtr(' + v + ',event)">' + v + '</button>';
                   }).join('') +
                 '</div>')
              : ('<div class="bs-lbl"><span>बॉक्स आकार (Traditional Box Size)</span><span style="color:#FFE047;">पॉइंट</span></div>' +
                 '<div class="ct-inp-row">' +
                   '<input id="bsBoxSizeInp" class="ct-inp" type="number" min="0.1" step="any" value="' + rCfg.boxSize + '" onchange="bsApplyRenkoNumbers(event)" />' +
                   '<button class="ct-apply-btn" onclick="bsApplyRenkoNumbers(event)">लागू</button>' +
                 '</div>' +
                 '<div class="ct-chips">' +
                   [5, 10, 20, 50, 100].map(function(v) {
                     return '<button class="ct-chip' + (Number(rCfg.boxSize) === v ? ' active' : '') + '" onclick="bsQuickBox(' + v + ',event)">' + v + '</button>';
                   }).join('') +
                 '</div>')
            ) +
            '<div class="bs-lbl" style="margin-top:2px;"><span>पक्की ईंट विक (Confirmed Wicks)</span>' +
              '<button class="ct-chip' + (rCfg.showWicks ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="bsToggleRenkoWick(event)">' + (rCfg.showWicks ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>पक्की कैंडल रंग (Up / Down Brick)</span></div>' +
            '<div class="bs-lbl"><span>ऊपर ईंट रंग</span></div>' +
            '<div class="bs-col-row">' + colorDotsHtml(rCfg.upColor, 'rnk_up') + '</div>' +
            '<div class="bs-lbl"><span>नीचे ईंट रंग</span></div>' +
            '<div class="bs-col-row">' + colorDotsHtml(rCfg.downColor, 'rnk_dn') + '</div>' +
          '</div>' +
          '<div class="bs-sec" style="border-color:rgba(255,224,71,0.45);">' +
            '<div class="bs-lbl"><span style="color:#FFE047;">👻 भूतिया कैंडल पूरा मैनुअल कंट्रोल</span>' +
              '<button class="ct-chip' + (gSame ? ' active' : '') + '" style="height:22px;padding:0 8px;" onclick="bsToggleGhostSameColor(event)">' + (gSame ? 'सेम रंग ON' : 'अलग रंग') + '</button>' +
            '</div>' +
            '<div class="bs-lbl"><span>भूतिया चमक / गहराई (Opacity)</span><span style="color:#00FFAA;">' + gOpPct + '%</span></div>' +
            '<div class="ct-chips" style="grid-template-columns:repeat(4,1fr);">' +
              [100, 75, 50, 35].map(function(opV) {
                return '<button class="ct-chip' + (Math.abs(gOpPct - opV) <= 4 ? ' active' : '') + '" onclick="bsSetGhostOpacity(' + opV + ',event)">' + opV + '%</button>';
              }).join('') +
            '</div>' +
            (!gSame
              ? ('<div class="bs-lbl"><span>भूतिया ऊपर रंग</span></div><div class="bs-col-row">' + colorDotsHtml(rCfg.ghostUpColor || rCfg.upColor, 'rnk_gup') + '</div>' +
                 '<div class="bs-lbl"><span>भूतिया नीचे रंग</span></div><div class="bs-col-row">' + colorDotsHtml(rCfg.ghostDownColor || rCfg.downColor, 'rnk_gdn') + '</div>')
              : '') +
            '<div class="bs-lbl" style="margin-top:2px;"><span>भूतिया कैंडल विक (ऊपर-नीचे चाल)</span>' +
              '<button class="ct-chip' + (gWickOn ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="bsToggleGhostWick(event)">' + (gWickOn ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>⚡ सुपरट्रेंड इंडिकेटर व डीएसएम एआई</span><span style="color:#00FF66;">(' + (st100State.period || 10) + ', ' + (st100State.multiplier || 2) + ')</span></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:5px;align-items:center;">' +
              '<input id="bsStPerInp" class="ct-inp" type="number" min="2" max="200" step="1" value="' + (st100State.period || 10) + '" onchange="bsApplyRenkoSt(event)" />' +
              '<input id="bsStMultInp" class="ct-inp" type="number" min="0.5" max="10" step="0.1" value="' + (st100State.multiplier || 2) + '" onchange="bsApplyRenkoSt(event)" />' +
              '<button class="ct-apply-btn" onclick="bsApplyRenkoSt(event)">सेट</button>' +
            '</div>' +
            '<button class="bs-btn gold" style="height:28px;font-size:9.6px;" onclick="closeBarSettingsModal(event);openIndicatorSettingsModal(\'supertrend\',event);">⚙ पूरी ओरिजिनल इंडिकेटर सेटिंग खोलें (रंग, मोटाई, स्रोत)</button>' +
          '</div>' +
          '<div class="bs-foot">' +
            '<button class="bs-btn gold" onclick="bsSwitchPaneMode(\'candle\',event)">🕯 कैंडल</button>' +
            '<button class="bs-btn" onclick="bsResetDefaults(\'renko\',event)">↺ डिफ़ॉल्ट</button>' +
            '<button class="bs-btn green" onclick="closeBarSettingsModal(event)">ठीक</button>' +
          '</div>';
      } else {
        var cCfg = desc.getCandleCfg();
        bodyEl.innerHTML =
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>हरी कैंडल रंग (Up Body)</span></div>' +
            '<div class="bs-col-row">' + colorDotsHtml(cCfg.upColor, 'cnd_up') + '</div>' +
            '<div class="bs-lbl"><span>लाल कैंडल रंग (Down Body)</span></div>' +
            '<div class="bs-col-row">' + colorDotsHtml(cCfg.downColor, 'cnd_dn') + '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>किनारा रंग (Border)</span>' +
              '<button class="ct-chip' + (cCfg.syncBorder ? ' active' : '') + '" style="height:22px;padding:0 8px;" onclick="bsToggleCandleSync(\'syncBorder\',event)">' + (cCfg.syncBorder ? 'बॉडी जैसा' : 'अलग रंग') + '</button>' +
            '</div>' +
            (!cCfg.syncBorder
              ? ('<div class="bs-lbl"><span>ऊपर किनारा</span></div><div class="bs-col-row">' + colorDotsHtml(cCfg.borderUpColor, 'cnd_bup') + '</div>' +
                 '<div class="bs-lbl"><span>नीचे किनारा</span></div><div class="bs-col-row">' + colorDotsHtml(cCfg.borderDownColor, 'cnd_bdn') + '</div>')
              : '') +
            '<div class="bs-lbl"><span>विक रंग (Wick)</span>' +
              '<button class="ct-chip' + (cCfg.syncWick ? ' active' : '') + '" style="height:22px;padding:0 8px;" onclick="bsToggleCandleSync(\'syncWick\',event)">' + (cCfg.syncWick ? 'बॉडी जैसा' : 'अलग रंग') + '</button>' +
            '</div>' +
            (!cCfg.syncWick
              ? ('<div class="bs-lbl"><span>ऊपर विक</span></div><div class="bs-col-row">' + colorDotsHtml(cCfg.wickUpColor, 'cnd_wup') + '</div>' +
                 '<div class="bs-lbl"><span>नीचे विक</span></div><div class="bs-col-row">' + colorDotsHtml(cCfg.wickDownColor, 'cnd_wdn') + '</div>')
              : '') +
          '</div>' +
          '<div class="bs-foot">' +
            '<button class="bs-btn green" onclick="bsSwitchPaneMode(\'renko\',event)">🧱 रेंको में बदलें</button>' +
            '<button class="bs-btn" onclick="bsResetDefaults(\'candle\',event)">↺ डिफ़ॉल्ट</button>' +
            '<button class="bs-btn gold" onclick="closeBarSettingsModal(event)">ठीक</button>' +
          '</div>';
      }
    }

    window.setBarStyleColor = function(kindKey, col, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      if (kindKey === 'rnk_up') {
        var r1 = desc.getRenkoCfg();
        r1.upColor = col; r1.borderUpColor = col; r1.wickUpColor = col;
        desc.setMode('renko'); desc.renderFromRaw(false);
      } else if (kindKey === 'rnk_dn') {
        var r2 = desc.getRenkoCfg();
        r2.downColor = col; r2.borderDownColor = col; r2.wickDownColor = col;
        desc.setMode('renko'); desc.renderFromRaw(false);
      } else if (kindKey === 'rnk_gup') {
        var r3 = desc.getRenkoCfg();
        r3.ghostSameColor = false; r3.ghostUpColor = col;
        if (desc.isMain) saveChartTypeState();
        desc.setMode('renko'); desc.renderFromRaw(false);
      } else if (kindKey === 'rnk_gdn') {
        var r4 = desc.getRenkoCfg();
        r4.ghostSameColor = false; r4.ghostDownColor = col;
        if (desc.isMain) saveChartTypeState();
        desc.setMode('renko'); desc.renderFromRaw(false);
      } else {
        var c = desc.getCandleCfg();
        if (kindKey === 'cnd_up') { c.upColor = col; if (c.syncBorder) c.borderUpColor = col; if (c.syncWick) c.wickUpColor = col; }
        else if (kindKey === 'cnd_dn') { c.downColor = col; if (c.syncBorder) c.borderDownColor = col; if (c.syncWick) c.wickDownColor = col; }
        else if (kindKey === 'cnd_bup') c.borderUpColor = col;
        else if (kindKey === 'cnd_bdn') c.borderDownColor = col;
        else if (kindKey === 'cnd_wup') c.wickUpColor = col;
        else if (kindKey === 'cnd_wdn') c.wickDownColor = col;
        if (desc.isMain) saveChartTypeState();
        desc.renderFromRaw(false);
      }
      renderBarSettingsModal();
    };

    window.bsToggleCandleSync = function(prop, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var c = desc.getCandleCfg();
      c[prop] = !c[prop];
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      renderBarSettingsModal();
    };

    window.bsSetRenkoMethod = function(meth, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoMethod = (meth === 'traditional') ? 'traditional' : 'atr';
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
    };

    window.bsQuickAtr = function(v, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoMethod = 'atr';
      rCfg.atrLength = Math.max(1, Math.min(200, Math.round(Number(v) || 14)));
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
    };

    window.bsQuickBox = function(v, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoMethod = 'traditional';
      rCfg.boxSize = Math.max(0.1, Number(v) || 10);
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
    };

    window.bsApplyRenkoNumbers = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      if (rCfg.renkoMethod === 'atr') {
        var elA = document.getElementById('bsAtrLenInp');
        rCfg.atrLength = Math.max(1, Math.min(200, Math.round(Number(elA ? elA.value : 14) || 14)));
      } else {
        var elB = document.getElementById('bsBoxSizeInp');
        rCfg.boxSize = Math.max(0.1, Number(elB ? elB.value : 10) || 10);
      }
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
      showSmartToast('✅ ' + desc.label + ' रेंको सेटिंग लागू हो गई');
    };

    window.bsToggleRenkoWick = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.showWicks = !rCfg.showWicks;
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      renderBarSettingsModal();
    };

    window.bsSetRenkoStyle = function(styleName, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.renkoStyle = (styleName === 'original') ? 'original' : 'engulfing';
      if (desc.isMain) saveChartTypeState();
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
      showSmartToast(rCfg.renkoStyle === 'engulfing' ? '🧱 एंगल्फिंग फुल-बॉडी रेंको लागू' : '🧱 सामान्य रेंको लागू');
    };

    window.bsSetRenkoCloseMode = function(cMode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.closeMode = (cMode === 'tf_close') ? 'tf_close' : 'box_close';
      if (desc.isMain) saveChartTypeState();
      desc.setMode('renko');
      desc.renderFromRaw(true);
      renderBarSettingsModal();
      showSmartToast(rCfg.closeMode === 'tf_close' ? '🧱 1h/टाइमफ्रेम सटीक क्लोज़ लागू' : '🧱 तय पॉइंट बॉक्स क्लोज़ लागू');
    };

    window.bsToggleGhostSameColor = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.ghostSameColor = (rCfg.ghostSameColor === false);
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      renderBarSettingsModal();
    };

    window.bsSetGhostOpacity = function(pctVal, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.ghostOpacity = Math.max(0.2, Math.min(1.0, (Number(pctVal) || 100) / 100));
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      renderBarSettingsModal();
    };

    window.bsToggleGhostWick = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.ghostShowWicks = (rCfg.ghostShowWicks === false);
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      renderBarSettingsModal();
    };

    window.bsSwitchPaneMode = function(nextMode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      desc.setMode(nextMode);
      barSettingsCtx.tabMode = nextMode;
      desc.renderFromRaw(true);
      renderBarSettingsModal();
      showSmartToast(nextMode === 'renko' ? ('🧱 ' + desc.label + ' · रेंको चार्ट') : ('🕯 ' + desc.label + ' · कैंडल चार्ट'));
    };


    window.bsApplyRenkoSt = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      var pEl = document.getElementById('bsStPerInp');
      var mEl = document.getElementById('bsStMultInp');
      rCfg.stPeriod = Math.max(2, Math.min(200, Math.round(Number(pEl ? pEl.value : 10) || 10)));
      rCfg.stMult = Math.max(0.5, Math.min(10, Number(mEl ? mEl.value : 2) || 2));
      if (typeof st100State !== 'undefined') {
        st100State.period = rCfg.stPeriod;
        st100State.multiplier = rCfg.stMult;
        st100State.cacheKey = '';
        st100State.fastBaseKey = '';
        if (typeof saveSt100State === 'function') saveSt100State();
      }
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      if (typeof refreshAllPanesForSt100 === 'function') refreshAllPanesForSt100();
      renderBarSettingsModal();
      showSmartToast('⚡ सुपरट्रेंड सेट: (' + rCfg.stPeriod + ', ' + rCfg.stMult + ')');
    };

    window.bsQuickRenkoSt = function(pVal, mVal, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      var rCfg = desc.getRenkoCfg();
      rCfg.stPeriod = pVal;
      rCfg.stMult = mVal;
      if (typeof st100State !== 'undefined') {
        st100State.period = pVal;
        st100State.multiplier = mVal;
        st100State.cacheKey = '';
        st100State.fastBaseKey = '';
        if (typeof saveSt100State === 'function') saveSt100State();
      }
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(false);
      if (typeof refreshAllPanesForSt100 === 'function') refreshAllPanesForSt100();
      renderBarSettingsModal();
      showSmartToast('⚡ सुपरट्रेंड सेट: (' + pVal + ', ' + mVal + ')');
    };

    /* Exact Wilder RMA SuperTrend Engine for 1h Original Renko Bricks (Shared by Chart + Live Auto-Bot + Replay Auto-Bot!) */
    /* v46 Unified Renko Advance Engulfing + SuperTrend Engine (100% synced with Chart Indicator!) */
    function dsmComputeRenkoSuperTrend(renkoBars, periodArg, multArg) {
      if (!renkoBars || renkoBars.length < 2) return [];
      var period = Math.max(2, Math.min(200, Math.round(Number(periodArg) || 10)));
      var mult = Math.max(0.5, Math.min(10, Number(multArg) || 2.0));
      if (typeof computeSupertrend100_1 === 'function') {
        return computeSupertrend100_1(renkoBars, currentSym, period, mult);
      }
      return [];
    }

    /* v43 DSM AI Original SuperTrend (10, 2) Closed-Brick Entry & Opposite-Close Exit Engine:
       - Uses exact same SuperTrend (10, 2) as the Chart!
       - Strips any unfinished moving tick candle (`isLiveForming`) so entries & exits fire STRICTLY on CLOSED bricks!
       - BUY Signal + Closed Green Brick ABOVE SuperTrend (10, 2) -> Exit Short & Enter BUY (Long)!
       - SELL Signal + Closed Red Brick BELOW SuperTrend (10, 2)  -> Exit Long & Enter SELL (Short)! */
    function dsmEval1hRenkoSuperTrendSignal(symId, rawBarsIn, tfIdOverride) {
      if (!rawBarsIn || rawBarsIn.length < 12) return null;
      var symObj = SYMBOLS[symId] || getSymObj(symId);
      var rCfg = chartTypeState;
      var stPer = Math.max(2, Math.min(200, Math.round(Number((typeof st100State !== 'undefined' && st100State.period) || rCfg.stPeriod || 10))));
      var stMult = Math.max(0.5, Math.min(10, Number((typeof st100State !== 'undefined' && st100State.multiplier) || rCfg.stMult || 2.0)));
      var useTfId = tfIdOverride || '1h';
      var tfObjUse = TF_MAP[useTfId] || TF_MAP['1h'] || { id: '1h', sec: 3600 };

      /* Clone tail with live WebSocket price so completed Renko boxes reflect exact real-time market */
      var workBars = rawBarsIn.slice();
      var livePx = (symObj && isFinite(symObj.price) && symObj.price > 0) ? Number(symObj.price) : 0;
      if (livePx > 0 && workBars.length) {
        var nowSec = Math.floor(Date.now() / 1000);
        var curBarStart = getBarStart(nowSec, tfObjUse);
        var lastRawB = workBars[workBars.length - 1];
        if (curBarStart > lastRawB.time) {
          workBars.push({
            time: curBarStart,
            open: lastRawB.close,
            high: Math.max(lastRawB.close, livePx),
            low: Math.min(lastRawB.close, livePx),
            close: livePx,
            volume: 100
          });
        } else {
          workBars[workBars.length - 1] = {
            time: lastRawB.time,
            open: lastRawB.open,
            high: Math.max(lastRawB.high, livePx),
            low: Math.min(lastRawB.low, livePx),
            close: livePx,
            volume: lastRawB.volume || 100
          };
        }
      }

      /* Build Renko bricks & EXCLUDE the unfinished live-moving tick candle (`isLiveForming`) -> Strictly CLOSED bricks! */
      var allRnk = dsmBuildOriginalRenkoFor(workBars, symObj, Object.assign({}, rCfg), null, null, tfObjUse);
      var closedRnk = [];
      for (var ci = 0; ci < allRnk.length; ci++) {
        if (!allRnk[ci].isLiveForming) closedRnk.push(allRnk[ci]);
      }
      if (closedRnk.length < Math.max(6, Math.min(stPer + 2, 16))) return null;

      var stArr = dsmComputeRenkoSuperTrend(closedRnk, stPer, stMult);
      if (!stArr || stArr.length < 2) return null;

      var last = stArr[stArr.length - 1];
      var isClosedGrnBuy = (last.dir === 1 && last.close > last.open && last.close >= last.val);
      var isClosedRedSell = (last.dir === -1 && last.close < last.open && last.close <= last.val);
      var boxDesc = (rCfg.renkoMethod === 'atr') ? ('ATR ' + rCfg.atrLength) : ('ट्रेडिशनल ' + rCfg.boxSize);
      var engBuyLbl = last.isBullEng ? 'बुलिश एंगल्फिंग रिवर्सल बाय' : ('सुपरट्रेंड (' + stPer + ',' + stMult + ') बाय क्लोज़');
      var engSellLbl = last.isBearEng ? 'बेयरिश एंगल्फिंग टॉप सेल' : ('सुपरट्रेंड (' + stPer + ',' + stMult + ') सेल क्लोज़');

      if (isClosedGrnBuy) {
        return {
          stratId: 'st1001',
          side: 'long',
          isStFlip: true,
          barTime: last.time,
          origTime: last.origTime,
          entryPx: livePx > 0 ? livePx : last.close,
          brickClosePx: last.close,
          stVal: last.val,
          signalTf: useTfId,
          reason: '🤖 डीएसएम एआई · ' + useTfId + ' रेंको (' + boxDesc + ') · ' + engBuyLbl + ' @ $' + fmtPrice(last.close, symId, false)
        };
      }
      if (isClosedRedSell) {
        return {
          stratId: 'st1001',
          side: 'short',
          isStFlip: true,
          barTime: last.time,
          origTime: last.origTime,
          entryPx: livePx > 0 ? livePx : last.close,
          brickClosePx: last.close,
          stVal: last.val,
          signalTf: useTfId,
          reason: '🤖 डीएसएम एआई · ' + useTfId + ' रेंको (' + boxDesc + ') · ' + engSellLbl + ' @ $' + fmtPrice(last.close, symId, false)
        };
      }
      return null;
    }

    window.bsResetDefaults = function(kind, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var desc = dsmGetPaneDesc(barSettingsCtx.paneIdx);
      if (kind === 'renko') {
        Object.assign(desc.getRenkoCfg(), dsmDefaultRenkoCfg());
        desc.setMode('renko');
      } else {
        Object.assign(desc.getCandleCfg(), dsmDefaultCandleCfg());
        desc.setMode('candle');
      }
      if (desc.isMain) saveChartTypeState();
      desc.renderFromRaw(true);
      renderBarSettingsModal();
      showSmartToast('↺ ' + desc.label + ' डिफ़ॉल्ट सेटिंग लागू');
    };

    window.toggleTfMenu = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var next = !tfMenuOpen;
      closeAllPopovers();
      tfMenuOpen = next;
      elTfPopover.classList.toggle('open', tfMenuOpen);
      elTfBtn.classList.toggle('active', tfMenuOpen);
    };

    window.toggleDrawMenu = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var next = !drawMenuOpen;
      closeAllPopovers();
      drawMenuOpen = next;
      if (drawMenuOpen) renderDrawMenu();
      elDrawPopover.classList.toggle('open', drawMenuOpen);
      elDrawBtn.classList.toggle('active', drawMenuOpen || aimMode === 'place');
    };

    window.toggleSymMenu = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var next = !symMenuOpen;
      closeAllPopovers();
      symMenuOpen = next;
      if (symMenuOpen) renderSymMenu();
      elSymPopover.classList.toggle('open', symMenuOpen);
      elSymTriggerBtn.classList.toggle('open', symMenuOpen);
    };

    window.toggleFav = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      favMap[currentSym] = !favMap[currentSym];
      try { window.__dsmLS.setItem('dsm_clean_fav_v1', JSON.stringify(favMap)); } catch (e) {}
      elHudStarBtn.classList.toggle('fav', !!favMap[currentSym]);
    };

    window.pickDrawTool = function(toolId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      aimTargetPaneUid = (focusedPaneIdx > 0 && extraPanes[focusedPaneIdx - 1]) ? extraPanes[focusedPaneIdx - 1].uid : null;
      selTargetPaneUid = aimTargetPaneUid;
      withTargetPane(aimTargetPaneUid, function() { startPlaceTool(toolId); });
    };

    window.toggleMagnet = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (snapMode === 'p1') snapMode = 'all';
      else if (snapMode === 'all') snapMode = 'off';
      else snapMode = 'p1';
      try { window.__dsmLS.setItem('dsm_clean_snap_v1', snapMode); } catch (e) {}
      if (xh.visible && aimMode === 'place') setXhRaw(xh.rawX, xh.rawY);
      updateAimUi();
    };

    window.clearAllDrawings = function(ev) {
      var focUid = (focusedPaneIdx > 0 && extraPanes[focusedPaneIdx - 1]) ? extraPanes[focusedPaneIdx - 1].uid : null;
      withTargetPane(focUid, function() { clearAllDrawingsInner(ev); });
    };
    function clearAllDrawingsInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      drawingsBySym[currentSym] = [];
      if (typeof v75ClearPencilSilent === 'function') v75ClearPencilSilent();
      selectedId = null;
      activePosId = null;
      aimMode = null;
      closeAutoStratPop();
      xh.visible = false;
      xh.snapKind = null;
      elFloatBar.classList.remove('open');
      closeDrawSettings();
      closeAllPopovers();
      saveDrawings();
      updateAimUi();
      renderDrawings();
      updatePosDock();
    };

    var lastPinTs = 0;

    window.confirmAimPoint = function(ev) {
      withTargetPane(aimTargetPaneUid, function() { confirmAimPointInner(ev); });
    };
    function confirmAimPointInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (aimMode === 'edit') {
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
        finishAimEdit(true);
        return;
      }
      if (aimMode !== 'place' || !activeToolId) return;
      var nowTs = Date.now();
      if (nowTs - lastPinTs < 180) return;
      lastPinTs = nowTs;

      var tool = TOOL_MAP[activeToolId];
      /* Use exact snapped candle time & exact Low/High price when snapped */
      var pt = {
        t: xh.snapCandleTime ? xh.snapCandleTime : xToTime(xh.x),
        p: (xh.snapPrice !== null && isFinite(xh.snapPrice)) ? xh.snapPrice : yToPrice(xh.y)
      };

      /* Prevent accidental double-tap on exact same spot for point 2+ */
      if (draftPoints.length > 0) {
        var prevP = draftPoints[draftPoints.length - 1];
        var prevX = timeToX(prevP.t), prevY = priceToY(prevP.p);
        if (prevX !== null && prevY !== null && Math.hypot(xh.x - prevX, xh.y - prevY) < 4) {
          return;
        }
      }

      draftPoints.push(pt);
      if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }

      if (draftPoints.length >= tool.pts) {
        if (activeToolId === 'mlong' || activeToolId === 'mshort') {
          var newMeas = createManualMeasurePosition(activeToolId, pt);
          aimMode = null;
          activeToolId = null;
          draftPoints = [];
          xh.visible = false;
          xh.snapKind = null;
          xh.snapCandleTime = null;
          xh.snapPrice = null;
          updateAimUi();
          renderDrawings();
          if (newMeas) {
            selectedId = newMeas.id;
            positionFloatBar(true);
            showSmartToast((activeToolId === 'mlong' ? '📏 नाप Long' : '📏 नाप Short') + ' तैयार · एंट्री/TP/SL को उंगली से कहीं भी स्लाइड करें');
          }
          return;
        }
        if (activeToolId === 'longpos' || activeToolId === 'shortpos') {
          var newPos = createSmartPosition(activeToolId, pt);
          aimMode = null;
          activeToolId = null;
          draftPoints = [];
          xh.visible = false;
          xh.snapKind = null;
          xh.snapCandleTime = null;
          xh.snapPrice = null;
          updateAimUi();
          renderDrawings();
          updatePosDock();
          if (newPos) positionFloatBar(true);
          return;
        }
        var newD = {
          id: 'D' + Date.now() + Math.floor(Math.random() * 999),
          type: activeToolId,
          pts: draftPoints.slice(),
          color: '#FFE047',
          width: 2,
          style: 'solid',
          opacity: 1,
          locked: false,
          extLeft: activeToolId === 'ext',
          extRight: activeToolId === 'ray' || activeToolId === 'ext',
          showPrice: activeToolId === 'hline' || activeToolId === 'hray',
          label: ''
        };
        if ((newD.type === 'trend' || newD.type === 'ray' || newD.type === 'ext') && newD.pts.length >= 2) {
          newD.extLeft = false;
          newD.extRight = false;
          if (newD.pts.length >= 3 && typeof dsmProjectPointOnTrendRay === 'function') {
            newD.pts[2] = dsmProjectPointOnTrendRay(newD.pts[0], newD.pts[1], newD.pts[2]);
          } else if (newD.pts.length === 2) {
            newD.pts.push({ t: newD.pts[1].t, p: newD.pts[1].p });
          }
          if (typeof dsmClassifyTrendline === 'function') {
            newD.color = dsmClassifyTrendline(newD.pts[0], newD.pts[1]).color;
          }
        }
        getDrawings().push(newD);
        saveDrawings();
        selectedId = newD.id;
        aimMode = null;
        activeToolId = null;
        draftPoints = [];
        xh.visible = false;
        xh.snapKind = null;
        xh.snapCandleTime = null;
        xh.snapPrice = null;
        updateAimUi();
        renderDrawings();
        positionFloatBar(true);
      } else {
        /* Point 1 locked! Reset raw anchor to exact P1 & release snap so Point 2 glides smoothly & freely anywhere */
        xh.rawX = xh.x;
        xh.rawY = xh.y;
        xh.snapKind = null;
        xh.snapCandleTime = null;
        xh.snapPrice = null;
        updateAimUi();
      }
    };

    window.cancelAimMode = function(ev) {
      withTargetPane(aimTargetPaneUid, function() { cancelAimModeInner(ev); });
    };
    function cancelAimModeInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var wasEdit = aimMode === 'edit';
      aimMode = null;
      activeToolId = null;
      draftPoints = [];
      xh.visible = false;
      if (wasEdit) saveDrawings();
      updateAimUi();
      renderDrawings();
      if (wasEdit && selectedId) positionFloatBar();
    };

    window.cycleEditTarget = function(ev) {
      withTargetPane(aimTargetPaneUid, function() { cycleEditTargetInner(ev); });
    };
    function cycleEditTargetInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing();
      if (!d || d.pts.length <= 1) return;
      if (d.type === 'longpos' || d.type === 'shortpos') {
        if (editTarget === 3) editTarget = 1;
        else if (editTarget === 1) editTarget = 2;
        else editTarget = 3;
        enterEditCrosshairFor(editTarget);
        return;
      }
      if (editTarget === 'all') editTarget = 0;
      else if (editTarget + 1 < d.pts.length) editTarget = editTarget + 1;
      else editTarget = 'all';
      enterEditCrosshairFor(editTarget);
    };

    window.enterSelectedCrosshair = function(ev) {
      aimTargetPaneUid = selTargetPaneUid;
      withTargetPane(selTargetPaneUid, function() { enterSelectedCrosshairInner(ev); });
    };
    function enterSelectedCrosshairInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing();
      if (!d || d.locked) return;
      if (d.type === 'longpos' || d.type === 'shortpos') {
        enterEditCrosshairFor(3);
      } else {
        enterEditCrosshairFor('all');
      }
    };

    window.nudgePosWidth = function(deltaBars, ev) {
      withTargetPane(selTargetPaneUid, function() { nudgePosWidthInner(deltaBars, ev); });
    };
    function nudgePosWidthInner(deltaBars, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing() || getActivePosition();
      if (!d || (d.type !== 'longpos' && d.type !== 'shortpos') || d.locked) return;
      var tfSec = getTfObj().sec || 300;
      var curBars = Math.max(2, Math.round((d.pts[1].t - d.pts[0].t) / tfSec));
      var nextBars = Math.max(2, curBars + deltaBars);
      d.pts[1].t = d.pts[0].t + nextBars * tfSec;
      saveDrawings();
      renderDrawings();
      positionFloatBar();
      if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
      showSmartToast('↔ Box Width: ' + nextBars + ' candles');
    };

    window.togglePosEntryLock = function(ev) {
      withTargetPane(selTargetPaneUid, function() { togglePosEntryLockInner(ev); });
    };
    function togglePosEntryLockInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing() || getActivePosition();
      if (!d || (d.type !== 'longpos' && d.type !== 'shortpos')) return;
      d.entryLocked = !isPosEntryLocked(d);
      saveDrawings();
      renderDrawings();
      if (settingsOpen) renderSettingsPanel();
      showSmartToast(d.entryLocked ? '🔒 एंट्री वहीं पर लॉक हो गई' : '🔓 एंट्री अनलॉक — अब स्लाइड कर सकते हैं');
    };

    window.toggleSelectedLock = function(ev) {
      withTargetPane(selTargetPaneUid, function() { toggleSelectedLockInner(ev); });
    };
    function toggleSelectedLockInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing();
      if (!d) return;
      d.locked = !d.locked;
      saveDrawings();
      renderDrawings();
      positionFloatBar(true);
    };

    window.deleteSelectedDrawing = function(ev) {
      withTargetPane(selTargetPaneUid, function() { deleteSelectedDrawingInner(ev); });
    };
    function deleteSelectedDrawingInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!selectedId) return;
      var list = getDrawings();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === selectedId) { list.splice(i, 1); break; }
      }
      if (activePosId === selectedId) activePosId = null;
      selectedId = null;
      elFloatBar.classList.remove('open');
      closeDrawSettings();
      saveDrawings();
      renderDrawings();
      updatePosDock();
    };

    window.toggleDrawSettings = function(ev) {
      withTargetPane(selTargetPaneUid, function() { toggleDrawSettingsInner(ev); });
    };
    function toggleDrawSettingsInner(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var d = getSelectedDrawing();
      if (!d) return;
      settingsOpen = !settingsOpen;
      if (settingsOpen) {
        renderSettingsPanel();
        elSettingsPop.classList.add('open');
        positionFloatBar();
      } else {
        closeDrawSettings();
      }
    };

    function closeDrawSettings(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      settingsOpen = false;
      elSettingsPop.classList.remove('open');
      elFltSetBtn.classList.remove('active');
    }
    window.closeDrawSettings = closeDrawSettings;

    window.updateSelProp = function(key, val) {
      withTargetPane(selTargetPaneUid, function() { updateSelPropInner(key, val); });
    };
    function updateSelPropInner(key, val) {
      var d = getSelectedDrawing();
      if (!d) return;
      d[key] = val;
      saveDrawings();
      renderDrawings();
      if (key !== 'label') renderSettingsPanel();
    };

    window.updateSelOpacity = function(val) {
      withTargetPane(selTargetPaneUid, function() { updateSelOpacityInner(val); });
    };
    function updateSelOpacityInner(val) {
      var d = getSelectedDrawing();
      if (!d) return;
      var pct = Math.max(20, Math.min(100, Number(val) || 100));
      d.opacity = pct / 100;
      var el = document.getElementById('opValTxt');
      if (el) el.textContent = pct + '%';
      saveDrawings();
      renderDrawings();
    };

    window.toggleSelBool = function(key) {
      withTargetPane(selTargetPaneUid, function() { toggleSelBoolInner(key); });
    };
    function toggleSelBoolInner(key) {
      var d = getSelectedDrawing();
      if (!d) return;
      d[key] = !d[key];
      saveDrawings();
      renderDrawings();
      renderSettingsPanel();
    };

    window.updateSelPrice = function(idx, val) {
      withTargetPane(selTargetPaneUid, function() { updateSelPriceInner(idx, val); });
    };
    function updateSelPriceInner(idx, val) {
      var d = getSelectedDrawing();
      var num = Number(val);
      if (!d || !d.pts[idx] || !isFinite(num) || num <= 0) return;
      d.pts[idx].p = num;
      saveDrawings();
      renderDrawings();
      updatePosDock();
      positionFloatBar();
    };

    window.updatePosParam = function(key, val) {
      withTargetPane(selTargetPaneUid, function() { updatePosParamInner(key, val); });
    };
    function updatePosParamInner(key, val) {
      var d = getSelectedDrawing() || getActivePosition();
      if (!d || (d.type !== 'longpos' && d.type !== 'shortpos')) return;
      var num = Number(val);
      if (!isFinite(num) || num <= 0) return;
      if (key === 'marginInr') {
        posCfg.marginInr = Math.max(20, num);
        d.marginInr = posCfg.marginInr;
      } else if (key === 'leverage') {
        posCfg.leverage = Math.max(1, Math.min(DELTA_MAX_LEV, num));
        d.leverage = posCfg.leverage;
      }
      var c = calcLotsFor(d.pts[0].p, d.marginInr, d.leverage, currentSym);
      d.marginUsd = c.marginUsd;
      d.lots = c.lots;
      d.liqPx = calcIsolatedLiqPx(d.pts[0].p, d.leverage, d.type === 'longpos', currentSym);
      try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}
      saveDrawings();
      updateCfgPreview();
      renderDrawings();
      updatePosDock();
      if (settingsOpen) renderSettingsPanel();
    };

    window.selectSym = function(symId, forceMain) {
      stopInspectMode();
      if (!SYMBOLS[symId]) return;
      closeAllPopovers();
      if (!forceMain && typeof multiLayout !== 'undefined' && multiLayout !== '1' && focusedPaneIdx > 0 && extraPanes[focusedPaneIdx - 1]) {
        var isO = !!(SYMBOLS[symId] && SYMBOLS[symId].isOpt);
        setExtraPaneSymbol(focusedPaneIdx - 1, symId, isO, isO ? SYMBOLS[symId].optMeta : null);
        syncChartTypeUi();
        showSmartToast('📌 पैन ' + (focusedPaneIdx + 1) + ' · ' + symId);
        return;
      }
      if (replayState.active) exitReplayModeSilently();
      if (symId === currentSym) return;
      currentSym = symId;
      if (!SYMBOLS[currentSym].isOpt) { try { window.__dsmLS.setItem('dsm_clean_sym_v1', currentSym); } catch (e) {} }
      candles = [];
      supertrendCache = [];
      isHovering = false;
      selectedId = null;
      activePosId = null;
      aimMode = null;
      closeAutoStratPop();
      xh.visible = false;
      elFloatBar.classList.remove('open');
      closeDrawSettings();
      updateAimUi();
      if (typeof syncOiUi === 'function') syncOiUi();
      updateHudTop();
      if (typeof syncAutoTradeChrome === 'function') syncAutoTradeChrome();
      renderSymMenu();
      updateDrawCountUi();
      if (candleSeries) {
        var dec = getSymObj().dec;
        var pf = { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 };
        candleSeries.applyOptions({ priceFormat: pf });
        if (st100Series) st100Series.applyOptions({ priceFormat: pf });
      }
      loadDeltaCandles();
      subscribeWsForCurrent();
    };

    window.selectTf = function(tfId, forceMain) {
      stopInspectMode();
      if (!TF_MAP[tfId]) return;
      if (!forceMain && typeof multiLayout !== 'undefined' && multiLayout !== '1' && focusedPaneIdx > 0 && extraPanes[focusedPaneIdx - 1]) {
        var epT = extraPanes[focusedPaneIdx - 1];
        epT.tf = tfId;
        var selT = document.getElementById('mcTfSel_' + epT.uid);
        if (selT) selT.value = tfId;
        if (epT.chart) {
          epT.chart.applyOptions({
            timeScale: {
              timeVisible: (TF_MAP[tfId] ? TF_MAP[tfId].intraday : true),
              secondsVisible: false,
              tickMarkFormatter: function(time, tickMarkType) { return dsmFmtIstAxisTick(time, tickMarkType, epT.tf, epT.renkoOrigTimeMap, epT.chartType === 'renko'); }
            }
          });
        }
        loadExtraPaneCandles(epT);
        closeAllPopovers();
        renderTfMenu();
        syncChartTypeUi();
        showSmartToast('⏱ पैन ' + (focusedPaneIdx + 1) + ' · ' + tfId);
        return;
      }
      if (replayState.active) {
        pauseReplayTimer();
        replayState.wasPlayingBeforeTf = (replayState.phase === 'playing');
        replayState.pendingTfSync = true;
        if (candles.length) replayState.simTime = candles[candles.length - 1].time;
      }
      currentTf = tfId;
      try { window.__dsmLS.setItem('dsm_clean_tf_v1', currentTf); } catch (e) {}
      renderTfMenu();
      updateHudTop();
      closeAllPopovers();

      if (lwChart) {
        lwChart.applyOptions({
          timeScale: {
            timeVisible: getTfObj().intraday,
            secondsVisible: false,
            tickMarkFormatter: function(time, tickMarkType) { return dsmFmtIstAxisTick(time, tickMarkType); }
          }
        });
      }
      loadDeltaCandles();
      subscribeWsForCurrent();
    };

    /* ================= LIVE PRICE OVERLAY & CHART ENGINE ================= */
    function updateLiveOverlay() {
      if (!candles.length) return;

      var last = candles[candles.length - 1];
      var isUp = last.close >= last.open;
      var nowSec = Math.floor(Date.now() / 1000);
      var tfObj = getTfObj();
      var remain = (replayState.active && replayState.phase !== 'cut')
        ? replayState.remainSec
        : (getBarEnd(nowSec, tfObj) - nowSec);

      var isCurPaneRnk = activeCtxPaneUid
        ? (function() { var _epU = getExtraPaneByUid(activeCtxPaneUid); return !!(_epU && _epU.chartType === 'renko'); })()
        : isMainRenkoMode();
      var curPaneLivePx = activeCtxPaneUid
        ? (function() { var _epU = getExtraPaneByUid(activeCtxPaneUid); return (_epU && isFinite(_epU.livePx) && _epU.livePx > 0) ? _epU.livePx : 0; })()
        : ((getSymObj().price > 0) ? getSymObj().price : 0);
      var liveShowPx = (isCurPaneRnk && curPaneLivePx > 0) ? curPaneLivePx : last.close;
      elPrice.textContent = fmtPrice(liveShowPx, currentSym, false);
      elTimer.textContent = fmtCountdown(remain);
      elTag.classList.toggle('up', isUp);
      elTag.classList.toggle('dn', !isUp);

      if (lwChart && candleSeries) {
        var y = candleSeries.priceToCoordinate(liveShowPx);
        var boxH = elStage.clientHeight || 400;
        var axisW = getAxisWidth();
        if (y !== null && isFinite(y)) {
          var clampedY = Math.max(18, Math.min(boxH - 38, y));
          elTag.style.width = axisW + 'px';
          elTag.style.top = clampedY + 'px';
          elTag.style.display = 'block';

          elLine.style.right = axisW + 'px';
          elLine.style.top = clampedY + 'px';
          elLine.style.borderTopColor = isUp ? 'rgba(0, 255, 170, 0.95)' : 'rgba(255, 51, 85, 0.95)';
          elLine.style.display = 'block';
        }
      }
    }

    function candleToVolBar(b) {
      var isBull = Number(b.close) >= Number(b.open);
      var rawV = Number(b.volume || 0);
      var val = (isFinite(rawV) && rawV > 0)
        ? rawV
        : Math.max(1, Number((Math.abs(b.high - b.low) * 18 + Math.abs(b.close - b.open) * 32 + 2).toFixed(2)));
      return {
        time: b.time,
        value: val,
        color: (b && b.isRenkoForming) ? (isBull ? 'rgba(0, 245, 160, 0.24)' : 'rgba(255, 51, 85, 0.24)') : (isBull ? 'rgba(0, 245, 160, 0.50)' : 'rgba(255, 51, 85, 0.50)')
      };
    }

    function syncMainVolumeAll() {
      if (volumeSeries && candles.length) {
        try { volumeSeries.setData(candles.map(candleToVolBar)); } catch (e) {}
      }
      if (typeof syncNativeSt100All === 'function' && st100Series && candles.length) {
        syncNativeSt100All(candles, currentSym, st100HaloSeries, st100Series, true);
      }
    }

    function syncMainVolumeBar(b) {
      if (volumeSeries && b) {
        try { volumeSeries.update(candleToVolBar(b)); } catch (e) {}
      }
      if (typeof syncNativeSt100Tick === 'function' && st100Series && candles.length) {
        syncNativeSt100Tick(candles, currentSym, st100HaloSeries, st100Series, true);
      }
    }

    function initChart() {
      var box = document.getElementById('lwChart');
      if (!box || !window.LightweightCharts) return false;
      if (lwChart) return true;

      var dec = getSymObj().dec;
      lwChart = LightweightCharts.createChart(box, {
        width: box.clientWidth || window.innerWidth,
        height: box.clientHeight || window.innerHeight,
        layout: {
          background: { type: 'solid', color: '#000000' },
          textColor: '#FFFFFF',
          fontSize: 11,
          attributionLogo: false,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        },
        grid: {
          vertLines: { visible: false },
          horzLines: { visible: false }
        },
        crosshair: {
          mode: LightweightCharts.CrosshairMode.Hidden,
          vertLine: { visible: false, labelVisible: false },
          horzLine: { visible: false, labelVisible: false }
        },
        rightPriceScale: {
          autoScale: true,
          borderColor: '#4A556E',
          textColor: '#FFFFFF',
          minimumWidth: 74,
          scaleMargins: { top: 0.12, bottom: 0.22 }
        },
        timeScale: {
          borderColor: '#4A556E',
          timeVisible: getTfObj().intraday,
          secondsVisible: false,
          rightOffset: 10,
          barSpacing: 9,
          tickMarkFormatter: function(time, tickMarkType) { return dsmFmtIstAxisTick(time, tickMarkType); }
        },
        localization: {
          timeFormatter: function(ts) { return fmtIstTime(dsmResolveOrigTime(ts)); }
        }
      });

      candleSeries = lwChart.addCandlestickSeries({
        upColor: '#00FFAA',
        downColor: '#FF2E54',
        borderUpColor: '#00FFAA',
        borderDownColor: '#FF3B5C',
        wickUpColor: '#00FFAA',
        wickDownColor: '#FF4769',
        lastValueVisible: false,
        priceLineVisible: false,
        priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 },
        autoscaleInfoProvider: function(orig) {
          var res = orig();
          var sNow = getSymObj();
          if (res && res.priceRange && sNow && sNow.isOpt) {
            res.priceRange.minValue = Math.max(0.1, res.priceRange.minValue);
          }
          return res;
        }
      });

      volumeSeries = lwChart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: 'vol',
        lastValueVisible: false,
        priceLineVisible: false
      });
      lwChart.priceScale('vol').applyOptions({
        scaleMargins: { top: 0.80, bottom: 0 }
      });

      /* Native LightweightCharts Supertrend (100, 1) — 0ms Lag, 0px Drift on Fast Pan/Zoom/Vertical Drag! */
      st100HaloSeries = lwChart.addLineSeries({
        color: '#000000',
        lineWidth: 4,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
        autoscaleInfoProvider: function() { return null; }
      });
      st100Series = lwChart.addLineSeries({
        color: '#00FF66',
        lineWidth: 3,
        title: '',
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
        priceFormat: { type: 'price', precision: dec, minMove: dec === 1 ? 0.1 : 0.01 },
        autoscaleInfoProvider: function() { return null; }
      });

      lwChart.timeScale().subscribeVisibleLogicalRangeChange(function() {
        scheduleMainRender();
      });

      lwChart.subscribeCrosshairMove(function(param) {
        if (!param || !param.time || !param.seriesData) {
          isHovering = false;
          if (candles.length) updateHudCandle(candles[candles.length - 1]);
          return;
        }
        var d = param.seriesData.get(candleSeries);
        if (d && d.open !== undefined) {
          isHovering = true;
          updateHudCandle(d);
        }
      });


      return true;
    }

    function drawFallback() {
      var cv = document.getElementById('fallbackCanvas');
      if (!cv || !candles.length) return;
      cv.style.display = 'block';
      var b = getPlotBounds();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = b.w * dpr; cv.height = b.h * dpr;
      var ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, b.w, b.h);

      var slice = candles.slice(-70);
      var lo = Infinity, hi = -Infinity;
      for (var i = 0; i < slice.length; i++) {
        if (slice[i].low < lo) lo = slice[i].low;
        if (slice[i].high > hi) hi = slice[i].high;
      }
      var rng = hi - lo || 1, step = b.plotW / slice.length;
      function p2y(p) { return 48 + ((hi - p) / rng) * (b.plotH - 68); }

      var maxVolFb = 1;
      for (var vi = 0; vi < slice.length; vi++) {
        var vv = candleToVolBar(slice[vi]).value;
        if (vv > maxVolFb) maxVolFb = vv;
      }
      var volMaxH = Math.max(24, b.plotH * 0.18);
      for (var vj = 0; vj < slice.length; vj++) {
        var vc = slice[vj], vx = vj * step + step / 2;
        var vbar = candleToVolBar(vc);
        var vh = Math.max(2, (vbar.value / maxVolFb) * volMaxH);
        ctx.fillStyle = vbar.color;
        ctx.fillRect(vx - step * 0.34, b.plotH - vh, Math.max(2, step * 0.68), vh);
      }

      for (var j = 0; j < slice.length; j++) {
        var c = slice[j], x = j * step + step / 2;
        var col = c.close >= c.open ? '#00F5A0' : '#FF3355';
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x, p2y(c.high)); ctx.lineTo(x, p2y(c.low)); ctx.stroke();
        var yo = p2y(c.open), yc = p2y(c.close);
        ctx.fillRect(x - step * 0.34, Math.min(yo, yc), Math.max(2, step * 0.68), Math.max(1.5, Math.abs(yc - yo)));
      }

      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 10.5px monospace';
      for (var g = 0; g <= 5; g++) {
        var gp = hi - (rng / 5) * g;
        ctx.fillText(fmtPrice(gp, currentSym, false), b.plotW + 6, p2y(gp) + 3);
      }

      var last = slice[slice.length - 1];
      var ly = Math.max(18, Math.min(b.plotH - 18, p2y(last.close)));
      elTag.style.width = b.axisW + 'px';
      elTag.style.top = ly + 'px';
      elTag.style.display = 'block';
      elLine.style.right = b.axisW + 'px';
      elLine.style.top = ly + 'px';
      elLine.style.display = 'block';
      updateLiveOverlay();
      renderDrawings();
    }

    function aggregateCandles(raw, tfObj) {
      if (!raw || !raw.length) return [];
      raw.sort(function(a, b) { return a.time - b.time; });
      if (!tfObj.aggSec && !tfObj.isMonth) return raw;
      var buckets = [], cur = null;
      for (var i = 0; i < raw.length; i++) {
        var b = raw[i], bt = getBarStart(b.time, tfObj);
        if (!cur || cur.time !== bt) {
          if (cur) buckets.push(cur);
          cur = { time: bt, open: b.open, high: b.high, low: b.low, close: b.close, volume: Number(b.volume || 0) };
        } else {
          if (b.high > cur.high) cur.high = b.high;
          if (b.low < cur.low) cur.low = b.low;
          cur.close = b.close;
          cur.volume += Number(b.volume || 0);
        }
      }
      if (cur) buckets.push(cur);
      return buckets;
    }

    function applyCandles(raw) {
      if (!raw || !raw.length) return;
      raw.sort(function(a, b) { return a.time - b.time; });
      var clean = [], lt = -1;
      for (var i = 0; i < raw.length; i++) {
        var c = raw[i];
        if (!c || !c.time || isNaN(c.open) || isNaN(c.close) || c.time === lt) continue;
        lt = c.time;
        clean.push({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close, volume: Number(c.volume || 0) });
      }
      if (!clean.length) return;
      if (replayState.active && replayState.pendingTfSync) {
        replayState.pendingTfSync = false;
        replayState.allCandles = clean.slice();
        if (replayState.phase === 'cut') {
          candles = clean;
          replayState.cutPreviewIdx = Math.max(5, clean.length - 30);
        } else {
          /* Re-sync exact Replay timestamp on newly selected Timeframe! */
          var targetT = replayState.simTime || clean[Math.max(0, clean.length - 30)].time;
          var cutI = clean.length - 2;
          for (var ri = 0; ri < clean.length; ri++) {
            if (clean[ri].time <= targetT) cutI = ri;
            else break;
          }
          cutI = Math.max(5, Math.min(clean.length - 2, cutI));
          candles = clean.slice(0, cutI + 1);
          replayState.futureCandles = clean.slice(cutI + 1);
          replayState.curTarget = null;
          replayState.tickPath = [];
          replayState.tickIdx = 0;
          replayState.remainSec = getTfObj().sec || 300;
          if (replayState.wasPlayingBeforeTf && replayState.futureCandles.length) {
            replayState.phase = 'playing';
            setTimeout(function() { if (replayState.active && replayState.phase === 'playing') scheduleNextReplayTick(); }, 180);
          } else {
            replayState.phase = 'paused';
          }
          updateReplayBarUi();
          showSmartToast('⏪ Replay synced on ' + currentTf + ' timeframe');
        }
      } else {
        candles = clean;
      }
      rawCandles = candles.slice();
      if (isMainRenkoMode()) {
        candles = dsmBuildOriginalRenko(rawCandles, getSymObj());
      }
      computeSupertrend10_2();

      var last = candles[candles.length - 1];
      var lastRawC = rawCandles[rawCandles.length - 1];
      var s = getSymObj();
      s.price = lastRawC ? lastRawC.close : last.close;
      syncChartTypeUi();
      updateHudTop();
      if (!isHovering) updateHudCandle(last);
      updateSymMenuRowDom(currentSym);

      if (initChart()) {
        document.getElementById('fallbackCanvas').style.display = 'none';
        if (!isMainRenkoMode()) dsmApplyCandleStyleToSeries(candleSeries, mainCandleCfg);
        candleSeries.setData(candles.map(function(b) { return dsmMapBarForLw(b, chartTypeState); }));
        syncMainVolumeAll();
        lwChart.priceScale('right').applyOptions({ autoScale: true, scaleMargins: { top: 0.12, bottom: 0.22 } });
        var n = candles.length;
        if (n > 65) lwChart.timeScale().setVisibleLogicalRange({ from: n - 65, to: n + 8 });
        else lwChart.timeScale().fitContent();
        setTimeout(function() { updateLiveOverlay(); renderDrawings(); }, 30);
      } else {
        drawFallback();
      }
    }

    function pushLivePrice(symId, px, tradeSize) {
      var s = SYMBOLS[symId];
      if (!s || !isFinite(px) || px <= 0) return;
      s.price = px;
      if (s.open24 > 0) s.chg24 = ((px - s.open24) / s.open24) * 100;
      updateSymMenuRowDom(symId);
      onUnderlyingLiveTickForExtras(symId, px);
      if (typeof onAutoChartExternalTick === 'function') onAutoChartExternalTick(symId, px, tradeSize);
      if (typeof window.onDsmLiveBrokerTick === 'function') window.onDsmLiveBrokerTick(symId, px);
      if (symId !== currentSym || !candles.length) return;

      var tfObj = getTfObj();
      var nowSec = Math.floor(Date.now() / 1000);
      var barStart = getBarStart(nowSec, tfObj);
      var addVol = Number(tradeSize || 0);
      var isNewBarPush = false;

      /* Always maintain authentic rawCandles in parallel */
      var closedPrevRaw = null;
      if (rawCandles.length) {
        var rLast = rawCandles[rawCandles.length - 1];
        if (barStart > rLast.time) {
          isNewBarPush = true;
          closedPrevRaw = { time: rLast.time, close: rLast.close, volume: rLast.volume || 100 };
          rawCandles.push({ time: barStart, open: rLast.close, high: Math.max(rLast.close, px), low: Math.min(rLast.close, px), close: px, volume: addVol });
        } else {
          rLast.volume = Number(rLast.volume || 0) + Math.max(0.5, Math.abs(px - rLast.close) * 14 + 0.5) + (addVol > 0 ? addVol : 0);
          rLast.close = px;
          if (px > rLast.high) rLast.high = px;
          if (px < rLast.low) rLast.low = px;
        }
      }

      if (isMainRenkoMode()) {
        /* Commit confirmed bricks STRICTLY when previous timeframe candle closed; otherwise update dotted projection ONLY! */
        if (closedPrevRaw) {
          dsmSyncRenkoLiveTick(closedPrevRaw.close, closedPrevRaw.time, closedPrevRaw.volume, true);
        }
        dsmSyncRenkoLiveTick(px, barStart, addVol > 0 ? addVol : 5, false);
      } else {
        var last = candles[candles.length - 1];
        if (barStart > last.time) {
          isNewBarPush = true;
          var nb = { time: barStart, open: last.close, high: Math.max(last.close, px), low: Math.min(last.close, px), close: px, volume: addVol };
          candles.push(nb);
          if (candleSeries) { candleSeries.update({ time: nb.time, open: nb.open, high: nb.high, low: nb.low, close: nb.close }); syncMainVolumeBar(nb); }
        } else {
          last.volume = Number(last.volume || 0) + Math.max(0.5, Math.abs(px - last.close) * 14 + 0.5);
          last.close = px;
          if (px > last.high) last.high = px;
          if (px < last.low) last.low = px;
          if (addVol > 0) last.volume = Number(last.volume || 0) + addVol;
          if (candleSeries) { candleSeries.update({ time: last.time, open: last.open, high: last.high, low: last.low, close: last.close }); syncMainVolumeBar(last); }
        }
      }
      if (isNewBarPush) computeSupertrend10_2();
      checkPendingLimitFills(px);
      runPositionAutoTrail();
      if (typeof stepLiveOiDrift === 'function') stepLiveOiDrift();
      if (typeof onAutoTradeMarketTick === 'function') onAutoTradeMarketTick(px, isNewBarPush);
      updateHudTop();
      if (loState.open) {
        elLoLiveSub.textContent = 'Delta Live: $' + fmtPrice(s.price, currentSym, false) + ' · ₹' + USD_INR + '/$';
        if (loState.orderType === 'market') syncLoTicketUi();
      }
      if (inspectState.active && inspectState.candleIdx >= 0) renderInspectBubble(inspectState.candleIdx);
      else if (!isHovering) updateHudCandle(candles[candles.length - 1]);
      if (!lwChart) drawFallback();
      updateLiveOverlay();
      renderDrawings();
      updatePosDock();
      if (walletOpen) renderWalletLiveNumbers();
    }

    function buildOfflineFallback(symObj, tfObj) {
      var now = Math.floor(Date.now() / 1000);
      var count = tfObj.isMonth ? 36 : (tfObj.id === '2w' ? 52 : 110);
      var stepSec = tfObj.sec;
      var t0 = getBarStart(now - stepSec * (count - 1), tfObj);
      var arr = [], p = symObj.price || symObj.seed;
      var volScale = Math.min(0.14, Math.sqrt(stepSec / 300) * 0.003);
      for (var i = 0; i < count; i++) {
        var bt = tfObj.isMonth
          ? Math.floor(Date.UTC(new Date((now - (count - 1 - i) * 2629800) * 1000).getUTCFullYear(), new Date((now - (count - 1 - i) * 2629800) * 1000).getUTCMonth(), 1) / 1000)
          : (t0 + i * stepSec);
        var o = p;
        var cl = Math.max(10, o * (1 + (Math.random() - 0.5) * volScale));
        var hi = Math.max(o, cl) * (1 + Math.random() * volScale * 0.45);
        var lo = Math.min(o, cl) * (1 - Math.random() * volScale * 0.45);
        arr.push({ time: bt, open: o, high: hi, low: lo, close: cl, volume: Math.round(450 + Math.random() * 2800) });
        p = cl;
      }
      return arr;
    }

    function fetchTickersRest() {
      SYM_LIST.forEach(function(symId) {
        fetch('https://api.india.delta.exchange/v2/tickers/' + symId, { cache: 'no-store' })
          .then(function(r) { return r.json(); })
          .then(function(j) {
            if (j && j.success && j.result) {
              var d = j.result, s = SYMBOLS[symId];
              var op = Number(d.open || 0), cl = Number(d.close || 0);
              if (op > 0) s.open24 = op;
              if (cl > 0) {
                s.price = cl;
                if (s.open24 > 0) s.chg24 = ((cl - s.open24) / s.open24) * 100;
              }
              updateSymMenuRowDom(symId);
              if (symId === currentSym) updateHudTop();
            }
          }).catch(function() {});
      });
    }

    /* ================= SHARED 1-YEAR (1 JAN 2025) DELTA EXCHANGE INDIA MULTI-CHUNK LOADER ================= */
    var DSM_2025_START_SEC = 1735689600; /* 2025-01-01 00:00:00 UTC */
    var DSM_2025_END_SEC   = 1767225599; /* 2025-12-31 23:59:59 UTC */
    var chartHistMode = 'live'; /* 'live' | '2025_1y' | '2025_now' */
    window.__dsmHist2025Cache = window.__dsmHist2025Cache || {};

    function updateChartHistModeUi() {
      ['live', '2025_1y', '2025_now'].forEach(function(m) {
        var b = document.getElementById('histBtn_' + m);
        if (b) b.classList.toggle('active', chartHistMode === m);
      });
      var lbl = document.getElementById('tfHistLbl');
      if (lbl) {
        lbl.textContent = chartHistMode === '2025_1y' ? '2025 (1 साल)' : (chartHistMode === '2025_now' ? '2025→आज' : 'लाइव');
      }
    }

    window.setChartHistoryMode = function(mode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (mode !== 'live' && mode !== '2025_1y' && mode !== '2025_now') mode = 'live';
      if (mode !== 'live' && getSymObj().isOpt) {
        showSmartToast('📅 1 साल का 2025 इतिहास फ्यूचर्स चार्ट (BTCUSD / ETHUSD) पर लोड होता है');
        return;
      }
      chartHistMode = mode;
      updateChartHistModeUi();
      closeAllPopovers();
      if (replayState && replayState.active) exitReplayModeSilently();
      loadDeltaCandles();
    };

    async function dsmFetchDeltaHistoryRange(symObj, tfId, rangeId, onProgress) {
      var tfObj = TF_MAP[tfId] || TF_MAP['1h'];
      var baseTfObj = TF_MAP[tfObj.deltaRes] || tfObj;
      var baseSec = baseTfObj.sec || 3600;
      var stepSec = tfObj.sec || 3600;
      var nowSec = Math.floor(Date.now() / 1000);
      var rKey = rangeId || '2025_1y';
      var cacheKey = symObj.id + '|' + tfObj.id + '|' + rKey;
      var cached = window.__dsmHist2025Cache[cacheKey];
      var cacheTtl = (rKey === '2025_1y') ? 3600000 : 180000;
      if (cached && (Date.now() - cached.ts) < cacheTtl && cached.bars && cached.bars.length >= 60) {
        if (typeof onProgress === 'function') onProgress(100, 'कैश से तुरंत लोड (' + cached.bars.length + ' कैंडल)');
        return { bars: cached.bars.slice(), cutIdx: cached.cutIdx, src: cached.src, capped: !!cached.capped };
      }

      var targetStart, targetEnd;
      if (rKey === '14d') {
        targetEnd = nowSec;
        targetStart = nowSec - (14 * 86400);
      } else if (rKey === '2025_now') {
        targetStart = DSM_2025_START_SEC;
        targetEnd = nowSec;
      } else {
        targetStart = DSM_2025_START_SEC;
        targetEnd = Math.min(nowSec, DSM_2025_END_SEC);
      }

      /* Mobile RAM Protection Guard: Full 1-Year (365 days) loads 100% on 15m, 30m, 1h, 2h, 4h, 6h, 12h, 1d;
         on 1m/3m/5m/10m cap cleanly at 15,000 base bars from Jan 1, 2025 forward so phone Chrome stays fast! */
      var warmupBars = 110;
      var fetchStart = targetStart - (warmupBars * stepSec);
      var maxBaseBars = (baseSec <= 600) ? 15000 : 42000;
      var rawSpanBars = Math.ceil((targetEnd - fetchStart) / baseSec);
      var capped = false;
      if (rawSpanBars > maxBaseBars) {
        capped = true;
        targetEnd = fetchStart + (maxBaseBars * baseSec);
      }

      var chunkBars = 1600;
      var chunkSec = chunkBars * baseSec;
      var totalChunks = Math.max(1, Math.ceil((targetEnd - fetchStart) / chunkSec));
      var deltaHosts = ['https://api.india.delta.exchange', 'https://cdn.india.deltaex.org'];
      var collected = [];
      var srcUsed = 'Delta India';

      for (var h = 0; h < deltaHosts.length; h++) {
        var tmp = [];
        var okChunks = 0;
        var curStart = fetchStart;
        var guard = 0;
        while (curStart < targetEnd && guard < 36) {
          guard++;
          var curEnd = Math.min(targetEnd, curStart + chunkSec);
          var pctNow = Math.min(94, Math.round((guard / Math.max(1, totalChunks)) * 90));
          if (typeof onProgress === 'function') {
            onProgress(pctNow, 'डेल्टा इंडिया (' + symObj.id + ' · ' + tfObj.id + ') टुकड़ा ' + guard + '/' + totalChunks + '...');
          }
          var url = deltaHosts[h] + '/v2/history/candles?resolution=' + tfObj.deltaRes +
                    '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + Math.floor(curStart) + '&end=' + Math.floor(curEnd);
          try {
            var ctrl = new AbortController();
            var toId = setTimeout(function() { ctrl.abort(); }, 8000);
            var r = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
            clearTimeout(toId);
            if (!r.ok) break;
            var j = await r.json();
            if (j && j.success && Array.isArray(j.result) && j.result.length) {
              okChunks++;
              for (var k = 0; k < j.result.length; k++) {
                var x = j.result[k];
                tmp.push({ time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) });
              }
            }
          } catch (e) {
            break;
          }
          curStart = curEnd + baseSec;
        }
        var minExpected = Math.max(60, Math.floor(((targetEnd - targetStart) / baseSec) * 0.45));
        if (okChunks > 0 && tmp.length >= minExpected) {
          collected = tmp;
          srcUsed = 'Delta India';
          break;
        }
      }

      /* Fallback to Binance Vision public klines for exact same Jan 1, 2025 -> End range if Delta CORS/history unavailable */
      if (collected.length < 60 && !symObj.isOpt && symObj.binSym) {
        var bTmp = [];
        var bStartMs = Math.floor(fetchStart) * 1000;
        var bEndMsLimit = Math.floor(targetEnd) * 1000;
        var bGuard = 0;
        var bEstLoops = Math.max(1, Math.ceil((targetEnd - fetchStart) / (950 * baseSec)));
        while (bStartMs < bEndMsLimit && bGuard < 40) {
          bGuard++;
          if (typeof onProgress === 'function') {
            onProgress(Math.min(95, Math.round((bGuard / bEstLoops) * 92)), 'बैकअप हिस्ट्री (' + tfObj.id + ') ' + bGuard + '/' + bEstLoops + '...');
          }
          try {
            var ctrlB = new AbortController();
            var toB = setTimeout(function() { ctrlB.abort(); }, 8000);
            var rb = await fetch('https://data-api.binance.vision/api/v3/klines?symbol=' + symObj.binSym + '&interval=' + tfObj.binRes + '&limit=1000&startTime=' + bStartMs + '&endTime=' + bEndMsLimit, { signal: ctrlB.signal, cache: 'no-store' });
            clearTimeout(toB);
            if (!rb.ok) break;
            var ab = await rb.json();
            if (!Array.isArray(ab) || !ab.length) break;
            for (var bi = 0; bi < ab.length; bi++) {
              var row = ab[bi];
              bTmp.push({ time: Math.floor(Number(row[0]) / 1000), open: Number(row[1]), high: Number(row[2]), low: Number(row[3]), close: Number(row[4]), volume: Number(row[5] || 0) });
            }
            var lastOpenMs = Number(ab[ab.length - 1][0]);
            if (lastOpenMs <= bStartMs || ab.length < 2) break;
            bStartMs = lastOpenMs + (baseSec * 1000);
          } catch (e) {
            break;
          }
        }
        if (bTmp.length >= 60) {
          collected = bTmp;
          srcUsed = 'Live Feed';
        }
      }

      if (collected.length < 60) {
        collected = buildOffline14DayBars(symObj, tfObj.id);
        srcUsed = 'Sim';
      }

      collected.sort(function(a, b) { return a.time - b.time; });
      var dedup = [];
      for (var ci = 0; ci < collected.length; ci++) {
        var bar = collected[ci];
        if (!isFinite(bar.time) || !isFinite(bar.close) || bar.close <= 0) continue;
        if (dedup.length && dedup[dedup.length - 1].time === bar.time) dedup[dedup.length - 1] = bar;
        else dedup.push(bar);
      }

      var finalBars = (tfObj.deltaRes === tfObj.id && !tfObj.isMonth) ? dedup : aggregateCandles(dedup, tfObj);
      if (finalBars.length < 36) finalBars = dedup;

      var cutIdx = Math.min(100, Math.max(26, Math.floor(finalBars.length * 0.1)));
      for (var ri = 0; ri < finalBars.length; ri++) {
        if (finalBars[ri].time >= targetStart) { cutIdx = ri; break; }
      }
      cutIdx = Math.max(26, Math.min(finalBars.length - 10, cutIdx));

      window.__dsmHist2025Cache[cacheKey] = { ts: Date.now(), bars: finalBars.slice(), cutIdx: cutIdx, src: srcUsed, capped: capped };
      if (typeof onProgress === 'function') onProgress(100, 'तैयार (' + finalBars.length + ' कैंडल · ' + srcUsed + ')');
      return { bars: finalBars, cutIdx: cutIdx, src: srcUsed, capped: capped };
    }

    async function loadDeltaCandles() {
      var myToken = ++fetchToken;
      var symObj = getSymObj();
      var tfObj = getTfObj();

      /* If Manual Chart is set to 1 Jan 2025 (1 Year) or 2025->Now, load via Shared Multi-Chunk Engine! */
      if ((chartHistMode === '2025_1y' || chartHistMode === '2025_now') && !symObj.isOpt) {
        showSmartToast('📅 1 जन 2025 से ' + symObj.id + ' (' + tfObj.id + ') लोड हो रहा है...');
        var resY = await dsmFetchDeltaHistoryRange(symObj, tfObj.id, chartHistMode, function(pct, msg) {
          if (myToken === fetchToken && pct % 20 < 12) showSmartToast('⏳ ' + pct + '% · ' + msg);
        });
        if (myToken !== fetchToken) return;
        if (resY && resY.bars && resY.bars.length >= 10) {
          applyCandles(resY.bars);
          var capNote = resY.capped ? ' (मोबाइल सुरक्षा सीमा · पूरे 365 दिन के लिए 15m/30m/1h चुनें)' : '';
          showSmartToast('✅ ' + resY.bars.length + ' कैंडल लोड (' + resY.src + ')' + capNote);
          return;
        }
      }

      var end = Math.floor(Date.now() / 1000);
      var baseSec = (TF_MAP[tfObj.deltaRes] ? TF_MAP[tfObj.deltaRes].sec : tfObj.sec);
      var mult = Math.max(1, Math.round(tfObj.sec / baseSec));
      var needBars = tfObj.isMonth ? 950 : (tfObj.id === '2w' ? 220 : Math.min(1800, 600 * mult));
      var start = end - baseSec * needBars;

      var urls = [
        'https://api.india.delta.exchange/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + start + '&end=' + end,
        'https://cdn.india.deltaex.org/v2/history/candles?resolution=' + tfObj.deltaRes + '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + start + '&end=' + end
      ];

      for (var i = 0; i < urls.length; i++) {
        try {
          var ctrl = new AbortController(); setTimeout(function() { ctrl.abort(); }, 6500);
          var r = await fetch(urls[i], { signal: ctrl.signal, cache: 'no-store' });
          if (myToken !== fetchToken) return;
          if (!r.ok) continue;
          var j = await r.json();
          if (j && j.success && Array.isArray(j.result) && j.result.length >= 6) {
            var parsed = j.result.map(function(x) {
              return { time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) };
            });
            var finalBars = aggregateCandles(parsed, tfObj);
            if (myToken === fetchToken && finalBars.length >= 4) {
              applyCandles(finalBars);
              return;
            }
          }
        } catch (e) {}
      }

      if (symObj.isOpt) {
        if (myToken === fetchToken) applyCandles(buildDerivedOptionCandles(symObj.optMeta, tfObj));
        return;
      }

      try {
        var bLimit = tfObj.isMonth ? 120 : Math.min(800, 180 * mult);
        var r2 = await fetch('https://data-api.binance.vision/api/v3/klines?symbol=' + symObj.binSym + '&interval=' + tfObj.binRes + '&limit=' + bLimit, { cache: 'no-store' });
        if (myToken !== fetchToken) return;
        if (r2.ok) {
          var a2 = await r2.json();
          if (Array.isArray(a2) && a2.length >= 6) {
            var bParsed = a2.map(function(k) {
              return { time: Math.floor(Number(k[0]) / 1000), open: Number(k[1]), high: Number(k[2]), low: Number(k[3]), close: Number(k[4]), volume: Number(k[5] || 0) };
            });
            var bFinal = (tfObj.binRes === tfObj.id) ? bParsed : aggregateCandles(bParsed, tfObj);
            if (myToken === fetchToken && bFinal.length >= 4) {
              applyCandles(bFinal);
              return;
            }
          }
        }
      } catch (e) {}

      if (myToken === fetchToken) applyCandles(buildOfflineFallback(symObj, tfObj));
    }

    function subscribeWsForCurrent() {
      if (!ws || ws.readyState !== 1) return;
      var tfObj = getTfObj();
      if (activeWsCandlesChan) {
        try {
          ws.send(JSON.stringify({ type: 'unsubscribe', payload: { channels: [{ name: activeWsCandlesChan, symbols: SYM_LIST }] } }));
        } catch (e) {}
        activeWsCandlesChan = null;
      }
      var wsSyms = SYM_LIST.slice();
      if (wsSyms.indexOf(currentSym) === -1) wsSyms.push(currentSym);
      if (typeof extraPanes !== 'undefined' && Array.isArray(extraPanes)) {
        for (var epi = 0; epi < extraPanes.length; epi++) {
          if (extraPanes[epi] && extraPanes[epi].sym && wsSyms.indexOf(extraPanes[epi].sym) === -1) {
            wsSyms.push(extraPanes[epi].sym);
          }
        }
      }
      if (typeof brokerState !== 'undefined' && brokerState && Array.isArray(brokerState.positions)) {
        for (var bpi = 0; bpi < brokerState.positions.length; bpi++) {
          var bSym = brokerState.positions[bpi] && brokerState.positions[bpi].symbol;
          if (bSym && wsSyms.indexOf(bSym) === -1) wsSyms.push(bSym);
        }
      }
      var chans = [
        { name: 'all_trades', symbols: wsSyms },
        { name: 'v2/ticker', symbols: wsSyms },
        { name: 'l2_orderbook', symbols: SYM_LIST }
      ];
      if (tfObj.wsNative) {
        activeWsCandlesChan = 'candlestick_' + tfObj.id;
        chans.push({ name: activeWsCandlesChan, symbols: [currentSym] });
      }
      ws.send(JSON.stringify({ type: 'subscribe', payload: { channels: chans } }));
    }


    /* ================= LIVE MANUAL OPTION 2.5s REST FALLBACK SYNC (NEVER STALLS EVEN IF WS PAUSES) ================= */
    var dsmOptLiveRestTimer = null;
    function pollOpenManualOptionTickers() {
      if (replayState.active) return;
      var activeOptSyms = [];
      if (SYMBOLS[currentSym] && SYMBOLS[currentSym].isOpt) activeOptSyms.push(currentSym);
      if (typeof extraPanes !== 'undefined' && Array.isArray(extraPanes)) {
        for (var i = 0; i < extraPanes.length; i++) {
          var ep = extraPanes[i];
          if (ep && ep.isOpt && ep.sym && activeOptSyms.indexOf(ep.sym) === -1) activeOptSyms.push(ep.sym);
        }
      }
      if (!activeOptSyms.length) return;
      var nowMs = Date.now();
      activeOptSyms.forEach(function(oSym) {
        var sObj = SYMBOLS[oSym];
        var lastWs = (sObj && sObj.optMeta && sObj.optMeta.lastWsMs) ? sObj.optMeta.lastWsMs : 0;
        /* Only call REST fallback if WebSocket has not delivered a tick in the last 2.4 seconds */
        if (nowMs - lastWs < 2400) return;
        fetch('https://api.india.delta.exchange/v2/tickers/' + encodeURIComponent(oSym), { cache: 'no-store' })
          .then(function(r) { return r.json(); })
          .then(function(j) {
            if (!j || !j.success || !j.result) return;
            var d = j.result;
            d.symbol = d.symbol || oSym;
            if (typeof onOptionWsTicker === 'function') onOptionWsTicker(d);
            if (loState && loState.open && currentSym === oSym && typeof syncLoTicketUi === 'function') {
              syncLoTicketUi();
            }
          }).catch(function() {});
      });
    }
    if (!dsmOptLiveRestTimer) {
      dsmOptLiveRestTimer = setInterval(pollOpenManualOptionTickers, 2500);
    }

    function connectDeltaWS() {
      /* v71: Single Central WebSocket stays alive across all 4 profiles! */
      try { if (ws) { ws.onclose = null; ws.close(); } } catch (e) {}
      try {
        ws = new WebSocket('wss://socket.india.delta.exchange');
        ws.onopen = function() { activeWsCandlesChan = null; subscribeWsForCurrent(); };
        ws.onmessage = function(ev) {
          try {
            var msg = JSON.parse(ev.data);
            if (!msg || !msg.type) return;

            if (msg.type === 'l2_orderbook' && msg.symbol) {
              if (typeof onDsmOrderBookMsg === 'function') onDsmOrderBookMsg(msg);
              return;
            }
            if (msg.type === 'all_trades' && msg.symbol) {
              var px = Number(msg.price);
              var sz = Number(msg.size || 0);
              if (px > 0) {
                if (typeof onDsmTradeFlowMsg === 'function') onDsmTradeFlowMsg(msg.symbol, px, sz, msg.buyer_role);
                if (SYMBOLS[msg.symbol]) {
                  if (!(replayState.active && msg.symbol === currentSym)) pushLivePrice(msg.symbol, px, sz);
                } else {
                  onOptionDirectWsTick(msg.symbol, px);
                }
              }
              return;
            }
            if (msg.type === 'v2/ticker' && msg.symbol) {
              var _tkPx = Number(msg.mark_price || msg.close || 0);
              if (_tkPx > 0 && typeof window.onDsmLiveBrokerTick === 'function') window.onDsmLiveBrokerTick(msg.symbol, _tkPx);
              if (SYMBOLS[msg.symbol]) {
                var s = SYMBOLS[msg.symbol];
                if (msg.open && Number(msg.open) > 0) s.open24 = Number(msg.open);
                if (msg.spot_price && Number(msg.spot_price) > 0) s.spotPrice = Number(msg.spot_price);
                if (s.open24 > 0 && s.price > 0) {
                  s.chg24 = ((s.price - s.open24) / s.open24) * 100;
                  updateSymMenuRowDom(msg.symbol);
                }
              } else if (msg.symbol.indexOf('C-') === 0 || msg.symbol.indexOf('P-') === 0) {
                if (!replayState.active) onOptionWsTicker(msg);
              }
              return;
            }
            var tfObj = getTfObj();
            if (!replayState.active && tfObj.wsNative && msg.type === 'candlestick_' + tfObj.id && msg.symbol === currentSym) {
              var rawT = Number(msg.candle_start_time || msg.timestamp);
              if (!rawT) return;
              var secT = rawT > 1e12 ? Math.floor(rawT / 1e6) : (rawT > 1e10 ? Math.floor(rawT / 1e3) : Math.floor(rawT));
              var c = { time: secT, open: Number(msg.open), high: Number(msg.high), low: Number(msg.low), close: Number(msg.close), volume: Number(msg.volume || 0) };
              if (isNaN(c.open) || isNaN(c.close)) return;
              if (rawCandles.length && secT < rawCandles[rawCandles.length - 1].time) return;
              var closedWsPrev = null;
              if (rawCandles.length && rawCandles[rawCandles.length - 1].time === secT) {
                if (!c.volume && rawCandles[rawCandles.length - 1].volume) c.volume = rawCandles[rawCandles.length - 1].volume;
                rawCandles[rawCandles.length - 1] = c;
              } else {
                if (rawCandles.length) {
                  var prevW = rawCandles[rawCandles.length - 1];
                  closedWsPrev = { time: prevW.time, close: prevW.close, volume: prevW.volume || 100 };
                }
                rawCandles.push(c);
              }
              SYMBOLS[currentSym].price = c.close;
              if (isMainRenkoMode()) {
                if (closedWsPrev && closedWsPrev.time > renkoLiveMeta.lastClosedCandleTime) {
                  dsmSyncRenkoLiveTick(closedWsPrev.close, closedWsPrev.time, closedWsPrev.volume, true);
                }
                dsmSyncRenkoLiveTick(c.close, secT, c.volume || 5, false);
                if (!lwChart) drawFallback();
              } else {
                if (candles.length && candles[candles.length - 1].time === secT) candles[candles.length - 1] = c;
                else candles.push(c);
                if (candleSeries) { candleSeries.update({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close }); syncMainVolumeBar(c); }
                else drawFallback();
              }
              updateHudTop();
              if (!isHovering) updateHudCandle(c);
              checkPendingLimitFills(c.close);
              runPositionAutoTrail();
              if (typeof onAutoTradeMarketTick === 'function') onAutoTradeMarketTick(c.close, false);
              updateLiveOverlay();
              renderDrawings();
              updatePosDock();
              if (walletOpen) renderWalletLiveNumbers();
            }
          } catch (e) {}
        };
        ws.onclose = function() { setTimeout(connectDeltaWS, 3000); };
      } catch (e) {}
    }

    function startSyncLoop() {
      function tick() {
        if (lwChart && candleSeries && candles.length) {
          var last = candles[candles.length - 1];
          var yRef = candleSeries.priceToCoordinate(last.close);
          var yTop = candleSeries.priceToCoordinate(last.high + (last.high * 0.005 || 1));
          var xRef = lwChart.timeScale().logicalToCoordinate(candles.length - 1);
          var sig = (yRef !== null ? Math.round(yRef) : 'n') + '|' + (yTop !== null ? Math.round(yTop) : 'n') + '|' + (xRef !== null ? Math.round(xRef) : 'n');
          if (sig !== lastSyncSig) {
            lastSyncSig = sig;
            updateLiveOverlay();
            if (hasActiveCanvasOverlays()) renderDrawings();
          }
        }
        for (var ei = 0; ei < extraPanes.length; ei++) {
          var ep = extraPanes[ei];
          if (ep.chart && ep.series && ep.candles.length) {
            var eLast = ep.candles[ep.candles.length - 1];
            var ey = ep.series.priceToCoordinate(eLast.close);
            var eyTop = ep.series.priceToCoordinate(eLast.high + (eLast.high * 0.005 || 1));
            var ex = ep.chart.timeScale().logicalToCoordinate(ep.candles.length - 1);
            var eSig = (ey !== null ? Math.round(ey) : 'n') + '|' + (eyTop !== null ? Math.round(eyTop) : 'n') + '|' + (ex !== null ? Math.round(ex) : 'n');
            if (eSig !== ep.lastSyncSig) {
              ep.lastSyncSig = eSig;
              runInExtraPane(ep, function() {
                updateLiveOverlay();
                if (hasActiveCanvasOverlays()) renderDrawings();
              });
            }
          }
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    function resize() {
      if (loState.open) applyLoCardPos(loState.posLeft, loState.posTop);
      if (typeof resizeExtraPanes === 'function') resizeExtraPanes();
      if (typeof resizeAutoChartWindow === 'function') resizeAutoChartWindow();
      if (lwChart && elStage) {
        lwChart.applyOptions({ width: elStage.clientWidth, height: elStage.clientHeight });
        updateLiveOverlay();
        renderDrawings();
      } else if (candles.length) {
        drawFallback();
      }
    }


    /* ================= v60 AUTO FULL-DISPLAY & UNIVERSAL DPI / DEVICE SCALING ENGINE ================= */
    var v60FsUserWanted = false; /* v75: Forced auto-fullscreen permanently disabled to prevent black Chrome bar & chart jump */

    function v60IsFullscreenNow() {
      return !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
    }

    function v60UpdateDisplayMetrics() {
      var w = window.innerWidth || document.documentElement.clientWidth || 360;
      var h = window.innerHeight || document.documentElement.clientHeight || 640;
      var dpr = Math.min(window.devicePixelRatio || 1, 3);
      var orient = (w >= h) ? 'आड़ा (Landscape)' : 'खड़ा (Portrait)';
      var cls = (w >= 2400) ? '4K / बड़ा टीवी' : (w >= 1200 ? 'मॉनिटर / लैपटॉप' : (w >= 720 ? 'टैबलेट / आड़ा फोन' : 'मोबाइल'));
      var lbl = document.getElementById('v60ScreenInfoLbl');
      if (lbl) lbl.textContent = w + '×' + h + ' · ' + dpr.toFixed(1) + 'x · ' + cls;
      var fsBtn = document.getElementById('v60FsToggleBtn');
      if (fsBtn) {
        var on = v60IsFullscreenNow();
        fsBtn.textContent = on ? '✓ फुल-डिस्प्ले चालू (बंद करें)' : '⛶ 100% फुल-डिस्प्ले चालू करें';
      }
      document.documentElement.style.setProperty('--v60-dpr', String(dpr));
      document.documentElement.setAttribute('data-v60-orient', w >= h ? 'land' : 'port');
    }

    window.v60RequestFullDisplay = function(silent) {
      try {
        if (v60IsFullscreenNow()) { v60UpdateDisplayMetrics(); return; }
        var el = document.documentElement;
        var req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
        if (req) {
          var p = req.call(el, { navigationUI: 'hide' });
          if (p && typeof p.then === 'function') {
            p.then(function() {
              v60UpdateDisplayMetrics();
              setTimeout(function() { if (typeof resize === 'function') resize(); }, 160);
            }).catch(function() {});
          }
        }
      } catch (e) {}
    };

    window.v60ToggleFullscreen = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      try {
        if (v60IsFullscreenNow()) {
          v60FsUserWanted = false;
          window.__dsmLS.setItem('dsm_v60_fs_off', '1');
          var ex = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
          if (ex) ex.call(document);
        } else {
          v60FsUserWanted = true;
          window.__dsmLS.setItem('dsm_v60_fs_off', '0');
          window.v60RequestFullDisplay(false);
        }
      } catch (e) {}
      setTimeout(v60UpdateDisplayMetrics, 220);
    };

    /* v61 Persistent 3-Tier Force Full-Display Engine (Zero Uninstall Needed · Portrait + Landscape + Any Device) */
    (function bindV60AutoFullscreen() {
      var lastFsTryTs = 0;
      /* v75: Removed forced click/touchend requestFullscreen hijacking (manual button only) */
      document.addEventListener('visibilitychange', function() {
        if (!document.hidden && v60FsUserWanted) {
          lastFsTryTs = 0;
          setTimeout(function() {
            v60UpdateDisplayMetrics();
            if (typeof resize === 'function') resize();
          }, 180);
        }
      });
      document.addEventListener('fullscreenchange', function() {
        v60UpdateDisplayMetrics();
        setTimeout(function() {
          if (typeof resize === 'function') resize();
          if (typeof resizeAutoChartWindow === 'function' && autoChart && autoChart.open) resizeAutoChartWindow();
        }, 140);
      });
      document.addEventListener('webkitfullscreenchange', function() {
        v60UpdateDisplayMetrics();
        setTimeout(function() { if (typeof resize === 'function') resize(); }, 140);
      });
      window.addEventListener('resize', v60UpdateDisplayMetrics);
      window.addEventListener('orientationchange', function() {
        setTimeout(function() {
          v60UpdateDisplayMetrics();
          if (typeof resize === 'function') resize();
          if (typeof resizeAutoChartWindow === 'function' && autoChart && autoChart.open) resizeAutoChartWindow();
        }, 180);
      });
      setTimeout(v60UpdateDisplayMetrics, 400);
    })();


    /* ================= v65 ORIGINAL DELTA EXCHANGE INDIA 1 JAN 2025 FAST PARALLEL LOADER + INDEXEDDB CACHE (ALL 17 TFs) ================= */
    var V65_IDB_NAME = 'dsm_delta_orig_2025_v65';
    var V65_IDB_STORE = 'candles';

    function v65OpenHistDb() {
      return new Promise(function(resolve) {
        if (!window.indexedDB) { resolve(null); return; }
        try {
          var req = indexedDB.open(V65_IDB_NAME, 1);
          req.onupgradeneeded = function(e) {
            var db = e.target.result;
            if (!db.objectStoreNames.contains(V65_IDB_STORE)) db.createObjectStore(V65_IDB_STORE);
          };
          req.onsuccess = function(e) { resolve(e.target.result); };
          req.onerror = function() { resolve(null); };
        } catch (e) { resolve(null); }
      });
    }

    function v65IdbGet(key) {
      return v65OpenHistDb().then(function(db) {
        if (!db) return null;
        return new Promise(function(resolve) {
          try {
            var tx = db.transaction(V65_IDB_STORE, 'readonly');
            var r = tx.objectStore(V65_IDB_STORE).get(key);
            r.onsuccess = function() { resolve(r.result || null); };
            r.onerror = function() { resolve(null); };
          } catch (e) { resolve(null); }
        });
      });
    }

    function v65IdbPut(key, val) {
      return v65OpenHistDb().then(function(db) {
        if (!db) return;
        return new Promise(function(resolve) {
          try {
            var tx = db.transaction(V65_IDB_STORE, 'readwrite');
            tx.objectStore(V65_IDB_STORE).put(val, key);
            tx.oncomplete = function() { resolve(); };
            tx.onerror = function() { resolve(); };
          } catch (e) { resolve(); }
        });
      });
    }

    function v65AggregateBars(rawBars, tfObj) {
      if (!tfObj || (!tfObj.aggSec && !tfObj.isMonth) || !rawBars.length) return rawBars;
      var out = [];
      var cur = null;
      var curBucket = -1;
      for (var i = 0; i < rawBars.length; i++) {
        var b = rawBars[i];
        var bk;
        if (tfObj.isMonth) {
          var dt = new Date(b.time * 1000);
          bk = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1) / 1000;
        } else {
          bk = Math.floor(b.time / tfObj.aggSec) * tfObj.aggSec;
        }
        if (bk !== curBucket) {
          if (cur) out.push(cur);
          curBucket = bk;
          cur = { time: bk, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume || 0 };
        } else {
          if (b.high > cur.high) cur.high = b.high;
          if (b.low < cur.low) cur.low = b.low;
          cur.close = b.close;
          cur.volume += (b.volume || 0);
        }
      }
      if (cur) out.push(cur);
      return out;
    }

    window.v65FetchOriginalDelta2025 = async function(symObj, tfId, rangeId, onProgress) {
      var tfObj = TF_MAP[tfId] || TF_MAP['5m'];
      var baseTfObj = TF_MAP[tfObj.deltaRes] || tfObj;
      var baseSec = baseTfObj.sec || 300;
      var stepSec = tfObj.sec || 300;
      var nowSec = Math.floor(Date.now() / 1000);
      var rKey = rangeId || '2025_1y';
      var cacheKey = 'ORIG_DELTA|' + symObj.id + '|' + tfObj.id + '|' + rKey;

      /* 1. Instant RAM / IndexedDB Persistent Phone Cache (1-2 sec repeat!) */
      if (window.__dsmHist2025Cache[cacheKey] && window.__dsmHist2025Cache[cacheKey].bars.length >= 30) {
        var mem = window.__dsmHist2025Cache[cacheKey];
        if (typeof onProgress === 'function') onProgress(100, 'फोन कैश से तुरंत लोड (' + mem.bars.length + ' कैंडल)');
        return { bars: mem.bars.slice(), cutIdx: mem.cutIdx, src: 'ओरिजिनल डेल्टा इंडिया (कैश)' };
      }
      var disk = await v65IdbGet(cacheKey);
      var diskTtl = (rKey === '2025_1y') ? (30 * 86400 * 1000) : (3600 * 1000);
      if (disk && disk.bars && disk.bars.length >= 30 && (Date.now() - (disk.ts || 0)) < diskTtl) {
        window.__dsmHist2025Cache[cacheKey] = disk;
        if (typeof onProgress === 'function') onProgress(100, 'स्थायी कैश से 1 सेकंड में लोड (' + disk.bars.length + ' कैंडल)');
        return { bars: disk.bars.slice(), cutIdx: disk.cutIdx, src: 'ओरिजिनल डेल्टा इंडिया (कैश)' };
      }

      var targetStart = DSM_2025_START_SEC; /* 1 Jan 2025 00:00:00 UTC */
      var targetEnd = (rKey === '2025_now') ? nowSec : Math.min(nowSec, DSM_2025_END_SEC);
      var warmupBars = Math.min(90, Math.max(30, Math.floor(2000 / Math.max(1, stepSec / 300))));
      var fetchStart = targetStart - (warmupBars * stepSec);

      /* Safety cap ONLY for extreme 1m full-year (>180k bars) to prevent low-RAM phone OOM */
      var maxBaseBars = (baseSec <= 60) ? 140000 : 260000;
      if (Math.ceil((targetEnd - fetchStart) / baseSec) > maxBaseBars) {
        targetEnd = fetchStart + maxBaseBars * baseSec;
      }

      var chunkBars = 1500;
      var chunkSec = chunkBars * baseSec;
      var ranges = [];
      for (var cs = fetchStart; cs < targetEnd; cs += chunkSec) {
        ranges.push([Math.floor(cs), Math.floor(Math.min(targetEnd, cs + chunkSec))]);
      }

      var deltaHosts = ['https://api.india.delta.exchange', 'https://cdn.india.deltaex.org'];
      var resultsByIdx = new Array(ranges.length);
      var doneCount = 0;
      var nextCursor = 0;

      async function fetchOneChunk(idxC) {
        var rPair = ranges[idxC];
        for (var h = 0; h < deltaHosts.length; h++) {
          for (var attempt = 0; attempt < 3; attempt++) {
            var url = deltaHosts[h] + '/v2/history/candles?resolution=' + tfObj.deltaRes +
              '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + rPair[0] + '&end=' + rPair[1];
            try {
              var ctrl = new AbortController();
              var tid = setTimeout(function() { ctrl.abort(); }, 12000);
              var resp = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
              clearTimeout(tid);
              if (!resp.ok) continue;
              var j = await resp.json();
              if (j && j.success && Array.isArray(j.result)) {
                resultsByIdx[idxC] = j.result;
                return true;
              }
            } catch (e) {}
            await new Promise(function(res) { setTimeout(res, 160 * (attempt + 1)); });
          }
        }
        resultsByIdx[idxC] = [];
        return false;
      }

      /* 6 Parallel Workers -> Full 1-Year Original Delta Exchange India in ~3-8 seconds! */
      var concurrency = Math.min(3, Math.max(1, ranges.length)); /* v66: 3 सुरक्षित समानांतर कतारें (शून्य दर-सीमा त्रुटि) */
      var workers = [];
      for (var w = 0; w < concurrency; w++) {
        workers.push((async function() {
          while (nextCursor < ranges.length) {
            var myIdx = nextCursor++;
            await fetchOneChunk(myIdx);
            doneCount++;
            if (typeof onProgress === 'function') {
              var pct = Math.min(96, Math.round((doneCount / ranges.length) * 95));
              onProgress(pct, 'ओरिजिनल डेल्टा इंडिया (' + symObj.id + ' · ' + tfObj.id + ') ' + doneCount + '/' + ranges.length);
            }
          }
        })());
      }
      await Promise.all(workers);

      /* Deduplicate & Sort Strictly Ascending */
      var byTime = {};
      for (var ri = 0; ri < resultsByIdx.length; ri++) {
        var arrC = resultsByIdx[ri] || [];
        for (var k = 0; k < arrC.length; k++) {
          var x = arrC[k];
          var tm = Number(x.time);
          if (!isFinite(tm) || tm <= 0) continue;
          byTime[tm] = {
            time: tm,
            open: Number(x.open),
            high: Number(x.high),
            low: Number(x.low),
            close: Number(x.close),
            volume: Number(x.volume || 0)
          };
        }
      }
      var times = Object.keys(byTime).map(Number).sort(function(a, b) { return a - b; });
      var merged = times.map(function(t) { return byTime[t]; });
      merged = v65AggregateBars(merged, tfObj);

      if (merged.length < 25 && window.__v66AllowBackupHist && symObj.binSym) {
        try {
          var bTmp = [];
          var bStartMs = Math.floor(fetchStart) * 1000;
          var bEndMs = Math.floor(targetEnd) * 1000;
          var bGuard = 0;
          while (bStartMs < bEndMs && bGuard < 45) {
            bGuard++;
            if (typeof onProgress === 'function') onProgress(Math.min(95, Math.round((bGuard / 45) * 90)), 'वैकल्पिक बैकअप स्रोत (' + tfObj.id + ') ' + bGuard + '...');
            var rb = await fetch('https://data-api.binance.vision/api/v3/klines?symbol=' + symObj.binSym + '&interval=' + tfObj.binRes + '&limit=1000&startTime=' + bStartMs + '&endTime=' + bEndMs, { cache: 'no-store' });
            if (!rb.ok) break;
            var jb = await rb.json();
            if (!Array.isArray(jb) || !jb.length) break;
            for (var bi = 0; bi < jb.length; bi++) {
              var k = jb[bi];
              bTmp.push({ time: Math.floor(Number(k[0]) / 1000), open: Number(k[1]), high: Number(k[2]), low: Number(k[3]), close: Number(k[4]), volume: Number(k[5] || 0) });
            }
            var lastMs = Number(jb[jb.length - 1][0]);
            if (lastMs <= bStartMs) break;
            bStartMs = lastMs + baseSec * 1000;
          }
          if (bTmp.length >= 25) {
            merged = v65AggregateBars(bTmp, tfObj);
            var cutB = 15;
            for (var ciB = 0; ciB < merged.length; ciB++) { if (merged[ciB].time >= targetStart) { cutB = ciB; break; } }
            return { bars: merged, cutIdx: Math.max(15, Math.min(merged.length - 2, cutB)), src: 'वैकल्पिक बैकअप (1 जन 2025 से)' };
          }
        } catch (e) {}
      }
      if (merged.length < 25) {
        return { bars: [], cutIdx: 0, src: 'ओरिजिनल डेल्टा इंडिया (डेटा लोड विफल — नेटवर्क या बैकअप स्विच जांचें)' };
      }

      var cutIdx = 0;
      for (var ci = 0; ci < merged.length; ci++) {
        if (merged[ci].time >= targetStart) { cutIdx = ci; break; }
      }
      cutIdx = Math.max(15, Math.min(merged.length - 2, cutIdx));

      var pack = { ts: Date.now(), bars: merged, cutIdx: cutIdx, src: 'ओरिजिनल डेल्टा इंडिया' };
      window.__dsmHist2025Cache[cacheKey] = pack;
      v65IdbPut(cacheKey, pack);
      if (typeof onProgress === 'function') onProgress(100, 'ओरिजिनल डेल्टा इंडिया तैयार (' + merged.length + ' कैंडल)');
      return { bars: merged, cutIdx: cutIdx, src: 'ओरिजिनल डेल्टा इंडिया (1 जन 2025 से)' };
    };

    /* v70 Initial Left Patti Class Sync (Fixes initial alignment when Patti starts collapsed!) */
    setTimeout(function() {
      if (document.body && typeof pattiOpen !== 'undefined') {
        document.body.classList.toggle('v69-patti-closed', !pattiOpen);
      }
    }, 60);


    /* ================= v75 SMOOTH FREEHAND PENCIL DRAWING ENGINE (ALL SIZES 1..24 + EASY ERASE) ================= */
    var V75_PENCIL_STORE_KEY = 'dsm_v75_pencil_strokes_v1';
    var v75PencilState = {
      active: false,
      tool: 'draw',      /* 'draw' | 'erase' */
      size: 3,           /* 1..24 */
      color: '#FFE047',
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

    function v75OnPencilDown(sx, sy) {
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

    function v75OnPencilMove(sx, sy) {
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

    function v75OnPencilUp() {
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
    }

    setTimeout(v75SyncPencilUi, 200);
