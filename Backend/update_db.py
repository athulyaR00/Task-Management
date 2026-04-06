import sqlite3

DB_FILENAMES = ["proManage.db", "promanage.db"]

def add_ticket_preferred_contact_column():
    for db_file in DB_FILENAMES:
        try:
            conn = sqlite3.connect(db_file)
            cursor = conn.cursor()
            cursor.execute("ALTER TABLE tickets ADD COLUMN preferred_contact_method VARCHAR(50)")
            conn.commit()
            print(f"Column preferred_contact_method added successfully in {db_file}.")
        except Exception as e:
            print(f"Error in {db_file} (maybe column exists): {e}")
        finally:
            conn.close()


def add_user_performance_mark_column():
    for db_file in DB_FILENAMES:
        try:
            conn = sqlite3.connect(db_file)
            cursor = conn.cursor()
            cursor.execute("ALTER TABLE users ADD COLUMN performance_mark FLOAT DEFAULT 0.0")
            cursor.execute("UPDATE users SET performance_mark = 0.0 WHERE performance_mark IS NULL")
            conn.commit()
            print(f"Column performance_mark added successfully in {db_file}.")
        except Exception as e:
            print(f"Error in {db_file} (maybe column exists): {e}")
        finally:
            conn.close()


def add_task_created_at_column():
    for db_file in DB_FILENAMES:
        try:
            conn = sqlite3.connect(db_file)
            cursor = conn.cursor()
            cursor.execute("ALTER TABLE tasks ADD COLUMN created_at DATETIME")
            cursor.execute("UPDATE tasks SET created_at = DATE('now') WHERE created_at IS NULL")
            conn.commit()
            print(f"Column created_at added successfully in {db_file}.")
        except Exception as e:
            print(f"Error in {db_file} (maybe column exists): {e}")
        finally:
            conn.close()


if __name__ == "__main__":
    add_ticket_preferred_contact_column()
    add_user_performance_mark_column()
    add_task_created_at_column()