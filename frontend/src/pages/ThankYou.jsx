import { useEffect } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import './NotFound.css';
import './ThankYou.css';

export default function ThankYou() {
  const location = useLocation();

  useEffect(() => {
    const old = document.title;
    document.title = 'Thank you | inprintorder';
    return () => { document.title = old; };
  }, []);

  // Direct URL khole to Home par moklo; form submit pachhi j khule
  if (!location.state?.enquiry) return <Navigate to="/" replace />;

  return (
    <div className="nf-page">
      <header className="nf-header">
        <Link to="/" className="nf-brand" aria-label="inprintorder home">
          <svg width="46" height="42" viewBox="0 2 96 88" aria-hidden="true">
            <path d="M26 18L31 12L36 18L41 12L46 18L51 12L56 18L61 12L66 18L70 14V56H26Z" fill="#FFF8EC" />
            <rect x="32" y="26" width="30" height="6" rx="3" fill="#4B1E4D" />
            <rect x="32" y="37" width="22" height="6" rx="3" fill="#4B1E4D" />
            <rect x="8" y="46" width="80" height="36" rx="9" fill="#F4A300" />
            <rect x="15" y="46" width="66" height="7" rx="3.5" fill="#4B1E4D" />
            <circle cx="23" cy="67" r="4.5" fill="#4B1E4D" />
          </svg>
          <span>in<b>print</b>order</span>
        </Link>
      </header>

      <main className="nf-main">
        <div className="nf-copy">
          <span className="nf-pill">ENQUIRY RECEIVED</span>
          <h1 className="nf-h1 ty-h1">Thank <span>you!</span></h1>
          <h2 className="nf-h2">Your bill has been printed.</h2>
          <p className="nf-text">We have received your enquiry. Our team will contact you shortly to set up your free demo.</p>
          <div className="nf-btns">
            <Link className="nf-btn nf-btn-p" to="/">Back to home</Link>
            <a className="nf-btn nf-btn-s" href="mailto:hello@inprintorder.com">Contact us</a>
          </div>
          <nav className="nf-links" aria-label="Useful links">
            <Link to="/#solutions">Solutions</Link>
            <Link to="/#features">Features</Link>
            <Link to="/#pricing">Pricing</Link>
          </nav>
        </div>

        <div className="nf-bill" aria-hidden="true">
          <div className="nf-paper">
            <div className="nf-title">in<b>print</b>order</div>
            <hr className="nf-hr" />
            <div className="nf-row"><span>Item</span><span>Qty</span></div>
            <div className="nf-row"><span>Free demo</span><span>1</span></div>
            <div className="nf-row"><span>Status</span><span className="ty-green">RECEIVED</span></div>
            <hr className="nf-hr" />
            <div className="nf-row nf-tot"><span>Total</span><span>Rs. 0</span></div>
            <div className="nf-tag">THANK YOU. VISIT AGAIN.</div>
            <svg className="nf-edge" preserveAspectRatio="none" viewBox="0 0 340 18">
              <defs>
                <pattern id="ty-z" width="24" height="18" patternUnits="userSpaceOnUse">
                  <polygon points="0,0 12,18 24,0" fill="#4B1E4D" />
                </pattern>
              </defs>
              <rect width="340" height="18" fill="url(#ty-z)" />
            </svg>
          </div>
        </div>
      </main>
    </div>
  );
}