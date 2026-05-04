import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Search, FileText, ArrowRight, Edit2, ArrowLeft, Trash2, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Invoices = () => {
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [customers, setCustomers] = useState([]);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState(null);
    const [editForm, setEditForm] = useState({ customer_id: '', invoice_date: '', items: [] });
    const [allProducts, setAllProducts] = useState([]);
    const navigate = useNavigate();

    const safeDate = (dateStr) => {
        if (!dateStr) return "";
        try {
            if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
                return dateStr.split(/[ T]/)[0];
            }
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) {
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
        fetchInvoices();
        fetchCustomers();
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const res = await axios.get('/products');
            setAllProducts(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchCustomers = async () => {
        try {
            const res = await axios.get('/customers');
            setCustomers(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchInvoices = async () => {
        try {
            setLoading(true);
            const response = await axios.get('/invoices');
            setInvoices(response.data);
        } catch (error) {
            console.error("Error fetching invoices:", error);
        } finally {
            setLoading(false);
        }
    };

    // delete invoice handler
    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this invoice?')) return;
        try {
            await axios.delete(`/invoices/${id}`);
            fetchInvoices();
        } catch (error) {
            alert('Failed to delete invoice');
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'Paid': return <span className="badge badge-success">Paid</span>;
            case 'Partial': return <span className="badge badge-warning">Partial</span>;
            case 'Unpaid': return <span className="badge badge-danger">Unpaid</span>;
            default: return <span className="badge">{status}</span>;
        }
    };

    const filteredInvoices = invoices.filter(inv =>
        inv.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.id.toString().includes(searchTerm)
    );

    return (
        <div className="animate-fade-in">
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h2 style={{ fontSize: '1.25rem' }}>Invoices List</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>View and manage customer invoices</p>
                </div>
                <button className="btn btn-primary" onClick={() => navigate('/invoices/create')}>
                    <Plus size={18} /> Create Invoice
                </button>
            </div>

            <div className="card w-full">
                <div className="flex justify-between items-center mb-4">
                    <div style={{ position: 'relative', width: '300px' }}>
                        <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Search by ID or Customer..."
                            style={{ paddingLeft: '2.5rem' }}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Inv ID</th>
                                <th>Customer Name</th>
                                <th>Date</th>
                                <th>Total (Rs.)</th>
                                <th>Paid (Rs.)</th>
                                <th>Balance (Rs.)</th>
                                <th>Status</th>
                                <th className="text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="8" className="text-center">Loading Invoices...</td></tr>
                            ) : filteredInvoices.length === 0 ? (
                                <tr><td colSpan="8" className="text-center" style={{ color: 'var(--text-muted)' }}>No invoices found.</td></tr>
                            ) : (
                                filteredInvoices.map(invoice => (
                                    <tr key={invoice.id}>
                                        <td style={{ fontWeight: 600 }}>#INV-{invoice.id.toString().padStart(4, '0')}</td>
                                        <td>{invoice.customer_name}</td>
                                        <td>{new Date(invoice.invoice_date).toLocaleDateString()}</td>
                                        <td>{invoice.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                                        <td style={{ color: 'var(--success)' }}>
                                            {(invoice.paid_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                        </td>
                                        <td style={{ fontWeight: 600, color: invoice.balance > 0 ? 'var(--danger)' : 'var(--success)' }}>
                                            {invoice.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                        </td>
                                        <td>{getStatusBadge(invoice.status)}</td>
                                        <td className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <button className="btn btn-secondary" style={{ padding: '0.4rem' }} title="Edit Invoice" onClick={async () => {
                                                    setLoading(true);
                                                    try {
                                                        const res = await axios.get(`/invoices/${invoice.id}`);
                                                        setEditingInvoice(res.data);
                                                        setEditForm({
                                                            customer_id: res.data.customer_id,
                                                            invoice_date: safeDate(res.data.invoice_date),
                                                            items: res.data.items.map(it => ({
                                                                product_id: it.product_id,
                                                                quantity: it.quantity,
                                                                price: it.price
                                                            }))
                                                        });
                                                        setShowEditModal(true);
                                                    } catch (err) {
                                                        alert("Failed to fetch invoice details");
                                                    } finally {
                                                        setLoading(false);
                                                    }
                                                }}>
                                                    <Edit2 size={16} />
                                                </button>
                                                <button className="btn btn-secondary" style={{ padding: '0.4rem' }} title="Print Invoice" onClick={() => navigate(`/invoices/${invoice.id}/print`)}>
                                                    <FileText size={16} />
                                                </button>
                                                <button className="btn btn-secondary" style={{ padding: '0.4rem 0.6rem' }} onClick={() => navigate('/payments')}>
                                                    Pay <ArrowRight size={14} />
                                                </button>
                                                <button className="btn btn-secondary" style={{ padding: '0.4rem', color: 'var(--danger)' }} onClick={() => handleDelete(invoice.id)} title="Delete Invoice">
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            {showEditModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">Edit Invoice #INV-{editingInvoice?.id.toString().padStart(4, '0')}</h3>
                            <button className="close-btn" onClick={() => setShowEditModal(false)}><ArrowLeft size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <form id="editInvoiceForm" onSubmit={async (e) => {
                                e.preventDefault();
                                try {
                                    await axios.put(`/invoices/${editingInvoice.id}`, editForm);
                                    setShowEditModal(false);
                                    fetchInvoices();
                                } catch (err) {
                                    alert(err.response?.data?.error || 'Update failed');
                                }
                            }}>
                                <div className="grid grid-cols-2 gap-4 mb-4">
                                    <div className="form-group">
                                        <label className="form-label">Customer</label>
                                        <select className="form-select" value={editForm.customer_id} onChange={(e) => setEditForm({ ...editForm, customer_id: e.target.value })}>
                                            {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Invoice Date</label>
                                        <input type="date" className="form-input" value={editForm.invoice_date} onChange={(e) => setEditForm({ ...editForm, invoice_date: e.target.value })} />
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <div className="flex justify-between items-center mb-2">
                                        <h4 className="text-sm font-semibold">Invoice Items</h4>
                                        <button type="button" className="btn btn-secondary py-1 px-2 text-xs" onClick={() => setEditForm({ ...editForm, items: [...editForm.items, { product_id: '', quantity: 1, price: 0 }] })}>
                                            <Plus size={14} /> Add Item
                                        </button>
                                    </div>
                                    <div className="table-container" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                        <table className="table table-sm">
                                            <thead>
                                                <tr>
                                                    <th>Product</th>
                                                    <th>Qty</th>
                                                    <th>Price</th>
                                                    <th>Total</th>
                                                    <th></th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {editForm.items.map((item, idx) => (
                                                    <tr key={idx}>
                                                        <td>
                                                            <select
                                                                className="form-select text-xs p-1"
                                                                value={item.product_id}
                                                                onChange={(e) => {
                                                                    const selectedProd = allProducts.find(p => p.id.toString() === e.target.value);
                                                                    const newItems = [...editForm.items];
                                                                    newItems[idx] = { ...item, product_id: e.target.value, price: selectedProd ? selectedProd.price : 0 };
                                                                    setEditForm({ ...editForm, items: newItems });
                                                                }}
                                                            >
                                                                <option value="">Select...</option>
                                                                {allProducts.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                                            </select>
                                                        </td>
                                                        <td>
                                                            <input type="number" className="form-input text-xs p-1 w-16" value={item.quantity} onChange={(e) => {
                                                                const newItems = [...editForm.items];
                                                                newItems[idx].quantity = parseFloat(e.target.value) || 0;
                                                                setEditForm({ ...editForm, items: newItems });
                                                            }} />
                                                        </td>
                                                        <td>
                                                            <input type="number" className="form-input text-xs p-1 w-20" value={item.price} onChange={(e) => {
                                                                const newItems = [...editForm.items];
                                                                newItems[idx].price = parseFloat(e.target.value) || 0;
                                                                setEditForm({ ...editForm, items: newItems });
                                                            }} />
                                                        </td>
                                                        <td className="text-xs">Rs. {(item.quantity * item.price).toLocaleString()}</td>
                                                        <td>
                                                            <button type="button" className="text-danger" onClick={() => {
                                                                const newItems = editForm.items.filter((_, i) => i !== idx);
                                                                setEditForm({ ...editForm, items: newItems });
                                                            }}><Trash2 size={14} /></button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="text-right mt-2 font-bold">
                                        Total: Rs. {editForm.items.reduce((sum, it) => sum + (it.quantity * it.price), 0).toLocaleString()}
                                    </div>
                                </div>
                            </form>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                            <button form="editInvoiceForm" type="submit" className="btn btn-primary">Save Changes</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Invoices;
