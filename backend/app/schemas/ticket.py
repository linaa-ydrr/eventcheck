from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.enums import CategoryName, EventType, TicketStatus


class BookingRequest(BaseModel):
    category_id: int = Field(gt=0)
    staff_code: str | None = Field(default=None, max_length=40)


class TicketEventOut(BaseModel):
    id: int
    title: str
    event_type: EventType
    start_at: datetime
    end_at: datetime
    venue: str
    city: str


class TicketOut(BaseModel):
    public_id: UUID
    status: TicketStatus
    category: CategoryName
    booked_at: datetime
    used_at: datetime | None
    holder_name: str
    event: TicketEventOut
    qr_token: str


class ParticipantOut(BaseModel):
    """Une ligne de la liste des participants, visible par le seul propriétaire."""

    public_id: UUID
    full_name: str
    email: str
    student_card_number: str | None
    category: CategoryName
    status: TicketStatus
    booked_at: datetime
    used_at: datetime | None


class ScanRequest(BaseModel):
    token: str = Field(min_length=1, max_length=512)


class ScanOut(BaseModel):
    message: str
    holder_name: str
    category: CategoryName
    student_card_number: str | None
    status: TicketStatus
    used_at: datetime
