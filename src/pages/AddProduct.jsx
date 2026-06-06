import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, addDoc, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Upload, 
  Save,
  Package,
  Plus,
  Trash2,
  IndianRupee,
  Layers,
  FileText
} from 'lucide-react';

const AddProduct = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    mrp: '',
    weight: '',
    stock: '',
    description: '',
    image: '',
    images: ['']
  });

  useEffect(() => {
    const q = query(collection(db, 'app_categories'), orderBy('name'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const catsData = snapshot.docs.map(doc => ({
        _id: doc.id,
        ...doc.data()
      }));
      setCategories(catsData);
    }, (error) => {
      console.error('Error fetching categories:', error);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isEditMode) {
      const fetchProduct = async () => {
        try {
          const docRef = doc(db, 'products', id);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            // Support old products that only have a single 'image' field
            if (!data.images || data.images.length === 0) {
              data.images = data.image ? [data.image] : [''];
            }
            setFormData(data);
          }
        } catch (err) {
          console.error("Error fetching product for edit:", err);
        }
      };
      fetchProduct();
    }
  }, [id, isEditMode]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (index, value) => {
    const newImages = [...formData.images];
    newImages[index] = value;
    setFormData({ ...formData, images: newImages });
  };

  const addImageField = () => {
    if (formData.images.length < 5) {
      setFormData({ ...formData, images: [...formData.images, ''] });
    }
  };

  const removeImageField = (index) => {
    const newImages = formData.images.filter((_, i) => i !== index);
    setFormData({ ...formData, images: newImages.length > 0 ? newImages : [''] });
  };

  const [sendNotification, setSendNotification] = useState(true);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const validImages = formData.images.filter(url => url.trim() !== '');
      const dataToSave = {
        ...formData,
        price: Number(formData.price),
        mrp: formData.mrp ? Number(formData.mrp) : null,
        stock: formData.stock ? Number(formData.stock) : 0,
        images: validImages,
        image: validImages[0] || '', // keep first image as primary for backward compat
      };

      if (isEditMode) {
        dataToSave.updatedAt = new Date().toISOString();
        await updateDoc(doc(db, 'products', id), dataToSave);
        alert('Product updated successfully!');
      } else {
        dataToSave.createdAt = new Date().toISOString();
        const docRef = await addDoc(collection(db, 'products'), dataToSave);
        
        if (sendNotification) {
          await addDoc(collection(db, 'app_notifications'), {
            title: 'New Arrival! 🎉',
            message: `${dataToSave.name} is now available in stock. Order now!`,
            type: 'product_launch',
            productId: docRef.id,
            createdAt: new Date().toISOString()
          });
        }
        
        alert('Product added successfully!');
      }
      navigate('/inventory');
    } catch (err) {
      console.error('Error saving product:', err);
      alert('Error saving product');
    }
  };

  return (
    <div className="form-desktop-grid">
      <div className="form-card">
        <h3 className="form-section-title"><Package size={20} /> Basic Information</h3>
        <form id="addProductForm" onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label>Product Title</label>
              <input 
                className="form-control"
                type="text" 
                name="name" 
                placeholder="e.g. Fresh Milk 500ml" 
                value={formData.name}
                onChange={handleChange}
                required 
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label>Category</label>
                <a href="/categories" style={{ fontSize: '11px', color: 'var(--blue-600)', fontWeight: '800', textDecoration: 'none', background: 'var(--blue-50)', padding: '2px 8px', borderRadius: '4px' }}>+ NEW</a>
              </div>
              <select className="form-control" name="category" value={formData.category} onChange={handleChange} required>
                <option value="">Select Category</option>
                {categories.map(cat => (
                  <option key={cat._id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Weight/Volume</label>
              <input 
                className="form-control"
                type="text" 
                name="weight" 
                placeholder="e.g. 500ml, 1kg" 
                value={formData.weight}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Sale Price (₹)</label>
              <input 
                className="form-control"
                type="number" 
                name="price" 
                placeholder="0.00" 
                value={formData.price}
                onChange={handleChange}
                required 
              />
            </div>

            <div className="form-group">
              <label>MRP (₹)</label>
              <input 
                className="form-control"
                type="number" 
                name="mrp" 
                placeholder="0.00" 
                value={formData.mrp}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Initial Stock</label>
              <input 
                className="form-control"
                type="number" 
                name="stock" 
                placeholder="0" 
                value={formData.stock}
                onChange={handleChange}
              />
            </div>

            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label>Description</label>
              <textarea 
                className="form-control"
                name="description" 
                placeholder="Enter product details..." 
                value={formData.description}
                onChange={handleChange}
                style={{ height: '100px', padding: '12px', resize: 'none' }}
              ></textarea>
            </div>
            
            {!isEditMode && (
              <div className="form-group" style={{ gridColumn: 'span 2', marginTop: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', background: 'var(--blue-50)', padding: '12px', borderRadius: '12px', border: '1px solid var(--blue-100)', color: 'var(--blue-700)', fontWeight: '600', fontSize: '14px' }}>
                  <input 
                    type="checkbox" 
                    checked={sendNotification}
                    onChange={(e) => setSendNotification(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--blue-600)' }}
                  />
                  Send a premium popup notification to all users about this new product! 🔔
                </label>
              </div>
            )}
          </div>
          
          <div style={{ marginTop: '32px', display: 'flex', gap: '16px' }}>
             <button type="submit" className="save-btn" style={{ flex: 1, height: '52px', background: 'var(--gray-900)', color: '#fff', borderRadius: '12px', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                <Save size={20} /> {isEditMode ? 'UPDATE PRODUCT' : 'SAVE PRODUCT'}
             </button>
             <button type="button" onClick={() => navigate('/inventory')} style={{ flex: 1, height: '52px', background: 'var(--gray-100)', color: 'var(--gray-600)', borderRadius: '12px', fontWeight: '700' }}>
                CANCEL
             </button>
          </div>
        </form>
      </div>

      <div className="form-card">
        <h3 className="form-section-title"><Upload size={20} /> Product Images</h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {formData.images.map((url, index) => (
            <div key={index} className="image-upload-row" style={{ 
              padding: '16px', 
              border: '1.5px solid var(--gray-100)', 
              borderRadius: '12px',
              background: '#fff',
              position: 'relative'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', fontWeight: '800', color: 'var(--gray-400)' }}>IMAGE #{index + 1} {index === 0 && <span style={{ color: 'var(--blue-600)', marginLeft: '8px' }}>(PRIMARY)</span>}</span>
                {formData.images.length > 1 && (
                  <button type="button" onClick={() => removeImageField(index)} style={{ color: '#EF4444', border: 'none', background: 'none', cursor: 'pointer' }}>
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              {url ? (
                <div style={{ position: 'relative' }}>
                  <img src={url} alt={`Preview ${index + 1}`} style={{ width: '100%', height: '180px', objectFit: 'contain', borderRadius: '8px', background: '#f9fafb' }} />
                  <button 
                    type="button" 
                    onClick={() => handleImageChange(index, '')}
                    style={{ position: 'absolute', top: '10px', right: '10px', background: 'rgba(255,255,255,0.9)', padding: '6px', borderRadius: '8px', border: '1px solid var(--gray-200)', fontSize: '11px', fontWeight: '700' }}
                  >
                    CHANGE
                  </button>
                </div>
              ) : (
                <div style={{ height: '180px', border: '2px dashed var(--gray-200)', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', background: '#fcfcfc' }}>
                  <Upload size={24} color="var(--gray-400)" />
                  <label className="custom-file-upload" style={{ cursor: 'pointer', textAlign: 'center' }}>
                    <input 
                      type="file" 
                      style={{ display: 'none' }} 
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        
                        const uploadLabel = e.target.parentElement;
                        const originalText = uploadLabel.innerHTML;
                        uploadLabel.innerHTML = 'Uploading...';
                        
                        try {
                          const data = new FormData();
                          data.append('file', file);
                          data.append('upload_preset', 'Ghar baitho');
                          data.append('cloud_name', 'ddybawbzi');

                          const res = await fetch('https://api.cloudinary.com/v1_1/ddybawbzi/image/upload', {
                            method: 'POST',
                            body: data
                          });
                          const fileData = await res.json();
                          handleImageChange(index, fileData.secure_url);
                        } catch (err) {
                          console.error('Upload failed:', err);
                          alert('Upload failed. Please try again.');
                          uploadLabel.innerHTML = originalText;
                        }
                      }}
                    />
                    <span style={{ background: 'var(--gray-900)', color: '#fff', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700' }}>
                      Choose File
                    </span>
                    <p style={{ marginTop: '8px', fontSize: '11px', color: 'var(--gray-400)' }}>JPG, PNG or WebP</p>
                  </label>
                  
                  <div style={{ width: '100%', padding: '0 20px', marginTop: '12px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input 
                        type="text" 
                        placeholder="Or paste image URL..." 
                        className="form-control"
                        style={{ height: '36px', fontSize: '12px', borderRadius: '8px' }}
                        onBlur={(e) => {
                          if (e.target.value.trim() !== '') {
                            handleImageChange(index, e.target.value.trim());
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (e.target.value.trim() !== '') {
                              handleImageChange(index, e.target.value.trim());
                            }
                          }
                        }}
                      />
                    </div>
                    <p style={{ fontSize: '10px', color: 'var(--gray-400)', textAlign: 'center', marginTop: '4px' }}>Press Enter to add URL</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {formData.images.length < 5 && (
          <button type="button" onClick={addImageField}
            style={{ marginTop: '20px', width: '100%', padding: '14px', border: '2px dashed var(--blue-200)', borderRadius: '12px', background: 'var(--blue-50)', color: 'var(--blue-600)', fontWeight: '800', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <Plus size={18} /> ADD ANOTHER IMAGE
          </button>
        )}
      </div>
    </div>
  );
};

export default AddProduct;
