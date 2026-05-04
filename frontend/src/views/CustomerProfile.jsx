import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, FileText, CreditCard, MessageCircle, TrendingUp, AlertCircle, Edit2, X } from 'lucide-react';

const CustomerProfile = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Edit Modal State
    const [showEditModal, setShowEditModal] = useState(false);
    const [formData, setFormData] = useState({ name: '', phone: '', address: '' });
    const [formError, setFormError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchCustomerData();
    }, [id]);

    const fetchCustomerData = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`/customers/${id}/records`);
            setData(response.data);
            setFormData({
                name: response.data.customer.name,
                phone: response.data.customer.phone,
                address: response.data.customer.address || ''
            });
            setError(null);
        } catch (err) {
            console.error(err);
            setError('Failed to load customer profile.');
        } finally {
            setLoading(false);
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        setIsSubmitting(true);

        try {
            if (!formData.name || !formData.phone) {
                throw new Error('Name and Phone are required.');
            }
            await axios.put(`/customers/${id}`, formData);
            setShowEditModal(false);
            fetchCustomerData();
        } catch (error) {
            setFormError(error.response?.data?.error || error.message || 'Failed to update customer');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div>Loading Profile...</div>;
    if (error || !data) return <div className="text-danger">{error || 'Customer not found'}</div>;

    const { customer, invoices, payments, cheques, sms_logs } = data;

    const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.total_amount, 0);
    const totalPaid = invoices.reduce((sum, inv) => sum + inv.paid_amount, 0);
    const totalBalance = invoices.reduce((sum, inv) => sum + inv.balance, 0);

    const pendingCheques = cheques.filter(ch => ch.status === 'Issued' || ch.status === 'Overdue');
    const totalPendingCheques = pendingCheques.reduce((sum, ch) => sum + ch.amount, 0);

    return (
        <div className="animate-fade-in pb-8">
            <div className="flex justify-between items-center mb-4">
                <button className="btn btn-secondary" onClick={() => navigate('/customers')}>
                    <ArrowLeft size={18} /> Back to Customers
                </button>
                <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
                    <Edit2 size={18} /> Edit Profile
                </button>
            </div>

            {/* Profile Header */}
            <div className="card mb-6" style={{ background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-tertiary) 100%)', borderTop: '4px solid var(--accent-primary)' }}>
                <div className="flex items-center gap-4">
                    <div style={{ padding: '1.5rem', backgroundColor: 'var(--accent-light)', borderRadius: '50%', color: 'var(--accent-primary)' }}>
                        <User size={36} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '2rem', marginBottom: '0.25rem',}}>{customer.name}</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
                            <span className="mr-4">📞 {customer.phone}</span>
                            {customer.address && <span>📍 {customer.address}</span>}
                            <span style={{ marginLeft: '1rem', color: 'var(--text-muted)' }}>ID: #{customer.id}</span>
                        </p>
                    </div>
                </div>
            </div>

            {/* Financial Overview */}
            {/* ... (rest of the component remains same) ... */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                <div className="card flex-col gap-2">
                    <div className="flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                        <FileText size={18} /> Total Invoiced
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 600 }}>Rs. {totalInvoiced.toLocaleString()}</div>
                </div>
                <div className="card flex-col gap-2">
                    <div className="flex items-center gap-2" style={{ color: 'var(--success)' }}>
                        <TrendingUp size={18} /> Total Paid
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 600, color: 'var(--success)' }}>Rs. {totalPaid.toLocaleString()}</div>
                </div>
                <div className="card flex-col gap-2" style={{ borderColor: totalBalance > 0 ? 'var(--warning)' : 'var(--border-color)' }}>
                    <div className="flex items-center gap-2" style={{ color: totalBalance > 0 ? 'var(--warning)' : 'var(--text-secondary)' }}>
                        <AlertCircle size={18} /> Outstanding Balance
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 600, color: totalBalance > 0 ? 'var(--warning)' : 'var(--text-primary)' }}>
                        Rs. {totalBalance.toLocaleString()}
                    </div>
                </div>
                <div className="card flex-col gap-2">
                    <div className="flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                        <CreditCard size={18} /> Active Cheques Balance
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 600 }}>Rs. {totalPendingCheques.toLocaleString()}</div>
                </div>
            </div>

            {/* Details Sections */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
                <div className="flex-col gap-6">
                    {/* Invoices */}
                    <div className="card">
                        <h3 className="mb-4" style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <FileText size={18} /> Invoice History ({invoices.length})
                        </h3>
                        <div className="table-container">
                            <table className="table">
                                <thead><tr><th>Inv ID</th><th>Date</th><th>Total</th><th>Balance</th><th>Status</th></tr></thead>
                                <tbody>
                                    {invoices.map(inv => (
                                        <tr key={inv.id}>
                                            <td style={{ fontWeight: 600 }}>#{inv.id.toString().padStart(4, '0')}</td>
                                            <td>{new Date(inv.invoice_date).toLocaleDateString()}</td>
                                            <td>{inv.total_amount.toLocaleString()}</td>
                                            <td style={{ color: inv.balance > 0 ? 'var(--danger)' : 'var(--success)', fontWeight: 600 }}>{inv.balance.toLocaleString()}</td>
                                            <td>
                                                {inv.status === 'Paid' && <span className="badge badge-success">Paid</span>}
                                                {inv.status === 'Partial' && <span className="badge badge-warning">Partial</span>}
                                                {inv.status === 'Unpaid' && <span className="badge badge-danger">Unpaid</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Payments & Cheques Ledger */}
                    <div className="card mt-6">
                        <h3 className="mb-4" style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <CreditCard size={18} /> Payment & Cheques Ledger
                        </h3>
                        <div className="table-container">
                            <table className="table">
                                <thead><tr><th>Date</th><th>Type</th><th>Inv ID</th><th>Amount</th><th>Status Details</th></tr></thead>
                                <tbody>
                                    {payments.map(pay => {
                                        const linkedCheque = cheques.find(c => c.payment_id === pay.id);
                                        return (
                                            <tr key={pay.id}>
                                                <td>{new Date(pay.payment_date).toLocaleDateString()}</td>
                                                <td>
                                                    {pay.payment_type === 'Cheque' ?
                                                        <span className="badge badge-primary">Cheque</span> :
                                                        <span className="badge" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>Cash/Trans</span>
                                                    }
                                                </td>
                                                <td>#{pay.invoice_id.toString().padStart(4, '0')}</td>
                                                <td style={{ fontWeight: 600, color: 'var(--success)' }}>{pay.amount.toLocaleString()}</td>
                                                <td>
                                                    {linkedCheque ? (
                                                        <div className="flex items-center gap-2">
                                                            <span className={`badge badge-${linkedCheque.status === 'Cleared' ? 'success' : linkedCheque.status === 'Bounced' || linkedCheque.status === 'Overdue' ? 'danger' : 'warning'}`}>
                                                                {linkedCheque.status}
                                                            </span>
                                                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Due: {new Date(linkedCheque.due_date).toLocaleDateString()}</span>
                                                        </div>
                                                    ) : (
                                                        <span style={{ color: 'var(--success)', fontSize: '0.85rem' }}>✓ Completed</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {payments.length === 0 && <tr><td colSpan="5" className="text-center text-muted">No payments recorded.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* SMS Logs */}
                <div className="card">
                    <h3 className="mb-4" style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontweight: 'bold' }}>
                        <MessageCircle size={18} /> SMS Logs
                    </h3>
                    {sms_logs.length === 0 ? (
                        <p className="text-center" style={{ color: 'var(--text-muted)' }}>No SMS attempts recorded.</p>
                    ) : (
                        <div className="flex-col gap-3">
                            {sms_logs.map(log => (
                                <div key={log.id} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-tertiary)', borderLeft: `3px solid ${log.status === 'Sent' ? 'var(--success)' : 'var(--danger)'}` }}>
                                    <div className="flex justify-between items-start mb-1">
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(log.sent_at).toLocaleString()}</span>
                                        <span className={`badge`} style={{ fontSize: '0.65rem', backgroundColor: log.status === 'Sent' ? 'var(--success-bg)' : 'var(--danger-bg)', color: log.status === 'Sent' ? 'var(--success)' : 'var(--danger)' }}>{log.status}</span>
                                    </div>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{log.message}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            {showEditModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">Edit Customer Profile</h3>
                            <button className="close-btn" onClick={() => setShowEditModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            {formError && (
                                <div className="mb-4 p-3 rounded-md" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)', fontSize: '0.9rem', borderLeft: '3px solid var(--danger)' }}>
                                    {formError}
                                </div>
                            )}
                            <form id="editCustomerForm" onSubmit={handleEditSubmit}>
                                <div className="form-group">
                                    <label className="form-label">Full Name</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Phone Number</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Address</label>
                                    <textarea
                                        className="form-textarea"
                                        rows="3"
                                        value={formData.address}
                                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                    ></textarea>
                                </div>
                            </form>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                            <button form="editCustomerForm" type="submit" className="btn btn-primary" disabled={isSubmitting}>
                                {isSubmitting ? 'Updating...' : 'Update Profile'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomerProfile;
