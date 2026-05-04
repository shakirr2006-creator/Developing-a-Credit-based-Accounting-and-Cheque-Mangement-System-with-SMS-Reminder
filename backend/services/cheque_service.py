from database import get_db
import datetime

def update_cheque_status(cheque_id, status):
    db = get_db()
    cursor = db.cursor()
    
    valid_statuses = ['Settled', 'Overdue', 'Returned']
    if status not in valid_statuses:
        return {"success": False, "error": f"Invalid status. Must be one of {valid_statuses}"}
        
    try:
        cursor.execute("UPDATE cheques SET status = ? WHERE id = ?", (status, cheque_id))
        if cursor.rowcount == 0:
            raise ValueError("Cheque not found.")
            
        # Reverse payment logic when Returned
        if status == 'Returned':
            cheque = cursor.execute("SELECT * FROM cheques WHERE id = ?", (cheque_id,)).fetchone()
            payment = cursor.execute("SELECT * FROM payments WHERE id = ?", (cheque["payment_id"],)).fetchone()
            invoice = cursor.execute("SELECT * FROM invoices WHERE id = ?", (payment["invoice_id"],)).fetchone()
            
            new_paid = invoice['paid_amount'] - payment['amount']
            new_balance = invoice['balance'] + payment['amount']
            new_status = 'Partial' if new_paid > 0 else 'Unpaid'
            
            cursor.execute("UPDATE invoices SET paid_amount = ?, balance = ?, status = ? WHERE id = ?",
                           (new_paid, new_balance, new_status, invoice['id']))
                           
        # Reconcile invoice totals after status change (idempotent):
        # Ensure invoice paid_amount equals sum of non-deleted payments for that invoice.
        # Exclude payments whose cheques have been returned.
        cheque = cursor.execute("SELECT * FROM cheques WHERE id = ?", (cheque_id,)).fetchone()
        if cheque:
            payment = cursor.execute("SELECT * FROM payments WHERE id = ?", (cheque["payment_id"],)).fetchone()
            if payment:
                inv = cursor.execute("SELECT * FROM invoices WHERE id = ?", (payment['invoice_id'],)).fetchone()
                if inv:
                    sum_row = cursor.execute("""
                        SELECT COALESCE(SUM(p.amount), 0) as s FROM payments p
                        WHERE p.invoice_id = ? AND p.deleted = 0
                        AND NOT EXISTS (SELECT 1 FROM cheques c WHERE c.payment_id = p.id AND c.status = 'Returned')
                    """, (inv['id'],)).fetchone()
                    applied_sum = sum_row['s'] if sum_row else 0.0
                    # compute new balance and status from applied_sum and total_amount
                    new_paid = applied_sum
                    new_balance = inv['total_amount'] - applied_sum
                    new_status = 'Paid' if new_balance <= 0 else ('Partial' if new_paid > 0 else 'Unpaid')
                    cursor.execute("UPDATE invoices SET paid_amount = ?, balance = ?, status = ? WHERE id = ?",
                                   (new_paid, new_balance, new_status, inv['id']))
        db.commit()
        return {"success": True, "message": "Cheque status updated successfully."}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}

def check_overdue_cheques():
    """ Detect overdue cheques by comparing due_date with current date """
    db = get_db()
    cursor = db.cursor()
    
    today = datetime.date.today().strftime('%Y-%m-%d')
    overdue_count = 0
    
    try:
        cheques = cursor.execute("""
            SELECT * FROM cheques 
            WHERE due_date <= ? AND status NOT IN ('Settled', 'Returned')
        """, (today,)).fetchall()
        
        for cheque in cheques:
            cursor.execute("UPDATE cheques SET status = 'Overdue' WHERE id = ?", (cheque['id'],))
            overdue_count += 1
            
        db.commit()
        return {"success": True, "overdue_detected": overdue_count}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}
def update_cheque(cheque_id, data):
    db = get_db()
    cursor = db.cursor()
    try:
        # Fields that can be updated
        fields = ['cheque_number', 'bank', 'issue_date', 'due_date', 'status']
        update_parts = []
        params = []
        
        for field in fields:
            if field in data:
                if field == 'status' and data[field] not in ['Settled', 'Overdue', 'Returned']:
                    continue # Skip invalid status instead of failing the whole update or failing silent-y? I'll allow it for now but handle carefully
                
                update_parts.append(f"{field} = ?")
                params.append(data[field])
        
        if not update_parts:
            return {"success": True, "message": "No changes provided."}
            
        params.append(cheque_id)
        query = f"UPDATE cheques SET {', '.join(update_parts)} WHERE id = ?"
        cursor.execute(query, params)
        
        if cursor.rowcount == 0:
            raise ValueError("Cheque not found.")
            
        db.commit()
        return {"success": True}
    except Exception as e:
        db.rollback()
        return {"success": False, "error": str(e)}
