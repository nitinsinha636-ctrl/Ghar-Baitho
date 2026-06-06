import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { 
  Printer, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  Trash2, 
  MapPin, 
  Phone,
  FileText,
  Download,
  Search,
  Eye,
  Truck,
  AlertCircle
} from 'lucide-react';

const PrintRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'print_requests'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRequests(data);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching print requests:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredRequests = requests.filter(req => 
    req.fileName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    req.userPhone?.includes(searchTerm)
  );

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Printed': return { bg: '#E0F2FE', text: '#0369A1', icon: <CheckCircle2 size={14} /> };
      case 'Delivered': return { bg: '#DCFCE7', text: '#15803D', icon: <CheckCircle2 size={14} /> };
      default: return { bg: '#FEF3C7', text: '#B45309', icon: <Clock size={14} /> };
    }
  };

  if (loading) return <div className="loading-state">Loading Print Requests...</div>;

  return (
    <div className="page-layout">
      <div className="page-header">
        <div className="header-title-wrap">
          <Printer className="header-icon" />
          <div>
            <h1 className="page-title">Print Service Requests</h1>
            <p className="page-subtitle">Manage customer PDF & Image print orders</p>
          </div>
        </div>
        
        <div className="header-actions">
           <div className="search-bar" style={{ background: '#fff', padding: '10px 16px', borderRadius: '12px', border: '1px solid var(--gray-200)', display: 'flex', alignItems: 'center', gap: '10px', width: '300px' }}>
              <Search size={18} color="var(--gray-400)" />
              <input 
                type="text" 
                placeholder="Search by file or phone..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ border: 'none', outline: 'none', width: '100%', fontSize: '14px' }}
              />
           </div>
        </div>
      </div>

      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(1, 300px)', gap: '20px', marginBottom: '24px' }}>
         <div className="stat-card" style={{ background: '#fff', padding: '20px', borderRadius: '16px', border: '1px solid var(--gray-100)' }}>
            <span style={{ fontSize: '13px', color: 'var(--gray-500)', fontWeight: '600' }}>Total Requests</span>
            <div style={{ fontSize: '24px', fontWeight: '800', marginTop: '8px' }}>{requests.length}</div>
         </div>
      </div>

      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>File Details</th>
              <th>Customer</th>
              <th>Address</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.map((req) => {
              const statusStyle = getStatusStyle(req.status);
              const lowerName = req.fileName?.toLowerCase() || '';
              const isPdf = lowerName.endsWith('.pdf');
              const thumbnailUrl = isPdf ? req.fileUrl?.replace(/\.pdf$/i, '.png') : req.fileUrl;

              return (
                <tr key={req.id}>
                  <td>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--gray-400)' }}>
                      #{req.id.slice(-6).toUpperCase()}
                    </span>
                    <div style={{ fontSize: '11px', color: 'var(--gray-400)', marginTop: '4px' }}>
                      {req.createdAt?.toDate().toLocaleString() || 'Just now'}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--gray-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '1px solid var(--gray-100)' }}>
                        {req.fileUrl ? (
                          <img 
                            src={thumbnailUrl} 
                            alt="preview" 
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.parentNode.style.background = 'var(--gray-50)';
                            }}
                          />
                        ) : (
                          <FileText size={20} color="var(--gray-400)" />
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '14px', color: 'var(--gray-800)' }}>{req.fileName}</div>
                        <div style={{ fontSize: '12px', color: 'var(--gray-500)', marginTop: '2px' }}>
                          {req.copies} Copies • {req.type}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600' }}>
                      <Phone size={14} /> {req.userPhone || 'Anonymous'}
                    </div>
                  </td>
                  <td>
                    <div style={{ maxWidth: '200px' }}>
                      <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--gray-700)' }}>{req.address?.type || 'Home'}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gray-500)', marginTop: '2px', lineHeight: '1.4' }}>
                        {req.address?.details}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '6px', 
                      padding: '6px 12px', 
                      borderRadius: '20px', 
                      fontSize: '12px', 
                      fontWeight: '700',
                      backgroundColor: statusStyle.bg,
                      color: statusStyle.text
                    }}>
                      {statusStyle.icon}
                      {req.status}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <a href={req.fileUrl} target="_blank" rel="noopener noreferrer" 
                        style={{ padding: '8px', borderRadius: '8px', background: 'var(--gray-900)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        title="Open Full File / Print PDF"
                      >
                        <Printer size={16} />
                      </a>

                      {isPdf && (
                        <a href={req.fileUrl?.replace(/\.pdf$/i, '.png')} target="_blank" rel="noopener noreferrer" 
                          style={{ padding: '8px', borderRadius: '8px', background: '#F3F4F6', color: '#4B5563', border: '1px solid #D1D5DB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          title="View PDF first page as image preview (Fallback)"
                        >
                          <Eye size={16} />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredRequests.length === 0 && (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--gray-400)' }}>
             No print requests found.
          </div>
        )}
      </div>
    </div>
  );
};

export default PrintRequests;
