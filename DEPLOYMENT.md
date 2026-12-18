# Deployment (free tier)

Aegis AI runs on three free services:

| Part | Service | Free plan notes |
|---|---|---|
| Database | Neon (Postgres) | Stays up; no expiry |
| Backend (FastAPI) | Render, from `render.yaml` | Sleeps after ~15 idle minutes; the first request after that takes up to a minute |
| Frontend (Next.js) | Vercel | — |

The browser only ever talks to the Vercel site. Next.js forwards `/api/v1/*`
to the Render backend (`BACKEND_URL`, see `frontend/next.config.mjs`), so the
login cookie belongs to the Vercel domain and works across the two hosts.

Billing is optional. With `SIGNUP_FREE_CREDITS` set and no Razorpay keys, each
new account gets free credits and buying more is refused.

## 1. Database — Neon

1. Create a project at neon.tech.
2. Copy the connection string. Change its start from `postgresql://` to
   `postgresql+psycopg2://` and keep `?sslmode=require` at the end.
   This is `DATABASE_URL`.

Tables are created by `alembic upgrade head`, which the backend runs on every
start (`backend/docker-entrypoint.sh`).

## 2. Backend — Render

1. On render.com: New → Blueprint → pick this repo. Render reads `render.yaml`.
2. Fill in the values it asks for:
   - `DATABASE_URL`: from step 1.
   - `FRONTEND_URL`: the Vercel URL (you get it in step 3; put a placeholder
     first and update it after).
   - `ALLOWED_ORIGINS`: the same Vercel URL.
   - `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_OAUTH_REDIRECT_URI`: step 4.
   - `GITHUB_TOKEN`: a fine-grained personal access token with read access to
     the repositories you want to review, plus Pull requests: read and write
     if you want to publish reviews.
   - `LLM_API_KEY`: optional. Without it, analyses use the rule engine only.
   - Razorpay keys: leave empty for a free demo.
3. Deploy, then open `https://<render-service>.onrender.com/api/v1/health`.
   It should answer `"status": "healthy"`.

## 3. Frontend — Vercel

1. Import the repo. Set **Root Directory** to `frontend`.
2. Environment variables:
   - `BACKEND_URL` = `https://<render-service>.onrender.com`
   - `NEXT_PUBLIC_API_URL` = `/`
3. Deploy. Put the resulting URL into `FRONTEND_URL` and `ALLOWED_ORIGINS` on
   Render, and redeploy the backend.

## 4. GitHub login — OAuth App

GitHub → Settings → Developer settings → OAuth Apps → New OAuth App:

- Homepage URL: the Vercel URL
- Authorization callback URL: `<Vercel URL>/api/v1/auth/github/callback`

Copy the Client ID and a new client secret into Render
(`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`), and set
`GITHUB_OAUTH_REDIRECT_URI` to the same callback URL.

## 5. Check it end to end

1. Open the Vercel site and sign in with GitHub. Billing should show the
   free sign-up credits.
2. Sync one of your repositories, open a pull request, run an analysis.
3. Publish the review and check that the comments appear on the real PR on
   GitHub. Use a test repository first.

## Later: real payments

Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` on
Render, set the Razorpay webhook to `<Vercel URL>/api/v1/billing/webhook`, and
set `SIGNUP_FREE_CREDITS` to `0` if you no longer want free credits.
