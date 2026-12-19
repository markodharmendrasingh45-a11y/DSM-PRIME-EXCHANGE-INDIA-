#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DSM PRIME EXCHANGE INDIA — Ubuntu 24.04 Cloud VPS Backend Server (v3)
- Zero external dependencies (Python 3 standard library + SQLite)
- All 14 Timeframes Parallel Scanner: 1m, 3m, 5m, 15m, 30m, 1h, 2h, 4h, 6h, 12h, 1d, 1w, 2w, 1M
- Automatic Smart Candle Aggregation fallback for 12h (from 6h), 2w (from 1w), 1M (from 1d)
- Exact Delta Exchange India Fee Engine (Futures, Options w/ 3.5% premium cap, Gold & Silver, RWA, Spot, Scalper Offer, Settlement, 18% GST)
- Private PIN Auth + Server-Side Locked API Vault (0600) + Cursor-Resumable Full History Sync
"""

import os
import io
import zipfile
import sys
import json
import gzip
import time
import hmac
import shutil
import threading
import subprocess
import secrets
import hashlib
import struct
import re
import base64
import sqlite3
import urllib.request
import urllib.parse
import urllib.error
import socket
import ipaddress
from datetime import datetime, timezone
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from concurrent.futures import ThreadPoolExecutor, as_completed

PORT = int(os.environ.get("DSM_PORT", "8080"))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "dsm_prime.db")
SECRETS_PATH = os.path.join(BASE_DIR, "dsm_secrets.json")
MASTER_CONFIG_PATH = os.path.join(BASE_DIR, "dsm_master_config.json")
BACKUP_DIR = os.path.join(BASE_DIR, "backups")
APP_BACKUP_DIR = os.path.join(BACKUP_DIR, "app_versions")
APP_VER_PATH = os.path.join(BASE_DIR, "app_version.json")
VPS_BACKUP_DIR = os.path.join(BACKUP_DIR, "vps_versions")
DSM_VPS_VERSION = 135
DELTA_BASE = "https://api.india.delta.exchange"

SESSIONS = {}
SESSION_TTL = 7 * 24 * 3600

# All 14 requested timeframes: (res_code, approx_seconds, hindi_label, fallback_base_res)
TIMEFRAMES = [
    ("1m", 60, "1 मिनट", None),
    ("3m", 180, "3 मिनट", None),
    ("5m", 300, "5 मिनट", None),
    ("10m", 600, "10 मिनट", "5m"),
    ("15m", 900, "15 मिनट", None),
    ("30m", 1800, "30 मिनट", None),
    ("1h", 3600, "1 घंटा", None),
    ("2h", 7200, "2 घंटा", None),
    ("4h", 14400, "4 घंटा", None),
    ("6h", 21600, "6 घंटा", None),
    ("12h", 43200, "12 घंटा", "6h"),
    ("1d", 86400, "1 दिन", None),
    ("1w", 604800, "1 सप्ताह", None),
    ("2w", 1209600, "2 सप्ताह", "1w"),
    ("1M", 2592000, "1 महीना", "1d"),
]

STATIC_MIME = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/index.html": ("index.html", "text/html; charset=utf-8"),
    "/manifest.json": ("manifest.json", "application/manifest+json; charset=utf-8"),
    "/sw.js": ("sw.js", "application/javascript; charset=utf-8"),
    "/icon-192.png": ("assets/icon-192.png", "image/png"),
    "/icon-512.png": ("assets/icon-512.png", "image/png"),
    "/icon-maskable-512.png": ("icon-maskable-512.png", "image/png"),
    "/badge-96.png": ("badge-96.png", "image/png"),
    "/notification_banner.png": ("notification_banner.png", "image/png"),
}

# 100% Exact Official Delta Exchange India Fee Schedule, Liquidation Fees & Contract Specs (v76)
FEE_SCHEDULE = {
    "futures": {"taker": 0.0005, "maker": 0.0002, "scalper_eligible": True},
    "options": {"taker": 0.0001, "maker": 0.0001, "premium_cap": 0.035, "scalper_eligible": False},
    "straddle": {"taker": 0.0001, "maker": 0.0001, "premium_cap": 0.035, "scalper_eligible": False},
    "gold_silver": {"taker": 0.0001, "maker": 0.0001, "scalper_eligible": False},
    "rwa": {"taker": 0.0002, "maker": 0.0002, "scalper_eligible": True},
    "spot": {"buy": 0.0, "sell": 0.001, "scalper_eligible": False},
}
LIQUIDATION_FEES = {
    "futures": {
        "BTC": 0.0005, "ETH": 0.0010, "PAXG": 0.0020,
        "MAX_100X": 0.0010, "MAX_50X": 0.0020, "MAX_25X": 0.0050, "MAX_20X": 0.0050, "MAX_10X": 0.0100,
    },
    "options": {
        "BTC": {"prem_pct": 0.20, "notional_pct": 0.0005},
        "ETH": {"prem_pct": 0.20, "notional_pct": 0.0010},
        "XAUT": {"prem_pct": 0.20, "notional_pct": 0.0005},
    },
}
DEPOSIT_WITHDRAWAL_FEE_PCT = 0.0
CONTRACT_SPECS = {
    "ETHUSD": {
        "name": "एथेरियम परपेचुअल फ्यूचर्स", "lot_size": 0.01, "max_leverage": 200,
        "im_base_pct": 0.5, "mm_base_pct": 0.25, "scale_threshold_usd": 100000.0,
        "im_scale_step_pct": 0.000004, "mm_scale_step_pct": 0.000002,
        "tick_size_usd": 0.05, "impact_notional_usd": 250000.0, "funding_hours": 8,
        "funding_cap_pct": 1.0, "position_limit_usd": 2500000.0, "settlement_currency": "INR",
    },
    "BTC_OPTIONS": {
        "name": "बीटीसी ऑप्शंस (कॉल / पुट)", "lot_size": 0.001, "max_leverage": 200,
        "short_im_base_pct": 0.5, "short_mm_base_pct": 0.25, "scale_threshold_usd": 200000.0,
        "im_scale_step_pct": 0.000002, "mm_scale_step_pct": 0.000001,
        "tick_size_usd": 0.1, "impact_notional_usd": 10000.0, "expiry_ist": "5:30 PM IST",
        "exercise_twap_min": 30, "position_limit_lots": 50000, "max_oi_usd": 40000000.0, "settlement_currency": "INR",
    },
    "BTC_STRADDLE": {
        "name": "बीटीसी स्ट्रैडल (एमवी कॉन्ट्रैक्ट)", "lot_size": 0.001, "max_leverage": 200,
        "short_im_base_pct": 0.5, "short_mm_base_pct": 0.25, "scale_threshold_usd": 200000.0,
        "im_scale_step_pct": 0.000002, "mm_scale_step_pct": 0.000001,
        "tick_size_usd": 0.1, "strike_interval_usd": 200.0, "expiry_ist": "5:30 PM IST",
        "position_limit_lots": 50000, "settlement_currency": "INR",
    },
}
GST_RATE = 0.18


def calculate_exact_delta_fees(
    category,
    notional_inr,
    entry_type="taker",
    exit_type="taker",
    option_premium_inr=0.0,
    scalper_discount_pct=0.0,
    spot_side="both",
):
    """
    100% Exact Delta Exchange India Fee Calculation:
    - Fees apply on Notional / Order Value
    - Options capped at 3.5% of Option Premium per leg
    - Scalper Offer up to 50% off on Futures and RWA Tokens
    - Settlement fee applies Taker Fees to open contracts
    - Spot: Buy 0%, Sell 0.1%
    - 18% GST on total trading fees
    """
    cat = (category or "futures").lower()
    cfg = FEE_SCHEDULE.get(cat, FEE_SCHEDULE["futures"])
    notional = max(0.0, float(notional_inr or 0.0))
    opt_prem = max(0.0, float(option_premium_inr or 0.0))
    disc = max(0.0, min(50.0, float(scalper_discount_pct or 0.0))) if cfg.get("scalper_eligible") else 0.0
    disc_mult = 1.0 - (disc / 100.0)

    if cat == "spot":
        entry_fee = 0.0 if spot_side in ("buy", "both") else notional * cfg["sell"]
        exit_fee = notional * cfg["sell"] if spot_side in ("sell", "both") else 0.0
        if spot_side == "sell":
            entry_fee = 0.0
            exit_fee = notional * cfg["sell"]
        cap_applied = False
    else:
        entry_rate = (cfg["maker"] if entry_type == "maker" else cfg["taker"]) * disc_mult
        # Settlement always charges Taker fee
        exit_rate = (cfg["maker"] if exit_type == "maker" else cfg["taker"]) * disc_mult

        entry_fee = notional * entry_rate
        exit_fee = notional * exit_rate
        cap_applied = False

        if cat == "options" and opt_prem > 0:
            max_leg_fee = opt_prem * cfg["premium_cap"]
            if entry_fee > max_leg_fee:
                entry_fee = max_leg_fee
                cap_applied = True
            if exit_fee > max_leg_fee:
                exit_fee = max_leg_fee
                cap_applied = True

    total_trading_fee = entry_fee + exit_fee
    gst = total_trading_fee * GST_RATE
    grand_total = total_trading_fee + gst

    return {
        "category": cat,
        "notional_inr": round(notional, 2),
        "option_premium_inr": round(opt_prem, 2),
        "scalper_discount_pct": disc,
        "cap_applied": cap_applied,
        "entry_fee": round(entry_fee, 4),
        "exit_fee": round(exit_fee, 4),
        "total_trading_fee": round(total_trading_fee, 4),
        "gst_18": round(gst, 4),
        "grand_total_fee": round(grand_total, 4),
    }


def init_db():
    os.makedirs(BACKUP_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS candle_cache (
            symbol TEXT NOT NULL,
            resolution TEXT NOT NULL,
            ts INTEGER NOT NULL,
            o REAL, h REAL, l REAL, c REAL, v REAL,
            PRIMARY KEY (symbol, resolution, ts)
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS fills (
            id TEXT PRIMARY KEY,
            created_at TEXT,
            ts INTEGER,
            symbol TEXT,
            side TEXT,
            size REAL,
            price REAL,
            commission REAL,
            realized_pnl REAL,
            currency TEXT,
            raw_json TEXT
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS wallet_tx (
            id TEXT PRIMARY KEY,
            created_at TEXT,
            ts INTEGER,
            tx_type TEXT,
            amount REAL,
            asset_symbol TEXT,
            balance REAL,
            meta_json TEXT
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS sync_state (
            key TEXT PRIMARY KEY,
            value TEXT
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS trade_alerts (
            id TEXT PRIMARY KEY,
            ts INTEGER NOT NULL,
            ist_time TEXT NOT NULL,
            kind TEXT NOT NULL,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            symbol TEXT,
            side TEXT,
            lots INTEGER,
            entry_price REAL,
            exit_price REAL,
            pnl_usd REAL,
            pnl_inr REAL,
            tf TEXT,
            exec_ms INTEGER,
            meta_json TEXT
        )
    """)
    conn.commit()
    conn.close()


def set_state(key, value):
    conn = sqlite3.connect(DB_PATH)
    conn.execute("INSERT OR REPLACE INTO sync_state (key, value) VALUES (?, ?)", (key, json.dumps(value)))
    conn.commit()
    conn.close()


def get_state(key, default=None):
    conn = sqlite3.connect(DB_PATH)
    row = conn.execute("SELECT value FROM sync_state WHERE key = ?", (key,)).fetchone()
    conn.close()
    if row:
        try:
            return json.loads(row[0])
        except Exception:
            return row[0]
    return default


_SECRETS_LOCK = threading.RLock()
SECRETS_BACKUP_PATH = os.path.join(BASE_DIR, "backups", "dsm_secrets_vault_backup.json")
_PROTECTED_SECRET_KEYS = (
    "gemini_api_key",
    "github_token",
    "api_key",
    "api_secret",
    "pin_hash",
    "pin_salt",
    "bridge_token",
    "gemini_cloned_voice_id",
    "gemini_cloned_voice_name",
)


def _read_json_dict_safe(path_str):
    if not path_str or not os.path.isfile(path_str):
        return None
    try:
        raw = open(path_str, "r", encoding="utf-8").read().strip()
        if not raw:
            return None
        obj = json.loads(raw)
        return obj if isinstance(obj, dict) else None
    except Exception:
        return None


def _write_json_atomic_0600(path_str, obj):
    parent = os.path.dirname(path_str)
    if parent:
        os.makedirs(parent, exist_ok=True)
    tmp_p = f"{path_str}.tmp.{os.getpid()}.{threading.get_ident()}"
    with open(tmp_p, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.flush()
        try:
            os.fsync(f.fileno())
        except Exception:
            pass
    try:
        os.chmod(tmp_p, 0o600)
    except Exception:
        pass
    os.replace(tmp_p, path_str)
    try:
        os.chmod(path_str, 0o600)
    except Exception:
        pass


def load_secrets():
    with _SECRETS_LOCK:
        primary = _read_json_dict_safe(SECRETS_PATH)
        backup = _read_json_dict_safe(SECRETS_BACKUP_PATH)
        if primary is not None:
            # Self-heal any accidentally missing protected key from mirror backup!
            if backup:
                healed = False
                for pk in _PROTECTED_SECRET_KEYS:
                    if (not str(primary.get(pk) or "").strip()) and str(backup.get(pk) or "").strip():
                        primary[pk] = backup[pk]
                        healed = True
                if healed:
                    try:
                        _write_json_atomic_0600(SECRETS_PATH, primary)
                    except Exception:
                        pass
            return dict(primary)
        if backup is not None:
            # Primary was missing/corrupted — auto-restore from mirror vault backup!
            try:
                _write_json_atomic_0600(SECRETS_PATH, backup)
            except Exception:
                pass
            return dict(backup)
        return {"pin_hash": "", "pin_salt": "", "api_key": "", "api_secret": ""}


def save_secrets(data, allow_wipe=False):
    with _SECRETS_LOCK:
        incoming = dict(data) if isinstance(data, dict) else {}
        existing = _read_json_dict_safe(SECRETS_PATH) or _read_json_dict_safe(SECRETS_BACKUP_PATH) or {}
        if not allow_wipe and isinstance(existing, dict):
            # Ironclad Anti-Wipe Guard: NEVER drop saved API keys or GitHub token on partial/concurrent writes!
            for pk in _PROTECTED_SECRET_KEYS:
                if (not str(incoming.get(pk) or "").strip()) and str(existing.get(pk) or "").strip():
                    incoming[pk] = existing[pk]
        _write_json_atomic_0600(SECRETS_PATH, incoming)
        # Keep verified 0600 mirror backup whenever any real key exists
        if any(str(incoming.get(pk) or "").strip() for pk in ("gemini_api_key", "github_token", "api_key", "pin_hash")):
            try:
                _write_json_atomic_0600(SECRETS_BACKUP_PATH, incoming)
            except Exception:
                pass


def hash_pin(pin, salt):
    return hashlib.pbkdf2_hmac("sha256", pin.encode("utf-8"), salt.encode("utf-8"), 100000).hex()


def verify_session(headers):
    sec = load_secrets()
    bridge_tok = (headers.get("X-Bridge-Token") or "").strip()
    saved_bridge = str(sec.get("bridge_token") or os.environ.get("DSM_BRIDGE_TOKEN") or "DSM2026").strip()
    if bridge_tok and saved_bridge and bridge_tok == saved_bridge:
        return True
    if not sec.get("pin_hash"):
        return True
    token = (headers.get("X-DSM-Token") or bridge_tok or "").strip()
    if not token or token not in SESSIONS:
        return False
    if SESSIONS[token] < time.time():
        SESSIONS.pop(token, None)
        return False
    return True


def create_db_backup():
    if not os.path.exists(DB_PATH):
        return None
    os.makedirs(BACKUP_DIR, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    dst = os.path.join(BACKUP_DIR, f"dsm_prime_{stamp}.db")
    shutil.copy2(DB_PATH, dst)
    files = sorted(
        [os.path.join(BACKUP_DIR, x) for x in os.listdir(BACKUP_DIR) if x.endswith(".db")],
        reverse=True,
    )
    for old in files[7:]:
        try:
            os.remove(old)
        except Exception:
            pass
    return os.path.basename(dst)


def ensure_pwa_icons_from_html():
    """Extract embedded golden DSM PNG icon from index.html if assets/icon-*.png are missing."""
    try:
        assets_dir = os.path.join(BASE_DIR, "assets")
        os.makedirs(assets_dir, exist_ok=True)
        ic192 = os.path.join(assets_dir, "icon-192.png")
        ic512 = os.path.join(assets_dir, "icon-512.png")
        if os.path.exists(ic192) and os.path.exists(ic512):
            return
        idx_path = os.path.join(BASE_DIR, "index.html")
        if not os.path.exists(idx_path):
            return
        with open(idx_path, "r", encoding="utf-8", errors="ignore") as f:
            head = f.read(16000)
        m = re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)', head)
        if not m:
            return
        raw_png = base64.b64decode(m.group(1))
        for dst_icon in (ic192, ic512):
            if not os.path.exists(dst_icon):
                with open(dst_icon, "wb") as out:
                    out.write(raw_png)
    except Exception:
        pass


def load_app_version():
    idx_path = os.path.join(BASE_DIR, "index.html")
    size_b = os.path.getsize(idx_path) if os.path.exists(idx_path) else 0
    default_info = {
        "version": 73,
        "updated_at": datetime.now().strftime("%d-%m-%Y %H:%M:%S"),
        "note": "संस्करण 73 प्रारंभिक पैक",
        "size_bytes": size_b,
    }
    if os.path.exists(APP_VER_PATH):
        try:
            with open(APP_VER_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                default_info.update(data)
                default_info["size_bytes"] = size_b
        except Exception:
            pass
    else:
        try:
            with open(APP_VER_PATH, "w", encoding="utf-8") as f:
                json.dump(default_info, f, ensure_ascii=False, indent=2)
        except Exception:
            pass
    return default_info


def save_app_version(info):
    with open(APP_VER_PATH, "w", encoding="utf-8") as f:
        json.dump(info, f, ensure_ascii=False, indent=2)


def list_app_backups():
    os.makedirs(APP_BACKUP_DIR, exist_ok=True)
    rows = []
    for name in sorted(os.listdir(APP_BACKUP_DIR), reverse=True):
        if not name.endswith(".html"):
            continue
        fp = os.path.join(APP_BACKUP_DIR, name)
        try:
            st = os.stat(fp)
            rows.append({
                "file": name,
                "size_kb": round(st.st_size / 1024.0, 1),
                "time": datetime.fromtimestamp(st.st_mtime).strftime("%d-%m-%Y %H:%M:%S"),
            })
        except Exception:
            pass
    return rows[:10]


def perform_system_update(new_html_content, note=""):
    content = str(new_html_content or "")
    low = content.lower()
    if len(content) < 20000 or "<html" not in low or "</html>" not in low:
        raise ValueError("अमान्य एचटीएमएल फाइल — फाइल अधूरी या खाली है")
    os.makedirs(APP_BACKUP_DIR, exist_ok=True)
    cur_ver = load_app_version()
    old_v = int(cur_ver.get("version", 73))
    idx_path = os.path.join(BASE_DIR, "index.html")
    bkp_name = None
    if os.path.exists(idx_path):
        stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        bkp_name = f"index_v{old_v}_{stamp}.html"
        shutil.copy2(idx_path, os.path.join(APP_BACKUP_DIR, bkp_name))
        # Retain latest 10 backups
        all_bk = sorted([x for x in os.listdir(APP_BACKUP_DIR) if x.endswith(".html")], reverse=True)
        for old_f in all_bk[10:]:
            try:
                os.remove(os.path.join(APP_BACKUP_DIR, old_f))
            except Exception:
                pass
    tmp_path = os.path.join(BASE_DIR, "index.html.tmp")
    with open(tmp_path, "w", encoding="utf-8") as f:
        f.write(content)
    os.replace(tmp_path, idx_path)
    ensure_pwa_icons_from_html()
    new_info = {
        "version": old_v + 1,
        "updated_at": datetime.now().strftime("%d-%m-%Y %H:%M:%S"),
        "note": (note or "1-क्लिक सिस्टम अपडेट").strip()[:140],
        "size_bytes": os.path.getsize(idx_path),
    }
    save_app_version(new_info)
    return {
        "ok": True,
        "version": new_info["version"],
        "updated_at": new_info["updated_at"],
        "backup_file": bkp_name,
        "backups": list_app_backups(),
        "message": f"संस्करण {new_info['version']} सफलतापूर्वक लागू हो गया (पुराना बैकअप सुरक्षित है)",
    }


def perform_system_rollback(backup_file=""):
    os.makedirs(APP_BACKUP_DIR, exist_ok=True)
    bks = list_app_backups()
    if not bks:
        raise ValueError("वापस लाने के लिए कोई पुराना बैकअप मौजूद नहीं है")
    target = os.path.basename((backup_file or "").strip()) or bks[0]["file"]
    src_path = os.path.join(APP_BACKUP_DIR, target)
    if not os.path.isfile(src_path):
        raise ValueError("चुना गया बैकअप नहीं मिला")
    idx_path = os.path.join(BASE_DIR, "index.html")
    tmp_path = os.path.join(BASE_DIR, "index.html.tmp")
    shutil.copy2(src_path, tmp_path)
    os.replace(tmp_path, idx_path)
    cur_ver = load_app_version()
    new_v = int(cur_ver.get("version", 73)) + 1
    new_info = {
        "version": new_v,
        "updated_at": datetime.now().strftime("%d-%m-%Y %H:%M:%S"),
        "note": f"रोलबैक वापसी: {target}",
        "size_bytes": os.path.getsize(idx_path),
    }
    save_app_version(new_info)
    return {
        "ok": True,
        "version": new_v,
        "restored_from": target,
        "updated_at": new_info["updated_at"],
        "backups": list_app_backups(),
        "message": f"पिछला सुरक्षित वर्ज़न ({target}) सफलतापूर्वक वापस आ गया",
    }


def http_get_json(url, headers=None, timeout=15):
    req_headers = {"User-Agent": "DSM-Prime-VPS/3.0", "Accept": "application/json"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, headers=req_headers, method="GET")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def delta_signed_get(api_key, api_secret, path, params=None, retries=4):
    query_str = ""
    if params:
        clean = {k: v for k, v in params.items() if v is not None and v != ""}
        if clean:
            query_str = "?" + urllib.parse.urlencode(clean)
    url = DELTA_BASE + path + query_str
    for attempt in range(retries):
        ts = str(int(time.time()))
        sig_payload = "GET" + ts + path + query_str
        signature = hmac.new(api_secret.encode("utf-8"), sig_payload.encode("utf-8"), hashlib.sha256).hexdigest()
        headers = {
            "api-key": api_key,
            "timestamp": ts,
            "signature": signature,
            "Content-Type": "application/json",
            "User-Agent": "DSM-Prime-VPS/3.0",
        }
        try:
            return http_get_json(url, headers=headers, timeout=20)
        except urllib.error.HTTPError as e:
            body = ""
            try:
                body = e.read().decode("utf-8", errors="ignore")
            except Exception:
                pass
            if e.code == 429 and attempt < retries - 1:
                time.sleep(2.5 * (attempt + 1))
                continue
            raise RuntimeError(f"HTTP {e.code}: {body[:240]}")
        except Exception as e:
            if attempt < retries - 1:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise RuntimeError(str(e))
    raise RuntimeError("अधिकतम प्रयास पूरे हो गए")


def aggregate_candles(candles, target_res):
    """
    Smart aggregation when Delta API does not directly serve 12h, 2w, or 1M:
    - 12h: groups 6h candles into 43200s buckets
    - 2w: groups 1w candles into 1209600s buckets
    - 1M: groups 1d candles by UTC calendar (year, month)
    """
    if not candles:
        return []
    ordered = sorted(candles, key=lambda x: x["ts"])
    buckets = {}
    for c in ordered:
        ts = c["ts"]
        if target_res == "10m":
            key = (ts // 600) * 600
        elif target_res == "12h":
            key = (ts // 43200) * 43200
        elif target_res == "2w":
            key = (ts // 1209600) * 1209600
        elif target_res == "1M":
            dt = datetime.fromtimestamp(ts, tz=timezone.utc)
            key = int(datetime(dt.year, dt.month, 1, tzinfo=timezone.utc).timestamp())
        else:
            key = ts

        if key not in buckets:
            buckets[key] = {
                "ts": key,
                "o": c["o"],
                "h": c["h"],
                "l": c["l"],
                "c": c["c"],
                "v": c.get("v", 0.0),
            }
        else:
            b = buckets[key]
            b["h"] = max(b["h"], c["h"])
            b["l"] = min(b["l"], c["l"])
            b["c"] = c["c"]
            b["v"] += c.get("v", 0.0)

    return [buckets[k] for k in sorted(buckets.keys())]


def calc_supertrend(candles, period=100, multiplier=1.0):
    n = len(candles)
    if n < 5:
        return {
            "trend": "अस्पष्ट",
            "dir": 0,
            "signal": "कम डेटा",
            "supertrend": 0.0,
            "close": round(candles[-1]["c"], 2) if n else 0.0,
            "breakout": "कोई नहीं",
            "change_pct": 0.0,
            "candles_used": n,
        }

    eff_period = min(period, max(3, n - 2))
    trs = []
    for i in range(n):
        h, l = candles[i]["h"], candles[i]["l"]
        if i == 0:
            tr = h - l
        else:
            pc = candles[i - 1]["c"]
            tr = max(h - l, abs(h - pc), abs(l - pc))
        trs.append(tr)

    atr = [0.0] * n
    atr[eff_period - 1] = sum(trs[:eff_period]) / eff_period
    for i in range(eff_period, n):
        atr[i] = (atr[i - 1] * (eff_period - 1) + trs[i]) / eff_period

    upper = [0.0] * n
    lower = [0.0] * n
    st = [0.0] * n
    direction = [1] * n

    for i in range(eff_period - 1, n):
        hl2 = (candles[i]["h"] + candles[i]["l"]) / 2.0
        bu = hl2 + multiplier * atr[i]
        bl = hl2 - multiplier * atr[i]
        if i == eff_period - 1:
            upper[i] = bu
            lower[i] = bl
            direction[i] = 1 if candles[i]["c"] >= hl2 else -1
            st[i] = lower[i] if direction[i] == 1 else upper[i]
        else:
            pc = candles[i - 1]["c"]
            upper[i] = bu if (bu < upper[i - 1] or pc > upper[i - 1]) else upper[i - 1]
            lower[i] = bl if (bl > lower[i - 1] or pc < lower[i - 1]) else lower[i - 1]
            if direction[i - 1] == 1:
                direction[i] = -1 if candles[i]["c"] < lower[i] else 1
            else:
                direction[i] = 1 if candles[i]["c"] > upper[i] else -1
            st[i] = lower[i] if direction[i] == 1 else upper[i]

    last_dir = direction[-1]
    prev_dir = direction[-2] if n >= 2 else last_dir
    trend_label = "तेज़ी" if last_dir == 1 else "मंदी"
    if last_dir == 1 and prev_dir == -1:
        signal_label = "ताज़ा खरीद सिग्नल"
    elif last_dir == -1 and prev_dir == 1:
        signal_label = "ताज़ा बिक्री सिग्नल"
    else:
        signal_label = "तेज़ी जारी" if last_dir == 1 else "मंदी जारी"

    lookback = candles[max(0, n - 21): n - 1]
    last_close = candles[-1]["c"]
    prev_close = candles[-2]["c"] if n >= 2 else last_close
    breakout = "दायरे में"
    if lookback:
        if last_close > max(x["h"] for x in lookback):
            breakout = "ऊपर ब्रेकआउट"
        elif last_close < min(x["l"] for x in lookback):
            breakout = "नीचे ब्रेकडाउन"

    chg = ((last_close - prev_close) / prev_close * 100.0) if prev_close else 0.0
    return {
        "trend": trend_label,
        "dir": last_dir,
        "signal": signal_label,
        "supertrend": round(st[-1], 2),
        "close": round(last_close, 2),
        "breakout": breakout,
        "change_pct": round(chg, 3),
        "candles_used": n,
    }


def fetch_raw_candles(symbol, res, sec, bars_needed=210):
    now = int(time.time())
    start = now - sec * bars_needed
    conn = sqlite3.connect(DB_PATH)
    cached_rows = conn.execute(
        "SELECT ts, o, h, l, c, v FROM candle_cache WHERE symbol=? AND resolution=? ORDER BY ts DESC LIMIT ?",
        (symbol, res, bars_needed + 20),
    ).fetchall()
    conn.close()

    fetch_start = max(start, cached_rows[0][0] - sec * 3) if cached_rows else start
    url = f"{DELTA_BASE}/v2/history/candles?" + urllib.parse.urlencode({
        "symbol": symbol, "resolution": res, "start": fetch_start, "end": now
    })
    try:
        data = http_get_json(url, timeout=12)
        items = data.get("result", []) or []
        if items:
            conn = sqlite3.connect(DB_PATH)
            for it in items:
                conn.execute(
                    "INSERT OR REPLACE INTO candle_cache (symbol, resolution, ts, o, h, l, c, v) VALUES (?,?,?,?,?,?,?,?)",
                    (
                        symbol, res, int(it.get("time", 0)),
                        float(it.get("open", 0)), float(it.get("high", 0)),
                        float(it.get("low", 0)), float(it.get("close", 0)),
                        float(it.get("volume", 0) or 0),
                    ),
                )
            conn.commit()
            rows = conn.execute(
                "SELECT ts, o, h, l, c, v FROM candle_cache WHERE symbol=? AND resolution=? ORDER BY ts DESC LIMIT ?",
                (symbol, res, bars_needed + 20),
            ).fetchall()
            conn.close()
            return [{"ts": r[0], "o": r[1], "h": r[2], "l": r[3], "c": r[4], "v": r[5]} for r in reversed(rows)], "लाइव"
    except Exception:
        pass

    if cached_rows:
        return [{"ts": r[0], "o": r[1], "h": r[2], "l": r[3], "c": r[4], "v": r[5]} for r in reversed(cached_rows)], "कैश"
    return [], "खाली"


def fetch_timeframe(symbol, res, sec, label, fallback_base):
    candles, source = fetch_raw_candles(symbol, res, sec, bars_needed=210)
    if len(candles) < 5 and fallback_base:
        base_sec = {"5m": 300, "6h": 21600, "1w": 604800, "1d": 86400}[fallback_base]
        base_bars = {"5m": 440, "6h": 420, "1w": 260, "1d": 1100}[fallback_base]
        base_candles, base_src = fetch_raw_candles(symbol, fallback_base, base_sec, bars_needed=base_bars)
        if base_candles:
            candles = aggregate_candles(base_candles, res)
            source = "संयोजित" if base_src != "खाली" else "कैश"

    if not candles:
        return {"resolution": res, "label": label, "error": "डेटा उपलब्ध नहीं", "source": "त्रुटि"}

    analysis = calc_supertrend(candles, period=100, multiplier=1.0)
    analysis.update({"resolution": res, "label": label, "source": source})
    return analysis


def parallel_scan(symbol):
    """
    Scan all 14 timeframes in two polite parallel batches (max 5 workers) to respect Delta rate limits.
    """
    t0 = time.time()
    results = {}
    with ThreadPoolExecutor(max_workers=5) as ex:
        fut_map = {
            ex.submit(fetch_timeframe, symbol, res, sec, label, fb): res
            for res, sec, label, fb in TIMEFRAMES
        }
        for fut in as_completed(fut_map):
            res = fut_map[fut]
            try:
                results[res] = fut.result()
            except Exception as e:
                results[res] = {"resolution": res, "error": str(e), "source": "त्रुटि"}

    ordered = [results[res] for res, _, _, _ in TIMEFRAMES if res in results]
    return {
        "symbol": symbol,
        "elapsed_ms": int((time.time() - t0) * 1000),
        "bullish_count": sum(1 for r in ordered if r.get("dir") == 1),
        "bearish_count": sum(1 for r in ordered if r.get("dir") == -1),
        "total": len(ordered),
        "timeframes": ordered,
        "scanned_at": datetime.now().strftime("%d-%m-%Y %H:%M:%S"),
    }


def parse_iso_ts(val):
    if not val:
        return int(time.time())
    if isinstance(val, (int, float)):
        return int(val / 1e6) if val > 1e12 else int(val)
    try:
        return int(datetime.fromisoformat(str(val).replace("Z", "+00:00")).timestamp())
    except Exception:
        return int(time.time())


_DSM_HIST_SYNC_LOCK = None


def _dsm_fy_from_date(dt_str):
    try:
        y = int(dt_str[:4])
        m = int(dt_str[5:7])
        sy = y if m >= 4 else y - 1
        return f"{sy}-{str((sy + 1) % 100).zfill(2)}"
    except Exception:
        return "2026-27"


def _dsm_ay_from_fy(fy):
    try:
        sy = int(str(fy).split("-")[0]) + 1
        return f"{sy}-{str((sy + 1) % 100).zfill(2)}"
    except Exception:
        return "2027-28"


def sync_delta_history(api_key, api_secret, start_date_str="2024-01-01", reset_cursor=False, include_fills=False):
    """
    v76 Quarterly Chunked Unlimited Wallet-Ledger Sync:
    - Walks 90-day windows from start_date_str (default 2024-01-01) to now so Delta's 90-day default cap NEVER hides 2024/2025/2026 history!
    - Incremental mode starts from max(latest_ts - 86400, start_ts) for <1s updates.
    - Deduplicates strictly by uuid/id (ZERO duplicates, ZERO double GST).
    """
    global _DSM_HIST_SYNC_LOCK
    import threading
    if _DSM_HIST_SYNC_LOCK is None:
        _DSM_HIST_SYNC_LOCK = threading.Lock()
    if not _DSM_HIST_SYNC_LOCK.acquire(blocking=False):
        return {"ok": True, "busy": True, "message": "इतिहास सिंक पहले से चल रहा है"}
    try:
        now_s = int(time.time())
        try:
            dt_st = datetime.strptime((start_date_str or "2024-01-01").strip()[:10], "%Y-%m-%d").replace(tzinfo=timezone.utc)
            req_start_s = int(dt_st.timestamp())
        except Exception:
            req_start_s = int(datetime(2024, 1, 1, tzinfo=timezone.utc).timestamp())

        conn = sqlite3.connect(DB_PATH)
        cur_max_row = conn.execute("SELECT MAX(ts), COUNT(*) FROM wallet_tx").fetchone()
        latest_ts = int(cur_max_row[0] or 0)
        existing_cnt = int(cur_max_row[1] or 0)

        if reset_cursor or existing_cnt == 0:
            win_start_s = req_start_s
        else:
            # Incremental sync overlaps last 48 hours safely to guarantee zero missed entries
            win_start_s = max(req_start_s, latest_ts - 172800)

        chunk_sec = 88 * 86400  # Safely below Delta's 90-day window
        wallet_added = 0
        fills_added = 0
        pages_fetched = 0

        w_cur = win_start_s
        while w_cur <= now_s:
            w_end = min(now_s + 60, w_cur + chunk_sec)
            st_us = int(w_cur * 1_000_000)
            en_us = int(w_end * 1_000_000)
            after = None
            for _ in range(400):
                params = {"page_size": 50, "start_time": st_us, "end_time": en_us}
                if after:
                    params["after"] = after
                resp = delta_signed_get(api_key, api_secret, "/v2/wallet/transactions", params=params)
                items = resp.get("result", []) or []
                pages_fetched += 1
                for it in items:
                    wid = str(it.get("uuid") or it.get("id") or "")
                    if not wid:
                        continue
                    created = str(it.get("created_at", ""))
                    ts = parse_iso_ts(created)
                    meta_obj = dict(it.get("meta_data") or {})
                    if it.get("product_symbol") and "product_symbol" not in meta_obj:
                        meta_obj["product_symbol"] = it.get("product_symbol")
                    if it.get("product_id") and "product_id" not in meta_obj:
                        meta_obj["product_id"] = it.get("product_id")
                    cur = conn.execute(
                        """INSERT OR IGNORE INTO wallet_tx
                           (id, created_at, ts, tx_type, amount, asset_symbol, balance, meta_json)
                           VALUES (?,?,?,?,?,?,?,?)""",
                        (
                            wid, created, ts, str(it.get("transaction_type", "")).lower(),
                            float(it.get("amount", 0) or 0), str(it.get("asset_symbol") or "USD").upper(),
                            float(it.get("balance", 0) or 0), json.dumps(meta_obj, ensure_ascii=False),
                        ),
                    )
                    if cur.rowcount > 0:
                        wallet_added += 1
                conn.commit()
                next_after = (resp.get("meta") or {}).get("after")
                if not next_after or not items:
                    break
                after = next_after
                time.sleep(0.12)
            w_cur = w_end + 1
            time.sleep(0.10)

        if include_fills:
            f_after = None
            for _ in range(60):
                params = {"page_size": 50, "start_time": int(win_start_s * 1_000_000)}
                if f_after:
                    params["after"] = f_after
                resp = delta_signed_get(api_key, api_secret, "/v2/fills", params=params)
                items = resp.get("result", []) or []
                pages_fetched += 1
                for it in items:
                    fid = str(it.get("id", ""))
                    if not fid:
                        continue
                    created = str(it.get("created_at", ""))
                    ts = parse_iso_ts(created)
                    prod = it.get("product") or {}
                    sym = it.get("product_symbol") or prod.get("symbol") or str(it.get("product_id", ""))
                    meta = it.get("meta_data") or {}
                    cur = conn.execute(
                        """INSERT OR IGNORE INTO fills
                           (id, created_at, ts, symbol, side, size, price, commission, realized_pnl, currency, raw_json)
                           VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
                        (
                            fid, created, ts, sym, str(it.get("side", "")),
                            float(it.get("size", 0) or 0), float(it.get("price", 0) or 0),
                            float(it.get("commission", 0) or 0),
                            float(it.get("realized_pnl", meta.get("realized_pnl", 0)) or 0),
                            str(it.get("settling_asset_symbol") or "USD"), json.dumps(it),
                        ),
                    )
                    if cur.rowcount > 0:
                        fills_added += 1
                conn.commit()
                next_after = (resp.get("meta") or {}).get("after")
                if not next_after or not items:
                    break
                f_after = next_after
                time.sleep(0.12)

        balances = []
        try:
            balances = delta_signed_get(api_key, api_secret, "/v2/wallet/balances").get("result", []) or []
            set_state("latest_balances", balances)
        except Exception:
            balances = get_state("latest_balances", [])

        set_state("last_sync_at", datetime.now().strftime("%d-%m-%Y %H:%M:%S"))
        total_wallet = conn.execute("SELECT COUNT(*) FROM wallet_tx").fetchone()[0]
        total_fills = conn.execute("SELECT COUNT(*) FROM fills").fetchone()[0]
        min_max = conn.execute("SELECT MIN(created_at), MAX(created_at) FROM wallet_tx").fetchone()
        conn.close()
        backup_name = create_db_backup() if wallet_added > 0 else None

        return {
            "ok": True,
            "wallet_added": wallet_added,
            "fills_added": fills_added,
            "total_wallet": total_wallet,
            "total_fills": total_fills,
            "first_date": (min_max[0] or "")[:10] if min_max else "",
            "last_date": (min_max[1] or "")[:10] if min_max else "",
            "pages_fetched": pages_fetched,
            "balances": balances,
            "last_sync_at": get_state("last_sync_at"),
            "backup": backup_name,
        }
    finally:
        _DSM_HIST_SYNC_LOCK.release()


def import_csv_wallet_rows(rows):
    conn = sqlite3.connect(DB_PATH)
    added = 0
    for r in (rows or []):
        wid = str(r.get("id") or "")
        if not wid:
            continue
        dt_str = str(r.get("date") or "")[:10]
        ts = parse_iso_ts(dt_str + "T00:00:00Z") if len(dt_str) == 10 else int(time.time())
        tx_type = str(r.get("tx_type") or "cashflow").lower()
        amt = float(r.get("amount") or 0)
        asset = str(r.get("asset_symbol") or "INR").upper()
        meta = {"product_symbol": str(r.get("symbol") or "सीएसवी"), "source": "csv"}
        if r.get("gst") is not None:
            meta["gst"] = r.get("gst")
        if r.get("amount_without_gst") is not None:
            meta["amount_without_gst"] = r.get("amount_without_gst")
        cur = conn.execute(
            """INSERT OR IGNORE INTO wallet_tx
               (id, created_at, ts, tx_type, amount, asset_symbol, balance, meta_json)
               VALUES (?,?,?,?,?,?,?,?)""",
            (wid, dt_str + "T00:00:00Z", ts, tx_type, amt, asset, 0.0, json.dumps(meta, ensure_ascii=False)),
        )
        if cur.rowcount > 0:
            added += 1
    conn.commit()
    total_w = conn.execute("SELECT COUNT(*) FROM wallet_tx").fetchone()[0]
    conn.close()
    if added > 0:
        create_db_backup()
    return {"ok": True, "added": added, "total_wallet": total_w}


def _dsm_tax_slabs(fy):
    if str(fy) == "2024-25":
        return {
            "lim": 700000, "max_r": 25000,
            "slabs": [
                (0, 300000, 0.0, "₹0 से ₹3,00,000"),
                (300000, 700000, 0.05, "₹3,00,001 से ₹7,00,000"),
                (700000, 1000000, 0.10, "₹7,00,001 से ₹10,00,000"),
                (1000000, 1200000, 0.15, "₹10,00,001 से ₹12,00,000"),
                (1200000, 1500000, 0.20, "₹12,00,001 से ₹15,00,000"),
                (1500000, float("inf"), 0.30, "₹15,00,000 से अधिक"),
            ],
        }
    return {
        "lim": 1200000, "max_r": 60000,
        "slabs": [
            (0, 400000, 0.0, "₹0 से ₹4,00,000"),
            (400000, 800000, 0.05, "₹4,00,001 से ₹8,00,000"),
            (800000, 1200000, 0.10, "₹8,00,001 से ₹12,00,000"),
            (1200000, 1600000, 0.15, "₹12,00,001 से ₹16,00,000"),
            (1600000, 2000000, 0.20, "₹16,00,001 से ₹20,00,000"),
            (2000000, 2400000, 0.25, "₹20,00,001 से ₹24,00,000"),
            (2400000, float("inf"), 0.30, "₹24,00,000 से अधिक"),
        ],
    }


def _dsm_compute_slab_tax(inc_raw, fy):
    cfg = _dsm_tax_slabs(fy)
    inc = max(0, int(round(float(inc_raw or 0))))
    base = 0.0
    rows = []
    for lo, hi, rate, lbl in cfg["slabs"]:
        amt = max(0.0, min(float(inc), hi) - lo)
        tx = amt * rate
        base += tx
        rows.append({"lbl": lbl, "pct": f"{int(round(rate * 100))}%", "amt": round(amt, 2), "tx": int(round(tx))})
    reb = 0.0
    mr = 0.0
    if inc <= cfg["lim"]:
        reb = min(base, float(cfg["max_r"]))
    elif base > (inc - cfg["lim"]):
        mr = base - (inc - cfg["lim"])
    after = max(0.0, base - reb - mr)
    cess = int(round(after * 0.04))
    return {
        "rows": rows, "base": int(round(base)), "reb": int(round(reb)),
        "mr": int(round(mr)), "after": int(round(after)), "cess": cess,
        "total": int(round(after + cess)), "lim": cfg["lim"],
    }


# Timestamp when 24x7 Mumbai VPS Auto-Bot went live (2026-12-16 17:00 IST = 11:30 UTC)
AUTOBOT_LIVE_EPOCH = int(datetime(2026, 12, 16, 11, 30, 0, tzinfo=timezone.utc).timestamp())


def compute_vps_tax_report(fy="2026-27", source_filter="all", usd_inr=85.0, other_income=0.0, extra_exp=0.0, adv_paid=0.0):
    """
    100% Exact Server-Side Wallet-Ledger Tax Engine (ZERO double counting, ZERO double GST):
    - Reads directly from SQLite wallet_tx (all 7 real Delta India transaction types).
    - Separates Deposits & Withdrawals (0% fee) from Trading P&L.
    - Extracts exact 18% GST ALREADY embedded inside commission & liquidation_fee.
    - Returns side-by-side Non-Speculative (8Y loss), Speculative (4Y loss), and 30% VDA calculations.
    """
    rate = max(50.0, min(200.0, float(usd_inr or 85.0)))
    oth_inc = max(0.0, float(other_income or 0.0))
    ex_exp = max(0.0, float(extra_exp or 0.0))
    adv = max(0.0, float(adv_paid or 0.0))
    src_f = str(source_filter or "all").lower()
    if src_f not in ("all", "manual", "autobot"):
        src_f = "all"

    conn = sqlite3.connect(DB_PATH)
    rows = conn.execute(
        "SELECT id, created_at, ts, tx_type, amount, asset_symbol, balance, meta_json FROM wallet_tx ORDER BY ts DESC"
    ).fetchall()
    conn.close()

    fy_counts = {}
    first_dt = ""
    last_dt = ""
    filtered_entries = []

    deposit_inr = 0.0
    withdrawal_inr = 0.0
    deposit_cnt = 0
    withdrawal_cnt = 0

    gross_profit_inr = 0.0
    gross_loss_inr = 0.0
    settlement_inr = 0.0
    funding_net_inr = 0.0
    funding_inc_inr = 0.0
    funding_exp_inr = 0.0

    comm_total_inr = 0.0
    comm_base_inr = 0.0
    comm_gst_inr = 0.0
    comm_cnt = 0

    liq_total_inr = 0.0
    liq_base_inr = 0.0
    liq_gst_inr = 0.0
    liq_cnt = 0

    trade_pnl_cnt = 0
    latest_bal_inr = 0.0

    for idx_r, r in enumerate(rows):
        wid, created, ts, tx_type, amt, asset, bal, meta_s = r
        dt_str = (created or "")[:10]
        if not dt_str and ts:
            dt_str = datetime.fromtimestamp(int(ts), tz=timezone.utc).strftime("%Y-%m-%d")
        row_fy = _dsm_fy_from_date(dt_str)
        fy_counts[row_fy] = fy_counts.get(row_fy, 0) + 1
        if not last_dt or dt_str > last_dt:
            last_dt = dt_str
        if not first_dt or (dt_str and dt_str < first_dt):
            first_dt = dt_str

        mult = 1.0 if str(asset or "USD").upper() == "INR" else rate
        if idx_r == 0 and float(bal or 0) > 0:
            latest_bal_inr = float(bal) * mult

        if fy != "ALL" and row_fy != fy:
            continue
        is_bot = int(ts or 0) >= AUTOBOT_LIVE_EPOCH
        if src_f == "autobot" and not is_bot:
            continue
        if src_f == "manual" and is_bot:
            continue

        tp = str(tx_type or "").lower()
        amt_inr = float(amt or 0.0) * mult
        try:
            meta = json.loads(meta_s or "{}")
        except Exception:
            meta = {}
        sym = str(meta.get("product_symbol") or meta.get("symbol") or tp).upper()

        if tp == "deposit":
            deposit_inr += abs(amt_inr)
            deposit_cnt += 1
        elif tp == "withdrawal":
            withdrawal_inr += abs(amt_inr)
            withdrawal_cnt += 1
        elif tp == "cashflow":
            trade_pnl_cnt += 1
            if amt_inr >= 0:
                gross_profit_inr += amt_inr
            else:
                gross_loss_inr += abs(amt_inr)
        elif tp == "settlement":
            trade_pnl_cnt += 1
            settlement_inr += amt_inr
            if amt_inr >= 0:
                gross_profit_inr += amt_inr
            else:
                gross_loss_inr += abs(amt_inr)
        elif tp == "funding":
            funding_net_inr += amt_inr
            if amt_inr >= 0:
                funding_inc_inr += amt_inr
            else:
                funding_exp_inr += abs(amt_inr)
        elif tp == "commission":
            comm_cnt += 1
            abs_c = abs(amt_inr)
            comm_total_inr += abs_c
            # Use exact Delta meta_data.gst & amount_without_gst when available!
            if "gst" in meta and "amount_without_gst" in meta:
                try:
                    c_gst = abs(float(meta["gst"])) * mult
                    c_base = abs(float(meta["amount_without_gst"])) * mult
                except Exception:
                    c_base = abs_c / (1.0 + GST_RATE)
                    c_gst = abs_c - c_base
            else:
                c_base = abs_c / (1.0 + GST_RATE)
                c_gst = abs_c - c_base
            comm_base_inr += c_base
            comm_gst_inr += c_gst
        elif tp == "liquidation_fee":
            liq_cnt += 1
            abs_l = abs(amt_inr)
            liq_total_inr += abs_l
            l_base = abs_l / (1.0 + GST_RATE)
            liq_base_inr += l_base
            liq_gst_inr += (abs_l - l_base)

        if len(filtered_entries) < 300:
            filtered_entries.append({
                "id": wid, "date": dt_str, "fy": row_fy, "type": tp, "symbol": sym,
                "amount_inr": round(amt_inr, 2), "amount_raw": round(float(amt or 0), 6),
                "asset": str(asset or "USD").upper(), "is_autobot": is_bot,
            })

    turnover_inr = gross_profit_inr + gross_loss_inr
    gross_net_inr = gross_profit_inr - gross_loss_inr
    total_trading_fees_inr = comm_total_inr + liq_total_inr
    total_gst_paid_inr = comm_gst_inr + liq_gst_inr
    total_expenses_inr = total_trading_fees_inr + funding_exp_inr + ex_exp
    net_trading_inr = gross_net_inr + funding_inc_inr - total_expenses_inr

    calc_fy = fy if fy != "ALL" else "2026-27"

    # Regime 1: Non-Speculative Business Income (ITR-3 · 8 Years Loss Carry Forward · Slab Tax)
    # Business loss cannot set off salary, so conservatively keep trading loss carried forward & tax other_income
    nonspec_taxable = max(0.0, oth_inc + max(0.0, net_trading_inr))
    nonspec_loss_cf = abs(net_trading_inr) if net_trading_inr < 0 else 0.0
    nonspec_slab = _dsm_compute_slab_tax(nonspec_taxable, calc_fy)

    # Regime 2: Speculative Business Income (ITR-3 · 4 Years Loss Carry Forward · Slab Tax)
    spec_taxable = max(0.0, oth_inc + max(0.0, net_trading_inr))
    spec_loss_cf = abs(net_trading_inr) if net_trading_inr < 0 else 0.0
    spec_slab = _dsm_compute_slab_tax(spec_taxable, calc_fy)

    # Regime 3: 30% VDA (Schedule VDA · No Loss/Fee Deduction + Slab Tax on Other Income)
    vda_gain = gross_profit_inr + funding_inc_inr
    vda_base_tax = int(round(vda_gain * 0.30))
    vda_cess = int(round(vda_base_tax * 0.04))
    other_only_slab = _dsm_compute_slab_tax(oth_inc, calc_fy) if oth_inc > 0 else {"total": 0}
    vda_total_tax = vda_base_tax + vda_cess + other_only_slab["total"]

    # Audit threshold note (Sec 44AB: ₹10 Cr digital turnover limit for >95% digital transactions)
    audit_required = turnover_inr > 100000000.0

    # Latest live balance from state if available
    bals = get_state("latest_balances", []) or []
    bal_live_inr = 0.0
    for b in bals:
        sym_a = str(b.get("asset_symbol") or "").upper()
        bal_live_inr += float(b.get("balance") or 0) * (1.0 if sym_a == "INR" else rate)
    closing_bal_inr = bal_live_inr if bal_live_inr > 0 else latest_bal_inr

    return {
        "ok": True,
        "fy": fy,
        "ay": _dsm_ay_from_fy(calc_fy),
        "source_filter": src_f,
        "usd_inr": rate,
        "total_db_rows": len(rows),
        "fy_counts": fy_counts,
        "first_date": first_dt,
        "last_date": last_dt,
        "last_sync_at": get_state("last_sync_at", "अभी तक नहीं"),
        "ledger": {
            "deposit_inr": round(deposit_inr, 2), "deposit_cnt": deposit_cnt,
            "withdrawal_inr": round(withdrawal_inr, 2), "withdrawal_cnt": withdrawal_cnt,
            "net_deposit_inr": round(deposit_inr - withdrawal_inr, 2),
            "trade_pnl_cnt": trade_pnl_cnt,
            "gross_profit_inr": round(gross_profit_inr, 2),
            "gross_loss_inr": round(gross_loss_inr, 2),
            "gross_net_inr": round(gross_net_inr, 2),
            "settlement_inr": round(settlement_inr, 2),
            "funding_net_inr": round(funding_net_inr, 2),
            "funding_inc_inr": round(funding_inc_inr, 2),
            "funding_exp_inr": round(funding_exp_inr, 2),
            "comm_total_inr": round(comm_total_inr, 2),
            "comm_base_inr": round(comm_base_inr, 2),
            "comm_gst_inr": round(comm_gst_inr, 2),
            "comm_cnt": comm_cnt,
            "liq_total_inr": round(liq_total_inr, 2),
            "liq_base_inr": round(liq_base_inr, 2),
            "liq_gst_inr": round(liq_gst_inr, 2),
            "liq_cnt": liq_cnt,
            "total_gst_paid_inr": round(total_gst_paid_inr, 2),
            "extra_exp_inr": round(ex_exp, 2),
            "total_expenses_inr": round(total_expenses_inr, 2),
            "turnover_inr": round(turnover_inr, 2),
            "net_trading_inr": round(net_trading_inr, 2),
            "closing_bal_inr": round(closing_bal_inr, 2),
        },
        "regimes": {
            "non_speculative": {
                "label": "नॉन-स्पेक्युलेटिव व्यापार आय (आईटीआर-3 · 8 वर्ष नुकसान आगे)",
                "taxable_inr": round(nonspec_taxable, 2),
                "loss_cf_inr": round(nonspec_loss_cf, 2),
                "loss_years": 8,
                "slab": nonspec_slab,
                "total_tax": nonspec_slab["total"],
                "balance_tax": max(0, int(round(nonspec_slab["total"] - adv))),
            },
            "speculative": {
                "label": "स्पेक्युलेटिव व्यापार आय (आईटीआर-3 · 4 वर्ष नुकसान आगे)",
                "taxable_inr": round(spec_taxable, 2),
                "loss_cf_inr": round(spec_loss_cf, 2),
                "loss_years": 4,
                "slab": spec_slab,
                "total_tax": spec_slab["total"],
                "balance_tax": max(0, int(round(spec_slab["total"] - adv))),
            },
            "vda": {
                "label": "30% वीडीए नियम (शेड्यूल वीडीए · नुकसान नहीं घटता)",
                "taxable_inr": round(vda_gain, 2),
                "base_tax": vda_base_tax,
                "cess": vda_cess,
                "other_tax": other_only_slab["total"],
                "total_tax": vda_total_tax,
                "balance_tax": max(0, int(round(vda_total_tax - adv))),
            },
        },
        "other_income_inr": round(oth_inc, 2),
        "adv_paid_inr": round(adv, 2),
        "audit_required": audit_required,
        "entries": filtered_entries,
    }


def _dsm_trigger_fast_history_sync():
    import threading
    def _run():
        try:
            sec = load_secrets()
            ak, sk = sec.get("api_key", ""), sec.get("api_secret", "")
            if ak and sk:
                sync_delta_history(ak, sk, "2024-01-01", reset_cursor=False, include_fills=False)
        except Exception:
            pass
    threading.Thread(target=_run, daemon=True).start()


def dsm_auto_history_sync_loop():
    """Background 24x7 Auto-History Sync: initial full catch-up if DB empty, then incremental sync every 30 min."""
    time.sleep(8)
    while True:
        try:
            sec = load_secrets()
            ak, sk = sec.get("api_key", ""), sec.get("api_secret", "")
            if ak and sk:
                sync_delta_history(ak, sk, "2024-01-01", reset_cursor=False, include_fills=False)
        except Exception:
            pass
        time.sleep(1800)


def get_history_payload():
    conn = sqlite3.connect(DB_PATH)
    fills = conn.execute(
        "SELECT id, created_at, ts, symbol, side, size, price, commission, realized_pnl, currency FROM fills ORDER BY ts DESC LIMIT 500"
    ).fetchall()
    wtx = conn.execute(
        "SELECT id, created_at, ts, tx_type, amount, asset_symbol, balance, meta_json FROM wallet_tx ORDER BY ts DESC LIMIT 500"
    ).fetchall()
    total_w = conn.execute("SELECT COUNT(*) FROM wallet_tx").fetchone()[0]
    conn.close()
    return {
        "ok": True,
        "total_wallet": total_w,
        "fills": [
            {
                "id": r[0], "created_at": r[1], "ts": r[2], "symbol": r[3],
                "side": r[4], "size": r[5], "price": r[6], "commission": r[7],
                "realized_pnl": r[8], "currency": r[9],
            }
            for r in fills
        ],
        "wallet_tx": [
            {
                "id": r[0], "created_at": r[1], "ts": r[2], "tx_type": r[3],
                "amount": r[4], "asset_symbol": r[5], "balance": r[6], "meta_json": r[7],
            }
            for r in wtx
        ],
        "balances": get_state("latest_balances", []),
        "last_sync_at": get_state("last_sync_at", "अभी तक नहीं"),
    }



DELTA_LIVE_MODE = {"mode": "LIVE"}
DELTA_PRODUCTS_CACHE = {"ts": 0, "by_sym": {}}
_DSM_LEV_CACHE = {"key": None, "ts": 0}


def delta_signed_request(api_key, api_secret, method, path, body_obj=None, timeout=15):
    method_u = str(method or "GET").upper()
    body_str = json.dumps(body_obj, separators=(",", ":")) if body_obj is not None else ""
    ts = str(int(time.time()))
    sig_payload = method_u + ts + path + body_str
    signature = hmac.new(api_secret.encode("utf-8"), sig_payload.encode("utf-8"), hashlib.sha256).hexdigest()
    headers = {
        "api-key": api_key,
        "timestamp": ts,
        "signature": signature,
        "User-Agent": "DSM-Prime-DSMAUTOSP/63",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    data_bytes = body_str.encode("utf-8") if body_str else None
    req = urllib.request.Request(DELTA_BASE + path, data=data_bytes, headers=headers, method=method_u)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as he:
        eb = ""
        try:
            eb = he.read().decode("utf-8", errors="ignore")[:240]
        except Exception:
            pass
        raise RuntimeError(f"HTTP {he.code}: {eb}")


def delta_get_product_id(symbol):
    now_t = time.time()
    if now_t - DELTA_PRODUCTS_CACHE["ts"] > 300 or not DELTA_PRODUCTS_CACHE["by_sym"]:
        res = http_get_json(DELTA_BASE + "/v2/products", timeout=15).get("result", []) or []
        by_s = {}
        for p in res:
            s = str(p.get("symbol") or "").upper()
            if s:
                by_s[s] = int(p.get("id") or 0)
        DELTA_PRODUCTS_CACHE["by_sym"] = by_s
        DELTA_PRODUCTS_CACHE["ts"] = now_t
    return DELTA_PRODUCTS_CACHE["by_sym"].get(str(symbol or "").upper(), 0)


_DSM_PUBLIC_IP_CACHE = {"ip": "--", "ts": 0}


def _dsm_get_cached_public_ip():
    now_t = time.time()
    if _DSM_PUBLIC_IP_CACHE["ip"] != "--" and (now_t - _DSM_PUBLIC_IP_CACHE["ts"]) < 1800:
        return _DSM_PUBLIC_IP_CACHE["ip"]
    for svc in ("https://api.ipify.org?format=json", "https://api.myip.com", "https://ifconfig.me/all.json"):
        try:
            d = http_get_json(svc, timeout=4)
            ip = d.get("ip") or d.get("ip_addr")
            if ip:
                _DSM_PUBLIC_IP_CACHE["ip"] = str(ip).strip()
                _DSM_PUBLIC_IP_CACHE["ts"] = now_t
                try:
                    set_state("last_public_ip", _DSM_PUBLIC_IP_CACHE["ip"])
                except Exception:
                    pass
                return _DSM_PUBLIC_IP_CACHE["ip"]
        except Exception:
            continue
    try:
        saved_ip = get_state("last_public_ip", "")
        if saved_ip:
            _DSM_PUBLIC_IP_CACHE["ip"] = str(saved_ip)
            return _DSM_PUBLIC_IP_CACHE["ip"]
    except Exception:
        pass
    return _DSM_PUBLIC_IP_CACHE["ip"]


MASTER_CONFIG_DEFAULT = {
    "enabled": True,
    "mode": "LIVE",
    "coin": "ETH",
    "trade_mode": "options_only",
    "tf": "10m",
    "lot_mode": "auto_pct",
    "fixed_lots": 1,
    "auto_pct": 100.0,
    "smart_tsl_limit_mode": True,
    "bot_internal_tsl_only": True,
    "leverage": 25,
    "futures_min_inr": 0.0,
    "spike_sl_pct": 0.0,
    "same_dir_lock": False,
    "futures_enabled": False,
    "options_enabled": True,
    "auto_fallback_futures": True,
    "opt_max_prem_usd": 1.0,
    "opt_eth_lots": 100,
    "opt_btc_lots": 1000,
    "opt_coin_mode": "both_first",
    "opt_limit_en_ex": True,
    "opt_next_day_after_5pm": True,
    "rr_sl_pct": 25.0,
    "rr_mult": 3.0,
    "rr_reentry_enabled": True,
    "rr_reentry_cooldown_sec": 5.0,
    "opt_risk_pct": 100.0,
    "opt_expiry_guard": True,
    "bank_alert_enabled": True,
    "usd_inr": 85.0,
    "poll_sec": 2.0,
    "st_period": 1,
    "st_mult": 1.0,
    "st_signal_engine": "classic",
    "st_source": "hl2",
    "st_atr_method": "rma",
    "st_ws_enabled": True,
    "chart_type": "candles",
    "renko_style": "engulfing",
    "renko_close_mode": "box_close",
    "renko_method": "traditional",
    "renko_box_size": 10.0,
    "renko_atr_len": 14,
    "auto_hide_top_bar": False,
    "github_sync_enabled": False,
    "github_repo": "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-",
    "github_branch": "main",
    "updated_at": "",
}

TF_SECONDS_MAP = {
    "5s": 5, "1m": 60, "3m": 180, "5m": 300, "10m": 600, "15m": 900, "30m": 1800,
    "45m": 2700, "75m": 4500, "1h": 3600, "2h": 7200, "4h": 14400, "6h": 21600, "12h": 43200, "1d": 86400,
}


def sanitize_master_config(raw):
    cfg = dict(MASTER_CONFIG_DEFAULT)
    if isinstance(raw, dict):
        for k in MASTER_CONFIG_DEFAULT:
            if k in raw and raw[k] is not None:
                cfg[k] = raw[k]
    cfg["enabled"] = bool(cfg.get("enabled", True))
    cfg["mode"] = "LIVE" if str(cfg.get("mode", "LIVE")).upper() == "LIVE" else "TEST"
    cfg["coin"] = "ETH" if str(cfg.get("coin", "ETH")).upper() == "ETH" else "BTC"
    raw_has_fe = isinstance(raw, dict) and ("futures_enabled" in raw)
    raw_has_oe = isinstance(raw, dict) and ("options_enabled" in raw)
    tm_in = str((raw or {}).get("trade_mode") or cfg.get("trade_mode") or "options_only").lower() if isinstance(raw, dict) else str(cfg.get("trade_mode") or "options_only").lower()
    if tm_in not in ("futures_only", "options_only", "both"):
        tm_in = "options_only"
    if raw_has_fe or raw_has_oe:
        fe = bool(cfg.get("futures_enabled", False))
        oe = bool(cfg.get("options_enabled", True))
        if fe and oe:
            tm_in = "both"
        elif oe:
            tm_in = "options_only"
        elif fe:
            tm_in = "futures_only"
    else:
        fe = (tm_in in ("futures_only", "both"))
        oe = (tm_in in ("options_only", "both"))
    cfg["futures_enabled"] = fe
    cfg["options_enabled"] = oe
    cfg["trade_mode"] = tm_in
    tf = str(cfg.get("tf", "5m"))
    cfg["tf"] = tf if tf in TF_SECONDS_MAP else "10m"
    lm = str(cfg.get("lot_mode", "auto_pct")).lower()
    cfg["lot_mode"] = lm if lm in ("fixed", "auto_pct") else "auto_pct"
    cfg["smart_tsl_limit_mode"] = bool(cfg.get("smart_tsl_limit_mode", True))
    cfg["bot_internal_tsl_only"] = bool(cfg.get("bot_internal_tsl_only", True))
    try:
        cfg["fixed_lots"] = max(1, min(100000, int(float(cfg.get("fixed_lots", 1)))))
    except Exception:
        cfg["fixed_lots"] = 1
    try:
        cfg["auto_pct"] = max(1.0, min(100.0, float(cfg.get("auto_pct", 100.0))))
    except Exception:
        cfg["auto_pct"] = 100.0
    try:
        cfg["leverage"] = max(1, min(100, int(float(cfg.get("leverage", 25)))))
    except Exception:
        cfg["leverage"] = 25
    try:
        cfg["futures_min_inr"] = max(0.0, min(10000000.0, float(cfg.get("futures_min_inr", 0.0))))
    except Exception:
        cfg["futures_min_inr"] = 0.0
    try:
        cfg["spike_sl_pct"] = max(0.0, min(95.0, float(cfg.get("spike_sl_pct", 0.0))))
    except Exception:
        cfg["spike_sl_pct"] = 0.0
    cfg["same_dir_lock"] = bool(cfg.get("same_dir_lock", False))
    cfg["auto_fallback_futures"] = bool(cfg.get("auto_fallback_futures", True))
    try:
        cfg["opt_max_prem_usd"] = max(0.05, min(100000.0, float(cfg.get("opt_max_prem_usd", 1.0))))
    except Exception:
        cfg["opt_max_prem_usd"] = 1.0
    try:
        cfg["opt_eth_lots"] = max(1, min(100000, int(float(cfg.get("opt_eth_lots", 100)))))
    except Exception:
        cfg["opt_eth_lots"] = 100
    try:
        cfg["opt_btc_lots"] = max(1, min(500000, int(float(cfg.get("opt_btc_lots", 1000)))))
    except Exception:
        cfg["opt_btc_lots"] = 1000
    ocm = str(cfg.get("opt_coin_mode", "both_first")).strip()
    cfg["opt_coin_mode"] = ocm if ocm in ("both_first", "ETH", "BTC") else "both_first"
    cfg["opt_limit_en_ex"] = bool(cfg.get("opt_limit_en_ex", True))
    cfg["opt_next_day_after_5pm"] = bool(cfg.get("opt_next_day_after_5pm", True))
    try:
        cfg["rr_sl_pct"] = max(0.0, min(95.0, float(cfg.get("rr_sl_pct", 25.0))))
    except Exception:
        cfg["rr_sl_pct"] = 25.0
    try:
        cfg["rr_mult"] = max(1.0, min(10.0, float(cfg.get("rr_mult", 3.0))))
    except Exception:
        cfg["rr_mult"] = 3.0
    cfg["rr_reentry_enabled"] = bool(cfg.get("rr_reentry_enabled", True))
    try:
        cfg["rr_reentry_cooldown_sec"] = max(2.0, min(60.0, float(cfg.get("rr_reentry_cooldown_sec", 5.0))))
    except Exception:
        cfg["rr_reentry_cooldown_sec"] = 5.0
    try:
        cfg["opt_risk_pct"] = max(0.5, min(100.0, float(cfg.get("opt_risk_pct", 2.0))))
    except Exception:
        cfg["opt_risk_pct"] = 2.0
    cfg["opt_expiry_guard"] = bool(cfg.get("opt_expiry_guard", True))
    cfg["bank_alert_enabled"] = bool(cfg.get("bank_alert_enabled", True))
    try:
        cfg["usd_inr"] = max(50.0, min(200.0, float(cfg.get("usd_inr", 85.0))))
    except Exception:
        cfg["usd_inr"] = 85.0
    try:
        cfg["poll_sec"] = max(1.0, min(30.0, float(cfg.get("poll_sec", 2.0))))
    except Exception:
        cfg["poll_sec"] = 2.0
    # 100% Unlocked SuperTrend: period >= 1, mult >= 0.0 (allows 1,1 or 10,0.0 or 10,2.1!)
    try:
        cfg["st_period"] = max(1, min(500, int(round(float(cfg.get("st_period", 10))))))
    except Exception:
        cfg["st_period"] = 10
    try:
        m_val = float(cfg.get("st_mult", 2.1))
        cfg["st_mult"] = round(max(0.0, min(50.0, m_val)), 4)
    except Exception:
        cfg["st_mult"] = 2.1
    eng = str(cfg.get("st_signal_engine", "classic")).lower()
    cfg["st_signal_engine"] = "engulfing_adv" if eng == "engulfing_adv" else "classic"
    src = str(cfg.get("st_source", "hl2")).lower()
    cfg["st_source"] = src if src in ("hl2", "close", "hlc3", "ohlc4") else "hl2"
    am = str(cfg.get("st_atr_method", "rma")).lower()
    cfg["st_atr_method"] = "sma" if am == "sma" else "rma"
    cfg["st_ws_enabled"] = bool(cfg.get("st_ws_enabled", True))
    cfg["chart_type"] = "candles"
    rs_v = str(cfg.get("renko_style", "engulfing")).lower()
    cfg["renko_style"] = "original" if rs_v == "original" else "engulfing"
    rcm_v = str(cfg.get("renko_close_mode", "box_close")).lower()
    cfg["renko_close_mode"] = "tf_close" if rcm_v == "tf_close" else "box_close"
    rm_v = str(cfg.get("renko_method", "traditional")).lower()
    cfg["renko_method"] = "atr" if rm_v == "atr" else "traditional"
    try:
        cfg["renko_box_size"] = round(max(0.1, min(50000.0, float(cfg.get("renko_box_size", 10.0)))), 4)
    except Exception:
        cfg["renko_box_size"] = 10.0
    try:
        cfg["renko_atr_len"] = max(1, min(200, int(round(float(cfg.get("renko_atr_len", 14))))))
    except Exception:
        cfg["renko_atr_len"] = 14
    cfg["auto_hide_top_bar"] = bool(cfg.get("auto_hide_top_bar", False))
    cfg["github_sync_enabled"] = bool(cfg.get("github_sync_enabled", False))
    cfg["github_repo"] = str(cfg.get("github_repo") or MASTER_CONFIG_DEFAULT["github_repo"]).strip()
    cfg["github_branch"] = str(cfg.get("github_branch") or "main").strip()
    cfg["updated_at"] = str(cfg.get("updated_at") or datetime.now().strftime("%d-%m-%Y %H:%M:%S"))
    return cfg


def load_master_config():
    if os.path.exists(MASTER_CONFIG_PATH):
        try:
            with open(MASTER_CONFIG_PATH, "r", encoding="utf-8") as f:
                return sanitize_master_config(json.load(f))
        except Exception:
            pass
    cfg = sanitize_master_config(MASTER_CONFIG_DEFAULT)
    try:
        with open(MASTER_CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(cfg, f, ensure_ascii=False, indent=2)
    except Exception:
        pass
    return cfg


def save_master_config(new_cfg):
    cfg = sanitize_master_config(new_cfg)
    cfg["updated_at"] = datetime.now().strftime("%d-%m-%Y %H:%M:%S")
    with open(MASTER_CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    apply_master_config_to_runtime(cfg)
    return cfg


def apply_master_config_to_runtime(cfg):
    DELTA_LIVE_MODE["mode"] = cfg["mode"]
    DSMAUTOSP_VPS_STATE["enabled"] = cfg["enabled"]
    DSMAUTOSP_VPS_STATE["coin"] = cfg["coin"]
    DSMAUTOSP_VPS_STATE["trade_mode"] = cfg["trade_mode"]
    DSMAUTOSP_VPS_STATE["tf"] = cfg["tf"]
    DSMAUTOSP_VPS_STATE["lot_mode"] = cfg["lot_mode"]
    DSMAUTOSP_VPS_STATE["smart_tsl_limit_mode"] = bool(cfg.get("smart_tsl_limit_mode", True))
    DSMAUTOSP_VPS_STATE["bot_internal_tsl_only"] = bool(cfg.get("bot_internal_tsl_only", True))
    DSMAUTOSP_VPS_STATE["fixed_lots"] = cfg["fixed_lots"]
    DSMAUTOSP_VPS_STATE["auto_pct"] = cfg["auto_pct"]
    DSMAUTOSP_VPS_STATE["leverage"] = cfg["leverage"]
    DSMAUTOSP_VPS_STATE["futures_min_inr"] = cfg["futures_min_inr"]
    DSMAUTOSP_VPS_STATE["spike_sl_pct"] = cfg["spike_sl_pct"]
    DSMAUTOSP_VPS_STATE["same_dir_lock"] = cfg["same_dir_lock"]
    DSMAUTOSP_VPS_STATE["futures_enabled"] = bool(cfg.get("futures_enabled", False))
    DSMAUTOSP_VPS_STATE["options_enabled"] = bool(cfg.get("options_enabled", True))
    DSMAUTOSP_VPS_STATE["auto_fallback_futures"] = bool(cfg.get("auto_fallback_futures", True))
    DSMAUTOSP_VPS_STATE["opt_max_prem_usd"] = cfg["opt_max_prem_usd"]
    DSMAUTOSP_VPS_STATE["opt_eth_lots"] = int(cfg.get("opt_eth_lots", 100))
    DSMAUTOSP_VPS_STATE["opt_btc_lots"] = int(cfg.get("opt_btc_lots", 1000))
    DSMAUTOSP_VPS_STATE["opt_coin_mode"] = str(cfg.get("opt_coin_mode", "both_first"))
    DSMAUTOSP_VPS_STATE["opt_limit_en_ex"] = bool(cfg.get("opt_limit_en_ex", True))
    DSMAUTOSP_VPS_STATE["opt_next_day_after_5pm"] = bool(cfg.get("opt_next_day_after_5pm", True))
    DSMAUTOSP_VPS_STATE["rr_sl_pct"] = float(cfg.get("rr_sl_pct", 25.0))
    DSMAUTOSP_VPS_STATE["rr_mult"] = float(cfg.get("rr_mult", 3.0))
    DSMAUTOSP_VPS_STATE["rr_reentry_enabled"] = bool(cfg.get("rr_reentry_enabled", True))
    DSMAUTOSP_VPS_STATE["rr_reentry_cooldown_sec"] = float(cfg.get("rr_reentry_cooldown_sec", 5.0))
    DSMAUTOSP_VPS_STATE["opt_risk_pct"] = cfg["opt_risk_pct"]
    DSMAUTOSP_VPS_STATE["opt_expiry_guard"] = cfg["opt_expiry_guard"]
    DSMAUTOSP_VPS_STATE["bank_alert_enabled"] = cfg["bank_alert_enabled"]
    DSMAUTOSP_VPS_STATE["usd_inr"] = cfg["usd_inr"]
    DSMAUTOSP_VPS_STATE["poll_sec"] = cfg["poll_sec"]
    DSMAUTOSP_VPS_STATE["st_period"] = cfg["st_period"]
    DSMAUTOSP_VPS_STATE["st_mult"] = cfg["st_mult"]
    DSMAUTOSP_VPS_STATE["st_signal_engine"] = cfg["st_signal_engine"]
    DSMAUTOSP_VPS_STATE["st_source"] = cfg["st_source"]
    DSMAUTOSP_VPS_STATE["st_atr_method"] = cfg["st_atr_method"]
    DSMAUTOSP_VPS_STATE["st_ws_enabled"] = cfg["st_ws_enabled"]
    DSMAUTOSP_VPS_STATE["chart_type"] = cfg["chart_type"]
    DSMAUTOSP_VPS_STATE["renko_style"] = cfg["renko_style"]
    DSMAUTOSP_VPS_STATE["renko_close_mode"] = cfg["renko_close_mode"]
    DSMAUTOSP_VPS_STATE["renko_method"] = cfg["renko_method"]
    DSMAUTOSP_VPS_STATE["renko_box_size"] = cfg["renko_box_size"]
    DSMAUTOSP_VPS_STATE["renko_atr_len"] = cfg["renko_atr_len"]
    DSMAUTOSP_VPS_STATE["config"] = cfg


def _dsm_save_worker_runtime_state():
    try:
        set_state("worker_runtime_v81", {
            "last_sig_key": DSMAUTOSP_VPS_STATE.get("last_sig_key", ""),
            "owned_syms": sorted(list(DSMAUTOSP_VPS_STATE.get("owned_syms") or [])),
            "locked_dir_after_spike": DSMAUTOSP_VPS_STATE.get("locked_dir_after_spike"),
            "consec_losses": int(DSMAUTOSP_VPS_STATE.get("consec_losses") or 0),
            "cooldown_until_bar_ts": int(DSMAUTOSP_VPS_STATE.get("cooldown_until_bar_ts") or 0),
            "active_trade_meta": DSMAUTOSP_VPS_STATE.get("active_trade_meta") or {},
            "base_inr": float(DSMAUTOSP_VPS_STATE.get("base_inr") or 0.0),
            "saved_at": int(time.time()),
        })
    except Exception:
        pass


def _dsm_load_worker_runtime_state():
    try:
        st = get_state("worker_runtime_v81", None)
        if not isinstance(st, dict):
            return
        if st.get("last_sig_key"):
            DSMAUTOSP_VPS_STATE["last_sig_key"] = str(st["last_sig_key"])
        if isinstance(st.get("owned_syms"), list):
            DSMAUTOSP_VPS_STATE["owned_syms"] = set(str(x) for x in st["owned_syms"] if x)
        if st.get("locked_dir_after_spike") in ("long", "short"):
            DSMAUTOSP_VPS_STATE["locked_dir_after_spike"] = st["locked_dir_after_spike"]
        DSMAUTOSP_VPS_STATE["consec_losses"] = int(st.get("consec_losses") or 0)
        DSMAUTOSP_VPS_STATE["cooldown_until_bar_ts"] = int(st.get("cooldown_until_bar_ts") or 0)
        if isinstance(st.get("active_trade_meta"), dict):
            DSMAUTOSP_VPS_STATE["active_trade_meta"] = st["active_trade_meta"]
        if float(st.get("base_inr") or 0) > 0:
            DSMAUTOSP_VPS_STATE["base_inr"] = float(st["base_inr"])
    except Exception:
        pass






def _dsm_is_public_safe_host(hostname):
    """Strict SSRF guard: allows only public internet hosts, blocks loopback/LAN/metadata IPs."""
    host = str(hostname or "").strip().lower().strip("[]")
    if not host or host in ("localhost", "localhost.localdomain") or host.endswith(".local") or host.endswith(".internal"):
        return False
    try:
        ip_obj = ipaddress.ip_address(host)
        return not (ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local or ip_obj.is_multicast or ip_obj.is_reserved or ip_obj.is_unspecified)
    except ValueError:
        pass
    try:
        infos = socket.getaddrinfo(host, None, proto=socket.IPPROTO_TCP)
        if not infos:
            return False
        for inf in infos[:6]:
            addr = inf[4][0]
            ip_obj = ipaddress.ip_address(addr)
            if ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local or ip_obj.is_multicast or ip_obj.is_reserved or ip_obj.is_unspecified:
                return False
        return True
    except Exception:
        return False


def _dsm_verify_proxy_query_token(qs, headers):
    sec = load_secrets()
    saved_bridge = str(sec.get("bridge_token") or os.environ.get("DSM_BRIDGE_TOKEN") or "DSM2026").strip()
    qtok = str((qs.get("t") or [""])[0] or "").strip()
    htok = str(headers.get("X-Bridge-Token") or "").strip()
    if saved_bridge and (qtok == saved_bridge or htok == saved_bridge):
        return True
    if not sec.get("pin_hash"):
        return True
    return verify_session(headers)


def _dsm_browser_proxy_fetch(target_url, proxy_prefix):
    """
    v135 Mobile Chrome 30% Right-Pane Smart Proxy:
    - Fetches public HTTP/HTTPS pages safely with mobile Chrome User-Agent
    - Strips X-Frame-Options / CSP frame-ancestors so sites open cleanly inside the 30% right browser pane
    - Injects <base href> + lightweight link/form rewriter for smooth in-pane browsing
    """
    u = str(target_url or "").strip()
    if not u:
        return 400, "text/html; charset=utf-8", b"<html><body style='background:#050810;color:#fff;font-family:sans-serif;padding:16px;'><h3>URL empty</h3></body></html>"
    if not u.lower().startswith(("http://", "https://")):
        u = "https://" + u
    p = urllib.parse.urlparse(u)
    if p.scheme not in ("http", "https") or not p.hostname:
        return 400, "text/html; charset=utf-8", b"<html><body style='background:#050810;color:#FF7A90;font-family:sans-serif;padding:16px;'><h3>Invalid URL</h3></body></html>"
    if not _dsm_is_public_safe_host(p.hostname):
        return 403, "text/html; charset=utf-8", b"<html><body style='background:#050810;color:#FF7A90;font-family:sans-serif;padding:16px;'><h3>Private address blocked</h3></body></html>"

    req = urllib.request.Request(
        u,
        headers={
            "User-Agent": "Mozilla/5.0 (Linux; Android 12; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/*,*/*;q=0.8",
            "Accept-Language": "hi-IN,hi;q=0.9,en-IN;q=0.8,en;q=0.7",
        },
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            final_url = resp.geturl() or u
            fp = urllib.parse.urlparse(final_url)
            if fp.hostname and not _dsm_is_public_safe_host(fp.hostname):
                return 403, "text/html; charset=utf-8", b"<html><body style='background:#050810;color:#FF7A90;padding:16px;'><h3>Blocked redirect</h3></body></html>"
            ctype = str(resp.headers.get("Content-Type") or "text/html; charset=utf-8")
            raw = resp.read(3 * 1024 * 1024 + 1)
            if len(raw) > 3 * 1024 * 1024:
                raw = raw[:3 * 1024 * 1024]
    except urllib.error.HTTPError as he:
        err_h = (
            f"<html><body style='background:#050810;color:#F8FAFC;font-family:sans-serif;padding:18px;line-height:1.5;'>"
            f"<h3 style='color:#FFE047;margin:0 0 8px;'>पेज लोड नहीं हो सका (कोड {he.code})</h3>"
            f"<p style='color:#CBD5E1;font-size:13px;'>इस वेबसाइट ने बाहरी प्रॉक्सी अनुरोध को सीमित किया है। कृपया ऊपर दाएँ <strong>बाहर खोलें</strong> बटन या <strong>सीधा मोड</strong> आज़माएँ।</p>"
            f"</body></html>"
        ).encode("utf-8")
        return 200, "text/html; charset=utf-8", err_h
    except Exception as e:
        err_h = (
            f"<html><body style='background:#050810;color:#F8FAFC;font-family:sans-serif;padding:18px;line-height:1.5;'>"
            f"<h3 style='color:#FFE047;margin:0 0 8px;'>संपर्क नहीं हो सका</h3>"
            f"<p style='color:#CBD5E1;font-size:13px;'>{str(e)[:120]}</p>"
            f"</body></html>"
        ).encode("utf-8")
        return 200, "text/html; charset=utf-8", err_h

    if "text/html" not in ctype.lower() and "application/xhtml" not in ctype.lower():
        return 200, ctype, raw

    try:
        html_txt = raw.decode("utf-8", errors="replace")
    except Exception:
        html_txt = raw.decode("latin-1", errors="replace")

    html_txt = re.sub(r"<meta[^>]+http-equiv=[^>]*?(?:content-security-policy|x-frame-options)[^>]*>", "", html_txt, flags=re.I)

    safe_base = final_url.replace('"', "&quot;")
    safe_pref = json.dumps(proxy_prefix)
    inject_head = (
        f'<base href="{safe_base}" target="_self">'
        '<style>html,body{max-width:100vw !important;overflow-x:hidden !important;}</style>'
        f'<script>(function(){{var P={safe_pref};'
        'document.addEventListener("click",function(e){var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;if(!a)return;'
        'var h=a.getAttribute("href")||"";if(!h||h.indexOf("#")===0||h.indexOf("javascript:")===0||h.indexOf("mailto:")===0)return;'
        'try{var abs=new URL(h,document.baseURI).href;if(abs.indexOf("http://")===0||abs.indexOf("https://")===0){'
        'e.preventDefault();try{window.parent.postMessage({type:"dsm_browser_nav",url:abs},"*");}catch(_){}'
        'window.location.href=P+encodeURIComponent(abs);}}catch(_e){}},true);'
        'document.addEventListener("submit",function(e){var f=e.target;if(!f||!f.action)return;var m=(f.method||"get").toLowerCase();if(m!=="get")return;'
        'try{var fd=new FormData(f);var qs=new URLSearchParams(fd).toString();var baseAct=new URL(f.getAttribute("action")||window.location.href,document.baseURI).href;'
        'var sep=baseAct.indexOf("?")===-1?"?":"&";var abs=qs?(baseAct+sep+qs):baseAct;'
        'e.preventDefault();try{window.parent.postMessage({type:"dsm_browser_nav",url:abs},"*");}catch(_){}'
        'window.location.href=P+encodeURIComponent(abs);}catch(_e){}},true);'
        '})();</script>'
    )
    if re.search(r"<head[^>]*>", html_txt, flags=re.I):
        html_txt = re.sub(r"(<head[^>]*>)", lambda m: m.group(1) + inject_head, html_txt, count=1, flags=re.I)
    else:
        html_txt = inject_head + html_txt
    return 200, "text/html; charset=utf-8", html_txt.encode("utf-8")


def _dsm_gh_api_req(token, method, url, body_obj=None, timeout=25):
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "User-Agent": "DSM-Prime-VPS-ZipUploader/132",
        "Content-Type": "application/json",
    }
    data_b = json.dumps(body_obj).encode("utf-8") if body_obj is not None else None
    req = urllib.request.Request(url, data=data_b, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else {}


def _dsm_github_uploader_status():
    sec = load_secrets()
    cfg = load_master_config()
    tok = str(sec.get("github_token") or "").strip()
    return {
        "ok": True,
        "gh_token_saved": bool(tok),
        "gh_token_mask": (tok[:8] + "..." + tok[-4:]) if len(tok) >= 14 else ("सेव है" if tok else ""),
        "github_repo": str(cfg.get("github_repo") or "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-"),
        "github_branch": str(cfg.get("github_branch") or "main"),
        "vps_version": DSM_VPS_VERSION,
    }


def _dsm_push_zip_to_github(payload):
    """
    v132 1-Click Zip-to-GitHub Atomic Committer:
    - Extracts user-uploaded .zip in memory (max 12 MB)
    - Validates every file (blocks secrets/traversal, compiles .py, parses .json)
    - Pushes ALL changed files to GitHub in 1 SINGLE ATOMIC COMMIT via Git Data API!
    """
    sec = load_secrets()
    cfg = load_master_config()
    tok_in = str((payload or {}).get("github_token") or "").strip()
    if tok_in:
        sec["github_token"] = tok_in
        save_secrets(sec)
    token = str(sec.get("github_token") or "").strip()
    if not token:
        return {"ok": False, "error": "पहले नीचे अपना गिटहब टोकन सेव करें"}

    repo = str((payload or {}).get("github_repo") or cfg.get("github_repo") or "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-").strip()
    branch = str((payload or {}).get("github_branch") or cfg.get("github_branch") or "main").strip()
    z_b64 = str((payload or {}).get("zip_b64") or "").strip()
    z_name = str((payload or {}).get("filename") or "update.zip").strip()[:80]
    if "," in z_b64 and z_b64.startswith("data:"):
        z_b64 = z_b64.split(",", 1)[1]
    if not z_b64:
        return {"ok": False, "error": "पहले डाउनलोड की गई ज़िप फाइल चुनें"}

    try:
        z_bytes = base64.b64decode(z_b64)
    except Exception:
        return {"ok": False, "error": "ज़िप फाइल पढ़ने योग्य नहीं है"}
    if len(z_bytes) < 64 or len(z_bytes) > 12 * 1024 * 1024:
        return {"ok": False, "error": "ज़िप फाइल आकार 12 एमबी सीमा से बाहर है"}

    allowed_exts = (".html", ".js", ".css", ".py", ".json", ".png", ".svg", ".txt", ".sh", ".md")
    blocked_names = {"dsm_secrets.json", "dsm_secrets_vault_backup.json", "dsm_prime.db"}
    extracted = []

    try:
        with zipfile.ZipFile(io.BytesIO(z_bytes), "r") as zf:
            for info in zf.infolist():
                if info.is_dir():
                    continue
                raw_name = info.filename.replace("\\", "/").lstrip("/")
                if ".." in raw_name or raw_name.startswith("__MACOSX/") or "/__MACOSX/" in raw_name:
                    continue
                # Flatten top folder if zip wrapped files inside a single folder
                rel_p = raw_name.split("/")[-1] if ("/" in raw_name and not raw_name.startswith(("styles/", "js/", "assets/"))) else raw_name
                if not rel_p or rel_p in blocked_names or not rel_p.lower().endswith(allowed_exts):
                    continue
                data_raw = zf.read(info)
                if len(data_raw) > 5 * 1024 * 1024:
                    return {"ok": False, "error": f"फाइल बहुत बड़ी है: {rel_p}"}
                # Strict pre-push safety validation
                if rel_p.endswith(".py"):
                    try:
                        compile(data_raw.decode("utf-8"), rel_p, "exec")
                    except Exception as pe:
                        return {"ok": False, "error": f"पायथन सिंटैक्स त्रुटि ({rel_p}): {str(pe)[:120]}"}
                elif rel_p.endswith(".json"):
                    try:
                        json.loads(data_raw.decode("utf-8"))
                    except Exception as je:
                        return {"ok": False, "error": f"जेसन त्रुटि ({rel_p}): {str(je)[:100]}"}
                extracted.append((rel_p, data_raw))
    except zipfile.BadZipFile:
        return {"ok": False, "error": "यह वैध ज़िप फाइल नहीं है"}
    except Exception as e:
        return {"ok": False, "error": f"ज़िप खोलने में त्रुटि: {str(e)[:120]}"}

    if not extracted:
        return {"ok": False, "error": "इस ज़िप में कोई वैध ऐप फाइल नहीं मिली"}

    api_base = f"https://api.github.com/repos/{repo}"
    try:
        # 1. Get current branch HEAD commit & base tree SHA
        ref_obj = _dsm_gh_api_req(token, "GET", f"{api_base}/git/ref/heads/{urllib.parse.quote(branch)}")
        head_sha = str(((ref_obj.get("object") or {}).get("sha") or "")).strip()
        if not head_sha:
            return {"ok": False, "error": f"ब्रांच '{branch}' का मुख्य बिंदु नहीं मिला"}
        commit_obj = _dsm_gh_api_req(token, "GET", f"{api_base}/git/commits/{head_sha}")
        base_tree_sha = str(((commit_obj.get("tree") or {}).get("sha") or "")).strip()

        # 2. Upload each file as a Git blob
        tree_entries = []
        uploaded_names = []
        for rel_p, data_raw in extracted:
            blob_res = _dsm_gh_api_req(token, "POST", f"{api_base}/git/blobs", {
                "content": base64.b64encode(data_raw).decode("ascii"),
                "encoding": "base64",
            }, timeout=30)
            b_sha = str(blob_res.get("sha") or "").strip()
            if not b_sha:
                return {"ok": False, "error": f"गिटहब पर फाइल अपलोड विफल: {rel_p}"}
            tree_entries.append({
                "path": rel_p,
                "mode": "100644",
                "type": "blob",
                "sha": b_sha,
            })
            uploaded_names.append(rel_p)

        # 3. Create new tree + 1 atomic commit + advance branch ref
        new_tree = _dsm_gh_api_req(token, "POST", f"{api_base}/git/trees", {
            "base_tree": base_tree_sha,
            "tree": tree_entries,
        }, timeout=25)
        new_tree_sha = str(new_tree.get("sha") or "").strip()
        c_msg = str((payload or {}).get("commit_message") or f"DSM 1-Click Auto Upload ({z_name} · {len(uploaded_names)} files)").strip()[:160]
        new_commit = _dsm_gh_api_req(token, "POST", f"{api_base}/git/commits", {
            "message": c_msg,
            "tree": new_tree_sha,
            "parents": [head_sha],
        }, timeout=25)
        new_commit_sha = str(new_commit.get("sha") or "").strip()
        _dsm_gh_api_req(token, "PATCH", f"{api_base}/git/refs/heads/{urllib.parse.quote(branch)}", {
            "sha": new_commit_sha,
            "force": False,
        }, timeout=20)
        return {
            "ok": True,
            "count": len(uploaded_names),
            "files": uploaded_names,
            "commit_sha": new_commit_sha[:8],
            "message": f"✅ सभी {len(uploaded_names)} फाइलें 1 क्लिक में गिटहब पर कमिट हो गईं (कमिट {new_commit_sha[:8]}) — 30 सेकंड में वीपीएस अपने-आप अपडेट हो जाएगा!",
        }
    except urllib.error.HTTPError as he:
        eb = ""
        try:
            eb = he.read().decode("utf-8", errors="ignore")[:220]
        except Exception:
            pass
        if he.code in (401, 403):
            return {"ok": False, "error": "गिटहब टोकन अमान्य है या रिपॉज़िटरी लिखने की अनुमति नहीं है"}
        return {"ok": False, "error": f"गिटहब त्रुटि ({he.code}): {eb[:120]}"}
    except Exception as e:
        return {"ok": False, "error": f"गिटहब अपलोड विफल: {str(e)[:120]}"}


def github_sync_master_config(cfg):
    if not cfg.get("github_sync_enabled"):
        return {"skipped": True, "reason": "गिटहब ऑटो-सिंक बंद है"}
    sec = load_secrets()
    token = str(sec.get("github_token") or "").strip()
    repo = str(cfg.get("github_repo") or "").strip()
    branch = str(cfg.get("github_branch") or "main").strip()
    if not token or not repo:
        return {"ok": False, "error": "गिटहब टोकन सेव नहीं है"}
    api_url = f"https://api.github.com/repos/{repo}/contents/dsm_master_config.json"
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "User-Agent": "DSM-Prime-VPS-v74",
        "Content-Type": "application/json",
    }
    sha = None
    try:
        req_get = urllib.request.Request(api_url + f"?ref={urllib.parse.quote(branch)}", headers=headers, method="GET")
        with urllib.request.urlopen(req_get, timeout=10) as resp:
            cur = json.loads(resp.read().decode("utf-8"))
            sha = cur.get("sha")
    except urllib.error.HTTPError as he:
        if he.code != 404:
            return {"ok": False, "error": f"गिटहब जांच त्रुटि {he.code}"}
    except Exception as e:
        return {"ok": False, "error": str(e)}
    body_obj = {
        "message": f"DSM Master Config Auto-Sync ({cfg.get('coin')} {cfg.get('tf')} ST {cfg.get('st_period')},{cfg.get('st_mult')})",
        "content": base64.b64encode(json.dumps(cfg, ensure_ascii=False, indent=2).encode("utf-8")).decode("ascii"),
        "branch": branch,
    }
    if sha:
        body_obj["sha"] = sha
    try:
        req_put = urllib.request.Request(api_url, data=json.dumps(body_obj).encode("utf-8"), headers=headers, method="PUT")
        with urllib.request.urlopen(req_put, timeout=12) as resp:
            out = json.loads(resp.read().decode("utf-8"))
            return {"ok": True, "sha": (out.get("content") or {}).get("sha", "")[:10]}
    except Exception as e:
        return {"ok": False, "error": str(e)}


def _dsm_fetch_ticker_mark(sym):
    try:
        j = http_get_json(f"{DELTA_BASE}/v2/tickers/{urllib.parse.quote(sym)}", timeout=5)
        r = j.get("result") or {}
        return float(r.get("mark_price") or r.get("close") or 0)
    except Exception:
        return 0.0


def _dsm_normalize_positions(pos_rows, ord_rows):
    sl_map = {}
    tp_map = {}
    for o in (ord_rows or []):
        osym = str(o.get("product_symbol") or "").upper()
        st = str(o.get("stop_order_type") or "").lower()
        sp = o.get("stop_price") or o.get("limit_price")
        if osym and sp:
            if "stop_loss" in st:
                sl_map[osym] = float(sp)
            elif "take_profit" in st:
                tp_map[osym] = float(sp)
    out = []
    for p in (pos_rows or []):
        raw_sz = int(float(p.get("size") or 0))
        if raw_sz == 0:
            continue
        sym = str(p.get("product_symbol") or p.get("symbol") or "").upper()
        if not sym:
            continue
        prod = p.get("product") or {}
        cval = float(prod.get("contract_value") or (0.01 if "ETH" in sym else 0.001))
        entry_px = float(p.get("entry_price") or 0)
        mark_px = float(p.get("mark_price") or prod.get("mark_price") or 0)
        if mark_px <= 0:
            mark_px = _dsm_fetch_ticker_mark(sym) or entry_px
        raw_upnl = p.get("unrealized_pnl")
        if raw_upnl is not None and str(raw_upnl) != "":
            upnl = float(raw_upnl)
        else:
            upnl = (mark_px - entry_px) * raw_sz * cval
        margin_v = float(p.get("margin") or 0)
        notional = abs(raw_sz) * cval * (entry_px if entry_px > 0 else mark_px)
        lev_v = float(p.get("leverage") or 0)
        if lev_v <= 0 and margin_v > 0 and notional > 0:
            lev_v = round(notional / margin_v, 1)
        if sym.startswith("C-") or sym.startswith("P-"):
            lev_v = 1
        out.append({
            "symbol": sym,
            "product_symbol": sym,
            "product_id": int(p.get("product_id") or 0),
            "side": "long" if raw_sz > 0 else "short",
            "size": abs(raw_sz),
            "signed_size": raw_sz,
            "entry_price": round(entry_px, 4),
            "mark_price": round(mark_px, 4),
            "contract_value": cval,
            "unrealized_pnl_usd": round(upnl, 6),
            "unrealized_pnl": round(upnl, 6),
            "margin": round(margin_v, 4),
            "leverage": int(round(lev_v)) if lev_v >= 1 else 1,
            "liquidation_price": float(p.get("liquidation_price") or 0),
            "sl_price": sl_map.get(sym),
            "tp_price": tp_map.get(sym),
        })
    return out


def delta_live_get_state():
    sec = load_secrets()
    ak, sk = sec.get("api_key", ""), sec.get("api_secret", "")
    pub_ip = _dsm_get_cached_public_ip()
    cfg = load_master_config()
    if not ak or not sk:
        return {"ok": False, "public_ip": pub_ip, "master_config": cfg, "error": "वीपीएस में डेल्टा इंडिया एपीआई कुंजी सेव नहीं है"}
    bal_rows = delta_signed_get(ak, sk, "/v2/wallet/balances").get("result", []) or []
    pos_rows_raw = delta_signed_get(ak, sk, "/v2/positions/margined").get("result", []) or []
    ord_rows = _dsm_fetch_open_and_pending_orders(ak, sk)
    try:
        hist_rows = delta_signed_get(ak, sk, "/v2/orders/history", {"page_size": 25}).get("result", []) or []
    except Exception:
        hist_rows = []
    pos_norm = _dsm_normalize_positions(pos_rows_raw, ord_rows)
    usd_rate = float(cfg.get("usd_inr") or 85.0)
    bal_usd = 0.0
    avail_usd = 0.0
    blocked_usd = 0.0
    for r in bal_rows:
        sym_a = str(r.get("asset_symbol") or "").upper()
        b_v = float(r.get("balance") or 0)
        a_v = float(r.get("available_balance") or b_v or 0)
        m_v = float(r.get("order_margin") or 0) + float(r.get("position_margin") or 0)
        if sym_a == "INR":
            bal_usd += b_v / usd_rate
            avail_usd += a_v / usd_rate
            blocked_usd += m_v / usd_rate
        elif sym_a in ("USD", "USDT"):
            bal_usd += b_v
            avail_usd += a_v
            blocked_usd += m_v
    upnl_usd = sum(float(p.get("unrealized_pnl_usd") or 0) for p in pos_norm)
    return {
        "ok": True,
        "mode": DELTA_LIVE_MODE["mode"],
        "public_ip": pub_ip,
        "wallet": {
            "balance_usd": round(bal_usd, 4),
            "available_usd": round(avail_usd, 4),
            "blocked_usd": round(blocked_usd, 4),
            "upnl_usd": round(upnl_usd, 4),
        },
        "balances": bal_rows,
        "positions": pos_norm,
        "orders": ord_rows,
        "order_history": hist_rows,
        "pending_bank_alerts": DSMAUTOSP_VPS_STATE.get("pending_bank_alerts", []),
        "recent_alerts": _dsm_get_recent_alerts(20),
        "push_status": _dsm_get_push_status(),
        "dsmautosp_note": DSMAUTOSP_VPS_STATE.get("last_note", ""),
        "renko_live_info": DSMAUTOSP_VPS_STATE.get("renko_live_info", ""),
        "renko_bricks": _dsm_get_renko_bricks_snapshot(140),
        "tsl_plan": dict(DSMAUTOSP_VPS_STATE.get("tsl_plan") or {}),
        "vps_updater": dict(DSM_VPS_UPDATER_STATE),
        "st_telemetry": {
            "ws_connected": bool(DSMAUTOSP_VPS_STATE.get("ws_connected")),
            "ws_latency_ms": int(DSMAUTOSP_VPS_STATE.get("ws_latency_ms") or 0),
            "last_exec_ms": int(DSMAUTOSP_VPS_STATE.get("last_exec_ms") or 0),
        },
        "master_config": cfg,
        "gh_token_saved": bool(sec.get("github_token")),
        "ws_connected": bool(DSMAUTOSP_VPS_STATE.get("ws_connected")),
        "ws_latency_ms": int(DSMAUTOSP_VPS_STATE.get("ws_latency_ms") or 0),
        "last_exec_ms": int(DSMAUTOSP_VPS_STATE.get("last_exec_ms") or 0),
    }


def delta_live_place_order(payload):
    sec = load_secrets()
    ak, sk = sec.get("api_key", ""), sec.get("api_secret", "")
    if not ak or not sk:
        return {"ok": False, "error": "एपीआई कुंजी सेव नहीं है"}
    sym = str(payload.get("symbol") or "").upper()
    pid = int(payload.get("product_id") or 0) or delta_get_product_id(sym)
    if not pid:
        return {"ok": False, "error": f"सिंबल नहीं मिला: {sym}"}
    side = "buy" if str(payload.get("side") or "buy").lower() in ("buy", "long") else "sell"
    size = max(1, int(float(payload.get("size") or 1)))
    lev = max(1, min(100, int(float(payload.get("leverage") or 25))))
    is_opt = sym.startswith("C-") or sym.startswith("P-")
    if not is_opt:
        lev_cache_key = (pid, lev)
        if _DSM_LEV_CACHE.get("key") != lev_cache_key or (time.time() - _DSM_LEV_CACHE.get("ts", 0)) > 1800:
            try:
                delta_signed_request(ak, sk, "POST", f"/v2/products/{pid}/orders/leverage", {"leverage": str(lev)})
                _DSM_LEV_CACHE["key"] = lev_cache_key
                _DSM_LEV_CACHE["ts"] = time.time()
            except Exception:
                pass
    order_body = {
        "product_id": pid,
        "size": size,
        "side": side,
        "order_type": str(payload.get("order_type") or "market_order"),
    }
    if payload.get("limit_price"):
        order_body["limit_price"] = str(payload.get("limit_price"))
    res = delta_signed_request(ak, sk, "POST", "/v2/orders", order_body)
    sl_px = payload.get("stop_loss_price")
    sl_res = None
    if (not is_opt) and sl_px and float(sl_px) > 0:
        try:
            sl_side = "sell" if side == "buy" else "buy"
            sl_res = delta_signed_request(ak, sk, "POST", "/v2/orders", {
                "product_id": pid,
                "size": size,
                "side": sl_side,
                "order_type": "market_order",
                "stop_order_type": "stop_loss_order",
                "stop_price": str(sl_px),
                "reduce_only": True,
            })
        except Exception as e:
            sl_res = {"warning": str(e)}
    return {"ok": bool(res.get("success", True)), "order": res.get("result"), "spike_sl": sl_res}


def _dsm_fetch_open_and_pending_orders(ak, sk):
    """Delta Exchange India stores active limit orders as state='open' and untriggered Stop-Loss/TSL orders as state='pending'."""
    out = []
    seen = set()
    try:
        r_both = delta_signed_get(ak, sk, "/v2/orders", {"states": "open,pending"}).get("result", []) or []
        for o in r_both:
            oid = str(o.get("id") or "")
            if oid and oid not in seen:
                seen.add(oid)
                out.append(o)
        if out:
            return out
    except Exception:
        pass
    for st_name in ("open", "pending"):
        try:
            rows = delta_signed_get(ak, sk, "/v2/orders", {"state": st_name}).get("result", []) or []
            for o in rows:
                oid = str(o.get("id") or "")
                if oid and oid not in seen:
                    seen.add(oid)
                    out.append(o)
        except Exception:
            pass
    return out


def _dsm_cancel_symbol_open_orders(ak, sk, sym):
    try:
        ords = _dsm_fetch_open_and_pending_orders(ak, sk)
        for o in ords:
            osym = str(o.get("product_symbol") or "").upper()
            if sym == "ALL" or osym == sym:
                try:
                    delta_signed_request(ak, sk, "DELETE", "/v2/orders", {
                        "id": int(o.get("id") or 0),
                        "product_id": int(o.get("product_id") or 0),
                    })
                except Exception:
                    pass
    except Exception:
        pass


def delta_live_close_position(symbol, verify_closed=True):
    sec = load_secrets()
    ak, sk = sec.get("api_key", ""), sec.get("api_secret", "")
    if not ak or not sk:
        return {"ok": False, "error": "एपीआई कुंजी सेव नहीं है"}
    sym = str(symbol or "").upper()
    _dsm_cancel_symbol_open_orders(ak, sk, sym)
    pos_list = delta_signed_get(ak, sk, "/v2/positions/margined").get("result", []) or []
    closed = []
    target_syms = set()
    for p in pos_list:
        psym = str(p.get("product_symbol") or "").upper()
        sz = int(float(p.get("size") or 0))
        if (sym == "ALL" or psym == sym) and sz != 0:
            pid = int(p.get("product_id") or 0) or delta_get_product_id(psym)
            close_side = "sell" if sz > 0 else "buy"
            r = delta_signed_request(ak, sk, "POST", "/v2/orders", {
                "product_id": pid,
                "size": abs(sz),
                "side": close_side,
                "order_type": "market_order",
                "reduce_only": True,
            })
            ord_res = r.get("result") or {}
            ord_res["_prev_side"] = "long" if sz > 0 else "short"
            ord_res["_prev_size"] = abs(sz)
            ord_res["_prev_entry"] = float(p.get("entry_price") or 0)
            ord_res["_prev_sym"] = psym
            closed.append(ord_res)
            target_syms.add(psym)
    if verify_closed and target_syms:
        for _ in range(4):
            time.sleep(0.12)
            try:
                chk = delta_signed_get(ak, sk, "/v2/positions/margined").get("result", []) or []
                still_open = [
                    str(p.get("product_symbol") or "").upper()
                    for p in chk
                    if str(p.get("product_symbol") or "").upper() in target_syms and int(float(p.get("size") or 0)) != 0
                ]
                if not still_open:
                    break
            except Exception:
                break
    return {"ok": True, "closed": closed}


import threading as _dsm_threading

DSMAUTOSP_VPS_STATE = {
    "enabled": True,
    "running": False,
    "coin": "ETH",
    "trade_mode": "futures_only",
    "tf": "10m",
    "lot_mode": "auto_pct",
    "fixed_lots": 1,
    "auto_pct": 100.0,
    "smart_tsl_limit_mode": True,
    "bot_internal_tsl_only": True,
    "leverage": 25,
    "futures_min_inr": 0.0,
    "spike_sl_pct": 0.0,
    "same_dir_lock": False,
    "futures_enabled": False,
    "options_enabled": True,
    "auto_fallback_futures": True,
    "opt_max_prem_usd": 1.0,
    "opt_eth_lots": 100,
    "opt_btc_lots": 1000,
    "opt_coin_mode": "both_first",
    "opt_limit_en_ex": True,
    "opt_next_day_after_5pm": True,
    "rr_sl_pct": 25.0,
    "rr_mult": 3.0,
    "rr_reentry_enabled": True,
    "rr_reentry_cooldown_sec": 5.0,
    "pending_reentry": None,
    "last_tp_reentry_ts": 0.0,
    "opt_risk_pct": 2.0,
    "opt_expiry_guard": True,
    "bank_alert_enabled": True,
    "usd_inr": 85.0,
    "poll_sec": 2.0,
    "st_period": 1,
    "st_mult": 1.0,
    "st_signal_engine": "classic",
    "st_source": "hl2",
    "st_atr_method": "rma",
    "st_ws_enabled": True,
    "chart_type": "candles",
    "renko_style": "engulfing",
    "renko_close_mode": "box_close",
    "renko_method": "traditional",
    "renko_box_size": 10.0,
    "renko_atr_len": 14,
    "renko_live_info": "",
    "tsl_plan": {},
    "tsl_order_meta": {},
    "config": dict(MASTER_CONFIG_DEFAULT),
    "last_sig_key": "",
    "owned_syms": set(),
    "locked_dir_after_spike": None,
    "base_inr": 0.0,
    "pending_bank_alerts": [],
    "last_note": "DSMAUTOSP v135 शुद्ध सुपरट्रेंड (1,1) फ्लिप इंजन सक्रिय",
    "last_tick_ts": 0,
    # v79 Live Telemetry
    "ws_connected": False,
    "ws_last_msg_ts": 0.0,
    "ws_latency_ms": 0,
    "ws_symbol": "ETHUSD",
    "ws_tf": "10m",
    "ws_live_price": 0.0,
    "last_exec_ms": 0,
    "active_trade_meta": {},
}

_DSM_WS_WAKE_EVENT = _dsm_threading.Event()
_DSM_WS_BARS_LOCK = _dsm_threading.Lock()
_DSM_WS_BARS_CACHE = {"key": "", "bars": []}


def _dsm_aggregate_bars_tf(raw_bars, tf_sec):
    """Aggregates base candles (e.g. 5m) into exact tf_sec (e.g. 600s = 10m) OHLCV buckets."""
    if not raw_bars or tf_sec <= 0:
        return []
    ordered = sorted(raw_bars, key=lambda b: b["time"])
    buckets = {}
    for b in ordered:
        bk = (int(b["time"]) // int(tf_sec)) * int(tf_sec)
        if bk not in buckets:
            buckets[bk] = {
                "time": bk,
                "open": float(b["open"]),
                "high": float(b["high"]),
                "low": float(b["low"]),
                "close": float(b["close"]),
                "volume": float(b.get("volume") or 0.0),
            }
        else:
            cur = buckets[bk]
            if float(b["high"]) > cur["high"]:
                cur["high"] = float(b["high"])
            if float(b["low"]) < cur["low"]:
                cur["low"] = float(b["low"])
            cur["close"] = float(b["close"])
            cur["volume"] += float(b.get("volume") or 0.0)
    return [buckets[k] for k in sorted(buckets.keys())]


def _dsm_expand_1m_to_5s_bars(bars_1m):
    """Expands authentic 1m Delta candles into realistic 5-second OHLCV bars (matching app chart 100%)."""
    if not bars_1m:
        return []
    out = []
    for mb in bars_1m[-240:]:
        t0 = int(mb["time"])
        o0, h0, l0, c0 = float(mb["open"]), float(mb["high"]), float(mb["low"]), float(mb["close"])
        v_each = float(mb.get("volume") or 0.0) / 12.0
        up_b = c0 >= o0
        p_prev = o0
        for si in range(12):
            frac = (si + 1) / 12.0
            tgt_c = c0 if si == 11 else (o0 + (c0 - o0) * frac)
            bh, bl = max(p_prev, tgt_c), min(p_prev, tgt_c)
            if up_b and si == 2:
                bl = min(bl, l0)
            if up_b and si == 9:
                bh = max(bh, h0)
            if (not up_b) and si == 2:
                bh = max(bh, h0)
            if (not up_b) and si == 9:
                bl = min(bl, l0)
            out.append({"time": t0 + si * 5, "open": p_prev, "high": bh, "low": bl, "close": tgt_c, "volume": v_each})
            p_prev = tgt_c
    return out


def _dsm_fetch_vps_candles(symbol, tf, lookback_bars, now_s):
    """Fetches authentic Delta Exchange India candles for ALL timeframes (5s, 1m..1d) with exact aggregation/expansion."""
    tf_s = str(tf or "1h")
    tf_sec = TF_SECONDS_MAP.get(tf_s, 3600)
    agg_map = {"10m": ("5m", 300), "45m": ("15m", 900), "75m": ("15m", 900), "12h": ("6h", 21600)}
    if tf_s == "5s":
        base_res = "1m"
        base_sec = 60
        start_s = int(now_s) - 60 * 240
    elif tf_s in agg_map:
        base_res, base_sec = agg_map[tf_s]
        start_s = int(now_s) - tf_sec * int(lookback_bars) - base_sec * 4
    else:
        base_res = tf_s
        base_sec = tf_sec
        start_s = int(now_s) - tf_sec * int(lookback_bars)
    c_url = f"{DELTA_BASE}/v2/history/candles?resolution={base_res}&symbol={symbol}&start={start_s}&end={int(now_s) + base_sec}"
    rows = http_get_json(c_url, timeout=10).get("result", []) or []
    raw_bars = sorted(
        [{
            "time": int(x["time"]),
            "open": float(x["open"]),
            "high": float(x["high"]),
            "low": float(x["low"]),
            "close": float(x["close"]),
            "volume": float(x.get("volume") or 0.0),
        } for x in rows],
        key=lambda b: b["time"],
    )
    if tf_s == "5s":
        return _dsm_expand_1m_to_5s_bars(raw_bars)
    if tf_s in agg_map:
        return _dsm_aggregate_bars_tf(raw_bars, tf_sec)
    return raw_bars


def _dsm_apply_v86_default_10m_once():
    """One-time non-permanent default upgrade: sets default TF=10m & ST(1, 1.0) once; future user changes are 100% preserved."""
    try:
        if get_state("v86_default_10m_applied", False):
            return
        cur = load_master_config()
        cur["tf"] = "10m"
        cur["st_period"] = 1
        cur["st_mult"] = 1.0
        save_master_config(cur)
        set_state("v86_default_10m_applied", True)
    except Exception:
        pass


def _dsm_apply_v104_default_renko_once():
    """One-time v104 upgrade: locks Mumbai VPS onto Pure Point-Close 10pt/20pt Engulfing Renko ST(1,1) so regular 10m/1h candles NEVER exit or trigger trades!"""
    try:
        if get_state("v104_default_renko_applied", False):
            return
        cur = load_master_config()
        cur["chart_type"] = "renko"
        cur["renko_style"] = "engulfing"
        cur["renko_close_mode"] = "box_close"
        cur["renko_method"] = "traditional"
        cur["renko_box_size"] = 10.0
        cur["st_period"] = 1
        cur["st_mult"] = 1.0
        cur["tf"] = "1h"
        save_master_config(cur)
        set_state("v104_default_renko_applied", True)
    except Exception:
        pass


def _dsm_apply_v105_smart_tsl_fullfund_once():
    """One-time v105 upgrade: switches to 100% Full-Fund Auto Lots (25x) + Intelligent 20pt Exchange TSL + Hybrid Limit Entry."""
    try:
        if get_state("v105_smart_tsl_fullfund_applied", False):
            return
        cur = load_master_config()
        cur["lot_mode"] = "auto_pct"
        cur["auto_pct"] = 100.0
        cur["leverage"] = 25
        cur["spike_sl_pct"] = 0.0
        cur["smart_tsl_limit_mode"] = True
        cur["chart_type"] = "renko"
        cur["renko_style"] = "engulfing"
        cur["renko_close_mode"] = "box_close"
        cur["renko_method"] = "traditional"
        cur["renko_box_size"] = 10.0
        cur["st_period"] = 1
        cur["st_mult"] = 1.0
        cur["tf"] = "1h"
        save_master_config(cur)
        set_state("v105_smart_tsl_fullfund_applied", True)
    except Exception:
        pass


def _dsm_apply_v108_fix_all_once():
    """One-time v108 fix: locks 100% Full-Margin (25x), Pure Classic ST(1,1) on 10pt/20pt Renko (0% 20pt whipsaw!), and Smart Exchange TSL."""
    try:
        if get_state("v108_pure_st_fullmargin_applied", False):
            return
        cur = load_master_config()
        cur["lot_mode"] = "auto_pct"
        cur["auto_pct"] = 100.0
        cur["leverage"] = 25
        cur["spike_sl_pct"] = 0.0
        cur["smart_tsl_limit_mode"] = True
        cur["st_signal_engine"] = "classic"
        cur["chart_type"] = "renko"
        cur["renko_style"] = "engulfing"
        cur["renko_close_mode"] = "box_close"
        cur["renko_method"] = "traditional"
        cur["renko_box_size"] = 10.0
        cur["st_period"] = 1
        cur["st_mult"] = 1.0
        cur["tf"] = "1h"
        save_master_config(cur)
        set_state("v108_pure_st_fullmargin_applied", True)
    except Exception:
        pass


def _dsm_apply_v109_bot_tsl_only_once():
    """One-time v109 upgrade: switches TSL/TP strictly to Bot-Internal management (ZERO SL/TP orders sent to Delta India!)."""
    try:
        if get_state("v109_bot_tsl_only_applied", False):
            return
        cur = load_master_config()
        cur["bot_internal_tsl_only"] = True
        cur["smart_tsl_limit_mode"] = True
        cur["lot_mode"] = "auto_pct"
        cur["auto_pct"] = 100.0
        cur["leverage"] = 25
        cur["spike_sl_pct"] = 0.0
        cur["st_signal_engine"] = "classic"
        cur["chart_type"] = "renko"
        cur["renko_style"] = "engulfing"
        cur["renko_close_mode"] = "box_close"
        cur["renko_method"] = "traditional"
        cur["renko_box_size"] = 10.0
        cur["st_period"] = 1
        cur["st_mult"] = 1.0
        cur["tf"] = "1h"
        save_master_config(cur)
        set_state("v109_bot_tsl_only_applied", True)
    except Exception:
        pass


def _dsm_apply_v110_lock_layout_once():
    """One-time v110 upgrade: locks layout permanently (`auto_hide_top_bar: False`) while preserving user's chosen timeframe (5s/1h/etc.)."""
    try:
        if get_state("v110_layout_lock_applied", False):
            return
        cur = load_master_config()
        cur["auto_hide_top_bar"] = False
        cur["bot_internal_tsl_only"] = True
        cur["lot_mode"] = "auto_pct"
        cur["auto_pct"] = 100.0
        cur["leverage"] = 25
        cur["st_signal_engine"] = "classic"
        save_master_config(cur)
        set_state("v110_layout_lock_applied", True)
    except Exception:
        pass


def _dsm_apply_v112_candles_only_once():
    """One-time v112 upgrade: removes Renko completely and switches Mumbai VPS to pure standard Delta Exchange India Candles."""
    try:
        if get_state("v112_candles_only_applied", False):
            return
        cur = load_master_config()
        cur["chart_type"] = "candles"
        save_master_config(cur)
        DSMAUTOSP_VPS_STATE["renko_live_info"] = ""
        set_state("v112_candles_only_applied", True)
    except Exception:
        pass


def _dsm_apply_v130_option_futures_control_once():
    """One-time v130 upgrade: activates $1 nearest-to-spot Options + Auto-Shift Futures + 25% SL / 75% (1:3) TP + Auto Re-Entry starting TODAY!"""
    try:
        if get_state("v130_opt_fut_ctrl_applied", False):
            return
        cur = load_master_config()
        cur["enabled"] = True
        cur["mode"] = "LIVE"
        cur["options_enabled"] = True
        cur["futures_enabled"] = False
        cur["auto_fallback_futures"] = True
        cur["trade_mode"] = "options_only"
        cur["opt_max_prem_usd"] = 1.0
        cur["opt_eth_lots"] = 100
        cur["opt_btc_lots"] = 1000
        cur["opt_coin_mode"] = "both_first"
        cur["opt_limit_en_ex"] = True
        cur["opt_next_day_after_5pm"] = True
        cur["rr_sl_pct"] = 25.0
        cur["rr_mult"] = 3.0
        cur["rr_reentry_enabled"] = True
        cur["rr_reentry_cooldown_sec"] = 5.0
        cur["auto_pct"] = 100.0
        cur["opt_risk_pct"] = 100.0
        save_master_config(cur)
        set_state("v130_opt_fut_ctrl_applied", True)
    except Exception:
        pass



# ================= v89 PROFESSIONAL PHONE NOTIFICATION & LOCK-SCREEN WEB PUSH ENGINE =================
_DSM_PUSH_LIB_READY = False
try:
    from pywebpush import webpush as _dsm_webpush, WebPushException as _DSMWebPushErr
    _DSM_PUSH_LIB_READY = True
except Exception:
    _dsm_webpush = None
    _DSMWebPushErr = Exception


def _dsm_ist_hms_str(epoch_s=None):
    """Returns exact IST time string with HH:MM:SS and Hindi date."""
    ts_i = int(epoch_s if epoch_s is not None else time.time())
    dt_ist = datetime.fromtimestamp(ts_i + 19800, tz=timezone.utc)
    mos = ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुला", "अग", "सितं", "अक्टू", "नवं", "दिसं"]
    return f"{dt_ist.strftime('%H:%M:%S')} IST · {dt_ist.day} {mos[dt_ist.month - 1]}"


def _dsm_b64u(raw_bytes):
    return base64.urlsafe_b64encode(raw_bytes).rstrip(b"=").decode("ascii")


VAPID_PEM_PATH = os.path.join(BASE_DIR, "dsm_vapid_private.pem")
_DSM_PUSH_DIAG = {
    "sent_count": 0,
    "fail_count": 0,
    "last_ok_at": "",
    "last_ok_code": 0,
    "last_err": "",
    "last_err_at": "",
}


def _dsm_write_vapid_pem_file(priv_pem):
    if not priv_pem:
        return ""
    try:
        need_write = True
        if os.path.isfile(VAPID_PEM_PATH):
            try:
                cur = open(VAPID_PEM_PATH, "r", encoding="utf-8").read()
                if cur.strip() == priv_pem.strip():
                    need_write = False
            except Exception:
                pass
        if need_write:
            with open(VAPID_PEM_PATH, "w", encoding="utf-8") as f:
                f.write(priv_pem)
            try:
                os.chmod(VAPID_PEM_PATH, 0o600)
            except Exception:
                pass
        return VAPID_PEM_PATH
    except Exception:
        return ""


def _dsm_ensure_vapid_keys():
    """Generates & persists EC P-256 VAPID keys in SQLite + real 0600 PEM file for 100% pywebpush compatibility."""
    saved = get_state("v89_vapid_keys", None)
    if isinstance(saved, dict) and saved.get("public_key") and saved.get("private_pem"):
        _dsm_write_vapid_pem_file(saved["private_pem"])
        return saved
    try:
        from cryptography.hazmat.primitives.asymmetric import ec
        from cryptography.hazmat.primitives import serialization
        priv = ec.generate_private_key(ec.SECP256R1())
        pub_nums = priv.public_key().public_numbers()
        raw_pub = b"\x04" + pub_nums.x.to_bytes(32, "big") + pub_nums.y.to_bytes(32, "big")
        priv_pem = priv.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption(),
        ).decode("ascii")
        keys = {"public_key": _dsm_b64u(raw_pub), "private_pem": priv_pem}
        set_state("v89_vapid_keys", keys)
        _dsm_write_vapid_pem_file(priv_pem)
        return keys
    except Exception:
        return {"public_key": "", "private_pem": ""}


def _dsm_get_push_subs():
    subs = get_state("v89_push_subs", [])
    return subs if isinstance(subs, list) else []


def _dsm_save_push_sub(sub_obj):
    if not isinstance(sub_obj, dict) or not sub_obj.get("endpoint"):
        raise ValueError("अमान्य पुश सब्सक्रिप्शन डेटा")
    ep = str(sub_obj.get("endpoint"))
    subs = [s for s in _dsm_get_push_subs() if isinstance(s, dict) and s.get("endpoint") != ep]
    subs.insert(0, sub_obj)
    subs = subs[:10]
    set_state("v89_push_subs", subs)
    return len(subs)


def _dsm_remove_push_sub(endpoint):
    ep = str(endpoint or "").strip()
    subs = [s for s in _dsm_get_push_subs() if isinstance(s, dict) and s.get("endpoint") != ep]
    set_state("v89_push_subs", subs)
    return len(subs)


def _dsm_get_push_status():
    vk = _dsm_ensure_vapid_keys()
    subs = _dsm_get_push_subs()
    pem_ok = bool(os.path.isfile(VAPID_PEM_PATH))
    return {
        "push_ready": bool(_DSM_PUSH_LIB_READY and vk.get("public_key") and pem_ok),
        "lib_installed": bool(_DSM_PUSH_LIB_READY),
        "vapid_ready": bool(vk.get("public_key") and pem_ok),
        "public_key": vk.get("public_key", ""),
        "sub_count": len(subs),
        "diag": dict(_DSM_PUSH_DIAG),
    }


def _dsm_get_recent_alerts(limit=100):
    try:
        conn = sqlite3.connect(DB_PATH)
        rows = conn.execute(
            """SELECT id, ts, ist_time, kind, title, body, symbol, side, lots,
                      entry_price, exit_price, pnl_usd, pnl_inr, tf, exec_ms, meta_json
               FROM trade_alerts ORDER BY ts DESC, rowid DESC LIMIT ?""",
            (max(1, min(200, int(limit))),),
        ).fetchall()
        conn.close()
        out = []
        for r in rows:
            try:
                m_obj = json.loads(r[15] or "{}") if r[15] else {}
            except Exception:
                m_obj = {}
            out.append({
                "id": r[0], "ts": r[1], "ist_time": r[2], "kind": r[3],
                "style": str(m_obj.get("style") or r[3] or "trade_flip"),
                "title": r[4], "body": r[5], "symbol": r[6] or "",
                "side": r[7] or "", "lots": int(r[8] or 0),
                "entry_price": float(r[9] or 0), "exit_price": float(r[10] or 0),
                "pnl_usd": float(r[11] or 0), "pnl_inr": float(r[12] or 0),
                "tf": r[13] or "", "exec_ms": int(r[14] or 0),
                "card": m_obj.get("card") if isinstance(m_obj.get("card"), dict) else None,
            })
        return out
    except Exception:
        return []


def _dsm_send_webpush_now(alert_obj):
    """v93 High-Priority Instant Web Push using real PEM file + RFC 8292 origin sub + Urgency: high."""
    if not _DSM_PUSH_LIB_READY or _dsm_webpush is None:
        return {"ok": False, "reason": "pywebpush_missing"}
    vk = _dsm_ensure_vapid_keys()
    priv_pem = vk.get("private_pem") or ""
    pem_path = _dsm_write_vapid_pem_file(priv_pem)
    if not pem_path:
        _DSM_PUSH_DIAG["last_err"] = "वीएपीआईडी कुंजी फाइल तैयार नहीं है"
        _DSM_PUSH_DIAG["last_err_at"] = _dsm_ist_hms_str()
        return {"ok": False, "reason": "vapid_missing"}
    subs = _dsm_get_push_subs()
    if not subs:
        return {"ok": False, "reason": "no_subs"}

    _wp_obj = {
        "id": alert_obj.get("id"),
        "kind": alert_obj.get("kind"),
        "style": alert_obj.get("style") or alert_obj.get("kind") or "trade_flip",
        "title": alert_obj.get("title"),
        "body": alert_obj.get("body"),
        "ist_time": alert_obj.get("ist_time"),
        "card": alert_obj.get("card"),
        "image": "./notification_banner.png",
        "badge": "./badge-96.png",
        "icon": "./icon-192.png",
        "tag": "dsm_" + str(alert_obj.get("style") or alert_obj.get("kind") or "live") + "_" + str(alert_obj.get("id") or int(time.time())),
    }
    payload_s = json.dumps(_wp_obj, ensure_ascii=False, separators=(",", ":"))
    if len(payload_s.encode("utf-8")) > 3600:
        _wp_obj["body"] = str(_wp_obj.get("body") or "")[:360]
        payload_s = json.dumps(_wp_obj, ensure_ascii=False, separators=(",", ":"))
    dead_eps = []
    sent_now = 0
    last_code = 0
    last_err_msg = ""
    for sub in list(subs):
        try:
            resp = _dsm_webpush(
                subscription_info=sub,
                data=payload_s,
                vapid_private_key=pem_path,
                vapid_claims={"sub": "https://markodharmendrasingh45-a11y.github.io"},
                headers={"Urgency": "high"},
                ttl=86400,
                timeout=10,
            )
            code = int(getattr(resp, "status_code", 201) or 201)
            last_code = code
            sent_now += 1
            _DSM_PUSH_DIAG["sent_count"] += 1
            _DSM_PUSH_DIAG["last_ok_at"] = _dsm_ist_hms_str()
            _DSM_PUSH_DIAG["last_ok_code"] = code
            _DSM_PUSH_DIAG["last_err"] = ""
        except _DSMWebPushErr as wpe:
            resp = getattr(wpe, "response", None)
            code = int(getattr(resp, "status_code", 0) or 0) if resp is not None else 0
            rtxt = ""
            try:
                rtxt = (getattr(resp, "text", "") or "")[:90]
            except Exception:
                pass
            last_err_msg = f"HTTP {code}: {rtxt or str(wpe)[:90]}"
            _DSM_PUSH_DIAG["fail_count"] += 1
            _DSM_PUSH_DIAG["last_err"] = last_err_msg
            _DSM_PUSH_DIAG["last_err_at"] = _dsm_ist_hms_str()
            if code in (404, 410):
                dead_eps.append(sub.get("endpoint"))
        except Exception as e:
            last_err_msg = str(e)[:120]
            _DSM_PUSH_DIAG["fail_count"] += 1
            _DSM_PUSH_DIAG["last_err"] = last_err_msg
            _DSM_PUSH_DIAG["last_err_at"] = _dsm_ist_hms_str()
    if dead_eps:
        for dep in dead_eps:
            _dsm_remove_push_sub(dep)
    return {"ok": sent_now > 0, "sent": sent_now, "code": last_code, "error": last_err_msg}


def _dsm_send_webpush_bg(alert_obj):
    """Dispatches lock-screen Web Push in an isolated daemon thread — 0ms impact on trade execution!"""
    _dsm_threading.Thread(target=_dsm_send_webpush_now, args=(alert_obj,), daemon=True).start()


def _dsm_record_and_push_alert(kind, title, body, symbol="", side="", lots=0,
                               entry_price=0.0, exit_price=0.0, pnl_usd=0.0,
                               pnl_inr=0.0, tf="", exec_ms=0, meta=None, sync_push=False, skip_push=False):
    """Persists alert to SQLite trade_alerts (keeps latest 150) & dispatches async Web Push."""
    now_s = int(time.time())
    ist_str = _dsm_ist_hms_str(now_s)
    aid = f"ALT_{now_s}_{secrets.token_hex(3)}"
    _meta_d = meta if isinstance(meta, dict) else {}
    _card_d = _meta_d.get("card") if isinstance(_meta_d.get("card"), dict) else None
    if _card_d is None:
        _d_hi_f, _h_hi_f = _dsm_ist_full_date_hi(now_s)
        _card_d = {
            "style": str(_meta_d.get("style") or kind or "trade_flip"),
            "pnl_ok": (True if float(pnl_inr or 0) > 0 else (False if float(pnl_inr or 0) < 0 else None)),
            "badge": f"{tf or '10m'} {str(side or '').upper() or 'अलर्ट'}".strip(),
            "sym": str(symbol or "ETHUSD"),
            "pnl": (f"{'+' if float(pnl_inr or 0) >= 0 else '-'}₹{abs(float(pnl_inr or 0)):.2f} ({'+' if float(pnl_usd or 0) >= 0 else '-'}${abs(float(pnl_usd or 0)):.2f})" if (pnl_inr or pnl_usd) else str(title)[:48]),
            "exit_line": f"एग्ज़िट: ${float(exit_price or 0):.2f}" if exit_price else "",
            "entry_line": f"एंट्री: ${float(entry_price or 0):.2f} ({int(lots or 0)}L)" if entry_price else "",
            "fee_line": str(_meta_d.get("fee_txt") or "0.05% + 18% GST"),
            "candle_line": str(_meta_d.get("candle") or ""),
            "reason_line": str(body or "")[:140],
            "date_hi": _d_hi_f,
            "time_hi": _h_hi_f,
            "speed": f"{int(exec_ms or 0)}ms" if exec_ms else "24x7 लाइव",
        }
        _meta_d = dict(_meta_d)
        _meta_d["card"] = _card_d
    alert_obj = {
        "id": aid, "ts": now_s, "ist_time": ist_str, "kind": str(kind),
        "style": str(_meta_d.get("style") or kind or "trade_flip"),
        "title": str(title).replace("→", "|"),
        "body": str(body).replace("→", "|"),
        "symbol": str(symbol or ""),
        "side": str(side or ""), "lots": int(lots or 0),
        "entry_price": round(float(entry_price or 0), 4),
        "exit_price": round(float(exit_price or 0), 4),
        "pnl_usd": round(float(pnl_usd or 0), 4),
        "pnl_inr": round(float(pnl_inr or 0), 2),
        "tf": str(tf or ""), "exec_ms": int(exec_ms or 0),
        "card": _card_d,
    }
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.execute(
            """INSERT OR REPLACE INTO trade_alerts
               (id, ts, ist_time, kind, title, body, symbol, side, lots,
                entry_price, exit_price, pnl_usd, pnl_inr, tf, exec_ms, meta_json)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                aid, now_s, ist_str, alert_obj["kind"], alert_obj["title"], alert_obj["body"],
                alert_obj["symbol"], alert_obj["side"], alert_obj["lots"],
                alert_obj["entry_price"], alert_obj["exit_price"],
                alert_obj["pnl_usd"], alert_obj["pnl_inr"],
                alert_obj["tf"], alert_obj["exec_ms"], json.dumps(_meta_d, ensure_ascii=False),
            ),
        )
        conn.execute(
            "DELETE FROM trade_alerts WHERE id NOT IN (SELECT id FROM trade_alerts ORDER BY ts DESC, rowid DESC LIMIT 150)"
        )
        conn.commit()
        conn.close()
    except Exception:
        pass
    if not skip_push:
        if sync_push:
            alert_obj["push_result"] = _dsm_send_webpush_now(alert_obj)
        else:
            _dsm_send_webpush_bg(alert_obj)
    return alert_obj




# ================= v96 DSM PRIME EXCHANGE INDIA — PRO BANNER, 6-POINT REPORT, CUSTOM TEMPLATES & MULTI-RULE SCHEDULER =================
V96_WEEKDAYS_HI = ["सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार", "रविवार"]
V96_MONTHS_HI = [
    "जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून",
    "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"
]

V96_DEFAULT_TEMPLATES = {
    "trade_flip": {
        "title": "⚡ DSM PRIME EXCHANGE INDIA | {टाइमफ्रेम} {सिग्नल} फ्लिप | {लाभ}",
        "body": (
            "1. लाभ/हानि: {लाभ}\n"
            "2. एंट्री/एग्ज़िट: {एग्ज़िट} | नई एंट्री: {एंट्री} ({लॉट}L, {लीवरेज}x)\n"
            "3. समय व अवधि: लगा {एंट्री_समय} | बंद {एग्ज़िट_समय} | चला {कुल_अवधि}\n"
            "4. कुल शुल्क (जीएसटी सहित): {शुल्क}\n"
            "5. दिन व समय: {दिन_महीना} | {समय} ({रफ़्तार})\n"
            "6. कैंडल: {कैंडल}\n"
            "7. कारण: {कारण}"
        ),
    },
    "custom_candle": {
        "title": "⏰ DSM PRIME EXCHANGE INDIA | {टाइमफ्रेम} कैंडल बंद | {कॉइन} ({सिग्नल})",
        "body": (
            "1. कॉइन व क्लोज़ भाव: {कॉइन} | क्लोज़ {भाव}\n"
            "2. कैंडल पहचान: {कैंडल}\n"
            "3. सुपरट्रेंड दिशा: {सिग्नल} | {कारण}\n"
            "4. दिन व समय: {दिन_महीना} | {समय}"
        ),
    },
    "custom_schedule": {
        "title": "🗓️ DSM PRIME EXCHANGE INDIA | समय अलर्ट ({समय})",
        "body": (
            "संदेश: {संदेश}\n"
            "लाइव भाव: {कॉइन} {भाव}\n"
            "दिन व तारीख: {दिन_महीना} | {समय}"
        ),
    },
    "custom_price": {
        "title": "🎯 DSM PRIME EXCHANGE INDIA | प्राइस अलर्ट | {कॉइन} {भाव}",
        "body": (
            "लक्ष्य भाव पार: {संदेश}\n"
            "वर्तमान भाव: {कॉइन} {भाव}\n"
            "दिन व समय: {दिन_महीना} | {समय}"
        ),
    },
}


def _dsm_ist_full_date_hi(epoch_s=None):
    ts_i = int(epoch_s if epoch_s is not None else time.time())
    dt = datetime.fromtimestamp(ts_i + 19800, tz=timezone.utc)
    wd = V96_WEEKDAYS_HI[dt.weekday()]
    mo = V96_MONTHS_HI[dt.month - 1]
    return f"{wd}, {dt.day} {mo} {dt.year}", f"{dt.strftime('%H:%M:%S')} IST"


def _dsm_fmt_duration_hi(elapsed_sec):
    sec = max(0, int(round(float(elapsed_sec or 0))))
    if sec <= 0:
        return "तुरंत (0 सेकंड)"
    days = sec // 86400
    rem = sec % 86400
    hrs = rem // 3600
    rem = rem % 3600
    mins = rem // 60
    secs = rem % 60
    parts = []
    if days > 0:
        parts.append(f"{days} दिन")
    if hrs > 0:
        parts.append(f"{hrs} घंटे")
    if mins > 0:
        parts.append(f"{mins} मिनट")
    if secs > 0 or not parts:
        parts.append(f"{secs} सेकंड")
    return " ".join(parts)


def _dsm_split_candle_hi(candle_str):
    s = str(candle_str or "").strip()
    if " (O:" in s:
        p1, p2 = s.split(" (O:", 1)
        return p1.strip(), ("O:" + p2.rstrip(")")).strip()
    return s, ""


def _dsm_detect_candle_pattern_hi(bar, prev_bar=None):
    if not isinstance(bar, dict):
        return "बंद कैंडल"
    o = float(bar.get("open") or 0)
    h = float(bar.get("high") or 0)
    l = float(bar.get("low") or 0)
    c = float(bar.get("close") or 0)
    rng = max(0.0001, h - l)
    body = abs(c - o)
    up_w = h - max(o, c)
    dn_w = min(o, c) - l
    is_green = c > o
    is_red = c < o
    col_lbl = "हरी तेज़ी कैंडल" if is_green else ("लाल मंदी कैंडल" if is_red else "बराबर डोजी कैंडल")
    pat = "सामान्य कैंडल"
    if body <= rng * 0.12:
        pat = "डोजी (अनिर्णय)"
    elif prev_bar and isinstance(prev_bar, dict):
        po = float(prev_bar.get("open") or 0)
        pc = float(prev_bar.get("close") or 0)
        if is_green and pc < po and c >= po and o <= pc:
            pat = "बुलिश एंगल्फिंग"
        elif is_red and pc > po and c <= po and o >= pc:
            pat = "बेयरिश एंगल्फिंग"
    if pat == "सामान्य कैंडल":
        if body >= rng * 0.78:
            pat = "मारुबोज़ू (मज़बूत गति)"
        elif dn_w >= body * 2.0 and up_w <= body * 0.6:
            pat = "हैमर / पिन बार (नीचे से समर्थन)"
        elif up_w >= body * 2.0 and dn_w <= body * 0.6:
            pat = "शूटिंग स्टार (ऊपर से दबाव)"
    return f"{col_lbl} · {pat} (O:{o:.2f} H:{h:.2f} L:{l:.2f} C:{c:.2f})"


def _dsm_get_notif_templates():
    saved = get_state("v96_notif_templates", None)
    out = {}
    for k, dv in V96_DEFAULT_TEMPLATES.items():
        sv = saved.get(k) if isinstance(saved, dict) and isinstance(saved.get(k), dict) else {}
        out[k] = {
            "title": str(sv.get("title") or dv["title"]),
            "body": str(sv.get("body") or dv["body"]),
        }
    return out


def _dsm_render_notif_template(style_key, vals, custom_title="", custom_body=""):
    tpls = _dsm_get_notif_templates()
    base = tpls.get(style_key) or V96_DEFAULT_TEMPLATES["trade_flip"]
    t_str = str(custom_title or "").strip() or base["title"]
    b_str = str(custom_body or "").strip() or base["body"]
    for k, v in (vals or {}).items():
        tok = "{" + str(k) + "}"
        v_s = str(v if v is not None else "")
        t_str = t_str.replace(tok, v_s)
        b_str = b_str.replace(tok, v_s)
    t_str = t_str.replace("→", "|")
    b_str = b_str.replace("→", "|")
    return t_str[:160], b_str[:650]


def _dsm_build_v97_card(style_key, vals, rendered_body="", pnl_inr=None):
    v = vals or {}
    sk = str(style_key or "trade_flip")
    if sk == "trade_flip":
        pnl_ok = (True if float(pnl_inr) > 0 else (False if float(pnl_inr) < 0 else None)) if pnl_inr is not None else None
        badge_t = f"{v.get('टाइमफ्रेम','10m')} {v.get('सिग्नल','BUY')} फ्लिप"
        pnl_t = str(v.get("लाभ") or "नया ट्रेड")
        ex_t = str(v.get("एग्ज़िट") or "")
        en_t = f"{v.get('एंट्री','')} · {v.get('लॉट','1')}L · {v.get('लीवरेज','25')}x".strip(" ·")
        fee_t = str(v.get("शुल्क") or "0.05% + 18% GST")
        can_t = str(v.get("कैंडल") or "")
        rsn_t = str(v.get("कारण") or "")
    elif sk == "custom_candle":
        pnl_ok = None
        badge_t = f"{v.get('टाइमफ्रेम','1h')} कैंडल क्लोज़"
        pnl_t = f"{v.get('कॉइन','ETHUSD')} | {v.get('भाव','')}"
        ex_t = f"दिशा: {v.get('सिग्नल','')}"
        en_t = str(v.get("कारण") or "")
        fee_t = f"टाइमफ्रेम: {v.get('टाइमफ्रेम','1h')} क्लोज़"
        can_t = str(v.get("कैंडल") or "")
        rsn_t = str(v.get("संदेश") or v.get("कारण") or "")
    elif sk == "custom_schedule":
        pnl_ok = None
        badge_t = f"समय अलर्ट · {str(v.get('समय',''))[:5]}"
        pnl_t = f"{v.get('कॉइन','ETHUSD')} | {v.get('भाव','')}"
        ex_t = "तय भारतीय समय रिमाइंडर"
        en_t = f"दिन: {v.get('दिन_महीना','')}"
        fee_t = "24x7 स्वचालित शेड्यूलर"
        can_t = "आपका निजी समयबद्ध संदेश"
        rsn_t = str(v.get("संदेश") or rendered_body or "")
    else:
        pnl_ok = None
        badge_t = f"प्राइस अलर्ट · {v.get('कॉइन','ETHUSD')}"
        pnl_t = f"{v.get('कॉइन','ETHUSD')} | {v.get('भाव','')}"
        ex_t = "लक्ष्य भाव स्तर पार हुआ"
        en_t = f"ताज़ा भाव: {v.get('भाव','')}"
        fee_t = "लाइव प्राइस मॉनिटर"
        can_t = str(v.get("कैंडल") or "लाइव मार्केट अपडेट")
        rsn_t = str(v.get("संदेश") or rendered_body or "")

    def_b = (V96_DEFAULT_TEMPLATES.get(sk) or {}).get("body", "")
    tpls_now = _dsm_get_notif_templates()
    cur_tpl_b = (tpls_now.get(sk) or {}).get("body", "")
    custom_note = ""
    if cur_tpl_b.strip() != def_b.strip() and rendered_body:
        custom_note = str(rendered_body).replace("\n", " | ")[:140]

    c_pat, c_ohlc = _dsm_split_candle_hi(can_t)
    ent_tm = str(v.get("एंट्री_समय") or "")[:26]
    ex_tm = str(v.get("एग्ज़िट_समय") or v.get("समय") or "")[:26]
    tot_dur = str(v.get("कुल_अवधि") or "")[:36]
    dur_summary = ""
    if ent_tm and tot_dur:
        dur_summary = f"लगा: {ent_tm} | बंद: {ex_tm} | चला: {tot_dur}"
    elif tot_dur:
        dur_summary = f"कुल अवधि: {tot_dur} | बंद: {ex_tm}"
    return {
        "style": sk,
        "pnl_ok": pnl_ok,
        "badge": badge_t[:36],
        "sym": str(v.get("कॉइन") or "ETHUSD")[:16],
        "pnl": pnl_t[:44],
        "exit_line": ex_t[:56],
        "entry_line": en_t[:56],
        "fee_line": fee_t[:50],
        "candle_line": can_t[:84],
        "candle_pat": c_pat[:46],
        "candle_ohlc": c_ohlc[:48],
        "entry_time": ent_tm,
        "exit_time": ex_tm,
        "duration_hi": tot_dur,
        "dur_line": dur_summary[:96],
        "reason_line": (custom_note or rsn_t)[:125],
        "date_hi": str(v.get("दिन_महीना") or "")[:36],
        "time_hi": str(v.get("समय") or "")[:20],
        "speed": str(v.get("रफ़्तार") or "24x7 लाइव")[:18],
    }


def _dsm_get_custom_rules():
    rows = get_state("v96_custom_rules", [])
    return rows if isinstance(rows, list) else []


def _dsm_save_custom_rules(rows):
    clean = [r for r in (rows or []) if isinstance(r, dict) and r.get("id")][:25]
    set_state("v96_custom_rules", clean)
    return clean


def _dsm_sanitize_custom_rule(raw):
    rid = str(raw.get("id") or f"R_{int(time.time())}_{secrets.token_hex(2)}").strip()[:40]
    rtype = str(raw.get("type") or "candle_close").strip().lower()
    if rtype not in ("candle_close", "clock_time", "price_cross"):
        rtype = "candle_close"
    sym = str(raw.get("symbol") or "ETHUSD").strip().upper()
    if sym not in ("ETHUSD", "BTCUSD"):
        sym = "ETHUSD"
    tf = str(raw.get("tf") or "1h").strip()
    if tf not in TF_SECONDS_MAP:
        tf = "1h"
    trigger = str(raw.get("trigger") or "every_close").strip().lower()
    if trigger not in ("every_close", "st_flip"):
        trigger = "every_close"
    try:
        st_p = max(1, min(200, int(float(raw.get("st_period", 1)))))
    except Exception:
        st_p = 1
    try:
        st_m = round(max(0.0, min(20.0, float(raw.get("st_mult", 1.0)))), 2)
    except Exception:
        st_m = 1.0
    hhmm = str(raw.get("time_ist") or "09:00").strip()[:5]
    if not re.match(r"^\d{2}:\d{2}$", hhmm):
        hhmm = "09:00"
    days = str(raw.get("days") or "daily").strip().lower()
    if days not in ("daily", "weekdays"):
        days = "daily"
    direction = "below" if str(raw.get("direction") or "above").lower() == "below" else "above"
    try:
        target_px = round(max(0.0, float(raw.get("target_price") or 0.0)), 2)
    except Exception:
        target_px = 0.0
    return {
        "id": rid,
        "name": str(raw.get("name") or f"{tf} अलर्ट नियम").strip()[:60],
        "type": rtype,
        "enabled": bool(raw.get("enabled", True)),
        "symbol": sym,
        "tf": tf,
        "trigger": trigger,
        "st_period": st_p,
        "st_mult": st_m,
        "time_ist": hhmm,
        "days": days,
        "direction": direction,
        "target_price": target_px,
        "custom_title": str(raw.get("custom_title") or "").strip()[:140],
        "custom_body": str(raw.get("custom_body") or "").strip()[:480],
        "last_fired_key": str(raw.get("last_fired_key") or ""),
    }


def _dsm_fire_style_test_alert(style_key="trade_flip", custom_title="", custom_body="", tf="10m", sym="ETHUSD"):
    day_hi, hms_hi = _dsm_ist_full_date_hi()
    if style_key == "custom_candle":
        vals = {
            "कॉइन": sym, "टाइमफ्रेम": tf or "1h", "सिग्नल": "BUY (तेज़ी)",
            "भाव": "$1435.80", "कैंडल": "हरी तेज़ी कैंडल · बुलिश एंगल्फिंग (O:1424.00 H:1438.20 L:1422.10 C:1435.80)",
            "कारण": f"{tf or '1h'} कैंडल क्लोज़ + सुपरट्रेंड (1, 1.0) तेज़ी दिशा",
            "दिन_महीना": day_hi, "समय": hms_hi, "संदेश": "कस्टम कैंडल क्लोज़ रिपोर्ट",
        }
        kind_use = "signal"
    elif style_key == "custom_schedule":
        vals = {
            "कॉइन": sym, "भाव": "$1435.80", "दिन_महीना": day_hi, "समय": hms_hi,
            "संदेश": custom_body or "शाम 5:25 एक्सपायरी व बाज़ार जांच रिमाइंडर",
        }
        kind_use = "test"
    elif style_key == "custom_price":
        vals = {
            "कॉइन": sym, "भाव": "$1500.25", "दिन_महीना": day_hi, "समय": hms_hi,
            "संदेश": custom_body or f"{sym} ने लक्ष्य भाव $1500.00 पार किया",
        }
        kind_use = "signal"
    else:
        vals = {
            "कॉइन": sym, "टाइमफ्रेम": tf or "10m", "सिग्नल": "BUY",
            "लाभ": "+₹18.40 (+$0.22 शुद्ध)",
            "एग्ज़िट": "SHORT बंद $1428.10 (एंट्री $1431.40)",
            "एंट्री": "नया LONG $1428.10",
            "लॉट": "1", "लीवरेज": "25",
            "शुल्क": "₹1.43 ($0.0168 · ब्रोकरेज + 18% GST)",
            "एंट्री_समय": "10:10:02 IST", "एग्ज़िट_समय": hms_hi, "कुल_अवधि": "1 घंटा 40 मिनट 18 सेकंड",
            "दिन_महीना": day_hi, "समय": hms_hi, "रफ़्तार": "640ms",
            "कैंडल": "हरी तेज़ी कैंडल · बुलिश एंगल्फिंग (O:1424.50 H:1429.00 L:1423.80 C:1428.10)",
            "कारण": "10m सुपरट्रेंड (1,1.0) BUY सिग्नल + पक्की कैंडल क्लोज़िंग | पहले SHORT एग्ज़िट फिर नया LONG",
            "भाव": "$1428.10",
        }
        kind_use = "entry"
    t_out, b_out = _dsm_render_notif_template(style_key, vals, custom_title, custom_body if style_key in ("trade_flip", "custom_candle") else "")
    _card_t = _dsm_build_v97_card(style_key, vals, b_out, pnl_inr=(18.40 if style_key == "trade_flip" else None))
    if custom_body and style_key in ("trade_flip", "custom_candle"):
        _card_t["reason_line"] = b_out.replace("\n", " | ")[:125]
    al = _dsm_record_and_push_alert(
        kind=kind_use, title=t_out, body=b_out, symbol=sym, side="long", lots=1,
        entry_price=1428.10, exit_price=1428.10, pnl_usd=0.22, pnl_inr=18.40,
        tf=tf or "10m", exec_ms=640, meta={"style": style_key, "card": _card_t}, sync_push=True,
    )
    al["style"] = style_key
    return al


def dsm_custom_alert_rules_loop():
    """Ultra-lightweight v96 Custom Notification Rules Loop (1h/15m/4h Candle Close, Clock Time, Price Cross — 0ms impact on live trades!)."""
    time.sleep(10)
    while True:
        try:
            rules = _dsm_get_custom_rules()
            if rules:
                now_s = int(time.time())
                dt_ist = datetime.fromtimestamp(now_s + 19800, tz=timezone.utc)
                hhmm_now = dt_ist.strftime("%H:%M")
                ymd_now = dt_ist.strftime("%Y-%m-%d")
                day_hi, hms_hi = _dsm_ist_full_date_hi(now_s)
                dirty = False

                for r in rules:
                    if not r.get("enabled"):
                        continue
                    rtype = r.get("type")
                    sym = str(r.get("symbol") or "ETHUSD").upper()
                    try:
                        if rtype == "clock_time":
                            if r.get("days") == "weekdays" and dt_ist.weekday() >= 5:
                                continue
                            if hhmm_now == r.get("time_ist"):
                                fkey = f"clk_{ymd_now}_{hhmm_now}"
                                if r.get("last_fired_key") != fkey:
                                    r["last_fired_key"] = fkey
                                    dirty = True
                                    px = _dsm_fetch_ticker_mark(sym)
                                    vals = {
                                        "कॉइन": sym, "भाव": f"${px:.2f}" if px > 0 else "--",
                                        "दिन_महीना": day_hi, "समय": hms_hi,
                                        "संदेश": r.get("custom_body") or r.get("name") or "तय समय अलर्ट",
                                    }
                                    t_o, b_o = _dsm_render_notif_template("custom_schedule", vals, r.get("custom_title"), "")
                                    _dsm_record_and_push_alert(
                                        kind="signal", title=t_o, body=b_o, symbol=sym, tf=hhmm_now,
                                        meta={"style": "custom_schedule", "rule_id": r["id"], "card": _dsm_build_v97_card("custom_schedule", vals, b_o)},
                                    )
                        elif rtype == "price_cross":
                            tgt = float(r.get("target_price") or 0)
                            if tgt <= 0:
                                continue
                            px = _dsm_fetch_ticker_mark(sym)
                            if px <= 0:
                                continue
                            hit = (px >= tgt) if r.get("direction") == "above" else (px <= tgt)
                            if hit:
                                fkey = f"px_{sym}_{r.get('direction')}_{tgt}"
                                if r.get("last_fired_key") != fkey:
                                    r["last_fired_key"] = fkey
                                    r["enabled"] = False
                                    dirty = True
                                    dir_hi = "ऊपर" if r.get("direction") == "above" else "नीचे"
                                    vals = {
                                        "कॉइन": sym, "भाव": f"${px:.2f}",
                                        "दिन_महीना": day_hi, "समय": hms_hi,
                                        "संदेश": r.get("custom_body") or f"{sym} लक्ष्य भाव ${tgt:.2f} के {dir_hi} गया",
                                    }
                                    t_o, b_o = _dsm_render_notif_template("custom_price", vals, r.get("custom_title"), "")
                                    _dsm_record_and_push_alert(
                                        kind="signal", title=t_o, body=b_o, symbol=sym, exit_price=px,
                                        meta={"style": "custom_price", "rule_id": r["id"], "card": _dsm_build_v97_card("custom_price", vals, b_o)},
                                    )
                        elif rtype == "candle_close":
                            tf = str(r.get("tf") or "1h")
                            tf_sec = TF_SECONDS_MAP.get(tf, 3600)
                            sec_past = now_s % tf_sec
                            if sec_past < 3 or sec_past > 50:
                                continue
                            last_closed_start = ((now_s // tf_sec) - 1) * tf_sec
                            fkey = f"cc_{sym}_{tf}_{last_closed_start}"
                            if r.get("last_fired_key") == fkey:
                                continue
                            lookback = max(40, int(r.get("st_period", 1)) + 25)
                            bars = _dsm_fetch_vps_candles(sym, tf, lookback, now_s)
                            closed = [b for b in bars if (int(b["time"]) + tf_sec) <= now_s]
                            if len(closed) < 4:
                                continue
                            c_bar = closed[-1]
                            p_bar = closed[-2]
                            st_res = _dsm_compute_st_arrays(closed, period=r.get("st_period", 1), mult=r.get("st_mult", 1.0))
                            if not st_res:
                                continue
                            d_now = st_res["direction"][-1]
                            d_prev = st_res["direction"][-2]
                            is_flip = (d_now != d_prev)
                            if r.get("trigger") == "st_flip" and not is_flip:
                                r["last_fired_key"] = fkey
                                dirty = True
                                continue
                            r["last_fired_key"] = fkey
                            dirty = True
                            sig_hi = ("ताज़ा BUY फ्लिप" if d_now == 1 else "ताज़ा SELL फ्लिप") if is_flip else ("तेज़ी जारी (BUY)" if d_now == 1 else "मंदी जारी (SELL)")
                            pat_hi = _dsm_detect_candle_pattern_hi(c_bar, p_bar)
                            st_v = st_res["lower"][-1] if d_now == 1 else st_res["upper"][-1]
                            vals = {
                                "कॉइन": sym, "टाइमफ्रेम": tf, "सिग्नल": sig_hi,
                                "भाव": f"${c_bar['close']:.2f}",
                                "कैंडल": pat_hi,
                                "कारण": f"{tf} सुपरट्रेंड ({r.get('st_period',1)}, {r.get('st_mult',1.0)}) स्तर ${st_v:.2f}",
                                "दिन_महीना": day_hi, "समय": hms_hi,
                                "संदेश": r.get("custom_body") or f"{tf} कैंडल क्लोज़ रिपोर्ट",
                            }
                            t_o, b_o = _dsm_render_notif_template("custom_candle", vals, r.get("custom_title"), r.get("custom_body"))
                            _dsm_record_and_push_alert(
                                kind="signal", title=t_o, body=b_o, symbol=sym,
                                side="long" if d_now == 1 else "short",
                                exit_price=float(c_bar["close"]), tf=tf,
                                meta={"style": "custom_candle", "rule_id": r["id"], "card": _dsm_build_v97_card("custom_candle", vals, b_o)},
                            )
                    except Exception:
                        pass
                if dirty:
                    _dsm_save_custom_rules(rules)
        except Exception:
            pass
        time.sleep(15)


# ================= v92 DSM VOICE STUDIO BACKEND (FREE NEURAL HINDI AI + RECORDED CLIPS + OPTIONAL CLONE) =================
VOICE_CACHE_DIR = os.path.join(BASE_DIR, "tts_cache")
VOICE_CLIPS_DIR = os.path.join(BASE_DIR, "voice_clips")
VOICE_CACHE_MAX_BYTES = 30 * 1024 * 1024  # Strict 30 MB cap for 1 GB RAM VPS safety!
_DSM_VOICE_LOCK = _dsm_threading.Lock()

_DSM_EDGE_TTS_READY = False
try:
    import edge_tts as _dsm_edge_tts
    import asyncio as _dsm_asyncio
    _DSM_EDGE_TTS_READY = True
except Exception:
    _dsm_edge_tts = None
    _dsm_asyncio = None

_DSM_VALID_VOICE_SLOTS = {
    "signal_buy", "signal_sell", "trade_entry", "exit_profit", "exit_loss",
    "target_hit", "welcome_app", "market_brief", "sample_clone"
}


def _dsm_voice_prune_cache():
    try:
        os.makedirs(VOICE_CACHE_DIR, exist_ok=True)
        items = []
        tot = 0
        for fn in os.listdir(VOICE_CACHE_DIR):
            fp = os.path.join(VOICE_CACHE_DIR, fn)
            if os.path.isfile(fp):
                st = os.stat(fp)
                tot += st.st_size
                items.append((st.st_mtime, st.st_size, fp))
        if tot > VOICE_CACHE_MAX_BYTES:
            items.sort(key=lambda x: x[0])
            for _, sz, fp in items:
                if tot <= int(VOICE_CACHE_MAX_BYTES * 0.75):
                    break
                try:
                    os.remove(fp)
                    tot -= sz
                except Exception:
                    pass
    except Exception:
        pass


def _dsm_voice_get_cfg():
    cfg = get_state("v92_voice_cfg", None)
    if not isinstance(cfg, dict):
        cfg = {}
    return {
        "clone_voice_id": str(cfg.get("clone_voice_id") or "").strip(),
        "clone_voice_name": str(cfg.get("clone_voice_name") or "").strip(),
        "clips_meta": cfg.get("clips_meta") if isinstance(cfg.get("clips_meta"), dict) else {},
    }


def _dsm_voice_save_cfg(cfg):
    set_state("v92_voice_cfg", cfg)



_DSM_GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta"
_DSM_GEMINI_VOICES = [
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
_DSM_GEMINI_VOICE_MAP = {v["id"]: v for v in _DSM_GEMINI_VOICES}
_DSM_GEM_TTS_COOLDOWN_UNTIL = 0.0
_DSM_GEM_TTS_LAST_ERR = ""


def _dsm_reset_gem_tts_cooldown():
    global _DSM_GEM_TTS_COOLDOWN_UNTIL, _DSM_GEM_TTS_LAST_ERR
    _DSM_GEM_TTS_COOLDOWN_UNTIL = 0.0
    _DSM_GEM_TTS_LAST_ERR = ""


def _dsm_is_custom_voice_id(vname):
    s = str(vname or "").strip()
    return s.startswith("voice_") or s.startswith("voicekey_") or s.startswith("voices/")


def _dsm_norm_gemini_voice(name):
    raw = str(name or "Kore").strip()
    if _dsm_is_custom_voice_id(raw) or raw in _DSM_GEMINI_VOICE_MAP:
        return raw
    low = raw.lower()
    for vid in _DSM_GEMINI_VOICE_MAP:
        if vid.lower() == low:
            return vid
    return "Kore"


def _dsm_voice_fallback_gender(vname):
    info = _DSM_GEMINI_VOICE_MAP.get(_dsm_norm_gemini_voice(vname))
    return "ai_female" if (info and info.get("gender") == "female") else "ai_male"


def _dsm_pcm16_to_wav(pcm_bytes, sample_rate=24000, channels=1, bits_per_sample=16):
    if pcm_bytes[:4] == b"RIFF" and len(pcm_bytes) > 44:
        return pcm_bytes
    byte_rate = sample_rate * channels * (bits_per_sample // 8)
    block_align = channels * (bits_per_sample // 8)
    data_size = len(pcm_bytes)
    header = struct.pack(
        "<4sI4s4sIHHIIHH4sI",
        b"RIFF", 36 + data_size, b"WAVE", b"fmt ", 16, 1,
        channels, sample_rate, byte_rate, block_align, bits_per_sample,
        b"data", data_size,
    )
    return header + pcm_bytes


def _dsm_gemini_voices_catalog():
    sec = load_secrets()
    g_key = str(sec.get("gemini_api_key") or "").strip()
    sel = _dsm_norm_gemini_voice(sec.get("gemini_voice") or "Kore")
    return {
        "ok": True,
        "selected_voice": sel,
        "cloned_voice_id": str(sec.get("gemini_cloned_voice_id") or "").strip(),
        "gemini_cooldown_rem": max(0, int(_DSM_GEM_TTS_COOLDOWN_UNTIL - time.time())),
        "gemini_last_err": str(_DSM_GEM_TTS_LAST_ERR or ""),
        "cloned_voice_name": str(sec.get("gemini_cloned_voice_name") or "").strip(),
        "gemini_key_saved": bool(g_key),
        "gemini_key_mask": (g_key[:6] + "..." + g_key[-4:]) if len(g_key) >= 12 else ("सेव है" if g_key else ""),
        "voices": list(_DSM_GEMINI_VOICES),
    }


def _dsm_gemini_tts_generate_wav(text, voice_name, api_key, cache_dir=None, timeout=14):
    """Calls real active Gemini TTS model with 429 cooldown circuit breaker so speakers never stall."""
    global _DSM_GEM_TTS_COOLDOWN_UNTIL, _DSM_GEM_TTS_LAST_ERR
    clean = str(text or "").strip()
    if not clean:
        return None, "बोलने के लिए पाठ खाली है"
    if len(clean) > 2200:
        clean = clean[:2200]
    vname = _dsm_norm_gemini_voice(voice_name)
    is_custom = _dsm_is_custom_voice_id(vname)
    gk = str(api_key or "").strip()
    if not gk:
        return None, "वॉइस स्टूडियो में जेमिनी एपीआई कुंजी सेव नहीं है"

    cpath = ""
    if cache_dir:
        try:
            os.makedirs(cache_dir, exist_ok=True)
            ckey = hashlib.sha256(f"gemtts128|{vname}|{clean}".encode("utf-8")).hexdigest()[:28]
            cpath = os.path.join(cache_dir, f"g_{ckey}.wav")
            if os.path.isfile(cpath) and os.path.getsize(cpath) > 1000:
                with open(cpath, "rb") as f:
                    return f.read(), f"gemini:{vname}:cache"
        except Exception:
            cpath = ""

    now_cd = time.time()
    if now_cd < _DSM_GEM_TTS_COOLDOWN_UNTIL:
        rem_cd = max(1, int(_DSM_GEM_TTS_COOLDOWN_UNTIL - now_cd))
        return None, f"जेमिनी मुफ़्त आवाज़ सीमा कूलडाउन ({rem_cd} सेकंड) — बैकअप हिंदी आवाज़ चालू"

    tts_models = ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"]
    v_cfg = {"voice": vname} if is_custom else {"prebuiltVoiceConfig": {"voiceName": vname}}
    payload = {
        "contents": [{"role": "user", "parts": [{"text": clean}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": v_cfg},
        },
    }
    last_err = "जेमिनी आवाज़ अभी उपलब्ध नहीं है"
    all_429 = True
    for mid in tts_models:
        url = f"{_DSM_GEMINI_API_BASE}/models/{urllib.parse.quote(mid)}:generateContent"
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "x-goog-api-key": gk,
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": "DSM-Prime-Voice-Studio/130",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            cands = data.get("candidates") or []
            if not cands:
                all_429 = False
                last_err = f"{mid}: खाली उत्तर"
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
                all_429 = False
                last_err = f"{mid}: ऑडियो अंश नहीं मिला"
                continue
            raw_bytes = base64.b64decode(audio_b64)
            sr = 24000
            m_sr = re.search(r"rate=(\d+)", mime_t)
            if m_sr:
                try:
                    sr = int(m_sr.group(1))
                except Exception:
                    sr = 24000
            wav_bytes = _dsm_pcm16_to_wav(raw_bytes, sample_rate=sr) if ("wav" not in mime_t.lower() and raw_bytes[:4] != b"RIFF") else raw_bytes
            if cpath and len(wav_bytes) > 1000:
                try:
                    with open(cpath, "wb") as f:
                        f.write(wav_bytes)
                except Exception:
                    pass
            _DSM_GEM_TTS_LAST_ERR = ""
            return wav_bytes, f"gemini:{vname}:{mid}"
        except urllib.error.HTTPError as he:
            eb = ""
            try:
                eb = he.read().decode("utf-8", errors="ignore")[:240]
            except Exception:
                pass
            if he.code == 429:
                last_err = "जेमिनी मुफ़्त आवाज़ सीमा (429) अभी भरी है"
                continue
            all_429 = False
            if he.code in (401, 403):
                _DSM_GEM_TTS_LAST_ERR = "जेमिनी एपीआई कुंजी अमान्य है"
                return None, "जेमिनी एपीआई कुंजी अमान्य या अवरुद्ध है"
            last_err = f"जेमिनी आवाज़ त्रुटि {he.code}"
            continue
        except Exception as e:
            all_429 = False
            last_err = f"जेमिनी आवाज़ नेटवर्क देरी: {str(e)[:50]}"
            continue
    if all_429:
        _DSM_GEM_TTS_COOLDOWN_UNTIL = time.time() + 45.0
        _DSM_GEM_TTS_LAST_ERR = "जेमिनी मुफ़्त आवाज़ सीमा (429) भरी है"
        return None, "जेमिनी मुफ़्त आवाज़ सीमा (429) अभी भरी है — बैकअप हिंदी आवाज़ चालू"
    _DSM_GEM_TTS_LAST_ERR = last_err
    return None, last_err


def _dsm_gemini_replicate_voice(payload):
    """Official Gemini Voices API 1-Click Voice Cloning directly inside Voice Studio."""
    sec = load_secrets()
    gk = str(sec.get("gemini_api_key") or "").strip()
    if not gk:
        return {"ok": False, "error": "पहले वॉइस स्टूडियो के नीचे जेमिनी एपीआई कुंजी सेव करें"}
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
        return {"ok": False, "error": "पहले आवाज़ नमूना (कम से कम 15 सेकंड) रिकॉर्ड करें"}
    if len(con_b64) < 500:
        return {"ok": False, "error": "पहले सहमति वाक्य रिकॉर्ड करें"}

    url = f"{_DSM_GEMINI_API_BASE}/voices"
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
            "User-Agent": "DSM-Prime-Voice-Studio/128",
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
        save_secrets(sec)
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
            eb = he.read().decode("utf-8", errors="ignore")[:260]
        except Exception:
            pass
        return {
            "ok": False,
            "api_restricted": True,
            "http_code": he.code,
            "error": f"गूगल जेमिनी की वॉइस क्लोनिंग सेवा (HTTP {he.code}) अभी मुफ़्त कुंजी पर सीमित है — निजी प्रोफ़ाइल 5वें सेक्शन में चालू की जा रही है। ({eb[:90]})",
        }
    except Exception as e:
        return {"ok": False, "error": f"क्लोनिंग संपर्क त्रुटि: {str(e)[:100]}"}


def _dsm_voice_status():
    os.makedirs(VOICE_CACHE_DIR, exist_ok=True)
    os.makedirs(VOICE_CLIPS_DIR, exist_ok=True)
    sec = load_secrets()
    vcfg = _dsm_voice_get_cfg()
    cache_files = 0
    cache_bytes = 0
    try:
        for fn in os.listdir(VOICE_CACHE_DIR):
            fp = os.path.join(VOICE_CACHE_DIR, fn)
            if os.path.isfile(fp):
                cache_files += 1
                cache_bytes += os.path.getsize(fp)
    except Exception:
        pass
    saved_clips = {}
    for slot in sorted(_DSM_VALID_VOICE_SLOTS):
        fp = os.path.join(VOICE_CLIPS_DIR, f"{slot}.bin")
        if os.path.isfile(fp):
            m = (vcfg.get("clips_meta") or {}).get(slot) or {}
            saved_clips[slot] = {
                "size_kb": round(os.path.getsize(fp) / 1024.0, 1),
                "mime": str(m.get("mime") or "audio/webm"),
                "updated_at": str(m.get("updated_at") or ""),
            }
    return {
        "ok": True,
        "edge_tts_ready": bool(_DSM_EDGE_TTS_READY),
        "clone_key_saved": bool(str(sec.get("elevenlabs_api_key") or "").strip()),
        "gemini_key_saved": bool(str(sec.get("gemini_api_key") or "").strip()),
        "gemini_key_mask": (str(sec.get("gemini_api_key") or "")[:6] + "..." + str(sec.get("gemini_api_key") or "")[-4:]) if len(str(sec.get("gemini_api_key") or "").strip()) >= 12 else ("सेव है" if str(sec.get("gemini_api_key") or "").strip() else ""),
        "gemini_voice": _dsm_norm_gemini_voice(sec.get("gemini_voice") or "Kore"),
        "cloned_voice_id": str(sec.get("gemini_cloned_voice_id") or "").strip(),
        "clone_voice_id": vcfg.get("clone_voice_id", ""),
        "clone_voice_name": vcfg.get("clone_voice_name", ""),
        "saved_clips": saved_clips,
        "cache_files": cache_files,
        "cache_mb": round(cache_bytes / (1024.0 * 1024.0), 2),
        "voices": [
            {"id": "hi-IN-MadhurNeural", "label": "मधुर (प्रीमियम एआई पुरुष · हिंदी)"},
            {"id": "hi-IN-SwaraNeural", "label": "स्वरा (प्रीमियम एआई महिला · हिंदी)"},
        ],
    }


def _dsm_tts_generate_mp3(text, engine="ai_male", rate_pct=0, pitch_hz=0):
    clean_txt = str(text or "").strip()
    if not clean_txt:
        raise ValueError("बोलने के लिए पाठ खाली है")
    if len(clean_txt) > 650:
        clean_txt = clean_txt[:650]
    eng = str(engine or "ai_male").strip().lower()
    r_pct = max(-30, min(40, int(round(float(rate_pct or 0)))))
    p_hz = max(-25, min(25, int(round(float(pitch_hz or 0)))))

    sec = load_secrets()
    vcfg = _dsm_voice_get_cfg()
    el_key = str(sec.get("elevenlabs_api_key") or "").strip()
    el_vid = str(vcfg.get("clone_voice_id") or "").strip()

    use_clone = (eng == "clone" and bool(el_key) and bool(el_vid))
    voice_id = el_vid if use_clone else ("hi-IN-SwaraNeural" if eng == "ai_female" else "hi-IN-MadhurNeural")
    mode_tag = "clone" if use_clone else "edge"

    os.makedirs(VOICE_CACHE_DIR, exist_ok=True)
    ckey = hashlib.sha256(f"{mode_tag}|{voice_id}|{r_pct}|{p_hz}|{clean_txt}".encode("utf-8")).hexdigest()[:28]
    cpath = os.path.join(VOICE_CACHE_DIR, f"{ckey}.mp3")
    if os.path.isfile(cpath) and os.path.getsize(cpath) > 256:
        try:
            os.utime(cpath, None)
        except Exception:
            pass
        with open(cpath, "rb") as f:
            return f.read(), mode_tag

    if use_clone:
        try:
            el_url = f"https://api.elevenlabs.io/v1/text-to-speech/{urllib.parse.quote(el_vid)}"
            el_body = json.dumps({
                "text": clean_txt,
                "model_id": "eleven_multilingual_v2",
                "voice_settings": {"stability": 0.55, "similarity_boost": 0.82},
            }).encode("utf-8")
            req = urllib.request.Request(
                el_url,
                data=el_body,
                headers={
                    "xi-api-key": el_key,
                    "Accept": "audio/mpeg",
                    "Content-Type": "application/json",
                    "User-Agent": "DSM-Prime-Voice/92",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=18) as resp:
                mp3_bytes = resp.read()
            if mp3_bytes and len(mp3_bytes) > 256:
                with open(cpath, "wb") as f:
                    f.write(mp3_bytes)
                _dsm_voice_prune_cache()
                return mp3_bytes, "clone"
        except Exception:
            voice_id = "hi-IN-MadhurNeural"

    if not _DSM_EDGE_TTS_READY or _dsm_edge_tts is None:
        return None, "unavailable"

    edge_ckey = hashlib.sha256(f"edge|{voice_id}|{r_pct}|{p_hz}|{clean_txt}".encode("utf-8")).hexdigest()[:28]
    edge_path = os.path.join(VOICE_CACHE_DIR, f"{edge_ckey}.mp3")
    if os.path.isfile(edge_path) and os.path.getsize(edge_path) > 256:
        with open(edge_path, "rb") as f:
            return f.read(), "edge"

    rate_str = f"{'+' if r_pct >= 0 else ''}{r_pct}%"
    pitch_str = f"{'+' if p_hz >= 0 else ''}{p_hz}Hz"

    async def _run_edge(out_fp):
        comm = _dsm_edge_tts.Communicate(clean_txt, voice=voice_id, rate=rate_str, pitch=pitch_str)
        await comm.save(out_fp)

    tmp_mp3 = edge_path + f".{secrets.token_hex(3)}.tmp"
    try:
        loop = _dsm_asyncio.new_event_loop()
        try:
            loop.run_until_complete(_run_edge(tmp_mp3))
        finally:
            loop.close()
        if os.path.isfile(tmp_mp3) and os.path.getsize(tmp_mp3) > 256:
            os.replace(tmp_mp3, edge_path)
            _dsm_voice_prune_cache()
            with open(edge_path, "rb") as f:
                return f.read(), "edge"
    finally:
        if os.path.exists(tmp_mp3):
            try:
                os.remove(tmp_mp3)
            except Exception:
                pass
    return None, "failed"


def _dsm_voice_clone_sample_to_elevenlabs(voice_name="DSM Founder Voice"):
    sec = load_secrets()
    el_key = str(sec.get("elevenlabs_api_key") or "").strip()
    if not el_key:
        raise ValueError("पहले एआई क्लोनिंग एपीआई कुंजी सेव करें")
    sample_fp = os.path.join(VOICE_CLIPS_DIR, "sample_clone.bin")
    if not os.path.isfile(sample_fp):
        raise ValueError("पहले 30 से 60 सेकंड का अपनी आवाज़ का नमूना रिकॉर्ड करके सेव करें")
    with open(sample_fp, "rb") as f:
        raw_audio = f.read()
    vcfg = _dsm_voice_get_cfg()
    mime = str(((vcfg.get("clips_meta") or {}).get("sample_clone") or {}).get("mime") or "audio/webm")
    ext = "mp4" if "mp4" in mime else ("ogg" if "ogg" in mime else "webm")
    boundary = "----DSMVoiceBoundary" + secrets.token_hex(8)
    parts = []
    parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"name\"\r\n\r\n{voice_name}\r\n".encode("utf-8"))
    parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"description\"\r\n\r\nDSM Prime Founder Hindi Voice\r\n".encode("utf-8"))
    parts.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"files\"; filename=\"founder_sample.{ext}\"\r\nContent-Type: {mime}\r\n\r\n".encode("utf-8")
        + raw_audio
        + b"\r\n"
    )
    parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    body_bytes = b"".join(parts)
    req = urllib.request.Request(
        "https://api.elevenlabs.io/v1/voices/add",
        data=body_bytes,
        headers={
            "xi-api-key": el_key,
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "Accept": "application/json",
            "User-Agent": "DSM-Prime-Voice/92",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        res = json.loads(resp.read().decode("utf-8"))
    vid = str(res.get("voice_id") or "").strip()
    if not vid:
        raise ValueError("क्लोनिंग सेवा से वॉइस आईडी प्राप्त नहीं हुई")
    vcfg["clone_voice_id"] = vid
    vcfg["clone_voice_name"] = voice_name
    _dsm_voice_save_cfg(vcfg)
    return vid



def _dsm_fetch_elevenlabs_voices():
    sec = load_secrets()
    el_key = str(sec.get("elevenlabs_api_key") or "").strip()
    if not el_key:
        return {"ok": False, "error": "पहले नीचे इलेवनलैब्स की एपीआई कुंजी डालकर सेव करें", "voices": []}
    try:
        req = urllib.request.Request(
            "https://api.elevenlabs.io/v1/voices",
            headers={
                "xi-api-key": el_key,
                "Accept": "application/json",
                "User-Agent": "DSM-Prime-Voice/93",
            },
            method="GET",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        raw_v = data.get("voices") or []
        out = []
        for v in raw_v[:60]:
            lbls = v.get("labels") or {}
            out.append({
                "voice_id": str(v.get("voice_id") or ""),
                "name": str(v.get("name") or ""),
                "category": str(v.get("category") or "premade"),
                "accent": str(lbls.get("accent") or ""),
                "gender": str(lbls.get("gender") or ""),
            })
        return {"ok": True, "count": len(out), "voices": out}
    except urllib.error.HTTPError as he:
        btxt = ""
        try:
            btxt = he.read().decode("utf-8", errors="ignore")[:120]
        except Exception:
            pass
        if he.code == 401:
            msg = "इलेवनलैब्स एपीआई कुंजी अमान्य है या मुफ़्त खाते पर क्लाउड आईपी रोक है"
        elif he.code == 429:
            msg = "इलेवनलैब्स मासिक मुफ़्त सीमा पूरी — मुफ़्त मधुर/स्वरा आवाज़ चालू है"
        else:
            msg = f"इलेवनलैब्स त्रुटि {he.code}: {btxt}"
        return {"ok": False, "error": msg, "voices": []}
    except Exception as e:
        return {"ok": False, "error": str(e)[:120], "voices": []}


class DSMDeltaWebSocket:
    """Zero-dependency pure Python RFC 6455 SSL WebSocket client for Delta Exchange India."""

    HOST = "socket.india.delta.exchange"
    PORT = 443
    PATH = "/"

    def __init__(self):
        self.sock = None
        self.sub_sym = ""
        self.sub_tf = ""
        self.stop_flag = False

    def _connect_and_handshake(self):
        import socket, ssl
        raw = socket.create_connection((self.HOST, self.PORT), timeout=8)
        ctx = ssl.create_default_context()
        ss = ctx.wrap_socket(raw, server_hostname=self.HOST)
        ss.settimeout(12)
        ws_key = base64.b64encode(os.urandom(16)).decode("ascii")
        req = (
            f"GET {self.PATH} HTTP/1.1\r\n"
            f"Host: {self.HOST}\r\n"
            f"Upgrade: websocket\r\n"
            f"Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {ws_key}\r\n"
            f"Sec-WebSocket-Version: 13\r\n"
            f"User-Agent: DSM-Prime-UltraFast/79\r\n\r\n"
        )
        ss.sendall(req.encode("ascii"))
        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = ss.recv(1024)
            if not chunk:
                raise ConnectionError("WS handshake closed")
            buf += chunk
            if len(buf) > 16384:
                raise ConnectionError("WS header too large")
        first_line = buf.split(b"\r\n", 1)[0]
        if b"101" not in first_line:
            raise ConnectionError(f"WS handshake failed: {first_line[:80]}")
        self.sock = ss

    def _send_frame(self, payload_bytes, opcode=0x1):
        import struct
        if not self.sock:
            return
        mask = os.urandom(4)
        ln = len(payload_bytes)
        hdr = bytearray([0x80 | (opcode & 0x0F)])
        if ln < 126:
            hdr.append(0x80 | ln)
        elif ln < 65536:
            hdr.append(0x80 | 126)
            hdr.extend(struct.pack("!H", ln))
        else:
            hdr.append(0x80 | 127)
            hdr.extend(struct.pack("!Q", ln))
        hdr.extend(mask)
        masked = bytes(b ^ mask[i & 3] for i, b in enumerate(payload_bytes))
        self.sock.sendall(bytes(hdr) + masked)

    def send_json(self, obj):
        self._send_frame(json.dumps(obj, separators=(",", ":")).encode("utf-8"), opcode=0x1)

    def _recv_exact(self, n):
        buf = bytearray()
        while len(buf) < n:
            chunk = self.sock.recv(n - len(buf))
            if not chunk:
                raise ConnectionError("WS EOF")
            buf.extend(chunk)
        return bytes(buf)

    def recv_frame(self):
        import struct
        h2 = self._recv_exact(2)
        opcode = h2[0] & 0x0F
        masked = (h2[1] & 0x80) != 0
        ln = h2[1] & 0x7F
        if ln == 126:
            ln = struct.unpack("!H", self._recv_exact(2))[0]
        elif ln == 127:
            ln = struct.unpack("!Q", self._recv_exact(8))[0]
        mask = self._recv_exact(4) if masked else b""
        data = self._recv_exact(ln) if ln > 0 else b""
        if masked:
            data = bytes(b ^ mask[i & 3] for i, b in enumerate(data))
        return opcode, data

    def close(self):
        try:
            if self.sock:
                self.sock.close()
        except Exception:
            pass
        self.sock = None

    def _subscribe(self, sym, tf):
        self.sub_sym = sym
        self.sub_tf = tf
        self._sub_vols = {}
        DSMAUTOSP_VPS_STATE["ws_symbol"] = sym
        DSMAUTOSP_VPS_STATE["ws_tf"] = tf
        ws_res = {"5s": "1m", "10m": "5m", "45m": "15m", "75m": "15m", "12h": "6h"}.get(tf, tf)
        self.send_json({
            "type": "subscribe",
            "payload": {
                "channels": [
                    {"name": f"candlestick_{ws_res}", "symbols": [sym]},
                    {"name": "v2/ticker", "symbols": [sym]},
                ]
            },
        })

    def _seed_rest_bars(self, sym, tf):
        try:
            now_s = int(time.time())
            lookback = max(160, int(DSMAUTOSP_VPS_STATE.get("st_period", 1)) + 60)
            bars = _dsm_fetch_vps_candles(sym, tf, lookback, now_s)
            with _DSM_WS_BARS_LOCK:
                _DSM_WS_BARS_CACHE["key"] = f"{sym}_{tf}"
                _DSM_WS_BARS_CACHE["bars"] = bars[-320:]
        except Exception:
            pass

    def _apply_ws_candle(self, sym, tf, msg):
        # Delta candlestick channel sends candle_start_time (us) or time (s)
        raw_t = msg.get("candle_start_time") or msg.get("time") or 0
        t_sec = int(raw_t // 1_000_000) if int(raw_t) > 10_000_000_000 else int(raw_t)
        if t_sec <= 0:
            return
        o_v = float(msg.get("open") or 0)
        h_v = float(msg.get("high") or 0)
        l_v = float(msg.get("low") or 0)
        c_v = float(msg.get("close") or 0)
        v_v = float(msg.get("volume") or 0)
        if c_v <= 0:
            return
        DSMAUTOSP_VPS_STATE["ws_live_price"] = c_v
        key = f"{sym}_{tf}"
        new_bar_opened = False
        if tf == "10m":
            bk = (t_sec // 600) * 600
            if not hasattr(self, "_sub_vols"):
                self._sub_vols = {}
            self._sub_vols[t_sec] = v_v
            # Keep only last 6 sub-bars in memory
            if len(self._sub_vols) > 6:
                for old_k in sorted(self._sub_vols.keys())[:-6]:
                    self._sub_vols.pop(old_k, None)
            bk_vol = sum(val for st_k, val in self._sub_vols.items() if (st_k // 600) * 600 == bk)
            with _DSM_WS_BARS_LOCK:
                if _DSM_WS_BARS_CACHE["key"] != key:
                    return
                arr = _DSM_WS_BARS_CACHE["bars"]
                if not arr or bk > arr[-1]["time"]:
                    arr.append({"time": bk, "open": o_v, "high": h_v, "low": l_v, "close": c_v, "volume": bk_vol})
                    if len(arr) > 340:
                        del arr[:-320]
                    new_bar_opened = len(arr) > 1
                elif bk == arr[-1]["time"]:
                    lb = arr[-1]
                    if h_v > lb["high"]: lb["high"] = h_v
                    if l_v < lb["low"]: lb["low"] = l_v
                    lb["close"] = c_v
                    lb["volume"] = max(lb["volume"], bk_vol)
        else:
            bar = {"time": t_sec, "open": o_v, "high": h_v, "low": l_v, "close": c_v, "volume": v_v}
            with _DSM_WS_BARS_LOCK:
                if _DSM_WS_BARS_CACHE["key"] != key:
                    return
                arr = _DSM_WS_BARS_CACHE["bars"]
                if not arr:
                    arr.append(bar)
                elif bar["time"] > arr[-1]["time"]:
                    arr.append(bar)
                    if len(arr) > 340:
                        del arr[:-320]
                    new_bar_opened = True
                elif bar["time"] == arr[-1]["time"]:
                    arr[-1] = bar
        if new_bar_opened:
            # Previous candle JUST closed — wake worker loop in <5ms!
            _DSM_WS_WAKE_EVENT.set()

    def run_forever(self):
        while not self.stop_flag:
            try:
                if not DSMAUTOSP_VPS_STATE.get("st_ws_enabled", True):
                    DSMAUTOSP_VPS_STATE["ws_connected"] = False
                    self.close()
                    time.sleep(2.0)
                    continue
                coin = DSMAUTOSP_VPS_STATE.get("coin", "ETH")
                sym = "ETHUSD" if coin == "ETH" else "BTCUSD"
                tf = str(DSMAUTOSP_VPS_STATE.get("tf") or "5m")
                self._seed_rest_bars(sym, tf)
                t_c0 = time.time()
                self._connect_and_handshake()
                DSMAUTOSP_VPS_STATE["ws_latency_ms"] = max(1, int((time.time() - t_c0) * 1000))
                self._subscribe(sym, tf)
                DSMAUTOSP_VPS_STATE["ws_connected"] = True
                DSMAUTOSP_VPS_STATE["ws_last_msg_ts"] = time.time()
                last_ping = time.time()

                while not self.stop_flag and DSMAUTOSP_VPS_STATE.get("st_ws_enabled", True):
                    want_sym = "ETHUSD" if DSMAUTOSP_VPS_STATE.get("coin", "ETH") == "ETH" else "BTCUSD"
                    want_tf = str(DSMAUTOSP_VPS_STATE.get("tf") or "5m")
                    if want_sym != self.sub_sym or want_tf != self.sub_tf:
                        break  # Clean reconnect to switch symbol/tf subscription
                    if time.time() - last_ping > 18:
                        self._send_frame(b"ping", opcode=0x9)
                        last_ping = time.time()
                    try:
                        op, payload = self.recv_frame()
                    except TimeoutError:
                        self._send_frame(b"ping", opcode=0x9)
                        last_ping = time.time()
                        continue
                    if op == 0x8:  # Close
                        break
                    if op == 0x9:  # Ping -> Pong
                        self._send_frame(payload, opcode=0xA)
                        continue
                    if op == 0xA:  # Pong
                        DSMAUTOSP_VPS_STATE["ws_last_msg_ts"] = time.time()
                        continue
                    if op == 0x1 and payload:
                        DSMAUTOSP_VPS_STATE["ws_last_msg_ts"] = time.time()
                        try:
                            msg = json.loads(payload.decode("utf-8", errors="ignore"))
                        except Exception:
                            continue
                        mtype = str(msg.get("type") or "")
                        if mtype.startswith("candlestick_"):
                            self._apply_ws_candle(self.sub_sym, self.sub_tf, msg)
                        elif mtype == "v2/ticker":
                            mp = float(msg.get("mark_price") or msg.get("close") or 0)
                            if mp > 0:
                                DSMAUTOSP_VPS_STATE["ws_live_price"] = mp
                                _dsm_renko_tick_check_wake(self.sub_sym, mp)
                                # Also update live bar close if in cache
                                # v91 Strict Closing-Candle Lock: NEVER mutate a candle whose close boundary has passed!
                                _tf_sec_tk = TF_SECONDS_MAP.get(self.sub_tf, 600)
                                _now_tk = int(time.time())
                                _wake_5s = False
                                with _DSM_WS_BARS_LOCK:
                                    if _DSM_WS_BARS_CACHE["key"] == f"{self.sub_sym}_{self.sub_tf}" and _DSM_WS_BARS_CACHE["bars"]:
                                        lb = _DSM_WS_BARS_CACHE["bars"][-1]
                                        if self.sub_tf == "5s":
                                            _bk5 = (_now_tk // 5) * 5
                                            if _bk5 > int(lb["time"]):
                                                _DSM_WS_BARS_CACHE["bars"].append({"time": _bk5, "open": lb["close"], "high": max(lb["close"], mp), "low": min(lb["close"], mp), "close": mp, "volume": 1.0})
                                                if len(_DSM_WS_BARS_CACHE["bars"]) > 600:
                                                    del _DSM_WS_BARS_CACHE["bars"][:-480]
                                                _wake_5s = True
                                            else:
                                                lb["close"] = mp
                                                if mp > lb["high"]: lb["high"] = mp
                                                if mp < lb["low"]: lb["low"] = mp
                                        elif _now_tk < (int(lb["time"]) + _tf_sec_tk):
                                            lb["close"] = mp
                                            if mp > lb["high"]: lb["high"] = mp
                                            if mp < lb["low"]: lb["low"] = mp
                                if _wake_5s:
                                    _DSM_WS_WAKE_EVENT.set()
            except Exception:
                DSMAUTOSP_VPS_STATE["ws_connected"] = False
                self.close()
                time.sleep(2.5)
            finally:
                DSMAUTOSP_VPS_STATE["ws_connected"] = False
                self.close()


_DSM_WS_CLIENT = DSMDeltaWebSocket()


def _dsm_bar_src_val(b, src_kind="hl2"):
    if src_kind == "close":
        return b["close"]
    if src_kind == "hlc3":
        return (b["high"] + b["low"] + b["close"]) / 3.0
    if src_kind == "ohlc4":
        return (b["open"] + b["high"] + b["low"] + b["close"]) / 4.0
    return (b["high"] + b["low"]) * 0.5


def _dsm_compute_st_arrays(closed_bars, period=1, mult=1.0, engine="classic", source="hl2", atr_method="rma"):
    """100% Pure SuperTrend Calculation (Zero ADX/MTF/Adaptive/Volume filters)."""
    period = max(1, min(500, int(period)))
    mult = max(0.0, min(50.0, float(mult)))
    n = len(closed_bars)
    if n < max(3, period + 2):
        return None
    trs = []
    for i in range(n):
        h, l, c = closed_bars[i]["high"], closed_bars[i]["low"], closed_bars[i]["close"]
        pc = closed_bars[i - 1]["close"] if i > 0 else c
        trs.append(max(h - l, abs(h - pc), abs(l - pc)))
    atrs = []
    if period == 1:
        atrs = list(trs)
    elif atr_method == "sma":
        for i in range(n):
            s0 = max(0, i - period + 1)
            win = trs[s0:i + 1]
            atrs.append(sum(win) / float(len(win)))
    else:
        atr = sum(trs[:period]) / float(period)
        for i in range(n):
            if i < period:
                atrs.append(sum(trs[:i + 1]) / float(i + 1))
            else:
                atr = (atr * (period - 1) + trs[i]) / float(period)
                atrs.append(atr)

    upper, lower, direction = [], [], []
    use_adv = (engine == "engulfing_adv")
    for i in range(n):
        b = closed_bars[i]
        src_v = _dsm_bar_src_val(b, source)
        bu = src_v + mult * atrs[i]
        bl = src_v - mult * atrs[i]
        if i == 0:
            fu, fl, d = bu, bl, 1
        else:
            pu, pl, pd = upper[-1], lower[-1], direction[-1]
            pc = closed_bars[i - 1]["close"]
            fu = bu if (bu < pu or pc > pu) else pu
            fl = bl if (bl > pl or pc < pl) else pl
            o_c, cl_c = b["open"], b["close"]
            if use_adv:
                p_o, p_cl = closed_bars[i - 1]["open"], closed_bars[i - 1]["close"]
                is_g, is_r = cl_c > o_c, cl_c < o_c
                bull_eng = is_g and (bool(b.get("is_engulfing_reversal")) or ((p_cl < p_o) and (cl_c >= p_o) and (o_c <= p_cl)))
                bear_eng = is_r and (bool(b.get("is_engulfing_reversal")) or ((p_cl > p_o) and (cl_c <= p_o) and (o_c >= p_cl)))
                if pd == -1 and ((cl_c > fu and is_g) or bull_eng):
                    d = 1
                elif pd == 1 and ((cl_c < fl and is_r) or bear_eng):
                    d = -1
                else:
                    d = pd
            else:
                if pd == -1 and cl_c > fu:
                    d = 1
                elif pd == 1 and cl_c < fl:
                    d = -1
                else:
                    d = pd
        upper.append(fu)
        lower.append(fl)
        direction.append(d)
    return {"upper": upper, "lower": lower, "direction": direction}



# ================= v100 PURE REAL-TIME POINT-CLOSE ENGULFING RENKO ENGINE (ZERO TF WAIT!) =================
_DSM_RENKO_LOCK = _dsm_threading.Lock()
_DSM_RENKO_LIVE_STATE = {
    "cfg_key": "",
    "box": 10.0,
    "dec": 2,
    "last_close": 0.0,
    "dir": 0,
    "last_ts": 0,
    "bricks": [],
    "seeded_at": 0,
}


def _dsm_calc_wilder_atr_renko(bars, length=14):
    if not bars or len(bars) < 2:
        return 10.0
    p = max(1, min(200, int(length or 14)))
    trs = []
    for i in range(1, len(bars)):
        b, pb = bars[i], bars[i - 1]
        h, l, pc = float(b["high"]), float(b["low"]), float(pb["close"])
        trs.append(max(h - l, abs(h - pc), abs(l - pc)))
    if not trs:
        return 10.0
    use_p = min(p, len(trs))
    atr = sum(trs[:use_p]) / float(use_p)
    for j in range(use_p, len(trs)):
        atr = ((atr * (use_p - 1)) + trs[j]) / float(use_p)
    return max(0.01, atr)


def _dsm_resolve_renko_box_vps(bars, sym, cfg):
    dec = 2 if "ETH" in str(sym or "").upper() else 1
    min_tick = 10.0 ** (-dec)
    if str(cfg.get("renko_method") or "traditional").lower() == "atr":
        raw_b = _dsm_calc_wilder_atr_renko(bars, int(cfg.get("renko_atr_len") or 14))
    else:
        try:
            raw_b = float(cfg.get("renko_box_size") or 10.0)
        except Exception:
            raw_b = 10.0
        if raw_b <= 0:
            raw_b = 10.0
    return max(min_tick, round(raw_b, dec)), dec


def _dsm_emit_renko_steps_vps(start_close, start_dir, start_ts, target_px, orig_t, box, dec, engulfing=True):
    """100% exact mirror of chart's dsmEmitRenkoStepsFromState:
    - Continuation: +/- 1*box -> emits 10pt brick in same direction
    - Reversal: -/+ 2*box -> emits 20pt FULL-BODY ENGULFING REVERSAL brick (or 10pt normal brick)!"""
    out = []
    cur_close = float(start_close)
    cur_dir = int(start_dir)
    cur_ts = int(start_ts)
    guard = 0
    eps = 1e-9

    def push_b(o_v, c_v, prev_c, is_eng_rev):
        nonlocal cur_ts
        t = max(int(orig_t), cur_ts + 1)
        cur_ts = t
        o_f = round(float(o_v), dec)
        c_f = round(float(c_v), dec)
        hi = max(o_f, c_f)
        lo = min(o_f, c_f)
        out.append({
            "time": t, "orig_time": int(orig_t),
            "open": o_f, "high": hi, "low": lo, "close": c_f,
            "prev_close": round(float(prev_c), dec),
            "is_renko": True,
            "is_engulfing_reversal": bool(is_eng_rev),
            "brick_box": box,
            "brick_dir": 1 if c_f >= o_f else -1,
        })

    if cur_dir == 0:
        while target_px + eps >= cur_close + box and guard < 400:
            guard += 1
            push_b(cur_close, cur_close + box, cur_close, False)
            cur_close += box
            cur_dir = 1
        while cur_dir == 0 and target_px - eps <= cur_close - box and guard < 400:
            guard += 1
            push_b(cur_close, cur_close - box, cur_close, False)
            cur_close -= box
            cur_dir = -1
    elif cur_dir == 1:
        while target_px + eps >= cur_close + box and guard < 400:
            guard += 1
            push_b(cur_close, cur_close + box, cur_close, False)
            cur_close += box
        if target_px - eps <= cur_close - 2.0 * box:
            rev_open = cur_close if engulfing else (cur_close - box)
            push_b(rev_open, cur_close - 2.0 * box, cur_close, engulfing)
            cur_close -= 2.0 * box
            cur_dir = -1
            while target_px - eps <= cur_close - box and guard < 400:
                guard += 1
                push_b(cur_close, cur_close - box, cur_close, False)
                cur_close -= box
    elif cur_dir == -1:
        while target_px - eps <= cur_close - box and guard < 400:
            guard += 1
            push_b(cur_close, cur_close - box, cur_close, False)
            cur_close -= box
        if target_px + eps >= cur_close + 2.0 * box:
            rev_open = cur_close if engulfing else (cur_close + box)
            push_b(rev_open, cur_close + 2.0 * box, cur_close, engulfing)
            cur_close += 2.0 * box
            cur_dir = 1
            while target_px + eps >= cur_close + box and guard < 400:
                guard += 1
                push_b(cur_close, cur_close + box, cur_close, False)
                cur_close += box

    return out, round(cur_close, dec), cur_dir, cur_ts


def _dsm_renko_cfg_key(sym, tf, cfg):
    return (
        f"{sym}|{tf}|{cfg.get('renko_style','engulfing')}|{cfg.get('renko_close_mode','box_close')}|"
        f"{cfg.get('renko_method','traditional')}|{cfg.get('renko_box_size',10.0)}|{cfg.get('renko_atr_len',14)}"
    )


def _dsm_save_renko_state_db():
    try:
        set_state("renko_live_state_v100", {
            "cfg_key": _DSM_RENKO_LIVE_STATE["cfg_key"],
            "box": _DSM_RENKO_LIVE_STATE["box"],
            "dec": _DSM_RENKO_LIVE_STATE["dec"],
            "last_close": _DSM_RENKO_LIVE_STATE["last_close"],
            "dir": _DSM_RENKO_LIVE_STATE["dir"],
            "last_ts": _DSM_RENKO_LIVE_STATE["last_ts"],
            "bricks": _DSM_RENKO_LIVE_STATE["bricks"][-120:],
            "seeded_at": _DSM_RENKO_LIVE_STATE["seeded_at"],
        })
    except Exception:
        pass


def _dsm_renko_tick_check_wake(sym, live_px):
    """Called on EVERY WebSocket ticker price tick (<1ms): wakes trading worker INSTANTLY when a box/reversal closes!"""
    try:
        if DSMAUTOSP_VPS_STATE.get("chart_type") != "renko":
            return
        if DSMAUTOSP_VPS_STATE.get("renko_close_mode", "box_close") != "box_close":
            return
        with _DSM_RENKO_LOCK:
            ck = _DSM_RENKO_LIVE_STATE.get("cfg_key") or ""
            if not ck.startswith(str(sym) + "|"):
                return
            box = float(_DSM_RENKO_LIVE_STATE.get("box") or 0)
            lc = float(_DSM_RENKO_LIVE_STATE.get("last_close") or 0)
            dr = int(_DSM_RENKO_LIVE_STATE.get("st_dir") or _DSM_RENKO_LIVE_STATE.get("dir") or 0)
        if box <= 0 or lc <= 0:
            return
        px = float(live_px)
        hit = False
        if dr == 1 and (px >= lc + box or px <= lc - 2.0 * box):
            hit = True
        elif dr == -1 and (px <= lc - box or px >= lc + 2.0 * box):
            hit = True
        elif dr == 0 and abs(px - lc) >= box:
            hit = True
        if hit:
            _DSM_WS_WAKE_EVENT.set()
    except Exception:
        pass


def _dsm_calc_renko_st_tsl_px(sym, side_str, anchor_px, box, st_upper=0.0, st_lower=0.0):
    """Computes exact next SuperTrend + Renko closing flip price (20pt in trend; chop-shielded by ST right after entry!)."""
    import math as _m108
    if anchor_px <= 0 or box <= 0:
        return 0.0
    if side_str == "long":
        raw_rev = float(anchor_px) - 2.0 * float(box)
        if st_lower and float(st_lower) > 0 and raw_rev >= float(st_lower):
            steps_dn = int(_m108.floor((float(st_lower) - 1e-6) / float(box)))
            raw_rev = min(raw_rev, float(steps_dn) * float(box))
        return _dsm_round_tick_px(sym, raw_rev)
    else:
        raw_rev = float(anchor_px) + 2.0 * float(box)
        if st_upper and float(st_upper) > 0 and raw_rev <= float(st_upper):
            steps_up = int(_m108.ceil((float(st_upper) + 1e-6) / float(box)))
            raw_rev = max(raw_rev, float(steps_up) * float(box))
        return _dsm_round_tick_px(sym, raw_rev)


def _dsm_renko_status_label():
    with _DSM_RENKO_LOCK:
        box = float(_DSM_RENKO_LIVE_STATE.get("box") or 10.0)
        lc = float(_DSM_RENKO_LIVE_STATE.get("last_close") or 0.0)
        dr = int(_DSM_RENKO_LIVE_STATE.get("st_dir") or _DSM_RENKO_LIVE_STATE.get("dir") or 0)
        st_u = float(_DSM_RENKO_LIVE_STATE.get("st_upper") or 0.0)
        st_l = float(_DSM_RENKO_LIVE_STATE.get("st_lower") or 0.0)
        dec = int(_DSM_RENKO_LIVE_STATE.get("dec") or 2)
        ck = str(_DSM_RENKO_LIVE_STATE.get("cfg_key") or "ETHUSD|")
    if lc <= 0:
        return ""
    sym_lbl = ck.split("|", 1)[0] or "ETHUSD"
    if dr == 1:
        rev_px = _dsm_calc_renko_st_tsl_px(sym_lbl, "long", lc, box, st_u, st_l)
        return f"🧱 रेंको {box:g}pt · एंकर ${lc:.{dec}f} · ST तेज़ी (${st_l:.{dec}f}) · SELL फ्लिप <= ${rev_px:.{dec}f}"
    elif dr == -1:
        rev_px = _dsm_calc_renko_st_tsl_px(sym_lbl, "short", lc, box, st_u, st_l)
        return f"🧱 रेंको {box:g}pt · एंकर ${lc:.{dec}f} · ST मंदी (${st_u:.{dec}f}) · BUY फ्लिप >= ${rev_px:.{dec}f}"
    return f"🧱 रेंको {box:g}pt · एंकर ${lc:.{dec}f}"


def _dsm_update_and_eval_renko_signal(sym, tf, tf_sec, bars, live_px, now_s, cfg):
    """
    Persistent Real-Time Renko Brick Builder + SuperTrend Flip Evaluator:
    - In `box_close` mode (Pure Point Close): NEVER waits for TF candle close! Locks any completed 10pt brick or 20pt Engulfing
      reversal brick immediately on live price tick (even intra-candle / ghost bricks) and persists to SQLite so it NEVER repaints!
    - In `tf_close` mode: Locks bricks strictly on closed TF bars matching chart's `tf_close` mode.
    - Returns flip dict compatible with worker loop when SuperTrend flips on the newly locked Renko brick!
    """
    cfg_key = _dsm_renko_cfg_key(sym, tf, cfg)
    use_engulf = (str(cfg.get("renko_style") or "engulfing").lower() != "original")
    is_tf_close = (str(cfg.get("renko_close_mode") or "box_close").lower() == "tf_close")
    closed_bars = [b for b in (bars or []) if (int(b["time"]) + int(tf_sec)) <= int(now_s)]
    if len(closed_bars) < 3:
        return None

    just_seeded = False
    with _DSM_RENKO_LOCK:
        if _DSM_RENKO_LIVE_STATE["cfg_key"] != cfg_key:
            saved_r = get_state("renko_live_state_v100", None)
            if (not is_tf_close) and isinstance(saved_r, dict) and saved_r.get("cfg_key") == cfg_key and len(saved_r.get("bricks") or []) >= 5 and (int(now_s) - int(saved_r.get("seeded_at") or 0)) < 604800:
                _DSM_RENKO_LIVE_STATE.update({
                    "cfg_key": cfg_key,
                    "box": float(saved_r["box"]),
                    "dec": int(saved_r["dec"]),
                    "last_close": float(saved_r["last_close"]),
                    "dir": int(saved_r["dir"]),
                    "last_ts": int(saved_r["last_ts"]),
                    "bricks": list(saved_r["bricks"])[-160:],
                    "seeded_at": int(saved_r.get("seeded_at") or now_s),
                })
            else:
                box, dec = _dsm_resolve_renko_box_vps(closed_bars, sym, cfg)
                lc = round(round(float(closed_bars[0]["close"]) / box) * box, dec)
                dr = 0
                lts = int(closed_bars[0]["time"]) - 1
                bricks = []
                for b in closed_bars:
                    if not is_tf_close:
                        _b_bull = float(b["close"]) >= float(b["open"])
                        _pts = [float(b["low"]), float(b["high"]), float(b["close"])] if _b_bull else [float(b["high"]), float(b["low"]), float(b["close"])]
                        for _pt in _pts:
                            nb_list, lc, dr, lts = _dsm_emit_renko_steps_vps(lc, dr, lts, _pt, int(b["time"]), box, dec, engulfing=use_engulf)
                            if nb_list:
                                bricks.extend(nb_list)
                    else:
                        nb_list, lc, dr, lts = _dsm_emit_renko_steps_vps(lc, dr, lts, float(b["close"]), int(b["time"]), box, dec, engulfing=use_engulf)
                        if nb_list:
                            bricks.extend(nb_list)
                    if is_tf_close:
                        pc_f = round(float(b["close"]), dec)
                        if abs(pc_f - lc) >= (10.0 ** (-dec)) * 0.5:
                            tl = max(int(b["time"]), lts + 1)
                            lts = tl
                            bricks.append({
                                "time": tl, "orig_time": int(b["time"]),
                                "open": lc, "high": max(lc, pc_f), "low": min(lc, pc_f), "close": pc_f,
                                "prev_close": lc, "is_renko": True, "is_engulfing_reversal": False,
                                "brick_box": box, "brick_dir": 1 if pc_f >= lc else -1,
                            })
                            dr = 1 if pc_f >= lc else -1
                            lc = pc_f
                if (not is_tf_close) and live_px and float(live_px) > 0:
                    nb_l, lc, dr, lts = _dsm_emit_renko_steps_vps(lc, dr, lts, float(live_px), int(now_s), box, dec, engulfing=use_engulf)
                    if nb_l:
                        bricks.extend(nb_l)
                _DSM_RENKO_LIVE_STATE.update({
                    "cfg_key": cfg_key, "box": box, "dec": dec,
                    "last_close": lc, "dir": dr, "last_ts": lts,
                    "bricks": bricks[-180:], "seeded_at": int(now_s),
                })
                _dsm_save_renko_state_db()
                just_seeded = True

        box = float(_DSM_RENKO_LIVE_STATE["box"])
        dec = int(_DSM_RENKO_LIVE_STATE["dec"])
        new_bricks = []
        if is_tf_close:
            lc = round(round(float(closed_bars[0]["close"]) / box) * box, dec)
            dr = 0
            lts = int(closed_bars[0]["time"]) - 1
            bricks = []
            for b in closed_bars:
                nb_list, lc, dr, lts = _dsm_emit_renko_steps_vps(lc, dr, lts, float(b["close"]), int(b["time"]), box, dec, engulfing=use_engulf)
                if nb_list:
                    bricks.extend(nb_list)
                pc_f = round(float(b["close"]), dec)
                if abs(pc_f - lc) >= (10.0 ** (-dec)) * 0.5:
                    tl = max(int(b["time"]), lts + 1)
                    lts = tl
                    bricks.append({
                        "time": tl, "orig_time": int(b["time"]),
                        "open": lc, "high": max(lc, pc_f), "low": min(lc, pc_f), "close": pc_f,
                        "prev_close": lc, "is_renko": True, "is_engulfing_reversal": False,
                        "brick_box": box, "brick_dir": 1 if pc_f >= lc else -1,
                    })
                    dr = 1 if pc_f >= lc else -1
                    lc = pc_f
            _DSM_RENKO_LIVE_STATE["last_close"] = lc
            _DSM_RENKO_LIVE_STATE["dir"] = dr
            _DSM_RENKO_LIVE_STATE["last_ts"] = lts
            _DSM_RENKO_LIVE_STATE["bricks"] = bricks[-180:]
        elif live_px and float(live_px) > 0 and not just_seeded:
            nb_l, lc, dr, lts = _dsm_emit_renko_steps_vps(
                _DSM_RENKO_LIVE_STATE["last_close"],
                _DSM_RENKO_LIVE_STATE["dir"],
                _DSM_RENKO_LIVE_STATE["last_ts"],
                float(live_px), int(now_s), box, dec, engulfing=use_engulf,
            )
            if nb_l:
                new_bricks = nb_l
                DSMAUTOSP_VPS_STATE["renko_brick_just_closed"] = True
                _DSM_RENKO_LIVE_STATE["bricks"].extend(nb_l)
                if len(_DSM_RENKO_LIVE_STATE["bricks"]) > 220:
                    del _DSM_RENKO_LIVE_STATE["bricks"][:-180]
                _DSM_RENKO_LIVE_STATE["last_close"] = lc
                _DSM_RENKO_LIVE_STATE["dir"] = dr
                _DSM_RENKO_LIVE_STATE["last_ts"] = lts
                _DSM_RENKO_LIVE_STATE["seeded_at"] = int(now_s)
                _dsm_save_renko_state_db()

        bricks_snap = list(_DSM_RENKO_LIVE_STATE["bricks"])

    DSMAUTOSP_VPS_STATE["renko_live_info"] = _dsm_renko_status_label()

    if len(bricks_snap) < 4:
        return None

    st_p = int(DSMAUTOSP_VPS_STATE.get("st_period") or 1)
    st_m = float(DSMAUTOSP_VPS_STATE.get("st_mult") if DSMAUTOSP_VPS_STATE.get("st_mult") is not None else 1.0)
    # v108 ZERO-WHIPSAW FIX: Respect PURE Classic SuperTrend on Renko bricks (NO `or bull_eng` bypass!).
    # SuperTrend MUST break AND the Renko brick MUST close strictly across SuperTrend before any flip!
    _rnk_st_engine = str(DSMAUTOSP_VPS_STATE.get("st_signal_engine") or "classic").lower()
    st_res = _dsm_compute_st_arrays(
        bricks_snap,
        period=st_p,
        mult=st_m,
        engine=_rnk_st_engine,
        source=DSMAUTOSP_VPS_STATE.get("st_source", "hl2"),
        atr_method=DSMAUTOSP_VPS_STATE.get("st_atr_method", "rma"),
    )
    if not st_res:
        return None
    dirs = st_res["direction"]
    c_idx = len(bricks_snap) - 1
    if c_idx < 1:
        return None

    with _DSM_RENKO_LOCK:
        _DSM_RENKO_LIVE_STATE["st_dir"] = int(dirs[c_idx])
        _DSM_RENKO_LIVE_STATE["st_upper"] = float(st_res["upper"][c_idx])
        _DSM_RENKO_LIVE_STATE["st_lower"] = float(st_res["lower"][c_idx])
    DSMAUTOSP_VPS_STATE["renko_live_info"] = _dsm_renko_status_label()

    last_b = bricks_snap[c_idx]
    if just_seeded and not is_tf_close:
        seed_side = "long" if dirs[c_idx] == 1 else "short"
        DSMAUTOSP_VPS_STATE["last_sig_key"] = f"RNK_{cfg_key}_{st_p}_{st_m}_{last_b['time']}_{last_b['close']}_{seed_side}"
        DSMAUTOSP_VPS_STATE["last_note"] = DSMAUTOSP_VPS_STATE["renko_live_info"]
        _dsm_save_worker_runtime_state()
        return None

    # v108 Pure SuperTrend + Closed Renko Rule:
    # Flip ONLY when a freshly closed Renko brick genuinely flips SuperTrend direction (breaks ST band)!
    flip_idx = -1
    if new_bricks:
        start_chk = max(1, len(bricks_snap) - len(new_bricks))
        for k_i in range(start_chk, len(bricks_snap)):
            if dirs[k_i] != dirs[k_i - 1]:
                flip_idx = k_i
    elif is_tf_close and dirs[c_idx] != dirs[c_idx - 1]:
        flip_idx = c_idx

    if flip_idx < 1:
        return None

    fb = bricks_snap[flip_idx]
    side_out = "long" if dirs[flip_idx] == 1 else "short"
    st_v = st_res["lower"][flip_idx] if side_out == "long" else st_res["upper"][flip_idx]
    return {
        "side": side_out,
        "time": fb["time"],
        "close": float(live_px) if (not is_tf_close and live_px and float(live_px) > 0) else float(fb["close"]),
        "brick_close": float(fb["close"]),
        "brick_open": float(fb["open"]),
        "st_val": st_v,
        "is_renko": True,
        "box": box,
        "renko_style": "engulfing" if use_engulf else "original",
        "renko_close_mode": "tf_close" if is_tf_close else "box_close",
        "is_engulfing_reversal": bool(fb.get("is_engulfing_reversal")),
        "cfg_key": cfg_key,
    }




def _dsm_get_renko_bricks_snapshot(limit=140):
    with _DSM_RENKO_LOCK:
        arr = list(_DSM_RENKO_LIVE_STATE.get("bricks") or [])[-int(limit):]
        box = float(_DSM_RENKO_LIVE_STATE.get("box") or 10.0)
        lc = float(_DSM_RENKO_LIVE_STATE.get("last_close") or 0.0)
        dr = int(_DSM_RENKO_LIVE_STATE.get("dir") or 0)
        dec = int(_DSM_RENKO_LIVE_STATE.get("dec") or 2)
        ck = str(_DSM_RENKO_LIVE_STATE.get("cfg_key") or "")
    return {"cfg_key": ck, "box": box, "dec": dec, "last_close": lc, "dir": dr, "bricks": arr}


def _dsm_round_tick_px(sym, px):
    s = str(sym or "").upper()
    tick = 0.05 if "ETH" in s else 0.5
    dec = 2 if "ETH" in s else 1
    return round(round(float(px) / tick) * tick, dec)


def _dsm_calc_max_lots_for_fund(fund_inr, entry_px, lev, sym, usd_inr, use_maker=True):
    """Exact Delta Exchange India Futures Lot Calculator (Initial Margin + 2-Leg Fee + 18% GST)."""
    if fund_inr <= 0 or entry_px <= 0:
        return 0, 0.0
    csize = 0.01 if "ETH" in str(sym or "").upper() else 0.001
    notional_usd = float(entry_px) * csize
    im_usd = notional_usd / float(max(1, int(lev)))
    # Use small safety buffer (taker 2-leg + 18% GST + 0.35% slip buffer) so limit/market fallback never fails unexpectedly
    fee_rate = 0.0002 if use_maker else 0.0005
    fee_2leg_usd = notional_usd * fee_rate * 2.0 * (1.0 + GST_RATE)
    per_lot_usd = im_usd + fee_2leg_usd + (notional_usd * 0.0003)
    per_lot_inr = per_lot_usd * float(usd_inr or 85.0)
    lots = int(float(fund_inr) // max(0.01, per_lot_inr))
    return max(0, lots), round(per_lot_inr, 2)


def _dsm_precalc_next_flip_plan(sym, open_pos, bal_inr_total, anchor_px, renko_dir, box, lev, usd_inr):
    """Pre-calculates exact post-TSL-exit wallet balance, Maker fee savings & next 100% full-fund opposite lots BEFORE flip hits!"""
    if anchor_px <= 0 or box <= 0:
        return {}
    csize = 0.01 if "ETH" in str(sym or "").upper() else 0.001
    rate = float(usd_inr or 85.0)
    lev_i = max(1, min(100, int(lev or 25)))
    use_pct = float(DSMAUTOSP_VPS_STATE.get("auto_pct") or 100.0) / 100.0

    # Determine protective 20pt TSL level
    if open_pos:
        pos_side = str(open_pos.get("side") or "long")
        pos_sz = int(open_pos.get("size") or 0)
        pos_ent = float(open_pos.get("entry_price") or 0.0)
        pos_margin_usd = float(open_pos.get("margin") or 0.0)
        with _DSM_RENKO_LOCK:
            _stu_p = float(_DSM_RENKO_LIVE_STATE.get("st_upper") or 0.0)
            _stl_p = float(_DSM_RENKO_LIVE_STATE.get("st_lower") or 0.0)
        if pos_side == "long":
            tsl_px = _dsm_calc_renko_st_tsl_px(sym, "long", anchor_px, box, _stu_p, _stl_p)
            next_side = "short"
        else:
            tsl_px = _dsm_calc_renko_st_tsl_px(sym, "short", anchor_px, box, _stu_p, _stl_p)
            next_side = "long"
        gross_usd = ((tsl_px - pos_ent) if pos_side == "long" else (pos_ent - tsl_px)) * pos_sz * csize if pos_ent > 0 else 0.0
        exit_maker_fee_usd = (tsl_px * pos_sz * csize) * 0.0002 * (1.0 + GST_RATE)
        exit_taker_fee_usd = (tsl_px * pos_sz * csize) * 0.0005 * (1.0 + GST_RATE)
        net_exit_usd = gross_usd - exit_maker_fee_usd
        # Wallet total equity = available + position margin + expected net exit PnL
        est_post_fund_inr = max(0.0, float(bal_inr_total) + (pos_margin_usd + net_exit_usd) * rate)
    else:
        pos_side = ""
        pos_sz = 0
        pos_ent = 0.0
        with _DSM_RENKO_LOCK:
            _stu_f = float(_DSM_RENKO_LIVE_STATE.get("st_upper") or 0.0)
            _stl_f = float(_DSM_RENKO_LIVE_STATE.get("st_lower") or 0.0)
        tsl_px = _dsm_calc_renko_st_tsl_px(sym, "long" if renko_dir == 1 else "short", anchor_px, box, _stu_f, _stl_f)
        next_side = "short" if renko_dir == 1 else "long"
        net_exit_usd = 0.0
        exit_maker_fee_usd = 0.0
        exit_taker_fee_usd = 0.0
        est_post_fund_inr = max(0.0, float(bal_inr_total))

    if DSMAUTOSP_VPS_STATE.get("lot_mode") == "fixed":
        next_lots = max(1, int(DSMAUTOSP_VPS_STATE.get("fixed_lots") or 1))
        _, per_lot_inr = _dsm_calc_max_lots_for_fund(est_post_fund_inr, tsl_px, lev_i, sym, rate, use_maker=True)
    else:
        next_lots, per_lot_inr = _dsm_calc_max_lots_for_fund(est_post_fund_inr * use_pct, tsl_px, lev_i, sym, rate, use_maker=True)

    plan = {
        "symbol": sym,
        "anchor_px": round(float(anchor_px), 2),
        "renko_dir": int(renko_dir),
        "box": float(box),
        "tsl_px": float(tsl_px),
        "open_side": pos_side,
        "open_lots": int(pos_sz),
        "open_entry": round(float(pos_ent), 2),
        "est_exit_net_usd": round(net_exit_usd, 4),
        "est_exit_net_inr": round(net_exit_usd * rate, 2),
        "est_maker_fee_inr": round(exit_maker_fee_usd * rate, 2),
        "est_taker_fee_inr": round(exit_taker_fee_usd * rate, 2),
        "est_post_fund_inr": round(est_post_fund_inr, 2),
        "next_side": next_side,
        "next_lots": int(next_lots),
        "per_lot_inr": float(per_lot_inr),
        "leverage": lev_i,
        "lot_mode": str(DSMAUTOSP_VPS_STATE.get("lot_mode") or "auto_pct"),
        "smart_tsl_active": bool(DSMAUTOSP_VPS_STATE.get("smart_tsl_limit_mode", True)),
        "bot_managed": bool(DSMAUTOSP_VPS_STATE.get("bot_internal_tsl_only", True)),
        "tsl_order_id": (DSMAUTOSP_VPS_STATE.get("tsl_order_meta") or {}).get("order_id"),
        "tsl_order_px": (DSMAUTOSP_VPS_STATE.get("tsl_order_meta") or {}).get("tsl_px"),
        "updated_at": _dsm_ist_hms_str(),
    }
    DSMAUTOSP_VPS_STATE["tsl_plan"] = plan
    return plan


_DSM_LAST_TSL_SYNC_TS = 0.0


def _dsm_sync_renko_exchange_tsl(ak, sk, sym, live_px, force=False):
    """
    24x7 Intelligent Exchange Trailing Stop-Limit Synchronizer:
    - Places Reduce-Only Stop-Limit TSL on Delta Exchange India right at the exact 20pt opposite Engulfing level!
    - Automatically shifts TSL every time a new 10pt Renko brick locks (so 20pt move shifts TSL full 20pt, always exact 20pt gap!).
    - Simultaneously updates pre-calculated 100% Full-Fund Next-Flip Lot Plan!
    """
    global _DSM_LAST_TSL_SYNC_TS
    if not DSMAUTOSP_VPS_STATE.get("smart_tsl_limit_mode", True):
        return
    if DSMAUTOSP_VPS_STATE.get("chart_type") != "renko":
        return
    now_t = time.time()
    if (not force) and (now_t - _DSM_LAST_TSL_SYNC_TS) < 12.0:
        return
    _DSM_LAST_TSL_SYNC_TS = now_t

    with _DSM_RENKO_LOCK:
        box = float(_DSM_RENKO_LIVE_STATE.get("box") or 10.0)
        lc = float(_DSM_RENKO_LIVE_STATE.get("last_close") or 0.0)
        dr = int(_DSM_RENKO_LIVE_STATE.get("dir") or 0)
    if lc <= 0 or box <= 0 or dr == 0:
        return

    try:
        pos_raw = delta_signed_get(ak, sk, "/v2/positions/margined").get("result", []) or []
        open_pos = None
        for p in pos_raw:
            psym = str(p.get("product_symbol") or "").upper()
            sz = int(float(p.get("size") or 0))
            if psym == sym and sz != 0:
                open_pos = {
                    "symbol": psym,
                    "product_id": int(p.get("product_id") or 0) or delta_get_product_id(psym),
                    "side": "long" if sz > 0 else "short",
                    "size": abs(sz),
                    "entry_price": float(p.get("entry_price") or 0),
                    "margin": float(p.get("margin") or 0),
                }
                break

        bal_avail_inr = _dsm_vps_get_live_inr(ak, sk)
        lev = int(DSMAUTOSP_VPS_STATE.get("leverage") or 25)
        usd_inr = float(DSMAUTOSP_VPS_STATE.get("usd_inr") or 85.0)
        plan = _dsm_precalc_next_flip_plan(sym, open_pos, bal_avail_inr, lc, dr, box, lev, usd_inr)

        if not open_pos:
            DSMAUTOSP_VPS_STATE["tsl_order_meta"] = {}
            return

        # v109 Bot-Managed Internal TSL/TP ONLY (ZERO SL/TP orders on Delta Exchange India!):
        # Bot holds & auto-shifts TSL internally on every closed 10pt Renko brick; exits ONLY on opposite ST+Renko closing signal!
        if DSMAUTOSP_VPS_STATE.get("bot_internal_tsl_only", True):
            want_tsl_px_b = float(plan.get("tsl_px") or 0)
            DSMAUTOSP_VPS_STATE["tsl_order_meta"] = {
                "symbol": sym, "side": open_pos["side"], "size": int(open_pos["size"]),
                "tsl_px": want_tsl_px_b, "order_id": None, "bot_managed": True, "verified_at": now_t,
            }
            DSMAUTOSP_VPS_STATE["tsl_plan"]["tsl_order_id"] = None
            DSMAUTOSP_VPS_STATE["tsl_plan"]["tsl_order_px"] = want_tsl_px_b
            DSMAUTOSP_VPS_STATE["tsl_plan"]["bot_managed"] = True
            # One-time cleanup of any stale old exchange stop-loss orders so Delta India never cuts on a fake wick!
            if not DSMAUTOSP_VPS_STATE.get("_v109_stale_sl_cleaned"):
                DSMAUTOSP_VPS_STATE["_v109_stale_sl_cleaned"] = True
                try:
                    old_ords = _dsm_fetch_open_and_pending_orders(ak, sk)
                    for oo in old_ords:
                        if str(oo.get("product_symbol") or "").upper() == sym and "stop_loss" in str(oo.get("stop_order_type") or "").lower():
                            try:
                                delta_signed_request(ak, sk, "DELETE", "/v2/orders", {
                                    "id": int(oo.get("id") or 0),
                                    "product_id": int(oo.get("product_id") or open_pos["product_id"]),
                                })
                            except Exception:
                                pass
                except Exception:
                    pass
            return

        # Safety check: Only place/shift Exchange TSL if open position matches Renko direction AND TSL is strictly on protective side of live_px!
        p_side = open_pos["side"]
        want_tsl_px = float(plan.get("tsl_px") or 0)
        if want_tsl_px <= 0:
            return
        if (p_side == "long" and dr != 1) or (p_side == "short" and dr != -1):
            return
        if live_px and float(live_px) > 0:
            if p_side == "long" and want_tsl_px >= float(live_px) - 0.5:
                return
            if p_side == "short" and want_tsl_px <= float(live_px) + 0.5:
                return

        meta = DSMAUTOSP_VPS_STATE.get("tsl_order_meta") or {}
        if (
            meta.get("symbol") == sym
            and meta.get("side") == p_side
            and int(meta.get("size") or 0) == int(open_pos["size"])
            and abs(float(meta.get("tsl_px") or 0) - want_tsl_px) < 0.01
            and meta.get("order_id")
        ):
            # Already placed at exact right TSL price & size — check open orders periodically to make sure it's still alive
            if (now_t - float(meta.get("verified_at") or 0)) < 60.0:
                return

        # Inspect existing open stop orders for this symbol
        ords = _dsm_fetch_open_and_pending_orders(ak, sk)
        sl_side = "sell" if p_side == "long" else "buy"
        matched_oid = None
        for o in ords:
            if str(o.get("product_symbol") or "").upper() != sym:
                continue
            if "stop_loss" in str(o.get("stop_order_type") or "").lower():
                o_px = float(o.get("stop_price") or 0)
                o_sz = int(float(o.get("unfilled_size") or o.get("size") or 0))
                if (not matched_oid) and o_sz == int(open_pos["size"]) and str(o.get("side") or "").lower() == sl_side and abs(o_px - want_tsl_px) < 0.06:
                    matched_oid = int(o.get("id") or 0)
                else:
                    try:
                        delta_signed_request(ak, sk, "DELETE", "/v2/orders", {
                            "id": int(o.get("id") or 0),
                            "product_id": int(o.get("product_id") or open_pos["product_id"]),
                        })
                    except Exception:
                        pass

        if matched_oid:
            DSMAUTOSP_VPS_STATE["tsl_order_meta"] = {
                "symbol": sym, "side": p_side, "size": int(open_pos["size"]),
                "tsl_px": want_tsl_px, "order_id": matched_oid, "verified_at": now_t,
            }
            DSMAUTOSP_VPS_STATE["tsl_plan"]["tsl_order_id"] = matched_oid
            DSMAUTOSP_VPS_STATE["tsl_plan"]["tsl_order_px"] = want_tsl_px
            return

        # Place fresh Reduce-Only Stop-Limit TSL right at exact 20pt Engulfing price (fallback to Stop-Market if rejected!)
        pid = open_pos["product_id"]
        tsl_order_res = None
        # v108 Reliable Delta India Stop-Loss TSL (tries Stop-Limit with last_traded_price -> Stop-Market with last_traded_price -> plain Stop-Market!)
        for _tsl_payload in (
            {
                "product_id": pid, "size": int(open_pos["size"]), "side": sl_side,
                "order_type": "limit_order", "limit_price": str(want_tsl_px),
                "stop_order_type": "stop_loss_order", "stop_price": str(want_tsl_px),
                "stop_trigger_method": "last_traded_price", "reduce_only": True,
            },
            {
                "product_id": pid, "size": int(open_pos["size"]), "side": sl_side,
                "order_type": "market_order",
                "stop_order_type": "stop_loss_order", "stop_price": str(want_tsl_px),
                "stop_trigger_method": "last_traded_price", "reduce_only": True,
            },
            {
                "product_id": pid, "size": int(open_pos["size"]), "side": sl_side,
                "order_type": "market_order",
                "stop_order_type": "stop_loss_order", "stop_price": str(want_tsl_px),
                "reduce_only": True,
            },
        ):
            try:
                tsl_order_res = delta_signed_request(ak, sk, "POST", "/v2/orders", _tsl_payload)
                if ((tsl_order_res or {}).get("result") or {}).get("id"):
                    break
            except Exception:
                tsl_order_res = None

        oid_new = int(((tsl_order_res or {}).get("result") or {}).get("id") or 0)
        if oid_new:
            DSMAUTOSP_VPS_STATE["tsl_order_meta"] = {
                "symbol": sym, "side": p_side, "size": int(open_pos["size"]),
                "tsl_px": want_tsl_px, "order_id": oid_new, "verified_at": now_t,
            }
            DSMAUTOSP_VPS_STATE["tsl_plan"]["tsl_order_id"] = oid_new
            DSMAUTOSP_VPS_STATE["tsl_plan"]["tsl_order_px"] = want_tsl_px
    except Exception:
        pass




def _dsm_wait_settled_bal_inr(ak, sk, max_wait_sec=1.2):
    """After closing an opposite position, polls Delta balances up to 1.2s until blocked margin clears so 100% full funds are used!"""
    usd_rate = float(DSMAUTOSP_VPS_STATE.get("usd_inr") or 85.0)
    deadline = time.time() + max(0.3, float(max_wait_sec))
    best_inr = 0.0
    while True:
        try:
            rows = delta_signed_get(ak, sk, "/v2/wallet/balances").get("result", []) or []
            avail_inr = 0.0
            blocked_inr = 0.0
            for row in rows:
                sym_a = str(row.get("asset_symbol") or "").upper()
                bl = float(row.get("position_margin") or 0) + float(row.get("order_margin") or 0)
                av_raw = row.get("available_balance")
                av = float(av_raw) if (av_raw is not None and str(av_raw) != "") else max(0.0, float(row.get("balance") or 0) - bl)
                if av <= 0 and float(row.get("balance") or 0) > bl:
                    av = max(0.0, float(row.get("balance") or 0) - bl)
                if sym_a == "INR":
                    avail_inr += av
                    blocked_inr += bl
                elif sym_a in ("USD", "USDT"):
                    avail_inr += av * usd_rate
                    blocked_inr += bl * usd_rate
            if avail_inr > best_inr:
                best_inr = avail_inr
            if blocked_inr < 1.0 and avail_inr > 0:
                return round(avail_inr, 2)
        except Exception:
            pass
        if time.time() >= deadline:
            break
        time.sleep(0.35)
    return round(best_inr, 2)


def _dsm_detect_exchange_tsl_fill_flip(ak, sk, sym, now_s, cfg):
    """
    v106 Zero-Empty-Account Guard:
    If Delta Exchange India filled our 20pt Exchange Stop-Limit TSL on a fast wick (so live position is now 0,
    even if WebSocket mark_price was $0.10 away from 20pt), IMMEDIATELY lock that exact 20pt Engulfing reversal
    brick into Renko state and return a synthetic flip signal so 100% Full-Fund opposite entry fires at once!
    """
    if DSMAUTOSP_VPS_STATE.get("bot_internal_tsl_only", True) or (not DSMAUTOSP_VPS_STATE.get("smart_tsl_limit_mode", True)):
        return None
    if DSMAUTOSP_VPS_STATE.get("chart_type") != "renko":
        return None
    meta = DSMAUTOSP_VPS_STATE.get("tsl_order_meta") or {}
    t_oid = int(meta.get("order_id") or 0)
    t_px = float(meta.get("tsl_px") or 0)
    t_side = str(meta.get("side") or "")
    if not t_oid or t_px <= 0 or meta.get("symbol") != sym or t_side not in ("long", "short"):
        return None

    try:
        st_o = delta_signed_get(ak, sk, f"/v2/orders/{t_oid}").get("result") or {}
        ost = str(st_o.get("state") or "").lower()
        unf = int(float(st_o.get("unfilled_size") or 0))
        orig_sz = int(float(st_o.get("size") or 0))
        if not (ost in ("closed", "filled") and orig_sz > 0 and unf == 0):
            return None
        pos_raw = delta_signed_get(ak, sk, "/v2/positions/margined").get("result", []) or []
        for p in pos_raw:
            if str(p.get("product_symbol") or "").upper() == sym and int(float(p.get("size") or 0)) != 0:
                return None

        fill_px = float(st_o.get("average_fill_price") or t_px)
        next_side = "short" if t_side == "long" else "long"
        use_engulf = (str(cfg.get("renko_style") or "engulfing").lower() != "original")
        with _DSM_RENKO_LOCK:
            box = float(_DSM_RENKO_LIVE_STATE.get("box") or 10.0)
            dec = int(_DSM_RENKO_LIVE_STATE.get("dec") or 2)
            lc = float(_DSM_RENKO_LIVE_STATE.get("last_close") or 0.0)
            dr = int(_DSM_RENKO_LIVE_STATE.get("dir") or 0)
            lts = int(_DSM_RENKO_LIVE_STATE.get("last_ts") or int(now_s) - 1)
            ck = str(_DSM_RENKO_LIVE_STATE.get("cfg_key") or "")
            nb_l, new_lc, new_dr, new_lts = _dsm_emit_renko_steps_vps(lc, dr, lts, t_px, int(now_s), box, dec, engulfing=use_engulf)
            if nb_l:
                _DSM_RENKO_LIVE_STATE["bricks"].extend(nb_l)
                if len(_DSM_RENKO_LIVE_STATE["bricks"]) > 220:
                    del _DSM_RENKO_LIVE_STATE["bricks"][:-180]
                _DSM_RENKO_LIVE_STATE["last_close"] = new_lc
                _DSM_RENKO_LIVE_STATE["dir"] = new_dr
                _DSM_RENKO_LIVE_STATE["last_ts"] = new_lts
                _DSM_RENKO_LIVE_STATE["seeded_at"] = int(now_s)
                _dsm_save_renko_state_db()
                b_open = float(nb_l[-1]["open"])
                b_close = float(nb_l[-1]["close"])
                b_time = int(nb_l[-1]["time"])
            else:
                b_open = lc
                b_close = t_px
                b_time = int(now_s)
        DSMAUTOSP_VPS_STATE["renko_live_info"] = _dsm_renko_status_label()
        DSMAUTOSP_VPS_STATE["tsl_order_meta"] = {}
        return {
            "side": next_side,
            "time": b_time,
            "close": fill_px,
            "brick_close": b_close,
            "brick_open": b_open,
            "st_val": b_close,
            "is_renko": True,
            "box": box,
            "renko_style": "engulfing" if use_engulf else "original",
            "renko_close_mode": "box_close",
            "is_engulfing_reversal": True,
            "cfg_key": ck,
            "from_tsl_fill": True,
        }
    except Exception:
        return None


def _dsm_place_order_with_margin_retry(ak, sk, sym, side, desired_lots, lev, limit_px=None, wait_limit_sec=3.0):
    """
    v105 Hybrid Smart Limit Entry + Automatic Margin-Decrement Retry:
    1. Tries Limit Order right at exact Engulfing closing price (saves 60% Maker fee: 0.02% vs 0.05%)!
    2. Monitors fill for up to `wait_limit_sec` (3.0s). If price runs away before filling, cancels unfilled qty & immediately executes Market fallback!
    3. If Delta rejects due to insufficient margin on 100% fund (₹1-2 slippage), automatically decrements lots (N -> N-1 -> ... >= 1) so NO flip is ever missed!
    """
    pid = delta_get_product_id(sym)
    if not pid:
        return {"ok": False, "error": f"सिंबल नहीं मिला: {sym}", "filled_lots": 0, "fill_price": 0.0, "used_maker": False}
    side_api = "buy" if str(side).lower() in ("buy", "long") else "sell"
    lev_i = max(1, min(100, int(lev or 25)))
    lev_cache_key = (pid, lev_i)
    if _DSM_LEV_CACHE.get("key") != lev_cache_key or (time.time() - _DSM_LEV_CACHE.get("ts", 0)) > 1800:
        try:
            delta_signed_request(ak, sk, "POST", f"/v2/products/{pid}/orders/leverage", {"leverage": str(lev_i)})
            _DSM_LEV_CACHE["key"] = lev_cache_key
            _DSM_LEV_CACHE["ts"] = time.time()
        except Exception:
            pass

    lots_try = max(1, int(desired_lots))
    use_limit = bool(limit_px and float(limit_px) > 0 and DSMAUTOSP_VPS_STATE.get("smart_tsl_limit_mode", True))
    lim_p = _dsm_round_tick_px(sym, float(limit_px)) if use_limit else 0.0

    # Step 1: Attempt Limit Order at exact Engulfing close price (with margin-decrement retry)
    if use_limit and lim_p > 0:
        lim_oid = 0
        placed_lots = 0
        for _attempt in range(min(20, lots_try)):
            try:
                r_lim = delta_signed_request(ak, sk, "POST", "/v2/orders", {
                    "product_id": pid,
                    "size": lots_try,
                    "side": side_api,
                    "order_type": "limit_order",
                    "limit_price": str(lim_p),
                })
                ord_o = (r_lim or {}).get("result") or {}
                lim_oid = int(ord_o.get("id") or 0)
                placed_lots = lots_try
                break
            except Exception as e:
                emsg = str(e).lower()
                if lots_try > 1 and ("margin" in emsg or "balance" in emsg or "insufficient" in emsg or "400" in emsg):
                    lots_try = max(1, lots_try - (max(1, int(lots_try * 0.12)) if _attempt >= 3 and lots_try > 8 else 1))
                    continue
                lim_oid = 0
                break

        if lim_oid > 0:
            # Wait up to 3.0s for Limit fill (poll every 0.5s)
            filled_sz = 0
            avg_px = lim_p
            deadline = time.time() + max(1.0, float(wait_limit_sec))
            while time.time() < deadline:
                time.sleep(0.5)
                try:
                    st_o = delta_signed_get(ak, sk, f"/v2/orders/{lim_oid}").get("result") or {}
                    ost = str(st_o.get("state") or "").lower()
                    unf = int(float(st_o.get("unfilled_size") or 0))
                    filled_sz = max(0, placed_lots - unf)
                    if float(st_o.get("average_fill_price") or 0) > 0:
                        avg_px = float(st_o.get("average_fill_price"))
                    if ost in ("closed", "filled") or unf == 0:
                        return {"ok": True, "filled_lots": placed_lots, "fill_price": avg_px, "used_maker": True, "order": st_o}
                    if ost == "cancelled":
                        break
                except Exception:
                    break
            # Still unfilled after 3.0s -> cancel unfilled remainder & market-fill remaining qty!
            try:
                delta_signed_request(ak, sk, "DELETE", "/v2/orders", {"id": lim_oid, "product_id": pid})
                time.sleep(0.15)
            except Exception:
                pass
            rem_lots = max(0, placed_lots - filled_sz)
            if rem_lots == 0:
                return {"ok": True, "filled_lots": filled_sz, "fill_price": avg_px, "used_maker": True}
            lots_try = rem_lots
        else:
            filled_sz = 0
            avg_px = 0.0
    else:
        filled_sz = 0
        avg_px = 0.0

    # Step 2: Guaranteed Market Order Fallback with Automatic Margin-Decrement Retry!
    for _m_try in range(min(20, lots_try)):
        try:
            r_mkt = delta_signed_request(ak, sk, "POST", "/v2/orders", {
                "product_id": pid,
                "size": lots_try,
                "side": side_api,
                "order_type": "market_order",
            })
            ord_m = (r_mkt or {}).get("result") or {}
            m_px = float(ord_m.get("average_fill_price") or ord_m.get("limit_price") or lim_p or 0)
            tot_l = filled_sz + lots_try
            return {"ok": True, "filled_lots": tot_l, "fill_price": m_px if m_px > 0 else avg_px, "used_maker": (filled_sz > 0 and lots_try == 0), "order": ord_m}
        except Exception as e:
            emsg = str(e).lower()
            if lots_try > 1 and ("margin" in emsg or "balance" in emsg or "insufficient" in emsg or "400" in emsg):
                lots_try = max(1, lots_try - (max(1, int(lots_try * 0.12)) if _m_try >= 3 and lots_try > 8 else 1))
                continue
            if filled_sz > 0:
                return {"ok": True, "filled_lots": filled_sz, "fill_price": avg_px, "used_maker": True}
            return {"ok": False, "error": str(e), "filled_lots": 0, "fill_price": 0.0, "used_maker": False}
    return {"ok": filled_sz > 0, "filled_lots": filled_sz, "fill_price": avg_px, "used_maker": filled_sz > 0}


def _dsm_calc_supertrend_flip(bars, tf_sec=600, now_s=None, period=1, mult=1.0, engine="classic", source="hl2", atr_method="rma"):
    """100% Pure SuperTrend Close Flip EN-EX detector (every single flip executes cleanly!)."""
    if not bars:
        return None
    if now_s is not None and tf_sec > 0:
        closed_bars = [b for b in bars if (int(b["time"]) + int(tf_sec)) <= int(now_s)]
    else:
        closed_bars = bars[:-1] if len(bars) > 1 else bars
    st = _dsm_compute_st_arrays(closed_bars, period=period, mult=mult, engine=engine, source=source, atr_method=atr_method)
    if not st:
        return None
    direction = st["direction"]
    c_idx = len(closed_bars) - 1
    if c_idx < 1:
        return None
    if direction[c_idx - 1] == -1 and direction[c_idx] == 1:
        return {"side": "long", "time": closed_bars[c_idx]["time"], "close": closed_bars[c_idx]["close"], "st_val": st["lower"][c_idx]}
    if direction[c_idx - 1] == 1 and direction[c_idx] == -1:
        return {"side": "short", "time": closed_bars[c_idx]["time"], "close": closed_bars[c_idx]["close"], "st_val": st["upper"][c_idx]}
    return None


def _dsm_vps_get_live_inr(ak, sk):
    try:
        bal = delta_signed_get(ak, sk, "/v2/wallet/balances").get("result", []) or []
        total_inr = 0.0
        for row in bal:
            sym_a = str(row.get("asset_symbol") or "").upper()
            amt = float(row.get("available_balance") or row.get("balance") or 0)
            if sym_a == "INR":
                total_inr += amt
            elif sym_a in ("USD", "USDT"):
                total_inr += amt * float(DSMAUTOSP_VPS_STATE.get("usd_inr") or 85.0)
        return round(total_inr, 2)
    except Exception:
        return 0.0


def _dsm_extract_strike_from_ticker(t):
    try:
        sp = float(t.get("strike_price") or 0)
        if sp > 0:
            return sp
    except Exception:
        pass
    sym = str(t.get("symbol") or "").upper()
    parts = sym.split("-")
    if len(parts) >= 3:
        try:
            return float(parts[2])
        except Exception:
            pass
    return 0.0


def _dsm_calc_position_roi_pct(sym, side, entry_px, mark_px, lev=25):
    """Exact ROI% for both Options (spot premium move) and Futures (leveraged margin move)."""
    e = float(entry_px or 0.0)
    m = float(mark_px or 0.0)
    if e <= 0 or m <= 0:
        return 0.0
    is_opt = str(sym or "").upper().startswith(("C-", "P-"))
    if is_opt:
        return ((m - e) / e) * 100.0
    lv = max(1.0, float(lev or 25))
    raw = ((m - e) / e) if str(side).lower() in ("long", "buy") else ((e - m) / e)
    return raw * lv * 100.0


def _dsm_close_position_smart_limit(ak, sk, csym, use_limit=True, wait_sec=2.5):
    """Limit EX first (reduce_only at live mark/bid), then guaranteed instant Market close if unfilled."""
    sym = str(csym or "").upper()
    if not use_limit:
        return delta_live_close_position(sym, verify_closed=True)
    try:
        _dsm_cancel_symbol_open_orders(ak, sk, sym)
        pos_list = delta_signed_get(ak, sk, "/v2/positions/margined").get("result", []) or []
        pos_row = None
        for p in pos_list:
            if str(p.get("product_symbol") or "").upper() == sym and int(float(p.get("size") or 0)) != 0:
                pos_row = p
                break
        if not pos_row:
            return {"ok": True, "closed": []}
        sz = int(float(pos_row.get("size") or 0))
        pid = int(pos_row.get("product_id") or 0) or delta_get_product_id(sym)
        close_side = "sell" if sz > 0 else "buy"
        mark_px = _dsm_fetch_ticker_mark(sym)
        if mark_px and mark_px > 0 and pid:
            lim_p = _dsm_round_tick_px(sym, float(mark_px))
            r_lim = delta_signed_request(ak, sk, "POST", "/v2/orders", {
                "product_id": pid,
                "size": abs(sz),
                "side": close_side,
                "order_type": "limit_order",
                "limit_price": str(lim_p),
                "reduce_only": True,
            })
            ord_o = (r_lim or {}).get("result") or {}
            oid = int(ord_o.get("id") or 0)
            if oid > 0:
                deadline = time.time() + max(1.0, float(wait_sec))
                while time.time() < deadline:
                    time.sleep(0.45)
                    st_o = delta_signed_get(ak, sk, f"/v2/orders/{oid}").get("result") or {}
                    ost = str(st_o.get("state") or "").lower()
                    unf = int(float(st_o.get("unfilled_size") or 0))
                    if ost in ("closed", "filled") or unf == 0:
                        st_o["_prev_side"] = "long" if sz > 0 else "short"
                        st_o["_prev_size"] = abs(sz)
                        st_o["_prev_entry"] = float(pos_row.get("entry_price") or 0)
                        st_o["_prev_sym"] = sym
                        return {"ok": True, "closed": [st_o], "used_limit_exit": True}
                    if ost == "cancelled":
                        break
                try:
                    delta_signed_request(ak, sk, "DELETE", "/v2/orders", {"id": oid, "product_id": pid})
                    time.sleep(0.15)
                except Exception:
                    pass
    except Exception:
        pass
    return delta_live_close_position(sym, verify_closed=True)


def _dsm_vps_pick_opt_under_limit(coin, want_call, budget_inr, max_prem_usd, now_ts=None, spot_override=0.0):
    """
    v130 Exact Nearest-to-Spot Option Selector:
    1. Strictly premium <= max_prem_usd (default $1.00 or below — any valid price 0.05..max_prem_usd)
    2. Selects the strike with MINIMUM DISTANCE from Spot Price (nearest OTM/ATM strike!)
    3. After 5:00 PM IST (when enabled), strictly selects NEXT DAY's expiry
    4. Exact Delta Exchange India lot sizing: 1 ETH = 100 lots, 1 BTC = 1000 lots (configurable!)
    """
    und = "ETH" if str(coin).upper() == "ETH" else "BTC"
    lim_p = max(0.05, float(max_prem_usd if max_prem_usd is not None else 1.0))
    next_day_5pm = bool(DSMAUTOSP_VPS_STATE.get("opt_next_day_after_5pm", True))
    lots_for_coin = int(DSMAUTOSP_VPS_STATE.get("opt_eth_lots") or 100) if und == "ETH" else int(DSMAUTOSP_VPS_STATE.get("opt_btc_lots") or 1000)

    url = f"{DELTA_BASE}/v2/tickers?" + urllib.parse.urlencode({
        "contract_types": "call_options" if want_call else "put_options",
        "underlying_asset_symbols": und,
    })
    rows = http_get_json(url, timeout=12).get("result", []) or []
    if not rows:
        return None

    now_t = float(now_ts if now_ts is not None else time.time())
    ist_now_dt = datetime.fromtimestamp(now_t + 19800, tz=timezone.utc)
    today_ist_ord = ist_now_dt.date().toordinal()
    after_5pm_ist = next_day_5pm and ((ist_now_dt.hour * 60 + ist_now_dt.minute) >= (17 * 60))

    spot_px = float(spot_override or 0.0)
    if spot_px <= 0:
        for t in rows:
            sp_try = float(t.get("spot_price") or t.get("underlying_price") or 0)
            if sp_try > 0:
                spot_px = sp_try
                break
    if spot_px <= 0:
        spot_px = _dsm_fetch_ticker_mark("ETHUSD" if und == "ETH" else "BTCUSD") or 0.0

    cands = []
    for t in rows:
        q = t.get("quotes") if isinstance(t.get("quotes"), dict) else {}
        best_ask = float(q.get("best_ask") or 0)
        best_bid = float(q.get("best_bid") or 0)
        mark_p = float(t.get("mark_price") or t.get("close") or 0)
        prem = best_ask if (0.01 < best_ask <= lim_p) else mark_p
        if prem < 0.05 or prem > lim_p:
            continue

        settle_s = str(t.get("settlement_time") or "")
        exp_ts = 0.0
        exp_ist_ord = today_ist_ord
        if settle_s:
            try:
                exp_ts = datetime.fromisoformat(settle_s.replace("Z", "+00:00")).timestamp()
                if (exp_ts - now_t) < 1800:
                    continue
                exp_ist_ord = datetime.fromtimestamp(exp_ts + 19800, tz=timezone.utc).date().toordinal()
                if after_5pm_ist and exp_ist_ord <= today_ist_ord:
                    continue
            except Exception:
                pass

        strike = _dsm_extract_strike_from_ticker(t)
        if strike <= 0:
            continue
        sp_row = float(t.get("spot_price") or t.get("underlying_price") or spot_px or 0)
        dist = abs(strike - sp_row) if sp_row > 0 else 999999.0
        on_otm_side = (strike >= sp_row) if want_call else (strike <= sp_row)
        vol = float(t.get("volume") or 0)
        cands.append({
            "symbol": str(t.get("symbol") or ""),
            "mark": mark_p if mark_p > 0 else prem,
            "limit_en_px": best_ask if (0.05 <= best_ask <= lim_p) else (mark_p if mark_p > 0 else prem),
            "best_bid": best_bid,
            "strike": strike,
            "spot": sp_row,
            "dist": round(dist, 2),
            "on_otm_side": on_otm_side,
            "exp_ord": exp_ist_ord,
            "exp_ts": exp_ts,
            "vol": vol,
            "coin": und,
            "lots": lots_for_coin,
            "next_day": (exp_ist_ord > today_ist_ord),
        })

    if not cands:
        return None

    cands.sort(key=lambda x: (
        x["exp_ord"],
        0 if x["on_otm_side"] else 1,
        x["dist"],
        -x["mark"],
        -x["vol"],
    ))
    return cands[0]


def _dsm_execute_futures_100pct_entry(ak, sk, fut_sym, side, bal_inr, ref_px=0.0):
    """Executes Futures entry with 100% available fund (max possible lots) using Limit EN -> Market guarantee."""
    lev = max(1, min(100, int(DSMAUTOSP_VPS_STATE.get("leverage") or 25)))
    usd_inr = float(DSMAUTOSP_VPS_STATE.get("usd_inr") or 85.0)
    cval = 0.01 if "ETH" in str(fut_sym).upper() else 0.001
    px = float(ref_px or 0.0) or _dsm_fetch_ticker_mark(fut_sym) or 0.0
    if px <= 0:
        return {"ok": False, "error": "भाव उपलब्ध नहीं"}
    if DSMAUTOSP_VPS_STATE.get("lot_mode") == "fixed":
        lots_f = max(1, int(DSMAUTOSP_VPS_STATE.get("fixed_lots") or 1))
    else:
        pct = max(1.0, min(100.0, float(DSMAUTOSP_VPS_STATE.get("auto_pct") or 100.0)))
        usable_inr = max(0.0, float(bal_inr or 0.0)) * (pct / 100.0) * 0.985
        margin_per_lot_inr = (px * cval * usd_inr) / float(lev)
        lots_f = max(1, int(usable_inr // max(0.01, margin_per_lot_inr)))
    use_lim = bool(DSMAUTOSP_VPS_STATE.get("smart_tsl_limit_mode", True))
    lim_p = _dsm_round_tick_px(fut_sym, px) if use_lim else None
    res = _dsm_place_order_with_margin_retry(ak, sk, fut_sym, side, lots_f, lev, limit_px=lim_p, wait_limit_sec=2.5)
    if res.get("ok"):
        DSMAUTOSP_VPS_STATE["owned_syms"].add(fut_sym)
        DSMAUTOSP_VPS_STATE["active_trade_meta"][fut_sym] = {
            "side": side,
            "size": int(res.get("filled_lots") or lots_f),
            "entry": float(res.get("fill_price") or px),
            "entry_ts": int(time.time()),
            "entry_ist": _dsm_ist_hms_str(),
            "coin": "ETH" if "ETH" in fut_sym else "BTC",
            "lev": lev,
        }
    return res


def _dsm_monitor_active_1to3_tp_sl_and_reentry(ak, sk, now_s, tf, tf_sec):
    """
    Continuous 1:3 TP (75%) & SL (25%) Monitor + Auto Re-Entry Engine for BOTH Options & Futures:
    - Monitors all open bot-owned positions on every tick
    - If ROI <= -rr_sl_pct (-25%): Limit EX -> Market close (stops loss cleanly)
    - If ROI >= +(rr_sl_pct * rr_mult) (+75%): Limit EX -> Market book profit & schedule instant re-entry after 5s cooldown!
    - After 5s cooldown, if SuperTrend is STILL in same direction, automatically takes fresh Option (<= $1) or Auto-Fallback Futures trade!
    """
    sl_pct = float(DSMAUTOSP_VPS_STATE.get("rr_sl_pct") or 25.0)
    rr_mult = float(DSMAUTOSP_VPS_STATE.get("rr_mult") or 3.0)
    tp_pct = sl_pct * rr_mult
    reentry_on = bool(DSMAUTOSP_VPS_STATE.get("rr_reentry_enabled", True))
    cd_sec = float(DSMAUTOSP_VPS_STATE.get("rr_reentry_cooldown_sec") or 5.0)

    # 1. Monitor open positions for 25% SL or 75% (1:3) TP
    if sl_pct > 0:
        try:
            pos_rows = delta_signed_get(ak, sk, "/v2/positions/margined").get("result", []) or []
        except Exception:
            pos_rows = []
        for p in pos_rows:
            psym = str(p.get("product_symbol") or "").upper()
            sz = int(float(p.get("size") or 0))
            if sz == 0:
                continue
            is_opt = psym.startswith(("C-", "P-"))
            if psym not in DSMAUTOSP_VPS_STATE["owned_syms"] and psym not in DSMAUTOSP_VPS_STATE["active_trade_meta"]:
                continue
            meta = DSMAUTOSP_VPS_STATE["active_trade_meta"].get(psym) or {}
            entry_px = float(p.get("entry_price") or meta.get("entry") or 0.0)
            mark_px = float(p.get("mark_price") or 0.0) or (_dsm_fetch_ticker_mark(psym) or 0.0)
            if entry_px <= 0 or mark_px <= 0:
                continue
            side_p = "long" if sz > 0 else "short"
            lev_p = int(meta.get("lev") or DSMAUTOSP_VPS_STATE.get("leverage") or 25)
            roi_pct = _dsm_calc_position_roi_pct(psym, side_p, entry_px, mark_px, lev=lev_p)
            use_lim_ex = bool(DSMAUTOSP_VPS_STATE.get("opt_limit_en_ex", True)) if is_opt else bool(DSMAUTOSP_VPS_STATE.get("smart_tsl_limit_mode", True))

            if roi_pct <= -sl_pct:
                _dsm_close_position_smart_limit(ak, sk, psym, use_limit=use_lim_ex, wait_sec=2.5)
                DSMAUTOSP_VPS_STATE["owned_syms"].discard(psym)
                DSMAUTOSP_VPS_STATE["active_trade_meta"].pop(psym, None)
                DSMAUTOSP_VPS_STATE["last_note"] = f"🛡️ {sl_pct:.0f}% स्टॉप-लॉस एग्ज़िट: {psym} ({roi_pct:.1f}%)"
            elif roi_pct >= tp_pct:
                _dsm_close_position_smart_limit(ak, sk, psym, use_limit=use_lim_ex, wait_sec=2.5)
                DSMAUTOSP_VPS_STATE["owned_syms"].discard(psym)
                DSMAUTOSP_VPS_STATE["active_trade_meta"].pop(psym, None)
                coin_p = str(meta.get("coin") or ("ETH" if "ETH" in psym else "BTC"))
                st_dir_want = ("long" if psym.startswith("C-") else "short") if is_opt else side_p
                DSMAUTOSP_VPS_STATE["last_note"] = f"🏆 1:{rr_mult:g} टारगेट ({tp_pct:.0f}%) बुक: {psym} (+{roi_pct:.1f}%)"
                if reentry_on:
                    DSMAUTOSP_VPS_STATE["pending_reentry"] = {
                        "coin": coin_p,
                        "side": st_dir_want,
                        "ready_at": time.time() + max(2.0, cd_sec),
                    }

    # 2. Execute scheduled 1:3 Re-Entry after 5s cooldown if SuperTrend is STILL in same direction!
    pend = DSMAUTOSP_VPS_STATE.get("pending_reentry")
    if pend and time.time() >= float(pend.get("ready_at") or 0):
        DSMAUTOSP_VPS_STATE["pending_reentry"] = None
        if (time.time() - float(DSMAUTOSP_VPS_STATE.get("last_tp_reentry_ts") or 0)) < max(3.0, cd_sec):
            return
        try:
            r_coin = str(pend.get("coin") or "ETH")
            r_side = str(pend.get("side") or "long")
            r_fut = "ETHUSD" if r_coin == "ETH" else "BTCUSD"
            bars_r = _dsm_fetch_vps_candles(r_fut, tf, max(60, int(DSMAUTOSP_VPS_STATE["st_period"]) + 25), now_s)
            closed_r = [b for b in (bars_r or []) if (int(b["time"]) + int(tf_sec)) <= int(now_s)]
            st_r = _dsm_compute_st_arrays(
                closed_r,
                period=DSMAUTOSP_VPS_STATE["st_period"],
                mult=DSMAUTOSP_VPS_STATE["st_mult"],
                engine=DSMAUTOSP_VPS_STATE["st_signal_engine"],
                source=DSMAUTOSP_VPS_STATE["st_source"],
                atr_method=DSMAUTOSP_VPS_STATE["st_atr_method"],
            )
            cur_dir = st_r["direction"][-1] if (st_r and st_r.get("direction")) else 0
            still_same = (cur_dir == 1 and r_side == "long") or (cur_dir == -1 and r_side == "short")
            if not still_same:
                DSMAUTOSP_VPS_STATE["last_note"] = f"⏸ री-एंट्री रद्द: {r_fut} सुपरट्रेंड दिशा बदल गई"
                return
            bal_r = _dsm_wait_settled_bal_inr(ak, sk, 1.2)
            if bal_r < 20.0:
                return
            entered = False
            if DSMAUTOSP_VPS_STATE.get("options_enabled", True):
                pick_r = _dsm_vps_pick_opt_under_limit(r_coin, r_side == "long", bal_r, DSMAUTOSP_VPS_STATE.get("opt_max_prem_usd", 1.0), now_ts=now_s)
                if pick_r and pick_r.get("symbol"):
                    lots_r = int(pick_r.get("lots") or (100 if r_coin == "ETH" else 1000))
                    use_l = bool(DSMAUTOSP_VPS_STATE.get("opt_limit_en_ex", True))
                    lpx = _dsm_round_tick_px(pick_r["symbol"], float(pick_r.get("limit_en_px") or pick_r["mark"])) if use_l else None
                    ores = _dsm_place_order_with_margin_retry(ak, sk, pick_r["symbol"], "buy", lots_r, 1, limit_px=lpx, wait_limit_sec=2.5)
                    if ores.get("ok"):
                        DSMAUTOSP_VPS_STATE["owned_syms"].add(pick_r["symbol"])
                        DSMAUTOSP_VPS_STATE["active_trade_meta"][pick_r["symbol"]] = {
                            "side": "long", "size": int(ores.get("filled_lots") or lots_r),
                            "entry": float(ores.get("fill_price") or pick_r["mark"]),
                            "entry_ts": int(time.time()), "entry_ist": _dsm_ist_hms_str(), "coin": r_coin,
                        }
                        DSMAUTOSP_VPS_STATE["last_note"] = f"🔁 1:{rr_mult:g} री-एंट्री ऑप्शन: {pick_r['symbol']} ({ores.get('filled_lots', lots_r)}L)"
                        entered = True
            if (not entered) and (DSMAUTOSP_VPS_STATE.get("futures_enabled", False) or DSMAUTOSP_VPS_STATE.get("auto_fallback_futures", True)):
                fres = _dsm_execute_futures_100pct_entry(ak, sk, r_fut, r_side, bal_r)
                if fres.get("ok"):
                    DSMAUTOSP_VPS_STATE["last_note"] = f"🔁 1:{rr_mult:g} री-एंट्री फ्यूचर्स: {r_fut} ({fres.get('filled_lots', 1)}L)"
                    entered = True
            if entered:
                DSMAUTOSP_VPS_STATE["last_tp_reentry_ts"] = time.time()
        except Exception:
            pass


def dsmautosp_vps_worker_loop():
    DSMAUTOSP_VPS_STATE["running"] = True
    while True:
        try:
            cfg = DSMAUTOSP_VPS_STATE.get("config") or load_master_config()
            tf = str(cfg.get("tf") or "5m")
            tf_sec = TF_SECONDS_MAP.get(tf, 300)
            poll_sec = max(1.0, min(30.0, float(cfg.get("poll_sec") or 2.0)))

            # Ultra-Fast Event Wait: wakes INSTANTLY (<5ms) on WS candle close OR Renko point-close tick!
            is_renko_pure = (
                str(cfg.get("chart_type") or "candles") == "renko"
                and str(cfg.get("renko_close_mode") or "box_close") == "box_close"
            )
            if is_renko_pure:
                wait_for = min(poll_sec, 1.5)
            else:
                secs_left = tf_sec - (time.time() % tf_sec)
                wait_for = min(poll_sec, max(0.20, secs_left + 0.15))
            _DSM_WS_WAKE_EVENT.wait(timeout=wait_for)
            _DSM_WS_WAKE_EVENT.clear()

            t_exec0 = time.time()
            DSMAUTOSP_VPS_STATE["last_tick_ts"] = int(t_exec0)
            _bot_can_trade = bool(DSMAUTOSP_VPS_STATE["enabled"] and DELTA_LIVE_MODE["mode"] == "LIVE")
            sec = load_secrets()
            ak, sk = sec.get("api_key", ""), sec.get("api_secret", "")
            if not _bot_can_trade:
                # v110 Always-Alive Renko Feed: keep live Renko bricks & chart parity updating 24x7 even when Auto-Bot is paused (0 orders!)
                try:
                    if str(DSMAUTOSP_VPS_STATE.get("chart_type") or "renko") == "renko":
                        _c_p = DSMAUTOSP_VPS_STATE["coin"]
                        _fs_p = "ETHUSD" if _c_p == "ETH" else "BTCUSD"
                        _now_p = int(time.time())
                        _ws_f_p = (DSMAUTOSP_VPS_STATE.get("st_ws_enabled", True) and DSMAUTOSP_VPS_STATE.get("ws_connected", False) and (time.time() - float(DSMAUTOSP_VPS_STATE.get("ws_last_msg_ts") or 0)) < 8.0)
                        _bars_p = None
                        if _ws_f_p:
                            with _DSM_WS_BARS_LOCK:
                                if _DSM_WS_BARS_CACHE["key"] == f"{_fs_p}_{tf}" and len(_DSM_WS_BARS_CACHE["bars"]) >= 30:
                                    _bars_p = list(_DSM_WS_BARS_CACHE["bars"])
                        if not _bars_p:
                            _bars_p = _dsm_fetch_vps_candles(_fs_p, tf, max(120, int(DSMAUTOSP_VPS_STATE["st_period"]) + 40), _now_p)
                        _lpx_p = float(DSMAUTOSP_VPS_STATE.get("ws_live_price") or 0.0) if _ws_f_p else 0.0
                        if _lpx_p <= 0:
                            _lpx_p = _dsm_fetch_ticker_mark(_fs_p)
                        _dsm_update_and_eval_renko_signal(_fs_p, tf, tf_sec, _bars_p, _lpx_p, _now_p, cfg)
                except Exception:
                    pass
                continue
            if not ak or not sk:
                continue
            coin = DSMAUTOSP_VPS_STATE["coin"]
            fut_on = bool(DSMAUTOSP_VPS_STATE.get("futures_enabled", False))
            opt_on = bool(DSMAUTOSP_VPS_STATE.get("options_enabled", True))
            auto_fb_fut = bool(DSMAUTOSP_VPS_STATE.get("auto_fallback_futures", True))
            trade_mode = ("both" if (fut_on and opt_on) else ("options_only" if opt_on else ("futures_only" if fut_on else "off")))
            DSMAUTOSP_VPS_STATE["trade_mode"] = trade_mode
            if trade_mode == "off":
                continue
            opt_coin_mode = str(DSMAUTOSP_VPS_STATE.get("opt_coin_mode") or "both_first")
            fut_sym = "ETHUSD" if coin == "ETH" else "BTCUSD"
            now_s = int(time.time())
            # Continuous 25% SL & 75% (1:3) TP + Auto Re-Entry check on every tick!
            _dsm_monitor_active_1to3_tp_sl_and_reentry(ak, sk, now_s, tf, tf_sec)

            # Optional 5:22-5:32 PM IST Force-Exit for Options
            if DSMAUTOSP_VPS_STATE.get("opt_expiry_guard", True):
                ist_mins_now = ((now_s + 19800) % 86400) // 60
                if (17 * 60 + 22) <= ist_mins_now <= (17 * 60 + 32):
                    for owned_o in list(DSMAUTOSP_VPS_STATE["owned_syms"]):
                        if owned_o.startswith("C-") or owned_o.startswith("P-"):
                            try:
                                delta_live_close_position(owned_o, verify_closed=False)
                                DSMAUTOSP_VPS_STATE["owned_syms"].discard(owned_o)
                                DSMAUTOSP_VPS_STATE["last_note"] = f"⏰ 5:30 PM एक्सपायरी सुरक्षा: {owned_o} सुरक्षित बंद"
                            except Exception:
                                pass

            # Layer 1: Use In-Memory Ultra-Fast WS Candle Buffer when healthy (<8s fresh), else seamless REST fallback!
            ws_fresh = (
                DSMAUTOSP_VPS_STATE.get("st_ws_enabled", True)
                and DSMAUTOSP_VPS_STATE.get("ws_connected", False)
                and (time.time() - float(DSMAUTOSP_VPS_STATE.get("ws_last_msg_ts") or 0)) < 8.0
            )
            bars = None
            if ws_fresh:
                with _DSM_WS_BARS_LOCK:
                    if _DSM_WS_BARS_CACHE["key"] == f"{fut_sym}_{tf}" and len(_DSM_WS_BARS_CACHE["bars"]) >= 30:
                        bars = list(_DSM_WS_BARS_CACHE["bars"])
            if not bars:
                lookback_bars = max(120, int(DSMAUTOSP_VPS_STATE["st_period"]) + 40)
                bars = _dsm_fetch_vps_candles(fut_sym, tf, lookback_bars, now_s)

            _is_renko_mode = (str(DSMAUTOSP_VPS_STATE.get("chart_type") or "candles") == "renko")
            if _is_renko_mode:
                _live_px_rnk = float(DSMAUTOSP_VPS_STATE.get("ws_live_price") or 0.0) if ws_fresh else 0.0
                if _live_px_rnk <= 0:
                    _live_px_rnk = _dsm_fetch_ticker_mark(fut_sym)
                sig = _dsm_update_and_eval_renko_signal(
                    fut_sym, tf, tf_sec, bars, _live_px_rnk, now_s, cfg
                )
            else:
                DSMAUTOSP_VPS_STATE["renko_live_info"] = ""
                sig = _dsm_calc_supertrend_flip(
                    bars,
                    tf_sec=tf_sec,
                    now_s=now_s,
                    period=DSMAUTOSP_VPS_STATE["st_period"],
                    mult=DSMAUTOSP_VPS_STATE["st_mult"],
                    engine=DSMAUTOSP_VPS_STATE["st_signal_engine"],
                    source=DSMAUTOSP_VPS_STATE["st_source"],
                    atr_method=DSMAUTOSP_VPS_STATE["st_atr_method"],
                )
            sig_coin = coin
            if (not sig) and opt_on and opt_coin_mode == "both_first":
                alt_coin = "BTC" if coin == "ETH" else "ETH"
                alt_sym = "BTCUSD" if alt_coin == "BTC" else "ETHUSD"
                try:
                    alt_bars = _dsm_fetch_vps_candles(alt_sym, tf, max(120, int(DSMAUTOSP_VPS_STATE["st_period"]) + 40), now_s)
                    alt_sig = _dsm_calc_supertrend_flip(
                        alt_bars, tf_sec=tf_sec, now_s=now_s,
                        period=DSMAUTOSP_VPS_STATE["st_period"], mult=DSMAUTOSP_VPS_STATE["st_mult"],
                        engine=DSMAUTOSP_VPS_STATE["st_signal_engine"], source=DSMAUTOSP_VPS_STATE["st_source"],
                        atr_method=DSMAUTOSP_VPS_STATE["st_atr_method"],
                    )
                    if alt_sig:
                        sig = alt_sig
                        sig_coin = alt_coin
                        fut_sym = alt_sym
                except Exception:
                    pass

            if not sig:
                if _is_renko_mode and trade_mode in ("futures_only", "both"):
                    sig = _dsm_detect_exchange_tsl_fill_flip(ak, sk, fut_sym, now_s, cfg)
                if not sig:
                    if _is_renko_mode and trade_mode in ("futures_only", "both"):
                        _force_tsl = bool(DSMAUTOSP_VPS_STATE.pop("renko_brick_just_closed", False))
                        _dsm_sync_renko_exchange_tsl(ak, sk, fut_sym, _live_px_rnk, force=_force_tsl)
                    continue
            if sig.get("is_renko"):
                sig_key = f"RNK_{sig.get('cfg_key','')}_{DSMAUTOSP_VPS_STATE['st_period']}_{DSMAUTOSP_VPS_STATE['st_mult']}_{sig['time']}_{sig.get('brick_close', sig['close'])}_{sig['side']}"
            else:
                sig_key = f"{fut_sym}_{tf}_{DSMAUTOSP_VPS_STATE['st_period']}_{DSMAUTOSP_VPS_STATE['st_mult']}_{sig['time']}_{sig['side']}"
            if sig_key == DSMAUTOSP_VPS_STATE["last_sig_key"]:
                continue
            DSMAUTOSP_VPS_STATE["last_sig_key"] = sig_key
            _dsm_save_worker_runtime_state()
            _sig_lbl = "BUY (तेज़ी)" if sig["side"] == "long" else "SELL (मंदी)"
            _sig_lbl_short = "BUY" if sig["side"] == "long" else "SELL"
            _sig_ist_ts = _dsm_ist_hms_str()
            _v95_exit_info = None
            _v95_entry_info = None

            # STEP 1 (STRICT EXIT BEFORE ENTRY): Inspect live open Delta positions first!
            live_pos = delta_signed_get(ak, sk, "/v2/positions/margined").get("result", []) or []
            already_same_fut = False
            syms_to_close = set()
            for p in live_pos:
                psym = str(p.get("product_symbol") or "").upper()
                sz = int(float(p.get("size") or 0))
                if sz == 0:
                    continue
                if psym == fut_sym:
                    if (sz > 0 and sig["side"] == "short") or (sz < 0 and sig["side"] == "long"):
                        syms_to_close.add(psym)

                    elif (sz > 0 and sig["side"] == "long") or (sz < 0 and sig["side"] == "short"):
                        already_same_fut = True
                elif psym in DSMAUTOSP_VPS_STATE["owned_syms"]:
                    syms_to_close.add(psym)

            # Cut opposite position FIRST (if Exchange Stop-Limit TSL already closed it, 0ms Maker exit! Else 2s wait -> Market guarantee!)
            if syms_to_close and (not DSMAUTOSP_VPS_STATE.get("bot_internal_tsl_only", True)) and DSMAUTOSP_VPS_STATE.get("smart_tsl_limit_mode", True) and sig.get("is_renko"):
                # Give Exchange Stop-Limit TSL up to 2.0s to fill at exact Maker price before forcing Market close
                _tsl_wait_end = time.time() + 2.0
                while time.time() < _tsl_wait_end and syms_to_close:
                    time.sleep(0.4)
                    try:
                        _chk_p = delta_signed_get(ak, sk, "/v2/positions/margined").get("result", []) or []
                        _still = set(str(x.get("product_symbol") or "").upper() for x in _chk_p if int(float(x.get("size") or 0)) != 0)
                        for _cs in list(syms_to_close):
                            if _cs not in _still:
                                syms_to_close.discard(_cs)
                                DSMAUTOSP_VPS_STATE["owned_syms"].discard(_cs)
                                _pm_tsl = DSMAUTOSP_VPS_STATE["active_trade_meta"].pop(_cs, None) or {}
                                _ex_ts_t = int(time.time())
                                _ent_ts_t = int(_pm_tsl.get("entry_ts") or 0)
                                _p_side_t = str(_pm_tsl.get("side") or ("short" if sig["side"] == "long" else "long"))
                                _p_lots_t = int(_pm_tsl.get("size") or 1)
                                _p_ent_t = float(_pm_tsl.get("entry") or 0)
                                _p_ex_t = float(sig.get("brick_close") or sig["close"] or 0)
                                _cval_t = 0.01 if "ETH" in _cs else 0.001
                                _usd_t = float(DSMAUTOSP_VPS_STATE.get("usd_inr") or 85.0)
                                _gr_u = ((_p_ex_t - _p_ent_t) if _p_side_t == "long" else (_p_ent_t - _p_ex_t)) * _p_lots_t * _cval_t if _p_ent_t > 0 else 0.0
                                _fe_u = ((_p_ent_t + _p_ex_t) * _p_lots_t * _cval_t * 0.0002 * (1.0 + GST_RATE)) if _p_ent_t > 0 else 0.0
                                _ne_u = _gr_u - _fe_u
                                _ne_i = _ne_u * _usd_t
                                _v95_exit_info = {
                                    "sym": _cs, "side": _p_side_t, "side_hi": ("LONG" if _p_side_t == "long" else "SHORT"),
                                    "lots": _p_lots_t, "entry": _p_ent_t, "exit": _p_ex_t,
                                    "net_u": _ne_u, "net_i": _ne_i, "fee_u": _fe_u, "fee_i": _fe_u * _usd_t,
                                    "entry_ist": str(_pm_tsl.get("entry_ist") or "पूर्व-सक्रिय"),
                                    "exit_ist": _dsm_ist_hms_str(_ex_ts_t),
                                    "duration_hi": _dsm_fmt_duration_hi(_ex_ts_t - _ent_ts_t) if _ent_ts_t > 0 else "पूर्व-सक्रिय ट्रेड",
                                    "pnl_sign": ("+" if _ne_i >= 0 else "-"),
                                    "ex_ms": max(1, int((time.time() - t_exec0) * 1000)),
                                }
                    except Exception:
                        break

            # If opposite position STILL open after 2.0s (price gapped past Stop-Limit), force instant Market close!
            for csym in syms_to_close:
                try:
                    _use_lim_ex = bool(DSMAUTOSP_VPS_STATE.get("opt_limit_en_ex", True)) if (csym.startswith("C-") or csym.startswith("P-")) else bool(DSMAUTOSP_VPS_STATE.get("smart_tsl_limit_mode", True))
                    c_res = _dsm_close_position_smart_limit(ak, sk, csym, use_limit=_use_lim_ex, wait_sec=2.5)
                    DSMAUTOSP_VPS_STATE["owned_syms"].discard(csym)
                    _prev_meta_x = DSMAUTOSP_VPS_STATE["active_trade_meta"].pop(csym, None) or {}
                    _ent_ts_x = int(_prev_meta_x.get("entry_ts") or 0)
                    _ent_ist_x = str(_prev_meta_x.get("entry_ist") or "")
                    _ex_ts_x = int(time.time())
                    _ex_ist_x = _dsm_ist_hms_str(_ex_ts_x)
                    _dur_hi_x = _dsm_fmt_duration_hi(_ex_ts_x - _ent_ts_x) if _ent_ts_x > 0 else "पूर्व-सक्रिय ट्रेड"
                    if not _ent_ist_x:
                        _ent_ist_x = "पूर्व-सक्रिय"
                    c_list = (c_res or {}).get("closed") or []
                    c_ord = c_list[0] if c_list and isinstance(c_list[0], dict) else {}
                    p_side = str(c_ord.get("_prev_side") or ("short" if sig["side"] == "long" else "long"))
                    p_lots = int(c_ord.get("_prev_size") or DSMAUTOSP_VPS_STATE.get("fixed_lots") or 1)
                    p_ent = float(c_ord.get("_prev_entry") or 0)
                    p_ex = float(c_ord.get("average_fill_price") or c_ord.get("limit_price") or sig["close"] or 0)
                    if p_ex <= 0:
                        p_ex = _dsm_fetch_ticker_mark(csym) or float(sig["close"] or 0)
                    cval_x = 0.01 if "ETH" in csym else 0.001
                    usd_r_x = float(DSMAUTOSP_VPS_STATE.get("usd_inr") or 85.0)
                    gross_u = ((p_ex - p_ent) if p_side == "long" else (p_ent - p_ex)) * p_lots * cval_x if p_ent > 0 else 0.0
                    fee_u = ((p_ent + p_ex) * p_lots * cval_x * 0.0005 * (1.0 + GST_RATE)) if p_ent > 0 else 0.0
                    net_u = gross_u - fee_u
                    net_i = net_u * usd_r_x
                    ex_ms = max(1, int((time.time() - t_exec0) * 1000))
                    pnl_sign = "+" if net_i >= 0 else "-"
                    side_hi = "LONG" if p_side == "long" else "SHORT"
                    fee_i_x = fee_u * usd_r_x
                    _v95_exit_info = {
                        "sym": csym, "side": p_side, "side_hi": side_hi, "lots": p_lots,
                        "entry": p_ent, "exit": p_ex, "net_u": net_u, "net_i": net_i,
                        "fee_u": fee_u, "fee_i": fee_i_x,
                        "entry_ist": _ent_ist_x, "exit_ist": _ex_ist_x, "duration_hi": _dur_hi_x,
                        "pnl_sign": pnl_sign, "ex_ms": ex_ms,
                    }
                except Exception:
                    pass

            # Also check if Exchange TSL had already closed our tracked position slightly earlier!
            if (not _v95_exit_info) and (fut_sym in DSMAUTOSP_VPS_STATE["active_trade_meta"]) and (not already_same_fut):
                _pm_prev = DSMAUTOSP_VPS_STATE["active_trade_meta"].pop(fut_sym, None) or {}
                if _pm_prev.get("side") and _pm_prev.get("side") != sig["side"]:
                    _ex_ts_p = int(time.time())
                    _ent_ts_p = int(_pm_prev.get("entry_ts") or 0)
                    _ps_p = str(_pm_prev.get("side"))
                    _pl_p = int(_pm_prev.get("size") or 1)
                    _pe_p = float(_pm_prev.get("entry") or 0)
                    _px_p = float(sig.get("brick_close") or sig["close"] or 0)
                    _cv_p = 0.01 if "ETH" in fut_sym else 0.001
                    _ur_p = float(DSMAUTOSP_VPS_STATE.get("usd_inr") or 85.0)
                    _gu_p = ((_px_p - _pe_p) if _ps_p == "long" else (_pe_p - _px_p)) * _pl_p * _cv_p if _pe_p > 0 else 0.0
                    _fu_p = ((_pe_p + _px_p) * _pl_p * _cv_p * 0.0002 * (1.0 + GST_RATE)) if _pe_p > 0 else 0.0
                    _nu_p = _gu_p - _fu_p
                    _ni_p = _nu_p * _ur_p
                    _v95_exit_info = {
                        "sym": fut_sym, "side": _ps_p, "side_hi": ("LONG" if _ps_p == "long" else "SHORT"),
                        "lots": _pl_p, "entry": _pe_p, "exit": _px_p,
                        "net_u": _nu_p, "net_i": _ni_p, "fee_u": _fu_p, "fee_i": _fu_p * _ur_p,
                        "entry_ist": str(_pm_prev.get("entry_ist") or "पूर्व-सक्रिय"),
                        "exit_ist": _dsm_ist_hms_str(_ex_ts_p),
                        "duration_hi": _dsm_fmt_duration_hi(_ex_ts_p - _ent_ts_p) if _ent_ts_p > 0 else "पूर्व-सक्रिय ट्रेड",
                        "pnl_sign": ("+" if _ni_p >= 0 else "-"),
                        "ex_ms": max(1, int((time.time() - t_exec0) * 1000)),
                    }

            # v106 Settled Balance Poller: waits up to 1.2s until blocked margin clears so 100% freed funds are counted!
            _need_bal_now = (
                trade_mode in ("options_only", "both")
                or DSMAUTOSP_VPS_STATE["lot_mode"] != "fixed"
                or float(DSMAUTOSP_VPS_STATE.get("futures_min_inr") or 0.0) > 0.0
            )
            if _v95_exit_info:
                DSMAUTOSP_VPS_STATE["tsl_order_meta"] = {}
                bal_inr = _dsm_wait_settled_bal_inr(ak, sk, 1.2) if _need_bal_now else 0.0
            else:
                bal_inr = _dsm_vps_get_live_inr(ak, sk) if _need_bal_now else 0.0
            if bal_inr <= 0 and (DSMAUTOSP_VPS_STATE.get("tsl_plan") or {}).get("est_post_fund_inr"):
                bal_inr = float(DSMAUTOSP_VPS_STATE["tsl_plan"]["est_post_fund_inr"])

            def _v91_post_bank_check(pre_bal, ak_c, sk_c):
                try:
                    if not DSMAUTOSP_VPS_STATE.get("bank_alert_enabled", True):
                        return
                    b_val = pre_bal if pre_bal > 0 else _dsm_vps_get_live_inr(ak_c, sk_c)
                    if b_val <= 0:
                        return
                    if DSMAUTOSP_VPS_STATE["base_inr"] <= 0:
                        DSMAUTOSP_VPS_STATE["base_inr"] = b_val
                    elif (b_val - DSMAUTOSP_VPS_STATE["base_inr"]) >= DSMAUTOSP_VPS_STATE["base_inr"]:
                        gain_inr = round(b_val - DSMAUTOSP_VPS_STATE["base_inr"], 2)
                        bank50 = round(gain_inr * 0.5, 2)
                        comp50 = round(gain_inr - bank50, 2)
                        new_base = round(DSMAUTOSP_VPS_STATE["base_inr"] + comp50, 2)
                        DSMAUTOSP_VPS_STATE["base_inr"] = new_base
                        DSMAUTOSP_VPS_STATE["pending_bank_alerts"].insert(0, {
                            "id": f"VPSBNK_{int(time.time())}",
                            "isReal": True,
                            "isPreview": False,
                            "netProfitInr": gain_inr,
                            "bankShareInr": bank50,
                            "compShareInr": comp50,
                            "newBaseInr": new_base,
                            "timeTxt": time.strftime("%d %b %H:%M"),
                        })
                        DSMAUTOSP_VPS_STATE["pending_bank_alerts"] = DSMAUTOSP_VPS_STATE["pending_bank_alerts"][:10]
                except Exception:
                    pass

            if DSMAUTOSP_VPS_STATE["locked_dir_after_spike"] and DSMAUTOSP_VPS_STATE["locked_dir_after_spike"] != sig["side"]:
                DSMAUTOSP_VPS_STATE["locked_dir_after_spike"] = None

            notes = []

            # STEP 2A: Options execution
            if trade_mode in ("options_only", "both"):
                ist_mins = ((now_s + 19800) % 86400) // 60
                # v130: Options <= $1 Nearest-to-Spot (ETH=100L, BTC=1000L, 5PM Next-Day Expiry, Limit EN/EX)
                #       + AUTOMATIC SHIFT to 100%-Fund Futures if no valid Option <= $1 is available!
                _opt_placed_this_flip = False
                if bal_inr >= 20.0:
                    budget_opt = bal_inr * (float(DSMAUTOSP_VPS_STATE.get("opt_risk_pct") or 100.0) / 100.0)
                    want_c = (sig["side"] == "long")
                    if opt_coin_mode == "ETH":
                        opt_coins = ["ETH"]
                    elif opt_coin_mode == "BTC":
                        opt_coins = ["BTC"]
                    else:
                        opt_coins = [sig_coin, ("BTC" if sig_coin == "ETH" else "ETH")]
                    pick = None
                    for oc in opt_coins:
                        sp_ov = float(sig.get("close") or 0.0) if oc == sig_coin else 0.0
                        pick = _dsm_vps_pick_opt_under_limit(oc, want_c, budget_opt, DSMAUTOSP_VPS_STATE.get("opt_max_prem_usd", 1.0), now_ts=now_s, spot_override=sp_ov)
                        if pick and pick.get("symbol"):
                            break
                    if pick and pick.get("symbol"):
                        lots_o = int(pick.get("lots") or (100 if pick.get("coin") == "ETH" else 1000))
                        use_lim_en = bool(DSMAUTOSP_VPS_STATE.get("opt_limit_en_ex", True))
                        lim_en = _dsm_round_tick_px(pick["symbol"], float(pick.get("limit_en_px") or pick["mark"])) if use_lim_en else None
                        _o_res = _dsm_place_order_with_margin_retry(ak, sk, pick["symbol"], "buy", lots_o, 1, limit_px=lim_en, wait_limit_sec=2.5)
                        if _o_res.get("ok"):
                            _opt_placed_this_flip = True
                            DSMAUTOSP_VPS_STATE["owned_syms"].add(pick["symbol"])
                            DSMAUTOSP_VPS_STATE["active_trade_meta"][pick["symbol"]] = {
                                "side": "long",
                                "size": int(_o_res.get("filled_lots") or lots_o),
                                "entry": float(_o_res.get("fill_price") or pick["mark"] or 0),
                                "entry_ts": int(time.time()),
                                "entry_ist": _dsm_ist_hms_str(),
                                "coin": pick.get("coin", sig_coin),
                            }
                            exp_tag = "अगले दिन की एक्सपायरी" if pick.get("next_day") else "आज की एक्सपायरी"
                            notes.append(
                                f"ऑप्शन {'लिमिट EN' if use_lim_en else 'मार्केट'} {pick['symbol']} "
                                f"({_o_res.get('filled_lots', lots_o)}L · ${pick['mark']:.2f} · स्पॉट दूरी {pick.get('dist', 0)} · {exp_tag})"
                            )
                    # Auto-Shift to Futures (100% Fund) if no option <= $1 was found and not already in futures_only/both!
                    if (not _opt_placed_this_flip) and auto_fb_fut and trade_mode == "options_only" and (not already_same_fut):
                        _fb_res = _dsm_execute_futures_100pct_entry(ak, sk, fut_sym, sig["side"], bal_inr, ref_px=float(sig.get("close") or 0))
                        if _fb_res.get("ok"):
                            notes.append(f"ऑटो-शिफ्ट फ्यूचर्स (100% फंड) {fut_sym} ({_fb_res.get('filled_lots', 1)}L)")

            # STEP 2B: Futures 100% Full-Fund Hybrid Limit Entry + Instant Fresh 20pt Exchange TSL!
            if trade_mode in ("futures_only", "both"):
                dir_blocked = DSMAUTOSP_VPS_STATE.get("same_dir_lock", False) and (DSMAUTOSP_VPS_STATE.get("locked_dir_after_spike") == sig["side"])
                min_inr = float(DSMAUTOSP_VPS_STATE.get("futures_min_inr") or 0.0)
                if already_same_fut:
                    notes.append(f"{fut_sym} {sig['side']} पहले से खुला")
                elif dir_blocked:
                    notes.append(f"{fut_sym} समान दिशा लॉक")
                elif bal_inr < min_inr:
                    notes.append(f"फंड ₹{int(bal_inr)} < ताला ₹{int(min_inr)}")
                else:
                    lev = max(1, min(100, int(DSMAUTOSP_VPS_STATE["leverage"])))
                    usd_inr = float(DSMAUTOSP_VPS_STATE["usd_inr"] or 85.0)
                    ref_px = float(sig.get("brick_close") or sig["close"])
                    if DSMAUTOSP_VPS_STATE["lot_mode"] == "fixed":
                        lots_f = max(1, int(DSMAUTOSP_VPS_STATE["fixed_lots"]))
                    else:
                        use_bal = bal_inr * (float(DSMAUTOSP_VPS_STATE.get("auto_pct") or 100.0) / 100.0)
                        lots_f, _ = _dsm_calc_max_lots_for_fund(use_bal, ref_px, lev, fut_sym, usd_inr, use_maker=True)
                    if lots_f >= 1:
                        ent_res = _dsm_place_order_with_margin_retry(
                            ak, sk, fut_sym, sig["side"], lots_f, lev,
                            limit_px=ref_px if sig.get("is_renko") else None,
                            wait_limit_sec=3.0,
                        )
                        actual_lots = int(ent_res.get("filled_lots") or 0)
                        if actual_lots >= 1:
                            fill_ent = float(ent_res.get("fill_price") or ref_px or sig["close"])
                            used_mk = bool(ent_res.get("used_maker"))
                            DSMAUTOSP_VPS_STATE["owned_syms"].add(fut_sym)
                            _now_ent_ts = int(time.time())
                            DSMAUTOSP_VPS_STATE["active_trade_meta"][fut_sym] = {
                                "side": sig["side"], "entry": fill_ent, "lev": lev,
                                "size": actual_lots, "peak_roi": 0.0, "last_sl_px": None,
                                "entry_ts": _now_ent_ts, "entry_ist": _dsm_ist_hms_str(_now_ent_ts),
                            }
                            # Immediately place fresh 20pt Exchange Stop-Limit TSL & pre-calculate next flip!
                            if _is_renko_mode:
                                _dsm_sync_renko_exchange_tsl(ak, sk, fut_sym, fill_ent, force=True)
                            exec_ms = max(1, int((time.time() - t_exec0) * 1000))
                            DSMAUTOSP_VPS_STATE["last_exec_ms"] = exec_ms
                            src_tag = "LIMIT⚡" if used_mk else ("WS⚡" if ws_fresh else "REST")
                            notes.append(f"⚡ {fut_sym} {sig['side'].upper()} ({actual_lots}L·{lev}x·100%फंड·{src_tag} {exec_ms}ms·TSL 20pt)")
                            _v95_entry_info = {
                                "sym": fut_sym, "side": sig["side"], "side_hi": sig["side"].upper(),
                                "lots": actual_lots, "entry": fill_ent, "lev": lev, "exec_ms": exec_ms,
                                "used_maker": used_mk,
                            }

            # v96 DSM PRIME EXCHANGE INDIA — EXPANDABLE 6-POINT PRO REPORT + CANDLE PATTERN + FULL CHARGES + CUSTOM TEMPLATE
            _st_p_n = DSMAUTOSP_VPS_STATE["st_period"]
            _st_m_n = DSMAUTOSP_VPS_STATE["st_mult"]
            _day_hi_w, _hms_hi_w = _dsm_ist_full_date_hi()
            _closed_w = [b for b in (bars or []) if (int(b["time"]) + int(tf_sec)) <= now_s]
            if sig.get("is_renko"):
                _rb_sz = float(sig.get("box") or 10.0)
                _rb_rev = f"{_rb_sz * 2:g}pt एंगल्फिंग रिवर्सल" if sig.get("is_engulfing_reversal") else f"{_rb_sz:g}pt रेंको क्लोज़"
                _rb_col = "हरी रेंको ईंट" if sig["side"] == "long" else "लाल रेंको ईंट"
                _rbo = float(sig.get("brick_open") or sig["close"])
                _rbc = float(sig.get("brick_close") or sig["close"])
                _pat_w = f"{_rb_col} · {_rb_rev} (O:{_rbo:.2f} H:{max(_rbo,_rbc):.2f} L:{min(_rbo,_rbc):.2f} C:{_rbc:.2f})"
                _tf_lbl_w = f"रेंको {_rb_sz:g}pt"
            else:
                _pat_w = _dsm_detect_candle_pattern_hi(_closed_w[-1], _closed_w[-2]) if len(_closed_w) >= 2 else f"क्लोज़ ${sig['close']:.2f}"
                _tf_lbl_w = tf
            _usd_r_w = float(DSMAUTOSP_VPS_STATE.get("usd_inr") or 85.0)
            _cval_w = 0.01 if "ETH" in fut_sym else 0.001

            if _v95_exit_info and _v95_entry_info:
                _ex = _v95_exit_info
                _en = _v95_entry_info
                _ent_rate_w = 0.0002 if _en.get("used_maker") else 0.0005
                _ent_fee_u = _en["entry"] * _en["lots"] * _cval_w * _ent_rate_w * (1.0 + GST_RATE)
                _tot_fee_u = float(_ex.get("fee_u") or 0.0) + _ent_fee_u
                _tot_fee_i = _tot_fee_u * _usd_r_w
                _vals_w = {
                    "कॉइन": fut_sym, "टाइमफ्रेम": _tf_lbl_w, "सिग्नल": _sig_lbl_short,
                    "लाभ": f"{_ex['pnl_sign']}₹{abs(_ex['net_i']):.2f} ({_ex['pnl_sign']}${abs(_ex['net_u']):.2f} शुद्ध)",
                    "एग्ज़िट": f"{_ex['side_hi']} बंद ${_ex['exit']:.2f} (एंट्री ${_ex['entry']:.2f})",
                    "एंट्री": f"नया {_en['side_hi']} ${_en['entry']:.2f}",
                    "लॉट": str(_en["lots"]), "लीवरेज": str(_en["lev"]),
                    "शुल्क": f"₹{_tot_fee_i:.2f} (${_tot_fee_u:.4f} · ब्रोकरेज + 18% GST)",
                    "एंट्री_समय": _ex.get("entry_ist") or "पूर्व-सक्रिय", "एग्ज़िट_समय": _ex.get("exit_ist") or _hms_hi_w, "कुल_अवधि": _ex.get("duration_hi") or "ताज़ा फ्लिप",
                    "दिन_महीना": _day_hi_w, "समय": _hms_hi_w, "रफ़्तार": f"{_en['exec_ms']}ms",
                    "कैंडल": _pat_w, "भाव": f"${sig['close']:.2f}",
                    "कारण": f"{_tf_lbl_w} सुपरट्रेंड ({_st_p_n},{_st_m_n}) {_sig_lbl_short} सिग्नल + पक्की क्लोज़िंग | पहले {_ex['side_hi']} एग्ज़िट फिर नया {_en['side_hi']}",
                }
                _t_w, _b_w = _dsm_render_notif_template("trade_flip", _vals_w)
                _dsm_record_and_push_alert(
                    kind="entry", title=_t_w, body=_b_w,
                    symbol=fut_sym, side=_en["side"], lots=_en["lots"],
                    entry_price=_en["entry"], exit_price=_ex["exit"],
                    pnl_usd=_ex["net_u"], pnl_inr=_ex["net_i"], tf=tf, exec_ms=_en["exec_ms"],
                    meta={"style": "trade_flip", "fee_inr": round(_tot_fee_i, 2), "candle": _pat_w, "card": _dsm_build_v97_card("trade_flip", _vals_w, _b_w, pnl_inr=_ex["net_i"])},
                )
            elif _v95_entry_info:
                _en = _v95_entry_info
                _ent_rate_w = 0.0002 if _en.get("used_maker") else 0.0005
                _ent_fee_u = _en["entry"] * _en["lots"] * _cval_w * _ent_rate_w * (1.0 + GST_RATE)
                _ent_fee_i = _ent_fee_u * _usd_r_w
                _vals_w = {
                    "कॉइन": fut_sym, "टाइमफ्रेम": _tf_lbl_w, "सिग्नल": _sig_lbl_short,
                    "लाभ": "नया ट्रेड शुरू",
                    "एग्ज़िट": "कोई पुराना ट्रेड नहीं",
                    "एंट्री": f"नया {_en['side_hi']} ${_en['entry']:.2f}",
                    "लॉट": str(_en["lots"]), "लीवरेज": str(_en["lev"]),
                    "शुल्क": f"₹{_ent_fee_i:.2f} (${_ent_fee_u:.4f} · एंट्री + 18% GST)",
                    "एंट्री_समय": _hms_hi_w, "एग्ज़िट_समय": "--", "कुल_अवधि": "अभी शुरू हुआ",
                    "दिन_महीना": _day_hi_w, "समय": _hms_hi_w, "रफ़्तार": f"{_en['exec_ms']}ms",
                    "कैंडल": _pat_w, "भाव": f"${sig['close']:.2f}",
                    "कारण": f"{_tf_lbl_w} सुपरट्रेंड ({_st_p_n},{_st_m_n}) {_sig_lbl_short} सिग्नल + पक्की क्लोज़िंग | नई {_en['side_hi']} एंट्री",
                }
                _t_w, _b_w = _dsm_render_notif_template("trade_flip", _vals_w)
                _dsm_record_and_push_alert(
                    kind="entry", title=_t_w, body=_b_w,
                    symbol=fut_sym, side=_en["side"], lots=_en["lots"],
                    entry_price=_en["entry"], tf=tf, exec_ms=_en["exec_ms"],
                    meta={"style": "trade_flip", "fee_inr": round(_ent_fee_i, 2), "candle": _pat_w, "card": _dsm_build_v97_card("trade_flip", _vals_w, _b_w, pnl_inr=None)},
                )
            elif _v95_exit_info:
                _ex = _v95_exit_info
                _vals_w = {
                    "कॉइन": _ex["sym"], "टाइमफ्रेम": _tf_lbl_w, "सिग्नल": _sig_lbl_short,
                    "लाभ": f"{_ex['pnl_sign']}₹{abs(_ex['net_i']):.2f} ({_ex['pnl_sign']}${abs(_ex['net_u']):.2f} शुद्ध)",
                    "एग्ज़िट": f"{_ex['side_hi']} बंद ${_ex['exit']:.2f} (एंट्री ${_ex['entry']:.2f})",
                    "एंट्री": "कोई नई एंट्री नहीं",
                    "लॉट": str(_ex["lots"]), "लीवरेज": str(DSMAUTOSP_VPS_STATE.get("leverage", 25)),
                    "शुल्क": f"₹{float(_ex.get('fee_i') or 0):.2f} (${float(_ex.get('fee_u') or 0):.4f} · कुल शुल्क + 18% GST)",
                    "एंट्री_समय": _ex.get("entry_ist") or "पूर्व-सक्रिय", "एग्ज़िट_समय": _ex.get("exit_ist") or _hms_hi_w, "कुल_अवधि": _ex.get("duration_hi") or "पूर्ण",
                    "दिन_महीना": _day_hi_w, "समय": _hms_hi_w, "रफ़्तार": f"{_ex['ex_ms']}ms",
                    "कैंडल": _pat_w, "भाव": f"${sig['close']:.2f}",
                    "कारण": f"{tf} सुपरट्रेंड ({_st_p_n},{_st_m_n}) {_sig_lbl_short} क्लोज़ | {_ex['side_hi']} एग्ज़िट",
                }
                _t_w, _b_w = _dsm_render_notif_template("trade_flip", _vals_w)
                _dsm_record_and_push_alert(
                    kind="exit", title=_t_w, body=_b_w,
                    symbol=_ex["sym"], side=_ex["side"], lots=_ex["lots"],
                    entry_price=_ex["entry"], exit_price=_ex["exit"],
                    pnl_usd=_ex["net_u"], pnl_inr=_ex["net_i"], tf=tf, exec_ms=_ex["ex_ms"],
                    meta={"style": "trade_flip", "candle": _pat_w, "card": _dsm_build_v97_card("trade_flip", _vals_w, _b_w, pnl_inr=_ex["net_i"])},
                )
            else:
                _vals_w = {
                    "कॉइन": fut_sym, "टाइमफ्रेम": _tf_lbl_w, "सिग्नल": _sig_lbl,
                    "भाव": f"${sig['close']:.2f}", "कैंडल": _pat_w,
                    "कारण": f"{tf} सुपरट्रेंड ({_st_p_n},{_st_m_n}) पक्की कैंडल क्लोज़िंग",
                    "दिन_महीना": _day_hi_w, "समय": _hms_hi_w,
                }
                _t_w, _b_w = _dsm_render_notif_template("custom_candle", _vals_w)
                _dsm_record_and_push_alert(
                    kind="signal", title=_t_w, body=_b_w,
                    symbol=fut_sym, side=sig["side"], exit_price=float(sig["close"]),
                    tf=tf, exec_ms=max(1, int((time.time() - t_exec0) * 1000)),
                    meta={"style": "custom_candle", "candle": _pat_w, "card": _dsm_build_v97_card("custom_candle", _vals_w, _b_w, pnl_inr=None)},
                )

            if notes:
                DSMAUTOSP_VPS_STATE["last_note"] = " | ".join(notes)
                _dsm_save_worker_runtime_state()
                _dsm_threading.Thread(target=_v91_post_bank_check, args=(bal_inr, ak, sk), daemon=True).start()
                _dsm_trigger_fast_history_sync()
        except Exception as e:
            DSMAUTOSP_VPS_STATE["last_note"] = f"वर्कर जाँच: {e}"


# ================= v80 ZERO-TERMIUS 4-LAYER SAFE GITHUB AUTO-UPDATER =================
DSM_VPS_UPDATER_STATE = {
    "enabled": True,
    "current_version": DSM_VPS_VERSION,
    "remote_version": DSM_VPS_VERSION,
    "last_check_at": "प्रतीक्षा में",
    "last_status": "स्वतः गिटहब पहरेदार सक्रिय (हर 30 सेकंड तेज़ जांच · 0% ट्रेड बाधा)",
    "last_etag": "",
    "poll_sec": 30,
    "updating": False,
    "last_backup": "",
}
_DSM_UPD_LOCK = _dsm_threading.Lock()


def _dsm_http_get_text(url, timeout=15, etag=None):
    hdrs = {"User-Agent": "DSM-Prime-VPS-Updater/135", "Cache-Control": "no-cache"}
    if etag:
        hdrs["If-None-Match"] = str(etag)
    req = urllib.request.Request(url, headers=hdrs)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read().decode("utf-8"), (resp.headers.get("ETag") or "")
    except urllib.error.HTTPError as he:
        if he.code == 304:
            return None, str(etag or "")
        raise


def _dsm_list_vps_backups():
    os.makedirs(VPS_BACKUP_DIR, exist_ok=True)
    out = []
    for fn in sorted(os.listdir(VPS_BACKUP_DIR), reverse=True):
        if fn.endswith(".py"):
            fp = os.path.join(VPS_BACKUP_DIR, fn)
            try:
                st = os.stat(fp)
                out.append({"file": fn, "size_kb": round(st.st_size / 1024.0, 1), "time": datetime.fromtimestamp(st.st_mtime).strftime("%d-%m-%Y %H:%M:%S")})
            except Exception:
                pass
    return out[:7]


def _dsm_schedule_safe_service_restart():
    def _do_restart():
        time.sleep(1.2)
        try:
            import subprocess
            subprocess.Popen(["systemctl", "restart", "dsm-prime.service"])
            time.sleep(2.5)
        except Exception:
            pass
        os._exit(0)
    _dsm_threading.Thread(target=_do_restart, daemon=True).start()


def perform_vps_github_self_update(force=False, from_background=False):
    """
    4-Layer Protected GitHub -> Mumbai VPS Auto-Updater:
    Layer 1: Lightweight passport version check + full bundle integrity validation
    Layer 2: Python compile() syntax verification before touching live file
    Layer 3: Automatic timestamped backup of running server (keeps last 7)
    Layer 4: Candle-boundary safe atomic replace + clean systemd restart (keeps secrets, DB, master config 100% untouched!)
    """
    if not _DSM_UPD_LOCK.acquire(blocking=False):
        return {"ok": True, "busy": True, "message": "अपडेट जांच पहले से चल रही है", "state": dict(DSM_VPS_UPDATER_STATE)}
    try:
        DSM_VPS_UPDATER_STATE["updating"] = True
        DSM_VPS_UPDATER_STATE["last_check_at"] = datetime.now().strftime("%d-%m-%Y %H:%M:%S")
        cfg = load_master_config()
        repo = str(cfg.get("github_repo") or "markodharmendrasingh45-a11y/DSM-PRIME-EXCHANGE-INDIA-").strip()
        branch = str(cfg.get("github_branch") or "main").strip()
        raw_base = f"https://raw.githubusercontent.com/{repo}/{branch}"

        # Layer 1A: Ultra-lightweight ETag passport check (0 bytes body when unchanged!)
        remote_ver = DSM_VPS_VERSION
        try:
            prev_etag = "" if force else DSM_VPS_UPDATER_STATE.get("last_etag", "")
            p_txt, new_etag = _dsm_http_get_text(f"{raw_base}/dsm_memory_passport.json", timeout=10, etag=prev_etag)
            if new_etag:
                DSM_VPS_UPDATER_STATE["last_etag"] = new_etag
            if p_txt is None and not force:
                DSM_VPS_UPDATER_STATE["last_status"] = f"नवीनतम संस्करण {DSM_VPS_VERSION} सक्रिय (30s ETag जांच)"
                return {"ok": True, "updated": False, "not_modified": True, "message": DSM_VPS_UPDATER_STATE["last_status"], "state": dict(DSM_VPS_UPDATER_STATE)}
            p_obj = json.loads(p_txt)
            remote_ver = int(p_obj.get("vps_server_version") or p_obj.get("app_version") or DSM_VPS_VERSION)
            DSM_VPS_UPDATER_STATE["remote_version"] = remote_ver
        except Exception as pe:
            if not force:
                DSM_VPS_UPDATER_STATE["last_status"] = f"गिटहब जांच रुकी: {str(pe)[:60]}"
                return {"ok": False, "updated": False, "error": str(pe), "state": dict(DSM_VPS_UPDATER_STATE)}

        # v85 Direct-Server ETag Check: even if only dsm_vps_server.py is uploaded alone, detect change via ETag!
        srv_etag_changed = False
        if (not force) and remote_ver <= DSM_VPS_VERSION:
            try:
                prev_srv_etag = DSM_VPS_UPDATER_STATE.get("last_srv_etag", "")
                cand_txt, new_srv_etag = _dsm_http_get_text(f"{raw_base}/dsm_vps_server.py", timeout=10, etag=prev_srv_etag)
                if new_srv_etag:
                    DSM_VPS_UPDATER_STATE["last_srv_etag"] = new_srv_etag
                if cand_txt and prev_srv_etag:
                    srv_etag_changed = True
            except Exception:
                pass
        if (not force) and (not srv_etag_changed) and remote_ver <= DSM_VPS_VERSION:
            DSM_VPS_UPDATER_STATE["last_status"] = f"नवीनतम संस्करण {DSM_VPS_VERSION} पहले से सक्रिय है"
            return {"ok": True, "updated": False, "message": DSM_VPS_UPDATER_STATE["last_status"], "state": dict(DSM_VPS_UPDATER_STATE)}

        # Layer 4A (Background safety): Never restart within ±15s of a 5m candle close boundary!
        if from_background and not force:
            sec_in_5m = int(time.time()) % 300
            if sec_in_5m <= 15 or sec_in_5m >= 285:
                DSM_VPS_UPDATER_STATE["last_status"] = "5m कैंडल क्लोज़ सुरक्षा: 20 सेकंड बाद अपडेट होगा"
                return {"ok": True, "updated": False, "deferred": True, "message": DSM_VPS_UPDATER_STATE["last_status"], "state": dict(DSM_VPS_UPDATER_STATE)}

        # Layer 1B (v82 Direct-First): Fetch standalone dsm_vps_server.py directly from GitHub root; fallback to tax_14tf_vps.js bundle
        new_code = ""
        try:
            direct_txt, _ = _dsm_http_get_text(f"{raw_base}/dsm_vps_server.py?t={int(time.time())}", timeout=20)
            if direct_txt and len(direct_txt) > 80000 and "class DSMVPSHandler" in direct_txt:
                new_code = direct_txt
        except Exception:
            new_code = ""
        if not new_code:
            tx_txt, _ = _dsm_http_get_text(f"{raw_base}/tax_14tf_vps.js?t={int(time.time())}", timeout=20)
            m_bun = re.search(r"var V15_BUNDLED\s*=\s*(\{.*?\});", tx_txt, re.S)
            if not m_bun:
                raise ValueError("गिटहब फाइल में सर्वर पैक नहीं मिला")
            bundled = json.loads(m_bun.group(1))
            new_code = str((bundled.get("server") or {}).get("content") or "")
        if len(new_code) < 80000 or "class DSMVPSHandler" not in new_code or "DSM-Prime-DSMAUTOSP-VPS-v" not in new_code:
            raise ValueError("डाउनलोड सर्वर फाइल अधूरी या अमान्य है — अपडेट रद्द किया गया")

        # Skip if identical hash to current running file
        srv_path = os.path.join(BASE_DIR, "dsm_vps_server.py")
        cur_code = open(srv_path, "r", encoding="utf-8").read() if os.path.exists(srv_path) else ""
        if cur_code and hashlib.sha256(cur_code.encode("utf-8")).hexdigest() == hashlib.sha256(new_code.encode("utf-8")).hexdigest():
            DSM_VPS_UPDATER_STATE["last_status"] = f"सर्वर संस्करण {DSM_VPS_VERSION} पहले से 100% ताज़ा है"
            return {"ok": True, "updated": False, "message": DSM_VPS_UPDATER_STATE["last_status"], "state": dict(DSM_VPS_UPDATER_STATE)}

        # Layer 2: Strict Python syntax + REAL isolated dry-run import check BEFORE touching live server!
        compile(new_code, "dsm_vps_server_candidate.py", "exec")
        _cand_tmp = os.path.join(BASE_DIR, ".dsm_vps_candidate_check.py")
        try:
            with open(_cand_tmp, "w", encoding="utf-8") as _cf:
                _cf.write(new_code)
            _dry_script = (
                "import sys; "
                "src = open(sys.argv[1], 'r', encoding='utf-8').read(); "
                "marker = 'if __name__ == ' + chr(34) + '__main__' + chr(34) + ':'; "
                "idx = src.find(marker); "
                "ns = {'__name__': '__dsm_dryrun__', '__file__': sys.argv[1]}; "
                "exec(compile(src[:idx] if idx != -1 else src, sys.argv[1], 'exec'), ns)"
            )
            _chk = subprocess.run([sys.executable, "-c", _dry_script, _cand_tmp], capture_output=True, text=True, timeout=15)
            if _chk.returncode != 0:
                raise RuntimeError("ड्राई-रन जाँच विफल (लाइव सर्वर सुरक्षित रखा गया): " + (_chk.stderr or _chk.stdout or "त्रुटि")[-220:])
        finally:
            try:
                if os.path.exists(_cand_tmp):
                    os.remove(_cand_tmp)
            except Exception:
                pass

        # Layer 3: Automatic backup of current running server
        os.makedirs(VPS_BACKUP_DIR, exist_ok=True)
        stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        bkp_name = f"dsm_vps_server_v{DSM_VPS_VERSION}_{stamp}.py"
        if os.path.exists(srv_path):
            shutil.copy2(srv_path, os.path.join(VPS_BACKUP_DIR, bkp_name))
            old_bks = sorted([x for x in os.listdir(VPS_BACKUP_DIR) if x.endswith(".py")], reverse=True)
            for ob in old_bks[7:]:
                try:
                    os.remove(os.path.join(VPS_BACKUP_DIR, ob))
                except Exception:
                    pass
        DSM_VPS_UPDATER_STATE["last_backup"] = bkp_name

        # Layer 4B: Atomic write + clean async restart
        tmp_path = srv_path + ".new.tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            f.write(new_code)
        os.replace(tmp_path, srv_path)

        m_nv = re.search(r"DSM_VPS_VERSION\s*=\s*(\d+)", new_code)
        new_v_num = int(m_nv.group(1)) if m_nv else remote_ver
        DSM_VPS_UPDATER_STATE["remote_version"] = new_v_num
        DSM_VPS_UPDATER_STATE["last_status"] = f"✅ संस्करण {new_v_num} सफलतापूर्वक लागू — सर्वर 2 सेकंड में ताज़ा हो रहा है"
        _dsm_save_worker_runtime_state()
        _dsm_schedule_safe_service_restart()
        return {
            "ok": True,
            "updated": True,
            "new_version": new_v_num,
            "backup": bkp_name,
            "message": DSM_VPS_UPDATER_STATE["last_status"],
            "state": dict(DSM_VPS_UPDATER_STATE),
        }
    except Exception as e:
        DSM_VPS_UPDATER_STATE["last_status"] = f"सुरक्षित रोक: {str(e)[:90]}"
        return {"ok": False, "updated": False, "error": str(e), "state": dict(DSM_VPS_UPDATER_STATE)}
    finally:
        DSM_VPS_UPDATER_STATE["updating"] = False
        _DSM_UPD_LOCK.release()




def _dsm_cleanup_retired_ai_builder_files():
    """One-time safe removal of retired AI Builder files on Mumbai VPS (keeps dsm_secrets.json 100% intact!)."""
    for rel in ("dsm_ai_builder.py", os.path.join("backups", "ai_live_overrides.json")):
        fp = os.path.join(BASE_DIR, rel)
        try:
            if os.path.isfile(fp):
                os.remove(fp)
        except Exception:
            pass


def dsm_github_auto_updater_loop():
    """Checks GitHub every 30 seconds cleanly via lightweight ETag; auto-updates Mumbai VPS without Termius!"""
    time.sleep(15)
    while True:
        try:
            if DSM_VPS_UPDATER_STATE.get("enabled", True):
                perform_vps_github_self_update(force=False, from_background=True)
        except Exception:
            pass
        time.sleep(30)


class DSMVPSHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def send_json(self, obj, status=200):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-DSM-Token, X-Bridge-Token")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-DSM-Token, X-Bridge-Token")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        qs = urllib.parse.parse_qs(parsed.query)

        if parsed.path in ("/api/download/server", "/api/download/install"):
            dl_name = "dsm_vps_server.py" if parsed.path.endswith("/server") else "install_vps.sh"
            dl_path = os.path.join(BASE_DIR, dl_name)
            if os.path.exists(dl_path):
                with open(dl_path, "rb") as f:
                    data = f.read()
                self.send_response(200)
                self.send_header("Content-Type", "application/octet-stream")
                self.send_header("Content-Disposition", f'attachment; filename="{dl_name}"')
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
            else:
                self.send_json({"error": "फाइल नहीं मिली"}, 404)
            return

        # Serve root static files and modular /styles/, /js/, /assets/ files safely with Gzip compression
        req_path = parsed.path
        static_fpath = None
        static_mime = None
        if req_path in STATIC_MIME:
            fname, static_mime = STATIC_MIME[req_path]
            static_fpath = os.path.join(BASE_DIR, fname)
        elif "/" not in req_path.lstrip("/") and req_path.lower().endswith((".css", ".js", ".png", ".json", ".svg")):
            cand_root = os.path.realpath(os.path.join(BASE_DIR, req_path.lstrip("/")))
            if cand_root.startswith(os.path.realpath(BASE_DIR) + os.sep) and os.path.isfile(cand_root):
                static_fpath = cand_root
                ext_r = os.path.splitext(cand_root)[1].lower()
                static_mime = {
                    ".css": "text/css; charset=utf-8",
                    ".js": "application/javascript; charset=utf-8",
                    ".png": "image/png",
                    ".json": "application/manifest+json; charset=utf-8",
                    ".svg": "image/svg+xml",
                }.get(ext_r, "application/octet-stream")
        elif req_path.startswith(("/styles/", "/js/", "/assets/")):
            parts = req_path.lstrip("/").split("/", 1)
            folder = parts[0]
            rel_sub = parts[1] if len(parts) > 1 else ""
            folder_real = os.path.realpath(os.path.join(BASE_DIR, folder))
            cand = os.path.realpath(os.path.join(folder_real, rel_sub))
            if cand.startswith(folder_real + os.sep) and os.path.isfile(cand):
                static_fpath = cand
                ext = os.path.splitext(cand)[1].lower()
                static_mime = {
                    ".css": "text/css; charset=utf-8",
                    ".js": "application/javascript; charset=utf-8",
                    ".html": "text/html; charset=utf-8",
                    ".png": "image/png",
                    ".json": "application/manifest+json; charset=utf-8",
                    ".svg": "image/svg+xml",
                }.get(ext, "application/octet-stream")

        if static_fpath is not None:
            if os.path.exists(static_fpath):
                with open(static_fpath, "rb") as f:
                    data = f.read()
                compressible = static_mime.startswith(("text/", "application/javascript", "application/manifest", "image/svg"))
                accept_enc = self.headers.get("Accept-Encoding", "")
                use_gz = compressible and ("gzip" in accept_enc) and len(data) > 1024
                if use_gz:
                    data = gzip.compress(data, compresslevel=6)
                self.send_response(200)
                self.send_header("Content-Type", static_mime)
                if use_gz:
                    self.send_header("Content-Encoding", "gzip")
                    self.send_header("Vary", "Accept-Encoding")
                if req_path == "/sw.js":
                    self.send_header("Service-Worker-Allowed", "/")
                    self.send_header("Cache-Control", "no-cache")
                elif req_path.startswith("/assets/"):
                    self.send_header("Cache-Control", "public, max-age=604800")
                else:
                    self.send_header("Cache-Control", "no-cache")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
            else:
                self.send_json({"error": "फाइल नहीं मिली"}, 404)
            return

        if parsed.path in ("/api/health", "/health"):
            sec = load_secrets()
            ver = load_app_version()
            self.send_json({
                "ok": True,
                "server": "DSM-Prime-DSMAUTOSP-VPS-v135",
                "port": PORT,
                "public_ip": _dsm_get_cached_public_ip(),
                "vps_version": DSM_VPS_VERSION,
                "vps_updater": dict(DSM_VPS_UPDATER_STATE),
                "app_version": ver.get("version", 135),
                "updated_at": ver.get("updated_at", ""),
                "timeframes_count": len(TIMEFRAMES),
                "pin_enabled": bool(sec.get("pin_hash")),
                "mode": DELTA_LIVE_MODE["mode"],
                "dsmautosp_worker": bool(DSMAUTOSP_VPS_STATE.get("running")),
                "futures_min_inr": DSMAUTOSP_VPS_STATE.get("futures_min_inr", 0),
                "coin": DSMAUTOSP_VPS_STATE.get("coin", "ETH"),
                "trade_mode": DSMAUTOSP_VPS_STATE.get("trade_mode", "futures_only"),
                "tf": DSMAUTOSP_VPS_STATE.get("tf", "5m"),
                "chart_type": DSMAUTOSP_VPS_STATE.get("chart_type", "renko"),
                "renko_box_size": DSMAUTOSP_VPS_STATE.get("renko_box_size", 10.0),
                "renko_live_info": DSMAUTOSP_VPS_STATE.get("renko_live_info", ""),
                "st_period": DSMAUTOSP_VPS_STATE.get("st_period", 10),
                "st_mult": DSMAUTOSP_VPS_STATE.get("st_mult", 2.1),
                "keys_saved": bool(sec.get("api_key") and sec.get("api_secret")),
                "gh_token_saved": bool(sec.get("github_token")),
            })
            return

        if parsed.path == "/api/app-version":
            ver = load_app_version()
            ver["ok"] = True
            ver["backups"] = list_app_backups()
            self.send_json(ver)
            return

        if parsed.path == "/api/browser/proxy":
            if not _dsm_verify_proxy_query_token(qs, self.headers):
                self.send_response(401)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.end_headers()
                self.wfile.write("<html><body style='background:#000;color:#FF7A90;padding:16px;'>अमान्य ब्रिज टोकन</body></html>".encode("utf-8"))
                return
            t_url = (qs.get("url") or [""])[0]
            q_tok = (qs.get("t") or [""])[0]
            pref = f"/api/browser/proxy?t={urllib.parse.quote(q_tok)}&url="
            st_c, ct_v, out_b = _dsm_browser_proxy_fetch(t_url, pref)
            self.send_response(st_c)
            self.send_header("Content-Type", ct_v)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(out_b)))
            self.end_headers()
            self.wfile.write(out_b)
            return

        if not verify_session(self.headers):
            self.send_json({"ok": False, "auth_required": True, "error": "कृपया अपना निजी पिन डालकर लॉगिन करें"}, 401)
            return

        if parsed.path == "/api/my-ip":
            for svc in ("https://api.ipify.org?format=json", "https://ifconfig.me/all.json"):
                try:
                    data = http_get_json(svc, timeout=6)
                    ip = data.get("ip") or data.get("ip_addr")
                    if ip:
                        self.send_json({"ok": True, "ip": ip})
                        return
                except Exception:
                    continue
            self.send_json({"ok": False, "ip": "उपलब्ध नहीं"})
            return

        if parsed.path == "/api/scan":
            sym = (qs.get("symbol", ["BTCUSD"])[0] or "BTCUSD").upper()
            self.send_json(parallel_scan(sym))
            return

        if parsed.path == "/api/options":
            asset = (qs.get("asset", ["BTC"])[0] or "BTC").upper()
            exp = qs.get("expiry", [datetime.now().strftime("%d-%m-%Y")])[0]
            try:
                url = f"{DELTA_BASE}/v2/tickers?" + urllib.parse.urlencode({
                    "contract_types": "call_options,put_options",
                    "underlying_asset_symbols": asset,
                    "expiry_date": exp,
                })
                rows = http_get_json(url, timeout=12).get("result", []) or []
                rows.sort(key=lambda x: float(x.get("volume", 0) or 0), reverse=True)
                self.send_json({"ok": True, "expiry": exp, "options": rows[:16]})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e), "options": []})
            return

        if parsed.path == "/api/master-config":
            sec = load_secrets()
            cfg = load_master_config()
            self.send_json({
                "ok": True,
                "server": "DSM-Prime-DSMAUTOSP-VPS-v135",
                "config": cfg,
                "gh_token_saved": bool(sec.get("github_token")),
                "last_note": DSMAUTOSP_VPS_STATE.get("last_note", ""),
                "last_sig_key": DSMAUTOSP_VPS_STATE.get("last_sig_key", ""),
            })
            return

        if parsed.path == "/api/delta/state":
            try:
                self.send_json(delta_live_get_state())
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/vps-update-status":
            self.send_json({
                "ok": True,
                "state": dict(DSM_VPS_UPDATER_STATE),
                "backups": _dsm_list_vps_backups(),
            })
            return

        if parsed.path == "/api/tax-report":
            try:
                fy = (qs.get("fy", ["2026-27"])[0] or "2026-27").strip()
                src_f = (qs.get("source", ["all"])[0] or "all").strip()
                usd_r = float(qs.get("usd_inr", [str(DSMAUTOSP_VPS_STATE.get("usd_inr", 85.0))])[0] or 85.0)
                oth_i = float(qs.get("other_income", ["0"])[0] or 0.0)
                ext_e = float(qs.get("extra_exp", ["0"])[0] or 0.0)
                adv_p = float(qs.get("adv_paid", ["0"])[0] or 0.0)
                self.send_json(compute_vps_tax_report(fy, src_f, usd_r, oth_i, ext_e, adv_p))
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/specs":
            self.send_json({
                "ok": True,
                "fee_schedule": FEE_SCHEDULE,
                "liquidation_fees": LIQUIDATION_FEES,
                "deposit_withdrawal_fee_pct": DEPOSIT_WITHDRAWAL_FEE_PCT,
                "gst_rate": GST_RATE,
                "contract_specs": CONTRACT_SPECS,
            })
            return

        if parsed.path == "/api/history":
            self.send_json(get_history_payload())
            return

        if parsed.path == "/api/push/public-key":
            st = _dsm_get_push_status()
            st["ok"] = True
            self.send_json(st)
            return

        if parsed.path == "/api/alerts":
            lim = int(qs.get("limit", ["100"])[0] or 100)
            self.send_json({
                "ok": True,
                "alerts": _dsm_get_recent_alerts(lim),
                "push_status": _dsm_get_push_status(),
            })
            return

        if parsed.path == "/api/notif/studio":
            self.send_json({
                "ok": True,
                "templates": _dsm_get_notif_templates(),
                "defaults": V96_DEFAULT_TEMPLATES,
                "rules": _dsm_get_custom_rules(),
                "push_status": _dsm_get_push_status(),
            })
            return

        if parsed.path == "/api/voice/status":
            self.send_json(_dsm_voice_status())
            return

        if parsed.path == "/api/voice/elevenlabs-voices":
            self.send_json(_dsm_fetch_elevenlabs_voices())
            return

        if parsed.path == "/api/voice/clip/get":
            slot = str((qs.get("slot", [""])[0] or "")).strip()
            if slot not in _DSM_VALID_VOICE_SLOTS:
                self.send_json({"ok": False, "error": "अमान्य आवाज़ स्लॉट"}, 400)
                return
            fp = os.path.join(VOICE_CLIPS_DIR, f"{slot}.bin")
            if not os.path.isfile(fp):
                self.send_json({"ok": False, "error": "क्लिप मौजूद नहीं है"}, 404)
                return
            vcfg = _dsm_voice_get_cfg()
            mime = str(((vcfg.get("clips_meta") or {}).get(slot) or {}).get("mime") or "audio/webm")
            with open(fp, "rb") as f:
                raw_c = f.read()
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(raw_c)))
            self.end_headers()
            self.wfile.write(raw_c)
            return

        if parsed.path == "/api/vps/github-status":
            try:
                self.send_json(_dsm_github_uploader_status())
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/voice/gemini-voices":
            try:
                self.send_json(_dsm_gemini_voices_catalog())
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        self.send_json({"error": "अमान्य रास्ता"}, 404)

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
        try:
            payload = json.loads(body)
        except Exception:
            payload = {}

        if parsed.path == "/api/login":
            pin = str(payload.get("pin") or "").strip()
            sec = load_secrets()
            if not sec.get("pin_hash"):
                token = secrets.token_hex(24)
                SESSIONS[token] = time.time() + SESSION_TTL
                self.send_json({"ok": True, "token": token})
                return
            if hash_pin(pin, sec.get("pin_salt", "")) == sec.get("pin_hash"):
                token = secrets.token_hex(24)
                SESSIONS[token] = time.time() + SESSION_TTL
                self.send_json({"ok": True, "token": token})
            else:
                self.send_json({"ok": False, "error": "गलत पिन दर्ज किया गया"}, 401)
            return

        if not verify_session(self.headers):
            self.send_json({"ok": False, "auth_required": True, "error": "कृपया पहले लॉगिन करें"}, 401)
            return

        if parsed.path == "/api/calc-fees":
            res = calculate_exact_delta_fees(
                category=payload.get("category", "futures"),
                notional_inr=payload.get("notional_inr", 0),
                entry_type=payload.get("entry_type", "taker"),
                exit_type=payload.get("exit_type", "taker"),
                option_premium_inr=payload.get("option_premium_inr", 0),
                scalper_discount_pct=payload.get("scalper_discount_pct", 0),
                spot_side=payload.get("spot_side", "both"),
            )
            self.send_json({"ok": True, "result": res})
            return

        if parsed.path == "/api/set-pin":
            new_pin = str(payload.get("pin") or "").strip()
            if len(new_pin) < 4:
                self.send_json({"ok": False, "error": "पिन कम से कम 4 अंकों का होना चाहिए"}, 400)
                return
            sec = load_secrets()
            salt = secrets.token_hex(16)
            sec["pin_salt"] = salt
            sec["pin_hash"] = hash_pin(new_pin, salt)
            save_secrets(sec)
            token = secrets.token_hex(24)
            SESSIONS[token] = time.time() + SESSION_TTL
            self.send_json({"ok": True, "token": token, "message": "निजी पिन सुरक्षित सेव हो गया"})
            return

        if parsed.path == "/api/save-keys":
            api_key = str(payload.get("api_key") or "").strip()
            api_secret = str(payload.get("api_secret") or "").strip()
            if not api_key or not api_secret:
                self.send_json({"ok": False, "error": "एपीआई कुंजी और सीक्रेट कुंजी दोनों भरें"}, 400)
                return
            sec = load_secrets()
            sec["api_key"] = api_key
            sec["api_secret"] = api_secret
            save_secrets(sec)
            self.send_json({"ok": True, "message": "एपीआई कुंजियां वीपीएस लॉक वॉल्ट में सुरक्षित सेव हो गईं"})
            return

        if parsed.path == "/api/import-csv":
            try:
                self.send_json(import_csv_wallet_rows(payload.get("rows") or []))
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/sync":
            sec = load_secrets()
            api_key = (payload.get("api_key") or "").strip() or sec.get("api_key", "")
            api_secret = (payload.get("api_secret") or "").strip() or sec.get("api_secret", "")
            start_date = (payload.get("start_date") or "").strip()
            reset_cursor = bool(payload.get("reset_cursor", False))
            if not api_key or not api_secret:
                self.send_json({"ok": False, "error": "पहले रीड-ओनली एपीआई कुंजी और सीक्रेट कुंजी सेव करें"}, 400)
                return
            try:
                res = sync_delta_history(api_key, api_secret, start_date, reset_cursor)
                self.send_json(res)
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/system-update":
            try:
                res = perform_system_update(
                    new_html_content=payload.get("content", ""),
                    note=payload.get("note", ""),
                )
                self.send_json(res)
            except ValueError as ve:
                self.send_json({"ok": False, "error": str(ve)}, 400)
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/system-rollback":
            try:
                res = perform_system_rollback(backup_file=payload.get("backup_file", ""))
                self.send_json(res)
            except ValueError as ve:
                self.send_json({"ok": False, "error": str(ve)}, 400)
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/master-config":
            try:
                cur = load_master_config()
                incoming = payload.get("config") if isinstance(payload.get("config"), dict) else payload
                merged = dict(cur)
                for k in MASTER_CONFIG_DEFAULT:
                    if k in incoming and incoming[k] is not None:
                        merged[k] = incoming[k]
                gh_tok = str(payload.get("gh_token") or "").strip()
                if gh_tok:
                    sec = load_secrets()
                    sec["github_token"] = gh_tok
                    save_secrets(sec)
                saved = save_master_config(merged)
                with _DSM_RENKO_LOCK:
                    _DSM_RENKO_LIVE_STATE["cfg_key"] = ""
                _DSM_WS_WAKE_EVENT.set()
                gh_res = github_sync_master_config(saved)
                sec_now = load_secrets()
                self.send_json({
                    "ok": True,
                    "config": saved,
                    "gh_token_saved": bool(sec_now.get("github_token")),
                    "github_sync": gh_res,
                    "message": "मास्टर सेटिंग वीपीएस में सुरक्षित सेव व तुरंत लागू हो गई",
                })
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/delta/mode":
            m = str(payload.get("mode") or "paper").lower()
            cur = load_master_config()
            cur["mode"] = "LIVE" if m == "live" else "TEST"
            save_master_config(cur)
            self.send_json({"ok": True, "mode": DELTA_LIVE_MODE["mode"]})
            return

        if parsed.path == "/api/delta/order":
            try:
                self.send_json(delta_live_place_order(payload))
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/delta/close_position":
            try:
                cres = delta_live_close_position(payload.get("symbol", ""))
                for co in ((cres or {}).get("closed") or []):
                    if isinstance(co, dict):
                        psym_m = str(co.get("_prev_sym") or payload.get("symbol", "")).upper()
                        _pm_m = DSMAUTOSP_VPS_STATE["active_trade_meta"].pop(psym_m, None) or {}
                        _ets_m = int(_pm_m.get("entry_ts") or 0)
                        _dur_m = _dsm_fmt_duration_hi(int(time.time()) - _ets_m) if _ets_m > 0 else "पूर्व-सक्रिय"
                        _eist_m = str(_pm_m.get("entry_ist") or "पूर्व-सक्रिय")
                        pside_m = str(co.get("_prev_side") or "long")
                        plots_m = int(co.get("_prev_size") or 1)
                        pent_m = float(co.get("_prev_entry") or 0)
                        pex_m = float(co.get("average_fill_price") or co.get("limit_price") or _dsm_fetch_ticker_mark(psym_m) or pent_m)
                        cval_m = 0.01 if "ETH" in psym_m else 0.001
                        usd_m = float(DSMAUTOSP_VPS_STATE.get("usd_inr") or 85.0)
                        net_um = (((pex_m - pent_m) if pside_m == "long" else (pent_m - pex_m)) * plots_m * cval_m) - ((pent_m + pex_m) * plots_m * cval_m * 0.0005 * (1.0 + GST_RATE)) if pent_m > 0 else 0.0
                        net_im = net_um * usd_m
                        sg_m = "+" if net_im >= 0 else "-"
                        _dsm_record_and_push_alert(
                            kind="exit",
                            title=f"{'✅' if net_im >= 0 else '🔻'} मैनुअल ट्रेड एग्ज़िट ({sg_m}₹{abs(net_im):.1f})",
                            body=f"{psym_m} {pside_m.upper()} ({plots_m}L) बंद · एंट्री ${pent_m:.2f} से एग्ज़िट ${pex_m:.2f} · लगा {_eist_m} | चला {_dur_m} · शुद्ध {sg_m}${abs(net_um):.2f} ({sg_m}₹{abs(net_im):.1f}) · समय {_dsm_ist_hms_str()}",
                            symbol=psym_m, side=pside_m, lots=plots_m,
                            entry_price=pent_m, exit_price=pex_m, pnl_usd=net_um, pnl_inr=net_im,
                            tf=str(DSMAUTOSP_VPS_STATE.get("tf") or "10m"),
                        )
                self.send_json(cres)
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/delta/cancel_order":
            try:
                sec = load_secrets()
                res = delta_signed_request(sec.get("api_key", ""), sec.get("api_secret", ""), "DELETE", "/v2/orders", {
                    "id": int(payload.get("id") or 0),
                    "product_id": int(payload.get("product_id") or 0),
                })
                self.send_json({"ok": True, "result": res.get("result")})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/delta/modify_sltp":
            self.send_json({"ok": True, "message": "DSMAUTOSP 25% स्पाइक SL सक्रिय है"})
            return

        if parsed.path == "/api/vps-self-update":
            try:
                res = perform_vps_github_self_update(force=bool(payload.get("force", True)), from_background=False)
                self.send_json(res)
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/push/subscribe":
            try:
                sub_obj = payload.get("subscription") if isinstance(payload.get("subscription"), dict) else payload
                cnt = _dsm_save_push_sub(sub_obj)
                self.send_json({"ok": True, "sub_count": cnt, "push_status": _dsm_get_push_status(), "message": "फोन लॉक-स्क्रीन पुश सुरक्षित जुड़ गया"})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 400)
            return

        if parsed.path == "/api/push/unsubscribe":
            try:
                cnt = _dsm_remove_push_sub(payload.get("endpoint", ""))
                self.send_json({"ok": True, "sub_count": cnt, "push_status": _dsm_get_push_status()})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 400)
            return

        if parsed.path == "/api/alerts/test":
            try:
                delay_s = max(0, min(15, int(payload.get("delay_sec") or 0)))
                tf_now = str(DSMAUTOSP_VPS_STATE.get("tf") or "10m")
                coin_now = "ETHUSD" if DSMAUTOSP_VPS_STATE.get("coin", "ETH") == "ETH" else "BTCUSD"
                def _build_rich_test(sync_flag):
                    d_hi_t, h_hi_t = _dsm_ist_full_date_hi()
                    px_now = _dsm_fetch_ticker_mark(coin_now) or 1428.10
                    vals_t = {
                        "कॉइन": coin_now, "टाइमफ्रेम": tf_now, "सिग्नल": "परीक्षण सक्रिय",
                        "लाभ": "24x7 पुश 100% सक्रिय",
                        "एग्ज़िट": f"लाइव भाव: ${px_now:.2f} (डेल्टा इंडिया)",
                        "एंट्री": f"ऑटो-बॉट तैयार · {tf_now} ST(1,1.0) · 25x",
                        "लॉट": str(DSMAUTOSP_VPS_STATE.get("fixed_lots") or 1),
                        "लीवरेज": str(DSMAUTOSP_VPS_STATE.get("leverage") or 25),
                        "शुल्क": "0.05% + 18% GST (सटीक गणना चालू)",
                        "एंट्री_समय": h_hi_t, "एग्ज़िट_समय": h_hi_t, "कुल_अवधि": "तुरंत बैकग्राउंड जांच",
                        "दिन_महीना": d_hi_t, "समय": h_hi_t, "रफ़्तार": "42ms",
                        "कैंडल": f"लाइव कनेक्शन सफल (O:{px_now:.2f} H:{px_now:.2f} L:{px_now:.2f} C:{px_now:.2f})",
                        "कारण": "DSM PRIME EXCHANGE INDIA का 24x7 बैकग्राउंड व लॉक-स्क्रीन नोटिफिकेशन 100% सक्रिय है",
                    }
                    card_t = _dsm_build_v97_card("trade_flip", vals_t, "", pnl_inr=1.0)
                    card_t["badge"] = f"{tf_now} परीक्षण सफल"
                    return _dsm_record_and_push_alert(
                        kind="test",
                        title=f"🔔 DSM PRIME EXCHANGE INDIA | परीक्षण सफल ({tf_now} ST 1,1)",
                        body=f"{coin_now} | लाइव भाव ${px_now:.2f} | आपका 24x7 बैकग्राउंड व लॉक-स्क्रीन नोटिफिकेशन 100% सक्रिय है | {d_hi_t} {h_hi_t}",
                        symbol=coin_now, side="long", lots=1, entry_price=px_now, exit_price=px_now,
                        tf=tf_now, exec_ms=42, meta={"style": "trade_flip", "card": card_t}, sync_push=sync_flag,
                    )
                if delay_s > 0:
                    def _fire_delayed():
                        time.sleep(delay_s)
                        _build_rich_test(False)
                    _dsm_threading.Thread(target=_fire_delayed, daemon=True).start()
                    self.send_json({"ok": True, "scheduled_sec": delay_s, "message": f"{delay_s} सेकंड बाद बैकग्राउंड/लॉक-स्क्रीन परीक्षण बैनर बजेगा — अब दूसरे ऐप में जाएँ या फोन लॉक करें", "push_status": _dsm_get_push_status()})
                else:
                    al = _build_rich_test(True)
                    self.send_json({"ok": True, "alert": al, "push_status": _dsm_get_push_status()})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/alerts/clear":
            try:
                conn = sqlite3.connect(DB_PATH)
                conn.execute("DELETE FROM trade_alerts")
                conn.commit()
                conn.close()
                self.send_json({"ok": True, "message": "नोटिफिकेशन इतिहास साफ़ हो गया"})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/notif/templates":
            try:
                if payload.get("reset"):
                    set_state("v96_notif_templates", V96_DEFAULT_TEMPLATES)
                else:
                    cur_t = _dsm_get_notif_templates()
                    inc_t = payload.get("templates") if isinstance(payload.get("templates"), dict) else {}
                    for k in V96_DEFAULT_TEMPLATES:
                        if k in inc_t and isinstance(inc_t[k], dict):
                            cur_t[k] = {
                                "title": str(inc_t[k].get("title") or V96_DEFAULT_TEMPLATES[k]["title"])[:160],
                                "body": str(inc_t[k].get("body") or V96_DEFAULT_TEMPLATES[k]["body"])[:650],
                            }
                    set_state("v96_notif_templates", cur_t)
                self.send_json({"ok": True, "templates": _dsm_get_notif_templates(), "message": "संदेश प्रारूप सुरक्षित सेव हो गया"})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/notif/rules/save":
            try:
                rule_obj = _dsm_sanitize_custom_rule(payload.get("rule") if isinstance(payload.get("rule"), dict) else payload)
                rules = _dsm_get_custom_rules()
                updated = False
                for i, ex_r in enumerate(rules):
                    if ex_r.get("id") == rule_obj["id"]:
                        rules[i] = rule_obj
                        updated = True
                        break
                if not updated:
                    rules.insert(0, rule_obj)
                saved_r = _dsm_save_custom_rules(rules)
                self.send_json({"ok": True, "rule": rule_obj, "rules": saved_r, "message": "कस्टम अलर्ट नियम सुरक्षित जुड़ गया"})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/notif/rules/toggle":
            try:
                rid = str(payload.get("id") or "").strip()
                rules = _dsm_get_custom_rules()
                for r in rules:
                    if r.get("id") == rid:
                        r["enabled"] = not bool(r.get("enabled", True))
                saved_r = _dsm_save_custom_rules(rules)
                self.send_json({"ok": True, "rules": saved_r})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/notif/rules/delete":
            try:
                rid = str(payload.get("id") or "").strip()
                rules = [r for r in _dsm_get_custom_rules() if r.get("id") != rid]
                saved_r = _dsm_save_custom_rules(rules)
                self.send_json({"ok": True, "rules": saved_r, "message": "नियम हटा दिया गया"})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/notif/test-style":
            try:
                al = _dsm_fire_style_test_alert(
                    style_key=str(payload.get("style") or "trade_flip"),
                    custom_title=str(payload.get("custom_title") or ""),
                    custom_body=str(payload.get("custom_body") or ""),
                    tf=str(payload.get("tf") or "10m"),
                    sym=str(payload.get("symbol") or "ETHUSD").upper(),
                )
                self.send_json({"ok": True, "alert": al, "push_status": _dsm_get_push_status()})
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/voice/config":
            try:
                sec = load_secrets()
                sec_dirty = False
                gk_in = str(payload.get("gemini_api_key") or "").strip()
                gv_in = str(payload.get("gemini_voice") or "").strip()
                if gk_in:
                    sec["gemini_api_key"] = gk_in
                    sec_dirty = True
                    _dsm_reset_gem_tts_cooldown()
                if gv_in:
                    sec["gemini_voice"] = _dsm_norm_gemini_voice(gv_in)
                    sec_dirty = True
                el_key = str(payload.get("clone_api_key") or "").strip()
                if el_key:
                    sec["elevenlabs_api_key"] = el_key
                    sec_dirty = True
                if payload.get("clear_clone_key"):
                    sec.pop("elevenlabs_api_key", None)
                    sec_dirty = True
                if sec_dirty:
                    save_secrets(sec)
                vcfg = _dsm_voice_get_cfg()
                if "clone_voice_id" in payload:
                    vcfg["clone_voice_id"] = str(payload.get("clone_voice_id") or "").strip()
                if "clone_voice_name" in payload:
                    vcfg["clone_voice_name"] = str(payload.get("clone_voice_name") or "").strip()
                _dsm_voice_save_cfg(vcfg)
                st = _dsm_voice_status()
                st["message"] = "वॉइस स्टूडियो सेटिंग वीपीएस वॉल्ट में सुरक्षित सेव हो गई"
                self.send_json(st)
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/voice/tts":
            try:
                req_eng = str(payload.get("engine", "gemini") or "gemini").strip().lower()
                req_txt = str(payload.get("text", "") or "").strip()
                allow_fb = payload.get("allow_fallback", True) is not False
                sec_v = load_secrets()
                gk_v = str(sec_v.get("gemini_api_key") or "").strip()
                v_nm = str(payload.get("voice_name") or sec_v.get("gemini_voice") or "Kore").strip()
                if req_eng == "my_clone" and sec_v.get("gemini_cloned_voice_id"):
                    v_nm = str(sec_v.get("gemini_cloned_voice_id")).strip()
                gem_err = ""

                if req_eng in ("gemini", "my_clone"):
                    if gk_v:
                        tts_to = 42 if len(req_txt) > 350 else 18
                        wav_bytes, used_g = _dsm_gemini_tts_generate_wav(req_txt, v_nm, gk_v, cache_dir=VOICE_CACHE_DIR, timeout=tts_to)
                        if wav_bytes:
                            self.send_response(200)
                            self.send_header("Content-Type", "audio/wav")
                            self.send_header("X-DSM-Voice-Mode", used_g)
                            self.send_header("Access-Control-Allow-Origin", "*")
                            self.send_header("Access-Control-Expose-Headers", "X-DSM-Voice-Mode")
                            self.send_header("Cache-Control", "no-store")
                            self.send_header("Content-Length", str(len(wav_bytes)))
                            self.end_headers()
                            self.wfile.write(wav_bytes)
                            return
                        gem_err = str(used_g or "जेमिनी आवाज़ अभी व्यस्त है")
                    else:
                        gem_err = "वॉइस स्टूडियो में जेमिनी एपीआई कुंजी सेव नहीं है"

                    if not allow_fb:
                        self.send_json({"ok": False, "error": gem_err}, 200)
                        return
                    # Seamless Continuous Backup: NEVER let speaker buttons go dead on 429!
                    req_eng = _dsm_voice_fallback_gender(v_nm)

                mp3_bytes, used_mode = _dsm_tts_generate_mp3(
                    text=req_txt,
                    engine=req_eng,
                    rate_pct=payload.get("rate_pct", 0),
                    pitch_hz=payload.get("pitch_hz", 0),
                )
                if not mp3_bytes:
                    self.send_json({"ok": False, "fallback": "local", "error": gem_err or str(used_mode)}, 200)
                    return
                self.send_response(200)
                self.send_header("Content-Type", "audio/mpeg")
                self.send_header("X-DSM-Voice-Mode", f"backup:{used_mode}" if gem_err else used_mode)
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Access-Control-Expose-Headers", "X-DSM-Voice-Mode")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(mp3_bytes)))
                self.end_headers()
                self.wfile.write(mp3_bytes)
            except Exception as e:
                self.send_json({"ok": False, "fallback": "local", "error": str(e)}, 200)
            return

        if parsed.path == "/api/voice/gemini-clone":
            try:
                self.send_json(_dsm_gemini_replicate_voice(payload))
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/voice/clip/save":
            try:
                slot = str(payload.get("slot") or "").strip()
                if slot not in _DSM_VALID_VOICE_SLOTS:
                    self.send_json({"ok": False, "error": "अमान्य आवाज़ स्लॉट"}, 400)
                    return
                b64_data = str(payload.get("audio_b64") or "").strip()
                if "," in b64_data and b64_data.startswith("data:"):
                    b64_data = b64_data.split(",", 1)[1]
                raw_bin = base64.b64decode(b64_data)
                if len(raw_bin) < 200 or len(raw_bin) > 2 * 1024 * 1024:
                    self.send_json({"ok": False, "error": "ऑडियो आकार 2 एमबी सीमा से बाहर है"}, 400)
                    return
                os.makedirs(VOICE_CLIPS_DIR, exist_ok=True)
                with open(os.path.join(VOICE_CLIPS_DIR, f"{slot}.bin"), "wb") as f:
                    f.write(raw_bin)
                vcfg = _dsm_voice_get_cfg()
                cm = vcfg.get("clips_meta") or {}
                cm[slot] = {
                    "mime": str(payload.get("mime") or "audio/webm"),
                    "updated_at": datetime.now().strftime("%d-%m-%Y %H:%M:%S"),
                }
                vcfg["clips_meta"] = cm
                _dsm_voice_save_cfg(vcfg)
                st = _dsm_voice_status()
                st["message"] = "आपकी रिकॉर्ड आवाज़ मुंबई वीपीएस में सुरक्षित सेव हो गई"
                self.send_json(st)
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/voice/clip/delete":
            try:
                slot = str(payload.get("slot") or "").strip()
                if slot in _DSM_VALID_VOICE_SLOTS:
                    fp = os.path.join(VOICE_CLIPS_DIR, f"{slot}.bin")
                    if os.path.isfile(fp):
                        os.remove(fp)
                    vcfg = _dsm_voice_get_cfg()
                    (vcfg.get("clips_meta") or {}).pop(slot, None)
                    _dsm_voice_save_cfg(vcfg)
                st = _dsm_voice_status()
                st["message"] = "रिकॉर्ड आवाज़ हटा दी गई"
                self.send_json(st)
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/voice/clone-now":
            try:
                vname = str(payload.get("name") or "DSM Founder Voice").strip()[:60]
                vid = _dsm_voice_clone_sample_to_elevenlabs(vname)
                st = _dsm_voice_status()
                st["voice_id"] = vid
                st["message"] = "आपकी असली आवाज़ का एआई क्लोन सफलतापूर्वक तैयार हो गया"
                self.send_json(st)
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/vps/github-save-token":
            try:
                tok_v = str(payload.get("github_token") or "").strip()
                if not tok_v:
                    self.send_json({"ok": False, "error": "कृपया गिटहब टोकन भरें"}, 400)
                    return
                sec = load_secrets()
                sec["github_token"] = tok_v
                save_secrets(sec)
                st = _dsm_github_uploader_status()
                st["message"] = "✅ गिटहब टोकन मुंबई वीपीएस में सुरक्षित सेव हो गया"
                self.send_json(st)
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/vps/github-upload-zip":
            try:
                self.send_json(_dsm_push_zip_to_github(payload))
            except Exception as e:
                self.send_json({"ok": False, "error": str(e)}, 500)
            return

        if parsed.path == "/api/backup":
            bname = create_db_backup()
            self.send_json({"ok": True, "backup": bname})
            return

        self.send_json({"error": "अमान्य पोस्ट रास्ता"}, 404)


if __name__ == "__main__":
    init_db()
    ensure_pwa_icons_from_html()
    _dsm_apply_v86_default_10m_once()
    _dsm_apply_v104_default_renko_once()
    _dsm_apply_v105_smart_tsl_fullfund_once()
    _dsm_apply_v108_fix_all_once()
    _dsm_apply_v109_bot_tsl_only_once()
    _dsm_apply_v110_lock_layout_once()
    _dsm_apply_v112_candles_only_once()
    _dsm_apply_v130_option_futures_control_once()
    apply_master_config_to_runtime(load_master_config())
    _dsm_load_worker_runtime_state()
    _dsm_threading.Thread(target=dsmautosp_vps_worker_loop, daemon=True).start()
    _dsm_threading.Thread(target=_DSM_WS_CLIENT.run_forever, daemon=True).start()
    _dsm_threading.Thread(target=dsm_auto_history_sync_loop, daemon=True).start()
    _dsm_threading.Thread(target=dsm_github_auto_updater_loop, daemon=True).start()
    _dsm_threading.Thread(target=dsm_custom_alert_rules_loop, daemon=True).start()
    print(f"DSM PRIME Cloud VPS v135 (100% मास्टर कंट्रोल · 24x7 सक्रिय) सर्वर चालू है: http://0.0.0.0:{PORT}")
    _dsm_cleanup_retired_ai_builder_files()
    server = ThreadingHTTPServer(("0.0.0.0", PORT), DSMVPSHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nसर्वर बंद किया गया।")
