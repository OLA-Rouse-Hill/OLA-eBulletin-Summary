"""Runs on GitHub (workflow "Summarise bulletin").

1. Fetch the request the web page uploaded to the data repository.
2. Check the Google sign-in in it, and that the e-mail address is on the allowed list.
3. Send the bulletins to the chosen AI (Gemini by default, free) and get the online bulletin back as JSON.
4. Save the answer (or the reason it failed) as results/<request>.json in the data repository.

Nothing from the bulletins or the signed-in person is printed: the logs of this repository are public.
"""
import base64
import datetime
import json
import os
import re
import sys

import requests
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

GITHUB_API = "https://api.github.com"
REQUEST_ID = os.environ.get("REQUEST_ID", "")
REQUEST_BLOB = os.environ.get("REQUEST_BLOB", "")
DATA_REPO = os.environ.get("DATA_REPO", "")
DATA_TOKEN = os.environ.get("DATA_TOKEN", "")
KEEP_DAYS = 14
DEFAULT_GEMINI_MODELS = "gemini-3.8-flash,gemini-3.6-flash"


class Stop(Exception):
    """Ends the run with a result the web page understands."""

    def __init__(self, error, detail=""):
        super().__init__(error)
        self.error = error
        self.detail = detail


# ---------- GitHub data repository ----------

def github(method, path, **kwargs):
    headers = {
        "Authorization": f"Bearer {DATA_TOKEN}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    return requests.request(method, GITHUB_API + path, headers=headers, timeout=60, **kwargs)


def fetch_request():
    r = github("GET", f"/repos/{DATA_REPO}/git/blobs/{REQUEST_BLOB}")
    if r.status_code != 200:
        raise Stop("upload_missing", f"GitHub answered {r.status_code}")
    try:
        return json.loads(base64.b64decode(r.json()["content"]).decode("utf-8"))
    except (ValueError, KeyError) as e:
        raise Stop("bad_request", type(e).__name__)


def save_result(result):
    body = json.dumps(result, ensure_ascii=False).encode("utf-8")
    r = github("PUT", f"/repos/{DATA_REPO}/contents/results/{REQUEST_ID}.json", json={
        "message": f"Result {REQUEST_ID}",
        "content": base64.b64encode(body).decode("ascii"),
    })
    if r.status_code not in (200, 201):
        print(f"Could not save the result in {DATA_REPO}: GitHub answered {r.status_code}. "
              "Check DATA_REPO, and that DATA_TOKEN (Key B) may write to that project (SETUP.md, steps 5-6).")
        sys.exit(1)


def delete_old_results():
    r = github("GET", f"/repos/{DATA_REPO}/contents/results")
    if r.status_code != 200:
        return
    now = datetime.datetime.now(datetime.timezone.utc)
    cutoff = (now - datetime.timedelta(days=KEEP_DAYS)).strftime("%Y%m%d")
    for f in r.json():
        m = re.match(r"(\d{8})-", f.get("name", ""))
        if m and m.group(1) < cutoff:
            github("DELETE", f"/repos/{DATA_REPO}/contents/{f['path']}",
                   json={"message": f"Remove old result {f['name']}", "sha": f["sha"]})


# ---------- who is asking ----------

def check_sign_in(req):
    client_id = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
    allowed = {e.strip().lower() for e in re.split(r"[\s,;]+", os.environ.get("ALLOWED_EMAILS", "")) if e.strip()}
    if not client_id or not allowed:
        raise Stop("not_set_up", "GOOGLE_CLIENT_ID or ALLOWED_EMAILS is missing")
    try:
        info = id_token.verify_oauth2_token(req.get("google_token", ""), google_requests.Request(), client_id,
                                            clock_skew_in_seconds=60)
    except ValueError as e:
        raise Stop("sign_in_expired" if "expired" in str(e).lower() else "sign_in_invalid")
    email = (info.get("email") or "").lower()
    if not info.get("email_verified") or email not in allowed:
        raise Stop("not_allowed")


# ---------- the AI services ----------

# ---------- checking the AI's answer ----------

def answer_problem(text):
    """'' if the answer looks whole, else a short reason (for the log: never any bulletin text)."""
    try:
        data = json.loads(text)
    except ValueError:
        return "not readable"
    if not isinstance(data, dict) or not isinstance(data.get("items"), list):
        return "wrong shape"
    items = data["items"]
    if not items:
        return "no notices"
    bodies = [((x or {}).get("body") or "") for it in items for x in ((it or {}).get("text") or {}).values()]
    bodies += [((x or {}).get("body") or "") for x in (data.get("letter") or {}).values() if isinstance(x, dict)]
    if any(re.search(r"<[^>]*$", b) for b in bodies if isinstance(b, str)):
        return "cut off in the middle"
    if any(not str((x or {}).get("title") or "").strip() for it in items for x in ((it or {}).get("text") or {}).values()):
        return "a notice without a title"
    if not data.get("left_out"):
        return "nothing listed as left out"
    return ""


def count_items(text):
    try:
        return len(json.loads(text).get("items") or [])
    except (ValueError, AttributeError):
        return 0


GEMINI_SKIPPED = {403: "not allowed for this key", 404: "not available", 429: "daily limit reached or too busy"}
MAX_ANSWERS = 3  # at most this many answers are asked for in one run (each can take a few minutes)


def gemini(req):
    key = os.environ.get("GEMINI_API_KEY", "")
    if not key:
        raise Stop("no_key", "gemini")
    from google import genai
    from google.genai import errors, types

    contents = []
    for p in req["parts"]:
        if p["type"] == "text":
            contents.append(types.Part.from_text(text=p["text"]))
        elif p["type"] == "pdf":
            contents.append(types.Part.from_bytes(data=base64.b64decode(p["data"]), mime_type="application/pdf"))
        elif p["type"] == "image":
            contents.append(types.Part.from_bytes(data=base64.b64decode(p["data"]), mime_type=p.get("mime", "image/jpeg")))

    client = genai.Client(api_key=key)
    models = [m.strip() for m in (os.environ.get("GEMINI_MODEL") or DEFAULT_GEMINI_MODELS).split(",") if m.strip()]
    last = None
    best = None  # the fullest incomplete answer, if no answer passes the check
    answers = 0
    for model in models:
        thinking = True
        tries = 0
        while tries < 2 and answers < MAX_ANSWERS:
            config = types.GenerateContentConfig(
                system_instruction=req["system"],
                response_mime_type="application/json",
                response_json_schema=req["schema"],
                max_output_tokens=65536,
                thinking_config=types.ThinkingConfig(thinking_level="HIGH") if thinking else None,
            )
            try:
                print(f"Asking {model}…")
                resp = client.models.generate_content(model=model, contents=contents, config=config)
            except errors.ClientError as e:
                last = e
                if e.code == 400 and thinking:
                    print(f"{model}: trying again without the thinking setting")
                    thinking = False  # this model may not take the thinking setting
                    continue
                if e.code in GEMINI_SKIPPED:
                    print(f"{model}: skipped ({e.code}, {GEMINI_SKIPPED[e.code]})")
                    break  # try the next model
                raise Stop("ai_error", f"Gemini {e.code}")
            except errors.ServerError as e:
                last = e
                print(f"{model}: skipped ({e.code}, the service had a problem)")
                break
            tries += 1
            answers += 1
            cand = (resp.candidates or [None])[0]
            reason = getattr(getattr(cand, "finish_reason", None), "name", "")
            if reason in ("SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "RECITATION"):
                raise Stop("refused", reason)
            text = resp.text or ""
            usage = resp.usage_metadata
            usage = {"input": getattr(usage, "prompt_token_count", 0) or 0,
                     "output": getattr(usage, "candidates_token_count", 0) or 0}
            problem = "too long" if reason == "MAX_TOKENS" else answer_problem(text)
            if not problem:
                return text, model, usage, ""
            n = count_items(text)
            print(f"{model}: answer incomplete ({problem}, {n} notices); asking again")
            if n and (best is None or n > best[0]):
                best = (n, text, model, usage, problem)
    if best:
        return best[1], best[2], best[3], best[4]
    if answers:
        raise Stop("bad_answer")
    code = getattr(last, "code", 0)
    raise Stop("quota" if code == 429 else "ai_error", f"Gemini {code or type(last).__name__}")


def claude(req):
    key = os.environ.get("ANTHROPIC_API_KEY", "")
    if not key:
        raise Stop("no_key", "claude")
    import anthropic

    blocks = []
    for p in req["parts"]:
        if p["type"] == "text":
            blocks.append({"type": "text", "text": p["text"]})
        elif p["type"] == "pdf":
            blocks.append({"type": "document",
                           "source": {"type": "base64", "media_type": "application/pdf", "data": p["data"]}})
        elif p["type"] == "image":
            blocks.append({"type": "image",
                           "source": {"type": "base64", "media_type": p.get("mime", "image/jpeg"), "data": p["data"]}})
    client = anthropic.Anthropic(api_key=key)
    try:
        print("Asking Claude…")
        with client.beta.messages.stream(
            model="claude-opus-5-5",
            max_tokens=64000,
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",  # if this model declines, the API tries another one
            thinking={"type": "adaptive"},
            output_config={"effort": "high", "format": {"type": "json_schema", "schema": req["schema"]}},
            system=req["system"],
            messages=[{"role": "user", "content": blocks}],
        ) as stream:
            msg = stream.get_final_message()
    except anthropic.AuthenticationError:
        raise Stop("ai_error", "Claude key not accepted")
    except anthropic.RateLimitError:
        raise Stop("quota")
    except anthropic.APIStatusError as e:
        raise Stop("ai_error", f"Claude {e.status_code}")
    except anthropic.APIConnectionError:
        raise Stop("ai_error", "Claude connection")
    if msg.stop_reason == "refusal":
        raise Stop("refused")
    if msg.stop_reason == "max_tokens":
        raise Stop("too_long")
    text = "".join(b.text for b in msg.content if b.type == "text")
    problem = answer_problem(text)
    if problem and not count_items(text):
        raise Stop("bad_answer")
    return text, msg.model, {"input": msg.usage.input_tokens, "output": msg.usage.output_tokens}, problem


PROVIDERS = {"gemini": gemini, "claude": claude}


# ---------- main ----------

def main():
    if not re.fullmatch(r"\d{8}-\d{6}-[a-z0-9]{4,12}", REQUEST_ID) or not re.fullmatch(r"[0-9a-f]{40}", REQUEST_BLOB):
        print("Bad request number or upload id.")
        sys.exit(1)
    # show which settings GitHub passed in (yes/no only, never the values)
    for name in ("DATA_REPO", "DATA_TOKEN", "ALLOWED_EMAILS", "GOOGLE_CLIENT_ID", "GEMINI_API_KEY", "ANTHROPIC_API_KEY"):
        print(f"Setting {name}: {'found' if os.environ.get(name, '').strip() else 'MISSING'}")
    missing = [n for n, v in (("DATA_REPO", DATA_REPO), ("DATA_TOKEN", DATA_TOKEN)) if not v.strip()]
    if missing:
        print(f"Not set up on GitHub: {', '.join(missing)} (see SETUP.md, step 6).")
        sys.exit(1)

    result = {"id": REQUEST_ID, "ok": False}
    try:
        req = fetch_request()
        check_sign_in(req)
        print("Sign-in accepted.")
        provider = req.get("provider", "gemini")
        if provider not in PROVIDERS:
            raise Stop("bad_request", "unknown AI service")
        text, model, usage, problem = PROVIDERS[provider](req)
        try:
            data = json.loads(text)
        except ValueError:
            raise Stop("bad_answer")
        if not isinstance(data, dict) or not isinstance(data.get("items"), list) or not data["items"]:
            raise Stop("bad_answer")
        if problem:
            # the best answer available is incomplete: say so on the first notice, where the checker sees it
            first = data["items"][0]
            note = (f"The AI's answer looked incomplete ({problem}): some notices may be missing. "
                    "Compare with the printed bulletins, or read them again.")
            first["check"] = (note + " " + str(first.get("check") or "")).strip()
        result.update(ok=True, provider=provider, model=model, usage=usage, data=data, incomplete=problem)
        print(f"Done: {len(data['items'])} notices, left out: {len(data.get('left_out') or [])}"
              + (f" (incomplete: {problem})" if problem else "") + ".")
    except Stop as s:
        result.update(error=s.error, detail=s.detail)
        print(f"Stopped: {s.error} {s.detail}".strip())
    except Exception as e:  # noqa: BLE001 - always leave a result for the page
        result.update(error="ai_error", detail=type(e).__name__)
        print(f"Unexpected problem: {type(e).__name__}")
    save_result(result)
    delete_old_results()


if __name__ == "__main__":
    main()
