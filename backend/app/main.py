from fastapi import FastAPI

from app.api.router import api_router
from app.core.config import settings
from app.core.logging import logger, setup_logging

setup_logging()

logger.info("Starting Aegis AI Backend")

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-powered distributed code review platform",
)

app.include_router(api_router, prefix="/api/v1")