/* DSM PRIME EXCHANGE INDIA v135 — ISOLATED PLUGIN MODULE 42: 42_dsm_right_chrome_browser.js */
/* 30% Right-Side Chrome-Style Split Mini-Browser for PWA Multi-Window Workspace:
   - Occupies exact 30% on the right side (Chart & Multi-Chart smoothly fit inside left 70% with full Price Bar!)
   - Resizable width presets (30% / 40% / 50% / 100%) + live left-edge drag divider
   - Multi-Tab Chrome UI: Address/Search Bar, Back/Forward/Reload/Home, Tabs (+)
   - Smart Dual Mode: VPS Proxy Unblocker (for normal blocked sites) + Direct Mode (YouTube embed auto-converted!) */
(function() {
  "use strict";
  if (window.__dsmV135ChromeLoaded) return;
  window.__dsmV135ChromeLoaded = true;

  var LS_KEY = "dsm_v135_right_chrome_v1";
  var tabSeq = 1;

  function makeNewTab(url, title) {
    return {
      id: "T" + (tabSeq++),
      url: url || "",
      title: title || "नया टैब",
      history: url ? [url] : [],
      histIdx: url ? 0 : -1
    };
  }

  var cbState = {
    open: false,
    widthPct: 30,
    mode: "proxy",
    tabs: [makeNewTab("", "नया टैब")],
    activeTabId: "T1",
    loading: false
  };

  var QUICK_SITES = [
    { name: "डकडकगो खोज", ico: "🔎", url: "https://html.duckduckgo.com/html/", mode: "proxy" },
    { name: "यूट्यूब",      ico: "▶️", url: "https://www.youtube.com/embed/jfKfPfyJRdk", mode: "direct" },
    { name: "विकिपीडिया",  ico: "📚", url: "https://hi.m.wikipedia.org/", mode: "proxy" },
    { name: "कॉइनगेको",    ico: "📊", url: "https://www.coingecko.com/en/coins/ethereum", mode: "proxy" },
    { name: "क्रिप्टो न्यूज़", ico: "📰", url: "https://cointelegraph.com/", mode: "proxy" },
    { name: "डेल्टा इंडिया", ico: "⚡", url: "https://www.delta.exchange/", mode: "proxy" }
  ];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function toast(msg) {
    if (typeof window.showSmartToast === "function") window.showSmartToast(msg);
  }

  function loadPrefs() {
    try {
      var raw = (window.__dsmLS ? window.__dsmLS.getItem(LS_KEY) : localStorage.getItem(LS_KEY)) || "{}";
      var obj = JSON.parse(raw);
      if (obj && typeof obj.widthPct === "number") cbState.widthPct = Math.max(25, Math.min(100, Math.round(obj.widthPct)));
      if (obj && (obj.mode === "proxy" || obj.mode === "direct")) cbState.mode = obj.mode;
    } catch (e) {}
  }

  function savePrefs() {
    try {
      var str = JSON.stringify({ widthPct: cbState.widthPct, mode: cbState.mode });
      if (window.__dsmLS) window.__dsmLS.setItem(LS_KEY, str);
      else localStorage.setItem(LS_KEY, str);
    } catch (e) {}
  }

  function getActiveTab() {
    for (var i = 0; i < cbState.tabs.length; i++) {
      if (cbState.tabs[i].id === cbState.activeTabId) return cbState.tabs[i];
    }
    if (!cbState.tabs.length) cbState.tabs.push(makeNewTab("", "नया टैब"));
    cbState.activeTabId = cbState.tabs[0].id;
    return cbState.tabs[0];
  }

  function getBridgeCreds() {
    var base = (typeof brokerState !== "undefined" && brokerState && brokerState.url) ? String(brokerState.url).trim().replace(/\/+$/, "") : "";
    var tok = (typeof brokerState !== "undefined" && brokerState && brokerState.token) ? String(brokerState.token) : "DSM2026";
    return { base: base, tok: tok };
  }

  function extractYouTubeEmbed(urlStr) {
    var s = String(urlStr || "").trim();
    var m1 = s.match(/(?:youtube\.com\/watch\?[^#]*v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([A-Za-z0-9_-]{11})/);
    if (m1 && m1[1]) return "https://www.youtube-nocookie.com/embed/" + m1[1] + "?rel=0";
    if (s.indexOf("youtube.com/embed/") !== -1 || s.indexOf("youtube-nocookie.com/embed/") !== -1) return s;
    return "";
  }

  function normalizeUserInputToUrl(raw) {
    var q = String(raw || "").trim();
    if (!q) return "";
    if (/^https?:\/\//i.test(q)) return q;
    if (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(q) && q.indexOf(" ") === -1) {
      return "https://" + q;
    }
    return "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(q);
  }

  function buildFrameSrc(urlStr, forceMode) {
    var u = String(urlStr || "").trim();
    if (!u) return "";
    var ytEmb = extractYouTubeEmbed(u);
    if (ytEmb) return ytEmb;
    var modeUse = forceMode || cbState.mode || "proxy";
    if (modeUse === "direct") return u;
    var creds = getBridgeCreds();
    if (!creds.base) return u;
    return creds.base + "/api/browser/proxy?t=" + encodeURIComponent(creds.tok) + "&url=" + encodeURIComponent(u);
  }

  function shortTitleFromUrl(u) {
    try {
      var host = new URL(u).hostname.replace(/^www\./, "");
      if (host.indexOf("duckduckgo") !== -1) return "खोज";
      if (host.indexOf("youtube") !== -1) return "यूट्यूब";
      if (host.indexOf("wikipedia") !== -1) return "विकिपीडिया";
      return host.slice(0, 14);
    } catch (e) {
      return "वेब";
    }
  }

  function syncWorkspaceLayout() {
    var totalW = window.innerWidth || (document.documentElement ? document.documentElement.clientWidth : 360) || 360;
    var dockPx = cbState.open ? Math.round(totalW * (cbState.widthPct / 100)) : 0;
    if (cbState.open && cbState.widthPct < 100) {
      var maxAllowed = Math.max(120, totalW - 180);
      if (dockPx > maxAllowed) dockPx = maxAllowed;
    }
    window.__v135ChromeDockPx = dockPx;

    if (document.documentElement) {
      document.documentElement.style.setProperty("--v135-chrome-px", dockPx + "px");
    }
    if (document.body) {
      document.body.classList.toggle("v135-chrome-open", !!cbState.open);
    }

    var dockEl = document.getElementById("v135ChromeDock");
    if (dockEl) {
      dockEl.style.width = dockPx + "px";
      dockEl.classList.toggle("open", !!cbState.open);
    }
    var stg = document.getElementById("stage");
    if (stg) {
      stg.classList.toggle("v135-dock-open", !!cbState.open);
      if (!stg.classList.contains("multi-active")) {
        if (cbState.open) {
          stg.style.right = "auto";
          stg.style.left = "0px";
          stg.style.width = Math.max(0, totalW - dockPx) + "px";
        } else {
          stg.style.left = "0px";
          stg.style.right = "0px";
          stg.style.width = "100%";
        }
      }
    }

    function reflow() {
      if (typeof window.v133ReapplyMultiGeometry === "function") {
        try { window.v133ReapplyMultiGeometry(); } catch (e) {}
      }
      if (typeof window.resize === "function") {
        try { window.resize(); } catch (e) {}
      }
    }
    requestAnimationFrame(reflow);
    setTimeout(reflow, 140);
  }

  function injectCss() {
    if (document.getElementById("v135ChromeCss")) return;
    var st = document.createElement("style");
    st.id = "v135ChromeCss";
    st.textContent = [
      "body.v135-chrome-open #v132RightDblBtn{right:calc(var(--v135-chrome-px,0px) + 6px) !important;}",
      "#v135ChromeDock{display:none;position:fixed;top:0;right:0;height:var(--dsm-lock-h,100svh);max-height:var(--dsm-lock-h,100svh);background:#050811;border-left:2px solid #FFE047;z-index:128;flex-direction:column;overflow:hidden;box-shadow:-10px 0 32px rgba(0,0,0,0.92);color:#F8FAFC;font-family:system-ui,-apple-system,sans-serif;box-sizing:border-box;}",
      "#v135ChromeDock.open{display:flex;}",
      ".v135-drag{position:absolute;left:-4px;top:0;bottom:0;width:10px;cursor:ew-resize;z-index:10;background:transparent;}",
      ".v135-drag:active{background:rgba(255,224,71,0.35);}",
      ".v135-top{display:flex;align-items:center;gap:4px;padding:calc(var(--sat,0px) + 4px) 6px 4px;background:#080E1C;border-bottom:1px solid #1E293B;flex-shrink:0;}",
      ".v135-tabs{display:flex;align-items:center;gap:3px;flex:1;overflow-x:auto;scrollbar-width:none;}",
      ".v135-tabs::-webkit-scrollbar{display:none;}",
      ".v135-tab{height:24px;max-width:96px;padding:0 6px;border-radius:7px;border:1px solid #263449;background:#030712;color:#94A3B8;font-size:8.6px;font-weight:800;display:inline-flex;align-items:center;gap:4px;cursor:pointer;flex-shrink:0;white-space:nowrap;}",
      ".v135-tab.on{border-color:#FFE047;background:rgba(255,224,71,0.16);color:#FFE047;}",
      ".v135-tab-lbl{overflow:hidden;text-overflow:ellipsis;max-width:58px;}",
      ".v135-tab-x{color:#FF6B85;font-size:9px;font-weight:900;padding:0 2px;}",
      ".v135-ibtn{width:24px;height:24px;border-radius:7px;border:1px solid #334155;background:#0D1526;color:#F8FAFC;font-size:11px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}",
      ".v135-ibtn.gld{border-color:#FFE047;color:#FFE047;}",
      ".v135-ibtn.red{border-color:#FF4D6A;color:#FF7A90;}",
      ".v135-nav{display:flex;align-items:center;gap:3px;padding:4px 6px;background:#060B15;border-bottom:1px solid #1E293B;flex-shrink:0;}",
      ".v135-url{flex:1;min-width:40px;height:27px;border-radius:8px;border:1px solid #334155;background:#02050C;color:#FFFFFF;font-size:10.5px;padding:0 7px;outline:none;}",
      ".v135-url:focus{border-color:#00E5FF;}",
      ".v135-subbar{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:3px 6px;background:#040812;border-bottom:1px solid #1E293B;flex-shrink:0;}",
      ".v135-pill{height:20px;padding:0 6px;border-radius:6px;border:1px solid #263449;background:#091020;color:#CBD5E1;font-size:8.2px;font-weight:900;cursor:pointer;}",
      ".v135-pill.on{border-color:#00FFAA;background:rgba(0,255,170,0.16);color:#00FFAA;}",
      ".v135-pill.gld{border-color:#FFE047;background:rgba(255,224,71,0.16);color:#FFE047;}",
      ".v135-view{flex:1;position:relative;overflow:hidden;background:#02050C;display:flex;flex-direction:column;}",
      ".v135-frame{width:100%;height:100%;border:none;background:#FFFFFF;flex:1;}",
      ".v135-home{flex:1;overflow-y:auto;padding:10px 8px;display:flex;flex-direction:column;gap:8px;}",
      ".v135-home-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;}",
      ".v135-tile{background:#080F1E;border:1px solid #23304A;border-radius:10px;padding:9px 6px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;color:#F8FAFC;font-size:9.6px;font-weight:800;text-align:center;}",
      ".v135-tile:active{border-color:#FFE047;background:rgba(255,224,71,0.12);}",
      ".v135-tile-ico{font-size:18px;line-height:1;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function ensureDockDom() {
    injectCss();
    var dock = document.getElementById("v135ChromeDock");
    if (!dock) {
      dock = document.createElement("aside");
      dock.id = "v135ChromeDock";
      dock.setAttribute("aria-label", "दायाँ 30% क्रोम मिनी-ब्राउज़र");
      dock.innerHTML =
        '<div id="v135DragHandle" class="v135-drag" title="खींचकर चौड़ाई बदलें"></div>' +
        '<div id="v135ChromeHead"></div>' +
        '<div id="v135ChromeView" class="v135-view"></div>';
      document.body.appendChild(dock);
      bindDragResize();
    }
    return dock;
  }

  function bindDragResize() {
    var handle = document.getElementById("v135DragHandle");
    if (!handle || handle.__v135Bound) return;
    handle.__v135Bound = true;
    var dragging = false;

    function onMove(clientX) {
      if (!dragging) return;
      var totalW = window.innerWidth || 720;
      var pct = Math.round(((totalW - clientX) / totalW) * 100);
      cbState.widthPct = Math.max(25, Math.min(80, pct));
      syncWorkspaceLayout();
      renderHeadOnly();
    }
    handle.addEventListener("touchstart", function(e) { dragging = true; if (e.cancelable) e.preventDefault(); }, { passive: false });
    window.addEventListener("touchmove", function(e) { if (dragging && e.touches && e.touches[0]) onMove(e.touches[0].clientX); }, { passive: true });
    window.addEventListener("touchend", function() { if (dragging) { dragging = false; savePrefs(); } }, { passive: true });
    handle.addEventListener("mousedown", function(e) { dragging = true; e.preventDefault(); });
    window.addEventListener("mousemove", function(e) { if (dragging) onMove(e.clientX); });
    window.addEventListener("mouseup", function() { if (dragging) { dragging = false; savePrefs(); } });
  }

  function renderHeadOnly() {
    var hd = document.getElementById("v135ChromeHead");
    if (!hd) return;
    var tab = getActiveTab();
    var canBack = tab.histIdx > 0;
    var canFwd = tab.histIdx < (tab.history.length - 1);

    var tabsHtml = cbState.tabs.map(function(t) {
      var on = (t.id === cbState.activeTabId);
      return '<div class="v135-tab ' + (on ? "on" : "") + '" onclick="v135SwitchTab(\'' + t.id + '\',event)">'
        + '<span class="v135-tab-lbl">' + esc(t.title || "टैब") + '</span>'
        + (cbState.tabs.length > 1 ? '<span class="v135-tab-x" onclick="v135CloseTab(\'' + t.id + '\',event)">✕</span>' : '')
        + '</div>';
    }).join("");

    hd.innerHTML =
      '<div class="v135-top">'
      + '<div class="v135-tabs">' + tabsHtml + '</div>'
      + '<button type="button" class="v135-ibtn gld" onclick="v135NewTab(event)" title="नया टैब">+</button>'
      + '<button type="button" class="v135-ibtn red" onclick="closeV135ChromeDock(event)" title="बंद करें">✕</button>'
      + '</div>'
      + '<div class="v135-nav">'
      + '  <button type="button" class="v135-ibtn" ' + (canBack ? '' : 'style="opacity:0.4;"') + ' onclick="v135NavBack(event)" title="पीछे">‹</button>'
      + '  <button type="button" class="v135-ibtn" ' + (canFwd ? '' : 'style="opacity:0.4;"') + ' onclick="v135NavFwd(event)" title="आगे">›</button>'
      + '  <button type="button" class="v135-ibtn" onclick="v135NavReload(event)" title="ताज़ा करें">↻</button>'
      + '  <button type="button" class="v135-ibtn" onclick="v135GoHome(event)" title="होम">⌂</button>'
      + '  <input id="v135UrlInp" class="v135-url" type="text" value="' + esc(tab.url || "") + '" placeholder="खोजें या वेबसाइट लिखें..." onkeydown="if(event.key===\'Enter\')v135GoFromBar(event)" />'
      + '  <button type="button" class="v135-ibtn gld" onclick="v135GoFromBar(event)" title="खोलें">→</button>'
      + '</div>'
      + '<div class="v135-subbar">'
      + '  <div style="display:flex;gap:3px;">'
      + '    <button type="button" class="v135-pill ' + (cbState.widthPct === 30 ? 'gld' : '') + '" onclick="v135SetWidth(30,event)">30%</button>'
      + '    <button type="button" class="v135-pill ' + (cbState.widthPct === 40 ? 'gld' : '') + '" onclick="v135SetWidth(40,event)">40%</button>'
      + '    <button type="button" class="v135-pill ' + (cbState.widthPct === 50 ? 'gld' : '') + '" onclick="v135SetWidth(50,event)">50%</button>'
      + '    <button type="button" class="v135-pill ' + (cbState.widthPct === 100 ? 'gld' : '') + '" onclick="v135SetWidth(100,event)">100%</button>'
      + '  </div>'
      + '  <div style="display:flex;gap:3px;">'
      + '    <button type="button" class="v135-pill ' + (cbState.mode === 'proxy' ? 'on' : '') + '" onclick="v135ToggleMode(event)" title="वीपीएस प्रॉक्सी अनलॉक या सीधा मोड बदलें">' + (cbState.mode === 'proxy' ? '🛡️ प्रॉक्सी' : '⚡ सीधा') + '</button>'
      + '    <button type="button" class="v135-pill" onclick="v135OpenExternal(event)" title="असली क्रोम में खोलें">↗</button>'
      + '  </div>'
      + '</div>';
  }

  function renderViewBody() {
    var view = document.getElementById("v135ChromeView");
    if (!view) return;
    var tab = getActiveTab();
    if (!tab.url) {
      var tilesHtml = QUICK_SITES.map(function(s, idx) {
        return '<button type="button" class="v135-tile" onclick="v135OpenQuickSite(' + idx + ',event)">'
          + '<span class="v135-tile-ico">' + s.ico + '</span>'
          + '<span>' + esc(s.name) + '</span>'
          + '</button>';
      }).join("");
      view.innerHTML =
        '<div class="v135-home">'
        + '<div style="text-align:center;padding:6px 4px;">'
        + '  <div style="font-size:13px;font-weight:900;color:#FFE047;">🌐 डीएसएम क्रोम · 30% पैन</div>'
        + '  <div style="font-size:8.6px;color:#94A3B8;margin-top:2px;">बाएँ 70% लाइव चार्ट · दाएँ 30% ब्राउज़र · संस्करण 135</div>'
        + '</div>'
        + '<div class="v135-home-grid">' + tilesHtml + '</div>'
        + '<button type="button" class="v135-tile" style="flex-direction:row;justify-content:center;border-color:rgba(0,255,170,0.5);" onclick="if(window.openV132Notepad)openV132Notepad(\'pad\',event)">'
        + '  <span>📝 हाइब्रिड नोटपैड खोलें</span>'
        + '</button>'
        + '<div style="font-size:8.2px;color:#64748B;line-height:1.45;padding:4px;">टिप: यूट्यूब वीडियो का लिंक डालने पर वह सीधे प्लेयर में चलेगा; सामान्य वेबसाइटें मुंबई वीपीएस प्रॉक्सी से खुलेंगी और सख्त लॉगिन वाली साइटें ऊपर दाएँ ↗ से सीधे क्रोम में खुलेंगी।</div>'
        + '</div>';
      return;
    }

    var srcUrl = buildFrameSrc(tab.url);
    view.innerHTML =
      '<iframe id="v135ChromeFrame" class="v135-frame" src="' + esc(srcUrl) + '" '
      + 'sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation" '
      + 'allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
  }

  function renderAll() {
    ensureDockDom();
    renderHeadOnly();
    renderViewBody();
  }

  function navigateTab(rawInput, forceMode) {
    var u = normalizeUserInputToUrl(rawInput);
    if (!u) return;
    var tab = getActiveTab();
    if (forceMode) {
      cbState.mode = forceMode;
      savePrefs();
    }
    if (tab.histIdx < tab.history.length - 1) {
      tab.history = tab.history.slice(0, tab.histIdx + 1);
    }
    tab.history.push(u);
    tab.histIdx = tab.history.length - 1;
    tab.url = u;
    tab.title = shortTitleFromUrl(u);
    renderAll();
  }

  window.addEventListener("message", function(ev) {
    if (ev && ev.data && ev.data.type === "dsm_browser_nav" && ev.data.url) {
      var tab = getActiveTab();
      tab.url = String(ev.data.url);
      tab.title = shortTitleFromUrl(tab.url);
      if (tab.history[tab.histIdx] !== tab.url) {
        tab.history = tab.history.slice(0, tab.histIdx + 1);
        tab.history.push(tab.url);
        tab.histIdx = tab.history.length - 1;
      }
      renderHeadOnly();
    }
  });

  window.toggleV135ChromeDock = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (cbState.open) { window.closeV135ChromeDock(); return; }
    cbState.open = true;
    renderAll();
    var btn = document.getElementById("v135ChromeBtn");
    if (btn) btn.classList.add("active");
    syncWorkspaceLayout();
  };

  window.closeV135ChromeDock = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    cbState.open = false;
    var btn = document.getElementById("v135ChromeBtn");
    if (btn) btn.classList.remove("active");
    syncWorkspaceLayout();
  };

  window.v135SetWidth = function(pct, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    cbState.widthPct = Math.max(25, Math.min(100, Number(pct) || 30));
    savePrefs();
    syncWorkspaceLayout();
    renderHeadOnly();
  };

  window.v135ToggleMode = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    cbState.mode = (cbState.mode === "proxy") ? "direct" : "proxy";
    savePrefs();
    toast(cbState.mode === "proxy" ? "🛡️ वीपीएस प्रॉक्सी अनलॉक मोड चालू" : "⚡ सीधा एम्बेड मोड चालू");
    renderAll();
  };

  window.v135GoFromBar = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var inp = document.getElementById("v135UrlInp");
    if (!inp) return;
    navigateTab(inp.value);
  };

  window.v135OpenQuickSite = function(idx, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var s = QUICK_SITES[idx];
    if (!s) return;
    navigateTab(s.url, s.mode || "proxy");
  };

  window.v135NewTab = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (cbState.tabs.length >= 6) { toast("अधिकतम 6 टैब एक साथ खुल सकते हैं"); return; }
    var nt = makeNewTab("", "नया टैब");
    cbState.tabs.push(nt);
    cbState.activeTabId = nt.id;
    renderAll();
  };

  window.v135SwitchTab = function(tid, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    cbState.activeTabId = tid;
    renderAll();
  };

  window.v135CloseTab = function(tid, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    cbState.tabs = cbState.tabs.filter(function(t) { return t.id !== tid; });
    if (!cbState.tabs.length) cbState.tabs.push(makeNewTab("", "नया टैब"));
    if (cbState.activeTabId === tid) cbState.activeTabId = cbState.tabs[cbState.tabs.length - 1].id;
    renderAll();
  };

  window.v135NavBack = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var tab = getActiveTab();
    if (tab.histIdx > 0) {
      tab.histIdx--;
      tab.url = tab.history[tab.histIdx];
      tab.title = shortTitleFromUrl(tab.url);
      renderAll();
    }
  };

  window.v135NavFwd = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var tab = getActiveTab();
    if (tab.histIdx < tab.history.length - 1) {
      tab.histIdx++;
      tab.url = tab.history[tab.histIdx];
      tab.title = shortTitleFromUrl(tab.url);
      renderAll();
    }
  };

  window.v135NavReload = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    renderViewBody();
  };

  window.v135GoHome = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var tab = getActiveTab();
    tab.url = "";
    tab.title = "नया टैब";
    renderAll();
  };

  window.v135OpenExternal = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var tab = getActiveTab();
    var u = tab.url || "https://www.google.com";
    try { window.open(u, "_blank", "noopener"); } catch (e) { window.location.href = u; }
  };

  window.addEventListener("resize", function() { if (cbState.open) syncWorkspaceLayout(); }, { passive: true });
  window.addEventListener("orientationchange", function() { setTimeout(function() { if (cbState.open) syncWorkspaceLayout(); }, 200); }, { passive: true });

  loadPrefs();
})();
