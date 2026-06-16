import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Server, Plus, Loader, Package, ChevronDown, ChevronUp, Cpu, Globe, Copy, Check, X, Settings } from 'lucide-react';
import { servers as serversApi, system as systemApi } from '../services/api';
import ServerCard from '../components/ServerCard';
import ToastContainer, { useToast } from '../components/Toast';
import { CardSkeleton } from '../components/Skeleton';

// ── Inline styles (Vercel-inspired) ─────────────────────────────────────────

const styles = {
  page: {
    fontFamily: "'Geist', 'Inter', system-ui, sans-serif",
    color: '#ededed',
    minHeight: '100vh',
    padding: '0',
  },

  // Header
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '32px',
  },
  pageTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#ededed',
    letterSpacing: '-0.02em',
    margin: 0,
  },
  pageSubtitle: {
    fontSize: '13px',
    color: '#666',
    marginTop: '4px',
  },

  // Buttons
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#ededed',
    color: '#0a0a0a',
    border: 'none',
    borderRadius: '6px',
    padding: '0 14px',
    height: '32px',
    fontSize: '13px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'background 0.15s',
    letterSpacing: '-0.01em',
  },
  btnSecondary: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    backgroundColor: 'transparent',
    color: '#ededed',
    border: '1px solid #2e2e2e',
    borderRadius: '6px',
    padding: '0 14px',
    height: '32px',
    fontSize: '13px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'border-color 0.15s, background 0.15s',
    letterSpacing: '-0.01em',
  },
  btnPrimaryFull: {
    width: '100%',
    justifyContent: 'center',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#ededed',
    color: '#0a0a0a',
    border: 'none',
    borderRadius: '6px',
    padding: '0 14px',
    height: '32px',
    fontSize: '13px',
    fontWeight: '500',
    cursor: 'pointer',
    letterSpacing: '-0.01em',
  },
  btnSecondaryFull: {
    width: '100%',
    justifyContent: 'center',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'transparent',
    color: '#ededed',
    border: '1px solid #2e2e2e',
    borderRadius: '6px',
    padding: '0 14px',
    height: '32px',
    fontSize: '13px',
    fontWeight: '500',
    cursor: 'pointer',
    letterSpacing: '-0.01em',
  },

  // Modal overlay
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    backdropFilter: 'blur(4px)',
    zIndex: 50,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
  },
  modal: {
    backgroundColor: '#0a0a0a',
    border: '1px solid #1f1f1f',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '480px',
    overflow: 'hidden',
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '20px 24px 16px',
    borderBottom: '1px solid #1a1a1a',
  },
  modalTitle: {
    fontSize: '15px',
    fontWeight: '600',
    color: '#ededed',
    letterSpacing: '-0.02em',
    margin: 0,
  },
  modalSubtitle: {
    fontSize: '12px',
    color: '#666',
    marginTop: '2px',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#666',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    alignItems: 'center',
    borderRadius: '4px',
  },
  modalBody: {
    padding: '20px 24px',
  },
  modalFooter: {
    display: 'flex',
    gap: '8px',
    padding: '16px 24px 20px',
  },

  // Form
  label: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: '500',
    color: '#888',
    marginBottom: '6px',
    letterSpacing: '0.02em',
    textTransform: 'uppercase',
  },
  input: {
    width: '100%',
    backgroundColor: '#111',
    border: '1px solid #2e2e2e',
    borderRadius: '6px',
    color: '#ededed',
    fontSize: '13px',
    padding: '0 12px',
    height: '34px',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    transition: 'border-color 0.15s',
  },
  select: {
    width: '100%',
    backgroundColor: '#111',
    border: '1px solid #2e2e2e',
    borderRadius: '6px',
    color: '#ededed',
    fontSize: '13px',
    padding: '0 32px 0 12px',
    height: '34px',
    outline: 'none',
    boxSizing: 'border-box',
    appearance: 'none',
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  hint: {
    fontSize: '11px',
    color: '#555',
    marginTop: '5px',
  },
  divider: {
    borderTop: '1px solid #1a1a1a',
    margin: '4px 0',
  },
  errorBox: {
    backgroundColor: '#1a0a0a',
    border: '1px solid #3d1414',
    borderRadius: '6px',
    padding: '10px 12px',
    fontSize: '13px',
    color: '#f87171',
    marginBottom: '16px',
  },

  // Address preview
  addressBox: {
    backgroundColor: '#111',
    border: '1px solid #1f1f1f',
    borderRadius: '6px',
    padding: '10px 12px',
    marginBottom: '16px',
  },
  addressLabel: {
    fontSize: '11px',
    color: '#555',
    fontWeight: '500',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    marginBottom: '6px',
  },
  addressRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addressCode: {
    fontFamily: "'Geist Mono', 'Fira Code', monospace",
    fontSize: '13px',
    color: '#ededed',
  },
  copyBtn: {
    background: 'none',
    border: 'none',
    color: '#666',
    cursor: 'pointer',
    padding: '2px',
    display: 'flex',
    alignItems: 'center',
  },

  // RAM slider
  sliderRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  sliderValue: {
    fontSize: '13px',
    fontWeight: '500',
    color: '#ededed',
    fontFamily: "'Geist Mono', monospace",
    minWidth: '60px',
    textAlign: 'right',
    flexShrink: 0,
  },

  // Empty state
  emptyCard: {
    border: '1px solid #1a1a1a',
    borderRadius: '12px',
    padding: '64px 24px',
    textAlign: 'center',
    backgroundColor: '#0d0d0d',
  },
  emptyIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    border: '1px solid #1f1f1f',
    margin: '0 auto 16px',
    backgroundColor: '#111',
  },
  emptyTitle: {
    fontSize: '15px',
    fontWeight: '500',
    color: '#ededed',
    margin: '0 0 6px',
  },
  emptySubtitle: {
    fontSize: '13px',
    color: '#555',
    margin: '0 0 20px',
  },

  // Server grid
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '12px',
  },
};

// ── Modal component ──────────────────────────────────────────────────────────

function Modal({ open, onClose, children, title, subtitle, actions }) {
  if (!open) return null;
  return (
    <div style={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={styles.modal}>
        <div style={styles.modalHeader}>
          <div>
            <p style={styles.modalTitle}>{title}</p>
            {subtitle && <p style={styles.modalSubtitle}>{subtitle}</p>}
          </div>
          <button style={styles.closeBtn} onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div style={styles.modalBody}>{children}</div>
        {actions && <div style={styles.modalFooter}>{actions}</div>}
      </div>
    </div>
  );
}

// ── Field wrapper ────────────────────────────────────────────────────────────

function Field({ icon: Icon, label, hint, children }) {
  return (
    <div>
      <div style={styles.label}>
        {Icon && <Icon size={11} strokeWidth={2} />}
        {label}
      </div>
      {children}
      {hint && <p style={styles.hint}>{hint}</p>}
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

export default function Servers() {
  const navigate = useNavigate();
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [form, setForm] = useState({
    name: '', ram: 1024, port: 25565, version: 'latest',
    settings: {
      'online-mode': 'false',
      'max-players': 20,
      difficulty: 'easy',
      gamemode: 'survival',
      pvp: 'true',
      'allow-flight': 'false',
      'view-distance': 10,
      hardcore: 'false',
      motd: '',
    },
  });
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [versions, setVersions] = useState([]);
  const [javaInfo, setJavaInfo] = useState(null);
  const [systemInfo, setSystemInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const { toasts, addToast, removeToast } = useToast();

  const loadServers = async () => {
    try {
      const data = await serversApi.list();
      setServers(data);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { loadServers(); }, []);

  useEffect(() => {
    if (showCreate) {
      serversApi.versions().then(d => { setVersions(d.versions || []); if (d.javaVersion > 0) setJavaInfo(d); }).catch(() => {});
      systemApi.get().then(setSystemInfo).catch(() => {});
    }
  }, [showCreate]);

  const localIp = systemInfo?.localIp || '127.0.0.1';
  const publicIp = systemInfo?.publicIp || null;
  const connectionString = form.name ? `${localIp}:${form.port}` : '';

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[a-zA-Z0-9_-]+$/.test(form.name)) {
      setError('Invalid name. Use letters, numbers, hyphens, and underscores only.');
      return;
    }
    setCreating(true);
    try {
      const server = await serversApi.create(form);
      setShowCreate(false);
      setForm({
        name: '', ram: 1024, port: 25565, version: 'latest',
        settings: {
          'online-mode': 'false',
          'max-players': 20,
          difficulty: 'easy',
          gamemode: 'survival',
          pvp: 'true',
          'allow-flight': 'false',
          'view-distance': 10,
          hardcore: 'false',
          motd: '',
        },
      });
      navigate(`/servers/${server.id}/console`);
    } catch (err) {
      setError(err.message || 'Failed to create server');
      setCreating(false);
    }
  };

  const handleStart   = async (id) => { try { await serversApi.start(id);   loadServers(); } catch (err) { addToast(err.message || 'Failed to start'); } };
  const handleStop    = async (id) => { try { await serversApi.stop(id);    setTimeout(loadServers, 2000); } catch (err) { addToast(err.message || 'Failed to stop'); } };
  const handleRestart = async (id) => { try { await serversApi.restart(id); setTimeout(loadServers, 5000); } catch (err) { addToast(err.message || 'Failed to restart'); } };

  const copyAddress = (addr) => {
    if (!addr) return;
    navigator.clipboard.writeText(addr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const setSetting = (key, value) => {
    setForm(f => ({ ...f, settings: { ...f.settings, [key]: value } }));
  };

  const closeModal = () => { if (!creating) { setShowCreate(false); setError(''); setShowAdvanced(false); } };

  return (
    <div style={styles.page}>
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.pageTitle}>Servers</h1>
          <p style={styles.pageSubtitle}>Manage your Minecraft servers</p>
        </div>
        <button
          style={styles.btnPrimary}
          onClick={() => setShowCreate(true)}
          onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fff'}
          onMouseLeave={e => e.currentTarget.style.backgroundColor = '#ededed'}
        >
          <Plus size={14} strokeWidth={2.5} />
          New Server
        </button>
      </div>

      {/* Create modal */}
      <Modal
        open={showCreate}
        onClose={closeModal}
        title="New Server"
        subtitle="Configure and deploy a Minecraft server"
        actions={
          <>
            <button
              style={styles.btnSecondaryFull}
              onClick={closeModal}
              disabled={creating}
              onMouseEnter={e => e.currentTarget.style.borderColor = '#444'}
              onMouseLeave={e => e.currentTarget.style.borderColor = '#2e2e2e'}
            >
              Cancel
            </button>
            <button
              style={{ ...styles.btnPrimaryFull, opacity: creating ? 0.7 : 1 }}
              onClick={handleCreate}
              disabled={creating}
            >
              {creating ? (
                <>
                  <Loader size={13} strokeWidth={2} style={{ animation: 'spin 1s linear infinite' }} />
                  Deploying…
                </>
              ) : 'Deploy Server'}
            </button>
          </>
        }
      >
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

        {error && <div style={styles.errorBox}>{error}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Name */}
          <Field icon={Server} label="Server Name" hint="Lowercase letters, numbers, hyphens, underscores">
            <input
              style={styles.input}
              type="text"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') })}
              placeholder="my-survival-server"
              required
              autoFocus
              onFocus={e => e.target.style.borderColor = '#444'}
              onBlur={e => e.target.style.borderColor = '#2e2e2e'}
            />
          </Field>

          {/* Address preview */}
          {connectionString && (
            <div style={styles.addressBox}>
              <p style={styles.addressLabel}>Connect</p>
              <div style={styles.addressRow}>
                <span style={{ fontSize: '12px', color: t.muted, minWidth: '32px' }}>LAN</span>
                <code style={styles.addressCode}>{connectionString}</code>
                <button style={styles.copyBtn} onClick={() => copyAddress(connectionString)} title="Copy">
                  {copied ? <Check size={13} color="#22c55e" /> : <Copy size={13} />}
                </button>
              </div>
              {publicIp && (
                <div style={{ ...styles.addressRow, marginTop: '6px' }}>
                  <span style={{ fontSize: '12px', color: t.muted, minWidth: '32px' }}>WAN</span>
                  <code style={styles.addressCode}>{`${publicIp}:${form.port}`}</code>
                  <button style={styles.copyBtn} onClick={() => copyAddress(`${publicIp}:${form.port}`)} title="Copy">
                    <Copy size={13} />
                  </button>
                </div>
              )}
              {publicIp && (
                <p style={{ fontSize: '11px', color: t.muted, margin: '6px 0 0 0', lineHeight: 1.4 }}>
                  Port forwarding on router required for WAN connections
                </p>
              )}
            </div>
          )}

          <div style={styles.divider} />

          {/* Version */}
          <Field icon={Package} label="Minecraft Version">
            <div style={{ position: 'relative' }}>
              <select
                style={styles.select}
                value={form.version}
                onChange={e => setForm({ ...form, version: e.target.value })}
              >
                <option value="latest">
                  Latest{versions.length > 0 ? ` (${versions[0].id})` : ''}
                </option>
                <option disabled>──────────</option>
                {versions.map(v => (
                  <option key={v.id} value={v.id}>{v.id}</option>
                ))}
              </select>
              <ChevronDown
                size={13}
                strokeWidth={1.5}
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: '#555', pointerEvents: 'none' }}
              />
            </div>
            {javaInfo?.capped && (
              <p style={{ ...styles.hint, color: '#f59e0b', marginTop: '6px' }}>
                Java {javaInfo.javaVersion} is too old for the latest Minecraft. Using 1.21.4 instead. Install Java 25+ to use the latest version.
              </p>
            )}
            {javaInfo?.javaVersion > 0 && (
              <p style={styles.hint}>Java {javaInfo.javaVersion} detected</p>
            )}
          </Field>

          {/* RAM + Port */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <Field icon={Cpu} label="RAM" hint={`${form.ram >= 1024 ? (form.ram / 1024).toFixed(form.ram % 1024 === 0 ? 0 : 1) + ' GB' : form.ram + ' MB'} allocated`}>
              <div style={styles.sliderRow}>
                <input
                  type="range"
                  style={{ flex: 1, accentColor: '#ededed', height: '2px', cursor: 'pointer' }}
                  value={form.ram}
                  onChange={e => setForm({ ...form, ram: parseInt(e.target.value) })}
                  min={512}
                  max={8192}
                  step={128}
                />
                <span style={styles.sliderValue}>{form.ram >= 1024 ? `${form.ram / 1024}G` : `${form.ram}M`}</span>
              </div>
            </Field>

            <Field icon={Globe} label="Port" hint="Default: 25565">
              <input
                style={styles.input}
                type="number"
                value={form.port}
                onChange={e => setForm({ ...form, port: parseInt(e.target.value) || 25565 })}
                min={1024}
                max={65535}
                onFocus={e => e.target.style.borderColor = '#444'}
                onBlur={e => e.target.style.borderColor = '#2e2e2e'}
              />
            </Field>
          </div>

          {/* Advanced settings toggle */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                width: '100%', background: 'none', border: 'none', color: '#888',
                padding: '8px 0', cursor: 'pointer', fontSize: '12px',
                fontWeight: 500, letterSpacing: '0.02em', textTransform: 'uppercase',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Settings size={11} strokeWidth={2} />
                Advanced Settings
              </span>
              {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {showAdvanced && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '8px' }}>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: '#888' }}>Online Mode</span>
                  <button
                    type="button"
                    onClick={() => setSetting('online-mode', form.settings['online-mode'] === 'false' ? 'true' : 'false')}
                    style={{
                      padding: '4px 12px', borderRadius: '4px', border: '1px solid #2e2e2e',
                      background: form.settings['online-mode'] === 'false' ? '#1f1f1f' : 'transparent',
                      color: form.settings['online-mode'] === 'false' ? '#f87171' : '#ededed',
                      fontSize: '12px', cursor: 'pointer',
                    }}
                  >
                    {form.settings['online-mode'] === 'false' ? 'OFF (Cracked)' : 'ON'}
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: '#888' }}>Max Players</span>
                  <input
                    type="number" min={1} max={100}
                    value={form.settings['max-players'] ?? 20}
                    onChange={e => setSetting('max-players', e.target.value)}
                    style={{ width: '60px', ...styles.input, textAlign: 'center' }}
                    onFocus={e => e.target.style.borderColor = '#444'}
                    onBlur={e => e.target.style.borderColor = '#2e2e2e'}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: '#888' }}>Difficulty</span>
                  <select
                    value={form.settings.difficulty || 'easy'}
                    onChange={e => setSetting('difficulty', e.target.value)}
                    style={{ width: '120px', ...styles.select }}
                  >
                    <option value="peaceful">Peaceful</option>
                    <option value="easy">Easy</option>
                    <option value="normal">Normal</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: '#888' }}>Gamemode</span>
                  <select
                    value={form.settings.gamemode || 'survival'}
                    onChange={e => setSetting('gamemode', e.target.value)}
                    style={{ width: '120px', ...styles.select }}
                  >
                    <option value="survival">Survival</option>
                    <option value="creative">Creative</option>
                    <option value="adventure">Adventure</option>
                    <option value="spectator">Spectator</option>
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: '#888' }}>PVP</span>
                  <button
                    type="button"
                    onClick={() => setSetting('pvp', form.settings.pvp === 'false' ? 'true' : 'false')}
                    style={{
                      padding: '4px 12px', borderRadius: '4px', border: '1px solid #2e2e2e',
                      background: form.settings.pvp === 'false' ? '#1f1f1f' : 'transparent',
                      color: form.settings.pvp === 'false' ? '#f87171' : '#ededed',
                      fontSize: '12px', cursor: 'pointer',
                    }}
                  >
                    {form.settings.pvp === 'false' ? 'OFF' : 'ON'}
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: '#888' }}>Allow Flight</span>
                  <button
                    type="button"
                    onClick={() => setSetting('allow-flight', form.settings['allow-flight'] === 'true' ? 'false' : 'true')}
                    style={{
                      padding: '4px 12px', borderRadius: '4px', border: '1px solid #2e2e2e',
                      background: form.settings['allow-flight'] === 'true' ? 'transparent' : '#1f1f1f',
                      color: form.settings['allow-flight'] === 'true' ? '#ededed' : '#f87171',
                      fontSize: '12px', cursor: 'pointer',
                    }}
                  >
                    {form.settings['allow-flight'] === 'true' ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: '#888' }}>View Distance</span>
                  <input
                    type="number" min={3} max={32}
                    value={form.settings['view-distance'] ?? 10}
                    onChange={e => setSetting('view-distance', e.target.value)}
                    style={{ width: '60px', ...styles.input, textAlign: 'center' }}
                    onFocus={e => e.target.style.borderColor = '#444'}
                    onBlur={e => e.target.style.borderColor = '#2e2e2e'}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: '#888' }}>Hardcore</span>
                  <button
                    type="button"
                    onClick={() => setSetting('hardcore', form.settings.hardcore === 'true' ? 'false' : 'true')}
                    style={{
                      padding: '4px 12px', borderRadius: '4px', border: '1px solid #2e2e2e',
                      background: form.settings.hardcore === 'true' ? 'transparent' : '#1f1f1f',
                      color: form.settings.hardcore === 'true' ? '#f87171' : '#ededed',
                      fontSize: '12px', cursor: 'pointer',
                    }}
                  >
                    {form.settings.hardcore === 'true' ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div>
                  <span style={{ fontSize: '12px', color: '#888', display: 'block', marginBottom: '6px' }}>MOTD</span>
                  <input
                    type="text"
                    value={form.settings.motd ?? ''}
                    onChange={e => setSetting('motd', e.target.value)}
                    placeholder="A Minecraft Server"
                    style={styles.input}
                    onFocus={e => e.target.style.borderColor = '#444'}
                    onBlur={e => e.target.style.borderColor = '#2e2e2e'}
                  />
                </div>

              </div>
            )}
          </div>

        </div>
      </Modal>

      {/* Server list */}
      {loading ? (
        <div style={styles.grid}>
          {Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : servers.length === 0 ? (
        <div style={styles.emptyCard}>
          <div style={styles.emptyIcon}>
            <Server size={20} strokeWidth={1.5} color="#444" />
          </div>
          <p style={styles.emptyTitle}>No servers yet</p>
          <p style={styles.emptySubtitle}>Deploy your first Minecraft server to get started.</p>
          <button
            style={styles.btnPrimary}
            onClick={() => setShowCreate(true)}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fff'}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = '#ededed'}
          >
            <Plus size={14} strokeWidth={2.5} />
            New Server
          </button>
        </div>
      ) : (
        <div style={styles.grid}>
          {servers.map(server => (
            <ServerCard
              key={server.id}
              server={server}
              localIp={localIp}
              publicIp={publicIp}
              onStart={handleStart}
              onStop={handleStop}
              onRestart={handleRestart}
            />
          ))}
        </div>
      )}
    </div>
  );
}