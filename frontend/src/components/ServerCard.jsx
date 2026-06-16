import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Terminal, Loader, Copy, Check } from 'lucide-react';

const t = {
  bg:          '#0a0a0a',
  surface:     '#111',
  surfaceHov:  '#141414',
  border:      '#1a1a1a',
  borderMid:   '#2e2e2e',
  text:        '#ededed',
  muted:       '#555',
  subtle:      '#888',
  success:     '#22c55e',
  successBg:   '#0d1f13',
  successBorder:'#14532d',
  danger:      '#ef4444',
  dangerBg:    '#1a0808',
  warning:     '#f59e0b',
  warningBg:   '#1c1407',
  sans:        "'Geist', 'Inter', system-ui, sans-serif",
  mono:        "'Geist Mono', 'Fira Code', monospace",
};

// ── Status badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status, running }) {
  let label = status || (running ? 'online' : 'offline');
  let color, bg, border;

  if (running || status === 'online' || status === 'running') {
    label = 'Online'; color = t.success; bg = t.successBg; border = t.successBorder;
  } else if (status === 'starting') {
    label = 'Starting'; color = t.warning; bg = t.warningBg; border = '#422006';
  } else if (status === 'stopping') {
    label = 'Stopping'; color = t.warning; bg = t.warningBg; border = '#422006';
  } else if (status === 'installing') {
    label = 'Installing'; color = t.subtle; bg = '#111'; border = t.border;
  } else {
    label = 'Offline'; color = t.muted; bg = 'transparent'; border = t.border;
  }

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      fontSize: '11px',
      fontWeight: '500',
      color,
      backgroundColor: bg,
      border: `1px solid ${border}`,
      borderRadius: '99px',
      padding: '2px 8px',
      letterSpacing: '0.01em',
    }}>
      <span style={{
        width: '5px', height: '5px',
        borderRadius: '50%',
        backgroundColor: color,
        flexShrink: 0,
        ...(running ? { boxShadow: `0 0 0 2px ${t.successBg}` } : {}),
      }} />
      {label}
    </span>
  );
}

// ── Btn helpers ───────────────────────────────────────────────────────────────

function Btn({ onClick, disabled, children, variant = 'ghost', style: extraStyle = {} }) {
  const base = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    height: '28px',
    padding: '0 10px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '500',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    transition: 'background 0.1s, border-color 0.1s',
    fontFamily: t.sans,
    letterSpacing: '-0.01em',
    border: `1px solid ${t.borderMid}`,
    backgroundColor: 'transparent',
    color: t.subtle,
    ...extraStyle,
  };

  if (variant === 'primary') {
    base.backgroundColor = t.text;
    base.color = '#0a0a0a';
    base.border = 'none';
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={base}
      onMouseEnter={e => {
        if (disabled) return;
        e.currentTarget.style.backgroundColor = variant === 'primary' ? '#fff' : '#1a1a1a';
        e.currentTarget.style.color = variant === 'primary' ? '#0a0a0a' : t.text;
      }}
      onMouseLeave={e => {
        e.currentTarget.style.backgroundColor = variant === 'primary' ? t.text : 'transparent';
        e.currentTarget.style.color = variant === 'primary' ? '#0a0a0a' : t.subtle;
      }}
    >
      {children}
    </button>
  );
}

// ── ServerCard ────────────────────────────────────────────────────────────────

export default function ServerCard({ server, localIp, publicIp, onStart, onStop, onRestart }) {
  const [copied, setCopied] = useState(null);

  const isInstalling = server.status === 'installing' || server.installing;
  const serverAddress = localIp ? `${localIp}:${server.port}` : null;
  const wanAddress = publicIp ? `${publicIp}:${server.port}` : null;

  const copyAddress = (addr) => {
    if (!addr) return;
    navigator.clipboard.writeText(addr);
    setCopied(addr);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div style={{
      position: 'relative',
      backgroundColor: t.surface,
      border: `1px solid ${t.border}`,
      borderRadius: '10px',
      padding: '16px',
      fontFamily: t.sans,
      transition: 'border-color 0.15s',
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = t.borderMid}
      onMouseLeave={e => e.currentTarget.style.borderColor = t.border}
    >
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Installing overlay */}
      {isInstalling && (
        <div style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '10px',
          backgroundColor: 'rgba(17,17,17,0.85)',
          backdropFilter: 'blur(4px)',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
        }}>
          <Loader size={18} strokeWidth={2} style={{ animation: 'spin 1s linear infinite', color: t.subtle }} />
          <p style={{ fontSize: '13px', color: t.subtle, margin: 0 }}>Installing…</p>
          <Link to={`/servers/${server.id}/console`} style={{ fontSize: '12px', color: t.muted, textDecoration: 'none' }}>
            View progress →
          </Link>
        </div>
      )}

      {/* Content */}
      <div style={{ opacity: isInstalling ? 0.2 : 1, pointerEvents: isInstalling ? 'none' : 'auto' }}>

        {/* Name + badges */}
        <div style={{ marginBottom: '12px' }}>
          <Link
            to={`/servers/${server.id}`}
            style={{
              fontSize: '14px',
              fontWeight: '500',
              color: t.text,
              textDecoration: 'none',
              letterSpacing: '-0.02em',
              display: 'block',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              marginBottom: '8px',
            }}
          >
            {server.name}
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <StatusBadge status={server.status} running={server.running} />
            <span style={{ fontSize: '11px', color: t.muted, fontFamily: t.mono }}>{server.ram} MB</span>
            {server.version && (
              <span style={{ fontSize: '11px', color: t.muted, fontFamily: t.mono }}>v{server.version}</span>
            )}
          </div>
        </div>

        {/* Address */}
        {serverAddress && (
          <div style={{ marginBottom: '12px' }}>
            <div
              onClick={() => copyAddress(serverAddress)}
              title="Click to copy LAN address"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 10px',
                borderRadius: '6px',
                backgroundColor: '#0d0d0d',
                border: `1px solid ${t.border}`,
                cursor: 'pointer',
                transition: 'border-color 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = t.borderMid}
              onMouseLeave={e => e.currentTarget.style.borderColor = t.border}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '10px', color: t.muted, fontWeight: '500', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '3px' }}>
                  LAN
                </div>
                <code style={{ fontSize: '12px', fontFamily: t.mono, color: t.text, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {serverAddress}
                </code>
              </div>
              <div style={{ flexShrink: 0, marginLeft: '8px', color: t.muted }}>
                {copied === serverAddress ? <Check size={13} color={t.success} /> : <Copy size={13} />}
              </div>
            </div>
            {wanAddress && (
              <div
                onClick={() => copyAddress(wanAddress)}
                title="Click to copy WAN address"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  backgroundColor: '#0d0d0d',
                  border: `1px solid ${t.border}`,
                  marginTop: '6px',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = t.borderMid}
                onMouseLeave={e => e.currentTarget.style.borderColor = t.border}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '10px', color: t.muted, fontWeight: '500', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '3px' }}>
                    WAN
                  </div>
                  <code style={{ fontSize: '12px', fontFamily: t.mono, color: t.muted, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {wanAddress}
                  </code>
                </div>
                <div style={{ flexShrink: 0, marginLeft: '8px', color: t.muted }}>
                  {copied === wanAddress ? <Check size={13} color={t.success} /> : <Copy size={13} />}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {server.running ? (
            <>
              <Btn onClick={() => onStop(server.id)} style={{ flex: 1 }}>Stop</Btn>
              <Btn onClick={() => onRestart(server.id)} style={{ flex: 1 }}>Restart</Btn>
            </>
          ) : (
            <Btn onClick={() => onStart(server.id)} variant="primary" disabled={isInstalling} style={{ flex: 1 }}>
              Start
            </Btn>
          )}
          <Link
            to={`/servers/${server.id}/console`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              border: `1px solid ${t.borderMid}`,
              color: t.muted,
              textDecoration: 'none',
              flexShrink: 0,
              transition: 'background 0.1s, color 0.1s',
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#1a1a1a'; e.currentTarget.style.color = t.text; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = t.muted; }}
          >
            <Terminal size={13} strokeWidth={1.5} />
          </Link>
        </div>

      </div>
    </div>
  );
}