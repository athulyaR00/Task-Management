from sqlalchemy.orm import Session
from db import SessionLocal, engine
from models import User, Project, Task, TaskComment
from sqlalchemy import text

def check_database():
    print("--- CONNECTING TO DATABASE ---")
    session = SessionLocal()
    
    try:
        # 1. Check Users
        print("\n--- USERS ---")
        users = session.query(User).all()
        if not users:
            print("No users found.")
        for u in users:
            print(f"ID: {u.id} | Name: {u.name} | Role: {u.role} | Email: {u.email}")

        # 2. Check Projects
        print("\n--- PROJECTS ---")
        projects = session.query(Project).all()
        if not projects:
            print("No projects found.")
        for p in projects:
            manager_name = p.manager.name if p.manager else "None"
            print(f"ID: {p.id} | Name: {p.name} | Status: {p.status} | Manager: {manager_name}")

        # 3. Check Tasks
        print("\n--- TASKS ---")
        tasks = session.query(Task).all()
        if not tasks:
            print("No tasks found.")
        for t in tasks:
            assignee = t.assigned_user.name if t.assigned_user else "Unassigned"
            project = t.project.name if t.project else "No Project"
            print(f"ID: {t.id} | Title: {t.title} | Status: {t.status} | Project: {project} | Assigned To: {assignee}")

        # 4. Raw Table Count (to verify everything)
        print("\n--- TABLE COUNTS ---")
        with engine.connect() as connection:
            tables = ["users", "projects", "tasks", "task_comments"]
            for table in tables:
                try:
                    count = connection.execute(text(f"SELECT COUNT(*) FROM {table}")).scalar()
                    print(f"{table}: {count} rows")
                except Exception as e:
                    print(f"{table}: Error querying ({e})")

    except Exception as e:
        print(f"Error reading database: {e}")
    finally:
        session.close()

if __name__ == "__main__":
    check_database()
