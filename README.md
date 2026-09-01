# aegis-ai
AI-powered distributed code review platform using LLMs, multi-agent architecture, vector search and GitHub integration.

## Frontend

The Aegis frontend uses Next.js, TypeScript, Tailwind CSS, and centralized design tokens with a dark-first, high-tech AI infrastructure aesthetic.

### Frontend Stack

- Next.js
- TypeScript
- Tailwind CSS
- Centralized Aegis design tokens
- Dark-first, high-tech UI system

## Backend

The backend is a FastAPI + SQLAlchemy + PostgreSQL service under [backend/](C:/Users/Kalyan Singh/aegis-ai/backend).

### Backend architecture

- `app/models/`: SQLAlchemy ORM models (`User`, `Repository`, `PullRequest`, `ChangedFile`, `AnalysisRun`, `Finding`)
- `app/schemas/`: Pydantic request/response schemas
- `app/services/`: service layer for database operations and domain errors
- `app/api/v1/`: API routes under `/api/v1`
- `migrations/`: Alembic migration history

### Database environment variables

Set these in `backend/.env`:

- `DATABASE_URL` (preferred full connection string)
- `POSTGRES_HOST`
- `POSTGRES_PORT`
- `POSTGRES_DB`
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`

If `DATABASE_URL` is not set, the backend builds a PostgreSQL DSN from the `POSTGRES_*` values.

### Current API foundation

- `GET /api/v1/health`
- `GET /api/v1/repositories`
- `GET /api/v1/repositories/{repository_id}`
- `POST /api/v1/repositories`
- `GET /api/v1/repositories/{repository_id}/pulls`
- `GET /api/v1/repositories/{repository_id}/pulls/{number}`
- `POST /api/v1/repositories/{repository_id}/pulls`
- `POST /api/v1/repositories/{repository_id}/sync`
- `GET /api/v1/pulls/{pull_request_id}/diff`
- `POST /api/v1/pulls/{pull_request_id}/analysis`
- `GET /api/v1/analysis/{analysis_id}`
- `GET /api/v1/pulls/{pull_request_id}/findings`

### GitHub synchronization

Set `GITHUB_TOKEN` in `backend/.env` for authenticated GitHub API access (particularly for private repositories and higher rate limits). Public repositories can be synchronized without a token, subject to GitHub's anonymous rate limit.

`POST /api/v1/repositories/{repository_id}/sync` refreshes GitHub repository metadata, all pull requests, and each PR's changed-file metadata and per-file unified patches. Synchronization is idempotent: repositories are matched by GitHub identity, pull requests by repository plus PR number, and changed files by pull request plus filename.

Persisted pull request data includes GitHub number, title/body, state, author, branches, GitHub URL, change totals, and timestamps. Persisted changed-file data includes filename, rename/status information, additions/deletions, GitHub file SHA/URLs, and an optional patch. GitHub may omit patches for binary or very large files; those files remain persisted with a null patch.

### Intentional scope boundaries

- Real GitHub repository, pull request, and changed-file synchronization is implemented; it does not clone repositories.
- Real AI/LLM analysis execution is intentionally not implemented yet.
- Findings are persisted/served structures; no fake AI generation is returned by these new endpoints.
## Current Development Status

Aegis currently provides:

- Persistent repository and pull-request storage
- GitHub repository synchronization
- Persistent pull-request changed files and diffs
- Backend analysis-run preparation
- Frontend repository and pull-request workspaces
- Graceful mock fallbacks where backend functionality is not yet available

Real AI/LLM-based code analysis is not implemented yet.




## Current Data Flow

```text
GitHub Repository
       ↓
GitHub API
       ↓
Repository + Pull Requests
       ↓
Changed Files + Unified Diffs
       ↓
PostgreSQL
       ↓
Aegis Frontend
       ↓
Analysis Preparation
       ↓
Future AI Analysis
## Current API Capabilities

The backend currently supports:

- Health checks
- Repository creation and retrieval
- GitHub repository synchronization
- Pull-request retrieval and creation
- Persistent pull-request changed files and diffs
- Analysis-run creation and status retrieval
- Analysis preparation context retrieval
- Pull-request findings retrieval

The API is organized under `/api/v1` and uses typed Pydantic schemas with a service-layer architecture.
## Analysis Lifecycle

Aegis currently separates analysis preparation from AI analysis.

```text
Pull Request
     ↓
Create Analysis Run
     ↓
Queued
     ↓
Prepare Repository Context
     ↓
Collect PR + Diff + Repository Data
     ↓
Prepared
     ↓
Future AI/LLM Analysis
     ↓
Findings
## GitHub Synchronization

Repository synchronization imports data from GitHub into Aegis.

The synchronization flow is:

```text
GitHub Repository
       ↓
Repository Metadata
       ↓
Pull Requests
       ↓
Changed Files
       ↓
Unified Diffs
       ↓
PostgreSQL

## Development Roadmap

### Completed
- GitHub repository ingestion and synchronization
- Persistent pull-request and diff storage
- Deterministic analysis preparation

### Next
- Deterministic rule-based code analysis

### Planned
- AI/LLM-assisted code review
- Agent-based review workflows
- GitHub pull-request commenting and automated review

AI/LLM analysis, agents, and GitHub commenting are not implemented yet.
## Current Product Scope

Aegis currently provides the foundation for an automated code-review platform:

- GitHub repository import
- Repository metadata synchronization
- Pull-request synchronization
- Changed-file and unified-diff persistence
- Analysis preparation and lifecycle tracking
- Backend-driven repository and pull-request views

The current analysis pipeline is deterministic and preparation-focused. It does not yet use AI or LLMs to generate code-review findings.

Future milestones will add deterministic rules, AI-assisted review, agent workflows, and GitHub pull-request feedback.

## Development Principles

Aegis is being developed incrementally with a focus on a clean and extensible architecture.

- Keep GitHub integration isolated from application services.
- Persist important repository, pull-request, diff, and analysis state in PostgreSQL.
- Keep API contracts strongly typed.
- Keep frontend API access centralized through reusable client modules.
- Preserve graceful mock fallbacks during incremental development.
- Separate deterministic analysis from future AI/LLM capabilities.
- Avoid introducing AI-generated findings until the underlying analysis pipeline is reliable.
- Keep changes focused and logically separated into small commits.
## Current Architecture

Aegis follows a layered architecture:

- **Frontend** — Next.js interface for repositories, pull requests, diffs, findings, and analysis state.
- **API** — FastAPI routes exposing typed application contracts.
- **Services** — Application logic for repositories, pull requests, GitHub synchronization, analysis preparation, and findings.
- **Integrations** — GitHub API client and external-service adapters.
- **Persistence** — SQLAlchemy models with PostgreSQL and Alembic migrations.
- **Analysis** — Deterministic preparation and future rule-based analysis, with AI/LLM capabilities planned for later stages.

The layers are kept separate so GitHub ingestion, persistence, deterministic analysis, and future AI capabilities can evolve independently.
## Aegis Data Flow

The current repository review workflow follows this path:

GitHub Repository
→ Repository Synchronization
→ Pull Requests
→ Changed Files and Diffs
→ PostgreSQL
→ Analysis Preparation
→ Frontend Review Workspace

Repository and pull-request metadata are synchronized from GitHub and persisted locally. Changed files and available unified patches are stored for later analysis.

The analysis preparation stage currently builds structured context from persisted repository, pull-request, and diff data. Actual AI/LLM reasoning is intentionally deferred to a later milestone.
## Current API Scope

The Aegis backend currently exposes APIs for:

- Repository listing and retrieval
- Repository creation and GitHub synchronization
- Pull-request listing and retrieval
- Persisted pull-request diff retrieval
- Analysis-run creation and status
- Analysis preparation context
- Pull-request findings
- Backend health checks

The API is designed around typed request and response schemas, with application logic kept in the service layer.

Future API milestones will add deterministic finding generation, AI-assisted analysis, agent workflows, and GitHub pull-request feedback.