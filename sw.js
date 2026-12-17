const CACHE_NAME = "dsm-prime-pwa-v85";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./founder_sign.png",
  "./01_css_base_calc_news.css",
  "./02_css_toolbar_drawing_orders.css",
  "./03_css_wallet_replay_options.css",
  "./04_css_autobot_broker_tax.css",
  "./05_css_responsive_profiles_pencil.css",
  "./06_css_speaker_card_map_pipeline.css",
  "./07_core_state_symbols.js",
  "./08_orders_delta_math.js",
  "./09_drawing_geometry_oi.js",
  "./10_drawing_toolbar_touch.js",
  "./11_left_toolbar_quicktrade.js",
  "./12_renko_candles_livefeed.js",
  "./13_pencil_freehand_tool.js",
  "./14_wallet_bank_hub.js",
  "./15_replay_bar_engine.js",
  "./16_option_chain_greeks.js",
  "./17_multichart_split_engine.js",
  "./18_orderbook_patterns_operator.js",
  "./19_autochart_strategies.js",
  "./20_autotrade_panel_diary.js",
  "./21_dsmautosp_demo_bot.js",
  "./22_window_manager_broker.js",
  "./23_trendline_draw_clear.js",
  "./24_supertrend_indicator.js",
  "./25_pattern_encyclopedia_splash.js",
  "./26_replay_1y_backtest_engine.js",
  "./27_profiles_master_control.js",
  "./28_hindi_speaker_engine.js",
  "./29_expand_alldevice_card.js",
  "./30_official_rules_passport.js",
  "./31_project_map_backtest_ui.js",
  "./32_replay_intel_vps_updater.js",
  "./33_pipeline_4mode_history.js",
  "./34_calc_usa_news.js",
  "./tax_14tf_vps.js"
];

function isValidStaticResp(url, resp) {
  if (!resp || resp.status !== 200) return false;
  const ct = (resp.headers.get("content-type") || "").toLowerCase();
  if (url.pathname.endsWith(".js") && ct.indexOf("html") !== -1) return false;
  if (url.pathname.endsWith(".css") && ct.indexOf("html") !== -1) return false;
  return true;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (!event || !event.data) return;
  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (event.data.type === "PURGE_CACHE") {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
  }
});

function fetchWithTimeout(req, ms) {
  return new Promise((resolve, reject) => {
    const tid = setTimeout(() => reject(new Error("timeout")), ms);
    fetch(req).then((r) => { clearTimeout(tid); resolve(r); }).catch((e) => { clearTimeout(tid); reject(e); });
  });
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  if (url.pathname.indexOf("/api/") !== -1 || url.hostname.indexOf("delta") !== -1 || url.hostname.indexOf("binance") !== -1) {
    event.respondWith(
      fetch(event.request, { cache: "no-store" }).catch(() =>
        new Response(JSON.stringify({ ok: false, error: "ऑफलाइन स्थिति" }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        })
      )
    );
    return;
  }

  /* v85 Single-File Instant Update Engine: 1800ms Network-First + Background Refresh for slow 4G networks! */
  const isCodeAsset = url.pathname.endsWith(".js") || url.pathname.endsWith(".css");
  if (isCodeAsset && url.origin === self.location.origin) {
    const cleanAssetUrl = url.origin + url.pathname;
    const netPromise = fetch(new Request(cleanAssetUrl, { cache: "no-cache" }))
      .then((resp) => {
        if (isValidStaticResp(url, resp)) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(cleanAssetUrl, clone)).catch(() => {});
          return resp;
        }
        throw new Error("invalid-code-resp");
      });
    event.respondWith(
      Promise.race([
        netPromise,
        new Promise((_, reject) => setTimeout(() => reject(new Error("timeout-1800")), 1800))
      ]).catch(() => {
        netPromise.catch(() => {});
        return caches.match(cleanAssetUrl).then((cached) => {
          if (cached && isValidStaticResp(url, cached)) return cached;
          return caches.match(event.request).then((c2) => c2 || netPromise);
        });
      })
    );
    return;
  }

  /* Images & External CDN Libraries: Cache-First with background refresh */
  const isMediaOrCdn =
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".svg") ||
    url.hostname.indexOf("jsdelivr.net") !== -1 ||
    url.hostname.indexOf("unpkg.com") !== -1;

  if (isMediaOrCdn) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone)).catch(() => {});
          }
          return resp;
        });
      })
    );
    return;
  }

  const cleanUrl = url.origin + url.pathname;
  const isNavOrManifest =
    event.request.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".json");

  if (isNavOrManifest) {
    event.respondWith(
      fetchWithTimeout(new Request(cleanUrl, { cache: "no-store" }), 850)
        .then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(cleanUrl, clone)).catch(() => {});
          }
          return resp;
        })
        .catch(() =>
          caches.match(cleanUrl).then((cached) => {
            if (cached) return cached;
            return fetch(event.request).catch(() => caches.match("./index.html"));
          })
        )
    );
    return;
  }

  event.respondWith(caches.match(event.request).then((r) => r || fetch(event.request)));
});
