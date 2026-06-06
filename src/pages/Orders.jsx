import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';
import { 
  Check, 
  X, 
  Eye,
  ShoppingBag,
  User,
  MapPin,
  FileText,
  Image as ImageIcon
} from 'lucide-react';

const PrintIcon = ({ itemName }) => {
  const isPdf = itemName.toLowerCase().includes('.pdf');
  const bg = isPdf ? '#FFF5F5' : '#EBF8FF';
  const border = isPdf ? '1px solid #FEB2B2' : '1px solid #90CDF4';
  const color = isPdf ? '#E53E3E' : '#3182CE';
  const text = isPdf ? 'PDF' : 'IMAGE';

  return (
    <div style={{
      width: '60px',
      height: '60px',
      background: bg,
      border: border,
      color: color,
      borderRadius: '10px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '2px',
      flexShrink: 0
    }}>
      {isPdf ? <FileText size={20} /> : <ImageIcon size={20} />}
      <span style={{ fontSize: '8px', fontWeight: '800', letterSpacing: '0.5px' }}>{text}</span>
    </div>
  );
};

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({
        _id: doc.id,
        ...doc.data()
      }));
      setOrders(ordersData);
    }, (error) => {
      console.error('Error fetching orders:', error);
    });

    return () => unsubscribe();
  }, []);

  const getFilteredOrders = () => {
    const list = orders || [];
    if (filter === 'all') return list;
    return list.filter(o => o.status === filter);
  };

  const getStatusClass = (status) => {
    const map = {
      'Pending': 'pending',
      'Accepted': 'accepted',
      'PickedUp': 'pickedup',
      'Delivering': 'delivering',
      'Out for Delivery': 'delivering',
      'Delivered': 'delivered',
      'Cancelled': 'cancelled',
      'Return Requested': 'return-requested',
      'Returned': 'returned'
    };
    return map[status] || 'pending';
  };

  return (
    <div className="page-grid">
      <div className="orders-left">
        <div className="filter-bar" style={{ marginBottom: '32px', display: 'none' }}>
        </div>

        <div className="data-table-container">
          <table className="data-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Date & Time</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Amount</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {getFilteredOrders().map((order) => {
                if (!order || !order._id) return null;
                return (
                  <tr key={order._id}>
                    <td><span style={{ fontWeight: '800', color: 'var(--gray-900)', fontSize: '14px' }}>#{order._id.slice(-6).toUpperCase()}</span></td>
                    <td>
                      <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--gray-700)' }}>
                        {order.createdAt ? (order.createdAt.toDate ? order.createdAt.toDate().toLocaleDateString() : new Date(order.createdAt).toLocaleDateString()) : 'N/A'}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--gray-400)' }}>
                        {order.createdAt ? (order.createdAt.toDate ? order.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : ''}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '700', color: 'var(--gray-900)', fontSize: '14px' }}>{order.customerName || 'Customer'}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gray-400)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.address || 'No address'}</div>
                    </td>
                    <td>
                      <span className={`status-pill-order status-pill-order--${getStatusClass(order.status)}`} style={{ fontSize: '11px', fontWeight: '800', padding: '4px 12px' }}>
                        {order.status || 'Pending'}
                      </span>
                    </td>
                    <td><span style={{ fontWeight: '800', color: 'var(--gray-900)', fontSize: '15px' }}>₹{order.total || 0}</span></td>
                    <td>
                      <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                        <button 
                          className="btn-table-icon" 
                          style={{ background: 'var(--gray-50)' }}
                          onClick={() => setSelectedOrder(order)}
                          title="View Details"
                        >
                          <Eye size={16} strokeWidth={2.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {getFilteredOrders().length === 0 && (
            <div style={{ padding: '80px 0', textAlign: 'center', color: 'var(--gray-400)' }}>
               <ShoppingBag size={48} style={{ marginBottom: '16px', opacity: 0.3 }} />
               <p style={{ fontSize: '16px', fontWeight: '600' }}>No orders found matching this filter</p>
            </div>
          )}
        </div>
      </div>

      <div className="orders-right">
        <div className="sidebar-card" style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px' }}>Order Analytics</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
             <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--blue-50)', border: '1px solid var(--blue-100)' }}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--blue-600)', textTransform: 'uppercase' }}>Total Revenue</div>
                <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--blue-600)' }}>₹{(orders || []).reduce((acc, o) => acc + (o.total || 0), 0).toLocaleString()}</div>
             </div>
             <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--orange-50)', border: '1px solid var(--orange-100)' }}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--orange-600)', textTransform: 'uppercase' }}>Pending Orders</div>
                <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--orange-600)' }}>{(orders || []).filter(o => o.status === 'Pending').length}</div>
             </div>
          </div>
        </div>

        <div className="sidebar-card">
          <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px' }}>Management</h3>
          <button style={{ width: '100%', padding: '14px', borderRadius: '12px', background: 'var(--gray-900)', color: '#fff', fontWeight: '700', fontSize: '14px' }}>
            Export Orders List
          </button>
        </div>
      </div>

      {/* ═══ ORDER DETAILS MODAL ═══ */}
      {selectedOrder && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }} onClick={() => setSelectedOrder(null)}>
          <div style={{
            background: '#fff',
            width: '100%',
            maxWidth: '600px',
            maxHeight: '90vh',
            borderRadius: '24px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
          }} onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div style={{ padding: '24px', borderBottom: '1px solid var(--gray-100)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
               <div>
                  <h3 style={{ fontSize: '18px', fontWeight: '800' }}>Order Details</h3>
                  <p style={{ fontSize: '13px', color: 'var(--gray-400)', fontWeight: '600' }}>#{selectedOrder._id.toUpperCase()}</p>
               </div>
               <button onClick={() => setSelectedOrder(null)} style={{ background: 'var(--gray-50)', border: 'none', padding: '8px', borderRadius: '50%', color: 'var(--gray-500)', cursor: 'pointer' }}>
                  <X size={20} />
               </button>
            </div>

            {/* Modal Content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
               {/* Customer Info */}
               <div style={{ background: 'var(--gray-50)', padding: '20px', borderRadius: '16px', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
                     <div style={{ width: '48px', height: '48px', background: '#fff', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--gray-100)' }}>
                        <User size={24} color="var(--gray-900)" />
                     </div>
                     <div>
                        <div style={{ fontSize: '15px', fontWeight: '800' }}>{selectedOrder.customerName || 'Customer'}</div>
                        <div style={{ fontSize: '13px', color: 'var(--gray-500)', fontWeight: '600' }}>{selectedOrder.customerPhone || 'No phone number'}</div>
                     </div>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                     <MapPin size={16} color="var(--gray-400)" style={{ marginTop: '2px' }} />
                     <div style={{ fontSize: '13px', color: 'var(--gray-600)', lineHeight: '1.5', fontWeight: '500' }}>{selectedOrder.address || 'No delivery address provided'}</div>
                  </div>
               </div>

               {/* Products List */}
               <h4 style={{ fontSize: '14px', fontWeight: '800', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--gray-400)' }}>Ordered Products</h4>
               <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {(selectedOrder.items || []).map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '16px', alignItems: 'center', padding: '12px', border: '1px solid var(--gray-100)', borderRadius: '14px' }}>
                       {item.name.toLowerCase().startsWith('print:') ? (
                          <PrintIcon itemName={item.name} />
                        ) : (
                          <img src={item.image || 'https://via.placeholder.com/60'} alt={item.name} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '10px', background: 'var(--gray-50)', flexShrink: 0 }} />
                        )}
                       <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '14px', fontWeight: '700' }}>{item.name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--gray-400)', fontWeight: '600' }}>{item.weight || ''} • ₹{item.price} x {item.quantity}</div>
                       </div>
                       <div style={{ fontSize: '15px', fontWeight: '800' }}>₹{(item.price * item.quantity).toFixed(2)}</div>
                    </div>
                  ))}
               </div>
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '24px', borderTop: '1px solid var(--gray-100)', background: 'var(--gray-50)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
               <div style={{ fontSize: '13px', color: 'var(--gray-500)', fontWeight: '600' }}>
                  Total Items: {(selectedOrder.items || []).length}
               </div>
               <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '12px', color: 'var(--gray-400)', fontWeight: '700', textTransform: 'uppercase' }}>Grand Total</div>
                  <div style={{ fontSize: '24px', fontWeight: '900', color: 'var(--gray-900)' }}>₹{selectedOrder.total?.toLocaleString() || 0}</div>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
