#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DSM PRIME EXCHANGE INDIA — Isolated AI Builder Studio Engine (v113)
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
import urllib.request
import urllib.parse
import urllib.error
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
    {"id": "gemini-2.5-flash", "label": "जेमिनी 2.5 फ्लैश (तेज़ व मुफ़्त स्तर हेतु श्रेष्ठ)"},
    {"id": "gemini-2.5-pro", "label": "जेमिनी 2.5 प्रो (गहरी कोडिंग व बड़े बदलाव)"},
    {"id": "gemini-2.0-flash", "label": "जेमिनी 2.0 फ्लैश (हल्का व तेज़)"},
]

_TREE_CACHE = {"key": "", "ts": 0.0, "files": []}
_MODELS_CACHE = {"ts": 0.0, "models": []}
_PENDING_DRAFTS = {}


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
        "User-Agent": "DSM-Prime-AI-Builder/113",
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
        "User-Agent": "DSM-Prime-AI-Builder/113",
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
        # Sort preferred flash/pro models to top
        def _rank(item):
            s = item["id"].lower()
            if "2.5-flash" in s and "lite" not in s and "preview" not in s:
                return 0
            if "2.5-pro" in s and "preview" not in s:
                return 1
            if "flash" in s:
                return 2
            if "pro" in s:
                return 3
            return 4
        found.sort(key=_rank)
        _MODELS_CACHE.update({"ts": time.time(), "models": found[:18]})
        return list(_MODELS_CACHE["models"])
    return list(DEFAULT_MODELS)


def gemini_generate_raw(api_key, model_id, system_text, user_text, timeout=90):
    mid = str(model_id or "gemini-2.5-flash").strip().replace("models/", "")
    url = f"{GEMINI_API_BASE}/models/{urllib.parse.quote(mid)}:generateContent"
    payload = {
        "systemInstruction": {"parts": [{"text": system_text}]},
        "contents": [{"role": "user", "parts": [{"text": user_text}]}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
            "maxOutputTokens": 16384,
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "DSM-Prime-AI-Builder/113",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            res = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as he:
        eb = ""
        try:
            eb = he.read().decode("utf-8", errors="ignore")[:320]
        except Exception:
            pass
        if he.code == 429:
            raise RuntimeError("जेमिनी एपीआई मुफ़्त सीमा (429) अभी भर गई है — 1 मिनट बाद पुनः प्रयास करें या हल्का फ्लैश मॉडल चुनें")
        if he.code in (401, 403):
            raise RuntimeError("जेमिनी एपीआई कुंजी अमान्य या अवरुद्ध है — कुंजी वॉल्ट में सही कुंजी जाँचें")
        raise RuntimeError(f"जेमिनी HTTP {he.code}: {eb}")
    cands = res.get("candidates") or []
    if not cands:
        raise RuntimeError("जेमिनी से कोई उत्तर प्राप्त नहीं हुआ")
    parts = ((cands[0].get("content") or {}).get("parts") or [])
    txt = "".join(str(p.get("text") or "") for p in parts).strip()
    return txt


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
        "default_model": str(sec.get("gemini_model") or "gemini-2.5-flash"),
        "models": list(_MODELS_CACHE["models"] or DEFAULT_MODELS),
        "snapshots": list_snapshots(base_dir),
        "history": _load_history(base_dir)[:15],
    }


def save_vault_config(payload, base_dir, load_secrets_fn, save_secrets_fn, load_master_cfg_fn, save_master_cfg_fn):
    sec = load_secrets_fn()
    gk = str(payload.get("gemini_api_key") or "").strip()
    gt = str(payload.get("github_token") or "").strip()
    gm = str(payload.get("gemini_model") or "").strip()
    if gk:
        sec["gemini_api_key"] = gk
    if gt:
        sec["github_token"] = gt
    if gm:
        sec["gemini_model"] = gm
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


def generate_ai_plan(payload, base_dir, load_secrets_fn, load_master_cfg_fn):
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
    model_id = str(payload.get("model") or sec.get("gemini_model") or "gemini-2.5-flash").strip()
    mode = str(payload.get("mode") or "new_module").strip().lower()
    target_files = payload.get("target_files") if isinstance(payload.get("target_files"), list) else []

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
        "2. नया फीचर जोड़ते समय हमेशा एक अलग नई फाइल (जैसे 38_custom_feature.js) बनाएँ और index.html में केवल 1 <script defer src=\"./38_custom_feature.js\"></script> जोड़ने हेतु 'edits' (find/replace) दें — कभी भी पूरी index.html दोबारा न लिखें!\n"
        "3. मौजूदा बड़ी फाइल बदलते समय 'action':'edit' के साथ सटीक 'edits': [{'find':'...','replace':'...'}] दें; नई या छोटी फाइल (<400 पंक्तियाँ) के लिए 'action':'create' या 'replace_full' के साथ पूरा 'content' दें।\n"
        "4. केवल शुद्ध JSON लौटाएँ इस सटीक ढाँचे में:\n"
        "{\n"
        "  \"summary_hi\": \"हिंदी में 2-3 पंक्तियों का सटीक सारांश\",\n"
        "  \"warnings_hi\": [\"कोई चेतावनी हो तो लिखें, वरना खाली सूची\"],\n"
        "  \"changes\": [\n"
        "    {\n"
        "      \"path\": \"38_my_feature.js\",\n"
        "      \"action\": \"create\" | \"edit\" | \"replace_full\",\n"
        "      \"description_hi\": \"इस फाइल में क्या किया गया\",\n"
        "      \"content\": \"पूरा कोड (create या replace_full के लिए)\",\n"
        "      \"edits\": [{\"find\": \"मूल सटीक पंक्तियाँ\", \"replace\": \"नई पंक्तियाँ\"}]\n"
        "    }\n"
        "  ]\n"
        "}"
    )

    user_parts = [
        f"उपयोगकर्ता का आदेश:\n{prompt}\n",
        f"चुना गया मोड: {'नई अलग मॉड्यूलर फाइल बनाएँ (सुरक्षित)' if mode == 'new_module' else 'चुनी गई मौजूदा फाइल में सटीक बदलाव'}",
        "गिटहब रिपॉज़िटरी में मौजूद फाइलें:\n" + ", ".join(tree_names[:80]),
    ]
    for k, v in context_blobs.items():
        if k.startswith("_"):
            continue
        user_parts.append(f"\n--- फाइल संदर्भ: {k} ---\n{v[:45000]}")

    raw_ai = gemini_generate_raw(gk, model_id, sys_prompt, "\n\n".join(user_parts))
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
        "summary_hi": _PENDING_DRAFTS[draft_id]["summary_hi"],
        "warnings_hi": _PENDING_DRAFTS[draft_id]["warnings_hi"],
        "touches_server": touches_server,
        "all_valid": all_valid,
        "changes": [
            {k: v for k, v in pf.items() if k != "content"}
            for pf in prepared_files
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

    # Push approved files to GitHub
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
        "snapshots": list_snapshots(base_dir),
        "history": hist[:15],
        "message": f"✅ {len(pushed)} फाइल गिटहब पर सफलतापूर्वक लाइव हो गई (बैकअप {snap_id} सुरक्षित है — 60 सेकंड में ऐप ताज़ा होगा)",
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

    restored = []
    for item in (snap.get("files") or []):
        p = item.get("path")
        if item.get("existed"):
            github_put_file(gt, repo, branch, p, item.get("old_content") or "", f"DSM AI Rollback ({snap_id}): restore {p}")
            restored.append({"path": p, "action": "restored"})
        else:
            try:
                github_delete_file(gt, repo, branch, p, f"DSM AI Rollback ({snap_id}): remove {p}")
                restored.append({"path": p, "action": "deleted"})
            except Exception:
                pass
    _TREE_CACHE["ts"] = 0.0
    return {
        "ok": True,
        "snap_id": snap_id,
        "restored": restored,
        "message": f"⏪ बैकअप {snap_id} सफलतापूर्वक गिटहब पर वापस बहाल हो गया (60 सेकंड में पुराना ऐप लौट आएगा)",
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
