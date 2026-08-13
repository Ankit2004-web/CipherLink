# CipherLink

**Encrypted messaging web application** built as a Software Engineering mini project.

CipherLink lets users register, log in, and chat privately. Every message is protected with **hybrid encryption** (AES-256-GCM + RSA-OAEP), so message content stored in the database remains unreadable to unauthorized users.

[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.x-000000?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Encryption](https://img.shields.io/badge/Crypto-AES--256--GCM%20%2B%20RSA--OAEP-2f9e6b)](#security-architecture)
[![License](https://img.shields.io/badge/License-Academic%20Project-lightgrey)](#license--disclaimer)

---

## Features

- User **registration** and **secure login**
- Personal **RSA-2048 key pair** generated per account
- Private key protected with a password-derived key (PBKDF2)
- One-to-one **encrypted chat** between users
- Live conversation refresh in the web UI
- Messages stored as **ciphertext only** (PostgreSQL on Render; SQLite locally)
- Production-ready deploy config (Gunicorn + Render)
- Optional desktop UI for offline demos
- Unit tests for cryptography and chat flows

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Python 3, Flask |
| Encryption | `cryptography` (AES-256-GCM, RSA-OAEP, PBKDF2) |
| Database | PostgreSQL (Render free) · SQLite for local laptop |
| Frontend | HTML, CSS, JavaScript |
| Production server | Gunicorn |
| Deploy | Render (`render.yaml`) |

---

## Security Architecture

CipherLink uses **hybrid encryption** for each message:

1. Generate a random **AES-256** key  
2. Encrypt the message with **AES-GCM** (confidentiality + integrity)  
3. Wrap the AES key with **RSA-OAEP** for the recipient and sender  
4. Store only ciphertext, nonce, and wrapped keys in the database  

| Purpose | Algorithm |
|---------|-----------|
| Message encryption | AES-256-GCM |
| Key wrapping | RSA-OAEP (2048-bit, SHA-256) |
| Password hashing | PBKDF2-HMAC-SHA256 |
| Private-key protection | AES-GCM + PBKDF2 |

> Educational note: this demonstrates modern cryptographic design for a college project. Production messaging systems also add forward secrecy, hardened key storage, and additional operational controls.

---

## Quick Start

### Requirements

- Python 3.11+
- `pip`

### Install & run

```bash
git clone https://github.com/Ankit2004-web/CipherLink.git
cd CipherLink
pip install -r requirements.txt
python main.py --demo-users
python main.py
```

Open: [http://127.0.0.1:5000](http://127.0.0.1:5000)

### Demo accounts

| Username | Password |
|----------|----------|
| `alice` | `alice123` |
| `bob` | `bob12345` |

Tip: open one normal browser window and one Incognito window to chat as both users.

### Optional desktop app

```bash
python main.py --desktop
```

---

## Project Structure

```text
CipherLink/
├── main.py                 # App entry (web / desktop)
├── wsgi.py                 # Production WSGI entry
├── requirements.txt
├── Procfile
├── render.yaml             # Render blueprint
├── Dockerfile
├── web/
│   ├── app.py              # Flask routes & APIs
│   ├── templates/          # Login, register, chat pages
│   └── static/             # CSS & JavaScript
├── src/
│   ├── crypto_engine.py    # Hybrid encryption engine
│   ├── chat_service.py     # Register / login / send / read
│   ├── database.py         # PostgreSQL (Render) / SQLite (local)
│   ├── gui.py              # Desktop UI
│   └── caesar_cipher.py    # Educational comparison module
├── tests/
│   ├── test_secure_chat.py
│   └── test_caesar.py
└── docs/
    ├── SRS.md
    ├── Design.md
    └── Mini_Project_Report.md
```

---

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/login` | Login page |
| `GET` | `/register` | Registration page |
| `GET` | `/chat` | Chat UI (auth required) |
| `GET` | `/api/contacts` | List other users |
| `GET` | `/api/messages/<user>` | Decrypted conversation |
| `POST` | `/api/send` | Send encrypted message |
| `GET` | `/health` | Health check |

---

## Testing

```bash
python -m unittest discover -s tests -v
```

Tests cover:

- Password hashing and verification  
- Hybrid encrypt/decrypt for sender and recipient  
- End-to-end chat flow  
- Ciphertext-only database storage  

---

## Deployment (Render)

This repository includes `render.yaml` for one-click Blueprint deploy.

1. Push code to GitHub (already available at this repo)
2. Open [Render Blueprint](https://dashboard.render.com/blueprint/new)
3. Select **Ankit2004-web/CipherLink**
4. Deploy

After deploy, open the Render URL from two devices/laptops and chat using the demo accounts.

See [`DEPLOY.md`](DEPLOY.md) for step-by-step instructions.

---

## Software Engineering Process

This project follows a complete academic SE lifecycle:

| Phase | Artifact |
|-------|----------|
| Requirements | [`docs/SRS.md`](docs/SRS.md) |
| Design | [`docs/Design.md`](docs/Design.md) |
| Implementation | `web/`, `src/` |
| Testing | `tests/` |
| Report | [`docs/Mini_Project_Report.md`](docs/Mini_Project_Report.md) |

---

## Screenshots

Add your screenshots here after running the app:

1. Login page  
2. Chat screen (Alice ↔ Bob)  
3. (Optional) Database showing ciphertext-only rows  

---

## Author

**Ankit** — GitHub: [Ankit2004-web](https://github.com/Ankit2004-web)

College Mini Project: *Encryption System using Software Engineering*

---

## License & Disclaimer

Released for **academic / educational** use.

CipherLink is a learning project that demonstrates encryption and software engineering practices. It is not a substitute for audited commercial secure-messaging products.
