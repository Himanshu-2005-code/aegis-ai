# Aegis AI

> **Status: work in progress.** Core features are working; deployment and new features are still being built.

Aegis AI is an automated code-review platform for GitHub pull requests. It syncs a repository's pull requests and diffs into its own database, runs a two-stage analysis pipeline over each PR (a deterministic rule engine plus an optional, output-validated LLM reviewer), and can publish the results back to GitHub as a real pull-request review — one comment thread per finding, on the exact file and line it applies to.

It's a full-stack project: a FastAPI + PostgreSQL backend and a Next.js + TypeScript frontend, built with a deliberate emphasis on typed contracts, layered architecture, and treating both GitHub and the LLM provider as untrusted external systems whose output is always validated before it's trusted or persisted.

## Why

Two things motivated the design:

1. **GitHub review comments are permanent and public.** A tool that posts to a real PR has to be conservative — it should never guess at a file or line that isn't actually part of the diff, never auto-approve or block a PR, and never silently retry in a way that could double-post the same review.
2. **LLM output should be verified, not trusted.** Language models hallucinate file paths, line numbers, and confidence. Rather than forwarding whatever the model returns, every AI-generated finding is checked against the actual diff before it's persisted: the file must be one that changed, the line must be one that was actually added, the rule ID and severity must come from a fixed whitelist, and confidence must be a real number in `[0, 1]`. Anything that fails validation is silently dropped rather than shown to a developer as if it were real.

## What it does today

- **GitHub sync** — imports a repository's metadata, open pull requests, changed files, and unified diffs from the GitHub API. Synchronization is idempotent (matched by GitHub identity / PR number / filename), so re-running it updates existing rows instead of duplicating them. Scoped to open PRs deliberately: a repository's full closed/merged history plus a per-PR file-list call for each one can be thousands of GitHub API calls on a large, active repository — enough to exhaust even an authenticated rate limit for a single sync. A closed or merged PR can still be brought in individually with the single-PR import, which stores its changed files too, so it's ready to analyze.
- **Two-stage analysis pipeline**, triggered per pull request:
  - A **deterministic rule engine** always runs — no API key required. It flags added `TODO`/`FIXME` comments, debug statements (`print`, `console.log`, `pdb.set_trace`, `debugger`), very large single-file additions, and source changes with no corresponding test file changes.
  - An **LLM reviewer** runs in addition, only if an OpenAI-compatible provider is configured. It's given only the persisted diff (never a wider prompt), asked to return structured JSON, and every returned finding is grounded against the diff (see "Why," above) before being merged with the rule-engine's findings and deduplicated against them. If no provider is configured, or the call fails, the analysis still completes with the deterministic findings and an honest `ai_status` of `skipped` or `unavailable` — never a fabricated result. Findings are classified into one of six categories the model is given explicit guidance on: bugs, security, correctness, maintainability, performance, and architecture.
- **GitHub review publishing** — one real PR review per analysis run (`POST /analysis/{id}/publish`), with a native inline comment per finding that has a file and line, and a summary comment for anything else. It always posts with the neutral `COMMENT` event; it never approves or requests changes. Publishing is guarded against re-entrancy with an atomic claim on the run's status, and against staleness — if the PR has new commits since the analysis ran, publishing is refused until the PR is re-analyzed.
- **Analysis comparison** — diffing two analysis runs on the same PR to show which findings are new, resolved, or persisted between them.
- **Finding lifecycle** — findings can be marked open, resolved, or dismissed from the UI.
- **A Next.js workspace** — dashboard, repository list and detail pages, a PR review workspace with a diff viewer, findings panel, analysis history, and the comparison view above, and a billing page for buying credits. The landing page includes a WebGL visualization of the pipeline stages (built with react-three-fiber, with a CSS fallback for browsers without WebGL).
- **Credit purchases** — a real Razorpay-backed flow: `POST /billing/orders` creates a Razorpay order for one of three fixed credit packages, the frontend opens Razorpay's own Checkout widget (card details never touch Aegis), and the purchase is confirmed by whichever lands first of the browser-side `POST /billing/verify` call or Razorpay's server-to-server webhook — both are idempotent and race-safe, so a purchase is credited exactly once regardless of which path (or both) fires.

## What it deliberately does not do (yet)

- It has not been exercised against a **live** GitHub pull request end-to-end — only against a fake GitHub client in the test suite. This is the top item before calling the publish flow production-ready.
- There's no deployment; it runs locally today.
- GitHub login exists ("Sign in with GitHub", session cookie, the whole flow) and gates the one feature that costs money: starting an analysis run (`POST /pulls/{id}/analysis`) requires a logged-in user and a sufficient credit balance (402 if not, 401 if not logged in at all). Everything else — browsing repositories, PRs, past findings — is still visible to anyone, logged in or not.
- The intended monetization is credit-based, not a flat subscription: buy a package, each analysis run spends credits, no free tier at all. Both halves are real and tested — the ledger (an append-only, self-verifying log of every purchase/spend, with a charge refunded if an analysis run never actually completes) and the Razorpay billing flow itself (order creation, checkout, signature-verified confirmation) — but entirely against a fake Razorpay in the test suite. **Nothing has gone through a real Razorpay account yet** - that needs a Razorpay account and real `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET`/`RAZORPAY_WEBHOOK_SECRET` values, same as the GitHub OAuth App did for login.
- Frontend has 152 tests to the backend's 214. Every page has baseline coverage, and the components with real logic (CountUp's animation, RepositoryCard's sync action, Dropdown's open/close/outside-click/Escape handling, Shell's active-route logic) are tested directly rather than only incidentally through a page test. Still not exhaustive - mostly presentational components (Badge, Card, EmptyState, the various skeletons) have no dedicated test of their own, and the PR review workspace page's live-polling setInterval (refreshes an in-progress analysis run every 2.5s) is untested - the real backend's analysis preparation is synchronous today, so that code path is defensive for a future async queue rather than something normal operation exercises.
- It does not clone repositories or execute any code from them.

## Architecture

```mermaid
flowchart LR
    subgraph GH_GROUP["GitHub"]
        GH["GitHub REST API"]
    end

    subgraph BACKEND_GROUP["FastAPI backend"]
        SYNC["github_sync_service"]
        RULES["rule_engine<br/>always runs"]
        AI["ai_review_service<br/>runs if LLM configured"]
        PUBLISH["github_review_service"]
        DB[("PostgreSQL")]
    end

    subgraph LLM_GROUP["LLM provider"]
        LLM["OpenAI-compatible API"]
    end

    GH -- "repo / PRs / diffs" --> SYNC --> DB
    DB --> RULES --> DB
    DB --> AI
    AI -- "prompt" --> LLM
    LLM -- "findings" --> AI
    AI -- "validated findings only" --> DB
    DB --> PUBLISH -- "one review, COMMENT event" --> GH

    FRONTEND["Next.js frontend"] <--> BACKEND_GROUP
```

The backend is layered end to end: `integrations/` wraps the GitHub HTTP client and never leaks raw GitHub response shapes past it; `services/` holds business logic and raises a typed exception hierarchy (`app/services/errors.py`); `api/v1/` routers map each typed exception to a specific HTTP status; `schemas/` are Pydantic request/response contracts; `models/` are the SQLAlchemy ORM layer, versioned with Alembic. Every test replaces GitHub and the LLM provider with fakes (`tests/factories.py`) — the suite makes zero real network calls.

## Tech stack

| Layer | Stack |
|---|---|
| Backend | FastAPI 0.141, SQLAlchemy 2.0, Pydantic 2, Alembic, PostgreSQL, pytest |
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Vitest + Testing Library |
| 3D | react-three-fiber / drei / three.js (landing page pipeline visualization, with a CSS fallback) |
| AI | Any OpenAI-compatible chat-completions endpoint (configurable base URL and model) |

## Getting started

### Backend

```bash
cd backend
python -m venv .venv
.venv/Scripts/activate        # .venv/bin/activate on macOS/Linux
pip install -r requirements.txt
cp .env.example .env          # fill in DATABASE_URL / POSTGRES_*, GITHUB_TOKEN, LLM_* (all optional except the DB)
alembic upgrade head
uvicorn app.main:app --reload
```

The API comes up at `http://127.0.0.1:8000`, with interactive docs at `/docs` while `DEBUG=true`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The app comes up at `http://localhost:3000` and expects the backend at `http://localhost:8000` by default — set `NEXT_PUBLIC_API_URL` (see `frontend/src/lib/api/client.ts`) to point it elsewhere. If the backend is unreachable, most pages fall back to clearly-labeled local demo data rather than failing silently.

### Environment variables (backend)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Full Postgres DSN (takes precedence over the `POSTGRES_*` fields below) |
| `POSTGRES_HOST` / `PORT` / `DB` / `USER` / `PASSWORD` | Used to build the DSN if `DATABASE_URL` is unset |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins (defaults to `http://localhost:3000`) |
| `GITHUB_TOKEN` | Optional; required for private repos and for publishing reviews, and raises GitHub's anonymous rate limit for public repos |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | From a GitHub OAuth App (not the same thing as `GITHUB_TOKEN`) - required for "Sign in with GitHub" to work at all |
| `GITHUB_OAUTH_REDIRECT_URI` | Must exactly match the OAuth App's configured callback URL |
| `FRONTEND_URL` | Where to redirect the browser after a successful login |
| `SECRET_KEY` | Signs session tokens. The default is dev-only and insecure - must be overridden before any real deployment |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | From a Razorpay account - required for `POST /billing/orders` to do anything (returns 503 if unset) |
| `RAZORPAY_WEBHOOK_SECRET` | From the webhook configured in the Razorpay dashboard for `/billing/webhook` |
| `LLM_PROVIDER` | `openai_compatible` (default) or unset/empty to disable the AI reviewer |
| `LLM_API_KEY` / `OPENAI_API_KEY` | API key for the LLM provider (either name works) |
| `LLM_BASE_URL` | Defaults to `https://api.openai.com/v1`; point this at any OpenAI-compatible endpoint |
| `LLM_MODEL` | Defaults to `gpt-4o-mini` |

## API surface

All routes are under `/api/v1`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness check |
| GET | `/auth/github/login` | Redirect to GitHub's OAuth consent screen |
| GET | `/auth/github/callback` | OAuth callback - exchanges the code, finds/creates the user, sets the session cookie |
| GET | `/auth/me` | The logged-in user, or 401 |
| POST | `/auth/logout` | Clear the session cookie |
| GET / POST | `/repositories` | List / create repositories |
| GET / PUT / DELETE | `/repositories/{id}` | Read, update, or remove a repository |
| POST | `/repositories/{id}/sync` | Sync metadata, PRs, changed files, and diffs from GitHub |
| GET / POST | `/repositories/{id}/pulls` | List / create pull requests |
| GET | `/repositories/{id}/pulls/{number}` | Get one pull request |
| GET | `/pulls/{id}/diff` | Persisted changed files and unified patches |
| POST / GET | `/pulls/{id}/analysis` | Start (requires login + credits) / list analysis runs for a PR |
| GET | `/analysis/{id}` | Analysis run status and summary |
| GET | `/analysis/{id}/context` | The exact context an analysis run used (repo, PR, diffs) |
| GET | `/analysis/{id}/compare/{baseline_id}` | Diff two analysis runs' findings |
| POST | `/analysis/{id}/publish` | Publish findings as a real GitHub PR review |
| GET | `/pulls/{id}/findings` | List findings for a PR's latest analysis run |
| PATCH | `/findings/{id}` | Update a finding's status (open/resolved/dismissed) |
| GET / POST | `/github/repositories/{owner}/{name}` | Look up / import a repository directly from GitHub |
| POST | `/github/repositories/{owner}/{name}/pulls/{number}/import` | Import a single PR (any state) and its changed files directly from GitHub |
| GET | `/billing/packages` | List the fixed credit packages available for purchase |
| POST | `/billing/orders` | Create a Razorpay order for a package (requires login) |
| POST | `/billing/verify` | Confirm a completed checkout and credit the account (requires login) |
| GET | `/billing/transactions` | The logged-in user's own credit ledger history, newest first (requires login) |
| POST | `/billing/webhook` | Razorpay's server-to-server payment confirmation (signature-verified, no session) |

## Testing

```bash
cd backend
pytest          # 214 tests, ~2s, no real network calls
```

Every backend test that would otherwise hit GitHub or an LLM provider uses a fake client (`tests/factories.py`) instead — the suite is fully deterministic and safe to run without credentials.

```bash
cd frontend
npm test             # vitest run — 152 tests, jsdom, no real network calls
npm run type-check   # tsc --noEmit
npm run build        # production build
```

The frontend test suite (Vitest + Testing Library) currently covers the API-to-domain mapper functions, the dashboard activity cards, the diff viewer, the findings list, the analysis comparison/progress views, and the PR list item and publish-review button; page-level components (repository pages, the PR review workspace page itself) are still only exercised by type-checking and manual testing — that's the largest remaining testing gap in the project.

## Project structure

```text
backend/
  app/
    api/v1/          # FastAPI routers — one typed HTTP status per typed exception
    services/        # business logic, typed exceptions (errors.py), the rule engine and AI reviewer
    integrations/github/  # GitHub HTTP client, isolated from the rest of the app
    models/          # SQLAlchemy ORM models
    schemas/         # Pydantic request/response contracts
  migrations/        # Alembic revision history
  tests/             # 214 tests, fakes for GitHub, Razorpay, and the LLM provider

frontend/
  src/
    app/             # Next.js App Router pages
    components/      # dashboard, repositories, pull-requests, findings, analysis, 3d, ui
    lib/api/         # typed API client, mappers from API shapes to frontend domain types
    lib/data/        # mock data used only as an explicit fallback when the backend is unreachable
    types/           # shared frontend domain types
```

## License

MIT — see [LICENSE](LICENSE).
