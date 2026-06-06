import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  PlusCircle, 
  ClipboardList, 
  Truck,
  LogOut,
  Printer,
  Layers,
  MessageSquare,
  RotateCcw
} from 'lucide-react';

const Sidebar = ({ adminUser, onLogout }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/' },
    { id: 'ordersTab', label: 'Manage Orders', icon: <ClipboardList size={20} />, path: '/orders' },
    { id: 'printOrders', label: 'Print Orders', icon: <Printer size={20} />, path: '/print-requests' },
    { id: 'allProducts', label: 'Inventory', icon: <Package size={20} />, path: '/inventory' },
    { id: 'categories', label: 'Categories', icon: <Layers size={20} />, path: '/categories' },
    { id: 'addProduct', label: 'Add Product', icon: <PlusCircle size={20} />, path: '/add-product' },
    { id: 'notifications', label: 'Notifications', icon: <MessageSquare size={20} />, path: '/notifications' },
    { id: 'manageDelivery', label: 'Delivery Fleet', icon: <Truck size={20} />, path: '/riders' },
    { id: 'reviews', label: 'Product Reviews', icon: <MessageSquare size={20} />, path: '/reviews' },
    { id: 'returns', label: 'Return Requests', icon: <RotateCcw size={20} />, path: '/returns' },
  ];

  const getInitials = (name) => {
    if (!name) return 'A';
    const parts = name.split(' ');
    if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0][0].toUpperCase();
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <img src="/logo.png" alt="Logo" style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
        <span>Ghar Baitho</span>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <NavLink 
            key={item.id} 
            to={item.path} 
            className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
        <button 
          onClick={onLogout}
          className="sidebar-item" 
          style={{ width: '100%', border: 'none', background: '#FEF2F2', cursor: 'pointer', textAlign: 'left', color: '#EF4444', fontWeight: '600', marginTop: '10px' }}
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="avatar" style={{ background: 'var(--brand-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#fff' }}>
            LV
          </div>
          <div className="sidebar-user-info" style={{ overflow: 'hidden' }}>
            <div className="sidebar-user-name" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              LeoVantage Web Studio
            </div>
            <div className="sidebar-user-role">{adminUser?.role || 'Super Admin'}</div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
