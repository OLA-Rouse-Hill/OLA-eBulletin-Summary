"""Runs on GitHub (workflow "Publish bulletin").

1. Fetch the checked bulletin the web page uploaded to the data repository.
2. Check the Google sign-in in it, and that the e-mail address is on the allowed list.
3. Save it on the "published" branch of this repository, where the public page reads it:
   bulletins/<date>.json, and bulletins/index.json (the list for the archive).
4. Report back to the page as results/<request>.json in the data repository.
"""
import base64
import datetime
import json
import os
import re
import sys

import requests

from summarise import DATA_REPO, DATA_TOKEN, REQUEST_BLOB, REQUEST_ID, Stop, check_sign_in, fetch_request, save_result

GITHUB_API = "https://api.github.com"
REPO = os.environ.get("PUBLISH_REPO", "")
TOKEN = os.environ.get("PUBLISH_TOKEN", "")
BRANCH = "published"
LANGS = ("en", "zh", "es")
README = ("# Published bulletins\n\nWritten by the Publish button of the OLA Online Bulletin tool. "
          "The public page (bulletin/index.html on the main branch) reads these files.\n")


def gh(method, path, **kwargs):
    headers = {"Authorization": f"Bearer {TOKEN}", "Accept": "application/vnd.github+json",
               "X-GitHub-Api-Version": "2022-11-28"}
    return requests.request(method, GITHUB_API + path, headers=headers, timeout=60, **kwargs)


def need(r, *codes):
    if r.status_code not in codes:
        raise Stop("publish_failed", f"GitHub answered {r.status_code}")
    return r


def ensure_branch():
    """Create the "published" branch on first use: a branch of its own holding only a README."""
    if gh("GET", f"/repos/{REPO}/branches/{BRANCH}").status_code == 200:
        return
    blob = need(gh("POST", f"/repos/{REPO}/git/blobs", json={"content": README, "encoding": "utf-8"}), 201).json()["sha"]
    tree = need(gh("POST", f"/repos/{REPO}/git/trees",
                   json={"tree": [{"path": "README.md", "mode": "100644", "type": "blob", "sha": blob}]}), 201).json()["sha"]
    commit = need(gh("POST", f"/repos/{REPO}/git/commits",
                     json={"message": "Start of the published bulletins", "tree": tree, "parents": []}), 201).json()["sha"]
    need(gh("POST", f"/repos/{REPO}/git/refs", json={"ref": f"refs/heads/{BRANCH}", "sha": commit}), 201)


def read_json(path):
    r = gh("GET", f"/repos/{REPO}/contents/{path}", params={"ref": BRANCH})
    if r.status_code == 404:
        return None, None
    need(r, 200)
    info = r.json()
    return json.loads(base64.b64decode(info["content"]).decode("utf-8")), info["sha"]


def write_json(path, data, message):
    _, sha = read_json(path)
    body = {"message": message, "branch": BRANCH,
            "content": base64.b64encode(json.dumps(data, ensure_ascii=False, indent=1).encode("utf-8")).decode("ascii")}
    if sha:
        body["sha"] = sha
    need(gh("PUT", f"/repos/{REPO}/contents/{path}", json=body), 200, 201)


def text(value, limit=20000):
    if not isinstance(value, str) or len(value) > limit:
        raise Stop("bad_bulletin")
    return value


def check_bulletin(b):
    """Keep only the known parts of the bulletin, and check their shape and size."""
    if not isinstance(b, dict):
        raise Stop("bad_bulletin")
    date = b.get("date", "")
    if not isinstance(date, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        raise Stop("no_date")
    langs = [l for l in b.get("langs", []) if l in LANGS] if isinstance(b.get("langs"), list) else []
    if not langs:
        raise Stop("bad_bulletin")
    per_lang = lambda obj, fields: {l: {f: text((obj.get(l) or {}).get(f, "")) for f in fields} for l in langs}
    letter = b.get("letter")
    items = b.get("items")
    if not isinstance(items, list) or len(items) > 80:
        raise Stop("bad_bulletin")
    out = {
        "v": 1,
        "date": date,
        "langs": langs,
        "dayName": {l: text((b.get("dayName") or {}).get(l, ""), 300) for l in langs},
        "letter": per_lang(letter, ("title", "author", "body")) if isinstance(letter, dict) else None,
        "items": [],
        "regular": {l: text((b.get("regular") or {}).get(l, "")) for l in langs},
        "published_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }
    for it in items:
        if not isinstance(it, dict):
            raise Stop("bad_bulletin")
        d = it.get("date", "")
        if not isinstance(d, str) or (d and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d)):
            raise Stop("bad_bulletin")
        out["items"].append({"date": d, **per_lang(it, ("title", "when", "body"))})
    if len(json.dumps(out, ensure_ascii=False)) > 1_500_000:
        raise Stop("bad_bulletin")
    return out


def main():
    if not re.fullmatch(r"\d{8}-\d{6}-[a-z0-9]{4,12}", REQUEST_ID) or not re.fullmatch(r"[0-9a-f]{40}", REQUEST_BLOB):
        print("Bad request number or upload id.")
        sys.exit(1)
    for name in ("DATA_REPO", "DATA_TOKEN", "ALLOWED_EMAILS", "GOOGLE_CLIENT_ID", "PUBLISH_REPO", "PUBLISH_TOKEN"):
        print(f"Setting {name}: {'found' if os.environ.get(name, '').strip() else 'MISSING'}")
    if not DATA_REPO or not DATA_TOKEN or not REPO or not TOKEN:
        print("Not set up on GitHub (see SETUP.md, step 6).")
        sys.exit(1)

    result = {"id": REQUEST_ID, "ok": False}
    try:
        req = fetch_request()
        check_sign_in(req)
        print("Sign-in accepted.")
        bulletin = check_bulletin(req.get("bulletin"))
        date = bulletin["date"]
        ensure_branch()
        write_json(f"bulletins/{date}.json", bulletin, f"Bulletin {date}")
        index, _ = read_json("bulletins/index.json")
        entries = [e for e in (index or {}).get("bulletins", []) if e.get("date") != date]
        entries.append({"date": date, "langs": bulletin["langs"], "dayName": bulletin["dayName"]})
        entries.sort(key=lambda e: e["date"], reverse=True)
        write_json("bulletins/index.json", {"v": 1, "latest": entries[0]["date"], "bulletins": entries},
                   f"Archive list: {date}")
        result.update(ok=True, date=date)
        print(f"Published the bulletin of {date}.")
    except Stop as s:
        result.update(error=s.error, detail=s.detail)
        print(f"Stopped: {s.error} {s.detail}".strip())
    except Exception as e:  # noqa: BLE001 - always leave a result for the page
        result.update(error="publish_failed", detail=type(e).__name__)
        print(f"Unexpected problem: {type(e).__name__}")
    save_result(result)


if __name__ == "__main__":
    main()
