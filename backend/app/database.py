from __future__ import annotations

import os
from collections.abc import Generator

from sqlalchemy import Engine, create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker


DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./ai_arch_designer.db")
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {},
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


def initialize_database(target_engine: Engine = engine) -> None:
    Base.metadata.create_all(bind=target_engine)
    inspector = inspect(target_engine)
    if "projects" not in inspector.get_table_names():
        return

    project_columns = {column["name"] for column in inspector.get_columns("projects")}
    if "user_id" in project_columns:
        return

    with target_engine.begin() as connection:
        connection.execute(
            text("ALTER TABLE projects ADD COLUMN user_id VARCHAR(36) REFERENCES users(id)")
        )
        connection.execute(
            text("CREATE INDEX IF NOT EXISTS ix_projects_user_id ON projects (user_id)")
        )


def get_db() -> Generator[Session, None, None]:
    with SessionLocal() as session:
        yield session
