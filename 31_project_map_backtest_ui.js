/* DSM PRIME v136 — 31: मास्टर प्रोजेक्ट मैप (सभी 54 फाइलें · पूर्ण अद्यतन) */
  /* ================= v79 MASTER PROJECT PROFILE & MODULE MAP (PURE SUPERTREND 1,1) ================= */
  (function() {
    var V79_MAP_OVERRIDE_KEY = "dsm_v79_project_map_overrides_v1";
    var v79CurMapCat = "all";
    var v79EditingId = null;
    var v79LastBt = null;
    var v79BtBusy = false;

    /* 1. Central Auto-Updating Project Registry (Update this single registry on every new version!) */
    window.DSM_PROJECT_REGISTRY = {
      appVersion: 136,
      vpsVersion: 136,
      updatedAt: "19-12-2026",
      stats: { files: 54, tools: 21, windows: 14, profiles: 4, vpsApis: 38 },
      items: [
        /* Engines & Mumbai VPS */
        { id: "eng_vps_ws", cat: "engine", name: "⚡ अल्ट्रा-फास्ट वेबसॉकेट सुपरट्रेंड व ऑप्शन-फ्यूचर्स इंजन", link: "मुंबई वीपीएस 151.245.191.225 · पोर्ट 8787 · संस्करण 136", note: "10m सुपरट्रेंड (1,1) फ्लिप: पहले 1 डॉलर के अंदर स्पॉट के सबसे पास ऑप्शन (ETH=100L, BTC=1000L, 5 PM बाद अगली एक्सपायरी), न मिले तो स्वतः 100% फंड फ्यूचर्स व 25% SL / 75% (1:3) TP + 5s री-एंट्री।", openFn: "toggleV130ControlPanel" },
        { id: "eng_bt", cat: "engine", name: "📊 30 / 60 / 90 दिन बैकटेस्ट मुकाबला", link: "ब्रोकर → मास्टर टैब → /api/delta/state", note: "लाइव पैसे पर लगाने से पहले सादा बनाम शुद्ध सुपरट्रेंड (1,1) का असली डेल्टा कैंडल पर सीधा मुकाबला व फीस बचत रिपोर्ट।", openFn: "v79OpenMasterTab" },
        { id: "eng_tax", cat: "engine", name: "🧾 2024–2026 स्वचालित इतिहास व टैक्स इंजन", link: "टैक्स-14 हब · मुंबई वीपीएस डेटाबेस · हर 30 मिनट ऑटो-सिंक", note: "दिसंबर 2024 से आज तक सभी वॉलेट लेन-देन, शून्य दोहरी जीएसटी, 3-श्रेणी टैक्स तुलना व आईटीआर-3 कॉपी-पेस्ट शीट।", openFn: "openDsmV15Hub" },
        { id: "eng_rules", cat: "engine", name: "⚖️ साझा आधिकारिक डेल्टा नियम दिमाग", link: "सभी मॉड्यूल · फीस, लिक्विडेशन व ₹0 जमा-निकासी", note: "फ्यूचर्स, ऑप्शंस, स्ट्रैडल, 3.5% कैप, 18% जीएसटी, लिक्विडेशन दरें और मार्जिन स्केलिंग एक ही साझा इंजन से।", openFn: "v79OpenFeesTab" },
        { id: "eng_spk", cat: "engine", name: "🔊 सर्वव्यापी जेमिनी + क्लोन हिंदी स्पीकर इंजन", link: "ऐप के हर सेक्शन, न्यूज़ व नोटिफिकेशन पर (पुरानी आवाज़ें स्थायी रूप से हटाई गईं)", note: "30 आधिकारिक जेमिनी आवाज़ें, 5वाँ 1-क्लिक क्लोन सेक्शन, 9 संपादन योग्य नोटिफिकेशन स्लॉट व त्वरित हिंदी बैकअप।", openFn: "toggleVoiceStudioPanel" },
        { id: "eng_gh_up", cat: "engine", name: "🚀 1-क्लिक ज़िप-टू-गिटहब + तुरंत वीपीएस ऑटो-अपडेटर", link: "नोटपैड → 1-क्लिक गिटहब टैब · 5-स्तरीय ड्राई-रन सुरक्षा", note: "डाउनलोड ज़िप चुनते ही 1 एटॉमिक कमिट में गिटहब व मुंबई वीपीएस दोनों तुरंत अपडेट और 1-टैप कैश सफ़ाई।", openFn: "toggleV132Notepad" },
        { id: "eng_proxy", cat: "engine", name: "🛡️ मुंबई वीपीएस सुरक्षित वेब प्रॉक्सी इंजन", link: "दायाँ 30% क्रोम ब्राउज़र · /api/browser/proxy", note: "निजी आईपी सुरक्षा के साथ फ्रेम-अवरुद्ध वेबसाइटों को दाएँ 30% पैन में खोलने वाला सुरक्षित प्रॉक्सी।", openFn: "toggleV135ChromeDock" },
        { id: "eng_pass", cat: "engine", name: "🧠 एआई स्मृति पासपोर्ट व एंटी-वाइप 0600 कुंजी वॉल्ट", link: "लोगो सेटिंग्स + dsm_memory_passport.json + दर्पण बैकअप", note: "थ्रेड-लॉक व एटॉमिक सेव सुरक्षा जिससे एपीआई कुंजी व गिटहब टोकन कभी न मिटें।", openFn: "v79OpenSettingsTab" },

        /* 14 Expandable Windows & Panels */
        { id: "win_broker", cat: "window", name: "🔗 रियल डेल्टा ब्रोकर व मास्टर कंट्रोल (5 टैब)", link: "बाईं पट्टी → DELTA आइकन · ⤢ बड़ा आइकन", note: "वॉलेट/पोजीशन, खुले ऑर्डर, हिस्ट्री, 100% मास्टर कंट्रोल और मुंबई वीपीएस सेटअप।", openFn: "toggleBrokerPanel" },
        { id: "win_ctrl", cat: "window", name: "⚡ फ्यूचर्स व ऑप्शन अलग कंट्रोल सेंटर (फाइल 40)", link: "बाईं पट्टी → कंट्रोल आइकन · 1-क्लिक सब जगह लागू", note: "ऑप्शन (≤ $1, ETH=100L, BTC=1000L, 5 PM अगली एक्सपायरी), ऑटो-शिफ्ट फ्यूचर्स (100% फंड) व 25%/75% 1:3 नियम का अलग पैनल।", openFn: "toggleV130ControlPanel" },
        { id: "win_notepad", cat: "window", name: "📝 प्रोफेशनल हाइब्रिड नोटपैड व गिटहब अपलोडर (फाइल 41)", link: "बाईं पट्टी → नोट आइकन · दायाँ ऊपर डबल-टैप", note: "बोलकर व लिखकर रिपोर्ट, पूरा स्प्लिट स्क्रीनशॉट, 1-क्लिक कॉपी, इतिहास, 1-क्लिक गिटहब अपलोड व कैश रीलोड।", openFn: "toggleV132Notepad" },
        { id: "win_chrome", cat: "window", name: "🌐 दायाँ 30% क्रोम मिनी-ब्राउज़र (फाइल 42)", link: "बाईं पट्टी → क्रोम आइकन · 30%/40%/50%/100% आकार", note: "बाएँ 70% लाइव चार्ट + दाएँ 30% मल्टी-टैब क्रोम ब्राउज़र, यूट्यूब स्मार्ट प्लेयर व वीपीएस प्रॉक्सी।", openFn: "toggleV135ChromeDock" },
        { id: "win_notif", cat: "window", name: "🔔 प्रो अलर्ट, 24×7 पुश व नोटिफिकेशन वॉइस ओवर (फाइल 35)", link: "बाईं पट्टी → अलर्ट आइकन · 6-बिंदु बैनर कार्ड", note: "लॉक-स्क्रीन वेब पुश, 100 अलर्ट इतिहास और अलग नोटिफिकेशन आवाज़ चयन।", openFn: "toggleProNotifPanel" },
        { id: "win_voice", cat: "window", name: "🎙️ डीएसएम वॉइस स्टूडियो (फाइल 36)", link: "बाईं पट्टी → आवाज़ आइकन · 30 जेमिनी + 5वाँ क्लोन", note: "ऊपर 4 जेमिनी आवाज़ें (2 महिला, 2 पुरुष), 5वाँ 1-क्लिक क्लोन, 30 आवाज़ें, 9 संपादन योग्य संदेश व जेमिनी कुंजी वॉल्ट।", openFn: "toggleVoiceStudioPanel" },
        { id: "win_tax14", cat: "window", name: "📑 टैक्स-14 व 14-टाइमफ्रेम हब (5 टैब)", link: "बाईं पट्टी → TAX14 आइकन · ⤢ बड़ा आइकन", note: "14 टाइमफ्रेम स्कैनर, आधिकारिक फीस व कॉन्ट्रैक्ट नियम, असली हिस्ट्री, टैक्स हिसाब और आईटीआर गाइड।", openFn: "openDsmV15Hub" },
        { id: "win_card", cat: "window", name: "🪪 संस्थापक, अफसर (डीएसएमऑटोएसपी) व जीपीएमयूएफ कार्ड", link: "सबसे ऊपर सुनहरा लोगो · ⤢ बड़ा आइकन", note: "असली सुनहरे हस्ताक्षर, जीपीएमयूएफ डिजिटल मोहर, लाइव टैक्स सारांश और 1-क्लिक एचडी पीएनजी डाउनलोड।", openFn: "v79OpenCardTab" },
        { id: "win_bot", cat: "window", name: "⚡ बायाँ डीएसएमऑटोएसपी बॉट पैनल", link: "बाईं पट्टी → BOT आइकन · मास्टर कंट्रोल से जुड़ा", note: "लाइव स्थिति मीटर, साझा मास्टर ताला व ट्रेड डायरी।", openFn: "toggleAutoTradePanel" },
        { id: "win_wallet", cat: "window", name: "💼 डेमो वॉलेट व कॉन्ट्रैक्ट नियम (6 टैब)", link: "बाईं पट्टी → WLT आइकन · ⤢ बड़ा आइकन", note: "अभ्यास बैलेंस, पोजीशन, ऑर्डर, स्टॉप ऑर्डर और कॉन्ट्रैक्ट विनिर्देश।", openFn: "toggleWalletModal" },
        { id: "win_opt", cat: "window", name: "📊 लाइव डेल्टा ऑप्शन चेन", link: "बाईं पट्टी → OPT आइकन · ⤢ बड़ा आइकन", note: "बीटीसी व ईटीएच कॉल/पुट प्रीमियम, ओपन इंटरेस्ट रेंज और 5:30 PM एक्सपायरी गार्ड।", openFn: "toggleOptionChain" },
        { id: "win_calc", cat: "window", name: "🧮 डीएसएम कम्पाउंडिंग व लॉट कैलकुलेटर", link: "बाईं पट्टी → CALC आइकन · ⤢ बड़ा आइकन", note: "2% जोखिम, 200% लक्ष्य कम्पाउंडिंग और सटीक लॉट-मार्जिन गणना।", openFn: "toggleCalcPanel" },
        { id: "win_news", cat: "window", name: "📰 अमेरिका मैक्रो न्यूज़ व लाइव असर", link: "बाईं पट्टी → NEWS आइकन · ⤢ बड़ा आइकन", note: "लाइव अमेरिकी आर्थिक खबरें, एकीकृत वॉइस स्टूडियो सारांश व बीटीसी/ईटीएच प्रभाव।", openFn: "toggleNewsPanel" },
        { id: "win_replay", cat: "window", name: "⏪ 1-वर्ष बार रीप्ले व रीप्ले बॉट", link: "बाईं पट्टी → REPLAY आइकन · ⤢ बड़ा आइकन", note: "पिछले 1 साल के असली कैंडल पर रणनीति अभ्यास व ऑटो-बॉट सिम्युलेटर।", openFn: "toggleReplayMode" },

        /* Key Left Patti Tools */
        { id: "tool_pencil", cat: "tool", name: "✏️ स्मूद फ्रीहैंड पेंसिल ड्रॉइंग (स्प्लिट सिंक सहित)", link: "बाईं पट्टी → पेंसिल आइकन · दोनों स्प्लिट चार्ट पर सिंक", note: "चार्ट पर कहीं भी 1 से 24 आकार व 8+ रंगों में ड्रॉइंग जो स्प्लिट के दोनों चार्ट पर तुरंत दिखती है।", openFn: "v75TogglePencilMode" },
        { id: "tool_line", cat: "tool", name: "📐 ट्रेंडलाइन व चार्ट ड्रॉइंग टूल (स्प्लिट सिंक सहित)", link: "बाईं पट्टी → LINE आइकन · दोनों स्प्लिट चार्ट पर सिंक", note: "सटीक ट्रेंडलाइन, क्षैतिज स्तर, माप, साझा कॉइन ड्रॉइंग और 1-क्लिक साफ़ बटन।", openFn: "toggleDrawMenu" },
        { id: "tool_split", cat: "tool", name: "🪟 मल्टी-चार्ट स्प्लिट + 70/30 क्रोम संयोजन", link: "बाईं पट्टी → 1x1 आइकन · प्राइस बार + ऑटो कर्सर बंद", note: "दोनों तरफ़ बराबर बाय-सेल सिग्नल, पूरा प्राइस बार और हाथ हटाते ही दोनों तरफ़ कर्सर तुरंत बंद।", openFn: "toggleMultiChartMenu" },
        { id: "tool_lock", cat: "tool", name: "🔒 स्थायी लेआउट लॉक, शून्य हरी बॉर्डर व काली-सुनहरी शीट", link: "फाइल 38 व 39 · बैक जेस्चर व नोटिफिकेशन पट्टी स्थिर", note: "स्टैंडअलोन पिक्सेल लॉक, हरी बॉर्डर का 100% सफ़ाया और हटाए गए बैंक/एआई बिल्डर की शून्य खाली जगह।", openFn: "" },
        { id: "tool_oi", cat: "tool", name: "📈 लाइव ओपन इंटरेस्ट (OI) व सुपरट्रेंड", link: "बाईं पट्टी → OI व ST आइकन", note: "दाईं ओर लाइव OI बार और 100% मुक्त सुपरट्रेंड (1..500 लंबाई, 0.0..50.0 गुणक)।", openFn: "" },

        /* 54 Modular Files Complete Map */
        { id: "file_html", cat: "file", name: "📄 index.html + 6 अलग CSS स्टाइल फाइलें (01 से 06)", link: "कुल 7 फाइलें · मुख्य ढाँचा व गहरा काला एमोलेड डिज़ाइन", note: "सभी 14 विंडो, प्रोफेशनल कार्ड, प्रोजेक्ट मैप और ऑल-डिवाइस रिस्पॉन्सिव स्टाइल।", openFn: "" },
        { id: "file_core", cat: "file", name: "⚙️ 21 कोर ट्रेडिंग, ड्रॉइंग, पेंसिल, रीप्ले, ऑटो-बॉट व ब्रोकर फाइलें (07 से 27)", link: "कुल 21 फाइलें · लाइव चार्ट, स्प्लिट सिंक व मास्टर कंट्रोल", note: "लाइव वेबसॉकेट चार्ट, साझा स्प्लिट ड्रॉइंग, ऑटो कर्सर बंद, शुद्ध सुपरट्रेंड (1,1) व ब्रोकर।", openFn: "" },
        { id: "file_pro", cat: "file", name: "🎙️ 9 प्रो इंजन फाइलें (28 से 36: स्पीकर, कार्ड, नियम, मैप, न्यूज़, अलर्ट व वॉइस)", link: "कुल 9 फाइलें · एकीकृत जेमिनी 30-आवाज़ व 24×7 पुश अलर्ट", note: "28 स्पीकर, 29 कार्ड, 30 नियम, 31 प्रोजेक्ट मैप, 32 अपडेटर, 33 पाइपलाइन, 34 कैलकुलेटर-न्यूज़, 35 अलर्ट, 36 वॉइस स्टूडियो।", openFn: "" },
        { id: "file_new", cat: "file", name: "🚀 5 नए मॉड्यूलर विस्तार (38 से 42: शीट, लॉक, कंट्रोल, नोटपैड, 30% क्रोम)", link: "कुल 5 फाइलें · फाइल 37 (एआई बिल्डर) व बैंक स्थायी रूप से हटाए गए", note: "38 प्रो चयन शीट, 39 लेआउट लॉक, 40 फ्यूचर्स-ऑप्शन कंट्रोल, 41 हाइब्रिड नोटपैड-गिटहब अपलोडर, 42 दायाँ 30% क्रोम ब्राउज़र।", openFn: "" },
        { id: "file_cfg", cat: "file", name: "📦 सर्वर, टैक्स बंडल, पीडब्ल्यूए व 6 चित्र (कुल 12 फाइलें → कुल योग 54)", link: "dsm_vps_server.py (v136) + tax_14tf_vps.js + sw.js + manifest.json + पासपोर्ट + 6 पीएनजी", note: "मुंबई वीपीएस v136, 1-क्लिक ज़िप-टू-गिटहब, सुरक्षित क्रोम प्रॉक्सी और 6 एचडी आइकन/हस्ताक्षर चित्र।", openFn: "" }
      ]
    };

    function v79LoadOverrides() {
      try { return JSON.parse(window.__dsmLS.getItem(V79_MAP_OVERRIDE_KEY) || "{}") || {}; } catch (e) { return {}; }
    }
    function v79SaveOverrides(ov) {
      try { window.__dsmLS.setItem(V79_MAP_OVERRIDE_KEY, JSON.stringify(ov || {})); } catch (e) {}
    }

    window.v79SetMapCat = function(cat, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v79CurMapCat = cat || "all";
      var chips = document.querySelectorAll("#v79MapCatBar .v79-cat-chip");
      for (var i = 0; i < chips.length; i++) {
        chips[i].classList.toggle("active", chips[i].getAttribute("data-cat") === v79CurMapCat);
      }
      window.v79RenderProjectMap();
    };

    window.v79ToggleEditItem = function(id, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v79EditingId = (v79EditingId === id) ? null : id;
      window.v79RenderProjectMap();
    };

    window.v79SaveEditItem = function(id, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var ov = v79LoadOverrides();
      var nEl = document.getElementById("v79EdName_" + id);
      var dEl = document.getElementById("v79EdNote_" + id);
      var sEl = document.getElementById("v79EdStat_" + id);
      ov[id] = {
        name: nEl ? nEl.value.trim() : "",
        note: dEl ? dEl.value.trim() : "",
        disabled: sEl ? (sEl.value === "off") : false
      };
      v79SaveOverrides(ov);
      v79EditingId = null;
      window.v79RenderProjectMap();
      if (typeof window.showSmartToast === "function") window.showSmartToast("✅ प्रोजेक्ट मैप में बदलाव सेव हो गया");
    };

    window.v79ResetOneItem = function(id, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var ov = v79LoadOverrides();
      delete ov[id];
      v79SaveOverrides(ov);
      v79EditingId = null;
      window.v79RenderProjectMap();
      if (typeof window.showSmartToast === "function") window.showSmartToast("↺ यह सेक्शन डिफ़ॉल्ट पर रीसेट हुआ");
    };

    window.v79ResetAllMapOverrides = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v79SaveOverrides({});
      v79EditingId = null;
      window.v79RenderProjectMap();
      if (typeof window.showSmartToast === "function") window.showSmartToast("↺ पूरा प्रोजेक्ट मैप डिफ़ॉल्ट पर रीसेट हो गया");
    };

    window.v79OpenMasterTab = function(ev) {
      if (typeof window.closeLogoShowcase === "function") window.closeLogoShowcase();
      if (typeof window.openBrokerPanel === "function") window.openBrokerPanel(ev);
      else if (typeof window.toggleBrokerPanel === "function") window.toggleBrokerPanel(ev);
      setTimeout(function() { if (typeof window.setBrokerTab === "function") window.setBrokerTab("master"); }, 60);
    };
    window.v79OpenFeesTab = function(ev) {
      if (typeof window.closeLogoShowcase === "function") window.closeLogoShowcase();
      var goFees = function() {
        if (typeof window.openDsmV15Hub === "function") window.openDsmV15Hub(ev);
        setTimeout(function() {
          var btns = document.querySelectorAll(".v15-tbtn");
          if (typeof window.v15OpenTab === "function") window.v15OpenTab("fees", btns[1] || null);
        }, 120);
      };
      if (typeof window.v15OpenTab !== "function" && typeof window.v71LazyLoadScript === "function") {
        window.v71LazyLoadScript("./tax_14tf_vps.js?v=136").then(goFees).catch(goFees);
      } else {
        goFees();
      }
    };
    window.v79OpenSettingsTab = function(ev) { if (typeof window.setLogoModalTab === "function") window.setLogoModalTab("settings", ev); };
    window.v79OpenCardTab = function(ev) { if (typeof window.setLogoModalTab === "function") window.setLogoModalTab("card", ev); };

    window.v79LaunchMapItem = function(fnName, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (!fnName) return;
      if (fnName !== "v79OpenSettingsTab" && fnName !== "v79OpenCardTab" && typeof window.closeLogoShowcase === "function") {
        window.closeLogoShowcase();
      }
      setTimeout(function() {
        if (typeof window[fnName] === "function") window[fnName](ev);
      }, 50);
    };

    window.v79SpeakProjectMap = function(btn, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.dsmSpeakText !== "function") return;
      var reg = window.DSM_PROJECT_REGISTRY;
      var txt = "DSM PRIME EXCHANGE INDIA संस्करण " + reg.appVersion + " का मास्टर प्रोजेक्ट मैप। "
        + "इस ऐप में कुल " + reg.stats.files + " मॉड्यूलर फाइलें, " + reg.stats.tools + " बाएँ उपकरण, "
        + reg.stats.windows + " बड़ी होने वाली विंडो, " + reg.stats.profiles + " प्रोफ़ाइलें और मुंबई वीपीएस के "
        + reg.stats.vpsApis + " एपीआई रास्ते जुड़े हुए हैं। मुख्य अफसर डीएसएमऑटोएसपी अब अल्ट्रा-फास्ट वेबसॉकेट और 5 स्तरीय शुद्ध सुपरट्रेंड (1,1) इंजन से जुड़ा है।";
      window.dsmSpeakText(txt, btn);
    };

    function v79Esc(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    window.v79RenderProjectMap = function() {
      var kpiEl = document.getElementById("v79MapKpiStrip");
      var listEl = document.getElementById("v79MapList");
      if (!listEl) return;
      var reg = window.DSM_PROJECT_REGISTRY;
      var ov = v79LoadOverrides();
      if (kpiEl) {
        kpiEl.innerHTML =
          '<div class="v79-mkpi"><strong>' + reg.stats.files + '</strong><span>मॉड्यूलर फाइलें</span></div>' +
          '<div class="v79-mkpi"><strong>' + reg.stats.tools + '</strong><span>बाएँ उपकरण</span></div>' +
          '<div class="v79-mkpi"><strong>' + reg.stats.windows + '</strong><span>बड़ी विंडो</span></div>' +
          '<div class="v79-mkpi"><strong>' + reg.stats.profiles + '</strong><span>ऊपरी प्रोफ़ाइल</span></div>' +
          '<div class="v79-mkpi"><strong>' + reg.stats.vpsApis + '</strong><span>वीपीएस एपीआई</span></div>' +
          '<div class="v79-mkpi"><strong style="color:#00FFAA;">v' + reg.appVersion + '</strong><span>स्वतः अपडेट</span></div>';
      }
      var q = ((document.getElementById("v79MapSearchInp") && document.getElementById("v79MapSearchInp").value) || "").trim().toLowerCase();
      var html = "";
      for (var i = 0; i < reg.items.length; i++) {
        var it = reg.items[i];
        if (v79CurMapCat !== "all" && it.cat !== v79CurMapCat) continue;
        var o = ov[it.id] || {};
        var dispName = o.name || it.name;
        var dispNote = o.note || it.note;
        var isOff = !!o.disabled;
        if (q && (dispName + " " + it.link + " " + dispNote).toLowerCase().indexOf(q) === -1) continue;
        var isEd = (v79EditingId === it.id);
        html += '<div class="v79-mcard ' + (isOff ? 'off' : '') + '">'
          + '<div class="v79-mcard-top">'
          + '  <span class="v79-mcard-name">' + v79Esc(dispName) + '</span>'
          + '  <span class="v79-mcard-st">' + (isOff ? '○ बंद' : '● चालू') + '</span>'
          + '</div>'
          + '<div class="v79-mcard-link">🔗 ' + v79Esc(it.link) + '</div>'
          + '<div class="v79-mcard-note">' + v79Esc(dispNote) + '</div>'
          + '<div class="v79-mcard-acts">'
          + (it.openFn ? ('<button type="button" class="v79-mbtn open" onclick="v79LaunchMapItem(\'' + it.openFn + '\',event)">↗ खोलें</button>') : '')
          + '  <button type="button" class="v79-mbtn edit" onclick="v79ToggleEditItem(\'' + it.id + '\',event)">' + (isEd ? '✕ बंद' : '✏️ बदलें') + '</button>'
          + (ov[it.id] ? ('<button type="button" class="v79-mbtn" onclick="v79ResetOneItem(\'' + it.id + '\',event)">↺ डिफ़ॉल्ट</button>') : '')
          + '</div>';
        if (isEd) {
          html += '<div class="v79-edit-box">'
            + '<input id="v79EdName_' + it.id + '" class="v15-inp" type="text" value="' + v79Esc(dispName) + '" placeholder="नया नाम" style="height:26px;font-size:10px;" />'
            + '<input id="v79EdNote_' + it.id + '" class="v15-inp" type="text" value="' + v79Esc(dispNote) + '" placeholder="नया विवरण" style="height:26px;font-size:10px;" />'
            + '<div style="display:flex;gap:5px;align-items:center;">'
            + '  <select id="v79EdStat_' + it.id + '" class="v15-inp" style="height:26px;font-size:10px;flex:1;">'
            + '    <option value="on"' + (!isOff ? ' selected' : '') + '>स्थिति: चालू</option>'
            + '    <option value="off"' + (isOff ? ' selected' : '') + '>स्थिति: अस्थायी बंद</option>'
            + '  </select>'
            + '  <button type="button" class="v15-btn sm grn" onclick="v79SaveEditItem(\'' + it.id + '\',event)">💾 सेव</button>'
            + '</div></div>';
        }
        html += '</div>';
      }
      listEl.innerHTML = html || '<div style="font-size:10.5px;color:#94A3B8;text-align:center;padding:12px;">खोज के अनुसार कोई सेक्शन नहीं मिला।</div>';
    };

    setTimeout(function() { window.v79RenderProjectMap(); }, 450);
  })();
