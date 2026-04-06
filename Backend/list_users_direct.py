import sqlite3

def list_users():
    try:
        conn = sqlite3.connect("proManage.db")
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, email, password, role FROM users")
        rows = cursor.fetchall()
        for row in rows:
            print(row)
        conn.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    list_users()
