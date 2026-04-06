from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# DATABASE_URL = "mssql+pyodbc://@LAPTOP-J6NMRGG7\\SQLEXPRESS/PromanageDB?driver=ODBC+Driver+17+for+SQL+Server&trusted_connection=yes"
DATABASE_URL = "sqlite:///./proManage.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine)

Base = declarative_base()
