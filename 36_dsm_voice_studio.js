/* DSM PRIME EXCHANGE INDIA v92 — PLUGIN MODULE 36: 36_dsm_voice_studio.js */
/* 100% Isolated DSM Voice Studio:
   - Free Premium Neural Hindi AI Voice (Madhur Male / Swara Female via Mumbai VPS)
   - Built-In Mic Recorder for User's Own Voice (6 Dedicated Slots, IndexedDB + VPS Vault)
   - Real-Time Web Audio Studio Voice Modifier (Noise Clean, Bass/Depth, Clarity, Speed, Pitch, Presets)
   - Optional Private AI Voice Cloning Slot (1-Tap Clone from Recorded Sample)
   - 3-Layer Failsafe Playback Chain: Clone / Neural AI -> Local Hindi Voice (Never Silent!) */
(function() {
  "use strict";

  var V92_CFG_KEY = "dsm_v92_voice_studio_cfg_v1";
  var V92_IDB_NAME = "dsm_v92_voice_clips_db";
  var V92_IDB_STORE = "clips";

  var V92_SLOTS = [
    { id: "signal_buy",   name: "⚡ 10m बाय सिग्नल (₹0 मुफ़्त)",      hint: "जैसे: 10 मिनट कैंडल बंद हुई, बाय सिग्नल आ गया है" },
    { id: "signal_sell",  name: "🔻 10m सेल सिग्नल (₹0 मुफ़्त)",      hint: "जैसे: 10 मिनट कैंडल बंद हुई, सेल सिग्नल आ गया है" },
    { id: "trade_entry",  name: "🚀 नया ट्रेड एंट्री (₹0 मुफ़्त)",     hint: "जैसे: डीएसएम ऑटो एस पी ने नया ट्रेड लगा दिया है" },
    { id: "exit_profit",  name: "✅ मुनाफे में एग्ज़िट (₹0 मुफ़्त)",   hint: "जैसे: बधाई हो, ट्रेड मुनाफे में बंद हुआ है" },
    { id: "exit_loss",    name: "🛡️ नुकसान में एग्ज़िट (₹0 मुफ़्त)",  hint: "जैसे: ट्रेड नियम के अनुसार बंद हो गया है" },
    { id: "target_hit",   name: "🏆 100% मुनाफा लक्ष्य (₹0 मुफ़्त)",   hint: "जैसे: शानदार, 100 प्रतिशत लाभ लक्ष्य पूरा हो गया है" },
    { id: "welcome_app",  name: "👋 ऐप स्वागत संदेश (₹0 मुफ़्त)",     hint: "जैसे: स्वागत है धर्मेंद्र जी, DSM PRIME EXCHANGE INDIA तैयार है" },
    { id: "market_brief", name: "📢 निजी बाज़ार संदेश (₹0 मुफ़्त)",    hint: "कोई भी निजी रिमाइंडर या ट्रेडिंग नियम अपनी आवाज़ में" },
    { id: "sample_clone", name: "🧬 क्लोनिंग नमूना (30-60s · वैकल्पिक)", hint: "केवल इलेवनलैब्स पेड क्लोनिंग के लिए 30-60 सेकंड हिंदी बोलें" }
  ];

  var v92State = {
    open: false,
    full: false,
    recSlot: null,
    recStartTs: 0,
    recTimer: null,
    mediaRec: null,
    mediaStream: null,
    recChunks: [],
    vpsStatus: { edge_tts_ready: false, clone_key_saved: false, clone_voice_id: "", clone_voice_name: "", saved_clips: {}, cache_files: 0, cache_mb: 0 },
    localClips: {},
    elVoices: [],
    elLoadErr: "",
    memAudioCache: {},
    memAudioOrder: [],
    audioCtx: null,
    activeSrc: null,
    speakSessionId: 0,
    cfg: {
      engine: "ai_male",
      geminiVoice: "Kore",
      useMyClipsOnAlert: true,
      preset: "boss",
      bassDb: 6,
      clarityDb: 4,
      noiseClean: true,
      speed: 0.98,
      pitch: 0.96
    }
  };

  function v92Esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function v92LoadCfg() {
    try {
      var raw = JSON.parse((window.__dsmLS && window.__dsmLS.getItem(V92_CFG_KEY)) || "null");
      if (raw && typeof raw === "object") Object.assign(v92State.cfg, raw);
    } catch (e) {}
  }

  function v92SaveCfg() {
    try {
      if (window.__dsmLS) window.__dsmLS.setItem(V92_CFG_KEY, JSON.stringify(v92State.cfg));
    } catch (e) {}
  }

  function v92OpenIdb() {
    return new Promise(function(resolve, reject) {
      if (!window.indexedDB) { reject(new Error("no idb")); return; }
      try {
        var req = window.indexedDB.open(V92_IDB_NAME, 1);
        req.onupgradeneeded = function(ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains(V92_IDB_STORE)) db.createObjectStore(V92_IDB_STORE, { keyPath: "id" });
        };
        req.onsuccess = function() { resolve(req.result); };
        req.onerror = function() { reject(req.error || new Error("idb err")); };
      } catch (e) { reject(e); }
    });
  }

  function v92IdbPut(slot, obj) {
    v92State.localClips[slot] = obj;
    return v92OpenIdb().then(function(db) {
      return new Promise(function(resolve) {
        var tx = db.transaction(V92_IDB_STORE, "readwrite");
        tx.objectStore(V92_IDB_STORE).put({ id: slot, b64: obj.b64, mime: obj.mime, sizeKb: obj.sizeKb, updatedAt: obj.updatedAt });
        tx.oncomplete = function() { resolve(true); };
        tx.onerror = function() { resolve(false); };
      });
    }).catch(function() { return false; });
  }

  function v92IdbDel(slot) {
    delete v92State.localClips[slot];
    return v92OpenIdb().then(function(db) {
      return new Promise(function(resolve) {
        var tx = db.transaction(V92_IDB_STORE, "readwrite");
        tx.objectStore(V92_IDB_STORE).delete(slot);
        tx.oncomplete = function() { resolve(true); };
        tx.onerror = function() { resolve(false); };
      });
    }).catch(function() { return false; });
  }

  function v92IdbLoadAll() {
    return v92OpenIdb().then(function(db) {
      return new Promise(function(resolve) {
        var tx = db.transaction(V92_IDB_STORE, "readonly");
        var req = tx.objectStore(V92_IDB_STORE).getAll();
        req.onsuccess = function() {
          var rows = req.result || [];
          for (var i = 0; i < rows.length; i++) {
            var r = rows[i];
            if (r && r.id && r.b64) {
              v92State.localClips[r.id] = { b64: r.b64, mime: r.mime || "audio/webm", sizeKb: r.sizeKb || 0, updatedAt: r.updatedAt || "" };
            }
          }
          resolve(true);
        };
        req.onerror = function() { resolve(false); };
      });
    }).catch(function() { return false; });
  }

  function v92GetBridgeCreds() {
    var base = "", tok = "DSM2026";
    try {
      if (typeof brokerState !== "undefined" && brokerState) {
        if (brokerState.url) base = String(brokerState.url).trim().replace(/\/+$/, "");
        if (brokerState.token) tok = String(brokerState.token).trim();
      }
      if (!base && window.__dsmLS) {
        var sBk = JSON.parse(window.__dsmLS.getItem("dsm_delta_broker_v1") || "null");
        if (sBk && sBk.url) base = String(sBk.url).trim().replace(/\/+$/, "");
        if (sBk && sBk.token) tok = String(sBk.token).trim();
      }
    } catch (e) {}
    return { base: base, tok: tok };
  }

  function v92ApiJson(path, method, bodyObj) {
    var c = v92GetBridgeCreds();
    if (!c.base) return Promise.reject(new Error("वीपीएस जुड़ा नहीं है"));
    var hdrs = { "Content-Type": "application/json" };
    if (c.tok) hdrs["X-Bridge-Token"] = c.tok;
    var opts = { method: method || "GET", headers: hdrs, cache: "no-store" };
    if (bodyObj !== undefined && bodyObj !== null) opts.body = JSON.stringify(bodyObj);
    return fetch(c.base + path, opts).then(function(r) { return r.json(); });
  }

  function v92GetAudioCtx() {
    if (!v92State.audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) v92State.audioCtx = new AC();
    }
    if (v92State.audioCtx && v92State.audioCtx.state === "suspended") {
      try { v92State.audioCtx.resume(); } catch (e) {}
    }
    return v92State.audioCtx;
  }

  function v92B64ToArrayBuffer(b64) {
    var clean = String(b64 || "");
    if (clean.indexOf(",") !== -1 && clean.indexOf("data:") === 0) clean = clean.split(",")[1];
    var bin = atob(clean);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function v92PlayArrayBufferStudioFX(arrBuf, sessionId, applySpeedPitch) {
    return new Promise(function(resolve) {
      var ctx = v92GetAudioCtx();
      if (!ctx || !arrBuf || arrBuf.byteLength < 64) { resolve(false); return; }
      var copyBuf = arrBuf.slice(0);
      ctx.decodeAudioData(copyBuf).then(function(decoded) {
        if (sessionId && sessionId !== v92State.speakSessionId) { resolve(false); return; }
        var src = ctx.createBufferSource();
        src.buffer = decoded;
        var c = v92State.cfg;
        var spd = Math.max(0.75, Math.min(1.35, Number(c.speed || 1.0)));
        var pit = Math.max(0.80, Math.min(1.25, Number(c.pitch || 1.0)));
        if (applySpeedPitch) {
          src.playbackRate.value = Number((spd * pit).toFixed(3));
        } else {
          src.playbackRate.value = Number(Math.max(0.80, Math.min(1.30, spd)).toFixed(3));
        }

        var node = src;
        if (c.noiseClean) {
          var hp = ctx.createBiquadFilter();
          hp.type = "highpass";
          hp.frequency.value = 105;
          hp.Q.value = 0.7;
          node.connect(hp);
          node = hp;
        }
        var bassDb = Number(c.bassDb || 0);
        if (Math.abs(bassDb) >= 0.5) {
          var low = ctx.createBiquadFilter();
          low.type = "lowshelf";
          low.frequency.value = 155;
          low.gain.value = Math.max(-6, Math.min(12, bassDb));
          node.connect(low);
          node = low;
        }
        var clarDb = Number(c.clarityDb || 0);
        if (clarDb >= 0.5) {
          var mid = ctx.createBiquadFilter();
          mid.type = "peaking";
          mid.frequency.value = 3200;
          mid.Q.value = 1.1;
          mid.gain.value = Math.max(0, Math.min(8, clarDb));
          node.connect(mid);
          node = mid;
        }
        if (c.noiseClean || bassDb > 2 || clarDb > 2) {
          var comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -18;
          comp.knee.value = 18;
          comp.ratio.value = 3.5;
          comp.attack.value = 0.008;
          comp.release.value = 0.16;
          node.connect(comp);
          node = comp;
        }
        var outGain = ctx.createGain();
        outGain.gain.value = 1.15;
        node.connect(outGain);
        outGain.connect(ctx.destination);

        v92State.activeSrc = src;
        src.onended = function() {
          if (v92State.activeSrc === src) v92State.activeSrc = null;
          resolve(true);
        };
        src.start(0);
      }).catch(function() {
        resolve(false);
      });
    });
  }

  function v92CachePut(key, buf) {
    if (!buf || buf.byteLength < 64) return;
    if (!v92State.memAudioCache[key]) v92State.memAudioOrder.push(key);
    v92State.memAudioCache[key] = buf;
    if (v92State.memAudioOrder.length > 35) {
      var oldK = v92State.memAudioOrder.shift();
      delete v92State.memAudioCache[oldK];
    }
  }

  function v92FetchTtsChunk(segText, overrideEng, overrideGemVoice) {
    var c = v92State.cfg;
    var eng = overrideEng || c.engine || "ai_male";
    if (eng === "local") return Promise.resolve(null);
    var gVoice = overrideGemVoice || c.geminiVoice || "Kore";
    var ratePct = Math.round((Number(c.speed || 1.0) - 1.0) * 100);
    var pitchHz = Math.round((Number(c.pitch || 1.0) - 1.0) * 60);
    var cKey = eng + "|" + (eng === "gemini" ? gVoice : "") + "|" + ratePct + "|" + pitchHz + "|" + segText;
    if (v92State.memAudioCache[cKey]) {
      return Promise.resolve(v92State.memAudioCache[cKey]);
    }
    var creds = v92GetBridgeCreds();
    if (!creds.base) return Promise.resolve(null);
    var hdrs = { "Content-Type": "application/json" };
    if (creds.tok) hdrs["X-Bridge-Token"] = creds.tok;
    return fetch(creds.base + "/api/voice/tts", {
      method: "POST",
      headers: hdrs,
      cache: "no-store",
      body: JSON.stringify({ text: segText, engine: eng, voice_name: gVoice, rate_pct: ratePct, pitch_hz: pitchHz })
    }).then(function(resp) {
      var ct = (resp.headers.get("Content-Type") || "").toLowerCase();
      if (!resp.ok || ct.indexOf("audio/") === -1) return null;
      return resp.arrayBuffer().then(function(ab) {
        if (ab && ab.byteLength > 256) {
          v92CachePut(cKey, ab);
          return ab;
        }
        return null;
      });
    }).catch(function() { return null; });
  }

  function v92ChunkHindi(str, maxLen) {
    var lim = maxLen || 220;
    var parts = String(str || "").split(/[।.!?\n·]+/);
    var out = [], cur = "";
    for (var i = 0; i < parts.length; i++) {
      var seg = (parts[i] || "").trim();
      if (!seg) continue;
      if ((cur + " " + seg).trim().length <= lim) {
        cur = cur ? (cur + " " + seg) : seg;
      } else {
        if (cur) out.push(cur);
        if (seg.length > lim) {
          for (var j = 0; j < seg.length; j += lim) out.push(seg.slice(j, j + lim));
          cur = "";
        } else {
          cur = seg;
        }
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  window.v92StopAudio = function() {
    v92State.speakSessionId++;
    if (v92State.activeSrc) {
      try { v92State.activeSrc.onended = null; v92State.activeSrc.stop(); } catch (e) {}
      v92State.activeSrc = null;
    }
  };

  window.v92GetLocalSpeechParams = function() {
    return {
      rate: Math.max(0.75, Math.min(1.35, Number(v92State.cfg.speed || 0.98))),
      pitch: Math.max(0.80, Math.min(1.25, Number(v92State.cfg.pitch || 1.0)))
    };
  };

  window.v92GetVoiceConfig = function() {
    return { engine: v92State.cfg.engine || "ai_male", geminiVoice: v92State.cfg.geminiVoice || "Kore" };
  };

  window.v92SetGeminiVoice = function(voiceName, activateNow) {
    v92State.cfg.geminiVoice = String(voiceName || "Kore").trim();
    if (activateNow !== false) v92State.cfg.engine = "gemini";
    v92SaveCfg();
    try { if (v92State.open) v92RenderPanel(); } catch (e) {}
  };

  window.v92PrewarmText = function(cleanText) {
    try {
      var eng = v92State.cfg.engine || "ai_male";
      if (eng === "local") return;
      var chunks = v92ChunkHindi(String(cleanText || ""), eng === "gemini" ? 135 : 220);
      if (chunks.length) v92FetchTtsChunk(chunks[0]);
    } catch (e) {}
  };

  window.v92PreviewGeminiVoice = function(voiceName, sampleTxt) {
    window.v92StopAudio();
    var sid = v92State.speakSessionId;
    var txt = sampleTxt || "नमस्ते धर्मेंद्र जी, यह आपकी चुनी हुई जेमिनी आवाज़ है। अब आपके पूरे ऐप के हर स्पीकर पर यही आवाज़ सुनाई देगी।";
    return v92FetchTtsChunk(txt, "gemini", voiceName).then(function(buf) {
      if (sid !== v92State.speakSessionId) return false;
      if (!buf) return false;
      return v92PlayArrayBufferStudioFX(buf, sid, false);
    });
  };

  window.v92SpeakWithStudio = function(cleanText, btnEl, onDone, onFallbackLocal) {
    var eng = v92State.cfg.engine || "ai_male";
    if (eng === "local") {
      if (typeof onFallbackLocal === "function") onFallbackLocal();
      return;
    }
    var chunks = v92ChunkHindi(cleanText, eng === "gemini" ? 135 : 220);
    if (!chunks.length) {
      if (typeof onDone === "function") onDone();
      return;
    }
    window.v92StopAudio();
    var sid = v92State.speakSessionId;
    var nextPromise = v92FetchTtsChunk(chunks[0]);

    function playIdx(i) {
      if (sid !== v92State.speakSessionId) return;
      if (i >= chunks.length) {
        if (typeof onDone === "function") onDone();
        return;
      }
      var curP = nextPromise;
      nextPromise = (i + 1 < chunks.length) ? v92FetchTtsChunk(chunks[i + 1]) : null;
      curP.then(function(buf) {
        if (sid !== v92State.speakSessionId) return;
        if (!buf) {
          if (typeof onFallbackLocal === "function") onFallbackLocal(chunks.slice(i).join("। "));
          return;
        }
        v92PlayArrayBufferStudioFX(buf, sid, false).then(function(okPlay) {
          if (sid !== v92State.speakSessionId) return;
          if (!okPlay && typeof onFallbackLocal === "function") {
            onFallbackLocal(chunks.slice(i).join("। "));
            return;
          }
          playIdx(i + 1);
        });
      });
    }
    playIdx(0);
  };

  window.v92PlayRecordedClip = function(slot, onAfter) {
    var local = v92State.localClips[slot];
    var sid = ++v92State.speakSessionId;
    if (local && local.b64) {
      var ab = v92B64ToArrayBuffer(local.b64);
      v92PlayArrayBufferStudioFX(ab, sid, true).then(function(ok) {
        if (typeof onAfter === "function") onAfter(ok);
      });
      return true;
    }
    var vpsHas = v92State.vpsStatus && v92State.vpsStatus.saved_clips && v92State.vpsStatus.saved_clips[slot];
    if (vpsHas) {
      var creds = v92GetBridgeCreds();
      if (creds.base) {
        var hdrs = {};
        if (creds.tok) hdrs["X-Bridge-Token"] = creds.tok;
        fetch(creds.base + "/api/voice/clip/get?slot=" + encodeURIComponent(slot), { headers: hdrs, cache: "no-store" })
          .then(function(r) { return r.ok ? r.arrayBuffer() : null; })
          .then(function(ab) {
            if (!ab) { if (typeof onAfter === "function") onAfter(false); return; }
            v92PlayArrayBufferStudioFX(ab, sid, true).then(function(ok) {
              if (typeof onAfter === "function") onAfter(ok);
            });
          })
          .catch(function() { if (typeof onAfter === "function") onAfter(false); });
        return true;
      }
    }
    if (typeof onAfter === "function") onAfter(false);
    return false;
  };

  window.v92SpeakLiveAlert = function(al) {
    if (!al) return;
    if (typeof window.v98IsVoiceMuted === "function" && window.v98IsVoiceMuted()) return;
    var spkLine = String(al.title || "") + "। " + String(al.body || "");
    var slot = "";
    if (v92State.cfg.useMyClipsOnAlert) {
      if (al.kind === "signal") slot = (al.side === "short") ? "signal_sell" : "signal_buy";
      else if (al.kind === "entry") slot = "trade_entry";
      else if (al.kind === "exit") slot = (Number(al.pnl_inr || 0) >= 0) ? "exit_profit" : "exit_loss";
    }
    var hasClip = slot && (!!v92State.localClips[slot] || !!(v92State.vpsStatus && v92State.vpsStatus.saved_clips && v92State.vpsStatus.saved_clips[slot]));
    if (hasClip) {
      window.v92PlayRecordedClip(slot, function() {
        if (typeof window.dsmSpeakText === "function") window.dsmSpeakText(spkLine, null);
      });
    } else if (typeof window.dsmSpeakText === "function") {
      window.dsmSpeakText(spkLine, null);
    }
  };

  function v92StopMicStream() {
    if (v92State.recTimer) { clearInterval(v92State.recTimer); v92State.recTimer = null; }
    if (v92State.mediaStream) {
      try {
        v92State.mediaStream.getTracks().forEach(function(t) { t.stop(); });
      } catch (e) {}
      v92State.mediaStream = null;
    }
    v92State.mediaRec = null;
    v92State.recSlot = null;
  }

  window.v92ToggleRecordSlot = function(slot, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v92State.recSlot === slot && v92State.mediaRec && v92State.mediaRec.state === "recording") {
      try { v92State.mediaRec.stop(); } catch (e) { v92StopMicStream(); v92RenderPanel(); }
      return;
    }
    if (v92State.mediaRec && v92State.mediaRec.state === "recording") {
      try { v92State.mediaRec.stop(); } catch (e) {}
      v92StopMicStream();
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      if (typeof showSmartToast === "function") showSmartToast("इस ब्राउज़र में माइक रिकॉर्डिंग उपलब्ध नहीं है");
      return;
    }
    window.v92StopAudio();
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    }).then(function(stream) {
      v92State.mediaStream = stream;
      v92State.recSlot = slot;
      v92State.recChunks = [];
      v92State.recStartTs = Date.now();
      var mime = "";
      var cands = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
      for (var i = 0; i < cands.length; i++) {
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(cands[i])) { mime = cands[i]; break; }
      }
      var mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      v92State.mediaRec = mr;
      mr.ondataavailable = function(e) {
        if (e.data && e.data.size > 0) v92State.recChunks.push(e.data);
      };
      mr.onstop = function() {
        var usedMime = mr.mimeType || mime || "audio/webm";
        var blob = new Blob(v92State.recChunks, { type: usedMime });
        v92StopMicStream();
        if (!blob || blob.size < 200) {
          if (typeof showSmartToast === "function") showSmartToast("रिकॉर्डिंग बहुत छोटी थी — फिर से प्रयास करें");
          v92RenderPanel();
          return;
        }
        var rd = new FileReader();
        rd.onloadend = function() {
          var dataUrl = String(rd.result || "");
          var sizeKb = Number((blob.size / 1024).toFixed(1));
          var nowStr = new Date().toLocaleTimeString("hi-IN");
          v92IdbPut(slot, { b64: dataUrl, mime: usedMime, sizeKb: sizeKb, updatedAt: nowStr }).then(function() {
            if (typeof showSmartToast === "function") showSmartToast("🎙️ आवाज़ रिकॉर्ड व स्टूडियो-प्रोसेस तैयार (" + sizeKb + " KB)");
            v92RenderPanel();
            v92ApiJson("/api/voice/clip/save", "POST", { slot: slot, mime: usedMime, audio_b64: dataUrl })
              .then(function(st) {
                if (st && st.ok) v92State.vpsStatus = st;
                v92RenderPanel();
              }).catch(function() {});
          });
        };
        rd.readAsDataURL(blob);
      };
      mr.start(250);
      var maxMs = (slot === "sample_clone") ? 65000 : 15000;
      v92State.recTimer = setInterval(function() {
        var elT = document.getElementById("v92RecTime_" + slot);
        var sec = Math.floor((Date.now() - v92State.recStartTs) / 1000);
        if (elT) elT.textContent = "● " + String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
        if (Date.now() - v92State.recStartTs >= maxMs && v92State.mediaRec && v92State.mediaRec.state === "recording") {
          try { v92State.mediaRec.stop(); } catch (e) {}
        }
      }, 300);
      if (typeof showSmartToast === "function") showSmartToast("🔴 रिकॉर्डिंग चालू — साफ़ आवाज़ में बोलें, फिर रोकें दबाएँ");
      v92RenderPanel();
    }).catch(function() {
      v92StopMicStream();
      if (typeof showSmartToast === "function") showSmartToast("⚠ कृपया क्रोम में माइक की अनुमति चालू करें");
      v92RenderPanel();
    });
  };

  window.v92PreviewSlot = function(slot, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    window.v92PlayRecordedClip(slot, function(ok) {
      if (!ok && typeof showSmartToast === "function") showSmartToast("पहले इस स्लॉट में आवाज़ रिकॉर्ड करें");
    });
  };

  window.v92DeleteSlot = function(slot, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92IdbDel(slot).then(function() {
      v92ApiJson("/api/voice/clip/delete", "POST", { slot: slot }).then(function(st) {
        if (st && st.ok) v92State.vpsStatus = st;
        v92RenderPanel();
      }).catch(function() { v92RenderPanel(); });
      if (typeof showSmartToast === "function") showSmartToast("🗑 रिकॉर्ड आवाज़ हटा दी गई");
    });
  };

  window.v92SetEngine = function(eng, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92State.cfg.engine = eng;
    v92SaveCfg();
    v92RenderPanel();
  };

  window.v92ToggleFlag = function(key, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92State.cfg[key] = !v92State.cfg[key];
    v92SaveCfg();
    v92RenderPanel();
  };

  window.v92ApplyPreset = function(p, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92State.cfg.preset = p;
    if (p === "boss") {
      v92State.cfg.bassDb = 7; v92State.cfg.clarityDb = 4; v92State.cfg.noiseClean = true; v92State.cfg.speed = 0.96; v92State.cfg.pitch = 0.94;
    } else if (p === "anchor") {
      v92State.cfg.bassDb = 2; v92State.cfg.clarityDb = 6; v92State.cfg.noiseClean = true; v92State.cfg.speed = 1.04; v92State.cfg.pitch = 1.02;
    } else {
      v92State.cfg.bassDb = 0; v92State.cfg.clarityDb = 0; v92State.cfg.noiseClean = true; v92State.cfg.speed = 1.00; v92State.cfg.pitch = 1.00;
    }
    v92SaveCfg();
    v92RenderPanel();
  };

  window.v92SetSlider = function(key, val) {
    v92State.cfg[key] = Number(val);
    v92State.cfg.preset = "custom";
    v92SaveCfg();
    var lbl = document.getElementById("v92Val_" + key);
    if (lbl) {
      if (key === "bassDb" || key === "clarityDb") lbl.textContent = (Number(val) > 0 ? "+" : "") + val + " dB";
      else lbl.textContent = Number(val).toFixed(2) + "x";
    }
  };

  window.v92TestVoiceNow = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var sampleTxt = "नमस्ते धर्मेंद्र जी। डी एस एम प्राइम वॉइस स्टूडियो सक्रिय है। 10 मिनट कैंडल बंद होते ही सुपरट्रेंड 1, 1 पर तुरंत एंट्री और एग्ज़िट होगा।";
    if (typeof window.dsmSpeakText === "function") {
      window.dsmSpeakText(sampleTxt, null);
    }
  };

  window.v92CopyEdgeCmd = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var cmd = "pip3 install --break-system-packages edge-tts && systemctl restart dsm-prime.service";
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cmd); } catch (e) {}
    if (typeof showSmartToast === "function") showSmartToast("📋 कमांड कॉपी हो गया — टर्मियस में पेस्ट करके एंटर दबाएँ");
  };

  window.v92SaveCloneConfig = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var kEl = document.getElementById("v92CloneKeyInp");
    var vEl = document.getElementById("v92CloneVidInp");
    var body = { clone_voice_id: vEl ? vEl.value.trim() : "" };
    if (kEl && kEl.value.trim()) body.clone_api_key = kEl.value.trim();
    v92ApiJson("/api/voice/config", "POST", body).then(function(st) {
      if (st && st.ok) {
        v92State.vpsStatus = st;
        if (kEl) kEl.value = "";
        v92RenderPanel();
        if (typeof showSmartToast === "function") showSmartToast("✅ क्लोनिंग कुंजी वीपीएस वॉल्ट में सुरक्षित सेव हो गई");
      } else {
        if (typeof showSmartToast === "function") showSmartToast("⚠ " + ((st && st.error) || "सेव विफल"));
      }
    }).catch(function() {
      if (typeof showSmartToast === "function") showSmartToast("⚠ पहले मुंबई वीपीएस जोड़ें");
    });
  };

  window.v99ClearCloneConfig = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var kEl = document.getElementById("v92CloneKeyInp");
    var vEl = document.getElementById("v92CloneVidInp");
    if (kEl) kEl.value = "";
    if (vEl) vEl.value = "";
    v92State.elVoices = [];
    v92State.elLoadErr = "";
    if (v92State.cfg.engine === "clone") {
      v92State.cfg.engine = "ai_male";
      v92SaveCfg();
    }
    v92ApiJson("/api/voice/config", "POST", {
      clear_clone_key: true,
      clone_voice_id: "",
      clone_voice_name: ""
    }).then(function(st) {
      if (st && st.ok) v92State.vpsStatus = st;
      v92RenderPanel();
      if (typeof showSmartToast === "function") showSmartToast("🗑 क्लोनिंग कुंजी व वॉइस आईडी सुरक्षित हटा दी गई — मुफ़्त मधुर एआई चालू");
    }).catch(function() {
      v92RenderPanel();
      if (typeof showSmartToast === "function") showSmartToast("🗑 स्थानीय डिब्बे साफ़ हो गए (वीपीएस से हटाने हेतु वीपीएस जोड़ें)");
    });
  };

  window.v92RunInstantClone = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (typeof showSmartToast === "function") showSmartToast("🧬 आपकी आवाज़ का एआई क्लोन तैयार हो रहा है...");
    v92ApiJson("/api/voice/clone-now", "POST", { name: "DSM Founder Voice" }).then(function(st) {
      if (st && st.ok) {
        v92State.vpsStatus = st;
        v92State.cfg.engine = "clone";
        v92SaveCfg();
        v92RenderPanel();
        if (typeof showSmartToast === "function") showSmartToast("✅ आपकी असली आवाज़ का एआई क्लोन तैयार — अब सुनकर परखें!");
      } else {
        if (typeof showSmartToast === "function") showSmartToast("⚠ " + ((st && st.error) || "क्लोनिंग विफल"));
      }
    }).catch(function() {
      if (typeof showSmartToast === "function") showSmartToast("⚠ मुंबई वीपीएस से संपर्क नहीं हुआ");
    });
  };

  window.v93LoadElevenVoices = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (typeof showSmartToast === "function") showSmartToast("🔄 इलेवनलैब्स से आवाज़ों की सूची लोड हो रही है...");
    v92ApiJson("/api/voice/elevenlabs-voices", "GET").then(function(res) {
      if (res && res.ok && Array.isArray(res.voices)) {
        v92State.elVoices = res.voices;
        v92State.elLoadErr = "";
        v92RenderPanel();
        if (typeof showSmartToast === "function") showSmartToast("✅ इलेवनलैब्स की " + res.voices.length + " आवाज़ें लोड हो गईं — 1 टैप में चुनें!");
      } else {
        v92State.elLoadErr = (res && res.error) || "सूची लोड नहीं हुई";
        v92RenderPanel();
        if (typeof showSmartToast === "function") showSmartToast("⚠ " + v92State.elLoadErr);
      }
    }).catch(function() {
      v92State.elLoadErr = "मुंबई वीपीएस से संपर्क नहीं हुआ";
      v92RenderPanel();
      if (typeof showSmartToast === "function") showSmartToast("⚠ मुंबई वीपीएस से संपर्क नहीं हुआ");
    });
  };

  window.v93PickElevenVoice = function(vid, vname, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92ApiJson("/api/voice/config", "POST", { clone_voice_id: vid, clone_voice_name: vname }).then(function(st) {
      if (st && st.ok) v92State.vpsStatus = st;
      v92State.cfg.engine = "clone";
      v92SaveCfg();
      v92RenderPanel();
      if (typeof showSmartToast === "function") showSmartToast("✅ चुनी गई आवाज़: " + vname + " — ऊपर 'सुनकर परखें' दबाएँ");
    }).catch(function() {
      if (typeof showSmartToast === "function") showSmartToast("⚠ आवाज़ सेव नहीं हो सकी");
    });
  };

  window.v93PickElevenVoiceEl = function(btn, ev) {
    if (!btn) return;
    window.v93PickElevenVoice(btn.getAttribute("data-vid") || "", btn.getAttribute("data-vname") || "", ev);
  };

  window.v92RefreshStatus = function(notify, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92ApiJson("/api/voice/status", "GET").then(function(st) {
      if (st && st.ok) v92State.vpsStatus = st;
      v92RenderPanel();
      if (notify && typeof showSmartToast === "function") showSmartToast("✅ वॉइस स्टूडियो स्थिति ताज़ा हो गई");
    }).catch(function() {
      v92RenderPanel();
      if (notify && typeof showSmartToast === "function") showSmartToast("⚠ मुंबई वीपीएस से संपर्क नहीं हुआ");
    });
  };

  function v92InjectStylesAndDom() {
    if (!document.getElementById("v92VoiceStyles")) {
      var st = document.createElement("style");
      st.id = "v92VoiceStyles";
      st.textContent = ""
        + "#v92VoiceBackdrop{display:none;position:fixed;inset:0;z-index:127;pointer-events:none;}"
        + "#v92VoiceBackdrop.open{display:block;}"
        + "#v92VoicePanel{position:fixed;top:calc(var(--v70-top,0px) + var(--sat,0px) + 5px);left:calc(var(--patti-w,46px) + var(--sal,0px) + 6px);width:min(400px,calc(100vw - var(--patti-w,46px) - var(--sal,0px) - 14px));height:min(650px,calc(100dvh - var(--v70-top,0px) - 10px - var(--sat,0px) - var(--sab,0px)));max-height:calc(100dvh - 10px - var(--sat,0px) - var(--sab,0px));background:rgba(4,7,13,0.98);border:1.5px solid #00E5FF;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;box-shadow:0 16px 46px rgba(0,0,0,0.96);color:#F8FAFC;contain:layout style paint;}"
        + "body.v69-patti-closed #v92VoicePanel:not(.fullscreen){left:calc(var(--sal,0px) + 8px);width:min(400px,calc(100vw - var(--sal,0px) - 16px));}"
        + "body.v74-autohide-top.v87-nav-showing #v92VoicePanel:not(.fullscreen){top:calc(32px + var(--sat,0px));height:min(640px,calc(100dvh - 38px - var(--sat,0px) - var(--sab,0px)));}"
        + "#v92VoicePanel.fullscreen{top:var(--sat,0px)!important;left:var(--sal,0px)!important;right:var(--sar,0px)!important;bottom:var(--sab,0px)!important;width:calc(100vw - var(--sal,0px) - var(--sar,0px))!important;height:calc(100dvh - var(--sat,0px) - var(--sab,0px))!important;max-height:100dvh!important;border-radius:0!important;z-index:9866!important;}"
        + ".v92-hd{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 10px;background:#070C17;border-bottom:1px solid #1E293B;flex-shrink:0;}"
        + ".v92-hd-l{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:900;color:#00E5FF;}"
        + ".v92-hd-r{display:flex;align-items:center;gap:4px;}"
        + ".v92-body{flex:1;overflow-y:auto;padding:9px;display:flex;flex-direction:column;gap:8px;}"
        + ".v92-card{background:#060B15;border:1px solid #1E293B;border-radius:10px;padding:8px 9px;display:flex;flex-direction:column;gap:6px;}"
        + ".v92-row{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10px;color:#E2E8F0;}"
        + ".v92-sub{font-size:8.4px;color:#94A3B8;display:block;line-height:1.3;}"
        + ".v92-grid2{display:grid;grid-template-columns:1fr 1fr;gap:5px;}"
        + ".v92-grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;}"
        + ".v92-eng{padding:7px 6px;border-radius:8px;border:1px solid #263449;background:#030712;color:#CBD5E1;font-size:9px;font-weight:900;cursor:pointer;text-align:center;line-height:1.3;}"
        + ".v92-eng.on{border-color:#00FFAA;background:rgba(0,255,170,0.16);color:#00FFAA;}"
        + ".v92-btn{height:29px;padding:0 9px;border-radius:8px;border:1px solid #334155;background:#0A1222;color:#F8FAFC;font-size:9.4px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;}"
        + ".v92-btn.grn{border-color:#00FFAA;background:rgba(0,255,170,0.16);color:#00FFAA;}"
        + ".v92-btn.gld{border-color:#FFE047;background:rgba(255,224,71,0.16);color:#FFE047;}"
        + ".v92-btn.cyn{border-color:#00E5FF;background:rgba(0,229,255,0.14);color:#7CE8FF;}"
        + ".v92-btn.red{border-color:#FF4D6A;background:rgba(255,77,106,0.18);color:#FF6B85;}"
        + ".v92-rng{width:100%;accent-color:#00E5FF;height:18px;cursor:pointer;}"
        + ".v92-slot{background:#030712;border:1px solid #1E293B;border-radius:8px;padding:6px 7px;display:flex;flex-direction:column;gap:4px;}"
        + ".v92-slot.rec{border-color:#FF2E54;box-shadow:0 0 10px rgba(255,46,84,0.35);}"
        + ".v92-inp{width:100%;height:30px;background:#02050C;border:1px solid #334155;border-radius:7px;padding:0 8px;color:#FFFFFF;font-size:9.6px;outline:none;}"
        + ".v92-cmd{font-family:monospace;font-size:8.2px;color:#FFE047;background:#02050C;border:1px solid rgba(255,224,71,0.42);border-radius:7px;padding:6px 7px;word-break:break-all;line-height:1.4;}";
      document.head.appendChild(st);
    }

    if (!document.getElementById("v92VoiceBackdrop")) {
      var bd = document.createElement("div");
      bd.id = "v92VoiceBackdrop";
      bd.innerHTML = '<div id="v92VoicePanel" role="dialog" aria-label="डीएसएम वॉइस स्टूडियो">'
        + '<div class="v92-hd">'
        + '  <div class="v92-hd-l"><span>🎙️ डीएसएम वॉइस स्टूडियो</span><span style="font-size:8.4px;color:#FFE047;">संस्करण 122</span></div>'
        + '  <div class="v92-hd-r">'
        + '    <button type="button" class="wl-icon-act" onclick="v92RefreshStatus(true,event)" title="स्थिति ताज़ा करें">↻</button>'
        + '    <button type="button" id="v92FullBtn" class="wl-icon-act v77-exp-btn" onclick="v92ToggleFull(event)" title="बड़ा / सामान्य आकार">⤢</button>'
        + '    <button type="button" class="wl-icon-act" onclick="closeVoiceStudioPanel(event)" title="बंद करें">✕</button>'
        + '  </div>'
        + '</div>'
        + '<div id="v92VoiceBody" class="v92-body"></div>'
        + '</div>';
      document.body.appendChild(bd);
    }
  }

  function v92RenderPanel() {
    var body = document.getElementById("v92VoiceBody");
    if (!body) return;
    var c = v92State.cfg;
    var vs = v92State.vpsStatus || {};
    var aiReadyTxt = vs.edge_tts_ready ? "🟢 प्रीमियम एआई सक्रिय" : "🟠 1 कमांड से एआई चालू करें";
    var clReadyTxt = (vs.clone_key_saved && vs.clone_voice_id) ? "🟢 क्लोन तैयार" : (vs.clone_key_saved ? "🟡 नमूना क्लोन करें" : "⚪ वैकल्पिक");
    var edgeCmd = "pip3 install --break-system-packages edge-tts && systemctl restart dsm-prime.service";

    var html = "";

    html += '<div class="v92-card" style="border-color:#00E5FF;">'
      + '<div class="v92-row"><strong>🎧 मुख्य आवाज़ चुनें (पूरे ऐप के लिए)</strong><span style="font-size:8.4px;color:#7CE8FF;">' + aiReadyTxt + '</span></div>'
      + '<div class="v92-grid2">'
      + '  <button type="button" class="v92-eng ' + (c.engine === "ai_male" ? "on" : "") + '" onclick="v92SetEngine(\'ai_male\',event)">👨 प्रीमियम एआई पुरुष<span class="v92-sub">मधुर · 100% मुफ़्त</span></button>'
      + '  <button type="button" class="v92-eng ' + (c.engine === "ai_female" ? "on" : "") + '" onclick="v92SetEngine(\'ai_female\',event)">👩 प्रीमियम एआई महिला<span class="v92-sub">स्वरा · 100% मुफ़्त</span></button>'
      + '  <button type="button" class="v92-eng ' + (c.engine === "clone" ? "on" : "") + '" onclick="v92SetEngine(\'clone\',event)">🎙️ इलेवनलैब्स / क्लोन<span class="v92-sub">' + clReadyTxt + '</span></button>'
      + '  <button type="button" class="v92-eng ' + (c.engine === "local" ? "on" : "") + '" onclick="v92SetEngine(\'local\',event)">📱 फोन स्थानीय आवाज़<span class="v92-sub">बिना इंटरनेट बैकअप</span></button>'
      + '  <button type="button" class="v92-eng ' + (c.engine === "gemini" ? "on" : "") + '" style="grid-column:1 / -1;border-color:rgba(255,224,71,0.55);" onclick="v92SetEngine(\'gemini\',event)">✨ असली जेमिनी एआई आवाज़ (30 आवाज़ें)<span class="v92-sub">चुनी हुई आवाज़: ' + v92Esc(c.geminiVoice || "Kore") + ' · पूरे ऐप के हर स्पीकर पर लागू</span></button>'
      + '</div>'
      + '<div class="v92-grid2">'
      + '  <button type="button" class="v92-btn grn" onclick="v92TestVoiceNow(event)">🔊 सुनकर परखें</button>'
      + '  <button type="button" class="v92-btn red" onclick="dsmStopSpeech(event)">⏹ आवाज़ रोकें</button>'
      + '</div>'
      + '<div class="v92-row"><div><span>🎙️ लाइव अलर्ट पर मेरी रिकॉर्ड आवाज़ पहले बजे</span><span class="v92-sub">बाय/सेल/एंट्री/एग्ज़िट पर पहले आपकी आवाज़, फिर आंकड़े</span></div>'
      + '<button type="button" class="v89-tog ' + (c.useMyClipsOnAlert ? "on" : "") + '" onclick="v92ToggleFlag(\'useMyClipsOnAlert\',event)">' + (c.useMyClipsOnAlert ? "ON" : "OFF") + '</button></div>';

    if (!vs.edge_tts_ready) {
      html += '<div style="font-size:8.3px;color:#FFE047;line-height:1.4;margin-top:2px;">'
        + 'आपकी रिकॉर्ड आवाज़ और स्टूडियो सुधार अभी तुरंत चलेंगे। <strong>100% मुफ़्त प्रीमियम एआई हिंदी आवाज़</strong> हेतु टर्मियस में केवल 1 बार यह 5-सेकंड कमांड चलाएँ:'
        + '</div>'
        + '<div class="v92-cmd">' + edgeCmd + '</div>'
        + '<button type="button" class="v92-btn gld" style="height:26px;font-size:8.8px;" onclick="v92CopyEdgeCmd(event)">📋 एआई आवाज़ कमांड कॉपी करें</button>';
    }
    html += '</div>';

    html += '<div class="v92-card">'
      + '<div class="v92-row"><strong>🎛️ स्टूडियो आवाज़ मॉडिफिकेशन इंजन</strong><span style="font-size:8.2px;color:#FFE047;">रीयल-टाइम</span></div>'
      + '<div class="v92-grid3">'
      + '  <button type="button" class="v92-eng ' + (c.preset === "boss" ? "on" : "") + '" onclick="v92ApplyPreset(\'boss\',event)">🔥 डीप बॉस</button>'
      + '  <button type="button" class="v92-eng ' + (c.preset === "anchor" ? "on" : "") + '" onclick="v92ApplyPreset(\'anchor\',event)">📺 न्यूज़ साफ़</button>'
      + '  <button type="button" class="v92-eng ' + (c.preset === "natural" ? "on" : "") + '" onclick="v92ApplyPreset(\'natural\',event)">🌿 प्राकृतिक</button>'
      + '</div>'
      + '<div class="v92-row"><span>आवाज़ की गहराई (बेस)</span><strong id="v92Val_bassDb" style="color:#00FFAA;">' + (c.bassDb > 0 ? "+" : "") + c.bassDb + ' dB</strong></div>'
      + '<input class="v92-rng" type="range" min="-6" max="12" step="1" value="' + c.bassDb + '" oninput="v92SetSlider(\'bassDb\',this.value)"/>'
      + '<div class="v92-row"><span>स्पष्टता व चमक</span><strong id="v92Val_clarityDb" style="color:#00E5FF;">+' + c.clarityDb + ' dB</strong></div>'
      + '<input class="v92-rng" type="range" min="0" max="8" step="1" value="' + c.clarityDb + '" oninput="v92SetSlider(\'clarityDb\',this.value)"/>'
      + '<div class="v92-row"><span>बोलने की रफ़्तार</span><strong id="v92Val_speed" style="color:#FFE047;">' + Number(c.speed).toFixed(2) + 'x</strong></div>'
      + '<input class="v92-rng" type="range" min="0.75" max="1.35" step="0.02" value="' + c.speed + '" oninput="v92SetSlider(\'speed\',this.value)"/>'
      + '<div class="v92-row"><span>पिच (आवाज़ का सुर)</span><strong id="v92Val_pitch" style="color:#FFE047;">' + Number(c.pitch).toFixed(2) + 'x</strong></div>'
      + '<input class="v92-rng" type="range" min="0.80" max="1.25" step="0.02" value="' + c.pitch + '" oninput="v92SetSlider(\'pitch\',this.value)"/>'
      + '<div class="v92-row"><div><span>✨ स्टूडियो शोर-सफ़ाई व कंप्रेसर</span><span class="v92-sub">पंखे व कमरे का हल्का शोर हटाकर आवाज़ दमदार बनाए</span></div>'
      + '<button type="button" class="v89-tog ' + (c.noiseClean ? "on" : "") + '" onclick="v92ToggleFlag(\'noiseClean\',event)">' + (c.noiseClean ? "ON" : "OFF") + '</button></div>'
      + '</div>';

    html += '<div class="v92-card">'
      + '<div class="v92-row"><strong>🎙️ अपनी असली आवाज़ रिकॉर्ड करें (9 स्लॉट · हमेशा ₹0 मुफ़्त)</strong><span style="font-size:8.2px;color:#00FFAA;">0ms लोकल + वीपीएस</span></div>';
    for (var i = 0; i < V92_SLOTS.length; i++) {
      var sl = V92_SLOTS[i];
      var isRec = (v92State.recSlot === sl.id);
      var loc = v92State.localClips[sl.id];
      var vpsC = vs.saved_clips && vs.saved_clips[sl.id];
      var hasAny = !!(loc || vpsC);
      var stBadge = isRec
        ? '<span id="v92RecTime_' + sl.id + '" style="color:#FF4D6A;font-family:monospace;font-weight:900;">● 00:00</span>'
        : (hasAny ? '<span style="color:#00FFAA;font-size:8.2px;">✅ सुरक्षित (' + ((vpsC && vpsC.size_kb) || (loc && loc.sizeKb) || 0) + ' KB)</span>' : '<span style="color:#64748B;font-size:8.2px;">खाली</span>');
      html += '<div class="v92-slot ' + (isRec ? "rec" : "") + '">'
        + '<div class="v92-row"><strong>' + sl.name + '</strong>' + stBadge + '</div>'
        + '<span class="v92-sub">' + sl.hint + '</span>'
        + '<div style="display:flex;gap:4px;margin-top:2px;">'
        + '  <button type="button" class="v92-btn ' + (isRec ? "red" : "cyn") + '" style="flex:1;height:26px;font-size:8.8px;" onclick="v92ToggleRecordSlot(\'' + sl.id + '\',event)">' + (isRec ? "⏹ रोकें व सेव करें" : "🎙️ रिकॉर्ड करें") + '</button>'
        + (hasAny ? '<button type="button" class="v92-btn grn" style="height:26px;font-size:8.8px;" onclick="v92PreviewSlot(\'' + sl.id + '\',event)">▶ सुनें</button>' : '')
        + (hasAny ? '<button type="button" class="v92-btn red" style="height:26px;font-size:8.8px;" onclick="v92DeleteSlot(\'' + sl.id + '\',event)">🗑 हटाएँ</button>' : '')
        + '</div>'
        + '</div>';
    }
    html += '</div>';

    html += '<div class="v92-card">'
      + '<div class="v92-row"><strong>🧬 निजी एआई वॉइस क्लोनिंग वॉल्ट (वैकल्पिक)</strong><span style="font-size:8.2px;color:#7CE8FF;">' + clReadyTxt + '</span></div>'
      + '<span class="v92-sub">अगर आप चाहते हैं कि हर नया भाव व हर कार्ड 100% आपकी ही आवाज़ में पढ़ा जाए, तो ऊपर "क्लोनिंग नमूना" रिकॉर्ड करके नीचे अपनी क्लोनिंग एपीआई कुंजी डालें (वॉल्ट में 0600 लॉक सुरक्षित रहेगी):</span>'
      + '<input id="v92CloneKeyInp" class="v92-inp" type="password" placeholder="' + (vs.clone_key_saved ? "एपीआई कुंजी सुरक्षित सेव है (बदलने हेतु नई डालें)" : "वैकल्पिक एआई क्लोनिंग एपीआई कुंजी") + '"/>'
      + '<input id="v92CloneVidInp" class="v92-inp" type="text" value="' + v92Esc(vs.clone_voice_id || "") + '" placeholder="वॉइस आईडी (या नीचे 1-क्लिक क्लोन से अपने-आप बनेगी)"/>'
      + '<div class="v92-grid2">'
      + '  <button type="button" class="v92-btn gld" onclick="v92SaveCloneConfig(event)">💾 कुंजी सेव करें</button>'
      + '  <button type="button" class="v92-btn cyn" onclick="v93LoadElevenVoices(event)">📋 इलेवनलैब्स आवाज़ें लोड करें</button>'
      + '</div>'
      + '<div class="v92-grid2">'
      + '  <button type="button" class="v92-btn grn" onclick="v92RunInstantClone(event)">🧬 1-क्लिक क्लोन बनाएँ</button>'
      + '  <button type="button" class="v92-btn red" onclick="v99ClearCloneConfig(event)">🗑 कुंजी व आईडी हटाएँ</button>'
      + '</div>'
      + (v92State.elLoadErr ? ('<div style="font-size:8.3px;color:#FF6B85;">⚠ ' + v92Esc(v92State.elLoadErr) + '</div>') : '')
      + (v92State.elVoices.length ? (function() {
          var vh = '<div style="display:flex;flex-wrap:wrap;gap:4px;max-height:110px;overflow-y:auto;padding:4px;background:#02050C;border:1px solid #1E293B;border-radius:7px;">';
          for (var ei = 0; ei < v92State.elVoices.length; ei++) {
            var evi = v92State.elVoices[ei];
            var isSel = (vs.clone_voice_id === evi.voice_id);
            vh += '<button type="button" class="v92-eng ' + (isSel ? 'on' : '') + '" style="padding:4px 7px;font-size:8.4px;" data-vid="' + v92Esc(evi.voice_id) + '" data-vname="' + v92Esc(evi.name) + '" onclick="v93PickElevenVoiceEl(this,event)">' + v92Esc(evi.name) + (evi.accent ? (' · ' + v92Esc(evi.accent)) : '') + '</button>';
          }
          return vh + '</div>';
        })() : '')
      + '<span class="v92-sub">इलेवनलैब्स मुफ़्त खाते में 10,000 अक्षर/माह (बनी-बनाई आवाज़ें) मिलते हैं; सीमा पूरी होने पर अपने-आप ₹0 मुफ़्त मधुर/स्वरा आवाज़ चालू रहेगी। कैश: ' + (vs.cache_files || 0) + ' फाइलें · ' + (vs.cache_mb || 0) + ' MB / 30 MB</span>'
      + '</div>';

    var sc = body.scrollTop || 0;
    body.innerHTML = html;
    if (sc > 0) body.scrollTop = sc;
  }

  window.v92ToggleFull = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92State.full = !v92State.full;
    var p = document.getElementById("v92VoicePanel");
    var b = document.getElementById("v92FullBtn");
    if (p) p.classList.toggle("fullscreen", v92State.full);
    if (b) { b.classList.toggle("is-full", v92State.full); b.textContent = v92State.full ? "⤡" : "⤢"; }
  };

  window.closeVoiceStudioPanel = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92State.open = false;
    var bd = document.getElementById("v92VoiceBackdrop");
    if (bd) bd.classList.remove("open");
    var btnL = document.getElementById("v92VoiceBtn");
    if (btnL) btnL.classList.remove("active");
  };

  window.toggleVoiceStudioPanel = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v92State.open) { window.closeVoiceStudioPanel(); return; }
    if (typeof window.dsmCloseAllModalsExcept === "function") window.dsmCloseAllModalsExcept("voice");
    v92InjectStylesAndDom();
    v92State.open = true;
    var bd = document.getElementById("v92VoiceBackdrop");
    if (bd) bd.classList.add("open");
    var btnL = document.getElementById("v92VoiceBtn");
    if (btnL) btnL.classList.add("active");
    v92RenderPanel();
    window.v92RefreshStatus(false);
  };

  v92LoadCfg();
  v92IdbLoadAll().then(function() {
    setTimeout(function() {
      v92InjectStylesAndDom();
      window.v92RefreshStatus(false);
    }, 700);
  });
})();
