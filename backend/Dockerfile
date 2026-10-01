# Production image for the Aegis AI backend. Works as-is on any host that
# runs an arbitrary container with a $PORT env var (Render, Railway, Fly.io).
FROM python:3.14-slim

WORKDIR /app

# System deps for psycopg2-binary's runtime libpq, kept minimal.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq5 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN chmod +x docker-entrypoint.sh

# Most hosts (Render, Railway) inject PORT at runtime; 8000 is the local-dev
# default from app/core/config.py if none is set.
ENV PORT=8000
EXPOSE 8000

ENTRYPOINT ["./docker-entrypoint.sh"]
