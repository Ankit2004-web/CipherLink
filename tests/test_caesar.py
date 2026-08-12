"""Unit tests for the Caesar Cipher Encryption System."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.caesar_cipher import CaesarCipher
from src.file_handler import FileHandler


class TestCaesarCipher(unittest.TestCase):
    def setUp(self) -> None:
        self.cipher = CaesarCipher(key=3)

    def test_encrypt_basic(self) -> None:
        self.assertEqual(self.cipher.encrypt("ABC"), "DEF")
        self.assertEqual(self.cipher.encrypt("Hello"), "Khoor")

    def test_decrypt_basic(self) -> None:
        self.assertEqual(self.cipher.decrypt("DEF"), "ABC")
        self.assertEqual(self.cipher.decrypt("Khoor"), "Hello")

    def test_round_trip(self) -> None:
        message = "Software Engineering Mini Project 2026!"
        encrypted = self.cipher.encrypt(message)
        decrypted = self.cipher.decrypt(encrypted)
        self.assertEqual(decrypted, message)

    def test_preserves_non_letters(self) -> None:
        text = "Hi, World! 123"
        self.assertEqual(self.cipher.encrypt(text), "Kl, Zruog! 123")

    def test_wrap_around(self) -> None:
        self.assertEqual(self.cipher.encrypt("XYZ"), "ABC")
        self.assertEqual(self.cipher.decrypt("ABC"), "XYZ")

    def test_key_normalization(self) -> None:
        cipher = CaesarCipher(key=29)  # 29 % 26 = 3
        self.assertEqual(cipher.key, 3)
        self.assertEqual(cipher.encrypt("A"), "D")

    def test_zero_key(self) -> None:
        cipher = CaesarCipher(key=0)
        self.assertEqual(cipher.encrypt("Secret"), "Secret")

    def test_brute_force_contains_original(self) -> None:
        plaintext = "Attack at dawn"
        ciphertext = self.cipher.encrypt(plaintext)
        candidates = self.cipher.brute_force(ciphertext)
        self.assertEqual(len(candidates), 26)
        self.assertEqual(candidates[3], plaintext)


class TestFileHandler(unittest.TestCase):
    def test_encrypt_decrypt_file(self) -> None:
        cipher = CaesarCipher(key=5)
        handler = FileHandler(cipher)
        content = "Confidential college project data."

        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / "plain.txt"
            enc = Path(tmp) / "enc.txt"
            dec = Path(tmp) / "dec.txt"
            src.write_text(content, encoding="utf-8")

            encrypted = handler.encrypt_file(src, enc)
            decrypted = handler.decrypt_file(enc, dec)

            self.assertNotEqual(encrypted, content)
            self.assertEqual(decrypted, content)
            self.assertEqual(dec.read_text(encoding="utf-8"), content)


if __name__ == "__main__":
    unittest.main()
