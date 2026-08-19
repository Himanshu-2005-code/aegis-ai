# Aegis API Overview

Current API namespace: /api/v1

## Health

- GET /health

## Repositories

- GET /repositories
- GET /repositories/{repository_id}
- POST /repositories

## Pull Requests

- GET /repositories/{repository_id}/pulls
- GET /repositories/{repository_id}/pulls/{number}
- POST /repositories/{repository_id}/pulls

## Analysis

- POST /pulls/{pull_request_id}/analysis
- GET /analysis/{analysis_id}

## Findings

- GET /pulls/{pull_request_id}/findings

GitHub synchronization and persisted diff endpoints are planned for the next backend milestone.
