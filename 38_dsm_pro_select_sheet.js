/* DSM PRIME EXCHANGE INDIA v117 — ISOLATED PLUGIN MODULE 38: 38_dsm_pro_select_sheet.js */
/* Universal Deep Black AMOLED & Gold Custom Select Sheet for EVERY <select> across ALL sections of the app:
   - Replaces Chrome's native grey dropdown picker with a sleek, animated, searchable iOS-18 AMOLED sheet
   - 100% scroll-safe on touch devices (opens only on genuine tap < 10px drag)
   - Preserves 100% of existing onchange / addEventListener("change") handlers automatically
   - Adds crisp Hindi usage guides & Free-API / Paid badges for Gemini AI models */
(function() {
  "use strict";
  if (window.__dsmProSelectV117Loaded) return;
  window.__dsmProSelectV117Loaded = true;

  var activeSelect = null;
  var lastTouchOpenTs = 0;
  var touchStartInfo = null;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function injectCss() {
    if (document.getElementById("v117ProSelectCss")) return;
    var st = document.createElement("style");
    st.id = "v117ProSelectCss";
    st.textContent = [
      "select:not([data-native-select='1']){appearance:none !important;-webkit-appearance:none !important;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23FFE047' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E\") !important;background-repeat:no-repeat !important;background-position:right 9px center !important;background-size:13px 13px !important;padding-right:28px !important;cursor:pointer !important;}",
      "#v117SelOverlay{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,0.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:none;align-items:flex-end;justify-content:center;padding:10px 8px calc(10px + var(--sab,0px));box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif;}",
      "#v117SelOverlay.open{display:flex;animation:v117FadeIn 0.16s ease-out;}",
      "@media(min-width:640px){#v117SelOverlay{align-items:center;padding:16px;}}",
      "#v117SelSheet{width:100%;max-width:500px;max-height:78dvh;background:linear-gradient(180deg,#080F1E 0%,#02050B 100%);border:1.5px solid rgba(255,224,71,0.62);border-radius:18px;box-shadow:0 22px 60px rgba(0,0,0,0.96),0 0 0 1px rgba(0,255,170,0.12) inset;display:flex;flex-direction:column;overflow:hidden;color:#F8FAFC;animation:v117SlideUp 0.19s cubic-bezier(0.22,1,0.36,1);}",
      "@keyframes v117FadeIn{from{opacity:0;}to{opacity:1;}}",
      "@keyframes v117SlideUp{from{transform:translateY(26px) scale(0.98);opacity:0.4;}to{transform:translateY(0) scale(1);opacity:1;}}",
      ".v117-grab{width:38px;height:4px;border-radius:99px;background:rgba(255,224,71,0.42);margin:7px auto 2px;flex-shrink:0;}",
      ".v117-hd{display:flex;align-items:center;justify-content:space-between;padding:8px 13px 9px;border-bottom:1px solid rgba(30,41,59,0.92);gap:8px;flex-shrink:0;}",
      ".v117-title{font-size:12.5px;font-weight:900;color:#FFE047;letter-spacing:0.1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".v117-cnt{font-size:9px;font-weight:900;padding:2px 7px;border-radius:99px;background:rgba(0,255,170,0.14);color:#00FFAA;border:1px solid rgba(0,255,170,0.38);flex-shrink:0;}",
      ".v117-x{width:30px;height:30px;border-radius:10px;border:1px solid #334155;background:#0B1324;color:#F8FAFC;font-size:13px;font-weight:900;cursor:pointer;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;}",
      ".v117-x:active{transform:scale(0.92);background:#1E293B;}",
      ".v117-srch-wrap{padding:8px 11px 4px;flex-shrink:0;}",
      ".v117-srch{width:100%;box-sizing:border-box;height:35px;border-radius:10px;border:1px solid #2A3852;background:#02060E;color:#FFF;font-size:11.5px;font-weight:700;padding:0 11px;outline:none;}",
      ".v117-srch:focus{border-color:#00FFAA;box-shadow:0 0 0 2px rgba(0,255,170,0.16);}",
      ".v117-list{flex:1;overflow-y:auto;padding:7px 10px 12px;display:flex;flex-direction:column;gap:5px;-webkit-overflow-scrolling:touch;}",
      ".v117-opt{width:100%;text-align:left;border:1px solid #172235;background:rgba(10,17,32,0.88);border-radius:11px;padding:9px 11px;display:flex;align-items:center;justify-content:space-between;gap:9px;cursor:pointer;color:#F1F5F9;box-sizing:border-box;transition:background 0.12s ease,border-color 0.12s ease,transform 0.1s ease;}",
      ".v117-opt:active{transform:scale(0.985);background:#121E36;}",
      ".v117-opt.selected{background:linear-gradient(90deg,rgba(0,255,170,0.14),rgba(255,224,71,0.08));border-color:#00FFAA;box-shadow:0 0 12px rgba(0,255,170,0.16);}",
      ".v117-opt.disabled{opacity:0.42;pointer-events:none;}",
      ".v117-opt-main{flex:1;min-width:0;}",
      ".v117-opt-txt{font-size:11.3px;font-weight:800;color:#F8FAFC;line-height:1.3;word-break:break-word;}",
      ".v117-opt.selected .v117-opt-txt{color:#00FFAA;}",
      ".v117-opt-sub{font-size:9px;font-weight:700;color:#94A3B8;margin-top:3px;line-height:1.35;display:flex;align-items:center;gap:5px;flex-wrap:wrap;}",
      ".v117-tag{font-size:8px;font-weight:900;padding:1.5px 6px;border-radius:99px;white-space:nowrap;}",
      ".v117-tag.free{background:rgba(0,255,170,0.16);color:#00FFAA;border:1px solid rgba(0,255,170,0.45);}",
      ".v117-tag.paid{background:rgba(255,224,71,0.14);color:#FFE047;border:1px solid rgba(255,224,71,0.45);}",
      ".v117-tag.warn{background:rgba(255,77,106,0.16);color:#FF7A90;border:1px solid rgba(255,77,106,0.45);}",
      ".v117-chk{width:22px;height:22px;border-radius:99px;border:1.5px solid #334155;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;font-size:11px;font-weight:900;color:transparent;}",
      ".v117-opt.selected .v117-chk{background:#00FFAA;border-color:#00FFAA;color:#000;}",
      ".v117-empty{text-align:center;color:#94A3B8;font-size:10.5px;padding:18px 8px;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function getModelMeta(val) {
    var s = String(val || "").toLowerCase();
    if (!s) return null;
    if (s.indexOf("image") !== -1 || s.indexOf("banana") !== -1) {
      return { tag: "तस्वीर मॉडल", cls: "warn", sub: "कोडिंग के लिए नहीं — केवल तस्वीर बनाने हेतु" };
    }
    if (s.indexOf("transcribe") !== -1) {
      return { tag: "आवाज़ से पाठ", cls: "warn", sub: "कोडिंग के लिए नहीं — केवल ऑडियो लिखने हेतु" };
    }
    if (s.indexOf("tts") !== -1) {
      return { tag: "बोलने का मॉडल", cls: "warn", sub: "कोडिंग के लिए नहीं — केवल पाठ सुनाने हेतु" };
    }
    if (s.indexOf("4-hydrogen") !== -1) {
      return { tag: "मुफ़्त एपीआई श्रेष्ठ", cls: "free", sub: "गूगल एआई स्टूडियो मुफ़्त कुंजी पर तेज़ व सटीक कोडिंग" };
    }
    if (s.indexOf("4-helium") !== -1) {
      return { tag: "मुफ़्त · सबसे तेज़", cls: "free", sub: "छोटे व तुरंत बदलावों के लिए सबसे तेज़ मॉडल" };
    }
    if (s.indexOf("4-argon") !== -1) {
      return { tag: "मुफ़्त · संतुलित", cls: "free", sub: "सामान्य कोडिंग व रोज़ के बदलावों के लिए" };
    }
    if (s.indexOf("3.8-flash") !== -1 || s.indexOf("3.7-flash") !== -1 || s.indexOf("3.6-flash") !== -1 || s.indexOf("3.5-flash") !== -1 || s.indexOf("3-flash") !== -1) {
      return { tag: "मुफ़्त · फ्लैश", cls: "free", sub: "मुफ़्त एपीआई पर तेज़ कोडिंग और कम सीमा खर्च" };
    }
    if (s.indexOf("4-neon") !== -1) {
      return { tag: "बिलिंग ज़रूरी", cls: "paid", sub: "बारीक विश्लेषण · मुफ़्त एपीआई कुंजी पर सीमा 0 हो सकती है" };
    }
    if (s.indexOf("4-carbon") !== -1) {
      return { tag: "बिलिंग ज़रूरी", cls: "paid", sub: "कठिन कोडिंग · मुफ़्त एपीआई कुंजी पर सीमा 0 हो सकती है" };
    }
    if (s.indexOf("pro") !== -1) {
      return { tag: "प्रो · गहरी सोच", cls: "paid", sub: "बड़ी कोडिंग · मुफ़्त एपीआई स्तर पर सीमा सीमित या 0" };
    }
    if (s.indexOf("flash") !== -1) {
      return { tag: "फ्लैश मॉडल", cls: "free", sub: "तेज़ उत्तर व हल्के बदलावों के लिए" };
    }
    return null;
  }

  function detectTitle(sel) {
    var explicit = sel.getAttribute("data-sheet-title") || sel.getAttribute("aria-label") || sel.getAttribute("title");
    if (explicit) return explicit;
    if (sel.id === "v113ModelSel") return "जेमिनी एआई मॉडल चुनें";
    if (sel.id === "v113TargetSel") return "बदलने के लिए फाइल चुनें";
    var prev = sel.previousElementSibling;
    if (prev && prev.textContent) {
      var t = prev.textContent.trim().replace(/\s+/g, " ");
      if (t && t.length <= 42) return t;
    }
    var lbl = sel.id ? document.querySelector('label[for="' + sel.id.replace(/"/g, "") + '"]') : null;
    if (lbl && lbl.textContent) return lbl.textContent.trim().slice(0, 42);
    return "विकल्प चुनें";
  }

  function ensureOverlay() {
    injectCss();
    var ov = document.getElementById("v117SelOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "v117SelOverlay";
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-modal", "true");
      ov.innerHTML =
        '<div id="v117SelSheet">' +
          '<div class="v117-grab"></div>' +
          '<div class="v117-hd">' +
            '<div id="v117SelTitle" class="v117-title">विकल्प चुनें</div>' +
            '<span id="v117SelCnt" class="v117-cnt">0</span>' +
            '<button type="button" id="v117SelCloseBtn" class="v117-x" aria-label="बंद करें">✕</button>' +
          '</div>' +
          '<div id="v117SelSrchWrap" class="v117-srch-wrap" style="display:none;">' +
            '<input id="v117SelSrch" class="v117-srch" type="search" autocomplete="off" placeholder="खोजें..." />' +
          '</div>' +
          '<div id="v117SelList" class="v117-list"></div>' +
        '</div>';
      document.body.appendChild(ov);

      ov.addEventListener("click", function(ev) {
        if (ev.target === ov) closeSheet();
      });
      var cb = document.getElementById("v117SelCloseBtn");
      if (cb) cb.addEventListener("click", function(ev) { ev.stopPropagation(); closeSheet(); });
      var sr = document.getElementById("v117SelSrch");
      if (sr) sr.addEventListener("input", function() { renderOptions(sr.value || ""); });
    }
    return ov;
  }

  function renderOptions(filterTxt) {
    var listEl = document.getElementById("v117SelList");
    if (!listEl || !activeSelect) return;
    var q = String(filterTxt || "").trim().toLowerCase();
    var opts = activeSelect.options || [];
    var isModelSel = (activeSelect.id === "v113ModelSel");
    var html = [];
    var shown = 0;

    for (var i = 0; i < opts.length; i++) {
      var o = opts[i];
      var txt = String(o.textContent || o.label || o.value || "").trim();
      var val = String(o.value || "");
      var meta = isModelSel ? getModelMeta(val + " " + txt) : null;
      if (q) {
        var hay = (txt + " " + val + " " + (meta ? (meta.tag + " " + meta.sub) : "")).toLowerCase();
        if (hay.indexOf(q) === -1) continue;
      }
      shown++;
      var isSel = (i === activeSelect.selectedIndex);
      var subHtml = meta
        ? '<div class="v117-opt-sub"><span class="v117-tag ' + meta.cls + '">' + esc(meta.tag) + '</span><span>' + esc(meta.sub) + '</span></div>'
        : "";
      html.push(
        '<button type="button" class="v117-opt' + (isSel ? ' selected' : '') + (o.disabled ? ' disabled' : '') + '" data-opt-idx="' + i + '">' +
          '<div class="v117-opt-main">' +
            '<div class="v117-opt-txt">' + esc(txt) + '</div>' +
            subHtml +
          '</div>' +
          '<span class="v117-chk">' + (isSel ? '✓' : '') + '</span>' +
        '</button>'
      );
    }

    listEl.innerHTML = shown ? html.join("") : '<div class="v117-empty">कोई मेल खाता विकल्प नहीं मिला</div>';

    var btns = listEl.querySelectorAll(".v117-opt");
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener("click", function(ev) {
        ev.stopPropagation();
        var idx = Number(this.getAttribute("data-opt-idx"));
        pickIndex(idx);
      });
    }

    if (!q) {
      var activeBtn = listEl.querySelector(".v117-opt.selected");
      if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
        setTimeout(function() { try { activeBtn.scrollIntoView({ block: "center" }); } catch (e) {} }, 35);
      }
    }
  }

  function pickIndex(idx) {
    var sel = activeSelect;
    if (!sel || !sel.options || idx < 0 || idx >= sel.options.length) {
      closeSheet();
      return;
    }
    var changed = (sel.selectedIndex !== idx);
    sel.selectedIndex = idx;
    sel.value = sel.options[idx].value;
    closeSheet();
    if (changed) {
      try { sel.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
      try { sel.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
    }
  }

  function openSheetFor(sel) {
    if (!sel || sel.disabled || sel.multiple || (sel.size && sel.size > 1)) return;
    if (sel.getAttribute("data-native-select") === "1") return;
    activeSelect = sel;
    try { sel.blur(); } catch (e) {}

    var ov = ensureOverlay();
    var titleEl = document.getElementById("v117SelTitle");
    var cntEl = document.getElementById("v117SelCnt");
    var srchWrap = document.getElementById("v117SelSrchWrap");
    var srchInp = document.getElementById("v117SelSrch");

    var total = sel.options ? sel.options.length : 0;
    if (titleEl) titleEl.textContent = detectTitle(sel);
    if (cntEl) cntEl.textContent = String(total);
    if (srchWrap) srchWrap.style.display = (total >= 7) ? "block" : "none";
    if (srchInp) srchInp.value = "";

    renderOptions("");
    ov.classList.add("open");
  }

  function closeSheet() {
    var ov = document.getElementById("v117SelOverlay");
    if (ov) ov.classList.remove("open");
    activeSelect = null;
  }

  function findTargetSelect(ev) {
    var t = ev && ev.target;
    if (!t || !t.closest) return null;
    var sel = t.closest("select");
    if (!sel || sel.disabled || sel.multiple || sel.getAttribute("data-native-select") === "1") return null;
    return sel;
  }

  /* Scroll-safe mobile touch intercept (prevents Chrome grey native select without ever blocking scroll!) */
  document.addEventListener("touchstart", function(ev) {
    var sel = findTargetSelect(ev);
    if (!sel || !ev.touches || !ev.touches.length) { touchStartInfo = null; return; }
    touchStartInfo = { sel: sel, x: ev.touches[0].clientX, y: ev.touches[0].clientY, ts: Date.now() };
  }, { capture: true, passive: true });

  document.addEventListener("touchend", function(ev) {
    if (!touchStartInfo) return;
    var info = touchStartInfo;
    touchStartInfo = null;
    var ch = ev.changedTouches && ev.changedTouches[0];
    if (!ch) return;
    var dx = Math.abs(ch.clientX - info.x);
    var dy = Math.abs(ch.clientY - info.y);
    if (dx < 10 && dy < 10 && (Date.now() - info.ts) < 600) {
      ev.preventDefault();
      ev.stopPropagation();
      lastTouchOpenTs = Date.now();
      openSheetFor(info.sel);
    }
  }, { capture: true, passive: false });

  /* Desktop mouse / keyboard fallback */
  document.addEventListener("mousedown", function(ev) {
    var sel = findTargetSelect(ev);
    if (!sel) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (Date.now() - lastTouchOpenTs < 450) return;
    openSheetFor(sel);
  }, true);

  document.addEventListener("click", function(ev) {
    var sel = findTargetSelect(ev);
    if (!sel) return;
    ev.preventDefault();
    ev.stopPropagation();
  }, true);

  document.addEventListener("keydown", function(ev) {
    if (ev.key === "Escape" && activeSelect) {
      ev.preventDefault();
      closeSheet();
      return;
    }
    var sel = findTargetSelect(ev);
    if (sel && (ev.key === "Enter" || ev.key === " " || ev.key === "ArrowDown")) {
      ev.preventDefault();
      openSheetFor(sel);
    }
  }, true);

  window.v117OpenProSelect = openSheetFor;
  window.v117CloseProSelect = closeSheet;
  injectCss();
})();
