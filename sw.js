const CACHE_NAME = "dsm-prime-pwa-v97";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./badge-96.png",
  "./notification_banner.png",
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
  "./35_pro_notifications.js",
  "./36_dsm_voice_studio.js",
  "./37_dsm_yellow_trend_rail.js",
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

  /* v87 Fix: NEVER intercept VPS bridge, /api/, Delta, or Binance calls in Service Worker (eliminates fake 'ऑफलाइन स्थिति'!) */
  if (
    url.origin !== self.location.origin ||
    url.pathname.indexOf("/api/") !== -1 ||
    url.hostname.indexOf("delta") !== -1 ||
    url.hostname.indexOf("binance") !== -1 ||
    url.hostname.indexOf("trycloudflare") !== -1
  ) {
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


/* ================= v97 ON-DEVICE 800x400 LIVE DATA BANNER CARD + PREF SYNC + DEDUP ================= */
const V97_PREF_CACHE = "dsm-v97-prefs";
const V97_PREF_URL = "/__v97_banner_pref__";

async function v97IsBannerCardEnabled() {
  try {
    const c = await caches.open(V97_PREF_CACHE);
    const r = await c.match(V97_PREF_URL);
    if (r) {
      const j = await r.json();
      if (j && typeof j.bannerCard === "boolean") return j.bannerCard;
    }
  } catch (e) {}
  return true;
}

async function v97SetBannerCardEnabled(flag) {
  try {
    const c = await caches.open(V97_PREF_CACHE);
    await c.put(V97_PREF_URL, new Response(JSON.stringify({ bannerCard: !!flag }), {
      headers: { "Content-Type": "application/json" }
    }));
  } catch (e) {}
}

function v97ArrayBufToB64(ab) {
  const bytes = new Uint8Array(ab);
  let bin = "";
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + chunk, bytes.length)));
  }
  return btoa(bin);
}

function v97RoundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function v97FitText(ctx, text, maxW) {
  let s = String(text || "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (ctx.measureText(s).width <= maxW) return s;
  while (s.length > 4 && ctx.measureText(s + "...").width > maxW) {
    s = s.slice(0, -1);
  }
  return s + "...";
}

function v97BuildFallbackCard(data) {
  const bodyLines = String(data.body || "").split("\n").map((x) => x.trim()).filter(Boolean);
  return Object.assign({
    style: String(data.style || data.kind || "trade_flip"),
    pnl_ok: null,
    badge: "DSM LIVE ALERT",
    sym: "ETHUSD",
    pnl: String(data.title || "DSM PRIME EXCHANGE INDIA").slice(0, 44),
    exit_line: bodyLines[0] || "",
    entry_line: bodyLines[1] || "",
    fee_line: bodyLines[2] || "24x7 प्रोफेशनल अलर्ट",
    candle_line: bodyLines[4] || bodyLines[3] || "",
    reason_line: bodyLines[5] || bodyLines[0] || String(data.body || "").slice(0, 110),
    date_hi: String(data.ist_time || ""),
    time_hi: "",
    speed: "24x7 लाइव"
  });
}

async function v97LoadCrestBitmap() {
  try {
    let resp = await caches.match("./icon-192.png");
    if (!resp) resp = await fetch("./icon-192.png");
    if (resp && resp.ok) {
      const blob = await resp.blob();
      if (typeof createImageBitmap === "function") {
        return await createImageBitmap(blob);
      }
    }
  } catch (e) {}
  return null;
}

async function v97RenderLiveBannerDataUrl(data) {
  if (typeof OffscreenCanvas === "undefined") return null;
  try {
    const W = 800, H = 400;
    const canvas = new OffscreenCanvas(W, H);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const card = (data && data.card && typeof data.card === "object") ? data.card : v97BuildFallbackCard(data || {});
    const style = String(card.style || "trade_flip");

    let accent = "#FFE047";
    let accentBg = "rgba(255,224,71,0.14)";
    if (style === "trade_flip") {
      if (card.pnl_ok === true) { accent = "#00FFAA"; accentBg = "rgba(0,255,170,0.14)"; }
      else if (card.pnl_ok === false) { accent = "#FF4D6A"; accentBg = "rgba(255,77,106,0.16)"; }
    } else if (style === "custom_candle") {
      accent = "#00E5FF"; accentBg = "rgba(0,229,255,0.14)";
    } else if (style === "custom_price") {
      accent = "#C084FC"; accentBg = "rgba(192,132,252,0.16)";
    }

    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#02050C");
    bgGrad.addColorStop(0.5, "#070D1B");
    bgGrad.addColorStop(1, "#02050C");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(212,175,55,0.07)";
    ctx.lineWidth = 1;
    for (let gx = 48; gx < W - 40; gx += 64) {
      ctx.beginPath(); ctx.moveTo(gx, 20); ctx.lineTo(gx, H - 20); ctx.stroke();
    }
    for (let gy = 36; gy < H - 24; gy += 52) {
      ctx.beginPath(); ctx.moveTo(36, gy); ctx.lineTo(W - 36, gy); ctx.stroke();
    }

    v97RoundRect(ctx, 26, 14, W - 52, H - 28, 18);
    ctx.strokeStyle = "#D4AF37";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    v97RoundRect(ctx, 34, 22, W - 68, H - 44, 13);
    ctx.strokeStyle = "rgba(255,224,71,0.28)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const L = 48, R = W - 48, IW = R - L;

    const crestBmp = await v97LoadCrestBitmap();
    if (crestBmp) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(L + 26, 57, 25, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(crestBmp, L + 1, 32, 50, 50);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(L + 26, 57, 26, 0, Math.PI * 2);
      ctx.strokeStyle = "#FFE047";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const brandX = crestBmp ? (L + 64) : L;
    ctx.fillStyle = "#FFE047";
    ctx.font = "900 22px sans-serif";
    ctx.fillText("DSM PRIME EXCHANGE INDIA", brandX, 54);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 12px sans-serif";
    ctx.fillText("DS MARKO RBMTH5S COMPANY  |  24x7 VERIFIED REPORT", brandX, 74);

    const badgeTxt = String(card.badge || "LIVE ALERT");
    ctx.font = "900 14px sans-serif";
    const bw = Math.min(220, Math.max(120, ctx.measureText(badgeTxt).width + 26));
    v97RoundRect(ctx, R - bw, 38, bw, 34, 17);
    ctx.fillStyle = accentBg;
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textAlign = "center";
    ctx.fillText(v97FitText(ctx, badgeTxt, bw - 16), R - bw * 0.5, 60);
    ctx.textAlign = "left";

    ctx.strokeStyle = "rgba(212,175,55,0.45)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(L, 90); ctx.lineTo(R, 90); ctx.stroke();

    const gap = 12;
    const leftW = Math.round(IW * 0.44);
    const rightW = IW - leftW - gap;
    const r2Y = 100, r2H = 82;

    v97RoundRect(ctx, L, r2Y, leftW, r2H, 11);
    ctx.fillStyle = "rgba(4,10,22,0.92)";
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 12px sans-serif";
    ctx.fillText(style === "trade_flip" ? "1. शुद्ध लाभ / हानि (शुल्क सहित)" : "1. मुख्य सिग्नल व लाइव भाव", L + 12, r2Y + 22);
    ctx.fillStyle = accent;
    ctx.font = "900 22px sans-serif";
    ctx.fillText(v97FitText(ctx, card.pnl || "--", leftW - 24), L + 12, r2Y + 55);
    ctx.fillStyle = "#CBD5E1";
    ctx.font = "700 11.5px sans-serif";
    ctx.fillText(v97FitText(ctx, String(card.sym || "ETHUSD") + " · डेल्टा एक्सचेंज इंडिया", leftW - 24), L + 12, r2Y + 74);

    const rx = L + leftW + gap;
    v97RoundRect(ctx, rx, r2Y, rightW, r2H, 11);
    ctx.fillStyle = "rgba(4,10,22,0.92)";
    ctx.fill();
    ctx.strokeStyle = "#263449";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = "#7CE8FF";
    ctx.font = "700 12px sans-serif";
    ctx.fillText("2. एंट्री व एग्ज़िट विवरण", rx + 12, r2Y + 22);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "800 14.5px sans-serif";
    ctx.fillText(v97FitText(ctx, card.exit_line || "--", rightW - 24), rx + 12, r2Y + 46);
    ctx.fillStyle = "#00FFAA";
    ctx.font = "800 14.5px sans-serif";
    ctx.fillText(v97FitText(ctx, card.entry_line || "--", rightW - 24), rx + 12, r2Y + 70);

    const r3Y = 192, r3H = 70;
    const feeW = Math.round(IW * 0.40);
    const canW = IW - feeW - gap;

    v97RoundRect(ctx, L, r3Y, feeW, r3H, 10);
    ctx.fillStyle = "rgba(4,10,22,0.92)";
    ctx.fill();
    ctx.strokeStyle = "#263449";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = "#FFE047";
    ctx.font = "700 12px sans-serif";
    ctx.fillText("3. कुल शुल्क (ब्रोकरेज + 18% GST)", L + 12, r3Y + 22);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 15px sans-serif";
    ctx.fillText(v97FitText(ctx, card.fee_line || "0.05% + 18% GST", feeW - 24), L + 12, r3Y + 50);

    const cx = L + feeW + gap;
    v97RoundRect(ctx, cx, r3Y, canW, r3H, 10);
    ctx.fillStyle = "rgba(4,10,22,0.92)";
    ctx.fill();
    ctx.strokeStyle = "#263449";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = "#00E5FF";
    ctx.font = "700 12px sans-serif";
    ctx.fillText("4. बंद कैंडल पहचान व भाव", cx + 12, r3Y + 22);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "800 13.5px sans-serif";
    ctx.fillText(v97FitText(ctx, card.candle_line || "पक्की बंद कैंडल", canW - 24), cx + 12, r3Y + 50);

    const r4Y = 272, r4H = 56;
    v97RoundRect(ctx, L, r4Y, IW, r4H, 10);
    ctx.fillStyle = "rgba(18,16,8,0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,224,71,0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = "#FFE047";
    ctx.font = "700 11.5px sans-serif";
    ctx.fillText("5. ट्रेड कारण / कस्टम संदेश", L + 12, r4Y + 19);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "800 14px sans-serif";
    ctx.fillText(v97FitText(ctx, card.reason_line || data.body || "", IW - 24), L + 12, r4Y + 43);

    const r5Y = 338, r5H = 30;
    v97RoundRect(ctx, L, r5Y, IW, r5H, 8);
    ctx.fillStyle = "rgba(6,14,28,0.95)";
    ctx.fill();
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#FFE047";
    ctx.font = "800 13px sans-serif";
    ctx.fillText(v97FitText(ctx, "दिन व तारीख: " + (card.date_hi || data.ist_time || ""), IW * 0.48), L + 12, r5Y + 20);

    ctx.fillStyle = "#7CE8FF";
    ctx.textAlign = "center";
    ctx.fillText(v97FitText(ctx, card.time_hi ? ("समय: " + card.time_hi) : "", IW * 0.28), L + IW * 0.64, r5Y + 20);

    ctx.fillStyle = "#00FFAA";
    ctx.textAlign = "right";
    ctx.fillText(v97FitText(ctx, "रफ़्तार: " + (card.speed || "24x7"), IW * 0.24), R - 12, r5Y + 20);
    ctx.textAlign = "left";

    const blob = await canvas.convertToBlob({ type: "image/png" });
    const ab = await blob.arrayBuffer();
    return "data:image/png;base64," + v97ArrayBufToB64(ab);
  } catch (e) {
    return null;
  }
}

self.addEventListener("message", (event) => {
  const d = event && event.data;
  if (d && d.type === "DSM_SET_BANNER_PREF") {
    event.waitUntil(v97SetBannerCardEnabled(!!d.enabled));
  }
});

self.addEventListener("push", (event) => {
  let data = Object.assign({
    title: "⚡ DSM PRIME EXCHANGE INDIA अलर्ट",
    body: "नया ट्रेड या सिग्नल अपडेट प्राप्त हुआ",
    tag: "dsm_live_alert"
  });
  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") Object.assign(data, parsed);
    }
  } catch (e) {
    try { if (event.data) data.body = event.data.text(); } catch (e2) {}
  }

  event.waitUntil(
    (async () => {
      const wantBanner = await v97IsBannerCardEnabled();
      let dynImg = null;
      if (wantBanner) {
        dynImg = await v97RenderLiveBannerDataUrl(data);
      }

      const collapsedBody = (dynImg && data.card)
        ? ((data.card.sym || "ETHUSD") + " | " + (data.card.pnl || "") + " | नीचे खींचकर पूरा लाइव बैनर कार्ड देखें")
        : (data.body || "");

      const notifOpts = Object.assign({
        body: collapsedBody,
        icon: data.icon || "./icon-192.png",
        badge: data.badge || "./badge-96.png",
        tag: data.tag || ("dsm_" + Date.now()),
        renotify: true,
        silent: false,
        timestamp: Date.now(),
        vibrate: [200, 70, 200, 70, 280],
        data: data
      });
      if (dynImg) notifOpts.image = dynImg;

      await Promise.all([
        self.registration.showNotification(data.title || "DSM PRIME EXCHANGE INDIA", notifOpts),
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
          for (let i = 0; i < list.length; i++) {
            try { list[i].postMessage({ type: "DSM_PUSH_SHOWN", id: data.id || "" }); } catch (e) {}
          }
        }).catch(() => {})
      ]);
    })()
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const oldKey = event.oldSubscription && event.oldSubscription.options && event.oldSubscription.options.applicationServerKey;
        if (oldKey) {
          await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: oldKey });
        }
        const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        for (let i = 0; i < list.length; i++) {
          try { list[i].postMessage({ type: "DSM_PUSH_RESUB_NEEDED" }); } catch (e) {}
        }
      } catch (e) {}
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (let i = 0; i < list.length; i++) {
        if ("focus" in list[i]) return list[i].focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow("./");
    })
  );
});
