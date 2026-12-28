"""Traduit chaque erreur en une réponse JSON unique : {"error": {code, message, details}}."""

import logging

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError
from starlette.exceptions import HTTPException

from app.domain.errors import (
    AuthenticationError,
    ConflictError,
    DomainError,
    ForbiddenError,
    InvalidRequestError,
    NotFoundError,
)

logger = logging.getLogger(__name__)

STATUS_BY_ERROR: dict[type[DomainError], int] = {
    InvalidRequestError: 400,
    AuthenticationError: 401,
    ForbiddenError: 403,
    NotFoundError: 404,
    ConflictError: 409,
}


def error_response(
    status: int, code: str, message: str, details: dict | None = None
) -> JSONResponse:
    headers = {"WWW-Authenticate": "Bearer"} if status == 401 else None
    body = {"error": {"code": code, "message": message, "details": details or {}}}
    return JSONResponse(jsonable_encoder(body), status_code=status, headers=headers)


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(DomainError)
    def handle_domain_error(_request: Request, error: DomainError) -> JSONResponse:
        return error_response(
            STATUS_BY_ERROR[type(error)], error.code, error.message, error.details
        )

    @app.exception_handler(RequestValidationError)
    def handle_validation_error(_request: Request, error: RequestValidationError) -> JSONResponse:
        # On ne renvoie jamais la valeur reçue : elle peut contenir un mot de passe.
        fields = {
            ".".join(str(part) for part in item["loc"][1:]) or "corps": item["msg"]
            for item in error.errors()
        }
        return error_response(
            422, "VALIDATION", "Certains champs sont invalides.", {"fields": fields}
        )

    @app.exception_handler(HTTPException)
    def handle_http_error(_request: Request, error: HTTPException) -> JSONResponse:
        messages = {404: "Cette adresse n'existe pas.", 405: "Méthode non autorisée."}
        return error_response(
            error.status_code, "HTTP", messages.get(error.status_code, "Requête refusée.")
        )

    @app.exception_handler(OperationalError)
    def handle_database_down(_request: Request, error: OperationalError) -> JSONResponse:
        logger.error("Base de données indisponible : %s", error.orig)
        return error_response(
            503, "BASE_INDISPONIBLE", "Service momentanément indisponible. Réessayez."
        )

    @app.middleware("http")
    async def catch_unexpected_errors(request: Request, call_next):
        try:
            return await call_next(request)
        except Exception:
            logger.exception("Erreur inattendue sur %s %s", request.method, request.url.path)
            return error_response(500, "ERREUR_INTERNE", "Une erreur inattendue est survenue.")
