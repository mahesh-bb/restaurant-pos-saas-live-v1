import { useEffect, useMemo, useState } from 'react';
import DataTable from 'react-data-table-component';
import api from '../api/axios';
import Layout from '../components/Layout';
import { tableStyles } from '../dataTableStyles';
import { getTodayIST, toISTDateString } from '../utils/dateUtils';
import {
  FaReceipt, FaIndianRupeeSign, FaTag, FaPercent, FaWallet, FaChartLine,
  FaFileExcel, FaCalendarDay,
} from 'react-icons/fa6';
import './Reports.css';

const money = (n) => '\u20B9' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// any date value -> 'YYYY-MM-DD' (IST), without shifting the day
const ymd = (d) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : toISTDateString(new Date(d)));

const fmt = (d, opts) => {
  const [y, m, dd] = ymd(d).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });
};
const fmtDate = (d) => fmt(d, { day: '2-digit', month: 'short', year: 'numeric' });
const shortDate = (d) => fmt(d, { day: '2-digit', month: 'short' });

const addDays = (s, n) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

const QUICK = [
  ['today', 'Today'],
  ['yesterday', 'Yesterday'],
  ['7', 'Last 7 days'],
  ['30', 'Last 30 days'],
  ['month', 'This month'],
];

const rangeFor = (key, today) => {
  if (key === 'today') return [today, today];
  if (key === 'yesterday') { const y = addDays(today, -1); return [y, y]; }
  if (key === 'month') return [today.slice(0, 8) + '01', today];
  return [addDays(today, -(Number(key) - 1)), today];
};

const downloadCsv = (name, head, rows) => {
  const csv = '\uFEFF' + [head].concat(rows).map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = name + '.csv';
  a.click();
  URL.revokeObjectURL(a.href);
};

export default function Reports() {
  const today = getTodayIST();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [quick, setQuick] = useState('today');
  const [sales, setSales] = useState(null);
  const [topItems, setTopItems] = useState([]);
  const [gst, setGst] = useState([]);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const load = (f, t) => {
    setMsg('');
    setLoading(true);
    Promise.all([
      api.get('/reports/sales?from=' + f + '&to=' + t).then((r) => setSales(r.data)).catch(() => { setSales(null); setMsg('Could not load the sales report.'); }),
      api.get('/reports/top-items?from=' + f + '&to=' + t + '&limit=10').then((r) => setTopItems(r.data)).catch(() => setTopItems([])),
      api.get('/reports/gst?from=' + f + '&to=' + t).then((r) => setGst(r.data)).catch(() => setGst([])),
    ]).finally(() => setLoading(false));
  };

  useEffect(() => { load(from, to); }, []);

  const apply = () => {
    if (!from || !to) { setMsg('Choose both dates.'); return; }
    if (from > to) { setMsg('"From" date must be before "To" date.'); return; }
    setQuick('');
    load(from, to);
  };

  const pick = (key) => {
    const [f, t] = rangeFor(key, today);
    setFrom(f);
    setTo(t);
    setQuick(key);
    load(f, t);
  };

  const sum = sales?.summary || {};
  const orders = Number(sum.order_count || 0);
  const total = Number(sum.total || 0);
  const avg = orders ? total / orders : 0;

  const daily = useMemo(() => {
    const rows = (sales?.daily || []).slice();
    rows.sort((a, b) => (ymd(a.date) < ymd(b.date) ? -1 : 1));
    return rows;
  }, [sales]);
  const dailyMax = Math.max(1, ...daily.map((d) => Number(d.total)));
  const best = daily.reduce((m, d) => (Number(d.total) > Number(m?.total || 0) ? d : m), null);

  const topMax = Math.max(1, ...topItems.map((t) => Number(t.qty_sold)));

  const gstTaxable = gst.reduce((a, g) => a + Number(g.taxable_amount), 0);
  const gstAmount = gst.reduce((a, g) => a + Number(g.gst_amount), 0);

  const cards = [
    { l: 'Total Orders', v: orders, s: 'paid orders', I: FaReceipt },
    { l: 'Subtotal', v: money(sum.subtotal), s: 'before tax', I: FaIndianRupeeSign },
    { l: 'Discount', v: money(sum.discount), s: 'given to customers', I: FaTag },
    { l: 'GST', v: money(sum.tax), s: 'tax collected', I: FaPercent },
    { l: 'Total Sales', v: money(sum.total), s: 'final amount', I: FaWallet, hot: true },
    { l: 'Average Order', v: money(avg), s: 'per bill', I: FaChartLine },
  ];

  const dailyCols = [
    { name: 'Date', selector: (r) => ymd(r.date), sortable: true, cell: (r) => fmtDate(r.date) },
    { name: 'Orders', selector: (r) => Number(r.order_count), sortable: true },
    { name: 'Total', selector: (r) => Number(r.total), sortable: true, cell: (r) => money(r.total) },
  ];
  const topCols = [
    { name: 'Product', selector: (r) => r.product_name, sortable: true, grow: 1.6 },
    { name: 'Qty Sold', selector: (r) => Number(r.qty_sold), sortable: true },
    { name: 'Revenue', selector: (r) => Number(r.revenue), sortable: true, cell: (r) => money(r.revenue) },
  ];
  const gstCols = [
    { name: 'GST %', selector: (r) => Number(r.gst_percent), sortable: true, cell: (r) => r.gst_percent + '%' },
    { name: 'Taxable Amount', selector: (r) => Number(r.taxable_amount), sortable: true, cell: (r) => money(r.taxable_amount) },
    { name: 'GST Amount', selector: (r) => Number(r.gst_amount), sortable: true, cell: (r) => money(r.gst_amount) },
  ];

  const none = <div className="rp-mu" style={{ padding: 24 }}>No data for this period.</div>;
  const range = from === to ? fmtDate(from) : fmtDate(from) + ' to ' + fmtDate(to);

  return (
    <Layout title="Reports">
      <div className="rp">
        {msg && <div className="rp-err" role="alert">{msg}</div>}

        <section className="rp-card rp-filter">
          <div className="rp-quick" role="group" aria-label="Quick range">
            {QUICK.map(([k, l]) => (
              <button type="button" key={k} className={quick === k ? 'on' : ''} onClick={() => pick(k)}>{l}</button>
            ))}
          </div>
          <div className="rp-dates">
            <label className="rp-f"><span>From</span>
              <input type="date" value={from} max={to || today} onChange={(e) => { setFrom(e.target.value); setQuick(''); }} />
            </label>
            <label className="rp-f"><span>To</span>
              <input type="date" value={to} min={from} max={today} onChange={(e) => { setTo(e.target.value); setQuick(''); }} />
            </label>
            <button type="button" className="rp-apply" onClick={apply} disabled={loading}>{loading ? 'Loading...' : 'Apply'}</button>
          </div>
          <div className="rp-range"><FaCalendarDay /> Showing {range}</div>
        </section>

        <div className="rp-stats">
          {cards.map((c) => (
            <div className={'rp-stat' + (c.hot ? ' hot' : '')} key={c.l}>
              <div className="rp-stat-top"><span>{c.l}</span><i><c.I /></i></div>
              <div className="rp-stat-val">{c.v}</div>
              <div className="rp-stat-sub">{c.s}</div>
            </div>
          ))}
        </div>

        <div className="rp-row">
          <section className="rp-card">
            <div className="rp-head">
              <h3>Sales trend</h3>
              <span className="rp-mu">{best ? 'Best day: ' + shortDate(best.date) + ' (' + money(best.total) + ')' : ''}</span>
            </div>
            {daily.length === 0 ? none : (
              <div className="rp-chart" style={{ gap: daily.length > 15 ? 4 : 10 }}>
                {daily.map((d) => (
                  <div className="rp-col" key={ymd(d.date)} title={fmtDate(d.date) + ': ' + money(d.total) + ' (' + d.order_count + ' orders)'}>
                    {daily.length <= 12 && <span className="rp-amt">{Math.round(Number(d.total))}</span>}
                    <span className={'rp-bar' + (best && ymd(d.date) === ymd(best.date) ? ' best' : '')} style={{ height: Math.max(3, (Number(d.total) / dailyMax) * 100) + '%' }} />
                    {daily.length <= 16 && <span className="rp-lab">{shortDate(d.date)}</span>}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rp-card">
            <div className="rp-head"><h3>Top-Selling Items</h3></div>
            {topItems.length === 0 ? none : topItems.slice(0, 6).map((t, i) => (
              <div className="rp-top" key={t.product_name + i}>
                <span className={'rp-rank' + (i < 3 ? ' hi' : '')}>{i + 1}</span>
                <div className="rp-mid">
                  <div className="rp-name">{t.product_name}<span className="rp-mu"> {t.qty_sold} sold</span></div>
                  <div className="rp-track"><i style={{ width: (Number(t.qty_sold) / topMax) * 100 + '%' }} /></div>
                </div>
                <b className="rp-rev">{money(t.revenue)}</b>
              </div>
            ))}
          </section>
        </div>

        <div className="rp-row eq">
          <section className="rp-card">
            <div className="rp-head">
              <h3>Date-wise Sales</h3>
              <button type="button" className="rp-xl" disabled={!daily.length}
                onClick={() => downloadCsv('sales-' + from + '-to-' + to, ['Date', 'Orders', 'Total'], daily.map((d) => [ymd(d.date), d.order_count, Number(d.total).toFixed(2)]))}>
                <FaFileExcel /> Excel
              </button>
            </div>
            <DataTable columns={dailyCols} data={daily} pagination paginationPerPage={10} paginationRowsPerPageOptions={[10, 25, 50]} highlightOnHover responsive customStyles={tableStyles} noDataComponent={none} />
          </section>

          <section className="rp-card">
            <div className="rp-head">
              <h3>Top items (all)</h3>
              <button type="button" className="rp-xl" disabled={!topItems.length}
                onClick={() => downloadCsv('top-items-' + from + '-to-' + to, ['Product', 'Qty sold', 'Revenue'], topItems.map((t) => [t.product_name, t.qty_sold, Number(t.revenue).toFixed(2)]))}>
                <FaFileExcel /> Excel
              </button>
            </div>
            <DataTable columns={topCols} data={topItems} pagination paginationPerPage={10} highlightOnHover responsive customStyles={tableStyles} noDataComponent={none} />
          </section>
        </div>

        <section className="rp-card">
          <div className="rp-head">
            <h3>GST Report (Rate-wise)</h3>
            <button type="button" className="rp-xl" disabled={!gst.length}
              onClick={() => downloadCsv('gst-' + from + '-to-' + to, ['GST %', 'Taxable amount', 'GST amount'], gst.map((g) => [g.gst_percent, Number(g.taxable_amount).toFixed(2), Number(g.gst_amount).toFixed(2)]))}>
              <FaFileExcel /> Excel
            </button>
          </div>
          <DataTable columns={gstCols} data={gst} pagination paginationPerPage={10} highlightOnHover responsive customStyles={tableStyles} noDataComponent={none} />
          {gst.length > 0 && (
            <div className="rp-sum">
              <span>Total taxable: <b>{money(gstTaxable)}</b></span>
              <span>Total GST: <b>{money(gstAmount)}</b></span>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}