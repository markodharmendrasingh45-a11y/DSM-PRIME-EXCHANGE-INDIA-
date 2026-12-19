/* DSM PRIME EXCHANGE INDIA v133 — ISOLATED PLUGIN MODULE 41: 41_dsm_pro_hybrid_notepad.js */
/* Professional Hybrid Bug-Report & Chart Notepad + 1-Click Zip-to-GitHub Auto-Uploader:
   - Opens via Left Patti icon (1-tap) OR Top-Right Subtle Double-Tap Zone (double-tap only!)
   - Voice Dictation (hi-IN) + Typing + Quick Issue Tags
   - 1-Click Live Chart Screenshot Capture + Clipboard Paste + Gallery Screenshot Attach
   - Auto-Formatted Copy Box (Version, Live Symbol/Price/TF, Error Doctor Logs, Notes) + 1-Click Copy & Share
   - Built-in 1-Click Zip-to-GitHub Uploader via Mumbai VPS (no manual mobile unzip/upload ever again!) */
(function() {
  "use strict";
  if (window.__dsmV132NotepadLoaded) return;
  window.__dsmV132NotepadLoaded = true;

  var LS_NOTES_KEY = "dsm_v132_hybrid_notes_v1";
  var LS_PREF_KEY = "dsm_v132_notepad_pref_v1";

  var npState = {
    open: false,
    tab: "pad", /* 'pad' | 'upload' | 'history' */
    noteText: "",
    screenshots: [], /* [{ id, dataUrl, label, ts }] */
    listening: false,
    speechRec: null,
    rightDblEnabled: true,
    geminiChatUrl: "https://gemini.google.com/app",
    savedNotes: [],
    ghStatus: { gh_token_saved: false, gh_token_mask: "", github_repo: "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-", github_branch: "main" },
    uploadingZip: false,
    uploadMsg: "",
    selectedZipName: "",
    selectedZipB64: ""
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function toast(msg) {
    if (typeof window.showSmartToast === "function") window.showSmartToast(msg);
  }

  function loadLocalData() {
    try {
      var rawN = (window.__dsmLS ? window.__dsmLS.getItem(LS_NOTES_KEY) : localStorage.getItem(LS_NOTES_KEY)) || "[]";
      var arr = JSON.parse(rawN);
      if (Array.isArray(arr)) npState.savedNotes = arr.slice(0, 30);
    } catch (e) {}
    try {
      var rawP = (window.__dsmLS ? window.__dsmLS.getItem(LS_PREF_KEY) : localStorage.getItem(LS_PREF_KEY)) || "{}";
      var po = JSON.parse(rawP);
      if (po && typeof po.rightDblEnabled === "boolean") npState.rightDblEnabled = po.rightDblEnabled;
      if (po && typeof po.draft === "string") npState.noteText = po.draft;
      if (po && typeof po.geminiChatUrl === "string" && po.geminiChatUrl.trim()) npState.geminiChatUrl = po.geminiChatUrl.trim();
    } catch (e) {}
  }

  function saveLocalData() {
    try {
      var s1 = JSON.stringify(npState.savedNotes.slice(0, 30));
      var s2 = JSON.stringify({ rightDblEnabled: !!npState.rightDblEnabled, draft: String(npState.noteText || ""), geminiChatUrl: String(npState.geminiChatUrl || "") });
      if (window.__dsmLS) {
        window.__dsmLS.setItem(LS_NOTES_KEY, s1);
        window.__dsmLS.setItem(LS_PREF_KEY, s2);
      } else {
        localStorage.setItem(LS_NOTES_KEY, s1);
        localStorage.setItem(LS_PREF_KEY, s2);
      }
    } catch (e) {}
  }

  function vpsApi(path, method, bodyObj, timeoutMs) {
    var base = (typeof brokerState !== "undefined" && brokerState && brokerState.url) ? String(brokerState.url).trim().replace(/\/+$/, "") : "";
    if (!base) return Promise.resolve({ ok: false, error: "पहले डेल्टा पैनल में मुंबई वीपीएस लिंक जोड़ें" });
    var hdrs = {
      "Content-Type": "application/json",
      "X-Bridge-Token": (typeof brokerState !== "undefined" && brokerState && brokerState.token) ? String(brokerState.token) : "DSM2026"
    };
    var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var tid = ctrl ? setTimeout(function() { try { ctrl.abort(); } catch (e) {} }, timeoutMs || 35000) : null;
    var opts = { method: method || "GET", headers: hdrs, cache: "no-store" };
    if (ctrl) opts.signal = ctrl.signal;
    if (bodyObj && (method || "GET").toUpperCase() === "POST") opts.body = JSON.stringify(bodyObj);
    return fetch(base + path, opts).then(function(r) {
      if (tid) clearTimeout(tid);
      return r.json().catch(function() { return { ok: false, error: "सर्वर उत्तर त्रुटि (HTTP " + r.status + ")" }; });
    }).catch(function(e) {
      if (tid) clearTimeout(tid);
      return { ok: false, error: "मुंबई वीपीएस से संपर्क नहीं हुआ — इंटरनेट जाँचें" };
    });
  }

  function collectLiveContext() {
    var symEl = document.getElementById("hudSymName");
    var pxEl = document.getElementById("hudLivePx");
    var tfEl = document.getElementById("tfMiniLbl");
    var stEl = document.getElementById("hudStIndChip");
    var sym = symEl ? String(symEl.textContent || "").trim() : "ETHUSD";
    var px = pxEl ? String(pxEl.textContent || "").trim() : "--";
    var tf = tfEl ? String(tfEl.textContent || "").trim() : "10m";
    var stTxt = stEl ? String(stEl.textContent || "").trim() : "";
    var orient = (window.innerWidth > window.innerHeight) ? "आड़ा (लैंडस्केप)" : "खड़ा (पोर्ट्रेट)";
    var errs = (Array.isArray(window.__dsmErrors) && window.__dsmErrors.length)
      ? window.__dsmErrors.slice(-3).map(function(e, i) { return (i + 1) + ". " + String((e && (e.msg || e.message)) || e).slice(0, 120); })
      : [];
    var istNow = new Date().toLocaleString("hi-IN", { timeZone: "Asia/Kolkata", hour12: true });
    return { sym: sym, px: px, tf: tf, stTxt: stTxt, orient: orient, errs: errs, istNow: istNow };
  }

  function buildFormattedCopyReport() {
    var ctx = collectLiveContext();
    var lines = [];
    lines.push("📋 डीएसएम प्राइम रिपोर्ट (संस्करण 133)");
    lines.push("समय: " + ctx.istNow + " | चार्ट: " + ctx.sym + " (" + ctx.tf + ") | भाव: " + ctx.px);
    if (ctx.stTxt) lines.push("सुपरट्रेंड: " + ctx.stTxt + " | स्क्रीन: " + ctx.orient);
    if (ctx.errs.length) {
      lines.push("");
      lines.push("⚠ पकड़ी गई तकनीकी त्रुटियाँ:");
      for (var ei = 0; ei < ctx.errs.length; ei++) lines.push("  " + ctx.errs[ei]);
    }
    lines.push("");
    lines.push("📝 समस्या व बदलाव आदेश:");
    var bodyTxt = String(npState.noteText || "").trim();
    lines.push(bodyTxt || "(ऊपर बोलकर या लिखकर अपनी समस्या दर्ज करें)");
    if (npState.screenshots.length) {
      lines.push("");
      lines.push("📸 संलग्न स्क्रीनशॉट: " + npState.screenshots.length + " (कृपया साथ भेजें)");
    }
    return lines.join("\n");
  }

  function syncCopyBoxLive() {
    var box = document.getElementById("v132CopyPreviewBox");
    if (box) box.textContent = buildFormattedCopyReport();
  }

  /* ================= 1-CLICK LIVE CHART SCREENSHOT CAPTURE ================= */
  function captureLiveChartScreenshot() {
    try {
      var w = window.innerWidth || (document.documentElement ? document.documentElement.clientWidth : 720) || 720;
      var h = window.innerHeight || (document.documentElement ? document.documentElement.clientHeight : 400) || 400;
      var scale = Math.min(2, window.devicePixelRatio || 1.5);
      var out = document.createElement("canvas");
      out.width = Math.round(w * scale);
      out.height = Math.round(h * scale);
      var c2 = out.getContext("2d");
      c2.scale(scale, scale);
      c2.fillStyle = "#000000";
      c2.fillRect(0, 0, w, h);

      /* Composite ALL visible chart & drawing canvases across BOTH main #stage AND #extraPanesLayer (full split screen!) */
      var roots = [document.getElementById("stage"), document.getElementById("extraPanesLayer")];
      var drawn = 0;
      for (var ri = 0; ri < roots.length; ri++) {
        var rootEl = roots[ri];
        if (!rootEl) continue;
        var stStyle = getComputedStyle(rootEl);
        if (stStyle && (stStyle.display === "none" || stStyle.visibility === "hidden")) continue;
        var canvases = rootEl.querySelectorAll("canvas");
        for (var i = 0; i < canvases.length; i++) {
          var cv = canvases[i];
          if (!cv || cv.width < 10 || cv.height < 10) continue;
          var r = cv.getBoundingClientRect();
          if (r.width < 10 || r.height < 10) continue;
          try {
            c2.drawImage(cv, r.left, r.top, r.width, r.height);
            drawn++;
          } catch (eDraw) {}
        }
      }

      /* Draw crisp subtle divider outline around split panes if split screen is active */
      var stgEl = document.getElementById("stage");
      var isSplit = !!(stgEl && stgEl.classList.contains("multi-active"));
      if (isSplit) {
        var sr = stgEl.getBoundingClientRect();
        c2.strokeStyle = "#475569";
        c2.lineWidth = 1.5;
        c2.strokeRect(sr.left, sr.top, sr.width, sr.height);
        var epCards = document.querySelectorAll("#extraPanesLayer .mc-pane");
        for (var k = 0; k < epCards.length; k++) {
          var er = epCards[k].getBoundingClientRect();
          if (er.width > 20 && er.height > 20) c2.strokeRect(er.left, er.top, er.width, er.height);
        }
      }

      /* Stamp crisp live info header bar at top-left */
      var ctx = collectLiveContext();
      c2.fillStyle = "rgba(4, 8, 18, 0.90)";
      c2.fillRect(8, 8, Math.min(w - 16, 460), 42);
      c2.strokeStyle = "#FFE047";
      c2.lineWidth = 1.2;
      c2.strokeRect(8, 8, Math.min(w - 16, 460), 42);
      c2.fillStyle = "#FFE047";
      c2.font = "bold 12px system-ui, sans-serif";
      c2.fillText("DSM PRIME v133" + (isSplit ? " (स्प्लिट)" : "") + " · " + ctx.sym + " (" + ctx.tf + ") · भाव: " + ctx.px, 16, 25);
      c2.fillStyle = "#00FFAA";
      c2.font = "bold 10.5px system-ui, sans-serif";
      c2.fillText(ctx.istNow + (ctx.stTxt ? (" · " + ctx.stTxt) : ""), 16, 42);

      var dataUrl = out.toDataURL("image/png");
      if (npState.screenshots.length >= 4) npState.screenshots.shift();
      npState.screenshots.push({
        id: "SC_" + Date.now(),
        dataUrl: dataUrl,
        label: (isSplit ? "पूरा स्प्लिट चार्ट (" : "लाइव चार्ट (") + ctx.sym + " · " + ctx.px + ")",
        ts: ctx.istNow
      });
      toast(drawn > 0 ? "📸 पूरा लाइव चार्ट स्क्रीनशॉट नोटपैड में जुड़ गया!" : "📸 स्क्रीन स्नैपशॉट जुड़ गया!");
      renderNotepad();
    } catch (e) {
      toast("⚠ चार्ट स्नैपशॉट नहीं बन सका — गैलरी से स्क्रीनशॉट जोड़ें");
    }
  }

  function addImageFileToNotepad(file, labelPrefix) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() {
        var maxS = 1280;
        var w = img.width, h = img.height;
        if (w > maxS || h > maxS) {
          var rt = Math.min(maxS / w, maxS / h);
          w = Math.round(w * rt); h = Math.round(h * rt);
        }
        var cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        var url = cv.toDataURL("image/jpeg", 0.84);
        if (npState.screenshots.length >= 4) npState.screenshots.shift();
        npState.screenshots.push({
          id: "IMG_" + Date.now() + "_" + Math.floor(Math.random() * 99),
          dataUrl: url,
          label: labelPrefix || "स्क्रीनशॉट",
          ts: new Date().toLocaleTimeString("hi-IN")
        });
        renderNotepad();
        toast("🖼️ स्क्रीनशॉट नोटपैड में जुड़ गया!");
      };
      img.onerror = function() { toast("⚠ यह तस्वीर प्रारूप समर्थित नहीं है"); };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  /* ================= CSS & DOM SETUP ================= */
  function injectCss() {
    if (document.getElementById("v132NotepadCss")) return;
    var st = document.createElement("style");
    st.id = "v132NotepadCss";
    st.textContent = [
      /* Subtle Top-Right Double-Tap Trigger (NEVER blocks price scale or single tap!) */
      "#v132RightDblBtn{position:fixed;top:calc(var(--sat,0px) + 5px);right:calc(var(--sar,0px) + 6px);width:28px;height:28px;border-radius:9px;border:1px solid rgba(255,224,71,0.38);background:rgba(4,8,16,0.58);color:#FFE047;font-size:13px;display:flex;align-items:center;justify-content:center;z-index:118;cursor:pointer;opacity:0.72;transition:opacity 0.15s ease,transform 0.12s ease;backdrop-filter:blur(4px);}",
      "#v132RightDblBtn:active{opacity:1;transform:scale(0.92);}",
      "#v132RightDblBtn.off{display:none !important;}",

      /* Hybrid Notepad Slide-In Panel */
      "#v132NpBackdrop{display:none;position:fixed;inset:0;z-index:136;pointer-events:none;}",
      "#v132NpBackdrop.open{display:block;}",
      "#v132NpPanel{position:fixed;top:calc(var(--sat,0px) + 6px);right:calc(var(--sar,0px) + 6px);width:min(430px,calc(100vw - var(--patti-w,46px) - 14px));height:min(680px,calc(var(--dsm-lock-h,100svh) - 12px - var(--sat,0px) - var(--sab,0px)));max-height:calc(var(--dsm-lock-h,100svh) - 12px);background:rgba(4,7,14,0.985);border:1.5px solid #FFE047;border-radius:15px;display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;box-shadow:0 18px 50px rgba(0,0,0,0.96);color:#F8FAFC;font-family:system-ui,-apple-system,sans-serif;}",
      "@media(max-width:520px){#v132NpPanel{left:calc(var(--patti-w,46px) + 4px);right:4px;width:auto;}}",
      ".v132-hd{display:flex;align-items:center;justify-content:space-between;padding:9px 10px;background:#080D1A;border-bottom:1px solid #1E293B;flex-shrink:0;gap:6px;}",
      ".v132-hd-t{font-size:12px;font-weight:900;color:#FFE047;display:flex;align-items:center;gap:6px;}",
      ".v132-bdg{font-size:8.3px;font-weight:900;padding:1.5px 6px;border-radius:99px;background:rgba(0,255,170,0.16);color:#00FFAA;border:1px solid rgba(0,255,170,0.45);}",
      ".v132-x{width:28px;height:28px;border-radius:8px;border:1px solid #334155;background:#0D1526;color:#FFF;font-size:13px;font-weight:900;cursor:pointer;}",
      ".v132-tabs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;padding:6px 9px;background:#060B15;border-bottom:1px solid #1E293B;flex-shrink:0;}",
      ".v132-tab{height:30px;border-radius:8px;border:1px solid #263449;background:#030712;color:#94A3B8;font-size:9.5px;font-weight:900;cursor:pointer;}",
      ".v132-tab.on{border-color:#FFE047;background:rgba(255,224,71,0.16);color:#FFE047;}",
      ".v132-body{flex:1;overflow-y:auto;padding:9px;display:flex;flex-direction:column;gap:8px;-webkit-overflow-scrolling:touch;}",
      ".v132-card{background:#060B15;border:1px solid #1E293B;border-radius:11px;padding:9px;display:flex;flex-direction:column;gap:6px;}",
      ".v132-card.gold{border-color:rgba(255,224,71,0.55);}",
      ".v132-card.grn{border-color:rgba(0,255,170,0.52);}",
      ".v132-card.cyn{border-color:rgba(0,229,255,0.5);}",
      ".v132-row{display:flex;align-items:center;justify-content:space-between;gap:6px;}",
      ".v132-sub{font-size:8.8px;color:#94A3B8;line-height:1.4;}",
      ".v132-ta{width:100%;min-height:92px;max-height:170px;box-sizing:border-box;background:#02050C;border:1px solid #334155;border-radius:9px;color:#F8FAFC;font-size:12.5px;line-height:1.45;padding:8px 9px;outline:none;resize:vertical;font-family:inherit;}",
      ".v132-ta:focus{border-color:#FFE047;}",
      ".v132-g2{display:grid;grid-template-columns:1fr 1fr;gap:5px;}",
      ".v132-g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;}",
      ".v132-btn{height:32px;border-radius:9px;border:1px solid #334155;background:#0A1222;color:#F8FAFC;font-size:9.6px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:0 8px;}",
      ".v132-btn.grn{border-color:#00FFAA;background:rgba(0,255,170,0.16);color:#00FFAA;}",
      ".v132-btn.gld{border-color:#FFE047;background:rgba(255,224,71,0.16);color:#FFE047;}",
      ".v132-btn.cyn{border-color:#00E5FF;background:rgba(0,229,255,0.14);color:#7CE8FF;}",
      ".v132-btn.red{border-color:#FF4D6A;background:rgba(255,77,106,0.18);color:#FF7A90;}",
      ".v132-btn.solid{background:linear-gradient(90deg,#00FFAA,#FFE047);color:#000000;border:none;height:38px;font-size:11.5px;}",
      ".v132-btn.rec{border-color:#FF3355;background:rgba(255,51,85,0.28);color:#FF8599;animation:v132Pulse 1s infinite;}",
      "@keyframes v132Pulse{0%,100%{transform:scale(1);}50%{transform:scale(1.03);}}",
      ".v132-chips{display:flex;flex-wrap:wrap;gap:4px;}",
      ".v132-chip{height:24px;padding:0 7px;border-radius:99px;border:1px solid #263449;background:#030712;color:#CBD5E1;font-size:8.4px;font-weight:800;cursor:pointer;}",
      ".v132-chip:active{border-color:#FFE047;color:#FFE047;}",
      ".v132-sc-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;}",
      ".v132-sc-card{position:relative;border-radius:9px;overflow:hidden;border:1px solid #334155;background:#02050C;}",
      ".v132-sc-card img{width:100%;height:86px;object-fit:cover;display:block;}",
      ".v132-sc-bar{display:flex;justify-content:space-between;align-items:center;padding:3px 5px;background:rgba(2,5,12,0.92);font-size:7.8px;color:#CBD5E1;}",
      ".v132-copybox{background:#02050C;border:1px solid rgba(0,255,170,0.45);border-radius:9px;padding:8px 9px;font-size:10.5px;line-height:1.45;color:#A7F3D0;white-space:pre-wrap;word-break:break-word;max-height:155px;overflow-y:auto;user-select:text;-webkit-user-select:text;}",
      ".v132-inp{width:100%;height:32px;box-sizing:border-box;background:#02050C;border:1px solid #334155;border-radius:8px;color:#FFF;font-size:10.5px;padding:0 9px;outline:none;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function ensureRightDblTapButton() {
    injectCss();
    var rb = document.getElementById("v132RightDblBtn");
    if (!rb) {
      rb = document.createElement("button");
      rb.id = "v132RightDblBtn";
      rb.type = "button";
      rb.title = "डबल-टैप करें: प्रोफेशनल हाइब्रिड नोटपैड खोलें";
      rb.setAttribute("aria-label", "डबल-टैप नोटपैड");
      rb.textContent = "📝";
      var lastTapTs = 0;
      rb.addEventListener("click", function(ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        var now = Date.now();
        if (now - lastTapTs <= 420) {
          lastTapTs = 0;
          window.openV132Notepad("pad", ev);
        } else {
          lastTapTs = now;
          toast("📝 नोटपैड खोलने के लिए 2 बार जल्दी टैप (डबल-टैप) करें");
        }
      });
      document.body.appendChild(rb);
    }
    rb.classList.toggle("off", !npState.rightDblEnabled);
  }

  function ensureModalDom() {
    injectCss();
    var bd = document.getElementById("v132NpBackdrop");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "v132NpBackdrop";
      bd.innerHTML =
        '<div id="v132NpPanel" role="dialog" aria-label="डीएसएम हाइब्रिड नोटपैड">' +
          '<div class="v132-hd">' +
            '<div class="v132-hd-t"><span>📝 हाइब्रिड नोटपैड व अपलोडर</span><span class="v132-bdg">संस्करण 133</span></div>' +
            '<button type="button" class="v132-x" onclick="closeV132Notepad(event)" title="बंद करें">✕</button>' +
          '</div>' +
          '<div class="v132-tabs">' +
            '<button type="button" id="v132Tab_pad" class="v132-tab on" onclick="v132SetTab(\'pad\',event)">📝 नोट व कॉपी</button>' +
            '<button type="button" id="v132Tab_upload" class="v132-tab" onclick="v132SetTab(\'upload\',event)">🚀 1-क्लिक गिटहब</button>' +
            '<button type="button" id="v132Tab_history" class="v132-tab" onclick="v132SetTab(\'history\',event)">📚 इतिहास</button>' +
          '</div>' +
          '<div id="v132NpBody" class="v132-body"></div>' +
        '</div>';
      document.body.appendChild(bd);
    }
    return bd;
  }

  function renderNotepad() {
    ensureRightDblTapButton();
    var body = document.getElementById("v132NpBody");
    if (!body) return;
    ["pad", "upload", "history"].forEach(function(t) {
      var el = document.getElementById("v132Tab_" + t);
      if (el) el.classList.toggle("on", npState.tab === t);
    });

    var html = "";

    if (npState.tab === "pad") {
      var quickTags = ["चार्ट त्रुटि:", "आवाज़ समस्या:", "बटन/डिज़ाइन:", "ऑप्शन/फ्यूचर्स:", "नया फीचर:"];
      var scHtml = npState.screenshots.length
        ? '<div class="v132-sc-grid">' + npState.screenshots.map(function(s, idx) {
            return '<div class="v132-sc-card">'
              + '<img src="' + esc(s.dataUrl) + '" alt="स्क्रीनशॉट" />'
              + '<div class="v132-sc-bar"><span>' + esc(s.label) + '</span>'
              + '<span style="display:flex;gap:4px;">'
              + '<button type="button" style="color:#00FFAA;font-weight:900;font-size:10px;" onclick="v132DownloadShot(' + idx + ',event)" title="डाउनलोड">⬇</button>'
              + '<button type="button" style="color:#FF6B85;font-weight:900;font-size:10px;" onclick="v132RemoveShot(' + idx + ',event)" title="हटाएँ">✕</button>'
              + '</span></div>'
              + '</div>';
          }).join("") + '</div>'
        : '<div class="v132-sub">अभी कोई स्क्रीनशॉट नहीं जुड़ा है — ऊपर "📸 लाइव चार्ट पकड़ें" दबाएँ या फोन स्क्रीनशॉट खींचकर "📋 पेस्ट" / "🖼️ गैलरी" से तुरंत जोड़ें।</div>';

      html += '<input id="v132ImgPickInp" type="file" accept="image/*" multiple style="display:none;" onchange="v132OnGalleryPick(this)" />';

      /* 1. Voice + Typing Input Card */
      html += '<div class="v132-card gold">'
        + '<div class="v132-row"><strong style="font-size:10.8px;color:#FFE047;">🎤 बोलकर या लिखकर समस्या दर्ज करें</strong>'
        + '<button type="button" class="v132-btn ' + (npState.listening ? 'rec' : 'cyn') + '" style="height:26px;font-size:9px;" onclick="v132ToggleVoiceDictation(event)">' + (npState.listening ? '⏹ बोलना रोकें' : '🎤 बोलकर लिखें') + '</button></div>'
        + '<div class="v132-chips">' + quickTags.map(function(tg) {
            return '<button type="button" class="v132-chip" onclick="v132AddTag(\'' + esc(tg) + '\',event)">+ ' + esc(tg) + '</button>';
          }).join("") + '</div>'
        + '<textarea id="v132NoteTa" class="v132-ta" placeholder="यहाँ लिखें या ऊपर माइक दबाकर हिंदी में बोलें..." oninput="v132OnNoteInput(this.value)">' + esc(npState.noteText) + '</textarea>'
        + '<div class="v132-g3">'
        + '  <button type="button" class="v132-btn grn" onclick="v132CaptureChartShot(event)">📸 लाइव चार्ट पकड़ें</button>'
        + '  <button type="button" class="v132-btn cyn" onclick="v132PasteClipboardShot(event)">📋 स्क्रीनशॉट पेस्ट</button>'
        + '  <button type="button" class="v132-btn gld" onclick="v132OpenGalleryPick(event)">🖼️ गैलरी से जोड़ें</button>'
        + '</div>'
        + scHtml
        + '</div>';

      /* 2. Auto-Formatted Pro Copy Box + Direct 1-Tap Send to Gemini Chat */
      html += '<div class="v132-card grn">'
        + '<div class="v132-row"><strong style="font-size:10.8px;color:#00FFAA;">📋 प्रोफेशनल कॉपी बॉक्स व सीधा जेमिनी लिंक</strong><span style="font-size:8.2px;color:#94A3B8;">ऑटो-अपडेट</span></div>'
        + '<div id="v132CopyPreviewBox" class="v132-copybox">' + esc(buildFormattedCopyReport()) + '</div>'
        + '<button type="button" class="v132-btn solid" style="width:100%;" onclick="v133SendDirectlyToGemini(event)">🚀 सीधे जेमिनी में भेजें (कॉपी + स्क्रीनशॉट सेव + चैट खोलें)</button>'
        + '<div class="v132-g2">'
        + '  <button type="button" class="v132-btn grn" onclick="v132CopyFullReport(event)">📋 पूरी रिपोर्ट कॉपी</button>'
        + '  <button type="button" class="v132-btn gld" onclick="v133CopyOnlyMyNote(event)">📝 केवल मेरा नोट कॉपी</button>'
        + '</div>'
        + '<div class="v132-g3">'
        + '  <button type="button" class="v132-btn cyn" onclick="v132ShareReportAndShot(event)">📤 साथ शेयर करें</button>'
        + '  <button type="button" class="v132-btn gld" onclick="v132SaveToHistory(event)">💾 सेव करें</button>'
        + '  <button type="button" class="v132-btn red" onclick="v132ClearDraft(event)">🗑 साफ़ करें</button>'
        + '</div>'
        + '<div style="margin-top:3px;">'
        + '  <div class="v132-sub" style="color:#FFE047;margin-bottom:3px;">🔗 मेरी जेमिनी चैट का लिंक (1 बार सेव करें, हर बार ठीक यही चैट खुलेगी):</div>'
        + '  <div style="display:flex;gap:4px;">'
        + '    <input id="v133GemUrlInp" class="v132-inp" style="flex:1;height:28px;font-size:9.5px;" type="url" value="' + esc(npState.geminiChatUrl || "https://gemini.google.com/app") + '" placeholder="https://gemini.google.com/app/..." />'
        + '    <button type="button" class="v132-btn grn" style="height:28px;font-size:8.6px;" onclick="v133SaveGeminiUrl(event)">💾 सेव</button>'
        + '  </div>'
        + '</div>'
        + '<div class="v132-row" style="margin-top:2px;"><span class="v132-sub">दाएँ ऊपर कोने में डबल-टैप आइकन (📝) दिखाएँ</span>'
        + '<button type="button" class="v132-btn ' + (npState.rightDblEnabled ? 'grn' : 'red') + '" style="height:24px;font-size:8.4px;" onclick="v132ToggleRightDbl(event)">' + (npState.rightDblEnabled ? 'चालू' : 'बंद') + '</button></div>'
        + '</div>';
    } else if (npState.tab === "upload") {
      var gh = npState.ghStatus || {};
      html += '<input id="v132ZipPickInp" type="file" accept=".zip,application/zip" style="display:none;" onchange="v132OnZipPicked(this)" />';
      html += '<div class="v132-card cyn">'
        + '<div class="v132-row"><strong style="font-size:11px;color:#00E5FF;">🚀 1-क्लिक ज़िप-टू-गिटहब ऑटो-अपलोडर</strong><span style="font-size:8.5px;color:' + (gh.gh_token_saved ? '#00FFAA' : '#FF7A90') + ';">' + (gh.gh_token_saved ? ('✓ टोकन ' + esc(gh.gh_token_mask)) : '✕ टोकन सेव नहीं') + '</span></div>'
        + '<div class="v132-sub">अब फोन में ज़िप अनज़िप करके गिटहब पर 10 फाइलें अलग-अलग नहीं डालनी पड़ेंगी। बस जेमिनी से डाउनलोड की हुई 1 ज़िप फाइल नीचे चुनें — आपका मुंबई वीपीएस सभी फाइलों की जाँच करके 1 ही कमिट में गिटहब पर अपलोड कर देगा और 30 सेकंड में खुद अपडेट हो जाएगा।</div>'
        + '<button type="button" class="v132-btn gld" style="width:100%;height:34px;" onclick="v132PickZipFile(event)">📦 डाउनलोड की हुई ज़िप फाइल चुनें' + (npState.selectedZipName ? (' (' + esc(npState.selectedZipName) + ')') : '') + '</button>'
        + '<button type="button" class="v132-btn solid" style="width:100%;" ' + ((npState.uploadingZip || !npState.selectedZipB64) ? 'disabled' : '') + ' onclick="v132UploadZipToGithubNow(event)">' + (npState.uploadingZip ? '⏳ गिटहब पर अपलोड व जाँच हो रही...' : '🚀 1-क्लिक में सीधा गिटहब पर अपलोड करें') + '</button>'
        + (npState.uploadMsg ? '<div style="font-size:9.8px;color:#00FFAA;background:#02050C;border:1px solid #1E293B;border-radius:8px;padding:7px;line-height:1.45;">' + esc(npState.uploadMsg) + '</div>' : '')
        + '</div>';

      html += '<div class="v132-card">'
        + '<div class="v132-row"><strong style="font-size:10px;color:#FFE047;">🔑 गिटहब निजी टोकन (वीपीएस 0600 वॉल्ट)</strong></div>'
        + '<div class="v132-sub">रिपॉज़िटरी: ' + esc(gh.github_repo || '') + ' (' + esc(gh.github_branch || 'main') + ')</div>'
        + '<div style="display:flex;gap:5px;">'
        + '  <input id="v132GhTokInp" class="v132-inp" style="flex:1;" type="password" autocomplete="off" placeholder="' + (gh.gh_token_saved ? 'सुरक्षित सेव (बदलने हेतु नया टोकन डालें)' : 'गिटहब टोकन पेस्ट करें') + '" />'
        + '  <button type="button" class="v132-btn grn" onclick="v132SaveGhToken(event)">💾 सेव</button>'
        + '</div>'
        + '</div>';
    } else {
      if (!npState.savedNotes.length) {
        html += '<div class="v132-card"><div class="v132-sub" style="text-align:center;padding:18px 4px;">अभी कोई नोट सेव नहीं है। पहले टैब में लिखकर "💾 सेव करें" दबाएँ।</div></div>';
      } else {
        for (var hi = 0; hi < npState.savedNotes.length; hi++) {
          var item = npState.savedNotes[hi];
          html += '<div class="v132-card">'
            + '<div class="v132-row"><strong style="font-size:9.8px;color:#FFE047;">' + esc(item.ts || '') + '</strong>'
            + '<span style="display:flex;gap:4px;">'
            + '<button type="button" class="v132-btn cyn" style="height:24px;font-size:8.4px;" onclick="v132LoadHistoryNote(' + hi + ',event)">खोलें</button>'
            + '<button type="button" class="v132-btn grn" style="height:24px;font-size:8.4px;" onclick="v132CopyHistoryNote(' + hi + ',event)">कॉपी</button>'
            + '<button type="button" class="v132-btn red" style="height:24px;font-size:8.4px;" onclick="v132DelHistoryNote(' + hi + ',event)">✕</button>'
            + '</span></div>'
            + '<div class="v132-copybox" style="max-height:95px;">' + esc(item.report || item.text || '') + '</div>'
            + '</div>';
        }
      }
    }

    body.innerHTML = html;
  }

  /* ================= HANDLERS ================= */
  window.openV132Notepad = function(tabName, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (typeof window.dsmCloseAllModalsExcept === "function") window.dsmCloseAllModalsExcept("v132np");
    var bd = ensureModalDom();
    npState.open = true;
    if (tabName) npState.tab = tabName;
    bd.classList.add("open");
    var btn = document.getElementById("v132NotepadBtn");
    if (btn) btn.classList.add("active");
    renderNotepad();
    if (npState.tab === "upload") {
      vpsApi("/api/vps/github-status", "GET", null, 10000).then(function(j) {
        if (j && j.ok) { npState.ghStatus = j; renderNotepad(); }
      });
    }
  };

  window.toggleV132Notepad = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (npState.open) { window.closeV132Notepad(); return; }
    window.openV132Notepad("pad", ev);
  };

  window.closeV132Notepad = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    npState.open = false;
    if (npState.listening && npState.speechRec) { try { npState.speechRec.stop(); } catch (e) {} npState.listening = false; }
    var bd = document.getElementById("v132NpBackdrop");
    if (bd) bd.classList.remove("open");
    var btn = document.getElementById("v132NotepadBtn");
    if (btn) btn.classList.remove("active");
  };

  window.v132SetTab = function(t, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    npState.tab = t;
    renderNotepad();
    if (t === "upload") {
      vpsApi("/api/vps/github-status", "GET", null, 10000).then(function(j) {
        if (j && j.ok) { npState.ghStatus = j; renderNotepad(); }
      });
    }
  };

  window.v132OnNoteInput = function(val) {
    npState.noteText = String(val || "");
    saveLocalData();
    syncCopyBoxLive();
  };

  window.v132AddTag = function(tg, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    npState.noteText = (npState.noteText ? (npState.noteText.trim() + "\n") : "") + tg + " ";
    saveLocalData();
    renderNotepad();
    var ta = document.getElementById("v132NoteTa");
    if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  };

  window.v132ToggleVoiceDictation = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast("इस ब्राउज़र में सीधा माइक उपलब्ध नहीं है — कीबोर्ड के माइक से बोलें"); return; }
    if (npState.listening && npState.speechRec) {
      npState.listening = false;
      try { npState.speechRec.stop(); } catch (e) {}
      renderNotepad();
      return;
    }
    try {
      var rec = new SR();
      rec.lang = "hi-IN";
      rec.interimResults = false;
      rec.continuous = true;
      npState.speechRec = rec;
      rec.onstart = function() { npState.listening = true; renderNotepad(); toast("🎤 बोलिए — हिंदी में नोटपैड में लिख रहा है..."); };
      rec.onresult = function(e) {
        var added = "";
        for (var i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal && e.results[i][0]) added += " " + e.results[i][0].transcript;
        }
        if (added.trim()) {
          npState.noteText = (npState.noteText ? (npState.noteText.trim() + " ") : "") + added.trim();
          saveLocalData();
          var ta = document.getElementById("v132NoteTa");
          if (ta) ta.value = npState.noteText;
          syncCopyBoxLive();
        }
      };
      rec.onerror = function() { npState.listening = false; renderNotepad(); };
      rec.onend = function() { npState.listening = false; renderNotepad(); };
      rec.start();
    } catch (e) { npState.listening = false; renderNotepad(); }
  };

  window.v132CaptureChartShot = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    captureLiveChartScreenshot();
  };

  window.v132OpenGalleryPick = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var inp = document.getElementById("v132ImgPickInp");
    if (inp) inp.click();
  };

  window.v132OnGalleryPick = function(inp) {
    var fl = (inp && inp.files) ? inp.files : [];
    for (var i = 0; i < Math.min(4, fl.length); i++) addImageFileToNotepad(fl[i], "गैलरी स्क्रीनशॉट");
    if (inp) inp.value = "";
  };

  window.v132PasteClipboardShot = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!navigator.clipboard || !navigator.clipboard.read) {
      toast("सीधा पेस्ट इस ब्राउज़र में सीमित है — ऊपर '📸 लाइव चार्ट पकड़ें' या '🖼️ गैलरी' दबाएँ");
      return;
    }
    navigator.clipboard.read().then(function(items) {
      var found = false;
      for (var i = 0; i < items.length; i++) {
        var types = items[i].types || [];
        for (var j = 0; j < types.length; j++) {
          if (types[j].indexOf("image/") === 0) {
            found = true;
            items[i].getType(types[j]).then(function(blob) { addImageFileToNotepad(blob, "पेस्ट स्क्रीनशॉट"); });
            break;
          }
        }
      }
      if (!found) toast("क्लिपबोर्ड में कोई स्क्रीनशॉट नहीं मिला — पहले स्क्रीनशॉट कॉपी करें या गैलरी चुनें");
    }).catch(function() {
      toast("क्लिपबोर्ड अनुमति नहीं मिली — '📸 लाइव चार्ट पकड़ें' या '🖼️ गैलरी' उपयोग करें");
    });
  };

  window.v132DownloadShot = function(idx, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var s = npState.screenshots[idx];
    if (!s) return;
    var a = document.createElement("a");
    a.href = s.dataUrl;
    a.download = "DSM_Report_Screenshot_" + (idx + 1) + ".png";
    a.click();
    toast("⬇ स्क्रीनशॉट फोन में सेव हो गया");
  };

  window.v132RemoveShot = function(idx, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    npState.screenshots.splice(idx, 1);
    renderNotepad();
  };

  window.v132CopyFullReport = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var rep = buildFormattedCopyReport();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(rep).then(function() {
          toast("📋 पूरी प्रोफेशनल रिपोर्ट कॉपी हो गई — अब सीधे जेमिनी में पेस्ट करें!");
        }).catch(function() { fallbackCopy(rep); });
        return;
      }
    } catch (e) {}
    fallbackCopy(rep);
  };

  window.v133CopyOnlyMyNote = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var txt = String(npState.noteText || "").trim();
    if (!txt) { toast("पहले ऊपर कुछ लिखें या बोलें"); return; }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function() {
          toast("📝 केवल आपका लिखा हुआ नोट कॉपी हो गया!");
        }).catch(function() { fallbackCopy(txt); });
        return;
      }
    } catch (e) {}
    fallbackCopy(txt);
  };

  window.v133SaveGeminiUrl = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var inp = document.getElementById("v133GemUrlInp");
    var u = inp ? String(inp.value || "").trim() : "";
    if (!u || u.indexOf("http") !== 0) u = "https://gemini.google.com/app";
    npState.geminiChatUrl = u;
    saveLocalData();
    toast("✅ जेमिनी चैट का लिंक सुरक्षित सेव हो गया");
    renderNotepad();
  };

  window.v133SendDirectlyToGemini = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var inp = document.getElementById("v133GemUrlInp");
    if (inp && inp.value && inp.value.trim().indexOf("http") === 0) {
      npState.geminiChatUrl = inp.value.trim();
      saveLocalData();
    }
    var rep = buildFormattedCopyReport();
    /* 1. Copy report immediately */
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(rep).catch(function() { fallbackCopy(rep); });
      else fallbackCopy(rep);
    } catch (eC) { fallbackCopy(rep); }

    /* 2. Download newest screenshot so it sits at #1 in gallery for 1-tap attach */
    if (npState.screenshots.length) {
      try {
        var lastShot = npState.screenshots[npState.screenshots.length - 1];
        var a = document.createElement("a");
        a.href = lastShot.dataUrl;
        a.download = "DSM_Chart_" + Date.now() + ".png";
        a.click();
      } catch (eD) {}
    }

    toast("🚀 रिपोर्ट कॉपी व स्क्रीनशॉट सेव हो गया — अब आपकी जेमिनी चैट खुल रही है...");
    var targetUrl = (npState.geminiChatUrl && npState.geminiChatUrl.indexOf("http") === 0) ? npState.geminiChatUrl : "https://gemini.google.com/app";
    setTimeout(function() {
      try { window.open(targetUrl, "_blank", "noopener"); } catch (eO) { window.location.href = targetUrl; }
    }, 350);
  };

  function fallbackCopy(txt) {
    var t = document.createElement("textarea");
    t.value = txt;
    t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    try { document.execCommand("copy"); toast("📋 रिपोर्ट कॉपी हो गई!"); } catch (e) {}
    document.body.removeChild(t);
  }

  window.v132ShareReportAndShot = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var rep = buildFormattedCopyReport();
    if (!navigator.share) { window.v132CopyFullReport(ev); return; }
    var shareObj = { title: "DSM PRIME रिपोर्ट", text: rep };
    if (npState.screenshots.length && typeof fetch === "function" && typeof File !== "undefined") {
      fetch(npState.screenshots[0].dataUrl).then(function(r) { return r.blob(); }).then(function(blob) {
        var f = new File([blob], "dsm_screenshot.png", { type: blob.type || "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) shareObj.files = [f];
        return navigator.share(shareObj);
      }).catch(function() { window.v132CopyFullReport(ev); });
    } else {
      navigator.share(shareObj).catch(function() { window.v132CopyFullReport(ev); });
    }
  };

  window.v132SaveToHistory = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var rep = buildFormattedCopyReport();
    npState.savedNotes.unshift({
      ts: new Date().toLocaleString("hi-IN", { timeZone: "Asia/Kolkata", hour12: true }),
      text: npState.noteText,
      report: rep
    });
    if (npState.savedNotes.length > 30) npState.savedNotes.length = 30;
    saveLocalData();
    toast("💾 नोट इतिहास में सुरक्षित सेव हो गया");
    renderNotepad();
  };

  window.v132ClearDraft = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    npState.noteText = "";
    npState.screenshots = [];
    saveLocalData();
    renderNotepad();
    toast("🗑 नोटपैड साफ़ हो गया");
  };

  window.v132ToggleRightDbl = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    npState.rightDblEnabled = !npState.rightDblEnabled;
    saveLocalData();
    renderNotepad();
  };

  window.v132LoadHistoryNote = function(idx, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var it = npState.savedNotes[idx];
    if (!it) return;
    npState.noteText = it.text || it.report || "";
    npState.tab = "pad";
    saveLocalData();
    renderNotepad();
  };

  window.v132CopyHistoryNote = function(idx, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var it = npState.savedNotes[idx];
    if (!it) return;
    fallbackCopy(it.report || it.text || "");
  };

  window.v132DelHistoryNote = function(idx, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    npState.savedNotes.splice(idx, 1);
    saveLocalData();
    renderNotepad();
  };

  /* ================= 1-CLICK ZIP TO GITHUB UPLOADER ================= */
  window.v132PickZipFile = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var inp = document.getElementById("v132ZipPickInp");
    if (inp) inp.click();
  };

  window.v132OnZipPicked = function(inp) {
    var f = (inp && inp.files && inp.files[0]) ? inp.files[0] : null;
    if (!f) return;
    if (f.size > 11 * 1024 * 1024) { toast("⚠ ज़िप फाइल 11 एमबी से छोटी होनी चाहिए"); return; }
    npState.selectedZipName = f.name;
    npState.uploadMsg = "⏳ ज़िप पढ़ी जा रही है (" + Math.round(f.size / 1024) + " केबी)...";
    renderNotepad();
    var reader = new FileReader();
    reader.onload = function(e) {
      var res = String(e.target.result || "");
      npState.selectedZipB64 = (res.indexOf(",") !== -1) ? res.split(",")[1] : res;
      npState.uploadMsg = "✅ तैयार: " + f.name + " — अब नीचे हरा बटन दबाएँ!";
      renderNotepad();
    };
    reader.readAsDataURL(f);
    inp.value = "";
  };

  window.v132SaveGhToken = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var inp = document.getElementById("v132GhTokInp");
    var tok = inp ? String(inp.value || "").trim() : "";
    if (!tok) { toast("पहले गिटहब टोकन पेस्ट करें"); return; }
    vpsApi("/api/vps/github-save-token", "POST", { github_token: tok }, 15000).then(function(j) {
      if (j && j.ok) {
        npState.ghStatus = j;
        if (inp) inp.value = "";
        npState.uploadMsg = j.message || "✅ टोकन सेव हो गया";
        toast(npState.uploadMsg);
      } else {
        npState.uploadMsg = "⚠ " + ((j && j.error) || "सेव विफल");
      }
      renderNotepad();
    });
  };

  window.v132UploadZipToGithubNow = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!npState.selectedZipB64 || npState.uploadingZip) return;
    npState.uploadingZip = true;
    npState.uploadMsg = "⏳ मुंबई वीपीएस सभी फाइलों की जाँच कर रहा है और 1 कमिट में गिटहब पर भेज रहा है...";
    renderNotepad();
    vpsApi("/api/vps/github-upload-zip", "POST", {
      zip_b64: npState.selectedZipB64,
      filename: npState.selectedZipName
    }, 90000).then(function(j) {
      npState.uploadingZip = false;
      if (j && j.ok) {
        npState.selectedZipB64 = "";
        npState.selectedZipName = "";
        npState.uploadMsg = j.message || "✅ गिटहब पर सफलतापूर्वक अपलोड हो गया!";
        toast("🎉 सभी फाइलें 1 क्लिक में गिटहब पर अपलोड हो गईं!");
      } else {
        npState.uploadMsg = "✕ " + ((j && j.error) || "अपलोड विफल");
      }
      renderNotepad();
    });
  };

  /* Global paste listener when Notepad is open -> instant screenshot attach! */
  document.addEventListener("paste", function(e) {
    if (!npState.open || npState.tab !== "pad") return;
    var items = (e.clipboardData && e.clipboardData.items) ? e.clipboardData.items : [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.indexOf("image/") === 0) {
        var f = items[i].getAsFile();
        if (f) addImageFileToNotepad(f, "सीधा पेस्ट स्क्रीनशॉट");
      }
    }
  });

  loadLocalData();
  setTimeout(ensureRightDblTapButton, 450);
})();
