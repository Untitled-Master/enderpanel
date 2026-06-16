import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { settings as settingsApi, servers as serversApi } from '../services/api';
import { Save, RotateCcw, AlertTriangle, Check, Loader } from 'lucide-react';

const t = {
  bg:           '#0a0a0a',
  surface:      '#111',
  surface2:     '#0d0d0d',
  border:       '#1a1a1a',
  borderMid:    '#2e2e2e',
  text:         '#ededed',
  muted:        '#555',
  subtle:       '#888',
  success:      '#22c55e',
  successBg:    '#0d1f13',
  successBorder:'#14532d',
  danger:       '#ef4444',
  dangerBg:     '#1a0808',
  dangerBorder: '#3d1414',
  warning:      '#f59e0b',
  warningBg:    '#1c1407',
  warningBorder:'#422006',
  sans:         "'Geist', 'Inter', system-ui, sans-serif",
  mono:         "'Geist Mono', 'Fira Code', monospace",
};

const GROUPS = [
  {
    key: 'resources',
    label: 'Resources',
    base: true,
    fields: [
      { key: 'ram',  label: 'RAM',  type: 'number', min: 512,  max: 32768, desc: 'Memory allocated to the JVM (MB)', unit: 'MB' },
      { key: 'port', label: 'Port', type: 'number', min: 1024, max: 65535, desc: 'TCP port for incoming connections' },
    ],
  },
  {
    key: 'performance',
    label: 'Performance',
    fields: [
      { key: 'view-distance',                    label: 'View Distance',         type: 'number', min: 3,   max: 32,       desc: 'Chunk render distance for players', unit: 'chunks' },
      { key: 'max-tick-time',                    label: 'Max Tick Time',          type: 'number', min: 1000,max: 600000,  desc: 'Watchdog threshold before crash', unit: 'ms' },
      { key: 'network-compression-threshold',    label: 'Network Compression',    type: 'number', min: -1,  max: 4096,    desc: '-1 = disabled, 256 = default' },
      { key: 'entity-broadcast-range-percentage',label: 'Entity Range',           type: 'number', min: 10,  max: 1000,    desc: 'Percentage of entity tracking range', unit: '%' },
    ],
  },
  {
    key: 'gameplay',
    label: 'Gameplay',
    fields: [
      { key: 'difficulty',       label: 'Difficulty',       type: 'select', options: ['peaceful','easy','normal','hard'],                  desc: 'World difficulty' },
      { key: 'gamemode',         label: 'Default Gamemode', type: 'select', options: ['survival','creative','adventure','spectator'],       desc: 'Gamemode for new players' },
      { key: 'spawn-protection', label: 'Spawn Protection', type: 'number', min: 0, max: 64,                                              desc: 'Block radius around spawn (0 = off)' },
      { key: 'pvp',              label: 'PVP',              type: 'toggle', desc: 'Allow player vs. player damage' },
      { key: 'hardcore',         label: 'Hardcore Mode',    type: 'toggle', desc: 'Players are banned on death' },
      { key: 'allow-flight',     label: 'Allow Flight',     type: 'toggle', desc: 'Permit flying without cheats' },
    ],
  },
  {
    key: 'players',
    label: 'Players',
    fields: [
      { key: 'max-players',          label: 'Max Players',        type: 'number', min: 1, max: 1000, desc: 'Concurrent player limit' },
      { key: 'player-idle-timeout',  label: 'Idle Timeout',       type: 'number', min: 0, max: 1440, desc: 'Kick after N minutes idle (0 = off)', unit: 'min' },
      { key: 'op-permission-level',  label: 'OP Level',           type: 'select', options: [1,2,3,4], desc: '1 = spawn bypass · 4 = full access' },
      { key: 'white-list',           label: 'Whitelist',          type: 'toggle', desc: 'Only whitelisted players can join' },
      { key: 'enforce-whitelist',    label: 'Enforce Whitelist',  type: 'toggle', desc: 'Kick non-whitelisted players on reload' },
    ],
  },
  {
    key: 'world',
    label: 'World',
    fields: [
      { key: 'level-name',           label: 'World Folder',        type: 'text',   desc: 'Name of the world directory' },
      { key: 'level-seed',           label: 'Seed',                type: 'text',   desc: 'World generation seed (blank = random)' },
      { key: 'max-world-size',       label: 'Max World Size',      type: 'number', min: 4096, max: 29999984, desc: 'World border radius in blocks' },
      { key: 'generate-structures',  label: 'Generate Structures', type: 'toggle', desc: 'Spawn villages, temples, etc.' },
      { key: 'allow-nether',         label: 'Allow Nether',        type: 'toggle', desc: 'Enable the Nether dimension' },
    ],
  },
  {
    key: 'server',
    label: 'Server',
    fields: [
      { key: 'motd',                        label: 'MOTD',                    type: 'text',   desc: 'Message shown in the multiplayer server list' },
      { key: 'enable-command-block',        label: 'Command Blocks',          type: 'toggle', desc: 'Enable command block execution' },
      { key: 'enable-status',               label: 'Show in Server List',     type: 'toggle', desc: 'Respond to server list pings' },
      { key: 'enforce-secure-profile',      label: 'Enforce Secure Profile',  type: 'toggle', desc: 'Require Mojang-signed chat (1.19+)' },
      { key: 'max-chained-neighbor-updates',label: 'Max Chain Updates',       type: 'number', min: 0, max: 1000000, desc: 'Limit for chained block updates' },
    ],
  },
];

// ── Field components ──────────────────────────────────────────────────────────

const inputStyle = {
  width: '100%', height: '34px', padding: '0 10px', borderRadius: '6px',
  border: `1px solid ${t.borderMid}`, backgroundColor: t.surface2,
  color: t.text, fontSize: '13px', outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.15s',
};

function Toggle({ id, value, onChange }) {
  const on = value === 'true' || value === true;
  return (
    <button
      id={id}
      onClick={() => onChange(on ? 'false' : 'true')}
      style={{
        width: '36px', height: '20px', borderRadius: '99px', border: 'none',
        cursor: 'pointer', backgroundColor: on ? t.success : '#2a2a2a',
        position: 'relative', transition: 'background 0.15s', flexShrink: 0,
      }}
    >
      <span style={{
        position: 'absolute', top: '2px', left: on ? '18px' : '2px',
        width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#fff',
        transition: 'left 0.15s', boxShadow: '0 1px 2px rgba(0,0,0,0.4)',
      }} />
    </button>
  );
}

function Field({ field, value, onChange }) {
  const uid = `field-${field.key}`;

  if (field.type === 'toggle') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', gap: '16px' }}>
        <div style={{ minWidth: 0 }}>
          <label htmlFor={uid} style={{ fontSize: '13px', fontWeight: '500', color: t.text, cursor: 'pointer', display: 'block' }}>{field.label}</label>
          {field.desc && <p style={{ fontSize: '11px', color: t.muted, margin: '2px 0 0', lineHeight: 1.4 }}>{field.desc}</p>}
        </div>
        <Toggle id={uid} value={value} onChange={v => onChange(field.key, v)} />
      </div>
    );
  }

  if (field.type === 'select') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px', alignItems: 'start', gap: '12px', padding: '10px 0' }}>
        <div>
          <label htmlFor={uid} style={{ fontSize: '13px', fontWeight: '500', color: t.text, display: 'block' }}>{field.label}</label>
          {field.desc && <p style={{ fontSize: '11px', color: t.muted, margin: '2px 0 0', lineHeight: 1.4 }}>{field.desc}</p>}
        </div>
        <select id={uid} value={value ?? ''} onChange={e => onChange(field.key, e.target.value)}
          style={{ ...inputStyle, height: '34px', padding: '0 8px', cursor: 'pointer', fontFamily: t.sans }}>
          {field.options.map(opt => <option key={opt} value={opt} style={{ backgroundColor: t.bg }}>{opt}</option>)}
        </select>
      </div>
    );
  }

  // text / number
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px', alignItems: 'start', gap: '12px', padding: '10px 0' }}>
      <div>
        <label htmlFor={uid} style={{ fontSize: '13px', fontWeight: '500', color: t.text, display: 'block' }}>{field.label}</label>
        {field.desc && <p style={{ fontSize: '11px', color: t.muted, margin: '2px 0 0', lineHeight: 1.4 }}>{field.desc}</p>}
      </div>
      <div style={{ position: 'relative' }}>
        <input
          id={uid}
          type={field.type === 'number' ? 'number' : 'text'}
          min={field.min} max={field.max}
          value={value ?? ''}
          onChange={e => onChange(field.key, field.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
          style={{ ...inputStyle, fontFamily: field.type === 'number' ? t.mono : t.sans, paddingRight: field.unit ? '38px' : '10px' }}
          onFocus={e => e.target.style.borderColor = '#444'}
          onBlur={e => e.target.style.borderColor = t.borderMid}
        />
        {field.unit && (
          <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '11px', color: t.muted, pointerEvents: 'none', fontFamily: t.mono }}>
            {field.unit}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function Skeleton({ w = '100%', h = '14px', r = '4px' }) {
  return <div style={{ width: w, height: h, borderRadius: r, backgroundColor: '#1a1a1a', animation: 'pulse 1.6s ease-in-out infinite' }} />;
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function ServerSettings() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [server, setServer]     = useState(null);
  const [props, setProps]       = useState({});
  const [base, setBase]         = useState({ ram: 1024, port: 25565 });
  const [activeTab, setActiveTab] = useState('resources');
  const [savedAt, setSavedAt]   = useState(null);

  const load = useCallback(async () => {
    try {
      const [data, srv] = await Promise.all([settingsApi.get(id), serversApi.get(id).catch(() => null)]);
      setProps(data.properties || {});
      setBase({ ram: data.ram || 1024, port: data.port || 25565 });
      setServer(srv);
    } catch { navigate('/servers'); }
    finally { setLoading(false); }
  }, [id, navigate]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await settingsApi.update(id, { ram: base.ram, port: base.port, properties: props });
      setSavedAt(Date.now());
      setTimeout(() => setSavedAt(null), 3000);
    } catch (err) { alert(err.message); }
    finally { setSaving(false); }
  };

  const updateProp = (key, val) => setProps(prev => ({ ...prev, [key]: String(val) }));
  const updateBase = (key, val) => setBase(prev => ({ ...prev, [key]: val }));

  const activeGroup = GROUPS.find(g => g.key === activeTab);

  if (loading) return (
    <div style={{ fontFamily: t.sans, display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
      <Skeleton w="140px" h="12px" />
      <Skeleton w="200px" h="22px" r="6px" />
      <div style={{ display: 'flex', gap: '6px' }}>
        {[80,90,100,70,60,64].map((w, i) => <Skeleton key={i} w={`${w}px`} h="30px" r="6px" />)}
      </div>
      <Skeleton h="320px" r="10px" />
    </div>
  );

  return (
    <div style={{ fontFamily: t.sans, color: t.text, maxWidth: '680px' }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>

      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: t.muted, marginBottom: '16px' }}>
        {[{ label: 'Servers', to: '/servers' }, { label: server?.name || '…', to: `/servers/${id}` }, { label: 'Settings' }].map((c, i, arr) => (
          <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {c.to
              ? <Link to={c.to} style={{ color: t.muted, textDecoration: 'none' }}
                  onMouseEnter={e => e.currentTarget.style.color = t.text}
                  onMouseLeave={e => e.currentTarget.style.color = t.muted}
                >{c.label}</Link>
              : <span style={{ color: t.subtle }}>{c.label}</span>
            }
            {i < arr.length - 1 && <span style={{ color: t.border }}>/</span>}
          </span>
        ))}
      </div>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h1 style={{ fontSize: '20px', fontWeight: '600', letterSpacing: '-0.03em', margin: 0 }}>Settings</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {savedAt && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: t.success, fontFamily: t.mono }}>
              <Check size={13} /> Saved
            </span>
          )}
          <button onClick={load}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', height: '32px', padding: '0 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '500', fontFamily: t.sans, cursor: 'pointer', border: `1px solid ${t.borderMid}`, backgroundColor: 'transparent', color: t.subtle, letterSpacing: '-0.01em' }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#1a1a1a'; e.currentTarget.style.color = t.text; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = t.subtle; }}
          >
            <RotateCcw size={13} /> Reset
          </button>
          <button onClick={handleSave} disabled={saving}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', height: '32px', padding: '0 14px', borderRadius: '6px', fontSize: '12px', fontWeight: '500', fontFamily: t.sans, cursor: saving ? 'not-allowed' : 'pointer', border: 'none', backgroundColor: t.text, color: '#0a0a0a', letterSpacing: '-0.01em', opacity: saving ? 0.7 : 1 }}
            onMouseEnter={e => { if (!saving) e.currentTarget.style.backgroundColor = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = t.text; }}
          >
            {saving ? <><Loader size={13} style={{ animation: 'spin 1s linear infinite' }} /> Saving…</> : <><Save size={13} /> Save</>}
          </button>
        </div>
      </div>

      {/* Running warning */}
      {server?.running && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', backgroundColor: t.warningBg, border: `1px solid ${t.warningBorder}`, color: t.warning, fontSize: '13px' }}>
          <AlertTriangle size={14} strokeWidth={2} style={{ flexShrink: 0 }} />
          Stop the server before editing settings — changes apply on next start.
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '2px', marginBottom: '16px', backgroundColor: t.surface, border: `1px solid ${t.border}`, borderRadius: '8px', padding: '3px', overflowX: 'auto' }}>
        {GROUPS.map(g => {
          const active = activeTab === g.key;
          return (
            <button key={g.key} onClick={() => setActiveTab(g.key)}
              style={{
                flex: '0 0 auto', height: '28px', padding: '0 12px', borderRadius: '5px', border: 'none',
                fontSize: '12px', fontWeight: active ? '500' : '400', cursor: 'pointer', fontFamily: t.sans,
                backgroundColor: active ? '#1a1a1a' : 'transparent',
                color: active ? t.text : t.muted,
                transition: 'background 0.1s, color 0.1s',
                letterSpacing: '-0.01em', whiteSpace: 'nowrap',
              }}
              onMouseEnter={e => { if (!active) { e.currentTarget.style.color = t.subtle; e.currentTarget.style.backgroundColor = '#161616'; } }}
              onMouseLeave={e => { if (!active) { e.currentTarget.style.color = t.muted; e.currentTarget.style.backgroundColor = 'transparent'; } }}
            >
              {g.label}
            </button>
          );
        })}
      </div>

      {/* Active group */}
      {activeGroup && (
        <div style={{ backgroundColor: t.surface, border: `1px solid ${t.border}`, borderRadius: '10px', padding: '4px 16px 8px' }}>
          {activeGroup.fields.map((f, i) => (
            <div key={f.key}>
              <Field
                field={f}
                value={activeGroup.base ? base[f.key] : (props[f.key] ?? '')}
                onChange={activeGroup.base ? updateBase : updateProp}
              />
              {i < activeGroup.fields.length - 1 && (
                <div style={{ borderTop: `1px solid ${t.border}` }} />
              )}
            </div>
          ))}
        </div>
      )}

      <p style={{ fontSize: '11px', color: t.muted, textAlign: 'center', marginTop: '20px', lineHeight: 1.5 }}>
        Changes are written to <code style={{ fontFamily: t.mono, color: t.subtle }}>server.properties</code> and applied on next restart.
      </p>
    </div>
  );
}