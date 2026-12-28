"""Prévisions Open-Meteo : délai court, cache en mémoire et panne sans conséquence."""

import logging
import time
from collections.abc import Callable
from datetime import UTC, datetime
from threading import Lock

import httpx

from app.core.config import Settings
from app.domain.rules import ALGIERS, should_show_weather
from app.models import Event
from app.schemas.event import Forecast, WeatherOut, WeatherStatus

logger = logging.getLogger(__name__)
MAX_CACHE_ENTRIES = 500
DAILY_FIELDS = (
    "weather_code",
    "temperature_2m_min",
    "temperature_2m_max",
    "precipitation_probability_max",
    "wind_speed_10m_max",
)
CacheKey = tuple[float, float, str]


class WeatherCache:
    """Cache à durée limitée. Les échecs sont aussi retenus, mais peu de temps."""

    def __init__(self, clock: Callable[[], float] = time.monotonic):
        self._entries: dict[CacheKey, tuple[float, Forecast | None]] = {}
        self._lock = Lock()
        self._clock = clock

    def get(self, key: CacheKey) -> tuple[bool, Forecast | None]:
        with self._lock:
            entry = self._entries.get(key)
            if entry is None or entry[0] <= self._clock():
                return False, None
            return True, entry[1]

    def set(self, key: CacheKey, value: Forecast | None, ttl: float) -> None:
        with self._lock:
            if len(self._entries) >= MAX_CACHE_ENTRIES:
                self._entries.clear()
            self._entries[key] = (self._clock() + ttl, value)

    def clear(self) -> None:
        with self._lock:
            self._entries.clear()


weather_cache = WeatherCache()


def parse_forecast(payload: dict, date: str) -> Forecast:
    """Nettoie la réponse. Lève une exception si une donnée indispensable manque."""
    daily = payload["daily"]
    index = daily["time"].index(date)
    return Forecast(
        date=date,
        weather_code=daily["weather_code"][index],
        temperature_min=daily["temperature_2m_min"][index],
        temperature_max=daily["temperature_2m_max"][index],
        precipitation_probability=daily["precipitation_probability_max"][index],
        wind_speed_max=daily["wind_speed_10m_max"][index],
    )


class WeatherService:
    def __init__(
        self,
        settings: Settings,
        cache: WeatherCache = weather_cache,
        transport: httpx.BaseTransport | None = None,
    ):
        self.settings = settings
        self.cache = cache
        self.transport = transport

    def for_event(self, event: Event, now: datetime | None = None) -> WeatherOut:
        if not should_show_weather(event.is_outdoor, event.start_at, now or datetime.now(UTC)):
            return WeatherOut(status=WeatherStatus.NOT_APPLICABLE)
        date = event.start_at.astimezone(ALGIERS).date().isoformat()
        key = (round(event.latitude, 2), round(event.longitude, 2), date)
        found, forecast = self.cache.get(key)
        if not found:
            forecast = self._fetch(key)
            ttl = (
                self.settings.weather_cache_seconds
                if forecast
                else self.settings.weather_failure_cache_seconds
            )
            self.cache.set(key, forecast, ttl)
        if forecast is None:
            return WeatherOut(status=WeatherStatus.UNAVAILABLE)
        return WeatherOut(status=WeatherStatus.AVAILABLE, forecast=forecast)

    def _fetch(self, key: CacheKey) -> Forecast | None:
        latitude, longitude, date = key
        try:
            with httpx.Client(
                timeout=self.settings.weather_timeout_seconds, transport=self.transport
            ) as client:
                response = client.get(
                    self.settings.weather_base_url,
                    params={
                        "latitude": latitude,
                        "longitude": longitude,
                        "daily": ",".join(DAILY_FIELDS),
                        "timezone": "Africa/Algiers",
                        "start_date": date,
                        "end_date": date,
                    },
                )
                response.raise_for_status()
                return parse_forecast(response.json(), date)
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as error:
            logger.warning("Open-Meteo indisponible : %s", type(error).__name__)
            return None
