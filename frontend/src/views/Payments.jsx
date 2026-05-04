import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Scan, AlertTriangle, List, FileText, Edit2, Trash2, RotateCcw } from 'lucide-react';

const Payments = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('NewPayment'); // 'NewPayment', 'PaymentLedger', 'ChequeLedger', 'ReturnedCheques'

    const [invoices, setInvoices] = useState([]);
    const [payments, setPayments] = useState([]);
    const [cheques, setCheques] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showEditChequeModal, setShowEditChequeModal] = useState(false);
    const [editingCheque, setEditingCheque] = useState(null);
    const [showEditPaymentModal, setShowEditPaymentModal] = useState(false);
    const [editingPayment, setEditingPayment] = useState(null);
    const [editPaymentForm, setEditPaymentForm] = useState({
        amount: '',
        payment_date: '',
        payment_type: '',
        invoice_id: '',
        cheque_details: {
            cheque_number: '',
            bank: '',
            issue_date: '',
            due_date: '',
            status: ''
        }
    });

    const [paymentData, setPaymentData] = useState({
        invoice_id: '',
        payment_type: 'Cash',
        amount: '',
        payment_date: new Date().toISOString().split('T')[0],
        cheque_number: '',
        bank: '',
        issue_date: '',
        due_date: '',
        status: ''
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [msg, setMsg] = useState({ type: '', text: '' });

    const safeDate = (dateStr) => {
        if (!dateStr) return "";
        try {
            // If it's already in YYYY-MM-DD format (possibly with time), just take the date part
            if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
                return dateStr.split(/[ T]/)[0];
            }

            const d = new Date(dateStr);
            if (isNaN(d.getTime())) {
                // Try manual parse for DD/MM/YYYY or similar if needed, 
                // but usually SQLite TIMESTAMP is YYYY-MM-DD or ISO
                const match = dateStr.match(/(\d{4})-(\d{2})-(\d{2})/);
                if (match) return match[0];
                return "";
            }
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        } catch (e) {
            return "";
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [invRes, payRes, chqRes] = await Promise.all([
                axios.get('/invoices'),
                axios.get('/payments'),
                axios.get('/cheques')
            ]);
            setInvoices(invRes.data.filter(inv => inv.balance > 0));
            setPayments(payRes.data);
            setCheques(chqRes.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handlePaymentSubmit = async (e) => {
        e.preventDefault();
        setMsg({ type: '', text: '' });

        if (!paymentData.invoice_id || !paymentData.amount || paymentData.amount <= 0) {
            setMsg({ type: 'error', text: 'Please fill in a valid invoice and amount.' });
            return;
        }

        if (paymentData.payment_type === 'Cheque' && (!paymentData.cheque_number || !paymentData.due_date || !paymentData.status)) {
            setMsg({ type: 'error', text: 'Cheque details (number, due date, and status) are required.' });
            return;
        }

        setIsSubmitting(true);
        try {
            const endpoint = paymentData.payment_type === 'Cheque' ? '/add-cheque' : '/add-payment';
            const payload = {
                invoice_id: paymentData.invoice_id,
                amount: parseFloat(paymentData.amount),
                payment_type: paymentData.payment_type,
                payment_date: paymentData.payment_date
            };

            if (paymentData.payment_type === 'Cheque') {
                payload.cheque_details = {
                    cheque_number: paymentData.cheque_number,
                    bank: paymentData.bank || 'Unknown Bank',
                    issue_date: paymentData.issue_date || new Date().toISOString().split('T')[0],
                    due_date: paymentData.due_date,
                    status: paymentData.status
                };
            }

            await axios.post(endpoint, payload);
            setMsg({ type: 'success', text: 'Payment allocated successfully.' });

            setPaymentData({ ...paymentData, amount: '', payment_date: new Date().toISOString().split('T')[0], cheque_number: '', bank: '', issue_date: '', due_date: '', status: '' });
            fetchData();
        } catch (err) {
            setMsg({ type: 'error', text: err.response?.data?.error || 'Payment failed.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const triggerOverdueScan = async () => {
        try {
            const res = await axios.get('/check-overdue-cheques');
            alert(`Scan complete. Detected ${res.data.overdue_detected} overdue cheques.`);
            fetchData();
        } catch (err) {
            alert('Failed to scan for overdue cheques.');
        }
    };

    const handleStatusChange = async (chequeId, newStatus) => {
        try {
            await axios.put('/update-cheque-status', { cheque_id: chequeId, status: newStatus });
            fetchData(); // reload ledgers and dashboard
        } catch (err) {
            alert('Failed to update cheque status.');
        }
    };

    const handleEditCheque = (cheque) => {
        setEditingCheque(cheque);
        setEditChequeForm({
            cheque_number: cheque.cheque_number,
            bank: cheque.bank,
            issue_date: cheque.issue_date.split('T')[0],
            due_date: cheque.due_date.split('T')[0],
            status: cheque.status
        });
        setShowEditChequeModal(true);
    };

    const handleUpdateCheque = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`/cheques/${editingCheque.id}`, editChequeForm);
            fetchData();
            setShowEditChequeModal(false);
        } catch (error) {
            alert('Failed to update cheque');
        }
    };

    const handleEditPayment = (payment) => {
        setEditingPayment(payment);
        // Normalize payment_type to match select options ('Cash' or 'Cheque')
        let pType = payment.payment_type || 'Cash';
        if (pType.toLowerCase() === 'cheque') pType = 'Cheque';
        if (pType.toLowerCase() === 'cash') pType = 'Cash';

        setEditPaymentForm({
            amount: payment.amount,
            payment_date: safeDate(payment.payment_date),
            payment_type: pType,
            invoice_id: payment.invoice_id,
            cheque_details: pType === 'Cheque' ? {
                cheque_number: payment.cheque_number || '',
                bank: payment.bank || '',
                issue_date: safeDate(payment.issue_date),
                due_date: safeDate(payment.due_date),
                status: payment.status || 'Settled'
            } : {
                cheque_number: '',
                bank: '',
                issue_date: '',
                due_date: '',
                status: ''
            }
        });
        setShowEditPaymentModal(true);
    };

    const handleUpdatePayment = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`/payments/${editingPayment.id}`, editPaymentForm);
            fetchData();
            setShowEditPaymentModal(false);
        } catch (error) {
            alert('Failed to update payment');
        }
    };

    const selectedInvoice = invoices.find(inv => inv.id.toString() === paymentData.invoice_id);

    return (
        <div className="animate-fade-in">
            <div className="flex gap-4 mb-6 border-b" style={{ borderColor: 'var(--border-color)', paddingBottom: '1rem' }}>
                <button
                    className={`btn ${activeTab === 'NewPayment' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('NewPayment')}
                >
                    <CreditCard size={18} /> Record Process
                </button>
                <button
                    className={`btn ${activeTab === 'PaymentLedger' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('PaymentLedger')}
                >
                    <List size={18} /> Global Payments Ledger
                </button>
                <button
                    className={`btn ${activeTab === 'ChequeLedger' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('ChequeLedger')}
                >
                    <FileText size={18} /> Global Cheques Ledger
                </button>
                <button
                    className={`btn ${activeTab === 'ReturnedCheques' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('ReturnedCheques')}
                >
                    <RotateCcw size={18} /> Returned Cheques
                </button>
            </div>

            {activeTab === 'NewPayment' && (
                <div className="flex gap-6 items-start">
                    <div className="card w-full flex-1">
                        <h2 className="mb-4" style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <CreditCard size={20} color="var(--accent-primary)" /> Record Payment
                        </h2>

                        {msg.text && (
                            <div className={`mb-4 p-3 rounded-md`} style={{ backgroundColor: `var(--${msg.type === 'error' ? 'danger' : 'success'}-bg)`, color: `var(--${msg.type === 'error' ? 'danger' : 'success'})` }}>
                                {msg.text}
                            </div>
                        )}

                        <form onSubmit={handlePaymentSubmit}>
                            <div className="form-group border-b pb-4 mb-4" style={{ borderColor: 'var(--border-color)' }}>
                                <label className="form-label">Select Outstanding Invoice</label>
                                <select className="form-select" value={paymentData.invoice_id} onChange={(e) => setPaymentData({ ...paymentData, invoice_id: e.target.value })}>
                                    <option value="">Choose an invoice...</option>
                                    {invoices.map(inv => (
                                        <option key={inv.id} value={inv.id}>
                                            INV-{inv.id.toString().padStart(4, '0')} - {inv.customer_name} (Balance: Rs. {inv.balance})
                                        </option>
                                    ))}
                                </select>
                                {selectedInvoice && (
                                    <div className="mt-2 text-sm" style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                                        Remaining Balance: <strong style={{ color: 'var(--text-primary)' }}>Rs. {selectedInvoice.balance}</strong>
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-4 mb-4">
                                <div className="form-group flex-1">
                                    <label className="form-label">Amount (Rs.)</label>
                                    <input type="number" step="0.01" className="form-input" placeholder="Enter deposit amount" value={paymentData.amount} max={selectedInvoice ? selectedInvoice.balance : ''} onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })} />
                                </div>
                                <div className="form-group flex-1">
                                    <label className="form-label">Payment Date</label>
                                    <input type="date" className="form-input" value={paymentData.payment_date} onChange={(e) => setPaymentData({ ...paymentData, payment_date: e.target.value })} />
                                </div>
                                <div className="form-group flex-1">
                                    <label className="form-label">Payment Method</label>
                                    <select className="form-select" value={paymentData.payment_type} onChange={(e) => setPaymentData({ ...paymentData, payment_type: e.target.value })}>
                                        <option value="Cash">Cash / Transfer</option>
                                        <option value="Cheque">Post-Dated Cheque</option>
                                    </select>
                                </div>
                            </div>

                            {paymentData.payment_type === 'Cheque' && (
                                <div className="p-4 rounded-md mb-4 animate-fade-in" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
                                    <h4 className="mb-3" style={{ fontSize: '0.95rem', fontWeight: 600 }}>Cheque Registration Details</h4>
                                    <div className="flex gap-4 mb-3">
                                        <div className="form-group mb-0 flex-1">
                                            <label className="form-label">Cheque Number</label>
                                            <input type="text" className="form-input" placeholder="CHQ-XXXXXX" value={paymentData.cheque_number} onChange={(e) => setPaymentData({ ...paymentData, cheque_number: e.target.value })} />
                                        </div>
                                        <div className="form-group mb-0 flex-1">
                                            <label className="form-label">Bank Name</label>
                                            <input type="text" className="form-input" placeholder="e.g. BOC, HNB" value={paymentData.bank} onChange={(e) => setPaymentData({ ...paymentData, bank: e.target.value })} />
                                        </div>
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="form-group mb-0 flex-1">
                                            <label className="form-label">Issue Date</label>
                                            <input type="date" className="form-input" value={paymentData.issue_date} onChange={(e) => setPaymentData({ ...paymentData, issue_date: e.target.value })} />
                                        </div>
                                        <div className="form-group mb-0 flex-1">
                                            <label className="form-label">Due Date (Maturation)</label>
                                            <input type="date" className="form-input" value={paymentData.due_date} onChange={(e) => setPaymentData({ ...paymentData, due_date: e.target.value })} />
                                        </div>
                                    </div>
                                    <div className="form-group mt-3">
                                        <label className="form-label">Initial Status</label>
                                        <select className="form-select" value={paymentData.status} onChange={(e) => setPaymentData({ ...paymentData, status: e.target.value })}>
                                            <option value="">-- Select Status --</option>
                                            <option value="Overdue">Overdue</option>
                                            <option value="Settled">Settled</option>
                                            <option value="Returned">Returned</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            <button type="submit" className="btn btn-primary w-full" disabled={isSubmitting}>
                                {isSubmitting ? 'Recording Ledger...' : 'Add Payment'}
                            </button>
                        </form>
                    </div>

                </div>
            )}

            {activeTab === 'PaymentLedger' && (
                <div className="card animate-fade-in">
                    <h2 className="mb-4" style={{ fontSize: '1.25rem', display: 'flex', justify: 'space-between', alignItems: 'center' }}>
                        Global Payments Ledger
                    </h2>
                    <div className="table-container">
                        <table className="table">
                            <thead><tr><th>ID</th><th>Date</th><th>Customer</th><th>Invoice ID</th><th>Type</th><th>Amount</th><th className="text-right">Actions</th></tr></thead>
                            <tbody>
                                {loading && <tr><td colSpan="7" className="text-center">Loading...</td></tr>}
                                {!loading && payments.map(p => (
                                    <tr key={p.id}>
                                        <td>#{p.id}</td>
                                        <td>{new Date(p.payment_date).toLocaleDateString()}</td>
                                        <td style={{ fontWeight: 600 }}>{p.customer_name}</td>
                                        <td><a href={`/customers/${p.customer_id}`} style={{ color: 'var(--accent-primary)' }}>INV-{p.invoice_id.toString().padStart(4, '0')}</a></td>
                                        <td>
                                            {(() => {
                                                const pt = (p.payment_type || '').toString().toLowerCase();
                                                const isCheque = pt.includes('cheque') || p.cheque_number;
                                                const display = isCheque ? 'CHQ' : (pt.includes('cash') || pt.includes('transfer') ? 'Cash/Transfer' : (p.payment_type || 'Other'));
                                                const badgeClass = isCheque ? 'badge-primary' : '';
                                                const styleObj = !isCheque ? { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' } : {};
                                                return <span className={`badge ${badgeClass}`} style={styleObj}>{display}</span>;
                                            })()}
                                        </td>
                                        <td style={{ color: 'var(--success)', fontWeight: 600 }}>Rs. {p.amount.toLocaleString()}</td>
                                        <td className="text-right">
                                            <div className="flex gap-2 justify-end">
                                                <button className="btn btn-secondary" style={{ padding: '0.4rem' }} title="Print Receipt" onClick={() => navigate(`/payments/${p.id}/print`)}>
                                                    <FileText size={16} />
                                                </button>
                                                <button className="btn btn-secondary" style={{ padding: '0.4rem' }} onClick={() => handleEditPayment(p)}>
                                                    <Edit2 size={16} />
                                                </button>
                                                <button className="btn btn-secondary" style={{ padding: '0.4rem', color: 'var(--danger)' }} onClick={() => {
                                                    if (window.confirm("Delete this payment? This will revert the invoice balance.")) {
                                                        axios.delete(`/payments/${p.id}`).then(() => fetchData()).catch(err => alert('Delete failed'));
                                                    }
                                                }}>
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {!loading && payments.length === 0 && <tr><td colSpan="7" className="text-center">No payments found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'ChequeLedger' && (
                <div className="card animate-fade-in">
                    <div className="flex justify-between items-center mb-4">
                        <h2 style={{ fontSize: '1.25rem' }}>Global Cheques Ledger</h2>
                        <div className="flex gap-2">
                            <select
                                className="form-select text-sm"
                                style={{ width: 'auto', padding: '0.3rem 2rem 0.3rem 0.75rem' }}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === 'ALL') fetchData();
                                    else {
                                        axios.get('/cheques').then(res => {
                                            setCheques(res.data.filter(ch => ch.status === val));
                                        });
                                    }
                                }}
                            >
                                <option value="ALL">All Statuses</option>
                                <option value="Overdue">Overdue</option>
                                <option value="Settled">Settled</option>
                                <option value="Returned">Returned</option>
                            </select>
                        </div>
                    </div>
                    <div className="table-container">
                        <table className="table">
                            <thead><tr><th>Cheque No</th><th>Customer</th><th>Bank</th><th>Issue Date</th><th>Due Date</th><th>Amount</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
                            <tbody>
                                {loading && <tr><td colSpan="7" className="text-center">Loading...</td></tr>}
                                {!loading && cheques.map(ch => (
                                    <tr key={ch.id}>
                                        <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{ch.cheque_number}</td>
                                        <td>{ch.customer_name}</td>
                                        <td>{ch.bank}</td>
                                        <td>{new Date(ch.issue_date).toLocaleDateString()}</td>
                                        <td style={{ color: new Date(ch.due_date) < new Date() && ch.status === 'Issued' ? 'var(--danger)' : 'var(--text-primary)', fontWeight: new Date(ch.due_date) < new Date() && ch.status === 'Issued' ? 600 : 400 }}>
                                            {new Date(ch.due_date).toLocaleDateString()}
                                        </td>
                                        <td>Rs. {ch.amount.toLocaleString()}</td>
                                        <td>
                                            <select
                                                className={`badge badge-${ch.status === 'Settled' ? 'success' : ch.status === 'Returned' ? 'danger' : ch.status === 'Overdue' ? 'warning' : 'warning'}`}
                                                value={ch.status}
                                                onChange={(e) => handleStatusChange(ch.id, e.target.value)}
                                                style={{ border: 'none', outline: 'none', cursor: 'pointer', padding: '0.2rem 0.5rem', borderRadius: '4px', textAlign: 'center', width: '100%', maxWidth: '120px' }}
                                            >
                                                <option value="Overdue">Overdue</option>
                                                <option value="Settled">Settled</option>
                                                <option value="Returned">Returned</option>
                                            </select>
                                        </td>
                                        <td className="text-right">
                                            <button className="btn btn-secondary" style={{ padding: '0.4rem' }} onClick={() => handleEditCheque(ch)}>
                                                <Edit2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {!loading && cheques.length === 0 && <tr><td colSpan="8" className="text-center">No cheques found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'ReturnedCheques' && (
                <div className="card animate-fade-in">
                    <h2 className="mb-4" style={{ fontSize: '1.25rem', color: 'var(--danger)' }}>Returned Cheques Registry</h2>
                    <div className="table-container">
                        <table className="table">
                            <thead><tr><th>Cheque No</th><th>Customer</th><th>Bank</th><th>Due Date</th><th>Amount</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
                            <tbody>
                                {loading && <tr><td colSpan="7" className="text-center">Loading...</td></tr>}
                                {!loading && cheques.filter(ch => ch.status === 'Returned').map(ch => (
                                    <tr key={ch.id}>
                                        <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{ch.cheque_number}</td>
                                        <td>{ch.customer_name}</td>
                                        <td>{ch.bank}</td>
                                        <td>{new Date(ch.due_date).toLocaleDateString()}</td>
                                        <td style={{ fontWeight: 600 }}>Rs. {ch.amount.toLocaleString()}</td>
                                        <td>
                                            <select
                                                className={`badge badge-${ch.status === 'Settled' ? 'success' : ch.status === 'Returned' ? 'danger' : ch.status === 'Overdue' ? 'warning' : 'warning'}`}
                                                value={ch.status}
                                                onChange={(e) => handleStatusChange(ch.id, e.target.value)}
                                                style={{ border: 'none', outline: 'none', cursor: 'pointer', padding: '0.2rem 0.5rem', borderRadius: '4px', textAlign: 'center', width: '100%', maxWidth: '120px' }}
                                            >
                                                <option value="Returned">Returned</option>
                                                <option value="Settled">Settled</option>
                                                <option value="Overdue">Overdue</option>
                                            </select>
                                        </td>
                                        <td className="text-right">
                                            <button className="btn btn-secondary" style={{ padding: '0.4rem' }} onClick={() => handleEditCheque(ch)}>
                                                <Edit2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {!loading && cheques.filter(ch => ch.status === 'Returned').length === 0 && <tr><td colSpan="7" className="text-center text-slate-400 py-6">No returned cheques found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Cheque Edit Modal */}
            {showEditChequeModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">Edit Cheque Details</h3>
                            <button className="close-btn" onClick={() => setShowEditChequeModal(false)}><ArrowLeft size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <form id="editChequeForm" onSubmit={handleUpdateCheque} className="grid grid-cols-2 gap-4">
                                <div className="col-span-1">
                                    <label className="form-label">Cheque Number</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={editChequeForm.cheque_number}
                                        onChange={(e) => setEditChequeForm({ ...editChequeForm, cheque_number: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="col-span-1">
                                    <label className="form-label">Bank</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={editChequeForm.bank}
                                        onChange={(e) => setEditChequeForm({ ...editChequeForm, bank: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="col-span-1">
                                    <label className="form-label">Issue Date</label>
                                    <input
                                        type="date"
                                        className="form-input"
                                        value={editChequeForm.issue_date}
                                        onChange={(e) => setEditChequeForm({ ...editChequeForm, issue_date: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="col-span-1">
                                    <label className="form-label">Due Date</label>
                                    <input
                                        type="date"
                                        className="form-input"
                                        value={editChequeForm.due_date}
                                        onChange={(e) => setEditChequeForm({ ...editChequeForm, due_date: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="form-label">Status</label>
                                    <select
                                        className="form-input"
                                        value={editChequeForm.status}
                                        onChange={(e) => setEditChequeForm({ ...editChequeForm, status: e.target.value })}
                                    >
                                        <option value="Settled">Settled</option>
                                        <option value="Overdue">Overdue</option>
                                        <option value="Returned">Returned</option>
                                    </select>
                                </div>
                            </form>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowEditChequeModal(false)}>Cancel</button>
                            <button form="editChequeForm" type="submit" className="btn btn-primary">Update Cheque</button>
                        </div>
                    </div>
                </div>
            )}
            {/* Payment Edit Modal */}
            {showEditPaymentModal && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{ maxWidth: '600px' }}>
                        <div className="modal-header">
                            <h3 className="modal-title">Edit Payment Details</h3>
                            <button className="close-btn" onClick={() => setShowEditPaymentModal(false)}><RotateCcw size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <form id="editPaymentForm" onSubmit={handleUpdatePayment}>
                                <div className="form-group mb-4">
                                    <label className="form-label">Linked Invoice</label>
                                    <select className="form-select" value={editPaymentForm.invoice_id} onChange={(e) => setEditPaymentForm({ ...editPaymentForm, invoice_id: e.target.value })}>
                                        {invoices.map(inv => (
                                            <option key={inv.id} value={inv.id}>
                                                INV-{inv.id.toString().padStart(4, '0')} - {inv.customer_name}
                                            </option>
                                        ))}
                                        {!invoices.find(inv => inv.id === editPaymentForm.invoice_id) && editingPayment && (
                                            <option value={editingPayment.invoice_id}>
                                                INV-{editingPayment.invoice_id.toString().padStart(4, '0')} - {editingPayment.customer_name} (Full Paid)
                                            </option>
                                        )}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4 mb-4">
                                    <div className="col-span-1">
                                        <label className="form-label">Amount (Rs.)</label>
                                        <input type="number" step="0.01" className="form-input" value={editPaymentForm.amount} onChange={(e) => setEditPaymentForm({ ...editPaymentForm, amount: e.target.value })} required />
                                    </div>
                                    <div className="col-span-1">
                                        <label className="form-label">Payment Date</label>
                                        <input type="date" className="form-input" value={editPaymentForm.payment_date} onChange={(e) => setEditPaymentForm({ ...editPaymentForm, payment_date: e.target.value })} required />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="form-label">Payment Method</label>
                                        <select className="form-select" value={editPaymentForm.payment_type} onChange={(e) => setEditPaymentForm({ ...editPaymentForm, payment_type: e.target.value })}>
                                            <option value="Cash">Cash / Transfer</option>
                                            <option value="Cheque">Post-Dated Cheque</option>
                                        </select>
                                    </div>
                                </div>

                                {editPaymentForm.payment_type === 'Cheque' && (
                                    <div className="p-4 rounded-md mb-4" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
                                        <h4 className="mb-3 text-sm font-semibold">Cheque Details</h4>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="form-group">
                                                <label className="form-label">Cheque Number</label>
                                                <input type="text" className="form-input" value={editPaymentForm.cheque_details.cheque_number} onChange={(e) => setEditPaymentForm({ ...editPaymentForm, cheque_details: { ...editPaymentForm.cheque_details, cheque_number: e.target.value } })} required />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Bank</label>
                                                <input type="text" className="form-input" value={editPaymentForm.cheque_details.bank} onChange={(e) => setEditPaymentForm({ ...editPaymentForm, cheque_details: { ...editPaymentForm.cheque_details, bank: e.target.value } })} required />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Issue Date</label>
                                                <input type="date" className="form-input" value={editPaymentForm.cheque_details.issue_date} onChange={(e) => setEditPaymentForm({ ...editPaymentForm, cheque_details: { ...editPaymentForm.cheque_details, issue_date: e.target.value } })} required />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Due Date</label>
                                                <input type="date" className="form-input" value={editPaymentForm.cheque_details.due_date} onChange={(e) => setEditPaymentForm({ ...editPaymentForm, cheque_details: { ...editPaymentForm.cheque_details, due_date: e.target.value } })} required />
                                            </div>
                                            <div className="col-span-2">
                                                <label className="form-label">Cheque Status</label>
                                                <select className="form-select" value={editPaymentForm.cheque_details.status} onChange={(e) => setEditPaymentForm({ ...editPaymentForm, cheque_details: { ...editPaymentForm.cheque_details, status: e.target.value } })}>
                                                    <option value="Overdue">Overdue</option>
                                                    <option value="Settled">Settled</option>
                                                    <option value="Returned">Returned</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </form>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowEditPaymentModal(false)}>Cancel</button>
                            <button form="editPaymentForm" type="submit" className="btn btn-primary">Save Changes</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Payments;
