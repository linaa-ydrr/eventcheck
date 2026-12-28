"""Alembic lit DATABASE_URL via la configuration : aucun secret dans alembic.ini."""

from logging.config import fileConfig

import app.models  # noqa: F401  (enregistre les tables dans Base.metadata)
from alembic import context
from app.core.database import Base, UtcDateTime, engine

if context.config.config_file_name is not None:
    fileConfig(context.config.config_file_name, disable_existing_loggers=False)


def render_item(type_, obj, _autogen_context):
    """Écrit sa.DateTime(timezone=True) dans les migrations plutôt que notre type interne."""
    if type_ == "type" and isinstance(obj, UtcDateTime):
        return "sa.DateTime(timezone=True)"
    return False


def run_migrations() -> None:
    with engine.connect() as connection:
        context.configure(
            connection=connection, target_metadata=Base.metadata, render_item=render_item
        )
        with context.begin_transaction():
            context.run_migrations()


run_migrations()
