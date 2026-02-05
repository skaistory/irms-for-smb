from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from ..settings import settings

engine = create_async_engine(settings.database_url, echo=False)

async_session_factory = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncIterator[AsyncSession]:
    """FastAPI dependency — yields a session with an auto-committed transaction."""
    async with async_session_factory() as session:
        async with session.begin():
            yield session
