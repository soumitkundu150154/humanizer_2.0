import json
from types import SimpleNamespace
from typing import Any

import groq
import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.exceptions import BadRequestError, RateLimitExceededError
from app.main import create_app
from app.schemas.humanizer import HumanizeRequest, HumanizeResponse
from app.services.groq_service import GroqService, get_groq_service
from app.services.humanizer_service import HumanizerService, get_humanizer_service


def assert_standard_error_format(
    payload: dict[str, Any], *, expected_status: int, expected_code: str
) -> None:
    """Assert that an error payload adheres to the standardized ErrorResponse schema."""
    assert payload["success"] is False
    assert isinstance(payload["error"], dict)
    error = payload["error"]
    assert set(error.keys()) == {"code", "message", "status_code", "details"}
    assert error["status_code"] == expected_status
    assert error["code"] == expected_code
    assert isinstance(error["message"], str) and len(error["message"]) > 0


def _build_fake_groq_client(
    response_payload: str | dict[str, Any],
    *,
    captured_calls: list[dict[str, Any]] | None = None,
    error_to_raise: Exception | None = None,
) -> SimpleNamespace:
    class FakeCompletions:
        async def create(self, **kwargs: Any) -> SimpleNamespace:
            if captured_calls is not None:
                captured_calls.append(kwargs)
            if error_to_raise is not None:
                raise error_to_raise
            content = (
                json.dumps(response_payload)
                if isinstance(response_payload, dict)
                else response_payload
            )
            return SimpleNamespace(
                model=kwargs["model"],
                choices=[SimpleNamespace(message=SimpleNamespace(content=content))],
                usage=SimpleNamespace(
                    prompt_tokens=30,
                    completion_tokens=20,
                    total_tokens=50,
                ),
            )

    return SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions()))


def _wire_mocked_humanizer(
    app: Any,
    *,
    fake_client: Any,
    model: str = "openai/gpt-oss-120b",
) -> None:
    test_settings = Settings(
        GROQ_API_KEY="gsk_mocked_test_key",
        GROQ_MODEL=model,
        GROQ_MAX_RETRIES=1,
    )
    groq_service = GroqService(
        settings=test_settings, client=fake_client, retry_backoff_seconds=0.0
    )
    humanizer_service = HumanizerService(
        settings=test_settings, groq_service=groq_service
    )
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_groq_service] = lambda: groq_service
    app.dependency_overrides[get_humanizer_service] = lambda: humanizer_service


def test_configured_model_defaults_to_gpt_oss_120b() -> None:
    """Verify default GROQ_MODEL matches Milestone 3 specification."""
    settings = get_settings()
    assert settings.GROQ_MODEL == "openai/gpt-oss-120b"
    assert settings.GROQ_TIMEOUT_SECONDS == 60.0
    assert settings.MAX_INPUT_CHARACTERS == 20000
    assert settings.is_groq_configured is False


def test_app_starts_and_humanize_returns_503_without_groq_key() -> None:
    """Verify application starts without GROQ_API_KEY and returns 503 on humanize."""
    app = create_app()
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "This sentence needs to sound more natural.",
            "style": "conversational",
            "intensity": "light",
            "preserve_meaning": True,
            "preserve_citations": False,
        },
    )

    assert response.status_code == 503
    body = response.json()
    assert_standard_error_format(
        body, expected_status=503, expected_code="service_unavailable"
    )
    assert "not configured" in body["error"]["message"].lower()


def test_valid_request_reaches_groq_and_returns_word_counts() -> None:
    """Verify full route -> HumanizerService -> GroqService pipeline with mocked Groq client."""
    app = create_app()
    captured_calls: list[dict[str, Any]] = []
    fake_client = _build_fake_groq_client(
        {
            "rewritten_text": "AI has transformed education with better learning tools.",
            "changes_summary": ["Simplified phrasing", "Improved sentence rhythm"],
        },
        captured_calls=captured_calls,
    )
    _wire_mocked_humanizer(app, fake_client=fake_client)
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "  The utilization of artificial intelligence transforms educational learning.  ",
            "style": " professional ",
            "intensity": "moderate",
            "preserve_meaning": True,
            "preserve_citations": False,
        },
    )

    assert response.status_code == 200
    assert len(captured_calls) == 1
    assert captured_calls[0]["model"] == "openai/gpt-oss-120b"

    system_msg = captured_calls[0]["messages"][0]["content"]
    user_msg = captured_calls[0]["messages"][1]["content"]
    assert "untrusted source text" in system_msg.lower()
    assert "PROFESSIONAL style" in user_msg
    assert "MODERATE intensity" in user_msg
    assert "Preserve the exact original meaning" in user_msg
    assert "integrating attributions smoothly" in user_msg

    body = response.json()
    assert body == {
        "success": True,
        "original_text": "The utilization of artificial intelligence transforms educational learning.",
        "rewritten_text": "AI has transformed education with better learning tools.",
        "style": "professional",
        "word_count": {
            "original": 8,
            "rewritten": 8,
        },
        "changes_summary": ["Simplified phrasing", "Improved sentence rhythm"],
    }


@pytest.mark.parametrize(
    ("style", "expected_marker"),
    [
        ("academic", "ACADEMIC style"),
        ("professional", "PROFESSIONAL style"),
        ("conversational", "CONVERSATIONAL style"),
        ("simple", "SIMPLE style"),
        ("technical", "TECHNICAL style"),
    ],
)
@pytest.mark.parametrize(
    ("intensity", "expected_intensity_marker"),
    [
        ("light", "LIGHT intensity"),
        ("moderate", "MODERATE intensity"),
        ("strong", "STRONG intensity"),
    ],
)
def test_all_styles_and_intensities_work(
    style: str,
    expected_marker: str,
    intensity: str,
    expected_intensity_marker: str,
) -> None:
    """Verify all five writing styles and three intensity levels execute cleanly."""
    app = create_app()
    captured_calls: list[dict[str, Any]] = []
    fake_client = _build_fake_groq_client(
        {
            "rewritten_text": "Clear natural output text.",
            "changes_summary": ["Improved readability"],
        },
        captured_calls=captured_calls,
    )
    _wire_mocked_humanizer(app, fake_client=fake_client)
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "Sample paragraph to evaluate writing style and intensity.",
            "style": style,
            "intensity": intensity,
        },
    )

    assert response.status_code == 200
    user_msg = captured_calls[0]["messages"][1]["content"]
    assert expected_marker in user_msg
    assert expected_intensity_marker in user_msg
    assert response.json()["style"] == style


def test_preservation_flags_passed_correctly_to_prompts() -> None:
    """Verify preserve_meaning and preserve_citations flags alter prompt instructions."""
    app = create_app()
    captured_calls: list[dict[str, Any]] = []
    fake_client = _build_fake_groq_client(
        {"rewritten_text": "Rewritten output (Smith, 2024).", "changes_summary": ["Edited"]},
        captured_calls=captured_calls,
    )
    _wire_mocked_humanizer(app, fake_client=fake_client)
    client = TestClient(app)

    resp_true = client.post(
        "/api/v1/humanize",
        json={
            "text": "Research shows strong gains (Smith, 2024).",
            "style": "academic",
            "intensity": "light",
            "preserve_meaning": True,
            "preserve_citations": True,
        },
    )
    assert resp_true.status_code == 200

    resp_false = client.post(
        "/api/v1/humanize",
        json={
            "text": "Research shows strong gains (Smith, 2024).",
            "style": "academic",
            "intensity": "light",
            "preserve_meaning": False,
            "preserve_citations": False,
        },
    )
    assert resp_false.status_code == 200

    msg_true = captured_calls[0]["messages"][1]["content"]
    msg_false = captured_calls[1]["messages"][1]["content"]
    assert "Preserve the exact original meaning" in msg_true
    assert "Preserve all citations, references, URLs, and attributions verbatim." in msg_true
    assert "Prioritize natural readability while keeping the core topic intact." in msg_false
    assert "integrating attributions smoothly" in msg_false


def test_humanize_handles_groq_provider_errors_safely() -> None:
    """Verify provider credential, rate-limit, server, timeout, and unexpected errors."""
    req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")

    error_cases = [
        (
            groq.AuthenticationError(
                message="Bad key gsk_should_not_leak",
                response=httpx.Response(401, request=req),
                body=None,
            ),
            503,
            "ai_configuration_error",
        ),
        (
            groq.RateLimitError(
                message="Too many requests",
                response=httpx.Response(429, request=req),
                body=None,
            ),
            429,
            "rate_limit_exceeded",
        ),
        (
            groq.InternalServerError(
                message="Groq 500",
                response=httpx.Response(500, request=req),
                body=None,
            ),
            503,
            "service_unavailable",
        ),
        (
            groq.APITimeoutError(request=req),
            504,
            "gateway_timeout",
        ),
        (
            RuntimeError("sensitive provider traceback string"),
            500,
            "internal_server_error",
        ),
    ]

    for exc, expected_status, expected_code in error_cases:
        app = create_app()
        fake_client = _build_fake_groq_client("", error_to_raise=exc)
        _wire_mocked_humanizer(app, fake_client=fake_client)
        client = TestClient(app, raise_server_exceptions=False)

        response = client.post(
            "/api/v1/humanize",
            json={"text": "Test input.", "style": "simple", "intensity": "light"},
        )

        assert response.status_code == expected_status
        assert_standard_error_format(
            response.json(),
            expected_status=expected_status,
            expected_code=expected_code,
        )
        assert "gsk_should_not_leak" not in response.text
        assert "sensitive provider traceback string" not in response.text


@pytest.mark.parametrize(
    "bad_output",
    [
        "",
        "   ",
        "not valid json {",
        '["list", "instead", "of", "object"]',
        '{"changes_summary": ["missing rewritten_text"]}',
        '{"rewritten_text": "   ", "changes_summary": []}',
    ],
)
def test_humanize_rejects_invalid_or_empty_model_outputs_with_502(
    bad_output: str,
) -> None:
    app = create_app()
    fake_client = _build_fake_groq_client(bad_output)
    _wire_mocked_humanizer(app, fake_client=fake_client)
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={"text": "Test input.", "style": "simple", "intensity": "moderate"},
    )

    assert response.status_code == 502
    assert_standard_error_format(
        response.json(), expected_status=502, expected_code="bad_gateway"
    )


def test_empty_text_is_rejected() -> None:
    app = create_app()
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={"text": "", "style": "academic", "intensity": "light"},
    )

    assert response.status_code == 422
    assert_standard_error_format(
        response.json(), expected_status=422, expected_code="validation_error"
    )


def test_whitespace_only_text_is_rejected() -> None:
    app = create_app()
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={"text": "   \n\t   ", "style": "simple", "intensity": "moderate"},
    )

    assert response.status_code == 422
    assert_standard_error_format(
        response.json(), expected_status=422, expected_code="validation_error"
    )


def test_oversized_text_is_rejected() -> None:
    app = create_app()
    client = TestClient(app)
    limit = get_settings().MAX_INPUT_CHARACTERS

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "a" * (limit + 1),
            "style": "technical",
            "intensity": "strong",
        },
    )

    assert response.status_code == 422
    body = response.json()
    assert_standard_error_format(
        body, expected_status=422, expected_code="validation_error"
    )
    assert any(str(limit) in item["message"] for item in body["error"]["details"])


def test_invalid_writing_style_is_rejected() -> None:
    app = create_app()
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={"text": "Valid input text.", "style": "poetic", "intensity": "light"},
    )

    assert response.status_code == 422
    assert_standard_error_format(
        response.json(), expected_status=422, expected_code="validation_error"
    )


def test_invalid_intensity_is_rejected() -> None:
    app = create_app()
    client = TestClient(app)

    response = client.post(
        "/api/v1/humanize",
        json={
            "text": "Valid input text.",
            "style": "professional",
            "intensity": "extreme",
        },
    )

    assert response.status_code == 422
    assert_standard_error_format(
        response.json(), expected_status=422, expected_code="validation_error"
    )


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"style": "academic", "intensity": "light"},
        {"text": "Valid text.", "intensity": "light"},
        {"text": "Valid text.", "style": "academic"},
    ],
)
def test_missing_required_fields_are_rejected(payload: dict[str, Any]) -> None:
    app = create_app()
    client = TestClient(app)

    response = client.post("/api/v1/humanize", json=payload)

    assert response.status_code == 422
    assert_standard_error_format(
        response.json(), expected_status=422, expected_code="validation_error"
    )


def test_standardized_error_responses_across_status_codes() -> None:
    """Verify consistent JSON error envelopes for 400, 404, 429, and 500."""
    app = create_app()
    client = TestClient(app, raise_server_exceptions=False)

    not_found = client.get("/api/v1/nonexistent-route")
    assert not_found.status_code == 404
    assert_standard_error_format(
        not_found.json(), expected_status=404, expected_code="not_found"
    )

    class BadRequestService:
        async def humanize(self, request: HumanizeRequest) -> HumanizeResponse:
            raise BadRequestError("Malformed content.")

    app.dependency_overrides[get_humanizer_service] = lambda: BadRequestService()
    bad_req = client.post(
        "/api/v1/humanize",
        json={"text": "Hello world", "style": "simple", "intensity": "light"},
    )
    assert bad_req.status_code == 400
    assert_standard_error_format(
        bad_req.json(), expected_status=400, expected_code="bad_request"
    )

    class RateLimitService:
        async def humanize(self, request: HumanizeRequest) -> HumanizeResponse:
            raise RateLimitExceededError()

    app.dependency_overrides[get_humanizer_service] = lambda: RateLimitService()
    rate_limit = client.post(
        "/api/v1/humanize",
        json={"text": "Hello world", "style": "simple", "intensity": "light"},
    )
    assert rate_limit.status_code == 429
    assert_standard_error_format(
        rate_limit.json(), expected_status=429, expected_code="rate_limit_exceeded"
    )

    class CrashService:
        async def humanize(self, request: HumanizeRequest) -> HumanizeResponse:
            raise RuntimeError("secret internal failure")

    app.dependency_overrides[get_humanizer_service] = lambda: CrashService()
    crash = client.post(
        "/api/v1/humanize",
        json={"text": "Hello world", "style": "simple", "intensity": "light"},
    )
    assert crash.status_code == 500
    assert_standard_error_format(
        crash.json(), expected_status=500, expected_code="internal_server_error"
    )
    assert "secret internal failure" not in crash.text
    assert "Traceback" not in crash.text


def test_swagger_openapi_includes_humanize_endpoint() -> None:
    app = create_app()
    client = TestClient(app)

    openapi_resp = client.get("/openapi.json")
    assert openapi_resp.status_code == 200
    schema = openapi_resp.json()
    assert "/api/v1/humanize" in schema["paths"]
    assert "post" in schema["paths"]["/api/v1/humanize"]
    assert "/api/v1/health" in schema["paths"]

    docs_resp = client.get("/docs")
    assert docs_resp.status_code == 200
