from sqlalchemy import create_engine, inspect, text

from app.database import initialize_database


def test_initialize_database_adds_user_ownership_to_existing_projects(tmp_path) -> None:
    engine = create_engine(
        f"sqlite:///{tmp_path / 'legacy.db'}",
        connect_args={"check_same_thread": False},
    )
    try:
        with engine.begin() as connection:
            connection.execute(
                text(
                    """
                    CREATE TABLE projects (
                        id VARCHAR(36) PRIMARY KEY,
                        title VARCHAR(120) NOT NULL,
                        requirements VARCHAR(4000) NOT NULL DEFAULT '',
                        definition JSON NOT NULL,
                        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )
                    """
                )
            )

        initialize_database(engine)
        inspector = inspect(engine)
        assert "user_id" in {
            column["name"] for column in inspector.get_columns("projects")
        }
        assert "ix_projects_user_id" in {
            index["name"] for index in inspector.get_indexes("projects")
        }
    finally:
        engine.dispose()
