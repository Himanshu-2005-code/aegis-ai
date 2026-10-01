#!/bin/sh
# Applies pending migrations, then starts the API. Run on every container
# start (not just the first) - alembic upgrade is a no-op when already at
# head, so this is safe to repeat on every deploy/restart.
set -e

echo "Running database migrations..."
alembic upgrade head

echo "Starting Aegis AI backend on port ${PORT:-8000}..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
