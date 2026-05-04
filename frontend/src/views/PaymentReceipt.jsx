import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft, CheckCircle2, MapPin, Phone, Globe } from 'lucide-react';

const PaymentReceipt = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [payment, setPayment] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPayment = async () => {
            try {
                const response = await axios.get(`/payments/${id}`);
                setPayment(response.data);
            } catch (error) {
                console.error("Error fetching payment:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchPayment();
    }, [id]);

    if (loading) return <div className="p-10 text-center font-sans text-slate-400 animate-pulse">Initializing modern voucher...</div>;
    if (!payment) return <div className="p-10 text-center text-rose-500 font-bold font-sans">Voucher record not found.</div>;

    return (
        <div className="bg-slate-50 min-h-screen p-4 md:p-12 no-print-bg font-sans">
            <style>
                {`
                @media print {
                    body { background: white !important; -webkit-print-color-adjust: exact; }
                    .no-print { display: none !important; }
                    .receipt-container { 
                        width: 148mm; 
                        margin: 0 auto;
                        padding: 0;
                        box-shadow: none !important;
                        border: none !important;
                    }
                    @page { size: A5 landscape; margin: 0; }
                }
                .voucher-gradient { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); }
                .accent-pill { width: 6px; background: #0f172a; height: 100%; position: absolute; left: 0; top: 0; }
                `}
            </style>

            <div className="max-w-2xl mx-auto mb-8 flex justify-between items-center no-print">
                <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-500 hover:text-slate-900 transition-colors font-bold text-sm uppercase tracking-widest">
                    <ArrowLeft size={18} /> Cancel
                </button>
                <button onClick={() => window.print()} className="flex items-center gap-3 bg-slate-900 text-white px-8 py-3 rounded-full font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:scale-105 transition-all">
                    <Printer size={18} /> Print Voucher
                </button>
            </div>

            <div className="receipt-container max-w-xl mx-auto bg-white shadow-2xl relative overflow-hidden" style={{ borderRadius: '8px' }}>
                <div className="accent-pill"></div>

                <div className="p-12">
                    {/* Brand */}
                    <div className="flex justify-between items-start mb-16">
                        <div>
                            <h1 className="text-3xl font-black tracking-tighter text-slate-900 italic">PAY TRACK</h1>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="h-[1px] w-4 bg-slate-200"></span>
                                <p className="text-[9px] uppercase tracking-[0.4em] font-black text-slate-300">Transaction Voucher</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-1">Receipt Number</div>
                            <div className="text-2xl font-black text-slate-900 font-mono tracking-tighter">#RX-{payment.id.toString().padStart(5, '0')}</div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="mb-16 space-y-8">
                        <div>
                            <div className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] mb-3">Customer Entity</div>
                            <div className="text-xl font-black text-slate-900 border-b-2 border-slate-50 pb-2">{payment.customer_name}</div>
                        </div>

                        <div className="grid grid-cols-2 gap-8">
                            <div>
                                <div className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] mb-2">Issue Date</div>
                                <div className="text-sm font-bold text-slate-700">{new Date(payment.payment_date).toLocaleDateString(undefined, { dateStyle: 'long' })}</div>
                            </div>
                            <div>
                                <div className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] mb-2">Payment Method</div>
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                                    <span className="text-sm font-black text-slate-900 uppercase tracking-widest">{payment.payment_type}</span>
                                </div>
                            </div>
                        </div>

                        {payment.cheque_number && (
                            <div>
                                <div className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] mb-2">Cheque Reference</div>
                                <div className="text-sm font-mono font-bold text-slate-900 bg-slate-50 px-3 py-2 rounded border border-slate-100 italic">#{payment.cheque_number} &bull; {payment.bank || 'Standard Bank'}</div>
                            </div>
                        )}
                    </div>

                    {/* Hero Amount */}
                    <div className="voucher-gradient text-white p-10 rounded-xl mb-12 flex justify-between items-center shadow-inner">
                        <div>
                            <div className="text-[9px] font-black text-white/40 uppercase tracking-[0.3em] mb-1">Total Amount Deposited</div>
                            <div className="text-xs text-white/60 font-medium">Payment for Invoice #{payment.invoice_id.toString().padStart(4, '0')}</div>
                        </div>
                        <div className="text-4xl font-black tracking-tighter">
                            <span className="text-lg font-bold opacity-30 mr-2">Rs.</span>
                            {payment.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                    </div>

                    {/* Bottom */}
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-5 text-slate-300">
                            <CheckCircle2 size={40} className="text-emerald-500" strokeWidth={1} />
                            <div>
                                <div className="text-[10px] font-black uppercase tracking-widest text-slate-900">Finalized</div>
                                <div className="text-[10px] text-slate-400 font-medium mt-0.5">Automated Ledger Settlement Success</div>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="h-12 w-40 border-b-2 border-slate-900 mb-2"></div>
                            <div className="text-[8px] uppercase font-black text-slate-300 tracking-[0.2em] pr-4">Finance Department</div>
                        </div>
                    </div>
                </div>

                {/* Footer Bar */}
                <div className="bg-slate-900 px-12 py-5 flex justify-between items-center text-white/30">
                    <div className="flex gap-6 text-[8px] font-black uppercase tracking-widest">
                        <div className="flex items-center gap-1.5"><MapPin size={12} className="opacity-50" /> Head Office</div>
                        <div className="flex items-center gap-1.5"><Globe size={12} className="opacity-50" /> PAYTRACK.LK</div>
                    </div>
                    <div className="text-[8px] font-black uppercase tracking-widest opacity-20">Confidential Receipt &bull; Copy No 1</div>
                </div>
            </div>

            <p className="mt-8 text-center text-[9px] font-black text-slate-300 uppercase tracking-[0.5em] no-print">Premium Financial Documentation</p>
        </div>
    );
};

export default PaymentReceipt;
