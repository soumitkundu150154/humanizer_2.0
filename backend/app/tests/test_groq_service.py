import json
from types import SimpleNamespace
from typing import Any

import httpx
import groq
import pytest

from app.core.config import Settings
from app.core.exceptions import (
    AIConfigurationError,
    AIServiceNotConfiguredError,
    BadGatewayError,
    GatewayTimeoutError,
    InternalServerError,
    RateLimitExceededError,
    ServiceUnavailableError,
)
from app.services.groq_service import GroqService, supports_strict_json_schema


def _dummy_httpx_request() -> httpx.Request:
    return httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")


def _dummy_httpx_response(status_code: int) -> httpx.Response:
    return httpx.Response(status_code=status_code, request=_dummy_httpx_request())


def _build_mock_completion(
    content: str,
    *,
    model: str = "openai/gpt-oss-120b",
    prompt_tokens: int = 42,
    completion_tokens: int = 18,
    total_tokens: int = 60,
) -> SimpleNamespace:
    return SimpleNamespace(
        model=model,
        choices=[
            SimpleNamespace(
                message=SimpleNamespace(
                    content=content,
                    reasoning="internal reasoning trace that must never be exposed",
                )
            )
        ],
        usage=SimpleNamespace(
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=total_tokens,
        ),
    )


@pytest.mark.anyio
async def test_groq_service_requires_api_key() -> None:
    settings = Settings(GROQ_API_KEY="", GROQ_MODEL="openai/gpt-oss-120b")
    service = GroqService(settings=settings)

    with pytest.raises(AIServiceNotConfiguredError):
        await service.generate_structured_completion(
            messages=[{"role": "user", "content": "test"}],
            json_schema={"type": "object"},
        )


@pytest.mark.anyio
async def test_groq_service_captures_usage_and_strict_schema(
    caplog: pytest.LogCaptureFixture,
) -> None:
    captured_kwargs: list[dict[str, Any]] = []

    class FakeCompletions:
        async def create(self, **kwargs: Any) -> SimpleNamespace:
            captured_kwargs.append(kwargs)
            return _build_mock_completion(
                json.dumps(
                    {
                        "rewritten_text": "Clearer rewritten sentence.",
                        "changes_summary": ["Improved clarity"],
                    }
                )
            )

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions()))
    settings = Settings(
        GROQ_API_KEY="gsk_fake_test_key_never_logged",
        GROQ_MODEL="openai/gpt-oss-120b",
        GROQ_TIMEOUT_SECONDS=60,
    )
    service = GroqService(settings=settings, client=fake_client)

    with caplog.at_level("INFO", logger="humanly_ai.groq"):
        result = await service.generate_structured_completion(
            messages=[{"role": "user", "content": "Sensitive user text"}],
            json_schema={
                "type": "object",
                "properties": {"rewritten_text": {"type": "string"}},
                "required": ["rewritten_text"],
                "additionalProperties": False,
            },
        )

    assert len(captured_kwargs) == 1
    assert captured_kwargs[0]["model"] == "openai/gpt-oss-120b"
    assert captured_kwargs[0]["response_format"]["type"] == "json_schema"
    assert captured_kwargs[0]["response_format"]["json_schema"]["strict"] is True

    assert result.model == "openai/gpt-oss-120b"
    assert result.prompt_tokens == 42
    assert result.completion_tokens == 18
    assert result.total_tokens == 60
    assert result.latency_ms >= 0
    assert "reasoning" not in result.content

    log_output = caplog.text
    assert "prompt_tokens=42" in log_output
    assert "completion_tokens=18" in log_output
    assert "total_tokens=60" in log_output
    assert "gsk_fake_test_key_never_logged" not in log_output
    assert "Sensitive user text" not in log_output


def test_strict_json_schema_detection() -> None:
    assert supports_strict_json_schema("openai/gpt-oss-120b") is True
    assert supports_strict_json_schema("llama-3.3-70b-versatile") is False


@pytest.mark.anyio
async def test_groq_service_maps_authentication_error_safely() -> None:
    class FakeCompletions:
        async def create(self, **kwargs: Any) -> Any:
            raise groq.AuthenticationError(
                message="Invalid API Key gsk_secret_value",
                response=_dummy_httpx_response(401),
                body={"error": {"message": "Invalid API Key"}},
            )

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions()))
    settings = Settings(GROQ_API_KEY="gsk_secret_value")
    service = GroqService(settings=settings, client=fake_client)

    with pytest.raises(AIConfigurationError) as exc_info:
        await service.generate_structured_completion(
            messages=[{"role": "user", "content": "hi"}],
            json_schema={"type": "object"},
        )

    assert exc_info.value.status_code == 503
    assert "gsk_secret_value" not in exc_info.value.message


@pytest.mark.anyio
async def test_groq_service_does_not_retry_rate_limit_error() -> None:
    calls = 0

    class FakeCompletions:
        async def create(self, **kwargs: Any) -> Any:
            nonlocal calls
            calls += 1
            raise groq.RateLimitError(
                message="Rate limit reached",
                response=_dummy_httpx_response(429),
                body=None,
            )

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions()))
    settings = Settings(GROQ_API_KEY="gsk_test", GROQ_MAX_RETRIES=2)
    service = GroqService(
        settings=settings, client=fake_client, retry_backoff_seconds=0.0
    )

    with pytest.raises(RateLimitExceededError):
        await service.generate_structured_completion(
            messages=[{"role": "user", "content": "hi"}],
            json_schema={"type": "object"},
        )

    assert calls == 1


@pytest.mark.anyio
async def test_groq_service_retries_transient_server_error_and_succeeds() -> None:
    calls = 0

    class FakeCompletions:
        async def create(self, **kwargs: Any) -> SimpleNamespace:
            nonlocal calls
            calls += 1
            if calls == 1:
                raise groq.InternalServerError(
                    message="Transient 500",
                    response=_dummy_httpx_response(500),
                    body=None,
                )
            return _build_mock_completion('{"rewritten_text":"Recovered","changes_summary":[]}')

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions()))
    settings = Settings(GROQ_API_KEY="gsk_test", GROQ_MAX_RETRIES=2)
    service = GroqService(
        settings=settings, client=fake_client, retry_backoff_seconds=0.0
    )

    result = await service.generate_structured_completion(
        messages=[{"role": "user", "content": "hi"}],
        json_schema={"type": "object"},
    )
    assert calls == 2
    assert "Recovered" in result.content


@pytest.mark.anyio
async def test_groq_service_bounded_retries_exhausted_raises_503() -> None:
    calls = 0

    class FakeCompletions:
        async def create(self, **kwargs: Any) -> Any:
            nonlocal calls
            calls += 1
            raise groq.APIConnectionError(request=_dummy_httpx_request())

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions()))
    settings = Settings(GROQ_API_KEY="gsk_test", GROQ_MAX_RETRIES=2)
    service = GroqService(
        settings=settings, client=fake_client, retry_backoff_seconds=0.0
    )

    with pytest.raises(ServiceUnavailableError):
        await service.generate_structured_completion(
            messages=[{"role": "user", "content": "hi"}],
            json_schema={"type": "object"},
        )

    assert calls == 3


@pytest.mark.anyio
async def test_groq_service_timeout_raises_504() -> None:
    class FakeCompletions:
        async def create(self, **kwargs: Any) -> Any:
            raise groq.APITimeoutError(request=_dummy_httpx_request())

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions()))
    settings = Settings(GROQ_API_KEY="gsk_test", GROQ_MAX_RETRIES=2)
    service = GroqService(
        settings=settings, client=fake_client, retry_backoff_seconds=0.0
    )

    with pytest.raises(GatewayTimeoutError):
        await service.generate_structured_completion(
            messages=[{"role": "user", "content": "hi"}],
            json_schema={"type": "object"},
        )


@pytest.mark.anyio
async def test_groq_service_empty_output_raises_502() -> None:
    class FakeCompletions:
        async def create(self, **kwargs: Any) -> SimpleNamespace:
            return _build_mock_completion("   ")

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions()))
    settings = Settings(GROQ_API_KEY="gsk_test")
    service = GroqService(settings=settings, client=fake_client)

    with pytest.raises(BadGatewayError):
        await service.generate_structured_completion(
            messages=[{"role": "user", "content": "hi"}],
            json_schema={"type": "object"},
        )


@pytest.mark.anyio
async def test_groq_service_unexpected_exception_raises_500() -> None:
    class FakeCompletions:
        async def create(self, **kwargs: Any) -> Any:
            raise ValueError("unexpected provider internal crash")

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions()))
    settings = Settings(GROQ_API_KEY="gsk_test")
    service = GroqService(settings=settings, client=fake_client)

    with pytest.raises(InternalServerError) as exc_info:
        await service.generate_structured_completion(
            messages=[{"role": "user", "content": "hi"}],
            json_schema={"type": "object"},
        )

    assert "unexpected provider internal crash" not in exc_info.value.message
