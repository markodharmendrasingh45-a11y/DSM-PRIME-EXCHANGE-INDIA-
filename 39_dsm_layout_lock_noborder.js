/* DSM PRIME EXCHANGE INDIA v120 — ISOLATED PLUGIN MODULE 39: 39_dsm_layout_lock_noborder.js */
/* Permanent Layout Stability Lock + Green Active Border Removal:
   - Removes the 2.5px neon green border & inset glow on #stage / #stage.pane-focused
   - Locks html, body, #stage & #leftPatti to stable pixel height (--dsm-lock-h) per orientation
   - Prevents Android gesture navigation / notification shade pull / empty taps from making the chart jump up and down */
(function() {
  "use strict";
  var MOD_KEY = "39_dsm_layout_lock_noborder.js";
  window.__dsmModLoaded = window.__dsmModLoaded || {};
  if (window.__dsmModLoaded[MOD_KEY]) return;
  window.__dsmModLoaded[MOD_KEY] = true;

  var lockedOrientKey = "";
  var lockedHeightPx = 0;
  var lockedWidthPx = 0;

  function computeStableHeight() {
    var w = Math.max(window.innerWidth || 0, document.documentElement ? document.documentElement.clientWidth : 0);
    var h = Math.max(window.innerHeight || 0, document.documentElement ? document.documentElement.clientHeight : 0);
    if (window.screen && window.screen.availHeight) {
      /* On standalone PWA, innerHeight is the true usable viewport; avoid shrinking on transient bars */
      if (h > 0 && lockedHeightPx > 0 && Math.abs(w - lockedWidthPx) < 40) {
        /* Same orientation: keep the taller stable baseline so gesture/status bar never pulls layout up/down! */
        return Math.max(lockedHeightPx, h);
      }
    }
    return h || 800;
  }

  function applyLockedMetrics(forceReset) {
    var w = window.innerWidth || (document.documentElement ? document.documentElement.clientWidth : 360);
    var orient = (w > (window.innerHeight || 640)) ? "L" : "P";
    var widthChanged = Math.abs(w - lockedWidthPx) >= 60;

    if (forceReset || orient !== lockedOrientKey || widthChanged || !lockedHeightPx) {
      lockedOrientKey = orient;
      lockedWidthPx = w;
      lockedHeightPx = window.innerHeight || (document.documentElement ? document.documentElement.clientHeight : 800);
    } else {
      /* Ignore small transient height jitter from Android back gesture or notification shade! */
      var curH = window.innerHeight || lockedHeightPx;
      var activeTag = document.activeElement ? String(document.activeElement.tagName || "").toUpperCase() : "";
      var typingNow = (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT");
      if (!typingNow && curH > lockedHeightPx && (curH - lockedHeightPx) <= 120) {
        lockedHeightPx = curH;
      }
    }

    if (document.documentElement && lockedHeightPx > 200) {
      document.documentElement.style.setProperty("--dsm-lock-h", lockedHeightPx + "px");
    }
  }

  function injectLockCss() {
    if (document.getElementById("v120LayoutLockCss")) return;
    var st = document.createElement("style");
    st.id = "v120LayoutLockCss";
    st.textContent = [
      "/* 1. Permanently remove green border & glow from main chart stage */",
      "#stage, #stage.pane-focused, #stage:focus, #stage:focus-within {",
      "  border: none !important;",
      "  outline: none !important;",
      "  box-shadow: none !important;",
      "}",
      "/* 2. Lock root, body, chart stage & left patti to fixed pixel height (ZERO 100dvh jump on back gesture / notification pull!) */",
      "html, body {",
      "  position: fixed !important;",
      "  top: 0 !important;",
      "  left: 0 !important;",
      "  right: 0 !important;",
      "  width: 100% !important;",
      "  height: var(--dsm-lock-h, 100vh) !important;",
      "  min-height: var(--dsm-lock-h, 100vh) !important;",
      "  max-height: var(--dsm-lock-h, 100vh) !important;",
      "  overflow: hidden !important;",
      "  overscroll-behavior: none !important;",
      "  margin: 0 !important;",
      "  padding: 0 !important;",
      "}",
      "#stage {",
      "  position: fixed !important;",
      "  top: 0 !important;",
      "  left: 0 !important;",
      "  right: 0 !important;",
      "  width: 100% !important;",
      "  height: var(--dsm-lock-h, 100vh) !important;",
      "  min-height: var(--dsm-lock-h, 100vh) !important;",
      "  max-height: var(--dsm-lock-h, 100vh) !important;",
      "  overflow: hidden !important;",
      "  transition: none !important;",
      "  transform: none !important;",
      "}",
      "#leftPatti, body.mode-real #leftPatti {",
      "  position: fixed !important;",
      "  top: 0 !important;",
      "  height: var(--dsm-lock-h, 100vh) !important;",
      "  max-height: var(--dsm-lock-h, 100vh) !important;",
      "  transition: none !important;",
      "}",
      "#chartHud, body.mode-real #chartHud {",
      "  transition: none !important;",
      "}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function onOrientOrResize() {
    var w = window.innerWidth || 0;
    var orient = (w > (window.innerHeight || 0)) ? "L" : "P";
    if (orient !== lockedOrientKey || Math.abs(w - lockedWidthPx) >= 60) {
      setTimeout(function() { applyLockedMetrics(true); }, 160);
    }
  }

  function onVisibilityReturn() {
    if (!document.hidden) {
      /* Returning from Notification Center or app switcher: keep exact locked height without jumping */
      if (document.documentElement && lockedHeightPx > 200) {
        document.documentElement.style.setProperty("--dsm-lock-h", lockedHeightPx + "px");
      }
      try { window.scrollTo(0, 0); } catch (e) {}
    }
  }

  applyLockedMetrics(true);
  injectLockCss();
  setTimeout(function() { applyLockedMetrics(false); }, 450);

  window.addEventListener("orientationchange", onOrientOrResize, { passive: true });
  window.addEventListener("resize", onOrientOrResize, { passive: true });
  document.addEventListener("visibilitychange", onVisibilityReturn, { passive: true });

  window.__dsmAiCleanups = window.__dsmAiCleanups || {};
  window.__dsmAiCleanups[MOD_KEY] = function() {
    window.removeEventListener("orientationchange", onOrientOrResize);
    window.removeEventListener("resize", onOrientOrResize);
    document.removeEventListener("visibilitychange", onVisibilityReturn);
    var st = document.getElementById("v120LayoutLockCss");
    if (st && st.parentNode) st.parentNode.removeChild(st);
    if (document.documentElement) document.documentElement.style.removeProperty("--dsm-lock-h");
    window.__dsmModLoaded[MOD_KEY] = false;
  };
})();
