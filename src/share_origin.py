"""Public / LAN origin used for scannable CipherLink QR links."""

from __future__ import annotations

import os
import re
import socket
import subprocess


def is_private_ipv4(ip: str) -> bool:
    parts = str(ip or "").split(".")
    if len(parts) != 4:
        return False
    try:
        n = tuple(int(p) for p in parts)
    except ValueError:
        return False
    if any(part < 0 or part > 255 for part in n):
        return False
    if n[0] == 10:
        return True
    if n[0] == 192 and n[1] == 168:
        return True
    if n[0] == 172 and 16 <= n[1] <= 31:
        return True
    return False


def parse_windows_ipconfig(text: str) -> list[str]:
    """Prefer Wi-Fi IPv4s; skip /32 tunnel adapters such as Zscaler."""
    wifi: list[str] = []
    other: list[str] = []
    for block in re.split(r"\r?\n\r?\n", text or ""):
        if "Media disconnected" in block or "IPv4 Address" not in block:
            continue
        ips = re.findall(r"IPv4 Address[.\s]*:\s*([0-9.]+)", block)
        masks = re.findall(r"Subnet Mask[.\s]*:\s*([0-9.]+)", block)
        is_wifi = "Wireless LAN" in block or "Wi-Fi" in block
        for i, ip in enumerate(ips):
            if not is_private_ipv4(ip):
                continue
            mask = masks[i] if i < len(masks) else ""
            if mask == "255.255.255.255":
                continue
            (wifi if is_wifi else other).append(ip)
    return wifi + other


def _windows_lan_candidates() -> list[str]:
    try:
        extra = {}
        if os.name == "nt":
            extra["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0)
        out = subprocess.check_output(
            ["ipconfig"],
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=4,
            **extra,
        )
    except (OSError, subprocess.SubprocessError):
        return []
    return parse_windows_ipconfig(out)


def _fallback_lan_candidates() -> list[str]:
    found: list[str] = []
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.settimeout(0.4)
        sock.connect(("8.8.8.8", 80))
        ip = sock.getsockname()[0]
        sock.close()
        if is_private_ipv4(ip):
            found.append(ip)
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if is_private_ipv4(ip) and ip not in found:
                found.append(ip)
    except OSError:
        pass
    return found


def lan_ipv4() -> str | None:
    ordered: list[str] = []
    if os.name == "nt":
        ordered.extend(_windows_lan_candidates())
    for ip in _fallback_lan_candidates():
        if ip not in ordered:
            ordered.append(ip)
    return ordered[0] if ordered else None


def configured_public_origin() -> str:
    raw = (
        os.environ.get("PUBLIC_URL")
        or os.environ.get("SHARE_ORIGIN")
        or os.environ.get("RENDER_EXTERNAL_URL")
        or ""
    ).strip().rstrip("/")
    if not raw:
        return ""
    if raw.startswith("http://") or raw.startswith("https://"):
        return raw
    return f"https://{raw}"


def share_origin(host: str, scheme: str, port: str | int | None = None) -> dict:
    public = configured_public_origin()
    if public:
        return {"origin": public, "local": False}

    hostname = (host or "").split(":")[0].strip("[]")
    if hostname and hostname not in ("127.0.0.1", "localhost", "::1"):
        return {
            "origin": f"{scheme}://{host}",
            "local": is_private_ipv4(hostname),
        }

    lan = lan_ipv4()
    port_s = str(port or os.environ.get("PORT", "5000"))
    if lan:
        suffix = "" if port_s in ("80", "443") else f":{port_s}"
        return {"origin": f"http://{lan}{suffix}", "local": True}
    return {"origin": f"{scheme}://{host}", "local": True}
