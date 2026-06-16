import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { servers as serversApi, system as systemApi } from '../services/api';
import ToastContainer, { useToast } from '../components/Toast';
import { Terminal, FileText, Archive, Users, Shield, SlidersHorizontal, Copy, Check, X, Wifi, Globe } from 'lucide-react';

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
  sans:         "'Geist', 'Inter', system-ui, sans-serif",
  mono:         "'Geist Mono', 'Fira Code', monospace",
};

const tools = [
  { to: (id) => `/servers/${id}/console`,  label: 'Console',      desc: 'Logs & commands',         icon: Terminal          },
  { to: (id) => `/servers/${id}/players`,  label: 'Players',      desc: 'Online players',          icon: Users             },
  { to: (id) => `/servers/${id}/users`,    label: 'Users',        desc: 'Ops, whitelist & bans',   icon: Shield            },
  { to: (id) => `/servers/${id}/settings`, label: 'Settings',     desc: 'server.properties',       icon: SlidersHorizontal },
  { to: (id) => `/servers/${id}/files`,    label: 'Files',        desc: 'Browse & edit files',     icon: FileText          },
  { to: (id) => `/servers/${id}/backups`,  label: 'Backups',      desc: 'Manage backups',          icon: Archive           },
];

function StatusBadge({ status, running }) {
  let label, color, bg, border;
  if (running || status === 'online' || status === 'running') {
    label = 'Online';     color = t.success; bg = t.successBg; border = t.successBorder;
  } else if (status === 'starting' || status === 'stopping') {
    label = status === 'starting' ? 'Starting' : 'Stopping';
    color = t.warning; bg = t.warningBg; border = '#422006';
  } else if (status === 'installing') {
    label = 'Installing'; color = t.subtle; bg = t.surface; border = t.border;
  } else {
    label = 'Offline';    color = t.muted; bg = 'transparent'; border = t.border;
  }
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:'5px', fontSize:'12px', fontWeight:'500', color, backgroundColor:bg, border:`1px solid ${border}`, borderRadius:'99px', padding:'3px 10px' }}>
      <span style={{ width:'5px', height:'5px', borderRadius:'50%', backgroundColor:color }} />
      {label}
    </span>
  );
}

function Btn({ onClick, children, variant = 'ghost', disabled }) {
  const ip = variant === 'primary', id_ = variant === 'danger';
  const s = {
    display:'inline-flex', alignItems:'center', justifyContent:'center', gap:'6px',
    height:'32px', padding:'0 14px', borderRadius:'6px', fontSize:'13px', fontWeight:'500',
    cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
    fontFamily:t.sans, letterSpacing:'-0.01em', transition:'background 0.1s',
    border: ip ? 'none' : `1px solid ${id_ ? t.dangerBorder : t.borderMid}`,
    backgroundColor: ip ? t.text : id_ ? t.dangerBg : 'transparent',
    color: ip ? '#0a0a0a' : id_ ? t.danger : t.subtle,
  };
  return (
    <button style={s} onClick={onClick} disabled={disabled}
      onMouseEnter={e => { if (disabled) return; e.currentTarget.style.backgroundColor = ip ? '#fff' : id_ ? '#2a0e0e' : '#1a1a1a'; if (!ip && !id_) e.currentTarget.style.color = t.text; }}
      onMouseLeave={e => { e.currentTarget.style.backgroundColor = ip ? t.text : id_ ? t.dangerBg : 'transparent'; if (!ip && !id_) e.currentTarget.style.color = t.subtle; }}
    >{children}</button>
  );
}

function Skeleton({ width='100%', height='14px', radius='4px', style={} }) {
  return <div style={{ width, height, borderRadius:radius, backgroundColor:'#1a1a1a', animation:'pulse 1.6s ease-in-out infinite', ...style }} />;
}

function LoadingSkeleton() {
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'20px', fontFamily:t.sans }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
      <Skeleton width="140px" height="12px" />
      <Skeleton width="220px" height="22px" radius="6px" />
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'8px' }}>
        {[0,1,2,3].map(i => <Skeleton key={i} height="52px" radius="8px" />)}
      </div>
      <Skeleton width="100%" height="80px" radius="10px" />
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'8px' }}>
        {[0,1,2,3,4,5].map(i => <Skeleton key={i} height="60px" radius="10px" />)}
      </div>
    </div>
  );
}

function DeleteModal({ name, onConfirm, onClose }) {
  return (
    <div style={{ position:'fixed', inset:0, backgroundColor:'rgba(0,0,0,0.7)', backdropFilter:'blur(4px)', zIndex:50, display:'flex', alignItems:'center', justifyContent:'center', padding:'16px' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ backgroundColor:t.bg, border:`1px solid ${t.border}`, borderRadius:'12px', width:'100%', maxWidth:'400px', overflow:'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'18px 20px 16px', borderBottom:`1px solid ${t.border}` }}>
          <div>
            <p style={{ fontSize:'14px', fontWeight:'500', color:t.text, margin:0 }}>Delete server</p>
            <p style={{ fontSize:'12px', color:t.muted, marginTop:'2px' }}>This action cannot be undone</p>
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', color:t.muted, cursor:'pointer', padding:'4px', display:'flex', borderRadius:'4px' }}><X size={15} /></button>
        </div>
        <div style={{ padding:'18px 20px' }}>
          <p style={{ fontSize:'13px', color:t.subtle, margin:0, lineHeight:'1.6' }}>
            Are you sure you want to delete <span style={{ color:t.text, fontWeight:'500', fontFamily:t.mono }}>{name}</span>? All server files and backups will be permanently removed.
          </p>
        </div>
        <div style={{ display:'flex', gap:'8px', padding:'0 20px 20px' }}>
          <Btn onClick={onClose}>Cancel</Btn>
          <button onClick={onConfirm} style={{ flex:1, height:'32px', backgroundColor:t.danger, color:'#fff', border:'none', borderRadius:'6px', fontSize:'13px', fontWeight:'500', cursor:'pointer', fontFamily:t.sans }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor='#dc2626'}
            onMouseLeave={e => e.currentTarget.style.backgroundColor=t.danger}
          >Delete server</button>
        </div>
      </div>
    </div>
  );
}

function AddressRow({ icon: Icon, label, address, copied, onCopy }) {
  const isCopied = copied === address;
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:'12px', padding:'10px 0' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'10px', minWidth:0 }}>
        <div style={{ width:'28px', height:'28px', borderRadius:'6px', backgroundColor:t.surface2, border:`1px solid ${t.border}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
          <Icon size={13} strokeWidth={1.5} color={t.muted} />
        </div>
        <div style={{ minWidth:0 }}>
          <p style={{ fontSize:'10px', color:t.muted, fontWeight:'500', letterSpacing:'0.05em', textTransform:'uppercase', margin:'0 0 2px' }}>{label}</p>
          <code style={{ fontSize:'14px', fontFamily:t.mono, fontWeight:'500', color:t.text, letterSpacing:'-0.02em', display:'block', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{address}</code>
        </div>
      </div>
      <button
        onClick={() => onCopy(address)}
        style={{ display:'inline-flex', alignItems:'center', gap:'5px', height:'28px', padding:'0 10px', borderRadius:'6px', fontSize:'12px', fontWeight:'500', fontFamily:t.sans, cursor:'pointer', flexShrink:0, border:`1px solid ${t.borderMid}`, backgroundColor:'transparent', color: isCopied ? t.success : t.subtle, transition:'all 0.1s', letterSpacing:'-0.01em' }}
        onMouseEnter={e => { e.currentTarget.style.backgroundColor='#1a1a1a'; e.currentTarget.style.color = isCopied ? t.success : t.text; }}
        onMouseLeave={e => { e.currentTarget.style.backgroundColor='transparent'; e.currentTarget.style.color = isCopied ? t.success : t.subtle; }}
      >
        {isCopied ? <><Check size={12} />Copied</> : <><Copy size={12} />Copy</>}
      </button>
    </div>
  );
}

function StatPill({ label, value }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'3px', padding:'10px 14px', backgroundColor:t.surface2, border:`1px solid ${t.border}`, borderRadius:'8px' }}>
      <span style={{ fontSize:'10px', color:t.muted, fontWeight:'500', letterSpacing:'0.05em', textTransform:'uppercase' }}>{label}</span>
      <span style={{ fontSize:'13px', color:t.text, fontFamily:t.mono, fontWeight:'500' }}>{value}</span>
    </div>
  );
}

export default function ServerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [server, setServer]           = useState(null);
  const [systemInfo, setSystemInfo]   = useState(null);
  const [loading, setLoading]         = useState(true);
  const [deleteModal, setDeleteModal] = useState(false);
  const [copied, setCopied]           = useState(null);
  const { toasts, addToast, removeToast } = useToast();

  const load = async () => {
    try {
      const [data, sys] = await Promise.all([serversApi.get(id), systemApi.get().catch(() => null)]);
      setServer(data); setSystemInfo(sys);
    } catch { navigate('/servers'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);

  const handleStart   = async () => { try { await serversApi.start(id);   load(); }               catch (err) { addToast(err.message); } };
  const handleStop    = async () => { try { await serversApi.stop(id);    setTimeout(load,3000); } catch (err) { addToast(err.message); } };
  const handleRestart = async () => { try { await serversApi.restart(id); setTimeout(load,5000); } catch (err) { addToast(err.message); } };
  const handleDelete  = async () => { try { await serversApi.delete(id);  navigate('/servers');  } catch (err) { addToast(err.message); } setDeleteModal(false); };

  const copyAddress = (addr) => {
    navigator.clipboard.writeText(addr);
    setCopied(addr);
    setTimeout(() => setCopied(null), 2000);
  };

  if (loading) return <LoadingSkeleton />;
  if (!server) return <p style={{ fontSize:'13px', color:t.muted, fontFamily:t.sans }}>Server not found.</p>;

  const uptime   = server.uptime ? `${Math.floor(server.uptime / 1000)}s` : null;
  const localIp  = systemInfo?.localIp  || '127.0.0.1';
  const publicIp = systemInfo?.publicIp || null;
  const lanAddr  = `${localIp}:${server.port}`;
  const wanAddr  = publicIp ? `${publicIp}:${server.port}` : null;

  return (
    <div style={{ fontFamily:t.sans, color:t.text }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      {deleteModal && <DeleteModal name={server.name} onConfirm={handleDelete} onClose={() => setDeleteModal(false)} />}

      {/* Breadcrumb */}
      <div style={{ display:'flex', alignItems:'center', gap:'6px', fontSize:'12px', color:t.muted, marginBottom:'20px' }}>
        <Link to="/servers" style={{ color:t.muted, textDecoration:'none' }}
          onMouseEnter={e=>e.currentTarget.style.color=t.text}
          onMouseLeave={e=>e.currentTarget.style.color=t.muted}
        >Servers</Link>
        <span style={{ color:t.border }}>/</span>
        <span style={{ color:t.subtle }}>{server.name}</span>
      </div>

      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:'16px', marginBottom:'20px', flexWrap:'wrap' }}>
        <div>
          <h1 style={{ fontSize:'20px', fontWeight:'600', letterSpacing:'-0.03em', margin:'0 0 10px', color:t.text }}>{server.name}</h1>
          <StatusBadge status={server.status} running={server.running} />
        </div>
        <div style={{ display:'flex', gap:'6px', flexShrink:0 }}>
          {server.running
            ? <><Btn onClick={handleStop}>Stop</Btn><Btn onClick={handleRestart}>Restart</Btn></>
            : <Btn onClick={handleStart} variant="primary">Start</Btn>
          }
          <Btn onClick={() => setDeleteModal(true)} variant="danger">Delete</Btn>
        </div>
      </div>

      {/* Stat pills */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(90px, 1fr))', gap:'8px', marginBottom:'16px' }}>
        <StatPill label="Port"    value={server.port} />
        <StatPill label="RAM"     value={`${server.ram} MB`} />
        {server.version && <StatPill label="Version" value={`v${server.version}`} />}
        {uptime           && <StatPill label="Uptime"   value={uptime} />}
      </div>

      {/* Address panel */}
      <div style={{ backgroundColor:t.surface, border:`1px solid ${t.border}`, borderRadius:'10px', padding:'0 16px', marginBottom:'28px' }}>
        <AddressRow icon={Wifi}  label="LAN" address={lanAddr} copied={copied} onCopy={copyAddress} />
        {wanAddr && (
          <>
            <div style={{ borderTop:`1px solid ${t.border}` }} />
            <AddressRow icon={Globe} label="WAN" address={wanAddr} copied={copied} onCopy={copyAddress} />
            <p style={{ fontSize:'11px', color:t.muted, margin:'0 0 10px', paddingLeft:'38px', lineHeight:1.5 }}>
              Port forwarding required on your router for WAN access
            </p>
          </>
        )}
      </div>

      {/* Tools */}
      <div>
        <p style={{ fontSize:'11px', fontWeight:'500', color:t.muted, letterSpacing:'0.06em', textTransform:'uppercase', margin:'0 0 10px' }}>Tools</p>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:'8px' }}>
          {tools.map(({ to, label, desc, icon: Icon }) => (
            <Link key={label} to={to(id)}
              style={{ display:'flex', alignItems:'center', gap:'11px', padding:'12px 14px', backgroundColor:t.surface, border:`1px solid ${t.border}`, borderRadius:'10px', textDecoration:'none', transition:'border-color 0.15s, background 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor=t.borderMid; e.currentTarget.style.backgroundColor='#141414'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor=t.border;    e.currentTarget.style.backgroundColor=t.surface; }}
            >
              <div style={{ width:'32px', height:'32px', borderRadius:'8px', backgroundColor:t.surface2, border:`1px solid ${t.border}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <Icon size={15} strokeWidth={1.5} color={t.subtle} />
              </div>
              <div style={{ minWidth:0 }}>
                <p style={{ fontSize:'13px', fontWeight:'500', color:t.text, margin:0, letterSpacing:'-0.01em' }}>{label}</p>
                <p style={{ fontSize:'11px', color:t.muted, margin:'1px 0 0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}