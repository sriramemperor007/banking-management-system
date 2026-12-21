from getpass import getpass

from sqlalchemy import select

from .database import SessionLocal
from .models import User
from .security import hash_password

def main():
    username = input("Staff username: ").strip()
    password = getpass("Password: ")
    confirm_password = getpass("Confirmed password")

    if not username:
        raise SystemExit("Username cannot be empty.")

    if len(password) < 8:
        raise SystemExit("Password must be at least 8 characters.")

    if password != confirm_password:
        raise SystemExit("The passwords do not match.")

    db = SessionLocal()

    try:
        existing_user = db.scalar(
            select(User).where(User.username == username)
        )

        if existing_user is not None:
            raise SystemExit("That username already exists.")

        staff_user = User(
            username = username,
            hashed_password=hash_password(password),
            is_active=True
        )

        db.add(staff_user)
        db.commit()

        print(f"Staff user `{username}` created.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close

if __name__ =="__main__":
    main()