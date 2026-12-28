from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, Enum, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import CategoryName

if TYPE_CHECKING:
    from app.models.event import Event


class TicketCategory(Base):
    __tablename__ = "ticket_categories"
    __table_args__ = (
        # Dernier rempart : même un bug applicatif ne peut pas créer de surréservation.
        CheckConstraint("booked_count >= 0 AND booked_count <= quota", name="ck_categories_quota"),
        UniqueConstraint("event_id", "name", name="uq_categories_event_name"),
        # Cible de la clé étrangère composite de tickets.
        UniqueConstraint("id", "event_id", name="uq_categories_id_event"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"))
    name: Mapped[CategoryName] = mapped_column(
        Enum(
            CategoryName, name="category_name", native_enum=False, create_constraint=True, length=20
        )
    )
    quota: Mapped[int]
    booked_count: Mapped[int] = mapped_column(default=0)

    event: Mapped[Event] = relationship(back_populates="categories")

    @property
    def remaining(self) -> int:
        return self.quota - self.booked_count
