# Software Design Document

## SecureChat — Encryption System

## 1. Design Goals
- Provide real confidentiality for user-to-user messages
- Use modern hybrid cryptography (not Caesar for production path)
- Keep crypto, persistence, business logic, and UI separated
- Support dual-app demo (two logins messaging each other)

## 2. Architecture

```
+----------------------+
| GUI (gui.py)         |
+----------+-----------+
           |
+----------v-----------+
| ChatService          |
+----------+-----------+
           |
   +-------+--------+
   |                |
+--v---+       +----v-----+
|Crypto|       | Database |
|Engine|       | (SQLite) |
+------+       +----------+
```

## 3. Cryptographic Design

### Hybrid encryption per message
1. Generate random AES-256 key  
2. Encrypt plaintext with **AES-256-GCM**  
3. Encrypt AES key with recipient RSA public key (**RSA-OAEP**)  
4. Also wrap AES key with sender RSA public key (so sender can re-read)  
5. Store ciphertext, nonce, and both wrapped keys  

### Account key protection
1. Generate RSA-2048 key pair at registration  
2. Encrypt private PEM with AES-GCM key derived from password (PBKDF2)  
3. Store password hash separately (PBKDF2) for login checks  

## 4. Data Model

**users**: id, username, password_hash, password_salt, public_pem, private_pem_encrypted, private_key_salt  
**messages**: id, sender_id, recipient_id, ciphertext, nonce, key_for_recipient, key_for_sender, created_at  

No plaintext message column exists.

## 5. Key Flows

### Register
Username/password → validate → hash password → generate RSA keys → wrap private key → save user → open session

### Login
Lookup user → verify password → unlock private key → open session

### Send
Select contact → AES-GCM encrypt text → RSA-wrap key for both users → insert ciphertext row

### Read
Load ciphertext rows for pair → RSA-unwrap AES key with session private key → AES-GCM decrypt → show text

## 6. SE Principles Applied
- Modular design & separation of concerns  
- Abstraction via service layer  
- Security by design (encrypt before store)  
- Testability with isolated temp DB tests  
