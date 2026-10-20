import { useState, useEffect, useRef } from 'react';
import './ComingSoonPopup.css';

export default function ComingSoonPopup() {
  const [open, setOpen] = useState(true);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    if (closeRef.current) closeRef.current.focus();
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!open) return null;
  const close = () => setOpen(false);

  return (
    <div
      className="sp-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="soon-title"
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
    >
      <div className="sp-box">
        <button ref={closeRef} type="button" className="sp-x" aria-label="Close" onClick={close}>&times;</button>

        <div className="sp-body">
          <svg width="110" height="101" viewBox="0 2 96 88" aria-hidden="true">
            <path d="M26 18L31 12L36 18L41 12L46 18L51 12L56 18L61 12L66 18L70 14V56H26Z" fill="#FFF8EC" />
            <rect x="32" y="26" width="30" height="6" rx="3" fill="#4B1E4D" />
            <rect x="32" y="37" width="22" height="6" rx="3" fill="#4B1E4D" />
            <rect x="8" y="46" width="80" height="36" rx="9" fill="#F4A300" />
            <rect x="15" y="46" width="66" height="7" rx="3.5" fill="#4B1E4D" />
            <circle cx="23" cy="67" r="4.5" fill="#4B1E4D" />
          </svg>

          <div className="sp-tag">COMING SOON</div>
          <h2 id="soon-title" className="sp-title">Coming <span>soon.</span></h2>
          <p className="sp-text">Our cafe &amp; restaurant POS system will be ready soon.</p>
          <div className="sp-slogan">ORDER. PRINT. BILL.</div>

          <a href="#enquiry" className="sp-cta" onClick={close}>Get a free demo</a>
          <a href="mailto:hello@inprintorder.com" className="sp-mail">hello@inprintorder.com</a>
        </div>

        <svg width="100%" height="18" className="sp-edge" aria-hidden="true">
          <defs>
            <pattern id="sp-receipt-edge" width="30" height="18" patternUnits="userSpaceOnUse">
              <polygon points="0,18 15,0 30,18" fill="#F4A300" />
            </pattern>
          </defs>
          <rect width="100%" height="18" fill="url(#sp-receipt-edge)" />
        </svg>
      </div>
    </div>
  );
}