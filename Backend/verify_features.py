
import sys
import os

# Add backend directory to sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from main import app
from db import SessionLocal, engine, Base
from models import User, Task, Ticket
from datetime import datetime, date, timedelta

# Create tables
Base.metadata.create_all(bind=engine)

client = TestClient(app)
db = SessionLocal()

def run_verification():
    print("Starting Verification...")
    
    # 1. Setup Users
    # Member
    member_email = f"verify_member_{int(datetime.now().timestamp())}@test.com"
    member_data = {
        "name": "Verify Member",
        "email": member_email,
        "password": "password",
        "role": "member",
        "is_active": True
    }
    resp = client.post("/users/", json=member_data)
    if resp.status_code != 200:
        print(f"Failed to create member: {resp.text}")
        return
    member_id = resp.json()["id"]
    print(f"Created Member: {member_email} (ID: {member_id})")

    # Customer
    customer_email = f"verify_customer_{int(datetime.now().timestamp())}@test.com"
    customer_data = {
        "name": "Verify Customer",
        "email": customer_email,
        "password": "password",
        "role": "customer",
        "is_active": True
    }
    resp = client.post("/users/", json=customer_data)
    if resp.status_code != 200:
        print(f"Failed to create customer: {resp.text}")
        return
    customer_id = resp.json()["id"]
    print(f"Created Customer: {customer_email} (ID: {customer_id})")

    # Admin (for reviewing)
    # We can just use an existing admin or create one, but for review endpoint we pass reviewer_id
    admin_id = 1 # Assuming admin exists, otherwise we create one.
    
    # ---------------------------------------------------------
    # SCENARIO 1: Credit Points (Task Completion & Approval)
    # ---------------------------------------------------------
    print("\n[SCENARIO 1] Verifying Credit Points...")
    
    # Create Task
    task_data = {
        "title": "Verify Credit Task",
        "description": "Test task for credit points",
        "status": "In Progress",
        "priority": "Medium",
        "assigned_to": member_id,
        "deadline": str(date.today() + timedelta(days=1))
    }
    resp = client.post("/tasks/", json=task_data)
    task_id = resp.json()["id"]
    print(f"Created Task ID: {task_id}")

    # Submit Task (Member)
    resp = client.put(f"/tasks/{task_id}/submit")
    if resp.status_code != 200:
        print(f"Failed to submit task: {resp.text}")
    else:
        print("Task submitted for review")

    # Review Task (Approve) - This triggers credit point calculation
    # Logic: Base 10 + On Time 5 + Quality(5)*2 = 25 points expected
    review_data = {
        "review_status": "Approved",
        "review_notes": "Great job",
        "quality_rating": 5
    }
    resp = client.put(f"/tasks/{task_id}/review?reviewer_id={admin_id}", json=review_data)
    if resp.status_code != 200:
        print(f"Failed to review task: {resp.text}")
    else:
        print("Task approved with 5 star rating")

    # Verify Points
    # Refresh member from DB
    member = db.query(User).filter(User.id == member_id).first()
    expected_points = 25 # 10 (Base) + 5 (On Time) + 10 (5*2 Quality)
    print(f"Member Credit Points: {member.credit_points}")
    if member.credit_points == expected_points:
        print("SUCCESS: Credit points calculated correctly.")
    else:
        print(f"FAILURE: Expected {expected_points}, got {member.credit_points}")

    # ---------------------------------------------------------
    # SCENARIO 2: Customer Feedback & Performance Stats
    # ---------------------------------------------------------
    print("\n[SCENARIO 2] Verifying Feedback & Performance Stats...")
    
    # Create Ticket (Customer)
    ticket_data = {
        "subject": "Verify Feedback Ticket",
        "priority": "High",
        "description": "Need help",
        "created_by": customer_id,
        "assigned_member_id": member_id,
        "status": "Open"
    }
    resp = client.post("/tickets/", json=ticket_data)
    ticket_id = resp.json()["id"]
    print(f"Created Ticket ID: {ticket_id}")

    # Resolve Ticket (Member)
    # Update status to Closed/Resolved
    update_data = {
        "status": "Closed",
        "closed_by": member_id,
        "closed_at": datetime.now().isoformat()
    }
    # Note: Backend update_ticket doesn't automatically set closed_at unless we pass it or logic handles it.
    # Looking at main.py update_ticket, it just sets fields.
    # But get_performance_stats relies on closed_at for resolution time.
    # So we should set closed_at if possible. TicketUpdate schema allows closed_at.
    
    resp = client.put(f"/tickets/{ticket_id}", json=update_data)
    if resp.status_code != 200:
        print(f"Failed to resolve ticket: {resp.text}")
    else:
        print("Ticket resolved")

    # Rate Ticket (Customer)
    rating_data = {
        "rating": 5,
        "feedback": "Excellent service!"
    }
    resp = client.post(f"/tickets/{ticket_id}/rate", json=rating_data)
    if resp.status_code != 200:
        print(f"Failed to submit rating: {resp.text}")
    else:
        print("Rating submitted")

    # Verify Ticket Rating in DB
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    print(f"Ticket Rating: {ticket.rating}")
    print(f"Ticket Closure Notes: {ticket.closure_notes}")
    
    if ticket.rating == 5 and "Excellent service!" in (ticket.closure_notes or ""):
         print("SUCCESS: Ticket rating and feedback stored.")
    else:
         print("FAILURE: Ticket rating or feedback verification failed.")

    # Verify Performance Stats Endpoint
    resp = client.get("/performance-stats/")
    stats = resp.json()
    # Find our member
    my_stat = next((s for s in stats if s["member_id"] == member_id), None)
    
    if my_stat:
        print(f"Member Stats: Avg Rating={my_stat['avg_rating']}, Perf Score={my_stat['performance_score']}")
        if my_stat['avg_rating'] == 5.0:
            print("SUCCESS: Performance stats reflect customer rating.")
        else:
            print(f"FAILURE: Expected avg_rating 5.0, got {my_stat['avg_rating']}")
    else:
        print("FAILURE: Member stats not found.")

if __name__ == "__main__":
    try:
        run_verification()
    except Exception as e:
        print(f"An error occurred: {e}")
    finally:
        db.close()
