from fastapi import APIRouter

from app.api.routes import health, humanize

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(humanize.router)
