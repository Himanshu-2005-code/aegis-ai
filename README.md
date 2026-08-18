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

- `app/models/`: SQLAlchemy ORM models (`User`, `Repository`, `PullRequest`, `AnalysisRun`, `Finding`)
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
- `POST /api/v1/pulls/{pull_request_id}/analysis`
- `GET /api/v1/analysis/{analysis_id}`
- `GET /api/v1/pulls/{pull_request_id}/findings`

### Intentional scope boundaries

- GitHub import endpoints exist, but this milestone focuses on persistence foundation.
- Real AI/LLM analysis execution is intentionally not implemented yet.
- Findings are persisted/served structures; no fake AI generation is returned by these new endpoints.
