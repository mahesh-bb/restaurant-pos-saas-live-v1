import api from '../api/axios';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ComingSoonPopup from '../components/ComingSoonPopup';
import './Home.css';

const Svg = ({ size = 24, sw = 2, fill = 'none', stroke = 'currentColor', children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={sw}
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

const Check = ({ size = 20 }) => (
  <span className="hm-check"><Svg size={size} sw={3}><polyline points="4,12 10,18 20,6" /></Svg></span>
);

function Logo({ footer }) {
  const c = footer
    ? { top: '#FFF8EC', body: '#F4A300', bar: '#4B1E4D', dot: '#4B1E4D' }
    : { top: '#F4A300', body: '#4B1E4D', bar: '#2A1230', dot: '#F4A300' };
  return (
    <svg width="46" height="42" viewBox="0 2 96 88" role="img" aria-label="inprintorder logo">
      <path d="M26 18L31 12L36 18L41 12L46 18L51 12L56 18L61 12L66 18L70 14V56H26Z" fill={c.top} />
      <rect x="32" y="26" width="30" height="6" rx="3" fill="#4B1E4D" />
      <rect x="32" y="37" width="22" height="6" rx="3" fill="#4B1E4D" />
      <rect x="8" y="46" width="80" height="36" rx="9" fill={c.body} />
      <rect x="15" y="46" width="66" height="7" rx="3.5" fill={c.bar} />
      <circle cx="23" cy="67" r="4.5" fill={c.dot} />
    </svg>
  );
}

const heroTicks = ['Thermal receipt printing', 'Works in your browser', 'Phone, tablet or PC'];
const strip = ['Fast counter billing', 'Table-wise orders', 'Menu and stock control', 'Daily sales reports'];

const solutions = [
  { title: 'Restaurant', text: 'Table-wise orders, quick bills and kitchen printing, so every table is served on time.',
    icon: <><path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10" /><path d="M17 21V3c-2.5 1.5-4 4.5-4 8h4" /></> },
  { title: 'Cafe', text: 'Fast counter billing for busy hours, with a menu your staff can learn in minutes.',
    icon: <><path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z" /><path d="M16 10h2a2 2 0 0 1 0 4h-2" /><path d="M8 2v3M12 2v3" /></> },
  { title: 'Cloud kitchen', text: 'Order handling for kitchens with no dining room: take the order, print it, pack it.',
    icon: <path d="M7 18a4 4 0 0 1-.5-7.97A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9Z" /> },
];

const features = [
  { title: 'Order and billing', text: 'Pick items, add them to the bill and print it in a few taps. No hand calculations, no mistakes at the counter.',
    icon: <><path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2Z" /><line x1="9" y1="9" x2="15" y2="9" /><line x1="9" y1="13" x2="15" y2="13" /></> },
  { title: 'Inventory management', text: 'Keep track of your stock and see what is running low, so you reorder before you run out.',
    icon: <><path d="M21 8 12 3 3 8v8l9 5 9-5Z" /><polyline points="3,8 12,13 21,8" /><line x1="12" y1="13" x2="12" y2="21" /></> },
  { title: 'Menu management', text: 'Create categories, set prices in \u20B9, add photos and switch items off when they sell out. You update it yourself, any time.',
    icon: <><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="13" y2="18" /></> },
  { title: 'Table management', text: 'Run orders table by table, so you always know which table ordered what and which bill is still open.',
    icon: <><rect x="3" y="8" width="18" height="5" rx="2" /><line x1="6" y1="13" x2="6" y2="19" /><line x1="18" y1="13" x2="18" y2="19" /></> },
  { title: 'Thermal receipt printing', text: 'Print bills straight to your thermal printer, the same way every busy counter does.',
    icon: <><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><rect x="7" y="14" width="10" height="7" /></> },
  { title: 'Sales reports', text: 'See how the day went without waiting for closing time, and spot what sells best.',
    icon: <><path d="M3 3v18h18" /><polyline points="7,15 11,10 14,13 20,6" /></> },
];

const steps = [
  { title: 'Take the order', text: 'Pick items from your menu and add them to the table or counter order.' },
  { title: 'Print the bill', text: 'Send the bill straight to your thermal printer and hand it to the customer.' },
  { title: 'Check your reports', text: 'See sales and stock at a glance, any time of the day.' },
];

const plans = [
  { name: 'Starter', feats: ['Order and billing', 'Thermal receipt printing', 'Menu management', 'Sales reports' ] },
 // { name: 'Growth', pop: true, feats: ['Everything in Starter', 'Table management', 'Inventory management', 'Sales reports'] },
  // { name: 'Pro', feats: ['Everything in Growth', 'Priority support', 'Help with setup'] },
];

export default function Home() {
  const navigate = useNavigate();
  const [loginOpen, setLoginOpen] = useState(false);
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');

  const [scrolled, setScrolled] = useState(false);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      setShowTop(y > 400);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  useEffect(() => {
    const old = document.title;
    document.title = 'inprintorder: POS for restaurants, cafes and cloud kitchens';
    return () => { document.title = old; };
  }, []);

  useEffect(() => {
    if (window.location.hash) {
      const el = document.querySelector(window.location.hash);
      if (el) el.scrollIntoView();
    }
  }, []);

  const goLogin = (e) => {
    e.preventDefault();
    const c = code.trim();
    if (c) navigate(`/${encodeURIComponent(c)}/login`);
  };

  const validateEnquiry = (f) => {
    const err = {};
    const name = String(f.get('name') || '').trim();
    const phone = String(f.get('phone') || '').replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
    const email = String(f.get('email') || '').trim();
    if (name.length < 2) err.name = 'Please enter your name.';
    if (!/^[6-9]\d{9}$/.test(phone)) err.phone = 'Enter a valid 10-digit mobile number.';
    if (!f.get('type')) err.type = 'Please select your business type.';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) err.email = 'Enter a valid email address.';
    return err;
  };

  const submitEnquiry = async (e) => {
    e.preventDefault();
    if (sending) return;
    const form = e.target;
    const f = new FormData(form);
    const err = validateEnquiry(f);
    setErrors(err);
    setFormError('');
    const first = Object.keys(err)[0];
    if (first) {
      const el = form.querySelector(`[name="${first}"]`);
      if (el) el.focus();
      return;
    }
    setSending(true);
    try {
      await api.post('/auth/enquiry', {
        name: f.get('name'),
        phone: f.get('phone'),
        type: f.get('type'),
        city: f.get('city') || '',
        email: f.get('email') || '',
        message: f.get('message') || '',
        website: f.get('website') || '',
      });
      form.reset();
      navigate('/thank-you', { state: { enquiry: true } });
    } catch (ex) {
      setFormError(ex.response?.data?.message || 'Something went wrong. Please try again, or email hello@inprintorder.com');
    } finally {
      setSending(false);
    }
  };

  const openLogin = () => setLoginOpen(true);

  return (
    <div className="home" id="top">
      {/* Header */}
      <header className={`hm-header${scrolled ? ' scrolled' : ''}`}>
        <div className="hm-header-in">
          <a href="#top" title="top" className="hm-brand">
            <Logo />
            <span className="hm-brand-name">in<b>print</b>order</span>
          </a>
          <nav className="hm-nav">
            <a href="#solutions" title="Solutions">Solutions</a>
            <a href="#features" title="Features">Features</a>
            <a href="#how" title="How it works">How it works</a>
            <a href="#pricing" title="Pricing">Pricing</a>
            <a href="#enquiry" title="Enquiry">Enquiry</a>
          </nav>
          <div className="hm-actions">
            <button type="button" className="hm-btn hm-btn-outline" onClick={openLogin} style={{ display: 'none' }}>Login</button>
            <a href="#enquiry" title="Get a free demo" className="hm-btn hm-btn-solid">Get a free demo</a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="hm-bg-cream">
        <div className="hm-hero-in">
          <div className="hm-hero-copy">
            <div className="hm-pill">POS for restaurants, cafes and cloud kitchens</div>
            <h1 className="hm-h1">Billing that <span>keeps up</span> with your counter.</h1>
            <p className="hm-lead">Take orders, print bills on your thermal printer, and keep your menu and stock in order, all from one simple system.</p>
            <div className="hm-cta">
              <a href="#enquiry" title="Get a free demo" className="hm-btn hm-btn-solid hm-btn-lg">Get a free demo</a>
              <a href="#features" title="See features" className="hm-btn hm-btn-outline hm-btn-lg">See features</a>
            </div>
            <div className="hm-ticks">
              {heroTicks.map(t => <span key={t} className="hm-tick"><Check />{t}</span>)}
            </div>
          </div>

          <div className="hm-hero-card">
            <div className="hm-order">
              <div className="hm-order-head">
                <div className="hm-order-title">New Order</div>
                <div className="hm-table-tag">Table 4</div>
              </div>
              <div className="hm-chips">
                <div className="hm-chip on">Beverage</div>
                <div className="hm-chip">Dosa</div>
                <div className="hm-chip">Starters</div>
              </div>
              <div className="hm-items">
                {[['Filter Coffee', 40], ['Masala Dosa', 90], ['Medu Vada', 60]].map(([n, p]) => (
                  <div key={n} className="hm-item">
                    <div><div className="hm-item-name">{n}</div><div className="hm-item-price">&#8377;{p}</div></div>
                    <div className="hm-plus"><Svg size={16} sw={3}><path d="M12 5v14M5 12h14" /></Svg></div>
                  </div>
                ))}
              </div>
              <div className="hm-bill">
                <div className="hm-bill-row"><span>Filter Coffee x 1</span><span>&#8377;40</span></div>
                <div className="hm-bill-row"><span>Masala Dosa x 2</span><span>&#8377;180</span></div>
                <div className="hm-bill-total"><span>Total</span><span>&#8377;220</span></div>
              </div>
              <div className="hm-print">
                <Svg size={22}><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><rect x="7" y="14" width="10" height="7" /></Svg>
                Print bill
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Strip */}
      <section className="hm-strip">
        <div className="hm-strip-in">
          {strip.map(t => <span key={t} className="hm-tick"><Check size={22} />{t}</span>)}
        </div>
      </section>

      {/* Solutions */}
      <section id="solutions" className="hm-bg-white">
        <div className="hm-sec-in">
          <div className="hm-sec-head">
            <div className="hm-eyebrow">SOLUTIONS</div>
            <h2 className="hm-h2">Made for every kind of food business</h2>
            <p className="hm-sub">Whether you serve at tables, over a counter or from a kitchen with no dining room, inprintorder fits the way you work.</p>
          </div>
          <div className="hm-grid">
            {solutions.map(s => (
              <div key={s.title} className="hm-card hm-card-cream">
                <div className="hm-icon"><Svg size={30}>{s.icon}</Svg></div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <a href="#enquiry" title='Ask for a demo' className="hm-more">Ask for a demo &rarr;</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="hm-bg-cream">
        <div className="hm-sec-in">
          <div className="hm-sec-head">
            <div className="hm-eyebrow">FEATURES</div>
            <h2 className="hm-h2">Everything your counter needs</h2>
            <p className="hm-sub">One system for orders, bills, stock and menu, so you stop switching between notebooks, chats and apps.</p>
          </div>
          <div className="hm-grid">
            {features.map(f => (
              <div key={f.title} className="hm-card hm-card-white">
                <div className="hm-icon-sm"><Svg size={28}>{f.icon}</Svg></div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="hm-bg-plum">
        <div className="hm-sec-in">
          <div className="hm-sec-head">
            <div className="hm-eyebrow">HOW IT WORKS</div>
            <h2 className="hm-h2">Order. Print. Bill.</h2>
            <p className="hm-sub">Three simple steps, the same every time. New staff can pick it up quickly.</p>
          </div>
          <div className="hm-grid">
            {steps.map((s, i) => (
              <div key={s.title} className="hm-card hm-card-line">
                <div className="hm-num">{i + 1}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="hm-bg-white">
        <div className="hm-sec-in">
          <div className="hm-sec-head">
            <div className="hm-eyebrow">SUBSCRIPTION</div>
            <h2 className="hm-h2">Simple plans for every outlet</h2>
            <p className="hm-sub">Pick the plan that fits your business. Not sure which one? Send an enquiry and we will help you choose.</p>
          </div>
          <div className="hm-plans">
            {plans.map(p => (
              <div key={p.name} className={`hm-plan${p.pop ? ' pop' : ''}`}>
                <div className="hm-plan-top">
                  <div className="hm-plan-name">{p.name}</div>
                  {p.pop && <div className="hm-badge">MOST POPULAR</div>}
                </div>
                <div className="hm-price"><strong>&#8377; 1000</strong><span>/ month</span></div>
                <div className="hm-feats">
                  {p.feats.map(t => <span key={t} className="hm-feat"><Check />{t}</span>)}
                </div>
                <div className="hm-grow" />
                <a href="#enquiry" title={`Choose ${p.name}`} className={`hm-btn hm-btn-block ${p.pop ? 'hm-btn-amber' : 'hm-btn-outline'}`}>Choose {p.name}</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Enquiry */}
      <section id="enquiry" className="hm-bg-cream">
        <div className="hm-enq">
          <div className="hm-enq-copy">
            <div className="hm-eyebrow">ENQUIRY</div>
            <h2 className="hm-h2">Get a free demo for your outlet</h2>
            <p className="hm-sub">Tell us about your restaurant, cafe or cloud kitchen. We will show you how inprintorder works and answer your questions.</p>
            <div className="hm-contacts">
              <div className="hm-contact">
                <div className="hm-contact-icon"><Svg><rect x="3" y="5" width="18" height="14" rx="2" /><polyline points="3,7 12,13 21,7" /></Svg></div>
                <a href="mailto:hello@inprintorder.com" title="hello@inprintorder.com">hello@inprintorder.com</a>
              </div>
              <div className="hm-contact">
                <div className="hm-contact-icon"><Svg><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" /></Svg></div>
                <a href="tel:+917043499049" title="7043499049">+91 70434 99049</a>
              </div>
              <div className="hm-contact">
                <div className="hm-contact-icon"><Svg><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></Svg></div>
                <span>Ahmedabad, Gujarat, India</span>
              </div>
            </div>
          </div>

          <form
            className="hm-form"
            onSubmit={submitEnquiry}
            noValidate
            onChange={(e) => { if (errors[e.target.name]) setErrors((p) => ({ ...p, [e.target.name]: '' })); }}
          >
            <div className="hm-row">
              <div className="hm-field">
                <label className="hm-label" htmlFor="f-name">Your name</label>
                <input className="hm-input" id="f-name" name="name" type="text" placeholder="Full name" />
                {errors.name && <span className="hm-err">{errors.name}</span>}
              </div>
              <div className="hm-field">
                <label className="hm-label" htmlFor="f-phone">Phone number</label>
                <input className="hm-input" id="f-phone" name="phone" type="tel" placeholder="10-digit mobile number" />
                {errors.phone && <span className="hm-err">{errors.phone}</span>}
              </div>
            </div>
            <div className="hm-row">
              <div className="hm-field">
                <label className="hm-label" htmlFor="f-type">Business type</label>
                <select className="hm-input" id="f-type" name="type" defaultValue="Restaurant">
                  <option>Restaurant</option><option>Cafe</option><option>Cloud kitchen</option><option>Other</option>
                </select>
                {errors.type && <span className="hm-err">{errors.type}</span>}
              </div>
              <div className="hm-field">
                <label className="hm-label" htmlFor="f-city">City</label>
                <input className="hm-input" id="f-city" name="city" type="text" placeholder="Your city" />
              </div>
            </div>
            <div className="hm-field">
              <label className="hm-label" htmlFor="f-email">Email (optional)</label>
              <input className="hm-input" id="f-email" name="email" type="email" placeholder="you@example.com" />
              {errors.email && <span className="hm-err">{errors.email}</span>}
            </div>
            <div className="hm-field">
              <label className="hm-label" htmlFor="f-msg">Message</label>
              <textarea className="hm-input hm-textarea" id="f-msg" name="message" placeholder="Tell us what you need: number of tables, printer, anything else" />
            </div>
            <input type="text" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px' }} />
            {formError && <p className="hm-err hm-err-box">{formError}</p>}
            <button type="submit" className="hm-submit" disabled={sending}>{sending ? 'Sending...' : 'Send enquiry'}</button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="hm-footer">
        <div className="hm-footer-in">
          <div className="hm-footer-cols">
            <div className="hm-fbrand">
              <div className="hm-brand">
                <Logo footer />
                <span className="hm-brand-name">in<b>print</b>order</span>
              </div>
              <p>POS billing software for restaurants, cafes and cloud kitchens. Order. Print. Bill.</p>
              <a href="mailto:hello@inprintorder.com" className="hm-flink hm-amber">hello@inprintorder.com</a>
              <a href="tel:+917043499049" className="hm-flink">+91 70434 99049</a>
              <div className="hm-addr">Ahmedabad, Gujarat, India</div>
              <div className="hm-social">
                <a href="#" title="LinkedIn" target='_blank' aria-label="LinkedIn"><Svg size={20}><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6Z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></Svg></a>
                <a href="#" title="Facebook" target='_blank'  aria-label="Facebook"><Svg size={20}><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3Z" /></Svg></a>
                <a href="https://www.instagram.com/inprintorder/" aria-label="Instagram" title="instagram" target='_blank'><Svg size={20}><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></Svg></a>
                <a href="#" title="X" target='_blank' aria-label="X"><Svg size={18} fill="currentColor" stroke="none"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8Zm-1.1 16.2h1.7L7.4 4.7H5.6Z" /></Svg></a>
              </div>
            </div>
            <div className="hm-fcol">
              <h4>SOLUTIONS</h4>
              <a href="#solutions" title='Restaurant'>Restaurant</a><a href="#solutions" title='Cafe'>Cafe</a><a href="#solutions" title='Cloud kitchen'>Cloud kitchen</a>
            </div>
            <div className="hm-fcol">
              <h4>FEATURES</h4>
              <a href="#features" title='Order and billing'>Order and billing</a><a href="#features" title='Inventory management'>Inventory management</a>
              <a href="#features" title='Menu management'>Menu management</a><a href="#features" title='Table management'>Table management</a>
            </div>
            <div className="hm-fcol">
              <h4>COMPANY</h4>
              <a href="#pricing" title='Pricing'>Pricing</a><a href="#enquiry" title='Enquiry'>Enquiry</a>
              <button type="button" className="hm-linkbtn" onClick={openLogin} style={{ display: 'none' }}>Login</button>
            </div>
          </div>
          <div className="hm-copy">
            <span>&copy; {new Date().getFullYear()} inprintorder. All rights reserved.</span>
            <span>IT service provider for food businesses</span>
          </div>
        </div>
      </footer>

      {/* Login: restaurant code */}
      {loginOpen && (
        <div className="hm-modal-bg" onClick={() => setLoginOpen(false)}>
          <form className="hm-modal" onClick={e => e.stopPropagation()} onSubmit={goLogin}>
            <h3>Restaurant login</h3>
            <p>Enter your restaurant code to continue.</p>
            <input className="hm-input" autoFocus placeholder="e.g. restaurant_a" value={code} onChange={e => setCode(e.target.value)} />
            <div className="hm-modal-actions">
              <button type="button" className="hm-btn hm-btn-outline" onClick={() => setLoginOpen(false)}>Cancel</button>
              <button type="submit" className="hm-btn hm-btn-solid">Continue</button>
            </div>
          </form>
        </div>
      )}

      <button type="button" className={`hm-top${showTop ? ' show' : ''}`} onClick={toTop} aria-label="Back to top">
        <Svg size={22} sw={3}><polyline points="6,15 12,9 18,15" /></Svg>
      </button>

      {/* COMING SOON POPUP: pachi delete karva aa 1 line kadhi nakho */}
      <ComingSoonPopup />
    </div>
  );
}