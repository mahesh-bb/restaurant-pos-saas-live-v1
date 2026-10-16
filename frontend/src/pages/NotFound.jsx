import { useNavigate } from 'react-router-dom';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', textAlign: 'center',
      padding: 16, background: '#f8fafc', fontFamily: 'sans-serif'
    }}>
      <div style={{ fontSize: 96, fontWeight: 800, color: '#6366f1', lineHeight: 1 }}>404</div>
      <h2 style={{ margin: '12px 0 8px', color: '#1e293b' }}>Page nathi malyu</h2>
      <p style={{ color: '#64748b', maxWidth: 360, marginBottom: 24 }}>
        Tame je page shodho cho te exist nathi athva move thai gayu che.
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          onClick={() => navigate(-1)}
          style={{ padding: '10px 20px', border: '1px solid #cbd5e1', background: '#fff', borderRadius: 8, cursor: 'pointer' }}
        >
          ← Pacha jao
        </button>
        <button
          onClick={() => navigate('/')}
          style={{ padding: '10px 20px', border: 'none', background: '#6366f1', color: '#fff', borderRadius: 8, cursor: 'pointer' }}
        >
          Home / Login
        </button>
      </div>
    </div>
  );
}