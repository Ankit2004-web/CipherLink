"""Tiny .env loader (no third-party dependency)."""

from __future__ import annotations

import os
from pathlib import Path

# Always refresh these from .env so AI provider/model changes apply on restart
# even if a parent shell already exported an older value.
_OVERRIDE_KEYS = {
    "AI_PROVIDER",
    "OPENAI_API_KEY",
    "OPENAI_MODEL",
    "OPENAI_BASE_URL",
    "OPENAI_REASONING_EFFORT",
    "CIPHERLINK_AI_API_KEY",
    "GEMINI_API_KEY",
    "GEMINI_MODEL",
    "GOOGLE_API_KEY",
    "GOOGLE_AI_API_KEY",
}


def load_env_file(path: str | Path | None = None, *, override: bool = False) -> None:
    env_path = Path(path) if path else Path(__file__).resolve().parents[1] / ".env"
    if not env_path.exists():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if not key:
            continue
        if override or key in _OVERRIDE_KEYS or key not in os.environ:
            os.environ[key] = value
