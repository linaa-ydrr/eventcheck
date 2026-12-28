from __future__ import annotations

from datetime import UTC, datetime
from typing import TYPE_CHECKING
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    Enum,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, UtcDateTime
from app.models.enums import TicketStatus

if TYPE_CHECKING:
    from app.models.event import Event
    from app.models.ticket_category import TicketCategory
    from app.models.user import User


class Ticket(Base):
    __tablename__ = "tickets"
    __table_args__ = (
        UniqueConstraint("user_id", "event_id", name="uq_tickets_user_event"),
        # Garantit que la catégorie du billet appartient bien à son événement.
        ForeignKeyConstraint(
            ["category_id", "event_id"],
            ["ticket_categories.id", "ticket_categories.event_id"],
            name="fk_tickets_category_event",
        ),
        CheckConstraint(
            "(status = 'VALIDE' AND used_at IS NULL) "
            "OR (status = 'UTILISE' AND used_at IS NOT NULL)",
            name="ck_tickets_status_used_at",
        ),
        Index("ix_tickets_category_event", "category_id", "event_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id"), index=True)
    category_id: Mapped[int]
    status: Mapped[TicketStatus] = mapped_column(
        Enum(
            TicketStatus, name="ticket_status", native_enum=False, create_constraint=True, length=20
        ),
        default=TicketStatus.VALIDE,
    )
    booked_at: Mapped[datetime] = mapped_column(UtcDateTime, default=lambda: datetime.now(UTC))
    used_at: Mapped[datetime | None] = mapped_column(UtcDateTime)

    user: Mapped[User] = relationship(back_populates="tickets")
    event: Mapped[Event] = relationship(overlaps="category")
    category: Mapped[TicketCategory] = relationship(overlaps="event")
