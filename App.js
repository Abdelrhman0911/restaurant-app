import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider, useAuth } from './context/AuthContext';

import Navbar from './components/common/Navbar';

// Client
import LoginPage        from './pages/client/LoginPage';
import RegisterPage     from './pages/client/RegisterPage';
import MenuPage         from './pages/client/MenuPage';
import CartPage         from './pages/client/CartPage';
import OrdersPage       from './pages/client/OrdersPage';
import OrderDetailPage  from './pages/client/OrderDetailPage';

// Admin
import AdminDashboard       from './pages/admin/AdminDashboard';
import AdminOrdersPage      from './pages/admin/AdminOrdersPage';
import AdminProductsPage    from './pages/admin/AdminProductsPage';
import AdminProductStatsPage from './pages/admin/AdminProductStatsPage';
import AdminUsersPage       from './pages/admin/AdminUsersPage';
import AdminSettingsPage    from './pages/admin/AdminSettingsPage';
import DriverStatsPage      from './pages/admin/DriverStatsPage';

// Driver
import DriverDashboard from './pages/driver/DriverDashboard';

const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin" />
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { user } = useAuth();
  if (user) {
    const routes = { admin: '/admin', driver: '/driver', client: '/menu' };
    return <Navigate to={routes[user.role] || '/menu'} replace />;
  }
  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-gray-50">
      {user && <Navbar />}
      <Routes>
        {/* Public */}
        <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Client */}
        <Route path="/menu"        element={<PrivateRoute roles={['client']}><MenuPage /></PrivateRoute>} />
        <Route path="/cart"        element={<PrivateRoute roles={['client']}><CartPage /></PrivateRoute>} />
        <Route path="/orders"      element={<PrivateRoute roles={['client']}><OrdersPage /></PrivateRoute>} />
        <Route path="/orders/:id"  element={<PrivateRoute roles={['client']}><OrderDetailPage /></PrivateRoute>} />

        {/* Admin */}
        <Route path="/admin"                  element={<PrivateRoute roles={['admin']}><AdminDashboard /></PrivateRoute>} />
        <Route path="/admin/orders"           element={<PrivateRoute roles={['admin']}><AdminOrdersPage /></PrivateRoute>} />
        <Route path="/admin/products"         element={<PrivateRoute roles={['admin']}><AdminProductsPage /></PrivateRoute>} />
        <Route path="/admin/products/stats"   element={<PrivateRoute roles={['admin']}><AdminProductStatsPage /></PrivateRoute>} />
        <Route path="/admin/users"            element={<PrivateRoute roles={['admin']}><AdminUsersPage /></PrivateRoute>} />
        <Route path="/admin/users/:id/stats"  element={<PrivateRoute roles={['admin']}><DriverStatsPage /></PrivateRoute>} />
        <Route path="/admin/settings"         element={<PrivateRoute roles={['admin']}><AdminSettingsPage /></PrivateRoute>} />

        {/* Driver */}
        <Route path="/driver" element={<PrivateRoute roles={['driver']}><DriverDashboard /></PrivateRoute>} />

        {/* Default */}
        <Route path="/" element={
          user
            ? <Navigate to={{ admin: '/admin', driver: '/driver', client: '/menu' }[user.role] || '/menu'} replace />
            : <Navigate to="/login" replace />
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
};

function App() {
  const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID || 'your-google-client-id';
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 3500,
              style: { fontFamily: 'Cairo, sans-serif', fontSize: '14px', borderRadius: '12px', padding: '12px 16px' },
              success: { iconTheme: { primary: '#10b981', secondary: 'white' } },
              error:   { iconTheme: { primary: '#ef4444', secondary: 'white' } },
            }}
          />
        </BrowserRouter>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}

export default App;
