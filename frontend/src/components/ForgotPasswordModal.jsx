import { useState } from 'react';
import api from '../api/axios';
import { FaEye, FaEyeSlash } from 'react-icons/fa6';

export default function ForgotPasswordModal({ onClose }) {
  const [step, setStep] = useState(1); // 1 = username, 2 = OTP + new password
  const [username, setUsername] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const sendOtp = async (e) => {
    e.preventDefault();
    if (!username.trim()) { setMsg('Username is required'); return; }
    setLoading(true);
    setMsg('');
    try {
      const res = await api.post('/auth/forgot-password', { username: username.trim() });
      setMaskedEmail(res.data.email);
      setStep(2);
      setMsg('');
    } catch (e) {
      setMsg(e.response?.data?.error || 'Failed to send OTP');
    }
    setLoading(false);
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    if (!otp.trim() || !newPassword || !confirmPassword) { setMsg('Please fill in all fields'); return; }
    if (newPassword !== confirmPassword) { setMsg('Passwords do not match'); return; }
    if (newPassword.length < 4) { setMsg('Password must be at least 4 characters long'); return; }

    setLoading(true);
    setMsg('');
    try {
      await api.post('/auth/reset-password', { username: username.trim(), otp: otp.trim(), newPassword });
      alert('Password reset successfully! Please log in with your new password');
      onClose();
    } catch (e) {
      setMsg(e.response?.data?.error || 'Failed to reset password');
    }
    setLoading(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 380 }}>
        <h3>🔑 Password Reset</h3>

        {step === 1 && (
          <form onSubmit={sendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ color: 'var(--mu)', fontSize: 14 }}>Enter your username. An OTP will be sent to your email.</p>
            <input placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} autoFocus />
            {msg && <p style={{ color: 'var(--er)', fontSize: 13 }}>{msg}</p>}
            <button type="submit" className="primary" disabled={loading}>
              {loading ? 'Sending...' : 'Send OTP'}
            </button>
            <button type="button" onClick={onClose}>Cancel</button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={resetPassword} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ color: 'var(--mu)', fontSize: 14 }}>OTP <b>{maskedEmail}</b> Sent to.</p>
            <input placeholder="6-digit OTP" value={otp} onChange={e => setOtp(e.target.value)} maxLength={6} />
           <div style={{ position: 'relative' }}>
  <input
    type={showNewPassword ? 'text' : 'password'}
    placeholder="New Password"
    value={newPassword}
    onChange={e => setNewPassword(e.target.value)}
    style={{ width: '100%', paddingRight: 36 }}
  />
  <span
    onClick={() => setShowNewPassword(!showNewPassword)}
    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: 'var(--mu)' }}
  >
    {showNewPassword ? <FaEyeSlash /> : <FaEye />}
  </span>
</div>

<div style={{ position: 'relative' }}>
  <input
    type={showConfirmPassword ? 'text' : 'password'}
    placeholder="Confirm Password"
    value={confirmPassword}
    onChange={e => setConfirmPassword(e.target.value)}
    style={{ width: '100%', paddingRight: 36 }}
  />
  <span
    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: 'var(--mu)' }}
  >
    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
  </span>
</div>
            {msg && <p style={{ color: 'var(--er)', fontSize: 13 }}>{msg}</p>}
            <button type="submit" className="primary" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password...'}
            </button>
            <button type="button" onClick={() => setStep(1)}>← Go Back</button>
          </form>
        )}
      </div>
    </div>
  );
}