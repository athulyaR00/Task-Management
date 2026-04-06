
import sqlite3
import os

db_path = r'c:\Users\ATHULYA RAMESH BABU\proManage\backend\proManage.db'

print(f"Checking database at: {db_path}")
if not os.path.exists(db_path):
    print("Database file does not exist!")
else:
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("PRAGMA table_info(tickets)")
        columns = cursor.fetchall()
        print("Columns in tickets table:")
        found = False
        for col in columns:
            print(col)
            if col[1] == 'rating':
                found = True
        
        if found:
            print("\nSUCCESS: 'rating' column found.")
        else:
            print("\nFAILURE: 'rating' column NOT found.")
            
        conn.close()
    except Exception as e:
        print(f"Error: {e}")
