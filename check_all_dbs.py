import sqlite3
import os

db_paths = [
    'Backend/proManage.db',
    'Backend/pro_manage.db',
    'proManage.db',
    'pro_manage.db'
]

for db_path in db_paths:
    print(f"--- Checking {db_path} ---")
    if not os.path.exists(db_path):
        print("File does not exist.")
        continue
        
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='tickets'")
        if cursor.fetchone()[0] == 0:
            print("Table 'tickets' does NOT exist.")
        else:
            print("Table 'tickets' EXISTS.")
            cursor.execute("PRAGMA table_info(tickets)")
            columns = cursor.fetchall()
            found_rating = False
            for col in columns:
                if col[1] == 'rating':
                    found_rating = True
            
            if found_rating:
                print("Column 'rating' EXISTS.")
            else:
                print("Column 'rating' does NOT exist.")
                
            # Check row count
            cursor.execute("SELECT count(*) FROM tickets")
            print(f"Row count: {cursor.fetchone()[0]}")
            
        conn.close()
    except Exception as e:
        print(f"Error: {e}")
    print("\n")
