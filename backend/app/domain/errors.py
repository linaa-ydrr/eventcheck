"""Erreurs métier. Elles ne connaissent pas HTTP : la couche API les traduit en codes 4xx."""


class DomainError(Exception):
    code = "ERREUR_METIER"

    def __init__(self, message: str, code: str | None = None, details: dict | None = None):
        super().__init__(message)
        self.message = message
        self.code = code or self.code
        self.details = details or {}


class InvalidRequestError(DomainError):
    code = "REQUETE_INVALIDE"


class AuthenticationError(DomainError):
    code = "NON_AUTHENTIFIE"


class ForbiddenError(DomainError):
    code = "ACCES_REFUSE"


class NotFoundError(DomainError):
    code = "INTROUVABLE"


class ConflictError(DomainError):
    code = "CONFLIT"
