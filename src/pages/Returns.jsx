import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, query } from 'firebase/firestore';
import { db } from '../config/firebase';
import { CheckCircle, XCircle, Trash2, ArrowLeft, RefreshCw, FileText, Image as ImageIcon } from 'lucide-react';
import './Returns.css';

const PrintIcon = ({ itemName }) => {
  const isPdf = itemName.toLowerCase().includes('.pdf');
  const bg = isPdf ? '#FFF5F5' : '#EBF8FF';
  const border = isPdf ? '1px solid #FEB2B2' : '1px solid #90CDF4';
  const color = isPdf ? '#E53E3E' : '#3182CE';
  const text = isPdf ? 'PDF' : 'IMAGE';

  return (
    <div style={{
      width: '40px',
      height: '40px',
      background: bg,
      border: border,
      color: color,
      borderRadius: '8px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1px',
      flexShrink: 0
    }}>
      {isPdf ? <FileText size={14} /> : <ImageIcon size={14} />}
      <span style={{ fontSize: '7px', fontWeight: '800', letterSpacing: '0.5px' }}>{text}</span>
    </div>
  );
};

const Returns = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All'); // 'All', 'Pending', 'Approved', 'Rejected'
  const [selectedRequest, setSelectedRequest] = useState(null);

  useEffect(() => {
    const q = query(collection(db, 'return_requests'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Sort by date descending
      data.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || a.createdAt?.seconds * 1000 || 0;
        const bTime = b.createdAt?.toMillis?.() || b.createdAt?.seconds * 1000 || 0;
        return bTime - aTime;
      });

      setRequests(data);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching return requests:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleApprove = async (req) => {
    if (!window.confirm('Approve this return request? The order status will be updated to "Returned".')) return;
    try {
      // Update Return Request status
      await updateDoc(doc(db, 'return_requests', req.id), {
        status: 'Approved',
        updatedAt: new Date()
      });

      // Update the linked order status to 'Returned'
      await updateDoc(doc(db, 'orders', req.orderId), {
        status: 'Returned',
        updatedAt: new Date()
      });

      alert('Return request approved successfully!');
    } catch (err) {
      console.error('Error approving return request:', err);
      alert('Error processing approval');
    }
  };

  const handleReject = async (req) => {
    if (!window.confirm('Reject this return request? The order status will revert back to "Delivered".')) return;
    try {
      // Update Return Request status
      await updateDoc(doc(db, 'return_requests', req.id), {
        status: 'Rejected',
        updatedAt: new Date()
      });

      // Revert the linked order status to 'Delivered'
      await updateDoc(doc(db, 'orders', req.orderId), {
        status: 'Delivered',
        updatedAt: new Date()
      });

      alert('Return request rejected.');
    } catch (err) {
      console.error('Error rejecting return request:', err);
      alert('Error processing rejection');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this return request log?')) return;
    try {
      await deleteDoc(doc(db, 'return_requests', id));
    } catch (err) {
      console.error('Error deleting return request:', err);
      alert('Error deleting log');
    }
  };

  const getFilteredRequests = () => {
    if (filter === 'All') return requests;
    return requests.filter(r => r.status === filter);
  };

  // Analytics helper metrics
  const totalAmountReturned = requests
    .filter(r => r.status === 'Approved')
    .reduce((sum, r) => sum + (r.totalAmount || 0), 0);

  const pendingCount = requests.filter(r => r.status === 'Pending').length;

  if (loading) {
    return (
      <div style={{ padding: '80px 0', textAlign: 'center', color: 'var(--gray-400)' }}>
        <RefreshCw className="animate-spin" size={32} style={{ marginBottom: '16px' }} />
        <p>Loading return requests...</p>
      </div>
    );
  }

  return (
    <div className="returns-page-grid">
      <div className="returns-main-panel">
        {/* Filter Bar */}
        <div className="returns-filter-bar">
          {['All', 'Pending', 'Approved', 'Rejected'].map(f => (
            <button
              key={f}
              className={`returns-filter-chip ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
              <span className="chip-badge">
                {f === 'All' ? requests.length : requests.filter(r => r.status === f).length}
              </span>
            </button>
          ))}
        </div>

        {/* Data Table */}
        <div className="returns-table-container">
          <table className="returns-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Reason</th>
                <th>Amount</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {getFilteredRequests().map((req) => (
                <tr key={req.id}>
                  <td>
                    <span className="order-id-highlight">
                      #{req.orderId ? req.orderId.slice(-6).toUpperCase() : 'N/A'}
                    </span>
                  </td>
                  <td>
                    <div className="returns-date-primary">
                      {req.createdAt ? new Date(req.createdAt.toMillis ? req.createdAt.toMillis() : req.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}
                    </div>
                  </td>
                  <td>
                    <div className="returns-cust-name">{req.customerName}</div>
                    <div className="returns-cust-phone">{req.customerPhone}</div>
                  </td>
                  <td>
                    <div className="returns-reason-tag">{req.reason}</div>
                    <div className="returns-reason-comment" title={req.comment}>{req.comment}</div>
                  </td>
                  <td>
                    <span className="returns-amount-bold">₹{req.totalAmount || 0}</span>
                  </td>
                  <td>
                    <span className={`status-pill status-${req.status.toLowerCase()}`}>
                      {req.status}
                    </span>
                  </td>
                  <td>
                    <div className="returns-table-actions">
                      <button 
                        className="btn-action-view" 
                        onClick={() => setSelectedRequest(req)}
                        title="View Details"
                      >
                        View Items
                      </button>
                      {req.status === 'Pending' && (
                        <>
                          <button
                            className="btn-action-approve"
                            onClick={() => handleApprove(req)}
                            title="Approve Return"
                          >
                            <CheckCircle size={16} />
                          </button>
                          <button
                            className="btn-action-reject"
                            onClick={() => handleReject(req)}
                            title="Reject Return"
                          >
                            <XCircle size={16} />
                          </button>
                        </>
                      )}
                      <button
                        className="btn-action-delete"
                        onClick={() => handleDelete(req.id)}
                        title="Delete Request"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {getFilteredRequests().length === 0 && (
            <div className="returns-empty-state">
              <RefreshCw size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
              <p>No return requests found</p>
            </div>
          )}
        </div>
      </div>

      {/* Analytics Column */}
      <div className="returns-side-panel">
        <div className="side-metric-card pending-box">
          <div className="metric-title">Pending Approvals</div>
          <div className="metric-value">{pendingCount}</div>
        </div>
        <div className="side-metric-card approved-box">
          <div className="metric-title">Total Approved Returns</div>
          <div className="metric-value">₹{totalAmountReturned.toLocaleString()}</div>
        </div>
      </div>

      {/* Items Details Modal Overlay */}
      {selectedRequest && (
        <div className="returns-modal-overlay" onClick={() => setSelectedRequest(null)}>
          <div className="returns-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="returns-modal-header">
              <div>
                <h3>Return Items Details</h3>
                <p>Order #{selectedRequest.orderId?.slice(-6).toUpperCase()}</p>
              </div>
              <button className="returns-modal-close" onClick={() => setSelectedRequest(null)}>&times;</button>
            </div>
            
            <div className="returns-modal-body">
              <div className="returns-modal-section">
                <h4>Customer Information</h4>
                <p><strong>Name:</strong> {selectedRequest.customerName}</p>
                <p><strong>Phone:</strong> {selectedRequest.customerPhone}</p>
                <p><strong>Delivery Address:</strong> {selectedRequest.address}</p>
              </div>

              <div className="returns-modal-section">
                <h4>Reason for Return</h4>
                <p><strong>Category:</strong> {selectedRequest.reason}</p>
                <p><strong>Customer Comments:</strong> {selectedRequest.comment}</p>
              </div>

              <div className="returns-modal-section">
                <h4>Returned Products</h4>
                <div className="returns-modal-items-list">
                  {(selectedRequest.items || []).map((item, idx) => (
                    <div key={idx} className="returns-modal-item">
                      {item.name.toLowerCase().startsWith('print:') ? (
                        <PrintIcon itemName={item.name} />
                      ) : (
                        <img 
                          src={item.image || 'https://via.placeholder.com/50'} 
                          alt={item.name} 
                          className="returns-modal-item-img"
                        />
                      )}
                      <div className="returns-modal-item-info">
                        <h5>{item.name}</h5>
                        <p>{item.weight || ''} • ₹{item.price} x {item.quantity}</p>
                      </div>
                      <div className="returns-modal-item-total">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="returns-modal-footer">
              <div>
                <span className="footer-label">Total Return Refund</span>
                <div className="footer-amount">₹{selectedRequest.totalAmount}</div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {selectedRequest.status === 'Pending' && (
                  <>
                    <button 
                      className="modal-btn-approve"
                      onClick={() => {
                        handleApprove(selectedRequest);
                        setSelectedRequest(null);
                      }}
                    >
                      Approve
                    </button>
                    <button 
                      className="modal-btn-reject"
                      onClick={() => {
                        handleReject(selectedRequest);
                        setSelectedRequest(null);
                      }}
                    >
                      Reject
                    </button>
                  </>
                )}
                <button className="modal-btn-close" onClick={() => setSelectedRequest(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Returns;
