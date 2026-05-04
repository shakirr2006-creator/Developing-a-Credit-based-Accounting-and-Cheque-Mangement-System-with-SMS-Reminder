from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
import sqlite3
from werkzeug.security import generate_password_hash, check_password_hash

from database import close_connection, query_db, execute_db
from auth import requires_auth, require_admin
import services.invoice_service as invoice_service
import services.payment_service as payment_service
import services.cheque_service as cheque_service
import services.dashboard_service as dashboard_service
from sms import send_sms

app = Flask(__name__)
CORS(app)

# Register the teardown to close DB connection
app.teardown_appcontext(close_connection)

@app.route('/login', methods=['POST'])
def login():
    """ Authenticate user and return a base64 mock token """
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({"error": "Username and password required"}), 400
        
    user = query_db('SELECT * FROM users WHERE username = ?', (username,), one=True)
    if user and check_password_hash(user['password_hash'], password):
        # Generate a mock token by base64 encoding the username
        token = base64.b64encode(username.encode('utf-8')).decode('utf-8')
        return jsonify({"message": "Login successful", "token": token, "role": user['role']}), 200
    
    return jsonify({"error": "Invalid credentials"}), 401

@app.route('/users', methods=['POST'])
@requires_auth
@require_admin
def create_user():
    """ Create a new user (Admin only) """
    data = request.json
    try:
        username = data['username']
        password = data['password']
        role = data['role']
        
        password_hash = generate_password_hash(password)
        user_id = execute_db(
            "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
            (username, password_hash, role)
        )
        return jsonify({"message": "User created", "user_id": user_id}), 201
    except sqlite3.IntegrityError:
        return jsonify({"error": "Username already exists"}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/customers', methods=['POST'])
@requires_auth
def add_customer():
    data = request.json
    try:
        name = data['name']
        phone = data['phone']
        address = data.get('address', '')
        
        customer_id = execute_db(
            "INSERT INTO customers (name, phone, address) VALUES (?, ?, ?)",
            (name, phone, address)
        )
        return jsonify({"message": "Customer added", "customer_id": customer_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/customers', methods=['GET'])
@requires_auth
def get_customers():
    customers = query_db("SELECT * FROM customers WHERE deleted = 0")
    return jsonify([dict(c) for c in customers]), 200

@app.route('/customers/<int:customer_id>', methods=['DELETE'])
@requires_auth
def delete_customer(customer_id):
    try:
        execute_db("UPDATE customers SET deleted = 1 WHERE id = ?", (customer_id,))
        return jsonify({"message": "Customer deleted"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/recycle/customers', methods=['GET'])
@requires_auth
def get_deleted_customers():
    customers = query_db("SELECT * FROM customers WHERE deleted = 1")
    return jsonify([dict(c) for c in customers]), 200

@app.route('/recycle/customers/<int:customer_id>/restore', methods=['POST'])
@requires_auth
def restore_customer(customer_id):
    try:
        execute_db("UPDATE customers SET deleted = 0 WHERE id = ?", (customer_id,))
        return jsonify({"message": "Customer restored"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/customers/<int:customer_id>', methods=['PUT'])
@requires_auth
def update_customer(customer_id):
    data = request.json
    try:
        name = data.get('name')
        phone = data.get('phone')
        address = data.get('address')
        
        if not name or not phone:
            return jsonify({"error": "Name and phone are required"}), 400
            
        execute_db(
            "UPDATE customers SET name = ?, phone = ?, address = ? WHERE id = ?",
            (name, phone, address, customer_id)
        )
        return jsonify({"message": "Customer updated successfully"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/products', methods=['POST'])
@requires_auth
def add_product():
    data = request.json
    try:
        name = data['name']
        price = float(data['price'])
        stock_quantity = int(data.get('stock_quantity', 0))
        
        product_id = execute_db(
            "INSERT INTO products (name, price, stock_quantity) VALUES (?, ?, ?)",
            (name, price, stock_quantity)
        )
        return jsonify({"message": "Product added", "product_id": product_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/products', methods=['GET'])
@requires_auth
def get_products():
    products = query_db("SELECT * FROM products WHERE deleted = 0")
    return jsonify([dict(p) for p in products]), 200

@app.route('/products/<int:product_id>', methods=['DELETE'])
@requires_auth
def delete_product(product_id):
    try:
        execute_db("UPDATE products SET deleted = 1 WHERE id = ?", (product_id,))
        return jsonify({"message": "Product deleted"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/recycle/products', methods=['GET'])
@requires_auth
def get_deleted_products():
    products = query_db("SELECT * FROM products WHERE deleted = 1")
    return jsonify([dict(p) for p in products]), 200

@app.route('/recycle/products/<int:product_id>/restore', methods=['POST'])
@requires_auth
def restore_product(product_id):
    try:
        execute_db("UPDATE products SET deleted = 0 WHERE id = ?", (product_id,))
        return jsonify({"message": "Product restored"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/create-invoice', methods=['POST'])
@requires_auth
def create_invoice_route():
    data = request.json
    customer_id = data.get('customer_id')
    items = data.get('items')
    invoice_date = data.get('invoice_date') # New
    
    if not customer_id or not items:
        return jsonify({"error": "Missing required fields"}), 400
        
    result = invoice_service.create_invoice(customer_id, items, invoice_date)
    if result.get("success"):
        return jsonify(result), 201
    else:
        return jsonify(result), 400

@app.route('/invoices/<int:invoice_id>', methods=['GET'])
@requires_auth
def get_invoice_route(invoice_id):
    invoice = invoice_service.get_invoice(invoice_id)
    if invoice:
        return jsonify(invoice), 200
    return jsonify({"error": "Invoice not found"}), 404

@app.route('/invoices/<int:invoice_id>', methods=['PUT'])
@requires_auth
def update_invoice_route(invoice_id):
    data = request.json
    result = invoice_service.update_invoice(
        invoice_id, 
        customer_id=data.get('customer_id'), 
        invoice_date=data.get('invoice_date'),
        items=data.get('items')
    )
    if result.get("success"):
        return jsonify(result), 200
    return jsonify(result), 400

@app.route('/products/<int:product_id>', methods=['PUT'])
@requires_auth
def update_product(product_id):
    data = request.json
    try:
        name = data.get('name')
        price = data.get('price')
        stock = data.get('stock_quantity')
        
        execute_db(
            "UPDATE products SET name = ?, price = ?, stock_quantity = ? WHERE id = ?",
            (name, price, stock, product_id)
        )
        return jsonify({"message": "Product updated"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route('/payments/<int:payment_id>', methods=['GET'])
@requires_auth
def get_payment(payment_id):
    payment = query_db('''
        SELECT p.*, c.name as customer_name, c.phone as customer_phone, c.address as customer_address, p.invoice_id
        FROM payments p
        JOIN invoices i ON p.invoice_id = i.id
        JOIN customers c ON i.customer_id = c.id
        WHERE p.id = ? AND p.deleted = 0
    ''', (payment_id,), one=True)
    if not payment:
        return jsonify({"error": "Payment not found"}), 404
    return jsonify(dict(payment)), 200

@app.route('/payments/<int:payment_id>', methods=['PUT'])
@requires_auth
def update_payment_route(payment_id):
    data = request.json
    result = payment_service.update_payment(
        payment_id, 
        new_amount=data.get('amount'), 
        payment_date=data.get('payment_date'),
        payment_type=data.get('payment_type'),
        cheque_details=data.get('cheque_details'),
        new_invoice_id=data.get('invoice_id')
    )
    if result.get("success"):
        return jsonify(result), 200
    return jsonify(result), 400

@app.route('/payments/<int:payment_id>', methods=['DELETE'])
@requires_auth
def delete_payment_route(payment_id):
    result = payment_service.delete_payment(payment_id)
    if result.get("success"):
        return jsonify(result), 200
    return jsonify(result), 400

@app.route('/recycle/payments', methods=['GET'])
@requires_auth
def get_deleted_payments_route():
    payments = payment_service.get_deleted_payments()
    return jsonify(payments), 200

@app.route('/recycle/payments/<int:payment_id>/restore', methods=['POST'])
@requires_auth
def restore_payment_route(payment_id):
    result = payment_service.restore_payment(payment_id)
    if result.get("success"):
        return jsonify(result), 200
    return jsonify(result), 400

@app.route('/invoices', methods=['GET'])
@requires_auth
def get_invoices():
    invoices = query_db("""
        SELECT i.*, c.name as customer_name 
        FROM invoices i 
        JOIN customers c ON i.customer_id = c.id
        WHERE i.deleted = 0
        ORDER BY i.invoice_date DESC
    """)
    return jsonify([dict(i) for i in invoices]), 200

@app.route('/invoices/<int:invoice_id>', methods=['DELETE'])
@requires_auth
def delete_invoice_route(invoice_id):
    result = invoice_service.delete_invoice(invoice_id)
    if result.get("success"):
        return jsonify(result), 200
    return jsonify(result), 400

@app.route('/recycle/invoices', methods=['GET'])
@requires_auth
def get_deleted_invoices_route():
    invoices = invoice_service.get_deleted_invoices()
    return jsonify(invoices), 200

@app.route('/recycle/invoices/<int:invoice_id>/restore', methods=['POST'])
@requires_auth
def restore_invoice_route(invoice_id):
    result = invoice_service.restore_invoice(invoice_id)
    if result.get("success"):
        return jsonify(result), 200
    return jsonify(result), 400

@app.route('/invoices/debug/<int:invoice_id>', methods=['GET'])
@requires_auth
def get_invoice_by_id(invoice_id):  # debug route

    print(f"\n=== INVOICE ENDPOINT DEBUG ({invoice_id}) ===")
    
    # Get invoice with customer details
    invoice = query_db("""
        SELECT i.id, i.customer_id, i.total_amount, i.paid_amount, i.balance, i.status, i.invoice_date, i.due_date,
               c.name as customer_name, c.phone, c.address 
        FROM invoices i 
        LEFT JOIN customers c ON i.customer_id = c.id
        WHERE i.id = ?
    """, (invoice_id,), one=True)
    
    if not invoice:
        print(f"Invoice {invoice_id} not found")
        return jsonify({"error": "Invoice not found"}), 404
    
    # Debug: Print what we got from the query
    print(f"Invoice query result: {dict(invoice) if invoice else 'None'}")
    
    # Get invoice items with product details
    items = query_db("""
        SELECT it.id, it.invoice_id, it.product_id, it.quantity, it.price, p.name as product_name
        FROM invoice_items it
        LEFT JOIN products p ON it.product_id = p.id
        WHERE it.invoice_id = ?
    """, (invoice_id,))
    
    print(f"Items query result count: {len(items)}")
    
    # Build response data
    data = {}
    data['id'] = invoice['id']
    data['customer_id'] = invoice['customer_id']
    data['customer_name'] = invoice.get('customer_name') or "VALUED CUSTOMER"
    data['phone'] = invoice.get('phone') or ""
    data['address'] = invoice.get('address') or "No address provided"
    data['total_amount'] = invoice['total_amount']
    data['paid_amount'] = invoice['paid_amount']
    data['balance'] = invoice['balance']
    data['status'] = invoice['status']
    data['invoice_date'] = invoice['invoice_date']
    data['due_date'] = invoice['due_date']
    
    print(f"Customer name extracted: {data['customer_name']}")
    
    # Format items with product names
    data['items'] = []
    for item in items:
        item_dict = {
            'id': item['id'],
            'invoice_id': item['invoice_id'],
            'product_id': item['product_id'],
            'quantity': item['quantity'],
            'price': item['price'],
            'product_name': item.get('product_name') or "Product Item"
        }
        print(f"  Item: {item_dict['product_name']}")
        data['items'].append(item_dict)
    
    print(f"Response being returned with {len(data['items'])} items\n")
        
    return jsonify(data), 200

@app.route('/add-payment', methods=['POST'])
@requires_auth
def add_payment_route():
    data = request.json
    invoice_id = data.get('invoice_id')
    payment_type = data.get('payment_type')
    amount = float(data.get('amount', 0))
    cheque_details = data.get('cheque_details')  
    payment_date = data.get('payment_date')
    
    if not invoice_id or not payment_type or amount <= 0:
        return jsonify({"error": "Invalid payment details"}), 400
        
    result = payment_service.add_payment(invoice_id, payment_type, amount, cheque_details, payment_date)
    if result.get("success"):
        return jsonify(result), 201
    else:
        return jsonify(result), 400

@app.route('/add-cheque', methods=['POST'])
@requires_auth
def add_cheque_route():
    """ Dedicated endpoint to add a cheque payment. """
    data = request.json
    invoice_id = data.get('invoice_id')
    amount = float(data.get('amount', 0))
    cheque_details = data.get('cheque_details')
    payment_date = data.get('payment_date')
    
    if not cheque_details:
        return jsonify({"error": "Cheque details missing"}), 400
        
    # ensure payment_type stored consistently as 'Cheque'
    result = payment_service.add_payment(invoice_id, 'Cheque', amount, cheque_details, payment_date)
    if result.get('success'):
        return jsonify(result), 201
    return jsonify(result), 400

@app.route('/update-cheque-status', methods=['PUT'])
@requires_auth
def update_cheque_status_route():
    data = request.json
    cheque_id = data.get('cheque_id')
    status = data.get('status')
    
    if not cheque_id or not status:
        return jsonify({"error": "Cheque ID and status are required"}), 400
        
    result = cheque_service.update_cheque_status(cheque_id, status)
    if result.get("success"):
        return jsonify(result), 200
    else:
        return jsonify(result), 400

@app.route('/check-overdue-cheques', methods=['GET'])
@requires_auth
def check_overdue_cheques_route():
    result = cheque_service.check_overdue_cheques()
    if result.get("success"):
        return jsonify(result), 200
    return jsonify(result), 500

@app.route('/send-reminder/<int:customer_id>', methods=['POST'])
@requires_auth
def send_reminder_route(customer_id):
    customer = query_db("SELECT * FROM customers WHERE id = ?", (customer_id,), one=True)
    if not customer:
        return jsonify({"error": "Customer not found"}), 404
        
    data = request.json or {}
    
    balance_row = query_db("SELECT SUM(balance) as total FROM invoices WHERE customer_id = ?", (customer_id,), one=True)
    total_balance = balance_row['total'] if balance_row and balance_row['total'] else 0.0
    
    default_msg = f"Dear {customer['name']}, you have an outstanding balance of Rs.{total_balance}. Please make a payment soon."
    message = data.get('message', default_msg)
    
    success, status = send_sms(customer_id, customer['phone'], message)
    if success:
        return jsonify({"message": "Reminder sent", "status": status}), 200
    else:
        return jsonify({"error": "Failed to send reminder", "status": status}), 500

@app.route('/payments', methods=['GET'])
@requires_auth
def get_all_payments_route():
    payments = query_db('''
        SELECT p.*, i.customer_id, c.name as customer_name, i.total_amount, i.balance,
               ch.cheque_number, ch.bank, ch.issue_date, ch.due_date, ch.status
        FROM payments p
        JOIN invoices i ON p.invoice_id = i.id
        JOIN customers c ON i.customer_id = c.id
        LEFT JOIN cheques ch ON p.id = ch.payment_id
        WHERE p.deleted = 0
        ORDER BY p.payment_date DESC
    ''')
    return jsonify([dict(p) for p in payments]), 200

@app.route('/cheques', methods=['GET'])
@requires_auth
def get_all_cheques_route():
    cheques = query_db('''
        SELECT ch.*, p.amount, p.payment_date, i.id as invoice_id, c.name as customer_name
        FROM cheques ch
        JOIN payments p ON ch.payment_id = p.id
        JOIN invoices i ON p.invoice_id = i.id
        JOIN customers c ON i.customer_id = c.id
        WHERE p.deleted = 0
        ORDER BY ch.due_date ASC
    ''')
    return jsonify([dict(ch) for ch in cheques]), 200

@app.route('/customers/<int:customer_id>/records', methods=['GET'])
@requires_auth
def get_customer_records_route(customer_id):
    customer = query_db("SELECT * FROM customers WHERE id = ?", (customer_id,), one=True)
    if not customer:
        return jsonify({"error": "Customer not found"}), 404
        
    invoices = query_db("SELECT * FROM invoices WHERE customer_id = ? AND deleted = 0 ORDER BY invoice_date DESC", (customer_id,))
    
    payments = query_db('''
        SELECT p.*, i.id as invoice_id 
        FROM payments p
        JOIN invoices i ON p.invoice_id = i.id
        WHERE i.customer_id = ? AND p.deleted = 0
        ORDER BY p.payment_date DESC
    ''', (customer_id,))
    
    cheques = query_db('''
        SELECT ch.*, p.amount, i.id as invoice_id, p.payment_date
        FROM cheques ch
        JOIN payments p ON ch.payment_id = p.id
        JOIN invoices i ON p.invoice_id = i.id
        WHERE i.customer_id = ?
        ORDER BY ch.due_date ASC
    ''', (customer_id,))
    
    sms_logs = query_db("SELECT * FROM sms_logs WHERE customer_id = ? ORDER BY sent_at DESC", (customer_id,))
    
    return jsonify({
        "customer": dict(customer),
        "invoices": [dict(i) for i in invoices],
        "payments": [dict(p) for p in payments],
        "cheques": [dict(c) for c in cheques],
        "sms_logs": [dict(s) for s in sms_logs]
    }), 200

@app.route('/dashboard', methods=['GET'])
@requires_auth
def dashboard_route():
    stats = dashboard_service.get_dashboard_stats()
    return jsonify(stats), 200

@app.route('/invoices/overdue', methods=['GET'])
@requires_auth
def get_overdue_invoices_route():
    days = request.args.get('days', default=90, type=int)
    overdue_invoices = invoice_service.get_overdue_invoices(days)
    return jsonify(overdue_invoices), 200

@app.route('/send-bulk-sms', methods=['POST'])
@requires_auth
def send_bulk_sms_route():
    data = request.json or {}
    message = data.get('message')
    if not message:
        return jsonify({"error": "Message content is required"}), 400
        
    customers = query_db("SELECT id, phone, name FROM customers")
    results = []
    
    for customer in customers:
        success, status = send_sms(customer['id'], customer['phone'], message)
        results.append({
            "customer_id": customer['id'],
            "name": customer['name'],
            "success": success,
            "status": status
        })
        
    sent_count = sum(1 for r in results if r['success'])
    return jsonify({
        "message": f"Bulk SMS process complete. Sent to {sent_count}/{len(customers)} customers.",
        "results": results
    }), 200

@app.route('/sms-logs', methods=['GET'])
@requires_auth
def get_all_sms_logs_route():
    """Fetch all SMS logs with customer information."""
    sms_logs = query_db("""
        SELECT s.id, s.customer_id, s.message, s.status, s.sent_at, c.name as customer_name, c.phone
        FROM sms_logs s
        LEFT JOIN customers c ON s.customer_id = c.id
        ORDER BY s.sent_at DESC
    """)
    return jsonify([dict(log) for log in sms_logs]), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)
