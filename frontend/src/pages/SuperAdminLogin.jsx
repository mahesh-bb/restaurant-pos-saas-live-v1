import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { FaEye, FaEyeSlash } from 'react-icons/fa6';

export default function SuperAdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/super-admin/login', { username, password });
      localStorage.setItem('superAdminToken', res.data.token);
      navigate('/super-admin/dashboard', { replace: true });
    } catch (e) {
      console.log(e.response);
      setError(e.response?.data?.error || 'Login failed.');
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleLogin} noValidate>
        <h1>🛡️ Super Admin</h1>
        <p className="sub">Login to manage all restaurants.</p>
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
        <p className="err-msg">{error || '\u00A0'}</p>
      </form>
    </div>
  );
}