/* DSM PRIME v84 — 26: 1-साल रीप्ले 5-स्तरीय बुद्धिमान बैकटेस्ट सिम्युलेटर व लाइव स्ट्रीमर */
    /* ================= v65 UNIFIED DSMAUTOSP BANK + 2-SECTION REPLAY WINDOW (1-TAP 1Y BACKTEST 5-10s + MANUAL 1x-5000x · ONLY FUTURES FROM ₹500 · ALL 17 TFs · 5 RELOAD ROUNDS) ================= */
    var V65_UNIFIED_BANK_KEY = 'dsm_dsmautosp_unified_bank_v65';
    var V65_MAX_RELOAD_ROUNDS = 5; /* शुरुआती ₹500 के बाद अधिकतम 5 अतिरिक्त रीलोड राउंड (6वाँ बंद) */
    var V65_MIN_WITHDRAW_INR = 500; /* न्यूनतम निकासी ₹500 · शुल्क ₹0 (0%) */

    var dsmautospUnifiedBank = {
      balanceInr: 0,
      totalDepositedInr: 0,
      totalWithdrawnInr: 0,
      replayReloadsUsed: 0,
      manualUserReloadsUsed: 0,
      manualAutoReloadsUsed: 0,
      ledger: []
    };

    try {
      var _ubSv = JSON.parse(window.__dsmLS.getItem(V65_UNIFIED_BANK_KEY) || 'null');
      if (_ubSv && typeof _ubSv === 'object') Object.assign(dsmautospUnifiedBank, _ubSv);
    } catch (e) {}

    function v65SaveUnifiedBank() {
      try { window.__dsmLS.setItem(V65_UNIFIED_BANK_KEY, JSON.stringify(dsmautospUnifiedBank)); } catch (e) {}
      var hTxt = document.getElementById('dsmBankHandleTxt');
      if (hTxt) {
        var _bv = Number(dsmautospUnifiedBank.balanceInr || 0);
        hTxt.textContent = _bv >= 100000 ? ('₹' + (_bv / 100000).toFixed(1) + 'L') : (_bv >= 1000 ? ('₹' + (_bv / 1000).toFixed(1) + 'k') : ('₹' + Math.round(_bv)));
      }
    }

    function v65BankCredit(amountInr, sourceLbl) {
      var amt = Number(Number(amountInr || 0).toFixed(2));
      if (amt <= 0) return;
      dsmautospUnifiedBank.balanceInr = Number((dsmautospUnifiedBank.balanceInr + amt).toFixed(2));
      dsmautospUnifiedBank.ledger.unshift({
        ts: Date.now(),
        timeTxt: new Date().toLocaleString('hi-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
        type: 'जमा (₹0 शुल्क)',
        source: sourceLbl || 'DSMAUTOSP',
        amountInr: amt
      });
      if (dsmautospUnifiedBank.ledger.length > 100) dsmautospUnifiedBank.ledger.length = 100;
      v65SaveUnifiedBank();
    }

    window.v65BankDeposit = function(amt, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var v = Math.max(100, Number(amt || 500));
      dsmautospUnifiedBank.balanceInr = Number((dsmautospUnifiedBank.balanceInr + v).toFixed(2));
      dsmautospUnifiedBank.totalDepositedInr = Number((dsmautospUnifiedBank.totalDepositedInr + v).toFixed(2));
      dsmautospUnifiedBank.ledger.unshift({
        ts: Date.now(),
        timeTxt: new Date().toLocaleString('hi-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
        type: 'बैंक जमा (शुल्क ₹0)',
        source: 'डिपॉज़िट (0% चार्ज)',
        amountInr: v
      });
      v65SaveUnifiedBank();
      showSmartToast('🏦 ₹' + v + ' DSMAUTOSP बैंक में जमा (शुल्क ₹0)');
      renderDsmBankDrawer();
    };

    window.v65BankWithdraw = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var inp = document.getElementById('v65BnkWdInp');
      var amt = Number(inp ? inp.value : 500);
      if (!isFinite(amt) || amt < V65_MIN_WITHDRAW_INR) {
        showSmartToast('⚠ न्यूनतम निकासी ₹500 है (निकासी शुल्क ₹0)');
        return;
      }
      if (amt > dsmautospUnifiedBank.balanceInr) {
        showSmartToast('⚠ DSMAUTOSP बैंक में पर्याप्त बैलेंस नहीं है (उपलब्ध: ₹' + Math.round(dsmautospUnifiedBank.balanceInr) + ')');
        return;
      }
      dsmautospUnifiedBank.balanceInr = Number((dsmautospUnifiedBank.balanceInr - amt).toFixed(2));
      dsmautospUnifiedBank.totalWithdrawnInr = Number((dsmautospUnifiedBank.totalWithdrawnInr + amt).toFixed(2));
      dsmautospUnifiedBank.ledger.unshift({
        ts: Date.now(),
        timeTxt: new Date().toLocaleString('hi-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
        type: 'निकासी (शुल्क ₹0)',
        source: 'बैंक विड्रॉल (0% चार्ज)',
        amountInr: -amt
      });
      v65SaveUnifiedBank();
      showSmartToast('✅ ₹' + amt + ' सफलतापूर्वक निकासी दर्ज (चार्ज ₹0)');
      renderDsmBankDrawer();
    };

    window.v65ManualReloadSlot = function(slotKind, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var keyMap = { replay: 'replayReloadsUsed', manualUser: 'manualUserReloadsUsed', manualAuto: 'manualAutoReloadsUsed' };
      var k = keyMap[slotKind];
      if (!k) return;
      if ((dsmautospUnifiedBank[k] || 0) >= V65_MAX_RELOAD_ROUNDS) {
        showSmartToast('⛔ इस खाते के सभी 5 रीलोड राउंड पूरे हो चुके हैं (6वाँ बंद)');
        return;
      }
      dsmautospUnifiedBank[k] = (dsmautospUnifiedBank[k] || 0) + 1;
      var fromBank = false;
      if (dsmautospUnifiedBank.balanceInr >= 500) {
        dsmautospUnifiedBank.balanceInr = Number((dsmautospUnifiedBank.balanceInr - 500).toFixed(2));
        fromBank = true;
      }
      if (slotKind === 'replay') { dsmautospRpl.fundInr += 500; dsmautospRpl.baseInr = dsmautospRpl.fundInr; }
      else if (slotKind === 'manualUser' && typeof walletState !== 'undefined') { walletState.manualBalanceInr += 500; }
      else if (slotKind === 'manualAuto' && typeof dsmautosp !== 'undefined') { dsmautosp.futFundInr += 500; if (typeof walletState !== 'undefined') walletState.fnoBalanceInr = dsmautosp.futFundInr; }
      dsmautospUnifiedBank.ledger.unshift({
        ts: Date.now(),
        timeTxt: new Date().toLocaleString('hi-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
        type: 'रीलोड #' + dsmautospUnifiedBank[k] + '/5 (₹0 शुल्क)',
        source: (fromBank ? 'बैंक से' : 'जेब से') + ' → ' + (slotKind === 'replay' ? 'रीप्ले' : (slotKind === 'manualUser' ? 'मैनुअल' : 'ऑटो')),
        amountInr: fromBank ? -500 : 500
      });
      v65SaveUnifiedBank();
      showSmartToast('🔄 ₹500 रीलोड राउंड #' + dsmautospUnifiedBank[k] + '/5 पूरा (' + (fromBank ? 'बैंक से' : 'जेब पूंजी से') + ')');
      renderDsmBankDrawer();
    };

    window.v65RenderUnifiedDsmautospBank = function(container) {
      var uB = dsmautospUnifiedBank;
      var rReal = (typeof dsmautospBankState !== 'undefined' && dsmautospBankState.real) ? dsmautospBankState.real : { lockedInr: 0, pendingTransferInr: 0 };
      var manBal = (typeof walletState !== 'undefined') ? Math.round(walletState.manualBalanceInr || 0) : 500;
      var autoBal = (typeof dsmautosp !== 'undefined') ? Math.round(dsmautosp.futFundInr || 0) : 500;
      var rplBal = Math.round(dsmautospRpl.fundInr || 0);

      container.innerHTML =
        '<div class="at-card" style="border-color:#FFE047;">' +
          '<div class="at-card-lbl"><span>🏦 एकीकृत DSMAUTOSP BANK (सभी खातों का 1 बैंक)</span><span style="color:#00FFAA;">शुल्क ₹0 (0%)</span></div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:7px;text-align:center;">' +
            '<div style="background:#0B111F;border:1.3px solid #FFE047;border-radius:8px;padding:7px;">' +
              '<div style="font-size:8.6px;color:#94A3B8;">DSMAUTOSP बैंक बैलेंस</div>' +
              '<div style="font-size:16px;font-weight:900;color:#FFE047;">₹' + Math.round(uB.balanceInr || 0).toLocaleString('en-IN') + '</div>' +
              '<div style="font-size:8.2px;color:#00FFAA;">न्यूनतम निकासी ₹500 · चार्ज ₹0</div>' +
            '</div>' +
            '<div style="background:#0B111F;border:1px solid #2A354D;border-radius:8px;padding:7px;">' +
              '<div style="font-size:8.6px;color:#94A3B8;">रियल डेल्टा 50% अलर्ट</div>' +
              '<div style="font-size:15px;font-weight:900;color:#00FFAA;">₹' + Math.round(rReal.lockedInr || 0).toLocaleString('en-IN') + '</div>' +
              '<div style="font-size:8.2px;color:#CBD5E1;">लंबित: ₹' + Math.round(rReal.pendingTransferInr || 0).toLocaleString('en-IN') + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:7px;text-align:center;">' +
            '<div style="background:#0A101D;border:1px solid #243047;border-radius:7px;padding:5px;">' +
              '<div style="font-size:8px;color:#94A3B8;">रीप्ले खाता</div>' +
              '<strong style="color:#FFFFFF;font-size:11.5px;">₹' + rplBal + '</strong>' +
              '<div style="font-size:8px;color:#FFE047;">रीलोड: ' + (uB.replayReloadsUsed || 0) + '/5</div>' +
              '<button class="sp-pill-btn" style="height:21px;width:100%;margin-top:3px;font-size:8.2px;" onclick="v65ManualReloadSlot(\'replay\',event)">+₹500</button>' +
            '</div>' +
            '<div style="background:#0A101D;border:1px solid #243047;border-radius:7px;padding:5px;">' +
              '<div style="font-size:8px;color:#94A3B8;">मैनुअल (निजी)</div>' +
              '<strong style="color:#FFFFFF;font-size:11.5px;">₹' + manBal + '</strong>' +
              '<div style="font-size:8px;color:#FFE047;">रीलोड: ' + (uB.manualUserReloadsUsed || 0) + '/5</div>' +
              '<button class="sp-pill-btn" style="height:21px;width:100%;margin-top:3px;font-size:8.2px;" onclick="v65ManualReloadSlot(\'manualUser\',event)">+₹500</button>' +
            '</div>' +
            '<div style="background:#0A101D;border:1px solid #243047;border-radius:7px;padding:5px;">' +
              '<div style="font-size:8px;color:#94A3B8;">मैनुअल (ऑटो)</div>' +
              '<strong style="color:#FFFFFF;font-size:11.5px;">₹' + autoBal + '</strong>' +
              '<div style="font-size:8px;color:#FFE047;">रीलोड: ' + (uB.manualAutoReloadsUsed || 0) + '/5</div>' +
              '<button class="sp-pill-btn" style="height:21px;width:100%;margin-top:3px;font-size:8.2px;" onclick="v65ManualReloadSlot(\'manualAuto\',event)">+₹500</button>' +
            '</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-bottom:6px;">' +
            '<input id="v65BnkWdInp" type="number" min="500" step="100" value="500" style="height:30px;background:#060A12;border:1px solid #334155;border-radius:7px;color:#FFFFFF;padding:0 7px;font-weight:900;font-size:11px;" />' +
            '<button class="sp-pill-btn green-act" style="height:30px;" onclick="v65BankWithdraw(event)">निकासी (₹0 शुल्क)</button>' +
            '<button class="sp-pill-btn active" style="height:30px;" onclick="v65BankDeposit(500,event)">+₹500 जमा (₹0)</button>' +
          '</div>' +
          '<button class="at-opt-btn gold-act" style="width:100%;" onclick="dsmautospPreviewBankNotif(event)">🔔 रियल डेल्टा 50% बैंक अलर्ट पूर्वावलोकन देखें</button>' +
        '</div>' +
        '<div class="at-card">' +
          '<div class="at-card-lbl"><span>📜 DSMAUTOSP बैंक पासबुक (निकासी/जमा शुल्क ₹0)</span><span>' + uB.ledger.length + ' प्रविष्टि</span></div>' +
          (uB.ledger.length ? uB.ledger.slice(0, 15).map(function(row) {
            var pos = row.amountInr >= 0;
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid #1E293B;font-size:9.2px;">' +
              '<div><strong style="color:#FFFFFF;">' + row.type + '</strong><div style="color:#94A3B8;font-size:8.2px;">' + row.source + ' · ' + row.timeTxt + '</div></div>' +
              '<strong style="color:' + (pos ? '#00FFAA' : '#FFE047') + ';">' + (pos ? '+' : '') + '₹' + Math.round(row.amountInr) + '</strong>' +
            '</div>';
          }).join('') : '<div style="font-size:9.5px;color:#94A3B8;text-align:center;padding:8px 0;">अभी तक कोई लेनदेन दर्ज नहीं हुआ है।</div>') +
        '</div>';
    };

    /* ---------- REPLAY STATE & FAST 1-YEAR PURE FUTURES ENGINE (₹500 START · MAX 5 RELOAD ROUNDS · NO ₹2,000 GATE!) ---------- */
    var dsmautospRpl = {
      fundInr: 500,
      baseInr: 500,
      bankLockedInr: 0,
      reloadsUsed: 0,
      bankReloads: 0,
      pocketReloads: 0,
      zeroHits: 0,
      totalFeesInr: 0,
      reloadBankFirst: true,
      reloadOnZero: true,
      pocketInr: 500,
      leverage: 25,
      selectedTf: '5m',
      candleStyle: 'normal', /* 'normal' | 'renko' */
      rangeMode: '2025_1y',  /* '2025_1y' | '2025_now' */
      pnlTab: 'yearly',      /* 'yearly' | 'monthly' */
      loading: false,
      loadingPct: 0,
      loadingMsg: '',
      backtestReport: null,
      pos: null,
      lockedDirAfterSpike: null,
      lastClosedBarTime: 0,
      wins: 0,
      losses: 0,
      spikeStops: 0,
      trades: []
    };

    window.dsmautospResetReplay = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmautospRpl.fundInr = 500;
      dsmautospRpl.baseInr = 500;
      dsmautospRpl.bankLockedInr = 0;
      dsmautospRpl.reloadsUsed = 0;
      dsmautospRpl.bankReloads = 0;
      dsmautospRpl.pocketReloads = 0;
      dsmautospRpl.zeroHits = 0;
      dsmautospRpl.totalFeesInr = 0;
      dsmautospRpl.pocketInr = 500;
      dsmautospRpl.pos = null;
      dsmautospRpl.lockedDirAfterSpike = null;
      dsmautospRpl.lastClosedBarTime = 0;
      dsmautospRpl.wins = 0;
      dsmautospRpl.losses = 0;
      dsmautospRpl.spikeStops = 0;
      dsmautospRpl.trades = [];
      rplBot.enabled = true;
      showSmartToast('🔄 रीप्ले फ्यूचर्स खाता ₹500 (0/5 रीलोड) पर रीसेट');
      if (rplBot.panelOpen) renderReplayBotPanel();
      renderDrawings();
    };

    window.dsmautospEnsureReplayInit = function() {
      rplBot.enabled = true;
      if (!isFinite(dsmautospRpl.fundInr) || dsmautospRpl.fundInr <= 0) {
        dsmautospRpl.fundInr = 500;
        dsmautospRpl.baseInr = 500;
      }
    };

    window.v65SetReplayTf = function(tfId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (TF_MAP[tfId]) {
        dsmautospRpl.selectedTf = tfId;
        rplBot.selectedTf = tfId;
        if (rplBot.panelOpen) renderReplayBotPanel();
      }
    };

    window.v65SetReplayCandleStyle = function(st, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmautospRpl.candleStyle = (st === 'renko') ? 'renko' : 'normal';
      if (rplBot.panelOpen) renderReplayBotPanel();
    };

    window.v65SetReplayRange = function(rng, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmautospRpl.rangeMode = (rng === '2025_now') ? '2025_now' : '2025_1y';
      if (rplBot.panelOpen) renderReplayBotPanel();
    };

    window.v65SetReplayPnlTab = function(t, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmautospRpl.pnlTab = (t === 'monthly') ? 'monthly' : 'yearly';
      if (rplBot.panelOpen) renderReplayBotPanel();
    };

    /* Pure Ultra-Fast Mathematical 1-Year Backtest Simulator (Completes in <150ms after data load!) */
    function v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko) {
      var bars = isRenko && typeof dsmBuildOriginalRenko === 'function'
        ? dsmBuildOriginalRenko(rawBars, symObj)
        : rawBars;
      if (!bars || bars.length < 25) return null;

      var dec = symObj.dec || 1;
      var cSize = symObj.contractSize || 0.001;
      var usdRate = Number(USD_INR) || 85;
      var lev = 25;
      var _pS = (typeof st100State !== 'undefined' && st100State.period) ? Number(st100State.period) : 10;
      var _mS = (typeof st100State !== 'undefined' && st100State.multiplier) ? Number(st100State.multiplier) : 2.0;
      var stArr = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(bars, symObj.id, _pS, _mS) : [];
      if (!stArr || stArr.length < bars.length) return null;

      var startTimeCutoff = (rawBars[cutIdx] && rawBars[cutIdx].time) ? rawBars[cutIdx].time : DSM_2025_START_SEC;
      var startIdx = 2;
      for (var s = 2; s < bars.length; s++) {
        if (bars[s].time >= startTimeCutoff) { startIdx = s; break; }
      }

      var fund = 500.0;
      var base = 500.0;
      var bank = 0.0;
      var pocket = 500.0;
      var reloads = 0;
      var maxReloads = V65_MAX_RELOAD_ROUNDS;
      var bankReloads = 0;
      var pocketReloads = 0;
      var stoppedOut = false;

      var pos = null;
      var lockedDir = null;
      var totalTrades = 0, wins = 0, losses = 0, spikeHits = 0;
      var grossWin = 0, grossLoss = 0, totalFeesInr = 0;
      var maxWin = 0, maxLoss = 0, curWStrk = 0, curLStrk = 0, maxWStrk = 0, maxLStrk = 0;
      var peakEquity = 500.0, maxDdPct = 0;
      var simTrades = [];
      var simTimeline = [];

      var monthNames = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
      var monthly = {};

      function getMonthBucket(tSec) {
        var d = new Date(tSec * 1000 + 19800000);
        var ym = d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
        if (!monthly[ym]) {
          monthly[ym] = {
            key: ym,
            label: monthNames[d.getUTCMonth()] + ' ' + d.getUTCFullYear(),
            trades: 0, wins: 0, losses: 0, reloads: 0, spikeHits: 0, bankInr: 0, feesInr: 0, netPnlInr: 0
          };
        }
        return monthly[ym];
      }

      function closePosSim(exitPx, exitTime, reason) {
        if (!pos) return;
        var diff = (pos.side === 'long') ? (exitPx - pos.entry) : (pos.entry - exitPx);
        var grossUsd = diff * pos.lots * cSize;
        var feeUsd = (pos.entry + exitPx) * pos.lots * cSize * 0.00059;
        var feeInr = feeUsd * usdRate;
        var netInr = (grossUsd - feeUsd) * usdRate;
        if (reason === 'SPIKE') {
          var capL = -(pos.marginInr * 0.25);
          if (netInr < capL) netInr = capL;
          spikeHits++;
        }
        fund = Math.max(0, fund + netInr);
        totalTrades++;
        totalFeesInr += feeInr;
        var mb = getMonthBucket(exitTime);
        mb.trades++;
        mb.feesInr += feeInr;
        mb.netPnlInr += netInr;
        if (reason === 'SPIKE') mb.spikeHits++;

        if (netInr >= 0) {
          wins++; mb.wins++; grossWin += netInr;
          if (netInr > maxWin) maxWin = netInr;
          curWStrk++; curLStrk = 0;
          if (curWStrk > maxWStrk) maxWStrk = curWStrk;
        } else {
          losses++; mb.losses++; grossLoss += Math.abs(netInr);
          if (netInr < maxLoss) maxLoss = netInr;
          curLStrk++; curWStrk = 0;
          if (curLStrk > maxLStrk) maxLStrk = curLStrk;
        }

        /* 100% Net Profit -> 50% DSMAUTOSP BANK + 50% Compounding */
        if (fund - base >= base) {
          var gain = fund - base;
          var b50 = gain * 0.5;
          bank += b50;
          mb.bankInr += b50;
          fund = base + (gain - b50);
          base = fund;
        }

        var eqNow = fund + bank;
        if (eqNow > peakEquity) peakEquity = eqNow;
        var dd = peakEquity > 0 ? ((peakEquity - eqNow) / peakEquity) * 100 : 0;
        if (dd > maxDdPct) maxDdPct = dd;
        simTrades.unshift({
          side: pos.side, entry: pos.entry, exit: exitPx, entryTime: pos.entryTime, exitTime: exitTime,
          lots: pos.lots, pnlInr: Number(netInr.toFixed(1)), reason: reason === 'SPIKE' ? '25% स्पाइक SL' : (reason === 'END' ? 'अंतिम बंद' : 'सुपरट्रेंड फ्लिप')
        });
        if (simTrades.length > 120) simTrades.length = 120;
        pos = null;
      }

      /* v83: Wire FULL 5-Layer Intelligent SuperTrend into 1-Tap 1-Year Backtest when enabled! */
      var v83UseIntelSim = !!(window.v80RplIntel && window.v80RplIntel.enabled);
      var v83SimCfg = v83UseIntelSim ? Object.assign({}, window.v80RplIntel) : null;
      var v83SimBlocked = 0, v83SimSavedFee = 0, v83SimSmartExits = 0, v83SimConsecLoss = 0, v83SimCoolLeft = 0;
      var v83SimAdx = (v83UseIntelSim && v83SimCfg.adxOn && typeof window.v83BuildAdxSeries === 'function')
        ? window.v83BuildAdxSeries(bars, 14) : null;
      var v83SimMtfMap = (v83UseIntelSim && v83SimCfg.mtfTf && v83SimCfg.mtfTf !== 'off' && typeof window.v83BuildMtfDirMap === 'function')
        ? window.v83BuildMtfDirMap(bars, v83SimCfg.mtfTf, _pS, _mS) : null;
      var v83FeeRtPctSim = 0.0005 * 2 * 1.18 * lev * 100;

      for (var i = startIdx; i < bars.length; i++) {
        var b = bars[i];
        var cSt = stArr[i], pSt = stArr[i - 1];
        if (!cSt || !pSt) continue;

        /* 1A. Layer 5 Smart Profit Guardian (Break-Even + Trailing SL) Intra-Candle Check */
        if (v83UseIntelSim && pos && b.time > pos.entryTime && (Number(v83SimCfg.beRoi) > 0 || Number(v83SimCfg.trailRoi) > 0)) {
          var isLSim = (pos.side === 'long');
          var favPxS = isLSim ? b.high : b.low;
          var advPxS = isLSim ? b.low : b.high;
          var favRoiS = (isLSim ? ((favPxS - pos.entry) / pos.entry) : ((pos.entry - favPxS) / pos.entry)) * lev * 100;
          var advRoiS = (isLSim ? ((advPxS - pos.entry) / pos.entry) : ((pos.entry - advPxS) / pos.entry)) * lev * 100;
          pos.peakRoi = Math.max(Number(pos.peakRoi || 0), favRoiS);
          var flR = (typeof pos.smartFloorRoi === 'number') ? pos.smartFloorRoi : null;
          if (Number(v83SimCfg.beRoi) > 0 && pos.peakRoi >= Number(v83SimCfg.beRoi)) {
            var beF = v83FeeRtPctSim + 1.0;
            flR = (flR === null) ? beF : Math.max(flR, beF);
          }
          if (Number(v83SimCfg.trailRoi) > 0 && pos.peakRoi >= Math.max(Number(v83SimCfg.beRoi), Number(v83SimCfg.trailRoi)) + 5) {
            var trF = pos.peakRoi - Number(v83SimCfg.trailRoi);
            flR = (flR === null) ? trF : Math.max(flR, trF);
          }
          if (flR !== null) {
            pos.smartFloorRoi = flR;
            if (advRoiS <= flR) {
              var slMv = flR / (lev * 100);
              var exSmart = Number((isLSim ? pos.entry * (1 + slMv) : pos.entry * (1 - slMv)).toFixed(dec));
              var prevWinsS = wins;
              closePosSim(exSmart, b.time, flR > v83FeeRtPctSim + 2 ? 'ट्रेलिंग SL' : 'ब्रेक-ईवन SL');
              v83SimSmartExits++;
              if (wins > prevWinsS) v83SimConsecLoss = 0; else { v83SimConsecLoss++; if (Number(v83SimCfg.cooldownBars) > 0 && v83SimConsecLoss >= 2) v83SimCoolLeft = Math.round(Number(v83SimCfg.cooldownBars)); }
            }
          }
        }

        /* 1B. 25% Spike SL Intra-Candle Check */
        if (pos && b.time > pos.entryTime) {
          var hitSpk = (pos.side === 'long') ? (b.low <= pos.spikeSl) : (b.high >= pos.spikeSl);
          if (hitSpk) {
            lockedDir = pos.side;
            closePosSim(pos.spikeSl, b.time, 'SPIKE');
            v83SimConsecLoss++;
            if (v83UseIntelSim && Number(v83SimCfg.cooldownBars) > 0 && v83SimConsecLoss >= 2) v83SimCoolLeft = Math.round(Number(v83SimCfg.cooldownBars));
          }
        }

        if (v83SimCoolLeft > 0) v83SimCoolLeft--;

        /* 2. Strict SuperTrend Close Crossover Flip */
        var flip = null;
        if (pSt.dir === -1 && cSt.dir === 1) flip = 'long';
        else if (pSt.dir === 1 && cSt.dir === -1) flip = 'short';

        if (flip) {
          if (lockedDir && lockedDir !== flip) lockedDir = null;
          if (pos && pos.side !== flip) {
            var prevWFlip = wins;
            closePosSim(b.close, b.time, 'FLIP');
            if (wins > prevWFlip) v83SimConsecLoss = 0;
            else {
              v83SimConsecLoss++;
              if (v83UseIntelSim && Number(v83SimCfg.cooldownBars) > 0 && v83SimConsecLoss >= 2) v83SimCoolLeft = Math.round(Number(v83SimCfg.cooldownBars));
            }
          }

          /* 2B. Layers 2-4 + Cooldown Intelligent Entry Filter in 1-Tap Backtest */
          var allowSimEntry = true;
          if (v83UseIntelSim && !pos && lockedDir !== flip && !stoppedOut) {
            if (v83SimCoolLeft > 0) allowSimEntry = false;
            if (allowSimEntry && v83SimAdx && v83SimAdx[i] < Number(v83SimCfg.adxMin || 20)) allowSimEntry = false;
            if (allowSimEntry && v83SimMtfMap && typeof window.v83GetMtfFromMap === 'function') {
              var mDirS = window.v83GetMtfFromMap(v83SimMtfMap, b.time, v83SimCfg.mtfTf);
              var wantDS = (flip === 'long') ? 1 : -1;
              if (mDirS !== 0 && mDirS !== wantDS) allowSimEntry = false;
            }
            if (allowSimEntry && v83SimCfg.volOn && i >= 20) {
              var vSm = 0; for (var vj = i - 20; vj < i; vj++) vSm += Number(bars[vj].volume || 0);
              var vAv = vSm / 20;
              if (vAv > 0 && (Number(b.volume || 0) / vAv) < Number(v83SimCfg.volMult || 1.1)) allowSimEntry = false;
            }
            if (!allowSimEntry) {
              v83SimBlocked++;
              v83SimSavedFee += fund * lev * 0.0005 * 2 * 1.18;
            }
          }

          if (allowSimEntry && !pos && lockedDir !== flip && !stoppedOut) {
            var ord = rbCalcRealDeltaOrder(fund, b.close, lev, symObj, false);
            if (!ord || ord.lots < 1) {
              /* v70: 1-Tap Backtest strictly respects BOTH Panel Switches (reloadOnZero + reloadBankFirst) & Max 5 Rounds! */
              if (dsmautospRpl.reloadOnZero && reloads < maxReloads) {
                reloads++;
                getMonthBucket(b.time).reloads++;
                if (dsmautospRpl.reloadBankFirst && bank >= 500) { bank -= 500; bankReloads++; }
                else { pocket += 500; pocketReloads++; }
                fund += 500;
                base = fund;
                ord = rbCalcRealDeltaOrder(fund, b.close, lev, symObj, false);
              } else {
                stoppedOut = true;
              }
            }
            if (ord && ord.lots >= 1) {
              var slSpk = window.dsmautospCalcSpikeSlPrice(flip, b.close, lev, dec);
              pos = { side: flip, entry: b.close, entryTime: b.time, spikeSl: slSpk, lots: ord.lots, marginInr: ord.usedTotalInr };
            }
          }
        }
        /* Store lightweight per-bar live state for REAL Pro PNL Card during Auto Backtest stream */
        simTimeline[i] = pos ? {
          side: pos.side, entry: pos.entry, spikeSl: pos.spikeSl, lots: pos.lots, marginInr: pos.marginInr,
          fund: fund, bank: bank, reloads: reloads, totalTrades: totalTrades, wins: wins
        } : {
          side: null, fund: fund, bank: bank, reloads: reloads, totalTrades: totalTrades, wins: wins
        };
      }
      if (pos) closePosSim(bars[bars.length - 1].close, bars[bars.length - 1].time, 'END');
      if (v83UseIntelSim && window.v80RplIntel) {
        window.v80RplIntel.blockedCount = v83SimBlocked;
        window.v80RplIntel.savedFeeInr = Number(v83SimSavedFee.toFixed(1));
        window.v80RplIntel.smartSlExits = v83SimSmartExits;
        window.v80RplIntel.lastReason = '✅ 1-साल बैकटेस्ट पूरा: ' + v83SimBlocked + ' झूठे फ्लिप रोके · ₹' + Math.round(v83SimSavedFee) + ' फीस-जीएसटी बची · ' + v83SimSmartExits + ' स्मार्ट SL एग्जिट';
      }

      var finalWorth = fund + bank;
      var netTotalPnl = finalWorth - pocket;
      var netRoiPct = pocket > 0 ? (netTotalPnl / pocket) * 100 : 0;
      var winPct = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
      var pf = grossLoss > 0 ? (grossWin / grossLoss) : (grossWin > 0 ? 99.9 : 0);
      var avgWin = wins > 0 ? (grossWin / wins) : 0;
      var avgLoss = losses > 0 ? (grossLoss / losses) : 0;
      var rr = avgLoss > 0 ? (avgWin / avgLoss) : 0;
      var verdict = (netTotalPnl > 250 && pf >= 1.15) ? 'PROFIT' : (netTotalPnl >= 0 ? 'NEUTRAL' : 'LOSS');

      var monthList = Object.keys(monthly).sort().map(function(k) { return monthly[k]; });
      return {
        sym: symObj.id,
        tf: dsmautospRpl.selectedTf,
        style: isRenko ? 'रेंको' : 'सामान्य कैंडल',
        rangeLbl: dsmautospRpl.rangeMode === '2025_now' ? '1 जन 2025 → आज' : '1 जन 2025 → 31 दिसं 2025',
        barCount: bars.length - startIdx,
        totalTrades: totalTrades,
        wins: wins,
        losses: losses,
        winPct: winPct,
        pf: pf,
        avgWin: avgWin,
        avgLoss: avgLoss,
        rr: rr,
        maxWin: maxWin,
        maxLoss: maxLoss,
        totalFeesInr: totalFeesInr,
        maxDdPct: maxDdPct,
        maxWStrk: maxWStrk,
        maxLStrk: maxLStrk,
        spikeHits: spikeHits,
        reloads: reloads,
        bankReloads: bankReloads,
        pocketReloads: pocketReloads,
        pocketInr: pocket,
        bankInr: bank,
        finalFundInr: fund,
        finalWorthInr: finalWorth,
        netTotalPnl: netTotalPnl,
        netRoiPct: netRoiPct,
        verdict: verdict,
        monthly: monthList,
        trades: simTrades,
        timeline: simTimeline
      };
    }

    /* LEFT SECTION ACTION: 1-Tap 1-Year Instant Backtest (5-10 Seconds · try/finally Anti-Lock!) */
    window.__v66AllowBackupHist = false;
    dsmautospRpl.matrixRows = [];
    dsmautospRpl.lastError = '';

    window.v66ToggleBackupHist = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.__v66AllowBackupHist = !window.__v66AllowBackupHist;
      showSmartToast(window.__v66AllowBackupHist ? '🔄 वैकल्पिक बैकअप स्रोत चालू (यदि डेल्टा धीमा हो)' : '🔒 केवल 100% ओरिजिनल डेल्टा एक्सचेंज इंडिया चालू');
      if (rplBot.panelOpen) renderReplayBotPanel();
    };

    window.v65Run1Tap1YearBacktest = async function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (dsmautospRpl.loading) return;
      var t0 = Date.now();
      var symObj = getSymObj();
      var tfId = dsmautospRpl.selectedTf || currentTf || '5m';
      dsmautospRpl.loading = true;
      dsmautospRpl.lastError = '';
      dsmautospRpl.loadingPct = 5;
      dsmautospRpl.loadingMsg = 'ओरिजिनल डेल्टा इंडिया (' + symObj.id + ' · ' + tfId + ') लोड हो रहा है...';
      if (rplBot.panelOpen) renderReplayBotPanel();

      try {
        var res = await window.v65FetchOriginalDelta2025(symObj, tfId, dsmautospRpl.rangeMode, function(pct, msg) {
          dsmautospRpl.loadingPct = pct;
          dsmautospRpl.loadingMsg = msg;
          if (rplBot.panelOpen) renderReplayBotPanel();
        });
        if (!res || !res.bars || res.bars.length < 30) {
          dsmautospRpl.lastError = (res && res.src) ? res.src : 'ओरिजिनल डेल्टा इंडिया से डेटा लोड नहीं हो सका — नेटवर्क जांचें या बैकअप स्विच चालू करें।';
          showSmartToast('⚠ ' + dsmautospRpl.lastError);
          return;
        }
        var rep = (typeof window.v71RunBacktestInWorker === 'function') ? await window.v71RunBacktestInWorker(res.bars, res.cutIdx, symObj, dsmautospRpl.candleStyle === 'renko') : v65Simulate1YearFutures(res.bars, res.cutIdx, symObj, dsmautospRpl.candleStyle === 'renko');
        if (rep) {
          rep.elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
          rep.src = res.src;
          dsmautospRpl.backtestReport = rep;
          if (typeof window.v67PlayAutoBacktestLiveCandles === 'function') {
            window.v67PlayAutoBacktestLiveCandles(res.bars, res.cutIdx, symObj, dsmautospRpl.candleStyle === 'renko', rep);
          }
          showSmartToast('⚡ 1-साल बैकटेस्ट ' + rep.elapsedSec + 's में पूरा · दाईं खिड़की पर लाइव कैंडल देखें!');
        } else {
          dsmautospRpl.lastError = 'बैकटेस्ट गणना के लिए पर्याप्त कैंडल नहीं मिलीं।';
        }
      } catch (err) {
        dsmautospRpl.lastError = 'त्रुटि: ' + String(err && err.message ? err.message : err);
        showSmartToast('⚠ ' + dsmautospRpl.lastError);
      } finally {
        dsmautospRpl.loading = false;
        if (rplBot.panelOpen) renderReplayBotPanel();
      }
    };

    /* TAB 2 ACTION: 1-Tap 4-Timeframe (5m, 15m, 30m, 1h) Comparison Table! */
    window.v66Run4TfComparison = async function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (dsmautospRpl.loading) return;
      var symObj = getSymObj();
      var tfs = ['5m', '15m', '30m', '1h'];
      dsmautospRpl.loading = true;
      dsmautospRpl.lastError = '';
      dsmautospRpl.matrixRows = [];
      if (rplBot.panelOpen) renderReplayBotPanel();

      try {
        for (var i = 0; i < tfs.length; i++) {
          var tfId = tfs[i];
          dsmautospRpl.loadingPct = Math.round(((i + 0.2) / tfs.length) * 100);
          dsmautospRpl.loadingMsg = 'तुलना (' + (i + 1) + '/4): ' + symObj.id + ' · ' + tfId + '...';
          if (rplBot.panelOpen) renderReplayBotPanel();
          var res = await window.v65FetchOriginalDelta2025(symObj, tfId, dsmautospRpl.rangeMode, function(p, m) {
            dsmautospRpl.loadingMsg = tfId + ': ' + m;
            if (rplBot.panelOpen) renderReplayBotPanel();
          });
          if (res && res.bars && res.bars.length >= 30) {
            var oldTfTmp = dsmautospRpl.selectedTf;
            dsmautospRpl.selectedTf = tfId;
            var rep = v65Simulate1YearFutures(res.bars, res.cutIdx, symObj, dsmautospRpl.candleStyle === 'renko');
            dsmautospRpl.selectedTf = oldTfTmp;
            if (rep) dsmautospRpl.matrixRows.push(rep);
          }
        }
        showSmartToast('🏆 चारों टाइमफ्रेम (5m, 15m, 30m, 1h) की तुलना पूरी!');
      } catch (err) {
        dsmautospRpl.lastError = 'तुलना त्रुटि: ' + String(err && err.message ? err.message : err);
      } finally {
        dsmautospRpl.loading = false;
        if (rplBot.panelOpen) renderReplayBotPanel();
      }
    };

    /* RIGHT SECTION ACTION: Manual 1-Year Interactive Replay (FIXED commitReplayCutAt + FIXED elRplBotBackdrop + try/finally!) */
    window.v65StartManual1YearReplay = async function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (dsmautospRpl.loading) return;
      var symObj = getSymObj();
      var tfId = dsmautospRpl.selectedTf || currentTf || '5m';
      dsmautospRpl.loading = true;
      dsmautospRpl.lastError = '';
      dsmautospRpl.loadingPct = 8;
      dsmautospRpl.loadingMsg = 'मैनुअल 1-साल रीप्ले (' + tfId + ') हेतु ओरिजिनल डेल्टा चार्ट लोड हो रहा है...';
      if (rplBot.panelOpen) renderReplayBotPanel();

      try {
        var res = await window.v65FetchOriginalDelta2025(symObj, tfId, dsmautospRpl.rangeMode, function(pct, msg) {
          dsmautospRpl.loadingPct = pct;
          dsmautospRpl.loadingMsg = msg;
          if (rplBot.panelOpen) renderReplayBotPanel();
        });
        if (!res || !res.bars || res.bars.length < 30) {
          dsmautospRpl.lastError = 'ओरिजिनल डेल्टा इंडिया डेटा लोड नहीं हो सका — नेटवर्क जांचें या बैकअप स्विच चालू करें।';
          showSmartToast('⚠ ' + dsmautospRpl.lastError);
          return;
        }

        if (currentTf !== tfId && TF_MAP[tfId]) {
          currentTf = tfId;
          if (typeof elTfMiniLbl !== 'undefined' && elTfMiniLbl) elTfMiniLbl.textContent = currentTf;
          if (typeof elTfPopCur !== 'undefined' && elTfPopCur) elTfPopCur.textContent = currentTf;
        }
        if (typeof chartTypeState !== 'undefined') {
          chartTypeState.type = (dsmautospRpl.candleStyle === 'renko') ? 'renko' : 'candles';
          if (typeof syncChartTypeUi === 'function') syncChartTypeUi();
        }

        window.dsmautospResetReplay();
        replayState.active = true;
        replayState.allCandles = res.bars.slice();
        if (typeof commitReplayCutAt === 'function') {
          commitReplayCutAt(res.cutIdx);
        }
        if (typeof syncReplayBotChrome === 'function') syncReplayBotChrome();
        if (rplBot.panelOpen) renderReplayBotPanel();
        showSmartToast('▶ 2025 (1 साल) लाइव शुरू (' + tfId + ' · ऊपर से 1x–5000x गति बदलें)');
      } catch (err) {
        dsmautospRpl.lastError = 'रीप्ले त्रुटि: ' + String(err && err.message ? err.message : err);
        showSmartToast('⚠ ' + dsmautospRpl.lastError);
      } finally {
        dsmautospRpl.loading = false;
        if (rplBot.panelOpen) renderReplayBotPanel();
      }
    };

    /* LIVE REPLAY FUTURES TICK ENGINE (ONLY FUTURES EVEN ON ₹500 · MAX 5 ADDITIONAL RELOAD ROUNDS!) */
    function dsmautospCloseReplayPos(exitPx, exitTime, reasonTxt) {
      var p = dsmautospRpl.pos;
      if (!p) return;
      var diff = (p.side === 'long') ? (exitPx - p.entry) : (p.entry - exitPx);
      var grossUsd = diff * p.lots * p.contractSize;
      var feeUsd = (p.entry + exitPx) * p.lots * p.contractSize * 0.00059;
      dsmautospRpl.totalFeesInr = Number(((dsmautospRpl.totalFeesInr || 0) + feeUsd * (Number(USD_INR) || 85)).toFixed(2));
      var netInr = Number(((grossUsd - feeUsd) * (Number(USD_INR) || 85)).toFixed(2));
      if (reasonTxt === '25% स्पाइक SL') {
        var maxLoss = -Number((p.marginInr * 0.25).toFixed(2));
        if (netInr < maxLoss) netInr = maxLoss;
        dsmautospRpl.spikeStops++;
      }
      dsmautospRpl.fundInr = Math.max(0, Number((dsmautospRpl.fundInr + netInr).toFixed(2)));
      if (netInr >= 0) dsmautospRpl.wins++; else dsmautospRpl.losses++;
      if (typeof window.v80OnReplayTradeClosed === 'function') window.v80OnReplayTradeClosed(netInr, exitTime, reasonTxt);

      /* 100% Net Profit -> 50% Unified DSMAUTOSP BANK + 50% Compounding */
      var bankTake = 0;
      if (dsmautospRpl.fundInr - dsmautospRpl.baseInr >= dsmautospRpl.baseInr) {
        var gain = dsmautospRpl.fundInr - dsmautospRpl.baseInr;
        bankTake = Number((gain * 0.5).toFixed(2));
        var comp = Number((gain - bankTake).toFixed(2));
        dsmautospRpl.bankLockedInr = Number((dsmautospRpl.bankLockedInr + bankTake).toFixed(2));
        v65BankCredit(bankTake, 'रीप्ले 100% लाभ (50% बैंक)');
        dsmautospRpl.fundInr = Number((dsmautospRpl.baseInr + comp).toFixed(2));
        dsmautospRpl.baseInr = dsmautospRpl.fundInr;
      }

      dsmautospRpl.trades.unshift({
        ts: Date.now(), sym: currentSym || 'ETHUSD', type: 'फ्यूचर्स', side: p.side,
        entry: p.entry, exit: exitPx, entryTime: p.entryTime, exitTime: exitTime,
        lots: p.lots, feeInr: Number((feeUsd * (Number(USD_INR) || 85)).toFixed(2)),
        pnlInr: netInr, bankTake: bankTake, reason: reasonTxt
      });
      if (dsmautospRpl.trades.length > 300) dsmautospRpl.trades.length = 300;
      if (typeof window.v81SaveReplayHistory === 'function') window.v81SaveReplayHistory();
      dsmautospRpl.pos = null;
    }

    window.dsmautospOnReplayTick = function(curBar, isCandleClose) {
      if (!replayState || !replayState.active || !rplBot || !rplBot.enabled || !curBar || !candles || candles.length < 16) return;
      var sObj = getSymObj();
      var dec = sObj.dec || 1;
      var lev = Math.max(1, Math.min(25, Number(dsmautospRpl.leverage) || 25));

      if (dsmautospRpl.pos && curBar.time > dsmautospRpl.pos.entryTime) {
        var rp = dsmautospRpl.pos;
        /* v80 Live Replay Layer 5: Smart Break-Even & Trailing SL intrabar check */
        if (typeof window.v80CheckReplaySmartSl === 'function') {
          var smartHit = window.v80CheckReplaySmartSl(rp, curBar, lev, dec);
          if (smartHit) {
            dsmautospCloseReplayPos(smartHit.exitPx, curBar.time, smartHit.reason);
          }
        }
        if (dsmautospRpl.pos) {
          var hitSpike = (rp.side === 'long') ? (curBar.low <= rp.spikeSl) : (curBar.high >= rp.spikeSl);
          if (hitSpike) {
            dsmautospRpl.lockedDirAfterSpike = rp.side;
            dsmautospCloseReplayPos(rp.spikeSl, curBar.time, '25% स्पाइक SL');
          }
        }
      }

      var closedIdx = candles.length - 1;
      if (candles[closedIdx] && candles[closedIdx].isLiveForming && closedIdx >= 2) closedIdx--;
      var closedBar = candles[closedIdx];
      if (!closedBar || closedBar.time === dsmautospRpl.lastClosedBarTime) return;
      if (!isCandleClose && closedIdx === candles.length - 1) return;
      dsmautospRpl.lastClosedBarTime = closedBar.time;

      var stArr = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(candles, sObj.id) : null;
      if (!stArr || stArr.length <= closedIdx || closedIdx < 2) return;
      var cSt = stArr[closedIdx], pSt = stArr[closedIdx - 1];
      if (!cSt || !pSt) return;

      var flipSide = null;
      if (pSt.dir === -1 && cSt.dir === 1) flipSide = 'long';
      else if (pSt.dir === 1 && cSt.dir === -1) flipSide = 'short';

      if (flipSide) {
        var entryPx = Number(closedBar.close.toFixed(dec));
        if (dsmautospRpl.lockedDirAfterSpike && dsmautospRpl.lockedDirAfterSpike !== flipSide) {
          dsmautospRpl.lockedDirAfterSpike = null;
        }
        if (dsmautospRpl.pos && dsmautospRpl.pos.side !== flipSide) {
          dsmautospCloseReplayPos(entryPx, closedBar.time, 'सुपरट्रेंड फ्लिप');
        }
        /* v80 Live Replay Layers 2-4 + Cooldown: Check Intelligent SuperTrend Shield BEFORE opening new entry! */
        var v80AllowEntry = true;
        if (!dsmautospRpl.pos && typeof window.v80EvalReplayIntelFilter === 'function') {
          v80AllowEntry = window.v80EvalReplayIntelFilter(candles, closedIdx, flipSide, entryPx, lev, sObj);
        }
        /* REPLAY: ONLY FUTURES EVEN ON ₹500! Auto-reload ₹500 up to STRICT 5 ADDITIONAL ROUNDS if 1 lot doesn't fit */
        if (v80AllowEntry && !dsmautospRpl.pos && dsmautospRpl.lockedDirAfterSpike !== flipSide) {
          var ord = rbCalcRealDeltaOrder(dsmautospRpl.fundInr, entryPx, lev, sObj, false);
          if ((!ord || ord.lots < 1) && dsmautospRpl.reloadOnZero && dsmautospRpl.reloadsUsed < V65_MAX_RELOAD_ROUNDS) {
            dsmautospRpl.reloadsUsed++;
            dsmautospRpl.zeroHits++;
            dsmautospUnifiedBank.replayReloadsUsed = dsmautospRpl.reloadsUsed;
            if (dsmautospRpl.reloadBankFirst && dsmautospUnifiedBank.balanceInr >= 500) {
              dsmautospUnifiedBank.balanceInr = Number((dsmautospUnifiedBank.balanceInr - 500).toFixed(2));
              dsmautospRpl.bankReloads++;
            } else {
              dsmautospRpl.pocketInr += 500;
              dsmautospRpl.pocketReloads++;
            }
            dsmautospRpl.fundInr = Number((dsmautospRpl.fundInr + 500).toFixed(2));
            dsmautospRpl.baseInr = dsmautospRpl.fundInr;
            v65SaveUnifiedBank();
            ord = rbCalcRealDeltaOrder(dsmautospRpl.fundInr, entryPx, lev, sObj, false);
          }
          if (ord && ord.lots >= 1) {
            var spkSl = window.dsmautospCalcSpikeSlPrice(flipSide, entryPx, lev, dec);
            dsmautospRpl.pos = {
              side: flipSide, entry: entryPx, entryTime: closedBar.time, spikeSl: spkSl,
              lots: ord.lots, leverage: lev, marginInr: Number(ord.usedTotalInr.toFixed(2)),
              contractSize: sObj.contractSize || 0.001
            };
          }
        }
      }
      if (rplBot.panelOpen && typeof window.v69RefreshReplayLiveCardFast === 'function') window.v69RefreshReplayLiveCardFast();
    };

    window.dsmautospDrawReplayOverlay = function(ctx, b) {
      var curP = window.__DSM_APP_MODE || 'manual';
      if (curP === 'manual') return; /* v72: Manual profile stays 100% clean of Replay/AutoBot overlays! */
      var isRpl = (curP === 'replay') && !!(replayState && replayState.active);
      var realConnectedLive = !!(typeof brokerState !== 'undefined' && brokerState && brokerState.connected && String(brokerState.mode || '').toUpperCase() === 'LIVE');
      var activePos = null;
      var activeOpt = null;
      if (isRpl) {
        activePos = dsmautospRpl.pos;
      } else if (curP === 'autobot' && typeof dsmautosp !== 'undefined') {
        if (dsmautosp.futPos && !dsmautosp.futPos.isReal && dsmautosp.futPos.symId === currentSym) activePos = dsmautosp.futPos;
        if (dsmautosp.optPos && !dsmautosp.optPos.isReal) activeOpt = dsmautosp.optPos;
      } /* v80 Fix: Real Delta overlay comes strictly from genuine brokerState.positions (zero fake 6L box!) */
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();

      if (isRpl && dsmautospRpl.trades.length) {
        var lim = Math.min(dsmautospRpl.trades.length, 15);
        for (var i = 0; i < lim; i++) {
          var tr = dsmautospRpl.trades[i];
          var ex = timeToX(tr.entryTime), ey = priceToY(tr.entry);
          var xx = timeToX(tr.exitTime), xy = priceToY(tr.exit);
          if (ex !== null && ey !== null && xx !== null && xy !== null) {
            ctx.strokeStyle = tr.pnlInr >= 0 ? 'rgba(0,255,170,0.55)' : 'rgba(255,51,85,0.55)';
            ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(xx, xy); ctx.stroke(); ctx.setLineDash([]);
            ctx.fillStyle = tr.pnlInr >= 0 ? '#00FFAA' : '#FF3355';
            ctx.beginPath(); ctx.arc(xx, xy, 3.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      var livePx = candles.length ? candles[candles.length - 1].close : 0;
      if (activePos) {
        var eY = priceToY(activePos.entry);
        var sY = isFinite(activePos.spikeSl) ? priceToY(activePos.spikeSl) : null;
        var diff = (activePos.side === 'long') ? ((livePx || activePos.entry) - activePos.entry) : (activePos.entry - (livePx || activePos.entry));
        var pnl = Math.round(diff * activePos.lots * (activePos.contractSize || 0.001) * (Number(USD_INR) || 85));
        if (eY !== null && eY >= 4 && eY <= b.plotH - 4) {
          ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 3]);
          ctx.beginPath(); ctx.moveTo(0, eY); ctx.lineTo(b.plotW, eY); ctx.stroke(); ctx.setLineDash([]);
          /* v68: Real AMOLED Pro PNL Card (#posPnlDock) renders the live P&L cleanly without duplicate canvas tags! */
        }
        if (sY !== null && sY >= 4 && sY <= b.plotH - 4) {
          ctx.strokeStyle = '#FF3355'; ctx.lineWidth = 1.3; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(0, sY); ctx.lineTo(b.plotW, sY); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '800 8.5px ui-monospace, monospace';
          ctx.fillStyle = '#FF4D6A';
          ctx.fillText('🛡️ 25% स्पाइक SL $' + activePos.spikeSl, 10, sY - 4);
        }
      } else if (activeOpt && isFinite(activeOpt.entryFutPx)) {
        var oeY = priceToY(activeOpt.entryFutPx);
        var curPrem = activeOpt.livePrem || activeOpt.entryPrem;
        var cSzO = (activeOpt.coin === 'ETH') ? 0.01 : 0.001;
        var oPnl = Math.round((curPrem - activeOpt.entryPrem) * activeOpt.lots * cSzO * (Number(USD_INR) || 85) - (activeOpt.feeGstInr || 0));
        if (oeY !== null && oeY >= 4 && oeY <= b.plotH - 4) {
          ctx.strokeStyle = '#00E5FF'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(0, oeY); ctx.lineTo(b.plotW, oeY); ctx.stroke(); ctx.setLineDash([]);
          var oTag = '💎 DSMAUTOSP ' + (activeOpt.isCall ? 'CALL' : 'PUT') + ' <$100 (' + activeOpt.lots + 'L) · ' + (oPnl >= 0 ? '+' : '') + '₹' + oPnl;
          ctx.font = '900 9.2px ui-monospace, monospace';
          var otw = ctx.measureText(oTag).width + 12;
          var otx = Math.max(8, b.plotW - otw - 8);
          ctx.fillStyle = oPnl >= 0 ? '#00F5A0' : '#FF3355';
          ctx.fillRect(otx, oeY - 9, otw, 17);
          ctx.fillStyle = oPnl >= 0 ? '#000000' : '#FFFFFF';
          ctx.fillText(oTag, otx + 6, oeY + 3);
        }
      }
      if (isRpl && typeof window.v80DrawReplayIntelOverlay === 'function') {
        window.v80DrawReplayIntelOverlay(ctx, b, activePos);
      }
      ctx.restore();
    };

    /* TWO-SECTION REPLAY WINDOW UI: Top = All 17 TFs + Normal/Renko | Left = 1-Tap 1Y Backtest (5-10s) + Full Yearly & Monthly P&L | Right = Manual 1Y Replay (1x-5000x) */
    window.dsmautospRenderReplayPanel = function(container) {
      /* Sync Active Tab Classes (Fixes dead tabs bug!) */
      var tL = document.getElementById('rbTabLive');
      var tM = document.getElementById('rbTabMatrix');
      var tT = document.getElementById('rbTabTrades');
      var curTab = (typeof rplBot !== 'undefined' && rplBot.tab) ? rplBot.tab : 'live';
      if (tL) tL.classList.toggle('active', curTab === 'live');
      if (tM) tM.classList.toggle('active', curTab === 'matrix');
      if (tT) tT.classList.toggle('active', curTab === 'trades');

      var loadHtml = dsmautospRpl.loading
        ? '<div class="rb-card" style="border-color:#00FFAA;"><div style="font-size:10px;font-weight:900;color:#00FFAA;margin-bottom:4px;">⏳ ' + dsmautospRpl.loadingMsg + ' (' + dsmautospRpl.loadingPct + '%)</div><div style="height:6px;background:#1E293B;border-radius:99px;overflow:hidden;"><div style="height:100%;width:' + dsmautospRpl.loadingPct + '%;background:#00FFAA;"></div></div></div>'
        : '';
      var errHtml = dsmautospRpl.lastError
        ? '<div class="rb-card" style="border-color:#FF4D6A;"><div style="font-size:9.8px;color:#FF4D6A;font-weight:800;margin-bottom:5px;">⚠ ' + dsmautospRpl.lastError + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;"><button class="sp-pill-btn active" onclick="v65Run1Tap1YearBacktest(event)">🔄 पुनः प्रयास करें</button><button class="sp-pill-btn" onclick="v66ToggleBackupHist(event)">' + (window.__v66AllowBackupHist ? '✓ बैकअप स्रोत चालू' : 'बैकअप स्रोत चालू करें') + '</button></div></div>'
        : '';

      /* TAB 2: 4-TIMEFRAME COMPARISON MATRIX */
      if (curTab === 'matrix') {
        var rowsHtml = (dsmautospRpl.matrixRows && dsmautospRpl.matrixRows.length)
          ? '<div style="overflow-x:auto;"><table class="v65-m-tbl"><thead><tr><th>TF</th><th>ट्रेड (जीत%)</th><th>रीलोड</th><th>बैंक</th><th>PF</th><th>शुद्ध P&amp;L</th></tr></thead><tbody>' +
            dsmautospRpl.matrixRows.map(function(r) {
              return '<tr>' +
                '<td style="color:#FFE047;font-weight:900;">' + r.tf + '</td>' +
                '<td>' + r.totalTrades + ' (' + r.winPct.toFixed(0) + '%)</td>' +
                '<td>' + r.reloads + '/5</td>' +
                '<td style="color:#00E5FF;">₹' + Math.round(r.bankInr) + '</td>' +
                '<td>' + r.pf.toFixed(2) + '</td>' +
                '<td style="color:' + (r.netTotalPnl >= 0 ? '#00FFAA' : '#FF4D6A') + ';font-weight:900;">' + (r.netTotalPnl >= 0 ? '+' : '') + '₹' + Math.round(r.netTotalPnl) + '</td>' +
              '</tr>';
            }).join('') + '</tbody></table></div>'
          : '<div style="font-size:9.8px;color:#94A3B8;text-align:center;padding:12px 0;">नीचे बटन दबाते ही 5m, 15m, 30m और 1h चारों टाइमफ्रेम पर 1-साल की सीधी तुलना तैयार हो जाएगी।</div>';

        container.innerHTML =
          '<div class="rb-card" style="border-color:#FFE047;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
              '<strong style="color:#FFE047;font-size:11px;">🏆 चारों टाइमफ्रेम 1-साल तुलना (5m · 15m · 30m · 1h)</strong>' +
            '</div>' +
            '<button class="sp-bnk-btn confirm" style="width:100%;height:32px;background:linear-gradient(90deg,#FFE047,#FFB800);color:#000;margin-bottom:6px;" onclick="v66Run4TfComparison(event)">🏆 1-टैप चारों TF तुलना चलाएँ</button>' +
            loadHtml + errHtml + rowsHtml +
          '</div>';
        return;
      }

      /* TAB 3: FULL TRADE LOG (Shows Live Manual Replay Trades + 1-Tap Backtest Trades!) */
      if (curTab === 'trades') {
        var listT = (dsmautospRpl.trades && dsmautospRpl.trades.length)
          ? dsmautospRpl.trades
          : ((dsmautospRpl.backtestReport && dsmautospRpl.backtestReport.trades) ? dsmautospRpl.backtestReport.trades : []);
        var srcT = (dsmautospRpl.trades && dsmautospRpl.trades.length) ? 'लाइव मैनुअल रीप्ले' : '1-टैप 1-साल बैकटेस्ट';
        container.innerHTML =
          '<div class="rb-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
              '<strong style="color:#FFE047;font-size:11px;">📜 ट्रेड लॉग (' + srcT + ')</strong>' +
              '<span style="font-size:9px;color:#00FFAA;">' + listT.length + ' हालिया ट्रेड</span>' +
            '</div>' +
            (listT.length ? listT.slice(0, 60).map(function(t) {
              var up = t.pnlInr >= 0;
              var dt = new Date((t.exitTime || t.entryTime || 0) * 1000 + 19800000);
              var dStr = dt.getUTCDate() + '/' + (dt.getUTCMonth() + 1) + ' ' + String(dt.getUTCHours()).padStart(2, '0') + ':' + String(dt.getUTCMinutes()).padStart(2, '0');
              return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid #1E293B;font-size:9.2px;">' +
                '<div><strong style="color:' + (t.side === 'long' ? '#00FFAA' : '#FF4D6A') + ';">' + (t.side === 'long' ? '▲ LONG' : '▼ SHORT') + '</strong> · ' + t.lots + 'L · ' + t.reason + '<div style="font-size:8px;color:#94A3B8;">$' + t.entry + ' → $' + t.exit + ' · ' + dStr + '</div></div>' +
                '<strong style="color:' + (up ? '#00FFAA' : '#FF4D6A') + ';">' + (up ? '+' : '') + '₹' + Math.round(t.pnlInr) + '</strong>' +
              '</div>';
            }).join('') : '<div style="font-size:9.8px;color:#94A3B8;text-align:center;padding:12px 0;">अभी तक कोई ट्रेड लॉग नहीं है — पहले बाएँ से 1-टैप बैकटेस्ट या दाएँ से मैनुअल रीप्ले चलाएँ।</div>') +
          '</div>';
        return;
      }

      /* TAB 1 (DEFAULT): EXACT CLASSIC SCREENSHOT-STYLE REPLAY POPUP (PURE DSMAUTOSP · 1x–5000x LIVE SPEED · LIVE PROGRESS & SUMMARY CARD!) */
      var spPillEl = document.getElementById('rbStatusPill');
      if (spPillEl) {
        spPillEl.className = 'rb-pill ' + (rplBot.enabled ? 'on' : 'off');
        spPillEl.textContent = (rplBot.enabled ? '● ON · ' : '○ OFF · ') + (dsmautospRpl.selectedTf || '5m') + ' · 25x';
      }

      var tfChips = TIMEFRAMES.map(function(tf) {
        var act = (dsmautospRpl.selectedTf === tf.id) ? ' active' : '';
        return '<button class="v65-tf-chip' + act + '" onclick="v65SetReplayTf(\'' + tf.id + '\',event)">' + tf.label + '</button>';
      }).join('');

      var curSpdStr = String((typeof replayState !== 'undefined' && replayState.speed && replayState.speed !== 'real') ? replayState.speed : '5000');
      var spdList = ['1', '2', '5', '15', '30', '50', '250', '1000', '5000'];
      var spdBtnsHtml = spdList.map(function(sv) {
        return '<button class="v69-spd-btn' + (curSpdStr === sv ? ' active' : '') + '" onclick="v69SetLiveSpeed(\'' + sv + '\',event)">' + sv + 'x</button>';
      }).join('');

      var totalAll = (typeof replayState !== 'undefined' && replayState.active && replayState.allCandles) ? replayState.allCandles.length : 0;
      var remBars = (typeof replayState !== 'undefined' && replayState.active && replayState.futureCandles) ? replayState.futureCandles.length : 0;
      var doneBars = Math.max(0, totalAll - remBars);
      var progPct = totalAll > 0 ? Math.min(100, Math.round((doneBars / totalAll) * 100)) : 0;

      var tot = dsmautospRpl.wins + dsmautospRpl.losses;
      var wr = tot ? Math.round((dsmautospRpl.wins / tot) * 100) : 0;
      var netLivePnl = Math.round((dsmautospRpl.fundInr + dsmautospRpl.bankLockedInr) - dsmautospRpl.pocketInr);

      var repHtml = '';
      var rep = dsmautospRpl.backtestReport;
      if (rep) {
        var vCol = rep.verdict === 'PROFIT' ? '#00FFAA' : (rep.verdict === 'NEUTRAL' ? '#FFE047' : '#FF4D6A');
        var vTxt = rep.verdict === 'PROFIT' ? '✅ निष्कर्ष: पैसा बनाएगा (मुनाफे में)' : (rep.verdict === 'NEUTRAL' ? '⚠ निष्कर्ष: बराबरी / मध्यम जोखिम' : '❌ निष्कर्ष: घाटे में (पैसा डुबा सकता है)');
        var bodyPnl = '';
        if (dsmautospRpl.pnlTab === 'monthly') {
          var mRows = rep.monthly.map(function(m) {
            var wp = m.trades ? Math.round((m.wins / m.trades) * 100) : 0;
            return '<tr>' +
              '<td style="color:#FFFFFF;font-weight:800;">' + m.label + '</td>' +
              '<td>' + m.trades + ' (' + wp + '%)</td>' +
              '<td style="color:#FFE047;">' + m.reloads + '</td>' +
              '<td style="color:#00E5FF;">₹' + Math.round(m.bankInr) + '</td>' +
              '<td style="color:#94A3B8;">₹' + Math.round(m.feesInr) + '</td>' +
              '<td style="color:' + (m.netPnlInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';font-weight:900;">' + (m.netPnlInr >= 0 ? '+' : '') + '₹' + Math.round(m.netPnlInr) + '</td>' +
            '</tr>';
          }).join('');
          bodyPnl = '<div style="overflow-x:auto;"><table class="v65-m-tbl"><thead><tr><th>महीना</th><th>ट्रेड (जीत%)</th><th>रीलोड</th><th>बैंक</th><th>फीस+GST</th><th>शुद्ध P&amp;L</th></tr></thead><tbody>' + mRows + '</tbody></table></div>';
        } else {
          var detOpen = !!dsmautospRpl.showExtraPnl;
          bodyPnl =
            '<div class="v67-pnl-main">' +
              '<div class="v67-pnl-big accent">' +
                '<span class="k">शुद्ध लाभ / हानि (रिटर्न %)</span>' +
                '<strong class="v" style="color:' + (rep.netTotalPnl >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (rep.netTotalPnl >= 0 ? '+' : '') + '₹' + Math.round(rep.netTotalPnl).toLocaleString('en-IN') + '</strong>' +
                '<span class="s" style="color:' + (rep.netRoiPct >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (rep.netRoiPct >= 0 ? '+' : '') + rep.netRoiPct.toFixed(1) + '% शुद्ध रिटर्न</span>' +
              '</div>' +
              '<div class="v67-pnl-big accent">' +
                '<span class="k">🏦 DSMAUTOSP बैंक जमा</span>' +
                '<strong class="v" style="color:#FFE047;">₹' + Math.round(rep.bankInr).toLocaleString('en-IN') + '</strong>' +
                '<span class="s">अंतिम फंड: ₹' + Math.round(rep.finalFundInr).toLocaleString('en-IN') + '</span>' +
              '</div>' +
              '<div class="v67-pnl-big">' +
                '<span class="k">कुल ट्रेड व जीत प्रतिशत</span>' +
                '<strong class="v" style="color:#00FFAA;">' + rep.winPct.toFixed(1) + '%</strong>' +
                '<span class="s">' + rep.totalTrades + ' ट्रेड (' + rep.wins + ' जीत / ' + rep.losses + ' हार)</span>' +
              '</div>' +
              '<div class="v67-pnl-big">' +
                '<span class="k">अधिकतम गिरावट व रीलोड</span>' +
                '<strong class="v" style="color:#FF4D6A;">-' + rep.maxDdPct.toFixed(1) + '%</strong>' +
                '<span class="s" style="color:#FFE047;">रीलोड: ' + rep.reloads + ' / 5 (जेब ₹' + Math.round(rep.pocketInr) + ')</span>' +
              '</div>' +
              '<div class="v67-pnl-big">' +
                '<span class="k">प्रॉफिट फैक्टर · स्पाइक कट</span>' +
                '<strong class="v" style="color:' + (rep.pf >= 1.2 ? '#00FFAA' : '#FFE047') + ';">' + rep.pf.toFixed(2) + '</strong>' +
                '<span class="s">25% स्पाइक कट: ' + rep.spikeHits + ' बार</span>' +
              '</div>' +
              '<div class="v67-pnl-big">' +
                '<span class="k">कुल फीस + 18% GST</span>' +
                '<strong class="v" style="color:#CBD5E1;">₹' + Math.round(rep.totalFeesInr).toLocaleString('en-IN') + '</strong>' +
                '<span class="s">डेल्टा इंडिया सटीक दर</span>' +
              '</div>' +
            '</div>' +
            '<button class="sp-pill-btn" style="width:100%;height:24px;font-size:8.6px;margin-top:2px;" onclick="v67ToggleExtraPnl(event)">' + (detOpen ? '▲ विस्तृत विवरण छुपाएँ' : '▼ विस्तृत विवरण देखें (औसत जीत-हार · लगातार जीत/हार)') + '</button>' +
            (detOpen ? (
              '<div class="v65-pnl-grid" style="margin-top:5px;">' +
                '<div class="v65-pnl-cell"><span class="v65-pnl-k">औसत जीत / हार</span><strong class="v65-pnl-v">₹' + Math.round(rep.avgWin) + ' / ₹' + Math.round(rep.avgLoss) + '</strong></div>' +
                '<div class="v65-pnl-cell"><span class="v65-pnl-k">सबसे बड़ा जीत / हार</span><strong class="v65-pnl-v">+₹' + Math.round(rep.maxWin) + ' / ₹' + Math.round(rep.maxLoss) + '</strong></div>' +
                '<div class="v65-pnl-cell"><span class="v65-pnl-k">लगातार जीत / हार</span><strong class="v65-pnl-v">' + rep.maxWStrk + 'W / ' + rep.maxLStrk + 'L</strong></div>' +
              '</div>'
            ) : '');
        }
        repHtml =
          '<div class="rb-card" style="border-color:' + vCol + ';margin-top:5px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
              '<strong style="color:' + vCol + ';font-size:10.5px;">' + vTxt + '</strong>' +
              '<span style="font-size:8.4px;color:#94A3B8;">' + rep.elapsedSec + 's · ' + rep.barCount + ' कैंडल</span>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:5px;">' +
              '<button class="sp-pill-btn ' + (dsmautospRpl.pnlTab === 'yearly' ? 'active' : '') + '" onclick="v65SetReplayPnlTab(\'yearly\',event)">📊 पूरे 1 साल का P&amp;L</button>' +
              '<button class="sp-pill-btn ' + (dsmautospRpl.pnlTab === 'monthly' ? 'active' : '') + '" onclick="v65SetReplayPnlTab(\'monthly\',event)">📅 12 महीने का P&amp;L</button>' +
            '</div>' +
            bodyPnl +
          '</div>';
      }

      container.innerHTML =
        (typeof window.v80RenderReplayIntelCard === 'function' ? window.v80RenderReplayIntelCard() : '') +
        '<div class="v69-top-row-2">' +
          '<button class="v69-btn-green" onclick="toggleReplayAutoBotRun(event)">⚡ ST क्लोज़ BUY ↔ SELL फ्लिप</button>' +
          '<button class="v69-btn-dark" onclick="toggleDsmBankDrawer(event)">🏦 DSMAUTOSP बैंक खोलें</button>' +
        '</div>' +
        '<div class="rb-card" style="padding:6px 7px;margin-bottom:5px;">' +
          '<div class="v65-tf-strip" style="padding-bottom:4px;">' + tfChips + '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:4px;">' +
            '<button class="sp-pill-btn ' + (dsmautospRpl.candleStyle === 'normal' ? 'green-act' : '') + '" style="height:24px;font-size:8.8px;" onclick="v65SetReplayCandleStyle(\'normal\',event)">कैंडल</button>' +
            '<button class="sp-pill-btn ' + (dsmautospRpl.candleStyle === 'renko' ? 'green-act' : '') + '" style="height:24px;font-size:8.8px;" onclick="v65SetReplayCandleStyle(\'renko\',event)">रेंको</button>' +
            '<button class="sp-pill-btn ' + (dsmautospRpl.rangeMode === '2025_1y' ? 'active' : '') + '" style="height:24px;font-size:8.8px;" onclick="v65SetReplayRange(\'2025_1y\',event)">2025 (1Y)</button>' +
            '<button class="sp-pill-btn ' + (dsmautospRpl.rangeMode === '2025_now' ? 'active' : '') + '" style="height:24px;font-size:8.8px;" onclick="v65SetReplayRange(\'2025_now\',event)">2025→आज</button>' +
          '</div>' +
        '</div>' +
        '<div class="rb-card" style="padding:6px 7px;margin-bottom:5px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;font-size:8.8px;">' +
            '<span style="color:#FFE047;font-weight:800;">⚡ लाइव रनिंग गति (ट्रेड के बीच कभी भी बदलें)</span>' +
            '<strong id="v69LiveSpdLbl" style="color:#00FFAA;">' + curSpdStr + 'x</strong>' +
          '</div>' +
          '<div class="v69-spd-grid">' + spdBtnsHtml + '</div>' +
        '</div>' +
        '<div class="v69-top-row-2">' +
          '<button class="v69-btn-live-go" onclick="v65StartManual1YearReplay(event)">▶ 2025 (1 साल) लाइव शुरू</button>' +
          '<button class="v69-btn-gold" onclick="v65Run1Tap1YearBacktest(event)">⚡ पूरा 2025 (1 साल) तुरंत</button>' +
        '</div>' +
        '<div class="v69-top-row-2">' +
          '<button class="v69-btn-green" style="height:27px;font-size:8.8px;' + (dsmautospRpl.reloadBankFirst ? '' : 'background:#141E30;color:#CBD5E1;border-color:#334155;') + '" onclick="v69ToggleReloadOrder(event)">🏦 रीलोड: ' + (dsmautospRpl.reloadBankFirst ? 'बैंक पहले' : 'जेब पहले') + '</button>' +
          '<button class="v69-btn-green" style="height:27px;font-size:8.8px;' + (dsmautospRpl.reloadOnZero ? '' : 'background:#141E30;color:#FF6B81;border-color:#FF4D6A;') + '" onclick="v69ToggleReloadZero(event)">🔄 ज़ीरो पर रीलोड ' + (dsmautospRpl.reloadOnZero ? 'ON (5 राउंड)' : 'OFF') + '</button>' +
        '</div>' +
        '<div class="v69-top-row-2">' +
          '<button class="sp-pill-btn" style="height:25px;font-size:8.5px;" onclick="v68StartCutPointReplay(event)">✂ कैंडल काटकर रीप्ले</button>' +
          '<button class="sp-pill-btn ' + (window.__v66AllowBackupHist ? 'active' : '') + '" style="height:25px;font-size:8.5px;" onclick="v66ToggleBackupHist(event)">' + (window.__v66AllowBackupHist ? '🔄 बैकअप: ON' : '🔒 केवल डेल्टा · 0.05%+GST') + '</button>' +
        '</div>' +
        '<button class="sp-pill-btn" style="width:100%;height:26px;font-size:8.8px;margin-bottom:4px;border-color:#4B3540;color:#F8FAFC;" onclick="dsmautospResetReplay(event)">🗑 वॉलेट व सभी पुराने ट्रेड रीसेट करें (₹500)</button>' +
        '<div class="v69-prog-wrap">' +
          '<div class="v69-prog-top">' +
            '<span id="v69ProgTxt">प्रगति (' + dsmautospRpl.selectedTf + ' · ' + curSpdStr + 'x): ' + doneBars + '/' + totalAll + ' कैंडल</span>' +
            '<strong id="v69ProgPct" style="color:#00FFAA;">' + progPct + '%</strong>' +
          '</div>' +
          '<div class="v69-prog-bar"><div id="v69ProgFill" class="v69-prog-fill" style="width:' + progPct + '%;"></div></div>' +
        '</div>' +
        loadHtml +
        errHtml +
        '<div id="v69RplLiveCard" class="v69-live-card">' +
          '<div class="v69-lc-row" style="border-bottom:1px solid #1E293B;padding-bottom:4px;margin-bottom:3px;">' +
            '<strong style="color:#FFE047;font-size:9.5px;">● DSMAUTOSP व ST(10,2) (₹500 · 25x)</strong>' +
            '<span id="v69LcClosed" style="color:#CBD5E1;font-weight:800;">बंद: ' + tot + '</span>' +
          '</div>' +
          '<div class="v69-lc-row">' +
            '<strong style="color:#FFFFFF;font-size:9.6px;">⚡ #1 DSMAUTOSP (सुपरट्रेंड फ्लिप · 25% SL)</strong>' +
            '<strong id="v69LcFundPnl" style="color:' + (netLivePnl >= 0 ? '#00FFAA' : '#FF4D6A') + ';font-size:10px;">₹' + Math.round(dsmautospRpl.fundInr) + ' (' + (netLivePnl >= 0 ? '+' : '') + '₹' + netLivePnl + ')</strong>' +
          '</div>' +
          '<div class="v69-lc-row">' +
            '<span id="v69LcActFund" style="color:#CBD5E1;">सक्रिय खाता: ₹' + Math.round(dsmautospRpl.fundInr) + '</span>' +
            '<span id="v69LcBank" style="color:#7CE8FF;font-weight:800;">🏦 बैंक: ₹' + Math.round(dsmautospRpl.bankLockedInr) + ' (कुल ₹' + Math.round(dsmautospUnifiedBank.balanceInr || 0) + ')</span>' +
          '</div>' +
          '<div class="v69-lc-row">' +
            '<span style="color:#FFE047;">⚡ उल्टा फ्लिप TP/SL · 🛡️ 25% स्पाइक SL</span>' +
            '<span style="color:#00FFAA;font-weight:800;">100% बैलेंस उपयोग</span>' +
          '</div>' +
          '<div class="v69-lc-row">' +
            '<span id="v69LcReloads" style="color:#00FFAA;">रीलोड: ' + dsmautospRpl.reloadsUsed + '/5 (बैंक ' + (dsmautospRpl.bankReloads || 0) + ' · जेब ' + (dsmautospRpl.pocketReloads || 0) + ')</span>' +
            '<span id="v69LcFees" style="color:#FF9F7A;">चार्ज+GST: ₹' + Math.round(dsmautospRpl.totalFeesInr || 0) + '</span>' +
          '</div>' +
          '<div class="v69-lc-foot">' +
            '<span id="v69LcPocket">जेब पूंजी: ₹' + Math.round(dsmautospRpl.pocketInr) + '</span>' +
            '<span id="v69LcTrades">ट्रेड: ' + tot + ' (' + dsmautospRpl.wins + 'W/' + dsmautospRpl.losses + 'L) · जीत%: ' + wr + '%</span>' +
            '<span id="v69LcZeros">ज़ीरो: ' + (dsmautospRpl.zeroHits || 0) + ' · 🛡️' + dsmautospRpl.spikeStops + '</span>' +
          '</div>' +
        '</div>' +
        repHtml;
    };

    /* v69 Live Replay Control Helpers + 80ms Throttled Fast Live Card Updater (Silky Smooth even at 5000x!) */
    window.v69SetLiveSpeed = function(spd, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.onReplaySpeedChange === 'function') {
        window.onReplaySpeedChange(spd);
      } else if (typeof replayState !== 'undefined') {
        replayState.speed = String(spd);
      }
      var sel = document.getElementById('rplSpeedSel');
      if (sel) sel.value = String(spd);
      if (rplBot.panelOpen) renderReplayBotPanel();
      showSmartToast('⚡ रीप्ले गति: ' + spd + 'x');
    };

    window.v69ToggleReloadOrder = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmautospRpl.reloadBankFirst = !dsmautospRpl.reloadBankFirst;
      if (rplBot.panelOpen) renderReplayBotPanel();
    };

    window.v69ToggleReloadZero = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmautospRpl.reloadOnZero = !dsmautospRpl.reloadOnZero;
      if (rplBot.panelOpen) renderReplayBotPanel();
    };

    var __v69LastCardRefreshMs = 0;
    window.v69RefreshReplayLiveCardFast = function() {
      var nowM = Date.now();
      if (nowM - __v69LastCardRefreshMs < 80) return;
      __v69LastCardRefreshMs = nowM;
      var card = document.getElementById('v69RplLiveCard');
      if (!card) return;
      var totalAll = (typeof replayState !== 'undefined' && replayState.active && replayState.allCandles) ? replayState.allCandles.length : 0;
      var remBars = (typeof replayState !== 'undefined' && replayState.active && replayState.futureCandles) ? replayState.futureCandles.length : 0;
      var doneBars = Math.max(0, totalAll - remBars);
      var progPct = totalAll > 0 ? Math.min(100, Math.round((doneBars / totalAll) * 100)) : 0;
      var curSpd = (typeof replayState !== 'undefined' && replayState.speed && replayState.speed !== 'real') ? replayState.speed : '1';
      var tot = dsmautospRpl.wins + dsmautospRpl.losses;
      var wr = tot ? Math.round((dsmautospRpl.wins / tot) * 100) : 0;
      var netLive = Math.round((dsmautospRpl.fundInr + dsmautospRpl.bankLockedInr) - dsmautospRpl.pocketInr);

      var eP = document.getElementById('v69ProgTxt');
      var ePP = document.getElementById('v69ProgPct');
      var ePF = document.getElementById('v69ProgFill');
      var eC = document.getElementById('v69LcClosed');
      var eFP = document.getElementById('v69LcFundPnl');
      var eAF = document.getElementById('v69LcActFund');
      var eBk = document.getElementById('v69LcBank');
      var eRl = document.getElementById('v69LcReloads');
      var eFe = document.getElementById('v69LcFees');
      var ePk = document.getElementById('v69LcPocket');
      var eTr = document.getElementById('v69LcTrades');
      var eZr = document.getElementById('v69LcZeros');

      if (eP) eP.textContent = 'प्रगति (' + dsmautospRpl.selectedTf + ' · ' + curSpd + 'x): ' + doneBars + '/' + totalAll + ' कैंडल';
      if (ePP) ePP.textContent = progPct + '%';
      if (ePF) ePF.style.width = progPct + '%';
      if (eC) eC.textContent = 'बंद: ' + tot;
      if (eFP) {
        eFP.style.color = netLive >= 0 ? '#00FFAA' : '#FF4D6A';
        eFP.textContent = '₹' + Math.round(dsmautospRpl.fundInr) + ' (' + (netLive >= 0 ? '+' : '') + '₹' + netLive + ')';
      }
      if (eAF) eAF.textContent = 'सक्रिय खाता: ₹' + Math.round(dsmautospRpl.fundInr);
      if (eBk) eBk.textContent = '🏦 बैंक: ₹' + Math.round(dsmautospRpl.bankLockedInr) + ' (कुल ₹' + Math.round(dsmautospUnifiedBank.balanceInr || 0) + ')';
      if (eRl) eRl.textContent = 'रीलोड: ' + dsmautospRpl.reloadsUsed + '/5 (बैंक ' + (dsmautospRpl.bankReloads || 0) + ' · जेब ' + (dsmautospRpl.pocketReloads || 0) + ')';
      if (eFe) eFe.textContent = 'चार्ज+GST: ₹' + Math.round(dsmautospRpl.totalFeesInr || 0);
      if (ePk) ePk.textContent = 'जेब पूंजी: ₹' + Math.round(dsmautospRpl.pocketInr);
      if (eTr) eTr.textContent = 'ट्रेड: ' + tot + ' (' + dsmautospRpl.wins + 'W/' + dsmautospRpl.losses + 'L) · जीत%: ' + wr + '%';
      if (eZr) eZr.textContent = 'ज़ीरो: ' + (dsmautospRpl.zeroHits || 0) + ' · 🛡️' + dsmautospRpl.spikeStops;
    };

    setTimeout(v65SaveUnifiedBank, 400);


    /* ================= v67 LIVE RIGHT-WINDOW CANDLE STREAMER FOR 1-TAP AUTO BACKTEST ================= */
    var v67AutoVisTimer = null;

    window.v67ToggleExtraPnl = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      dsmautospRpl.showExtraPnl = !dsmautospRpl.showExtraPnl;
      if (rplBot.panelOpen) renderReplayBotPanel();
    };

    window.__v68AutoBtLiveSnap = null;

    /* Universal Real AMOLED Pro PNL Card Data Provider (Works identically on Manual Chart, Multi-Chart, Replay Manual & Replay Auto Backtest!) */
    window.v68GetActiveSpPnlSnapshot = function(symId, paneUid) {
      var usdRate = Number(USD_INR) || 85;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var livePx = (candles && candles.length) ? candles[candles.length - 1].close : (sObj.price || sObj.seed || 0);

      var curP = window.__DSM_APP_MODE || 'manual';
      if (curP === 'manual') return null;

      /* Priority 1 (Replay Profile ONLY): Live Auto 1-Tap Backtest Streaming Frame */
      if (curP === 'replay' && window.__v68AutoBtLiveSnap && window.__v68AutoBtLiveSnap.symId === symId) {
        return window.__v68AutoBtLiveSnap;
      }

      /* Priority 2 (Replay Profile ONLY): Replay Manual Backtest Active Futures Position */
      if (curP === 'replay' && typeof replayState !== 'undefined' && replayState && replayState.active && dsmautospRpl && dsmautospRpl.pos) {
        var rp = dsmautospRpl.pos;
        if (symId === currentSym || paneUid) {
          var diffR = (rp.side === 'long') ? (livePx - rp.entry) : (rp.entry - livePx);
          var grossUsdR = diffR * rp.lots * (rp.contractSize || 0.001);
          var feeUsdR = (rp.entry + livePx) * rp.lots * (rp.contractSize || 0.001) * 0.00059;
          var pnlUsdR = Number((grossUsdR - feeUsdR).toFixed(2));
          var pnlInrR = Number((pnlUsdR * usdRate).toFixed(1));
          var roiR = rp.marginInr > 0 ? ((pnlInrR / rp.marginInr) * 100) : 0;
          return {
            symId: symId,
            isLong: rp.side === 'long',
            sideLabel: '⚡ ' + (rp.side === 'long' ? 'LONG' : 'SHORT') + ' ' + rp.leverage + 'x',
            entry: rp.entry,
            pnlUsd: pnlUsdR,
            pnlInr: pnlInrR,
            roiPct: roiR,
            entryLabel: 'E $' + Number(rp.entry).toFixed(dec),
            tpLabel: 'TP उल्टा सुपरट्रेंड फ्लिप',
            slLabel: '🛡️ 25% SL $' + Number(rp.spikeSl).toFixed(dec),
            metaLabel: rp.lots + 'L · ₹' + Math.round(rp.marginInr) + ' · रीलोड ' + dsmautospRpl.reloadsUsed + '/5 · 🏦₹' + Math.round(dsmautospUnifiedBank.balanceInr || 0)
          };
        }
      }

      if (curP === 'replay') return null;

      var realLiveOk = !!(typeof brokerState !== 'undefined' && brokerState && brokerState.connected && String(brokerState.mode || '').toUpperCase() === 'LIVE');

      /* Priority 3 (Auto Bot = Demo ONLY | Real Delta = Connected LIVE Real ONLY): Active DSMAUTOSP Futures */
      if (typeof dsmautosp !== 'undefined' && dsmautosp && dsmautosp.futPos && dsmautosp.futPos.symId === symId) {
        var fp = dsmautosp.futPos;
        var allowFut = (curP === 'autobot' && !fp.isReal); /* v80 Fix: Real Delta shows ONLY genuine Delta positions! */
        if (allowFut) {
          var diffF = (fp.side === 'long') ? (livePx - fp.entry) : (fp.entry - livePx);
          var grossUsdF = diffF * fp.lots * (fp.contractSize || 0.001);
          var feeUsdF = (fp.entry + livePx) * fp.lots * (fp.contractSize || 0.001) * 0.00059;
          var pnlUsdF = Number((grossUsdF - feeUsdF).toFixed(2));
          var pnlInrF = Number((pnlUsdF * usdRate).toFixed(1));
          var roiF = fp.marginInr > 0 ? ((pnlInrF / fp.marginInr) * 100) : 0;
          return {
            symId: symId,
            isLong: fp.side === 'long',
            sideLabel: (fp.isReal ? '🔗 REAL ' : '⚡ ') + (fp.side === 'long' ? 'LONG' : 'SHORT') + ' ' + fp.leverage + 'x',
            entry: fp.entry,
            pnlUsd: pnlUsdF,
            pnlInr: pnlInrF,
            roiPct: roiF,
            entryLabel: 'E $' + Number(fp.entry).toFixed(dec),
            tpLabel: 'TP उल्टा सुपरट्रेंड फ्लिप',
            slLabel: '🛡️ 25% SL $' + Number(fp.spikeSl).toFixed(dec),
            metaLabel: fp.lots + 'L · ₹' + Math.round(fp.marginInr) + (fp.isReal ? ' · रियल Delta' : ' · डेमो DSMAUTOSP')
          };
        }
      }

      /* Priority 4 (Auto Bot = Demo ONLY | Real Delta = Connected LIVE Real ONLY): Active DSMAUTOSP Options (<$100) */
      if (typeof dsmautosp !== 'undefined' && dsmautosp && dsmautosp.optPos) {
        var op = dsmautosp.optPos;
        var allowOpt = (curP === 'autobot' && !op.isReal); /* v80 Fix: Real Delta shows ONLY genuine Delta positions! */
        var opUndSym = (op.coin === 'ETH') ? 'ETHUSD' : 'BTCUSD';
        if (allowOpt && (symId === opUndSym || symId === op.symId)) {
          var cSzO = (op.coin === 'ETH') ? 0.01 : 0.001;
          var curPremO = op.livePrem || op.entryPrem;
          var pnlInrO = Number((((curPremO - op.entryPrem) * op.lots * cSzO * usdRate) - (op.feeGstInr || 0)).toFixed(1));
          var pnlUsdO = Number((pnlInrO / usdRate).toFixed(2));
          var roiO = op.marginInr > 0 ? ((pnlInrO / op.marginInr) * 100) : 0;
          return {
            symId: symId,
            isLong: !!op.isCall,
            sideLabel: (op.isReal ? '🔗 ' : '💎 ') + (op.isCall ? 'CALL' : 'PUT') + ' <$100',
            entry: op.entryFutPx || livePx,
            pnlUsd: pnlUsdO,
            pnlInr: pnlInrO,
            roiPct: roiO,
            entryLabel: 'प्रीमियम $' + Number(op.entryPrem).toFixed(2) + '→$' + Number(curPremO).toFixed(2),
            tpLabel: 'TP 5m फ्यूचर्स फ्लिप',
            slLabel: '2% नियम + 18% GST',
            metaLabel: op.lots + 'L · ' + op.symId
          };
        }
      }

      /* Priority 5 (Real Delta Profile ONLY when LIVE connected): Live Exchange Position from VPS */
      if (curP === 'real' && realLiveOk && Array.isArray(brokerState.positions) && brokerState.positions.length) {
        for (var bi = 0; bi < brokerState.positions.length; bi++) {
          var bp0 = brokerState.positions[bi];
          if (!bp0) continue;
          var bpSym = String(bp0.product_symbol || bp0.symbol || '').toUpperCase();
          var bpSz = Number(bp0.size || 0);
          if (bpSym === symId && bpSz !== 0) {
            var bpEnt = Number(bp0.entry_price || livePx);
            var bpUpnlUsd = Number(bp0.unrealized_pnl || 0);
            var bpUpnlInr = Number((bpUpnlUsd * usdRate).toFixed(1));
            var bpMarginUsd = Math.max(0.01, Number(bp0.margin || 1));
            return {
              symId: symId,
              isLong: bpSz > 0,
              sideLabel: '🔗 REAL ' + (bpSz > 0 ? 'LONG' : 'SHORT'),
              entry: bpEnt,
              pnlUsd: Number(bpUpnlUsd.toFixed(2)),
              pnlInr: bpUpnlInr,
              roiPct: (bpUpnlUsd / bpMarginUsd) * 100,
              entryLabel: 'E $' + bpEnt.toFixed(dec),
              tpLabel: 'लाइव Delta India पोजीशन',
              slLabel: 'मार्जिन $' + bpMarginUsd.toFixed(2),
              metaLabel: Math.abs(bpSz) + 'L · ' + bpSym
            };
          }
        }
      }
      return null;
    };

    window.v67PlayAutoBacktestLiveCandles = function(rawBars, cutIdx, symObj, isRenko, rep) {
      if (v67AutoVisTimer) { clearInterval(v67AutoVisTimer); v67AutoVisTimer = null; }
      window.__v68AutoBtLiveSnap = null;
      if (!rawBars || rawBars.length < 30) return;

      var tfId = dsmautospRpl.selectedTf || currentTf || '5m';
      if (currentTf !== tfId && TF_MAP[tfId]) {
        currentTf = tfId;
        if (typeof elTfMiniLbl !== 'undefined' && elTfMiniLbl) elTfMiniLbl.textContent = currentTf;
      }
      if (typeof chartTypeState !== 'undefined') {
        chartTypeState.type = isRenko ? 'renko' : 'candles';
        if (typeof syncChartTypeUi === 'function') syncChartTypeUi();
      }

      var dispBars = (isRenko && typeof dsmBuildOriginalRenko === 'function')
        ? dsmBuildOriginalRenko(rawBars, symObj)
        : rawBars.slice();
      if (!dispBars || dispBars.length < 25) return;

      var startI = Math.max(15, Math.min(dispBars.length - 10, isRenko ? 20 : cutIdx));
      var totalSpan = dispBars.length - startI;
      var frames = 60;
      var stepBars = Math.max(1, Math.ceil(totalSpan / frames));
      var curEnd = startI;
      var dec = symObj.dec || 1;
      var cSize = symObj.contractSize || 0.001;
      var usdRate = Number(USD_INR) || 85;
      var timeline = (rep && Array.isArray(rep.timeline)) ? rep.timeline : [];

      var hud = document.getElementById('v67LiveBacktestHud');
      if (hud) {
        hud.classList.add('open');
        hud.textContent = '⚡ 1-साल लाइव बैकटेस्ट · 0%';
      }

      candles = dispBars.slice(0, curEnd);
      if (lwChart && candleSeries) {
        try { candleSeries.setData(candles.map(dsmMapBarForLw)); } catch (e) {}
      }

      v67AutoVisTimer = setInterval(function() {
        curEnd = Math.min(dispBars.length, curEnd + stepBars);
        var sliceFrom = Math.max(0, curEnd - 900);
        candles = dispBars.slice(sliceFrom, curEnd);
        if (lwChart && candleSeries) {
          try {
            candleSeries.setData(candles.map(dsmMapBarForLw));
            var nL = candles.length;
            if (nL > 65) lwChart.timeScale().setVisibleLogicalRange({ from: nL - 65, to: nL + 8 });
          } catch (e) {}
        }

        /* Drive the EXACT REAL AMOLED Pro PNL Card live at every backtest frame! */
        var barIdxNow = Math.min(dispBars.length - 1, curEnd - 1);
        var lastB = dispBars[barIdxNow];
        var tl = timeline[barIdxNow];
        if (lastB && tl) {
          if (tl.side) {
            var diffT = (tl.side === 'long') ? (lastB.close - tl.entry) : (tl.entry - lastB.close);
            var grossUsd = diffT * tl.lots * cSize;
            var feeUsd = (tl.entry + lastB.close) * tl.lots * cSize * 0.00059;
            var pnlUsd = Number((grossUsd - feeUsd).toFixed(2));
            var pnlInr = Number((pnlUsd * usdRate).toFixed(1));
            var roi = tl.marginInr > 0 ? ((pnlInr / tl.marginInr) * 100) : 0;
            window.__v68AutoBtLiveSnap = {
              symId: symObj.id,
              isLong: tl.side === 'long',
              sideLabel: '⚡ ' + (tl.side === 'long' ? 'LONG' : 'SHORT') + ' 25x',
              entry: tl.entry,
              pnlUsd: pnlUsd,
              pnlInr: pnlInr,
              roiPct: roi,
              entryLabel: 'E $' + Number(tl.entry).toFixed(dec),
              tpLabel: 'TP उल्टा फ्लिप · फंड ₹' + Math.round(tl.fund),
              slLabel: '🛡️ 25% SL $' + Number(tl.spikeSl).toFixed(dec),
              metaLabel: tl.lots + 'L · ट्रेड ' + tl.totalTrades + ' · रीलोड ' + tl.reloads + '/5 · 🏦₹' + Math.round(tl.bank)
            };
          } else {
            var netSoFar = Number(((tl.fund + tl.bank) - (500 + tl.reloads * 500)).toFixed(1));
            window.__v68AutoBtLiveSnap = {
              symId: symObj.id,
              isLong: netSoFar >= 0,
              sideLabel: '⚡ बैकटेस्ट लाइव',
              entry: lastB.close,
              pnlUsd: Number((netSoFar / usdRate).toFixed(2)),
              pnlInr: netSoFar,
              roiPct: (netSoFar / 500) * 100,
              entryLabel: 'फंड ₹' + Math.round(tl.fund),
              tpLabel: '🏦 बैंक ₹' + Math.round(tl.bank),
              slLabel: 'रीलोड ' + tl.reloads + '/5',
              metaLabel: 'ट्रेड ' + tl.totalTrades + ' · जीत ' + tl.wins
            };
          }
        }

        if (typeof computeSupertrend10_2 === 'function') computeSupertrend10_2();
        if (typeof renderDrawings === 'function') renderDrawings();
        if (typeof updatePosDock === 'function') updatePosDock();

        var pct = Math.min(100, Math.round(((curEnd - startI) / Math.max(1, totalSpan)) * 100));
        if (hud && lastB) {
          var dt = new Date(lastB.time * 1000 + 19800000);
          var dTxt = dt.getUTCDate() + '/' + (dt.getUTCMonth() + 1) + '/' + dt.getUTCFullYear();
          hud.textContent = '⚡ लाइव ' + rep.sym + ' (' + rep.tf + ') · ' + dTxt + ' · ' + pct + '%';
        }

        if (curEnd >= dispBars.length) {
          clearInterval(v67AutoVisTimer);
          v67AutoVisTimer = null;
          /* Show final 1-Year summary on the Real Pro PNL Card for 4.5s */
          window.__v68AutoBtLiveSnap = {
            symId: symObj.id,
            isLong: rep.netTotalPnl >= 0,
            sideLabel: rep.netTotalPnl >= 0 ? '✅ 1-साल मुनाफा' : '❌ 1-साल नुकसान',
            entry: lastB ? lastB.close : 0,
            pnlUsd: Number((rep.netTotalPnl / usdRate).toFixed(2)),
            pnlInr: Number(rep.netTotalPnl.toFixed(1)),
            roiPct: rep.netRoiPct,
            entryLabel: 'अंतिम फंड ₹' + Math.round(rep.finalFundInr),
            tpLabel: '🏦 बैंक ₹' + Math.round(rep.bankInr),
            slLabel: 'रीलोड ' + rep.reloads + '/5 · DD -' + rep.maxDdPct.toFixed(1) + '%',
            metaLabel: rep.totalTrades + ' ट्रेड · जीत ' + rep.winPct.toFixed(1) + '% · फीस ₹' + Math.round(rep.totalFeesInr)
          };
          if (typeof updatePosDock === 'function') updatePosDock();
          if (hud) {
            hud.textContent = '✅ 1-साल लाइव पूर्ण · ' + (rep.netTotalPnl >= 0 ? '+' : '') + '₹' + Math.round(rep.netTotalPnl);
            setTimeout(function() { if (hud) hud.classList.remove('open'); }, 3800);
          }
          setTimeout(function() {
            window.__v68AutoBtLiveSnap = null;
            if (typeof updatePosDock === 'function') updatePosDock();
          }, 5200);
        }
      }, 48);
    };


