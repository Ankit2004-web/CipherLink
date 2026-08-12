"""
SQLite persistence for the secure messaging application.

Only ciphertext and public metadata are stored — never plaintext messages.
"""

from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator


DEFAULT_DB_PATH = Path(__file__).resolve().parents[1] / "data" / "secure_chat.db"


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


class Database:
    def __init__(self, db_path: str | Path | None = None) -> None:
        self.db_path = Path(db_path) if db_path else DEFAULT_DB_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    def connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        return conn

    @contextmanager
    def _connection(self) -> Iterator[sqlite3.Connection]:
        """Open a connection and always close it (needed on Windows)."""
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
                    created_at TEXT NOT NULL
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
                    FOREIGN KEY (sender_id) REFERENCES users(id),
                    FOREIGN KEY (recipient_id) REFERENCES users(id)
                );

                CREATE INDEX IF NOT EXISTS idx_messages_pair
                ON messages(sender_id, recipient_id, created_at);
                """
            )
            self._ensure_column(conn, "users", "auth_provider", "TEXT NOT NULL DEFAULT 'password'")
            self._ensure_column(conn, "users", "google_sub", "TEXT")
            self._ensure_column(conn, "users", "email", "TEXT")
            conn.execute(
                "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub "
                "ON users(google_sub) WHERE google_sub IS NOT NULL"
            )

    @staticmethod
    def _ensure_column(conn: sqlite3.Connection, table: str, column: str, decl: str) -> None:
        cols = {row[1] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
        if column not in cols:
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
        now = datetime.now(timezone.utc).isoformat()
        with self._connection() as conn:
            cur = conn.execute(
                """
                INSERT INTO users (
                    username, password_hash, password_salt,
                    public_pem, private_pem_encrypted, private_key_salt, created_at,
                    auth_provider, google_sub, email
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
                ),
            )
            user_id = int(cur.lastrowid)
        user = self.get_user_by_id(user_id)
        assert user is not None
        return user

    def get_user_by_username(self, username: str) -> UserRecord | None:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT * FROM users WHERE username = ? COLLATE NOCASE",
                (username.strip(),),
            ).fetchone()
        return self._row_to_user(row) if row else None

    def get_user_by_google_sub(self, google_sub: str) -> UserRecord | None:
        with self._connection() as conn:
            row = conn.execute(
                "SELECT * FROM users WHERE google_sub = ?",
                (google_sub,),
            ).fetchone()
        return self._row_to_user(row) if row else None

    def get_user_by_id(self, user_id: int) -> UserRecord | None:
        with self._connection() as conn:
            row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return self._row_to_user(row) if row else None

    def list_users(self, exclude_user_id: int | None = None) -> list[UserRecord]:
        with self._connection() as conn:
            if exclude_user_id is None:
                rows = conn.execute("SELECT * FROM users ORDER BY username").fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM users WHERE id != ? ORDER BY username",
                    (exclude_user_id,),
                ).fetchall()
        return [self._row_to_user(r) for r in rows]

    def save_message(
        self,
        sender_id: int,
        recipient_id: int,
        ciphertext: str,
        nonce: str,
        key_for_recipient: str,
        key_for_sender: str,
    ) -> MessageRecord:
        now = datetime.now(timezone.utc).isoformat()
        with self._connection() as conn:
            cur = conn.execute(
                """
                INSERT INTO messages (
                    sender_id, recipient_id, ciphertext, nonce,
                    key_for_recipient, key_for_sender, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    sender_id,
                    recipient_id,
                    ciphertext,
                    nonce,
                    key_for_recipient,
                    key_for_sender,
                    now,
                ),
            )
            msg_id = int(cur.lastrowid)
            row = conn.execute("SELECT * FROM messages WHERE id = ?", (msg_id,)).fetchone()
        return self._row_to_message(row)

    def get_conversation(self, user_a: int, user_b: int) -> list[MessageRecord]:
        with self._connection() as conn:
            rows = conn.execute(
                """
                SELECT * FROM messages
                WHERE (sender_id = ? AND recipient_id = ?)
                   OR (sender_id = ? AND recipient_id = ?)
                ORDER BY created_at ASC, id ASC
                """,
                (user_a, user_b, user_b, user_a),
            ).fetchall()
        return [self._row_to_message(r) for r in rows]

    @staticmethod
    def _row_to_user(row: sqlite3.Row) -> UserRecord:
        keys = row.keys()
        return UserRecord(
            id=row["id"],
            username=row["username"],
            password_hash=row["password_hash"],
            password_salt=row["password_salt"],
            public_pem=row["public_pem"],
            private_pem_encrypted=row["private_pem_encrypted"],
            private_key_salt=row["private_key_salt"],
            auth_provider=row["auth_provider"] if "auth_provider" in keys else "password",
            google_sub=row["google_sub"] if "google_sub" in keys else None,
            email=row["email"] if "email" in keys else None,
        )

    @staticmethod
    def _row_to_message(row: sqlite3.Row) -> MessageRecord:
        return MessageRecord(
            id=row["id"],
            sender_id=row["sender_id"],
            recipient_id=row["recipient_id"],
            ciphertext=row["ciphertext"],
            nonce=row["nonce"],
            key_for_recipient=row["key_for_recipient"],
            key_for_sender=row["key_for_sender"],
            created_at=row["created_at"],
        )
