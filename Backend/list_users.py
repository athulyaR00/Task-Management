from sqlalchemy.orm import Session
from db import SessionLocal
from models import User

def list_users():
    db = SessionLocal()
    try:
        users = db.query(User).all()
        for user in users:
            print(f"Role: {user.role} | Name: {user.name} | Email: {user.email} | Password: {user.password}")
    finally:
        db.close()

if __name__ == "__main__":
    list_users()
