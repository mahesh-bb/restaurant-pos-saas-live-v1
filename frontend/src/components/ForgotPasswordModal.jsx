import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import './ForgotPasswordModal.css';

// Check these paths against your auth routes file
const URL_SEND = '/auth/forgot-password';
const URL_VERIFY = '/auth/verify-otp';
const URL_RESET = '/auth/reset-password';

export default function ForgotPasswordModal(props) {
  const close = props.onClose || props.onCancel || props.onDone || (() => {});
  const params = useParams();
   const urlCode = props.restaurantCode !== undefined ? props.restaurantCode : (params.code || params.slug || Object.values(params)[0] || '');
  const [codeInput, setCodeInput] = useState('');
  const restaurantCode = urlCode || codeInput.trim();

  const [step, setStep] = useState(1);
  const [contact, setContact] = useState('');
  const [otp, setOtp] = useState('');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const base = () => ({ contact: contact.trim(), restaurant_code: restaurantCode });
  const fail = (e, fallback) => setMsg(e.response?.data?.error || fallback);
   

  const sendOtp = async () => {
    if (!restaurantCode) { setMsg('Enter your restaurant code.'); return; }
    if (!contact.trim()) { setMsg('Enter your registered mobile number or email.'); return; }
    setBusy(true); setMsg('');
    try {
      const res = await api.post(URL_SEND, base());
      setEmail(res.data.email || '');
      setOtp('');
      setWait(60);
      setStep(2);
    } catch (e) { fail(e, 'Could not send the OTP. Try again.'); }
    finally { setBusy(false); }
  };

  const verifyOtp = async () => {
    if (otp.length !== 6) { setMsg('Enter the 6 digit OTP.'); return; }
    setBusy(true); setMsg('');
    try {
      await api.post(URL_VERIFY, { ...base(), otp });
      setStep(3);
    } catch (e) { fail(e, 'Could not verify the OTP.'); }
    finally { setBusy(false); }
  };

  const resetPassword = async () => {
    if (p1.length < 6) { setMsg('Password must be at least 6 characters.'); return; }
    if (p1 !== p2) { setMsg('The two passwords do not match.'); return; }
    setBusy(true); setMsg('');
    try {
      await api.post(URL_RESET, { ...base(), otp, newPassword: p1 });
      setStep(4);
    } catch (e) { fail(e, 'Could not reset the password.'); }
    finally { setBusy(false); }
  };

  const next = () => {
    if (busy) return;
    if (step === 1) sendOtp();
    else if (step === 2) verifyOtp();
    else if (step === 3) resetPassword();
    else close();
  };

  const back = () => {
    setMsg('');
    if (step === 1) close();
    else setStep(step - 1);
  };

  const onEnter = (e) => { if (e.key === 'Enter') { e.preventDefault(); next(); } };

  const labels = { 1: 'Send OTP', 2: 'Verify OTP', 3: 'Reset password', 4: 'Back to login' };

  return (
    <div className="fp-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="fp-dialog" role="dialog" aria-modal="true" aria-labelledby="fp-title">
        <div className="fp-top">
          <div className="fp-lock">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="3" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /><circle cx="12" cy="16" r="1.2" fill="currentColor" /></svg>
          </div>
          {step < 4 && (
            <div className="fp-dots" aria-hidden="true">
              {[1, 2, 3].map((n) => <span key={n} className={'fp-dot' + (step === n ? ' on' : '')} />)}
            </div>
          )}
        </div>

               {step === 1 && (
          <>
            <h2 className="fp-h" id="fp-title">Forgot your password?</h2>
            <p className="fp-p">Enter the mobile number or email registered for this restaurant. We will send a 6 digit OTP to the owner's email.</p>
            {!urlCode && (
              <label style={{ display: 'block', marginBottom: 14 }}>
                <span className="fp-lbl">Restaurant code</span>
                <input className="fp-inp" placeholder="e.g. a" autoComplete="off" value={codeInput}
                  onChange={(e) => { setCodeInput(e.target.value); setMsg(''); }} onKeyDown={onEnter} />
              </label>
            )}
            <label>
              <span className="fp-lbl">Registered mobile number or email</span>
              <input className="fp-inp" placeholder="Mobile number or email" autoComplete="off" autoFocus value={contact}
                onChange={(e) => { setContact(e.target.value); setMsg(''); }} onKeyDown={onEnter} />
            </label>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="fp-h" id="fp-title">Enter the OTP</h2>
            <p className="fp-p">We sent a 6 digit code to <b>{email}</b>. It is valid for 10 minutes.</p>
            <label>
              <span className="fp-lbl">OTP</span>
              <input className="fp-inp fp-otp" inputMode="numeric" maxLength={6} placeholder="000000" autoComplete="one-time-code" autoFocus value={otp}
                onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setMsg(''); }} onKeyDown={onEnter} />
            </label>
            <div className="fp-resend">
              <span>Did not get it?</span>
              <button type="button" className="fp-link" onClick={sendOtp} disabled={wait > 0 || busy}>
                {wait > 0 ? 'Resend in ' + wait + 's' : 'Resend OTP'}
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="fp-h" id="fp-title">Set a new password</h2>
            <p className="fp-p">Use at least 6 characters.</p>
            <div className="fp-col">
              <div>
                <span className="fp-lbl">New password</span>
                <div className="fp-pw">
                  <input type={show ? 'text' : 'password'} className="fp-inp" style={{ paddingRight: 56 }} placeholder="New password"
                    autoComplete="new-password" autoFocus value={p1} onChange={(e) => { setP1(e.target.value); setMsg(''); }} />
                  <button type="button" className="fp-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                  </button>
                </div>
              </div>
              <label>
                <span className="fp-lbl">Confirm password</span>
                <input type={show ? 'text' : 'password'} className="fp-inp" placeholder="Repeat password" autoComplete="new-password"
                  value={p2} onChange={(e) => { setP2(e.target.value); setMsg(''); }} onKeyDown={onEnter} />
              </label>
            </div>
          </>
        )}

        {step === 4 && (
          <div className="fp-done">
            <div className="fp-tick">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 className="fp-h" id="fp-title">Password changed</h2>
            <p className="fp-p">You can now log in with your new password.</p>
          </div>
        )}

        <div className="fp-err" aria-live="polite">{msg}</div>

        <div className="fp-actions">
          <button type="button" className="fp-go" onClick={next} disabled={busy}>{busy ? 'Please wait...' : labels[step]}</button>
          {step < 4 && <button type="button" className="fp-ghost" onClick={back}>{step === 1 ? 'Cancel' : 'Back'}</button>}
        </div>
      </div>
    </div>
  );
}