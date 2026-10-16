import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import { FaEye, FaEyeSlash } from 'react-icons/fa6';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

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
      const res = await api.post('/auth/login', { username, password });
      login(res.data.token, res.data.user);
      setPassword(''); // password ને memory માંથી clear કરવું
      navigate(res.data.user.role === 'admin' ? '/dashboard' : '/order', { replace: true });
    } catch (e) {
      setError(e.response?.data?.error || 'Login failed. Please try again.');
    }
  };

return (
  <div className="login-page">
    <form className="login-card" onSubmit={handleLogin} noValidate>
      <h1> 🍽️ InPOS</h1>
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