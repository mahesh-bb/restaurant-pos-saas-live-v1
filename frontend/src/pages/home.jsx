import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import './Home.css';
import { Helmet } from 'react-helmet-async';


const P = {
  check: 'M5 12l5 5 9-10',
  print: 'M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2M7 14h10v7H7z',
  cart: 'M3 4h2l2.4 11h10.2L20 7H6.2M9 20.5v.01M17 20.5v.01',
  shield: 'M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z',
  users: 'M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-2a4 4 0 0 0-3-3.9M16 3.1a3.5 3.5 0 0 1 0 6.8',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  food: 'M7 3v8a2 2 0 0 0 2 2v8M11 3v6M5 3v6M17 3c-2 2-3 5-3 8h3v10',
  cup: 'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h2a2 2 0 0 1 0 5h-2M8 3v2M12 3v2',
  cloud: 'M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8.5a4.5 4.5 0 0 1 .5 9.5z',
  truck: 'M3 16V7h11v9M14 10h4l3 3v3h-2M7 18.5a1.5 1.5 0 1 0 0 .01M17 18.5a1.5 1.5 0 1 0 0 .01',
  bakery: 'M4 14c0-4 3-7 8-7s8 3 8 7v3H4zM9 10v3M12 9v4M15 10v3',
  ice: 'M8 11a4 4 0 0 1 8 0zM8 11l4 10 4-10',
  bar: 'M4 4h16l-8 9zM12 13v7M8 20h8',
  bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  box: 'M21 8l-9-5-9 5v8l9 5 9-5zM3.3 7.5L12 12.5l8.7-5M12 22V12.5',
  menu: 'M4 6h16M4 12h16M4 18h10',
  grid: 'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z',
  mail: 'M3 7l9 6 9-6M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  pin: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  close: 'M6 6l12 12M18 6L6 18',
  burger: 'M4 7h16M4 12h16M4 17h16',
  up: 'M6 14l6-6 6 6',
  insta: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
};

function Ic({ d, s = 24, w = 2 }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Tick({ children }) {
  return <span className="hm-tick"><span className="hm-check"><Ic d={P.check} s={16} w={3} /></span>{children}</span>;
}

function Logo({ dark }) {
  return (
    <svg width="40" height="36" viewBox="0 2 96 88" role="img" aria-label="inprintorder logo">
      <path d="M26 18L31 12L36 18L41 12L46 18L51 12L56 18L61 12L66 18L70 14V56H26Z" fill="#F4A300" />
      <rect x="32" y="26" width="30" height="6" rx="3" fill={dark ? '#FFF8EC' : '#4B1E4D'} />
      <rect x="32" y="37" width="22" height="6" rx="3" fill={dark ? '#FFF8EC' : '#4B1E4D'} />
      <rect x="8" y="46" width="80" height="36" rx="9" fill={dark ? '#F4A300' : '#4B1E4D'} />
      <circle cx="23" cy="67" r="4.5" fill={dark ? '#2A1230' : '#F4A300'} />
      <rect x="58" y="63" width="22" height="8" rx="4" fill={dark ? '#2A1230' : '#7E4A82'} />
    </svg>
  );
}

function Brand({ dark }) {
  return (
    <a href="#top" className="hm-brand">
      <Logo dark={dark} />
      <span className="hm-brand-name">in<b>print</b>order</span>
    </a>
  );
}

const NAV = [
  ['Solutions', '#solutions'], ['Features', '#features'], ['How it works', '#how'],
  ['Pricing', '#pricing'], ['Enquiry', '#enquiry'],
];

const STRIP = ['Fast counter billing', 'Table-wise orders', 'Menu and stock control', 'Daily sales reports'];

const ABOUT = [
  ['One easy screen', 'Pick items, take payment and print the bill without switching apps.', P.cart],
  ['Private per restaurant', 'A separate database and separate logins for every business.', P.shield],
  ['Admin and cashier roles', 'Owners control everything. Cashiers see only the order screen.', P.users],
  ['Clear sales records', 'Every order is saved, so you always know what sold and when.', P.chart],
];

const AUD = [
  ['Restaurant', 'Table-wise orders, quick bills and kitchen printing, so every table is served on time.', P.food],
  ['Cafe', 'Fast counter billing for busy hours, with a menu your staff can learn in minutes.', P.cup],
  ['Cloud kitchen', 'Order handling for kitchens with no dining room: take the order, print it, pack it.', P.cloud],
  ['Food truck', 'Quick billing from a small counter on wheels, on the phone or tablet you already carry.', P.truck],
  ['Bakery', 'Bill cakes, breads and snacks fast, and keep your menu and prices up to date.', P.bakery],
  ['Ice cream parlour', 'Handle long queues with a simple screen for flavours, sizes and toppings.', P.ice],
  ['Pub and bar', 'Run tab-wise and table-wise orders in the evening rush, with clear bills for every table.', P.bar],
];

const FEAT = [
  ['Order and billing', 'Pick items, add them to the bill and print it in a few taps. No hand calculations, no mistakes at the counter.', P.bill],
  ['Inventory management', 'Keep track of your stock and see what is running low, so you reorder before you run out.', P.box],
  ['Menu management', 'Create categories, set prices in \u20B9, add photos and switch items off when they sell out. You update it yourself, any time.', P.menu],
  ['Table management', 'Run orders table by table, so you always know which table ordered what and which bill is still open.', P.grid],
  ['Thermal receipt printing', 'Print bills straight to your thermal printer, the same way every busy counter does.', P.print],
  ['Sales reports', 'See how the day went without waiting for closing time, and spot what sells best.', P.chart],
];

const WHY = [
  ['Simple for your staff', 'A clean screen with large buttons. New cashiers can start billing on day one.'],
  ['Your data stays yours', 'Every restaurant has its own private database and its own logins.'],
  ['Safe password recovery', 'Forgot a password? A one-time code goes to the owner\u2019s registered email.'],
  ['No special hardware', 'Runs in a web browser on the phone, tablet or PC you already have at the counter.'],
];

const STEPS = [
  ['Take the order', 'Pick items from your menu and add them to the table or counter order.'],
  ['Print the bill', 'Send the bill straight to your thermal printer and hand it to the customer.'],
  ['Check your reports', 'See sales and stock at a glance, any time of the day.'],
];

const PLAN = ['Order and billing', 'Thermal receipt printing', 'Menu management', 'Sales reports'];

const FAQ = [
  ['Do I need to install anything?', 'No. inprintorder runs in your web browser on a phone, tablet or PC. Open the login page, sign in and start taking orders.'],
  ['Can my cashier and I use different logins?', 'Yes. The owner gets an admin login with full access. Cashiers get their own logins that only show the order screen and their own orders.'],
  ['How do I log in?', 'Use one login page. Enter your username, your registered mobile number or your owner email, then your password.'],
  ['What if I forget my password?', 'Choose \u201CForgot your password?\u201D on the login page. Enter your registered mobile or email and we will send a one-time code to the owner\u2019s email.'],
  ['Does it work for a cafe without tables?', 'Yes. Table management can be turned off for counter-only businesses, so the order screen stays simple.'],
];

const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map(([q, a]) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
};

const TYPES = ['Restaurant', 'Cafe', 'Cloud kitchen', 'Food truck', 'Bakery', 'Ice cream parlour', 'Pub and bar'];
const EMPTY = { name: '', phone: '', business_type: 'Restaurant', city: '', email: '', message: '' };

export default function Home() {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [open, setOpen] = useState(0);
  const [f, setF] = useState(EMPTY);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [fail, setFail] = useState('');

  useEffect(() => {
    const onScroll = () => { setScrolled(window.scrollY > 8); setShowTop(window.scrollY > 500); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : '';
    const onKey = (e) => { if (e.key === 'Escape') setMenu(false); };
    const onResize = () => { if (window.innerWidth > 1024) setMenu(false); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      document.body.style.overflow = '';
    };
  }, [menu]);

  const set = (k) => (e) => {
    setF({ ...f, [k]: e.target.value });
    setErrs({ ...errs, [k]: '' });
    setFail('');
    setDone(false);
  };

  const send = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = 'Please enter your name.';
    if (f.phone.replace(/\D/g, '').length < 10) er.phone = 'Enter a valid 10-digit phone number.';
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) er.email = 'Enter a valid email address.';
    setErrs(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    setFail('');
    try {
      await api.post('/auth/enquiry', {
        name: f.name.trim(),
        phone: f.phone.trim(),
        business_type: f.business_type,
        city: f.city.trim(),
        email: f.email.trim(),
        message: f.message.trim(),
      });
      setF(EMPTY);
      setDone(true);
    } catch (ex) {
      setFail(ex.response?.data?.error || 'Could not send right now. Please email us instead.');
    } finally {
      setBusy(false);
    }
  };

  const closeMenu = () => setMenu(false);
  const tab = menu ? 0 : -1;

  return (
    <div className="home" id="top">
      <Helmet>
        <title>inprintorder: POS Billing Software for Restaurants, Cafes and Bakeries</title>
        <meta name="description" content="inprintorder is cloud POS billing software for restaurants, cafes, cloud kitchens and bakeries. Take orders, print bills, manage products and see daily sales on any device." />
        <link rel="canonical" href="https://inprintorder.com/" />
        <script type="application/ld+json">{JSON.stringify(FAQ_SCHEMA)}</script>
      </Helmet>

      {/* HEADER */}
      <header className={'hm-header' + (scrolled ? ' scrolled' : '')}>
        <div className="hm-header-in">
          <Brand />
          <nav className="hm-nav" aria-label="Main">
            {NAV.map(([t, h]) => <a key={t} href={h}>{t}</a>)}
          </nav>
          <div className="hm-actions">
            <a href="#enquiry" className="hm-btn hm-btn-solid hm-demo">Get a free demo</a>
            <button type="button" className="hm-burger" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}>
              <Ic d={P.burger} s={26} />
            </button>
          </div>
        </div>
      </header>

      {/* SIDEBAR */}
      <div className={'hm-ov' + (menu ? ' on' : '')} onClick={closeMenu} aria-hidden="true" />
      <aside className={'hm-side' + (menu ? ' on' : '')} aria-label="Menu" aria-hidden={!menu}>
        <div className="hm-side-top">
          <Brand />
          <button type="button" className="hm-x" aria-label="Close menu" onClick={closeMenu} tabIndex={tab}><Ic d={P.close} s={24} /></button>
        </div>
        <nav className="hm-side-nav">
          {NAV.map(([t, h]) => <a key={t} href={h} onClick={closeMenu} tabIndex={tab}>{t}</a>)}
        </nav>
        <div className="hm-side-bot">
          <Link to="/login" className="hm-btn hm-btn-outline hm-btn-block" onClick={closeMenu} tabIndex={tab}>Login</Link>
          <a href="#enquiry" className="hm-btn hm-btn-solid hm-btn-block" onClick={closeMenu} tabIndex={tab}>Get a free demo</a>
          <a href="tel:+917043499049" className="hm-side-ph" tabIndex={tab}>+91 70434 99049</a>
        </div>
      </aside>

      {/* HERO */}
      <section className="hm-hero">
        <div className="hm-hero-in">
          <div className="hm-hero-copy">
            <span className="hm-pill">POS for restaurants, cafes, bakeries, bars and more</span>
            <h1 className="hm-h1">Restaurant POS Software for{" "}
              <span>Restaurants, Cafes &amp; Cloud Kitchens</span>
            </h1>
            <p className="hm-lead">Billing that keeps up with your counter. Take orders, print thermal bills, and manage your menu and stock from one simple POS system.</p>
            <div className="hm-cta">
              <a href="#enquiry" className="hm-btn hm-btn-solid hm-btn-lg">Get a free demo</a>
              <a href="#features" className="hm-btn hm-btn-outline hm-btn-lg">See features</a>
            </div>
            <div className="hm-ticks">
              <Tick>Thermal receipt printing</Tick>
              <Tick>Works in your browser</Tick>
              <Tick>Phone, tablet or PC</Tick>
            </div>
          </div>

          <div className="hm-hero-card">
            <div className="hm-order">
              <div className="hm-order-head"><span className="hm-order-title">New Order</span><span className="hm-table-tag">Table 4</span></div>
              <div className="hm-chips"><span className="hm-chip on">Beverage</span><span className="hm-chip">Dosa</span><span className="hm-chip">Starters</span></div>
              <div className="hm-items">
                {[['Filter Coffee', '\u20B940'], ['Masala Dosa', '\u20B990'], ['Medu Vada', '\u20B960']].map(([n, p]) => (
                  <div key={n} className="hm-item">
                    <div><div className="hm-item-name">{n}</div><div className="hm-item-price">{p}</div></div>
                    <span className="hm-plus"><Ic d="M12 5v14M5 12h14" s={18} w={2.6} /></span>
                  </div>
                ))}
              </div>
              <div className="hm-bill">
                <div className="hm-bill-row"><span>Filter Coffee x 1</span><span>{'\u20B9'}40</span></div>
                <div className="hm-bill-row"><span>Masala Dosa x 2</span><span>{'\u20B9'}180</span></div>
                <div className="hm-bill-total"><span>Total</span><span>{'\u20B9'}220</span></div>
              </div>
              <div className="hm-print"><Ic d={P.print} s={20} /> Print bill</div>
            </div>
          </div>
        </div>
      </section>

      {/* STRIP */}
      <div className="hm-strip">
        <div className="hm-strip-in">{STRIP.map((s) => <Tick key={s}>{s}</Tick>)}</div>
      </div>

      {/* ABOUT */}
      <section id="about" className="hm-bg-white">
        <div className="hm-sec-in">
          <div className="hm-about">
            <div className="hm-about-copy">
              <span className="hm-eyebrow">ABOUT INPRINTORDER</span>
              <h2 className="hm-h2">Billing software made for busy counters.</h2>
              <p className="hm-sub">inprintorder replaces paper bill books and complicated billing machines with one easy screen. Your staff picks items, takes payment and prints the bill. The owner sees every order and every rupee of sales.</p>
              <p className="hm-sub">Each restaurant gets its own private login and its own data, so nothing is ever mixed with another business. Admins manage the menu, stock and reports. Cashiers see only what they need to bill fast.</p>
            </div>
            <div className="hm-mini-grid">
              {ABOUT.map(([t, x, ic]) => (
                <div key={t} className="hm-mini">
                  <span className="hm-icon-sm"><Ic d={ic} /></span>
                  <h3>{t}</h3>
                  <p>{x}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SOLUTIONS = WHO CAN USE IT */}
      <section id="solutions" className="hm-bg-cream">
        <div className="hm-sec-in">
          <div className="hm-sec-head">
            <span className="hm-eyebrow">WHO CAN USE IT?</span>
            <h2 className="hm-h2">Made for every kind of food business</h2>
            <p className="hm-sub">Whether you serve at tables, over a counter or from a kitchen with no dining room, inprintorder fits the way you work.</p>
          </div>
          <div className="hm-grid hm-grid3">
            {AUD.map(([t, x, ic]) => (
              <div key={t} className="hm-card hm-card-cream">
                <span className="hm-icon"><Ic d={ic} s={28} /></span>
                <h3>{t}</h3>
                <p>{x}</p>
                <a href="#enquiry" className="hm-more">Ask for a demo &rarr;</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="hm-bg-white">
        <div className="hm-sec-in">
          <div className="hm-sec-head">
            <span className="hm-eyebrow">POS SOFTWARE FEATURES</span>
            <h2 className="hm-h2">Everything your counter needs</h2>
            <p className="hm-sub">One system for orders, bills, stock and menu, so you stop switching between notebooks, chats and apps.</p>
          </div>
          <div className="hm-grid">
            {FEAT.map(([t, x, ic]) => (
              <div key={t} className="hm-card hm-card-white">
                <span className="hm-icon-sm"><Ic d={ic} s={26} /></span>
                <h3>{t}</h3>
                <p>{x}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE */}
      <section id="why" className="hm-bg-cream">
        <div className="hm-sec-in">
          <div className="hm-about hm-top-al">
            <div className="hm-about-copy">
              <span className="hm-eyebrow">WHY CHOOSE INPRINTORDER?</span>
              <h2 className="hm-h2">Less time billing. More time serving.</h2>
              <p className="hm-sub">Simple enough that new staff learn it in minutes, and solid enough for the daily rush.</p>
              <a href="#enquiry" className="hm-btn hm-btn-solid hm-btn-lg hm-self">Get a free demo</a>
            </div>
            <div className="hm-why-list">
              {WHY.map(([t, x]) => (
                <div key={t} className="hm-why">
                  <span className="hm-why-tick"><Ic d={P.check} s={20} w={2.8} /></span>
                  <div><b>{t}</b><span>{x}</span></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="hm-bg-plum">
        <div className="hm-sec-in">
          <div className="hm-sec-head">
            <span className="hm-eyebrow">HOW IT WORKS</span>
            <h2 className="hm-h2">Order. Print. Bill.</h2>
            <p className="hm-sub">Three simple steps, the same every time. New staff can pick it up quickly.</p>
          </div>
          <div className="hm-grid">
            {STEPS.map(([t, x], i) => (
              <div key={t} className="hm-card hm-card-line">
                <span className="hm-num">{i + 1}</span>
                <h3>{t}</h3>
                <p>{x}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="hm-bg-white">
        <div className="hm-sec-in">
          <div className="hm-sec-head">
            <span className="hm-eyebrow">SUBSCRIPTION</span>
            <h2 className="hm-h2">Simple plans for every outlet</h2>
            <p className="hm-sub">Pick the plan that fits your business. Not sure which one? Send an enquiry and we will help you choose.</p>
          </div>
          <div className="hm-plans">
            <div className="hm-plan">
              <div className="hm-plan-top"><span className="hm-plan-name">Starter</span></div>
              <div className="hm-price"><strong>{'\u20B9'}1000</strong><span>/ month</span></div>
              <div className="hm-feats">
                {PLAN.map((p) => <div key={p} className="hm-feat"><span className="hm-check"><Ic d={P.check} s={18} w={3} /></span>{p}</div>)}
              </div>
              <div className="hm-grow" />
              <a href="#enquiry" className="hm-btn hm-btn-outline hm-btn-block">Choose Starter</a>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="hm-bg-cream">
        <div className="hm-sec-in hm-narrow">
          <div className="hm-sec-head">
            <span className="hm-eyebrow">FREQUENTLY ASKED QUESTIONS</span>
            <h2 className="hm-h2">Got questions? We have answers.</h2>
          </div>
          <div className="hm-faq-list">
            {FAQ.map(([q, a], i) => (
              <div key={q} className="hm-faq">
                <button type="button" className="hm-faq-q" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                  <span>{q}</span>
                  <span className="hm-faq-sg">
                    <Ic d={open === i ? 'M5 12h14' : 'M12 5v14M5 12h14'} s={16} w={2.6} />
                  </span>
                </button>
                {open === i && <div className="hm-faq-a">{a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ENQUIRY = CONTACT & SUPPORT */}
      <section id="enquiry" className="hm-bg-white">
        <div className="hm-enq">
          <div className="hm-enq-copy">
            <span className="hm-eyebrow">ENQUIRY</span>
            <h2 className="hm-h2">Get a free demo for your outlet</h2>
            <p className="hm-sub">Tell us about your restaurant, cafe or cloud kitchen. We will show you how inprintorder works and answer your questions.</p>
            <div className="hm-contacts">
              <a className="hm-contact" href="mailto:hello@inprintorder.com"><span className="hm-contact-icon"><Ic d={P.mail} /></span>hello@inprintorder.com</a>
              <a className="hm-contact" href="tel:+917043499049"><span className="hm-contact-icon"><Ic d={P.phone} /></span>+91 70434 99049</a>
              <span className="hm-contact"><span className="hm-contact-icon"><Ic d={P.pin} /></span>Ahmedabad, Gujarat, India</span>
            </div>
            <div className="hm-note">
              <b>Support for existing customers</b>
              <span>Already using inprintorder and need help? Email us with your restaurant name and we will get back to you.</span>
            </div>
          </div>

          <form className="hm-form" onSubmit={send} noValidate>
            <div className="hm-row">
              <label className="hm-field"><span className="hm-label">Your name</span>
                <input className="hm-input" type="text" placeholder="Full name" autoComplete="name" value={f.name} onChange={set('name')} />
                {errs.name && <span className="hm-err">{errs.name}</span>}
              </label>
              <label className="hm-field"><span className="hm-label">Phone number</span>
                <input className="hm-input" type="tel" placeholder="10-digit mobile number" autoComplete="tel" value={f.phone} onChange={set('phone')} />
                {errs.phone && <span className="hm-err">{errs.phone}</span>}
              </label>
            </div>
            <div className="hm-row">
              <label className="hm-field"><span className="hm-label">Business type</span>
                <select className="hm-input" value={f.business_type} onChange={set('business_type')}>
                  {TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label className="hm-field"><span className="hm-label">City</span>
                <input className="hm-input" type="text" placeholder="Your city" autoComplete="address-level2" value={f.city} onChange={set('city')} />
              </label>
            </div>
            <label className="hm-field"><span className="hm-label">Email (optional)</span>
              <input className="hm-input" type="email" placeholder="you@example.com" autoComplete="email" value={f.email} onChange={set('email')} />
              {errs.email && <span className="hm-err">{errs.email}</span>}
            </label>
            <label className="hm-field"><span className="hm-label">Message</span>
              <textarea className="hm-input hm-textarea" placeholder="Tell us what you need: number of tables, printer, anything else" value={f.message} onChange={set('message')} />
            </label>
            {fail && <div className="hm-err-box hm-err" role="alert">{fail}</div>}
            {done && <div className="hm-thanks" role="status">Thank you! We have received your enquiry and will contact you soon.</div>}
            <button type="submit" className="hm-submit" disabled={busy}>{busy ? 'Sending...' : 'Send enquiry'}</button>
          </form>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="hm-footer">
        <div className="hm-footer-in">
          <div className="hm-footer-cols">
            <div className="hm-fbrand">
              <Brand dark />
              <p>POS billing software for restaurants, cafes and cloud kitchens. Order. Print. Bill.</p>
              <a href="mailto:hello@inprintorder.com" className="hm-flink hm-amber">hello@inprintorder.com</a>
              <a href="tel:+917043499049" className="hm-flink">+91 70434 99049</a>
              <span className="hm-addr">Ahmedabad, Gujarat, India</span>
              <div className="hm-social">
                <a href="#top" aria-label="LinkedIn">in</a>
                <a href="#top" aria-label="Facebook">f</a>
                <a href="#top" aria-label="Instagram"><Ic d={P.insta} s={18} /></a>
                <a href="#top" aria-label="X">X</a>
              </div>
            </div>
            <div className="hm-fcol"><h4>COMPANY</h4>
              <a href="#about">About us</a><a href="#why">Why choose us</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a><a href="#enquiry">Contact &amp; support</a>
            </div>
            <div className="hm-fcol"><h4>SOLUTIONS</h4>
              <a href="#solutions">Restaurant</a><a href="#solutions">Cafe</a><a href="#solutions">Cloud kitchen</a><a href="#solutions">Food truck</a><a href="#solutions">Bakery</a><a href="#solutions">Ice cream parlour</a><a href="#solutions">Pub and bar</a>
            </div>
            <div className="hm-fcol"><h4>FEATURES</h4>
              <a href="#features">Order and billing</a><a href="#features">Inventory management</a><a href="#features">Menu management</a><a href="#features">Table management</a><a href="#features">Thermal receipt printing</a>
            </div>
            <div className="hm-fcol"><h4>ACCOUNT</h4>
              <Link to="/login">Login</Link><a href="#enquiry">Get a free demo</a>
            </div>
          </div>
          <div className="hm-copy">
            <span>&copy; {new Date().getFullYear()} inprintorder. All rights reserved.</span>
            <span>IT service provider for food businesses</span>
          </div>
        </div>
      </footer>

      <button type="button" className={'hm-top' + (showTop ? ' show' : '')} aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <Ic d={P.up} s={24} w={2.6} />
      </button>
    </div>
  );
}