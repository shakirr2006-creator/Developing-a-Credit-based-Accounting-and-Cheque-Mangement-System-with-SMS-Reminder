import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Users,
    FileText,
    AlertCircle,
    TrendingUp,
    ArrowUpRight
} from 'lucide-react';

const Dashboard = () => {
    const [stats, setStats] = useState({
        total_receivable: 0,
        total_overdue_cheques: 0,
        total_customers: 0,
        total_unpaid_invoices: 0
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchDashboardStats();
    }, []);

    const fetchDashboardStats = async () => {
        try {
            setLoading(true);
            const response = await axios.get('/dashboard');
            setStats(response.data);
            setError(null);
        } catch (err) {
            console.error("Dashboard fetch error", err);
            setError('Failed to load dashboard data. Please make sure the backend is running.');
        } finally {
            setLoading(false);
        }
    };

    const statCards = [
        {
            title: 'Total Receivable',
            value: `Rs. ${stats.total_receivable.toLocaleString()}`,
            icon: <TrendingUp size={24} color="var(--success)" />,
            color: 'success'
        },
        {
            title: 'Overdue Cheques',
            value: stats.total_overdue_cheques,
            icon: <AlertCircle size={24} color="var(--danger)" />,
            color: 'danger'
        },
        {
            title: 'Total Customers',
            value: stats.total_customers,
            icon: <Users size={24} color="var(--accent-primary)" />,
            color: 'primary'
        },
        {
            title: 'Unpaid Invoices',
            value: stats.total_unpaid_invoices,
            icon: <FileText size={24} color="var(--warning)" />,
            color: 'warning'
        }
    ];

    if (loading) return <div>Loading dashboard...</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h2 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>Overview</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Welcome to Pay Track management application</p>
                </div>
                <button className="btn btn-secondary" onClick={fetchDashboardStats}>
                    Refresh Data
                </button>
            </div>

            {error && (
                <div className="card mb-4" style={{ backgroundColor: 'var(--danger-bg)', borderColor: 'var(--danger)' }}>
                    <div className="flex items-center gap-2" style={{ color: 'var(--danger)' }}>
                        <AlertCircle size={20} />
                        <span style={{ fontWeight: 500 }}>{error}</span>
                    </div>
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                {statCards.map((stat, index) => (
                    <div key={index} className="card flex-col animate-slide-in" style={{ height: '100%', animationDelay: `${index * 0.1}s` }}>
                        <div className="mb-4">
                            <div
                                style={{
                                    padding: '0.75rem',
                                    borderRadius: '12px',
                                    backgroundColor: `var(--${stat.color}-bg)`,
                                    width: 'fit-content'
                                }}
                            >
                                {stat.icon}
                            </div>
                        </div>

                        <div>
                            <div style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                                {stat.value}
                            </div>
                            <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontWeight: 500 }}>
                                {stat.title}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Chart Placeholder Area */}
            <div className="card animate-slide-in" style={{ animationDelay: '0.4s', minHeight: '300px', display: 'flex', flexDirection: 'column' }}>
                <h3 className="mb-4">Recent Actvivity</h3>
                <div className="flex-1 rounded-md" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px dashed var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                    Chart visualization component will mount here...
                </div>
            </div>
        </div >
    );
};

export default Dashboard;
