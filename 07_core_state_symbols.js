/* DSM PRIME v84 — 07: कॉइन सूची, टाइमफ्रेम, साझा मेमोरी, कोऑर्डिनेट व स्मार्ट पोजीशन आधार */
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
      { id: '5s',  label: '5s',  sec: 5,       deltaRes: '1m',  binRes: '1m',  wsNative: false, intraday: true,  subSec: 5 },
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
    window.v86MouseSpeed = Number(window.__dsmLS.getItem('dsm_v86_mouse_spd') || 1.0) || 1.0;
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
      var stRect = (!activeCtxPaneUid && elStage) ? elStage.getBoundingClientRect() : { left: 0, top: 0 };
      var minX = activeCtxPaneUid ? 6 : (4 - Math.round(stRect.left || 0));
      var minY = activeCtxPaneUid ? 6 : (4 - Math.round(stRect.top || 0));
      var fullW = activeCtxPaneUid ? b.plotW : ((window.innerWidth || b.plotW) - Math.round(stRect.left || 0));
      var fullH = activeCtxPaneUid ? b.plotH : ((window.innerHeight || b.plotH) - Math.round(stRect.top || 0));
      xh.rawX = Math.max(minX, Math.min(fullW - 6, rx));
      xh.rawY = Math.max(minY, Math.min(fullH - 6, ry));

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

