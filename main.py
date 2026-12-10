"""
CipherLink — Encrypted Messaging Application
Mini Project: Encryption using Software Engineering

Default: launch the web application (login + encrypted chat).
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def create_demo_users() -> int:
    from src.chat_service import ChatError, ChatService

    service = ChatService()
    created = []
    for username, password in (("alice", "alice123"), ("bob", "bob12345")):
        try:
            service.register(username, password)
            created.append(username)
        except ChatError:
            pass
    if created:
        print("Demo users created:", ", ".join(created))
    else:
        print("Demo users already exist (alice / bob).")
    print("Passwords: alice123 , bob12345")
    return 0


def run_web(args: argparse.Namespace) -> int:
    from src.share_origin import lan_ipv4
    from web.app import app

    port = args.port or int(os.environ.get("PORT", "5000"))
    print(f"CipherLink web app running at http://127.0.0.1:{port}")
    lan = lan_ipv4()
    if lan:
        print(f"On your phone (same Wi-Fi): http://{lan}:{port}")
    print("Open this URL in two browsers/profiles to chat as different users.")
    app.run(host="0.0.0.0", port=port, debug=args.debug)
    return 0


def run_desktop() -> int:
    from src.gui import run_app

    run_app()
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="CipherLink encrypted messaging app")
    parser.add_argument("--demo-users", action="store_true", help="Create alice/bob accounts")
    parser.add_argument("--desktop", action="store_true", help="Launch desktop Tkinter UI")
    parser.add_argument("--port", type=int, default=None, help="Web server port (default 5000)")
    parser.add_argument("--debug", action="store_true", help="Flask debug mode")
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    if args.demo_users:
        return create_demo_users()
    if args.desktop:
        return run_desktop()
    return run_web(args)


if __name__ == "__main__":
    raise SystemExit(main())
