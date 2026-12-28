"""Règles métier pures : ni base de données, ni réseau, ni horloge cachée.

Chaque fonction reçoit tout ce dont elle a besoin, ce qui la rend testable en isolation.
"""

import hmac
from collections.abc import Iterable
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from app.domain.errors import ConflictError, ForbiddenError, InvalidRequestError
from app.models.enums import CategoryName, TicketStatus

ALGIERS = ZoneInfo("Africa/Algiers")
WEATHER_WINDOW = timedelta(days=7)

# Cycle de vie d'un billet : la seule transition autorisée est VALIDE -> UTILISE.
ALLOWED_TRANSITIONS: dict[TicketStatus, frozenset[TicketStatus]] = {
    TicketStatus.VALIDE: frozenset({TicketStatus.UTILISE}),
    TicketStatus.UTILISE: frozenset(),
}


def can_transition(current: TicketStatus, target: TicketStatus) -> bool:
    return target in ALLOWED_TRANSITIONS[current]


def format_scan_time(used_at: datetime) -> str:
    """Heure HH:MM affichée au contrôle, dans le fuseau Africa/Algiers."""
    return used_at.astimezone(ALGIERS).strftime("%H:%M")


def already_scanned_message(used_at: datetime) -> str:
    return f"Déjà scanné à {format_scan_time(used_at)}"


def ensure_booking_open(start_at: datetime, now: datetime) -> None:
    if now >= start_at:
        raise ConflictError(
            "Les réservations sont fermées : l'événement a déjà commencé.", "RESERVATION_FERMEE"
        )


def ensure_category_allowed(
    category: CategoryName,
    *,
    student_card_number: str | None,
    given_staff_code: str | None,
    expected_staff_code: str | None,
) -> None:
    """Hypothèse H1 : qui peut réserver quelle catégorie.

    STANDARD : tout participant. ETUDIANT : numéro de carte étudiant renseigné dans le profil.
    STAFF : code d'équipe communiqué par l'organisateur.
    """
    if category is CategoryName.ETUDIANT and not student_card_number:
        raise ForbiddenError(
            "Ajoutez votre numéro de carte étudiant à votre profil pour réserver ce billet.",
            "CARTE_ETUDIANT_REQUISE",
        )
    if category is CategoryName.STAFF:
        given = (given_staff_code or "").strip().encode()
        expected = (expected_staff_code or "").encode()
        if not expected or not hmac.compare_digest(given, expected):
            raise ForbiddenError(
                "Code staff incorrect. Demandez-le à l'organisateur.", "CODE_STAFF_INVALIDE"
            )


def ensure_quota_change_allowed(category: CategoryName, new_quota: int, booked_count: int) -> None:
    """Un quota ne descend jamais sous le nombre de billets déjà réservés."""
    if new_quota < booked_count:
        raise ConflictError(
            f"Catégorie {category.value} : {booked_count} billet(s) déjà réservé(s), "
            f"le quota ne peut pas descendre à {new_quota}.",
            "QUOTA_TROP_BAS",
        )


def ensure_event_is_consistent(
    *,
    start_at: datetime,
    end_at: datetime,
    is_outdoor: bool,
    latitude: float | None,
    longitude: float | None,
    category_names: Iterable[CategoryName],
    staff_code: str | None,
) -> None:
    names = list(category_names)
    if end_at <= start_at:
        raise InvalidRequestError("La fin de l'événement doit être après son début.")
    if (latitude is None) != (longitude is None):
        raise InvalidRequestError("Indiquez la latitude et la longitude, ou aucune des deux.")
    if is_outdoor and latitude is None:
        raise InvalidRequestError(
            "Un événement en extérieur a besoin d'une position pour afficher la météo."
        )
    if not names:
        raise InvalidRequestError("Ajoutez au moins une catégorie de billets.")
    if len(names) != len(set(names)):
        raise InvalidRequestError("Chaque catégorie ne peut apparaître qu'une seule fois.")
    if CategoryName.STAFF in names and not staff_code:
        raise InvalidRequestError("Définissez un code staff pour proposer des billets Staff.")


def should_show_weather(is_outdoor: bool, start_at: datetime, now: datetime) -> bool:
    """Météo seulement si l'événement est en extérieur ET débute dans les 7 prochains jours."""
    return is_outdoor and now <= start_at <= now + WEATHER_WINDOW
