# Aegis Backend Development

The Aegis backend uses FastAPI, SQLAlchemy, PostgreSQL, Pydantic, and Alembic.

## Structure

- pp/api/ — API routes
- pp/models/ — SQLAlchemy persistence models
- pp/schemas/ — Pydantic request/response schemas
- pp/services/ — application and domain services
- pp/integrations/ — external integrations such as GitHub
- pp/db/ — database session and configuration
- migrations/ — Alembic migrations

The backend currently provides repository, pull-request, analysis, finding, and health APIs.

Real AI/LLM analysis is not implemented yet.
