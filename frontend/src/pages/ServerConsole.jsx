import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { servers as serversApi } from '../services/api';
import { Loader, Play, Terminal } from 'lucide-react';

const t = {
  bg:        '#0a0a0a',
  surface:   '#111',
  terminal:  '#0d0d0d',
  border:    '#1a1a1a',
  borderMid: '#2e2e2e',
  text:      '#ededed',
  muted:     '#555',
  subtle:    '#888',
  success:   '#22c55e',
  successBg: '#0d1f13',
  successBorder: '#14532d',
  danger:    '#ef4444',
  dangerBg:  '#1a0808',
  dangerBorder: '#3d1414',
  warning:   '#f59e0b',
  accent:    '#ededed',
  sans:      "'Geist', 'Inter', system-ui, sans-serif",
  mono:      "'Geist Mono', 'Fira Code', 'Consolas', monospace",
};

// ── Log line coloring ─────────────────────────────────────────────────────────

function logColor(msg, isError) {
  if (isError || msg?.startsWith('Error')) return t.danger;
  if (msg?.includes('complete') || msg?.includes('ready')) return t.success;
  if (msg?.startsWith('>')) return t.accent;
  if (msg?.toLowerCase().includes('error')) return t.danger;
  if (msg?.includes('WARN')) return t.warning;
  if (msg?.startsWith('Downloading...') || msg?.startsWith('Downloading')) return '#60a5fa';
  return '#a3a3a3';
}

// ── Console header bar ────────────────────────────────────────────────────────

function ConsoleBar({ left, right }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 16px', height: '40px', borderBottom: `1px solid ${t.border}`,
      backgroundColor: t.surface, flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>{left}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>{right}</div>
    </div>
  );
}

// ── Install progress panel ────────────────────────────────────────────────────

function InstallProgress({ serverId, onStart, showStart }) {
  const [logs, setLogs]   = useState([]);
  const [done, setDone]   = useState(false);
  const [error, setError] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    let src;
    try {
      src = new EventSource(serversApi.installProgressUrl(serverId));
      src.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (data.type === 'done') {
            setDone(true);
            if (data.message?.includes('failed')) setError(true);
            src.close();
            return;
          }
          setLogs(prev => [...prev, data].slice(-500));
        } catch {}
      };
      src.onerror = () => {};
    } catch {}
    return () => src?.close();
  }, [serverId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [logs]);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: t.surface, border: `1px solid ${t.border}`, borderRadius: '10px', overflow: 'hidden' }}>
      <ConsoleBar
        left={<>
          <span style={{ fontSize: '12px', fontWeight: '500', color: t.subtle }}>Deployment Log</span>
          {!done && <Loader size={12} strokeWidth={2} style={{ animation: 'spin 1s linear infinite', color: t.subtle }} />}
        </>}
        right={<span style={{ fontSize: '11px', color: t.muted, fontFamily: t.mono }}>{logs.length} lines</span>}
      />

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', backgroundColor: t.terminal, fontFamily: t.mono, fontSize: '12px', lineHeight: '1.7' }}>
        {logs.map((log, i) => (
          <div key={i} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            <span style={{ color: t.muted }}>[{new Date(log.timestamp).toLocaleTimeString()}]</span>
            {' '}
            <span style={{ color: logColor(log.message, error) }}>{log.message}</span>
          </div>
        ))}

        {done && (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{
              padding: '10px 12px', borderRadius: '6px', fontSize: '12px', fontFamily: t.sans,
              backgroundColor: error ? t.dangerBg : t.successBg,
              border: `1px solid ${error ? t.dangerBorder : t.successBorder}`,
              color: error ? t.danger : t.success,
            }}>
              {error ? 'Installation failed.' : 'Deployment complete.'}
            </div>
            {showStart && !error && (
              <button onClick={onStart} style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                height: '32px', padding: '0 14px', borderRadius: '6px',
                fontSize: '13px', fontWeight: '500', cursor: 'pointer',
                backgroundColor: t.text, color: '#0a0a0a', border: 'none',
                fontFamily: t.sans, letterSpacing: '-0.01em', alignSelf: 'flex-start',
              }}>
                <Play size={13} strokeWidth={2} /> Start Server
              </button>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

// ── Main console ──────────────────────────────────────────────────────────────

export default function ServerConsole() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [logs, setLogs]           = useState([]);
  const [command, setCommand]     = useState('');
  const [server, setServer]       = useState(null);
  const [installing, setInstalling]   = useState(false);
  const [installDone, setInstallDone] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [autoScroll, setAutoScroll]   = useState(true);
  const bottomRef = useRef(null);

  const loadServer = async () => {
    try {
      const s = await serversApi.get(id);
      setServer(s);
      if (s.status === 'installing' || s.installing) { setInstalling(true);  setInstallDone(false); }
      else if (s.installDone)                         { setInstallDone(true); setInstalling(false);  }
      else                                            { setInstalling(false); setInstallDone(false); }
    } catch { navigate('/servers'); }
    finally  { setInitialLoad(false); }
  };

  useEffect(() => { loadServer(); }, [id]);

  useEffect(() => {
    if (installing || installDone || !server?.running) return;
    const token = localStorage.getItem('token');
    const src = new EventSource(`/api/servers/${id}/console?token=${token}`);
    src.onmessage = (e) => {
      try { const d = JSON.parse(e.data); setLogs(prev => [...prev, d].slice(-1000)); } catch {}
    };
    src.onerror = () => {};
    return () => src.close();
  }, [id, installing, installDone, server?.running]);

  useEffect(() => {
    if (autoScroll) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs, autoScroll]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!command.trim()) return;
    try { await serversApi.command(id, command.trim()); setCommand(''); } catch {}
  };

  const handleScroll = (e) => {
    const el = e.target;
    setAutoScroll(el.scrollHeight - el.scrollTop - el.clientHeight < 50);
  };

  const handleStart = async () => {
    try {
      await serversApi.start(id);
      setInstallDone(false);
      const s = await serversApi.get(id);
      setServer(s);
    } catch (err) { alert(err.message); }
  };

  if (initialLoad) return null;

  const showInstallView = installing || (installDone && !server?.running);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 8rem)', fontFamily: t.sans, color: t.text }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: t.muted, marginBottom: '16px', flexShrink: 0 }}>
        <Link to="/servers" style={{ color: t.muted, textDecoration: 'none' }}
          onMouseEnter={e => e.currentTarget.style.color = t.text}
          onMouseLeave={e => e.currentTarget.style.color = t.muted}
        >Servers</Link>
        <span style={{ color: t.border }}>/</span>
        <Link to={`/servers/${id}`} style={{ color: t.muted, textDecoration: 'none' }}
          onMouseEnter={e => e.currentTarget.style.color = t.text}
          onMouseLeave={e => e.currentTarget.style.color = t.muted}
        >{server?.name || '…'}</Link>
        <span style={{ color: t.border }}>/</span>
        <span style={{ color: t.subtle }}>Console</span>
      </div>

      {/* Install view */}
      {showInstallView ? (
        <InstallProgress serverId={id} onStart={handleStart} showStart={installDone && !server?.running} />
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: t.surface, border: `1px solid ${t.border}`, borderRadius: '10px', overflow: 'hidden' }}>

          {/* Console header */}
          <ConsoleBar
            left={<>
              <Terminal size={13} strokeWidth={1.5} color={t.muted} />
              <span style={{ fontSize: '12px', fontWeight: '500', color: t.subtle }}>Console</span>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '5px',
                fontSize: '11px', color: server?.running ? t.success : t.muted,
                fontFamily: t.mono,
              }}>
                <span style={{ width: '5px', height: '5px', borderRadius: '50%', backgroundColor: server?.running ? t.success : t.muted }} />
                {server?.running ? 'Connected' : 'Offline'}
              </span>
            </>}
            right={<span style={{ fontSize: '11px', color: t.muted, fontFamily: t.mono }}>{logs.length} lines</span>}
          />

          {/* Log output */}
          <div
            style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', backgroundColor: t.terminal, fontFamily: t.mono, fontSize: '12px', lineHeight: '1.7' }}
            onScroll={handleScroll}
          >
            {logs.length === 0 && (
              <span style={{ color: t.muted, fontStyle: 'italic' }}>
                {server?.running ? 'Waiting for output…' : 'Server is offline. Start the server to see logs.'}
              </span>
            )}
            {logs.map((log, i) => (
              <div key={i} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                <span style={{ color: t.muted }}>[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                {' '}
                <span style={{ color: logColor(log.message, false) }}>{log.message}</span>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Command input */}
          <div style={{ borderTop: `1px solid ${t.border}`, padding: '10px 12px', backgroundColor: t.surface, flexShrink: 0 }}>
            <form onSubmit={handleSend} style={{ display: 'flex', gap: '8px' }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', backgroundColor: t.terminal, border: `1px solid ${t.borderMid}`, borderRadius: '6px', padding: '0 10px', gap: '8px' }}>
                <span style={{ color: t.muted, fontFamily: t.mono, fontSize: '13px', flexShrink: 0 }}>{'>'}</span>
                <input
                  type="text"
                  value={command}
                  onChange={e => setCommand(e.target.value)}
                  placeholder={server?.running ? 'Enter command…' : 'Server is offline'}
                  disabled={!server?.running}
                  style={{
                    flex: 1, background: 'none', border: 'none', outline: 'none',
                    fontFamily: t.mono, fontSize: '12px', color: t.text,
                    padding: '8px 0',
                    opacity: server?.running ? 1 : 0.4,
                  }}
                />
              </div>
              <button
                type="submit"
                disabled={!server?.running || !command.trim()}
                style={{
                  height: '36px', padding: '0 16px', borderRadius: '6px',
                  fontSize: '13px', fontWeight: '500', fontFamily: t.sans,
                  cursor: (!server?.running || !command.trim()) ? 'not-allowed' : 'pointer',
                  opacity: (!server?.running || !command.trim()) ? 0.4 : 1,
                  backgroundColor: t.text, color: '#0a0a0a', border: 'none',
                  letterSpacing: '-0.01em',
                }}
              >
                Send
              </button>
            </form>
          </div>

        </div>
      )}
    </div>
  );
} 