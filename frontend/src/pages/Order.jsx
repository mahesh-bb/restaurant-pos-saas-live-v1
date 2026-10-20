import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { formatDateTime } from '../utils/dateUtils';
import { QRCodeSVG } from 'qrcode.react';
import { FaStar, FaRegStar } from 'react-icons/fa6';


export default function Order() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [msg, setMsg] = useState('');
  const [cat, setCat] = useState('All');
  const [bill, setBill] = useState(null);
  const [discount, setDiscount] = useState(0);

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

  const IMG_BASE = import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '');

  const usesTables = !!user?.uses_tables; // restaurant-level setting (inprinto_pos_master.restaurants.uses_tables)

  useEffect(() => {
    api.get('/products').then(res => setProducts(res.data)).catch(() => setMsg('Products લોડ ન થયા'));
  }, []);

  useEffect(() => {
    if (orderType === 'Dine-in' && usesTables) {
      api.get('/tables').then(res => setTables(res.data)).catch(() => {});
    }
  }, [orderType, usesTables]);

  const addToCart = (p) => {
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
  // Occupied table પર click કરો તો free કરવાનો option મળે (customer ગયા પછી).
  const selectTable = async (t) => {
    if (t.status === 'Occupied') {
      const ok = window.confirm(`Table ${t.table_no} ને Free કરવું છે?`);
      if (ok) {
        await api.patch(`/tables/${t.id}/status`, { status: 'Free' }).catch(() => {});
        setTables(prev => prev.map(x => x.id === t.id ? { ...x, status: 'Free' } : x));
      }
      return;
    }
    setTableId(t.id);
    setMsg('');
  };

const categories = ['All', '⭐ Favorites', ...new Set(products.map(p => p.category_name || 'Other'))];
const filtered = (cat === 'All'
  ? products
  : cat === '⭐ Favorites'
    ? products.filter(p => p.is_favorite)
    : products.filter(p => (p.category_name || 'Other') === cat)
).filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  const subtotal = cart.reduce((a, c) => a + c.price * c.qty, 0);
  const tax = cart.reduce((a, c) => a + (c.price * c.qty * c.gst_percent / 100), 0);
  const discountAmt = Math.min(Number(discount) || 0, subtotal + tax);
  const total = subtotal + tax - discountAmt;

const placeOrder = async () => {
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
    setCart([]);
    setDiscount(0);
    setTableId(null);
    setRoomNo('');
    setPaymentMethod('Cash');
  } catch (e) {
    setMsg('❌ Order ન બન્યો: ' + (e.response?.data?.error || 'Server error'));
  }
};
const checkout = async () => {
  if (cart.length === 0) return;
  if (orderType === 'Dine-in' && usesTables && tables.length > 0 && !tableId) {
    setMsg('⚠️ Table select કરો');
    return;
  }
  if (orderType === 'Room-service' && !roomNo.trim()) { setMsg('⚠️ Room number લખો'); return; }

  await placeOrder();
};
  const toggleFavorite = async (p, e) => {
  e.stopPropagation(); // card click (addToCart) ટ્રિગર ન થાય
  try {
    await api.patch(`/products/${p.id}/favorite`, { is_favorite: !p.is_favorite });
    setProducts(prev => prev.map(x => x.id === p.id ? { ...x, is_favorite: !x.is_favorite } : x));
  } catch (e) {}
};

  return (
    <Layout title="🧾 New Order">
      {msg && <p style={{ color: 'var(--er)' }}>{msg}</p>}

      <div className="chips" style={{ marginBottom: 12 }}>
        {['Dine-in', 'Room-service', 'Takeaway'].map(t => (
          <button key={t} className={orderType === t ? 'on' : ''} onClick={() => { setOrderType(t); setTableId(null); setRoomNo(''); }}>{t}</button>
        ))}
      </div>

      {orderType === 'Dine-in' && usesTables && (
        <div className="panel" style={{ marginBottom: 12 }}>
          <h3>Table પસંદ કરો</h3>
          <div className="chips">
            {tables.map(t => (
              <button
                key={t.id}
                className={tableId === t.id ? 'on' : ''}
                style={{ opacity: t.status === 'Occupied' && tableId !== t.id ? 0.5 : 1 }}
                onClick={() => selectTable(t)}
              >
                {t.table_no} {t.status === 'Occupied' ? '🔒' : ''}
              </button>
            ))}
            {tables.length === 0 && <p style={{ color: 'var(--mu)' }}>કોઈ table નથી</p>}
          </div>
        </div>
      )}

      {orderType === 'Room-service' && (
        <div className="panel" style={{ marginBottom: 12 }}>
          <h3>Room Number</h3>
          <input
            type="text"
            placeholder="દા.ત. 101"
            value={roomNo}
            onChange={e => setRoomNo(e.target.value)}
            style={{ width: 150 }}
          />
        </div>
      )}

      <div className="order-grid">
        <div className="panel">
  <h3>Menu</h3>
<div style={{ position: 'relative', marginBottom: 10 }}>
  <input
    type="text"
    placeholder="🔍 Menu item search કરો..."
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
        if (activeIndex >= 0 && activeIndex < suggestions.length) {
          const p = suggestions[activeIndex];
          setSearch(p.name);
          setCat('All');
          setShowSuggestions(false);
          setActiveIndex(-1);
        }
      } else if (e.key === 'Escape') {
        setShowSuggestions(false);
        setActiveIndex(-1);
      }
    }}
    style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid #ddd' }}
  />

  {showSuggestions && search && suggestions.length > 0 && (
    <div style={{
      position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20,
      background: '#fff', border: '1px solid #ddd', borderRadius: 6,
      marginTop: 4, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', maxHeight: 220, overflowY: 'auto'
    }}>
      {suggestions.map((p, idx) => (
        <div
          key={p.id}
          onMouseDown={() => { setSearch(p.name); setCat('All'); setShowSuggestions(false); setActiveIndex(-1); }}
          onMouseEnter={() => setActiveIndex(idx)}
          style={{
            padding: '8px 12px', cursor: 'pointer', display: 'flex',
            justifyContent: 'space-between', borderBottom: '1px solid #f0f0f0',
            background: idx === activeIndex ? '#f5e6e4' : '#fff'
          }}
        >
          <span>{p.image || '🍽️'} {p.name}</span>
          <span style={{ color: 'var(--mu)' }}>₹{p.price}</span>
        </div>
      ))}
    </div>
  )}
</div>
  <div className="chips">
    {categories.map(c => (
      <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>
    ))}
  </div>
  <div className="prods">
    {filtered.map(p => (
      <button key={p.id} className="prod-card" onClick={() => addToCart(p)} style={{ position: 'relative' }}>
       <span onClick={(e) => toggleFavorite(p, e)} style={{ position: 'absolute', top: 4, right: 4, fontSize: 16, cursor: 'pointer' }}>
          {p.is_favorite ? <FaStar color="#f1c40f" /> : <FaRegStar />}
      </span>
        {p.image && p.image.startsWith('/uploads')
  ? <img src={`${IMG_BASE}${p.image}`} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6 }} />
  : <span className="emoji">{p.image || '🍽️'}</span>}
        <span className="name">{p.name}</span>
        <span className="price">₹{p.price}</span>
      </button>
    ))}
    {filtered.length === 0 && <p style={{ color: 'var(--mu)' }}>કોઈ product નથી</p>}
  </div>
</div>

        <div className="panel">
          <h3>Cart</h3>
          {cart.length === 0 && <div className="empty-cart">Cart ખાલી છે</div>}
          {cart.map(c => (
            <div key={c.product_id} className="cart-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div>{c.name}</div>
                  <small style={{ color: 'var(--mu)' }}>₹{c.price} each · GST {c.gst_percent}%</small>
                </div>
                <div className="qty-ctrl">
                  <button onClick={() => changeQty(c.product_id, -1)}>−</button>
                  <b>{c.qty}</b>
                  <button onClick={() => changeQty(c.product_id, 1)}>+</button>
                </div>
              </div>
              <input
                type="text"
                placeholder="📝 Note (દા.ત. Less spicy, No onion)"
                value={c.note}
                onChange={e => changeNote(c.product_id, e.target.value)}
                style={{ width: '100%', fontSize: 13, padding: '4px 8px' }}
              />
            </div>
          ))}

                    <div style={{ marginTop: 12 }}>
            
            <div className="tot-row">
              <span>Discount (₹)</span>
              <input type="number" min="0" value={discount} onChange={e => setDiscount(e.target.value)} style={{ width: 90, textAlign: 'right' }} />
            </div>
            <div className="tot-row"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
            <div className="tot-row"><span>GST</span><span>₹{tax.toFixed(2)}</span></div>
            <div className="tot-row"><span>Discount</span><span>−₹{discountAmt.toFixed(2)}</span></div>
            <div className="tot-row">
              <span>Payment Method</span>
            </div>
            <div className="chips" style={{ marginBottom: 10 }}>
              {['Cash', 'UPI', 'Card'].map(m => (
                <button
                  key={m}
                  type="button"
                  className={paymentMethod === m ? 'on' : ''}
                  onClick={() => setPaymentMethod(m)}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="tot-row grand"><span>Total</span><span>₹{total.toFixed(2)}</span></div>
          </div>
          <button className="primary" style={{ width: '100%', marginTop: 12 }} onClick={checkout} disabled={cart.length === 0}>
            Pay & Generate Invoice
          </button>
        </div>
      </div>

      {bill && (
        <div className="modal-overlay" onClick={() => setBill(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div id="bill">
              <div className="center">
                <b>🍽️ Demo Restaurant</b><br />
                Jetpur, Gujarat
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
                આભાર! ફરી પધારજો 🙏
              </div>
            </div>
           <hr />
{bill.pay === 'UPI' && (
  <div className="center" style={{ margin: '10px 0' }}>
    <QRCodeSVG
      value={`upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&am=${bill.total.toFixed(2)}&cu=INR&tn=Order ${bill.order_no}`}
      size={150}
    />
    <p style={{ fontSize: 12, color: 'var(--mu)', marginTop: 6 }}>Scan કરીને ₹{bill.total.toFixed(2)} pay કરો</p>
  </div>
)}
<div className="center">
  Paid by {bill.pay}<br />
  આભાર! ફરી પધારજો 🙏
</div>
          </div>
        </div>
      )}
    </Layout>
  );
}