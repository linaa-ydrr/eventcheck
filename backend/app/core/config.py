"""Configuration lue uniquement depuis les variables d'environnement (ou le fichier .env)."""

from functools import lru_cache

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

LOCAL_ORIGIN = "http://localhost:5173"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    jwt_secret: str = Field(min_length=32)
    ticket_secret: str = Field(min_length=32)
    jwt_expire_minutes: int = Field(default=120, gt=0, le=1440)
    frontend_url: str = LOCAL_ORIGIN

    weather_base_url: str = "https://api.open-meteo.com/v1/forecast"
    weather_timeout_seconds: float = 3.0
    weather_cache_seconds: int = 1800
    weather_failure_cache_seconds: int = 60

    @field_validator("database_url")
    @classmethod
    def use_psycopg_driver(cls, value: str) -> str:
        """Neon fournit une URL postgresql:// ; SQLAlchemy doit savoir utiliser psycopg 3."""
        for prefix in ("postgresql://", "postgres://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value.removeprefix(prefix)
        return value

    @field_validator("frontend_url")
    @classmethod
    def strip_trailing_slash(cls, value: str) -> str:
        return value.strip().rstrip("/")

    @model_validator(mode="after")
    def secrets_must_differ(self) -> "Settings":
        if self.jwt_secret == self.ticket_secret:
            raise ValueError("JWT_SECRET et TICKET_SECRET doivent être différents")
        return self

    @property
    def cors_origins(self) -> list[str]:
        return sorted({self.frontend_url, LOCAL_ORIGIN})


@lru_cache
def get_settings() -> Settings:
    return Settings()
