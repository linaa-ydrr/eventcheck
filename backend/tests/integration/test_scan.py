import re


def scan(client, event, token, headers):
    return client.post(f"/events/{event['id']}/scans", json={"token": token}, headers=headers)


def test_first_scan_accepts_then_second_is_refused(
    client, make_event, organizer, participant, book
):
    event = make_event()
    ticket = book(event, participant).json()

    first = scan(client, event, ticket["qr_token"], organizer)
    assert first.status_code == 200
    assert first.json()["status"] == "UTILISE"

    second = scan(client, event, ticket["qr_token"], organizer)
    assert second.status_code == 409
    error = second.json()["error"]
    assert error["code"] == "DEJA_SCANNE"
    assert re.fullmatch(r"Déjà scanné à \d{2}:\d{2}", error["message"])
    assert error["details"]["used_at"] == first.json()["used_at"].replace("Z", "+00:00")

    seen = client.get(f"/tickets/{ticket['public_id']}", headers=participant).json()
    assert seen["status"] == "UTILISE"


def test_tampered_token_is_refused_and_ticket_stays_valid(
    client, make_event, organizer, participant, book
):
    event = make_event()
    ticket = book(event, participant).json()
    token = ticket["qr_token"]
    tampered = token[:-2] + ("A" if token[-2] != "A" else "B") + token[-1]
    response = scan(client, event, tampered, organizer)
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "BILLET_INVALIDE"
    seen = client.get(f"/tickets/{ticket['public_id']}", headers=participant).json()
    assert seen["status"] == "VALIDE"


def test_ticket_of_another_event_is_refused(client, make_event, organizer, participant, book):
    token = book(make_event(), participant).json()["qr_token"]
    response = scan(client, make_event(title="Autre événement"), token, organizer)
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "MAUVAIS_EVENEMENT"


def test_only_the_owner_can_scan(client, make_event, participant, register, book):
    event = make_event()
    token = book(event, participant).json()["qr_token"]
    assert scan(client, event, token, register("ORGANISATEUR")).status_code == 403
    assert scan(client, event, token, participant).status_code == 403
    assert client.post(f"/events/{event['id']}/scans", json={"token": token}).status_code == 401
