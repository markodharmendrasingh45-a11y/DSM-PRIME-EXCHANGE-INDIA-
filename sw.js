const CACHE_NAME = "dsm-prime-pwa-v82";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=82",
  "./chart_engine.js?v=82",
  "./wallet_replay.js?v=82",
  "./option_split.js?v=82",
  "./dsmautobot_brain.js?v=82",
  "./tools_news.js?v=82",
  "./broker_pro.js?v=82",
  "./dsm_pro_core.js?v=82",
  "./tax_14tf_vps.js?v=82",
  "./manifest.json",
  "./icon-192.png?v=82",
  "./icon-512.png?v=82",
  "./founder_sign.png?v=82"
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
        if (cached && isValidStaticResp(url, cached)) {
          fetch(event.request).then((resp) => {
            if (isValidStaticResp(url, resp)) {
              caches.open(CACHE_NAME).then((c) => c.put(event.request, resp.clone())).catch(() => {});
            }
          }).catch(() => {});
          return cached;
        }
        return fetch(event.request).then((resp) => {
          if (isValidStaticResp(url, resp)) {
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
      fetchWithTimeout(new Request(cleanUrl, { cache: "no-store" }), 900)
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
