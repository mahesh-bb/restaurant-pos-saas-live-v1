import { useEffect, useMemo, useState } from 'react';
import DataTable from 'react-data-table-component';
import api from '../api/axios';
import Layout from '../components/Layout';
import { tableStyles } from '../dataTableStyles';
import { formatDateTime } from '../utils/dateUtils';
import { FaIndianRupeeSign, FaReceipt, FaChartLine, FaBoxOpen, FaFileExcel, FaUser } from 'react-icons/fa6';
import './Dashboard.css';

const dayKey = (d) => {
  const x = new Date(d);
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
};
const money = (n) => '\u20B9' + Number(n || 0).toFixed(2);

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [cashiers, setCashiers] = useState([]);

  useEffect(() => {
    api.get('/orders').then((r) => setOrders(r.data)).catch(() => {});
    api.get('/products').then((r) => setProducts(r.data)).catch(() => {});
    api.get('/orders/cashier-summary').then((r) => setCashiers(r.data)).catch(() => {});
  }, []);

  const live = useMemo(() => orders.filter((o) => o.status !== 'Cancelled'), [orders]);
  const todayKey = dayKey(new Date());
  const todayOrders = live.filter((o) => o.created_at && dayKey(o.created_at) === todayKey);
  const totalSales = todayOrders.reduce((a, o) => a + Number(o.total), 0);
  const avgOrder = todayOrders.length ? totalSales / todayOrders.length : 0;

  const week = useMemo(() => {
    const out = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = dayKey(d);
      const sum = live.filter((o) => o.created_at && dayKey(o.created_at) === k).reduce((a, o) => a + Number(o.total), 0);
      out.push({ k, label: d.toLocaleDateString('en-IN', { weekday: 'short' }), sum, today: i === 0 });
    }
    return out;
  }, [live]);
  const weekMax = Math.max(1, ...week.map((w) => w.sum));
  const weekTotal = week.reduce((a, w) => a + w.sum, 0);

  const topCashier = Math.max(1, ...cashiers.map((c) => Number(c.total_sales)));

  const downloadExcel = () => {
        const rows = [['Sr. No.', 'Invoice', 'Date & Time', 'Cashier', 'Type', 'Payment', 'Total', 'Status']].concat(
      orders.map((o, i) => [i + 1, o.order_no, formatDateTime(o.created_at), o.cashier_username || o.cashier_id, o.order_type, o.pay_method || '', Number(o.total).toFixed(2), o.status])
    );
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'orders-' + todayKey + '.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const orderCols = [
    { name: 'Sr. No.', selector: (r, i) => i + 1, width: '90px' },
    { name: 'Invoice', selector: (r) => r.order_no, sortable: true },
    { name: 'Date & Time', selector: (r) => r.created_at, sortable: true, cell: (r) => formatDateTime(r.created_at), grow: 1.3 },
    { name: 'Cashier', selector: (r) => r.cashier_username || r.cashier_id, sortable: true, cell: (r) => <span className="db-who"><FaUser /> {r.cashier_username || r.cashier_id}</span> },
    { name: 'Type', selector: (r) => r.order_type },
    { name: 'Payment', selector: (r) => r.pay_method || '-', sortable: true, cell: (r) => <span className={'db-pay ' + String(r.pay_method || '').toLowerCase()}>{r.pay_method || '-'}</span> },
    { name: 'Total', selector: (r) => Number(r.total), sortable: true, cell: (r) => money(r.total) },
    { name: 'Status', selector: (r) => r.status, cell: (r) => <span className={'db-pill ' + String(r.status || '').toLowerCase()}>{r.status}</span> },
  ];

  const stats = [
    { label: "Today's Sales", value: money(totalSales), sub: todayOrders.length + ' bills today', Icon: FaIndianRupeeSign },
    { label: "Today's Orders", value: todayOrders.length, sub: 'excluding cancelled', Icon: FaReceipt },
    { label: 'Average Order', value: money(avgOrder), sub: 'per bill', Icon: FaChartLine },
    { label: 'Total Products', value: products.length, sub: products.filter((p) => p.is_available).length + ' on menu', Icon: FaBoxOpen },
  ];

  return (
    <Layout title="Dashboard">
      <div className="db">
        <div className="db-stats">
          {stats.map((s) => (
            <div className="db-stat" key={s.label}>
              <div className="db-stat-top"><span>{s.label}</span><i><s.Icon /></i></div>
              <div className="db-stat-val">{s.value}</div>
              <div className="db-stat-sub">{s.sub}</div>
            </div>
          ))}
        </div>

        <div className="db-row">
          <section className="db-card">
            <div className="db-head"><h3>Last 7 days sales</h3><span className="db-mu">Total {money(weekTotal)}</span></div>
            <div className="db-bars">
              {week.map((w) => (
                <div className="db-bcol" key={w.k} title={money(w.sum)}>
                  <span className="db-bamt">{w.sum ? Math.round(w.sum) : ''}</span>
                  <span className={'db-bar' + (w.today ? ' today' : '')} style={{ height: Math.max(4, (w.sum / weekMax) * 100) + '%' }} />
                  <span className="db-blab">{w.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="db-card">
            <div className="db-head"><h3>Cashier-wise Orders</h3></div>
            {cashiers.length === 0 && <div className="db-mu">No orders yet.</div>}
            {cashiers.map((c, i) => (
              <div className="db-cash" key={i}>
                <div className="db-av">{String(c.cashier || '?').slice(0, 2).toUpperCase()}</div>
                <div className="db-cmid">
                  <div className="db-cname">{c.cashier}<span className="db-mu"> {c.order_count} orders</span></div>
                  <div className="db-track"><i style={{ width: (Number(c.total_sales) / topCashier) * 100 + '%' }} /></div>
                </div>
                <div className="db-camt">{money(c.total_sales)}</div>
              </div>
            ))}
          </section>
        </div>

        <section className="db-card">
          <div className="db-head">
            <h3>Recent Orders</h3>
            <button type="button" className="db-xl" onClick={downloadExcel}><FaFileExcel /> Excel Download</button>
          </div>
          <DataTable
            columns={orderCols}
            data={orders}
            customStyles={tableStyles}
            pagination
            paginationPerPage={10}
            paginationRowsPerPageOptions={[10, 25, 50]}
            highlightOnHover
            noDataComponent={<div className="db-mu" style={{ padding: 24 }}>No orders yet.</div>}
          />
        </section>
      </div>
    </Layout>
  );
}