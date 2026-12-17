/* DSM PRIME v84 — 31: मास्टर प्रोजेक्ट मैप (44 फाइलें · बदलें/रीसेट) (शुद्ध सुपरट्रेंड 1,1 फ्लिप) */
  /* ================= v79 MASTER PROJECT PROFILE & MODULE MAP (PURE SUPERTREND 1,1) ================= */
  (function() {
    var V79_MAP_OVERRIDE_KEY = "dsm_v79_project_map_overrides_v1";
    var v79CurMapCat = "all";
    var v79EditingId = null;
    var v79LastBt = null;
    var v79BtBusy = false;

    /* 1. Central Auto-Updating Project Registry (Update this single registry on every new version!) */
    window.DSM_PROJECT_REGISTRY = {
      appVersion: 91,
      vpsVersion: 91,
      updatedAt: "17-12-2026",
      stats: { files: 45, tools: 18, windows: 10, profiles: 4, vpsApis: 30 },
      items: [
        /* Engines & VPS */
        { id: "eng_vps_ws", cat: "engine", name: "⚡ अल्ट्रा-फास्ट वेबसॉकेट सुपरट्रेंड इंजन", link: "मुंबई वीपीएस 151.245.191.225 · पोर्ट 8787 · मास्टर कंट्रोल", note: "लाइव वेबसॉकेट धारा से मिलीसेकंड कैंडल क्लोज़ पहचान + शुद्ध शुद्ध सुपरट्रेंड फ्लिप नियम (एडीएक्स, एमटीएफ, अडाप्टिव, वॉल्यूम, मुनाफा रक्षक)।", openFn: "v79OpenMasterTab" },
        { id: "eng_bt", cat: "engine", name: "📊 30 / 60 / 90 दिन बैकटेस्ट मुकाबला", link: "ब्रोकर → मास्टर टैब → /api/delta/state", note: "लाइव पैसे पर लगाने से पहले सादा बनाम शुद्ध सुपरट्रेंड (1,1) का असली डेल्टा कैंडल पर सीधा मुकाबला व फीस बचत रिपोर्ट।", openFn: "v79OpenMasterTab" },
        { id: "eng_tax", cat: "engine", name: "🧾 2024–2026 स्वचालित इतिहास व टैक्स इंजन", link: "टैक्स-14 हब · मुंबई वीपीएस डेटाबेस · हर 30 मिनट ऑटो-सिंक", note: "दिसंबर 2024 से आज तक सभी 6,802+ वॉलेट लेन-देन, शून्य दोहरी जीएसटी, 3-श्रेणी टैक्स तुलना व आईटीआर-3 कॉपी-पेस्ट शीट।", openFn: "openDsmV15Hub" },
        { id: "eng_rules", cat: "engine", name: "⚖️ साझा आधिकारिक डेल्टा नियम दिमाग", link: "सभी मॉड्यूल · फीस, लिक्विडेशन व ₹0 जमा-निकासी", note: "फ्यूचर्स, ऑप्शंस, स्ट्रैडल, 3.5% कैप, 18% जीएसटी, लिक्विडेशन दरें और मार्जिन स्केलिंग एक ही साझा इंजन से।", openFn: "v79OpenFeesTab" },
        { id: "eng_spk", cat: "engine", name: "🔊 सर्वव्यापी हिंदी स्पीकर इंजन", link: "ऐप के हर सेक्शन व कार्ड के शीर्षक पर", note: "किसी भी नियम, टैक्स रिपोर्ट, कार्ड या न्यूज़ को 1 टैप में साफ़ हिंदी आवाज़ में सुनें।", openFn: "" },
        { id: "eng_pass", cat: "engine", name: "🧠 एआई स्मृति पासपोर्ट (GPMUF)", link: "लोगो सेटिंग्स + टैक्स-14 टैब 5 + dsm_memory_passport.json", note: "नई चैट में 1 क्लिक में पूरा प्रोजेक्ट व नियम वापस याद दिलाने हेतु द्विभाषी (हिंदी+अंग्रेज़ी) सुरक्षित पासपोर्ट।", openFn: "v79OpenSettingsTab" },

        /* 10 Expandable Windows */
        { id: "win_broker", cat: "window", name: "🔗 रियल डेल्टा ब्रोकर व मास्टर कंट्रोल (5 टैब)", link: "बाईं पट्टी → DELTA आइकन · ⤢ बड़ा आइकन", note: "वॉलेट/पोजीशन, खुले ऑर्डर, हिस्ट्री, 100% मास्टर कंट्रोल, शुद्ध सुपरट्रेंड (1,1) व वीपीएस सेटअप।", openFn: "toggleBrokerPanel" },
        { id: "win_tax14", cat: "window", name: "📑 टैक्स-14 व 14-टाइमफ्रेम हब (5 टैब)", link: "बाईं पट्टी → TAX14 आइकन · ⤢ बड़ा आइकन", note: "14 टाइमफ्रेम स्कैनर, आधिकारिक फीस व कॉन्ट्रैक्ट नियम, असली हिस्ट्री, टैक्स हिसाब और आईटीआर गाइड।", openFn: "openDsmV15Hub" },
        { id: "win_card", cat: "window", name: "🪪 संस्थापक, अफसर (डीएसएमऑटोएसपी) व जीपीएमयूएफ कार्ड", link: "सबसे ऊपर सुनहरा लोगो · ⤢ बड़ा आइकन", note: "असली सुनहरे हस्ताक्षर, जीपीएमयूएफ डिजिटल मोहर, लाइव टैक्स सारांश और 1-क्लिक एचडी पीएनजी डाउनलोड।", openFn: "v79OpenCardTab" },
        { id: "win_bot", cat: "window", name: "⚡ बायाँ डीएसएमऑटोएसपी बॉट पैनल", link: "बाईं पट्टी → BOT आइकन · मास्टर कंट्रोल से जुड़ा", note: "लाइव 5 मिनट स्थिति मीटर, साझा मास्टर ताला व बैंक चक्र प्रगति।", openFn: "toggleAutoTradePanel" },
        { id: "win_wallet", cat: "window", name: "💼 डेमो वॉलेट व कॉन्ट्रैक्ट नियम (6 टैब)", link: "बाईं पट्टी → WLT आइकन · ⤢ बड़ा आइकन", note: "अभ्यास बैलेंस, पोजीशन, ऑर्डर, स्टॉप ऑर्डर और कॉन्ट्रैक्ट विनिर्देश।", openFn: "toggleWalletModal" },
        { id: "win_opt", cat: "window", name: "📊 लाइव डेल्टा ऑप्शन चेन", link: "बाईं पट्टी → OPT आइकन · ⤢ बड़ा आइकन", note: "बीटीसी व ईटीएच कॉल/पुट प्रीमियम, ओपन इंटरेस्ट रेंज और 5:30 PM एक्सपायरी गार्ड।", openFn: "toggleOptionChain" },
        { id: "win_calc", cat: "window", name: "🧮 डीएसएम कम्पाउंडिंग व लॉट कैलकुलेटर", link: "बाईं पट्टी → CALC आइकन · ⤢ बड़ा आइकन", note: "2% जोखिम, 200% लक्ष्य कम्पाउंडिंग और सटीक लॉट-मार्जिन गणना।", openFn: "toggleCalcPanel" },
        { id: "win_news", cat: "window", name: "📰 अमेरिका मैक्रो न्यूज़ व लाइव असर", link: "बाईं पट्टी → NEWS आइकन · ⤢ बड़ा आइकन", note: "लाइव अमेरिकी आर्थिक खबरें, हिंदी आवाज़ सारांश व बीटीसी/ईटीएच प्रभाव।", openFn: "toggleNewsPanel" },
        { id: "win_replay", cat: "window", name: "⏪ 1-वर्ष बार रीप्ले व रीप्ले बॉट", link: "बाईं पट्टी → REPLAY आइकन · ⤢ बड़ा आइकन", note: "पिछले 1 साल के असली कैंडल पर रणनीति अभ्यास व ऑटो-बॉट सिम्युलेटर।", openFn: "toggleReplayMode" },
        { id: "win_bank", cat: "window", name: "🏦 डीएसएम कम्पाउंडिंग बैंक ड्रॉअर", link: "बाईं पट्टी → बैंक आइकन · ⤢ बड़ा आइकन", note: "डेमो व रियल 50% शुद्ध लाभ सुरक्षित लॉक खाता।", openFn: "toggleDsmBankDrawer" },

        /* Key Left Patti Tools */
        { id: "tool_pencil", cat: "tool", name: "✏️ स्मूद फ्रीहैंड पेंसिल ड्रॉइंग (1 से 24 आकार)", link: "बाईं पट्टी → पेंसिल आइकन · चार्ट ओवरले", note: "चार्ट पर कहीं भी 1 से 24 आकार व 8+ रंगों में मुलायम ड्रॉइंग और आसान रबर/पिछला/सब साफ़।", openFn: "v75TogglePencilMode" },
        { id: "tool_line", cat: "tool", name: "📐 ट्रेंडलाइन व चार्ट ड्रॉइंग टूल", link: "बाईं पट्टी → LINE आइकन", note: "सटीक ट्रेंडलाइन, क्षैतिज स्तर, माप और 1-क्लिक साफ़ बटन।", openFn: "toggleDrawMenu" },
        { id: "tool_split", cat: "tool", name: "🪟 मल्टी-चार्ट स्प्लिट व ऑल-डिवाइस लेआउट", link: "बाईं पट्टी → 1x1 आइकन · मोबाइल/पीसी/कर्व्ड/4K टीवी", note: "एक साथ कई चार्ट और हर स्क्रीन आकार (कर्व्ड मॉनिटर व टीवी सहित) के अनुसार स्वतः समायोजन।", openFn: "toggleMultiChartMenu" },
        { id: "tool_oi", cat: "tool", name: "📈 लाइव ओपन इंटरेस्ट (OI) व सुपरट्रेंड", link: "बाईं पट्टी → OI व ST आइकन", note: "दाईं ओर लाइव OI बार और 100% मुक्त सुपरट्रेंड (1..500 लंबाई, 0.0..50.0 गुणक)।", openFn: "" },

        /* 16 Modular Files */
        { id: "file_html", cat: "file", name: "📄 index.html + 6 अलग CSS स्टाइल फाइलें (01 से 06)", link: "मुख्य ढाँचा व गहरा काला एमोलेड डिज़ाइन", note: "सभी 10 विंडो, प्रोफेशनल कार्ड, प्रोजेक्ट मैप और ऑल-डिवाइस रिस्पॉन्सिव स्टाइल।", openFn: "" },
        { id: "file_core", cat: "file", name: "⚙️ 21 अलग कोर ट्रेडिंग, ड्रॉइंग, पेंसिल, रीप्ले, ऑटो-बॉट व ब्रोकर फाइलें (07 से 27)", link: "लाइव चार्ट, मास्टर कंट्रोल व ऑटो-बॉट कोर", note: "लाइव वेबसॉकेट चार्ट, पेंसिल टूल, शुद्ध सुपरट्रेंड (1,1) कंट्रोल और साझा बॉट दिमाग।", openFn: "" },
        { id: "file_tax", cat: "file", name: "⚡ 8 अलग प्रो, स्पीकर, कार्ड, मैप, कैलकुलेटर, न्यूज़, टैक्स व वीपीएस फाइलें (28 से 34 + टैक्स + वीपीएस)", link: "टैक्स, 14-TF, रीप्ले, ऑप्शन व कैलकुलेटर मॉड्यूल", note: "असली 2024–2026 टैक्स इंजन, स्पीकर, एचडी कार्ड, प्रोजेक्ट मैप व पैक किया हुआ v79 वीपीएस सर्वर।", openFn: "" },
        { id: "file_cfg", cat: "file", name: "📦 manifest.json + sw.js + dsm_master_config.json + dsm_memory_passport.json + 3 पीएनजी", link: "पीडब्ल्यूए कैश, सेटिंग, पासपोर्ट व हस्ताक्षर/लोगो चित्र", note: "इनफिनिक्स हॉट 10 प्ले पीडब्ल्यूए इंस्टॉल, सुनहरा लोगो (192/512) और आपका असली हस्ताक्षर।", openFn: "" }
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
        window.v71LazyLoadScript("./tax_14tf_vps.js?v=84").then(goFees).catch(goFees);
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
      var txt = "डीएसएम प्राइम एक्सचेंज इंडिया संस्करण " + reg.appVersion + " का मास्टर प्रोजेक्ट मैप। "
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
