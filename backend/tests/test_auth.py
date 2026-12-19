import asyncio
from collections.abc import Iterator

import httpx
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models import Project, User


@pytest.fixture
def test_session_factory(tmp_path) -> Iterator[sessionmaker]:
    engine = create_engine(
        f"sqlite:///{tmp_path / 'auth.db'}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(bind=engine)
    test_session = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        with test_session() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield test_session
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_register_login_and_logout(test_session_factory) -> None:
    async def exercise_api() -> None:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://testserver",
        ) as client:
            registered = await client.post(
                "/api/auth/register",
                json={"email": "Designer@Example.com", "password": "a-very-long-password"},
            )
            assert registered.status_code == 201
            assert registered.json()["email"] == "designer@example.com"
            assert "password" not in registered.json()
            cookie_header = registered.headers["set-cookie"].lower()
            assert "httponly" in cookie_header
            assert "samesite=lax" in cookie_header

            with test_session_factory() as session:
                user = session.scalar(select(User).where(User.email == "designer@example.com"))
                assert user is not None
                assert user.password_hash != "a-very-long-password"

            current = await client.get("/api/auth/me")
            assert current.status_code == 200
            assert current.json()["id"] == registered.json()["id"]

            duplicate = await client.post(
                "/api/auth/register",
                json={"email": "designer@example.com", "password": "another-long-password"},
            )
            assert duplicate.status_code == 409

            logged_out = await client.post("/api/auth/logout")
            assert logged_out.status_code == 204
            assert (await client.get("/api/auth/me")).status_code == 401

            incorrect = await client.post(
                "/api/auth/login",
                json={"email": "designer@example.com", "password": "incorrect-password"},
            )
            assert incorrect.status_code == 401

            logged_in = await client.post(
                "/api/auth/login",
                json={"email": "designer@example.com", "password": "a-very-long-password"},
            )
            assert logged_in.status_code == 200
            assert (await client.get("/api/auth/me")).status_code == 200

    asyncio.run(exercise_api())


def test_projects_are_scoped_to_the_signed_in_user(test_session_factory) -> None:
    async def exercise_api() -> None:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://testserver",
        ) as client:
            with test_session_factory() as session:
                session.add(
                    Project(
                        id="legacy-project",
                        title="Legacy design",
                        requirements="Existing local project",
                        definition={"nodes": [], "edges": []},
                    )
                )
                session.commit()

            first = await client.post(
                "/api/auth/register",
                json={"email": "first@example.com", "password": "first-account-password"},
            )
            assert first.status_code == 201
            first_projects = await client.get("/api/projects")
            assert [project["title"] for project in first_projects.json()] == ["Legacy design"]
            created = await client.post(
                "/api/projects",
                json={
                    "title": "Private design",
                    "definition": {"nodes": [], "edges": []},
                },
            )
            assert created.status_code == 201
            project_id = created.json()["id"]

            await client.post("/api/auth/logout")
            second = await client.post(
                "/api/auth/register",
                json={"email": "second@example.com", "password": "second-account-password"},
            )
            assert second.status_code == 201
            assert (await client.get("/api/projects")).json() == []
            assert (await client.get(f"/api/projects/{project_id}")).status_code == 404
            assert (await client.delete(f"/api/projects/{project_id}")).status_code == 404

            with test_session_factory() as session:
                project = session.get(Project, project_id)
                assert project is not None
                assert project.user_id == first.json()["id"]
                legacy = session.get(Project, "legacy-project")
                assert legacy is not None
                assert legacy.user_id == first.json()["id"]

    asyncio.run(exercise_api())
