import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';

const InvoicePrint = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInvoiceDetail = async () => {
            try {
                // Fetch with cache busting to ensure we get latest data
                const response = await axios.get(`/invoices/${id}?t=${Date.now()}`);
                console.log("Invoice Data Received:", response.data);
                setInvoice(response.data);
            } catch (error) {
                console.error("Error fetching invoice details:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchInvoiceDetail();
    }, [id]);

    const handlePrint = () => {
        window.print();
    };

    if (loading) return <div className="loading-screen">Preparing document...</div>;
    if (!invoice) return <div className="error-screen">Invoice not found.</div>;

    // Solid dark color for all text
    const mainColor = "#111827";

    return (
        <div className="invoice-print-wrapper">
            <style>
                {`
                @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap');
                
                .invoice-print-wrapper {
                    font-family: 'Outfit', sans-serif;
                    background-color: #f3f4f6;
                    min-height: 100vh;
                    padding: 2rem;
                    color: ${mainColor} !important;
                }

                .controls-panel {
                    max-width: 800px;
                    margin: 0 auto 1.5rem;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .back-btn {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    background: none;
                    border: none;
                    color: #6b7280;
                    font-weight: 500;
                    cursor: pointer;
                    transition: color 0.15s;
                }

                .back-btn:hover {
                    color: ${mainColor};
                }

                .print-btn {
                    background-color: ${mainColor};
                    color: white !important;
                    border: none;
                    padding: 0.6rem 1.5rem;
                    border-radius: 6px;
                    font-weight: 600;
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    cursor: pointer;
                    transition: background-color 0.15s;
                }

                .print-btn:hover {
                    background-color: #000000;
                }

                .invoice-document {
                    background-color: white;
                    max-width: 800px;
                    margin: 0 auto;
                    padding: 4rem;
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
                    position: relative;
                    min-height: 297mm;
                    color: ${mainColor} !important;
                }

                /* Force color on ALL elements including spans, ps, etc. */
                .invoice-document * {
                    color: ${mainColor} !important;
                    opacity: 1 !important;
                }

                .invoice-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 4rem;
                }

                .title-section h1 {
                    font-size: 3.5rem;
                    font-weight: 800;
                    margin: 0;
                    letter-spacing: -0.05em;
                }

                .meta-row {
                    display: flex;
                    gap: 1.5rem;
                    margin-top: 1rem;
                }

                .meta-item b {
                    display: block;
                    font-size: 0.75rem;
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                }

                .meta-item span {
                    font-size: 1rem;
                    font-weight: 500;
                }

                .company-details {
                    text-align: right;
                }

                .logo-container {
                    display: flex;
                    align-items: center;
                    justify-content: flex-end;
                    gap: 0.75rem;
                    margin-bottom: 1rem;
                }

                .logo-square {
                    width: 36px;
                    height: 36px;
                    background-color: ${mainColor} !important;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transform: rotate(45deg);
                }

                .logo-inner {
                    width: 18px;
                    height: 18px;
                    border: 2px solid white !important;
                    transform: rotate(-45deg);
                    background-color: transparent !important;
                }

                .company-info h2 {
                    margin: 0;
                    font-size: 1.5rem;
                    font-weight: 800;
                    text-transform: uppercase;
                    letter-spacing: -0.02em;
                }

                .company-info p {
                    margin: 0;
                    font-size: 0.75rem;
                    font-weight: 700;
                    letter-spacing: 0.1em;
                }

                .bill-to-section {
                    margin-bottom: 4rem;
                }

                .bill-to-section b {
                    font-size: 0.8rem;
                    text-transform: uppercase;
                    display: block;
                    margin-bottom: 0.5rem;
                    letter-spacing: 0.05em;
                }

                .customer-name {
                    font-size: 1.5rem;
                    font-weight: 800;
                    margin-bottom: 0.25rem;
                    text-transform: capitalize;
                }

                .customer-details {
                    font-size: 1.1rem;
                    line-height: 1.4;
                    font-weight: 500;
                }

                .customer-id-line {
                    font-size: 0.9rem;
                    font-weight: 600;
                    margin-top: 0.5rem;
                }

                .items-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 3rem;
                }

                .items-table th {
                    text-align: left;
                    font-size: 0.85rem;
                    font-weight: 800;
                    text-transform: uppercase;
                    border-bottom: 4px solid ${mainColor} !important;
                    padding: 0.75rem 0.5rem;
                    letter-spacing: 0.05em;
                }

                .items-table td {
                    padding: 1.5rem 0.5rem;
                    border-bottom: 1px solid #e5e7eb;
                    font-size: 1.1rem;
                }

                .item-id { width: 45px; font-weight: 600; }
                .item-name { font-weight: 800; }
                .item-qty { text-align: center; width: 80px; font-weight: 700; }
                .item-price { text-align: right; width: 140px; font-weight: 600; }
                .item-amount { text-align: right; font-weight: 800; width: 150px; }

                .totals-section {
                    display: flex;
                    justify-content: flex-end;
                    padding-top: 1rem;
                }

                .totals-container {
                    width: 360px; /* slightly wider to avoid wrapping */
                    border-top: 5px solid ${mainColor} !important;
                    padding-top: 1.5rem;
                }

                .total-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    white-space: nowrap; /* prevent wrapping of label and amount */
                }

                .total-label {
                    font-size: 1.75rem;
                    font-weight: 800;
                    text-transform: uppercase;
                    letter-spacing: -0.02em;
                }

                .total-amount {
                    font-size: 2rem;
                    font-weight: 900;
                }

                .thank-you-footer {
                    position: absolute;
                    bottom: 4rem;
                    left: 4rem;
                    right: 4rem;
                    border-top: 2px solid ${mainColor} !important;
                    padding-top: 2rem;
                    text-align: center;
                    font-size: 1rem;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                }

                .loading-screen {
                    height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background-color: #f3f4f6;
                    font-weight: 800;
                    font-size: 1.5rem;
                }

                @media print {
                    .invoice-print-wrapper { background-color: transparent !important; padding: 0 !important; }
                    .invoice-document { box-shadow: none !important; margin: 0 !important; padding: 2cm !important; max-width: none !important; width: 100% !important; }
                    .no-print { display: none !important; }
                    body { -webkit-print-color-adjust: exact; background-color: white !important; }
                    @page { margin: 0; size: auto; }
                }
                `}
            </style>

            <div className="controls-panel no-print">
                <button onClick={() => navigate(-1)} className="back-btn">
                    <ArrowLeft size={18} /> BACK TO INVOICES
                </button>
                <button onClick={handlePrint} className="print-btn">
                    <Printer size={18} /> GENERATE PDF
                </button>
            </div>

            <div className="invoice-document">
                <header className="invoice-header">
                    <div className="title-section">
                        <h1>INVOICE</h1>
                        <div className="meta-row">
                            <div className="meta-item">
                                <b>Invoice No:</b>
                                <span>#INV-{invoice.id.toString().padStart(4, '0')}</span>
                            </div>
                            <div className="meta-item">
                                <b>Date:</b>
                                <span>{new Date(invoice.invoice_date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                            </div>
                        </div>
                    </div>

                    <div className="company-details">
                        <div className="logo-container">
                            <div className="company-info">
                                <h2>Pay Track</h2>
                                <p>TEXTILE ACCOUNTING SYSTEM</p>
                            </div>
                            <div className="logo-square">
                                <div className="logo-inner"></div>
                            </div>
                        </div>
                    </div>
                </header>

                <div className="bill-to-section">
                    <b>Bill to:</b>
                    {/* Multi-fallback for customer name to ensure visibility */}
                    <div className="customer-name">{invoice.customer_name || invoice.customer?.name || "VALUED CUSTOMER"}</div>
                    <div className="customer-details">
                        {(invoice.address || invoice.customer?.address) ? (
                            <p>{invoice.address || invoice.customer?.address}</p>
                        ) : (
                            <p style={{ fontStyle: 'italic', opacity: 0.7 }}>No address provided</p>
                        )}
                        {(invoice.phone || invoice.customer?.phone) && (
                            <p>Tel: {invoice.phone || invoice.customer?.phone}</p>
                        )}
                        <div className="customer-id-line">Customer ID: {invoice.customer_id.toString().padStart(4, '0')}</div>
                    </div>
                </div>

                <table className="items-table">
                    <thead>
                        <tr>
                            <th className="item-id">Item</th>
                            {/* Renamed to Products per user request */}
                            <th>Products</th>
                            <th className="item-qty">Qty</th>
                            <th className="item-price">Price</th>
                            <th className="item-amount">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {invoice.items && invoice.items.map((item, idx) => (
                            <tr key={idx}>
                                <td className="item-id">{idx + 1}.</td>
                                <td className="item-name">
                                    {/* Multi-fallback to capture any product name variant */}
                                    {item.product_name || item.name || item.product?.name || item.description || "Product Item"}
                                </td>
                                <td className="item-qty">{item.quantity}</td>
                                <td className="item-price">Rs. {Number(item.price).toLocaleString()}</td>
                                <td className="item-amount">Rs. {(Number(item.quantity) * Number(item.price)).toLocaleString()}</td>
                            </tr>
                        ))}
                        {(!invoice.items || invoice.items.length === 0) && (
                            <tr>
                                <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', fontWeight: 700 }}>
                                    NO PRODUCTS RECORDED
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                <div className="totals-section">
                    <div className="totals-container">
                        <div className="total-row">
                            <span className="total-label">Total</span>
                            <span className="total-amount">Rs. {Number(invoice.total_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                    </div>
                </div>

                <div className="thank-you-footer">
                    Thank you for your business.
                </div>
            </div>
        </div>
    );
};

export default InvoicePrint;
