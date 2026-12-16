const CACHE_NAME = "dsm-prime-pwa-v69";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=69",
  "./chart_engine.js?v=69",
  "./wallet_replay.js?v=69",
  "./option_split.js?v=69",
  "./dsmautobot_brain.js?v=69",
  "./tools_news.js?v=69",
  "./broker_pro.js?v=69",
  "./tax_14tf_vps.js?v=69",
  "./manifest.json",
  "./icon-192.png?v=69",
  "./icon-512.png?v=69"
];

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

  /* Live API calls always go straight to network */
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

  /* 1. Versioned JS / CSS / Images / LightweightCharts CDN -> CACHE-FIRST (Instant <0.2s boot!) + Background Revalidate */
  const isStaticAsset =
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".svg") ||
    url.hostname.indexOf("jsdelivr.net") !== -1 ||
    url.hostname.indexOf("unpkg.com") !== -1;

  if (isStaticAsset) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) {
          /* Silent background refresh without blocking startup */
          fetch(event.request).then((resp) => {
            if (resp && resp.status === 200) {
              caches.open(CACHE_NAME).then((c) => c.put(event.request, resp.clone())).catch(() => {});
            }
          }).catch(() => {});
          return cached;
        }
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

  /* 2. Navigation (index.html) & manifest.json -> Fast 800ms Network Race vs Instant Cache (NEVER stalls 5-10s!) */
  const isNavOrManifest =
    event.request.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".json");

  if (isNavOrManifest) {
    event.respondWith(
      fetchWithTimeout(new Request(event.request.url, { cache: "no-store" }), 800)
        .then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone)).catch(() => {});
          }
          return resp;
        })
        .catch(() =>
          caches.match(event.request).then((cached) => {
            if (cached) {
              /* Refresh in background so next open has newest version */
              fetch(new Request(event.request.url, { cache: "no-store" })).then((r2) => {
                if (r2 && r2.status === 200) {
                  caches.open(CACHE_NAME).then((c) => c.put(event.request, r2.clone())).catch(() => {});
                }
              }).catch(() => {});
              return cached;
            }
            return fetch(event.request).catch(() => caches.match("./index.html"));
          })
        )
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((r) => r || fetch(event.request))
  );
});
