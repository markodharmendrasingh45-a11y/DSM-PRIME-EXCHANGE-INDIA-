/* DSM PRIME EXCHANGE INDIA v59 — MODULE: wallet_replay.js */
'use strict';

/* ================= PROFESSIONAL WALLET & PORTFOLIO HUB ENGINE ================= */
    var elWalletBtn = document.getElementById('walletBtn');
    var elWalletBackdrop = document.getElementById('walletBackdrop');
    var elWalletPanel = document.getElementById('walletPanel');
    var elWalletBody = document.getElementById('walletBody');
    var elWlHistBtn = document.getElementById('wlHistBtn');
    var elWlCntPos = document.getElementById('wlCntPos');
    var elWlCntOrd = document.getElementById('wlCntOrd');
    var elWlCntStop = document.getElementById('wlCntStop');

    var walletOpen = false;
    var walletTab = 'balances'; /* 'balances' | 'positions' | 'orders' | 'stops' | 'automations' */
    var walletSubView = null;   /* null | 'deposit' | 'withdraw' | 'analytics' | 'history' | 'spot' | 'voucher' */
    var walletAnalyticsScope = 'all'; /* 'manual' | 'auto' | 'all' */
    var walletLastLiveRender = 0;

    var walletTouching = false;
    var walletLastTabRender = 0;
    var walletState = {
      manualBalanceInr: 500.00,      /* Strictly for YOUR Manual Trades ONLY (₹500) */
      fnoBalanceInr: 500.00,         /* Strictly for Merged Auto-Bot ONLY (₹500) */
      spotBalanceInr: 0.00,
      feeVoucherInr: 0.00,
      voucherClaimed: false,
      manualAutoReload500: true,
      autoReload500: true,
      manualAutoReloadCount: 0,
      autoReloadCount: 0,
      hideBalances: false,
      fnoExpanded: true,
      realizedPnlInr: 0.00,
      manualRealizedPnlInr: 0.00,
      autoRealizedPnlInr: 0.00,
      trades: [],
      history: [
        { id: 'TXM0', type: 'deposit', title: '👤 मैनुअल ट्रेडिंग वॉलेट (₹500)', amountInr: 500.00, ts: Date.now(), meta: 'केवल आपके मैनुअल ट्रेड के लिए' },
        { id: 'TXA0', type: 'deposit', title: '🤖 ऑटो-बॉट वॉलेट (₹500)', amountInr: 500.00, ts: Date.now(), meta: 'केवल मर्ज एडवांस रोबोट के लिए' }
      ]
    };

    try {
      var savedWl = JSON.parse(window.__dsmLS.getItem('dsm_clean_wallet_v1') || 'null');
      if (savedWl && typeof savedWl === 'object') {
        if (isFinite(Number(savedWl.manualBalanceInr))) walletState.manualBalanceInr = Number(savedWl.manualBalanceInr);
        if (isFinite(Number(savedWl.fnoBalanceInr))) walletState.fnoBalanceInr = Number(savedWl.fnoBalanceInr);
        if (isFinite(Number(savedWl.spotBalanceInr))) walletState.spotBalanceInr = Number(savedWl.spotBalanceInr);
        if (isFinite(Number(savedWl.feeVoucherInr))) walletState.feeVoucherInr = Number(savedWl.feeVoucherInr);
        walletState.voucherClaimed = !!savedWl.voucherClaimed;
        walletState.manualAutoReload500 = (typeof savedWl.manualAutoReload500 === 'boolean') ? savedWl.manualAutoReload500 : true;
        walletState.autoReload500 = (typeof savedWl.autoReload500 === 'boolean') ? savedWl.autoReload500 : true;
        if (isFinite(Number(savedWl.manualAutoReloadCount))) walletState.manualAutoReloadCount = Number(savedWl.manualAutoReloadCount);
        if (isFinite(Number(savedWl.autoReloadCount))) walletState.autoReloadCount = Number(savedWl.autoReloadCount);
        walletState.hideBalances = !!savedWl.hideBalances;
        if (typeof savedWl.fnoExpanded === 'boolean') walletState.fnoExpanded = savedWl.fnoExpanded;
        if (isFinite(Number(savedWl.realizedPnlInr))) walletState.realizedPnlInr = Number(savedWl.realizedPnlInr);
        if (isFinite(Number(savedWl.manualRealizedPnlInr))) walletState.manualRealizedPnlInr = Number(savedWl.manualRealizedPnlInr);
        if (isFinite(Number(savedWl.autoRealizedPnlInr))) walletState.autoRealizedPnlInr = Number(savedWl.autoRealizedPnlInr);
        if (Array.isArray(savedWl.trades)) walletState.trades = savedWl.trades;
        if (Array.isArray(savedWl.history) && savedWl.history.length) walletState.history = savedWl.history;
      }
    } catch (e) {}
    /* v64 One-Time Clean ₹500 Manual + ₹500 Auto Demo Sync (Preserves Real Bank, Manual Bank & Drawings!) */
    try {
      if (window.__dsmLS.getItem('dsm_v64_wallet_500_sync') !== '1') {
        walletState.manualBalanceInr = 500.00;
        walletState.fnoBalanceInr = 500.00;
        window.__dsmLS.setItem('dsm_v64_wallet_500_sync', '1');
        window.__dsmLS.setItem('dsm_clean_wallet_v1', JSON.stringify(walletState));
      }
    } catch (e) {}


    function saveWalletState() {
      try { window.__dsmLS.setItem('dsm_clean_wallet_v1', JSON.stringify(walletState)); } catch (e) {}
    }

    /* ================= DSM COMPOUNDING BANK (TOP SLIDE-DOWN PERSONAL DIGITAL BANK) ================= */
    var DSM_BANK_KEY = 'dsm_compounding_bank_v1';
    var dsmBankOpen = false;
    var dsmBankTab = 'demo'; /* 'demo' | 'real' */
    var dsmBankState = {
      demo: {
        lockedInr: 0,
        totalDepositedInr: 0,
        totalUnlockedInr: 0,
        startFundInr: 500,
        autoRuleEnabled: true,
        triggerRoiPct: 200,
        withdrawSharePct: 100, /* 100% of trade margin = exact 1/3rd when profit is 200% */
        ledger: []
      },
      real: {
        lockedInr: 0,
        totalDepositedInr: 0,
        totalPaidToBankInr: 0,
        startFundInr: 0,
        autoRuleEnabled: true,
        triggerRoiPct: 200,
        withdrawSharePct: 100,
        ledger: []
      }
    };

    try {
      var savedBk = JSON.parse(window.__dsmLS.getItem(DSM_BANK_KEY) || 'null');
      if (savedBk && typeof savedBk === 'object') {
        if (savedBk.demo && typeof savedBk.demo === 'object') Object.assign(dsmBankState.demo, savedBk.demo);
        if (savedBk.real && typeof savedBk.real === 'object') Object.assign(dsmBankState.real, savedBk.real);
        if (!Array.isArray(dsmBankState.demo.ledger)) dsmBankState.demo.ledger = [];
        if (!Array.isArray(dsmBankState.real.ledger)) dsmBankState.real.ledger = [];
      }
    } catch (e) {}

    function saveDsmBankState() {
      try { window.__dsmLS.setItem(DSM_BANK_KEY, JSON.stringify(dsmBankState)); } catch (e) {}
      syncDsmBankHandle();
    }

    function isRealDeltaLiveNow() {
      return !!(typeof brokerState !== 'undefined' && brokerState.connected && brokerState.mode === 'LIVE' && brokerState.wallet && Number(brokerState.wallet.balance_usd || 0) > 0);
    }

    function getRealDeltaGrossInr() {
      if (!isRealDeltaLiveNow()) return 0;
      return Number((Number(brokerState.wallet.balance_usd || 0) * USD_INR).toFixed(2));
    }

    function getRealTradableInr() {
      var gross = getRealDeltaGrossInr();
      var locked = Math.max(0, Number(dsmBankState.real.lockedInr || 0));
      return Math.max(0, Number((gross - locked).toFixed(2)));
    }

    function syncDsmBankHandle() {
      var elTxt = document.getElementById('dsmBankHandleTxt');
      var elH = document.getElementById('dsmBankPullHandle');
      if (!elTxt) return;
      var showLocked = (typeof dsmautospUnifiedBank !== 'undefined' && dsmautospUnifiedBank)
        ? Number(dsmautospUnifiedBank.balanceInr || 0)
        : (isRealDeltaLiveNow() ? Number(dsmBankState.real.lockedInr || 0) : Number(dsmBankState.demo.lockedInr || 0));
      var compactBank = showLocked >= 100000 ? ('₹' + (showLocked / 100000).toFixed(1) + 'L') : (showLocked >= 1000 ? ('₹' + (showLocked / 1000).toFixed(1) + 'k') : ('₹' + Math.round(showLocked)));
      elTxt.textContent = compactBank;
      if (elH) elH.classList.toggle('open', dsmBankOpen);
    }

    /* Core Automatic 200% Profit -> 1/3rd (100% of Trade Margin) Withdrawal into DSM COMPOUNDING BANK */
    function applyDsmBankAutoWithdrawOnClose(pos, netPnlInr) {
      var isReal = isRealDeltaLiveNow();
      var acct = isReal ? dsmBankState.real : dsmBankState.demo;
      var splitKey = isReal ? 'autoReal' : 'autoDemo';
      var bucket = dsmSplit3State[splitKey];
      var pnl = Number(netPnlInr || 0);

      /* Apply Exact 33.33% / 33.33% / 33.33% Split + 2-Chance Compounding + ₹500 Min Bank Queue! */
      var spRes = dsmApply3SplitToBucket(bucket, pnl, DSM_BANK_MIN_WITHDRAW_INR);
      saveDsmSplit3State();

      if (!acct.autoRuleEnabled || pnl <= 0) return spRes.note || '';
      var withdrawInr = Number(spRes.bankWithdrawNow || 0);
      if (withdrawInr < DSM_BANK_MIN_WITHDRAW_INR) {
        renderDsmBankDrawer();
        return '🏦 बैंक कतार में +₹' + Math.round(spRes.part2) + ' जुड़ा (कुल ₹' + Math.round(bucket.bankPendingInr) + ' / न्यूनतम ₹500)';
      }

      var remActiveWallet = 0;
      if (isReal) {
        acct.lockedInr = Number((Number(acct.lockedInr || 0) + withdrawInr).toFixed(2));
        acct.totalDepositedInr = Number((Number(acct.totalDepositedInr || 0) + withdrawInr).toFixed(2));
        remActiveWallet = getRealTradableInr();
        if (typeof sendToBridgeWebhook === 'function') {
          sendToBridgeWebhook({
            action: 'BANK_LOCK',
            symbol: (pos && pos.symId) || currentSym,
            withdrawInr: withdrawInr,
            totalLockedInr: acct.lockedInr,
            rule: '33.33%_MIN_500_UNLIMITED',
            timestamp: Date.now()
          });
        }
      } else {
        var curBotBal = Math.max(0, Number(walletState.fnoBalanceInr || 0));
        var actualDeduct = Math.min(curBotBal, withdrawInr);
        walletState.fnoBalanceInr = Math.max(0, Number((curBotBal - actualDeduct).toFixed(2)));
        saveWalletState();
        withdrawInr = actualDeduct;
        acct.lockedInr = Number((Number(acct.lockedInr || 0) + withdrawInr).toFixed(2));
        acct.totalDepositedInr = Number((Number(acct.totalDepositedInr || 0) + withdrawInr).toFixed(2));
        remActiveWallet = walletState.fnoBalanceInr;
        walletState.history.unshift({
          id: 'BNK' + Date.now(),
          type: 'transfer',
          title: '🏦 DSM बैंक ऑटो ट्रांसफर (33.33% · ≥₹500)',
          amountInr: -withdrawInr,
          ts: Date.now(),
          meta: ((pos && pos.symId) || '') + ' · शुद्ध लाभ +₹' + Math.round(pnl) + ' · शेष वॉलेट ₹' + Math.round(remActiveWallet)
        });
        saveWalletState();
      }

      acct.ledger.unshift({
        id: 'BL' + Date.now(),
        ts: Date.now(),
        kind: 'AUTO_SPLIT3',
        title: '33.33% ऑटो निकासी (≥₹500)',
        sym: (pos && pos.symId) || currentSym,
        amountInr: withdrawInr,
        bankAfterInr: acct.lockedInr,
        walletAfterInr: remActiveWallet
      });
      if (acct.ledger.length > 150) acct.ledger.length = 150;
      saveDsmBankState();
      syncDsmBankHandle();
      renderDsmBankDrawer();
      return '🏦 ₹' + Math.round(withdrawInr) + ' बैंक में ऑटो ट्रांसफर (न्यूनतम ₹500 नियम · अधिकतम असीमित)!';
    }

    function renderDsmBankDrawer() {
      var body = document.getElementById('dsmBankBody');
      if (!body) return;
      if (typeof window.v65RenderUnifiedDsmautospBank === 'function') {
        window.v65RenderUnifiedDsmautospBank(body);
        return;
      }
      var tDemo = document.getElementById('bnkTab_demo');
      var tReal = document.getElementById('bnkTab_real');
      if (tDemo) tDemo.className = 'bnk-tab' + (dsmBankTab === 'demo' ? ' active-demo' : '');
      if (tReal) tReal.className = 'bnk-tab' + (dsmBankTab === 'real' ? ' active-real' : '');

      var isRealTab = (dsmBankTab === 'real');
      var acct = isRealTab ? dsmBankState.real : dsmBankState.demo;
      var snap = getPortfolioSnapshot();
      var activeWalletInr = isRealTab ? getRealTradableInr() : Number(snap.autoEquityInr || walletState.fnoBalanceInr || 0);
      var grossRealInr = isRealTab ? getRealDeltaGrossInr() : 0;
      var lockedInr = Number(acct.lockedInr || 0);
      var totalWorthInr = Number((activeWalletInr + lockedInr).toFixed(2));
      var baseStart = isRealTab ? Math.max(1, Number(acct.startFundInr || grossRealInr || 500)) : Math.max(1, Number(acct.startFundInr || 500));
      var growthPct = baseStart > 0 ? (((totalWorthInr - baseStart) / baseStart) * 100) : 0;

      var ledgerHtml = acct.ledger.length
        ? acct.ledger.slice(0, 60).map(function(r) {
            var isOut = (r.kind === 'UNLOCK' || r.kind === 'REAL_PAYOUT');
            return '<tr>' +
              '<td>' + fmtTxTime(r.ts) + '</td>' +
              '<td>' + r.title + '<br><span style="color:#94A3B8;font-size:8px;">' + (r.sym || '-') + '</span></td>' +
              '<td style="color:' + (isOut ? '#FF9F1C' : '#00FFAA') + ';">' + (isOut ? '-' : '+') + '₹' + Math.round(Math.abs(r.amountInr)).toLocaleString('en-IN') + '</td>' +
              '<td style="color:#FFE047;">₹' + Math.round(r.walletAfterInr || 0).toLocaleString('en-IN') + '</td>' +
            '</tr>';
          }).join('')
        : '<tr><td colspan="4" style="text-align:center;color:#94A3B8;padding:14px;">अभी कोई पासबुक प्रविष्टि नहीं है। 200% मुनाफा होते ही 1/3 हिस्सा यहाँ ऑटो जमा होगा।</td></tr>';

      body.innerHTML =
        '<div class="bnk-passbook ' + (isRealTab ? 'real' : '') + '">' +
          '<div class="bnk-pb-top">' +
            '<span>' + (isRealTab ? '🏦 रियल डेल्टा लॉक वॉल्ट पासबुक' : '🏦 डेमो कम्पाउंडिंग बैंक पासबुक') + '</span>' +
            '<span style="color:' + (growthPct >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (growthPct >= 0 ? '+' : '') + growthPct.toFixed(1) + '% ग्रोथ</span>' +
          '</div>' +
          '<div>' +
            '<div style="font-size:9.5px;color:#CBD5E1;font-weight:800;">सुरक्षित लॉक बैंक जमा (100% नुकसान में भी सुरक्षित)</div>' +
            '<div class="bnk-big-bal">₹' + lockedInr.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</div>' +
            '<div class="bnk-big-sub">' +
              '<span>≈ $' + (lockedInr / USD_INR).toFixed(2) + ' USD</span>' +
              '<span style="color:#FFE047;">कुल नेटवर्थ: ₹' + Math.round(totalWorthInr).toLocaleString('en-IN') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="bnk-split-grid">' +
            '<div class="bnk-sbox">' +
              '<span class="bnk-sk">' + (isRealTab ? 'सक्रिय रियल ट्रेडिंग फंड' : 'सक्रिय ऑटो-बॉट वॉलेट') + '</span>' +
              '<span class="bnk-sv up">₹' + activeWalletInr.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</span>' +
            '</div>' +
            '<div class="bnk-sbox">' +
              '<span class="bnk-sk">' + (isRealTab ? 'कुल डेल्टा वॉलेट (लॉक सहित)' : 'कुल बैंक में जमा अब तक') + '</span>' +
              '<span class="bnk-sv gold">₹' + (isRealTab ? grossRealInr : Number(acct.totalDepositedInr || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="bnk-card">' +
          '<div class="bk-row" style="padding:5px 7px;">' +
            '<div>' +
              '<span class="bk-row-t">⚡ शुद्ध मुनाफे का 33.33% ऑटो बैंक (न्यूनतम ₹500 · मैक्स असीमित)</span>' +
              '<span class="bk-row-s">लाभ होते ही 1 हिस्सा बैंक में लॉक, बाकी सक्रिय वॉलेट में</span>' +
            '</div>' +
            '<button class="bk-tog ' + (acct.autoRuleEnabled ? 'on' : '') + '" onclick="toggleDsmBankAutoRule(\'' + dsmBankTab + '\',event)">' + (acct.autoRuleEnabled ? 'ON' : 'OFF') + '</button>' +
          '</div>' +
          '<div class="bnk-rule-strip">' +
            'उदाहरण: ₹500 मार्जिन + 200% (₹1,000) मुनाफा = ₹1,500 → <strong style="color:#00FFAA;">₹500 बैंक में ऑटो लॉक</strong> · <strong style="color:#FFE047;">₹1,000 ट्रेडिंग वॉलेट में</strong> (अगला ऑटो ट्रेड सिर्फ ₹1,000 से चलेगा)।' +
            (isRealTab ? '<br/><span style="color:#7CE8FF;">रियल सुरक्षा: डेल्टा वॉलेट में लॉक राशि को बॉट कभी ट्रेड में इस्तेमाल नहीं करेगा; बैंक निकासी के बाद नीचे "असली बैंक निकासी" दर्ज करें।</span>' : '') +
          '</div>' +
          '<div class="bnk-inp-row">' +
            '<input id="dsmBankAmtInp" class="bk-inp" type="number" min="10" step="50" placeholder="राशि (₹)" value="500" />' +
            '<button class="bnk-act-btn gold" style="padding:0 10px;" onclick="dsmBankManualMove(\'to_bank\',event)">⬇ बैंक में लॉक</button>' +
            '<button class="bnk-act-btn green" style="padding:0 10px;" onclick="dsmBankManualMove(\'to_wallet\',event)">⬆ वॉलेट में</button>' +
          '</div>' +
          (isRealTab
            ? '<button class="bnk-act-btn green" style="width:100%;" onclick="dsmBankRecordRealPayout(event)">🏦 डेल्टा से असली भारतीय बैंक में निकाली राशि दर्ज करें (कुल निकासी: ₹' + Math.round(acct.totalPaidToBankInr || 0).toLocaleString('en-IN') + ')</button>'
            : '') +
          '<div class="bnk-btn-row">' +
            '<button class="bnk-act-btn" onclick="copyDsmBankStatement(event)">📋 पासबुक कॉपी करें</button>' +
            '<button class="bnk-act-btn red" onclick="resetDsmBankAccount(\'' + dsmBankTab + '\',event)">🗑 ' + (isRealTab ? 'लॉक रीसेट' : 'डेमो बैंक रीसेट') + '</button>' +
          '</div>' +
        '</div>' +

        build3SplitPanelHtml(isRealTab ? 'autoReal' : 'autoDemo', activeWalletInr, isRealTab ? 'रियल बैंक 33.33% × 3 व ₹500 न्यूनतम नियम' : 'डेमो बैंक 33.33% × 3 व ₹500 न्यूनतम नियम') +
        buildContractSpecsSectionHtml('bank', activeWalletInr, 'बैंक ऑटो मार्जिन व लॉट नियम (फ्यूचर्स · ऑप्शंस · स्ट्रैडल)', true) +
        '<div class="bnk-card">' +
          '<div class="bk-card-hd"><span>📜 बैंक पासबुक लेजर (' + acct.ledger.length + ' रसीदें)</span><span style="color:#94A3B8;font-size:9px;">तारीख · विवरण · राशि · शेष वॉलेट</span></div>' +
          '<div class="bnk-ledger-wrap"><table class="bnk-tbl"><thead><tr><th>समय</th><th>विवरण</th><th>बैंक राशि</th><th>शेष वॉलेट</th></tr></thead><tbody>' + ledgerHtml + '</tbody></table></div>' +
        '</div>';
    }

    window.toggleDsmBankDrawer = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof rplBot !== 'undefined' && rplBot.bankOpen && typeof window.closeReplayBankDrawer === 'function') window.closeReplayBankDrawer();
      dsmBankOpen = !dsmBankOpen;
      if (dsmBankOpen && typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept('bank');
      var bd = document.getElementById('dsmBankBackdrop');
      if (bd) bd.classList.toggle('open', dsmBankOpen);
      if (dsmBankOpen) {
        if (isRealDeltaLiveNow()) dsmBankTab = 'real';
        renderDsmBankDrawer();
      }
      syncDsmBankHandle();
    };

    window.closeDsmBankDrawer = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmBankOpen = false;
      var bd = document.getElementById('dsmBankBackdrop');
      if (bd) bd.classList.remove('open');
      syncDsmBankHandle();
    };

    window.setDsmBankTab = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmBankTab = (tab === 'real') ? 'real' : 'demo';
      renderDsmBankDrawer();
    };

    window.toggleDsmBankAutoRule = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var acct = (tab === 'real') ? dsmBankState.real : dsmBankState.demo;
      acct.autoRuleEnabled = !acct.autoRuleEnabled;
      saveDsmBankState();
      renderDsmBankDrawer();
      showSmartToast(acct.autoRuleEnabled ? '🏦 200% → 1/3 ऑटो बैंक निकासी चालू' : '⏸ ऑटो बैंक निकासी बंद');
    };

    window.dsmBankManualMove = function(dir, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var inp = document.getElementById('dsmBankAmtInp');
      var amt = Math.max(0, Number(inp ? inp.value : 0) || 0);
      if (dir === 'to_bank' && amt < DSM_BANK_MIN_WITHDRAW_INR) { showSmartToast('⛔ न्यूनतम बैंक ट्रांसफर सीमा ₹500 है (अधिकतम असीमित)'); return; }
      if (amt < 1) { showSmartToast('सही राशि दर्ज करें'); return; }
      var isReal = (dsmBankTab === 'real');
      var acct = isReal ? dsmBankState.real : dsmBankState.demo;

      if (dir === 'to_bank') {
        var avail = isReal ? getRealTradableInr() : Math.max(0, Number(walletState.fnoBalanceInr || 0));
        if (amt > avail + 0.01) { showSmartToast('सक्रिय वॉलेट में केवल ₹' + Math.floor(avail) + ' उपलब्ध हैं'); return; }
        if (!isReal) {
          walletState.fnoBalanceInr = Math.max(0, Number((walletState.fnoBalanceInr - amt).toFixed(2)));
          saveWalletState();
        }
        acct.lockedInr = Number((Number(acct.lockedInr || 0) + amt).toFixed(2));
        acct.totalDepositedInr = Number((Number(acct.totalDepositedInr || 0) + amt).toFixed(2));
        var remW = isReal ? getRealTradableInr() : walletState.fnoBalanceInr;
        acct.ledger.unshift({ id: 'BM' + Date.now(), ts: Date.now(), kind: 'MANUAL_IN', title: 'मैनुअल बैंक जमा', sym: isReal ? 'REAL' : 'DEMO', amountInr: amt, bankAfterInr: acct.lockedInr, walletAfterInr: remW });
        saveDsmBankState();
        renderDsmBankDrawer();
        if (walletOpen) renderWalletPanel();
        if (autoTradeOpen) renderAutoTradePanel();
        showSmartToast('🏦 ₹' + Math.round(amt) + ' बैंक में सुरक्षित लॉक हो गए!');
      } else {
        var locked = Math.max(0, Number(acct.lockedInr || 0));
        if (amt > locked + 0.01) { showSmartToast('बैंक में केवल ₹' + Math.floor(locked) + ' सुरक्षित हैं'); return; }
        acct.lockedInr = Math.max(0, Number((locked - amt).toFixed(2)));
        acct.totalUnlockedInr = Number((Number(acct.totalUnlockedInr || 0) + amt).toFixed(2));
        if (!isReal) {
          walletState.fnoBalanceInr = Number((Number(walletState.fnoBalanceInr || 0) + amt).toFixed(2));
          saveWalletState();
        }
        var remW2 = isReal ? getRealTradableInr() : walletState.fnoBalanceInr;
        acct.ledger.unshift({ id: 'BU' + Date.now(), ts: Date.now(), kind: 'UNLOCK', title: 'बैंक → वॉलेट ट्रांसफर', sym: isReal ? 'REAL' : 'DEMO', amountInr: amt, bankAfterInr: acct.lockedInr, walletAfterInr: remW2 });
        saveDsmBankState();
        renderDsmBankDrawer();
        if (walletOpen) renderWalletPanel();
        if (autoTradeOpen) renderAutoTradePanel();
        showSmartToast('↩ ₹' + Math.round(amt) + ' ट्रेडिंग वॉलेट में वापस जुड़े!');
      }
    };

    window.dsmBankRecordRealPayout = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var inp = document.getElementById('dsmBankAmtInp');
      var amt = Math.max(0, Number(inp ? inp.value : 0) || 0);
      var locked = Math.max(0, Number(dsmBankState.real.lockedInr || 0));
      if (amt < DSM_BANK_MIN_WITHDRAW_INR) { showSmartToast('⛔ न्यूनतम बैंक निकासी सीमा ₹500 है (अधिकतम असीमित)'); return; }
      if (amt > locked + 0.01) {
        showSmartToast('सही राशि डालें (लॉक बैलेंस: ₹' + Math.floor(locked) + ')');
        return;
      }
      dsmBankState.real.lockedInr = Math.max(0, Number((locked - amt).toFixed(2)));
      dsmBankState.real.totalPaidToBankInr = Number((Number(dsmBankState.real.totalPaidToBankInr || 0) + amt).toFixed(2));
      dsmBankState.real.ledger.unshift({
        id: 'RP' + Date.now(), ts: Date.now(), kind: 'REAL_PAYOUT',
        title: 'असली भारतीय बैंक में निकासी', sym: 'DELTA→BANK',
        amountInr: amt, bankAfterInr: dsmBankState.real.lockedInr, walletAfterInr: getRealTradableInr()
      });
      saveDsmBankState();
      renderDsmBankDrawer();
      showSmartToast('✅ ₹' + Math.round(amt) + ' असली बैंक निकासी दर्ज हो गई!');
    };

    window.copyDsmBankStatement = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var acct = (dsmBankTab === 'real') ? dsmBankState.real : dsmBankState.demo;
      var lines = ['DSM COMPOUNDING BANK (' + (dsmBankTab === 'real' ? 'रियल डेल्टा' : 'डेमो') + ')', 'कुल सुरक्षित लॉक: ₹' + acct.lockedInr];
      for (var i = 0; i < Math.min(30, acct.ledger.length); i++) {
        var r = acct.ledger[i];
        lines.push((i + 1) + ') ' + fmtTxTime(r.ts) + ' | ' + r.title + ' | ' + (r.sym || '') + ' | ₹' + r.amountInr + ' | शेष वॉलेट ₹' + r.walletAfterInr);
      }
      var txt = lines.join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(function() {});
      showSmartToast('📋 बैंक पासबुक स्टेटमेंट कॉपी हो गया!');
    };

    window.resetDsmBankAccount = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (tab === 'real') {
        dsmBankState.real.lockedInr = 0;
        dsmBankState.real.ledger = [];
      } else {
        dsmBankState.demo.lockedInr = 0;
        dsmBankState.demo.totalDepositedInr = 0;
        dsmBankState.demo.totalUnlockedInr = 0;
        dsmBankState.demo.ledger = [];
      }
      saveDsmBankState();
      renderDsmBankDrawer();
      showSmartToast('🗑 बैंक खाता रीसेट हो गया');
    };

    /* Touch Slide-Down from Top Handle & Slide-Up from Bottom Grab Bar */
    (function bindDsmBankSwipe() {
      var hEl = document.getElementById('dsmBankPullHandle');
      var gEl = document.getElementById('dsmBankGrabFoot');
      var startY = 0;
      if (hEl) {
        hEl.addEventListener('touchstart', function(ev) {
          if (ev.touches && ev.touches.length) startY = ev.touches[0].clientY;
        }, { passive: true });
        hEl.addEventListener('touchend', function(ev) {
          if (ev.changedTouches && ev.changedTouches.length) {
            var dy = ev.changedTouches[0].clientY - startY;
            if (dy > 24 && !dsmBankOpen) window.toggleDsmBankDrawer();
          }
        }, { passive: true });
      }
      if (gEl) {
        gEl.addEventListener('touchstart', function(ev) {
          if (ev.touches && ev.touches.length) startY = ev.touches[0].clientY;
        }, { passive: true });
        gEl.addEventListener('touchend', function(ev) {
          if (ev.changedTouches && ev.changedTouches.length) {
            var dy = ev.changedTouches[0].clientY - startY;
            if (dy < -24 && dsmBankOpen) window.closeDsmBankDrawer();
          }
        }, { passive: true });
      }
    })();


    function fmtWlInr(v, signed) {
      if (walletState.hideBalances) return '₹••••••';
      if (!isFinite(v)) return '₹0.00';
      var abs = Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      if (signed) return (v >= 0 ? '+₹' : '-₹') + abs;
      return (v < 0 ? '-₹' : '₹') + abs;
    }

    function fmtWlUsd(vInr, signed) {
      if (walletState.hideBalances) return '$••••';
      var usd = (Number(vInr) || 0) / USD_INR;
      var abs = Math.abs(usd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      if (signed) return (usd >= 0 ? '+$' : '-$') + abs;
      return (usd < 0 ? '-$' : '$') + abs;
    }

    function fmtTxTime(tsMs) {
      var d = new Date(tsMs + 19800000);
      var mos = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      return String(d.getUTCDate()).padStart(2, '0') + ' ' + mos[d.getUTCMonth()] + ' · ' +
        String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
    }

    /* Gather live Positions, Limit Orders, Stop Orders & Portfolio Totals across ALL Symbols */
    function getPortfolioSnapshot() {
      var positions = [];
      var limitOrders = [];
      var stopOrders = [];
      var totalUpnlInr = 0;
      var totalBlockedInr = 0;

      var curProf = (typeof window.__DSM_APP_MODE === 'string' && window.__DSM_APP_MODE) ? window.__DSM_APP_MODE : 'manual';
      var allSymKeys = Object.keys(drawingsBySym);
      for (var si = 0; si < allSymKeys.length; si++) {
        var rawScopeKey = allSymKeys[si];
        var belongsToCur = false;
        if (curProf === 'manual') {
          belongsToCur = (rawScopeKey.indexOf('P_autobot_') !== 0 && rawScopeKey.indexOf('P_replay_') !== 0 && rawScopeKey.indexOf('P_real_') !== 0 && rawScopeKey.indexOf('REPLAY_') !== 0);
        } else {
          belongsToCur = (rawScopeKey.indexOf('P_' + curProf + '_') === 0);
        }
        if (!belongsToCur) continue;
        var list = drawingsBySym[rawScopeKey] || [];
        if (!list.length) continue;
        var symId = rawScopeKey.replace(/^P_[a-z]+_(?:PANE_[^_]+_)?|^PANE_[^_]+_|^REPLAY_/, '');
        var sObj = SYMBOLS[symId] || registerOptionSymbol(symId, null) || SYMBOLS.BTCUSD;
        for (var i = 0; i < list.length; i++) {
          var d = list[i];
          if (d.type === 'longpos' || d.type === 'shortpos') {
            var isLong = d.type === 'longpos';
            var livePx = sObj.price || d.pts[0].p;
            var entry = d.pts[0].p;
            var tp = d.pts[1].p;
            var sl = d.pts[2].p;
            var qty = (d.lots || 1) * (d.contractSize || sObj.contractSize);
            var mInr = d.marginInr || ((d.marginUsd || 100) * USD_INR);
            var pnlUsd = (isLong ? (livePx - entry) : (entry - livePx)) * qty;
            var pnlInr = pnlUsd * USD_INR;
            var roiPct = mInr > 0 ? (pnlInr / mInr) * 100 : 0;
            var rr = Math.abs(tp - entry) / Math.max(0.01, Math.abs(entry - sl));

            totalUpnlInr += pnlInr;
            totalBlockedInr += mInr;

            var snapLiqPx = (!sObj.isOpt) ? (d.liqPx || calcIsolatedLiqPx(entry, d.leverage || 10, isLong, symId)) : 0;
            positions.push({
              symId: symId, drawing: d, isLong: isLong, livePx: livePx, entry: entry, tp: tp, sl: sl, liqPx: snapLiqPx,
              qty: qty, mInr: mInr, pnlUsd: pnlUsd, pnlInr: pnlInr, roiPct: roiPct, rr: rr
            });

            /* Attached SL & TP act as active Stop / Trigger Orders */
            stopOrders.push({
              kind: 'pos_sl',
              symId: symId,
              posId: d.id,
              side: isLong ? 'SELL STOP (SL)' : 'BUY STOP (SL)',
              isLongPos: isLong,
              triggerPx: sl,
              livePx: livePx,
              lots: d.lots || 1,
              tag: d.trailMoves > 0 ? 'AUTO TSL' : 'STOP LOSS'
            });
            stopOrders.push({
              kind: 'pos_tp',
              symId: symId,
              posId: d.id,
              side: isLong ? 'TAKE PROFIT' : 'TAKE PROFIT',
              isLongPos: isLong,
              triggerPx: tp,
              livePx: livePx,
              lots: d.lots || 1,
              tag: 'TARGET 1:' + rr.toFixed(1)
            });
          } else if (d.type === 'limitorder') {
            var limMargin = d.marginInr || 8500;
            totalBlockedInr += limMargin;
            if (d.orderType === 'stop') {
              stopOrders.push({
                kind: 'stop_limit',
                symId: symId,
                ordId: d.id,
                drawing: d,
                side: d.side === 'long' ? 'BUY STOP LIMIT' : 'SELL STOP LIMIT',
                isLongPos: d.side === 'long',
                triggerPx: d.pts[0].p,
                livePx: sObj.price || d.pts[0].p,
                lots: d.lots || 1,
                tag: 'STOP LIMIT'
              });
            } else {
              limitOrders.push({ symId: symId, drawing: d, livePx: sObj.price || d.pts[0].p });
            }
          }
        }
      }

      var manualUpnlInr = totalUpnlInr;
      var manualBlockedInr = totalBlockedInr;
      var autoUpnlInr = 0;
      var autoBlockedInr = 0;

      if (typeof autoTrade !== 'undefined' && Array.isArray(autoTrade.positions)) {
        for (var ai = 0; ai < autoTrade.positions.length; ai++) {
          var ap = autoTrade.positions[ai];
          var aSymObj = SYMBOLS[ap.symId] || registerOptionSymbol(ap.symId, ap.optMeta || null) || SYMBOLS.BTCUSD;
          var aLive = (typeof autoChart !== 'undefined' && autoChart.sym === ap.symId && autoChart.livePx > 0) ? autoChart.livePx : (aSymObj.price || ap.entry);
          var aLong = ap.side === 'long';
          var aQty = (ap.lots || 1) * (ap.contractSize || aSymObj.contractSize);
          var aUsd = (aLong ? (aLive - ap.entry) : (ap.entry - aLive)) * aQty;
          var aInr = aUsd * USD_INR;
          autoUpnlInr += aInr;
          autoBlockedInr += (ap.marginInr || 0);
        }
      }

      var manualBalance = isFinite(Number(walletState.manualBalanceInr)) ? Number(walletState.manualBalanceInr) : 500;
      var manualEquity = manualBalance + manualUpnlInr;
      var manualAvailInr = Math.max(0, manualBalance - manualBlockedInr + Math.min(0, manualUpnlInr));

      var autoBalance = isFinite(Number(walletState.fnoBalanceInr)) ? Number(walletState.fnoBalanceInr) : 500;
      var autoEquity = autoBalance + autoUpnlInr;
      var autoAvailInr = Math.max(0, autoBalance - autoBlockedInr + Math.min(0, autoUpnlInr));

      var combinedUpnlInr = manualUpnlInr + autoUpnlInr;
      var combinedBlockedInr = manualBlockedInr + autoBlockedInr;
      var fnoEquity = manualEquity + autoEquity;
      var accountValueInr = fnoEquity + walletState.spotBalanceInr;

      return {
        positions: positions,
        limitOrders: limitOrders,
        stopOrders: stopOrders,
        manualBalanceInr: manualBalance,
        manualEquityInr: manualEquity,
        manualUpnlInr: manualUpnlInr,
        manualBlockedInr: manualBlockedInr,
        manualAvailInr: manualAvailInr,
        autoBalanceInr: autoBalance,
        autoEquityInr: autoEquity,
        autoUpnlInr: autoUpnlInr,
        autoBlockedInr: autoBlockedInr,
        autoAvailInr: autoAvailInr,
        fnoBalanceInr: manualBalance + autoBalance,
        upnlInr: combinedUpnlInr,
        blockedInr: combinedBlockedInr,
        availableInr: manualAvailInr,
        availInr: manualAvailInr,
        totalInr: fnoEquity,
        fnoEquityInr: fnoEquity,
        spotBalanceInr: walletState.spotBalanceInr,
        feeVoucherInr: walletState.feeVoucherInr,
        accountValueInr: accountValueInr
      };
    }

    function settleClosedTradeToWallet(pos, m, isAutoSource) {
      var pnlInr = Number(m.pnlInr || 0);
      var isBot = !!isAutoSource || !!(pos && pos.isAutoBot);
      if (isBot) {
        walletState.fnoBalanceInr = Math.max(0, Number((walletState.fnoBalanceInr + pnlInr).toFixed(2)));
        walletState.autoRealizedPnlInr = Number(((walletState.autoRealizedPnlInr || 0) + pnlInr).toFixed(2));
      } else {
        walletState.manualBalanceInr = Math.max(0, Number(((walletState.manualBalanceInr != null ? walletState.manualBalanceInr : 500) + pnlInr).toFixed(2)));
        walletState.manualRealizedPnlInr = Number(((walletState.manualRealizedPnlInr || 0) + pnlInr).toFixed(2));
      }
      walletState.realizedPnlInr = Number((walletState.realizedPnlInr + pnlInr).toFixed(2));
      var symStr = String(currentSym || 'BTCUSD');
      var isOptRec = !!(pos && pos.isOpt) || symStr.indexOf('C-') === 0 || symStr.indexOf('P-') === 0;
      var sMeta = SYMBOLS[symStr] || SYMBOLS.BTCUSD;
      var cSz = (sMeta && sMeta.contractSize) ? sMeta.contractSize : (symStr.indexOf('ETH') !== -1 ? 0.01 : 0.001);
      var notionalUsd = Math.abs((pos.lots || 1) * cSz * Number(m.entry || 0));
      var estFeeUsd = isOptRec ? Math.min(notionalUsd * 0.05 * 2, notionalUsd * 0.10) : (notionalUsd * 0.0005 * 2 * 1.18);
      var estFeeInr = (m && isFinite(m.feeInr)) ? Number((Number(m.feeInr) + Number(m.fundingInr || 0)).toFixed(2)) : Number((estFeeUsd * USD_INR).toFixed(2));
      var usedMargInr = Number((pos && pos.marginInr) ? pos.marginInr : ((notionalUsd / Math.max(1, pos.leverage || 10)) * USD_INR));
      var tradeRec = {
        id: 'TR' + Date.now() + Math.floor(Math.random() * 99),
        source: isBot ? 'AUTO' : 'MANUAL',
        sym: symStr,
        asset: symStr.indexOf('ETH') !== -1 ? 'ETH' : 'BTC',
        isOpt: isOptRec,
        tf: (pos && pos.signalTf) ? pos.signalTf : (isBot ? (autoChart.tf || '5m') : (currentTf || '5m')),
        reason: (pos && pos.basisReason) ? pos.basisReason : (isBot ? 'मर्ज रोबोट सेटअप' : 'मैनुअल चार्ट ट्रेड'),
        side: pos.type === 'longpos' ? 'LONG' : 'SHORT',
        entry: Number(m.entry || 0),
        exit: Number(m.livePx || 0),
        lots: pos.lots || 1,
        leverage: pos.leverage || (isOptRec ? 1 : 10),
        marginInr: Number(usedMargInr.toFixed(2)),
        feeInr: estFeeInr,
        pnlInr: Number(pnlInr.toFixed(2)),
        pnlUsd: Number((m.pnlUsd || 0).toFixed(2)),
        dateKey: getTodayDateKey(),
        ts: Date.now()
      };
      walletState.trades.unshift(tradeRec);
      if (walletState.trades.length > 200) walletState.trades.length = 200;

      walletState.history.unshift({
        id: 'TX' + Date.now(),
        type: 'trade',
        title: (isBot ? '🤖 [बॉट] ' : '👤 [मैनुअल] ') + currentSym + ' ' + tradeRec.side + ' (' + tradeRec.lots + 'L)',
        amountInr: tradeRec.pnlInr,
        ts: Date.now(),
        meta: 'Entry ' + fmtPrice(m.entry, currentSym, false) + ' → Exit ' + fmtPrice(m.livePx, currentSym, false)
      });
      if (walletState.history.length > 80) walletState.history.length = 80;
      if (!isBot && typeof dsmApply3SplitToBucket === 'function') {
        var mSplit = dsmApply3SplitToBucket(dsmSplit3State.chart, pnlInr, DSM_BANK_MIN_WITHDRAW_INR);
        saveDsmSplit3State();
        if (mSplit.bankWithdrawNow >= DSM_BANK_MIN_WITHDRAW_INR) {
          var wdNow = Math.min(walletState.manualBalanceInr || 0, mSplit.bankWithdrawNow);
          if (wdNow >= DSM_BANK_MIN_WITHDRAW_INR) {
            walletState.manualBalanceInr = Math.max(0, Number(((walletState.manualBalanceInr || 0) - wdNow).toFixed(2)));
            dsmBankState.demo.lockedInr = Number(((dsmBankState.demo.lockedInr || 0) + wdNow).toFixed(2));
            dsmBankState.demo.totalDepositedInr = Number(((dsmBankState.demo.totalDepositedInr || 0) + wdNow).toFixed(2));
            dsmBankState.demo.ledger.unshift({ id: 'BM3_' + Date.now(), ts: Date.now(), kind: 'AUTO_SPLIT3', title: 'मैनुअल 33.33% बैंक निकासी', sym: symStr, amountInr: wdNow, bankAfterInr: dsmBankState.demo.lockedInr, walletAfterInr: walletState.manualBalanceInr });
            saveDsmBankState();
            syncDsmBankHandle();
          }
        }
      }
      saveWalletState();
      checkDemoWalletAutoReload('ट्रेड बंद होने के बाद फंड कम/खत्म', currentSym, pos.leverage || 10, isBot ? 'auto' : 'manual');
    }

    /* STRICT CONDITIONAL AUTO-RELOAD ₹500 (INDEPENDENT FOR MANUAL ₹500 & AUTO-BOT ₹500):
       - NEVER reloads while ANY position or pending order is open in that wallet
       - NEVER reloads while remaining balance in that wallet can still afford >= 1 lot
       - ONLY reloads that wallet to ₹500 when exhausted OR remaining balance < 1 lot cost */
    function checkDemoWalletAutoReload(reasonTag, symOverride, levOverride, whichWallet) {
      if (!walletState) return false;
      var target = (whichWallet === 'auto') ? 'auto' : 'manual';
      if (target === 'manual' && !walletState.manualAutoReload500) return false;
      if (target === 'auto' && !walletState.autoReload500) return false;

      var curBal = target === 'auto'
        ? Math.max(0, Number(walletState.fnoBalanceInr) || 0)
        : Math.max(0, Number(walletState.manualBalanceInr != null ? walletState.manualBalanceInr : 500) || 0);
      if (curBal >= 499.99) return false;

      var snap = getPortfolioSnapshot();
      if (target === 'manual') {
        if (snap.positions.length > 0 || snap.limitOrders.length > 0) return false;
        for (var si = 0; si < snap.stopOrders.length; si++) {
          if (snap.stopOrders[si].kind === 'stop_limit') return false;
        }
      } else {
        if (typeof autoTrade !== 'undefined' && Array.isArray(autoTrade.positions) && autoTrade.positions.length > 0) return false;
      }

      var chkSym = symOverride || currentSym || 'BTCUSD';
      var sObj = getSymObj(chkSym);
      var livePx = (sObj && sObj.price > 0) ? sObj.price : (candles.length ? candles[candles.length - 1].close : (sObj ? sObj.seed : 46780));
      var defLev = target === 'auto' ? (typeof autoTrade !== 'undefined' ? autoTrade.leverage : 10) : (posCfg.leverage || 10);
      var chkLev = (sObj && sObj.isOpt) ? 1 : Math.max(1, Math.min(25, Number(levOverride || defLev || 10)));
      var cInfo = calcLotsFor(livePx, curBal, chkLev, chkSym);

      if (curBal > 0.01 && cInfo.lots >= 1) return false;

      var maxRounds = (typeof V65_MAX_RELOAD_ROUNDS === 'number') ? V65_MAX_RELOAD_ROUNDS : 5;
      var curUsed = (target === 'auto') ? (walletState.autoReloadCount || 0) : (walletState.manualAutoReloadCount || 0);
      if (curUsed >= maxRounds) {
        return false; /* v70 सख्त नियम: अधिकतम 5 अतिरिक्त रीलोड राउंड पूरे — 6वाँ बंद! */
      }
      var added = Number((500.00 - curBal).toFixed(2));
      var takenFromBank = false;
      if (typeof dsmautospUnifiedBank !== 'undefined' && dsmautospUnifiedBank) {
        if (dsmautospUnifiedBank.balanceInr >= 500) {
          dsmautospUnifiedBank.balanceInr = Number((dsmautospUnifiedBank.balanceInr - 500).toFixed(2));
          takenFromBank = true;
        }
        if (target === 'auto') dsmautospUnifiedBank.manualAutoReloadsUsed = curUsed + 1;
        else dsmautospUnifiedBank.manualUserReloadsUsed = curUsed + 1;
        dsmautospUnifiedBank.ledger.unshift({
          ts: Date.now(),
          timeTxt: new Date().toLocaleString('hi-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
          type: 'ऑटो रीलोड #' + (curUsed + 1) + '/5 (₹0 शुल्क)',
          source: (takenFromBank ? 'बैंक से' : 'जेब से') + ' → ' + (target === 'auto' ? 'ऑटो बॉट' : 'मैनुअल'),
          amountInr: takenFromBank ? -500 : 500
        });
        if (typeof v65SaveUnifiedBank === 'function') v65SaveUnifiedBank();
      }
      if (target === 'auto') {
        walletState.fnoBalanceInr = 500.00;
        walletState.autoReloadCount = curUsed + 1;
      } else {
        walletState.manualBalanceInr = 500.00;
        walletState.manualAutoReloadCount = curUsed + 1;
      }
      walletState.history.unshift({
        id: 'AR' + Date.now(),
        type: 'deposit',
        title: target === 'auto' ? '🔄 ऑटो रीलोड ₹500 (ऑटो-बॉट वॉलेट)' : '🔄 ऑटो रीलोड ₹500 (मैनुअल वॉलेट)',
        amountInr: added,
        ts: Date.now(),
        meta: (reasonTag || 'लॉट कम / फंड खत्म') + ' · पहले ₹' + curBal.toFixed(0) + ' (1L लागत ₹' + Math.ceil(cInfo.perLotTotalInr || 0) + ')'
      });
      if (walletState.history.length > 80) walletState.history.length = 80;
      saveWalletState();
      if (walletOpen) renderWalletPanel();
      showSmartToast(target === 'auto' ? '🔄 ऑटो-बॉट वॉलेट ₹500 रीलोड हुआ!' : '🔄 मैनुअल ट्रेडिंग वॉलेट ₹500 रीलोड हुआ!');
      return true;
    }

    window.toggleDemoAutoReload = function(ev, whichWallet) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var target = (whichWallet === 'auto') ? 'auto' : 'manual';
      if (target === 'auto') {
        walletState.autoReload500 = !walletState.autoReload500;
        saveWalletState();
        if (walletState.autoReload500) checkDemoWalletAutoReload('ऑटो रीलोड चालू करने पर जाँच', currentSym, 10, 'auto');
        showSmartToast(walletState.autoReload500 ? '🔄 ऑटो-बॉट ₹500 रीलोड चालू' : '⏸ ऑटो-बॉट ₹500 रीलोड बंद');
      } else {
        walletState.manualAutoReload500 = !walletState.manualAutoReload500;
        saveWalletState();
        if (walletState.manualAutoReload500) checkDemoWalletAutoReload('ऑटो रीलोड चालू करने पर जाँच', currentSym, posCfg.leverage || 10, 'manual');
        showSmartToast(walletState.manualAutoReload500 ? '🔄 मैनुअल ₹500 रीलोड चालू' : '⏸ मैनुअल ₹500 रीलोड बंद');
      }
      renderWalletPanel();
    };

    function updateWalletTopCounts(snap) {
      if (elWlCntPos) elWlCntPos.textContent = '(' + snap.positions.length + ')';
      if (elWlCntOrd) elWlCntOrd.textContent = '(' + snap.limitOrders.length + ')';
      if (elWlCntStop) elWlCntStop.textContent = '(' + snap.stopOrders.length + ')';
      ['balances', 'positions', 'orders', 'stops', 'automations', 'specs'].forEach(function(k) {
        var b = document.getElementById('wlTab_' + k);
        if (b) b.classList.toggle('active', !walletSubView && walletTab === k);
      });
      if (elWlHistBtn) elWlHistBtn.classList.toggle('active', walletSubView === 'history');
    }

    function renderWalletLiveNumbers() {
      var now = Date.now();
      if (now - walletLastLiveRender < 250) return;
      walletLastLiveRender = now;
      var snap = getPortfolioSnapshot();
      updateWalletTopCounts(snap);

      /* Fast in-place live DOM update on Balances tab without disrupting scroll/inputs */
      if (!walletSubView && walletTab === 'balances') {
        var elAccI = document.getElementById('wlAccInr');
        var elAccU = document.getElementById('wlAccUsd');
        var elFnoI = document.getElementById('wlFnoEqInr');
        var elFnoU = document.getElementById('wlFnoEqUsd');
        var elUpI  = document.getElementById('wlUpnlInr');
        var elUpU  = document.getElementById('wlUpnlUsd');
        var elBlkI = document.getElementById('wlBlkInr');
        var elBlkU = document.getElementById('wlBlkUsd');
        var elAvI  = document.getElementById('wlAvailInr');
        var elAvU  = document.getElementById('wlAvailUsd');
        var elPill = document.getElementById('wlHeroUpnlPill');

        if (elAccI) elAccI.textContent = fmtWlInr(snap.accountValueInr);
        if (elAccU) elAccU.textContent = fmtWlUsd(snap.accountValueInr);
        if (elFnoI) elFnoI.textContent = fmtWlInr(snap.fnoEquityInr);
        if (elFnoU) elFnoU.textContent = fmtWlUsd(snap.fnoEquityInr);
        if (elUpI) {
          elUpI.textContent = fmtWlInr(snap.upnlInr, snap.upnlInr !== 0);
          elUpI.className = 'wl-v-inr ' + (snap.upnlInr > 0 ? 'up' : (snap.upnlInr < 0 ? 'dn' : ''));
        }
        if (elUpU) {
          elUpU.textContent = fmtWlUsd(snap.upnlInr, snap.upnlInr !== 0);
          elUpU.className = 'wl-v-usd ' + (snap.upnlInr > 0 ? 'up' : (snap.upnlInr < 0 ? 'dn' : ''));
        }
        if (elBlkI) elBlkI.textContent = fmtWlInr(snap.blockedInr);
        if (elBlkU) elBlkU.textContent = fmtWlUsd(snap.blockedInr);
        if (elAvI) elAvI.textContent = fmtWlInr(snap.availableInr);
        if (elAvU) elAvU.textContent = fmtWlUsd(snap.availableInr);
        if (elPill) {
          elPill.textContent = 'Live UPNL: ' + fmtWlInr(snap.upnlInr, true);
          elPill.className = 'wl-mini-pill ' + (snap.upnlInr >= 0 ? 'up' : 'dn');
        }
      } else if (!walletSubView && (walletTab === 'positions' || walletTab === 'orders' || walletTab === 'stops')) {
        var aeW = document.activeElement;
        var typingInW = !!(aeW && elWalletPanel && elWalletPanel.contains(aeW) && (aeW.tagName === 'INPUT' || aeW.tagName === 'SELECT' || aeW.tagName === 'TEXTAREA'));
        if (!walletTouching && !typingInW && (now - walletLastTabRender >= 1500)) {
          walletLastTabRender = now;
          renderWalletPanel();
        }
      }
    }
    if (elWalletPanel) {
      elWalletPanel.addEventListener('touchstart', function() { walletTouching = true; }, { passive: true });
      elWalletPanel.addEventListener('touchend', function() { setTimeout(function() { walletTouching = false; }, 350); }, { passive: true });
      elWalletPanel.addEventListener('touchcancel', function() { walletTouching = false; }, { passive: true });
    }

    function renderWalletPanel() {
      if (!elWalletBody) return;
      var snap = getPortfolioSnapshot();
      updateWalletTopCounts(snap);

      /* ---------- SUB-VIEW: ADD FUNDS (DEPOSIT) ---------- */
      if (walletSubView === 'deposit') {
        elWalletBody.innerHTML =
          '<div class="wl-sub-head">' +
            '<button class="wl-back-btn" onclick="openWalletSubView(null,event)">← Back</button>' +
            '<span style="font-size:12.5px;font-weight:900;color:#FFFFFF;">+ Add Funds (INR / USD)</span>' +
          '</div>' +
          '<div class="wl-card">' +
            '<div class="wl-row-between" style="margin-bottom:8px;">' +
              '<span class="wl-dot-lbl">Target Wallet</span>' +
              '<select id="wlDepTarget" style="height:28px;background:#000;border:1px solid #64748B;border-radius:6px;color:#FFE047;font-size:11px;font-weight:900;padding:0 8px;">' +
                '<option value="manual">👤 मैनुअल वॉलेट (केवल आप)</option>' +
                '<option value="fno">🤖 ऑटो-बॉट वॉलेट</option>' +
                '<option value="spot">Spot Wallet</option>' +
              '</select>' +
            '</div>' +
            '<div class="wl-row-between" style="margin-bottom:5px;">' +
              '<span style="font-size:10.5px;font-weight:800;color:#CBD5E1;">Enter Amount (₹ INR)</span>' +
              '<span id="wlDepUsdPrev" style="font-size:11px;font-weight:900;color:#00FFAA;font-family:monospace;">≈ $117.65</span>' +
            '</div>' +
            '<input id="wlDepInp" class="wl-big-inp" type="number" min="100" step="100" value="10000" oninput="onWlDepAmtInput()" />' +
            '<div class="wl-chips-4">' +
              '<button class="wl-chip-btn" onclick="setWlDepAmt(1000,event)">+₹1K</button>' +
              '<button class="wl-chip-btn" onclick="setWlDepAmt(5000,event)">+₹5K</button>' +
              '<button class="wl-chip-btn" onclick="setWlDepAmt(10000,event)">+₹10K</button>' +
              '<button class="wl-chip-btn" onclick="setWlDepAmt(25000,event)">+₹25K</button>' +
            '</div>' +
            '<button class="wl-btn-deposit" style="width:100%;" onclick="confirmWalletDeposit(event)">✓ Instant Add Funds (UPI / IMPS)</button>' +
          '</div>' +
          '<div class="wl-footer-rate"><span>Conversion Rate: 1 USD = ₹' + USD_INR + '</span></div>';
        return;
      }

      /* ---------- SUB-VIEW: WITHDRAW FUNDS ---------- */
      if (walletSubView === 'withdraw') {
        elWalletBody.innerHTML =
          '<div class="wl-sub-head">' +
            '<button class="wl-back-btn" onclick="openWalletSubView(null,event)">← Back</button>' +
            '<span style="font-size:12.5px;font-weight:900;color:#FFFFFF;">Withdraw Funds</span>' +
          '</div>' +
          '<div class="wl-card">' +
            '<div class="wl-row-between" style="margin-bottom:8px;">' +
              '<span class="wl-dot-lbl">Available to Withdraw</span>' +
              '<span style="font-family:monospace;font-size:12.5px;font-weight:900;color:#00FFAA;">' + fmtWlInr(snap.availableInr) + ' (' + fmtWlUsd(snap.availableInr) + ')</span>' +
            '</div>' +
            '<div class="wl-row-between" style="margin-bottom:5px;">' +
              '<span style="font-size:10.5px;font-weight:800;color:#CBD5E1;">Withdraw Amount (₹ INR)</span>' +
              '<button class="wl-chip-btn" style="height:22px;padding:0 8px;color:#FFE047;border-color:#FFE047;" onclick="setWlWdMax(event)">MAX</button>' +
            '</div>' +
            '<input id="wlWdInp" class="wl-big-inp" type="number" min="500" step="100" placeholder="न्यूनतम ₹500 (अधिकतम असीमित)" value="' + Math.max(500, Math.floor(snap.availableInr)) + '" />' +
            '<div class="wl-chips-4">' +
              '<button class="wl-chip-btn" onclick="setWlWdPct(0.25,event)">25%</button>' +
              '<button class="wl-chip-btn" onclick="setWlWdPct(0.50,event)">50%</button>' +
              '<button class="wl-chip-btn" onclick="setWlWdPct(0.75,event)">75%</button>' +
              '<button class="wl-chip-btn" onclick="setWlWdPct(1.00,event)">100%</button>' +
            '</div>' +
            '<button class="wl-btn-withdraw" style="width:100%;" onclick="confirmWalletWithdraw(event)">↗ Confirm Withdraw to Bank</button>' +
          '</div>';
        return;
      }

      /* ---------- SUB-VIEW: SPOT WALLET & FNO <-> SPOT TRANSFER ---------- */
      if (walletSubView === 'spot') {
        elWalletBody.innerHTML =
          '<div class="wl-sub-head">' +
            '<button class="wl-back-btn" onclick="openWalletSubView(null,event)">← Back</button>' +
            '<span style="font-size:12.5px;font-weight:900;color:#FFFFFF;">Spot Wallet &amp; Transfer</span>' +
          '</div>' +
          '<div class="wl-card">' +
            '<div class="wl-metric-row" style="margin-bottom:8px;">' +
              '<span class="wl-dot-lbl strong">Spot Wallet Balance</span>' +
              '<div class="wl-val-stack"><span class="wl-v-inr">' + fmtWlInr(snap.spotBalanceInr) + '</span><span class="wl-v-usd">' + fmtWlUsd(snap.spotBalanceInr) + '</span></div>' +
            '</div>' +
            '<div class="wl-metric-row" style="padding-top:8px;border-top:1px solid #2A3347;">' +
              '<span class="wl-dot-lbl">FNO Available Margin</span>' +
              '<div class="wl-val-stack"><span class="wl-v-inr">' + fmtWlInr(snap.availableInr) + '</span><span class="wl-v-usd">' + fmtWlUsd(snap.availableInr) + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="wl-card">' +
            '<div class="wl-row-between" style="margin-bottom:7px;">' +
              '<span style="font-size:11px;font-weight:900;color:#FFE047;">Internal Transfer (Zero Fee)</span>' +
              '<select id="wlTrDir" style="height:26px;background:#000;border:1px solid #64748B;border-radius:6px;color:#FFF;font-size:10.5px;font-weight:900;padding:0 7px;">' +
                '<option value="fno2spot">FNO → Spot</option>' +
                '<option value="spot2fno">Spot → FNO</option>' +
              '</select>' +
            '</div>' +
            '<input id="wlTrInp" class="wl-big-inp" type="number" min="100" step="100" value="1000" style="margin-bottom:9px;" />' +
            '<button class="wl-btn-deposit" style="width:100%;" onclick="confirmSpotTransfer(event)">⇄ Transfer Instantly</button>' +
          '</div>';
        return;
      }

      /* ---------- SUB-VIEW: FEE VOUCHER ---------- */
      if (walletSubView === 'voucher') {
        elWalletBody.innerHTML =
          '<div class="wl-sub-head">' +
            '<button class="wl-back-btn" onclick="openWalletSubView(null,event)">← Back</button>' +
            '<span style="font-size:12.5px;font-weight:900;color:#FFFFFF;">Fee Voucher Center</span>' +
          '</div>' +
          '<div class="wl-card">' +
            '<div class="wl-metric-row" style="margin-bottom:10px;">' +
              '<span class="wl-dot-lbl strong">Active Fee Rebate Credit</span>' +
              '<div class="wl-val-stack"><span class="wl-v-inr up">' + fmtWlInr(snap.feeVoucherInr) + '</span><span class="wl-v-usd up">' + fmtWlUsd(snap.feeVoucherInr) + '</span></div>' +
            '</div>' +
            '<p style="font-size:11px;color:#E2E8F0;line-height:1.45;margin-bottom:10px;">Trading fees automatically offset against your active Fee Voucher before touching your FNO Balance.</p>' +
            (walletState.voucherClaimed
              ? '<div class="wl-mini-pill up" style="text-align:center;padding:8px;">✓ ₹500 ($5.88) Welcome Fee Voucher Active</div>'
              : '<button class="wl-btn-deposit" style="width:100%;" onclick="claimFeeVoucher(event)">🎁 Claim ₹500 ($5.88) Fee Voucher</button>') +
          '</div>';
        return;
      }

      /* ---------- SUB-VIEW: PNL ANALYTICS ---------- */
      if (walletSubView === 'analytics') {
        function computeScopeStats(scopeKey) {
          var allTr = Array.isArray(walletState.trades) ? walletState.trades : [];
          var tr = allTr.filter(function(x) {
            var src = x.source || 'MANUAL';
            if (scopeKey === 'manual') return src === 'MANUAL';
            if (scopeKey === 'auto') return src === 'AUTO';
            return true;
          });
          var baseCap = scopeKey === 'all' ? 1000 : 500;
          var liveUpnl = scopeKey === 'manual' ? snap.manualUpnlInr : (scopeKey === 'auto' ? snap.autoUpnlInr : snap.upnlInr);
          var curEq = scopeKey === 'manual' ? snap.manualEquityInr : (scopeKey === 'auto' ? snap.autoEquityInr : snap.accountValueInr);
          var realized = scopeKey === 'manual'
            ? (walletState.manualRealizedPnlInr || 0)
            : (scopeKey === 'auto' ? (walletState.autoRealizedPnlInr || 0) : (walletState.realizedPnlInr || 0));

          var wins = 0, losses = 0, grossWin = 0, grossLoss = 0, totalFees = 0;
          var bestWin = 0, worstLoss = 0;
          var chrono = tr.slice().reverse();
          var runEq = baseCap, peakEq = baseCap, maxDdInr = 0, maxDdPct = 0;
          var eqPoints = [baseCap];
          var curStreak = 0, maxWinStr = 0, maxLossStr = 0;
          var tmpW = 0, tmpL = 0;

          var bySide = { LONG: { n: 0, w: 0, pnl: 0 }, SHORT: { n: 0, w: 0, pnl: 0 } };
          var byAsset = { BTC: { n: 0, w: 0, pnl: 0 }, ETH: { n: 0, w: 0, pnl: 0 } };
          var byInst = { OPT: { n: 0, w: 0, pnl: 0 }, FUT: { n: 0, w: 0, pnl: 0 } };
          var byDay = {};

          for (var i = 0; i < chrono.length; i++) {
            var t = chrono[i];
            var p = Number(t.pnlInr || 0);
            var f = Number(t.feeInr || 0);
            totalFees += f;
            if (p >= 0) {
              wins++; grossWin += p;
              if (p > bestWin) bestWin = p;
              tmpW++; tmpL = 0;
              if (tmpW > maxWinStr) maxWinStr = tmpW;
              curStreak = tmpW;
            } else {
              losses++; grossLoss += Math.abs(p);
              if (p < worstLoss) worstLoss = p;
              tmpL++; tmpW = 0;
              if (tmpL > maxLossStr) maxLossStr = tmpL;
              curStreak = -tmpL;
            }
            runEq = Math.max(0, runEq + p);
            eqPoints.push(Number(runEq.toFixed(2)));
            if (runEq > peakEq) peakEq = runEq;
            var dd = peakEq - runEq;
            if (dd > maxDdInr) {
              maxDdInr = dd;
              maxDdPct = peakEq > 0 ? (dd / peakEq) * 100 : 0;
            }

            var sd = t.side === 'SHORT' ? 'SHORT' : 'LONG';
            bySide[sd].n++; if (p >= 0) bySide[sd].w++; bySide[sd].pnl += p;

            var as = (t.asset === 'ETH' || String(t.sym || '').indexOf('ETH') !== -1) ? 'ETH' : 'BTC';
            byAsset[as].n++; if (p >= 0) byAsset[as].w++; byAsset[as].pnl += p;

            var isO = !!t.isOpt || String(t.sym || '').indexOf('C-') === 0 || String(t.sym || '').indexOf('P-') === 0;
            var ik = isO ? 'OPT' : 'FUT';
            byInst[ik].n++; if (p >= 0) byInst[ik].w++; byInst[ik].pnl += p;

            var dk = t.dateKey || (function(tsMs) {
              var d = new Date((tsMs || Date.now()) + 19800000);
              return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
            })(t.ts);
            if (!byDay[dk]) byDay[dk] = { n: 0, w: 0, l: 0, pnl: 0 };
            byDay[dk].n++; if (p >= 0) byDay[dk].w++; else byDay[dk].l++; byDay[dk].pnl += p;
          }

          if (liveUpnl !== 0) eqPoints.push(Number(Math.max(0, runEq + liveUpnl).toFixed(2)));

          var count = tr.length;
          var winRate = count ? (wins / count) * 100 : 0;
          var avgWin = wins ? (grossWin / wins) : 0;
          var avgLoss = losses ? (grossLoss / losses) : 0;
          var avgRr = avgLoss > 0 ? (avgWin / avgLoss) : (avgWin > 0 ? 3.0 : 0);
          var pfNum = grossLoss > 0 ? (grossWin / grossLoss) : (grossWin > 0 ? 9.99 : 0);
          var pfStr = grossLoss > 0 ? pfNum.toFixed(2) : (grossWin > 0 ? '∞' : '0.00');
          var expectancy = count ? ((grossWin - grossLoss) / count) : 0;
          var netTotal = realized + liveUpnl;
          var roiPct = baseCap > 0 ? (netTotal / baseCap) * 100 : 0;
          /* Discipline / Accuracy Quality Score (0-100) */
          var accScore = count > 0
            ? Math.max(0, Math.min(100, Math.round((winRate * 0.45) + (Math.min(3, pfNum) / 3 * 35) + (Math.max(0, 20 - maxDdPct * 0.5)))))
            : 0;

          return {
            tr: tr, count: count, wins: wins, losses: losses, winRate: winRate,
            grossWin: grossWin, grossLoss: grossLoss, avgWin: avgWin, avgLoss: avgLoss,
            bestWin: bestWin, worstLoss: worstLoss, avgRr: avgRr, pfStr: pfStr,
            expectancy: expectancy, totalFees: totalFees, netTotal: netTotal,
            realized: realized, liveUpnl: liveUpnl, baseCap: baseCap, curEq: curEq,
            roiPct: roiPct, eqPoints: eqPoints, maxDdInr: maxDdInr, maxDdPct: maxDdPct,
            curStreak: curStreak, maxWinStr: maxWinStr, maxLossStr: maxLossStr,
            accScore: accScore, bySide: bySide, byAsset: byAsset, byInst: byInst, byDay: byDay
          };
        }

        var st = computeScopeStats(walletAnalyticsScope);
        var stMan = computeScopeStats('manual');
        var stBot = computeScopeStats('auto');

        /* Build Crisp SVG Equity Growth Curve */
        var eqSvg = (function(pts, baseC) {
          if (!pts || pts.length < 2) {
            return '<div style="font-size:9.8px;color:#94A3B8;text-align:center;padding:18px 6px;">ट्रेड बंद होते ही ₹' + baseC + ' से इक्विटी ग्रोथ ग्राफ यहाँ लाइव बनेगा।</div>';
          }
          var W = 300, H = 92, pad = 10;
          var minV = Math.min.apply(null, pts.concat([baseC]));
          var maxV = Math.max.apply(null, pts.concat([baseC]));
          if (maxV - minV < 10) { maxV += 5; minV = Math.max(0, minV - 5); }
          var span = Math.max(1, maxV - minV);
          var coords = pts.map(function(v, idx) {
            var x = pad + (idx / Math.max(1, pts.length - 1)) * (W - pad * 2);
            var y = (H - pad) - ((v - minV) / span) * (H - pad * 2);
            return x.toFixed(1) + ',' + y.toFixed(1);
          });
          var baseY = ((H - pad) - ((baseC - minV) / span) * (H - pad * 2)).toFixed(1);
          var lastVal = pts[pts.length - 1];
          var isUp = lastVal >= baseC;
          var strokeCol = isUp ? '#00FFAA' : '#FF4D6A';
          var fillCol = isUp ? 'rgba(0,255,170,0.16)' : 'rgba(255,51,85,0.16)';
          var areaPts = coords.join(' ') + ' ' + (W - pad).toFixed(1) + ',' + (H - pad) + ' ' + pad + ',' + (H - pad);
          return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:96px;display:block;">' +
            '<line x1="' + pad + '" y1="' + baseY + '" x2="' + (W - pad) + '" y2="' + baseY + '" stroke="#475569" stroke-dasharray="3 3" stroke-width="1"/>' +
            '<polygon points="' + areaPts + '" fill="' + fillCol + '"/>' +
            '<polyline points="' + coords.join(' ') + '" fill="none" stroke="' + strokeCol + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>' +
            '</svg>' +
            '<div style="display:flex;justify-content:space-between;font-family:monospace;font-size:8.6px;color:#CBD5E1;margin-top:2px;">' +
              '<span>शुरुआत: ₹' + baseC + '</span>' +
              '<span style="color:#FFE047;">उच्चतम: ₹' + Math.round(maxV) + '</span>' +
              '<span style="color:' + strokeCol + ';font-weight:900;">वर्तमान: ₹' + Math.round(lastVal) + '</span>' +
            '</div>';
        })(st.eqPoints, st.baseCap);

        /* Daily / Weekly Summary Rows */
        var dayKeys = Object.keys(st.byDay).sort().reverse().slice(0, 7);
        var dayRowsHtml = dayKeys.length
          ? dayKeys.map(function(dk) {
              var d = st.byDay[dk];
              return '<tr><td>' + dk + '</td><td>' + d.n + '</td><td>' + d.w + 'W/' + d.l + 'L</td><td style="color:' + (d.pnl >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(d.pnl) + '</td></tr>';
            }).join('')
          : '<tr><td colspan="4" style="text-align:center;color:#94A3B8;padding:10px;">अभी कोई दैनिक डेटा दर्ज नहीं है</td></tr>';

        /* Breakdown Rows Helper */
        function mkRow(lbl, o) {
          var wr = o.n ? Math.round((o.w / o.n) * 100) : 0;
          return '<tr><td>' + lbl + '</td><td>' + o.n + '</td><td>' + wr + '%</td><td style="color:' + (o.pnl >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(o.pnl) + '</td></tr>';
        }

        /* Trade Journal Log */
        var journalHtml = st.tr.length
          ? st.tr.slice(0, 20).map(function(t) {
              var isP = t.pnlInr >= 0;
              var srcBadge = (t.source === 'AUTO') ? '🤖 बॉट' : '👤 मैनुअल';
              var instBadge = (t.isOpt || String(t.sym || '').indexOf('C-') === 0 || String(t.sym || '').indexOf('P-') === 0) ? 'OPT' : 'FUT';
              return '<div class="at-log-item ' + (isP ? 'buy' : 'sell') + '">' +
                '<div class="at-log-top">' +
                  '<span>' + srcBadge + ' · ' + t.sym + ' (' + instBadge + ' · ' + (t.tf || '5m') + ')</span>' +
                  '<span style="color:' + (isP ? '#00FFAA' : '#FF4D6A') + ';font-family:monospace;">' + fmtSignedInr(t.pnlInr) + '</span>' +
                '</div>' +
                '<div class="at-log-msg">' + t.side + ' · ' + t.lots + 'L (' + t.leverage + 'x) · ' + fmtPrice(t.entry, t.sym, false) + ' → ' + fmtPrice(t.exit, t.sym, false) + (t.feeInr ? (' · शुल्क ~₹' + t.feeInr.toFixed(1)) : '') + '</div>' +
                '<div class="at-log-tm">' + (t.reason || '') + ' · ' + fmtTxTime(t.ts) + '</div>' +
              '</div>';
            }).join('')
          : '<div class="wl-empty" style="padding:14px;">इस वॉलेट में अभी कोई बंद ट्रेड नहीं है। ट्रेड बंद होते ही पूरा विश्लेषण यहाँ दिखेगा।</div>';

        var scopeTitle = walletAnalyticsScope === 'manual'
          ? '👤 मैनुअल वॉलेट (₹500) विश्लेषण'
          : (walletAnalyticsScope === 'auto' ? '🤖 ऑटो-बॉट वॉलेट (₹500) विश्लेषण' : '⚖️ दोनों वॉलेट (₹500 + ₹500) तुलना');

        var compareCardHtml = (walletAnalyticsScope === 'all')
          ? '<div class="wl-card">' +
              '<div class="wl-row-between" style="margin-bottom:6px;"><span class="wl-dot-lbl strong">⚖️ मैनुअल बनाम ऑटो-बॉट सीधी तुलना</span><span class="wl-mini-pill">दोनों अलग</span></div>' +
              '<table class="pa-split-tbl"><thead><tr><th>वॉलेट</th><th>इक्विटी</th><th>जीत दर</th><th>शुद्ध P&amp;L</th></tr></thead><tbody>' +
                '<tr><td>👤 मैनुअल (₹500)</td><td>' + fmtInr(stMan.curEq) + '</td><td>' + stMan.winRate.toFixed(0) + '% (' + stMan.count + ')</td><td style="color:' + (stMan.netTotal >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(stMan.netTotal) + '</td></tr>' +
                '<tr><td>🤖 ऑटो-बॉट (₹500)</td><td>' + fmtInr(stBot.curEq) + '</td><td>' + stBot.winRate.toFixed(0) + '% (' + stBot.count + ')</td><td style="color:' + (stBot.netTotal >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(stBot.netTotal) + '</td></tr>' +
              '</tbody></table>' +
            '</div>'
          : '';

        var winBarW = st.count ? Math.round((st.wins / st.count) * 100) : 50;
        elWalletBody.innerHTML =
          '<div class="wl-sub-head">' +
            '<button class="wl-back-btn" onclick="openWalletSubView(null,event)">← वापस</button>' +
            '<span style="font-size:12px;font-weight:900;color:#FF8C2E;">📊 प्रो PNL एनालिटिक्स</span>' +
          '</div>' +
          '<div class="pa-scope-tabs">' +
            '<button class="pa-scope-btn ' + (walletAnalyticsScope === 'manual' ? 'active' : '') + '" onclick="setWalletAnalyticsScope(\'manual\',event)">👤 मैनुअल ₹500</button>' +
            '<button class="pa-scope-btn ' + (walletAnalyticsScope === 'auto' ? 'active' : '') + '" onclick="setWalletAnalyticsScope(\'auto\',event)">🤖 ऑटो-बॉट ₹500</button>' +
            '<button class="pa-scope-btn ' + (walletAnalyticsScope === 'all' ? 'active' : '') + '" onclick="setWalletAnalyticsScope(\'all\',event)">⚖️ दोनों कुल</button>' +
          '</div>' +
          '<div class="wl-card wl-card-hero">' +
            '<div class="wl-row-between"><span class="wl-dot-lbl">' + scopeTitle + '</span><span class="wl-mini-pill ' + (st.netTotal >= 0 ? 'up' : 'dn') + '">ROI ' + (st.roiPct >= 0 ? '+' : '') + st.roiPct.toFixed(1) + '%</span></div>' +
            '<div class="wl-val-row" style="margin:6px 0 8px;">' +
              '<span class="wl-big-inr ' + (st.netTotal >= 0 ? 'c-up' : 'c-dn') + '">' + fmtWlInr(st.netTotal, true) + '</span>' +
              '<span class="wl-big-usd">' + fmtWlUsd(st.netTotal, true) + '</span>' +
            '</div>' +
            '<div class="wl-item-grid">' +
              '<div><span class="wl-ig-k">वर्तमान इक्विटी</span><span class="wl-ig-v" style="color:#FFE047;">' + fmtWlInr(st.curEq) + '</span></div>' +
              '<div><span class="wl-ig-k">रियलाइज़्ड P&amp;L</span><span class="wl-ig-v" style="color:' + (st.realized >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtWlInr(st.realized, true) + '</span></div>' +
              '<div><span class="wl-ig-k">लाइव UPNL</span><span class="wl-ig-v" style="color:' + (st.liveUpnl >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtWlInr(st.liveUpnl, true) + '</span></div>' +
              '<div><span class="wl-ig-k">जीत दर (Win%)</span><span class="wl-ig-v" style="color:#00FFAA;">' + st.winRate.toFixed(1) + '%</span></div>' +
              '<div><span class="wl-ig-k">प्रॉफिट फैक्टर</span><span class="wl-ig-v" style="color:#FFE047;">' + st.pfStr + '</span></div>' +
              '<div><span class="wl-ig-k">सटीकता स्कोर</span><span class="wl-ig-v" style="color:#00FFAA;">' + st.accScore + '/100</span></div>' +
            '</div>' +
          '</div>' +
          compareCardHtml +
          '<div class="wl-card">' +
            '<div class="wl-row-between" style="margin-bottom:6px;"><span class="wl-dot-lbl strong">📈 इक्विटी ग्रोथ ग्राफ</span><span style="font-size:9px;color:#CBD5E1;">कुल ' + st.count + ' ट्रेड</span></div>' +
            '<div class="pa-eq-wrap">' + eqSvg + '</div>' +
          '</div>' +
          '<div class="wl-card">' +
            '<div class="wl-row-between" style="margin-bottom:6px;"><span class="wl-dot-lbl strong">🎯 लाभ-हानि और जोखिम अनुशासन मीटर</span><span style="font-size:9px;color:#FFE047;">औसत R:R 1:' + st.avgRr.toFixed(2) + '</span></div>' +
            '<div class="pa-wl-bar" style="margin-bottom:7px;"><div class="pa-wl-win" style="width:' + winBarW + '%;"></div><div class="pa-wl-loss" style="width:' + (100 - winBarW) + '%;"></div></div>' +
            '<div class="wl-item-grid">' +
              '<div><span class="wl-ig-k">औसत जीत</span><span class="wl-ig-v" style="color:#00FFAA;">' + fmtWlInr(st.avgWin, true) + '</span></div>' +
              '<div><span class="wl-ig-k">औसत हार</span><span class="wl-ig-v" style="color:#FF4D6A;">-' + fmtInr(st.avgLoss) + '</span></div>' +
              '<div><span class="wl-ig-k">प्रति ट्रेड उम्मीद</span><span class="wl-ig-v" style="color:' + (st.expectancy >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtWlInr(st.expectancy, true) + '</span></div>' +
              '<div><span class="wl-ig-k">सबसे बड़ी जीत</span><span class="wl-ig-v" style="color:#00FFAA;">' + fmtWlInr(st.bestWin, true) + '</span></div>' +
              '<div><span class="wl-ig-k">सबसे बड़ी हार</span><span class="wl-ig-v" style="color:#FF4D6A;">' + fmtWlInr(st.worstLoss, true) + '</span></div>' +
              '<div><span class="wl-ig-k">अनुमानित शुल्क</span><span class="wl-ig-v" style="color:#FF9F1C;">₹' + st.totalFees.toFixed(1) + '</span></div>' +
              '<div><span class="wl-ig-k">मैक्स ड्रॉडाउन</span><span class="wl-ig-v" style="color:#FF4D6A;">-₹' + Math.round(st.maxDdInr) + ' (' + st.maxDdPct.toFixed(1) + '%)</span></div>' +
              '<div><span class="wl-ig-k">लगातार जीत</span><span class="wl-ig-v" style="color:#00FFAA;">' + st.maxWinStr + '</span></div>' +
              '<div><span class="wl-ig-k">लगातार हार</span><span class="wl-ig-v" style="color:#FF4D6A;">' + st.maxLossStr + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="wl-card">' +
            '<div class="wl-row-between" style="margin-bottom:6px;"><span class="wl-dot-lbl strong">🧭 दिशा, संपत्ति व इंस्ट्रूमेंट विश्लेषण</span></div>' +
            '<table class="pa-split-tbl"><thead><tr><th>श्रेणी</th><th>ट्रेड</th><th>जीत%</th><th>शुद्ध P&amp;L</th></tr></thead><tbody>' +
              mkRow('▲ लॉन्ग (Long)', st.bySide.LONG) +
              mkRow('▼ शॉर्ट (Short)', st.bySide.SHORT) +
              mkRow('₿ बिटकॉइन (BTC)', st.byAsset.BTC) +
              mkRow('Ξ इथेरियम (ETH)', st.byAsset.ETH) +
              mkRow('⚡ ऑप्शन (CE/PE)', st.byInst.OPT) +
              mkRow('📈 फ्यूचर्स (Perp)', st.byInst.FUT) +
            '</tbody></table>' +
          '</div>' +
          '<div class="wl-card">' +
            '<div class="wl-row-between" style="margin-bottom:6px;"><span class="wl-dot-lbl strong">📅 दैनिक / साप्ताहिक रिपोर्ट (7 दिन)</span></div>' +
            '<table class="pa-split-tbl"><thead><tr><th>तारीख</th><th>ट्रेड</th><th>जीत/हार</th><th>P&amp;L</th></tr></thead><tbody>' + dayRowsHtml + '</tbody></table>' +
          '</div>' +
          '<div class="wl-card">' +
            '<div class="wl-row-between" style="margin-bottom:6px;"><span class="wl-dot-lbl strong">📜 ट्रेड जर्नल (' + st.count + ')</span></div>' +
            '<div style="display:flex;flex-direction:column;gap:5px;">' + journalHtml + '</div>' +
          '</div>';
        return;
      }

      /* ---------- SUB-VIEW: TRANSACTION & TRADE HISTORY ---------- */
      if (walletSubView === 'history') {
        if (typeof window.v81Render4ModeHistoryCenter === 'function') {
          window.v81Render4ModeHistoryCenter(elWalletBody);
          return;
        }
        var histHtml = walletState.history.length
          ? walletState.history.map(function(h) {
              var isPosAmt = h.amountInr >= 0;
              return '<div class="wl-item-card" style="gap:4px;">' +
                '<div class="wl-row-between">' +
                  '<span style="font-size:11.5px;font-weight:900;color:#FFFFFF;">' + h.title + '</span>' +
                  '<span style="font-family:monospace;font-size:12px;font-weight:900;color:' + (isPosAmt ? '#00FFAA' : '#FF4D6A') + ';">' + fmtWlInr(h.amountInr, true) + '</span>' +
                '</div>' +
                '<div class="wl-row-between">' +
                  '<span style="font-size:10px;color:#CBD5E1;font-weight:700;">' + (h.meta || '') + '</span>' +
                  '<span style="font-size:9.5px;color:#FFE047;font-family:monospace;">' + fmtTxTime(h.ts) + '</span>' +
                '</div>' +
              '</div>';
            }).join('')
          : '<div class="wl-empty">No wallet transactions or closed trades yet.</div>';

        elWalletBody.innerHTML =
          '<div class="wl-sub-head">' +
            '<button class="wl-back-btn" onclick="openWalletSubView(null,event)">← Back</button>' +
            '<span style="font-size:12.5px;font-weight:900;color:#FFFFFF;">Wallet &amp; Trade History</span>' +
          '</div>' + histHtml;
        return;
      }

      /* ---------- TAB 1: BALANCES (Matches & Elevates Every Detail in Screenshot) ---------- */
      if (walletTab === 'balances') {
        var eyeSvg = walletState.hideBalances
          ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
          : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
        var upCls = snap.upnlInr > 0 ? 'up' : (snap.upnlInr < 0 ? 'dn' : '');
        var usedPct = snap.fnoBalanceInr > 0 ? Math.min(100, (snap.blockedInr / snap.fnoBalanceInr) * 100).toFixed(1) : '0.0';

        var manUpCls = snap.manualUpnlInr > 0 ? 'up' : (snap.manualUpnlInr < 0 ? 'dn' : '');
        var botUpCls = snap.autoUpnlInr > 0 ? 'up' : (snap.autoUpnlInr < 0 ? 'dn' : '');
        elWalletBody.innerHTML =
          /* 1. Combined Demo Account Value Hero Card */
          '<div class="wl-card wl-card-hero">' +
            '<div class="wl-row-between">' +
              '<span class="wl-dot-lbl" title="मैनुअल ₹500 + ऑटो-बॉट ₹500 कुल डेमो इक्विटी">कुल डेमो वैल्यू (₹500 + ₹500)</span>' +
              '<button class="wl-analytics-link" onclick="openWalletSubView(\'analytics\',event)">PNL Analytics ↗</button>' +
            '</div>' +
            '<div class="wl-val-row">' +
              '<span id="wlAccInr" class="wl-big-inr">' + fmtWlInr(snap.accountValueInr) + '</span>' +
              '<span id="wlAccUsd" class="wl-big-usd">' + fmtWlUsd(snap.accountValueInr) + '</span>' +
              '<button class="wl-eye-btn" onclick="toggleWalletPrivacy(event)" title="Hide / Show Balances">' + eyeSvg + '</button>' +
            '</div>' +
            '<div class="wl-hero-pills">' +
              '<span id="wlHeroUpnlPill" class="wl-mini-pill ' + (snap.upnlInr >= 0 ? 'up' : 'dn') + '">Live UPNL: ' + fmtWlInr(snap.upnlInr, true) + '</span>' +
              '<span class="wl-mini-pill">Margin Used: ' + usedPct + '%</span>' +
            '</div>' +
            '<div class="wl-btn-grid">' +
              '<button class="wl-btn-withdraw" onclick="openWalletSubView(\'withdraw\',event)">Withdraw</button>' +
              '<button class="wl-btn-deposit" onclick="openWalletSubView(\'deposit\',event)">+ Add Funds</button>' +
            '</div>' +
            '<button class="wl-sm-btn red" style="width:100%;margin-top:8px;" onclick="resetAllWalletAndTrades500(event)">🗑 दोनों वॉलेट रीसेट करें (₹500 मैनुअल + ₹500 बॉट)</button>' +
          '</div>' +

          /* 2A. DEDICATED MANUAL TRADING WALLET (₹500 — ONLY YOU CAN TRADE HERE!) */
          '<div class="wl-card" style="border-color:rgba(255,224,71,0.65);">' +
            '<div class="wl-row-between" style="margin-bottom:6px;">' +
              '<div style="display:flex;align-items:center;gap:6px;">' +
                '<span class="wl-dot-lbl strong">👤 मैनुअल ट्रेडिंग वॉलेट</span>' +
                '<span class="wl-primary-badge">केवल आप</span>' +
              '</div>' +
              '<div class="wl-val-stack">' +
                '<span id="wlFnoEqInr" class="wl-v-inr">' + fmtWlInr(snap.manualEquityInr) + '</span>' +
                '<span id="wlFnoEqUsd" class="wl-v-usd">' + fmtWlUsd(snap.manualEquityInr) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="wl-fno-rows" style="margin-top:6px;padding-top:6px;">' +
              '<div class="wl-metric-row">' +
                '<span class="wl-dot-lbl">मैनुअल बैलेंस</span>' +
                '<div class="wl-val-stack"><span class="wl-v-inr">' + fmtWlInr(snap.manualBalanceInr) + '</span><span class="wl-v-usd">' + fmtWlUsd(snap.manualBalanceInr) + '</span></div>' +
              '</div>' +
              '<div class="wl-metric-row">' +
                '<span class="wl-dot-lbl">मैनुअल लाइव UPNL</span>' +
                '<div class="wl-val-stack"><span id="wlUpnlInr" class="wl-v-inr ' + manUpCls + '">' + fmtWlInr(snap.manualUpnlInr, snap.manualUpnlInr !== 0) + '</span><span id="wlUpnlUsd" class="wl-v-usd ' + manUpCls + '">' + fmtWlUsd(snap.manualUpnlInr, snap.manualUpnlInr !== 0) + '</span></div>' +
              '</div>' +
              '<div class="wl-metric-row">' +
                '<span class="wl-dot-lbl">मैनुअल ब्लॉक मार्जिन</span>' +
                '<div class="wl-val-stack"><span id="wlBlkInr" class="wl-v-inr">' + fmtWlInr(snap.manualBlockedInr) + '</span><span class="wl-v-usd">' + fmtWlUsd(snap.manualBlockedInr) + '</span></div>' +
              '</div>' +
              '<div class="wl-metric-row wl-avail-row">' +
                '<span class="wl-avail-lbl">मैनुअल ट्रेड हेतु उपलब्ध</span>' +
                '<div class="wl-val-stack"><span id="wlAvailInr" class="wl-v-inr" style="color:#00FFAA;">' + fmtWlInr(snap.manualAvailInr) + '</span><span id="wlAvailUsd" class="wl-v-usd">' + fmtWlUsd(snap.manualAvailInr) + '</span></div>' +
              '</div>' +
              '<button class="wl-sm-btn gold" style="width:100%;" onclick="openWalletAnalyticsFor(\'manual\',event)">📊 मैनुअल वॉलेट PNL एनालिटिक्स देखें ↗</button>' +
              '<div class="bk-row" style="padding:5px 7px;">' +
                '<div><span class="bk-row-t">🔄 मैनुअल ऑटो रीलोड ₹500</span><span class="bk-row-s">₹500 खत्म या 1 लॉट कम होने पर ही रीलोड</span></div>' +
                '<button class="bk-tog ' + (walletState.manualAutoReload500 ? 'on' : '') + '" onclick="toggleDemoAutoReload(event,\'manual\')">' + (walletState.manualAutoReload500 ? 'ON' : 'OFF') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          /* 2B. DEDICATED AUTO-BOT WALLET (₹500 — STRICTLY ISOLATED FOR MERGED ROBOT) */
          '<div class="wl-card" style="border-color:rgba(0,255,170,0.55);">' +
            '<div class="wl-fno-head ' + (walletState.fnoExpanded ? '' : 'collapsed') + '" onclick="toggleFnoAccordion(event)">' +
              '<div class="wl-fno-left">' +
                '<span class="wl-dot-lbl strong">🤖 ऑटो-बॉट वॉलेट</span>' +
                '<span class="wl-primary-badge" style="background:#00FFAA;">केवल रोबोट</span>' +
                '<span class="wl-chev"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="18 15 12 9 6 15"/></svg></span>' +
              '</div>' +
              '<div class="wl-val-stack">' +
                '<span class="wl-v-inr">' + fmtWlInr(snap.autoEquityInr) + '</span>' +
                '<span class="wl-v-usd">' + fmtWlUsd(snap.autoEquityInr) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="wl-fno-rows ' + (walletState.fnoExpanded ? '' : 'hidden') + '">' +
              '<div class="wl-metric-row">' +
                '<span class="wl-dot-lbl">ऑटो-बॉट बैलेंस</span>' +
                '<div class="wl-val-stack"><span class="wl-v-inr">' + fmtWlInr(snap.autoBalanceInr) + '</span><span class="wl-v-usd">' + fmtWlUsd(snap.autoBalanceInr) + '</span></div>' +
              '</div>' +
              '<div class="wl-metric-row">' +
                '<span class="wl-dot-lbl">ऑटो-बॉट लाइव UPNL</span>' +
                '<div class="wl-val-stack"><span class="wl-v-inr ' + botUpCls + '">' + fmtWlInr(snap.autoUpnlInr, snap.autoUpnlInr !== 0) + '</span><span class="wl-v-usd ' + botUpCls + '">' + fmtWlUsd(snap.autoUpnlInr, snap.autoUpnlInr !== 0) + '</span></div>' +
              '</div>' +
              '<div class="wl-metric-row">' +
                '<span class="wl-dot-lbl">ऑटो-बॉट ब्लॉक मार्जिन</span>' +
                '<div class="wl-val-stack"><span class="wl-v-inr">' + fmtWlInr(snap.autoBlockedInr) + '</span><span class="wl-v-usd">' + fmtWlUsd(snap.autoBlockedInr) + '</span></div>' +
              '</div>' +
              '<div class="wl-metric-row wl-avail-row">' +
                '<span class="wl-avail-lbl">ऑटो-बॉट ट्रेड हेतु उपलब्ध</span>' +
                '<div class="wl-val-stack"><span class="wl-v-inr" style="color:#00FFAA;">' + fmtWlInr(snap.autoAvailInr) + '</span><span class="wl-v-usd">' + fmtWlUsd(snap.autoAvailInr) + '</span></div>' +
              '</div>' +
              '<button class="wl-sm-btn green" style="width:100%;" onclick="openWalletAnalyticsFor(\'auto\',event)">📊 ऑटो-बॉट वॉलेट PNL एनालिटिक्स देखें ↗</button>' +
              '<div class="bk-row" style="padding:5px 7px;">' +
                '<div><span class="bk-row-t">🔄 ऑटो-बॉट रीलोड ₹500</span><span class="bk-row-s">₹500 खत्म या 1 लॉट कम होने पर ही रीलोड</span></div>' +
                '<button class="bk-tog ' + (walletState.autoReload500 ? 'on' : '') + '" onclick="toggleDemoAutoReload(event,\'auto\')">' + (walletState.autoReload500 ? 'ON' : 'OFF') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          /* 3. Spot Wallet Card */
          '<div class="wl-card wl-click-card" onclick="openWalletSubView(\'spot\',event)">' +
            '<div class="wl-row-between">' +
              '<div style="display:flex;align-items:center;gap:6px;">' +
                '<span class="wl-dot-lbl strong">Spot Wallet</span>' +
                '<span style="color:#FFE047;font-size:14px;font-weight:900;">›</span>' +
              '</div>' +
              '<div class="wl-val-stack">' +
                '<span class="wl-v-inr">' + fmtWlInr(snap.spotBalanceInr) + '</span>' +
                '<span class="wl-v-usd">' + fmtWlUsd(snap.spotBalanceInr) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +

          /* 4. Fee Voucher Card */
          '<div class="wl-card wl-click-card" onclick="openWalletSubView(\'voucher\',event)">' +
            '<div class="wl-row-between">' +
              '<div style="display:flex;align-items:center;gap:6px;">' +
                '<span class="wl-dot-lbl strong">Fee Voucher</span>' +
                (walletState.voucherClaimed ? '<span class="wl-mini-pill up" style="font-size:8.5px;padding:1px 5px;">ACTIVE</span>' : '<span class="wl-mini-pill" style="font-size:8.5px;padding:1px 5px;color:#FFE047;border-color:#FFE047;">CLAIM</span>') +
              '</div>' +
              '<div class="wl-val-stack">' +
                '<span class="wl-v-inr">' + fmtWlInr(snap.feeVoucherInr) + '</span>' +
                '<span class="wl-v-usd">' + fmtWlUsd(snap.feeVoucherInr) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +

          /* 5. Conversion Rate Footer */
          '<div class="wl-footer-rate"><span>Conversion Rate: 1 USD = ₹' + USD_INR + '</span></div>';
        return;
      }

      /* ---------- TAB 2: LIVE POSITIONS (N) ---------- */
      if (walletTab === 'positions') {
        if (!snap.positions.length) {
          elWalletBody.innerHTML = '<div class="wl-empty">No open positions right now.<br><span style="color:#FFE047;">Chart par Long/Short 1:3 ya "+" se Market Order lagao!</span></div>';
          return;
        }
        elWalletBody.innerHTML = snap.positions.map(function(p) {
          var up = p.pnlInr >= 0;
          return '<div class="wl-item-card ' + (p.isLong ? 'long' : 'short') + '">' +
            '<div class="wl-row-between">' +
              '<div style="display:flex;align-items:center;gap:6px;">' +
                '<span style="font-size:13px;font-weight:900;color:#FFFFFF;">' + p.symId + '</span>' +
                '<span class="pos-side-tag ' + (p.isLong ? 'long' : 'short') + '">' + (p.isLong ? 'LONG' : 'SHORT') + ' ' + p.drawing.leverage + 'x</span>' +
                '<span class="wl-mini-pill">' + p.drawing.lots + ' Lots</span>' +
              '</div>' +
              '<div class="wl-val-stack">' +
                '<span class="wl-v-inr ' + (up ? 'up' : 'dn') + '">' + fmtWlInr(p.pnlInr, true) + '</span>' +
                '<span class="wl-v-usd ' + (up ? 'up' : 'dn') + '">' + fmtWlUsd(p.pnlInr, true) + ' (' + (p.roiPct >= 0 ? '+' : '') + p.roiPct.toFixed(1) + '%)</span>' +
              '</div>' +
            '</div>' +
            '<div class="wl-item-grid">' +
              '<div><span class="wl-ig-k">Entry</span><span class="wl-ig-v">' + fmtPrice(p.entry, p.symId, false) + '</span></div>' +
              '<div><span class="wl-ig-k">Mark Live</span><span class="wl-ig-v" style="color:#FFE047;">' + fmtPrice(p.livePx, p.symId, false) + '</span></div>' +
              '<div><span class="wl-ig-k">Margin</span><span class="wl-ig-v">' + fmtInr(p.mInr) + '</span></div>' +
              '<div><span class="wl-ig-k" style="color:#FF4D6A;">Stop Loss</span><span class="wl-ig-v" style="color:#FF4D6A;">' + fmtPrice(p.sl, p.symId, false) + '</span></div>' +
              '<div><span class="wl-ig-k" style="color:#00FFAA;">Target</span><span class="wl-ig-v" style="color:#00FFAA;">' + fmtPrice(p.tp, p.symId, false) + '</span></div>' +
              '<div><span class="wl-ig-k" style="color:#FF9F1C;">⚡ Liq Price</span><span class="wl-ig-v" style="color:#FF9F1C;">' + (p.liqPx > 0 ? ('$' + fmtPrice(p.liqPx, p.symId, false)) : 'None') + '</span></div>' +
            '</div>' +
            '<div class="wl-item-acts">' +
              '<button class="wl-sm-btn gold" onclick="walletJumpToChart(\'' + p.symId + '\',\'' + p.drawing.id + '\',event)">📈 Open Chart</button>' +
              '<button class="wl-sm-btn red" onclick="walletClosePos(\'' + p.symId + '\',\'' + p.drawing.id + '\',event)">✕ Close Position</button>' +
            '</div>' +
          '</div>';
        }).join('');
        return;
      }

      /* ---------- TAB 3: PENDING LIMIT ORDERS (N) ---------- */
      if (walletTab === 'orders') {
        if (!snap.limitOrders.length) {
          elWalletBody.innerHTML = '<div class="wl-empty">No pending limit orders.<br><span style="color:#FFE047;">Chart par hold karke "+" icon se Limit Order lagao!</span></div>';
          return;
        }
        elWalletBody.innerHTML = snap.limitOrders.map(function(item) {
          var o = item.drawing;
          var isL = o.side === 'long';
          return '<div class="wl-item-card ' + (isL ? 'long' : 'short') + '">' +
            '<div class="wl-row-between">' +
              '<div style="display:flex;align-items:center;gap:6px;">' +
                '<span style="font-size:13px;font-weight:900;color:#FFFFFF;">' + item.symId + '</span>' +
                '<span class="pos-side-tag ' + (isL ? 'long' : 'short') + '">' + (isL ? 'BUY LIMIT' : 'SELL LIMIT') + '</span>' +
              '</div>' +
              '<span style="font-family:monospace;font-size:11.5px;font-weight:900;color:#FFE047;">@ ' + fmtPrice(o.pts[0].p, item.symId, false) + '</span>' +
            '</div>' +
            '<div class="wl-item-grid">' +
              '<div><span class="wl-ig-k">Qty / Lots</span><span class="wl-ig-v">' + o.lots + ' Lots (' + o.leverage + 'x)</span></div>' +
              '<div><span class="wl-ig-k">Blocked</span><span class="wl-ig-v">' + fmtInr(o.marginInr) + '</span></div>' +
              '<div><span class="wl-ig-k">Live Px</span><span class="wl-ig-v">' + fmtPrice(item.livePx, item.symId, false) + '</span></div>' +
            '</div>' +
            '<div class="wl-item-acts">' +
              '<button class="wl-sm-btn green" onclick="walletFillOrd(\'' + item.symId + '\',\'' + o.id + '\',event)">⚡ Execute Now</button>' +
              '<button class="wl-sm-btn red" onclick="walletCancelOrd(\'' + item.symId + '\',\'' + o.id + '\',event)">✕ Cancel</button>' +
            '</div>' +
          '</div>';
        }).join('');
        return;
      }

      /* ---------- TAB 4: STOP ORDERS (SL / TP / STOP LIMIT) ---------- */
      if (walletTab === 'stops') {
        if (!snap.stopOrders.length) {
          elWalletBody.innerHTML = '<div class="wl-empty">No active stop orders.<br><span style="color:#FFE047;">Open positions ke SL/TP aur Stop-Limit orders yahan live dikhenge.</span></div>';
          return;
        }
        elWalletBody.innerHTML = snap.stopOrders.map(function(st) {
          var distPct = st.livePx > 0 ? (((st.triggerPx - st.livePx) / st.livePx) * 100) : 0;
          var isTp = st.kind === 'pos_tp';
          return '<div class="wl-item-card ' + (isTp ? 'long' : 'short') + '">' +
            '<div class="wl-row-between">' +
              '<div style="display:flex;align-items:center;gap:6px;">' +
                '<span style="font-size:12.5px;font-weight:900;color:#FFFFFF;">' + st.symId + '</span>' +
                '<span class="wl-mini-pill ' + (isTp ? 'up' : 'dn') + '">' + st.tag + '</span>' +
              '</div>' +
              '<span style="font-family:monospace;font-size:12px;font-weight:900;color:#FFE047;">Trigger: ' + fmtPrice(st.triggerPx, st.symId, false) + '</span>' +
            '</div>' +
            '<div class="wl-item-grid">' +
              '<div><span class="wl-ig-k">Order Type</span><span class="wl-ig-v">' + st.side + '</span></div>' +
              '<div><span class="wl-ig-k">Lots</span><span class="wl-ig-v">' + st.lots + ' Lots</span></div>' +
              '<div><span class="wl-ig-k">Dist vs Live</span><span class="wl-ig-v">' + (distPct >= 0 ? '+' : '') + distPct.toFixed(2) + '%</span></div>' +
            '</div>' +
            '<div class="wl-item-acts">' +
              (st.kind === 'stop_limit'
                ? '<button class="wl-sm-btn green" onclick="walletFillOrd(\'' + st.symId + '\',\'' + st.ordId + '\',event)">⚡ Trigger Now</button>' +
                  '<button class="wl-sm-btn red" onclick="walletCancelOrd(\'' + st.symId + '\',\'' + st.ordId + '\',event)">✕ Cancel</button>'
                : '<button class="wl-sm-btn gold" onclick="walletJumpToChart(\'' + st.symId + '\',\'' + st.posId + '\',event)">⇅ Adjust on Chart</button>') +
            '</div>' +
          '</div>';
        }).join('');
        return;
      }

      /* ---------- TAB 5: AUTOMATIONS (AUTO TSL / AUTO TP / 4 STRATEGIES) ---------- */
      if (walletTab === 'automations') {
        var actP = getActivePosition();
        var curSt = actP ? actP.strategy : posCfg.strategy;
        var tslOn = actP ? !!actP.autoTrail : !!posCfg.autoTrail;
        var extOn = actP ? !!actP.autoExtend : !!posCfg.autoExtend;
        elWalletBody.innerHTML =
          '<div class="wl-card">' +
            '<div class="wl-row-between" style="margin-bottom:8px;">' +
              '<span class="wl-dot-lbl strong">ऑटो-ट्रेडिंग और रिस्क गार्ड</span>' +
              '<span class="wl-mini-pill ' + (typeof autoTrade !== 'undefined' && autoTrade.enabled ? 'up' : '') + '">' + (typeof autoTrade !== 'undefined' && autoTrade.enabled ? 'BOT चालू' : 'STEP 1 READY') + '</span>' +
            '</div>' +
            '<div class="wl-item-acts" style="margin-bottom:9px;">' +
              '<button class="wl-sm-btn green" onclick="closeWalletModal(event);toggleAutoTradePanel(event);">🤖 ऑटो-ट्रेड कंट्रोल पैनल खोलें</button>' +
            '</div>' +
            '<div class="wl-item-acts" style="margin-bottom:10px;">' +
              '<button class="wl-sm-btn ' + (tslOn ? 'green' : '') + '" onclick="walletToggleAuto(\'trail\',event)">' + (tslOn ? '🛡 Auto Trailing SL: ON' : '🛡 Auto Trailing SL: OFF') + '</button>' +
              '<button class="wl-sm-btn ' + (extOn ? 'gold' : '') + '" onclick="walletToggleAuto(\'extend\',event)">' + (extOn ? '🚀 Auto TP Boost: ON' : '🚀 Auto TP Boost: OFF') + '</button>' +
            '</div>' +
            '<div class="wl-row-between" style="margin-bottom:6px;">' +
              '<span style="font-size:10px;font-weight:900;color:#FFE047;">दोनों ऑटो-बॉट रणनीति (डेमो + रियल Delta)</span>' +
              '<button class="bk-btn green" style="height:21px;padding:0 7px;font-size:9px;" onclick="enableBothStrategiesEverywhere(event)">✓ दोनों चालू</button>' +
            '</div>' +
            (typeof AT_STRAT_META !== 'undefined' ? AT_STRAT_META.map(function(st) {
              var stOn = !!(typeof autoTrade !== 'undefined' && autoTrade.strategies && autoTrade.strategies[st.id]);
              return '<button class="at-strat-row ' + (stOn ? 'on' : '') + '" style="margin-bottom:5px;" onclick="toggleAtStrategy(\'' + st.id + '\',event);renderWalletPanel();">' +
                '<div><span class="at-strat-n">' + st.icon + ' ' + st.name + '</span><span class="at-strat-d">' + st.desc + '</span></div>' +
                '<span class="at-strat-chk">' + (stOn ? '✓ चालू' : 'बंद') + '</span>' +
              '</button>';
            }).join('') : '') +
            '<div style="font-size:10px;font-weight:800;color:#CBD5E1;text-transform:uppercase;margin:8px 0 6px;">चार्ट ऑटो 1:3 SL/TP इंजन</div>' +
            ['both', 'dsmautobot', 'st1001'].map(function(sk) {
              var titles = {
                both: ['⚡ दोनों (DSMAUTOBOT + ST 100,1)', 'ऑपरेटर स्ट्रक्चर और सुपरट्रेंड (10, 2) दोनों सक्रिय'],
                dsmautobot: ['🧠 DSMAUTOBOT प्रो', 'ऑपरेटर + लिक्विडिटी + कैंडल साइकोलॉजी SL/TP'],
                st1001: ['🚀 सुपरट्रेंड (10, 2)', 'लाइव ST(100, 1) बैंड पर SL, 1:3 टारगेट और ट्रेलिंग']
              };
              return '<button class="strat-opt ' + (curSt === sk ? 'active' : '') + '" onclick="walletPickStrat(\'' + sk + '\',event)">' +
                '<div><span class="strat-name">' + titles[sk][0] + '</span><span class="strat-sub">' + titles[sk][1] + '</span></div>' +
                '<span class="strat-tag">' + (curSt === sk ? 'चालू' : 'चुनें') + '</span>' +
              '</button>';
            }).join('') +
          '</div>';
      } else if (walletTab === 'specs') {
        elWalletBody.innerHTML =
          build3SplitPanelHtml('chart', snap.availInr, '33.33% × 3 कम्पाउंडिंग (चार्ट वॉलेट)') +
          buildContractSpecsSectionHtml('wallet', snap.availInr, 'डेल्टा कॉन्ट्रैक्ट नियम व ऑटो लॉट (चार्ट वॉलेट)', false);
      }
    }

    /* ---------- WALLET EXPORTED HANDLERS ---------- */
    window.toggleWalletModal = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      walletOpen = !walletOpen;
      if (walletOpen) {
        closeAllPopovers();
        closeDrawSettings();
        closeAutoStratPop();
        if (typeof optState !== 'undefined' && optState.open) closeOptionChain();
        if (typeof autoTradeOpen !== 'undefined' && autoTradeOpen) closeAutoTradePanel();
        if (typeof calcOpen !== 'undefined' && calcOpen) closeCalcPanel();
        if (typeof newsOpen !== 'undefined' && newsOpen) closeNewsPanel();
        if (typeof brokerOpen !== 'undefined' && brokerOpen) closeBrokerPanel();
        walletSubView = null;
        if (elWalletBtn) elWalletBtn.classList.add('active');
        if (elWalletPanel) elWalletPanel.classList.toggle('patti-closed', !pattiOpen);
        if (elWalletBackdrop) elWalletBackdrop.classList.add('open');
        renderWalletPanel();
        if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
      } else {
        closeWalletModal();
      }
    };

    function closeWalletModal(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      walletOpen = false;
      walletSubView = null;
      if (elWalletBtn) elWalletBtn.classList.remove('active');
      if (elWalletBackdrop) elWalletBackdrop.classList.remove('open');
    }
    window.closeWalletModal = closeWalletModal;

    window.setWalletTab = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      walletTab = tab;
      walletSubView = null;
      renderWalletPanel();
    };

    window.openWalletSubView = function(view, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      walletSubView = (walletSubView === view && view === 'history') ? null : view;
      if (view === 'analytics' && !walletAnalyticsScope) walletAnalyticsScope = 'all';
      renderWalletPanel();
    };

    window.setWalletAnalyticsScope = function(scope, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      walletAnalyticsScope = (scope === 'manual' || scope === 'auto') ? scope : 'all';
      walletSubView = 'analytics';
      renderWalletPanel();
    };

    window.openWalletAnalyticsFor = function(scope, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      walletAnalyticsScope = (scope === 'manual' || scope === 'auto') ? scope : 'all';
      if (!walletOpen) {
        if (typeof closeAutoTradePanel === 'function' && autoTradeOpen) closeAutoTradePanel();
        if (typeof toggleWalletModal === 'function') toggleWalletModal();
      }
      walletSubView = 'analytics';
      renderWalletPanel();
    };

    window.toggleWalletPrivacy = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      walletState.hideBalances = !walletState.hideBalances;
      saveWalletState();
      renderWalletPanel();
    };

    window.toggleFnoAccordion = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      walletState.fnoExpanded = !walletState.fnoExpanded;
      saveWalletState();
      renderWalletPanel();
    };

    window.onWlDepAmtInput = function() {
      var inp = document.getElementById('wlDepInp');
      var prev = document.getElementById('wlDepUsdPrev');
      if (inp && prev) {
        var v = Math.max(0, Number(inp.value) || 0);
        prev.textContent = '≈ $' + (v / USD_INR).toFixed(2);
      }
    };

    window.setWlDepAmt = function(amt, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var inp = document.getElementById('wlDepInp');
      if (inp) { inp.value = amt; window.onWlDepAmtInput(); }
    };

    window.confirmWalletDeposit = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var inp = document.getElementById('wlDepInp');
      var tgt = document.getElementById('wlDepTarget');
      var amt = Math.max(0, Number(inp ? inp.value : 0) || 0);
      if (amt < 100) { showSmartToast('कम से कम ₹100 जोड़ें'); return; }
      var depMode = tgt ? tgt.value : 'manual';
      if (depMode === 'spot') walletState.spotBalanceInr = Number((walletState.spotBalanceInr + amt).toFixed(2));
      else if (depMode === 'fno') walletState.fnoBalanceInr = Number((walletState.fnoBalanceInr + amt).toFixed(2));
      else walletState.manualBalanceInr = Number(((walletState.manualBalanceInr != null ? walletState.manualBalanceInr : 500) + amt).toFixed(2));
      walletState.history.unshift({
        id: 'TX' + Date.now(),
        type: 'deposit',
        title: depMode === 'spot' ? 'Added to Spot Wallet' : (depMode === 'fno' ? '🤖 ऑटो-बॉट वॉलेट में जोड़ा' : '👤 मैनुअल वॉलेट में जोड़ा'),
        amountInr: amt,
        ts: Date.now(),
        meta: 'Instant Deposit · $' + (amt / USD_INR).toFixed(2)
      });
      saveWalletState();
      walletSubView = null;
      walletTab = 'balances';
      renderWalletPanel();
      if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
      showSmartToast('✓ +₹' + amt.toLocaleString('en-IN') + ' added successfully!');
    };

    window.setWlWdMax = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var snap = getPortfolioSnapshot();
      var inp = document.getElementById('wlWdInp');
      if (inp) inp.value = Math.floor(snap.availableInr);
    };

    window.setWlWdPct = function(pct, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var snap = getPortfolioSnapshot();
      var inp = document.getElementById('wlWdInp');
      if (inp) inp.value = Math.floor(snap.availableInr * pct);
    };

    window.confirmWalletWithdraw = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var snap = getPortfolioSnapshot();
      var inp = document.getElementById('wlWdInp');
      var amt = Math.max(0, Number(inp ? inp.value : 0) || 0);
      if (amt < DSM_BANK_MIN_WITHDRAW_INR) { showSmartToast('⛔ न्यूनतम निकासी सीमा ₹500 है (अधिकतम असीमित)'); return; }
      if (amt > snap.availableInr + 0.01) { showSmartToast('उपलब्ध मार्जिन से अधिक राशि है!'); return; }
      walletState.manualBalanceInr = Math.max(0, Number(((walletState.manualBalanceInr != null ? walletState.manualBalanceInr : 500) - amt).toFixed(2)));
      walletState.history.unshift({
        id: 'TX' + Date.now(),
        type: 'withdraw',
        title: 'Bank Withdrawal (FNO)',
        amountInr: -amt,
        ts: Date.now(),
        meta: 'Processed · $' + (amt / USD_INR).toFixed(2)
      });
      saveWalletState();
      walletSubView = null;
      walletTab = 'balances';
      renderWalletPanel();
      showSmartToast('↗ ₹' + amt.toLocaleString('en-IN') + ' withdrawn!');
    };

    window.confirmSpotTransfer = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var snap = getPortfolioSnapshot();
      var dirEl = document.getElementById('wlTrDir');
      var inp = document.getElementById('wlTrInp');
      var amt = Math.max(0, Number(inp ? inp.value : 0) || 0);
      var dir = dirEl ? dirEl.value : 'fno2spot';
      if (amt < 10) { showSmartToast('सही राशि दर्ज करें'); return; }
      if (dir === 'fno2spot') {
        if (amt > snap.availableInr + 0.01) { showSmartToast('FNO उपलब्ध बैलेंस कम है'); return; }
        walletState.fnoBalanceInr = Number((walletState.fnoBalanceInr - amt).toFixed(2));
        walletState.spotBalanceInr = Number((walletState.spotBalanceInr + amt).toFixed(2));
        walletState.history.unshift({ id: 'TX' + Date.now(), type: 'transfer', title: 'Transfer FNO → Spot', amountInr: amt, ts: Date.now(), meta: 'Internal Zero-Fee' });
      } else {
        if (amt > walletState.spotBalanceInr + 0.01) { showSmartToast('स्पॉट बैलेंस कम है'); return; }
        walletState.spotBalanceInr = Number((walletState.spotBalanceInr - amt).toFixed(2));
        walletState.fnoBalanceInr = Number((walletState.fnoBalanceInr + amt).toFixed(2));
        walletState.history.unshift({ id: 'TX' + Date.now(), type: 'transfer', title: 'Transfer Spot → FNO', amountInr: amt, ts: Date.now(), meta: 'Internal Zero-Fee' });
      }
      saveWalletState();
      renderWalletPanel();
      showSmartToast('⇄ ₹' + amt.toLocaleString('en-IN') + ' transferred!');
    };

    window.claimFeeVoucher = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (walletState.voucherClaimed) return;
      walletState.voucherClaimed = true;
      walletState.feeVoucherInr = Number((walletState.feeVoucherInr + 500).toFixed(2));
      walletState.history.unshift({ id: 'TX' + Date.now(), type: 'voucher', title: 'Welcome Fee Voucher Claimed', amountInr: 500, ts: Date.now(), meta: 'Fee Offset Credit · $5.88' });
      saveWalletState();
      renderWalletPanel();
      showSmartToast('🎁 ₹500 Fee Voucher credited!');
    };

    window.walletJumpToChart = function(symId, drawId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      closeWalletModal();
      if (symId !== currentSym) window.selectSym(symId);
      setTimeout(function() {
        selectedId = drawId;
        activePosId = drawId;
        renderDrawings();
        updatePosDock();
        positionFloatBar(true);
      }, 60);
    };

    window.walletClosePos = function(symId, posId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      closeWalletModal();
      if (symId !== currentSym) window.selectSym(symId);
      setTimeout(function() {
        selectedId = posId;
        activePosId = posId;
        window.openPsychologyGuard();
      }, 80);
    };

    window.walletFillOrd = function(symId, ordId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (symId !== currentSym) window.selectSym(symId);
      fillLimitOrderNow(ordId, false);
      renderWalletPanel();
    };

    window.walletCancelOrd = function(symId, ordId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var list = drawingsBySym[symId] || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === ordId) { list.splice(i, 1); break; }
      }
      saveDrawings();
      renderDrawings();
      renderPendingLimitDocks();
      renderWalletPanel();
      showSmartToast('Order Cancelled');
    };

    window.walletToggleAuto = function(kind, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (kind === 'trail') window.togglePosAutoTrail(ev);
      else window.togglePosAutoExtend(ev);
      renderWalletPanel();
    };

    window.walletPickStrat = function(sk, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.applyAutoStrategy(sk, ev);
      renderWalletPanel();
    };


    /* ================= REALISTIC LIVE-CANDLE BAR REPLAY ENGINE (ALL TIMEFRAMES) ================= */
    var elReplayBtn = document.getElementById('replayBtn');
    var elReplayBar = document.getElementById('replayBar');
    var elRplDot = document.getElementById('rplDot');
    var elRplStateTxt = document.getElementById('rplStateTxt');
    var elRplCutBtn = document.getElementById('rplCutBtn');
    var elRplQuick30Btn = document.getElementById('rplQuick30Btn');
    var elRplPlayBtn = document.getElementById('rplPlayBtn');
    var elRplStepBtn = document.getElementById('rplStepBtn');
    var elRplSpeedSel = document.getElementById('rplSpeedSel');
    var elRplInfoTxt = document.getElementById('rplInfoTxt');

    var replayState = {
      active: false,
      phase: 'off', /* 'off' | 'cut' | 'paused' | 'playing' */
      allCandles: [],
      futureCandles: [],
      cutPreviewIdx: -1,
      cutPreviewY: -1,
      curTarget: null,
      tickPath: [],
      tickIdx: 0,
      speed: '1', /* 'real' | '0.5' | '1' | '2' | '5' | '10' */
      timer: null,
      remainSec: 0,
      simTime: 0,
      pendingTfSync: false,
      wasPlayingBeforeTf: false
    };

    function pauseReplayTimer() {
      if (replayState.timer) { clearTimeout(replayState.timer); replayState.timer = null; }
    }

    /* Generate realistic intra-candle live tick path (exact Open -> organic Wicks/Swings -> High & Low -> exact Close) */
    function buildCandleTickPath(c, steps) {
      var o = c.open, h = c.high, l = c.low, cl = c.close;
      var dec = getSymObj().dec;
      var isBull = cl >= o;
      var rng = Math.max(0.0001, h - l);
      var path = [];

      /* Key waypoints mirroring genuine market candle formation:
         Bull candle: Open -> dip to Low -> rally to High -> settle to Close
         Bear candle: Open -> push to High -> drop to Low -> settle to Close */
      var firstExt = isBull ? l : h;
      var secondExt = isBull ? h : l;
      var wp1 = Math.max(3, Math.round(steps * (0.20 + Math.random() * 0.14)));
      var wp2 = Math.max(wp1 + 4, Math.round(steps * (0.68 + Math.random() * 0.15)));
      if (wp2 >= steps - 1) wp2 = steps - 2;

      for (var i = 0; i <= steps; i++) {
        var baseP;
        if (i === 0) baseP = o;
        else if (i === wp1) baseP = firstExt;
        else if (i === wp2) baseP = secondExt;
        else if (i === steps) baseP = cl;
        else if (i < wp1) {
          var f1 = i / wp1;
          baseP = o + (firstExt - o) * (0.5 - 0.5 * Math.cos(Math.PI * f1));
        } else if (i < wp2) {
          var f2 = (i - wp1) / (wp2 - wp1);
          baseP = firstExt + (secondExt - firstExt) * f2;
          /* Add realistic mid-candle pullback/oscillation wave */
          baseP += Math.sin(f2 * Math.PI * 3) * rng * 0.09;
        } else {
          var f3 = (i - wp2) / Math.max(1, (steps - wp2));
          baseP = secondExt + (cl - secondExt) * f3;
        }

        /* Add organic live market micro-fluctuation on non-anchor ticks */
        if (i > 0 && i < steps && i !== wp1 && i !== wp2) {
          baseP += (Math.random() - 0.5) * rng * 0.14;
        }
        /* Strictly clamp inside candle's authentic [low, high] */
        baseP = Math.max(l, Math.min(h, baseP));
        path.push(Number(baseP.toFixed(dec)));
      }
      return path;
    }

    function getReplayTickSpec() {
      var tfSec = getTfObj().sec || 300;
      var rawSpd = replayState.speed === 'real' ? 1 : Number(replayState.speed);
      var spd = Math.max(0.5, Math.min(5000, isFinite(rawSpd) && rawSpd > 0 ? rawSpd : 1));
      /* v65 TRUE 1x to 5000x SPEED: Zero artificial 70ms floor!
         - 1x..100x: Smooth authentic O->L/H->C intra-candle formation
         - 101x..5000x: Exact proportional multi-candle stepping per 24ms frame! */
      var rawCandleMs = (tfSec * 1000) / spd;
      if (rawCandleMs < 26) {
        var barsPerFrame = Math.max(1, Math.min(80, Math.round(26 / Math.max(0.3, rawCandleMs))));
        return { steps: 3, tickMs: 24, candleMs: rawCandleMs, spd: spd, fastBatch: barsPerFrame };
      }
      var targetTickMs;
      if (rawCandleMs >= 60000) targetTickMs = Math.max(250, Math.min(850, Math.round(850 / Math.min(3, spd))));
      else if (rawCandleMs >= 10000) targetTickMs = 160;
      else if (rawCandleMs >= 2000) targetTickMs = 80;
      else if (rawCandleMs >= 450) targetTickMs = 42;
      else targetTickMs = 20;

      var steps = Math.max(3, Math.min(3600, Math.round(rawCandleMs / targetTickMs)));
      var exactTickMs = Math.max(16, Math.round(rawCandleMs / steps));
      return { steps: steps, tickMs: exactTickMs, candleMs: rawCandleMs, spd: spd, fastBatch: 0 };
    }

    function updateReplayBarUi() {
      if (!elReplayBar) return;
      elReplayBar.classList.toggle('open', replayState.active);
      if (document.body) document.body.classList.toggle('v65-replay-open', !!replayState.active);
      if (elReplayBtn) elReplayBtn.classList.toggle('active', replayState.active);
      if (!replayState.active) return;

      var isCut = replayState.phase === 'cut';
      var isPlaying = replayState.phase === 'playing';

      elRplDot.classList.toggle('live', isPlaying);
      elRplStateTxt.textContent = isCut ? 'CUT POINT' : (isPlaying ? ('REPLAY ' + currentTf) : ('PAUSED ' + currentTf));
      elRplQuick30Btn.style.display = isCut ? 'inline-flex' : 'none';
      elRplPlayBtn.style.display = isCut ? 'none' : 'inline-flex';
      elRplStepBtn.style.display = isCut ? 'none' : 'inline-flex';
      elRplSpeedSel.style.display = 'inline-flex';

      elRplPlayBtn.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
      elRplPlayBtn.classList.toggle('paused', !isPlaying);
      elRplSpeedSel.value = String(replayState.speed);

      if (isCut) {
        var pv = (replayState.cutPreviewIdx >= 0 && replayState.cutPreviewIdx < candles.length)
          ? fmtIstTime(candles[replayState.cutPreviewIdx].time)
          : 'Tap candle to cut';
        elRplInfoTxt.textContent = pv;
      } else {
        var remCount = replayState.futureCandles.length + (replayState.curTarget ? 1 : 0);
        var curT = candles.length ? fmtIstTime(candles[candles.length - 1].time) : '--';
        elRplInfoTxt.textContent = curT + ' · ' + remCount + ' left';
      }
    }

    function updateReplayCutPreviewAt(screenX, screenY) {
      if (!candles.length) return;
      var tRaw = xToTime(screenX);
      var idx = Math.max(5, Math.min(candles.length - 2, Math.round(timeToLogical(tRaw))));
      replayState.cutPreviewIdx = idx;
      if (typeof screenY === 'number' && isFinite(screenY)) {
        replayState.cutPreviewY = screenY;
      } else {
        var cY = priceToY(candles[idx].close);
        replayState.cutPreviewY = (cY !== null && isFinite(cY)) ? cY : (getPlotBounds().plotH * 0.5);
      }
      updateHudCandle(candles[idx]);
      updateReplayBarUi();
      renderDrawings();
    }

    function drawReplayCutOverlay(ctx, b) {
      if (!replayState.active || replayState.phase !== 'cut' || !candles.length) return;
      var idx = replayState.cutPreviewIdx;
      if (idx < 0 || idx >= candles.length) idx = Math.max(5, candles.length - 30);
      var cutC = candles[idx];
      var cx = timeToX(cutC.time);
      if (cx === null || !isFinite(cx)) return;
      var rawCy = (replayState.cutPreviewY > 0 && isFinite(replayState.cutPreviewY))
        ? replayState.cutPreviewY
        : priceToY(cutC.close);
      var cy = Math.max(12, Math.min(b.plotH - 12, isFinite(rawCy) ? rawCy : (b.plotH * 0.5)));

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();

      ctx.fillStyle = 'rgba(255, 122, 24, 0.08)';
      ctx.fillRect(cx, 0, Math.max(0, b.plotW - cx), b.plotH);

      /* EXACT SAME Live 2-Line Crosshair (Horizontal Price Line + Vertical Cut Time Line + Crisp Center Hair) */
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
      ctx.lineWidth = 1.35;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(b.plotW, cy);
      ctx.stroke();

      ctx.strokeStyle = '#FFE047';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, b.plotH);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = '#FFE047';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy);
      ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy + 7);
      ctx.stroke();

      var lbl = '✂ टैप करके रीप्ले शुरू करें · ' + fmtIstTime(cutC.time);
      ctx.font = '900 10px ui-monospace, monospace';
      var tw = ctx.measureText(lbl).width + 14;
      var bx = Math.max(8, Math.min(b.plotW - tw - 8, cx - tw * 0.5));
      ctx.fillStyle = '#FFE047';
      ctx.fillRect(bx, 48, tw, 18);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, 48, tw, 18);
      ctx.fillStyle = '#000000';
      ctx.fillText(lbl, bx + 7, 60.5);
      ctx.restore();

      var pVal = yToPrice(cy);
      if (isFinite(pVal) && elXhPrice) {
        elXhPrice.textContent = fmtPrice(pVal, currentSym, false);
        elXhPrice.style.background = '#0B0F19';
        elXhPrice.style.borderColor = '#FFE047';
        elXhPrice.style.color = '#FFFFFF';
        elXhPrice.style.width = b.axisW + 'px';
        elXhPrice.style.top = Math.max(14, Math.min(b.plotH - 14, cy)) + 'px';
        elXhPrice.style.display = 'block';
      }
      if (elXhTime) {
        elXhTime.textContent = fmtIstTime(cutC.time);
        elXhTime.style.background = '#0B0F19';
        elXhTime.style.borderColor = '#FFE047';
        elXhTime.style.color = '#FFFFFF';
        elXhTime.style.left = Math.max(42, Math.min(b.plotW - 42, cx)) + 'px';
        elXhTime.style.display = 'block';
      }
      if (typeof renderInspectBubble === 'function') renderInspectBubble(idx);
    }

    function startNextReplayCandle() {
      if (!replayState.futureCandles.length) {
        pauseReplayTimer();
        replayState.curTarget = null;
        replayState.phase = 'paused';
        replayState.remainSec = 0;
        updateReplayBarUi();
        updateLiveOverlay();
        showSmartToast('✅ Replay completed! All candles replayed');
        return false;
      }
      var target = replayState.futureCandles.shift();
      var spec = getReplayTickSpec();
      replayState.curTarget = target;
      replayState.tickPath = buildCandleTickPath(target, spec.steps);
      replayState.tickIdx = 0;
      replayState.simTime = target.time;
      replayState.remainSec = getTfObj().sec || 300;

      /* Spawn brand-new candle right at its exact Opening price (just like a real candle opening!) */
      var openBar = {
        time: target.time,
        open: target.open,
        high: target.open,
        low: target.open,
        close: target.open,
        volume: Math.max(1, Math.round((target.volume || 100) * 0.04))
      };
      rawCandles.push(openBar);
      if (isMainRenkoMode()) {
        dsmSyncRenkoLiveTick(openBar.open, openBar.time, openBar.volume, false);
        applyReplayTickVisuals(openBar, false);
      } else {
        candles.push(openBar);
        if (candleSeries) { candleSeries.update({ time: openBar.time, open: openBar.open, high: openBar.high, low: openBar.low, close: openBar.close }); syncMainVolumeBar(openBar); }
        applyReplayTickVisuals(openBar, false);
      }
      return true;
    }

    function applyReplayTickVisuals(curBar, isCandleClose) {
      var s = getSymObj();
      s.price = curBar.close;
      if (s.open24 > 0) s.chg24 = ((curBar.close - s.open24) / s.open24) * 100;
      updateSymMenuRowDom(currentSym);

      checkPendingLimitFills(curBar.close);
      runPositionAutoTrail();
      if (typeof onReplayAutoBotTick === 'function') onReplayAutoBotTick(curBar, !!isCandleClose);
      if (typeof window.v65SyncReplayToExtraPanes === 'function') window.v65SyncReplayToExtraPanes(curBar, !!isCandleClose);
      if (typeof onV59ReplayTick === 'function') onV59ReplayTick(curBar, !!isCandleClose);
      if (typeof onAutoTradeMarketTick === 'function') onAutoTradeMarketTick(curBar.close, !!isCandleClose);
      updateHudTop();
      if (loState.open) {
        elLoLiveSub.textContent = 'Replay Live: $' + fmtPrice(s.price, currentSym, false) + ' · ₹' + USD_INR + '/$';
        if (loState.orderType === 'market') syncLoTicketUi();
      }
      if (!isHovering && !inspectState.active) updateHudCandle(curBar);
      if (!lwChart) drawFallback();
      updateLiveOverlay();
      renderDrawings();
      updatePosDock();
      if (walletOpen) renderWalletLiveNumbers();
      onUnderlyingLiveTickForExtras(currentSym, curBar.close);
      updateReplayBarUi();
    }

    function scheduleNextReplayTick() {
      pauseReplayTimer();
      if (!replayState.active || replayState.phase !== 'playing') return;

      if (typeof window.v70MaybeStreamNextReplayChunk === 'function') window.v70MaybeStreamNextReplayChunk();
      if (!replayState.curTarget) {
        if (!startNextReplayCandle()) return;
      }

      var spec = getReplayTickSpec();
      if (spec.fastBatch && spec.fastBatch >= 1) {
        replayState.timer = setTimeout(function() {
          replayState.timer = null;
          if (!replayState.active || replayState.phase !== 'playing') return;
          var isRnkFast = isMainRenkoMode();
          var processed = 0;
          var lastBarDone = null;
          while (processed < spec.fastBatch) {
            var nxtBar = replayState.curTarget || (replayState.futureCandles.length ? replayState.futureCandles.shift() : null);
            replayState.curTarget = null;
            replayState.tickPath = [];
            replayState.tickIdx = 0;
            if (!nxtBar) break;
            rawCandles.push({ time: nxtBar.time, open: nxtBar.open, high: nxtBar.high, low: nxtBar.low, close: nxtBar.close, volume: nxtBar.volume || 0 });
            if (isRnkFast) {
              /* Authentic O -> L/H -> C path inside Renko even at high speed! */
              var isB = nxtBar.close >= nxtBar.open;
              dsmSyncRenkoLiveTick(isB ? nxtBar.low : nxtBar.high, nxtBar.time, (nxtBar.volume || 0) * 0.3, false);
              dsmSyncRenkoLiveTick(isB ? nxtBar.high : nxtBar.low, nxtBar.time, (nxtBar.volume || 0) * 0.6, false);
              dsmSyncRenkoLiveTick(nxtBar.close, nxtBar.time, nxtBar.volume || 0, true);
            } else {
              candles.push({ time: nxtBar.time, open: nxtBar.open, high: nxtBar.high, low: nxtBar.low, close: nxtBar.close, volume: nxtBar.volume || 0 });
              if (candleSeries) { candleSeries.update({ time: nxtBar.time, open: nxtBar.open, high: nxtBar.high, low: nxtBar.low, close: nxtBar.close }); syncMainVolumeBar(nxtBar); }
            }
            if (typeof onReplayAutoBotTick === 'function') onReplayAutoBotTick(nxtBar, true);
            if (typeof window.v65SyncReplayToExtraPanes === 'function') window.v65SyncReplayToExtraPanes(nxtBar, true);
            lastBarDone = nxtBar;
            processed++;
          }
          if (lastBarDone) {
            replayState.simTime = lastBarDone.time;
            replayState.remainSec = 0;
            if (!isRnkFast) computeSupertrend10_2();
            applyReplayTickVisuals(lastBarDone, true);
          }
          if (!replayState.futureCandles.length) {
            replayState.phase = 'paused';
            updateReplayBarUi();
            showSmartToast('✅ पूरा रीप्ले समाप्त हुआ!');
            return;
          }
          scheduleNextReplayTick();
        }, spec.tickMs);
        return;
      }
      replayState.timer = setTimeout(function() {
        replayState.timer = null;
        if (!replayState.active || replayState.phase !== 'playing') return;

        var target = replayState.curTarget;
        var path = replayState.tickPath;
        if (!target || !path.length) {
          scheduleNextReplayTick();
          return;
        }

        replayState.tickIdx++;
        var total = path.length - 1;
        var curRaw = rawCandles[rawCandles.length - 1];
        var curBar = candles[candles.length - 1];

        if (replayState.tickIdx >= total) {
          /* Exact Authentic Candle Close (00:00:00) on that Timeframe! */
          if (curRaw) { curRaw.high = target.high; curRaw.low = target.low; curRaw.close = target.close; curRaw.volume = target.volume; }
          replayState.remainSec = 0;
          if (isMainRenkoMode()) {
            dsmSyncRenkoLiveTick(target.close, target.time, target.volume, true);
            applyReplayTickVisuals(curRaw || target, true);
          } else {
            curBar.high = target.high; curBar.low = target.low; curBar.close = target.close; curBar.volume = target.volume;
            if (candleSeries) { candleSeries.update({ time: curBar.time, open: curBar.open, high: curBar.high, low: curBar.low, close: curBar.close }); syncMainVolumeBar(curBar); }
            computeSupertrend10_2();
            applyReplayTickVisuals(curBar, true);
          }
          replayState.curTarget = null;
          replayState.tickPath = [];
          replayState.tickIdx = 0;
          scheduleNextReplayTick();
          return;
        }

        /* Intra-candle Live Price Tick */
        var px = path[replayState.tickIdx];
        var frac = replayState.tickIdx / Math.max(1, total);
        var tfSec = getTfObj().sec || 300;
        replayState.remainSec = Math.max(1, Math.round(tfSec * (1 - frac)));
        if (curRaw) {
          curRaw.close = px;
          if (px > curRaw.high) curRaw.high = px;
          if (px < curRaw.low) curRaw.low = px;
          curRaw.volume = Math.round((target.volume || 100) * frac);
        }

        if (isMainRenkoMode()) {
          var ghostChanged = dsmSyncRenkoLiveTick(px, target.time, Math.max(1, Math.round((target.volume || 100) / Math.max(1, total))), false);
          applyReplayTickVisuals(candles[candles.length - 1] || curRaw, !!ghostChanged);
        } else {
          curBar.close = px;
          if (px > curBar.high) curBar.high = px;
          if (px < curBar.low) curBar.low = px;
          curBar.volume = Math.round((target.volume || 100) * frac);
          if (candleSeries) { candleSeries.update({ time: curBar.time, open: curBar.open, high: curBar.high, low: curBar.low, close: curBar.close }); syncMainVolumeBar(curBar); }
          applyReplayTickVisuals(curBar, false);
        }
        scheduleNextReplayTick();
      }, spec.tickMs);
    }

    function commitReplayCutAt(cutIdx) {
      var full = replayState.allCandles.length ? replayState.allCandles : candles.slice();
      if (full.length < 10) {
        showSmartToast('रीप्ले के लिए और कैंडल लोड होने दें');
        return;
      }
      var idx = Math.max(5, Math.min(full.length - 2, cutIdx));
      replayState.allCandles = full.slice();
      rawCandles = full.slice(0, idx + 1);
      replayState.futureCandles = full.slice(idx + 1);
      replayState.curTarget = null;
      replayState.tickPath = [];
      replayState.tickIdx = 0;
      replayState.simTime = rawCandles[rawCandles.length - 1].time;
      replayState.remainSec = getTfObj().sec || 300;
      replayState.cutPreviewY = -1;
      replayState.phase = 'playing';
      if (elCib) elCib.classList.remove('open');

      if (isMainRenkoMode()) {
        candles = dsmBuildOriginalRenko(rawCandles, getSymObj());
      } else {
        candles = rawCandles.slice();
      }

      setChartInteractive(true);
      computeSupertrend10_2();
      if (typeof window.v70ResetExtraPanesToReplayCut === 'function') window.v70ResetExtraPanesToReplayCut(replayState.simTime);

      if (lwChart && candleSeries) {
        candleSeries.setData(candles.map(dsmMapBarForLw));
        syncMainVolumeAll();
        var n = candles.length;
        if (n > 55) lwChart.timeScale().setVisibleLogicalRange({ from: n - 55, to: n + 14 });
      } else {
        drawFallback();
      }

      /* Auto-enable Replay Auto-Bot (DSMAUTOBOT + ST 100,1) on normal Replay start unless user explicitly turned it OFF */
      if (!rplBot.enabled && !rplBot.userPausedBot) {
        rbResetSession(replayState.futureCandles.length, candles[candles.length - 1].time);
        rplBot.enabled = true;
        syncReplayBotChrome();
      }
      applyReplayTickVisuals(candles[candles.length - 1], false);
      if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
      showSmartToast('▶ रीप्ले शुरू (' + currentTf + ' · ' + rplBot.leverage + 'x · ' + replayState.futureCandles.length + ' कैंडल)');
      scheduleNextReplayTick();
    }

    function exitReplayModeSilently() {
      pauseReplayTimer();
      replayState.active = false;
      replayState.phase = 'off';
      replayState.curTarget = null;
      replayState.tickPath = [];
      replayState.tickIdx = 0;
      replayState.futureCandles = [];
      replayState.pendingTfSync = false;
      replayState.cutPreviewY = -1;
      if (elCib && !inspectState.active) elCib.classList.remove('open');
      setChartInteractive(true);
      if (elReplayBar) elReplayBar.classList.remove('open');
      if (elReplayBtn) elReplayBtn.classList.remove('active');
      if (typeof onExitReplayBotCleanup === 'function') onExitReplayBotCleanup();
    }

    /* ---------- BAR REPLAY EXPORTED HANDLERS ---------- */
    window.toggleReplayMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      /* v68: Tapping #replayBtn opens Replay Window right beside #replayBtn — tapping it again closes the window! */
      if (typeof window.toggleReplayBotPanel === 'function') {
        window.toggleReplayBotPanel(ev);
        return;
      }
      if (replayState.active) {
        window.exitReplayMode();
        return;
      }
      if (getSymObj().isOpt) {
        var baseFut = (getSymObj().und === 'ETH') ? 'ETHUSD' : 'BTCUSD';
        window.selectSym(baseFut);
        showSmartToast('📈 रीप्ले केवल फ्यूचर्स चार्ट पर चलता है — ' + baseFut + ' लोड हुआ, अब रीप्ले दबाएं');
        return;
      }
      rplBot.optUnder100Mode = false;
      rplBot.replayInstMode = 'futures';
      if (candles.length < 10) {
        showSmartToast('चार्ट लोड हो रहा है, 1 सेकंड रुकें');
        return;
      }
      closeAllPopovers();
      if (typeof walletOpen !== 'undefined' && walletOpen) closeWalletModal();
      if (typeof optState !== 'undefined' && optState.open) closeOptionChain();
      if (typeof autoTradeOpen !== 'undefined' && autoTradeOpen) closeAutoTradePanel();
      if (typeof calcOpen !== 'undefined' && calcOpen) closeCalcPanel();
      if (typeof newsOpen !== 'undefined' && newsOpen) closeNewsPanel();
      if (typeof brokerOpen !== 'undefined' && brokerOpen) closeBrokerPanel();
      stopInspectMode();
      if (aimMode) window.cancelAimMode();
      selectedId = null;
      elFloatBar.classList.remove('open');
      closeDrawSettings();

      replayState.active = true;
      if (typeof rplBot !== 'undefined' && rplBot) { rplBot.enabled = true; if (typeof window.dsmautospEnsureReplayInit === 'function') window.dsmautospEnsureReplayInit(); }
      replayState.allCandles = (rawCandles.length ? rawCandles : candles).slice();
      replayState.futureCandles = [];
      replayState.curTarget = null;
      replayState.phase = 'cut';
      replayState.cutPreviewIdx = Math.max(5, candles.length - 30);
      setChartInteractive(false);
      updateReplayBarUi();
      renderDrawings();
      if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
      showSmartToast('✂ किसी भी कैंडल पर टैप करके रीप्ले शुरू करें!');
    };

    window.startReplayCutMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      pauseReplayTimer();
      if (replayState.allCandles.length) {
        candles = replayState.allCandles.slice();
        if (lwChart && candleSeries) {
          candleSeries.setData(candles.map(function(b) { return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }; }));
        syncMainVolumeAll();
        }
      }
      replayState.curTarget = null;
      replayState.futureCandles = [];
      replayState.phase = 'cut';
      replayState.cutPreviewIdx = Math.max(5, candles.length - 30);
      setChartInteractive(false);
      updateReplayBarUi();
      renderDrawings();
      showSmartToast('✂ नई शुरुआती कैंडल टैप करें');
    };

    window.quickStartReplay = function(barsBack, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var full = replayState.allCandles.length ? replayState.allCandles : candles.slice();
      var idx = Math.max(5, full.length - (Number(barsBack) || 30));
      commitReplayCutAt(idx);
    };

    window.toggleReplayPlay = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active || replayState.phase === 'cut') return;
      if (replayState.phase === 'playing') {
        pauseReplayTimer();
        replayState.phase = 'paused';
        updateReplayBarUi();
      } else {
        if (!replayState.curTarget && !replayState.futureCandles.length) {
          showSmartToast('सभी कैंडल रीप्ले हो चुकी हैं · ✂ कट से दोबारा शुरू करें');
          return;
        }
        replayState.phase = 'playing';
        updateReplayBarUi();
        scheduleNextReplayTick();
      }
    };

    window.stepReplayCandle = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active || replayState.phase === 'cut') return;
      pauseReplayTimer();
      replayState.phase = 'paused';

      /* If mid-candle, finish closing current candle immediately; otherwise step next full candle */
      if (replayState.curTarget) {
        var t = replayState.curTarget;
        var curR = rawCandles[rawCandles.length - 1];
        if (curR) { curR.high = t.high; curR.low = t.low; curR.close = t.close; curR.volume = t.volume; }
        replayState.curTarget = null;
        replayState.tickPath = [];
        replayState.tickIdx = 0;
        replayState.remainSec = 0;
        if (isMainRenkoMode()) {
          dsmSyncRenkoLiveTick(t.close, t.time, t.volume, true);
          applyReplayTickVisuals(curR || t, true);
        } else {
          var cur = candles[candles.length - 1];
          cur.high = t.high; cur.low = t.low; cur.close = t.close; cur.volume = t.volume;
          if (candleSeries) { candleSeries.update({ time: cur.time, open: cur.open, high: cur.high, low: cur.low, close: cur.close }); syncMainVolumeBar(cur); }
          computeSupertrend10_2();
          applyReplayTickVisuals(cur, true);
        }
      } else if (replayState.futureCandles.length) {
        var nxt = replayState.futureCandles.shift();
        var nxtCopy = { time: nxt.time, open: nxt.open, high: nxt.high, low: nxt.low, close: nxt.close, volume: nxt.volume };
        rawCandles.push(nxtCopy);
        replayState.simTime = nxt.time;
        replayState.remainSec = 0;
        if (isMainRenkoMode()) {
          dsmSyncRenkoLiveTick(nxt.close, nxt.time, nxt.volume, true);
          applyReplayTickVisuals(nxtCopy, true);
        } else {
          candles.push(nxtCopy);
          if (candleSeries) { candleSeries.update({ time: nxt.time, open: nxt.open, high: nxt.high, low: nxt.low, close: nxt.close }); syncMainVolumeBar(nxt); }
          computeSupertrend10_2();
          applyReplayTickVisuals(candles[candles.length - 1], true);
        }
      } else {
        showSmartToast('अंतिम कैंडल पर पहुँच गए हैं');
      }
      updateReplayBarUi();
    };

    window.onReplaySpeedChange = function(val) {
      replayState.speed = String(val || '1');
      /* Immediately re-time active candle path at the new speed while preserving current progress! */
      if (replayState.active && replayState.curTarget && replayState.tickPath.length > 1) {
        var frac = Math.max(0, Math.min(0.96, replayState.tickIdx / Math.max(1, replayState.tickPath.length - 1)));
        var spec = getReplayTickSpec();
        var newPath = buildCandleTickPath(replayState.curTarget, spec.steps);
        var newIdx = Math.min(newPath.length - 2, Math.max(0, Math.round(frac * (newPath.length - 1))));
        replayState.tickPath = newPath;
        replayState.tickIdx = newIdx;
      }
      if (replayState.active && replayState.phase === 'playing') {
        scheduleNextReplayTick();
      }
      if (elRplSpeedSel) elRplSpeedSel.value = String(replayState.speed);
      if (typeof rplBot !== 'undefined' && rplBot.panelOpen && typeof renderReplayBotPanel === 'function') renderReplayBotPanel();
      var sNum = Number(replayState.speed) || 1;
      showSmartToast('⚡ रीप्ले गति: ' + sNum + 'x' + (sNum === 1 ? ' (असली लाइव कैंडल)' : ''));
    };

    window.exitReplayMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      exitReplayModeSilently();
      loadDeltaCandles();
      subscribeWsForCurrent();
      showSmartToast('🟢 Back to Live Delta Market');
    };


    window.v68StartCutPointReplay = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof closeReplayBotPanel === 'function') closeReplayBotPanel();
      if (getSymObj().isOpt) {
        var baseFut = (getSymObj().und === 'ETH') ? 'ETHUSD' : 'BTCUSD';
        window.selectSym(baseFut);
        showSmartToast('📈 रीप्ले केवल फ्यूचर्स चार्ट पर चलता है — ' + baseFut + ' लोड हुआ');
        return;
      }
      if (candles.length < 10) { showSmartToast('चार्ट लोड हो रहा है, 1 सेकंड रुकें'); return; }
      closeAllPopovers();
      stopInspectMode();
      if (aimMode) window.cancelAimMode();
      selectedId = null;
      if (elFloatBar) elFloatBar.classList.remove('open');
      closeDrawSettings();
      replayState.active = true;
      if (typeof rplBot !== 'undefined' && rplBot) { rplBot.enabled = true; if (typeof window.dsmautospEnsureReplayInit === 'function') window.dsmautospEnsureReplayInit(); }
      replayState.allCandles = (rawCandles.length ? rawCandles : candles).slice();
      replayState.futureCandles = [];
      replayState.curTarget = null;
      replayState.phase = 'cut';
      replayState.cutPreviewIdx = Math.max(5, candles.length - 30);
      setChartInteractive(false);
      updateReplayBarUi();
      renderDrawings();
      showSmartToast('✂ किसी भी कैंडल पर टैप करके रीप्ले शुरू करें!');
    };


    /* ================= v70 ROLLING ORIGINAL DELTA INDIA STREAMER FOR REPLAY ================= */
    var __v70StreamBusy = false;
    window.v70MaybeStreamNextReplayChunk = function() {
      if (__v70StreamBusy || !replayState || !replayState.active || !replayState.futureCandles) return;
      if (replayState.futureCandles.length > 420) return;
      var lastAll = replayState.allCandles && replayState.allCandles.length ? replayState.allCandles[replayState.allCandles.length - 1] : null;
      if (!lastAll || !isFinite(lastAll.time)) return;
      var tfObj = getTfObj();
      var baseTf = TF_MAP[tfObj.deltaRes] || tfObj;
      var baseSec = baseTf.sec || 300;
      var nowS = Math.floor(Date.now() / 1000);
      var maxEnd = (typeof dsmautospRpl !== 'undefined' && dsmautospRpl.rangeMode === '2025_1y') ? Math.min(nowS, DSM_2025_END_SEC) : nowS;
      if (lastAll.time + baseSec * 2 >= maxEnd) return;

      __v70StreamBusy = true;
      var nextStart = lastAll.time + baseSec;
      var nextEnd = Math.min(maxEnd, nextStart + baseSec * 1500);
      var symObj = getSymObj();
      var url = 'https://api.india.delta.exchange/v2/history/candles?resolution=' + tfObj.deltaRes +
        '&symbol=' + encodeURIComponent(symObj.id) + '&start=' + Math.floor(nextStart) + '&end=' + Math.floor(nextEnd);
      fetch(url, { cache: 'no-store' })
        .then(function(r) { return r.json(); })
        .then(function(j) {
          var rows = (j && j.success && Array.isArray(j.result)) ? j.result : [];
          if (!rows.length) return;
          var fresh = rows.map(function(x) {
            return { time: Number(x.time), open: Number(x.open), high: Number(x.high), low: Number(x.low), close: Number(x.close), volume: Number(x.volume || 0) };
          }).filter(function(b) { return b.time > lastAll.time; }).sort(function(a, b) { return a.time - b.time; });
          if (typeof v65AggregateBars === 'function' && (tfObj.aggSec || tfObj.isMonth)) {
            fresh = v65AggregateBars(fresh, tfObj);
          }
          if (fresh.length) {
            for (var i = 0; i < fresh.length; i++) {
              replayState.allCandles.push(fresh[i]);
              replayState.futureCandles.push(fresh[i]);
            }
          }
        })
        .catch(function() {})
        .finally(function() { __v70StreamBusy = false; });
    };
