/* DSM PRIME EXCHANGE INDIA v113 — ISOLATED PLUGIN MODULE 37: 37_dsm_ai_builder_studio.js */
/* 100% Isolated In-App Gemini AI Builder Studio:
   - Chat with real Gemini AI directly inside the app via Mumbai VPS Vault (keys NEVER leave VPS!)
   - Modular Default: creates separate new files so existing 49 files stay 100% safe
   - 4-Layer Safety Preview + 1-Click GitHub Commit + 1-Click Rollback + Emergency Rollback URL */
(function() {
  "use strict";

  var v113State = {
    open: false,
    tab: "chat", /* 'chat' | 'files' | 'backups' | 'vault' */
    busy: false,
    applying: false,
    mode: "new_module", /* 'new_module' | 'edit_existing' */
    selectedModel: "gemini-2.5-flash",
    selectedTargetFile: "",
    status: {
      gemini_key_saved: false,
      gemini_key_mask: "",
      github_token_saved: false,
      github_token_mask: "",
      github_repo: "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-",
      github_branch: "main",
      default_model: "gemini-2.5-flash",
      models: [
        { id: "gemini-2.5-flash", label: "जेमिनी 2.5 फ्लैश (तेज़ व मुफ़्त)" },
        { id: "gemini-2.5-pro", label: "जेमिनी 2.5 प्रो (गहरी कोडिंग)" }
      ],
      snapshots: [],
      history: []
    },
    filesTree: [],
    viewingFile: null,
    draft: null,
    confirmServerEdit: false,
    testMsg: "",
    lastBanner: "",
    chatLog: []
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function toast(msg) {
    if (typeof window.showSmartToast === "function") window.showSmartToast(msg);
  }

  function vpsCall(path, method, bodyObj) {
    if (typeof window.brokerFetch === "function") {
      return window.brokerFetch(path, method || "GET", bodyObj);
    }
    var base = (typeof brokerState !== "undefined" && brokerState && brokerState.url) ? String(brokerState.url).replace(/\/+$/, "") : "";
    if (!base) return Promise.resolve({ ok: false, error: "पहले डेल्टा पैनल में मुंबई वीपीएस लिंक जोड़ें" });
    var hdrs = { "Content-Type": "application/json", "X-Bridge-Token": (brokerState && brokerState.token) ? brokerState.token : "DSM2026" };
    var opts = { method: method || "GET", headers: hdrs, cache: "no-store" };
    if (bodyObj && (method || "GET").toUpperCase() === "POST") opts.body = JSON.stringify(bodyObj);
    return fetch(base + path, opts).then(function(r) { return r.json(); }).catch(function(e) { return { ok: false, error: String(e) }; });
  }

  function injectCss() {
    if (document.getElementById("v113AiBuilderCss")) return;
    var st = document.createElement("style");
    st.id = "v113AiBuilderCss";
    st.textContent = [
      "#v113AiBuilderPanel{position:fixed;left:50px;right:8px;top:calc(6px + var(--sat,0px));bottom:calc(8px + var(--sab,0px));max-width:560px;background:#02050B;border:1.5px solid #FFE047;border-radius:14px;z-index:1120;display:none;flex-direction:column;overflow:hidden;box-shadow:0 16px 48px rgba(0,0,0,0.92);font-family:system-ui,-apple-system,sans-serif;color:#F8FAFC;}",
      "#v113AiBuilderPanel.open{display:flex;}",
      "@media(max-width:560px){#v113AiBuilderPanel{left:46px;right:4px;}}",
      ".v113-hd{display:flex;align-items:center;justify-content:space-between;padding:9px 11px;background:linear-gradient(90deg,#0A1224,#040812);border-bottom:1px solid #1E293B;gap:6px;}",
      ".v113-title{font-size:12.5px;font-weight:900;color:#FFE047;display:flex;align-items:center;gap:6px;}",
      ".v113-badge{font-size:8.5px;font-weight:900;padding:2px 6px;border-radius:99px;background:rgba(0,255,170,0.14);color:#00FFAA;border:1px solid rgba(0,255,170,0.4);}",
      ".v113-x{width:28px;height:28px;border-radius:8px;border:1px solid #334155;background:#0B1220;color:#FFF;font-weight:900;cursor:pointer;}",
      ".v113-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:6px 8px;background:#040812;border-bottom:1px solid #1E293B;}",
      ".v113-tab{height:28px;border-radius:8px;border:1px solid #1E293B;background:#091020;color:#94A3B8;font-size:9.3px;font-weight:800;cursor:pointer;}",
      ".v113-tab.active{background:rgba(255,224,71,0.16);border-color:#FFE047;color:#FFE047;}",
      ".v113-body{flex:1;overflow-y:auto;padding:9px;display:flex;flex-direction:column;gap:8px;-webkit-overflow-scrolling:touch;}",
      ".v113-card{background:#070D19;border:1px solid #1E293B;border-radius:10px;padding:9px;}",
      ".v113-card.gold{border-color:rgba(255,224,71,0.55);}",
      ".v113-card.green{border-color:rgba(0,255,170,0.55);}",
      ".v113-card.red{border-color:rgba(255,77,106,0.55);}",
      ".v113-lbl{font-size:9.3px;font-weight:800;color:#94A3B8;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;}",
      ".v113-inp,.v113-sel,.v113-ta{width:100%;box-sizing:border-box;background:#02060E;border:1px solid #2A3852;border-radius:8px;color:#FFF;font-size:11px;font-weight:700;padding:8px 9px;outline:none;}",
      ".v113-inp:focus,.v113-ta:focus{border-color:#00FFAA;}",
      ".v113-ta{min-height:76px;resize:vertical;line-height:1.45;}",
      ".v113-row2{display:grid;grid-template-columns:1fr 1fr;gap:6px;}",
      ".v113-btn{height:34px;border-radius:9px;border:1px solid #334155;background:#0D1628;color:#F8FAFC;font-size:10.2px;font-weight:900;cursor:pointer;padding:0 10px;}",
      ".v113-btn.green{background:#00FFAA;color:#000;border-color:#00FFAA;}",
      ".v113-btn.gold{background:#FFE047;color:#000;border-color:#FFE047;}",
      ".v113-btn.red{background:#FF3355;color:#FFF;border-color:#FF3355;}",
      ".v113-btn.chip{height:26px;font-size:9.1px;background:#08101E;color:#CBD5E1;}",
      ".v113-btn.chip.active{background:rgba(0,255,170,0.16);border-color:#00FFAA;color:#00FFAA;}",
      ".v113-btn:disabled{opacity:0.55;cursor:not-allowed;}",
      ".v113-code{background:#010308;border:1px solid #1E293B;border-radius:7px;padding:7px;font-family:ui-monospace,monospace;font-size:9px;color:#A7F3D0;white-space:pre-wrap;word-break:break-word;max-height:170px;overflow:auto;margin-top:5px;}",
      ".v113-pill-ok{color:#00FFAA;font-weight:900;font-size:9.3px;}",
      ".v113-pill-no{color:#FF4D6A;font-weight:900;font-size:9.3px;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function ensureDom() {
    injectCss();
    var el = document.getElementById("v113AiBuilderPanel");
    if (!el) {
      el = document.createElement("section");
      el.id = "v113AiBuilderPanel";
      el.setAttribute("aria-label", "DSM एआई बिल्डर स्टूडियो");
      el.innerHTML =
        '<div class="v113-hd">' +
          '<div class="v113-title">🤖 एआई बिल्डर स्टूडियो <span class="v113-badge">संस्करण 113</span></div>' +
          '<button type="button" class="v113-x" onclick="closeAiBuilderPanel(event)">✕</button>' +
        '</div>' +
        '<div class="v113-tabs">' +
          '<button type="button" id="v113Tab_chat" class="v113-tab active" onclick="v113SetTab(\'chat\',event)">💬 एआई बिल्डर</button>' +
          '<button type="button" id="v113Tab_files" class="v113-tab" onclick="v113SetTab(\'files\',event)">📂 फाइलें</button>' +
          '<button type="button" id="v113Tab_backups" class="v113-tab" onclick="v113SetTab(\'backups\',event)">⏪ बैकअप</button>' +
          '<button type="button" id="v113Tab_vault" class="v113-tab" onclick="v113SetTab(\'vault\',event)">🔑 कुंजी वॉल्ट</button>' +
        '</div>' +
        '<div id="v113Body" class="v113-body"></div>';
      document.body.appendChild(el);
    }
    return el;
  }

  function refreshStatus() {
    return vpsCall("/api/ai-builder/status", "GET").then(function(j) {
      if (j && j.ok) {
        v113State.status = j;
        if (j.default_model) v113State.selectedModel = j.default_model;
        if (!j.gemini_key_saved || !j.github_token_saved) {
          if (v113State.tab === "chat" && !v113State.draft) v113State.tab = "vault";
        }
        render();
      } else if (j && j.error) {
        v113State.lastBanner = "⚠ " + j.error;
        render();
      }
      return j;
    });
  }

  function loadFilesTree(force) {
    return vpsCall("/api/ai-builder/files" + (force ? "?force=1" : ""), "GET").then(function(j) {
      if (j && j.ok && Array.isArray(j.files)) {
        v113State.filesTree = j.files;
        if (!v113State.selectedTargetFile && j.files.length) v113State.selectedTargetFile = j.files[0].path;
      } else if (j && j.error) {
        v113State.lastBanner = "⚠ " + j.error;
      }
      render();
    });
  }

  function render() {
    var body = document.getElementById("v113Body");
    if (!body) return;
    ["chat", "files", "backups", "vault"].forEach(function(t) {
      var bt = document.getElementById("v113Tab_" + t);
      if (bt) bt.classList.toggle("active", v113State.tab === t);
    });

    var st = v113State.status || {};
    var bothReady = !!(st.gemini_key_saved && st.github_token_saved);
    var bannerHtml = v113State.lastBanner
      ? '<div class="v113-card gold" style="font-size:9.6px;color:#FFE047;">' + esc(v113State.lastBanner) + '</div>'
      : "";

    if (v113State.tab === "vault") {
      body.innerHTML = bannerHtml +
        '<div class="v113-card ' + (bothReady ? 'green' : 'gold') + '">' +
          '<div class="v113-lbl"><span>🔐 मुंबई वीपीएस सुरक्षित कुंजी वॉल्ट (0600 लॉक)</span><span>' + (bothReady ? '<span class="v113-pill-ok">● दोनों तैयार</span>' : '<span class="v113-pill-no">● सेटअप बाकी</span>') + '</span></div>' +
          '<div style="font-size:9.3px;color:#CBD5E1;line-height:1.45;margin-bottom:8px;">आपकी दोनों कुंजियाँ केवल आपके निजी मुंबई वीपीएस में बंद रहती हैं — कभी गिटहब या फोन के कोड में नहीं जातीं।</div>' +
          '<div class="v113-lbl"><span>1. जेमिनी एपीआई कुंजी (गूगल एआई स्टूडियो)</span><span class="' + (st.gemini_key_saved ? 'v113-pill-ok' : 'v113-pill-no') + '">' + (st.gemini_key_saved ? ('✓ सेव (' + esc(st.gemini_key_mask) + ')') : '✕ सेव नहीं') + '</span></div>' +
          '<input id="v113GemInp" type="password" autocomplete="off" class="v113-inp" placeholder="' + (st.gemini_key_saved ? 'पहले से सुरक्षित सेव (बदलने हेतु नई डालें)' : 'यहाँ अपनी जेमिनी एपीआई कुंजी पेस्ट करें') + '" style="margin-bottom:8px;" />' +
          '<div class="v113-lbl"><span>2. गिटहब निजी एक्सेस टोकन (पढ़ना व लिखना)</span><span class="' + (st.github_token_saved ? 'v113-pill-ok' : 'v113-pill-no') + '">' + (st.github_token_saved ? ('✓ सेव (' + esc(st.github_token_mask) + ')') : '✕ सेव नहीं') + '</span></div>' +
          '<input id="v113GhInp" type="password" autocomplete="off" class="v113-inp" placeholder="' + (st.github_token_saved ? 'पहले से सुरक्षित सेव (बदलने हेतु नया डालें)' : 'github_pat_... यहाँ पेस्ट करें') + '" style="margin-bottom:8px;" />' +
          '<div class="v113-row2" style="margin-bottom:8px;">' +
            '<div><div class="v113-lbl"><span>गिटहब प्रोजेक्ट</span></div><input id="v113RepoInp" class="v113-inp" value="' + esc(st.github_repo || '') + '" /></div>' +
            '<div><div class="v113-lbl"><span>ब्रांच</span></div><input id="v113BrInp" class="v113-inp" value="' + esc(st.github_branch || 'main') + '" /></div>' +
          '</div>' +
          '<div class="v113-row2">' +
            '<button type="button" class="v113-btn green" onclick="v113SaveVault(event)">💾 वॉल्ट में सेव करें</button>' +
            '<button type="button" class="v113-btn gold" onclick="v113TestVault(event)">🧪 दोनों कुंजियाँ जाँचें</button>' +
          '</div>' +
          (v113State.testMsg ? '<div style="margin-top:8px;font-size:9.5px;color:#7CE8FF;background:#02060E;border:1px solid #1E293B;border-radius:7px;padding:7px;line-height:1.45;">' + esc(v113State.testMsg) + '</div>' : '') +
        '</div>';
      return;
    }

    if (v113State.tab === "files") {
      var listHtml = v113State.filesTree.length
        ? v113State.filesTree.map(function(f) {
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 4px;border-bottom:1px solid #141E30;gap:6px;">' +
              '<div style="font-size:9.8px;color:#E2E8F0;word-break:break-all;">' + esc(f.path) + ' <span style="color:#64748B;font-size:8.4px;">(' + Math.max(1, Math.round((f.size || 0) / 1024)) + ' केबी)</span></div>' +
              '<div style="display:flex;gap:4px;flex-shrink:0;">' +
                '<button type="button" class="v113-btn chip" onclick="v113ViewFile(\'' + esc(f.path) + '\',event)">देखें</button>' +
                '<button type="button" class="v113-btn chip active" onclick="v113PickForEdit(\'' + esc(f.path) + '\',event)">बदलें</button>' +
              '</div></div>';
          }).join("")
        : '<div style="text-align:center;color:#94A3B8;font-size:9.8px;padding:12px 0;">फाइल सूची लोड करने के लिए ऊपर ताज़ा करें दबाएँ।</div>';
      var viewCard = v113State.viewingFile
        ? '<div class="v113-card gold"><div class="v113-lbl"><span>📄 ' + esc(v113State.viewingFile.path) + '</span><button type="button" class="v113-btn chip" onclick="v113CloseFileView(event)">बंद</button></div><div class="v113-code">' + esc(String(v113State.viewingFile.content || '').slice(0, 6000)) + '</div></div>'
        : "";
      body.innerHTML = bannerHtml + viewCard +
        '<div class="v113-card">' +
          '<div class="v113-lbl"><span>📂 गिटहब की सभी फाइलें (' + v113State.filesTree.length + ')</span><button type="button" class="v113-btn chip active" onclick="v113ReloadFiles(event)">↻ ताज़ा करें</button></div>' +
          listHtml +
        '</div>';
      return;
    }

    if (v113State.tab === "backups") {
      var snaps = st.snapshots || [];
      var vpsUrl = (typeof brokerState !== "undefined" && brokerState && brokerState.url) ? String(brokerState.url).replace(/\/+$/, "") : "";
      var emUrl = vpsUrl ? (vpsUrl + "/ai-rollback") : "";
      var snapRows = snaps.length
        ? snaps.map(function(sn) {
            return '<div style="background:#040812;border:1px solid #1E293B;border-radius:8px;padding:8px;margin-bottom:6px;">' +
              '<div style="display:flex;justify-content:space-between;font-size:9.3px;"><strong style="color:#FFE047;">' + esc(sn.id) + '</strong><span style="color:#94A3B8;">' + esc(sn.created_at) + '</span></div>' +
              '<div style="font-size:9.5px;color:#E2E8F0;margin:4px 0;">' + esc(sn.summary) + '</div>' +
              '<div style="font-size:8.6px;color:#7CE8FF;margin-bottom:6px;">फाइलें: ' + esc((sn.files || []).join(", ")) + '</div>' +
              '<button type="button" class="v113-btn gold" style="width:100%;height:30px;font-size:9.5px;" onclick="v113Rollback(\'' + esc(sn.id) + '\',event)">⏪ यह पुराना सुरक्षित वर्ज़न वापस लाएँ</button>' +
            '</div>';
          }).join("")
        : '<div style="text-align:center;color:#94A3B8;font-size:9.8px;padding:12px 0;">जब आप पहला एआई बदलाव लागू करेंगे, तो उसका स्वतः बैकअप यहाँ सुरक्षित दिखेगा।</div>';
      body.innerHTML = bannerHtml +
        (emUrl ? '<div class="v113-card green"><div class="v113-lbl"><span>🛡️ आपातकालीन वापसी लिंक (अगर ऐप कभी न खुले)</span></div><div class="v113-code" style="color:#FFE047;">' + esc(emUrl) + '</div></div>' : '') +
        '<div class="v113-card"><div class="v113-lbl"><span>⏪ सुरक्षित बैकअप स्नैपशॉट (' + snaps.length + ')</span></div>' + snapRows + '</div>';
      return;
    }

    /* TAB 1: AI CHAT & MODULAR BUILDER */
    var modOpts = (st.models && st.models.length ? st.models : [{ id: "gemini-2.5-flash", label: "जेमिनी 2.5 फ्लैश" }]).map(function(m) {
      return '<option value="' + esc(m.id) + '"' + (v113State.selectedModel === m.id ? ' selected' : '') + '>' + esc(m.label || m.id) + '</option>';
    }).join("");

    var fileSelHtml = "";
    if (v113State.mode === "edit_existing") {
      var fOpts = (v113State.filesTree.length ? v113State.filesTree : [{ path: "index.html" }]).map(function(f) {
        return '<option value="' + esc(f.path) + '"' + (v113State.selectedTargetFile === f.path ? ' selected' : '') + '>' + esc(f.path) + '</option>';
      }).join("");
      fileSelHtml = '<div style="margin-top:6px;"><div class="v113-lbl"><span>कौन-सी फाइल बदलनी है चुनें</span><button type="button" class="v113-btn chip" onclick="v113ReloadFiles(event)">↻ सूची लाएँ</button></div>' +
        '<select id="v113TargetSel" class="v113-sel" onchange="v113SetTargetFile(this.value)">' + fOpts + '</select></div>';
    }

    var draftHtml = "";
    if (v113State.draft) {
      var dr = v113State.draft;
      var chCards = (dr.changes || []).map(function(c) {
        var okB = c.valid ? '<span class="v113-pill-ok">✅ सुरक्षा जाँच पास (' + (c.lines || 0) + ' पंक्तियाँ)</span>' : '<span class="v113-pill-no">✕ त्रुटि: ' + esc((c.errors || []).join("; ")) + '</span>';
        return '<div style="background:#040812;border:1px solid ' + (c.valid ? '#00FFAA' : '#FF3355') + ';border-radius:8px;padding:7px;margin-top:6px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;"><strong style="font-size:10px;color:#FFE047;">' + (c.action === 'create' ? '🆕 नई फाइल: ' : '✏️ बदलाव: ') + esc(c.path) + '</strong>' + okB + '</div>' +
          (c.description_hi ? '<div style="font-size:9.2px;color:#CBD5E1;margin-top:3px;">' + esc(c.description_hi) + '</div>' : '') +
          (c.preview ? '<details style="margin-top:4px;"><summary style="font-size:8.8px;color:#7CE8FF;cursor:pointer;">कोड पूर्वावलोकन देखें</summary><div class="v113-code">' + esc(c.preview) + '</div></details>' : '') +
        '</div>';
      }).join("");
      var srvGuardHtml = dr.touches_server
        ? '<label style="display:flex;align-items:center;gap:6px;margin-top:8px;font-size:9.6px;color:#FFE047;background:rgba(255,224,71,0.1);padding:6px 8px;border-radius:7px;border:1px solid #FFE047;">' +
            '<input type="checkbox" ' + (v113State.confirmServerEdit ? 'checked' : '') + ' onchange="v113ToggleSrvConfirm(this.checked)" /> मैं पुष्टि करता हूँ कि सर्वर फाइल अपडेट करनी है</label>'
        : "";
      draftHtml =
        '<div class="v113-card ' + (dr.all_valid ? 'green' : 'red') + '">' +
          '<div class="v113-lbl"><span>✨ जेमिनी द्वारा तैयार योजना</span><span>' + (dr.all_valid ? '4-स्तरीय जाँच पास' : 'सुधार ज़रूरी') + '</span></div>' +
          '<div style="font-size:10px;color:#F8FAFC;line-height:1.45;">' + esc(dr.summary_hi || '') + '</div>' +
          ((dr.warnings_hi && dr.warnings_hi.length) ? '<div style="font-size:9px;color:#FFB300;margin-top:4px;">⚠ ' + esc(dr.warnings_hi.join(" | ")) + '</div>' : '') +
          chCards +
          srvGuardHtml +
          '<div class="v113-row2" style="margin-top:9px;">' +
            '<button type="button" class="v113-btn green" ' + ((!dr.all_valid || v113State.applying) ? 'disabled' : '') + ' onclick="v113ApplyDraft(event)">' + (v113State.applying ? '⏳ गिटहब पर जा रहा...' : '🚀 मंज़ूर करें व लाइव करें') + '</button>' +
            '<button type="button" class="v113-btn red" onclick="v113DiscardDraft(event)">✕ रद्द करें</button>' +
          '</div>' +
        '</div>';
    }

    body.innerHTML = bannerHtml +
      (!bothReady ? '<div class="v113-card red" style="font-size:9.6px;">🔑 पहले ऊपर <strong>कुंजी वॉल्ट</strong> टैब में अपनी जेमिनी एपीआई कुंजी और गिटहब टोकन सेव करें।</div>' : '') +
      '<div class="v113-card gold">' +
        '<div class="v113-lbl"><span>🧠 असली जेमिनी एआई मॉडल</span><span>' + (bothReady ? '<span class="v113-pill-ok">● जुड़ा हुआ</span>' : '<span class="v113-pill-no">● कुंजी बाकी</span>') + '</span></div>' +
        '<select id="v113ModelSel" class="v113-sel" style="margin-bottom:7px;" onchange="v113SetModel(this.value)">' + modOpts + '</select>' +
        '<div class="v113-row2" style="margin-bottom:6px;">' +
          '<button type="button" class="v113-btn chip ' + (v113State.mode === 'new_module' ? 'active' : '') + '" onclick="v113SetMode(\'new_module\',event)">🆕 नई अलग फाइल (सुरक्षित)</button>' +
          '<button type="button" class="v113-btn chip ' + (v113State.mode === 'edit_existing' ? 'active' : '') + '" onclick="v113SetMode(\'edit_existing\',event)">✏️ मौजूदा फाइल बदलें</button>' +
        '</div>' +
        fileSelHtml +
        '<div class="v113-lbl" style="margin-top:6px;"><span>अपना आदेश हिंदी में लिखें</span></div>' +
        '<textarea id="v113PromptTa" class="v113-ta" placeholder="उदाहरण: स्क्रीन के नीचे एक छोटा लाइव प्राइस व लाभ कैलकुलेटर कार्ड नई अलग फाइल में बनाओ..."></textarea>' +
        '<button type="button" class="v113-btn gold" style="width:100%;margin-top:7px;" ' + (v113State.busy ? 'disabled' : '') + ' onclick="v113RunGenerate(event)">' + (v113State.busy ? '⏳ जेमिनी कोड बना रहा है व जाँच रहा है...' : '⚡ जेमिनी से कोड बनवाएँ (पहले जाँचें)') + '</button>' +
      '</div>' +
      draftHtml;
  }

  window.toggleAiBuilderPanel = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var el = ensureDom();
    v113State.open = !v113State.open;
    if (v113State.open) {
      if (typeof window.dsmCloseAllModalsExcept === "function") window.dsmCloseAllModalsExcept("aibuilder");
      el.classList.add("open");
      render();
      refreshStatus();
    } else {
      el.classList.remove("open");
    }
  };

  window.closeAiBuilderPanel = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.open = false;
    var el = document.getElementById("v113AiBuilderPanel");
    if (el) el.classList.remove("open");
  };

  window.v113SetTab = function(t, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.tab = t;
    v113State.lastBanner = "";
    render();
    if (t === "files" && !v113State.filesTree.length) loadFilesTree(false);
    if (t === "backups" || t === "vault") refreshStatus();
  };

  window.v113SetMode = function(m, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.mode = m;
    render();
    if (m === "edit_existing" && !v113State.filesTree.length) loadFilesTree(false);
  };

  window.v113SetModel = function(val) { v113State.selectedModel = val; };
  window.v113SetTargetFile = function(val) { v113State.selectedTargetFile = val; };
  window.v113ToggleSrvConfirm = function(chk) { v113State.confirmServerEdit = !!chk; };

  window.v113SaveVault = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var gk = (document.getElementById("v113GemInp") || {}).value || "";
    var gt = (document.getElementById("v113GhInp") || {}).value || "";
    var rp = (document.getElementById("v113RepoInp") || {}).value || "";
    var br = (document.getElementById("v113BrInp") || {}).value || "main";
    vpsCall("/api/ai-builder/config", "POST", {
      gemini_api_key: gk.trim(),
      github_token: gt.trim(),
      github_repo: rp.trim(),
      github_branch: br.trim(),
      gemini_model: v113State.selectedModel
    }).then(function(j) {
      if (j && j.ok) {
        v113State.status = j;
        v113State.lastBanner = "✅ " + (j.message || "वॉल्ट में सुरक्षित सेव हो गया");
        toast(v113State.lastBanner);
        render();
      } else {
        v113State.lastBanner = "⚠ " + ((j && j.error) || "सेव नहीं हो सका");
        render();
      }
    });
  };

  window.v113TestVault = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.testMsg = "⏳ जेमिनी एपीआई और गिटहब दोनों की जाँच चल रही है...";
    render();
    var gk = (document.getElementById("v113GemInp") || {}).value || "";
    var gt = (document.getElementById("v113GhInp") || {}).value || "";
    vpsCall("/api/ai-builder/test", "POST", {
      target: "both",
      gemini_api_key: gk.trim(),
      github_token: gt.trim()
    }).then(function(j) {
      if (!j || !j.ok) {
        v113State.testMsg = "✕ जाँच विफल: " + ((j && j.error) || "वीपीएस से संपर्क नहीं हुआ");
      } else {
        var g = j.gemini || {};
        var h = j.github || {};
        if (g.ok && Array.isArray(g.models) && g.models.length) {
          v113State.status.models = g.models;
          v113State.selectedModel = g.models[0].id;
        }
        v113State.testMsg =
          "जेमिनी: " + (g.ok ? ("✅ " + g.message) : ("✕ " + (g.error || "विफल"))) +
          " | गिटहब: " + (h.ok ? ("✅ " + h.message) : ("✕ " + (h.error || "विफल")));
      }
      render();
    });
  };

  window.v113ReloadFiles = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    loadFilesTree(true);
  };

  window.v113ViewFile = function(path, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    vpsCall("/api/ai-builder/file?path=" + encodeURIComponent(path), "GET").then(function(j) {
      if (j && j.ok) {
        v113State.viewingFile = j;
        render();
      } else {
        toast("⚠ " + ((j && j.error) || "फाइल नहीं खुल सकी"));
      }
    });
  };

  window.v113CloseFileView = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.viewingFile = null;
    render();
  };

  window.v113PickForEdit = function(path, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.mode = "edit_existing";
    v113State.selectedTargetFile = path;
    v113State.tab = "chat";
    v113State.lastBanner = "✏️ संपादन के लिए चुनी गई फाइल: " + path;
    render();
  };

  window.v113RunGenerate = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var ta = document.getElementById("v113PromptTa");
    var promptTxt = ta ? ta.value.trim() : "";
    if (!promptTxt) {
      toast("पहले अपना आदेश हिंदी में लिखें");
      return;
    }
    v113State.busy = true;
    v113State.draft = null;
    v113State.confirmServerEdit = false;
    v113State.lastBanner = "⏳ असली जेमिनी एआई कोड तैयार कर रहा है और 4-स्तरीय सुरक्षा जाँच कर रहा है...";
    render();
    vpsCall("/api/ai-builder/generate", "POST", {
      prompt: promptTxt,
      model: v113State.selectedModel,
      mode: v113State.mode,
      target_files: v113State.mode === "edit_existing" && v113State.selectedTargetFile ? [v113State.selectedTargetFile] : []
    }).then(function(j) {
      v113State.busy = false;
      if (j && j.ok) {
        v113State.draft = j;
        v113State.lastBanner = j.all_valid ? "✅ कोड तैयार और 4-स्तरीय सुरक्षा जाँच पास — नीचे देखकर मंज़ूर करें" : "⚠ कोड में सुरक्षा त्रुटि मिली — नीचे पढ़ें";
      } else {
        v113State.lastBanner = "✕ " + ((j && j.error) || "जेमिनी से उत्तर नहीं मिला");
      }
      render();
    });
  };

  window.v113DiscardDraft = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.draft = null;
    v113State.lastBanner = "ड्राफ्ट रद्द कर दिया गया";
    render();
  };

  window.v113ApplyDraft = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!v113State.draft || !v113State.draft.draft_id) return;
    v113State.applying = true;
    v113State.lastBanner = "⏳ बैकअप स्नैपशॉट बन रहा है और गिटहब पर सुरक्षित कमिट हो रहा है...";
    render();
    vpsCall("/api/ai-builder/apply", "POST", {
      draft_id: v113State.draft.draft_id,
      confirm_server_edit: !!v113State.confirmServerEdit
    }).then(function(j) {
      v113State.applying = false;
      if (j && j.ok) {
        v113State.draft = null;
        if (j.snapshots) v113State.status.snapshots = j.snapshots;
        if (j.history) v113State.status.history = j.history;
        v113State.lastBanner = j.message || "✅ गिटहब पर लाइव हो गया";
        toast(v113State.lastBanner);
      } else {
        v113State.lastBanner = "✕ " + ((j && j.error) || "गिटहब पर सेव नहीं हो सका");
      }
      render();
    });
  };

  window.v113Rollback = function(snapId, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v113State.lastBanner = "⏳ बैकअप " + snapId + " वापस बहाल किया जा रहा है...";
    render();
    vpsCall("/api/ai-builder/rollback", "POST", { snap_id: snapId }).then(function(j) {
      if (j && j.ok) {
        v113State.lastBanner = j.message || "⏪ पुराना सुरक्षित वर्ज़न वापस आ गया";
        toast(v113State.lastBanner);
      } else {
        v113State.lastBanner = "✕ " + ((j && j.error) || "वापसी विफल रही");
      }
      render();
    });
  };
})();
