import React, { useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Import Views
import Login from './views/Login';
import Dashboard from './views/Dashboard';
import Customers from './views/Customers';
import Products from './views/Products';
import Invoices from './views/Invoices';
import InvoiceCreate from './views/InvoiceCreate';
import Payments from './views/Payments';
import SMS from './views/SMS';
import CustomerProfile from './views/CustomerProfile';
import InvoicePrint from './views/InvoicePrint';
import PaymentReceipt from './views/PaymentReceipt';
import Layout from './components/Layout';

// Protected Route Component
const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div>Loading...</div>;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && user?.role !== 'Admin') {
    return <Navigate to="/" replace />; // Or to a 'forbidden' page
  }

  return children;
};

// Main App Component
function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Protected Layout Routes */}
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerProfile />} />
        <Route path="products" element={<Products />} />
        <Route path="invoices" element={<Invoices />} />
        <Route path="invoices/create" element={<InvoiceCreate />} />
        <Route path="payments" element={<Payments />} />
        <Route path="sms" element={<SMS />} />
      </Route>

      {/* Print Routes - Outside Layout for clean printing */}
      <Route path="/invoices/:id/print" element={<ProtectedRoute><InvoicePrint /></ProtectedRoute>} />
      <Route path="/payments/:id/print" element={<ProtectedRoute><PaymentReceipt /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
