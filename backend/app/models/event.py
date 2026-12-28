from __future__ import annotations

from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, UtcDateTime
from app.models.enums import EventType

if TYPE_CHECKING:
    from app.models.ticket_category import TicketCategory
    from app.models.user import User


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (CheckConstraint("end_at > start_at", name="ck_events_dates"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    organizer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(140))
    description: Mapped[str] = mapped_column(Text)
    event_type: Mapped[EventType] = mapped_column(
        Enum(EventType, name="event_type", native_enum=False, create_constraint=True, length=20)
    )
    start_at: Mapped[datetime] = mapped_column(UtcDateTime, index=True)
    end_at: Mapped[datetime] = mapped_column(UtcDateTime)
    venue: Mapped[str] = mapped_column(String(160))
    city: Mapped[str] = mapped_column(String(80))
    is_outdoor: Mapped[bool] = mapped_column(default=False)
    latitude: Mapped[float | None]
    longitude: Mapped[float | None]
    staff_code: Mapped[str | None] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=lambda: datetime.now(UTC))

    organizer: Mapped[User] = relationship(back_populates="events")
    categories: Mapped[list[TicketCategory]] = relationship(
        back_populates="event", cascade="all, delete-orphan", order_by="TicketCategory.id"
    )

    def is_owned_by(self, user: User) -> bool:
        return self.organizer_id == user.id

    @property
    def organizer_name(self) -> str:
        return self.organizer.full_name
