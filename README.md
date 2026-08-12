# CipherLink — Web Encrypted Messaging App

Complete **web application** with a public-style production setup where users can **register/login and chat with each other**.  
Messages are encrypted with **AES-256-GCM + RSA-OAEP** so others cannot read them.

## Features

- Web login & registration
- Contact list of other users
- Live encrypted chat (auto-refresh)
- Ciphertext-only SQLite storage
- Production deploy files (Gunicorn + Render)
- Optional desktop UI (`--desktop`)

## Company laptop / no new installs

You do **not** need to install anything else on this PC.  
Needed packages are already available here. Just run:

```bash
python main.py
```

Then open in your browser: **http://127.0.0.1:5000**

Demo accounts (already created):
- `alice` / `alice123`
- `bob` / `bob12345`

Use normal browser + Incognito to login as both users and chat.

Optional desktop UI (also no install):

```bash
python main.py --desktop
```

> Public cloud URLs (Render / tunnels) need admin permission / external accounts. For college demo on a locked laptop, local browser URL is enough.

## Run locally (if you ever move to another PC with permission)

```bash
pip install -r requirements.txt
python main.py --demo-users
python main.py
```

Open: [http://127.0.0.1:5000](http://127.0.0.1:5000)

## Project structure

```
web/
  app.py              # Flask routes + APIs
  templates/          # Login, register, chat pages
  static/             # CSS + JS
src/
  crypto_engine.py    # AES-256-GCM + RSA-OAEP
  chat_service.py
  database.py
wsgi.py               # Production entry
Procfile / render.yaml
```

## Security model

| Layer | Technique |
|-------|-----------|
| Message body | AES-256-GCM |
| Key wrap | RSA-OAEP 2048 |
| Passwords | PBKDF2-HMAC-SHA256 |

Database stores ciphertext only — other users cannot read your chat.

## Tests

```bash
python -m unittest discover -s tests -v
```
