from sqlalchemy import func, select

from app.models import Event, Ticket, TicketCategory, TicketStatus
from seed import DEMO_PASSWORD, EVENTS, seed


def test_seed_is_coherent_and_idempotent(client, db):
    assert seed(db) is True
    assert seed(db) is False
    assert seed(db, reset=True) is True
    assert db.scalar(select(func.count()).select_from(Event)) == len(EVENTS)
    for category in db.scalars(select(TicketCategory)):
        tickets = select(func.count()).select_from(Ticket).where(Ticket.category_id == category.id)
        assert category.booked_count == db.scalar(tickets)
    assert {ticket.status for ticket in db.scalars(select(Ticket))} == set(TicketStatus)
    for email in ("organisateur@example.com", "participant@example.com"):
        login = client.post("/auth/login", json={"email": email, "password": DEMO_PASSWORD})
        assert login.status_code == 200
