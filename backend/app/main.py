import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers

OPENAPI_TAGS = [
    {
        "name": "Health",
        "description": "Service availability and diagnostic checks.",
    },
    {
        "name": "Humanizer",
        "description": "AI text humanization and rewriting endpoints.",
    },
    {
        "name": "Meaning Matcher",
        "description": "Semantic meaning and length comparison between two paragraphs.",
    },
    {
        "name": "Shortener",
        "description": "AI text shortening paired with optional Meaning Matcher verification.",
    },
]


def _configure_logging() -> None:
    """Configure application logging once if not already configured."""
    app_logger = logging.getLogger("humanly_ai")
    app_logger.setLevel(logging.INFO)
    root_logger = logging.getLogger()
    if not root_logger.handlers and not app_logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(
            logging.Formatter("%(asctime)s %(levelname)s [%(name)s] %(message)s")
        )
        app_logger.addHandler(handler)


def create_app() -> FastAPI:
    """Create and configure the Humanly AI FastAPI application."""
    _configure_logging()
    settings = get_settings()

    application = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "Humanly AI backend API — Write naturally. Sound like yourself."
        ),
        openapi_tags=OPENAPI_TAGS,
        docs_url="/docs",
        redoc_url="/redoc",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)
    application.include_router(api_router, prefix=settings.API_PREFIX)

    return application


app = create_app()
