"""Dépendances FastAPI : session, services, utilisateur connecté et contrôle du rôle."""

from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.domain.errors import AuthenticationError, ForbiddenError
from app.models import User, UserRole
from app.services.auth_service import AuthService
from app.services.booking_service import BookingService
from app.services.event_service import EventService
from app.services.scan_service import ScanService
from app.services.weather_service import WeatherService

bearer = HTTPBearer(auto_error=False)
DbSession = Annotated[Session, Depends(get_db)]
AppSettings = Annotated[Settings, Depends(get_settings)]


def get_auth_service(db: DbSession, settings: AppSettings) -> AuthService:
    return AuthService(db, settings)


def get_event_service(db: DbSession) -> EventService:
    return EventService(db)


def get_booking_service(db: DbSession, settings: AppSettings) -> BookingService:
    return BookingService(db, settings.ticket_secret)


def get_scan_service(db: DbSession, settings: AppSettings) -> ScanService:
    return ScanService(db, settings.ticket_secret)


def get_weather_service(settings: AppSettings) -> WeatherService:
    return WeatherService(settings)


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]
EventServiceDep = Annotated[EventService, Depends(get_event_service)]
BookingServiceDep = Annotated[BookingService, Depends(get_booking_service)]
ScanServiceDep = Annotated[ScanService, Depends(get_scan_service)]
WeatherServiceDep = Annotated[WeatherService, Depends(get_weather_service)]


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    auth: AuthServiceDep,
) -> User:
    if credentials is None:
        raise AuthenticationError("Connectez-vous pour continuer.")
    return auth.authenticate(credentials.credentials)


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_organizer(user: CurrentUser) -> User:
    if user.role is not UserRole.ORGANISATEUR:
        raise ForbiddenError("Cette action est réservée aux organisateurs.")
    return user


def require_participant(user: CurrentUser) -> User:
    if user.role is not UserRole.PARTICIPANT:
        raise ForbiddenError("Cette action est réservée aux participants.")
    return user


Organizer = Annotated[User, Depends(require_organizer)]
Participant = Annotated[User, Depends(require_participant)]
