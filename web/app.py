"""
CipherLink Web Application
Production-ready Flask app: login, register, encrypted user-to-user chat.
"""

from __future__ import annotations

import os
import sys
from datetime import timedelta
from pathlib import Path

from flask import (
    Flask,
    flash,
    jsonify,
    redirect,
    render_template,
    request,
    session,
    url_for,
)
from flask_session import Session
from werkzeug.middleware.proxy_fix import ProxyFix

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.env_loader import load_env_file  # noqa: E402

load_env_file(ROOT / ".env")

from src.chat_service import ChatError, ChatService  # noqa: E402
from src.database import Database  # noqa: E402


def create_app() -> Flask:
    app = Flask(
        __name__,
        template_folder=str(Path(__file__).parent / "templates"),
        static_folder=str(Path(__file__).parent / "static"),
    )

    app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "CipherLink-dev-change-me")
    app.config["SESSION_TYPE"] = "filesystem"
    app.config["SESSION_FILE_DIR"] = str(ROOT / "data" / "flask_sessions")
    app.config["SESSION_PERMANENT"] = True
    app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(hours=12)
    app.config["SESSION_COOKIE_HTTPONLY"] = True
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
    # Secure cookies when hosted on HTTPS (Render sets RENDER=true)
    if os.environ.get("RENDER") or os.environ.get("SESSION_COOKIE_SECURE") == "1":
        app.config["SESSION_COOKIE_SECURE"] = True
        app.config["PREFERRED_URL_SCHEME"] = "https"
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

    Path(app.config["SESSION_FILE_DIR"]).mkdir(parents=True, exist_ok=True)
    Session(app)

    db_path = os.environ.get("DATABASE_PATH", str(ROOT / "data" / "secure_chat.db"))
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    service = ChatService(Database(db_path))

    # Seed demo accounts on first boot so two laptops can test immediately
    if os.environ.get("SEED_DEMO_USERS", "1") == "1":
        for username, password in (("alice", "alice123"), ("bob", "bob12345")):
            try:
                service.register(username, password)
            except ChatError:
                pass

    def current_session():
        user_id = session.get("user_id")
        private_pem = session.get("private_pem")
        if not user_id or not private_pem:
            return None
        try:
            return service.restore_session(user_id, private_pem)
        except ChatError:
            session.clear()
            return None

    def login_user(chat_session) -> None:
        session.clear()
        session["user_id"] = chat_session.user.id
        session["username"] = chat_session.user.username
        session["private_pem"] = chat_session.private_pem()
        session.permanent = True

    @app.route("/")
    def index():
        if current_session():
            return redirect(url_for("chat"))
        return redirect(url_for("login"))

    @app.route("/login", methods=["GET", "POST"])
    def login():
        if current_session():
            return redirect(url_for("chat"))
        error = None
        if request.method == "POST":
            try:
                chat_session = service.login(
                    request.form.get("username", ""),
                    request.form.get("password", ""),
                )
                login_user(chat_session)
                return redirect(url_for("chat"))
            except ChatError as exc:
                error = str(exc)
        return render_template("login.html", error=error)

    @app.route("/register", methods=["GET", "POST"])
    def register():
        if current_session():
            return redirect(url_for("chat"))
        error = None
        if request.method == "POST":
            password = request.form.get("password", "")
            confirm = request.form.get("confirm", "")
            if password != confirm:
                error = "Passwords do not match."
            else:
                try:
                    chat_session = service.register(
                        request.form.get("username", ""),
                        password,
                    )
                    login_user(chat_session)
                    flash("Account created. Your RSA keys were generated securely.")
                    return redirect(url_for("chat"))
                except ChatError as exc:
                    error = str(exc)
        return render_template("register.html", error=error)

    @app.route("/logout")
    def logout():
        session.clear()
        return redirect(url_for("login"))

    @app.route("/chat")
    def chat():
        chat_session = current_session()
        if not chat_session:
            return redirect(url_for("login"))
        contacts = service.list_contacts(chat_session)
        return render_template(
            "chat.html",
            username=chat_session.user.username,
            contacts=contacts,
        )

    @app.route("/api/auth/me")
    def api_me():
        chat_session = current_session()
        if not chat_session:
            return jsonify({"authenticated": False}), 401
        return jsonify(
            {
                "authenticated": True,
                "username": chat_session.user.username,
                "user_id": chat_session.user.id,
            }
        )

    @app.route("/api/auth/login", methods=["POST"])
    def api_login():
        data = request.get_json(silent=True) or {}
        try:
            chat_session = service.login(
                data.get("username", ""),
                data.get("password", ""),
            )
            login_user(chat_session)
            return jsonify({"ok": True, "username": chat_session.user.username})
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400

    @app.route("/api/auth/register", methods=["POST"])
    def api_register():
        data = request.get_json(silent=True) or {}
        password = data.get("password", "")
        confirm = data.get("confirm", "")
        if password != confirm:
            return jsonify({"error": "Passwords do not match."}), 400
        try:
            chat_session = service.register(data.get("username", ""), password)
            login_user(chat_session)
            return jsonify({"ok": True, "username": chat_session.user.username})
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400

    @app.route("/api/auth/logout", methods=["POST"])
    def api_logout():
        session.clear()
        return jsonify({"ok": True})

    @app.route("/api/auth/google/config")
    def api_google_config():
        from src.google_auth import google_client_id, google_configured

        return jsonify(
            {
                "enabled": google_configured(),
                "client_id": google_client_id() if google_configured() else "",
            }
        )

    @app.route("/api/auth/google", methods=["POST"])
    def api_google_login():
        data = request.get_json(silent=True) or {}
        try:
            chat_session = service.login_with_google(data.get("credential", ""))
            login_user(chat_session)
            return jsonify({"ok": True, "username": chat_session.user.username})
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400

    @app.route("/api/contacts")
    def api_contacts():
        chat_session = current_session()
        if not chat_session:
            return jsonify({"error": "Unauthorized"}), 401
        contacts = [
            {"id": u.id, "username": u.username}
            for u in service.list_contacts(chat_session)
        ]
        return jsonify({"contacts": contacts})

    @app.route("/api/messages/<contact>")
    def api_messages(contact: str):
        chat_session = current_session()
        if not chat_session:
            return jsonify({"error": "Unauthorized"}), 401
        try:
            messages = service.get_conversation(chat_session, contact)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify(
            {
                "messages": [
                    {
                        "id": m.id,
                        "sender": m.sender_username,
                        "text": m.text,
                        "created_at": m.created_at,
                        "mine": m.mine,
                    }
                    for m in messages
                ]
            }
        )

    @app.route("/api/send", methods=["POST"])
    def api_send():
        chat_session = current_session()
        if not chat_session:
            return jsonify({"error": "Unauthorized"}), 401
        data = request.get_json(silent=True) or {}
        contact = (data.get("contact") or "").strip()
        text = data.get("text") or ""
        try:
            service.send_message(chat_session, contact, text)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True})

    @app.route("/health")
    def health():
        return jsonify(
            {
                "status": "ok",
                "app": "CipherLink",
                "encryption": "AES-256-GCM + RSA-OAEP",
            }
        )

    return app


app = create_app()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "0") == "1"
    app.run(host="0.0.0.0", port=port, debug=debug)
