from fastapi import APIRouter

from app.core.config import settings

router = APIRouter()


@router.get("/")
def info():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }