from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.domain import rules
from app.domain.errors import ConflictError, InvalidRequestError
from app.domain.ticket_token import InvalidTicketTokenError, verify_ticket
from app.models import Ticket, TicketStatus, User
from app.repositories.tickets import TicketRepository
from app.services.event_service import EventService


class ScanService:
    def __init__(self, db: Session, ticket_secret: str):
        self.db = db
        self.ticket_secret = ticket_secret
        self.events = EventService(db)
        self.tickets = TicketRepository(db)

    def scan(self, event_id: int, token: str, organizer: User) -> Ticket:
        self.events.get_owned(event_id, organizer)
        try:
            claims = verify_ticket(token, self.ticket_secret)
        except InvalidTicketTokenError as error:
            raise self._invalid() from error
        if claims.event_id != event_id:
            raise ConflictError(
                "Ce billet est valable pour un autre événement.", "MAUVAIS_EVENEMENT"
            )
        ticket = self.tickets.get_by_public_id(claims.ticket_id)
        if ticket is None:
            raise self._invalid()
        if not rules.can_transition(ticket.status, TicketStatus.UTILISE):
            raise self._already_used(ticket)

        # Le statut a pu changer depuis la lecture : seul l'UPDATE conditionnel fait foi.
        accepted = self.tickets.mark_used(ticket.id, datetime.now(UTC))
        self.db.commit()
        ticket = self.tickets.get_by_public_id(claims.ticket_id)
        if not accepted:
            raise self._already_used(ticket)
        return ticket

    @staticmethod
    def _invalid() -> InvalidRequestError:
        return InvalidRequestError("Billet invalide ou falsifié.", "BILLET_INVALIDE")

    @staticmethod
    def _already_used(ticket: Ticket) -> ConflictError:
        return ConflictError(
            rules.already_scanned_message(ticket.used_at),
            "DEJA_SCANNE",
            {
                "used_at": ticket.used_at.isoformat(),
                "holder_name": ticket.user.full_name,
                "category": ticket.category.name.value,
            },
        )
