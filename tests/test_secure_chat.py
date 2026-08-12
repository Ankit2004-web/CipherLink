"""Tests for hybrid encryption and secure chat messaging."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src import crypto_engine
from src.chat_service import ChatError, ChatService
from src.database import Database


class TestCryptoEngine(unittest.TestCase):
    def test_password_hash_verify(self) -> None:
        digest, salt = crypto_engine.hash_password("secret123")
        self.assertTrue(crypto_engine.verify_password("secret123", digest, salt))
        self.assertFalse(crypto_engine.verify_password("wrong", digest, salt))

    def test_hybrid_encrypt_decrypt_both_sides(self) -> None:
        alice_keys = crypto_engine.generate_user_keypair("alicepass")
        bob_keys = crypto_engine.generate_user_keypair("bobpass")
        alice_priv = crypto_engine.unlock_private_key(
            "alicepass", alice_keys.private_pem_encrypted, alice_keys.kdf_salt_b64
        )
        bob_priv = crypto_engine.unlock_private_key(
            "bobpass", bob_keys.private_pem_encrypted, bob_keys.kdf_salt_b64
        )

        msg = "Top secret college project message"
        enc = crypto_engine.encrypt_message(msg, bob_keys.public_pem, alice_keys.public_pem)

        self.assertNotIn("secret", enc.ciphertext_b64.lower())
        self.assertEqual(
            crypto_engine.decrypt_message(enc, bob_priv, as_recipient=True), msg
        )
        self.assertEqual(
            crypto_engine.decrypt_message(enc, alice_priv, as_recipient=False), msg
        )


class TestChatService(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        db_path = Path(self.tmp.name) / "test.db"
        self.service = ChatService(Database(db_path))

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_register_login_and_chat(self) -> None:
        alice = self.service.register("alice", "alice123")
        bob = self.service.register("bob", "bob12345")

        self.service.send_message(alice, "bob", "Hello Bob, this is private")
        bob_view = self.service.get_conversation(bob, "alice")
        alice_view = self.service.get_conversation(alice, "bob")

        self.assertEqual(len(bob_view), 1)
        self.assertEqual(bob_view[0].text, "Hello Bob, this is private")
        self.assertEqual(alice_view[0].text, "Hello Bob, this is private")
        self.assertTrue(alice_view[0].mine)
        self.assertFalse(bob_view[0].mine)

    def test_wrong_password(self) -> None:
        self.service.register("carol", "carol123")
        with self.assertRaises(ChatError):
            self.service.login("carol", "badpass")

    def test_db_stores_ciphertext_only(self) -> None:
        alice = self.service.register("alice", "alice123")
        bob = self.service.register("bob", "bob12345")
        secret = "Nobody else should read this"
        self.service.send_message(alice, "bob", secret)

        rows = self.service.db.get_conversation(alice.user.id, bob.user.id)
        self.assertEqual(len(rows), 1)
        self.assertNotIn(secret, rows[0].ciphertext)


if __name__ == "__main__":
    unittest.main()
