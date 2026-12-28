# 6. Déploiement et composants

```mermaid
flowchart LR
    subgraph Client["«device» Téléphone ou ordinateur : navigateur"]
        SPA["«component»<br/>SPA React<br/>pages, composants, Zustand"]
        CAM["«component»<br/>QrCamera<br/>(qr-scanner)"]
    end

    subgraph Vercel["«node» Vercel (offre gratuite)"]
        STATIC["«artifact»<br/>Fichiers statiques du build Vite"]
    end

    subgraph Render["«node» Render (gratuit) : Python 3.13, Uvicorn"]
        ROUTES["«component»<br/>Routes FastAPI, /docs, /health"]
        SERVICES["«component»<br/>Services et règles métier"]
        REPOS["«component»<br/>Dépôts SQLAlchemy"]
        CACHE["«component»<br/>Cache météo en mémoire"]
    end

    subgraph Neon["«node» Neon (offre gratuite)"]
        DB[("«database»<br/>PostgreSQL")]
    end

    METEO["«external system»<br/>API Open-Meteo"]

    STATIC -- "HTTPS : HTML, JS, CSS" --> SPA
    CAM --> SPA
    SPA -- "HTTPS / REST JSON, JWT Bearer" --> ROUTES
    ROUTES --> SERVICES
    SERVICES --> REPOS
    SERVICES --> CACHE
    REPOS -- "Protocole PostgreSQL sur TLS" --> DB
    SERVICES -- "HTTPS / REST JSON, délai 3 s" --> METEO
```

GitHub Actions vérifie le code. Render et Vercel redéploient automatiquement la branche `main`.
