"""Server-side image generation for chat wallpapers (OpenAI Images API).

The API key never leaves the server. Callers must authenticate the user
before invoking this module.
"""

from __future__ import annotations

import base64
import json
import os
import time
import urllib.error
import urllib.request
from typing import Any

DEFAULT_MODEL = "gpt-image-1-mini"
DEFAULT_SIZE = "1536x1024"
DEFAULT_QUALITY = "medium"
DEFAULT_COUNT = 1
DEFAULT_FORMAT = "webp"
DEFAULT_BACKGROUND = "opaque"
OPENAI_IMAGES_URL = "https://api.openai.com/v1/images/generations"

# Soft in-process rate limit (per user). Survives only for the worker lifetime.
_RATE_WINDOW_SEC = 3600
_RATE_MAX = 8
_rate_buckets: dict[int, list[float]] = {}


class ImageGenerationError(Exception):
    """Safe, user-facing generation failure."""


def image_generation_config() -> dict[str, Any]:
    return {
        "model": (os.environ.get("IMAGE_GENERATION_MODEL") or DEFAULT_MODEL).strip(),
        "size": (os.environ.get("IMAGE_SIZE") or DEFAULT_SIZE).strip(),
        "quality": (os.environ.get("IMAGE_QUALITY") or DEFAULT_QUALITY).strip(),
        "n": int(os.environ.get("IMAGE_COUNT") or DEFAULT_COUNT),
        "output_format": (os.environ.get("IMAGE_FORMAT") or DEFAULT_FORMAT).strip().lower(),
        "background": (os.environ.get("IMAGE_BACKGROUND") or DEFAULT_BACKGROUND).strip().lower(),
    }


def _openai_api_key() -> str:
    return (
        os.environ.get("OPENAI_API_KEY")
        or os.environ.get("CIPHERLINK_AI_API_KEY")
        or ""
    ).strip()


def check_rate_limit(user_id: int) -> None:
    now = time.time()
    bucket = [t for t in _rate_buckets.get(user_id, []) if now - t < _RATE_WINDOW_SEC]
    if len(bucket) >= _RATE_MAX:
        _rate_buckets[user_id] = bucket
        raise ImageGenerationError("Too many wallpaper generations. Please try again later.")
    bucket.append(now)
    _rate_buckets[user_id] = bucket


def validate_wallpaper_prompt(prompt: str) -> str:
    text = (prompt or "").strip()
    if not text:
        raise ImageGenerationError("Please describe the wallpaper you want to create.")
    if len(text) < 3:
        raise ImageGenerationError("Please enter a slightly longer wallpaper description.")
    if len(text) > 500:
        raise ImageGenerationError("Wallpaper description is too long (max 500 characters).")
    return text


def generate_wallpaper_image(prompt: str, *, user_id: int | None = None) -> dict[str, Any]:
    """
    Generate one wallpaper image.

    Returns:
      {
        "bytes": <raw image bytes>,
        "mime_type": "image/webp" | "image/png",
        "filename": "wallpaper.webp",
        "model": "...",
        "prompt": "..."
      }
    """
    clean = validate_wallpaper_prompt(prompt)
    if user_id is not None:
        check_rate_limit(int(user_id))

    api_key = _openai_api_key()
    if not api_key:
        raise ImageGenerationError("Wallpaper generation is not configured on the server.")

    cfg = image_generation_config()
    n = max(1, min(1, int(cfg["n"] or 1)))  # force single image
    payload = {
        "model": cfg["model"],
        "prompt": (
            "Create a seamless chat wallpaper background. "
            "No text, logos, watermarks, or UI chrome. "
            f"Scene: {clean}"
        ),
        "size": cfg["size"],
        "quality": cfg["quality"],
        "n": n,
        "output_format": cfg["output_format"],
        "background": cfg["background"],
    }

    body = _post_openai_images(api_key, payload)
    image_b64 = _extract_b64(body)
    raw = base64.b64decode(image_b64)
    if not raw:
        raise ImageGenerationError("Wallpaper generation returned an empty image.")

    fmt = (cfg["output_format"] or "webp").lower()
    mime = "image/webp" if fmt == "webp" else "image/png" if fmt == "png" else f"image/{fmt}"
    filename = f"wallpaper.{fmt if fmt in ('webp', 'png', 'jpeg', 'jpg') else 'webp'}"
    return {
        "bytes": raw,
        "mime_type": mime,
        "filename": filename,
        "model": cfg["model"],
        "prompt": clean,
    }


def _post_openai_images(api_key: str, payload: dict[str, Any]) -> dict[str, Any]:
    base = (os.environ.get("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
    url = f"{base}/images/generations"
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        method="POST",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "CipherLink-Wallpaper/1.0",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = ""
        try:
            detail = exc.read().decode("utf-8", errors="replace")[:400]
        except Exception:
            detail = ""
        # Never leak provider payloads / keys to clients.
        if exc.code in (401, 403):
            raise ImageGenerationError("Wallpaper generation is unavailable right now.") from None
        if exc.code == 429:
            raise ImageGenerationError("Wallpaper generation is busy. Please try again shortly.") from None
        raise ImageGenerationError("Unable to generate wallpaper. Please try again.") from None
    except urllib.error.URLError:
        raise ImageGenerationError("Unable to reach the wallpaper service. Please try again.") from None
    except TimeoutError:
        raise ImageGenerationError("Wallpaper generation timed out. Please try again.") from None
    except Exception:
        raise ImageGenerationError("Unable to generate wallpaper. Please try again.") from None


def _extract_b64(body: dict[str, Any]) -> str:
    data = body.get("data") if isinstance(body, dict) else None
    if not isinstance(data, list) or not data:
        raise ImageGenerationError("Wallpaper generation returned an unexpected response.")
    first = data[0] if isinstance(data[0], dict) else {}
    b64 = first.get("b64_json") or first.get("b64") or ""
    if not b64:
        # Some deployments may return a temporary URL; we intentionally do not
        # persist remote URLs. Require embedded image bytes.
        raise ImageGenerationError("Wallpaper generation did not return image data.")
    return str(b64)
