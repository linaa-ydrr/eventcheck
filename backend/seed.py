"""Remplit la base avec des données de démonstration.

python seed.py          crée les données une seule fois (sans effet si elles existent déjà)
python seed.py --reset  recrée les événements de démonstration avec des dates fraîches
                        (à lancer la veille de la soutenance pour que la météo s'affiche)

Seules les données des comptes de démonstration sont supprimées par --reset. Les comptes et les
événements créés par de vrais utilisateurs sont conservés.
"""

import argparse
from datetime import datetime, time, timedelta

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.domain.rules import ALGIERS
from app.models import (
    CategoryName,
    Event,
    EventType,
    Ticket,
    TicketCategory,
    TicketStatus,
    User,
    UserRole,
)

# Mot de passe public et volontaire : il est affiché dans le README pour tester l'application.
DEMO_PASSWORD = "Demo2026!"
STAFF_CODE = "STAFF-2026"

ORGANIZERS = [
    ("organisateur@example.com", "Club Scientifique Atlas"),
    ("organisateur2@example.com", "Association Horizon Vert"),
]
PARTICIPANTS = [
    ("participant@example.com", "Yasmine Belkacem", "202431045678"),
    ("participant2@example.com", "Rayan Meziane", None),
    ("amel.cherif@example.com", "Amel Cherif", "202331022114"),
    ("sofiane.hadj@example.com", "Sofiane Hadj", "202231098340"),
    ("lina.bensaid@example.com", "Lina Bensaïd", "202431077215"),
    ("karim.toumi@example.com", "Karim Toumi", None),
    ("nour.ferhat@example.com", "Nour Ferhat", "202331065902"),
    ("walid.saadi@example.com", "Walid Saadi", None),
]

S, E, T = CategoryName.STANDARD, CategoryName.ETUDIANT, CategoryName.STAFF

# jours et heure de début, durée en heures, position réelle du lieu,
# quotas par catégorie, et réservations sous la forme (index participant, catégorie, déjà entré)
EVENTS = [
    {
        "organizer": 0,
        "title": "Nuit de l'astronomie au Jardin d'Essai",
        "description": (
            "Observation du ciel au télescope avec les membres du club, atelier de repérage des "
            "constellations et courte conférence sur les exoplanètes. Prévoyez une veste : "
            "l'activité se déroule entièrement dehors."
        ),
        "event_type": EventType.SORTIE,
        "days": 2,
        "hour": 18,
        "duration": 4,
        "venue": "Jardin d'Essai du Hamma",
        "city": "Alger",
        "outdoor": True,
        "position": (36.7480, 3.0760),
        "quotas": {S: 60, E: 80, T: 10},
        "bookings": [(0, E, False), (2, E, False), (3, E, False), (5, S, False)],
    },
    {
        "organizer": 0,
        "title": "Hackathon Smart Campus",
        "description": (
            "Trente heures pour imaginer et prototyper un service utile à la vie étudiante. "
            "Équipes de trois à cinq personnes, mentors présents toute la nuit, démonstrations "
            "devant le jury le dernier après-midi."
        ),
        "event_type": EventType.HACKATHON,
        "days": 12,
        "hour": 9,
        "duration": 30,
        "venue": "Bibliothèque universitaire, salle A",
        "city": "Bab Ezzouar",
        "outdoor": False,
        "position": (36.7120, 3.1810),
        "quotas": {S: 20, E: 100, T: 15},
        "bookings": [(1, S, False), (2, E, False), (4, E, False), (6, E, False), (7, T, False)],
    },
    {
        "organizer": 0,
        "title": "Conférence : l'IA au service de la santé",
        "description": (
            "Trois intervenants présentent des usages concrets de l'apprentissage automatique en "
            "imagerie médicale, puis répondent aux questions de la salle. La capacité est très "
            "réduite : la catégorie Standard est déjà complète."
        ),
        "event_type": EventType.CONFERENCE,
        "days": 5,
        "hour": 14,
        "duration": 3,
        "venue": "Amphithéâtre 3",
        "city": "Blida",
        "outdoor": False,
        "position": (36.5060, 2.8730),
        "quotas": {S: 3, E: 5},
        "bookings": [(1, S, False), (5, S, False), (7, S, False), (3, E, False)],
    },
    {
        "organizer": 1,
        "title": "Randonnée et relevé botanique à Chréa",
        "description": (
            "Marche facile de huit kilomètres dans la cédraie, avec un relevé des espèces "
            "rencontrées. Le départ se fait en groupe depuis le parking de la station."
        ),
        "event_type": EventType.SORTIE,
        "days": 4,
        "hour": 8,
        "duration": 7,
        "venue": "Parc national de Chréa",
        "city": "Blida",
        "outdoor": True,
        "position": (36.4260, 2.8770),
        "quotas": {S: 25, E: 25, T: 4},
        "bookings": [(4, E, False), (6, E, False)],
    },
    {
        "organizer": 1,
        "title": "Atelier compost et potager urbain",
        "description": (
            "Une matinée pratique pour monter un bac à compost et planter les premiers semis de "
            "saison. Le matériel est fourni par l'association."
        ),
        "event_type": EventType.ATELIER,
        "days": 24,
        "hour": 10,
        "duration": 3,
        "venue": "Jardin du Lodi",
        "city": "Oran",
        "outdoor": True,
        "position": (35.6970, -0.6330),
        "quotas": {S: 15, E: 15},
        "bookings": [(5, S, False)],
    },
    {
        "organizer": 0,
        "title": "Atelier d'initiation à Git et GitHub",
        "description": (
            "Branches, conflits et Pull Requests expliqués par la pratique. Venez avec votre "
            "ordinateur portable et un compte GitHub déjà créé."
        ),
        "event_type": EventType.ATELIER,
        "days": 18,
        "hour": 13,
        "duration": 3,
        "venue": "Salle TP 12",
        "city": "Constantine",
        "outdoor": False,
        "position": None,
        "quotas": {S: 10, E: 30, T: 4},
        "bookings": [],
    },
    {
        "organizer": 0,
        "title": "Journée portes ouvertes du club",
        "description": (
            "Présentation des projets de l'année, démonstrations de robots et rencontre avec les "
            "anciens membres. Cet événement est terminé : il montre l'historique des entrées."
        ),
        "event_type": EventType.CONFERENCE,
        "days": -10,
        "hour": 10,
        "duration": 6,
        "venue": "Hall de la faculté",
        "city": "Alger",
        "outdoor": False,
        "position": (36.7538, 3.0588),
        "quotas": {S: 50, E: 100, T: 10},
        "bookings": [
            (0, E, True),
            (1, S, True),
            (2, E, True),
            (3, E, False),
            (6, E, True),
            (7, T, True),
        ],
    },
]


def upsert_user(
    db: Session, email: str, name: str, role: UserRole, card: str | None = None
) -> User:
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(email=email)
        db.add(user)
    user.full_name = name
    user.role = role
    user.student_card_number = card
    user.password_hash = hash_password(DEMO_PASSWORD)
    return user


def delete_demo_events(db: Session, organizer_ids: list[int]) -> None:
    event_ids = select(Event.id).where(Event.organizer_id.in_(organizer_ids))
    db.execute(delete(Ticket).where(Ticket.event_id.in_(event_ids)))
    db.execute(delete(TicketCategory).where(TicketCategory.event_id.in_(event_ids)))
    db.execute(delete(Event).where(Event.organizer_id.in_(organizer_ids)))


def create_event(db: Session, data: dict, organizers: list[User], people: list[User]) -> None:
    today = datetime.now(ALGIERS).date()
    start_at = datetime.combine(
        today + timedelta(days=data["days"]), time(data["hour"]), tzinfo=ALGIERS
    )
    latitude, longitude = data["position"] or (None, None)
    event = Event(
        organizer=organizers[data["organizer"]],
        title=data["title"],
        description=data["description"],
        event_type=data["event_type"],
        start_at=start_at,
        end_at=start_at + timedelta(hours=data["duration"]),
        venue=data["venue"],
        city=data["city"],
        is_outdoor=data["outdoor"],
        latitude=latitude,
        longitude=longitude,
        staff_code=STAFF_CODE if T in data["quotas"] else None,
    )
    categories = {name: TicketCategory(name=name, quota=q) for name, q in data["quotas"].items()}
    for name, category in categories.items():
        category.booked_count = sum(1 for _, booked, _ in data["bookings"] if booked is name)
    event.categories = list(categories.values())
    db.add(event)
    db.flush()

    for position, (person, category_name, entered) in enumerate(data["bookings"]):
        db.add(
            Ticket(
                user_id=people[person].id,
                event_id=event.id,
                category_id=categories[category_name].id,
                status=TicketStatus.UTILISE if entered else TicketStatus.VALIDE,
                booked_at=min(start_at, datetime.now(ALGIERS)) - timedelta(days=3, hours=position),
                used_at=start_at + timedelta(minutes=4 * position + 2) if entered else None,
            )
        )
    db.flush()


def seed(db: Session, reset: bool = False) -> bool:
    """Renvoie True si des données ont été créées."""
    already_seeded = db.scalar(select(User.id).where(User.email == ORGANIZERS[0][0])) is not None
    if already_seeded and not reset:
        return False
    organizers = [upsert_user(db, *row, UserRole.ORGANISATEUR) for row in ORGANIZERS]
    people = [
        upsert_user(db, email, name, UserRole.PARTICIPANT, card)
        for email, name, card in PARTICIPANTS
    ]
    db.flush()
    delete_demo_events(db, [organizer.id for organizer in organizers])
    for data in EVENTS:
        create_event(db, data, organizers, people)
    db.commit()
    return True


def main() -> None:
    parser = argparse.ArgumentParser(description="Données de démonstration EventCheck")
    parser.add_argument("--reset", action="store_true", help="recrée les événements de démo")
    arguments = parser.parse_args()
    with SessionLocal() as db:
        created = seed(db, reset=arguments.reset)
    if created:
        print(f"Données de démonstration créées. Mot de passe des comptes : {DEMO_PASSWORD}")
    else:
        print("Données déjà présentes : rien à faire (utilisez --reset pour les recréer).")


if __name__ == "__main__":
    main()
