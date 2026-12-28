from enum import StrEnum


class UserRole(StrEnum):
    ORGANISATEUR = "ORGANISATEUR"
    PARTICIPANT = "PARTICIPANT"


class EventType(StrEnum):
    CONFERENCE = "CONFERENCE"
    HACKATHON = "HACKATHON"
    ATELIER = "ATELIER"
    SORTIE = "SORTIE"


class CategoryName(StrEnum):
    STANDARD = "STANDARD"
    ETUDIANT = "ETUDIANT"
    STAFF = "STAFF"


class TicketStatus(StrEnum):
    VALIDE = "VALIDE"
    UTILISE = "UTILISE"
