"""Jeton signé contenu dans le QR code.

Format : EC1.<données base64url>.<signature base64url>
La signature est un HMAC-SHA256 calculé avec TICKET_SECRET, connu du serveur seul.
Le jeton ne contient aucune donnée personnelle : un identifiant aléatoire et l'id de l'événement.
"""

import base64
import binascii
import hashlib
import hmac
import json
from dataclasses import dataclass
from uuid import UUID

VERSION = "EC1"


class InvalidTicketTokenError(Exception):
    """Jeton illisible, modifié ou signé avec un autre secret."""


@dataclass(frozen=True)
class TicketClaims:
    ticket_id: UUID
    event_id: int


def _encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def _decode(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _signature(body: str, secret: str) -> str:
    return _encode(hmac.new(secret.encode(), body.encode(), hashlib.sha256).digest())


def sign_ticket(claims: TicketClaims, secret: str) -> str:
    payload = json.dumps(
        {"t": str(claims.ticket_id), "e": claims.event_id}, separators=(",", ":")
    ).encode()
    body = f"{VERSION}.{_encode(payload)}"
    return f"{body}.{_signature(body, secret)}"


def verify_ticket(token: str, secret: str) -> TicketClaims:
    """Vérifie la signature AVANT de lire le contenu, en temps constant."""
    body, separator, signature = token.strip().rpartition(".")
    if not separator or not body.startswith(f"{VERSION}."):
        raise InvalidTicketTokenError
    if not hmac.compare_digest(signature.encode(), _signature(body, secret).encode()):
        raise InvalidTicketTokenError
    try:
        payload = json.loads(_decode(body.removeprefix(f"{VERSION}.")))
        return TicketClaims(ticket_id=UUID(payload["t"]), event_id=int(payload["e"]))
    except (binascii.Error, ValueError, KeyError, TypeError) as error:
        raise InvalidTicketTokenError from error
