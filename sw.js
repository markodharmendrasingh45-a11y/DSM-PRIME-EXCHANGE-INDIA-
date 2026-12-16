const CACHE_NAME = "dsm-prime-pwa-v70";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./autobot.html",
  "./replay.html",
  "./real.html",
  "./style.css?v=70",
  "./chart_engine.js?v=70",
  "./wallet_replay.js?v=70",
  "./option_split.js?v=70",
  "./dsmautobot_brain.js?v=70",
  "./tools_news.js?v=70",
  "./broker_pro.js?v=70",
  "./tax_14tf_vps.js?v=70",
  "./manifest.json",
  "./icon-192.png?v=70",
  "./icon-512.png?v=70"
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

  /* Instant Cache-First for ALL 4 HTML files when navigating with ?nav=1 (Zero lag window switch!) */
  const isInternalSwitch = url.searchParams && url.searchParams.get("nav") === "1";
  const cleanUrl = url.origin + url.pathname;
  if (isInternalSwitch && url.pathname.endsWith(".html")) {
    event.respondWith(
      caches.match(cleanUrl).then((cached) => {
        if (cached) {
          fetch(cleanUrl).then((r) => {
            if (r && r.status === 200) caches.open(CACHE_NAME).then((c) => c.put(cleanUrl, r.clone())).catch(() => {});
          }).catch(() => {});
          return cached;
        }
        return fetch(event.request).then((r) => {
          if (r && r.status === 200) caches.open(CACHE_NAME).then((c) => c.put(cleanUrl, r.clone())).catch(() => {});
          return r;
        });
      })
    );
    return;
  }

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

  const isNavOrManifest =
    event.request.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".json");

  if (isNavOrManifest) {
    event.respondWith(
      fetchWithTimeout(new Request(cleanUrl, { cache: "no-store" }), 750)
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
