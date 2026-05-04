import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, ArrowLeft, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const InvoiceCreate = () => {
    const navigate = useNavigate();
    const [customers, setCustomers] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        customer_id: '',
        invoice_date: new Date().toISOString().split('T')[0],
        items: [{ product_id: '', quantity: 1 }]
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [custRes, prodRes] = await Promise.all([
                axios.get('/customers'),
                axios.get('/products')
            ]);
            setCustomers(custRes.data);
            setProducts(prodRes.data.filter(p => p.stock_quantity > 0)); // Only show in-stock items
        } catch (err) {
            console.error("Error fetching data:", err);
            setError('Failed to load customers or products.');
        } finally {
            setLoading(false);
        }
    };

    const handleItemChange = (index, field, value) => {
        const newItems = [...formData.items];
        newItems[index][field] = value;

        // Auto validate quantity against stock limits if needed
        if (field === 'product_id') {
            newItems[index]['quantity'] = 1; // Reset quantity on product change
        }

        setFormData({ ...formData, items: newItems });
    };

    const addItem = () => {
        setFormData({
            ...formData,
            items: [...formData.items, { product_id: '', quantity: 1 }]
        });
    };

    const removeItem = (index) => {
        if (formData.items.length === 1) return;
        const newItems = formData.items.filter((_, i) => i !== index);
        setFormData({ ...formData, items: newItems });
    };

    const calculateTotal = () => {
        let total = 0;
        formData.items.forEach(item => {
            if (item.product_id) {
                const product = products.find(p => p.id.toString() === item.product_id);
                if (product) {
                    total += product.price * item.quantity;
                }
            }
        });
        return total;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!formData.customer_id) {
            setError('Please select a customer.');
            return;
        }

        // Validate items
        const validItems = formData.items.filter(item => item.product_id && item.quantity > 0);
        if (validItems.length === 0) {
            setError('Please add at least one valid product.');
            return;
        }

        setSubmitting(true);
        try {
            await axios.post('/create-invoice', {
                ...formData,
                items: validItems
            });
            navigate('/invoices');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to create invoice. Check stock quantities.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div>Loading resources...</div>;

    return (
        <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
            <button className="btn btn-secondary mb-4" onClick={() => navigate('/invoices')}>
                <ArrowLeft size={18} /> Back to Invoices
            </button>

            <div className="card">
                <h2 className="mb-4" style={{ fontSize: '1.25rem' }}>Create New Invoice</h2>

                {error && (
                    <div className="mb-4 p-3 rounded-md" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)', fontSize: '0.9rem', borderLeft: '3px solid var(--danger)' }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="flex gap-4 mb-4">
                        <div className="form-group flex-1">
                            <label className="form-label">Customer</label>
                            <select
                                className="form-select"
                                value={formData.customer_id}
                                onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                            >
                                <option value="">Select a customer...</option>
                                {customers.map(c => (
                                    <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group" style={{ width: '200px' }}>
                            <label className="form-label">Invoice Date</label>
                            <input
                                type="date"
                                className="form-input"
                                value={formData.invoice_date}
                                onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="mb-4">
                        <h3 className="form-label" style={{ fontSize: '1rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                            Order Items
                        </h3>

                        {formData.items.map((item, index) => (
                            <div key={index} className="flex gap-4 items-end mb-3 pb-3" style={{ borderBottom: index < formData.items.length - 1 ? '1px dashed var(--border-color)' : 'none' }}>
                                <div className="form-group mb-0 flex-1">
                                    <label className="form-label">Product</label>
                                    <select
                                        className="form-select"
                                        value={item.product_id}
                                        onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                                    >
                                        <option value="">Select Product...</option>
                                        {products.map(p => (
                                            <option key={p.id} value={p.id}>{p.name} (Rs. {p.price})</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group mb-0" style={{ width: '120px' }}>
                                    <label className="form-label">Qty</label>
                                    <input
                                        type="number"
                                        min="1"
                                        className="form-input"
                                        value={item.quantity}
                                        onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value) || 0)}
                                    />
                                </div>

                                <div className="form-group mb-0 flex items-center justify-center p-2">
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        style={{ padding: '0.5rem', color: formData.items.length > 1 ? 'var(--danger)' : 'var(--text-muted)' }}
                                        onClick={() => removeItem(index)}
                                        disabled={formData.items.length === 1}
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        ))}

                        <button type="button" className="btn btn-secondary mt-2" onClick={addItem}>
                            <Plus size={16} /> Add Another Item
                        </button>
                    </div>

                    <div style={{ padding: '1.5rem', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', marginTop: '2rem' }}>
                        <div className="flex justify-between items-center">
                            <span style={{ fontSize: '1.25rem', color: 'var(--text-secondary)' }}>Total Amount:</span>
                            <span style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                                Rs. {calculateTotal().toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </span>
                        </div>
                    </div>

                    <div className="flex justify-end mt-6 gap-4">
                        <button type="button" className="btn btn-secondary" onClick={() => navigate('/invoices')}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting ? 'Creating...' : <><Save size={18} /> Create Final Invoice</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default InvoiceCreate;
