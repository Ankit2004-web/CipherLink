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
    Response,
    flash,
    jsonify,
    redirect,
    render_template,
    request,
    send_from_directory,
    session,
    url_for,
)
from flask_session import Session
from werkzeug.middleware.proxy_fix import ProxyFix

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.env_loader import load_env_file  # noqa: E402

load_env_file(ROOT / ".env")  # AI_* keys always refresh from .env

from src.chat_service import ChatError, ChatService  # noqa: E402
from src.database import Database  # noqa: E402
from src.ai_group_suggestions import (  # noqa: E402
    active_ai_provider,
    generate_group_description_suggestions,
    generate_group_name_suggestions,
    last_suggestion_meta,
)
from src.share_origin import share_origin  # noqa: E402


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
    app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024
    if os.environ.get("RENDER") or os.environ.get("SESSION_COOKIE_SECURE") == "1":
        app.config["SESSION_COOKIE_SECURE"] = True
        app.config["PREFERRED_URL_SCHEME"] = "https"
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

    Path(app.config["SESSION_FILE_DIR"]).mkdir(parents=True, exist_ok=True)
    Session(app)

    # PostgreSQL on Render (DATABASE_URL); SQLite locally when unset.
    service = ChatService(Database())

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

    def require_session():
        chat_session = current_session()
        if not chat_session:
            return None, (jsonify({"error": "Unauthorized"}), 401)
        return chat_session, None

    react_dir = Path(app.static_folder) / "react"
    react_index = react_dir / "index.html"

    def send_spa_index():
        response = send_from_directory(react_dir, "index.html")
        # index.html must never be cached — Vite hashes change on every rebuild.
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
        return response

    def serve_spa():
        """Serve the Vite React build when present (production / Render)."""
        if react_index.is_file():
            return send_spa_index()
        return None

    @app.after_request
    def disable_html_cache(response):
        mime = (response.mimetype or "").split(";", 1)[0].strip()
        if mime == "text/html":
            response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
            response.headers["Pragma"] = "no-cache"
            response.headers["Expires"] = "0"
        return response

    def message_to_dict(m):
        return {
            "id": m.id,
            "sender": m.sender_username,
            "text": m.text,
            "created_at": m.created_at,
            "mine": m.mine,
            "reply_to_id": m.reply_to_id,
            "reply_preview": m.reply_preview,
            "msg_type": m.msg_type,
            "media_id": m.media_id,
            "media_name": m.media_name,
            "media_mime": m.media_mime,
            "media_size": m.media_size,
            "starred": m.starred,
            "reactions": m.reactions,
            "deleted": m.deleted,
            "delivered_at": m.delivered_at,
            "read_at": m.read_at,
            "forwarded": m.forwarded,
            "status": m.status,
        }

    @app.route("/")
    def index():
        spa = serve_spa()
        if spa is not None:
            return spa
        if current_session():
            return redirect(url_for("chat"))
        return redirect(url_for("login"))

    @app.route("/login", methods=["GET", "POST"])
    def login():
        if request.method == "GET":
            spa = serve_spa()
            if spa is not None:
                return spa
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
        if request.method == "GET":
            spa = serve_spa()
            if spa is not None:
                return spa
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
        spa = serve_spa()
        if spa is not None:
            return spa
        chat_session = current_session()
        if not chat_session:
            return redirect(url_for("login"))
        contacts = service.list_contacts(chat_session)
        return render_template(
            "chat.html",
            username=chat_session.user.username,
            contacts=contacts,
        )

    @app.route("/forgot-password")
    def forgot_password_page():
        spa = serve_spa()
        if spa is not None:
            return spa
        return redirect(url_for("login"))

    @app.route("/learn/<path:slug>")
    def learn_page(slug: str):
        spa = serve_spa()
        if spa is not None:
            return spa
        return redirect(url_for("index"))

    @app.route("/api/auth/me")
    def api_me():
        chat_session = current_session()
        if not chat_session:
            return jsonify({"authenticated": False}), 401
        profile = service.get_profile(chat_session)
        return jsonify(
            {
                "authenticated": True,
                "username": chat_session.user.username,
                "user_id": chat_session.user.id,
                "profile": profile,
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
        session.modified = True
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
        chat_session, err = require_session()
        if err:
            return err
        contacts = [
            {"id": u.id, "username": u.username, "display_name": u.display_name or u.username}
            for u in service.list_contacts(chat_session)
        ]
        return jsonify({"contacts": contacts})

    @app.route("/api/chats")
    def api_chats():
        chat_session, err = require_session()
        if err:
            return err
        filter_mode = request.args.get("filter", "all")
        return jsonify({"chats": service.chat_list(chat_session, filter_mode)})

    @app.route("/api/messages/<contact>")
    def api_messages(contact: str):
        chat_session, err = require_session()
        if err:
            return err
        mark_read = request.args.get("mark_read", "1") not in ("0", "false", "False")
        try:
            limit = int(request.args.get("limit", "200"))
        except ValueError:
            limit = 200
        limit = max(20, min(limit, 500))
        try:
            messages = service.get_conversation(
                chat_session, contact, mark_read=mark_read, limit=limit
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"messages": [message_to_dict(m) for m in messages]})

    @app.route("/api/messages/<contact>/search")
    def api_search(contact: str):
        chat_session, err = require_session()
        if err:
            return err
        q = request.args.get("q", "")
        try:
            hits = service.search_messages(chat_session, contact, q)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"results": hits})

    @app.route("/api/send", methods=["POST"])
    def api_send():
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        contact = (data.get("contact") or "").strip()
        text = data.get("text") or ""
        try:
            result = service.send_message(
                chat_session,
                contact,
                text,
                reply_to_id=data.get("reply_to_id"),
                msg_type=data.get("msg_type") or "text",
                media_id=data.get("media_id"),
                forwarded=bool(data.get("forwarded")),
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, **result})

    @app.route("/api/messages/<int:message_id>/react", methods=["POST"])
    def api_react(message_id: int):
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        try:
            service.react(chat_session, message_id, data.get("emoji"))
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True})

    @app.route("/api/messages/<int:message_id>/star", methods=["POST"])
    def api_star(message_id: int):
        chat_session, err = require_session()
        if err:
            return err
        try:
            starred = service.star(chat_session, message_id)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, "starred": starred})

    @app.route("/api/messages/<int:message_id>/delete", methods=["POST"])
    def api_delete(message_id: int):
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        try:
            service.delete_message(chat_session, message_id, data.get("scope") or "me")
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True})

    @app.route("/api/messages/<int:message_id>/forward", methods=["POST"])
    def api_forward(message_id: int):
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        targets = data.get("targets") or []
        try:
            sent = service.forward_message(chat_session, message_id, targets)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, "sent": sent})

    @app.route("/api/chats/<contact>/settings", methods=["POST"])
    def api_chat_settings(contact: str):
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        try:
            settings = service.set_chat_setting(chat_session, contact, **data)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, "settings": settings})

    @app.route("/api/typing/<contact>", methods=["POST"])
    def api_typing(contact: str):
        chat_session, err = require_session()
        if err:
            return err
        try:
            service.set_typing(chat_session, contact)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True})

    @app.route("/api/typing/<contact>")
    def api_typing_get(contact: str):
        chat_session, err = require_session()
        if err:
            return err
        try:
            typing = service.get_typing(chat_session, contact)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"typing": typing})

    @app.route("/api/block/<contact>", methods=["POST"])
    def api_block(contact: str):
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        try:
            service.block(chat_session, contact, blocked=bool(data.get("blocked", True)))
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True})

    @app.route("/api/profile", methods=["GET", "POST"])
    def api_profile():
        chat_session, err = require_session()
        if err:
            return err
        if request.method == "GET":
            username = request.args.get("username")
            try:
                return jsonify({"profile": service.get_profile(chat_session, username)})
            except ChatError as exc:
                return jsonify({"error": str(exc)}), 400
        data = request.get_json(silent=True) or {}
        try:
            profile = service.update_profile(
                chat_session,
                display_name=data.get("display_name"),
                about=data.get("about"),
                avatar_media_id=data.get("avatar_media_id"),
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, "profile": profile})

    @app.route("/api/media", methods=["POST"])
    def api_media_upload():
        chat_session, err = require_session()
        if err:
            return err
        file = request.files.get("file")
        if not file:
            return jsonify({"error": "No file"}), 400
        peer = request.form.get("contact") or None
        group_raw = request.form.get("group_id")
        group_id = int(group_raw) if group_raw else None
        data = file.read()
        try:
            meta = service.upload_media(
                chat_session,
                filename=file.filename or "file.bin",
                mime_type=file.mimetype or "application/octet-stream",
                data=data,
                peer_username=peer,
                group_id=group_id,
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, "media": meta})

    @app.route("/api/media/<int:media_id>")
    def api_media_download(media_id: int):
        chat_session, err = require_session()
        if err:
            return err
        try:
            data, mime, filename = service.download_media(chat_session, media_id)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return Response(
            data,
            mimetype=mime,
            headers={"Content-Disposition": f'inline; filename="{filename}"'},
        )

    @app.route("/api/status", methods=["GET", "POST"])
    def api_status():
        chat_session, err = require_session()
        if err:
            return err
        if request.method == "GET":
            return jsonify({"statuses": service.list_statuses(chat_session)})
        data = request.get_json(silent=True) or {}
        try:
            sid = service.create_status(
                chat_session,
                data.get("kind") or "text",
                data.get("body") or "",
                data.get("media_id"),
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, "id": sid})

    @app.route("/api/groups", methods=["GET", "POST"])
    def api_groups():
        chat_session, err = require_session()
        if err:
            return err
        if request.method == "GET":
            return jsonify({"groups": service.db.list_groups_for_user(chat_session.user.id)})
        data = request.get_json(silent=True) or {}
        try:
            group = service.create_group(
                chat_session,
                data.get("name") or "",
                data.get("members") or [],
                description=data.get("description") or "",
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, "group": group})

    @app.route("/api/groups/<int:group_id>/avatar", methods=["POST"])
    def api_group_avatar(group_id: int):
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        try:
            group = service.set_group_avatar(
                chat_session,
                group_id,
                int(data.get("avatar_media_id") or data.get("media_id") or 0),
            )
        except (ChatError, TypeError, ValueError) as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, "group": group})

    @app.route("/api/ai/group-name-suggestions", methods=["POST"])
    def api_ai_group_name_suggestions():
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        suggestions = generate_group_name_suggestions(data.get("input") or "")
        provider, real = active_ai_provider()
        meta = last_suggestion_meta()
        return jsonify(
            {
                "suggestions": suggestions,
                "provider": provider,
                "real_ai": real,
                "source": meta.get("source") or "local",
                "fallback": bool(meta.get("fallback")),
                "reason": meta.get("reason") or "",
            }
        )

    @app.route("/api/ai/group-description-suggestions", methods=["POST"])
    def api_ai_group_description_suggestions():
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        suggestions = generate_group_description_suggestions(
            data.get("groupName") or data.get("group_name") or "",
            data.get("existingDescription") or data.get("existing_description") or "",
        )
        provider, real = active_ai_provider()
        meta = last_suggestion_meta()
        return jsonify(
            {
                "suggestions": suggestions,
                "provider": provider,
                "real_ai": real,
                "source": meta.get("source") or "local",
                "fallback": bool(meta.get("fallback")),
                "reason": meta.get("reason") or "",
            }
        )

    @app.route("/api/ai/status")
    def api_ai_status():
        chat_session, err = require_session()
        if err:
            return err
        provider, real = active_ai_provider()
        return jsonify({"provider": provider, "real_ai": real})

    @app.route("/api/groups/<int:group_id>/messages")
    def api_group_messages(group_id: int):
        chat_session, err = require_session()
        if err:
            return err
        try:
            messages = service.get_group_messages(chat_session, group_id)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"messages": messages})

    @app.route("/api/groups/<int:group_id>/send", methods=["POST"])
    def api_group_send(group_id: int):
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        try:
            result = service.send_group_message(
                chat_session,
                group_id,
                data.get("text") or "",
                msg_type=data.get("msg_type") or "text",
                media_id=data.get("media_id"),
                reply_to_id=data.get("reply_to_id"),
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, **result})

    @app.route("/api/calls/start", methods=["POST"])
    def api_call_start():
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        try:
            result = service.start_call(
                chat_session, data.get("contact") or "", data.get("media") or "audio"
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, **result})

    @app.route("/api/calls/signal", methods=["POST"])
    def api_call_signal():
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        try:
            service.signal_call(
                chat_session,
                data.get("call_id") or "",
                data.get("to") or "",
                data.get("kind") or "",
                data.get("payload") or {},
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True})

    @app.route("/api/calls/poll")
    def api_call_poll():
        chat_session, err = require_session()
        if err:
            return err
        return jsonify({"signals": service.poll_signals(chat_session)})

    @app.route("/api/calls/history")
    def api_call_history():
        chat_session, err = require_session()
        if err:
            return err
        return jsonify({"calls": service.call_history(chat_session)})

    @app.route("/api/presence/heartbeat", methods=["POST"])
    def api_heartbeat():
        chat_session, err = require_session()
        if err:
            return err
        service.heartbeat(chat_session)
        return jsonify({"ok": True})

    @app.route("/api/presence/<contact>")
    def api_presence(contact: str):
        chat_session, err = require_session()
        if err:
            return err
        try:
            return jsonify({"presence": service.presence(chat_session, contact)})
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400

    @app.route("/api/settings", methods=["GET", "POST"])
    def api_settings():
        chat_session, err = require_session()
        if err:
            return err
        if request.method == "GET":
            return jsonify({"settings": service.account_settings(chat_session)})
        data = request.get_json(silent=True) or {}
        try:
            settings = service.update_account_settings(chat_session, **data)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, "settings": settings})

    @app.route("/api/wallpapers/generate", methods=["POST"])
    def api_wallpapers_generate():
        """Generate a wallpaper preview with AI. Does not apply it until settings update."""
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        prompt = data.get("prompt") or ""
        try:
            result = service.generate_ai_wallpaper(chat_session, prompt)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, **result})

    @app.route("/api/starred")
    def api_starred():
        chat_session, err = require_session()
        if err:
            return err
        return jsonify({"messages": service.list_starred(chat_session)})

    @app.route("/api/chats/<contact>/media")
    def api_chat_media(contact: str):
        chat_session, err = require_session()
        if err:
            return err
        try:
            return jsonify({"media": service.chat_media(chat_session, contact)})
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400

    def _gallery_query_args():
        contact = (request.args.get("contact") or "").strip() or None
        group_raw = request.args.get("group_id")
        group_id = int(group_raw) if group_raw else None
        cursor = (request.args.get("cursor") or "").strip() or None
        limit = request.args.get("limit", type=int) or 48
        return contact, group_id, cursor, limit

    @app.route("/api/gallery/media")
    def api_gallery_media():
        chat_session, err = require_session()
        if err:
            return err
        contact, group_id, cursor, limit = _gallery_query_args()
        try:
            data = service.gallery_attachments(
                chat_session,
                category="media",
                contact=contact,
                group_id=group_id,
                cursor=cursor,
                limit=limit,
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify(data)

    @app.route("/api/gallery/docs")
    def api_gallery_docs():
        chat_session, err = require_session()
        if err:
            return err
        contact, group_id, cursor, limit = _gallery_query_args()
        try:
            data = service.gallery_attachments(
                chat_session,
                category="docs",
                contact=contact,
                group_id=group_id,
                cursor=cursor,
                limit=limit,
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify(data)

    @app.route("/api/gallery/links")
    def api_gallery_links():
        chat_session, err = require_session()
        if err:
            return err
        contact, group_id, cursor, limit = _gallery_query_args()
        try:
            data = service.gallery_links(
                chat_session,
                contact=contact,
                group_id=group_id,
                cursor=cursor,
                limit=limit or 40,
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify(data)

    @app.route("/api/broadcast", methods=["POST"])
    def api_broadcast():
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        try:
            sent = service.broadcast(
                chat_session, data.get("targets") or [], data.get("text") or ""
            )
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True, "sent": sent})

    @app.route("/api/groups/<int:group_id>/members", methods=["POST", "DELETE"])
    def api_group_members(group_id: int):
        chat_session, err = require_session()
        if err:
            return err
        data = request.get_json(silent=True) or {}
        username = (data.get("username") or "").strip()
        try:
            if request.method == "POST":
                service.add_group_member(chat_session, group_id, username)
            else:
                service.remove_group_member(chat_session, group_id, username)
        except ChatError as exc:
            return jsonify({"error": str(exc)}), 400
        return jsonify({"ok": True})

    @app.route("/api/share-origin")
    def api_share_origin():
        """LAN or public origin so profile QR codes are phone-scannable."""
        port = request.environ.get("SERVER_PORT") or os.environ.get("PORT", "5000")
        scheme = "https" if request.is_secure else (request.scheme or "http")
        payload = share_origin(request.host, scheme, port)
        return jsonify(payload)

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
