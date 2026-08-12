"""
Caesar Cipher encryption and decryption module.

This module implements the classical Caesar cipher algorithm used for
text and file encryption in the mini project.
"""

from __future__ import annotations


class CaesarCipher:
    """Encrypt and decrypt text using the Caesar cipher algorithm."""

    ALPHABET_SIZE = 26

    def __init__(self, key: int = 3) -> None:
        """
        Initialize the cipher with a shift key.

        Args:
            key: Number of positions to shift (0-25). Default is 3.
        """
        self.key = self._normalize_key(key)

    @staticmethod
    def _normalize_key(key: int) -> int:
        """Keep the key in the valid range 0-25."""
        return int(key) % CaesarCipher.ALPHABET_SIZE

    def set_key(self, key: int) -> None:
        """Update the encryption/decryption key."""
        self.key = self._normalize_key(key)

    def encrypt(self, plaintext: str) -> str:
        """
        Encrypt plaintext by shifting letters forward by the key.

        Non-alphabetic characters are left unchanged.
        """
        return self._transform(plaintext, self.key)

    def decrypt(self, ciphertext: str) -> str:
        """
        Decrypt ciphertext by shifting letters backward by the key.

        Non-alphabetic characters are left unchanged.
        """
        return self._transform(ciphertext, -self.key)

    def _transform(self, text: str, shift: int) -> str:
        """Apply a character shift to alphabetic characters only."""
        result: list[str] = []
        for char in text:
            if char.isupper():
                base = ord("A")
                result.append(chr((ord(char) - base + shift) % self.ALPHABET_SIZE + base))
            elif char.islower():
                base = ord("a")
                result.append(chr((ord(char) - base + shift) % self.ALPHABET_SIZE + base))
            else:
                result.append(char)
        return "".join(result)

    def brute_force(self, ciphertext: str) -> dict[int, str]:
        """
        Try all possible keys (0-25) and return candidate plaintexts.

        Useful for demonstrating cryptanalysis / testing.
        """
        original_key = self.key
        candidates: dict[int, str] = {}
        for candidate_key in range(self.ALPHABET_SIZE):
            self.key = candidate_key
            candidates[candidate_key] = self.decrypt(ciphertext)
        self.key = original_key
        return candidates
