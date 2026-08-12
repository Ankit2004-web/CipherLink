"""Google Sign-In (ID token) verification helpers."""

from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass
class GoogleProfile:
    subject: str
    email: str
    name: str
    email_verified: bool


def google_client_id() -> str:
    return (os.environ.get("GOOGLE_CLIENT_ID") or "").strip()


def google_configured() -> bool:
    return bool(google_client_id())


def verify_google_id_token(credential: str) -> GoogleProfile:
    """
    Verify a Google Identity Services ID token.

    Requires GOOGLE_CLIENT_ID in the environment.
    """
    client_id = google_client_id()
    if not client_id:
        raise ValueError("Google Sign-In is not configured (missing GOOGLE_CLIENT_ID).")

    token = (credential or "").strip()
    if not token:
        raise ValueError("Missing Google credential.")

    try:
        from google.oauth2 import id_token
        from google.auth.transport import requests as google_requests
    except ImportError as exc:
        raise ValueError(
            "Google auth library is not installed. Run: pip install google-auth"
        ) from exc

    try:
        info = id_token.verify_oauth2_token(
            token,
            google_requests.Request(),
            audience=client_id,
        )
    except Exception as exc:
        raise ValueError("Invalid or expired Google sign-in token.") from exc

    if info.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
        raise ValueError("Invalid Google token issuer.")

    subject = str(info.get("sub") or "").strip()
    email = str(info.get("email") or "").strip().lower()
    if not subject or not email:
        raise ValueError("Google account did not provide a verified identity.")

    return GoogleProfile(
        subject=subject,
        email=email,
        name=str(info.get("name") or email.split("@")[0]),
        email_verified=bool(info.get("email_verified")),
    )
