# Credit-Based Accounting and Cheque Management System - Backend

## Getting Started

### 1. Requirements
Ensure you have Python 3 installed. Install the required packages via pip:
```bash
pip install Flask Flask-CORS requests Werkzeug
```

### 2. Initialize the Database
Before running the application, initialize the SQLite database. This creates the required `credit_system.db` file and populates default users.
```bash
python init_db.py
```
*Note: The default credentials are:*
- **Admin**: `admin` / `admin123`
- **Accountant**: `accountant` / `acc123`

### 3. Run the Server
Start the Flask development server:
```bash
python app.py
```
The server will be available at `http://127.0.0.1:5000/`.

---

## Testing Examples (Sample JSON)

You can use Postman, cURL, or ThunderClient to test the API. Important: All protected endpoints require a Bearer token in the `Authorization` header (`Authorization: Bearer <token_string>`).

### Authentication
**POST /login**
```json
{
  "username": "admin",
  "password": "admin123"
}
```
*(Copy the generated "token" for subsequent API calls)*

### Customers
**POST /customers**
```json
{
  "name": "Kamal Perera",
  "phone": "+94771234567",
  "address": "Colombo, Sri Lanka"
}
```

### Products
**POST /products**
```json
{
  "name": "Cotton Fabric (Red) - 1 Roll",
  "price": 5000.00,
  "stock_quantity": 100
}
```

### Invoices
**POST /create-invoice**
```json
{
  "customer_id": 1,
  "due_date": "2026-03-25",
  "items": [
    {
      "product_id": 1,
      "quantity": 2
    }
  ]
}
```

### Payments
**POST /add-payment (Cash or Bank Transfer)**
```json
{
  "invoice_id": 1,
  "payment_type": "Cash",
  "amount": 5000.00
}
```

**POST /add-cheque**
```json
{
  "invoice_id": 1,
  "amount": 5000.00,
  "cheque_details": {
    "cheque_number": "CHQ-987654",
    "bank": "Commercial Bank",
    "issue_date": "2026-02-28",
    "due_date": "2026-03-15"
  }
}
```

### Cheque Management
**PUT /update-cheque-status**
```json
{
  "cheque_id": 1,
  "status": "Cleared"
}
```

**GET /check-overdue-cheques**
*(No body required. Scans and updates cheques past their due_date to 'Overdue')*

### Automated Reminders
**POST /send-reminder/1**
```json
{
  "message": "Dear Kamal, your cheque CHQ-987654 is overdue. Please deposit the required funds."
}
```

### Dashboard Analytics
**GET /dashboard**
*(No body required. Returns total aggregate statistics globally computed)*

---

## Viva Presentation Summary

**Project Title:** Developing a Credit-Based Accounting and Cheque Management System with SMS Reminders  

**1. System Architecture:**
The backend is mapped to a **Modular Architectural Pattern**. Separation of concerns represents the core structure. 
* `app.py` operates exclusively on translating HTTP request routing and serializing JSON payloads.
* Components enclosed inside the `services/` directory encapsulate scalable business rules (e.g., deducting stock when creating an invoice or aggregating balances dynamically).
* `database.py` establishes a persistence layer using Python's DB-API via SQLite, which facilitates simplified plug-and-play installation suitable for standalone retail environments.

**2. Key Functional Logic:**
- **Invoices & Real-time Stock Sync:** Spawning an invoice triggers an atomic transaction that registers the invoice summary, indexes the respective linked items, and reliably subtracts exact quantities from existing product inventories.
- **Dynamic Payment Handling:** Inbound payments seamlessly reduce an associated invoice matrix’s outstanding balance, pivoting the invoice label dynamically to "Partial" or "Paid".
- **Advanced Cheque Tracking:** A decoupled state model registers post-dated cheques linked to specific invoices. A specialized cron-ready endpoint (`/check-overdue-cheques`) sweeps for cheques trailing their due-date mapping them implicitly to "Overdue" status, enforcing direct financial alerts.
- **Microservices Abstraction:** An isolated abstraction layer (`sms.py`) serves as the medium to execute asynchronous outbound operations querying Text.lk API endpoints—isolating text transmission logic while enforcing system-bound SMS log audit trails.

**3. Security Implementations:**
Datastore records maintain zero decipherable passwords; credentials securely rest securely hashed leveraging the standardized WSGI utility `Werkzeug`. Administrative routing interfaces accurately parse internal assertions employing custom execution decorators (`@requires_auth` & `@require_admin`), achieving hardened Role-Based Access Control configurations.
