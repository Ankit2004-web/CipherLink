# Deploy CipherLink (Public website URL)

Repo: https://github.com/Ankit2004-web/CipherLink

Production serves the React messenger UI (Vite build) from Flask, with PostgreSQL via `DATABASE_URL`.

## After code is pushed to GitHub

1. Open https://render.com/register and sign up (use GitHub login)
2. Open https://dashboard.render.com/blueprint/new
3. Select repository **CipherLink**
4. Click **Apply** (creates web service + free Postgres from `render.yaml`)
5. Wait for deploy — build installs Python deps, Node 20, then `npm ci && npm run build` in `frontend/`

Public URL example:
`https://cipherlink.onrender.com`

Optional: in Render → Environment, set `GOOGLE_CLIENT_ID` if you want Google sign-in in production.

## Test from two laptops

- Laptop A: open the Render URL → login `alice` / `alice123`
- Laptop B: open the same URL → login `bob` / `bob12345`
- Chat with each other

First load after idle may take 30–60 seconds (Render free plan).
