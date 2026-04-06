import requests

API_URL = "http://127.0.0.1:8001"

def test_dashboard_flow():
    print("1. Testing Login...")
    try:
        login_resp = requests.post(f"{API_URL}/login/", json={
            "email": "customer@example.com",
            "password": "customer123",
            "role": "Customer"
        })
        if login_resp.status_code != 200:
            print(f"Login failed: {login_resp.status_code} {login_resp.text}")
            return
        
        user = login_resp.json()
        user_id = user["id"]
        print(f"Login successful. User ID: {user_id}")
        
        print("\n2. Testing GET /projects/...")
        projects_resp = requests.get(f"{API_URL}/projects/")
        if projects_resp.status_code == 200:
            projects = projects_resp.json()
            print(f"Found {len(projects)} projects.")
            if len(projects) > 0:
                print(f"Sample Project: ID={projects[0]['id']} Name={projects[0]['name']}")
        else:
            print(f"Failed to get projects: {projects_resp.status_code}")

        print("\n3. Testing GET /tickets/...")
        tickets_resp = requests.get(f"{API_URL}/tickets/?user_id={user_id}&role=customer")
        if tickets_resp.status_code == 200:
            tickets = tickets_resp.json()
            print(f"Found {len(tickets)} tickets.")
        else:
            print(f"Failed to get tickets: {tickets_resp.status_code}")
            
    except Exception as e:
        print(f"Exception: {e}")

if __name__ == "__main__":
    test_dashboard_flow()
