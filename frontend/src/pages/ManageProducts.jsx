import { useEffect, useState } from 'react';
import api from '../api/axios';
import Layout from '../components/Layout';
import { FaPen, FaTrash, FaPlus, FaXmark, FaMagnifyingGlass, FaUtensils, FaCheck, FaTriangleExclamation } from 'react-icons/fa6';
import './ManageProducts.css';

const PAGE_SIZE = 10;
const IMG_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');
const BLANK = { category_id: '', name: '', price: '', gst_percent: 5, image: '', is_available: true };

const isImageUrl = (img) => !!img && (img.startsWith('/uploads') || /^https?:/.test(img));
const imgSrc = (img) => (img && img.startsWith('/uploads') ? IMG_BASE + img : img);

export default function ManageProducts() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [panelOpen, setPanelOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [formErr, setFormErr] = useState('');
  const [uploading, setUploading] = useState(false);

  // popup: { type: 'cat-add' | 'cat-rename' | 'cat-delete' | 'prod-delete' | 'prod-force', cat?, prod? }
  const [dlg, setDlg] = useState(null);
  const [dlgVal, setDlgVal] = useState('');
  const [dlgErr, setDlgErr] = useState('');
  const [dlgBusy, setDlgBusy] = useState(false);

  const ok = (text) => setMsg({ type: 'ok', text });
  const err = (text) => setMsg({ type: 'err', text });

  const load = () => {
    api.get('/categories').then((res) => setCategories(res.data)).catch(() => {});
    api.get('/products').then((res) => setProducts(res.data)).catch(() => {});
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!msg.text) return undefined;
    const t = setTimeout(() => setMsg({ type: '', text: '' }), msg.type === 'err' ? 5000 : 3000);
    return () => clearTimeout(t);
  }, [msg]);

  useEffect(() => {
    if (!dlg) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setDlg(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [dlg]);

  // ---------- Popup ----------
  const openDlg = (next, val) => { setDlg(next); setDlgVal(val || ''); setDlgErr(''); setDlgBusy(false); };
  const closeDlg = () => setDlg(null);

  const submitDlg = async () => {
    if (!dlg || dlgBusy) return;
    setDlgBusy(true);
    try {
      if (dlg.type === 'cat-add' || dlg.type === 'cat-rename') {
        const name = dlgVal.trim();
        if (!name) { setDlgErr('Enter a category name.'); setDlgBusy(false); return; }
        if (dlg.type === 'cat-add') {
          await api.post('/categories', { name });
          ok(name + ' added.');
        } else {
          if (name !== dlg.cat.name) await api.put('/categories/' + dlg.cat.id, { name });
          ok('Category renamed.');
        }
      } else if (dlg.type === 'cat-delete') {
        await api.delete('/categories/' + dlg.cat.id);
        if (String(cat) === String(dlg.cat.id)) setCat('all');
        ok(dlg.cat.name + ' deleted.');
      } else if (dlg.type === 'prod-delete') {
        try {
          await api.delete('/products/' + dlg.prod.id);
          if (editId === dlg.prod.id) closePanel();
          ok(dlg.prod.name + ' deleted.');
        } catch (e) {
          const text = String(e.response?.data?.error || e.response?.data?.message || '').toLowerCase();
          if (text.includes('foreign key')) {
            // product has past orders: ask once more before deleting it with them
            setDlg({ type: 'prod-force', prod: dlg.prod });
            setDlgErr('');
            setDlgBusy(false);
            return;
          }
          throw e;
        }
      } else if (dlg.type === 'prod-force') {
        await api.delete('/products/' + dlg.prod.id + '?force=1');
        if (editId === dlg.prod.id) closePanel();
        ok(dlg.prod.name + ' deleted.');
      }
      setDlg(null);
      setDlgBusy(false);
      load();
    } catch (e) {
      setDlgErr(e.response?.data?.error || 'Something went wrong. Try again.');
      setDlgBusy(false);
    }
  };

  // ---------- Products ----------
  const openNew = () => {
    setEditId(null);
    setForm({ ...BLANK, category_id: cat !== 'all' ? cat : (categories[0] ? categories[0].id : '') });
    setFormErr('');
    setPanelOpen(true);
  };

  const openEdit = (p) => {
    setEditId(p.id);
    setForm({
      category_id: p.category_id || '',
      name: p.name,
      price: String(p.price),
      gst_percent: Number(p.gst_percent),
      image: p.image || '',
      is_available: !!p.is_available,
    });
    setFormErr('');
    setPanelOpen(true);
  };

  const closePanel = () => { setPanelOpen(false); setFormErr(''); };

  const patch = (p) => { setForm((f) => ({ ...f, ...p })); setFormErr(''); };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    setUploading(true);
    try {
      const res = await api.post('/products/upload-image', fd);
      patch({ image: res.data.url });
    } catch (ex) {
      setFormErr(ex.response?.data?.error || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const saveProduct = async () => {
    const price = parseFloat(form.price);
    if (form.name.trim().length < 2) { setFormErr('Enter the product name.'); return; }
    if (!form.category_id) { setFormErr('Pick a category.'); return; }
    if (!(price > 0)) { setFormErr('Enter a price above zero.'); return; }
    const payload = {
      category_id: Number(form.category_id),
      name: form.name.trim(),
      price,
      gst_percent: Number(form.gst_percent) || 0,
      image: (form.image || '').trim(),
      is_available: form.is_available,
    };
    try {
      if (editId) await api.put('/products/' + editId, payload);
      else await api.post('/products', payload);
      ok(payload.name + (editId ? ' updated.' : ' added.'));
      closePanel();
      load();
    } catch (e) {
      setFormErr(e.response?.data?.error || 'Could not save product.');
    }
  };

  const toggleAvailable = async (p) => {
    const next = !p.is_available;
    setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, is_available: next ? 1 : 0 } : x)));
    try {
      await api.put('/products/' + p.id, {
        category_id: p.category_id,
        name: p.name,
        price: Number(p.price),
        gst_percent: Number(p.gst_percent) || 0,
        image: p.image || '',
        is_available: next,
      });
      ok(next ? p.name + ' is now on the menu.' : p.name + ' is hidden from the order page.');
    } catch (e) {
      setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, is_available: p.is_available } : x)));
      err('Could not update: ' + (e.response?.data?.error || e.message));
    }
  };

  // ---------- View data ----------
  const q = query.trim().toLowerCase();
  let list = cat === 'all' ? products : products.filter((p) => String(p.category_id) === String(cat));
  if (q) list = products.filter((p) => p.name.toLowerCase().includes(q));

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const rows = list.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  const hasStock = products.some((p) => p.stock_qty !== undefined && p.stock_qty !== null);
  const rowCls = 'mp-row' + (hasStock ? '' : ' nostock');

  const countFor = (id) => products.filter((p) => String(p.category_id) === String(id)).length;
  const activeCat = categories.find((c) => String(c.id) === String(cat));
  const title = q ? 'Search results' : (cat === 'all' ? 'All products' : (activeCat ? activeCat.name : 'Products'));

  const thumb = (p) => {
    if (isImageUrl(p.image)) {
      return <img className="mp-thumb" src={imgSrc(p.image)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />;
    }
    if (p.image) return <span className="mp-emoji">{p.image}</span>;
    return <span className="mp-thumb mp-thumb-empty"><FaUtensils /></span>;
  };

  const dlgTitle = !dlg ? '' : {
    'cat-add': 'New category',
    'cat-rename': 'Rename category',
    'cat-delete': 'Delete category',
    'prod-delete': 'Delete product',
    'prod-force': 'Product has orders',
  }[dlg.type];

  const dlgButton = !dlg ? '' : {
    'cat-add': 'Add category',
    'cat-rename': 'Save',
    'cat-delete': 'Delete',
    'prod-delete': 'Delete',
    'prod-force': 'Delete anyway',
  }[dlg.type];

  const dlgDanger = !!dlg && (dlg.type === 'cat-delete' || dlg.type === 'prod-delete' || dlg.type === 'prod-force');

  return (
    <Layout title="Manage Products">
      <div className="mp">

        {/* Categories */}
        <section className="mp-card mp-cats" aria-label="Categories">
          <div className="mp-label">CATEGORIES</div>
          <div className="mp-chips">
            <span className="mp-chipwrap">
              <button type="button" className={'mp-chip' + (cat === 'all' ? ' on' : '')} onClick={() => { setCat('all'); setQuery(''); setPage(1); }}>
                <span>All</span><span className="mp-badge">{products.length}</span>
              </button>
            </span>
            {categories.map((c) => {
              const on = String(cat) === String(c.id);
              return (
                <span className="mp-chipwrap" key={c.id}>
                  <button type="button" className={'mp-chip' + (on ? ' on' : '')} onClick={() => { setCat(c.id); setQuery(''); setPage(1); }}>
                    <span>{c.name}</span><span className="mp-badge">{countFor(c.id)}</span>
                  </button>
                  {on && (
                    <>
                      <button type="button" className="mp-icon round" onClick={() => openDlg({ type: 'cat-rename', cat: c }, c.name)} aria-label="Rename category"><FaPen /></button>
                      <button type="button" className="mp-icon round del" onClick={() => openDlg({ type: 'cat-delete', cat: c })} aria-label="Delete category"><FaTrash /></button>
                    </>
                  )}
                </span>
              );
            })}
          </div>
          <button type="button" className="mp-btn line" onClick={() => openDlg({ type: 'cat-add' })}><FaPlus /> New category</button>
        </section>

        <div className="mp-body">
          {/* Products */}
          <main className="mp-main">
            <div className="mp-toolbar">
              <div>
                <h2 className="mp-title">{title}</h2>
                <div className="mp-sub">{list.length} {list.length === 1 ? 'product' : 'products'}</div>
              </div>
              <div className="mp-tools">
                <label className="mp-search">
                  <FaMagnifyingGlass />
                  <input
                    type="text"
                    aria-label="Search products"
                    placeholder="Search product"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                  />
                </label>
                <button type="button" className="mp-btn amber" onClick={openNew}><FaPlus /> Add product</button>
              </div>
            </div>

            <div className="mp-card mp-tablebox">
              <div className="mp-table">
                <div className={rowCls + ' head'}>
                  <span>PRODUCT</span><span>CATEGORY</span><span>PRICE</span><span>GST</span>
                  {hasStock && <span>STOCK</span>}
                  <span>ON MENU</span><span></span>
                </div>
                {rows.length === 0 && (
                  <div className="mp-empty">No products here yet. Tap Add product to create the first one.</div>
                )}
                {rows.map((p) => (
                  <div className={rowCls + (p.is_available ? '' : ' off')} key={p.id}>
                    <span className="mp-name">{thumb(p)}{p.name}</span>
                    <span className="mp-muted">{p.category_name || '-'}</span>
                    <span className="mp-price">{'\u20B9'}{Number(p.price).toFixed(2)}</span>
                    <span className="mp-muted">{Number(p.gst_percent)}%</span>
                    {hasStock && (
                      <span className="mp-stock">
                        {p.stock_qty}
                        {Number(p.stock_qty) <= Number(p.low_stock_threshold ?? 5) && <span className="mp-low">Low</span>}
                      </span>
                    )}
                    <span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!!p.is_available}
                        aria-label="Show on order page"
                        className={'mp-switch' + (p.is_available ? ' on' : '')}
                        onClick={() => toggleAvailable(p)}
                      ><span className="mp-knob" /></button>
                    </span>
                    <span className="mp-acts">
                      <button type="button" className="mp-icon" onClick={() => openEdit(p)} aria-label="Edit product"><FaPen /></button>
                      <button type="button" className="mp-icon del" onClick={() => openDlg({ type: 'prod-delete', prod: p })} aria-label="Delete product"><FaTrash /></button>
                    </span>
                  </div>
                ))}
              </div>
              {pages > 1 && (
                <div className="mp-pager">
                  <button type="button" className="mp-btn line sm" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>Prev</button>
                  <span>{cur} / {pages}</span>
                  <button type="button" className="mp-btn line sm" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Next</button>
                </div>
              )}
            </div>
          </main>

          {/* Add / edit panel */}
          {panelOpen && (
            <aside className="mp-card mp-panel">
              <div className="mp-panelhead">
                <div className="mp-paneltitle">{editId ? 'Edit product' : 'Add new product'}</div>
                <button type="button" className="mp-icon" onClick={closePanel} aria-label="Close panel"><FaXmark /></button>
              </div>

              <label className="mp-field">
                <span className="mp-sr">Category</span>
                <select className="mp-input mp-select" value={form.category_id} onChange={(e) => patch({ category_id: e.target.value })}>
                  <option value="">-- Select category --</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>

              <label className="mp-field">
                <span className="mp-sr">Product name</span>
                <input type="text" className="mp-input" placeholder="Product name" value={form.name} onChange={(e) => patch({ name: e.target.value })} autoFocus />
              </label>

              <div className="mp-two">
                <label className="mp-field">
                  <span className="mp-sr">Price</span>
                  <input type="text" inputMode="decimal" className="mp-input" placeholder={'Price \u20B9'} value={form.price} onChange={(e) => patch({ price: e.target.value })} />
                </label>
                <label className="mp-field">
                  <span className="mp-sr">GST percent</span>
                  <input type="number" min="0" max="100" step="0.01" className="mp-input" placeholder="GST %" value={form.gst_percent} onChange={(e) => patch({ gst_percent: e.target.value })} />
                </label>
              </div>

              <div>
                <span className="mp-fl">Product Image</span>
                <div className="mp-filebox">
                  <input type="file" accept="image/*" className="mp-file" onChange={handleImageUpload} />
                </div>
                {uploading && <div className="mp-muted">Uploading...</div>}
                {form.image && (
                  <div className="mp-preview">
                    {isImageUrl(form.image)
                      ? <img src={imgSrc(form.image)} alt="Preview" />
                      : <span className="mp-emoji big">{form.image}</span>}
                    <button type="button" className="mp-btn line sm" onClick={() => patch({ image: '' })}>Remove</button>
                  </div>
                )}
              </div>

              <label className="mp-check">
                <input type="checkbox" checked={form.is_available} onChange={(e) => patch({ is_available: e.target.checked })} />
                <span>Available (shows on order page)</span>
              </label>

              <div className="mp-formerr" aria-live="polite">{formErr}</div>

              <button type="button" className="mp-submit" onClick={saveProduct} disabled={uploading}>
                {editId ? 'Save changes' : '+ Add product'}
              </button>
            </aside>
          )}
        </div>

        {/* Toast */}
        {msg.text && (
          <div className={'mp-toast ' + msg.type} role="status" aria-live="polite">
            <span className="mp-toast-i">{msg.type === 'err' ? <FaTriangleExclamation /> : <FaCheck />}</span>
            <span className="mp-toast-t">{msg.text}</span>
            <button type="button" className="mp-toast-x" onClick={() => setMsg({ type: '', text: '' })} aria-label="Dismiss"><FaXmark /></button>
          </div>
        )}

        {/* Popup */}
        {dlg && (
          <div className="mp-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) closeDlg(); }}>
            <div className="mp-dialog" role="dialog" aria-modal="true" aria-labelledby="mp-dlg-title">
              <div className="mp-dialog-title" id="mp-dlg-title">{dlgTitle}</div>

              {(dlg.type === 'cat-add' || dlg.type === 'cat-rename') && (
                <label className="mp-field">
                  <span className="mp-sr">Category name</span>
                  <input
                    type="text"
                    className="mp-input"
                    placeholder="e.g. Desserts"
                    value={dlgVal}
                    onChange={(e) => { setDlgVal(e.target.value); setDlgErr(''); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') submitDlg(); }}
                    autoFocus
                  />
                </label>
              )}

              {dlg.type === 'cat-delete' && (
                <p className="mp-dialog-text">
                  Delete <b>{dlg.cat.name}</b>? A category that still has products cannot be deleted.
                </p>
              )}

              {dlg.type === 'prod-delete' && (
                <p className="mp-dialog-text">Delete <b>{dlg.prod.name}</b>?</p>
              )}

              {dlg.type === 'prod-force' && (
                <p className="mp-dialog-text">
                  <b>{dlg.prod.name}</b> is used in past orders. Delete it together with those orders? This cannot be undone. Use this only for demo or test products.
                </p>
              )}

              <div className="mp-formerr" aria-live="polite">{dlgErr}</div>

              <div className="mp-dialog-actions">
                <button type="button" className="mp-btn line big" onClick={closeDlg}>Cancel</button>
                <button
                  type="button"
                  className={'mp-btn big grow ' + (dlgDanger ? 'danger' : 'amber')}
                  onClick={submitDlg}
                  disabled={dlgBusy}
                >
                  {dlgBusy ? 'Please wait...' : dlgButton}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}