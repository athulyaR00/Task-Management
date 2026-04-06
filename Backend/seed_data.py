from db import SessionLocal, engine, Base
from models import User

def seed_users():
    print("Dropping all tables to ensure schema match...")
    Base.metadata.drop_all(bind=engine)
    print("Creating tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    users = [
        {"name": "Admin User", "email": "admin@promanage.com", "password": "admin123", "role": "admin"},
        {"name": "Manager User", "email": "manager@promanage.com", "password": "manager123", "role": "manager"},
        {"name": "Member User", "email": "member@promanage.com", "password": "member123", "role": "member"}
    ]
    
    print("Seeding users...")
    for u in users:
        # No need to check existing since we dropped tables
        user = User(
            name=u["name"],
            email=u["email"],
            password=u["password"],
            role=u["role"],
            is_active=True
        )
        db.add(user)
        print(f"Created {u['role']}: {u['email']}")
            
    db.commit()
    db.close()
    print("Done.")

if __name__ == "__main__":
    seed_users()
