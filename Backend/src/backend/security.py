import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from .database import get_db
from .models import User

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash

from fastapi.security import OAuth2PasswordBearer

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

env_path = Path(__file__).resolve().parents[2]/".env"
load_dotenv(env_path)

SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    raise RuntimeError("SECRET_KEY is missing from the backend .env file")

ALOGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

password_hasher = PasswordHash.recommended()

def hash_password(password: str) -> str:
    return password_hasher.hash(password)

def verify_password(password: str, stored_hash: str) -> bool:
    return password_hasher.verify(password, stored_hash)

def create_access_token(
        data: dict,
        expires_delta: timedelta | None = None
) -> str:
    token_data = data.copy()
    expires_at = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    token_data["exp"] = expires_at

    return jwt.encode(token_data, SECRET_KEY, algorithm=ALOGORITHM)

def get_current_user(
        token: str = Depends(oauth2_scheme),
        db: Session = Depends(get_db)
):
    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"}
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALOGORITHM])
        username = payload.get("sub")

        if username is None:
            raise credentials_error
    except Exception:
        raise credentials_error

    user = db.query(User).filter(User.username == username).first()

    if user is None or not user.is_active or payload.get("ver") != user.token_version:
        raise credentials_error

    return user

def require_admin(
        current_user: User = Depends(get_current_user)
) -> User:
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    return current_user