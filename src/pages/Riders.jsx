import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, addDoc, updateDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../config/firebase';
import { 
  User, 
  Phone, 
  Star,
  ChevronRight,
  X,
  CreditCard,
  FileText,
  Trash2
} from 'lucide-react';

const Riders = () => {
  const [riders, setRiders] = useState([]);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedRider, setSelectedRider] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    vehicleNo: '',
    aadhaarNo: '',
    dlNo: '',
    status: 'Offline',
    activeOrders: 0,
    rating: 0,
    aadhaarUrl: '',
    dlUrl: ''
  });

  const [aadhaarFile, setAadhaarFile] = useState(null);
  const [dlFile, setDlFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'riders'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ridersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRiders(ridersData);
    }, (error) => {
      console.error('Error fetching riders:', error);
    });

    return () => unsubscribe();
  }, []);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setIsUploading(true);
    try {
      let aUrl = '';
      let dUrl = '';

      if (aadhaarFile) {
        const aRef = ref(storage, `riders/${Date.now()}_aadhaar`);
        await uploadBytes(aRef, aadhaarFile);
        aUrl = await getDownloadURL(aRef);
      }
      
      if (dlFile) {
        const dRef = ref(storage, `riders/${Date.now()}_dl`);
        await uploadBytes(dRef, dlFile);
        dUrl = await getDownloadURL(dRef);
      }

      await addDoc(collection(db, 'riders'), {
        ...formData,
        aadhaarUrl: aUrl,
        dlUrl: dUrl,
        joiningDate: new Date().toISOString(),
        createdAt: serverTimestamp()
      });
      setIsRegisterOpen(false);
      setFormData({ name: '', phone: '', email: '', vehicleNo: '', aadhaarNo: '', dlNo: '', status: 'Offline', activeOrders: 0, rating: 0, aadhaarUrl: '', dlUrl: '' });
      setAadhaarFile(null);
      setDlFile(null);
    } catch (error) {
      console.error("Error adding rider: ", error);
    }
    setIsUploading(false);
  };

  const openEditModal = (rider) => {
    setSelectedRider(rider);
    setFormData({
      name: rider.name || '',
      phone: rider.phone || '',
      email: rider.email || '',
      vehicleNo: rider.vehicleNo || '',
      aadhaarNo: rider.aadhaarNo || '',
      dlNo: rider.dlNo || '',
      status: rider.status || 'Offline',
      activeOrders: rider.activeOrders || 0,
      rating: rider.rating || 0,
      aadhaarUrl: rider.aadhaarUrl || '',
      dlUrl: rider.dlUrl || ''
    });
    setAadhaarFile(null);
    setDlFile(null);
    setIsEditOpen(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsUploading(true);
    try {
      let aUrl = formData.aadhaarUrl;
      let dUrl = formData.dlUrl;

      if (aadhaarFile) {
        const aRef = ref(storage, `riders/${Date.now()}_aadhaar`);
        await uploadBytes(aRef, aadhaarFile);
        aUrl = await getDownloadURL(aRef);
      }
      
      if (dlFile) {
        const dRef = ref(storage, `riders/${Date.now()}_dl`);
        await uploadBytes(dRef, dlFile);
        dUrl = await getDownloadURL(dRef);
      }

      const riderRef = doc(db, 'riders', selectedRider.id);
      await updateDoc(riderRef, {
        ...formData,
        aadhaarUrl: aUrl,
        dlUrl: dUrl
      });
      setIsEditOpen(false);
      setSelectedRider(null);
    } catch (error) {
      console.error("Error updating rider: ", error);
    }
    setIsUploading(false);
  };

  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this delivery partner? This action cannot be undone.")) {
      try {
        await deleteDoc(doc(db, 'riders', selectedRider.id));
        setIsEditOpen(false);
        setSelectedRider(null);
      } catch (error) {
        console.error("Error deleting rider:", error);
      }
    }
  };

  return (
    <div className="page-grid">
      <div className="riders-left">
        <div className="riders-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '24px' }}>
          {riders.map(rider => (
            <div key={rider.id} className="rider-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '24px', background: '#fff', borderRadius: '20px', border: '1px solid var(--gray-100)', boxShadow: 'var(--shadow-sm)', opacity: rider.status === 'Blocked' ? 0.6 : 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div className="rider-avatar" style={{ width: '64px', height: '64px', borderRadius: '16px', background: rider.status === 'Blocked' ? 'var(--gray-400)' : 'var(--gray-900)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: '800' }}>
                  {rider.name ? rider.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--gray-900)', marginBottom: '4px' }}>{rider.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: rider.status === 'Online' ? 'var(--green-500)' : rider.status === 'In Delivery' ? 'var(--orange-500)' : rider.status === 'Blocked' ? 'var(--red-500)' : 'var(--gray-400)' }}></span>
                    <span style={{ fontSize: '13px', fontWeight: '700', color: rider.status === 'Blocked' ? 'var(--red-500)' : 'var(--gray-500)' }}>{rider.status}</span>
                  </div>
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', padding: '16px', background: 'var(--gray-50)', borderRadius: '12px' }}>
                 <div>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--gray-400)', textTransform: 'uppercase', marginBottom: '4px' }}>Active Orders</div>
                    <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--gray-900)' }}>{rider.activeOrders || 0}</div>
                 </div>
                 <div>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--gray-400)', textTransform: 'uppercase', marginBottom: '4px' }}>Rating</div>
                    <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--gray-900)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Star size={18} fill="#FFD600" color="#FFD600" /> {rider.rating || 'N/A'}
                    </div>
                 </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button style={{ flex: 1, padding: '12px', borderRadius: '10px', background: 'var(--gray-900)', color: '#fff', fontWeight: '700', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer' }} onClick={() => window.open(`tel:${rider.phone}`)}>
                  <Phone size={14} /> Call Rider
                </button>
                <button style={{ padding: '12px', borderRadius: '10px', background: 'var(--gray-100)', color: 'var(--gray-900)', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }} onClick={() => openEditModal(rider)}>
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          ))}
          {riders.length === 0 && (
            <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', color: 'var(--gray-500)' }}>
              No delivery partners found. Register a new rider to get started.
            </div>
          )}
        </div>
      </div>

      <div className="riders-right">
        <div className="sidebar-card" style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px' }}>Fleet Overview</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
             <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--green-50)', border: '1px solid var(--green-100)' }}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--green-600)', textTransform: 'uppercase' }}>Online Partners</div>
                <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--green-600)' }}>{riders.filter(r => r.status === 'Online').length}</div>
             </div>
             <div style={{ padding: '16px', borderRadius: '12px', background: 'var(--orange-50)', border: '1px solid var(--orange-100)' }}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--orange-600)', textTransform: 'uppercase' }}>Active Deliveries</div>
                <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--orange-600)' }}>{riders.filter(r => r.status === 'In Delivery').length}</div>
             </div>
          </div>
        </div>

        <div className="sidebar-card">
          <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px' }}>Management</h3>
          <button 
            style={{ width: '100%', padding: '14px', borderRadius: '12px', background: 'var(--gray-900)', color: '#fff', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}
            onClick={() => {
              setFormData({ name: '', phone: '', email: '', vehicleNo: '', aadhaarNo: '', dlNo: '', status: 'Offline', activeOrders: 0, rating: 0, aadhaarUrl: '', dlUrl: '' });
              setIsRegisterOpen(true);
            }}
          >
            Register New Rider
          </button>
        </div>
      </div>

      {/* Register/Edit Modal */}
      {(isRegisterOpen || isEditOpen) && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--gray-100)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: '#fff', zIndex: 10, borderRadius: '20px 20px 0 0' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '800' }}>{isEditOpen ? 'Manage Rider Records' : 'Register New Rider'}</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {isEditOpen && (
                  <button onClick={handleDelete} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#fee2e2', color: '#ef4444', border: 'none', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}>
                    <Trash2 size={16} /> Delete
                  </button>
                )}
                <button onClick={() => { setIsRegisterOpen(false); setIsEditOpen(false); }} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--gray-500)' }}><X size={24} /></button>
              </div>
            </div>
            <form onSubmit={isEditOpen ? handleUpdate : handleRegister} style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--gray-500)' }}>Full Name</label>
                  <input type="text" name="name" value={formData.name} onChange={handleInputChange} required style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--gray-200)', fontSize: '15px' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--gray-500)' }}>Phone Number</label>
                  <input type="text" name="phone" value={formData.phone} onChange={handleInputChange} required style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--gray-200)', fontSize: '15px' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', gridColumn: '1 / -1' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--gray-500)' }}>Email Address</label>
                  <input type="email" name="email" value={formData.email} onChange={handleInputChange} style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--gray-200)', fontSize: '15px' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', gridColumn: '1 / -1' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--gray-500)' }}>Vehicle Number</label>
                  <input type="text" name="vehicleNo" value={formData.vehicleNo} onChange={handleInputChange} placeholder="e.g. BR 01 AB 1234" style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--gray-200)', fontSize: '15px' }} />
                </div>
                
                {/* Documents Section */}
                <div style={{ gridColumn: '1 / -1', marginTop: '10px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '16px', color: 'var(--gray-700)', display: 'flex', alignItems: 'center', gap: '8px' }}><CreditCard size={18}/> Identity Documents</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--gray-500)' }}>Aadhaar Number</label>
                      <input type="text" name="aadhaarNo" value={formData.aadhaarNo} onChange={handleInputChange} placeholder="12-digit Aadhaar" style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--gray-200)', fontSize: '15px' }} />
                      <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--gray-500)' }}>Upload Aadhaar Photo</label>
                      <input type="file" accept="image/*" onChange={(e) => setAadhaarFile(e.target.files[0])} style={{ fontSize: '13px' }} />
                      {formData.aadhaarUrl && !aadhaarFile && <span style={{fontSize: '11px', color: 'var(--green-600)'}}>✓ Aadhaar photo exists</span>}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--gray-500)' }}>Driving License Number</label>
                      <input type="text" name="dlNo" value={formData.dlNo} onChange={handleInputChange} placeholder="DL Number" style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--gray-200)', fontSize: '15px' }} />
                      <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--gray-500)' }}>Upload DL Photo</label>
                      <input type="file" accept="image/*" onChange={(e) => setDlFile(e.target.files[0])} style={{ fontSize: '13px' }} />
                      {formData.dlUrl && !dlFile && <span style={{fontSize: '11px', color: 'var(--green-600)'}}>✓ DL photo exists</span>}
                    </div>
                  </div>
                </div>

                {isEditOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', gridColumn: '1 / -1', marginTop: '10px' }}>
                    <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--gray-500)' }}>Account Status</label>
                    <select name="status" value={formData.status} onChange={handleInputChange} style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--gray-200)', fontSize: '15px', outline: 'none', background: formData.status === 'Blocked' ? '#fee2e2' : '#fff' }}>
                      <option value="Online">Online</option>
                      <option value="In Delivery">In Delivery</option>
                      <option value="Offline">Offline</option>
                      <option value="Blocked">Blocked (Disable Account)</option>
                    </select>
                  </div>
                )}
              </div>
              
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', borderTop: '1px solid var(--gray-100)', paddingTop: '20px' }}>
                <button type="button" onClick={() => { setIsRegisterOpen(false); setIsEditOpen(false); }} style={{ padding: '12px 24px', borderRadius: '12px', background: 'var(--gray-100)', color: 'var(--gray-900)', fontWeight: '700', border: 'none', cursor: 'pointer' }} disabled={isUploading}>Cancel</button>
                <button type="submit" style={{ padding: '12px 24px', borderRadius: '12px', background: 'var(--gray-900)', color: '#fff', fontWeight: '700', border: 'none', cursor: 'pointer', opacity: isUploading ? 0.7 : 1 }} disabled={isUploading}>
                  {isUploading ? 'Uploading...' : (isEditOpen ? 'Save Changes' : 'Register Rider')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Riders;
