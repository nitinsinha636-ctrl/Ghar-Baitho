import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, query } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Star, CheckCircle, Trash2, MessageSquare, AlertCircle, Sparkles } from 'lucide-react';
import './Reviews.css';

const ReviewUserCell = ({ rev, getInitials }) => {
  const [imgError, setImgError] = useState(false);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <div className="rev-admin-avatar">
        {rev.userPhoto && !imgError ? (
          <img 
            src={rev.userPhoto} 
            alt={rev.userName} 
            className="rev-admin-avatar-img" 
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="rev-admin-avatar-initials">{getInitials(rev.userName)}</div>
        )}
      </div>
      <div>
        <span className="rev-user-name-cell">{rev.userName}</span>
        <div className="rev-date-cell">
          {rev.createdAt ? new Date(rev.createdAt.toMillis ? rev.createdAt.toMillis() : rev.createdAt.seconds * 1000).toLocaleDateString() : 'Just now'}
        </div>
      </div>
    </div>
  );
};

const Reviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All'); // 'All', 'Pending', 'Approved'

  useEffect(() => {
    const q = query(collection(db, 'reviews'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reviewsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Sort reviews by date descending
      reviewsData.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || a.createdAt?.seconds * 1000 || 0;
        const bTime = b.createdAt?.toMillis?.() || b.createdAt?.seconds * 1000 || 0;
        return bTime - aTime;
      });
      setReviews(reviewsData);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching reviews:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleApprove = async (id) => {
    try {
      await updateDoc(doc(db, 'reviews', id), {
        status: 'Approved'
      });
    } catch (err) {
      console.error('Error approving review:', err);
      alert('Error approving review');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    try {
      await deleteDoc(doc(db, 'reviews', id));
    } catch (err) {
      console.error('Error deleting review:', err);
      alert('Error deleting review');
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star 
        key={i} 
        size={14} 
        fill={i < rating ? '#FFC107' : 'none'} 
        stroke={i < rating ? '#FFC107' : '#D1D5DB'} 
        style={{ marginRight: '2px' }}
      />
    ));
  };

  // Metrics
  const totalReviews = reviews.length;
  const pendingReviews = reviews.filter(r => r.status === 'Pending').length;
  const approvedReviews = reviews.filter(r => r.status === 'Approved').length;

  const filteredReviews = reviews.filter(r => {
    if (filter === 'All') return true;
    return r.status === filter;
  });

  return (
    <div className="reviews-page">
      {/* Metrics Row */}
      <div className="metrics-row">
        <div className="metric-card">
          <div className="metric-icon-wrap" style={{ background: 'var(--blue-50)', color: 'var(--blue-600)' }}>
            <MessageSquare size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total Reviews</span>
            <span className="metric-value">{totalReviews}</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-wrap" style={{ background: 'var(--amber-50)', color: 'var(--amber-600)' }}>
            <AlertCircle size={22} className="pulse-icon" />
          </div>
          <div className="metric-info">
            <span className="metric-label">Pending Approval</span>
            <span className="metric-value">{pendingReviews}</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-wrap" style={{ background: 'var(--green-50)', color: 'var(--green-600)' }}>
            <Sparkles size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Approved Reviews</span>
            <span className="metric-value">{approvedReviews}</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="reviews-filters">
        <button 
          className={`filter-tab ${filter === 'All' ? 'active' : ''}`}
          onClick={() => setFilter('All')}
        >
          All ({totalReviews})
        </button>
        <button 
          className={`filter-tab ${filter === 'Pending' ? 'active' : ''}`}
          onClick={() => setFilter('Pending')}
        >
          Pending ({pendingReviews})
        </button>
        <button 
          className={`filter-tab ${filter === 'Approved' ? 'active' : ''}`}
          onClick={() => setFilter('Approved')}
        >
          Approved ({approvedReviews})
        </button>
      </div>

      {/* Reviews Table */}
      <div className="data-table-container">
        {loading ? (
          <div className="loading-state">
            <p>Loading reviews...</p>
          </div>
        ) : filteredReviews.length > 0 ? (
          <table className="data-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Product</th>
                <th>Customer</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReviews.map((rev) => (
                <tr key={rev.id}>
                  <td>
                    <span className="product-title-cell">{rev.productName || 'Unknown Product'}</span>
                  </td>
                  <td>
                    <ReviewUserCell rev={rev} getInitials={getInitials} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      {renderStars(rev.rating)}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <p className="rev-comment-cell" title={rev.comment}>{rev.comment}</p>
                      {rev.reviewPhotoURL && (
                        <a 
                          href={rev.reviewPhotoURL} 
                          target="_blank" 
                          rel="noreferrer"
                          className="rev-photo-link"
                          style={{ fontSize: '11px', color: '#00C853', fontWeight: '700', textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}
                        >
                          View Photo
                        </a>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className={`status-badge-pill ${rev.status === 'Approved' ? 'approved' : 'pending'}`}>
                      {rev.status}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions" style={{ justifyContent: 'flex-end', gap: '8px' }}>
                      {rev.status === 'Pending' && (
                        <button 
                          className="btn-table-icon"
                          style={{ color: 'var(--green-600)', background: 'var(--green-50)' }}
                          onClick={() => handleApprove(rev.id)}
                          title="Approve Review"
                        >
                          <CheckCircle size={18} />
                        </button>
                      )}
                      <button 
                        className="btn-table-icon btn-table-icon--danger"
                        onClick={() => handleDelete(rev.id)}
                        title="Delete Review"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ padding: '80px 0', textAlign: 'center', color: 'var(--gray-400)' }}>
            <MessageSquare size={48} style={{ marginBottom: '16px', opacity: 0.3 }} />
            <p style={{ fontSize: '16px', fontWeight: '600' }}>No reviews found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reviews;
