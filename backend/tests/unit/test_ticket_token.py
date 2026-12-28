import base64
import json
from uuid import UUID

import pytest

from app.domain.ticket_token import (
    InvalidTicketTokenError,
    TicketClaims,
    sign_ticket,
    verify_ticket,
)

SECRET = "un-secret-de-test"
CLAIMS = TicketClaims(UUID("11111111-2222-3333-4444-555555555555"), event_id=7)


def _payload(token: str) -> dict:
    part = token.split(".")[1]
    return json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))


def test_signed_token_round_trip():
    assert verify_ticket(sign_ticket(CLAIMS, SECRET), SECRET) == CLAIMS


def test_token_contains_no_personal_data():
    assert set(_payload(sign_ticket(CLAIMS, SECRET))) == {"t", "e"}


def test_token_with_modified_event_is_rejected():
    version, _, signature = sign_ticket(CLAIMS, SECRET).split(".")
    forged = json.dumps({"t": str(CLAIMS.ticket_id), "e": 8}).encode()
    body = base64.urlsafe_b64encode(forged).rstrip(b"=").decode()
    with pytest.raises(InvalidTicketTokenError):
        verify_ticket(f"{version}.{body}.{signature}", SECRET)


def test_token_signed_with_another_secret_is_rejected():
    with pytest.raises(InvalidTicketTokenError):
        verify_ticket(sign_ticket(CLAIMS, "autre-secret"), SECRET)


@pytest.mark.parametrize("token", ["", "bonjour", "EC1.abc", "EC1..", "EC1.é.ü", "a.b.c", "...."])
def test_unreadable_tokens_are_rejected(token):
    with pytest.raises(InvalidTicketTokenError):
        verify_ticket(token, SECRET)
