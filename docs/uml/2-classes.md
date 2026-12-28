# 2. Diagramme de classes

Il décrit les entités persistées (`backend/app/models`) et remplace le schéma entité-association.

```mermaid
classDiagram
    direction LR

    class User {
        +int id
        +str email «unique»
        +str full_name
        -str password_hash
        +UserRole role
        +str student_card_number [0..1]
        +datetime created_at
        +is_organizer() bool
    }

    class Event {
        +int id
        +int organizer_id «FK»
        +str title
        +str description
        +EventType event_type
        +datetime start_at
        +datetime end_at
        +str venue
        +str city
        +bool is_outdoor
        +float latitude [0..1]
        +float longitude [0..1]
        -str staff_code [0..1]
        +datetime created_at
        +is_owned_by(user) bool
        +organizer_name() str
    }

    class TicketCategory {
        +int id
        +int event_id «FK»
        +CategoryName name
        +int quota
        +int booked_count
        +remaining() int
    }

    class Ticket {
        +int id
        +UUID public_id «unique»
        +int user_id «FK»
        +int event_id «FK»
        +int category_id «FK»
        +TicketStatus status
        +datetime booked_at
        +datetime used_at [0..1]
    }

    class UserRole {
        <<enumeration>>
        ORGANISATEUR
        PARTICIPANT
    }
    class EventType {
        <<enumeration>>
        CONFERENCE
        HACKATHON
        ATELIER
        SORTIE
    }
    class CategoryName {
        <<enumeration>>
        STANDARD
        ETUDIANT
        STAFF
    }
    class TicketStatus {
        <<enumeration>>
        VALIDE
        UTILISE
    }

    User "1" --> "0..*" Event : organise
    Event "1" *-- "1..3" TicketCategory : propose
    User "1" --> "0..*" Ticket : possède
    Event "1" --> "0..*" Ticket : concerne
    TicketCategory "1" --> "0..*" Ticket : classe

    User ..> UserRole
    Event ..> EventType
    TicketCategory ..> CategoryName
    Ticket ..> TicketStatus
```

`is_organizer`, `organizer_name` et `remaining` sont des propriétés Python calculées, jamais stockées.

Contraintes en base :

| Table | Contrainte | Rôle |
| --- | --- | --- |
| `tickets` | `UNIQUE (user_id, event_id)` | Un seul billet par personne et par événement |
| `tickets` | clé étrangère `(category_id, event_id)` | La catégorie appartient bien à l'événement |
| `tickets` | `CHECK` sur `status` et `used_at` | `UTILISE` a toujours une heure, `VALIDE` jamais |
| `ticket_categories` | `CHECK (booked_count <= quota)` | Dernier rempart contre la surréservation |
| `ticket_categories` | `UNIQUE (event_id, name)` | Pas de catégorie en double |
| `events` | `CHECK (end_at > start_at)` | Dates cohérentes |
