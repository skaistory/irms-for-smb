import os
from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

config = context.config

# Pull the async DATABASE_URL from the environment and swap the driver to
# the sync psycopg2 driver that alembic needs.
raw_url = os.environ.get("DATABASE_URL", "postgresql://localhost/irms")
config.set_main_option("sqlalchemy.url", raw_url.replace("+asyncpg", ""))

if config.file_config.has_section("loggers"):
    fileConfig(config.file_config)

# Import all models so that Base.metadata contains every table.
from app.database.models import Base  # noqa: E402

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(url=url, target_metadata=target_metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()
    connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
