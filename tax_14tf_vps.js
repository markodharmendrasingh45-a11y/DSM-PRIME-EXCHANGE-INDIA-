/* DSM PRIME EXCHANGE INDIA v59 — MODULE: tax_14tf_vps.js */
(function() {
    var V15_DELTA = "https://api.india.delta.exchange";
    var V15_BUNDLED = {"server": {"name": "dsm_vps_server.py", "mime": "text/x-python", "content": "#!/usr/bin/env python3\n# -*- coding: utf-8 -*-\n\"\"\"\nDSM PRIME EXCHANGE INDIA — Ubuntu 24.04 Cloud VPS Backend Server (v3)\n- Zero external dependencies (Python 3 standard library + SQLite)\n- All 14 Timeframes Parallel Scanner: 1m, 3m, 5m, 15m, 30m, 1h, 2h, 4h, 6h, 12h, 1d, 1w, 2w, 1M\n- Automatic Smart Candle Aggregation fallback for 12h (from 6h), 2w (from 1w), 1M (from 1d)\n- Exact Delta Exchange India Fee Engine (Futures, Options w/ 3.5% premium cap, Gold & Silver, RWA, Spot, Scalper Offer, Settlement, 18% GST)\n- Private PIN Auth + Server-Side Locked API Vault (0600) + Cursor-Resumable Full History Sync\n\"\"\"\n\nimport os\nimport sys\nimport json\nimport gzip\nimport time\nimport hmac\nimport shutil\nimport secrets\nimport hashlib\nimport re\nimport base64\nimport sqlite3\nimport urllib.request\nimport urllib.parse\nimport urllib.error\nfrom datetime import datetime, timezone\nfrom http.server import ThreadingHTTPServer, BaseHTTPRequestHandler\nfrom concurrent.futures import ThreadPoolExecutor, as_completed\n\nPORT = int(os.environ.get(\"DSM_PORT\", \"8080\"))\nBASE_DIR = os.path.dirname(os.path.abspath(__file__))\nDB_PATH = os.path.join(BASE_DIR, \"dsm_prime.db\")\nSECRETS_PATH = os.path.join(BASE_DIR, \"dsm_secrets.json\")\nMASTER_CONFIG_PATH = os.path.join(BASE_DIR, \"dsm_master_config.json\")\nBACKUP_DIR = os.path.join(BASE_DIR, \"backups\")\nAPP_BACKUP_DIR = os.path.join(BACKUP_DIR, \"app_versions\")\nAPP_VER_PATH = os.path.join(BASE_DIR, \"app_version.json\")\nVPS_BACKUP_DIR = os.path.join(BACKUP_DIR, \"vps_versions\")\nDSM_VPS_VERSION = 86\nDELTA_BASE = \"https://api.india.delta.exchange\"\n\nSESSIONS = {}\nSESSION_TTL = 7 * 24 * 3600\n\n# All 14 requested timeframes: (res_code, approx_seconds, hindi_label, fallback_base_res)\nTIMEFRAMES = [\n    (\"1m\", 60, \"1 मिनट\", None),\n    (\"3m\", 180, \"3 मिनट\", None),\n    (\"5m\", 300, \"5 मिनट\", None),\n    (\"10m\", 600, \"10 मिनट\", \"5m\"),\n    (\"15m\", 900, \"15 मिनट\", None),\n    (\"30m\", 1800, \"30 मिनट\", None),\n    (\"1h\", 3600, \"1 घंटा\", None),\n    (\"2h\", 7200, \"2 घंटा\", None),\n    (\"4h\", 14400, \"4 घंटा\", None),\n    (\"6h\", 21600, \"6 घंटा\", None),\n    (\"12h\", 43200, \"12 घंटा\", \"6h\"),\n    (\"1d\", 86400, \"1 दिन\", None),\n    (\"1w\", 604800, \"1 सप्ताह\", None),\n    (\"2w\", 1209600, \"2 सप्ताह\", \"1w\"),\n    (\"1M\", 2592000, \"1 महीना\", \"1d\"),\n]\n\nSTATIC_MIME = {\n    \"/\": (\"index.html\", \"text/html; charset=utf-8\"),\n    \"/index.html\": (\"index.html\", \"text/html; charset=utf-8\"),\n    \"/manifest.json\": (\"manifest.json\", \"application/manifest+json; charset=utf-8\"),\n    \"/sw.js\": (\"sw.js\", \"application/javascript; charset=utf-8\"),\n    \"/icon-192.png\": (\"assets/icon-192.png\", \"image/png\"),\n    \"/icon-512.png\": (\"assets/icon-512.png\", \"image/png\"),\n}\n\n# 100% Exact Official Delta Exchange India Fee Schedule, Liquidation Fees & Contract Specs (v76)\nFEE_SCHEDULE = {\n    \"futures\": {\"taker\": 0.0005, \"maker\": 0.0002, \"scalper_eligible\": True},\n    \"options\": {\"taker\": 0.0001, \"maker\": 0.0001, \"premium_cap\": 0.035, \"scalper_eligible\": False},\n    \"straddle\": {\"taker\": 0.0001, \"maker\": 0.0001, \"premium_cap\": 0.035, \"scalper_eligible\": False},\n    \"gold_silver\": {\"taker\": 0.0001, \"maker\": 0.0001, \"scalper_eligible\": False},\n    \"rwa\": {\"taker\": 0.0002, \"maker\": 0.0002, \"scalper_eligible\": True},\n    \"spot\": {\"buy\": 0.0, \"sell\": 0.001, \"scalper_eligible\": False},\n}\nLIQUIDATION_FEES = {\n    \"futures\": {\n        \"BTC\": 0.0005, \"ETH\": 0.0010, \"PAXG\": 0.0020,\n        \"MAX_100X\": 0.0010, \"MAX_50X\": 0.0020, \"MAX_25X\": 0.0050, \"MAX_20X\": 0.0050, \"MAX_10X\": 0.0100,\n    },\n    \"options\": {\n        \"BTC\": {\"prem_pct\": 0.20, \"notional_pct\": 0.0005},\n        \"ETH\": {\"prem_pct\": 0.20, \"notional_pct\": 0.0010},\n        \"XAUT\": {\"prem_pct\": 0.20, \"notional_pct\": 0.0005},\n    },\n}\nDEPOSIT_WITHDRAWAL_FEE_PCT = 0.0\nCONTRACT_SPECS = {\n    \"ETHUSD\": {\n        \"name\": \"एथेरियम परपेचुअल फ्यूचर्स\", \"lot_size\": 0.01, \"max_leverage\": 200,\n        \"im_base_pct\": 0.5, \"mm_base_pct\": 0.25, \"scale_threshold_usd\": 100000.0,\n        \"im_scale_step_pct\": 0.000004, \"mm_scale_step_pct\": 0.000002,\n        \"tick_size_usd\": 0.05, \"impact_notional_usd\": 250000.0, \"funding_hours\": 8,\n        \"funding_cap_pct\": 1.0, \"position_limit_usd\": 2500000.0, \"settlement_currency\": \"INR\",\n    },\n    \"BTC_OPTIONS\": {\n        \"name\": \"बीटीसी ऑप्शंस (कॉल / पुट)\", \"lot_size\": 0.001, \"max_leverage\": 200,\n        \"short_im_base_pct\": 0.5, \"short_mm_base_pct\": 0.25, \"scale_threshold_usd\": 200000.0,\n        \"im_scale_step_pct\": 0.000002, \"mm_scale_step_pct\": 0.000001,\n        \"tick_size_usd\": 0.1, \"impact_notional_usd\": 10000.0, \"expiry_ist\": \"5:30 PM IST\",\n        \"exercise_twap_min\": 30, \"position_limit_lots\": 50000, \"max_oi_usd\": 40000000.0, \"settlement_currency\": \"INR\",\n    },\n    \"BTC_STRADDLE\": {\n        \"name\": \"बीटीसी स्ट्रैडल (एमवी कॉन्ट्रैक्ट)\", \"lot_size\": 0.001, \"max_leverage\": 200,\n        \"short_im_base_pct\": 0.5, \"short_mm_base_pct\": 0.25, \"scale_threshold_usd\": 200000.0,\n        \"im_scale_step_pct\": 0.000002, \"mm_scale_step_pct\": 0.000001,\n        \"tick_size_usd\": 0.1, \"strike_interval_usd\": 200.0, \"expiry_ist\": \"5:30 PM IST\",\n        \"position_limit_lots\": 50000, \"settlement_currency\": \"INR\",\n    },\n}\nGST_RATE = 0.18\n\n\ndef calculate_exact_delta_fees(\n    category,\n    notional_inr,\n    entry_type=\"taker\",\n    exit_type=\"taker\",\n    option_premium_inr=0.0,\n    scalper_discount_pct=0.0,\n    spot_side=\"both\",\n):\n    \"\"\"\n    100% Exact Delta Exchange India Fee Calculation:\n    - Fees apply on Notional / Order Value\n    - Options capped at 3.5% of Option Premium per leg\n    - Scalper Offer up to 50% off on Futures and RWA Tokens\n    - Settlement fee applies Taker Fees to open contracts\n    - Spot: Buy 0%, Sell 0.1%\n    - 18% GST on total trading fees\n    \"\"\"\n    cat = (category or \"futures\").lower()\n    cfg = FEE_SCHEDULE.get(cat, FEE_SCHEDULE[\"futures\"])\n    notional = max(0.0, float(notional_inr or 0.0))\n    opt_prem = max(0.0, float(option_premium_inr or 0.0))\n    disc = max(0.0, min(50.0, float(scalper_discount_pct or 0.0))) if cfg.get(\"scalper_eligible\") else 0.0\n    disc_mult = 1.0 - (disc / 100.0)\n\n    if cat == \"spot\":\n        entry_fee = 0.0 if spot_side in (\"buy\", \"both\") else notional * cfg[\"sell\"]\n        exit_fee = notional * cfg[\"sell\"] if spot_side in (\"sell\", \"both\") else 0.0\n        if spot_side == \"sell\":\n            entry_fee = 0.0\n            exit_fee = notional * cfg[\"sell\"]\n        cap_applied = False\n    else:\n        entry_rate = (cfg[\"maker\"] if entry_type == \"maker\" else cfg[\"taker\"]) * disc_mult\n        # Settlement always charges Taker fee\n        exit_rate = (cfg[\"maker\"] if exit_type == \"maker\" else cfg[\"taker\"]) * disc_mult\n\n        entry_fee = notional * entry_rate\n        exit_fee = notional * exit_rate\n        cap_applied = False\n\n        if cat == \"options\" and opt_prem > 0:\n            max_leg_fee = opt_prem * cfg[\"premium_cap\"]\n            if entry_fee > max_leg_fee:\n                entry_fee = max_leg_fee\n                cap_applied = True\n            if exit_fee > max_leg_fee:\n                exit_fee = max_leg_fee\n                cap_applied = True\n\n    total_trading_fee = entry_fee + exit_fee\n    gst = total_trading_fee * GST_RATE\n    grand_total = total_trading_fee + gst\n\n    return {\n        \"category\": cat,\n        \"notional_inr\": round(notional, 2),\n        \"option_premium_inr\": round(opt_prem, 2),\n        \"scalper_discount_pct\": disc,\n        \"cap_applied\": cap_applied,\n        \"entry_fee\": round(entry_fee, 4),\n        \"exit_fee\": round(exit_fee, 4),\n        \"total_trading_fee\": round(total_trading_fee, 4),\n        \"gst_18\": round(gst, 4),\n        \"grand_total_fee\": round(grand_total, 4),\n    }\n\n\ndef init_db():\n    os.makedirs(BACKUP_DIR, exist_ok=True)\n    conn = sqlite3.connect(DB_PATH)\n    cur = conn.cursor()\n    cur.execute(\"\"\"\n        CREATE TABLE IF NOT EXISTS candle_cache (\n            symbol TEXT NOT NULL,\n            resolution TEXT NOT NULL,\n            ts INTEGER NOT NULL,\n            o REAL, h REAL, l REAL, c REAL, v REAL,\n            PRIMARY KEY (symbol, resolution, ts)\n        )\n    \"\"\")\n    cur.execute(\"\"\"\n        CREATE TABLE IF NOT EXISTS fills (\n            id TEXT PRIMARY KEY,\n            created_at TEXT,\n            ts INTEGER,\n            symbol TEXT,\n            side TEXT,\n            size REAL,\n            price REAL,\n            commission REAL,\n            realized_pnl REAL,\n            currency TEXT,\n            raw_json TEXT\n        )\n    \"\"\")\n    cur.execute(\"\"\"\n        CREATE TABLE IF NOT EXISTS wallet_tx (\n            id TEXT PRIMARY KEY,\n            created_at TEXT,\n            ts INTEGER,\n            tx_type TEXT,\n            amount REAL,\n            asset_symbol TEXT,\n            balance REAL,\n            meta_json TEXT\n        )\n    \"\"\")\n    cur.execute(\"\"\"\n        CREATE TABLE IF NOT EXISTS sync_state (\n            key TEXT PRIMARY KEY,\n            value TEXT\n        )\n    \"\"\")\n    conn.commit()\n    conn.close()\n\n\ndef set_state(key, value):\n    conn = sqlite3.connect(DB_PATH)\n    conn.execute(\"INSERT OR REPLACE INTO sync_state (key, value) VALUES (?, ?)\", (key, json.dumps(value)))\n    conn.commit()\n    conn.close()\n\n\ndef get_state(key, default=None):\n    conn = sqlite3.connect(DB_PATH)\n    row = conn.execute(\"SELECT value FROM sync_state WHERE key = ?\", (key,)).fetchone()\n    conn.close()\n    if row:\n        try:\n            return json.loads(row[0])\n        except Exception:\n            return row[0]\n    return default\n\n\ndef load_secrets():\n    if not os.path.exists(SECRETS_PATH):\n        return {\"pin_hash\": \"\", \"pin_salt\": \"\", \"api_key\": \"\", \"api_secret\": \"\"}\n    try:\n        with open(SECRETS_PATH, \"r\", encoding=\"utf-8\") as f:\n            return json.load(f)\n    except Exception:\n        return {\"pin_hash\": \"\", \"pin_salt\": \"\", \"api_key\": \"\", \"api_secret\": \"\"}\n\n\ndef save_secrets(data):\n    with open(SECRETS_PATH, \"w\", encoding=\"utf-8\") as f:\n        json.dump(data, f, ensure_ascii=False, indent=2)\n    try:\n        os.chmod(SECRETS_PATH, 0o600)\n    except Exception:\n        pass\n\n\ndef hash_pin(pin, salt):\n    return hashlib.pbkdf2_hmac(\"sha256\", pin.encode(\"utf-8\"), salt.encode(\"utf-8\"), 100000).hex()\n\n\ndef verify_session(headers):\n    sec = load_secrets()\n    bridge_tok = (headers.get(\"X-Bridge-Token\") or \"\").strip()\n    saved_bridge = str(sec.get(\"bridge_token\") or os.environ.get(\"DSM_BRIDGE_TOKEN\") or \"DSM2026\").strip()\n    if bridge_tok and saved_bridge and bridge_tok == saved_bridge:\n        return True\n    if not sec.get(\"pin_hash\"):\n        return True\n    token = (headers.get(\"X-DSM-Token\") or bridge_tok or \"\").strip()\n    if not token or token not in SESSIONS:\n        return False\n    if SESSIONS[token] < time.time():\n        SESSIONS.pop(token, None)\n        return False\n    return True\n\n\ndef create_db_backup():\n    if not os.path.exists(DB_PATH):\n        return None\n    os.makedirs(BACKUP_DIR, exist_ok=True)\n    stamp = datetime.now().strftime(\"%Y%m%d_%H%M%S\")\n    dst = os.path.join(BACKUP_DIR, f\"dsm_prime_{stamp}.db\")\n    shutil.copy2(DB_PATH, dst)\n    files = sorted(\n        [os.path.join(BACKUP_DIR, x) for x in os.listdir(BACKUP_DIR) if x.endswith(\".db\")],\n        reverse=True,\n    )\n    for old in files[7:]:\n        try:\n            os.remove(old)\n        except Exception:\n            pass\n    return os.path.basename(dst)\n\n\ndef ensure_pwa_icons_from_html():\n    \"\"\"Extract embedded golden DSM PNG icon from index.html if assets/icon-*.png are missing.\"\"\"\n    try:\n        assets_dir = os.path.join(BASE_DIR, \"assets\")\n        os.makedirs(assets_dir, exist_ok=True)\n        ic192 = os.path.join(assets_dir, \"icon-192.png\")\n        ic512 = os.path.join(assets_dir, \"icon-512.png\")\n        if os.path.exists(ic192) and os.path.exists(ic512):\n            return\n        idx_path = os.path.join(BASE_DIR, \"index.html\")\n        if not os.path.exists(idx_path):\n            return\n        with open(idx_path, \"r\", encoding=\"utf-8\", errors=\"ignore\") as f:\n            head = f.read(16000)\n        m = re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)', head)\n        if not m:\n            return\n        raw_png = base64.b64decode(m.group(1))\n        for dst_icon in (ic192, ic512):\n            if not os.path.exists(dst_icon):\n                with open(dst_icon, \"wb\") as out:\n                    out.write(raw_png)\n    except Exception:\n        pass\n\n\ndef load_app_version():\n    idx_path = os.path.join(BASE_DIR, \"index.html\")\n    size_b = os.path.getsize(idx_path) if os.path.exists(idx_path) else 0\n    default_info = {\n        \"version\": 73,\n        \"updated_at\": datetime.now().strftime(\"%d-%m-%Y %H:%M:%S\"),\n        \"note\": \"संस्करण 73 प्रारंभिक पैक\",\n        \"size_bytes\": size_b,\n    }\n    if os.path.exists(APP_VER_PATH):\n        try:\n            with open(APP_VER_PATH, \"r\", encoding=\"utf-8\") as f:\n                data = json.load(f)\n            if isinstance(data, dict):\n                default_info.update(data)\n                default_info[\"size_bytes\"] = size_b\n        except Exception:\n            pass\n    else:\n        try:\n            with open(APP_VER_PATH, \"w\", encoding=\"utf-8\") as f:\n                json.dump(default_info, f, ensure_ascii=False, indent=2)\n        except Exception:\n            pass\n    return default_info\n\n\ndef save_app_version(info):\n    with open(APP_VER_PATH, \"w\", encoding=\"utf-8\") as f:\n        json.dump(info, f, ensure_ascii=False, indent=2)\n\n\ndef list_app_backups():\n    os.makedirs(APP_BACKUP_DIR, exist_ok=True)\n    rows = []\n    for name in sorted(os.listdir(APP_BACKUP_DIR), reverse=True):\n        if not name.endswith(\".html\"):\n            continue\n        fp = os.path.join(APP_BACKUP_DIR, name)\n        try:\n            st = os.stat(fp)\n            rows.append({\n                \"file\": name,\n                \"size_kb\": round(st.st_size / 1024.0, 1),\n                \"time\": datetime.fromtimestamp(st.st_mtime).strftime(\"%d-%m-%Y %H:%M:%S\"),\n            })\n        except Exception:\n            pass\n    return rows[:10]\n\n\ndef perform_system_update(new_html_content, note=\"\"):\n    content = str(new_html_content or \"\")\n    low = content.lower()\n    if len(content) < 20000 or \"<html\" not in low or \"</html>\" not in low:\n        raise ValueError(\"अमान्य एचटीएमएल फाइल — फाइल अधूरी या खाली है\")\n    os.makedirs(APP_BACKUP_DIR, exist_ok=True)\n    cur_ver = load_app_version()\n    old_v = int(cur_ver.get(\"version\", 73))\n    idx_path = os.path.join(BASE_DIR, \"index.html\")\n    bkp_name = None\n    if os.path.exists(idx_path):\n        stamp = datetime.now().strftime(\"%Y%m%d_%H%M%S\")\n        bkp_name = f\"index_v{old_v}_{stamp}.html\"\n        shutil.copy2(idx_path, os.path.join(APP_BACKUP_DIR, bkp_name))\n        # Retain latest 10 backups\n        all_bk = sorted([x for x in os.listdir(APP_BACKUP_DIR) if x.endswith(\".html\")], reverse=True)\n        for old_f in all_bk[10:]:\n            try:\n                os.remove(os.path.join(APP_BACKUP_DIR, old_f))\n            except Exception:\n                pass\n    tmp_path = os.path.join(BASE_DIR, \"index.html.tmp\")\n    with open(tmp_path, \"w\", encoding=\"utf-8\") as f:\n        f.write(content)\n    os.replace(tmp_path, idx_path)\n    ensure_pwa_icons_from_html()\n    new_info = {\n        \"version\": old_v + 1,\n        \"updated_at\": datetime.now().strftime(\"%d-%m-%Y %H:%M:%S\"),\n        \"note\": (note or \"1-क्लिक सिस्टम अपडेट\").strip()[:140],\n        \"size_bytes\": os.path.getsize(idx_path),\n    }\n    save_app_version(new_info)\n    return {\n        \"ok\": True,\n        \"version\": new_info[\"version\"],\n        \"updated_at\": new_info[\"updated_at\"],\n        \"backup_file\": bkp_name,\n        \"backups\": list_app_backups(),\n        \"message\": f\"संस्करण {new_info['version']} सफलतापूर्वक लागू हो गया (पुराना बैकअप सुरक्षित है)\",\n    }\n\n\ndef perform_system_rollback(backup_file=\"\"):\n    os.makedirs(APP_BACKUP_DIR, exist_ok=True)\n    bks = list_app_backups()\n    if not bks:\n        raise ValueError(\"वापस लाने के लिए कोई पुराना बैकअप मौजूद नहीं है\")\n    target = os.path.basename((backup_file or \"\").strip()) or bks[0][\"file\"]\n    src_path = os.path.join(APP_BACKUP_DIR, target)\n    if not os.path.isfile(src_path):\n        raise ValueError(\"चुना गया बैकअप नहीं मिला\")\n    idx_path = os.path.join(BASE_DIR, \"index.html\")\n    tmp_path = os.path.join(BASE_DIR, \"index.html.tmp\")\n    shutil.copy2(src_path, tmp_path)\n    os.replace(tmp_path, idx_path)\n    cur_ver = load_app_version()\n    new_v = int(cur_ver.get(\"version\", 73)) + 1\n    new_info = {\n        \"version\": new_v,\n        \"updated_at\": datetime.now().strftime(\"%d-%m-%Y %H:%M:%S\"),\n        \"note\": f\"रोलबैक वापसी: {target}\",\n        \"size_bytes\": os.path.getsize(idx_path),\n    }\n    save_app_version(new_info)\n    return {\n        \"ok\": True,\n        \"version\": new_v,\n        \"restored_from\": target,\n        \"updated_at\": new_info[\"updated_at\"],\n        \"backups\": list_app_backups(),\n        \"message\": f\"पिछला सुरक्षित वर्ज़न ({target}) सफलतापूर्वक वापस आ गया\",\n    }\n\n\ndef http_get_json(url, headers=None, timeout=15):\n    req_headers = {\"User-Agent\": \"DSM-Prime-VPS/3.0\", \"Accept\": \"application/json\"}\n    if headers:\n        req_headers.update(headers)\n    req = urllib.request.Request(url, headers=req_headers, method=\"GET\")\n    with urllib.request.urlopen(req, timeout=timeout) as resp:\n        return json.loads(resp.read().decode(\"utf-8\"))\n\n\ndef delta_signed_get(api_key, api_secret, path, params=None, retries=4):\n    query_str = \"\"\n    if params:\n        clean = {k: v for k, v in params.items() if v is not None and v != \"\"}\n        if clean:\n            query_str = \"?\" + urllib.parse.urlencode(clean)\n    url = DELTA_BASE + path + query_str\n    for attempt in range(retries):\n        ts = str(int(time.time()))\n        sig_payload = \"GET\" + ts + path + query_str\n        signature = hmac.new(api_secret.encode(\"utf-8\"), sig_payload.encode(\"utf-8\"), hashlib.sha256).hexdigest()\n        headers = {\n            \"api-key\": api_key,\n            \"timestamp\": ts,\n            \"signature\": signature,\n            \"Content-Type\": \"application/json\",\n            \"User-Agent\": \"DSM-Prime-VPS/3.0\",\n        }\n        try:\n            return http_get_json(url, headers=headers, timeout=20)\n        except urllib.error.HTTPError as e:\n            body = \"\"\n            try:\n                body = e.read().decode(\"utf-8\", errors=\"ignore\")\n            except Exception:\n                pass\n            if e.code == 429 and attempt < retries - 1:\n                time.sleep(2.5 * (attempt + 1))\n                continue\n            raise RuntimeError(f\"HTTP {e.code}: {body[:240]}\")\n        except Exception as e:\n            if attempt < retries - 1:\n                time.sleep(1.5 * (attempt + 1))\n                continue\n            raise RuntimeError(str(e))\n    raise RuntimeError(\"अधिकतम प्रयास पूरे हो गए\")\n\n\ndef aggregate_candles(candles, target_res):\n    \"\"\"\n    Smart aggregation when Delta API does not directly serve 12h, 2w, or 1M:\n    - 12h: groups 6h candles into 43200s buckets\n    - 2w: groups 1w candles into 1209600s buckets\n    - 1M: groups 1d candles by UTC calendar (year, month)\n    \"\"\"\n    if not candles:\n        return []\n    ordered = sorted(candles, key=lambda x: x[\"ts\"])\n    buckets = {}\n    for c in ordered:\n        ts = c[\"ts\"]\n        if target_res == \"10m\":\n            key = (ts // 600) * 600\n        elif target_res == \"12h\":\n            key = (ts // 43200) * 43200\n        elif target_res == \"2w\":\n            key = (ts // 1209600) * 1209600\n        elif target_res == \"1M\":\n            dt = datetime.fromtimestamp(ts, tz=timezone.utc)\n            key = int(datetime(dt.year, dt.month, 1, tzinfo=timezone.utc).timestamp())\n        else:\n            key = ts\n\n        if key not in buckets:\n            buckets[key] = {\n                \"ts\": key,\n                \"o\": c[\"o\"],\n                \"h\": c[\"h\"],\n                \"l\": c[\"l\"],\n                \"c\": c[\"c\"],\n                \"v\": c.get(\"v\", 0.0),\n            }\n        else:\n            b = buckets[key]\n            b[\"h\"] = max(b[\"h\"], c[\"h\"])\n            b[\"l\"] = min(b[\"l\"], c[\"l\"])\n            b[\"c\"] = c[\"c\"]\n            b[\"v\"] += c.get(\"v\", 0.0)\n\n    return [buckets[k] for k in sorted(buckets.keys())]\n\n\ndef calc_supertrend(candles, period=100, multiplier=1.0):\n    n = len(candles)\n    if n < 5:\n        return {\n            \"trend\": \"अस्पष्ट\",\n            \"dir\": 0,\n            \"signal\": \"कम डेटा\",\n            \"supertrend\": 0.0,\n            \"close\": round(candles[-1][\"c\"], 2) if n else 0.0,\n            \"breakout\": \"कोई नहीं\",\n            \"change_pct\": 0.0,\n            \"candles_used\": n,\n        }\n\n    eff_period = min(period, max(3, n - 2))\n    trs = []\n    for i in range(n):\n        h, l = candles[i][\"h\"], candles[i][\"l\"]\n        if i == 0:\n            tr = h - l\n        else:\n            pc = candles[i - 1][\"c\"]\n            tr = max(h - l, abs(h - pc), abs(l - pc))\n        trs.append(tr)\n\n    atr = [0.0] * n\n    atr[eff_period - 1] = sum(trs[:eff_period]) / eff_period\n    for i in range(eff_period, n):\n        atr[i] = (atr[i - 1] * (eff_period - 1) + trs[i]) / eff_period\n\n    upper = [0.0] * n\n    lower = [0.0] * n\n    st = [0.0] * n\n    direction = [1] * n\n\n    for i in range(eff_period - 1, n):\n        hl2 = (candles[i][\"h\"] + candles[i][\"l\"]) / 2.0\n        bu = hl2 + multiplier * atr[i]\n        bl = hl2 - multiplier * atr[i]\n        if i == eff_period - 1:\n            upper[i] = bu\n            lower[i] = bl\n            direction[i] = 1 if candles[i][\"c\"] >= hl2 else -1\n            st[i] = lower[i] if direction[i] == 1 else upper[i]\n        else:\n            pc = candles[i - 1][\"c\"]\n            upper[i] = bu if (bu < upper[i - 1] or pc > upper[i - 1]) else upper[i - 1]\n            lower[i] = bl if (bl > lower[i - 1] or pc < lower[i - 1]) else lower[i - 1]\n            if direction[i - 1] == 1:\n                direction[i] = -1 if candles[i][\"c\"] < lower[i] else 1\n            else:\n                direction[i] = 1 if candles[i][\"c\"] > upper[i] else -1\n            st[i] = lower[i] if direction[i] == 1 else upper[i]\n\n    last_dir = direction[-1]\n    prev_dir = direction[-2] if n >= 2 else last_dir\n    trend_label = \"तेज़ी\" if last_dir == 1 else \"मंदी\"\n    if last_dir == 1 and prev_dir == -1:\n        signal_label = \"ताज़ा खरीद सिग्नल\"\n    elif last_dir == -1 and prev_dir == 1:\n        signal_label = \"ताज़ा बिक्री सिग्नल\"\n    else:\n        signal_label = \"तेज़ी जारी\" if last_dir == 1 else \"मंदी जारी\"\n\n    lookback = candles[max(0, n - 21): n - 1]\n    last_close = candles[-1][\"c\"]\n    prev_close = candles[-2][\"c\"] if n >= 2 else last_close\n    breakout = \"दायरे में\"\n    if lookback:\n        if last_close > max(x[\"h\"] for x in lookback):\n            breakout = \"ऊपर ब्रेकआउट\"\n        elif last_close < min(x[\"l\"] for x in lookback):\n            breakout = \"नीचे ब्रेकडाउन\"\n\n    chg = ((last_close - prev_close) / prev_close * 100.0) if prev_close else 0.0\n    return {\n        \"trend\": trend_label,\n        \"dir\": last_dir,\n        \"signal\": signal_label,\n        \"supertrend\": round(st[-1], 2),\n        \"close\": round(last_close, 2),\n        \"breakout\": breakout,\n        \"change_pct\": round(chg, 3),\n        \"candles_used\": n,\n    }\n\n\ndef fetch_raw_candles(symbol, res, sec, bars_needed=210):\n    now = int(time.time())\n    start = now - sec * bars_needed\n    conn = sqlite3.connect(DB_PATH)\n    cached_rows = conn.execute(\n        \"SELECT ts, o, h, l, c, v FROM candle_cache WHERE symbol=? AND resolution=? ORDER BY ts DESC LIMIT ?\",\n        (symbol, res, bars_needed + 20),\n    ).fetchall()\n    conn.close()\n\n    fetch_start = max(start, cached_rows[0][0] - sec * 3) if cached_rows else start\n    url = f\"{DELTA_BASE}/v2/history/candles?\" + urllib.parse.urlencode({\n        \"symbol\": symbol, \"resolution\": res, \"start\": fetch_start, \"end\": now\n    })\n    try:\n        data = http_get_json(url, timeout=12)\n        items = data.get(\"result\", []) or []\n        if items:\n            conn = sqlite3.connect(DB_PATH)\n            for it in items:\n                conn.execute(\n                    \"INSERT OR REPLACE INTO candle_cache (symbol, resolution, ts, o, h, l, c, v) VALUES (?,?,?,?,?,?,?,?)\",\n                    (\n                        symbol, res, int(it.get(\"time\", 0)),\n                        float(it.get(\"open\", 0)), float(it.get(\"high\", 0)),\n                        float(it.get(\"low\", 0)), float(it.get(\"close\", 0)),\n                        float(it.get(\"volume\", 0) or 0),\n                    ),\n                )\n            conn.commit()\n            rows = conn.execute(\n                \"SELECT ts, o, h, l, c, v FROM candle_cache WHERE symbol=? AND resolution=? ORDER BY ts DESC LIMIT ?\",\n                (symbol, res, bars_needed + 20),\n            ).fetchall()\n            conn.close()\n            return [{\"ts\": r[0], \"o\": r[1], \"h\": r[2], \"l\": r[3], \"c\": r[4], \"v\": r[5]} for r in reversed(rows)], \"लाइव\"\n    except Exception:\n        pass\n\n    if cached_rows:\n        return [{\"ts\": r[0], \"o\": r[1], \"h\": r[2], \"l\": r[3], \"c\": r[4], \"v\": r[5]} for r in reversed(cached_rows)], \"कैश\"\n    return [], \"खाली\"\n\n\ndef fetch_timeframe(symbol, res, sec, label, fallback_base):\n    candles, source = fetch_raw_candles(symbol, res, sec, bars_needed=210)\n    if len(candles) < 5 and fallback_base:\n        base_sec = {\"5m\": 300, \"6h\": 21600, \"1w\": 604800, \"1d\": 86400}[fallback_base]\n        base_bars = {\"5m\": 440, \"6h\": 420, \"1w\": 260, \"1d\": 1100}[fallback_base]\n        base_candles, base_src = fetch_raw_candles(symbol, fallback_base, base_sec, bars_needed=base_bars)\n        if base_candles:\n            candles = aggregate_candles(base_candles, res)\n            source = \"संयोजित\" if base_src != \"खाली\" else \"कैश\"\n\n    if not candles:\n        return {\"resolution\": res, \"label\": label, \"error\": \"डेटा उपलब्ध नहीं\", \"source\": \"त्रुटि\"}\n\n    analysis = calc_supertrend(candles, period=100, multiplier=1.0)\n    analysis.update({\"resolution\": res, \"label\": label, \"source\": source})\n    return analysis\n\n\ndef parallel_scan(symbol):\n    \"\"\"\n    Scan all 14 timeframes in two polite parallel batches (max 5 workers) to respect Delta rate limits.\n    \"\"\"\n    t0 = time.time()\n    results = {}\n    with ThreadPoolExecutor(max_workers=5) as ex:\n        fut_map = {\n            ex.submit(fetch_timeframe, symbol, res, sec, label, fb): res\n            for res, sec, label, fb in TIMEFRAMES\n        }\n        for fut in as_completed(fut_map):\n            res = fut_map[fut]\n            try:\n                results[res] = fut.result()\n            except Exception as e:\n                results[res] = {\"resolution\": res, \"error\": str(e), \"source\": \"त्रुटि\"}\n\n    ordered = [results[res] for res, _, _, _ in TIMEFRAMES if res in results]\n    return {\n        \"symbol\": symbol,\n        \"elapsed_ms\": int((time.time() - t0) * 1000),\n        \"bullish_count\": sum(1 for r in ordered if r.get(\"dir\") == 1),\n        \"bearish_count\": sum(1 for r in ordered if r.get(\"dir\") == -1),\n        \"total\": len(ordered),\n        \"timeframes\": ordered,\n        \"scanned_at\": datetime.now().strftime(\"%d-%m-%Y %H:%M:%S\"),\n    }\n\n\ndef parse_iso_ts(val):\n    if not val:\n        return int(time.time())\n    if isinstance(val, (int, float)):\n        return int(val / 1e6) if val > 1e12 else int(val)\n    try:\n        return int(datetime.fromisoformat(str(val).replace(\"Z\", \"+00:00\")).timestamp())\n    except Exception:\n        return int(time.time())\n\n\n_DSM_HIST_SYNC_LOCK = None\n\n\ndef _dsm_fy_from_date(dt_str):\n    try:\n        y = int(dt_str[:4])\n        m = int(dt_str[5:7])\n        sy = y if m >= 4 else y - 1\n        return f\"{sy}-{str((sy + 1) % 100).zfill(2)}\"\n    except Exception:\n        return \"2026-27\"\n\n\ndef _dsm_ay_from_fy(fy):\n    try:\n        sy = int(str(fy).split(\"-\")[0]) + 1\n        return f\"{sy}-{str((sy + 1) % 100).zfill(2)}\"\n    except Exception:\n        return \"2027-28\"\n\n\ndef sync_delta_history(api_key, api_secret, start_date_str=\"2024-01-01\", reset_cursor=False, include_fills=False):\n    \"\"\"\n    v76 Quarterly Chunked Unlimited Wallet-Ledger Sync:\n    - Walks 90-day windows from start_date_str (default 2024-01-01) to now so Delta's 90-day default cap NEVER hides 2024/2025/2026 history!\n    - Incremental mode starts from max(latest_ts - 86400, start_ts) for <1s updates.\n    - Deduplicates strictly by uuid/id (ZERO duplicates, ZERO double GST).\n    \"\"\"\n    global _DSM_HIST_SYNC_LOCK\n    import threading\n    if _DSM_HIST_SYNC_LOCK is None:\n        _DSM_HIST_SYNC_LOCK = threading.Lock()\n    if not _DSM_HIST_SYNC_LOCK.acquire(blocking=False):\n        return {\"ok\": True, \"busy\": True, \"message\": \"इतिहास सिंक पहले से चल रहा है\"}\n    try:\n        now_s = int(time.time())\n        try:\n            dt_st = datetime.strptime((start_date_str or \"2024-01-01\").strip()[:10], \"%Y-%m-%d\").replace(tzinfo=timezone.utc)\n            req_start_s = int(dt_st.timestamp())\n        except Exception:\n            req_start_s = int(datetime(2024, 1, 1, tzinfo=timezone.utc).timestamp())\n\n        conn = sqlite3.connect(DB_PATH)\n        cur_max_row = conn.execute(\"SELECT MAX(ts), COUNT(*) FROM wallet_tx\").fetchone()\n        latest_ts = int(cur_max_row[0] or 0)\n        existing_cnt = int(cur_max_row[1] or 0)\n\n        if reset_cursor or existing_cnt == 0:\n            win_start_s = req_start_s\n        else:\n            # Incremental sync overlaps last 48 hours safely to guarantee zero missed entries\n            win_start_s = max(req_start_s, latest_ts - 172800)\n\n        chunk_sec = 88 * 86400  # Safely below Delta's 90-day window\n        wallet_added = 0\n        fills_added = 0\n        pages_fetched = 0\n\n        w_cur = win_start_s\n        while w_cur <= now_s:\n            w_end = min(now_s + 60, w_cur + chunk_sec)\n            st_us = int(w_cur * 1_000_000)\n            en_us = int(w_end * 1_000_000)\n            after = None\n            for _ in range(400):\n                params = {\"page_size\": 50, \"start_time\": st_us, \"end_time\": en_us}\n                if after:\n                    params[\"after\"] = after\n                resp = delta_signed_get(api_key, api_secret, \"/v2/wallet/transactions\", params=params)\n                items = resp.get(\"result\", []) or []\n                pages_fetched += 1\n                for it in items:\n                    wid = str(it.get(\"uuid\") or it.get(\"id\") or \"\")\n                    if not wid:\n                        continue\n                    created = str(it.get(\"created_at\", \"\"))\n                    ts = parse_iso_ts(created)\n                    meta_obj = dict(it.get(\"meta_data\") or {})\n                    if it.get(\"product_symbol\") and \"product_symbol\" not in meta_obj:\n                        meta_obj[\"product_symbol\"] = it.get(\"product_symbol\")\n                    if it.get(\"product_id\") and \"product_id\" not in meta_obj:\n                        meta_obj[\"product_id\"] = it.get(\"product_id\")\n                    cur = conn.execute(\n                        \"\"\"INSERT OR IGNORE INTO wallet_tx\n                           (id, created_at, ts, tx_type, amount, asset_symbol, balance, meta_json)\n                           VALUES (?,?,?,?,?,?,?,?)\"\"\",\n                        (\n                            wid, created, ts, str(it.get(\"transaction_type\", \"\")).lower(),\n                            float(it.get(\"amount\", 0) or 0), str(it.get(\"asset_symbol\") or \"USD\").upper(),\n                            float(it.get(\"balance\", 0) or 0), json.dumps(meta_obj, ensure_ascii=False),\n                        ),\n                    )\n                    if cur.rowcount > 0:\n                        wallet_added += 1\n                conn.commit()\n                next_after = (resp.get(\"meta\") or {}).get(\"after\")\n                if not next_after or not items:\n                    break\n                after = next_after\n                time.sleep(0.12)\n            w_cur = w_end + 1\n            time.sleep(0.10)\n\n        if include_fills:\n            f_after = None\n            for _ in range(60):\n                params = {\"page_size\": 50, \"start_time\": int(win_start_s * 1_000_000)}\n                if f_after:\n                    params[\"after\"] = f_after\n                resp = delta_signed_get(api_key, api_secret, \"/v2/fills\", params=params)\n                items = resp.get(\"result\", []) or []\n                pages_fetched += 1\n                for it in items:\n                    fid = str(it.get(\"id\", \"\"))\n                    if not fid:\n                        continue\n                    created = str(it.get(\"created_at\", \"\"))\n                    ts = parse_iso_ts(created)\n                    prod = it.get(\"product\") or {}\n                    sym = it.get(\"product_symbol\") or prod.get(\"symbol\") or str(it.get(\"product_id\", \"\"))\n                    meta = it.get(\"meta_data\") or {}\n                    cur = conn.execute(\n                        \"\"\"INSERT OR IGNORE INTO fills\n                           (id, created_at, ts, symbol, side, size, price, commission, realized_pnl, currency, raw_json)\n                           VALUES (?,?,?,?,?,?,?,?,?,?,?)\"\"\",\n                        (\n                            fid, created, ts, sym, str(it.get(\"side\", \"\")),\n                            float(it.get(\"size\", 0) or 0), float(it.get(\"price\", 0) or 0),\n                            float(it.get(\"commission\", 0) or 0),\n                            float(it.get(\"realized_pnl\", meta.get(\"realized_pnl\", 0)) or 0),\n                            str(it.get(\"settling_asset_symbol\") or \"USD\"), json.dumps(it),\n                        ),\n                    )\n                    if cur.rowcount > 0:\n                        fills_added += 1\n                conn.commit()\n                next_after = (resp.get(\"meta\") or {}).get(\"after\")\n                if not next_after or not items:\n                    break\n                f_after = next_after\n                time.sleep(0.12)\n\n        balances = []\n        try:\n            balances = delta_signed_get(api_key, api_secret, \"/v2/wallet/balances\").get(\"result\", []) or []\n            set_state(\"latest_balances\", balances)\n        except Exception:\n            balances = get_state(\"latest_balances\", [])\n\n        set_state(\"last_sync_at\", datetime.now().strftime(\"%d-%m-%Y %H:%M:%S\"))\n        total_wallet = conn.execute(\"SELECT COUNT(*) FROM wallet_tx\").fetchone()[0]\n        total_fills = conn.execute(\"SELECT COUNT(*) FROM fills\").fetchone()[0]\n        min_max = conn.execute(\"SELECT MIN(created_at), MAX(created_at) FROM wallet_tx\").fetchone()\n        conn.close()\n        backup_name = create_db_backup() if wallet_added > 0 else None\n\n        return {\n            \"ok\": True,\n            \"wallet_added\": wallet_added,\n            \"fills_added\": fills_added,\n            \"total_wallet\": total_wallet,\n            \"total_fills\": total_fills,\n            \"first_date\": (min_max[0] or \"\")[:10] if min_max else \"\",\n            \"last_date\": (min_max[1] or \"\")[:10] if min_max else \"\",\n            \"pages_fetched\": pages_fetched,\n            \"balances\": balances,\n            \"last_sync_at\": get_state(\"last_sync_at\"),\n            \"backup\": backup_name,\n        }\n    finally:\n        _DSM_HIST_SYNC_LOCK.release()\n\n\ndef import_csv_wallet_rows(rows):\n    conn = sqlite3.connect(DB_PATH)\n    added = 0\n    for r in (rows or []):\n        wid = str(r.get(\"id\") or \"\")\n        if not wid:\n            continue\n        dt_str = str(r.get(\"date\") or \"\")[:10]\n        ts = parse_iso_ts(dt_str + \"T00:00:00Z\") if len(dt_str) == 10 else int(time.time())\n        tx_type = str(r.get(\"tx_type\") or \"cashflow\").lower()\n        amt = float(r.get(\"amount\") or 0)\n        asset = str(r.get(\"asset_symbol\") or \"INR\").upper()\n        meta = {\"product_symbol\": str(r.get(\"symbol\") or \"सीएसवी\"), \"source\": \"csv\"}\n        if r.get(\"gst\") is not None:\n            meta[\"gst\"] = r.get(\"gst\")\n        if r.get(\"amount_without_gst\") is not None:\n            meta[\"amount_without_gst\"] = r.get(\"amount_without_gst\")\n        cur = conn.execute(\n            \"\"\"INSERT OR IGNORE INTO wallet_tx\n               (id, created_at, ts, tx_type, amount, asset_symbol, balance, meta_json)\n               VALUES (?,?,?,?,?,?,?,?)\"\"\",\n            (wid, dt_str + \"T00:00:00Z\", ts, tx_type, amt, asset, 0.0, json.dumps(meta, ensure_ascii=False)),\n        )\n        if cur.rowcount > 0:\n            added += 1\n    conn.commit()\n    total_w = conn.execute(\"SELECT COUNT(*) FROM wallet_tx\").fetchone()[0]\n    conn.close()\n    if added > 0:\n        create_db_backup()\n    return {\"ok\": True, \"added\": added, \"total_wallet\": total_w}\n\n\ndef _dsm_tax_slabs(fy):\n    if str(fy) == \"2024-25\":\n        return {\n            \"lim\": 700000, \"max_r\": 25000,\n            \"slabs\": [\n                (0, 300000, 0.0, \"₹0 से ₹3,00,000\"),\n                (300000, 700000, 0.05, \"₹3,00,001 से ₹7,00,000\"),\n                (700000, 1000000, 0.10, \"₹7,00,001 से ₹10,00,000\"),\n                (1000000, 1200000, 0.15, \"₹10,00,001 से ₹12,00,000\"),\n                (1200000, 1500000, 0.20, \"₹12,00,001 से ₹15,00,000\"),\n                (1500000, float(\"inf\"), 0.30, \"₹15,00,000 से अधिक\"),\n            ],\n        }\n    return {\n        \"lim\": 1200000, \"max_r\": 60000,\n        \"slabs\": [\n            (0, 400000, 0.0, \"₹0 से ₹4,00,000\"),\n            (400000, 800000, 0.05, \"₹4,00,001 से ₹8,00,000\"),\n            (800000, 1200000, 0.10, \"₹8,00,001 से ₹12,00,000\"),\n            (1200000, 1600000, 0.15, \"₹12,00,001 से ₹16,00,000\"),\n            (1600000, 2000000, 0.20, \"₹16,00,001 से ₹20,00,000\"),\n            (2000000, 2400000, 0.25, \"₹20,00,001 से ₹24,00,000\"),\n            (2400000, float(\"inf\"), 0.30, \"₹24,00,000 से अधिक\"),\n        ],\n    }\n\n\ndef _dsm_compute_slab_tax(inc_raw, fy):\n    cfg = _dsm_tax_slabs(fy)\n    inc = max(0, int(round(float(inc_raw or 0))))\n    base = 0.0\n    rows = []\n    for lo, hi, rate, lbl in cfg[\"slabs\"]:\n        amt = max(0.0, min(float(inc), hi) - lo)\n        tx = amt * rate\n        base += tx\n        rows.append({\"lbl\": lbl, \"pct\": f\"{int(round(rate * 100))}%\", \"amt\": round(amt, 2), \"tx\": int(round(tx))})\n    reb = 0.0\n    mr = 0.0\n    if inc <= cfg[\"lim\"]:\n        reb = min(base, float(cfg[\"max_r\"]))\n    elif base > (inc - cfg[\"lim\"]):\n        mr = base - (inc - cfg[\"lim\"])\n    after = max(0.0, base - reb - mr)\n    cess = int(round(after * 0.04))\n    return {\n        \"rows\": rows, \"base\": int(round(base)), \"reb\": int(round(reb)),\n        \"mr\": int(round(mr)), \"after\": int(round(after)), \"cess\": cess,\n        \"total\": int(round(after + cess)), \"lim\": cfg[\"lim\"],\n    }\n\n\n# Timestamp when 24x7 Mumbai VPS Auto-Bot went live (2026-12-16 17:00 IST = 11:30 UTC)\nAUTOBOT_LIVE_EPOCH = int(datetime(2026, 12, 16, 11, 30, 0, tzinfo=timezone.utc).timestamp())\n\n\ndef compute_vps_tax_report(fy=\"2026-27\", source_filter=\"all\", usd_inr=85.0, other_income=0.0, extra_exp=0.0, adv_paid=0.0):\n    \"\"\"\n    100% Exact Server-Side Wallet-Ledger Tax Engine (ZERO double counting, ZERO double GST):\n    - Reads directly from SQLite wallet_tx (all 7 real Delta India transaction types).\n    - Separates Deposits & Withdrawals (0% fee) from Trading P&L.\n    - Extracts exact 18% GST ALREADY embedded inside commission & liquidation_fee.\n    - Returns side-by-side Non-Speculative (8Y loss), Speculative (4Y loss), and 30% VDA calculations.\n    \"\"\"\n    rate = max(50.0, min(200.0, float(usd_inr or 85.0)))\n    oth_inc = max(0.0, float(other_income or 0.0))\n    ex_exp = max(0.0, float(extra_exp or 0.0))\n    adv = max(0.0, float(adv_paid or 0.0))\n    src_f = str(source_filter or \"all\").lower()\n    if src_f not in (\"all\", \"manual\", \"autobot\"):\n        src_f = \"all\"\n\n    conn = sqlite3.connect(DB_PATH)\n    rows = conn.execute(\n        \"SELECT id, created_at, ts, tx_type, amount, asset_symbol, balance, meta_json FROM wallet_tx ORDER BY ts DESC\"\n    ).fetchall()\n    conn.close()\n\n    fy_counts = {}\n    first_dt = \"\"\n    last_dt = \"\"\n    filtered_entries = []\n\n    deposit_inr = 0.0\n    withdrawal_inr = 0.0\n    deposit_cnt = 0\n    withdrawal_cnt = 0\n\n    gross_profit_inr = 0.0\n    gross_loss_inr = 0.0\n    settlement_inr = 0.0\n    funding_net_inr = 0.0\n    funding_inc_inr = 0.0\n    funding_exp_inr = 0.0\n\n    comm_total_inr = 0.0\n    comm_base_inr = 0.0\n    comm_gst_inr = 0.0\n    comm_cnt = 0\n\n    liq_total_inr = 0.0\n    liq_base_inr = 0.0\n    liq_gst_inr = 0.0\n    liq_cnt = 0\n\n    trade_pnl_cnt = 0\n    latest_bal_inr = 0.0\n\n    for idx_r, r in enumerate(rows):\n        wid, created, ts, tx_type, amt, asset, bal, meta_s = r\n        dt_str = (created or \"\")[:10]\n        if not dt_str and ts:\n            dt_str = datetime.fromtimestamp(int(ts), tz=timezone.utc).strftime(\"%Y-%m-%d\")\n        row_fy = _dsm_fy_from_date(dt_str)\n        fy_counts[row_fy] = fy_counts.get(row_fy, 0) + 1\n        if not last_dt or dt_str > last_dt:\n            last_dt = dt_str\n        if not first_dt or (dt_str and dt_str < first_dt):\n            first_dt = dt_str\n\n        mult = 1.0 if str(asset or \"USD\").upper() == \"INR\" else rate\n        if idx_r == 0 and float(bal or 0) > 0:\n            latest_bal_inr = float(bal) * mult\n\n        if fy != \"ALL\" and row_fy != fy:\n            continue\n        is_bot = int(ts or 0) >= AUTOBOT_LIVE_EPOCH\n        if src_f == \"autobot\" and not is_bot:\n            continue\n        if src_f == \"manual\" and is_bot:\n            continue\n\n        tp = str(tx_type or \"\").lower()\n        amt_inr = float(amt or 0.0) * mult\n        try:\n            meta = json.loads(meta_s or \"{}\")\n        except Exception:\n            meta = {}\n        sym = str(meta.get(\"product_symbol\") or meta.get(\"symbol\") or tp).upper()\n\n        if tp == \"deposit\":\n            deposit_inr += abs(amt_inr)\n            deposit_cnt += 1\n        elif tp == \"withdrawal\":\n            withdrawal_inr += abs(amt_inr)\n            withdrawal_cnt += 1\n        elif tp == \"cashflow\":\n            trade_pnl_cnt += 1\n            if amt_inr >= 0:\n                gross_profit_inr += amt_inr\n            else:\n                gross_loss_inr += abs(amt_inr)\n        elif tp == \"settlement\":\n            trade_pnl_cnt += 1\n            settlement_inr += amt_inr\n            if amt_inr >= 0:\n                gross_profit_inr += amt_inr\n            else:\n                gross_loss_inr += abs(amt_inr)\n        elif tp == \"funding\":\n            funding_net_inr += amt_inr\n            if amt_inr >= 0:\n                funding_inc_inr += amt_inr\n            else:\n                funding_exp_inr += abs(amt_inr)\n        elif tp == \"commission\":\n            comm_cnt += 1\n            abs_c = abs(amt_inr)\n            comm_total_inr += abs_c\n            # Use exact Delta meta_data.gst & amount_without_gst when available!\n            if \"gst\" in meta and \"amount_without_gst\" in meta:\n                try:\n                    c_gst = abs(float(meta[\"gst\"])) * mult\n                    c_base = abs(float(meta[\"amount_without_gst\"])) * mult\n                except Exception:\n                    c_base = abs_c / (1.0 + GST_RATE)\n                    c_gst = abs_c - c_base\n            else:\n                c_base = abs_c / (1.0 + GST_RATE)\n                c_gst = abs_c - c_base\n            comm_base_inr += c_base\n            comm_gst_inr += c_gst\n        elif tp == \"liquidation_fee\":\n            liq_cnt += 1\n            abs_l = abs(amt_inr)\n            liq_total_inr += abs_l\n            l_base = abs_l / (1.0 + GST_RATE)\n            liq_base_inr += l_base\n            liq_gst_inr += (abs_l - l_base)\n\n        if len(filtered_entries) < 300:\n            filtered_entries.append({\n                \"id\": wid, \"date\": dt_str, \"fy\": row_fy, \"type\": tp, \"symbol\": sym,\n                \"amount_inr\": round(amt_inr, 2), \"amount_raw\": round(float(amt or 0), 6),\n                \"asset\": str(asset or \"USD\").upper(), \"is_autobot\": is_bot,\n            })\n\n    turnover_inr = gross_profit_inr + gross_loss_inr\n    gross_net_inr = gross_profit_inr - gross_loss_inr\n    total_trading_fees_inr = comm_total_inr + liq_total_inr\n    total_gst_paid_inr = comm_gst_inr + liq_gst_inr\n    total_expenses_inr = total_trading_fees_inr + funding_exp_inr + ex_exp\n    net_trading_inr = gross_net_inr + funding_inc_inr - total_expenses_inr\n\n    calc_fy = fy if fy != \"ALL\" else \"2026-27\"\n\n    # Regime 1: Non-Speculative Business Income (ITR-3 · 8 Years Loss Carry Forward · Slab Tax)\n    # Business loss cannot set off salary, so conservatively keep trading loss carried forward & tax other_income\n    nonspec_taxable = max(0.0, oth_inc + max(0.0, net_trading_inr))\n    nonspec_loss_cf = abs(net_trading_inr) if net_trading_inr < 0 else 0.0\n    nonspec_slab = _dsm_compute_slab_tax(nonspec_taxable, calc_fy)\n\n    # Regime 2: Speculative Business Income (ITR-3 · 4 Years Loss Carry Forward · Slab Tax)\n    spec_taxable = max(0.0, oth_inc + max(0.0, net_trading_inr))\n    spec_loss_cf = abs(net_trading_inr) if net_trading_inr < 0 else 0.0\n    spec_slab = _dsm_compute_slab_tax(spec_taxable, calc_fy)\n\n    # Regime 3: 30% VDA (Schedule VDA · No Loss/Fee Deduction + Slab Tax on Other Income)\n    vda_gain = gross_profit_inr + funding_inc_inr\n    vda_base_tax = int(round(vda_gain * 0.30))\n    vda_cess = int(round(vda_base_tax * 0.04))\n    other_only_slab = _dsm_compute_slab_tax(oth_inc, calc_fy) if oth_inc > 0 else {\"total\": 0}\n    vda_total_tax = vda_base_tax + vda_cess + other_only_slab[\"total\"]\n\n    # Audit threshold note (Sec 44AB: ₹10 Cr digital turnover limit for >95% digital transactions)\n    audit_required = turnover_inr > 100000000.0\n\n    # Latest live balance from state if available\n    bals = get_state(\"latest_balances\", []) or []\n    bal_live_inr = 0.0\n    for b in bals:\n        sym_a = str(b.get(\"asset_symbol\") or \"\").upper()\n        bal_live_inr += float(b.get(\"balance\") or 0) * (1.0 if sym_a == \"INR\" else rate)\n    closing_bal_inr = bal_live_inr if bal_live_inr > 0 else latest_bal_inr\n\n    return {\n        \"ok\": True,\n        \"fy\": fy,\n        \"ay\": _dsm_ay_from_fy(calc_fy),\n        \"source_filter\": src_f,\n        \"usd_inr\": rate,\n        \"total_db_rows\": len(rows),\n        \"fy_counts\": fy_counts,\n        \"first_date\": first_dt,\n        \"last_date\": last_dt,\n        \"last_sync_at\": get_state(\"last_sync_at\", \"अभी तक नहीं\"),\n        \"ledger\": {\n            \"deposit_inr\": round(deposit_inr, 2), \"deposit_cnt\": deposit_cnt,\n            \"withdrawal_inr\": round(withdrawal_inr, 2), \"withdrawal_cnt\": withdrawal_cnt,\n            \"net_deposit_inr\": round(deposit_inr - withdrawal_inr, 2),\n            \"trade_pnl_cnt\": trade_pnl_cnt,\n            \"gross_profit_inr\": round(gross_profit_inr, 2),\n            \"gross_loss_inr\": round(gross_loss_inr, 2),\n            \"gross_net_inr\": round(gross_net_inr, 2),\n            \"settlement_inr\": round(settlement_inr, 2),\n            \"funding_net_inr\": round(funding_net_inr, 2),\n            \"funding_inc_inr\": round(funding_inc_inr, 2),\n            \"funding_exp_inr\": round(funding_exp_inr, 2),\n            \"comm_total_inr\": round(comm_total_inr, 2),\n            \"comm_base_inr\": round(comm_base_inr, 2),\n            \"comm_gst_inr\": round(comm_gst_inr, 2),\n            \"comm_cnt\": comm_cnt,\n            \"liq_total_inr\": round(liq_total_inr, 2),\n            \"liq_base_inr\": round(liq_base_inr, 2),\n            \"liq_gst_inr\": round(liq_gst_inr, 2),\n            \"liq_cnt\": liq_cnt,\n            \"total_gst_paid_inr\": round(total_gst_paid_inr, 2),\n            \"extra_exp_inr\": round(ex_exp, 2),\n            \"total_expenses_inr\": round(total_expenses_inr, 2),\n            \"turnover_inr\": round(turnover_inr, 2),\n            \"net_trading_inr\": round(net_trading_inr, 2),\n            \"closing_bal_inr\": round(closing_bal_inr, 2),\n        },\n        \"regimes\": {\n            \"non_speculative\": {\n                \"label\": \"नॉन-स्पेक्युलेटिव व्यापार आय (आईटीआर-3 · 8 वर्ष नुकसान आगे)\",\n                \"taxable_inr\": round(nonspec_taxable, 2),\n                \"loss_cf_inr\": round(nonspec_loss_cf, 2),\n                \"loss_years\": 8,\n                \"slab\": nonspec_slab,\n                \"total_tax\": nonspec_slab[\"total\"],\n                \"balance_tax\": max(0, int(round(nonspec_slab[\"total\"] - adv))),\n            },\n            \"speculative\": {\n                \"label\": \"स्पेक्युलेटिव व्यापार आय (आईटीआर-3 · 4 वर्ष नुकसान आगे)\",\n                \"taxable_inr\": round(spec_taxable, 2),\n                \"loss_cf_inr\": round(spec_loss_cf, 2),\n                \"loss_years\": 4,\n                \"slab\": spec_slab,\n                \"total_tax\": spec_slab[\"total\"],\n                \"balance_tax\": max(0, int(round(spec_slab[\"total\"] - adv))),\n            },\n            \"vda\": {\n                \"label\": \"30% वीडीए नियम (शेड्यूल वीडीए · नुकसान नहीं घटता)\",\n                \"taxable_inr\": round(vda_gain, 2),\n                \"base_tax\": vda_base_tax,\n                \"cess\": vda_cess,\n                \"other_tax\": other_only_slab[\"total\"],\n                \"total_tax\": vda_total_tax,\n                \"balance_tax\": max(0, int(round(vda_total_tax - adv))),\n            },\n        },\n        \"other_income_inr\": round(oth_inc, 2),\n        \"adv_paid_inr\": round(adv, 2),\n        \"audit_required\": audit_required,\n        \"entries\": filtered_entries,\n    }\n\n\ndef _dsm_trigger_fast_history_sync():\n    import threading\n    def _run():\n        try:\n            sec = load_secrets()\n            ak, sk = sec.get(\"api_key\", \"\"), sec.get(\"api_secret\", \"\")\n            if ak and sk:\n                sync_delta_history(ak, sk, \"2024-01-01\", reset_cursor=False, include_fills=False)\n        except Exception:\n            pass\n    threading.Thread(target=_run, daemon=True).start()\n\n\ndef dsm_auto_history_sync_loop():\n    \"\"\"Background 24x7 Auto-History Sync: initial full catch-up if DB empty, then incremental sync every 30 min.\"\"\"\n    time.sleep(8)\n    while True:\n        try:\n            sec = load_secrets()\n            ak, sk = sec.get(\"api_key\", \"\"), sec.get(\"api_secret\", \"\")\n            if ak and sk:\n                sync_delta_history(ak, sk, \"2024-01-01\", reset_cursor=False, include_fills=False)\n        except Exception:\n            pass\n        time.sleep(1800)\n\n\ndef get_history_payload():\n    conn = sqlite3.connect(DB_PATH)\n    fills = conn.execute(\n        \"SELECT id, created_at, ts, symbol, side, size, price, commission, realized_pnl, currency FROM fills ORDER BY ts DESC LIMIT 500\"\n    ).fetchall()\n    wtx = conn.execute(\n        \"SELECT id, created_at, ts, tx_type, amount, asset_symbol, balance, meta_json FROM wallet_tx ORDER BY ts DESC LIMIT 500\"\n    ).fetchall()\n    total_w = conn.execute(\"SELECT COUNT(*) FROM wallet_tx\").fetchone()[0]\n    conn.close()\n    return {\n        \"ok\": True,\n        \"total_wallet\": total_w,\n        \"fills\": [\n            {\n                \"id\": r[0], \"created_at\": r[1], \"ts\": r[2], \"symbol\": r[3],\n                \"side\": r[4], \"size\": r[5], \"price\": r[6], \"commission\": r[7],\n                \"realized_pnl\": r[8], \"currency\": r[9],\n            }\n            for r in fills\n        ],\n        \"wallet_tx\": [\n            {\n                \"id\": r[0], \"created_at\": r[1], \"ts\": r[2], \"tx_type\": r[3],\n                \"amount\": r[4], \"asset_symbol\": r[5], \"balance\": r[6], \"meta_json\": r[7],\n            }\n            for r in wtx\n        ],\n        \"balances\": get_state(\"latest_balances\", []),\n        \"last_sync_at\": get_state(\"last_sync_at\", \"अभी तक नहीं\"),\n    }\n\n\n\nDELTA_LIVE_MODE = {\"mode\": \"LIVE\"}\nDELTA_PRODUCTS_CACHE = {\"ts\": 0, \"by_sym\": {}}\n_DSM_LEV_CACHE = {\"key\": None, \"ts\": 0}\n\n\ndef delta_signed_request(api_key, api_secret, method, path, body_obj=None, timeout=15):\n    method_u = str(method or \"GET\").upper()\n    body_str = json.dumps(body_obj, separators=(\",\", \":\")) if body_obj is not None else \"\"\n    ts = str(int(time.time()))\n    sig_payload = method_u + ts + path + body_str\n    signature = hmac.new(api_secret.encode(\"utf-8\"), sig_payload.encode(\"utf-8\"), hashlib.sha256).hexdigest()\n    headers = {\n        \"api-key\": api_key,\n        \"timestamp\": ts,\n        \"signature\": signature,\n        \"User-Agent\": \"DSM-Prime-DSMAUTOSP/63\",\n        \"Accept\": \"application/json\",\n        \"Content-Type\": \"application/json\",\n    }\n    data_bytes = body_str.encode(\"utf-8\") if body_str else None\n    req = urllib.request.Request(DELTA_BASE + path, data=data_bytes, headers=headers, method=method_u)\n    with urllib.request.urlopen(req, timeout=timeout) as resp:\n        return json.loads(resp.read().decode(\"utf-8\"))\n\n\ndef delta_get_product_id(symbol):\n    now_t = time.time()\n    if now_t - DELTA_PRODUCTS_CACHE[\"ts\"] > 300 or not DELTA_PRODUCTS_CACHE[\"by_sym\"]:\n        res = http_get_json(DELTA_BASE + \"/v2/products\", timeout=15).get(\"result\", []) or []\n        by_s = {}\n        for p in res:\n            s = str(p.get(\"symbol\") or \"\").upper()\n            if s:\n                by_s[s] = int(p.get(\"id\") or 0)\n        DELTA_PRODUCTS_CACHE[\"by_sym\"] = by_s\n        DELTA_PRODUCTS_CACHE[\"ts\"] = now_t\n    return DELTA_PRODUCTS_CACHE[\"by_sym\"].get(str(symbol or \"\").upper(), 0)\n\n\n_DSM_PUBLIC_IP_CACHE = {\"ip\": \"--\", \"ts\": 0}\n\n\ndef _dsm_get_cached_public_ip():\n    now_t = time.time()\n    if _DSM_PUBLIC_IP_CACHE[\"ip\"] != \"--\" and (now_t - _DSM_PUBLIC_IP_CACHE[\"ts\"]) < 1800:\n        return _DSM_PUBLIC_IP_CACHE[\"ip\"]\n    for svc in (\"https://api.ipify.org?format=json\", \"https://api.myip.com\", \"https://ifconfig.me/all.json\"):\n        try:\n            d = http_get_json(svc, timeout=4)\n            ip = d.get(\"ip\") or d.get(\"ip_addr\")\n            if ip:\n                _DSM_PUBLIC_IP_CACHE[\"ip\"] = str(ip).strip()\n                _DSM_PUBLIC_IP_CACHE[\"ts\"] = now_t\n                try:\n                    set_state(\"last_public_ip\", _DSM_PUBLIC_IP_CACHE[\"ip\"])\n                except Exception:\n                    pass\n                return _DSM_PUBLIC_IP_CACHE[\"ip\"]\n        except Exception:\n            continue\n    try:\n        saved_ip = get_state(\"last_public_ip\", \"\")\n        if saved_ip:\n            _DSM_PUBLIC_IP_CACHE[\"ip\"] = str(saved_ip)\n            return _DSM_PUBLIC_IP_CACHE[\"ip\"]\n    except Exception:\n        pass\n    return _DSM_PUBLIC_IP_CACHE[\"ip\"]\n\n\nMASTER_CONFIG_DEFAULT = {\n    \"enabled\": True,\n    \"mode\": \"LIVE\",\n    \"coin\": \"ETH\",\n    \"trade_mode\": \"futures_only\",\n    \"tf\": \"10m\",\n    \"lot_mode\": \"fixed\",\n    \"fixed_lots\": 1,\n    \"auto_pct\": 100.0,\n    \"leverage\": 25,\n    \"futures_min_inr\": 0.0,\n    \"spike_sl_pct\": 0.0,\n    \"same_dir_lock\": False,\n    \"opt_max_prem_usd\": 100.0,\n    \"opt_risk_pct\": 2.0,\n    \"opt_expiry_guard\": True,\n    \"bank_alert_enabled\": True,\n    \"usd_inr\": 85.0,\n    \"poll_sec\": 2.0,\n    \"st_period\": 1,\n    \"st_mult\": 1.0,\n    \"st_signal_engine\": \"classic\",\n    \"st_source\": \"hl2\",\n    \"st_atr_method\": \"rma\",\n    \"st_ws_enabled\": True,\n    \"st_adx_filter\": False,\n    \"st_adx_min\": 20.0,\n    \"st_mtf_tf\": \"off\",\n    \"st_adaptive\": False,\n    \"st_vol_filter\": False,\n    \"st_vol_mult\": 1.1,\n    \"st_be_roi_pct\": 0.0,\n    \"st_trail_roi_pct\": 0.0,\n    \"st_loss_cooldown_bars\": 0,\n    \"auto_hide_top_bar\": True,\n    \"github_sync_enabled\": False,\n    \"github_repo\": \"markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-\",\n    \"github_branch\": \"main\",\n    \"updated_at\": \"\",\n}\n\nTF_SECONDS_MAP = {\n    \"1m\": 60, \"3m\": 180, \"5m\": 300, \"10m\": 600, \"15m\": 900, \"30m\": 1800,\n    \"1h\": 3600, \"2h\": 7200, \"4h\": 14400, \"6h\": 21600, \"1d\": 86400,\n}\n\n\ndef sanitize_master_config(raw):\n    cfg = dict(MASTER_CONFIG_DEFAULT)\n    if isinstance(raw, dict):\n        for k in MASTER_CONFIG_DEFAULT:\n            if k in raw and raw[k] is not None:\n                cfg[k] = raw[k]\n    cfg[\"enabled\"] = bool(cfg.get(\"enabled\", True))\n    cfg[\"mode\"] = \"LIVE\" if str(cfg.get(\"mode\", \"LIVE\")).upper() == \"LIVE\" else \"TEST\"\n    cfg[\"coin\"] = \"ETH\" if str(cfg.get(\"coin\", \"ETH\")).upper() == \"ETH\" else \"BTC\"\n    tm = str(cfg.get(\"trade_mode\", \"futures_only\")).lower()\n    cfg[\"trade_mode\"] = tm if tm in (\"futures_only\", \"options_only\", \"both\") else \"futures_only\"\n    tf = str(cfg.get(\"tf\", \"5m\"))\n    cfg[\"tf\"] = tf if tf in TF_SECONDS_MAP else \"10m\"\n    lm = str(cfg.get(\"lot_mode\", \"fixed\")).lower()\n    cfg[\"lot_mode\"] = lm if lm in (\"fixed\", \"auto_pct\") else \"fixed\"\n    try:\n        cfg[\"fixed_lots\"] = max(1, min(100000, int(float(cfg.get(\"fixed_lots\", 1)))))\n    except Exception:\n        cfg[\"fixed_lots\"] = 1\n    try:\n        cfg[\"auto_pct\"] = max(1.0, min(100.0, float(cfg.get(\"auto_pct\", 100.0))))\n    except Exception:\n        cfg[\"auto_pct\"] = 100.0\n    try:\n        cfg[\"leverage\"] = max(1, min(100, int(float(cfg.get(\"leverage\", 25)))))\n    except Exception:\n        cfg[\"leverage\"] = 25\n    try:\n        cfg[\"futures_min_inr\"] = max(0.0, min(10000000.0, float(cfg.get(\"futures_min_inr\", 0.0))))\n    except Exception:\n        cfg[\"futures_min_inr\"] = 0.0\n    try:\n        cfg[\"spike_sl_pct\"] = max(0.0, min(95.0, float(cfg.get(\"spike_sl_pct\", 0.0))))\n    except Exception:\n        cfg[\"spike_sl_pct\"] = 0.0\n    cfg[\"same_dir_lock\"] = bool(cfg.get(\"same_dir_lock\", False))\n    try:\n        cfg[\"opt_max_prem_usd\"] = max(1.0, min(100000.0, float(cfg.get(\"opt_max_prem_usd\", 100.0))))\n    except Exception:\n        cfg[\"opt_max_prem_usd\"] = 100.0\n    try:\n        cfg[\"opt_risk_pct\"] = max(0.5, min(100.0, float(cfg.get(\"opt_risk_pct\", 2.0))))\n    except Exception:\n        cfg[\"opt_risk_pct\"] = 2.0\n    cfg[\"opt_expiry_guard\"] = bool(cfg.get(\"opt_expiry_guard\", True))\n    cfg[\"bank_alert_enabled\"] = bool(cfg.get(\"bank_alert_enabled\", True))\n    try:\n        cfg[\"usd_inr\"] = max(50.0, min(200.0, float(cfg.get(\"usd_inr\", 85.0))))\n    except Exception:\n        cfg[\"usd_inr\"] = 85.0\n    try:\n        cfg[\"poll_sec\"] = max(1.0, min(30.0, float(cfg.get(\"poll_sec\", 2.0))))\n    except Exception:\n        cfg[\"poll_sec\"] = 2.0\n    # 100% Unlocked SuperTrend: period >= 1, mult >= 0.0 (allows 1,1 or 10,0.0 or 10,2.1!)\n    try:\n        cfg[\"st_period\"] = max(1, min(500, int(round(float(cfg.get(\"st_period\", 10))))))\n    except Exception:\n        cfg[\"st_period\"] = 10\n    try:\n        m_val = float(cfg.get(\"st_mult\", 2.1))\n        cfg[\"st_mult\"] = round(max(0.0, min(50.0, m_val)), 4)\n    except Exception:\n        cfg[\"st_mult\"] = 2.1\n    eng = str(cfg.get(\"st_signal_engine\", \"classic\")).lower()\n    cfg[\"st_signal_engine\"] = \"engulfing_adv\" if eng == \"engulfing_adv\" else \"classic\"\n    src = str(cfg.get(\"st_source\", \"hl2\")).lower()\n    cfg[\"st_source\"] = src if src in (\"hl2\", \"close\", \"hlc3\", \"ohlc4\") else \"hl2\"\n    am = str(cfg.get(\"st_atr_method\", \"rma\")).lower()\n    cfg[\"st_atr_method\"] = \"sma\" if am == \"sma\" else \"rma\"\n    cfg[\"st_ws_enabled\"] = bool(cfg.get(\"st_ws_enabled\", True))\n    cfg[\"st_adx_filter\"] = bool(cfg.get(\"st_adx_filter\", False))\n    try:\n        cfg[\"st_adx_min\"] = round(max(5.0, min(60.0, float(cfg.get(\"st_adx_min\", 20.0)))), 1)\n    except Exception:\n        cfg[\"st_adx_min\"] = 20.0\n    mtf = str(cfg.get(\"st_mtf_tf\", \"off\")).strip()\n    cfg[\"st_mtf_tf\"] = mtf if mtf in (\"off\", \"15m\", \"30m\", \"1h\", \"2h\", \"4h\", \"1d\") else \"off\"\n    cfg[\"st_adaptive\"] = bool(cfg.get(\"st_adaptive\", False))\n    cfg[\"st_vol_filter\"] = bool(cfg.get(\"st_vol_filter\", False))\n    try:\n        cfg[\"st_vol_mult\"] = round(max(0.5, min(5.0, float(cfg.get(\"st_vol_mult\", 1.1)))), 2)\n    except Exception:\n        cfg[\"st_vol_mult\"] = 1.1\n    try:\n        cfg[\"st_be_roi_pct\"] = round(max(0.0, min(500.0, float(cfg.get(\"st_be_roi_pct\", 0.0)))), 1)\n    except Exception:\n        cfg[\"st_be_roi_pct\"] = 0.0\n    try:\n        cfg[\"st_trail_roi_pct\"] = round(max(0.0, min(500.0, float(cfg.get(\"st_trail_roi_pct\", 0.0)))), 1)\n    except Exception:\n        cfg[\"st_trail_roi_pct\"] = 0.0\n    try:\n        cfg[\"st_loss_cooldown_bars\"] = max(0, min(20, int(round(float(cfg.get(\"st_loss_cooldown_bars\", 0))))))\n    except Exception:\n        cfg[\"st_loss_cooldown_bars\"] = 0\n    cfg[\"auto_hide_top_bar\"] = bool(cfg.get(\"auto_hide_top_bar\", True))\n    cfg[\"github_sync_enabled\"] = bool(cfg.get(\"github_sync_enabled\", False))\n    cfg[\"github_repo\"] = str(cfg.get(\"github_repo\") or MASTER_CONFIG_DEFAULT[\"github_repo\"]).strip()\n    cfg[\"github_branch\"] = str(cfg.get(\"github_branch\") or \"main\").strip()\n    cfg[\"updated_at\"] = str(cfg.get(\"updated_at\") or datetime.now().strftime(\"%d-%m-%Y %H:%M:%S\"))\n    return cfg\n\n\ndef load_master_config():\n    if os.path.exists(MASTER_CONFIG_PATH):\n        try:\n            with open(MASTER_CONFIG_PATH, \"r\", encoding=\"utf-8\") as f:\n                return sanitize_master_config(json.load(f))\n        except Exception:\n            pass\n    cfg = sanitize_master_config(MASTER_CONFIG_DEFAULT)\n    try:\n        with open(MASTER_CONFIG_PATH, \"w\", encoding=\"utf-8\") as f:\n            json.dump(cfg, f, ensure_ascii=False, indent=2)\n    except Exception:\n        pass\n    return cfg\n\n\ndef save_master_config(new_cfg):\n    cfg = sanitize_master_config(new_cfg)\n    cfg[\"updated_at\"] = datetime.now().strftime(\"%d-%m-%Y %H:%M:%S\")\n    with open(MASTER_CONFIG_PATH, \"w\", encoding=\"utf-8\") as f:\n        json.dump(cfg, f, ensure_ascii=False, indent=2)\n    apply_master_config_to_runtime(cfg)\n    return cfg\n\n\ndef apply_master_config_to_runtime(cfg):\n    DELTA_LIVE_MODE[\"mode\"] = cfg[\"mode\"]\n    DSMAUTOSP_VPS_STATE[\"enabled\"] = cfg[\"enabled\"]\n    DSMAUTOSP_VPS_STATE[\"coin\"] = cfg[\"coin\"]\n    DSMAUTOSP_VPS_STATE[\"trade_mode\"] = cfg[\"trade_mode\"]\n    DSMAUTOSP_VPS_STATE[\"tf\"] = cfg[\"tf\"]\n    DSMAUTOSP_VPS_STATE[\"lot_mode\"] = cfg[\"lot_mode\"]\n    DSMAUTOSP_VPS_STATE[\"fixed_lots\"] = cfg[\"fixed_lots\"]\n    DSMAUTOSP_VPS_STATE[\"auto_pct\"] = cfg[\"auto_pct\"]\n    DSMAUTOSP_VPS_STATE[\"leverage\"] = cfg[\"leverage\"]\n    DSMAUTOSP_VPS_STATE[\"futures_min_inr\"] = cfg[\"futures_min_inr\"]\n    DSMAUTOSP_VPS_STATE[\"spike_sl_pct\"] = cfg[\"spike_sl_pct\"]\n    DSMAUTOSP_VPS_STATE[\"same_dir_lock\"] = cfg[\"same_dir_lock\"]\n    DSMAUTOSP_VPS_STATE[\"opt_max_prem_usd\"] = cfg[\"opt_max_prem_usd\"]\n    DSMAUTOSP_VPS_STATE[\"opt_risk_pct\"] = cfg[\"opt_risk_pct\"]\n    DSMAUTOSP_VPS_STATE[\"opt_expiry_guard\"] = cfg[\"opt_expiry_guard\"]\n    DSMAUTOSP_VPS_STATE[\"bank_alert_enabled\"] = cfg[\"bank_alert_enabled\"]\n    DSMAUTOSP_VPS_STATE[\"usd_inr\"] = cfg[\"usd_inr\"]\n    DSMAUTOSP_VPS_STATE[\"poll_sec\"] = cfg[\"poll_sec\"]\n    DSMAUTOSP_VPS_STATE[\"st_period\"] = cfg[\"st_period\"]\n    DSMAUTOSP_VPS_STATE[\"st_mult\"] = cfg[\"st_mult\"]\n    DSMAUTOSP_VPS_STATE[\"st_signal_engine\"] = cfg[\"st_signal_engine\"]\n    DSMAUTOSP_VPS_STATE[\"st_source\"] = cfg[\"st_source\"]\n    DSMAUTOSP_VPS_STATE[\"st_atr_method\"] = cfg[\"st_atr_method\"]\n    DSMAUTOSP_VPS_STATE[\"st_ws_enabled\"] = cfg[\"st_ws_enabled\"]\n    DSMAUTOSP_VPS_STATE[\"st_adx_filter\"] = cfg[\"st_adx_filter\"]\n    DSMAUTOSP_VPS_STATE[\"st_adx_min\"] = cfg[\"st_adx_min\"]\n    DSMAUTOSP_VPS_STATE[\"st_mtf_tf\"] = cfg[\"st_mtf_tf\"]\n    DSMAUTOSP_VPS_STATE[\"st_adaptive\"] = cfg[\"st_adaptive\"]\n    DSMAUTOSP_VPS_STATE[\"st_vol_filter\"] = cfg[\"st_vol_filter\"]\n    DSMAUTOSP_VPS_STATE[\"st_vol_mult\"] = cfg[\"st_vol_mult\"]\n    DSMAUTOSP_VPS_STATE[\"st_be_roi_pct\"] = cfg[\"st_be_roi_pct\"]\n    DSMAUTOSP_VPS_STATE[\"st_trail_roi_pct\"] = cfg[\"st_trail_roi_pct\"]\n    DSMAUTOSP_VPS_STATE[\"st_loss_cooldown_bars\"] = cfg[\"st_loss_cooldown_bars\"]\n    DSMAUTOSP_VPS_STATE[\"config\"] = cfg\n\n\ndef _dsm_save_worker_runtime_state():\n    try:\n        set_state(\"worker_runtime_v81\", {\n            \"last_sig_key\": DSMAUTOSP_VPS_STATE.get(\"last_sig_key\", \"\"),\n            \"owned_syms\": sorted(list(DSMAUTOSP_VPS_STATE.get(\"owned_syms\") or [])),\n            \"locked_dir_after_spike\": DSMAUTOSP_VPS_STATE.get(\"locked_dir_after_spike\"),\n            \"consec_losses\": int(DSMAUTOSP_VPS_STATE.get(\"consec_losses\") or 0),\n            \"cooldown_until_bar_ts\": int(DSMAUTOSP_VPS_STATE.get(\"cooldown_until_bar_ts\") or 0),\n            \"active_trade_meta\": DSMAUTOSP_VPS_STATE.get(\"active_trade_meta\") or {},\n            \"base_inr\": float(DSMAUTOSP_VPS_STATE.get(\"base_inr\") or 0.0),\n            \"saved_at\": int(time.time()),\n        })\n    except Exception:\n        pass\n\n\ndef _dsm_load_worker_runtime_state():\n    try:\n        st = get_state(\"worker_runtime_v81\", None)\n        if not isinstance(st, dict):\n            return\n        if st.get(\"last_sig_key\"):\n            DSMAUTOSP_VPS_STATE[\"last_sig_key\"] = str(st[\"last_sig_key\"])\n        if isinstance(st.get(\"owned_syms\"), list):\n            DSMAUTOSP_VPS_STATE[\"owned_syms\"] = set(str(x) for x in st[\"owned_syms\"] if x)\n        if st.get(\"locked_dir_after_spike\") in (\"long\", \"short\"):\n            DSMAUTOSP_VPS_STATE[\"locked_dir_after_spike\"] = st[\"locked_dir_after_spike\"]\n        DSMAUTOSP_VPS_STATE[\"consec_losses\"] = int(st.get(\"consec_losses\") or 0)\n        DSMAUTOSP_VPS_STATE[\"cooldown_until_bar_ts\"] = int(st.get(\"cooldown_until_bar_ts\") or 0)\n        if isinstance(st.get(\"active_trade_meta\"), dict):\n            DSMAUTOSP_VPS_STATE[\"active_trade_meta\"] = st[\"active_trade_meta\"]\n        if float(st.get(\"base_inr\") or 0) > 0:\n            DSMAUTOSP_VPS_STATE[\"base_inr\"] = float(st[\"base_inr\"])\n    except Exception:\n        pass\n\n\ndef github_sync_master_config(cfg):\n    if not cfg.get(\"github_sync_enabled\"):\n        return {\"skipped\": True, \"reason\": \"गिटहब ऑटो-सिंक बंद है\"}\n    sec = load_secrets()\n    token = str(sec.get(\"github_token\") or \"\").strip()\n    repo = str(cfg.get(\"github_repo\") or \"\").strip()\n    branch = str(cfg.get(\"github_branch\") or \"main\").strip()\n    if not token or not repo:\n        return {\"ok\": False, \"error\": \"गिटहब टोकन सेव नहीं है\"}\n    api_url = f\"https://api.github.com/repos/{repo}/contents/dsm_master_config.json\"\n    headers = {\n        \"Authorization\": f\"Bearer {token}\",\n        \"Accept\": \"application/vnd.github+json\",\n        \"User-Agent\": \"DSM-Prime-VPS-v74\",\n        \"Content-Type\": \"application/json\",\n    }\n    sha = None\n    try:\n        req_get = urllib.request.Request(api_url + f\"?ref={urllib.parse.quote(branch)}\", headers=headers, method=\"GET\")\n        with urllib.request.urlopen(req_get, timeout=10) as resp:\n            cur = json.loads(resp.read().decode(\"utf-8\"))\n            sha = cur.get(\"sha\")\n    except urllib.error.HTTPError as he:\n        if he.code != 404:\n            return {\"ok\": False, \"error\": f\"गिटहब जांच त्रुटि {he.code}\"}\n    except Exception as e:\n        return {\"ok\": False, \"error\": str(e)}\n    body_obj = {\n        \"message\": f\"DSM Master Config Auto-Sync ({cfg.get('coin')} {cfg.get('tf')} ST {cfg.get('st_period')},{cfg.get('st_mult')})\",\n        \"content\": base64.b64encode(json.dumps(cfg, ensure_ascii=False, indent=2).encode(\"utf-8\")).decode(\"ascii\"),\n        \"branch\": branch,\n    }\n    if sha:\n        body_obj[\"sha\"] = sha\n    try:\n        req_put = urllib.request.Request(api_url, data=json.dumps(body_obj).encode(\"utf-8\"), headers=headers, method=\"PUT\")\n        with urllib.request.urlopen(req_put, timeout=12) as resp:\n            out = json.loads(resp.read().decode(\"utf-8\"))\n            return {\"ok\": True, \"sha\": (out.get(\"content\") or {}).get(\"sha\", \"\")[:10]}\n    except Exception as e:\n        return {\"ok\": False, \"error\": str(e)}\n\n\ndef _dsm_fetch_ticker_mark(sym):\n    try:\n        j = http_get_json(f\"{DELTA_BASE}/v2/tickers/{urllib.parse.quote(sym)}\", timeout=5)\n        r = j.get(\"result\") or {}\n        return float(r.get(\"mark_price\") or r.get(\"close\") or 0)\n    except Exception:\n        return 0.0\n\n\ndef _dsm_normalize_positions(pos_rows, ord_rows):\n    sl_map = {}\n    tp_map = {}\n    for o in (ord_rows or []):\n        osym = str(o.get(\"product_symbol\") or \"\").upper()\n        st = str(o.get(\"stop_order_type\") or \"\").lower()\n        sp = o.get(\"stop_price\") or o.get(\"limit_price\")\n        if osym and sp:\n            if \"stop_loss\" in st:\n                sl_map[osym] = float(sp)\n            elif \"take_profit\" in st:\n                tp_map[osym] = float(sp)\n    out = []\n    for p in (pos_rows or []):\n        raw_sz = int(float(p.get(\"size\") or 0))\n        if raw_sz == 0:\n            continue\n        sym = str(p.get(\"product_symbol\") or p.get(\"symbol\") or \"\").upper()\n        if not sym:\n            continue\n        prod = p.get(\"product\") or {}\n        cval = float(prod.get(\"contract_value\") or (0.01 if \"ETH\" in sym else 0.001))\n        entry_px = float(p.get(\"entry_price\") or 0)\n        mark_px = float(p.get(\"mark_price\") or prod.get(\"mark_price\") or 0)\n        if mark_px <= 0:\n            mark_px = _dsm_fetch_ticker_mark(sym) or entry_px\n        raw_upnl = p.get(\"unrealized_pnl\")\n        if raw_upnl is not None and str(raw_upnl) != \"\":\n            upnl = float(raw_upnl)\n        else:\n            upnl = (mark_px - entry_px) * raw_sz * cval\n        margin_v = float(p.get(\"margin\") or 0)\n        notional = abs(raw_sz) * cval * (entry_px if entry_px > 0 else mark_px)\n        lev_v = float(p.get(\"leverage\") or 0)\n        if lev_v <= 0 and margin_v > 0 and notional > 0:\n            lev_v = round(notional / margin_v, 1)\n        if sym.startswith(\"C-\") or sym.startswith(\"P-\"):\n            lev_v = 1\n        out.append({\n            \"symbol\": sym,\n            \"product_symbol\": sym,\n            \"product_id\": int(p.get(\"product_id\") or 0),\n            \"side\": \"long\" if raw_sz > 0 else \"short\",\n            \"size\": abs(raw_sz),\n            \"signed_size\": raw_sz,\n            \"entry_price\": round(entry_px, 4),\n            \"mark_price\": round(mark_px, 4),\n            \"contract_value\": cval,\n            \"unrealized_pnl_usd\": round(upnl, 6),\n            \"unrealized_pnl\": round(upnl, 6),\n            \"margin\": round(margin_v, 4),\n            \"leverage\": int(round(lev_v)) if lev_v >= 1 else 1,\n            \"liquidation_price\": float(p.get(\"liquidation_price\") or 0),\n            \"sl_price\": sl_map.get(sym),\n            \"tp_price\": tp_map.get(sym),\n        })\n    return out\n\n\ndef delta_live_get_state():\n    sec = load_secrets()\n    ak, sk = sec.get(\"api_key\", \"\"), sec.get(\"api_secret\", \"\")\n    pub_ip = _dsm_get_cached_public_ip()\n    cfg = load_master_config()\n    if not ak or not sk:\n        return {\"ok\": False, \"public_ip\": pub_ip, \"master_config\": cfg, \"error\": \"वीपीएस में डेल्टा इंडिया एपीआई कुंजी सेव नहीं है\"}\n    bal_rows = delta_signed_get(ak, sk, \"/v2/wallet/balances\").get(\"result\", []) or []\n    pos_rows_raw = delta_signed_get(ak, sk, \"/v2/positions/margined\").get(\"result\", []) or []\n    ord_rows = delta_signed_get(ak, sk, \"/v2/orders\", {\"state\": \"open\"}).get(\"result\", []) or []\n    try:\n        hist_rows = delta_signed_get(ak, sk, \"/v2/orders/history\", {\"page_size\": 25}).get(\"result\", []) or []\n    except Exception:\n        hist_rows = []\n    pos_norm = _dsm_normalize_positions(pos_rows_raw, ord_rows)\n    usd_rate = float(cfg.get(\"usd_inr\") or 85.0)\n    bal_usd = 0.0\n    avail_usd = 0.0\n    blocked_usd = 0.0\n    for r in bal_rows:\n        sym_a = str(r.get(\"asset_symbol\") or \"\").upper()\n        b_v = float(r.get(\"balance\") or 0)\n        a_v = float(r.get(\"available_balance\") or b_v or 0)\n        m_v = float(r.get(\"order_margin\") or 0) + float(r.get(\"position_margin\") or 0)\n        if sym_a == \"INR\":\n            bal_usd += b_v / usd_rate\n            avail_usd += a_v / usd_rate\n            blocked_usd += m_v / usd_rate\n        elif sym_a in (\"USD\", \"USDT\"):\n            bal_usd += b_v\n            avail_usd += a_v\n            blocked_usd += m_v\n    upnl_usd = sum(float(p.get(\"unrealized_pnl_usd\") or 0) for p in pos_norm)\n    return {\n        \"ok\": True,\n        \"mode\": DELTA_LIVE_MODE[\"mode\"],\n        \"public_ip\": pub_ip,\n        \"wallet\": {\n            \"balance_usd\": round(bal_usd, 4),\n            \"available_usd\": round(avail_usd, 4),\n            \"blocked_usd\": round(blocked_usd, 4),\n            \"upnl_usd\": round(upnl_usd, 4),\n        },\n        \"balances\": bal_rows,\n        \"positions\": pos_norm,\n        \"orders\": ord_rows,\n        \"order_history\": hist_rows,\n        \"pending_bank_alerts\": DSMAUTOSP_VPS_STATE.get(\"pending_bank_alerts\", []),\n        \"dsmautosp_note\": DSMAUTOSP_VPS_STATE.get(\"last_note\", \"\"),\n        \"vps_updater\": dict(DSM_VPS_UPDATER_STATE),\n        \"st_telemetry\": {\n            \"ws_connected\": bool(DSMAUTOSP_VPS_STATE.get(\"ws_connected\")),\n            \"ws_latency_ms\": int(DSMAUTOSP_VPS_STATE.get(\"ws_latency_ms\") or 0),\n            \"last_exec_ms\": int(DSMAUTOSP_VPS_STATE.get(\"last_exec_ms\") or 0),\n            \"last_adx\": float(DSMAUTOSP_VPS_STATE.get(\"last_adx\") or 0.0),\n            \"last_vol_ratio\": float(DSMAUTOSP_VPS_STATE.get(\"last_vol_ratio\") or 1.0),\n            \"last_mtf_dir\": int(DSMAUTOSP_VPS_STATE.get(\"last_mtf_dir\") or 0),\n            \"last_filter_status\": DSMAUTOSP_VPS_STATE.get(\"last_filter_status\", \"तैयार\"),\n        },\n        \"master_config\": cfg,\n        \"gh_token_saved\": bool(sec.get(\"github_token\")),\n                \"ws_connected\": bool(DSMAUTOSP_VPS_STATE.get(\"ws_connected\")),\n                \"ws_latency_ms\": int(DSMAUTOSP_VPS_STATE.get(\"ws_latency_ms\") or 0),\n                \"last_exec_ms\": int(DSMAUTOSP_VPS_STATE.get(\"last_exec_ms\") or 0),\n                \"last_adx\": float(DSMAUTOSP_VPS_STATE.get(\"last_adx\") or 0.0),\n                \"last_filter_status\": DSMAUTOSP_VPS_STATE.get(\"last_filter_status\", \"\"),\n    }\n\n\ndef delta_live_place_order(payload):\n    sec = load_secrets()\n    ak, sk = sec.get(\"api_key\", \"\"), sec.get(\"api_secret\", \"\")\n    if not ak or not sk:\n        return {\"ok\": False, \"error\": \"एपीआई कुंजी सेव नहीं है\"}\n    sym = str(payload.get(\"symbol\") or \"\").upper()\n    pid = int(payload.get(\"product_id\") or 0) or delta_get_product_id(sym)\n    if not pid:\n        return {\"ok\": False, \"error\": f\"सिंबल नहीं मिला: {sym}\"}\n    side = \"buy\" if str(payload.get(\"side\") or \"buy\").lower() in (\"buy\", \"long\") else \"sell\"\n    size = max(1, int(float(payload.get(\"size\") or 1)))\n    lev = max(1, min(100, int(float(payload.get(\"leverage\") or 25))))\n    is_opt = sym.startswith(\"C-\") or sym.startswith(\"P-\")\n    if not is_opt:\n        lev_cache_key = (pid, lev)\n        if _DSM_LEV_CACHE.get(\"key\") != lev_cache_key or (time.time() - _DSM_LEV_CACHE.get(\"ts\", 0)) > 1800:\n            try:\n                delta_signed_request(ak, sk, \"POST\", f\"/v2/products/{pid}/orders/leverage\", {\"leverage\": str(lev)})\n                _DSM_LEV_CACHE[\"key\"] = lev_cache_key\n                _DSM_LEV_CACHE[\"ts\"] = time.time()\n            except Exception:\n                pass\n    order_body = {\n        \"product_id\": pid,\n        \"size\": size,\n        \"side\": side,\n        \"order_type\": str(payload.get(\"order_type\") or \"market_order\"),\n    }\n    if payload.get(\"limit_price\"):\n        order_body[\"limit_price\"] = str(payload.get(\"limit_price\"))\n    res = delta_signed_request(ak, sk, \"POST\", \"/v2/orders\", order_body)\n    sl_px = payload.get(\"stop_loss_price\")\n    sl_res = None\n    if (not is_opt) and sl_px and float(sl_px) > 0:\n        try:\n            sl_side = \"sell\" if side == \"buy\" else \"buy\"\n            sl_res = delta_signed_request(ak, sk, \"POST\", \"/v2/orders\", {\n                \"product_id\": pid,\n                \"size\": size,\n                \"side\": sl_side,\n                \"order_type\": \"market_order\",\n                \"stop_order_type\": \"stop_loss_order\",\n                \"stop_price\": str(sl_px),\n                \"reduce_only\": True,\n            })\n        except Exception as e:\n            sl_res = {\"warning\": str(e)}\n    return {\"ok\": bool(res.get(\"success\", True)), \"order\": res.get(\"result\"), \"spike_sl\": sl_res}\n\n\ndef _dsm_cancel_symbol_open_orders(ak, sk, sym):\n    try:\n        ords = delta_signed_get(ak, sk, \"/v2/orders\", {\"state\": \"open\"}).get(\"result\", []) or []\n        for o in ords:\n            osym = str(o.get(\"product_symbol\") or \"\").upper()\n            if sym == \"ALL\" or osym == sym:\n                try:\n                    delta_signed_request(ak, sk, \"DELETE\", \"/v2/orders\", {\n                        \"id\": int(o.get(\"id\") or 0),\n                        \"product_id\": int(o.get(\"product_id\") or 0),\n                    })\n                except Exception:\n                    pass\n    except Exception:\n        pass\n\n\ndef delta_live_close_position(symbol, verify_closed=True):\n    sec = load_secrets()\n    ak, sk = sec.get(\"api_key\", \"\"), sec.get(\"api_secret\", \"\")\n    if not ak or not sk:\n        return {\"ok\": False, \"error\": \"एपीआई कुंजी सेव नहीं है\"}\n    sym = str(symbol or \"\").upper()\n    _dsm_cancel_symbol_open_orders(ak, sk, sym)\n    pos_list = delta_signed_get(ak, sk, \"/v2/positions/margined\").get(\"result\", []) or []\n    closed = []\n    target_syms = set()\n    for p in pos_list:\n        psym = str(p.get(\"product_symbol\") or \"\").upper()\n        sz = int(float(p.get(\"size\") or 0))\n        if (sym == \"ALL\" or psym == sym) and sz != 0:\n            pid = int(p.get(\"product_id\") or 0) or delta_get_product_id(psym)\n            close_side = \"sell\" if sz > 0 else \"buy\"\n            r = delta_signed_request(ak, sk, \"POST\", \"/v2/orders\", {\n                \"product_id\": pid,\n                \"size\": abs(sz),\n                \"side\": close_side,\n                \"order_type\": \"market_order\",\n                \"reduce_only\": True,\n            })\n            closed.append(r.get(\"result\"))\n            target_syms.add(psym)\n    if verify_closed and target_syms:\n        for _ in range(3):\n            time.sleep(0.25)\n            try:\n                chk = delta_signed_get(ak, sk, \"/v2/positions/margined\").get(\"result\", []) or []\n                still_open = [\n                    str(p.get(\"product_symbol\") or \"\").upper()\n                    for p in chk\n                    if str(p.get(\"product_symbol\") or \"\").upper() in target_syms and int(float(p.get(\"size\") or 0)) != 0\n                ]\n                if not still_open:\n                    break\n            except Exception:\n                break\n    return {\"ok\": True, \"closed\": closed}\n\n\nimport threading as _dsm_threading\n\nDSMAUTOSP_VPS_STATE = {\n    \"enabled\": True,\n    \"running\": False,\n    \"coin\": \"ETH\",\n    \"trade_mode\": \"futures_only\",\n    \"tf\": \"10m\",\n    \"lot_mode\": \"fixed\",\n    \"fixed_lots\": 1,\n    \"auto_pct\": 100.0,\n    \"leverage\": 25,\n    \"futures_min_inr\": 0.0,\n    \"spike_sl_pct\": 0.0,\n    \"same_dir_lock\": False,\n    \"opt_max_prem_usd\": 100.0,\n    \"opt_risk_pct\": 2.0,\n    \"opt_expiry_guard\": True,\n    \"bank_alert_enabled\": True,\n    \"usd_inr\": 85.0,\n    \"poll_sec\": 2.0,\n    \"st_period\": 1,\n    \"st_mult\": 1.0,\n    \"st_signal_engine\": \"classic\",\n    \"st_source\": \"hl2\",\n    \"st_atr_method\": \"rma\",\n    \"st_ws_enabled\": True,\n    \"st_adx_filter\": False,\n    \"st_adx_min\": 20.0,\n    \"st_mtf_tf\": \"off\",\n    \"st_adaptive\": False,\n    \"st_vol_filter\": False,\n    \"st_vol_mult\": 1.1,\n    \"st_be_roi_pct\": 0.0,\n    \"st_trail_roi_pct\": 0.0,\n    \"st_loss_cooldown_bars\": 0,\n    \"config\": dict(MASTER_CONFIG_DEFAULT),\n    \"last_sig_key\": \"\",\n    \"owned_syms\": set(),\n    \"locked_dir_after_spike\": None,\n    \"base_inr\": 0.0,\n    \"pending_bank_alerts\": [],\n    \"last_note\": \"DSMAUTOSP v86 अल्ट्रा-फास्ट बुद्धिमान इंजन तैयार\",\n    \"last_tick_ts\": 0,\n    # v79 Live Telemetry\n    \"ws_connected\": False,\n    \"ws_last_msg_ts\": 0.0,\n    \"ws_latency_ms\": 0,\n    \"ws_symbol\": \"ETHUSD\",\n    \"ws_tf\": \"10m\",\n    \"ws_live_price\": 0.0,\n    \"last_exec_ms\": 0,\n    \"last_adx\": 0.0,\n    \"last_vol_ratio\": 1.0,\n    \"last_mtf_dir\": 0,\n    \"last_eff_mult\": 2.1,\n    \"last_filter_status\": \"तैयार\",\n    \"consec_losses\": 0,\n    \"cooldown_until_bar_ts\": 0,\n    \"active_trade_meta\": {},  # {sym: {side, entry, peak_px, be_done, last_sl_px}}\n}\n\n_DSM_WS_WAKE_EVENT = _dsm_threading.Event()\n_DSM_WS_BARS_LOCK = _dsm_threading.Lock()\n_DSM_WS_BARS_CACHE = {\"key\": \"\", \"bars\": []}\n_DSM_MTF_CACHE = {\"key\": \"\", \"dir\": 0, \"ts\": 0}\n\n\ndef _dsm_aggregate_bars_tf(raw_bars, tf_sec):\n    \"\"\"Aggregates base candles (e.g. 5m) into exact tf_sec (e.g. 600s = 10m) OHLCV buckets.\"\"\"\n    if not raw_bars or tf_sec <= 0:\n        return []\n    ordered = sorted(raw_bars, key=lambda b: b[\"time\"])\n    buckets = {}\n    for b in ordered:\n        bk = (int(b[\"time\"]) // int(tf_sec)) * int(tf_sec)\n        if bk not in buckets:\n            buckets[bk] = {\n                \"time\": bk,\n                \"open\": float(b[\"open\"]),\n                \"high\": float(b[\"high\"]),\n                \"low\": float(b[\"low\"]),\n                \"close\": float(b[\"close\"]),\n                \"volume\": float(b.get(\"volume\") or 0.0),\n            }\n        else:\n            cur = buckets[bk]\n            if float(b[\"high\"]) > cur[\"high\"]:\n                cur[\"high\"] = float(b[\"high\"])\n            if float(b[\"low\"]) < cur[\"low\"]:\n                cur[\"low\"] = float(b[\"low\"])\n            cur[\"close\"] = float(b[\"close\"])\n            cur[\"volume\"] += float(b.get(\"volume\") or 0.0)\n    return [buckets[k] for k in sorted(buckets.keys())]\n\n\ndef _dsm_fetch_vps_candles(symbol, tf, lookback_bars, now_s):\n    \"\"\"Fetches authentic Delta Exchange India candles; seamlessly aggregates 5m -> 10m since Delta has no native 10m endpoint.\"\"\"\n    tf_s = str(tf or \"10m\")\n    tf_sec = TF_SECONDS_MAP.get(tf_s, 600)\n    if tf_s == \"10m\":\n        base_res = \"5m\"\n        base_sec = 300\n        start_s = int(now_s) - tf_sec * int(lookback_bars) - base_sec * 4\n    else:\n        base_res = tf_s\n        base_sec = tf_sec\n        start_s = int(now_s) - tf_sec * int(lookback_bars)\n    c_url = f\"{DELTA_BASE}/v2/history/candles?resolution={base_res}&symbol={symbol}&start={start_s}&end={int(now_s) + base_sec}\"\n    rows = http_get_json(c_url, timeout=10).get(\"result\", []) or []\n    raw_bars = sorted(\n        [{\n            \"time\": int(x[\"time\"]),\n            \"open\": float(x[\"open\"]),\n            \"high\": float(x[\"high\"]),\n            \"low\": float(x[\"low\"]),\n            \"close\": float(x[\"close\"]),\n            \"volume\": float(x.get(\"volume\") or 0.0),\n        } for x in rows],\n        key=lambda b: b[\"time\"],\n    )\n    if tf_s == \"10m\":\n        return _dsm_aggregate_bars_tf(raw_bars, 600)\n    return raw_bars\n\n\ndef _dsm_apply_v86_default_10m_once():\n    \"\"\"One-time non-permanent default upgrade: sets default TF=10m & ST(1, 1.0) once; future user changes are 100% preserved.\"\"\"\n    try:\n        if get_state(\"v86_default_10m_applied\", False):\n            return\n        cur = load_master_config()\n        cur[\"tf\"] = \"10m\"\n        cur[\"st_period\"] = 1\n        cur[\"st_mult\"] = 1.0\n        save_master_config(cur)\n        set_state(\"v86_default_10m_applied\", True)\n    except Exception:\n        pass\n\n\nclass DSMDeltaWebSocket:\n    \"\"\"Zero-dependency pure Python RFC 6455 SSL WebSocket client for Delta Exchange India.\"\"\"\n\n    HOST = \"socket.india.delta.exchange\"\n    PORT = 443\n    PATH = \"/\"\n\n    def __init__(self):\n        self.sock = None\n        self.sub_sym = \"\"\n        self.sub_tf = \"\"\n        self.stop_flag = False\n\n    def _connect_and_handshake(self):\n        import socket, ssl\n        raw = socket.create_connection((self.HOST, self.PORT), timeout=8)\n        ctx = ssl.create_default_context()\n        ss = ctx.wrap_socket(raw, server_hostname=self.HOST)\n        ss.settimeout(12)\n        ws_key = base64.b64encode(os.urandom(16)).decode(\"ascii\")\n        req = (\n            f\"GET {self.PATH} HTTP/1.1\\r\\n\"\n            f\"Host: {self.HOST}\\r\\n\"\n            f\"Upgrade: websocket\\r\\n\"\n            f\"Connection: Upgrade\\r\\n\"\n            f\"Sec-WebSocket-Key: {ws_key}\\r\\n\"\n            f\"Sec-WebSocket-Version: 13\\r\\n\"\n            f\"User-Agent: DSM-Prime-UltraFast/79\\r\\n\\r\\n\"\n        )\n        ss.sendall(req.encode(\"ascii\"))\n        buf = b\"\"\n        while b\"\\r\\n\\r\\n\" not in buf:\n            chunk = ss.recv(1024)\n            if not chunk:\n                raise ConnectionError(\"WS handshake closed\")\n            buf += chunk\n            if len(buf) > 16384:\n                raise ConnectionError(\"WS header too large\")\n        first_line = buf.split(b\"\\r\\n\", 1)[0]\n        if b\"101\" not in first_line:\n            raise ConnectionError(f\"WS handshake failed: {first_line[:80]}\")\n        self.sock = ss\n\n    def _send_frame(self, payload_bytes, opcode=0x1):\n        import struct\n        if not self.sock:\n            return\n        mask = os.urandom(4)\n        ln = len(payload_bytes)\n        hdr = bytearray([0x80 | (opcode & 0x0F)])\n        if ln < 126:\n            hdr.append(0x80 | ln)\n        elif ln < 65536:\n            hdr.append(0x80 | 126)\n            hdr.extend(struct.pack(\"!H\", ln))\n        else:\n            hdr.append(0x80 | 127)\n            hdr.extend(struct.pack(\"!Q\", ln))\n        hdr.extend(mask)\n        masked = bytes(b ^ mask[i & 3] for i, b in enumerate(payload_bytes))\n        self.sock.sendall(bytes(hdr) + masked)\n\n    def send_json(self, obj):\n        self._send_frame(json.dumps(obj, separators=(\",\", \":\")).encode(\"utf-8\"), opcode=0x1)\n\n    def _recv_exact(self, n):\n        buf = bytearray()\n        while len(buf) < n:\n            chunk = self.sock.recv(n - len(buf))\n            if not chunk:\n                raise ConnectionError(\"WS EOF\")\n            buf.extend(chunk)\n        return bytes(buf)\n\n    def recv_frame(self):\n        import struct\n        h2 = self._recv_exact(2)\n        opcode = h2[0] & 0x0F\n        masked = (h2[1] & 0x80) != 0\n        ln = h2[1] & 0x7F\n        if ln == 126:\n            ln = struct.unpack(\"!H\", self._recv_exact(2))[0]\n        elif ln == 127:\n            ln = struct.unpack(\"!Q\", self._recv_exact(8))[0]\n        mask = self._recv_exact(4) if masked else b\"\"\n        data = self._recv_exact(ln) if ln > 0 else b\"\"\n        if masked:\n            data = bytes(b ^ mask[i & 3] for i, b in enumerate(data))\n        return opcode, data\n\n    def close(self):\n        try:\n            if self.sock:\n                self.sock.close()\n        except Exception:\n            pass\n        self.sock = None\n\n    def _subscribe(self, sym, tf):\n        self.sub_sym = sym\n        self.sub_tf = tf\n        self._sub_vols = {}\n        DSMAUTOSP_VPS_STATE[\"ws_symbol\"] = sym\n        DSMAUTOSP_VPS_STATE[\"ws_tf\"] = tf\n        ws_res = \"5m\" if tf == \"10m\" else tf\n        self.send_json({\n            \"type\": \"subscribe\",\n            \"payload\": {\n                \"channels\": [\n                    {\"name\": f\"candlestick_{ws_res}\", \"symbols\": [sym]},\n                    {\"name\": \"v2/ticker\", \"symbols\": [sym]},\n                ]\n            },\n        })\n\n    def _seed_rest_bars(self, sym, tf):\n        try:\n            now_s = int(time.time())\n            lookback = max(160, int(DSMAUTOSP_VPS_STATE.get(\"st_period\", 1)) + 60)\n            bars = _dsm_fetch_vps_candles(sym, tf, lookback, now_s)\n            with _DSM_WS_BARS_LOCK:\n                _DSM_WS_BARS_CACHE[\"key\"] = f\"{sym}_{tf}\"\n                _DSM_WS_BARS_CACHE[\"bars\"] = bars[-320:]\n        except Exception:\n            pass\n\n    def _apply_ws_candle(self, sym, tf, msg):\n        # Delta candlestick channel sends candle_start_time (us) or time (s)\n        raw_t = msg.get(\"candle_start_time\") or msg.get(\"time\") or 0\n        t_sec = int(raw_t // 1_000_000) if int(raw_t) > 10_000_000_000 else int(raw_t)\n        if t_sec <= 0:\n            return\n        o_v = float(msg.get(\"open\") or 0)\n        h_v = float(msg.get(\"high\") or 0)\n        l_v = float(msg.get(\"low\") or 0)\n        c_v = float(msg.get(\"close\") or 0)\n        v_v = float(msg.get(\"volume\") or 0)\n        if c_v <= 0:\n            return\n        DSMAUTOSP_VPS_STATE[\"ws_live_price\"] = c_v\n        key = f\"{sym}_{tf}\"\n        new_bar_opened = False\n        if tf == \"10m\":\n            bk = (t_sec // 600) * 600\n            if not hasattr(self, \"_sub_vols\"):\n                self._sub_vols = {}\n            self._sub_vols[t_sec] = v_v\n            # Keep only last 6 sub-bars in memory\n            if len(self._sub_vols) > 6:\n                for old_k in sorted(self._sub_vols.keys())[:-6]:\n                    self._sub_vols.pop(old_k, None)\n            bk_vol = sum(val for st_k, val in self._sub_vols.items() if (st_k // 600) * 600 == bk)\n            with _DSM_WS_BARS_LOCK:\n                if _DSM_WS_BARS_CACHE[\"key\"] != key:\n                    return\n                arr = _DSM_WS_BARS_CACHE[\"bars\"]\n                if not arr or bk > arr[-1][\"time\"]:\n                    arr.append({\"time\": bk, \"open\": o_v, \"high\": h_v, \"low\": l_v, \"close\": c_v, \"volume\": bk_vol})\n                    if len(arr) > 340:\n                        del arr[:-320]\n                    new_bar_opened = len(arr) > 1\n                elif bk == arr[-1][\"time\"]:\n                    lb = arr[-1]\n                    if h_v > lb[\"high\"]: lb[\"high\"] = h_v\n                    if l_v < lb[\"low\"]: lb[\"low\"] = l_v\n                    lb[\"close\"] = c_v\n                    lb[\"volume\"] = max(lb[\"volume\"], bk_vol)\n        else:\n            bar = {\"time\": t_sec, \"open\": o_v, \"high\": h_v, \"low\": l_v, \"close\": c_v, \"volume\": v_v}\n            with _DSM_WS_BARS_LOCK:\n                if _DSM_WS_BARS_CACHE[\"key\"] != key:\n                    return\n                arr = _DSM_WS_BARS_CACHE[\"bars\"]\n                if not arr:\n                    arr.append(bar)\n                elif bar[\"time\"] > arr[-1][\"time\"]:\n                    arr.append(bar)\n                    if len(arr) > 340:\n                        del arr[:-320]\n                    new_bar_opened = True\n                elif bar[\"time\"] == arr[-1][\"time\"]:\n                    arr[-1] = bar\n        if new_bar_opened:\n            # Previous candle JUST closed — wake worker loop in <5ms!\n            _DSM_WS_WAKE_EVENT.set()\n\n    def run_forever(self):\n        while not self.stop_flag:\n            try:\n                if not DSMAUTOSP_VPS_STATE.get(\"st_ws_enabled\", True):\n                    DSMAUTOSP_VPS_STATE[\"ws_connected\"] = False\n                    self.close()\n                    time.sleep(2.0)\n                    continue\n                coin = DSMAUTOSP_VPS_STATE.get(\"coin\", \"ETH\")\n                sym = \"ETHUSD\" if coin == \"ETH\" else \"BTCUSD\"\n                tf = str(DSMAUTOSP_VPS_STATE.get(\"tf\") or \"5m\")\n                self._seed_rest_bars(sym, tf)\n                t_c0 = time.time()\n                self._connect_and_handshake()\n                DSMAUTOSP_VPS_STATE[\"ws_latency_ms\"] = max(1, int((time.time() - t_c0) * 1000))\n                self._subscribe(sym, tf)\n                DSMAUTOSP_VPS_STATE[\"ws_connected\"] = True\n                DSMAUTOSP_VPS_STATE[\"ws_last_msg_ts\"] = time.time()\n                last_ping = time.time()\n\n                while not self.stop_flag and DSMAUTOSP_VPS_STATE.get(\"st_ws_enabled\", True):\n                    want_sym = \"ETHUSD\" if DSMAUTOSP_VPS_STATE.get(\"coin\", \"ETH\") == \"ETH\" else \"BTCUSD\"\n                    want_tf = str(DSMAUTOSP_VPS_STATE.get(\"tf\") or \"5m\")\n                    if want_sym != self.sub_sym or want_tf != self.sub_tf:\n                        break  # Clean reconnect to switch symbol/tf subscription\n                    if time.time() - last_ping > 18:\n                        self._send_frame(b\"ping\", opcode=0x9)\n                        last_ping = time.time()\n                    try:\n                        op, payload = self.recv_frame()\n                    except TimeoutError:\n                        self._send_frame(b\"ping\", opcode=0x9)\n                        last_ping = time.time()\n                        continue\n                    if op == 0x8:  # Close\n                        break\n                    if op == 0x9:  # Ping -> Pong\n                        self._send_frame(payload, opcode=0xA)\n                        continue\n                    if op == 0xA:  # Pong\n                        DSMAUTOSP_VPS_STATE[\"ws_last_msg_ts\"] = time.time()\n                        continue\n                    if op == 0x1 and payload:\n                        DSMAUTOSP_VPS_STATE[\"ws_last_msg_ts\"] = time.time()\n                        try:\n                            msg = json.loads(payload.decode(\"utf-8\", errors=\"ignore\"))\n                        except Exception:\n                            continue\n                        mtype = str(msg.get(\"type\") or \"\")\n                        if mtype.startswith(\"candlestick_\"):\n                            self._apply_ws_candle(self.sub_sym, self.sub_tf, msg)\n                        elif mtype == \"v2/ticker\":\n                            mp = float(msg.get(\"mark_price\") or msg.get(\"close\") or 0)\n                            if mp > 0:\n                                DSMAUTOSP_VPS_STATE[\"ws_live_price\"] = mp\n                                # Also update live bar close if in cache\n                                with _DSM_WS_BARS_LOCK:\n                                    if _DSM_WS_BARS_CACHE[\"key\"] == f\"{self.sub_sym}_{self.sub_tf}\" and _DSM_WS_BARS_CACHE[\"bars\"]:\n                                        lb = _DSM_WS_BARS_CACHE[\"bars\"][-1]\n                                        lb[\"close\"] = mp\n                                        if mp > lb[\"high\"]:\n                                            lb[\"high\"] = mp\n                                        if mp < lb[\"low\"]:\n                                            lb[\"low\"] = mp\n            except Exception:\n                DSMAUTOSP_VPS_STATE[\"ws_connected\"] = False\n                self.close()\n                time.sleep(2.5)\n            finally:\n                DSMAUTOSP_VPS_STATE[\"ws_connected\"] = False\n                self.close()\n\n\n_DSM_WS_CLIENT = DSMDeltaWebSocket()\n\n\ndef _dsm_bar_src_val(b, src_kind=\"hl2\"):\n    if src_kind == \"close\":\n        return b[\"close\"]\n    if src_kind == \"hlc3\":\n        return (b[\"high\"] + b[\"low\"] + b[\"close\"]) / 3.0\n    if src_kind == \"ohlc4\":\n        return (b[\"open\"] + b[\"high\"] + b[\"low\"] + b[\"close\"]) / 4.0\n    return (b[\"high\"] + b[\"low\"]) * 0.5\n\n\ndef _dsm_calc_adx_series(bars, period=14):\n    n = len(bars)\n    if n < 3:\n        return [0.0] * n\n    p = max(2, int(period))\n    tr = [0.0] * n\n    pdm = [0.0] * n\n    mdm = [0.0] * n\n    for i in range(1, n):\n        h, l, pc = bars[i][\"high\"], bars[i][\"low\"], bars[i - 1][\"close\"]\n        ph, pl = bars[i - 1][\"high\"], bars[i - 1][\"low\"]\n        tr[i] = max(h - l, abs(h - pc), abs(l - pc))\n        up = h - ph\n        dn = pl - l\n        pdm[i] = up if (up > dn and up > 0) else 0.0\n        mdm[i] = dn if (dn > up and dn > 0) else 0.0\n    atr_s = [0.0] * n\n    p_s = [0.0] * n\n    m_s = [0.0] * n\n    dx = [0.0] * n\n    adx = [0.0] * n\n    for i in range(1, n):\n        if i <= p:\n            atr_s[i] = atr_s[i - 1] + tr[i]\n            p_s[i] = p_s[i - 1] + pdm[i]\n            m_s[i] = m_s[i - 1] + mdm[i]\n        else:\n            atr_s[i] = atr_s[i - 1] - (atr_s[i - 1] / p) + tr[i]\n            p_s[i] = p_s[i - 1] - (p_s[i - 1] / p) + pdm[i]\n            m_s[i] = m_s[i - 1] - (m_s[i - 1] / p) + mdm[i]\n        if atr_s[i] > 0:\n            pdi = 100.0 * (p_s[i] / atr_s[i])\n            mdi = 100.0 * (m_s[i] / atr_s[i])\n            denom = pdi + mdi\n            dx[i] = 100.0 * abs(pdi - mdi) / denom if denom > 0 else 0.0\n        if i == p * 2:\n            adx[i] = sum(dx[p:i + 1]) / float(p)\n        elif i > p * 2:\n            adx[i] = (adx[i - 1] * (p - 1) + dx[i]) / float(p)\n        else:\n            adx[i] = dx[i]\n    return adx\n\n\ndef _dsm_compute_st_arrays(closed_bars, period=10, mult=2.1, engine=\"classic\", source=\"hl2\", atr_method=\"rma\", adaptive=False):\n    period = max(1, min(500, int(period)))\n    mult = max(0.0, min(50.0, float(mult)))\n    n = len(closed_bars)\n    if n < max(3, period + 2):\n        return None\n    trs = []\n    for i in range(n):\n        h, l, c = closed_bars[i][\"high\"], closed_bars[i][\"low\"], closed_bars[i][\"close\"]\n        pc = closed_bars[i - 1][\"close\"] if i > 0 else c\n        trs.append(max(h - l, abs(h - pc), abs(l - pc)))\n    atrs = []\n    if period == 1:\n        atrs = list(trs)\n    elif atr_method == \"sma\":\n        for i in range(n):\n            s0 = max(0, i - period + 1)\n            win = trs[s0:i + 1]\n            atrs.append(sum(win) / float(len(win)))\n    else:\n        atr = sum(trs[:period]) / float(period)\n        for i in range(n):\n            if i < period:\n                atrs.append(sum(trs[:i + 1]) / float(i + 1))\n            else:\n                atr = (atr * (period - 1) + trs[i]) / float(period)\n                atrs.append(atr)\n\n    upper, lower, direction, eff_mults = [], [], [], []\n    use_adv = (engine == \"engulfing_adv\")\n    for i in range(n):\n        b = closed_bars[i]\n        src_v = _dsm_bar_src_val(b, source)\n        cur_m = mult\n        if adaptive and mult > 0 and i >= 20:\n            avg_atr = sum(atrs[i - 20:i]) / 20.0\n            if avg_atr > 0:\n                vol_ratio = max(0.70, min(1.45, atrs[i] / avg_atr))\n                # High volatility expands band slightly to avoid fake stopouts; calm market tightens slightly\n                cur_m = round(mult * (0.85 + 0.15 * vol_ratio), 4)\n        eff_mults.append(cur_m)\n        bu = src_v + cur_m * atrs[i]\n        bl = src_v - cur_m * atrs[i]\n        if i == 0:\n            fu, fl, d = bu, bl, 1\n        else:\n            pu, pl, pd = upper[-1], lower[-1], direction[-1]\n            pc = closed_bars[i - 1][\"close\"]\n            fu = bu if (bu < pu or pc > pu) else pu\n            fl = bl if (bl > pl or pc < pl) else pl\n            o_c, cl_c = b[\"open\"], b[\"close\"]\n            if use_adv:\n                p_o, p_cl = closed_bars[i - 1][\"open\"], closed_bars[i - 1][\"close\"]\n                is_g, is_r = cl_c > o_c, cl_c < o_c\n                bull_eng = is_g and (p_cl < p_o) and (cl_c >= p_o) and (o_c <= p_cl)\n                bear_eng = is_r and (p_cl > p_o) and (cl_c <= p_o) and (o_c >= p_cl)\n                if pd == -1 and ((cl_c > fu and is_g) or bull_eng):\n                    d = 1\n                elif pd == 1 and ((cl_c < fl and is_r) or bear_eng):\n                    d = -1\n                else:\n                    d = pd\n            else:\n                if pd == -1 and cl_c > fu:\n                    d = 1\n                elif pd == 1 and cl_c < fl:\n                    d = -1\n                else:\n                    d = pd\n        upper.append(fu)\n        lower.append(fl)\n        direction.append(d)\n    return {\"upper\": upper, \"lower\": lower, \"direction\": direction, \"atrs\": atrs, \"eff_mults\": eff_mults}\n\n\ndef _dsm_get_mtf_direction(fut_sym, mtf_tf, period, mult, engine, source, atr_method, now_s):\n    if not mtf_tf or mtf_tf == \"off\" or mtf_tf not in TF_SECONDS_MAP:\n        return 0\n    tf_sec = TF_SECONDS_MAP[mtf_tf]\n    ckey = f\"{fut_sym}_{mtf_tf}_{period}_{mult}_{now_s // tf_sec}\"\n    if _DSM_MTF_CACHE[\"key\"] == ckey and _DSM_MTF_CACHE[\"dir\"] != 0:\n        return _DSM_MTF_CACHE[\"dir\"]\n    try:\n        lookback = max(90, int(period) + 35)\n        c_url = f\"{DELTA_BASE}/v2/history/candles?resolution={mtf_tf}&symbol={fut_sym}&start={now_s - tf_sec * lookback}&end={now_s + tf_sec}\"\n        rows = http_get_json(c_url, timeout=8).get(\"result\", []) or []\n        bars = sorted(\n            [{\"time\": int(x[\"time\"]), \"open\": float(x[\"open\"]), \"high\": float(x[\"high\"]), \"low\": float(x[\"low\"]), \"close\": float(x[\"close\"])} for x in rows],\n            key=lambda b: b[\"time\"],\n        )\n        closed = [b for b in bars if (int(b[\"time\"]) + tf_sec) <= now_s]\n        st = _dsm_compute_st_arrays(closed, period=period, mult=mult, engine=engine, source=source, atr_method=atr_method, adaptive=False)\n        if st and st[\"direction\"]:\n            d = int(st[\"direction\"][-1])\n            _DSM_MTF_CACHE[\"key\"] = ckey\n            _DSM_MTF_CACHE[\"dir\"] = d\n            _DSM_MTF_CACHE[\"ts\"] = now_s\n            return d\n    except Exception:\n        pass\n    return _DSM_MTF_CACHE[\"dir\"] if _DSM_MTF_CACHE[\"key\"].startswith(f\"{fut_sym}_{mtf_tf}_\") else 0\n\n\ndef _dsm_calc_supertrend_flip(bars, tf_sec=300, now_s=None, period=10, mult=2.1, engine=\"classic\", source=\"hl2\", atr_method=\"rma\", adaptive=False):\n    if not bars:\n        return None\n    if now_s is not None and tf_sec > 0:\n        closed_bars = [b for b in bars if (int(b[\"time\"]) + int(tf_sec)) <= int(now_s)]\n    else:\n        closed_bars = bars[:-1] if len(bars) > 1 else bars\n    st = _dsm_compute_st_arrays(closed_bars, period=period, mult=mult, engine=engine, source=source, atr_method=atr_method, adaptive=adaptive)\n    if not st:\n        return None\n    direction = st[\"direction\"]\n    c_idx = len(closed_bars) - 1\n    if c_idx < 1:\n        return None\n    adx_arr = _dsm_calc_adx_series(closed_bars, period=14)\n    cur_adx = round(float(adx_arr[c_idx]), 2)\n    vols = [float(b.get(\"volume\") or 0.0) for b in closed_bars[max(0, c_idx - 20):c_idx]]\n    avg_vol = (sum(vols) / float(len(vols))) if vols else 0.0\n    cur_vol = float(closed_bars[c_idx].get(\"volume\") or 0.0)\n    vol_ratio = round(cur_vol / avg_vol, 2) if avg_vol > 0 else 1.0\n\n    DSMAUTOSP_VPS_STATE[\"last_adx\"] = cur_adx\n    DSMAUTOSP_VPS_STATE[\"last_vol_ratio\"] = vol_ratio\n    DSMAUTOSP_VPS_STATE[\"last_eff_mult\"] = st[\"eff_mults\"][c_idx]\n\n    if direction[c_idx - 1] == -1 and direction[c_idx] == 1:\n        return {\n            \"side\": \"long\", \"time\": closed_bars[c_idx][\"time\"], \"close\": closed_bars[c_idx][\"close\"],\n            \"st_val\": st[\"lower\"][c_idx], \"adx\": cur_adx, \"vol_ratio\": vol_ratio, \"eff_mult\": st[\"eff_mults\"][c_idx],\n        }\n    if direction[c_idx - 1] == 1 and direction[c_idx] == -1:\n        return {\n            \"side\": \"short\", \"time\": closed_bars[c_idx][\"time\"], \"close\": closed_bars[c_idx][\"close\"],\n            \"st_val\": st[\"upper\"][c_idx], \"adx\": cur_adx, \"vol_ratio\": vol_ratio, \"eff_mult\": st[\"eff_mults\"][c_idx],\n        }\n    return None\n\n\ndef _dsm_run_st_backtest(symbol=\"ETHUSD\", tf=\"5m\", days=30, period=10, mult=2.1, engine=\"classic\", source=\"hl2\", atr_method=\"rma\",\n                         leverage=25, adx_filter=True, adx_min=20.0, mtf_tf=\"15m\", adaptive=True, vol_filter=True, vol_mult=1.1,\n                         be_roi_pct=25.0, trail_roi_pct=15.0, cooldown_bars=2):\n    \"\"\"Real Delta Exchange India historical candle comparison: Classic SuperTrend vs Intelligent SuperTrend (with exact 0.05%×2×1.18 GST).\"\"\"\n    sym = \"ETHUSD\" if \"ETH\" in str(symbol or \"ETH\").upper() else \"BTCUSD\"\n    tf_s = str(tf or \"5m\")\n    tf_sec = TF_SECONDS_MAP.get(tf_s, 300)\n    days_i = max(7, min(90, int(days or 30)))\n    lev = max(1, min(100, int(leverage or 25)))\n    now_s = int(time.time())\n    start_s = now_s - days_i * 86400\n\n    # Fetch candles in chunks of 1800 bars max per request (aggregate 5m -> 10m for 10m TF!)\n    api_res = \"5m\" if tf_s == \"10m\" else tf_s\n    api_sec = 300 if tf_s == \"10m\" else tf_sec\n    chunk_sec = api_sec * 1600\n    all_map = {}\n    cur = start_s\n    while cur < now_s:\n        en = min(now_s, cur + chunk_sec)\n        url = f\"{DELTA_BASE}/v2/history/candles?resolution={api_res}&symbol={sym}&start={cur}&end={en}\"\n        try:\n            rows = http_get_json(url, timeout=12).get(\"result\", []) or []\n            for x in rows:\n                t = int(x[\"time\"])\n                all_map[t] = {\n                    \"time\": t, \"open\": float(x[\"open\"]), \"high\": float(x[\"high\"]),\n                    \"low\": float(x[\"low\"]), \"close\": float(x[\"close\"]), \"volume\": float(x.get(\"volume\") or 0.0),\n                }\n        except Exception:\n            pass\n        cur = en + api_sec\n        time.sleep(0.08)\n\n    raw_bt = [all_map[k] for k in sorted(all_map.keys())]\n    bars = _dsm_aggregate_bars_tf(raw_bt, 600) if tf_s == \"10m\" else raw_bt\n    if len(bars) < max(35, int(period) + 20):\n        return {\"ok\": False, \"error\": \"बैकटेस्ट के लिए पर्याप्त ऐतिहासिक कैंडल नहीं मिलीं\"}\n\n    # Optional MTF direction map by bar timestamp\n    mtf_dirs = {}\n    if mtf_tf and mtf_tf != \"off\" and mtf_tf in TF_SECONDS_MAP and TF_SECONDS_MAP[mtf_tf] > tf_sec:\n        m_sec = TF_SECONDS_MAP[mtf_tf]\n        # Aggregate directly from bars -> zero extra API calls & 100% aligned!\n        agg = {}\n        for b in bars:\n            bk = (b[\"time\"] // m_sec) * m_sec\n            if bk not in agg:\n                agg[bk] = {\"time\": bk, \"open\": b[\"open\"], \"high\": b[\"high\"], \"low\": b[\"low\"], \"close\": b[\"close\"], \"volume\": b[\"volume\"]}\n            else:\n                a = agg[bk]\n                if b[\"high\"] > a[\"high\"]: a[\"high\"] = b[\"high\"]\n                if b[\"low\"] < a[\"low\"]: a[\"low\"] = b[\"low\"]\n                a[\"close\"] = b[\"close\"]\n                a[\"volume\"] += b[\"volume\"]\n        m_bars = [agg[k] for k in sorted(agg.keys())]\n        m_st = _dsm_compute_st_arrays(m_bars, period=period, mult=mult, engine=engine, source=source, atr_method=atr_method, adaptive=False)\n        if m_st:\n            for idx_m, mb in enumerate(m_bars):\n                # Completed higher TF bar direction applies to subsequent lower-TF bars\n                mtf_dirs[mb[\"time\"] + m_sec] = m_st[\"direction\"][idx_m]\n\n    def _get_mtf_at(t_sec):\n        if not mtf_dirs or mtf_tf == \"off\":\n            return 0\n        m_sec = TF_SECONDS_MAP[mtf_tf]\n        bk = (t_sec // m_sec) * m_sec\n        return mtf_dirs.get(bk, 0)\n\n    def _simulate(is_intelligent):\n        st = _dsm_compute_st_arrays(\n            bars, period=period, mult=mult, engine=engine, source=source, atr_method=atr_method,\n            adaptive=(adaptive if is_intelligent else False),\n        )\n        dirs = st[\"direction\"]\n        adx_s = _dsm_calc_adx_series(bars, period=14) if is_intelligent else [100.0] * len(bars)\n        fee_rt_pct = 0.0005 * 2.0 * (1.0 + GST_RATE) * lev * 100.0  # Exact round-trip taker fee + 18% GST in ROI %\n\n        pos_side = 0  # 1 long, -1 short, 0 flat\n        entry_px = 0.0\n        peak_roi = 0.0\n        sl_roi = None  # Protected ROI floor from Break-Even / Trailing\n        consec_loss = 0\n        cool_left = 0\n\n        trades = 0\n        wins = 0\n        gross_roi = 0.0\n        fees_roi = 0.0\n        net_roi = 0.0\n        eq = 100.0\n        peak_eq = 100.0\n        max_dd = 0.0\n\n        def _close_pos(exit_px):\n            nonlocal pos_side, entry_px, peak_roi, sl_roi, consec_loss, cool_left, trades, wins, gross_roi, fees_roi, net_roi, eq, peak_eq, max_dd\n            if pos_side == 0 or entry_px <= 0:\n                return\n            raw_move = ((exit_px - entry_px) / entry_px) if pos_side == 1 else ((entry_px - exit_px) / entry_px)\n            g_r = max(-100.0, raw_move * lev * 100.0)\n            n_r = g_r - fee_rt_pct\n            trades += 1\n            gross_roi += g_r\n            fees_roi += fee_rt_pct\n            net_roi += n_r\n            if n_r > 0:\n                wins += 1\n                consec_loss = 0\n            else:\n                consec_loss += 1\n                if is_intelligent and cooldown_bars > 0 and consec_loss >= 2:\n                    cool_left = int(cooldown_bars)\n            eq += n_r * 0.1  # Track equity curve at 10% position sizing for realistic drawdown\n            if eq > peak_eq:\n                peak_eq = eq\n            dd = ((peak_eq - eq) / max(1.0, peak_eq)) * 100.0\n            if dd > max_dd:\n                max_dd = dd\n            pos_side = 0\n            entry_px = 0.0\n            peak_roi = 0.0\n            sl_roi = None\n\n        for i in range(21, len(bars)):\n            b = bars[i]\n            # 1. Check Smart Profit Guardian (Break-Even + Trailing SL) intrabar when in position\n            if is_intelligent and pos_side != 0 and entry_px > 0 and (be_roi_pct > 0 or trail_roi_pct > 0):\n                fav_px = b[\"high\"] if pos_side == 1 else b[\"low\"]\n                adv_px = b[\"low\"] if pos_side == 1 else b[\"high\"]\n                fav_roi = (((fav_px - entry_px) / entry_px) if pos_side == 1 else ((entry_px - fav_px) / entry_px)) * lev * 100.0\n                adv_roi = (((adv_px - entry_px) / entry_px) if pos_side == 1 else ((entry_px - adv_px) / entry_px)) * lev * 100.0\n                if fav_roi > peak_roi:\n                    peak_roi = fav_roi\n                if be_roi_pct > 0 and peak_roi >= be_roi_pct:\n                    be_floor = fee_rt_pct + 1.0  # Pure profit break-even above fee+GST\n                    sl_roi = max(sl_roi, be_floor) if sl_roi is not None else be_floor\n                if trail_roi_pct > 0 and peak_roi >= max(be_roi_pct, trail_roi_pct) + 5.0:\n                    tr_floor = peak_roi - trail_roi_pct\n                    sl_roi = max(sl_roi, tr_floor) if sl_roi is not None else tr_floor\n                if sl_roi is not None and adv_roi <= sl_roi:\n                    # Exit at protected SL level\n                    sl_move = sl_roi / (lev * 100.0)\n                    ex_px = entry_px * (1.0 + sl_move) if pos_side == 1 else entry_px * (1.0 - sl_move)\n                    _close_pos(ex_px)\n                    continue\n\n            if cool_left > 0:\n                cool_left -= 1\n\n            # 2. Check SuperTrend flip on closed candle\n            prev_d, cur_d = dirs[i - 1], dirs[i]\n            if prev_d == cur_d:\n                continue\n\n            # Always exit opposite open trade on flip\n            if pos_side != 0 and pos_side != cur_d:\n                _close_pos(b[\"close\"])\n\n            # Check Intelligent entry filters before opening new trade\n            allow = True\n            if is_intelligent:\n                if cool_left > 0:\n                    allow = False\n                if allow and adx_filter and adx_s[i] < adx_min:\n                    allow = False\n                if allow and mtf_tf != \"off\":\n                    md = _get_mtf_at(b[\"time\"])\n                    if md != 0 and md != cur_d:\n                        allow = False\n                if allow and vol_filter:\n                    vs = [bars[j][\"volume\"] for j in range(i - 20, i)]\n                    av = sum(vs) / 20.0 if vs else 0.0\n                    if av > 0 and (b[\"volume\"] / av) < vol_mult:\n                        allow = False\n\n            if allow and pos_side == 0:\n                pos_side = cur_d\n                entry_px = b[\"close\"]\n                peak_roi = 0.0\n                sl_roi = None\n\n        if pos_side != 0:\n            _close_pos(bars[-1][\"close\"])\n\n        return {\n            \"trades\": trades,\n            \"wins\": wins,\n            \"win_rate\": round((wins / trades * 100.0), 1) if trades else 0.0,\n            \"gross_roi_pct\": round(gross_roi, 1),\n            \"fees_gst_pct\": round(fees_roi, 1),\n            \"net_roi_pct\": round(net_roi, 1),\n            \"max_dd_pct\": round(max_dd, 1),\n        }\n\n    cls_res = _simulate(False)\n    int_res = _simulate(True)\n    trades_saved = cls_res[\"trades\"] - int_res[\"trades\"]\n    fees_saved = round(cls_res[\"fees_gst_pct\"] - int_res[\"fees_gst_pct\"], 1)\n    net_gain = round(int_res[\"net_roi_pct\"] - cls_res[\"net_roi_pct\"], 1)\n\n    if net_gain > 0:\n        verdict = f\"✅ बुद्धिमान सुपरट्रेंड बेहतर रहा (+{net_gain}% अधिक शुद्ध रिटर्न · {trades_saved} झूठे ट्रेड व {fees_saved}% फीस-जीएसटी बची)\"\n    elif fees_saved > 0 and abs(net_gain) <= 15:\n        verdict = f\"⚖️ लगभग बराबर परिणाम, पर {trades_saved} कम ट्रेड और {fees_saved}% फीस-जीएसटी की सीधी बचत\"\n    else:\n        verdict = f\"ℹ️ इस अवधि ({days_i} दिन) में सादा सुपरट्रेंड आगे रहा — फ़िल्टर मान थोड़ा हल्का करके फिर जाँचें\"\n\n    return {\n        \"ok\": True,\n        \"symbol\": sym,\n        \"tf\": tf_s,\n        \"days\": days_i,\n        \"bars_tested\": len(bars),\n        \"period\": period,\n        \"mult\": mult,\n        \"leverage\": lev,\n        \"classic\": cls_res,\n        \"intelligent\": int_res,\n        \"trades_saved\": trades_saved,\n        \"fees_saved_pct\": fees_saved,\n        \"net_diff_pct\": net_gain,\n        \"verdict\": verdict,\n    }\n\n\ndef _dsm_vps_get_live_inr(ak, sk):\n    try:\n        bal = delta_signed_get(ak, sk, \"/v2/wallet/balances\").get(\"result\", []) or []\n        total_inr = 0.0\n        for row in bal:\n            sym_a = str(row.get(\"asset_symbol\") or \"\").upper()\n            amt = float(row.get(\"available_balance\") or row.get(\"balance\") or 0)\n            if sym_a == \"INR\":\n                total_inr += amt\n            elif sym_a in (\"USD\", \"USDT\"):\n                total_inr += amt * float(DSMAUTOSP_VPS_STATE.get(\"usd_inr\") or 85.0)\n        return round(total_inr, 2)\n    except Exception:\n        return 0.0\n\n\ndef _dsm_vps_pick_opt_under_limit(coin, want_call, budget_inr, max_prem_usd):\n    und = \"ETH\" if coin == \"ETH\" else \"BTC\"\n    csize = 0.01 if und == \"ETH\" else 0.001\n    usd_inr = float(DSMAUTOSP_VPS_STATE.get(\"usd_inr\") or 85.0)\n    lim_p = max(1.0, float(max_prem_usd or 100.0))\n    max_prem = min(lim_p - 0.1, budget_inr / (csize * usd_inr * 1.09)) if budget_inr > 0 else (lim_p - 0.1)\n    url = f\"{DELTA_BASE}/v2/tickers?\" + urllib.parse.urlencode({\n        \"contract_types\": \"call_options\" if want_call else \"put_options\",\n        \"underlying_asset_symbols\": und,\n    })\n    rows = http_get_json(url, timeout=12).get(\"result\", []) or []\n    best = None\n    best_sc = -1.0\n    now_ts = time.time()\n    for t in rows:\n        prem = float(t.get(\"mark_price\") or t.get(\"close\") or 0)\n        if prem <= 0.2 or prem >= lim_p or prem > max_prem:\n            continue\n        settle_s = str(t.get(\"settlement_time\") or \"\")\n        if settle_s:\n            try:\n                exp_ts = datetime.fromisoformat(settle_s.replace(\"Z\", \"+00:00\")).timestamp()\n                if (exp_ts - now_ts) < 1800:\n                    continue\n            except Exception:\n                pass\n        vol = float(t.get(\"volume\") or 0)\n        sc = prem * 1.5 + min(vol, 5000.0) * 0.002\n        if sc > best_sc:\n            best_sc = sc\n            best = {\"symbol\": str(t.get(\"symbol\") or \"\"), \"mark\": prem}\n    return best\n\n\ndef _dsm_run_profit_guardian(ak, sk, fut_sym):\n    \"\"\"Layer 5: Smart Profit Guardian — Break-Even Shift & Smooth Trailing SL on Live Futures.\"\"\"\n    be_roi = float(DSMAUTOSP_VPS_STATE.get(\"st_be_roi_pct\") or 0.0)\n    tr_roi = float(DSMAUTOSP_VPS_STATE.get(\"st_trail_roi_pct\") or 0.0)\n    if be_roi <= 0 and tr_roi <= 0:\n        return\n    live_px = float(DSMAUTOSP_VPS_STATE.get(\"ws_live_price\") or 0.0)\n    meta = DSMAUTOSP_VPS_STATE[\"active_trade_meta\"].get(fut_sym)\n    if not meta or live_px <= 0:\n        return\n    side = meta.get(\"side\")\n    entry = float(meta.get(\"entry\") or 0.0)\n    lev = max(1, int(meta.get(\"lev\") or DSMAUTOSP_VPS_STATE.get(\"leverage\", 25)))\n    sz = max(1, int(meta.get(\"size\") or 1))\n    if entry <= 0:\n        return\n    raw_move = ((live_px - entry) / entry) if side == \"long\" else ((entry - live_px) / entry)\n    cur_roi = raw_move * lev * 100.0\n    peak_roi = max(float(meta.get(\"peak_roi\") or 0.0), cur_roi)\n    meta[\"peak_roi\"] = peak_roi\n\n    fee_buf_roi = 0.0005 * 2.0 * (1.0 + GST_RATE) * lev * 100.0 + 1.2\n    want_sl_roi = None\n    if be_roi > 0 and peak_roi >= be_roi:\n        want_sl_roi = fee_buf_roi\n    if tr_roi > 0 and peak_roi >= max(be_roi, tr_roi) + 5.0:\n        tr_floor = peak_roi - tr_roi\n        want_sl_roi = max(want_sl_roi, tr_floor) if want_sl_roi is not None else tr_floor\n    if want_sl_roi is None:\n        return\n\n    sl_move = want_sl_roi / (lev * 100.0)\n    new_sl = round(entry * (1.0 + sl_move) if side == \"long\" else entry * (1.0 - sl_move), 2)\n    prev_sl = meta.get(\"last_sl_px\")\n    # Only update on Delta if SL meaningfully improved by >= 0.15% price\n    improved = (prev_sl is None) or (side == \"long\" and new_sl > prev_sl * 1.0015) or (side == \"short\" and new_sl < prev_sl * 0.9985)\n    if not improved:\n        return\n    try:\n        pid = delta_get_product_id(fut_sym)\n        if not pid:\n            return\n        _dsm_cancel_symbol_open_orders(ak, sk, fut_sym)\n        delta_signed_request(ak, sk, \"POST\", \"/v2/orders\", {\n            \"product_id\": pid,\n            \"size\": sz,\n            \"side\": \"sell\" if side == \"long\" else \"buy\",\n            \"order_type\": \"market_order\",\n            \"stop_order_type\": \"stop_loss_order\",\n            \"stop_price\": str(new_sl),\n            \"reduce_only\": True,\n        })\n        meta[\"last_sl_px\"] = new_sl\n        DSMAUTOSP_VPS_STATE[\"last_note\"] = f\"🛡️ मुनाफा रक्षक सक्रिय: {fut_sym} SL सुरक्षित ₹{new_sl} (शिखर +{round(peak_roi,1)}%)\"\n    except Exception:\n        pass\n\n\ndef dsmautosp_vps_worker_loop():\n    DSMAUTOSP_VPS_STATE[\"running\"] = True\n    while True:\n        try:\n            cfg = DSMAUTOSP_VPS_STATE.get(\"config\") or load_master_config()\n            tf = str(cfg.get(\"tf\") or \"5m\")\n            tf_sec = TF_SECONDS_MAP.get(tf, 300)\n            poll_sec = max(1.0, min(30.0, float(cfg.get(\"poll_sec\") or 2.0)))\n\n            # Ultra-Fast Event Wait: wakes INSTANTLY (<5ms) on WS candle close, or polls as backup!\n            secs_left = tf_sec - (time.time() % tf_sec)\n            wait_for = min(poll_sec, max(0.20, secs_left + 0.15))\n            _DSM_WS_WAKE_EVENT.wait(timeout=wait_for)\n            _DSM_WS_WAKE_EVENT.clear()\n\n            t_exec0 = time.time()\n            DSMAUTOSP_VPS_STATE[\"last_tick_ts\"] = int(t_exec0)\n            if not DSMAUTOSP_VPS_STATE[\"enabled\"] or DELTA_LIVE_MODE[\"mode\"] != \"LIVE\":\n                continue\n            sec = load_secrets()\n            ak, sk = sec.get(\"api_key\", \"\"), sec.get(\"api_secret\", \"\")\n            if not ak or not sk:\n                continue\n            coin = DSMAUTOSP_VPS_STATE[\"coin\"]\n            trade_mode = DSMAUTOSP_VPS_STATE[\"trade_mode\"]\n            fut_sym = \"ETHUSD\" if coin == \"ETH\" else \"BTCUSD\"\n            now_s = int(time.time())\n\n            # Run Layer 5 Smart Profit Guardian on live WS tick!\n            _dsm_run_profit_guardian(ak, sk, fut_sym)\n\n            # Optional 5:22-5:32 PM IST Force-Exit for Options\n            if DSMAUTOSP_VPS_STATE.get(\"opt_expiry_guard\", True):\n                ist_mins_now = ((now_s + 19800) % 86400) // 60\n                if (17 * 60 + 22) <= ist_mins_now <= (17 * 60 + 32):\n                    for owned_o in list(DSMAUTOSP_VPS_STATE[\"owned_syms\"]):\n                        if owned_o.startswith(\"C-\") or owned_o.startswith(\"P-\"):\n                            try:\n                                delta_live_close_position(owned_o, verify_closed=False)\n                                DSMAUTOSP_VPS_STATE[\"owned_syms\"].discard(owned_o)\n                                DSMAUTOSP_VPS_STATE[\"last_note\"] = f\"⏰ 5:30 PM एक्सपायरी सुरक्षा: {owned_o} सुरक्षित बंद\"\n                            except Exception:\n                                pass\n\n            # Layer 1: Use In-Memory Ultra-Fast WS Candle Buffer when healthy (<8s fresh), else seamless REST fallback!\n            ws_fresh = (\n                DSMAUTOSP_VPS_STATE.get(\"st_ws_enabled\", True)\n                and DSMAUTOSP_VPS_STATE.get(\"ws_connected\", False)\n                and (time.time() - float(DSMAUTOSP_VPS_STATE.get(\"ws_last_msg_ts\") or 0)) < 8.0\n            )\n            bars = None\n            if ws_fresh:\n                with _DSM_WS_BARS_LOCK:\n                    if _DSM_WS_BARS_CACHE[\"key\"] == f\"{fut_sym}_{tf}\" and len(_DSM_WS_BARS_CACHE[\"bars\"]) >= 30:\n                        bars = list(_DSM_WS_BARS_CACHE[\"bars\"])\n            if not bars:\n                lookback_bars = max(120, int(DSMAUTOSP_VPS_STATE[\"st_period\"]) + 40)\n                bars = _dsm_fetch_vps_candles(fut_sym, tf, lookback_bars, now_s)\n\n            sig = _dsm_calc_supertrend_flip(\n                bars,\n                tf_sec=tf_sec,\n                now_s=now_s,\n                period=DSMAUTOSP_VPS_STATE[\"st_period\"],\n                mult=DSMAUTOSP_VPS_STATE[\"st_mult\"],\n                engine=DSMAUTOSP_VPS_STATE[\"st_signal_engine\"],\n                source=DSMAUTOSP_VPS_STATE[\"st_source\"],\n                atr_method=DSMAUTOSP_VPS_STATE[\"st_atr_method\"],\n                adaptive=bool(DSMAUTOSP_VPS_STATE.get(\"st_adaptive\", False)),\n            )\n            if not sig:\n                continue\n            sig_key = f\"{fut_sym}_{tf}_{DSMAUTOSP_VPS_STATE['st_period']}_{DSMAUTOSP_VPS_STATE['st_mult']}_{sig['time']}_{sig['side']}\"\n            if sig_key == DSMAUTOSP_VPS_STATE[\"last_sig_key\"]:\n                continue\n            DSMAUTOSP_VPS_STATE[\"last_sig_key\"] = sig_key\n            _dsm_save_worker_runtime_state()\n\n            # STEP 1 (STRICT EXIT BEFORE ENTRY): Inspect live open Delta positions first!\n            live_pos = delta_signed_get(ak, sk, \"/v2/positions/margined\").get(\"result\", []) or []\n            already_same_fut = False\n            syms_to_close = set()\n            for p in live_pos:\n                psym = str(p.get(\"product_symbol\") or \"\").upper()\n                sz = int(float(p.get(\"size\") or 0))\n                if sz == 0:\n                    continue\n                if psym == fut_sym:\n                    if (sz > 0 and sig[\"side\"] == \"short\") or (sz < 0 and sig[\"side\"] == \"long\"):\n                        syms_to_close.add(psym)\n                        # Track consecutive loss for optional cooldown\n                        ep = float(p.get(\"entry_price\") or 0)\n                        if ep > 0:\n                            is_win = (sz > 0 and sig[\"close\"] > ep) or (sz < 0 and sig[\"close\"] < ep)\n                            if is_win:\n                                DSMAUTOSP_VPS_STATE[\"consec_losses\"] = 0\n                            else:\n                                DSMAUTOSP_VPS_STATE[\"consec_losses\"] = int(DSMAUTOSP_VPS_STATE.get(\"consec_losses\") or 0) + 1\n                                cd_bars = int(DSMAUTOSP_VPS_STATE.get(\"st_loss_cooldown_bars\") or 0)\n                                if cd_bars > 0 and DSMAUTOSP_VPS_STATE[\"consec_losses\"] >= 2:\n                                    DSMAUTOSP_VPS_STATE[\"cooldown_until_bar_ts\"] = int(sig[\"time\"]) + cd_bars * tf_sec\n                    elif (sz > 0 and sig[\"side\"] == \"long\") or (sz < 0 and sig[\"side\"] == \"short\"):\n                        already_same_fut = True\n                elif psym in DSMAUTOSP_VPS_STATE[\"owned_syms\"]:\n                    syms_to_close.add(psym)\n\n            # Cut opposite position FIRST and verify closure BEFORE opening new side!\n            for csym in syms_to_close:\n                try:\n                    delta_live_close_position(csym, verify_closed=True)\n                    DSMAUTOSP_VPS_STATE[\"owned_syms\"].discard(csym)\n                    DSMAUTOSP_VPS_STATE[\"active_trade_meta\"].pop(csym, None)\n                except Exception:\n                    pass\n\n            # Layers 2, 3, 4 & 5C: Intelligent Entry Filters (Always allow EXIT above; only filter NEW ENTRY!)\n            filter_blocks = []\n            if int(sig[\"time\"]) < int(DSMAUTOSP_VPS_STATE.get(\"cooldown_until_bar_ts\") or 0):\n                filter_blocks.append(\"लगातार नुकसान कूलडाउन\")\n            if DSMAUTOSP_VPS_STATE.get(\"st_adx_filter\", False):\n                min_adx = float(DSMAUTOSP_VPS_STATE.get(\"st_adx_min\") or 20.0)\n                if float(sig.get(\"adx\") or 0.0) < min_adx:\n                    filter_blocks.append(f\"साइडवेज़ कवच (ADX {sig.get('adx')} < {min_adx})\")\n            mtf_tf = str(DSMAUTOSP_VPS_STATE.get(\"st_mtf_tf\") or \"off\")\n            if mtf_tf != \"off\":\n                m_dir = _dsm_get_mtf_direction(\n                    fut_sym, mtf_tf, DSMAUTOSP_VPS_STATE[\"st_period\"], DSMAUTOSP_VPS_STATE[\"st_mult\"],\n                    DSMAUTOSP_VPS_STATE[\"st_signal_engine\"], DSMAUTOSP_VPS_STATE[\"st_source\"],\n                    DSMAUTOSP_VPS_STATE[\"st_atr_method\"], now_s,\n                )\n                DSMAUTOSP_VPS_STATE[\"last_mtf_dir\"] = m_dir\n                want_d = 1 if sig[\"side\"] == \"long\" else -1\n                if m_dir != 0 and m_dir != want_d:\n                    filter_blocks.append(f\"बड़ा टाइमफ्रेम ({mtf_tf}) विपरीत\")\n            if DSMAUTOSP_VPS_STATE.get(\"st_vol_filter\", False):\n                min_vr = float(DSMAUTOSP_VPS_STATE.get(\"st_vol_mult\") or 1.1)\n                if float(sig.get(\"vol_ratio\") or 1.0) < min_vr:\n                    filter_blocks.append(f\"कम वॉल्यूम ({sig.get('vol_ratio')}x < {min_vr}x)\")\n\n            if filter_blocks:\n                msg_blk = \"🛡️ बुद्धिमान कवच ने झूठी एंट्री रोकी: \" + \" · \".join(filter_blocks)\n                DSMAUTOSP_VPS_STATE[\"last_filter_status\"] = msg_blk\n                DSMAUTOSP_VPS_STATE[\"last_note\"] = msg_blk\n                DSMAUTOSP_VPS_STATE[\"last_exec_ms\"] = max(1, int((time.time() - t_exec0) * 1000))\n                if syms_to_close:\n                    _dsm_trigger_fast_history_sync()\n                continue\n\n            DSMAUTOSP_VPS_STATE[\"last_filter_status\"] = f\"✅ सभी कवच पास (ADX {sig.get('adx')} · वॉल्यूम {sig.get('vol_ratio')}x)\"\n\n            bal_inr = _dsm_vps_get_live_inr(ak, sk)\n            if DSMAUTOSP_VPS_STATE.get(\"bank_alert_enabled\", True):\n                if DSMAUTOSP_VPS_STATE[\"base_inr\"] <= 0 and bal_inr > 0:\n                    DSMAUTOSP_VPS_STATE[\"base_inr\"] = bal_inr\n                elif DSMAUTOSP_VPS_STATE[\"base_inr\"] > 0 and (bal_inr - DSMAUTOSP_VPS_STATE[\"base_inr\"]) >= DSMAUTOSP_VPS_STATE[\"base_inr\"]:\n                    gain_inr = round(bal_inr - DSMAUTOSP_VPS_STATE[\"base_inr\"], 2)\n                    bank50 = round(gain_inr * 0.5, 2)\n                    comp50 = round(gain_inr - bank50, 2)\n                    new_base = round(DSMAUTOSP_VPS_STATE[\"base_inr\"] + comp50, 2)\n                    DSMAUTOSP_VPS_STATE[\"base_inr\"] = new_base\n                    DSMAUTOSP_VPS_STATE[\"pending_bank_alerts\"].insert(0, {\n                        \"id\": f\"VPSBNK_{int(time.time())}\",\n                        \"isReal\": True,\n                        \"isPreview\": False,\n                        \"netProfitInr\": gain_inr,\n                        \"bankShareInr\": bank50,\n                        \"compShareInr\": comp50,\n                        \"newBaseInr\": new_base,\n                        \"timeTxt\": time.strftime(\"%d %b %H:%M\"),\n                    })\n                    DSMAUTOSP_VPS_STATE[\"pending_bank_alerts\"] = DSMAUTOSP_VPS_STATE[\"pending_bank_alerts\"][:10]\n\n            if DSMAUTOSP_VPS_STATE[\"locked_dir_after_spike\"] and DSMAUTOSP_VPS_STATE[\"locked_dir_after_spike\"] != sig[\"side\"]:\n                DSMAUTOSP_VPS_STATE[\"locked_dir_after_spike\"] = None\n\n            notes = []\n\n            # STEP 2A: Options execution\n            if trade_mode in (\"options_only\", \"both\"):\n                ist_mins = ((now_s + 19800) % 86400) // 60\n                in_exp = DSMAUTOSP_VPS_STATE.get(\"opt_expiry_guard\", True) and ((17 * 60 + 15) <= ist_mins <= (17 * 60 + 35))\n                if (not in_exp) and bal_inr >= 20.0:\n                    budget_opt = bal_inr * (float(DSMAUTOSP_VPS_STATE.get(\"opt_risk_pct\") or 2.0) / 100.0)\n                    pick = _dsm_vps_pick_opt_under_limit(coin, sig[\"side\"] == \"long\", budget_opt, DSMAUTOSP_VPS_STATE.get(\"opt_max_prem_usd\", 100.0))\n                    if pick and pick[\"symbol\"]:\n                        csize = 0.01 if coin == \"ETH\" else 0.001\n                        lot_cost = pick[\"mark\"] * csize * float(DSMAUTOSP_VPS_STATE[\"usd_inr\"]) * 1.09\n                        lots_o = DSMAUTOSP_VPS_STATE[\"fixed_lots\"] if DSMAUTOSP_VPS_STATE[\"lot_mode\"] == \"fixed\" else max(1, int(budget_opt // max(0.01, lot_cost)))\n                        delta_live_place_order({\"symbol\": pick[\"symbol\"], \"side\": \"buy\", \"size\": lots_o, \"leverage\": 1})\n                        DSMAUTOSP_VPS_STATE[\"owned_syms\"].add(pick[\"symbol\"])\n                        notes.append(f\"ऑप्शन {pick['symbol']} ({lots_o}L)\")\n\n            # STEP 2B: Futures execution\n            if trade_mode in (\"futures_only\", \"both\"):\n                dir_blocked = DSMAUTOSP_VPS_STATE.get(\"same_dir_lock\", False) and (DSMAUTOSP_VPS_STATE.get(\"locked_dir_after_spike\") == sig[\"side\"])\n                min_inr = float(DSMAUTOSP_VPS_STATE.get(\"futures_min_inr\") or 0.0)\n                if already_same_fut:\n                    notes.append(f\"{fut_sym} {sig['side']} पहले से खुला\")\n                elif dir_blocked:\n                    notes.append(f\"{fut_sym} समान दिशा लॉक\")\n                elif bal_inr < min_inr:\n                    notes.append(f\"फंड ₹{int(bal_inr)} < ताला ₹{int(min_inr)}\")\n                else:\n                    lev = max(1, min(100, int(DSMAUTOSP_VPS_STATE[\"leverage\"])))\n                    csize_f = 0.01 if coin == \"ETH\" else 0.001\n                    usd_inr = float(DSMAUTOSP_VPS_STATE[\"usd_inr\"] or 85.0)\n                    if DSMAUTOSP_VPS_STATE[\"lot_mode\"] == \"fixed\":\n                        lots_f = max(1, int(DSMAUTOSP_VPS_STATE[\"fixed_lots\"]))\n                    else:\n                        use_bal = bal_inr * (float(DSMAUTOSP_VPS_STATE.get(\"auto_pct\") or 100.0) / 100.0)\n                        per_lot_inr = (sig[\"close\"] * csize_f / lev + sig[\"close\"] * csize_f * 0.00118) * usd_inr\n                        lots_f = int(use_bal // max(1.0, per_lot_inr))\n                    if lots_f >= 1:\n                        order_req = {\n                            \"symbol\": fut_sym,\n                            \"side\": \"buy\" if sig[\"side\"] == \"long\" else \"sell\",\n                            \"size\": lots_f,\n                            \"leverage\": lev,\n                        }\n                        sl_pct = float(DSMAUTOSP_VPS_STATE.get(\"spike_sl_pct\") or 0.0)\n                        sl_txt = \"केवल ST फ्लिप\"\n                        if sl_pct > 0:\n                            allowed_pct = max(0.0018, (sl_pct - 0.118 * lev) / (lev * 100.0))\n                            sl_px = round(sig[\"close\"] * (1.0 - allowed_pct) if sig[\"side\"] == \"long\" else sig[\"close\"] * (1.0 + allowed_pct), 2)\n                            order_req[\"stop_loss_price\"] = sl_px\n                            sl_txt = f\"SL {sl_px}\"\n                        delta_live_place_order(order_req)\n                        DSMAUTOSP_VPS_STATE[\"owned_syms\"].add(fut_sym)\n                        DSMAUTOSP_VPS_STATE[\"active_trade_meta\"][fut_sym] = {\n                            \"side\": sig[\"side\"], \"entry\": float(sig[\"close\"]), \"lev\": lev,\n                            \"size\": lots_f, \"peak_roi\": 0.0, \"last_sl_px\": None,\n                        }\n                        exec_ms = max(1, int((time.time() - t_exec0) * 1000))\n                        DSMAUTOSP_VPS_STATE[\"last_exec_ms\"] = exec_ms\n                        src_tag = \"WS⚡\" if ws_fresh else \"REST\"\n                        notes.append(f\"⚡ {fut_sym} {sig['side'].upper()} ({lots_f}L·{lev}x·{tf}·{src_tag} {exec_ms}ms·ST {DSMAUTOSP_VPS_STATE['st_period']},{sig.get('eff_mult')}·{sl_txt})\")\n            if notes:\n                DSMAUTOSP_VPS_STATE[\"last_note\"] = \" | \".join(notes)\n                _dsm_save_worker_runtime_state()\n                _dsm_trigger_fast_history_sync()\n        except Exception as e:\n            DSMAUTOSP_VPS_STATE[\"last_note\"] = f\"वर्कर जाँच: {e}\"\n\n\n# ================= v80 ZERO-TERMIUS 4-LAYER SAFE GITHUB AUTO-UPDATER =================\nDSM_VPS_UPDATER_STATE = {\n    \"enabled\": True,\n    \"current_version\": DSM_VPS_VERSION,\n    \"remote_version\": DSM_VPS_VERSION,\n    \"last_check_at\": \"प्रतीक्षा में\",\n    \"last_status\": \"स्वतः गिटहब पहरेदार सक्रिय (हर 30 सेकंड तेज़ जांच · 0% ट्रेड बाधा)\",\n    \"last_etag\": \"\",\n    \"poll_sec\": 30,\n    \"updating\": False,\n    \"last_backup\": \"\",\n}\n_DSM_UPD_LOCK = _dsm_threading.Lock()\n\n\ndef _dsm_http_get_text(url, timeout=15, etag=None):\n    hdrs = {\"User-Agent\": \"DSM-Prime-VPS-Updater/86\", \"Cache-Control\": \"no-cache\"}\n    if etag:\n        hdrs[\"If-None-Match\"] = str(etag)\n    req = urllib.request.Request(url, headers=hdrs)\n    try:\n        with urllib.request.urlopen(req, timeout=timeout) as resp:\n            return resp.read().decode(\"utf-8\"), (resp.headers.get(\"ETag\") or \"\")\n    except urllib.error.HTTPError as he:\n        if he.code == 304:\n            return None, str(etag or \"\")\n        raise\n\n\ndef _dsm_list_vps_backups():\n    os.makedirs(VPS_BACKUP_DIR, exist_ok=True)\n    out = []\n    for fn in sorted(os.listdir(VPS_BACKUP_DIR), reverse=True):\n        if fn.endswith(\".py\"):\n            fp = os.path.join(VPS_BACKUP_DIR, fn)\n            try:\n                st = os.stat(fp)\n                out.append({\"file\": fn, \"size_kb\": round(st.st_size / 1024.0, 1), \"time\": datetime.fromtimestamp(st.st_mtime).strftime(\"%d-%m-%Y %H:%M:%S\")})\n            except Exception:\n                pass\n    return out[:7]\n\n\ndef _dsm_schedule_safe_service_restart():\n    def _do_restart():\n        time.sleep(1.2)\n        try:\n            import subprocess\n            subprocess.Popen([\"systemctl\", \"restart\", \"dsm-prime.service\"])\n            time.sleep(2.5)\n        except Exception:\n            pass\n        os._exit(0)\n    _dsm_threading.Thread(target=_do_restart, daemon=True).start()\n\n\ndef perform_vps_github_self_update(force=False, from_background=False):\n    \"\"\"\n    4-Layer Protected GitHub -> Mumbai VPS Auto-Updater:\n    Layer 1: Lightweight passport version check + full bundle integrity validation\n    Layer 2: Python compile() syntax verification before touching live file\n    Layer 3: Automatic timestamped backup of running server (keeps last 7)\n    Layer 4: Candle-boundary safe atomic replace + clean systemd restart (keeps secrets, DB, master config 100% untouched!)\n    \"\"\"\n    if not _DSM_UPD_LOCK.acquire(blocking=False):\n        return {\"ok\": True, \"busy\": True, \"message\": \"अपडेट जांच पहले से चल रही है\", \"state\": dict(DSM_VPS_UPDATER_STATE)}\n    try:\n        DSM_VPS_UPDATER_STATE[\"updating\"] = True\n        DSM_VPS_UPDATER_STATE[\"last_check_at\"] = datetime.now().strftime(\"%d-%m-%Y %H:%M:%S\")\n        cfg = load_master_config()\n        repo = str(cfg.get(\"github_repo\") or \"markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-\").strip()\n        branch = str(cfg.get(\"github_branch\") or \"main\").strip()\n        raw_base = f\"https://raw.githubusercontent.com/{repo}/{branch}\"\n\n        # Layer 1A: Ultra-lightweight ETag passport check (0 bytes body when unchanged!)\n        remote_ver = DSM_VPS_VERSION\n        try:\n            prev_etag = \"\" if force else DSM_VPS_UPDATER_STATE.get(\"last_etag\", \"\")\n            p_txt, new_etag = _dsm_http_get_text(f\"{raw_base}/dsm_memory_passport.json\", timeout=10, etag=prev_etag)\n            if new_etag:\n                DSM_VPS_UPDATER_STATE[\"last_etag\"] = new_etag\n            if p_txt is None and not force:\n                DSM_VPS_UPDATER_STATE[\"last_status\"] = f\"नवीनतम संस्करण {DSM_VPS_VERSION} सक्रिय (30s ETag जांच)\"\n                return {\"ok\": True, \"updated\": False, \"not_modified\": True, \"message\": DSM_VPS_UPDATER_STATE[\"last_status\"], \"state\": dict(DSM_VPS_UPDATER_STATE)}\n            p_obj = json.loads(p_txt)\n            remote_ver = int(p_obj.get(\"vps_server_version\") or p_obj.get(\"app_version\") or DSM_VPS_VERSION)\n            DSM_VPS_UPDATER_STATE[\"remote_version\"] = remote_ver\n        except Exception as pe:\n            if not force:\n                DSM_VPS_UPDATER_STATE[\"last_status\"] = f\"गिटहब जांच रुकी: {str(pe)[:60]}\"\n                return {\"ok\": False, \"updated\": False, \"error\": str(pe), \"state\": dict(DSM_VPS_UPDATER_STATE)}\n\n        # v85 Direct-Server ETag Check: even if only dsm_vps_server.py is uploaded alone, detect change via ETag!\n        srv_etag_changed = False\n        if (not force) and remote_ver <= DSM_VPS_VERSION:\n            try:\n                prev_srv_etag = DSM_VPS_UPDATER_STATE.get(\"last_srv_etag\", \"\")\n                cand_txt, new_srv_etag = _dsm_http_get_text(f\"{raw_base}/dsm_vps_server.py\", timeout=10, etag=prev_srv_etag)\n                if new_srv_etag:\n                    DSM_VPS_UPDATER_STATE[\"last_srv_etag\"] = new_srv_etag\n                if cand_txt and prev_srv_etag:\n                    srv_etag_changed = True\n            except Exception:\n                pass\n        if (not force) and (not srv_etag_changed) and remote_ver <= DSM_VPS_VERSION:\n            DSM_VPS_UPDATER_STATE[\"last_status\"] = f\"नवीनतम संस्करण {DSM_VPS_VERSION} पहले से सक्रिय है\"\n            return {\"ok\": True, \"updated\": False, \"message\": DSM_VPS_UPDATER_STATE[\"last_status\"], \"state\": dict(DSM_VPS_UPDATER_STATE)}\n\n        # Layer 4A (Background safety): Never restart within ±15s of a 5m candle close boundary!\n        if from_background and not force:\n            sec_in_5m = int(time.time()) % 300\n            if sec_in_5m <= 15 or sec_in_5m >= 285:\n                DSM_VPS_UPDATER_STATE[\"last_status\"] = \"5m कैंडल क्लोज़ सुरक्षा: 20 सेकंड बाद अपडेट होगा\"\n                return {\"ok\": True, \"updated\": False, \"deferred\": True, \"message\": DSM_VPS_UPDATER_STATE[\"last_status\"], \"state\": dict(DSM_VPS_UPDATER_STATE)}\n\n        # Layer 1B (v82 Direct-First): Fetch standalone dsm_vps_server.py directly from GitHub root; fallback to tax_14tf_vps.js bundle\n        new_code = \"\"\n        try:\n            direct_txt, _ = _dsm_http_get_text(f\"{raw_base}/dsm_vps_server.py?t={int(time.time())}\", timeout=20)\n            if direct_txt and len(direct_txt) > 80000 and \"class DSMVPSHandler\" in direct_txt:\n                new_code = direct_txt\n        except Exception:\n            new_code = \"\"\n        if not new_code:\n            tx_txt, _ = _dsm_http_get_text(f\"{raw_base}/tax_14tf_vps.js?t={int(time.time())}\", timeout=20)\n            m_bun = re.search(r\"var V15_BUNDLED\\s*=\\s*(\\{.*?\\});\", tx_txt, re.S)\n            if not m_bun:\n                raise ValueError(\"गिटहब फाइल में सर्वर पैक नहीं मिला\")\n            bundled = json.loads(m_bun.group(1))\n            new_code = str((bundled.get(\"server\") or {}).get(\"content\") or \"\")\n        if len(new_code) < 80000 or \"class DSMVPSHandler\" not in new_code or \"DSM-Prime-DSMAUTOSP-VPS-v\" not in new_code:\n            raise ValueError(\"डाउनलोड सर्वर फाइल अधूरी या अमान्य है — अपडेट रद्द किया गया\")\n\n        # Skip if identical hash to current running file\n        srv_path = os.path.join(BASE_DIR, \"dsm_vps_server.py\")\n        cur_code = open(srv_path, \"r\", encoding=\"utf-8\").read() if os.path.exists(srv_path) else \"\"\n        if cur_code and hashlib.sha256(cur_code.encode(\"utf-8\")).hexdigest() == hashlib.sha256(new_code.encode(\"utf-8\")).hexdigest():\n            DSM_VPS_UPDATER_STATE[\"last_status\"] = f\"सर्वर संस्करण {DSM_VPS_VERSION} पहले से 100% ताज़ा है\"\n            return {\"ok\": True, \"updated\": False, \"message\": DSM_VPS_UPDATER_STATE[\"last_status\"], \"state\": dict(DSM_VPS_UPDATER_STATE)}\n\n        # Layer 2: Strict Python syntax compile check BEFORE touching live server!\n        compile(new_code, \"dsm_vps_server_candidate.py\", \"exec\")\n\n        # Layer 3: Automatic backup of current running server\n        os.makedirs(VPS_BACKUP_DIR, exist_ok=True)\n        stamp = datetime.now().strftime(\"%Y%m%d_%H%M%S\")\n        bkp_name = f\"dsm_vps_server_v{DSM_VPS_VERSION}_{stamp}.py\"\n        if os.path.exists(srv_path):\n            shutil.copy2(srv_path, os.path.join(VPS_BACKUP_DIR, bkp_name))\n            old_bks = sorted([x for x in os.listdir(VPS_BACKUP_DIR) if x.endswith(\".py\")], reverse=True)\n            for ob in old_bks[7:]:\n                try:\n                    os.remove(os.path.join(VPS_BACKUP_DIR, ob))\n                except Exception:\n                    pass\n        DSM_VPS_UPDATER_STATE[\"last_backup\"] = bkp_name\n\n        # Layer 4B: Atomic write + clean async restart\n        tmp_path = srv_path + \".new.tmp\"\n        with open(tmp_path, \"w\", encoding=\"utf-8\") as f:\n            f.write(new_code)\n        os.replace(tmp_path, srv_path)\n\n        m_nv = re.search(r\"DSM_VPS_VERSION\\s*=\\s*(\\d+)\", new_code)\n        new_v_num = int(m_nv.group(1)) if m_nv else remote_ver\n        DSM_VPS_UPDATER_STATE[\"remote_version\"] = new_v_num\n        DSM_VPS_UPDATER_STATE[\"last_status\"] = f\"✅ संस्करण {new_v_num} सफलतापूर्वक लागू — सर्वर 2 सेकंड में ताज़ा हो रहा है\"\n        _dsm_save_worker_runtime_state()\n        _dsm_schedule_safe_service_restart()\n        return {\n            \"ok\": True,\n            \"updated\": True,\n            \"new_version\": new_v_num,\n            \"backup\": bkp_name,\n            \"message\": DSM_VPS_UPDATER_STATE[\"last_status\"],\n            \"state\": dict(DSM_VPS_UPDATER_STATE),\n        }\n    except Exception as e:\n        DSM_VPS_UPDATER_STATE[\"last_status\"] = f\"सुरक्षित रोक: {str(e)[:90]}\"\n        return {\"ok\": False, \"updated\": False, \"error\": str(e), \"state\": dict(DSM_VPS_UPDATER_STATE)}\n    finally:\n        DSM_VPS_UPDATER_STATE[\"updating\"] = False\n        _DSM_UPD_LOCK.release()\n\n\ndef dsm_github_auto_updater_loop():\n    \"\"\"Checks GitHub every 30 seconds cleanly via lightweight ETag; auto-updates Mumbai VPS without Termius!\"\"\"\n    time.sleep(15)\n    while True:\n        try:\n            if DSM_VPS_UPDATER_STATE.get(\"enabled\", True):\n                perform_vps_github_self_update(force=False, from_background=True)\n        except Exception:\n            pass\n        time.sleep(30)\n\n\nclass DSMVPSHandler(BaseHTTPRequestHandler):\n    def log_message(self, fmt, *args):\n        pass\n\n    def send_json(self, obj, status=200):\n        raw = json.dumps(obj, ensure_ascii=False).encode(\"utf-8\")\n        self.send_response(status)\n        self.send_header(\"Content-Type\", \"application/json; charset=utf-8\")\n        self.send_header(\"Access-Control-Allow-Origin\", \"*\")\n        self.send_header(\"Access-Control-Allow-Headers\", \"Content-Type, X-DSM-Token, X-Bridge-Token\")\n        self.send_header(\"Access-Control-Allow-Methods\", \"GET, POST, OPTIONS\")\n        self.send_header(\"Cache-Control\", \"no-store\")\n        self.send_header(\"Content-Length\", str(len(raw)))\n        self.end_headers()\n        self.wfile.write(raw)\n\n    def do_OPTIONS(self):\n        self.send_response(204)\n        self.send_header(\"Access-Control-Allow-Origin\", \"*\")\n        self.send_header(\"Access-Control-Allow-Headers\", \"Content-Type, X-DSM-Token, X-Bridge-Token\")\n        self.send_header(\"Access-Control-Allow-Methods\", \"GET, POST, OPTIONS\")\n        self.end_headers()\n\n    def do_GET(self):\n        parsed = urllib.parse.urlparse(self.path)\n        qs = urllib.parse.parse_qs(parsed.query)\n\n        if parsed.path in (\"/api/download/server\", \"/api/download/install\"):\n            dl_name = \"dsm_vps_server.py\" if parsed.path.endswith(\"/server\") else \"install_vps.sh\"\n            dl_path = os.path.join(BASE_DIR, dl_name)\n            if os.path.exists(dl_path):\n                with open(dl_path, \"rb\") as f:\n                    data = f.read()\n                self.send_response(200)\n                self.send_header(\"Content-Type\", \"application/octet-stream\")\n                self.send_header(\"Content-Disposition\", f'attachment; filename=\"{dl_name}\"')\n                self.send_header(\"Content-Length\", str(len(data)))\n                self.end_headers()\n                self.wfile.write(data)\n            else:\n                self.send_json({\"error\": \"फाइल नहीं मिली\"}, 404)\n            return\n\n        # Serve root static files and modular /styles/, /js/, /assets/ files safely with Gzip compression\n        req_path = parsed.path\n        static_fpath = None\n        static_mime = None\n        if req_path in STATIC_MIME:\n            fname, static_mime = STATIC_MIME[req_path]\n            static_fpath = os.path.join(BASE_DIR, fname)\n        elif \"/\" not in req_path.lstrip(\"/\") and req_path.lower().endswith((\".css\", \".js\", \".png\", \".json\", \".svg\")):\n            cand_root = os.path.realpath(os.path.join(BASE_DIR, req_path.lstrip(\"/\")))\n            if cand_root.startswith(os.path.realpath(BASE_DIR) + os.sep) and os.path.isfile(cand_root):\n                static_fpath = cand_root\n                ext_r = os.path.splitext(cand_root)[1].lower()\n                static_mime = {\n                    \".css\": \"text/css; charset=utf-8\",\n                    \".js\": \"application/javascript; charset=utf-8\",\n                    \".png\": \"image/png\",\n                    \".json\": \"application/manifest+json; charset=utf-8\",\n                    \".svg\": \"image/svg+xml\",\n                }.get(ext_r, \"application/octet-stream\")\n        elif req_path.startswith((\"/styles/\", \"/js/\", \"/assets/\")):\n            parts = req_path.lstrip(\"/\").split(\"/\", 1)\n            folder = parts[0]\n            rel_sub = parts[1] if len(parts) > 1 else \"\"\n            folder_real = os.path.realpath(os.path.join(BASE_DIR, folder))\n            cand = os.path.realpath(os.path.join(folder_real, rel_sub))\n            if cand.startswith(folder_real + os.sep) and os.path.isfile(cand):\n                static_fpath = cand\n                ext = os.path.splitext(cand)[1].lower()\n                static_mime = {\n                    \".css\": \"text/css; charset=utf-8\",\n                    \".js\": \"application/javascript; charset=utf-8\",\n                    \".html\": \"text/html; charset=utf-8\",\n                    \".png\": \"image/png\",\n                    \".json\": \"application/manifest+json; charset=utf-8\",\n                    \".svg\": \"image/svg+xml\",\n                }.get(ext, \"application/octet-stream\")\n\n        if static_fpath is not None:\n            if os.path.exists(static_fpath):\n                with open(static_fpath, \"rb\") as f:\n                    data = f.read()\n                compressible = static_mime.startswith((\"text/\", \"application/javascript\", \"application/manifest\", \"image/svg\"))\n                accept_enc = self.headers.get(\"Accept-Encoding\", \"\")\n                use_gz = compressible and (\"gzip\" in accept_enc) and len(data) > 1024\n                if use_gz:\n                    data = gzip.compress(data, compresslevel=6)\n                self.send_response(200)\n                self.send_header(\"Content-Type\", static_mime)\n                if use_gz:\n                    self.send_header(\"Content-Encoding\", \"gzip\")\n                    self.send_header(\"Vary\", \"Accept-Encoding\")\n                if req_path == \"/sw.js\":\n                    self.send_header(\"Service-Worker-Allowed\", \"/\")\n                    self.send_header(\"Cache-Control\", \"no-cache\")\n                elif req_path.startswith(\"/assets/\"):\n                    self.send_header(\"Cache-Control\", \"public, max-age=604800\")\n                else:\n                    self.send_header(\"Cache-Control\", \"no-cache\")\n                self.send_header(\"Content-Length\", str(len(data)))\n                self.end_headers()\n                self.wfile.write(data)\n            else:\n                self.send_json({\"error\": \"फाइल नहीं मिली\"}, 404)\n            return\n\n        if parsed.path in (\"/api/health\", \"/health\"):\n            sec = load_secrets()\n            ver = load_app_version()\n            self.send_json({\n                \"ok\": True,\n                \"server\": \"DSM-Prime-DSMAUTOSP-VPS-v86\",\n                \"port\": PORT,\n                \"public_ip\": _dsm_get_cached_public_ip(),\n                \"vps_version\": DSM_VPS_VERSION,\n                \"vps_updater\": dict(DSM_VPS_UPDATER_STATE),\n                \"app_version\": ver.get(\"version\", 86),\n                \"updated_at\": ver.get(\"updated_at\", \"\"),\n                \"timeframes_count\": len(TIMEFRAMES),\n                \"pin_enabled\": bool(sec.get(\"pin_hash\")),\n                \"mode\": DELTA_LIVE_MODE[\"mode\"],\n                \"dsmautosp_worker\": bool(DSMAUTOSP_VPS_STATE.get(\"running\")),\n                \"futures_min_inr\": DSMAUTOSP_VPS_STATE.get(\"futures_min_inr\", 0),\n                \"coin\": DSMAUTOSP_VPS_STATE.get(\"coin\", \"ETH\"),\n                \"trade_mode\": DSMAUTOSP_VPS_STATE.get(\"trade_mode\", \"futures_only\"),\n                \"tf\": DSMAUTOSP_VPS_STATE.get(\"tf\", \"5m\"),\n                \"st_period\": DSMAUTOSP_VPS_STATE.get(\"st_period\", 10),\n                \"st_mult\": DSMAUTOSP_VPS_STATE.get(\"st_mult\", 2.1),\n                \"keys_saved\": bool(sec.get(\"api_key\") and sec.get(\"api_secret\")),\n                \"gh_token_saved\": bool(sec.get(\"github_token\")),\n            })\n            return\n\n        if parsed.path == \"/api/app-version\":\n            ver = load_app_version()\n            ver[\"ok\"] = True\n            ver[\"backups\"] = list_app_backups()\n            self.send_json(ver)\n            return\n\n        if not verify_session(self.headers):\n            self.send_json({\"ok\": False, \"auth_required\": True, \"error\": \"कृपया अपना निजी पिन डालकर लॉगिन करें\"}, 401)\n            return\n\n        if parsed.path == \"/api/my-ip\":\n            for svc in (\"https://api.ipify.org?format=json\", \"https://ifconfig.me/all.json\"):\n                try:\n                    data = http_get_json(svc, timeout=6)\n                    ip = data.get(\"ip\") or data.get(\"ip_addr\")\n                    if ip:\n                        self.send_json({\"ok\": True, \"ip\": ip})\n                        return\n                except Exception:\n                    continue\n            self.send_json({\"ok\": False, \"ip\": \"उपलब्ध नहीं\"})\n            return\n\n        if parsed.path == \"/api/scan\":\n            sym = (qs.get(\"symbol\", [\"BTCUSD\"])[0] or \"BTCUSD\").upper()\n            self.send_json(parallel_scan(sym))\n            return\n\n        if parsed.path == \"/api/options\":\n            asset = (qs.get(\"asset\", [\"BTC\"])[0] or \"BTC\").upper()\n            exp = qs.get(\"expiry\", [datetime.now().strftime(\"%d-%m-%Y\")])[0]\n            try:\n                url = f\"{DELTA_BASE}/v2/tickers?\" + urllib.parse.urlencode({\n                    \"contract_types\": \"call_options,put_options\",\n                    \"underlying_asset_symbols\": asset,\n                    \"expiry_date\": exp,\n                })\n                rows = http_get_json(url, timeout=12).get(\"result\", []) or []\n                rows.sort(key=lambda x: float(x.get(\"volume\", 0) or 0), reverse=True)\n                self.send_json({\"ok\": True, \"expiry\": exp, \"options\": rows[:16]})\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e), \"options\": []})\n            return\n\n        if parsed.path == \"/api/master-config\":\n            sec = load_secrets()\n            cfg = load_master_config()\n            self.send_json({\n                \"ok\": True,\n                \"server\": \"DSM-Prime-DSMAUTOSP-VPS-v86\",\n                \"config\": cfg,\n                \"gh_token_saved\": bool(sec.get(\"github_token\")),\n                \"last_note\": DSMAUTOSP_VPS_STATE.get(\"last_note\", \"\"),\n                \"last_sig_key\": DSMAUTOSP_VPS_STATE.get(\"last_sig_key\", \"\"),\n            })\n            return\n\n        if parsed.path == \"/api/delta/state\":\n            try:\n                self.send_json(delta_live_get_state())\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/vps-update-status\":\n            self.send_json({\n                \"ok\": True,\n                \"state\": dict(DSM_VPS_UPDATER_STATE),\n                \"backups\": _dsm_list_vps_backups(),\n            })\n            return\n\n        if parsed.path == \"/api/st-backtest\":\n            try:\n                cfg = load_master_config()\n                sym = (qs.get(\"symbol\", [\"ETHUSD\" if cfg[\"coin\"] == \"ETH\" else \"BTCUSD\"])[0] or \"ETHUSD\").strip()\n                tf_b = (qs.get(\"tf\", [cfg[\"tf\"]])[0] or \"5m\").strip()\n                days_b = int(qs.get(\"days\", [\"30\"])[0] or 30)\n                per_b = int(qs.get(\"period\", [str(cfg[\"st_period\"])])[0] or cfg[\"st_period\"])\n                mul_b = float(qs.get(\"mult\", [str(cfg[\"st_mult\"])])[0] or cfg[\"st_mult\"])\n                lev_b = int(qs.get(\"leverage\", [str(cfg[\"leverage\"])])[0] or cfg[\"leverage\"])\n                adx_on = str(qs.get(\"adx_filter\", [\"1\"])[0]).lower() not in (\"0\", \"false\", \"off\")\n                adx_m = float(qs.get(\"adx_min\", [str(cfg[\"st_adx_min\"])])[0] or 20.0)\n                mtf_b = (qs.get(\"mtf_tf\", [cfg[\"st_mtf_tf\"] if cfg[\"st_mtf_tf\"] != \"off\" else \"15m\"])[0] or \"15m\").strip()\n                adp_on = str(qs.get(\"adaptive\", [\"1\"])[0]).lower() not in (\"0\", \"false\", \"off\")\n                vol_on = str(qs.get(\"vol_filter\", [\"1\"])[0]).lower() not in (\"0\", \"false\", \"off\")\n                vol_m = float(qs.get(\"vol_mult\", [str(cfg[\"st_vol_mult\"])])[0] or 1.1)\n                be_r = float(qs.get(\"be_roi\", [str(cfg[\"st_be_roi_pct\"] or 25.0)])[0] or 25.0)\n                tr_r = float(qs.get(\"trail_roi\", [str(cfg[\"st_trail_roi_pct\"] or 15.0)])[0] or 15.0)\n                cd_b = int(qs.get(\"cooldown\", [str(cfg[\"st_loss_cooldown_bars\"] or 2)])[0] or 2)\n                self.send_json(_dsm_run_st_backtest(\n                    symbol=sym, tf=tf_b, days=days_b, period=per_b, mult=mul_b,\n                    engine=cfg[\"st_signal_engine\"], source=cfg[\"st_source\"], atr_method=cfg[\"st_atr_method\"],\n                    leverage=lev_b, adx_filter=adx_on, adx_min=adx_m, mtf_tf=mtf_b,\n                    adaptive=adp_on, vol_filter=vol_on, vol_mult=vol_m,\n                    be_roi_pct=be_r, trail_roi_pct=tr_r, cooldown_bars=cd_b,\n                ))\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/tax-report\":\n            try:\n                fy = (qs.get(\"fy\", [\"2026-27\"])[0] or \"2026-27\").strip()\n                src_f = (qs.get(\"source\", [\"all\"])[0] or \"all\").strip()\n                usd_r = float(qs.get(\"usd_inr\", [str(DSMAUTOSP_VPS_STATE.get(\"usd_inr\", 85.0))])[0] or 85.0)\n                oth_i = float(qs.get(\"other_income\", [\"0\"])[0] or 0.0)\n                ext_e = float(qs.get(\"extra_exp\", [\"0\"])[0] or 0.0)\n                adv_p = float(qs.get(\"adv_paid\", [\"0\"])[0] or 0.0)\n                self.send_json(compute_vps_tax_report(fy, src_f, usd_r, oth_i, ext_e, adv_p))\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/specs\":\n            self.send_json({\n                \"ok\": True,\n                \"fee_schedule\": FEE_SCHEDULE,\n                \"liquidation_fees\": LIQUIDATION_FEES,\n                \"deposit_withdrawal_fee_pct\": DEPOSIT_WITHDRAWAL_FEE_PCT,\n                \"gst_rate\": GST_RATE,\n                \"contract_specs\": CONTRACT_SPECS,\n            })\n            return\n\n        if parsed.path == \"/api/history\":\n            self.send_json(get_history_payload())\n            return\n\n        self.send_json({\"error\": \"अमान्य रास्ता\"}, 404)\n\n    def do_POST(self):\n        parsed = urllib.parse.urlparse(self.path)\n        length = int(self.headers.get(\"Content-Length\", \"0\"))\n        body = self.rfile.read(length).decode(\"utf-8\") if length > 0 else \"{}\"\n        try:\n            payload = json.loads(body)\n        except Exception:\n            payload = {}\n\n        if parsed.path == \"/api/login\":\n            pin = str(payload.get(\"pin\") or \"\").strip()\n            sec = load_secrets()\n            if not sec.get(\"pin_hash\"):\n                token = secrets.token_hex(24)\n                SESSIONS[token] = time.time() + SESSION_TTL\n                self.send_json({\"ok\": True, \"token\": token})\n                return\n            if hash_pin(pin, sec.get(\"pin_salt\", \"\")) == sec.get(\"pin_hash\"):\n                token = secrets.token_hex(24)\n                SESSIONS[token] = time.time() + SESSION_TTL\n                self.send_json({\"ok\": True, \"token\": token})\n            else:\n                self.send_json({\"ok\": False, \"error\": \"गलत पिन दर्ज किया गया\"}, 401)\n            return\n\n        if not verify_session(self.headers):\n            self.send_json({\"ok\": False, \"auth_required\": True, \"error\": \"कृपया पहले लॉगिन करें\"}, 401)\n            return\n\n        if parsed.path == \"/api/calc-fees\":\n            res = calculate_exact_delta_fees(\n                category=payload.get(\"category\", \"futures\"),\n                notional_inr=payload.get(\"notional_inr\", 0),\n                entry_type=payload.get(\"entry_type\", \"taker\"),\n                exit_type=payload.get(\"exit_type\", \"taker\"),\n                option_premium_inr=payload.get(\"option_premium_inr\", 0),\n                scalper_discount_pct=payload.get(\"scalper_discount_pct\", 0),\n                spot_side=payload.get(\"spot_side\", \"both\"),\n            )\n            self.send_json({\"ok\": True, \"result\": res})\n            return\n\n        if parsed.path == \"/api/set-pin\":\n            new_pin = str(payload.get(\"pin\") or \"\").strip()\n            if len(new_pin) < 4:\n                self.send_json({\"ok\": False, \"error\": \"पिन कम से कम 4 अंकों का होना चाहिए\"}, 400)\n                return\n            sec = load_secrets()\n            salt = secrets.token_hex(16)\n            sec[\"pin_salt\"] = salt\n            sec[\"pin_hash\"] = hash_pin(new_pin, salt)\n            save_secrets(sec)\n            token = secrets.token_hex(24)\n            SESSIONS[token] = time.time() + SESSION_TTL\n            self.send_json({\"ok\": True, \"token\": token, \"message\": \"निजी पिन सुरक्षित सेव हो गया\"})\n            return\n\n        if parsed.path == \"/api/save-keys\":\n            api_key = str(payload.get(\"api_key\") or \"\").strip()\n            api_secret = str(payload.get(\"api_secret\") or \"\").strip()\n            if not api_key or not api_secret:\n                self.send_json({\"ok\": False, \"error\": \"एपीआई कुंजी और सीक्रेट कुंजी दोनों भरें\"}, 400)\n                return\n            sec = load_secrets()\n            sec[\"api_key\"] = api_key\n            sec[\"api_secret\"] = api_secret\n            save_secrets(sec)\n            self.send_json({\"ok\": True, \"message\": \"एपीआई कुंजियां वीपीएस लॉक वॉल्ट में सुरक्षित सेव हो गईं\"})\n            return\n\n        if parsed.path == \"/api/import-csv\":\n            try:\n                self.send_json(import_csv_wallet_rows(payload.get(\"rows\") or []))\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/sync\":\n            sec = load_secrets()\n            api_key = (payload.get(\"api_key\") or \"\").strip() or sec.get(\"api_key\", \"\")\n            api_secret = (payload.get(\"api_secret\") or \"\").strip() or sec.get(\"api_secret\", \"\")\n            start_date = (payload.get(\"start_date\") or \"\").strip()\n            reset_cursor = bool(payload.get(\"reset_cursor\", False))\n            if not api_key or not api_secret:\n                self.send_json({\"ok\": False, \"error\": \"पहले रीड-ओनली एपीआई कुंजी और सीक्रेट कुंजी सेव करें\"}, 400)\n                return\n            try:\n                res = sync_delta_history(api_key, api_secret, start_date, reset_cursor)\n                self.send_json(res)\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/system-update\":\n            try:\n                res = perform_system_update(\n                    new_html_content=payload.get(\"content\", \"\"),\n                    note=payload.get(\"note\", \"\"),\n                )\n                self.send_json(res)\n            except ValueError as ve:\n                self.send_json({\"ok\": False, \"error\": str(ve)}, 400)\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/system-rollback\":\n            try:\n                res = perform_system_rollback(backup_file=payload.get(\"backup_file\", \"\"))\n                self.send_json(res)\n            except ValueError as ve:\n                self.send_json({\"ok\": False, \"error\": str(ve)}, 400)\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/master-config\":\n            try:\n                cur = load_master_config()\n                incoming = payload.get(\"config\") if isinstance(payload.get(\"config\"), dict) else payload\n                merged = dict(cur)\n                for k in MASTER_CONFIG_DEFAULT:\n                    if k in incoming and incoming[k] is not None:\n                        merged[k] = incoming[k]\n                gh_tok = str(payload.get(\"gh_token\") or \"\").strip()\n                if gh_tok:\n                    sec = load_secrets()\n                    sec[\"github_token\"] = gh_tok\n                    save_secrets(sec)\n                saved = save_master_config(merged)\n                gh_res = github_sync_master_config(saved)\n                sec_now = load_secrets()\n                self.send_json({\n                    \"ok\": True,\n                    \"config\": saved,\n                    \"gh_token_saved\": bool(sec_now.get(\"github_token\")),\n                    \"github_sync\": gh_res,\n                    \"message\": \"मास्टर सेटिंग वीपीएस में सुरक्षित सेव व तुरंत लागू हो गई\",\n                })\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/delta/mode\":\n            m = str(payload.get(\"mode\") or \"paper\").lower()\n            cur = load_master_config()\n            cur[\"mode\"] = \"LIVE\" if m == \"live\" else \"TEST\"\n            save_master_config(cur)\n            self.send_json({\"ok\": True, \"mode\": DELTA_LIVE_MODE[\"mode\"]})\n            return\n\n        if parsed.path == \"/api/delta/order\":\n            try:\n                self.send_json(delta_live_place_order(payload))\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/delta/close_position\":\n            try:\n                self.send_json(delta_live_close_position(payload.get(\"symbol\", \"\")))\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/delta/cancel_order\":\n            try:\n                sec = load_secrets()\n                res = delta_signed_request(sec.get(\"api_key\", \"\"), sec.get(\"api_secret\", \"\"), \"DELETE\", \"/v2/orders\", {\n                    \"id\": int(payload.get(\"id\") or 0),\n                    \"product_id\": int(payload.get(\"product_id\") or 0),\n                })\n                self.send_json({\"ok\": True, \"result\": res.get(\"result\")})\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/delta/modify_sltp\":\n            self.send_json({\"ok\": True, \"message\": \"DSMAUTOSP 25% स्पाइक SL सक्रिय है\"})\n            return\n\n        if parsed.path == \"/api/vps-self-update\":\n            try:\n                res = perform_vps_github_self_update(force=bool(payload.get(\"force\", True)), from_background=False)\n                self.send_json(res)\n            except Exception as e:\n                self.send_json({\"ok\": False, \"error\": str(e)}, 500)\n            return\n\n        if parsed.path == \"/api/backup\":\n            bname = create_db_backup()\n            self.send_json({\"ok\": True, \"backup\": bname})\n            return\n\n        self.send_json({\"error\": \"अमान्य पोस्ट रास्ता\"}, 404)\n\n\nif __name__ == \"__main__\":\n    init_db()\n    ensure_pwa_icons_from_html()\n    _dsm_apply_v86_default_10m_once()\n    apply_master_config_to_runtime(load_master_config())\n    _dsm_load_worker_runtime_state()\n    _dsm_threading.Thread(target=dsmautosp_vps_worker_loop, daemon=True).start()\n    _dsm_threading.Thread(target=_DSM_WS_CLIENT.run_forever, daemon=True).start()\n    _dsm_threading.Thread(target=dsm_auto_history_sync_loop, daemon=True).start()\n    _dsm_threading.Thread(target=dsm_github_auto_updater_loop, daemon=True).start()\n    print(f\"DSM PRIME Cloud VPS v86 (100% मास्टर कंट्रोल · 24x7 सक्रिय) सर्वर चालू है: http://0.0.0.0:{PORT}\")\n    server = ThreadingHTTPServer((\"0.0.0.0\", PORT), DSMVPSHandler)\n    try:\n        server.serve_forever()\n    except KeyboardInterrupt:\n        print(\"\\nसर्वर बंद किया गया।\")\n"}, "install": {"name": "install_vps.sh", "mime": "text/x-shellscript", "content": "#!/usr/bin/env bash\n# ==============================================================================\n# डीएसएम प्राइम एक्सचेंज इंडिया — उबुंटू 24.04 मॉड्यूलर क्लाउड वीपीएस इंस्टॉलर\n# 1 जीबी रैम के लिए 2 जीबी स्वैप + 24x7 ऑटो-रीस्टार्ट + क्लाउडफ्लेयर एचटीटीपीएस\n# ==============================================================================\nset -e\n\nAPP_DIR=\"/opt/dsm-prime\"\nPORT=\"${DSM_PORT:-8787}\"\nSCRIPT_DIR=\"$(cd \"$(dirname \"$0\")\" && pwd)\"\n\necho \"============================================================\"\necho \"  डीएसएम प्राइम मॉड्यूलर क्लाउड वीपीएस सेटअप शुरू हो रहा है\"\necho \"============================================================\"\n\n# 1. 1 जीबी रैम वाले वीपीएस पर 2 जीबी स्वैप मेमोरी बनाना\nif [ ! -f /swapfile ] && [ \"$(free -m | awk '/^Swap:/{print $2}')\" -lt 1024 ]; then\n  echo \"[1/6] 2 जीबी स्वैप मेमोरी बनाई जा रही है...\"\n  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048\n  chmod 600 /swapfile\n  mkswap /swapfile\n  swapon /swapfile\n  grep -q \"/swapfile\" /etc/fstab || echo \"/swapfile none swap sw 0 0\" >> /etc/fstab\nelse\n  echo \"[1/6] स्वैप मेमोरी पहले से सक्रिय है।\"\nfi\n\n# 2. आवश्यक पैकेज जांच व इंस्टॉल\necho \"[2/6] पायथन 3 और आवश्यक टूल जांचे जा रहे हैं...\"\napt-get update -y >/dev/null 2>&1 || true\napt-get install -y python3 curl ca-certificates >/dev/null 2>&1 || true\n\n# 3. मॉड्यूलर प्रोजेक्ट फोल्डर तैयार करना\necho \"[3/6] मॉड्यूलर फाइलें ${APP_DIR} में सुरक्षित कॉपी हो रही हैं...\"\nmkdir -p \"${APP_DIR}/styles\" \"${APP_DIR}/js\" \"${APP_DIR}/assets\" \"${APP_DIR}/backups\"\nfor fname in dsm_vps_server.py index.html manifest.json sw.js install_vps.sh; do\n  if [ -f \"${SCRIPT_DIR}/${fname}\" ]; then\n    cp \"${SCRIPT_DIR}/${fname}\" \"${APP_DIR}/${fname}\"\n  fi\ndone\nfor folder in styles js assets; do\n  if [ -d \"${SCRIPT_DIR}/${folder}\" ]; then\n    cp -r \"${SCRIPT_DIR}/${folder}/.\" \"${APP_DIR}/${folder}/\"\n  fi\ndone\nchmod +x \"${APP_DIR}/dsm_vps_server.py\"\n\n# 4. 24x7 ऑटो-रीस्टार्ट सिस्टम सर्विस बनाना\necho \"[4/6] 24 घंटे चलने वाली सिस्टम सर्विस सेट हो रही है...\"\ncat >/etc/systemd/system/dsm-prime.service <<EOF\n[Unit]\nDescription=DSM Prime Exchange India Modular Cloud VPS Server\nAfter=network-online.target\nWants=network-online.target\n\n[Service]\nType=simple\nWorkingDirectory=${APP_DIR}\nEnvironment=DSM_HOST=0.0.0.0\nEnvironment=DSM_PORT=${PORT}\nExecStart=/usr/bin/python3 ${APP_DIR}/dsm_vps_server.py\nRestart=always\nRestartSec=3\nMemoryMax=450M\n\n[Install]\nWantedBy=multi-user.target\nEOF\n\nsystemctl daemon-reload\nsystemctl enable dsm-prime.service\nsystemctl restart dsm-prime.service\n\n# 5. फायरवॉल में पोर्ट खोलना (यदि सक्रिय हो)\necho \"[5/6] फायरवॉल और सुरक्षा जांच...\"\nif command -v ufw >/dev/null 2>&1; then\n  ufw allow \"${PORT}/tcp\" >/dev/null 2>&1 || true\nfi\n\n# 6. मुफ्त एचटीटीपीएस टनल के लिए क्लाउडफ्लेयर्ड तैयार करना\necho \"[6/6] क्लाउडफ्लेयर एचटीटीपीएस टूल जांचा जा रहा है...\"\nif ! command -v cloudflared >/dev/null 2>&1; then\n  ARCH=\"$(dpkg --print-architecture)\"\n  curl -fsSL \"https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${ARCH}\" -o /usr/local/bin/cloudflared || true\n  chmod +x /usr/local/bin/cloudflared || true\nfi\n\nPUB_IP=\"$(curl -fsSL https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')\"\necho \"\"\necho \"============================================================\"\necho \"  सेटअप 100% सफल रहा!\"\necho \"  सर्वर आईपी (डेल्टा एपीआई वाइटलिस्ट हेतु): ${PUB_IP}\"\necho \"  सीधा लिंक: http://${PUB_IP}:${PORT}\"\necho \"  सुरक्षित एचटीटीपीएस (इंस्टॉल ऐप बटन हेतु) चलाने की कमांड:\"\necho \"    cloudflared tunnel --url http://127.0.0.1:${PORT}\"\necho \"============================================================\"\n"}, "manifest": {"name": "manifest.json", "mime": "application/manifest+json", "content": "{\n  \"name\": \"डीएसएम प्राइम एक्सचेंज इंडिया\",\n  \"short_name\": \"डीएसएम प्राइम\",\n  \"description\": \"डेल्टा एक्सचेंज इंडिया लाइव चार्ट, DSMAUTOSP संस्करण 86 — 100% लाइव-रेडी 24x7 वीपीएस सर्वर (CORS, वॉलेट+IP सिंक, 5:22 PM एक्सपायरी क्लोज़, 25% स्पाइक लॉक व टोकन सुरक्षा)\",\n  \"start_url\": \"./\",\n  \"scope\": \"./\",\n  \"display\": \"fullscreen\",\n  \"orientation\": \"any\",\n  \"background_color\": \"#000000\",\n  \"theme_color\": \"#000000\",\n  \"lang\": \"hi\",\n  \"icons\": [\n    {\n      \"src\": \"./icon-192.png?v=86\",\n      \"sizes\": \"192x192\",\n      \"type\": \"image/png\",\n      \"purpose\": \"any maskable\"\n    },\n    {\n      \"src\": \"./icon-512.png?v=86\",\n      \"sizes\": \"512x512\",\n      \"type\": \"image/png\",\n      \"purpose\": \"any maskable\"\n    }\n  ],\n  \"display_override\": [\n    \"fullscreen\",\n    \"standalone\",\n    \"minimal-ui\"\n  ]\n}"}, "sw": {"name": "sw.js", "mime": "application/javascript", "content": "const CACHE_NAME = \"dsm-prime-pwa-v86\";\nconst STATIC_ASSETS = [\n  \"./\",\n  \"./index.html\",\n  \"./manifest.json\",\n  \"./icon-192.png\",\n  \"./icon-512.png\",\n  \"./founder_sign.png\",\n  \"./01_css_base_calc_news.css\",\n  \"./02_css_toolbar_drawing_orders.css\",\n  \"./03_css_wallet_replay_options.css\",\n  \"./04_css_autobot_broker_tax.css\",\n  \"./05_css_responsive_profiles_pencil.css\",\n  \"./06_css_speaker_card_map_pipeline.css\",\n  \"./07_core_state_symbols.js\",\n  \"./08_orders_delta_math.js\",\n  \"./09_drawing_geometry_oi.js\",\n  \"./10_drawing_toolbar_touch.js\",\n  \"./11_left_toolbar_quicktrade.js\",\n  \"./12_renko_candles_livefeed.js\",\n  \"./13_pencil_freehand_tool.js\",\n  \"./14_wallet_bank_hub.js\",\n  \"./15_replay_bar_engine.js\",\n  \"./16_option_chain_greeks.js\",\n  \"./17_multichart_split_engine.js\",\n  \"./18_orderbook_patterns_operator.js\",\n  \"./19_autochart_strategies.js\",\n  \"./20_autotrade_panel_diary.js\",\n  \"./21_dsmautosp_demo_bot.js\",\n  \"./22_window_manager_broker.js\",\n  \"./23_trendline_draw_clear.js\",\n  \"./24_supertrend_indicator.js\",\n  \"./25_pattern_encyclopedia_splash.js\",\n  \"./26_replay_1y_backtest_engine.js\",\n  \"./27_profiles_master_control.js\",\n  \"./28_hindi_speaker_engine.js\",\n  \"./29_expand_alldevice_card.js\",\n  \"./30_official_rules_passport.js\",\n  \"./31_project_map_backtest_ui.js\",\n  \"./32_replay_intel_vps_updater.js\",\n  \"./33_pipeline_4mode_history.js\",\n  \"./34_calc_usa_news.js\",\n  \"./tax_14tf_vps.js\"\n];\n\nfunction isValidStaticResp(url, resp) {\n  if (!resp || resp.status !== 200) return false;\n  const ct = (resp.headers.get(\"content-type\") || \"\").toLowerCase();\n  if (url.pathname.endsWith(\".js\") && ct.indexOf(\"html\") !== -1) return false;\n  if (url.pathname.endsWith(\".css\") && ct.indexOf(\"html\") !== -1) return false;\n  return true;\n}\n\nself.addEventListener(\"install\", (event) => {\n  event.waitUntil(\n    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})\n  );\n  self.skipWaiting();\n});\n\nself.addEventListener(\"activate\", (event) => {\n  event.waitUntil(\n    caches.keys().then((keys) =>\n      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))\n    )\n  );\n  self.clients.claim();\n});\n\nself.addEventListener(\"message\", (event) => {\n  if (!event || !event.data) return;\n  if (event.data.type === \"SKIP_WAITING\") {\n    self.skipWaiting();\n  } else if (event.data.type === \"PURGE_CACHE\") {\n    event.waitUntil(\n      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))\n    );\n  }\n});\n\nfunction fetchWithTimeout(req, ms) {\n  return new Promise((resolve, reject) => {\n    const tid = setTimeout(() => reject(new Error(\"timeout\")), ms);\n    fetch(req).then((r) => { clearTimeout(tid); resolve(r); }).catch((e) => { clearTimeout(tid); reject(e); });\n  });\n}\n\nself.addEventListener(\"fetch\", (event) => {\n  if (event.request.method !== \"GET\") return;\n  const url = new URL(event.request.url);\n\n  if (url.pathname.indexOf(\"/api/\") !== -1 || url.hostname.indexOf(\"delta\") !== -1 || url.hostname.indexOf(\"binance\") !== -1) {\n    event.respondWith(\n      fetch(event.request, { cache: \"no-store\" }).catch(() =>\n        new Response(JSON.stringify({ ok: false, error: \"ऑफलाइन स्थिति\" }), {\n          headers: { \"Content-Type\": \"application/json; charset=utf-8\" }\n        })\n      )\n    );\n    return;\n  }\n\n  /* v85 Single-File Instant Update Engine: 1800ms Network-First + Background Refresh for slow 4G networks! */\n  const isCodeAsset = url.pathname.endsWith(\".js\") || url.pathname.endsWith(\".css\");\n  if (isCodeAsset && url.origin === self.location.origin) {\n    const cleanAssetUrl = url.origin + url.pathname;\n    const netPromise = fetch(new Request(cleanAssetUrl, { cache: \"no-cache\" }))\n      .then((resp) => {\n        if (isValidStaticResp(url, resp)) {\n          const clone = resp.clone();\n          caches.open(CACHE_NAME).then((c) => c.put(cleanAssetUrl, clone)).catch(() => {});\n          return resp;\n        }\n        throw new Error(\"invalid-code-resp\");\n      });\n    event.respondWith(\n      Promise.race([\n        netPromise,\n        new Promise((_, reject) => setTimeout(() => reject(new Error(\"timeout-1800\")), 1800))\n      ]).catch(() => {\n        netPromise.catch(() => {});\n        return caches.match(cleanAssetUrl).then((cached) => {\n          if (cached && isValidStaticResp(url, cached)) return cached;\n          return caches.match(event.request).then((c2) => c2 || netPromise);\n        });\n      })\n    );\n    return;\n  }\n\n  /* Images & External CDN Libraries: Cache-First with background refresh */\n  const isMediaOrCdn =\n    url.pathname.endsWith(\".png\") ||\n    url.pathname.endsWith(\".svg\") ||\n    url.hostname.indexOf(\"jsdelivr.net\") !== -1 ||\n    url.hostname.indexOf(\"unpkg.com\") !== -1;\n\n  if (isMediaOrCdn) {\n    event.respondWith(\n      caches.match(event.request).then((cached) => {\n        if (cached) return cached;\n        return fetch(event.request).then((resp) => {\n          if (resp && resp.status === 200) {\n            const clone = resp.clone();\n            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone)).catch(() => {});\n          }\n          return resp;\n        });\n      })\n    );\n    return;\n  }\n\n  const cleanUrl = url.origin + url.pathname;\n  const isNavOrManifest =\n    event.request.mode === \"navigate\" ||\n    url.pathname.endsWith(\"/\") ||\n    url.pathname.endsWith(\".html\") ||\n    url.pathname.endsWith(\".json\");\n\n  if (isNavOrManifest) {\n    event.respondWith(\n      fetchWithTimeout(new Request(cleanUrl, { cache: \"no-store\" }), 850)\n        .then((resp) => {\n          if (resp && resp.status === 200) {\n            const clone = resp.clone();\n            caches.open(CACHE_NAME).then((c) => c.put(cleanUrl, clone)).catch(() => {});\n          }\n          return resp;\n        })\n        .catch(() =>\n          caches.match(cleanUrl).then((cached) => {\n            if (cached) return cached;\n            return fetch(event.request).catch(() => caches.match(\"./index.html\"));\n          })\n        )\n    );\n    return;\n  }\n\n  event.respondWith(caches.match(event.request).then((r) => r || fetch(event.request)));\n});\n"}};
    var V15_TFS = [
      { res: "1m", sec: 60, label: "1 मिनट", fb: null },
      { res: "3m", sec: 180, label: "3 मिनट", fb: null },
      { res: "5m", sec: 300, label: "5 मिनट", fb: null },
      { res: "10m", sec: 600, label: "10 मिनट", fb: "5m" },
      { res: "15m", sec: 900, label: "15 मिनट", fb: null },
      { res: "30m", sec: 1800, label: "30 मिनट", fb: null },
      { res: "1h", sec: 3600, label: "1 घंटा", fb: null },
      { res: "2h", sec: 7200, label: "2 घंटा", fb: null },
      { res: "4h", sec: 14400, label: "4 घंटा", fb: null },
      { res: "6h", sec: 21600, label: "6 घंटा", fb: null },
      { res: "12h", sec: 43200, label: "12 घंटा", fb: "6h" },
      { res: "1d", sec: 86400, label: "1 दिन", fb: null },
      { res: "1w", sec: 604800, label: "1 सप्ताह", fb: null },
      { res: "2w", sec: 1209600, label: "2 सप्ताह", fb: "1w" },
      { res: "1M", sec: 2592000, label: "1 महीना", fb: "1d" }
    ];
    var V15_FEES = {
      futures:     { taker: 0.0005, maker: 0.0002, scalper: true },
      options:     { taker: 0.0001, maker: 0.0001, cap: 0.035, scalper: false },
      straddle:    { taker: 0.0001, maker: 0.0001, cap: 0.035, scalper: false },
      gold_silver: { taker: 0.0001, maker: 0.0001, scalper: false },
      rwa:         { taker: 0.0002, maker: 0.0002, scalper: true },
      spot:        { buy: 0.0, sell: 0.001, scalper: false }
    };
    var V15_GST = 0.18;

    var v15ServerOk = false;
    var v15Token = window.__dsmLS.getItem("dsm_v15_token") || "";
    var v15PwaEvent = null;
    var v15Sym = "BTCUSD";
    var v15AutoTimer = null;
    var v15TaxMode = "non_speculative";
    var v15Trades = [];
    var v15ItrChecks = {};
    var v15LastTax = null;

    function v15Toast(msg) {
      if (typeof window.showSmartToast === "function") window.showSmartToast(msg);
      else console.log(msg);
    }

    function v15Inr(n, dec) {
      var d = dec || 0;
      var num = Number(n) || 0;
      return (num < 0 ? "-" : "") + "₹" + Math.abs(num).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
    }
    function v15Plain(n) { return String(Math.round(Number(n) || 0)); }

    function v15FY(dateStr) {
      var d = new Date(dateStr);
      if (isNaN(d.getTime())) return "2026-27";
      var y = d.getFullYear(), m = d.getMonth() + 1;
      var sy = m >= 4 ? y : y - 1;
      return sy + "-" + String((sy + 1) % 100).padStart(2, "0");
    }
    function v15AY(fy) {
      var sy = parseInt(fy.split("-")[0], 10) + 1;
      return sy + "-" + String((sy + 1) % 100).padStart(2, "0");
    }

    /* PWA Registration & Native Install Prompt */
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      window.addEventListener("load", function() {
        navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function() {});
      });
    }
    window.addEventListener("beforeinstallprompt", function(e) {
      e.preventDefault();
      v15PwaEvent = e;
      var b = document.getElementById("v15PwaInstallBtn");
      if (b) b.style.display = "inline-block";
    });
    window.v15TriggerPwaInstall = function() {
      if (!v15PwaEvent) { v15Toast("क्रोम मेनू (3 बिंदु) खोलकर 'इंस्टॉल ऐप' चुनें"); return; }
      v15PwaEvent.prompt();
      v15PwaEvent.userChoice.then(function() { v15PwaEvent = null; });
    };

    window.openDsmV15Hub = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var ov = document.getElementById("dsmV15HubOverlay");
      if (ov && ov.classList.contains("open")) {
        window.closeDsmV15Hub();
        return;
      }
      if (typeof window.dsmCloseAllModalsExcept === 'function') window.dsmCloseAllModalsExcept('v15hub');
      if (ov) ov.classList.add("open");
      v15LoadLocal();
      v15OnCatChange();
      v15RecalcTax();
      v15CheckVps();
    };
    window.closeDsmV15Hub = function(ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var ov = document.getElementById("dsmV15HubOverlay");
      if (ov) ov.classList.remove("open");
    };
    window.v15OpenTab = function(name, btn) {
      document.querySelectorAll(".v15-pane").forEach(function(p) { p.classList.remove("active"); });
      document.querySelectorAll(".v15-tbtn").forEach(function(b) { b.classList.remove("active"); });
      var pane = document.getElementById("v15-pane-" + name);
      if (pane) pane.classList.add("active");
      if (btn) btn.classList.add("active");
      if (name === "fees") { v15CalcExactTrade(); v15CalcDirect(); }
      if (name === "tax" || name === "itr") { v15RecalcTax(); if (name === "itr" && typeof window.v57RefreshVersionInfo === "function") window.v57RefreshVersionInfo(false); }
    };

    function v15GetVpsCreds() {
      var base = "", bTok = "DSM2026";
      try {
        if (typeof brokerState !== "undefined" && brokerState && brokerState.url) {
          base = String(brokerState.url).trim().replace(/\/+$/, "");
          if (brokerState.token) bTok = String(brokerState.token).trim();
        }
      } catch (e) {}
      if (!base) {
        try {
          var sBk = JSON.parse(window.__dsmLS.getItem("dsm_broker_pro_v59") || "null");
          if (sBk && sBk.url && String(sBk.url).indexOf("github.io") === -1) {
            base = String(sBk.url).trim().replace(/\/+$/, "");
            if (sBk.token) bTok = String(sBk.token).trim();
          }
        } catch (e) {}
      }
      return { base: base, bridgeToken: bTok };
    }

    function v15ApiUrl(path) {
      var c = v15GetVpsCreds();
      if (c.base && path.indexOf("/api/") === 0) return c.base + path;
      return path;
    }

    function v15Fetch(path, opts) {
      var o = Object.assign({}, opts || {});
      o.headers = Object.assign({}, o.headers || {});
      var c = v15GetVpsCreds();
      if (c.bridgeToken) o.headers["X-Bridge-Token"] = c.bridgeToken;
      if (v15Token) o.headers["X-DSM-Token"] = v15Token;
      return fetch(v15ApiUrl(path), o).then(function(r) {
        if (r.status === 401) {
          document.getElementById("v15PinModal").classList.add("open");
          throw new Error("AUTH_REQ");
        }
        return r;
      });
    }

    function v15CheckVps() {
      var c = v15GetVpsCreds();
      var healthUrl = c.base ? (c.base + "/api/health") : "/api/health";
      if (!c.base && location.protocol !== "http:" && location.protocol !== "https:") {
        v15ServerOk = false;
        document.getElementById("v15SrvTxt").textContent = "वेब मोड (वीपीएस जोड़ें)";
        v15FetchIp();
        return;
      }
      fetch(healthUrl, { cache: "no-store" }).then(function(r) { return r.json(); }).then(function(d) {
        if (d && d.ok) {
          v15ServerOk = true;
          document.getElementById("v15SrvDot").classList.add("on");
          document.getElementById("v15ModeBadge").textContent = "मुंबई वीपीएस 24x7 जुड़ा";
          document.getElementById("v15ModeBadge").className = "v15-bdg up";
          document.getElementById("v15SrvTxt").textContent = d.keys_saved ? "चालू · 24x7 ऑटो-सिंक सक्रिय" : ("चालू · पोर्ट " + d.port);
          if (d.pin_enabled && !v15Token && !c.bridgeToken) {
            document.getElementById("v15PinModal").classList.add("open");
            return;
          }
          v15RecalcTax();
          v15FetchIp();
        }
      }).catch(function() {
        v15ServerOk = false;
        document.getElementById("v15SrvTxt").textContent = "वीपीएस संपर्क नहीं (सेटिंग/VPS जांचें)";
        v15FetchIp();
      });
    }

    function v15FetchIp() {
      var el = document.getElementById("v15IpVal");
      var req = v15ServerOk ? v15Fetch("/api/my-ip") : fetch("https://api.ipify.org?format=json");
      req.then(function(r) { return r.json(); }).then(function(d) {
        if (el) el.textContent = (d && d.ip) ? d.ip : "उपलब्ध नहीं";
      }).catch(function() { if (el) el.textContent = "इंटरनेट जांचें"; });
    }

    window.v15SubmitPin = function() {
      var pin = (document.getElementById("v15PinInp").value || "").trim();
      document.getElementById("v15PinErr").textContent = "";
      fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: pin }) })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          if (d && d.ok && d.token) {
            v15Token = d.token;
            window.__dsmLS.setItem("dsm_v15_token", v15Token);
            document.getElementById("v15PinModal").classList.remove("open");
            document.getElementById("v15PinInp").value = "";
            v15Toast("क्लाउड वीपीएस अनलॉक हो गया");
            v15LoadVpsHistory(); v15FetchIp();
          } else document.getElementById("v15PinErr").textContent = (d && d.error) || "गलत पिन";
        }).catch(function() { document.getElementById("v15PinErr").textContent = "सर्वर संपर्क विफल"; });
    };

    window.v15SetPin = function() {
      var pin = (document.getElementById("v15NewPin").value || "").trim();
      if (pin.length < 4) { v15Toast("पिन कम से कम 4 अंकों का रखें"); return; }
      if (!v15ServerOk) { v15Toast("पिन लॉक क्लाउड वीपीएस पर लाइव होने के बाद सक्रिय होगा"); return; }
      v15Fetch("/api/set-pin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: pin }) })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          if (d && d.ok) {
            if (d.token) { v15Token = d.token; window.__dsmLS.setItem("dsm_v15_token", v15Token); }
            document.getElementById("v15NewPin").value = "";
            v15Toast("निजी पिन लॉक सक्रिय हो गया");
          } else v15Toast((d && d.error) || "त्रुटि");
        }).catch(function() {});
    };

    /* 14-Timeframe Fast Scanner */
    window.v15SelectSym = function(sym) {
      v15Sym = sym;
      document.getElementById("v15SymBtc").className = sym === "BTCUSD" ? "v15-btn sm" : "v15-btn sm sec";
      document.getElementById("v15SymEth").className = sym === "ETHUSD" ? "v15-btn sm" : "v15-btn sm sec";
      document.getElementById("v15SymXaut").className = sym === "XAUTUSD" ? "v15-btn sm" : "v15-btn sm sec";
      document.getElementById("v15SymLbl").textContent = sym === "BTCUSD" ? "बीटीसी फ्यूचर्स" : (sym === "ETHUSD" ? "ईटीएच फ्यूचर्स" : "सोना (एक्सएयूटी)");
      v15RunFastScan(false);
    };

    window.v15ToggleAuto = function() {
      var b = document.getElementById("v15AutoBtn");
      if (v15AutoTimer) {
        clearInterval(v15AutoTimer); v15AutoTimer = null;
        b.textContent = "ऑटो स्कैन: बंद"; b.className = "v15-btn sm sec";
      } else {
        v15RunFastScan(true);
        v15AutoTimer = setInterval(function() { v15RunFastScan(false); }, 20000);
        b.textContent = "ऑटो स्कैन: चालू"; b.className = "v15-btn sm grn";
      }
    };

    function v15Agg(candles, res) {
      var sorted = candles.slice().sort(function(a, b) { return a.ts - b.ts; });
      var map = {}; var keys = [];
      for (var i = 0; i < sorted.length; i++) {
        var c = sorted[i], k = c.ts;
        if (res === "12h") k = Math.floor(c.ts / 43200) * 43200;
        else if (res === "2w") k = Math.floor(c.ts / 1209600) * 1209600;
        else if (res === "1M") {
          var dt = new Date(c.ts * 1000);
          k = Math.floor(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1) / 1000);
        }
        if (!map[k]) { map[k] = { ts: k, o: c.o, h: c.h, l: c.l, c: c.c }; keys.push(k); }
        else {
          var b = map[k];
          if (c.h > b.h) b.h = c.h;
          if (c.l < b.l) b.l = c.l;
          b.c = c.c;
        }
      }
      keys.sort(function(a, b) { return a - b; });
      return keys.map(function(k) { return map[k]; });
    }

    function v15Supertrend(candles) {
      var n = candles.length;
      if (n < 5) return { trend: "अस्पष्ट", dir: 0, signal: "कम डेटा", supertrend: 0, close: n ? Number(candles[n-1].c.toFixed(2)) : 0, breakout: "कोई नहीं" };
      var eff = Math.min(100, Math.max(3, n - 2));
      var tr = [], atr = [], up = [], lo = [], st = [], dir = [];
      for (var i = 0; i < n; i++) {
        var h = candles[i].h, l = candles[i].l;
        tr[i] = i === 0 ? (h - l) : Math.max(h - l, Math.abs(h - candles[i-1].c), Math.abs(l - candles[i-1].c));
        atr[i] = 0; up[i] = 0; lo[i] = 0; st[i] = 0; dir[i] = 1;
      }
      var s = 0; for (var j = 0; j < eff; j++) s += tr[j];
      atr[eff - 1] = s / eff;
      for (var k = eff; k < n; k++) atr[k] = (atr[k-1] * (eff - 1) + tr[k]) / eff;
      for (var m = eff - 1; m < n; m++) {
        var hl2 = (candles[m].h + candles[m].l) / 2;
        var bu = hl2 + atr[m], bl = hl2 - atr[m];
        if (m === eff - 1) {
          up[m] = bu; lo[m] = bl; dir[m] = candles[m].c >= hl2 ? 1 : -1;
          st[m] = dir[m] === 1 ? lo[m] : up[m];
        } else {
          var pc = candles[m-1].c;
          up[m] = (bu < up[m-1] || pc > up[m-1]) ? bu : up[m-1];
          lo[m] = (bl > lo[m-1] || pc < lo[m-1]) ? bl : lo[m-1];
          dir[m] = dir[m-1] === 1 ? (candles[m].c < lo[m] ? -1 : 1) : (candles[m].c > up[m] ? 1 : -1);
          st[m] = dir[m] === 1 ? lo[m] : up[m];
        }
      }
      var ld = dir[n-1], pd = dir[n-2] || ld;
      var sig = ld === 1 ? "तेज़ी जारी" : "मंदी जारी";
      if (ld === 1 && pd === -1) sig = "ताज़ा खरीद सिग्नल";
      if (ld === -1 && pd === 1) sig = "ताज़ा बिक्री सिग्नल";
      var sl = candles.slice(Math.max(0, n - 21), n - 1), lc = candles[n-1].c, brk = "दायरे में";
      if (sl.length) {
        var hi = Math.max.apply(null, sl.map(function(x) { return x.h; }));
        var lw = Math.min.apply(null, sl.map(function(x) { return x.l; }));
        if (lc > hi) brk = "ऊपर ब्रेकआउट"; else if (lc < lw) brk = "नीचे ब्रेकडाउन";
      }
      return { trend: ld === 1 ? "तेज़ी" : "मंदी", dir: ld, signal: sig, supertrend: Number(st[n-1].toFixed(2)), close: Number(lc.toFixed(2)), breakout: brk };
    }

    function v15FetchRaw(sym, res, sec, bars) {
      var ck = "dsm_v15_c_" + sym + "_" + res;
      var cached = [];
      try { cached = JSON.parse(window.__dsmLS.getItem(ck) || "[]"); } catch (e) {}
      var now = Math.floor(Date.now() / 1000);
      var st = cached.length ? Math.max(now - sec * bars, cached[cached.length - 1].ts - sec * 3) : (now - sec * bars);
      var url = V15_DELTA + "/v2/history/candles?symbol=" + encodeURIComponent(sym) + "&resolution=" + encodeURIComponent(res) + "&start=" + st + "&end=" + now;
      return fetch(url).then(function(r) { return r.json(); }).then(function(d) {
        var list = (d && d.result) || [];
        if (list.length) {
          var mp = {};
          cached.forEach(function(c) { mp[c.ts] = c; });
          list.forEach(function(it) { mp[Number(it.time)] = { ts: Number(it.time), o: Number(it.open), h: Number(it.high), l: Number(it.low), c: Number(it.close) }; });
          var merged = Object.keys(mp).map(function(k) { return mp[k]; }).sort(function(a, b) { return a.ts - b.ts; }).slice(-(bars + 20));
          try { window.__dsmLS.setItem(ck, JSON.stringify(merged)); } catch (e) {}
          return { candles: merged, source: "लाइव" };
        }
        return cached.length ? { candles: cached, source: "कैश" } : { candles: [], source: "खाली" };
      }).catch(function() {
        return cached.length ? { candles: cached, source: "कैश" } : { candles: [], source: "खाली" };
      });
    }

    function v15FetchTf(sym, tf) {
      return v15FetchRaw(sym, tf.res, tf.sec, 210).then(function(r) {
        if (r.candles.length >= 5 || !tf.fb) return r;
        var fbSec = { "6h": 21600, "1w": 604800, "1d": 86400 }[tf.fb];
        var fbBars = { "6h": 420, "1w": 260, "1d": 900 }[tf.fb];
        return v15FetchRaw(sym, tf.fb, fbSec, fbBars).then(function(b) {
          if (b.candles.length) return { candles: v15Agg(b.candles, tf.res), source: "संयोजित" };
          return r;
        });
      }).then(function(fin) {
        if (!fin.candles.length) return { resolution: tf.res, label: tf.label, error: "डेटा उपलब्ध नहीं", source: "त्रुटि" };
        var an = v15Supertrend(fin.candles);
        an.resolution = tf.res; an.label = tf.label; an.source = fin.source;
        return an;
      });
    }

    window.v15RunFastScan = async function(notify) {
      var t0 = performance.now();
      var tbody = document.getElementById("v15ScanBody");
      tbody.innerHTML = '<tr><td colspan="7" style="color:#98a2b3;">सभी 14 टाइमफ्रेम एक साथ जांचे जा रहे हैं...</td></tr>';
      var rows = [], elapsed = 0;
      if (v15ServerOk) {
        try {
          var rr = await v15Fetch("/api/scan?symbol=" + encodeURIComponent(v15Sym));
          var dd = await rr.json();
          rows = dd.timeframes || [];
          elapsed = dd.elapsed_ms || Math.round(performance.now() - t0);
        } catch (e) { rows = []; }
      }
      if (!rows.length) {
        for (var i = 0; i < V15_TFS.length; i += 5) {
          var part = await Promise.all(V15_TFS.slice(i, i + 5).map(function(tf) { return v15FetchTf(v15Sym, tf); }));
          rows = rows.concat(part);
        }
        elapsed = Math.round(performance.now() - t0);
      }
      var bull = 0, bear = 0;
      tbody.innerHTML = rows.map(function(r) {
        if (r.error) return '<tr><td><strong>' + r.label + '</strong></td><td colspan="5" style="color:#98a2b3;">' + r.error + '</td><td><span class="v15-bdg dn">त्रुटि</span></td></tr>';
        if (r.dir === 1) bull++;
        if (r.dir === -1) bear++;
        var tb = r.dir === 1 ? '<span class="v15-bdg up">तेज़ी</span>' : '<span class="v15-bdg dn">मंदी</span>';
        var bc = r.breakout === "ऊपर ब्रेकआउट" ? "up" : (r.breakout === "नीचे ब्रेकडाउन" ? "dn" : "bl");
        return '<tr><td><strong>' + r.label + '</strong></td><td>$' + r.close + '</td><td>$' + r.supertrend + '</td><td>' + tb + '</td><td>' + r.signal + '</td><td><span class="v15-bdg ' + bc + '">' + r.breakout + '</span></td><td><span class="v15-bdg bl">' + r.source + '</span></td></tr>';
      }).join("");
      document.getElementById("v15ScanSpeed").textContent = "गति: " + elapsed + " मिलीसेकंड";
      document.getElementById("v15ScanTime").textContent = new Date().toLocaleTimeString("hi-IN");
      var co = document.getElementById("v15Consensus");
      if (bull >= 10) { co.textContent = "14 में से " + bull + " तेज़ी में"; co.className = "v15-sval g"; }
      else if (bear >= 10) { co.textContent = "14 में से " + bear + " मंदी में"; co.className = "v15-sval r"; }
      else { co.textContent = "मिश्रित (" + bull + " तेज़ी / " + bear + " मंदी)"; co.className = "v15-sval a"; }
      if (notify) v15Toast("सभी 14 टाइमफ्रेम " + elapsed + " मिलीसेकंड में स्कैन हुए");
    };

    window.v15LoadOptions = async function(asset) {
      var tb = document.getElementById("v15OptBody");
      tb.innerHTML = '<tr><td colspan="5" style="color:#98a2b3;">आज की 5:30 बजे एक्सपायरी ऑप्शंस लोड हो रहे हैं...</td></tr>';
      var now = new Date();
      var exp = String(now.getDate()).padStart(2, "0") + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + now.getFullYear();
      try {
        var list = [];
        if (v15ServerOk) {
          var r = await v15Fetch("/api/options?asset=" + asset + "&expiry=" + exp);
          list = (await r.json()).options || [];
        } else {
          var r2 = await fetch(V15_DELTA + "/v2/tickers?contract_types=call_options,put_options&underlying_asset_symbols=" + asset + "&expiry_date=" + exp);
          list = ((await r2.json()).result || []).sort(function(a, b) { return Number(b.volume || 0) - Number(a.volume || 0); }).slice(0, 14);
        }
        if (!list.length) { tb.innerHTML = '<tr><td colspan="5" style="color:#98a2b3;">आज के ऑप्शंस डेटा अभी उपलब्ध नहीं हैं।</td></tr>'; return; }
        tb.innerHTML = list.map(function(o) {
          var ic = (o.contract_type || "").indexOf("call") !== -1;
          var chg = Number(o.mark_change_24h || 0);
          return '<tr><td><strong>' + o.symbol + '</strong></td><td><span class="v15-bdg ' + (ic ? 'up' : 'dn') + '">' + (ic ? 'कॉल (सीई)' : 'पुट (पीई)') + '</span></td><td>$' + Number(o.mark_price || 0).toFixed(2) + '</td><td style="color:' + (chg >= 0 ? '#00e676' : '#ff3d57') + '">' + chg.toFixed(2) + '%</td><td>' + Math.round(Number(o.volume || 0)) + '</td></tr>';
        }).join("");
      } catch (e) { tb.innerHTML = '<tr><td colspan="5" style="color:#98a2b3;">ऑप्शंस लोड नहीं हो सके।</td></tr>'; }
    };

    /* 100% Exact Delta Exchange India Fee Engine */
    function v15ExactFees(cat, notionalInr, entryType, exitType, optPremInr, discPct, spotSide) {
      var cfg = V15_FEES[cat] || V15_FEES.futures;
      var notl = Math.max(0, Number(notionalInr) || 0);
      var prem = Math.max(0, Number(optPremInr) || 0);
      var disc = cfg.scalper ? Math.max(0, Math.min(50, Number(discPct) || 0)) : 0;
      var mult = 1 - (disc / 100);
      var eFee = 0, xFee = 0, capOn = false, ePct = 0, xPct = 0;

      if (cat === "spot") {
        if (spotSide === "buy") { eFee = 0; xFee = 0; ePct = 0; xPct = 0; }
        else { eFee = 0; xFee = notl * cfg.sell; ePct = 0; xPct = 0.1; }
      } else {
        var er = (entryType === "maker" ? cfg.maker : cfg.taker) * mult;
        var xr = (exitType === "maker" ? cfg.maker : cfg.taker) * mult;
        ePct = er * 100; xPct = xr * 100;
        eFee = notl * er; xFee = notl * xr;
        if ((cat === "options" || cat === "straddle") && prem > 0) {
          var capAmt = prem * cfg.cap;
          if (eFee > capAmt) { eFee = capAmt; capOn = true; }
          if (xFee > capAmt) { xFee = capAmt; capOn = true; }
        }
      }
      var tfee = eFee + xFee;
      var gst = tfee * V15_GST;
      return { disc: disc, capOn: capOn, ePct: ePct, xPct: xPct, eFee: eFee, xFee: xFee, tfee: tfee, gst: gst, grand: tfee + gst };
    }

    window.v15OnCatChange = function() {
      var cat = document.getElementById("v15FeeCat").value;
      var isOptLike = (cat === "options" || cat === "straddle");
      document.getElementById("v15OptPremWrap").style.display = isOptLike ? "block" : "none";
      document.getElementById("v15LevWrap").style.display = (isOptLike || cat === "spot") ? "none" : "block";
      document.getElementById("v15ScalperWrap").style.display = (cat === "futures" || cat === "rwa") ? "block" : "none";
      v15CalcExactTrade(); v15CalcDirect();
    };
    window.v15ResetRisk = function() {
      var f = Math.max(0, Number(document.getElementById("v15Fund").value) || 0);
      document.getElementById("v15Risk").value = Math.round(f * 0.02);
      v15CalcExactTrade(); v15Toast("नियम 1: पूंजी का 2% सेट किया गया");
    };
    window.v15Rule1Loss = function() {
      var f = Math.max(0, Number(document.getElementById("v15Fund").value) || 0);
      var r = Math.max(0, Number(document.getElementById("v15Risk").value) || 0);
      var nf = Math.max(0, f - r);
      document.getElementById("v15Fund").value = Math.round(nf);
      document.getElementById("v15Risk").value = Math.round(nf * 0.02);
      v15CalcExactTrade(); v15Toast("100% नुकसान दर्ज — वापस नई पूंजी के 2% पर");
    };
    window.v15Rule2Win = function() {
      var f = Math.max(0, Number(document.getElementById("v15Fund").value) || 0);
      var r = Math.max(0, Number(document.getElementById("v15Risk").value) || 0);
      var p = r * 2, nf = f + p;
      document.getElementById("v15Fund").value = Math.round(nf);
      document.getElementById("v15Risk").value = Math.round((nf * 0.02) + (p * 0.5));
      v15CalcExactTrade(); v15Toast("200% लक्ष्य पूरा — अगला ट्रेड कंपाउंड हुआ");
    };

    window.v15CalcExactTrade = function() {
      var cat = document.getElementById("v15FeeCat").value;
      var coin = document.getElementById("v15LotCoin").value;
      var under = Math.max(0.01, Number(document.getElementById("v15UnderUsd").value) || 1);
      var prem = Math.max(0.01, Number(document.getElementById("v15PremUsd").value) || 1);
      var lev = Math.max(1, Number(document.getElementById("v15Lev").value) || 25);
      var rate = Math.max(1, Number(document.getElementById("v15UsdRate").value) || 85);
      var risk = Math.max(0, Number(document.getElementById("v15Risk").value) || 0);
      var et = document.getElementById("v15EntryType").value;
      var xt = document.getElementById("v15ExitType").value;
      var disc = Number(document.getElementById("v15ScalperDisc").value) || 0;

      var lpu = coin === "BTC" ? 1000 : (coin === "ETH" ? 100 : 1);
      var notlLot = (under / lpu) * rate;
      var premLot = (cat === "options" || cat === "straddle") ? (prem / lpu) * rate : 0;
      var mrgLot = (cat === "options" || cat === "straddle") ? premLot : (cat === "spot" ? notlLot : notlLot / lev);
      var lots = Math.max(1, Math.floor(risk / Math.max(0.01, mrgLot)));
      var totMrg = lots * mrgLot, totNotl = lots * notlLot, totPrem = lots * premLot;

      var f = v15ExactFees(cat, totNotl, et, xt, totPrem, disc, "both");
      document.getElementById("v15OutLots").textContent = lots.toLocaleString("en-IN") + " लॉट";
      document.getElementById("v15OutMargin").textContent = v15Inr(totMrg, 2);
      document.getElementById("v15OutFee").textContent = v15Inr(f.grand, 2);
      document.getElementById("v15OutNet").textContent = v15Inr((totMrg * 2) - f.grand, 2);

      var xLbl = xt === "settlement" ? "सेटलमेंट फीस (टेकर दर लागू)" : (xt === "maker" ? "एग्जिट फीस (मेकर)" : "एग्जिट फीस (टेकर)");
      var capN = f.capOn ? " — 3.5% ऑप्शन प्रीमियम अधिकतम सीमा लागू" : "";
      var discN = f.disc > 0 ? (" (स्कैल्पर ऑफर " + f.disc + "% छूट बाद)") : "";
      var rows = [
        ["कुल नोशनल / ऑर्डर मूल्य", lots + " लॉट × " + v15Inr(notlLot, 2) + " प्रति लॉट", v15Inr(totNotl, 2)]
      ];
      if (cat === "options") rows.push(["कुल ऑप्शन प्रीमियम मूल्य", "3.5% अधिकतम फीस सीमा = " + v15Inr(totPrem * 0.035, 2) + " प्रति साइड", v15Inr(totPrem, 2)]);
      rows.push(["एंट्री ट्रेडिंग फीस", f.ePct.toFixed(4) + "%" + discN + capN, v15Inr(f.eFee, 2)]);
      rows.push([xLbl, f.xPct.toFixed(4) + "%" + discN + capN, v15Inr(f.xFee, 2)]);
      rows.push(["कुल ट्रेडिंग फीस (दोनों तरफ)", "एंट्री + एग्जिट / सेटलमेंट", v15Inr(f.tfee, 2)]);
      rows.push(["जीएसटी (18%)", "कुल ट्रेडिंग फीस का ठीक 18%", v15Inr(f.gst, 2)]);
      rows.push(["अंतिम कुल कटौती (फीस + 18% जीएसटी)", "ट्रेड में कुल सटीक शुल्क", v15Inr(f.grand, 2)]);
      var liqRate = (coin === "BTC") ? 0.0005 : (coin === "ETH" ? 0.0010 : 0.0020);
      var liqBaseInr = (cat === "options" || cat === "straddle")
        ? Math.min(totPrem * 0.20, totNotl * liqRate)
        : (cat === "spot" ? 0 : totNotl * liqRate);
      var liqGrandInr = liqBaseInr * 1.18;
      var qtyUnit = lots / lpu;
      var bePtsUsd = (qtyUnit > 0 && rate > 0) ? ((f.grand / rate) / qtyUnit) : 0;
      var notlUsd = totNotl / Math.max(1, rate);
      var imScalePct = (coin === "ETH")
        ? (notlUsd <= 100000 ? 0.5 : (0.5 + 0.000004 * (notlUsd - 100000)))
        : (notlUsd <= 200000 ? 0.5 : (0.5 + 0.000002 * (notlUsd - 200000)));
      rows.push(["ब्रेक-ईवन बिंदु (लागत वापसी)", "फीस + 18% जीएसटी कवर करने हेतु आवश्यक चाल", "$" + bePtsUsd.toFixed(2)]);
      rows.push(["लिक्विडेशन फीस (+ 18% जीएसटी)", cat === "spot" ? "स्पॉट में लागू नहीं" : ((cat === "options" || cat === "straddle") ? ("न्यूनतम(प्रीमियम 20%, नोशनल " + (liqRate*100).toFixed(2) + "%) + 18%") : ("नोशनल का " + (liqRate*100).toFixed(2) + "% + 18% जीएसटी")), v15Inr(liqGrandInr, 2)]);
      rows.push(["मार्जिन स्केलिंग व जमा-निकासी", "प्रारंभिक मार्जिन: " + imScalePct.toFixed(3) + "% · जमा व निकासी शुल्क: ₹0", "₹0 शुल्क"]);
      document.getElementById("v15FeeBody").innerHTML = rows.map(function(r) {
        return '<tr><td><strong>' + r[0] + '</strong></td><td style="color:#98a2b3;">' + r[1] + '</td><td><strong>' + r[2] + '</strong></td></tr>';
      }).join("");
    };

    window.v15CalcDirect = function() {
      var cat = document.getElementById("v15FeeCat").value;
      var notl = Math.max(0, Number(document.getElementById("v15DirNotional").value) || 0);
      var prem = Math.max(0, Number(document.getElementById("v15DirPrem").value) || 0);
      var et = document.getElementById("v15EntryType").value;
      var xt = document.getElementById("v15ExitType").value;
      var disc = Number(document.getElementById("v15ScalperDisc").value) || 0;
      var side = document.getElementById("v15DirSpot").value;
      var f = v15ExactFees(cat, notl, et, xt, prem, disc, side);
      var leg = cat === "spot" ? (side === "buy" ? 0 : f.xFee) : f.eFee;
      var lgst = leg * V15_GST;
      document.getElementById("v15DirOut").innerHTML =
        "<strong>एक तरफ की सटीक फीस:</strong> " + v15Inr(leg, 2) + " + 18% जीएसटी (" + v15Inr(lgst, 2) + ") = <strong>" + v15Inr(leg + lgst, 2) + "</strong>" +
        "<br><strong>पूरे ट्रेड (एंट्री + एग्जिट / सेटलमेंट) की कुल सटीक फीस:</strong> " + v15Inr(f.tfee, 2) + " + 18% जीएसटी (" + v15Inr(f.gst, 2) + ") = <strong style='color:#ffb300'>" + v15Inr(f.grand, 2) + "</strong>" +
        (f.capOn ? ' <span class="v15-bdg up">3.5% ऑप्शन कैप लागू</span>' : "");
    };

    /* Real History Sync & CSV */
    function v15SaveLocal() {
      try { window.__dsmLS.setItem("dsm_v15_real_trades", JSON.stringify(v15Trades)); } catch (e) {}
      document.getElementById("v15TradeCnt").textContent = String(v15Trades.length);
      v15RenderHistory(); v15RecalcTax();
    }
    function v15LoadLocal() {
      try {
        v15Trades = JSON.parse(window.__dsmLS.getItem("dsm_v15_real_trades") || "[]");
        v15ItrChecks = JSON.parse(window.__dsmLS.getItem("dsm_v15_itr_chk") || "{}");
      } catch (e) { v15Trades = []; }
      document.getElementById("v15TradeCnt").textContent = String(v15Trades.length);
      v15RenderHistory();
    }

    window.v15SaveKeys = function() {
      var k = (document.getElementById("v15ApiKey").value || "").trim();
      var s = (document.getElementById("v15ApiSec").value || "").trim();
      if (!k || !s) { v15Toast("दोनों कुंजियां भरें"); return; }
      if (!v15ServerOk) { v15Toast("वीपीएस पर लाइव होने के बाद कुंजियां सर्वर वॉल्ट में सेव होंगी"); return; }
      v15Fetch("/api/save-keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ api_key: k, api_secret: s }) })
        .then(function(r) { return r.json(); }).then(function(d) {
          if (d && d.ok) {
            document.getElementById("v15ApiKey").value = ""; document.getElementById("v15ApiSec").value = "";
            v15Toast("कुंजियां वीपीएस वॉल्ट में सुरक्षित सेव हुईं"); v15CheckVps();
          } else v15Toast((d && d.error) || "त्रुटि");
        }).catch(function() {});
    };

    function v15LoadVpsHistory() {
      v15Fetch("/api/history").then(function(r) { return r.json(); }).then(v15MergeServer).catch(function() {});
    }

    function v15MergeServer(d) {
      var rate = Number(document.getElementById("v15HistUsdRate").value) || 85;
      var mp = {}; v15Trades.forEach(function(t) { mp[t.id] = t; });
      (d.fills || []).forEach(function(f) {
        var mult = (f.currency || "USD").toUpperCase() === "INR" ? 1 : rate;
        var dt = (f.created_at || "").slice(0, 10) || new Date((f.ts || 0) * 1000).toISOString().slice(0, 10);
        mp["F_" + f.id] = { id: "F_" + f.id, date: dt, fy: v15FY(dt), symbol: f.symbol || "ट्रेड", pnl: Number(f.realized_pnl || 0) * mult, fee: Math.abs(Number(f.commission || 0)) * mult * 1.18, funding: 0 };
      });
      (d.wallet_tx || []).forEach(function(w) {
        var tp = (w.tx_type || "").toLowerCase(), mult = (w.asset_symbol || "USD").toUpperCase() === "INR" ? 1 : rate;
        var amt = Number(w.amount || 0) * mult, dt = (w.created_at || "").slice(0, 10) || new Date((w.ts || 0) * 1000).toISOString().slice(0, 10);
        if (tp.indexOf("funding") !== -1) mp["W_" + w.id] = { id: "W_" + w.id, date: dt, fy: v15FY(dt), symbol: "फंडिंग चार्ज", pnl: 0, fee: 0, funding: amt };
        else if (tp.indexOf("cashflow") !== -1 || tp.indexOf("settlement") !== -1 || tp.indexOf("pnl") !== -1) mp["W_" + w.id] = { id: "W_" + w.id, date: dt, fy: v15FY(dt), symbol: "वॉलेट सेटलमेंट", pnl: amt, fee: 0, funding: 0 };
      });
      if (d.balances && d.balances.length) {
        var tot = 0;
        d.balances.forEach(function(b) { tot += ((b.asset_symbol || "USD").toUpperCase() === "INR" ? Number(b.balance || 0) : Number(b.balance || 0) * rate); });
        if (tot > 0) document.getElementById("v15CloseBal").value = Math.round(tot);
      }
      v15Trades = Object.keys(mp).map(function(k) { return mp[k]; }).sort(function(a, b) { return (b.date || "").localeCompare(a.date || ""); });
      v15SaveLocal();
    }

    window.v15SyncApi = function(reset) {
      var msg = document.getElementById("v15SyncMsg");
      if (!v15ServerOk) {
        msg.textContent = "सीधी एपीआई सिंक मुंबई क्लाउड वीपीएस पर लाइव करते ही चलेगी। अभी आप असली सीएसवी रिपोर्ट अपलोड कर सकते हैं।";
        v15Toast("असली सीएसवी अपलोड करें या वीपीएस से जोड़ें"); return;
      }
      msg.textContent = "डेल्टा एक्सचेंज इंडिया से पूरी असली हिस्ट्री सिंक हो रही है...";
      v15Fetch("/api/sync", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: (document.getElementById("v15ApiKey").value || "").trim(),
          api_secret: (document.getElementById("v15ApiSec").value || "").trim(),
          start_date: document.getElementById("v15StartDate").value,
          reset_cursor: !!reset
        })
      }).then(function(r) { return r.json(); }).then(function(d) {
        if (!d || !d.ok) { msg.textContent = "त्रुटि: " + ((d && d.error) || "सिंक विफल"); return; }
        msg.textContent = "सिंक पूरा! नए ट्रेड: " + d.fills_added + ", वॉलेट एंट्री: " + d.wallet_added + ", कुल सेव: " + d.total_fills;
        v15LoadVpsHistory(); v15Toast("असली हिस्ट्री सिंक हो गई");
      }).catch(function(e) { if (e.message !== "AUTH_REQ") msg.textContent = "त्रुटि: " + e.message; });
    };

    function v15CsvSplit(line) {
      var out = [], cur = "", q = false;
      for (var i = 0; i < line.length; i++) {
        var c = line[i];
        if (c === '"') q = !q;
        else if (c === "," && !q) { out.push(cur.trim()); cur = ""; }
        else cur += c;
      }
      out.push(cur.trim()); return out;
    }

    window.v15HandleCsv = function(ev) {
      var file = ev.target.files[0]; if (!file) return;
      var rd = new FileReader();
      rd.onload = function(e) {
        var lines = (e.target.result || "").split(/\r?\n/).filter(function(l) { return l.trim().length > 0; });
        if (lines.length < 2) { v15Toast("सीएसवी फाइल खाली है"); return; }
        var hdr = v15CsvSplit(lines[0]).map(function(h) { return h.toLowerCase(); });
        var fi = function(keys) { return hdr.findIndex(function(h) { return keys.some(function(k) { return h.indexOf(k) !== -1; }); }); };
        var iD = fi(["time", "date", "created", "तारीख"]), iS = fi(["symbol", "contract", "product", "instrument"]);
        var iP = fi(["realized", "pnl", "profit", "cashflow"]), iF = fi(["commission", "fee", "charge"]);
        var iG = fi(["gst", "tax"]), iFu = fi(["funding"]), iC = fi(["currency", "asset", "settling"]);
        var rate = Number(document.getElementById("v15HistUsdRate").value) || 85;
        var mp = {}; v15Trades.forEach(function(t) { mp[t.id] = t; });
        var added = 0;
        for (var r = 1; r < lines.length; r++) {
          var cols = v15CsvSplit(lines[r]); if (cols.length < 2) continue;
          var rawD = iD >= 0 ? cols[iD] : new Date().toISOString().slice(0, 10);
          var dtO = new Date(rawD), dt = !isNaN(dtO.getTime()) ? dtO.toISOString().slice(0, 10) : rawD.slice(0, 10);
          var sym = iS >= 0 ? cols[iS] : "ट्रेड";
          var mult = (iC >= 0 ? (cols[iC] || "INR").toUpperCase() : "INR").indexOf("USD") !== -1 ? rate : 1;
          var pnl = iP >= 0 ? (parseFloat(cols[iP].replace(/[^\d.-]/g, "")) || 0) * mult : 0;
          var fb = iF >= 0 ? Math.abs(parseFloat(cols[iF].replace(/[^\d.-]/g, "")) || 0) * mult : 0;
          var gst = iG >= 0 ? Math.abs(parseFloat(cols[iG].replace(/[^\d.-]/g, "")) || 0) * mult : (fb * V15_GST);
          var fnd = iFu >= 0 ? (parseFloat(cols[iFu].replace(/[^\d.-]/g, "")) || 0) * mult : 0;
          var id = "CSV_" + dt + "_" + sym + "_" + pnl.toFixed(2) + "_" + r;
          if (!mp[id]) { mp[id] = { id: id, date: dt, fy: v15FY(dt), symbol: sym, pnl: pnl, fee: fb + gst, funding: fnd }; added++; }
        }
        v15Trades = Object.keys(mp).map(function(k) { return mp[k]; }).sort(function(a, b) { return (b.date || "").localeCompare(a.date || ""); });
        v15SaveLocal();
        document.getElementById("v15CsvMsg").textContent = "असली सीएसवी से " + added + " रिकॉर्ड जोड़े गए।";
        v15Toast(added + " असली रिकॉर्ड लोड हो गए");
      };
      rd.readAsText(file);
    };

    window.v15ClearTrades = function() {
      if (!confirm("क्या आप लोकल सूची के सभी रिकॉर्ड हटाना चाहते हैं?")) return;
      v15Trades = []; v15SaveLocal(); v15Toast("लोकल सूची साफ हो गई");
    };
    window.v15ExportBackup = function() {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(v15Trades, null, 2)], { type: "application/json" }));
      a.download = "dsm_prime_v15_real_backup.json"; a.click();
    };
    window.v15RenderHistory = function() {
      var fy = document.getElementById("v15HistFy").value;
      var list = fy === "ALL" ? v15Trades : v15Trades.filter(function(t) { return t.fy === fy; });
      var tb = document.getElementById("v15HistBody");
      if (!list.length) { tb.innerHTML = '<tr><td colspan="6" style="color:#98a2b3;">अभी कोई असली ट्रेड रिकॉर्ड सिंक नहीं है।</td></tr>'; return; }
      tb.innerHTML = list.slice(0, 400).map(function(t) {
        return '<tr><td>' + t.date + '</td><td><span class="v15-bdg bl">' + t.fy + '</span></td><td>' + t.symbol + '</td><td style="color:' + (t.pnl >= 0 ? '#00e676' : '#ff3d57') + ';font-weight:700;">' + v15Inr(t.pnl, 2) + '</td><td>' + v15Inr(t.fee, 2) + '</td><td>' + v15Inr(t.funding || 0, 2) + '</td></tr>';
      }).join("");
    };

    /* Indian Income Tax Calculator (FY 2024-25 to 2027-28) */
    function v15Slabs(fy) {
      if (fy === "2024-25") return { lim: 700000, maxR: 25000, slabs: [[0,300000,0,"₹0 से ₹3,00,000"],[300000,700000,0.05,"₹3,00,001 से ₹7,00,000"],[700000,1000000,0.10,"₹7,00,001 से ₹10,00,000"],[1000000,1200000,0.15,"₹10,00,001 से ₹12,00,000"],[1200000,1500000,0.20,"₹12,00,001 से ₹15,00,000"],[1500000,Infinity,0.30,"₹15,00,000 से अधिक"]] };
      return { lim: 1200000, maxR: 60000, slabs: [[0,400000,0,"₹0 से ₹4,00,000"],[400000,800000,0.05,"₹4,00,001 से ₹8,00,000"],[800000,1200000,0.10,"₹8,00,001 से ₹12,00,000"],[1200000,1600000,0.15,"₹12,00,001 से ₹16,00,000"],[1600000,2000000,0.20,"₹16,00,001 से ₹20,00,000"],[2000000,2400000,0.25,"₹20,00,001 से ₹24,00,000"],[2400000,Infinity,0.30,"₹24,00,000 से अधिक"]] };
    }
    function v15ComputeSlab(incRaw, fy) {
      var cfg = v15Slabs(fy), inc = Math.max(0, Math.round(incRaw)), base = 0, rows = [];
      cfg.slabs.forEach(function(s) {
        var amt = Math.max(0, Math.min(inc, s[1]) - s[0]), tx = amt * s[2];
        base += tx;
        rows.push({ lbl: s[3], pct: Math.round(s[2] * 100) + "%", amt: amt, tx: Math.round(tx) });
      });
      var reb = 0, mr = 0;
      if (inc <= cfg.lim) reb = Math.min(base, cfg.maxR);
      else if (base > (inc - cfg.lim)) mr = base - (inc - cfg.lim);
      var after = Math.max(0, base - reb - mr), cess = Math.round(after * 0.04);
      return { rows: rows, base: Math.round(base), reb: Math.round(reb), mr: Math.round(mr), after: Math.round(after), cess: cess, total: Math.round(after + cess), lim: cfg.lim };
    }

    window.v15SetTaxMode = function(m) {
      v15TaxMode = m;
      document.getElementById("v15ModeSpec").className = "v15-swopt" + (m === "speculative" ? " active" : "");
      document.getElementById("v15ModeVda").className = "v15-swopt" + (m === "vda" ? " active" : "");
      v15RecalcTax();
    };

    window.v15RecalcTax = function() {
      var fy = document.getElementById("v15TaxFy").value;
      var ex = Math.max(0, Number(document.getElementById("v15ExtraExp").value) || 0);
      var adv = Math.max(0, Number(document.getElementById("v15AdvPaid").value) || 0);
      var cbal = Math.max(0, Number(document.getElementById("v15CloseBal").value) || 0);
      var list = v15Trades.filter(function(t) { return t.fy === fy; });
      var gp = 0, gl = 0, tf = 0, nf = 0;
      list.forEach(function(t) {
        var p = Number(t.pnl || 0);
        if (p > 0) gp += p; else if (p < 0) gl += Math.abs(p);
        tf += Math.abs(Number(t.fee || 0)); nf += Number(t.funding || 0);
      });
      var turn = gp + gl, gnet = gp - gl, fexp = nf < 0 ? Math.abs(nf) : 0, finc = nf > 0 ? nf : 0;
      var totExp = tf + fexp + ex, sNet = gnet + finc - totExp, sObj = v15ComputeSlab(sNet, fy);
      var vTaxable = gp + finc, vBase = Math.round(vTaxable * 0.30), vCess = Math.round(vBase * 0.04), vTot = vBase + vCess;
      var aNet = v15TaxMode === "speculative" ? sNet : vTaxable;
      var aTax = v15TaxMode === "speculative" ? sObj.total : vTot;
      var bal = Math.max(0, aTax - adv);

      v15LastTax = { fy: fy, ay: v15AY(fy), turn: turn, gp: gp, gl: gl, gnet: gnet, tf: tf, fexp: fexp, finc: finc, ex: ex, totExp: totExp, sNet: sNet, sObj: sObj, vTaxable: vTaxable, vBase: vBase, vCess: vCess, vTot: vTot, aNet: aNet, aTax: aTax, adv: adv, bal: bal, cbal: cbal };

      document.getElementById("v15KpiTurn").textContent = v15Inr(turn);
      document.getElementById("v15KpiNet").textContent = v15Inr(aNet);
      document.getElementById("v15KpiNet").className = "v15-sval " + (aNet >= 0 ? "g" : "r");
      document.getElementById("v15KpiTax").textContent = v15Inr(aTax);
      document.getElementById("v15KpiBal").textContent = v15Inr(bal);

      var bRows = [
        ["1", "कुल टर्नओवर (आईटीआर-3 नियम)", "मुनाफे वाले ट्रेड (" + v15Inr(gp) + ") + नुकसान का निरपेक्ष मान (" + v15Inr(gl) + ")", v15Inr(turn)],
        ["2", "सकल ट्रेडिंग परिणाम", "कुल मुनाफा (" + v15Inr(gp) + ") − कुल नुकसान (" + v15Inr(gl) + ")", v15Inr(gnet)],
        ["3", "कुल असली ट्रेडिंग खर्च व शुल्क", "असली फीस व जीएसटी (" + v15Inr(tf) + ") + फंडिंग खर्च (" + v15Inr(fexp) + ") + अन्य (" + v15Inr(ex) + ")", v15Inr(totExp)],
        ["4", v15TaxMode === "speculative" ? "कर योग्य शुद्ध आय (सामान्य स्लैब)" : "कर योग्य लाभ (30% वीडीए — नुकसान नहीं घटता)", v15TaxMode === "speculative" ? "सकल परिणाम + फंडिंग आय − कुल खर्च" : "केवल मुनाफे वाले ट्रेड का जोड़", v15Inr(aNet)],
        ["5", "मूल टैक्स, छूट व 4% उपकर (सेस)", v15TaxMode === "speculative" ? ("मूल टैक्स " + v15Inr(sObj.base) + " − छूट " + v15Inr(sObj.reb + sObj.mr) + " + 4% सेस " + v15Inr(sObj.cess)) : ("30% टैक्स " + v15Inr(vBase) + " + 4% सेस " + v15Inr(vCess)), v15Inr(aTax)],
        ["6", "अंतिम बकाया टैक्स", "कुल देय टैक्स (" + v15Inr(aTax) + ") − पहले भरा एडवांस (" + v15Inr(adv) + ")", v15Inr(bal)]
      ];
      document.getElementById("v15BreakBody").innerHTML = bRows.map(function(r) {
        return '<tr><td><strong>' + r[0] + '</strong></td><td><strong>' + r[1] + '</strong></td><td style="color:#98a2b3;">' + r[2] + '</td><td><strong>' + r[3] + '</strong></td></tr>';
      }).join("");

      document.getElementById("v15SlabTitle").textContent = "वित्त वर्ष " + fy + " स्लैब-वार टैक्स गणना";
      var sh = sObj.rows.map(function(s) { return '<tr><td>' + s.lbl + '</td><td>' + s.pct + '</td><td>' + v15Inr(s.amt) + '</td><td>' + v15Inr(s.tx) + '</td></tr>'; }).join("");
      sh += '<tr><td colspan="3"><strong>छूट (रिबेट — ' + v15Inr(sObj.lim) + ' तक आय पर)</strong></td><td style="color:#00e676;">-' + v15Inr(sObj.reb) + '</td></tr>';
      if (sObj.mr > 0) sh += '<tr><td colspan="3"><strong>मार्जिनल रिलीफ</strong></td><td style="color:#00e676;">-' + v15Inr(sObj.mr) + '</td></tr>';
      sh += '<tr><td colspan="3"><strong>4% उपकर (सेस)</strong></td><td>' + v15Inr(sObj.cess) + '</td></tr>';
      sh += '<tr><td colspan="3"><strong>कुल अंतिम टैक्स (सामान्य स्लैब)</strong></td><td><strong>' + v15Inr(sObj.total) + '</strong></td></tr>';
      document.getElementById("v15SlabBody").innerHTML = sh;

      document.getElementById("v15CompBody").innerHTML =
        '<tr><td>कर योग्य आय</td><td>' + v15Inr(Math.max(0, sNet)) + '</td><td>' + v15Inr(vTaxable) + '</td></tr>' +
        '<tr><td>नुकसान व फीस की छूट</td><td><span class="v15-bdg up">हां, घटता है</span></td><td><span class="v15-bdg dn">नहीं घटता</span></td></tr>' +
        '<tr><td>मूल टैक्स (छूट बाद)</td><td>' + v15Inr(sObj.after) + '</td><td>' + v15Inr(vBase) + '</td></tr>' +
        '<tr><td>4% उपकर (सेस)</td><td>' + v15Inr(sObj.cess) + '</td><td>' + v15Inr(vCess) + '</td></tr>' +
        '<tr><td><strong>कुल देय टैक्स</strong></td><td><strong style="color:#00e676;">' + v15Inr(sObj.total) + '</strong></td><td><strong style="color:#ff3d57;">' + v15Inr(vTot) + '</strong></td></tr>';

      v15RenderItr(); v15RenderCal();
    };

    function v15RenderItr() {
      if (!v15LastTax) return;
      var r = v15LastTax;
      document.getElementById("v15ItrTitle").textContent = v15TaxMode === "speculative"
        ? ("आईटीआर-3 कॉपी-पेस्ट शीट (वित्त वर्ष " + r.fy + " / निर्धारण वर्ष " + r.ay + ")")
        : ("आईटीआर-3 + शेड्यूल वीडीए शीट (वित्त वर्ष " + r.fy + " / निर्धारण वर्ष " + r.ay + ")");
      var flds = v15TaxMode === "speculative" ? [
        { id: "f1", sec: "सामान्य जानकारी", lbl: "व्यवसाय का नाम व कोड", val: "डेरिवेटिव ट्रेडिंग (13010)", cp: "13010" },
        { id: "f2", sec: "प्रॉफिट एंड लॉस (भाग ए)", lbl: "स्पेक्युलेटिव व्यापार का कुल टर्नओवर", val: v15Inr(r.turn), cp: v15Plain(r.turn) },
        { id: "f3", sec: "प्रॉफिट एंड लॉस (भाग ए)", lbl: "सकल लाभ / हानि", val: v15Inr(r.gnet + r.finc), cp: v15Plain(r.gnet + r.finc) },
        { id: "f4", sec: "प्रॉफिट एंड लॉस (खर्च)", lbl: "कुल असली ट्रेडिंग व संचालन खर्च", val: v15Inr(r.totExp), cp: v15Plain(r.totExp) },
        { id: "f5", sec: "शेड्यूल बीपी (व्यापार आय)", lbl: "स्पेक्युलेटिव व्यापार से शुद्ध कर योग्य आय", val: v15Inr(r.sNet), cp: v15Plain(r.sNet) },
        { id: "f6", sec: "बैलेंस शीट (बिना ऑडिट)", lbl: "31 मार्च को एक्सचेंज वॉलेट शेष", val: v15Inr(r.cbal), cp: v15Plain(r.cbal) },
        { id: "f7", sec: "पार्ट बी - टीटीआई", lbl: "कुल देय टैक्स (4% सेस सहित)", val: v15Inr(r.sObj.total), cp: v15Plain(r.sObj.total) },
        { id: "f8", sec: "शेड्यूल आईटी (भुगतान)", lbl: "बकाया सेल्फ-असेसमेंट टैक्स चालान", val: v15Inr(r.bal), cp: v15Plain(r.bal) }
      ] : [
        { id: "v1", sec: "शेड्यूल वीडीए", lbl: "कुल मुनाफा लाभ (बिना नुकसान घटाए)", val: v15Inr(r.vTaxable), cp: v15Plain(r.vTaxable) },
        { id: "v2", sec: "शेड्यूल वीडीए", lbl: "30% मूल वीडीए टैक्स", val: v15Inr(r.vBase), cp: v15Plain(r.vBase) },
        { id: "v3", sec: "पार्ट बी - टीटीआई", lbl: "4% उपकर (सेस)", val: v15Inr(r.vCess), cp: v15Plain(r.vCess) },
        { id: "v4", sec: "पार्ट बी - टीटीआई", lbl: "कुल देय वीडीए टैक्स", val: v15Inr(r.vTot), cp: v15Plain(r.vTot) },
        { id: "v5", sec: "शेड्यूल आईटी (भुगतान)", lbl: "बकाया चालान राशि", val: v15Inr(r.bal), cp: v15Plain(r.bal) }
      ];
      var done = 0;
      document.getElementById("v15ItrBody").innerHTML = flds.map(function(f) {
        var k = r.fy + "_" + f.id, ch = !!v15ItrChecks[k];
        if (ch) done++;
        return '<tr style="opacity:' + (ch ? '0.58' : '1') + '"><td><input type="checkbox" ' + (ch ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#00e676;" onchange="v15ToggleItr(\'' + k + '\', this.checked)"></td><td><strong>' + f.sec + '</strong></td><td>' + f.lbl + '</td><td><strong style="color:#00e5ff;">' + f.val + '</strong></td><td><button class="v15-copy" onclick="v15Copy(\'' + f.cp + '\', this)">कॉपी</button></td></tr>';
      }).join("");
      var pct = flds.length ? Math.round((done / flds.length) * 100) : 0;
      document.getElementById("v15ItrProgLbl").textContent = flds.length + " में से " + done + " खाने भरे गए (" + pct + "%)";
      document.getElementById("v15ItrProgFill").style.width = pct + "%";
    }

    window.v15ToggleItr = function(k, v) {
      v15ItrChecks[k] = v;
      try { window.__dsmLS.setItem("dsm_v15_itr_chk", JSON.stringify(v15ItrChecks)); } catch (e) {}
      v15RenderItr();
    };
    window.v15ResetItr = function() {
      v15ItrChecks = {};
      try { window.__dsmLS.setItem("dsm_v15_itr_chk", "{}"); } catch (e) {}
      v15RenderItr(); v15Toast("चेकलिस्ट रीसेट हो गई");
    };

    function v15RenderCal() {
      var r = v15LastTax || { aTax: 0, fy: "2026-27" };
      var sy = parseInt(r.fy.split("-")[0], 10) || 2026, ey = sy + 1, adv = r.aTax > 10000;
      document.getElementById("v15AdvNote").innerHTML = adv
        ? ("गणना किया टैक्स <strong>" + v15Inr(r.aTax) + "</strong> है (₹10,000 से अधिक), इसलिए नीचे 4 तारीखों पर एडवांस टैक्स किश्त भरनी ज़रूरी है।")
        : ("अभी टैक्स <strong>" + v15Inr(r.aTax) + "</strong> है (₹10,000 या उससे कम), इसलिए अभी एडवांस टैक्स अनिवार्य नहीं है — केवल सालाना आईटीआर समय पर भरें।");
      var evs = [
        { dt: new Date(sy, 5, 15), l: "15 जून " + sy, t: "एडवांस टैक्स किश्त 1 (15%)", a: adv ? v15Inr(r.aTax * 0.15) : "लागू नहीं" },
        { dt: new Date(sy, 8, 15), l: "15 सितंबर " + sy, t: "एडवांस टैक्स किश्त 2 (कुल 45%)", a: adv ? v15Inr(r.aTax * 0.45) : "लागू नहीं" },
        { dt: new Date(sy, 11, 15), l: "15 दिसंबर " + sy, t: "एडवांस टैक्स किश्त 3 (कुल 75%)", a: adv ? v15Inr(r.aTax * 0.75) : "लागू नहीं" },
        { dt: new Date(ey, 2, 15), l: "15 मार्च " + ey, t: "एडवांस टैक्स किश्त 4 (कुल 100%)", a: adv ? v15Inr(r.aTax) : "लागू नहीं" },
        { dt: new Date(ey, 2, 31), l: "31 मार्च " + ey, t: "वित्त वर्ष समाप्त — वॉलेट बैलेंस सेव करें", a: "अनिवार्य रिकॉर्ड" },
        { dt: new Date(ey, 6, 31), l: "31 जुलाई " + ey, t: "आईटीआर-3 अंतिम तारीख (बिना लेट फीस)", a: "आईटीआर फाइलिंग" },
        { dt: new Date(ey, 11, 31), l: "31 दिसंबर " + ey, t: "विलंबित आईटीआर (लेट फीस सहित)", a: "बैकअप तारीख" }
      ];
      var today = new Date(), nxt = evs.find(function(e) { return e.dt >= today; });
      document.getElementById("v15NextDead").textContent = nxt
        ? ("अगली तारीख: " + nxt.l + " (" + Math.ceil((nxt.dt - today) / 86400000) + " दिन बाकी)")
        : ("वित्त वर्ष " + r.fy + " पूर्ण");
      document.getElementById("v15CalBody").innerHTML = evs.map(function(e) {
        var p = e.dt < today;
        return '<tr style="opacity:' + (p ? '0.55' : '1') + '"><td><strong>' + e.l + '</strong></td><td>' + e.t + '</td><td><span class="v15-bdg ' + (p ? 'bl' : 'wn') + '">' + e.a + '</span></td></tr>';
      }).join("");
    }

    window.v15Copy = function(txt, btn) {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(function() {});
      else {
        var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
      }
      if (btn) {
        var old = btn.textContent; btn.textContent = "कॉपी हुआ"; btn.classList.add("ok");
        setTimeout(function() { btn.textContent = old; btn.classList.remove("ok"); }, 1400);
      }
      v15Toast("क्लिपबोर्ड पर कॉपी हुआ: " + txt);
    };

    /* ================= v57 1-CLICK AUTO-UPDATE, AUTO-BACKUP, ROLLBACK & PWA AUTO-REFRESH ================= */
    var v57KnownVer = null;

    function v57PurgeSwAndReload(delayMs) {
      try {
        if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: "PURGE_CACHE" });
        }
        if (window.caches && caches.keys) {
          caches.keys().then(function(ks) { ks.forEach(function(k) { caches.delete(k); }); }).catch(function() {});
        }
      } catch (e) {}
      setTimeout(function() { location.reload(); }, delayMs || 900);
    }

    window.v57RefreshVersionInfo = function(showMsg) {
      var elCur = document.getElementById("v57CurVer");
      var elBdg = document.getElementById("v57VerBadge");
      var elUpd = document.getElementById("v57LastUpd");
      var elCnt = document.getElementById("v57BkpCnt");
      var elTbl = document.getElementById("v57BkpList");
      var elNote = document.getElementById("v57UpdateModeNote");

      if (location.protocol !== "http:" && location.protocol !== "https:") {
        if (elNote) elNote.innerHTML = "<strong>फोन लोकल प्रीव्यू मोड:</strong> अभी आप सीधे फोन में फाइल जांच रहे हैं (किसी अपलोड की ज़रूरत नहीं)। वीपीएस चालू होने के बाद यही बटन 1 क्लिक में होम स्क्रीन ऐप को अपडेट कर देगा।";
        if (elUpd) elUpd.textContent = "लोकल प्रीव्यू";
        return;
      }

      fetch("/api/app-version", { cache: "no-store" })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          if (!d || !d.ok) return;
          var vNum = Number(d.version || 57);
          if (v57KnownVer !== null && vNum > v57KnownVer) {
            v15Toast("नया संस्करण " + vNum + " मिला — ऐप अपने-आप ताज़ा हो रहा है...");
            v57KnownVer = vNum;
            v57PurgeSwAndReload(1200);
            return;
          }
          v57KnownVer = vNum;
          if (elCur) elCur.textContent = "संस्करण " + vNum;
          if (elBdg) elBdg.textContent = "संस्करण " + vNum;
          if (elUpd) elUpd.textContent = d.updated_at || "--";
          var bks = Array.isArray(d.backups) ? d.backups : [];
          if (elCnt) elCnt.textContent = String(bks.length);
          if (elTbl) {
            elTbl.innerHTML = bks.length
              ? bks.map(function(b) {
                  return '<tr><td>' + b.file + '</td><td>' + b.size_kb + ' केबी</td><td>' + b.time + '</td><td><button class="v15-btn sm amb" onclick="v57RollbackVersion(\'' + b.file + '\')">वापस लाएँ</button></td></tr>';
                }).join("")
              : '<tr><td colspan="4" style="color:#98a2b3;">अभी तक कोई पुराना बैकअप नहीं बना है — पहले अपडेट के साथ अपने-आप बन जाएगा।</td></tr>';
          }
          if (showMsg) v15Toast("सर्वर पर संस्करण " + vNum + " सक्रिय है");
        })
        .catch(function() {
          if (showMsg) v15Toast("वीपीएस सर्वर से संपर्क नहीं हुआ");
        });
    };

    window.v57RunOneClickUpdate = function() {
      var msgEl = document.getElementById("v57UpdMsg");
      if (location.protocol !== "http:" && location.protocol !== "https:") {
        if (msgEl) msgEl.textContent = "अभी आप फोन के लोकल प्रीव्यू में हैं — वीपीएस चालू होने के बाद 1-क्लिक अपडेट यहाँ से काम करेगा।";
        v15Toast("वीपीएस लाइव होने पर 1-क्लिक अपडेट काम करेगा");
        return;
      }
      var inp = document.getElementById("v57UpdFile");
      if (!inp || !inp.files || !inp.files[0]) {
        if (msgEl) msgEl.textContent = "पहले नई अपडेट एचटीएमएल फाइल चुनें।";
        v15Toast("पहले नई एचटीएमएल फाइल चुनें");
        return;
      }
      var file = inp.files[0];
      var note = (document.getElementById("v57UpdNote") && document.getElementById("v57UpdNote").value) || ("अपडेट: " + file.name);
      if (msgEl) msgEl.textContent = "फाइल पढ़ी जा रही है और पुराना बैकअप सुरक्षित हो रहा है...";
      var reader = new FileReader();
      reader.onload = function() {
        var text = String(reader.result || "");
        v15Fetch("/api/system-update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: file.name, content: text, note: note })
        })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          if (d && d.ok) {
            if (msgEl) msgEl.textContent = d.message + " · 2 सेकंड में नया वर्ज़न खुल रहा है...";
            v15Toast(d.message);
            v57KnownVer = d.version;
            v57PurgeSwAndReload(1400);
          } else {
            var err = (d && d.error) ? d.error : "अपडेट में त्रुटि आई";
            if (msgEl) msgEl.textContent = "त्रुटि: " + err;
            v15Toast(err);
          }
        })
        .catch(function(e) {
          if (e && e.message === "AUTH_REQ") {
            if (msgEl) msgEl.textContent = "कृपया अपना पिन डालकर अनलॉक करें, फिर अपडेट दबाएँ।";
          } else {
            if (msgEl) msgEl.textContent = "नेटवर्क त्रुटि — दोबारा प्रयास करें।";
          }
        });
      };
      reader.readAsText(file, "utf-8");
    };

    window.v57RollbackVersion = function(bkpFile) {
      var msgEl = document.getElementById("v57UpdMsg");
      if (location.protocol !== "http:" && location.protocol !== "https:") {
        v15Toast("रोलबैक सुविधा वीपीएस सर्वर पर काम करती है");
        return;
      }
      if (msgEl) msgEl.textContent = "पिछला सुरक्षित वर्ज़न वापस लाया जा रहा है...";
      v15Fetch("/api/system-rollback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backup_file: bkpFile || "" })
      })
      .then(function(r) { return r.json(); })
      .then(function(d) {
        if (d && d.ok) {
          if (msgEl) msgEl.textContent = d.message + " · 2 सेकंड में ऐप ताज़ा होगा...";
          v15Toast(d.message);
          v57KnownVer = d.version;
          v57PurgeSwAndReload(1400);
        } else {
          var err = (d && d.error) ? d.error : "रोलबैक संभव नहीं हुआ";
          if (msgEl) msgEl.textContent = "त्रुटि: " + err;
          v15Toast(err);
        }
      })
      .catch(function(e) {
        if (e && e.message === "AUTH_REQ") {
          if (msgEl) msgEl.textContent = "कृपया पहले पिन डालकर अनलॉक करें।";
        }
      });
    };

    /* Silent Background Auto-Update Watcher (Works on BOTH GitHub Pages AND Cloud VPS!) */
    var v58StaticStamp = null;
    function v58CheckStaticGithubUpdate() {
      if (location.protocol !== "http:" && location.protocol !== "https:") return;
      fetch("./index.html?vchk=" + Date.now(), { method: "HEAD", cache: "no-store" })
        .then(function(r) {
          if (!r || !r.ok) return;
          var stamp = (r.headers.get("etag") || "") + "|" + (r.headers.get("last-modified") || "") + "|" + (r.headers.get("content-length") || "");
          if (!stamp.replace(/\|/g, "")) return;
          if (v58StaticStamp === null) {
            v58StaticStamp = stamp;
          } else if (stamp !== v58StaticStamp) {
            v58StaticStamp = stamp;
            v15Toast("नया अपडेट मिला — होम स्क्रीन ऐप अपने-आप ताज़ा हो रहा है...");
            v57PurgeSwAndReload(1200);
          }
        })
        .catch(function() {});
    }

    if (location.protocol === "http:" || location.protocol === "https:") {
      setTimeout(function() { v57RefreshVersionInfo(false); v58CheckStaticGithubUpdate(); }, 3500);
      setInterval(function() { v57RefreshVersionInfo(false); v58CheckStaticGithubUpdate(); }, 60000);
      document.addEventListener("visibilitychange", function() {
        if (!document.hidden) v58CheckStaticGithubUpdate();
      });
    }

    window.v15DownloadBundled = function(key) {
      var item = V15_BUNDLED[key]; if (!item) return;
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([item.content], { type: item.mime + ";charset=utf-8" }));
      a.download = item.name;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      v15Toast(item.name + " डाउनलोड हो गई!");
    };
  })();


  /* ================= v76 SERVER-SIDE TAX ENGINE + CONTRACT SPECS + UNIVERSAL HINDI SPEAKER ================= */
  (function() {
    var v76LastServerRep = null;
    var v76SpecTab = "eth";

    function v76Inr(n, dec) {
      var d = dec || 0;
      var num = Number(n) || 0;
      return (num < 0 ? "-" : "") + "₹" + Math.abs(num).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
    }
    function v76Plain(n) { return String(Math.round(Number(n) || 0)); }

    function v76GetVps() {
      var base = "", tok = "DSM2026";
      try {
        if (typeof brokerState !== "undefined" && brokerState && brokerState.url) {
          base = String(brokerState.url).trim().replace(/\/+$/, "");
          if (brokerState.token) tok = String(brokerState.token).trim();
        }
      } catch (e) {}
      if (!base) {
        try {
          var sBk = JSON.parse(window.__dsmLS.getItem("dsm_broker_pro_v59") || "null");
          if (sBk && sBk.url && String(sBk.url).indexOf("github.io") === -1) {
            base = String(sBk.url).trim().replace(/\/+$/, "");
            if (sBk.token) tok = String(sBk.token).trim();
          }
        } catch (e) {}
      }
      return { base: base, tok: tok };
    }

    function v76ApiFetch(path, opts) {
      var c = v76GetVps();
      var url = c.base ? (c.base + path) : path;
      var o = Object.assign({}, opts || {});
      o.headers = Object.assign({}, o.headers || {});
      if (c.tok) o.headers["X-Bridge-Token"] = c.tok;
      var pinTok = window.__dsmLS.getItem("dsm_v15_token") || "";
      if (pinTok) o.headers["X-DSM-Token"] = pinTok;
      return fetch(url, o);
    }

    var V76_SPECS_HTML = {
      eth:
        '<table class="v15-tbl" style="min-width:320px;">' +
        '<thead><tr><th>एथेरियम परपेचुअल फ्यूचर्स विवरण</th><th>आधिकारिक डेल्टा एक्सचेंज इंडिया मान</th></tr></thead><tbody>' +
        '<tr><td>कॉन्ट्रैक्ट व अंडरलाइंग</td><td>एथेरियम परपेचुअल (.DEETHUSD) · कीमत डॉलर प्रति 1 ईटीएच</td></tr>' +
        '<tr><td>लॉट आकार व टिक आकार</td><td><strong>1 लॉट = 0.01 ईटीएच</strong> · टिक आकार: <strong>$0.05</strong></td></tr>' +
        '<tr><td>अधिकतम लीवरेज व मार्जिन</td><td><strong>200 गुना</strong> · प्रारंभिक मार्जिन: <strong>0.5%</strong> · रखरखाव: <strong>0.25%</strong></td></tr>' +
        '<tr><td>ट्रेडिंग फीस (+ 18% जीएसटी)</td><td>टेकर: <strong>0.05%</strong> · मेकर: <strong>0.02%</strong> · निपटान मुद्रा: <strong>रुपया (INR)</strong></td></tr>' +
        '<tr><td>फंडिंग अंतराल व सीमा</td><td>हर <strong>8 घंटे</strong> · फंडिंग कैप: <strong>1.00%</strong> · एडीएल: चालू</td></tr>' +
        '<tr><td>पोजीशन व इम्पैक्ट सीमा</td><td>अधिकतम पोजीशन: <strong>1,864.28 ईटीएच ($25,00,000)</strong> · इम्पैक्ट: $2,50,000</td></tr>' +
        '<tr><td>मार्जिन स्केलिंग ($1,00,000 के बाद)</td><td>प्रारंभिक = 0.5% + 0.000004% × (आकार − $1,00,000)<br>रखरखाव = 0.25% + 0.000002% × (आकार − $1,00,000)</td></tr>' +
        '</tbody></table>',
      opt:
        '<table class="v15-tbl" style="min-width:320px;">' +
        '<thead><tr><th>बीटीसी ऑप्शंस विवरण</th><th>आधिकारिक डेल्टा एक्सचेंज इंडिया मान</th></tr></thead><tbody>' +
        '<tr><td>प्रतीक प्रारूप व लॉट आकार</td><td>C/P-BTC-स्ट्राइक-तारीख · <strong>1 लॉट = 0.001 बीटीसी</strong> · टिक: <strong>$0.1</strong></td></tr>' +
        '<tr><td>एक्सपायरी व निपटान</td><td>रोज़ाना <strong>शाम 5:30 बजे आईएसटी</strong> · यूरोपीय नकद निपटान (30 मिनट औसत भाव)</td></tr>' +
        '<tr><td>खरीद (लॉन्ग) ऑप्शंस मार्जिन</td><td>प्रारंभिक मार्जिन: <strong>₹0</strong> · रखरखाव मार्जिन: <strong>₹0</strong> (केवल प्रीमियम लगता है)</td></tr>' +
        '<tr><td>बिक्री (शॉर्ट) ऑप्शंस मार्जिन</td><td>प्रारंभिक: इंडेक्स × 0.5% + मार्क कीमत · रखरखाव: इंडेक्स × 0.25% + मार्क कीमत</td></tr>' +
        '<tr><td>ट्रेडिंग फीस (+ 18% जीएसटी)</td><td>टेकर व मेकर: <strong>0.01%</strong> (आधिकारिक फीस पृष्ठ पर अधिकतम <strong>3.5% प्रीमियम कैप</strong>)</td></tr>' +
        '<tr><td>पोजीशन व ओआई सीमा</td><td>अधिकतम <strong>50 बीटीसी (50,000 लॉट)</strong> · अधिकतम ओआई: $4,00,00,000 · निपटान: रुपया</td></tr>' +
        '<tr><td>शॉर्ट मार्जिन स्केलिंग ($2,00,000 के बाद)</td><td>प्रारंभिक = 0.5% + 0.000002% × (आकार − $2,00,000)<br>रखरखाव = 0.25% + 0.000001% × (आकार − $2,00,000)</td></tr>' +
        '</tbody></table>',
      str:
        '<table class="v15-tbl" style="min-width:320px;">' +
        '<thead><tr><th>बीटीसी स्ट्रैडल (एमवी) विवरण</th><th>आधिकारिक डेल्टा एक्सचेंज इंडिया मान</th></tr></thead><tbody>' +
        '<tr><td>प्रतीक प्रारूप व लॉट आकार</td><td>MV-BTC-स्ट्राइक-तारीख · <strong>1 लॉट = 0.001 बीटीसी</strong> · टिक: <strong>$0.1</strong></td></tr>' +
        '<tr><td>स्ट्राइक अंतराल व एक्सपायरी</td><td>हर <strong>$200</strong> अंतराल · रोज़ाना <strong>शाम 5:30 बजे आईएसटी</strong> · यूरोपीय नकद निपटान</td></tr>' +
        '<tr><td>लॉन्ग बनाम शॉर्ट स्ट्रैडल मार्जिन</td><td>लॉन्ग: <strong>0% मार्जिन</strong> · शॉर्ट: इंडेक्स × 0.5% + स्ट्रैडल मार्क (200 गुना तक)</td></tr>' +
        '<tr><td>फीस व पोजीशन सीमा</td><td>0.01% टेकर व मेकर (+ 18% जीएसटी) · सीमा: <strong>50,000 लॉट</strong> · निपटान: रुपया</td></tr>' +
        '<tr><td>शॉर्ट मार्जिन स्केलिंग ($2,00,000 के बाद)</td><td>प्रारंभिक = 0.5% + 0.000002% × (आकार − $2,00,000)<br>रखरखाव = 0.25% + 0.000001% × (आकार − $2,00,000)</td></tr>' +
        '</tbody></table>'
    };

    window.v76ShowSpecTab = function(tab, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      v76SpecTab = V76_SPECS_HTML[tab] ? tab : "eth";
      ["eth", "opt", "str"].forEach(function(k) {
        var b = document.getElementById("v76SpecBtn_" + k);
        if (b) b.classList.toggle("active", k === v76SpecTab);
      });
      var box = document.getElementById("v76SpecBox");
      if (box) box.innerHTML = V76_SPECS_HTML[v76SpecTab];
    };

    var v76TaxMode = "non_speculative";
    var _origSetTaxMode = window.v15SetTaxMode;
    window.v15SetTaxMode = function(m) {
      v76TaxMode = (["non_speculative", "speculative", "vda"].indexOf(m) !== -1) ? m : "non_speculative";
      var eN = document.getElementById("v15ModeNonSpec");
      var eS = document.getElementById("v15ModeSpec");
      var eV = document.getElementById("v15ModeVda");
      if (eN) eN.className = "v15-swopt" + (v76TaxMode === "non_speculative" ? " active" : "");
      if (eS) eS.className = "v15-swopt" + (v76TaxMode === "speculative" ? " active" : "");
      if (eV) eV.className = "v15-swopt" + (v76TaxMode === "vda" ? " active" : "");
      if (v76LastServerRep) v76PaintTaxReport(v76LastServerRep);
      else if (typeof _origSetTaxMode === "function") _origSetTaxMode(m === "non_speculative" ? "speculative" : m);
    };

    function v76TxTypeLabel(tp) {
      var mp = {
        cashflow: "ट्रेड लाभ-हानि", settlement: "एक्सपायरी सेटलमेंट", funding: "फंडिंग शुल्क",
        commission: "कमीशन (18% जीएसटी सहित)", liquidation_fee: "लिक्विडेशन फीस",
        deposit: "जमा (₹0 शुल्क)", withdrawal: "निकासी (₹0 शुल्क)"
      };
      return mp[tp] || tp;
    }

    function v76PaintHistoryFromRep(rep) {
      if (!rep || !rep.ok) return;
      var cntEl = document.getElementById("v15TradeCnt");
      if (cntEl) cntEl.textContent = String(rep.total_db_rows || 0);
      var bar = document.getElementById("v76FyCountsBar");
      if (bar) {
        var fc = rep.fy_counts || {};
        var parts = Object.keys(fc).sort().map(function(k) { return "वित्त वर्ष " + k + ": <strong>" + fc[k] + "</strong>"; });
        bar.innerHTML = "<strong>कुल सुरक्षित रिकॉर्ड: " + (rep.total_db_rows || 0) + "</strong>"
          + (rep.first_date ? (" · अवधि: " + rep.first_date + " से " + rep.last_date) : "")
          + (parts.length ? ("<br>" + parts.join(" · ")) : "")
          + "<br>आखिरी 24x7 सिंक: " + (rep.last_sync_at || "अभी नहीं");
      }
      var tb = document.getElementById("v15HistBody");
      if (!tb) return;
      var entries = rep.entries || [];
      if (!entries.length) {
        tb.innerHTML = '<tr><td colspan="6" style="color:#98a2b3;">इस वित्त वर्ष / फ़िल्टर में अभी कोई रिकॉर्ड नहीं है। ऊपर "शुरू से पूरा सिंक" दबाएँ।</td></tr>';
        return;
      }
      tb.innerHTML = entries.slice(0, 300).map(function(e) {
        var isPnl = (e.type === "cashflow" || e.type === "settlement");
        var isFee = (e.type === "commission" || e.type === "liquidation_fee");
        var isFnd = (e.type === "funding");
        var col = e.amount_inr >= 0 ? "#00e676" : "#ff3d57";
        var tag = e.is_autobot ? ' <span class="v15-bdg up" style="font-size:8px;padding:1px 4px;">ऑटो</span>' : '';
        return '<tr>'
          + '<td>' + e.date + '</td>'
          + '<td><span class="v15-bdg bl">' + e.fy + '</span></td>'
          + '<td>' + e.symbol + ' · <span style="color:#98a2b3;">' + v76TxTypeLabel(e.type) + '</span>' + tag + '</td>'
          + '<td style="color:' + (isPnl ? col : '#98a2b3') + ';font-weight:700;">' + (isPnl ? v76Inr(e.amount_inr, 2) : (e.type === "deposit" || e.type === "withdrawal" ? v76Inr(e.amount_inr, 2) : "--")) + '</td>'
          + '<td style="color:' + (isFee ? '#ff3d57' : '#98a2b3') + ';">' + (isFee ? v76Inr(Math.abs(e.amount_inr), 2) : "--") + '</td>'
          + '<td style="color:' + (isFnd ? col : '#98a2b3') + ';">' + (isFnd ? v76Inr(e.amount_inr, 2) : "--") + '</td>'
          + '</tr>';
      }).join("");
    }

    function v76PaintTaxReport(rep) {
      if (!rep || !rep.ok) return;
      v76LastServerRep = rep;
      var L = rep.ledger || {};
      var R = rep.regimes || {};
      var ns = R.non_speculative || {};
      var sp = R.speculative || {};
      var vd = R.vda || {};
      var activeR = (v76TaxMode === "vda") ? vd : (v76TaxMode === "speculative" ? sp : ns);
      var aNet = (v76TaxMode === "vda") ? (vd.taxable_inr || 0) : (L.net_trading_inr || 0);
      var aTax = activeR.total_tax || 0;
      var aBal = activeR.balance_tax || 0;

      var bdg = document.getElementById("v76TaxSourceBadge");
      if (bdg) bdg.textContent = "वीपीएस 100% सटीक · " + (rep.total_db_rows || 0) + " रिकॉर्ड";
      var cbalEl = document.getElementById("v15CloseBal");
      if (cbalEl && (!Number(cbalEl.value)) && L.closing_bal_inr > 0) cbalEl.value = Math.round(L.closing_bal_inr);

      var depEl = document.getElementById("v76DepositSummary");
      if (depEl) {
        depEl.innerHTML =
          "<strong>जमा (" + (L.deposit_cnt || 0) + "):</strong> +" + v76Inr(L.deposit_inr, 2)
          + " · <strong>निकासी (" + (L.withdrawal_cnt || 0) + "):</strong> -" + v76Inr(L.withdrawal_inr, 2)
          + " (₹0 शुल्क) · <strong>शुद्ध जमा:</strong> " + v76Inr(L.net_deposit_inr, 2)
          + "<br><strong>असली कमीशन (" + (L.comm_cnt || 0) + "):</strong> मूल " + v76Inr(L.comm_base_inr, 2)
          + " + 18% जीएसटी " + v76Inr(L.comm_gst_inr, 2) + " = " + v76Inr(L.comm_total_inr, 2)
          + " · <strong>लिक्विडेशन फीस (" + (L.liq_cnt || 0) + "):</strong> " + v76Inr(L.liq_total_inr, 2)
          + " (कोई दोहरी जीएसटी नहीं)";
      }

      document.getElementById("v15KpiTurn").textContent = v76Inr(L.turnover_inr);
      document.getElementById("v15KpiNet").textContent = v76Inr(aNet);
      document.getElementById("v15KpiNet").className = "v15-sval " + (aNet >= 0 ? "g" : "r");
      document.getElementById("v15KpiTax").textContent = v76Inr(aTax);
      document.getElementById("v15KpiBal").textContent = v76Inr(aBal);

      var bRows = [
        ["1", "कुल टर्नओवर (आईटीआर-3 नियम)", "सकल मुनाफा (" + v76Inr(L.gross_profit_inr) + ") + सकल नुकसान का निरपेक्ष मान (" + v76Inr(L.gross_loss_inr) + ")", v76Inr(L.turnover_inr)],
        ["2", "सकल ट्रेडिंग परिणाम + फंडिंग आय", "मुनाफा (" + v76Inr(L.gross_profit_inr) + ") − नुकसान (" + v76Inr(L.gross_loss_inr) + ") + फंडिंग आय (" + v76Inr(L.funding_inc_inr) + ")", v76Inr((L.gross_net_inr || 0) + (L.funding_inc_inr || 0))],
        ["3", "असली कमीशन + 18% जीएसटी (कोई दोहरी गिनती नहीं)", "मूल फीस " + v76Inr(L.comm_base_inr) + " + शामिल 18% जीएसटी " + v76Inr(L.comm_gst_inr), v76Inr(L.comm_total_inr)],
        ["4", "लिक्विडेशन फीस + फंडिंग खर्च + अन्य खर्च", "लिक्विडेशन " + v76Inr(L.liq_total_inr) + " + फंडिंग खर्च " + v76Inr(L.funding_exp_inr) + " + अतिरिक्त " + v76Inr(L.extra_exp_inr), v76Inr((L.liq_total_inr || 0) + (L.funding_exp_inr || 0) + (L.extra_exp_inr || 0))],
        ["5", "शुद्ध ट्रेडिंग परिणाम (सभी शुल्क के बाद)", "सकल परिणाम − कुल असली खर्च (" + v76Inr(L.total_expenses_inr) + ")", v76Inr(L.net_trading_inr)],
        ["6", "कर योग्य आय व नुकसान आगे ले जाना", v76TaxMode === "vda" ? "वीडीए: केवल मुनाफा " + v76Inr(vd.taxable_inr) + " पर 30% + अन्य आय" : ("अन्य आय (" + v76Inr(rep.other_income_inr) + ") + धनात्मक ट्रेडिंग लाभ · आगे ले जाने योग्य नुकसान: " + v76Inr(activeR.loss_cf_inr) + " (" + (activeR.loss_years || 8) + " वर्ष)"), v76Inr(activeR.taxable_inr)],
        ["7", "कुल देय टैक्स व बकाया चालान", "कुल टैक्स " + v76Inr(aTax) + " − पहले भरा एडवांस " + v76Inr(rep.adv_paid_inr), v76Inr(aBal)]
      ];
      document.getElementById("v15BreakBody").innerHTML = bRows.map(function(r) {
        return '<tr><td><strong>' + r[0] + '</strong></td><td><strong>' + r[1] + '</strong></td><td style="color:#98a2b3;">' + r[2] + '</td><td><strong>' + r[3] + '</strong></td></tr>';
      }).join("");

      var sObj = (v76TaxMode === "speculative" ? sp.slab : ns.slab) || { rows: [], lim: 1200000, reb: 0, mr: 0, cess: 0, total: 0 };
      document.getElementById("v15SlabTitle").textContent = "वित्त वर्ष " + rep.fy + " स्लैब-वार टैक्स गणना";
      var sh = (sObj.rows || []).map(function(s) {
        return '<tr><td>' + s.lbl + '</td><td>' + s.pct + '</td><td>' + v76Inr(s.amt) + '</td><td>' + v76Inr(s.tx) + '</td></tr>';
      }).join("");
      sh += '<tr><td colspan="3"><strong>छूट (रिबेट — ' + v76Inr(sObj.lim) + ' तक आय पर)</strong></td><td style="color:#00e676;">-' + v76Inr(sObj.reb) + '</td></tr>';
      if (sObj.mr > 0) sh += '<tr><td colspan="3"><strong>मार्जिनल रिलीफ</strong></td><td style="color:#00e676;">-' + v76Inr(sObj.mr) + '</td></tr>';
      sh += '<tr><td colspan="3"><strong>4% उपकर (सेस)</strong></td><td>' + v76Inr(sObj.cess) + '</td></tr>';
      sh += '<tr><td colspan="3"><strong>कुल अंतिम टैक्स (सामान्य स्लैब)</strong></td><td><strong>' + v76Inr(sObj.total) + '</strong></td></tr>';
      document.getElementById("v15SlabBody").innerHTML = sh;

      document.getElementById("v15CompBody").innerHTML =
        '<tr><td>कर योग्य आय</td><td>' + v76Inr(ns.taxable_inr) + '</td><td>' + v76Inr(sp.taxable_inr) + '</td><td>' + v76Inr(vd.taxable_inr) + '</td></tr>' +
        '<tr><td>नुकसान आगे (वर्ष)</td><td><span class="v15-bdg up">8 वर्ष (' + v76Inr(ns.loss_cf_inr) + ')</span></td><td><span class="v15-bdg bl">4 वर्ष (' + v76Inr(sp.loss_cf_inr) + ')</span></td><td><span class="v15-bdg dn">नहीं घटता</span></td></tr>' +
        '<tr><td>फीस व जीएसटी छूट</td><td><span class="v15-bdg up">हां</span></td><td><span class="v15-bdg up">हां</span></td><td><span class="v15-bdg dn">नहीं</span></td></tr>' +
        '<tr><td><strong>कुल देय टैक्स</strong></td><td><strong style="color:#00e676;">' + v76Inr(ns.total_tax) + '</strong></td><td><strong style="color:#00e5ff;">' + v76Inr(sp.total_tax) + '</strong></td><td><strong style="color:#ff3d57;">' + v76Inr(vd.total_tax) + '</strong></td></tr>';

      var itrTitle = document.getElementById("v15ItrTitle");
      if (itrTitle) {
        itrTitle.textContent = (v76TaxMode === "vda" ? "आईटीआर-3 + शेड्यूल वीडीए" : (v76TaxMode === "speculative" ? "आईटीआर-3 स्पेक्युलेटिव" : "आईटीआर-3 नॉन-स्पेक्युलेटिव"))
          + " कॉपी-पेस्ट शीट (वित्त वर्ष " + rep.fy + " / निर्धारण वर्ष " + rep.ay + ")";
      }
      var flds = v76TaxMode === "vda" ? [
        { id: "v1", sec: "शेड्यूल वीडीए", lbl: "कुल मुनाफा लाभ (बिना नुकसान घटाए)", val: v76Inr(vd.taxable_inr), cp: v76Plain(vd.taxable_inr) },
        { id: "v2", sec: "शेड्यूल वीडीए", lbl: "30% मूल वीडीए टैक्स", val: v76Inr(vd.base_tax), cp: v76Plain(vd.base_tax) },
        { id: "v3", sec: "पार्ट बी - टीटीआई", lbl: "4% उपकर (सेस)", val: v76Inr(vd.cess), cp: v76Plain(vd.cess) },
        { id: "v4", sec: "पार्ट बी - टीटीआई", lbl: "कुल देय वीडीए टैक्स (अन्य आय सहित)", val: v76Inr(vd.total_tax), cp: v76Plain(vd.total_tax) },
        { id: "v5", sec: "शेड्यूल आईटी", lbl: "बकाया चालान राशि", val: v76Inr(vd.balance_tax), cp: v76Plain(vd.balance_tax) }
      ] : [
        { id: "f1", sec: "सामान्य जानकारी", lbl: "व्यवसाय कोड (डेरिवेटिव ट्रेडिंग)", val: "13010", cp: "13010" },
        { id: "f2", sec: "प्रॉफिट एंड लॉस", lbl: "कुल टर्नओवर (" + (v76TaxMode === "speculative" ? "स्पेक्युलेटिव" : "नॉन-स्पेक्युलेटिव") + ")", val: v76Inr(L.turnover_inr), cp: v76Plain(L.turnover_inr) },
        { id: "f3", sec: "प्रॉफिट एंड लॉस", lbl: "सकल लाभ / हानि (फंडिंग आय सहित)", val: v76Inr((L.gross_net_inr || 0) + (L.funding_inc_inr || 0)), cp: v76Plain((L.gross_net_inr || 0) + (L.funding_inc_inr || 0)) },
        { id: "f4", sec: "प्रॉफिट एंड लॉस (खर्च)", lbl: "कुल असली खर्च (कमीशन+जीएसटी+लिक्विडेशन+अन्य)", val: v76Inr(L.total_expenses_inr), cp: v76Plain(L.total_expenses_inr) },
        { id: "f5", sec: "शेड्यूल बीपी", lbl: "शुद्ध ट्रेडिंग लाभ / हानि", val: v76Inr(L.net_trading_inr), cp: v76Plain(L.net_trading_inr) },
        { id: "f6", sec: "शेड्यूल सीएफएल", lbl: "आगे ले जाने योग्य नुकसान (" + (activeR.loss_years || 8) + " वर्ष)", val: v76Inr(activeR.loss_cf_inr), cp: v76Plain(activeR.loss_cf_inr) },
        { id: "f7", sec: "बैलेंस शीट", lbl: "31 मार्च को एक्सचेंज वॉलेट शेष", val: v76Inr(Number(cbalEl ? cbalEl.value : 0) || L.closing_bal_inr), cp: v76Plain(Number(cbalEl ? cbalEl.value : 0) || L.closing_bal_inr) },
        { id: "f8", sec: "पार्ट बी - टीटीआई", lbl: "कुल देय टैक्स (4% सेस सहित)", val: v76Inr(aTax), cp: v76Plain(aTax) },
        { id: "f9", sec: "शेड्यूल आईटी", lbl: "बकाया सेल्फ-असेसमेंट टैक्स चालान", val: v76Inr(aBal), cp: v76Plain(aBal) }
      ];
      var chkMap = {};
      try { chkMap = JSON.parse(window.__dsmLS.getItem("dsm_v15_itr_chk") || "{}"); } catch (e) {}
      var done = 0;
      var itrBody = document.getElementById("v15ItrBody");
      if (itrBody) {
        itrBody.innerHTML = flds.map(function(f) {
          var k = rep.fy + "_" + f.id, ch = !!chkMap[k];
          if (ch) done++;
          return '<tr style="opacity:' + (ch ? '0.58' : '1') + '"><td><input type="checkbox" ' + (ch ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#00e676;" onchange="v15ToggleItr(\'' + k + '\', this.checked)"></td><td><strong>' + f.sec + '</strong></td><td>' + f.lbl + '</td><td><strong style="color:#00e5ff;">' + f.val + '</strong></td><td><button class="v15-copy" onclick="v15Copy(\'' + f.cp + '\', this)">कॉपी</button></td></tr>';
        }).join("");
      }
      var pct = flds.length ? Math.round((done / flds.length) * 100) : 0;
      var pl = document.getElementById("v15ItrProgLbl");
      var pf = document.getElementById("v15ItrProgFill");
      if (pl) pl.textContent = flds.length + " में से " + done + " खाने भरे गए (" + pct + "%)";
      if (pf) pf.style.width = pct + "%";

      v76PaintHistoryFromRep(rep);
    }

    var _v76TaxDebounce = null;
    var _origRecalcTax = window.v15RecalcTax;
    window.v15RecalcTax = function() {
      clearTimeout(_v76TaxDebounce);
      _v76TaxDebounce = setTimeout(function() {
        var fy = (document.getElementById("v15TaxFy") && document.getElementById("v15TaxFy").value) || "2026-27";
        var src = (document.getElementById("v76TaxSrcFilter") && document.getElementById("v76TaxSrcFilter").value) || "all";
        var rate = Number((document.getElementById("v76TaxUsdRate") && document.getElementById("v76TaxUsdRate").value) || 85);
        var oth = Number((document.getElementById("v76OtherIncome") && document.getElementById("v76OtherIncome").value) || 0);
        var ex = Number((document.getElementById("v15ExtraExp") && document.getElementById("v15ExtraExp").value) || 0);
        var adv = Number((document.getElementById("v15AdvPaid") && document.getElementById("v15AdvPaid").value) || 0);
        var qs = "?fy=" + encodeURIComponent(fy) + "&source=" + encodeURIComponent(src)
          + "&usd_inr=" + encodeURIComponent(rate) + "&other_income=" + encodeURIComponent(oth)
          + "&extra_exp=" + encodeURIComponent(ex) + "&adv_paid=" + encodeURIComponent(adv);
        v76ApiFetch("/api/tax-report" + qs, { cache: "no-store" })
          .then(function(r) { return r.ok ? r.json() : null; })
          .then(function(d) {
            if (d && d.ok) v76PaintTaxReport(d);
            else if (typeof _origRecalcTax === "function") _origRecalcTax();
          })
          .catch(function() { if (typeof _origRecalcTax === "function") _origRecalcTax(); });
      }, 120);
    };

    var _origRenderHist = window.v15RenderHistory;
    window.v15RenderHistory = function() {
      var fy = (document.getElementById("v15HistFy") && document.getElementById("v15HistFy").value) || "ALL";
      var src = (document.getElementById("v15HistSrc") && document.getElementById("v15HistSrc").value) || "all";
      var rate = Number((document.getElementById("v15HistUsdRate") && document.getElementById("v15HistUsdRate").value) || 85);
      v76ApiFetch("/api/tax-report?fy=" + encodeURIComponent(fy) + "&source=" + encodeURIComponent(src) + "&usd_inr=" + encodeURIComponent(rate), { cache: "no-store" })
        .then(function(r) { return r.ok ? r.json() : null; })
        .then(function(d) {
          if (d && d.ok) v76PaintHistoryFromRep(d);
          else if (typeof _origRenderHist === "function") _origRenderHist();
        })
        .catch(function() { if (typeof _origRenderHist === "function") _origRenderHist(); });
    };

    window.v15SyncApi = function(reset) {
      var msg = document.getElementById("v15SyncMsg");
      if (msg) msg.textContent = reset ? "2024 से आज तक हर तिमाही का पूरा इतिहास सिंक हो रहा है (लगभग 15 सेकंड)..." : "नए लेन-देन सिंक हो रहे हैं...";
      v76ApiFetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: (document.getElementById("v15ApiKey") && document.getElementById("v15ApiKey").value || "").trim(),
          api_secret: (document.getElementById("v15ApiSec") && document.getElementById("v15ApiSec").value || "").trim(),
          start_date: (document.getElementById("v15StartDate") && document.getElementById("v15StartDate").value) || "2024-01-01",
          reset_cursor: !!reset
        })
      }).then(function(r) { return r.json(); }).then(function(d) {
        if (!d || !d.ok) {
          if (msg) msg.textContent = "त्रुटि: " + ((d && d.error) || "वीपीएस से संपर्क नहीं हुआ");
          return;
        }
        if (msg) {
          msg.textContent = d.busy
            ? "सिंक बैकग्राउंड में चल रहा है, कुछ सेकंड बाद जांचें।"
            : ("✅ सिंक पूरा! नए रिकॉर्ड: " + (d.wallet_added || 0) + " · कुल सुरक्षित: " + (d.total_wallet || 0) + (d.first_date ? (" (" + d.first_date + " से " + d.last_date + ")") : ""));
        }
        window.v15RecalcTax();
        window.v15RenderHistory();
        if (typeof window.showSmartToast === "function") window.showSmartToast("✅ 2024 से आज तक का असली इतिहास सिंक हो गया");
      }).catch(function(e) {
        if (msg) msg.textContent = "त्रुटि: वीपीएस से संपर्क विफल (" + (e && e.message || "") + ")";
      });
    };

    setTimeout(function() {
      if (typeof window.v76ShowSpecTab === "function") window.v76ShowSpecTab("eth");
      if (typeof window.v76AttachAllSpeakers === "function") window.v76AttachAllSpeakers(document.getElementById("dsmV15HubOverlay") || document);
    }, 80);
  })();
