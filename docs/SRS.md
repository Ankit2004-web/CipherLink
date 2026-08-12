# Software Requirements Specification (SRS)

## Project Title
**CipherLink — Encryption System using Software Engineering**

## 1. Purpose
Specify requirements for a desktop secure messaging application that lets registered users send encrypted messages to each other using hybrid cryptography (AES-256-GCM + RSA-OAEP).

## 2. Scope
The system shall:
- Allow users to register and login
- Generate and store per-user RSA key pairs
- Encrypt outbound chat messages so unauthorized parties cannot read them
- Decrypt messages only for the sender and recipient
- Persist only ciphertext in the database
- Provide a GUI chat experience
- Optionally include Caesar Cipher tools for educational comparison

## 3. Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-01 | User registration with username/password | High |
| FR-02 | Secure login and private-key unlock | High |
| FR-03 | List other registered users as contacts | High |
| FR-04 | Send encrypted message to selected contact | High |
| FR-05 | Display decrypted conversation for current user | High |
| FR-06 | Store only ciphertext + key wraps in DB | High |
| FR-07 | Use AES-256-GCM for message bodies | High |
| FR-08 | Use RSA-OAEP to wrap AES keys for sender & recipient | High |
| FR-09 | Reject weak usernames/passwords | Medium |
| FR-10 | Auto-refresh conversation view | Medium |

## 4. Non-Functional Requirements
- NFR-01: Private keys never stored in plaintext
- NFR-02: Passwords stored as PBKDF2 hashes only
- NFR-03: Modular architecture (crypto / DB / service / GUI)
- NFR-04: Unit tests for encryption and chat flows
- NFR-05: Usable by students with minimal training

## 5. Constraints
- Local multi-user demo (shared SQLite DB)
- Text messages only
- Requires Python `cryptography` package
