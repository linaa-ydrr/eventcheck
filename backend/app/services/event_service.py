from collections.abc import Sequence
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.domain import rules
from app.domain.errors import ConflictError, ForbiddenError, InvalidRequestError, NotFoundError
from app.models import CategoryName, Event, EventType, Ticket, TicketCategory, User
from app.repositories.events import EventRepository
from app.repositories.tickets import TicketRepository
from app.schemas.event import CategoryIn, EventCreate, EventUpdate


class EventService:
    def __init__(self, db: Session):
        self.db = db
        self.events = EventRepository(db)
        self.tickets = TicketRepository(db)

    def search(
        self,
        *,
        text: str | None,
        event_type: EventType | None,
        is_outdoor: bool | None,
        page: int,
        page_size: int,
    ) -> tuple[Sequence[Event], int]:
        return self.events.search_upcoming(
            now=datetime.now(UTC),
            text=text.strip() if text else None,
            event_type=event_type,
            is_outdoor=is_outdoor,
            offset=(page - 1) * page_size,
            limit=page_size,
        )

    def get(self, event_id: int) -> Event:
        event = self.events.get(event_id)
        if event is None:
            raise NotFoundError("Cet événement n'existe pas.")
        return event

    def get_owned(self, event_id: int, organizer: User) -> Event:
        """Contrôle de propriété utilisé par toutes les actions de l'organisateur."""
        event = self.get(event_id)
        if not event.is_owned_by(organizer):
            raise ForbiddenError("Cet événement appartient à un autre organisateur.")
        return event

    def list_owned(self, organizer: User) -> list[tuple[Event, int]]:
        events = self.events.list_by_organizer(organizer.id)
        used = self.events.count_used_tickets([event.id for event in events])
        return [(event, used.get(event.id, 0)) for event in events]

    def count_used(self, event: Event) -> int:
        return self.events.count_used_tickets([event.id]).get(event.id, 0)

    def list_participants(self, event_id: int, organizer: User) -> Sequence[Ticket]:
        self.get_owned(event_id, organizer)
        return self.tickets.list_by_event(event_id)

    def create(self, data: EventCreate, organizer: User) -> Event:
        self._ensure_consistent(data, [category.name for category in data.categories])
        if data.start_at <= datetime.now(UTC):
            raise InvalidRequestError("L'événement doit commencer dans le futur.")
        event = Event(**data.model_dump(exclude={"categories"}), organizer=organizer)
        event.categories = [TicketCategory(name=c.name, quota=c.quota) for c in data.categories]
        self.events.add(event)
        self.db.commit()
        return event

    def update(self, event_id: int, data: EventUpdate, organizer: User) -> Event:
        event = self.get_owned(event_id, organizer)
        for field in data.model_fields_set - {"categories"}:
            setattr(event, field, getattr(data, field))
        with self.db.no_autoflush:
            if data.categories is not None:
                self._replace_categories(event, data.categories)
            self._ensure_consistent(event, [category.name for category in event.categories])
        self.db.commit()
        return event

    def delete(self, event_id: int, organizer: User) -> None:
        event = self.get_owned(event_id, organizer)
        locked = self.events.lock_categories(event_id)
        if any(category.booked_count > 0 for category in locked):
            raise ConflictError(
                "Des billets sont déjà réservés : cet événement ne peut plus être supprimé.",
                "EVENEMENT_AVEC_BILLETS",
            )
        self.events.delete(event)
        self.db.commit()

    @staticmethod
    def _ensure_consistent(data: EventCreate | Event, names: list[CategoryName]) -> None:
        rules.ensure_event_is_consistent(
            start_at=data.start_at,
            end_at=data.end_at,
            is_outdoor=data.is_outdoor,
            latitude=data.latitude,
            longitude=data.longitude,
            category_names=names,
            staff_code=data.staff_code,
        )

    def _replace_categories(self, event: Event, wanted: list[CategoryIn]) -> None:
        names = [category.name for category in wanted]
        if len(names) != len(set(names)):
            raise InvalidRequestError("Chaque catégorie ne peut apparaître qu'une seule fois.")
        current = {category.name: category for category in self.events.lock_categories(event.id)}
        for name, category in current.items():
            if name not in names:
                rules.ensure_quota_change_allowed(name, 0, category.booked_count)
                event.categories.remove(category)
        for item in wanted:
            category = current.get(item.name)
            if category is None:
                event.categories.append(TicketCategory(name=item.name, quota=item.quota))
            else:
                rules.ensure_quota_change_allowed(item.name, item.quota, category.booked_count)
                category.quota = item.quota
