import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import NotFound from './NotFound';
import { FaEye, FaEyeSlash } from 'react-icons/fa6';
import './Login.css';

function Logo() {
  return (
    <svg width="64" height="58" viewBox="0 2 96 88" role="img" aria-label="inprintorder logo">
      <path d="M26 18L31 12L36 18L41 12L46 18L51 12L56 18L61 12L66 18L70 14V56H26Z" fill="#F4A300" />
      <rect x="32" y="26" width="30" height="6" rx="3" fill="#4B1E4D" />
      <rect x="32" y="37" width="22" height="6" rx="3" fill="#4B1E4D" />
      <rect x="8" y="46" width="80" height="36" rx="9" fill="#4B1E4D" />
      <circle cx="23" cy="67" r="4.5" fill="#F4A300" />
      <rect x="58" y="63" width="22" height="8" rx="4" fill="#7E4A82" />
    </svg>
  );
}

export default function Login() {
  const { code } = useParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [restaurant, setRestaurant] = useState(null);
  const [invalid, setInvalid] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    api.get(`/auth/restaurant/${encodeURIComponent(code)}`)
      .then((res) => { if (alive) setRestaurant(res.data); })
      .catch((e) => { if (alive && e.response?.status === 404) setInvalid(true); });
    return () => { alive = false; };
  }, [code]);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!username.trim() && !password.trim()) {
      setError('Please enter both username and password');
      return;
    }
    if (!username.trim()) {
      setError('Please enter your username');
      return;
    }
    if (!password.trim()) {
      setError('Please enter your password');
      return;
    }

    setError('');
    setBusy(true);
    try {
      const res = await api.post('/auth/login', { username, password, restaurant_code: code });
      login(res.data.token, res.data.user);
      localStorage.setItem('restaurantCode', code);
      setPassword('');
      navigate(res.data.user.role === 'admin' ? '/dashboard' : '/order', { replace: true });
    } catch (ex) {
      setError(ex.response?.data?.error || 'Login failed. Please try again.');
      setBusy(false);
    }
  };

  if (invalid) return <NotFound />;

  return (
    <div className="lg">
      <form className="lg-card" onSubmit={handleLogin} noValidate>
        <div className="lg-brand">
          <Logo />
          <div className="lg-word">in<b>print</b>order</div>
          <div className="lg-tag">ORDER. PRINT. BILL.</div>
          {restaurant && <div className="lg-rest">{restaurant.name}</div>}
        </div>

        <div className="lg-fields">
          <label>
            <span className="lg-sr">Username</span>
            <input
              type="text"
              className="lg-input"
              placeholder="Username"
              autoComplete="username"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(''); }}
              autoFocus
            />
          </label>

          <div className="lg-pw">
            <label>
              <span className="lg-sr">Password</span>
              <input
                type={showPassword ? 'text' : 'password'}
                className="lg-input lg-input-pw"
                placeholder="Password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
              />
            </label>
            <button
              type="button"
              className="lg-eye"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>
        </div>

        <div className="lg-err" role="alert" aria-live="polite">{error}</div>

        <button type="submit" className="lg-login" disabled={busy}>{busy ? 'Signing in...' : 'Login'}</button>

        <div className="lg-forgot-row">
          <button type="button" className="lg-forgot" onClick={() => setShowForgot(true)}>
            Forgot your password?
          </button>
        </div>
      </form>

      {showForgot && <ForgotPasswordModal onClose={() => setShowForgot(false)} />}
    </div>
  );
}