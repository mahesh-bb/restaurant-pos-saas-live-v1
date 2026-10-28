import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import DataTable from 'react-data-table-component';
import { FaPen, FaClipboardList, FaPlus, FaXmark, FaCheck, FaMagnifyingGlass, FaCopy, FaRightFromBracket, FaTriangleExclamation } from 'react-icons/fa6';
import { tableStyles } from '../dataTableStyles';
import { formatDateTime, toISTDateString } from '../utils/dateUtils';
import './SuperAdminDashboard.css';

const API_BASE = import.meta.env.VITE_API_URL;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const QUICK = [
  { label: '1 month', m: 1 },
  { label: '3 months', m: 3 },
  { label: '6 months', m: 6 },
  { label: '1 year', m: 12 },
];

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addMonths = (m) => {
  const d = new Date();
  const day = d.getDate();
  d.setMonth(d.getMonth() + m);
  if (d.getDate() !== day) d.setDate(0);
  return ymd(d);
};
const dateOnly = (v) => (v ? String(v).slice(0, 10) : '');
const fmtDate = (v) => {
  const s = dateOnly(v);
  if (!s) return '-';
  const [y, m, d] = s.split('-').map(Number);
  return d + ' ' + MONTHS[m - 1] + ' ' + y;
};
const daysLeft = (v) => {
  const s = dateOnly(v);
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  const end = new Date(y, m - 1, d);
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return Math.round((end - t) / 86400000);
};
const leftText = (n) => {
  if (n === null) return '';
  if (n < 0) return 'Expired ' + (-n) + (n === -1 ? ' day ago' : ' days ago');
  if (n === 0) return 'Expires today';
  if (n === 1) return '1 day left';
  return n + ' days left';
};

const cleanPhone = (v) => {
  let d = String(v || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  return d;
};
const ownerError = (f, required) => {
  const email = String(f.owner_email || '').trim();
  const phone = cleanPhone(f.owner_phone);
  if (required && !email) return 'Enter the owner email.';
  if (required && !phone) return 'Enter the owner phone number.';
  if (email && !EMAIL_RE.test(email)) return 'Enter a valid owner email.';
  if (phone && !/^[6-9]\d{9}$/.test(phone)) return 'Enter a valid 10 digit mobile number.';
  return '';
};

const BLANK = {
  code: '', name: '', db_name: '', uses_tables: true,
  owner_name: '', owner_email: '', owner_phone: '', subscription_expiry: '',
};

export default function SuperAdminDashboard() {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState([]);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [query, setQuery] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [f, setF] = useState({ ...BLANK, subscription_expiry: addMonths(1) });
  const [formErr, setFormErr] = useState('');
  const [busy, setBusy] = useState(false);

  const [edit, setEdit] = useState(null); // { id, name, subscription_status, subscription_expiry, owner_* }
  const [editErr, setEditErr] = useState('');
  const [created, setCreated] = useState(null); // { name, code, username, password }

  const [ordersModal, setOrdersModal] = useState(null);
  const [dateFilter, setDateFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');

  const token = localStorage.getItem('superAdminToken');
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  const ok = (text) => setMsg({ type: 'ok', text });
  const err = (text) => setMsg({ type: 'err', text });

  const load = () => {
    axios.get(`${API_BASE}/super-admin/restaurants`, authHeader)
      .then((res) => setRestaurants(res.data))
      .catch(() => { localStorage.removeItem('superAdminToken'); navigate('/super-admin/login'); });
  };

  useEffect(() => {
    if (!token) { navigate('/super-admin/login'); return; }
    load();
  }, []);

  useEffect(() => {
    if (!msg.text) return undefined;
    const t = setTimeout(() => setMsg({ type: '', text: '' }), msg.type === 'err' ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [msg]);

  useEffect(() => {
    if (!edit && !created) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') { setEdit(null); setCreated(null); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [edit, created]);

  const logout = () => {
    localStorage.removeItem('superAdminToken');
    navigate('/super-admin/login');
  };

  // ---------- Add ----------
  const setField = (k, v) => { setF((x) => ({ ...x, [k]: v })); setFormErr(''); };

  const toggleForm = () => {
    if (!showAddForm) setF({ ...BLANK, subscription_expiry: addMonths(1) });
    setShowAddForm(!showAddForm);
    setFormErr('');
  };

  const addRestaurant = async () => {
    const code = f.code.trim().toLowerCase();
    if (!/^[a-z0-9_]{1,20}$/.test(code)) { setFormErr('Code: use only letters, numbers and _ (example: d).'); return; }
    if (f.name.trim().length < 2) { setFormErr('Enter the restaurant name.'); return; }
    if (f.db_name.trim() && !/^[A-Za-z0-9_]+$/.test(f.db_name.trim())) { setFormErr('Database name: use only letters, numbers and _.'); return; }
    const oe = ownerError(f, true);
    if (oe) { setFormErr(oe); return; }

    setBusy(true);
    try {
      const res = await axios.post(`${API_BASE}/super-admin/restaurants`, {
        code,
        name: f.name.trim(),
        db_name: f.db_name.trim(),
        uses_tables: f.uses_tables,
        owner_name: f.owner_name.trim(),
        owner_email: f.owner_email.trim(),
        owner_phone: cleanPhone(f.owner_phone),
        subscription_expiry: f.subscription_expiry || '',
      }, authHeader);
      setCreated({ name: f.name.trim(), code, username: res.data.admin_username, password: res.data.admin_password });
      setShowAddForm(false);
      setF({ ...BLANK, subscription_expiry: addMonths(1) });
      load();
    } catch (e) {
      setFormErr(e.response?.data?.error || 'Failed to add.');
    } finally {
      setBusy(false);
    }
  };

  const copyLogin = async () => {
    if (!created) return;
    const text = 'Login: ' + window.location.origin + '/' + created.code + '/login\nUsername: ' + created.username + '\nPassword: ' + created.password;
    try { await navigator.clipboard.writeText(text); ok('Login details copied.'); } catch (e) { err('Could not copy. Select the text and copy it.'); }
  };

  // ---------- Edit ----------
  const startEdit = (r) => {
    setEdit({
      id: r.id,
      name: r.name,
      subscription_status: r.subscription_status || 'active',
      subscription_expiry: dateOnly(r.subscription_expiry),
      owner_name: r.owner_name || '',
      owner_email: r.owner_email || '',
      owner_phone: r.owner_phone || '',
    });
    setEditErr('');
  };
  const setEd = (k, v) => { setEdit((x) => ({ ...x, [k]: v })); setEditErr(''); };

  const saveEdit = async () => {
    const oe = ownerError(edit, false);
    if (oe) { setEditErr(oe); return; }
    setBusy(true);
    try {
      await axios.put(`${API_BASE}/super-admin/restaurants/${edit.id}/subscription`, {
        subscription_status: edit.subscription_status,
        subscription_expiry: edit.subscription_expiry || null,
        owner_name: edit.owner_name.trim(),
        owner_email: edit.owner_email.trim(),
        owner_phone: cleanPhone(edit.owner_phone),
      }, authHeader);
      ok(edit.name + ' updated.');
      setEdit(null);
      load();
    } catch (e) {
      setEditErr(e.response?.data?.error || 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  // ---------- Orders ----------
  const viewOrders = async (r) => {
    try {
      const res = await axios.get(`${API_BASE}/super-admin/restaurants/${r.id}/orders`, authHeader);
      setOrdersModal({ restaurantName: r.name, orders: res.data });
    } catch (e) {
      err('Failed to load orders.');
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
      orders = orders.filter((o) => toISTDateString(o.created_at) >= fromStr);
    }
    if (roleFilter !== 'all') orders = orders.filter((o) => o.cashier_role === roleFilter);
    return orders;
  };

  // ---------- View data ----------
  const q = query.trim().toLowerCase();
  const list = q
    ? restaurants.filter((r) => [r.code, r.name, r.db_name, r.owner_name, r.owner_email, r.owner_phone]
        .some((v) => String(v || '').toLowerCase().includes(q)))
    : restaurants;
  const activeCount = restaurants.filter((r) => r.subscription_status === 'active').length;

  const statusChip = (s) => {
    const st = s || 'active';
    return <span className={'sa-chipst ' + (st === 'active' ? 'ok' : 'bad')}><i />{st.charAt(0).toUpperCase() + st.slice(1)}</span>;
  };

  const chipsRow = (value, onPick) => (
    <div className="sa-quick">
      {QUICK.map((x) => {
        const v = addMonths(x.m);
        return (
          <button type="button" key={x.m} className={'sa-chip' + (value === v ? ' on' : '')} onClick={() => onPick(v)}>{x.label}</button>
        );
      })}
    </div>
  );

  return (
    <div className="sa">
      <header className="sa-top">
        <div className="sa-top-in">
          <div className="sa-brand">
            <svg width="40" height="36" viewBox="0 2 96 88" role="img" aria-label="inprintorder logo">
              <path d="M26 18L31 12L36 18L41 12L46 18L51 12L56 18L61 12L66 18L70 14V56H26Z" fill="#F4A300" />
              <rect x="32" y="26" width="30" height="6" rx="3" fill="#4B1E4D" />
              <rect x="32" y="37" width="22" height="6" rx="3" fill="#4B1E4D" />
              <rect x="8" y="46" width="80" height="36" rx="9" fill="#4B1E4D" />
              <circle cx="23" cy="67" r="4.5" fill="#F4A300" />
              <rect x="58" y="63" width="22" height="8" rx="4" fill="#7E4A82" />
            </svg>
            <div>
              <div className="sa-word">in<b>print</b>order</div>
              <div className="sa-role">Super Admin</div>
            </div>
          </div>
          <button type="button" className="sa-btn line sm" onClick={logout}><FaRightFromBracket /> Logout</button>
        </div>
      </header>

      <main className="sa-main">
        <div className="sa-head">
          <div>
            <h1 className="sa-h1">Restaurants</h1>
            <div className="sa-sub">{restaurants.length} restaurants. {activeCount} active.</div>
          </div>
          <button type="button" className="sa-btn amber" onClick={toggleForm}>
            {showAddForm ? <><FaXmark /> Close form</> : <><FaPlus /> Add restaurant</>}
          </button>
        </div>

        {showAddForm && (
          <section className="sa-card sa-form" aria-label="Add restaurant">
            <div className="sa-formtitle">Add new restaurant</div>
            <div className="sa-cols">
              <fieldset className="sa-set">
                <legend>RESTAURANT</legend>
                <div className="sa-codename">
                  <label><span className="sa-lbl">Code</span>
                    <input className="sa-inp" placeholder="e.g. d" value={f.code} onChange={(e) => setField('code', e.target.value)} />
                  </label>
                  <label><span className="sa-lbl">Restaurant name</span>
                    <input className="sa-inp" placeholder="e.g. Sunrise Cafe" value={f.name} onChange={(e) => setField('name', e.target.value)} />
                  </label>
                </div>
                <label>
                  <span className="sa-lbl">Database name <span className="sa-opt">(optional)</span></span>
                  <input className="sa-inp" placeholder="pos_restaurant_d" value={f.db_name} onChange={(e) => setField('db_name', e.target.value)} />
                  <div className="sa-hint">Leave empty and it is created automatically.</div>
                </label>
                <div className="sa-switchrow">
                  <div>
                    <div className="sa-switchtitle">Uses dining tables</div>
                    <div className="sa-hint">Turn on for dine-in restaurants.</div>
                  </div>
                  <button type="button" role="switch" aria-checked={f.uses_tables} aria-label="Uses dining tables"
                    className={'sa-sw' + (f.uses_tables ? ' on' : '')} onClick={() => setField('uses_tables', !f.uses_tables)}>
                    <span className="sa-knob" />
                  </button>
                </div>
              </fieldset>

              <fieldset className="sa-set">
                <legend>OWNER CONTACT</legend>
                <label><span className="sa-lbl">Owner name <span className="sa-opt">(optional)</span></span>
                  <input className="sa-inp" placeholder="Full name" autoComplete="off" value={f.owner_name} onChange={(e) => setField('owner_name', e.target.value)} />
                </label>
                <label><span className="sa-lbl">Owner email</span>
                  <input type="email" className="sa-inp" placeholder="owner@example.com" autoComplete="off" value={f.owner_email} onChange={(e) => setField('owner_email', e.target.value)} />
                </label>
                <label>
                  <span className="sa-lbl">Owner phone</span>
                  <div className="sa-phone">
                    <span className="sa-cc">+91</span>
                    <input type="tel" inputMode="numeric" maxLength={10} className="sa-inp" placeholder="10 digit mobile number" autoComplete="off"
                      value={f.owner_phone} onChange={(e) => setField('owner_phone', e.target.value.replace(/\D/g, '').slice(0, 10))} />
                  </div>
                </label>
              </fieldset>

              <fieldset className="sa-set">
                <legend>SUBSCRIPTION</legend>
                <label>
                  <span className="sa-lbl">Valid till</span>
                  <input type="date" className="sa-inp" value={f.subscription_expiry} onChange={(e) => setField('subscription_expiry', e.target.value)} />
                  <div className="sa-hint">After this date the restaurant can no longer log in. You can extend it later with Edit.</div>
                </label>
                <div>
                  <span className="sa-lbl">Quick pick</span>
                  {chipsRow(f.subscription_expiry, (v) => setField('subscription_expiry', v))}
                </div>
              </fieldset>
            </div>

            <div className="sa-formerr" aria-live="polite">{formErr}</div>
            <div className="sa-actions">
              <button type="button" className="sa-btn plum wide" onClick={addRestaurant} disabled={busy}>{busy ? 'Please wait...' : 'Add restaurant'}</button>
              <button type="button" className="sa-btn line" onClick={toggleForm}>Cancel</button>
            </div>
          </section>
        )}

        <section className="sa-card sa-list" aria-label="Restaurant list">
          <div className="sa-listbar">
            <label className="sa-search">
              <FaMagnifyingGlass />
              <input type="text" aria-label="Search restaurants" placeholder="Search name, code, owner" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
          </div>
          <div className="sa-scroll">
            <div className="sa-row head">
              <span>CODE</span><span>RESTAURANT</span><span>OWNER</span><span>STATUS</span><span>VALID TILL</span><span></span>
            </div>
            {list.length === 0 && <div className="sa-empty">No restaurants found.</div>}
            {list.map((r) => {
              const n = daysLeft(r.subscription_expiry);
              const soon = n !== null && n <= 7;
              return (
                <div className="sa-row" key={r.id}>
                  <span><span className="sa-code">{r.code}</span></span>
                  <span>
                    <span className="sa-name">{r.name}</span>
                    <span className="sa-small">{r.db_name}</span>
                  </span>
                  <span>
                    {r.owner_name || r.owner_email || r.owner_phone ? (
                      <>
                        {r.owner_name && <span className="sa-owner">{r.owner_name}</span>}
                        {r.owner_email && <span className="sa-mail">{r.owner_email}</span>}
                        {r.owner_phone && <span className="sa-small">+91 {r.owner_phone}</span>}
                      </>
                    ) : <span className="sa-small">Not added</span>}
                  </span>
                  <span>{statusChip(r.subscription_status)}</span>
                  <span>
                    <span className="sa-owner">{fmtDate(r.subscription_expiry)}</span>
                    {n !== null && <span className={soon ? 'sa-soon' : 'sa-left'}>{leftText(n)}</span>}
                  </span>
                  <span className="sa-acts">
                    <button type="button" className="sa-btn line sm" onClick={() => startEdit(r)}><FaPen /> Edit</button>
                    <button type="button" className="sa-btn line sm" onClick={() => viewOrders(r)}><FaClipboardList /> Orders</button>
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Edit popup */}
      {edit && (
        <div className="sa-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setEdit(null); }}>
          <div className="sa-dialog" role="dialog" aria-modal="true" aria-labelledby="sa-edit-t">
            <div className="sa-dialog-title" id="sa-edit-t">Edit {edit.name}</div>

            <div className="sa-two">
              <label><span className="sa-lbl">Status</span>
                <select className="sa-inp" value={edit.subscription_status} onChange={(e) => setEd('subscription_status', e.target.value)}>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="blocked">Blocked</option>
                </select>
              </label>
              <label><span className="sa-lbl">Valid till</span>
                <input type="date" className="sa-inp" value={edit.subscription_expiry} onChange={(e) => setEd('subscription_expiry', e.target.value)} />
              </label>
            </div>
            <div>
              <span className="sa-lbl">Extend from today</span>
              {chipsRow(edit.subscription_expiry, (v) => setEd('subscription_expiry', v))}
            </div>

            <label><span className="sa-lbl">Owner name</span>
              <input className="sa-inp" value={edit.owner_name} onChange={(e) => setEd('owner_name', e.target.value)} />
            </label>
            <label><span className="sa-lbl">Owner email</span>
              <input type="email" className="sa-inp" value={edit.owner_email} onChange={(e) => setEd('owner_email', e.target.value)} />
            </label>
            <label>
              <span className="sa-lbl">Owner phone</span>
              <div className="sa-phone">
                <span className="sa-cc">+91</span>
                <input type="tel" inputMode="numeric" maxLength={10} className="sa-inp" value={edit.owner_phone}
                  onChange={(e) => setEd('owner_phone', e.target.value.replace(/\D/g, '').slice(0, 10))} />
              </div>
            </label>

            <div className="sa-formerr" aria-live="polite">{editErr}</div>
            <div className="sa-actions">
              <button type="button" className="sa-btn line" onClick={() => setEdit(null)}>Cancel</button>
              <button type="button" className="sa-btn plum grow" onClick={saveEdit} disabled={busy}>{busy ? 'Please wait...' : 'Save changes'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Created popup */}
      {created && (
        <div className="sa-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setCreated(null); }}>
          <div className="sa-dialog" role="dialog" aria-modal="true" aria-labelledby="sa-created-t">
            <div className="sa-dialog-title" id="sa-created-t">Restaurant created</div>
            <p className="sa-dialog-text"><b>{created.name}</b> is ready. Share these login details with the owner.</p>
            <div className="sa-creds">
              <div><span>Login page</span><b>{window.location.origin + '/' + created.code + '/login'}</b></div>
              <div><span>Username</span><b>{created.username}</b></div>
              <div><span>Password</span><b>{created.password}</b></div>
            </div>
            <div className="sa-actions">
              <button type="button" className="sa-btn line" onClick={copyLogin}><FaCopy /> Copy</button>
              <button type="button" className="sa-btn plum grow" onClick={() => setCreated(null)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Orders modal (existing look) */}
      {ordersModal && (
        <div className="modal-overlay" onClick={() => setOrdersModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 800 }}>
            <h3>{ordersModal.restaurantName} - Recent Orders</h3>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 12 }}>
              <div className="chips">
                {[
                  { key: 'all', label: 'All Orders' },
                  { key: 'today', label: 'Today' },
                  { key: 'week', label: '7 Days' },
                  { key: 'month', label: '30 Days' },
                ].map((x) => (
                  <button key={x.key} className={dateFilter === x.key ? 'on' : ''} onClick={() => setDateFilter(x.key)}>{x.label}</button>
                ))}
              </div>
              <div className="chips">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'admin', label: 'Admin' },
                  { key: 'cashier', label: 'Cashier' },
                ].map((x) => (
                  <button key={x.key} className={roleFilter === x.key ? 'on' : ''} onClick={() => setRoleFilter(x.key)}>{x.label}</button>
                ))}
              </div>
            </div>

            <DataTable
              columns={[
                { name: 'Invoice', selector: (row) => row.order_no, sortable: true },
                { name: 'Date & Time', selector: (row) => row.created_at, sortable: true, cell: (row) => formatDateTime(row.created_at) },
                { name: 'Cashier', selector: (row) => row.cashier_username, sortable: true, cell: (row) => `${row.cashier_username} (${row.cashier_role})` },
                { name: 'Type', selector: (row) => row.order_type, sortable: true },
                { name: 'Total', selector: (row) => Number(row.total), sortable: true, cell: (row) => '\u20B9' + Number(row.total).toFixed(2) },
                { name: 'Status', selector: (row) => row.status, sortable: true },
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

      {/* Toast */}
      {msg.text && (
        <div className={'sa-toast ' + msg.type} role="status" aria-live="polite">
          <span className="sa-toast-i">{msg.type === 'err' ? <FaTriangleExclamation /> : <FaCheck />}</span>
          <span>{msg.text}</span>
          <button type="button" className="sa-toast-x" onClick={() => setMsg({ type: '', text: '' })} aria-label="Dismiss"><FaXmark /></button>
        </div>
      )}
    </div>
  );
}