from collections.abc import Sequence
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.domain import rules
from app.domain.errors import ConflictError, NotFoundError
from app.domain.ticket_token import TicketClaims, sign_ticket
from app.models import Ticket, User
from app.repositories.events import EventRepository
from app.repositories.tickets import TicketRepository
from app.schemas.ticket import BookingRequest

ALREADY_BOOKED = ("Vous avez déjà un billet pour cet événement.", "DEJA_RESERVE")


class BookingService:
    def __init__(self, db: Session, ticket_secret: str):
        self.db = db
        self.ticket_secret = ticket_secret
        self.events = EventRepository(db)
        self.tickets = TicketRepository(db)

    def book(self, event_id: int, data: BookingRequest, user: User) -> Ticket:
        """Réserve une place : tout réussit dans une seule transaction, ou rien n'est écrit."""
        event = self.events.get(event_id)
        if event is None:
            raise NotFoundError("Cet événement n'existe pas.")
        category = next((c for c in event.categories if c.id == data.category_id), None)
        if category is None:
            raise NotFoundError("Cette catégorie de billets n'existe pas pour cet événement.")

        rules.ensure_booking_open(event.start_at, datetime.now(UTC))
        if self.tickets.exists_for(user.id, event_id):
            raise ConflictError(*ALREADY_BOOKED)
        rules.ensure_category_allowed(
            category.name,
            student_card_number=user.student_card_number,
            given_staff_code=data.staff_code,
            expected_staff_code=event.staff_code,
        )

        if not self.tickets.take_seat(category.id):
            self.db.rollback()
            raise ConflictError("Cette catégorie est complète.", "COMPLET")
        try:
            ticket = self.tickets.add(
                Ticket(user_id=user.id, event_id=event_id, category_id=category.id)
            )
            self.db.commit()
        except IntegrityError as error:
            # Deux requêtes simultanées du même utilisateur : UNIQUE(user_id, event_id) refuse
            # la seconde, et le rollback rend la place prise juste avant.
            self.db.rollback()
            raise ConflictError(*ALREADY_BOOKED) from error
        return self.tickets.get_by_public_id(ticket.public_id)

    def list_mine(self, user: User) -> Sequence[Ticket]:
        return self.tickets.list_by_user(user.id)

    def get_mine(self, public_id: UUID, user: User) -> Ticket:
        ticket = self.tickets.get_by_public_id(public_id)
        # Même réponse que « inexistant » : on ne révèle pas les billets des autres.
        if ticket is None or ticket.user_id != user.id:
            raise NotFoundError("Ce billet n'existe pas.")
        return ticket

    def sign(self, ticket: Ticket) -> str:
        return sign_ticket(TicketClaims(ticket.public_id, ticket.event_id), self.ticket_secret)
