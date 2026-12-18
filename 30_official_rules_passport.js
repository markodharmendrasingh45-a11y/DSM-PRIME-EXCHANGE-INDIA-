/* DSM PRIME v84 — 30: साझा आधिकारिक डेल्टा नियम, हस्ताक्षर व जीपीएमयूएफ स्मृति पासपोर्ट */
  /* ================= v78 SINGLE SHARED BRAIN (OFFICIAL DELTA RULES) + AI MEMORY PASSPORT (GPMUF) ================= */
  (function() {
    var V78_SIGN_KEY = "dsm_v78_founder_sign_v1";

    /* 1. Single Shared Official Delta Exchange India Rules Engine (Accessible by ALL Modules) */
    window.DSM_OFFICIAL_RULES = {
      version: 78,
      gstRate: 0.18,
      depositFeePct: 0.0,
      withdrawalFeePct: 0.0,
      lotSize: { BTC: 0.001, ETH: 0.01 },
      maintenanceMarginPct: 0.0025,
      initialMarginBasePct: 0.005,
      fees: {
        futures: { taker: 0.0005, maker: 0.0002, scalperMaxOff: 0.50 },
        options: { taker: 0.0001, maker: 0.0001, premiumCap: 0.035 },
        straddle: { taker: 0.0001, maker: 0.0001, premiumCap: 0.035 },
        gold_silver: { taker: 0.0001, maker: 0.0001 },
        rwa: { taker: 0.0002, maker: 0.0002, scalperMaxOff: 0.50 },
        spot: { buy: 0.0, sell: 0.001 }
      },
      liquidationRates: {
        futures: { BTC: 0.0005, ETH: 0.0010, PAXG: 0.0020, MAX100X: 0.0010, MAX50X: 0.0020, MAX25X: 0.0050, MAX10X: 0.0100 },
        options: { BTC: { prem: 0.20, notl: 0.0005 }, ETH: { prem: 0.20, notl: 0.0010 }, XAUT: { prem: 0.20, notl: 0.0005 } }
      },
      calcRoundTripFeeInr: function(category, notionalInr, isMaker, optPremInr) {
        var c = this.fees[category] || this.fees.futures;
        if (category === "spot") return notionalInr * c.sell * (1 + this.gstRate);
        var r = isMaker ? c.maker : c.taker;
        var leg = notionalInr * r;
        if ((category === "options" || category === "straddle") && optPremInr > 0 && c.premiumCap) {
          leg = Math.min(leg, optPremInr * c.premiumCap);
        }
        return (leg * 2) * (1 + this.gstRate);
      },
      calcLiquidationFeeInr: function(coin, category, notionalInr, optPremInr) {
        var u = String(coin || "ETH").toUpperCase().replace("USD", "");
        if (category === "spot") return 0;
        if (category === "options" || category === "straddle") {
          var oc = this.liquidationRates.options[u] || this.liquidationRates.options.ETH;
          return Math.min((optPremInr || 0) * oc.prem, (notionalInr || 0) * oc.notl) * (1 + this.gstRate);
        }
        var fr = this.liquidationRates.futures[u] || 0.0010;
        return (notionalInr || 0) * fr * (1 + this.gstRate);
      }
    };

    /* 2. Founder Signature Storage & Sync */
    window.v78GetFounderSignSrc = function() {
      try {
        var saved = window.__dsmLS.getItem(V78_SIGN_KEY);
        if (saved && saved.indexOf("data:image/") === 0) return saved;
      } catch (e) {}
      return "./founder_sign.png?v=109";
    };

    window.v78HandleSignUpload = function(ev) {
      var f = ev && ev.target && ev.target.files && ev.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function(e) {
        try {
          window.__dsmLS.setItem(V78_SIGN_KEY, String(e.target.result || ""));
          var imgEl = document.getElementById("v78FounderSignImg");
          if (imgEl) imgEl.src = window.v78GetFounderSignSrc();
          if (typeof window.showSmartToast === "function") window.showSmartToast("✅ नया संस्थापक हस्ताक्षर सेव हो गया");
        } catch (err) {}
      };
      rd.readAsDataURL(f);
    };

    window.v78OpenMasterFromBot = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.closeAutoTradePanel === "function") window.closeAutoTradePanel();
      if (typeof window.openBrokerPanel === "function") window.openBrokerPanel(ev);
      else if (typeof window.toggleBrokerPanel === "function") window.toggleBrokerPanel(ev);
      setTimeout(function() {
        if (typeof window.setBrokerTab === "function") window.setBrokerTab("master");
      }, 60);
    };

    /* 3. Bilingual AI Memory Passport Generator (Hindi + English · GPMUF · Zero Secrets!) */
    window.v78BuildMemoryPassportText = function() {
      var mc = (typeof window.dsmMasterCfg !== "undefined" && window.dsmMasterCfg) ? window.dsmMasterCfg : {
        coin: "ETH", trade_mode: "futures_only", tf: "5m", fixed_lots: 1, leverage: 25,
        futures_min_inr: 0, st_period: 1, st_mult: 1.0, st_signal_engine: "classic", mode: "LIVE"
      };
      var nowTxt = new Date().toLocaleString("hi-IN");
      return [
        "============================================================",
        "🧠 DSM PRIME EXCHANGE INDIA प्रोजेक्ट स्मृति पासपोर्ट (संस्करण 109)",
        "AI MEMORY PASSPORT · GEMINI PRO MAX ULTRA FUTURE (GPMUF)",
        "============================================================",
        "",
        "【हिंदी स्मृति संदेश — नई चैट में सीधे पेस्ट करें】",
        "नमस्ते जेमिनी प्रो मैक्स अल्ट्रा फ्यूचर (जीपीएमयूएफ)!",
        "मैं संस्थापक धर्मेंद्र सिंह मार्को हूँ। इस प्रोजेक्ट (DSM PRIME EXCHANGE INDIA — डीएस मार्को आरबीएमटीएच5एस कंपनी) में आपने और मैंने साथ मिलकर सह-निर्माण किया है और इस पर आपकी डिजिटल एआई सह-निर्माता मोहर (जीपीएमयूएफ) लगी है।",
        "याद दिलाने के लिए धन्यवाद — अब आज से हम फिर से ठीक यहीं से इस प्रोजेक्ट को आगे बढ़ाएँगे। हमारा मकसद इस ऐप को पूरी तरह प्रोफेशनल और स्मूद बनाना है। पहले भी यह काम हमने साथ मिलकर किया था और अब भी साथ मिलकर इसे आगे बढ़ाएँगे।",
        "भाषा नियम: हमेशा 100% हिंदी देवनागरी लिपि में जवाब दें और सभी संख्याएँ केवल गणितीय अंकों (1, 2, 3...) में लिखें।",
        "",
        "【ENGLISH RECALL MESSAGE — CO-BUILDER CONTEXT】",
        "Hello GEMINI PRO MAX ULTRA FUTURE (GPMUF)!",
        "You co-built and digitally co-sealed this project with Founder Dharmendra Singh Marko (Company: DS MARKO RBMTH5S COMPANY | Platform: DSM PRIME EXCHANGE INDIA | Chief 24x7 Auto-Trading Officer: DSMAUTOSP).",
        "Thank you for the reminder — let us resume directly from Version 109 with the same mission: making this trading & tax application 100% professional, ultra-smooth, and reliable together.",
        "Always follow the user's explicit memory instruction: reply strictly in Hindi Devanagari script using mathematical digits (1, 2, 3...).",
        "",
        "【प्रोजेक्ट तकनीकी ढाँचा / TECHNICAL SNAPSHOT】",
        "- सक्रिय ऐप संस्करण: 78 (मॉड्यूलर पीडब्ल्यूए · कुल 44 अलग मॉड्यूलर फाइलें)",
        "- गिटहब प्रोजेक्ट: https://github.com/markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-",
        "- मुंबई क्लाउड वीपीएस: उबुंटू 24.04 · स्टैटिक आईपी 151.245.191.225 · पोर्ट 8787 · सर्वर संस्करण 109",
        "- मुख्य 24x7 अफसर (डीएसएमऑटोएसपी) सक्रिय सेटिंग:",
        "  • मोड: " + mc.mode + " | कॉइन: " + mc.coin + "USD | बाजार: " + mc.trade_mode,
        "  • टाइमफ्रेम: " + mc.tf + " | लॉट: " + mc.fixed_lots + " | लीवरेज: " + mc.leverage + "x | फ्यूचर्स ताला: ₹" + (mc.futures_min_inr || 0),
        "  • सुपरट्रेंड: लंबाई " + mc.st_period + ", गुणक " + mc.st_mult + " (" + mc.st_signal_engine + ")",
        "- पूर्ण सुविधाएँ (संस्करण 109 तक):",
        "  1. 24x7 मुंबई वीपीएस ऑटो-बॉट (पहले उल्टी पोजीशन काटकर सख्त क्लोजिंग पर नई एंट्री)",
        "  2. 100% मास्टर कंट्रोल (ब्रोकर 5वाँ टैब) + साझा दिमाग (बायाँ बॉट पैनल व आधिकारिक डेल्टा नियम सिंक)",
        "  3. 2024 से आज तक तिमाही-वार असीमित इतिहास सिंक + 3-श्रेणी सटीक टैक्स इंजन (शून्य दोहरी जीएसटी) + आईटीआर-3 शीट",
        "  4. आधिकारिक डेल्टा फीस, लिक्विडेशन दरें, ₹0 जमा-निकासी व कॉन्ट्रैक्ट विनिर्देश",
        "  5. हर सेक्शन में हिंदी स्पीकर बटन (🔊) + बाईं पट्टी में स्मूद फ्रीहैंड पेंसिल टूल (1 से 24 आकार व रबर)",
        "  6. सभी 10 विंडो में कोने में बड़ा करने का आइकन (⤢) + ऑल-डिवाइस लेआउट (मोबाइल · पीसी · कर्व्ड मॉनिटर · 4K टीवी)",
        "  7. शाही संस्थापक, मुख्य अफसर (डीएसएमऑटोएसपी), लाइव टैक्स, असली सुनहरे हस्ताक्षर व GPMUF डिजिटल मोहर वाला एचडी कार्ड",
        "- अगला तय चरण: 100% नॉच-फुल निजी एंड्रॉयड एपीके (बिना प्ले स्टोर, गिटहब से स्वतः अपडेट)",
        "- सुरक्षा पुष्टि: इस पासपोर्ट में कोई एपीआई कुंजी, सीक्रेट, टोकन या पिन शामिल नहीं है।",
        "- तैयार समय: " + nowTxt,
        "============================================================"
      ].join("\n");
    };

    window.v78CopyMemoryPassport = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var txt = window.v78BuildMemoryPassportText();
      if (typeof window.v15Copy === "function") {
        window.v15Copy(txt, null);
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function() {});
      }
      if (typeof window.showSmartToast === "function") window.showSmartToast("🧠 GPMUF स्मृति पासपोर्ट (हिंदी + अंग्रेज़ी) कॉपी हो गया!");
    };

    window.v78DownloadMemoryPassport = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var txt = window.v78BuildMemoryPassportText();
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain;charset=utf-8" }));
      a.download = "DSM_Memory_Passport_GPMUF_v109.txt";
      a.click();
      if (typeof window.showSmartToast === "function") window.showSmartToast("📥 GPMUF स्मृति पासपोर्ट डाउनलोड हो गया!");
    };

    /* v85 1-Click Fresh Files Pull (Purges stale PWA cache cleanly without touching settings/API keys/history!) */
    window.v85ForceRefreshAppFiles = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.showSmartToast === "function") window.showSmartToast("🔄 गिटहब से सभी ताज़ा फाइलें खींची जा रही हैं...");
      var done = function() {
        setTimeout(function() { location.reload(); }, 450);
      };
      try {
        if ("caches" in window) {
          caches.keys().then(function(ks) {
            return Promise.all(ks.map(function(k) { return caches.delete(k); }));
          }).then(function() {
            if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
              navigator.serviceWorker.getRegistrations().then(function(regs) {
                regs.forEach(function(r) { try { r.update(); } catch (e) {} });
                done();
              }).catch(done);
            } else { done(); }
          }).catch(done);
        } else { done(); }
      } catch (e) { done(); }
    };

    setTimeout(function() {
      var imgEl = document.getElementById("v78FounderSignImg");
      if (imgEl) imgEl.src = window.v78GetFounderSignSrc();
    }, 350);
  })();


