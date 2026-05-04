import requests

def test_login():
    url = "http://127.0.0.1:5000/login"
    payload = {
        "username": "admin",
        "password": "admin123"
    }
    try:
        response = requests.post(url, json=payload)
        if response.status_code == 200:
            print("Login successful!")
            print("Token:", response.json().get("token"))
        else:
            print(f"Login failed with status code: {response.status_code}")
            print("Response:", response.text)
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    test_login()
