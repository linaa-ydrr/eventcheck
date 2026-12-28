"""Conversion des modèles en schémas de réponse."""

from app.models import Event, Ticket
from app.schemas.event import EventOut, OrganizerEventOut
from app.schemas.ticket import ParticipantOut, ScanOut, TicketEventOut, TicketOut


def organizer_event_out(event: Event, used_count: int) -> OrganizerEventOut:
    base = EventOut.model_validate(event).model_dump()
    return OrganizerEventOut(**base, staff_code=event.staff_code, used_count=used_count)


def ticket_out(ticket: Ticket, qr_token: str) -> TicketOut:
    event = ticket.event
    return TicketOut(
        public_id=ticket.public_id,
        status=ticket.status,
        category=ticket.category.name,
        booked_at=ticket.booked_at,
        used_at=ticket.used_at,
        holder_name=ticket.user.full_name,
        event=TicketEventOut(
            id=event.id,
            title=event.title,
            event_type=event.event_type,
            start_at=event.start_at,
            end_at=event.end_at,
            venue=event.venue,
            city=event.city,
        ),
        qr_token=qr_token,
    )


def participant_out(ticket: Ticket) -> ParticipantOut:
    return ParticipantOut(
        public_id=ticket.public_id,
        full_name=ticket.user.full_name,
        email=ticket.user.email,
        student_card_number=ticket.user.student_card_number,
        category=ticket.category.name,
        status=ticket.status,
        booked_at=ticket.booked_at,
        used_at=ticket.used_at,
    )


def scan_out(ticket: Ticket) -> ScanOut:
    return ScanOut(
        message="Entrée autorisée",
        holder_name=ticket.user.full_name,
        category=ticket.category.name,
        student_card_number=ticket.user.student_card_number,
        status=ticket.status,
        used_at=ticket.used_at,
    )
