import sqlite3

try:
    # Checking the file used in db.py
    conn = sqlite3.connect('proManage.db')
    cursor = conn.cursor()
    cursor.execute("PRAGMA table_info(tickets)")
    columns = cursor.fetchall()
    print("Columns in tickets table (proManage.db):")
    found_rating = False
    for col in columns:
        print(col)
        if col[1] == 'rating':
            found_rating = True
    
    if not found_rating:
        print("Rating column NOT found in tickets table.")
    else:
        print("Rating column FOUND in tickets table.")
        
    conn.close()
except Exception as e:
    print(f"Error: {e}")
