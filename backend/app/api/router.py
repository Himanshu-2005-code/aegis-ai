from fastapi import APIRouter

from app.api.v1.analysis import router as analysis_router
from app.api.v1.auth import router as auth_router
from app.api.v1.billing import router as billing_router
from app.api.v1.findings import router as findings_router
from app.api.v1.github import router as github_router
from app.api.v1.health import router as health_router
from app.api.v1.info import router as info_router
from app.api.v1.pull_requests import diff_router, router as pull_requests_router
from app.api.v1.repositories import router as repositories_router

api_router = APIRouter()

api_router.include_router(info_router)
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(billing_router)
api_router.include_router(repositories_router)
api_router.include_router(pull_requests_router)
api_router.include_router(diff_router)
api_router.include_router(analysis_router)
api_router.include_router(findings_router)
api_router.include_router(github_router)
