"""Alembic environment: the URL comes from control.db.alembic_config (DATABASE_URL)."""

from alembic import context
from sqlalchemy import create_engine

from control import models  # noqa: F401  (registers the tables)
from control.db import Base

config = context.config


def run() -> None:
    url = config.get_main_option("sqlalchemy.url")
    engine = create_engine(url)
    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=Base.metadata,
            render_as_batch=connection.dialect.name == "sqlite",
            compare_type=True,
        )
        with context.begin_transaction():
            context.run_migrations()
    engine.dispose()


run()
