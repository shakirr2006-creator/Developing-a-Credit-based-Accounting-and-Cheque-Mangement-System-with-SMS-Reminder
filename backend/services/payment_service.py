from database import get_db

def add_payment(invoice_id, payment_type, amount, cheque_details=None, payment_date=None):
    db = get_db()
    cursor = db.cursor()
    
    try:
        # normalize payment type for storage (consistent casing)
        pt_lower = str(payment_type).lower() if payment_type is not None else ''
        if 'cheque' in pt_lower:
            payment_type_norm = 'Cheque'
        elif 'cash' in pt_lower or 'transfer' in pt_lower:
            payment_type_norm = 'Cash'
        else:
            payment_type_norm = str(payment_type).title() if payment_type else ''

        # Check if invoice exists and has enough balance
        invoice = cursor.execute("SELECT * FROM invoices WHERE id = ?", (invoice_id,)).fetchone()
        if not invoice:
            raise ValueError("Invoice not found.")
            
        if amount <= 0:
            raise ValueError("Amount must be greater than zero.")
            
        if amount > invoice['balance']:
            raise ValueError(f"Payment amount ({amount}) exceeds invoice balance ({invoice['balance']}).")
        
        # Insert payment (store normalized payment type)
        if payment_date:
            cursor.execute("""
                INSERT INTO payments (invoice_id, payment_type, amount, payment_date)
                VALUES (?, ?, ?, ?)
            """, (invoice_id, payment_type_norm, amount, payment_date))
        else:
            cursor.execute("""
                INSERT INTO payments (invoice_id, payment_type, amount)
                VALUES (?, ?, ?)
            """, (invoice_id, payment_type_norm, amount))
        
        payment_id = cursor.lastrowid
        
        # Handle cheque logic
        if payment_type_norm.lower() == 'cheque':
            if not cheque_details:
                raise ValueError("Cheque details are required for cheque payments.")
            
            cursor.execute("""
                INSERT INTO cheques (payment_id, cheque_number, bank, issue_date, due_date, status)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (
                payment_id,
                cheque_details.get('cheque_number'),
                cheque_details.get('bank'),
                cheque_details.get('issue_date'),
                cheque_details.get('due_date'),
                cheque_details.get('status', 'Overdue')
            ))
            
        # Update invoice balance and status
        new_paid = invoice['paid_amount'] + amount
        new_balance = invoice['balance'] - amount
        new_status = 'Paid' if new_balance <= 0 else 'Partial'
        
        cursor.execute("""
            UPDATE invoices
            SET paid_amount = ?, balance = ?, status = ?
            WHERE id = ?
        """, (new_paid, new_balance, new_status, invoice_id))
        
        db.commit()
        return {"success": True, "payment_id": payment_id, "new_balance": new_balance, "invoice_status": new_status}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}
def delete_payment(payment_id):
    """Soft-delete a payment by marking its deleted flag and reverting the invoice balance.
    Cheque records are retained so the payment can be restored later."""
    db = get_db()
    cursor = db.cursor()
    try:
        payment = cursor.execute("SELECT * FROM payments WHERE id = ? AND deleted = 0", (payment_id,)).fetchone()
        if not payment:
            raise ValueError("Payment not found or already deleted.")
            
        invoice_id = payment['invoice_id']
        amount = payment['amount']
        
        # Revert invoice balance
        invoice = cursor.execute("SELECT * FROM invoices WHERE id = ?", (invoice_id,)).fetchone()
        new_paid = invoice['paid_amount'] - amount
        new_balance = invoice['balance'] + amount
        new_status = 'Partial' if new_paid > 0 else 'Unpaid'
        
        cursor.execute("UPDATE invoices SET paid_amount = ?, balance = ?, status = ? WHERE id = ?", 
                       (new_paid, new_balance, new_status, invoice_id))
        
        # Mark payment as deleted instead of removing
        cursor.execute("UPDATE payments SET deleted = 1 WHERE id = ?", (payment_id,))
        # also remove any associated cheque record(s)
        cursor.execute("DELETE FROM cheques WHERE payment_id = ?", (payment_id,))
        
        db.commit()
        return {"success": True}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}


def update_payment(payment_id, new_amount=None, payment_date=None, payment_type=None, cheque_details=None, new_invoice_id=None):
    db = get_db()
    cursor = db.cursor()
    try:
        payment = cursor.execute("SELECT * FROM payments WHERE id = ?", (payment_id,)).fetchone()
        if not payment:
            raise ValueError("Payment not found.")
            
        old_invoice_id = payment['invoice_id']
        old_amount = payment['amount']
        
        # 1. Handle Invoice Re-linking (Change from one invoice to another)
        target_invoice_id = new_invoice_id if new_invoice_id and new_invoice_id != old_invoice_id else old_invoice_id
        
        if new_invoice_id and new_invoice_id != old_invoice_id:
            # Revert old invoice
            old_inv = cursor.execute("SELECT * FROM invoices WHERE id = ?", (old_invoice_id,)).fetchone()
            reverted_paid = old_inv['paid_amount'] - old_amount
            reverted_bal = old_inv['balance'] + old_amount
            reverted_status = 'Partial' if reverted_paid > 0 else 'Unpaid'
            cursor.execute("UPDATE invoices SET paid_amount = ?, balance = ?, status = ? WHERE id = ?", 
                           (reverted_paid, reverted_bal, reverted_status, old_invoice_id))
            
            # Apply to new invoice (using old_amount first, then updating amount later if needed)
            new_inv = cursor.execute("SELECT * FROM invoices WHERE id = ?", (new_invoice_id,)).fetchone()
            if not new_inv:
                raise ValueError("Target invoice not found.")
            
            applied_paid = new_inv['paid_amount'] + old_amount
            applied_bal = new_inv['balance'] - old_amount
            applied_status = 'Paid' if applied_bal <= 0 else 'Partial'
            cursor.execute("UPDATE invoices SET paid_amount = ?, balance = ?, status = ? WHERE id = ?", 
                           (applied_paid, applied_bal, applied_status, new_invoice_id))
            
            # Update payment's invoice_id
            cursor.execute("UPDATE payments SET invoice_id = ? WHERE id = ?", (new_invoice_id, payment_id))

        # 2. Update Payment Record Details
        updates = []
        params = []
        if new_amount is not None:
            updates.append("amount = ?")
            params.append(new_amount)
        if payment_date:
            updates.append("payment_date = ?")
            params.append(payment_date)
        if payment_type:
            updates.append("payment_type = ?")
            params.append(payment_type)
            
        if updates:
            params.append(payment_id)
            cursor.execute(f"UPDATE payments SET {', '.join(updates)} WHERE id = ?", params)

        # 3. Handle Amount Difference (if amount changed, whether or not invoice changed)
        if new_amount is not None and new_amount != old_amount:
            diff = new_amount - old_amount
            # Use target_invoice_id (could be the same or the newly linked one)
            active_inv = cursor.execute("SELECT * FROM invoices WHERE id = ?", (target_invoice_id,)).fetchone()
            
            # Check if additional amount is valid for the (new) invoice balance
            if diff > active_inv['balance'] and diff > 0:
                 raise ValueError("Updated amount exceeds remaining balance.")
            
            final_paid = active_inv['paid_amount'] + diff
            final_bal = active_inv['balance'] - diff
            final_status = 'Paid' if final_bal <= 0 else ('Partial' if final_paid > 0 else 'Unpaid')
            
            cursor.execute("UPDATE invoices SET paid_amount = ?, balance = ?, status = ? WHERE id = ?", 
                           (final_paid, final_bal, final_status, target_invoice_id))

        # 4. Handle Cheque Details
        current_type = payment_type if payment_type else payment['payment_type']
        if current_type.lower() == 'cheque':
            if cheque_details:
                cheque = cursor.execute("SELECT * FROM cheques WHERE payment_id = ?", (payment_id,)).fetchone()
                if cheque:
                    ch_updates = []
                    ch_params = []
                    for k in ['cheque_number', 'bank', 'issue_date', 'due_date', 'status']:
                        if k in cheque_details:
                            ch_updates.append(f"{k} = ?")
                            ch_params.append(cheque_details[k])
                    
                    if ch_updates:
                        ch_params.append(payment_id)
                        cursor.execute(f"UPDATE cheques SET {', '.join(ch_updates)} WHERE payment_id = ?", ch_params)
                else:
                    cursor.execute("""
                        INSERT INTO cheques (payment_id, cheque_number, bank, issue_date, due_date, status)
                        VALUES (?, ?, ?, ?, ?, ?)
                    """, (
                        payment_id,
                        cheque_details.get('cheque_number'),
                        cheque_details.get('bank'),
                        cheque_details.get('issue_date'),
                        cheque_details.get('due_date'),
                        cheque_details.get('status', 'Overdue')
                    ))
        else:
            cursor.execute("DELETE FROM cheques WHERE payment_id = ?", (payment_id,))

        db.commit()
        return {"success": True}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}


def restore_payment(payment_id):
    """Undo a soft-delete and reapply the payment to its invoice."""
    db = get_db()
    cursor = db.cursor()
    try:
        payment = cursor.execute("SELECT * FROM payments WHERE id = ? AND deleted = 1", (payment_id,)).fetchone()
        if not payment:
            raise ValueError("Payment not found or not deleted.")
        
        invoice_id = payment['invoice_id']
        amount = payment['amount']
        
        # Reapply payment to invoice
        invoice = cursor.execute("SELECT * FROM invoices WHERE id = ?", (invoice_id,)).fetchone()
        if not invoice:
            raise ValueError("Associated invoice not found.")
        new_paid = invoice['paid_amount'] + amount
        new_balance = invoice['balance'] - amount
        new_status = 'Paid' if new_balance <= 0 else 'Partial'
        cursor.execute("UPDATE invoices SET paid_amount = ?, balance = ?, status = ? WHERE id = ?", 
                       (new_paid, new_balance, new_status, invoice_id))
        
        cursor.execute("UPDATE payments SET deleted = 0 WHERE id = ?", (payment_id,))
        db.commit()
        return {"success": True}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}


def get_deleted_payments():
    from database import query_db
    payments = query_db('''
        SELECT p.*, i.customer_id, c.name as customer_name
        FROM payments p
        JOIN invoices i ON p.invoice_id = i.id
        JOIN customers c ON i.customer_id = c.id
        WHERE p.deleted = 1
        ORDER BY p.payment_date DESC
    ''')
    return [dict(p) for p in payments]

