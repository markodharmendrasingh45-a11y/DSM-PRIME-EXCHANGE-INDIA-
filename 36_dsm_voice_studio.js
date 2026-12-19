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
    { id: "signal_buy",   name: "⚡ 10m बाय सिग्नल (₹0 मुफ़्त)",    hint: "10 मिनट कैंडल बंद हुई, बाय सिग्नल आ गया है",                phrase: "10 मिनट कैंडल बंद हुई, बाय सिग्नल आ गया है।" },
    { id: "signal_sell",  name: "🔻 10m सेल सिग्नल (₹0 मुफ़्त)",    hint: "10 मिनट कैंडल बंद हुई, सेल सिग्नल आ गया है",                phrase: "10 मिनट कैंडल बंद हुई, सेल सिग्नल आ गया है।" },
    { id: "trade_entry",  name: "🚀 नया ट्रेड एंट्री (₹0 मुफ़्त)",   hint: "डीएसएम ऑटो एसपी ने नया ट्रेड लगा दिया है",                  phrase: "डीएसएम ऑटो एसपी ने नया ट्रेड लगा दिया है।" },
    { id: "exit_profit",  name: "✅ मुनाफे में एग्ज़िट (₹0 मुफ़्त)", hint: "बधाई हो, ट्रेड मुनाफे में बंद हुआ है",                       phrase: "बधाई हो धर्मेंद्र जी, ट्रेड मुनाफे में बंद हुआ है।" },
    { id: "exit_loss",    name: "🛡️ नुकसान में एग्ज़िट (₹0 मुफ़्त)",hint: "ट्रेड नियम के अनुसार स्टॉपलॉस पर बंद हुआ है",               phrase: "ट्रेड नियम के अनुसार स्टॉपलॉस पर बंद हो गया है।" },
    { id: "target_hit",   name: "🏆 100% मुनाफा लक्ष्य (₹0 मुफ़्त)", hint: "शानदार, 100 प्रतिशत लाभ लक्ष्य पूरा हो गया है",              phrase: "शानदार, 100 प्रतिशत मुनाफा लक्ष्य पूरा हो गया है।" },
    { id: "welcome_app",  name: "👋 ऐप स्वागत संदेश (₹0 मुफ़्त)",   hint: "स्वागत है धर्मेंद्र जी, डीएसएम प्राइम टर्मिनल तैयार है",     phrase: "स्वागत है धर्मेंद्र जी, डीएसएम प्राइम एक्सचेंज इंडिया तैयार है।" },
    { id: "market_brief", name: "📢 निजी बाज़ार संदेश (₹0 मुफ़्त)",  hint: "ट्रेंड आपका मित्र है, नियम के साथ ट्रेड करें",               phrase: "ट्रेंड आपका मित्र है, हमेशा नियम के साथ ट्रेड करें।" },
    { id: "sample_clone", name: "🎯 मेरा निजी नियम (₹0 मुफ़्त)",     hint: "अपनी आवाज़ में या जेमिनी आवाज़ में अपना मुख्य नियम सेव करें", phrase: "धैर्य और अनुशासन से ही ट्रेडिंग में लगातार सफलता मिलती है।" }
  ];

  var V123_GEMINI_VOICES_DEF = [
    { id: "Kore", name_hi: "कोर", gender: "female", style_hi: "मज़बूत व आत्मविश्वासी (लोकप्रिय)" },
    { id: "Puck", name_hi: "पक", gender: "male", style_hi: "उत्साही व जीवंत (लोकप्रिय)" },
    { id: "Zephyr", name_hi: "ज़ेफ़िर", gender: "female", style_hi: "चमकीली व ताज़ा आवाज़" },
    { id: "Charon", name_hi: "कैरन", gender: "male", style_hi: "गंभीर व जानकार शैली" },
    { id: "Fenrir", name_hi: "फेनरिर", gender: "male", style_hi: "जोशीली व दमदार आवाज़" },
    { id: "Leda", name_hi: "लेडा", gender: "female", style_hi: "युवा व मधुर आवाज़" },
    { id: "Orus", name_hi: "ओरस", gender: "male", style_hi: "दृढ़ व सधी हुई आवाज़" },
    { id: "Aoede", name_hi: "एओडी", gender: "female", style_hi: "हल्की व सुरीली आवाज़" },
    { id: "Callirrhoe", name_hi: "कैलीरो", gender: "female", style_hi: "सहज व शांत आवाज़" },
    { id: "Autonoe", name_hi: "ऑटोनोई", gender: "female", style_hi: "उज्ज्वल व स्पष्ट आवाज़" },
    { id: "Enceladus", name_hi: "एंसेलेडस", gender: "male", style_hi: "कोमल व शांत स्वर" },
    { id: "Iapetus", name_hi: "आइपेटस", gender: "male", style_hi: "बिल्कुल साफ़ व स्पष्ट उच्चारण" },
    { id: "Umbriel", name_hi: "अम्ब्रियल", gender: "male", style_hi: "आरामदायक व सरल शैली" },
    { id: "Algieba", name_hi: "अल्जीबा", gender: "male", style_hi: "मखमली व चिकनी आवाज़" },
    { id: "Despina", name_hi: "डेस्पिना", gender: "female", style_hi: "संतुलित व मधुर आवाज़" },
    { id: "Erinome", name_hi: "एरिनोम", gender: "female", style_hi: "स्पष्ट व सीधी बोलचाल" },
    { id: "Algenib", name_hi: "अल्जेनिब", gender: "male", style_hi: "गहरी व भारी आवाज़" },
    { id: "Rasalgethi", name_hi: "रासलगेथी", gender: "male", style_hi: "जानकारीपूर्ण व शांत शैली" },
    { id: "Laomedeia", name_hi: "लाओमीडिया", gender: "female", style_hi: "खिलखिलाती व उत्साही" },
    { id: "Achernar", name_hi: "अचेर्नार", gender: "female", style_hi: "सौम्य व कोमल आवाज़" },
    { id: "Alnilam", name_hi: "अल्निलम", gender: "male", style_hi: "दृढ़ व सटीक स्वर" },
    { id: "Schedar", name_hi: "शेडार", gender: "male", style_hi: "संतुलित व सधी शैली" },
    { id: "Gacrux", name_hi: "गैक्रक्स", gender: "female", style_hi: "परिपक्व व गंभीर आवाज़" },
    { id: "Pulcherrima", name_hi: "पल्चेरिमा", gender: "female", style_hi: "ऊर्जावान व आगे बढ़कर बोलने वाली" },
    { id: "Achird", name_hi: "अचिर्ड", gender: "male", style_hi: "मित्रवत व आत्मीय आवाज़" },
    { id: "Zubenelgenubi", name_hi: "ज़ुबेनेल्जेनुबी", gender: "male", style_hi: "बोलचाल जैसी सहज आवाज़" },
    { id: "Vindemiatrix", name_hi: "विंडेमियाट्रिक्स", gender: "female", style_hi: "नम्र व शांत आवाज़" },
    { id: "Sadachbia", name_hi: "सदाकबिया", gender: "male", style_hi: "जीवंत व फुर्तीली आवाज़" },
    { id: "Sadaltager", name_hi: "सदलतागर", gender: "male", style_hi: "ज्ञानी व अनुभवी शैली" },
    { id: "Sulafat", name_hi: "सुलाफत", gender: "female", style_hi: "गर्मजोशी भरी व मधुर आवाज़" }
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
    gemVoices: V123_GEMINI_VOICES_DEF.slice(),
    gemVoicesLoaded: false,
    gemFilter: "all",
    gemPreviewing: "",
    slotFillBusy: "",
    bulkFillBusy: false,
    bulkFillNote: "",
    cloneRecKind: "",
    cloneBusy: false,
    cloneNote: "",
    cloneConsentWavB64: "",
    cloneSourceWavB64: "",
    cloneConsentSec: 0,
    cloneSourceSec: 0,
    lastTtsError: "",
    inflightTts: {},
    memAudioCache: {},
    memAudioOrder: [],
    audioCtx: null,
    activeSrc: null,
    speakSessionId: 0,
    cfg: {
      engine: "gemini",
      geminiVoice: "Kore",
      clonedVoiceId: "",
      clonedVoiceName: "मेरी क्लोन आवाज़",
      clonedVoiceMode: "",
      clonedPitchHint: 1.0,
      clonedBassHint: 3,
      notifVoiceEngine: "gemini",
      notifVoiceId: "Kore",
      notifVoiceNameHi: "कोर",
      notifSpeakMode: "clip_plus_details",
      customSlotPhrases: {},
      slotDisabled: {},
      useMyClipsOnAlert: true,
      allowAutoBackup: true,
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
      if (v92State.cfg.engine !== "gemini" && v92State.cfg.engine !== "my_clone") {
        v92State.cfg.engine = "gemini";
      }
      if (!v92State.cfg.geminiVoice) v92State.cfg.geminiVoice = "Kore";
      if (!v92State.cfg.notifVoiceId) v92State.cfg.notifVoiceId = v92State.cfg.geminiVoice || "Kore";
      if (v92State.cfg.notifVoiceEngine !== "gemini" && v92State.cfg.notifVoiceEngine !== "my_clone") v92State.cfg.notifVoiceEngine = "gemini";
      if (["clip_plus_details", "clip_only", "full_voice"].indexOf(v92State.cfg.notifSpeakMode) === -1) v92State.cfg.notifSpeakMode = "clip_plus_details";
      if (!v92State.cfg.customSlotPhrases || typeof v92State.cfg.customSlotPhrases !== "object") v92State.cfg.customSlotPhrases = {};
      if (!v92State.cfg.slotDisabled || typeof v92State.cfg.slotDisabled !== "object") v92State.cfg.slotDisabled = {};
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

  function v92FetchTtsChunk(segText, overrideEng, overrideGemVoice, customTimeoutMs) {
    var c = v92State.cfg;
    var eng = overrideEng || c.engine || "gemini";
    if (eng !== "gemini" && eng !== "my_clone") eng = "gemini";
    var gVoice = overrideGemVoice || (eng === "my_clone" && c.clonedVoiceId ? c.clonedVoiceId : (c.geminiVoice || "Kore"));
    var ratePct = Math.round((Number(c.speed || 1.0) - 1.0) * 100);
    var pitchHz = Math.round((Number(c.pitch || 1.0) - 1.0) * 60);
    var cKey = eng + "|" + gVoice + "|" + ratePct + "|" + pitchHz + "|" + segText;
    if (v92State.memAudioCache[cKey]) {
      v92State.lastTtsError = "";
      return Promise.resolve(v92State.memAudioCache[cKey]);
    }
    if (v92State.inflightTts[cKey]) {
      return v92State.inflightTts[cKey];
    }
    var creds = v92GetBridgeCreds();
    if (!creds.base) {
      v92State.lastTtsError = "पहले डेल्टा पैनल में मुंबई वीपीएस लिंक जोड़ें";
      return Promise.resolve(null);
    }
    var hdrs = { "Content-Type": "application/json" };
    if (creds.tok) hdrs["X-Bridge-Token"] = creds.tok;
    var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var tMs = customTimeoutMs || (String(segText || '').length > 350 ? 52000 : 24000);
    var tid = ctrl ? setTimeout(function() { try { ctrl.abort(); } catch (e) {} }, tMs) : null;
    var opts = {
      method: "POST",
      headers: hdrs,
      cache: "no-store",
      body: JSON.stringify({ text: segText, engine: eng, voice_name: gVoice, rate_pct: ratePct, pitch_hz: pitchHz, allow_fallback: c.allowAutoBackup !== false })
    };
    if (ctrl) opts.signal = ctrl.signal;

    var p = fetch(creds.base + "/api/voice/tts", opts).then(function(resp) {
      if (tid) clearTimeout(tid);
      delete v92State.inflightTts[cKey];
      var ct = (resp.headers.get("Content-Type") || "").toLowerCase();
      if (!resp.ok || ct.indexOf("audio/") === -1) {
        return resp.json().then(function(j) {
          v92State.lastTtsError = (j && j.error) ? String(j.error) : "जेमिनी आवाज़ अभी व्यस्त है — 2 सेकंड बाद दबाएँ";
          return null;
        }).catch(function() {
          v92State.lastTtsError = "जेमिनी आवाज़ सर्वर से ऑडियो नहीं मिला";
          return null;
        });
      }
      v92State.lastTtsError = "";
      return resp.arrayBuffer().then(function(ab) {
        if (ab && ab.byteLength > 256) {
          v92CachePut(cKey, ab);
          return ab;
        }
        v92State.lastTtsError = "खाली ऑडियो प्राप्त हुआ";
        return null;
      });
    }).catch(function() {
      if (tid) clearTimeout(tid);
      delete v92State.inflightTts[cKey];
      v92State.lastTtsError = "जेमिनी आवाज़ आने में समय लगा — दोबारा दबाएँ";
      return null;
    });
    v92State.inflightTts[cKey] = p;
    return p;
  }

  function v92ChunkFastFirst(str, firstLen, restLen) {
    var s = String(str || "").trim();
    if (!s) return [];
    var fLim = firstLen || 75;
    var rLim = restLen || 165;
    if (s.length <= fLim) return [s];
    var parts = s.split(/(?<=[।.!?\n])\s+/);
    var firstChunk = "";
    var restStartIdx = 0;
    for (var i = 0; i < parts.length; i++) {
      var seg = String(parts[i] || "").trim();
      if (!seg) { restStartIdx = i + 1; continue; }
      if (!firstChunk) {
        if (seg.length <= fLim) {
          firstChunk = seg;
          restStartIdx = i + 1;
        } else {
          var cutAt = seg.lastIndexOf(" ", fLim);
          if (cutAt < 30) cutAt = fLim;
          firstChunk = seg.slice(0, cutAt).trim();
          parts[i] = seg.slice(cutAt).trim();
          restStartIdx = i;
          break;
        }
      } else if ((firstChunk + " " + seg).length <= fLim) {
        firstChunk = firstChunk + " " + seg;
        restStartIdx = i + 1;
      } else {
        break;
      }
    }
    var out = firstChunk ? [firstChunk] : [];
    var remText = parts.slice(restStartIdx).join(" ").trim();
    if (remText) {
      var tailChunks = v92ChunkHindi(remText, rLim);
      for (var t = 0; t < tailChunks.length; t++) out.push(tailChunks[t]);
    }
    return out;
  }

  function v92ChunkHindi(str, maxLen) {
    var lim = maxLen || 1750;
    var parts = String(str || "").split(/(?<=[।.!?\n])\s+/);
    var out = [], cur = "";
    for (var i = 0; i < parts.length; i++) {
      var seg = (parts[i] || "").trim();
      if (!seg) continue;
      if ((cur + " " + seg).trim().length <= lim) {
        cur = cur ? (cur + " " + seg) : seg;
      } else {
        if (cur) out.push(cur);
        if (seg.length > lim) {
          var rem = seg;
          while (rem.length > lim) {
            var cut = rem.lastIndexOf(" ", lim);
            if (cut < Math.floor(lim * 0.5)) cut = lim;
            out.push(rem.slice(0, cut).trim());
            rem = rem.slice(cut).trim();
          }
          cur = rem;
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
      var chunks = v92ChunkFastFirst(String(cleanText || ""), 105, 1750);
      if (chunks.length) v92FetchTtsChunk(chunks[0]);
    } catch (e) {}
  };

  window.v92PreviewGeminiVoice = function(voiceName, sampleTxt) {
    window.v92StopAudio();
    var sid = v92State.speakSessionId;
    var txt = sampleTxt || "नमस्ते धर्मेंद्र जी, यह आपकी चुनी हुई जेमिनी आवाज़ है। अब आपके पूरे ऐप के हर स्पीकर पर यही आवाज़ सुनाई देगी।";
    return v92FetchTtsChunk(txt, "gemini", voiceName, 14000).then(function(buf) {
      if (sid !== v92State.speakSessionId) return false;
      if (buf) return v92PlayArrayBufferStudioFX(buf, sid, false);
      if (v92State.cfg.allowAutoBackup !== false && "speechSynthesis" in window) {
        try {
          var u = new SpeechSynthesisUtterance(txt);
          u.lang = "hi-IN";
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(u);
          if (typeof showSmartToast === "function") showSmartToast("⚠ " + (v92State.lastTtsError || "बैकअप हिंदी आवाज़ चालू"));
          return true;
        } catch (e) {}
      }
      return false;
    });
  };

  function v131VoiceNameHi(vid, eng) {
    if (eng === "my_clone") return v92State.cfg.clonedVoiceName || "मेरी क्लोन आवाज़";
    var list = v92State.gemVoices || V123_GEMINI_VOICES_DEF || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === vid) return list[i].name_hi;
    }
    return String(vid || "कोर");
  }

  function v131GetSlotPhrase(slObj) {
    if (!slObj) return "";
    var custom = (v92State.cfg.customSlotPhrases && v92State.cfg.customSlotPhrases[slObj.id]) ? String(v92State.cfg.customSlotPhrases[slObj.id]).trim() : "";
    return custom || slObj.phrase || slObj.hint || "";
  }

  function v131IsSlotEnabled(slotId) {
    return !(v92State.cfg.slotDisabled && v92State.cfg.slotDisabled[slotId]);
  }

  window.v92SpeakWithStudio = function(cleanText, btnEl, onDone, onFallbackLocal, overrideOpt) {
    var ov = (overrideOpt && typeof overrideOpt === "object") ? overrideOpt : null;
    var eng = (ov && ov.engine) ? ov.engine : ((v92State.cfg.engine === "my_clone") ? "my_clone" : "gemini");
    var vidOv = (ov && ov.voiceId) ? ov.voiceId : null;
    var chunks = v92ChunkFastFirst(cleanText, 105, 1750);
    if (!chunks.length) {
      if (typeof onDone === "function") onDone();
      return;
    }
    window.v92StopAudio();
    var sid = v92State.speakSessionId;
    var nextPromise = v92FetchTtsChunk(chunks[0], eng, vidOv);

    function playIdx(i, retryCnt) {
      if (sid !== v92State.speakSessionId) return;
      if (i >= chunks.length) {
        if (typeof onDone === "function") onDone();
        return;
      }
      var curP = (retryCnt > 0) ? v92FetchTtsChunk(chunks[i], eng, vidOv) : nextPromise;
      if (retryCnt === 0) {
        nextPromise = (i + 1 < chunks.length) ? v92FetchTtsChunk(chunks[i + 1], eng, vidOv) : null;
      }
      curP.then(function(buf) {
        if (sid !== v92State.speakSessionId) return;
        if (!buf) {
          var errTxt = String(v92State.lastTtsError || "");
          if (retryCnt < 2 && (errTxt.indexOf("429") !== -1 || errTxt.indexOf("व्यस्त") !== -1 || errTxt.indexOf("समय") !== -1)) {
            var waitMs = (errTxt.indexOf("429") !== -1) ? 8500 : 2200;
            setTimeout(function() { playIdx(i, retryCnt + 1); }, waitMs);
            return;
          }
          if (typeof onFallbackLocal === "function") onFallbackLocal(errTxt || "जेमिनी आवाज़ अभी व्यस्त है");
          return;
        }
        v92PlayArrayBufferStudioFX(buf, sid, false).then(function(okPlay) {
          if (sid !== v92State.speakSessionId) return;
          if (!okPlay && typeof onFallbackLocal === "function") {
            onFallbackLocal("ऑडियो चलाने में समस्या आई — कृपया दोबारा दबाएँ");
            return;
          }
          playIdx(i + 1, 0);
        });
      });
    }
    playIdx(0, 0);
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
            if (!ab || sid !== v92State.speakSessionId) { if (typeof onAfter === "function") onAfter(false); return; }
            v92PlayArrayBufferStudioFX(ab, sid, true).then(function(ok) {
              if (typeof onAfter === "function") onAfter(ok);
            });
          }).catch(function() { if (typeof onAfter === "function") onAfter(false); });
        return true;
      }
    }
    if (typeof onAfter === "function") onAfter(false);
    return false;
  };

  function v131SpeakAlertTextInNotifVoice(spkLine) {
    var c = v92State.cfg;
    var nEng = (c.notifVoiceEngine === "my_clone") ? "my_clone" : "gemini";
    var nVid = (nEng === "my_clone" && c.clonedVoiceId) ? c.clonedVoiceId : (c.notifVoiceId || c.geminiVoice || "Kore");
    var clean = String(spkLine || "").replace(/[⚡🔻🚀✅🛡️🏆👋📢🔔🎙️📊📈📉🎯🔥✨•|]+/g, " ").replace(/\s+/g, " ").trim();
    if (!clean) return;
    window.v92SpeakWithStudio(clean, null, function() {}, function() {
      /* Preserve instant local Hindi backup untouched if network/API is offline! */
      if ("speechSynthesis" in window) {
        try {
          var u = new SpeechSynthesisUtterance(clean.slice(0, 420));
          u.lang = "hi-IN";
          var p = window.v92GetLocalSpeechParams ? window.v92GetLocalSpeechParams() : { rate: 0.98, pitch: 1.0 };
          u.rate = p.rate; u.pitch = p.pitch;
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(u);
        } catch (e) {}
      }
    }, { engine: nEng, voiceId: nVid });
  }

  window.v92SpeakLiveAlert = function(al) {
    if (!al) return;
    if (typeof window.v98IsVoiceMuted === "function" && window.v98IsVoiceMuted()) return;
    var c = v92State.cfg;
    var spkLine = String(al.title || "") + "। " + String(al.body || "");
    var nMode = c.notifSpeakMode || "clip_plus_details";
    var slot = "";
    if (c.useMyClipsOnAlert && nMode !== "full_voice") {
      var titleLow = String(al.title || "").toLowerCase();
      if (al.kind === "signal") slot = (al.side === "short") ? "signal_sell" : "signal_buy";
      else if (al.kind === "entry") slot = "trade_entry";
      else if (al.kind === "exit") {
        if (titleLow.indexOf("लक्ष्य") !== -1 || titleLow.indexOf("टारगेट") !== -1 || titleLow.indexOf("1:3") !== -1 || titleLow.indexOf("100%") !== -1) {
          slot = "target_hit";
        } else {
          slot = (Number(al.pnl_inr || 0) >= 0) ? "exit_profit" : "exit_loss";
        }
      }
    }
    var slotOk = slot && v131IsSlotEnabled(slot);
    var hasClip = slotOk && (!!v92State.localClips[slot] || !!(v92State.vpsStatus && v92State.vpsStatus.saved_clips && v92State.vpsStatus.saved_clips[slot]));
    if (hasClip) {
      window.v92PlayRecordedClip(slot, function() {
        if (nMode === "clip_plus_details") {
          v131SpeakAlertTextInNotifVoice(spkLine);
        }
      });
    } else {
      v131SpeakAlertTextInNotifVoice(spkLine);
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

  function v123ArrayBufferToBase64(buf) {
    var bytes = new Uint8Array(buf);
    var bin = "";
    var step = 0x8000;
    for (var i = 0; i < bytes.length; i += step) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(bin);
  }

  window.v123LoadGeminiVoicesInStudio = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92State.gemVoicesLoaded = true;
    v92RenderPanel();
    v92ApiJson("/api/voice/gemini-voices", "GET").then(function(res) {
      if (res && res.ok && Array.isArray(res.voices) && res.voices.length) {
        v92State.gemVoices = res.voices;
        if (res.selected_voice && !v92State.cfg.geminiVoice) {
          v92State.cfg.geminiVoice = res.selected_voice;
          v92SaveCfg();
        }
      }
      v92RenderPanel();
      if (typeof showSmartToast === "function") showSmartToast("✅ जेमिनी की सभी " + v92State.gemVoices.length + " आवाज़ें लोड हो गईं — सुनें और चुनें!");
    }).catch(function() {
      v92RenderPanel();
      if (typeof showSmartToast === "function") showSmartToast("✅ जेमिनी की सभी 30 आवाज़ें तैयार हैं");
    });
  };

  window.v123SetStudioGemFilter = function(f, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92State.gemFilter = f || "all";
    v92RenderPanel();
  };

  window.v123PreviewGemInStudio = function(vid, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92State.gemPreviewing = vid;
    v92RenderPanel();
    window.v92PreviewGeminiVoice(vid).then(function(ok) {
      v92State.gemPreviewing = "";
      if (!ok && typeof showSmartToast === "function") showSmartToast("⚠ " + (v92State.lastTtsError || "जेमिनी आवाज़ अभी उपलब्ध नहीं है — बैकअप आवाज़ चालू है"));
      v92RenderPanel();
    });
  };

  window.v123SelectGemInStudio = function(vid, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    window.v92SetGeminiVoice(vid, true);
    v92ApiJson("/api/voice/config", "POST", { gemini_voice: vid }).catch(function() {});
    if (typeof showSmartToast === "function") showSmartToast("✅ पूरे ऐप के हर स्पीकर पर जेमिनी आवाज़ लागू हो गई");
    v92RenderPanel();
    window.v92PreviewGeminiVoice(vid, "नमस्ते धर्मेंद्र जी, अब यह आवाज़ आपके पूरे ऐप पर सेट हो गई है।");
  };

  window.v123FillOneSlotWithGemini = function(slotId, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var slObj = null;
    for (var i = 0; i < V92_SLOTS.length; i++) {
      if (V92_SLOTS[i].id === slotId) { slObj = V92_SLOTS[i]; break; }
    }
    if (!slObj) return Promise.resolve(false);
    var c = v92State.cfg;
    var useCloneEng = (c.notifVoiceEngine === "my_clone" || c.engine === "my_clone");
    var engUse = useCloneEng ? "my_clone" : "gemini";
    var vName = (useCloneEng && c.clonedVoiceId) ? c.clonedVoiceId : (c.notifVoiceId || c.geminiVoice || "Kore");
    var phraseTxt = v131GetSlotPhrase(slObj);
    v92State.slotFillBusy = slotId;
    v92RenderPanel();
    return v92FetchTtsChunk(phraseTxt, engUse, vName, 18000).then(function(ab) {
      if (!ab || ab.byteLength < 300) {
        v92State.slotFillBusy = "";
        v92RenderPanel();
        if (typeof showSmartToast === "function") showSmartToast("⚠ " + (v92State.lastTtsError || "इस स्लॉट की आवाज़ अभी लोड नहीं हुई — दोबारा दबाएँ"));
        return false;
      }
      var b64 = v123ArrayBufferToBase64(ab);
      var sizeKb = Math.max(1, Math.round(ab.byteLength / 1024));
      return v92IdbPut(slotId, { b64: b64, mime: "audio/wav", sizeKb: sizeKb, updatedAt: Date.now() }).then(function() {
        return v92ApiJson("/api/voice/clip/save", "POST", { slot: slotId, audio_b64: b64, mime: "audio/wav" }).catch(function() {});
      }).then(function() {
        v92State.slotFillBusy = "";
        v92State.cfg.useMyClipsOnAlert = true;
        if (v92State.cfg.slotDisabled) delete v92State.cfg.slotDisabled[slotId];
        v92SaveCfg();
        v92RenderPanel();
        if (typeof showSmartToast === "function") showSmartToast("✅ नोटिफिकेशन स्लॉट स्थायी ₹0 मुफ़्त सेव हो गया (" + sizeKb + " केबी) — अब 1ms में बजेगा!");
        return true;
      });
    });
  };

  window.v123FillAllSlotsWithGemini = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v92State.bulkFillBusy) return;
    v92State.bulkFillBusy = true;
    var okCnt = 0;
    var idx = 0;
    function nextSlot() {
      if (idx >= V92_SLOTS.length) {
        v92State.bulkFillBusy = false;
        v92State.bulkFillNote = "✅ " + okCnt + " / " + V92_SLOTS.length + " स्लॉट स्थायी ₹0 मुफ़्त सेव हो गए — अब हमेशा 1 मिलीसेकंड में बिना एपीआई खर्च बजेंगे!";
        v92RenderPanel();
        window.v92RefreshStatus(false);
        return;
      }
      var cur = V92_SLOTS[idx++];
      v92State.bulkFillNote = "⏳ स्लॉट " + idx + " / " + V92_SLOTS.length + " सेव हो रहा है: " + cur.name;
      v92RenderPanel();
      window.v123FillOneSlotWithGemini(cur.id).then(function(ok) {
        if (ok) okCnt++;
        setTimeout(nextSlot, 250);
      });
    }
    nextSlot();
  };


  /* ================= v124 BROWSER 24kHz MONO PCM WAV ENCODER & 1-CLICK VOICE CLONER ================= */
  function v124EncodePcm16Wav(float32Samples, sampleRate) {
    var len = float32Samples.length;
    var buf = new ArrayBuffer(44 + len * 2);
    var dv = new DataView(buf);
    function wr(off, str) { for (var i = 0; i < str.length; i++) dv.setUint8(off + i, str.charCodeAt(i)); }
    wr(0, "RIFF");
    dv.setUint32(4, 36 + len * 2, true);
    wr(8, "WAVE");
    wr(12, "fmt ");
    dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true);
    dv.setUint16(22, 1, true);
    dv.setUint32(24, sampleRate, true);
    dv.setUint32(28, sampleRate * 2, true);
    dv.setUint16(32, 2, true);
    dv.setUint16(34, 16, true);
    wr(36, "data");
    dv.setUint32(40, len * 2, true);
    var pos = 44;
    for (var s = 0; s < len; s++) {
      var v = Math.max(-1, Math.min(1, float32Samples[s]));
      dv.setInt16(pos, v < 0 ? v * 0x8000 : v * 0x7FFF, true);
      pos += 2;
    }
    return buf;
  }

  function v124BlobTo24kWavB64(blob) {
    return blob.arrayBuffer().then(function(rawAb) {
      var ctx = v92GetAudioCtx();
      if (!ctx) return { b64: v123ArrayBufferToBase64(rawAb), mime: blob.type || "audio/webm", sec: 0, pitchEst: 1.0 };
      return ctx.decodeAudioData(rawAb.slice(0)).then(function(audioBuf) {
        var dur = audioBuf.duration || 0;
        var targetSr = 24000;
        var mono = audioBuf.getChannelData(0);
        var zc = 0;
        var limN = Math.min(mono.length, audioBuf.sampleRate * 4);
        for (var k = 1; k < limN; k++) { if ((mono[k - 1] >= 0) !== (mono[k] >= 0)) zc++; }
        var avgFreq = limN > 100 ? (zc * audioBuf.sampleRate / (2 * limN)) : 180;
        var pitchEst = avgFreq < 155 ? 0.94 : (avgFreq > 240 ? 1.06 : 1.0);

        if (typeof OfflineAudioContext !== "undefined") {
          var frames = Math.max(1, Math.ceil(dur * targetSr));
          var off = new OfflineAudioContext(1, frames, targetSr);
          var src = off.createBufferSource();
          src.buffer = audioBuf;
          src.connect(off.destination);
          src.start(0);
          return off.startRendering().then(function(renBuf) {
            var wavAb = v124EncodePcm16Wav(renBuf.getChannelData(0), targetSr);
            return { b64: v123ArrayBufferToBase64(wavAb), mime: "audio/wav", sec: Math.round(dur), pitchEst: pitchEst };
          });
        }
        var wavAb2 = v124EncodePcm16Wav(mono, audioBuf.sampleRate || 24000);
        return { b64: v123ArrayBufferToBase64(wavAb2), mime: "audio/wav", sec: Math.round(dur), pitchEst: pitchEst };
      });
    });
  }

  window.v124PickTopVoice = function(voiceId, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    v92State.cfg.engine = "gemini";
    v92State.cfg.geminiVoice = voiceId;
    v92SaveCfg();
    v92ApiJson("/api/voice/config", "POST", { gemini_voice: voiceId }).catch(function() {});
    v92RenderPanel();
    if (typeof showSmartToast === "function") showSmartToast("✨ चुनी गई जेमिनी आवाज़: " + voiceId + " — पूरे ऐप के हर स्पीकर पर लागू!");
    window.v92PreviewGeminiVoice(voiceId, "नमस्ते धर्मेंद्र जी, अब पूरे ऐप के हर स्पीकर पर यही जेमिनी आवाज़ सुनाई देगी।");
  };

  window.v124Activate5thCloneSection = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v92State.cfg.clonedVoiceId || v92State.cfg.clonedVoiceMode === "acoustic_profile") {
      v92State.cfg.engine = "my_clone";
      if (v92State.cfg.clonedVoiceMode === "acoustic_profile") {
        v92State.cfg.pitch = v92State.cfg.clonedPitchHint || 1.0;
        v92State.cfg.bassDb = v92State.cfg.clonedBassHint || 4;
      }
      v92SaveCfg();
      v92RenderPanel();
      if (typeof showSmartToast === "function") showSmartToast("🧬 5वाँ सेक्शन (मेरी क्लोन आवाज़) पूरे ऐप के हर स्पीकर पर चालू हो गया!");
      window.v92TestVoiceNow();
      return;
    }
    var cardEl = document.getElementById("v124CloneBoxCard");
    if (cardEl && cardEl.scrollIntoView) cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
    if (typeof showSmartToast === "function") showSmartToast("नीचे पहले 1. सहमति वाक्य और 2. आवाज़ नमूना रिकॉर्ड करके 1-क्लिक क्लोन दबाएँ");
  };

  window.v124ToggleCloneRec = function(kind, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (v92State.cloneRecKind === kind && v92State.mediaRec && v92State.mediaRec.state === "recording") {
      try { v92State.mediaRec.stop(); } catch (e) {}
      return;
    }
    if (v92State.mediaRec && v92State.mediaRec.state === "recording") {
      try { v92State.mediaRec.stop(); } catch (e) {}
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (typeof showSmartToast === "function") showSmartToast("इस ब्राउज़र में माइक रिकॉर्डिंग उपलब्ध नहीं है");
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function(stream) {
      v92State.mediaStream = stream;
      v92State.recChunks = [];
      v92State.cloneRecKind = kind;
      v92State.recStartTs = Date.now();
      var mr = new MediaRecorder(stream);
      v92State.mediaRec = mr;
      mr.ondataavailable = function(e) { if (e.data && e.data.size > 0) v92State.recChunks.push(e.data); };
      mr.onstop = function() {
        var finishedKind = v92State.cloneRecKind;
        v92State.cloneRecKind = "";
        v92StopMicStream();
        var blob = new Blob(v92State.recChunks, { type: mr.mimeType || "audio/webm" });
        v92State.cloneNote = "⏳ रिकॉर्डिंग को शुद्ध 24 kHz WAV में बदला जा रहा है...";
        v92RenderPanel();
        v124BlobTo24kWavB64(blob).then(function(out) {
          if (finishedKind === "consent") {
            v92State.cloneConsentWavB64 = out.b64;
            v92State.cloneConsentSec = out.sec || 5;
            v92State.cloneNote = "✅ 1. सहमति वाक्य सुरक्षित रिकॉर्ड हो गया (" + v92State.cloneConsentSec + " सेकंड)";
          } else {
            v92State.cloneSourceWavB64 = out.b64;
            v92State.cloneSourceSec = out.sec || 15;
            v92State.cfg.clonedPitchHint = out.pitchEst || 1.0;
            v92State.cloneNote = "✅ 2. आपकी आवाज़ का नमूना रिकॉर्ड हो गया (" + v92State.cloneSourceSec + " सेकंड) — अब नीचे 1-क्लिक क्लोन दबाएँ!";
          }
          v92RenderPanel();
        }).catch(function() {
          v92State.cloneNote = "⚠ ऑडियो रूपांतरण में त्रुटि आई — कृपया दोबारा रिकॉर्ड करें";
          v92RenderPanel();
        });
      };
      mr.start();
      v92RenderPanel();
      if (typeof showSmartToast === "function") {
        showSmartToast(kind === "consent" ? "🎙️ लिखा हुआ सहमति वाक्य साफ़ हिंदी में बोलें..." : "🎙️ 15 से 30 सेकंड तक सामान्य हिंदी में बोलें...");
      }
    }).catch(function() {
      if (typeof showSmartToast === "function") showSmartToast("कृपया माइक की अनुमति (Allow) दें");
    });
  };

  window.v124Run1ClickVoiceClone = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!v92State.cloneConsentWavB64) {
      if (typeof showSmartToast === "function") showSmartToast("पहले कदम 1: सहमति वाक्य रिकॉर्ड करें");
      return;
    }
    if (!v92State.cloneSourceWavB64) {
      if (typeof showSmartToast === "function") showSmartToast("पहले कदम 2: अपनी आवाज़ का नमूना (15 सेकंड) रिकॉर्ड करें");
      return;
    }
    v92State.cloneBusy = true;
    v92State.cloneNote = "🧬 आपकी आवाज़ का 1-क्लिक जेमिनी क्लोन बनाया जा रहा है...";
    v92RenderPanel();

    v92ApiJson("/api/voice/gemini-clone", "POST", {
      display_name: "मेरी क्लोन आवाज़",
      source_audio_b64: v92State.cloneSourceWavB64,
      consent_audio_b64: v92State.cloneConsentWavB64,
      source_mime: "audio/wav",
      consent_mime: "audio/wav"
    }).then(function(res) {
      v92State.cloneBusy = false;
      if (res && res.ok && res.voice_id) {
        v92State.cfg.clonedVoiceId = res.voice_id;
        v92State.cfg.clonedVoiceName = res.display_name || "मेरी क्लोन आवाज़";
        v92State.cfg.clonedVoiceMode = "gemini_replicated";
        v92State.cfg.engine = "my_clone";
        v92State.cfg.geminiVoice = res.voice_id;
        v92SaveCfg();
        v92State.cloneNote = res.message || "✅ आपकी असली आवाज़ का जेमिनी क्लोन 5वें सेक्शन में जुड़कर चालू हो गया!";
        if (typeof showSmartToast === "function") showSmartToast("🎉 5वाँ सेक्शन (मेरी क्लोन आवाज़) तैयार व पूरे ऐप पर चालू!");
        v92RenderPanel();
        window.v92TestVoiceNow();
      } else {
        v92State.cfg.clonedVoiceId = "";
        v92State.cfg.clonedVoiceMode = "acoustic_profile";
        v92State.cfg.clonedVoiceName = "मेरी आवाज़ प्रोफ़ाइल";
        v92State.cfg.geminiVoice = (v92State.cfg.clonedPitchHint && v92State.cfg.clonedPitchHint < 0.98) ? "Charon" : "Puck";
        v92State.cfg.engine = "my_clone";
        v92State.cfg.pitch = v92State.cfg.clonedPitchHint || 1.0;
        v92State.cfg.bassDb = 4;
        v92SaveCfg();
        v92State.cloneNote = "⚠ " + ((res && res.error) || "मुफ़्त एपीआई कुंजी पर गूगल क्लोनिंग सीमित है") + " — इसलिए आपकी आवाज़ के सुर से मिलती निजी प्रोफ़ाइल 5वें सेक्शन में चालू कर दी गई है।";
        v92RenderPanel();
      }
    }).catch(function() {
      v92State.cloneBusy = false;
      v92State.cloneNote = "⚠ मुंबई वीपीएस से संपर्क नहीं हो सका — दोबारा प्रयास करें";
      v92RenderPanel();
    });
  };

  window.v128SaveGeminiVoiceKey = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var inp = document.getElementById("v128GemVoiceKeyInp");
    var val = inp ? String(inp.value || "").trim() : "";
    if (!val) {
      if (typeof showSmartToast === "function") showSmartToast("कृपया पहले अपनी जेमिनी एपीआई कुंजी पेस्ट करें");
      return;
    }
    v92ApiJson("/api/voice/config", "POST", { gemini_api_key: val, gemini_voice: v92State.cfg.geminiVoice || "Kore" }).then(function(st) {
      if (st && st.ok) {
        v92State.vpsStatus = st;
        if (inp) inp.value = "";
        v92RenderPanel();
        if (typeof showSmartToast === "function") showSmartToast("✅ जेमिनी आवाज़ कुंजी सुरक्षित सेव हो गई — अब सुनकर परखें!");
      } else {
        if (typeof showSmartToast === "function") showSmartToast("⚠ " + ((st && st.error) || "सेव विफल"));
      }
    }).catch(function() {
      if (typeof showSmartToast === "function") showSmartToast("⚠ मुंबई वीपीएस से संपर्क नहीं हुआ");
    });
  };

  /* ================= v131 NOTIFICATION VOICE OVER CONTROLS (PER-VOICE SET + EDITABLE SLOTS) ================= */
  window.v131GetNotifVoiceSummary = function() {
    var c = v92State.cfg;
    var nEng = (c.notifVoiceEngine === "my_clone") ? "my_clone" : "gemini";
    var nVid = c.notifVoiceId || c.geminiVoice || "Kore";
    var lbl = v131VoiceNameHi(nVid, nEng);
    var m = c.notifSpeakMode || "clip_plus_details";
    var mLbl = (m === "clip_only") ? "केवल 1ms सेव क्लिप" : (m === "full_voice" ? "पूरा विवरण बोलें" : "क्लिप + पूरा विवरण");
    var savedCnt = 0;
    for (var i = 0; i < V92_SLOTS.length; i++) {
      var sid = V92_SLOTS[i].id;
      if (v131IsSlotEnabled(sid) && (v92State.localClips[sid] || (v92State.vpsStatus && v92State.vpsStatus.saved_clips && v92State.vpsStatus.saved_clips[sid]))) {
        savedCnt++;
      }
    }
    return {
      engine: nEng,
      voiceId: nVid,
      voiceLabelHi: lbl,
      mode: m,
      modeLabelHi: mLbl,
      isClone: (nEng === "my_clone"),
      savedSlots: savedCnt
    };
  };

  window.v131SetNotifVoice = function(eng, vid, nameHi, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var useEng = (eng === "my_clone") ? "my_clone" : "gemini";
    if (useEng === "my_clone" && !v92State.cfg.clonedVoiceId && v92State.cfg.clonedVoiceMode !== "acoustic_profile") {
      var cardEl = document.getElementById("v124CloneBoxCard");
      if (cardEl && cardEl.scrollIntoView) cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
      if (typeof showSmartToast === "function") showSmartToast("पहले नीचे कदम 1 व 2 रिकॉर्ड करके 1-क्लिक क्लोन बनाएँ, फिर नोटिफिकेशन में सेट करें");
      return;
    }
    v92State.cfg.notifVoiceEngine = useEng;
    v92State.cfg.notifVoiceId = (useEng === "my_clone" && v92State.cfg.clonedVoiceId) ? v92State.cfg.clonedVoiceId : (vid || v92State.cfg.geminiVoice || "Kore");
    v92State.cfg.notifVoiceNameHi = nameHi || v131VoiceNameHi(v92State.cfg.notifVoiceId, useEng);
    v92SaveCfg();
    v92RenderPanel();
    if (typeof window.v89RenderNotifPanelIfOpen === "function") window.v89RenderNotifPanelIfOpen();
    if (typeof showSmartToast === "function") showSmartToast("🔔 नोटिफिकेशन आवाज़ सेट हो गई: " + v92State.cfg.notifVoiceNameHi);
    window.v131TestNotifVoiceNow();
  };

  window.v131SetNotifSpeakMode = function(mode, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (["clip_plus_details", "clip_only", "full_voice"].indexOf(mode) === -1) return;
    v92State.cfg.notifSpeakMode = mode;
    if (mode !== "full_voice") v92State.cfg.useMyClipsOnAlert = true;
    v92SaveCfg();
    v92RenderPanel();
    if (typeof window.v89RenderNotifPanelIfOpen === "function") window.v89RenderNotifPanelIfOpen();
    if (typeof showSmartToast === "function") showSmartToast("🔔 नोटिफिकेशन पठन तरीका सेव हो गया");
  };

  window.v131SaveSlotPhrase = function(slotId, val) {
    if (!v92State.cfg.customSlotPhrases || typeof v92State.cfg.customSlotPhrases !== "object") {
      v92State.cfg.customSlotPhrases = {};
    }
    v92State.cfg.customSlotPhrases[slotId] = String(val || "").trim();
    v92SaveCfg();
  };

  window.v131ToggleSlotForNotif = function(slotId, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (!v92State.cfg.slotDisabled || typeof v92State.cfg.slotDisabled !== "object") v92State.cfg.slotDisabled = {};
    if (v92State.cfg.slotDisabled[slotId]) delete v92State.cfg.slotDisabled[slotId];
    else v92State.cfg.slotDisabled[slotId] = true;
    v92SaveCfg();
    v92RenderPanel();
  };

  window.v131TestNotifVoiceNow = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var testAl = {
      kind: "signal",
      side: "long",
      title: "⚡ 10 मिनट सुपरट्रेंड बाय सिग्नल",
      body: "एथेरियम 100 लॉट ऑप्शन एंट्री तैयार है। आपकी चुनी हुई नोटिफिकेशन आवाज़ बिल्कुल सही काम कर रही है।"
    };
    window.v92SpeakLiveAlert(testAl);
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
        + '  <div class="v92-hd-l"><span>🎙️ डीएसएम वॉइस स्टूडियो</span><span style="font-size:8.4px;color:#FFE047;">संस्करण 131</span></div>'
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

    var isCloneActive = (c.engine === "my_clone");
    var cloneSubTxt = c.clonedVoiceId
      ? "🟢 असली जेमिनी क्लोन सक्रिय · पूरे ऐप पर लागू"
      : (c.clonedVoiceMode === "acoustic_profile" ? "🟡 निजी आवाज़ प्रोफ़ाइल सक्रिय" : "नीचे से 1-क्लिक में क्लोन बनाएँ");

    html += '<div class="v92-card" style="border-color:#FFE047;">'
      + '<div class="v92-row"><strong>🎧 मुख्य जेमिनी एआई आवाज़ चुनें (पूरे ऐप के हर स्पीकर हेतु)</strong><span style="font-size:8.4px;color:' + (vs.gemini_key_saved ? (vs.gemini_cooldown_rem > 0 ? "#FFE047" : "#00FFAA") : "#FF7A90") + ';">' + (!vs.gemini_key_saved ? "⚠ नीचे कुंजी सेव करें" : (vs.gemini_cooldown_rem > 0 ? ("⏳ कूलडाउन " + vs.gemini_cooldown_rem + "s · बैकअप चालू") : "● जेमिनी तैयार")) + '</span></div>'
      + '<span class="v92-sub">आपकी चुनी हुई जेमिनी आवाज़ पूरे ऐप के हर स्पीकर पर चलेगी; गूगल की मुफ़्त सीमा (429) आने पर अबाध बैकअप आवाज़ स्वतः संभाल लेगी ताकि कोई भी स्पीकर कभी बंद न हो:</span>'
      + (function() {
          var nEng = (c.notifVoiceEngine === "my_clone") ? "my_clone" : "gemini";
          var nVid = c.notifVoiceId || c.geminiVoice || "Kore";
          var nLbl = v131VoiceNameHi(nVid, nEng);
          var top4 = [
            { id: "Kore",   lbl: "👩 महिला 1 · कोर",     sub: "दमदार व स्पष्ट हिंदी", hi: "कोर" },
            { id: "Zephyr", lbl: "👩 महिला 2 · ज़ेफ़िर", sub: "मधुर व ताज़ा आवाज़",  hi: "ज़ेफ़िर" },
            { id: "Puck",   lbl: "👨 पुरुष 1 · पक",      sub: "उत्साही व जीवंत स्वर", hi: "पक" },
            { id: "Fenrir", lbl: "👨 पुरुष 2 · फेनरिर",  sub: "भारी व जोशीली आवाज़", hi: "फेनरिर" }
          ];
          var o = '<div style="font-size:8.6px;color:#FFE047;background:#02050C;border:1px solid rgba(255,224,71,0.4);border-radius:7px;padding:5px 7px;display:flex;align-items:center;justify-content:space-between;gap:5px;">'
            + '<span>🔔 अभी नोटिफिकेशन आवाज़: <strong style="color:#00FFAA;">' + v92Esc(nLbl) + '</strong></span>'
            + '<button type="button" class="v92-btn cyn" style="height:22px;padding:0 7px;font-size:8px;" onclick="v131TestNotifVoiceNow(event)">▶ टेस्ट</button>'
            + '</div>'
            + '<div class="v92-grid2">';
          for (var ti = 0; ti < top4.length; ti++) {
            var tv = top4[ti];
            var isAppOn = (!isCloneActive && c.geminiVoice === tv.id);
            var isNotifOn = (nEng === "gemini" && nVid === tv.id);
            o += '<div class="v92-slot" style="padding:5px;border-color:' + (isAppOn ? '#00FFAA' : (isNotifOn ? '#FFE047' : '#263449')) + ';">'
              + '<button type="button" class="v92-eng ' + (isAppOn ? 'on' : '') + '" style="width:100%;border:none;padding:4px 2px;" onclick="v124PickTopVoice(\'' + tv.id + '\',event)">' + tv.lbl + '<span class="v92-sub">' + tv.sub + '</span></button>'
              + '<button type="button" class="v92-btn ' + (isNotifOn ? 'grn' : 'gld') + '" style="width:100%;height:22px;font-size:8px;" onclick="v131SetNotifVoice(\'gemini\',\'' + tv.id + '\',\'' + tv.hi + '\',event)">' + (isNotifOn ? '✓ नोटिफिकेशन में सेट' : '🔔 नोटिफिकेशन में सेट करें') + '</button>'
              + '</div>';
          }
          var is5NotifOn = (nEng === "my_clone");
          o += '<div class="v92-slot" style="grid-column:1 / -1;padding:6px;border-color:' + (isCloneActive || is5NotifOn ? '#00FFAA' : 'rgba(255,224,71,0.55)') + ';background:rgba(0,255,170,0.06);">'
            + '<div style="display:flex;gap:5px;align-items:center;">'
            + '  <button type="button" class="v92-eng ' + (isCloneActive ? 'on' : '') + '" style="flex:1;padding:5px;" onclick="v124Activate5thCloneSection(event)">🧬 5वाँ सेक्शन · ' + v92Esc(c.clonedVoiceName || "मेरी क्लोन आवाज़") + '<span class="v92-sub">' + cloneSubTxt + '</span></button>'
            + '  <button type="button" class="v92-btn ' + (is5NotifOn ? 'grn' : 'gld') + '" style="height:36px;font-size:8.2px;flex-shrink:0;" onclick="v131SetNotifVoice(\'my_clone\',\'\',\'' + v92Esc(c.clonedVoiceName || "मेरी क्लोन आवाज़") + '\',event)">' + (is5NotifOn ? '✓ नोटिफिकेशन में सेट' : '🔔 नोटिफिकेशन में सेट') + '</button>'
            + '</div>'
            + '</div>'
            + '</div>';
          return o;
        })()
      + '<div class="v92-grid2">'
      + '  <button type="button" class="v92-btn grn" onclick="v92TestVoiceNow(event)">🔊 सुनकर परखें</button>'
      + '  <button type="button" class="v92-btn red" onclick="dsmStopSpeech(event)">⏹ आवाज़ रोकें</button>'
      + '</div>'
      + '<div class="v92-row"><div><span>🎙️ लाइव अलर्ट पर मेरी रिकॉर्ड आवाज़ पहले बजे</span><span class="v92-sub">बाय/सेल/एंट्री/एग्ज़िट पर पहले आपकी क्लिप, फिर आंकड़े</span></div>'
      + '<button type="button" class="v89-tog ' + (c.useMyClipsOnAlert ? "on" : "") + '" onclick="v92ToggleFlag(\'useMyClipsOnAlert\',event)">' + (c.useMyClipsOnAlert ? "ON" : "OFF") + '</button></div>'
      + '<div class="v92-row"><div><span>🛡️ अबाध बैकअप आवाज़ (सीमा 429 सुरक्षा)</span><span class="v92-sub">जेमिनी मुफ़्त सीमा भरने पर आवाज़ बंद न हो, स्वतः साफ़ हिंदी चले</span></div>'
      + '<button type="button" class="v89-tog ' + (c.allowAutoBackup !== false ? "on" : "") + '" onclick="v92ToggleFlag(\'allowAutoBackup\',event)">' + (c.allowAutoBackup !== false ? "ON" : "OFF") + '</button></div>'
      + '</div>';

    html += '<div id="v124CloneBoxCard" class="v92-card" style="border-color:#00FFAA;">'
      + '<div class="v92-row"><strong>🧬 1-क्लिक मेरी आवाज़ क्लोन करें (5वें सेक्शन हेतु)</strong><span style="font-size:8.2px;color:#FFE047;">जेमिनी वॉइस एपीआई</span></div>'
      + '<span class="v92-sub">कदम 1 में यह सहमति वाक्य साफ़ बोलकर रिकॉर्ड करें: <strong style="color:#FFE047;">"मैं इस आवाज का स्वामी हूं और मैंने Google क्लाउड के उपयोग के माध्यम से अपनी आवाज का कृत्रिम मॉडल बनाने की सहमति दी है।"</strong></span>'
      + '<div class="v92-grid2">'
      + '  <button type="button" class="v92-btn ' + (v92State.cloneRecKind === "consent" ? "red" : (v92State.cloneConsentWavB64 ? "grn" : "cyn")) + '" onclick="v124ToggleCloneRec(\'consent\',event)">' + (v92State.cloneRecKind === "consent" ? "⏹ सहमति रोकें" : (v92State.cloneConsentWavB64 ? "✅ 1. सहमति (" + v92State.cloneConsentSec + "s)" : "🎙️ 1. सहमति वाक्य बोलें")) + '</button>'
      + '  <button type="button" class="v92-btn ' + (v92State.cloneRecKind === "source" ? "red" : (v92State.cloneSourceWavB64 ? "grn" : "cyn")) + '" onclick="v124ToggleCloneRec(\'source\',event)">' + (v92State.cloneRecKind === "source" ? "⏹ नमूना रोकें" : (v92State.cloneSourceWavB64 ? "✅ 2. नमूना (" + v92State.cloneSourceSec + "s)" : "🎙️ 2. आवाज़ नमूना (15s)")) + '</button>'
      + '</div>'
      + '<button type="button" class="v92-btn gld" style="width:100%;height:32px;" ' + (v92State.cloneBusy ? 'disabled' : '') + ' onclick="v124Run1ClickVoiceClone(event)">' + (v92State.cloneBusy ? '⏳ क्लोन बन रहा है...' : '🧬 1-क्लिक में मेरी आवाज़ क्लोन करें व 5वें सेक्शन में जोड़ें') + '</button>'
      + (v92State.cloneNote ? ('<div style="font-size:8.6px;color:#7CE8FF;background:#02050C;border:1px solid #1E293B;border-radius:7px;padding:6px 7px;line-height:1.4;">' + v92Esc(v92State.cloneNote) + '</div>') : '')
      + '</div>';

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

    html += '<div class="v92-card" style="border-color:rgba(0,229,255,0.55);">'
      + '<div class="v92-row"><strong>🔔 9 नोटिफिकेशन संदेश (अपनी आवाज़ या चुनी हुई एआई/क्लोन में)</strong><span style="font-size:8px;color:#00FFAA;">1ms · ₹0 मुफ़्त</span></div>'
      + '<span class="v92-sub">हर संदेश का हिंदी पाठ आप बदल सकते हैं। "✨ क्लोन/एआई से सेव" दबाते ही वह आपकी चुनी हुई या 5वें सेक्शन की क्लोन आवाज़ में स्थायी सेव हो जाएगा और हर नोटिफिकेशन पर बजेगा:</span>'
      + '<div class="v92-grid3">'
      + '  <button type="button" class="v92-eng ' + (c.notifSpeakMode === "clip_plus_details" ? "on" : "") + '" onclick="v131SetNotifSpeakMode(\'clip_plus_details\',event)">क्लिप + विवरण</button>'
      + '  <button type="button" class="v92-eng ' + (c.notifSpeakMode === "clip_only" ? "on" : "") + '" onclick="v131SetNotifSpeakMode(\'clip_only\',event)">केवल क्लिप (1ms)</button>'
      + '  <button type="button" class="v92-eng ' + (c.notifSpeakMode === "full_voice" ? "on" : "") + '" onclick="v131SetNotifSpeakMode(\'full_voice\',event)">पूरा विवरण बोलें</button>'
      + '</div>';
    for (var i = 0; i < V92_SLOTS.length; i++) {
      var sl = V92_SLOTS[i];
      var isRec = (v92State.recSlot === sl.id);
      var loc = v92State.localClips[sl.id];
      var vpsC = vs.saved_clips && vs.saved_clips[sl.id];
      var hasAny = !!(loc || vpsC);
      var slOn = v131IsSlotEnabled(sl.id);
      var curPhrase = v131GetSlotPhrase(sl);
      var stBadge = isRec
        ? '<span id="v92RecTime_' + sl.id + '" style="color:#FF4D6A;font-family:monospace;font-weight:900;">● 00:00</span>'
        : (hasAny ? '<span style="color:#00FFAA;font-size:8.2px;">✅ सेव (' + ((vpsC && vpsC.size_kb) || (loc && loc.sizeKb) || 0) + ' KB)</span>' : '<span style="color:#64748B;font-size:8.2px;">खाली</span>');
      html += '<div class="v92-slot ' + (isRec ? "rec" : "") + '">'
        + '<div class="v92-row"><strong>' + sl.name + '</strong>' + stBadge + '</div>'
        + '<input class="v92-inp" style="height:26px;font-size:8.8px;" type="text" value="' + v92Esc(curPhrase) + '" onchange="v131SaveSlotPhrase(\'' + sl.id + '\',this.value)" placeholder="नोटिफिकेशन में बोलने वाला हिंदी संदेश लिखें"/>'
        + '<div style="display:flex;gap:4px;margin-top:2px;flex-wrap:wrap;">'
        + '  <button type="button" class="v92-btn ' + (isRec ? "red" : "cyn") + '" style="flex:1;height:25px;font-size:8.4px;" onclick="v92ToggleRecordSlot(\'' + sl.id + '\',event)">' + (isRec ? "⏹ रोकें" : "🎙️ रिकॉर्ड") + '</button>'
        + '  <button type="button" class="v92-btn gld" style="flex:1;height:25px;font-size:8.4px;" onclick="v123FillOneSlotWithGemini(\'' + sl.id + '\',event)">' + (v92State.slotFillBusy === sl.id ? "⏳" : "✨ क्लोन/एआई से सेव") + '</button>'
        + '  <button type="button" class="v92-btn ' + (slOn ? "grn" : "red") + '" style="height:25px;font-size:8px;padding:0 6px;" onclick="v131ToggleSlotForNotif(\'' + sl.id + '\',event)">' + (slOn ? "🔔 लागू" : "🔕 बंद") + '</button>'
        + (hasAny ? '<button type="button" class="v92-btn grn" style="height:25px;font-size:8.4px;padding:0 7px;" onclick="v92PreviewSlot(\'' + sl.id + '\',event)">▶</button>' : '')
        + (hasAny ? '<button type="button" class="v92-btn red" style="height:25px;font-size:8.4px;padding:0 7px;" onclick="v92DeleteSlot(\'' + sl.id + '\',event)">🗑</button>' : '')
        + '</div>'
        + '</div>';
    }
    html += '</div>';

    html += '<div class="v92-card" style="border-color:rgba(255,224,71,0.65);">'
      + '<div class="v92-row"><strong>✨ जेमिनी की सभी 30 आवाज़ें लोड करें (पूरे ऐप हेतु)</strong><span style="font-size:8.2px;color:#00FFAA;">' + v92Esc(c.geminiVoice || "Kore") + '</span></div>'
      + '<span class="v92-sub">इलेवनलैब्स पूरी तरह हटा दिया गया है। अब यहीं से जेमिनी की सभी 30 आवाज़ें लोड करके सुनें, चुनें, और ऊपर के सभी 9 स्लॉट में 1 क्लिक से स्थायी ₹0 मुफ़्त (1ms लोकल क्लिप) सेव कर लें:</span>'
      + '<div class="v92-grid2">'
      + '  <button type="button" class="v92-btn gld" onclick="v123LoadGeminiVoicesInStudio(event)">📋 जेमिनी की 30 आवाज़ें लोड करें</button>'
      + '  <button type="button" class="v92-btn grn" ' + (v92State.bulkFillBusy ? 'disabled' : '') + ' onclick="v123FillAllSlotsWithGemini(event)">' + (v92State.bulkFillBusy ? '⏳ सेव हो रहा...' : '💾 सभी 9 स्लॉट मुफ़्त सेव करें') + '</button>'
      + '</div>'
      + (v92State.bulkFillNote ? ('<div style="font-size:8.6px;color:#00FFAA;background:#02050C;border:1px solid rgba(0,255,170,0.35);border-radius:7px;padding:6px 7px;line-height:1.4;">' + v92Esc(v92State.bulkFillNote) + '</div>') : '')
      + '<div class="v92-grid3">'
      + '  <button type="button" class="v92-eng ' + (v92State.gemFilter === "all" ? "on" : "") + '" onclick="v123SetStudioGemFilter(\'all\',event)">सभी 30</button>'
      + '  <button type="button" class="v92-eng ' + (v92State.gemFilter === "male" ? "on" : "") + '" onclick="v123SetStudioGemFilter(\'male\',event)">पुरुष (16)</button>'
      + '  <button type="button" class="v92-eng ' + (v92State.gemFilter === "female" ? "on" : "") + '" onclick="v123SetStudioGemFilter(\'female\',event)">महिला (14)</button>'
      + '</div>'
      + (function() {
          var gList = (v92State.gemVoices || V123_GEMINI_VOICES_DEF).filter(function(gv) {
            if (v92State.gemFilter === "male") return gv.gender === "male";
            if (v92State.gemFilter === "female") return gv.gender === "female";
            return true;
          });
          var gh = '<div style="display:flex;flex-direction:column;gap:4px;max-height:220px;overflow-y:auto;padding:4px;background:#02050C;border:1px solid #1E293B;border-radius:8px;">';
          for (var gi = 0; gi < gList.length; gi++) {
            var gvi = gList[gi];
            var isSelG = (c.geminiVoice === gvi.id && c.engine === "gemini");
            var isNotifG = (c.notifVoiceEngine === "gemini" && (c.notifVoiceId || c.geminiVoice) === gvi.id);
            var isPrevG = (v92State.gemPreviewing === gvi.id);
            gh += '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;padding:5px 6px;border-radius:7px;background:' + (isSelG ? 'rgba(0,255,170,0.12)' : (isNotifG ? 'rgba(255,224,71,0.08)' : '#070C17')) + ';border:1px solid ' + (isSelG ? '#00FFAA' : (isNotifG ? '#FFE047' : '#1E293B')) + ';">'
              + '<div style="flex:1;min-width:0;"><div style="font-size:9.3px;font-weight:900;color:' + (isSelG ? '#00FFAA' : '#F8FAFC') + ';">' + v92Esc(gvi.name_hi) + ' <span style="font-size:7.8px;color:#7CE8FF;">(' + (gvi.gender === "male" ? "पुरुष" : "महिला") + ')</span></div>'
              + '<div style="font-size:7.8px;color:#94A3B8;">' + v92Esc(gvi.style_hi) + '</div></div>'
              + '<div style="display:flex;gap:3px;flex-shrink:0;">'
              + '  <button type="button" class="v92-btn cyn" style="height:24px;padding:0 6px;font-size:8px;" onclick="v123PreviewGemInStudio(\'' + v92Esc(gvi.id) + '\',event)">' + (isPrevG ? '⏳' : '▶') + '</button>'
              + '  <button type="button" class="v92-btn ' + (isSelG ? 'grn' : 'gld') + '" style="height:24px;padding:0 6px;font-size:8px;" onclick="v123SelectGemInStudio(\'' + v92Esc(gvi.id) + '\',event)">' + (isSelG ? '✓ ऐप' : 'ऐप') + '</button>'
              + '  <button type="button" class="v92-btn ' + (isNotifG ? 'grn' : 'gld') + '" style="height:24px;padding:0 6px;font-size:8px;" onclick="v131SetNotifVoice(\'gemini\',\'' + v92Esc(gvi.id) + '\',\'' + v92Esc(gvi.name_hi) + '\',event)">' + (isNotifG ? '✓ 🔔' : '🔔 सेट') + '</button>'
              + '</div>'
              + '</div>';
          }
          return gh + '</div>';
        })()
      + '<span class="v92-sub">कैश मेमोरी: ' + (vs.cache_files || 0) + ' फाइलें · ' + (vs.cache_mb || 0) + ' एमबी / 30 एमबी · जेमिनी व्यस्त होने पर स्वतः ₹0 मुफ़्त हिंदी आवाज़ चलती है</span>'
      + '</div>';

    html += '<div class="v92-card" style="border-color:rgba(0,229,255,0.45);">'
      + '<div class="v92-row"><strong>🔑 जेमिनी वॉइस एपीआई कुंजी (वीपीएस 0600 वॉल्ट)</strong><span style="font-size:8.4px;color:' + (vs.gemini_key_saved ? '#00FFAA' : '#FF7A90') + ';">' + (vs.gemini_key_saved ? ('✓ ' + v92Esc(vs.gemini_key_mask || 'सेव है')) : '✕ सेव नहीं') + '</span></div>'
      + '<span class="v92-sub">आपकी कुंजी मुंबई वीपीएस में सुरक्षित सेव है; बदलने या नई डालने के लिए नीचे पेस्ट करके सेव दबाएँ:</span>'
      + '<div style="display:flex;gap:5px;">'
      + '  <input id="v128GemVoiceKeyInp" class="v92-inp" style="flex:1;" type="password" autocomplete="off" placeholder="' + (vs.gemini_key_saved ? 'सुरक्षित सेव (बदलने हेतु नई डालें)' : 'जेमिनी एपीआई कुंजी पेस्ट करें') + '"/>'
      + '  <button type="button" class="v92-btn grn" style="flex-shrink:0;" onclick="v128SaveGeminiVoiceKey(event)">💾 सेव</button>'
      + '</div>'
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
