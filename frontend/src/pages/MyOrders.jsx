import { useEffect, useState } from 'react';
import api from '../api/axios';
import DataTable from 'react-data-table-component';
import { tableStyles } from '../dataTableStyles';
import Layout from '../components/Layout';
import { formatDateTime, toISTDateString, getTodayIST } from '../utils/dateUtils';
import { FaFileExcel } from 'react-icons/fa6';
import * as XLSX from 'xlsx';


export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [quickRangeValue, setQuickRangeValue] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/orders').then(res => setOrders(res.data)).catch(() => {});
  }, []);

  const applyQuickRange = (days) => {
    const today = getTodayIST();
    const d = new Date();
    d.setDate(d.getDate() - (days - 1));
    setFrom(toISTDateString(d));
    setTo(today);
  };

  const filteredOrders = orders.filter(o => {
  const orderDate = toISTDateString(o.created_at);

  if (from && orderDate < from) return false;
  if (to && orderDate > to) return false;
  if (roleFilter !== 'all' && o.cashier_role !== roleFilter) return false;
  if (search && !o.order_no.toLowerCase().includes(search.toLowerCase())) return false;

  return true;
});

  const downloadExcel = () => {
    const data = filteredOrders.map((o, i) => ({
      'Sr. No.': i + 1,
      'Invoice': o.order_no,
      'Date & Time': formatDateTime(o.created_at),
      'Cashier': o.cashier_username,
      'Role': o.cashier_role,
      'Type': o.order_type,
      'Total': Number(o.total),
      'Status': o.status
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Orders');
    XLSX.writeFile(wb, `my-orders_${getTodayIST()}.xlsx`);
  };

  const columns = [
    { name: 'Invoice', selector: row => row.order_no, sortable: true },
    { name: 'Date & Time', selector: row => row.created_at, sortable: true, cell: row => formatDateTime(row.created_at) },
    { name: 'Cashier', selector: row => row.cashier_username, sortable: true },
    { name: 'Type', selector: row => row.order_type, sortable: true },
    { name: 'Total', selector: row => Number(row.total), sortable: true, cell: row => `₹${Number(row.total).toFixed(2)}` },
    { name: 'Status', selector: row => row.status, sortable: true }
  ];

  return (
    <Layout title="મારા Orders">
      <div className="panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12, marginBottom: 14 }}>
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

          <select
            value={quickRangeValue}
            onChange={e => {
              const val = e.target.value;
              setQuickRangeValue(val);
              if (val) applyQuickRange(Number(val));
              else { setFrom(''); setTo(''); }
            }}
            style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #ddd' }}
          >
            <option value="">બધા Orders</option>
            <option value="1">Today</option>
            <option value="7">7 Days</option>
            <option value="30">30 Days</option>
          </select>

          <select
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #ddd' }}
          >
            <option value="all">બધા (Admin + Cashier)</option>
            <option value="admin">Admin</option>
            <option value="cashier">Cashier</option>
          </select>

          <input
  type="text"
  placeholder="Invoice search કરો (e.g. INV-00023)"
  value={search}
  onChange={e => setSearch(e.target.value)}
  style={{ padding: '8px 10px', borderRadius: 6, border: '1px solid #ddd', minWidth: 200 }}
/>

          <button
            onClick={downloadExcel}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#217346', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', marginLeft: 'auto' }}
          >
            <FaFileExcel /> Excel Download
          </button>
        </div>

        <DataTable
          columns={columns}
          data={filteredOrders}
          pagination
          paginationPerPage={10}
          highlightOnHover
          responsive
          customStyles={tableStyles}
          noDataComponent="કોઈ order નથી"
        />
      </div>
    </Layout>
  );
}