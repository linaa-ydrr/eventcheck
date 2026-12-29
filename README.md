# EventCheck

[![CI](https://github.com/linaa-ydrr/eventcheck/actions/workflows/ci.yml/badge.svg)](https://github.com/linaa-ydrr/eventcheck/actions/workflows/ci.yml)

Billetterie et contrôle d'accès par QR code signé pour les clubs scientifiques et les associations.
Les participants réservent un billet, l'organisateur le scanne à l'entrée avec son téléphone.

Projet du cours **GL (Génie logiciel) 2025/2026**.

## Équipe et répartition des rôles

| Membre | GitHub | Rôle principal |
| --- | --- | --- |
| Lina Iaoudarene | [linaa-ydrr](https://github.com/linaa-ydrr) | Design, frontend et déploiement |
| Serine Chergui | [schergui-debug](https://github.com/schergui-debug) | Backend et base de données |

| Tâche | Lina | Serine |
| --- | --- | --- |
| Design et interface responsive | ✔ | |
| Frontend React | ✔ | |
| Déploiement | ✔ | |
| Backend et API REST | | ✔ |
| Base de données (modèles, migrations, données de démonstration) | | ✔ |
| Tests, UML, documentation, rapports de sprint, soutenance | ✔ | ✔ |

Chaque Pull Request est relue et approuvée par l'autre membre avant la fusion.

## Liens

| | Adresse |
| --- | --- |
| Application | https://eventcheck-web.vercel.app |
| API | https://eventcheck-api.vercel.app |
| Documentation de l'API | https://eventcheck-api.vercel.app/docs |
| Kanban public | https://github.com/users/linaa-ydrr/projects/1 |

## Comptes de démonstration

Ces comptes sont créés par `python seed.py`.

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| Organisateur | `organisateur@example.com` | `Demo2026!` |
| Organisateur (autre club) | `organisateur2@example.com` | `Demo2026!` |
| Participant avec carte étudiant | `participant@example.com` | `Demo2026!` |
| Participant sans carte | `participant2@example.com` | `Demo2026!` |

Code pour les billets Staff : `STAFF-2026`.

**À essayer :** ouvrez un billet avec le compte participant, copiez son code, puis collez-le dans la page
Scanner du compte organisateur. Recommencez : la seconde fois, l'écran est rouge.

## Fonctions

- Deux rôles, Organisateur et Participant.
- Événements avec quotas Standard, Étudiant et Staff.
- Réservation atomique : jamais plus de billets que de places, un seul billet par personne.
- QR code signé en HMAC-SHA256.
- Scanner par caméra ou saisie manuelle, avec quatre résultats distincts.
- Météo Open-Meteo pour les événements en extérieur dans les 7 jours.

## Architecture

```text
backend/app/
  api/           routes, authentification, traduction des erreurs en HTTP
  services/      cas d'utilisation et transactions
  domain/        règles métier pures et signature des billets
  repositories/  requêtes SQLAlchemy
  models/        tables
  schemas/       validation des entrées et des sorties
frontend/src/
  pages/         une page par adresse
  components/    composants réutilisables
  stores/        état global (Zustand)
  lib/ hooks/    appels à l'API, formats, validation
```

- [Diagrammes UML](docs/uml) : [cas d'utilisation](docs/uml/1-cas-utilisation.md),
  [classes](docs/uml/2-classes.md), [séquence](docs/uml/3-sequence-scan.md),
  [états](docs/uml/4-etats-billet.md), [activité](docs/uml/5-activite-reservation.md),
  [déploiement](docs/uml/6-deploiement.md)
- [Décisions d'architecture](docs/ADR.md)
- [Guide de déploiement](docs/DEPLOYMENT.md)
- [Sprint 1](docs/SPRINT_1.md) et [Sprint 2](docs/SPRINT_2.md)
- [Préparation de l'audit](docs/AUDIT_PREP.md)

## Installation locale

Il faut [Python 3.12 ou plus](https://www.python.org/downloads/) et
[Node.js 22 ou plus](https://nodejs.org/).

### 1. API

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows
source .venv/bin/activate         # macOS ou Linux
pip install -r requirements-dev.txt
copy .env.example .env            # Windows
cp .env.example .env              # macOS ou Linux
```

Ouvrez `backend/.env` et remplissez `DATABASE_URL`, `JWT_SECRET` et `TICKET_SECRET`. Pour un premier essai
sans PostgreSQL, mettez `DATABASE_URL=sqlite:///./dev.db`. Puis :

```bash
alembic upgrade head
python seed.py
uvicorn app.main:app --reload
```

L'API répond sur <http://localhost:8000/docs>.

### 2. Interface

Dans un second terminal :

```bash
cd frontend
npm install
npm run dev
```

Ouvrez <http://localhost:5173>.

### Avec Docker

`docker compose up --build` lance PostgreSQL, l'API et l'interface.

## Vérifications

```bash
cd backend
black --check . && ruff check . && pytest

cd frontend
npm run format:check && npm run lint && npm run build
```

Sans configuration, `pytest` utilise une base SQLite temporaire et ignore les 3 tests de concurrence, qui
exigent PostgreSQL. La CI les exécute. En local :
`TEST_DATABASE_URL=postgresql://.../eventcheck_test pytest`. **Le contenu de cette base est effacé** : ne
donnez jamais celle de production.

Scénario de bout en bout, avec l'API et l'interface lancées :
`npx playwright install chromium`, puis `npm run e2e`.

## Hypothèses

| | Point non précisé par le sujet | Choix |
| --- | --- | --- |
| H1 | Qui peut réserver Étudiant ou Staff ? | Étudiant : numéro de carte dans le profil, vérifié à l'entrée. Staff : code donné par l'organisateur. |
| H2 | Qui peut être organisateur ? | Toute personne qui choisit ce rôle à l'inscription. |
| H3 | Peut-on annuler un billet ? | Non. Un billet est `VALIDE` puis `UTILISE`. |
| H4 | Quand ferment les réservations ? | Au début de l'événement. |
| H5 | Un organisateur peut-il réserver ? | Non, il utilise un compte participant. |
| H6 | Quand peut-on scanner ? | À tout moment, pour pouvoir tester avant le jour J. |
| H7 | Peut-on supprimer un événement ? | Oui, tant qu'aucun billet n'est réservé. |

