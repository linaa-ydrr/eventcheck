from datetime import datetime
from enum import StrEnum
from typing import Annotated

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints, model_validator

from app.models.enums import CategoryName, EventType

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=4, max_length=140)]
Description = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=10, max_length=4000)
]
Venue = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=160)]
City = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=80)]
StaffCode = Annotated[str, StringConstraints(strip_whitespace=True, min_length=6, max_length=40)]
Latitude = Annotated[float, Field(ge=-90, le=90)]
Longitude = Annotated[float, Field(ge=-180, le=180)]


class CategoryIn(BaseModel):
    name: CategoryName
    quota: int = Field(ge=1, le=10000)


class EventCreate(BaseModel):
    title: Title
    description: Description
    event_type: EventType
    start_at: AwareDatetime
    end_at: AwareDatetime
    venue: Venue
    city: City
    is_outdoor: bool = False
    latitude: Latitude | None = None
    longitude: Longitude | None = None
    staff_code: StaffCode | None = None
    categories: list[CategoryIn] = Field(min_length=1, max_length=3)


class EventUpdate(BaseModel):
    """PATCH : seuls les champs envoyés sont modifiés."""

    title: Title | None = None
    description: Description | None = None
    event_type: EventType | None = None
    start_at: AwareDatetime | None = None
    end_at: AwareDatetime | None = None
    venue: Venue | None = None
    city: City | None = None
    is_outdoor: bool | None = None
    latitude: Latitude | None = None
    longitude: Longitude | None = None
    staff_code: StaffCode | None = None
    categories: list[CategoryIn] | None = Field(default=None, min_length=1, max_length=3)

    @model_validator(mode="after")
    def reject_null_for_required_fields(self) -> "EventUpdate":
        nullable = {"latitude", "longitude", "staff_code"}
        for name in self.model_fields_set - nullable:
            if getattr(self, name) is None:
                raise ValueError(f"Le champ {name} ne peut pas être vide")
        return self


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: CategoryName
    quota: int
    booked_count: int
    remaining: int


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    event_type: EventType
    start_at: datetime
    end_at: datetime
    venue: str
    city: str
    is_outdoor: bool
    latitude: float | None
    longitude: float | None
    organizer_id: int
    organizer_name: str
    categories: list[CategoryOut]


class EventPage(BaseModel):
    items: list[EventOut]
    total: int
    page: int
    page_size: int


class OrganizerEventOut(EventOut):
    """Vue réservée au propriétaire : contient le code staff et le nombre d'entrées."""

    staff_code: str | None
    used_count: int


class WeatherStatus(StrEnum):
    AVAILABLE = "AVAILABLE"
    NOT_APPLICABLE = "NOT_APPLICABLE"
    UNAVAILABLE = "UNAVAILABLE"


class Forecast(BaseModel):
    date: str
    weather_code: int
    temperature_min: float
    temperature_max: float
    precipitation_probability: int | None
    wind_speed_max: float | None


class WeatherOut(BaseModel):
    status: WeatherStatus
    forecast: Forecast | None = None
