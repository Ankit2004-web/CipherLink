"""
Application service layer for secure encrypted messaging.
"""

from __future__ import annotations

from dataclasses import dataclass

from cryptography.hazmat.primitives import serialization

from . import crypto_engine
from .crypto_engine import EncryptedMessage
from .database import Database, UserRecord


class ChatError(Exception):
    """Domain error for chat operations."""


@dataclass
class Session:
    user: UserRecord
    private_key: object

    def private_pem(self) -> str:
        """Serialize the unlocked private key for server-side web sessions."""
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


class ChatService:
    def __init__(self, db: Database | None = None) -> None:
        self.db = db or Database()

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
        if not crypto_engine.verify_password(password, user.password_hash, user.password_salt):
            raise ChatError("Incorrect password.")
        try:
            private_key = crypto_engine.unlock_private_key(
                password, user.private_pem_encrypted, user.private_key_salt
            )
        except Exception as exc:
            raise ChatError("Could not unlock encryption keys. Wrong password?") from exc
        return Session(user=user, private_key=private_key)

    def restore_session(self, user_id: int, private_pem: str) -> Session:
        """Rebuild a chat session from values stored in a web session."""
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

    def send_message(self, session: Session, recipient_username: str, text: str) -> None:
        text = text.strip()
        if not text:
            raise ChatError("Message cannot be empty.")
        recipient = self.db.get_user_by_username(recipient_username)
        if recipient is None:
            raise ChatError("Recipient not found.")
        if recipient.id == session.user.id:
            raise ChatError("Cannot message yourself.")

        encrypted = crypto_engine.encrypt_message(
            plaintext=text,
            recipient_public_pem=recipient.public_pem,
            sender_public_pem=session.user.public_pem,
        )
        self.db.save_message(
            sender_id=session.user.id,
            recipient_id=recipient.id,
            ciphertext=encrypted.ciphertext_b64,
            nonce=encrypted.nonce_b64,
            key_for_recipient=encrypted.key_for_recipient_b64,
            key_for_sender=encrypted.key_for_sender_b64,
        )

    def get_conversation(
        self, session: Session, other_username: str
    ) -> list[DecryptedChatMessage]:
        other = self.db.get_user_by_username(other_username)
        if other is None:
            raise ChatError("User not found.")

        records = self.db.get_conversation(session.user.id, other.id)
        username_by_id = {
            session.user.id: session.user.username,
            other.id: other.username,
        }
        result: list[DecryptedChatMessage] = []
        for rec in records:
            encrypted = EncryptedMessage(
                ciphertext_b64=rec.ciphertext,
                nonce_b64=rec.nonce,
                key_for_recipient_b64=rec.key_for_recipient,
                key_for_sender_b64=rec.key_for_sender,
            )
            as_recipient = rec.recipient_id == session.user.id
            try:
                text = crypto_engine.decrypt_message(
                    encrypted, session.private_key, as_recipient=as_recipient
                )
            except Exception:
                text = "[Unable to decrypt message]"
            result.append(
                DecryptedChatMessage(
                    id=rec.id,
                    sender_username=username_by_id[rec.sender_id],
                    recipient_username=username_by_id[rec.recipient_id],
                    text=text,
                    created_at=rec.created_at,
                    mine=rec.sender_id == session.user.id,
                )
            )
        return result
