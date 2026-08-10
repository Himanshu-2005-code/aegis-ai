from fastapi import APIRouter

from app.api.v1.github import router as github_router
from app.api.v1.health import router as health_router
from app.api.v1.info import router as info_router
from app.api.v1.repositories import router as repositories_router

api_router = APIRouter()

api_router.include_router(info_router)
api_router.include_router(health_router)
api_router.include_router(repositories_router)
api_router.include_router(github_router)