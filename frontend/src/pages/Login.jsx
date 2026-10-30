import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import './Login.css';

export default function Login() {
  const params = useParams();
  const code = params.code || params.slug || ''; // empty on /login
  const navigate = useNavigate();
  const { login } = useAuth();

  const [restaurant, setRestaurant] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    if (!code) return;
    api.get('/auth/restaurant/' + code)
      .then((res) => setRestaurant(res.data.name))
      .catch((e) => { if (e.response?.status === 404) setNotFound(true); });
  }, [code]);

  const submit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError(code ? 'Enter your username and password.' : 'Enter your username, mobile number or email, and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const body = { username: username.trim(), password };
      if (code) body.restaurant_code = code;
      const res = await api.post('/auth/login', body);
      const { token, user } = res.data;

      if (user.role === 'superadmin') {
        localStorage.setItem('superAdminToken', token);
        navigate('/super-admin/dashboard');
        return;
      }

      login(token, user);
      localStorage.setItem('restaurantCode', user.restaurant_code || code);
      navigate(user.role === 'admin' ? '/dashboard' : '/order', { replace: true });
    } catch (ex) {
      setError(ex.response?.data?.error || 'Could not log in. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (notFound) {
    return (
      <div className="lg">
        <div className="lg-card">
          <div className="lg-word">in<b>print</b>order</div>
          <p className="lg-nf">Restaurant not found. Check the link or log in from the main page.</p>
          <Link to="/login" className="lg-go lg-linkbtn">Go to login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="lg">
      <form className="lg-card" onSubmit={submit} noValidate>
        <div className="lg-brand">
          <svg width="64" height="58" viewBox="0 2 96 88" role="img" aria-label="inprintorder logo">
            <path d="M26 18L31 12L36 18L41 12L46 18L51 12L56 18L61 12L66 18L70 14V56H26Z" fill="#F4A300" />
            <rect x="32" y="26" width="30" height="6" rx="3" fill="#4B1E4D" />
            <rect x="32" y="37" width="22" height="6" rx="3" fill="#4B1E4D" />
            <rect x="8" y="46" width="80" height="36" rx="9" fill="#4B1E4D" />
            <circle cx="23" cy="67" r="4.5" fill="#F4A300" />
            <rect x="58" y="63" width="22" height="8" rx="4" fill="#7E4A82" />
          </svg>
          <div className="lg-word">in<b>print</b>order</div>
          <div className="lg-tag">ORDER. PRINT. BILL.</div>
          {restaurant && <div className="lg-name">{restaurant}</div>}
        </div>

        <div className="lg-fields">
          <label>
            <span className="lg-sr">{code ? 'Username' : 'Username, mobile number or email'}</span>
            <input
              type="text"
              className="lg-inp"
              placeholder={code ? 'Username' : 'Username, mobile number or email'}
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(''); }}
            />
          </label>

          <div className="lg-pw">
            <label>
              <span className="lg-sr">Password</span>
              <input
                type={show ? 'text' : 'password'}
                className="lg-inp"
                placeholder="Password"
                autoComplete="current-password"
                style={{ paddingRight: 56 }}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
              />
            </label>
            <button type="button" className="lg-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18" /><path d="M10.6 6.1A10.8 10.8 0 0 1 12 6c5 0 9 4 10 6-.5 1-1.6 2.5-3.2 3.7" /><path d="M6.6 6.6C4.4 8 2.8 10.2 2 12c1 2 5 6 10 6 1.5 0 2.8-.3 4-.8" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
              )}
            </button>
          </div>
        </div>

        <div className="lg-err" aria-live="polite">{error}</div>

        <button type="submit" className="lg-go" disabled={busy}>{busy ? 'Please wait...' : 'Login'}</button>

        <div className="lg-forgot">
          <button type="button" className="lg-link" onClick={() => setForgot(true)}>Forgot your password?</button>
        </div>
      </form>

      {forgot && <ForgotPasswordModal restaurantCode={code} onClose={() => setForgot(false)} />}
    </div>
  );
}