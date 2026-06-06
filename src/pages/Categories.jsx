import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, addDoc, deleteDoc, updateDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';
import { 
  Plus, 
  Trash2, 
  Layers,
  Search,
  CheckCircle2,
  Edit2,
  X,
  ArrowUp
} from 'lucide-react';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const [categoryOrder, setCategoryOrder] = useState('0');
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    // Fetch all categories and sort in-memory to avoid hiding docs without the 'order' field
    const q = query(collection(db, 'app_categories'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const catsData = snapshot.docs.map(doc => ({
        _id: doc.id,
        ...doc.data()
      }));
      
      // Sort by order (asc), then by name
      catsData.sort((a, b) => {
        const orderA = a.order ?? 999;
        const orderB = b.order ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return (a.name || '').localeCompare(b.name || '');
      });

      setCategories(catsData);
    }, (error) => {
      console.error('Error fetching categories:', error);
    });

    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    
    setLoading(true);
    try {
      const categoryData = {
        name: newCategory.trim(),
        order: parseInt(categoryOrder) || 0,
        updatedAt: new Date().toISOString()
      };

      if (editMode && editingId) {
        await updateDoc(doc(db, 'app_categories', editingId), categoryData);
        setEditMode(false);
        setEditingId(null);
      } else {
        await addDoc(collection(db, 'app_categories'), { 
          ...categoryData,
          createdAt: new Date().toISOString() 
        });
      }
      
      setNewCategory('');
      setCategoryOrder('0');
    } catch (err) {
      console.error('Error saving category:', err);
      alert('Error saving category');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (cat) => {
    setEditMode(true);
    setEditingId(cat._id);
    setNewCategory(cat.name);
    setCategoryOrder(cat.order?.toString() || '0');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditMode(false);
    setEditingId(null);
    setNewCategory('');
    setCategoryOrder('0');
  };

  const deleteCategory = async (id, name) => {
    if (!window.confirm(`Delete category "${name}"?`)) return;
    try {
      await deleteDoc(doc(db, 'app_categories', id));
    } catch (err) {
      console.error('Error deleting category:', err);
      alert('Error deleting category');
    }
  };

  const filteredCategories = (categories || []).filter(c => 
    (c.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="page-grid">
      <div className="categories-left">
        <div className="inventory-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', alignItems: 'center', gap: '20px' }}>
          <div className="search-bar" style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#fff', padding: '12px 20px', borderRadius: '12px', border: '1px solid var(--gray-100)', flex: 1 }}>
            <Search size={18} color="var(--gray-400)" />
            <input 
              type="text" 
              placeholder="Search categories..." 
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
                <th style={{ width: '80px' }}>Order</th>
                <th>Category Name</th>
                <th>Created Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCategories.map((cat) => (
                <tr key={cat._id} style={{ background: editingId === cat._id ? 'var(--blue-50)' : 'transparent' }}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--blue-600)', fontWeight: '800' }}>
                       <ArrowUp size={14} /> {cat.order || 0}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--blue-50)', color: 'var(--blue-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Layers size={18} />
                      </div>
                      <span style={{ fontWeight: '700', color: 'var(--gray-900)' }}>{cat.name}</span>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '13px', color: 'var(--gray-500)', fontWeight: '500' }}>
                      {cat.createdAt ? new Date(cat.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions" style={{ justifyContent: 'flex-end', gap: '8px' }}>
                      <button 
                        className="btn-table-icon"
                        style={{ color: 'var(--blue-600)', background: 'var(--blue-50)' }}
                        onClick={() => startEdit(cat)}
                        title="Edit Category"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        className="btn-table-icon btn-table-icon--danger"
                        onClick={() => deleteCategory(cat._id, cat.name)}
                        title="Delete Category"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredCategories.length === 0 && (
            <div style={{ padding: '80px 0', textAlign: 'center', color: 'var(--gray-400)' }}>
              <Layers size={48} style={{ marginBottom: '16px', opacity: 0.3 }} />
              <p style={{ fontSize: '16px', fontWeight: '600' }}>No categories found</p>
            </div>
          )}
        </div>
      </div>

      <div className="categories-right">
        <div className="sidebar-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              {editMode ? <Edit2 size={18} color="var(--blue-600)" /> : <Plus size={18} color="var(--blue-600)" />}
              {editMode ? 'Edit Category' : 'Add Category'}
            </h3>
            {editMode && (
              <button onClick={cancelEdit} style={{ background: 'none', border: 'none', color: 'var(--gray-400)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            )}
          </div>
          
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label>Category Name</label>
              <input 
                type="text" 
                className="form-control"
                placeholder="e.g. Fruits, Beverages"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Sequence Order (e.g. 1, 2, 3)</label>
              <input 
                type="number" 
                className="form-control"
                placeholder="0"
                value={categoryOrder}
                onChange={(e) => setCategoryOrder(e.target.value)}
              />
              <small style={{ color: 'var(--gray-400)', fontSize: '11px', marginTop: '4px', display: 'block' }}>
                Lower numbers appear first in the customer app.
              </small>
            </div>
            <button 
              type="submit" 
              className="save-btn" 
              disabled={loading}
              style={{ width: '100%', padding: '14px', borderRadius: '12px', background: editMode ? 'var(--blue-600)' : 'var(--gray-900)', color: '#fff', fontWeight: '800', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', boxShadow: 'var(--shadow-md)', border: 'none', cursor: 'pointer' }}
            >
              {loading ? 'Saving...' : (
                <><CheckCircle2 size={18} /> {editMode ? 'Update Category' : 'Create Category'}</>
              )}
            </button>
          </form>
        </div>

        <div className="sidebar-card" style={{ marginTop: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px' }}>Summary</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '14px', color: 'var(--gray-500)', fontWeight: '500' }}>Total Categories</span>
            <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--gray-900)' }}>{categories.length}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Categories;

