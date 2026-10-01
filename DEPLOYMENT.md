# Deployment

Honest status as of this file: the app can be deployed as-is, but it deploys
exactly what runs locally today - **no login, no multi-tenancy, no billing**.
Everyone who opens the deployed URL sees the same single shared workspace,
same as running it on your own machine. The database schema has been
extended to support GitHub login and a free/paid plan field (see the
`feat(backend): lay the groundwork for GitHub login and paid plans` commit),
but the actual login flow, tier-gating, and payment integration are not
built yet. Deploying now is reasonable for testing hosting itself; it is not
yet the "real product with paying customers" version.

## Frontend - Vercel

1. Import this repo into Vercel.
2. When asked for the project's **Root Directory**, set it to `frontend` -
   this is a monorepo with the Next.js app in a subdirectory, not at the
   repo root. (This is a setting in Vercel's import wizard, not a file.)
3. Set the environment variable `NEXT_PUBLIC_API_URL` to wherever the
   backend ends up running (see below). Leave it unset only if you're
   intentionally running frontend-only against local mock data.
4. Deploy. No other config is needed - Vercel auto-detects Next.js.

## Backend - Render (or Railway / Fly.io)

The backend ships as a Dockerfile (`backend/Dockerfile`) that works on any
host that runs an arbitrary container with a `$PORT` env var. `render.yaml`
at the repo root is a ready-to-use Render "Blueprint" - connecting this repo
on render.com will read it automatically.

Either way, you need to provide these environment variables (Render prompts
for anything marked `sync: false` in `render.yaml`; other hosts need them
set manually in their dashboard):

| Variable | What it needs to be |
|---|---|
| `DATABASE_URL` | A real Postgres connection string - Render's own Postgres add-on, or an external managed one (Supabase, Neon) |
| `ALLOWED_ORIGINS` | The deployed frontend's URL (so CORS allows it) |
| `GITHUB_TOKEN` | A GitHub personal access token with `repo` scope - required for the publish-to-GitHub flow to work at all in production, not optional there the way it is locally |
| `LLM_API_KEY` | An API key for whichever OpenAI-compatible provider you're using - required for the AI reviewer to run; without it, analyses complete with `ai_status: "skipped"` |
| `LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_MODEL` | Defaulted in `render.yaml` to `openai_compatible` / OpenAI's API / `gpt-4o-mini` - change only if using a different provider |
| `DEBUG` | Set to `false` in production (disables the `/docs` interactive API explorer) |

The container runs database migrations automatically on every start
(`docker-entrypoint.sh`), so there's no separate migration step to remember.

**Not yet verified**: this Dockerfile was written but not build-tested in
this environment (no Docker available here). Build and run it once before
trusting it in production:

```bash
cd backend
docker build -t aegis-backend .
docker run -p 8000:8000 --env-file .env aegis-backend
```

## What's still missing before this is a real, billable product

See the `aegis-ai-startup-intent` project notes for the full picture, but
concretely, in order:

1. A real login flow (GitHub OAuth) wired to the `User`/`Repository`
   ownership columns that already exist in the schema.
2. Tier-gating: the AI reviewer call in
   `analysis_preparation_service.py` needs to actually check
   `user.plan == "paid"` before running - right now it runs for everyone
   whenever a provider is configured, with no per-user distinction at all.
3. A payments integration (Razorpay, given the user base is India-first) to
   actually move a user from `"free"` to `"paid"`.
4. A separate `GITHUB_TOKEN` per customer (or a GitHub App) instead of one
   shared token - the current single-token model means every deployed
   customer's GitHub actions happen as the same one GitHub identity.
