from fastapi.testclient import TestClient

from app.main import app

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
