"""Service météo avec un faux serveur Open-Meteo : aucun appel réseau réel."""

from datetime import UTC, datetime, timedelta

import httpx
import pytest

from app.core.config import get_settings
from app.models import Event
from app.schemas.event import WeatherStatus
from app.services.weather_service import WeatherCache, WeatherService

NOW = datetime(2026, 5, 10, 12, 0, tzinfo=UTC)


def outdoor_event(**changes) -> Event:
    values = {
        "is_outdoor": True,
        "latitude": 36.75,
        "longitude": 3.06,
        "start_at": NOW + timedelta(days=2),
    }
    return Event(**{**values, **changes})


def forecast_payload(date: str, **changes) -> dict:
    daily = {
        "time": [date],
        "weather_code": [61],
        "temperature_2m_min": [12.1],
        "temperature_2m_max": [21.4],
        "precipitation_probability_max": [70],
        "wind_speed_10m_max": [18.0],
    }
    return {"daily": {**daily, **changes}}


def build_service(handler, cache: WeatherCache | None = None) -> tuple[WeatherService, list]:
    calls: list[httpx.Request] = []

    def recorder(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        return handler(request)

    transport = httpx.MockTransport(recorder)
    return WeatherService(get_settings(), cache or WeatherCache(), transport), calls


def ok(request: httpx.Request) -> httpx.Response:
    return httpx.Response(200, json=forecast_payload(request.url.params["start_date"]))


def test_forecast_is_returned_then_cached():
    service, calls = build_service(ok)
    first = service.for_event(outdoor_event(), NOW)
    second = service.for_event(outdoor_event(), NOW)
    assert first.status is WeatherStatus.AVAILABLE
    assert first.forecast.date == "2026-05-12"
    assert second == first
    assert len(calls) == 1


def test_cache_expires():
    time = [0.0]
    service, calls = build_service(ok, WeatherCache(clock=lambda: time[0]))
    service.for_event(outdoor_event(), NOW)
    time[0] = get_settings().weather_cache_seconds + 1
    service.for_event(outdoor_event(), NOW)
    assert len(calls) == 2


@pytest.mark.parametrize("changes", [{"is_outdoor": False}, {"start_at": NOW + timedelta(days=8)}])
def test_no_call_when_weather_does_not_apply(changes):
    service, calls = build_service(ok)
    assert service.for_event(outdoor_event(**changes), NOW).status is WeatherStatus.NOT_APPLICABLE
    assert calls == []


def _timeout(request):
    raise httpx.ReadTimeout("trop lent", request=request)


@pytest.mark.parametrize(
    "handler",
    [
        _timeout,
        lambda request: httpx.Response(500),
        lambda request: httpx.Response(200, text="pas du json"),
        lambda request: httpx.Response(200, json={"daily": {"time": []}}),
        lambda request: httpx.Response(
            200,
            json=forecast_payload(request.url.params["start_date"], temperature_2m_max=[None]),
        ),
    ],
    ids=["timeout", "erreur-500", "json-illisible", "jour-absent", "valeur-nulle"],
)
def test_api_failure_never_raises(handler):
    service, _ = build_service(handler)
    assert service.for_event(outdoor_event(), NOW).status is WeatherStatus.UNAVAILABLE
