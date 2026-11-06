import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Home from './pages/Home';
import Login from './pages/Login';
import Order from './pages/Order';
import Dashboard from './pages/Dashboard';
import ManageProducts from './pages/ManageProducts';
import Reports from './pages/Reports';
import MyOrders from './pages/MyOrders';
import SuperAdminLogin from './pages/SuperAdminLogin';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import NotFound from './pages/NotFound';
import ThankYou from './pages/ThankYou';
import InventoryReport from './pages/InventoryReport';


// Last login karyo hato e restaurant no login page; nahi to Home
const loginPath = () => {
  const c = localStorage.getItem('restaurantCode');
  return c ? `/${c}/login` : '/';
};

function ProtectedRoute({ children, adminOnly }) {
  const { user, loading } = useAuth();

  useEffect(() => {
    const handlePageShow = (e) => {
      if (e.persisted && !localStorage.getItem('token')) {
        window.location.href = loginPath();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  if (loading) return null;
  if (!user || !localStorage.getItem('token')) return <Navigate to={loginPath()} replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/order" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/:code/login" element={<Login />} />

        <Route path="/dashboard" element={<ProtectedRoute adminOnly><Dashboard /></ProtectedRoute>} />
        <Route path="/order" element={<ProtectedRoute><Order /></ProtectedRoute>} />
        <Route path="/products" element={<ProtectedRoute adminOnly><ManageProducts /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute adminOnly><Reports /></ProtectedRoute>} />
        <Route path="/my-orders" element={<ProtectedRoute><MyOrders /></ProtectedRoute>} />

        <Route path="/super-admin/login" element={<SuperAdminLogin />} />
        <Route path="/super-admin/dashboard" element={<SuperAdminDashboard />} />

        <Route path="/thank-you" element={<ThankYou />} />
        <Route path="*" element={<NotFound />} />
        <Route path="/inventory" element={<InventoryReport />} />
      </Routes>
    </BrowserRouter>
  );
}