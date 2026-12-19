/* DSM PRIME EXCHANGE INDIA v135 — ISOLATED PLUGIN MODULE 39: 39_dsm_layout_lock_noborder.js */
/* Rock-Solid Permanent Layout Lock + Complete Green Border Removal:
   - Eliminates ALL neon green borders/outlines/glows around #stage and split panes permanently
   - Locks html, body, #stage & #leftPatti to a steady fixed pixel height per orientation
   - Blocks vertical layout jumping on Android Back Gesture, Notification Center pull, or empty taps */
(function() {
  "use strict";
  if (window.__dsmV128LayoutLocked) return;
  window.__dsmV128LayoutLocked = true;

  /* 1. Purge all retired AI Builder localStorage keys & leftover floating undo pills (fixes Illegal return / stale overrides!) */
  try {
    var deadLs = ["dsm_v114_hot_mods_v1", "dsm_v115_model_lock_v1", "dsm_v118_preset_lock_v1"];
    for (var i = 0; i < deadLs.length; i++) {
      try { if (window.__dsmLS && window.__dsmLS.removeItem) window.__dsmLS.removeItem(deadLs[i]); } catch (e) {}
      try { localStorage.removeItem(deadLs[i]); } catch (e) {}
    }
    var deadEls = ["v113AiBuilderPanel", "v113AiBuilderCss", "v114UndoPill", "v113AiBuilderBtn", "dsmBankPullHandle", "dsmReplayBankPullHandle"];
    for (var j = 0; j < deadEls.length; j++) {
      var elD = document.getElementById(deadEls[j]);
      if (elD && elD.parentNode) elD.parentNode.removeChild(elD);
    }
  } catch (ePurge) {}

  var lockedOrientKey = "";
  var lockedHeightPx = 0;
  var lockedWidthPx = 0;
  var lastResizeCallW = 0;
  var lastResizeCallH = 0;

  function computeStableHeight() {
    var w = window.innerWidth || (document.documentElement ? document.documentElement.clientWidth : 360) || 360;
    var h = window.innerHeight || (document.documentElement ? document.documentElement.clientHeight : 760) || 760;
    return { w: Math.round(w), h: Math.round(h) };
  }

  function applyLockedMetrics(forceReset) {
    var vp = computeStableHeight();
    var orient = (vp.w > vp.h) ? "L" : "P";
    var widthChanged = Math.abs(vp.w - lockedWidthPx) >= 50;
    if (forceReset || orient !== lockedOrientKey || widthChanged || !lockedHeightPx) {
      lockedOrientKey = orient;
      lockedWidthPx = vp.w;
      lockedHeightPx = vp.h;
    } else {
      return false;
    }
    if (document.documentElement && lockedHeightPx > 200) {
      document.documentElement.style.setProperty("--dsm-lock-h", lockedHeightPx + "px");
      document.documentElement.style.setProperty("--dsm-lock-w", lockedWidthPx + "px");
    }
    try { window.scrollTo(0, 0); } catch (e) {}
    return true;
  }

  function injectLockCss() {
    if (document.getElementById("v122LayoutLockCss")) return;
    var st = document.createElement("style");
    st.id = "v122LayoutLockCss";
    st.textContent = [
      "#stage, #stage.pane-focused, #stage.multi-active, #stage.multi-active.pane-focused, #stage:focus, #stage:focus-within {",
      "  border: none !important; outline: none !important; box-shadow: none !important;",
      "}",
      ".mc-pane.pane-focused { border: 1px solid #1E293B !important; outline: none !important; box-shadow: none !important; }",
      "html, body {",
      "  position: fixed !important; inset: 0 !important; width: 100% !important;",
      "  height: var(--dsm-lock-h, 100svh) !important; min-height: var(--dsm-lock-h, 100svh) !important; max-height: var(--dsm-lock-h, 100svh) !important;",
      "  overflow: hidden !important; overscroll-behavior: none !important; margin: 0 !important; padding: 0 !important; background: #000000 !important;",
      "}",
      "#stage:not(.multi-active):not(.v135-dock-open) {",
      "  position: fixed !important; top: 0 !important; left: 0 !important; right: 0 !important; width: 100% !important;",
      "  height: var(--dsm-lock-h, 100svh) !important; min-height: var(--dsm-lock-h, 100svh) !important; max-height: var(--dsm-lock-h, 100svh) !important;",
      "  overflow: hidden !important; transition: none !important; transform: none !important;",
      "}",
      "#stage.multi-active, #stage.v135-dock-open {",
      "  position: fixed !important; right: auto !important; bottom: auto !important;",
      "  min-height: 0 !important; max-height: var(--dsm-lock-h, 100svh) !important;",
      "  overflow: hidden !important; transition: none !important; transform: none !important;",
      "  border-right: 1px solid #334155 !important;",
      "}",
      "#leftPatti, body.mode-real #leftPatti {",
      "  position: fixed !important; top: var(--sat, 0px) !important;",
      "  height: calc(var(--dsm-lock-h, 100svh) - var(--sat, 0px)) !important; max-height: calc(var(--dsm-lock-h, 100svh) - var(--sat, 0px)) !important;",
      "  transition: none !important;",
      "}",
      "#chartHud, body.mode-real #chartHud { top: calc(6px + var(--sat, 0px)) !important; transition: none !important; }",
      "#tvBrandBadge { bottom: 28px !important; transition: none !important; }",
      "#lwChart, #lwChart canvas { outline: none !important; border: none !important; }",
      "/* Permanently hide DSM Bank / DSM Auto SP Bank (clean zero-error removal) */",
      "#leftPatti #pattiSlots #dsmBankPullHandle, #leftPatti #pattiSlots #dsmReplayBankPullHandle, #dsmBankPullHandle, #dsmBankDrawer, #dsmBankBackdrop, #dsmReplayBankPullHandle, #dsmReplayBankDrawer, #dsmReplayBankBackdrop, #dsmautospBankNotif, #v114UndoPill, #v113AiBuilderBtn, #v113AiBuilderPanel { display: none !important; width: 0 !important; height: 0 !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; visibility: hidden !important; pointer-events: none !important; }"
    ].join("\n");
    document.head.appendChild(st);
  }

  function triggerSafeChartResize() {
    var stg = document.getElementById("stage");
    if (!stg) return;
    var cw = stg.clientWidth || 0, ch = stg.clientHeight || 0;
    if (cw > 100 && ch > 100 && (Math.abs(cw - lastResizeCallW) >= 2 || Math.abs(ch - lastResizeCallH) >= 2)) {
      lastResizeCallW = cw; lastResizeCallH = ch;
      if (typeof window.v133ReapplyMultiGeometry === "function") { try { window.v133ReapplyMultiGeometry(); } catch (e) {} }
      if (typeof window.resize === "function") { try { window.resize(); } catch (e) {} }
    }
  }

  function onOrientOrResize() {
    var vp = computeStableHeight();
    var orient = (vp.w > vp.h) ? "L" : "P";
    if (orient !== lockedOrientKey || Math.abs(vp.w - lockedWidthPx) >= 50) {
      setTimeout(function() { if (applyLockedMetrics(true)) triggerSafeChartResize(); }, 180);
    }
  }

  function onVisibilityReturn() {
    if (!document.hidden) {
      if (document.documentElement && lockedHeightPx > 200) {
        document.documentElement.style.setProperty("--dsm-lock-h", lockedHeightPx + "px");
      }
      try { window.scrollTo(0, 0); } catch (e) {}
    }
  }

  try {
    if (window.history && typeof window.history.pushState === "function") {
      if (!window.history.state || !window.history.state.__dsmGuard) {
        window.history.replaceState({ __dsmGuard: 1 }, "", window.location.href);
        window.history.pushState({ __dsmGuard: 2 }, "", window.location.href);
      }
      window.addEventListener("popstate", function() {
        try {
          if (typeof window.dsmCloseAllModalsExcept === "function") window.dsmCloseAllModalsExcept("__none__");
          window.scrollTo(0, 0);
          window.history.pushState({ __dsmGuard: 2 }, "", window.location.href);
        } catch (e) {}
      });
    }
  } catch (eHist) {}

  applyLockedMetrics(true);
  injectLockCss();
  setTimeout(function() { triggerSafeChartResize(); try { window.scrollTo(0, 0); } catch (e) {} }, 320);

  window.addEventListener("orientationchange", onOrientOrResize, { passive: true });
  window.addEventListener("resize", onOrientOrResize, { passive: true });
  document.addEventListener("visibilitychange", onVisibilityReturn, { passive: true });
})();
