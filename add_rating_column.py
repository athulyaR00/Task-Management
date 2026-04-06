import sqlite3

try:
    conn = sqlite3.connect('proManage.db')
    cursor = conn.cursor()
    
    # Check if column exists first
    cursor.execute("PRAGMA table_info(tickets)")
    columns = cursor.fetchall()
    found = False
    for col in columns:
        if col[1] == 'rating':
            found = True
            break
            
    if not found:
        print("Adding rating column to tickets table...")
        # Add rating column, default to None or 0. Let's make it nullable.
        cursor.execute("ALTER TABLE tickets ADD COLUMN rating INTEGER")
        conn.commit()
        print("Column added successfully.")
    else:
        print("Rating column already exists.")
        
    conn.close()
except Exception as e:
    print(f"Error: {e}")
