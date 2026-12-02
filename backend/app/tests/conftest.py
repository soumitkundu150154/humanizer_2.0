from collections.abc import Iterator

import pytest

from app.core.config import get_settings
from app.services.groq_service import get_groq_service


@pytest.fixture(autouse=True)
def isolate_environment(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """Ensure unit tests never depend on a local .env GROQ_API_KEY or cached singletons."""
    monkeypatch.setenv("GROQ_API_KEY", "")
    monkeypatch.setenv("GROQ_MODEL", "openai/gpt-oss-120b")
    get_settings.cache_clear()
    get_groq_service.cache_clear()
    yield
    get_settings.cache_clear()
    get_groq_service.cache_clear()
