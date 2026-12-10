"""
Application service layer for secure encrypted messaging.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from cryptography.hazmat.primitives import serialization

from . import crypto_engine
from .crypto_engine import EncryptedMessage
from .database import Database, MessageRecord, UserRecord
from .google_auth import GoogleProfile, verify_google_id_token

MEDIA_ROOT = Path(__file__).resolve().parents[1] / "data" / "media"


def _sticker_chat_preview(plaintext: str) -> str:
    """Human preview for sticker messages (structured JSON or legacy emoji)."""
    text = (plaintext or "").strip()
    if text.startswith("{"):
        try:
            data = json.loads(text)
            if isinstance(data, dict) and data.get("kind") == "sticker":
                name = str(data.get("name") or "").strip()
                return f"🎭 {name}" if name else "🎭 Sticker"
        except Exception:
            pass
    if text and len(text) <= 16 and "\n" not in text:
        return text
    return "🎭 Sticker"


class ChatError(Exception):
    """Domain error for chat operations."""


@dataclass
class Session:
    user: UserRecord
    private_key: object

    def private_pem(self) -> str:
        return self.private_key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption(),
        ).decode("utf-8")


@dataclass
class DecryptedChatMessage:
    id: int
    sender_username: str
    recipient_username: str
    text: str
    created_at: str
    mine: bool
    reply_to_id: int | None = None
    reply_preview: str | None = None
    msg_type: str = "text"
    media_id: int | None = None
    media_name: str | None = None
    media_mime: str | None = None
    media_size: int | None = None
    starred: bool = False
    reactions: list[dict[str, Any]] = field(default_factory=list)
    deleted: bool = False
    delivered_at: str | None = None
    read_at: str | None = None
    forwarded: bool = False
    status: str = "sent"  # pending | sent | delivered | read


class ChatService:
    def __init__(self, db: Database | None = None) -> None:
        self.db = db or Database()
        MEDIA_ROOT.mkdir(parents=True, exist_ok=True)

    def register(self, username: str, password: str) -> Session:
        username = username.strip()
        if len(username) < 3:
            raise ChatError("Username must be at least 3 characters.")
        if len(password) < 6:
            raise ChatError("Password must be at least 6 characters.")
        if self.db.get_user_by_username(username):
            raise ChatError("Username already exists. Please login.")

        pwd_hash, pwd_salt = crypto_engine.hash_password(password)
        keys = crypto_engine.generate_user_keypair(password)
        user = self.db.create_user(
            username=username,
            password_hash=pwd_hash,
            password_salt=pwd_salt,
            public_pem=keys.public_pem,
            private_pem_encrypted=keys.private_pem_encrypted,
            private_key_salt=keys.kdf_salt_b64,
        )
        private_key = crypto_engine.unlock_private_key(
            password, user.private_pem_encrypted, user.private_key_salt
        )
        return Session(user=user, private_key=private_key)

    def login(self, username: str, password: str) -> Session:
        user = self.db.get_user_by_username(username)
        if user is None:
            raise ChatError("User not found. Please register first.")
        if user.auth_provider == "google":
            raise ChatError("This account uses Google Sign-In. Please continue with Google.")
        if not crypto_engine.verify_password(password, user.password_hash, user.password_salt):
            raise ChatError("Incorrect password.")
        try:
            private_key = crypto_engine.unlock_private_key(
                password, user.private_pem_encrypted, user.private_key_salt
            )
        except Exception as exc:
            raise ChatError("Could not unlock encryption keys. Wrong password?") from exc
        return Session(user=user, private_key=private_key)

    def login_with_google(self, credential: str) -> Session:
        try:
            profile = verify_google_id_token(credential)
        except ValueError as exc:
            raise ChatError(str(exc)) from exc

        user = self.db.get_user_by_google_sub(profile.subject)
        unlock_secret = self._google_unlock_secret(profile.subject)

        if user is None:
            username = self._unique_username_from_google(profile)
            pwd_hash, pwd_salt = crypto_engine.hash_password(secrets.token_urlsafe(48))
            keys = crypto_engine.generate_user_keypair(unlock_secret)
            user = self.db.create_user(
                username=username,
                password_hash=pwd_hash,
                password_salt=pwd_salt,
                public_pem=keys.public_pem,
                private_pem_encrypted=keys.private_pem_encrypted,
                private_key_salt=keys.kdf_salt_b64,
                auth_provider="google",
                google_sub=profile.subject,
                email=profile.email,
            )

        try:
            private_key = crypto_engine.unlock_private_key(
                unlock_secret, user.private_pem_encrypted, user.private_key_salt
            )
        except Exception as exc:
            raise ChatError("Could not unlock encryption keys for this Google account.") from exc
        return Session(user=user, private_key=private_key)

    @staticmethod
    def _google_unlock_secret(google_sub: str) -> str:
        root = os.environ.get("SECRET_KEY", "CipherLink-dev-change-me").encode("utf-8")
        digest = hmac.new(root, f"google:{google_sub}".encode("utf-8"), hashlib.sha256).hexdigest()
        return digest

    def _unique_username_from_google(self, profile: GoogleProfile) -> str:
        base = re.sub(r"[^a-zA-Z0-9_]", "", (profile.email.split("@")[0] or "user"))
        base = (base or "user")[:20]
        if len(base) < 3:
            base = f"user{base}"
        candidate = base
        n = 1
        while self.db.get_user_by_username(candidate):
            n += 1
            candidate = f"{base}{n}"
        return candidate

    def restore_session(self, user_id: int, private_pem: str) -> Session:
        user = self.db.get_user_by_id(user_id)
        if user is None:
            raise ChatError("Session expired. Please login again.")
        try:
            private_key = serialization.load_pem_private_key(
                private_pem.encode("utf-8"), password=None
            )
        except Exception as exc:
            raise ChatError("Could not restore encryption keys. Please login again.") from exc
        return Session(user=user, private_key=private_key)

    def list_contacts(self, session: Session) -> list[UserRecord]:
        return self.db.list_users(exclude_user_id=session.user.id)

    def profile_dict(self, user: UserRecord) -> dict[str, Any]:
        return {
            "id": user.id,
            "username": user.username,
            "display_name": user.display_name or user.username,
            "about": user.about or "Hey there! I am using CipherLink.",
            "avatar_media_id": user.avatar_media_id,
            "email": user.email,
        }

    def get_profile(self, session: Session, username: str | None = None) -> dict[str, Any]:
        if not username or username == session.user.username:
            user = self.db.get_user_by_id(session.user.id)
        else:
            user = self.db.get_user_by_username(username)
        if user is None:
            raise ChatError("User not found.")
        return self.profile_dict(user)

    def update_profile(
        self,
        session: Session,
        *,
        display_name: str | None = None,
        about: str | None = None,
        avatar_media_id: int | None = None,
    ) -> dict[str, Any]:
        if display_name is not None and not str(display_name).strip():
            raise ChatError("Display name cannot be empty.")
        if avatar_media_id is not None:
            media = self.db.get_media(avatar_media_id)
            if media is None:
                raise ChatError("Avatar media not found.")
            if int(media["owner_id"]) != session.user.id:
                raise ChatError("You can only use your own media as an avatar.")
        self.db.update_profile(
            session.user.id,
            display_name=display_name,
            about=about,
            avatar_media_id=avatar_media_id,
        )
        user = self.db.get_user_by_id(session.user.id)
        assert user is not None
        session.user = user
        return self.profile_dict(user)

    def _decrypt_record(self, session: Session, rec, peer: UserRecord) -> str:
        if rec.deleted_everyone:
            return "This message was deleted"
        encrypted = EncryptedMessage(
            ciphertext_b64=rec.ciphertext,
            nonce_b64=rec.nonce,
            key_for_recipient_b64=rec.key_for_recipient,
            key_for_sender_b64=rec.key_for_sender,
        )
        as_recipient = rec.recipient_id == session.user.id
        try:
            return crypto_engine.decrypt_message(
                encrypted, session.private_key, as_recipient=as_recipient
            )
        except Exception:
            return "[Unable to decrypt message]"

    def chat_list(self, session: Session, filter_mode: str = "all") -> list[dict[str, Any]]:
        rows = self.db.chat_list_rows(session.user.id)
        # Always expose exactly one self-chat entry for the authenticated user.
        rows = [self._self_chat_list_row(session)] + list(rows)
        out: list[dict[str, Any]] = []
        for row in rows:
            preview = ""
            if row.get("is_self") and not row.get("last_message_id"):
                preview = "Message yourself"
            elif row["last_message_id"] and not row["last_deleted_everyone"]:
                try:
                    enc = EncryptedMessage(
                        ciphertext_b64=row["last_ciphertext"],
                        nonce_b64=row["last_nonce"],
                        key_for_recipient_b64=row["last_key_for_recipient"],
                        key_for_sender_b64=row["last_key_for_sender"],
                    )
                    # Self-chat: sender == recipient == me → use sender key wrap.
                    as_recipient = (
                        False
                        if row.get("is_self")
                        else row["last_sender_id"] != session.user.id
                    )
                    preview = crypto_engine.decrypt_message(
                        enc, session.private_key, as_recipient=as_recipient
                    )
                    if row["last_msg_type"] == "image":
                        preview = "📷 Photo"
                    elif row["last_msg_type"] == "audio":
                        preview = "🎤 Voice message"
                    elif row["last_msg_type"] == "file":
                        preview = "📎 File"
                    elif row["last_msg_type"] == "sticker":
                        preview = _sticker_chat_preview(preview)
                    elif row["last_msg_type"] == "gif":
                        preview = "🎞️ GIF"
                except Exception:
                    preview = "Encrypted message"
            elif row["last_deleted_everyone"]:
                preview = "This message was deleted"

            item = {
                "id": row["id"],
                "username": row["username"],
                "display_name": row["display_name"],
                "about": row["about"],
                "avatar_media_id": row["avatar_media_id"],
                "pinned": row["pinned"],
                "archived": row["archived"],
                "muted": bool(row["muted_until"]),
                "disappear_seconds": int(row.get("disappear_seconds") or 0),
                "unread": 0 if row.get("is_self") else row["unread"],
                "last_message_at": row["last_message_at"],
                "last_preview": preview,
                "kind": "dm",
                "is_self": bool(row.get("is_self")),
            }
            if filter_mode == "unread" and item["unread"] <= 0:
                continue
            if filter_mode == "favorites" and not item["pinned"]:
                continue
            if filter_mode == "archived":
                if not item["archived"]:
                    continue
            elif item["archived"]:
                continue
            out.append(item)

        groups = self.db.list_groups_for_user(session.user.id)
        if filter_mode != "archived":
            for g in groups:
                out.append(
                    {
                        "id": g["id"],
                        "username": f"group:{g['id']}",
                        "display_name": g["name"],
                        "about": (g.get("description") or "").strip()
                        or f"{len(g['members'])} members",
                        "avatar_media_id": g.get("avatar_media_id"),
                        "pinned": False,
                        "archived": False,
                        "muted": False,
                        "disappear_seconds": 0,
                        "unread": 0,
                        "last_message_at": None,
                        "last_preview": "Group chat",
                        "kind": "group",
                        "group_id": g["id"],
                        "members": g["members"],
                        "is_self": False,
                    }
                )

        pinned = [x for x in out if x.get("pinned")]
        rest = [x for x in out if not x.get("pinned")]
        # Keep self-chat near the top when idle so it's easy to find.
        self_idle = [x for x in rest if x.get("is_self") and not x.get("last_message_at")]
        self_active = [x for x in rest if x.get("is_self") and x.get("last_message_at")]
        others = [x for x in rest if not x.get("is_self")]
        others.sort(key=lambda x: x.get("last_message_at") or "", reverse=True)
        self_active.sort(key=lambda x: x.get("last_message_at") or "", reverse=True)
        return pinned + self_idle + self_active + others

    def _self_chat_list_row(self, session: Session) -> dict[str, Any]:
        user = self.db.get_user_by_id(session.user.id) or session.user
        settings = self.db.get_self_chat_settings(user.id)
        last = self.db.get_self_chat_last(user.id)
        return {
            "id": user.id,
            "username": user.username,
            "display_name": user.display_name or user.username,
            "about": "Message yourself",
            "avatar_media_id": user.avatar_media_id,
            "pinned": bool(settings["pinned"]) if settings else False,
            "archived": bool(settings["archived"]) if settings else False,
            "muted_until": settings["muted_until"] if settings else None,
            "disappear_seconds": int(settings["disappear_seconds"] or 0) if settings else 0,
            "unread": 0,
            "last_message_id": int(last["id"]) if last else None,
            "last_message_at": last["created_at"] if last else None,
            "last_msg_type": last["msg_type"] if last else None,
            "last_sender_id": int(last["sender_id"]) if last else None,
            "last_ciphertext": last["ciphertext"] if last else None,
            "last_nonce": last["nonce"] if last else None,
            "last_key_for_recipient": last["key_for_recipient"] if last else None,
            "last_key_for_sender": last["key_for_sender"] if last else None,
            "last_deleted_everyone": int(last["deleted_everyone"]) if last else 0,
            "is_self": True,
        }

    def send_message(
        self,
        session: Session,
        recipient_username: str,
        text: str,
        *,
        reply_to_id: int | None = None,
        msg_type: str = "text",
        media_id: int | None = None,
        forwarded: bool = False,
    ) -> dict[str, Any]:
        text = (text or "").strip()
        if msg_type in ("text", "sticker", "gif") and not text:
            raise ChatError("Message cannot be empty.")
        recipient = self.db.get_user_by_username(recipient_username)
        if recipient is None:
            raise ChatError("Recipient not found.")
        is_self = recipient.id == session.user.id
        if not is_self:
            if self.db.is_blocked(recipient.id, session.user.id):
                raise ChatError("You cannot message this user.")
            if self.db.is_blocked(session.user.id, recipient.id):
                raise ChatError("You have blocked this user. Unblock to send messages.")

        payload = text if msg_type in ("text", "sticker", "gif") else (text or msg_type)
        encrypted = crypto_engine.encrypt_message(
            plaintext=payload,
            recipient_public_pem=recipient.public_pem,
            sender_public_pem=session.user.public_pem,
        )
        rec = self.db.save_message(
            sender_id=session.user.id,
            recipient_id=recipient.id,
            ciphertext=encrypted.ciphertext_b64,
            nonce=encrypted.nonce_b64,
            key_for_recipient=encrypted.key_for_recipient_b64,
            key_for_sender=encrypted.key_for_sender_b64,
            reply_to_id=reply_to_id,
            msg_type=msg_type,
            media_id=media_id,
            forwarded=forwarded,
        )
        status = "sent"
        if rec.read_at:
            status = "read"
        elif rec.delivered_at:
            status = "delivered"
        return {
            "id": rec.id,
            "created_at": rec.created_at,
            "is_self": is_self,
            "status": status,
            "delivered_at": rec.delivered_at,
            "read_at": rec.read_at,
        }

    def forward_message(
        self, session: Session, message_id: int, targets: list[str]
    ) -> list[str]:
        rec = self.db.get_message(message_id)
        if not rec:
            raise ChatError("Message not found.")
        if rec.sender_id != session.user.id and rec.recipient_id != session.user.id:
            raise ChatError("Unauthorized.")
        peer_id = rec.recipient_id if rec.sender_id == session.user.id else rec.sender_id
        peer = self.db.get_user_by_id(peer_id)
        if peer is None:
            raise ChatError("Peer not found.")
        text = self._decrypt_record(session, rec, peer)
        sent: list[str] = []
        for username in targets:
            self.send_message(
                session,
                username,
                text,
                msg_type=rec.msg_type or "text",
                media_id=rec.media_id,
                forwarded=True,
            )
            sent.append(username)
        return sent

    def get_conversation(
        self, session: Session, other_username: str, *, mark_read: bool = True, limit: int = 200
    ) -> list[DecryptedChatMessage]:
        other = self.db.get_user_by_username(other_username)
        if other is None:
            raise ChatError("User not found.")

        # Delivered/read updates only when the user is actively viewing (mark_read).
        # Silent polls skip writes so polling stays cheap.
        if mark_read:
            self.db.mark_delivered(session.user.id, other.id)
            peer_presence = self.db.get_presence_row(other.id)
            receipts_on = True
            if peer_presence is not None:
                try:
                    receipts_on = bool(peer_presence["read_receipts"])
                except (KeyError, IndexError, TypeError):
                    receipts_on = True
            if receipts_on:
                self.db.mark_read(session.user.id, other.id)

        settings = self.db.get_chat_settings(session.user.id, other.id)
        disappear = int(settings.get("disappear_seconds") or 0)
        now = datetime.now(timezone.utc)

        records = self.db.get_conversation(session.user.id, other.id, limit=limit)
        visible = []
        for rec in records:
            if rec.sender_id == session.user.id and rec.deleted_for_sender:
                continue
            if rec.recipient_id == session.user.id and rec.deleted_for_recipient:
                continue
            if disappear > 0:
                try:
                    created = datetime.fromisoformat(rec.created_at)
                    if created.tzinfo is None:
                        created = created.replace(tzinfo=timezone.utc)
                    if (now - created).total_seconds() > disappear:
                        continue
                except Exception:
                    pass
            visible.append(rec)

        ids = [r.id for r in visible]
        stars = self.db.list_stars(session.user.id, ids)
        reactions = self.db.reactions_for(ids)
        by_id = {r.id: r for r in visible}

        media_ids = [r.media_id for r in visible if r.media_id]
        media_by_id = self.db.get_media_many(media_ids) if media_ids else {}

        username_by_id = {
            session.user.id: session.user.username,
            other.id: other.username,
        }
        result: list[DecryptedChatMessage] = []
        for rec in visible:
            text = self._decrypt_record(session, rec, other)
            reply_preview = None
            if rec.reply_to_id and rec.reply_to_id in by_id:
                reply_preview = self._decrypt_record(session, by_id[rec.reply_to_id], other)[:120]

            media_name = media_mime = None
            media_size = None
            if rec.media_id:
                media = media_by_id.get(rec.media_id)
                if media:
                    media_name = media["filename"]
                    media_mime = media["mime_type"]
                    media_size = media["size_bytes"]

            status = "sent"
            if rec.read_at:
                status = "read"
            elif rec.delivered_at:
                status = "delivered"

            result.append(
                DecryptedChatMessage(
                    id=rec.id,
                    sender_username=username_by_id[rec.sender_id],
                    recipient_username=username_by_id[rec.recipient_id],
                    text=text,
                    created_at=rec.created_at,
                    mine=rec.sender_id == session.user.id,
                    reply_to_id=rec.reply_to_id,
                    reply_preview=reply_preview,
                    msg_type=rec.msg_type or "text",
                    media_id=rec.media_id,
                    media_name=media_name,
                    media_mime=media_mime,
                    media_size=media_size,
                    starred=rec.id in stars,
                    reactions=reactions.get(rec.id, []),
                    deleted=bool(rec.deleted_everyone),
                    delivered_at=rec.delivered_at,
                    read_at=rec.read_at,
                    forwarded=bool(rec.forwarded),
                    status=status,
                )
            )
        return result

    def search_messages(
        self, session: Session, other_username: str, query: str
    ) -> list[dict[str, Any]]:
        q = (query or "").strip().lower()
        if not q:
            return []
        messages = self.get_conversation(session, other_username, mark_read=False)
        return [
            {"id": m.id, "text": m.text, "created_at": m.created_at, "mine": m.mine}
            for m in messages
            if q in (m.text or "").lower() and not m.deleted
        ]

    def react(self, session: Session, message_id: int, emoji: str | None) -> None:
        rec = self.db.get_message(message_id)
        if not rec:
            raise ChatError("Message not found.")
        if rec.sender_id != session.user.id and rec.recipient_id != session.user.id:
            raise ChatError("Unauthorized.")
        self.db.set_reaction(session.user.id, message_id, emoji)

    def star(self, session: Session, message_id: int) -> bool:
        rec = self.db.get_message(message_id)
        if not rec:
            raise ChatError("Message not found.")
        if rec.sender_id != session.user.id and rec.recipient_id != session.user.id:
            raise ChatError("Unauthorized.")
        return self.db.toggle_star(session.user.id, message_id)

    def delete_message(self, session: Session, message_id: int, scope: str) -> None:
        if scope == "everyone":
            ok = self.db.delete_message_everyone(session.user.id, message_id)
        else:
            ok = self.db.delete_message_for_me(session.user.id, message_id)
        if not ok:
            raise ChatError("Unable to delete message.")

    def set_chat_setting(
        self, session: Session, peer_username: str, **fields: Any
    ) -> dict[str, Any]:
        peer = self.db.get_user_by_username(peer_username)
        if peer is None:
            raise ChatError("User not found.")
        mapped: dict[str, Any] = {}
        if "pinned" in fields:
            mapped["pinned"] = 1 if fields["pinned"] else 0
        if "archived" in fields:
            mapped["archived"] = 1 if fields["archived"] else 0
        if "muted" in fields:
            if fields["muted"]:
                mapped["muted_until"] = (
                    datetime.now(timezone.utc) + timedelta(days=365)
                ).isoformat()
            else:
                mapped["muted_until"] = None
        if fields.get("clear"):
            conv = self.db.get_conversation(session.user.id, peer.id)
            last_id = conv[-1].id if conv else 0
            mapped["cleared_before_id"] = last_id
        if "disappear_seconds" in fields:
            secs = int(fields["disappear_seconds"] or 0)
            if secs not in (0, 86400, 604800, 7776000):  # off, 24h, 7d, 90d
                raise ChatError("Invalid disappearing message duration.")
            mapped["disappear_seconds"] = secs
        self.db.upsert_chat_settings(session.user.id, peer.id, **mapped)
        return self.db.get_chat_settings(session.user.id, peer.id)

    def set_typing(self, session: Session, peer_username: str) -> None:
        peer = self.db.get_user_by_username(peer_username)
        if peer is None:
            raise ChatError("User not found.")
        self.db.set_typing(session.user.id, peer.id)

    def get_typing(self, session: Session, peer_username: str) -> bool:
        peer = self.db.get_user_by_username(peer_username)
        if peer is None:
            raise ChatError("User not found.")
        stamp = self.db.get_typing(session.user.id, peer.id)
        if not stamp:
            return False
        try:
            ts = datetime.fromisoformat(stamp)
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
            return (datetime.now(timezone.utc) - ts).total_seconds() < 4
        except Exception:
            return False

    def block(self, session: Session, username: str, blocked: bool = True) -> None:
        peer = self.db.get_user_by_username(username)
        if peer is None:
            raise ChatError("User not found.")
        if peer.id == session.user.id:
            raise ChatError("You cannot block yourself.")
        if blocked:
            self.db.block_user(session.user.id, peer.id)
        else:
            self.db.unblock_user(session.user.id, peer.id)

    def heartbeat(self, session: Session) -> None:
        self.db.heartbeat(session.user.id)
        # Recipient device is online → acknowledge inbound delivery.
        self.db.mark_all_delivered_to(session.user.id)

    def presence(self, session: Session, username: str) -> dict[str, Any]:
        peer = self.db.get_user_by_username(username)
        if peer is None:
            raise ChatError("User not found.")
        row = self.db.get_presence_row(peer.id)
        show = True
        last_seen = None
        if row is not None:
            show = bool(row["show_last_seen"] if "show_last_seen" in row.keys() else 1)
            last_seen = row["last_seen"] if show else None
        online = False
        if last_seen:
            try:
                ts = datetime.fromisoformat(last_seen)
                if ts.tzinfo is None:
                    ts = ts.replace(tzinfo=timezone.utc)
                online = (datetime.now(timezone.utc) - ts).total_seconds() < 45
            except Exception:
                online = False
        return {
            "username": peer.username,
            "online": online,
            "last_seen": last_seen if show else None,
            "last_seen_hidden": not show,
        }

    def account_settings(self, session: Session) -> dict[str, Any]:
        row = self.db.get_presence_row(session.user.id)
        wallpaper = (row["wallpaper"] if row and row["wallpaper"] else "default")
        return {
            "show_last_seen": bool(row["show_last_seen"]) if row else True,
            "read_receipts": bool(row["read_receipts"]) if row else True,
            "wallpaper": self._normalize_wallpaper(wallpaper) or "default",
        }

    def update_account_settings(self, session: Session, **fields: Any) -> dict[str, Any]:
        mapped: dict[str, Any] = {}
        if "show_last_seen" in fields:
            mapped["show_last_seen"] = 1 if fields["show_last_seen"] else 0
        if "read_receipts" in fields:
            mapped["read_receipts"] = 1 if fields["read_receipts"] else 0
        if "wallpaper" in fields:
            wallpaper = self._normalize_wallpaper(fields["wallpaper"])
            if wallpaper is None:
                raise ChatError("Invalid wallpaper.")
            if wallpaper.startswith("custom:"):
                media_id = int(wallpaper.split(":", 1)[1])
                self._assert_wallpaper_media_owner(session, media_id)
            mapped["wallpaper"] = wallpaper
        if mapped:
            self.db.update_account_settings(session.user.id, **mapped)
        return self.account_settings(session)

    @staticmethod
    def _normalize_wallpaper(value: Any) -> str | None:
        raw = str(value or "default").strip()
        if raw in ("default", "aurora", "night", "mint", "ember"):
            return raw
        if raw.startswith("custom:"):
            try:
                media_id = int(raw.split(":", 1)[1])
            except (TypeError, ValueError):
                return None
            if media_id <= 0:
                return None
            return f"custom:{media_id}"
        return None

    def _assert_wallpaper_media_owner(self, session: Session, media_id: int) -> None:
        row = self.db.get_media(media_id)
        if row is None:
            raise ChatError("Wallpaper image not found.")
        if int(row["owner_id"]) != session.user.id:
            raise ChatError("Unauthorized wallpaper image.")
        mime = str(row["mime_type"] or "").lower()
        if not mime.startswith("image/"):
            raise ChatError("Wallpaper must be an image.")

    def generate_ai_wallpaper(self, session: Session, prompt: str) -> dict[str, Any]:
        """Generate a wallpaper preview via OpenAI and store it as self-owned media.

        Does NOT apply the wallpaper. The client must call update_account_settings
        after the user explicitly chooses Apply.
        """
        from .image_generation_service import ImageGenerationError, generate_wallpaper_image

        try:
            generated = generate_wallpaper_image(prompt, user_id=session.user.id)
        except ImageGenerationError as exc:
            raise ChatError(str(exc)) from None

        meta = self.upload_media(
            session,
            filename=generated["filename"],
            mime_type=generated["mime_type"],
            data=generated["bytes"],
            peer_username=None,
            group_id=None,
        )
        media_id = int(meta["id"])
        wallpaper = f"custom:{media_id}"
        return {
            "wallpaper": wallpaper,
            "media_id": media_id,
            "preview_url": f"/api/media/{media_id}",
            "prompt": generated["prompt"],
            "applied": False,
        }

    def list_starred(self, session: Session) -> list[dict[str, Any]]:
        ids = self.db.starred_message_ids(session.user.id)
        out = []
        for mid in ids:
            rec = self.db.get_message(mid)
            if not rec:
                continue
            peer_id = rec.recipient_id if rec.sender_id == session.user.id else rec.sender_id
            peer = self.db.get_user_by_id(peer_id)
            if peer is None:
                continue
            text = self._decrypt_record(session, rec, peer)
            out.append(
                {
                    "id": rec.id,
                    "text": text,
                    "created_at": rec.created_at,
                    "contact": peer.username,
                    "display_name": peer.display_name or peer.username,
                    "msg_type": rec.msg_type,
                    "mine": rec.sender_id == session.user.id,
                }
            )
        return out

    def chat_media(self, session: Session, peer_username: str) -> list[dict[str, Any]]:
        peer = self.db.get_user_by_username(peer_username)
        if peer is None:
            raise ChatError("User not found.")
        rows = self.db.chat_media_rows(session.user.id, peer.id)
        return [
            {
                "message_id": r["id"],
                "media_id": r["media_id"],
                "msg_type": r["msg_type"],
                "filename": r["filename"],
                "mime_type": r["mime_type"],
                "size_bytes": r["size_bytes"],
                "created_at": r["created_at"],
                "mine": r["sender_id"] == session.user.id,
            }
            for r in rows
        ]

    def _resolve_gallery_scope(
        self, session: Session, *, contact: str | None, group_id: int | None
    ) -> tuple[int | None, int | None]:
        peer_id = None
        scoped_group = None
        if group_id is not None:
            if not self.db.is_group_member(group_id, session.user.id):
                raise ChatError("Not a group member.")
            scoped_group = group_id
        elif contact:
            peer = self.db.get_user_by_username(contact)
            if peer is None:
                raise ChatError("User not found.")
            peer_id = peer.id
        return peer_id, scoped_group

    @staticmethod
    def _encode_gallery_cursor(created_at: str, sort_key: str) -> str:
        raw = f"{created_at}\n{sort_key}"
        return base64.urlsafe_b64encode(raw.encode("utf-8")).decode("ascii")

    @staticmethod
    def _decode_gallery_cursor(cursor: str | None) -> tuple[str | None, str | None]:
        if not cursor:
            return None, None
        try:
            raw = base64.urlsafe_b64decode(cursor.encode("ascii")).decode("utf-8")
            created_at, sort_key = raw.split("\n", 1)
            return created_at, sort_key
        except Exception as exc:
            raise ChatError("Invalid gallery cursor.") from exc

    def gallery_attachments(
        self,
        session: Session,
        *,
        category: str = "media",
        contact: str | None = None,
        group_id: int | None = None,
        cursor: str | None = None,
        limit: int = 48,
    ) -> dict[str, Any]:
        if category not in ("media", "docs"):
            raise ChatError("Invalid gallery category.")
        limit = max(1, min(int(limit or 48), 100))
        peer_id, scoped_group = self._resolve_gallery_scope(
            session, contact=contact, group_id=group_id
        )
        before_created_at, before_key = self._decode_gallery_cursor(cursor)
        rows = self.db.user_gallery_attachment_rows(
            session.user.id,
            category=category,
            peer_id=peer_id,
            group_id=scoped_group,
            before_created_at=before_created_at,
            before_key=before_key,
            limit=limit + 1,
        )
        has_more = len(rows) > limit
        rows = rows[:limit]
        items = []
        for r in rows:
            media_id = int(r["media_id"])
            items.append(
                {
                    "id": f"{r['chat_kind']}:{r['message_id']}",
                    "message_id": int(r["message_id"]),
                    "media_id": media_id,
                    "msg_type": r["msg_type"],
                    "filename": r["filename"],
                    "mime_type": r["mime_type"],
                    "size_bytes": r["size_bytes"],
                    "created_at": r["created_at"],
                    "chat_kind": r["chat_kind"],
                    "chat_username": r["chat_username"],
                    "chat_name": r["chat_name"],
                    "group_id": int(r["group_id"]) if r["group_id"] is not None else None,
                    "mine": int(r["sender_id"]) == session.user.id,
                    "url": f"/api/media/{media_id}",
                }
            )
        next_cursor = None
        if has_more and rows:
            last = rows[-1]
            next_cursor = self._encode_gallery_cursor(str(last["created_at"]), str(last["sort_key"]))
        return {"items": items, "next_cursor": next_cursor, "has_more": has_more}

    def gallery_links(
        self,
        session: Session,
        *,
        contact: str | None = None,
        group_id: int | None = None,
        cursor: str | None = None,
        limit: int = 40,
    ) -> dict[str, Any]:
        limit = max(1, min(int(limit or 40), 80))
        peer_id, scoped_group = self._resolve_gallery_scope(
            session, contact=contact, group_id=group_id
        )
        before_created_at, before_key = self._decode_gallery_cursor(cursor)
        # Scan a larger message page to find enough URLs after decrypt.
        scan_limit = max(limit * 3, 60)
        rows = self.db.user_gallery_text_message_rows(
            session.user.id,
            msg_types=("text", "gif"),
            peer_id=peer_id,
            group_id=scoped_group,
            before_created_at=before_created_at,
            before_key=before_key,
            limit=scan_limit,
        )
        url_re = re.compile(r"https?://[^\s<>\"']+")
        items: list[dict[str, Any]] = []
        last_row = None
        for r in rows:
            last_row = r
            text = ""
            try:
                if r["chat_kind"] == "dm":
                    peer = self.db.get_user_by_id(int(r["peer_user_id"]))
                    if peer is None:
                        continue
                    rec = MessageRecord(
                        id=int(r["message_id"]),
                        sender_id=int(r["sender_id"]),
                        recipient_id=int(r["recipient_id"]),
                        ciphertext=r["ciphertext"],
                        nonce=r["nonce"],
                        key_for_recipient=r["key_for_recipient"],
                        key_for_sender=r["key_for_sender"],
                        created_at=r["created_at"],
                        msg_type=r["msg_type"],
                    )
                    text = self._decrypt_record(session, rec, peer)
                else:
                    wrap = self.db.get_group_message_key(int(r["message_id"]), session.user.id)
                    if not wrap:
                        continue
                    raw = crypto_engine.decrypt_bytes_with_wrap(
                        r["group_ciphertext"], r["group_nonce"], wrap, session.private_key
                    )
                    text = raw.decode("utf-8", errors="replace")
            except Exception:
                continue

            if r["msg_type"] == "gif" and text.startswith("http"):
                urls = [text.strip()]
            else:
                urls = url_re.findall(text or "")

            for url in urls:
                url = url.rstrip(").,;]")
                try:
                    domain = urlparse(url).netloc or url
                except Exception:
                    domain = url
                items.append(
                    {
                        "id": f"{r['chat_kind']}:{r['message_id']}:{len(items)}",
                        "message_id": int(r["message_id"]),
                        "url": url,
                        "domain": domain,
                        "preview_text": (text or "")[:160],
                        "created_at": r["created_at"],
                        "chat_kind": r["chat_kind"],
                        "chat_username": r["chat_username"],
                        "chat_name": r["chat_name"],
                        "group_id": int(r["group_id"]) if r["group_id"] is not None else None,
                        "mine": int(r["sender_id"]) == session.user.id,
                        "msg_type": r["msg_type"],
                    }
                )
                if len(items) >= limit:
                    break
            if len(items) >= limit:
                break

        has_more = len(rows) >= scan_limit and last_row is not None
        next_cursor = None
        if has_more and last_row is not None:
            next_cursor = self._encode_gallery_cursor(
                str(last_row["created_at"]), str(last_row["sort_key"])
            )
        return {"items": items[:limit], "next_cursor": next_cursor, "has_more": has_more}

    def broadcast(self, session: Session, targets: list[str], text: str) -> list[str]:
        text = (text or "").strip()
        if not text:
            raise ChatError("Broadcast message cannot be empty.")
        if not targets:
            raise ChatError("Select at least one contact.")
        sent: list[str] = []
        for username in targets:
            self.send_message(session, username, text, forwarded=True)
            sent.append(username)
        return sent

    def add_group_member(self, session: Session, group_id: int, username: str) -> None:
        if self.db.group_member_role(group_id, session.user.id) != "admin":
            raise ChatError("Only group admins can add members.")
        user = self.db.get_user_by_username(username)
        if user is None:
            raise ChatError("User not found.")
        self.db.add_group_member(group_id, user.id)

    def remove_group_member(self, session: Session, group_id: int, username: str) -> None:
        role = self.db.group_member_role(group_id, session.user.id)
        if role != "admin" and username != session.user.username:
            raise ChatError("Only admins can remove members.")
        user = self.db.get_user_by_username(username)
        if user is None:
            raise ChatError("User not found.")
        if self.db.group_member_role(group_id, user.id) == "admin" and user.id != session.user.id:
            # prevent removing other admins unless self-leave
            g = self.db.get_group(group_id)
            if g and int(g["owner_id"]) != session.user.id:
                raise ChatError("Only the group owner can remove admins.")
        self.db.remove_group_member(group_id, user.id)

    # ── media ──────────────────────────────────────────────
    def upload_media(
        self,
        session: Session,
        *,
        filename: str,
        mime_type: str,
        data: bytes,
        peer_username: str | None = None,
        group_id: int | None = None,
    ) -> dict[str, Any]:
        if len(data) > 15 * 1024 * 1024:
            raise ChatError("File too large (max 15MB).")
        if group_id is not None:
            if not self.db.is_group_member(group_id, session.user.id):
                raise ChatError("Not a group member.")
            pems = {}
            for uid in self.db.group_member_ids(group_id):
                u = self.db.get_user_by_id(uid)
                if u:
                    pems[uid] = u.public_pem
            ct, nonce, wraps = crypto_engine.encrypt_bytes_for_many(data, pems)
            meta = {
                "mode": "group",
                "nonce": nonce,
                "wraps": {str(k): v for k, v in wraps.items()},
                "group_id": group_id,
            }
            blob = crypto_engine._b64d(ct)
        elif peer_username:
            peer = self.db.get_user_by_username(peer_username)
            if peer is None:
                raise ChatError("Recipient not found.")
            enc = crypto_engine.encrypt_bytes(data, peer.public_pem, session.user.public_pem)
            meta = {
                "mode": "dm",
                "nonce": enc.nonce_b64,
                "key_for_recipient": enc.key_for_recipient_b64,
                "key_for_sender": enc.key_for_sender_b64,
                "peer_id": peer.id,
            }
            blob = crypto_engine._b64d(enc.ciphertext_b64)
        else:
            enc = crypto_engine.encrypt_bytes(
                data, session.user.public_pem, session.user.public_pem
            )
            meta = {
                "mode": "self",
                "nonce": enc.nonce_b64,
                "key_for_recipient": enc.key_for_recipient_b64,
                "key_for_sender": enc.key_for_sender_b64,
                "peer_id": session.user.id,
            }
            blob = crypto_engine._b64d(enc.ciphertext_b64)

        safe_name = re.sub(r"[^a-zA-Z0-9._-]", "_", filename)[:80] or "file.bin"
        storage_name = f"{uuid.uuid4().hex}_{safe_name}.enc"
        path = MEDIA_ROOT / storage_name
        path.write_bytes(blob)
        media_id = self.db.save_media(
            owner_id=session.user.id,
            filename=safe_name,
            mime_type=mime_type or "application/octet-stream",
            size_bytes=len(data),
            storage_path=str(path),
            ciphertext_meta=json.dumps(meta),
        )
        return {
            "id": media_id,
            "filename": safe_name,
            "mime_type": mime_type,
            "size_bytes": len(data),
        }

    def download_media(self, session: Session, media_id: int) -> tuple[bytes, str, str]:
        row = self.db.get_media(media_id)
        if row is None:
            raise ChatError("Media not found.")
        meta = json.loads(row["ciphertext_meta"])
        mode = meta.get("mode")
        owner_id = int(row["owner_id"])
        if mode == "group":
            if not self.db.is_group_member(int(meta["group_id"]), session.user.id):
                raise ChatError("Unauthorized media access.")
        elif mode == "dm":
            peer_id = int(meta.get("peer_id") or 0)
            if session.user.id not in (owner_id, peer_id) and not self.db.media_accessible_by(
                media_id, session.user.id
            ):
                raise ChatError("Unauthorized media access.")
        elif session.user.id != owner_id and not self.db.media_accessible_by(
            media_id, session.user.id
        ):
            raise ChatError("Unauthorized media access.")
        path = Path(row["storage_path"])
        if not path.exists():
            raise ChatError("Media file missing.")
        blob = path.read_bytes()
        try:
            if mode == "group":
                wraps = meta.get("wraps") or {}
                wrap = wraps.get(str(session.user.id)) or wraps.get(session.user.id)
                if not wrap:
                    raise ChatError("No key wrap for this user.")
                data = crypto_engine.decrypt_bytes_with_wrap(
                    crypto_engine._b64e(blob),
                    meta["nonce"],
                    wrap,
                    session.private_key,
                )
            else:
                enc = EncryptedMessage(
                    ciphertext_b64=crypto_engine._b64e(blob),
                    nonce_b64=meta["nonce"],
                    key_for_recipient_b64=meta["key_for_recipient"],
                    key_for_sender_b64=meta["key_for_sender"],
                )
                as_recipient = session.user.id != int(row["owner_id"])
                data = crypto_engine.decrypt_bytes(
                    enc, session.private_key, as_recipient=as_recipient
                )
        except ChatError:
            raise
        except Exception as exc:
            raise ChatError("Could not decrypt media.") from exc
        return data, row["mime_type"], row["filename"]

    # ── status ─────────────────────────────────────────────
    def create_status(
        self, session: Session, kind: str, body: str, media_id: int | None = None
    ) -> int:
        expires = (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat()
        return self.db.create_status(session.user.id, kind, body or "", media_id, expires)

    def list_statuses(self, session: Session) -> list[dict[str, Any]]:
        rows = self.db.list_active_statuses()
        by_user: dict[int, dict[str, Any]] = {}
        for r in rows:
            uid = int(r["user_id"])
            entry = by_user.setdefault(
                uid,
                {
                    "user_id": uid,
                    "username": r["username"],
                    "display_name": r["display_name"] or r["username"],
                    "mine": uid == session.user.id,
                    "items": [],
                },
            )
            entry["items"].append(
                {
                    "id": r["id"],
                    "kind": r["kind"],
                    "body": r["body"],
                    "media_id": r["media_id"],
                    "created_at": r["created_at"],
                    "expires_at": r["expires_at"],
                }
            )
            if uid != session.user.id:
                self.db.view_status(int(r["id"]), session.user.id)
        return list(by_user.values())

    # ── groups ─────────────────────────────────────────────
    def create_group(
        self,
        session: Session,
        name: str,
        member_usernames: list[str],
        description: str = "",
    ) -> dict[str, Any]:
        if not (name or "").strip():
            raise ChatError("Group name required.")
        member_ids = []
        missing: list[str] = []
        seen: set[int] = set()
        for uname in member_usernames or []:
            u = self.db.get_user_by_username(str(uname or "").strip())
            if not u:
                if uname:
                    missing.append(str(uname))
                continue
            if u.id == session.user.id or u.id in seen:
                continue
            seen.add(u.id)
            member_ids.append(u.id)
        if missing:
            raise ChatError(f"Unknown member(s): {', '.join(missing[:5])}")
        if not member_ids:
            raise ChatError("Select at least one member.")
        gid = self.db.create_group(
            name.strip(), session.user.id, member_ids, description=description or ""
        )
        groups = self.db.list_groups_for_user(session.user.id)
        return next(g for g in groups if g["id"] == gid)

    def set_group_avatar(
        self, session: Session, group_id: int, avatar_media_id: int
    ) -> dict[str, Any]:
        if not self.db.is_group_member(group_id, session.user.id):
            raise ChatError("Not a group member.")
        group = self.db.get_group(group_id)
        if group is None:
            raise ChatError("Group not found.")
        # Owner/admin can set the photo
        role = next(
            (m.get("role") for m in group.get("members") or [] if int(m["id"]) == session.user.id),
            "member",
        )
        if int(group["owner_id"]) != session.user.id and role != "admin":
            raise ChatError("Only group admins can set the group photo.")

        media = self.db.get_media(int(avatar_media_id))
        if media is None:
            raise ChatError("Media not found.")
        if int(media["owner_id"]) != session.user.id:
            raise ChatError("You can only use your own uploaded media.")
        mime = str(media.get("mime_type") or "")
        if not mime.startswith("image/"):
            raise ChatError("Group photo must be an image.")

        # Ensure media is readable by all current group members.
        meta = json.loads(media["ciphertext_meta"] or "{}")
        if meta.get("mode") != "group" or int(meta.get("group_id") or 0) != int(group_id):
            raise ChatError("Upload the photo to this group first.")

        self.db.set_group_avatar(group_id, int(avatar_media_id))
        updated = self.db.get_group(group_id)
        assert updated is not None
        return updated

    def send_group_message(
        self,
        session: Session,
        group_id: int,
        text: str,
        *,
        msg_type: str = "text",
        media_id: int | None = None,
        reply_to_id: int | None = None,
    ) -> dict[str, Any]:
        if not self.db.is_group_member(group_id, session.user.id):
            raise ChatError("Not a group member.")
        text = (text or "").strip()
        if msg_type in ("text", "sticker", "gif") and not text:
            raise ChatError("Message cannot be empty.")
        member_ids = self.db.group_member_ids(group_id)
        pems = {}
        for uid in member_ids:
            u = self.db.get_user_by_id(uid)
            if u:
                pems[uid] = u.public_pem
        payload = (text if msg_type in ("text", "sticker", "gif") else (text or msg_type)).encode("utf-8")
        ct, nonce, wraps = crypto_engine.encrypt_bytes_for_many(payload, pems)
        mid = self.db.save_group_message(
            group_id,
            session.user.id,
            ct,
            nonce,
            wraps,
            msg_type=msg_type,
            media_id=media_id,
            reply_to_id=reply_to_id,
        )
        return {"id": mid}

    def get_group_messages(self, session: Session, group_id: int) -> list[dict[str, Any]]:
        if not self.db.is_group_member(group_id, session.user.id):
            raise ChatError("Not a group member.")
        rows = self.db.get_group_messages(group_id)
        out = []
        for r in rows:
            wrap = self.db.get_group_message_key(int(r["id"]), session.user.id)
            text = "[Unable to decrypt]"
            if wrap:
                try:
                    raw = crypto_engine.decrypt_bytes_with_wrap(
                        r["ciphertext"], r["nonce"], wrap, session.private_key
                    )
                    text = raw.decode("utf-8")
                except Exception:
                    pass
            out.append(
                {
                    "id": r["id"],
                    "sender": r["sender_username"],
                    "sender_id": r["sender_id"],
                    "text": text,
                    "created_at": r["created_at"],
                    "mine": r["sender_id"] == session.user.id,
                    "msg_type": r["msg_type"],
                    "media_id": r["media_id"],
                    "reply_to_id": r["reply_to_id"],
                }
            )
        return out

    # ── calls ──────────────────────────────────────────────
    def start_call(
        self, session: Session, peer_username: str, media: str = "audio"
    ) -> dict[str, Any]:
        peer = self.db.get_user_by_username(peer_username)
        if peer is None:
            raise ChatError("User not found.")
        call_id = uuid.uuid4().hex
        self.db.save_call_history(call_id, session.user.id, peer.id, media, "ringing")
        self.db.add_call_signal(
            call_id,
            session.user.id,
            peer.id,
            "invite",
            {"media": media, "from": session.user.username},
        )
        return {"call_id": call_id, "media": media, "peer": peer.username}

    def signal_call(
        self, session: Session, call_id: str, to_username: str, kind: str, payload: dict
    ) -> None:
        peer = self.db.get_user_by_username(to_username)
        if peer is None:
            raise ChatError("User not found.")
        self.db.add_call_signal(call_id, session.user.id, peer.id, kind, payload or {})
        if kind in ("end", "reject"):
            self.db.update_call_status(call_id, kind)
        elif kind == "accept":
            self.db.update_call_status(call_id, "active")

    def poll_signals(self, session: Session) -> list[dict[str, Any]]:
        return self.db.pop_call_signals(session.user.id)

    def call_history(self, session: Session) -> list[dict[str, Any]]:
        return self.db.list_call_history(session.user.id)
