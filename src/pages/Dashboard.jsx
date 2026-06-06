import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  TrendingUp,
  ShoppingBag,
  Users,
  ArrowUpRight,
  PlusCircle
} from 'lucide-react';

const Dashboard = () => {
  const [stats, setStats] = useState({
    revenue: 0,
    orders: 0,
    riders: 8
  });
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    const ordersQuery = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    
    const unsubscribeOrders = onSnapshot(ordersQuery, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      const revenue = ordersData
        .filter(o => o.status === 'Delivered')
        .reduce((acc, curr) => acc + (curr.total || 0), 0);

      const activeOrders = ordersData.filter(o =>
        ['Pending', 'Accepted', 'PickedUp', 'Delivering'].includes(o.status)
      ).length;

      setStats(prev => ({ ...prev, revenue, orders: activeOrders }));

      const recentActivities = ordersData.slice(0, 5).map(o => {
        const timeVal = o.createdAt?.toMillis?.() || Date.now();
        return {
          id: o.id,
          type: 'order',
          title: `Order #${o.id.slice(-6).toUpperCase()}`,
          time: new Date(timeVal).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: o.status || 'Pending',
          badgeClass: o.status === 'Pending' ? 'new' : 'delivered'
        };
      });
      setActivities(recentActivities);
    }, (error) => {
      console.error('Error fetching dashboard orders:', error);
    });

    const unsubscribeRiders = onSnapshot(collection(db, 'riders'), (snapshot) => {
      setStats(prev => ({ ...prev, riders: snapshot.size }));
    }, () => {
      setStats(prev => ({ ...prev, riders: 0 }));
    });

    return () => {
      unsubscribeOrders();
      unsubscribeRiders();
    };
  }, []);

  return (
    <div className="dashboard-content">
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card__icon-wrap" style={{ background: 'var(--blue-50)', color: 'var(--blue-600)' }}>
            <TrendingUp size={28} />
          </div>
          <div className="stat-card__info">
            <p style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--gray-400)', marginBottom: '4px' }}>TODAY'S REVENUE</p>
            <h2 className="stat-card__value">₹{stats.revenue.toLocaleString()}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--green-600)', fontWeight: 'bold' }}>
              <ArrowUpRight size={14} /> +12.5% vs yesterday
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card__icon-wrap" style={{ background: 'var(--orange-50)', color: 'var(--orange-500)' }}>
            <ShoppingBag size={28} />
          </div>
          <div className="stat-card__info">
            <p style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--gray-400)', marginBottom: '4px' }}>LIVE ORDERS</p>
            <h2 className="stat-card__value">{stats.orders}</h2>
            <p style={{ fontSize: '12px', color: 'var(--gray-400)' }}>Real-time tracking</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card__icon-wrap" style={{ background: 'var(--green-50)', color: 'var(--green-600)' }}>
            <Users size={28} />
          </div>
          <div className="stat-card__info">
            <p style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--gray-400)', marginBottom: '4px' }}>ACTIVE RIDERS</p>
            <h2 className="stat-card__value">{stats.riders}</h2>
            <p style={{ fontSize: '12px', color: 'var(--gray-400)' }}>8 partners online</p>
          </div>
        </div>
      </div>

      <div className="page-grid" style={{ marginTop: '32px' }}>
        <div className="activity-card" style={{ background: '#fff', borderRadius: 'var(--radius-xl)', padding: '24px', border: '1px solid var(--gray-100)' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '20px' }}>Recent Activity</h3>
          <div className="activity-feed">
            {activities.map((item) => (
              <div key={item.id} className="activity-item" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '12px 0', borderBottom: '1px solid var(--gray-50)' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'var(--gray-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px' }}>
                  📦
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '14px', fontWeight: '700', color: 'var(--gray-900)' }}>{item.title}</p>
                  <p style={{ fontSize: '12px', color: 'var(--gray-400)' }}>{item.time}</p>
                </div>
                <span className={`status-pill-order status-pill-order--${item.badgeClass}`} style={{ fontSize: '11px' }}>{item.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="quick-actions-card" style={{ background: '#fff', borderRadius: 'var(--radius-xl)', padding: '24px', border: '1px solid var(--gray-100)' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '20px' }}>Quick Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button className="module-card" onClick={() => window.location.href = '/add-product'} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', borderRadius: 'var(--radius-lg)', background: 'var(--gray-50)', border: '1px solid var(--gray-100)' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--blue-50)', color: 'var(--blue-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <PlusCircle size={20} />
              </div>
              <span style={{ fontWeight: '700', fontSize: '14px' }}>Add New Product</span>
            </button>
            <button className="module-card" onClick={() => window.location.href = '/orders'} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', borderRadius: 'var(--radius-lg)', background: 'var(--gray-50)', border: '1px solid var(--gray-100)' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--orange-50)', color: 'var(--orange-500)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShoppingBag size={20} />
              </div>
              <span style={{ fontWeight: '700', fontSize: '14px' }}>View Live Orders</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
