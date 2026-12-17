/* DSM PRIME v84 — 29: 10-विंडो विस्तार, ऑल-डिवाइस लेआउट व शाही संस्थापक/अफसर एचडी कार्ड */
  /* ================= v77 ALL-WINDOW EXPAND + ALL-DEVICE LAYOUT + FOUNDER/OFFICER/TAX HD CARD ================= */
  (function() {
    var V77_PHOTO_KEY = "dsm_v77_founder_photo_v1";
    var v77CardData = null;
    var v77DeviceLabel = "मोबाइल";

    function v77Inr(n) {
      var num = Number(n) || 0;
      return (num < 0 ? "-" : "") + "₹" + Math.abs(Math.round(num)).toLocaleString("en-IN");
    }

    function v77GetVps() {
      var base = "", tok = "DSM2026";
      try {
        if (typeof brokerState !== "undefined" && brokerState && brokerState.url) {
          base = String(brokerState.url).trim().replace(/\/+$/, "");
          if (brokerState.token) tok = String(brokerState.token).trim();
        }
      } catch (e) {}
      if (!base) {
        try {
          var sBk = JSON.parse(window.__dsmLS.getItem("dsm_broker_pro_v59") || "null");
          if (sBk && sBk.url && String(sBk.url).indexOf("github.io") === -1) {
            base = String(sBk.url).trim().replace(/\/+$/, "");
            if (sBk.token) tok = String(sBk.token).trim();
          }
        } catch (e) {}
      }
      return { base: base, tok: tok };
    }

    /* 1. Universal Expand / Fullscreen Toggle for ALL Side Windows & Modals */
    window.v77ToggleWinFull = function(panelId, btnId, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var el = document.getElementById(panelId);
      if (!el) return;
      var isFull = !el.classList.contains("fullscreen");
      el.classList.toggle("fullscreen", isFull);
      var btn = document.getElementById(btnId);
      if (btn) {
        btn.classList.toggle("is-full", isFull);
        if (panelId === "dsmV15HubOverlay") btn.textContent = isFull ? "⤡ छोटा" : "⤢ बड़ा";
        else btn.textContent = isFull ? "⤡" : "⤢";
      }
      v77SyncDesktopSplit();
      setTimeout(function() { if (typeof resize === "function") try { resize(); } catch (e) {} }, 80);
    };

    /* 2. All-Device Adaptive Profile Classifier + PC/Curved Side-by-Side Split Engine */
    var V77_SIDE_IDS = [
      "brokerPanel", "walletPanel", "autoTradePanel", "optChainPanel",
      "calcPanel", "newsPanel", "rplBotPanel", "dsmBankDrawer", "dsmV15HubOverlay"
    ];

    function v77IsWinVisibleAndDocked(id) {
      var el = document.getElementById(id);
      if (!el || el.classList.contains("fullscreen")) return false;
      if (id === "dsmV15HubOverlay") return el.classList.contains("open");
      var bd = el.parentElement;
      if (bd && bd.id && bd.id.indexOf("Backdrop") !== -1) return bd.classList.contains("open");
      if (el.classList.contains("open")) return true;
      try {
        var cs = window.getComputedStyle(el);
        return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity || 1) > 0.1;
      } catch (e) { return false; }
    }

    window.v77SyncDesktopSplit = function() {
      var b = document.body;
      if (!b) return;
      var isDeskLike = b.classList.contains("dev-desktop") || b.classList.contains("dev-curved") || b.classList.contains("dev-tv");
      var anyDocked = false;
      if (isDeskLike) {
        for (var i = 0; i < V77_SIDE_IDS.length; i++) {
          if (v77IsWinVisibleAndDocked(V77_SIDE_IDS[i])) { anyDocked = true; break; }
        }
      }
      var prev = b.classList.contains("v77-desk-dock");
      b.classList.toggle("v77-desk-dock", anyDocked);
      if (prev !== anyDocked && typeof resize === "function") {
        setTimeout(function() { try { resize(); } catch (e) {} }, 60);
      }
    };

    window.v77ApplyDeviceLayout = function() {
      var b = document.body;
      if (!b) return;
      var w = window.innerWidth || 360;
      var h = window.innerHeight || 640;
      var ratio = w / Math.max(1, h);
      b.classList.remove("dev-mobile-port", "dev-mobile-land", "dev-desktop", "dev-curved", "dev-tv");
      if (w >= 3000 || (w >= 2560 && h >= 1400)) {
        b.classList.add("dev-tv");
        v77DeviceLabel = "बड़ा 4K टीवी (" + w + "×" + h + ")";
      } else if ((w >= 1920 && ratio >= 2.15) || w >= 2200) {
        b.classList.add("dev-curved");
        v77DeviceLabel = "कर्व्ड / अल्ट्रावाइड मॉनिटर (" + w + "×" + h + ")";
      } else if (w >= 1024 && h >= 520) {
        b.classList.add("dev-desktop");
        v77DeviceLabel = "पीसी डेस्कटॉप (" + w + "×" + h + ")";
      } else if (w > h) {
        b.classList.add("dev-mobile-land");
        v77DeviceLabel = "आड़ा मोबाइल (" + w + "×" + h + ")";
      } else {
        b.classList.add("dev-mobile-port");
        v77DeviceLabel = "खड़ा मोबाइल (" + w + "×" + h + ")";
      }
      v77SyncDesktopSplit();
    };

    /* 3. Royal Founder, Officer (DSMAUTOSP) & Live Tax Executive Card */
    function v77GetAvatarSrc() {
      try {
        var saved = window.__dsmLS.getItem(V77_PHOTO_KEY);
        if (saved && saved.indexOf("data:image/") === 0) return saved;
      } catch (e) {}
      var logoEl = document.getElementById("logoShowcaseImg");
      if (logoEl && logoEl.src) return logoEl.src;
      return "./icon-192.png?v=84";
    }

    function v77PaintExecCard(rep) {
      v77CardData = rep || v77CardData;
      var av = document.getElementById("v77ExecAvatar");
      if (av) av.src = v77GetAvatarSrc();

      var dutyEl = document.getElementById("v77EcDutyVal");
      var vpsEl = document.getElementById("v77EcVpsBadge");
      var mc = (typeof window.dsmMasterCfg !== "undefined" && window.dsmMasterCfg) ? window.dsmMasterCfg : null;
      if (dutyEl && mc) {
        var coinTxt = mc.coin === "BTC" ? "बिटकॉइन" : "एथेरियम";
        var mktTxt = mc.trade_mode === "options_only" ? "ऑप्शंस" : (mc.trade_mode === "both" ? "फ्यूचर्स+ऑप्शंस" : "फ्यूचर्स");
        dutyEl.textContent = coinTxt + " " + mktTxt + " · " + (mc.tf || "5m") + " · " + (mc.fixed_lots || 1) + " लॉट";
      }
      if (vpsEl) {
        var connected = !!(typeof brokerState !== "undefined" && brokerState && brokerState.connected);
        vpsEl.textContent = connected ? "● मुंबई वीपीएस 24x7 लाइव" : "● डीएसएम प्राइम प्रो";
      }

      var fySel = document.getElementById("v77CardFySel");
      var fyVal = fySel ? fySel.value : "ALL";
      var perLbl = document.getElementById("v77EcPeriodLbl");
      if (perLbl) {
        if (rep && rep.first_date && fyVal === "ALL") perLbl.textContent = rep.first_date + " से " + rep.last_date;
        else perLbl.textContent = fyVal === "ALL" ? "2024 से आज तक" : ("वित्त वर्ष " + fyVal);
      }

      var L = (rep && rep.ledger) || {};
      var ns = (rep && rep.regimes && rep.regimes.non_speculative) || {};
      var setT = function(id, txt, cls) {
        var e = document.getElementById(id);
        if (e) { e.textContent = txt; if (cls !== undefined) e.className = cls; }
      };
      setT("v77EcDep", "+" + v77Inr(L.deposit_inr || 0));
      setT("v77EcWdr", "-" + v77Inr(L.withdrawal_inr || 0));
      setT("v77EcGp", "+" + v77Inr(L.gross_profit_inr || 0));
      setT("v77EcGl", "-" + v77Inr(L.gross_loss_inr || 0));
      setT("v77EcFees", v77Inr(L.comm_total_inr || 0));
      setT("v77EcLiq", v77Inr((L.liq_total_inr || 0) - (L.funding_net_inr || 0)));
      setT("v77EcTurn", v77Inr(L.turnover_inr || 0));
      var netV = Number(L.net_trading_inr || 0);
      setT("v77EcNet", (netV >= 0 ? "+" : "") + v77Inr(netV), "v " + (netV >= 0 ? "up" : "dn"));
      setT("v77EcTax", v77Inr(ns.total_tax || 0));
      setT("v77EcLossCf", v77Inr(ns.loss_cf_inr || 0));

      var metaEl = document.getElementById("v77EcMetaLine");
      if (metaEl) {
        var cnt = (rep && rep.total_db_rows) ? rep.total_db_rows : "--";
        metaEl.textContent = "सत्यापित रिकॉर्ड: " + cnt + " · " + v77DeviceLabel + " · मुख्य अफसर: डीएसएमऑटोएसपी";
      }
    }

    window.v77RefreshExecCard = function(notify) {
      v77PaintExecCard(v77CardData);
      var fy = (document.getElementById("v77CardFySel") && document.getElementById("v77CardFySel").value) || "ALL";
      var c = v77GetVps();
      var url = (c.base ? (c.base + "/api/tax-report") : "/api/tax-report") + "?fy=" + encodeURIComponent(fy) + "&source=all";
      var hdrs = {};
      if (c.tok) hdrs["X-Bridge-Token"] = c.tok;
      var pinTok = window.__dsmLS.getItem("dsm_v15_token") || "";
      if (pinTok) hdrs["X-DSM-Token"] = pinTok;
      fetch(url, { headers: hdrs, cache: "no-store" })
        .then(function(r) { return r.ok ? r.json() : null; })
        .then(function(d) {
          if (d && d.ok) {
            v77PaintExecCard(d);
            if (notify && typeof window.showSmartToast === "function") window.showSmartToast("✅ प्रोफेशनल कार्ड ताज़ा हो गया");
          }
        }).catch(function() {});
    };

    window.v77HandlePhotoUpload = function(ev) {
      var f = ev && ev.target && ev.target.files && ev.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function(e) {
        var img = new Image();
        img.onload = function() {
          var cv = document.createElement("canvas");
          cv.width = 256; cv.height = 256;
          var cx = cv.getContext("2d");
          var s = Math.min(img.width, img.height);
          cx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
          try {
            var dataUrl = cv.toDataURL("image/jpeg", 0.85);
            window.__dsmLS.setItem(V77_PHOTO_KEY, dataUrl);
            v77PaintExecCard(v77CardData);
            if (typeof window.showSmartToast === "function") window.showSmartToast("✅ कार्ड पर आपकी फोटो सेव हो गई");
          } catch (err) {}
        };
        img.src = e.target.result;
      };
      rd.readAsDataURL(f);
    };

    window.v77OpenExecCardFromTax = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.closeDsmV15Hub === "function") window.closeDsmV15Hub();
      var taxFy = document.getElementById("v15TaxFy");
      var cardFy = document.getElementById("v77CardFySel");
      if (taxFy && cardFy) cardFy.value = taxFy.value;
      if (typeof window.openLogoShowcase === "function") window.openLogoShowcase(ev);
      else {
        var ov = document.getElementById("logoShowcaseOverlay");
        if (ov) ov.classList.add("open");
      }
      setTimeout(function() {
        if (typeof window.setLogoModalTab === "function") window.setLogoModalTab("card");
        window.v77RefreshExecCard(false);
      }, 60);
    };

    window.v77OpenTaxFromCard = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (typeof window.closeLogoShowcase === "function") window.closeLogoShowcase();
      var goTax = function() {
        if (typeof window.openDsmV15Hub === "function") window.openDsmV15Hub(ev);
        setTimeout(function() {
          var btns = document.querySelectorAll(".v15-tbtn");
          if (typeof window.v15OpenTab === "function") window.v15OpenTab("tax", btns[3] || null);
        }, 120);
      };
      if (typeof window.v15OpenTab !== "function" && typeof window.v71LazyLoadScript === "function") {
        window.v71LazyLoadScript("./tax_14tf_vps.js?v=84").then(goTax).catch(goTax);
      } else {
        goTax();
      }
    };

    window.v77SpeakExecCard = function(btn, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var card = document.getElementById("v77ExecCardView");
      if (!card || typeof window.dsmSpeakText !== "function") return;
      window.dsmSpeakText(card.innerText || card.textContent || "", btn);
    };

    /* 4. 1-Click 1200x760 HD Royal Gold & Black Executive Card PNG Downloader */
    window.v77DownloadHdCard = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var cv = document.createElement("canvas");
      cv.width = 1200;
      cv.height = 880;
      var ctx = cv.getContext("2d");

      // Deep AMOLED background with royal gold ambient glow
      var bg = ctx.createLinearGradient(0, 0, 1200, 880);
      bg.addColorStop(0, "#0A0E1B");
      bg.addColorStop(0.5, "#03050B");
      bg.addColorStop(1, "#0B0904");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1200, 880);

      var glow = ctx.createRadialGradient(180, 120, 20, 180, 120, 420);
      glow.addColorStop(0, "rgba(255, 215, 0, 0.16)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1200, 880);

      // Outer & inner royal gold border
      ctx.strokeStyle = "#D4AF37";
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, 1160, 840);
      ctx.strokeStyle = "rgba(255, 224, 71, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(32, 32, 1136, 816);

      function finishCard(avatarImg) {
        // Circular avatar
        ctx.save();
        ctx.beginPath();
        ctx.arc(135, 130, 68, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        if (avatarImg) ctx.drawImage(avatarImg, 67, 62, 136, 136);
        else { ctx.fillStyle = "#111827"; ctx.fillRect(67, 62, 136, 136); }
        ctx.restore();
        ctx.beginPath();
        ctx.arc(135, 130, 70, 0, Math.PI * 2);
        ctx.strokeStyle = "#FFE047";
        ctx.lineWidth = 4;
        ctx.stroke();

        // Name, Founder Title, Company & Platform
        ctx.fillStyle = "#FFE047";
        ctx.font = "bold 20px sans-serif";
        ctx.fillText("संस्थापक · प्रमाणित ट्रेडिंग एवं टैक्स पहचान कार्ड", 232, 88);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 42px sans-serif";
        ctx.fillText("धर्मेंद्र सिंह मार्को", 232, 140);

        ctx.fillStyle = "#E2E8F0";
        ctx.font = "bold 22px sans-serif";
        ctx.fillText("डीएस मार्को आरबीएमटीएच5एस कंपनी  ·  डीएसएम प्राइम एक्सचेंज इंडिया", 232, 178);

        // Officer DSMAUTOSP Banner
        ctx.fillStyle = "rgba(0, 255, 170, 0.10)";
        ctx.fillRect(58, 224, 1084, 82);
        ctx.strokeStyle = "rgba(0, 255, 170, 0.55)";
        ctx.lineWidth = 2;
        ctx.strokeRect(58, 224, 1084, 82);

        ctx.fillStyle = "#94A3B8";
        ctx.font = "bold 17px sans-serif";
        ctx.fillText("मुख्य 24x7 ऑटो-ट्रेडिंग अफसर", 82, 253);
        ctx.fillStyle = "#00FFAA";
        ctx.font = "bold 28px sans-serif";
        ctx.fillText("डीएसएमऑटोएसपी (24x7 मुंबई वीपीएस लाइव)", 82, 290);

        var dutyTxt = (document.getElementById("v77EcDutyVal") && document.getElementById("v77EcDutyVal").textContent) || "एथेरियम फ्यूचर्स · 5 मिनट · 1 लॉट";
        var perTxt = (document.getElementById("v77EcPeriodLbl") && document.getElementById("v77EcPeriodLbl").textContent) || "2024 से आज तक";
        ctx.textAlign = "right";
        ctx.fillStyle = "#94A3B8";
        ctx.font = "bold 17px sans-serif";
        ctx.fillText("सक्रिय ड्यूटी · अवधि: " + perTxt, 1118, 253);
        ctx.fillStyle = "#FFE047";
        ctx.font = "bold 22px sans-serif";
        ctx.fillText(dutyTxt, 1118, 288);
        ctx.textAlign = "left";

        // 8 KPI Boxes (4x2 grid)
        var getT = function(id) { var e = document.getElementById(id); return e ? e.textContent : "₹0"; };
        var kpis = [
          ["कुल जमा (₹0 शुल्क)", getT("v77EcDep"), "#00FFAA"],
          ["कुल निकासी (₹0 शुल्क)", getT("v77EcWdr"), "#FFFFFF"],
          ["सकल मुनाफा", getT("v77EcGp"), "#00FFAA"],
          ["सकल नुकसान (ग्रॉस लॉस)", getT("v77EcGl"), "#FF4D6A"],
          ["असली कमीशन + 18% जीएसटी", getT("v77EcFees"), "#FFB300"],
          ["लिक्विडेशन + फंडिंग", getT("v77EcLiq"), "#CBD5E1"],
          ["कुल टर्नओवर (आईटीआर-3)", getT("v77EcTurn"), "#38BDF8"],
          ["अंतिम शुद्ध परिणाम", getT("v77EcNet"), getT("v77EcNet").indexOf("-") === 0 ? "#FF4D6A" : "#00FFAA"]
        ];
        for (var i = 0; i < kpis.length; i++) {
          var col = i % 4, row = Math.floor(i / 4);
          var x = 58 + col * 276, y = 332 + row * 124;
          ctx.fillStyle = "#060A14";
          ctx.fillRect(x, y, 258, 106);
          ctx.strokeStyle = "#1E293B";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, 258, 106);
          ctx.fillStyle = "#94A3B8";
          ctx.font = "bold 16px sans-serif";
          ctx.fillText(kpis[i][0], x + 16, y + 36);
          ctx.fillStyle = kpis[i][2];
          ctx.font = "bold 28px sans-serif";
          ctx.fillText(kpis[i][1], x + 16, y + 80);
        }

        // Bottom Tax & Carry-Forward Strip
        ctx.fillStyle = "rgba(255, 224, 71, 0.10)";
        ctx.fillRect(58, 592, 1084, 86);
        ctx.strokeStyle = "rgba(255, 224, 71, 0.5)";
        ctx.lineWidth = 2;
        ctx.strokeRect(58, 592, 1084, 86);

        ctx.fillStyle = "#CBD5E1";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText("अनुमानित देय टैक्स (नॉन-स्पेक्युलेटिव · आईटीआर-3)", 82, 624);
        ctx.fillStyle = "#00FFAA";
        ctx.font = "bold 30px sans-serif";
        ctx.fillText(getT("v77EcTax"), 82, 662);

        ctx.textAlign = "right";
        ctx.fillStyle = "#CBD5E1";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText("आगे ले जाने योग्य नुकसान (8 वर्ष नियम)", 1118, 624);
        ctx.fillStyle = "#FFE047";
        ctx.font = "bold 28px sans-serif";
        ctx.fillText(getT("v77EcLossCf"), 1118, 662);

        // v78 Dual Signature & Co-Builder Seal Row (y = 696..804)
        function drawSignaturesAndSave(signImg) {
          // Left: Founder Signature Box
          ctx.fillStyle = "rgba(3, 6, 14, 0.92)";
          ctx.fillRect(58, 696, 530, 110);
          ctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
          ctx.lineWidth = 1.8;
          ctx.strokeRect(58, 696, 530, 110);

          if (signImg && signImg.width > 0) {
            var maxW = 240, maxH = 62;
            var sc = Math.min(maxW / signImg.width, maxH / signImg.height);
            var dw = signImg.width * sc, dh = signImg.height * sc;
            ctx.drawImage(signImg, 58 + (530 - dw) / 2, 703 + (62 - dh) / 2, dw, dh);
          }
          ctx.beginPath();
          ctx.moveTo(118, 773);
          ctx.lineTo(528, 773);
          ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.textAlign = "center";
          ctx.fillStyle = "#FFE047";
          ctx.font = "bold 15px sans-serif";
          ctx.fillText("संस्थापक हस्ताक्षर  ·  धर्मेंद्र सिंह मार्को", 323, 795);

          // Right: GPMUF AI Co-Builder Digital Seal Box
          ctx.fillStyle = "rgba(0, 229, 255, 0.08)";
          ctx.fillRect(612, 696, 530, 110);
          ctx.strokeStyle = "rgba(0, 229, 255, 0.55)";
          ctx.lineWidth = 1.8;
          ctx.strokeRect(612, 696, 530, 110);

          ctx.fillStyle = "#00FFAA";
          ctx.font = "bold 30px monospace";
          ctx.fillText("G P M U F", 877, 738);
          ctx.fillStyle = "#7CE8FF";
          ctx.font = "bold 16px sans-serif";
          ctx.fillText("GEMINI PRO MAX ULTRA FUTURE", 877, 766);
          ctx.fillStyle = "#CBD5E1";
          ctx.font = "bold 14px sans-serif";
          ctx.fillText("एआई सह-निर्माता  ·  डिजिटल मोहर", 877, 793);

          // Bottom Footer Stamp
          ctx.fillStyle = "#94A3B8";
          ctx.font = "bold 14px sans-serif";
          ctx.fillText("डीएसएम प्राइम एक्सचेंज इंडिया  ·  सत्यापित डेल्टा एक्सचेंज इंडिया वॉलेट लेज़र  ·  " + new Date().toLocaleDateString("hi-IN"), 600, 836);

          var a = document.createElement("a");
          a.href = cv.toDataURL("image/png");
          a.download = "DSM_Dharmendra_Singh_Marko_Signed_Card.png";
          a.click();
          if (typeof window.showSmartToast === "function") window.showSmartToast("📥 हस्ताक्षर व मोहर सहित एचडी कार्ड डाउनलोड हुआ!");
        }

        var sIm = new Image();
        sIm.crossOrigin = "anonymous";
        sIm.onload = function() { drawSignaturesAndSave(sIm); };
        sIm.onerror = function() { drawSignaturesAndSave(null); };
        sIm.src = (typeof window.v78GetFounderSignSrc === "function") ? window.v78GetFounderSignSrc() : "./founder_sign.png?v=84";
      }

      var im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = function() { finishCard(im); };
      im.onerror = function() { finishCard(null); };
      im.src = v77GetAvatarSrc();
    };

    // Watch window visibility & device resize cleanly
    window.addEventListener("resize", v77ApplyDeviceLayout);
    window.addEventListener("orientationchange", function() { setTimeout(v77ApplyDeviceLayout, 180); });
    setTimeout(function() {
      v77ApplyDeviceLayout();
      v77PaintExecCard(null);
      // Sync desktop side-by-side split whenever a panel opens/closes
      try {
        var watchIds = ["brokerBackdrop","walletBackdrop","autoTradeBackdrop","optChainBackdrop","calcBackdrop","newsBackdrop","rplBotBackdrop","dsmBankBackdrop","dsmV15HubOverlay"];
        var mo = new MutationObserver(function() { v77SyncDesktopSplit(); });
        watchIds.forEach(function(id) {
          var el = document.getElementById(id);
          if (el) mo.observe(el, { attributes: true, attributeFilter: ["class", "style"] });
        });
      } catch (e) {}
    }, 350);
  })();


