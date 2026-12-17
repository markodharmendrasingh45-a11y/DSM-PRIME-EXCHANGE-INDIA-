/* DSM PRIME EXCHANGE INDIA v59 — MODULE: broker_pro.js */
'use strict';

/* ================= SINGLE-WINDOW AUTO-CLOSE MANAGER (PREVENTS OVERLAPPING WINDOWS) ================= */
    window.dsmCloseAllModalsExcept = function(keep) {
      try {
        if (keep !== 'popovers' && typeof closeAllPopovers === 'function') closeAllPopovers();
        if (typeof closeDrawSettings === 'function') closeDrawSettings();
        if (typeof closeAutoStratPop === 'function') closeAutoStratPop();
        if (keep !== 'wallet' && typeof walletOpen !== 'undefined' && walletOpen && typeof closeWalletModal === 'function') closeWalletModal();
        if (keep !== 'broker' && typeof brokerOpen !== 'undefined' && brokerOpen && typeof closeBrokerPanel === 'function') closeBrokerPanel();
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
      } catch (e) {}
    };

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
      if (typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept('logoshowcase');
      var imgEl = document.getElementById('logoShowcaseImg');
      if (imgEl && !imgEl.src) imgEl.src = DSM_FULL_CREST_SRC;
      window.setLogoModalTab('brand');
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
      }
    } catch (e) {}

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
          connected: brokerState.connected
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

    function brokerFetch(path, method, bodyObj) {
      var base = cleanBridgeBase(brokerState.url);
      if (!base) return Promise.reject(new Error('ब्रिज सर्वर लिंक खाली है'));
      var hdrs = { 'Content-Type': 'application/json' };
      if (brokerState.token) hdrs['X-Bridge-Token'] = brokerState.token;
      var opts = { method: method || 'GET', headers: hdrs, cache: 'no-store' };
      if (bodyObj !== undefined && bodyObj !== null) opts.body = JSON.stringify(bodyObj);
      return fetch(base + path, opts).then(function(r) {
        return r.json().catch(function() { return { ok: false, error: 'HTTP ' + r.status }; }).then(function(j) {
          if (!r.ok && j && j.ok !== false) j.ok = false;
          if (!r.ok && !j.error) j.error = 'HTTP ' + r.status;
          return j;
        });
      });
    }

    function startBrokerPolling() {
      stopBrokerPolling();
      if (!brokerState.connected || !brokerState.autoSync) return;
      brokerPollTimer = setInterval(function() {
        if (brokerState.connected && brokerState.autoSync) syncBrokerNow(false);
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
          brokerState.lastError = (j && j.error) ? String(j.error) : 'Delta एक्सचेंज से डेटा नहीं मिला';
          if (j && j.public_ip) brokerState.publicIp = j.public_ip;
          syncBrokerChrome();
          if (brokerOpen) renderBrokerPanel();
          if (showMsg) showSmartToast('⚠ ' + brokerState.lastError);
          return;
        }
        brokerState.connected = true;
        brokerState.connecting = false;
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
        if (j.public_ip && String(j.public_ip) !== '--') brokerState.publicIp = String(j.public_ip);
        else if (!brokerState.publicIp || brokerState.publicIp === '--') {
          var mIp = String(brokerState.url || '').match(/(\d+\.\d+\.\d+\.\d+)/);
          if (mIp) brokerState.publicIp = mIp[1];
        }
        if (j.vps_updater && typeof j.vps_updater === 'object') brokerState.vpsUpdater = j.vps_updater;
        if (j.dsmautosp_note) brokerState.lastBotNote = String(j.dsmautosp_note);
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
        if (brokerOpen) renderBrokerPanel();
        if (typeof renderDrawings === 'function') renderDrawings();
        if (showMsg) showSmartToast('✅ Delta India सिंक पूरा (' + brokerState.mode + ')');
      }).catch(function() {
        brokerState.connecting = false;
        brokerState.lastError = 'वीपीएस / ब्रिज सर्वर से संपर्क नहीं हुआ — लिंक और सर्वर स्थिति जांचें';
        syncBrokerChrome();
        if (brokerOpen) renderBrokerPanel();
        if (showMsg) showSmartToast('⚠ ब्रिज सर्वर ऑफ़लाइन है');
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

        if (p.sl_price && isFinite(p.sl_price)) {
          var sly = priceToY(p.sl_price);
          if (sly !== null) {
            ctx.strokeStyle = '#FF3355'; ctx.lineWidth = 1.3; ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(0, sly); ctx.lineTo(b.plotW, sly); ctx.stroke();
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
        ctx.fillStyle = '#000000';
        ctx.fillRect(10, by, tw, 16);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.3;
        ctx.strokeRect(10, by, tw, 16);
        ctx.fillStyle = col;
        ctx.fillText(tag, 16, by + 11.5);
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
          + '<div class="bk-card-hd"><span>💼 ' + (isLive ? 'असली Delta India वॉलेट' : (brokerState.connected ? 'टेस्ट मोड मिरर वॉलेट' : 'रियल Delta वॉलेट (असंबद्ध)')) + '</span><span style="color:#CBD5E1;font-family:monospace;font-size:9px;">IP: ' + bkEsc(brokerState.publicIp) + '</span></div>'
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

      elBrokerBody.innerHTML = html;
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

    /* ================= v47 DSM AI TRENDLINE BREAKOUT & PRE-MEASURED TARGET/SL ENGINE =================
       - Connects last 2 confirmed Swing Highs -> Extended Upper Resistance Trendline
       - Connects last 2 confirmed Swing Lows  -> Extended Lower Support Trendline
       - Pre-measures BOTH sides' Target (measured swing height) & Stop Loss BEFORE breakout
       - On confirmed breakout of either line -> fires Long or Short with exact measured TP & SL!
       - Stores live geometry in `dsmAiTrendlineState` so Chart Canvas draws both trendlines + pre-measured TP/SL! */
    var dsmAiTrendlineState = {
      symId: '',
      barTime: 0,
      upper: null,   /* { i1, t1, p1, i2, t2, p2, slope, curY, prevY } */
      lower: null,   /* { i1, t1, p1, i2, t2, p2, slope, curY, prevY } */
      swingH: 0,
      longPlan: null,  /* { entry, tp, sl } */
      shortPlan: null, /* { entry, tp, sl } */
      breakout: null   /* { side, entry, tp, sl, levelKey, reason } */
    };

    function dsmAiBuildTrendlinePlan(bars, idx, symId, saveForChart) {
      if (!bars || idx < 6 || idx >= bars.length) return null;
      var sObj = SYMBOLS[symId] || SYMBOLS.BTCUSD;
      var dec = sObj.dec || 1;
      var buf = sObj.slBuf || 10;
      var c = bars[idx];
      var p1 = bars[idx - 1];
      if (!c || !p1 || !isFinite(c.close) || c.close <= 0) return null;

      var isRnk = !!c.isRenko;
      var startI = Math.max(1, idx - 80);
      var endI = idx - 1;
      var highs = [];
      var lows = [];

      if (isRnk) {
        /* DEDICATED RENKO BODY-REVERSAL PIVOTS (100% Wick-Immune — Exact Body Corners!)
           - Swing High = Last GREEN brick right before a RED reversal brick -> exact body top `max(open, close)`
           - Swing Low  = Last RED brick right before a GREEN reversal brick -> exact body bottom `min(open, close)` */
        for (var i = startI; i <= endI; i++) {
          var b = bars[i];
          var nxt = bars[i + 1];
          if (!b || !nxt || b.isLiveForming || nxt.isLiveForming) continue;
          var bG = b.close > b.open;
          var bR = b.close < b.open;
          var nG = nxt.close > nxt.open;
          var nR = nxt.close < nxt.open;
          if (bG && nR) {
            highs.push({ i: i, t: b.time, p: Math.max(b.open, b.close) });
          } else if (bR && nG) {
            lows.push({ i: i, t: b.time, p: Math.min(b.open, b.close) });
          }
        }
      } else {
        /* Standard Candlestick 2-Bar Swing Pivots */
        for (var j = Math.max(2, startI); j <= idx - 2; j++) {
          var bc = bars[j];
          if (!bc) continue;
          if (bc.high >= bars[j - 1].high && bc.high >= bars[j - 2].high && bc.high >= bars[j + 1].high && bc.high >= bars[j + 2].high) {
            if (!highs.length || (j - highs[highs.length - 1].i) >= 3) highs.push({ i: j, t: bc.time, p: bc.high });
            else if (bc.high > highs[highs.length - 1].p) highs[highs.length - 1] = { i: j, t: bc.time, p: bc.high };
          }
          if (bc.low <= bars[j - 1].low && bc.low <= bars[j - 2].low && bc.low <= bars[j + 1].low && bc.low <= bars[j + 2].low) {
            if (!lows.length || (j - lows[lows.length - 1].i) >= 3) lows.push({ i: j, t: bc.time, p: bc.low });
            else if (bc.low < lows[lows.length - 1].p) lows[lows.length - 1] = { i: j, t: bc.time, p: bc.low };
          }
        }
      }

      /* Build Clean Upper Resistance Trendline (prefer last 2 descending/flat swing highs; fallback to last 2) */
      var upper = null;
      if (highs.length >= 2) {
        var uh2 = highs[highs.length - 1];
        var uh1 = highs[highs.length - 2];
        for (var hk = highs.length - 2; hk >= Math.max(0, highs.length - 5); hk--) {
          if (uh2.p <= highs[hk].p * 1.004 && (uh2.i - highs[hk].i) >= 2) {
            uh1 = highs[hk];
            break;
          }
        }
        var spH = uh2.i - uh1.i;
        if (spH >= 2 && (idx - uh2.i) <= 45) {
          var slH = (uh2.p - uh1.p) / spH;
          upper = {
            i1: uh1.i, t1: uh1.t, p1: uh1.p,
            i2: uh2.i, t2: uh2.t, p2: uh2.p,
            slope: slH,
            curY: uh2.p + slH * (idx - uh2.i),
            prevY: uh2.p + slH * (idx - 1 - uh2.i)
          };
        }
      }

      /* Build Clean Lower Support Trendline (prefer last 2 ascending/flat swing lows; fallback to last 2) */
      var lower = null;
      if (lows.length >= 2) {
        var ll2 = lows[lows.length - 1];
        var ll1 = lows[lows.length - 2];
        for (var lk = lows.length - 2; lk >= Math.max(0, lows.length - 5); lk--) {
          if (ll2.p >= lows[lk].p * 0.996 && (ll2.i - lows[lk].i) >= 2) {
            ll1 = lows[lk];
            break;
          }
        }
        var spL = ll2.i - ll1.i;
        if (spL >= 2 && (idx - ll2.i) <= 45) {
          var slL = (ll2.p - ll1.p) / spL;
          lower = {
            i1: ll1.i, t1: ll1.t, p1: ll1.p,
            i2: ll2.i, t2: ll2.t, p2: ll2.p,
            slope: slL,
            curY: ll2.p + slL * (idx - ll2.i),
            prevY: ll2.p + slL * (idx - 1 - ll2.i)
          };
        }
      }

      if (!upper && !lower) return null;

      /* Pre-Measure Swing Height (Distance between Upper & Lower Trendlines -> Exact Measured Target!) */
      var minH = Math.max(buf * 2.5, c.close * 0.006);
      var maxH = c.close * 0.065;
      var rawH = 0;
      if (upper && lower) {
        rawH = Math.abs(Math.max(upper.p1, upper.p2) - Math.min(lower.p1, lower.p2));
      } else {
        var wHi = -Infinity, wLo = Infinity;
        for (var k = Math.max(0, idx - 24); k <= idx; k++) {
          var bHi = isRnk ? Math.max(bars[k].open, bars[k].close) : bars[k].high;
          var bLo = isRnk ? Math.min(bars[k].open, bars[k].close) : bars[k].low;
          if (bHi > wHi) wHi = bHi;
          if (bLo < wLo) wLo = bLo;
        }
        rawH = wHi - wLo;
      }
      var swingH = Math.max(minH, Math.min(maxH, rawH));

      /* Pre-Measure BOTH Sides (TP & SL) BEFORE Breakout! */
      var cBodyLo = isRnk ? Math.min(c.open, c.close) : c.low;
      var cBodyHi = isRnk ? Math.max(c.open, c.close) : c.high;
      var p1BodyLo = isRnk ? Math.min(p1.open, p1.close) : p1.low;
      var p1BodyHi = isRnk ? Math.max(p1.open, p1.close) : p1.high;

      var longPlan = null;
      if (upper && isFinite(upper.curY) && upper.curY > 0) {
        var lEnt = Number(upper.curY.toFixed(dec));
        var lSlBase = lower ? Math.min(lower.curY, cBodyLo, p1BodyLo) : Math.min(cBodyLo, p1BodyLo);
        var lRisk = Math.max(buf * 1.5, Math.min(swingH * 0.65, Math.abs(lEnt - lSlBase) + buf * 0.4));
        longPlan = {
          entry: lEnt,
          tp: Number((lEnt + swingH).toFixed(dec)),
          sl: Number(Math.max(0.1, lEnt - lRisk).toFixed(dec)),
          risk: lRisk
        };
      }

      var shortPlan = null;
      if (lower && isFinite(lower.curY) && lower.curY > 0) {
        var sEnt = Number(lower.curY.toFixed(dec));
        var sSlBase = upper ? Math.max(upper.curY, cBodyHi, p1BodyHi) : Math.max(cBodyHi, p1BodyHi);
        var sRisk = Math.max(buf * 1.5, Math.min(swingH * 0.65, Math.abs(sSlBase - sEnt) + buf * 0.4));
        shortPlan = {
          entry: sEnt,
          tp: Number(Math.max(0.1, sEnt - swingH).toFixed(dec)),
          sl: Number((sEnt + sRisk).toFixed(dec)),
          risk: sRisk
        };
      }

      /* Detect Confirmed Breakout on Closed Brick */
      var breakout = null;
      if (upper && longPlan && c.close > c.open && c.close > upper.curY && p1.close <= upper.prevY) {
        var entL = Number(c.close.toFixed(dec));
        var slL2 = Number(Math.min(longPlan.sl, Math.min(cBodyLo, p1BodyLo) - buf * 0.3).toFixed(dec));
        var tpL2 = Number((entL + swingH).toFixed(dec));
        breakout = {
          stratId: 'dsmautobot',
          side: 'long',
          isStFlip: false,
          pureStLoop: false,
          entry: entL,
          exactSl: slL2,
          exactTp: tpL2,
          levelKey: Math.round(upper.curY),
          reason: '📐 डीएसएम एआई · ऊपरी ट्रेंडलाइन ब्रेकआउट LONG · नापा TP ' + tpL2 + ' · SL ' + slL2
        };
      } else if (lower && shortPlan && c.close < c.open && c.close < lower.curY && p1.close >= lower.prevY) {
        var entS = Number(c.close.toFixed(dec));
        var slS2 = Number(Math.max(shortPlan.sl, Math.max(cBodyHi, p1BodyHi) + buf * 0.3).toFixed(dec));
        var tpS2 = Number(Math.max(0.1, entS - swingH).toFixed(dec));
        breakout = {
          stratId: 'dsmautobot',
          side: 'short',
          isStFlip: false,
          pureStLoop: false,
          entry: entS,
          exactSl: slS2,
          exactTp: tpS2,
          levelKey: Math.round(lower.curY),
          reason: '📐 डीएसएम एआई · निचली ट्रेंडलाइन ब्रेकडाउन SHORT · नापा TP ' + tpS2 + ' · SL ' + slS2
        };
      }

      var plan = {
        symId: symId,
        barTime: c.time,
        upper: upper,
        lower: lower,
        swingH: swingH,
        longPlan: longPlan,
        shortPlan: shortPlan,
        breakout: breakout
      };
      if (saveForChart) dsmAiTrendlineState = plan;
      return plan;
    }


    /* ================= v49 SMART TRENDLINE (SUPPORT / RESISTANCE / INTERSECTION PATTERN) + MEASURE TOOLS + TOP DOCK TOGGLE ================= */
    var topDockVisible = true;
    try {
      var savedTopVis = window.__dsmLS.getItem('dsm_top_dock_vis_v49');
      if (savedTopVis === '0') topDockVisible = false;
    } catch (e) {}

    function applyTopDockVisibility() {
      var wrap = document.getElementById('dsmTopDockWrap');
      var btn = document.getElementById('dsmTopVisBtn');
      if (wrap) wrap.classList.toggle('hidden-dock', !topDockVisible);
      if (btn) {
        btn.classList.toggle('active', topDockVisible);
        btn.textContent = topDockVisible ? '👁' : '👁‍🗨';
        btn.title = topDockVisible ? 'ऊपर की तीनों पट्टियों को छुपाएँ (पारदर्शी)' : 'ऊपर की तीनों पट्टियों को दिखाएँ';
      }
    }

    window.toggleTopDockVisibility = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      topDockVisible = !topDockVisible;
      try { window.__dsmLS.setItem('dsm_top_dock_vis_v49', topDockVisible ? '1' : '0'); } catch (e) {}
      applyTopDockVisibility();
      showSmartToast(topDockVisible ? '👁 ऊपर की पट्टियां दिख रही हैं' : '👁‍🗨 ऊपर की पट्टियां छुपाई गईं');
    };
    setTimeout(applyTopDockVisibility, 120);

    function dsmFindSnapLowHighNear(sx, sy, preferSide) {
      if (!candles || !candles.length) return null;
      var tRaw = xToTime(sx);
      var lgFloat = timeToLogical(tRaw);
      var centerIdx = Math.round(lgFloat);
      var bestIdx = -1, bestHorz = Infinity;
      for (var k = centerIdx - 2; k <= centerIdx + 2; k++) {
        if (k < 0 || k >= candles.length) continue;
        var cxTry = timeToX(candles[k].time);
        if (cxTry === null) continue;
        var hd = Math.abs(cxTry - sx);
        if (hd < bestHorz) { bestHorz = hd; bestIdx = k; }
      }
      if (bestIdx >= 0 && bestHorz <= 48) {
        var c = candles[bestIdx];
        var cx = timeToX(c.time);
        var yH = priceToY(c.high);
        var yL = priceToY(c.low);
        if (cx !== null && yH !== null && yL !== null) {
          var dH = Math.abs(sy - yH);
          var dL = Math.abs(sy - yL);
          if (preferSide === 'high' && dH <= 110) return { x: cx, y: yH, t: c.time, p: c.high, kind: 'HIGH' };
          if (preferSide === 'low'  && dL <= 110) return { x: cx, y: yL, t: c.time, p: c.low,  kind: 'LOW'  };
          if (dL <= dH && dL <= 110) return { x: cx, y: yL, t: c.time, p: c.low,  kind: 'LOW'  };
          if (dH <= 110) return { x: cx, y: yH, t: c.time, p: c.high, kind: 'HIGH' };
        }
      }
      return null;
    }

    function dsmClassifyTrendline(pA, pB) {
      if (!pA || !pB) return { kind: 'support', color: '#00FFAA', label: 'सपोर्ट' };
      /* Sort left-to-right by time so slope is always consistent */
      var leftP = (pA.t <= pB.t) ? pA : pB;
      var rightP = (pA.t <= pB.t) ? pB : pA;

      /* Check candle position: is the line drawn ABOVE candles (Resistance) or BELOW candles (Support)? */
      var aboveVotes = 0, belowVotes = 0;
      if (candles && candles.length >= 2) {
        var idx1 = dsmFindNearestCandleIdxByTime(leftP.t);
        var idx2 = dsmFindNearestCandleIdxByTime(rightP.t);
        if (idx1 >= 0 && candles[idx1]) {
          var c1 = candles[idx1];
          var mid1 = (c1.high + c1.low) * 0.5;
          if (leftP.p >= mid1) aboveVotes++; else belowVotes++;
        }
        if (idx2 >= 0 && candles[idx2]) {
          var c2 = candles[idx2];
          var mid2 = (c2.high + c2.low) * 0.5;
          if (rightP.p >= mid2) aboveVotes++; else belowVotes++;
        }
      }

      /* Rule 1: Both points ABOVE candles -> ALWAYS RED RESISTANCE (even if flat or slightly rising!) */
      if (aboveVotes >= 2) {
        return { kind: 'resistance', color: '#FF3355', label: 'रेजिस्टेंस' };
      }
      /* Rule 2: Both points BELOW candles -> ALWAYS GREEN SUPPORT (even if flat or slightly falling!) */
      if (belowVotes >= 2) {
        return { kind: 'support', color: '#00FFAA', label: 'सपोर्ट' };
      }
      /* Rule 3: Mixed / open space -> decide cleanly by left-to-right slope */
      var dy = rightP.p - leftP.p;
      if (dy < 0) {
        return { kind: 'resistance', color: '#FF3355', label: 'रेजिस्टेंस' };
      }
      return { kind: 'support', color: '#00FFAA', label: 'सपोर्ट' };
    }

    function dsmFindNearestCandleIdxByTime(tSec) {
      if (!candles || !candles.length) return -1;
      var best = 0, bestD = Infinity;
      for (var i = 0; i < candles.length; i++) {
        var d = Math.abs(candles[i].time - tSec);
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    }

    var v60MeasSlPreset = { btc: 200, eth: 50 };
    try {
      var _svSl = JSON.parse(window.__dsmLS.getItem('dsm_v60_meas_sl_v1') || 'null');
      if (_svSl && typeof _svSl === 'object') {
        if (_svSl.btc === 200 || _svSl.btc === 400) v60MeasSlPreset.btc = _svSl.btc;
        if (_svSl.eth === 40 || _svSl.eth === 50 || _svSl.eth === 60) v60MeasSlPreset.eth = _svSl.eth;
      }
    } catch (e) {}

    window.v60CycleMeasureSlPreset = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var isEth = (String(currentSym || '').indexOf('ETH') !== -1);
      if (isEth) {
        v60MeasSlPreset.eth = (v60MeasSlPreset.eth === 40) ? 50 : (v60MeasSlPreset.eth === 50 ? 60 : 40);
      } else {
        v60MeasSlPreset.btc = (v60MeasSlPreset.btc === 200) ? 400 : 200;
      }
      try { window.__dsmLS.setItem('dsm_v60_meas_sl_v1', JSON.stringify(v60MeasSlPreset)); } catch (e) {}
      var lbl = document.getElementById('v60MeasSlLbl');
      if (lbl) lbl.textContent = v60MeasSlPreset.btc + '/' + v60MeasSlPreset.eth;
      showSmartToast('📏 नाप SL: बीटीसी ' + v60MeasSlPreset.btc + ' पॉइंट · ईटीएच ' + v60MeasSlPreset.eth + ' पॉइंट');
    };

    function dsmComputeAutoMeasureSl(isLong, candleIdx, entryPx) {
      var prevIdx = Math.max(0, candleIdx - 1);
      var prevB = (candles && candles[prevIdx]) ? candles[prevIdx] : null;
      var dec = getSymObj().dec || 1;
      var isEth = (String(currentSym || '').indexOf('ETH') !== -1);
      var slOffset = isEth ? (v60MeasSlPreset.eth || 50) : (v60MeasSlPreset.btc || 200);
      if (prevB) {
        if (isLong) return Number(Math.max(0.1, prevB.low - slOffset).toFixed(dec));
        return Number((prevB.high + slOffset).toFixed(dec));
      }
      return Number((isLong ? Math.max(0.1, entryPx - slOffset) : (entryPx + slOffset)).toFixed(dec));
    }

    function createManualMeasurePosition(toolId, pt) {
      var isLong = (toolId === 'mlong');
      var dec = getSymObj().dec || 1;
      var cIdx = dsmFindNearestCandleIdxByTime(pt.t);
      var cBar = (cIdx >= 0 && candles[cIdx]) ? candles[cIdx] : null;
      var entPx = cBar ? Number(cBar.close.toFixed(dec)) : Number(pt.p.toFixed(dec));
      var entTime = cBar ? cBar.time : pt.t;
      var slPx = dsmComputeAutoMeasureSl(isLong, cIdx >= 0 ? cIdx : 0, entPx);
      var riskPts = Math.max(1, Math.abs(entPx - slPx));
      var tpDist = Math.max(200, Math.min(400, riskPts * 2.0));
      var tpPx = Number((isLong ? (entPx + tpDist) : Math.max(0.1, entPx - tpDist)).toFixed(dec));

      var newM = {
        id: 'M' + Date.now() + Math.floor(Math.random() * 999),
        type: toolId,
        pts: [
          { t: entTime, p: entPx },
          { t: entTime, p: slPx },
          { t: entTime, p: tpPx }
        ],
        spanBars: 24,
        color: isLong ? '#00FFAA' : '#FF3355',
        width: 2,
        style: 'solid',
        opacity: 1,
        locked: false,
        slCustom: false,
        tpCustom: false
      };
      getDrawings().push(newM);
      saveDrawings();
      return newM;
    }

    function dsmAnalyzeInsideTrendlines(l1, l2) {
      if (!candles || candles.length < 4 || !l1 || !l2 || !l1.d || !l2.d) return null;
      var tStart = Math.min(l1.d.pts[0].t, l2.d.pts[0].t);
      var iStart = dsmFindNearestCandleIdxByTime(tStart);
      if (iStart < 0) iStart = Math.max(0, candles.length - 30);

      function linePriceAt(dObj, tVal) {
        var a = dObj.pts[0], b2 = dObj.pts[1];
        if (!a || !b2 || b2.t === a.t) return a ? a.p : 0;
        return a.p + ((b2.p - a.p) / (b2.t - a.t)) * (tVal - a.t);
      }

      var total = 0, greens = 0, reds = 0;
      var firstGap = null, lastGap = null;
      for (var i = iStart; i < candles.length; i++) {
        var c = candles[i];
        if (!c) continue;
        var p1 = linePriceAt(l1.d, c.time);
        var p2 = linePriceAt(l2.d, c.time);
        var hiL = Math.max(p1, p2);
        var loL = Math.min(p1, p2);
        var gap = hiL - loL;
        if (firstGap === null) firstGap = gap;
        lastGap = gap;
        /* Count candles whose body/mid sits inside the two trendlines */
        var midC = (c.open + c.close) * 0.5;
        if (midC <= hiL * 1.002 && midC >= loL * 0.998) {
          total++;
          if (c.close >= c.open) greens++;
          else reds++;
        }
      }
      var pressure = (greens > reds) ? 'खरीदार हावी' : (reds > greens ? 'विक्रेता हावी' : 'बराबर दबाव');
      var squeeze = (firstGap !== null && lastGap !== null && lastGap < firstGap * 0.85) ? 'सिमटाव (ब्रेकआउट तैयारी)' : 'खुली चाल';
      return { total: total, greens: greens, reds: reds, pressure: pressure, squeeze: squeeze };
    }

    function dsmDetectTrendlineIntersectionPattern(linesList, b) {
      if (!linesList || linesList.length < 2) return null;
      var supLine = null, resLine = null;
      for (var i = 0; i < linesList.length; i++) {
        var it = linesList[i];
        if (!it.s1 || !it.s2) continue;
        if (it.meta.kind === 'support' && !supLine) supLine = it;
        else if (it.meta.kind === 'resistance' && !resLine) resLine = it;
      }
      var l1 = resLine || linesList[linesList.length - 2];
      var l2 = supLine || linesList[linesList.length - 1];
      if (!l1 || !l2 || !l1.s1 || !l1.s2 || !l2.s1 || !l2.s2) return null;

      var inside = dsmAnalyzeInsideTrendlines(l1, l2);
      var x1 = l1.s1.x, y1 = l1.s1.y, x2 = l1.s2.x, y2 = l1.s2.y;
      var x3 = l2.s1.x, y3 = l2.s1.y, x4 = l2.s2.x, y4 = l2.s2.y;
      var denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);

      var s1Slope = (x2 - x1) !== 0 ? ((y2 - y1) / (x2 - x1)) : 0;
      var s2Slope = (x4 - x3) !== 0 ? ((y4 - y3) / (x4 - x3)) : 0;
      if (Math.abs(denom) < 1e-4 || Math.abs(s1Slope - s2Slope) < 0.035) {
        return {
          x: Math.min(b.plotW - 150, Math.max(14, (Math.max(x2, x4) + b.plotW) * 0.45)),
          y: Math.min(b.plotH - 44, Math.max(26, (Math.min(y2, y4) + Math.max(y2, y4)) * 0.5)),
          patternName: 'पैरालल चैनल',
          inside: inside
        };
      }

      var ix = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / denom;
      var iy = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / denom;

      var minStartX = Math.min(x1, x3);
      if (!isFinite(ix) || !isFinite(iy) || ix < minStartX - 10 || ix > b.plotW + 260) return null;

      var resFalling = (y2 - y1) > 0.04 * Math.max(1, Math.abs(x2 - x1));
      var supRising  = (y4 - y3) < -0.04 * Math.max(1, Math.abs(x4 - x3));
      var resFlat    = Math.abs(y2 - y1) <= 0.04 * Math.max(1, Math.abs(x2 - x1));
      var supFlat    = Math.abs(y4 - y3) <= 0.04 * Math.max(1, Math.abs(x4 - x3));

      var patName = 'ट्रेंडलाइन मीटिंग पैटर्न';
      if (resFalling && supRising) patName = 'सिमेट्रिकल ट्रायंगल';
      else if (resFlat && supRising) patName = 'असेंडिंग ट्रायंगल';
      else if (resFalling && supFlat) patName = 'डिसेंडिंग ट्रायंगल';
      else if (!resFalling && !resFlat && supRising) patName = 'राइजिंग वेज';
      else if (resFalling && !supRising && !supFlat) patName = 'फॉलिंग वेज';

      return {
        x: Math.max(10, Math.min(b.plotW - 180, ix)),
        y: Math.max(26, Math.min(b.plotH - 44, iy)),
        patternName: patName,
        inside: inside
      };
    }

    /* ================= INTERACTIVE FREE DRAG ENGINE FOR MANUAL MEASURE LONG/SHORT (NEVER STUCK!) ================= */
    var measDrag = { active: false, d: null, part: null, origSpan: 24, startX: 0 };

    function getMeasureBoxRect(d, b) {
      if (!d || (d.type !== 'mlong' && d.type !== 'mshort') || !d.pts || !d.pts.length) return null;
      var isML = (d.type === 'mlong');
      var entP = Number(d.pts[0].p);
      var slP  = (d.pts[1] && isFinite(d.pts[1].p)) ? Number(d.pts[1].p) : (isML ? entP - 200 : entP + 200);
      var tpP  = (d.pts[2] && isFinite(d.pts[2].p)) ? Number(d.pts[2].p) : (isML ? entP + 300 : Math.max(0.1, entP - 300));
      var xL = timeToX(d.pts[0].t);
      if (xL === null) xL = Math.max(14, b.plotW * 0.42);
      var xR = Math.min(b.plotW - 8, Math.max(xL + 84, xL + (d.spanBars || 24) * 8));
      var yE = priceToY(entP);
      var yT = priceToY(tpP);
      var yS = priceToY(slP);
      if (yE === null || yT === null || yS === null) return null;
      return { xL: xL, xR: xR, yE: yE, yT: yT, yS: yS, entP: entP, slP: slP, tpP: tpP, isML: isML };
    }

    function hitTestMeasureHandle(px, py) {
      var b = getPlotBounds();
      var list = getDrawings();
      for (var i = list.length - 1; i >= 0; i--) {
        var d = list[i];
        if (!d || (d.type !== 'mlong' && d.type !== 'mshort') || d.locked) continue;
        var r = getMeasureBoxRect(d, b);
        if (!r) continue;
        if (px < r.xL - 16 || px > r.xR + 18) continue;
        /* Priority: TP handle, SL handle, Right-edge width handle, Entry/Move handle */
        if (Math.abs(py - r.yT) <= 16) return { d: d, part: 'tp', r: r };
        if (Math.abs(py - r.yS) <= 16) return { d: d, part: 'sl', r: r };
        if (Math.abs(px - r.xR) <= 16 && py >= Math.min(r.yT, r.yS) - 10 && py <= Math.max(r.yT, r.yS) + 10) return { d: d, part: 'width', r: r };
        if (Math.abs(py - r.yE) <= 18) return { d: d, part: 'entry', r: r };
      }
      return null;
    }

    (function bindMeasureDragEvents() {
      if (!elStage || elStage.__v53MeasBound) return;
      elStage.__v53MeasBound = true;

      function getStagePt(ev) {
        var rect = elStage.getBoundingClientRect();
        var src = (ev.touches && ev.touches[0]) ? ev.touches[0] : ev;
        return { x: src.clientX - rect.left, y: src.clientY - rect.top };
      }

      function onMeasDown(ev) {
        if (aimMode || (typeof isUiElement === 'function' && isUiElement(ev.target))) return;
        var pt = getStagePt(ev);
        var hit = hitTestMeasureHandle(pt.x, pt.y);
        if (!hit) return;
        ev.preventDefault();
        ev.stopPropagation();
        selectedId = hit.d.id;
        measDrag = {
          active: true,
          moved: false,
          d: hit.d,
          part: hit.part,
          origSpan: hit.d.spanBars || 24,
          startX: pt.x,
          startY: pt.y,
          origPts: JSON.parse(JSON.stringify(hit.d.pts))
        };
        setChartInteractive(false);
        renderDrawings();
      }

      function onMeasMove(ev) {
        if (!measDrag.active || !measDrag.d) return;
        ev.preventDefault();
        ev.stopPropagation();
        var pt = getStagePt(ev);
        var dist = Math.hypot(pt.x - measDrag.startX, pt.y - measDrag.startY);
        /* 6px deadzone: tapping/selecting NEVER causes a sudden jump/flee! */
        if (!measDrag.moved && dist < 6) return;
        measDrag.moved = true;

        var d = measDrag.d;
        var isML = (d.type === 'mlong');
        var dec = getSymObj().dec || 1;
        var origP0 = measDrag.origPts[0];
        var origX0 = timeToX(origP0.t);
        var origY0 = priceToY(origP0.p);
        var dx = pt.x - measDrag.startX;
        var dy = pt.y - measDrag.startY;
        var adjX = (origX0 !== null ? origX0 : pt.x) + dx;
        var adjY = (origY0 !== null ? origY0 : pt.y) + dy;
        var newP = yToPrice(adjY);
        var newT = xToTime(adjX);

        if (measDrag.part === 'entry') {
          var cIdx = dsmFindNearestCandleIdxByTime(newT);
          var cBar = (cIdx >= 0 && candles[cIdx]) ? candles[cIdx] : null;
          var cx = cBar ? timeToX(cBar.time) : null;
          var cyClose = cBar ? priceToY(cBar.close) : null;
          if (cBar && cx !== null && cyClose !== null && Math.abs(adjX - cx) <= 24 && Math.abs(adjY - cyClose) <= 24) {
            d.pts[0].t = cBar.time;
            d.pts[0].p = Number(cBar.close.toFixed(dec));
            if (!d.slCustom) {
              d.pts[1].t = cBar.time;
              d.pts[1].p = dsmComputeAutoMeasureSl(isML, cIdx, d.pts[0].p);
            }
          } else {
            var deltaP = newP - measDrag.origPts[0].p;
            d.pts[0].t = newT;
            d.pts[0].p = Number(newP.toFixed(dec));
            if (!d.slCustom) d.pts[1].p = Number((measDrag.origPts[1].p + deltaP).toFixed(dec));
            if (!d.tpCustom) d.pts[2].p = Number((measDrag.origPts[2].p + deltaP).toFixed(dec));
          }
          d.pts[1].t = d.pts[0].t;
          d.pts[2].t = d.pts[0].t;
        } else if (measDrag.part === 'tp') {
          d.tpCustom = true;
          var tpY = (priceToY(measDrag.origPts[2].p) !== null ? priceToY(measDrag.origPts[2].p) : pt.y) + dy;
          /* Short Target snaps to hovered candle LOW; Long Target snaps to hovered candle HIGH */
          var tpIdx = dsmFindNearestCandleIdxByTime(xToTime(pt.x));
          var tpBar = (tpIdx >= 0 && candles[tpIdx]) ? candles[tpIdx] : null;
          if (tpBar) {
            var targetEdgePx = isML ? tpBar.high : tpBar.low;
            var targetEdgeY = priceToY(targetEdgePx);
            if (targetEdgeY !== null && Math.abs(tpY - targetEdgeY) <= 36) {
              d.pts[2].p = Number(targetEdgePx.toFixed(dec));
            } else {
              d.pts[2].p = Number(yToPrice(tpY).toFixed(dec));
            }
          } else {
            d.pts[2].p = Number(yToPrice(tpY).toFixed(dec));
          }
        } else if (measDrag.part === 'sl') {
          /* Red Stop-Loss moves 100% freely — NEVER stuck to candle wicks */
          d.slCustom = true;
          var slY = (priceToY(measDrag.origPts[1].p) !== null ? priceToY(measDrag.origPts[1].p) : pt.y) + dy;
          d.pts[1].p = Number(Math.max(0.1, yToPrice(slY)).toFixed(dec));
        } else if (measDrag.part === 'width') {
          d.spanBars = Math.max(8, Math.min(90, Math.round(measDrag.origSpan + dx / 8)));
        }
        renderDrawings();
      }

      function onMeasUp(ev) {
        if (!measDrag.active) return;
        ev.preventDefault();
        ev.stopPropagation();
        var didMove = !!measDrag.moved;
        measDrag.active = false;
        measDrag.moved = false;
        measDrag.d = null;
        measDrag.part = null;
        if (didMove) saveDrawings();
        setChartInteractive(true);
        renderDrawings();
        positionFloatBar(true);
      }

      elStage.addEventListener('touchstart', onMeasDown, { passive: false, capture: true });
      elStage.addEventListener('touchmove', onMeasMove, { passive: false, capture: true });
      elStage.addEventListener('touchend', onMeasUp, { passive: false, capture: true });
      elStage.addEventListener('mousedown', onMeasDown, true);
      window.addEventListener('mousemove', onMeasMove, true);
      window.addEventListener('mouseup', onMeasUp, true);
    })();


    /* ================= v52 1-CLICK CLEAR ALL DRAWINGS + 3-POINT EXACT-STOP TRENDLINE CONTROLLER ================= */
    window.clearAllDrawingsInstant = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      drawingsBySym[getDrawingScopeKey()] = [];
      if (typeof v75ClearPencilSilent === 'function') v75ClearPencilSilent();
      draftPoints = [];
      selectedId = null;
      aimMode = null;
      activeToolId = null;
      xh.visible = false;
      xh.snapKind = null;
      xh.snapCandleTime = null;
      xh.snapPrice = null;
      if (elFloatBar) elFloatBar.classList.remove('open');
      if (typeof closeDrawSettings === 'function') closeDrawSettings();
      if (typeof updateAimUi === 'function') updateAimUi();
      saveDrawings();
      setChartInteractive(true);
      renderDrawings();
      if (typeof updatePosDock === 'function') updatePosDock();
      showSmartToast('🗑 चार्ट की सभी ड्रॉइंग और ट्रेंडलाइन साफ हो गईं');
    };

    function dsmProjectPointOnTrendRay(p0, p1, pRaw) {
      if (!p0 || !p1 || !pRaw) return pRaw || p1;
      var dt = p1.t - p0.t;
      if (Math.abs(dt) < 1) {
        return { t: p0.t, p: pRaw.p };
      }
      var slope = (p1.p - p0.p) / dt;
      /* Clamp 3rd point so it never flips behind p0, stops EXACTLY where user placed/dragged it! */
      var targetT = pRaw.t;
      if (dt > 0 && targetT < p1.t) targetT = p1.t;
      if (dt < 0 && targetT > p1.t) targetT = p1.t;
      var dec = (getSymObj().dec || 1);
      return {
        t: Math.round(targetT),
        p: Number((p0.p + slope * (targetT - p0.t)).toFixed(dec))
      };
    }

    var tlDragV51 = { active: false, d: null, ptIdx: -1 };

    function dsmSnapTrendlinePoint(sx, sy, otherPt) {
      if (!candles || !candles.length) return { t: xToTime(sx), p: yToPrice(sy), snapped: false };
      var prefer = null;
      if (otherPt) {
        var oIdx = dsmFindNearestCandleIdxByTime(otherPt.t);
        if (oIdx >= 0 && candles[oIdx]) {
          var oc = candles[oIdx];
          prefer = (otherPt.p >= (oc.high + oc.low) * 0.5) ? 'high' : 'low';
        }
      }
      var sn = dsmFindSnapLowHighNear(sx, sy, prefer);
      if (sn && Math.abs(sy - sn.y) <= 42) {
        return { t: sn.t, p: sn.p, snapped: true, kind: sn.kind };
      }
      return { t: xToTime(sx), p: yToPrice(sy), snapped: false, kind: null };
    }

    function hitTestTrendlinePointV51(px, py) {
      var list = getDrawings();
      for (var i = list.length - 1; i >= 0; i--) {
        var d = list[i];
        if (!d || (d.type !== 'trend' && d.type !== 'ray' && d.type !== 'ext') || d.locked || !d.pts || d.pts.length < 2) continue;
        /* Priority 1: 3rd End-Length Handle (pts[2]) */
        if (d.pts.length >= 3) {
          var x3 = timeToX(d.pts[2].t), y3 = priceToY(d.pts[2].p);
          if (x3 !== null && y3 !== null && Math.hypot(px - x3, py - y3) <= 22) return { d: d, ptIdx: 2 };
        }
        /* Priority 2: Middle 2nd Support/Resistance Handle (pts[1]) */
        var x2 = timeToX(d.pts[1].t), y2 = priceToY(d.pts[1].p);
        if (x2 !== null && y2 !== null && Math.hypot(px - x2, py - y2) <= 22) return { d: d, ptIdx: 1 };
        /* Priority 3: Start Handle (pts[0]) */
        var x1 = timeToX(d.pts[0].t), y1 = priceToY(d.pts[0].p);
        if (x1 !== null && y1 !== null && Math.hypot(px - x1, py - y1) <= 22) return { d: d, ptIdx: 0 };
      }
      return null;
    }

    (function bindTrendlineMidSnapV51() {
      if (!elStage || elStage.__v51TlBound) return;
      elStage.__v51TlBound = true;

      function getPt(ev) {
        var rect = elStage.getBoundingClientRect();
        var src = (ev.touches && ev.touches[0]) ? ev.touches[0] : ev;
        return { x: src.clientX - rect.left, y: src.clientY - rect.top };
      }

      function onTlDown(ev) {
        if (aimMode || (typeof measDrag !== 'undefined' && measDrag.active) || (typeof isUiElement === 'function' && isUiElement(ev.target))) return;
        var pt = getPt(ev);
        var hit = hitTestTrendlinePointV51(pt.x, pt.y);
        if (!hit) return;
        ev.preventDefault();
        ev.stopPropagation();
        selectedId = hit.d.id;
        tlDragV51 = { active: true, d: hit.d, ptIdx: hit.ptIdx };
        setChartInteractive(false);
        renderDrawings();
      }

      function onTlMove(ev) {
        if (!tlDragV51.active || !tlDragV51.d) return;
        ev.preventDefault();
        ev.stopPropagation();
        var pt = getPt(ev);
        var d = tlDragV51.d;
        if (tlDragV51.ptIdx === 2) {
          /* 3rd point full control: snaps to 3rd candle High/Low when brought near, or extends/stops freely! */
          var sn3 = dsmSnapTrendlinePoint(pt.x, pt.y, d.pts[1]);
          if (sn3 && sn3.snapped) {
            d.pts[2] = { t: sn3.t, p: sn3.p };
          } else {
            var rawEnd = { t: xToTime(pt.x), p: yToPrice(pt.y) };
            d.pts[2] = dsmProjectPointOnTrendRay(d.pts[0], d.pts[1], rawEnd);
          }
        } else {
          var otherIdx = (tlDragV51.ptIdx === 0) ? 1 : 0;
          var snapped = dsmSnapTrendlinePoint(pt.x, pt.y, d.pts[otherIdx]);
          d.pts[tlDragV51.ptIdx].t = snapped.t;
          d.pts[tlDragV51.ptIdx].p = snapped.p;
          if (d.pts.length >= 3) {
            d.pts[2] = dsmProjectPointOnTrendRay(d.pts[0], d.pts[1], d.pts[2]);
          }
        }
        var cls = dsmClassifyTrendline(d.pts[0], d.pts[1]);
        d.color = cls.color;
        renderDrawings();
      }

      function onTlUp(ev) {
        if (!tlDragV51.active) return;
        ev.preventDefault();
        ev.stopPropagation();
        tlDragV51.active = false;
        tlDragV51.d = null;
        tlDragV51.ptIdx = -1;
        saveDrawings();
        setChartInteractive(true);
        renderDrawings();
        positionFloatBar(true);
      }

      elStage.addEventListener('touchstart', onTlDown, { passive: false, capture: true });
      elStage.addEventListener('touchmove', onTlMove, { passive: false, capture: true });
      elStage.addEventListener('touchend', onTlUp, { passive: false, capture: true });
      elStage.addEventListener('mousedown', onTlDown, true);
      window.addEventListener('mousemove', onTlMove, true);
      window.addEventListener('mouseup', onTlUp, true);
    })();

    function drawSmartTrendlinesAndMeasureOverlay(ctx, b) {
      var list = getDrawings();
      var drawnLineItems = [];

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();

      for (var i = 0; i < list.length; i++) {
        var d = list[i];
        if (!d || !d.pts || !d.pts.length) continue;

        /* 1. User-Controlled 3-Point Support / Resistance Trendline (NEVER Auto-Shoots to Edge!) */
        if ((d.type === 'trend' || d.type === 'ray' || d.type === 'ext') && d.pts.length >= 2) {
          var pA = d.pts[0], pB = d.pts[1];
          var pEnd = (d.pts.length >= 3 && d.pts[2]) ? dsmProjectPointOnTrendRay(pA, pB, d.pts[2]) : pB;
          if (d.pts.length >= 3) d.pts[2] = pEnd;

          var x1 = timeToX(pA.t), y1 = priceToY(pA.p);
          var x2 = timeToX(pB.t), y2 = priceToY(pB.p);
          var x3 = timeToX(pEnd.t), y3 = priceToY(pEnd.p);
          if (x1 !== null && y1 !== null && x2 !== null && y2 !== null && x3 !== null && y3 !== null) {
            var cls = dsmClassifyTrendline(pA, pB);
            d.color = cls.color;

            /* Draw ONLY from P1 -> P3 (exact user-controlled end point, zero infinite runaway!) */
            ctx.strokeStyle = cls.color;
            ctx.lineWidth = (d.id === selectedId) ? 3.0 : 2.4;
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x3, y3);
            ctx.stroke();

            /* Clear Anchor Dots: P1 (Start), P2 (Middle 2nd Support/Resistance), P3 (User End Stop) */
            var anchors = [{ ax: x1, ay: y1, r: 4.5, c: cls.color }, { ax: x2, ay: y2, r: 4.5, c: cls.color }];
            anchors.push({ ax: x3, ay: y3, r: 5.0, c: '#FFE047' });
            anchors.forEach(function(ap) {
              ctx.fillStyle = '#000000';
              ctx.beginPath(); ctx.arc(ap.ax, ap.ay, ap.r, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = ap.c; ctx.lineWidth = 2.0;
              ctx.beginPath(); ctx.arc(ap.ax, ap.ay, ap.r, 0, Math.PI * 2); ctx.stroke();
            });

            var mx = (x1 + x3) * 0.5;
            var my = (y1 + y3) * 0.5;
            ctx.font = '900 9px ui-monospace, monospace';
            var lblTxt = (cls.kind === 'support') ? 'सपोर्ट' : (cls.kind === 'resistance' ? 'रेजिस्टेंस' : 'लेवल');
            var mw = ctx.measureText(lblTxt).width + 12;
            var bx = Math.max(8, Math.min(b.plotW - mw - 8, mx - mw * 0.5));
            var by = Math.max(18, Math.min(b.plotH - 20, my - 10));
            ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
            ctx.fillRect(bx, by, mw, 16);
            ctx.strokeStyle = cls.color;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(bx, by, mw, 16);
            ctx.fillStyle = cls.color;
            ctx.fillText(lblTxt, bx + 6, by + 11.5);

            drawnLineItems.push({ d: d, s1: { x: x1, y: y1 }, s2: { x: x3, y: y3 }, meta: cls });
          }
        }

        /* 2. Pure Manual Measure Long / Short Tool (Full Free Drag Handles on Entry, TP, SL, Width!) */
        if ((d.type === 'mlong' || d.type === 'mshort') && d.pts.length >= 1) {
          var r = getMeasureBoxRect(d, b);
          if (r) {
            var riskPts = Math.max(1, Math.abs(r.entP - r.slP));
            var rewPts  = Math.max(1, Math.abs(r.tpP - r.entP));
            var rrTxt   = (rewPts / riskPts).toFixed(2);
            var rewPct  = ((rewPts / Math.max(0.01, r.entP)) * 100).toFixed(2);
            var slPct   = ((riskPts / Math.max(0.01, r.entP)) * 100).toFixed(2);

            ctx.fillStyle = 'rgba(0, 255, 170, 0.14)';
            ctx.fillRect(r.xL, Math.min(r.yE, r.yT), r.xR - r.xL, Math.abs(r.yT - r.yE));
            ctx.fillStyle = 'rgba(255, 51, 85, 0.16)';
            ctx.fillRect(r.xL, Math.min(r.yE, r.yS), r.xR - r.xL, Math.abs(r.yS - r.yE));

            ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(r.xL, r.yE); ctx.lineTo(r.xR, r.yE); ctx.stroke();

            ctx.strokeStyle = '#00FFAA'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(r.xL, r.yT); ctx.lineTo(r.xR, r.yT); ctx.stroke();

            ctx.strokeStyle = '#FF3355'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(r.xL, r.yS); ctx.lineTo(r.xR, r.yS); ctx.stroke();

            var mxBox = (r.xL + r.xR) * 0.5;
            [
              { x: mxBox, y: r.yT, c: '#00FFAA' },
              { x: mxBox, y: r.yE, c: '#FFE047' },
              { x: mxBox, y: r.yS, c: '#FF3355' },
              { x: r.xR,  y: r.yE, c: '#FFFFFF' }
            ].forEach(function(h) {
              ctx.fillStyle = '#000000';
              ctx.beginPath(); ctx.arc(h.x, h.y, 4.5, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = h.c; ctx.lineWidth = 1.8;
              ctx.beginPath(); ctx.arc(h.x, h.y, 4.5, 0, Math.PI * 2); ctx.stroke();
            });

            ctx.font = '900 8.8px ui-monospace, monospace';
            ctx.fillStyle = '#00FFAA';
            ctx.fillText('टारगेट ' + r.tpP.toFixed(1) + ' (+' + rewPts.toFixed(0) + ' | ' + rewPct + '% | 1:' + rrTxt + ')', r.xL + 4, r.yT - 4);
            ctx.fillStyle = '#FFE047';
            ctx.fillText('एंट्री ' + r.entP.toFixed(1), r.xL + 4, r.yE - 4);
            ctx.fillStyle = '#FF4D6A';
            ctx.fillText('स्टॉपलॉस ' + r.slP.toFixed(1) + ' (-' + riskPts.toFixed(0) + ' | ' + slPct + '%)', r.xL + 4, r.yS + 11);
          }
        }
      }

      /* v62: सभी पुराने ऑटो-पैटर्न बॉक्स हटाए गए — मैनुअल ट्रेंडलाइन 100% साफ़ रहेगी */
      var inter = null;
      if (false && inter) {
        ctx.font = '900 9.5px ui-monospace, monospace';
        var line1 = '◈ ' + inter.patternName;
        var line2 = inter.inside
          ? ('अंदर ' + inter.inside.total + ' कैंडल · ' + inter.inside.greens + ' हरी / ' + inter.inside.reds + ' लाल · ' + inter.inside.pressure)
          : '';
        var w1 = ctx.measureText(line1).width;
        ctx.font = '800 8.4px ui-monospace, monospace';
        var w2 = line2 ? ctx.measureText(line2).width : 0;
        var bw = Math.max(w1, w2) + 16;
        var bh = line2 ? 32 : 19;
        var bx2 = Math.max(8, Math.min(b.plotW - bw - 8, inter.x));
        var by2 = Math.max(18, Math.min(b.plotH - bh - 8, inter.y - bh * 0.5));

        ctx.fillStyle = 'rgba(6, 10, 18, 0.94)';
        ctx.fillRect(bx2, by2, bw, bh);
        ctx.strokeStyle = '#FFE047';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx2, by2, bw, bh);

        ctx.font = '900 9.5px ui-monospace, monospace';
        ctx.fillStyle = '#FFE047';
        ctx.fillText(line1, bx2 + 8, by2 + 12.5);
        if (line2) {
          ctx.font = '800 8.4px ui-monospace, monospace';
          ctx.fillStyle = '#00FFAA';
          ctx.fillText(line2, bx2 + 8, by2 + 25.5);
        }
      }

      ctx.restore();
    }

    function drawDsmAiTrendlineOverlay(ctx, b) {
      /* v52: ऑटो ट्रेंडलाइन चार्ट पर अपने-आप नहीं खिंचेगी — केवल यूज़र द्वारा खींची गई रेखाएँ दिखेंगी! */
      return;
      var showTl = (typeof rplBot !== 'undefined' && replayState.active && rplBot.enabled)
                || (typeof autoTrade !== 'undefined' && autoTrade.enabled && autoTrade.strategies && autoTrade.strategies.dsmautobot);
      if (!showTl) return;
      var lastIdx = candles.length - 1;
      if (candles[lastIdx] && candles[lastIdx].isLiveForming && lastIdx >= 20) lastIdx--;
      var plan = dsmAiBuildTrendlinePlan(candles, lastIdx, currentSym, true);
      if (!plan) return;

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();
      ctx.font = '900 8.5px ui-monospace, monospace';

      function drawExtendedRay(ln, col, lbl) {
        if (!ln) return;
        var x1 = timeToX(ln.t1), y1 = priceToY(ln.p1);
        var x2 = timeToX(ln.t2), y2 = priceToY(ln.p2);
        if (x1 === null || y1 === null || x2 === null || y2 === null || Math.abs(x2 - x1) < 1) return;
        var xEnd = b.plotW - 4;
        var yEnd = y1 + ((y2 - y1) / (x2 - x1)) * (xEnd - x1);

        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(xEnd, yEnd);
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(x1, y1, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x2, y2, 3.2, 0, Math.PI * 2); ctx.fill();

        var ly = Math.max(16, Math.min(b.plotH - 14, yEnd - 5));
        ctx.fillText(lbl, Math.max(8, xEnd - 110), ly);
      }

      drawExtendedRay(plan.upper, '#00FFAA', '📐 DSM ऊपरी ट्रेंडलाइन');
      drawExtendedRay(plan.lower, '#FF4D6A', '📐 DSM निचली ट्रेंडलाइन');

      /* Pre-Measured Both-Side Target & SL Preview Dashed Lines BEFORE Breakout */
      if (plan.longPlan) {
        var tpLY = priceToY(plan.longPlan.tp);
        if (tpLY !== null) {
          ctx.strokeStyle = 'rgba(0, 255, 170, 0.50)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(b.plotW * 0.62, tpLY); ctx.lineTo(b.plotW, tpLY); ctx.stroke();
          ctx.fillStyle = '#00FFAA';
          ctx.fillText('▲ नापा TP ' + plan.longPlan.tp, b.plotW * 0.63, tpLY - 3);
        }
      }
      if (plan.shortPlan) {
        var tpSY = priceToY(plan.shortPlan.tp);
        if (tpSY !== null) {
          ctx.strokeStyle = 'rgba(255, 77, 106, 0.50)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(b.plotW * 0.62, tpSY); ctx.lineTo(b.plotW, tpSY); ctx.stroke();
          ctx.fillStyle = '#FF4D6A';
          ctx.fillText('▼ नापा TP ' + plan.shortPlan.tp, b.plotW * 0.63, tpSY + 10);
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    function rbDetectSignalsAt(bars, idx, symId, stArr, st100Arr) {
      return []; /* v62: सभी पुरानी रणनीतियाँ हटा दी गईं */
      if (!bars || idx < 22 || idx >= bars.length) return [];
      var curB = bars[idx];
      if (curB && curB.isLiveForming) {
        if (idx - 1 >= 22) { idx = idx - 1; curB = bars[idx]; }
        else return [];
      }
      var prevB = bars[idx - 1];
      var isEth = (String(symId || '').indexOf('ETH') !== -1);
      var dec = isEth ? 2 : 1;

      var hi6 = -Infinity, lo6 = Infinity, rng20 = 0, avgVol = 0;
      for (var k = idx - 5; k <= idx; k++) {
        if (bars[k].high > hi6) hi6 = bars[k].high;
        if (bars[k].low < lo6) lo6 = bars[k].low;
      }
      for (var j = idx - 19; j <= idx; j++) {
        rng20 += (bars[j].high - bars[j].low);
        avgVol += Math.max(1, Number(bars[j].volume) || 1);
      }
      rng20 /= 20; avgVol /= 20;
      if (v59Cfg.sidewaysAutoCut && (hi6 - lo6) < rng20 * 1.45 && (Number(curB.volume) || 1) < avgVol * 0.7) {
        return [];
      }

      var stDir = 0;
      if (st100Arr && st100Arr[idx]) stDir = st100Arr[idx].dir || 0;
      else if (stArr && stArr[idx]) stDir = stArr[idx].dir || 0;

      var entry = Number(curB.close.toFixed(dec));
      var minSl = isEth ? 45 : 200;
      var out = [];

      var tlPlan = dsmAiBuildTrendlinePlan(bars, idx, symId, false);
      if (tlPlan && tlPlan.breakout) {
        var bo = tlPlan.breakout;
        var ln = tlPlan.line;
        bo.stratId = 'dsmautobot';
        bo.pureStLoop = false;
        bo.patternDraw = ln ? {
          kind: 'trendline',
          label: '📐 ट्रेंडलाइन ब्रेकआउट',
          pts: [{ t: ln.t1, p: ln.p1 }, { t: ln.t2, p: ln.p2 }, { t: curB.time, p: entry }]
        } : { kind: 'trendline', label: '📐 ट्रेंडलाइन ब्रेकआउट', pts: [{ t: bars[idx - 8].time, p: bars[idx - 8].close }, { t: curB.time, p: entry }] };
        out.push(bo);
        return out;
      }

      var bsl = -Infinity, ssl = Infinity, bslT = bars[idx - 16].time, sslT = bars[idx - 16].time;
      for (var li = idx - 16; li < idx; li++) {
        if (bars[li].high > bsl) { bsl = bars[li].high; bslT = bars[li].time; }
        if (bars[li].low < ssl)  { ssl = bars[li].low;  sslT = bars[li].time; }
      }
      var body = Math.abs(curB.close - curB.open);
      var lWick = Math.min(curB.open, curB.close) - curB.low;
      var uWick = curB.high - Math.max(curB.open, curB.close);

      if (curB.low < ssl && curB.close > ssl && lWick > body * 0.85) {
        var slS = Number(Math.min(curB.low, entry - minSl).toFixed(dec));
        var rS = Math.max(minSl, entry - slS);
        out.push({
          stratId: 'dsmautobot', side: 'long', pureStLoop: false,
          exactSl: slS, exactTp: Number((entry + rS * 3).toFixed(dec)),
          reason: '⚡ DSMAUTOBOT · ऑपरेटर SSL स्वीप खरीद',
          patternDraw: { kind: 'liq', label: '⚡ ऑपरेटर SSL स्वीप', level: ssl, t1: sslT, t2: curB.time, sweep: curB.low }
        });
        return out;
      }
      if (curB.high > bsl && curB.close < bsl && uWick > body * 0.85) {
        var slB = Number(Math.max(curB.high, entry + minSl).toFixed(dec));
        var rB = Math.max(minSl, slB - entry);
        out.push({
          stratId: 'dsmautobot', side: 'short', pureStLoop: false,
          exactSl: slB, exactTp: Number(Math.max(0.1, entry - rB * 3).toFixed(dec)),
          reason: '⚡ DSMAUTOBOT · ऑपरेटर BSL स्वीप बिक्री',
          patternDraw: { kind: 'liq', label: '⚡ ऑपरेटर BSL स्वीप', level: bsl, t1: bslT, t2: curB.time, sweep: curB.high }
        });
        return out;
      }

      var peaks = [], troughs = [];
      for (var si = idx - 22; si <= idx - 2; si++) {
        if (si < 2) continue;
        if (bars[si].high >= bars[si - 1].high && bars[si].high >= bars[si + 1].high) peaks.push(bars[si]);
        if (bars[si].low <= bars[si - 1].low && bars[si].low <= bars[si + 1].low) troughs.push(bars[si]);
      }
      if (troughs.length >= 2 && curB.close > curB.open && stDir >= 0) {
        var w1 = troughs[troughs.length - 2], w2 = troughs[troughs.length - 1];
        if (Math.abs(w1.low - w2.low) / Math.max(1, w1.low) < 0.005 && entry > w2.low + rng20 * 0.8) {
          var slW = Number(Math.min(w1.low, w2.low, entry - minSl).toFixed(dec));
          var rW = Math.max(minSl, entry - slW);
          out.push({
            stratId: 'dsmautobot', side: 'long', pureStLoop: false,
            exactSl: slW, exactTp: Number((entry + rW * 3).toFixed(dec)),
            reason: '📊 DSMAUTOBOT · डबल बॉटम (W पैटर्न)',
            patternDraw: { kind: 'double', label: '📊 डबल बॉटम (W)', pts: [{ t: w1.time, p: w1.low }, { t: w2.time, p: w2.low }, { t: curB.time, p: entry }] }
          });
          return out;
        }
      }
      if (peaks.length >= 2 && curB.close < curB.open && stDir <= 0) {
        var m1 = peaks[peaks.length - 2], m2 = peaks[peaks.length - 1];
        if (Math.abs(m1.high - m2.high) / Math.max(1, m1.high) < 0.005 && entry < m2.high - rng20 * 0.8) {
          var slM = Number(Math.max(m1.high, m2.high, entry + minSl).toFixed(dec));
          var rM = Math.max(minSl, slM - entry);
          out.push({
            stratId: 'dsmautobot', side: 'short', pureStLoop: false,
            exactSl: slM, exactTp: Number(Math.max(0.1, entry - rM * 3).toFixed(dec)),
            reason: '📊 DSMAUTOBOT · डबल टॉप (M पैटर्न)',
            patternDraw: { kind: 'double', label: '📊 डबल टॉप (M)', pts: [{ t: m1.time, p: m1.high }, { t: m2.time, p: m2.high }, { t: curB.time, p: entry }] }
          });
          return out;
        }
      }

      var pBody = Math.abs(prevB.close - prevB.open);
      if (stDir === 1 && curB.close > curB.open && prevB.close < prevB.open && curB.close >= prevB.open && body > pBody * 1.15) {
        var slE1 = Number(Math.min(curB.low, prevB.low, entry - minSl).toFixed(dec));
        var rE1 = Math.max(minSl, entry - slE1);
        out.push({
          stratId: 'dsmautobot', side: 'long', pureStLoop: false,
          exactSl: slE1, exactTp: Number((entry + rE1 * 3).toFixed(dec)),
          reason: '🕯 DSMAUTOBOT · बुलिश एंगल्फिंग + ऑर्डर ब्लॉक',
          patternDraw: { kind: 'ob', label: '🕯 बुलिश एंगल्फिंग OB', t1: prevB.time, t2: curB.time, high: Math.max(prevB.high, curB.high), low: Math.min(prevB.low, curB.low) }
        });
        return out;
      }
      if (stDir === -1 && curB.close < curB.open && prevB.close > prevB.open && curB.close <= prevB.open && body > pBody * 1.15) {
        var slE2 = Number(Math.max(curB.high, prevB.high, entry + minSl).toFixed(dec));
        var rE2 = Math.max(minSl, slE2 - entry);
        out.push({
          stratId: 'dsmautobot', side: 'short', pureStLoop: false,
          exactSl: slE2, exactTp: Number(Math.max(0.1, entry - rE2 * 3).toFixed(dec)),
          reason: '🕯 DSMAUTOBOT · बियरिश एंगल्फिंग + ऑर्डर ब्लॉक',
          patternDraw: { kind: 'ob', label: '🕯 बियरिश एंगल्फिंग OB', t1: prevB.time, t2: curB.time, high: Math.max(prevB.high, curB.high), low: Math.min(prevB.low, curB.low) }
        });
        return out;
      }
      return out;
    }

    function rbCalcSlTp(bars, idx, side, entryPx, symObj, stArr, liqPct) {
      var dec = symObj.dec || 1;
      var buf = symObj.slBuf || 10;
      var slPx = side === 'long' ? (entryPx - buf * 3) : (entryPx + buf * 3);
      var lo = Infinity, hi = -Infinity;
      for (var i = Math.max(0, idx - 4); i <= idx; i++) {
        if (bars[i].low < lo) lo = bars[i].low;
        if (bars[i].high > hi) hi = bars[i].high;
      }
      if (side === 'long') {
        slPx = Math.min(lo - buf * 0.5, entryPx - buf * 1.6);
        if (stArr && stArr[idx] && stArr[idx].dir === 1 && stArr[idx].val < entryPx) {
          slPx = Math.max(slPx, stArr[idx].val - buf * 0.35);
        }
      } else {
        slPx = Math.max(hi + buf * 0.5, entryPx + buf * 1.6);
        if (stArr && stArr[idx] && stArr[idx].dir === -1 && stArr[idx].val > entryPx) {
          slPx = Math.min(slPx, stArr[idx].val + buf * 0.35);
        }
      }
      var risk = Math.abs(entryPx - slPx);
      var minRisk = Math.max(buf * 1.2, entryPx * 0.0028);
      /* Real Market Structure SL (0.28% - 2.5%): At 25x (Liq 3.75%) SL protects safely;
         at 100x (Liq 0.75%) or 200x (Liq 0.40%) Liquidation naturally comes closer & hits first if market spikes! */
      var maxRisk = entryPx * 0.025;
      risk = Math.max(minRisk, Math.min(maxRisk, risk));
      slPx = Number((side === 'long' ? (entryPx - risk) : (entryPx + risk)).toFixed(dec));
      var tpPx = Number((side === 'long' ? (entryPx + risk * rplBot.rrTarget) : (entryPx - risk * rplBot.rrTarget)).toFixed(dec));
      return { sl: slPx, tp: tpPx, risk: risk };
    }

    /* Unified 100% Authentic Delta Exchange India Futures P&L Engine (Pure Futures Replay: DSMAUTOBOT + ST 100,1) */
    function rbCalcPositionPnl(pos, currentPx, curTimeSec) {
      if (!pos || !isFinite(currentPx) || currentPx <= 0) return { grossUsd: 0, feeUsd: 0, fundingUsd: 0, netInr: 0, optNowUsd: 0 };
      var isLong = pos.side === 'long';
      var qty = pos.lots * pos.lotSize;
      /* Exact Delta Exchange India Futures Formula:
         Qty * Price Diff - 0.05% Taker + 18% GST (Both Legs) - 8-Hour Funding Charge (0.01% per 8h interval crossed) */
      var grossUsdFut = (isLong ? (currentPx - pos.entry) : (pos.entry - currentPx)) * qty;
      var feeUsdFut   = ((pos.entry * qty) + (currentPx * qty)) * rbActiveLegFeeRate();
      var fundSteps   = (curTimeSec && pos.entryTime && curTimeSec > pos.entryTime)
                        ? Math.max(0, Math.floor(curTimeSec / 28800) - Math.floor(pos.entryTime / 28800))
                        : 0;
      var fundingUsdFut = (pos.entry * qty) * RB_FUNDING_8H * fundSteps;
      var netInrFut   = (grossUsdFut - feeUsdFut - fundingUsdFut) * USD_INR;
      if (netInrFut < -pos.usedTotalInr) netInrFut = -pos.usedTotalInr;
      return {
        grossUsd: grossUsdFut,
        feeUsd: feeUsdFut,
        fundingUsd: fundingUsdFut,
        netInr: Number(netInrFut.toFixed(2)),
        optNowUsd: 0
      };
    }

    /* Exact Delta Exchange India Real Lot P&L + Fee + Isolated Liquidation + Replay Compounding Bank Settlement */
    function rbSettleClosedPos(stateObj, sid, pos, exitPx, exitTime, hitKind, recordLog) {
      var st = stateObj.statsByStrat[sid];
      var netInr = 0;
      var totalFeesInr = 0;
      var totalFundingInr = 0;
      var tagTxt = hitKind;

      if (hitKind === 'LIQ') {
        /* Isolated Margin Liquidation: max loss = isolated margin + fees used for this trade */
        netInr = -Number(Math.min(st.fund, pos.usedTotalInr).toFixed(2));
        totalFeesInr = Number((pos.usedFeeUsd * USD_INR).toFixed(2));
        st.liqHits++;
        st.status = 'LIQUIDATED';
        tagTxt = '⚡ LIQ';
      } else {
        var resP = rbCalcPositionPnl(pos, exitPx, exitTime);
        totalFeesInr = Number((resP.feeUsd * USD_INR).toFixed(2));
        totalFundingInr = Number(((resP.fundingUsd || 0) * USD_INR).toFixed(2));
        netInr = resP.netInr;
        /* Isolated Margin Cap: cannot lose more than isolated funds put into the position */
        if (netInr < -pos.usedTotalInr) netInr = -Number(pos.usedTotalInr.toFixed(2));
        if (netInr < -st.fund) netInr = -Number(st.fund.toFixed(2));
        if (hitKind === 'FLIP') {
          tagTxt = '🔄 FLIP';
        } else if (hitKind === 'TSL_STEP') {
          tagTxt = '🎯 1:' + Number(pos.tslStep || 3).toFixed((pos.tslStep % 1) ? 1 : 0) + '+';
          st.tslSaves++;
        } else if (hitKind === 'EXP') {
          tagTxt = '⏱ 5:30 EXP';
        } else if (hitKind === 'SL' && pos.trailMoves > 0 && netInr > 0) {
          tagTxt = '🛡 TSL';
          st.tslSaves++;
        } else if (hitKind === 'TP') {
          tagTxt = '🎯 TP 1:' + (pos.rrMult || 2);
        } else {
          tagTxt = '🛑 SL';
        }
        st.status = 'READY';
      }

      var newFund = Math.max(0, Number((st.fund + netInr).toFixed(2)));
      st.fund = newFund;
      st.trades++;
      st.feesInr = Number((st.feesInr + totalFeesInr).toFixed(2));
      st.fundingInr = Number(((st.fundingInr || 0) + totalFundingInr).toFixed(2));
      var investedSoFar = st.startFund + Number(st.pocketReloadedInr || 0);
      st.pnlInr = Number(((st.fund + (st.bankLockedInr || 0)) - investedSoFar).toFixed(2));
      var curEqTot = Number((st.fund + (st.bankLockedInr || 0)).toFixed(2));
      if (curEqTot > st.peakFund) st.peakFund = curEqTot;
      var dd = Math.max(0, Number((st.peakFund - curEqTot).toFixed(2)));
      if (dd > st.maxDd) st.maxDd = dd;
      var curDdPct = st.peakFund > 0 ? Number(((dd / st.peakFund) * 100).toFixed(3)) : 0;
      st.curDdPct = curDdPct;
      if (curDdPct > (st.maxDdPct || 0)) st.maxDdPct = curDdPct;
      if (netInr > 0) {
        st.consecLosses = 0;
      } else if (netInr < 0) {
        st.consecLosses = (st.consecLosses || 0) + 1;
      }

      var rbBankTake = 0;
      if (netInr > 0) {
        st.wins++; st.grossWin += netInr;
        var rbRoiPct = pos.usedTotalInr > 0 ? ((netInr / pos.usedTotalInr) * 100) : 0;
        /* EXACT 33.33% / 33.33% / 33.33% NET PROFIT SPLIT AFTER ALL DELTA CHARGES (FEES + 18% GST + 8H FUNDING):
           - 33.33% -> Fresh Chance 1 Compounding (capped <= 50% of active fund)
           - 33.33% -> Bank Withdrawal Queue (Min ₹500, Max Unlimited, preserving >= 1 lot active buffer!)
           - 33.33% -> Fresh Chance 2 Backup Compounding (capped <= 50% of active fund) */
        var rbP1 = Number((netInr / 3).toFixed(2));
        var rbP2 = Number((netInr / 3).toFixed(2));
        var rbP3 = Number((netInr - rbP1 - rbP2).toFixed(2));

        if (rplBot.freshChanceMode !== false) {
          st.compChance1Inr = rbP1;
          st.compChance2Inr = rbP3;
        } else {
          st.compChance1Inr = Number(((st.compChance1Inr || 0) + rbP1).toFixed(2));
          st.compChance2Inr = Number(((st.compChance2Inr || 0) + rbP3).toFixed(2));
        }
        st.bankPendingInr = Number(((st.bankPendingInr || 0) + rbP2).toFixed(2));
        st.activeChanceSlot = 1;
        st.compStreak = (st.compStreak || 0) + 1;

        if (rplBot.bankAutoWithdraw !== false && st.bankPendingInr >= DSM_BANK_MIN_WITHDRAW_INR) {
          var wantWd = Number(st.bankPendingInr.toFixed(2));
          /* Keep safe minimum active buffer (~₹450 / 1 lot) so bank sweep never artificially empties active fund to 0! */
          var minKeepActive = Math.min(450, Math.round(st.startFund * 0.25));
          var availForBank = Math.max(0, Number((st.fund - minKeepActive).toFixed(2)));
          rbBankTake = Math.min(availForBank, wantWd);
          if (rbBankTake >= DSM_BANK_MIN_WITHDRAW_INR) {
            st.fund = Math.max(0, Number((st.fund - rbBankTake).toFixed(2)));
            newFund = st.fund;
            st.bankPendingInr = Math.max(0, Number((wantWd - rbBankTake).toFixed(2)));
            st.bankLockedInr = Number(((st.bankLockedInr || 0) + rbBankTake).toFixed(2));
            st.bankWithdrawCount = (st.bankWithdrawCount || 0) + 1;
            st.pnlInr = Number(((st.fund + st.bankLockedInr) - investedSoFar).toFixed(2));
            if (recordLog && Array.isArray(stateObj.bankLedger)) {
              stateObj.bankLedger.unshift({
                id: 'RBL' + exitTime + '_' + sid + '_' + st.bankWithdrawCount,
                tsSec: exitTime,
                kind: 'WITHDRAW',
                stratId: sid,
                stratShort: rbMetaById(sid).short,
                side: pos.side,
                roiPct: Math.round(rbRoiPct),
                marginInr: Number(pos.usedTotalInr.toFixed(2)),
                profitInr: Number(netInr.toFixed(2)),
                withdrawnInr: Number(rbBankTake.toFixed(2)),
                bankAfterInr: st.bankLockedInr,
                fundAfterInr: newFund
              });
              if (stateObj.bankLedger.length > 250) stateObj.bankLedger.length = 250;
            }
          }
        }
        /* Re-sync & cap Chance 1 / Chance 2 strictly <= 50% of post-withdrawal active fund (preserves 25% safety!) */
        var maxBonusCap = Number((st.fund * 0.50).toFixed(2));
        st.compChance1Inr = Math.min(st.compChance1Inr, maxBonusCap);
        st.compChance2Inr = Math.min(st.compChance2Inr, maxBonusCap);
        st.compCarryInr = st.compChance1Inr;
      } else if (netInr < 0) {
        st.losses++; st.grossLoss += Math.abs(netInr);
        if (st.activeChanceSlot === 1) {
          st.compChance1Inr = 0;
          if ((st.compChance2Inr || 0) > 0) {
            st.activeChanceSlot = 2; /* मौका 1 गया -> मौका 2 बैकअप चालू */
            st.compCarryInr = st.compChance2Inr;
          } else {
            st.activeChanceSlot = 0;
            st.compCarryInr = 0;
          }
        } else if (st.activeChanceSlot === 2) {
          st.compChance1Inr = 0;
          st.compChance2Inr = 0;
          st.activeChanceSlot = 0; /* दोनों मौके गए -> 3रे ट्रेड में केवल 25% बेस! */
          st.compCarryInr = 0;
        } else {
          st.compChance1Inr = 0;
          st.compChance2Inr = 0;
          st.activeChanceSlot = 0;
          st.compCarryInr = 0;
        }
        st.compStreak = 0;
      } else {
        st.wins++;
      }

      if (recordLog) {
        stateObj.closedTrades.unshift({
          id: 'RBT' + exitTime + '_' + sid + '_' + st.trades,
          stratId: sid,
          side: pos.side,
          lots: pos.lots,
          leverage: pos.leverage,
          entry: pos.entry,
          exit: exitPx,
          entryTime: pos.entryTime,
          exitTime: exitTime,
          hit: tagTxt,
          marginInr: pos.usedTotalInr,
          pnlInr: netInr,
          bankTakeInr: rbBankTake,
          newFund: newFund,
          reason: pos.reason,
          sl: pos.sl,
          tp: pos.tp,
          patternDraw: pos.patternDraw || null
        });
        if (stateObj.closedTrades.length > 220) stateObj.closedTrades.length = 220;
        if (typeof scheduleReplayBankUiSync === 'function') scheduleReplayBankUiSync(false, rbBankTake > 0);
      }
      delete stateObj.openByStrat[sid];
    }

    /* Helper: Step-by-Step Trailing SL Ladder (1:2 -> 1:1, 1:3 -> 1:2, 1:4 -> 1:3, 1:N -> 1:(N-1)) */
    function rbApplyStepTslUpgrade(pos, favPx, dec) {
      if (!pos) return false;
      var riskR = Math.max(0.01, Number(pos.initRisk) || 1);
      var isLong = pos.side === 'long';
      var gainPts = isLong ? (favPx - pos.entry) : (pos.entry - favPx);
      var rMult = gainPts / riskR;
      if (rMult > (pos.maxR || 0)) pos.maxR = rMult;
      /* STRICT v29 RULE: Minimum 1:3 target required before ANY lock!
         Once price hits >= 1:3.0, lock 1:3.0 immediately and trail unlimitedly (1:3 -> 1:3.5 -> 1:4 -> 1:6 -> 1:10+)! */
      if (pos.maxR >= 3.0) {
        var lockR = Math.max(3.0, Math.floor((pos.maxR - 0.75) * 2) / 2);
        if (lockR > (pos.tslStep || 0)) {
          pos.tslStep = lockR;
          pos.tslPx = Number((isLong ? (pos.entry + lockR * riskR) : (pos.entry - lockR * riskR)).toFixed(dec));
          pos.sl = pos.tslPx;
          var nextDispR = Math.max(4, Math.floor(pos.maxR) + 2);
          pos.tp = Number((isLong ? (pos.entry + nextDispR * riskR) : (pos.entry - nextDispR * riskR)).toFixed(dec));
          pos.trailMoves = (pos.trailMoves || 0) + 1;
          return true;
        }
      }
      return false;
    }

    function rbStepBarOnState(stateObj, bars, idx, symObj, stArr, recordLog, st100Arr) {
      var curBar = bars[idx];
      var dec = symObj.dec || 1;
      var buf = symObj.slBuf || 10;
      var openMap = stateObj.openByStrat;
      var statsMap = stateObj.statsByStrat;
      var useStepTsl = (rplBot.stepTslEnabled !== false);

      /* A. Manage open positions (LIQ + Step-TSL 1:2->1:1, 1:3->1:2, 1:4->1:3 + Reversal Hold before 1:2) */
      for (var sIdx = 0; sIdx < RB_STRAT_META.length; sIdx++) {
        var sid = RB_STRAT_META[sIdx].id;
        var pos = openMap[sid];
        if (!pos) continue;
        var isLong = pos.side === 'long';
        var isPost = curBar.time > pos.entryTime;
        var hiCheck = isPost ? curBar.high : curBar.close;
        var loCheck = isPost ? curBar.low  : curBar.close;

        /* 1. Manage Open Position:
              - For Supertrend (100,1) pureStLoop: STRICT NO SL, NO TSL, NO SHORT TP -> ONLY Isolated LIQ (25% margin) or ST Close Flip!
              - For DSMAUTOBOT: Full SL/TP/TSL + Isolated LIQ! */
        var hit = null;
        var exitP = curBar.close;
        if (pos.pureStLoop) {
          if (isLong && loCheck <= pos.liqPx) { hit = 'LIQ'; exitP = pos.liqPx; }
          else if (!isLong && hiCheck >= pos.liqPx) { hit = 'LIQ'; exitP = pos.liqPx; }
        } else if (isLong) {
          if (pos.tslStep >= 1 && pos.tslPx !== null && loCheck <= pos.tslPx) {
            hit = 'TSL_STEP'; exitP = pos.tslPx;
          } else if (loCheck <= pos.liqPx) {
            hit = 'LIQ'; exitP = pos.liqPx;
          } else if (pos.tslStep === 0 && loCheck <= pos.sl) {
            hit = 'SL'; exitP = pos.sl;
          } else if (!useStepTsl && hiCheck >= pos.tp) {
            hit = 'TP'; exitP = pos.tp;
          }
        } else {
          if (pos.tslStep >= 1 && pos.tslPx !== null && hiCheck >= pos.tslPx) {
            hit = 'TSL_STEP'; exitP = pos.tslPx;
          } else if (hiCheck >= pos.liqPx) {
            hit = 'LIQ'; exitP = pos.liqPx;
          } else if (pos.tslStep === 0 && hiCheck >= pos.sl) {
            hit = 'SL'; exitP = pos.sl;
          } else if (!useStepTsl && loCheck <= pos.tp) {
            hit = 'TP'; exitP = pos.tp;
          }
        }

        if (hit) {
          rbSettleClosedPos(stateObj, sid, pos, exitP, curBar.time, hit, recordLog);
          continue;
        }

        /* v47: No 1.5R breakeven lock, no step-TSL — DSM AI waits cleanly for Measured TP or SL; SuperTrend waits for Opposite Signal! */
      }

      /* B. Scan v47 Bots (DSM AI Trendline Breakout + SuperTrend Own-Signal Flip) -> 100% Full Account Balance! */
      if (!st100Arr && typeof computeSupertrend100_1 === 'function') st100Arr = computeSupertrend100_1(bars, symObj.id);
      var sigs = rbDetectSignalsAt(bars, idx, symObj.id, stArr, st100Arr);
      for (var k = 0; k < sigs.length; k++) {
        var sg = sigs[k];
        var stObj = statsMap[sg.stratId];
        if (!stObj) continue;

        /* SuperTrend Flip-Reverse: immediately cut opposite position and enter new direction! */
        if (openMap[sg.stratId]) {
          if (sg.isStFlip && openMap[sg.stratId].side !== sg.side) {
            rbSettleClosedPos(stateObj, sg.stratId, openMap[sg.stratId], Number(curBar.close.toFixed(dec)), curBar.time, 'FLIP', recordLog);
          } else {
            continue;
          }
        }
        if (stObj.lastBarT === curBar.time) continue;
        if (sg.levelKey && stObj.lastPatLevelKey === sg.levelKey && stObj.lastPatSide === sg.side && (idx - (stObj.lastPatIdx || -99)) <= 5) continue;

        stObj.lastEvalIdx = idx;
        var entryPx = Number(curBar.close.toFixed(dec));
        rplBot.optUnder100Mode = false;
        rplBot.replayInstMode = 'futures';

        /* 100% Full Balance Deployment (NO DD Lock, NO Cooldown, NO 0.25% Cap!) */
        var ord = rbCalcRealDeltaOrder(stObj.fund, entryPx, rplBot.leverage, symObj, rplBot.autoLevBoost !== false);
        if (!ord || ord.lots < 1) {
          stObj.status = 'LOW_FUND';
          continue;
        }

        var isPureSt = !!sg.pureStLoop;
        var posSl = isPureSt ? null : Number(sg.exactSl);
        var posTp = isPureSt ? null : Number(sg.exactTp);
        var riskR = (!isPureSt && isFinite(posSl)) ? Math.max(0.01, Math.abs(entryPx - posSl)) : Math.max(0.01, entryPx * 0.01);
        var rrVal = (!isPureSt && isFinite(posTp)) ? Number((Math.abs(posTp - entryPx) / riskR).toFixed(2)) : 0;
        var liqPx = Number((sg.side === 'long' ? entryPx * (1 - ord.liqPct) : entryPx * (1 + ord.liqPct)).toFixed(dec));

        if (ord.lots > stObj.maxLotsUsed) stObj.maxLotsUsed = ord.lots;
        stObj.lastLev = ord.lev;
        stObj.lastLiqPct = ord.liqPct;
        stObj.status = 'ACTIVE';

        openMap[sg.stratId] = {
          stratId: sg.stratId,
          side: sg.side,
          isOptSim: false,
          pureStLoop: isPureSt,
          beLocked: false,
          rrMult: rrVal,
          lots: ord.lots,
          lotSize: ord.lotSize,
          leverage: ord.lev,
          usedImInr: ord.usedImInr,
          usedFeeUsd: ord.usedFeeUsd,
          usedTotalInr: ord.usedTotalInr,
          entry: entryPx,
          entryTime: curBar.time,
          sl: posSl,
          tp: posTp,
          liqPx: liqPx,
          initRisk: riskR,
          tslStep: 0,
          tslPx: null,
          maxR: 0,
          trailMoves: 0,
          reason: sg.reason + ' · 100% फंड (' + ord.lots + 'L·' + ord.lev + 'x)',
          patternDraw: sg.patternDraw || null
        };
        stObj.lastBarT = curBar.time;
        stObj.lastPatLevelKey = sg.levelKey || 0;
        stObj.lastPatSide = sg.side;
        stObj.lastPatIdx = idx;
      }
    }

    /* Called on every Replay tick (live TP/SL/LIQ snap) AND on exact Candle Close (100% Parity with 4-TF Matrix) */
    function onReplayAutoBotTick(curBar, isCandleClose) {
      if (typeof window.dsmautospOnReplayTick === 'function') {
        window.dsmautospOnReplayTick(curBar, isCandleClose);
      }
      return;
      if (!replayState.active || !rplBot.enabled || !curBar || candles.length < 6) return;
      var s = getSymObj();
      /* Use latest CLOSED bar (skip unfinished live-forming Ghost Renko brick!) */
      var idx = candles.length - 1;
      if (candles[idx] && candles[idx].isLiveForming && idx > 2) idx = idx - 1;
      var closedB = candles[idx];
      var evalKey = closedB ? (closedB.time + '_' + idx) : '';
      if (isCandleClose || (evalKey && evalKey !== rplBot.lastBarTimeProcessed)) {
        if (evalKey && evalKey !== rplBot.lastBarTimeProcessed) {
          rplBot.lastBarTimeProcessed = evalKey;
          if (rplBot.startTimeSec > 0 && closedB.time >= rplBot.startTimeSec) {
            rplBot.done14dBars = Math.min(rplBot.total14dBars || 999999, rplBot.done14dBars + 1);
          }
          var stArr = (supertrendCache.length === candles.length) ? supertrendCache : computeAutoSupertrend(candles);
          var st100ArrNow = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(candles, s.id) : null;
          rbStepBarOnState(rplBot, candles, idx, s, stArr, true, st100ArrNow);
        }
      }
      if (!isCandleClose) {
        /* Instant intra-candle live tick check: Step-TSL Upgrade (1:2->1:1, 1:3->1:2, 1:4->1:3) + Locked TSL / LIQ Hit */
        var decTick = s.dec || 1;
        var useStepTick = (rplBot.stepTslEnabled !== false);
        for (var i = 0; i < RB_STRAT_META.length; i++) {
          var sid = RB_STRAT_META[i].id;
          var pos = rplBot.openByStrat[sid];
          if (!pos || curBar.time <= pos.entryTime) continue;
          var isLong = pos.side === 'long';
          if (!pos.pureStLoop && useStepTick) rbApplyStepTslUpgrade(pos, curBar.close, decTick);
          var hit = null;
          var exP = curBar.close;
          if (pos.pureStLoop) {
            if (isLong && curBar.close <= pos.liqPx) { hit = 'LIQ'; exP = pos.liqPx; }
            else if (!isLong && curBar.close >= pos.liqPx) { hit = 'LIQ'; exP = pos.liqPx; }
          } else if (isLong) {
            if (pos.tslStep >= 1 && pos.tslPx !== null && curBar.close <= pos.tslPx) { hit = 'TSL_STEP'; exP = pos.tslPx; }
            else if (curBar.close <= pos.liqPx) { hit = 'LIQ'; exP = pos.liqPx; }
            else if (!pos.pureStLoop && pos.tslStep === 0 && curBar.close <= pos.sl) { hit = 'SL'; exP = pos.sl; }
            else if (!useStepTick && !pos.pureStLoop && curBar.close >= pos.tp) { hit = 'TP'; exP = pos.tp; }
          } else {
            if (pos.tslStep >= 1 && pos.tslPx !== null && curBar.close >= pos.tslPx) { hit = 'TSL_STEP'; exP = pos.tslPx; }
            else if (curBar.close >= pos.liqPx) { hit = 'LIQ'; exP = pos.liqPx; }
            else if (!pos.pureStLoop && pos.tslStep === 0 && curBar.close >= pos.sl) { hit = 'SL'; exP = pos.sl; }
            else if (!useStepTick && !pos.pureStLoop && curBar.close <= pos.tp) { hit = 'TP'; exP = pos.tp; }
          }
          if (hit) {
            rbSettleClosedPos(rplBot, sid, pos, exP, curBar.time, hit, true);
          }
        }
      }
      if (typeof scheduleReplayBankUiSync === 'function') scheduleReplayBankUiSync(false, false);
      if (rplBot.panelOpen && !rplBot.matrixBusy) renderReplayBotPanel();
    }

    function drawReplayAutoBotOverlay(ctx, b) {
      if (typeof window.dsmautospDrawReplayOverlay === 'function') {
        window.dsmautospDrawReplayOverlay(ctx, b);
      }
      return;
      if (!replayState.active || (!rplBot.enabled && !rplBot.closedTrades.length)) return;
      var s = getSymObj();
      var livePx = (candles.length ? candles[candles.length - 1].close : (s.price || s.seed));

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, b.plotW, b.plotH); ctx.clip();

      function drawV61ReplayPattern(pd) {
        if (!pd) return;
        ctx.save();
        if ((pd.kind === 'trendline' || pd.kind === 'double') && pd.pts && pd.pts.length >= 2) {
          var scr = [];
          for (var pi = 0; pi < pd.pts.length; pi++) {
            var sx = timeToX(pd.pts[pi].t), sy = priceToY(pd.pts[pi].p);
            if (sx !== null && sy !== null) scr.push({ x: sx, y: sy });
          }
          if (scr.length >= 2) {
            ctx.strokeStyle = '#FFE047';
            ctx.lineWidth = 2.0;
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.moveTo(scr[0].x, scr[0].y);
            for (var si = 1; si < scr.length; si++) ctx.lineTo(scr[si].x, scr[si].y);
            ctx.stroke();
            scr.forEach(function(ptP) {
              ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.arc(ptP.x, ptP.y, 4, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 1.8; ctx.stroke();
            });
            ctx.fillStyle = '#FFE047';
            ctx.font = '900 9px sans-serif';
            ctx.fillText(pd.label || 'पैटर्न', scr[scr.length - 1].x - 36, Math.max(14, scr[scr.length - 1].y - 8));
          }
        } else if (pd.kind === 'liq' && isFinite(pd.level)) {
          var lx1 = timeToX(pd.t1), lx2 = timeToX(pd.t2), ly = priceToY(pd.level);
          if (ly !== null) {
            ctx.strokeStyle = '#00E5FF'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.moveTo(lx1 !== null ? lx1 : 10, ly); ctx.lineTo(lx2 !== null ? lx2 + 24 : b.plotW - 10, ly); ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#00E5FF'; ctx.font = '900 9px sans-serif';
            ctx.fillText(pd.label || 'एसएल स्वीप', (lx2 !== null ? lx2 : 40) - 34, Math.max(14, ly - 5));
          }
        } else if (pd.kind === 'ob') {
          var ox1 = timeToX(pd.t1), ox2 = timeToX(pd.t2), oy1 = priceToY(pd.high), oy2 = priceToY(pd.low);
          if (ox1 !== null && oy1 !== null && oy2 !== null) {
            var ow = Math.max(28, ((ox2 !== null ? ox2 : ox1 + 28) - ox1) + 22);
            ctx.fillStyle = 'rgba(255, 224, 71, 0.14)'; ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 1.4;
            ctx.fillRect(ox1, Math.min(oy1, oy2), ow, Math.max(8, Math.abs(oy2 - oy1)));
            ctx.strokeRect(ox1, Math.min(oy1, oy2), ow, Math.max(8, Math.abs(oy2 - oy1)));
            ctx.fillStyle = '#FFE047'; ctx.font = '900 8.8px sans-serif';
            ctx.fillText(pd.label || 'ऑर्डर ब्लॉक', ox1 + 2, Math.max(14, Math.min(oy1, oy2) - 4));
          }
        }
        ctx.restore();
      }

      var closed = rplBot.closedTrades;
      var maxClosed = Math.min(closed.length, 12);
      ctx.font = '900 8.5px ui-monospace, monospace';
      for (var ci = 0; ci < maxClosed; ci++) {
        var tr = closed[ci];
        if (tr.patternDraw) drawV61ReplayPattern(tr.patternDraw);
        var ex = timeToX(tr.entryTime), ey = priceToY(tr.entry);
        var xx = timeToX(tr.exitTime),  xy = priceToY(tr.exit);
        if (ex === null || ey === null) continue;
        var win = tr.pnlInr >= 0;
        var boxWCl = (xx !== null && xx > ex + 10) ? Math.min(180, xx - ex) : 34;
        if (isFinite(tr.tp) && tr.tp > 0 && isFinite(tr.sl) && tr.sl > 0) {
          var tpYCl = priceToY(tr.tp), slYCl = priceToY(tr.sl);
          if (tpYCl !== null && slYCl !== null) {
            ctx.fillStyle = 'rgba(0, 255, 170, 0.13)';
            ctx.fillRect(ex, Math.min(ey, tpYCl), boxWCl, Math.abs(tpYCl - ey));
            ctx.fillStyle = 'rgba(255, 51, 85, 0.14)';
            ctx.fillRect(ex, Math.min(ey, slYCl), boxWCl, Math.abs(slYCl - ey));
            ctx.strokeStyle = '#00FFAA'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(ex, tpYCl); ctx.lineTo(ex + boxWCl, tpYCl); ctx.stroke();
            ctx.strokeStyle = '#FF3355';
            ctx.beginPath(); ctx.moveTo(ex, slYCl); ctx.lineTo(ex + boxWCl, slYCl); ctx.stroke();
          }
        }
        ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + boxWCl, ey); ctx.stroke();
        if (xx !== null && xy !== null) {
          ctx.fillStyle = win ? '#00FFAA' : '#FF3355';
          ctx.beginPath(); ctx.arc(xx, xy, 3.6, 0, Math.PI * 2); ctx.fill();
        }
      }

      if (rplBot.openByStrat && rplBot.openByStrat.dsmautobot) {
        var actRb = rplBot.openByStrat.dsmautobot;
        if (actRb.patternDraw) drawV61ReplayPattern(actRb.patternDraw);
        var aEx = timeToX(actRb.entryTime), aEy = priceToY(actRb.entry);
        var aTpY = isFinite(actRb.tp) ? priceToY(actRb.tp) : null;
        var aSlY = isFinite(actRb.sl) ? priceToY(actRb.sl) : null;
        if (aEx !== null && aEy !== null && aTpY !== null && aSlY !== null) {
          var aW = Math.max(48, Math.min(b.plotW - aEx - 10, 140));
          ctx.fillStyle = 'rgba(0, 255, 170, 0.22)';
          ctx.fillRect(aEx, Math.min(aEy, aTpY), aW, Math.abs(aTpY - aEy));
          ctx.fillStyle = 'rgba(255, 51, 85, 0.22)';
          ctx.fillRect(aEx, Math.min(aEy, aSlY), aW, Math.abs(aSlY - aEy));
          ctx.strokeStyle = '#00FFAA'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(aEx, aTpY); ctx.lineTo(aEx + aW, aTpY); ctx.stroke();
          ctx.strokeStyle = '#FF3355'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(aEx, aSlY); ctx.lineTo(aEx + aW, aSlY); ctx.stroke();
          ctx.strokeStyle = '#FFE047'; ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.moveTo(aEx, aEy); ctx.lineTo(aEx + aW, aEy); ctx.stroke();
          ctx.fillStyle = '#00FFAA'; ctx.font = '900 8.8px ui-monospace, monospace';
          ctx.fillText('TP ' + actRb.tp, aEx + 4, aTpY - 3);
          ctx.fillStyle = '#FF4D6A';
          ctx.fillText('SL ' + actRb.sl, aEx + 4, aSlY + 10);
        }
      }

      var rowOffset = 0;
      for (var i = 0; i < RB_STRAT_META.length; i++) {
        var m = RB_STRAT_META[i];
        var pos = rplBot.openByStrat[m.id];
        if (!pos) continue;
        var eX = timeToX(pos.entryTime);
        var eY = priceToY(pos.entry);
        var tpY = (pos.tp !== null && isFinite(pos.tp)) ? priceToY(pos.tp) : null;
        var slY = (pos.sl !== null && isFinite(pos.sl)) ? priceToY(pos.sl) : null;
        if (eY === null) continue;
        var xStart = (eX !== null && isFinite(eX)) ? Math.max(4, Math.min(b.plotW - 24, eX)) : 10;
        var isLong = pos.side === 'long';
        var curTBar = candles.length ? candles[candles.length - 1].time : pos.entryTime;
        var uInr = rbCalcPositionPnl(pos, livePx, curTBar).netInr;

        if (tpY !== null) {
          ctx.fillStyle = 'rgba(0, 255, 170, 0.05)';
          ctx.fillRect(xStart, Math.min(eY, tpY), b.plotW - xStart, Math.abs(tpY - eY));
          ctx.strokeStyle = 'rgba(0, 255, 170, 0.78)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(xStart, tpY); ctx.lineTo(b.plotW, tpY); ctx.stroke();
          ctx.setLineDash([]);
        }
        if (slY !== null) {
          ctx.fillStyle = 'rgba(255, 51, 85, 0.05)';
          ctx.fillRect(xStart, Math.min(eY, slY), b.plotW - xStart, Math.abs(slY - eY));
          ctx.strokeStyle = pos.trailMoves > 0 ? '#FFE047' : 'rgba(255, 51, 85, 0.80)';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(xStart, slY); ctx.lineTo(b.plotW, slY); ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.strokeStyle = m.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(xStart, eY); ctx.lineTo(b.plotW, eY); ctx.stroke();

        var tslTag = pos.tslStep >= 1 ? (' 🛡1:' + pos.tslStep) : (pos.pureStLoop ? ' 🔄' : '');
        var tag = '🤖 ' + m.short + ' ' + (isLong ? '▲L' : '▼S') + ' ' + pos.lots + 'L' + tslTag + ' ' + fmtSignedInr(uInr);
        ctx.font = '900 9px ui-monospace, monospace';
        var tw = ctx.measureText(tag).width + 12;
        var bx = Math.max(8, Math.min(b.plotW - tw - 8, b.plotW - tw - 10));
        var by = Math.max(46, Math.min(b.plotH - 28, eY - 10 + (rowOffset * 18)));
        rowOffset++;
        ctx.fillStyle = 'rgba(2, 4, 8, 0.94)';
        ctx.fillRect(bx, by, tw, 17);
        ctx.strokeStyle = uInr >= 0 ? '#00FFAA' : '#FF3355';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, by, tw, 17);
        ctx.fillStyle = uInr >= 0 ? '#00FFAA' : '#FF4D6A';
        ctx.fillText(tag, bx + 6, by + 11.5);
      }

      ctx.restore();
    }

    function rbGetRankedStrategies(statsMap, openMap, symObj, livePx) {
      var arr = [];
      for (var i = 0; i < RB_STRAT_META.length; i++) {
        var meta = RB_STRAT_META[i];
        var st = statsMap[meta.id] || {
          startFund: rplBot.startFundInr, fund: rplBot.startFundInr, status: 'READY',
          tslSaves: 0, liqHits: 0, maxLotsUsed: 0, trades: 0, wins: 0, losses: 0, pnlInr: 0, grossWin: 0, grossLoss: 0, maxDd: 0
        };
        var openPos = openMap ? openMap[meta.id] : null;
        var floatInr = 0;
        if (openPos && isFinite(livePx) && livePx > 0) {
          var curTNow = candles.length ? candles[candles.length - 1].time : openPos.entryTime;
          floatInr = rbCalcPositionPnl(openPos, livePx, curTNow).netInr;
        }
        var bankLocked = Number(st.bankLockedInr || 0);
        var pocketReload = Number(st.pocketReloadedInr || 0);
        var bankReload = Number(st.bankReloadedInr || 0);
        var totalInvested = Number((st.startFund + pocketReload).toFixed(2));
        var liveFund = Math.max(0, Number((st.fund + floatInr).toFixed(2)));
        var totalWorth = Number((liveFund + bankLocked).toFixed(2));
        var totalInr = Number((totalWorth - totalInvested).toFixed(2)); /* असली शुद्ध लाभ = (बैंक + खाता) - (शुरुआती + जेब रीलोड)! */
        var winRate = st.trades > 0 ? ((st.wins / st.trades) * 100) : 0;
        var nextOrd = (isFinite(livePx) && livePx > 0) ? rbCalcRealDeltaOrder(st.fund, livePx, rplBot.leverage, symObj, rplBot.autoLevBoost) : { lots: 0, lev: rplBot.leverage, liqPct: 0.0375, boosted: false };
        arr.push({
          id: meta.id, name: meta.name, short: meta.short, color: meta.color,
          startFund: st.startFund, fund: st.fund, liveFund: liveFund,
          bankLocked: bankLocked, totalWorth: totalWorth, bankWithdrawCount: st.bankWithdrawCount || 0,
          nextLots: nextOrd.lots,
          nextLev: nextOrd.lev,
          nextLiqPct: nextOrd.liqPct,
          nextBoosted: !!nextOrd.boosted,
          maxLotsUsed: st.maxLotsUsed || 0,
          tslSaves: st.tslSaves || 0,
          liqHits: st.liqHits || 0,
          bankPendingInr: Number(st.bankPendingInr || 0),
          compChance1Inr: Number(st.compChance1Inr || 0),
          compChance2Inr: Number(st.compChance2Inr || 0),
          activeChanceSlot: Number(st.activeChanceSlot || 0),
          zeroCount: st.zeroCount || 0,
          totalReloadedInr: st.totalReloadedInr || 0,
          pocketReloadedInr: pocketReload,
          bankReloadedInr: bankReload,
          totalInvestedInr: totalInvested,
          feesInr: Number(st.feesInr || 0),
          fundingInr: Number(st.fundingInr || 0),
          maxDdPct: Number(st.maxDdPct || 0),
          curDdPct: Number(st.curDdPct || 0),
          ddHalted: !!st.ddHalted,
          ddSkips: Number(st.ddSkips || 0),
          qualified: Number(st.maxDdPct || 0) <= DSM_DD_QUALIFY_MAX,
          status: st.status,
          trades: st.trades, wins: st.wins, losses: st.losses, winRate: winRate,
          realizedInr: st.pnlInr, floatInr: floatInr, totalInr: totalInr,
          maxDd: st.maxDd || 0, openPos: openPos
        });
      }
      arr.sort(function(a, b) {
        if (b.totalWorth !== a.totalWorth) return b.totalWorth - a.totalWorth;
        return b.winRate - a.winRate;
      });
      return arr;
    }

    window.start14DayReplayAutoBot = async function(tfId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (rplBot.loading || rplBot.matrixBusy) return;
      var useTf = tfId || rplBot.selectedTf || '1h';
      rplBot.selectedTf = useTf;
      rplBot.startFundInr = Math.min(RB_MAX_FUND_INR, Math.max(100, Number(rplBot.startFundInr) || 500));
      rplBot.loading = true;
      var rTagLbl = rplBot.rangeMode === '2025_1y' ? '2025 (1 साल)' : (rplBot.rangeMode === '2025_now' ? '2025→आज' : '14 दिन');
      rplBot.loadingMsg = useTf + ' पर ' + rTagLbl + ' की असली डेल्टा कैंडल लोड हो रही हैं...';
      syncReplayBotChrome();
      renderReplayBotPanel();

      if (currentTf !== useTf && TF_MAP[useTf]) {
        currentTf = useTf;
        try { window.__dsmLS.setItem('dsm_clean_tf_v1', currentTf); } catch (e) {}
        if (typeof elTfMiniLbl !== 'undefined' && elTfMiniLbl) elTfMiniLbl.textContent = currentTf;
        if (typeof elTfPopCur !== 'undefined' && elTfPopCur) elTfPopCur.textContent = currentTf;
        if (typeof renderTfGrid === 'function') renderTfGrid();
      if (typeof syncChartTypeUi === 'function') syncChartTypeUi();
      }

      var symObj = getSymObj();
      var res = await fetchExact14DayCandles(symObj, useTf);
      rplBot.loading = false;
      rplBot.loadingMsg = '';

      if (!res || !res.bars || res.bars.length < 36) {
        showSmartToast('14 दिन का डेटा लोड नहीं हो सका');
        syncReplayBotChrome();
        renderReplayBotPanel();
        return;
      }

      replayState.active = true;
      replayState.allCandles = res.bars.slice();
      if (!replayState.speed || replayState.speed === 'real') replayState.speed = '1';
      var total14d = res.bars.length - 1 - res.cutIdx;
      rbResetSession(total14d, res.bars[res.cutIdx].time);
      rplBot.enabled = true;

      commitReplayCutAt(res.cutIdx);
      syncReplayBotChrome();
      renderReplayBotPanel();
      var rTagDone = rplBot.rangeMode === '2025_1y' ? '2025 (1 साल)' : (rplBot.rangeMode === '2025_now' ? '2025→आज' : '14 दिन');
      showSmartToast('🔄 ' + rTagDone + ' (' + useTf + ' · ' + total14d + ' कैंडल · ' + rplBot.leverage + 'x · ' + res.src + ') शुरू!');
    };
    window.start7DayReplayAutoBot = window.start14DayReplayAutoBot;

    window.fastForward14DayReplay = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active || !replayState.futureCandles.length) {
        window.start14DayReplayAutoBot(rplBot.selectedTf, null).then(function() {
          setTimeout(function() { window.fastForward14DayReplay(); }, 180);
        });
        return;
      }
      pauseReplayTimer();
      replayState.phase = 'paused';
      rplBot.enabled = true;
      rplBot.fastRunning = true;
      syncReplayBotChrome();

      if (replayState.curTarget) {
        var t = replayState.curTarget;
        var cur = candles[candles.length - 1];
        cur.high = t.high; cur.low = t.low; cur.close = t.close; cur.volume = t.volume;
        replayState.curTarget = null;
        replayState.tickPath = [];
        replayState.tickIdx = 0;
      }

      var symObj = getSymObj();
      var startLen = candles.length;
      while (replayState.futureCandles.length) {
        var nxt = replayState.futureCandles.shift();
        candles.push(nxt);
      }
      var stArr = computeAutoSupertrend(candles);
      var st100Arr = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(candles, symObj.id) : null;
      for (var i = Math.max(26, startLen); i < candles.length; i++) {
        rbStepBarOnState(rplBot, candles, i, symObj, stArr, true, st100Arr);
        if (rplBot.startTimeSec > 0 && candles[i].time >= rplBot.startTimeSec) {
          rplBot.done14dBars = Math.min(rplBot.total14dBars || candles.length, rplBot.done14dBars + 1);
        }
      }
      rplBot.lastBarTimeProcessed = candles[candles.length - 1].time;
      rplBot.fastRunning = false;

      supertrendCache = stArr;
      var lastB = candles[candles.length - 1];
      symObj.price = lastB.close;
      if (lwChart && candleSeries) {
        candleSeries.setData(candles.map(function(b) { return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }; }));
        syncMainVolumeAll();
      }
      updateHudTop();
      updateHudCandle(lastB);
      updateLiveOverlay();
      renderDrawings();
      updateReplayBarUi();
      syncReplayBotChrome();
      renderReplayBotPanel();

      var ranked = rbGetRankedStrategies(rplBot.statsByStrat, rplBot.openByStrat, symObj, lastB.close);
      if (typeof scheduleReplayBankUiSync === 'function') scheduleReplayBankUiSync(true, true);
      showSmartToast('🏆 14D टेस्ट पूरा! #1: ' + ranked[0].name + ' (₹' + rplBot.startFundInr + ' → ₹' + ranked[0].totalWorth.toFixed(0) + ' · बैंक ₹' + Math.round(ranked[0].bankLocked || 0) + ')');
    };
    window.fastForward7DayReplay = window.fastForward14DayReplay;

    /* ================= DEDICATED REPLAY COMPOUNDING BANK (1x TO 5000x LIVE SYNC) ================= */
    function getReplayBankTotals(tabKey) {
      var tab = tabKey || rplBot.bankTab || 'all';
      var symObj = getSymObj();
      var livePx = candles.length ? candles[candles.length - 1].close : (symObj.price || symObj.seed);
      var ranked = rbGetRankedStrategies(rplBot.statsByStrat, rplBot.openByStrat, symObj, livePx);

      var locked = 0, active = 0, start = 0, pocketRel = 0, bankRel = 0, pending = 0, feesTot = 0, fundTot = 0, zeros = 0, withdrawals = 0, trades = 0, wins = 0;
      for (var i = 0; i < ranked.length; i++) {
        var r = ranked[i];
        if (tab !== 'all' && r.id !== tab) continue;
        locked += Number(r.bankLocked || 0);
        active += Number(r.liveFund || 0);
        start  += Number(r.startFund || rplBot.startFundInr || 2000);
        pocketRel += Number(r.pocketReloadedInr || 0);
        bankRel += Number(r.bankReloadedInr || 0);
        pending += Number(r.bankPendingInr || 0);
        feesTot += Number(r.feesInr || 0);
        fundTot += Number(r.fundingInr || 0);
        zeros += Number(r.zeroCount || 0);
        withdrawals += Number(r.bankWithdrawCount || 0);
        trades += Number(r.trades || 0);
        wins   += Number(r.wins || 0);
      }
      var totalInvested = Number((start + pocketRel).toFixed(2));
      var netWorth = Number((locked + active).toFixed(2));
      var trueNetProfit = Number((netWorth - totalInvested).toFixed(2));
      var growthPct = totalInvested > 0 ? ((trueNetProfit / totalInvested) * 100) : 0;
      var winRate = trades > 0 ? Math.round((wins / trades) * 100) : 0;
      return {
        tab: tab,
        lockedInr: Number(locked.toFixed(2)),
        activeFundInr: Number(active.toFixed(2)),
        startFundInr: Number(start.toFixed(2)),
        pocketReloadedInr: Number(pocketRel.toFixed(2)),
        bankReloadedInr: Number(bankRel.toFixed(2)),
        totalInvestedInr: totalInvested,
        pendingInr: Number(pending.toFixed(2)),
        feesInr: Number(feesTot.toFixed(2)),
        fundingInr: Number(fundTot.toFixed(2)),
        zeroCount: zeros,
        netWorthInr: netWorth,
        trueNetProfitInr: trueNetProfit,
        growthPct: growthPct,
        withdrawals: withdrawals,
        trades: trades,
        wins: wins,
        winRate: winRate,
        ranked: ranked
      };
    }

    function syncReplayBankHandleNow(pulseHit) {
      var elTxt = document.getElementById('dsmReplayBankHandleTxt');
      var elH = document.getElementById('dsmReplayBankPullHandle');
      if (!elTxt) return;
      var tot = getReplayBankTotals('all');
      var rLock = Number(tot.lockedInr || 0);
      elTxt.textContent = rLock >= 100000 ? ('₹' + (rLock / 100000).toFixed(1) + 'L') : ('₹' + Math.round(rLock).toLocaleString('en-IN'));
      if (elH) {
        elH.classList.toggle('open', !!rplBot.bankOpen);
        elH.classList.toggle('running', !!(replayState.active && replayState.phase === 'playing' && rplBot.enabled));
        if (pulseHit) {
          elH.classList.add('pulse-hit');
          setTimeout(function() { if (elH) elH.classList.remove('pulse-hit'); }, 320);
        }
      }
    }

    function scheduleReplayBankUiSync(forceNow, pulseHit) {
      var now = Date.now();
      if (forceNow || (now - (rplBot.bankLastUiMs || 0) >= 80)) {
        rplBot.bankLastUiMs = now;
        if (rplBot.bankUiTimer) { clearTimeout(rplBot.bankUiTimer); rplBot.bankUiTimer = null; }
        syncReplayBankHandleNow(pulseHit);
        if (rplBot.bankOpen) renderReplayBankDrawer();
        return;
      }
      if (!rplBot.bankUiTimer) {
        rplBot.bankUiTimer = setTimeout(function() {
          rplBot.bankUiTimer = null;
          rplBot.bankLastUiMs = Date.now();
          syncReplayBankHandleNow(pulseHit);
          if (rplBot.bankOpen) renderReplayBankDrawer();
        }, 85);
      }
    }

    function renderReplayBankDrawer() {
      var body = document.getElementById('dsmReplayBankBody');
      if (!body) return;
      var curTab = rplBot.bankTab || 'all';
      ['all', 'dsmautobot', 'st1001'].forEach(function(k) {
        var b = document.getElementById('rbnkTab_' + k);
        if (b) b.classList.toggle('active', curTab === k);
      });

      var curSpd = replayState.speed === 'real' ? 1 : (Number(replayState.speed) || 1);
      var subEl = document.getElementById('rbnkHeadSub');
      if (subEl) {
        var rmLbl = 'शुद्ध फ्यूचर्स ' + rplBot.leverage + 'x · दोनों बॉट ज़ीरो शक्ति (स्टैंड-बाय)';
        subEl.textContent = 'गति ' + curSpd + 'x · ' + rmLbl + ' · 33.33% × 3 · न्यूनतम ₹500 बैंक';
      }

      var tot = getReplayBankTotals(curTab);
      var rows = (rplBot.bankLedger || []).filter(function(r) {
        return curTab === 'all' || r.stratId === curTab;
      });

      var ledgerHtml = rows.length
        ? rows.slice(0, 80).map(function(r) {
            var isRelOut = (r.kind === 'BANK_RELOAD' || Number(r.withdrawnInr) < 0);
            return '<tr>' +
              '<td>' + fmtIstTime(r.tsSec) + '</td>' +
              '<td>' + r.stratShort + (isRelOut ? ' (बैंक→खाता रीलोड)' : (' (+' + r.roiPct + '%)')) + '<br><span style="color:#94A3B8;font-size:8px;">' + (isRelOut ? 'खाता ज़ीरो होने पर बैंक से भराई' : ('मार्जिन ₹' + Math.round(r.marginInr) + ' · शुद्ध लाभ +₹' + Math.round(r.profitInr))) + '</span></td>' +
              '<td style="color:' + (isRelOut ? '#FF9F1C' : '#00FFAA') + ';">' + (isRelOut ? '-' : '+') + '₹' + Math.round(Math.abs(r.withdrawnInr)).toLocaleString('en-IN') + '</td>' +
              '<td style="color:#FFE047;">₹' + Math.round(r.fundAfterInr).toLocaleString('en-IN') + '</td>' +
            '</tr>';
          }).join('')
        : '<tr><td colspan="4" style="text-align:center;color:#94A3B8;padding:14px;">अभी कोई रीप्ले निकासी दर्ज नहीं हुई है। 14 दिन रीप्ले शुरू करें — हर 200% मुनाफे पर 1/3 हिस्सा यहाँ लाइव जमा होगा!</td></tr>';

      var stratSplitHtml = '';
      if (curTab === 'all') {
        stratSplitHtml = '<div class="bnk-card">' +
          '<div class="bk-card-hd"><span style="color:#7CE8FF;">📊 दोनों रणनीतियों का अलग-अलग बैंक हिसाब</span></div>' +
          '<div class="bnk-split-grid">' +
          tot.ranked.map(function(it) {
            return '<div class="bnk-sbox" style="border-color:rgba(0,229,255,0.35);">' +
              '<span class="bnk-sk" style="color:#FFE047;">' + it.short + ' (' + it.trades + ' ट्रेड · ' + it.winRate.toFixed(0) + '%)</span>' +
              '<span class="bnk-sv up" style="font-size:12px;">🏦 बैंक: ₹' + Math.round(it.bankLocked || 0).toLocaleString('en-IN') + '</span>' +
              '<span style="display:block;font-size:9px;color:#CBD5E1;margin-top:2px;">सक्रिय खाता: ₹' + Math.round(it.liveFund).toLocaleString('en-IN') + ' (' + (it.bankWithdrawCount || 0) + ' विड्रॉल)</span>' +
              '<span style="display:block;font-size:8.5px;font-weight:900;margin-top:2px;color:#00FFAA;">⚡ 100% पूंजी सक्रिय</span>' +
            '</div>';
          }).join('') +
          '</div></div>';
      }

      body.innerHTML =
        '<div class="bnk-passbook replay">' +
          '<div class="bnk-pb-top">' +
            '<span style="color:#7CE8FF;">⏪ रीप्ले कम्पाउंडिंग बैंक पासबुक (' + curSpd + 'x लाइव)</span>' +
            '<span style="color:' + (tot.growthPct >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + (tot.growthPct >= 0 ? '+' : '') + tot.growthPct.toFixed(1) + '% कुल ग्रोथ</span>' +
          '</div>' +
          '<div>' +
            '<div style="font-size:9.5px;color:#CBD5E1;font-weight:800;">रीप्ले बैंक में सुरक्षित लॉक जमा (100% नुकसान में भी सुरक्षित)</div>' +
            '<div class="bnk-big-bal" style="color:#7CE8FF;">₹' + tot.lockedInr.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</div>' +
            '<div class="bnk-big-sub">' +
              '<span>≈ $' + (tot.lockedInr / USD_INR).toFixed(2) + ' USD · ' + tot.withdrawals + ' बार ऑटो निकासी</span>' +
              '<span style="color:#FFE047;">नेटवर्थ: ₹' + Math.round(tot.netWorthInr).toLocaleString('en-IN') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="bnk-split-grid">' +
            '<div class="bnk-sbox">' +
              '<span class="bnk-sk">सक्रिय खाता · बैंक कतार</span>' +
              '<span class="bnk-sv gold">₹' + tot.activeFundInr.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</span>' +
              '<span style="display:block;font-size:8.1px;color:#7CE8FF;margin-top:2px;">' + (curTab === 'all' ? ('कतार: ' + tot.ranked.map(function(x) { return x.short + ' ₹' + Math.round(x.bankPendingInr || 0); }).join(' + ') + ' (प्रति खाता ₹500)') : ('कतार: ₹' + Math.round(tot.pendingInr || 0) + ' / ₹500')) + '</span>' +
            '</div>' +
            '<div class="bnk-sbox">' +
              '<span class="bnk-sk">असली शुद्ध मुनाफा (रीलोड घटाकर)</span>' +
              '<span class="bnk-sv ' + (tot.trueNetProfitInr >= 0 ? 'up' : 'dn') + '" style="color:' + (tot.trueNetProfitInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(tot.trueNetProfitInr) + '</span>' +
              '<span style="display:block;font-size:8.4px;color:#CBD5E1;margin-top:2px;">' + tot.trades + ' ट्रेड · ' + tot.winRate + '% जीत (' + tot.wins + 'W/' + (tot.trades - tot.wins) + 'L)</span>' +
            '</div>' +
            '<div class="bnk-sbox">' +
              '<span class="bnk-sk">जेब से कुल पूंजी (शुरुआती + रीलोड)</span>' +
              '<span class="bnk-sv">₹' + Math.round(tot.totalInvestedInr).toLocaleString('en-IN') + '</span>' +
              '<span style="display:block;font-size:8.2px;color:#94A3B8;margin-top:2px;">शुरुआती ₹' + Math.round(tot.startFundInr) + ' + जेब ₹' + Math.round(tot.pocketReloadedInr) + '</span>' +
            '</div>' +
            '<div class="bnk-sbox">' +
              '<span class="bnk-sk">बैंक रीलोड · कुल चार्ज (फीस+फंडिंग)</span>' +
              '<span class="bnk-sv" style="color:#FF9F1C;">₹' + Math.round(tot.bankReloadedInr).toLocaleString('en-IN') + ' (' + tot.zeroCount + 'x ज़ीरो)</span>' +
              '<span style="display:block;font-size:8.2px;color:#FF8095;margin-top:2px;">फीस ₹' + Math.round(tot.feesInr) + ' + 8h फंडिंग ₹' + Math.round(tot.fundingInr) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        stratSplitHtml +

        '<div class="bnk-card">' +
          '<div class="bk-row" style="padding:5px 7px;">' +
            '<div>' +
              '<span class="bk-row-t">⚡ 33.33% ऑटो रीप्ले बैंक (न्यूनतम ₹500 · मैक्स असीमित)</span>' +
              '<span class="bk-row-s">1x से 5000x तक हर ट्रेड पर तुरंत बैंक लॉक + शेष खाता अपडेट</span>' +
            '</div>' +
            '<button class="bk-tog ' + (rplBot.bankAutoWithdraw !== false ? 'on' : '') + '" onclick="toggleReplayBankAutoRule(event)">' + (rplBot.bankAutoWithdraw !== false ? 'ON' : 'OFF') + '</button>' +
          '</div>' +
          '<div class="bnk-btn-row">' +
            '<button class="bnk-act-btn green" onclick="copyReplayBankStatement(event)">📋 रीप्ले पासबुक कॉपी</button>' +
            '<button class="bnk-act-btn gold" onclick="closeReplayBankDrawer(event);toggleReplayBotPanel(event);">🏆 14D रीप्ले पैनल</button>' +
          '</div>' +
        '</div>' +

        buildContractSpecsSectionHtml('replayBank', tot.activeFundInr, 'रीप्ले बैंक कॉन्ट्रैक्ट व ऑटो लॉट नियम', true) +
        '<div class="bnk-card">' +
          '<div class="bk-card-hd"><span style="color:#7CE8FF;">📜 रीप्ले बैंक विड्रॉल लेजर (' + rows.length + ' रसीदें)</span><span style="color:#94A3B8;font-size:8.6px;">समय · लाभ% · निकासी · शेष खाता</span></div>' +
          '<div class="bnk-ledger-wrap"><table class="bnk-tbl"><thead><tr><th>कैंडल समय</th><th>रणनीति / लाभ</th><th>बैंक जमा</th><th>शेष खाता</th></tr></thead><tbody>' + ledgerHtml + '</tbody></table></div>' +
        '</div>';
    }

    window.toggleReplayBankDrawer = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.toggleDsmBankDrawer === 'function') { window.toggleDsmBankDrawer(ev); return; }
      if (dsmBankOpen) window.closeDsmBankDrawer();
      rplBot.bankOpen = !rplBot.bankOpen;
      if (rplBot.bankOpen && typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept('replaybank');
      var bd = document.getElementById('dsmReplayBankBackdrop');
      if (bd) bd.classList.toggle('open', rplBot.bankOpen);
      if (rplBot.bankOpen) renderReplayBankDrawer();
      syncReplayBankHandleNow(false);
    };

    window.closeReplayBankDrawer = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.bankOpen = false;
      var bd = document.getElementById('dsmReplayBankBackdrop');
      if (bd) bd.classList.remove('open');
      syncReplayBankHandleNow(false);
    };

    window.setReplayBankTab = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.bankTab = (tab === 'dsmautobot' || tab === 'st1001') ? tab : 'all';
      renderReplayBankDrawer();
    };

    window.toggleReplayBankAutoRule = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.bankAutoWithdraw = (rplBot.bankAutoWithdraw === false);
      renderReplayBankDrawer();
      showSmartToast(rplBot.bankAutoWithdraw ? '⏪ रीप्ले बैंक 200% → 1/3 ऑटो निकासी चालू' : '⏸ रीप्ले बैंक ऑटो निकासी बंद');
    };

    window.toggleReplayStInstant = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.stPureCloseLoop = !(rplBot.stPureCloseLoop !== false);
      rplBot.stInstantExec = !rplBot.stPureCloseLoop;
      renderReplayBotPanel();
      showSmartToast(rplBot.stPureCloseLoop
        ? '🔄 ST(100,1) शुद्ध क्लोज़-टू-क्लोज़ रिवर्सल लूप ON (हरा क्लोज़ BUY ↔ लाल क्लोज़ SELL)'
        : '🚀 ST(100,1) 1:3 TSL + क्रॉसओवर मोड ON');
    };

    window.setReplayRangeMode = function(rMode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (rMode !== '2025_1y' && rMode !== '2025_now' && rMode !== '14d') rMode = '2025_1y';
      rplBot.rangeMode = rMode;
      renderReplayBotPanel();
      var lbl = rMode === '2025_1y' ? '1 जन 2025 – 31 दिस 2025 (1 साल)' : (rMode === '2025_now' ? '1 जन 2025 – आज तक' : 'पिछले 14 दिन');
      showSmartToast('📅 रीप्ले अवधि चुनी: ' + lbl);
    };

    window.toggleReplayAutoReload = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.autoReloadLowFund = !rplBot.autoReloadLowFund;
      renderReplayBotPanel();
      showSmartToast(rplBot.autoReloadLowFund ? '🔄 कम फंड पर ऑटो-रीलोड ₹500 ON (पूरे साल निरंतर रिवर्सल)' : '🛡 कम फंड पर सख्त डेल्टा लॉक (ऑटो-रीलोड OFF)');
    };

    window.toggleReplayPatternEntryMode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.patternEntryMode = (rplBot.patternEntryMode === 'retest') ? 'breakout' : 'retest';
      renderReplayBotPanel();
      showSmartToast(rplBot.patternEntryMode === 'retest'
        ? '🔄 पैटर्न एंट्री मोड: ब्रेकआउट के बाद रीटेस्ट कन्फर्मेशन'
        : '⚡ पैटर्न एंट्री मोड: सीधी पक्की ब्रेकआउट क्लोज़िंग');
    };

    window.toggleReplayChopFilter = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.chopFilterEnabled = !rplBot.chopFilterEnabled;
      renderReplayBotPanel();
      showSmartToast(rplBot.chopFilterEnabled
        ? '🛡 साइडवेज़/चॉप सुरक्षा फ़िल्टर ON (नकली पलटी व फालतू फीस कम होगी)'
        : '🔄 साइडवेज़ फ़िल्टर OFF (शुद्ध हर पलटी सुपरट्रेंड 100,1)');
    };

    window.toggleReplayMakerFee = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.useMakerFee = !rplBot.useMakerFee;
      renderReplayBotPanel();
      showSmartToast(rplBot.useMakerFee
        ? '💸 मेकर लिमिट फीस ON (0.02% + 18% GST · 60% फीस बचत!)'
        : '💸 टेकर मार्केट फीस ON (0.05% + 18% GST)');
    };

    window.toggleReplayBankFirstReload = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.bankFirstReload = !(rplBot.bankFirstReload !== false);
      renderReplayBotPanel();
      showSmartToast(rplBot.bankFirstReload
        ? '🏦 रीलोड स्रोत: पहले रीप्ले बैंक से, खाली होने पर जेब से'
        : '👛 रीलोड स्रोत: सीधे जेब से नया फंड (कुल पूंजी में जुड़ेगा)');
    };

    window.toggleReplayStepTsl = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.stepTslEnabled = !(rplBot.stepTslEnabled !== false);
      renderReplayBotPanel();
      showSmartToast(rplBot.stepTslEnabled ? '🛡 चरणबद्ध TSL ON (1:2→1:1 · 1:3→1:2 · 1:4→1:3)' : '🔄 चरणबद्ध TSL OFF (केवल पलटी पर एग्जिट)');
    };

    window.copyReplayBankStatement = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var tot = getReplayBankTotals(rplBot.bankTab || 'all');
      var lines = [
        'DSM REPLAY COMPOUNDING BANK (शुद्ध फ्यूचर्स)',
        'बैंक में सुरक्षित लॉक: ₹' + tot.lockedInr + ' | सक्रिय खाता: ₹' + tot.activeFundInr + ' | कुल नेटवर्थ: ₹' + tot.netWorthInr
      ];
      var rows = rplBot.bankLedger || [];
      for (var i = 0; i < Math.min(40, rows.length); i++) {
        var r = rows[i];
        lines.push((i + 1) + ') ' + fmtIstTime(r.tsSec) + ' | ' + r.stratShort + ' (+' + r.roiPct + '%) | बैंक +₹' + r.withdrawnInr + ' | शेष खाता ₹' + r.fundAfterInr);
      }
      var txt = lines.join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(function() {});
      showSmartToast('📋 रीप्ले बैंक पासबुक कॉपी हो गई!');
    };

    /* Touch Swipe-Down on Replay Bank Handle & Swipe-Up on Grab Bar */
    (function bindReplayBankSwipe() {
      var hEl = document.getElementById('dsmReplayBankPullHandle');
      var gEl = document.getElementById('dsmReplayBankGrabFoot');
      var sy = 0;
      if (hEl) {
        hEl.addEventListener('touchstart', function(ev) {
          if (ev.touches && ev.touches.length) sy = ev.touches[0].clientY;
        }, { passive: true });
        hEl.addEventListener('touchend', function(ev) {
          if (ev.changedTouches && ev.changedTouches.length) {
            if (ev.changedTouches[0].clientY - sy > 24 && !rplBot.bankOpen) window.toggleReplayBankDrawer();
          }
        }, { passive: true });
      }
      if (gEl) {
        gEl.addEventListener('touchstart', function(ev) {
          if (ev.touches && ev.touches.length) sy = ev.touches[0].clientY;
        }, { passive: true });
        gEl.addEventListener('touchend', function(ev) {
          if (ev.changedTouches && ev.changedTouches.length) {
            if (ev.changedTouches[0].clientY - sy < -24 && rplBot.bankOpen) window.closeReplayBankDrawer();
          }
        }, { passive: true });
      }
    })();


    window.runAll4Tf14DayMatrix = async function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (rplBot.matrixBusy) return;
      rplBot.startFundInr = Math.min(RB_MAX_FUND_INR, Math.max(100, Number(rplBot.startFundInr) || 500));
      rplBot.matrixBusy = true;
      rplBot.matrixProgress = 5;
      rplBot.matrixStatus = 'चारों टाइमफ्रेम (1h, 30m, 15m, 5m) का 14 दिन डेटा लोड हो रहा है...';
      rplBot.tab = 'matrix';
      syncReplayBotChrome();
      renderReplayBotPanel();

      var symObj = getSymObj();
      var byTf = {};
      var combined = {};
      for (var m = 0; m < RB_STRAT_META.length; m++) {
        combined[RB_STRAT_META[m].id] = {
          id: RB_STRAT_META[m].id,
          startFund: rplBot.startFundInr * RB_TFS.length,
          fund: rplBot.startFundInr * RB_TFS.length,
          status: 'READY', tslSaves: 0, liqHits: 0, maxLotsUsed: 0,
          trades: 0, wins: 0, losses: 0, pnlInr: 0, grossWin: 0, grossLoss: 0, maxDd: 0
        };
      }

      for (var ti = 0; ti < RB_TFS.length; ti++) {
        var tf = RB_TFS[ti];
        rplBot.matrixStatus = (ti + 1) + '/4 · ' + tf.lbl + ' (' + tf.bars + ' कैंडल · ₹' + rplBot.startFundInr + ' · ' + rplBot.leverage + 'x) स्कैन...';
        rplBot.matrixProgress = Math.round(((ti + 0.35) / RB_TFS.length) * 100);
        renderReplayBotPanel();

        var res = await fetchExact14DayCandles(symObj, tf.id);
        var bars = res.bars;
        var stArr = computeAutoSupertrend(bars);
        var st100Arr = (typeof computeSupertrend100_1 === 'function') ? computeSupertrend100_1(bars, symObj.id) : null;
        var simState = { openByStrat: {}, statsByStrat: rbFreshStratStats(rplBot.startFundInr), closedTrades: [] };
        for (var bi = res.cutIdx; bi < bars.length; bi++) {
          rbStepBarOnState(simState, bars, bi, symObj, stArr, false, st100Arr);
        }
        var lastPx = bars[bars.length - 1].close;
        var ranked = rbGetRankedStrategies(simState.statsByStrat, simState.openByStrat, symObj, lastPx);
        byTf[tf.id] = {
          tfId: tf.id,
          barsCount: bars.length - res.cutIdx,
          src: res.src,
          ranked: ranked,
          winner: ranked[0]
        };

        for (var rk = 0; rk < ranked.length; rk++) {
          var rItem = ranked[rk];
          var c = combined[rItem.id];
          c.trades += rItem.trades;
          c.wins += rItem.wins;
          c.losses += rItem.losses;
          c.tslSaves += rItem.tslSaves;
          c.liqHits += rItem.liqHits;
          if (rItem.maxLotsUsed > c.maxLotsUsed) c.maxLotsUsed = rItem.maxLotsUsed;
          c.pnlInr = Number((c.pnlInr + rItem.totalInr).toFixed(2));
          c.fund = Number((c.startFund + c.pnlInr).toFixed(2));
          if (rItem.maxDd > c.maxDd) c.maxDd = rItem.maxDd;
        }
        rplBot.matrixProgress = Math.round(((ti + 1) / RB_TFS.length) * 100);
      }

      var overallRanked = rbGetRankedStrategies(combined, null, symObj, 0);
      rplBot.matrixResults = {
        sym: symObj.id,
        startFund: rplBot.startFundInr,
        leverage: rplBot.leverage,
        ts: Date.now(),
        byTf: byTf,
        overall: overallRanked
      };
      rplBot.matrixBusy = false;
      rplBot.matrixStatus = '';
      syncReplayBotChrome();
      renderReplayBotPanel();
      showSmartToast('🏆 14D (' + rplBot.leverage + 'x · 100%) विजेता: ' + overallRanked[0].name + ' (' + fmtSignedInr(overallRanked[0].totalInr) + ')');
    };
    window.runAll4Tf7DayMatrix = window.runAll4Tf14DayMatrix;

    function v67SyncReplaySplitLayout() {
      if (document.body) document.body.classList.remove('v67-rpl-split');
      if (!elRplBotPanel) return;
      elRplBotPanel.style.top = '';
    }

    window.toggleReplayBotPanel = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (rplBot.panelOpen) { closeReplayBotPanel(); return; }
      rplBot.panelOpen = true;
      if (['1h','30m','15m','5m'].indexOf(currentTf) !== -1) rplBot.selectedTf = currentTf;
      syncReplayBotPattiPos();
      if (typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept('replaybot');
      if (elRplBotBackdrop) elRplBotBackdrop.classList.add('open');
      var _rBtnO = document.getElementById('replayBtn');
      if (_rBtnO) _rBtnO.classList.add('active');
      v67SyncReplaySplitLayout();
      syncReplayBotChrome();
      renderReplayBotPanel();
    };

    window.closeReplayBotPanel = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.panelOpen = false;
      if (elRplBotBackdrop) elRplBotBackdrop.classList.remove('open');
      var _rBtnC = document.getElementById('replayBtn');
      if (_rBtnC && (!replayState || !replayState.active)) _rBtnC.classList.remove('active');
      v67SyncReplaySplitLayout();
    };

    window.toggleReplayBotFull = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.fullscreen = !rplBot.fullscreen;
      if (elRplBotPanel) elRplBotPanel.classList.toggle('fullscreen', rplBot.fullscreen);
      v67SyncReplaySplitLayout();
    };

    window.toggleReplayAutoBotRun = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active) { window.toggleReplayBotPanel(); return; }
      rplBot.enabled = !rplBot.enabled;
      if (rplBot.enabled && typeof window.dsmautospEnsureReplayInit === 'function') window.dsmautospEnsureReplayInit();
      syncReplayBotChrome();
      renderDrawings();
      showSmartToast(rplBot.enabled ? '⚡ रीप्ले में DSMAUTOSP चालू (केवल फ्यूचर्स · 25x · 25% स्पाइक SL)' : '⏸ रीप्ले DSMAUTOSP रोका गया');
      return;
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!replayState.active) {
        window.toggleReplayBotPanel();
        return;
      }
      rplBot.enabled = !rplBot.enabled;
      rplBot.userPausedBot = !rplBot.enabled;
      if (rplBot.enabled && (!rplBot.statsByStrat || !rplBot.statsByStrat.st1001)) {
        rbResetSession(replayState.futureCandles.length, candles.length ? candles[candles.length - 1].time : 0);
      }
      syncReplayBotChrome();
      renderDrawings();
      if (rplBot.panelOpen) renderReplayBotPanel();
      showSmartToast(rplBot.enabled ? '🤖 रीप्ले ऑटो-बॉट चालू हो गया!' : '⏸ रीप्ले ऑटो-बॉट रोका गया');
    };

    window.setReplayBotTab = function(t, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.tab = t;
      renderReplayBotPanel();
    };

    window.selectReplayBotTf = function(tfId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.selectedTf = tfId;
      renderReplayBotPanel();
    };

    window.selectReplayBotLev = function(levVal, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var lv = Math.max(5, Math.min(200, Number(levVal) || 25));
      rplBot.leverage = lv;
      syncReplayBotChrome();
      renderReplayBotPanel();
      var liqD = Math.max(0.4, (100 / lv) - 0.25).toFixed(2);
      showSmartToast('⚙ लेवरेज: ' + lv + 'x · लिक्विडेशन दूरी ~' + liqD + '%');
    };

    window.toggleReplayAutoLevBoost = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.autoLevBoost = !rplBot.autoLevBoost;
      renderReplayBotPanel();
      showSmartToast(rplBot.autoLevBoost
        ? '⚡ ऑटो लेवरेज ON (कम फंड पर 200x तक बढ़ेगा · लिक्विडेशन खतरा भी बढ़ेगा)'
        : '🛡 सख्त डेल्टा लॉक ON (1 लॉट से कम फंड = 0 एंट्री)');
    };

    window.toggleReplayCalcRules = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.useCalcRules = !rplBot.useCalcRules;
      renderReplayBotPanel();
      showSmartToast(rplBot.useCalcRules ? '🧮 रीप्ले कैलकुलेटर नियम ON (2% + 200% कंपाउंडिंग)' : '🧮 रीप्ले 100% फुल फंड मोड ON');
    };

    window.toggleReplayOpt100Mode = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rplBot.optUnder100Mode = false;
      rplBot.replayInstMode = 'futures';
      renderReplayBotPanel();
      if (typeof scheduleReplayBankUiSync === 'function') scheduleReplayBankUiSync(true, false);
      showSmartToast('📈 रीप्ले केवल शुद्ध फ्यूचर्स (DSMAUTOBOT + सुपरट्रेंड 100,1) पर लॉक है');
    };

    window.setReplayBotLiveSpeed = function(spdVal, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.onReplaySpeedChange(String(spdVal));
    };

    window.onReplayBotCfgInput = function(field, val) {
      var v = Number(val);
      if (!isFinite(v)) return;
      if (field === 'fund') {
        rplBot.startFundInr = Math.min(RB_MAX_FUND_INR, Math.max(100, Math.round(v)));
        if (!replayState.active || rplBot.closedTrades.length === 0) rbResetSession(rplBot.total14dBars, rplBot.startTimeSec);
        if (v > RB_MAX_FUND_INR) showSmartToast('⛔ प्रत्येक स्ट्रेटजी को अधिकतम ₹500 ही मिलेंगे!');
        renderReplayBotPanel();
      }
      if (field === 'lev') {
        rplBot.leverage = Math.max(5, Math.min(200, Math.round(v)));
        syncReplayBotChrome();
        renderReplayBotPanel();
      }
    };

    function renderReplayBotPanel() {
      if (!elRbBody) return;
      if (typeof window.dsmautospRenderReplayPanel === 'function') {
        window.dsmautospRenderReplayPanel(elRbBody);
      }
      return;
      if (!elRbBody) return;
      var tL = document.getElementById('rbTabLive');
      var tM = document.getElementById('rbTabMatrix');
      var tT = document.getElementById('rbTabTrades');
      if (tL) tL.classList.toggle('active', rplBot.tab === 'live');
      if (tM) tM.classList.toggle('active', rplBot.tab === 'matrix');
      if (tT) tT.classList.toggle('active', rplBot.tab === 'trades');

      var symObj = getSymObj();
      var livePx = candles.length ? candles[candles.length - 1].close : (symObj.price || symObj.seed);
      var preview = rbCalcRealDeltaOrder(rplBot.startFundInr, livePx, rplBot.leverage, symObj);
      var curSpdNum = replayState.speed === 'real' ? 1 : (Number(replayState.speed) || 1);
      var out = '';

      if (rplBot.tab === 'live') {
        out += '<div class="rb-card">';
        var curRM = rplBot.rangeMode || '2025_1y';
        var curRMTitle = curRM === '2025_1y' ? '2025 (1 साल)' : (curRM === '2025_now' ? '2025→आज' : '14 दिन');
        out += '<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:900;color:#FFE047;">' +
               '<span>📅 ' + curRMTitle + ' रीप्ले · शुद्ध फ्यूचर्स</span>' +
               '<span style="color:#00FFAA;">' + '📐 DSM ट्रेंडलाइन + ⚡ ST फ्लिप (100%)' + '</span></div>';
        out += '<div class="rb-pill-row">' +
               '<button class="rb-mini-chip ' + (curRM === '2025_1y' ? 'active' : '') + '" onclick="setReplayRangeMode(\'2025_1y\',event)">📅 2025 (1Y)</button>' +
               '<button class="rb-mini-chip ' + (curRM === '2025_now' ? 'active' : '') + '" onclick="setReplayRangeMode(\'2025_now\',event)">📅 2025→आज</button>' +
               '<button class="rb-mini-chip ' + (curRM === '14d' ? 'gold-act' : '') + '" onclick="setReplayRangeMode(\'14d\',event)">⚡ 14 दिन</button>' +
               '</div>';

        out += '<div class="rb-tf-row">';
        for (var i = 0; i < RB_TFS.length; i++) {
          var tf = RB_TFS[i];
          out += '<button class="rb-tf-btn ' + (rplBot.selectedTf === tf.id ? 'active' : '') + '" onclick="selectReplayBotTf(\'' + tf.id + '\',event)">' +
                 '<span>' + tf.lbl + '</span><small>' + tf.bars + ' बार</small></button>';
        }
        out += '</div>';

        /* Quick Start Fund (25% = 4 Chances) & Leverage Selector (10x / 25x / 50x / 100x / 200x Official Delta Futures) */
        out += '<div style="font-size:8.6px;font-weight:900;color:#CBD5E1;display:flex;justify-content:space-between;">' +
               '<span>💰 शुरुआती पूंजी (दोनों को ₹' + rplBot.startFundInr + ' - ₹' + rplBot.startFundInr + ' · 100% उपयोग)</span>' +
               '<span style="color:#FFE047;">' + symObj.id + ' $' + fmtPrice(livePx, symObj.id, false) + '</span></div>';
        out += '<div class="rb-pill-row">' +
               [500, 1000, 2500, 5000].map(function(fv) {
                 return '<button class="rb-mini-chip ' + (rplBot.startFundInr === fv ? 'active' : '') + '" onclick="onReplayBotCfgInput(\'fund\',' + fv + ')">₹' + fv + '</button>';
               }).join('') +
               '</div>';
        out += '<div style="font-size:8.4px;font-weight:900;color:#94A3B8;display:flex;justify-content:space-between;">' +
               '<span>⚙ लीवरेज (डेल्टा फ्यूचर्स आधिकारिक 200x तक)</span>' +
               '<span style="color:#00FFAA;">चुना: ' + rplBot.leverage + 'x</span></div>';
        out += '<div class="rb-pill-row">';
        for (var lvI = 0; lvI < RB_LEV_PRESETS.length; lvI++) {
          var lv = RB_LEV_PRESETS[lvI];
          out += '<button class="rb-mini-chip ' + (rplBot.leverage === lv ? 'gold-act' : '') + '" onclick="selectReplayBotLev(' + lv + ',event)">' + lv + 'x</button>';
        }
        out += '</div>';

        /* Exact Delta Exchange India Live Margin & Integer Lot Breakdown Box */
        out += '<div class="rb-delta-preview">' +
               '<div><span class="rb-dp-k">1 लॉट लागत</span><span class="rb-dp-v">₹' + preview.perLotTotalInr.toFixed(0) + ' ($' + preview.perLotTotalUsd.toFixed(2) + ')</span></div>' +
               '<div><span class="rb-dp-k">₹' + rplBot.startFundInr + ' में लॉट</span><span class="rb-dp-v ' + (preview.lots > 0 ? 'up' : 'dn') + '">' + preview.lots + ' लॉट</span></div>' +
               '<div><span class="rb-dp-k">मार्जिन लगेगा</span><span class="rb-dp-v gold">₹' + preview.usedTotalInr.toFixed(0) + ' ($' + preview.usedTotalUsd.toFixed(2) + ')</span></div>' +
               '<div><span class="rb-dp-k">~लिक्विडेशन</span><span class="rb-dp-v dn">' + (preview.liqPct * 100).toFixed(2) + '%</span></div>' +
               '</div>';

        out += '<div class="rb-act-grid">' +
               '<button class="rb-btn gold" style="height:26px;font-size:9px;" onclick="toggleReplayOpt100Mode(event)">📈 शुद्ध फ्यूचर्स लॉक (' + rplBot.leverage + 'x)</button>' +
               '<button class="rb-btn ' + (rplBot.useCalcRules ? 'green' : '') + '" style="height:26px;font-size:9px;" onclick="toggleReplayCalcRules(event)">' + (rplBot.useCalcRules ? '🧮 2% कंपाउंडिंग ON' : '🧮 100% फंड मोड') + '</button>' +
               '</div>';
        out += '<div class="rb-act-grid">' +
               '<button class="rb-btn ' + (rplBot.stPureCloseLoop !== false ? 'green' : 'gold') + '" style="height:26px;font-size:9px;" onclick="toggleReplayStInstant(event)">' + (rplBot.stPureCloseLoop !== false ? '🔄 ST क्लोज़ BUY↔SELL लूप' : '🛡 ST 1:3 TSL मोड') + '</button>' +
               '<button class="rb-btn" style="height:26px;font-size:9px;border-color:#00E5FF;color:#7CE8FF;background:rgba(0,229,255,0.12);" onclick="toggleReplayBankDrawer(event)">⏪ रीप्ले बैंक खोलें</button>' +
               '</div>';
        out += '<button class="rb-btn ' + (rplBot.autoLevBoost ? 'gold' : '') + '" style="height:26px;font-size:9.1px;border-color:' + (rplBot.autoLevBoost ? '#FF7A18' : '#00FFAA') + ';color:' + (rplBot.autoLevBoost ? '#FFE047' : '#00FFAA') + ';" onclick="toggleReplayAutoLevBoost(event)">' +
               (rplBot.autoLevBoost
                 ? '⚡ कम फंड नियम: ऑटो लेवरेज ON (200x तक · करीबी लिक्विडेशन)'
                 : '🛡 कम फंड नियम: सख्त डेल्टा लॉक (1 लॉट से कम = एंट्री बंद)') +
               '</button>';

        /* Live Running Speed Quick Strip (Change 1x..1000x anytime mid-trade!) */
        out += '<div style="font-size:8.6px;font-weight:900;color:#CBD5E1;display:flex;justify-content:space-between;">' +
               '<span>⚡ लाइव रनिंग गति (ट्रेड के बीच कभी भी बदलें)</span>' +
               '<span style="color:#00FFAA;">' + curSpdNum + 'x' + (curSpdNum === 1 ? ' (Live)' : '') + '</span></div>';
        out += '<div class="rb-pill-row">';
        for (var spI = 0; spI < RB_SPD_PRESETS.length; spI++) {
          var sp = RB_SPD_PRESETS[spI];
          out += '<button class="rb-mini-chip ' + (curSpdNum === sp ? 'active' : '') + '" onclick="setReplayBotLiveSpeed(' + sp + ',event)">' + sp + 'x</button>';
        }
        out += '</div>';

        out += '<div class="rb-act-grid">' +
               '<button class="rb-btn green" onclick="start14DayReplayAutoBot(\'' + rplBot.selectedTf + '\',event)">▶ ' + curRMTitle + ' लाइव शुरू</button>' +
               '<button class="rb-btn gold" onclick="fastForward14DayReplay(event)">⚡ पूरा ' + curRMTitle + ' तुरंत</button>' +
               '</div>';
        out += '<div class="rb-act-grid">' +
               '<button class="rb-btn ' + (rplBot.bankFirstReload !== false ? 'green' : 'gold') + '" style="height:25px;font-size:8.4px;" onclick="toggleReplayBankFirstReload(event)">' + (rplBot.bankFirstReload !== false ? '🏦 रीलोड: बैंक पहले' : '👛 रीलोड: जेब से') + '</button>' +
               '<button class="rb-btn ' + (rplBot.autoReloadLowFund ? 'green' : '') + '" style="height:25px;font-size:8.4px;" onclick="toggleReplayAutoReload(event)">' + (rplBot.autoReloadLowFund ? '🔄 ज़ीरो पर रीलोड ON' : '🛡 रीलोड OFF') + '</button>' +
               '</div>';
        out += '<div class="rb-act-grid">' +
               '<button class="rb-btn ' + (rplBot.chopFilterEnabled ? 'green' : '') + '" style="height:25px;font-size:8.3px;" onclick="toggleReplayChopFilter(event)">' + (rplBot.chopFilterEnabled ? '🛡 साइडवेज़ फ़िल्टर ON' : '🔄 साइडवेज़ फ़िल्टर OFF') + '</button>' +
               '<button class="rb-btn ' + (rplBot.useMakerFee ? 'gold' : '') + '" style="height:25px;font-size:8.3px;" onclick="toggleReplayMakerFee(event)">' + (rplBot.useMakerFee ? '💸 मेकर 0.02% ON' : '💸 टेकर 0.05%') + '</button>' +
               '</div>';

        out += '<button class="rb-btn" style="border-color:#FF3355;color:#FF4D6A;height:26px;font-size:9.3px;" onclick="resetAllWalletAndTrades500(event)">🗑 वॉलेट व सभी पुराने ट्रेड रीसेट करें (₹500)</button>';

        if (rplBot.loading) {
          out += '<div style="font-size:10px;font-weight:900;color:#FFE047;text-align:center;padding:4px;">⏳ ' + rplBot.loadingMsg + '</div>';
        } else if (rplBot.total14dBars > 0) {
          var pct = Math.min(100, Math.round((rplBot.done14dBars / Math.max(1, rplBot.total14dBars)) * 100));
          out += '<div style="display:flex;justify-content:space-between;font-size:9px;font-weight:800;color:#CBD5E1;font-family:ui-monospace,monospace;">' +
                 '<span>प्रगति (' + currentTf + ' · ' + curSpdNum + 'x): ' + rplBot.done14dBars + '/' + rplBot.total14dBars + ' कैंडल</span>' +
                 '<span style="color:#00FFAA;">' + pct + '%</span></div>' +
                 '<div class="rb-prog-bar"><div class="rb-prog-fill" style="width:' + pct + '%;"></div></div>';
        }
        out += '</div>';

        var ranked = rbGetRankedStrategies(rplBot.statsByStrat, rplBot.openByStrat, symObj, livePx);
        var maxFund = rplBot.startFundInr;
        for (var j = 0; j < ranked.length; j++) if (ranked[j].liveFund > maxFund) maxFund = ranked[j].liveFund;

        out += '<div class="rb-card">';
        out += '<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:900;color:#FFE047;">' +
               '<span>🧠 DSMAUTOBOT व ST(100,1) (₹' + rplBot.startFundInr + ' · ' + rplBot.leverage + 'x)</span>' +
               '<span style="color:#CBD5E1;">बंद: ' + rplBot.closedTrades.length + '</span></div>';

        for (var r = 0; r < ranked.length; r++) {
          var it = ranked[r];
          var isUp = it.totalInr >= 0;
          var barW = Math.max(4, Math.min(100, Math.round((it.liveFund / Math.max(1, maxFund)) * 100)));
          var badge = r === 0 && (it.trades > 0 || it.openPos) ? '👑 #1' : ('#' + (r + 1));
          var statusTxt = it.openPos
            ? ('<span style="color:' + (it.openPos.side === 'long' ? '#00FFAA' : '#FF4D6A') + ';">● ' + it.openPos.lots + 'L·' + it.openPos.leverage + 'x ' + fmtSignedInr(it.floatInr) + '</span>')
            : (it.nextLots < 1
                ? '<span style="color:#FF4D6A;">🔒 फंड &lt; 1L</span>'
                : (it.nextBoosted
                    ? '<span style="color:#FFE047;">⚡' + it.nextLev + 'x (' + it.nextLots + 'L·Liq ' + (it.nextLiqPct * 100).toFixed(2) + '%)</span>'
                    : '<span style="color:#94A3B8;">तैयार (' + it.nextLots + 'L·' + it.nextLev + 'x)</span>'));

          out += '<div class="rb-rank-row ' + (r === 0 && it.trades > 0 ? 'rank1 ' : '') + (isUp ? 'up' : 'dn') + '">' +
                 '<div class="rb-rk-top">' +
                   '<span class="rb-rk-name"><span style="color:#FFE047;">' + badge + '</span>' + it.name + '</span>' +
                   '<span class="rb-rk-pnl ' + (isUp ? 'up' : 'dn') + '">₹' + it.totalWorth.toFixed(0) + ' <small>(' + fmtSignedInr(it.totalInr) + ')</small></span>' +
                 '</div>' +
                 '<div style="display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:8.6px;font-weight:900;background:#04070D;border:1px solid #223047;border-radius:5px;padding:3px 6px;">' +
                   '<span style="color:#FFE047;">सक्रिय खाता: ₹' + Math.round(it.liveFund).toLocaleString('en-IN') + '</span>' +
                   '<span style="color:#7CE8FF;">🏦 बैंक: ₹' + Math.round(it.bankLocked || 0).toLocaleString('en-IN') + ' (कतार ₹' + Math.round(it.bankPendingInr || 0) + '/₹500)</span>' +
                 '</div>' +
                 '<div style="display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:8.4px;font-weight:900;background:#03060C;border:1px solid rgba(0,255,170,0.42);border-radius:5px;padding:3px 6px;">' +
                   '<span style="color:#00FFAA;">' + (it.id === 'dsmautobot' ? '📐 ट्रेंडलाइन ब्रेकआउट · नापा TP/SL' : '⚡ BUY↔SELL फ्लिप · SL = उल्टा सिग्नल') + '</span>' +
                   '<span style="color:#FFE047;">100% बैलेंस उपयोग</span>' +
                 '</div>' +
                 '<div style="display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:8.2px;font-weight:800;color:#CBD5E1;padding:0 2px;">' +
                   '<span style="color:#00FFAA;">मौका1: ₹' + Math.round(it.compChance1Inr || 0) + '</span>' +
                   '<span style="color:#FFE047;">मौका2: ₹' + Math.round(it.compChance2Inr || 0) + '</span>' +
                   '<span style="color:#7CE8FF;">सक्रिय: ' + (it.activeChanceSlot === 1 ? 'मौका 1' : (it.activeChanceSlot === 2 ? 'मौका 2' : '25% बेस')) + '</span>' +
                 '</div>' +
                 '<div style="display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:8px;font-weight:800;color:#94A3B8;padding:0 2px;">' +
                   '<span>जेब पूंजी: ₹' + Math.round(it.totalInvestedInr || it.startFund).toLocaleString('en-IN') + ' (बैंक रीलोड ₹' + Math.round(it.bankReloadedInr || 0) + ')</span>' +
                   '<span style="color:#FF8095;">चार्ज: ₹' + Math.round((it.feesInr || 0) + (it.fundingInr || 0)).toLocaleString('en-IN') + '</span>' +
                 '</div>' +
                 '<div class="rb-rk-stats">' +
                   '<span>ट्रेड: ' + it.trades + ' (' + it.wins + 'W/' + it.losses + 'L)</span>' +
                   '<span>जीत%: ' + it.winRate.toFixed(0) + '%</span>' +
                   '<span style="color:' + ((it.zeroCount || 0) > 0 ? '#FF4D6A' : '#00FFAA') + ';">ज़ीरो:' + (it.zeroCount || 0) + ' बार · ⚡' + it.liqHits + '</span>' +
                   '<span style="text-align:right;">' + statusTxt + '</span>' +
                 '</div>' +
                 '<div class="rb-bar-track"><div class="rb-bar-fill ' + (isUp ? '' : 'dn') + '" style="width:' + barW + '%;"></div></div>' +
                 '</div>';
        }
        out += '</div>';
      } else if (rplBot.tab === 'matrix') {
        out += '<div class="rb-card">';
        out += '<div style="font-size:10.4px;font-weight:900;color:#FFE047;">🏆 4 टाइमफ्रेम · DSMAUTOBOT बनाम ST(100, 1) (पिछले 14 दिन · ₹' + rplBot.startFundInr + ' · ' + rplBot.leverage + 'x · 100%)</div>';
        out += '<div style="font-size:9.3px;color:#CBD5E1;line-height:1.4;">चारों टाइमफ्रेम (1h, 30m, 15m, 5m) पर पिछले 14 दिन की सभी कैंडल में असली डेल्टा पूर्णांक लॉट, ट्रेलिंग SL, ऑपरेटर सिग्नल व कैलकुलेटर नियम के साथ DSMAUTOBOT प्रो और सुपरट्रेंड (10, 2) का 14 दिन का तुलनात्मक प्रदर्शन।</div>';
        out += '<div class="rb-pill-row">';
        for (var mLv = 0; mLv < RB_LEV_PRESETS.length; mLv++) {
          var lvm = RB_LEV_PRESETS[mLv];
          out += '<button class="rb-mini-chip ' + (rplBot.leverage === lvm ? 'gold-act' : '') + '" onclick="selectReplayBotLev(' + lvm + ',event)">' + lvm + 'x</button>';
        }
        out += '</div>';
        out += '<button class="rb-btn ' + (rplBot.autoLevBoost ? 'gold' : '') + '" style="height:26px;font-size:9.1px;border-color:' + (rplBot.autoLevBoost ? '#FF7A18' : '#00FFAA') + ';color:' + (rplBot.autoLevBoost ? '#FFE047' : '#00FFAA') + ';" onclick="toggleReplayAutoLevBoost(event)">' +
               (rplBot.autoLevBoost ? '⚡ ऑटो लेवरेज ON (200x तक · करीबी लिक्विडेशन)' : '🛡 सख्त डेल्टा लॉक (1 लॉट से कम = एंट्री बंद)') + '</button>';
        out += '<button class="rb-btn orange" onclick="runAll4Tf14DayMatrix(event)">🚀 चारों टाइमफ्रेम 14D (' + rplBot.leverage + 'x · ' + (rplBot.autoLevBoost ? 'ऑटो-Lev' : 'सख्त लॉक') + ') टेस्ट चलाएं</button>';
        if (rplBot.matrixBusy) {
          out += '<div style="font-size:9.8px;font-weight:900;color:#00FFAA;">⏳ ' + rplBot.matrixStatus + ' (' + rplBot.matrixProgress + '%)</div>' +
                 '<div class="rb-prog-bar"><div class="rb-prog-fill" style="width:' + rplBot.matrixProgress + '%;"></div></div>';
        }
        out += '</div>';

        if (rplBot.matrixResults) {
          var mr = rplBot.matrixResults;
          var champ = mr.overall[0];
          out += '<div class="rb-card champ">' +
                 '<div style="font-size:9.6px;font-weight:900;color:#FFE047;">👑 14 दिन कुल नंबर 1 विजेता (' + mr.sym + ' · ₹' + mr.startFund + ' · ' + mr.leverage + 'x)</div>' +
                 '<div style="display:flex;justify-content:space-between;align-items:baseline;">' +
                   '<span style="font-size:13.5px;font-weight:900;color:#FFFFFF;">' + champ.name + '</span>' +
                   '<span style="font-size:14px;font-weight:900;font-family:ui-monospace,monospace;color:' + (champ.totalInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(champ.totalInr) + '</span>' +
                 '</div>' +
                 '<div style="font-size:9.4px;font-weight:800;color:#E2E8F0;font-family:ui-monospace,monospace;">कुल ट्रेड: ' + champ.trades + ' · जीत: ' + champ.wins + ' · हार: ' + champ.losses + ' · जीत%: ' + champ.winRate.toFixed(1) + '% · मैक्स लॉट: ' + champ.maxLotsUsed + 'L</div>' +
                 '</div>';

          out += '<div class="rb-card">';
          out += '<div style="font-size:10px;font-weight:900;color:#FFE047;">⏱ हर टाइमफ्रेम का नंबर 1 विजेता (₹' + mr.startFund + ' → अंतिम फंड)</div>';
          out += '<div class="rb-mtx-wrap"><table class="rb-mtx"><thead><tr><th>TF</th><th>कैंडल</th><th>नंबर 1 स्ट्रेटजी</th><th>अंतिम ₹</th><th>शुद्ध लाभ</th></tr></thead><tbody>';
          for (var ti = 0; ti < RB_TFS.length; ti++) {
            var tfRow = mr.byTf[RB_TFS[ti].id];
            if (!tfRow) continue;
            var w = tfRow.winner;
            out += '<tr>' +
                   '<td style="color:#FFE047;font-weight:900;">' + tfRow.tfId + '</td>' +
                   '<td>' + tfRow.barsCount + '</td>' +
                   '<td style="color:#FFFFFF;font-weight:900;">' + w.short + ' (' + w.trades + 'T · ' + w.winRate.toFixed(0) + '%)</td>' +
                   '<td style="color:#FFE047;font-weight:900;">₹' + w.liveFund.toFixed(0) + '</td>' +
                   '<td style="color:' + (w.totalInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';font-weight:900;">' + fmtSignedInr(w.totalInr) + '</td>' +
                   '</tr>';
          }
          out += '</tbody></table></div></div>';

          out += '<div class="rb-card">';
          out += '<div style="font-size:10px;font-weight:900;color:#FFE047;">📊 पूरा 5 × 4 स्कोरकार्ड (₹' + mr.startFund + ' से बना अंतिम फंड)</div>';
          out += '<div class="rb-mtx-wrap"><table class="rb-mtx"><thead><tr><th>स्ट्रेटजी</th><th>1h</th><th>30m</th><th>15m</th><th>5m</th><th>कुल लाभ</th></tr></thead><tbody>';
          for (var oi = 0; oi < mr.overall.length; oi++) {
            var ov = mr.overall[oi];
            out += '<tr><td style="font-weight:900;color:' + (oi === 0 ? '#FFE047' : '#FFFFFF') + ';">' + (oi === 0 ? '👑 ' : '') + ov.short + '</td>';
            for (var tj = 0; tj < RB_TFS.length; tj++) {
              var tfR = mr.byTf[RB_TFS[tj].id];
              var cellFund = mr.startFund, cellPnl = 0;
              if (tfR) {
                for (var ck = 0; ck < tfR.ranked.length; ck++) if (tfR.ranked[ck].id === ov.id) { cellFund = tfR.ranked[ck].liveFund; cellPnl = tfR.ranked[ck].totalInr; break; }
              }
              out += '<td style="color:' + (cellPnl >= 0 ? '#00FFAA' : '#FF4D6A') + ';">₹' + cellFund.toFixed(0) + '</td>';
            }
            out += '<td style="font-weight:900;color:' + (ov.totalInr >= 0 ? '#00FFAA' : '#FF4D6A') + ';">' + fmtSignedInr(ov.totalInr) + '</td></tr>';
          }
          out += '</tbody></table></div></div>';
        }
      } else {
        if (!rplBot.closedTrades.length) {
          out += '<div class="wl-empty">अभी कोई 14D रीप्ले ऑटो-बॉट ट्रेड बंद नहीं हुआ है।<br/>पहले <b>5 स्ट्रेटजी स्कोर</b> टैब से 14D लाइव रीप्ले शुरू करें।</div>';
        } else {
          out += '<div class="rb-card"><div style="font-size:10px;font-weight:900;color:#FFE047;">📜 14D असली लॉट ट्रेड लॉग (नवीनतम ' + Math.min(50, rplBot.closedTrades.length) + ')</div>';
          var lim = Math.min(50, rplBot.closedTrades.length);
          for (var li = 0; li < lim; li++) {
            var tr = rplBot.closedTrades[li];
            var metaT = rbMetaById(tr.stratId);
            var upT = tr.pnlInr >= 0;
            out += '<div class="at-log-item ' + (tr.side === 'long' ? 'buy' : 'sell') + '">' +
                   '<div class="at-log-top">' +
                     '<span>' + metaT.short + ' · ' + (tr.side === 'long' ? '▲ L' : '▼ S') + ' · ' + tr.lots + ' लॉट (' + tr.leverage + 'x) · ' + tr.hit + '</span>' +
                     '<span style="color:' + (upT ? '#00FFAA' : '#FF4D6A') + ';font-family:ui-monospace,monospace;">' + fmtSignedInr(tr.pnlInr) + '</span>' +
                   '</div>' +
                   '<div class="at-log-msg">मार्जिन ₹' + tr.marginInr.toFixed(0) + ' → नया फंड ₹' + tr.newFund.toFixed(0) + ' · एंट्री ' + fmtPrice(tr.entry, symObj.id, false) + ' → ' + fmtPrice(tr.exit, symObj.id, false) + '</div>' +
                   '<div class="at-log-tm">' + fmtIstTime(tr.entryTime) + ' → ' + fmtIstTime(tr.exitTime) + ' · ' + tr.reason + '</div>' +
                   '</div>';
          }
          out += '</div>';
        }
      }

      elRbBody.innerHTML = out;
    }

    /* ================= SUPERTREND (100, 1) CONTINUOUS UNBROKEN INDICATOR (100% COLOR CONTRAST + BUY/SELL) ================= */
    var elSt100Btn = document.getElementById('st100Btn');
    var elSt100MiniLbl = document.getElementById('st100MiniLbl');

    /* ================= v44 ORIGINAL SUPERTREND ENGINE + EXTENSIBLE INDICATOR DOUBLE-TAP SETTINGS ================= */
    var IND_STYLE_COLORS = ['#00FF66', '#089981', '#00E5FF', '#FFE047', '#FF0040', '#F23645', '#FF7A18', '#E082FF'];

    var st100State = {
      enabled: true,              /* Permanently saved & active on chart */
      showSignals: true,          /* Crisp BUY / SELL crossover markers */
      signalEngine: 'classic',    /* 'classic' (Default: Strict Candle Close Above/Below SuperTrend) | 'engulfing_adv' */
      engulfFilter: 'instant',
      bodyOnlyRenko: true,
      strictColorLock: true,
      closedOnlySignals: true,
      period: 10,                 /* SuperTrend Default = (10, 2.1) — 100% Unlocked (1..500) */
      multiplier: 2.1,            /* SuperTrend Default = (10, 2.1) — 100% Unlocked (0.0..50.0) */
      source: 'hl2',              /* 'hl2' | 'close' | 'hlc3' | 'ohlc4' */
      atrMethod: 'rma',           /* 'rma' (Original Wilder RMA) | 'sma' (Simple ATR) */
      upColor: '#00FF66',         /* Up Trend Color (User editable!) */
      downColor: '#FF0040',       /* Down Trend Color (User editable!) */
      lineWidth: 3,               /* Line Width 1..4 (User editable!) */
      showHalo: true,             /* Crisp dark outline halo (User editable!) */
      lastDir: 1,
      lastVal: 0,
      cacheKey: '',
      fastBaseKey: '',
      fastPrev: null,
      cacheArr: []
    };

    var indSettingsCtx = { open: false, indId: 'supertrend', tab: 'inputs' };

    try {
      var savedSt46 = JSON.parse(window.__dsmLS.getItem('dsm_st_adv_engulf_v46') || 'null');
      if (savedSt46 && typeof savedSt46 === 'object') {
        if (typeof savedSt46.enabled === 'boolean') st100State.enabled = savedSt46.enabled;
        if (typeof savedSt46.showSignals === 'boolean') st100State.showSignals = savedSt46.showSignals;
        if (savedSt46.signalEngine === 'engulfing_adv' || savedSt46.signalEngine === 'classic') st100State.signalEngine = savedSt46.signalEngine;
        if (savedSt46.engulfFilter === 'instant' || savedSt46.engulfFilter === 'confirm2') st100State.engulfFilter = savedSt46.engulfFilter;
        if (typeof savedSt46.bodyOnlyRenko === 'boolean') st100State.bodyOnlyRenko = savedSt46.bodyOnlyRenko;
        if (typeof savedSt46.strictColorLock === 'boolean') st100State.strictColorLock = savedSt46.strictColorLock;
        if (typeof savedSt46.closedOnlySignals === 'boolean') st100State.closedOnlySignals = savedSt46.closedOnlySignals;
        if (isFinite(Number(savedSt46.period)) && Number(savedSt46.period) >= 2) st100State.period = Math.max(2, Math.min(200, Math.round(Number(savedSt46.period))));
        if (isFinite(Number(savedSt46.multiplier)) && Number(savedSt46.multiplier) >= 0.5) st100State.multiplier = Math.max(0.5, Math.min(10, Number(savedSt46.multiplier)));
        if (savedSt46.source === 'hl2' || savedSt46.source === 'close' || savedSt46.source === 'hlc3' || savedSt46.source === 'ohlc4') st100State.source = savedSt46.source;
        if (savedSt46.atrMethod === 'rma' || savedSt46.atrMethod === 'sma') st100State.atrMethod = savedSt46.atrMethod;
        if (savedSt46.upColor) st100State.upColor = savedSt46.upColor;
        if (savedSt46.downColor) st100State.downColor = savedSt46.downColor;
        if (isFinite(Number(savedSt46.lineWidth))) st100State.lineWidth = Math.max(1, Math.min(4, Math.round(Number(savedSt46.lineWidth))));
        if (typeof savedSt46.showHalo === 'boolean') st100State.showHalo = savedSt46.showHalo;
      } else {
        window.__dsmLS.setItem('dsm_st_adv_engulf_v46', JSON.stringify({
          enabled: true, showSignals: true,
          signalEngine: 'engulfing_adv', engulfFilter: 'instant',
          bodyOnlyRenko: true, strictColorLock: true, closedOnlySignals: true,
          period: 10, multiplier: 2.0,
          source: 'hl2', atrMethod: 'rma', upColor: '#00FF66', downColor: '#FF0040', lineWidth: 3, showHalo: true
        }));
      }
    } catch (e) {}

    function saveSt100State() {
      try {
        window.__dsmLS.setItem('dsm_st_adv_engulf_v46', JSON.stringify({
          enabled: !!st100State.enabled,
          showSignals: !!st100State.showSignals,
          signalEngine: st100State.signalEngine || 'engulfing_adv',
          engulfFilter: st100State.engulfFilter || 'instant',
          bodyOnlyRenko: st100State.bodyOnlyRenko !== false,
          strictColorLock: st100State.strictColorLock !== false,
          closedOnlySignals: st100State.closedOnlySignals !== false,
          period: Number(st100State.period) || 10,
          multiplier: Number(st100State.multiplier) || 2.0,
          source: st100State.source || 'hl2',
          atrMethod: st100State.atrMethod || 'rma',
          upColor: st100State.upColor || '#00FF66',
          downColor: st100State.downColor || '#FF0040',
          lineWidth: Number(st100State.lineWidth) || 3,
          showHalo: st100State.showHalo !== false
        }));
      } catch (e) {}
    }

    function dsmGetBarSrcPrice(c, srcKind) {
      if (!c) return 0;
      if (srcKind === 'close') return Number(c.close);
      if (srcKind === 'hlc3') return (Number(c.high) + Number(c.low) + Number(c.close)) / 3;
      if (srcKind === 'ohlc4') return (Number(c.open) + Number(c.high) + Number(c.low) + Number(c.close)) / 4;
      return (Number(c.high) + Number(c.low)) * 0.5;
    }

    function refreshAllPanesForSt100() {
      st100State.cacheKey = '';
      st100State.fastBaseKey = '';
      if (lwChart && st100Series) {
        syncNativeSt100All(candles, currentSym, st100HaloSeries, st100Series, true);
      } else {
        renderDrawings();
      }
      if (typeof extraPanes !== 'undefined' && extraPanes && extraPanes.length) {
        for (var i = 0; i < extraPanes.length; i++) {
          var ep = extraPanes[i];
          if (ep && ep.st100Series && ep.candles && ep.candles.length) {
            syncNativeSt100All(ep.candles, ep.sym, ep.st100HaloSeries, ep.st100Series, false);
          }
        }
      }
      if (typeof autoChart !== 'undefined' && autoChart && autoChart.st100Series && autoChart.candles && autoChart.candles.length) {
        syncNativeSt100All(autoChart.candles, autoChart.sym, autoChart.st100HaloSeries, autoChart.st100Series, false);
      }
    }

    function syncSt100Ui() {
      var on = !!st100State.enabled;
      var isUp = st100State.lastDir !== -1;
      var pN = Number(st100State.period) || 10;
      var mN = Number(st100State.multiplier) || 2;
      if (elSt100Btn) {
        elSt100Btn.classList.toggle('st100-up', on && isUp);
        elSt100Btn.classList.toggle('st100-dn', on && !isUp);
      }
      if (elSt100MiniLbl) {
        elSt100MiniLbl.textContent = on ? (isUp ? 'BUY' : 'SELL') : ('ST' + pN + ',' + mN);
      }
      var chip = document.getElementById('hudStIndChip');
      if (chip) {
        chip.classList.toggle('dn', on && !isUp);
        chip.classList.toggle('off', !on);
        var valStr = (on && isFinite(st100State.lastVal) && st100State.lastVal > 0)
          ? (' · ' + fmtPrice(st100State.lastVal, currentSym, false))
          : (on ? '' : ' · बंद');
        var engTag = (st100State.signalEngine !== 'classic') ? 'एडवांस एंगल्फिंग · ' : '';
        chip.textContent = '⚡ ' + engTag + 'ST(' + pN + ', ' + mN + ')' + valStr + ' ⚙';
        if (on) {
          var colUse = isUp ? (st100State.upColor || '#00FF66') : (st100State.downColor || '#FF0040');
          chip.style.color = colUse;
          chip.style.borderColor = colUse;
        } else {
          chip.style.color = '';
          chip.style.borderColor = '';
        }
      }
    }

    /* v46 Advance Engulfing + Wick-Immune Color-Locked SuperTrend Engine:
       1. Body-Only Renko Calculation: ignores outlier wicks so a red candle with a giant lower wick NEVER triggers a false BUY!
       2. Strict Candle-Color Lock: RED candles NEVER flip to BUY; GREEN candles NEVER flip to SELL (holds full straight moves!).
       3. Top Bearish Engulfing -> Instant SELL entry (exits BUY); Bottom Bullish Engulfing -> Instant BUY entry (exits SELL)!
       4. No-Repaint Live Ghost Guard: unfinished `isLiveForming` tick bricks hold trend cleanly until a real brick closes! */
    function dsmEvalAdvStStep(c, prevB, i, fpDir, fpFUp, fpFLo, fpConsecG, fpConsecR, atrVal, mult, srcKind, opts) {
      var isRnk = !!c.isRenko;
      var useBodyOnly = !!(opts.bodyOnlyRenko && isRnk);
      var effHi = useBodyOnly ? Math.max(Number(c.open), Number(c.close)) : Number(c.high);
      var effLo = useBodyOnly ? Math.min(Number(c.open), Number(c.close)) : Number(c.low);
      var oVal = Number(c.open);
      var cVal = Number(c.close);

      var srcP;
      if (useBodyOnly) {
        if (srcKind === 'close') srcP = cVal;
        else if (srcKind === 'hlc3') srcP = (effHi + effLo + cVal) / 3;
        else if (srcKind === 'ohlc4') srcP = (oVal + effHi + effLo + cVal) / 4;
        else srcP = (effHi + effLo) * 0.5;
      } else {
        srcP = dsmGetBarSrcPrice(c, srcKind);
      }

      var bUpper = srcP + mult * atrVal;
      var bLower = srcP - mult * atrVal;
      var isGreen = cVal > oVal;
      var isRed = cVal < oVal;
      var prevIsGreen = !!(prevB && Number(prevB.close) > Number(prevB.open));
      var prevIsRed = !!(prevB && Number(prevB.close) < Number(prevB.open));
      var isGhostUnfinished = !!(c.isLiveForming && opts.closedOnlySignals);

      var consecG = isGreen ? (prevIsGreen ? (fpConsecG + 1) : 1) : (isRed ? 0 : fpConsecG);
      var consecR = isRed ? (prevIsRed ? (fpConsecR + 1) : 1) : (isGreen ? 0 : fpConsecR);

      var isBearEng = false;
      var isBullEng = false;
      if (prevB) {
        if (isRnk) {
          isBearEng = isRed && (!!c.isEngulfingReversal || (prevIsGreen && cVal <= Number(prevB.open)));
          isBullEng = isGreen && (!!c.isEngulfingReversal || (prevIsRed && cVal >= Number(prevB.open)));
        } else {
          isBearEng = isRed && prevIsGreen && cVal <= Number(prevB.open) && oVal >= Number(prevB.close);
          isBullEng = isGreen && prevIsRed && cVal >= Number(prevB.open) && oVal <= Number(prevB.close);
        }
      }

      var fUp = bUpper;
      var fLo = bLower;
      var dirNow = isRed ? -1 : 1;
      var sigKind = null;

      if (i > 0 && prevB) {
        var prevClose = Number(prevB.close);
        fUp = (bUpper < fpFUp || prevClose > fpFUp) ? bUpper : fpFUp;
        fLo = (bLower > fpFLo || prevClose < fpFLo) ? bLower : fpFLo;

        if (isGhostUnfinished) {
          dirNow = fpDir;
        } else if (fpDir === 1) {
          /* Holding UPTREND: Never flip SELL on a GREEN candle when strictColorLock is ON! */
          var canFlipSell = opts.strictColorLock ? isRed : true;
          var wantSell = false;
          if (canFlipSell) {
            if (opts.useAdvEngulf) {
              if (opts.engulfFilter === 'confirm2') {
                wantSell = (consecR >= 2) || (cVal < fLo);
              } else {
                wantSell = isBearEng || (cVal < fLo);
              }
            } else {
              wantSell = (cVal < fLo);
            }
          }
          dirNow = wantSell ? -1 : 1;
          if (dirNow === -1) {
            var boxDn = Math.max(0.0001, Number(c.brickBox) || atrVal || (effHi - effLo));
            fUp = Math.max(effHi + 0.14 * boxDn, Math.min(bUpper, effHi + 0.65 * boxDn));
            sigKind = isBearEng ? 'BEAR_ENGULF' : 'ST_SELL';
          }
        } else {
          /* Holding DOWNTREND: Never flip BUY on a RED candle when strictColorLock is ON! */
          var canFlipBuy = opts.strictColorLock ? isGreen : true;
          var wantBuy = false;
          if (canFlipBuy) {
            if (opts.useAdvEngulf) {
              if (opts.engulfFilter === 'confirm2') {
                wantBuy = (consecG >= 2) || (cVal > fUp);
              } else {
                wantBuy = isBullEng || (cVal > fUp);
              }
            } else {
              wantBuy = (cVal > fUp);
            }
          }
          dirNow = wantBuy ? 1 : -1;
          if (dirNow === 1) {
            var boxUp = Math.max(0.0001, Number(c.brickBox) || atrVal || (effHi - effLo));
            fLo = Math.min(effLo - 0.14 * boxUp, Math.max(bLower, effLo - 0.65 * boxUp));
            sigKind = isBullEng ? 'BULL_ENGULF' : 'ST_BUY';
          }
        }
      }

      /* Visual Body Guard on Renko: Keep green line cleanly below body & red line cleanly above body during continuation! */
      if (useBodyOnly && !isGhostUnfinished) {
        var padB = Math.max(0.0001, (Number(c.brickBox) || atrVal || (effHi - effLo)) * 0.10);
        if (dirNow === 1 && fLo > effLo - padB) fLo = effLo - padB;
        if (dirNow === -1 && fUp < effHi + padB) fUp = effHi + padB;
      }

      var valNow = (dirNow === 1) ? fLo : fUp;
      var sigNow = (i > 0 && dirNow !== fpDir) ? (dirNow === 1 ? 'BUY' : 'SELL') : null;
      return {
        idx: i, time: c.time, origTime: c.origTime || c.time,
        open: oVal, high: Number(c.high), low: Number(c.low), close: cVal,
        val: valNow, dir: dirNow, signal: sigNow, sigKind: sigKind,
        isBearEng: isBearEng, isBullEng: isBullEng,
        atr: atrVal, fUp: fUp, fLo: fLo,
        consecG: consecG, consecR: consecR
      };
    }

    function computeSupertrend100_1(bars, symId, periodOverride, multOverride) {
      if (!bars || bars.length < 2) return [];
      var n = bars.length;
      var lastB = bars[n - 1];
      var isRnkBars = !!(lastB && lastB.isRenko);
      var _pRaw = (periodOverride !== undefined && periodOverride !== null) ? Number(periodOverride) : Number(st100State.period);
      var _mRaw = (multOverride !== undefined && multOverride !== null) ? Number(multOverride) : Number(st100State.multiplier);
      var period = isFinite(_pRaw) ? Math.max(1, Math.min(500, Math.round(_pRaw))) : 10;
      var mult = isFinite(_mRaw) ? Math.max(0, Math.min(50, _mRaw)) : 2.1;
      var srcKind = st100State.source || 'hl2';
      var atrMeth = st100State.atrMethod || 'rma';
      var opts = {
        useAdvEngulf: (st100State.signalEngine !== 'classic'),
        engulfFilter: (st100State.engulfFilter === 'confirm2') ? 'confirm2' : 'instant',
        bodyOnlyRenko: (st100State.bodyOnlyRenko !== false),
        strictColorLock: (st100State.strictColorLock !== false),
        closedOnlySignals: (st100State.closedOnlySignals !== false)
      };
      var useCache = (!activeCtxPaneUid && !periodOverride && !multOverride);
      var useAdaptiveSt = false;
      try {
        var curProfSt = window.__DSM_APP_MODE || 'manual';
        if ((curProfSt === 'replay' || (typeof replayState !== 'undefined' && replayState && replayState.active)) && window.v80RplIntel && window.v80RplIntel.enabled && window.v80RplIntel.adaptive) {
          useAdaptiveSt = true;
        } else if (curProfSt === 'autobot' && window.v81Pipeline && window.v81Pipeline.autobotPromoted && window.v81Pipeline.autobotCfg && window.v81Pipeline.autobotCfg.useIntel && window.v81Pipeline.autobotCfg.adaptive) {
          useAdaptiveSt = true;
        }
      } catch (e) {}
      var stTag = (isRnkBars ? 'R' : 'C') + period + '_' + mult + '_' + srcKind + '_' + atrMeth
        + '_' + (opts.useAdvEngulf ? 'E' : 'S') + '_' + opts.engulfFilter
        + '_' + (opts.bodyOnlyRenko ? '1' : '0') + (opts.strictColorLock ? '1' : '0') + (opts.closedOnlySignals ? '1' : '0')
        + (useAdaptiveSt ? '_ADP1' : '_ADP0');
      var key = (symId || currentSym) + '|' + (currentTf || '5m') + '|' + stTag + '|' + n + '|' + lastB.time + '|' + lastB.high + '|' + lastB.low + '|' + lastB.close + '|' + (lastB.isLiveForming ? 'G' : 'F');
      if (useCache && st100State.cacheKey === key && st100State.cacheArr.length === n) {
        return st100State.cacheArr;
      }

      /* O(1) Incremental Fast Path for Wilder RMA on live tick! */
      var basePrefix = (symId || currentSym) + '|' + (currentTf || '5m') + '|' + stTag + '|' + n + '|' + lastB.time;
      if (useCache && !useAdaptiveSt && atrMeth === 'rma' && st100State.fastBaseKey === basePrefix && st100State.cacheArr.length === n && st100State.fastPrev) {
        var fp = st100State.fastPrev;
        var k = n - 1;
        var prevBarL = bars[k - 1];
        var useBL = !!(opts.bodyOnlyRenko && lastB.isRenko);
        var eHiL = useBL ? Math.max(Number(lastB.open), Number(lastB.close)) : Number(lastB.high);
        var eLoL = useBL ? Math.min(Number(lastB.open), Number(lastB.close)) : Number(lastB.low);
        var trL = Math.max(0.0001, eHiL - eLoL, Math.abs(eHiL - fp.close), Math.abs(eLoL - fp.close));
        var atrL = (k < period) ? (((fp.atr * k) + trL) / (k + 1)) : (((fp.atr * (period - 1)) + trL) / period);
        st100State.cacheArr[k] = dsmEvalAdvStStep(lastB, prevBarL, k, fp.dir, fp.fUp, fp.fLo, fp.consecG || 0, fp.consecR || 0, atrL, mult, srcKind, opts);
        st100State.cacheKey = key;
        return st100State.cacheArr;
      }

      var trArr = new Array(n);
      var atr = new Array(n);
      var out = new Array(n);
      var smaSum = 0;

      for (var i = 0; i < n; i++) {
        var c = bars[i];
        var useBodyI = !!(opts.bodyOnlyRenko && c.isRenko);
        var eHi = useBodyI ? Math.max(Number(c.open), Number(c.close)) : Number(c.high);
        var eLo = useBodyI ? Math.min(Number(c.open), Number(c.close)) : Number(c.low);
        var trVal;
        if (i === 0) {
          trVal = Math.max(0.0001, eHi - eLo);
        } else {
          var pc = Number(bars[i - 1].close);
          trVal = Math.max(0.0001, eHi - eLo, Math.abs(eHi - pc), Math.abs(eLo - pc));
        }
        trArr[i] = trVal;

        if (atrMeth === 'sma') {
          smaSum += trVal;
          if (i >= period) smaSum -= trArr[i - period];
          atr[i] = smaSum / Math.min(i + 1, period);
        } else {
          if (i === 0) atr[i] = trVal;
          else if (i < period) atr[i] = ((atr[i - 1] * i) + trVal) / (i + 1);
          else atr[i] = ((atr[i - 1] * (period - 1)) + trVal) / period;
        }

        var effMultI = mult;
        if (useAdaptiveSt && mult > 0 && i >= 20) {
          var aSum20 = 0;
          for (var ai = i - 20; ai < i; ai++) aSum20 += atr[ai];
          var avgAtr20 = aSum20 / 20;
          if (avgAtr20 > 0) {
            var vrAtr = Math.max(0.70, Math.min(1.45, atr[i] / avgAtr20));
            effMultI = Number((mult * (0.85 + 0.15 * vrAtr)).toFixed(4));
          }
        }
        var prevOut = (i > 0) ? out[i - 1] : null;
        out[i] = dsmEvalAdvStStep(
          c, (i > 0 ? bars[i - 1] : null), i,
          prevOut ? prevOut.dir : 1,
          prevOut ? prevOut.fUp : 0,
          prevOut ? prevOut.fLo : 0,
          prevOut ? prevOut.consecG : 0,
          prevOut ? prevOut.consecR : 0,
          atr[i], effMultI, srcKind, opts
        );
      }

      if (useCache) {
        st100State.cacheKey = key;
        st100State.cacheArr = out;
        st100State.fastBaseKey = basePrefix;
        if (n >= 2) {
          var p2 = out[n - 2];
          st100State.fastPrev = {
            close: p2.close, atr: p2.atr, fUp: p2.fUp, fLo: p2.fLo,
            dir: p2.dir, consecG: p2.consecG, consecR: p2.consecR
          };
        }
      }
      return out;
    }

    function buildSt100Markers(arr) {
      var markers = [];
      if (!st100State.showSignals || !arr || arr.length < 2) return markers;
      var upC = st100State.upColor || '#00FF66';
      var dnC = st100State.downColor || '#FF0040';
      for (var i = 1; i < arr.length; i++) {
        var it = arr[i];
        if (!it.signal) continue;
        var isBuy = it.signal === 'BUY';
        markers.push({
          time: it.time,
          position: isBuy ? 'belowBar' : 'aboveBar',
          color: isBuy ? upC : dnC,
          shape: isBuy ? 'arrowUp' : 'arrowDown',
          text: isBuy ? 'BUY' : 'SELL',
          size: 1
        });
      }
      return markers;
    }

    function syncNativeSt100All(bars, symId, haloSer, mainSer, isMain) {
      if (!mainSer) return;
      if (!st100State.enabled || !bars || bars.length < 2) {
        try {
          if (haloSer) { haloSer.applyOptions({ visible: false }); haloSer.setData([]); }
          mainSer.applyOptions({ visible: false });
          mainSer.setData([]);
          mainSer.setMarkers([]);
        } catch (e) {}
        if (isMain) syncSt100Ui();
        return;
      }

      var arr = computeSupertrend100_1(bars, symId);
      if (!arr || arr.length < 2) return;

      var upC = st100State.upColor || '#00FF66';
      var dnC = st100State.downColor || '#FF0040';
      var lwVal = Math.max(1, Math.min(4, Math.round(Number(st100State.lineWidth) || 3)));
      var haloOn = (st100State.showHalo !== false);

      var haloData = new Array(arr.length);
      var lineData = new Array(arr.length);
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        var col = it.dir === 1 ? upC : dnC;
        haloData[i] = { time: it.time, value: it.val };
        lineData[i] = { time: it.time, value: it.val, color: col };
      }

      var last = arr[arr.length - 1];
      var lastCol = last.dir === 1 ? upC : dnC;
      try {
        if (haloSer) {
          haloSer.applyOptions({ visible: haloOn, lineWidth: lwVal + 1 });
          haloSer.setData(haloOn ? haloData : []);
        }
        mainSer.applyOptions({ visible: true, color: lastCol, lineWidth: lwVal });
        mainSer.setData(lineData);
        mainSer.setMarkers(buildSt100Markers(arr));
        mainSer._st100LastCount = arr.length;
        mainSer._st100LastSig = last.signal || '';
      } catch (e) {}

      if (isMain) {
        st100State.lastDir = last.dir;
        st100State.lastVal = last.val;
        syncSt100Ui();
      }
    }

    function syncNativeSt100Tick(bars, symId, haloSer, mainSer, isMain) {
      if (!mainSer || !st100State.enabled || !bars || bars.length < 2) return;
      var arr = computeSupertrend100_1(bars, symId);
      if (!arr || arr.length < 2) return;
      var last = arr[arr.length - 1];
      var upC = st100State.upColor || '#00FF66';
      var dnC = st100State.downColor || '#FF0040';
      var col = last.dir === 1 ? upC : dnC;
      try {
        if (mainSer._st100LastCount && Math.abs(arr.length - mainSer._st100LastCount) > 1) {
          syncNativeSt100All(bars, symId, haloSer, mainSer, isMain);
          return;
        }
        if (haloSer && st100State.showHalo !== false) haloSer.update({ time: last.time, value: last.val });
        mainSer.update({ time: last.time, value: last.val, color: col });
        if (isMain && st100State.lastDir !== last.dir) {
          mainSer.applyOptions({ color: col });
        }
        var sigNow = last.signal || '';
        if (mainSer._st100LastCount !== arr.length || mainSer._st100LastSig !== sigNow) {
          mainSer.setMarkers(buildSt100Markers(arr));
          mainSer._st100LastCount = arr.length;
          mainSer._st100LastSig = sigNow;
        }
      } catch (e) {
        syncNativeSt100All(bars, symId, haloSer, mainSer, isMain);
      }

      if (isMain) {
        var dirChanged = (st100State.lastDir !== last.dir);
        st100State.lastDir = last.dir;
        st100State.lastVal = last.val;
        if (dirChanged) syncSt100Ui();
      }
    }

    function drawSupertrend100_1Overlay(ctx, b) {
      if (lwChart) return;
      if (!st100State.enabled || !candles || candles.length < 2) return;

      var arr = computeSupertrend100_1(candles, currentSym);
      if (!arr || arr.length < 2) return;

      var UP_COL = st100State.upColor || '#00FF66';
      var DN_COL = st100State.downColor || '#FF0040';
      var lwVal = Math.max(1, Math.min(4, Number(st100State.lineWidth) || 3));
      var startIdx = Math.max(0, arr.length - 75);
      var pts = [];
      for (var i = startIdx; i < arr.length; i++) {
        var it = arr[i];
        var x = timeToX(it.time);
        var y = priceToY(it.val);
        if (x === null || y === null || !isFinite(x) || !isFinite(y)) continue;
        pts.push({ x: x, y: y, dir: it.dir, signal: it.signal });
      }
      if (pts.length < 2) return;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, b.plotW, b.plotH);
      ctx.clip();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (st100State.showHalo !== false) {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = lwVal + 2;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (var p1 = 1; p1 < pts.length; p1++) ctx.lineTo(pts[p1].x, pts[p1].y);
        ctx.stroke();
      }

      for (var k = 1; k < pts.length; k++) {
        ctx.strokeStyle = pts[k].dir === 1 ? UP_COL : DN_COL;
        ctx.lineWidth = lwVal;
        ctx.beginPath();
        ctx.moveTo(pts[k - 1].x, pts[k - 1].y);
        ctx.lineTo(pts[k].x, pts[k].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* ================= EXTENSIBLE INDICATOR DOUBLE-TAP HIT-TEST & ORIGINAL SETTINGS MODAL ================= */
    function dsmPointToSegDist(px, py, x1, y1, x2, y2) {
      var dx = x2 - x1, dy = y2 - y1;
      var len2 = dx * dx + dy * dy;
      if (len2 < 0.0001) return Math.hypot(px - x1, py - y1);
      var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function hitTestChartIndicator(sx, sy) {
      if (!candles || candles.length < 2) return null;
      var tRaw = xToTime(sx);
      var lg = timeToLogical(tRaw);
      var cIdx = Math.round(lg);

      /* Check SuperTrend Line with finger-friendly 24px touch corridor! */
      if (st100State.enabled) {
        var stArr = computeSupertrend100_1(candles, currentSym);
        if (stArr && stArr.length >= 2) {
          var minD = Infinity;
          var iStart = Math.max(0, cIdx - 3);
          var iEnd = Math.min(stArr.length - 1, cIdx + 3);
          for (var i = iStart; i <= iEnd; i++) {
            var xA = timeToX(stArr[i].time);
            var yA = priceToY(stArr[i].val);
            if (xA === null || yA === null) continue;
            var dPt = Math.hypot(sx - xA, sy - yA);
            if (dPt < minD) minD = dPt;
            if (i + 1 <= iEnd) {
              var xB = timeToX(stArr[i + 1].time);
              var yB = priceToY(stArr[i + 1].val);
              if (xB !== null && yB !== null) {
                var dSeg = dsmPointToSegDist(sx, sy, xA, yA, xB, yB);
                if (dSeg < minD) minD = dSeg;
              }
            }
          }
          if (minD <= 24) return 'supertrend';
        }
      }
      return null;
    }

    function renderIndicatorSettingsModal() {
      var body = document.getElementById('indSetBody');
      var tIn = document.getElementById('indTabInputs');
      var tSt = document.getElementById('indTabStyle');
      var titleEl = document.getElementById('indSetTitle');
      if (!body) return;

      var isInputs = (indSettingsCtx.tab !== 'style');
      if (tIn) tIn.classList.toggle('active', isInputs);
      if (tSt) tSt.classList.toggle('active', !isInputs);
      if (titleEl) titleEl.textContent = '⚡ सुपरट्रेंड (' + st100State.period + ', ' + st100State.multiplier + ') — ओरिजिनल सेटिंग';

      function indColorDots(activeCol, kind) {
        return IND_STYLE_COLORS.map(function(col) {
          var act = (String(activeCol).toLowerCase() === col.toLowerCase()) ? ' active' : '';
          return '<button class="bs-dot' + act + '" style="background:' + col + ';" onclick="indSetColor(\'' + kind + '\',\'' + col + '\',event)"></button>';
        }).join('') + '<input class="bs-col-pick" type="color" value="' + (activeCol || '#00FF66') + '" onchange="indSetColor(\'' + kind + '\',this.value,event)" />';
      }

      if (isInputs) {
        var curSrc = st100State.source || 'hl2';
        var curMeth = st100State.atrMethod || 'rma';
        var isAdvEng = (st100State.signalEngine !== 'classic');
        var isConf2 = (st100State.engulfFilter === 'confirm2');
        var isBodyOnly = (st100State.bodyOnlyRenko !== false);
        var isColorLock = (st100State.strictColorLock !== false);
        var isClosedOnly = (st100State.closedOnlySignals !== false);
        body.innerHTML =
          '<div class="bs-sec" style="border-color:rgba(0,255,102,0.52);">' +
            '<div class="bs-lbl"><span style="color:#00FF66;">सिग्नल इंजन (Signal Engine)</span><span style="color:#FFE047;">' + (isAdvEng ? 'एडवांस एंगल्फिंग' : 'सामान्य ST') + '</span></div>' +
            '<div class="ct-meth-row">' +
              '<button class="ct-meth-btn' + (isAdvEng ? ' active' : '') + '" onclick="indSetSignalEngine(\'engulfing_adv\',event)">⚡ एडवांस एंगल्फिंग</button>' +
              '<button class="ct-meth-btn' + (!isAdvEng ? ' active' : '') + '" onclick="indSetSignalEngine(\'classic\',event)">📊 सामान्य सुपरट्रेंड</button>' +
            '</div>' +
            (isAdvEng ? (
              '<div class="bs-lbl" style="margin-top:3px;"><span>साइडवेज़ / रिवर्सल फ़िल्टर</span><span style="color:#00FFAA;">' + (isConf2 ? '2-बॉक्स / ST पुष्टि' : 'तुरंत टॉप/बॉटम') + '</span></div>' +
              '<div class="ct-meth-row">' +
                '<button class="ct-meth-btn' + (!isConf2 ? ' active' : '') + '" onclick="indSetEngulfFilter(\'instant\',event)">⚡ तुरंत एंगल्फिंग</button>' +
                '<button class="ct-meth-btn' + (isConf2 ? ' active' : '') + '" onclick="indSetEngulfFilter(\'confirm2\',event)">🛡 2-बॉक्स फ़िल्टर</button>' +
              '</div>'
            ) : '') +
            '<div class="bs-lbl" style="margin-top:3px;"><span>रेंको बॉडी-ओनली (विक सुरक्षा)</span>' +
              '<button class="ct-chip' + (isBodyOnly ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'bodyOnlyRenko\',event)">' + (isBodyOnly ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
            '<div class="bs-lbl"><span>रंग लॉक (लाल पर BUY नहीं)</span>' +
              '<button class="ct-chip' + (isColorLock ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'strictColorLock\',event)">' + (isColorLock ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
            '<div class="bs-lbl"><span>केवल क्लोज़्ड कैंडल सिग्नल</span>' +
              '<button class="ct-chip' + (isClosedOnly ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'closedOnlySignals\',event)">' + (isClosedOnly ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>एटीआर लंबाई (ATR Length)</span><span style="color:#FFE047;">वर्तमान: ' + st100State.period + '</span></div>' +
            '<div class="ct-inp-row">' +
              '<input id="indStPerInp" class="ct-inp" type="number" min="1" max="500" step="1" value="' + st100State.period + '" onchange="indApplyInputs(event)" />' +
              '<button class="ct-apply-btn" onclick="indApplyInputs(event)">लागू</button>' +
            '</div>' +
            '<div class="bs-lbl" style="margin-top:2px;"><span>गुणक (0.0 से 50.0 — 100% मुक्त)</span><span style="color:#00FF66;">वर्तमान: ' + st100State.multiplier + '</span></div>' +
            '<div class="ct-inp-row">' +
              '<input id="indStMultInp" class="ct-inp" type="number" min="0" max="50" step="0.1" value="' + st100State.multiplier + '" onchange="indApplyInputs(event)" />' +
              '<button class="ct-apply-btn" onclick="indApplyInputs(event)">लागू</button>' +
            '</div>' +
            '<div class="bs-lbl" style="margin-top:2px;"><span>त्वरित प्रीसेट (1 टैप में सेट)</span></div>' +
            '<div class="ct-chips">' +
              [[10,2.1],[1,1],[10,0],[10,2],[7,3]].map(function(pr) {
                var act = (Number(st100State.period) === pr[0] && Math.abs(Number(st100State.multiplier) - pr[1]) < 0.01);
                return '<button class="ct-chip' + (act ? ' active' : '') + '" onclick="indQuickPreset(' + pr[0] + ',' + pr[1] + ',event)">' + pr[0] + ',' + pr[1] + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>कीमत स्रोत (Source)</span><span style="color:#FFE047;">' + curSrc.toUpperCase() + '</span></div>' +
            '<div class="ct-chips" style="grid-template-columns:repeat(4,1fr);">' +
              [['hl2','HL2'],['close','Close'],['hlc3','HLC3'],['ohlc4','OHLC4']].map(function(s) {
                return '<button class="ct-chip' + (curSrc === s[0] ? ' active' : '') + '" onclick="indSetSource(\'' + s[0] + '\',event)">' + s[1] + '</button>';
              }).join('') +
            '</div>' +
            '<div class="bs-lbl" style="margin-top:2px;"><span>एटीआर गणना विधि (ATR Method)</span></div>' +
            '<div class="ct-meth-row">' +
              '<button class="ct-meth-btn' + (curMeth === 'rma' ? ' active' : '') + '" onclick="indSetAtrMethod(\'rma\',event)">RMA (ओरिजिनल)</button>' +
              '<button class="ct-meth-btn' + (curMeth === 'sma' ? ' active' : '') + '" onclick="indSetAtrMethod(\'sma\',event)">SMA (साधारण)</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-foot">' +
            '<button class="bs-btn" onclick="indResetOriginal(10,3,event)">↺ मूल (10, 3)</button>' +
            '<button class="bs-btn gold" onclick="indResetOriginal(10,2,event)">⚡ सेट (10, 2)</button>' +
            '<button class="bs-btn green" onclick="closeIndicatorSettingsModal(event)">ठीक</button>' +
          '</div>';
      } else {
        var lwNow = Number(st100State.lineWidth) || 3;
        body.innerHTML =
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>तेज़ी रेखा रंग (Up Trend)</span></div>' +
            '<div class="bs-col-row">' + indColorDots(st100State.upColor, 'up') + '</div>' +
            '<div class="bs-lbl"><span>मंदी रेखा रंग (Down Trend)</span></div>' +
            '<div class="bs-col-row">' + indColorDots(st100State.downColor, 'dn') + '</div>' +
          '</div>' +
          '<div class="bs-sec">' +
            '<div class="bs-lbl"><span>रेखा की मोटाई (Line Width)</span><span style="color:#FFE047;">' + lwNow + 'px</span></div>' +
            '<div class="ct-chips" style="grid-template-columns:repeat(4,1fr);">' +
              [1, 2, 3, 4].map(function(w) {
                return '<button class="ct-chip' + (lwNow === w ? ' active' : '') + '" onclick="indSetLineWidth(' + w + ',event)">' + w + 'px</button>';
              }).join('') +
            '</div>' +
            '<div class="bs-lbl" style="margin-top:3px;"><span>BUY / SELL सिग्नल लेबल</span>' +
              '<button class="ct-chip' + (st100State.showSignals ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'showSignals\',event)">' + (st100State.showSignals ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
            '<div class="bs-lbl"><span>आउटलाइन ग्लो (Black Halo)</span>' +
              '<button class="ct-chip' + (st100State.showHalo !== false ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'showHalo\',event)">' + (st100State.showHalo !== false ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
            '<div class="bs-lbl"><span>इंडिकेटर दृश्यता (Visibility)</span>' +
              '<button class="ct-chip' + (st100State.enabled ? ' active' : '') + '" style="height:22px;padding:0 10px;" onclick="indToggleFlag(\'enabled\',event)">' + (st100State.enabled ? 'चालू (ON)' : 'बंद (OFF)') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="bs-foot">' +
            '<button class="bs-btn" onclick="indResetOriginal(10,3,event)">↺ मूल (10, 3)</button>' +
            '<button class="bs-btn gold" onclick="indResetOriginal(10,2,event)">⚡ सेट (10, 2)</button>' +
            '<button class="bs-btn green" onclick="closeIndicatorSettingsModal(event)">ठीक</button>' +
          '</div>';
      }
    }

    function openIndicatorSettingsModal(indId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      closeAllPopovers();
      indSettingsCtx.open = true;
      indSettingsCtx.indId = indId || 'supertrend';
      renderIndicatorSettingsModal();
      var bd = document.getElementById('indSettingsBackdrop');
      if (bd) bd.classList.add('open');
    }
    window.openIndicatorSettingsModal = openIndicatorSettingsModal;

    window.closeIndicatorSettingsModal = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      indSettingsCtx.open = false;
      var bd = document.getElementById('indSettingsBackdrop');
      if (bd) bd.classList.remove('open');
    };

    window.setIndSettingsTab = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      indSettingsCtx.tab = (tab === 'style') ? 'style' : 'inputs';
      renderIndicatorSettingsModal();
    };

    window.indApplyInputs = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var pEl = document.getElementById('indStPerInp');
      var mEl = document.getElementById('indStMultInp');
      var _pv = Number(pEl ? pEl.value : st100State.period);
      var _mv = Number(mEl ? mEl.value : st100State.multiplier);
      var p = isFinite(_pv) ? Math.max(1, Math.min(500, Math.round(_pv))) : 10;
      var m = isFinite(_mv) ? Math.max(0, Math.min(50, _mv)) : 2.1;
      st100State.period = p;
      st100State.multiplier = m;
      chartTypeState.stPeriod = p;
      chartTypeState.stMult = m;
      saveSt100State();
      saveChartTypeState();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
      showSmartToast('⚡ सुपरट्रेंड अपडेट: (' + p + ', ' + m + ')');
    };

    window.indQuickPreset = function(p, m, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.period = p;
      st100State.multiplier = m;
      chartTypeState.stPeriod = p;
      chartTypeState.stMult = m;
      saveSt100State();
      saveChartTypeState();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
      showSmartToast('⚡ सुपरट्रेंड प्रीसेट: (' + p + ', ' + m + ')');
    };

    window.indSetSource = function(src, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.source = src;
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
    };

    window.indSetAtrMethod = function(meth, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.atrMethod = (meth === 'sma') ? 'sma' : 'rma';
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
    };

    window.indSetColor = function(kind, col, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (kind === 'up') st100State.upColor = col;
      else st100State.downColor = col;
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
    };

    window.indSetLineWidth = function(w, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.lineWidth = Math.max(1, Math.min(4, Math.round(Number(w) || 3)));
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
    };

    window.indToggleFlag = function(key, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State[key] = !st100State[key];
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
    };

    window.indSetSignalEngine = function(eng, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.signalEngine = (eng === 'classic') ? 'classic' : 'engulfing_adv';
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
      showSmartToast(st100State.signalEngine === 'engulfing_adv'
        ? '⚡ एडवांस एंगल्फिंग सिग्नल इंजन चालू'
        : '📊 सामान्य सुपरट्रेंड इंजन चालू');
    };

    window.indSetEngulfFilter = function(flt, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.engulfFilter = (flt === 'confirm2') ? 'confirm2' : 'instant';
      saveSt100State();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
      showSmartToast(st100State.engulfFilter === 'confirm2'
        ? '🛡 2-बॉक्स साइडवेज़ फ़िल्टर चालू'
        : '⚡ तुरंत एंगल्फिंग एंट्री/एग्जिट चालू');
    };

    window.indResetOriginal = function(pVal, mVal, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.enabled = true;
      st100State.showSignals = true;
      st100State.signalEngine = 'engulfing_adv';
      st100State.engulfFilter = 'instant';
      st100State.bodyOnlyRenko = true;
      st100State.strictColorLock = true;
      st100State.closedOnlySignals = true;
      st100State.period = pVal;
      st100State.multiplier = mVal;
      st100State.source = 'hl2';
      st100State.atrMethod = 'rma';
      st100State.upColor = '#00FF66';
      st100State.downColor = '#FF0040';
      st100State.lineWidth = 3;
      st100State.showHalo = true;
      chartTypeState.stPeriod = pVal;
      chartTypeState.stMult = mVal;
      saveSt100State();
      saveChartTypeState();
      refreshAllPanesForSt100();
      renderIndicatorSettingsModal();
      showSmartToast('↺ सुपरट्रेंड (' + pVal + ', ' + mVal + ') लागू');
    };

    window.toggleSt100Indicator = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.enabled = !st100State.enabled;
      saveSt100State();
      syncSt100Ui();
      refreshAllPanesForSt100();
      showSmartToast(st100State.enabled ? ('⚡ सुपरट्रेंड (' + st100State.period + ', ' + st100State.multiplier + ') चालू') : '⚡ सुपरट्रेंड बंद');
    };

    window.setSt100Enabled = function(flag, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.enabled = !!flag;
      saveSt100State();
      syncSt100Ui();
      refreshAllPanesForSt100();
      showSmartToast(st100State.enabled ? ('⚡ सुपरट्रेंड (' + st100State.period + ', ' + st100State.multiplier + ') चालू') : '⚡ सुपरट्रेंड बंद');
    };

    window.toggleSt100Signals = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      st100State.showSignals = !st100State.showSignals;
      saveSt100State();
      syncSt100Ui();
      refreshAllPanesForSt100();
      showSmartToast(st100State.showSignals ? '⚡ BUY / SELL सिग्नल चालू' : '⚡ BUY / SELL सिग्नल बंद');
    };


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


    /* ================= v71 DELTA-STYLE 0.05s SPA 4-PROFILE ENGINE + MULTI-THREADED WEB WORKER BACKTEST ================= */
    var V71_PROFILES_KEY = 'dsm_v71_profiles_v1';
    var __v71ReplaySavedSession = null;

    var __v71Profiles = {
      manual:  { sym: 'BTCUSD', tf: '5m', chartType: 'candles', multiLayout: '1', extraPanes: [] },
      autobot: { sym: 'BTCUSD', tf: '5m', chartType: 'candles', multiLayout: '1', extraPanes: [] },
      replay:  { sym: 'BTCUSD', tf: '5m', chartType: 'candles', multiLayout: '1', extraPanes: [] },
      real:    { sym: 'BTCUSD', tf: '5m', chartType: 'candles', multiLayout: '1', extraPanes: [] }
    };

    try {
      var _svPr = JSON.parse(window.__dsmLS.getItem(V71_PROFILES_KEY) || 'null');
      if (_svPr && typeof _svPr === 'object') {
        ['manual', 'autobot', 'replay', 'real'].forEach(function(pk) {
          if (_svPr[pk] && typeof _svPr[pk] === 'object') Object.assign(__v71Profiles[pk], _svPr[pk]);
        });
      }
    } catch (e) {}

    function v71SaveProfiles() {
      try {
        window.__dsmLS.setItem(V71_PROFILES_KEY, JSON.stringify(__v71Profiles));
        window.__dsmLS.setItem('dsm_v71_active_profile', window.__DSM_APP_MODE || 'manual');
      } catch (e) {}
    }

    function v71SyncTopBarUi() {
      var cur = window.__DSM_APP_MODE || 'manual';
      if (document.body) {
        document.body.classList.remove('mode-manual', 'mode-autobot', 'mode-replay', 'mode-real');
        document.body.classList.add('mode-' + cur);
      }
      ['manual', 'autobot', 'replay', 'real'].forEach(function(m) {
        var el = document.getElementById('v71Tab_' + m);
        if (el) el.classList.toggle('active', m === cur);
      });
      var dAuto = document.getElementById('v71DotAuto');
      var dRpl = document.getElementById('v71DotRpl');
      var dReal = document.getElementById('v71DotReal');
      if (dAuto) dAuto.classList.toggle('bg-live', !!(typeof dsmautosp !== 'undefined' && dsmautosp && dsmautosp.enabled));
      if (dRpl) dRpl.classList.toggle('bg-rpl', !!((typeof replayState !== 'undefined' && replayState.active) || __v71ReplaySavedSession));
      if (dReal) dReal.classList.toggle('bg-live', !!(typeof brokerState !== 'undefined' && brokerState && brokerState.connected));
    }

    function v71SnapshotCurrentProfile(profKey) {
      var st = __v71Profiles[profKey];
      if (!st) return;
      st.sym = currentSym || 'BTCUSD';
      st.tf = currentTf || '5m';
      st.chartType = (typeof chartTypeState !== 'undefined' && chartTypeState.type === 'renko') ? 'renko' : 'candles';
      st.multiLayout = (typeof multiLayout !== 'undefined' && multiLayout) ? multiLayout : '1';
      st.extraPanes = (typeof extraPanes !== 'undefined' && Array.isArray(extraPanes))
        ? extraPanes.map(function(p) { return { sym: p.sym || 'BTCUSD', tf: p.tf || '5m' }; })
        : [];
      if (profKey === 'replay' && typeof replayState !== 'undefined' && replayState.active) {
        if (typeof pauseReplayTimer === 'function') pauseReplayTimer();
        __v71ReplaySavedSession = {
          allCandles: replayState.allCandles ? replayState.allCandles.slice() : [],
          rawCandles: rawCandles ? rawCandles.slice() : [],
          candles: candles ? candles.slice() : [],
          futureCandles: replayState.futureCandles ? replayState.futureCandles.slice() : [],
          curTarget: replayState.curTarget || null,
          simTime: replayState.simTime || 0,
          remainSec: replayState.remainSec || 0,
          speed: replayState.speed || '1',
          wasPlaying: replayState.phase === 'playing'
        };
      }
      v71SaveProfiles();
    }

    function v71RestoreReplaySessionOrPreload() {
      if (__v71ReplaySavedSession && __v71ReplaySavedSession.candles && __v71ReplaySavedSession.candles.length >= 10) {
        var rs = __v71ReplaySavedSession;
        replayState.active = true;
        replayState.allCandles = rs.allCandles.slice();
        rawCandles = rs.rawCandles.slice();
        candles = rs.candles.slice();
        replayState.futureCandles = rs.futureCandles.slice();
        replayState.curTarget = rs.curTarget;
        replayState.simTime = rs.simTime;
        replayState.remainSec = rs.remainSec;
        replayState.speed = rs.speed;
        replayState.phase = 'paused';
        if (lwChart && candleSeries) {
          try {
            candleSeries.setData(candles.map(dsmMapBarForLw));
            if (typeof syncMainVolumeAll === 'function') syncMainVolumeAll();
            var n = candles.length;
            if (n > 55) lwChart.timeScale().setVisibleLogicalRange({ from: n - 55, to: n + 14 });
          } catch (e) {}
        }
        if (typeof computeSupertrend10_2 === 'function') computeSupertrend10_2();
        if (typeof updateReplayBarUi === 'function') updateReplayBarUi();
        if (typeof renderDrawings === 'function') renderDrawings();
        if (typeof updatePosDock === 'function') updatePosDock();
        return;
      }
      if (typeof window.v65FetchOriginalDelta2025 === 'function') {
        var sObj = getSymObj();
        var tfId = dsmautospRpl.selectedTf || currentTf || '5m';
        window.v65FetchOriginalDelta2025(sObj, tfId, dsmautospRpl.rangeMode || '2025_1y', null).then(function(res) {
          if (window.__DSM_APP_MODE !== 'replay') return;
          if (res && res.bars && res.bars.length >= 30) {
            replayState.active = true;
            replayState.allCandles = res.bars.slice();
            if (typeof commitReplayCutAt === 'function') {
              commitReplayCutAt(res.cutIdx);
              if (typeof pauseReplayTimer === 'function') pauseReplayTimer();
              replayState.phase = 'paused';
              if (typeof updateReplayBarUi === 'function') updateReplayBarUi();
            }
            showSmartToast('⚡ 1 जन 2025 ओरिजिनल डेल्टा चार्ट तैयार (' + res.bars.length + ' कैंडल)');
          }
        }).catch(function() {});
      }
    }

    window.dsmSwitchProfile = function(nextMode, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (['manual', 'autobot', 'replay', 'real'].indexOf(nextMode) === -1) return;
      var prevMode = window.__DSM_APP_MODE || 'manual';
      if (prevMode === nextMode) return;

      if (typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept(null);
      v71SnapshotCurrentProfile(prevMode);

      window.__DSM_APP_MODE = nextMode;
      v71SaveProfiles();
      v71SyncTopBarUi();

      var target = __v71Profiles[nextMode];
      var needLiveReload = false;

      if (prevMode === 'replay' && nextMode !== 'replay') {
        if (typeof pauseReplayTimer === 'function') pauseReplayTimer();
        replayState.active = false;
        replayState.phase = 'off';
        if (elReplayBar) elReplayBar.classList.remove('open');
        if (document.body) document.body.classList.remove('v65-replay-open');
        needLiveReload = true;
      }

      if (target.sym && SYMBOLS[target.sym] && currentSym !== target.sym) {
        currentSym = target.sym;
        needLiveReload = true;
      }
      if (target.tf && TF_MAP[target.tf] && currentTf !== target.tf) {
        currentTf = target.tf;
        if (typeof elTfMiniLbl !== 'undefined' && elTfMiniLbl) elTfMiniLbl.textContent = currentTf;
        if (typeof elTfPopCur !== 'undefined' && elTfPopCur) elTfPopCur.textContent = currentTf;
        needLiveReload = true;
      }
      if (typeof chartTypeState !== 'undefined') {
        var wantType = (target.chartType === 'renko') ? 'renko' : 'candles';
        if (chartTypeState.type !== wantType) {
          chartTypeState.type = wantType;
          if (typeof syncChartTypeUi === 'function') syncChartTypeUi();
        }
      }

      if (typeof applyMultiLayout === 'function' && typeof multiLayout !== 'undefined') {
        var wantLay = target.multiLayout || '1';
        if (multiLayout !== wantLay) {
          applyMultiLayout(wantLay);
        }
      }

      if (nextMode === 'replay') {
        v71RestoreReplaySessionOrPreload();
      } else {
        if (needLiveReload) {
          if (typeof loadDeltaCandles === 'function') loadDeltaCandles();
          if (typeof subscribeWsForCurrent === 'function') subscribeWsForCurrent();
        }
        if (nextMode === 'real' && typeof brokerState !== 'undefined' && brokerState.url && typeof syncBrokerNow === 'function') {
          syncBrokerNow(false);
        }
      }

      if (typeof renderDrawings === 'function') renderDrawings();
      if (typeof updatePosDock === 'function') updatePosDock();
      if (typeof updateTopQuickTradeBar === 'function') updateTopQuickTradeBar();

      var lblMap = { manual: '👤 मैनुअल प्रोफ़ाइल', autobot: '⚡ ऑटो बॉट प्रोफ़ाइल', replay: '⏪ रीप्ले 1Y प्रोफ़ाइल', real: '🔗 रियल डेल्टा प्रोफ़ाइल' };
      showSmartToast(lblMap[nextMode] + ' सक्रिय (0.05s स्विच)');
    };

    /* ================= v71 MULTI-THREADED INLINE BLOB WEB WORKER FOR 1-YEAR BACKTEST ================= */
    var V71_WORKER_SRC = [
      'self.onmessage = function(ev) {',
      '  try {',
      '    var d = ev.data || {};',
      '    var bars = d.bars || [];',
      '    if (bars.length < 25) { self.postMessage({ ok: false }); return; }',
      '    var period = Math.max(2, Math.min(200, Number(d.period) || 10));',
      '    var mult = Math.max(0.5, Math.min(10, Number(d.mult) || 2.0));',
      '    var cSize = Number(d.cSize) || 0.001;',
      '    var usdRate = Number(d.usdRate) || 85;',
      '    var dec = Number(d.dec) || 1;',
      '    var lev = 25;',
      '    var feeRate = 0.00059;',
      '    var maxReloads = 5;',
      '    var reloadOnZero = !!d.reloadOnZero;',
      '    var reloadBankFirst = !!d.reloadBankFirst;',
      '    var startTimeCutoff = Number(d.startTimeCutoff) || 1735689600;',
      '    var n = bars.length;',
      '    var atr = new Float64Array(n);',
      '    var dir = new Int8Array(n);',
      '    var fUp = new Float64Array(n);',
      '    var fLo = new Float64Array(n);',
      '    for (var i = 0; i < n; i++) {',
      '      var b = bars[i];',
      '      var pc = i > 0 ? bars[i - 1].close : b.close;',
      '      var tr = Math.max(0.0001, b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc));',
      '      if (i === 0) atr[i] = tr;',
      '      else if (i < period) atr[i] = ((atr[i - 1] * i) + tr) / (i + 1);',
      '      else atr[i] = ((atr[i - 1] * (period - 1)) + tr) / period;',
      '      var hl2 = (b.high + b.low) * 0.5;',
      '      var bu = hl2 + mult * atr[i];',
      '      var bl = hl2 - mult * atr[i];',
      '      if (i === 0) { fUp[0] = bu; fLo[0] = bl; dir[0] = 1; continue; }',
      '      var pu = fUp[i - 1], pl = fLo[i - 1], pd = dir[i - 1];',
      '      var fu = (bu < pu || pc > pu) ? bu : pu;',
      '      var fl = (bl > pl || pc < pl) ? bl : pl;',
      '      var isG = b.close > b.open, isR = b.close < b.open;',
      '      var pB = bars[i - 1];',
      '      var bullEng = isG && (pB.close < pB.open) && (b.close >= pB.open) && (b.open <= pB.close);',
      '      var bearEng = isR && (pB.close > pB.open) && (b.close <= pB.open) && (b.open >= pB.close);',
      '      var nd = pd;',
      '      if (pd === -1 && ((b.close > fu && isG) || bullEng)) nd = 1;',
      '      else if (pd === 1 && ((b.close < fl && isR) || bearEng)) nd = -1;',
      '      fUp[i] = fu; fLo[i] = fl; dir[i] = nd;',
      '    }',
      '    var startIdx = 2;',
      '    for (var s = 2; s < n; s++) { if (bars[s].time >= startTimeCutoff) { startIdx = s; break; } }',
      '    var fund = 500.0, base = 500.0, bank = 0.0, pocket = 500.0;',
      '    var reloads = 0, bankReloads = 0, pocketReloads = 0, stoppedOut = false;',
      '    var pos = null, lockedDir = null;',
      '    var totalTrades = 0, wins = 0, losses = 0, spikeHits = 0;',
      '    var grossWin = 0, grossLoss = 0, totalFeesInr = 0;',
      '    var maxWin = 0, maxLoss = 0, curWStrk = 0, curLStrk = 0, maxWStrk = 0, maxLStrk = 0;',
      '    var peakEquity = 500.0, maxDdPct = 0;',
      '    var simTrades = [], simTimeline = new Array(n);',
      '    var monthNames = ["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"];',
      '    var monthly = {};',
      '    function getMB(tSec) {',
      '      var dt = new Date(tSec * 1000 + 19800000);',
      '      var ym = dt.getUTCFullYear() + "-" + String(dt.getUTCMonth() + 1).padStart(2, "0");',
      '      if (!monthly[ym]) monthly[ym] = { key: ym, label: monthNames[dt.getUTCMonth()] + " " + dt.getUTCFullYear(), trades: 0, wins: 0, losses: 0, reloads: 0, spikeHits: 0, bankInr: 0, feesInr: 0, netPnlInr: 0 };',
      '      return monthly[ym];',
      '    }',
      '    function calcOrd(fInr, px) {',
      '      var notUsd = px * cSize;',
      '      var perLotUsd = (notUsd / lev) + (notUsd * feeRate * 2);',
      '      var availUsd = fInr / usdRate;',
      '      var lots = perLotUsd > 0 ? Math.floor(availUsd / perLotUsd) : 0;',
      '      return { lots: lots, usedTotalInr: lots * perLotUsd * usdRate };',
      '    }',
      '    function calcSpikeSl(side, entryPx) {',
      '      var feeRoiPct = 0.00118 * lev * 100;',
      '      var pct = Math.max(0.18, (24.2 - feeRoiPct) / lev) / 100;',
      '      var sl = side === "long" ? entryPx * (1 - pct) : entryPx * (1 + pct);',
      '      return Number(Math.max(0.1, sl).toFixed(dec));',
      '    }',
      '    function closePos(exitPx, exitTime, reason) {',
      '      if (!pos) return;',
      '      var diff = pos.side === "long" ? (exitPx - pos.entry) : (pos.entry - exitPx);',
      '      var grossUsd = diff * pos.lots * cSize;',
      '      var feeUsd = (pos.entry + exitPx) * pos.lots * cSize * feeRate;',
      '      var feeInr = feeUsd * usdRate;',
      '      var netInr = (grossUsd - feeUsd) * usdRate;',
      '      if (reason === "SPIKE") { var capL = -(pos.marginInr * 0.25); if (netInr < capL) netInr = capL; spikeHits++; }',
      '      fund = Math.max(0, fund + netInr);',
      '      totalTrades++; totalFeesInr += feeInr;',
      '      var mb = getMB(exitTime); mb.trades++; mb.feesInr += feeInr; mb.netPnlInr += netInr;',
      '      if (reason === "SPIKE") mb.spikeHits++;',
      '      if (netInr >= 0) { wins++; mb.wins++; grossWin += netInr; if (netInr > maxWin) maxWin = netInr; curWStrk++; curLStrk = 0; if (curWStrk > maxWStrk) maxWStrk = curWStrk; }',
      '      else { losses++; mb.losses++; grossLoss += Math.abs(netInr); if (netInr < maxLoss) maxLoss = netInr; curLStrk++; curWStrk = 0; if (curLStrk > maxLStrk) maxLStrk = curLStrk; }',
      '      if (fund - base >= base) { var gain = fund - base; var b50 = gain * 0.5; bank += b50; mb.bankInr += b50; fund = base + (gain - b50); base = fund; }',
      '      var eq = fund + bank; if (eq > peakEquity) peakEquity = eq;',
      '      var dd = peakEquity > 0 ? ((peakEquity - eq) / peakEquity) * 100 : 0; if (dd > maxDdPct) maxDdPct = dd;',
      '      simTrades.unshift({ side: pos.side, entry: pos.entry, exit: exitPx, entryTime: pos.entryTime, exitTime: exitTime, lots: pos.lots, pnlInr: Number(netInr.toFixed(1)), reason: reason === "SPIKE" ? "25% स्पाइक SL" : (reason === "END" ? "अंतिम बंद" : "सुपरट्रेंड फ्लिप") });',
      '      if (simTrades.length > 120) simTrades.length = 120;',
      '      pos = null;',
      '    }',
      '    for (var i2 = startIdx; i2 < n; i2++) {',
      '      var bar = bars[i2];',
      '      if (pos && bar.time > pos.entryTime) {',
      '        if ((pos.side === "long" && bar.low <= pos.spikeSl) || (pos.side === "short" && bar.high >= pos.spikeSl)) {',
      '          lockedDir = pos.side; closePos(pos.spikeSl, bar.time, "SPIKE");',
      '        }',
      '      }',
      '      var flip = null;',
      '      if (dir[i2 - 1] === -1 && dir[i2] === 1) flip = "long";',
      '      else if (dir[i2 - 1] === 1 && dir[i2] === -1) flip = "short";',
      '      if (flip) {',
      '        if (lockedDir && lockedDir !== flip) lockedDir = null;',
      '        if (pos && pos.side !== flip) closePos(bar.close, bar.time, "FLIP");',
      '        if (!pos && lockedDir !== flip && !stoppedOut) {',
      '          var ord = calcOrd(fund, bar.close);',
      '          if (!ord || ord.lots < 1) {',
      '            if (reloadOnZero && reloads < maxReloads) {',
      '              reloads++; getMB(bar.time).reloads++;',
      '              if (reloadBankFirst && bank >= 500) { bank -= 500; bankReloads++; } else { pocket += 500; pocketReloads++; }',
      '              fund += 500; base = fund; ord = calcOrd(fund, bar.close);',
      '            } else { stoppedOut = true; }',
      '          }',
      '          if (ord && ord.lots >= 1) {',
      '            pos = { side: flip, entry: bar.close, entryTime: bar.time, spikeSl: calcSpikeSl(flip, bar.close), lots: ord.lots, marginInr: ord.usedTotalInr };',
      '          }',
      '        }',
      '      }',
      '      simTimeline[i2] = pos ? { side: pos.side, entry: pos.entry, spikeSl: pos.spikeSl, lots: pos.lots, marginInr: pos.marginInr, fund: fund, bank: bank, reloads: reloads, totalTrades: totalTrades, wins: wins } : { side: null, fund: fund, bank: bank, reloads: reloads, totalTrades: totalTrades, wins: wins };',
      '    }',
      '    if (pos) closePos(bars[n - 1].close, bars[n - 1].time, "END");',
      '    var finalWorth = fund + bank, netTotalPnl = finalWorth - pocket;',
      '    var netRoiPct = pocket > 0 ? (netTotalPnl / pocket) * 100 : 0;',
      '    var winPct = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;',
      '    var pf = grossLoss > 0 ? (grossWin / grossLoss) : (grossWin > 0 ? 99.9 : 0);',
      '    var avgWin = wins > 0 ? (grossWin / wins) : 0, avgLoss = losses > 0 ? (grossLoss / losses) : 0;',
      '    var verdict = (netTotalPnl > 250 && pf >= 1.15) ? "PROFIT" : (netTotalPnl >= 0 ? "NEUTRAL" : "LOSS");',
      '    var monthList = Object.keys(monthly).sort().map(function(k) { return monthly[k]; });',
      '    self.postMessage({ ok: true, report: {',
      '      sym: d.symId, tf: d.tfId, style: d.style, rangeLbl: d.rangeLbl, barCount: n - startIdx,',
      '      totalTrades: totalTrades, wins: wins, losses: losses, winPct: winPct, pf: pf,',
      '      avgWin: avgWin, avgLoss: avgLoss, rr: avgLoss > 0 ? (avgWin / avgLoss) : 0,',
      '      maxWin: maxWin, maxLoss: maxLoss, totalFeesInr: totalFeesInr, maxDdPct: maxDdPct,',
      '      maxWStrk: maxWStrk, maxLStrk: maxLStrk, spikeHits: spikeHits,',
      '      reloads: reloads, bankReloads: bankReloads, pocketReloads: pocketReloads,',
      '      pocketInr: pocket, bankInr: bank, finalFundInr: fund, finalWorthInr: finalWorth,',
      '      netTotalPnl: netTotalPnl, netRoiPct: netRoiPct, verdict: verdict,',
      '      monthly: monthList, trades: simTrades, timeline: simTimeline',
      '    }});',
      '  } catch (err) { self.postMessage({ ok: false, error: String(err) }); }',
      '};'
    ].join('\n');

    window.v71RunBacktestInWorker = function(rawBars, cutIdx, symObj, isRenko) {
      return new Promise(function(resolve) {
        var bars = (isRenko && typeof dsmBuildOriginalRenko === 'function')
          ? dsmBuildOriginalRenko(rawBars, symObj)
          : rawBars;
        if (!bars || bars.length < 25) { resolve(null); return; }
        if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
          resolve(v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko));
          return;
        }
        try {
          var blobUrl = URL.createObjectURL(new Blob([V71_WORKER_SRC], { type: 'application/javascript' }));
          var wk = new Worker(blobUrl);
          var done = false;
          var guardT = setTimeout(function() {
            if (done) return;
            done = true;
            try { wk.terminate(); URL.revokeObjectURL(blobUrl); } catch (e) {}
            resolve(v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko));
          }, 9000);
          wk.onmessage = function(ev) {
            if (done) return;
            done = true;
            clearTimeout(guardT);
            try { wk.terminate(); URL.revokeObjectURL(blobUrl); } catch (e) {}
            if (ev && ev.data && ev.data.ok && ev.data.report) resolve(ev.data.report);
            else resolve(v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko));
          };
          wk.onerror = function() {
            if (done) return;
            done = true;
            clearTimeout(guardT);
            try { wk.terminate(); URL.revokeObjectURL(blobUrl); } catch (e) {}
            resolve(v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko));
          };
          wk.postMessage({
            bars: bars,
            symId: symObj.id,
            tfId: dsmautospRpl.selectedTf || '5m',
            style: isRenko ? 'रेंको' : 'सामान्य कैंडल',
            rangeLbl: dsmautospRpl.rangeMode === '2025_now' ? '1 जन 2025 → आज' : '1 जन 2025 → 31 दिसं 2025',
            period: (typeof st100State !== 'undefined' && st100State.period) ? Number(st100State.period) : 10,
            mult: (typeof st100State !== 'undefined' && st100State.multiplier) ? Number(st100State.multiplier) : 2.0,
            cSize: symObj.contractSize || 0.001,
            usdRate: Number(USD_INR) || 85,
            dec: symObj.dec || 1,
            reloadOnZero: !!dsmautospRpl.reloadOnZero,
            reloadBankFirst: !!dsmautospRpl.reloadBankFirst,
            startTimeCutoff: (rawBars[cutIdx] && rawBars[cutIdx].time) ? rawBars[cutIdx].time : DSM_2025_START_SEC
          });
        } catch (e) {
          resolve(v65Simulate1YearFutures(rawBars, cutIdx, symObj, isRenko));
        }
      });
    };

    setTimeout(function() {
      v71SyncTopBarUi();
      if (window.__DSM_APP_MODE === 'replay') {
        v71RestoreReplaySessionOrPreload();
      } else if (window.__DSM_APP_MODE === 'real' && typeof brokerState !== 'undefined' && brokerState.url && typeof syncBrokerNow === 'function') {
        syncBrokerNow(false);
      }
      setInterval(v71SyncTopBarUi, 3500);
    }, 350);


    /* ================= v74 100% MASTER CONTROL (PHONE + VPS + GITHUB AUTO-SYNC) + 0ms LIVE BROKER TICK ================= */
    var V74_MC_STORE_KEY = 'dsm_v74_master_config_v1';
    var V74_MC_DEFAULT = {
      enabled: true,
      mode: 'LIVE',
      coin: 'ETH',
      trade_mode: 'futures_only',
      tf: '5m',
      lot_mode: 'fixed',
      fixed_lots: 1,
      auto_pct: 100,
      leverage: 25,
      futures_min_inr: 0,
      spike_sl_pct: 0,
      same_dir_lock: false,
      opt_max_prem_usd: 100,
      opt_risk_pct: 2,
      opt_expiry_guard: true,
      bank_alert_enabled: true,
      usd_inr: 85,
      poll_sec: 2,
      st_period: 10,
      st_mult: 2.1,
      st_signal_engine: 'classic',
      st_source: 'hl2',
      st_atr_method: 'rma',
      st_ws_enabled: true,
      st_adx_filter: false,
      st_adx_min: 20,
      st_mtf_tf: 'off',
      st_adaptive: false,
      st_vol_filter: false,
      st_vol_mult: 1.1,
      st_be_roi_pct: 0,
      st_trail_roi_pct: 0,
      st_loss_cooldown_bars: 0,
      auto_hide_top_bar: true,
      github_sync_enabled: false,
      github_repo: 'markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-',
      github_branch: 'main',
      updated_at: ''
    };

    window.dsmMasterCfg = Object.assign({}, V74_MC_DEFAULT);
    window.__v74McDirty = false;
    window.__v74LastSyncStatus = 'तैयार';

    function v74SanitizeMc(raw) {
      var c = Object.assign({}, V74_MC_DEFAULT, raw || {});
      c.enabled = !!c.enabled;
      c.mode = (String(c.mode || 'LIVE').toUpperCase() === 'LIVE') ? 'LIVE' : 'TEST';
      c.coin = (String(c.coin || 'ETH').toUpperCase() === 'ETH') ? 'ETH' : 'BTC';
      if (['futures_only', 'options_only', 'both'].indexOf(c.trade_mode) === -1) c.trade_mode = 'futures_only';
      if (['1m','3m','5m','15m','30m','1h','2h','4h','6h','1d'].indexOf(c.tf) === -1) c.tf = '5m';
      c.lot_mode = (c.lot_mode === 'auto_pct') ? 'auto_pct' : 'fixed';
      c.fixed_lots = isFinite(Number(c.fixed_lots)) ? Math.max(1, Math.min(100000, Math.round(Number(c.fixed_lots)))) : 1;
      c.auto_pct = isFinite(Number(c.auto_pct)) ? Math.max(1, Math.min(100, Number(c.auto_pct))) : 100;
      c.leverage = isFinite(Number(c.leverage)) ? Math.max(1, Math.min(100, Math.round(Number(c.leverage)))) : 25;
      c.futures_min_inr = isFinite(Number(c.futures_min_inr)) ? Math.max(0, Math.min(10000000, Number(c.futures_min_inr))) : 0;
      c.spike_sl_pct = isFinite(Number(c.spike_sl_pct)) ? Math.max(0, Math.min(95, Number(c.spike_sl_pct))) : 0;
      c.same_dir_lock = !!c.same_dir_lock;
      c.opt_max_prem_usd = isFinite(Number(c.opt_max_prem_usd)) ? Math.max(1, Math.min(100000, Number(c.opt_max_prem_usd))) : 100;
      c.opt_risk_pct = isFinite(Number(c.opt_risk_pct)) ? Math.max(0.5, Math.min(100, Number(c.opt_risk_pct))) : 2;
      c.opt_expiry_guard = (c.opt_expiry_guard !== false);
      c.bank_alert_enabled = (c.bank_alert_enabled !== false);
      c.usd_inr = isFinite(Number(c.usd_inr)) ? Math.max(50, Math.min(200, Number(c.usd_inr))) : 85;
      c.poll_sec = isFinite(Number(c.poll_sec)) ? Math.max(1, Math.min(30, Number(c.poll_sec))) : 2;
      c.st_period = isFinite(Number(c.st_period)) ? Math.max(1, Math.min(500, Math.round(Number(c.st_period)))) : 10;
      c.st_mult = isFinite(Number(c.st_mult)) ? Math.max(0, Math.min(50, Number(c.st_mult))) : 2.1;
      c.st_signal_engine = (c.st_signal_engine === 'engulfing_adv') ? 'engulfing_adv' : 'classic';
      if (['hl2','close','hlc3','ohlc4'].indexOf(c.st_source) === -1) c.st_source = 'hl2';
      c.st_atr_method = (c.st_atr_method === 'sma') ? 'sma' : 'rma';
      c.st_ws_enabled = (c.st_ws_enabled !== false);
      c.st_adx_filter = !!c.st_adx_filter;
      c.st_adx_min = isFinite(Number(c.st_adx_min)) ? Math.max(5, Math.min(60, Number(c.st_adx_min))) : 20;
      if (['off','15m','30m','1h','2h','4h','1d'].indexOf(String(c.st_mtf_tf || 'off')) === -1) c.st_mtf_tf = 'off';
      c.st_adaptive = !!c.st_adaptive;
      c.st_vol_filter = !!c.st_vol_filter;
      c.st_vol_mult = isFinite(Number(c.st_vol_mult)) ? Math.max(0.5, Math.min(5, Number(c.st_vol_mult))) : 1.1;
      c.st_be_roi_pct = isFinite(Number(c.st_be_roi_pct)) ? Math.max(0, Math.min(500, Number(c.st_be_roi_pct))) : 0;
      c.st_trail_roi_pct = isFinite(Number(c.st_trail_roi_pct)) ? Math.max(0, Math.min(500, Number(c.st_trail_roi_pct))) : 0;
      c.st_loss_cooldown_bars = isFinite(Number(c.st_loss_cooldown_bars)) ? Math.max(0, Math.min(20, Math.round(Number(c.st_loss_cooldown_bars)))) : 0;
      c.auto_hide_top_bar = (c.auto_hide_top_bar !== false);
      c.github_sync_enabled = !!c.github_sync_enabled;
      c.github_repo = String(c.github_repo || V74_MC_DEFAULT.github_repo).trim();
      c.github_branch = String(c.github_branch || 'main').trim();
      return c;
    }

    function v74ApplyMasterConfigLocally(cfg, persistLocal) {
      var c = v74SanitizeMc(cfg);
      window.dsmMasterCfg = c;
      if (persistLocal) {
        try { window.__dsmLS.setItem(V74_MC_STORE_KEY, JSON.stringify(c)); } catch (e) {}
      }
      if (typeof st100State !== 'undefined' && st100State) {
        var stChanged = (
          Number(st100State.period) !== Number(c.st_period) ||
          Math.abs(Number(st100State.multiplier) - Number(c.st_mult)) > 1e-6 ||
          st100State.signalEngine !== c.st_signal_engine ||
          st100State.source !== c.st_source ||
          st100State.atrMethod !== c.st_atr_method
        );
        st100State.period = c.st_period;
        st100State.multiplier = c.st_mult;
        st100State.signalEngine = c.st_signal_engine;
        st100State.source = c.st_source;
        st100State.atrMethod = c.st_atr_method;
        if (typeof chartTypeState !== 'undefined' && chartTypeState) {
          chartTypeState.stPeriod = c.st_period;
          chartTypeState.stMult = c.st_mult;
          if (persistLocal && typeof saveChartTypeState === 'function') saveChartTypeState();
        }
        if (persistLocal && typeof saveSt100State === 'function') saveSt100State();
        if (stChanged && typeof refreshAllPanesForSt100 === 'function') refreshAllPanesForSt100();
      }
      if (document && document.body) {
        var wasHidden = document.body.classList.contains('v74-autohide-top');
        document.body.classList.toggle('v74-autohide-top', !!c.auto_hide_top_bar);
        var elNav = document.getElementById('dsmWinNavBar');
        if (elNav) {
          if (!c.auto_hide_top_bar) elNav.classList.add('v74-nav-open');
          else elNav.classList.toggle('v74-nav-open', !!(typeof topQuickState !== 'undefined' && topQuickState.open));
        }
        if (wasHidden !== !!c.auto_hide_top_bar && typeof resize === 'function') {
          setTimeout(function() { try { resize(); } catch (e) {} }, 60);
        }
      }
      if (typeof dsmautosp !== 'undefined' && dsmautosp) {
        dsmautosp.enabled = c.enabled;
        dsmautosp.coin = c.coin;
        dsmautosp.leverage = c.leverage;
        dsmautosp.spikeSlPct = Number(c.spike_sl_pct || 0);
        dsmautosp.marketMode = (c.trade_mode === 'options_only') ? 'options' : (c.trade_mode === 'both' ? 'both' : 'futures');
        if (typeof DSMAUTOSP_FUTURES_GATE_INR !== 'undefined') DSMAUTOSP_FUTURES_GATE_INR = Number(c.futures_min_inr || 0);
        if (typeof autoTradeOpen !== 'undefined' && autoTradeOpen && typeof renderAutoTradePanel === 'function') {
          try { renderAutoTradePanel(); } catch (e) {}
        }
      }
      if (typeof USD_INR !== 'undefined' && c.usd_inr > 0) {
        try { USD_INR = c.usd_inr; } catch (e) {}
      }
      if (typeof brokerState !== 'undefined' && brokerState) {
        brokerState.mode = c.mode;
      }
    }

    window.v74AdoptMasterConfigFromVps = function(vpsCfg, forceRender) {
      if (!vpsCfg || typeof vpsCfg !== 'object') return;
      if (window.__v74McDirty && !forceRender) return;
      v74ApplyMasterConfigLocally(vpsCfg, true);
      if (forceRender && brokerOpen && brokerState.activeTab === 'master') renderBrokerPanel();
    };

    window.v74McSet = function(key, val, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.__v74McDirty = true;
      window.dsmMasterCfg[key] = val;
      if (brokerOpen && brokerState.activeTab === 'master') renderBrokerPanel();
    };

    window.v74McInp = function(key, val, isNum) {
      window.__v74McDirty = true;
      window.dsmMasterCfg[key] = isNum ? Number(val) : String(val);
    };

    window.v74McStPreset = function(per, mult, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      window.__v74McDirty = true;
      window.dsmMasterCfg.st_period = per;
      window.dsmMasterCfg.st_mult = mult;
      v74ApplyMasterConfigLocally(window.dsmMasterCfg, false);
      if (brokerOpen && brokerState.activeTab === 'master') renderBrokerPanel();
    };

    window.v74PullMasterConfigFromVps = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!brokerState.url) { showSmartToast('पहले सेटिंग/VPS में वीपीएस लिंक जोड़ें'); return; }
      window.__v74McDirty = false;
      brokerFetch('/api/master-config', 'GET').then(function(j) {
        if (j && j.ok && j.config) {
          brokerState.ghTokenSaved = !!j.gh_token_saved;
          if (j.last_note) brokerState.lastBotNote = j.last_note;
          window.__v74LastSyncStatus = 'वीपीएस से ताज़ा सेटिंग लोड हुई';
          window.v74AdoptMasterConfigFromVps(j.config, true);
          showSmartToast('✅ वीपीएस से ताज़ा मास्टर सेटिंग लोड हुई');
        }
      }).catch(function() { showSmartToast('⚠ वीपीएस से सेटिंग नहीं मिल सकी'); });
    };

    window.v74SaveMasterConfigAll = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var ghInp = document.getElementById('mcGhTokInp');
      var ghTok = ghInp ? ghInp.value.trim() : '';
      var cleanCfg = v74SanitizeMc(window.dsmMasterCfg);
      v74ApplyMasterConfigLocally(cleanCfg, true);
      window.__v74McDirty = false;
      if (!brokerState.url) {
        window.__v74LastSyncStatus = 'फोन में सेव हुआ (वीपीएस लिंक खाली है)';
        showSmartToast('✅ फोन में सेव हुआ — वीपीएस के लिए सेटिंग/VPS में लिंक जोड़ें');
        if (brokerOpen) renderBrokerPanel();
        return;
      }
      window.__v74LastSyncStatus = 'वीपीएस पर सेव हो रहा है...';
      if (brokerOpen) renderBrokerPanel();
      var body = { config: cleanCfg };
      if (ghTok) body.gh_token = ghTok;
      brokerFetch('/api/master-config', 'POST', body).then(function(j) {
        if (j && j.ok && j.config) {
          if (ghInp) ghInp.value = '';
          brokerState.ghTokenSaved = !!j.gh_token_saved;
          v74ApplyMasterConfigLocally(j.config, true);
          var ghMsg = '';
          if (j.github_sync && j.github_sync.ok) ghMsg = ' + गिटहब ✅';
          else if (j.github_sync && j.github_sync.error) ghMsg = ' (गिटहब: ' + j.github_sync.error + ')';
          window.__v74LastSyncStatus = 'फोन + वीपीएस ✅' + ghMsg + ' (' + (j.config.updated_at || 'अभी') + ')';
          showSmartToast('✅ मास्टर सेटिंग फोन + वीपीएस में तुरंत लागू!' + ghMsg);
          syncBrokerNow(false);
          if (brokerOpen) renderBrokerPanel();
        } else {
          window.__v74LastSyncStatus = 'त्रुटि: ' + ((j && j.error) || 'असफल');
          showSmartToast('⚠ वीपीएस सेव त्रुटि');
          if (brokerOpen) renderBrokerPanel();
        }
      }).catch(function() {
        window.__v74LastSyncStatus = 'फोन में सेव हुआ · वीपीएस संपर्क विफल';
        showSmartToast('⚠ फोन में सेव हुआ, लेकिन वीपीएस तक नहीं पहुँच सका');
        if (brokerOpen) renderBrokerPanel();
      });
    };

    window.v74RenderMasterControlTab = function() {
      var c = v74SanitizeMc(window.dsmMasterCfg);
      var tfs = ['1m','3m','5m','15m','30m','1h','2h','4h','6h','1d'];
      var h = '';
      h += '<div class="bk-card" style="border-color:#00FFAA;">'
        + '<div class="bk-card-hd"><span>⚙ 100% मास्टर कंट्रोल (फोन + वीपीएस + गिटहब)</span><span style="font-size:8.6px;color:#00FFAA;">संस्करण 83</span></div>'
        + '<div style="font-size:9px;color:#FFE047;background:#040812;border:1px solid #1E293B;border-radius:6px;padding:5px 7px;line-height:1.4;">'
        + 'स्थिति: ' + bkEsc(window.__v74LastSyncStatus)
        + (brokerState.lastBotNote ? ('<br>बॉट: ' + bkEsc(brokerState.lastBotNote)) : '')
        + '</div>'
        + '<div class="mc-grid-2">'
        + '  <button class="bk-btn ' + (c.enabled ? 'green' : 'red') + '" onclick="v74McSet(\'enabled\',' + (!c.enabled) + ',event)">' + (c.enabled ? '⚡ ऑटो बॉट: चालू' : '⏹ ऑटो बॉट: बंद') + '</button>'
        + '  <button class="bk-btn ' + (c.mode === 'LIVE' ? 'act-live' : 'act-test') + '" onclick="v74McSet(\'mode\',\'' + (c.mode === 'LIVE' ? 'TEST' : 'LIVE') + '\',event)">' + (c.mode === 'LIVE' ? '🟢 मोड: असली LIVE' : '🧪 मोड: टेस्ट') + '</button>'
        + '</div>'
        + '<div class="mc-lbl" style="margin-top:4px;"><span>कॉइन चुनें</span><span style="color:#00FFAA;">' + c.coin + 'USD</span></div>'
        + '<div class="mc-grid-2">'
        + '  <button class="mc-chip ' + (c.coin === 'ETH' ? 'active' : '') + '" onclick="v74McSet(\'coin\',\'ETH\',event)">एथेरियम (ETH)</button>'
        + '  <button class="mc-chip ' + (c.coin === 'BTC' ? 'active' : '') + '" onclick="v74McSet(\'coin\',\'BTC\',event)">बिटकॉइन (BTC)</button>'
        + '</div>'
        + '<div class="mc-lbl" style="margin-top:4px;"><span>बाजार प्रकार</span></div>'
        + '<div class="mc-grid-3">'
        + '  <button class="mc-chip ' + (c.trade_mode === 'futures_only' ? 'active' : '') + '" onclick="v74McSet(\'trade_mode\',\'futures_only\',event)">केवल फ्यूचर्स</button>'
        + '  <button class="mc-chip ' + (c.trade_mode === 'options_only' ? 'active' : '') + '" onclick="v74McSet(\'trade_mode\',\'options_only\',event)">केवल ऑप्शंस</button>'
        + '  <button class="mc-chip ' + (c.trade_mode === 'both' ? 'active' : '') + '" onclick="v74McSet(\'trade_mode\',\'both\',event)">दोनों</button>'
        + '</div>'
        + '<div class="mc-lbl" style="margin-top:4px;"><span>ऑटो ट्रेड टाइमफ्रेम (वीपीएस)</span><span style="color:#FFE047;">' + c.tf + '</span></div>'
        + '<div class="mc-chips">' + tfs.map(function(t) {
            return '<button class="mc-chip ' + (c.tf === t ? 'active' : '') + '" onclick="v74McSet(\'tf\',\'' + t + '\',event)">' + t + '</button>';
          }).join('') + '</div>'
        + '</div>';

      h += '<div class="bk-card" style="border-color:#FFE047;">'
        + '<div class="bk-card-hd"><span>📈 सुपरट्रेंड (100% मुक्त · हर टाइमफ्रेम + वीपीएस)</span><span style="color:#00FFAA;">' + c.st_period + ', ' + c.st_mult + '</span></div>'
        + '<div class="mc-grid-2">'
        + '  <div><div class="mc-lbl"><span>लंबाई (1 से 500)</span></div><input class="mc-inp" type="number" min="1" max="500" step="1" value="' + c.st_period + '" oninput="v74McInp(\'st_period\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>गुणक (0.0 से 50.0)</span></div><input class="mc-inp" type="number" min="0" max="50" step="0.1" value="' + c.st_mult + '" oninput="v74McInp(\'st_mult\',this.value,true)" /></div>'
        + '</div>'
        + '<div class="mc-chips" style="margin-top:4px;">'
        + [[10,2.1],[1,1],[10,0],[1,0],[10,2],[7,3]].map(function(pr) {
            var act = (Number(c.st_period) === pr[0] && Math.abs(Number(c.st_mult) - pr[1]) < 0.001);
            return '<button class="mc-chip ' + (act ? 'active' : '') + '" onclick="v74McStPreset(' + pr[0] + ',' + pr[1] + ',event)">' + pr[0] + ',' + pr[1] + '</button>';
          }).join('')
        + '</div>'
        + '<div class="mc-lbl" style="margin-top:4px;"><span>एंट्री नियम (क्लोजिंग फ्लिप)</span></div>'
        + '<div class="mc-grid-2">'
        + '  <button class="mc-chip ' + (c.st_signal_engine === 'classic' ? 'active' : '') + '" onclick="v74McSet(\'st_signal_engine\',\'classic\',event)">केवल ST क्लोज़ फ्लिप</button>'
        + '  <button class="mc-chip ' + (c.st_signal_engine === 'engulfing_adv' ? 'active' : '') + '" onclick="v74McSet(\'st_signal_engine\',\'engulfing_adv\',event)">एडवांस एंगल्फिंग</button>'
        + '</div>'
        + '<div class="mc-grid-2" style="margin-top:4px;">'
        + '  <div><div class="mc-lbl"><span>कीमत स्रोत</span></div><div class="mc-chips">'
        + ['hl2','close','hlc3','ohlc4'].map(function(s){ return '<button class="mc-chip ' + (c.st_source===s?'active':'') + '" onclick="v74McSet(\'st_source\',\''+s+'\',event)">'+s+'</button>'; }).join('')
        + '  </div></div>'
        + '  <div><div class="mc-lbl"><span>एटीआर विधि</span></div><div class="mc-chips">'
        + ['rma','sma'].map(function(a){ return '<button class="mc-chip ' + (c.st_atr_method===a?'active':'') + '" onclick="v74McSet(\'st_atr_method\',\''+a+'\',event)">'+a.toUpperCase()+'</button>'; }).join('')
        + '  </div></div>'
        + '</div>'
        + '</div>';

      h += '<div class="bk-card">'
        + '<div class="bk-card-hd"><span>🛡️ लॉट, लीवरेज, गति व सुरक्षा ताले</span></div>'
        + '<div class="mc-grid-2">'
        + '  <button class="mc-chip ' + (c.lot_mode === 'fixed' ? 'active' : '') + '" onclick="v74McSet(\'lot_mode\',\'fixed\',event)">तय लॉट संख्या</button>'
        + '  <button class="mc-chip ' + (c.lot_mode === 'auto_pct' ? 'active' : '') + '" onclick="v74McSet(\'lot_mode\',\'auto_pct\',event)">ऑटो % फंड</button>'
        + '</div>'
        + '<div class="mc-grid-3" style="margin-top:4px;">'
        + '  <div><div class="mc-lbl"><span>तय लॉट</span></div><input class="mc-inp" type="number" min="1" max="100000" step="1" value="' + c.fixed_lots + '" oninput="v74McInp(\'fixed_lots\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>लीवरेज (x)</span></div><input class="mc-inp" type="number" min="1" max="100" step="1" value="' + c.leverage + '" oninput="v74McInp(\'leverage\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>जांच गति (से.)</span></div><input class="mc-inp" type="number" min="1" max="30" step="0.5" value="' + c.poll_sec + '" oninput="v74McInp(\'poll_sec\',this.value,true)" /></div>'
        + '</div>'
        + '<div class="mc-grid-3" style="margin-top:4px;">'
        + '  <div><div class="mc-lbl"><span>फ्यूचर्स ताला ₹</span></div><input class="mc-inp" type="number" min="0" max="1000000" step="50" value="' + c.futures_min_inr + '" oninput="v74McInp(\'futures_min_inr\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>स्पाइक SL % (0=बंद)</span></div><input class="mc-inp" type="number" min="0" max="95" step="1" value="' + c.spike_sl_pct + '" oninput="v74McInp(\'spike_sl_pct\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>डॉलर दर ₹</span></div><input class="mc-inp" type="number" min="50" max="200" step="0.5" value="' + c.usd_inr + '" oninput="v74McInp(\'usd_inr\',this.value,true)" /></div>'
        + '</div>'
        + '<div class="mc-grid-2" style="margin-top:4px;">'
        + '  <div><div class="mc-lbl"><span>ऑप्शन अधिकतम $</span></div><input class="mc-inp" type="number" min="1" max="10000" step="1" value="' + c.opt_max_prem_usd + '" oninput="v74McInp(\'opt_max_prem_usd\',this.value,true)" /></div>'
        + '  <div><div class="mc-lbl"><span>ऑटो फंड उपयोग %</span></div><input class="mc-inp" type="number" min="1" max="100" step="1" value="' + c.auto_pct + '" oninput="v74McInp(\'auto_pct\',this.value,true)" /></div>'
        + '</div>'
        + '<div class="mc-grid-3" style="margin-top:5px;">'
        + '  <button class="mc-chip ' + (c.opt_expiry_guard ? 'active' : '') + '" onclick="v74McSet(\'opt_expiry_guard\',' + (!c.opt_expiry_guard) + ',event)">5:30 गार्ड: ' + (c.opt_expiry_guard ? 'चालू' : 'बंद') + '</button>'
        + '  <button class="mc-chip ' + (c.bank_alert_enabled ? 'active' : '') + '" onclick="v74McSet(\'bank_alert_enabled\',' + (!c.bank_alert_enabled) + ',event)">बैंक अलर्ट: ' + (c.bank_alert_enabled ? 'चालू' : 'बंद') + '</button>'
        + '  <button class="mc-chip ' + (c.same_dir_lock ? 'active' : '') + '" onclick="v74McSet(\'same_dir_lock\',' + (!c.same_dir_lock) + ',event)">दिशा लॉक: ' + (c.same_dir_lock ? 'चालू' : 'बंद') + '</button>'
        + '</div>'
        + '</div>';

      h += '<div class="bk-card">'
        + '<div class="bk-card-hd"><span>🎛️ ऐप पट्टी व गिटहब ऑटो-सिंक</span></div>'
        + '<div class="bk-row"><div><span class="bk-row-t">ऊपर की 4-सेक्शन पट्टी छिपाना</span><span class="bk-row-s">डबल टैप से नीचे खरीद-बिक्री संग दिखे, 1 टैप से छिपे</span></div>'
        + '  <button class="bk-tog ' + (c.auto_hide_top_bar ? 'on' : '') + '" onclick="v74McSet(\'auto_hide_top_bar\',' + (!c.auto_hide_top_bar) + ',event)">' + (c.auto_hide_top_bar ? 'ON' : 'OFF') + '</button></div>'
        + '<div class="bk-row"><div><span class="bk-row-t">गिटहब ऑटो-सिंक (सेव पर कमिट)</span><span class="bk-row-s">' + (brokerState.ghTokenSaved ? '✅ गिटहब टोकन वीपीएस वॉल्ट में सेव है' : 'वैकल्पिक: 1 बार गिटहब टोकन नीचे डालें') + '</span></div>'
        + '  <button class="bk-tog ' + (c.github_sync_enabled ? 'on' : '') + '" onclick="v74McSet(\'github_sync_enabled\',' + (!c.github_sync_enabled) + ',event)">' + (c.github_sync_enabled ? 'ON' : 'OFF') + '</button></div>'
        + '<div style="margin-top:4px;"><div class="mc-lbl"><span>गिटहब टोकन (केवल 1 बार — वीपीएस वॉल्ट में लॉक)</span></div>'
        + '  <input id="mcGhTokInp" class="mc-inp" type="password" autocomplete="off" placeholder="' + (brokerState.ghTokenSaved ? 'पहले से सुरक्षित सेव (बदलने हेतु नया डालें)' : 'ghp_... (वैकल्पिक)') + '" /></div>'
        + (typeof window.v81RenderMasterCleanWsAndPipeline === 'function' ? window.v81RenderMasterCleanWsAndPipeline(c) : '')
        + (typeof window.v80RenderVpsAutoUpdaterCard === 'function' ? window.v80RenderVpsAutoUpdaterCard() : '')
        + '<div class="mc-grid-2" style="margin-top:7px;">'
        + '  <button class="bk-btn green" style="height:34px;font-size:10px;" onclick="v74SaveMasterConfigAll(event)">💾 सभी जगह सेव करें</button>'
        + '  <button class="bk-btn" style="height:34px;font-size:10px;" onclick="v74PullMasterConfigFromVps(event)">↻ वीपीएस से लाएँ</button>'
        + '</div>'
        + '</div>';
      return h;
    };

    window.onDsmLiveBrokerTick = function(sym, px) {
      if (!sym || !isFinite(px) || px <= 0) return;
      if (typeof brokerState === 'undefined' || !brokerState || !Array.isArray(brokerState.positions) || !brokerState.positions.length) return;
      var matched = false;
      var totalUpnl = 0;
      for (var i = 0; i < brokerState.positions.length; i++) {
        var p = brokerState.positions[i];
        if (!p) continue;
        if (p.symbol === sym) {
          matched = true;
          p.mark_price = px;
          var cval = Number(p.contract_value || (String(sym).indexOf('ETH') !== -1 ? 0.01 : 0.001));
          var signedSz = (p.side === 'short') ? -Math.abs(Number(p.size || 0)) : Math.abs(Number(p.size || 0));
          var entryPx = Number(p.entry_price || 0);
          if (entryPx > 0) {
            p.unrealized_pnl_usd = (px - entryPx) * signedSz * cval;
          }
          if (brokerOpen && brokerState.activeTab === 'wallet') {
            var pIdSafe = String(sym).replace(/[^A-Za-z0-9_-]/g, '_');
            var mEl = document.getElementById('bkPosMark_' + pIdSafe);
            var pnlEl = document.getElementById('bkPosPnl_' + pIdSafe);
            if (mEl) mEl.textContent = Number(px).toFixed(2);
            if (pnlEl) {
              var u = Number(p.unrealized_pnl_usd || 0);
              pnlEl.style.color = u >= 0 ? '#00FFAA' : '#FF4D6A';
              pnlEl.textContent = fmtSignedUsd(u) + ' (' + fmtSignedInr(u * USD_INR) + ')';
            }
          }
        }
        totalUpnl += Number(p.unrealized_pnl_usd || 0);
      }
      if (matched) {
        if (brokerState.wallet) brokerState.wallet.upnl_usd = totalUpnl;
        if (brokerOpen && brokerState.activeTab === 'wallet') {
          var wU = document.getElementById('bkWalletUpnlUsd');
          var wI = document.getElementById('bkWalletUpnlInr');
          if (wU) {
            wU.className = 'bk-sv ' + (totalUpnl >= 0 ? 'up' : 'dn');
            wU.textContent = fmtSignedUsd(totalUpnl);
          }
          if (wI) wI.textContent = fmtSignedInr(totalUpnl * USD_INR);
        }
      }
    };

    (function v74InitMasterControl() {
      try {
        var raw = JSON.parse(window.__dsmLS.getItem(V74_MC_STORE_KEY) || 'null');
        v74ApplyMasterConfigLocally(raw || V74_MC_DEFAULT, false);
      } catch (e) {
        v74ApplyMasterConfigLocally(V74_MC_DEFAULT, false);
      }
      setTimeout(function() {
        if (brokerState && brokerState.url) {
          brokerFetch('/api/master-config', 'GET').then(function(j) {
            if (j && j.ok && j.config) {
              brokerState.ghTokenSaved = !!j.gh_token_saved;
              if (j.last_note) brokerState.lastBotNote = j.last_note;
              window.v74AdoptMasterConfigFromVps(j.config, true);
            }
          }).catch(function() {});
        } else {
          fetch('./dsm_master_config.json?v=74', { cache: 'no-store' }).then(function(r) {
            return r.ok ? r.json() : null;
          }).then(function(cfg) {
            if (cfg && typeof cfg === 'object') window.v74AdoptMasterConfigFromVps(cfg, false);
          }).catch(function() {});
        }
      }, 650);
    })();
