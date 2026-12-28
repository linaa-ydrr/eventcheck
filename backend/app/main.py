from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app.api.errors import register_error_handlers
from app.api.routes import auth, events, health, tickets
from app.core.config import get_settings


def create_app() -> FastAPI:
    app = FastAPI(
        title="API EventCheck",
        description="Billetterie et contrôle d'accès par QR code pour les clubs étudiants.",
        version="1.0.0",
    )
    # Les erreurs sont traitées à l'intérieur du CORS : le navigateur peut ainsi les lire.
    register_error_handlers(app)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=get_settings().cors_origins,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.get("/", include_in_schema=False)
    def root() -> RedirectResponse:
        return RedirectResponse("/docs")

    for module in (health, auth, events, tickets):
        app.include_router(module.router)
    return app


app = create_app()
