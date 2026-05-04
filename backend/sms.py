import requests
from database import execute_db

TEXTLK_API_URL = "https://app.text.lk/api/v3/sms/send"
# CRITICAL: Replace 'YOUR_ACTUAL_API_KEY' with your valid token from the Text.lk dashboard.
TEXTLK_API_KEY = "4379|7r2FaAimoUUfkaGuKOfpzT4KGeWc3fAjgoKIuUhK9e893976"
TEXTLK_SENDER_ID = "TextLKDemo"

def send_sms(customer_id, phone, message):
    """
    Send an SMS using Text.lk REST API.
    Logs the attempt in the sms_logs table.
    """
    payload = {
        "recipient": phone,
        "sender_id": TEXTLK_SENDER_ID,
        "message": message
    }
    
    headers = {
        "Authorization": f"Bearer {TEXTLK_API_KEY}",
        "Content-Type": "application/json",
        "Accept": "application/json"
    }

    status = "Failed"
    try:
        # Prevent hanging during operations
        response = requests.post(TEXTLK_API_URL, json=payload, headers=headers, timeout=5)
        
        if response.status_code in [200, 201]:
            status = "Sent"
        else:
            status = f"Failed: {response.status_code} - {response.text}"
    except requests.exceptions.RequestException as e:
        status = f"Error: {str(e)}"
    
    # Log the SMS attempt
    execute_db(
        "INSERT INTO sms_logs (customer_id, message, status) VALUES (?, ?, ?)",
        (customer_id, message, status)
    )
    
    return status == "Sent", status
