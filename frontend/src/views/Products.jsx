import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Search, Edit2, Trash2, X, Package } from 'lucide-react';

const Products = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const [formData, setFormData] = useState({ id: null, name: '', price: '', stock_quantity: '' });
    const [formError, setFormError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const response = await axios.get('/products');
            setProducts(response.data);
        } catch (error) {
            console.error("Error fetching products:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (product) => {
        setFormData({
            id: product.id,
            name: product.name,
            price: product.price,
            stock_quantity: product.stock_quantity
        });
        setIsEditMode(true);
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this product?')) return;
        try {
            await axios.delete(`/products/${id}`);
            fetchProducts();
        } catch (error) {
            alert('Failed to delete product');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        setIsSubmitting(true);

        try {
            if (!formData.name || !formData.price || formData.stock_quantity === '') {
                throw new Error('All fields are required.');
            }
            const payload = {
                name: formData.name,
                price: parseFloat(formData.price),
                stock_quantity: parseInt(formData.stock_quantity)
            };

            if (isEditMode) {
                await axios.put(`/products/${formData.id}`, payload);
            } else {
                await axios.post('/products', payload);
            }

            setFormData({ id: null, name: '', price: '', stock_quantity: '' });
            setShowModal(false);
            setIsEditMode(false);
            fetchProducts();
        } catch (error) {
            setFormError(error.response?.data?.error || error.message || 'Failed to save product');
        } finally {
            setIsSubmitting(false);
        }
    };

    const filteredProducts = products.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="animate-fade-in">
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h2 style={{ fontSize: '1.25rem' }}>Inventory Management</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Manage products and stock quantities</p>
                </div>
                <button className="btn btn-primary" onClick={() => { setIsEditMode(false); setFormData({ id: null, name: '', price: '', stock_quantity: '' }); setShowModal(true); }}>
                    <Plus size={18} /> Add Product
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '1.5rem', alignItems: 'start' }}>
                {/* Quick Stats Sidebar */}
                <div className="card flex-col gap-4">
                    <div className="flex items-center gap-3">
                        <div style={{ padding: '1rem', backgroundColor: 'var(--accent-light)', borderRadius: '12px', color: 'var(--accent-primary)' }}>
                            <Package size={24} />
                        </div>
                        <div>
                            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500, textTransform: 'uppercase' }}>No. of Items</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{products.length}</div>
                        </div>
                    </div>

                    <div style={{ height: '1px', backgroundColor: 'var(--border-color)', margin: '0.5rem 0' }}></div>

                    <div className="flex items-center gap-3">
                        <div style={{ padding: '1rem', backgroundColor: 'var(--warning-bg)', borderRadius: '12px', color: 'var(--warning)' }}>
                            <Package size={24} />
                        </div>
                        <div>
                            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500, textTransform: 'uppercase' }}>Low Stock</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                                {products.filter(p => p.stock_quantity < 20).length}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Products Table */}
                <div className="card w-full">
                    <div className="flex justify-between items-center mb-4">
                        <div style={{ position: 'relative', width: '300px' }}>
                            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Search inventory..."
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
                                    <th>ID</th>
                                    <th>Product Name</th>
                                    <th>Unit Price (Rs.)</th>
                                    <th>Stock Available</th>
                                    <th>Status</th>
                                    <th className="text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan="6" className="text-center">Loading Inventory...</td></tr>
                                ) : filteredProducts.length === 0 ? (
                                    <tr><td colSpan="6" className="text-center" style={{ color: 'var(--text-muted)' }}>No products found.</td></tr>
                                ) : (
                                    filteredProducts.map(product => (
                                        <tr key={product.id}>
                                            <td>#{product.id}</td>
                                            <td style={{ fontWeight: 600 }}>{product.name}</td>
                                            <td>{product.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                                            <td style={{ fontWeight: 600, color: product.stock_quantity < 20 ? 'var(--danger)' : 'var(--text-primary)' }}>
                                                {product.stock_quantity}
                                            </td>
                                            <td>
                                                {product.stock_quantity > 50 ? (
                                                    <span className="badge badge-success">In Stock</span>
                                                ) : product.stock_quantity > 0 ? (
                                                    <span className="badge badge-warning">Low Stock</span>
                                                ) : (
                                                    <span className="badge badge-danger">Out of Stock</span>
                                                )}
                                            </td>
                                            <td className="text-right">
                                                <div className="flex justify-center gap-2" style={{ justifyContent: 'flex-end' }}>
                                                    <button className="btn btn-secondary" style={{ padding: '0.4rem' }} onClick={() => handleEdit(product)}>
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button className="btn btn-secondary" style={{ padding: '0.4rem', color: 'var(--danger)' }} onClick={() => handleDelete(product.id)}>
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
            </div>

            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">{isEditMode ? 'Edit Product' : 'Add New Product'}</h3>
                            <button className="close-btn" onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>

                        <div className="modal-body">
                            {formError && (
                                <div className="mb-4 p-3 rounded-md" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)', fontSize: '0.9rem', borderLeft: '3px solid var(--danger)' }}>
                                    {formError}
                                </div>
                            )}
                            <form id="addProductForm" onSubmit={handleSubmit}>
                                <div className="form-group">
                                    <label className="form-label">Product Name / Roll Type</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="e.g. Cotton Red 2M"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                                <div className="flex gap-4">
                                    <div className="form-group flex-1">
                                        <label className="form-label">Price (Rs.)</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            className="form-input"
                                            placeholder="0.00"
                                            value={formData.price}
                                            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group flex-1">
                                        <label className="form-label">Initial Stock</label>
                                        <input
                                            type="number"
                                            className="form-input"
                                            placeholder="e.g. 100"
                                            value={formData.stock_quantity}
                                            onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </form>
                        </div>

                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            <button form="addProductForm" type="submit" className="btn btn-primary" disabled={isSubmitting}>
                                {isSubmitting ? 'Saving...' : (isEditMode ? 'Update Product' : 'Save Product')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Products;
