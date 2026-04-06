from db import engine
from sqlalchemy import text

def add_client_id_column():
    print("Attempting to add client_id column to projects table...")
    with engine.connect() as conn:
        try:
            # Check if column exists first (MSSQL specific check could be added, but try/except is easier for now)
            conn.execute(text("ALTER TABLE projects ADD client_id INTEGER NULL"))
            print("Column 'client_id' added.")
            
            # Add Foreign Key constraint
            # Note: The constraint name FK_projects_client should be unique
            conn.execute(text("ALTER TABLE projects ADD CONSTRAINT FK_projects_client FOREIGN KEY (client_id) REFERENCES users(id)"))
            print("Foreign key constraint added.")
            
            conn.commit()
            print("Schema update successful.")
        except Exception as e:
            print(f"Error (might be already exists): {e}")

if __name__ == "__main__":
    add_client_id_column()
