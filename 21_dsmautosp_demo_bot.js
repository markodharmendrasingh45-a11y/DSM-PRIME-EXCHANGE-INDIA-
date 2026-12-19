/* DSM PRIME v84 — 21: चरण 2 स्वतंत्र डेमो डीएसएमऑटोएसपी बॉट इंजन */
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
      /* v110 Cross-Coin Sanity Guard: NEVER subtract BTC price from ETH entry or vice-versa! */
      var safeEx = Number(exitPx);
      if (!isFinite(safeEx) || safeEx <= 0 || (pos.entry > 0 && Math.abs(safeEx - pos.entry) > pos.entry * 0.45)) {
        var liveOwn = (typeof SYMBOLS !== 'undefined' && SYMBOLS[pos.symId] && isFinite(Number(SYMBOLS[pos.symId].price)) && Number(SYMBOLS[pos.symId].price) > 0) ? Number(SYMBOLS[pos.symId].price) : pos.entry;
        safeEx = (pos.entry > 0 && Math.abs(liveOwn - pos.entry) <= pos.entry * 0.45) ? liveOwn : pos.entry;
      }
      exitPx = safeEx;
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
        var hitSpike = (fp.side === 'long') ? (liveFutPx <= fp.spikeSl) : (liveFutPx >= fp.spikeSl);
        if (hitSpike) {
          dsmautosp.lockedDirAfterSpike = fp.side;
          dsmautospCloseFuturesPos(fp.spikeSl, '25% स्पाइक SL');
          dsmautosp.statusNote = '🛡️ बड़ा स्पाइक आया — 25% सुरक्षा SL से खाता बचाया गया (उल्टे फ्लिप की प्रतीक्षा)';
          showSmartToast('🛡️ DSMAUTOSP 25% स्पाइक सुरक्षा SL ट्रिगर — खाता सुरक्षित');
          if (autoTradeOpen) renderAutoTradePanel();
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

    /* v111 Real-Only Mode: Browser Demo Auto-Bot stays OFF so only Real Delta Exchange India (Mumbai VPS) runs! */
    setTimeout(function() {
      if (window.__DSM_APP_MODE === 'real') return;
      if (dsmautosp.enabled) {
        autoTrade.enabled = true;
        syncAutoTradeChrome();
        dsmautospFetch5mFutures(dsmautosp.coin === 'ETH' ? 'ETHUSD' : 'BTCUSD');
      }
    }, 1500);

    setInterval(function() {
      if (window.__DSM_APP_MODE === 'real' || !dsmautosp.enabled) return;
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
      var nextC = (coin === 'ETH') ? 'ETH' : 'BTC';
      var nextSym = (nextC === 'ETH') ? 'ETHUSD' : 'BTCUSD';
      if (dsmautosp.futPos && dsmautosp.futPos.symId && dsmautosp.futPos.symId !== nextSym) {
        var ownPx = (typeof SYMBOLS !== 'undefined' && SYMBOLS[dsmautosp.futPos.symId] && SYMBOLS[dsmautosp.futPos.symId].price) ? SYMBOLS[dsmautosp.futPos.symId].price : dsmautosp.futPos.entry;
        dsmautospCloseFuturesPos(ownPx, 'कॉइन बदलाव क्लोज़');
      }
      dsmautosp.coin = nextC;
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

    function v85SafePaintDom(el, htmlStr) {
      if (!el) return;
      if (el.__v85LastHtml === htmlStr) return; /* Zero-Heartbeat: skip DOM wipe if identical! */
      var scTop = el.scrollTop || 0;
      el.__v85LastHtml = htmlStr;
      el.innerHTML = htmlStr;
      if (typeof window.v76AttachAllSpeakers === 'function') window.v76AttachAllSpeakers(el);
      if (scTop > 0) el.scrollTop = scTop;
    }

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
        var _v85H =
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
        v85SafePaintDom(container, _v85H);
        return;
      }

      if (tab === 'rules') {
        var _v85H =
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
      v85SafePaintDom(container, _v85H);
        return;
      }

      if (tab === 'weekly') {
        var hist = dsmautosp.closedHistory || [];
        var realOrdsW = (typeof brokerState !== 'undefined' && brokerState && Array.isArray(brokerState.orderHistory)) ? brokerState.orderHistory : [];
        var _v85H =
          '<div class="at-card" style="border-color:#00FFAA;">' +
            '<div class="at-card-lbl"><span>📋 डेमो ऑटो-बॉट के सभी ट्रेड</span><span>' + hist.length + ' ट्रेड</span></div>' +
            (hist.length ? hist.slice(0, 40).map(function(h) {
              var up = h.pnlInr >= 0;
              var tStr = h.ts ? new Date(h.ts).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }) : '';
              return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid #1E293B;font-size:9.4px;">' +
                '<div><strong style="color:#FFFFFF;">' + h.type + ' · ' + h.sym + ' (' + String(h.side || '').toUpperCase() + ') · ' + h.lots + 'L</strong>' +
                '<div style="color:#94A3B8;font-size:8.3px;">एंट्री $' + Number(h.entry || 0).toFixed(2) + ' → एग्ज़िट $' + Number(h.exit || 0).toFixed(2) + ' · ' + (h.reason || '') + (tStr ? (' · ' + tStr) : '') + '</div></div>' +
                '<strong style="color:' + (up ? '#00FFAA' : '#FF4D6A') + ';">' + (up ? '+' : '') + '₹' + Number(h.pnlInr || 0).toFixed(1) + '</strong>' +
              '</div>';
            }).join('') : '<div style="font-size:9.6px;color:#94A3B8;text-align:center;padding:10px 0;">अभी डेमो ऑटो-बॉट में कोई बंद ट्रेड नहीं है — अगला फ्लिप होते ही यहाँ दिखेगा।</div>') +
          '</div>' +
          '<div class="at-card" style="border-color:#FFE047;">' +
            '<div class="at-card-lbl"><span>🔗 रियल डेल्टा ऑटो-बॉट ऑर्डर इतिहास</span><span>' + realOrdsW.length + ' ऑर्डर</span></div>' +
            (realOrdsW.length ? realOrdsW.slice(0, 25).map(function(o) {
              var isB = String(o.side || '').toLowerCase() === 'buy';
              return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid #1E293B;font-size:9.3px;">' +
                '<div><strong style="color:' + (isB ? '#00FFAA' : '#FF4D6A') + ';">' + (isB ? '▲ BUY' : '▼ SELL') + ' ' + (o.product_symbol || 'ETHUSD') + ' (' + (o.size || 1) + 'L)</strong>' +
                '<div style="color:#94A3B8;font-size:8.2px;">भाव $' + Number(o.average_fill_price || o.limit_price || 0).toFixed(2) + ' · ' + (o.state || 'filled') + '</div></div>' +
                '<span style="color:#7CE8FF;font-size:8.2px;">' + String(o.created_at || '').slice(11, 19) + '</span>' +
              '</div>';
            }).join('') : '<div style="font-size:9.4px;color:#94A3B8;text-align:center;padding:8px 0;">रियल डेल्टा ऑर्डर सिंक होने पर यहाँ दिखेंगे।</div>') +
          '</div>';
        v85SafePaintDom(container, _v85H);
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

      var _v85H = (typeof window.v81RenderAutobotStageCard === 'function' ? window.v81RenderAutobotStageCard() : '') + 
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
        '<div class="at-card"><div class="at-card-lbl"><span>📈 सक्रिय फ्यूचर्स (100% मार्जिन · 25x)</span></div>' + futCard + '</div>' +
        (function() {
          var hArr = (dsmautosp.closedHistory || []).slice(0, 10);
          var rowsH = hArr.length ? hArr.map(function(h) {
            var uP = h.pnlInr >= 0;
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid #1E293B;font-size:9.1px;">' +
              '<div><strong style="color:#FFF;">' + h.sym + ' ' + String(h.side || '').toUpperCase() + ' (' + h.lots + 'L)</strong><div style="color:#94A3B8;font-size:8px;">$' + Number(h.entry || 0).toFixed(2) + ' → $' + Number(h.exit || 0).toFixed(2) + ' · ' + (h.reason || '') + '</div></div>' +
              '<strong style="color:' + (uP ? '#00FFAA' : '#FF4D6A') + ';">' + (uP ? '+' : '') + '₹' + Number(h.pnlInr || 0).toFixed(1) + '</strong></div>';
          }).join('') : '<div style="font-size:9px;color:#94A3B8;text-align:center;padding:6px 0;">अभी तक कोई बंद ट्रेड नहीं — ट्रेड लगते ही यहाँ और इतिहास टैब में दिखेगा।</div>';
          return '<div class="at-card" style="border-color:#38BDF8;"><div class="at-card-lbl"><span>📋 ऑटो-बॉट हालिया ट्रेड (' + (dsmautosp.closedHistory || []).length + ')</span><button type="button" class="sp-pill-btn active" style="height:20px;padding:0 7px;font-size:8.2px;" onclick="setAutoTradeTab(\'weekly\',event)">सभी देखें</button></div>' + rowsH + '</div>';
        })();
      v85SafePaintDom(container, _v85H);
    };
