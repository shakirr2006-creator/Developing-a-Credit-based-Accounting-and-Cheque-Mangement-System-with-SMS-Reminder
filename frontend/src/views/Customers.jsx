import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Search, Edit2, Trash2, X } from 'lucide-react';

const Customers = () => {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const [formData, setFormData] = useState({ name: '', phone: '', address: '' });
    const [editingCustomer, setEditingCustomer] = useState(null);
    const [formError, setFormError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchCustomers();
    }, []);

    const fetchCustomers = async () => {
        try {
            setLoading(true);
            const response = await axios.get('/customers');
            setCustomers(response.data);
        } catch (error) {
            console.error("Error fetching customers:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (customer) => {
        setEditingCustomer(customer);
        setFormData({ name: customer.name, phone: customer.phone, address: customer.address || '' });
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingCustomer(null);
        setFormData({ name: '', phone: '', address: '' });
        setFormError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        setIsSubmitting(true);

        try {
            if (!formData.name || !formData.phone) {
                throw new Error('Name and Phone are required.');
            }

            if (editingCustomer) {
                await axios.put(`/customers/${editingCustomer.id}`, formData);
            } else {
                await axios.post('/customers', formData);
            }

            handleCloseModal();
            fetchCustomers();
        } catch (error) {
            setFormError(error.response?.data?.error || error.message || 'Failed to save customer');
        } finally {
            setIsSubmitting(false);
        }
    };

    // delete handler for customers
    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this customer?')) return;
        try {
            await axios.delete(`/customers/${id}`);
            fetchCustomers();
        } catch (error) {
            alert('Failed to delete customer');
        }
    };

    const filteredCustomers = customers.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phone.includes(searchTerm)
    );

    return (
        <div className="animate-fade-in">
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h2 style={{ fontSize: '1.25rem' }}>Customer Directories</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Manage wholesale textile clients</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                    <Plus size={18} /> Add Customer
                </button>
            </div>

            <div className="card mb-4">
                <div className="flex justify-between items-center mb-4">
                    <div style={{ position: 'relative', width: '300px' }}>
                        <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Search customers..."
                            style={{ paddingLeft: '2.5rem' }}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="text-secondary" style={{ fontSize: '0.9rem' }}>
                        Total: {customers.length} records
                    </div>
                </div>

                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Phone Number</th>
                                <th>Address</th>
                                <th>Joined</th>
                                <th className="text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="6" className="text-center">Loading Data...</td></tr>
                            ) : filteredCustomers.length === 0 ? (
                                <tr><td colSpan="6" className="text-center" style={{ color: 'var(--text-muted)' }}>No customers found.</td></tr>
                            ) : (
                                filteredCustomers.map(customer => (
                                    <tr key={customer.id}>
                                        <td>#{customer.id}</td>
                                        <td style={{ fontWeight: 600 }}>{customer.name}</td>
                                        <td>{customer.phone}</td>
                                        <td>{customer.address || '-'}</td>
                                        <td>{new Date(customer.created_at).toLocaleDateString()}</td>
                                        <td className="text-right">
                                            <div className="flex justify-center gap-2" style={{ justifyContent: 'flex-end' }}>
                                                <a href={`/customers/${customer.id}`} className="btn btn-secondary" style={{ padding: '0.4rem', color: 'var(--accent-primary)' }}>
                                                    View Profile
                                                </a>
                                                <button className="btn btn-secondary" style={{ padding: '0.4rem' }} onClick={() => handleEdit(customer)}>
                                                    <Edit2 size={16} />
                                                </button>
                                                <button className="btn btn-secondary" style={{ padding: '0.4rem', color: 'var(--danger)' }} onClick={() => handleDelete(customer.id)}>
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

            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</h3>
                            <button className="close-btn" onClick={handleCloseModal}><X size={20} /></button>
                        </div>

                        <div className="modal-body">
                            {formError && (
                                <div className="mb-4 p-3 rounded-md" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)', fontSize: '0.9rem', borderLeft: '3px solid var(--danger)' }}>
                                    {formError}
                                </div>
                            )}
                            <form id="addCustomerForm" onSubmit={handleSubmit}>
                                <div className="form-group">
                                    <label className="form-label">Full Name</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="e.g. John Doe Wholesale"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Phone Number</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="+94 7X XXX XXXX"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Address (Optional)</label>
                                    <textarea
                                        className="form-textarea"
                                        rows="3"
                                        placeholder="Street, City"
                                        value={formData.address}
                                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                    ></textarea>
                                </div>
                            </form>
                        </div>

                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={handleCloseModal}>Cancel</button>
                            <button form="addCustomerForm" type="submit" className="btn btn-primary" disabled={isSubmitting}>
                                {isSubmitting ? 'Saving...' : (editingCustomer ? 'Update Customer' : 'Save Customer')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Customers;
