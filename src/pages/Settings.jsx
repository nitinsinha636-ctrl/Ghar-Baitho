import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Shield, Plus, Trash2, Mail, User } from 'lucide-react';

const Settings = ({ adminUser }) => {
  const [admins, setAdmins] = useState([]);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'admin_users'), (snapshot) => {
      const adminList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAdmins(adminList);
    });
    return () => unsubscribe();
  }, []);

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    if (!newEmail.trim() || !newName.trim()) return;
    
    setLoading(true);
    try {
      const email = newEmail.trim().toLowerCase();
      await setDoc(doc(db, 'admin_users', email), {
        email: email,
        name: newName.trim(),
        role: 'Admin',
        addedAt: new Date().toISOString(),
        addedBy: adminUser?.email || 'System'
      });
      setNewEmail('');
      setNewName('');
      alert('Admin added successfully!');
    } catch (err) {
      console.error('Error adding admin:', err);
      alert('Failed to add admin');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveAdmin = async (email) => {
    if (email === adminUser?.email) {
      alert("You cannot remove yourself.");
      return;
    }
    
    if (window.confirm(`Are you sure you want to revoke access for ${email}?`)) {
      try {
        await deleteDoc(doc(db, 'admin_users', email));
      } catch (err) {
        console.error('Error removing admin:', err);
        alert('Failed to remove admin');
      }
    }
  };

  return (
    <div className="page-layout">
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <div className="header-title-wrap">
          <div>
            <h1 className="page-title" style={{ fontSize: '24px', fontWeight: '800' }}>Settings</h1>
            <p className="page-subtitle" style={{ color: 'var(--gray-500)', marginTop: '4px' }}>Manage application configuration & access</p>
          </div>
        </div>
      </div>
      
      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
        {/* Access Control Section */}
        <div style={{ flex: 1, background: '#fff', borderRadius: '16px', border: '1px solid var(--gray-100)', padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
            <div style={{ background: '#EEF2FF', padding: '10px', borderRadius: '12px', color: '#4F46E5' }}>
              <Shield size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 'bold' }}>Admin Access Control</h3>
              <p style={{ color: 'var(--gray-500)', fontSize: '13px' }}>Manage who can login to the Admin Panel.</p>
            </div>
          </div>
          
          <form onSubmit={handleAddAdmin} style={{ display: 'flex', gap: '12px', marginBottom: '32px', background: 'var(--gray-50)', padding: '16px', borderRadius: '12px', border: '1px solid var(--gray-100)' }}>
            <div style={{ flex: 1 }}>
              <input 
                type="text" 
                placeholder="Admin Name (e.g. LeoVantage)" 
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--gray-200)', fontSize: '14px', outline: 'none' }}
                required
              />
            </div>
            <div style={{ flex: 1 }}>
              <input 
                type="email" 
                placeholder="Email Address (@gmail.com)" 
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--gray-200)', fontSize: '14px', outline: 'none' }}
                required
              />
            </div>
            <button 
              type="submit" 
              disabled={loading}
              style={{ background: '#0F172A', color: '#fff', border: 'none', padding: '0 24px', borderRadius: '8px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              <Plus size={18} />
              {loading ? 'Adding...' : 'Add Admin'}
            </button>
          </form>

          <div>
            <h4 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '16px', color: 'var(--gray-600)', textTransform: 'uppercase' }}>Authorized Administrators</h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {admins.map(admin => (
                <div key={admin.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', border: '1px solid var(--gray-100)', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{ width: '40px', height: '40px', background: '#F1F5F9', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B' }}>
                      <User size={20} />
                    </div>
                    <div>
                      <div style={{ fontWeight: '700', fontSize: '14px' }}>{admin.name}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--gray-500)', marginTop: '2px' }}>
                        <Mail size={12} /> {admin.email}
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <span style={{ fontSize: '12px', fontWeight: '800', padding: '4px 10px', background: '#ECFDF5', color: '#059669', borderRadius: '20px' }}>
                      {admin.role || 'Admin'}
                    </span>
                    {admin.email !== adminUser?.email && (
                      <button 
                        onClick={() => handleRemoveAdmin(admin.email)}
                        style={{ background: '#FEF2F2', border: 'none', color: '#EF4444', padding: '8px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        title="Remove Access"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
