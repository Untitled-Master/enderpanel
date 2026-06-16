import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Server, Activity, Cpu, HardDrive, MemoryStick, Play, Square, Terminal } from 'lucide-react';
import { dashboard, servers as serversApi } from '../services/api';

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

function pct(value, max) {
  return max > 0 ? Math.min((value / max) * 100, 100) : 0;
}

function uptime(ms) {
  if (!ms) return null;
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

// ── Design tokens ────────────────────────────────────────────────────────────

const t = {
  bg:        '#0a0a0a',
  surface:   '#111',
  surfaceHov:'#161616',
  border:    '#1a1a1a',
  borderMid: '#2e2e2e',
  text:      '#ededed',
  muted:     '#555',
  subtle:    '#888',
  success:   '#22c55e',
  danger:    '#ef4444',
  warning:   '#f59e0b',
  accent:    '#ededed',
  mono:      "'Geist Mono', 'Fira Code', monospace",
  sans:      "'Geist', 'Inter', system-ui, sans-serif",
};

// ── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton({ width = '100%', height = '14px', radius = '4px', style = {} }) {
  return (
    <div style={{
      width, height,
      borderRadius: radius,
      backgroundColor: '#1a1a1a',
      animation: 'pulse 1.6s ease-in-out infinite',
      ...style,
    }} />
  );
}

// ── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ title, value, icon: Icon, valueColor }) {
  return (
    <div style={{
      backgroundColor: t.surface,
      border: `1px solid ${t.border}`,
      borderRadius: '10px',
      padding: '18px 20px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <span style={{ fontSize: '12px', color: t.subtle, letterSpacing: '0.04em', textTransform: 'uppercase', fontWeight: 500 }}>{title}</span>
        {Icon && <Icon size={15} strokeWidth={1.5} color={t.muted} />}
      </div>
      <div style={{ fontSize: '28px', fontWeight: '600', letterSpacing: '-0.04em', color: valueColor || t.text, fontFamily: t.mono }}>
        {value ?? '—'}
      </div>
    </div>
  );
}

function StatCardSkeleton() {
  return (
    <div style={{ backgroundColor: t.surface, border: `1px solid ${t.border}`, borderRadius: '10px', padding: '18px 20px' }}>
      <Skeleton width="80px" height="11px" style={{ marginBottom: '16px' }} />
      <Skeleton width="48px" height="28px" radius="6px" />
    </div>
  );
}

// ── Progress bar ─────────────────────────────────────────────────────────────

function Bar({ value, max, color = t.accent }) {
  const p = pct(value, max);
  const isHigh = p > 85;
  const barColor = isHigh ? t.danger : p > 65 ? '#f59e0b' : '#ededed';
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <span style={{ fontSize: '12px', color: t.subtle }}>Usage</span>
        <span style={{ fontSize: '12px', fontWeight: 500, color: isHigh ? t.danger : t.text, fontFamily: t.mono }}>{p.toFixed(1)}%</span>
      </div>
      <div style={{ height: '3px', backgroundColor: '#1f1f1f', borderRadius: '99px', overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${p}%`,
          backgroundColor: barColor,
          borderRadius: '99px',
          transition: 'width 0.7s ease-out',
        }} />
      </div>
    </div>
  );
}

// ── Mini stat tiles ───────────────────────────────────────────────────────────

function MiniTiles({ items }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
      {items.map(({ label, value }) => (
        <div key={label} style={{
          backgroundColor: '#0d0d0d',
          border: `1px solid ${t.border}`,
          borderRadius: '8px',
          padding: '10px 12px',
        }}>
          <div style={{ fontSize: '11px', color: t.muted, marginBottom: '5px', letterSpacing: '0.03em', textTransform: 'uppercase' }}>{label}</div>
          <div style={{ fontSize: '13px', fontWeight: 500, color: t.text, fontFamily: t.mono }}>{value}</div>
        </div>
      ))}
    </div>
  );
}

// ── Resource card ─────────────────────────────────────────────────────────────

function ResourceCard({ icon: Icon, title, badge, children }) {
  return (
    <div style={{
      backgroundColor: t.surface,
      border: `1px solid ${t.border}`,
      borderRadius: '10px',
      padding: '20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {Icon && <Icon size={15} strokeWidth={1.5} color={t.subtle} />}
          <span style={{ fontSize: '13px', fontWeight: 500, color: t.text, letterSpacing: '-0.01em' }}>{title}</span>
        </div>
        {badge && <span style={{ fontSize: '11px', color: t.muted, fontFamily: t.mono }}>{badge}</span>}
      </div>
      {children}
    </div>
  );
}

function ResourceCardSkeleton() {
  return (
    <div style={{ backgroundColor: t.surface, border: `1px solid ${t.border}`, borderRadius: '10px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <Skeleton width="100px" height="13px" />
      <Skeleton width="100%" height="3px" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' }}>
        <Skeleton height="52px" radius="8px" />
        <Skeleton height="52px" radius="8px" />
        <Skeleton height="52px" radius="8px" />
      </div>
    </div>
  );
}

// ── Server row ────────────────────────────────────────────────────────────────

function ServerRow({ server, onStart, onStop }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '12px 16px',
      borderRadius: '8px',
      backgroundColor: '#0d0d0d',
      border: `1px solid ${t.border}`,
      transition: 'background 0.15s',
    }}
      onMouseEnter={e => e.currentTarget.style.backgroundColor = t.surfaceHov}
      onMouseLeave={e => e.currentTarget.style.backgroundColor = '#0d0d0d'}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
        <span style={{
          width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0,
          backgroundColor: server.installing ? t.warning : server.running ? t.success : t.muted,
        }} />
        <div style={{ minWidth: 0 }}>
          <Link to={`/servers/${server.id}`} style={{
            fontSize: '13px', fontWeight: 500, color: t.text, textDecoration: 'none',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block',
          }}>
            {server.name}
          </Link>
          <div style={{ fontSize: '11px', color: t.muted, marginTop: '2px' }}>
            Port {server.port} &middot; {server.ram} MB {server.version ? `&middot; MC ${server.version}` : ''}
            {server.installing ? ' &middot; Installing...' : server.running && server.uptime ? ` &middot; Up ${uptime(server.uptime)}` : ''}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
        {server.installing ? (
          <span style={{ fontSize: '11px', color: t.warning, fontFamily: t.mono }}>installing</span>
        ) : server.running ? (
          <button onClick={() => onStop(server.id)} title="Stop" style={{
            background: 'none', border: `1px solid ${t.borderMid}`, borderRadius: '6px',
            padding: '6px', cursor: 'pointer', color: t.danger, display: 'flex',
            transition: 'background 0.15s',
          }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
            onMouseLeave={e => e.currentTarget.style.background = 'none'}
          >
            <Square size={13} strokeWidth={2} fill="currentColor" />
          </button>
        ) : (
          <button onClick={() => onStart(server.id)} title="Start" style={{
            background: 'none', border: `1px solid ${t.borderMid}`, borderRadius: '6px',
            padding: '6px', cursor: 'pointer', color: t.success, display: 'flex',
            transition: 'background 0.15s',
          }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(34,197,94,0.1)'}
            onMouseLeave={e => e.currentTarget.style.background = 'none'}
          >
            <Play size={13} strokeWidth={2} fill="currentColor" />
          </button>
        )}
        <Link to={`/servers/${server.id}/console`} title="Console" style={{
          background: 'none', border: `1px solid ${t.borderMid}`, borderRadius: '6px',
          padding: '6px', cursor: 'pointer', color: t.subtle, display: 'flex', textDecoration: 'none',
          transition: 'background 0.15s',
        }}
          onMouseEnter={e => e.currentTarget.style.background = t.surfaceHov}
          onMouseLeave={e => e.currentTarget.style.background = 'none'}
        >
          <Terminal size={13} strokeWidth={2} />
        </Link>
      </div>
    </div>
  );
}

function ServerRowSkeleton() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '12px 16px', borderRadius: '8px',
      backgroundColor: '#0d0d0d', border: `1px solid ${t.border}`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <Skeleton width="8px" height="8px" radius="50%" />
        <div>
          <Skeleton width="120px" height="13px" style={{ marginBottom: '4px' }} />
          <Skeleton width="160px" height="10px" />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '6px' }}>
        <Skeleton width="28px" height="28px" radius="6px" />
        <Skeleton width="28px" height="28px" radius="6px" />
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetch_ = async () => { try { setData(await dashboard.get()); } catch {} };
    fetch_();
    const id = setInterval(fetch_, 5000);
    return () => clearInterval(id);
  }, []);

  const handleStart = async (id) => {
    try { await serversApi.start(id); setData(await dashboard.get()); } catch {}
  };

  const handleStop = async (id) => {
    try { await serversApi.stop(id); setTimeout(async () => { setData(await dashboard.get()); }, 3000); } catch {}
  };

  const serverList = data?.servers?.list || [];

  return (
    <div style={{ fontFamily: t.sans, color: t.text }}>
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>

      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '20px', fontWeight: '600', letterSpacing: '-0.02em', margin: 0 }}>Dashboard</h1>
        <p style={{ fontSize: '13px', color: t.subtle, marginTop: '4px' }}>System overview and server statistics</p>
      </div>

      {/* Stat row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', marginBottom: '24px' }}>
        {data ? (
          <>
            <StatCard title="Total Servers" value={data.servers.total} icon={Server} />
            <StatCard title="Online"        value={data.servers.online}  icon={Activity} valueColor={t.success} />
            <StatCard title="Offline"       value={data.servers.offline} icon={Activity} valueColor={t.danger} />
          </>
        ) : (
          Array.from({ length: 3 }).map((_, i) => <StatCardSkeleton key={i} />)
        )}
      </div>

      {/* Servers list */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 500, color: t.text, letterSpacing: '-0.01em', margin: 0 }}>Servers</h2>
          {serverList.length > 0 && (
            <Link to="/servers" style={{ fontSize: '12px', color: t.subtle, textDecoration: 'none' }}>
              View all &rarr;
            </Link>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {data ? (
            serverList.length === 0 ? (
              <div style={{
                padding: '32px 16px', textAlign: 'center', fontSize: '13px', color: t.muted,
                border: `1px dashed ${t.border}`, borderRadius: '8px',
              }}>
                No servers yet
              </div>
            ) : (
              serverList.map(s => (
                <ServerRow key={s.id} server={s} onStart={handleStart} onStop={handleStop} />
              ))
            )
          ) : (
            Array.from({ length: 3 }).map((_, i) => <ServerRowSkeleton key={i} />)
          )}
        </div>
      </div>

      {/* Resource cards */}
      {data ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>

          {/* CPU */}
          <ResourceCard icon={Cpu} title="CPU" badge={`${data.cpu.cores} cores`}>
            <Bar value={data.cpu.usage} max={100} />
          </ResourceCard>

          {/* Memory */}
          <ResourceCard icon={MemoryStick} title="Memory">
            <Bar value={data.memory.used} max={data.memory.total} />
            <MiniTiles items={[
              { label: 'Used',  value: formatBytes(data.memory.used) },
              { label: 'Free',  value: formatBytes(data.memory.free) },
              { label: 'Total', value: formatBytes(data.memory.total) },
            ]} />
          </ResourceCard>

          {/* Disks */}
          {data.disk?.map((disk, i) => (
            <ResourceCard key={i} icon={HardDrive} title="Disk" badge={disk.mount}>
              <Bar value={disk.used} max={disk.total} />
              <MiniTiles items={[
                { label: 'Used',  value: formatBytes(disk.used) },
                { label: 'Free',  value: formatBytes(disk.free) },
                { label: 'Total', value: formatBytes(disk.total) },
              ]} />
            </ResourceCard>
          ))}

        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
          {Array.from({ length: 2 }).map((_, i) => <ResourceCardSkeleton key={i} />)}
        </div>
      )}
    </div>
  );
}
