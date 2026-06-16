import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { serverUsers as usersApi, servers as serversApi } from '../services/api';
import { Shield, UserPlus, UserMinus, Ban, X, RefreshCw, ListChecks } from 'lucide-react';

const t = {
  bg:        '#0a0a0a',
  surface:   '#111',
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
  sans:      "'Geist', 'Inter', system-ui, sans-serif",
  mono:      "'Geist Mono', 'Fira Code', monospace",
};

const TABS = [
  { key: 'ops',   label: 'Operators',    icon: Shield },
  { key: 'whitelist', label: 'Whitelist',    icon: ListChecks },
  { key: 'bans',  label: 'Bans',         icon: Ban },
];

function Btn({ children, onClick, variant = 'ghost', small, disabled }) {
  const variants = {
    ghost:  { bg: 'transparent',        border: t.borderMid, color: t.subtle, hoverBg: '#1a1a1a', hoverColor: t.text },
    danger: { bg: t.dangerBg,           border: t.dangerBorder, color: t.danger, hoverBg: '#2a0a0a', hoverColor: t.danger },
    primary:{ bg: t.text,               border: 'none',      color: '#0a0a0a', hoverBg: '#fff', hoverColor: '#0a0a0a' },
  };
  const v = variants[variant] || variants.ghost;
  return (
    <button onClick={onClick} disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '5px',
        height: small ? '28px' : '32px', padding: small ? '0 10px' : '0 12px',
        borderRadius: '6px', fontSize: small ? '11px' : '12px', fontWeight: '500',
        fontFamily: t.sans, cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        backgroundColor: v.bg, border: `1px solid ${v.border}`, color: v.color,
        letterSpacing: '-0.01em', transition: 'background 0.1s',
      }}
      onMouseEnter={e => { if (!disabled) { e.currentTarget.style.backgroundColor = v.hoverBg; e.currentTarget.style.color = v.hoverColor; }}}
      onMouseLeave={e => { if (!disabled) { e.currentTarget.style.backgroundColor = v.bg; e.currentTarget.style.color = v.color; }}}
    >{children}</button>
  );
}

function AddPlayerModal({ label, onAdd, onClose }) {
  const [name, setName] = useState('');

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        backgroundColor: t.surface, border: `1px solid ${t.borderMid}`,
        borderRadius: '12px', padding: '20px', width: '320px',
        fontFamily: t.sans,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '600', color: t.text }}>{label}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: t.muted, cursor: 'pointer', padding: '4px', borderRadius: '4px', display: 'flex' }}>
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '12px', color: t.subtle, marginBottom: '12px' }}>Enter the Minecraft player's username</p>

        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Player name"
          autoFocus
          onKeyDown={e => e.key === 'Enter' && name.trim() && onAdd(name.trim())}
          style={{
            width: '100%', padding: '8px 10px', borderRadius: '6px',
            border: `1px solid ${t.borderMid}`, backgroundColor: t.bg,
            color: t.text, fontSize: '13px', fontFamily: t.mono, outline: 'none',
            boxSizing: 'border-box', marginBottom: '16px',
          }}
        />

        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={onClose} style={{
            flex: 1, height: '34px', borderRadius: '6px', fontSize: '13px', fontWeight: '500',
            cursor: 'pointer', border: `1px solid ${t.borderMid}`, backgroundColor: 'transparent', color: t.subtle,
            fontFamily: t.sans,
          }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = t.bg; e.currentTarget.style.color = t.text; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = t.subtle; }}
          >Cancel</button>
          <button onClick={() => name.trim() && onAdd(name.trim())}
            disabled={!name.trim()}
            style={{
              flex: 1, height: '34px', borderRadius: '6px', fontSize: '13px', fontWeight: '500',
              cursor: name.trim() ? 'pointer' : 'not-allowed', border: 'none',
              backgroundColor: t.text, color: '#0a0a0a', fontFamily: t.sans,
              opacity: name.trim() ? 1 : 0.5,
            }}
          >Add</button>
        </div>
      </div>
    </div>
  );
}

export default function ServerUsers() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('ops');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [server, setServer] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const apis = {
    ops: usersApi.ops,
    whitelist: usersApi.whitelist,
    bans: usersApi.bans,
  };

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const [data, srv] = await Promise.all([
        apis[tab].list(id),
        serversApi.get(id).catch(() => null),
      ]);
      setItems(data || []);
      setServer(srv);
    } catch { setItems([]); }
    finally { setLoading(false); }
  }, [id, tab]);

  useEffect(() => { fetchList(); }, [fetchList]);

  const showMsg = (text, type = 'info') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 2500);
  };

  const handleAdd = async (player) => {
    try {
      await apis[tab].add(id, player);
      showMsg(`Added ${player} to ${tab}`);
      setShowAdd(false);
      fetchList();
    } catch (err) { showMsg(err.message, 'error'); }
  };

  const handleRemove = async (player) => {
    try {
      if (tab === 'bans') {
        await usersApi.bans.unban(id, player);
        showMsg(`Unbanned ${player}`);
      } else {
        await apis[tab].remove(id, player);
        showMsg(`Removed ${player} from ${tab}`);
      }
      fetchList();
    } catch (err) { showMsg(err.message, 'error'); }
  };

  const tabLabel = TABS.find(t => t.key === tab)?.label || tab;

  return (
    <div style={{ fontFamily: t.sans, color: t.text }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {feedback && (
        <div style={{
          position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 200,
          padding: '10px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: '500',
          backgroundColor: feedback.type === 'error' ? t.dangerBg : t.successBg,
          border: `1px solid ${feedback.type === 'error' ? t.dangerBorder : t.successBorder}`,
          color: feedback.type === 'error' ? t.danger : t.success,
          fontFamily: t.mono,
        }}>{feedback.text}</div>
      )}

      {showAdd && (
        <AddPlayerModal
          label={`Add to ${tabLabel}`}
          onAdd={handleAdd}
          onClose={() => setShowAdd(false)}
        />
      )}

      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: t.muted, marginBottom: '16px' }}>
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
        <span style={{ color: t.subtle }}>Users</span>
      </div>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <h1 style={{ fontSize: '20px', fontWeight: '600', letterSpacing: '-0.03em', margin: 0, color: t.text }}>
          Users &amp; Permissions
        </h1>
        <div style={{ display: 'flex', gap: '6px' }}>
          <Btn onClick={fetchList} disabled={loading}>
            <RefreshCw size={13} style={loading ? { animation: 'spin 1s linear infinite' } : {}} /> Refresh
          </Btn>
          {tab !== 'bans' && (
            <Btn onClick={() => setShowAdd(true)} variant="primary">
              <UserPlus size={13} /> Add {tab === 'ops' ? 'Operator' : 'Player'}
            </Btn>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '16px', borderBottom: `1px solid ${t.border}`, paddingBottom: '0' }}>
        {TABS.map(tabItem => {
          const Icon = tabItem.icon;
          return (
            <button key={tabItem.key} onClick={() => setTab(tabItem.key)}
              style={{
                padding: '8px 14px', fontSize: '12px', fontWeight: '500',
                fontFamily: t.sans, cursor: 'pointer',
                backgroundColor: tab === tabItem.key ? t.surface : 'transparent',
                border: 'none', borderBottom: tab === tabItem.key ? `2px solid ${t.text}` : '2px solid transparent',
                color: tab === tabItem.key ? t.text : t.muted, marginBottom: '-1px',
                transition: 'color 0.1s, border-color 0.1s',
                display: 'flex', alignItems: 'center', gap: '6px',
              }}
            >
              <Icon size={13} /> {tabItem.label}
            </button>
          );
        })}
      </div>

      {/* List */}
      {loading ? (
        <div style={{ padding: '40px 0', textAlign: 'center', color: t.muted, fontSize: '13px' }}>Loading…</div>
      ) : items.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '40px 0', color: t.muted, fontSize: '13px',
          border: `1px dashed ${t.border}`, borderRadius: '10px',
        }}>
          {tab === 'ops' && <Shield size={28} style={{ opacity: 0.3, marginBottom: '12px' }} />}
          {tab === 'whitelist' && <ListChecks size={28} style={{ opacity: 0.3, marginBottom: '12px' }} />}
          {tab === 'bans' && <Ban size={28} style={{ opacity: 0.3, marginBottom: '12px' }} />}
          <p style={{ margin: '0 0 4px' }}>
            {tab === 'ops' && 'No operators'}
            {tab === 'whitelist' && 'No whitelisted players'}
            {tab === 'bans' && 'No banned players'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {items.map(item => (
            <div key={item.name || item.uuid || Math.random()} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '10px 14px', borderRadius: '8px',
              backgroundColor: t.surface, border: `1px solid ${t.border}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: '28px', height: '28px', borderRadius: '50%',
                  backgroundColor: tab === 'bans' ? '#ef4444' : '#22c55e',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '11px', fontWeight: '600', color: '#0a0a0a', flexShrink: 0,
                }}>
                  {(item.name || '?')[0].toUpperCase()}
                </div>
                <div>
                  <span style={{ fontSize: '13px', fontWeight: '500', color: t.text, fontFamily: t.mono }}>
                    {item.name}
                  </span>
                  {item.level !== undefined && (
                    <span style={{ fontSize: '11px', color: t.muted, marginLeft: '8px' }}>
                      Level {item.level}
                    </span>
                  )}
                  {item.reason && (
                    <span style={{ fontSize: '11px', color: t.muted, marginLeft: '8px', display: 'block' }}>
                      {item.reason}
                    </span>
                  )}
                </div>
              </div>

              <Btn small variant={tab === 'bans' ? 'primary' : 'danger'} onClick={() => handleRemove(item.name)}>
                {tab === 'bans' ? <><UserPlus size={11} /> Unban</> : <><UserMinus size={11} /> Remove</>}
              </Btn>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
