
import sqlite3
import os

DB_FILE = "pro_manage.db"  # Assuming this is the db name, checking via ls later if needed, but usually it's in root or backend

def migrate():
    # Find db file
    db_path = "proManage.db" # Case sensitive match to db.py
    if not os.path.exists(db_path):
        print("DB not found in current dir, checking parent...")
        # Check standard locations
        if os.path.exists("../pro_manage.db"):
            db_path = "../pro_manage.db"
        elif os.path.exists("backend/pro_manage.db"):
             db_path = "backend/pro_manage.db"
        else:
            # Check if it uses a specific name from db.py
            # For now, let's assume standard sqlite
            pass

    print(f"Migrating {db_path}...")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    columns = [
        ("task_id", "INTEGER"),
        ("action", "VARCHAR(50)"),
        ("action_description", "VARCHAR(255)"),
        ("user_role", "VARCHAR(50)"),
        ("status_before", "VARCHAR(50)"),
        ("status_after", "VARCHAR(50)"),
        ("priority_before", "VARCHAR(50)"),
        ("priority_after", "VARCHAR(50)"),
        ("is_system_action", "BOOLEAN DEFAULT 0")
    ]
    
    for col, type_ in columns:
        try:
            cursor.execute(f"ALTER TABLE project_logs ADD COLUMN {col} {type_}")
            print(f"Added column {col}")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e):
                print(f"Column {col} already exists")
            else:
                print(f"Error adding {col}: {e}")
                
    conn.commit()
    conn.close()
    print("Migration complete.")

if __name__ == "__main__":
    migrate()
