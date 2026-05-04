from database import get_db

def create_invoice(customer_id, items, invoice_date=None):
    db = get_db()
    cursor = db.cursor()
    
    try:
        total_amount = 0.0
        
        # Calculate total and check stock
        for item in items:
            product_id = item['product_id']
            quantity = item['quantity']
            
            product = cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
            if not product:
                raise ValueError(f"Product ID {product_id} not found.")
            
            if product['stock_quantity'] < quantity:
                raise ValueError(f"Insufficient stock for product '{product['name']}'. Available: {product['stock_quantity']}")
            
            total_amount += product['price'] * quantity
        
        # Create invoice
        if invoice_date:
            cursor.execute("""
                INSERT INTO invoices (customer_id, total_amount, paid_amount, balance, status, invoice_date)
                VALUES (?, ?, ?, ?, 'Unpaid', ?)
            """, (customer_id, total_amount, 0, total_amount, invoice_date))
        else:
            cursor.execute("""
                INSERT INTO invoices (customer_id, total_amount, paid_amount, balance, status)
                VALUES (?, ?, ?, ?, 'Unpaid')
            """, (customer_id, total_amount, 0, total_amount))
        
        invoice_id = cursor.lastrowid
        
        # Insert items and deduct stock
        for item in items:
            product_id = item['product_id']
            quantity = item['quantity']
            product = cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
            price = product['price']
            
            cursor.execute("""
                INSERT INTO invoice_items (invoice_id, product_id, quantity, price)
                VALUES (?, ?, ?, ?)
            """, (invoice_id, product_id, quantity, price))
            
            cursor.execute("""
                UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?
            """, (quantity, product_id))
            
        db.commit()
        return {"success": True, "invoice_id": invoice_id, "total_amount": total_amount}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}

def update_invoice(invoice_id, customer_id=None, invoice_date=None, items=None):
    db = get_db()
    cursor = db.cursor()
    try:
        # 1. Update basic invoice details
        if customer_id or invoice_date:
            updates = []
            params = []
            if customer_id:
                updates.append("customer_id = ?")
                params.append(customer_id)
            if invoice_date:
                updates.append("invoice_date = ?")
                params.append(invoice_date)
            params.append(invoice_id)
            cursor.execute(f"UPDATE invoices SET {', '.join(updates)} WHERE id = ?", params)

        # 2. Update Invoice Items and Stock Reconciliation
        if items is not None:
            # A. Get old items to revert stock
            old_items = cursor.execute("SELECT product_id, quantity FROM invoice_items WHERE invoice_id = ?", (invoice_id,)).fetchall()
            for old_item in old_items:
                cursor.execute("UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?", 
                               (old_item['quantity'], old_item['product_id']))
            
            # B. Remove old items
            cursor.execute("DELETE FROM invoice_items WHERE invoice_id = ?", (invoice_id,))
            
            # C. Add new items and deduct stock
            total_amount = 0.0
            for item in items:
                product = cursor.execute("SELECT * FROM products WHERE id = ?", (item['product_id'],)).fetchone()
                if not product:
                    raise ValueError(f"Product ID {item['product_id']} not found.")
                
                # Check stock (now that old items are reverted)
                if product['stock_quantity'] < item['quantity']:
                    raise ValueError(f"Insufficient stock for product '{product['name']}'. Available: {product['stock_quantity']}")
                
                price = item.get('price', product['price'])
                cursor.execute("""
                    INSERT INTO invoice_items (invoice_id, product_id, quantity, price)
                    VALUES (?, ?, ?, ?)
                """, (invoice_id, item['product_id'], item['quantity'], price))
                
                cursor.execute("UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?", 
                               (item['quantity'], item['product_id']))
                total_amount += price * item['quantity']
            
            # D. Update invoice total and balance
            invoice = cursor.execute("SELECT paid_amount FROM invoices WHERE id = ?", (invoice_id,)).fetchone()
            paid_amount = invoice['paid_amount']
            new_balance = total_amount - paid_amount
            new_status = 'Paid' if new_balance <= 0 else ('Partial' if paid_amount > 0 else 'Unpaid')
            
            cursor.execute("""
                UPDATE invoices 
                SET total_amount = ?, balance = ?, status = ? 
                WHERE id = ?
            """, (total_amount, new_balance, new_status, invoice_id))

        db.commit()
        return {"success": True}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}

def get_overdue_invoices(days_threshold):
    # only non-deleted invoices
    threshold_str = f"-{days_threshold} days"
    query = """
        SELECT i.*, c.name as customer_name, c.phone as customer_phone
        FROM invoices i
        JOIN customers c ON i.customer_id = c.id
        WHERE i.balance > 0 
        AND i.deleted = 0
        AND i.invoice_date <= date('now', ?)
        ORDER BY i.invoice_date ASC
    """
    from database import query_db
    invoices = query_db(query, (threshold_str,))
    return [dict(inv) for inv in invoices]

def get_invoice(invoice_id):
    from database import query_db
    
    # Get invoice with customer details, ignoring deleted invoices
    invoice = query_db("""
        SELECT i.id, i.customer_id, i.total_amount, i.paid_amount, i.balance, 
               i.status, i.invoice_date, i.due_date,
               c.name as customer_name, c.phone, c.address
        FROM invoices i
        LEFT JOIN customers c ON i.customer_id = c.id
        WHERE i.id = ? AND i.deleted = 0
    """, (invoice_id,), one=True)
    
    if not invoice:
        return None
    
    # Get invoice items with product details
    items = query_db("""
        SELECT it.id, it.invoice_id, it.product_id, it.quantity, it.price,
               p.name as product_name
        FROM invoice_items it
        LEFT JOIN products p ON it.product_id = p.id
        WHERE it.invoice_id = ?
    """, (invoice_id,))
    
    # Build response object
    res = dict(invoice)
    
    # Ensure customer details are present
    res['customer_name'] = res.get('customer_name') or "Unknown Customer"
    res['phone'] = res.get('phone') or ""
    res['address'] = res.get('address') or ""
    
    # Format items with product names
    res['items'] = []
    for item in items:
        item_dict = dict(item)
        item_dict['product_name'] = item_dict.get('product_name') or "Product Item"
        res['items'].append(item_dict)
    
    return res


def delete_invoice(invoice_id):
    """Soft-delete an invoice by setting its deleted flag."""
    db = get_db()
    cursor = db.cursor()
    try:
        inv = cursor.execute("SELECT * FROM invoices WHERE id = ? AND deleted = 0", (invoice_id,)).fetchone()
        if not inv:
            raise ValueError("Invoice not found or already deleted.")
        cursor.execute("UPDATE invoices SET deleted = 1 WHERE id = ?", (invoice_id,))
        db.commit()
        return {"success": True}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}


def restore_invoice(invoice_id):
    db = get_db()
    cursor = db.cursor()
    try:
        inv = cursor.execute("SELECT * FROM invoices WHERE id = ? AND deleted = 1", (invoice_id,)).fetchone()
        if not inv:
            raise ValueError("Invoice not found or not deleted.")
        cursor.execute("UPDATE invoices SET deleted = 0 WHERE id = ?", (invoice_id,))
        db.commit()
        return {"success": True}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}


def get_deleted_invoices():
    from database import query_db
    invoices = query_db("""
        SELECT i.*, c.name as customer_name
        FROM invoices i
        JOIN customers c ON i.customer_id = c.id
        WHERE i.deleted = 1
        ORDER BY i.invoice_date DESC
    """)
    return [dict(inv) for inv in invoices]



def restore_invoice(invoice_id):
    db = get_db()
    cursor = db.cursor()
    inv = cursor.execute("SELECT * FROM invoices WHERE id = ? AND deleted = 1", (invoice_id,)).fetchone()
    if not inv:
        return {"success": False, "error": "Invoice not found or not deleted."}
    cursor.execute("UPDATE invoices SET deleted = 0 WHERE id = ?", (invoice_id,))
    db.commit()
    return {"success": True}


def get_deleted_invoices():
    from database import query_db
    invoices = query_db("""
        SELECT i.*, c.name as customer_name 
        FROM invoices i 
        JOIN customers c ON i.customer_id = c.id
        WHERE i.deleted = 1
        ORDER BY i.invoice_date DESC
    """)
    return [dict(inv) for inv in invoices]

