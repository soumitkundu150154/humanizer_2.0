import json
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app
from app.services.groq_service import GroqService, get_groq_service
from app.services.humanizer_service import HumanizerService, get_humanizer_service
from app.services.meaning_matcher_service import (
    MeaningMatcherService,
    get_meaning_matcher_service,
)


def _wire_mocked_services(
    app: Any, responses: list[str | dict[str, Any]]
) -> list[dict[str, Any]]:
    captured_calls: list[dict[str, Any]] = []
    queue = list(responses)

    class SequencedCompletions:
        async def create(self, **kwargs: Any) -> SimpleNamespace:
            captured_calls.append(kwargs)
            item = queue.pop(0)
            content = json.dumps(item) if isinstance(item, dict) else item
            return SimpleNamespace(
                model=kwargs["model"],
                choices=[SimpleNamespace(message=SimpleNamespace(content=content))],
                usage=SimpleNamespace(
                    prompt_tokens=20, completion_tokens=15, total_tokens=35
                ),
            )

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=SequencedCompletions()))
    settings = Settings(
        GROQ_API_KEY="gsk_mocked_matcher_key",
        GROQ_MODEL="openai/gpt-oss-120b",
        GROQ_MAX_RETRIES=0,
    )
    groq_service = GroqService(
        settings=settings, client=fake_client, retry_backoff_seconds=0.0
    )
    matcher_service = MeaningMatcherService(
        settings=settings, groq_service=groq_service
    )
    humanizer_service = HumanizerService(
        settings=settings,
        groq_service=groq_service,
        meaning_matcher_service=matcher_service,
    )

    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_groq_service] = lambda: groq_service
    app.dependency_overrides[get_meaning_matcher_service] = lambda: matcher_service
    app.dependency_overrides[get_humanizer_service] = lambda: humanizer_service
    return captured_calls


def test_meaning_match_requires_groq_key_for_distinct_paragraphs() -> None:
    app = create_app()
    client = TestClient(app)

    response = client.post(
        "/api/v1/meaning-match",
        json={
            "text_a": "Regular communication helps distributed teams succeed.",
            "text_b": "Clear communication helps remote teams win.",
        },
    )

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "service_unavailable"


def test_meaning_match_identical_paragraphs_short_circuits_cleanly() -> None:
    app = create_app()
    client = TestClient(app)

    text = "Teamwork drives reliable delivery."
    response = client.post(
        "/api/v1/meaning-match",
        json={"text_a": text, "text_b": text},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["is_same_meaning"] is True
    assert body["is_shorter"] is False
    assert body["meaning_similarity_score"] == 100
    assert body["word_delta"] == 0
    assert body["length_change_percent"] == 0.0
    assert body["key_differences"] == []


def test_meaning_match_detects_same_meaning_shorter_rewording() -> None:
    app = create_app()
    captured = _wire_mocked_services(
        app,
        [
            {
                "is_same_meaning": True,
                "meaning_similarity_score": 94,
                "verdict_summary": (
                    "Paragraph B conveys the same core message as Paragraph A "
                    "in a shorter, more direct form."
                ),
                "shared_core_points": [
                    "Teams need regular communication",
                    "Sharing updates improves productivity",
                ],
                "key_differences": [],
            }
        ],
    )
    client = TestClient(app)

    text_a = (
        "In order to achieve significant improvements in productivity in 2024, "
        "all team members must communicate regularly and share updates."
    )
    text_b = "In 2024, regular communication and shared updates boost team productivity."

    response = client.post(
        "/api/v1/meaning-match",
        json={"text_a": text_a, "text_b": text_b, "preserve_citations": True},
    )

    assert response.status_code == 200
    assert len(captured) == 1
    body = response.json()
    assert body["verdict"] == "same_meaning_shorter"
    assert body["is_same_meaning"] is True
    assert body["is_shorter"] is True
    assert body["meaning_similarity_score"] == 94
    assert body["word_count_a"] == 19
    assert body["word_count_b"] == 10
    assert body["word_delta"] == -9
    assert body["length_change_percent"] < 0
    assert body["preservation_report"]["meaning_preservation"]["status"] == "passed"


def test_meaning_match_detects_different_meaning_and_numeric_mismatch() -> None:
    app = create_app()
    _wire_mocked_services(
        app,
        [
            {
                "is_same_meaning": False,
                "meaning_similarity_score": 28,
                "verdict_summary": "Paragraph B reverses the trend and changes the reported percentage.",
                "shared_core_points": ["Discusses quarterly revenue"],
                "key_differences": [
                    "Growth reversed to decline",
                    "Percentage changed from 25% to 10%",
                ],
            }
        ],
    )
    client = TestClient(app)

    response = client.post(
        "/api/v1/meaning-match",
        json={
            "text_a": "Revenue grew by 25% in 2024 (Smith, 2024).",
            "text_b": "Revenue declined by 10% in 2024.",
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["verdict"] == "different_meaning"
    assert body["is_same_meaning"] is False
    assert body["preservation_report"]["meaning_preservation"]["status"] == "review"
    assert len(body["preservation_report"]["meaning_preservation"]["warnings"]) >= 1


@pytest.mark.parametrize(
    "payload",
    [
        {"text_a": "", "text_b": "Valid second text."},
        {"text_a": "Valid first text.", "text_b": "   \n  "},
        {},
    ],
)
def test_meaning_match_rejects_empty_or_missing_paragraphs(
    payload: dict[str, Any],
) -> None:
    app = create_app()
    client = TestClient(app)

    response = client.post("/api/v1/meaning-match", json=payload)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_meaning_match_rejects_invalid_model_json_with_502() -> None:
    app = create_app()
    _wire_mocked_services(app, ["not-valid-json"])
    client = TestClient(app)

    response = client.post(
        "/api/v1/meaning-match",
        json={"text_a": "Paragraph one.", "text_b": "Paragraph two."},
    )

    assert response.status_code == 502
    assert response.json()["error"]["code"] == "bad_gateway"


def test_shorten_with_compare_meaning_runs_both_stages() -> None:
    app = create_app()
    captured = _wire_mocked_services(
        app,
        [
            {
                "rewritten_text": "Project leads should share brief weekly updates to keep teams aligned.",
                "changes_summary": [
                    "Removed wordy introductory clause",
                    "Condensed verb phrases",
                ],
            },
            {
                "is_same_meaning": True,
                "meaning_similarity_score": 95,
                "verdict_summary": "The shortened version preserves the exact core recommendation.",
                "shared_core_points": [
                    "Project leads share weekly updates",
                    "Purpose is team alignment",
                ],
                "key_differences": [],
            },
        ],
    )
    client = TestClient(app)

    response = client.post(
        "/api/v1/shorten",
        json={
            "text": (
                "In order to ensure that all cross-functional teams remain aligned "
                "throughout the quarterly cycle, it is very important that project "
                "leads share brief weekly updates."
            ),
            "style": "professional",
            "shorten_level": "moderate",
            "preserve_meaning": True,
            "preserve_citations": True,
            "compare_meaning": True,
        },
    )

    assert response.status_code == 200
    assert len(captured) == 2
    body = response.json()
    assert body["success"] is True
    assert body["shorten_level"] == "moderate"
    assert body["word_count"]["rewritten"] < body["word_count"]["original"]
    assert body["length_change_percent"] < 0
    assert body["meaning_match"]["verdict"] == "same_meaning_shorter"
    assert body["meaning_match"]["is_same_meaning"] is True
    assert body["meaning_match"]["is_shorter"] is True


def test_shorten_without_compare_meaning_runs_single_call() -> None:
    app = create_app()
    captured = _wire_mocked_services(
        app,
        [
            {
                "rewritten_text": "Weekly updates keep teams aligned.",
                "changes_summary": ["Distilled to essential message"],
            }
        ],
    )
    client = TestClient(app)

    response = client.post(
        "/api/v1/shorten",
        json={
            "text": "Sharing weekly status updates helps keep every team aligned on goals.",
            "style": "simple",
            "shorten_level": "concise",
            "compare_meaning": False,
        },
    )

    assert response.status_code == 200
    assert len(captured) == 1
    body = response.json()
    assert body["shorten_level"] == "concise"
    assert "meaning_match" not in body


def test_openapi_exposes_meaning_match_and_shorten_routes() -> None:
    app = create_app()
    client = TestClient(app)
    paths = client.get("/openapi.json").json()["paths"]
    assert "/api/v1/meaning-match" in paths
    assert "/api/v1/shorten" in paths
