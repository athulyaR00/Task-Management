from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError

# Try localhost
url = "mssql+pyodbc://localhost\\SQLEXPRESS/PromanageDB?driver=ODBC+Driver+17+for+SQL+Server&trusted_connection=yes"
engine = create_engine(url)

print(f"Testing {url}...")
try:
    with engine.connect() as conn:
        print("Connected successfully!")
except Exception as e:
    print(f"Failed: {e}")

# Try dot
url = "mssql+pyodbc://.\\SQLEXPRESS/PromanageDB?driver=ODBC+Driver+17+for+SQL+Server&trusted_connection=yes"
engine = create_engine(url)

print(f"Testing {url}...")
try:
    with engine.connect() as conn:
        print("Connected successfully!")
except Exception as e:
    print(f"Failed: {e}")
