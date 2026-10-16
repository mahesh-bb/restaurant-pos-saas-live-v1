import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function SuperAdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/super-admin/login', { username, password });
      localStorage.setItem('superAdminToken', res.data.token);
      navigate('/super-admin/dashboard', { replace: true });
    } catch (e) {
      setError(e.response?.data?.error || 'Login નિષ્ફળ');
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleLogin} noValidate>
        <h1>🛡️ Super Admin</h1>
        <p className="sub">બધા restaurants manage કરવા login કરો</p>
        <input placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} autoFocus />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
        <button type="submit" className="primary">Login</button>
        <p className="err-msg">{error || '\u00A0'}</p>
      </form>
    </div>
  );
}