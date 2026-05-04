import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    Home,
    Users,
    Package,
    FileText,
    CreditCard,
    LogOut,
    Settings,
    Bell,
    MessageSquare
} from 'lucide-react';

const Layout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { path: '/', label: 'Dashboard', icon: <Home size={20} /> },
        { path: '/customers', label: 'Customers', icon: <Users size={20} /> },
        { path: '/products', label: 'Inventory', icon: <Package size={20} /> },
        { path: '/invoices', label: 'Invoices', icon: <FileText size={20} /> },
        { path: '/payments', label: 'Payments & Cheques', icon: <CreditCard size={20} /> },
        { path: '/sms', label: 'SMS & Reminders', icon: <MessageSquare size={20} /> },
    ];

    return (
        <div className="app-container">
            {/* Sidebar Navigation */}
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div className="sidebar-logo">
                        <span className="sidebar-logo-icon">💳</span>
                        Pay Track
                    </div>
                </div>

                <nav className="sidebar-nav">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                            end={item.path === '/'}
                        >
                            {item.icon}
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="user-profile">
                        <div className="user-avatar">
                            {user?.role ? user.role.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div className="user-info">
                            <span className="user-name">Welcome Back</span>
                            <span className="user-role">{user?.role || 'User'}</span>
                        </div>
                    </div>
                    <button className="btn btn-secondary w-full justify-center" onClick={handleLogout}>
                        <LogOut size={18} />
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="main-wrapper">
                <header className="top-header justify-between">
                    <h1 className="page-title">Management System</h1>
                    <div className="flex items-center gap-4">
                        <button className="btn btn-secondary" style={{ padding: '0.5rem', borderRadius: '50%' }}>
                            <Settings size={20} />
                        </button>
                    </div>
                </header>

                <div className="content-area animate-fade-in">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default Layout;
