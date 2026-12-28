from datetime import UTC, datetime, timedelta

import pytest

from app.domain import rules
from app.domain.errors import ConflictError, ForbiddenError, InvalidRequestError
from app.models.enums import CategoryName, TicketStatus

NOW = datetime(2026, 5, 10, 12, 0, tzinfo=UTC)


@pytest.mark.parametrize(
    ("current", "target", "expected"),
    [
        (TicketStatus.VALIDE, TicketStatus.UTILISE, True),
        (TicketStatus.UTILISE, TicketStatus.VALIDE, False),
        (TicketStatus.UTILISE, TicketStatus.UTILISE, False),
        (TicketStatus.VALIDE, TicketStatus.VALIDE, False),
    ],
)
def test_ticket_life_cycle(current, target, expected):
    assert rules.can_transition(current, target) is expected


def test_already_scanned_message_uses_algiers_time():
    # 08:05 UTC = 09:05 à Alger (UTC+1)
    used_at = datetime(2026, 5, 10, 8, 5, tzinfo=UTC)
    assert rules.already_scanned_message(used_at) == "Déjà scanné à 09:05"


@pytest.mark.parametrize(
    ("is_outdoor", "delay", "expected"),
    [
        (True, timedelta(days=3), True),
        (True, timedelta(0), True),
        (True, timedelta(days=7), True),
        (True, timedelta(days=7, seconds=1), False),
        (True, timedelta(seconds=-1), False),
        (False, timedelta(days=3), False),
    ],
)
def test_weather_only_for_outdoor_events_within_seven_days(is_outdoor, delay, expected):
    assert rules.should_show_weather(is_outdoor, NOW + delay, NOW) is expected


def test_booking_closes_when_event_starts():
    rules.ensure_booking_open(NOW + timedelta(seconds=1), NOW)
    with pytest.raises(ConflictError):
        rules.ensure_booking_open(NOW, NOW)


@pytest.mark.parametrize(
    ("category", "card", "given", "expected_code", "allowed"),
    [
        (CategoryName.STANDARD, None, None, None, True),
        (CategoryName.ETUDIANT, None, None, None, False),
        (CategoryName.ETUDIANT, "202431045678", None, None, True),
        (CategoryName.STAFF, None, None, "STAFF-2026", False),
        (CategoryName.STAFF, None, "mauvais", "STAFF-2026", False),
        (CategoryName.STAFF, None, " STAFF-2026 ", "STAFF-2026", True),
        (CategoryName.STAFF, None, "", None, False),
    ],
)
def test_who_can_book_each_category(category, card, given, expected_code, allowed):
    def check():
        rules.ensure_category_allowed(
            category,
            student_card_number=card,
            given_staff_code=given,
            expected_staff_code=expected_code,
        )

    if allowed:
        check()
    else:
        with pytest.raises(ForbiddenError):
            check()


def test_quota_cannot_go_below_booked_tickets():
    rules.ensure_quota_change_allowed(CategoryName.STANDARD, new_quota=5, booked_count=5)
    with pytest.raises(ConflictError):
        rules.ensure_quota_change_allowed(CategoryName.STANDARD, new_quota=4, booked_count=5)


VALID_EVENT = {
    "start_at": NOW,
    "end_at": NOW + timedelta(hours=2),
    "is_outdoor": False,
    "latitude": None,
    "longitude": None,
    "category_names": [CategoryName.STANDARD],
    "staff_code": None,
}


@pytest.mark.parametrize(
    "changes",
    [
        {"end_at": NOW},
        {"is_outdoor": True},
        {"latitude": 36.7},
        {"category_names": []},
        {"category_names": [CategoryName.STANDARD, CategoryName.STANDARD]},
        {"category_names": [CategoryName.STAFF]},
    ],
)
def test_inconsistent_events_are_rejected(changes):
    rules.ensure_event_is_consistent(**VALID_EVENT)
    with pytest.raises(InvalidRequestError):
        rules.ensure_event_is_consistent(**{**VALID_EVENT, **changes})
