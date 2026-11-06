import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaChartLine, FaReceipt, FaWarehouse, FaBox, FaChartPie, FaRightFromBracket, FaUtensils, FaUser, FaChevronLeft, FaChevronRight } from 'react-icons/fa6';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: <FaChartLine />, adminOnly: true },
  { path: '/order', label: 'New Order', icon: <FaReceipt />, adminOnly: false },
  { path: '/products', label: 'Products', icon: <FaBox />, adminOnly: true },
  { path: '/reports', label: 'Reports', icon: <FaChartPie />, adminOnly: true },
  { path: '/inventory', label: 'Inventory', icon: <FaWarehouse />, adminOnly: true },
  { path: '/my-orders', label: 'My Orders', icon: <FaReceipt />, adminOnly: false },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, closeMobile }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div
      className={`sidebar${mobileOpen ? ' open' : ''}`}
      style={{ position: 'relative', width: collapsed ? 64 : 220, transition: 'width 0.2s', overflow: 'hidden' }}
    >
      <button
        className="sidebar-toggle"
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? 'Open Sidebar' : 'Close Sidebar'}
        style={{
          position: 'absolute', top: 14, right: -14, width: 28, height: 28,
          borderRadius: '50%', border: '1px solid #ddd', background: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', zIndex: 10, boxShadow: '0 1px 4px rgba(0,0,0,0.15)'
        }}
      >
        {collapsed ? <FaChevronRight size={12} /> : <FaChevronLeft size={12} />}
      </button>

      <div className="sidebar-header">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
          <FaUtensils /> {!collapsed && 'Restaurant POS'}
        </h2>
        {!collapsed && (
          <div className="user-info" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <FaUser /> {user?.username} ({user?.role})
          </div>
        )}
      </div>

      <nav>
        {navItems
          .filter(item => !item.adminOnly || user?.role === 'admin')
          .map(item => (
            <button
              key={item.path}
              className={location.pathname === item.path ? 'active' : ''}
              onClick={() => { navigate(item.path); if (closeMobile) closeMobile(); }}
              title={item.label}
              style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}
            >
              {item.icon} {!collapsed && item.label}
            </button>
          ))}
      </nav>

      <button onClick={handleLogout} title="Logout" style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
        <FaRightFromBracket /> {!collapsed && 'Logout'}
      </button>
    </div>
  );
}