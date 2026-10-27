import { useEffect, useState } from 'react';
import api from '../api/axios';
import DataTable from 'react-data-table-component';
import { tableStyles } from '../dataTableStyles';
import Layout from '../components/Layout';
import { formatDateTime, getTodayIST } from '../utils/dateUtils';
import { FaUser, FaFileExcel } from 'react-icons/fa6';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [cashierStats, setCashierStats] = useState([]);

  useEffect(() => {
    api.get('/orders').then(res => setOrders(res.data)).catch(() => {});
    api.get('/products').then(res => setProducts(res.data)).catch(() => {});
    api.get('/orders/cashier-summary').then(res => setCashierStats(res.data)).catch(() => {});
  }, []);

  const todayStr = getTodayIST();
  const navigate = useNavigate();
  const [filterToday, setFilterToday] = useState(false);
  const todayOrders = orders.filter(o => (o.created_at || '').slice(0, 10) === todayStr && o.status !== 'Cancelled');
  const totalSales = todayOrders.reduce((a, o) => a + Number(o.total), 0);
  const avgOrder = todayOrders.length ? totalSales / todayOrders.length : 0;

  const displayOrders = filterToday ? todayOrders : orders.slice(0, 50);

  const downloadExcel = () => {
    const data = displayOrders.map((o, i) => ({
      'Sr. No.': i + 1,
      'Invoice': o.order_no,
      'Date & Time': formatDateTime(o.created_at),
      'Cashier': o.cashier_username || o.cashier_id,
      'Type': o.order_type,
      'Total': Number(o.total),
      'Status': o.status
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Orders');
    XLSX.writeFile(wb, `orders_${filterToday ? 'today' : 'recent'}_${todayStr}.xlsx`);
  };

  const orderColumns = [
    { name: 'Sr. No.', selector: (row, idx) => idx + 1, width: '80px' },
    { name: 'Invoice', selector: row => row.order_no, sortable: true },
    { name: 'Date & Time', selector: row => row.created_at, sortable: true, cell: row => formatDateTime(row.created_at) },
    { name: 'Cashier', selector: row => row.cashier_username || row.cashier_id, sortable: true, cell: row => ( <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}> <FaUser size={12} /> {row.cashier_username || row.cashier_id}</span>)},
    { name: 'Type', selector: row => row.order_type, sortable: true },
    { name: 'Total', selector: row => Number(row.total), sortable: true, cell: row => `₹${Number(row.total).toFixed(2)}` },
    { name: 'Status', selector: row => row.status, sortable: true }
  ];

  const cashierColumns = [
    { name: 'Cashier', selector: row => row.cashier, sortable: true, cell: row => ( <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}> <FaUser size={12} /> {row.cashier} </span> ) },
    { name: 'Orders', selector: row => row.order_count, sortable: true },
    { name: 'Total Sales', selector: row => Number(row.total_sales), sortable: true, cell: row => `₹${Number(row.total_sales).toFixed(2)}` }
  ];

  return (
    <Layout title="Dashboard">
      <div className="stat-cards">
        <div className="stat-card"><div className="label">Today's Sales.</div><div className="value">₹{totalSales.toFixed(2)}</div></div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => setFilterToday(true)}>
          <div className="label">Today's Orders</div><div className="value">{todayOrders.length}</div>
        </div>
        <div className="stat-card"><div className="label">Average Order</div><div className="value">₹{avgOrder.toFixed(2)}</div></div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/products')}>
          <div className="label">Total Products</div><div className="value">{products.length}</div>
        </div>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>{filterToday ? 'Today Orders' : 'Recent Orders'}</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            {filterToday && (
              <button onClick={() => setFilterToday(false)} style={{ padding: '6px 14px' }}>
                Show All
              </button>
            )}
            <button
              onClick={downloadExcel}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', background: '#217346', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
            >
              <FaFileExcel /> Excel Download
            </button>
          </div>
        </div>
        <DataTable columns={orderColumns} data={displayOrders} pagination paginationPerPage={10} highlightOnHover responsive customStyles={tableStyles} noDataComponent="No orders yet." />
      </div>

      <div className="panel">
        <h3>Cashier-wise Orders</h3>
        <DataTable columns={cashierColumns} data={cashierStats} pagination paginationPerPage={10} highlightOnHover responsive customStyles={tableStyles} noDataComponent="No orders yet." />
      </div>
    </Layout>
  );
}