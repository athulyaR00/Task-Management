import requests

API_URL = "http://127.0.0.1:8001"

def run():
    print("Resetting DB...")
    try:
        requests.post(f"{API_URL}/reset-db")
    except Exception as e:
        print(f"Error resetting DB: {e}")
        return

    print("Creating Users...")
    users = [
        {"name": "Admin User", "email": "admin@promanage.com", "password": "admin123", "role": "admin"},
        {"name": "Manager User", "email": "manager@promanage.com", "password": "manager123", "role": "manager"},
        {"name": "Member User", "email": "member@promanage.com", "password": "member123", "role": "member"}
    ]

    created_users = {}
    for u in users:
        res = requests.post(f"{API_URL}/register/", json=u)
        if res.status_code == 200:
            data = res.json()
            created_users[u['role']] = data['id']
            print(f"Created {u['role']}: {u['email']}")
        else:
            print(f"Failed to create {u['role']}: {res.text}")

    print("Creating Project...")
    if 'manager' in created_users:
        project = {
            "name": "Internal Portal",
            "description": "Internal management portal",
            "status": "In Progress",
            "deadline": "2024-12-31",
            "manager_id": created_users['manager']
        }
        res = requests.post(f"{API_URL}/projects/", json=project)
        if res.status_code == 200:
            print("Project created successfully.")
        else:
            print(f"Failed to create project: {res.text}")

if __name__ == "__main__":
    run()
