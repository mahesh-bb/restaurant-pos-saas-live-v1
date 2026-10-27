import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/dateUtils';
import { QRCodeSVG } from 'qrcode.react';
import { FaStar, FaRegStar } from 'react-icons/fa6';
import './Order.css';

// Table select abhi chhupavya che. Pachhi table dekhadva hoy to aa true karo.
const SHOW_TABLES = false;

const FAV = '⭐ Favorites';
const TYPE_LABEL = { 'Dine-in': 'Dine in', 'Room-service': 'Room service', 'Takeaway': 'Takeaway' };

function Logo() {
  return (
    <svg width="40" height="36" viewBox="0 2 96 88" role="img" aria-label="inprintorder logo">
      <path d="M26 18L31 12L36 18L41 12L46 18L51 12L56 18L61 12L66 18L70 14V56H26Z" fill="#F4A300" />
      <rect x="32" y="26" width="30" height="6" rx="3" fill="#4B1E4D" />
      <rect x="32" y="37" width="22" height="6" rx="3" fill="#4B1E4D" />
      <rect x="8" y="46" width="80" height="36" rx="9" fill="#FFF8EC" />
      <rect x="15" y="46" width="66" height="7" rx="3.5" fill="#4B1E4D" />
      <circle cx="23" cy="67" r="4.5" fill="#F4A300" />
    </svg>
  );
}

const MinusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
);
const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
);
export default function Order() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [msg, setMsg] = useState('');
  const [cat, setCat] = useState('All');
  const [bill, setBill] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openNotes, setOpenNotes] = useState({}); // product_id -> true

  const [orderType, setOrderType] = useState('Dine-in'); // Dine-in | Room-service | Takeaway
  const [tables, setTables] = useState([]);
  const [tableId, setTableId] = useState(null);
  const [roomNo, setRoomNo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [search, setSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestions = search
    ? products.filter(p => p.name.toLowerCase().includes(search.toLowerCase())).slice(0, 6)
    : [];
  const [activeIndex, setActiveIndex] = useState(-1);

  const UPI_ID = '9624427842@jupiteraxis'; // ⚠️ તમારો actual UPI ID અહીં નાખો
  const UPI_NAME = 'Restaurant POS'; // તમારા restaurant નું નામ

  const usesTables = SHOW_TABLES && !!user?.uses_tables; // restaurant-level setting (inprinto_pos_master.restaurants.uses_tables)
  const isAdmin = user?.role === 'admin';
  const restName = user?.restaurant_name || user?.restaurant || '';

  useEffect(() => {
        api.get('/products').then(res => setProducts(res.data.filter(p => p.is_available))).catch(() => setMsg('Products failed to load.'));
  }, []);

  useEffect(() => {
    if (orderType === 'Dine-in' && usesTables) {
      api.get('/tables').then(res => setTables(res.data)).catch(() => {});
    }
  }, [orderType, usesTables]);

  const addToCart = (p) => {
    setMsg('');
    setCart(prev => {
      const existing = prev.find(c => c.product_id === p.id);
      if (existing) return prev.map(c => c.product_id === p.id ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { product_id: p.id, name: p.name, price: Number(p.price), gst_percent: Number(p.gst_percent), qty: 1, note: '' }];
    });
  };

  const changeQty = (id, delta) => {
    setCart(prev => prev
      .map(c => c.product_id === id ? { ...c, qty: c.qty + delta } : c)
      .filter(c => c.qty > 0));
  };

  const changeNote = (id, note) => {
    setCart(prev => prev.map(c => c.product_id === id ? { ...c, note } : c));
  };

  // Table ફક્ત select થાય — lock (Occupied) ફક્ત order place થયા પછી જ થાય.
  const selectTable = async (t) => {
    if (t.status === 'Occupied') {
      const ok = window.confirm(`Table ${t.table_no} Do you want to make it free?`);
      if (ok) {
        await api.patch(`/tables/${t.id}/status`, { status: 'Free' }).catch(() => {});
        setTables(prev => prev.map(x => x.id === t.id ? { ...x, status: 'Free' } : x));
      }
      return;
    }
    setTableId(t.id);
    setMsg('');
  };

  const categories = ['All', FAV, ...new Set(products.map(p => p.category_name || 'Other'))];
  const filtered = (cat === 'All'
    ? products
    : cat === FAV
      ? products.filter(p => p.is_favorite)
      : products.filter(p => (p.category_name || 'Other') === cat)
  ).filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  const countOf = (c) => c === 'All'
    ? products.length
    : c === FAV
      ? products.filter(p => p.is_favorite).length
      : products.filter(p => (p.category_name || 'Other') === c).length;

  const qtyOf = (id) => cart.find(c => c.product_id === id)?.qty || 0;
  const itemCount = cart.reduce((a, c) => a + c.qty, 0);

  const subtotal = cart.reduce((a, c) => a + c.price * c.qty, 0);
  const tax = cart.reduce((a, c) => a + (c.price * c.qty * c.gst_percent / 100), 0);
  const discountAmt = Math.min(Number(discount) || 0, subtotal + tax);
  const total = subtotal + tax - discountAmt;

  // showBill = true  -> invoice dekhade (Save & print)
  // showBill = false -> fakt order save kare (Save)
  const placeOrder = async (showBill) => {
    try {
      const res = await api.post('/orders', {
        order_type: orderType,
        table_id: orderType === 'Dine-in' ? tableId : null,
        room_no: orderType === 'Room-service' ? roomNo.trim() : null,
        items: cart, subtotal, discount: discountAmt, tax, total, pay_method: paymentMethod
      });

      if (orderType === 'Dine-in' && tableId) {
        await api.patch(`/tables/${tableId}/status`, { status: 'Occupied' }).catch(() => {});
        setTables(prev => prev.map(x => x.id === tableId ? { ...x, status: 'Occupied' } : x));
      }

      if (showBill) {
        setBill({
          order_no: res.data.order_no,
          ts: new Date(),
          cashier: user?.username,
          items: cart,
          subtotal, tax, total, discount: discountAmt, pay: paymentMethod,
          orderType, tableNo: orderType === 'Dine-in' ? tables.find(t => t.id === tableId)?.table_no : null,
          roomNo: orderType === 'Room-service' ? roomNo : null
        });
        setMsg('');
      } else {
        setMsg('✅ Order saved successfully.: ' + res.data.order_no);
      }
      setCart([]);
      setOpenNotes({});
      setDiscount(0);
      setTableId(null);
      setRoomNo('');
      setPaymentMethod('Cash');
    } catch (e) {
      setMsg('❌ Order creation failed.: ' + (e.response?.data?.error || 'Server error'));
    }
  };

  const checkout = async (showBill) => {
    if (cart.length === 0) return;
    if (orderType === 'Dine-in' && usesTables && tables.length > 0 && !tableId) {
      setMsg('⚠️ Please select a table.');
      return;
    }
    if (orderType === 'Room-service' && !roomNo.trim()) { setMsg('⚠️ Enter room number.'); return; }
    await placeOrder(showBill);
  };

  const toggleFavorite = async (p, e) => {
    e.stopPropagation(); // card click (addToCart) ટ્રિગર ન થાય
    try {
      await api.patch(`/products/${p.id}/favorite`, { is_favorite: !p.is_favorite });
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, is_favorite: !x.is_favorite } : x));
    } catch (err) {}
  };

  const pickSuggestion = (p) => {
    setSearch(p.name);
    setCat('All');
    setShowSuggestions(false);
    setActiveIndex(-1);
  };

  const goToCart = () => {
    const el = document.getElementById('pos-cart');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const doLogout = () => {
    const code = localStorage.getItem('restaurantCode');
    logout();
    navigate(code ? `/${code}/login` : '/', { replace: true });
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', admin: true },
    { to: '/order', label: 'New order' },
    { to: '/products', label: 'Products', admin: true },
    { to: '/reports', label: 'Reports', admin: true },
    { to: '/my-orders', label: 'My orders' },
  ].filter(n => !n.admin || isAdmin);

  return (
    <div className="pos">
      {/* Header */}
      <header className="pos-head">
        <div className="pos-brand">
          <Logo />
          <span className="pos-brand-name">in<b>print</b>order</span>
          {restName && <><span className="pos-sep" /><span className="pos-rest">{restName}</span></>}
        </div>

        <nav className="pos-nav" aria-label="Screens">
          {navItems.map(n => (
            <Link key={n.to} to={n.to} className={location.pathname === n.to ? 'on' : ''}>{n.label}</Link>
          ))}
        </nav>

        <div className="pos-user">
          <div className="pos-user-txt">
            <b>{user?.username}</b>
            <small>{isAdmin ? 'Admin' : 'Staff'}</small>
          </div>
          <button type="button" className="pos-avatar" aria-label="Account menu" onClick={() => setMenuOpen(v => !v)}>
            {(user?.username || 'U').charAt(0).toUpperCase()}
          </button>
          {menuOpen && (
            <>
              <div className="pos-backdrop" onClick={() => setMenuOpen(false)} />
              <div className="pos-menu">
                <button type="button" onClick={doLogout}>Logout</button>
              </div>
            </>
          )}
        </div>
      </header>

      <div className="pos-body">
        {/* Categories */}
        <aside className="pos-box pos-cats-box">
          <div className="pos-cats-title">CATEGORIES</div>
          <div className="pos-cats">
            {categories.map(c => (
              <button key={c} type="button" className={`pos-cat${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>
                <span>{c}</span>
                <span className="pos-count">{countOf(c)}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Menu */}
        <main className="pos-menu-col">
          <div className="pos-menu-head">
            <div>
              <h1 className="pos-h1">{cat === 'All' ? 'All items' : cat}</h1>
              <div className="pos-sub">{filtered.length} items</div>
            </div>
            <div className="pos-search">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6B5470" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><line x1="16.5" y1="16.5" x2="21" y2="21" /></svg>
              <input
                type="text"
                aria-label="Search items"
                placeholder="Search item"
                value={search}
                onChange={e => { setSearch(e.target.value); setShowSuggestions(true); setActiveIndex(-1); }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                onKeyDown={e => {
                  if (!showSuggestions || suggestions.length === 0) return;
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex(prev => (prev + 1) % suggestions.length);
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex(prev => (prev - 1 + suggestions.length) % suggestions.length);
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (activeIndex >= 0 && activeIndex < suggestions.length) pickSuggestion(suggestions[activeIndex]);
                  } else if (e.key === 'Escape') {
                    setShowSuggestions(false);
                    setActiveIndex(-1);
                  }
                }}
              />
              {showSuggestions && search && suggestions.length > 0 && (
                <div className="pos-sug">
                  {suggestions.map((p, idx) => (
                    <div
                      key={p.id}
                      className={idx === activeIndex ? 'act' : ''}
                      onMouseDown={() => pickSuggestion(p)}
                      onMouseEnter={() => setActiveIndex(idx)}
                    >
                      <span>{p.name}</span>
                      <span>₹{p.price}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pos-grid">
            {filtered.map(p => {
              const q = qtyOf(p.id);
              return (
                <div key={p.id} className={`pos-card${q > 0 ? ' in' : ''}`} onClick={() => addToCart(p)}>
                  <div className="pos-card-top">
                    <button type="button" className="pos-fav" aria-label="Favorite" onClick={(e) => toggleFavorite(p, e)}>
                      {p.is_favorite ? <FaStar color="#f1c40f" /> : <FaRegStar />}
                    </button>
                    <span className="pos-cat-tag">{p.category_name || 'Other'}</span>
                  </div>
                  <div className="pos-card-main">
                    <div className="pos-name">{p.name}</div>
                    <div className="pos-price">₹{p.price}</div>
                  </div>
                  {q === 0 ? (
                    <button type="button" className="pos-add" onClick={(e) => { e.stopPropagation(); addToCart(p); }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                      Add
                    </button>
                  ) : (
                    <div className="pos-step" onClick={(e) => e.stopPropagation()}>
                      <button type="button" aria-label="Decrease quantity" onClick={() => changeQty(p.id, -1)}><MinusIcon /></button>
                      <b>{q}</b>
                      <button type="button" aria-label="Increase quantity" onClick={() => changeQty(p.id, 1)}><PlusIcon /></button>
                    </div>
                  )}
                </div>
              );
            })}
            {filtered.length === 0 && <p className="pos-empty">No products found.</p>}
          </div>
        </main>

        {/* Current order */}
        <aside className="pos-box pos-cart" id="pos-cart">
          <div className="pos-cart-head">
            <div>
              <h2 className="pos-cart-title">Current order</h2>
              <div className="pos-cart-sub">{itemCount === 0 ? 'No items' : `${itemCount} items`}</div>
            </div>
            {cart.length > 0 && (
              <button type="button" className="pos-clear" onClick={() => { setCart([]); setOpenNotes({}); setMsg(''); }}>Clear all</button>
            )}
          </div>

          <div className="pos-seg" role="group" aria-label="Order type">
            {['Dine-in', 'Room-service', 'Takeaway'].map(t => (
              <button
                key={t}
                type="button"
                className={orderType === t ? 'on' : ''}
                onClick={() => { setOrderType(t); setTableId(null); setRoomNo(''); }}
              >
                {TYPE_LABEL[t]}
              </button>
            ))}
          </div>

          {usesTables && orderType === 'Dine-in' && (
            <div>
              <div className="pos-label">TABLE</div>
              <div className="pos-seg" style={{ flexWrap: 'wrap' }}>
                {tables.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    className={tableId === t.id ? 'on' : ''}
                    style={{ opacity: t.status === 'Occupied' && tableId !== t.id ? 0.5 : 1, flex: '0 0 auto', padding: '0 14px' }}
                    onClick={() => selectTable(t)}
                  >
                    {t.table_no} {t.status === 'Occupied' ? '🔒' : ''}
                  </button>
                ))}
                {tables.length === 0 && <span className="pos-empty">No tables found.</span>}
              </div>
            </div>
          )}

          {orderType === 'Room-service' && (
            <div>
              <div className="pos-label">ROOM NUMBER</div>
              <input type="text" placeholder="Room Number" value={roomNo} onChange={e => setRoomNo(e.target.value)} />
            </div>
          )}

                    <div className="pos-lines">
            {cart.length === 0 && <div className="pos-empty">Cart is empty</div>}
            {cart.map(c => (
              <div key={c.product_id} className="pos-line">
                <div className="pos-line-top">
                  <div className="pos-line-name">
                    <b>{c.name}</b>
                    <small>₹{c.price} each · GST {c.gst_percent}%</small>
                  </div>
                  <div className="pos-step sm">
                    <button type="button" aria-label="Decrease quantity" onClick={() => changeQty(c.product_id, -1)}><MinusIcon /></button>
                    <b>{c.qty}</b>
                    <button type="button" aria-label="Increase quantity" onClick={() => changeQty(c.product_id, 1)}><PlusIcon /></button>
                  </div>
                  <div className="pos-line-total">₹{(c.price * c.qty).toFixed(2)}</div>
                </div>
                {(openNotes[c.product_id] || c.note) ? (
                  <input
                    className="pos-note"
                    type="text"
                    placeholder="📝 Note (e.g. Less spicy, No onion)"
                    value={c.note}
                    onChange={e => changeNote(c.product_id, e.target.value)}
                  />
                ) : (
                  <button type="button" className="pos-notebtn" onClick={() => setOpenNotes(prev => ({ ...prev, [c.product_id]: true }))}>+ Add note</button>
                )}
              </div>
            ))}
          </div>

          <div>
            <div className="pos-label">PAYMENT</div>
            <div className="pos-seg" role="group" aria-label="Payment method">
              {['Cash', 'UPI', 'Card'].map(m => (
                <button key={m} type="button" className={paymentMethod === m ? 'on' : ''} onClick={() => setPaymentMethod(m)}>{m}</button>
              ))}
            </div>
          </div>

          <div className="pos-totals">
            <div className="pos-row"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
            <div className="pos-row"><span>GST</span><span>₹{tax.toFixed(2)}</span></div>
            <div className="pos-row">
              <span>Discount (₹)</span>
              <input type="number" min="0" aria-label="Discount" value={discount} onChange={e => setDiscount(e.target.value)} />
            </div>
            <div className="pos-row grand"><span>Total</span><span>₹{total.toFixed(2)}</span></div>
          </div>

          {msg && <div className={`pos-msg${msg.startsWith('✅') ? ' ok' : ''}`} aria-live="polite">{msg}</div>}

          <div className="pos-actions">
            <button type="button" className="pos-btn line" onClick={() => checkout(false)} disabled={cart.length === 0}>Save</button>
            <button type="button" className="pos-btn amber" onClick={() => checkout(true)} disabled={cart.length === 0}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><rect x="7" y="14" width="10" height="7" /></svg>
              Save & print
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile: cart bar */}
      {cart.length > 0 && (
        <div className="pos-mbar">
          <span>{itemCount} items · ₹{total.toFixed(2)}</span>
          <button type="button" onClick={goToCart}>View cart</button>
        </div>
      )}

      {bill && (
        <div className="modal-overlay" onClick={() => setBill(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div id="bill">
              <div className="center">
                <b>🍽️ InPrintOrder Restaurant</b><br />
                Ahmedabad, Gujarat
              </div>
              <hr />
              <div>{bill.order_no} · {formatDateTime(bill.ts)}</div>
              <div>Cashier: {bill.cashier} · {bill.orderType}{bill.tableNo ? ` (Table ${bill.tableNo})` : ''}{bill.roomNo ? ` (Room ${bill.roomNo})` : ''}</div>
              <hr />
              {bill.items.map((i, idx) => (
                <div className="line" key={idx}>
                  <span>{i.name} × {i.qty}{i.note ? ` (${i.note})` : ''}</span>
                  <span>₹{(i.price * i.qty).toFixed(2)}</span>
                </div>
              ))}
              <hr />
              <div className="line"><span>Subtotal</span><span>₹{bill.subtotal.toFixed(2)}</span></div>
              <div className="line"><span>Discount</span><span>−₹{bill.discount.toFixed(2)}</span></div>
              <div className="line"><span>GST</span><span>₹{bill.tax.toFixed(2)}</span></div>
              <div className="line grand"><span>TOTAL</span><span>₹{bill.total.toFixed(2)}</span></div>
              <hr />
              <div className="center">
                Paid by {bill.pay}<br />
                Thank You! Please visit us again. 🙏
              </div>
            </div>
            <hr />
            {bill.pay === 'UPI' && (
              <div className="center" style={{ margin: '10px 0' }}>
                <QRCodeSVG
                  value={`upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&am=${bill.total.toFixed(2)}&cu=INR&tn=Order ${bill.order_no}`}
                  size={150}
                />
                <p style={{ fontSize: 12, color: 'var(--mu)', marginTop: 6 }}>Scan and ₹{bill.total.toFixed(2)} pay</p>
              </div>
            )}
            <div className="center">
              Paid by {bill.pay}<br />
              Thank You! Please visit us again. 🙏
            </div>
          </div>
        </div>
      )}
    </div>
  );
}