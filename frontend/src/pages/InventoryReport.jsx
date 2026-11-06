import { useEffect, useMemo, useState } from 'react';
import DataTable from 'react-data-table-component';
import api from '../api/axios';
import Layout from '../components/Layout';
import { tableStyles } from '../dataTableStyles';
import { FaBoxOpen, FaIndianRupeeSign, FaTriangleExclamation, FaBan, FaMagnifyingGlass, FaFileExcel } from 'react-icons/fa6';
import './InventoryReport.css';

const dayKey = (d) => {
  const x = new Date(d);
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
};
const money = (n) => '\u20B9' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

export default function InventoryReport() {
  const [products, setProducts] = useState([]);
  const [sold, setSold] = useState({});
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');
  const [view, setView] = useState('all');

  useEffect(() => {
    api.get('/products').then((r) => setProducts(r.data)).catch(() => {});
    const f = new Date();
    f.setDate(f.getDate() - 6);
    api.get('/reports/top-items?from=' + dayKey(f) + '&to=' + dayKey(new Date()) + '&limit=500')
      .then((r) => {
        const m = {};
        r.data.forEach((t) => { m[t.product_name] = Number(t.qty_sold); });
        setSold(m);
      })
      .catch(() => {});
  }, []);

  const hasStock = products.some((p) => p.stock_qty !== undefined && p.stock_qty !== null);

  const rows = useMemo(() => products.map((p) => {
    const qty = hasStock ? Number(p.stock_qty ?? 0) : null;
    const low = Number(p.low_stock_threshold ?? 5);
    let status = 'ok';
    if (hasStock) status = qty <= 0 ? 'out' : (qty <= low ? 'low' : 'ok');
    else if (!p.is_available) status = 'out';
    return { ...p, qty, low, status, sold7: sold[p.name] || 0 };
  }), [products, sold, hasStock]);

  const cats = useMemo(() => Array.from(new Set(rows.map((r) => r.category_name).filter(Boolean))), [rows]);

  const lowCount = rows.filter((r) => r.status === 'low').length;
  const outCount = rows.filter((r) => r.status === 'out').length;
  const stockValue = hasStock ? rows.reduce((a, r) => a + Math.max(0, r.qty) * Number(r.price), 0) : null;

  const q = query.trim().toLowerCase();
  const list = rows.filter((r) =>
    (!q || r.name.toLowerCase().includes(q)) &&
    (cat === 'all' || r.category_name === cat) &&
    (view === 'all' || r.status === view)
  );

  const refill = rows.filter((r) => r.status !== 'ok').sort((a, b) => (a.qty ?? 0) - (b.qty ?? 0)).slice(0, 6);

  const byCat = cats.map((c) => {
    const items = rows.filter((r) => r.category_name === c);
    return { c, v: hasStock ? items.reduce((a, r) => a + Math.max(0, r.qty), 0) : items.length };
  });
  const byCatMax = Math.max(1, ...byCat.map((x) => x.v));

  const downloadExcel = () => {
    const head = ['Product', 'Category', 'Price', hasStock ? 'In stock' : 'On menu', 'Sold (7 days)', 'Status'];
    const data = list.map((r) => [r.name, r.category_name || '', Number(r.price).toFixed(2), hasStock ? r.qty : (r.is_available ? 'Yes' : 'No'), r.sold7, r.status]);
    const csv = '\uFEFF' + [head].concat(data).map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'inventory-' + dayKey(new Date()) + '.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const label = { ok: 'In stock', low: 'Low', out: 'Out' };

  const cols = [
    { name: 'Product', selector: (r) => r.name, sortable: true, grow: 1.4 },
    { name: 'Category', selector: (r) => r.category_name || '-', sortable: true },
    { name: 'Price', selector: (r) => Number(r.price), sortable: true, cell: (r) => '\u20B9' + Number(r.price).toFixed(2) },
    {
      name: hasStock ? 'In stock' : 'On menu',
      selector: (r) => (hasStock ? r.qty : (r.is_available ? 1 : 0)),
      sortable: true,
      cell: (r) => (hasStock ? (
        <div className="iv-qty">
          <b>{r.qty}</b>
          <span className="iv-track"><i className={r.status} style={{ width: Math.min(100, (r.qty / Math.max(r.low * 4, 1)) * 100) + '%' }} /></span>
        </div>
      ) : (r.is_available ? 'Yes' : 'No')),
    },
    { name: 'Sold (7 days)', selector: (r) => r.sold7, sortable: true },
    { name: 'Status', selector: (r) => r.status, cell: (r) => <span className={'iv-pill ' + r.status}>{label[r.status]}</span> },
  ];

  const stats = [
    { l: 'Total items', v: rows.length, s: cats.length + ' categories', I: FaBoxOpen },
    { l: 'Stock value', v: stockValue === null ? '-' : money(stockValue), s: hasStock ? 'at selling price' : 'stock not tracked', I: FaIndianRupeeSign },
    { l: hasStock ? 'Low stock' : 'Hidden items', v: hasStock ? lowCount : outCount, s: hasStock ? 'need refill soon' : 'off the menu', I: FaTriangleExclamation, warn: true },
    { l: 'Out of stock', v: hasStock ? outCount : '-', s: hasStock ? 'cannot be ordered' : 'stock not tracked', I: FaBan, warn: true },
  ];

  return (
    <Layout title="Inventory Report">
      <div className="iv">
        <div className="iv-stats">
          {stats.map((s) => (
            <div className="iv-stat" key={s.l}>
              <div className="iv-stat-top"><span>{s.l}</span><i><s.I /></i></div>
              <div className={'iv-stat-val' + (s.warn && Number(s.v) > 0 ? ' warn' : '')}>{s.v}</div>
              <div className="iv-stat-sub">{s.s}</div>
            </div>
          ))}
        </div>

        <section className="iv-card">
          <div className="iv-filters">
            <label className="iv-search">
              <FaMagnifyingGlass />
              <input type="text" placeholder="Search product" aria-label="Search product" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <select className="iv-select" aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="all">All categories</option>
              {cats.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <div className="iv-seg">
              {[['all', 'All'], ['low', 'Low'], ['out', 'Out']].map(([v, l]) => (
                <button type="button" key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{l}</button>
              ))}
            </div>
            <button type="button" className="iv-xl" onClick={downloadExcel}><FaFileExcel /> Excel Download</button>
          </div>
        </section>

        <div className="iv-row">
          <section className="iv-card">
            <div className="iv-head"><h3>Stock list</h3><span className="iv-mu">{list.length} products</span></div>
            <DataTable
              columns={cols}
              data={list}
              customStyles={tableStyles}
              pagination
              paginationPerPage={10}
              paginationRowsPerPageOptions={[10, 25, 50]}
              highlightOnHover
              noDataComponent={<div className="iv-mu" style={{ padding: 24 }}>No products found.</div>}
            />
          </section>

          <div className="iv-side">
            <section className="iv-card">
              <div className="iv-head"><h3>Needs refill</h3></div>
              {refill.length === 0 && <div className="iv-mu">All items are fine.</div>}
              {refill.map((r) => (
                <div className="iv-al" key={r.id}>
                  <span>{r.name}</span>
                  <b className={r.status}>{hasStock ? r.qty : 'Hidden'}</b>
                </div>
              ))}
            </section>
            <section className="iv-card">
              <div className="iv-head"><h3>{hasStock ? 'Stock by category' : 'Items by category'}</h3></div>
              {byCat.map((x) => (
                <div className="iv-cat" key={x.c}>
                  <span className="iv-cn">{x.c}</span>
                  <span className="iv-cb"><i style={{ width: (x.v / byCatMax) * 100 + '%' }} /></span>
                  <b>{x.v}</b>
                </div>
              ))}
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
}