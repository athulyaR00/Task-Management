from db import engine
from sqlalchemy import text

def update_estimates_schema():
    print("Attempting to add missing columns to estimates table...")
    with engine.connect() as conn:
        try:
            # Add line_items
            conn.execute(text("ALTER TABLE estimates ADD line_items TEXT NULL"))
            print("Column 'line_items' added.")
        except Exception as e:
            print(f"Error adding line_items: {e}")

        try:
            # Add estimated_hours
            conn.execute(text("ALTER TABLE estimates ADD estimated_hours INTEGER NULL"))
            print("Column 'estimated_hours' added.")
        except Exception as e:
            print(f"Error adding estimated_hours: {e}")

        try:
            # Add tax
            conn.execute(text("ALTER TABLE estimates ADD tax FLOAT DEFAULT 0.0"))
            print("Column 'tax' added.")
        except Exception as e:
            print(f"Error adding tax: {e}")

        try:
            # Add converted_invoice_id
            conn.execute(text("ALTER TABLE estimates ADD converted_invoice_id INTEGER NULL"))
            print("Column 'converted_invoice_id' added.")
            conn.execute(text("ALTER TABLE estimates ADD CONSTRAINT FK_estimates_invoice FOREIGN KEY (converted_invoice_id) REFERENCES invoices(id)"))
            print("Foreign key constraint for converted_invoice_id added.")
        except Exception as e:
            print(f"Error adding converted_invoice_id: {e}")
            
        conn.commit()
        print("Schema update finished.")

if __name__ == "__main__":
    update_estimates_schema()
