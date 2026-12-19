#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DSM PRIME EXCHANGE INDIA — Isolated AI Builder Studio Engine (v127)
- 100% Modular Separate File (zero coupling with live trading loop!)
- Zero external Python dependencies (pure stdlib)
- Stores Gemini API Key & GitHub Fine-Grained Token strictly inside VPS 0600 vault
- 4-Layer Protected Code Pipeline: Forbidden-Path Guard -> Strict Syntax Linter -> Snapshot Backup -> 1-Click GitHub Commit & Rollback
"""

import os
import re
import json
import time
import base64
import secrets
import hashlib
import struct
import threading
import urllib.request
import urllib.parse
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta"
GITHUB_API_BASE = "https://api.github.com"

FORBIDDEN_FILENAMES = {
    "dsm_secrets.json",
    "dsm_vapid_private.pem",
    "dsm_prime.db",
    ".env",
    "secrets.json",
}
FORBIDDEN_EXTS = (".db", ".sqlite", ".pem", ".key", ".p12", ".pfx", ".env")

DEFAULT_MODELS = [
    {"id": "gemini-4-hydrogen", "label": "Gemini 4 Hydrogen (gemini-4-hydrogen)"},
    {"id": "gemini-3.8-flash", "label": "Gemini 3.8 Flash (gemini-3.8-flash)"},
    {"id": "gemini-4-neon", "label": "Gemini 4 Neon (gemini-4-neon)"},
]

REASONING_LEVELS = {
    "high": {"label_hi": "ज़्यादा (ज़्यादा गहराई से · लॉक)", "budget": 6144, "level": "HIGH"},
    "medium": {"label_hi": "सामान्य (संतुलित)", "budget": 2048, "level": "MEDIUM"},
    "low": {"label_hi": "कम (हल्का)", "budget": 1024, "level": "LOW"},
}


def _norm_reasoning_level(val):
    v = str(val or "high").strip().lower()
    return v if v in REASONING_LEVELS else "high"

GEMINI_PRESETS = {
    "auto": {
        "id": "auto",
        "short_hi": "ऑटो",
        "title_hi": "ऑटो",
        "sub_hi": "आपकी कुंजी पर सबसे शक्तिशाली चालू मॉडल चुनता है",
        "candidates": [
            "gemini-4-hydrogen",
            "gemini-3-flash-preview",
            "gemini-3.5-flash-lite",
            "gemini-3.8-flash",
            "gemini-4-helium",
            "gemini-3.5-flash",
            "gemini-3.7-flash",
            "gemini-3.6-flash",
        ],
    },
    "helium": {
        "id": "helium",
        "short_hi": "हीलियम",
        "title_hi": "रोज़मर्रा के कामों में मदद",
        "sub_hi": "हीलियम / हाइड्रोजन · तेज़ व मुफ़्त एपीआई",
        "candidates": ["gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-4-hydrogen", "gemini-4-helium", "gemini-3.8-flash", "gemini-3.5-flash"],
    },
    "neon": {
        "id": "neon",
        "short_hi": "नियॉन",
        "title_hi": "बारीकी से विश्लेषण करना",
        "sub_hi": "नियॉन · गहरी कोडिंग व सटीक विश्लेषण",
        "candidates": ["gemini-4-neon"],
    },
    "carbon": {
        "id": "carbon",
        "short_hi": "कार्बन",
        "title_hi": "कोड और मुश्किल काम",
        "sub_hi": "कार्बन · सबसे कठिन कोडिंग कार्य",
        "candidates": ["gemini-4-carbon"],
    },
}

_PROBE_CACHE = {"ts": 0.0, "results": {}, "working": [], "best": ""}
_LAST_FAST_MODEL = {"id": "", "ts": 0.0}
_TREE_CACHE = {"key": "", "ts": 0.0, "files": []}
_MODELS_CACHE = {"ts": 0.0, "models": []}
_PENDING_DRAFTS = {}


def _preset_for_model(model_or_preset):
    v = str(model_or_preset or "auto").strip().lower()
    if v in GEMINI_PRESETS:
        return v
    if "neon" in v:
        return "neon"
    if "carbon" in v:
        return "carbon"
    if "helium" in v or "hydrogen" in v or "flash" in v or "argon" in v:
        return "helium"
    return "auto"

GEMINI_VOICES = [
    {"id": "Kore",          "name_hi": "कोर",           "gender": "female", "style_hi": "मज़बूत व आत्मविश्वासी (लोकप्रिय)"},
    {"id": "Puck",          "name_hi": "पक",            "gender": "male",   "style_hi": "उत्साही व जीवंत (लोकप्रिय)"},
    {"id": "Zephyr",        "name_hi": "ज़ेफ़िर",        "gender": "female", "style_hi": "चमकीली व ताज़ा आवाज़"},
    {"id": "Charon",        "name_hi": "कैरन",          "gender": "male",   "style_hi": "गंभीर व जानकार शैली"},
    {"id": "Fenrir",        "name_hi": "फेनरिर",        "gender": "male",   "style_hi": "जोशीली व दमदार आवाज़"},
    {"id": "Leda",          "name_hi": "लेडा",          "gender": "female", "style_hi": "युवा व मधुर आवाज़"},
    {"id": "Orus",          "name_hi": "ओरस",           "gender": "male",   "style_hi": "दृढ़ व सधी हुई आवाज़"},
    {"id": "Aoede",         "name_hi": "एओडी",          "gender": "female", "style_hi": "हल्की व सुरीली आवाज़"},
    {"id": "Callirrhoe",    "name_hi": "कैलीरो",        "gender": "female", "style_hi": "सहज व शांत आवाज़"},
    {"id": "Autonoe",       "name_hi": "ऑटोनोई",        "gender": "female", "style_hi": "उज्ज्वल व स्पष्ट आवाज़"},
    {"id": "Enceladus",     "name_hi": "एंसेलेडस",      "gender": "male",   "style_hi": "कोमल व शांत स्वर"},
    {"id": "Iapetus",       "name_hi": "आइपेटस",        "gender": "male",   "style_hi": "बिल्कुल साफ़ व स्पष्ट उच्चारण"},
    {"id": "Umbriel",       "name_hi": "अम्ब्रियल",      "gender": "male",   "style_hi": "आरामदायक व सरल शैली"},
    {"id": "Algieba",       "name_hi": "अल्जीबा",       "gender": "male",   "style_hi": "मखमली व चिकनी आवाज़"},
    {"id": "Despina",       "name_hi": "डेस्पिना",       "gender": "female", "style_hi": "संतुलित व मधुर आवाज़"},
    {"id": "Erinome",       "name_hi": "एरिनोम",        "gender": "female", "style_hi": "स्पष्ट व सीधी बोलचाल"},
    {"id": "Algenib",       "name_hi": "अल्जेनिब",       "gender": "male",   "style_hi": "गहरी व भारी आवाज़"},
    {"id": "Rasalgethi",    "name_hi": "रासलगेथी",      "gender": "male",   "style_hi": "जानकारीपूर्ण व शांत शैली"},
    {"id": "Laomedeia",     "name_hi": "लाओमीडिया",     "gender": "female", "style_hi": "खिलखिलाती व उत्साही"},
    {"id": "Achernar",      "name_hi": "अचेर्नार",       "gender": "female", "style_hi": "सौम्य व कोमल आवाज़"},
    {"id": "Alnilam",       "name_hi": "अल्निलम",       "gender": "male",   "style_hi": "दृढ़ व सटीक स्वर"},
    {"id": "Schedar",       "name_hi": "शेडार",         "gender": "male",   "style_hi": "संतुलित व सधी शैली"},
    {"id": "Gacrux",        "name_hi": "गैक्रक्स",       "gender": "female", "style_hi": "परिपक्व व गंभीर आवाज़"},
    {"id": "Pulcherrima",   "name_hi": "पल्चेरिमा",      "gender": "female", "style_hi": "ऊर्जावान व आगे बढ़कर बोलने वाली"},
    {"id": "Achird",        "name_hi": "अचिर्ड",        "gender": "male",   "style_hi": "मित्रवत व आत्मीय आवाज़"},
    {"id": "Zubenelgenubi", "name_hi": "ज़ुबेनेल्जेनुबी", "gender": "male",   "style_hi": "बोलचाल जैसी सहज आवाज़"},
    {"id": "Vindemiatrix",  "name_hi": "विंडेमियाट्रिक्स", "gender": "female", "style_hi": "नम्र व शांत आवाज़"},
    {"id": "Sadachbia",     "name_hi": "सदाकबिया",      "gender": "male",   "style_hi": "जीवंत व फुर्तीली आवाज़"},
    {"id": "Sadaltager",    "name_hi": "सदलतागर",       "gender": "male",   "style_hi": "ज्ञानी व अनुभवी शैली"},
    {"id": "Sulafat",       "name_hi": "सुलाफत",        "gender": "female", "style_hi": "गर्मजोशी भरी व मधुर आवाज़"},
]
GEMINI_VOICE_IDS = {v["id"] for v in GEMINI_VOICES}

DSM_APP_DOM_MAP = """DSM PRIME EXCHANGE INDIA ऐप के मुख्य एचटीएमएल आईडी व सेक्शन मानचित्र (कोडिंग के लिए सटीक संदर्भ):
- मुख्य चार्ट स्टेज व कैनवास: #stage, #stage.pane-focused, #lwChart, #drawCanvas, #tvBrandBadge
- बाईं मुख्य पट्टी (Left Patti): #leftPatti, #pattiSlots, #pattiLogoImg, #pattiToggle
- ऊपर का चार्ट एचयूडी व भाव: #chartHud, #hudSymName, #hudLivePx, #hudMetaRow, #hudSubRow, #hudIndRow
- डीएसएम बैंक (DSM Bank — वॉलेट / बैंक ड्रॉअर व हैंडल): #dsmBankPullHandle, #dsmBankHandleTxt, #dsmBankDrawer, #dsmBankBackdrop, #dsmBankBody, #dsmReplayBankPullHandle, #dsmReplayBankDrawer, #dsmReplayBankBackdrop, #walletBtn, #walletPanel
- बाईं पट्टी के प्रमुख बटन: #brokerBtn (डेल्टा), #v89NotifBtn (अलर्ट), #v92VoiceBtn (आवाज़), #v113AiBuilderBtn (एआई), #v98MasterMuteBtn (शांत), #tfBtn (10m), #drawBtn (लाइन), #freeDrawBtn (पेंसिल), #optChainBtn (ऑप्शन चेन), #multiChartBtn (1x1), #oiBtn (ओआई), #tqtToggleBtn (बाय/सेल), #dsmV15HubBtn (टैक्स14)
- त्वरित बाय/सेल पट्टी व पोजीशन कार्ड: #topQuickTradeBar, #tqtBuyBtn, #tqtSellBtn, #pane1QuickBar, #posRoiVal, #autoStratBtn, #v68SpRoiVal, #pendingLimitDock
- प्रमुख पैनल: #brokerPanel, #autoTradePanel, #optChainPanel, #calcPanel, #newsPanel, #v89NotifPanel, #v92VoicePanel, #v113AiBuilderPanel, #autoChartWin
- नियम: किसी भी हिस्से को हटाने या छिपाने के लिए नई अलग मॉड्यूलर फाइल (जैसे 40_custom_feature.js) में CSS (display:none !important) + सुरक्षित DOM सुरक्षा लिखें और window.__dsmAiCleanups[path] में वह स्टाइल हटाने का साफ़ कोड ज़रूर दें ताकि 1-क्लिक वापसी में वह चीज़ तुरंत वापस आ सके!"""

DSM_53_FILE_INDEX = """DSM PRIME EXCHANGE INDIA — सभी 53 फाइलों का पूर्ण कार्य-मानचित्र:
- सीएसएस (01-06): 01_css_base_calc_news.css (आधार, कैलकुलेटर, न्यूज़), 02_css_toolbar_drawing_orders.css (बाईं पट्टी, ड्राइंग, ऑर्डर), 03_css_wallet_replay_options.css (वॉलेट, रीप्ले, ऑप्शन चेन), 04_css_autobot_broker_tax.css (ऑटोबॉट, डेल्टा ब्रोकर, टैक्स14), 05_css_responsive_profiles_pencil.css (रिस्पॉन्सिव, प्रोफ़ाइल, पेंसिल), 06_css_speaker_card_map_pipeline.css (स्पीकर, कार्ड, मानचित्र)
- कोर व ट्रेडिंग (07-24): 07_core_state_symbols.js (मुख्य स्टेट व सिंबल), 08_orders_delta_math.js (ऑर्डर व डेल्टा लॉट/मार्जिन गणित), 09_drawing_geometry_oi.js (ड्राइंग व ओआई), 10_drawing_toolbar_touch.js (टच टूलबार), 11_left_toolbar_quicktrade.js (बाईं पट्टी व बाय/सेल पट्टी), 12_renko_candles_livefeed.js (लाइव कैंडल व डेल्टा फीड), 13_pencil_freehand_tool.js (पेंसिल), 14_wallet_bank_hub.js (डीएसएम बैंक, डीएसएम ऑटो एसपी बैंक व वॉलेट हब), 15_replay_bar_engine.js (रीप्ले बार), 16_option_chain_greeks.js (ऑप्शन चेन व ग्रीक्स), 17_multichart_split_engine.js (मल्टी-चार्ट), 18_orderbook_patterns_operator.js (ऑर्डरबुक व पैटर्न), 19_autochart_strategies.js (ऑटोचार्ट), 20_autotrade_panel_diary.js (ऑटोट्रेड पैनल व डायरी), 21_dsmautosp_demo_bot.js (डीएसएम ऑटो एसपी बॉट), 22_window_manager_broker.js (विंडो मैनेजर व डेल्टा वीपीएस ब्रोकर), 23_trendline_draw_clear.js (ट्रेंडलाइन), 24_supertrend_indicator.js (सुपरट्रेंड 1,1 इंडिकेटर)
- टूल्स व स्टूडियो (25-39): 25_pattern_encyclopedia_splash.js (पैटर्न व स्प्लैश), 26_replay_1y_backtest_engine.js (बैकटेस्ट), 27_profiles_master_control.js (प्रोफ़ाइल कंट्रोल), 28_hindi_speaker_engine.js (पूरे ऐप का हिंदी स्पीकर इंजन), 29_expand_alldevice_card.js (ऑल-डिवाइस व कार्ड), 30_official_rules_passport.js (ट्रेडिंग नियम व पासपोर्ट), 31_project_map_backtest_ui.js (प्रोजेक्ट मैप), 32_replay_intel_vps_updater.js (वीपीएस अपडेटर), 33_pipeline_4mode_history.js (पाइपलाइन इतिहास), 34_calc_usa_news.js (कैलकुलेटर व यूएसए न्यूज़), 35_pro_notifications.js (प्रो अलर्ट व नोटिफिकेशन), 36_dsm_voice_studio.js (डीएसएम वॉइस स्टूडियो · जेमिनी 30 आवाज़ें व 9 मुफ़्त स्लॉट), 37_dsm_ai_builder_studio.js (एआई बिल्डर स्टूडियो), 38_dsm_pro_select_sheet.js (काला-सुनहरा चयन मेन्यू), 39_dsm_layout_lock_noborder.js (स्थायी लेआउट लॉक व हरी बॉर्डर हटाना)
- मुख्य व सर्वर फाइलें: index.html (मुख्य एचटीएमएल), manifest.json (पीडब्ल्यूए मैनिफ़ेस्ट), sw.js (सर्विस वर्कर), tax_14tf_vps.js (टैक्स14 व वीपीएस बंडल), dsm_vps_server.py (मुंबई वीपीएस मुख्य सर्वर), dsm_ai_builder.py (एआई बिल्डर व जेमिनी आवाज़ इंजन), dsm_master_config.json, dsm_memory_passport.json"""

_AUTO_FILE_HINTS = [
    (("बैंक", "bank", "वॉलेट", "wallet", "ऑटो एसपी बैंक", "autosp bank"), ["14_wallet_bank_hub.js"]),
    (("चार्ट", "chart", "कैंडल", "candle", "फीड", "feed"), ["12_renko_candles_livefeed.js"]),
    (("ऑर्डर", "order", "लॉट", "lot", "मार्जिन", "margin", "पोजीशन", "position"), ["08_orders_delta_math.js"]),
    (("बाय", "buy", "सेल", "sell", "पट्टी", "patti", "toolbar", "बटन"), ["11_left_toolbar_quicktrade.js"]),
    (("ऑटोबॉट", "autobot", "ऑटो एसपी", "autosp", "बॉट", "bot", "ट्रेड", "trade"), ["20_autotrade_panel_diary.js", "21_dsmautosp_demo_bot.js"]),
    (("ऑप्शन", "option", "चेन", "chain", "ग्रीक"), ["16_option_chain_greeks.js"]),
    (("सुपरट्रेंड", "supertrend", "इंडिकेटर"), ["24_supertrend_indicator.js"]),
    (("आवाज़", "voice", "स्पीकर", "speaker", "क्लोन", "बोल"), ["36_dsm_voice_studio.js", "28_hindi_speaker_engine.js"]),
    (("अलर्ट", "alert", "नोटिफिकेशन", "notif"), ["35_pro_notifications.js"]),
    (("कैलकुलेटर", "calc", "न्यूज़", "news"), ["34_calc_usa_news.js"]),
    (("लेआउट", "layout", "बॉर्डर", "border", "हिल", "लॉक"), ["39_dsm_layout_lock_noborder.js"]),
    (("ब्रोकर", "broker", "डेल्टा", "delta", "वीपीएस", "vps"), ["22_window_manager_broker.js"]),
    (("नियम", "rule", "पासपोर्ट"), ["30_official_rules_passport.js"]),
    (("मल्टी", "multi", "स्प्लिट"), ["17_multichart_split_engine.js"]),
    (("ड्राइंग", "draw", "लाइन", "पेंसिल", "ओआई", "oi"), ["09_drawing_geometry_oi.js", "10_drawing_toolbar_touch.js"]),
]


def _auto_pick_relevant_files(prompt_text, tree_names):
    low = str(prompt_text or "").lower()
    picked = []
    tset = set(tree_names or [])
    for kws, flist in _AUTO_FILE_HINTS:
        if any(kw in low for kw in kws):
            for f in flist:
                if f in tset and f not in picked:
                    picked.append(f)
                    if len(picked) >= 2:
                        return picked
    return picked


def _norm_gemini_voice(name):
    raw = str(name or "Kore").strip()
    if raw in GEMINI_VOICE_IDS:
        return raw
    low = raw.lower()
    for vid in GEMINI_VOICE_IDS:
        if vid.lower() == low:
            return vid
    return "Kore"


def _pcm16_to_wav(pcm_bytes, sample_rate=24000, channels=1, bits_per_sample=16):
    if pcm_bytes[:4] == b"RIFF" and len(pcm_bytes) > 44:
        return pcm_bytes
    byte_rate = sample_rate * channels * (bits_per_sample // 8)
    block_align = channels * (bits_per_sample // 8)
    data_size = len(pcm_bytes)
    header = struct.pack(
        "<4sI4s4sIHHIIHH4sI",
        b"RIFF",
        36 + data_size,
        b"WAVE",
        b"fmt ",
        16,
        1,
        channels,
        sample_rate,
        byte_rate,
        block_align,
        bits_per_sample,
        b"data",
        data_size,
    )
    return header + pcm_bytes


def get_voices_catalog(load_secrets_fn):
    sec = load_secrets_fn()
    raw_sel = str(sec.get("gemini_voice") or "Kore").strip()
    return {
        "ok": True,
        "selected_voice": raw_sel if _is_custom_voice_id(raw_sel) else _norm_gemini_voice(raw_sel),
        "cloned_voice_id": str(sec.get("gemini_cloned_voice_id") or "").strip(),
        "cloned_voice_name": str(sec.get("gemini_cloned_voice_name") or "").strip(),
        "gemini_key_saved": bool(str(sec.get("gemini_api_key") or "").strip()),
        "voices": list(GEMINI_VOICES),
    }


def _is_custom_voice_id(vname):
    s = str(vname or "").strip()
    return s.startswith("voice_") or s.startswith("voicekey_") or s.startswith("voices/")


def gemini_tts_generate_wav(text, voice_name, api_key, cache_dir=None, timeout=22):
    clean = str(text or "").strip()
    if not clean:
        return None, "बोलने के लिए पाठ खाली है"
    if len(clean) > 2200:
        clean = clean[:2200]
    raw_v = str(voice_name or "Kore").strip()
    is_custom = _is_custom_voice_id(raw_v)
    vname = raw_v if is_custom else _norm_gemini_voice(raw_v)
    gk = str(api_key or "").strip()
    if not gk:
        return None, "पहले एआई बिल्डर के कुंजी वॉल्ट में जेमिनी एपीआई कुंजी सेव करें"

    cpath = ""
    if cache_dir:
        try:
            os.makedirs(cache_dir, exist_ok=True)
            ckey = hashlib.sha256(f"gemtts125|{vname}|{clean}".encode("utf-8")).hexdigest()[:28]
            cpath = os.path.join(cache_dir, f"g_{ckey}.wav")
            if os.path.isfile(cpath) and os.path.getsize(cpath) > 1000:
                with open(cpath, "rb") as f:
                    return f.read(), f"gemini:{vname}:cache"
        except Exception:
            cpath = ""

    tts_models = (
        ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-tts"]
        if is_custom
        else ["gemini-3.1-flash-tts-preview", "gemini-3.8-flash-tts", "gemini-2.5-flash-tts"]
    )
    last_reason = "जेमिनी आवाज़ सर्वर से ऑडियो प्राप्त नहीं हुआ"

    for mid in tts_models:
        url = f"{GEMINI_API_BASE}/models/{urllib.parse.quote(mid)}:generateContent"
        if is_custom or ("3.8" in mid):
            v_cfg = {"voice": vname}
        else:
            v_cfg = {"prebuiltVoiceConfig": {"voiceName": vname}}

        payload = {
            "contents": [{"role": "user", "parts": [{"text": clean}]}],
            "generationConfig": {
                "responseModalities": ["AUDIO"],
                "speechConfig": {
                    "voiceConfig": v_cfg,
                },
            },
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "x-goog-api-key": gk,
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": "DSM-Prime-AI-Builder/127",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            cands = data.get("candidates") or []
            if not cands:
                last_reason = f"{mid}: खाली उत्तर"
                continue
            parts = ((cands[0].get("content") or {}).get("parts") or [])
            audio_b64 = ""
            mime_t = "audio/L16;rate=24000"
            for pt in parts:
                inl = pt.get("inlineData") or pt.get("inline_data") or {}
                if inl.get("data"):
                    audio_b64 = str(inl.get("data"))
                    mime_t = str(inl.get("mimeType") or inl.get("mime_type") or mime_t)
                    break
            if not audio_b64:
                last_reason = f"{mid}: ऑडियो डेटा नहीं मिला"
                continue
            raw_bytes = base64.b64decode(audio_b64)
            sr = 24000
            m_sr = re.search(r"rate=(\d+)", mime_t)
            if m_sr:
                try:
                    sr = int(m_sr.group(1))
                except Exception:
                    sr = 24000
            wav_bytes = _pcm16_to_wav(raw_bytes, sample_rate=sr) if ("wav" not in mime_t.lower() and raw_bytes[:4] != b"RIFF") else raw_bytes
            if cpath and len(wav_bytes) > 1000:
                try:
                    with open(cpath, "wb") as f:
                        f.write(wav_bytes)
                except Exception:
                    pass
            return wav_bytes, f"gemini:{vname}:{mid}"
        except urllib.error.HTTPError as he:
            eb = ""
            try:
                eb = he.read().decode("utf-8", errors="ignore")[:240]
            except Exception:
                pass
            if he.code == 429:
                last_reason = "जेमिनी आवाज़ सीमा (429) अभी भरी है — कुछ सेकंड बाद पुनः प्रयास करें"
            elif he.code in (401, 403):
                last_reason = "जेमिनी एपीआई कुंजी अमान्य या अवरुद्ध है"
                break
            elif he.code == 404:
                last_reason = f"{mid} उपलब्ध नहीं (404)"
            else:
                last_reason = f"जेमिनी आवाज़ त्रुटि {he.code}: {eb[:90]}"
            continue
        except Exception as e:
            last_reason = f"जेमिनी आवाज़ समय समाप्त या नेटवर्क त्रुटि: {str(e)[:60]}"
            continue
    return None, last_reason


def replicate_user_voice(payload, base_dir, load_secrets_fn, save_secrets_fn):
    """Official Gemini Voices API 1-Click Voice Cloning (POST /v1beta/voices, type='replicated')."""
    sec = load_secrets_fn()
    gk = str(sec.get("gemini_api_key") or "").strip()
    if not gk:
        return {"ok": False, "error": "पहले एआई बिल्डर के कुंजी वॉल्ट में जेमिनी एपीआई कुंजी सेव करें"}

    src_b64 = str((payload or {}).get("source_audio_b64") or "").strip()
    con_b64 = str((payload or {}).get("consent_audio_b64") or "").strip()
    src_mime = str((payload or {}).get("source_mime") or "audio/wav").strip()
    con_mime = str((payload or {}).get("consent_mime") or "audio/wav").strip()
    disp_name = str((payload or {}).get("display_name") or "मेरी क्लोन आवाज़").strip()[:48]

    if "," in src_b64 and src_b64.startswith("data:"):
        src_b64 = src_b64.split(",", 1)[1]
    if "," in con_b64 and con_b64.startswith("data:"):
        con_b64 = con_b64.split(",", 1)[1]

    if len(src_b64) < 1000:
        return {"ok": False, "error": "पहले आवाज़ नमूना (कम से कम 15 सेकंड साफ़ हिंदी) रिकॉर्ड करें"}
    if len(con_b64) < 500:
        return {"ok": False, "error": "पहले सहमति वाक्य (5 से 8 सेकंड) स्पष्ट हिंदी में रिकॉर्ड करें"}

    url = f"{GEMINI_API_BASE}/voices"
    req_body = {
        "store": True,
        "display_name": disp_name,
        "type": "replicated",
        "replicated": {
            "source_audio": {"mime_type": src_mime, "data": src_b64},
            "consent_audio": {"mime_type": con_mime, "data": con_b64},
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(req_body).encode("utf-8"),
        headers={
            "x-goog-api-key": gk,
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "DSM-Prime-AI-Builder/127",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            res = json.loads(resp.read().decode("utf-8"))
        vid = str(res.get("id") or res.get("key") or res.get("name") or "").strip()
        if not vid:
            return {"ok": False, "error": "गूगल से क्लोन वॉइस आईडी प्राप्त नहीं हुई"}
        sec["gemini_cloned_voice_id"] = vid
        sec["gemini_cloned_voice_name"] = disp_name
        sec["gemini_voice"] = vid
        save_secrets_fn(sec)
        return {
            "ok": True,
            "mode": "gemini_replicated",
            "voice_id": vid,
            "display_name": disp_name,
            "message": f"✅ आपकी असली आवाज़ का जेमिनी क्लोन बन गया ({disp_name}) और 5वें सेक्शन में चालू हो गया!",
        }
    except urllib.error.HTTPError as he:
        eb = ""
        try:
            eb = he.read().decode("utf-8", errors="ignore")[:380]
        except Exception:
            pass
        detail = _extract_google_err_detail(eb)
        if he.code in (400, 403, 404, 429):
            return {
                "ok": False,
                "api_restricted": True,
                "http_code": he.code,
                "error": f"गूगल जेमिनी की वॉइस क्लोनिंग सेवा (HTTP {he.code}) अभी आपकी मुफ़्त कुंजी पर सीमित है। आपकी रिकॉर्ड आवाज़ से स्थानीय निजी प्रोफ़ाइल तैयार की जा रही है। ({detail})",
            }
        return {"ok": False, "error": f"क्लोनिंग त्रुटि (HTTP {he.code}): {detail}"}
    except Exception as e:
        return {"ok": False, "error": f"क्लोनिंग संपर्क त्रुटि: {str(e)[:120]}"}


_GEN_JOBS = {}
_GEN_JOBS_LOCK = threading.Lock()


def start_generate_job(payload, base_dir, load_secrets_fn, load_master_cfg_fn):
    """Starts generate_ai_plan in a background thread and returns job_id in <20ms (immune to proxy/4G drops!)."""
    jid = "JOB_" + time.strftime("%H%M%S") + "_" + secrets.token_hex(3).upper()
    job_rec = {
        "ok": True,
        "job_id": jid,
        "status": "running",
        "stage_hi": "जेमिनी को आदेश भेजा जा रहा है...",
        "started_at": time.time(),
        "result": None,
        "error": "",
    }
    with _GEN_JOBS_LOCK:
        now_t = time.time()
        for old_k in [k for k, v in _GEN_JOBS.items() if now_t - v.get("started_at", 0) > 600]:
            _GEN_JOBS.pop(old_k, None)
        _GEN_JOBS[jid] = job_rec

    def _stage_cb(msg_hi):
        with _GEN_JOBS_LOCK:
            if jid in _GEN_JOBS:
                _GEN_JOBS[jid]["stage_hi"] = str(msg_hi)

    def _worker():
        try:
            res = generate_ai_plan(payload, base_dir, load_secrets_fn, load_master_cfg_fn, stage_cb=_stage_cb)
            with _GEN_JOBS_LOCK:
                if jid in _GEN_JOBS:
                    if isinstance(res, dict) and res.get("ok"):
                        _GEN_JOBS[jid]["status"] = "done"
                        _GEN_JOBS[jid]["result"] = res
                    else:
                        _GEN_JOBS[jid]["status"] = "error"
                        _GEN_JOBS[jid]["error"] = str((res or {}).get("error") or "जेमिनी से उत्तर नहीं मिला")
        except Exception as exc:
            with _GEN_JOBS_LOCK:
                if jid in _GEN_JOBS:
                    _GEN_JOBS[jid]["status"] = "error"
                    _GEN_JOBS[jid]["error"] = str(exc)

    th = threading.Thread(target=_worker, daemon=True)
    th.start()
    return {"ok": True, "async": True, "job_id": jid, "status": "running", "stage_hi": job_rec["stage_hi"]}


def get_generate_job(job_id):
    jid = str(job_id or "").strip()
    with _GEN_JOBS_LOCK:
        rec = _GEN_JOBS.get(jid)
        if not rec:
            return {"ok": False, "status": "missing", "error": "यह कार्य सर्वर पर समाप्त या रीस्टार्ट हो गया — कृपया दोबारा भेजें"}
        elapsed = round(time.time() - rec.get("started_at", time.time()), 1)
        if rec["status"] == "done":
            return {"ok": True, "status": "done", "elapsed_sec": elapsed, "result": rec["result"]}
        if rec["status"] == "error":
            return {"ok": True, "status": "error", "elapsed_sec": elapsed, "error": rec["error"]}
        return {"ok": True, "status": "running", "elapsed_sec": elapsed, "stage_hi": rec.get("stage_hi", "सोच रहा है...")}


def _ist_str(epoch_s=None):
    ts = int(epoch_s if epoch_s is not None else time.time())
    dt = datetime.fromtimestamp(ts + 19800, tz=timezone.utc)
    return dt.strftime("%d-%m-%Y %H:%M:%S IST")


def _snap_dir(base_dir):
    d = os.path.join(base_dir, "backups", "ai_builder_snapshots")
    os.makedirs(d, exist_ok=True)
    return d


def _hist_path(base_dir):
    d = os.path.join(base_dir, "backups")
    os.makedirs(d, exist_ok=True)
    return os.path.join(d, "ai_builder_history.json")


def _load_history(base_dir):
    fp = _hist_path(base_dir)
    if not os.path.isfile(fp):
        return []
    try:
        rows = json.loads(open(fp, "r", encoding="utf-8").read())
        return rows if isinstance(rows, list) else []
    except Exception:
        return []


def _save_history(base_dir, rows):
    fp = _hist_path(base_dir)
    with open(fp, "w", encoding="utf-8") as f:
        json.dump(rows[:30], f, ensure_ascii=False, indent=2)


def _live_bundle_path(base_dir):
    d = os.path.join(base_dir, "backups")
    os.makedirs(d, exist_ok=True)
    return os.path.join(d, "ai_live_overrides.json")


def _load_live_bundle(base_dir):
    fp = _live_bundle_path(base_dir)
    if not os.path.isfile(fp):
        return {"updated_at": "", "mods": {}}
    try:
        d = json.loads(open(fp, "r", encoding="utf-8").read())
        if isinstance(d, dict) and isinstance(d.get("mods"), dict):
            return d
    except Exception:
        pass
    return {"updated_at": "", "mods": {}}


def _save_live_bundle(base_dir, bundle):
    fp = _live_bundle_path(base_dir)
    bundle["updated_at"] = _ist_str()
    tmp = fp + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(bundle, f, ensure_ascii=False)
    os.replace(tmp, fp)


def get_live_bundle(base_dir):
    b = _load_live_bundle(base_dir)
    mods_list = []
    for path, info in (b.get("mods") or {}).items():
        if isinstance(info, dict) and info.get("content"):
            mods_list.append({
                "path": path,
                "kind": info.get("kind") or ("css" if path.endswith(".css") else "js"),
                "snap_id": info.get("snap_id") or "",
                "ts": int(info.get("ts") or 0),
                "content": info.get("content") or "",
            })
    mods_list.sort(key=lambda x: x["ts"])
    return {"ok": True, "updated_at": b.get("updated_at") or "", "mods": mods_list}


def _is_path_safe(rel_path):
    p = str(rel_path or "").strip().replace("\\", "/")
    if not p or p.startswith("/") or ".." in p or p.startswith("."):
        return False, "अमान्य फाइल पथ"
    if not re.match(r"^[A-Za-z0-9_\-./]+$", p):
        return False, "फाइल नाम में अमान्य अक्षर हैं"
    low = os.path.basename(p).lower()
    if low in FORBIDDEN_FILENAMES or low.endswith(FORBIDDEN_EXTS):
        return False, f"सुरक्षा रोक: {low} को बदला नहीं जा सकता"
    return True, p


def _strict_js_lint(code):
    i = 0
    n = len(code)
    line = 1
    in_lc = False
    in_bc = False
    stack = []
    errors = []
    prev_val = ""
    while i < n:
        ch = code[i]
        nxt = code[i + 1] if i + 1 < n else ""
        if ch == "\n":
            line += 1
            if in_lc:
                in_lc = False
            i += 1
            continue
        if in_lc:
            i += 1
            continue
        if in_bc:
            if ch == "*" and nxt == "/":
                in_bc = False
                i += 2
                continue
            i += 1
            continue
        if ch.isspace():
            i += 1
            continue
        if ch == "/" and nxt == "/":
            in_lc = True
            i += 2
            continue
        if ch == "/" and nxt == "*":
            in_bc = True
            i += 2
            continue
        if ch == "/" and prev_val in ("", "(", ",", "=", ":", "[", "!", "&", "|", "?", "{", ";", "return", "case", "typeof", "in", "&&", "||"):
            j = i + 1
            esc = False
            in_cc = False
            closed = False
            while j < n and code[j] != "\n":
                rc = code[j]
                if esc:
                    esc = False
                elif rc == "\\":
                    esc = True
                elif rc == "[":
                    in_cc = True
                elif rc == "]":
                    in_cc = False
                elif rc == "/" and not in_cc:
                    closed = True
                    j += 1
                    break
                j += 1
            if closed:
                while j < n and code[j].isalpha():
                    j += 1
                prev_val = "REG"
                i = j
                continue
        if ch in ('"', "'", "`"):
            q = ch
            j = i + 1
            closed = False
            while j < n:
                sc = code[j]
                if sc == "\\":
                    j += 2
                    continue
                if sc == "\n" and q != "`":
                    errors.append(f"पंक्ति {line}: अधूरी स्ट्रिंग ({q})")
                    break
                if sc == "\n" and q == "`":
                    line += 1
                if sc == q:
                    closed = True
                    j += 1
                    break
                j += 1
            if not closed and not errors:
                errors.append(f"पंक्ति {line}: फाइल के अंत तक स्ट्रिंग बंद नहीं हुई")
            prev_val = "STR"
            i = j
            continue
        if ch.isalpha() or ch in "_$":
            j = i
            while j < n and (code[j].isalnum() or code[j] in "_$"):
                j += 1
            prev_val = code[i:j]
            i = j
            continue
        if ch in "({[":
            stack.append((ch, line))
            prev_val = ch
            i += 1
            continue
        if ch in ")}]":
            if not stack:
                errors.append(f"पंक्ति {line}: अतिरिक्त बंद चिह्न {ch}")
            else:
                op, op_ln = stack.pop()
                if (op, ch) not in (("(", ")"), ("{", "}"), ("[", "]")):
                    errors.append(f"पंक्ति {line}: असंगत कोष्ठक {op} (पंक्ति {op_ln}) व {ch}")
            prev_val = ch
            i += 1
            continue
        if ch + nxt in ("&&", "||", "==", "!=", "<=", ">=", "=>"):
            prev_val = ch + nxt
            i += 2
            continue
        prev_val = ch
        i += 1
    if in_bc:
        errors.append("फाइल के अंत तक ब्लॉक कमेंट बंद नहीं हुआ")
    if stack:
        op, op_ln = stack[-1]
        errors.append(f"कोष्ठक {op} (पंक्ति {op_ln}) बंद नहीं हुआ")
    return errors


def _strict_css_lint(code):
    d = 0
    bc = False
    i = 0
    n = len(code)
    while i < n:
        if bc:
            if code[i:i + 2] == "*/":
                bc = False
                i += 2
                continue
            i += 1
            continue
        if code[i:i + 2] == "/*":
            bc = True
            i += 2
            continue
        if code[i] == "{":
            d += 1
        elif code[i] == "}":
            d -= 1
            if d < 0:
                return ["सीएसएस में अतिरिक्त बंद कोष्ठक '}' है"]
        i += 1
    if bc:
        return ["सीएसएस कमेंट बंद नहीं हुआ"]
    if d != 0:
        return [f"सीएसएस में {d} कोष्ठक बंद नहीं हुए"]
    return []


def validate_proposed_file(path, content):
    ok_p, clean_p = _is_path_safe(path)
    if not ok_p:
        return {"ok": False, "path": path, "errors": [clean_p]}
    txt = str(content or "")
    if len(txt.strip()) < 5:
        return {"ok": False, "path": clean_p, "errors": ["फाइल की सामग्री खाली है"]}
    ext = os.path.splitext(clean_p)[1].lower()
    errs = []
    if ext == ".py":
        try:
            compile(txt, clean_p, "exec")
        except SyntaxError as se:
            errs.append(f"पायथन सिंटैक्स त्रुटि (पंक्ति {se.lineno}): {se.msg}")
    elif ext == ".js":
        errs.extend(_strict_js_lint(txt))
    elif ext == ".css":
        errs.extend(_strict_css_lint(txt))
    elif ext == ".json":
        try:
            json.loads(txt)
        except Exception as je:
            errs.append(f"जेसन त्रुटि: {str(je)[:120]}")
    elif ext in (".html", ".htm"):
        low = txt.lower()
        if "<html" not in low or "</html>" not in low or "<body" not in low:
            errs.append("एचटीएमएल फाइल अधूरी है (<html/body/</html> गायब)")
    return {"ok": len(errs) == 0, "path": clean_p, "errors": errs, "lines": txt.count("\n") + 1, "bytes": len(txt.encode("utf-8"))}


def _github_req(token, method, api_path, body_obj=None, timeout=18):
    url = GITHUB_API_BASE + api_path
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "User-Agent": "DSM-Prime-AI-Builder/127",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    data = None
    if body_obj is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body_obj).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method=method.upper())
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw.strip() else {}
    except urllib.error.HTTPError as he:
        eb = ""
        try:
            eb = he.read().decode("utf-8", errors="ignore")[:260]
        except Exception:
            pass
        raise RuntimeError(f"गिटहब HTTP {he.code}: {eb}")


def github_list_files(token, repo, branch="main", force=False):
    ck = f"{repo}|{branch}"
    if (not force) and _TREE_CACHE["key"] == ck and (time.time() - _TREE_CACHE["ts"]) < 60.0 and _TREE_CACHE["files"]:
        return list(_TREE_CACHE["files"])
    res = _github_req(token, "GET", f"/repos/{repo}/git/trees/{urllib.parse.quote(branch)}?recursive=1", timeout=15)
    out = []
    for item in (res.get("tree") or []):
        if item.get("type") == "blob":
            p = str(item.get("path") or "")
            if p and not p.endswith(".png") and not p.endswith(".jpg") and not p.endswith(".zip"):
                out.append({"path": p, "size": int(item.get("size") or 0), "sha": str(item.get("sha") or "")})
    out.sort(key=lambda x: x["path"])
    _TREE_CACHE.update({"key": ck, "ts": time.time(), "files": out})
    return list(out)


def github_read_file(token, repo, branch, rel_path):
    ok_p, clean_p = _is_path_safe(rel_path)
    if not ok_p:
        raise ValueError(clean_p)
    q_path = urllib.parse.quote(clean_p, safe="/")
    res = _github_req(token, "GET", f"/repos/{repo}/contents/{q_path}?ref={urllib.parse.quote(branch)}", timeout=15)
    b64_c = str(res.get("content") or "").replace("\n", "")
    txt = base64.b64decode(b64_c).decode("utf-8", errors="replace") if b64_c else ""
    return {"path": clean_p, "sha": str(res.get("sha") or ""), "content": txt, "size": len(txt.encode("utf-8"))}


def github_put_file(token, repo, branch, rel_path, content_str, commit_msg, sha=None):
    ok_p, clean_p = _is_path_safe(rel_path)
    if not ok_p:
        raise ValueError(clean_p)
    q_path = urllib.parse.quote(clean_p, safe="/")
    if sha is None:
        try:
            cur = _github_req(token, "GET", f"/repos/{repo}/contents/{q_path}?ref={urllib.parse.quote(branch)}", timeout=10)
            sha = cur.get("sha")
        except Exception:
            sha = None
    body = {
        "message": str(commit_msg or f"DSM AI Builder: {clean_p}")[:120],
        "content": base64.b64encode(str(content_str).encode("utf-8")).decode("ascii"),
        "branch": branch,
    }
    if sha:
        body["sha"] = sha
    out = _github_req(token, "PUT", f"/repos/{repo}/contents/{q_path}", body_obj=body, timeout=20)
    return {"path": clean_p, "sha": ((out.get("content") or {}).get("sha") or "")[:12]}


def github_delete_file(token, repo, branch, rel_path, commit_msg):
    ok_p, clean_p = _is_path_safe(rel_path)
    if not ok_p:
        raise ValueError(clean_p)
    q_path = urllib.parse.quote(clean_p, safe="/")
    cur = _github_req(token, "GET", f"/repos/{repo}/contents/{q_path}?ref={urllib.parse.quote(branch)}", timeout=10)
    sha = cur.get("sha")
    if not sha:
        return {"path": clean_p, "deleted": False}
    _github_req(token, "DELETE", f"/repos/{repo}/contents/{q_path}", body_obj={
        "message": str(commit_msg or f"DSM AI Rollback delete: {clean_p}")[:120],
        "sha": sha,
        "branch": branch,
    }, timeout=15)
    return {"path": clean_p, "deleted": True}


def gemini_list_models(api_key, force=False):
    if (not force) and _MODELS_CACHE["models"] and (time.time() - _MODELS_CACHE["ts"]) < 600.0:
        return list(_MODELS_CACHE["models"])
    url = f"{GEMINI_API_BASE}/models?pageSize=50"
    req = urllib.request.Request(url, headers={
        "x-goog-api-key": api_key,
        "Accept": "application/json",
        "User-Agent": "DSM-Prime-AI-Builder/127",
    }, method="GET")
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    found = []
    for m in (data.get("models") or []):
        methods = m.get("supportedGenerationMethods") or []
        if "generateContent" not in methods:
            continue
        raw_name = str(m.get("name") or "")
        mid = raw_name.replace("models/", "")
        if not mid or "embedding" in mid or "aqa" in mid or "imagen" in mid:
            continue
        disp = str(m.get("displayName") or mid)
        found.append({"id": mid, "label": f"{disp} ({mid})"})
    if found:
        # v117 Smart Coding Ranking: Free-API coding champions FIRST, paid flagship next, non-coding image/tts/transcribe at bottom!
        def _rank(item):
            s = item["id"].lower()
            if any(k in s for k in ("image", "tts", "transcribe", "banana", "audio")):
                return 10
            if "4-hydrogen" in s:
                return 0
            if "3.8-flash" in s:
                return 1
            if "4-argon" in s:
                return 2
            if "4-helium" in s:
                return 3
            if "3.7-flash" in s or "3.6-flash" in s or "3.5-flash" in s or "3-flash" in s:
                return 4
            if "4-neon" in s:
                return 5
            if "4-carbon" in s:
                return 6
            if "3.1-pro" in s:
                return 7
            if "lite" in s or "8b" in s:
                return 8
            return 9
        found.sort(key=_rank)
        _MODELS_CACHE.update({"ts": time.time(), "models": found[:18]})
        return list(_MODELS_CACHE["models"])
    return list(DEFAULT_MODELS)


def _build_thinking_cfg(model_id, r_level):
    s = str(model_id or "").lower()
    cfg_r = REASONING_LEVELS[_norm_reasoning_level(r_level)]
    if any(k in s for k in ("gemini-3", "gemini-4", "neon", "carbon", "hydrogen", "helium", "argon")):
        return {"thinkingLevel": cfg_r["level"]}, "thinkingLevel"
    if "2.5" in s or "thinking" in s:
        return {"thinkingBudget": cfg_r["budget"]}, "thinkingBudget"
    return None, "none"


def _ping_single_model(api_key, model_id, timeout=9.5):
    mid = str(model_id or "").strip().replace("models/", "")
    url = f"{GEMINI_API_BASE}/models/{urllib.parse.quote(mid)}:generateContent"
    g_cfg = {"maxOutputTokens": 4, "temperature": 0.0}
    low_m = mid.lower()
    if any(k in low_m for k in ("gemini-3", "gemini-4", "hydrogen", "helium", "neon", "carbon")):
        g_cfg["thinkingConfig"] = {"thinkingLevel": "LOW"}
    elif "2.5" in low_m:
        g_cfg["thinkingConfig"] = {"thinkingBudget": 0}
    payload = {
        "contents": [{"role": "user", "parts": [{"text": "hi"}]}],
        "generationConfig": g_cfg,
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "DSM-Prime-AI-Builder/127",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            _ = resp.read()
        return {"model": mid, "ok": True, "code": 200, "reason_hi": "चालू है"}
    except urllib.error.HTTPError as he:
        eb = ""
        try:
            eb = he.read().decode("utf-8", errors="ignore")[:260]
        except Exception:
            pass
        low = eb.lower()
        if he.code == 429:
            if "limit: 0" in low or "limit:0" in low or "free_tier" in low or "billing" in low:
                return {"model": mid, "ok": False, "code": 429, "limit_zero": True, "reason_hi": "मुफ़्त कुंजी पर सीमा 0 (बिलिंग ज़रूरी)"}
            return {"model": mid, "ok": False, "code": 429, "limit_zero": False, "reason_hi": "प्रति-मिनट सीमा 429 भरी"}
        if he.code == 404:
            return {"model": mid, "ok": False, "code": 404, "reason_hi": "उपलब्ध नहीं (404)"}
        return {"model": mid, "ok": False, "code": he.code, "reason_hi": f"त्रुटि {he.code}"}
    except Exception as e:
        return {"model": mid, "ok": False, "code": 0, "reason_hi": str(e)[:80]}


def probe_working_models(payload, base_dir, load_secrets_fn, load_master_cfg_fn):
    sec = load_secrets_fn()
    gk = str((payload or {}).get("gemini_api_key") or "").strip() or str(sec.get("gemini_api_key") or "").strip()
    if not gk:
        return {"ok": False, "error": "पहले कुंजी वॉल्ट में अपनी जेमिनी एपीआई कुंजी सेव करें"}
    force = bool((payload or {}).get("force", True))
    if (not force) and _PROBE_CACHE["results"] and (time.time() - _PROBE_CACHE["ts"]) < 300.0:
        return {
            "ok": True,
            "results": dict(_PROBE_CACHE["results"]),
            "working": list(_PROBE_CACHE["working"]),
            "best": _PROBE_CACHE["best"],
            "message": f"पिछली जाँच से {len(_PROBE_CACHE['working'])} चालू मॉडल मिले",
        }

    # Combine preferred models + live models from user's own key (text/coding only)
    base_list = [
        "gemini-4-neon",
        "gemini-4-carbon",
        "gemini-4-hydrogen",
        "gemini-4-helium",
        "gemini-3.8-flash",
        "gemini-3.5-flash",
        "gemini-3.5-flash-lite",
        "gemini-3-flash-preview",
    ]
    check_list = list(base_list)
    try:
        dyn = gemini_list_models(gk, force=False)
        for m in dyn:
            mid = str(m.get("id") or "")
            low = mid.lower()
            if mid and mid not in check_list and not any(k in low for k in ("image", "tts", "transcribe", "banana", "audio", "embedding", "customtools")):
                check_list.append(mid)
            if len(check_list) >= 11:
                break
    except Exception:
        pass

    results = {}
    t0 = time.time()
    with ThreadPoolExecutor(max_workers=min(10, max(1, len(check_list)))) as pool:
        fut_map = {pool.submit(_ping_single_model, gk, mid, 9.5): mid for mid in check_list}
        for fut in as_completed(fut_map):
            mid = fut_map[fut]
            try:
                results[mid] = fut.result()
            except Exception as e:
                results[mid] = {"model": mid, "ok": False, "code": 0, "reason_hi": str(e)[:70]}

    # Preserve clean priority order
    ordered_results = {mid: results[mid] for mid in check_list if mid in results}
    working = [mid for mid in check_list if ordered_results.get(mid, {}).get("ok")]
    best = working[0] if working else ""
    elapsed = round(time.time() - t0, 1)
    _PROBE_CACHE.update({"ts": time.time(), "results": ordered_results, "working": working, "best": best})

    if working:
        msg = f"✅ {elapsed} सेकंड में जाँच पूरी: {len(working)} मॉडल तुरंत चालू मिले — सबसे शक्तिशाली: {best}"
    else:
        msg = f"⚠ {elapsed} सेकंड में जाँच पूरी: अभी सभी {len(check_list)} मॉडलों पर गूगल सीमा (429) आ रही है — कृपया गूगल एआई स्टूडियो में अपनी दैनिक सीमा या बिलिंग स्थिति देखें"
    return {"ok": True, "results": ordered_results, "working": working, "best": best, "elapsed_sec": elapsed, "message": msg}


def _extract_google_err_detail(eb):
    try:
        j = json.loads(eb)
        m = str(((j.get("error") or {}).get("message") or "")).strip()
        if m:
            return m[:200]
    except Exception:
        pass
    return str(eb or "").strip()[:180]


def gemini_generate_raw(api_key, model_id, system_text, user_text, reasoning_level="high", images=None, timeout=42):
    mid = str(model_id or "gemini-4-hydrogen").strip().replace("models/", "")
    r_lvl = _norm_reasoning_level(reasoning_level)
    url = f"{GEMINI_API_BASE}/models/{urllib.parse.quote(mid)}:generateContent"

    user_parts = [{"text": user_text}]
    for img in (images or [])[:3]:
        if isinstance(img, dict) and img.get("data"):
            mime = str(img.get("mime") or "image/jpeg").strip()
            b64_d = str(img.get("data") or "").strip()
            if "," in b64_d and b64_d.startswith("data:"):
                b64_d = b64_d.split(",", 1)[1]
            if b64_d:
                user_parts.append({"inlineData": {"mimeType": mime, "data": b64_d}})

    def _call_once(think_obj):
        gen_cfg = {
            "temperature": 0.15,
            "responseMimeType": "application/json",
            "maxOutputTokens": 16384,
        }
        if think_obj:
            gen_cfg["thinkingConfig"] = think_obj
        payload = {
            "systemInstruction": {"parts": [{"text": system_text}]},
            "contents": [{"role": "user", "parts": user_parts}],
            "generationConfig": gen_cfg,
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "x-goog-api-key": api_key,
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": "DSM-Prime-AI-Builder/127",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))

    think_cfg, think_mode = _build_thinking_cfg(mid, r_lvl)
    res = None
    applied_think = r_lvl if think_cfg else "model_default"

    try:
        res = _call_once(think_cfg)
    except urllib.error.HTTPError as he:
        eb = ""
        try:
            eb = he.read().decode("utf-8", errors="ignore")[:500]
        except Exception:
            pass
        detail = _extract_google_err_detail(eb)
        if he.code == 429:
            low_eb = eb.lower()
            if "limit: 0" in low_eb or "limit:0" in low_eb or "free_tier" in low_eb or "freetier" in low_eb or "billing" in low_eb:
                raise RuntimeError(
                    f"मॉडल ({mid}) आपकी मुफ़्त एपीआई कुंजी पर बंद है (सीमा 0 · बिलिंग ज़रूरी)। ऊपर मेन्यू से 'ऑटो' या 'रोज़मर्रा के कामों में मदद' चुनें। (गूगल संदेश: {detail})"
                )
            raise RuntimeError(
                f"मॉडल ({mid}) पर गूगल सीमा (429) आई है। ऊपर मेन्यू में 'ऑटो' चुनें या 'चालू मॉडल जाँचें' दबाकर देखें कौन-सा मॉडल अभी चालू है। (गूगल संदेश: {detail})"
            )
        if he.code in (401, 403):
            raise RuntimeError("जेमिनी एपीआई कुंजी अमान्य या अवरुद्ध है — कुंजी वॉल्ट में सही कुंजी जाँचें")
        if he.code == 400 and think_cfg and ("thinking" in eb.lower() or "unknown name" in eb.lower()):
            try:
                if think_mode == "thinkingLevel":
                    res = _call_once({"thinkingBudget": REASONING_LEVELS[r_lvl]["budget"]})
                    applied_think = r_lvl
                else:
                    res = _call_once(None)
                    applied_think = "model_default"
            except urllib.error.HTTPError as he2:
                if he2.code == 400:
                    res = _call_once(None)
                    applied_think = "model_default"
                else:
                    raise RuntimeError(f"जेमिनी एचटीटीपी {he2.code}: {detail}")
        else:
            raise RuntimeError(f"जेमिनी एचटीटीपी {he.code}: {detail}")

    cands = (res or {}).get("candidates") or []
    if not cands:
        raise RuntimeError("जेमिनी से कोई उत्तर प्राप्त नहीं हुआ")
    parts = ((cands[0].get("content") or {}).get("parts") or [])
    non_thought = [str(p.get("text") or "") for p in parts if not p.get("thought")]
    txt = "".join(non_thought).strip() or "".join(str(p.get("text") or "") for p in parts).strip()
    return txt, applied_think


def _extract_json_obj(raw_txt):
    s = str(raw_txt or "").strip()
    if s.startswith("```"):
        s = re.sub(r"^```[a-zA-Z0-9]*\s*", "", s)
        s = re.sub(r"\s*```$", "", s)
    try:
        return json.loads(s)
    except Exception:
        m = re.search(r"\{.*\}", s, re.S)
        if m:
            return json.loads(m.group(0))
        raise ValueError("जेमिनी का उत्तर मान्य जेसन प्रारूप में नहीं आया — कृपया दोबारा प्रयास करें")


def _apply_search_replace_edits(orig_text, edits):
    txt = str(orig_text)
    applied = 0
    for idx, ed in enumerate(edits or []):
        old_s = str(ed.get("find") or "")
        new_s = str(ed.get("replace") if ed.get("replace") is not None else "")
        if not old_s:
            continue
        if old_s not in txt:
            raise ValueError(f"बदलाव #{idx + 1} मूल फाइल में सटीक मेल नहीं खाया")
        txt = txt.replace(old_s, new_s, 1)
        applied += 1
    if applied == 0:
        raise ValueError("कोई भी सटीक बदलाव लागू नहीं हो सका")
    return txt


def list_snapshots(base_dir):
    sd = _snap_dir(base_dir)
    out = []
    for fn in sorted(os.listdir(sd), reverse=True):
        if not fn.endswith(".json"):
            continue
        fp = os.path.join(sd, fn)
        try:
            d = json.loads(open(fp, "r", encoding="utf-8").read())
            out.append({
                "id": d.get("id") or fn.replace(".json", ""),
                "created_at": d.get("created_at") or "",
                "summary": d.get("summary") or "",
                "files": [f.get("path") for f in (d.get("files") or [])],
            })
        except Exception:
            pass
    return out[:20]


def get_status(base_dir, load_secrets_fn, load_master_cfg_fn):
    sec = load_secrets_fn()
    cfg = load_master_cfg_fn()
    g_key = str(sec.get("gemini_api_key") or "").strip()
    gh_tok = str(sec.get("github_token") or "").strip()
    return {
        "ok": True,
        "gemini_key_saved": bool(g_key),
        "gemini_key_mask": (g_key[:6] + "..." + g_key[-4:]) if len(g_key) >= 12 else ("सेव है" if g_key else ""),
        "github_token_saved": bool(gh_tok),
        "github_token_mask": (gh_tok[:8] + "..." + gh_tok[-4:]) if len(gh_tok) >= 14 else ("सेव है" if gh_tok else ""),
        "github_repo": str(cfg.get("github_repo") or "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-"),
        "github_branch": str(cfg.get("github_branch") or "main"),
        "default_model": str(sec.get("gemini_model") or "auto"),
        "default_preset": _preset_for_model(sec.get("gemini_preset") or sec.get("gemini_model") or "auto"),
        "reasoning_level": _norm_reasoning_level(sec.get("gemini_reasoning_level") or "high"),
        "model_locked": True,
        "gemini_voice": (str(sec.get("gemini_voice") or "Kore").strip() if _is_custom_voice_id(sec.get("gemini_voice") or "") else _norm_gemini_voice(sec.get("gemini_voice") or "Kore")),
        "cloned_voice_id": str(sec.get("gemini_cloned_voice_id") or "").strip(),
        "cloned_voice_name": str(sec.get("gemini_cloned_voice_name") or "").strip(),
        "voices": list(GEMINI_VOICES),
        "probe_results": dict(_PROBE_CACHE["results"]),
        "working_models": list(_PROBE_CACHE["working"]),
        "best_working_model": _PROBE_CACHE["best"],
        "models": list(_MODELS_CACHE["models"] or DEFAULT_MODELS),
        "snapshots": list_snapshots(base_dir),
        "history": _load_history(base_dir)[:15],
    }


def save_vault_config(payload, base_dir, load_secrets_fn, save_secrets_fn, load_master_cfg_fn, save_master_cfg_fn):
    sec = load_secrets_fn()
    gk = str(payload.get("gemini_api_key") or "").strip()
    gt = str(payload.get("github_token") or "").strip()
    gm = str(payload.get("gemini_model") or "").strip()
    gp = str(payload.get("gemini_preset") or "").strip()
    gr = str(payload.get("reasoning_level") or "").strip()
    if gk:
        sec["gemini_api_key"] = gk
    if gt:
        sec["github_token"] = gt
    if gm:
        sec["gemini_model"] = gm
    if gp:
        sec["gemini_preset"] = _preset_for_model(gp)
    if gr:
        sec["gemini_reasoning_level"] = _norm_reasoning_level(gr)
    gv = str(payload.get("gemini_voice") or "").strip()
    if gv:
        sec["gemini_voice"] = gv if _is_custom_voice_id(gv) else _norm_gemini_voice(gv)
    if payload.get("clear_gemini_key"):
        sec.pop("gemini_api_key", None)
    save_secrets_fn(sec)

    repo = str(payload.get("github_repo") or "").strip()
    branch = str(payload.get("github_branch") or "").strip()
    if repo or branch:
        cur = load_master_cfg_fn()
        if repo:
            cur["github_repo"] = repo
        if branch:
            cur["github_branch"] = branch
        save_master_cfg_fn(cur)

    st = get_status(base_dir, load_secrets_fn, load_master_cfg_fn)
    st["message"] = "दोनों कुंजियाँ मुंबई वीपीएस लॉक वॉल्ट में सुरक्षित सेव हो गईं"
    return st


def test_connections(payload, base_dir, load_secrets_fn, load_master_cfg_fn):
    sec = load_secrets_fn()
    cfg = load_master_cfg_fn()
    which = str(payload.get("target") or "both").lower()
    out = {"ok": True}
    if which in ("both", "gemini"):
        gk = str(payload.get("gemini_api_key") or "").strip() or str(sec.get("gemini_api_key") or "").strip()
        if not gk:
            out["gemini"] = {"ok": False, "error": "जेमिनी एपीआई कुंजी सेव नहीं है"}
        else:
            try:
                mods = gemini_list_models(gk, force=True)
                out["gemini"] = {"ok": True, "count": len(mods), "models": mods, "message": f"जेमिनी एपीआई 100% सफल ({len(mods)} मॉडल उपलब्ध)"}
            except Exception as ge:
                out["gemini"] = {"ok": False, "error": str(ge)[:180]}
    if which in ("both", "github"):
        gt = str(payload.get("github_token") or "").strip() or str(sec.get("github_token") or "").strip()
        repo = str(cfg.get("github_repo") or "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-")
        branch = str(cfg.get("github_branch") or "main")
        if not gt:
            out["github"] = {"ok": False, "error": "गिटहब टोकन सेव नहीं है"}
        else:
            try:
                flist = github_list_files(gt, repo, branch, force=True)
                out["github"] = {"ok": True, "file_count": len(flist), "message": f"गिटहब कनेक्शन 100% सफल ({len(flist)} फाइलें मिलीं)"}
            except Exception as ghe:
                out["github"] = {"ok": False, "error": str(ghe)[:180]}
    return out


def generate_ai_plan(payload, base_dir, load_secrets_fn, load_master_cfg_fn, stage_cb=None):
    sec = load_secrets_fn()
    cfg = load_master_cfg_fn()
    gk = str(sec.get("gemini_api_key") or "").strip()
    gt = str(sec.get("github_token") or "").strip()
    if not gk:
        return {"ok": False, "error": "पहले 'कुंजी वॉल्ट' टैब में अपनी जेमिनी एपीआई कुंजी सेव करें"}
    if not gt:
        return {"ok": False, "error": "पहले 'कुंजी वॉल्ट' टैब में अपना गिटहब टोकन सेव करें"}

    prompt = str(payload.get("prompt") or "").strip()
    if len(prompt) < 3:
        return {"ok": False, "error": "कृपया स्पष्ट हिंदी में लिखें कि आप ऐप में क्या जोड़ना या बदलना चाहते हैं"}

    repo = str(cfg.get("github_repo") or "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-")
    branch = str(cfg.get("github_branch") or "main")
    raw_req_mod = str(payload.get("preset") or payload.get("model") or sec.get("gemini_preset") or sec.get("gemini_model") or "auto").strip()
    preset_id = _preset_for_model(raw_req_mod)
    model_id = raw_req_mod
    reasoning_level = _norm_reasoning_level(payload.get("reasoning_level") or sec.get("gemini_reasoning_level") or "high")
    mode = str(payload.get("mode") or "new_module").strip().lower()
    target_files = payload.get("target_files") if isinstance(payload.get("target_files"), list) else []
    images_in = payload.get("images") if isinstance(payload.get("images"), list) else []

    tree = github_list_files(gt, repo, branch, force=False)
    tree_names = [f["path"] for f in tree]

    # Always read ONLY minimal necessary files (strict token hygiene!)
    context_blobs = {}
    if mode == "new_module":
        # Read tail of index.html & sw.js ONLY if registering a new plugin script
        try:
            idx_obj = github_read_file(gt, repo, branch, "index.html")
            context_blobs["index.html (script tail)"] = idx_obj["content"][-4500:]
            context_blobs["_full_index_html"] = idx_obj["content"]
        except Exception:
            pass
    else:
        for tf in target_files[:2]:
            try:
                fobj = github_read_file(gt, repo, branch, tf)
                if len(fobj["content"]) <= 190000:
                    context_blobs[tf] = fobj["content"]
            except Exception:
                pass

    sys_prompt = (
        "आप DSM PRIME EXCHANGE INDIA वेब ऐप के वरिष्ठ मॉड्यूलर डेवलपर हैं।\n"
        "कठोर नियम:\n"
        "1. सभी विवरण व सारांश शुद्ध हिंदी देवनागरी लिपि में लिखें और अंक गणितीय रूप (1, 2, 3...) में दें।\n"
        "2. नया फीचर जोड़ते समय हमेशा एक अलग नई स्व-निर्भर फाइल (जैसे 40_custom_feature.js (नंबर 37, 38 व 39 पहले से मौजूद हैं)) बनाएँ जो अपना स्टाइल व एचटीएमएल खुद जोड़े, 'window.__dsmModLoaded = window.__dsmModLoaded || {}; if (window.__dsmModLoaded[\"40_custom_feature.js\"]) return; window.__dsmModLoaded[\"40_custom_feature.js\"] = true;' लिखे, और 1-क्लिक तुरंत हटाने के लिए 'window.__dsmAiCleanups = window.__dsmAiCleanups || {}; window.__dsmAiCleanups[\"40_custom_feature.js\"] = function(){ /* बनाए गए सभी डोम, स्टाइल व टाइमर हटाएँ और window.__dsmModLoaded[\"40_custom_feature.js\"]=false करें */ };' अवश्य दर्ज करे। साथ ही स्थायी सेव के लिए index.html में केवल 1 <script defer src=\"./40_custom_feature.js\"></script> जोड़ने हेतु 'edits' (find/replace) दें — कभी भी पूरी index.html दोबारा न लिखें!\n"
        "3. मौजूदा बड़ी फाइल बदलते समय 'action':'edit' के साथ सटीक 'edits': [{'find':'...','replace':'...'}] दें; नई या छोटी फाइल (<400 पंक्तियाँ) के लिए 'action':'create' या 'replace_full' के साथ पूरा 'content' दें।\n"
        "4. यदि उपयोगकर्ता कोई बदलाव माँगे (जैसे हटा दो, छिपाओ, जोड़ो, बनाओ, बदलो, ठीक करो, लॉक करो), तो हमेशा 'changes' में असली चलने वाला मॉड्यूलर कोड (जैसे 40_custom_feature.js) अवश्य बनाएँ और नीचे दिए DSM मानचित्र के सटीक आईडी उपयोग करें। केवल तभी 'changes': [] खाली रखें जब उपयोगकर्ता सिर्फ प्रश्न पूछे या जानकारी माँगे।\n"
        "5. केवल शुद्ध JSON लौटाएँ इस सटीक ढाँचे में:\n"
        "{\n"
        "  \"summary_hi\": \"हिंदी में 2-3 पंक्तियों का सटीक सारांश\",\n"
        "  \"warnings_hi\": [\"कोई चेतावनी हो तो लिखें, वरना खाली सूची\"],\n"
        "  \"changes\": [\n"
        "    {\n"
        "      \"path\": \"40_my_feature.js\",\n"
        "      \"action\": \"create\" | \"edit\" | \"replace_full\",\n"
        "      \"description_hi\": \"इस फाइल में क्या किया गया\",\n"
        "      \"content\": \"पूरा कोड (create या replace_full के लिए)\",\n"
        "      \"edits\": [{\"find\": \"मूल सटीक पंक्तियाँ\", \"replace\": \"नई पंक्तियाँ\"}]\n"
        "    }\n"
        "  ]\n"
        "}"
    )

    kw_snippets = []
    full_idx_txt = context_blobs.get("_full_index_html") or ""
    if full_idx_txt:
        raw_words = [w.lower() for w in re.findall(r"[A-Za-z0-9_]{3,}", prompt)]
        hi_map = {"बैंक": "bank", "चार्ट": "stage", "बॉर्डर": "border", "पट्टी": "patti", "वॉलेट": "wallet", "बाय": "buy", "सेल": "sell", "अलर्ट": "notif", "आवाज़": "voice", "ऑप्शन": "opt", "न्यूज़": "news", "कैलकुलेटर": "calc"}
        for hw, ew in hi_map.items():
            if hw in prompt and ew not in raw_words:
                raw_words.append(ew)
        if raw_words:
            for ln in full_idx_txt.splitlines():
                ll = ln.lower()
                if any(rw in ll for rw in raw_words[:5]) and ("id=" in ll or "class=" in ll or "onclick=" in ll):
                    kw_snippets.append(ln.strip()[:180])
                    if len(kw_snippets) >= 18:
                        break

    # v123 Auto Smart File Reader across all 53 files (extracts concise matching IDs/functions so prompt stays fast & accurate!)
    auto_file_snippets = []
    if mode == "new_module":
        for rel_f in _auto_pick_relevant_files(prompt, tree_names):
            try:
                fobj_a = github_read_file(gt, repo, branch, rel_f)
                ftxt = fobj_a.get("content") or ""
                matched_lns = []
                for ln_a in ftxt.splitlines():
                    ls = ln_a.strip()
                    if any(k in ls for k in ("window.", "function ", "id=", "getElementById", "dsmBank", "dsmReplayBank", "pane-focused")):
                        matched_lns.append(ls[:140])
                        if len(matched_lns) >= 24:
                            break
                if matched_lns:
                    auto_file_snippets.append(f"फाइल {rel_f} के मुख्य अंश:\n" + "\n".join(matched_lns))
            except Exception:
                pass

    user_parts = [
        f"उपयोगकर्ता का आदेश:\n{prompt}\n",
        f"चुना गया मोड: {'नई अलग मॉड्यूलर फाइल बनाएँ (सुरक्षित)' if mode == 'new_module' else 'चुनी गई मौजूदा फाइल में सटीक बदलाव'}",
        DSM_53_FILE_INDEX,
        DSM_APP_DOM_MAP,
        ("इंडेक्स फाइल से मिले सटीक संबंधित तत्व:\n" + "\n".join(kw_snippets)) if kw_snippets else "",
        ("स्वतः पहचानी गई संबंधित फाइलों के अंश:\n" + "\n\n".join(auto_file_snippets)) if auto_file_snippets else "",
        "गिटहब रिपॉज़िटरी में मौजूद फाइलें:\n" + ", ".join(tree_names[:80]),
    ]
    user_parts = [p for p in user_parts if p]
    for k, v in context_blobs.items():
        if k.startswith("_"):
            continue
        user_parts.append(f"\n--- फाइल संदर्भ: {k} ---\n{v[:45000]}")

    if preset_id in ("auto", "helium"):
        cands_try = list(GEMINI_PRESETS[preset_id]["candidates"])
        if _PROBE_CACHE["results"]:
            working_set = set(_PROBE_CACHE["working"])
            zero_set = {k for k, v in _PROBE_CACHE["results"].items() if isinstance(v, dict) and v.get("limit_zero")}
            prioritized = [m for m in cands_try if m in working_set]
            unknown_m = [m for m in cands_try if m not in working_set and m not in zero_set]
            cands_try = prioritized + unknown_m or cands_try
        if _LAST_FAST_MODEL["id"] and _LAST_FAST_MODEL["id"] in cands_try:
            cands_try.remove(_LAST_FAST_MODEL["id"])
            cands_try.insert(0, _LAST_FAST_MODEL["id"])

        raw_ai = None
        applied_reasoning = reasoning_level
        last_err = None
        used_mid = cands_try[0]
        t_start_plan = time.time()
        max_wall_sec = 78.0
        prompt_blob = "\n\n".join(user_parts)

        for idx_c, cand_m in enumerate(cands_try[:6]):
            if callable(stage_cb):
                stage_cb(f"मॉडल {idx_c + 1} ({cand_m}) गहराई से कोड तैयार कर रहा है...")
            rem_sec = max_wall_sec - (time.time() - t_start_plan)
            if rem_sec < 12.0:
                break
            # First try gets up to 36s with user's chosen reasoning; if slow/timed out, next fast model uses balanced medium so work finishes!
            step_timeout = min(36.0 if idx_c == 0 else 24.0, rem_sec)
            step_reason = reasoning_level if idx_c < 2 else ("medium" if reasoning_level == "high" else reasoning_level)
            try:
                raw_ai, applied_reasoning = gemini_generate_raw(
                    gk, cand_m, sys_prompt, prompt_blob,
                    reasoning_level=step_reason, images=images_in, timeout=step_timeout
                )
                used_mid = cand_m
                _LAST_FAST_MODEL["id"] = cand_m
                _LAST_FAST_MODEL["ts"] = time.time()
                break
            except Exception as ce:
                last_err = ce
                ce_s = str(ce).lower()
                if any(k in ce_s for k in ("429", "404", "503", "502", "504", "500", "सीमा 0", "high demand", "overloaded", "unavailable", "timed out", "timeout", "read operation")):
                    continue
                raise
        if raw_ai is None:
            raise RuntimeError(str(last_err or "गूगल सर्वर अभी धीमा या व्यस्त है — 10 सेकंड बाद दोबारा प्रयास करें या ऊपर 'सामान्य' रीज़निंग चुनें"))
        model_id = used_mid
    else:
        exact_mid = GEMINI_PRESETS[preset_id]["candidates"][0] if preset_id in GEMINI_PRESETS else model_id
        model_id = exact_mid
        raw_ai, applied_reasoning = gemini_generate_raw(
            gk, exact_mid, sys_prompt, "\n\n".join(user_parts),
            reasoning_level=reasoning_level, images=images_in
        )
    parsed = _extract_json_obj(raw_ai)

    changes_raw = parsed.get("changes") or []
    if not changes_raw:
        return {
            "ok": True,
            "chat_only": True,
            "summary_hi": str(parsed.get("summary_hi") or "जेमिनी ने केवल सलाह दी है, कोई फाइल बदलाव नहीं बनाया।"),
            "warnings_hi": parsed.get("warnings_hi") or [],
            "changes": [],
        }

    # Resolve edits + Run 4-Layer Safety Validation on EVERY proposed file!
    prepared_files = []
    all_valid = True
    touches_server = False

    for ch in changes_raw[:6]:
        rel_p = str(ch.get("path") or "").strip()
        action = str(ch.get("action") or "create").lower()
        desc_hi = str(ch.get("description_hi") or "")
        ok_p, clean_p = _is_path_safe(rel_p)
        if not ok_p:
            prepared_files.append({"path": rel_p, "action": action, "description_hi": desc_hi, "valid": False, "errors": [clean_p], "preview": ""})
            all_valid = False
            continue
        if clean_p == "dsm_vps_server.py" or clean_p.endswith(".py"):
            touches_server = True

        existed = clean_p in tree_names
        final_content = ""
        edit_err = ""
        try:
            if action == "edit":
                if clean_p == "index.html" and "_full_index_html" in context_blobs:
                    orig_txt = context_blobs["_full_index_html"]
                elif clean_p in context_blobs:
                    orig_txt = context_blobs[clean_p]
                else:
                    orig_txt = github_read_file(gt, repo, branch, clean_p)["content"]
                final_content = _apply_search_replace_edits(orig_txt, ch.get("edits") or [])
            else:
                final_content = str(ch.get("content") or "")
        except Exception as ee:
            edit_err = str(ee)

        if edit_err:
            prepared_files.append({
                "path": clean_p, "action": action, "existed": existed,
                "description_hi": desc_hi, "valid": False, "errors": [edit_err], "preview": "",
            })
            all_valid = False
            continue

        val = validate_proposed_file(clean_p, final_content)
        if not val["ok"]:
            all_valid = False
        prepared_files.append({
            "path": clean_p,
            "action": "update" if existed else "create",
            "existed": existed,
            "description_hi": desc_hi,
            "valid": val["ok"],
            "errors": val["errors"],
            "lines": val.get("lines", 0),
            "bytes": val.get("bytes", 0),
            "content": final_content,
            "preview": final_content[:2600],
        })

    draft_id = f"DRF_{int(time.time())}_{secrets.token_hex(3)}"
    _PENDING_DRAFTS[draft_id] = {
        "id": draft_id,
        "created_at": _ist_str(),
        "prompt": prompt,
        "model": model_id,
        "reasoning_level": reasoning_level,
        "applied_reasoning": applied_reasoning,
        "reasoning_label_hi": REASONING_LEVELS[reasoning_level]["label_hi"],
        "summary_hi": str(parsed.get("summary_hi") or "बदलाव तैयार है"),
        "warnings_hi": parsed.get("warnings_hi") or [],
        "touches_server": touches_server,
        "all_valid": all_valid,
        "files": prepared_files,
    }
    # Keep only latest 10 in-memory drafts
    if len(_PENDING_DRAFTS) > 10:
        for old_k in list(_PENDING_DRAFTS.keys())[:-10]:
            _PENDING_DRAFTS.pop(old_k, None)

    return {
        "ok": True,
        "draft_id": draft_id,
        "model": model_id,
        "reasoning_level": reasoning_level,
        "applied_reasoning": applied_reasoning,
        "reasoning_label_hi": REASONING_LEVELS[reasoning_level]["label_hi"],
        "model_locked": True,
        "summary_hi": _PENDING_DRAFTS[draft_id]["summary_hi"],
        "warnings_hi": _PENDING_DRAFTS[draft_id]["warnings_hi"],
        "touches_server": touches_server,
        "all_valid": all_valid,
        "changes": [
            {k: v for k, v in pf.items() if k != "content"}
            for pf in prepared_files
        ],
        "hot_files": [
            {
                "path": pf["path"],
                "kind": "css" if pf["path"].endswith(".css") else "js",
                "action": pf["action"],
                "content": pf["content"],
            }
            for pf in prepared_files
            if pf.get("valid") and pf["path"].endswith((".js", ".css")) and len(pf.get("content") or "") <= 65000
        ],
    }


def apply_draft_to_github(payload, base_dir, load_secrets_fn, load_master_cfg_fn):
    draft_id = str(payload.get("draft_id") or "").strip()
    draft = _PENDING_DRAFTS.get(draft_id)
    if not draft:
        return {"ok": False, "error": "यह ड्राफ्ट पुराना हो गया या नहीं मिला — कृपया दोबारा तैयार करें"}
    if not draft.get("all_valid"):
        return {"ok": False, "error": "सुरक्षा जाँच में त्रुटि मिली है — त्रुटि वाली फाइल गिटहब पर नहीं भेजी जा सकती"}
    if draft.get("touches_server") and not bool(payload.get("confirm_server_edit")):
        return {"ok": False, "error": "इस बदलाव में सर्वर फाइल शामिल है — कृपया सर्वर सुरक्षा टिक लगाकर पुष्टि करें"}

    sec = load_secrets_fn()
    cfg = load_master_cfg_fn()
    gt = str(sec.get("github_token") or "").strip()
    repo = str(cfg.get("github_repo") or "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-")
    branch = str(cfg.get("github_branch") or "main")
    if not gt:
        return {"ok": False, "error": "गिटहब टोकन सेव नहीं है"}

    # Layer 4: Snapshot backup of EVERY touched file BEFORE writing a single byte to GitHub!
    snap_id = f"SNAP_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{secrets.token_hex(2)}"
    snap_files = []
    for pf in draft["files"]:
        p = pf["path"]
        try:
            old_obj = github_read_file(gt, repo, branch, p)
            snap_files.append({"path": p, "existed": True, "old_content": old_obj["content"], "old_sha": old_obj["sha"]})
        except Exception:
            snap_files.append({"path": p, "existed": False, "old_content": "", "old_sha": ""})

    snap_obj = {
        "id": snap_id,
        "created_at": _ist_str(),
        "repo": repo,
        "branch": branch,
        "prompt": draft["prompt"][:240],
        "summary": draft["summary_hi"][:240],
        "files": snap_files,
    }
    sd = _snap_dir(base_dir)
    with open(os.path.join(sd, f"{snap_id}.json"), "w", encoding="utf-8") as f:
        json.dump(snap_obj, f, ensure_ascii=False)
    all_snaps = sorted([x for x in os.listdir(sd) if x.endswith(".json")], reverse=True)
    for old_sn in all_snaps[20:]:
        try:
            os.remove(os.path.join(sd, old_sn))
        except Exception:
            pass

    # Save hot-injectable JS/CSS modules into instant VPS Live-Bundle BEFORE GitHub Pages rebuilds (0-second live!)
    hot_files = []
    lb = _load_live_bundle(base_dir)
    now_ts_lb = int(time.time())
    for pf in draft["files"]:
        p_nm = pf["path"]
        if p_nm.endswith((".js", ".css")) and len(pf.get("content") or "") <= 65000:
            kind_f = "css" if p_nm.endswith(".css") else "js"
            hf_item = {"path": p_nm, "kind": kind_f, "snap_id": snap_id, "ts": now_ts_lb, "content": pf["content"]}
            hot_files.append(hf_item)
            lb["mods"][p_nm] = hf_item
    if hot_files:
        _save_live_bundle(base_dir, lb)

    # Push approved files to GitHub (permanent storage)
    pushed = []
    for i, pf in enumerate(draft["files"]):
        c_msg = f"DSM AI Builder ({snap_id}): {pf['path']}"
        old_sha = snap_files[i]["old_sha"] if snap_files[i]["existed"] else None
        res_p = github_put_file(gt, repo, branch, pf["path"], pf["content"], c_msg, sha=old_sha)
        pushed.append(res_p)

    _TREE_CACHE["ts"] = 0.0
    hist = _load_history(base_dir)
    hist.insert(0, {
        "snap_id": snap_id,
        "time": _ist_str(),
        "prompt": draft["prompt"][:160],
        "summary": draft["summary_hi"][:200],
        "files": [x["path"] for x in pushed],
    })
    _save_history(base_dir, hist)
    _PENDING_DRAFTS.pop(draft_id, None)

    return {
        "ok": True,
        "snap_id": snap_id,
        "pushed": pushed,
        "hot_files": hot_files,
        "needs_reload": any((not pf["path"].endswith((".js", ".css"))) and pf["path"] != "index.html" for pf in draft["files"]),
        "snapshots": list_snapshots(base_dir),
        "history": hist[:15],
        "message": f"✅ {len(pushed)} फाइल अभी तुरंत यहीं लागू हो गई और गिटहब पर सेव भी हो गई (बैकअप {snap_id} सुरक्षित है)",
    }


def rollback_snapshot_to_github(payload, base_dir, load_secrets_fn, load_master_cfg_fn):
    snap_id = os.path.basename(str(payload.get("snap_id") or "").strip()).replace(".json", "")
    sd = _snap_dir(base_dir)
    if not snap_id:
        snaps = list_snapshots(base_dir)
        if not snaps:
            return {"ok": False, "error": "वापस लाने के लिए कोई बैकअप स्नैपशॉट उपलब्ध नहीं है"}
        snap_id = snaps[0]["id"]
    fp = os.path.join(sd, f"{snap_id}.json")
    if not os.path.isfile(fp):
        return {"ok": False, "error": f"बैकअप स्नैपशॉट नहीं मिला: {snap_id}"}

    snap = json.loads(open(fp, "r", encoding="utf-8").read())
    sec = load_secrets_fn()
    cfg = load_master_cfg_fn()
    gt = str(sec.get("github_token") or "").strip()
    repo = str(snap.get("repo") or cfg.get("github_repo") or "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-")
    branch = str(snap.get("branch") or cfg.get("github_branch") or "main")
    if not gt:
        return {"ok": False, "error": "गिटहब टोकन सेव नहीं है"}

    lb = _load_live_bundle(base_dir)
    lb_dirty = False
    removed_paths = []
    restored_hot_files = []
    restored = []
    for item in (snap.get("files") or []):
        p = item.get("path")
        if p in lb.get("mods", {}):
            lb["mods"].pop(p, None)
            lb_dirty = True
        if item.get("existed"):
            old_c = item.get("old_content") or ""
            github_put_file(gt, repo, branch, p, old_c, f"DSM AI Rollback ({snap_id}): restore {p}")
            restored.append({"path": p, "action": "restored"})
            if p.endswith((".js", ".css")) and len(old_c) <= 65000:
                restored_hot_files.append({"path": p, "kind": "css" if p.endswith(".css") else "js", "content": old_c})
        else:
            removed_paths.append(p)
            try:
                github_delete_file(gt, repo, branch, p, f"DSM AI Rollback ({snap_id}): remove {p}")
                restored.append({"path": p, "action": "deleted"})
            except Exception:
                pass
    if lb_dirty:
        _save_live_bundle(base_dir, lb)
    _TREE_CACHE["ts"] = 0.0
    return {
        "ok": True,
        "snap_id": snap_id,
        "restored": restored,
        "removed_paths": removed_paths,
        "restored_hot_files": restored_hot_files,
        "message": f"⏪ तुरंत हट गया! बैकअप {snap_id} यहीं और गिटहब दोनों पर वापस बहाल हो गया",
    }


def render_emergency_rollback_html(base_dir):
    snaps = list_snapshots(base_dir)
    rows = ""
    for s in snaps[:10]:
        fl = ", ".join(s.get("files") or [])
        rows += (
            f"<div style='background:#0B1220;border:1px solid #24324A;border-radius:10px;padding:10px;margin-bottom:8px;'>"
            f"<div style='font-weight:900;color:#FFE047;'>{s['id']} · {s['created_at']}</div>"
            f"<div style='font-size:12px;color:#E2E8F0;margin:4px 0;'>{s['summary']}</div>"
            f"<div style='font-size:11px;color:#7CE8FF;margin-bottom:6px;'>फाइलें: {fl}</div>"
            f"<button onclick=\"doRb('{s['id']}')\" style='background:#00FFAA;color:#000;border:none;border-radius:8px;padding:8px 14px;font-weight:900;width:100%;'>⏪ यह सुरक्षित वर्ज़न वापस लाएँ</button>"
            f"</div>"
        )
    if not rows:
        rows = "<div style='color:#94A3B8;text-align:center;padding:20px;'>अभी कोई एआई बैकअप स्नैपशॉट नहीं बना है।</div>"
    return (
        "<!DOCTYPE html><html lang='hi'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
        "<title>DSM आपातकालीन वापसी</title></head>"
        "<body style='background:#000;color:#fff;font-family:system-ui,sans-serif;padding:14px;max-width:520px;margin:auto;'>"
        "<h2 style='color:#FFE047;margin:0 0 8px;'>🛡️ DSM आपातकालीन 1-क्लिक वापसी</h2>"
        "<p style='font-size:12px;color:#94A3B8;'>यदि किसी बदलाव से ऐप न खुले, तो यहाँ अपना ब्रिज टोकन डालकर पिछला सही वर्ज़न तुरंत बहाल करें।</p>"
        "<input id='tok' placeholder='ब्रिज टोकन (डिफ़ॉल्ट: DSM2026)' value='DSM2026' style='width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#08101E;color:#fff;margin-bottom:10px;box-sizing:border-box;'>"
        "<div id='msg' style='font-size:12px;color:#00FFAA;margin-bottom:10px;'></div>"
        + rows +
        "<script>function doRb(id){var m=document.getElementById('msg');m.textContent='⏳ वापसी चल रही है...';"
        "fetch('/api/ai-builder/rollback',{method:'POST',headers:{'Content-Type':'application/json','X-Bridge-Token':document.getElementById('tok').value},"
        "body:JSON.stringify({snap_id:id})}).then(function(r){return r.json();}).then(function(j){m.textContent=j.ok?j.message:('त्रुटि: '+j.error);})"
        ".catch(function(e){m.textContent='त्रुटि: '+e;});}</script></body></html>"
    )
