import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader } from 'lucide-react';
import { auth } from '../services/api';

const t = {
  bg:       '#0a0a0a',
  surface:  '#111',
  border:   '#1a1a1a',
  borderMid:'#2e2e2e',
  text:     '#ededed',
  muted:    '#555',
  subtle:   '#888',
  danger:   '#ef4444',
  dangerBg: '#1a0808',
  dangerBorder: '#3d1414',
  sans:     "'Geist', 'Inter', system-ui, sans-serif",
  mono:     "'Geist Mono', 'Fira Code', monospace",
};

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const navigate = useNavigate();

  if (localStorage.getItem('token')) {
    navigate('/');
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await auth.login(username, password);
      localStorage.setItem('token', data.token);
      localStorage.setItem('username', data.username);
      navigate('/');
    } catch {
      setError('Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: t.bg,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      fontFamily: t.sans,
    }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      <div style={{ width: '100%', maxWidth: '340px' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            border: `1px solid ${t.border}`,
            backgroundColor: t.surface,
            marginBottom: '16px',
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={t.subtle} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
            </svg>
          </div>
          <h1 style={{ fontSize: '16px', fontWeight: '600', letterSpacing: '-0.03em', color: t.text, margin: 0 }}>
            Ender<span style={{ color: t.muted, fontWeight: 400 }}>Panel</span>
          </h1>
          <p style={{ fontSize: '13px', color: t.muted, marginTop: '5px' }}>Minecraft Server Management</p>
        </div>

        {/* Card */}
        <div style={{
          backgroundColor: t.surface,
          border: `1px solid ${t.border}`,
          borderRadius: '12px',
          overflow: 'hidden',
        }}>
          {/* Card header */}
          <div style={{
            padding: '18px 20px 16px',
            borderBottom: `1px solid ${t.border}`,
          }}>
            <p style={{ fontSize: '14px', fontWeight: '500', color: t.text, margin: 0, letterSpacing: '-0.02em' }}>Sign in</p>
            <p style={{ fontSize: '12px', color: t.muted, marginTop: '3px' }}>Enter your credentials to continue</p>
          </div>

          {/* Card body */}
          <form onSubmit={handleSubmit} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>

            {error && (
              <div style={{
                backgroundColor: t.dangerBg,
                border: `1px solid ${t.dangerBorder}`,
                borderRadius: '6px',
                padding: '9px 12px',
                fontSize: '13px',
                color: t.danger,
              }}>
                {error}
              </div>
            )}

            {/* Username */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12px', fontWeight: '500', color: t.subtle, letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="admin"
                required
                autoFocus
                style={{
                  backgroundColor: '#0d0d0d',
                  border: `1px solid ${t.borderMid}`,
                  borderRadius: '6px',
                  color: t.text,
                  fontSize: '13px',
                  padding: '0 12px',
                  height: '34px',
                  outline: 'none',
                  fontFamily: t.sans,
                  boxSizing: 'border-box',
                  width: '100%',
                  transition: 'border-color 0.15s',
                }}
                onFocus={e => e.target.style.borderColor = '#444'}
                onBlur={e => e.target.style.borderColor = t.borderMid}
              />
            </div>

            {/* Password */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12px', fontWeight: '500', color: t.subtle, letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={{
                  backgroundColor: '#0d0d0d',
                  border: `1px solid ${t.borderMid}`,
                  borderRadius: '6px',
                  color: t.text,
                  fontSize: '13px',
                  padding: '0 12px',
                  height: '34px',
                  outline: 'none',
                  fontFamily: t.sans,
                  boxSizing: 'border-box',
                  width: '100%',
                  transition: 'border-color 0.15s',
                }}
                onFocus={e => e.target.style.borderColor = '#444'}
                onBlur={e => e.target.style.borderColor = t.borderMid}
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                height: '34px',
                backgroundColor: t.text,
                color: '#0a0a0a',
                border: 'none',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '500',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                letterSpacing: '-0.01em',
                fontFamily: t.sans,
                marginTop: '4px',
                transition: 'background 0.15s, opacity 0.15s',
              }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.backgroundColor = '#fff'; }}
              onMouseLeave={e => { if (!loading) e.currentTarget.style.backgroundColor = t.text; }}
            >
              {loading ? (
                <>
                  <Loader size={13} strokeWidth={2} style={{ animation: 'spin 1s linear infinite' }} />
                  Signing in…
                </>
              ) : 'Sign in'}
            </button>

          </form>
        </div>

        <p style={{ textAlign: 'center', fontSize: '12px', color: t.muted, marginTop: '20px' }}>
          EnderPanel — Minecraft Server Manager
        </p>
      </div>
    </div>
  );
}