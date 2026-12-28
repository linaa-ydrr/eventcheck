from uuid import UUID

from fastapi import APIRouter, status

from app.api.deps import BookingServiceDep, Organizer, Participant, ScanServiceDep
from app.api.presenters import scan_out, ticket_out
from app.schemas.ticket import BookingRequest, ScanOut, ScanRequest, TicketOut

router = APIRouter(tags=["Billets"])


@router.post(
    "/events/{event_id}/tickets",
    status_code=status.HTTP_201_CREATED,
    summary="Réserver un billet",
    responses={409: {"description": "Complet, déjà réservé ou réservations fermées"}},
)
def book_ticket(
    event_id: int, data: BookingRequest, user: Participant, bookings: BookingServiceDep
) -> TicketOut:
    ticket = bookings.book(event_id, data, user)
    return ticket_out(ticket, bookings.sign(ticket))


@router.get("/tickets", summary="Lister ses billets")
def list_my_tickets(user: Participant, bookings: BookingServiceDep) -> list[TicketOut]:
    return [ticket_out(ticket, bookings.sign(ticket)) for ticket in bookings.list_mine(user)]


@router.get("/tickets/{public_id}", summary="Afficher un de ses billets")
def read_my_ticket(public_id: UUID, user: Participant, bookings: BookingServiceDep) -> TicketOut:
    ticket = bookings.get_mine(public_id, user)
    return ticket_out(ticket, bookings.sign(ticket))


@router.post(
    "/events/{event_id}/scans",
    summary="Scanner un billet à l'entrée",
    responses={
        400: {"description": "BILLET_INVALIDE : signature fausse ou billet inconnu"},
        409: {"description": "DEJA_SCANNE ou MAUVAIS_EVENEMENT"},
    },
)
def scan_ticket(
    event_id: int, data: ScanRequest, user: Organizer, scans: ScanServiceDep
) -> ScanOut:
    return scan_out(scans.scan(event_id, data.token, user))
