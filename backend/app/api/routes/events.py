from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.deps import EventServiceDep, Organizer, WeatherServiceDep
from app.api.presenters import organizer_event_out, participant_out
from app.models import EventType
from app.schemas.event import (
    EventCreate,
    EventOut,
    EventPage,
    EventUpdate,
    OrganizerEventOut,
    WeatherOut,
)
from app.schemas.ticket import ParticipantOut

router = APIRouter(tags=["Événements"])


@router.get("/events", summary="Lister les événements à venir")
def list_events(
    events: EventServiceDep,
    q: Annotated[str | None, Query(max_length=100, description="Titre ou ville")] = None,
    event_type: EventType | None = None,
    is_outdoor: bool | None = None,
    page: Annotated[int, Query(ge=1, le=1000)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50)] = 9,
) -> EventPage:
    items, total = events.search(
        text=q, event_type=event_type, is_outdoor=is_outdoor, page=page, page_size=page_size
    )
    return EventPage(
        items=[EventOut.model_validate(event) for event in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/events/{event_id}", summary="Consulter un événement")
def read_event(event_id: int, events: EventServiceDep) -> EventOut:
    return EventOut.model_validate(events.get(event_id))


@router.get("/events/{event_id}/weather", summary="Météo d'un événement en extérieur sous 7 jours")
def read_weather(event_id: int, events: EventServiceDep, weather: WeatherServiceDep) -> WeatherOut:
    return weather.for_event(events.get(event_id))


@router.post("/events", status_code=status.HTTP_201_CREATED, summary="Créer un événement")
def create_event(data: EventCreate, user: Organizer, events: EventServiceDep) -> OrganizerEventOut:
    return organizer_event_out(events.create(data, user), used_count=0)


@router.patch("/events/{event_id}", summary="Modifier son événement")
def update_event(
    event_id: int, data: EventUpdate, user: Organizer, events: EventServiceDep
) -> OrganizerEventOut:
    event = events.update(event_id, data, user)
    return organizer_event_out(event, events.count_used(event))


@router.delete(
    "/events/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Supprimer son événement (si aucun billet n'est réservé)",
)
def delete_event(event_id: int, user: Organizer, events: EventServiceDep) -> None:
    events.delete(event_id, user)


@router.get("/organizer/events", summary="Lister ses propres événements")
def list_my_events(user: Organizer, events: EventServiceDep) -> list[OrganizerEventOut]:
    return [organizer_event_out(event, used) for event, used in events.list_owned(user)]


@router.get("/organizer/events/{event_id}", summary="Consulter son événement")
def read_my_event(event_id: int, user: Organizer, events: EventServiceDep) -> OrganizerEventOut:
    event = events.get_owned(event_id, user)
    return organizer_event_out(event, events.count_used(event))


@router.get("/events/{event_id}/participants", summary="Lister les participants de son événement")
def list_participants(
    event_id: int, user: Organizer, events: EventServiceDep
) -> list[ParticipantOut]:
    return [participant_out(ticket) for ticket in events.list_participants(event_id, user)]
