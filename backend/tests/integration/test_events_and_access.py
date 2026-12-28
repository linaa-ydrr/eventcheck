from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy.exc import OperationalError

from app.api.deps import get_event_service, get_weather_service
from app.main import app
from app.schemas.event import WeatherOut, WeatherStatus
from tests.integration.conftest import PASSWORD, event_body


def test_register_login_and_profile(client):
    body = {
        "email": "Yasmine@Example.com",
        "full_name": "Yasmine",
        "password": PASSWORD,
        "role": "PARTICIPANT",
    }
    created = client.post("/auth/register", json=body)
    assert created.status_code == 201
    assert "password" not in created.text
    assert client.post("/auth/register", json=body).status_code == 409
    login = {"email": "yasmine@example.com", "password": PASSWORD}
    token = client.post("/auth/login", json=login).json()["access_token"]
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.json()["email"] == "yasmine@example.com"
    assert client.post("/auth/login", json={**login, "password": "faux"}).status_code == 401


def test_validation_error_never_echoes_the_password(client):
    body = {"email": "x", "full_name": "A", "password": "secret", "role": "ADMIN"}
    response = client.post("/auth/register", json=body)
    assert response.status_code == 422
    assert set(response.json()["error"]["details"]["fields"]) == {
        "email",
        "full_name",
        "password",
        "role",
    }
    assert '"secret"' not in response.text


@pytest.mark.parametrize("path", ["/auth/me", "/tickets", "/organizer/events"])
def test_protected_routes_need_a_valid_token(client, path):
    assert client.get(path).status_code == 401
    assert client.get(path, headers={"Authorization": "Bearer faux"}).status_code == 401


def test_participant_cannot_use_organizer_routes(client, participant):
    assert client.post("/events", json=event_body(), headers=participant).status_code == 403
    assert client.get("/organizer/events", headers=participant).status_code == 403


def test_organizer_cannot_touch_the_event_of_another(client, make_event, register):
    event = make_event()
    other = register("ORGANISATEUR")
    url = f"/events/{event['id']}"
    assert client.patch(url, json={"title": "Piraté !"}, headers=other).status_code == 403
    assert client.delete(url, headers=other).status_code == 403
    assert client.get(f"{url}/participants", headers=other).status_code == 403
    assert client.get(f"/organizer{url}", headers=other).status_code == 403


def test_participant_cannot_read_the_ticket_of_another(client, make_event, register, book):
    ticket = book(make_event(), register()).json()
    response = client.get(f"/tickets/{ticket['public_id']}", headers=register())
    assert response.status_code == 404


def test_owner_sees_participants_and_staff_code_stays_private(
    client, make_event, organizer, participant, book
):
    event = make_event(
        categories=[{"name": "STANDARD", "quota": 2}, {"name": "STAFF", "quota": 1}],
        staff_code="EQUIPE-1",
    )
    book(event, participant)
    people = client.get(f"/events/{event['id']}/participants", headers=organizer).json()
    assert len(people) == 1
    assert people[0]["status"] == "VALIDE"
    assert "EQUIPE-1" not in client.get(f"/events/{event['id']}").text
    assert "EQUIPE-1" not in client.get("/events").text


def test_update_event_and_its_quotas(client, make_event, organizer, register, book):
    event = make_event()
    book(event, register())
    book(event, register())
    url = f"/events/{event['id']}"

    too_low = {"categories": [{"name": "STANDARD", "quota": 1}]}
    assert client.patch(url, json=too_low, headers=organizer).status_code == 409
    removed = {"categories": [{"name": "ETUDIANT", "quota": 9}]}
    assert client.patch(url, json=removed, headers=organizer).status_code == 409

    changes = {
        "title": "Nouveau titre",
        "categories": [{"name": "STANDARD", "quota": 3}, {"name": "ETUDIANT", "quota": 9}],
    }
    updated = client.patch(url, json=changes, headers=organizer)
    assert updated.status_code == 200
    assert updated.json()["title"] == "Nouveau titre"
    assert [c["quota"] for c in updated.json()["categories"]] == [3, 9]

    only_standard = {"categories": [{"name": "STANDARD", "quota": 3}]}
    updated = client.patch(url, json=only_standard, headers=organizer)
    assert [c["name"] for c in updated.json()["categories"]] == ["STANDARD"]


def test_delete_event_only_without_tickets(client, make_event, organizer, participant, book):
    empty, booked = make_event(), make_event()
    book(booked, participant)
    assert client.delete(f"/events/{booked['id']}", headers=organizer).status_code == 409
    assert client.delete(f"/events/{empty['id']}", headers=organizer).status_code == 204
    assert client.get(f"/events/{empty['id']}").status_code == 404


def test_invalid_events_are_refused(client, organizer):
    past = datetime.now(UTC) - timedelta(days=1)
    for changes in (
        {"start_at": past.isoformat()},
        {"is_outdoor": True},
        {"categories": [{"name": "STAFF", "quota": 1}]},
    ):
        response = client.post("/events", json=event_body(**changes), headers=organizer)
        assert response.status_code == 400, response.text
    zero_quota = event_body(categories=[{"name": "STANDARD", "quota": 0}])
    assert client.post("/events", json=zero_quota, headers=organizer).status_code == 422


def test_public_list_filters_and_pagination(client, make_event):
    make_event(title="Hackathon IA", event_type="HACKATHON")
    make_event(title="Sortie 100% nature", is_outdoor=True, latitude=36.7, longitude=3.0)
    assert client.get("/events").json()["total"] == 2
    assert client.get("/events", params={"q": "hackathon"}).json()["total"] == 1
    assert client.get("/events", params={"q": "%"}).json()["total"] == 1
    assert client.get("/events", params={"is_outdoor": True}).json()["total"] == 1
    page = client.get("/events", params={"page_size": 1, "page": 2}).json()
    assert len(page["items"]) == 1


def test_event_page_works_when_weather_is_down(client, make_event):
    class BrokenWeather:
        def for_event(self, _event):
            return WeatherOut(status=WeatherStatus.UNAVAILABLE)

    event = make_event(is_outdoor=True, latitude=36.7, longitude=3.0)
    app.dependency_overrides[get_weather_service] = BrokenWeather
    try:
        weather = client.get(f"/events/{event['id']}/weather")
    finally:
        app.dependency_overrides.clear()
    assert weather.status_code == 200
    assert weather.json()["status"] == "UNAVAILABLE"
    assert client.get(f"/events/{event['id']}").status_code == 200


@pytest.mark.parametrize(
    ("error", "status"),
    [(OperationalError("select 1", {}, Exception("coupure")), 503), (RuntimeError("bug"), 500)],
)
def test_server_errors_are_clean_json_readable_by_the_browser(client, error, status):
    class BrokenEvents:
        def get(self, _event_id):
            raise error

    origin = "https://eventcheck.example.com"
    app.dependency_overrides[get_event_service] = BrokenEvents
    try:
        response = client.get("/events/1", headers={"Origin": origin})
    finally:
        app.dependency_overrides.clear()
    assert response.status_code == status
    assert response.json()["error"]["message"]
    assert response.headers["access-control-allow-origin"] == origin


def test_cors_refuses_unknown_origins(client):
    response = client.get("/health", headers={"Origin": "https://pirate.example.org"})
    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers
