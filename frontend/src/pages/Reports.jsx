import { useEffect, useState } from 'react';
import api from '../api/axios';
import DataTable from 'react-data-table-component';
import { tableStyles } from '../dataTableStyles';
import { getTodayIST, toISTDateString } from '../utils/dateUtils';
import Layout from '../components/Layout';

export default function Reports() {
  const todayStr = getTodayIST();
  const [from, setFrom] = useState(todayStr);
  const [to, setTo] = useState(todayStr);

  const [sales, setSales] = useState(null);
  const [topItems, setTopItems] = useState([]);
  const [gst, setGst] = useState([]);
  const [msg, setMsg] = useState('');
  const [quickRangeValue, setQuickRangeValue] = useState('');

  const loadReportsFor = (f, t) => {
  setMsg('');
  api.get(`/reports/sales?from=${f}&to=${t}`).then(res => setSales(res.data)).catch(() => setMsg('❌ Sales report લોડ ન થયું'));
  api.get(`/reports/top-items?from=${f}&to=${t}&limit=10`).then(res => setTopItems(res.data)).catch(() => {});
  api.get(`/reports/gst?from=${f}&to=${t}`).then(res => setGst(res.data)).catch(() => {});
};

  const loadReports = () => loadReportsFor(from, to);

  useEffect(() => { loadReports(); }, []);

  const setQuickRange = (days) => {
  const t = new Date();
  const f = new Date();
  f.setDate(f.getDate() - (days - 1));
  const fromStr = toISTDateString(f);
  const toStr = toISTDateString(t);
  setFrom(fromStr);
  setTo(toStr);
  loadReportsFor(fromStr, toStr);
};
const handleFromChange = (val) => {
  setFrom(val);
  setQuickRangeValue('');
};
const handleToChange = (val) => {
  setTo(val);
  setQuickRangeValue('');
};

  const dailyColumns = [
    { name: 'Date', selector: row => row.date, sortable: true },
    { name: 'Orders', selector: row => row.order_count, sortable: true },
    { name: 'Total', selector: row => Number(row.total), sortable: true, cell: row => `₹${Number(row.total).toFixed(2)}` }
  ];

  const topItemColumns = [
    { name: 'Product', selector: row => row.product_name, sortable: true },
    { name: 'Qty Sold', selector: row => row.qty_sold, sortable: true },
    { name: 'Revenue', selector: row => Number(row.revenue), sortable: true, cell: row => `₹${Number(row.revenue).toFixed(2)}` }
  ];

  const gstColumns = [
    { name: 'GST %', selector: row => row.gst_percent, sortable: true, cell: row => `${row.gst_percent}%` },
    { name: 'Taxable Amount', selector: row => Number(row.taxable_amount), sortable: true, cell: row => `₹${Number(row.taxable_amount).toFixed(2)}` },
    { name: 'GST Amount', selector: row => Number(row.gst_amount), sortable: true, cell: row => `₹${Number(row.gst_amount).toFixed(2)}` }
  ];

  return (
    <Layout title="📈 Reports">
      {msg && <p style={{ color: 'var(--er)' }}>{msg}</p>}

      <div className="card" style={{ marginBottom: 16, padding: 16 }}>
  <h3 style={{ marginTop: 0, marginBottom: 12 }}>Date Range</h3>

  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 13, fontWeight: 600 }}>From</label>
      <input
        type="date"
        value={from}
        onChange={e => { setFrom(e.target.value); setQuickRangeValue(''); }}
        style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #ddd' }}
      />
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 13, fontWeight: 600 }}>To</label>
      <input
        type="date"
        value={to}
        onChange={e => { setTo(e.target.value); setQuickRangeValue(''); }}
        style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #ddd' }}
      />
    </div>

    <button
      onClick={() => loadReportsFor(from, to)}
      style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: '#b03a2e', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
    >
      Apply
    </button>

    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginLeft: 'auto' }}>
      <label style={{ fontSize: 13, fontWeight: 600 }}>Quick Range</label>
      <select
        value={quickRangeValue}
        onChange={e => {
          const val = e.target.value;
          setQuickRangeValue(val);
          if (val) setQuickRange(Number(val));
        }}
        style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #ddd', minWidth: 160 }}
      >
        <option value="" disabled>Quick Range પસંદ કરો</option>
        <option value="1">Today</option>
        <option value="7">7 Days</option>
        <option value="30">30 Days</option>
      </select>
    </div>
  </div>
</div>

      {sales && (
        <div className="stat-cards" style={{ marginBottom: 12 }}>
          <div className="stat-card"><div className="label">કુલ Orders</div><div className="value">{sales.summary.order_count}</div></div>
          <div className="stat-card"><div className="label">Subtotal</div><div className="value">₹{Number(sales.summary.subtotal).toFixed(2)}</div></div>
          <div className="stat-card"><div className="label">Discount</div><div className="value">₹{Number(sales.summary.discount).toFixed(2)}</div></div>
          <div className="stat-card"><div className="label">GST</div><div className="value">₹{Number(sales.summary.tax).toFixed(2)}</div></div>
          <div className="stat-card"><div className="label">કુલ Total</div><div className="value">₹{Number(sales.summary.total).toFixed(2)}</div></div>
        </div>
      )}

      <div className="order-grid">
        <div className="panel">
          <h3>Date-wise Sales</h3>
          <DataTable
            columns={dailyColumns}
            data={sales?.daily || []}
            pagination
            paginationPerPage={10}
            highlightOnHover
            responsive
            customStyles={tableStyles}
            noDataComponent="Data નથી"
          />
        </div>

        <div className="panel">
          <h3>Top-Selling Items</h3>
          <DataTable
            columns={topItemColumns}
            data={topItems}
            pagination
            paginationPerPage={10}
            highlightOnHover
            responsive
            customStyles={tableStyles}
            noDataComponent="Data નથી"
          />
        </div>
      </div>

      <div className="panel" style={{ marginTop: 12 }}>
        <h3>GST Report (Rate-wise)</h3>
        <DataTable
          columns={gstColumns}
          data={gst}
          pagination
          paginationPerPage={10}
          highlightOnHover
          responsive
          customStyles={tableStyles}
          noDataComponent="Data નથી"
        />
      </div>
    </Layout>
  );
}