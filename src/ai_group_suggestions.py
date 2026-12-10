"""
AI-assisted group name / description suggestions.

Real LLM providers (server-side keys only):
  1. Google Gemini  — GEMINI_API_KEY  (recommended free tier)
  2. OpenAI        — OPENAI_API_KEY or CIPHERLINK_AI_API_KEY

Set AI_PROVIDER=gemini|openai to force one provider (optional).
If no key is configured — or the remote API fails (quota, timeout,
network) — a local template fallback keeps the UI usable.
"""

from __future__ import annotations

import json
import os
import random
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Iterable, List, Optional, Tuple

NAME_MAX = 50
DESC_MAX = 120
MIN_INPUT_LEN = 2

# Prefer lite / current aliases; older IDs 404 for new API keys.
_GEMINI_MODEL_CANDIDATES = (
    "gemini-3.5-flash-lite",
    "gemini-flash-latest",
    "gemini-3.6-flash",
)

# Remember the first model that worked in this process (avoids slow 404 retries).
_WORKING_GEMINI_MODEL: Optional[str] = None
# After HTTP 429, skip remote calls for a while so typing does not burn quota.
_GEMINI_COOLDOWN_UNTIL = 0.0
_GEMINI_COOLDOWN_SECONDS = 120.0
_LAST_REMOTE_SOURCE = "local"
_LAST_REMOTE_FALLBACK = False
_LAST_REMOTE_REASON = ""

_CONTROL_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")
_WS_RE = re.compile(r"\s+")

NAME_PROMPT = (
    "Generate 5 short creative group chat name alternatives from the user input. "
    "Keep intent, max 50 chars each. Return ONLY a JSON array of strings."
)

DESC_PROMPT = (
    "Generate 3 short friendly group chat descriptions from the group name. "
    "Max 120 chars each. Light emoji OK. Return ONLY a JSON array of strings."
)

_NAME_SUFFIXES = (
    "Squad",
    "Crew",
    "Circle",
    "Hub",
    "Buddies",
    "Lounge",
    "Collective",
    "Club",
    "Gang",
    "Team",
    "Hangout",
    "Zone",
)

_INTENT_MAP = (
    (re.compile(r"\bstudy\b|\bexam\b|\bhomework\b|\bclass\b", re.I), (
        "{base} Squad",
        "{base} Buddies",
        "Exam Warriors",
        "Focus Crew",
        "{base} Circle",
    )),
    (re.compile(r"\boffice\b|\bwork\b|\bteam\b|\bjob\b", re.I), (
        "{base} Squad",
        "Team Connect",
        "Work Buddies",
        "{base} Lounge",
        "Team Hangout",
    )),
    (re.compile(r"\btrip\b|\btravel\b|\bgoa\b|\bbeach\b|\bweekend\b|\bvacation\b", re.I), (
        "{base} Getaway",
        "{base} Squad",
        "{base} Adventure",
        "{base} Escape",
        "Beach Trip Crew",
    )),
    (re.compile(r"\bfamily\b|\bhome\b", re.I), (
        "{base} Circle",
        "Family Hub",
        "Home Crew",
        "{base} Chat",
        "Close Circle",
    )),
    (re.compile(r"\bproject\b|\bdev\b|\bcode\b", re.I), (
        "{base} Squad",
        "{base} Hub",
        "{base} Crew",
        "Build Circle",
        "{base} Lab",
    )),
    (re.compile(r"\bgame\b|\bgaming\b|\besports\b", re.I), (
        "{base} Squad",
        "Game Night Crew",
        "{base} Lobby",
        "Victory Circle",
        "Play Hub",
    )),
)


def _clean_text(value: object, max_len: int) -> str:
    text = _CONTROL_RE.sub("", str(value or ""))
    text = _WS_RE.sub(" ", text).strip()
    if len(text) > max_len:
        text = text[:max_len].rstrip()
    return text


def _title_words(text: str) -> str:
    parts = []
    for word in text.split():
        if word.isupper() and len(word) <= 3:
            parts.append(word)
        else:
            parts.append(word[:1].upper() + word[1:].lower() if word else word)
    return " ".join(parts)


def _dedupe_keep_order(items: Iterable[str], *, max_len: int, limit: int) -> List[str]:
    seen = set()
    out: List[str] = []
    for raw in items:
        item = _clean_text(raw, max_len)
        if not item:
            continue
        key = item.casefold()
        if key in seen:
            continue
        seen.add(key)
        out.append(item)
        if len(out) >= limit:
            break
    return out


def _parse_json_array(raw: str) -> List[str]:
    text = (raw or "").strip()
    if not text:
        return []
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\[[\s\S]*\]", text)
        if not match:
            return []
        try:
            data = json.loads(match.group(0))
        except json.JSONDecodeError:
            return []
    if isinstance(data, dict):
        data = data.get("suggestions") or data.get("names") or data.get("descriptions") or []
    if not isinstance(data, list):
        return []
    return [str(x) for x in data if isinstance(x, (str, int, float))]


def _gemini_key() -> str:
    return (
        os.environ.get("GEMINI_API_KEY")
        or os.environ.get("GOOGLE_API_KEY")
        or os.environ.get("GOOGLE_AI_API_KEY")
        or ""
    ).strip()


def _openai_key() -> str:
    return (
        os.environ.get("OPENAI_API_KEY")
        or os.environ.get("CIPHERLINK_AI_API_KEY")
        or ""
    ).strip()


def active_ai_provider() -> Tuple[str, bool]:
    """
    Return (provider_name, has_real_llm).
    provider_name: gemini | openai | local
    """
    forced = (os.environ.get("AI_PROVIDER") or "").strip().lower()
    gemini = bool(_gemini_key())
    openai = bool(_openai_key())

    if forced in ("gemini", "google") and gemini:
        return "gemini", True
    if forced in ("openai", "gpt") and openai:
        return "openai", True
    if forced == "local":
        return "local", False

    # Prefer Gemini (usually free for student projects), then OpenAI.
    if gemini:
        return "gemini", True
    if openai:
        return "openai", True
    return "local", False


def _call_gemini(system_prompt: str, user_prompt: str, timeout: float = 8.0) -> List[str]:
    global _WORKING_GEMINI_MODEL, _GEMINI_COOLDOWN_UNTIL, _LAST_REMOTE_REASON

    api_key = _gemini_key()
    if not api_key:
        _LAST_REMOTE_REASON = "missing_key"
        return []

    now = time.time()
    if now < _GEMINI_COOLDOWN_UNTIL:
        _LAST_REMOTE_REASON = "quota_cooldown"
        return []

    preferred = (os.environ.get("GEMINI_MODEL") or "gemini-3.5-flash-lite").strip()
    models: List[str] = []
    for name in (_WORKING_GEMINI_MODEL, preferred, *_GEMINI_MODEL_CANDIDATES):
        if name and name not in models:
            models.append(name)

    # Short prompt = faster completion.
    varied_prompt = (
        f"{system_prompt}\n\n{user_prompt}\n"
        f"Freshness: {random.randint(1000, 9999)}. "
        "Reply with ONLY a JSON array of strings."
    )

    for model in models:
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{urllib.parse.quote(model)}:generateContent"
            f"?key={urllib.parse.quote(api_key)}"
        )
        payload = {
            "contents": [{"role": "user", "parts": [{"text": varied_prompt}]}],
            "generationConfig": {
                "temperature": 1.0,
                "topP": 0.9,
                "maxOutputTokens": 180,
            },
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                body = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            if exc.code in (404, 400):
                continue
            if exc.code == 429:
                _GEMINI_COOLDOWN_UNTIL = time.time() + _GEMINI_COOLDOWN_SECONDS
                _LAST_REMOTE_REASON = "quota"
            else:
                _LAST_REMOTE_REASON = f"http_{exc.code}"
            return []
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
            _LAST_REMOTE_REASON = "network"
            return []

        try:
            parts = body["candidates"][0]["content"]["parts"]
            content = "".join(str(p.get("text") or "") for p in parts)
        except (KeyError, IndexError, TypeError):
            continue

        parsed = _parse_json_array(content)
        if parsed:
            _WORKING_GEMINI_MODEL = model
            os.environ["GEMINI_MODEL"] = model
            _LAST_REMOTE_REASON = ""
            return parsed

    _LAST_REMOTE_REASON = "empty_response"
    return []


def _call_openai(system_prompt: str, user_prompt: str, timeout: float = 12.0) -> List[str]:
    global _LAST_REMOTE_REASON

    api_key = _openai_key()
    if not api_key:
        _LAST_REMOTE_REASON = "missing_key"
        return []

    base_url = (os.environ.get("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
    model = (os.environ.get("OPENAI_MODEL") or "gpt-5.6-terra").strip() or "gpt-5.6-terra"
    varied_prompt = (
        f"{user_prompt}\nFreshness: {random.randint(1000, 9999)}. "
        "Reply with ONLY a JSON array of strings."
    )

    # GPT-5.x prefers max_completion_tokens; keep prompts tiny for name/desc chips.
    is_gpt5 = model.lower().startswith("gpt-5")
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": varied_prompt},
        ],
    }
    if is_gpt5:
        # Short JSON lists: prefer no/low reasoning so output tokens aren't eaten.
        payload["max_completion_tokens"] = 400
        payload["reasoning_effort"] = (
            os.environ.get("OPENAI_REASONING_EFFORT") or "none"
        ).strip() or "none"
    else:
        payload["temperature"] = 1.0
        payload["max_tokens"] = 180

    req = urllib.request.Request(
        f"{base_url}/chat/completions",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        try:
            err_body = exc.read().decode("utf-8", errors="replace")[:240]
        except Exception:
            err_body = ""
        _LAST_REMOTE_REASON = f"http_{exc.code}"
        if "model" in err_body.lower():
            _LAST_REMOTE_REASON = "bad_model"
        return []
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
        _LAST_REMOTE_REASON = "network"
        return []

    try:
        message = body["choices"][0]["message"]
        content = message.get("content") or ""
        if not content and isinstance(message.get("refusal"), str):
            _LAST_REMOTE_REASON = "refusal"
            return []
    except (KeyError, IndexError, TypeError):
        _LAST_REMOTE_REASON = "empty_response"
        return []

    parsed = _parse_json_array(content)
    if not parsed:
        _LAST_REMOTE_REASON = "empty_response"
        return []
    _LAST_REMOTE_REASON = ""
    return parsed


def _call_llm(system_prompt: str, user_prompt: str) -> Tuple[List[str], str]:
    provider, has_real = active_ai_provider()
    if not has_real:
        return [], "local"

    if provider == "gemini":
        remote = _call_gemini(system_prompt, user_prompt)
        return (remote, "gemini") if remote else ([], "gemini")
    if provider == "openai":
        remote = _call_openai(system_prompt, user_prompt)
        return (remote, "openai") if remote else ([], "openai")
    return [], "local"


def _local_name_suggestions(raw_input: str, count: int = 5) -> List[str]:
    cleaned = _clean_text(raw_input, NAME_MAX)
    if len(cleaned) < MIN_INPUT_LEN:
        return []

    titled = _title_words(cleaned)
    words = titled.split()
    base = words[0] if words else titled
    if len(words) >= 2 and words[-1].casefold() in {
        "trip", "tour", "group", "chat", "team", "club", "crew", "squad"
    }:
        base = " ".join(words[:-1]) or titled

    candidates: List[str] = []
    for pattern, templates in _INTENT_MAP:
        if pattern.search(cleaned):
            for tpl in templates:
                candidates.append(tpl.format(base=base, input=titled))
            break
    else:
        for suffix in _NAME_SUFFIXES:
            candidates.append(f"{base} {suffix}")
        candidates.extend(
            [
                f"{titled} Hub",
                f"The {base} Circle",
                f"{base} Collective",
                f"{titled} Crew",
            ]
        )

    echo = titled if titled.casefold() != base.casefold() else ""
    if echo:
        candidates.append(echo)
    if f"{base} Squad" not in candidates:
        candidates.insert(0, f"{base} Squad")

    filtered = [c for c in candidates if c.casefold() != cleaned.casefold()]
    return _dedupe_keep_order(filtered or candidates, max_len=NAME_MAX, limit=count)


def _local_description_suggestions(
    group_name: str,
    existing_description: str = "",
    count: int = 3,
) -> List[str]:
    name = _clean_text(group_name, NAME_MAX) or "this group"
    existing = _clean_text(existing_description, DESC_MAX)
    titled = _title_words(name)

    if existing:
        seeds = [
            f"{existing.rstrip('.')} — and everything in between",
            f"A friendlier take: {existing}",
            f"{titled}: {existing}",
            f"Making {titled} feel more like home ✨",
            f"Chill space for {titled.lower()} vibes",
        ]
    else:
        seeds = [
            f"Planning our perfect {titled.lower()} together ✨",
            f"{titled} plans, ideas, and everything in between",
            f"Let's make {titled.lower()} unforgettable",
            f"A cozy space for {titled.lower()} chats and updates",
            f"All things {titled.lower()} — share, plan, hang out",
            f"Where the {titled.lower()} crew stays connected",
        ]

    low = name.casefold()
    if any(k in low for k in ("trip", "goa", "travel", "beach", "weekend")):
        seeds = [
            "Planning our perfect weekend getaway together 🏖️",
            "Weekend plans, travel ideas, and everything in between ✈️",
            "Let's plan an unforgettable weekend adventure 🌴",
            *seeds,
        ]
    elif any(k in low for k in ("study", "exam", "class")):
        seeds = [
            f"Notes, deadlines, and study sessions for {titled}",
            "Focus mode on — let's ace this together 📚",
            "Study buddies checking in and sharing tips",
            *seeds,
        ]
    elif any(k in low for k in ("office", "work", "team", "project")):
        seeds = [
            "Team collaboration and project discussions 🚀",
            "A space to plan, build, and share ideas",
            "Everything related to our project in one place",
            *seeds,
        ]

    return _dedupe_keep_order(seeds, max_len=DESC_MAX, limit=count)


def last_suggestion_meta() -> dict:
    """Metadata from the most recent generate_* call (for API responses)."""
    return {
        "source": _LAST_REMOTE_SOURCE,
        "fallback": _LAST_REMOTE_FALLBACK,
        "reason": _LAST_REMOTE_REASON,
    }


def generate_group_name_suggestions(input_text: str, *, count: int = 5) -> List[str]:
    global _LAST_REMOTE_SOURCE, _LAST_REMOTE_FALLBACK

    cleaned = _clean_text(input_text, NAME_MAX)
    if len(cleaned) < MIN_INPUT_LEN:
        _LAST_REMOTE_SOURCE = "local"
        _LAST_REMOTE_FALLBACK = False
        return []

    remote, provider = _call_llm(
        NAME_PROMPT,
        f'User input: "{cleaned}"\nReturn 5 alternatives as a JSON array of strings.',
    )
    remote = _dedupe_keep_order(remote, max_len=NAME_MAX, limit=count)
    if remote:
        _LAST_REMOTE_SOURCE = provider
        _LAST_REMOTE_FALLBACK = False
        return remote

    # Quota / timeout / empty model output — still offer useful local chips.
    local = _local_name_suggestions(cleaned, count=count)
    _LAST_REMOTE_SOURCE = "local"
    _LAST_REMOTE_FALLBACK = provider in ("gemini", "openai")
    return local


def generate_group_description_suggestions(
    group_name: str,
    existing_description: str = "",
    *,
    count: int = 3,
) -> List[str]:
    global _LAST_REMOTE_SOURCE, _LAST_REMOTE_FALLBACK

    name = _clean_text(group_name, NAME_MAX)
    existing = _clean_text(existing_description, DESC_MAX)
    if not name:
        _LAST_REMOTE_SOURCE = "local"
        _LAST_REMOTE_FALLBACK = False
        return []

    improve = bool(existing)
    user_prompt = (
        f'Group name: "{name}"\n'
        f'Existing description: "{existing}"\n'
        + (
            "Improve/rewrite the existing description into 3 short options. "
            if improve
            else "Generate 3 short friendly description options. "
        )
        + "Return a JSON array of strings."
    )
    remote, provider = _call_llm(DESC_PROMPT, user_prompt)
    remote = _dedupe_keep_order(remote, max_len=DESC_MAX, limit=count)
    if remote:
        _LAST_REMOTE_SOURCE = provider
        _LAST_REMOTE_FALLBACK = False
        return remote

    local = _local_description_suggestions(name, existing, count=count)
    _LAST_REMOTE_SOURCE = "local"
    _LAST_REMOTE_FALLBACK = provider in ("gemini", "openai")
    return local
