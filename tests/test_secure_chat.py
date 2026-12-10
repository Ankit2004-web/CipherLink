"""Tests for hybrid encryption and secure chat messaging."""

from __future__ import annotations

import json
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

    def test_message_delivery_and_read_status(self) -> None:
        alice = self.service.register("alice", "alice123")
        bob = self.service.register("bob", "bob12345")

        sent = self.service.send_message(alice, "bob", "Status check")
        self.assertEqual(sent["status"], "sent")

        # Before Bob's client acknowledges, Alice still sees "sent".
        alice_before = self.service.get_conversation(alice, "bob", mark_read=False)
        self.assertEqual(alice_before[0].status, "sent")

        # Bob's heartbeat / app online → delivered.
        self.service.heartbeat(bob)
        alice_delivered = self.service.get_conversation(alice, "bob", mark_read=False)
        self.assertEqual(alice_delivered[0].status, "delivered")

        # Bob opens the chat → read (receipts on by default).
        self.service.get_conversation(bob, "alice", mark_read=True)
        alice_read = self.service.get_conversation(alice, "bob", mark_read=False)
        self.assertEqual(alice_read[0].status, "read")

        # Self-chat is immediately read.
        note = self.service.send_message(alice, "alice", "note to self")
        self.assertEqual(note["status"], "read")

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

    def test_gallery_scoped_to_participant(self) -> None:
        alice = self.service.register("alice", "alice123")
        bob = self.service.register("bob", "bob12345")
        eve = self.service.register("eve", "eve12345")

        media = self.service.upload_media(
            alice,
            filename="secret.png",
            mime_type="image/png",
            data=b"\x89PNG\r\n\x1a\n" + b"fake-image-bytes",
            peer_username="bob",
        )
        self.service.send_message(
            alice,
            "bob",
            media["filename"],
            msg_type="image",
            media_id=media["id"],
        )
        self.service.send_message(alice, "bob", "See https://example.com/private")

        alice_media = self.service.gallery_attachments(alice, category="media")
        bob_media = self.service.gallery_attachments(bob, category="media")
        eve_media = self.service.gallery_attachments(eve, category="media")
        self.assertEqual(len(alice_media["items"]), 1)
        self.assertEqual(len(bob_media["items"]), 1)
        self.assertEqual(len(eve_media["items"]), 0)

        alice_links = self.service.gallery_links(alice)
        eve_links = self.service.gallery_links(eve)
        self.assertTrue(any("example.com" in i["url"] for i in alice_links["items"]))
        self.assertEqual(len(eve_links["items"]), 0)

        with self.assertRaises(ChatError):
            self.service.download_media(eve, media["id"])

        scoped = self.service.gallery_attachments(eve, category="media", contact="alice")
        self.assertEqual(len(scoped["items"]), 0)

    def test_self_chat_exactly_one_in_list(self) -> None:
        alice = self.service.register("alice", "alice123")
        self.service.register("bob", "bob12345")
        chats = self.service.chat_list(alice)
        self_chats = [c for c in chats if c.get("is_self")]
        self.assertEqual(len(self_chats), 1)
        self.assertEqual(self_chats[0]["username"], "alice")
        self.assertEqual(self_chats[0]["unread"], 0)
        # Re-fetch must still yield exactly one self-chat.
        again = [c for c in self.service.chat_list(alice) if c.get("is_self")]
        self.assertEqual(len(again), 1)

    def test_self_chat_send_and_retrieve(self) -> None:
        alice = self.service.register("alice", "alice123")
        sent = self.service.send_message(alice, "alice", "Remember to buy milk")
        self.assertTrue(sent.get("is_self"))
        thread = self.service.get_conversation(alice, "alice")
        self.assertEqual(len(thread), 1)
        self.assertEqual(thread[0].text, "Remember to buy milk")
        self.assertTrue(thread[0].mine)
        chats = self.service.chat_list(alice)
        self_row = next(c for c in chats if c.get("is_self"))
        self.assertIn("milk", self_row["last_preview"])

    def test_self_chat_not_accessible_by_other_user(self) -> None:
        alice = self.service.register("alice", "alice123")
        bob = self.service.register("bob", "bob12345")
        eve = self.service.register("eve", "eve12345")
        self.service.send_message(alice, "alice", "Alice private note")

        # Bob's DM with Alice does not include Alice's notes-to-self.
        bob_view = self.service.get_conversation(bob, "alice")
        self.assertEqual(len(bob_view), 0)

        bob_self = [c for c in self.service.chat_list(bob) if c.get("is_self")]
        self.assertEqual(len(bob_self), 1)
        self.assertEqual(bob_self[0]["username"], "bob")
        self.assertEqual(bob_self[0]["id"], bob.user.id)

        media = self.service.upload_media(
            alice,
            filename="note.png",
            mime_type="image/png",
            data=b"\x89PNG\r\n\x1a\n" + b"self-note",
            peer_username="alice",
        )
        self.service.send_message(
            alice,
            "alice",
            media["filename"],
            msg_type="image",
            media_id=media["id"],
        )
        alice_gallery = self.service.gallery_attachments(alice, category="media")
        self.assertGreaterEqual(len(alice_gallery["items"]), 1)
        eve_gallery = self.service.gallery_attachments(eve, category="media")
        self.assertEqual(len(eve_gallery["items"]), 0)
        with self.assertRaises(ChatError):
            self.service.download_media(eve, media["id"])

    def test_cannot_block_yourself(self) -> None:
        alice = self.service.register("alice", "alice123")
        with self.assertRaises(ChatError):
            self.service.block(alice, "alice", True)

    def test_profile_update_own_account_only(self) -> None:
        alice = self.service.register("alice", "alice123")
        bob = self.service.register("bob", "bob12345")

        updated = self.service.update_profile(
            alice,
            display_name="Alice Wonder",
            about="Always learning. Always building.",
        )
        self.assertEqual(updated["display_name"], "Alice Wonder")
        self.assertEqual(updated["about"], "Always learning. Always building.")
        self.assertEqual(updated["username"], "alice")

        alice_view = self.service.get_profile(alice)
        self.assertEqual(alice_view["display_name"], "Alice Wonder")

        # Bob can read Alice's public profile fields, but cannot mutate Alice via his session.
        peer = self.service.get_profile(bob, "alice")
        self.assertEqual(peer["username"], "alice")
        self.assertEqual(peer["display_name"], "Alice Wonder")

        bob_updated = self.service.update_profile(bob, display_name="Bob Only")
        self.assertEqual(bob_updated["username"], "bob")
        self.assertEqual(bob_updated["display_name"], "Bob Only")
        still_alice = self.service.get_profile(alice)
        self.assertEqual(still_alice["display_name"], "Alice Wonder")

    def test_sticker_message_metadata_roundtrip(self) -> None:
        alice = self.service.register("alice", "alice123")
        bob = self.service.register("bob", "bob12345")
        payload = json.dumps(
            {
                "v": 1,
                "kind": "sticker",
                "id": "funny_laugh",
                "packId": "funny",
                "url": "/static/react/stickers/funny/laugh.svg",
                "name": "Laughing",
                "animated": False,
            }
        )
        sent = self.service.send_message(alice, "bob", payload, msg_type="sticker")
        self.assertIn("id", sent)

        bob_view = self.service.get_conversation(bob, "alice")
        self.assertEqual(len(bob_view), 1)
        self.assertEqual(bob_view[0].msg_type, "sticker")
        self.assertIn("funny_laugh", bob_view[0].text)
        self.assertIn("Laughing", bob_view[0].text)

        chats = self.service.chat_list(bob)
        bob_chat = next(c for c in chats if c["username"] == "alice")
        self.assertEqual(bob_chat["last_preview"], "🎭 Laughing")

        self.service.send_message(alice, "bob", "😂", msg_type="sticker")
        chats2 = self.service.chat_list(bob)
        bob_chat2 = next(c for c in chats2 if c["username"] == "alice")
        self.assertEqual(bob_chat2["last_preview"], "😂")

    def test_profile_avatar_must_be_owned(self) -> None:
        alice = self.service.register("alice", "alice123")
        bob = self.service.register("bob", "bob12345")
        bob_media = self.service.upload_media(
            bob,
            filename="face.png",
            mime_type="image/png",
            data=b"\x89PNG\r\n\x1a\n" + b"bob-avatar",
        )
        with self.assertRaises(ChatError):
            self.service.update_profile(alice, avatar_media_id=bob_media["id"])

        alice_media = self.service.upload_media(
            alice,
            filename="me.png",
            mime_type="image/png",
            data=b"\x89PNG\r\n\x1a\n" + b"alice-avatar",
        )
        updated = self.service.update_profile(alice, avatar_media_id=alice_media["id"])
        self.assertEqual(updated["avatar_media_id"], alice_media["id"])


if __name__ == "__main__":
    unittest.main()

