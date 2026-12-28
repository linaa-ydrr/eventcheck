from collections.abc import Sequence
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models import Event, EventType, Ticket, TicketCategory, TicketStatus

# Charge organisateur et catégories avec l'événement : aucune requête N+1 à l'affichage.
_WITH_DETAILS = (joinedload(Event.organizer), selectinload(Event.categories))


class EventRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, event_id: int) -> Event | None:
        return self.db.scalar(select(Event).where(Event.id == event_id).options(*_WITH_DETAILS))

    def search_upcoming(
        self,
        *,
        now: datetime,
        text: str | None,
        event_type: EventType | None,
        is_outdoor: bool | None,
        offset: int,
        limit: int,
    ) -> tuple[Sequence[Event], int]:
        filters = [Event.end_at >= now]
        if text:
            filters.append(
                Event.title.icontains(text, autoescape=True)
                | Event.city.icontains(text, autoescape=True)
            )
        if event_type:
            filters.append(Event.event_type == event_type)
        if is_outdoor is not None:
            filters.append(Event.is_outdoor.is_(is_outdoor))
        total = self.db.scalar(select(func.count()).select_from(Event).where(*filters)) or 0
        events = self.db.scalars(
            select(Event)
            .where(*filters)
            .options(*_WITH_DETAILS)
            .order_by(Event.start_at, Event.id)
            .offset(offset)
            .limit(limit)
        ).all()
        return events, total

    def list_by_organizer(self, organizer_id: int) -> Sequence[Event]:
        return self.db.scalars(
            select(Event)
            .where(Event.organizer_id == organizer_id)
            .options(*_WITH_DETAILS)
            .order_by(Event.start_at.desc())
        ).all()

    def count_used_tickets(self, event_ids: Sequence[int]) -> dict[int, int]:
        """Une seule requête groupée pour tous les événements du tableau de bord."""
        if not event_ids:
            return {}
        rows = self.db.execute(
            select(Ticket.event_id, func.count())
            .where(Ticket.event_id.in_(event_ids), Ticket.status == TicketStatus.UTILISE)
            .group_by(Ticket.event_id)
        )
        return dict(rows.all())

    def lock_categories(self, event_id: int) -> Sequence[TicketCategory]:
        """SELECT ... FOR UPDATE : bloque les réservations pendant un changement de quota."""
        return self.db.scalars(
            select(TicketCategory)
            .where(TicketCategory.event_id == event_id)
            .order_by(TicketCategory.id)
            .with_for_update()
            .execution_options(populate_existing=True)
        ).all()

    def add(self, event: Event) -> Event:
        self.db.add(event)
        self.db.flush()
        return event

    def delete(self, event: Event) -> None:
        self.db.delete(event)
        self.db.flush()
