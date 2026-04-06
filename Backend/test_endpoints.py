import requests
import sys

BASE_URL = "http://localhost:8001"

def test_endpoints():
    print("Testing Backend Endpoints...")
    
    # 1. Login as Manager
    print("\n1. Logging in as Manager...")
    login_data = {
        "email": "manager@promanage.com",
        "password": "manager123",
        "role": "manager"
    }
    try:
        r = requests.post(f"{BASE_URL}/login/", json=login_data)
        if r.status_code == 200:
            user = r.json()
            print(f"   Success! Logged in as {user['name']} (ID: {user['id']})")
            manager_id = user['id']
            # Verify no company field or it's gone/ignored
            if "company" in user:
                 print(f"   Note: 'company' field present in response: {user['company']}")
            else:
                 print("   'company' field correctly absent from response.")
        else:
            print(f"   Failed to login: {r.status_code} {r.text}")
            return
    except requests.exceptions.ConnectionError:
        print("   Failed to connect to backend. Is it running?")
        return

    # 2. Create Project (New Schema: No company, no client_id)
    print("\n2. Creating Project...")
    project_data = {
        "name": "Test Project Alpha",
        "description": "Created via Test Script",
        "status": "Not Started",
        "deadline": "2025-12-31",
        "manager_id": manager_id
    }
    r = requests.post(f"{BASE_URL}/projects/", json=project_data)
    if r.status_code == 200:
        proj = r.json()
        print(f"   Success! Created Project '{proj['name']}' (ID: {proj['id']})")
    else:
        print(f"   Failed to create project: {r.status_code} {r.text}")

    # 3. Create Ticket (Verify client_id removal)
    print("\n3. Creating Ticket...")
    ticket_data = {
        "subject": "Test Ticket",
        "status": "Open",
        "priority": "High"
        # No client_id
    }
    r = requests.post(f"{BASE_URL}/tickets/", json=ticket_data)
    if r.status_code == 200:
        ticket = r.json()
        print(f"   Success! Created Ticket '{ticket['subject']}' (ID: {ticket['id']})")
    else:
        print(f"   Failed to create ticket: {r.status_code} {r.text}")

    # 4. AI Command Test
    print("\n4. Testing AI Command (Advanced)...")
    ai_data = {
        "user_id": manager_id,
        "text": "project status Test Project Alpha"
    }
    r = requests.post(f"{BASE_URL}/ai-command/", json=ai_data)
    if r.status_code == 200:
        res = r.json()
        print(f"   AI Response: {res['message']}")
    else:
        print(f"   Failed AI command: {r.status_code} {r.text}")

if __name__ == "__main__":
    test_endpoints()
