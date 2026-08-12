# SecureChat — Web Encrypted Messaging App

Complete **web application** with a public-style production setup where users can **register/login and chat with each other**.  
Messages are encrypted with **AES-256-GCM + RSA-OAEP** so others cannot read them.

## Features

- Web login & registration
- Contact list of other users
- Live encrypted chat (auto-refresh)
- Ciphertext-only SQLite storage
- Production deploy files (Gunicorn + Render)
- Optional desktop UI (`--desktop`)

## Run locally (web URL on your PC)

```bash
pip install -r requirements.txt
python main.py --demo-users
python main.py
```

Open: [http://127.0.0.1:5000](http://127.0.0.1:5000)

Demo accounts:
- `alice` / `alice123`
- `bob` / `bob12345`

Use two browsers (or normal + Incognito) to chat as both users.

## Production deploy (public URL)

### Option A — Render (recommended free public URL)

1. Push this project to GitHub
2. Go to [https://render.com](https://render.com) → **New → Blueprint**
3. Select the repo (uses `render.yaml`)
4. Deploy → Render gives you a URL like:
   `https://securechat.onrender.com`

Or create a Web Service manually:
- Build: `pip install -r requirements.txt`
- Start: `gunicorn wsgi:app --bind 0.0.0.0:$PORT --workers 1 --threads 8`
- Add env var `SECRET_KEY` (random string)

### Option B — Any Python host

```bash
gunicorn wsgi:app --bind 0.0.0.0:$PORT --workers 1 --threads 8
```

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
