"""
Database persistence for CipherLink.

Production / Render: PostgreSQL via DATABASE_URL (free Render Postgres).
Local fallback: SQLite file when DATABASE_URL is not set.
"""

from __future__ import annotations

import json
import os
import sqlite3
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


@dataclass
class UserRecord:
    id: int
    username: str
    password_hash: str
    password_salt: str
    public_pem: str
    private_pem_encrypted: str
    private_key_salt: str
    auth_provider: str = "password"
    google_sub: str | None = None
    email: str | None = None
    display_name: str | None = None
    about: str | None = None
    avatar_media_id: int | None = None


@dataclass
class MessageRecord:
    id: int
    sender_id: int
    recipient_id: int
    ciphertext: str
    nonce: str
    key_for_recipient: str
    key_for_sender: str
    created_at: str
    reply_to_id: int | None = None
    msg_type: str = "text"
    media_id: int | None = None
    deleted_for_sender: int = 0
    deleted_for_recipient: int = 0
    deleted_everyone: int = 0
    delivered_at: str | None = None
    read_at: str | None = None
    forwarded: int = 0


class Row(dict):
    def keys(self):  # type: ignore[override]
        return list(super().keys())


def _normalize_database_url(url: str) -> str:
    """Render often provides postgres://; psycopg wants postgresql://."""
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://") :]
    # Render external connections need TLS
    if "sslmode=" not in url and "localhost" not in url and "127.0.0.1" not in url:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}sslmode=require"
    return url


def _row_to_user(row: Any) -> UserRecord:
    keys = row.keys() if hasattr(row, "keys") else row
    get = row.__getitem__
    return UserRecord(
        id=int(get("id")),
        username=get("username"),
        password_hash=get("password_hash"),
        password_salt=get("password_salt"),
        public_pem=get("public_pem"),
        private_pem_encrypted=get("private_pem_encrypted"),
        private_key_salt=get("private_key_salt"),
        auth_provider=get("auth_provider") if "auth_provider" in keys else "password",
        google_sub=get("google_sub") if "google_sub" in keys else None,
        email=get("email") if "email" in keys else None,
        display_name=get("display_name") if "display_name" in keys else None,
        about=get("about") if "about" in keys else None,
        avatar_media_id=get("avatar_media_id") if "avatar_media_id" in keys else None,
    )


def _row_to_message(row: Any) -> MessageRecord:
    keys = row.keys() if hasattr(row, "keys") else row
    get = row.__getitem__
    return MessageRecord(
        id=int(get("id")),
        sender_id=int(get("sender_id")),
        recipient_id=int(get("recipient_id")),
        ciphertext=get("ciphertext") or "",
        nonce=get("nonce") or "",
        key_for_recipient=get("key_for_recipient") or "",
        key_for_sender=get("key_for_sender") or "",
        created_at=get("created_at"),
        reply_to_id=get("reply_to_id") if "reply_to_id" in keys else None,
        msg_type=(get("msg_type") if "msg_type" in keys and get("msg_type") else "text"),
        media_id=get("media_id") if "media_id" in keys else None,
        deleted_for_sender=int(get("deleted_for_sender") or 0) if "deleted_for_sender" in keys else 0,
        deleted_for_recipient=int(get("deleted_for_recipient") or 0)
        if "deleted_for_recipient" in keys
        else 0,
        deleted_everyone=int(get("deleted_everyone") or 0) if "deleted_everyone" in keys else 0,
        delivered_at=get("delivered_at") if "delivered_at" in keys else None,
        read_at=get("read_at") if "read_at" in keys else None,
        forwarded=int(get("forwarded") or 0) if "forwarded" in keys else 0,
    )


# ═══════════════════════════════════════════════════════════
# PostgreSQL (Render free tier)
# ═══════════════════════════════════════════════════════════


class PostgresDatabase:
    def __init__(self, database_url: str) -> None:
        import psycopg
        from psycopg.rows import dict_row

        self._psycopg = psycopg
        self._dict_row = dict_row
        self.database_url = _normalize_database_url(database_url)
        self._init_schema()

    def connect(self):
        return self._psycopg.connect(self.database_url, row_factory=self._dict_row)

    @contextmanager
    def _connection(self) -> Iterator[Any]:
        conn = self.connect()
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def _init_schema(self) -> None:
        with self._connection() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id SERIAL PRIMARY KEY,
                    username TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    password_salt TEXT NOT NULL,
                    public_pem TEXT NOT NULL,
                    private_pem_encrypted TEXT NOT NULL,
                    private_key_salt TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    auth_provider TEXT NOT NULL DEFAULT 'password',
                    google_sub TEXT,
                    email TEXT,
                    display_name TEXT,
                    about TEXT,
                    avatar_media_id INTEGER
                );

                CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub
                ON users(google_sub) WHERE google_sub IS NOT NULL;

                CREATE TABLE IF NOT EXISTS messages (
                    id SERIAL PRIMARY KEY,
                    sender_id INTEGER NOT NULL REFERENCES users(id),
                    recipient_id INTEGER NOT NULL REFERENCES users(id),
                    ciphertext TEXT NOT NULL,
                    nonce TEXT NOT NULL,
                    key_for_recipient TEXT NOT NULL,
                    key_for_sender TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    reply_to_id INTEGER,
                    msg_type TEXT NOT NULL DEFAULT 'text',
                    media_id INTEGER,
                    deleted_for_sender INTEGER NOT NULL DEFAULT 0,
                    deleted_for_recipient INTEGER NOT NULL DEFAULT 0,
                    deleted_everyone INTEGER NOT NULL DEFAULT 0,
                    delivered_at TEXT,
                    read_at TEXT,
                    forwarded INTEGER NOT NULL DEFAULT 0
                );

                CREATE INDEX IF NOT EXISTS idx_messages_pair
                ON messages(sender_id, recipient_id, created_at);

                CREATE TABLE IF NOT EXISTS chat_settings (
                    user_id INTEGER NOT NULL REFERENCES users(id),
                    peer_id INTEGER NOT NULL REFERENCES users(id),
                    pinned INTEGER NOT NULL DEFAULT 0,
                    archived INTEGER NOT NULL DEFAULT 0,
                    muted_until TEXT,
                    cleared_before_id INTEGER NOT NULL DEFAULT 0,
                    PRIMARY KEY (user_id, peer_id)
                );

                CREATE TABLE IF NOT EXISTS message_stars (
                    user_id INTEGER NOT NULL REFERENCES users(id),
                    message_id INTEGER NOT NULL REFERENCES messages(id),
                    created_at TEXT NOT NULL,
                    PRIMARY KEY (user_id, message_id)
                );

                CREATE TABLE IF NOT EXISTS message_reactions (
                    message_id INTEGER NOT NULL REFERENCES messages(id),
                    user_id INTEGER NOT NULL REFERENCES users(id),
                    emoji TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    PRIMARY KEY (message_id, user_id)
                );

                CREATE TABLE IF NOT EXISTS media_files (
                    id SERIAL PRIMARY KEY,
                    owner_id INTEGER NOT NULL REFERENCES users(id),
                    filename TEXT NOT NULL,
                    mime_type TEXT NOT NULL,
                    size_bytes INTEGER NOT NULL,
                    storage_path TEXT NOT NULL,
                    ciphertext_meta TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS typing_status (
                    user_id INTEGER NOT NULL,
                    peer_id INTEGER NOT NULL,
                    updated_at TEXT NOT NULL,
                    PRIMARY KEY (user_id, peer_id)
                );

                CREATE TABLE IF NOT EXISTS status_posts (
                    id SERIAL PRIMARY KEY,
                    user_id INTEGER NOT NULL REFERENCES users(id),
                    kind TEXT NOT NULL DEFAULT 'text',
                    body TEXT NOT NULL,
                    media_id INTEGER,
                    created_at TEXT NOT NULL,
                    expires_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS status_views (
                    status_id INTEGER NOT NULL REFERENCES status_posts(id),
                    viewer_id INTEGER NOT NULL REFERENCES users(id),
                    viewed_at TEXT NOT NULL,
                    PRIMARY KEY (status_id, viewer_id)
                );

                CREATE TABLE IF NOT EXISTS blocks (
                    user_id INTEGER NOT NULL,
                    blocked_id INTEGER NOT NULL,
                    created_at TEXT NOT NULL,
                    PRIMARY KEY (user_id, blocked_id)
                );

                CREATE TABLE IF NOT EXISTS chat_groups (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    description TEXT,
                    owner_id INTEGER NOT NULL REFERENCES users(id),
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS group_members (
                    group_id INTEGER NOT NULL REFERENCES chat_groups(id),
                    user_id INTEGER NOT NULL REFERENCES users(id),
                    role TEXT NOT NULL DEFAULT 'member',
                    joined_at TEXT NOT NULL,
                    PRIMARY KEY (group_id, user_id)
                );

                CREATE TABLE IF NOT EXISTS group_messages (
                    id SERIAL PRIMARY KEY,
                    group_id INTEGER NOT NULL REFERENCES chat_groups(id),
                    sender_id INTEGER NOT NULL REFERENCES users(id),
                    ciphertext TEXT NOT NULL,
                    nonce TEXT NOT NULL,
                    msg_type TEXT NOT NULL DEFAULT 'text',
                    media_id INTEGER,
                    reply_to_id INTEGER,
                    deleted_everyone INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS group_message_keys (
                    message_id INTEGER NOT NULL REFERENCES group_messages(id),
                    user_id INTEGER NOT NULL REFERENCES users(id),
                    wrapped_key TEXT NOT NULL,
                    PRIMARY KEY (message_id, user_id)
                );

                CREATE TABLE IF NOT EXISTS call_signals (
                    id SERIAL PRIMARY KEY,
                    call_id TEXT NOT NULL,
                    from_user INTEGER NOT NULL,
                    to_user INTEGER NOT NULL,
                    kind TEXT NOT NULL,
                    payload TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS call_history (
                    id SERIAL PRIMARY KEY,
                    call_id TEXT NOT NULL,
                    caller_id INTEGER NOT NULL,
                    callee_id INTEGER NOT NULL,
                    media TEXT NOT NULL DEFAULT 'audio',
                    status TEXT NOT NULL,
                    started_at TEXT NOT NULL,
                    ended_at TEXT
                );
                """
            )
            self._ensure_columns(conn)

    def _ensure_columns(self, conn: Any) -> None:
        alters = [
            ("users", "auth_provider", "TEXT NOT NULL DEFAULT 'password'"),
            ("users", "google_sub", "TEXT"),
            ("users", "email", "TEXT"),
            ("users", "display_name", "TEXT"),
            ("users", "about", "TEXT"),
            ("users", "avatar_media_id", "INTEGER"),
            ("messages", "reply_to_id", "INTEGER"),
            ("messages", "msg_type", "TEXT NOT NULL DEFAULT 'text'"),
            ("messages", "media_id", "INTEGER"),
            ("messages", "deleted_for_sender", "INTEGER NOT NULL DEFAULT 0"),
            ("messages", "deleted_for_recipient", "INTEGER NOT NULL DEFAULT 0"),
            ("messages", "deleted_everyone", "INTEGER NOT NULL DEFAULT 0"),
            ("messages", "delivered_at", "TEXT"),
            ("messages", "read_at", "TEXT"),
            ("messages", "forwarded", "INTEGER NOT NULL DEFAULT 0"),
            ("users", "last_seen", "TEXT"),
            ("users", "show_last_seen", "INTEGER NOT NULL DEFAULT 1"),
            ("users", "read_receipts", "INTEGER NOT NULL DEFAULT 1"),
            ("users", "wallpaper", "TEXT"),
            ("chat_settings", "disappear_seconds", "INTEGER NOT NULL DEFAULT 0"),
            ("chat_groups", "description", "TEXT"),
            ("chat_groups", "avatar_media_id", "INTEGER"),
        ]
        for table, column, decl in alters:
            exists = conn.execute(
                """
                SELECT 1 FROM information_schema.columns
                WHERE table_name = %s AND column_name = %s
                """,
                (table, column),
            ).fetchone()
            if not exists:
                conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {decl}")

    def create_user(
        self,
        username: str,
        password_hash: str,
        password_salt: str,
        public_pem: str,
        private_pem_encrypted: str,
        private_key_salt: str,
        *,
        auth_provider: str = "password",
        google_sub: str | None = None,
        email: str | None = None,
    ) -> UserRecord:
        now = _now()
        with self._connection() as conn:
            row = conn.execute(
                """
                INSERT INTO users (
                    username, password_hash, password_salt,
                    public_pem, private_pem_encrypted, private_key_salt, created_at,
                    auth_provider, google_sub, email, display_name, about
                ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                RETURNING id
                """,
                (
                    username.strip(),
                    password_hash,
                    password_salt,
                    public_pem,
                    private_pem_encrypted,
                    private_key_salt,
                    now,
                    auth_provider,
                    google_sub,
                    email,
                    username.strip(),
                    "Hey there! I am using CipherLink.",
                ),
            ).fetchone()
            user_id = int(row["id"])
        user = self.get_user_by_id(user_id)
        assert user is not None
        return user

    def get_user_by_username(self, username: str) -> UserRecord | None:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT * FROM users WHERE LOWER(username) = LOWER(%s)",
                (username.strip(),),
            ).fetchone()
        return _row_to_user(row) if row else None

    def get_user_by_google_sub(self, google_sub: str) -> UserRecord | None:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT * FROM users WHERE google_sub = %s", (google_sub,)
            ).fetchone()
        return _row_to_user(row) if row else None

    def get_user_by_id(self, user_id: int) -> UserRecord | None:
        with self._connection() as conn:
            row = conn.execute("SELECT * FROM users WHERE id = %s", (user_id,)).fetchone()
        return _row_to_user(row) if row else None

    def list_users(self, exclude_user_id: int | None = None) -> list[UserRecord]:
        with self._connection() as conn:
            if exclude_user_id is None:
                rows = conn.execute("SELECT * FROM users ORDER BY username").fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM users WHERE id != %s ORDER BY username",
                    (exclude_user_id,),
                ).fetchall()
        return [_row_to_user(r) for r in rows]

    def update_profile(
        self,
        user_id: int,
        *,
        display_name: str | None = None,
        about: str | None = None,
        avatar_media_id: int | None = None,
    ) -> None:
        with self._connection() as conn:
            if display_name is not None:
                conn.execute(
                    "UPDATE users SET display_name = %s WHERE id = %s",
                    (display_name.strip()[:80], user_id),
                )
            if about is not None:
                conn.execute(
                    "UPDATE users SET about = %s WHERE id = %s",
                    (about.strip()[:200], user_id),
                )
            if avatar_media_id is not None:
                conn.execute(
                    "UPDATE users SET avatar_media_id = %s WHERE id = %s",
                    (avatar_media_id, user_id),
                )

    def save_message(
        self,
        sender_id: int,
        recipient_id: int,
        ciphertext: str,
        nonce: str,
        key_for_recipient: str,
        key_for_sender: str,
        *,
        reply_to_id: int | None = None,
        msg_type: str = "text",
        media_id: int | None = None,
        forwarded: bool = False,
    ) -> MessageRecord:
        now = _now()
        with self._connection() as conn:
            row = conn.execute(
                """
                INSERT INTO messages (
                    sender_id, recipient_id, ciphertext, nonce,
                    key_for_recipient, key_for_sender, created_at,
                    reply_to_id, msg_type, media_id, forwarded, delivered_at
                ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                RETURNING *
                """,
                (
                    sender_id,
                    recipient_id,
                    ciphertext,
                    nonce,
                    key_for_recipient,
                    key_for_sender,
                    now,
                    reply_to_id,
                    msg_type,
                    media_id,
                    1 if forwarded else 0,
                    # Leave undelivered until recipient device acknowledges (heartbeat / open chat).
                    # Self-chat is delivered+read immediately.
                    now if sender_id == recipient_id else None,
                ),
            ).fetchone()
            if sender_id == recipient_id and row is not None:
                conn.execute(
                    """
                    UPDATE messages
                    SET read_at = COALESCE(read_at, %s)
                    WHERE id = %s
                    """,
                    (now, int(row["id"])),
                )
                row = conn.execute(
                    "SELECT * FROM messages WHERE id = %s", (int(row["id"]),)
                ).fetchone()
        return _row_to_message(row)

    def get_message(self, message_id: int) -> MessageRecord | None:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT * FROM messages WHERE id = %s", (message_id,)
            ).fetchone()
        return _row_to_message(row) if row else None

    def get_conversation(self, user_a: int, user_b: int, limit: int | None = 200) -> list[MessageRecord]:
        with self._connection() as conn:
            settings = conn.execute(
                "SELECT cleared_before_id FROM chat_settings WHERE user_id = %s AND peer_id = %s",
                (user_a, user_b),
            ).fetchone()
            cleared = int(settings["cleared_before_id"]) if settings else 0
            if limit is None or limit <= 0:
                rows = conn.execute(
                    """
                    SELECT * FROM messages
                    WHERE ((sender_id = %s AND recipient_id = %s)
                        OR (sender_id = %s AND recipient_id = %s))
                      AND id > %s
                    ORDER BY created_at ASC, id ASC
                    """,
                    (user_a, user_b, user_b, user_a, cleared),
                ).fetchall()
            else:
                rows = conn.execute(
                    """
                    SELECT * FROM (
                        SELECT * FROM messages
                        WHERE ((sender_id = %s AND recipient_id = %s)
                            OR (sender_id = %s AND recipient_id = %s))
                          AND id > %s
                        ORDER BY id DESC
                        LIMIT %s
                    ) recent
                    ORDER BY created_at ASC, id ASC
                    """,
                    (user_a, user_b, user_b, user_a, cleared, int(limit)),
                ).fetchall()
        return [_row_to_message(r) for r in rows]

    def mark_delivered(self, user_id: int, peer_id: int) -> None:
        now = _now()
        with self._connection() as conn:
            conn.execute(
                """
                UPDATE messages SET delivered_at = COALESCE(delivered_at, %s)
                WHERE recipient_id = %s AND sender_id = %s AND delivered_at IS NULL
                  AND deleted_everyone = 0
                """,
                (now, user_id, peer_id),
            )

    def mark_all_delivered_to(self, user_id: int) -> None:
        """Mark all inbound messages as delivered when the recipient's client is online."""
        now = _now()
        with self._connection() as conn:
            conn.execute(
                """
                UPDATE messages SET delivered_at = COALESCE(delivered_at, %s)
                WHERE recipient_id = %s AND delivered_at IS NULL AND deleted_everyone = 0
                """,
                (now, user_id),
            )

    def mark_read(self, user_id: int, peer_id: int) -> None:
        now = _now()
        with self._connection() as conn:
            conn.execute(
                """
                UPDATE messages SET
                    delivered_at = COALESCE(delivered_at, %s),
                    read_at = COALESCE(read_at, %s)
                WHERE recipient_id = %s AND sender_id = %s AND read_at IS NULL
                  AND deleted_everyone = 0
                """,
                (now, now, user_id, peer_id),
            )

    def delete_message_for_me(self, user_id: int, message_id: int) -> bool:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT * FROM messages WHERE id = %s", (message_id,)
            ).fetchone()
            if not row:
                return False
            if row["sender_id"] == user_id:
                conn.execute(
                    "UPDATE messages SET deleted_for_sender = 1 WHERE id = %s",
                    (message_id,),
                )
            elif row["recipient_id"] == user_id:
                conn.execute(
                    "UPDATE messages SET deleted_for_recipient = 1 WHERE id = %s",
                    (message_id,),
                )
            else:
                return False
        return True

    def delete_message_everyone(self, user_id: int, message_id: int) -> bool:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT * FROM messages WHERE id = %s", (message_id,)
            ).fetchone()
            if not row or row["sender_id"] != user_id:
                return False
            conn.execute(
                """
                UPDATE messages SET deleted_everyone = 1, ciphertext = '', nonce = '',
                key_for_recipient = '', key_for_sender = '' WHERE id = %s
                """,
                (message_id,),
            )
        return True

    def toggle_star(self, user_id: int, message_id: int) -> bool:
        with self._connection() as conn:
            existing = conn.execute(
                "SELECT 1 FROM message_stars WHERE user_id = %s AND message_id = %s",
                (user_id, message_id),
            ).fetchone()
            if existing:
                conn.execute(
                    "DELETE FROM message_stars WHERE user_id = %s AND message_id = %s",
                    (user_id, message_id),
                )
                return False
            conn.execute(
                "INSERT INTO message_stars (user_id, message_id, created_at) VALUES (%s,%s,%s)",
                (user_id, message_id, _now()),
            )
            return True

    def list_stars(self, user_id: int, message_ids: list[int]) -> set[int]:
        if not message_ids:
            return set()
        with self._connection() as conn:
            rows = conn.execute(
                "SELECT message_id FROM message_stars WHERE user_id = %s AND message_id = ANY(%s)",
                (user_id, message_ids),
            ).fetchall()
        return {int(r["message_id"]) for r in rows}

    def set_reaction(self, user_id: int, message_id: int, emoji: str | None) -> None:
        with self._connection() as conn:
            conn.execute(
                "DELETE FROM message_reactions WHERE message_id = %s AND user_id = %s",
                (message_id, user_id),
            )
            if emoji:
                conn.execute(
                    """
                    INSERT INTO message_reactions (message_id, user_id, emoji, created_at)
                    VALUES (%s,%s,%s,%s)
                    """,
                    (message_id, user_id, emoji[:8], _now()),
                )

    def reactions_for(self, message_ids: list[int]) -> dict[int, list[dict[str, Any]]]:
        if not message_ids:
            return {}
        with self._connection() as conn:
            rows = conn.execute(
                """
                SELECT r.message_id, r.emoji, r.user_id, u.username
                FROM message_reactions r
                JOIN users u ON u.id = r.user_id
                WHERE r.message_id = ANY(%s)
                """,
                (message_ids,),
            ).fetchall()
        out: dict[int, list[dict[str, Any]]] = {}
        for r in rows:
            out.setdefault(int(r["message_id"]), []).append(
                {"emoji": r["emoji"], "user_id": r["user_id"], "username": r["username"]}
            )
        return out

    def get_chat_settings(self, user_id: int, peer_id: int) -> dict[str, Any]:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT * FROM chat_settings WHERE user_id = %s AND peer_id = %s",
                (user_id, peer_id),
            ).fetchone()
        if not row:
            return {
                "pinned": False,
                "archived": False,
                "muted_until": None,
                "cleared_before_id": 0,
                "disappear_seconds": 0,
            }
        return {
            "pinned": bool(row["pinned"]),
            "archived": bool(row["archived"]),
            "muted_until": row["muted_until"],
            "cleared_before_id": int(row["cleared_before_id"] or 0),
            "disappear_seconds": int(row["disappear_seconds"] or 0)
            if "disappear_seconds" in row.keys()
            else 0,
        }

    def upsert_chat_settings(self, user_id: int, peer_id: int, **fields: Any) -> None:
        with self._connection() as conn:
            conn.execute(
                """
                INSERT INTO chat_settings (user_id, peer_id, pinned, archived, muted_until, cleared_before_id)
                VALUES (%s,%s,0,0,NULL,0)
                ON CONFLICT (user_id, peer_id) DO NOTHING
                """,
                (user_id, peer_id),
            )
            allowed = {"pinned", "archived", "muted_until", "cleared_before_id", "disappear_seconds"}
            for key, value in fields.items():
                if key not in allowed:
                    continue
                conn.execute(
                    f"UPDATE chat_settings SET {key} = %s WHERE user_id = %s AND peer_id = %s",
                    (value, user_id, peer_id),
                )

    def get_self_chat_last(self, user_id: int) -> Any:
        """Latest message in the user's note-to-self thread (sender == recipient)."""
        with self._connection() as conn:
            settings = conn.execute(
                "SELECT * FROM chat_settings WHERE user_id = %s AND peer_id = %s",
                (user_id, user_id),
            ).fetchone()
            cleared = int(settings["cleared_before_id"]) if settings else 0
            return conn.execute(
                """
                SELECT * FROM messages
                WHERE sender_id = %s AND recipient_id = %s
                  AND id > %s AND deleted_everyone = 0
                ORDER BY id DESC LIMIT 1
                """,
                (user_id, user_id, cleared),
            ).fetchone()

    def get_self_chat_settings(self, user_id: int) -> Any:
        with self._connection() as conn:
            return conn.execute(
                "SELECT * FROM chat_settings WHERE user_id = %s AND peer_id = %s",
                (user_id, user_id),
            ).fetchone()

    def chat_list_rows(self, user_id: int) -> list[dict[str, Any]]:
        """Build DM chat rows with a small fixed number of queries (not N+1 per user)."""
        with self._connection() as conn:
            blocked = {
                int(r["blocked_id"])
                for r in conn.execute(
                    "SELECT blocked_id FROM blocks WHERE user_id = %s", (user_id,)
                ).fetchall()
            }
            settings_by_peer = {
                int(s["peer_id"]): s
                for s in conn.execute(
                    "SELECT * FROM chat_settings WHERE user_id = %s", (user_id,)
                ).fetchall()
            }
            users = conn.execute(
                "SELECT id, username, display_name, about, avatar_media_id FROM users WHERE id != %s",
                (user_id,),
            ).fetchall()

            last_rows = conn.execute(
                """
                SELECT m.*
                FROM messages m
                INNER JOIN (
                    SELECT
                        CASE WHEN sender_id = %s THEN recipient_id ELSE sender_id END AS peer_id,
                        MAX(id) AS max_id
                    FROM messages
                    WHERE (sender_id = %s OR recipient_id = %s)
                      AND deleted_everyone = 0
                    GROUP BY 1
                ) t ON m.id = t.max_id
                """,
                (user_id, user_id, user_id),
            ).fetchall()
            last_by_peer: dict[int, Any] = {}
            for last in last_rows:
                peer_id = int(
                    last["recipient_id"] if int(last["sender_id"]) == user_id else last["sender_id"]
                )
                settings = settings_by_peer.get(peer_id)
                cleared = int(settings["cleared_before_id"]) if settings else 0
                if int(last["id"]) <= cleared:
                    continue
                last_by_peer[peer_id] = last

            unread_rows = conn.execute(
                """
                SELECT m.sender_id AS peer_id, COUNT(*) AS c
                FROM messages m
                LEFT JOIN chat_settings cs
                  ON cs.user_id = %s AND cs.peer_id = m.sender_id
                WHERE m.recipient_id = %s
                  AND m.read_at IS NULL
                  AND m.deleted_everyone = 0
                  AND m.deleted_for_recipient = 0
                  AND m.id > COALESCE(cs.cleared_before_id, 0)
                GROUP BY m.sender_id
                """,
                (user_id, user_id),
            ).fetchall()
            unread_by_peer = {int(r["peer_id"]): int(r["c"]) for r in unread_rows}

            result = []
            for u in users:
                peer_id = int(u["id"])
                if peer_id in blocked:
                    continue
                settings = settings_by_peer.get(peer_id)
                last = last_by_peer.get(peer_id)
                result.append(
                    {
                        "id": peer_id,
                        "username": u["username"],
                        "display_name": u["display_name"] or u["username"],
                        "about": u["about"] or "",
                        "avatar_media_id": u["avatar_media_id"],
                        "pinned": bool(settings["pinned"]) if settings else False,
                        "archived": bool(settings["archived"]) if settings else False,
                        "muted_until": settings["muted_until"] if settings else None,
                        "disappear_seconds": int(settings["disappear_seconds"] or 0)
                        if settings and "disappear_seconds" in settings.keys()
                        else 0,
                        "unread": unread_by_peer.get(peer_id, 0),
                        "last_message_id": int(last["id"]) if last else None,
                        "last_message_at": last["created_at"] if last else None,
                        "last_msg_type": last["msg_type"] if last else None,
                        "last_sender_id": int(last["sender_id"]) if last else None,
                        "last_ciphertext": last["ciphertext"] if last else None,
                        "last_nonce": last["nonce"] if last else None,
                        "last_key_for_recipient": last["key_for_recipient"] if last else None,
                        "last_key_for_sender": last["key_for_sender"] if last else None,
                        "last_deleted_everyone": int(last["deleted_everyone"]) if last else 0,
                        "is_self": False,
                    }
                )
        return result

    def save_media(
        self,
        owner_id: int,
        filename: str,
        mime_type: str,
        size_bytes: int,
        storage_path: str,
        ciphertext_meta: str,
    ) -> int:
        with self._connection() as conn:
            row = conn.execute(
                """
                INSERT INTO media_files
                (owner_id, filename, mime_type, size_bytes, storage_path, ciphertext_meta, created_at)
                VALUES (%s,%s,%s,%s,%s,%s,%s) RETURNING id
                """,
                (owner_id, filename, mime_type, size_bytes, storage_path, ciphertext_meta, _now()),
            ).fetchone()
            return int(row["id"])

    def get_media(self, media_id: int) -> Any:
        with self._connection() as conn:
            return conn.execute(
                "SELECT * FROM media_files WHERE id = %s", (media_id,)
            ).fetchone()

    def get_media_many(self, media_ids: list[int]) -> dict[int, Any]:
        ids = sorted({int(i) for i in media_ids if i})
        if not ids:
            return {}
        with self._connection() as conn:
            rows = conn.execute(
                "SELECT * FROM media_files WHERE id = ANY(%s)",
                (ids,),
            ).fetchall()
        return {int(r["id"]): r for r in rows}

    def media_accessible_by(self, media_id: int, user_id: int) -> bool:
        with self._connection() as conn:
            media = conn.execute(
                "SELECT owner_id FROM media_files WHERE id = %s", (media_id,)
            ).fetchone()
            if not media:
                return False
            if int(media["owner_id"]) == user_id:
                return True
            hit = conn.execute(
                """
                SELECT 1 FROM messages
                WHERE media_id = %s AND (sender_id = %s OR recipient_id = %s)
                LIMIT 1
                """,
                (media_id, user_id, user_id),
            ).fetchone()
            return hit is not None

    def set_typing(self, user_id: int, peer_id: int) -> None:
        with self._connection() as conn:
            conn.execute(
                """
                INSERT INTO typing_status (user_id, peer_id, updated_at) VALUES (%s,%s,%s)
                ON CONFLICT (user_id, peer_id) DO UPDATE SET updated_at = EXCLUDED.updated_at
                """,
                (user_id, peer_id, _now()),
            )

    def get_typing(self, user_id: int, peer_id: int) -> str | None:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT updated_at FROM typing_status WHERE user_id = %s AND peer_id = %s",
                (peer_id, user_id),
            ).fetchone()
        return row["updated_at"] if row else None

    def block_user(self, user_id: int, blocked_id: int) -> None:
        with self._connection() as conn:
            conn.execute(
                """
                INSERT INTO blocks (user_id, blocked_id, created_at) VALUES (%s,%s,%s)
                ON CONFLICT (user_id, blocked_id) DO NOTHING
                """,
                (user_id, blocked_id, _now()),
            )

    def unblock_user(self, user_id: int, blocked_id: int) -> None:
        with self._connection() as conn:
            conn.execute(
                "DELETE FROM blocks WHERE user_id = %s AND blocked_id = %s",
                (user_id, blocked_id),
            )

    def is_blocked(self, user_id: int, other_id: int) -> bool:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT 1 FROM blocks WHERE user_id = %s AND blocked_id = %s",
                (user_id, other_id),
            ).fetchone()
        return row is not None

    def create_status(
        self, user_id: int, kind: str, body: str, media_id: int | None, expires_at: str
    ) -> int:
        with self._connection() as conn:
            row = conn.execute(
                """
                INSERT INTO status_posts (user_id, kind, body, media_id, created_at, expires_at)
                VALUES (%s,%s,%s,%s,%s,%s) RETURNING id
                """,
                (user_id, kind, body, media_id, _now(), expires_at),
            ).fetchone()
            return int(row["id"])

    def list_active_statuses(self) -> list[Any]:
        now = _now()
        with self._connection() as conn:
            return conn.execute(
                """
                SELECT s.*, u.username, u.display_name
                FROM status_posts s JOIN users u ON u.id = s.user_id
                WHERE s.expires_at > %s
                ORDER BY s.created_at DESC
                """,
                (now,),
            ).fetchall()

    def view_status(self, status_id: int, viewer_id: int) -> None:
        with self._connection() as conn:
            conn.execute(
                """
                INSERT INTO status_views (status_id, viewer_id, viewed_at) VALUES (%s,%s,%s)
                ON CONFLICT (status_id, viewer_id) DO NOTHING
                """,
                (status_id, viewer_id, _now()),
            )

    def create_group(
        self, name: str, owner_id: int, member_ids: list[int], description: str = ""
    ) -> int:
        now = _now()
        desc = (description or "").strip()[:160]
        with self._connection() as conn:
            row = conn.execute(
                "INSERT INTO chat_groups (name, description, owner_id, created_at) VALUES (%s,%s,%s,%s) RETURNING id",
                (name.strip()[:80], desc or None, owner_id, now),
            ).fetchone()
            gid = int(row["id"])
            for uid in set(member_ids) | {owner_id}:
                role = "admin" if uid == owner_id else "member"
                conn.execute(
                    "INSERT INTO group_members (group_id, user_id, role, joined_at) VALUES (%s,%s,%s,%s)",
                    (gid, uid, role, now),
                )
            return gid

    def set_group_avatar(self, group_id: int, avatar_media_id: int | None) -> None:
        with self._connection() as conn:
            conn.execute(
                "UPDATE chat_groups SET avatar_media_id = %s WHERE id = %s",
                (avatar_media_id, group_id),
            )

    def get_group(self, group_id: int) -> dict[str, Any] | None:
        with self._connection() as conn:
            g = conn.execute(
                "SELECT * FROM chat_groups WHERE id = %s",
                (group_id,),
            ).fetchone()
            if not g:
                return None
            members = conn.execute(
                """
                SELECT u.id, u.username, u.display_name, m.role
                FROM group_members m JOIN users u ON u.id = m.user_id
                WHERE m.group_id = %s
                """,
                (group_id,),
            ).fetchall()
            return {
                "id": g["id"],
                "name": g["name"],
                "description": (g.get("description") if hasattr(g, "get") else (g["description"] if "description" in g.keys() else None)) or "",
                "owner_id": g["owner_id"],
                "avatar_media_id": (g.get("avatar_media_id") if hasattr(g, "get") else (g["avatar_media_id"] if "avatar_media_id" in g.keys() else None)),
                "members": [dict(m) for m in members],
            }

    def list_groups_for_user(self, user_id: int) -> list[dict[str, Any]]:
        with self._connection() as conn:
            groups = conn.execute(
                """
                SELECT g.* FROM chat_groups g
                JOIN group_members m ON m.group_id = g.id
                WHERE m.user_id = %s
                ORDER BY g.created_at DESC
                """,
                (user_id,),
            ).fetchall()
            out = []
            for g in groups:
                members = conn.execute(
                    """
                    SELECT u.id, u.username, u.display_name, m.role
                    FROM group_members m JOIN users u ON u.id = m.user_id
                    WHERE m.group_id = %s
                    """,
                    (g["id"],),
                ).fetchall()
                keys = g.keys() if hasattr(g, "keys") else []
                out.append(
                    {
                        "id": g["id"],
                        "name": g["name"],
                        "description": (g.get("description") if hasattr(g, "get") else (g["description"] if "description" in keys else None)) or "",
                        "owner_id": g["owner_id"],
                        "avatar_media_id": (g.get("avatar_media_id") if hasattr(g, "get") else (g["avatar_media_id"] if "avatar_media_id" in keys else None)),
                        "members": [dict(m) for m in members],
                    }
                )
            return out

    def group_member_ids(self, group_id: int) -> list[int]:
        with self._connection() as conn:
            rows = conn.execute(
                "SELECT user_id FROM group_members WHERE group_id = %s", (group_id,)
            ).fetchall()
        return [int(r["user_id"]) for r in rows]

    def is_group_member(self, group_id: int, user_id: int) -> bool:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT 1 FROM group_members WHERE group_id = %s AND user_id = %s",
                (group_id, user_id),
            ).fetchone()
        return row is not None

    def save_group_message(
        self,
        group_id: int,
        sender_id: int,
        ciphertext: str,
        nonce: str,
        wraps: dict[int, str],
        *,
        msg_type: str = "text",
        media_id: int | None = None,
        reply_to_id: int | None = None,
    ) -> int:
        with self._connection() as conn:
            row = conn.execute(
                """
                INSERT INTO group_messages
                (group_id, sender_id, ciphertext, nonce, msg_type, media_id, reply_to_id, created_at)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id
                """,
                (group_id, sender_id, ciphertext, nonce, msg_type, media_id, reply_to_id, _now()),
            ).fetchone()
            mid = int(row["id"])
            for uid, wrap in wraps.items():
                conn.execute(
                    "INSERT INTO group_message_keys (message_id, user_id, wrapped_key) VALUES (%s,%s,%s)",
                    (mid, uid, wrap),
                )
            return mid

    def get_group_messages(self, group_id: int) -> list[Any]:
        with self._connection() as conn:
            return conn.execute(
                """
                SELECT gm.*, u.username AS sender_username
                FROM group_messages gm JOIN users u ON u.id = gm.sender_id
                WHERE gm.group_id = %s AND gm.deleted_everyone = 0
                ORDER BY gm.id ASC
                """,
                (group_id,),
            ).fetchall()

    def get_group_message_key(self, message_id: int, user_id: int) -> str | None:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT wrapped_key FROM group_message_keys WHERE message_id = %s AND user_id = %s",
                (message_id, user_id),
            ).fetchone()
        return row["wrapped_key"] if row else None

    def get_group(self, group_id: int) -> Any:
        with self._connection() as conn:
            return conn.execute(
                "SELECT * FROM chat_groups WHERE id = %s", (group_id,)
            ).fetchone()

    def add_call_signal(
        self, call_id: str, from_user: int, to_user: int, kind: str, payload: dict
    ) -> None:
        with self._connection() as conn:
            conn.execute(
                """
                INSERT INTO call_signals (call_id, from_user, to_user, kind, payload, created_at)
                VALUES (%s,%s,%s,%s,%s,%s)
                """,
                (call_id, from_user, to_user, kind, json.dumps(payload), _now()),
            )

    def pop_call_signals(self, user_id: int) -> list[dict[str, Any]]:
        with self._connection() as conn:
            rows = conn.execute(
                "SELECT * FROM call_signals WHERE to_user = %s ORDER BY id ASC",
                (user_id,),
            ).fetchall()
            ids = [r["id"] for r in rows]
            if ids:
                conn.execute("DELETE FROM call_signals WHERE id = ANY(%s)", (ids,))
        return [
            {
                "id": r["id"],
                "call_id": r["call_id"],
                "from_user": r["from_user"],
                "to_user": r["to_user"],
                "kind": r["kind"],
                "payload": json.loads(r["payload"]),
                "created_at": r["created_at"],
            }
            for r in rows
        ]

    def save_call_history(
        self, call_id: str, caller_id: int, callee_id: int, media: str, status: str
    ) -> None:
        with self._connection() as conn:
            conn.execute(
                """
                INSERT INTO call_history
                (call_id, caller_id, callee_id, media, status, started_at)
                VALUES (%s,%s,%s,%s,%s,%s)
                """,
                (call_id, caller_id, callee_id, media, status, _now()),
            )

    def update_call_status(self, call_id: str, status: str) -> None:
        with self._connection() as conn:
            conn.execute(
                "UPDATE call_history SET status = %s, ended_at = %s WHERE call_id = %s",
                (status, _now(), call_id),
            )

    def list_call_history(self, user_id: int) -> list[dict[str, Any]]:
        with self._connection() as conn:
            rows = conn.execute(
                """
                SELECT c.*, cu.username AS caller, ce.username AS callee
                FROM call_history c
                JOIN users cu ON cu.id = c.caller_id
                JOIN users ce ON ce.id = c.callee_id
                WHERE c.caller_id = %s OR c.callee_id = %s
                ORDER BY c.id DESC LIMIT 50
                """,
                (user_id, user_id),
            ).fetchall()
        return [dict(r) for r in rows]

    def heartbeat(self, user_id: int) -> None:
        with self._connection() as conn:
            conn.execute("UPDATE users SET last_seen = %s WHERE id = %s", (_now(), user_id))

    def get_presence_row(self, user_id: int) -> Any:
        with self._connection() as conn:
            return conn.execute(
                "SELECT id, username, last_seen, show_last_seen, read_receipts, wallpaper FROM users WHERE id = %s",
                (user_id,),
            ).fetchone()

    def update_account_settings(self, user_id: int, **fields: Any) -> None:
        allowed = {"show_last_seen", "read_receipts", "wallpaper"}
        with self._connection() as conn:
            for key, value in fields.items():
                if key not in allowed:
                    continue
                conn.execute(f"UPDATE users SET {key} = %s WHERE id = %s", (value, user_id))

    def starred_message_ids(self, user_id: int) -> list[int]:
        with self._connection() as conn:
            rows = conn.execute(
                "SELECT message_id FROM message_stars WHERE user_id = %s ORDER BY created_at DESC",
                (user_id,),
            ).fetchall()
        return [int(r["message_id"]) for r in rows]

    def chat_media_rows(self, user_a: int, user_b: int) -> list[Any]:
        with self._connection() as conn:
            return conn.execute(
                """
                SELECT m.id, m.msg_type, m.media_id, m.created_at, m.sender_id, f.filename, f.mime_type, f.size_bytes
                FROM messages m
                LEFT JOIN media_files f ON f.id = m.media_id
                WHERE ((m.sender_id = %s AND m.recipient_id = %s) OR (m.sender_id = %s AND m.recipient_id = %s))
                  AND m.media_id IS NOT NULL AND m.deleted_everyone = 0
                  AND (
                    (m.sender_id = %s AND COALESCE(m.deleted_for_sender, 0) = 0)
                    OR (m.recipient_id = %s AND COALESCE(m.deleted_for_recipient, 0) = 0)
                  )
                ORDER BY m.id DESC
                """,
                (user_a, user_b, user_b, user_a, user_a, user_a),
            ).fetchall()

    def user_gallery_attachment_rows(
        self,
        user_id: int,
        *,
        category: str = "media",
        peer_id: int | None = None,
        group_id: int | None = None,
        before_created_at: str | None = None,
        before_key: str | None = None,
        limit: int = 48,
    ) -> list[Any]:
        """Attachments the user can access (DM participant or group member only)."""
        if category == "docs":
            type_clause_dm = "AND (m.msg_type = 'file' OR (f.mime_type IS NOT NULL AND f.mime_type NOT LIKE 'image/%%' AND f.mime_type NOT LIKE 'video/%%' AND f.mime_type NOT LIKE 'audio/%%'))"
            type_clause_g = "AND (gm.msg_type = 'file' OR (f.mime_type IS NOT NULL AND f.mime_type NOT LIKE 'image/%%' AND f.mime_type NOT LIKE 'video/%%' AND f.mime_type NOT LIKE 'audio/%%'))"
        else:
            type_clause_dm = "AND (m.msg_type IN ('image', 'audio') OR COALESCE(f.mime_type, '') LIKE 'image/%%' OR COALESCE(f.mime_type, '') LIKE 'video/%%')"
            type_clause_g = "AND (gm.msg_type IN ('image', 'audio') OR COALESCE(f.mime_type, '') LIKE 'image/%%' OR COALESCE(f.mime_type, '') LIKE 'video/%%')"

        peer_filter_dm = ""
        peer_args: list[Any] = []
        if peer_id is not None:
            peer_filter_dm = "AND ((m.sender_id = %s AND m.recipient_id = %s) OR (m.sender_id = %s AND m.recipient_id = %s))"
            peer_args = [user_id, peer_id, peer_id, user_id]

        group_filter = ""
        group_args: list[Any] = []
        if group_id is not None:
            group_filter = "AND gm.group_id = %s"
            group_args = [group_id]

        cursor_sql = ""
        cursor_args: list[Any] = []
        if before_created_at and before_key:
            cursor_sql = "AND (t.created_at < %s OR (t.created_at = %s AND t.sort_key < %s))"
            cursor_args = [before_created_at, before_created_at, before_key]

        sql = f"""
            SELECT * FROM (
              SELECT
                m.id AS message_id,
                m.msg_type,
                m.media_id,
                m.created_at,
                m.sender_id,
                f.filename,
                f.mime_type,
                f.size_bytes,
                'dm' AS chat_kind,
                CASE WHEN m.sender_id = %s THEN m.recipient_id ELSE m.sender_id END AS peer_user_id,
                NULL::integer AS group_id,
                u.username AS chat_username,
                COALESCE(NULLIF(u.display_name, ''), u.username) AS chat_name,
                ('dm:' || m.id::text) AS sort_key
              FROM messages m
              JOIN media_files f ON f.id = m.media_id
              JOIN users u ON u.id = CASE WHEN m.sender_id = %s THEN m.recipient_id ELSE m.sender_id END
              WHERE (m.sender_id = %s OR m.recipient_id = %s)
                AND m.media_id IS NOT NULL
                AND m.deleted_everyone = 0
                AND (
                  (m.sender_id = %s AND COALESCE(m.deleted_for_sender, 0) = 0)
                  OR (m.recipient_id = %s AND COALESCE(m.deleted_for_recipient, 0) = 0)
                )
                {type_clause_dm}
                {peer_filter_dm}
                {"AND FALSE" if group_id is not None else ""}
              UNION ALL
              SELECT
                gm.id AS message_id,
                gm.msg_type,
                gm.media_id,
                gm.created_at,
                gm.sender_id,
                f.filename,
                f.mime_type,
                f.size_bytes,
                'group' AS chat_kind,
                NULL::integer AS peer_user_id,
                gm.group_id,
                ('group:' || gm.group_id::text) AS chat_username,
                COALESCE(NULLIF(g.name, ''), 'Group') AS chat_name,
                ('group:' || gm.id::text) AS sort_key
              FROM group_messages gm
              JOIN group_members mem ON mem.group_id = gm.group_id AND mem.user_id = %s
              JOIN media_files f ON f.id = gm.media_id
              JOIN chat_groups g ON g.id = gm.group_id
              WHERE gm.media_id IS NOT NULL
                AND gm.deleted_everyone = 0
                {type_clause_g}
                {group_filter}
                {"AND FALSE" if peer_id is not None else ""}
            ) t
            WHERE 1=1
              {cursor_sql}
            ORDER BY t.created_at DESC, t.sort_key DESC
            LIMIT %s
        """
        args: list[Any] = [
            user_id,
            user_id,
            user_id,
            user_id,
            user_id,
            user_id,
            *peer_args,
            user_id,
            *group_args,
            *cursor_args,
            limit,
        ]
        with self._connection() as conn:
            return conn.execute(sql, args).fetchall()

    def user_gallery_text_message_rows(
        self,
        user_id: int,
        *,
        msg_types: tuple[str, ...] = ("text", "gif"),
        peer_id: int | None = None,
        group_id: int | None = None,
        before_created_at: str | None = None,
        before_key: str | None = None,
        limit: int = 80,
    ) -> list[Any]:
        """Recent text-like messages in the user's DMs/groups (for link/gif extraction)."""
        placeholders = ", ".join(["%s"] * len(msg_types))
        peer_filter_dm = ""
        peer_args: list[Any] = []
        if peer_id is not None:
            peer_filter_dm = "AND ((m.sender_id = %s AND m.recipient_id = %s) OR (m.sender_id = %s AND m.recipient_id = %s))"
            peer_args = [user_id, peer_id, peer_id, user_id]
        group_filter = ""
        group_args: list[Any] = []
        if group_id is not None:
            group_filter = "AND gm.group_id = %s"
            group_args = [group_id]
        cursor_sql = ""
        cursor_args: list[Any] = []
        if before_created_at and before_key:
            cursor_sql = "AND (t.created_at < %s OR (t.created_at = %s AND t.sort_key < %s))"
            cursor_args = [before_created_at, before_created_at, before_key]

        sql = f"""
            SELECT * FROM (
              SELECT
                m.id AS message_id,
                m.msg_type,
                m.created_at,
                m.sender_id,
                m.recipient_id,
                m.ciphertext,
                m.nonce,
                m.key_for_recipient,
                m.key_for_sender,
                NULL::text AS group_ciphertext,
                NULL::text AS group_nonce,
                'dm' AS chat_kind,
                CASE WHEN m.sender_id = %s THEN m.recipient_id ELSE m.sender_id END AS peer_user_id,
                NULL::integer AS group_id,
                u.username AS chat_username,
                COALESCE(NULLIF(u.display_name, ''), u.username) AS chat_name,
                ('dm:' || m.id::text) AS sort_key
              FROM messages m
              JOIN users u ON u.id = CASE WHEN m.sender_id = %s THEN m.recipient_id ELSE m.sender_id END
              WHERE (m.sender_id = %s OR m.recipient_id = %s)
                AND m.deleted_everyone = 0
                AND m.msg_type IN ({placeholders})
                AND (
                  (m.sender_id = %s AND COALESCE(m.deleted_for_sender, 0) = 0)
                  OR (m.recipient_id = %s AND COALESCE(m.deleted_for_recipient, 0) = 0)
                )
                {peer_filter_dm}
                {"AND FALSE" if group_id is not None else ""}
              UNION ALL
              SELECT
                gm.id AS message_id,
                gm.msg_type,
                gm.created_at,
                gm.sender_id,
                NULL::integer AS recipient_id,
                NULL::text AS ciphertext,
                NULL::text AS nonce,
                NULL::text AS key_for_recipient,
                NULL::text AS key_for_sender,
                gm.ciphertext AS group_ciphertext,
                gm.nonce AS group_nonce,
                'group' AS chat_kind,
                NULL::integer AS peer_user_id,
                gm.group_id,
                ('group:' || gm.group_id::text) AS chat_username,
                COALESCE(NULLIF(g.name, ''), 'Group') AS chat_name,
                ('group:' || gm.id::text) AS sort_key
              FROM group_messages gm
              JOIN group_members mem ON mem.group_id = gm.group_id AND mem.user_id = %s
              JOIN chat_groups g ON g.id = gm.group_id
              WHERE gm.deleted_everyone = 0
                AND gm.msg_type IN ({placeholders})
                {group_filter}
                {"AND FALSE" if peer_id is not None else ""}
            ) t
            WHERE 1=1
              {cursor_sql}
            ORDER BY t.created_at DESC, t.sort_key DESC
            LIMIT %s
        """
        args: list[Any] = [
            user_id,
            user_id,
            user_id,
            user_id,
            *msg_types,
            user_id,
            user_id,
            *peer_args,
            user_id,
            *msg_types,
            *group_args,
            *cursor_args,
            limit,
        ]
        with self._connection() as conn:
            return conn.execute(sql, args).fetchall()

    def add_group_member(self, group_id: int, user_id: int, role: str = "member") -> None:
        with self._connection() as conn:
            conn.execute(
                """
                INSERT INTO group_members (group_id, user_id, role, joined_at)
                VALUES (%s,%s,%s,%s)
                ON CONFLICT (group_id, user_id) DO NOTHING
                """,
                (group_id, user_id, role, _now()),
            )

    def remove_group_member(self, group_id: int, user_id: int) -> None:
        with self._connection() as conn:
            conn.execute(
                "DELETE FROM group_members WHERE group_id = %s AND user_id = %s",
                (group_id, user_id),
            )

    def group_member_role(self, group_id: int, user_id: int) -> str | None:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT role FROM group_members WHERE group_id = %s AND user_id = %s",
                (group_id, user_id),
            ).fetchone()
        return row["role"] if row else None


# ═══════════════════════════════════════════════════════════
# SQLite — local laptop only (no DATABASE_URL)
# ═══════════════════════════════════════════════════════════

DEFAULT_SQLITE_PATH = Path(__file__).resolve().parents[1] / "data" / "secure_chat.db"


class SqliteDatabase:
    """Local development database when PostgreSQL is not configured."""

    def __init__(self, db_path: str | Path | None = None) -> None:
        self.db_path = Path(db_path) if db_path else DEFAULT_SQLITE_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    def connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        return conn

    @contextmanager
    def _connection(self) -> Iterator[sqlite3.Connection]:
        conn = self.connect()
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def _init_schema(self) -> None:
        with self._connection() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
                    password_hash TEXT NOT NULL,
                    password_salt TEXT NOT NULL,
                    public_pem TEXT NOT NULL,
                    private_pem_encrypted TEXT NOT NULL,
                    private_key_salt TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    auth_provider TEXT NOT NULL DEFAULT 'password',
                    google_sub TEXT,
                    email TEXT,
                    display_name TEXT,
                    about TEXT,
                    avatar_media_id INTEGER
                );
                CREATE TABLE IF NOT EXISTS messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    sender_id INTEGER NOT NULL,
                    recipient_id INTEGER NOT NULL,
                    ciphertext TEXT NOT NULL,
                    nonce TEXT NOT NULL,
                    key_for_recipient TEXT NOT NULL,
                    key_for_sender TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    reply_to_id INTEGER,
                    msg_type TEXT NOT NULL DEFAULT 'text',
                    media_id INTEGER,
                    deleted_for_sender INTEGER NOT NULL DEFAULT 0,
                    deleted_for_recipient INTEGER NOT NULL DEFAULT 0,
                    deleted_everyone INTEGER NOT NULL DEFAULT 0,
                    delivered_at TEXT,
                    read_at TEXT,
                    forwarded INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (sender_id) REFERENCES users(id),
                    FOREIGN KEY (recipient_id) REFERENCES users(id)
                );
                CREATE INDEX IF NOT EXISTS idx_messages_pair
                ON messages(sender_id, recipient_id, created_at);
                CREATE TABLE IF NOT EXISTS chat_settings (
                    user_id INTEGER NOT NULL,
                    peer_id INTEGER NOT NULL,
                    pinned INTEGER NOT NULL DEFAULT 0,
                    archived INTEGER NOT NULL DEFAULT 0,
                    muted_until TEXT,
                    cleared_before_id INTEGER NOT NULL DEFAULT 0,
                    PRIMARY KEY (user_id, peer_id)
                );
                CREATE TABLE IF NOT EXISTS message_stars (
                    user_id INTEGER NOT NULL,
                    message_id INTEGER NOT NULL,
                    created_at TEXT NOT NULL,
                    PRIMARY KEY (user_id, message_id)
                );
                CREATE TABLE IF NOT EXISTS message_reactions (
                    message_id INTEGER NOT NULL,
                    user_id INTEGER NOT NULL,
                    emoji TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    PRIMARY KEY (message_id, user_id)
                );
                CREATE TABLE IF NOT EXISTS media_files (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    owner_id INTEGER NOT NULL,
                    filename TEXT NOT NULL,
                    mime_type TEXT NOT NULL,
                    size_bytes INTEGER NOT NULL,
                    storage_path TEXT NOT NULL,
                    ciphertext_meta TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS typing_status (
                    user_id INTEGER NOT NULL,
                    peer_id INTEGER NOT NULL,
                    updated_at TEXT NOT NULL,
                    PRIMARY KEY (user_id, peer_id)
                );
                CREATE TABLE IF NOT EXISTS status_posts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    kind TEXT NOT NULL DEFAULT 'text',
                    body TEXT NOT NULL,
                    media_id INTEGER,
                    created_at TEXT NOT NULL,
                    expires_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS status_views (
                    status_id INTEGER NOT NULL,
                    viewer_id INTEGER NOT NULL,
                    viewed_at TEXT NOT NULL,
                    PRIMARY KEY (status_id, viewer_id)
                );
                CREATE TABLE IF NOT EXISTS blocks (
                    user_id INTEGER NOT NULL,
                    blocked_id INTEGER NOT NULL,
                    created_at TEXT NOT NULL,
                    PRIMARY KEY (user_id, blocked_id)
                );
                CREATE TABLE IF NOT EXISTS chat_groups (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    description TEXT,
                    owner_id INTEGER NOT NULL,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS group_members (
                    group_id INTEGER NOT NULL,
                    user_id INTEGER NOT NULL,
                    role TEXT NOT NULL DEFAULT 'member',
                    joined_at TEXT NOT NULL,
                    PRIMARY KEY (group_id, user_id)
                );
                CREATE TABLE IF NOT EXISTS group_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    group_id INTEGER NOT NULL,
                    sender_id INTEGER NOT NULL,
                    ciphertext TEXT NOT NULL,
                    nonce TEXT NOT NULL,
                    msg_type TEXT NOT NULL DEFAULT 'text',
                    media_id INTEGER,
                    reply_to_id INTEGER,
                    deleted_everyone INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS group_message_keys (
                    message_id INTEGER NOT NULL,
                    user_id INTEGER NOT NULL,
                    wrapped_key TEXT NOT NULL,
                    PRIMARY KEY (message_id, user_id)
                );
                CREATE TABLE IF NOT EXISTS call_signals (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    call_id TEXT NOT NULL,
                    from_user INTEGER NOT NULL,
                    to_user INTEGER NOT NULL,
                    kind TEXT NOT NULL,
                    payload TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS call_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    call_id TEXT NOT NULL,
                    caller_id INTEGER NOT NULL,
                    callee_id INTEGER NOT NULL,
                    media TEXT NOT NULL DEFAULT 'audio',
                    status TEXT NOT NULL,
                    started_at TEXT NOT NULL,
                    ended_at TEXT
                );
                """
            )
            self._ensure_column(conn, "users", "auth_provider", "TEXT NOT NULL DEFAULT 'password'")
            self._ensure_column(conn, "users", "google_sub", "TEXT")
            self._ensure_column(conn, "users", "email", "TEXT")
            self._ensure_column(conn, "users", "display_name", "TEXT")
            self._ensure_column(conn, "users", "about", "TEXT")
            self._ensure_column(conn, "users", "avatar_media_id", "INTEGER")
            for col, decl in [
                ("reply_to_id", "INTEGER"),
                ("msg_type", "TEXT NOT NULL DEFAULT 'text'"),
                ("media_id", "INTEGER"),
                ("deleted_for_sender", "INTEGER NOT NULL DEFAULT 0"),
                ("deleted_for_recipient", "INTEGER NOT NULL DEFAULT 0"),
                ("deleted_everyone", "INTEGER NOT NULL DEFAULT 0"),
                ("delivered_at", "TEXT"),
                ("read_at", "TEXT"),
                ("forwarded", "INTEGER NOT NULL DEFAULT 0"),
            ]:
                self._ensure_column(conn, "messages", col, decl)
            self._ensure_column(conn, "users", "last_seen", "TEXT")
            self._ensure_column(conn, "users", "show_last_seen", "INTEGER NOT NULL DEFAULT 1")
            self._ensure_column(conn, "users", "read_receipts", "INTEGER NOT NULL DEFAULT 1")
            self._ensure_column(conn, "users", "wallpaper", "TEXT")
            self._ensure_column(conn, "chat_settings", "disappear_seconds", "INTEGER NOT NULL DEFAULT 0")
            self._ensure_column(conn, "chat_groups", "description", "TEXT")
            self._ensure_column(conn, "chat_groups", "avatar_media_id", "INTEGER")

    @staticmethod
    def _ensure_column(conn: sqlite3.Connection, table: str, column: str, decl: str) -> None:
        cols = {row[1] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
        if column not in cols:
            conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {decl}")

    def create_user(self, username, password_hash, password_salt, public_pem, private_pem_encrypted, private_key_salt, *, auth_provider="password", google_sub=None, email=None):
        now = _now()
        with self._connection() as conn:
            cur = conn.execute(
                """
                INSERT INTO users (
                    username, password_hash, password_salt, public_pem, private_pem_encrypted,
                    private_key_salt, created_at, auth_provider, google_sub, email, display_name, about
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
                """,
                (username.strip(), password_hash, password_salt, public_pem, private_pem_encrypted, private_key_salt, now, auth_provider, google_sub, email, username.strip(), "Hey there! I am using CipherLink."),
            )
            user_id = int(cur.lastrowid)
        user = self.get_user_by_id(user_id)
        assert user is not None
        return user

    def get_user_by_username(self, username: str) -> UserRecord | None:
        with self._connection() as conn:
            row = conn.execute("SELECT * FROM users WHERE username = ? COLLATE NOCASE", (username.strip(),)).fetchone()
        return _row_to_user(row) if row else None

    def get_user_by_google_sub(self, google_sub: str) -> UserRecord | None:
        with self._connection() as conn:
            row = conn.execute("SELECT * FROM users WHERE google_sub = ?", (google_sub,)).fetchone()
        return _row_to_user(row) if row else None

    def get_user_by_id(self, user_id: int) -> UserRecord | None:
        with self._connection() as conn:
            row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return _row_to_user(row) if row else None

    def list_users(self, exclude_user_id: int | None = None) -> list[UserRecord]:
        with self._connection() as conn:
            if exclude_user_id is None:
                rows = conn.execute("SELECT * FROM users ORDER BY username").fetchall()
            else:
                rows = conn.execute("SELECT * FROM users WHERE id != ? ORDER BY username", (exclude_user_id,)).fetchall()
        return [_row_to_user(r) for r in rows]

    def update_profile(self, user_id, *, display_name=None, about=None, avatar_media_id=None):
        with self._connection() as conn:
            if display_name is not None:
                conn.execute("UPDATE users SET display_name = ? WHERE id = ?", (display_name.strip()[:80], user_id))
            if about is not None:
                conn.execute("UPDATE users SET about = ? WHERE id = ?", (about.strip()[:200], user_id))
            if avatar_media_id is not None:
                conn.execute("UPDATE users SET avatar_media_id = ? WHERE id = ?", (avatar_media_id, user_id))

    def save_message(self, sender_id, recipient_id, ciphertext, nonce, key_for_recipient, key_for_sender, *, reply_to_id=None, msg_type="text", media_id=None, forwarded=False):
        now = _now()
        delivered = now if sender_id == recipient_id else None
        with self._connection() as conn:
            cur = conn.execute(
                """
                INSERT INTO messages (
                    sender_id, recipient_id, ciphertext, nonce, key_for_recipient, key_for_sender,
                    created_at, reply_to_id, msg_type, media_id, forwarded, delivered_at
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
                """,
                (sender_id, recipient_id, ciphertext, nonce, key_for_recipient, key_for_sender, now, reply_to_id, msg_type, media_id, 1 if forwarded else 0, delivered),
            )
            mid = int(cur.lastrowid)
            if sender_id == recipient_id:
                conn.execute(
                    "UPDATE messages SET read_at = COALESCE(read_at, ?) WHERE id = ?",
                    (now, mid),
                )
            row = conn.execute("SELECT * FROM messages WHERE id = ?", (mid,)).fetchone()
        return _row_to_message(row)

    def get_message(self, message_id: int) -> MessageRecord | None:
        with self._connection() as conn:
            row = conn.execute("SELECT * FROM messages WHERE id = ?", (message_id,)).fetchone()
        return _row_to_message(row) if row else None

    def get_conversation(self, user_a: int, user_b: int, limit: int | None = 200) -> list[MessageRecord]:
        with self._connection() as conn:
            settings = conn.execute(
                "SELECT cleared_before_id FROM chat_settings WHERE user_id = ? AND peer_id = ?",
                (user_a, user_b),
            ).fetchone()
            cleared = int(settings["cleared_before_id"]) if settings else 0
            if limit is None or limit <= 0:
                rows = conn.execute(
                    """
                    SELECT * FROM messages
                    WHERE ((sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?))
                      AND id > ? ORDER BY created_at ASC, id ASC
                    """,
                    (user_a, user_b, user_b, user_a, cleared),
                ).fetchall()
            else:
                rows = conn.execute(
                    """
                    SELECT * FROM (
                        SELECT * FROM messages
                        WHERE ((sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?))
                          AND id > ?
                        ORDER BY id DESC
                        LIMIT ?
                    ) recent
                    ORDER BY created_at ASC, id ASC
                    """,
                    (user_a, user_b, user_b, user_a, cleared, int(limit)),
                ).fetchall()
        return [_row_to_message(r) for r in rows]

    def mark_delivered(self, user_id, peer_id):
        now = _now()
        with self._connection() as conn:
            conn.execute(
                "UPDATE messages SET delivered_at = COALESCE(delivered_at, ?) WHERE recipient_id = ? AND sender_id = ? AND delivered_at IS NULL AND deleted_everyone = 0",
                (now, user_id, peer_id),
            )

    def mark_all_delivered_to(self, user_id):
        now = _now()
        with self._connection() as conn:
            conn.execute(
                "UPDATE messages SET delivered_at = COALESCE(delivered_at, ?) WHERE recipient_id = ? AND delivered_at IS NULL AND deleted_everyone = 0",
                (now, user_id),
            )

    def mark_read(self, user_id, peer_id):
        now = _now()
        with self._connection() as conn:
            conn.execute(
                "UPDATE messages SET delivered_at = COALESCE(delivered_at, ?), read_at = COALESCE(read_at, ?) WHERE recipient_id = ? AND sender_id = ? AND read_at IS NULL AND deleted_everyone = 0",
                (now, now, user_id, peer_id),
            )

    def delete_message_for_me(self, user_id, message_id):
        with self._connection() as conn:
            row = conn.execute("SELECT * FROM messages WHERE id = ?", (message_id,)).fetchone()
            if not row:
                return False
            if row["sender_id"] == user_id:
                conn.execute("UPDATE messages SET deleted_for_sender = 1 WHERE id = ?", (message_id,))
            elif row["recipient_id"] == user_id:
                conn.execute("UPDATE messages SET deleted_for_recipient = 1 WHERE id = ?", (message_id,))
            else:
                return False
        return True

    def delete_message_everyone(self, user_id, message_id):
        with self._connection() as conn:
            row = conn.execute("SELECT * FROM messages WHERE id = ?", (message_id,)).fetchone()
            if not row or row["sender_id"] != user_id:
                return False
            conn.execute(
                "UPDATE messages SET deleted_everyone = 1, ciphertext = '', nonce = '', key_for_recipient = '', key_for_sender = '' WHERE id = ?",
                (message_id,),
            )
        return True

    def toggle_star(self, user_id, message_id):
        with self._connection() as conn:
            if conn.execute("SELECT 1 FROM message_stars WHERE user_id = ? AND message_id = ?", (user_id, message_id)).fetchone():
                conn.execute("DELETE FROM message_stars WHERE user_id = ? AND message_id = ?", (user_id, message_id))
                return False
            conn.execute("INSERT INTO message_stars (user_id, message_id, created_at) VALUES (?,?,?)", (user_id, message_id, _now()))
            return True

    def list_stars(self, user_id, message_ids):
        if not message_ids:
            return set()
        q = ",".join("?" * len(message_ids))
        with self._connection() as conn:
            rows = conn.execute(f"SELECT message_id FROM message_stars WHERE user_id = ? AND message_id IN ({q})", (user_id, *message_ids)).fetchall()
        return {int(r["message_id"]) for r in rows}

    def set_reaction(self, user_id, message_id, emoji):
        with self._connection() as conn:
            conn.execute("DELETE FROM message_reactions WHERE message_id = ? AND user_id = ?", (message_id, user_id))
            if emoji:
                conn.execute("INSERT INTO message_reactions (message_id, user_id, emoji, created_at) VALUES (?,?,?,?)", (message_id, user_id, emoji[:8], _now()))

    def reactions_for(self, message_ids):
        if not message_ids:
            return {}
        q = ",".join("?" * len(message_ids))
        with self._connection() as conn:
            rows = conn.execute(
                f"SELECT r.message_id, r.emoji, r.user_id, u.username FROM message_reactions r JOIN users u ON u.id = r.user_id WHERE r.message_id IN ({q})",
                message_ids,
            ).fetchall()
        out = {}
        for r in rows:
            out.setdefault(int(r["message_id"]), []).append({"emoji": r["emoji"], "user_id": r["user_id"], "username": r["username"]})
        return out

    def get_chat_settings(self, user_id, peer_id):
        with self._connection() as conn:
            row = conn.execute("SELECT * FROM chat_settings WHERE user_id = ? AND peer_id = ?", (user_id, peer_id)).fetchone()
        if not row:
            return {
                "pinned": False,
                "archived": False,
                "muted_until": None,
                "cleared_before_id": 0,
                "disappear_seconds": 0,
            }
        keys = row.keys()
        return {
            "pinned": bool(row["pinned"]),
            "archived": bool(row["archived"]),
            "muted_until": row["muted_until"],
            "cleared_before_id": int(row["cleared_before_id"] or 0),
            "disappear_seconds": int(row["disappear_seconds"] or 0)
            if "disappear_seconds" in keys
            else 0,
        }

    def upsert_chat_settings(self, user_id, peer_id, **fields):
        with self._connection() as conn:
            conn.execute(
                "INSERT INTO chat_settings (user_id, peer_id, pinned, archived, muted_until, cleared_before_id) VALUES (?,?,0,0,NULL,0) ON CONFLICT(user_id, peer_id) DO NOTHING",
                (user_id, peer_id),
            )
            for key, value in fields.items():
                if key in {"pinned", "archived", "muted_until", "cleared_before_id", "disappear_seconds"}:
                    conn.execute(f"UPDATE chat_settings SET {key} = ? WHERE user_id = ? AND peer_id = ?", (value, user_id, peer_id))

    def get_self_chat_last(self, user_id: int):
        with self._connection() as conn:
            settings = conn.execute(
                "SELECT * FROM chat_settings WHERE user_id = ? AND peer_id = ?",
                (user_id, user_id),
            ).fetchone()
            cleared = int(settings["cleared_before_id"]) if settings else 0
            return conn.execute(
                """
                SELECT * FROM messages
                WHERE sender_id = ? AND recipient_id = ?
                  AND id > ? AND deleted_everyone = 0
                ORDER BY id DESC LIMIT 1
                """,
                (user_id, user_id, cleared),
            ).fetchone()

    def get_self_chat_settings(self, user_id: int):
        with self._connection() as conn:
            return conn.execute(
                "SELECT * FROM chat_settings WHERE user_id = ? AND peer_id = ?",
                (user_id, user_id),
            ).fetchone()

    def chat_list_rows(self, user_id):
        """Build DM chat rows with a small fixed number of queries (not N+1 per user)."""
        with self._connection() as conn:
            blocked = {
                int(r["blocked_id"])
                for r in conn.execute(
                    "SELECT blocked_id FROM blocks WHERE user_id = ?", (user_id,)
                ).fetchall()
            }
            settings_by_peer = {
                int(s["peer_id"]): s
                for s in conn.execute(
                    "SELECT * FROM chat_settings WHERE user_id = ?", (user_id,)
                ).fetchall()
            }
            users = conn.execute(
                "SELECT id, username, display_name, about, avatar_media_id FROM users WHERE id != ?",
                (user_id,),
            ).fetchall()

            last_rows = conn.execute(
                """
                SELECT m.*
                FROM messages m
                INNER JOIN (
                    SELECT
                        CASE WHEN sender_id = ? THEN recipient_id ELSE sender_id END AS peer_id,
                        MAX(id) AS max_id
                    FROM messages
                    WHERE (sender_id = ? OR recipient_id = ?)
                      AND deleted_everyone = 0
                    GROUP BY peer_id
                ) t ON m.id = t.max_id
                """,
                (user_id, user_id, user_id),
            ).fetchall()
            last_by_peer = {}
            for last in last_rows:
                peer_id = int(
                    last["recipient_id"] if int(last["sender_id"]) == user_id else last["sender_id"]
                )
                settings = settings_by_peer.get(peer_id)
                cleared = int(settings["cleared_before_id"]) if settings else 0
                if int(last["id"]) <= cleared:
                    continue
                last_by_peer[peer_id] = last

            unread_rows = conn.execute(
                """
                SELECT m.sender_id AS peer_id, COUNT(*) AS c
                FROM messages m
                LEFT JOIN chat_settings cs
                  ON cs.user_id = ? AND cs.peer_id = m.sender_id
                WHERE m.recipient_id = ?
                  AND m.read_at IS NULL
                  AND m.deleted_everyone = 0
                  AND m.deleted_for_recipient = 0
                  AND m.id > COALESCE(cs.cleared_before_id, 0)
                GROUP BY m.sender_id
                """,
                (user_id, user_id),
            ).fetchall()
            unread_by_peer = {int(r["peer_id"]): int(r["c"]) for r in unread_rows}

            result = []
            for u in users:
                peer_id = int(u["id"])
                if peer_id in blocked:
                    continue
                settings = settings_by_peer.get(peer_id)
                last = last_by_peer.get(peer_id)
                result.append({
                    "id": peer_id,
                    "username": u["username"],
                    "display_name": u["display_name"] or u["username"],
                    "about": u["about"] or "",
                    "avatar_media_id": u["avatar_media_id"],
                    "pinned": bool(settings["pinned"]) if settings else False,
                    "archived": bool(settings["archived"]) if settings else False,
                    "muted_until": settings["muted_until"] if settings else None,
                    "disappear_seconds": int(settings["disappear_seconds"] or 0)
                    if settings and "disappear_seconds" in settings.keys()
                    else 0,
                    "unread": unread_by_peer.get(peer_id, 0),
                    "last_message_id": int(last["id"]) if last else None,
                    "last_message_at": last["created_at"] if last else None,
                    "last_msg_type": last["msg_type"] if last else None,
                    "last_sender_id": int(last["sender_id"]) if last else None,
                    "last_ciphertext": last["ciphertext"] if last else None,
                    "last_nonce": last["nonce"] if last else None,
                    "last_key_for_recipient": last["key_for_recipient"] if last else None,
                    "last_key_for_sender": last["key_for_sender"] if last else None,
                    "last_deleted_everyone": int(last["deleted_everyone"]) if last else 0,
                    "is_self": False,
                })
        return result

    def save_media(self, owner_id, filename, mime_type, size_bytes, storage_path, ciphertext_meta):
        with self._connection() as conn:
            cur = conn.execute(
                "INSERT INTO media_files (owner_id, filename, mime_type, size_bytes, storage_path, ciphertext_meta, created_at) VALUES (?,?,?,?,?,?,?)",
                (owner_id, filename, mime_type, size_bytes, storage_path, ciphertext_meta, _now()),
            )
            return int(cur.lastrowid)

    def get_media(self, media_id):
        with self._connection() as conn:
            return conn.execute("SELECT * FROM media_files WHERE id = ?", (media_id,)).fetchone()

    def get_media_many(self, media_ids):
        ids = sorted({int(i) for i in media_ids if i})
        if not ids:
            return {}
        placeholders = ",".join("?" * len(ids))
        with self._connection() as conn:
            rows = conn.execute(
                f"SELECT * FROM media_files WHERE id IN ({placeholders})",
                ids,
            ).fetchall()
        return {int(r["id"]): r for r in rows}

    def media_accessible_by(self, media_id, user_id):
        with self._connection() as conn:
            media = conn.execute("SELECT owner_id FROM media_files WHERE id = ?", (media_id,)).fetchone()
            if not media:
                return False
            if int(media["owner_id"]) == user_id:
                return True
            return conn.execute(
                "SELECT 1 FROM messages WHERE media_id = ? AND (sender_id = ? OR recipient_id = ?) LIMIT 1",
                (media_id, user_id, user_id),
            ).fetchone() is not None

    def set_typing(self, user_id, peer_id):
        with self._connection() as conn:
            conn.execute(
                "INSERT INTO typing_status (user_id, peer_id, updated_at) VALUES (?,?,?) ON CONFLICT(user_id, peer_id) DO UPDATE SET updated_at = excluded.updated_at",
                (user_id, peer_id, _now()),
            )

    def get_typing(self, user_id, peer_id):
        with self._connection() as conn:
            row = conn.execute("SELECT updated_at FROM typing_status WHERE user_id = ? AND peer_id = ?", (peer_id, user_id)).fetchone()
        return row["updated_at"] if row else None

    def block_user(self, user_id, blocked_id):
        with self._connection() as conn:
            conn.execute("INSERT OR IGNORE INTO blocks (user_id, blocked_id, created_at) VALUES (?,?,?)", (user_id, blocked_id, _now()))

    def unblock_user(self, user_id, blocked_id):
        with self._connection() as conn:
            conn.execute("DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?", (user_id, blocked_id))

    def is_blocked(self, user_id, other_id):
        with self._connection() as conn:
            return conn.execute("SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?", (user_id, other_id)).fetchone() is not None

    def create_status(self, user_id, kind, body, media_id, expires_at):
        with self._connection() as conn:
            cur = conn.execute(
                "INSERT INTO status_posts (user_id, kind, body, media_id, created_at, expires_at) VALUES (?,?,?,?,?,?)",
                (user_id, kind, body, media_id, _now(), expires_at),
            )
            return int(cur.lastrowid)

    def list_active_statuses(self):
        with self._connection() as conn:
            return conn.execute(
                "SELECT s.*, u.username, u.display_name FROM status_posts s JOIN users u ON u.id = s.user_id WHERE s.expires_at > ? ORDER BY s.created_at DESC",
                (_now(),),
            ).fetchall()

    def view_status(self, status_id, viewer_id):
        with self._connection() as conn:
            conn.execute("INSERT OR IGNORE INTO status_views (status_id, viewer_id, viewed_at) VALUES (?,?,?)", (status_id, viewer_id, _now()))

    def create_group(self, name, owner_id, member_ids, description=""):
        now = _now()
        desc = (description or "").strip()[:160]
        with self._connection() as conn:
            cur = conn.execute(
                "INSERT INTO chat_groups (name, description, owner_id, created_at) VALUES (?,?,?,?)",
                (name.strip()[:80], desc or None, owner_id, now),
            )
            gid = int(cur.lastrowid)
            for uid in set(member_ids) | {owner_id}:
                conn.execute(
                    "INSERT INTO group_members (group_id, user_id, role, joined_at) VALUES (?,?,?,?)",
                    (gid, uid, "admin" if uid == owner_id else "member", now),
                )
            return gid

    def set_group_avatar(self, group_id, avatar_media_id):
        with self._connection() as conn:
            conn.execute(
                "UPDATE chat_groups SET avatar_media_id = ? WHERE id = ?",
                (avatar_media_id, group_id),
            )

    def get_group(self, group_id):
        with self._connection() as conn:
            g = conn.execute("SELECT * FROM chat_groups WHERE id = ?", (group_id,)).fetchone()
            if not g:
                return None
            members = conn.execute(
                "SELECT u.id, u.username, u.display_name, m.role FROM group_members m JOIN users u ON u.id = m.user_id WHERE m.group_id = ?",
                (group_id,),
            ).fetchall()
            keys = g.keys() if hasattr(g, "keys") else []
            return {
                "id": g["id"],
                "name": g["name"],
                "description": (g["description"] if "description" in keys else None) or "",
                "owner_id": g["owner_id"],
                "avatar_media_id": g["avatar_media_id"] if "avatar_media_id" in keys else None,
                "members": [dict(m) for m in members],
            }

    def list_groups_for_user(self, user_id):
        with self._connection() as conn:
            groups = conn.execute(
                "SELECT g.* FROM chat_groups g JOIN group_members m ON m.group_id = g.id WHERE m.user_id = ? ORDER BY g.created_at DESC",
                (user_id,),
            ).fetchall()
            out = []
            for g in groups:
                members = conn.execute(
                    "SELECT u.id, u.username, u.display_name, m.role FROM group_members m JOIN users u ON u.id = m.user_id WHERE m.group_id = ?",
                    (g["id"],),
                ).fetchall()
                keys = g.keys() if hasattr(g, "keys") else []
                out.append(
                    {
                        "id": g["id"],
                        "name": g["name"],
                        "description": (g["description"] if "description" in keys else None) or "",
                        "owner_id": g["owner_id"],
                        "avatar_media_id": g["avatar_media_id"] if "avatar_media_id" in keys else None,
                        "members": [dict(m) for m in members],
                    }
                )
            return out

    def group_member_ids(self, group_id):
        with self._connection() as conn:
            return [int(r["user_id"]) for r in conn.execute("SELECT user_id FROM group_members WHERE group_id = ?", (group_id,)).fetchall()]

    def is_group_member(self, group_id, user_id):
        with self._connection() as conn:
            return conn.execute("SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?", (group_id, user_id)).fetchone() is not None

    def save_group_message(self, group_id, sender_id, ciphertext, nonce, wraps, *, msg_type="text", media_id=None, reply_to_id=None):
        with self._connection() as conn:
            cur = conn.execute(
                "INSERT INTO group_messages (group_id, sender_id, ciphertext, nonce, msg_type, media_id, reply_to_id, created_at) VALUES (?,?,?,?,?,?,?,?)",
                (group_id, sender_id, ciphertext, nonce, msg_type, media_id, reply_to_id, _now()),
            )
            mid = int(cur.lastrowid)
            for uid, wrap in wraps.items():
                conn.execute("INSERT INTO group_message_keys (message_id, user_id, wrapped_key) VALUES (?,?,?)", (mid, uid, wrap))
            return mid

    def get_group_messages(self, group_id):
        with self._connection() as conn:
            return conn.execute(
                "SELECT gm.*, u.username AS sender_username FROM group_messages gm JOIN users u ON u.id = gm.sender_id WHERE gm.group_id = ? AND gm.deleted_everyone = 0 ORDER BY gm.id ASC",
                (group_id,),
            ).fetchall()

    def get_group_message_key(self, message_id, user_id):
        with self._connection() as conn:
            row = conn.execute("SELECT wrapped_key FROM group_message_keys WHERE message_id = ? AND user_id = ?", (message_id, user_id)).fetchone()
        return row["wrapped_key"] if row else None

    def get_group(self, group_id):
        with self._connection() as conn:
            return conn.execute("SELECT * FROM chat_groups WHERE id = ?", (group_id,)).fetchone()

    def add_call_signal(self, call_id, from_user, to_user, kind, payload):
        with self._connection() as conn:
            conn.execute(
                "INSERT INTO call_signals (call_id, from_user, to_user, kind, payload, created_at) VALUES (?,?,?,?,?,?)",
                (call_id, from_user, to_user, kind, json.dumps(payload), _now()),
            )

    def pop_call_signals(self, user_id):
        with self._connection() as conn:
            rows = conn.execute("SELECT * FROM call_signals WHERE to_user = ? ORDER BY id ASC", (user_id,)).fetchall()
            ids = [r["id"] for r in rows]
            if ids:
                conn.execute(f"DELETE FROM call_signals WHERE id IN ({','.join('?'*len(ids))})", ids)
        return [{"id": r["id"], "call_id": r["call_id"], "from_user": r["from_user"], "to_user": r["to_user"], "kind": r["kind"], "payload": json.loads(r["payload"]), "created_at": r["created_at"]} for r in rows]

    def save_call_history(self, call_id, caller_id, callee_id, media, status):
        with self._connection() as conn:
            conn.execute(
                "INSERT INTO call_history (call_id, caller_id, callee_id, media, status, started_at) VALUES (?,?,?,?,?,?)",
                (call_id, caller_id, callee_id, media, status, _now()),
            )

    def update_call_status(self, call_id, status):
        with self._connection() as conn:
            conn.execute("UPDATE call_history SET status = ?, ended_at = ? WHERE call_id = ?", (status, _now(), call_id))

    def list_call_history(self, user_id):
        with self._connection() as conn:
            rows = conn.execute(
                """
                SELECT c.*, cu.username AS caller, ce.username AS callee
                FROM call_history c
                JOIN users cu ON cu.id = c.caller_id
                JOIN users ce ON ce.id = c.callee_id
                WHERE c.caller_id = ? OR c.callee_id = ?
                ORDER BY c.id DESC LIMIT 50
                """,
                (user_id, user_id),
            ).fetchall()
        return [dict(r) for r in rows]

    def heartbeat(self, user_id: int) -> None:
        with self._connection() as conn:
            conn.execute("UPDATE users SET last_seen = ? WHERE id = ?", (_now(), user_id))

    def get_presence_row(self, user_id: int):
        with self._connection() as conn:
            return conn.execute(
                "SELECT id, username, last_seen, show_last_seen, read_receipts, wallpaper FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()

    def update_account_settings(self, user_id: int, **fields):
        allowed = {"show_last_seen", "read_receipts", "wallpaper"}
        with self._connection() as conn:
            for key, value in fields.items():
                if key not in allowed:
                    continue
                conn.execute(f"UPDATE users SET {key} = ? WHERE id = ?", (value, user_id))

    def starred_message_ids(self, user_id: int) -> list[int]:
        with self._connection() as conn:
            rows = conn.execute(
                "SELECT message_id FROM message_stars WHERE user_id = ? ORDER BY created_at DESC",
                (user_id,),
            ).fetchall()
        return [int(r["message_id"]) for r in rows]

    def chat_media_rows(self, user_a: int, user_b: int):
        with self._connection() as conn:
            return conn.execute(
                """
                SELECT m.id, m.msg_type, m.media_id, m.created_at, m.sender_id, f.filename, f.mime_type, f.size_bytes
                FROM messages m
                LEFT JOIN media_files f ON f.id = m.media_id
                WHERE ((m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?))
                  AND m.media_id IS NOT NULL AND m.deleted_everyone = 0
                  AND (
                    (m.sender_id = ? AND COALESCE(m.deleted_for_sender, 0) = 0)
                    OR (m.recipient_id = ? AND COALESCE(m.deleted_for_recipient, 0) = 0)
                  )
                ORDER BY m.id DESC
                """,
                (user_a, user_b, user_b, user_a, user_a, user_a),
            ).fetchall()

    def user_gallery_attachment_rows(
        self,
        user_id: int,
        *,
        category: str = "media",
        peer_id: int | None = None,
        group_id: int | None = None,
        before_created_at: str | None = None,
        before_key: str | None = None,
        limit: int = 48,
    ):
        if category == "docs":
            type_clause_dm = "AND (m.msg_type = 'file' OR (f.mime_type IS NOT NULL AND f.mime_type NOT LIKE 'image/%' AND f.mime_type NOT LIKE 'video/%' AND f.mime_type NOT LIKE 'audio/%'))"
            type_clause_g = "AND (gm.msg_type = 'file' OR (f.mime_type IS NOT NULL AND f.mime_type NOT LIKE 'image/%' AND f.mime_type NOT LIKE 'video/%' AND f.mime_type NOT LIKE 'audio/%'))"
        else:
            type_clause_dm = "AND (m.msg_type IN ('image', 'audio') OR IFNULL(f.mime_type, '') LIKE 'image/%' OR IFNULL(f.mime_type, '') LIKE 'video/%')"
            type_clause_g = "AND (gm.msg_type IN ('image', 'audio') OR IFNULL(f.mime_type, '') LIKE 'image/%' OR IFNULL(f.mime_type, '') LIKE 'video/%')"

        peer_filter_dm = ""
        peer_args: list = []
        if peer_id is not None:
            peer_filter_dm = "AND ((m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?))"
            peer_args = [user_id, peer_id, peer_id, user_id]

        group_filter = ""
        group_args: list = []
        if group_id is not None:
            group_filter = "AND gm.group_id = ?"
            group_args = [group_id]

        cursor_sql = ""
        cursor_args: list = []
        if before_created_at and before_key:
            cursor_sql = "AND (t.created_at < ? OR (t.created_at = ? AND t.sort_key < ?))"
            cursor_args = [before_created_at, before_created_at, before_key]

        sql = f"""
            SELECT * FROM (
              SELECT
                m.id AS message_id,
                m.msg_type,
                m.media_id,
                m.created_at,
                m.sender_id,
                f.filename,
                f.mime_type,
                f.size_bytes,
                'dm' AS chat_kind,
                CASE WHEN m.sender_id = ? THEN m.recipient_id ELSE m.sender_id END AS peer_user_id,
                NULL AS group_id,
                u.username AS chat_username,
                COALESCE(NULLIF(u.display_name, ''), u.username) AS chat_name,
                ('dm:' || m.id) AS sort_key
              FROM messages m
              JOIN media_files f ON f.id = m.media_id
              JOIN users u ON u.id = CASE WHEN m.sender_id = ? THEN m.recipient_id ELSE m.sender_id END
              WHERE (m.sender_id = ? OR m.recipient_id = ?)
                AND m.media_id IS NOT NULL
                AND m.deleted_everyone = 0
                AND (
                  (m.sender_id = ? AND COALESCE(m.deleted_for_sender, 0) = 0)
                  OR (m.recipient_id = ? AND COALESCE(m.deleted_for_recipient, 0) = 0)
                )
                {type_clause_dm}
                {peer_filter_dm}
                {"AND 0" if group_id is not None else ""}
              UNION ALL
              SELECT
                gm.id AS message_id,
                gm.msg_type,
                gm.media_id,
                gm.created_at,
                gm.sender_id,
                f.filename,
                f.mime_type,
                f.size_bytes,
                'group' AS chat_kind,
                NULL AS peer_user_id,
                gm.group_id,
                ('group:' || gm.group_id) AS chat_username,
                COALESCE(NULLIF(g.name, ''), 'Group') AS chat_name,
                ('group:' || gm.id) AS sort_key
              FROM group_messages gm
              JOIN group_members mem ON mem.group_id = gm.group_id AND mem.user_id = ?
              JOIN media_files f ON f.id = gm.media_id
              JOIN chat_groups g ON g.id = gm.group_id
              WHERE gm.media_id IS NOT NULL
                AND gm.deleted_everyone = 0
                {type_clause_g}
                {group_filter}
                {"AND 0" if peer_id is not None else ""}
            ) t
            WHERE 1=1
              {cursor_sql}
            ORDER BY t.created_at DESC, t.sort_key DESC
            LIMIT ?
        """
        args = [
            user_id,
            user_id,
            user_id,
            user_id,
            user_id,
            user_id,
            *peer_args,
            user_id,
            *group_args,
            *cursor_args,
            limit,
        ]
        with self._connection() as conn:
            return conn.execute(sql, args).fetchall()

    def user_gallery_text_message_rows(
        self,
        user_id: int,
        *,
        msg_types: tuple = ("text", "gif"),
        peer_id: int | None = None,
        group_id: int | None = None,
        before_created_at: str | None = None,
        before_key: str | None = None,
        limit: int = 80,
    ):
        placeholders = ", ".join(["?"] * len(msg_types))
        peer_filter_dm = ""
        peer_args: list = []
        if peer_id is not None:
            peer_filter_dm = "AND ((m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?))"
            peer_args = [user_id, peer_id, peer_id, user_id]
        group_filter = ""
        group_args: list = []
        if group_id is not None:
            group_filter = "AND gm.group_id = ?"
            group_args = [group_id]
        cursor_sql = ""
        cursor_args: list = []
        if before_created_at and before_key:
            cursor_sql = "AND (t.created_at < ? OR (t.created_at = ? AND t.sort_key < ?))"
            cursor_args = [before_created_at, before_created_at, before_key]

        sql = f"""
            SELECT * FROM (
              SELECT
                m.id AS message_id,
                m.msg_type,
                m.created_at,
                m.sender_id,
                m.recipient_id,
                m.ciphertext,
                m.nonce,
                m.key_for_recipient,
                m.key_for_sender,
                NULL AS group_ciphertext,
                NULL AS group_nonce,
                'dm' AS chat_kind,
                CASE WHEN m.sender_id = ? THEN m.recipient_id ELSE m.sender_id END AS peer_user_id,
                NULL AS group_id,
                u.username AS chat_username,
                COALESCE(NULLIF(u.display_name, ''), u.username) AS chat_name,
                ('dm:' || m.id) AS sort_key
              FROM messages m
              JOIN users u ON u.id = CASE WHEN m.sender_id = ? THEN m.recipient_id ELSE m.sender_id END
              WHERE (m.sender_id = ? OR m.recipient_id = ?)
                AND m.deleted_everyone = 0
                AND m.msg_type IN ({placeholders})
                AND (
                  (m.sender_id = ? AND COALESCE(m.deleted_for_sender, 0) = 0)
                  OR (m.recipient_id = ? AND COALESCE(m.deleted_for_recipient, 0) = 0)
                )
                {peer_filter_dm}
                {"AND 0" if group_id is not None else ""}
              UNION ALL
              SELECT
                gm.id AS message_id,
                gm.msg_type,
                gm.created_at,
                gm.sender_id,
                NULL AS recipient_id,
                NULL AS ciphertext,
                NULL AS nonce,
                NULL AS key_for_recipient,
                NULL AS key_for_sender,
                gm.ciphertext AS group_ciphertext,
                gm.nonce AS group_nonce,
                'group' AS chat_kind,
                NULL AS peer_user_id,
                gm.group_id,
                ('group:' || gm.group_id) AS chat_username,
                COALESCE(NULLIF(g.name, ''), 'Group') AS chat_name,
                ('group:' || gm.id) AS sort_key
              FROM group_messages gm
              JOIN group_members mem ON mem.group_id = gm.group_id AND mem.user_id = ?
              JOIN chat_groups g ON g.id = gm.group_id
              WHERE gm.deleted_everyone = 0
                AND gm.msg_type IN ({placeholders})
                {group_filter}
                {"AND 0" if peer_id is not None else ""}
            ) t
            WHERE 1=1
              {cursor_sql}
            ORDER BY t.created_at DESC, t.sort_key DESC
            LIMIT ?
        """
        args = [
            user_id,
            user_id,
            user_id,
            user_id,
            *msg_types,
            user_id,
            user_id,
            *peer_args,
            user_id,
            *msg_types,
            *group_args,
            *cursor_args,
            limit,
        ]
        with self._connection() as conn:
            return conn.execute(sql, args).fetchall()

    def add_group_member(self, group_id: int, user_id: int, role: str = "member") -> None:
        with self._connection() as conn:
            conn.execute(
                "INSERT OR IGNORE INTO group_members (group_id, user_id, role, joined_at) VALUES (?,?,?,?)",
                (group_id, user_id, role, _now()),
            )

    def remove_group_member(self, group_id: int, user_id: int) -> None:
        with self._connection() as conn:
            conn.execute(
                "DELETE FROM group_members WHERE group_id = ? AND user_id = ?",
                (group_id, user_id),
            )

    def group_member_role(self, group_id: int, user_id: int) -> str | None:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT role FROM group_members WHERE group_id = ? AND user_id = ?",
                (group_id, user_id),
            ).fetchone()
        return row["role"] if row else None


def Database(db_path: str | Path | None = None):
    """
    Factory:
    - DATABASE_URL set  → PostgreSQL (Render)
    - otherwise         → SQLite local file
    """
    url = os.environ.get("DATABASE_URL", "").strip()
    if url:
        return PostgresDatabase(url)
    path = db_path or os.environ.get("DATABASE_PATH") or DEFAULT_SQLITE_PATH
    return SqliteDatabase(path)
