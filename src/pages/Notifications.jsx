import React, { useState, useEffect } from 'react';
import { collection, addDoc, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Bell, Send, Trash2, Megaphone } from 'lucide-react';

const Notifications = () => {
  const [titleStr, setTitleStr] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const q = query(collection(db, 'app_notifications'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, []);

  const sendNotification = async (e) => {
    e.preventDefault();
    if (!titleStr.trim() || !message.trim()) return;
    
    setLoading(true);
    try {
      await addDoc(collection(db, 'app_notifications'), {
        title: titleStr.trim(),
        message: message.trim(),
        type: 'admin_broadcast',
        createdAt: new Date().toISOString()
      });
      setTitleStr('');
      setMessage('');
      alert("Notification broadcasted successfully!");
    } catch (err) {
      console.error("Error sending notification:", err);
      alert("Failed to send notification. Check console.");
    }
    setLoading(false);
  };

  return (
    <div className="page-grid">
      <div className="inventory-left">
        <div className="sidebar-card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>
            <Megaphone size={24} color="var(--gray-900, #111827)" />
            Broadcast Notification
          </h2>
          <form onSubmit={sendNotification} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label>Notification Title</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="e.g. Flash Sale Live!" 
                value={titleStr}
                onChange={e => setTitleStr(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Message Content</label>
              <textarea 
                className="form-control" 
                rows="3" 
                placeholder="e.g. Get 50% off on all snacks today only!"
                value={message}
                onChange={e => setMessage(e.target.value)}
                required
              ></textarea>
            </div>
            <button 
              type="submit" 
              className="save-btn" 
              disabled={loading}
              style={{ padding: '14px', background: 'var(--gray-900, #111827)', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', fontSize: '15px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '10px' }}
            >
              {loading ? 'Sending...' : <><Send size={18} /> Send Notification to All Users</>}
            </button>
          </form>
        </div>
      </div>
      
      <div className="inventory-right">
        <div className="sidebar-card">
          <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={18} color="var(--gray-500)" />
            Recent Notifications
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {history.length === 0 ? (
              <div style={{ color: 'var(--gray-400)', fontSize: '14px', textAlign: 'center', padding: '20px 0' }}>No notifications sent yet.</div>
            ) : (
              history.map(notif => (
                <div key={notif.id} style={{ padding: '12px', background: 'var(--gray-50)', borderRadius: '10px', border: '1px solid var(--gray-100)' }}>
                  <div style={{ fontWeight: '800', fontSize: '14px', color: 'var(--gray-900)' }}>{notif.title}</div>
                  <div style={{ fontSize: '13px', color: 'var(--gray-600)', marginTop: '4px' }}>{notif.message}</div>
                  <div style={{ fontSize: '11px', color: 'var(--gray-400)', marginTop: '8px' }}>
                    {new Date(notif.createdAt).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Notifications;
