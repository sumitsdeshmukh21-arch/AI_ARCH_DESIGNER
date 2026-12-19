from __future__ import annotations

import hashlib

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AuthSession, Project, User
from app.schemas.auth import Credentials, UserRead
from app.security import (
    SESSION_COOKIE_NAME,
    clear_session_cookie,
    get_current_user,
    hash_password,
    new_session,
    set_session_cookie,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
_DUMMY_PASSWORD_HASH = hash_password("not-a-real-account-password")


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(
    payload: Credentials,
    response: Response,
    db: Session = Depends(get_db),
) -> UserRead:
    user = User(email=payload.email, password_hash=hash_password(payload.password))
    try:
        db.add(user)
        db.flush()
        if db.scalar(select(func.count(User.id))) == 1:
            db.execute(update(Project).where(Project.user_id.is_(None)).values(user_id=user.id))
        token = new_session(db, user)
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(status_code=409, detail="An account with this email already exists.") from error

    db.refresh(user)
    set_session_cookie(response, token)
    return UserRead(id=user.id, email=user.email, created_at=user.created_at)


@router.post("/login", response_model=UserRead)
def login(
    payload: Credentials,
    response: Response,
    db: Session = Depends(get_db),
) -> UserRead:
    user = db.scalar(select(User).where(User.email == payload.email))
    password_hash = user.password_hash if user else _DUMMY_PASSWORD_HASH
    valid_password = verify_password(payload.password, password_hash)
    if user is None or not valid_password:
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")

    db.execute(delete(AuthSession).where(AuthSession.expires_at <= func.current_timestamp()))
    token = new_session(db, user)
    db.commit()
    set_session_cookie(response, token)
    return UserRead(id=user.id, email=user.email, created_at=user.created_at)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
    db: Session = Depends(get_db),
) -> None:
    if session_token:
        token_hash = hashlib.sha256(session_token.encode("utf-8")).hexdigest()
        db.execute(delete(AuthSession).where(AuthSession.token_hash == token_hash))
        db.commit()
    clear_session_cookie(response)


@router.get("/me", response_model=UserRead)
def current_user(user: User = Depends(get_current_user)) -> UserRead:
    return UserRead(id=user.id, email=user.email, created_at=user.created_at)
