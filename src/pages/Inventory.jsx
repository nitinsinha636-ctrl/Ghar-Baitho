import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useNavigate } from 'react-router-dom';
import { 
  Edit2, 
  Trash2, 
  Plus,
  Search,
  Package
} from 'lucide-react';

const Inventory = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({
        _id: doc.id,
        ...doc.data()
      }));
      setProducts(productsData);
    }, (error) => {
      console.error('Error fetching products:', error);
    });

    return () => unsubscribe();
  }, []);

  const deleteProduct = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await deleteDoc(doc(db, 'products', id));
    } catch (err) {
      console.error('Error deleting product:', err);
      alert('Error deleting product');
    }
  };

  const filteredProducts = (products || []).filter(p => 
    (p.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.category || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="page-grid">
      <div className="inventory-left">
        <div className="inventory-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', alignItems: 'center', gap: '20px' }}>
          <div className="search-bar" style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#fff', padding: '12px 20px', borderRadius: '12px', border: '1px solid var(--gray-100)', flex: 1 }}>
            <Search size={18} color="var(--gray-400)" />
            <input 
              type="text" 
              placeholder="Search products..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ border: 'none', outline: 'none', fontSize: '15px', width: '100%', fontWeight: '500' }}
            />
          </div>
        </div>

        <div className="data-table-container">
          <table className="data-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <img src={product.image || 'https://via.placeholder.com/50'} alt={product.name} className="table-img" style={{ width: '56px', height: '56px', borderRadius: '12px' }} />
                      <div>
                        <div style={{ fontWeight: '700', color: 'var(--gray-900)', fontSize: '15px' }}>{product.name || 'Unknown'}</div>
                        <div style={{ fontSize: '12px', color: 'var(--gray-400)', fontWeight: '500' }}>{product.weight || ''}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="status-pill-order status-pill-order--accepted" style={{ fontSize: '11px', background: 'var(--blue-50)', color: 'var(--blue-600)', fontWeight: '700', padding: '4px 10px' }}>
                      {product.category || 'N/A'}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: '800', color: 'var(--gray-900)', fontSize: '16px' }}>₹{product.price || 0}</div>
                    {product.mrp && <div style={{ fontSize: '11px', color: 'var(--gray-400)', textDecoration: 'line-through' }}>₹{product.mrp}</div>}
                  </td>
                  <td>
                    <div style={{ fontWeight: '700', color: (product.stock || 0) <= 5 ? 'var(--red-500)' : 'var(--green-600)', fontSize: '14px' }}>
                      {product.stock || 0} units
                    </div>
                  </td>
                  <td>
                    <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                      <button 
                        className="btn-table-icon"
                        onClick={() => navigate(`/edit-product/${product._id}`)}
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        className="btn-table-icon btn-table-icon--danger"
                        onClick={() => deleteProduct(product._id, product.name)}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredProducts.length === 0 && (
             <div style={{ padding: '80px 0', textAlign: 'center', color: 'var(--gray-400)' }}>
               <Package size={48} style={{ marginBottom: '16px', opacity: 0.3 }} />
               <p style={{ fontSize: '16px', fontWeight: '600' }}>No products found in your inventory</p>
             </div>
          )}
        </div>
      </div>

      <div className="inventory-right">
        <div className="sidebar-card" style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px' }}>Quick Actions</h3>
          <button 
            className="save-btn" 
            onClick={() => window.location.href='/add-product'}
            style={{ width: '100%', padding: '14px', borderRadius: '12px', background: 'var(--gray-900)', color: '#fff', fontWeight: '800', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', boxShadow: 'var(--shadow-md)' }}
          >
            <Plus size={20} /> Add New Product
          </button>
        </div>

        <div className="sidebar-card">
          <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px' }}>Inventory Insights</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '14px', color: 'var(--gray-500)', fontWeight: '500' }}>Total Products</span>
              <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--gray-900)' }}>{products.length}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '14px', color: 'var(--gray-500)', fontWeight: '500' }}>Low Stock Items</span>
              <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--red-500)' }}>{products.filter(p => (p.stock || 0) <= 5).length}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '14px', color: 'var(--gray-500)', fontWeight: '500' }}>Out of Stock</span>
              <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--gray-400)' }}>{products.filter(p => (p.stock || 0) === 0).length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Inventory;
