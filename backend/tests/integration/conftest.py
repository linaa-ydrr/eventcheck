from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta
from itertools import count
from pathlib import Path

import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from alembic import command
from app.core.database import Base, SessionLocal, engine
from app.main import app
from app.services.weather_service import weather_cache

BACKEND = Path(__file__).resolve().parents[2]
PASSWORD = "Motdepasse1"


def pytest_collection_modifyitems(items: list[pytest.Item]) -> None:
    if engine.dialect.name == "postgresql":
        return
    skip = pytest.mark.skip(reason="exige PostgreSQL : définir TEST_DATABASE_URL")
    for item in items:
        if "postgres" in item.keywords:
            item.add_marker(skip)


@pytest.fixture(scope="session", autouse=True)
def schema() -> Iterator[None]:
    """Construit le schéma avec les vraies migrations Alembic, puis vérifie le retour arrière."""
    config = Config(BACKEND / "alembic.ini")
    command.upgrade(config, "head")
    yield
    command.downgrade(config, "base")


@pytest.fixture(autouse=True)
def clean_database(schema: None) -> Iterator[None]:
    weather_cache.clear()
    yield
    with engine.begin() as connection:
        for table in reversed(Base.metadata.sorted_tables):
            connection.execute(table.delete())


@pytest.fixture
def db() -> Iterator[Session]:
    with SessionLocal() as session:
        yield session


@pytest.fixture
def client() -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def register(client: TestClient) -> Callable[..., dict[str, str]]:
    """Crée un compte par l'API et renvoie l'en-tête d'authentification."""
    numbers = count(1)

    def _register(role: str = "PARTICIPANT", **extra) -> dict[str, str]:
        number = next(numbers)
        body = {
            "email": f"user{number}@example.com",
            "full_name": f"Utilisateur {number}",
            "password": PASSWORD,
            "role": role,
            **extra,
        }
        response = client.post("/auth/register", json=body)
        assert response.status_code == 201, response.text
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    return _register


@pytest.fixture
def organizer(register) -> dict[str, str]:
    return register("ORGANISATEUR")


@pytest.fixture
def participant(register) -> dict[str, str]:
    return register("PARTICIPANT")


def event_body(**changes) -> dict:
    start_at = datetime.now(UTC) + timedelta(days=3)
    return {
        "title": "Conférence de test",
        "description": "Une description suffisamment longue.",
        "event_type": "CONFERENCE",
        "start_at": start_at.isoformat(),
        "end_at": (start_at + timedelta(hours=2)).isoformat(),
        "venue": "Amphi A",
        "city": "Alger",
        "categories": [{"name": "STANDARD", "quota": 2}],
        **changes,
    }


@pytest.fixture
def make_event(client: TestClient, organizer) -> Callable[..., dict]:
    def _make_event(headers: dict | None = None, **changes) -> dict:
        response = client.post("/events", json=event_body(**changes), headers=headers or organizer)
        assert response.status_code == 201, response.text
        return response.json()

    return _make_event


@pytest.fixture
def book(client: TestClient) -> Callable:
    def _book(event: dict, headers: dict, category: str = "STANDARD", **extra):
        category_id = next(c["id"] for c in event["categories"] if c["name"] == category)
        return client.post(
            f"/events/{event['id']}/tickets",
            json={"category_id": category_id, **extra},
            headers=headers,
        )

    return _book
