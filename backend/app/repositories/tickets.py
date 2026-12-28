from collections.abc import Sequence
from datetime import datetime
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.models import Ticket, TicketCategory, TicketStatus

_WITH_DETAILS = (
    joinedload(Ticket.event),
    joinedload(Ticket.category),
    joinedload(Ticket.user),
)


class TicketRepository:
    def __init__(self, db: Session):
        self.db = db

    def exists_for(self, user_id: int, event_id: int) -> bool:
        statement = select(Ticket.id).where(Ticket.user_id == user_id, Ticket.event_id == event_id)
        return self.db.scalar(statement) is not None

    def take_seat(self, category_id: int) -> bool:
        """Réserve une place de façon atomique. Renvoie False si la catégorie est complète.

        La condition et l'incrément forment un seul UPDATE : PostgreSQL verrouille la ligne,
        et une transaction concurrente réévalue la condition après avoir attendu.
        """
        result = self.db.execute(
            update(TicketCategory)
            .where(
                TicketCategory.id == category_id,
                TicketCategory.booked_count < TicketCategory.quota,
            )
            .values(booked_count=TicketCategory.booked_count + 1)
            .execution_options(synchronize_session=False)
        )
        return result.rowcount == 1

    def add(self, ticket: Ticket) -> Ticket:
        self.db.add(ticket)
        self.db.flush()
        return ticket

    def get_by_public_id(self, public_id: UUID) -> Ticket | None:
        return self.db.scalar(
            select(Ticket)
            .where(Ticket.public_id == public_id)
            .options(*_WITH_DETAILS)
            .execution_options(populate_existing=True)
        )

    def list_by_user(self, user_id: int) -> Sequence[Ticket]:
        return self.db.scalars(
            select(Ticket)
            .where(Ticket.user_id == user_id)
            .options(*_WITH_DETAILS)
            .order_by(Ticket.booked_at.desc())
        ).all()

    def list_by_event(self, event_id: int) -> Sequence[Ticket]:
        return self.db.scalars(
            select(Ticket)
            .where(Ticket.event_id == event_id)
            .options(joinedload(Ticket.user), joinedload(Ticket.category))
            .order_by(Ticket.booked_at.desc())
        ).all()

    def mark_used(self, ticket_id: int, used_at: datetime) -> bool:
        """VALIDE -> UTILISE en un seul UPDATE conditionnel : un seul scan peut réussir."""
        result = self.db.execute(
            update(Ticket)
            .where(Ticket.id == ticket_id, Ticket.status == TicketStatus.VALIDE)
            .values(status=TicketStatus.UTILISE, used_at=used_at)
            .execution_options(synchronize_session=False)
        )
        return result.rowcount == 1
