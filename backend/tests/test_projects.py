import asyncio

import httpx
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.schemas.projects import ProjectWrite


def test_project_create_list_update_load_and_delete(tmp_path) -> None:
    engine = create_engine(
        f"sqlite:///{tmp_path / 'projects.db'}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(bind=engine)
    test_session = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        with test_session() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    definition = {
        "nodes": [],
        "edges": [],
        "viewport": {"x": 0, "y": 0, "zoom": 1},
        "flowAnimationEnabled": False,
        "components": [],
        "connections": [],
    }

    async def exercise_api() -> None:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://testserver",
        ) as client:
            unauthorized = await client.get("/api/projects")
            assert unauthorized.status_code == 401
            account = await client.post(
                "/api/auth/register",
                json={"email": "designer@example.com", "password": "a-very-long-password"},
            )
            assert account.status_code == 201

            created = await client.post(
                "/api/projects",
                json={
                    "title": "Orders",
                    "requirements": "Reliable checkout",
                    "definition": definition,
                },
            )
            assert created.status_code == 201
            project = created.json()
            project_id = project["id"]
            assert project["definition"]["flowAnimationEnabled"] is False

            listing = await client.get("/api/projects")
            assert listing.status_code == 200
            assert [item["id"] for item in listing.json()] == [project_id]

            loaded = await client.get(f"/api/projects/{project_id}")
            assert loaded.status_code == 200
            assert loaded.json()["requirements"] == "Reliable checkout"

            updated_definition = {**definition, "flowAnimationEnabled": True}
            updated = await client.put(
                f"/api/projects/{project_id}",
                json={
                    "title": "Orders v2",
                    "requirements": "Reliable and secure checkout",
                    "definition": updated_definition,
                },
            )
            assert updated.status_code == 200
            assert updated.json()["title"] == "Orders v2"
            assert updated.json()["definition"]["flowAnimationEnabled"] is True

            deleted = await client.delete(f"/api/projects/{project_id}")
            assert deleted.status_code == 204
            missing = await client.get(f"/api/projects/{project_id}")
            assert missing.status_code == 404

    try:
        asyncio.run(exercise_api())
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_project_rejects_diagrams_with_too_many_nodes(tmp_path) -> None:
    engine = create_engine(
        f"sqlite:///{tmp_path / 'large-project.db'}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(bind=engine)
    test_session = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        with test_session() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    async def create_oversized_project() -> httpx.Response:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://testserver",
        ) as client:
            account = await client.post(
                "/api/auth/register",
                json={"email": "designer@example.com", "password": "a-very-long-password"},
            )
            assert account.status_code == 201
            return await client.post(
                "/api/projects",
                json={
                    "title": "Too large",
                    "definition": {"nodes": [{}] * 501, "edges": []},
                },
            )

    try:
        response = asyncio.run(create_oversized_project())
        assert response.status_code == 422
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_project_title_is_trimmed_and_must_not_be_blank() -> None:
    payload = {
        "title": "  Orders  ",
        "definition": {"nodes": [], "edges": []},
    }

    assert ProjectWrite(**payload).title == "Orders"
    with pytest.raises(ValueError, match="Project title cannot be blank"):
        ProjectWrite(**{**payload, "title": "   "})
