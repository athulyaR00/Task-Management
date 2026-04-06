import requests

API_URL = "http://127.0.0.1:8001"

def test_endpoints():
    print("Testing /projects/ endpoint...")
    try:
        response = requests.get(f"{API_URL}/projects/")
        print(f"Status Code: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"Projects found: {len(data)}")
            print(data)
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Request failed: {e}")

if __name__ == "__main__":
    test_endpoints()
