import { useEffect, useState } from 'react';
import api from '../api/axios';
import Layout from '../components/Layout';
import { FaPen, FaTrash, FaPlus, FaXmark, FaMagnifyingGlass, FaCheck, FaTriangleExclamation, FaEye, FaEyeSlash, FaPenToSquare } from 'react-icons/fa6';
import './ManageProducts.css';

const GST_OPTIONS = [0, 5, 12, 18];
const PAGE_SIZE = 10;
const IMG_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');
const BLANK = { category_id: '', name: '', price: '', gst_percent: 5, stock_qty: '0', low_stock_threshold: '5', image: '', is_available: true };
const BULK_BLANK = { category_id: '', gst: '', priceMode: '', priceVal: '', avail: '' };

const isImageUrl = (img) => !!img && (img.startsWith('/uploads') || /^https?:/.test(img));
const imgSrc = (img) => (img && img.startsWith('/uploads') ? IMG_BASE + img : img);

const basePayload = (p) => ({
  category_id: p.category_id,
  name: p.name,
  price: Number(p.price),
  gst_percent: Number(p.gst_percent) || 0,
  image: p.image || '',
  is_available: !!p.is_available,
});

const calcPrice = (old, mode, v) => {
  let n = old;
  if (mode === 'set') n = v;
  else if (mode === 'inc_pct') n = old * (1 + v / 100);
  else if (mode === 'dec_pct') n = old * (1 - v / 100);
  else if (mode === 'inc_amt') n = old + v;
  else if (mode === 'dec_amt') n = old - v;
  return Math.round(n * 100) / 100;
};

export default function ManageProducts() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [dlg, setDlg] = useState(null);
  const [dlgVal, setDlgVal] = useState('');
  const [dlgErr, setDlgErr] = useState('');
  const [dlgBusy, setDlgBusy] = useState(false);

  const [panelOpen, setPanelOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [formErr, setFormErr] = useState('');
  const [uploading, setUploading] = useState(false);

  const [sel, setSel] = useState({});
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulk, setBulk] = useState(BULK_BLANK);
  const [bulkErr, setBulkErr] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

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

  // drop selections of products that no longer exist
  useEffect(() => {
    setSel((s) => {
      const ids = new Set(products.map((p) => String(p.id)));
      const next = {};
      Object.keys(s).forEach((k) => { if (s[k] && ids.has(k)) next[k] = true; });
      return Object.keys(next).length === Object.keys(s).length ? s : next;
    });
  }, [products]);

  // ---------- Dialogs (category + delete) ----------
  const openDlg = (type, data) => {
    setDlg({ type, ...data });
    setDlgVal(type === 'cat-rename' ? data.cat.name : '');
    setDlgErr('');
  };
  const closeDlg = () => { if (!dlgBusy) setDlg(null); };

  const addCategory = () => openDlg('cat-add', {});
  const renameCategory = (c) => openDlg('cat-rename', { cat: c });
  const deleteCategory = (c) => openDlg('cat-delete', { cat: c });
  const deleteProduct = (p) => openDlg('prod-delete', { prod: p });

  const closePanel = () => { setPanelOpen(false); setFormErr(''); };

  const submitDlg = async () => {
    if (!dlg) return;
    setDlgBusy(true);
    setDlgErr('');
    try {
      if (dlg.type === 'cat-add') {
        const name = dlgVal.trim();
        if (!name) { setDlgErr('Type a category name.'); return; }
        await api.post('/categories', { name });
        ok(name + ' added.');
      } else if (dlg.type === 'cat-rename') {
        const name = dlgVal.trim();
        if (!name) { setDlgErr('Type a category name.'); return; }
        if (name !== dlg.cat.name) {
          await api.put('/categories/' + dlg.cat.id, { name });
          ok('Category renamed.');
        }
      } else if (dlg.type === 'cat-delete') {
        await api.delete('/categories/' + dlg.cat.id);
        if (String(cat) === String(dlg.cat.id)) setCat('all');
        ok(dlg.cat.name + ' deleted.');
      } else if (dlg.type === 'prod-delete') {
        try {
          await api.delete('/products/' + dlg.prod.id);
        } catch (e) {
          const text = String(e.response?.data?.error || e.response?.data?.message || '').toLowerCase();
          if (text.includes('foreign key')) {
            setDlg({ type: 'prod-force', prod: dlg.prod });
            return;
          }
          throw e;
        }
      if (editId === dlg.prod.id) closePanel();
        ok(dlg.prod.name + ' deleted.');
              } else if (dlg.type === 'stock-add') {
        const n = parseInt(dlgVal, 10);
        if (!n) { setDlgErr('Enter a quantity, like 20.'); return; }
        await api.patch('/products/' + dlg.prod.id + '/stock', { qty: n });
        ok(dlg.prod.name + ': stock ' + (n > 0 ? '+' : '') + n);
      } else if (dlg.type === 'stock-bulk') {
        const n = parseInt(dlgVal, 10);
        if (!n) { setDlgErr('Enter a quantity, like 20.'); return; }
        await api.post('/products/stock-bulk', { ids: selected.map((p) => p.id), qty: n });
        ok('Stock updated for ' + selected.length + ' products.');
      } else if (dlg.type === 'prod-force') {
        await api.delete('/products/' + dlg.prod.id + '?force=1');
        if (editId === dlg.prod.id) closePanel();
        ok(dlg.prod.name + ' deleted.');
      }
      load();
      setDlg(null);
    } catch (e) {
      setDlgErr(e.response?.data?.error || 'Something went wrong. Try again.');
    } finally {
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
      stock_qty: String(p.stock_qty ?? 0),
      low_stock_threshold: String(p.low_stock_threshold ?? 5),
      image: p.image || '',
      is_available: !!p.is_available,
    });
    setFormErr('');
    setPanelOpen(true);
  };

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
      stock_qty: Math.max(0, parseInt(form.stock_qty, 10) || 0),
      low_stock_threshold: Math.max(0, parseInt(form.low_stock_threshold, 10) || 0),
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
      await api.put('/products/' + p.id, { ...basePayload(p), is_available: next });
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

  // ---------- Selection + bulk ----------
  const selected = products.filter((p) => sel[p.id]);
  const selCount = selected.length;
  const pageAll = rows.length > 0 && rows.every((p) => sel[p.id]);
  const pageSome = rows.some((p) => sel[p.id]);

  const toggleOne = (p) => setSel((s) => ({ ...s, [p.id]: !s[p.id] }));

  const togglePage = () => {
    setSel((s) => {
      const next = { ...s };
      rows.forEach((p) => { next[p.id] = !pageAll; });
      return next;
    });
  };

  const selectAllList = () => {
    const next = {};
    list.forEach((p) => { next[p.id] = true; });
    setSel(next);
  };

  const clearSel = () => setSel({});

  const runBulk = async (build, doneText) => {
    const targets = products.filter((p) => sel[p.id]);
    if (!targets.length) return false;
    setBulkBusy(true);
    const queue = targets.slice();
    let done = 0;
    let failed = 0;
    const worker = async () => {
      while (queue.length) {
        const p = queue.shift();
        try {
          await api.put('/products/' + p.id, build(p));
          done += 1;
        } catch (e) {
          failed += 1;
        }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    setBulkBusy(false);
    load();
    if (failed) err(done + ' updated, ' + failed + ' failed.');
    else ok(done + (done === 1 ? ' product ' : ' products ') + doneText);
    return failed === 0;
  };

  const quickAvail = (next) =>
    runBulk((p) => ({ ...basePayload(p), is_available: next }), next ? 'shown on the menu.' : 'hidden from the menu.');

  const openBulk = () => { setBulk(BULK_BLANK); setBulkErr(''); setBulkOpen(true); };
  const closeBulk = () => { if (!bulkBusy) setBulkOpen(false); };
  const patchBulk = (p) => { setBulk((b) => ({ ...b, ...p })); setBulkErr(''); };

  const applyBulk = async () => {
    const v = parseFloat(bulk.priceVal);
    if (!bulk.category_id && bulk.gst === '' && !bulk.priceMode && !bulk.avail) {
      setBulkErr('Choose at least one change.');
      return;
    }
    if (bulk.priceMode) {
      if (!(v > 0)) { setBulkErr('Enter a number above zero for the price change.'); return; }
      const bad = selected.find((p) => !(calcPrice(Number(p.price), bulk.priceMode, v) > 0));
      if (bad) { setBulkErr('"' + bad.name + '" would get a price of zero or less.'); return; }
    }
    const done = await runBulk(
      (p) => ({
        ...basePayload(p),
        category_id: bulk.category_id ? Number(bulk.category_id) : p.category_id,
        gst_percent: bulk.gst !== '' ? Number(bulk.gst) : Number(p.gst_percent) || 0,
        price: bulk.priceMode ? calcPrice(Number(p.price), bulk.priceMode, v) : Number(p.price),
        is_available: bulk.avail === '' ? !!p.is_available : bulk.avail === 'show',
      }),
      'updated.'
    );
    if (done) { setBulkOpen(false); setSel({}); }
  };

  const cellStyle = { display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 12, minWidth: 0, textAlign: 'left' };
  const cbStyle = { width: 20, height: 20, margin: 0, flex: 'none' };

  return (
    <Layout title="Manage Products">
      <div className="mp">

        {/* Categories */}
        <section className="mp-card mp-cats" aria-label="Categories">
          <div className="mp-label">CATEGORIES</div>
          <div className="mp-chips">
            <span className="mp-chipwrap">
              <button type="button" className={'mp-chip' + (cat === 'all' ? ' on' : '')} onClick={() => { setCat('all'); setQuery(''); setPage(1); clearSel(); }}>
                <span>All</span><span className="mp-badge">{products.length}</span>
              </button>
            </span>
            {categories.map((c) => {
              const on = String(cat) === String(c.id);
              return (
                <span className="mp-chipwrap" key={c.id}>
                  <button type="button" className={'mp-chip' + (on ? ' on' : '')} onClick={() => { setCat(c.id); setQuery(''); setPage(1); clearSel(); }}>
                    <span>{c.name}</span><span className="mp-badge">{countFor(c.id)}</span>
                  </button>
                  {on && (
                    <>
                      <button type="button" className="mp-icon round" onClick={() => renameCategory(c)} aria-label="Rename category"><FaPen /></button>
                      <button type="button" className="mp-icon round del" onClick={() => deleteCategory(c)} aria-label="Delete category"><FaTrash /></button>
                    </>
                  )}
                </span>
              );
            })}
          </div>
          <div className="mp-addcat">
            <button type="button" className="mp-btn line" onClick={addCategory}><FaPlus /> New category</button>
          </div>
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
                    onChange={(e) => { setQuery(e.target.value); setPage(1); clearSel(); }}
                  />
                </label>
                <button type="button" className="mp-btn amber" onClick={openNew}><FaPlus /> Add product</button>
              </div>
            </div>

            {/* Bulk action bar */}
            {selCount > 0 && (
              <div className="mp-bulkbar" role="region" aria-label="Bulk actions">
                <span className="mp-bulkcount">{selCount} selected</span>
                {selCount < list.length && (
                  <button type="button" className="mp-bbl" onClick={selectAllList}>Select all {list.length}</button>
                )}
                <span className="mp-bulkgap" />
                <button type="button" className="mp-bb" onClick={() => quickAvail(true)} disabled={bulkBusy}><FaEye /> Show on menu</button>
                <button type="button" className="mp-bb" onClick={() => quickAvail(false)} disabled={bulkBusy}><FaEyeSlash /> Hide from menu</button>
                <button type="button" className="mp-bb" onClick={() => openDlg('stock-bulk', {})} disabled={bulkBusy}><FaPlus /> Add stock</button>
                <button type="button" className="mp-bb amb" onClick={openBulk} disabled={bulkBusy}><FaPenToSquare /> Bulk edit</button>
                <button type="button" className="mp-bbl" onClick={clearSel} disabled={bulkBusy}>Clear</button>
              </div>
            )}

            <div className="mp-card mp-tablebox">
              <div className="mp-table">
                <div className={rowCls + ' head'}>
                  <span className="mp-pcell" style={cellStyle}>
                    <input
                      type="checkbox"
                      className="mp-cb"
                      style={cbStyle}
                      aria-label="Select all products on this page"
                      checked={pageAll}
                      ref={(el) => { if (el) el.indeterminate = pageSome && !pageAll; }}
                      onChange={togglePage}
                      disabled={rows.length === 0}
                    />
                    PRODUCT
                  </span>
                  <span>CATEGORY</span><span>PRICE</span><span>GST</span>
                  {hasStock && <span>STOCK</span>}
                  <span>ON MENU</span><span></span>
                </div>
                {rows.length === 0 && (
                  <div className="mp-empty">No products here yet. Tap Add product to create the first one.</div>
                )}
                {rows.map((p) => (
                  <div className={rowCls + (p.is_available ? '' : ' off') + (sel[p.id] ? ' sel' : '')} key={p.id}>
                    <span className="mp-pcell" style={cellStyle}>
                      <input
                        type="checkbox"
                        className="mp-cb"
                        style={cbStyle}
                        aria-label={'Select ' + p.name}
                        checked={!!sel[p.id]}
                        onChange={() => toggleOne(p)}
                      />
                      {p.name}
                    </span>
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
                      <button type="button" className="mp-icon del" onClick={() => deleteProduct(p)} aria-label="Delete product"><FaTrash /></button>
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
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="mp-stock" className="mp-fl" style={{ margin: 0 }}>Stock</label>
                <input
                  id="mp-stock"
                  type="number"
                  min="0"
                  step="1"
                  className="mp-input"
                  style={{ width: '100%' }}
                  placeholder="Stock quantity"
                  value={form.stock_qty}
                  onChange={(e) => patch({ stock_qty: e.target.value })}
                />
              </div>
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

        {/* Category / delete dialogs */}
        {dlg && (
          <div className="mp-bov" onClick={closeDlg} onKeyDown={(e) => { if (e.key === 'Escape') closeDlg(); }}>
            <div className="mp-bdlg mp-small" role="dialog" aria-modal="true" aria-labelledby="mp-dt" onClick={(e) => e.stopPropagation()}>
              <div className="mp-bdhead">
                <h3 id="mp-dt">
                  {dlg.type === 'cat-add' && 'New category'}
                  {dlg.type === 'cat-rename' && 'Rename category'}
                  {dlg.type === 'cat-delete' && 'Delete category?'}
                  {dlg.type === 'prod-delete' && 'Delete product?'}
                  {dlg.type === 'prod-force' && 'Product is used in orders'}
                  {dlg.type === 'stock-add' && 'Add stock'}
                  {dlg.type === 'stock-bulk' && 'Add stock to selected'}
                </h3>
                <button type="button" className="mp-icon" onClick={closeDlg} aria-label="Close" disabled={dlgBusy}><FaXmark /></button>
              </div>

              {(dlg.type === 'cat-add' || dlg.type === 'cat-rename') && (
                <label className="mp-bf">
                  <span className="mp-flab">Category name</span>
                  <input
                    type="text"
                    className="mp-input"
                    placeholder="e.g. Beverages"
                    value={dlgVal}
                    autoFocus
                    onChange={(e) => { setDlgVal(e.target.value); setDlgErr(''); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') submitDlg(); }}
                  />
                </label>
              )}
              {(dlg.type === 'stock-add' || dlg.type === 'stock-bulk') && (
                <label className="mp-bf">
                  <span className="mp-flab">
                    {dlg.type === 'stock-add' ? dlg.prod.name + ' (now ' + (dlg.prod.stock_qty ?? 0) + ')' : selCount + ' products selected'}
                  </span>
                  <input
                    type="number"
                    step="1"
                    className="mp-input"
                    placeholder="Quantity to add, like 20"
                    value={dlgVal}
                    autoFocus
                    onChange={(e) => { setDlgVal(e.target.value); setDlgErr(''); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') submitDlg(); }}
                  />
                </label>
              )}
              {dlg.type === 'cat-delete' && (
                <p className="mp-dtxt">"{dlg.cat.name}" will be deleted. Products in it may need to be moved first.</p>
              )}
              {dlg.type === 'prod-delete' && (
                <p className="mp-dtxt">"{dlg.prod.name}" will be removed from your menu.</p>
              )}
              {dlg.type === 'prod-force' && (
                <p className="mp-dtxt">"{dlg.prod.name}" is used in past orders. Delete it together with those orders? This cannot be undone. Use this only for demo or test products.</p>
              )}

              <div className="mp-formerr" aria-live="polite">{dlgErr}</div>

              <div className="mp-bdact">
                <button type="button" className="mp-btn line" onClick={closeDlg} disabled={dlgBusy}>Cancel</button>
                <button
                  type="button"
                  className={'mp-btn ' + (dlg.type.includes('delete') || dlg.type === 'prod-force' ? 'danger' : 'amber')}
                  onClick={submitDlg}
                  disabled={dlgBusy}
                >
                  {dlgBusy ? 'Please wait...' : (
                    dlg.type === 'cat-add' ? 'Add category'
                      : dlg.type === 'cat-rename' ? 'Save'
                        : dlg.type === 'prod-force' ? 'Delete with orders'
                          : 'Delete'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk edit dialog */}
        {bulkOpen && (
          <div className="mp-bov" onClick={closeBulk} onKeyDown={(e) => { if (e.key === 'Escape') closeBulk(); }}>
            <div className="mp-bdlg" role="dialog" aria-modal="true" aria-labelledby="mp-bt" onClick={(e) => e.stopPropagation()}>
              <div className="mp-bdhead">
                <div>
                  <h3 id="mp-bt">Bulk edit</h3>
                  <p>{selCount} {selCount === 1 ? 'product' : 'products'} selected. Leave a field as it is to keep the current value.</p>
                </div>
                <button type="button" className="mp-icon" onClick={closeBulk} aria-label="Close" disabled={bulkBusy}><FaXmark /></button>
              </div>

              <label className="mp-bf">
                <span className="mp-flab">Move to category</span>
                <select className="mp-input mp-select" value={bulk.category_id} onChange={(e) => patchBulk({ category_id: e.target.value })}>
                  <option value="">No change</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>

              <label className="mp-bf">
                <span className="mp-flab">GST %</span>
                <select className="mp-input mp-select" value={bulk.gst} onChange={(e) => patchBulk({ gst: e.target.value })}>
                  <option value="">No change</option>
                  {GST_OPTIONS.map((g) => <option key={g} value={g}>{g}%</option>)}
                </select>
              </label>

              <div className="mp-bf">
                <span className="mp-flab">Price</span>
                <div className="mp-btwo">
                  <select className="mp-input mp-select" aria-label="Price change type" value={bulk.priceMode} onChange={(e) => patchBulk({ priceMode: e.target.value })}>
                    <option value="">No change</option>
                    <option value="set">Set to {'\u20B9'}</option>
                    <option value="inc_pct">Increase by %</option>
                    <option value="dec_pct">Decrease by %</option>
                    <option value="inc_amt">Increase by {'\u20B9'}</option>
                    <option value="dec_amt">Decrease by {'\u20B9'}</option>
                  </select>
                  <input
                    type="text"
                    inputMode="decimal"
                    className="mp-input"
                    aria-label="Price change value"
                    placeholder="Value"
                    value={bulk.priceVal}
                    disabled={!bulk.priceMode}
                    onChange={(e) => patchBulk({ priceVal: e.target.value })}
                  />
                </div>
              </div>

              <label className="mp-bf">
                <span className="mp-flab">On menu</span>
                <select className="mp-input mp-select" value={bulk.avail} onChange={(e) => patchBulk({ avail: e.target.value })}>
                  <option value="">No change</option>
                  <option value="show">Show on menu</option>
                  <option value="hide">Hide from menu</option>
                </select>
              </label>

              <div className="mp-formerr" aria-live="polite">{bulkErr}</div>

              <div className="mp-bdact">
                <button type="button" className="mp-btn line" onClick={closeBulk} disabled={bulkBusy}>Cancel</button>
                <button type="button" className="mp-btn amber" onClick={applyBulk} disabled={bulkBusy}>
                  {bulkBusy ? 'Updating...' : 'Update ' + selCount + (selCount === 1 ? ' product' : ' products')}
                </button>
              </div>
            </div>
          </div>
        )}

        {msg.text && (
          <div className={'mp-toast ' + msg.type} role="status" aria-live="polite">
            <span className="mp-toast-i">{msg.type === 'err' ? <FaTriangleExclamation /> : <FaCheck />}</span>
            <span className="mp-toast-t">{msg.text}</span>
            <button type="button" className="mp-toast-x" onClick={() => setMsg({ type: '', text: '' })} aria-label="Dismiss"><FaXmark /></button>
          </div>
        )}
      </div>
    </Layout>
  );
}