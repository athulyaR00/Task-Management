from sqlalchemy import inspect
from db import engine

def check_db():
    print("Connecting...")
    insp = inspect(engine)
    print("Tables:", insp.get_table_names())
    print("Done.")

if __name__ == "__main__":
    check_db()
