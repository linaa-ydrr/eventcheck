"""Requêtes réellement simultanées sur PostgreSQL : chaque thread a sa propre transaction."""

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest

from app.models import Ticket, TicketCategory

pytestmark = pytest.mark.postgres
THREADS = 8


def run_together(action, arguments) -> list[int]:
    barrier = Barrier(len(arguments))

    def task(argument):
        barrier.wait()
        return action(argument).status_code

    with ThreadPoolExecutor(len(arguments)) as pool:
        return sorted(pool.map(task, arguments))


def test_last_seat_is_sold_only_once(make_event, register, book, db):
    event = make_event(categories=[{"name": "STANDARD", "quota": 1}])
    users = [register() for _ in range(THREADS)]
    statuses = run_together(lambda user: book(event, user), users)
    assert statuses == [201] + [409] * (THREADS - 1)
    assert db.query(Ticket).count() == 1
    assert db.get(TicketCategory, event["categories"][0]["id"]).booked_count == 1


def test_same_user_clicking_many_times_gets_one_ticket(make_event, participant, book, db):
    event = make_event(categories=[{"name": "STANDARD", "quota": 50}])
    statuses = run_together(lambda user: book(event, user), [participant] * THREADS)
    assert statuses == [201] + [409] * (THREADS - 1)
    assert db.query(Ticket).count() == 1
    # Les places prises par les tentatives refusées ont bien été rendues.
    assert db.get(TicketCategory, event["categories"][0]["id"]).booked_count == 1


def test_simultaneous_scans_accept_only_one(client, make_event, organizer, participant, book):
    event = make_event()
    token = book(event, participant).json()["qr_token"]
    statuses = run_together(
        lambda headers: client.post(
            f"/events/{event['id']}/scans", json={"token": token}, headers=headers
        ),
        [organizer] * THREADS,
    )
    assert statuses == [200] + [409] * (THREADS - 1)
