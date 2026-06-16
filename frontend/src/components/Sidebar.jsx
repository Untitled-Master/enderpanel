import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Server, LogOut } from 'lucide-react';

const t = {
  bg:       '#0a0a0a',
  border:   '#1a1a1a',
  text:     '#ededed',
  muted:    '#555',
  subtle:   '#888',
  hover:    '#111',
  active:   '#161616',
  danger:   '#ef4444',
  dangerBg: '#1a0808',
  sans:     "'Geist', 'Inter', system-ui, sans-serif",
};

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/servers', label: 'Servers', icon: Server },
];

const subLinks = ['Overview', 'Console', 'Files', 'Backups'];

// ── Nav item ──────────────────────────────────────────────────────────────────

function NavItem({ to, end, icon: Icon, label }) {
  return (
    <NavLink
      to={to}
      end={end}
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        gap: '9px',
        padding: '6px 10px',
        borderRadius: '6px',
        fontSize: '13px',
        fontWeight: isActive ? '500' : '400',
        color: isActive ? t.text : t.subtle,
        backgroundColor: isActive ? t.active : 'transparent',
        textDecoration: 'none',
        transition: 'background 0.1s, color 0.1s',
        cursor: 'pointer',
        letterSpacing: '-0.01em',
      })}
      onMouseEnter={e => { if (!e.currentTarget.dataset.active) e.currentTarget.style.backgroundColor = t.hover; }}
      onMouseLeave={e => { if (!e.currentTarget.dataset.active) e.currentTarget.style.backgroundColor = 'transparent'; }}
    >
      {({ isActive }) => (
        <>
          {Icon && <Icon size={15} strokeWidth={isActive ? 2 : 1.5} color={isActive ? t.text : t.muted} />}
          {label}
        </>
      )}
    </NavLink>
  );
}

// ── Sub nav item ──────────────────────────────────────────────────────────────

function SubItem({ to, label, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        gap: '9px',
        padding: '5px 10px',
        borderRadius: '6px',
        fontSize: '13px',
        fontWeight: isActive ? '500' : '400',
        color: isActive ? t.text : t.subtle,
        backgroundColor: isActive ? t.active : 'transparent',
        textDecoration: 'none',
        transition: 'background 0.1s, color 0.1s',
        letterSpacing: '-0.01em',
      })}
    >
      {label}
    </NavLink>
  );
}

// ── Sidebar button ────────────────────────────────────────────────────────────

function SideBtn({ onClick, icon: Icon, label, danger }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: '9px',
        padding: '6px 10px',
        borderRadius: '6px',
        fontSize: '13px',
        color: danger ? t.danger : t.subtle,
        backgroundColor: 'transparent',
        border: 'none',
        cursor: 'pointer',
        textAlign: 'left',
        letterSpacing: '-0.01em',
        transition: 'background 0.1s, color 0.1s',
      }}
      onMouseEnter={e => { e.currentTarget.style.backgroundColor = danger ? t.dangerBg : t.hover; if (!danger) e.currentTarget.style.color = t.text; }}
      onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = danger ? t.danger : t.subtle; }}
    >
      {Icon && <Icon size={15} strokeWidth={1.5} />}
      {label}
    </button>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function Sidebar() {
  const navigate  = useNavigate();
  const location  = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/login');
  };

  const serverId = location.pathname.startsWith('/servers/')
    ? location.pathname.split('/')[2]
    : null;

  const username = localStorage.getItem('username') || 'Admin';
  const initials = username.slice(0, 2).toUpperCase();

  return (
    <aside style={{
      width: '220px',
      backgroundColor: t.bg,
      borderRight: `1px solid ${t.border}`,
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      flexShrink: 0,
      fontFamily: t.sans,
    }}>

      {/* Logo */}
      <div style={{
        height: '52px',
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        borderBottom: `1px solid ${t.border}`,
        flexShrink: 0,
      }}>
        <span style={{ fontSize: '15px', fontWeight: '600', letterSpacing: '-0.03em', color: t.text }}>
          Ender<span style={{ color: t.muted, fontWeight: 400 }}>Panel</span>
        </span>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: '2px', overflowY: 'auto' }}>
        {links.map(link => (
          <NavItem key={link.to} to={link.to} end={link.to === '/'} icon={link.icon} label={link.label} />
        ))}

        {serverId && (
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: `1px solid ${t.border}` }}>
            <p style={{
              fontSize: '10px',
              fontWeight: '500',
              color: t.muted,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              padding: '0 10px',
              marginBottom: '4px',
            }}>
              Server
            </p>
            {subLinks.map(label => {
              const slug = label.toLowerCase();
              const to = label === 'Overview'
                ? `/servers/${serverId}`
                : `/servers/${serverId}/${slug}`;
              return (
                <SubItem key={label} to={to} label={label} end={label === 'Overview'} />
              );
            })}
          </div>
        )}
      </nav>

      {/* Footer */}
      <div style={{ padding: '8px', borderTop: `1px solid ${t.border}`, display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {/* User */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '9px',
          padding: '6px 10px',
          borderRadius: '6px',
        }}>
          <div style={{
            width: '22px',
            height: '22px',
            borderRadius: '50%',
            backgroundColor: '#1a1a1a',
            border: `1px solid ${t.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '9px',
            fontWeight: '600',
            color: t.subtle,
            flexShrink: 0,
            letterSpacing: '0.02em',
          }}>
            {initials}
          </div>
          <span style={{ fontSize: '13px', color: t.subtle, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '-0.01em' }}>
            {username}
          </span>
        </div>

        <SideBtn onClick={handleLogout} icon={LogOut} label="Log out" danger />
      </div>
    </aside>
  );
}