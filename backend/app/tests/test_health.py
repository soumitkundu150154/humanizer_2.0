from types import SimpleNamespace
from typing import Any

import groq
import httpx
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import app, create_app
from app.services.groq_service import GroqService, get_groq_service

client = TestClient(app)


def test_health_returns_200() -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200


def test_health_returns_application_name() -> None:
    response = client.get("/api/v1/health")
    data = response.json()
    assert data == {
        "status": "healthy",
        "application": "Humanly AI",
    }


def test_api_status_reports_missing_key() -> None:
    test_app = create_app()
    test_client = TestClient(test_app)

    response = test_client.get("/api/v1/health/api-status")
    assert response.status_code == 200
    body = response.json()
    assert body["backend_status"] == "healthy"
    assert body["api_configured"] is False
    assert body["api_connected"] is False
    assert body["error_code"] == "api_not_configured"
    assert "GROQ_API_KEY" in body["error_message"]


def test_api_status_reports_connected_when_groq_models_list_succeeds() -> None:
    test_app = create_app()

    class FakeModels:
        async def list(self, **kwargs: Any) -> SimpleNamespace:
            _ = kwargs
            return SimpleNamespace(
                data=[SimpleNamespace(id="openai/gpt-oss-120b")]
            )

    fake_client = SimpleNamespace(models=FakeModels())
    settings = Settings(GROQ_API_KEY="gsk_valid_mock_key", GROQ_MODEL="openai/gpt-oss-120b")
    service = GroqService(settings=settings, client=fake_client)
    test_app.dependency_overrides[get_settings] = lambda: settings
    test_app.dependency_overrides[get_groq_service] = lambda: service

    test_client = TestClient(test_app)
    response = test_client.get("/api/v1/health/api-status?refresh=true")

    assert response.status_code == 200
    body = response.json()
    assert body["api_configured"] is True
    assert body["api_connected"] is True
    assert body["error_code"] is None
    assert body["error_message"] is None
    assert body["model"] == "openai/gpt-oss-120b"


def test_api_status_reports_invalid_api_key_without_leaking_secret() -> None:
    test_app = create_app()
    req = httpx.Request("GET", "https://api.groq.com/openai/v1/models")

    class FakeModels:
        async def list(self, **kwargs: Any) -> Any:
            _ = kwargs
            raise groq.AuthenticationError(
                message="Invalid key gsk_secret_should_not_leak",
                response=httpx.Response(401, request=req),
                body=None,
            )

    fake_client = SimpleNamespace(models=FakeModels())
    settings = Settings(GROQ_API_KEY="gsk_secret_should_not_leak")
    service = GroqService(settings=settings, client=fake_client)
    test_app.dependency_overrides[get_settings] = lambda: settings
    test_app.dependency_overrides[get_groq_service] = lambda: service

    test_client = TestClient(test_app)
    response = test_client.get("/api/v1/health/api-status")

    assert response.status_code == 200
    body = response.json()
    assert body["api_configured"] is True
    assert body["api_connected"] is False
    assert body["error_code"] == "invalid_api_key"
    assert "gsk_secret_should_not_leak" not in response.text
    assert "401/403" in body["error_message"]


def test_api_status_reports_model_not_found_and_timeout() -> None:
    test_app = create_app()
    req = httpx.Request("GET", "https://api.groq.com/openai/v1/models")

    class MissingModelModels:
        async def list(self, **kwargs: Any) -> SimpleNamespace:
            _ = kwargs
            return SimpleNamespace(data=[SimpleNamespace(id="other-model")])

    settings = Settings(GROQ_API_KEY="gsk_valid", GROQ_MODEL="openai/gpt-oss-120b")
    test_app.dependency_overrides[get_settings] = lambda: settings
    test_app.dependency_overrides[get_groq_service] = lambda: GroqService(
        settings=settings, client=SimpleNamespace(models=MissingModelModels())
    )

    test_client = TestClient(test_app)
    r1 = test_client.get("/api/v1/health/api-status")
    assert r1.json()["api_connected"] is False
    assert r1.json()["error_code"] == "model_not_found"

    class TimeoutModels:
        async def list(self, **kwargs: Any) -> Any:
            _ = kwargs
            raise groq.APITimeoutError(request=req)

    test_app.dependency_overrides[get_groq_service] = lambda: GroqService(
        settings=settings, client=SimpleNamespace(models=TimeoutModels())
    )
    r2 = test_client.get("/api/v1/health/api-status")
    assert r2.json()["api_connected"] is False
    assert r2.json()["error_code"] == "gateway_timeout"
