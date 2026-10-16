import { useEffect, useState } from 'react';

import api from '../api/axios';
import DataTable from 'react-data-table-component';
import { tableStyles } from '../dataTableStyles';
import Layout from '../components/Layout';
import { FaUtensils, FaCircleCheck, FaCircleXmark, FaPen, FaTrash, FaCheck, FaXmark } from 'react-icons/fa6';

export default function ManageProducts() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [msg, setMsg] = useState('');

  const [catName, setCatName] = useState('');
  const [editCatId, setEditCatId] = useState(null);
  const [editCatName, setEditCatName] = useState('');

  const blankProduct = { category_id: '', name: '', price: '', gst_percent: '5', image: '', is_available: true };
  const [prodForm, setProdForm] = useState(blankProduct);
  const [editProdId, setEditProdId] = useState(null);
  const IMG_BASE = import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '');
  const [uploading, setUploading] = useState(false);

  const load = () => {
    api.get('/categories').then(res => setCategories(res.data)).catch(() => {});
    api.get('/products').then(res => setProducts(res.data)).catch(() => {});
  };
  

  useEffect(() => { load(); }, []);

  // ---------- Category ----------
  const addCategory = async () => {
    if (!catName.trim()) return;
    try {
      await api.post('/categories', { name: catName.trim() });
      setCatName('');
      setMsg('');
      load();
    } catch (e) { setMsg('❌ Category add ન થયું'); }
  };

  const startEditCategory = (c) => { setEditCatId(c.id); setEditCatName(c.name); };

  const saveEditCategory = async () => {
    try {
      await api.put(`/categories/${editCatId}`, { name: editCatName.trim() });
      setEditCatId(null);
      load();
    } catch (e) { setMsg('❌ Category update ન થયું'); }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm('આ category delete કરવી છે?')) return;
    try {
      await api.delete(`/categories/${id}`);
      load();
    } catch (e) {
      setMsg('❌ ' + (e.response?.data?.error || 'Category delete ન થયું'));
    }
  };

const handleImageUpload = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const formData = new FormData();
  formData.append('image', file);
  setUploading(true);
  try {
    const res = await api.post('/products/upload-image', formData);
    setProdForm(prev => ({ ...prev, image: res.data.url }));
  } catch (err) {
    setMsg('❌ Image upload ન થયું: ' + (err.response?.data?.error || 'Server error'));
  } finally {
    setUploading(false);
  }
};

  // ---------- Product ----------
  const startAddProduct = () => { setEditProdId(null); setProdForm(blankProduct); };

  const startEditProduct = (p) => {
    setEditProdId(p.id);
    setProdForm({
      category_id: p.category_id || '',
      name: p.name,
      price: p.price,
      gst_percent: p.gst_percent,
      image: p.image || '',
      is_available: !!p.is_available
    });
  };

  const saveProduct = async () => {
    if (!prodForm.name.trim() || !prodForm.category_id || !prodForm.price) {
      setMsg('⚠️ Name, Category અને Price ભરો');
      return;
    }
    const payload = {
      category_id: Number(prodForm.category_id),
      name: prodForm.name.trim(),
      price: Number(prodForm.price),
      gst_percent: Number(prodForm.gst_percent) || 0,
      image: prodForm.image.trim(),
      is_available: prodForm.is_available
    };
    try {
      if (editProdId) {
        await api.put(`/products/${editProdId}`, payload);
      } else {
        await api.post('/products', payload);
      }
      setMsg('');
      startAddProduct();
      load();
    } catch (e) { setMsg('❌ Product save ન થયું'); }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('આ product delete કરવું છે?')) return;
    try {
      await api.delete(`/products/${id}`);
      load();
    } catch (e) { setMsg('❌ Product delete ન થયું'); }
  };

const productColumns = [
  { name: 'Name', selector: row => row.name, sortable: true, cell: row => (
  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
    {row.image && row.image.startsWith('/uploads')
      ? <img src={`${IMG_BASE}${row.image}`} alt="" style={{ width: 28, height: 28, objectFit: 'cover', borderRadius: 4 }} />
      : (row.image || <FaUtensils />)}
    {row.name}
  </span>
)},
  { name: 'Category', selector: row => row.category_name || '-', sortable: true },
  { name: 'Price', selector: row => Number(row.price), sortable: true, cell: row => `₹${Number(row.price).toFixed(2)}` },
  { name: 'GST', selector: row => Number(row.gst_percent), sortable: true, cell: row => `${row.gst_percent}%` },
  { name: 'Status', selector: row => row.is_available, sortable: true, cell: row => ( row.is_available ? <FaCircleCheck color="var(--ok)" /> : <FaCircleXmark color="var(--er)" /> ) },
  { name: 'Actions', cell: row => ( <> <button onClick={() => startEditProduct(row)} style={{ marginRight: 6 }} title="Edit"><FaPen /></button> <button onClick={() => deleteProduct(row.id)} title="Delete"><FaTrash color="var(--er)" /></button> </> ) }
];

 const categoryColumns = [
  { name: 'Name', selector: row => row.name, sortable: true, cell: row => editCatId === row.id ? ( <input value={editCatName} onChange={e => setEditCatName(e.target.value)} style={{ width: '100%' }} /> ) : row.name },
  { name: '', cell: row => editCatId === row.id ? ( <> <button onClick={saveEditCategory} style={{ marginRight: 6 }} title="Save"><FaCheck color="var(--ok)" /></button> <button onClick={() => setEditCatId(null)} title="Cancel"><FaXmark color="var(--er)" /></button> </> ) : ( <> <button onClick={() => startEditCategory(row)} style={{ marginRight: 6 }} title="Edit"><FaPen /></button> <button onClick={() => deleteCategory(row.id)} title="Delete"><FaTrash color="var(--er)" /></button> </> ) }
];

  return (
    <Layout title="📦 Manage Products">
      {msg && <p style={{ color: 'var(--er)' }}>{msg}</p>}

      <div className="order-grid">
        {/* Categories panel */}
        <div className="panel">
          <h3>Categories</h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input
              type="text"
              placeholder="નવી category નામ"
              value={catName}
              onChange={e => setCatName(e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="primary" onClick={addCategory}>+ Add</button>
          </div>
          <DataTable
            columns={categoryColumns}
            data={categories}
            pagination
            paginationPerPage={10}
            highlightOnHover
            responsive
            customStyles={tableStyles}
            noDataComponent="કોઈ category નથી"
          />
        </div>

        {/* Product form + list */}
        <div className="panel">
          <h3>{editProdId ? 'Product Edit કરો' : 'નવું Product ઉમેરો'}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
            <select value={prodForm.category_id} onChange={e => setProdForm({ ...prodForm, category_id: e.target.value })}>
              <option value="">-- Category પસંદ કરો --</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="text" placeholder="Product નામ" value={prodForm.name} onChange={e => setProdForm({ ...prodForm, name: e.target.value })} />
            <div style={{ display: 'flex', gap: 8 }}>
              <input type="number" placeholder="Price ₹" value={prodForm.price} onChange={e => setProdForm({ ...prodForm, price: e.target.value })} style={{ flex: 1 }} />
              <input type="number" placeholder="GST %" value={prodForm.gst_percent} onChange={e => setProdForm({ ...prodForm, gst_percent: e.target.value })} style={{ flex: 1 }} />
            </div>
           <div>
  <label style={{ display: 'block', marginBottom: 4, fontSize: 13, fontWeight: 600 }}>Product Image</label>
  <input type="file" accept="image/*" onChange={handleImageUpload} />
  {uploading && <p style={{ fontSize: 12, color: 'var(--mu)' }}>Upload થઈ રહ્યું છે...</p>}
  {prodForm.image && (
    <img
      src={prodForm.image.startsWith('/uploads') ? `${IMG_BASE}${prodForm.image}` : prodForm.image}
      alt="preview"
      style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 6, marginTop: 6 }}
    />
  )}
</div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={prodForm.is_available} onChange={e => setProdForm({ ...prodForm, is_available: e.target.checked })} />
              Available (Order page પર દેખાય)
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="primary" style={{ flex: 1 }} onClick={saveProduct}>
                {editProdId ? 'Update કરો' : '+ Add કરો'}
              </button>
              {editProdId && <button onClick={startAddProduct}>Cancel</button>}
            </div>
          </div>

          <h3>Products List</h3>
          <DataTable
            columns={productColumns}
            data={products}
            pagination
            paginationPerPage={10}
            highlightOnHover
            responsive
            customStyles={tableStyles}
            noDataComponent="કોઈ product નથી"
          />
        </div>
      </div>
    </Layout>
  );
}