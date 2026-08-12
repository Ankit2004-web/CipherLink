"""
File I/O helpers for encrypting and decrypting text files.
"""

from __future__ import annotations

from pathlib import Path

from .caesar_cipher import CaesarCipher


class FileHandler:
    """Read/write text files and apply Caesar cipher operations."""

    def __init__(self, cipher: CaesarCipher | None = None) -> None:
        self.cipher = cipher or CaesarCipher()

    def read_text(self, filepath: str | Path) -> str:
        """Read UTF-8 text from a file."""
        path = Path(filepath)
        if not path.exists():
            raise FileNotFoundError(f"File not found: {path}")
        return path.read_text(encoding="utf-8")

    def write_text(self, filepath: str | Path, content: str) -> None:
        """Write UTF-8 text to a file."""
        path = Path(filepath)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")

    def encrypt_file(
        self,
        input_path: str | Path,
        output_path: str | Path,
        key: int | None = None,
    ) -> str:
        """
        Encrypt a text file and save the result.

        Returns the encrypted text.
        """
        if key is not None:
            self.cipher.set_key(key)
        plaintext = self.read_text(input_path)
        ciphertext = self.cipher.encrypt(plaintext)
        self.write_text(output_path, ciphertext)
        return ciphertext

    def decrypt_file(
        self,
        input_path: str | Path,
        output_path: str | Path,
        key: int | None = None,
    ) -> str:
        """
        Decrypt a text file and save the result.

        Returns the decrypted text.
        """
        if key is not None:
            self.cipher.set_key(key)
        ciphertext = self.read_text(input_path)
        plaintext = self.cipher.decrypt(ciphertext)
        self.write_text(output_path, plaintext)
        return plaintext
