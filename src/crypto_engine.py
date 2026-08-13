"""
Hybrid encryption engine for secure messaging.

Uses industry-standard cryptography:
- AES-256-GCM for message confidentiality + integrity
- RSA-OAEP (2048-bit, SHA-256) to wrap per-message AES keys
- PBKDF2-HMAC-SHA256 to derive keys from user passwords

This is end-to-end style encryption: the database stores only ciphertext.
Only users who hold the matching private key can read a message.
"""

from __future__ import annotations

import os
import base64
from dataclasses import dataclass

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC


PBKDF2_ITERATIONS = 200_000
AES_KEY_SIZE = 32  # 256-bit
NONCE_SIZE = 12
SALT_SIZE = 16
RSA_KEY_SIZE = 2048


@dataclass
class EncryptedMessage:
    """Payload stored for one chat message."""

    ciphertext_b64: str
    nonce_b64: str
    key_for_recipient_b64: str
    key_for_sender_b64: str


@dataclass
class KeyPairBundle:
    """Serialized RSA key material for a user account."""

    public_pem: str
    private_pem_encrypted: str
    kdf_salt_b64: str


def _b64e(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def _b64d(data: str) -> bytes:
    return base64.b64decode(data.encode("ascii"))


def generate_salt() -> bytes:
    return os.urandom(SALT_SIZE)


def hash_password(password: str, salt: bytes | None = None) -> tuple[str, str]:
    """
    Hash a password with PBKDF2.

    Returns (hash_b64, salt_b64).
    """
    if salt is None:
        salt = generate_salt()
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=PBKDF2_ITERATIONS,
    )
    digest = kdf.derive(password.encode("utf-8"))
    return _b64e(digest), _b64e(salt)


def verify_password(password: str, password_hash_b64: str, salt_b64: str) -> bool:
    """Constant-time-ish verify via cryptography's derive + compare."""
    salt = _b64d(salt_b64)
    expected = _b64d(password_hash_b64)
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=PBKDF2_ITERATIONS,
    )
    try:
        kdf.verify(password.encode("utf-8"), expected)
        return True
    except Exception:
        return False


def _derive_wrap_key(password: str, salt: bytes) -> bytes:
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=AES_KEY_SIZE,
        salt=salt,
        iterations=PBKDF2_ITERATIONS,
    )
    return kdf.derive(password.encode("utf-8"))


def generate_user_keypair(password: str) -> KeyPairBundle:
    """Create RSA key pair and encrypt the private key with the password."""
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=RSA_KEY_SIZE)
    public_pem = (
        private_key.public_key()
        .public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo,
        )
        .decode("utf-8")
    )
    private_pem = private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )

    salt = generate_salt()
    wrap_key = _derive_wrap_key(password, salt)
    aesgcm = AESGCM(wrap_key)
    nonce = os.urandom(NONCE_SIZE)
    encrypted_private = aesgcm.encrypt(nonce, private_pem, None)

    return KeyPairBundle(
        public_pem=public_pem,
        private_pem_encrypted=_b64e(nonce + encrypted_private),
        kdf_salt_b64=_b64e(salt),
    )


def unlock_private_key(password: str, encrypted_private_b64: str, salt_b64: str):
    """Decrypt and load the user's RSA private key."""
    salt = _b64d(salt_b64)
    blob = _b64d(encrypted_private_b64)
    nonce, encrypted = blob[:NONCE_SIZE], blob[NONCE_SIZE:]
    wrap_key = _derive_wrap_key(password, salt)
    aesgcm = AESGCM(wrap_key)
    private_pem = aesgcm.decrypt(nonce, encrypted, None)
    return serialization.load_pem_private_key(private_pem, password=None)


def load_public_key(public_pem: str):
    return serialization.load_pem_public_key(public_pem.encode("utf-8"))


def _rsa_encrypt(public_key, data: bytes) -> bytes:
    return public_key.encrypt(
        data,
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None,
        ),
    )


def _rsa_decrypt(private_key, data: bytes) -> bytes:
    return private_key.decrypt(
        data,
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None,
        ),
    )


def encrypt_message(
    plaintext: str,
    recipient_public_pem: str,
    sender_public_pem: str,
) -> EncryptedMessage:
    """
    Hybrid encrypt a chat message.

    1) Random AES-256 key encrypts the message (GCM).
    2) AES key is RSA-wrapped for recipient and sender.
    """
    aes_key = AESGCM.generate_key(bit_length=256)
    nonce = os.urandom(NONCE_SIZE)
    aesgcm = AESGCM(aes_key)
    ciphertext = aesgcm.encrypt(nonce, plaintext.encode("utf-8"), None)

    recipient_pub = load_public_key(recipient_public_pem)
    sender_pub = load_public_key(sender_public_pem)

    return EncryptedMessage(
        ciphertext_b64=_b64e(ciphertext),
        nonce_b64=_b64e(nonce),
        key_for_recipient_b64=_b64e(_rsa_encrypt(recipient_pub, aes_key)),
        key_for_sender_b64=_b64e(_rsa_encrypt(sender_pub, aes_key)),
    )


def decrypt_message(
    encrypted: EncryptedMessage,
    private_key,
    *,
    as_recipient: bool,
) -> str:
    """Decrypt a message using the caller's private key."""
    wrapped = (
        encrypted.key_for_recipient_b64 if as_recipient else encrypted.key_for_sender_b64
    )
    aes_key = _rsa_decrypt(private_key, _b64d(wrapped))
    aesgcm = AESGCM(aes_key)
    plaintext = aesgcm.decrypt(_b64d(encrypted.nonce_b64), _b64d(encrypted.ciphertext_b64), None)
    return plaintext.decode("utf-8")


def encrypt_bytes(
    data: bytes,
    recipient_public_pem: str,
    sender_public_pem: str,
) -> EncryptedMessage:
    """Hybrid-encrypt arbitrary bytes (media) the same way as chat text."""
    aes_key = AESGCM.generate_key(bit_length=256)
    nonce = os.urandom(NONCE_SIZE)
    ciphertext = AESGCM(aes_key).encrypt(nonce, data, None)
    recipient_pub = load_public_key(recipient_public_pem)
    sender_pub = load_public_key(sender_public_pem)
    return EncryptedMessage(
        ciphertext_b64=_b64e(ciphertext),
        nonce_b64=_b64e(nonce),
        key_for_recipient_b64=_b64e(_rsa_encrypt(recipient_pub, aes_key)),
        key_for_sender_b64=_b64e(_rsa_encrypt(sender_pub, aes_key)),
    )


def decrypt_bytes(
    encrypted: EncryptedMessage,
    private_key,
    *,
    as_recipient: bool,
) -> bytes:
    """Decrypt arbitrary bytes encrypted with encrypt_bytes."""
    wrapped = (
        encrypted.key_for_recipient_b64 if as_recipient else encrypted.key_for_sender_b64
    )
    aes_key = _rsa_decrypt(private_key, _b64d(wrapped))
    return AESGCM(aes_key).decrypt(
        _b64d(encrypted.nonce_b64), _b64d(encrypted.ciphertext_b64), None
    )


def encrypt_bytes_for_many(
    data: bytes,
    member_public_pems: dict[int, str],
) -> tuple[str, str, dict[int, str]]:
    """
    Encrypt bytes once; RSA-wrap the AES key for each member id.

    Returns (ciphertext_b64, nonce_b64, {user_id: wrapped_key_b64}).
    """
    aes_key = AESGCM.generate_key(bit_length=256)
    nonce = os.urandom(NONCE_SIZE)
    ciphertext = AESGCM(aes_key).encrypt(nonce, data, None)
    wraps: dict[int, str] = {}
    for user_id, pem in member_public_pems.items():
        wraps[user_id] = _b64e(_rsa_encrypt(load_public_key(pem), aes_key))
    return _b64e(ciphertext), _b64e(nonce), wraps


def decrypt_bytes_with_wrap(
    ciphertext_b64: str,
    nonce_b64: str,
    wrapped_key_b64: str,
    private_key,
) -> bytes:
    aes_key = _rsa_decrypt(private_key, _b64d(wrapped_key_b64))
    return AESGCM(aes_key).decrypt(_b64d(nonce_b64), _b64d(ciphertext_b64), None)
