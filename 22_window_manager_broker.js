/* DSM PRIME v84 — 22: सिंगल-विंडो प्रबंधक, लोगो/पिन लॉक व रियल डेल्टा 2-वे ब्रोकर हब */
/* DSM PRIME EXCHANGE INDIA v59 — MODULE: broker_pro.js */
'use strict';

/* ================= SINGLE-WINDOW AUTO-CLOSE MANAGER (PREVENTS OVERLAPPING WINDOWS) ================= */
    window.dsmCloseAllModalsExcept = function(keep) {
      try {
        if (keep !== 'popovers' && typeof closeAllPopovers === 'function') closeAllPopovers();
        if (keep !== 'drawsettings' && typeof closeDrawSettings === 'function') closeDrawSettings();
        if (keep !== 'autostrat' && typeof closeAutoStratPop === 'function') closeAutoStratPop();
        if (keep !== 'wallet' && typeof walletOpen !== 'undefined' && walletOpen && typeof closeWalletModal === 'function') closeWalletModal();
        if (keep !== 'broker' && typeof brokerOpen !== 'undefined' && brokerOpen && typeof closeBrokerPanel === 'function') closeBrokerPanel();
        if (keep !== 'notif' && typeof window.closeProNotifPanel === 'function') window.closeProNotifPanel();
        if (keep !== 'voice' && typeof window.closeVoiceStudioPanel === 'function') window.closeVoiceStudioPanel();
        if (keep !== 'autotrade' && typeof autoTradeOpen !== 'undefined' && autoTradeOpen && typeof closeAutoTradePanel === 'function') closeAutoTradePanel();
        if (keep !== 'optchain' && typeof optState !== 'undefined' && optState.open && typeof closeOptionChain === 'function') closeOptionChain();
        if (keep !== 'calc' && typeof calcOpen !== 'undefined' && calcOpen && typeof closeCalcPanel === 'function') closeCalcPanel();
        if (keep !== 'news' && typeof newsOpen !== 'undefined' && newsOpen && typeof closeNewsPanel === 'function') closeNewsPanel();
        if (keep !== 'v15hub' && typeof window.closeDsmV15Hub === 'function') {
          var v15Ov = document.getElementById('dsmV15HubOverlay');
          if (v15Ov && v15Ov.classList.contains('open')) window.closeDsmV15Hub();
        }
        if (keep !== 'rplbot' && keep !== 'replaybot' && typeof window.closeReplayBotPanel === 'function') {
          var rbBd = document.getElementById('rplBotBackdrop');
          if (rbBd && rbBd.classList.contains('open')) window.closeReplayBotPanel();
        }
        if (keep !== 'limitorder' && typeof loState !== 'undefined' && loState.open && typeof closeLimitOrderTicket === 'function') closeLimitOrderTicket();
        if (keep !== 'bank' && typeof dsmBankOpen !== 'undefined' && dsmBankOpen && typeof closeDsmBankDrawer === 'function') closeDsmBankDrawer();
        if (keep !== 'replaybank' && typeof rplBot !== 'undefined' && rplBot.bankOpen && typeof closeReplayBankDrawer === 'function') closeReplayBankDrawer();
        if (keep !== 'logoshowcase' && elLogoShowcase && elLogoShowcase.classList.contains('open')) elLogoShowcase.classList.remove('open');
        if (keep !== 'indsettings' && typeof window.closeIndicatorSettingsModal === 'function') {
          var isBd = document.getElementById('indSettingsBackdrop');
          if (isBd && isBd.classList.contains('open')) window.closeIndicatorSettingsModal();
        }
        if (keep !== 'barsettings' && typeof window.closeBarSettingsModal === 'function') {
          var bsBd = document.getElementById('barSettingsBackdrop');
          if (bsBd && bsBd.classList.contains('open')) window.closeBarSettingsModal();
        }
        if (keep !== 'psych' && typeof window.closePsychologyGuard === 'function') {
          var psOv = document.getElementById('psychOverlay');
          if (psOv && psOv.classList.contains('open')) window.closePsychologyGuard();
        }
      } catch (e) {}
    };

    /* ================= v95 UNIVERSAL OPEN-WINDOW DETECTOR & 1 -> 2 -> 3 AUTO-SWITCH MANAGER ================= */
    window.v95HasAnyOpenWindow = function() {
      try {
        var ids = [
          'brokerBackdrop', 'v89NotifBackdrop', 'v92VoiceBackdrop', 'walletBackdrop',
          'autoTradeBackdrop', 'optChainBackdrop', 'calcBackdrop', 'newsBackdrop',
          'rplBotBackdrop', 'dsmV15HubOverlay', 'dsmBankBackdrop', 'dsmReplayBankBackdrop',
          'logoShowcaseOverlay', 'indSettingsBackdrop', 'barSettingsBackdrop', 'psychOverlay',
          'limitOrderOverlay', 'tfPopover', 'chartTypePopover', 'symPopover', 'drawPopover',
          'multiPopover', 'drawSettingsPop', 'autoStratPop'
        ];
        for (var i = 0; i < ids.length; i++) {
          var el = document.getElementById(ids[i]);
          if (el && el.classList.contains('open')) return true;
        }
        if ((typeof walletOpen !== 'undefined' && walletOpen) ||
            (typeof brokerOpen !== 'undefined' && brokerOpen) ||
            (typeof autoTradeOpen !== 'undefined' && autoTradeOpen) ||
            (typeof optState !== 'undefined' && optState && optState.open) ||
            (typeof calcOpen !== 'undefined' && calcOpen) ||
            (typeof newsOpen !== 'undefined' && newsOpen) ||
            (typeof dsmBankOpen !== 'undefined' && dsmBankOpen) ||
            (typeof rplBot !== 'undefined' && rplBot && (rplBot.panelOpen || rplBot.bankOpen)) ||
            (typeof loState !== 'undefined' && loState && loState.open) ||
            (typeof tfMenuOpen !== 'undefined' && tfMenuOpen) ||
            (typeof symMenuOpen !== 'undefined' && symMenuOpen) ||
            (typeof drawMenuOpen !== 'undefined' && drawMenuOpen) ||
            (typeof chartTypeMenuOpen !== 'undefined' && chartTypeMenuOpen) ||
            (typeof multiMenuOpen !== 'undefined' && multiMenuOpen) ||
            (typeof settingsOpen !== 'undefined' && settingsOpen) ||
            (typeof autoStratOpen !== 'undefined' && autoStratOpen)) {
          return true;
        }
      } catch (e) {}
      return false;
    };

    function v95WrapAutoSwitch(fnName, keepKey, isOpenCheckFn) {
      var orig = window[fnName];
      if (typeof orig !== 'function' || orig.__v95Wrapped) return;
      var wrapped = function() {
        var wasOpen = false;
        try { wasOpen = (typeof isOpenCheckFn === 'function') ? !!isOpenCheckFn() : false; } catch (e) {}
        if (!wasOpen && typeof window.dsmCloseAllModalsExcept === 'function') {
          window.dsmCloseAllModalsExcept(keepKey);
        }
        return orig.apply(this, arguments);
      };
      wrapped.__v95Wrapped = true;
      window[fnName] = wrapped;
    }

    function v95InstallUniversalAutoSwitch() {
      var elOpen = function(id) {
        return function() { var e = document.getElementById(id); return !!(e && e.classList.contains('open')); };
      };
      v95WrapAutoSwitch('toggleBrokerPanel', 'broker', elOpen('brokerBackdrop'));
      v95WrapAutoSwitch('toggleWalletModal', 'wallet', elOpen('walletBackdrop'));
      v95WrapAutoSwitch('toggleOptionChain', 'optchain', elOpen('optChainBackdrop'));
      v95WrapAutoSwitch('toggleAutoTradePanel', 'autotrade', elOpen('autoTradeBackdrop'));
      v95WrapAutoSwitch('toggleCalcPanel', 'calc', elOpen('calcBackdrop'));
      v95WrapAutoSwitch('toggleNewsPanel', 'news', elOpen('newsBackdrop'));
      v95WrapAutoSwitch('toggleTfMenu', 'popovers', elOpen('tfPopover'));
      v95WrapAutoSwitch('toggleDrawMenu', 'popovers', elOpen('drawPopover'));
      v95WrapAutoSwitch('toggleSymMenu', 'popovers', elOpen('symPopover'));
      v95WrapAutoSwitch('toggleMultiChartMenu', 'popovers', elOpen('multiPopover'));
      v95WrapAutoSwitch('toggleChartTypeMenu', 'popovers', elOpen('chartTypePopover'));
      v95WrapAutoSwitch('openIndicatorSettingsModal', 'indsettings', elOpen('indSettingsBackdrop'));
      v95WrapAutoSwitch('openBarSettingsModal', 'barsettings', elOpen('barSettingsBackdrop'));
      v95WrapAutoSwitch('openPsychologyGuard', 'psych', elOpen('psychOverlay'));
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function() { setTimeout(v95InstallUniversalAutoSwitch, 80); });
    } else {
      setTimeout(v95InstallUniversalAutoSwitch, 80);
    }

    /* Long-Press on Left Patti Candle/Renko Icon opens Renko Settings directly (Tap flips Candle/Renko) */
    (function bindCtLongPress() {
      var btn = document.getElementById('chartTypeBtn');
      if (!btn) return;
      var lpTmr = null;
      btn.addEventListener('touchstart', function(e) {
        lpTmr = setTimeout(function() {
          lpTmr = null;
          if (typeof toggleChartTypeMenu === 'function') toggleChartTypeMenu(e);
        }, 460);
      }, { passive: true });
      btn.addEventListener('touchend', function() { if (lpTmr) { clearTimeout(lpTmr); lpTmr = null; } }, { passive: true });
      btn.addEventListener('touchmove', function() { if (lpTmr) { clearTimeout(lpTmr); lpTmr = null; } }, { passive: true });
    })();

    /* ================= LOGO SHOWCASE, SETTINGS, TERMS & CONDITIONS AND OPTIONAL 4-DIGIT PIN LOCK ================= */
    function refreshLogoModalState() {
      var termsAt = window.__dsmLS.getItem('dsm_terms_accepted_at_v58') || '';
      var noteEl = document.getElementById('lscTermsAcceptedNote');
      var bdgEl = document.getElementById('lscTermsStatusBdg');
      if (termsAt) {
        if (noteEl) { noteEl.textContent = '✓ आपके द्वारा स्वीकृत: ' + termsAt; noteEl.style.color = '#00FFAA'; }
        if (bdgEl) { bdgEl.textContent = '✓ स्वीकृत'; bdgEl.style.color = '#00FFAA'; }
      } else {
        if (noteEl) { noteEl.textContent = 'कृपया नीचे बटन दबाकर नियम व शर्तों की पुष्टि करें'; noteEl.style.color = '#FFE047'; }
        if (bdgEl) { bdgEl.textContent = 'पुष्टि शेष'; bdgEl.style.color = '#FFE047'; }
      }

      var savedRate = Number(window.__dsmLS.getItem('dsm_usd_inr_rate_v58') || USD_INR || 85);
      if (isFinite(savedRate) && savedRate > 40) USD_INR = savedRate;
      var rateInp = document.getElementById('lscUsdRateInp');
      if (rateInp) rateInp.value = String(USD_INR);

      var voiceOff = window.__dsmLS.getItem('dsm_voice_alert_off_v58') === '1';
      var vBtn = document.getElementById('lscVoiceBtn');
      if (vBtn) {
        vBtn.textContent = voiceOff ? '🔇 बंद है' : '🔊 चालू है';
        vBtn.classList.toggle('green', !voiceOff);
      }

      var appPin = window.__dsmLS.getItem('dsm_app_lock_pin_v58') || '';
      var pLbl = document.getElementById('lscPinStateLbl');
      var pRem = document.getElementById('lscRemovePinBtn');
      if (pLbl) {
        pLbl.textContent = appPin ? '🔒 चालू' : 'बंद';
        pLbl.style.color = appPin ? '#00FFAA' : '#FFE047';
      }
      if (pRem) pRem.style.display = appPin ? 'inline-flex' : 'none';
    }

    window.setLogoModalTab = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var t = (tab === 'settings' || tab === 'brand' || tab === 'card' || tab === 'map') ? tab : 'card';
      var bCd = document.getElementById('lscTabCard');
      var bMp = document.getElementById('lscTabMap');
      var bBr = document.getElementById('lscTabBrand');
      var bSt = document.getElementById('lscTabSettings');
      var pCd = document.getElementById('lscPaneCard');
      var pMp = document.getElementById('lscPaneMap');
      var pBr = document.getElementById('lscPaneBrand');
      var pSt = document.getElementById('lscPaneSettings');
      if (bCd) bCd.classList.toggle('active', t === 'card');
      if (bMp) bMp.classList.toggle('active', t === 'map');
      if (bBr) bBr.classList.toggle('active', t === 'brand');
      if (bSt) bSt.classList.toggle('active', t === 'settings');
      if (pCd) pCd.style.display = (t === 'card') ? 'flex' : 'none';
      if (pMp) pMp.style.display = (t === 'map') ? 'flex' : 'none';
      if (pBr) pBr.style.display = (t === 'brand') ? 'flex' : 'none';
      if (pSt) pSt.style.display = (t === 'settings') ? 'flex' : 'none';
      refreshLogoModalState();
      if (t === 'card' && typeof window.v77RefreshExecCard === 'function') window.v77RefreshExecCard(false);
      if (t === 'map' && typeof window.v79RenderProjectMap === 'function') window.v79RenderProjectMap();
    };

    window.acceptDsmTerms = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var nowTxt = new Date().toLocaleString('hi-IN');
      window.__dsmLS.setItem('dsm_terms_accepted_at_v58', nowTxt);
      refreshLogoModalState();
      showSmartToast('✓ नियम व शर्तें सुरक्षित दर्ज हो गईं');
    };

    window.saveLogoAppSettings = function() {
      var inp = document.getElementById('lscUsdRateInp');
      var val = inp ? Number(inp.value) : 85;
      if (isFinite(val) && val >= 50 && val <= 150) {
        USD_INR = val;
        window.__dsmLS.setItem('dsm_usd_inr_rate_v58', String(val));
        if (typeof onPosCfgChange === 'function') onPosCfgChange();
        showSmartToast('✓ डॉलर दर ₹' + val + ' सेव की गई');
      }
    };

    window.toggleLogoVoiceAlert = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var curOff = window.__dsmLS.getItem('dsm_voice_alert_off_v58') === '1';
      window.__dsmLS.setItem('dsm_voice_alert_off_v58', curOff ? '0' : '1');
      refreshLogoModalState();
      showSmartToast(curOff ? '🔊 आवाज़ अलर्ट चालू' : '🔇 आवाज़ अलर्ट बंद');
    };

    window.saveAppPinLock = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var inp = document.getElementById('lscNewPinInp');
      var pin = (inp && inp.value || '').trim();
      if (!/^\d{4,6}$/.test(pin)) {
        showSmartToast('कृपया 4 से 6 अंकों का संख्यात्मक पिन डालें');
        return;
      }
      window.__dsmLS.setItem('dsm_app_lock_pin_v58', pin);
      if (inp) inp.value = '';
      refreshLogoModalState();
      showSmartToast('🔒 निजी ऐप पिन लॉक चालू हो गया');
    };

    window.removeAppPinLock = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.__dsmLS.removeItem('dsm_app_lock_pin_v58');
      refreshLogoModalState();
      showSmartToast('🔓 निजी ऐप पिन लॉक हटा दिया गया');
    };

    window.verifyAppGatePin = function() {
      var saved = window.__dsmLS.getItem('dsm_app_lock_pin_v58') || '';
      var inp = document.getElementById('appGatePinInp');
      var err = document.getElementById('appGatePinErr');
      var entered = (inp && inp.value || '').trim();
      if (!saved || entered === saved) {
        var gate = document.getElementById('dsmAppPinGate');
        if (gate) gate.classList.remove('open');
        if (inp) inp.value = '';
        if (err) err.textContent = '';
      } else {
        if (err) err.textContent = 'गलत पिन — कृपया सही पिन डालें';
      }
    };

    (function initAppPinGate() {
      var savedRate = Number(window.__dsmLS.getItem('dsm_usd_inr_rate_v58') || 0);
      if (isFinite(savedRate) && savedRate >= 50 && savedRate <= 150) USD_INR = savedRate;
      var savedPin = window.__dsmLS.getItem('dsm_app_lock_pin_v58') || '';
      if (savedPin) {
        var gate = document.getElementById('dsmAppPinGate');
        var gImg = document.getElementById('pinGateLogoImg');
        if (gImg) gImg.src = DSM_FULL_CREST_SRC;
        if (gate) gate.classList.add('open');
      }
    })();

    window.openLogoShowcase = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (ev && ev.preventDefault) ev.preventDefault();
      if (elLogoShowcase && elLogoShowcase.classList.contains('open')) {
        window.closeLogoShowcase(ev);
        return;
      }
      if (typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept('logoshowcase');
      var imgEl = document.getElementById('logoShowcaseImg');
      if (imgEl && !imgEl.src) imgEl.src = DSM_FULL_CREST_SRC;
      window.setLogoModalTab('card');
      if (elLogoShowcase) elLogoShowcase.classList.add('open');
    };
    window.closeLogoShowcase = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (elLogoShowcase) elLogoShowcase.classList.remove('open');
    };


    /* ================= DELTA EXCHANGE INDIA 2-WAY BROKER CONNECT HUB ================= */
    var BROKER_STORE_KEY = 'dsm_delta_broker_v1';

    function isStaticWebHostUrl(rawUrl) {
      var u = String(rawUrl || '').toLowerCase();
      return (
        u.indexOf('github.io') !== -1 ||
        u.indexOf('githubusercontent.com') !== -1 ||
        u.indexOf('pages.dev') !== -1 ||
        u.indexOf('netlify.app') !== -1 ||
        u.indexOf('vercel.app') !== -1 ||
        u.indexOf('gitlab.io') !== -1
      );
    }

    function detectAutoBridgeBase() {
      try {
        var loc = window.location;
        if (!loc || !loc.hostname) return '';
        /* v72: NEVER treat GitHub Pages or static hosting as a VPS Bridge (eliminates HTTP 404!) */
        if (isStaticWebHostUrl(loc.hostname)) return '';
        if (loc.protocol === 'http:' && (loc.hostname === 'localhost' || loc.hostname === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(loc.hostname))) {
          return loc.origin.replace(/\/+$/, '');
        }
        if (loc.protocol === 'https:' && loc.port && loc.port !== '443') {
          return loc.origin.replace(/\/+$/, '');
        }
      } catch (e) {}
      return '';
    }

    var brokerState = {
      url: detectAutoBridgeBase() || '',
      token: 'DSM2026',
      mode: 'TEST',          /* 'TEST' | 'LIVE' */
      connected: false,
      connecting: false,
      autoSync: true,
      routeManual: true,
      routeAuto: true,
      syncWallet: false,
      showToken: false,
      setupCollapsed: false,
      activeTab: 'wallet',
      publicIp: '--',
      wifiIp: '--',
      lastSyncTs: 0,
      lastError: '',
      wallet: { balance_usd: 0, available_usd: 0, blocked_usd: 0, upnl_usd: 0 },
      positions: [],
      orders: [],
      orderHistory: [],
      editingSym: null
    };

    try {
      var sBk = JSON.parse(window.__dsmLS.getItem(BROKER_STORE_KEY) || 'null');
      if (sBk && typeof sBk === 'object') {
        var autoBase = detectAutoBridgeBase();
        var savedUrl = (sBk.url && !isStaticWebHostUrl(sBk.url)) ? String(sBk.url) : '';
        brokerState.url = autoBase || savedUrl || '';
        if (!brokerState.url) {
          brokerState.connected = false;
          brokerState.lastError = '';
        }
        if (sBk.token !== undefined) brokerState.token = String(sBk.token);
        if (sBk.mode === 'LIVE' || sBk.mode === 'TEST') brokerState.mode = sBk.mode;
        if (typeof sBk.autoSync === 'boolean') brokerState.autoSync = sBk.autoSync;
        if (typeof sBk.routeManual === 'boolean') brokerState.routeManual = sBk.routeManual;
        if (typeof sBk.routeAuto === 'boolean') brokerState.routeAuto = sBk.routeAuto;
        if (typeof sBk.syncWallet === 'boolean') brokerState.syncWallet = sBk.syncWallet;
        if (typeof sBk.connected === 'boolean') brokerState.connected = sBk.connected;
        if (sBk.lastWallet && typeof sBk.lastWallet === 'object') brokerState.wallet = sBk.lastWallet;
        if (sBk.lastPublicIp && String(sBk.lastPublicIp) !== '--') brokerState.publicIp = String(sBk.lastPublicIp);
        if (isFinite(Number(sBk.lastSyncTs)) && Number(sBk.lastSyncTs) > 0) brokerState.lastSyncTs = Number(sBk.lastSyncTs);
      }
    } catch (e) {}
    brokerState.failCount = 0;

    var brokerOpen = false;
    var brokerFull = false;
    var brokerPollTimer = null;

    var elBrokerBtn = document.getElementById('brokerBtn');
    var elBrokerDot = document.getElementById('brokerStatusDot');
    var elBrokerBackdrop = document.getElementById('brokerBackdrop');
    var elBrokerPanel = document.getElementById('brokerPanel');
    var elBrokerBody = document.getElementById('brokerBody');
    var elBkHeadPill = document.getElementById('bkHeadPill');
    var elBkFullBtn = document.getElementById('bkFullBtn');

    function bkEsc(s) {
      return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function cleanBridgeBase(raw) {
      var u = String(raw || '').trim();
      if (!u) return '';
      u = u.replace(/\/webhook\/?$/i, '').replace(/\/health\/?$/i, '').replace(/\/+$/, '');
      if (u.indexOf('http://') !== 0 && u.indexOf('https://') !== 0) u = 'http://' + u;
      return u;
    }

    function saveBrokerState() {
      try {
        window.__dsmLS.setItem(BROKER_STORE_KEY, JSON.stringify({
          url: brokerState.url,
          token: brokerState.token,
          mode: brokerState.mode,
          autoSync: brokerState.autoSync,
          routeManual: brokerState.routeManual,
          routeAuto: brokerState.routeAuto,
          syncWallet: brokerState.syncWallet,
          connected: brokerState.connected,
          lastWallet: brokerState.wallet,
          lastPublicIp: brokerState.publicIp,
          lastSyncTs: brokerState.lastSyncTs
        }));
      } catch (e) {}
    }

    function syncBrokerChrome() {
      var isLive = brokerState.connected && brokerState.mode === 'LIVE';
      var isTest = brokerState.connected && brokerState.mode !== 'LIVE';
      if (elBrokerBtn) {
        elBrokerBtn.classList.toggle('brk-live', isLive);
        elBrokerBtn.classList.toggle('brk-test', isTest);
        elBrokerBtn.classList.toggle('active', brokerOpen && !brokerState.connected);
      }
      if (elBrokerDot) {
        elBrokerDot.className = 'brk-dot ' + (isLive ? 'live' : (isTest ? 'test' : (brokerState.lastError ? 'err' : '')));
      }
      if (elBkHeadPill) {
        if (brokerState.connecting) {
          elBkHeadPill.className = 'bk-pill test';
          elBkHeadPill.textContent = 'कनेक्ट हो रहा है...';
        } else if (isLive) {
          elBkHeadPill.className = 'bk-pill live';
          elBkHeadPill.textContent = '● LIVE जुड़ा है';
        } else if (isTest) {
          elBkHeadPill.className = 'bk-pill test';
          elBkHeadPill.textContent = '● TEST मोड';
        } else {
          elBkHeadPill.className = 'bk-pill' + (brokerState.lastError ? ' err' : '');
          elBkHeadPill.textContent = brokerState.lastError ? 'त्रुटि' : 'डिस्कनेक्ट';
        }
      }
      /* Keep Auto-Bot settings aligned automatically */
      if (typeof autoTrade !== 'undefined' && brokerState.url) {
        autoTrade.bridgeUrl = cleanBridgeBase(brokerState.url) + '/webhook';
        autoTrade.bridgeToken = brokerState.token || '';
        autoTrade.bridgeStatus = brokerState.connected ? 'connected' : 'offline';
        if (brokerState.connected && brokerState.routeAuto) {
          autoTrade.execMode = 'bridge';
        }
      }
    }

    function v87DiagnoseBridgeError(baseUrl, errMsg) {
      var u = String(baseUrl || '').trim();
      var em = String(errMsg || '');
      try {
        if (location && location.protocol === 'https:' && u.indexOf('http://') === 0) {
          return 'असुरक्षित लिंक ब्राउज़र ने रोका — सेटिंग/VPS टैब में सुरक्षित HTTPS लिंक या स्थायी डोमेन डालें';
        }
      } catch (e) {}
      if (u.indexOf('trycloudflare.com') !== -1) {
        return 'अस्थायी क्लाउडफ्लेयर टनल लिंक बंद या बदल गया है — सेटिंग/VPS टैब में नया लिंक डालें';
      }
      if (em && em.indexOf('HTTP ') === 0) {
        return 'मुंबई वीपीएस सर्वर जवाब त्रुटि (' + em + ') — 5 सेकंड में पुनः प्रयास जारी';
      }
      return 'मुंबई वीपीएस से संपर्क टूटा (संभवतः सर्वर रीस्टार्ट या नेटवर्क बाधा) — स्वतः पुनः जुड़ाव जारी';
    }

    function brokerFetch(path, method, bodyObj, retryLeft) {
      var base = cleanBridgeBase(brokerState.url);
      if (!base) return Promise.reject(new Error('ब्रिज सर्वर लिंक खाली है'));
      var hdrs = { 'Content-Type': 'application/json' };
      if (brokerState.token) hdrs['X-Bridge-Token'] = brokerState.token;
      var mth = String(method || 'GET').toUpperCase();
      var retries = (typeof retryLeft === 'number') ? retryLeft : (mth === 'GET' ? 1 : 0);

      function doTry(rem) {
        var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        var tid = ctrl ? setTimeout(function() { try { ctrl.abort(); } catch (e) {} }, 7500) : null;
        var opts = { method: mth, headers: hdrs, cache: 'no-store' };
        if (ctrl) opts.signal = ctrl.signal;
        if (bodyObj !== undefined && bodyObj !== null) opts.body = JSON.stringify(bodyObj);
        return fetch(base + path, opts).then(function(r) {
          if (tid) clearTimeout(tid);
          return r.json().catch(function() { return { ok: false, error: 'HTTP ' + r.status }; }).then(function(j) {
            if (!r.ok && j && j.ok !== false) j.ok = false;
            if (!r.ok && !j.error) j.error = 'HTTP ' + r.status;
            return j;
          });
        }).catch(function(err) {
          if (tid) clearTimeout(tid);
          if (rem > 0) {
            return new Promise(function(res) { setTimeout(res, 900); }).then(function() { return doTry(rem - 1); });
          }
          throw err;
        });
      }
      return doTry(retries);
    }

    function startBrokerPolling() {
      stopBrokerPolling();
      if (!brokerState.autoSync || !cleanBridgeBase(brokerState.url)) return;
      var pollStep = 0;
      brokerPollTimer = setInterval(function() {
        pollStep++;
        if (!brokerState.autoSync || !cleanBridgeBase(brokerState.url)) return;
        /* When temporarily disconnected, auto-retry every 5.6s so app reconnects instantly when VPS returns! */
        if (!brokerState.connected && (pollStep % 2 !== 0)) return;
        syncBrokerNow(false);
      }, 2800);
    }

    function stopBrokerPolling() {
      if (brokerPollTimer) { clearInterval(brokerPollTimer); brokerPollTimer = null; }
    }

    window.syncBrokerNow = function(showMsg, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var base = cleanBridgeBase(brokerState.url);
      if (!base || isStaticWebHostUrl(base)) {
        if (isStaticWebHostUrl(base)) brokerState.url = '';
        brokerState.connected = false;
        brokerState.connecting = false;
        brokerState.lastError = showMsg ? 'पहले सेटिंग/VPS टैब में अपना मुंबई क्लाउड VPS लिंक दर्ज करें' : '';
        syncBrokerChrome();
        if (brokerOpen) {
          var aeBk = document.activeElement;
          var typingBk = !!(aeBk && elBrokerPanel && elBrokerPanel.contains(aeBk) && (aeBk.tagName === 'INPUT' || aeBk.tagName === 'TEXTAREA' || aeBk.tagName === 'SELECT'));
          if (showMsg || (!typingBk && !brokerTouching)) renderBrokerPanel();
        }
        return;
      }
      brokerState.url = base;
      brokerFetch('/api/delta/state', 'GET').then(function(j) {
        if (!j || !j.ok) {
          brokerState.failCount = (brokerState.failCount || 0) + 1;
          var rawErr = (j && j.error) ? String(j.error) : 'Delta एक्सचेंज से डेटा नहीं मिला';
          if (rawErr === 'ऑफलाइन स्थिति') rawErr = v87DiagnoseBridgeError(base, '');
          brokerState.lastError = rawErr;
          if (showMsg || brokerState.failCount >= 2) brokerState.connected = false;
          if (j && j.public_ip && String(j.public_ip) !== '--') brokerState.publicIp = j.public_ip;
          syncBrokerChrome();
          if (brokerOpen) renderBrokerPanel();
          if (showMsg) showSmartToast('⚠ ' + brokerState.lastError);
          return;
        }
        brokerState.failCount = 0;
        brokerState.connected = true;
        brokerState.connecting = false;
        if (j && typeof window.v89OnVpsAlertsSync === 'function') {
          window.v89OnVpsAlertsSync(j.recent_alerts || [], j.push_status || null);
        }
        if (j && Array.isArray(j.pending_bank_alerts) && j.pending_bank_alerts.length && typeof window.dsmautospShowBankNotification === 'function') {
          var _al = j.pending_bank_alerts[0];
          if (_al && _al.id && window.__v70LastBankAlertId !== _al.id) {
            window.__v70LastBankAlertId = _al.id;
            window.dsmautospShowBankNotification(_al);
          }
        }
        brokerState.lastError = '';
        brokerState.mode = j.mode || brokerState.mode;
        brokerState.wallet = j.wallet || { balance_usd: 0, available_usd: 0, blocked_usd: 0, upnl_usd: 0 };
        brokerState.positions = Array.isArray(j.positions) ? j.positions : [];
        brokerState.orders = Array.isArray(j.orders) ? j.orders : [];
        brokerState.orderHistory = Array.isArray(j.order_history) ? j.order_history : [];
        brokerState.lastSyncTs = Date.now();
        if (!window.__v87LastBkSaveTs || (brokerState.lastSyncTs - window.__v87LastBkSaveTs) > 15000) {
          window.__v87LastBkSaveTs = brokerState.lastSyncTs;
          saveBrokerState();
        }
        if (j.public_ip && String(j.public_ip) !== '--') brokerState.publicIp = String(j.public_ip);
        else if (!brokerState.publicIp || brokerState.publicIp === '--') {
          var mIp = String(brokerState.url || '').match(/(\d+\.\d+\.\d+\.\d+)/);
          if (mIp) brokerState.publicIp = mIp[1];
        }
        if (j.vps_updater && typeof j.vps_updater === 'object') brokerState.vpsUpdater = j.vps_updater;
        if (j.dsmautosp_note) brokerState.lastBotNote = String(j.dsmautosp_note);
        brokerState.renkoLiveInfo = j.renko_live_info ? String(j.renko_live_info) : '';
        if (j.tsl_plan && typeof j.tsl_plan === 'object') brokerState.tslPlan = j.tsl_plan;
        if (j.renko_bricks && Array.isArray(j.renko_bricks.bricks) && j.renko_bricks.bricks.length >= 4) {
          var _prevSig105 = window.__v105VpsRenkoSig || '';
          var _newSig105 = String(j.renko_bricks.cfg_key || '') + '|' + j.renko_bricks.last_close + '|' + j.renko_bricks.dir + '|' + j.renko_bricks.bricks.length;
          window.__v105VpsRenkoSnap = j.renko_bricks;
          if (_newSig105 !== _prevSig105) {
            window.__v105VpsRenkoSig = _newSig105;
            var _isRplBk = (typeof replayState !== 'undefined' && replayState && replayState.active);
            if (!_isRplBk && typeof isMainRenkoMode === 'function' && isMainRenkoMode() && typeof window.dsmRenderChartTypeFromRaw === 'function') {
              if (window.__v109UserTouching) {
                window.__v109DeferredChartRefresh = true;
              } else {
                setTimeout(function() { try { window.dsmRenderChartTypeFromRaw(false); } catch (e) {} }, 40);
              }
            }
          }
        }
        if (j.st_telemetry && typeof j.st_telemetry === 'object') brokerState.stTelemetry = j.st_telemetry;
        if (typeof j.gh_token_saved === 'boolean') brokerState.ghTokenSaved = j.gh_token_saved;
        if (j.master_config && typeof window.v74AdoptMasterConfigFromVps === 'function') {
          window.v74AdoptMasterConfigFromVps(j.master_config, false);
        }
        try {
          var _posKey = brokerState.positions.map(function(x){ return x.symbol; }).sort().join(',');
          if (_posKey !== window.__v74LastWsPosKey) {
            window.__v74LastWsPosKey = _posKey;
            if (typeof subscribeWsForCurrent === 'function') subscribeWsForCurrent();
          }
        } catch (e) {}
        /* App Demo Wallet (₹500) and Real Delta India Account stay 100% separate */

        syncBrokerChrome();
        if (brokerOpen) {
          var aeBkOk = document.activeElement;
          var typingBkOk = !!(aeBkOk && elBrokerPanel && elBrokerPanel.contains(aeBkOk) && (aeBkOk.tagName === 'INPUT' || aeBkOk.tagName === 'TEXTAREA' || aeBkOk.tagName === 'SELECT'));
          if (showMsg || (!typingBkOk && !brokerTouching)) renderBrokerPanel();
        }
        /* v85 Anti-Jolt: Only repaint chart overlay canvas if real positions/prices actually changed! */
        var _v85DrawSig = brokerState.positions.map(function(p){ return p.symbol + ':' + p.size + ':' + p.entry_price + ':' + p.mark_price; }).join('|');
        if (_v85DrawSig !== window.__v85LastBrokerDrawSig) {
          window.__v85LastBrokerDrawSig = _v85DrawSig;
          if (typeof renderDrawings === 'function') renderDrawings();
        }
        if (showMsg) showSmartToast('✅ Delta India सिंक पूरा (' + brokerState.mode + ')');
      }).catch(function(err) {
        brokerState.failCount = (brokerState.failCount || 0) + 1;
        brokerState.connecting = false;
        if (showMsg || brokerState.failCount >= 2) brokerState.connected = false;
        brokerState.lastError = v87DiagnoseBridgeError(base, err && err.message ? err.message : '');
        syncBrokerChrome();
        if (brokerOpen) renderBrokerPanel();
        if (showMsg) showSmartToast('⚠ ' + brokerState.lastError);
      });
    };

    window.connectDeltaBroker = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var uEl = document.getElementById('bkUrlInp');
      var tEl = document.getElementById('bkTokInp');
      if (uEl) brokerState.url = cleanBridgeBase(uEl.value);
      if (tEl) brokerState.token = tEl.value.trim();
      if (!brokerState.url) { showSmartToast('पहले उबुंटू क्लाउड वीपीएस लिंक डालें'); return; }

      brokerState.connecting = true;
      brokerState.lastError = '';
      saveBrokerState();
      syncBrokerChrome();
      renderBrokerPanel();

      brokerFetch('/api/health', 'GET').catch(function() {
        return brokerFetch('/health', 'GET');
      }).then(function(h) {
        if (!h || !h.ok) throw new Error('ब्रिज सर्वर तैयार नहीं है');
        brokerState.wifiIp = h.wifi_ip || '--';
        brokerState.publicIp = h.public_ip || '--';
        if (h.mode) brokerState.mode = String(h.mode).toUpperCase();
        brokerState.connected = true;
        brokerState.connecting = false;
        brokerState.setupCollapsed = true; brokerState.activeTab = 'wallet';
        saveBrokerState();
        syncBrokerChrome();
        startBrokerPolling();
        syncBrokerNow(true);
        if (typeof window.dsmautospOnBrokerConnected === 'function') {
          window.dsmautospOnBrokerConnected(h);
        }
      }).catch(function(err) {
        brokerState.connected = false;
        brokerState.connecting = false;
        brokerState.lastError = 'कनेक्शन फेल: उबुंटू क्लाउड वीपीएस सर्वर चालू करें और सही लिंक जांचें';
        saveBrokerState();
        syncBrokerChrome();
        renderBrokerPanel();
        showSmartToast('❌ ब्रिज कनेक्ट नहीं हो सका');
      });
    };

    window.disconnectDeltaBroker = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      stopBrokerPolling();
      brokerState.connected = false;
      brokerState.connecting = false;
      brokerState.setupCollapsed = false;
      brokerState.positions = [];
      brokerState.orders = [];
      brokerState.lastError = '';
      if (typeof autoTrade !== 'undefined') autoTrade.execMode = 'paper';
      saveBrokerState();
      syncBrokerChrome();
      renderBrokerPanel();
      if (typeof renderDrawings === 'function') renderDrawings();
      showSmartToast('⏹ Delta ब्रोकर डिस्कनेक्ट हो गया');
    };

    window.switchBrokerMode = function(newMode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (newMode === 'LIVE') {
        if (!window.confirm('क्या आप सच में असली Delta Exchange India LIVE मोड चालू करना चाहते हैं? इसमें असली पैसे के ऑर्डर जाएंगे।')) return;
      }
      brokerState.mode = newMode;
      saveBrokerState();
      if (!brokerState.connected) {
        syncBrokerChrome();
        renderBrokerPanel();
        return;
      }
      brokerFetch('/api/delta/mode', 'POST', { mode: newMode }).then(function(j) {
        if (!j || !j.ok) {
          showSmartToast('⚠ ' + ((j && j.error) ? j.error : 'मोड नहीं बदला जा सका'));
          return;
        }
        brokerState.mode = j.mode;
        saveBrokerState();
        syncBrokerChrome();
        syncBrokerNow(false);
        showSmartToast(newMode === 'LIVE' ? '🟢 REAL LIVE Delta India मोड चालू!' : '🧪 SAFE TEST मोड चालू');
      }).catch(function() {
        showSmartToast('⚠ ब्रिज से संपर्क नहीं हुआ');
      });
    };

    window.toggleBrokerFlag = function(key, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      brokerState[key] = !brokerState[key];
      if (key === 'autoSync') {
        if (brokerState.autoSync && brokerState.connected) startBrokerPolling();
        else stopBrokerPolling();
      }
      saveBrokerState();
      syncBrokerChrome();
      renderBrokerPanel();
    };

    window.toggleBrokerSetupBox = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      brokerState.setupCollapsed = !brokerState.setupCollapsed;
      renderBrokerPanel();
    };

    window.toggleBrokerTokEye = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      brokerState.showToken = !brokerState.showToken;
      renderBrokerPanel();
    };

    window.brokerToggleEditSlTp = function(sym, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      brokerState.editingSym = (brokerState.editingSym === sym) ? null : sym;
      renderBrokerPanel();
    };

    window.brokerSubmitSlTp = function(sym, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var slEl = document.getElementById('bkEditSl_' + sym);
      var tpEl = document.getElementById('bkEditTp_' + sym);
      var slV = slEl && slEl.value ? Number(slEl.value) : null;
      var tpV = tpEl && tpEl.value ? Number(tpEl.value) : null;
      if (!slV && !tpV) { showSmartToast('SL या TP कीमत दर्ज करें'); return; }
      brokerFetch('/api/delta/modify_sltp', 'POST', { symbol: sym, sl_price: slV, tp_price: tpV }).then(function(j) {
        if (j && j.ok) {
          brokerState.editingSym = null;
          showSmartToast('🛡 ' + sym + ' SL/TP Delta पर अपडेट हो गया!');
          syncBrokerNow(false);
        } else {
          showSmartToast('⚠ ' + ((j && j.error) ? j.error : 'SL/TP अपडेट फेल'));
        }
      }).catch(function() { showSmartToast('⚠ ब्रिज कनेक्शन त्रुटि'); });
    };

    window.brokerClosePosition = function(sym, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var msg = sym === 'ALL' ? 'Delta Exchange India की सभी खुली पोजीशन मार्केट रेट पर बंद करें?' : (sym + ' की असली पोजीशन मार्केट रेट पर बंद करें?');
      if (!window.confirm(msg)) return;
      brokerFetch('/api/delta/close_position', 'POST', { symbol: sym }).then(function(j) {
        if (j && j.ok) {
          showSmartToast('✅ ' + (sym === 'ALL' ? 'सभी पोजीशन बंद हो गईं' : (sym + ' पोजीशन बंद हो गई')));
          setTimeout(function() { syncBrokerNow(false); }, 500);
        } else {
          showSmartToast('⚠ ' + ((j && j.error) ? j.error : 'पोजीशन बंद नहीं हुई'));
        }
      }).catch(function() { showSmartToast('⚠ ब्रिज कनेक्शन त्रुटि'); });
    };

    window.brokerCancelOrder = function(oid, pid, sym, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      brokerFetch('/api/delta/cancel_order', 'POST', { id: oid, product_id: pid, symbol: sym }).then(function(j) {
        if (j && j.ok) {
          showSmartToast('✕ ' + sym + ' ऑर्डर रद्द हो गया');
          setTimeout(function() { syncBrokerNow(false); }, 400);
        } else {
          showSmartToast('⚠ ' + ((j && j.error) ? j.error : 'ऑर्डर रद्द नहीं हुआ'));
        }
      }).catch(function() { showSmartToast('⚠ ब्रिज कनेक्शन त्रुटि'); });
    };

    window.brokerJumpSym = function(sym, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      closeBrokerPanel();
      if (SYMBOLS[sym]) {
        window.selectSym(sym);
      } else if (sym.indexOf('C-') === 0 || sym.indexOf('P-') === 0) {
        registerOptionSymbol(sym, null);
        window.selectSym(sym);
      }
    };

    /* 2-Way Hooks called by Manual Chart Order Ticket & Close Position */
    function brokerRouteManualOrder(payload) {
      /* v81 Strict Isolation: ONLY route to Real Delta India when active profile is 'real' — Manual demo NEVER touches Real Delta! */
      if ((window.__DSM_APP_MODE || 'manual') !== 'real') return;
      if (!brokerState.connected || !brokerState.routeManual) return;
      brokerFetch('/api/delta/order', 'POST', payload).then(function(j) {
        if (j && j.ok) {
          showSmartToast('🔗 Delta India (' + (j.mode || brokerState.mode) + '): ' + payload.symbol + ' ऑर्डर लगा!');
          setTimeout(function() { syncBrokerNow(false); }, 650);
        } else {
          showSmartToast('⚠ Delta ऑर्डर त्रुटि: ' + ((j && j.error) ? JSON.stringify(j.error).slice(0, 70) : 'Failed'));
        }
      }).catch(function() { showSmartToast('⚠ ब्रिज ऑफ़लाइन — ऑर्डर केवल लोकल लगा'); });
    }

    function brokerRouteCloseSymbol(sym) {
      /* v81 Strict Isolation: ONLY close on Real Delta India when active profile is 'real'! */
      if ((window.__DSM_APP_MODE || 'manual') !== 'real') return;
      if (!brokerState.connected || !brokerState.routeManual) return;
      var hasLive = false;
      for (var i = 0; i < brokerState.positions.length; i++) {
        if (brokerState.positions[i].symbol === sym) { hasLive = true; break; }
      }
      if (!hasLive) return;
      brokerFetch('/api/delta/close_position', 'POST', { symbol: sym }).then(function(j) {
        if (j && j.ok) {
          showSmartToast('🔗 Delta India पर भी ' + sym + ' पोजीशन बंद हो गई');
          setTimeout(function() { syncBrokerNow(false); }, 600);
        }
      }).catch(function() {});
    }

    /* Draw Real Delta Position Entry / SL / TP line cleanly on Main Chart so "idhar bhi dikhe, udhar bhi dikhe" */
    function drawBrokerLiveOverlay(ctx, b) {
      if (!brokerState.connected || !brokerState.positions.length) return;
      for (var i = 0; i < brokerState.positions.length; i++) {
        var p = brokerState.positions[i];
        if (p.symbol !== currentSym) continue;
        var ey = priceToY(p.entry_price);
        if (ey === null || !isFinite(ey)) continue;
        var isLong = p.side === 'long';
        var upnlUsd = Number(p.unrealized_pnl_usd || 0);
        var upnlInr = upnlUsd * USD_INR;
        var col = upnlUsd >= 0 ? '#00FFAA' : '#FF3355';
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(0, ey); ctx.lineTo(b.plotW, ey); ctx.stroke();

        var _tslDrawPx = (p.sl_price && isFinite(p.sl_price))
          ? Number(p.sl_price)
          : ((brokerState.tslPlan && brokerState.tslPlan.symbol === p.symbol && isFinite(Number(brokerState.tslPlan.tsl_px)) && Number(brokerState.tslPlan.tsl_px) > 0) ? Number(brokerState.tslPlan.tsl_px) : null);
        if (_tslDrawPx && isFinite(_tslDrawPx)) {
          var sly = priceToY(_tslDrawPx);
          if (sly !== null && isFinite(sly)) {
            ctx.strokeStyle = '#FFAA00'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.moveTo(0, sly); ctx.lineTo(b.plotW, sly); ctx.stroke();
            ctx.setLineDash([]);
            var _isBotTsl109 = !!(brokerState.tslPlan && brokerState.tslPlan.bot_managed); var _tslTag = (_isBotTsl109 ? '🎯 बॉट टीएसएल $' : '🎯 टीएसएल $') + _tslDrawPx.toFixed(2) + (_isBotTsl109 ? ' (इधर बॉट में)' : (p.sl_price ? ' (सक्रिय)' : '')) + ((brokerState.tslPlan && brokerState.tslPlan.next_lots) ? (' · अगला ' + brokerState.tslPlan.next_lots + 'L') : '');
            ctx.font = '800 9px ui-monospace, monospace';
            var _twS = ctx.measureText(_tslTag).width + 10;
            var _syB = Math.max(18, Math.min(b.plotH - 22, sly - 16));
            var _padLs = (typeof pattiOpen !== 'undefined' && pattiOpen) ? 54 : 10;
            ctx.fillStyle = '#140C00'; ctx.fillRect(_padLs, _syB, _twS, 15);
            ctx.strokeStyle = '#FFAA00'; ctx.lineWidth = 1.1; ctx.strokeRect(_padLs, _syB, _twS, 15);
            ctx.fillStyle = '#FFE047'; ctx.fillText(_tslTag, _padLs + 5, _syB + 11);
          }
        }
        if (p.tp_price && isFinite(p.tp_price)) {
          var tpy = priceToY(p.tp_price);
          if (tpy !== null) {
            ctx.strokeStyle = '#00FFAA'; ctx.lineWidth = 1.3; ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(0, tpy); ctx.lineTo(b.plotW, tpy); ctx.stroke();
          }
        }

        ctx.setLineDash([]);
        var tag = '🔗 DELTA ' + brokerState.mode + ' ' + (isLong ? 'LONG ' : 'SHORT ') + p.size + 'L · ' + fmtSignedUsd(upnlUsd) + ' (' + fmtSignedInr(upnlInr) + ')';
        ctx.font = '900 9.5px ui-monospace, monospace';
        var tw = ctx.measureText(tag).width + 12;
        var by = Math.max(18, Math.min(b.plotH - 22, ey - 17));
        var padL = (typeof pattiOpen !== 'undefined' && pattiOpen) ? 54 : 10;
        ctx.fillStyle = '#000000';
        ctx.fillRect(padL, by, tw, 16);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.3;
        ctx.strokeRect(padL, by, tw, 16);
        ctx.fillStyle = col;
        ctx.fillText(tag, padL + 6, by + 11.5);
        ctx.restore();
      }
    }

    /* ================= EMBEDDED UBUNTU 24.04 CLOUD VPS SERVER (dsm_vps_server.py) ================= */
    var DSM_BRIDGE_PY_B64 = "IyEvdXNyL2Jpbi9lbnYgcHl0aG9uMwojIC0qLSBjb2Rpbmc6IHV0Zi04IC0qLQoiIiIKRFNNIFBSSU1FIEVYQ0hBTkdFIElORElBIOKAlCBVYnVudHUgMjQuMDQgQ2xvdWQgVlBTIEJhY2tlbmQgU2VydmVyICh2MykKLSBaZXJvIGV4dGVybmFsIGRlcGVuZGVuY2llcyAoUHl0aG9uIDMgc3RhbmRhcmQgbGlicmFyeSArIFNRTGl0ZSkKLSBBbGwgMTQgVGltZWZyYW1lcyBQYXJhbGxlbCBTY2FubmVyOiAxbSwgM20sIDVtLCAxNW0sIDMwbSwgMWgsIDJoLCA0aCwgNmgsIDEyaCwgMWQsIDF3LCAydywgMU0KLSBBdXRvbWF0aWMgU21hcnQgQ2FuZGxlIEFnZ3JlZ2F0aW9uIGZhbGxiYWNrIGZvciAxMmggKGZyb20gNmgpLCAydyAoZnJvbSAxdyksIDFNIChmcm9tIDFkKQotIEV4YWN0IERlbHRhIEV4Y2hhbmdlIEluZGlhIEZlZSBFbmdpbmUgKEZ1dHVyZXMsIE9wdGlvbnMgdy8gMy41JSBwcmVtaXVtIGNhcCwgR29sZCAmIFNpbHZlciwgUldBLCBTcG90LCBTY2FscGVyIE9mZmVyLCBTZXR0bGVtZW50LCAxOCUgR1NUKQotIFByaXZhdGUgUElOIEF1dGggKyBTZXJ2ZXItU2lkZSBMb2NrZWQgQVBJIFZhdWx0ICgwNjAwKSArIEN1cnNvci1SZXN1bWFibGUgRnVsbCBIaXN0b3J5IFN5bmMKIiIiCgppbXBvcnQgb3MKaW1wb3J0IHN5cwppbXBvcnQganNvbgppbXBvcnQgZ3ppcAppbXBvcnQgdGltZQppbXBvcnQgaG1hYwppbXBvcnQgc2h1dGlsCmltcG9ydCBzZWNyZXRzCmltcG9ydCBoYXNobGliCmltcG9ydCBzcWxpdGUzCmltcG9ydCB1cmxsaWIucmVxdWVzdAppbXBvcnQgdXJsbGliLnBhcnNlCmltcG9ydCB1cmxsaWIuZXJyb3IKZnJvbSBkYXRldGltZSBpbXBvcnQgZGF0ZXRpbWUsIHRpbWV6b25lCmZyb20gaHR0cC5zZXJ2ZXIgaW1wb3J0IFRocmVhZGluZ0hUVFBTZXJ2ZXIsIEJhc2VIVFRQUmVxdWVzdEhhbmRsZXIKZnJvbSBjb25jdXJyZW50LmZ1dHVyZXMgaW1wb3J0IFRocmVhZFBvb2xFeGVjdXRvciwgYXNfY29tcGxldGVkCgpQT1JUID0gaW50KG9zLmVudmlyb24uZ2V0KCJEU01fUE9SVCIsICI4MDgwIikpCkJBU0VfRElSID0gb3MucGF0aC5kaXJuYW1lKG9zLnBhdGguYWJzcGF0aChfX2ZpbGVfXykpCkRCX1BBVEggPSBvcy5wYXRoLmpvaW4oQkFTRV9ESVIsICJkc21fcHJpbWUuZGIiKQpTRUNSRVRTX1BBVEggPSBvcy5wYXRoLmpvaW4oQkFTRV9ESVIsICJkc21fc2VjcmV0cy5qc29uIikKQkFDS1VQX0RJUiA9IG9zLnBhdGguam9pbihCQVNFX0RJUiwgImJhY2t1cHMiKQpERUxUQV9CQVNFID0gImh0dHBzOi8vYXBpLmluZGlhLmRlbHRhLmV4Y2hhbmdlIgoKU0VTU0lPTlMgPSB7fQpTRVNTSU9OX1RUTCA9IDcgKiAyNCAqIDM2MDAKCiMgQWxsIDE0IHJlcXVlc3RlZCB0aW1lZnJhbWVzOiAocmVzX2NvZGUsIGFwcHJveF9zZWNvbmRzLCBoaW5kaV9sYWJlbCwgZmFsbGJhY2tfYmFzZV9yZXMpClRJTUVGUkFNRVMgPSBbCiAgICAoIjFtIiwgNjAsICIxIOCkruCkv+CkqOCknyIsIE5vbmUpLAogICAgKCIzbSIsIDE4MCwgIjMg4KSu4KS/4KSo4KSfIiwgTm9uZSksCiAgICAoIjVtIiwgMzAwLCAiNSDgpK7gpL/gpKjgpJ8iLCBOb25lKSwKICAgICgiMTVtIiwgOTAwLCAiMTUg4KSu4KS/4KSo4KSfIiwgTm9uZSksCiAgICAoIjMwbSIsIDE4MDAsICIzMCDgpK7gpL/gpKjgpJ8iLCBOb25lKSwKICAgICgiMWgiLCAzNjAwLCAiMSDgpJjgpILgpJ/gpL4iLCBOb25lKSwKICAgICgiMmgiLCA3MjAwLCAiMiDgpJjgpILgpJ/gpL4iLCBOb25lKSwKICAgICgiNGgiLCAxNDQwMCwgIjQg4KSY4KSC4KSf4KS+IiwgTm9uZSksCiAgICAoIjZoIiwgMjE2MDAsICI2IOCkmOCkguCkn+CkviIsIE5vbmUpLAogICAgKCIxMmgiLCA0MzIwMCwgIjEyIOCkmOCkguCkn+CkviIsICI2aCIpLAogICAgKCIxZCIsIDg2NDAwLCAiMSDgpKbgpL/gpKgiLCBOb25lKSwKICAgICgiMXciLCA2MDQ4MDAsICIxIOCkuOCkquCljeCkpOCkvuCkuSIsIE5vbmUpLAogICAgKCIydyIsIDEyMDk2MDAsICIyIOCkuOCkquCljeCkpOCkvuCkuSIsICIxdyIpLAogICAgKCIxTSIsIDI1OTIwMDAsICIxIOCkruCkueClgOCkqOCkviIsICIxZCIpLApdCgpTVEFUSUNfTUlNRSA9IHsKICAgICIvIjogKCJpbmRleC5odG1sIiwgInRleHQvaHRtbDsgY2hhcnNldD11dGYtOCIpLAogICAgIi9pbmRleC5odG1sIjogKCJpbmRleC5odG1sIiwgInRleHQvaHRtbDsgY2hhcnNldD11dGYtOCIpLAogICAgIi9tYW5pZmVzdC5qc29uIjogKCJtYW5pZmVzdC5qc29uIiwgImFwcGxpY2F0aW9uL21hbmlmZXN0K2pzb247IGNoYXJzZXQ9dXRmLTgiKSwKICAgICIvc3cuanMiOiAoInN3LmpzIiwgImFwcGxpY2F0aW9uL2phdmFzY3JpcHQ7IGNoYXJzZXQ9dXRmLTgiKSwKICAgICIvaWNvbi0xOTIucG5nIjogKCJhc3NldHMvaWNvbi0xOTIucG5nIiwgImltYWdlL3BuZyIpLAogICAgIi9pY29uLTUxMi5wbmciOiAoImFzc2V0cy9pY29uLTUxMi5wbmciLCAiaW1hZ2UvcG5nIiksCn0KCiMgRXhhY3QgRGVsdGEgRXhjaGFuZ2UgSW5kaWEgRmVlIFNjaGVkdWxlCkZFRV9TQ0hFRFVMRSA9IHsKICAgICJmdXR1cmVzIjogeyJ0YWtlciI6IDAuMDAwNSwgIm1ha2VyIjogMC4wMDAyLCAic2NhbHBlcl9lbGlnaWJsZSI6IFRydWV9LAogICAgIm9wdGlvbnMiOiB7InRha2VyIjogMC4wMDAxLCAibWFrZXIiOiAwLjAwMDEsICJwcmVtaXVtX2NhcCI6IDAuMDM1LCAic2NhbHBlcl9lbGlnaWJsZSI6IEZhbHNlfSwKICAgICJnb2xkX3NpbHZlciI6IHsidGFrZXIiOiAwLjAwMDEsICJtYWtlciI6IDAuMDAwMSwgInNjYWxwZXJfZWxpZ2libGUiOiBGYWxzZX0sCiAgICAicndhIjogeyJ0YWtlciI6IDAuMDAwMiwgIm1ha2VyIjogMC4wMDAyLCAic2NhbHBlcl9lbGlnaWJsZSI6IFRydWV9LAogICAgInNwb3QiOiB7ImJ1eSI6IDAuMCwgInNlbGwiOiAwLjAwMSwgInNjYWxwZXJfZWxpZ2libGUiOiBGYWxzZX0sCn0KR1NUX1JBVEUgPSAwLjE4CgoKZGVmIGNhbGN1bGF0ZV9leGFjdF9kZWx0YV9mZWVzKAogICAgY2F0ZWdvcnksCiAgICBub3Rpb25hbF9pbnIsCiAgICBlbnRyeV90eXBlPSJ0YWtlciIsCiAgICBleGl0X3R5cGU9InRha2VyIiwKICAgIG9wdGlvbl9wcmVtaXVtX2lucj0wLjAsCiAgICBzY2FscGVyX2Rpc2NvdW50X3BjdD0wLjAsCiAgICBzcG90X3NpZGU9ImJvdGgiLAopOgogICAgIiIiCiAgICAxMDAlIEV4YWN0IERlbHRhIEV4Y2hhbmdlIEluZGlhIEZlZSBDYWxjdWxhdGlvbjoKICAgIC0gRmVlcyBhcHBseSBvbiBOb3Rpb25hbCAvIE9yZGVyIFZhbHVlCiAgICAtIE9wdGlvbnMgY2FwcGVkIGF0IDMuNSUgb2YgT3B0aW9uIFByZW1pdW0gcGVyIGxlZwogICAgLSBTY2FscGVyIE9mZmVyIHVwIHRvIDUwJSBvZmYgb24gRnV0dXJlcyBhbmQgUldBIFRva2VucwogICAgLSBTZXR0bGVtZW50IGZlZSBhcHBsaWVzIFRha2VyIEZlZXMgdG8gb3BlbiBjb250cmFjdHMKICAgIC0gU3BvdDogQnV5IDAlLCBTZWxsIDAuMSUKICAgIC0gMTglIEdTVCBvbiB0b3RhbCB0cmFkaW5nIGZlZXMKICAgICIiIgogICAgY2F0ID0gKGNhdGVnb3J5IG9yICJmdXR1cmVzIikubG93ZXIoKQogICAgY2ZnID0gRkVFX1NDSEVEVUxFLmdldChjYXQsIEZFRV9TQ0hFRFVMRVsiZnV0dXJlcyJdKQogICAgbm90aW9uYWwgPSBtYXgoMC4wLCBmbG9hdChub3Rpb25hbF9pbnIgb3IgMC4wKSkKICAgIG9wdF9wcmVtID0gbWF4KDAuMCwgZmxvYXQob3B0aW9uX3ByZW1pdW1faW5yIG9yIDAuMCkpCiAgICBkaXNjID0gbWF4KDAuMCwgbWluKDUwLjAsIGZsb2F0KHNjYWxwZXJfZGlzY291bnRfcGN0IG9yIDAuMCkpKSBpZiBjZmcuZ2V0KCJzY2FscGVyX2VsaWdpYmxlIikgZWxzZSAwLjAKICAgIGRpc2NfbXVsdCA9IDEuMCAtIChkaXNjIC8gMTAwLjApCgogICAgaWYgY2F0ID09ICJzcG90IjoKICAgICAgICBlbnRyeV9mZWUgPSAwLjAgaWYgc3BvdF9zaWRlIGluICgiYnV5IiwgImJvdGgiKSBlbHNlIG5vdGlvbmFsICogY2ZnWyJzZWxsIl0KICAgICAgICBleGl0X2ZlZSA9IG5vdGlvbmFsICogY2ZnWyJzZWxsIl0gaWYgc3BvdF9zaWRlIGluICgic2VsbCIsICJib3RoIikgZWxzZSAwLjAKICAgICAgICBpZiBzcG90X3NpZGUgPT0gInNlbGwiOgogICAgICAgICAgICBlbnRyeV9mZWUgPSAwLjAKICAgICAgICAgICAgZXhpdF9mZWUgPSBub3Rpb25hbCAqIGNmZ1sic2VsbCJdCiAgICAgICAgY2FwX2FwcGxpZWQgPSBGYWxzZQogICAgZWxzZToKICAgICAgICBlbnRyeV9yYXRlID0gKGNmZ1sibWFrZXIiXSBpZiBlbnRyeV90eXBlID09ICJtYWtlciIgZWxzZSBjZmdbInRha2VyIl0pICogZGlzY19tdWx0CiAgICAgICAgIyBTZXR0bGVtZW50IGFsd2F5cyBjaGFyZ2VzIFRha2VyIGZlZQogICAgICAgIGV4aXRfcmF0ZSA9IChjZmdbIm1ha2VyIl0gaWYgZXhpdF90eXBlID09ICJtYWtlciIgZWxzZSBjZmdbInRha2VyIl0pICogZGlzY19tdWx0CgogICAgICAgIGVudHJ5X2ZlZSA9IG5vdGlvbmFsICogZW50cnlfcmF0ZQogICAgICAgIGV4aXRfZmVlID0gbm90aW9uYWwgKiBleGl0X3JhdGUKICAgICAgICBjYXBfYXBwbGllZCA9IEZhbHNlCgogICAgICAgIGlmIGNhdCA9PSAib3B0aW9ucyIgYW5kIG9wdF9wcmVtID4gMDoKICAgICAgICAgICAgbWF4X2xlZ19mZWUgPSBvcHRfcHJlbSAqIGNmZ1sicHJlbWl1bV9jYXAiXQogICAgICAgICAgICBpZiBlbnRyeV9mZWUgPiBtYXhfbGVnX2ZlZToKICAgICAgICAgICAgICAgIGVudHJ5X2ZlZSA9IG1heF9sZWdfZmVlCiAgICAgICAgICAgICAgICBjYXBfYXBwbGllZCA9IFRydWUKICAgICAgICAgICAgaWYgZXhpdF9mZWUgPiBtYXhfbGVnX2ZlZToKICAgICAgICAgICAgICAgIGV4aXRfZmVlID0gbWF4X2xlZ19mZWUKICAgICAgICAgICAgICAgIGNhcF9hcHBsaWVkID0gVHJ1ZQoKICAgIHRvdGFsX3RyYWRpbmdfZmVlID0gZW50cnlfZmVlICsgZXhpdF9mZWUKICAgIGdzdCA9IHRvdGFsX3RyYWRpbmdfZmVlICogR1NUX1JBVEUKICAgIGdyYW5kX3RvdGFsID0gdG90YWxfdHJhZGluZ19mZWUgKyBnc3QKCiAgICByZXR1cm4gewogICAgICAgICJjYXRlZ29yeSI6IGNhdCwKICAgICAgICAibm90aW9uYWxfaW5yIjogcm91bmQobm90aW9uYWwsIDIpLAogICAgICAgICJvcHRpb25fcHJlbWl1bV9pbnIiOiByb3VuZChvcHRfcHJlbSwgMiksCiAgICAgICAgInNjYWxwZXJfZGlzY291bnRfcGN0IjogZGlzYywKICAgICAgICAiY2FwX2FwcGxpZWQiOiBjYXBfYXBwbGllZCwKICAgICAgICAiZW50cnlfZmVlIjogcm91bmQoZW50cnlfZmVlLCA0KSwKICAgICAgICAiZXhpdF9mZWUiOiByb3VuZChleGl0X2ZlZSwgNCksCiAgICAgICAgInRvdGFsX3RyYWRpbmdfZmVlIjogcm91bmQodG90YWxfdHJhZGluZ19mZWUsIDQpLAogICAgICAgICJnc3RfMTgiOiByb3VuZChnc3QsIDQpLAogICAgICAgICJncmFuZF90b3RhbF9mZWUiOiByb3VuZChncmFuZF90b3RhbCwgNCksCiAgICB9CgoKZGVmIGluaXRfZGIoKToKICAgIG9zLm1ha2VkaXJzKEJBQ0tVUF9ESVIsIGV4aXN0X29rPVRydWUpCiAgICBjb25uID0gc3FsaXRlMy5jb25uZWN0KERCX1BBVEgpCiAgICBjdXIgPSBjb25uLmN1cnNvcigpCiAgICBjdXIuZXhlY3V0ZSgiIiIKICAgICAgICBDUkVBVEUgVEFCTEUgSUYgTk9UIEVYSVNUUyBjYW5kbGVfY2FjaGUgKAogICAgICAgICAgICBzeW1ib2wgVEVYVCBOT1QgTlVMTCwKICAgICAgICAgICAgcmVzb2x1dGlvbiBURVhUIE5PVCBOVUxMLAogICAgICAgICAgICB0cyBJTlRFR0VSIE5PVCBOVUxMLAogICAgICAgICAgICBvIFJFQUwsIGggUkVBTCwgbCBSRUFMLCBjIFJFQUwsIHYgUkVBTCwKICAgICAgICAgICAgUFJJTUFSWSBLRVkgKHN5bWJvbCwgcmVzb2x1dGlvbiwgdHMpCiAgICAgICAgKQogICAgIiIiKQogICAgY3VyLmV4ZWN1dGUoIiIiCiAgICAgICAgQ1JFQVRFIFRBQkxFIElGIE5PVCBFWElTVFMgZmlsbHMgKAogICAgICAgICAgICBpZCBURVhUIFBSSU1BUlkgS0VZLAogICAgICAgICAgICBjcmVhdGVkX2F0IFRFWFQsCiAgICAgICAgICAgIHRzIElOVEVHRVIsCiAgICAgICAgICAgIHN5bWJvbCBURVhULAogICAgICAgICAgICBzaWRlIFRFWFQsCiAgICAgICAgICAgIHNpemUgUkVBTCwKICAgICAgICAgICAgcHJpY2UgUkVBTCwKICAgICAgICAgICAgY29tbWlzc2lvbiBSRUFMLAogICAgICAgICAgICByZWFsaXplZF9wbmwgUkVBTCwKICAgICAgICAgICAgY3VycmVuY3kgVEVYVCwKICAgICAgICAgICAgcmF3X2pzb24gVEVYVAogICAgICAgICkKICAgICIiIikKICAgIGN1ci5leGVjdXRlKCIiIgogICAgICAgIENSRUFURSBUQUJMRSBJRiBOT1QgRVhJU1RTIHdhbGxldF90eCAoCiAgICAgICAgICAgIGlkIFRFWFQgUFJJTUFSWSBLRVksCiAgICAgICAgICAgIGNyZWF0ZWRfYXQgVEVYVCwKICAgICAgICAgICAgdHMgSU5URUdFUiwKICAgICAgICAgICAgdHhfdHlwZSBURVhULAogICAgICAgICAgICBhbW91bnQgUkVBTCwKICAgICAgICAgICAgYXNzZXRfc3ltYm9sIFRFWFQsCiAgICAgICAgICAgIGJhbGFuY2UgUkVBTCwKICAgICAgICAgICAgbWV0YV9qc29uIFRFWFQKICAgICAgICApCiAgICAiIiIpCiAgICBjdXIuZXhlY3V0ZSgiIiIKICAgICAgICBDUkVBVEUgVEFCTEUgSUYgTk9UIEVYSVNUUyBzeW5jX3N0YXRlICgKICAgICAgICAgICAga2V5IFRFWFQgUFJJTUFSWSBLRVksCiAgICAgICAgICAgIHZhbHVlIFRFWFQKICAgICAgICApCiAgICAiIiIpCiAgICBjb25uLmNvbW1pdCgpCiAgICBjb25uLmNsb3NlKCkKCgpkZWYgc2V0X3N0YXRlKGtleSwgdmFsdWUpOgogICAgY29ubiA9IHNxbGl0ZTMuY29ubmVjdChEQl9QQVRIKQogICAgY29ubi5leGVjdXRlKCJJTlNFUlQgT1IgUkVQTEFDRSBJTlRPIHN5bmNfc3RhdGUgKGtleSwgdmFsdWUpIFZBTFVFUyAoPywgPykiLCAoa2V5LCBqc29uLmR1bXBzKHZhbHVlKSkpCiAgICBjb25uLmNvbW1pdCgpCiAgICBjb25uLmNsb3NlKCkKCgpkZWYgZ2V0X3N0YXRlKGtleSwgZGVmYXVsdD1Ob25lKToKICAgIGNvbm4gPSBzcWxpdGUzLmNvbm5lY3QoREJfUEFUSCkKICAgIHJvdyA9IGNvbm4uZXhlY3V0ZSgiU0VMRUNUIHZhbHVlIEZST00gc3luY19zdGF0ZSBXSEVSRSBrZXkgPSA/IiwgKGtleSwpKS5mZXRjaG9uZSgpCiAgICBjb25uLmNsb3NlKCkKICAgIGlmIHJvdzoKICAgICAgICB0cnk6CiAgICAgICAgICAgIHJldHVybiBqc29uLmxvYWRzKHJvd1swXSkKICAgICAgICBleGNlcHQgRXhjZXB0aW9uOgogICAgICAgICAgICByZXR1cm4gcm93WzBdCiAgICByZXR1cm4gZGVmYXVsdAoKCmRlZiBsb2FkX3NlY3JldHMoKToKICAgIGlmIG5vdCBvcy5wYXRoLmV4aXN0cyhTRUNSRVRTX1BBVEgpOgogICAgICAgIHJldHVybiB7InBpbl9oYXNoIjogIiIsICJwaW5fc2FsdCI6ICIiLCAiYXBpX2tleSI6ICIiLCAiYXBpX3NlY3JldCI6ICIifQogICAgdHJ5OgogICAgICAgIHdpdGggb3BlbihTRUNSRVRTX1BBVEgsICJyIiwgZW5jb2Rpbmc9InV0Zi04IikgYXMgZjoKICAgICAgICAgICAgcmV0dXJuIGpzb24ubG9hZChmKQogICAgZXhjZXB0IEV4Y2VwdGlvbjoKICAgICAgICByZXR1cm4geyJwaW5faGFzaCI6ICIiLCAicGluX3NhbHQiOiAiIiwgImFwaV9rZXkiOiAiIiwgImFwaV9zZWNyZXQiOiAiIn0KCgpkZWYgc2F2ZV9zZWNyZXRzKGRhdGEpOgogICAgd2l0aCBvcGVuKFNFQ1JFVFNfUEFUSCwgInciLCBlbmNvZGluZz0idXRmLTgiKSBhcyBmOgogICAgICAgIGpzb24uZHVtcChkYXRhLCBmLCBlbnN1cmVfYXNjaWk9RmFsc2UsIGluZGVudD0yKQogICAgdHJ5OgogICAgICAgIG9zLmNobW9kKFNFQ1JFVFNfUEFUSCwgMG82MDApCiAgICBleGNlcHQgRXhjZXB0aW9uOgogICAgICAgIHBhc3MKCgpkZWYgaGFzaF9waW4ocGluLCBzYWx0KToKICAgIHJldHVybiBoYXNobGliLnBia2RmMl9obWFjKCJzaGEyNTYiLCBwaW4uZW5jb2RlKCJ1dGYtOCIpLCBzYWx0LmVuY29kZSgidXRmLTgiKSwgMTAwMDAwKS5oZXgoKQoKCmRlZiB2ZXJpZnlfc2Vzc2lvbihoZWFkZXJzKToKICAgIHNlYyA9IGxvYWRfc2VjcmV0cygpCiAgICBpZiBub3Qgc2VjLmdldCgicGluX2hhc2giKToKICAgICAgICByZXR1cm4gVHJ1ZQogICAgdG9rZW4gPSAoaGVhZGVycy5nZXQoIlgtRFNNLVRva2VuIikgb3IgIiIpLnN0cmlwKCkKICAgIGlmIG5vdCB0b2tlbiBvciB0b2tlbiBub3QgaW4gU0VTU0lPTlM6CiAgICAgICAgcmV0dXJuIEZhbHNlCiAgICBpZiBTRVNTSU9OU1t0b2tlbl0gPCB0aW1lLnRpbWUoKToKICAgICAgICBTRVNTSU9OUy5wb3AodG9rZW4sIE5vbmUpCiAgICAgICAgcmV0dXJuIEZhbHNlCiAgICByZXR1cm4gVHJ1ZQoKCmRlZiBjcmVhdGVfZGJfYmFja3VwKCk6CiAgICBpZiBub3Qgb3MucGF0aC5leGlzdHMoREJfUEFUSCk6CiAgICAgICAgcmV0dXJuIE5vbmUKICAgIG9zLm1ha2VkaXJzKEJBQ0tVUF9ESVIsIGV4aXN0X29rPVRydWUpCiAgICBzdGFtcCA9IGRhdGV0aW1lLm5vdygpLnN0cmZ0aW1lKCIlWSVtJWRfJUglTSVTIikKICAgIGRzdCA9IG9zLnBhdGguam9pbihCQUNLVVBfRElSLCBmImRzbV9wcmltZV97c3RhbXB9LmRiIikKICAgIHNodXRpbC5jb3B5MihEQl9QQVRILCBkc3QpCiAgICBmaWxlcyA9IHNvcnRlZCgKICAgICAgICBbb3MucGF0aC5qb2luKEJBQ0tVUF9ESVIsIHgpIGZvciB4IGluIG9zLmxpc3RkaXIoQkFDS1VQX0RJUikgaWYgeC5lbmRzd2l0aCgiLmRiIildLAogICAgICAgIHJldmVyc2U9VHJ1ZSwKICAgICkKICAgIGZvciBvbGQgaW4gZmlsZXNbNzpdOgogICAgICAgIHRyeToKICAgICAgICAgICAgb3MucmVtb3ZlKG9sZCkKICAgICAgICBleGNlcHQgRXhjZXB0aW9uOgogICAgICAgICAgICBwYXNzCiAgICByZXR1cm4gb3MucGF0aC5iYXNlbmFtZShkc3QpCgoKZGVmIGh0dHBfZ2V0X2pzb24odXJsLCBoZWFkZXJzPU5vbmUsIHRpbWVvdXQ9MTUpOgogICAgcmVxX2hlYWRlcnMgPSB7IlVzZXItQWdlbnQiOiAiRFNNLVByaW1lLVZQUy8zLjAiLCAiQWNjZXB0IjogImFwcGxpY2F0aW9uL2pzb24ifQogICAgaWYgaGVhZGVyczoKICAgICAgICByZXFfaGVhZGVycy51cGRhdGUoaGVhZGVycykKICAgIHJlcSA9IHVybGxpYi5yZXF1ZXN0LlJlcXVlc3QodXJsLCBoZWFkZXJzPXJlcV9oZWFkZXJzLCBtZXRob2Q9IkdFVCIpCiAgICB3aXRoIHVybGxpYi5yZXF1ZXN0LnVybG9wZW4ocmVxLCB0aW1lb3V0PXRpbWVvdXQpIGFzIHJlc3A6CiAgICAgICAgcmV0dXJuIGpzb24ubG9hZHMocmVzcC5yZWFkKCkuZGVjb2RlKCJ1dGYtOCIpKQoKCmRlZiBkZWx0YV9zaWduZWRfZ2V0KGFwaV9rZXksIGFwaV9zZWNyZXQsIHBhdGgsIHBhcmFtcz1Ob25lLCByZXRyaWVzPTQpOgogICAgcXVlcnlfc3RyID0gIiIKICAgIGlmIHBhcmFtczoKICAgICAgICBjbGVhbiA9IHtrOiB2IGZvciBrLCB2IGluIHBhcmFtcy5pdGVtcygpIGlmIHYgaXMgbm90IE5vbmUgYW5kIHYgIT0gIiJ9CiAgICAgICAgaWYgY2xlYW46CiAgICAgICAgICAgIHF1ZXJ5X3N0ciA9ICI/IiArIHVybGxpYi5wYXJzZS51cmxlbmNvZGUoY2xlYW4pCiAgICB1cmwgPSBERUxUQV9CQVNFICsgcGF0aCArIHF1ZXJ5X3N0cgogICAgZm9yIGF0dGVtcHQgaW4gcmFuZ2UocmV0cmllcyk6CiAgICAgICAgdHMgPSBzdHIoaW50KHRpbWUudGltZSgpKSkKICAgICAgICBzaWdfcGF5bG9hZCA9ICJHRVQiICsgdHMgKyBwYXRoICsgcXVlcnlfc3RyCiAgICAgICAgc2lnbmF0dXJlID0gaG1hYy5uZXcoYXBpX3NlY3JldC5lbmNvZGUoInV0Zi04IiksIHNpZ19wYXlsb2FkLmVuY29kZSgidXRmLTgiKSwgaGFzaGxpYi5zaGEyNTYpLmhleGRpZ2VzdCgpCiAgICAgICAgaGVhZGVycyA9IHsKICAgICAgICAgICAgImFwaS1rZXkiOiBhcGlfa2V5LAogICAgICAgICAgICAidGltZXN0YW1wIjogdHMsCiAgICAgICAgICAgICJzaWduYXR1cmUiOiBzaWduYXR1cmUsCiAgICAgICAgICAgICJDb250ZW50LVR5cGUiOiAiYXBwbGljYXRpb24vanNvbiIsCiAgICAgICAgICAgICJVc2VyLUFnZW50IjogIkRTTS1QcmltZS1WUFMvMy4wIiwKICAgICAgICB9CiAgICAgICAgdHJ5OgogICAgICAgICAgICByZXR1cm4gaHR0cF9nZXRfanNvbih1cmwsIGhlYWRlcnM9aGVhZGVycywgdGltZW91dD0yMCkKICAgICAgICBleGNlcHQgdXJsbGliLmVycm9yLkhUVFBFcnJvciBhcyBlOgogICAgICAgICAgICBib2R5ID0gIiIKICAgICAgICAgICAgdHJ5OgogICAgICAgICAgICAgICAgYm9keSA9IGUucmVhZCgpLmRlY29kZSgidXRmLTgiLCBlcnJvcnM9Imlnbm9yZSIpCiAgICAgICAgICAgIGV4Y2VwdCBFeGNlcHRpb246CiAgICAgICAgICAgICAgICBwYXNzCiAgICAgICAgICAgIGlmIGUuY29kZSA9PSA0MjkgYW5kIGF0dGVtcHQgPCByZXRyaWVzIC0gMToKICAgICAgICAgICAgICAgIHRpbWUuc2xlZXAoMi41ICogKGF0dGVtcHQgKyAxKSkKICAgICAgICAgICAgICAgIGNvbnRpbnVlCiAgICAgICAgICAgIHJhaXNlIFJ1bnRpbWVFcnJvcihmIkhUVFAge2UuY29kZX06IHtib2R5WzoyNDBdfSIpCiAgICAgICAgZXhjZXB0IEV4Y2VwdGlvbiBhcyBlOgogICAgICAgICAgICBpZiBhdHRlbXB0IDwgcmV0cmllcyAtIDE6CiAgICAgICAgICAgICAgICB0aW1lLnNsZWVwKDEuNSAqIChhdHRlbXB0ICsgMSkpCiAgICAgICAgICAgICAgICBjb250aW51ZQogICAgICAgICAgICByYWlzZSBSdW50aW1lRXJyb3Ioc3RyKGUpKQogICAgcmFpc2UgUnVudGltZUVycm9yKCLgpIXgpKfgpL/gpJXgpKTgpK4g4KSq4KWN4KSw4KSv4KS+4KS4IOCkquClguCksOClhyDgpLngpYsg4KSX4KSPIikKCgpkZWYgYWdncmVnYXRlX2NhbmRsZXMoY2FuZGxlcywgdGFyZ2V0X3Jlcyk6CiAgICAiIiIKICAgIFNtYXJ0IGFnZ3JlZ2F0aW9uIHdoZW4gRGVsdGEgQVBJIGRvZXMgbm90IGRpcmVjdGx5IHNlcnZlIDEyaCwgMncsIG9yIDFNOgogICAgLSAxMmg6IGdyb3VwcyA2aCBjYW5kbGVzIGludG8gNDMyMDBzIGJ1Y2tldHMKICAgIC0gMnc6IGdyb3VwcyAxdyBjYW5kbGVzIGludG8gMTIwOTYwMHMgYnVja2V0cwogICAgLSAxTTogZ3JvdXBzIDFkIGNhbmRsZXMgYnkgVVRDIGNhbGVuZGFyICh5ZWFyLCBtb250aCkKICAgICIiIgogICAgaWYgbm90IGNhbmRsZXM6CiAgICAgICAgcmV0dXJuIFtdCiAgICBvcmRlcmVkID0gc29ydGVkKGNhbmRsZXMsIGtleT1sYW1iZGEgeDogeFsidHMiXSkKICAgIGJ1Y2tldHMgPSB7fQogICAgZm9yIGMgaW4gb3JkZXJlZDoKICAgICAgICB0cyA9IGNbInRzIl0KICAgICAgICBpZiB0YXJnZXRfcmVzID09ICIxMmgiOgogICAgICAgICAgICBrZXkgPSAodHMgLy8gNDMyMDApICogNDMyMDAKICAgICAgICBlbGlmIHRhcmdldF9yZXMgPT0gIjJ3IjoKICAgICAgICAgICAga2V5ID0gKHRzIC8vIDEyMDk2MDApICogMTIwOTYwMAogICAgICAgIGVsaWYgdGFyZ2V0X3JlcyA9PSAiMU0iOgogICAgICAgICAgICBkdCA9IGRhdGV0aW1lLmZyb210aW1lc3RhbXAodHMsIHR6PXRpbWV6b25lLnV0YykKICAgICAgICAgICAga2V5ID0gaW50KGRhdGV0aW1lKGR0LnllYXIsIGR0Lm1vbnRoLCAxLCB0emluZm89dGltZXpvbmUudXRjKS50aW1lc3RhbXAoKSkKICAgICAgICBlbHNlOgogICAgICAgICAgICBrZXkgPSB0cwoKICAgICAgICBpZiBrZXkgbm90IGluIGJ1Y2tldHM6CiAgICAgICAgICAgIGJ1Y2tldHNba2V5XSA9IHsKICAgICAgICAgICAgICAgICJ0cyI6IGtleSwKICAgICAgICAgICAgICAgICJvIjogY1sibyJdLAogICAgICAgICAgICAgICAgImgiOiBjWyJoIl0sCiAgICAgICAgICAgICAgICAibCI6IGNbImwiXSwKICAgICAgICAgICAgICAgICJjIjogY1siYyJdLAogICAgICAgICAgICAgICAgInYiOiBjLmdldCgidiIsIDAuMCksCiAgICAgICAgICAgIH0KICAgICAgICBlbHNlOgogICAgICAgICAgICBiID0gYnVja2V0c1trZXldCiAgICAgICAgICAgIGJbImgiXSA9IG1heChiWyJoIl0sIGNbImgiXSkKICAgICAgICAgICAgYlsibCJdID0gbWluKGJbImwiXSwgY1sibCJdKQogICAgICAgICAgICBiWyJjIl0gPSBjWyJjIl0KICAgICAgICAgICAgYlsidiJdICs9IGMuZ2V0KCJ2IiwgMC4wKQoKICAgIHJldHVybiBbYnVja2V0c1trXSBmb3IgayBpbiBzb3J0ZWQoYnVja2V0cy5rZXlzKCkpXQoKCmRlZiBjYWxjX3N1cGVydHJlbmQoY2FuZGxlcywgcGVyaW9kPTEwMCwgbXVsdGlwbGllcj0xLjApOgogICAgbiA9IGxlbihjYW5kbGVzKQogICAgaWYgbiA8IDU6CiAgICAgICAgcmV0dXJuIHsKICAgICAgICAgICAgInRyZW5kIjogIuCkheCkuOCljeCkquCkt+CljeCknyIsCiAgICAgICAgICAgICJkaXIiOiAwLAogICAgICAgICAgICAic2lnbmFsIjogIuCkleCkriDgpKHgpYfgpJ/gpL4iLAogICAgICAgICAgICAic3VwZXJ0cmVuZCI6IDAuMCwKICAgICAgICAgICAgImNsb3NlIjogcm91bmQoY2FuZGxlc1stMV1bImMiXSwgMikgaWYgbiBlbHNlIDAuMCwKICAgICAgICAgICAgImJyZWFrb3V0IjogIuCkleCli+CkiCDgpKjgpLngpYDgpIIiLAogICAgICAgICAgICAiY2hhbmdlX3BjdCI6IDAuMCwKICAgICAgICAgICAgImNhbmRsZXNfdXNlZCI6IG4sCiAgICAgICAgfQoKICAgIGVmZl9wZXJpb2QgPSBtaW4ocGVyaW9kLCBtYXgoMywgbiAtIDIpKQogICAgdHJzID0gW10KICAgIGZvciBpIGluIHJhbmdlKG4pOgogICAgICAgIGgsIGwgPSBjYW5kbGVzW2ldWyJoIl0sIGNhbmRsZXNbaV1bImwiXQogICAgICAgIGlmIGkgPT0gMDoKICAgICAgICAgICAgdHIgPSBoIC0gbAogICAgICAgIGVsc2U6CiAgICAgICAgICAgIHBjID0gY2FuZGxlc1tpIC0gMV1bImMiXQogICAgICAgICAgICB0ciA9IG1heChoIC0gbCwgYWJzKGggLSBwYyksIGFicyhsIC0gcGMpKQogICAgICAgIHRycy5hcHBlbmQodHIpCgogICAgYXRyID0gWzAuMF0gKiBuCiAgICBhdHJbZWZmX3BlcmlvZCAtIDFdID0gc3VtKHRyc1s6ZWZmX3BlcmlvZF0pIC8gZWZmX3BlcmlvZAogICAgZm9yIGkgaW4gcmFuZ2UoZWZmX3BlcmlvZCwgbik6CiAgICAgICAgYXRyW2ldID0gKGF0cltpIC0gMV0gKiAoZWZmX3BlcmlvZCAtIDEpICsgdHJzW2ldKSAvIGVmZl9wZXJpb2QKCiAgICB1cHBlciA9IFswLjBdICogbgogICAgbG93ZXIgPSBbMC4wXSAqIG4KICAgIHN0ID0gWzAuMF0gKiBuCiAgICBkaXJlY3Rpb24gPSBbMV0gKiBuCgogICAgZm9yIGkgaW4gcmFuZ2UoZWZmX3BlcmlvZCAtIDEsIG4pOgogICAgICAgIGhsMiA9IChjYW5kbGVzW2ldWyJoIl0gKyBjYW5kbGVzW2ldWyJsIl0pIC8gMi4wCiAgICAgICAgYnUgPSBobDIgKyBtdWx0aXBsaWVyICogYXRyW2ldCiAgICAgICAgYmwgPSBobDIgLSBtdWx0aXBsaWVyICogYXRyW2ldCiAgICAgICAgaWYgaSA9PSBlZmZfcGVyaW9kIC0gMToKICAgICAgICAgICAgdXBwZXJbaV0gPSBidQogICAgICAgICAgICBsb3dlcltpXSA9IGJsCiAgICAgICAgICAgIGRpcmVjdGlvbltpXSA9IDEgaWYgY2FuZGxlc1tpXVsiYyJdID49IGhsMiBlbHNlIC0xCiAgICAgICAgICAgIHN0W2ldID0gbG93ZXJbaV0gaWYgZGlyZWN0aW9uW2ldID09IDEgZWxzZSB1cHBlcltpXQogICAgICAgIGVsc2U6CiAgICAgICAgICAgIHBjID0gY2FuZGxlc1tpIC0gMV1bImMiXQogICAgICAgICAgICB1cHBlcltpXSA9IGJ1IGlmIChidSA8IHVwcGVyW2kgLSAxXSBvciBwYyA+IHVwcGVyW2kgLSAxXSkgZWxzZSB1cHBlcltpIC0gMV0KICAgICAgICAgICAgbG93ZXJbaV0gPSBibCBpZiAoYmwgPiBsb3dlcltpIC0gMV0gb3IgcGMgPCBsb3dlcltpIC0gMV0pIGVsc2UgbG93ZXJbaSAtIDFdCiAgICAgICAgICAgIGlmIGRpcmVjdGlvbltpIC0gMV0gPT0gMToKICAgICAgICAgICAgICAgIGRpcmVjdGlvbltpXSA9IC0xIGlmIGNhbmRsZXNbaV1bImMiXSA8IGxvd2VyW2ldIGVsc2UgMQogICAgICAgICAgICBlbHNlOgogICAgICAgICAgICAgICAgZGlyZWN0aW9uW2ldID0gMSBpZiBjYW5kbGVzW2ldWyJjIl0gPiB1cHBlcltpXSBlbHNlIC0xCiAgICAgICAgICAgIHN0W2ldID0gbG93ZXJbaV0gaWYgZGlyZWN0aW9uW2ldID09IDEgZWxzZSB1cHBlcltpXQoKICAgIGxhc3RfZGlyID0gZGlyZWN0aW9uWy0xXQogICAgcHJldl9kaXIgPSBkaXJlY3Rpb25bLTJdIGlmIG4gPj0gMiBlbHNlIGxhc3RfZGlyCiAgICB0cmVuZF9sYWJlbCA9ICLgpKTgpYfgpJzgpLzgpYAiIGlmIGxhc3RfZGlyID09IDEgZWxzZSAi4KSu4KSC4KSm4KWAIgogICAgaWYgbGFzdF9kaXIgPT0gMSBhbmQgcHJldl9kaXIgPT0gLTE6CiAgICAgICAgc2lnbmFsX2xhYmVsID0gIuCkpOCkvuCknOCkvOCkviDgpJbgpLDgpYDgpKYg4KS44KS/4KSX4KWN4KSo4KSyIgogICAgZWxpZiBsYXN0X2RpciA9PSAtMSBhbmQgcHJldl9kaXIgPT0gMToKICAgICAgICBzaWduYWxfbGFiZWwgPSAi4KSk4KS+4KSc4KS84KS+IOCkrOCkv+CkleCljeCksOClgCDgpLjgpL/gpJfgpY3gpKjgpLIiCiAgICBlbHNlOgogICAgICAgIHNpZ25hbF9sYWJlbCA9ICLgpKTgpYfgpJzgpLzgpYAg4KSc4KS+4KSw4KWAIiBpZiBsYXN0X2RpciA9PSAxIGVsc2UgIuCkruCkguCkpuClgCDgpJzgpL7gpLDgpYAiCgogICAgbG9va2JhY2sgPSBjYW5kbGVzW21heCgwLCBuIC0gMjEpOiBuIC0gMV0KICAgIGxhc3RfY2xvc2UgPSBjYW5kbGVzWy0xXVsiYyJdCiAgICBwcmV2X2Nsb3NlID0gY2FuZGxlc1stMl1bImMiXSBpZiBuID49IDIgZWxzZSBsYXN0X2Nsb3NlCiAgICBicmVha291dCA9ICLgpKbgpL7gpK/gpLDgpYcg4KSu4KWH4KSCIgogICAgaWYgbG9va2JhY2s6CiAgICAgICAgaWYgbGFzdF9jbG9zZSA+IG1heCh4WyJoIl0gZm9yIHggaW4gbG9va2JhY2spOgogICAgICAgICAgICBicmVha291dCA9ICLgpIrgpKrgpLAg4KSs4KWN4KSw4KWH4KSV4KSG4KSJ4KSfIgogICAgICAgIGVsaWYgbGFzdF9jbG9zZSA8IG1pbih4WyJsIl0gZm9yIHggaW4gbG9va2JhY2spOgogICAgICAgICAgICBicmVha291dCA9ICLgpKjgpYDgpJrgpYcg4KSs4KWN4KSw4KWH4KSV4KSh4KS+4KSJ4KSoIgoKICAgIGNoZyA9ICgobGFzdF9jbG9zZSAtIHByZXZfY2xvc2UpIC8gcHJldl9jbG9zZSAqIDEwMC4wKSBpZiBwcmV2X2Nsb3NlIGVsc2UgMC4wCiAgICByZXR1cm4gewogICAgICAgICJ0cmVuZCI6IHRyZW5kX2xhYmVsLAogICAgICAgICJkaXIiOiBsYXN0X2RpciwKICAgICAgICAic2lnbmFsIjogc2lnbmFsX2xhYmVsLAogICAgICAgICJzdXBlcnRyZW5kIjogcm91bmQoc3RbLTFdLCAyKSwKICAgICAgICAiY2xvc2UiOiByb3VuZChsYXN0X2Nsb3NlLCAyKSwKICAgICAgICAiYnJlYWtvdXQiOiBicmVha291dCwKICAgICAgICAiY2hhbmdlX3BjdCI6IHJvdW5kKGNoZywgMyksCiAgICAgICAgImNhbmRsZXNfdXNlZCI6IG4sCiAgICB9CgoKZGVmIGZldGNoX3Jhd19jYW5kbGVzKHN5bWJvbCwgcmVzLCBzZWMsIGJhcnNfbmVlZGVkPTIxMCk6CiAgICBub3cgPSBpbnQodGltZS50aW1lKCkpCiAgICBzdGFydCA9IG5vdyAtIHNlYyAqIGJhcnNfbmVlZGVkCiAgICBjb25uID0gc3FsaXRlMy5jb25uZWN0KERCX1BBVEgpCiAgICBjYWNoZWRfcm93cyA9IGNvbm4uZXhlY3V0ZSgKICAgICAgICAiU0VMRUNUIHRzLCBvLCBoLCBsLCBjLCB2IEZST00gY2FuZGxlX2NhY2hlIFdIRVJFIHN5bWJvbD0/IEFORCByZXNvbHV0aW9uPT8gT1JERVIgQlkgdHMgREVTQyBMSU1JVCA/IiwKICAgICAgICAoc3ltYm9sLCByZXMsIGJhcnNfbmVlZGVkICsgMjApLAogICAgKS5mZXRjaGFsbCgpCiAgICBjb25uLmNsb3NlKCkKCiAgICBmZXRjaF9zdGFydCA9IG1heChzdGFydCwgY2FjaGVkX3Jvd3NbMF1bMF0gLSBzZWMgKiAzKSBpZiBjYWNoZWRfcm93cyBlbHNlIHN0YXJ0CiAgICB1cmwgPSBmIntERUxUQV9CQVNFfS92Mi9oaXN0b3J5L2NhbmRsZXM/IiArIHVybGxpYi5wYXJzZS51cmxlbmNvZGUoewogICAgICAgICJzeW1ib2wiOiBzeW1ib2wsICJyZXNvbHV0aW9uIjogcmVzLCAic3RhcnQiOiBmZXRjaF9zdGFydCwgImVuZCI6IG5vdwogICAgfSkKICAgIHRyeToKICAgICAgICBkYXRhID0gaHR0cF9nZXRfanNvbih1cmwsIHRpbWVvdXQ9MTIpCiAgICAgICAgaXRlbXMgPSBkYXRhLmdldCgicmVzdWx0IiwgW10pIG9yIFtdCiAgICAgICAgaWYgaXRlbXM6CiAgICAgICAgICAgIGNvbm4gPSBzcWxpdGUzLmNvbm5lY3QoREJfUEFUSCkKICAgICAgICAgICAgZm9yIGl0IGluIGl0ZW1zOgogICAgICAgICAgICAgICAgY29ubi5leGVjdXRlKAogICAgICAgICAgICAgICAgICAgICJJTlNFUlQgT1IgUkVQTEFDRSBJTlRPIGNhbmRsZV9jYWNoZSAoc3ltYm9sLCByZXNvbHV0aW9uLCB0cywgbywgaCwgbCwgYywgdikgVkFMVUVTICg/LD8sPyw/LD8sPyw/LD8pIiwKICAgICAgICAgICAgICAgICAgICAoCiAgICAgICAgICAgICAgICAgICAgICAgIHN5bWJvbCwgcmVzLCBpbnQoaXQuZ2V0KCJ0aW1lIiwgMCkpLAogICAgICAgICAgICAgICAgICAgICAgICBmbG9hdChpdC5nZXQoIm9wZW4iLCAwKSksIGZsb2F0KGl0LmdldCgiaGlnaCIsIDApKSwKICAgICAgICAgICAgICAgICAgICAgICAgZmxvYXQoaXQuZ2V0KCJsb3ciLCAwKSksIGZsb2F0KGl0LmdldCgiY2xvc2UiLCAwKSksCiAgICAgICAgICAgICAgICAgICAgICAgIGZsb2F0KGl0LmdldCgidm9sdW1lIiwgMCkgb3IgMCksCiAgICAgICAgICAgICAgICAgICAgKSwKICAgICAgICAgICAgICAgICkKICAgICAgICAgICAgY29ubi5jb21taXQoKQogICAgICAgICAgICByb3dzID0gY29ubi5leGVjdXRlKAogICAgICAgICAgICAgICAgIlNFTEVDVCB0cywgbywgaCwgbCwgYywgdiBGUk9NIGNhbmRsZV9jYWNoZSBXSEVSRSBzeW1ib2w9PyBBTkQgcmVzb2x1dGlvbj0/IE9SREVSIEJZIHRzIERFU0MgTElNSVQgPyIsCiAgICAgICAgICAgICAgICAoc3ltYm9sLCByZXMsIGJhcnNfbmVlZGVkICsgMjApLAogICAgICAgICAgICApLmZldGNoYWxsKCkKICAgICAgICAgICAgY29ubi5jbG9zZSgpCiAgICAgICAgICAgIHJldHVybiBbeyJ0cyI6IHJbMF0sICJvIjogclsxXSwgImgiOiByWzJdLCAibCI6IHJbM10sICJjIjogcls0XSwgInYiOiByWzVdfSBmb3IgciBpbiByZXZlcnNlZChyb3dzKV0sICLgpLLgpL7gpIfgpLUiCiAgICBleGNlcHQgRXhjZXB0aW9uOgogICAgICAgIHBhc3MKCiAgICBpZiBjYWNoZWRfcm93czoKICAgICAgICByZXR1cm4gW3sidHMiOiByWzBdLCAibyI6IHJbMV0sICJoIjogclsyXSwgImwiOiByWzNdLCAiYyI6IHJbNF0sICJ2Ijogcls1XX0gZm9yIHIgaW4gcmV2ZXJzZWQoY2FjaGVkX3Jvd3MpXSwgIuCkleCliOCktiIKICAgIHJldHVybiBbXSwgIuCkluCkvuCksuClgCIKCgpkZWYgZmV0Y2hfdGltZWZyYW1lKHN5bWJvbCwgcmVzLCBzZWMsIGxhYmVsLCBmYWxsYmFja19iYXNlKToKICAgIGNhbmRsZXMsIHNvdXJjZSA9IGZldGNoX3Jhd19jYW5kbGVzKHN5bWJvbCwgcmVzLCBzZWMsIGJhcnNfbmVlZGVkPTIxMCkKICAgIGlmIGxlbihjYW5kbGVzKSA8IDUgYW5kIGZhbGxiYWNrX2Jhc2U6CiAgICAgICAgYmFzZV9zZWMgPSB7IjZoIjogMjE2MDAsICIxdyI6IDYwNDgwMCwgIjFkIjogODY0MDB9W2ZhbGxiYWNrX2Jhc2VdCiAgICAgICAgYmFzZV9iYXJzID0geyI2aCI6IDQyMCwgIjF3IjogMjYwLCAiMWQiOiAxMTAwfVtmYWxsYmFja19iYXNlXQogICAgICAgIGJhc2VfY2FuZGxlcywgYmFzZV9zcmMgPSBmZXRjaF9yYXdfY2FuZGxlcyhzeW1ib2wsIGZhbGxiYWNrX2Jhc2UsIGJhc2Vfc2VjLCBiYXJzX25lZWRlZD1iYXNlX2JhcnMpCiAgICAgICAgaWYgYmFzZV9jYW5kbGVzOgogICAgICAgICAgICBjYW5kbGVzID0gYWdncmVnYXRlX2NhbmRsZXMoYmFzZV9jYW5kbGVzLCByZXMpCiAgICAgICAgICAgIHNvdXJjZSA9ICLgpLjgpILgpK/gpYvgpJzgpL/gpKQiIGlmIGJhc2Vfc3JjICE9ICLgpJbgpL7gpLLgpYAiIGVsc2UgIuCkleCliOCktiIKCiAgICBpZiBub3QgY2FuZGxlczoKICAgICAgICByZXR1cm4geyJyZXNvbHV0aW9uIjogcmVzLCAibGFiZWwiOiBsYWJlbCwgImVycm9yIjogIuCkoeClh+Ckn+CkviDgpIngpKrgpLLgpKzgpY3gpKcg4KSo4KS54KWA4KSCIiwgInNvdXJjZSI6ICLgpKTgpY3gpLDgpYHgpJ/gpL8ifQoKICAgIGFuYWx5c2lzID0gY2FsY19zdXBlcnRyZW5kKGNhbmRsZXMsIHBlcmlvZD0xMDAsIG11bHRpcGxpZXI9MS4wKQogICAgYW5hbHlzaXMudXBkYXRlKHsicmVzb2x1dGlvbiI6IHJlcywgImxhYmVsIjogbGFiZWwsICJzb3VyY2UiOiBzb3VyY2V9KQogICAgcmV0dXJuIGFuYWx5c2lzCgoKZGVmIHBhcmFsbGVsX3NjYW4oc3ltYm9sKToKICAgICIiIgogICAgU2NhbiBhbGwgMTQgdGltZWZyYW1lcyBpbiB0d28gcG9saXRlIHBhcmFsbGVsIGJhdGNoZXMgKG1heCA1IHdvcmtlcnMpIHRvIHJlc3BlY3QgRGVsdGEgcmF0ZSBsaW1pdHMuCiAgICAiIiIKICAgIHQwID0gdGltZS50aW1lKCkKICAgIHJlc3VsdHMgPSB7fQogICAgd2l0aCBUaHJlYWRQb29sRXhlY3V0b3IobWF4X3dvcmtlcnM9NSkgYXMgZXg6CiAgICAgICAgZnV0X21hcCA9IHsKICAgICAgICAgICAgZXguc3VibWl0KGZldGNoX3RpbWVmcmFtZSwgc3ltYm9sLCByZXMsIHNlYywgbGFiZWwsIGZiKTogcmVzCiAgICAgICAgICAgIGZvciByZXMsIHNlYywgbGFiZWwsIGZiIGluIFRJTUVGUkFNRVMKICAgICAgICB9CiAgICAgICAgZm9yIGZ1dCBpbiBhc19jb21wbGV0ZWQoZnV0X21hcCk6CiAgICAgICAgICAgIHJlcyA9IGZ1dF9tYXBbZnV0XQogICAgICAgICAgICB0cnk6CiAgICAgICAgICAgICAgICByZXN1bHRzW3Jlc10gPSBmdXQucmVzdWx0KCkKICAgICAgICAgICAgZXhjZXB0IEV4Y2VwdGlvbiBhcyBlOgogICAgICAgICAgICAgICAgcmVzdWx0c1tyZXNdID0geyJyZXNvbHV0aW9uIjogcmVzLCAiZXJyb3IiOiBzdHIoZSksICJzb3VyY2UiOiAi4KSk4KWN4KSw4KWB4KSf4KS/In0KCiAgICBvcmRlcmVkID0gW3Jlc3VsdHNbcmVzXSBmb3IgcmVzLCBfLCBfLCBfIGluIFRJTUVGUkFNRVMgaWYgcmVzIGluIHJlc3VsdHNdCiAgICByZXR1cm4gewogICAgICAgICJzeW1ib2wiOiBzeW1ib2wsCiAgICAgICAgImVsYXBzZWRfbXMiOiBpbnQoKHRpbWUudGltZSgpIC0gdDApICogMTAwMCksCiAgICAgICAgImJ1bGxpc2hfY291bnQiOiBzdW0oMSBmb3IgciBpbiBvcmRlcmVkIGlmIHIuZ2V0KCJkaXIiKSA9PSAxKSwKICAgICAgICAiYmVhcmlzaF9jb3VudCI6IHN1bSgxIGZvciByIGluIG9yZGVyZWQgaWYgci5nZXQoImRpciIpID09IC0xKSwKICAgICAgICAidG90YWwiOiBsZW4ob3JkZXJlZCksCiAgICAgICAgInRpbWVmcmFtZXMiOiBvcmRlcmVkLAogICAgICAgICJzY2FubmVkX2F0IjogZGF0ZXRpbWUubm93KCkuc3RyZnRpbWUoIiVkLSVtLSVZICVIOiVNOiVTIiksCiAgICB9CgoKZGVmIHBhcnNlX2lzb190cyh2YWwpOgogICAgaWYgbm90IHZhbDoKICAgICAgICByZXR1cm4gaW50KHRpbWUudGltZSgpKQogICAgaWYgaXNpbnN0YW5jZSh2YWwsIChpbnQsIGZsb2F0KSk6CiAgICAgICAgcmV0dXJuIGludCh2YWwgLyAxZTYpIGlmIHZhbCA+IDFlMTIgZWxzZSBpbnQodmFsKQogICAgdHJ5OgogICAgICAgIHJldHVybiBpbnQoZGF0ZXRpbWUuZnJvbWlzb2Zvcm1hdChzdHIodmFsKS5yZXBsYWNlKCJaIiwgIiswMDowMCIpKS50aW1lc3RhbXAoKSkKICAgIGV4Y2VwdCBFeGNlcHRpb246CiAgICAgICAgcmV0dXJuIGludCh0aW1lLnRpbWUoKSkKCgpkZWYgc3luY19kZWx0YV9oaXN0b3J5KGFwaV9rZXksIGFwaV9zZWNyZXQsIHN0YXJ0X2RhdGVfc3RyPU5vbmUsIHJlc2V0X2N1cnNvcj1GYWxzZSk6CiAgICBzdGFydF91cyA9IE5vbmUKICAgIGlmIHN0YXJ0X2RhdGVfc3RyOgogICAgICAgIHRyeToKICAgICAgICAgICAgZHQgPSBkYXRldGltZS5zdHJwdGltZShzdGFydF9kYXRlX3N0ciwgIiVZLSVtLSVkIikucmVwbGFjZSh0emluZm89dGltZXpvbmUudXRjKQogICAgICAgICAgICBzdGFydF91cyA9IGludChkdC50aW1lc3RhbXAoKSAqIDFfMDAwXzAwMCkKICAgICAgICBleGNlcHQgRXhjZXB0aW9uOgogICAgICAgICAgICBzdGFydF91cyA9IE5vbmUKCiAgICBjb25uID0gc3FsaXRlMy5jb25uZWN0KERCX1BBVEgpCiAgICBmaWxsc19hZGRlZCA9IDAKICAgIHdhbGxldF9hZGRlZCA9IDAKICAgIHBhZ2VzX2ZldGNoZWQgPSAwCgogICAgYWZ0ZXIgPSBOb25lIGlmIHJlc2V0X2N1cnNvciBlbHNlIGdldF9zdGF0ZSgiZmlsbHNfY3Vyc29yIiwgTm9uZSkKICAgIGZvciBfIGluIHJhbmdlKDE1MCk6CiAgICAgICAgcGFyYW1zID0geyJwYWdlX3NpemUiOiA1MH0KICAgICAgICBpZiBhZnRlcjoKICAgICAgICAgICAgcGFyYW1zWyJhZnRlciJdID0gYWZ0ZXIKICAgICAgICBpZiBzdGFydF91czoKICAgICAgICAgICAgcGFyYW1zWyJzdGFydF90aW1lIl0gPSBzdGFydF91cwogICAgICAgIHJlc3AgPSBkZWx0YV9zaWduZWRfZ2V0KGFwaV9rZXksIGFwaV9zZWNyZXQsICIvdjIvZmlsbHMiLCBwYXJhbXM9cGFyYW1zKQogICAgICAgIGl0ZW1zID0gcmVzcC5nZXQoInJlc3VsdCIsIFtdKSBvciBbXQogICAgICAgIHBhZ2VzX2ZldGNoZWQgKz0gMQogICAgICAgIGZvciBpdCBpbiBpdGVtczoKICAgICAgICAgICAgZmlkID0gc3RyKGl0LmdldCgiaWQiLCAiIikpCiAgICAgICAgICAgIGlmIG5vdCBmaWQ6CiAgICAgICAgICAgICAgICBjb250aW51ZQogICAgICAgICAgICBjcmVhdGVkID0gc3RyKGl0LmdldCgiY3JlYXRlZF9hdCIsICIiKSkKICAgICAgICAgICAgdHMgPSBwYXJzZV9pc29fdHMoY3JlYXRlZCkKICAgICAgICAgICAgcHJvZCA9IGl0LmdldCgicHJvZHVjdCIpIG9yIHt9CiAgICAgICAgICAgIHN5bSA9IGl0LmdldCgicHJvZHVjdF9zeW1ib2wiKSBvciBwcm9kLmdldCgic3ltYm9sIikgb3Igc3RyKGl0LmdldCgicHJvZHVjdF9pZCIsICIiKSkKICAgICAgICAgICAgbWV0YSA9IGl0LmdldCgibWV0YV9kYXRhIikgb3Ige30KICAgICAgICAgICAgY3VyID0gY29ubi5leGVjdXRlKAogICAgICAgICAgICAgICAgIiIiSU5TRVJUIE9SIElHTk9SRSBJTlRPIGZpbGxzCiAgICAgICAgICAgICAgICAgICAoaWQsIGNyZWF0ZWRfYXQsIHRzLCBzeW1ib2wsIHNpZGUsIHNpemUsIHByaWNlLCBjb21taXNzaW9uLCByZWFsaXplZF9wbmwsIGN1cnJlbmN5LCByYXdfanNvbikKICAgICAgICAgICAgICAgICAgIFZBTFVFUyAoPyw/LD8sPyw/LD8sPyw/LD8sPyw/KSIiIiwKICAgICAgICAgICAgICAgICgKICAgICAgICAgICAgICAgICAgICBmaWQsIGNyZWF0ZWQsIHRzLCBzeW0sIHN0cihpdC5nZXQoInNpZGUiLCAiIikpLAogICAgICAgICAgICAgICAgICAgIGZsb2F0KGl0LmdldCgic2l6ZSIsIDApIG9yIDApLCBmbG9hdChpdC5nZXQoInByaWNlIiwgMCkgb3IgMCksCiAgICAgICAgICAgICAgICAgICAgZmxvYXQoaXQuZ2V0KCJjb21taXNzaW9uIiwgMCkgb3IgMCksCiAgICAgICAgICAgICAgICAgICAgZmxvYXQoaXQuZ2V0KCJyZWFsaXplZF9wbmwiLCBtZXRhLmdldCgicmVhbGl6ZWRfcG5sIiwgMCkpIG9yIDApLAogICAgICAgICAgICAgICAgICAgIHN0cihpdC5nZXQoInNldHRsaW5nX2Fzc2V0X3N5bWJvbCIpIG9yICJVU0QiKSwganNvbi5kdW1wcyhpdCksCiAgICAgICAgICAgICAgICApLAogICAgICAgICAgICApCiAgICAgICAgICAgIGlmIGN1ci5yb3djb3VudCA+IDA6CiAgICAgICAgICAgICAgICBmaWxsc19hZGRlZCArPSAxCiAgICAgICAgY29ubi5jb21taXQoKQogICAgICAgIG5leHRfYWZ0ZXIgPSAocmVzcC5nZXQoIm1ldGEiKSBvciB7fSkuZ2V0KCJhZnRlciIpCiAgICAgICAgc2V0X3N0YXRlKCJmaWxsc19jdXJzb3IiLCBuZXh0X2FmdGVyKQogICAgICAgIGlmIG5vdCBuZXh0X2FmdGVyIG9yIG5vdCBpdGVtczoKICAgICAgICAgICAgc2V0X3N0YXRlKCJmaWxsc19jdXJzb3IiLCBOb25lKQogICAgICAgICAgICBicmVhawogICAgICAgIGFmdGVyID0gbmV4dF9hZnRlcgogICAgICAgIHRpbWUuc2xlZXAoMC4yNSkKCiAgICB3X2FmdGVyID0gTm9uZSBpZiByZXNldF9jdXJzb3IgZWxzZSBnZXRfc3RhdGUoIndhbGxldF9jdXJzb3IiLCBOb25lKQogICAgZm9yIF8gaW4gcmFuZ2UoMTUwKToKICAgICAgICBwYXJhbXMgPSB7InBhZ2Vfc2l6ZSI6IDUwfQogICAgICAgIGlmIHdfYWZ0ZXI6CiAgICAgICAgICAgIHBhcmFtc1siYWZ0ZXIiXSA9IHdfYWZ0ZXIKICAgICAgICByZXNwID0gZGVsdGFfc2lnbmVkX2dldChhcGlfa2V5LCBhcGlfc2VjcmV0LCAiL3YyL3dhbGxldC90cmFuc2FjdGlvbnMiLCBwYXJhbXM9cGFyYW1zKQogICAgICAgIGl0ZW1zID0gcmVzcC5nZXQoInJlc3VsdCIsIFtdKSBvciBbXQogICAgICAgIHBhZ2VzX2ZldGNoZWQgKz0gMQogICAgICAgIGZvciBpdCBpbiBpdGVtczoKICAgICAgICAgICAgd2lkID0gc3RyKGl0LmdldCgiaWQiKSBvciBpdC5nZXQoInV1aWQiKSBvciAiIikKICAgICAgICAgICAgaWYgbm90IHdpZDoKICAgICAgICAgICAgICAgIGNvbnRpbnVlCiAgICAgICAgICAgIGNyZWF0ZWQgPSBzdHIoaXQuZ2V0KCJjcmVhdGVkX2F0IiwgIiIpKQogICAgICAgICAgICB0cyA9IHBhcnNlX2lzb190cyhjcmVhdGVkKQogICAgICAgICAgICBjdXIgPSBjb25uLmV4ZWN1dGUoCiAgICAgICAgICAgICAgICAiIiJJTlNFUlQgT1IgSUdOT1JFIElOVE8gd2FsbGV0X3R4CiAgICAgICAgICAgICAgICAgICAoaWQsIGNyZWF0ZWRfYXQsIHRzLCB0eF90eXBlLCBhbW91bnQsIGFzc2V0X3N5bWJvbCwgYmFsYW5jZSwgbWV0YV9qc29uKQogICAgICAgICAgICAgICAgICAgVkFMVUVTICg/LD8sPyw/LD8sPyw/LD8pIiIiLAogICAgICAgICAgICAgICAgKAogICAgICAgICAgICAgICAgICAgIHdpZCwgY3JlYXRlZCwgdHMsIHN0cihpdC5nZXQoInRyYW5zYWN0aW9uX3R5cGUiLCAiIikpLAogICAgICAgICAgICAgICAgICAgIGZsb2F0KGl0LmdldCgiYW1vdW50IiwgMCkgb3IgMCksIHN0cihpdC5nZXQoImFzc2V0X3N5bWJvbCIpIG9yICJVU0QiKSwKICAgICAgICAgICAgICAgICAgICBmbG9hdChpdC5nZXQoImJhbGFuY2UiLCAwKSBvciAwKSwganNvbi5kdW1wcyhpdC5nZXQoIm1ldGFfZGF0YSIpIG9yIHt9KSwKICAgICAgICAgICAgICAgICksCiAgICAgICAgICAgICkKICAgICAgICAgICAgaWYgY3VyLnJvd2NvdW50ID4gMDoKICAgICAgICAgICAgICAgIHdhbGxldF9hZGRlZCArPSAxCiAgICAgICAgY29ubi5jb21taXQoKQogICAgICAgIG5leHRfYWZ0ZXIgPSAocmVzcC5nZXQoIm1ldGEiKSBvciB7fSkuZ2V0KCJhZnRlciIpCiAgICAgICAgc2V0X3N0YXRlKCJ3YWxsZXRfY3Vyc29yIiwgbmV4dF9hZnRlcikKICAgICAgICBpZiBub3QgbmV4dF9hZnRlciBvciBub3QgaXRlbXM6CiAgICAgICAgICAgIHNldF9zdGF0ZSgid2FsbGV0X2N1cnNvciIsIE5vbmUpCiAgICAgICAgICAgIGJyZWFrCiAgICAgICAgd19hZnRlciA9IG5leHRfYWZ0ZXIKICAgICAgICB0aW1lLnNsZWVwKDAuMjUpCgogICAgYmFsYW5jZXMgPSBbXQogICAgdHJ5OgogICAgICAgIGJhbGFuY2VzID0gZGVsdGFfc2lnbmVkX2dldChhcGlfa2V5LCBhcGlfc2VjcmV0LCAiL3YyL3dhbGxldC9iYWxhbmNlcyIpLmdldCgicmVzdWx0IiwgW10pIG9yIFtdCiAgICAgICAgc2V0X3N0YXRlKCJsYXRlc3RfYmFsYW5jZXMiLCBiYWxhbmNlcykKICAgIGV4Y2VwdCBFeGNlcHRpb246CiAgICAgICAgYmFsYW5jZXMgPSBnZXRfc3RhdGUoImxhdGVzdF9iYWxhbmNlcyIsIFtdKQoKICAgIHNldF9zdGF0ZSgibGFzdF9zeW5jX2F0IiwgZGF0ZXRpbWUubm93KCkuc3RyZnRpbWUoIiVkLSVtLSVZICVIOiVNOiVTIikpCiAgICB0b3RhbF9maWxscyA9IGNvbm4uZXhlY3V0ZSgiU0VMRUNUIENPVU5UKCopIEZST00gZmlsbHMiKS5mZXRjaG9uZSgpWzBdCiAgICB0b3RhbF93YWxsZXQgPSBjb25uLmV4ZWN1dGUoIlNFTEVDVCBDT1VOVCgqKSBGUk9NIHdhbGxldF90eCIpLmZldGNob25lKClbMF0KICAgIGNvbm4uY2xvc2UoKQogICAgYmFja3VwX25hbWUgPSBjcmVhdGVfZGJfYmFja3VwKCkKCiAgICByZXR1cm4gewogICAgICAgICJvayI6IFRydWUsCiAgICAgICAgImZpbGxzX2FkZGVkIjogZmlsbHNfYWRkZWQsCiAgICAgICAgIndhbGxldF9hZGRlZCI6IHdhbGxldF9hZGRlZCwKICAgICAgICAidG90YWxfZmlsbHMiOiB0b3RhbF9maWxscywKICAgICAgICAidG90YWxfd2FsbGV0IjogdG90YWxfd2FsbGV0LAogICAgICAgICJwYWdlc19mZXRjaGVkIjogcGFnZXNfZmV0Y2hlZCwKICAgICAgICAiYmFsYW5jZXMiOiBiYWxhbmNlcywKICAgICAgICAibGFzdF9zeW5jX2F0IjogZ2V0X3N0YXRlKCJsYXN0X3N5bmNfYXQiKSwKICAgICAgICAiYmFja3VwIjogYmFja3VwX25hbWUsCiAgICB9CgoKZGVmIGdldF9oaXN0b3J5X3BheWxvYWQoKToKICAgIGNvbm4gPSBzcWxpdGUzLmNvbm5lY3QoREJfUEFUSCkKICAgIGZpbGxzID0gY29ubi5leGVjdXRlKAogICAgICAgICJTRUxFQ1QgaWQsIGNyZWF0ZWRfYXQsIHRzLCBzeW1ib2wsIHNpZGUsIHNpemUsIHByaWNlLCBjb21taXNzaW9uLCByZWFsaXplZF9wbmwsIGN1cnJlbmN5IEZST00gZmlsbHMgT1JERVIgQlkgdHMgREVTQyBMSU1JVCAxMDAwMCIKICAgICkuZmV0Y2hhbGwoKQogICAgd3R4ID0gY29ubi5leGVjdXRlKAogICAgICAgICJTRUxFQ1QgaWQsIGNyZWF0ZWRfYXQsIHRzLCB0eF90eXBlLCBhbW91bnQsIGFzc2V0X3N5bWJvbCwgYmFsYW5jZSBGUk9NIHdhbGxldF90eCBPUkRFUiBCWSB0cyBERVNDIExJTUlUIDEwMDAwIgogICAgKS5mZXRjaGFsbCgpCiAgICBjb25uLmNsb3NlKCkKICAgIHJldHVybiB7CiAgICAgICAgImZpbGxzIjogWwogICAgICAgICAgICB7CiAgICAgICAgICAgICAgICAiaWQiOiByWzBdLCAiY3JlYXRlZF9hdCI6IHJbMV0sICJ0cyI6IHJbMl0sICJzeW1ib2wiOiByWzNdLAogICAgICAgICAgICAgICAgInNpZGUiOiByWzRdLCAic2l6ZSI6IHJbNV0sICJwcmljZSI6IHJbNl0sICJjb21taXNzaW9uIjogcls3XSwKICAgICAgICAgICAgICAgICJyZWFsaXplZF9wbmwiOiByWzhdLCAiY3VycmVuY3kiOiByWzldLAogICAgICAgICAgICB9CiAgICAgICAgICAgIGZvciByIGluIGZpbGxzCiAgICAgICAgXSwKICAgICAgICAid2FsbGV0X3R4IjogWwogICAgICAgICAgICB7CiAgICAgICAgICAgICAgICAiaWQiOiByWzBdLCAiY3JlYXRlZF9hdCI6IHJbMV0sICJ0cyI6IHJbMl0sICJ0eF90eXBlIjogclszXSwKICAgICAgICAgICAgICAgICJhbW91bnQiOiByWzRdLCAiYXNzZXRfc3ltYm9sIjogcls1XSwgImJhbGFuY2UiOiByWzZdLAogICAgICAgICAgICB9CiAgICAgICAgICAgIGZvciByIGluIHd0eAogICAgICAgIF0sCiAgICAgICAgImJhbGFuY2VzIjogZ2V0X3N0YXRlKCJsYXRlc3RfYmFsYW5jZXMiLCBbXSksCiAgICAgICAgImxhc3Rfc3luY19hdCI6IGdldF9zdGF0ZSgibGFzdF9zeW5jX2F0IiwgIuCkheCkreClgCDgpKTgpJUg4KSo4KS54KWA4KSCIiksCiAgICB9CgoKY2xhc3MgRFNNVlBTSGFuZGxlcihCYXNlSFRUUFJlcXVlc3RIYW5kbGVyKToKICAgIGRlZiBsb2dfbWVzc2FnZShzZWxmLCBmbXQsICphcmdzKToKICAgICAgICBwYXNzCgogICAgZGVmIHNlbmRfanNvbihzZWxmLCBvYmosIHN0YXR1cz0yMDApOgogICAgICAgIHJhdyA9IGpzb24uZHVtcHMob2JqLCBlbnN1cmVfYXNjaWk9RmFsc2UpLmVuY29kZSgidXRmLTgiKQogICAgICAgIHNlbGYuc2VuZF9yZXNwb25zZShzdGF0dXMpCiAgICAgICAgc2VsZi5zZW5kX2hlYWRlcigiQ29udGVudC1UeXBlIiwgImFwcGxpY2F0aW9uL2pzb247IGNoYXJzZXQ9dXRmLTgiKQogICAgICAgIHNlbGYuc2VuZF9oZWFkZXIoIkFjY2Vzcy1Db250cm9sLUFsbG93LU9yaWdpbiIsICIqIikKICAgICAgICBzZWxmLnNlbmRfaGVhZGVyKCJBY2Nlc3MtQ29udHJvbC1BbGxvdy1IZWFkZXJzIiwgIkNvbnRlbnQtVHlwZSwgWC1EU00tVG9rZW4iKQogICAgICAgIHNlbGYuc2VuZF9oZWFkZXIoIkFjY2Vzcy1Db250cm9sLUFsbG93LU1ldGhvZHMiLCAiR0VULCBQT1NULCBPUFRJT05TIikKICAgICAgICBzZWxmLnNlbmRfaGVhZGVyKCJDYWNoZS1Db250cm9sIiwgIm5vLXN0b3JlIikKICAgICAgICBzZWxmLnNlbmRfaGVhZGVyKCJDb250ZW50LUxlbmd0aCIsIHN0cihsZW4ocmF3KSkpCiAgICAgICAgc2VsZi5lbmRfaGVhZGVycygpCiAgICAgICAgc2VsZi53ZmlsZS53cml0ZShyYXcpCgogICAgZGVmIGRvX09QVElPTlMoc2VsZik6CiAgICAgICAgc2VsZi5zZW5kX3Jlc3BvbnNlKDIwNCkKICAgICAgICBzZWxmLnNlbmRfaGVhZGVyKCJBY2Nlc3MtQ29udHJvbC1BbGxvdy1PcmlnaW4iLCAiKiIpCiAgICAgICAgc2VsZi5zZW5kX2hlYWRlcigiQWNjZXNzLUNvbnRyb2wtQWxsb3ctSGVhZGVycyIsICJDb250ZW50LVR5cGUsIFgtRFNNLVRva2VuIikKICAgICAgICBzZWxmLnNlbmRfaGVhZGVyKCJBY2Nlc3MtQ29udHJvbC1BbGxvdy1NZXRob2RzIiwgIkdFVCwgUE9TVCwgT1BUSU9OUyIpCiAgICAgICAgc2VsZi5lbmRfaGVhZGVycygpCgogICAgZGVmIGRvX0dFVChzZWxmKToKICAgICAgICBwYXJzZWQgPSB1cmxsaWIucGFyc2UudXJscGFyc2Uoc2VsZi5wYXRoKQogICAgICAgIHFzID0gdXJsbGliLnBhcnNlLnBhcnNlX3FzKHBhcnNlZC5xdWVyeSkKCiAgICAgICAgaWYgcGFyc2VkLnBhdGggaW4gKCIvYXBpL2Rvd25sb2FkL3NlcnZlciIsICIvYXBpL2Rvd25sb2FkL2luc3RhbGwiKToKICAgICAgICAgICAgZGxfbmFtZSA9ICJkc21fdnBzX3NlcnZlci5weSIgaWYgcGFyc2VkLnBhdGguZW5kc3dpdGgoIi9zZXJ2ZXIiKSBlbHNlICJpbnN0YWxsX3Zwcy5zaCIKICAgICAgICAgICAgZGxfcGF0aCA9IG9zLnBhdGguam9pbihCQVNFX0RJUiwgZGxfbmFtZSkKICAgICAgICAgICAgaWYgb3MucGF0aC5leGlzdHMoZGxfcGF0aCk6CiAgICAgICAgICAgICAgICB3aXRoIG9wZW4oZGxfcGF0aCwgInJiIikgYXMgZjoKICAgICAgICAgICAgICAgICAgICBkYXRhID0gZi5yZWFkKCkKICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9yZXNwb25zZSgyMDApCiAgICAgICAgICAgICAgICBzZWxmLnNlbmRfaGVhZGVyKCJDb250ZW50LVR5cGUiLCAiYXBwbGljYXRpb24vb2N0ZXQtc3RyZWFtIikKICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9oZWFkZXIoIkNvbnRlbnQtRGlzcG9zaXRpb24iLCBmJ2F0dGFjaG1lbnQ7IGZpbGVuYW1lPSJ7ZGxfbmFtZX0iJykKICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9oZWFkZXIoIkNvbnRlbnQtTGVuZ3RoIiwgc3RyKGxlbihkYXRhKSkpCiAgICAgICAgICAgICAgICBzZWxmLmVuZF9oZWFkZXJzKCkKICAgICAgICAgICAgICAgIHNlbGYud2ZpbGUud3JpdGUoZGF0YSkKICAgICAgICAgICAgZWxzZToKICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9qc29uKHsiZXJyb3IiOiAi4KSr4KS+4KSH4KSyIOCkqOCkueClgOCkgiDgpK7gpL/gpLLgpYAifSwgNDA0KQogICAgICAgICAgICByZXR1cm4KCiAgICAgICAgIyBTZXJ2ZSByb290IHN0YXRpYyBmaWxlcyBhbmQgbW9kdWxhciAvc3R5bGVzLywgL2pzLywgL2Fzc2V0cy8gZmlsZXMgc2FmZWx5IHdpdGggR3ppcCBjb21wcmVzc2lvbgogICAgICAgIHJlcV9wYXRoID0gcGFyc2VkLnBhdGgKICAgICAgICBzdGF0aWNfZnBhdGggPSBOb25lCiAgICAgICAgc3RhdGljX21pbWUgPSBOb25lCiAgICAgICAgaWYgcmVxX3BhdGggaW4gU1RBVElDX01JTUU6CiAgICAgICAgICAgIGZuYW1lLCBzdGF0aWNfbWltZSA9IFNUQVRJQ19NSU1FW3JlcV9wYXRoXQogICAgICAgICAgICBzdGF0aWNfZnBhdGggPSBvcy5wYXRoLmpvaW4oQkFTRV9ESVIsIGZuYW1lKQogICAgICAgIGVsaWYgcmVxX3BhdGguc3RhcnRzd2l0aCgoIi9zdHlsZXMvIiwgIi9qcy8iLCAiL2Fzc2V0cy8iKSk6CiAgICAgICAgICAgIHBhcnRzID0gcmVxX3BhdGgubHN0cmlwKCIvIikuc3BsaXQoIi8iLCAxKQogICAgICAgICAgICBmb2xkZXIgPSBwYXJ0c1swXQogICAgICAgICAgICByZWxfc3ViID0gcGFydHNbMV0gaWYgbGVuKHBhcnRzKSA+IDEgZWxzZSAiIgogICAgICAgICAgICBmb2xkZXJfcmVhbCA9IG9zLnBhdGgucmVhbHBhdGgob3MucGF0aC5qb2luKEJBU0VfRElSLCBmb2xkZXIpKQogICAgICAgICAgICBjYW5kID0gb3MucGF0aC5yZWFscGF0aChvcy5wYXRoLmpvaW4oZm9sZGVyX3JlYWwsIHJlbF9zdWIpKQogICAgICAgICAgICBpZiBjYW5kLnN0YXJ0c3dpdGgoZm9sZGVyX3JlYWwgKyBvcy5zZXApIGFuZCBvcy5wYXRoLmlzZmlsZShjYW5kKToKICAgICAgICAgICAgICAgIHN0YXRpY19mcGF0aCA9IGNhbmQKICAgICAgICAgICAgICAgIGV4dCA9IG9zLnBhdGguc3BsaXRleHQoY2FuZClbMV0ubG93ZXIoKQogICAgICAgICAgICAgICAgc3RhdGljX21pbWUgPSB7CiAgICAgICAgICAgICAgICAgICAgIi5jc3MiOiAidGV4dC9jc3M7IGNoYXJzZXQ9dXRmLTgiLAogICAgICAgICAgICAgICAgICAgICIuanMiOiAiYXBwbGljYXRpb24vamF2YXNjcmlwdDsgY2hhcnNldD11dGYtOCIsCiAgICAgICAgICAgICAgICAgICAgIi5odG1sIjogInRleHQvaHRtbDsgY2hhcnNldD11dGYtOCIsCiAgICAgICAgICAgICAgICAgICAgIi5wbmciOiAiaW1hZ2UvcG5nIiwKICAgICAgICAgICAgICAgICAgICAiLmpzb24iOiAiYXBwbGljYXRpb24vbWFuaWZlc3QranNvbjsgY2hhcnNldD11dGYtOCIsCiAgICAgICAgICAgICAgICAgICAgIi5zdmciOiAiaW1hZ2Uvc3ZnK3htbCIsCiAgICAgICAgICAgICAgICB9LmdldChleHQsICJhcHBsaWNhdGlvbi9vY3RldC1zdHJlYW0iKQoKICAgICAgICBpZiBzdGF0aWNfZnBhdGggaXMgbm90IE5vbmU6CiAgICAgICAgICAgIGlmIG9zLnBhdGguZXhpc3RzKHN0YXRpY19mcGF0aCk6CiAgICAgICAgICAgICAgICB3aXRoIG9wZW4oc3RhdGljX2ZwYXRoLCAicmIiKSBhcyBmOgogICAgICAgICAgICAgICAgICAgIGRhdGEgPSBmLnJlYWQoKQogICAgICAgICAgICAgICAgY29tcHJlc3NpYmxlID0gc3RhdGljX21pbWUuc3RhcnRzd2l0aCgoInRleHQvIiwgImFwcGxpY2F0aW9uL2phdmFzY3JpcHQiLCAiYXBwbGljYXRpb24vbWFuaWZlc3QiLCAiaW1hZ2Uvc3ZnIikpCiAgICAgICAgICAgICAgICBhY2NlcHRfZW5jID0gc2VsZi5oZWFkZXJzLmdldCgiQWNjZXB0LUVuY29kaW5nIiwgIiIpCiAgICAgICAgICAgICAgICB1c2VfZ3ogPSBjb21wcmVzc2libGUgYW5kICgiZ3ppcCIgaW4gYWNjZXB0X2VuYykgYW5kIGxlbihkYXRhKSA+IDEwMjQKICAgICAgICAgICAgICAgIGlmIHVzZV9nejoKICAgICAgICAgICAgICAgICAgICBkYXRhID0gZ3ppcC5jb21wcmVzcyhkYXRhLCBjb21wcmVzc2xldmVsPTYpCiAgICAgICAgICAgICAgICBzZWxmLnNlbmRfcmVzcG9uc2UoMjAwKQogICAgICAgICAgICAgICAgc2VsZi5zZW5kX2hlYWRlcigiQ29udGVudC1UeXBlIiwgc3RhdGljX21pbWUpCiAgICAgICAgICAgICAgICBpZiB1c2VfZ3o6CiAgICAgICAgICAgICAgICAgICAgc2VsZi5zZW5kX2hlYWRlcigiQ29udGVudC1FbmNvZGluZyIsICJnemlwIikKICAgICAgICAgICAgICAgICAgICBzZWxmLnNlbmRfaGVhZGVyKCJWYXJ5IiwgIkFjY2VwdC1FbmNvZGluZyIpCiAgICAgICAgICAgICAgICBpZiByZXFfcGF0aCA9PSAiL3N3LmpzIjoKICAgICAgICAgICAgICAgICAgICBzZWxmLnNlbmRfaGVhZGVyKCJTZXJ2aWNlLVdvcmtlci1BbGxvd2VkIiwgIi8iKQogICAgICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9oZWFkZXIoIkNhY2hlLUNvbnRyb2wiLCAibm8tY2FjaGUiKQogICAgICAgICAgICAgICAgZWxpZiByZXFfcGF0aC5zdGFydHN3aXRoKCIvYXNzZXRzLyIpOgogICAgICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9oZWFkZXIoIkNhY2hlLUNvbnRyb2wiLCAicHVibGljLCBtYXgtYWdlPTYwNDgwMCIpCiAgICAgICAgICAgICAgICBlbHNlOgogICAgICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9oZWFkZXIoIkNhY2hlLUNvbnRyb2wiLCAibm8tY2FjaGUiKQogICAgICAgICAgICAgICAgc2VsZi5zZW5kX2hlYWRlcigiQ29udGVudC1MZW5ndGgiLCBzdHIobGVuKGRhdGEpKSkKICAgICAgICAgICAgICAgIHNlbGYuZW5kX2hlYWRlcnMoKQogICAgICAgICAgICAgICAgc2VsZi53ZmlsZS53cml0ZShkYXRhKQogICAgICAgICAgICBlbHNlOgogICAgICAgICAgICAgICAgc2VsZi5zZW5kX2pzb24oeyJlcnJvciI6ICLgpKvgpL7gpIfgpLIg4KSo4KS54KWA4KSCIOCkruCkv+CksuClgCJ9LCA0MDQpCiAgICAgICAgICAgIHJldHVybgoKICAgICAgICBpZiBwYXJzZWQucGF0aCA9PSAiL2FwaS9oZWFsdGgiOgogICAgICAgICAgICBzZWMgPSBsb2FkX3NlY3JldHMoKQogICAgICAgICAgICBzZWxmLnNlbmRfanNvbih7CiAgICAgICAgICAgICAgICAib2siOiBUcnVlLAogICAgICAgICAgICAgICAgInNlcnZlciI6ICJEU00tUHJpbWUtTW9kdWxhci1WUFMtdjE2IiwKICAgICAgICAgICAgICAgICJwb3J0IjogUE9SVCwKICAgICAgICAgICAgICAgICJ0aW1lZnJhbWVzX2NvdW50IjogbGVuKFRJTUVGUkFNRVMpLAogICAgICAgICAgICAgICAgInBpbl9lbmFibGVkIjogYm9vbChzZWMuZ2V0KCJwaW5faGFzaCIpKSwKICAgICAgICAgICAgICAgICJrZXlzX3NhdmVkIjogYm9vbChzZWMuZ2V0KCJhcGlfa2V5IikgYW5kIHNlYy5nZXQoImFwaV9zZWNyZXQiKSksCiAgICAgICAgICAgIH0pCiAgICAgICAgICAgIHJldHVybgoKICAgICAgICBpZiBub3QgdmVyaWZ5X3Nlc3Npb24oc2VsZi5oZWFkZXJzKToKICAgICAgICAgICAgc2VsZi5zZW5kX2pzb24oeyJvayI6IEZhbHNlLCAiYXV0aF9yZXF1aXJlZCI6IFRydWUsICJlcnJvciI6ICLgpJXgpYPgpKrgpK/gpL4g4KSF4KSq4KSo4KS+IOCkqOCkv+CknOClgCDgpKrgpL/gpKgg4KSh4KS+4KSy4KSV4KSwIOCksuClieCkl+Ckv+CkqCDgpJXgpLDgpYfgpIIifSwgNDAxKQogICAgICAgICAgICByZXR1cm4KCiAgICAgICAgaWYgcGFyc2VkLnBhdGggPT0gIi9hcGkvbXktaXAiOgogICAgICAgICAgICBmb3Igc3ZjIGluICgiaHR0cHM6Ly9hcGkuaXBpZnkub3JnP2Zvcm1hdD1qc29uIiwgImh0dHBzOi8vaWZjb25maWcubWUvYWxsLmpzb24iKToKICAgICAgICAgICAgICAgIHRyeToKICAgICAgICAgICAgICAgICAgICBkYXRhID0gaHR0cF9nZXRfanNvbihzdmMsIHRpbWVvdXQ9NikKICAgICAgICAgICAgICAgICAgICBpcCA9IGRhdGEuZ2V0KCJpcCIpIG9yIGRhdGEuZ2V0KCJpcF9hZGRyIikKICAgICAgICAgICAgICAgICAgICBpZiBpcDoKICAgICAgICAgICAgICAgICAgICAgICAgc2VsZi5zZW5kX2pzb24oeyJvayI6IFRydWUsICJpcCI6IGlwfSkKICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuCiAgICAgICAgICAgICAgICBleGNlcHQgRXhjZXB0aW9uOgogICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlCiAgICAgICAgICAgIHNlbGYuc2VuZF9qc29uKHsib2siOiBGYWxzZSwgImlwIjogIuCkieCkquCksuCkrOCljeCkpyDgpKjgpLngpYDgpIIifSkKICAgICAgICAgICAgcmV0dXJuCgogICAgICAgIGlmIHBhcnNlZC5wYXRoID09ICIvYXBpL3NjYW4iOgogICAgICAgICAgICBzeW0gPSAocXMuZ2V0KCJzeW1ib2wiLCBbIkJUQ1VTRCJdKVswXSBvciAiQlRDVVNEIikudXBwZXIoKQogICAgICAgICAgICBzZWxmLnNlbmRfanNvbihwYXJhbGxlbF9zY2FuKHN5bSkpCiAgICAgICAgICAgIHJldHVybgoKICAgICAgICBpZiBwYXJzZWQucGF0aCA9PSAiL2FwaS9vcHRpb25zIjoKICAgICAgICAgICAgYXNzZXQgPSAocXMuZ2V0KCJhc3NldCIsIFsiQlRDIl0pWzBdIG9yICJCVEMiKS51cHBlcigpCiAgICAgICAgICAgIGV4cCA9IHFzLmdldCgiZXhwaXJ5IiwgW2RhdGV0aW1lLm5vdygpLnN0cmZ0aW1lKCIlZC0lbS0lWSIpXSlbMF0KICAgICAgICAgICAgdHJ5OgogICAgICAgICAgICAgICAgdXJsID0gZiJ7REVMVEFfQkFTRX0vdjIvdGlja2Vycz8iICsgdXJsbGliLnBhcnNlLnVybGVuY29kZSh7CiAgICAgICAgICAgICAgICAgICAgImNvbnRyYWN0X3R5cGVzIjogImNhbGxfb3B0aW9ucyxwdXRfb3B0aW9ucyIsCiAgICAgICAgICAgICAgICAgICAgInVuZGVybHlpbmdfYXNzZXRfc3ltYm9scyI6IGFzc2V0LAogICAgICAgICAgICAgICAgICAgICJleHBpcnlfZGF0ZSI6IGV4cCwKICAgICAgICAgICAgICAgIH0pCiAgICAgICAgICAgICAgICByb3dzID0gaHR0cF9nZXRfanNvbih1cmwsIHRpbWVvdXQ9MTIpLmdldCgicmVzdWx0IiwgW10pIG9yIFtdCiAgICAgICAgICAgICAgICByb3dzLnNvcnQoa2V5PWxhbWJkYSB4OiBmbG9hdCh4LmdldCgidm9sdW1lIiwgMCkgb3IgMCksIHJldmVyc2U9VHJ1ZSkKICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9qc29uKHsib2siOiBUcnVlLCAiZXhwaXJ5IjogZXhwLCAib3B0aW9ucyI6IHJvd3NbOjE2XX0pCiAgICAgICAgICAgIGV4Y2VwdCBFeGNlcHRpb24gYXMgZToKICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9qc29uKHsib2siOiBGYWxzZSwgImVycm9yIjogc3RyKGUpLCAib3B0aW9ucyI6IFtdfSkKICAgICAgICAgICAgcmV0dXJuCgogICAgICAgIGlmIHBhcnNlZC5wYXRoID09ICIvYXBpL2hpc3RvcnkiOgogICAgICAgICAgICBzZWxmLnNlbmRfanNvbihnZXRfaGlzdG9yeV9wYXlsb2FkKCkpCiAgICAgICAgICAgIHJldHVybgoKICAgICAgICBzZWxmLnNlbmRfanNvbih7ImVycm9yIjogIuCkheCkruCkvuCkqOCljeCkryDgpLDgpL7gpLjgpY3gpKTgpL4ifSwgNDA0KQoKICAgIGRlZiBkb19QT1NUKHNlbGYpOgogICAgICAgIHBhcnNlZCA9IHVybGxpYi5wYXJzZS51cmxwYXJzZShzZWxmLnBhdGgpCiAgICAgICAgbGVuZ3RoID0gaW50KHNlbGYuaGVhZGVycy5nZXQoIkNvbnRlbnQtTGVuZ3RoIiwgIjAiKSkKICAgICAgICBib2R5ID0gc2VsZi5yZmlsZS5yZWFkKGxlbmd0aCkuZGVjb2RlKCJ1dGYtOCIpIGlmIGxlbmd0aCA+IDAgZWxzZSAie30iCiAgICAgICAgdHJ5OgogICAgICAgICAgICBwYXlsb2FkID0ganNvbi5sb2Fkcyhib2R5KQogICAgICAgIGV4Y2VwdCBFeGNlcHRpb246CiAgICAgICAgICAgIHBheWxvYWQgPSB7fQoKICAgICAgICBpZiBwYXJzZWQucGF0aCA9PSAiL2FwaS9sb2dpbiI6CiAgICAgICAgICAgIHBpbiA9IHN0cihwYXlsb2FkLmdldCgicGluIikgb3IgIiIpLnN0cmlwKCkKICAgICAgICAgICAgc2VjID0gbG9hZF9zZWNyZXRzKCkKICAgICAgICAgICAgaWYgbm90IHNlYy5nZXQoInBpbl9oYXNoIik6CiAgICAgICAgICAgICAgICB0b2tlbiA9IHNlY3JldHMudG9rZW5faGV4KDI0KQogICAgICAgICAgICAgICAgU0VTU0lPTlNbdG9rZW5dID0gdGltZS50aW1lKCkgKyBTRVNTSU9OX1RUTAogICAgICAgICAgICAgICAgc2VsZi5zZW5kX2pzb24oeyJvayI6IFRydWUsICJ0b2tlbiI6IHRva2VufSkKICAgICAgICAgICAgICAgIHJldHVybgogICAgICAgICAgICBpZiBoYXNoX3BpbihwaW4sIHNlYy5nZXQoInBpbl9zYWx0IiwgIiIpKSA9PSBzZWMuZ2V0KCJwaW5faGFzaCIpOgogICAgICAgICAgICAgICAgdG9rZW4gPSBzZWNyZXRzLnRva2VuX2hleCgyNCkKICAgICAgICAgICAgICAgIFNFU1NJT05TW3Rva2VuXSA9IHRpbWUudGltZSgpICsgU0VTU0lPTl9UVEwKICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9qc29uKHsib2siOiBUcnVlLCAidG9rZW4iOiB0b2tlbn0pCiAgICAgICAgICAgIGVsc2U6CiAgICAgICAgICAgICAgICBzZWxmLnNlbmRfanNvbih7Im9rIjogRmFsc2UsICJlcnJvciI6ICLgpJfgpLLgpKQg4KSq4KS/4KSoIOCkpuCksOCljeCknCDgpJXgpL/gpK/gpL4g4KSX4KSv4KS+In0sIDQwMSkKICAgICAgICAgICAgcmV0dXJuCgogICAgICAgIGlmIG5vdCB2ZXJpZnlfc2Vzc2lvbihzZWxmLmhlYWRlcnMpOgogICAgICAgICAgICBzZWxmLnNlbmRfanNvbih7Im9rIjogRmFsc2UsICJhdXRoX3JlcXVpcmVkIjogVHJ1ZSwgImVycm9yIjogIuCkleClg+CkquCkr+CkviDgpKrgpLngpLLgpYcg4KSy4KWJ4KSX4KS/4KSoIOCkleCksOClh+CkgiJ9LCA0MDEpCiAgICAgICAgICAgIHJldHVybgoKICAgICAgICBpZiBwYXJzZWQucGF0aCA9PSAiL2FwaS9jYWxjLWZlZXMiOgogICAgICAgICAgICByZXMgPSBjYWxjdWxhdGVfZXhhY3RfZGVsdGFfZmVlcygKICAgICAgICAgICAgICAgIGNhdGVnb3J5PXBheWxvYWQuZ2V0KCJjYXRlZ29yeSIsICJmdXR1cmVzIiksCiAgICAgICAgICAgICAgICBub3Rpb25hbF9pbnI9cGF5bG9hZC5nZXQoIm5vdGlvbmFsX2luciIsIDApLAogICAgICAgICAgICAgICAgZW50cnlfdHlwZT1wYXlsb2FkLmdldCgiZW50cnlfdHlwZSIsICJ0YWtlciIpLAogICAgICAgICAgICAgICAgZXhpdF90eXBlPXBheWxvYWQuZ2V0KCJleGl0X3R5cGUiLCAidGFrZXIiKSwKICAgICAgICAgICAgICAgIG9wdGlvbl9wcmVtaXVtX2lucj1wYXlsb2FkLmdldCgib3B0aW9uX3ByZW1pdW1faW5yIiwgMCksCiAgICAgICAgICAgICAgICBzY2FscGVyX2Rpc2NvdW50X3BjdD1wYXlsb2FkLmdldCgic2NhbHBlcl9kaXNjb3VudF9wY3QiLCAwKSwKICAgICAgICAgICAgICAgIHNwb3Rfc2lkZT1wYXlsb2FkLmdldCgic3BvdF9zaWRlIiwgImJvdGgiKSwKICAgICAgICAgICAgKQogICAgICAgICAgICBzZWxmLnNlbmRfanNvbih7Im9rIjogVHJ1ZSwgInJlc3VsdCI6IHJlc30pCiAgICAgICAgICAgIHJldHVybgoKICAgICAgICBpZiBwYXJzZWQucGF0aCA9PSAiL2FwaS9zZXQtcGluIjoKICAgICAgICAgICAgbmV3X3BpbiA9IHN0cihwYXlsb2FkLmdldCgicGluIikgb3IgIiIpLnN0cmlwKCkKICAgICAgICAgICAgaWYgbGVuKG5ld19waW4pIDwgNDoKICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9qc29uKHsib2siOiBGYWxzZSwgImVycm9yIjogIuCkquCkv+CkqCDgpJXgpK4g4KS44KWHIOCkleCkriA0IOCkheCkguCkleCli+CkgiDgpJXgpL4g4KS54KWL4KSo4KS+IOCkmuCkvuCkueCkv+CkjyJ9LCA0MDApCiAgICAgICAgICAgICAgICByZXR1cm4KICAgICAgICAgICAgc2VjID0gbG9hZF9zZWNyZXRzKCkKICAgICAgICAgICAgc2FsdCA9IHNlY3JldHMudG9rZW5faGV4KDE2KQogICAgICAgICAgICBzZWNbInBpbl9zYWx0Il0gPSBzYWx0CiAgICAgICAgICAgIHNlY1sicGluX2hhc2giXSA9IGhhc2hfcGluKG5ld19waW4sIHNhbHQpCiAgICAgICAgICAgIHNhdmVfc2VjcmV0cyhzZWMpCiAgICAgICAgICAgIHRva2VuID0gc2VjcmV0cy50b2tlbl9oZXgoMjQpCiAgICAgICAgICAgIFNFU1NJT05TW3Rva2VuXSA9IHRpbWUudGltZSgpICsgU0VTU0lPTl9UVEwKICAgICAgICAgICAgc2VsZi5zZW5kX2pzb24oeyJvayI6IFRydWUsICJ0b2tlbiI6IHRva2VuLCAibWVzc2FnZSI6ICLgpKjgpL/gpJzgpYAg4KSq4KS/4KSoIOCkuOClgeCksOCkleCljeCkt+Ckv+CkpCDgpLjgpYfgpLUg4KS54KWLIOCkl+Ckr+CkviJ9KQogICAgICAgICAgICByZXR1cm4KCiAgICAgICAgaWYgcGFyc2VkLnBhdGggPT0gIi9hcGkvc2F2ZS1rZXlzIjoKICAgICAgICAgICAgYXBpX2tleSA9IHN0cihwYXlsb2FkLmdldCgiYXBpX2tleSIpIG9yICIiKS5zdHJpcCgpCiAgICAgICAgICAgIGFwaV9zZWNyZXQgPSBzdHIocGF5bG9hZC5nZXQoImFwaV9zZWNyZXQiKSBvciAiIikuc3RyaXAoKQogICAgICAgICAgICBpZiBub3QgYXBpX2tleSBvciBub3QgYXBpX3NlY3JldDoKICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9qc29uKHsib2siOiBGYWxzZSwgImVycm9yIjogIuCkj+CkquClgOCkhuCkiCDgpJXgpYHgpILgpJzgpYAg4KSU4KSwIOCkuOClgOCkleCljeCksOClh+CknyDgpJXgpYHgpILgpJzgpYAg4KSm4KWL4KSo4KWL4KSCIOCkreCksOClh+CkgiJ9LCA0MDApCiAgICAgICAgICAgICAgICByZXR1cm4KICAgICAgICAgICAgc2VjID0gbG9hZF9zZWNyZXRzKCkKICAgICAgICAgICAgc2VjWyJhcGlfa2V5Il0gPSBhcGlfa2V5CiAgICAgICAgICAgIHNlY1siYXBpX3NlY3JldCJdID0gYXBpX3NlY3JldAogICAgICAgICAgICBzYXZlX3NlY3JldHMoc2VjKQogICAgICAgICAgICBzZWxmLnNlbmRfanNvbih7Im9rIjogVHJ1ZSwgIm1lc3NhZ2UiOiAi4KSP4KSq4KWA4KSG4KSIIOCkleClgeCkguCknOCkv+Ckr+CkvuCkgiDgpLXgpYDgpKrgpYDgpI/gpLgg4KSy4KWJ4KSVIOCkteClieCksuCljeCknyDgpK7gpYfgpIIg4KS44KWB4KSw4KSV4KWN4KS34KS/4KSkIOCkuOClh+CktSDgpLngpYsg4KSX4KSI4KSCIn0pCiAgICAgICAgICAgIHJldHVybgoKICAgICAgICBpZiBwYXJzZWQucGF0aCA9PSAiL2FwaS9zeW5jIjoKICAgICAgICAgICAgc2VjID0gbG9hZF9zZWNyZXRzKCkKICAgICAgICAgICAgYXBpX2tleSA9IChwYXlsb2FkLmdldCgiYXBpX2tleSIpIG9yICIiKS5zdHJpcCgpIG9yIHNlYy5nZXQoImFwaV9rZXkiLCAiIikKICAgICAgICAgICAgYXBpX3NlY3JldCA9IChwYXlsb2FkLmdldCgiYXBpX3NlY3JldCIpIG9yICIiKS5zdHJpcCgpIG9yIHNlYy5nZXQoImFwaV9zZWNyZXQiLCAiIikKICAgICAgICAgICAgc3RhcnRfZGF0ZSA9IChwYXlsb2FkLmdldCgic3RhcnRfZGF0ZSIpIG9yICIiKS5zdHJpcCgpCiAgICAgICAgICAgIHJlc2V0X2N1cnNvciA9IGJvb2wocGF5bG9hZC5nZXQoInJlc2V0X2N1cnNvciIsIEZhbHNlKSkKICAgICAgICAgICAgaWYgbm90IGFwaV9rZXkgb3Igbm90IGFwaV9zZWNyZXQ6CiAgICAgICAgICAgICAgICBzZWxmLnNlbmRfanNvbih7Im9rIjogRmFsc2UsICJlcnJvciI6ICLgpKrgpLngpLLgpYcg4KSw4KWA4KShLeCkk+CkqOCksuClgCDgpI/gpKrgpYDgpIbgpIgg4KSV4KWB4KSC4KSc4KWAIOCklOCksCDgpLjgpYDgpJXgpY3gpLDgpYfgpJ8g4KSV4KWB4KSC4KSc4KWAIOCkuOClh+CktSDgpJXgpLDgpYfgpIIifSwgNDAwKQogICAgICAgICAgICAgICAgcmV0dXJuCiAgICAgICAgICAgIHRyeToKICAgICAgICAgICAgICAgIHJlcyA9IHN5bmNfZGVsdGFfaGlzdG9yeShhcGlfa2V5LCBhcGlfc2VjcmV0LCBzdGFydF9kYXRlLCByZXNldF9jdXJzb3IpCiAgICAgICAgICAgICAgICBzZWxmLnNlbmRfanNvbihyZXMpCiAgICAgICAgICAgIGV4Y2VwdCBFeGNlcHRpb24gYXMgZToKICAgICAgICAgICAgICAgIHNlbGYuc2VuZF9qc29uKHsib2siOiBGYWxzZSwgImVycm9yIjogc3RyKGUpfSwgNTAwKQogICAgICAgICAgICByZXR1cm4KCiAgICAgICAgaWYgcGFyc2VkLnBhdGggPT0gIi9hcGkvYmFja3VwIjoKICAgICAgICAgICAgYm5hbWUgPSBjcmVhdGVfZGJfYmFja3VwKCkKICAgICAgICAgICAgc2VsZi5zZW5kX2pzb24oeyJvayI6IFRydWUsICJiYWNrdXAiOiBibmFtZX0pCiAgICAgICAgICAgIHJldHVybgoKICAgICAgICBzZWxmLnNlbmRfanNvbih7ImVycm9yIjogIuCkheCkruCkvuCkqOCljeCkryDgpKrgpYvgpLjgpY3gpJ8g4KSw4KS+4KS44KWN4KSk4KS+In0sIDQwNCkKCgppZiBfX25hbWVfXyA9PSAiX19tYWluX18iOgogICAgaW5pdF9kYigpCiAgICBwcmludChmIkRTTSBQUklNRSBDbG91ZCBWUFMgdjMg4KS44KSw4KWN4KS14KSwIOCkmuCkvuCksuClgiDgpLngpYg6IGh0dHA6Ly8wLjAuMC4wOntQT1JUfSIpCiAgICBzZXJ2ZXIgPSBUaHJlYWRpbmdIVFRQU2VydmVyKCgiMC4wLjAuMCIsIFBPUlQpLCBEU01WUFNIYW5kbGVyKQogICAgdHJ5OgogICAgICAgIHNlcnZlci5zZXJ2ZV9mb3JldmVyKCkKICAgIGV4Y2VwdCBLZXlib2FyZEludGVycnVwdDoKICAgICAgICBwcmludCgiXG7gpLjgpLDgpY3gpLXgpLAg4KSs4KSC4KSmIOCkleCkv+Ckr+CkviDgpJfgpK/gpL7gpaQiKQo=";
    function decodeEmbeddedBridgePy() {
      try {
        var bin = atob(DSM_BRIDGE_PY_B64);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        if (typeof TextDecoder !== "undefined") return new TextDecoder("utf-8").decode(bytes);
        return bin;
      } catch (e) { return ""; }
    }
    window.downloadEmbeddedBridgePy = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var txt = decodeEmbeddedBridgePy();
      if (!txt) { showSmartToast("ब्रिज फाइल तैयार नहीं हो सकी"); return; }
      var blob = new Blob([txt], { type: "text/x-python;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "dsm_vps_server.py";
      document.body.appendChild(a);
      a.click();
      setTimeout(function() { document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
      showSmartToast("⬇ उबुंटू क्लाउड वीपीएस सर्वर फाइल डाउनलोड हो गई!");
    };
    window.copyEmbeddedBridgePy = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var txt = decodeEmbeddedBridgePy();
      if (!txt) { showSmartToast("ब्रिज कोड उपलब्ध नहीं है"); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function() {
          showSmartToast("📋 पूरा ब्रिज पायथन कोड कॉपी हो गया!");
        }).catch(function() { showSmartToast("डाउनलोड बटन का उपयोग करें"); });
      } else {
        var ta = document.createElement("textarea");
        ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); showSmartToast("📋 पूरा ब्रिज पायथन कोड कॉपी हो गया!"); }
        catch (e) { showSmartToast("डाउनलोड बटन का उपयोग करें"); }
        document.body.removeChild(ta);
      }
    };

    var brokerTouching = false;
    if (elBrokerPanel) {
      elBrokerPanel.addEventListener('touchstart', function() { brokerTouching = true; }, { passive: true });
      elBrokerPanel.addEventListener('touchend', function() { setTimeout(function() { brokerTouching = false; }, 350); }, { passive: true });
      elBrokerPanel.addEventListener('touchcancel', function() { brokerTouching = false; }, { passive: true });
    }

    window.onBrokerUrlInput = function(val) {
      brokerState.url = String(val || '');
      saveBrokerState();
    };

    window.onBrokerTokInput = function(val) {
      brokerState.token = String(val || '');
      saveBrokerState();
    };

    window.enableBothStrategiesEverywhere = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof autoTrade !== 'undefined') {
        autoTrade.strategies = { dsmautobot: true, st1001: true };
        if (typeof saveAutoTradeState === 'function') saveAutoTradeState();
        if (typeof syncAutoTradeChrome === 'function') syncAutoTradeChrome();
        if (autoTradeOpen && typeof renderAutoTradePanel === 'function') renderAutoTradePanel();
      }
      posCfg.strategy = 'both';
      try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}
      if (typeof brokerState !== 'undefined') {
        brokerState.routeAuto = true;
        saveBrokerState();
      }
      if (walletOpen) renderWalletPanel();
      if (brokerOpen) renderBrokerPanel();
      showSmartToast('✅ DSMAUTOBOT प्रो + सुपरट्रेंड (10, 2) दोनों चालू हो गए (डेमो + रियल Delta)!');
    };

    window.brokerToggleStrategy = function(stId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof autoTrade !== 'undefined' && autoTrade.strategies) {
        autoTrade.strategies[stId] = !autoTrade.strategies[stId];
        if (!autoTrade.strategies.dsmautobot && !autoTrade.strategies.st1001) {
          autoTrade.strategies[stId] = true;
          showSmartToast('कम से कम 1 रणनीति चालू रहनी चाहिए');
        }
        if (typeof saveAutoTradeState === 'function') saveAutoTradeState();
        if (typeof syncAutoTradeChrome === 'function') syncAutoTradeChrome();
        if (autoTradeOpen && typeof renderAutoTradePanel === 'function') renderAutoTradePanel();
      }
      if (walletOpen) renderWalletPanel();
      renderBrokerPanel();
    };

    window.setBrokerTab = function(tabId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      brokerState.activeTab = tabId || 'wallet';
      renderBrokerPanel();
    };

    function buildBrokerBothStratCardHtml() {
      var spOn = !!(typeof dsmautosp !== 'undefined' && dsmautosp && dsmautosp.enabled);
      var spCoin = (typeof dsmautosp !== 'undefined' && dsmautosp && dsmautosp.coin) ? dsmautosp.coin : 'BTC';
      var spLev = (typeof dsmautosp !== 'undefined' && dsmautosp && dsmautosp.leverage) ? dsmautosp.leverage : 25;
      var realConnected = !!(brokerState && brokerState.connected);
      return '<div class="bk-card" style="border-color:#00FFAA;">'
        + '<div class="bk-card-hd">'
        + '  <span>⚡ एकल रियल ऑटो इंजन · DSMAUTOSP</span>'
        + '  <span style="font-size:9px;font-weight:900;color:' + (spOn ? '#00FFAA' : '#FFE047') + ';">' + (spOn ? '● चालू (' + spCoin + ' · ' + spLev + 'x)' : '○ बंद') + '</span>'
        + '</div>'
        + (function() {
            var mcL = (typeof window.dsmMasterCfg !== 'undefined' && window.dsmMasterCfg) ? window.dsmMasterCfg : {};
            var mTf = mcL.tf || '5m';
            var mLots = mcL.fixed_lots || 1;
            var mGate = Number(mcL.futures_min_inr || 0);
            var mSl = Number(mcL.spike_sl_pct || 0);
            var mMode = (mcL.trade_mode === 'options_only') ? 'केवल ऑप्शंस' : (mcL.trade_mode === 'both' ? 'फ्यूचर्स + ऑप्शंस' : 'केवल फ्यूचर्स');
            return '<div class="bk-row">'
              + '  <div><span class="bk-row-t">⚡ DSMAUTOSP मास्टर इंजन (' + mMode + ')</span><span class="bk-row-s">' + mTf + ' सुपरट्रेंड (' + (mcL.st_period || 10) + ',' + (mcL.st_mult !== undefined ? mcL.st_mult : 2.1) + ') · ' + mLots + ' लॉट · ताला ₹' + Math.round(mGate) + '</span></div>'
              + '  <button class="bk-tog ' + (spOn ? 'on' : '') + '" onclick="dsmautospToggleMaster(event);renderBrokerPanel();">' + (spOn ? 'ON' : 'OFF') + '</button>'
              + '</div>'
              + '<div class="bk-row">'
              + '  <div><span class="bk-row-t">🛡️ ' + (mSl > 0 ? (mSl + '% स्पाइक SL') : 'केवल ST फ्लिप SL') + ' · 🏦 50% रियल बैंक अलर्ट</span><span class="bk-row-s">100% शुद्ध लाभ चक्र पर 50% निजी बैंक ट्रांसफर अलर्ट</span></div>'
              + '  <button class="bk-btn gold" style="height:24px;padding:0 8px;font-size:9px;" onclick="dsmautospPreviewBankNotif(event)">🔔 अलर्ट</button>'
              + '</div>';
          })()
        + '<div class="bk-row">'
        + '  <div><span class="bk-row-t">📡 DSMAUTOSP → रियल Delta India VPS</span><span class="bk-row-s">असली ऑर्डर केवल मुंबई VPS LIVE मोड में ही लगेंगे</span></div>'
        + '  <button class="bk-tog ' + (brokerState.routeAuto ? 'on' : '') + '" onclick="toggleBrokerFlag(\'routeAuto\',event)">' + (brokerState.routeAuto ? 'ON' : 'OFF') + '</button>'
        + '</div>'
        + '<div style="font-size:9px;color:' + (realConnected ? '#00FFAA' : '#FFE047') + ';font-weight:800;">'
        + (realConnected
            ? '🟢 रियल Delta India VPS जुड़ा है — केवल असली खाते के ट्रेड यहाँ दिखेंगे'
            : 'ℹ️ डेमो ट्रेड केवल "ऑटो बॉट" प्रोफ़ाइल में दिखेंगे · असली ट्रेड हेतु ऊपर "VPS जोड़ें" दबाएँ')
        + '</div>'
        + '</div>';
    }
    function renderBrokerPanel() {
      if (!elBrokerBody) return;
      syncBrokerChrome();

      var curTab = brokerState.activeTab || 'wallet';
      ['wallet', 'orders', 'history', 'master', 'setup'].forEach(function(t) {
        var elT = document.getElementById('bkTab_' + t);
        if (elT) elT.classList.toggle('active', t === curTab);
      });

      var html = '';
      var isLive = brokerState.connected && brokerState.mode === 'LIVE';
      var w = brokerState.wallet || { balance_usd: 0, available_usd: 0, blocked_usd: 0, upnl_usd: 0 };
      var upnlUsd = Number(w.upnl_usd || 0);
      var balUsd = Number(w.balance_usd || 0);
      var availUsd = Number(w.available_usd || 0);
      var blkUsd = Number(w.blocked_usd || 0);

      if (brokerState.lastError) {
        html += '<div class="bk-err-box">⚠ ' + bkEsc(brokerState.lastError) + '</div>';
      }

      if (curTab === 'master') {
        html += (typeof window.v74RenderMasterControlTab === 'function') ? window.v74RenderMasterControlTab() : '<div class="bk-card">मास्टर कंट्रोल लोड हो रहा है...</div>';
      } else       if (curTab === 'setup') {
        html += '<div class="bk-card">'
          + '<div class="bk-card-hd"><span>🏦 Delta Exchange India (24x7 VPS ब्रिज सेटअप)</span></div>'
          + '<div><div class="bk-lbl"><span>VPS / ब्रिज URL पता</span><span style="color:#00FFAA;">24x7 स्थायी IP</span></div>'
          + '  <input id="bkUrlInp" type="text" class="bk-inp" autocomplete="off" spellcheck="false" placeholder="http://आपका-VPS-IP:8787" value="' + bkEsc(brokerState.url) + '" oninput="onBrokerUrlInput(this.value)" /></div>'
          + '<div><div class="bk-lbl"><span>ब्रिज सीक्रेट टोकन</span><button class="bk-btn" style="height:20px;padding:0 6px;font-size:8.8px;" onclick="toggleBrokerTokEye(event)">' + (brokerState.showToken ? '🙈 छुपाएं' : '👁 दिखाएं') + '</button></div>'
          + '  <input id="bkTokInp" type="' + (brokerState.showToken ? 'text' : 'password') + '" class="bk-inp" autocomplete="off" spellcheck="false" placeholder="DSM2026" value="' + bkEsc(brokerState.token) + '" oninput="onBrokerTokInput(this.value)" /></div>'
          + '<div class="bk-grid-2">'
          + '  <button class="bk-btn ' + (brokerState.mode === 'TEST' ? 'act-test' : '') + '" onclick="switchBrokerMode(\'TEST\',event)">🧪 टेस्ट मोड</button>'
          + '  <button class="bk-btn ' + (brokerState.mode === 'LIVE' ? 'act-live' : '') + '" onclick="switchBrokerMode(\'LIVE\',event)">🟢 असली LIVE</button>'
          + '</div>'
          + '<div class="bk-row"><div><span class="bk-row-t">🔄 2-Way ऑटो लाइव सिंक (3 सेकंड)</span><span class="bk-row-s">Delta अकाउंट बैलेंस, पोजीशन और हिस्ट्री अलग से दिखें</span></div>'
          + '  <button class="bk-tog ' + (brokerState.autoSync ? 'on' : '') + '" onclick="toggleBrokerFlag(\'autoSync\',event)">' + (brokerState.autoSync ? 'ON' : 'OFF') + '</button></div>'
          + '<div class="bk-row"><div><span class="bk-row-t">⚡ मैनुअल ऑर्डर → Delta India</span><span class="bk-row-s">चार्ट के + ऑर्डर, SL/TP और क्लोज़ सीधे Delta में जाएं</span></div>'
          + '  <button class="bk-tog ' + (brokerState.routeManual ? 'on' : '') + '" onclick="toggleBrokerFlag(\'routeManual\',event)">' + (brokerState.routeManual ? 'ON' : 'OFF') + '</button></div>'
          + '<div class="bk-grid-2">'
          + '  <button class="bk-btn green" onclick="connectDeltaBroker(event)">' + (brokerState.connected ? '↻ फिर से सिंक करें' : '🔗 ब्रोकर जोड़ें') + '</button>'
          + '  <button class="bk-btn red" onclick="disconnectDeltaBroker(event)">⏹ डिस्कनेक्ट</button>'
          + '</div>'
          + '<div style="font-size:9.5px;color:#FFE047;background:#050810;border:1px solid #2A354D;border-radius:7px;padding:6px 8px;line-height:1.45;">'
          + '✅ ऐप का ₹500 डेमो वॉलेट (WLT) और यह असली Delta Exchange India खाता (DELTA) 100% अलग हैं—दोनों के ऑर्डर और हिस्ट्री आपस में कभी नहीं मिलेंगे।'
          + '</div>'
          + (function() {
              var depInr = balUsd > 0 ? (balUsd * USD_INR) : 10000;
              var al = getDualPoolAllocation(depInr);
              return '<div style="margin-top:6px;padding:7px 8px;background:#040811;border:1px solid rgba(255,224,71,0.45);border-radius:8px;display:flex;flex-direction:column;gap:5px;">'
                + '<div style="display:flex;justify-content:space-between;font-size:9.6px;font-weight:900;color:#FFE047;">'
                + '  <span>⚖️ 50/50 रियल डिपॉज़िट नियम (BTC + ETH)</span>'
                + '  <span>' + (balUsd > 0 ? ('जमा ' + fmtInr(depInr)) : 'उदाहरण ₹10,000') + '</span>'
                + '</div>'
                + '<div class="bk-grid-2">'
                + '  <div class="bk-stat-box"><span class="bk-sk">50% ऑप्शन पूल (2% बेस)</span><span class="bk-sv up">' + fmtInr(al.optPoolInr) + '</span><span class="bk-sk">1 ट्रेड: ' + fmtInr(al.optBaseInr) + ' + कंपाउंडिंग</span></div>'
                + '  <div class="bk-stat-box"><span class="bk-sk">50% फ्यूचर्स पूल (10% · ' + al.futLev + 'x)</span><span class="bk-sv gold">' + fmtInr(al.futPoolInr) + '</span><span class="bk-sk">1 ट्रेड: ' + fmtInr(al.futBaseInr) + ' + 200/300% कंपाउंडिंग</span></div>'
                + '</div>'
                + '<div style="font-size:8.7px;color:#CBD5E1;line-height:1.38;">'
                + '• ऑप्शन: 2% बेस + कैलकुलेटर नियम 1/2 (&lt;$100 CE/PE · 5:30 PM गार्ड)<br>'
                + '• फ्यूचर्स: 10% बेस · 25x लीवरेज · 200%/300% लाभ पर 100% सुरक्षित, शेष कंपाउंडिंग में'
                + '</div>'
                + '</div>';
            })()
          + '</div>'
          + build3SplitPanelHtml('broker', balUsd > 0 ? (availUsd * USD_INR) : 10000, '33.33% × 3 कम्पाउंडिंग (रियल डेल्टा वॉलेट)')
          + buildContractSpecsSectionHtml('broker', balUsd > 0 ? (availUsd * USD_INR) : 10000, 'डेल्टा एक्सचेंज इंडिया कॉन्ट्रैक्ट नियम (रियल खाता)', false)
          + buildBrokerBothStratCardHtml();
      } else if (curTab === 'wallet') {
        if (!brokerState.connected) {
          html += '<div class="bk-card" style="border-color:#FFE047;">'
            + '<div class="bk-card-hd"><span>🔌 अभी VPS ब्रिज जुड़ा नहीं है</span><button class="bk-btn green" style="height:24px;padding:0 9px;font-size:9.5px;" onclick="setBrokerTab(\'setup\',event)">⚙ VPS जोड़ें</button></div>'
            + '<div style="font-size:10px;color:#E2E8F0;line-height:1.45;">जैसे ही आप VPS ब्रिज जोड़ेंगे, आपके असली Delta Exchange India खाते का लाइव बैलेंस, मार्जिन और खुली पोजीशन यहाँ अलग से दिखने लगेंगी।</div>'
            + '</div>';
        }
        html += '<div class="bk-card live-card">'
          + (function() {
            var syncTag = '';
            if (!brokerState.connected && brokerState.lastSyncTs > 0) {
              var dtS = new Date(brokerState.lastSyncTs);
              syncTag = ' · आखिरी सिंक ' + String(dtS.getHours()).padStart(2, '0') + ':' + String(dtS.getMinutes()).padStart(2, '0');
            }
            var wTit = isLive ? 'असली Delta India वॉलेट' : (brokerState.connected ? 'टेस्ट मोड मिरर वॉलेट' : ('असली Delta वॉलेट (संपर्क टूटा' + syncTag + ')'));
            return '<div class="bk-card-hd"><span>💼 ' + wTit + '</span><span style="color:#CBD5E1;font-family:monospace;font-size:9px;">IP: ' + bkEsc(brokerState.publicIp) + '</span></div>';
          })()
          + '<div class="bk-grid-2">'
          + '  <div class="bk-stat-box"><span class="bk-sk">कुल बैलेंस</span><span class="bk-sv">$' + balUsd.toFixed(2) + '</span><span class="bk-sk" style="color:#FFE047;">' + fmtInr(balUsd * USD_INR) + '</span></div>'
          + '  <div class="bk-stat-box"><span class="bk-sk">उपलब्ध मार्जिन</span><span class="bk-sv up">$' + availUsd.toFixed(2) + '</span><span class="bk-sk">' + fmtInr(availUsd * USD_INR) + '</span></div>'
          + '  <div class="bk-stat-box"><span class="bk-sk">ब्लॉक मार्जिन</span><span class="bk-sv gold">$' + blkUsd.toFixed(2) + '</span><span class="bk-sk">' + fmtInr(blkUsd * USD_INR) + '</span></div>'
          + '  <div class="bk-stat-box"><span class="bk-sk">लाइव UPNL (हर टिक)</span><span id="bkWalletUpnlUsd" class="bk-sv ' + (upnlUsd >= 0 ? 'up' : 'dn') + '">' + fmtSignedUsd(upnlUsd) + '</span><span id="bkWalletUpnlInr" class="bk-sk">' + fmtSignedInr(upnlUsd * USD_INR) + '</span></div>'
          + '</div>'
          + '</div>'
          + buildBrokerBothStratCardHtml();

        html += '<div class="bk-card">'
          + '<div class="bk-card-hd"><span>📊 रियल Delta खुली पोजीशन (' + brokerState.positions.length + ')</span>'
          + (brokerState.positions.length ? '<button class="bk-btn red" style="height:23px;padding:0 7px;font-size:9px;" onclick="brokerClosePosition(\'ALL\',event)">🚨 सभी बंद करें</button>' : '<span style="color:#94A3B8;font-size:9px;">कोई खुली पोजीशन नहीं</span>')
          + '</div>';

        if (!brokerState.positions.length) {
          html += '<div style="font-size:10px;color:#CBD5E1;text-align:center;padding:10px 4px;">Delta Exchange India या इस ऐप से असली ट्रेड लगते ही पोजीशन यहाँ लाइव दिखेगी।</div>';
        } else {
          for (var pi = 0; pi < brokerState.positions.length; pi++) {
            var p = brokerState.positions[pi];
            var isL = p.side === 'long';
            var pUsd = Number(p.unrealized_pnl_usd || 0);
            var isEd = brokerState.editingSym === p.symbol;
            var pIdSafe = String(p.symbol || '').replace(/[^A-Za-z0-9_-]/g, '_');
            html += '<div class="bk-pos-card ' + (isL ? 'long' : 'short') + '">'
              + '<div class="wl-row-between bk-pos-tap-hdr" title="चार्ट खोलने के लिए टैप करें" onclick="brokerJumpSym(\'' + bkEsc(p.symbol) + '\',event)">'
              + '  <div style="display:flex;align-items:center;gap:5px;">'
              + '    <span class="pos-side-tag ' + (isL ? 'long' : 'short') + '">' + (isL ? 'LONG ▲' : 'SHORT ▼') + '</span>'
              + '    <strong style="font-size:11.5px;color:#FFFFFF;text-decoration:underline;text-decoration-color:rgba(255,224,71,0.55);">' + bkEsc(p.symbol) + '</strong>'
              + '    <span class="wl-mini-pill">' + p.size + 'L · ' + (p.leverage || 1) + 'x</span>'
              + '  </div>'
              + '  <span id="bkPosPnl_' + pIdSafe + '" style="font-family:monospace;font-size:11.2px;font-weight:900;color:' + (pUsd >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedUsd(pUsd) + ' (' + fmtSignedInr(pUsd * USD_INR) + ')</span>'
              + '</div>'
              + '<div class="at-tgrid">'
              + '  <div><span class="at-tg-k">एंट्री</span><span class="at-tg-v">' + Number(p.entry_price || 0).toFixed(2) + '</span></div>'
              + '  <div><span class="at-tg-k">मार्क लाइव</span><span id="bkPosMark_' + pIdSafe + '" class="at-tg-v" style="color:#FFE047;">' + Number(p.mark_price || 0).toFixed(2) + '</span></div>'
              + '  <div><span class="at-tg-k" style="color:#FF4D6A;">SL</span><span class="at-tg-v" style="color:#FF4D6A;">' + (p.sl_price ? p.sl_price : '--') + '</span></div>'
              + '  <div><span class="at-tg-k" style="color:#00FFAA;">TP</span><span class="at-tg-v" style="color:#00FFAA;">' + (p.tp_price ? p.tp_price : '--') + '</span></div>'
              + '</div>'
              + (function() {
                  var bLiq = Number(p.liquidation_price || 0);
                  if (!bLiq && p.entry_price > 0 && String(p.symbol || '').indexOf('C-') !== 0 && String(p.symbol || '').indexOf('P-') !== 0) {
                    bLiq = calcIsolatedLiqPx(Number(p.entry_price), Number(p.leverage || 10), isL, p.symbol);
                  }
                  return bLiq > 0 ? '<div style="font-family:monospace;font-size:9.6px;font-weight:900;color:#FF9F1C;background:rgba(255,159,28,0.10);border:1px solid rgba(255,159,28,0.45);border-radius:6px;padding:3px 7px;display:flex;justify-content:space-between;"><span>⚡ रियल Liquidation Price</span><span>$' + Number(bLiq).toFixed(2) + '</span></div>' : '';
                })()
              + '<div class="bk-grid-3">'
              + '  <button class="bk-btn gold" style="height:26px;font-size:9.5px;" onclick="brokerJumpSym(\'' + bkEsc(p.symbol) + '\',event)">📈 चार्ट</button>'
              + '  <button class="bk-btn" style="height:26px;font-size:9.5px;" onclick="brokerToggleEditSlTp(\'' + bkEsc(p.symbol) + '\',event)">🛡 SL/TP</button>'
              + '  <button class="bk-btn red" style="height:26px;font-size:9.5px;" onclick="brokerClosePosition(\'' + bkEsc(p.symbol) + '\',event)">✕ काटें</button>'
              + '</div>';
            if (isEd) {
              html += '<div class="bk-sltp-edit">'
                + '  <input id="bkEditSl_' + bkEsc(p.symbol) + '" type="number" step="any" class="bk-inp" style="height:28px;font-size:10px;" placeholder="नया SL" value="' + (p.sl_price || '') + '" />'
                + '  <input id="bkEditTp_' + bkEsc(p.symbol) + '" type="number" step="any" class="bk-inp" style="height:28px;font-size:10px;" placeholder="नया TP" value="' + (p.tp_price || '') + '" />'
                + '  <button class="bk-btn green" style="height:28px;padding:0 8px;font-size:9.5px;" onclick="brokerSubmitSlTp(\'' + bkEsc(p.symbol) + '\',event)">✓ सेव</button>'
                + '</div>';
            }
            html += '</div>';
          }
        }
        html += '</div>';
      } else if (curTab === 'orders') {
        if (!brokerState.connected) {
          html += '<div class="bk-card" style="border-color:#FFE047;">'
            + '<div class="bk-card-hd"><span>🔌 VPS ब्रिज असंबद्ध है</span><button class="bk-btn green" style="height:24px;padding:0 9px;font-size:9.5px;" onclick="setBrokerTab(\'setup\',event)">⚙ VPS जोड़ें</button></div>'
            + '<div style="font-size:10px;color:#E2E8F0;">कनेक्ट होते ही Delta Exchange India के सभी खुले पेंडिंग ऑर्डर यहाँ अलग से दिखेंगे।</div>'
            + '</div>';
        }
        html += '<div class="bk-card">'
          + '<div class="bk-card-hd"><span>📋 रियल Delta पेंडिंग ऑर्डर (' + brokerState.orders.length + ')</span></div>';
        if (!brokerState.orders.length) {
          html += '<div style="font-size:10.5px;color:#94A3B8;text-align:center;padding:14px 6px;">अभी कोई खुला पेंडिंग ऑर्डर नहीं है।</div>';
        } else {
          for (var oi = 0; oi < brokerState.orders.length; oi++) {
            var o = brokerState.orders[oi];
            var oPx = o.limit_price || o.stop_price || 0;
            html += '<div class="bk-row">'
              + '<div><span class="bk-row-t">' + bkEsc(o.symbol) + ' · ' + String(o.side || '').toUpperCase() + ' ' + o.size + 'L</span>'
              + '<span class="bk-row-s">' + bkEsc(o.stop_order_type || o.order_type || 'LIMIT') + ' @ ' + oPx + '</span></div>'
              + '<button class="bk-btn red" style="height:24px;padding:0 8px;font-size:9.2px;" onclick="brokerCancelOrder(' + Number(o.id || 0) + ',' + Number(o.product_id || 0) + ',\'' + bkEsc(o.symbol) + '\',event)">✕ रद्द</button>'
              + '</div>';
          }
        }
        html += '</div>';
      } else if (curTab === 'history') {
        if (!brokerState.connected) {
          html += '<div class="bk-card" style="border-color:#FFE047;">'
            + '<div class="bk-card-hd"><span>🔌 VPS ब्रिज असंबद्ध है</span><button class="bk-btn green" style="height:24px;padding:0 9px;font-size:9.5px;" onclick="setBrokerTab(\'setup\',event)">⚙ VPS जोड़ें</button></div>'
            + '<div style="font-size:10px;color:#E2E8F0;">कनेक्ट होते ही Delta Exchange India की पूरी ऑर्डर हिस्ट्री यहाँ डेमो से अलग दिखेगी।</div>'
            + '</div>';
        }
        var hist = Array.isArray(brokerState.orderHistory) ? brokerState.orderHistory : [];
        html += '<div class="bk-card">'
          + '<div class="bk-card-hd"><span>📜 रियल Delta ऑर्डर हिस्ट्री (' + hist.length + ')</span><span style="font-size:9px;color:#00FFAA;">डेमो से 100% अलग</span></div>';
        if (!hist.length) {
          html += '<div style="font-size:10.5px;color:#94A3B8;text-align:center;padding:14px 6px;">अभी Delta Exchange India की कोई ऑर्डर हिस्ट्री नहीं मिली। ऑर्डर लगने के बाद सभी रियल ऑर्डर यहाँ अलग से दिखेंगे।</div>';
        } else {
          for (var hi = 0; hi < hist.length; hi++) {
            var h = hist[hi];
            var hBuy = String(h.side || '').toLowerCase() === 'buy';
            var hState = String(h.state || '').toUpperCase();
            var hPx = Number(h.price || 0);
            html += '<div class="bk-row" style="border-left:3px solid ' + (hBuy ? '#00FFAA' : '#FF3355') + ';">'
              + '<div style="min-width:0;">'
              + '  <span class="bk-row-t">' + bkEsc(h.symbol) + ' · <span style="color:' + (hBuy ? '#00FFAA' : '#FF4D6A') + ';">' + (hBuy ? 'BUY ▲' : 'SELL ▼') + '</span> ' + h.size + 'L</span>'
              + '  <span class="bk-row-s">' + bkEsc(h.order_type || 'ORDER') + ' @ ' + (hPx > 0 ? '$' + hPx.toFixed(2) : '--') + ' · ' + bkEsc(String(h.created_at || '').slice(0, 19).replace('T', ' ')) + '</span>'
              + '</div>'
              + '<span class="bk-pill ' + (hState === 'CLOSED' || hState === 'FILLED' ? 'live' : '') + '">' + bkEsc(hState || 'DONE') + '</span>'
              + '</div>';
          }
        }
        html += '</div>';
      }

      if (elBrokerBody.__v85LastHtml !== html) {
        var _bkSc = elBrokerBody.scrollTop || 0;
        elBrokerBody.__v85LastHtml = html;
        elBrokerBody.innerHTML = html;
        if (typeof window.v76AttachAllSpeakers === 'function') window.v76AttachAllSpeakers(elBrokerBody);
        if (_bkSc > 0) elBrokerBody.scrollTop = _bkSc;
      }
    }

    window.closeBrokerPanel = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      brokerOpen = false;
      if (elBrokerBackdrop) elBrokerBackdrop.classList.remove('open');
      syncBrokerChrome();
    };

    window.toggleBrokerFullscreen = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      brokerFull = !brokerFull;
      if (elBrokerPanel) elBrokerPanel.classList.toggle('fullscreen', brokerFull);
      if (elBkFullBtn) elBkFullBtn.textContent = brokerFull ? '⤡' : '⤢';
    };

    window.toggleBrokerPanel = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      brokerOpen = !brokerOpen;
      if (brokerOpen) {
        closeAllPopovers();
        if (typeof walletOpen !== 'undefined' && walletOpen) closeWalletModal();
        if (typeof optState !== 'undefined' && optState.open) closeOptionChain();
        if (typeof autoTradeOpen !== 'undefined' && autoTradeOpen) closeAutoTradePanel();
        if (typeof calcOpen !== 'undefined' && calcOpen) closeCalcPanel();
        if (typeof newsOpen !== 'undefined' && newsOpen) closeNewsPanel();
        closeDrawSettings();
        closeAutoStratPop();
        if (elBrokerPanel) {
          elBrokerPanel.classList.toggle('patti-closed', !pattiOpen);
          elBrokerPanel.classList.toggle('fullscreen', brokerFull);
        }
        if (elBrokerBackdrop) elBrokerBackdrop.classList.add('open');
        renderBrokerPanel();
        if (brokerState.connected) syncBrokerNow(false);
        if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
      } else {
        closeBrokerPanel();
      }
    };

    function boot() {
      function safeRun(tag, fn) {
        try { fn(); } catch (e) { if (window.__dsmLogErr) window.__dsmLogErr(tag, e && e.message ? e.message : String(e)); }
      }
      safeRun('लोगो', function() {
        var logoEl = document.getElementById('pattiLogoImg');
        if (logoEl) logoEl.src = DSM_SHIELD_LOGO_SRC;
        var splLogoEl = document.getElementById('splashLogoImg');
        if (splLogoEl && !splLogoEl.src) splLogoEl.src = DSM_SHIELD_LOGO_SRC;
        var tvBadgeImg = document.getElementById('tvBrandBadgeImg');
        if (tvBadgeImg) tvBadgeImg.src = DSM_SHIELD_LOGO_SRC;
        var showImg = document.getElementById('logoShowcaseImg');
        if (showImg) showImg.src = DSM_FULL_CREST_SRC;
      });

      safeRun('मेनू', function() { renderTfMenu(); renderSymMenu(); renderDrawMenu(); });
      safeRun('एचयूडी', function() { updateHudTop(); fetchTickersRest(); syncBrokerChrome(); if (typeof syncDsmBankHandle === 'function') syncDsmBankHandle(); if (typeof syncReplayBankHandleNow === 'function') syncReplayBankHandleNow(false); });
      if (brokerState.connected && brokerState.url) {
        startBrokerPolling();
        setTimeout(function() { syncBrokerNow(false); }, 900);
      }

      window.__dsmOnLwReady = function() {
        if (!lwChart && window.LightweightCharts && candles && candles.length) {
          safeRun('चार्ट-अपग्रेड', function() { applyCandles(candles.slice()); });
        }
      };
      var tries = 0;
      var wait = setInterval(function() {
        tries++;
        if (window.LightweightCharts || tries > 22) {
          clearInterval(wait);
          safeRun('चार्ट', function() { loadDeltaCandles(); });
          safeRun('वेबसॉकेट', function() { connectDeltaWS(); });
        }
      }, 100);

      setInterval(function() {
        if (!candles.length || replayState.active) return;
        var tfObj = getTfObj();
        var nowSec = Math.floor(Date.now() / 1000);
        var curStart = getBarStart(nowSec, tfObj);
        /* v40 FIX: ALWAYS check rawCandles timestamp & true live WS price — NEVER overwrite live price with a closed Renko brick! */
        var refArr = (rawCandles && rawCandles.length) ? rawCandles : candles;
        var refLast = refArr[refArr.length - 1];
        if (refLast && curStart > refLast.time) {
          var liveSymObj = getSymObj();
          var safeLivePx = (liveSymObj && isFinite(liveSymObj.price) && liveSymObj.price > 0) ? liveSymObj.price : refLast.close;
          pushLivePrice(currentSym, safeLivePx);
        } else {
          updateLiveOverlay();
        }
        for (var epi = 0; epi < extraPanes.length; epi++) {
          var ep2 = extraPanes[epi];
          if (ep2.candles.length) {
            runInExtraPane(ep2, function() { updateLiveOverlay(); });
          }
        }
      }, 250);

      startSyncLoop();
    }


    /* ==========================================================================================
       14-DAY REPLAY AUTO-BOT — EXACT DELTA EXCHANGE INDIA 100% CAPITAL + INTEGER LOT ENGINE
       - Strictly ₹500 starting fund per strategy (5 × ₹500 = ₹2,500)
       - 100% available capital deployed into REAL INTEGER LOTS (floor(availUsd / perLotTotalUsd))
       - Exact Delta India Formula (verified from user's screenshots):
           1 Lot = 0.001 BTC (BTCUSD) / 0.01 ETH (ETHUSD)
           Per Lot Funds Req = (Notional / Leverage) + (Notional × 0.05% × 1.18 × 2 legs)
           Isolated Liquidation Distance = max(0.4%, (100 / Leverage) - 0.25%) -> 3.75% at 25x!
       - Trailing Stop Loss (TSL) ON for all 5 strategies
       - Full 14-Day History on 1h (336), 30m (672), 15m (1,344), 5m (4,032) candles
       - Live Running Speed Control (1x live -> 2x..50x..5000x) updates candles & bots instantaneously
       ========================================================================================== */
    var elRplBotBackdrop = document.getElementById('rplBotBackdrop');
    var elRplBotPanel = document.getElementById('rplBotPanel');
    var elRbStatusPill = document.getElementById('rbStatusPill');
    var elRbBody = document.getElementById('rbBody');
    var elRplBotTogBtn = document.getElementById('rplBotTogBtn');
    var elRpl7dBtn = document.getElementById('rpl7dBtn');

    var RB_STRAT_META = [
      { id: 'dsmautosp', name: '⚡ DSMAUTOSP (रीप्ले फ्यूचर्स · 100% मार्जिन · 25x · 25% स्पाइक SL)', short: 'DSMAUTOSP', color: '#FFE047' }
    ];
    var RB_DAYS = 14;
    var RB_MAX_FUND_INR = 100000;
    var RB_TAKER_GST = 0.0005 * 1.18; /* 0.059% per leg (0.05% taker + 18% GST) */
    var RB_MAKER_GST = 0.0002 * 1.18; /* 0.0236% per leg (0.02% maker limit + 18% GST — 60% फीस बचत!) */
    var RB_FUNDING_8H = 0.0001;       /* 0.01% per 8-hour funding boundary (00:00 / 08:00 / 16:00 UTC) */
    var RB_TFS = [
      { id: '1h',  lbl: '1h',  days: 14, bars: 336,  sec: 3600 },
      { id: '30m', lbl: '30m', days: 14, bars: 672,  sec: 1800 },
      { id: '15m', lbl: '15m', days: 14, bars: 1344, sec: 900  },
      { id: '5m',  lbl: '5m',  days: 14, bars: 4032, sec: 300  }
    ];
    var RB_LEV_PRESETS = [5, 10, 25, 50, 100, 200];
    var RB_AUTO_LEV_LADDER = [25, 50, 100, 200];
    var RB_SPD_PRESETS = [1, 2, 5, 15, 30, 50, 250, 1000];

    var rplBot = {
      panelOpen: false,
      fullscreen: false,
      tab: 'live',          /* 'live' | 'matrix' | 'trades' */
      enabled: true,
      selectedTf: '5m',
      startFundInr: 500,    /* v47: दोनों बॉट को ₹500 - ₹500 अलग खाता · 100% पूरा उपयोग! */
      leverage: 25,         /* Default 25x Isolated (सेटिंग में बदल सकते हैं) */
      autoLevBoost: true,   /* v47: ₹500 खाते में 1+ लॉट सुनिश्चित करने हेतु ऑटो लीवरेज सपोर्ट */
      useCalcRules: false,  /* v47: पुराने 2%/10%/25% नियम हटाए — 100% फुल फंड उपयोग */
      optUnder100Mode: false,/* STRICT PURE FUTURES ONLY IN REPLAY */
      replayInstMode: 'futures', /* Strictly locked to Exact Delta Futures */
      rangeMode: '2025_1y', /* '2025_1y' (1 Jan-31 Dec 2025) | '2025_now' (1 Jan 2025-Today) | '14d' */
      stPureCloseLoop: true,/* v47: सुपरट्रेंड शुद्ध BUY↔SELL फ्लिप (SL = उल्टा सिग्नल) */
      stNoSlNoTsl: true,    /* v47: सुपरट्रेंड में कोई अलग SL/TSL नहीं — केवल उल्टा सिग्नल या LIQ */
      stFundPct: 100,       /* v47: 100% सक्रिय मार्जिन उपयोग की पूरी ताकत! */
      stepTslEnabled: false,/* v47: कोई स्टेप TSL या 1.5R ब्रेकईवन नहीं */
      stInstantExec: true,  /* v47: सुपरट्रेंड सिग्नल पर तुरंत एंट्री व रिवर्सल */
      stFlipReverse: true,  /* v47: सुपरट्रेंड उल्टा सिग्नल आते ही पुराना ट्रेड काटकर तुरंत नई एंट्री! */
      autoReloadLowFund: true, /* चारों मौके खत्म होकर खाता ज़ीरो होने पर ऑटो रीलोड व ज़ीरो गिनती */
      bankFirstReload: true,   /* पहले रीप्ले बैंक के जमा मुनाफे से रीलोड, बैंक खाली होने पर ही जेब से रीलोड! */
      freshChanceMode: true,   /* ताज़ा 33.33% मौका 1 व मौका 2 (अनंत जोड़ बंद · अधिकतम 50% बोनस सीमा) */
      chopFilterEnabled: false,/* वैकल्पिक साइडवेज़/चॉप सुरक्षा फ़िल्टर (1 टैप में ON/OFF तुलना करें!) */
      useMakerFee: false,      /* false = टेकर 0.05% · true = मेकर लिमिट 0.02% (+18% जीएसटी · 60% फीस बचत) */
      patternEntryMode: 'breakout', /* 'breakout' = पक्की ब्रेकआउट क्लोज़िंग | 'retest' = ब्रेकआउट के बाद रीटेस्ट कन्फर्म */
      userPausedBot: false,
      lastSt100Cache: null,
      bankAutoWithdraw: true,/* 200%+ Profit -> 1/3rd (100% of Trade Margin) Auto Withdraw to Replay Bank */
      bankOpen: false,
      bankTab: 'all',       /* 'all' | 'dsmautobot' | 'st1001' */
      bankLedger: [],       /* All replay bank withdrawal receipts (newest first) */
      bankLastUiMs: 0,
      bankUiTimer: null,
      rrTarget: 3.0,        /* 1:3 R:R target + active Trailing Stop Loss */
      trailingSl: true,
      loading: false,
      loadingMsg: '',
      fastRunning: false,
      total14dBars: 0,
      done14dBars: 0,
      startTimeSec: 0,
      lastBarTimeProcessed: 0,
      openByStrat: {},      /* stratId -> active Delta position */
      statsByStrat: {},     /* stratId -> isolated ₹500 wallet & stats */
      closedTrades: [],     /* newest first */
      matrixBusy: false,
      matrixProgress: 0,
      matrixStatus: '',
      matrixResults: null,
      cache14d: {}
    };

    /* Exact Delta Exchange India Integer Lot + Isolated Margin + Optional Auto-Leverage Boost Calculator */
    function rbActiveLegFeeRate() {
      return (rplBot && rplBot.useMakerFee) ? RB_MAKER_GST : RB_TAKER_GST;
    }

    /* Optional Sideways/Chop Market Filter (Kaufman Efficiency Ratio 14-bar + Range Width Check) */
    function rbIsChoppyMarket(bars, idx) {
      if (!bars || idx < 16) return false;
      var win = 14;
      var netMove = Math.abs(bars[idx].close - bars[idx - win].close);
      var pathSum = 0;
      var hiW = -Infinity, loW = Infinity;
      for (var k = idx - win + 1; k <= idx; k++) {
        pathSum += Math.abs(bars[k].close - bars[k - 1].close);
        if (bars[k].high > hiW) hiW = bars[k].high;
        if (bars[k].low < loW) loW = bars[k].low;
      }
      var er = pathSum > 0 ? (netMove / pathSum) : 0;
      var rngPct = bars[idx].close > 0 ? ((hiW - loW) / bars[idx].close) : 0;
      return (er < 0.24) || (rngPct < 0.011);
    }

    function rbCalcRealDeltaOrder(fundInr, entryPx, leverage, symObj, allowAutoBoost) {
      var lotSize = (symObj && symObj.contractSize) ? symObj.contractSize : 0.001;
      var baseLev = Math.max(1, Math.min(25, Number(leverage) || 25));
      var effLev = baseLev;
      allowAutoBoost = false;
      var boosted = false;
      var px = Math.max(0.01, Number(entryPx) || 47636.5);
      var availInr = Math.max(0, Number(fundInr) || 0);
      var availUsd = availInr / USD_INR;

      var perLotNotionalUsd = px * lotSize;
      var perLotFee2LegUsd = perLotNotionalUsd * rbActiveLegFeeRate() * 2;
      var perLotImUsd = perLotNotionalUsd / effLev;
      var perLotTotalUsd = perLotImUsd + perLotFee2LegUsd;
      var lots = perLotTotalUsd > 0 ? Math.floor(availUsd / perLotTotalUsd) : 0;

      /* Optional Auto-Leverage Boost: If fund < 1 lot at baseLev, step up ONLY to min Delta tier (up to 200x)
         so Liquidation Distance shrinks proportionally (25x->3.75%, 50x->1.75%, 100x->0.75%, 200x->0.40%)! */
      if (lots < 1 && allowAutoBoost && availUsd > 0) {
        for (var ti = 0; ti < RB_AUTO_LEV_LADDER.length; ti++) {
          var candLev = RB_AUTO_LEV_LADDER[ti];
          if (candLev <= baseLev) continue;
          var cIm = perLotNotionalUsd / candLev;
          var cTot = cIm + perLotFee2LegUsd;
          if (availUsd >= cTot) {
            effLev = candLev;
            perLotImUsd = cIm;
            perLotTotalUsd = cTot;
            lots = Math.floor(availUsd / cTot);
            boosted = true;
            break;
          }
        }
      }

      /* Official Delta Futures Margin Scaling (> $100,000 Position Size) */
      if (lots > 0 && typeof dsmCalcScaledMarginRates === 'function') {
        var scR = dsmCalcScaledMarginRates('futures', lots * perLotNotionalUsd);
        var effImR = Math.max(1 / effLev, scR.imRate);
        if (effImR > (1 / effLev) + 1e-7) {
          perLotImUsd = perLotNotionalUsd * effImR;
          perLotTotalUsd = perLotImUsd + perLotFee2LegUsd;
          lots = Math.floor(availUsd / perLotTotalUsd);
        }
      }
      var perLotTotalInr = perLotTotalUsd * USD_INR;
      var usedImUsd = lots * perLotImUsd;
      var usedFeeUsd = lots * perLotFee2LegUsd;
      var usedTotalUsd = lots * perLotTotalUsd;
      var usedTotalInr = usedTotalUsd * USD_INR;
      var remInr = Math.max(0, availInr - usedTotalInr);
      /* Exact Delta Isolated Liquidation Distance: 25x=3.75%, 50x=1.75%, 100x=0.75%, 200x=0.40% */
      var liqPct = Math.max(0.4, (100 / effLev) - 0.25) / 100;

      return {
        lots: lots,
        lotSize: lotSize,
        lev: effLev,
        baseLev: baseLev,
        boosted: boosted,
        perLotNotionalUsd: perLotNotionalUsd,
        perLotImUsd: perLotImUsd,
        perLotTotalUsd: perLotTotalUsd,
        perLotTotalInr: perLotTotalInr,
        usedImUsd: usedImUsd,
        usedImInr: usedImUsd * USD_INR,
        usedFeeUsd: usedFeeUsd,
        usedTotalUsd: usedTotalUsd,
        usedTotalInr: usedTotalInr,
        remInr: remInr,
        liqPct: liqPct
      };
    }

    function rbFreshStratStats(startFund) {
      var initF = Math.min(RB_MAX_FUND_INR, Math.max(100, Number(startFund) || RB_MAX_FUND_INR));
      var st = {};
      for (var i = 0; i < RB_STRAT_META.length; i++) {
        var id = RB_STRAT_META[i].id;
        st[id] = {
          id: id,
          startFund: initF,
          fund: initF,
          status: 'READY',        /* v47: ₹500 खाता · 100% सक्रिय */
          tslSaves: 0,
          liqHits: 0,
          maxLotsUsed: 0,
          trades: 0,
          wins: 0,
          losses: 0,
          pnlInr: 0,
          grossWin: 0,
          grossLoss: 0,
          feesInr: 0,
          fundingInr: 0,
          peakFund: initF,
          maxDd: 0,
          maxDdPct: 0,
          curDdPct: 0,
          consecLosses: 0,
          cooldownUntilIdx: -1,
          ddHalted: false,
          ddSkips: 0,
          compCarryInr: 0,
          compStreak: 0,
          bankLockedInr: 0,
          bankPendingInr: 0,
          bankWithdrawCount: 0,
          bankReloadedInr: 0,
          pocketReloadedInr: 0,
          compChance1Inr: 0,
          compChance2Inr: 0,
          activeChanceSlot: 0,
          zeroCount: 0,
          totalReloadedInr: 0,
          lastBarT: 0
        };
      }
      return st;
    }

    function rbResetSession(totalBars, startTimeSec) {
      rplBot.startFundInr = Math.min(RB_MAX_FUND_INR, Math.max(100, Number(rplBot.startFundInr) || 500));
      rplBot.openByStrat = {};
      rplBot.statsByStrat = rbFreshStratStats(rplBot.startFundInr);
      rplBot.closedTrades = [];
      rplBot.bankLedger = [];
      rplBot.lastBarTimeProcessed = 0;
      rplBot.total14dBars = totalBars || 0;
      rplBot.done14dBars = 0;
      rplBot.startTimeSec = startTimeSec || 0;
      if (typeof scheduleReplayBankUiSync === 'function') scheduleReplayBankUiSync(true);
    }
    rbResetSession(0, 0);

    /* ---------- 1-TAP COMPLETE WALLET + ALL TRADES RESET TO EXACT ₹500 × 5 (25x ISOLATED) ---------- */
    window.resetAllWalletAndTrades500 = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      Object.keys(drawingsBySym).forEach(function(k) {
        if (Array.isArray(drawingsBySym[k])) {
          drawingsBySym[k] = drawingsBySym[k].filter(function(d) {
            return d && d.type !== 'longpos' && d.type !== 'shortpos' && d.type !== 'limitorder';
          });
        }
      });
      activePosId = null;
      selectedId = null;
      if (elFloatBar) elFloatBar.classList.remove('open');
      saveDrawings();

      walletState.manualBalanceInr = 500.00;
      walletState.fnoBalanceInr = 500.00;
      walletState.spotBalanceInr = 0.00;
      walletState.feeVoucherInr = 0.00;
      walletState.voucherClaimed = false;
      walletState.realizedPnlInr = 0.00;
      walletState.manualRealizedPnlInr = 0.00;
      walletState.autoRealizedPnlInr = 0.00;
      walletState.trades = [];
      walletState.history = [
        { id: 'TXM' + Date.now(), type: 'deposit', title: '👤 मैनुअल वॉलेट रीसेट (₹500)', amountInr: 500.00, ts: Date.now(), meta: 'केवल आपके मैनुअल ट्रेड हेतु' },
        { id: 'TXA' + Date.now(), type: 'deposit', title: '🤖 ऑटो-बॉट वॉलेट रीसेट (₹500)', amountInr: 500.00, ts: Date.now(), meta: 'मर्ज एडवांस DSMAUTOBOT + ST(100,1)' }
      ];
      saveWalletState();

      posCfg.marginInr = 500;
      posCfg.leverage = 10;
      posCfg.strategy = 'both';
      try { window.__dsmLS.setItem('dsm_clean_poscfg_v1', JSON.stringify(posCfg)); } catch (e) {}
      var cfgMReset = document.getElementById('cfgMarginInr');
      var cfgLReset = document.getElementById('cfgLeverage');
      if (cfgMReset) cfgMReset.value = '500';
      if (cfgLReset) cfgLReset.value = '10';
      if (typeof onPosCfgChange === 'function') onPosCfgChange();

      if (typeof autoTrade !== 'undefined') {
        autoTrade.enabled = false;
        autoTrade.userExplicitStart = false;
        autoTrade.halted = false;
        autoTrade.use25PctCapital = false;
        autoTrade.marginInr = 500;
        autoTrade.leverage = 10;
        autoTrade.positions = [];
        autoTrade.closedHistory = [];
        autoTrade.dailyArchive = {};
        autoTrade.logs = [];
        autoTrade.tradesToday = 0;
        autoTrade.winsToday = 0;
        autoTrade.lossesToday = 0;
        autoTrade.consecLosses = 0;
        autoTrade.dailyPnlInr = 0;
        if (typeof saveAutoTradeState === 'function') saveAutoTradeState();
        if (typeof syncAutoTradeChrome === 'function') syncAutoTradeChrome();
      }

      rplBot.startFundInr = 500;
      rplBot.leverage = 25;
      rplBot.matrixResults = null;
      rbResetSession(rplBot.total14dBars, rplBot.startTimeSec);

      renderDrawings();
      updatePosDock();
      renderPendingLimitDocks();
      if (walletOpen) renderWalletPanel();
      if (rplBot.panelOpen) renderReplayBotPanel();
      syncReplayBotChrome();
      showSmartToast('🗑 वॉलेट व सभी ट्रेड रीसेट! पाँचों को ₹500-₹500 (100% कैपिटल · 25x)');
    };

    function rbMetaById(id) {
      for (var i = 0; i < RB_STRAT_META.length; i++) if (RB_STRAT_META[i].id === id) return RB_STRAT_META[i];
      return RB_STRAT_META[0];
    }

    function syncReplayBotPattiPos() {
      if (elRplBotPanel) elRplBotPanel.classList.toggle('patti-closed', !pattiOpen);
    }

    function syncReplayBotChrome() {
      if (elRplBotTogBtn) {
        elRplBotTogBtn.textContent = rplBot.enabled ? '🤖 बॉट: ON' : '🤖 बॉट: OFF';
        elRplBotTogBtn.classList.toggle('bot-live', !!rplBot.enabled);
      }
      if (elRbStatusPill) {
        if (rplBot.loading || rplBot.matrixBusy || rplBot.fastRunning) {
          elRbStatusPill.className = 'rb-pill';
          elRbStatusPill.textContent = 'चल रहा है...';
        } else if (rplBot.enabled) {
          elRbStatusPill.className = 'rb-pill';
          elRbStatusPill.textContent = '● ON · ' + currentTf + ' · ' + rplBot.leverage + 'x';
        } else {
          elRbStatusPill.className = 'rb-pill off';
          elRbStatusPill.textContent = 'बंद';
        }
      }
    }

    function onExitReplayBotCleanup() {
      rplBot.enabled = false;
      rplBot.fastRunning = false;
      closeReplayBotPanel();
      syncReplayBotChrome();
    }

    /* ---------- EXACT 14-DAY (+36 WARMUP) HISTORICAL CANDLE FETCHER ---------- */
    function buildOffline14DayBars(symObj, tfId) {
      var tfObj = TF_MAP[tfId] || TF_MAP['1h'];
      var stepSec = tfObj.sec || 3600;
      var daysBars = Math.round((RB_DAYS * 86400) / stepSec);
      var warmup = 36;
      var total = daysBars + warmup;
      var now = Math.floor(Date.now() / 1000);
      var t0 = Math.floor((now - stepSec * total) / stepSec) * stepSec;
      var arr = [];
      var p = (symObj && (symObj.price || symObj.seed)) ? (symObj.price || symObj.seed) : 47636.5;
      var volScale = Math.min(0.025, Math.sqrt(stepSec / 300) * 0.0028);
      var seed = (symObj.id === 'ETHUSD' ? 2317 : 1049) + stepSec + 14;
      function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
      var drift = 0;
      for (var i = 0; i < total; i++) {
        if (i % 18 === 0) drift = (rnd() - 0.49) * volScale * 0.85;
        var o = p;
        var delta = drift + (rnd() - 0.5) * volScale * 1.9;
        var cl = Math.max(10, o * (1 + delta));
        var hi = Math.max(o, cl) * (1 + rnd() * volScale * 0.65);
        var lo = Math.min(o, cl) * (1 - rnd() * volScale * 0.65);
        arr.push({
          time: t0 + i * stepSec,
          open: Number(o.toFixed(symObj.dec || 1)),
          high: Number(hi.toFixed(symObj.dec || 1)),
          low: Number(lo.toFixed(symObj.dec || 1)),
          close: Number(cl.toFixed(symObj.dec || 1)),
          volume: Math.round(500 + rnd() * 4200)
        });
        p = cl;
      }
      return arr;
    }

    async function fetchExact14DayCandles(symObj, tfId, forceRangeId) {
      var useRange = forceRangeId || rplBot.rangeMode || '2025_1y';
      return await dsmFetchDeltaHistoryRange(symObj, tfId, useRange, function(pct, msg) {
        rplBot.loadingMsg = pct + '% · ' + msg;
        if (rplBot.panelOpen && !rplBot.matrixBusy) renderReplayBotPanel();
      });
    }

    /* ---------- PURE 5-STRATEGY SIGNAL + SL/TP + REAL DELTA INTEGER LOT SETTLEMENT ---------- */

