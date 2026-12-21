import os
from pathlib import Path
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from dotenv import load_dotenv
from sqlalchemy import create_engine

env_path = Path(__file__).resolve().parents[2]/".env"
load_dotenv(env_path)

database_url = os.getenv("DATABASE_URL")
if not database_url:
    raise RuntimeError("DATABASE_URL is missing from the backend .env file")

class Base(DeclarativeBase):
    pass

engine = create_engine(database_url)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit= False
)

def get_db():
    db = SessionLocal()
    try: 
        yield db
    finally:
        db.close()