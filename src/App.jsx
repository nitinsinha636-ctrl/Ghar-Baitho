import React, { useState, useEffect } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Inventory from './pages/Inventory';
import AddProduct from './pages/AddProduct';
import Riders from './pages/Riders';
import Categories from './pages/Categories';
import PrintRequests from './pages/PrintRequests';
import Reviews from './pages/Reviews';
import Returns from './pages/Returns';
import Notifications from './pages/Notifications';
import SettingsPage from './pages/Settings';
import Login from './pages/Login';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsAndConditions from './pages/TermsAndConditions';
import { Bell, Settings, Search } from 'lucide-react';

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Authentication State
  const [adminUser, setAdminUser] = useState(null);
  
  useEffect(() => {
    // Check local storage for existing session
    const storedAdmin = localStorage.getItem('gharbaitho_admin_session');
    if (storedAdmin) {
      setAdminUser(JSON.parse(storedAdmin));
    }
  }, []);

  const handleLoginSuccess = (userData) => {
    setAdminUser(userData);
    localStorage.setItem('gharbaitho_admin_session', JSON.stringify(userData));
    navigate('/');
  };

  const handleLogout = () => {
    setAdminUser(null);
    localStorage.removeItem('gharbaitho_admin_session');
  };

  // Public Routes (Bypass Authentication)
  if (location.pathname.toLowerCase().includes('/privacy')) {
    return <PrivacyPolicy />;
  }
  if (location.pathname.toLowerCase().includes('/terms')) {
    return <TermsAndConditions />;
  }

  if (!adminUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }
  
  const getPageTitle = () => {
    if (location.pathname.startsWith('/edit-product')) return 'Edit Product';
    switch (location.pathname) {
      case '/': return 'Dashboard Overview';
      case '/orders': return 'Manage Orders';
      case '/print-requests': return 'Print Orders';
      case '/inventory': return 'Product Inventory';
      case '/categories': return 'Manage Categories';
      case '/add-product': return 'Add New Product';
      case '/riders': return 'Delivery Fleet';
      case '/reviews': return 'Product Reviews';
      case '/returns': return 'Return Requests';
      case '/settings': return 'System Settings';
      default: return 'Ghar Baitho Admin';
    }
  };

  const getPageSub = () => {
    if (location.pathname.startsWith('/edit-product')) return 'Update product details';
    switch (location.pathname) {
      case '/': return 'Performance at a glance';
      case '/orders': return 'Process customer orders';
      case '/print-requests': return 'Manage PDF & image print requests';
      case '/inventory': return 'Manage your store items';
      case '/categories': return 'Organize products with categories';
      case '/add-product': return 'Expand your catalog';
      case '/riders': return 'Manage delivery partners';
      case '/reviews': return 'Moderate and manage customer feedback';
      case '/returns': return 'Manage and approve customer return requests';
      case '/settings': return 'Configure your application settings';
      default: return 'Welcome back';
    }
  };

  return (
    <div className="app-shell">
      <Sidebar adminUser={adminUser} onLogout={handleLogout} />
      
      <div className="main-wrapper">
        <header className="header">
          <div className="page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div className="header-left">
              <div className="header-title-wrap">
                <h1>{getPageTitle()}</h1>
                <p>{getPageSub()}</p>
              </div>
            </div>
            
            <div className="header-right">
              <div className="store-status">
                 <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--gray-400)' }}>Store:</span>
                 <div className="status-badge" style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--green-50)', color: 'var(--green-600)', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '800' }}>
                   <div className="store-status-dot pulse" style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'currentColor' }}></div>
                   Live
                 </div>
              </div>
              
              <div className="header-actions" style={{ display: 'flex', gap: '12px' }}>
                <button className="btn-table-icon" onClick={() => navigate('/settings')}><Settings size={18} /></button>
              </div>
            </div>
          </div>
        </header>
 
        <main className="main-content">
          <div className="page-container">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/print-requests" element={<PrintRequests />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/add-product" element={<AddProduct />} />
              <Route path="/edit-product/:id" element={<AddProduct />} />
              <Route path="/riders" element={<Riders />} />
              <Route path="/reviews" element={<Reviews />} />
              <Route path="/returns" element={<Returns />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/settings" element={<SettingsPage adminUser={adminUser} />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
