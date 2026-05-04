import datetime
from database import query_db

def get_dashboard_stats():
    # 1. Total receivable (sum of invoice balance)
    receivable_row = query_db("SELECT SUM(balance) as total FROM invoices WHERE deleted = 0", one=True)
    total_receivable = receivable_row['total'] if receivable_row and receivable_row['total'] else 0.0
    
    # 2. Total overdue cheques 
    # (Includes explicitly marked 'Overdue' and 'Issued' cheques past their due_date)
    today = datetime.date.today().strftime('%Y-%m-%d')
    overdue_row = query_db("SELECT COUNT(*) as count FROM cheques WHERE status = 'Overdue' OR (status = 'Issued' AND due_date <= ?)", (today,), one=True)
    total_overdue_cheques = overdue_row['count']
    
    # 3. Total customers
    customers_row = query_db("SELECT COUNT(*) as count FROM customers WHERE deleted = 0", one=True)
    total_customers = customers_row['count']
    
    # 4. Total unpaid invoices (both 'Unpaid' and 'Partial')
    unpaid_row = query_db("SELECT COUNT(*) as count FROM invoices WHERE balance > 0 AND deleted = 0", one=True)
    total_unpaid_invoices = unpaid_row['count']
    
    return {
        "total_receivable": round(total_receivable, 2),
        "total_overdue_cheques": total_overdue_cheques,
        "total_customers": total_customers,
        "total_unpaid_invoices": total_unpaid_invoices
    }
