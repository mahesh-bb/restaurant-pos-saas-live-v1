import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import NotFound from './NotFound';
import { FaEye, FaEyeSlash } from 'react-icons/fa6';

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

  useEffect(() => {
    let alive = true;
    api.get(`/auth/restaurant/${encodeURIComponent(code)}`)
      .then(res => { if (alive) setRestaurant(res.data); })
      .catch(e => { if (alive && e.response?.status === 404) setInvalid(true); });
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
    try {
      const res = await api.post('/auth/login', { username, password, restaurant_code: code });
      login(res.data.token, res.data.user);
      localStorage.setItem('restaurantCode', code);
      setPassword('');
      navigate(res.data.user.role === 'admin' ? '/dashboard' : '/order', { replace: true });
    } catch (e) {
      setError(e.response?.data?.error || 'Login failed. Please try again.');
    }
  };

  if (invalid) return <NotFound />;

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleLogin} noValidate>
        <h1> 🍽️ InPOS</h1>
        {restaurant && <p className="sub">{restaurant.name}</p>}
        <input placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} autoFocus />
        <div style={{ position: 'relative' }}>
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={{ width: '100%', paddingRight: 36 }}
          />
          <span
            onClick={() => setShowPassword(!showPassword)}
            style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: 'var(--mu)' }}
          >
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </span>
        </div>
        <button type="submit" className="primary">Login</button>
        <p style={{ textAlign: 'center', marginTop: 8 }}>
          <span onClick={() => setShowForgot(true)} style={{ color: 'var(--pr)', cursor: 'pointer', fontSize: 13 }}>
            Forgot your password?
          </span>
        </p>
        <p className="err-msg">{error || '\u00A0'}</p>
      </form>
      {showForgot && <ForgotPasswordModal onClose={() => setShowForgot(false)} />}
    </div>
  );
}