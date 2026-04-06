from sqlalchemy.orm import Session
from db import SessionLocal, engine, Base
from models import User, Project, Ticket
from datetime import date

# Create tables
Base.metadata.create_all(bind=engine)

def seed():
    db = SessionLocal()
    
    # Check for specific users and create if missing
    users_data = [
        {"name": "Admin User", "email": "admin@promanage.com", "password": "admin123", "role": "admin", "company_name": "ProManage"},
        {"name": "Manager User", "email": "manager@promanage.com", "password": "manager123", "role": "manager", "company_name": "ProManage"},
        {"name": "Nandhu", "email": "member@promanage.com", "password": "nandhu11", "role": "member", "company_name": "ProManage"},
        {"name": "Test Customer", "email": "customer@example.com", "password": "customer123", "role": "customer", "company_name": "Acme Corp"}
    ]

    for data in users_data:
        existing = db.query(User).filter(User.email == data["email"]).first()
        if not existing:
            user = User(**data)
            db.add(user)
            print(f"Created user: {data['email']}")
        else:
            print(f"User already exists: {data['email']}")
    
    db.commit()

    # Projects (Only create if not exist)
    if not db.query(Project).filter(Project.name == "Website Redesign").first():
        customer = db.query(User).filter(User.email == "customer@example.com").first()
        if customer:
            p1 = Project(name="Website Redesign", description="Redesigning the corporate website", status="In Progress", deadline=date(2025, 12, 31), client_id=customer.id)
            p2 = Project(name="Mobile App", description="iOS and Android app development", status="Planning", deadline=date(2026, 6, 30), client_id=customer.id)
            db.add_all([p1, p2])
            db.commit()
            print("Projects created.")

    # Tickets (Only create if not exist)
    if not db.query(Ticket).first():
        p1 = db.query(Project).filter(Project.name == "Website Redesign").first()
        customer = db.query(User).filter(User.email == "customer@example.com").first()
        
        if p1 and customer:
            t1 = Ticket(subject="Login Issue", description="Cannot login to the portal", priority="High", status="Open", category="Bug", project_id=p1.id, created_by=customer.id)
            t2 = Ticket(subject="Add Logo", description="Please add the new logo to header", priority="Medium", status="Resolved", category="Task", project_id=p1.id, created_by=customer.id)
            db.add_all([t1, t2])
            db.commit()
            print("Tickets created.")

    print("Seeding complete.")
    db.close()

if __name__ == "__main__":
    seed()
