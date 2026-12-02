r"""Manual live integration smoke-test script for Groq humanization.

Run explicitly from backend/ when GROQ_API_KEY is configured in .env or environment:
    .\.venv\Scripts\python.exe scripts\live_groq_smoke_test.py
    .\.venv\Scripts\python.exe scripts\live_groq_smoke_test.py --full
"""

import asyncio
import json
from pathlib import Path
import sys

# Ensure backend/ is on sys.path when executed directly.
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.schemas.humanizer import HumanizeIntensity, HumanizeRequest, WritingStyle
from app.services.groq_service import GroqService
from app.services.humanizer_service import HumanizerService


async def main() -> int:
    get_settings.cache_clear()
    settings = get_settings()

    if not settings.is_groq_configured:
        print(
            "ERROR: GROQ_API_KEY is not configured. Set it in backend/.env before running this script.",
            file=sys.stderr,
        )
        return 1

    full_mode = "--full" in sys.argv[1:]

    sample_request = HumanizeRequest(
        text=(
            "The utilization of artificial intelligence has significantly transformed "
            "the educational sector by providing students with innovative opportunities "
            "for learning and knowledge acquisition in 2024 (Smith, 2024)."
        ),
        style=WritingStyle.ACADEMIC,
        intensity=HumanizeIntensity.MODERATE,
        preserve_meaning=True,
        preserve_citations=True,
        include_analysis=full_mode,
        include_alternatives=full_mode,
        alternative_count=2 if full_mode else 1,
    )

    groq_service = GroqService(settings=settings)
    humanizer_service = HumanizerService(settings=settings, groq_service=groq_service)

    result = await humanizer_service.humanize(sample_request)
    print(json.dumps(result.model_dump(mode="json", exclude_none=True), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
