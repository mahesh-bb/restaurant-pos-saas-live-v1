import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import DataTable from 'react-data-table-component';
import { tableStyles } from '../dataTableStyles';
import { formatDateTime, toISTDateString } from '../utils/dateUtils';

const API_BASE = import.meta.env.VITE_API_URL;

export default function SuperAdminDashboard() {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState([]);
  const [msg, setMsg] = useState('');
  const [editId, setEditId] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [editExpiry, setEditExpiry] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [ordersModal, setOrdersModal] = useState(null); // { restaurantName, orders }
  const [dateFilter, setDateFilter] = useState('all'); // all | today | week | month
  const [roleFilter, setRoleFilter] = useState('all'); // all | admin | cashier
  const [newRest, setNewRest] = useState({ code: '', name: '', db_name: '', uses_tables: true, subscription_status: 'active', subscription_expiry: '' });

  const token = localStorage.getItem('superAdminToken');
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  const load = () => {
    axios.get(`${API_BASE}/super-admin/restaurants`, authHeader)
      .then(res => setRestaurants(res.data))
      .catch(() => { localStorage.removeItem('superAdminToken'); navigate('/super-admin/login'); });
  };

  useEffect(() => {
    if (!token) { navigate('/super-admin/login'); return; }
    load();
  }, []);

  const startEdit = (r) => {
    setEditId(r.id);
    setEditStatus(r.subscription_status);
    setEditExpiry(r.subscription_expiry ? r.subscription_expiry.slice(0, 10) : '');
  };

  const saveEdit = async () => {
    try {
      await axios.put(`${API_BASE}/super-admin/restaurants/${editId}/subscription`,
        { subscription_status: editStatus, subscription_expiry: editExpiry || null }, authHeader);
      setEditId(null);
      setMsg('');
      load();
    } catch (e) { setMsg('❌ Update failed.'); }
  };

  const addRestaurant = async () => {
  if (!newRest.code.trim() || !newRest.name.trim() || !newRest.db_name.trim()) {
    setMsg('Please enter the Code, Name, and Database Name.'); return;
  }
  try {
    const res = await axios.post(`${API_BASE}/super-admin/restaurants`, newRest, authHeader);
    setNewRest({ code: '', name: '', db_name: '', uses_tables: true, subscription_status: 'active', subscription_expiry: '' });
    setShowAddForm(false);
    setMsg('');
    alert(`Restaurant successfully Created!\n\nLogin Username: ${res.data.admin_username}\nPassword: ${res.data.admin_password}\n\nPlease share these details with the restaurant owner.`);
    load();
  } catch (e) { setMsg('❌ ' + (e.response?.data?.error || 'Failed to add.')); }
};

  const logout = () => {
    localStorage.removeItem('superAdminToken');
    navigate('/super-admin/login');
  };

  const viewOrders = async (r) => {
  try {
    const res = await axios.get(`${API_BASE}/super-admin/restaurants/${r.id}/orders`, authHeader);
    setOrdersModal({ restaurantName: r.name, orders: res.data });
  } catch (e) {
    setMsg('❌ Failed to load orders.');
  }
};
const getFilteredOrders = () => {
  if (!ordersModal) return [];
  let orders = ordersModal.orders;

  if (dateFilter !== 'all') {
    const today = new Date();
    let fromDate = new Date();
    if (dateFilter === 'today') fromDate = today;
    if (dateFilter === 'week') fromDate.setDate(today.getDate() - 6);
    if (dateFilter === 'month') fromDate.setDate(today.getDate() - 29);
    const fromStr = toISTDateString(fromDate);
    orders = orders.filter(o => toISTDateString(o.created_at) >= fromStr);
  }

  if (roleFilter !== 'all') {
    orders = orders.filter(o => o.cashier_role === roleFilter);
  }

  return orders;
};

  const columns = [
    { name: 'Code', selector: row => row.code, sortable: true },
    { name: 'Name', selector: row => row.name, sortable: true },
    { name: 'DB Name', selector: row => row.db_name },
    {
      name: 'Status', selector: row => row.subscription_status, sortable: true,
      cell: row => editId === row.id ? (
        <select value={editStatus} onChange={e => setEditStatus(e.target.value)}>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
          <option value="blocked">Blocked</option>
        </select>
      ) : (
        <span style={{ color: row.subscription_status === 'active' ? 'var(--ok)' : 'var(--er)', fontWeight: 600 }}>
          {row.subscription_status}
        </span>
      )
    },
    {
      name: 'Expiry', selector: row => row.subscription_expiry,
      cell: row => editId === row.id ? (
        <input type="date" value={editExpiry} onChange={e => setEditExpiry(e.target.value)} />
      ) : (row.subscription_expiry ? row.subscription_expiry.slice(0, 10) : '-')
    },
    {
  name: 'Actions',
  cell: row => editId === row.id ? (
    <>
      <button onClick={saveEdit} style={{ marginRight: 6 }}>✅ Save</button>
      <button onClick={() => setEditId(null)}>✖️ Cancel</button>
    </>
  ) : (
    <>
      <button onClick={() => startEdit(row)} style={{ marginRight: 6 }}>✏️ Edit</button>
      <button onClick={() => viewOrders(row)}>📋 Orders</button>
    </>
  )
}
  ];

  return (
    <div style={{ padding: 20, maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1>🛡️ Super Admin Dashboard</h1>
        <button onClick={logout}>Logout</button>
      </div>

      {msg && <p style={{ color: 'var(--er)' }}>{msg}</p>}

      <div className="panel" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>Restaurants</h3>
          <button className="primary" onClick={() => setShowAddForm(!showAddForm)}>
            {showAddForm ? 'Cancel' : '+ Add New Restaurant'}
          </button>
        </div>

        {showAddForm && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '12px 0', padding: 12, border: '1px solid var(--bd)', borderRadius: 8 }}>
            <input placeholder="Code (e.g., d)" value={newRest.code} onChange={e => setNewRest({ ...newRest, code: e.target.value })} style={{ width: 100 }} />
            <input placeholder="Restaurant Name" value={newRest.name} onChange={e => setNewRest({ ...newRest, name: e.target.value })} style={{ flex: 1, minWidth: 150 }} />
            <input placeholder="DB Name (e.g., pos_restaurant_d)" value={newRest.db_name} onChange={e => setNewRest({ ...newRest, db_name: e.target.value })} style={{ flex: 1, minWidth: 180 }} />
            <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <input type="checkbox" checked={newRest.uses_tables} onChange={e => setNewRest({ ...newRest, uses_tables: e.target.checked })} />
              Tables
            </label>
            <input type="date" value={newRest.subscription_expiry} onChange={e => setNewRest({ ...newRest, subscription_expiry: e.target.value })} />
            <button className="primary" onClick={addRestaurant}>Add</button>
          </div>
        )}

        <DataTable
          columns={columns}
          data={restaurants}
          pagination
          highlightOnHover
          responsive
          customStyles={tableStyles}
          noDataComponent="No restaurants found."
        />
          </div>

      {ordersModal && (
        <div className="modal-overlay" onClick={() => setOrdersModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 800 }}>
            <h3>{ordersModal.restaurantName} — Recent Orders</h3>

<div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 12 }}>
  <div className="chips">
    {[
      { key: 'all', label: 'All Orders' },
      { key: 'today', label: 'Today' },
      { key: 'week', label: '7 Days' },
      { key: 'month', label: '30 Days' }
    ].map(f => (
      <button key={f.key} className={dateFilter === f.key ? 'on' : ''} onClick={() => setDateFilter(f.key)}>
        {f.label}
      </button>
    ))}
  </div>
  <div className="chips">
    {[
      { key: 'all', label: 'All' },
      { key: 'admin', label: 'Admin' },
      { key: 'cashier', label: 'Cashier' }
    ].map(f => (
      <button key={f.key} className={roleFilter === f.key ? 'on' : ''} onClick={() => setRoleFilter(f.key)}>
        {f.label}
      </button>
    ))}
  </div>
</div>

<DataTable
  columns={[
    { name: 'Invoice', selector: row => row.order_no, sortable: true },
    { name: 'Date & Time', selector: row => row.created_at, sortable: true, cell: row => formatDateTime(row.created_at) },
    { name: 'Cashier', selector: row => row.cashier_username, sortable: true, cell: row => `${row.cashier_username} (${row.cashier_role})` },
    { name: 'Type', selector: row => row.order_type, sortable: true },
    { name: 'Total', selector: row => Number(row.total), sortable: true, cell: row => `₹${Number(row.total).toFixed(2)}` },
    { name: 'Status', selector: row => row.status, sortable: true }
  ]}
  data={getFilteredOrders()}
  pagination
  paginationPerPage={10}
  highlightOnHover
  responsive
  customStyles={tableStyles}
  noDataComponent="No orders found."
/>
            <button onClick={() => { setOrdersModal(null); setDateFilter('all'); setRoleFilter('all'); }} style={{ marginTop: 10 }}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}