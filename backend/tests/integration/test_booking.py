from datetime import UTC, datetime, timedelta

from app.models import Event, TicketCategory


def booked_count(db, event: dict) -> int:
    return db.get(TicketCategory, event["categories"][0]["id"]).booked_count


def test_booking_returns_a_signed_ticket(client, make_event, participant, book, db):
    event = make_event()
    response = book(event, participant)
    assert response.status_code == 201
    ticket = response.json()
    assert ticket["status"] == "VALIDE"
    assert ticket["qr_token"].startswith("EC1.")
    assert booked_count(db, event) == 1
    assert [t["public_id"] for t in client.get("/tickets", headers=participant).json()] == [
        ticket["public_id"]
    ]


def test_quota_is_never_exceeded(make_event, register, book, db):
    event = make_event(categories=[{"name": "STANDARD", "quota": 1}])
    assert book(event, register()).status_code == 201
    response = book(event, register())
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "COMPLET"
    assert booked_count(db, event) == 1


def test_one_ticket_per_event_even_in_another_category(make_event, register, book, db):
    event = make_event(
        categories=[{"name": "STANDARD", "quota": 5}, {"name": "ETUDIANT", "quota": 5}]
    )
    user = register(student_card_number="202431045678")
    assert book(event, user).status_code == 201
    response = book(event, user, "ETUDIANT")
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "DEJA_RESERVE"
    assert booked_count(db, event) == 1


def test_student_and_staff_rules(client, make_event, register, book):
    event = make_event(
        categories=[{"name": "ETUDIANT", "quota": 5}, {"name": "STAFF", "quota": 5}],
        staff_code="EQUIPE-1",
    )
    user = register()
    assert book(event, user, "ETUDIANT").json()["error"]["code"] == "CARTE_ETUDIANT_REQUISE"
    assert book(event, user, "STAFF", staff_code="faux").status_code == 403
    client.patch("/auth/me", json={"student_card_number": "202431045678"}, headers=user)
    assert book(event, user, "ETUDIANT").status_code == 201
    assert book(event, register(), "STAFF", staff_code="EQUIPE-1").status_code == 201


def test_booking_is_closed_once_event_has_started(make_event, participant, book, db):
    event = make_event()
    db.get(Event, event["id"]).start_at = datetime.now(UTC) - timedelta(minutes=1)
    db.commit()
    response = book(event, participant)
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "RESERVATION_FERMEE"


def test_unknown_event_or_category_is_404(client, make_event, participant):
    event = make_event()
    body = {"category_id": 999999}
    assert client.post("/events/999999/tickets", json=body, headers=participant).status_code == 404
    url = f"/events/{event['id']}/tickets"
    assert client.post(url, json=body, headers=participant).status_code == 404
