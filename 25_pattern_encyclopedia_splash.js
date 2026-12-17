/* DSM PRIME v84 — 25: 34+ विज़ुअल पैटर्न विश्वकोश, 7-टाइमफ्रेम स्कैनर व स्प्लैश एनीमेशन */
    /* ================= v59 DSMAUTOBOT PRO MASTER ENGINE =================
       - 6-Category Visual Pattern Encyclopedia (34+ Illustrated SVG Charts w/ Entry, SL, Major TP & Psychology)
       - 7-Timeframe Brain Scan (1d, 12h, 4h, 1h, 30m, 15m, 5m)
       - Strict Execution Gate: Options ONLY on 5m | Futures ONLY on 1h AND ONLY when Capital > ₹2,000
       - Strict Leverage Cap: Max 25x (25%) — NEVER 1% higher
       - Fund Use Mode: 100% (₹100 Testing) or 25% Base | ₹100 -> ₹300 => ₹100 Bank Lock + ₹200 Split 1-Trade/Slot
       - Advance Sideways Market Detector + Automatic Momentum-Loss Trade Cut (24x7 + Replay + Manual)
       - Operator Pre-Momentum SL-Hunting + Live Delta Option Chain SL Cluster & Fast-TP Strike Selector
       - Live Visual Auto-Overlay on Manual Futures, Option Charts & Replay Mode
    ========================================================================= */

    var V59_STORE_KEY = 'dsm_v59_master_cfg_v1';
    var v59Cfg = {
      enabledOverlay: true,           /* Draw Patterns, OB, Liquidity, SL-Hunt & Sideways Box on Chart */
      sidewaysAutoCut: true,          /* Automatically cut open trade if market turns sideways */
      operatorPreEntry: true,         /* Sit with Operator on SL-sweep rejection before momentum */
      optionChainSlHunt: true,        /* Read Option Chain OI walls for short-covering fast TP */
      strictOptions5m: true,          /* Options ONLY on 5m (NEVER 15m/30m/1h) */
      strictFutures1h: true,          /* Futures ONLY on 1h */
      futuresMinCapInr: 2000,         /* Futures locked until total capital > ₹2,000 */
      maxLeverage: 25,                /* Strictly <= 25x, never 1% higher */
      fundUseMode: '100pct',          /* '100pct' (e.g. ₹100 test) | '25pct' */
      testCapitalInr: 100,            /* ₹100 starting test capital */
      slotSizeInr: 100,               /* 1-Trade / 1-Day Slot size for ₹200 remaining profit */
      expiryCutoffMin: 15,            /* Stop new option trades 15m before 5:30 PM IST expiry */
      sidewaysThreshold: 65,          /* >= 65% sideways score blocks entries & cuts stagnant trades */
      activeCat: 'charts',            /* 'charts' | 'candles' | 'trendlines' | 'ob_liq' | 'operator' | 'opt_hunt' */
      disabledPatterns: {},           /* { patId: true } to disable specific pattern */
      bankComp: {
        baseSlotInr: 100,
        activeBalanceInr: 100,
        bankLockedInr: 0,
        remainingSlotsQueue: [],      /* e.g. [100, 100] from ₹200 so only 1 slot trades per day/trade */
        cyclesCompleted: 0,
        replayPos: null,
        replayTrades: []
      }
    };

    try {
      var sv59 = JSON.parse(window.__dsmLS.getItem(V59_STORE_KEY) || 'null');
      if (sv59 && typeof sv59 === 'object') {
        Object.assign(v59Cfg, sv59);
        v59Cfg.maxLeverage = Math.min(25, Math.max(1, Number(v59Cfg.maxLeverage) || 25));
        v59Cfg.futuresMinCapInr = Math.max(2000, Number(v59Cfg.futuresMinCapInr) || 2000);
        if (!v59Cfg.disabledPatterns) v59Cfg.disabledPatterns = {};
        if (!v59Cfg.bankComp) v59Cfg.bankComp = { baseSlotInr: 100, activeBalanceInr: 100, bankLockedInr: 0, remainingSlotsQueue: [], cyclesCompleted: 0, replayPos: null, replayTrades: [] };
      }
    } catch (e) {}

    function saveV59Cfg() {
      try {
        if (v59Cfg.bankComp && v59Cfg.bankComp.replayTrades && v59Cfg.bankComp.replayTrades.length > 40) {
          v59Cfg.bankComp.replayTrades.length = 40;
        }
        window.__dsmLS.setItem(V59_STORE_KEY, JSON.stringify(v59Cfg));
      } catch (e) {}
    }

    var V59_MTF_LIST = [
      { id: '1d',  label: '1 दिन',   sec: 86400 },
      { id: '12h', label: '12 घंटा', sec: 43200 },
      { id: '4h',  label: '4 घंटा',  sec: 14400 },
      { id: '1h',  label: '1 घंटा',  sec: 3600  },
      { id: '30m', label: '30 मि',   sec: 1800  },
      { id: '15m', label: '15 मि',   sec: 900   },
      { id: '5m',  label: '5 मि',    sec: 300   }
    ];

    var v59Runtime = {
      mtf7: {},          /* { '1d': { dir:'up'|'dn'|'sw', stDir:1|-1, rsi:55, close:0, label:'तेज़ी' }, ... } */
      lastMtfTs: 0,
      mtfBusy: false,
      lastOptHuntTs: 0,
      optHuntBusy: false,
      optHunt: {
        coin: 'BTC',
        spot: 0,
        maxCallOiStrike: 0,
        maxCallOiUsd: 0,
        maxPutOiStrike: 0,
        maxPutOiUsd: 0,
        huntDir: 'neutral',
        huntText: 'ऑप्शन चेन एसएल क्लस्टर स्कैन जारी...',
        fastTpPicks: []
      },
      liveState: {
        sidewaysScore: 0,
        isSideways: false,
        sidewaysReasons: [],
        sidewaysBox: null,
        chartPattern: null,
        candlePattern: null,
        trendline: null,
        bullOb: null,
        bearOb: null,
        bsl: null,
        ssl: null,
        operatorTrap: null,
        buyerPct: 50,
        sellerPct: 50,
        stDir: 0,
        verdictDir: 'wait',
        verdictText: '7-टाइमफ्रेम व ऑपरेटर जांच जारी...',
        lastCutReason: ''
      }
    };

    /* ================= VISUAL SVG DIAGRAM GENERATOR FOR ALL 34+ PATTERNS ================= */
    function v59MakeSvg(kind) {
      var bg = '<rect width="260" height="92" fill="#030509"/>' +
        '<line x1="0" y1="23" x2="260" y2="23" stroke="#111827" stroke-width="0.7"/>' +
        '<line x1="0" y1="46" x2="260" y2="46" stroke="#111827" stroke-width="0.7"/>' +
        '<line x1="0" y1="69" x2="260" y2="69" stroke="#111827" stroke-width="0.7"/>';

      var body = '';
      if (kind === 'double_top') {
        body = '<polyline points="14,76 58,20 100,54 142,20 182,58 232,82" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>' +
          '<line x1="10" y1="54" x2="248" y2="54" stroke="#FFE047" stroke-width="1.3" stroke-dasharray="4 3"/>' +
          '<circle cx="177" cy="54" r="3.5" fill="#FF3355"/>' +
          '<text x="58" y="13" fill="#FF4D6A" font-size="8" font-weight="900" text-anchor="middle">शीर्ष 1</text>' +
          '<text x="142" y="13" fill="#FF4D6A" font-size="8" font-weight="900" text-anchor="middle">शीर्ष 2</text>' +
          '<text x="195" y="49" fill="#FFE047" font-size="7.5" font-weight="900">नेकलाइन एंट्री</text>' +
          '<line x1="150" y1="20" x2="246" y2="20" stroke="#FF3355" stroke-width="1" stroke-dasharray="3 2"/>' +
          '<text x="236" y="17" fill="#FF4D6A" font-size="7.5" font-weight="900" text-anchor="end">SL</text>' +
          '<line x1="190" y1="82" x2="248" y2="82" stroke="#00FFAA" stroke-width="1.2" stroke-dasharray="3 2"/>' +
          '<text x="246" y="79" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">मेजर TP</text>';
      } else if (kind === 'double_bottom') {
        body = '<polyline points="14,18 58,74 100,40 142,74 182,36 232,12" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>' +
          '<line x1="10" y1="40" x2="248" y2="40" stroke="#FFE047" stroke-width="1.3" stroke-dasharray="4 3"/>' +
          '<circle cx="177" cy="40" r="3.5" fill="#00FFAA"/>' +
          '<text x="58" y="86" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="middle">तल 1</text>' +
          '<text x="142" y="86" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="middle">तल 2</text>' +
          '<text x="195" y="48" fill="#FFE047" font-size="7.5" font-weight="900">ब्रेकआउट एंट्री</text>' +
          '<line x1="150" y1="74" x2="246" y2="74" stroke="#FF3355" stroke-width="1" stroke-dasharray="3 2"/>' +
          '<text x="244" y="71" fill="#FF4D6A" font-size="7.5" font-weight="900" text-anchor="end">SL</text>' +
          '<line x1="190" y1="12" x2="248" y2="12" stroke="#00FFAA" stroke-width="1.2" stroke-dasharray="3 2"/>' +
          '<text x="246" y="21" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">मेजर TP</text>';
      } else if (kind === 'triple_top') {
        body = '<polyline points="10,78 44,20 76,55 108,20 140,55 172,20 202,58 242,84" fill="none" stroke="#FFFFFF" stroke-width="2.1"/>' +
          '<line x1="10" y1="55" x2="248" y2="55" stroke="#FFE047" stroke-width="1.3" stroke-dasharray="4 3"/>' +
          '<line x1="36" y1="20" x2="182" y2="20" stroke="#FF3355" stroke-width="1.1"/>' +
          '<circle cx="199" cy="55" r="3.5" fill="#FF3355"/>' +
          '<text x="108" y="13" fill="#FF4D6A" font-size="8" font-weight="900" text-anchor="middle">3 शीर्ष प्रतिरोध (SL)</text>' +
          '<text x="246" y="82" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">TP</text>';
      } else if (kind === 'triple_bottom') {
        body = '<polyline points="10,16 44,74 76,39 108,74 140,39 172,74 202,35 242,10" fill="none" stroke="#FFFFFF" stroke-width="2.1"/>' +
          '<line x1="10" y1="39" x2="248" y2="39" stroke="#FFE047" stroke-width="1.3" stroke-dasharray="4 3"/>' +
          '<line x1="36" y1="74" x2="182" y2="74" stroke="#00FFAA" stroke-width="1.1"/>' +
          '<circle cx="199" cy="39" r="3.5" fill="#00FFAA"/>' +
          '<text x="108" y="86" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="middle">3 तल सपोर्ट (SL)</text>' +
          '<text x="246" y="18" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">मेजर TP</text>';
      } else if (kind === 'hs_top') {
        body = '<polyline points="10,76 46,34 76,58 114,12 152,58 182,34 206,62 246,84" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>' +
          '<line x1="14" y1="58" x2="246" y2="58" stroke="#FFE047" stroke-width="1.3" stroke-dasharray="4 3"/>' +
          '<circle cx="203" cy="58" r="3.5" fill="#FF3355"/>' +
          '<text x="114" y="10" fill="#FF4D6A" font-size="7.8" font-weight="900" text-anchor="middle">हेड (शीर्ष)</text>' +
          '<text x="46" y="29" fill="#CBD5E1" font-size="7.2" text-anchor="middle">बायां कंधा</text>' +
          '<text x="182" y="29" fill="#FF4D6A" font-size="7.2" text-anchor="middle">SL कंधा</text>' +
          '<text x="246" y="82" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">TP</text>';
      } else if (kind === 'inv_hs') {
        body = '<polyline points="10,18 46,58 76,36 114,80 152,36 182,58 206,30 246,10" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>' +
          '<line x1="14" y1="36" x2="246" y2="36" stroke="#FFE047" stroke-width="1.3" stroke-dasharray="4 3"/>' +
          '<circle cx="203" cy="36" r="3.5" fill="#00FFAA"/>' +
          '<text x="114" y="89" fill="#00FFAA" font-size="7.8" font-weight="900" text-anchor="middle">उल्टा हेड</text>' +
          '<text x="182" y="69" fill="#FF4D6A" font-size="7.2" text-anchor="middle">SL कंधा</text>' +
          '<text x="246" y="18" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">मेजर TP</text>';
      } else if (kind === 'bull_flag') {
        body = '<polyline points="20,82 78,24 102,42 126,32 150,50 174,40 202,22 246,8" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>' +
          '<line x1="76" y1="22" x2="178" y2="38" stroke="#00FFAA" stroke-width="1.4"/>' +
          '<line x1="76" y1="38" x2="178" y2="54" stroke="#FF3355" stroke-width="1.3"/>' +
          '<circle cx="176" cy="38" r="3.5" fill="#00FFAA"/>' +
          '<text x="45" y="52" fill="#00FFAA" font-size="7.8" font-weight="900">पोल</text>' +
          '<text x="206" y="34" fill="#FFE047" font-size="7.6" font-weight="900">एंट्री</text>' +
          '<text x="246" y="16" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">पोल = TP</text>';
      } else if (kind === 'bear_flag') {
        body = '<polyline points="20,10 78,68 102,50 126,60 150,42 174,52 202,70 246,86" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>' +
          '<line x1="76" y1="54" x2="178" y2="38" stroke="#00FFAA" stroke-width="1.3"/>' +
          '<line x1="76" y1="70" x2="178" y2="54" stroke="#FF3355" stroke-width="1.4"/>' +
          '<circle cx="176" cy="54" r="3.5" fill="#FF3355"/>' +
          '<text x="45" y="42" fill="#FF4D6A" font-size="7.8" font-weight="900">पोल</text>' +
          '<text x="206" y="64" fill="#FFE047" font-size="7.6" font-weight="900">एंट्री</text>' +
          '<text x="246" y="84" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">पोल = TP</text>';
      } else if (kind === 'asc_tri') {
        body = '<line x1="20" y1="28" x2="210" y2="28" stroke="#FFE047" stroke-width="1.5"/>' +
          '<line x1="20" y1="80" x2="210" y2="30" stroke="#00FFAA" stroke-width="1.5"/>' +
          '<polyline points="26,76 58,29 90,62 126,29 156,44 188,28 242,10" fill="none" stroke="#FFFFFF" stroke-width="2"/>' +
          '<circle cx="188" cy="28" r="3.5" fill="#00FFAA"/>' +
          '<text x="115" y="21" fill="#FFE047" font-size="7.6" font-weight="900" text-anchor="middle">सपाट प्रतिरोध ब्रेक</text>' +
          '<text x="246" y="18" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">TP</text>';
      } else if (kind === 'desc_tri') {
        body = '<line x1="20" y1="64" x2="210" y2="64" stroke="#FFE047" stroke-width="1.5"/>' +
          '<line x1="20" y1="14" x2="210" y2="62" stroke="#FF3355" stroke-width="1.5"/>' +
          '<polyline points="26,18 58,63 90,32 126,63 156,48 188,64 242,84" fill="none" stroke="#FFFFFF" stroke-width="2"/>' +
          '<circle cx="188" cy="64" r="3.5" fill="#FF3355"/>' +
          '<text x="115" y="76" fill="#FFE047" font-size="7.6" font-weight="900" text-anchor="middle">सपाट सपोर्ट ब्रेकडाउन</text>' +
          '<text x="246" y="84" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">TP</text>';
      } else if (kind === 'fall_wedge') {
        body = '<line x1="20" y1="14" x2="190" y2="54" stroke="#FFE047" stroke-width="1.4"/>' +
          '<line x1="20" y1="42" x2="190" y2="70" stroke="#00FFAA" stroke-width="1.4"/>' +
          '<polyline points="26,20 56,48 92,32 128,60 162,48 190,46 244,12" fill="none" stroke="#FFFFFF" stroke-width="2"/>' +
          '<circle cx="182" cy="52" r="3.5" fill="#00FFAA"/>' +
          '<text x="244" y="18" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">ऊपर TP</text>';
      } else if (kind === 'rise_wedge') {
        body = '<line x1="20" y1="50" x2="190" y2="20" stroke="#FF3355" stroke-width="1.4"/>' +
          '<line x1="20" y1="78" x2="190" y2="38" stroke="#FFE047" stroke-width="1.4"/>' +
          '<polyline points="26,72 56,44 92,60 128,32 162,44 190,46 244,82" fill="none" stroke="#FFFFFF" stroke-width="2"/>' +
          '<circle cx="182" cy="40" r="3.5" fill="#FF3355"/>' +
          '<text x="244" y="82" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">नीचे TP</text>';
      } else if (kind === 'cup_handle') {
        body = '<path d="M 18 28 Q 84 86 150 28 Q 172 44 194 28 L 244 10" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>' +
          '<line x1="14" y1="28" x2="246" y2="28" stroke="#FFE047" stroke-width="1.3" stroke-dasharray="4 3"/>' +
          '<circle cx="194" cy="28" r="3.5" fill="#00FFAA"/>' +
          '<text x="84" y="74" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="middle">कप गहराई = TP</text>' +
          '<text x="174" y="54" fill="#FFE047" font-size="7.5" font-weight="900" text-anchor="middle">हैंडल SL</text>';
      } else if (kind === 'rect_box') {
        body = '<rect x="30" y="28" width="150" height="36" fill="rgba(255,224,71,0.08)" stroke="#FFE047" stroke-width="1.3" stroke-dasharray="4 2"/>' +
          '<polyline points="12,56 44,30 74,62 106,30 138,62 168,30 202,24 244,10" fill="none" stroke="#FFFFFF" stroke-width="2"/>' +
          '<circle cx="180" cy="28" r="3.5" fill="#00FFAA"/>' +
          '<text x="105" y="49" fill="#FFE047" font-size="7.8" font-weight="900" text-anchor="middle">साइडवेज़ बॉक्स (प्रतीक्षा)</text>' +
          '<text x="244" y="18" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">ब्रेकआउट TP</text>';
      } else if (kind === 'hammer') {
        body = '<line x1="56" y1="20" x2="56" y2="48" stroke="#FF3355" stroke-width="1.5"/><rect x="48" y="24" width="16" height="20" fill="#FF3355"/>' +
          '<line x1="94" y1="36" x2="94" y2="66" stroke="#FF3355" stroke-width="1.5"/><rect x="86" y="40" width="16" height="22" fill="#FF3355"/>' +
          '<line x1="136" y1="44" x2="136" y2="82" stroke="#00FFAA" stroke-width="2"/><rect x="128" y="46" width="16" height="11" fill="#00FFAA" stroke="#FFE047" stroke-width="1"/>' +
          '<line x1="176" y1="20" x2="176" y2="50" stroke="#00FFAA" stroke-width="1.5"/><rect x="168" y="24" width="16" height="22" fill="#00FFAA"/>' +
          '<line x1="114" y1="82" x2="236" y2="82" stroke="#FF3355" stroke-width="1" stroke-dasharray="3 2"/>' +
          '<text x="136" y="14" fill="#FFE047" font-size="8" font-weight="900" text-anchor="middle">हैमर (लंबी निचली पूंछ)</text>' +
          '<text x="234" y="78" fill="#FF4D6A" font-size="7.6" font-weight="900" text-anchor="end">SL</text>';
      } else if (kind === 'shooting_star') {
        body = '<line x1="56" y1="48" x2="56" y2="76" stroke="#00FFAA" stroke-width="1.5"/><rect x="48" y="52" width="16" height="20" fill="#00FFAA"/>' +
          '<line x1="94" y1="32" x2="94" y2="60" stroke="#00FFAA" stroke-width="1.5"/><rect x="86" y="36" width="16" height="20" fill="#00FFAA"/>' +
          '<line x1="136" y1="10" x2="136" y2="48" stroke="#FF3355" stroke-width="2"/><rect x="128" y="35" width="16" height="11" fill="#FF3355" stroke="#FFE047" stroke-width="1"/>' +
          '<line x1="176" y1="42" x2="176" y2="76" stroke="#FF3355" stroke-width="1.5"/><rect x="168" y="46" width="16" height="24" fill="#FF3355"/>' +
          '<line x1="114" y1="10" x2="236" y2="10" stroke="#FF3355" stroke-width="1" stroke-dasharray="3 2"/>' +
          '<text x="234" y="18" fill="#FF4D6A" font-size="7.6" font-weight="900" text-anchor="end">SL (ऊपरी पूंछ)</text>';
      } else if (kind === 'bull_engulf') {
        body = '<line x1="74" y1="30" x2="74" y2="62" stroke="#FF3355" stroke-width="1.5"/><rect x="66" y="36" width="16" height="20" fill="#FF3355"/>' +
          '<line x1="118" y1="18" x2="118" y2="74" stroke="#00FFAA" stroke-width="2"/><rect x="108" y="24" width="20" height="42" fill="#00FFAA" stroke="#FFE047" stroke-width="1.2"/>' +
          '<line x1="166" y1="10" x2="166" y2="38" stroke="#00FFAA" stroke-width="1.5"/><rect x="158" y="14" width="16" height="18" fill="#00FFAA"/>' +
          '<text x="118" y="14" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="middle">पूरा निगलने वाला हरा कैंडल</text>' +
          '<text x="118" y="86" fill="#FF4D6A" font-size="7.6" font-weight="900" text-anchor="middle">SL नीचे</text>';
      } else if (kind === 'bear_engulf') {
        body = '<line x1="74" y1="32" x2="74" y2="64" stroke="#00FFAA" stroke-width="1.5"/><rect x="66" y="38" width="16" height="20" fill="#00FFAA"/>' +
          '<line x1="118" y1="18" x2="118" y2="76" stroke="#FF3355" stroke-width="2"/><rect x="108" y="24" width="20" height="44" fill="#FF3355" stroke="#FFE047" stroke-width="1.2"/>' +
          '<line x1="166" y1="54" x2="166" y2="84" stroke="#FF3355" stroke-width="1.5"/><rect x="158" y="58" width="16" height="20" fill="#FF3355"/>' +
          '<text x="118" y="14" fill="#FF4D6A" font-size="8" font-weight="900" text-anchor="middle">पूरा निगलने वाला लाल कैंडल</text>';
      } else if (kind === 'morning_star') {
        body = '<rect x="52" y="20" width="18" height="36" fill="#FF3355"/>' +
          '<line x1="106" y1="54" x2="106" y2="76" stroke="#FFE047" stroke-width="1.6"/><rect x="98" y="60" width="16" height="9" fill="#FFE047"/>' +
          '<rect x="142" y="22" width="18" height="36" fill="#00FFAA" stroke="#FFE047" stroke-width="1"/>' +
          '<polyline points="168,26 232,12" fill="none" stroke="#00FFAA" stroke-width="2" stroke-dasharray="3 2"/>' +
          '<text x="106" y="87" fill="#FF4D6A" font-size="7.6" font-weight="900" text-anchor="middle">स्टार लो SL</text>' +
          '<text x="236" y="18" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">तेज़ी TP</text>';
      } else if (kind === 'evening_star') {
        body = '<rect x="52" y="34" width="18" height="36" fill="#00FFAA"/>' +
          '<line x1="106" y1="14" x2="106" y2="36" stroke="#FFE047" stroke-width="1.6"/><rect x="98" y="21" width="16" height="9" fill="#FFE047"/>' +
          '<rect x="142" y="34" width="18" height="36" fill="#FF3355" stroke="#FFE047" stroke-width="1"/>' +
          '<polyline points="168,66 232,82" fill="none" stroke="#FF3355" stroke-width="2" stroke-dasharray="3 2"/>' +
          '<text x="106" y="11" fill="#FF4D6A" font-size="7.6" font-weight="900" text-anchor="middle">स्टार हाई SL</text>';
      } else if (kind === 'doji_maru') {
        body = '<line x1="68" y1="14" x2="68" y2="78" stroke="#FFE047" stroke-width="2"/><line x1="56" y1="46" x2="80" y2="46" stroke="#FFE047" stroke-width="2.5"/>' +
          '<text x="68" y="88" fill="#FFE047" font-size="7.5" font-weight="900" text-anchor="middle">डोजी (अनिर्णय)</text>' +
          '<rect x="150" y="16" width="22" height="58" fill="#00FFAA" stroke="#FFFFFF" stroke-width="1"/>' +
          '<text x="161" y="88" fill="#00FFAA" font-size="7.5" font-weight="900" text-anchor="middle">मारुबोज़ू (शक्ति)</text>';
      } else if (kind === 'tl_break') {
        body = '<line x1="16" y1="78" x2="218" y2="24" stroke="#FFE047" stroke-width="1.8"/>' +
          '<polyline points="20,76 58,42 84,60 124,26 146,43 184,18 206,36 244,82" fill="none" stroke="#FFFFFF" stroke-width="2"/>' +
          '<circle cx="84" cy="60" r="3" fill="#00FFAA"/><circle cx="146" cy="43" r="3" fill="#00FFAA"/><circle cx="198" cy="30" r="3.8" fill="#FF3355"/>' +
          '<text x="112" y="74" fill="#FFE047" font-size="7.8" font-weight="900">3-बिंदु ट्रेंडलाइन</text>' +
          '<text x="246" y="84" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">ब्रेकडाउन TP</text>';
      } else if (kind === 'ob_bull') {
        body = '<rect x="34" y="54" width="210" height="22" fill="rgba(0,255,170,0.14)" stroke="#00FFAA" stroke-width="1.3"/>' +
          '<rect x="44" y="56" width="14" height="18" fill="#FF3355" stroke="#FFE047" stroke-width="1"/>' +
          '<polyline points="58,56 96,18 134,36 164,60 202,22 242,10" fill="none" stroke="#FFFFFF" stroke-width="2.1"/>' +
          '<circle cx="164" cy="60" r="3.8" fill="#00FFAA"/>' +
          '<text x="135" y="70" fill="#00FFAA" font-size="7.8" font-weight="900" text-anchor="middle">बुलिश ऑर्डर ब्लॉक (ऑपरेटर खरीद क्षेत्र)</text>' +
          '<text x="164" y="88" fill="#FF4D6A" font-size="7.4" font-weight="900" text-anchor="middle">OB नीचे SL</text>';
      } else if (kind === 'ob_bear') {
        body = '<rect x="34" y="14" width="210" height="22" fill="rgba(255,51,85,0.16)" stroke="#FF3355" stroke-width="1.3"/>' +
          '<rect x="44" y="16" width="14" height="18" fill="#00FFAA" stroke="#FFE047" stroke-width="1"/>' +
          '<polyline points="58,34 96,74 134,54 164,28 202,68 242,84" fill="none" stroke="#FFFFFF" stroke-width="2.1"/>' +
          '<circle cx="164" cy="28" r="3.8" fill="#FF3355"/>' +
          '<text x="135" y="29" fill="#FF4D6A" font-size="7.8" font-weight="900" text-anchor="middle">बियरिश ऑर्डर ब्लॉक (ऑपरेटर बिक्री क्षेत्र)</text>';
      } else if (kind === 'liq_hunt') {
        body = '<line x1="16" y1="62" x2="246" y2="62" stroke="#00E5FF" stroke-width="1.3" stroke-dasharray="4 3"/>' +
          '<rect x="16" y="62" width="230" height="20" fill="rgba(255,51,85,0.12)"/>' +
          '<polyline points="20,40 52,61 88,38 118,61 146,36 168,78 186,44 242,10" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>' +
          '<circle cx="168" cy="78" r="4" fill="#FFE047"/>' +
          '<text x="72" y="57" fill="#00E5FF" font-size="7.6" font-weight="900">रिटेल SL लिक्विडिटी (SSL)</text>' +
          '<text x="168" y="89" fill="#FFE047" font-size="7.6" font-weight="900" text-anchor="middle">ऑपरेटर स्वीप → तुरंत एंट्री!</text>' +
          '<text x="244" y="18" fill="#00FFAA" font-size="8" font-weight="900" text-anchor="end">तेज़ मोमेंटम TP</text>';
      } else if (kind === 'opt_sl_hunt') {
        body = '<rect x="18" y="14" width="110" height="14" fill="rgba(255,51,85,0.38)" stroke="#FF3355"/>' +
          '<text x="24" y="24" fill="#FFFFFF" font-size="7.8" font-weight="900">कॉल विक्रेता SL दीवार (उच्च OI)</text>' +
          '<rect x="18" y="64" width="124" height="14" fill="rgba(0,255,170,0.34)" stroke="#00FFAA"/>' +
          '<text x="24" y="74" fill="#FFFFFF" font-size="7.8" font-weight="900">पुट विक्रेता SL दीवार (उच्च OI)</text>' +
          '<polyline points="140,48 168,42 186,20 244,8" fill="none" stroke="#FFE047" stroke-width="2.3"/>' +
          '<circle cx="186" cy="20" r="4" fill="#00FFAA"/>' +
          '<text x="195" y="42" fill="#00FFAA" font-size="7.6" font-weight="900">शॉर्ट कवरिंग</text>' +
          '<text x="195" y="52" fill="#FFE047" font-size="7.6" font-weight="900">कॉल तेज़ TP!</text>';
      } else {
        body = '<polyline points="16,70 76,30 136,60 196,20 244,12" fill="none" stroke="#00FFAA" stroke-width="2.2"/>';
      }
      return '<svg viewBox="0 0 260 92" xmlns="http://www.w3.org/2000/svg">' + bg + body + '</svg>';
    }

    /* Complete Master Pattern Encyclopedia Database (6 Categories) */
    var V59_ENCYCLOPEDIA = [
      /* 1. ALL CHART PATTERNS */
      { id:'cp_dbl_top', cat:'charts', bias:'bear', svg:'double_top', name:'डबल टॉप (M पैटर्न)', entry:'नेकलाइन के नीचे 5m/1h कैंडल बंद होने या रीटेस्ट पर बिक्री', sl:'दूसरे शीर्ष (टॉप 2) के थोड़ा ऊपर', tp:'शीर्ष से नेकलाइन की पूरी ऊँचाई के बराबर नीचे', psy:'दो बार ऊँचाई पर ऑपरेटर ने माल बेचा — खरीदारों की ताकत खत्म और रिटेल के एसएल नेकलाइन के नीचे फंसे हैं।' },
      { id:'cp_dbl_bot', cat:'charts', bias:'bull', svg:'double_bottom', name:'डबल बॉटम (W पैटर्न)', entry:'नेकलाइन के ऊपर मज़बूत वॉल्यूम ब्रेकआउट पर खरीद', sl:'दूसरे तल (बॉटम 2) के थोड़ा नीचे', tp:'तल से नेकलाइन की पूरी ऊँचाई के बराबर ऊपर', psy:'दो बार एक ही निचले स्तर से भारी संस्थागत खरीदारी — विक्रेता फंस चुके हैं, ऊपर शॉर्ट-कवरिंग आएगी।' },
      { id:'cp_trp_top', cat:'charts', bias:'bear', svg:'triple_top', name:'ट्रिपल टॉप (3 शीर्ष प्रतिरोध)', entry:'सपोर्ट नेकलाइन टूटने पर वॉल्यूम पुष्टि के साथ बिक्री', sl:'तीसरे शीर्ष के ऊपर', tp:'रेंज की पूरी ऊँचाई के बराबर नीचे', psy:'तीन बार सप्लाई क्षेत्र से अस्वीकृति — बड़े विक्रेताओं का पक्का नियंत्रण।' },
      { id:'cp_trp_bot', cat:'charts', bias:'bull', svg:'triple_bottom', name:'ट्रिपल बॉटम (3 तल सपोर्ट)', entry:'ऊपरी प्रतिरोध टूटकर बंद होने पर खरीद', sl:'तीसरे तल के नीचे', tp:'बॉक्स की ऊँचाई के बराबर ऊपर', psy:'तीन बार मजबूत खरीद दीवार — अब ऊपर की ओर विस्फोटक ब्रेकआउट की संभावना।' },
      { id:'cp_hs', cat:'charts', bias:'bear', svg:'hs_top', name:'हेड एंड शोल्डर्स (बियरिश रिवर्सल)', entry:'नेकलाइन टूटने या दाएँ कंधे से अस्वीकृति पर बिक्री', sl:'दाएँ कंधे के ऊपर', tp:'हेड से नेकलाइन की पूरी दूरी के बराबर नीचे', psy:'खरीदार नया ऊँचा शीर्ष (दायाँ कंधा) बनाने में असफल रहे — ट्रेंड पलटने का सबसे सटीक संकेत।' },
      { id:'cp_inv_hs', cat:'charts', bias:'bull', svg:'inv_hs', name:'इनवर्टेड हेड एंड शोल्डर्स (बुलिश)', entry:'नेकलाइन के ऊपर तेज़ वॉल्यूम ब्रेकआउट पर खरीद', sl:'दाएँ कंधे के नीचे', tp:'उल्टे हेड से नेकलाइन की दूरी के बराबर ऊपर', psy:'विक्रेता नया निचला तल नहीं बना पाए — ऑपरेटर ने नीचे पूरी लिक्विडिटी जमा कर ली है।' },
      { id:'cp_bull_flag', cat:'charts', bias:'bull', svg:'bull_flag', name:'बुलिश फ्लैग व पेनेंट', entry:'ऊपरी झंडा रेखा टूटते ही सुपरट्रेंड तेज़ी के साथ खरीद', sl:'झंडे के निचले स्तर के नीचे', tp:'पिछले पूरे पोल की लंबाई के बराबर ऊपर', psy:'तेज़ उछाल के बाद हल्की मुनाफावसूली — अगला चरण बराबर गति से ऊपर जाता है।' },
      { id:'cp_bear_flag', cat:'charts', bias:'bear', svg:'bear_flag', name:'बियरिश फ्लैग व पेनेंट', entry:'निचली झंडा रेखा टूटते ही सुपरट्रेंड मंदी के साथ बिक्री', sl:'झंडे के ऊपरी स्तर के ऊपर', tp:'पिछले पूरे गिरावट पोल के बराबर नीचे', psy:'तेज़ गिरावट के बाद रिटेल को फँसाने वाला उछाल — टूटते ही अगली बड़ी लाल रैली।' },
      { id:'cp_asc_tri', cat:'charts', bias:'bull', svg:'asc_tri', name:'असेंडिंग ट्रायंगल (चढ़ता त्रिभुज)', entry:'ऊपरी सपाट प्रतिरोध के ऊपर बंद होने पर खरीद', sl:'आखिरी ऊँचे तल (हायर लो) के नीचे', tp:'त्रिभुज के सबसे चौड़े आधार के बराबर ऊपर', psy:'हर गिरावट पर खरीदार और ऊँचे दाम पर खरीद रहे हैं — प्रतिरोध के ऊपर रखे एसएल कटते ही तेज़ उछाल।' },
      { id:'cp_desc_tri', cat:'charts', bias:'bear', svg:'desc_tri', name:'डिसेंडिंग ट्रायंगल (गिरता त्रिभुज)', entry:'निचली सपाट सपोर्ट रेखा टूटने पर बिक्री', sl:'आखिरी निचले शीर्ष (लोअर हाई) के ऊपर', tp:'त्रिभुज के चौड़े आधार के बराबर नीचे', psy:'विक्रेता लगातार दबाव बढ़ा रहे हैं — सपोर्ट टूटते ही भारी बिक्री आएगी।' },
      { id:'cp_fall_wedge', cat:'charts', bias:'bull', svg:'fall_wedge', name:'फॉलिंग वेज (बुलिश ब्रेकआउट)', entry:'ऊपरी ढलान रेखा के ऊपर बंद होने पर खरीद', sl:'वेज के आखिरी निचले बिंदु के नीचे', tp:'वेज की शुरुआती ऊँचाई तक ऊपर', psy:'गिरावट की रफ्तार लगातार धीमी पड़ रही है — विक्रेता थक चुके हैं।' },
      { id:'cp_rise_wedge', cat:'charts', bias:'bear', svg:'rise_wedge', name:'राइजिंग वेज (बियरिश ब्रेकडाउन)', entry:'निचली ढलान रेखा टूटने पर बिक्री', sl:'वेज के आखिरी ऊपरी बिंदु के ऊपर', tp:'वेज की शुरुआती निचली रेखा तक नीचे', psy:'तेज़ी में दम खत्म हो रहा है — नीचे की ओर तेज़ गिरावट का जाल।' },
      { id:'cp_cup_handle', cat:'charts', bias:'bull', svg:'cup_handle', name:'कप एंड हैंडल', entry:'हैंडल के ऊपरी ब्रेकआउट पर वॉल्यूम के साथ खरीद', sl:'हैंडल के निचले स्तर के नीचे', tp:'कप की पूरी गहराई के बराबर ऊपर', psy:'कमज़ोर हाथों को हैंडल में बाहर निकालकर ऑपरेटर बड़ी रैली शुरू करता है।' },
      { id:'cp_rect', cat:'charts', bias:'dual', svg:'rect_box', name:'रेक्टैंगल बॉक्स (साइडवेज़ ब्रेकआउट)', entry:'बॉक्स के अंदर कोई ट्रेड नहीं; बाहर मज़बूत क्लोज़ पर एंट्री', sl:'बॉक्स के मध्य स्तर पर', tp:'बॉक्स की चौड़ाई का 1.5 से 2 गुना', psy:'साइडवेज़ बॉक्स में रिटेल बार-बार एसएल देता है — डीएसएमऑटोबॉट बाहर निकलने पर ही साथ बैठता है।' },

      /* 2. CANDLESTICK PATTERNS & PSYCHOLOGY */
      { id:'cd_hammer', cat:'candles', bias:'bull', svg:'hammer', name:'हैमर व इनवर्टेड हैमर (सपोर्ट पर)', entry:'हैमर का हाई टूटते ही या क्लोज़ पर खरीद', sl:'हैमर की लंबी निचली पूंछ (लो) के नीचे', tp:'कम से कम 1:3 या अगला रेजिस्टेंस / 250% ऑप्शन', psy:'लंबी निचली पूंछ बताती है कि विक्रेताओं ने नीचे धकेला पर ऑपरेटर ने पूरा माल झपटकर ऊपर बंद कराया।' },
      { id:'cd_shoot', cat:'candles', bias:'bear', svg:'shooting_star', name:'शूटिंग स्टार व हैंगिंग मैन (रेजिस्टेंस पर)', entry:'शूटिंग स्टार का लो टूटते ही बिक्री', sl:'लंबी ऊपरी पूंछ (हाई) के ऊपर', tp:'कम से कम 1:3 या अगला सपोर्ट / 250% ऑप्शन', psy:'ऊपर की लंबी पूंछ भारी अस्वीकृति और रिटेल खरीदारों के फँसने का सीधा प्रमाण है।' },
      { id:'cd_bull_eng', cat:'candles', bias:'bull', svg:'bull_engulf', name:'बुलिश एंगल्फिंग (कैंडल निगलना)', entry:'बड़ी हरी कैंडल बंद होते ही तुरंत खरीद', sl:'हरी कैंडल के निचले स्तर के नीचे', tp:'1:3 या सुपरट्रेंड ट्रेलिंग एसएल', psy:'पूरी पिछली लाल कैंडल को 1 ही कैंडल में निगल जाना बड़े संस्थागत खरीदार की मौजूदगी दिखाता है।' },
      { id:'cd_bear_eng', cat:'candles', bias:'bear', svg:'bear_engulf', name:'बियरिश एंगल्फिंग (बिक्री दबाव)', entry:'बड़ी लाल कैंडल बंद होते ही तुरंत बिक्री', sl:'लाल कैंडल के ऊपरी स्तर के ऊपर', tp:'1:3 या सुपरट्रेंड ट्रेलिंग एसएल', psy:'खरीदारों का पूरा प्रयास 1 ही लाल कैंडल में ध्वस्त — अब विक्रेताओं का राज है।' },
      { id:'cd_morn_star', cat:'candles', bias:'bull', svg:'morning_star', name:'मॉर्निंग स्टार व पियर्सिंग लाइन', entry:'तीसरी मज़बूत हरी कैंडल बंद होने पर खरीद', sl:'बीच की स्टार कैंडल के लो के नीचे', tp:'पिछले स्विंग हाई तक (1:3+)', psy:'गिरावट रुकी → अनिर्णय बना → फिर भारी खरीद के साथ दिशा पलट गई।' },
      { id:'cd_eve_star', cat:'candles', bias:'bear', svg:'evening_star', name:'ईवनिंग स्टार व डार्क क्लाउड कवर', entry:'तीसरी मज़बूत लाल कैंडल बंद होने पर बिक्री', sl:'बीच की स्टार कैंडल के हाई के ऊपर', tp:'पिछले स्विंग लो तक (1:3+)', psy:'शीर्ष पर खरीदारी थकी और विक्रेताओं ने नियंत्रण छीन लिया।' },
      { id:'cd_doji_maru', cat:'candles', bias:'dual', svg:'doji_maru', name:'ड्रैगनफ्लाई/ग्रेवस्टोन डोजी, मारुबोज़ू व इनसाइड बार', entry:'डोजी/इनसाइड बार का हाई या लो तेज़ वॉल्यूम से टूटने पर एंट्री', sl:'विपरीत छोर पर सख्त एसएल', tp:'मोमेंटम विस्तार के साथ 250% लक्ष्य', psy:'मारुबोज़ू बिना पूंछ के 100% एकतरफा शक्ति दिखाता है; इनसाइड बार ऊर्जा जमा होने का संकेत है।' },

      /* 3. TRENDLINE PATTERNS & PSYCHOLOGY */
      { id:'tl_3pt', cat:'trendlines', bias:'dual', svg:'tl_break', name:'3-बिंदु पुष्ट ट्रेंडलाइन सपोर्ट व रेजिस्टेंस', entry:'तीसरे स्पर्श पर अस्वीकृति कैंडल या पक्के ब्रेकआउट + रीटेस्ट पर', sl:'स्पर्श कैंडल की पूंछ के बाहर', tp:'अगले प्रमुख स्विंग या लिक्विडिटी स्तर तक', psy:'जितनी अधिक बार ट्रेंडलाइन छुई जाती है, उसके पीछे रिटेल के एसएल उतने ही ज़्यादा जमा होते हैं।' },
      { id:'tl_fakeout', cat:'trendlines', bias:'dual', svg:'liq_hunt', name:'झूठा ट्रेंडलाइन ब्रेकआउट (ऑपरेटर ट्रैप)', entry:'रेखा तोड़कर तुरंत अंदर बंद होने वाली पूंछ कैंडल पर विपरीत एंट्री', sl:'स्वीप पूंछ के ठीक बाहर', tp:'विपरीत दिशा की पूरी रेंज (250%+ तेज़ चाल)', psy:'रिटेल ब्रेकआउट देखकर कूदते हैं और ऑपरेटर उन्हीं के एसएल लेकर उल्टी दिशा में गाड़ी चलाता है।' },

      /* 4. ORDER BLOCK & LIQUIDITY AREAS */
      { id:'ob_bull_z', cat:'ob_liq', bias:'bull', svg:'ob_bull', name:'बुलिश ऑर्डर ब्लॉक (डिमांड ज़ोन)', entry:'कीमत वापस हरे ऑर्डर ब्लॉक में आकर हरी अस्वीकृति कैंडल बनाए', sl:'ऑर्डर ब्लॉक के निचले छोर के नीचे', tp:'ऊपरी बाय-साइड लिक्विडिटी (BSL) तक', psy:'बड़ी रैली से पहले बनी अंतिम लाल कैंडल में संस्थागत बकाया खरीद ऑर्डर पड़े रहते हैं।' },
      { id:'ob_bear_z', cat:'ob_liq', bias:'bear', svg:'ob_bear', name:'बियरिश ऑर्डर ब्लॉक (सप्लाई ज़ोन)', entry:'कीमत वापस लाल ऑर्डर ब्लॉक में आकर लाल अस्वीकृति कैंडल बनाए', sl:'ऑर्डर ब्लॉक के ऊपरी छोर के ऊपर', tp:'निचली सेल-साइड लिक्विडिटी (SSL) तक', psy:'बड़ी गिरावट से पहले बनी अंतिम हरी कैंडल में बड़े विक्रेताओं के बकाया ऑर्डर रहते हैं।' },
      { id:'liq_bsl_ssl', cat:'ob_liq', bias:'dual', svg:'liq_hunt', name:'बाय-साइड (BSL) व सेल-साइड (SSL) लिक्विडिटी', entry:'समान हाई/लो के बाहर एसएल स्वीप होते ही वापसी कैंडल पर एंट्री', sl:'स्वीप बिंदु के ठीक बाहर', tp:'विपरीत लिक्विडिटी पूल तक', psy:'बाज़ार हमेशा वहाँ जाता है जहाँ सबसे ज़्यादा स्टॉप-लॉस और लिक्विडेशन रखे हों।' },

      /* 5. OPERATOR TRAP & PRE-MOMENTUM ENTRY */
      { id:'op_pre_mom', cat:'operator', bias:'dual', svg:'liq_hunt', name:'ऑपरेटर के साथ मोमेंटम से पहले एंट्री (एसएल हंटिंग)', entry:'कैंडल बंद होने से पहले ही लंबी स्वीप पूंछ + वॉल्यूम उछाल + सुपरट्रेंड पुष्टि पर गाड़ी में बैठना', sl:'स्वीप विक के ठीक बाहर छोटा सुरक्षित एसएल', tp:'250% त्वरित लक्ष्य या 210% ट्रेलिंग एसएल लॉक', psy:'जब रिटेल डरकर एसएल कटवा रहा होता है, ठीक उसी सेकंड ऑपरेटर असली बड़ा कैंडल शुरू करता है।' },

      /* 6. OPTION CHAIN SL-HUNTING & FAST TP */
      { id:'opt_hunt_rule', cat:'opt_hunt', bias:'dual', svg:'opt_sl_hunt', name:'ऑप्शन चेन एसएल-हंटिंग व सबसे तेज़ टीपी स्ट्राइक चुनाव', entry:'जिस स्ट्राइक पर सबसे बड़ा कॉल या पुट ओआई है, कीमत उसे तोड़ते ही उसी दिशा का एटीएम/1-आईटीएम ऑप्शन खरीदना', sl:'टूटे हुए ओआई स्ट्राइक के अंदर वापस आने पर', tp:'शॉर्ट-कवरिंग विस्फोट में 200% से 250% त्वरित टीपी', psy:'सबसे बड़े ओआई स्ट्राइक पर ऑप्शन विक्रेताओं के करोड़ों के एसएल लगे होते हैं — वह स्तर टूटते ही प्रीमियम रॉकेट की तरह भागता है।' }
    ];

    /* ================= 7-TIMEFRAME REAL-TIME BRAIN SCANNER (1d, 12h, 4h, 1h, 30m, 15m, 5m) ================= */
    function v59CalcEma(arr, p) {
      if (!arr || !arr.length) return 0;
      var k = 2 / (p + 1), e = arr[0].close;
      for (var i = 1; i < arr.length; i++) e = arr[i].close * k + e * (1 - k);
      return e;
    }

    function v59CalcStDir(arr, period, mult) {
      var n = arr ? arr.length : 0;
      if (n < 12) return 0;
      var p = Math.min(period || 10, n - 2), m = mult || 2;
      var atr = 0, upper = 0, lower = 0, dir = 1;
      for (var i = 1; i < n; i++) {
        var c = arr[i], prev = arr[i - 1];
        var tr = Math.max(c.high - c.low, Math.abs(c.high - prev.close), Math.abs(c.low - prev.close));
        atr = (i <= p) ? ((atr * (i - 1) + tr) / i) : ((atr * (p - 1) + tr) / p);
        var hl2 = (c.high + c.low) * 0.5;
        var bu = hl2 + m * atr, bl = hl2 - m * atr;
        if (i === 1) { upper = bu; lower = bl; }
        else {
          upper = (bu < upper || prev.close > upper) ? bu : upper;
          lower = (bl > lower || prev.close < lower) ? bl : lower;
        }
        if (dir === 1 && c.close < lower) dir = -1;
        else if (dir === -1 && c.close > upper) dir = 1;
      }
      return dir;
    }

    function v59AnalyzeSingleTf(arr) {
      if (!arr || arr.length < 10) return { dir: 'sw', stDir: 0, label: 'जांच', close: 0 };
      var last = arr[arr.length - 1];
      var e9 = v59CalcEma(arr.slice(-30), 9);
      var e21 = v59CalcEma(arr.slice(-50), 21);
      var stDir = v59CalcStDir(arr.slice(-60), 10, 2);
      var gapPct = Math.abs(e9 - e21) / Math.max(1e-6, last.close) * 100;
      var dir = 'sw', label = 'रेंज';
      if (stDir === 1 && last.close >= e21 && gapPct > 0.04) { dir = 'up'; label = 'तेज़ी'; }
      else if (stDir === -1 && last.close <= e21 && gapPct > 0.04) { dir = 'dn'; label = 'मंदी'; }
      else if (stDir === 1) { dir = 'up'; label = 'हल्की तेज़ी'; }
      else if (stDir === -1) { dir = 'dn'; label = 'हल्की मंदी'; }
      return { dir: dir, stDir: stDir, label: label, close: last.close };
    }

    window.v59Refresh7TfBrain = function(force) {
      return;
      if (v59Runtime.mtfBusy) return;
      var now = Date.now();
      if (!force && (now - v59Runtime.lastMtfTs) < 45000 && Object.keys(v59Runtime.mtf7).length >= 5) return;
      v59Runtime.mtfBusy = true;
      v59Runtime.lastMtfTs = now;
      var sym = (currentSym && SYMBOLS[currentSym]) ? currentSym : 'BTCUSD';
      var endSec = Math.floor(now / 1000);
      var tasks = V59_MTF_LIST.map(function(tf) {
        var bars = 48;
        var stSec = endSec - tf.sec * bars;
        var url = 'https://api.india.delta.exchange/v2/history/candles?symbol=' + encodeURIComponent(sym) + '&resolution=' + encodeURIComponent(tf.id) + '&start=' + stSec + '&end=' + endSec;
        return fetch(url).then(function(r) { return r.json(); }).then(function(j) {
          var rows = (j && Array.isArray(j.result)) ? j.result : [];
          if (rows.length >= 10) {
            rows.sort(function(a, b) { return Number(a.time) - Number(b.time); });
            var clean = rows.map(function(x) {
              return { time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) };
            });
            v59Runtime.mtf7[tf.id] = v59AnalyzeSingleTf(clean);
          }
        }).catch(function() {});
      });
      Promise.all(tasks).then(function() {
        v59Runtime.mtfBusy = false;
        if (autoTradeOpen) renderAutoTradePanel();
      }).catch(function() { v59Runtime.mtfBusy = false; });
    };

    /* ================= LIVE DELTA OPTION CHAIN SL-HUNTING & FAST-TP SELECTOR ================= */
    window.v59ScanOptionChainSlHunt = function(force) {
      return;
      if (v59Runtime.optHuntBusy) return;
      var now = Date.now();
      if (!force && (now - v59Runtime.lastOptHuntTs) < 25000 && v59Runtime.optHunt.fastTpPicks.length) return;
      v59Runtime.optHuntBusy = true;
      v59Runtime.lastOptHuntTs = now;
      var coin = (currentSym === 'ETHUSD' || opt2pctCfg.coin === 'ETH') ? 'ETH' : 'BTC';
      var spot = Number((SYMBOLS[coin + 'USD'] && SYMBOLS[coin + 'USD'].price) || 0);
      var url = 'https://api.india.delta.exchange/v2/tickers?contract_types=call_options,put_options&underlying_asset_symbols=' + coin;

      fetch(url).then(function(r) { return r.json(); }).then(function(j) {
        v59Runtime.optHuntBusy = false;
        var list = (j && Array.isArray(j.result)) ? j.result : [];
        var maxCOi = 0, maxCStrk = 0, maxPOi = 0, maxPStrk = 0;
        var candidates = [];

        for (var i = 0; i < list.length; i++) {
          var it = list[i];
          var sym = String(it.symbol || '');
          var isCall = sym.indexOf('C-') === 0 || String(it.contract_type || '').indexOf('call') !== -1;
          var isPut = sym.indexOf('P-') === 0 || String(it.contract_type || '').indexOf('put') !== -1;
          if (!isCall && !isPut) continue;
          var strike = Number(it.strike_price || 0);
          if (!strike) {
            var sp = sym.split('-');
            if (sp.length >= 3) strike = Number(sp[2]) || 0;
          }
          var mark = Number(it.mark_price || it.close || 0);
          var oiVal = Number(it.oi_value_usd || it.oi_value || 0);
          if (!oiVal && it.oi && spot) oiVal = Number(it.oi) * spot * (coin === 'BTC' ? 0.001 : 0.01);
          var vol = Number(it.volume || 0);
          var chg = Number(it.price_change_percent_24h || 0);
          if (isCall && oiVal > maxCOi) { maxCOi = oiVal; maxCStrk = strike; }
          if (isPut && oiVal > maxPOi) { maxPOi = oiVal; maxPStrk = strike; }

          if (mark >= 0.8 && mark < 95 && strike > 0 && spot > 0) {
            var lotUsd = mark * (coin === 'BTC' ? 0.001 : 0.01);
            var lotInr = lotUsd * (Number(USD_INR) || 85);
            var distPct = Math.abs(strike - spot) / spot * 100;
            /* Fast-TP Score favors liquid near-ATM strikes affordable even on ₹100 test fund */
            var fastScore = Math.max(0, 50 - distPct * 12) + Math.min(35, Math.log10(vol + 10) * 10) + (lotInr <= 100 ? 15 : 5);
            candidates.push({
              symbol: sym,
              side: isCall ? 'call' : 'put',
              strike: strike,
              mark: mark,
              lotInr: lotInr,
              oiUsd: oiVal,
              vol: vol,
              chg: chg,
              fastScore: Math.round(fastScore)
            });
          }
        }

        candidates.sort(function(a, b) { return b.fastScore - a.fastScore; });
        var topCalls = candidates.filter(function(x) { return x.side === 'call'; }).slice(0, 2);
        var topPuts = candidates.filter(function(x) { return x.side === 'put'; }).slice(0, 2);
        var picks = topCalls.concat(topPuts);

        var huntDir = 'neutral';
        var huntText = 'कॉल एसएल दीवार: $' + Math.round(maxCStrk) + ' · पुट एसएल दीवार: $' + Math.round(maxPStrk);
        if (spot > 0 && maxCStrk > 0 && spot >= maxCStrk * 0.996) {
          huntDir = 'bull';
          huntText = '🔥 कॉल विक्रेताओं का एसएल हंट शुरू ($' + Math.round(maxCStrk) + ' के ऊपर शॉर्ट-कवरिंग → कॉल तेज़ TP!)';
        } else if (spot > 0 && maxPStrk > 0 && spot <= maxPStrk * 1.004) {
          huntDir = 'bear';
          huntText = '🔥 पुट विक्रेताओं का एसएल हंट शुरू ($' + Math.round(maxPStrk) + ' के नीचे पैनिक बिक्री → पुट तेज़ TP!)';
        }

        v59Runtime.optHunt = {
          coin: coin,
          spot: spot,
          maxCallOiStrike: maxCStrk,
          maxCallOiUsd: maxCOi,
          maxPutOiStrike: maxPStrk,
          maxPutOiUsd: maxPOi,
          huntDir: huntDir,
          huntText: huntText,
          fastTpPicks: picks
        };
        if (autoTradeOpen) renderAutoTradePanel();
      }).catch(function() {
        v59Runtime.optHuntBusy = false;
      });
    };

    /* ================= DEEP LIVE MARKET ANALYZER (PATTERNS + OB + LIQUIDITY + OPERATOR TRAP + SIDEWAYS) ================= */
    var v60BrainCacheKey = '';
    var v60BrainCacheTs = 0;
    function v59EvaluateChartBrain(barArr) {
      var arr = barArr || candles || [];
      var n = arr.length;
      if (n < 22) return v59Runtime.liveState;

      var last = arr[n - 1], prev = arr[n - 2], p2 = arr[n - 3];
      var _cKey = (currentSym || '') + '|' + (currentTf || '') + '|' + n + '|' + last.time + '|' + last.close;
      var _nowMs = Date.now();
      if (_cKey === v60BrainCacheKey && (_nowMs - v60BrainCacheTs) < 600) {
        return v59Runtime.liveState;
      }
      v60BrainCacheKey = _cKey;
      v60BrainCacheTs = _nowMs;
      var slice20 = arr.slice(n - 20);
      var slice6 = arr.slice(n - 6);

      /* 1. Volume & Buyer/Seller Dominance Psychology */
      var avgVol = 0, buyForce = 0, sellForce = 0;
      for (var i = 0; i < slice20.length; i++) {
        var b = slice20[i];
        var rng = Math.max(1e-6, b.high - b.low);
        var vol = Math.max(1, Number(b.volume) || 1);
        avgVol += vol;
        var bRatio = (b.close - b.low) / rng;
        buyForce += vol * bRatio;
        sellForce += vol * (1 - bRatio);
      }
      avgVol /= slice20.length;
      var buyerPct = Math.round((buyForce / Math.max(1, buyForce + sellForce)) * 100);
      var sellerPct = 100 - buyerPct;

      /* 2. Advance Sideways Detector (4-Factor Score 0..100) */
      var swScore = 0, swReasons = [];
      var hi6 = -Infinity, lo6 = Infinity, avgBody6 = 0, avgRng20 = 0;
      for (var k = 0; k < slice6.length; k++) {
        if (slice6[k].high > hi6) hi6 = slice6[k].high;
        if (slice6[k].low < lo6) lo6 = slice6[k].low;
        avgBody6 += Math.abs(slice6[k].close - slice6[k].open);
      }
      avgBody6 /= slice6.length;
      for (var j = 0; j < slice20.length; j++) avgRng20 += (slice20[j].high - slice20[j].low);
      avgRng20 /= slice20.length;

      var boxRng = hi6 - lo6;
      if (boxRng < avgRng20 * 2.15) { swScore += 32; swReasons.push('संकुचित रेंज बॉक्स'); }
      if (avgBody6 < avgRng20 * 0.36) { swScore += 24; swReasons.push('छोटी कैंडल बॉडी व दोनों तरफ पूंछ'); }
      var curVol = Math.max(1, Number(last.volume) || 1);
      if (curVol < avgVol * 0.72) { swScore += 22; swReasons.push('वॉल्यूम औसत से कम'); }
      /* Supertrend flip count in last 10 bars */
      var stDir = v59CalcStDir(arr.slice(-50), 10, 2);
      var flips = 0;
      for (var f = Math.max(1, n - 8); f < n; f++) {
        var upC = arr[f].close >= arr[f].open;
        var upP = arr[f - 1].close >= arr[f - 1].open;
        if (upC !== upP) flips++;
      }
      if (flips >= 5) { swScore += 22; swReasons.push('बार-बार रंग पलटना (चॉपी)'); }
      swScore = Math.min(100, swScore);
      var isSideways = swScore >= (Number(v59Cfg.sidewaysThreshold) || 65);

      /* 3. Candlestick Pattern + Wick Psychology */
      var cPat = null;
      var lRng = Math.max(1e-6, last.high - last.low);
      var lBody = Math.abs(last.close - last.open);
      var uWick = last.high - Math.max(last.open, last.close);
      var lWick = Math.min(last.open, last.close) - last.low;
      var pBody = Math.abs(prev.close - prev.open);

      if (lWick >= lBody * 2.1 && uWick <= lRng * 0.25 && last.close >= prev.low) {
        cPat = { name: 'हैमर (ऑपरेटर खरीद अस्वीकृति)', dir: 'bull', sl: last.low, tp: last.close + lRng * 3 };
      } else if (uWick >= lBody * 2.1 && lWick <= lRng * 0.25 && last.close <= prev.high) {
        cPat = { name: 'शूटिंग स्टार (ऊपरी अस्वीकृति)', dir: 'bear', sl: last.high, tp: last.close - lRng * 3 };
      } else if (last.close > last.open && prev.close < prev.open && last.close >= prev.open && last.open <= prev.close && lBody > pBody * 1.1) {
        cPat = { name: 'बुलिश एंगल्फिंग (शक्तिशाली खरीद)', dir: 'bull', sl: Math.min(last.low, prev.low), tp: last.close + lBody * 3 };
      } else if (last.close < last.open && prev.close > prev.open && last.close <= prev.open && last.open >= prev.close && lBody > pBody * 1.1) {
        cPat = { name: 'बियरिश एंगल्फिंग (शक्तिशाली बिक्री)', dir: 'bear', sl: Math.max(last.high, prev.high), tp: last.close - lBody * 3 };
      } else if (lBody >= lRng * 0.78 && curVol >= avgVol * 1.25) {
        cPat = { name: (last.close > last.open ? 'बुलिश मारुबोज़ू मोमेंटम' : 'बियरिश मारुबोज़ू मोमेंटम'), dir: (last.close > last.open ? 'bull' : 'bear'), sl: (last.close > last.open ? last.low : last.high), tp: (last.close > last.open ? last.close + lBody * 2.5 : last.close - lBody * 2.5) };
      }

      /* 4. Order Blocks (Institutional Last Opposite Candle before Impulsive Move) & Liquidity Pools (BSL / SSL) */
      var bullOb = null, bearOb = null;
      var winOb = arr.slice(Math.max(0, n - 45), n - 2);
      for (var oi = winOb.length - 2; oi >= 1; oi--) {
        var obC = winOb[oi], impC = winOb[oi + 1];
        var impMove = Math.abs(impC.close - impC.open);
        if (!bullOb && obC.close < obC.open && impC.close > impC.open && impMove > avgRng20 * 1.15 && last.close >= obC.low) {
          bullOb = { time: obC.time, high: obC.high, low: obC.low };
        }
        if (!bearOb && obC.close > obC.open && impC.close < impC.open && impMove > avgRng20 * 1.15 && last.close <= obC.high) {
          bearOb = { time: obC.time, high: obC.high, low: obC.low };
        }
        if (bullOb && bearOb) break;
      }

      var bsl = -Infinity, ssl = Infinity, bslT = arr[n - 20].time, sslT = arr[n - 20].time;
      for (var li = n - 20; li < n - 1; li++) {
        if (arr[li].high > bsl) { bsl = arr[li].high; bslT = arr[li].time; }
        if (arr[li].low < ssl)  { ssl = arr[li].low;  sslT = arr[li].time; }
      }

      /* 5. Operator SL-Hunting Trap Detection (Pre-Momentum Early Entry!) */
      var opTrap = null;
      if (last.low < ssl && last.close > ssl && lWick > lBody * 0.9) {
        opTrap = { dir: 'bull', name: '⚡ ऑपरेटर SSL स्वीप → मोमेंटम से पहले खरीद!', sweepPx: last.low, time: last.time, sl: last.low, tp: bsl };
      } else if (last.high > bsl && last.close < bsl && uWick > lBody * 0.9) {
        opTrap = { dir: 'bear', name: '⚡ ऑपरेटर BSL स्वीप → मोमेंटम से पहले बिक्री!', sweepPx: last.high, time: last.time, sl: last.high, tp: ssl };
      }

      /* 6. Chart Pattern Recognition (Double Top/Bottom, Flag, Triangle, Box Breakout) */
      var chartPat = null;
      var seg = arr.slice(Math.max(0, n - 36));
      var peaks = [], troughs = [];
      for (var si = 2; si < seg.length - 2; si++) {
        if (seg[si].high >= seg[si - 1].high && seg[si].high >= seg[si + 1].high && seg[si].high >= seg[si - 2].high && seg[si].high >= seg[si + 2].high) peaks.push(seg[si]);
        if (seg[si].low <= seg[si - 1].low && seg[si].low <= seg[si + 1].low && seg[si].low <= seg[si - 2].low && seg[si].low <= seg[si + 2].low) troughs.push(seg[si]);
      }
      if (peaks.length >= 2) {
        var pk1 = peaks[peaks.length - 2], pk2 = peaks[peaks.length - 1];
        var pkDiff = Math.abs(pk1.high - pk2.high) / Math.max(1e-6, pk1.high);
        if (pkDiff < 0.0045 && last.close < pk2.high - avgRng20 * 0.7) {
          chartPat = { name: 'डबल टॉप (M) ब्रेकआउट', dir: 'bear', entry: last.close, sl: Math.max(pk1.high, pk2.high), tp: last.close - (Math.max(pk1.high, pk2.high) - last.close) * 2.2 };
        }
      }
      if (!chartPat && troughs.length >= 2) {
        var tr1 = troughs[troughs.length - 2], tr2 = troughs[troughs.length - 1];
        var trDiff = Math.abs(tr1.low - tr2.low) / Math.max(1e-6, tr1.low);
        if (trDiff < 0.0045 && last.close > tr2.low + avgRng20 * 0.7) {
          chartPat = { name: 'डबल बॉटम (W) ब्रेकआउट', dir: 'bull', entry: last.close, sl: Math.min(tr1.low, tr2.low), tp: last.close + (last.close - Math.min(tr1.low, tr2.low)) * 2.2 };
        }
      }
      if (!chartPat && !isSideways && last.close > hi6 && curVol > avgVol * 1.1) {
        chartPat = { name: 'बुलिश रेंज बॉक्स ब्रेकआउट', dir: 'bull', entry: last.close, sl: lo6, tp: last.close + Math.max(avgRng20 * 2.5, boxRng * 2) };
      } else if (!chartPat && !isSideways && last.close < lo6 && curVol > avgVol * 1.1) {
        chartPat = { name: 'बियरिश रेंज बॉक्स ब्रेकडाउन', dir: 'bear', entry: last.close, sl: hi6, tp: last.close - Math.max(avgRng20 * 2.5, boxRng * 2) };
      }

      /* 7. Final Multi-Factor Verdict (Respecting Sideways Gate & 7-TF Bias) */
      var mtfUp = 0, mtfDn = 0;
      V59_MTF_LIST.forEach(function(tf) {
        var st = v59Runtime.mtf7[tf.id];
        if (st) { if (st.dir === 'up') mtfUp++; else if (st.dir === 'dn') mtfDn++; }
      });

      var verdictDir = 'wait';
      var verdictText = 'स्पष्ट मोमेंटम व पैटर्न पुष्टि की प्रतीक्षा';
      if (isSideways) {
        verdictDir = 'sideways';
        verdictText = '⛔ साइडवेज़ बाज़ार (' + swScore + '%) — नई एंट्री बंद, अटके ट्रेड ऑटो-कट मोड में';
      } else if (opTrap) {
        verdictDir = opTrap.dir;
        verdictText = opTrap.name + ' (सुपरट्रेंड ' + (stDir === 1 ? 'तेज़ी' : 'मंदी') + ')';
      } else if (chartPat && ((chartPat.dir === 'bull' && stDir === 1) || (chartPat.dir === 'bear' && stDir === -1))) {
        verdictDir = chartPat.dir;
        verdictText = '✓ ' + chartPat.name + ' + सुपरट्रेंड पुष्टि (7-TF: ' + mtfUp + ' तेज़ी / ' + mtfDn + ' मंदी)';
      } else if (cPat && ((cPat.dir === 'bull' && stDir === 1 && buyerPct >= 56) || (cPat.dir === 'bear' && stDir === -1 && sellerPct >= 56))) {
        verdictDir = cPat.dir;
        verdictText = '✓ ' + cPat.name + ' + खरीदार ' + buyerPct + '% / विक्रेता ' + sellerPct + '%';
      }

      v59Runtime.liveState = {
        sidewaysScore: swScore,
        isSideways: isSideways,
        sidewaysReasons: swReasons,
        sidewaysBox: isSideways ? { t1: slice6[0].time, t2: last.time, high: hi6, low: lo6 } : null,
        chartPattern: chartPat,
        candlePattern: cPat,
        bullOb: bullOb,
        bearOb: bearOb,
        bsl: { price: bsl, time: bslT },
        ssl: { price: ssl, time: sslT },
        operatorTrap: opTrap,
        buyerPct: buyerPct,
        sellerPct: sellerPct,
        stDir: stDir,
        verdictDir: verdictDir,
        verdictText: verdictText,
        lastCutReason: v59Runtime.liveState.lastCutReason || ''
      };
      return v59Runtime.liveState;
    }

    /* ================= ₹100 -> ₹300 BANK COMPOUNDING (1-SLOT / 1-TRADE) & ₹2,000 FUTURES GATE ================= */
    /* Exact Delta Exchange India Options Fee + 18% GST & Calculator Lot/Margin Engine */
    window.v60CalcExactOptionOrder = function(coin, spotUsd, premUsd, allocBudgetInr) {
      var usdRate = Number(USD_INR) || 85;
      var cSize = (coin === 'ETH') ? 0.01 : 0.001; /* BTC: 1,000 lots/BTC | ETH: 100 lots/ETH */
      var premInrPerLot = Math.max(0.0001, Number(premUsd || 0) * cSize * usdRate);
      var notionalInrPerLot = Math.max(0, Number(spotUsd || 0) * cSize * usdRate);
      /* Delta India Options Fee: 0.01% of Notional per leg, strictly capped at 3.5% of Option Premium per leg */
      var rawLegFee = notionalInrPerLot * 0.0001;
      var capLegFee = premInrPerLot * 0.035;
      var legFee = (capLegFee > 0) ? Math.min(rawLegFee, capLegFee) : rawLegFee;
      var roundTripFeeNoGst = legFee * 2.0;
      var gst18PerLot = roundTripFeeNoGst * 0.18;
      var totalFeeGstPerLot = roundTripFeeNoGst + gst18PerLot;
      var effectiveCostPerLot = premInrPerLot + totalFeeGstPerLot;
      var safeBudget = Math.max(0, Number(allocBudgetInr || 0));
      var lots = (effectiveCostPerLot > 0) ? Math.floor(safeBudget / effectiveCostPerLot) : 0;
      var reqMarginInr = lots * premInrPerLot;
      var totalFeesInr = lots * totalFeeGstPerLot;
      return {
        coin: coin,
        lots: lots,
        premInrPerLot: premInrPerLot,
        reqMarginInr: reqMarginInr,
        feeGstInr: totalFeesInr,
        totalUsedInr: reqMarginInr + totalFeesInr,
        capApplied: rawLegFee > capLegFee
      };
    };

    window.v60GetOptCalcLabel = function() {
      var c = v59GetCapitalStatus();
      return 'खाता ₹' + Math.round(c.totalCapInr).toLocaleString('en-IN') + ' · 2% स्लॉट ₹' + c.optRisk2PctInr.toFixed(1);
    };

    function v59GetCapitalStatus() {
      /* Dynamic Live Account Fund (Real Delta Wallet if connected, else Live Demo Wallet — NEVER hardcoded ₹100!) */
      var cap = 0;
      try {
        if (typeof getTotalCapitalInr === 'function') {
          cap = Number(getTotalCapitalInr() || 0);
        }
      } catch (e) {}
      if (!isFinite(cap) || cap <= 0) cap = Number(v59Cfg.testCapitalInr || 500);

      var futuresAllowed = cap > (Number(v59Cfg.futuresMinCapInr) || 2000);
      var optRisk2PctInr = Number((cap * 0.02).toFixed(2));
      var carryNetProfit = (typeof opt2pctCfg !== 'undefined' && isFinite(opt2pctCfg.prevNetProfitInr)) ? Math.max(0, Number(opt2pctCfg.prevNetProfitInr)) : 0;
      var activeOptBudgetInr = Number((optRisk2PctInr + carryNetProfit).toFixed(2));
      var pct = (v59Cfg.fundUseMode === '25pct') ? 0.25 : 1.0;
      var bc = v59Cfg.bankComp;
      var nextSlotInr = futuresAllowed
        ? ((bc.remainingSlotsQueue && bc.remainingSlotsQueue.length) ? Number(bc.remainingSlotsQueue[0]) : Math.max(10, Math.round(cap * pct)))
        : activeOptBudgetInr;
      return {
        totalCapInr: cap,
        optRisk2PctInr: optRisk2PctInr,
        activeOptBudgetInr: activeOptBudgetInr,
        futuresAllowed: futuresAllowed,
        activeMarketLabel: futuresAllowed
          ? ('ऑप्शंस (5m · 2%+कम्पाउंड) + फ्यूचर्स (1h · 25x)')
          : ('केवल ऑप्शंस (5m · खाता 2% = ₹' + optRisk2PctInr.toFixed(1) + ') · फ्यूचर्स ₹2,000+ पर'),
        maxLev: Math.min(25, Number(v59Cfg.maxLeverage) || 25),
        nextSlotInr: nextSlotInr,
        bankLockedInr: Number(bc.bankLockedInr || 0),
        queuedSlots: bc.remainingSlotsQueue || []
      };
    }

    function v59Apply3PartCompounding(slotUsedInr, netPnlInr) {
      var bc = v59Cfg.bankComp;
      var endAmt = Math.max(0, slotUsedInr + netPnlInr);
      if (bc.remainingSlotsQueue && bc.remainingSlotsQueue.length) bc.remainingSlotsQueue.shift();
      /* Exact ₹100 -> ₹300 (200% net profit) rule: ₹100 locked in Bank, ₹200 split into 2 separate 1-trade slots */
      if (endAmt >= slotUsedInr * 2.95) {
        var toBank = Math.round(slotUsedInr);
        var remTrade = Math.round(endAmt - toBank);
        var halfSlot = Math.max(50, Math.round(remTrade / 2));
        bc.bankLockedInr = Number((Number(bc.bankLockedInr || 0) + toBank).toFixed(2));
        bc.remainingSlotsQueue.push(halfSlot, remTrade - halfSlot);
        bc.cyclesCompleted = (bc.cyclesCompleted || 0) + 1;
        saveV59Cfg();
        return '🏦 200% चक्र पूरा: ₹' + toBank + ' बैंक में सुरक्षित · शेष ₹' + remTrade + ' को 2 अलग ट्रेड स्लॉट (₹' + halfSlot + ' प्रति ट्रेड) में बाँटा गया';
      } else if (netPnlInr > 0) {
        bc.activeBalanceInr = Math.round(endAmt);
      } else {
        bc.activeBalanceInr = Number(v59Cfg.testCapitalInr || 100);
      }
      saveV59Cfg();
      return '';
    }

    /* ================= SIDEWAYS AUTO-CUT MONITOR (LIVE + REPLAY + 5:15 PM EXPIRY GUARD) ================= */
    function v59CheckExpiryWindow() {
      var ist = new Date(Date.now() + 19800000);
      var mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
      /* 5:15 PM = 1035 min, 5:30 PM = 1050 min */
      return {
        blockNewOpt: (mins >= 1035 && mins <= 1052),
        forceExitOpt: (mins >= 1042 && mins <= 1050)
      };
    }

    function v59RunLiveSafetyAndSidewaysGuard() {
      return;
      var st = v59EvaluateChartBrain(candles);
      var exp = v59CheckExpiryWindow();

      /* 1. Sideways Auto-Cut for Active Manual/Auto Options Trades */
      if (v59Cfg.sidewaysAutoCut && st.isSideways && opt2pctLive && opt2pctLive.openTrades && opt2pctLive.openTrades.length) {
        for (var i = opt2pctLive.openTrades.length - 1; i >= 0; i--) {
          var tr = opt2pctLive.openTrades[i];
          var ageSec = (Date.now() - (tr.openedAt || Date.now())) / 1000;
          if (ageSec >= 120) {
            v59Runtime.liveState.lastCutReason = 'साइडवेज़ बाज़ार (' + st.sidewaysScore + '%) के कारण ' + tr.symbol + ' ऑटो-कट किया गया';
            if (typeof window.closeOpt2PctTradeV55 === 'function') window.closeOpt2PctTradeV55(tr.id, 'साइडवेज़ ऑटो-कट');
          }
        }
      }

      /* 2. 5:22 PM IST Expiry Force Exit for Options */
      if (exp.forceExitOpt && opt2pctLive && opt2pctLive.openTrades && opt2pctLive.openTrades.length) {
        for (var j = opt2pctLive.openTrades.length - 1; j >= 0; j--) {
          if (typeof window.closeOpt2PctTradeV55 === 'function') window.closeOpt2PctTradeV55(opt2pctLive.openTrades[j].id, '5:30 एक्सपायरी सुरक्षा एग्जिट');
        }
      }
    }

    /* ================= REPLAY MODE INTEGRATED v59 FUTURES ENGINE (25x MAX + SIDEWAYS AUTO-CUT + 1-SLOT BANK) ================= */
    window.onV59ReplayTick = function(curBar, isCandleClose) {
      return; /* v62: रीप्ले रणनीति हटाई गई */
      if (!replayState || !replayState.active || !rplBot || !rplBot.enabled) return;
      var st = v59EvaluateChartBrain(candles);
      var bc = v59Cfg.bankComp;
      var pos = bc.replayPos;

      if (pos) {
        var diffPct = (pos.dir === 'bull')
          ? ((curBar.close - pos.entry) / Math.max(1e-6, pos.entry))
          : ((pos.entry - curBar.close) / Math.max(1e-6, pos.entry));
        var lev = Math.min(25, Number(v59Cfg.maxLeverage) || 25);
        var roiPct = diffPct * lev * 100;
        var pnlInr = (pos.slotInr * roiPct) / 100;
        var exitReason = '';

        if (v59Cfg.sidewaysAutoCut && st.isSideways && pos.barsHeld >= 3 && roiPct < 60) {
          exitReason = 'साइडवेज़ ऑटो-कट (' + st.sidewaysScore + '%)';
        } else if (roiPct >= 200) {
          exitReason = '200% लक्ष्य (बैंक कंपाउंडिंग)';
        } else if (roiPct <= -95 || (pos.dir === 'bull' && curBar.low <= pos.sl) || (pos.dir === 'bear' && curBar.high >= pos.sl)) {
          exitReason = 'स्टॉप-लॉस हिट';
        } else if (isCandleClose && ((pos.dir === 'bull' && st.stDir === -1) || (pos.dir === 'bear' && st.stDir === 1))) {
          exitReason = 'सुपरट्रेंड रिवर्सल कट';
        }

        if (isCandleClose) pos.barsHeld = (pos.barsHeld || 0) + 1;

        if (exitReason) {
          var msgBank = v59Apply3PartCompounding(pos.slotInr, pnlInr);
          bc.replayTrades.unshift({
            dir: pos.dir,
            reason: pos.setupName,
            exitReason: exitReason,
            entry: pos.entry,
            exit: curBar.close,
            pnlInr: Math.round(pnlInr),
            roiPct: Math.round(roiPct),
            bankNote: msgBank
          });
          bc.replayPos = null;
          saveV59Cfg();
        }
      } else if (isCandleClose && !st.isSideways && (st.verdictDir === 'bull' || st.verdictDir === 'bear')) {
        var capInfo = v59GetCapitalStatus();
        var slDist = Math.max(curBar.close * 0.008, Math.abs(curBar.high - curBar.low) * 1.4);
        var entry = curBar.close;
        var sl = (st.verdictDir === 'bull') ? (entry - slDist) : (entry + slDist);
        var tp = (st.verdictDir === 'bull') ? (entry + slDist * 3) : (entry - slDist * 3);
        bc.replayPos = {
          dir: st.verdictDir,
          setupName: st.verdictText,
          entry: entry,
          sl: sl,
          tp: tp,
          slotInr: capInfo.nextSlotInr,
          lev: capInfo.maxLev,
          barsHeld: 0
        };
        saveV59Cfg();
      }
    };

    /* ================= LIVE CHART AUTO-OVERLAY (PATTERNS, ORDER BLOCKS, LIQUIDITY, OPERATOR TRAP & SIDEWAYS BOX) ================= */
    window.drawV59BrainOverlay = function(ctx, b) {
      return; /* v62: चार्ट से सभी पुराने ऑटो-पैटर्न, OB, लिक्विडिटी व साइडवेज़ बॉक्स हटाए गए */
      if (!v59Cfg.enabledOverlay || !candles || candles.length < 22) return;
      var st = v59EvaluateChartBrain(candles);
      if (!st) return;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, b.plotW, b.plotH);
      ctx.clip();

      /* 1. Bullish Order Block Zone (Green translucent box) */
      if (st.bullOb) {
        var obX = timeToX(st.bullOb.time);
        var obY1 = priceToY(st.bullOb.high), obY2 = priceToY(st.bullOb.low);
        if (obX !== null && obY1 !== null && obY2 !== null) {
          var topY = Math.min(obY1, obY2), hBox = Math.max(6, Math.abs(obY2 - obY1));
          ctx.fillStyle = 'rgba(0, 255, 170, 0.12)';
          ctx.strokeStyle = 'rgba(0, 255, 170, 0.65)';
          ctx.lineWidth = 1;
          ctx.fillRect(obX, topY, Math.max(30, b.plotW - obX), hBox);
          ctx.strokeRect(obX, topY, Math.max(30, b.plotW - obX), hBox);
          ctx.fillStyle = '#00FFAA';
          ctx.font = '900 8.5px sans-serif';
          ctx.fillText('बुलिश OB', Math.min(b.plotW - 58, obX + 4), topY + 10);
        }
      }

      /* 2. Bearish Order Block Zone (Red translucent box) */
      if (st.bearOb) {
        var bObX = timeToX(st.bearOb.time);
        var bObY1 = priceToY(st.bearOb.high), bObY2 = priceToY(st.bearOb.low);
        if (bObX !== null && bObY1 !== null && bObY2 !== null) {
          var bTopY = Math.min(bObY1, bObY2), bHBox = Math.max(6, Math.abs(bObY2 - bObY1));
          ctx.fillStyle = 'rgba(255, 51, 85, 0.13)';
          ctx.strokeStyle = 'rgba(255, 51, 85, 0.68)';
          ctx.lineWidth = 1;
          ctx.fillRect(bObX, bTopY, Math.max(30, b.plotW - bObX), bHBox);
          ctx.strokeRect(bObX, bTopY, Math.max(30, b.plotW - bObX), bHBox);
          ctx.fillStyle = '#FF4D6A';
          ctx.font = '900 8.5px sans-serif';
          ctx.fillText('बियरिश OB', Math.min(b.plotW - 60, bObX + 4), bTopY + 10);
        }
      }

      /* 3. Liquidity Pools: BSL (Above) & SSL (Below) Dashed Lines */
      if (st.bsl && isFinite(st.bsl.price)) {
        var bslY = priceToY(st.bsl.price);
        var bslX = timeToX(st.bsl.time);
        if (bslY !== null && bslY > 12 && bslY < b.plotH - 12) {
          ctx.strokeStyle = 'rgba(0, 229, 255, 0.72)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(bslX !== null ? Math.max(0, bslX) : 0, bslY);
          ctx.lineTo(b.plotW, bslY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#00E5FF';
          ctx.font = '900 8.2px sans-serif';
          ctx.fillText('💧 BSL लिक्विडिटी (SL)', Math.max(10, b.plotW - 118), bslY - 3);
        }
      }
      if (st.ssl && isFinite(st.ssl.price)) {
        var sslY = priceToY(st.ssl.price);
        var sslX = timeToX(st.ssl.time);
        if (sslY !== null && sslY > 12 && sslY < b.plotH - 12) {
          ctx.strokeStyle = 'rgba(255, 224, 71, 0.72)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(sslX !== null ? Math.max(0, sslX) : 0, sslY);
          ctx.lineTo(b.plotW, sslY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#FFE047';
          ctx.font = '900 8.2px sans-serif';
          ctx.fillText('💧 SSL लिक्विडिटी (SL)', Math.max(10, b.plotW - 118), sslY + 10);
        }
      }

      /* 4. Sideways Compression Warning Box */
      if (st.sidewaysBox) {
        var sx1 = timeToX(st.sidewaysBox.t1), sx2 = timeToX(st.sidewaysBox.t2);
        var sy1 = priceToY(st.sidewaysBox.high), sy2 = priceToY(st.sidewaysBox.low);
        if (sx1 !== null && sx2 !== null && sy1 !== null && sy2 !== null) {
          ctx.fillStyle = 'rgba(255, 224, 71, 0.08)';
          ctx.strokeStyle = '#FFE047';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([5, 3]);
          ctx.fillRect(Math.min(sx1, sx2), Math.min(sy1, sy2), Math.max(24, Math.abs(sx2 - sx1) + 12), Math.max(12, Math.abs(sy2 - sy1)));
          ctx.strokeRect(Math.min(sx1, sx2), Math.min(sy1, sy2), Math.max(24, Math.abs(sx2 - sx1) + 12), Math.max(12, Math.abs(sy2 - sy1)));
          ctx.setLineDash([]);
          ctx.fillStyle = '#FFE047';
          ctx.font = '900 9px sans-serif';
          ctx.fillText('⚠ साइडवेज़ ज़ोन (' + st.sidewaysScore + '%)', Math.min(sx1, sx2) + 4, Math.min(sy1, sy2) - 4);
        }
      }

      /* 5. Operator Trap Marker */
      if (st.operatorTrap) {
        var tx = timeToX(st.operatorTrap.time);
        var ty = priceToY(st.operatorTrap.sweepPx);
        if (tx !== null && ty !== null) {
          ctx.fillStyle = '#FFE047';
          ctx.beginPath();
          ctx.arc(tx, ty, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '900 9px sans-serif';
          ctx.fillText('⚡ ऑपरेटर स्वीप', Math.max(8, tx - 38), st.operatorTrap.dir === 'bull' ? ty + 14 : ty - 8);
        }
      }

      ctx.restore();
    };

    /* ================= RENDER LIVE DASHBOARD CARD (INSIDE 'लाइव ट्रेड' TAB) ================= */
    window.renderV59LiveDashboardCard = function() {
      var st = v59EvaluateChartBrain(candles);
      var cap = v59GetCapitalStatus();
      var oh = v59Runtime.optHunt;
      var mtfHtml = V59_MTF_LIST.map(function(tf) {
        var d = v59Runtime.mtf7[tf.id] || { dir: 'sw', label: '...' };
        return '<div class="v59-mtf-pill ' + d.dir + '"><span class="v59-mtf-tf">' + tf.label + '</span><span class="v59-mtf-st">' + d.label + '</span></div>';
      }).join('');

      var swColor = st.isSideways ? '#FF3355' : (st.sidewaysScore >= 45 ? '#FFE047' : '#00FFAA');
      var pickHtml = (oh.fastTpPicks && oh.fastTpPicks.length)
        ? oh.fastTpPicks.slice(0, 2).map(function(p) {
            return '<div class="v59-opt-hunt-row">' +
              '<span style="color:' + (p.side === 'call' ? '#00FFAA' : '#FF4D6A') + ';font-weight:900;">' + p.symbol + '</span>' +
              '<span>$' + p.mark.toFixed(2) + '</span>' +
              '<span style="color:#FFE047;">₹' + (p.lotInr < 10 ? p.lotInr.toFixed(2) : Math.round(p.lotInr)) + '/लॉट (' + (window.v60CalcExactOptionOrder(oh.coin, oh.spot, p.mark, cap.activeOptBudgetInr).lots) + 'L)</span>' +
              '<span style="color:#00E5FF;text-align:right;">तेज़ TP: ' + p.fastScore + '%</span>' +
            '</div>';
          }).join('')
        : '<div style="font-size:9px;color:#94A3B8;">ताज़ा ऑप्शन चेन एसएल-हंट डेटा लोड करने के लिए स्कैन दबाएँ।</div>';

      return '<div class="at-card" style="border-color:#FFE047;">' +
        '<div class="at-card-lbl">' +
          '<span>🤖 DSMAUTOBOT मास्टर इंजन (7-TF + कैलकुलेटर · v61)</span>' +
          '<button class="v59-tog ' + (v59Cfg.enabledOverlay ? 'on' : '') + '" onclick="v59ToggleOverlay(event)">चार्ट चित्र: ' + (v59Cfg.enabledOverlay ? 'चालू' : 'बंद') + '</button>' +
        '</div>' +
        '<div class="v59-mtf7-grid">' + mtfHtml + '</div>' +
        '<div class="v59-psy-strip">' +
          '<div><strong>सक्रिय निर्णय:</strong> ' + st.verdictText + '</div>' +
          '<div style="margin-top:2px;font-size:8.8px;color:#FFE047;">' + cap.activeMarketLabel + ' · अधिकतम लेवरेज: ' + cap.maxLev + 'x · अगला स्लॉट: ₹' + cap.nextSlotInr + '</div>' +
        '</div>' +
        '<div>' +
          '<div style="display:flex;justify-content:space-between;font-size:9px;font-weight:900;margin-bottom:3px;">' +
            '<span style="color:' + swColor + ';">साइडवेज़ मीटर: ' + st.sidewaysScore + '% ' + (st.isSideways ? '(ऑटो-कट सक्रिय)' : '(ट्रेंडिंग)') + '</span>' +
            '<span style="color:#CBD5E1;">खरीदार ' + st.buyerPct + '% · विक्रेता ' + st.sellerPct + '%</span>' +
          '</div>' +
          '<div class="v59-meter-bar"><div class="v59-meter-fill" style="width:' + st.sidewaysScore + '%;background:' + swColor + ';"></div></div>' +
        '</div>' +
        '<div style="background:#04070D;border:1px solid #26324A;border-radius:7px;padding:6px;display:flex;flex-direction:column;gap:4px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;font-size:9px;font-weight:900;color:#00E5FF;">' +
            '<span>🎯 ' + oh.huntText + '</span>' +
            '<button class="v59-tog on" onclick="v59ScanAllNow(event)">↻ स्कैन</button>' +
          '</div>' +
          pickHtml +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">' +
          '<button class="at-opt-btn gold-act" onclick="setAutoTradeTab(\'patterns\',event)">📚 सभी पैटर्न चित्र व नियम खोलें</button>' +
          '<button class="at-opt-btn ' + (v59Cfg.sidewaysAutoCut ? 'active' : '') + '" onclick="v59ToggleCfg(\'sidewaysAutoCut\',event)">✂ साइडवेज़ ऑटो-कट: ' + (v59Cfg.sidewaysAutoCut ? 'चालू' : 'बंद') + '</button>' +
        '</div>' +
      '</div>';
    };

    /* ================= RENDER FULL VISUAL PATTERN ENCYCLOPEDIA TAB ('📚 पैटर्न व नियम') ================= */
    window.renderV59PatternHubHtml = function() {
      var cap = v59GetCapitalStatus();
      var oh = v59Runtime.optHunt;
      var bc = v59Cfg.bankComp;
      var cats = [
        { id: 'charts',     label: '📊 चार्ट पैटर्न (14)' },
        { id: 'candles',    label: '🕯 कैंडल मनोविज्ञान (7)' },
        { id: 'trendlines', label: '📐 ट्रेंडलाइन (2)' },
        { id: 'ob_liq',     label: '🧱 ऑर्डर ब्लॉक व लिक्विडिटी' },
        { id: 'operator',   label: '⚡ ऑपरेटर ट्रैप' },
        { id: 'opt_hunt',   label: '🎯 ऑप्शन एसएल-हंट' }
      ];

      var catBarHtml = '<div class="v59-cat-bar">' + cats.map(function(c) {
        return '<button class="v59-cat-btn ' + (v59Cfg.activeCat === c.id ? 'active' : '') + '" onclick="v59SelectCat(\'' + c.id + '\',event)">' + c.label + '</button>';
      }).join('') + '</div>';

      /* Strict Capital, Leverage, 5m/1h Timeframe & ₹100->₹300 Bank Rule Control Card */
      var rulesBoxHtml =
        '<div class="at-card" style="border-color:#00FFAA;">' +
          '<div class="at-card-lbl"><span>⚙ सख्त निष्पादन व पूंजी नियम (कैलकुलेटर + रीप्ले + लाइव)</span></div>' +
          '<div class="v59-rule-grid">' +
            '<div class="v59-rbox"><strong>ऑप्शंस टाइमफ्रेम (लॉक)</strong>केवल 5 मिनट (15m/30m/1h बंद)</div>' +
            '<div class="v59-rbox"><strong>फ्यूचर्स टाइमफ्रेम व गेट</strong>केवल 1 घंटा · ₹2,000+ पूंजी पर</div>' +
            '<div class="v59-rbox"><strong>अधिकतम लेवरेज (कठोर)</strong>25x (25%) — 1% भी अधिक नहीं</div>' +
            '<div class="v59-rbox"><strong>कंपाउंडिंग बैंक चक्र</strong>₹100→₹300 ⇒ ₹100 बैंक + ₹200 (1-1 स्लॉट)</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-top:3px;">' +
            '<div><label style="font-size:8.4px;color:#94A3B8;display:block;margin-bottom:2px;">अतिरिक्त फंड (₹)</label>' +
              '<input class="at-inp" type="number" min="50" step="50" value="' + (v59Cfg.testCapitalInr || 100) + '" onchange="v59SetTestCap(this.value)"></div>' +
            '<div><label style="font-size:8.4px;color:#94A3B8;display:block;margin-bottom:2px;">फंड उपयोग</label>' +
              '<button class="at-opt-btn active" style="width:100%;height:29px;" onclick="v59FlipFundMode(event)">' + (v59Cfg.fundUseMode === '25pct' ? '25% स्लॉट' : '100% फंड') + '</button></div>' +
            '<div><label style="font-size:8.4px;color:#94A3B8;display:block;margin-bottom:2px;">बैंक सुरक्षित</label>' +
              '<div style="height:29px;background:#04070D;border:1px solid #FFE047;border-radius:6px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:10.5px;color:#FFE047;">₹' + Math.round(cap.bankLockedInr) + '</div></div>' +
          '</div>' +
          '<div style="font-size:9px;color:#CBD5E1;display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;">' +
            '<span>कतार में बचे स्लॉट: ' + (cap.queuedSlots.length ? cap.queuedSlots.map(function(x) { return '₹' + x; }).join(' + ') : '₹' + cap.nextSlotInr + ' (सक्रिय)') + '</span>' +
            '<span>पूरे चक्र: ' + (bc.cyclesCompleted || 0) + '</span>' +
          '</div>' +
        '</div>';

      /* Live Option Chain SL-Hunt Radar Card if opt_hunt category is selected */
      var extraOptHtml = '';
      if (v59Cfg.activeCat === 'opt_hunt') {
        extraOptHtml =
          '<div class="at-card" style="border-color:#00E5FF;">' +
            '<div class="at-card-lbl"><span>🎯 लाइव ऑप्शन चेन एसएल-हंटिंग व तेज़ TP रडार (' + oh.coin + ')</span><button class="v59-tog on" onclick="v59ScanAllNow(event)">↻ ताज़ा करें</button></div>' +
            '<div style="font-size:9.8px;font-weight:900;color:#FFE047;">' + oh.huntText + '</div>' +
            '<div class="v59-rule-grid">' +
              '<div class="v59-rbox"><strong>उच्चतम कॉल OI (विक्रेता SL)</strong>$' + Math.round(oh.maxCallOiStrike || 0) + ' ($' + Math.round((oh.maxCallOiUsd || 0) / 1000) + 'K)</div>' +
              '<div class="v59-rbox"><strong>उच्चतम पुट OI (विक्रेता SL)</strong>$' + Math.round(oh.maxPutOiStrike || 0) + ' ($' + Math.round((oh.maxPutOiUsd || 0) / 1000) + 'K)</div>' +
            '</div>' +
            (oh.fastTpPicks && oh.fastTpPicks.length ? oh.fastTpPicks.map(function(p) {
              return '<div class="v59-opt-hunt-row">' +
                '<span style="color:' + (p.side === 'call' ? '#00FFAA' : '#FF4D6A') + ';font-weight:900;">' + p.symbol + '</span>' +
                '<span>मार्क $' + p.mark.toFixed(2) + '</span>' +
                '<span style="color:#FFE047;">₹' + (p.lotInr < 10 ? p.lotInr.toFixed(2) : Math.round(p.lotInr)) + ' · ' + (window.v60CalcExactOptionOrder(oh.coin, oh.spot, p.mark, cap.activeOptBudgetInr).lots) + ' लॉट (GST सहित)</span>' +
                '<span style="color:#00E5FF;text-align:right;">स्कोर ' + p.fastScore + '%</span>' +
              '</div>';
            }).join('') : '<div style="font-size:9.5px;color:#94A3B8;">स्कैन बटन दबाकर लाइव स्ट्राइक लोड करें।</div>') +
          '</div>';
      }

      var items = V59_ENCYCLOPEDIA.filter(function(p) { return p.cat === v59Cfg.activeCat; });
      var cardsHtml = items.map(function(p) {
        var isOn = !v59Cfg.disabledPatterns[p.id];
        return '<div class="v59-pat-card ' + p.bias + '">' +
          '<div class="v59-pat-hd">' +
            '<span class="v59-pat-title">' + p.name + '</span>' +
            '<button class="v59-tog ' + (isOn ? 'on' : '') + '" onclick="v59TogglePattern(\'' + p.id + '\',event)">' + (isOn ? '✓ सक्रिय' : 'बंद') + '</button>' +
          '</div>' +
          '<div class="v59-pat-svg-box">' + v59MakeSvg(p.svg) + '</div>' +
          '<div class="v59-rule-grid">' +
            '<div class="v59-rbox"><strong>एंट्री नियम</strong>' + p.entry + '</div>' +
            '<div class="v59-rbox"><strong>स्टॉप-लॉस (SL)</strong>' + p.sl + '</div>' +
          '</div>' +
          '<div class="v59-rbox" style="font-size:9.2px;"><strong>मेजर टारगेट (TP)</strong>' + p.tp + '</div>' +
          '<div class="v59-psy-strip"><strong>मनोविज्ञान व ऑपरेटर चाल:</strong> ' + p.psy + '</div>' +
        '</div>';
      }).join('');

      return rulesBoxHtml + catBarHtml + extraOptHtml + cardsHtml;
    };

    /* ================= INTERACTIVE UI HANDLERS FOR v59 ================= */
    window.v59SelectCat = function(catId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v59Cfg.activeCat = catId;
      saveV59Cfg();
      if (catId === 'opt_hunt') window.v59ScanOptionChainSlHunt(true);
      renderAutoTradePanel();
    };

    window.v59TogglePattern = function(patId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (v59Cfg.disabledPatterns[patId]) delete v59Cfg.disabledPatterns[patId];
      else v59Cfg.disabledPatterns[patId] = true;
      saveV59Cfg();
      renderAutoTradePanel();
    };

    window.v59ToggleOverlay = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v59Cfg.enabledOverlay = !v59Cfg.enabledOverlay;
      saveV59Cfg();
      renderDrawings();
      renderAutoTradePanel();
      showSmartToast(v59Cfg.enabledOverlay ? '✓ चार्ट पर ऑर्डर ब्लॉक, लिक्विडिटी व पैटर्न चालू' : 'चार्ट ऑटो-चित्र बंद');
    };

    window.v59ToggleCfg = function(key, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v59Cfg[key] = !v59Cfg[key];
      saveV59Cfg();
      renderAutoTradePanel();
    };

    window.v59SetTestCap = function(val) {
      var num = Math.max(50, Number(val) || 100);
      v59Cfg.testCapitalInr = num;
      saveV59Cfg();
      renderAutoTradePanel();
      showSmartToast(num > 2000 ? '✓ पूंजी ₹' + num + ' — फ्यूचर्स (1h) + ऑप्शंस (5m) दोनों सक्रिय' : '✓ पूंजी ₹' + num + ' — केवल ऑप्शंस (5m) सक्रिय (फ्यूचर्स ₹2,000+ पर खुलेगा)');
    };

    window.v59FlipFundMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v59Cfg.fundUseMode = (v59Cfg.fundUseMode === '25pct') ? '100pct' : '25pct';
      saveV59Cfg();
      renderAutoTradePanel();
    };

    window.v59ScanAllNow = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.v59Refresh7TfBrain(true);
      window.v59ScanOptionChainSlHunt(true);
      v59EvaluateChartBrain(candles);
      renderDrawings();
      renderAutoTradePanel();
      showSmartToast('🔄 7-टाइमफ्रेम, ऑप्शन चेन एसएल-हंट व साइडवेज़ जांच पूरी');
    };

    /* v62: सभी पुरानी रणनीति बैकग्राउंड लूप हटाई गईं · चार्ट व रीप्ले 100% हल्का और तेज़ */
    v59Cfg.enabledOverlay = false;
    v59Cfg.sidewaysAutoCut = false;
    v59Cfg.operatorPreEntry = false;
    v59Cfg.optionChainSlHunt = false;
    if (v59Cfg.bankComp) { v59Cfg.bankComp.replayPos = null; v59Cfg.bankComp.replayTrades = []; }
    if (typeof rplBot !== 'undefined' && rplBot) { rplBot.enabled = false; rplBot.openByStrat = {}; rplBot.closedTrades = []; }


    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function() { setTimeout(resize, 200); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    /* ================= GOLDEN DSM OPENING SPLASH ANIMATION ================= */
    (function bootDsmSplash() {
      setTimeout(function() {
        var sp = document.getElementById('dsmSplashScreen');
        if (sp && sp.getAttribute('data-done') !== '1') {
          sp.setAttribute('data-done', '1');
          sp.classList.add('hide');
          setTimeout(function() { if (sp && sp.parentNode) sp.style.display = 'none'; }, 340);
        }
      }, 950);
    })();


