import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MessageCircle, Send, Calendar, User, Search, AlertCircle, Clock, Archive } from 'lucide-react';

const SMS = () => {
    const [activeTab, setActiveTab] = useState('Direct'); // 'Direct', 'Reminders', 'SMSLogs'
    const [customers, setCustomers] = useState([]);
    const [overdueInvoices, setOverdueInvoices] = useState([]);
    const [smsLogs, setSmsLogs] = useState([]);
    const [loading, setLoading] = useState(false);

    // Direct SMS State
    const [selectedCustomer, setSelectedCustomer] = useState('');
    const [directMessage, setDirectMessage] = useState('');

    // Reminders State
    const [days, setDays] = useState(90);

    const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

    useEffect(() => {
        fetchCustomers();
        if (activeTab === 'Reminders') {
            fetchOverdue();
        }
        if (activeTab === 'SMSLogs') {
            fetchSmsLogs();
        }
    }, [activeTab, days]);

    const fetchCustomers = async () => {
        try {
            const res = await axios.get('/customers');
            setCustomers(res.data);
        } catch (err) {
            console.error("Failed to fetch customers", err);
        }
    };

    const fetchOverdue = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`/invoices/overdue?days=${days}`);
            setOverdueInvoices(res.data);
        } catch (err) {
            console.error("Failed to fetch overdue invoices", err);
        } finally {
            setLoading(false);
        }
    };

    const fetchSmsLogs = async () => {
        setLoading(true);
        try {
            const res = await axios.get('/sms-logs');
            setSmsLogs(res.data);
        } catch (err) {
            console.error("Failed to fetch SMS logs", err);
        } finally {
            setLoading(false);
        }
    };

    const handleSendDirect = async (e) => {
        e.preventDefault();
        if (!selectedCustomer && selectedCustomer !== 'ALL') {
            setStatusMsg({ type: 'error', text: 'Please select a customer or "All Customers".' });
            return;
        }
        if (!directMessage) {
            setStatusMsg({ type: 'error', text: 'Please enter a message.' });
            return;
        }

        try {
            if (selectedCustomer === 'ALL') {
                const res = await axios.post('/send-bulk-sms', { message: directMessage });
                setStatusMsg({ type: 'success', text: res.data.message });
            } else {
                const res = await axios.post(`/send-reminder/${selectedCustomer}`, { message: directMessage });
                setStatusMsg({ type: 'success', text: `SMS sent successfully: ${res.data.status}` });
            }
            setDirectMessage('');
        } catch (err) {
            setStatusMsg({ type: 'error', text: err.response?.data?.error || 'Failed to send SMS.' });
        }
    };

    const handleSendReminder = async (customerId, customerName, balance, invoiceId) => {
        const msg = `Dear ${customerName}, your invoice INV-${invoiceId.toString().padStart(4, '0')} has an outstanding balance of Rs. ${balance}. Please settle it at your earliest convenience.`;
        try {
            const res = await axios.post(`/send-reminder/${customerId}`, { message: msg });
            alert(`Reminder sent to ${customerName}: ${res.data.status}`);
        } catch (err) {
            alert(`Failed to send reminder to ${customerName}`);
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="flex gap-4 mb-6 border-b" style={{ borderColor: 'var(--border-color)', paddingBottom: '1rem' }}>
                <button
                    className={`btn ${activeTab === 'Direct' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => { setActiveTab('Direct'); setStatusMsg({ type: '', text: '' }); }}
                >
                    <MessageCircle size={18} /> Direct Messaging
                </button>
                <button
                    className={`btn ${activeTab === 'Reminders' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => { setActiveTab('Reminders'); setStatusMsg({ type: '', text: '' }); }}
                >
                    <Clock size={18} /> Overdue Reminders
                </button>
                <button
                    className={`btn ${activeTab === 'SMSLogs' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => { setActiveTab('SMSLogs'); setStatusMsg({ type: '', text: '' }); }}
                >
                    <Archive size={18} /> SMS Logs
                </button>
            </div>

            {statusMsg.text && (
                <div className="mb-4 p-3 rounded-md" style={{
                    backgroundColor: `var(--${statusMsg.type === 'error' ? 'danger' : 'success'}-bg)`,
                    color: `var(--${statusMsg.type === 'error' ? 'danger' : 'success'})`,
                    border: `1px solid var(--${statusMsg.type === 'error' ? 'danger' : 'success'})`
                }}>
                    {statusMsg.text}
                </div>
            )}

            {activeTab === 'Direct' && (
                <div className="card max-w-2xl mx-auto">
                    <h2 className="mb-4 flex items-center gap-2" style={{ fontSize: '1.25rem' }}>
                        <Send size={20} color="var(--accent-primary)" /> Send SMS
                    </h2>
                    <form onSubmit={handleSendDirect}>
                        <div className="form-group mb-4">
                            <label className="form-label">Select Recipient</label>
                            <select
                                className="form-select"
                                value={selectedCustomer}
                                onChange={(e) => setSelectedCustomer(e.target.value)}
                            >
                                <option value="">Choose a customer...</option>
                                <option value="ALL" style={{ fontWeight: 'bold', color: 'var(--accent-primary)' }}>📢 Send to All Customers</option>
                                {customers.map(c => (
                                    <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group mb-6">
                            <label className="form-label">Message Content</label>
                            <textarea
                                className="form-input"
                                rows="4"
                                placeholder="Type your message here..."
                                value={directMessage}
                                onChange={(e) => setDirectMessage(e.target.value)}
                                style={{ resize: 'vertical' }}
                            ></textarea>
                            <div className="flex justify-between mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                                <span>Gateway: <strong>Text.lk</strong></span>
                                {selectedCustomer === 'ALL' && <span style={{ color: 'var(--warning)', fontWeight: 'bold' }}>⚠️ Sending to {customers.length} people</span>}
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary w-full justify-center py-3">
                            <Send size={18} /> {selectedCustomer === 'ALL' ? 'Dispatch Bulk SMS' : 'Dispatch Message'}
                        </button>
                    </form>
                </div>
            )}

            {activeTab === 'Reminders' && (
                <div className="space-y-6">
                    <div className="card flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="bg-primary-light p-3 rounded-full" style={{ color: 'var(--accent-primary)', backgroundColor: 'var(--accent-light)' }}>
                                <Calendar size={24} />
                            </div>
                            <div>
                                <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Overdue Threshold</h3>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Identify instances unpaid for more than N days</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <label className="font-semibold">Duration (Days):</label>
                            <input
                                type="number"
                                className="form-input w-24"
                                min="1"
                                max="365"
                                value={days}
                                onChange={(e) => setDays(parseInt(e.target.value) || 1)}
                            />
                        </div>
                    </div>

                    <div className="card">
                        <h2 className="mb-4" style={{ fontSize: '1.25rem' }}>Customers Requiring Action</h2>
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Customer</th>
                                        <th>Phone</th>
                                        <th>Invoice ID</th>
                                        <th>Date</th>
                                        <th>Balance</th>
                                        <th className="text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td colSpan="6" className="text-center py-8">Scanning Ledger...</td></tr>
                                    ) : overdueInvoices.length > 0 ? (
                                        overdueInvoices.map(inv => (
                                            <tr key={inv.id}>
                                                <td style={{ fontWeight: 600 }}>{inv.customer_name}</td>
                                                <td>{inv.customer_phone}</td>
                                                <td style={{ fontFamily: 'monospace' }}>INV-{inv.id.toString().padStart(4, '0')}</td>
                                                <td>{new Date(inv.invoice_date).toLocaleDateString()}</td>
                                                <td style={{ color: 'var(--danger)', fontWeight: 600 }}>Rs. {inv.balance.toLocaleString()}</td>
                                                <td className="text-right">
                                                    <button
                                                        className="btn btn-primary btn-sm"
                                                        onClick={() => handleSendReminder(inv.customer_id, inv.customer_name, inv.balance, inv.id)}
                                                    >
                                                        <Send size={14} /> Send Reminder
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr><td colSpan="6" className="text-center py-8">No overdue invoices found for this threshold.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'SMSLogs' && (
                <div className="card animate-fade-in">
                    <h2 className="mb-4" style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Archive size={20} color="var(--accent-primary)" /> SMS Logs
                    </h2>
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Log ID</th>
                                    <th>Customer</th>
                                    <th>Phone</th>
                                    <th>Message</th>
                                    <th>Status</th>
                                    <th>Sent At</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan="6" className="text-center py-8">Loading SMS logs...</td></tr>
                                ) : smsLogs.length > 0 ? (
                                    smsLogs.map(log => (
                                        <tr key={log.id}>
                                            <td>#{log.id}</td>
                                            <td style={{ fontWeight: 600 }}>{log.customer_name || 'Unknown'}</td>
                                            <td style={{ fontFamily: 'monospace' }}>{log.phone || 'N/A'}</td>
                                            <td style={{ maxWidth: '300px', wordBreak: 'break-word', fontSize: '0.85rem' }}>{log.message}</td>
                                            <td>
                                                <span className={`badge badge-${log.status === 'Sent' ? 'success' : 'danger'}`}>
                                                    {log.status}
                                                </span>
                                            </td>
                                            <td>{new Date(log.sent_at).toLocaleString()}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan="6" className="text-center py-8">No SMS logs found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SMS;
