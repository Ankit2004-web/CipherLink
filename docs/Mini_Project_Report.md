# MINI PROJECT REPORT

## Encryption System using Software Engineering  
### CipherLink — AES-256-GCM + RSA Hybrid Encrypted Messaging

---

**Submitted in partial fulfillment of the requirements for the Mini Project**

| Field | Details |
|-------|---------|
| Project Title | Encryption System using Software Engineering |
| Application | CipherLink (Encrypted Messaging) |
| Primary Cryptography | AES-256-GCM + RSA-OAEP (Hybrid Encryption) |
| Secondary (Educational) | Caesar Cipher comparison tools |
| Language | Python 3 |
| Interface | Desktop GUI (Tkinter) |
| Academic Year | 2025–2026 |

---

## ABSTRACT

This mini project applies software engineering principles to design and implement a **complete encrypted messaging application**. Users can register, login, and send private messages to each other. Message content is protected using **hybrid encryption**: **AES-256-GCM** for the message body and **RSA-OAEP (2048-bit)** for wrapping per-message keys. Passwords and private keys are protected with **PBKDF2**. The database stores only ciphertext, ensuring confidentiality from unauthorized viewers. The system was developed through requirements analysis, modular design, implementation, and testing.

---

## 1. INTRODUCTION

Encryption ensures that only intended parties can read sensitive information. Modern secure messaging uses hybrid cryptography: fast symmetric encryption for data, and public-key encryption for key exchange.

This project builds **CipherLink**, a complete application where:
- Users create accounts
- Each account gets an RSA key pair
- Chat messages are encrypted before storage
- Only sender and recipient can decrypt and read messages

**Project highlights**
- Applied software engineering principles to design and implement a secure encryption system.
- Developed a reliable encryption system ensuring secure data protection and confidentiality.
- Enabled user-to-user messaging where others cannot see message content.

---

## 2. PROBLEM STATEMENT

Plain chat applications store or display messages in readable form, risking privacy. Students need a practical system that demonstrates real encryption inside a complete software product — not only a toy cipher demo.

CipherLink solves this by combining account management, encrypted storage, and a usable chat UI under a disciplined software engineering process.

---

## 3. OBJECTIVES

1. Design a modular secure messaging system using SE phases  
2. Implement modern hybrid encryption (AES-GCM + RSA-OAEP)  
3. Allow users to message each other confidentially  
4. Ensure database stores ciphertext only  
5. Provide GUI for registration, login, and chat  
6. Validate security-critical flows with unit tests  

---

## 4. CRYPTOGRAPHY USED

### 4.1 Why Hybrid Encryption?
- AES is fast and strong for message data  
- RSA securely delivers AES keys to intended users  
- GCM mode also authenticates ciphertext (detects tampering)

### 4.2 Algorithms

| Purpose | Algorithm |
|---------|-----------|
| Message encryption | AES-256-GCM |
| Key wrapping | RSA-OAEP 2048 + SHA-256 |
| Password hashing | PBKDF2-HMAC-SHA256 |
| Private key lock | AES-GCM with PBKDF2-derived key |

### 4.3 Educational Comparison
Caesar Cipher is retained as an optional module to contrast classical vs modern cryptography during viva/demo.

---

## 5. SOFTWARE ENGINEERING METHODOLOGY

| Phase | Deliverable |
|-------|-------------|
| Requirements | `docs/SRS.md` |
| Design | `docs/Design.md` |
| Implementation | `src/` modules + `main.py` |
| Testing | `tests/test_secure_chat.py` |
| Documentation | This report + README |

Principles applied: modularity, abstraction, security-by-design, testability, maintainability.

---

## 6. SYSTEM DESIGN (SUMMARY)

Layers:
1. **GUI** — login/register/chat screens  
2. **ChatService** — business rules  
3. **CryptoEngine** — encryption operations  
4. **Database** — SQLite ciphertext storage  

Per-message flow:
```
Plaintext
  → AES-256-GCM encrypt
  → RSA-OAEP wrap AES key for recipient + sender
  → Store ciphertext in DB
  → On read: unwrap key → AES-GCM decrypt → show text
```

---

## 7. IMPLEMENTATION

### Technology
- Python 3  
- `cryptography` library  
- Tkinter GUI  
- SQLite database  

### Main Modules
- `crypto_engine.py` — hybrid crypto primitives  
- `database.py` — users & messages tables  
- `chat_service.py` — register/login/send/read  
- `gui.py` — complete application UI  
- `caesar_cipher.py` — educational tool  

### Security Properties Achieved
- Outsiders reading the DB cannot understand messages  
- Wrong password cannot unlock private keys  
- Each message uses a fresh random AES key  

---

## 8. TESTING

| Test | Expected | Result |
|------|----------|--------|
| Password hash verify | Correct password accepted | Pass |
| Hybrid encrypt/decrypt | Sender & recipient recover text | Pass |
| Chat send/receive | Bob reads Alice’s private message | Pass |
| DB inspection | Secret plaintext absent from ciphertext | Pass |
| Wrong login password | Rejected | Pass |

Run:
```bash
python -m unittest discover -s tests -v
```

---

## 9. RESULTS

CipherLink successfully allows two users (e.g., Alice and Bob) to exchange private messages. Encrypted blobs in `data/secure_chat.db` are unreadable without the correct private key. The modular SE approach made the system easy to test and explain.

---

## 10. CONCLUSION

The project delivers a complete encrypted messaging application developed with software engineering discipline. By using AES-256-GCM and RSA-OAEP hybrid encryption, it provides practical confidentiality for user-to-user communication and fulfills the mini-project goals of secure data protection and engineered software design.

---

## 11. FUTURE SCOPE

1. Networked client-server chat over LAN/Internet  
2. Perfect forward secrecy (X25519 / Double Ratchet concepts)  
3. Media/file encrypted attachments  
4. Group chats with sender keys  
5. Mobile or web frontend  

---

## 12. REFERENCES

1. Stallings, W. — *Cryptography and Network Security*  
2. Pressman, R. S. — *Software Engineering: A Practitioner’s Approach*  
3. Sommerville, I. — *Software Engineering*  
4. Python Cryptographic Authority — `cryptography` documentation  
5. NIST recommendations for AES-GCM  

---

## 13. HOW TO RUN (APPENDIX)

### Web application (recommended)
```bash
pip install -r requirements.txt
python main.py --demo-users
python main.py
```
Open `http://127.0.0.1:5000` in two browsers → login as `alice` / `alice123` and `bob` / `bob12345` → chat.

### Production URL (Render)
Push to GitHub, then deploy with `render.yaml` on [Render](https://render.com).  
You will get a public HTTPS URL such as `https://CipherLink.onrender.com`.

---

## DECLARATION (fill your details)

I hereby declare that this mini project titled **“Encryption System using Software Engineering”** is my original work under the guidance of my project guide.

**Student Name:** ______________________  
**Roll No.:** ______________________  
**Class / Semester:** ______________________  
**Signature / Date:** ______________________  
