import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { servers as serversApi } from '../services/api';
import { Users, RefreshCw, Sword, Ham, Heart, Ban, Gift, X, Copy, Check, Search } from 'lucide-react';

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

const COMMON_ITEMS = [
  'diamond', 'diamond_sword', 'diamond_pickaxe', 'diamond_axe', 'diamond_shovel', 'diamond_helmet',
  'diamond_chestplate', 'diamond_leggings', 'diamond_boots', 'netherite_ingot', 'netherite_sword',
  'netherite_pickaxe', 'netherite_axe', 'netherite_helmet', 'netherite_chestplate',
  'netherite_leggings', 'netherite_boots', 'iron_ingot', 'iron_sword', 'iron_pickaxe',
  'iron_axe', 'iron_helmet', 'iron_chestplate', 'iron_leggings', 'iron_boots',
  'gold_ingot', 'golden_apple', 'enchanted_golden_apple', 'cooked_beef', 'bread',
  'golden_carrot', 'ender_pearl', 'ender_eye', 'blaze_rod', 'blaze_powder',
  'ghast_tear', 'nether_star', 'elytra', 'shulker_shell', 'totem_of_undying',
  'experience_bottle', 'obsidian', 'crying_obsidian', 'redstone', 'redstone_block',
  'command_block', 'structure_block', 'barrier', 'netherite_block', 'diamond_block',
  'emerald', 'emerald_block', 'book', 'enchanted_book', 'anvil', 'enchanting_table',
  'ender_chest', 'beacon', 'conduit', 'trident', 'crossbow', 'bow', 'arrow',
  'spectral_arrow', 'shield', 'fishing_rod', 'carrot_on_a_stick', 'saddle',
  'spawner', 'sculk_sensor', 'sculk_shrieker', 'sculk_catalyst',
  'oak_planks', 'stone', 'cobblestone', 'deepslate', 'netherrack', 'end_stone',
  'grass_block', 'dirt', 'sand', 'gravel', 'water_bucket', 'lava_bucket',
  'milk_bucket', 'potion', 'splash_potion', 'lingering_potion',
];

function GiveModal({ player, onClose, onGive }) {
  const [item, setItem] = useState('');
  const [amount, setAmount] = useState(1);
  const [filter, setFilter] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const filtered = COMMON_ITEMS.filter(i =>
    i.includes(filter.toLowerCase().replace(/\s+/g, '_'))
  ).slice(0, 20);

  const handleGive = () => {
    if (!item.trim()) return;
    onGive(player, item.trim().toLowerCase().replace(/\s+/g, '_'), amount);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        backgroundColor: t.surface, border: `1px solid ${t.borderMid}`,
        borderRadius: '12px', padding: '20px', width: '380px',
        fontFamily: t.sans,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '600', color: t.text }}>Give Items</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: t.muted, cursor: 'pointer', padding: '4px', borderRadius: '4px', display: 'flex' }}>
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '13px', color: t.subtle, margin: '0 0 14px' }}>
          Giving items to <span style={{ color: t.text, fontFamily: t.mono }}>{player}</span>
        </p>

        <div style={{ position: 'relative', marginBottom: '12px' }}>
          <label style={{ fontSize: '11px', color: t.muted, fontWeight: '500', display: 'block', marginBottom: '6px' }}>Item</label>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              value={item}
              onChange={e => { setItem(e.target.value); setFilter(e.target.value); setShowSuggestions(true); }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              placeholder="e.g. diamond_sword"
              style={{
                width: '100%', padding: '8px 10px', borderRadius: '6px',
                border: `1px solid ${t.borderMid}`, backgroundColor: t.bg,
                color: t.text, fontSize: '13px', fontFamily: t.mono, outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            <Search size={14} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: t.muted, pointerEvents: 'none' }} />
          </div>
          {showSuggestions && filter && (
            <div style={{
              position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10,
              backgroundColor: t.surface, border: `1px solid ${t.borderMid}`,
              borderRadius: '6px', marginTop: '4px', maxHeight: '200px', overflowY: 'auto',
            }}>
              {filtered.map(itemName => (
                <div key={itemName}
                  onClick={() => { setItem(itemName); setShowSuggestions(false); }}
                  style={{
                    padding: '6px 10px', fontSize: '12px', fontFamily: t.mono,
                    color: t.text, cursor: 'pointer',
                  }}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = t.bg}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                >{itemName}</div>
              ))}
              {filtered.length === 0 && (
                <div style={{ padding: '8px 10px', fontSize: '12px', color: t.muted }}>No items found</div>
              )}
            </div>
          )}
        </div>

        <div style={{ marginBottom: '18px' }}>
          <label style={{ fontSize: '11px', color: t.muted, fontWeight: '500', display: 'block', marginBottom: '6px' }}>Amount</label>
          <input
            type="number"
            min={1}
            max={9999}
            value={amount}
            onChange={e => setAmount(Math.max(1, parseInt(e.target.value) || 1))}
            style={{
              width: '100%', padding: '8px 10px', borderRadius: '6px',
              border: `1px solid ${t.borderMid}`, backgroundColor: t.bg,
              color: t.text, fontSize: '13px', fontFamily: t.mono, outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={onClose} style={{
            flex: 1, height: '34px', borderRadius: '6px', fontSize: '13px', fontWeight: '500',
            cursor: 'pointer', border: `1px solid ${t.borderMid}`, backgroundColor: 'transparent', color: t.subtle,
            fontFamily: t.sans,
          }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = t.bg; e.currentTarget.style.color = t.text; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = t.subtle; }}
          >Cancel</button>
          <button onClick={handleGive} style={{
            flex: 1, height: '34px', borderRadius: '6px', fontSize: '13px', fontWeight: '500',
            cursor: 'pointer', border: 'none', backgroundColor: t.text, color: '#0a0a0a',
            fontFamily: t.sans,
          }}>Give</button>
        </div>
      </div>
    </div>
  );
}

function Btn({ children, onClick, variant = 'ghost', small, disabled, ...props }) {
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
        letterSpacing: '-0.01em', transition: 'background 0.1s, color 0.1s',
      }}
      onMouseEnter={e => { if (!disabled) { e.currentTarget.style.backgroundColor = v.hoverBg; e.currentTarget.style.color = v.hoverColor; }}}
      onMouseLeave={e => { if (!disabled) { e.currentTarget.style.backgroundColor = v.bg; e.currentTarget.style.color = v.color; }}}
      {...props}
    >{children}</button>
  );
}

export default function ServerPlayers() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [players, setPlayers] = useState({ all: [], online: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('online');
  const [giveModal, setGiveModal] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [server, setServer] = useState(null);

  const fetchPlayers = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([
        serversApi.players(id),
        serversApi.get(id).catch(() => null),
      ]);
      setPlayers(p);
      setServer(s);
    } catch { setPlayers({ all: [], online: [] }); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchPlayers(); }, [fetchPlayers]);

  const sendAction = async (player, action) => {
    let cmd;
    switch (action) {
      case 'kick':  cmd = `/kick ${player}`; break;
      case 'kill':  cmd = `/kill ${player}`; break;
      case 'feed':  cmd = `/feed ${player}`; break;
      case 'heal':  cmd = `/heal ${player}`; break;
      default: return;
    }
    setFeedback({ type: 'info', text: `Sent: ${cmd}` });
    setTimeout(() => setFeedback(null), 2000);
    await serversApi.command(id, cmd).catch(() => {});
  };

  const handleGive = async (player, item, amount) => {
    const cmd = `/give ${player} ${item} ${amount}`;
    setFeedback({ type: 'info', text: `Sent: ${cmd}` });
    setTimeout(() => setFeedback(null), 2000);
    setGiveModal(null);
    await serversApi.command(id, cmd).catch(() => {});
  };

  const displayList = tab === 'online' ? players.online : players.all;

  return (
    <div style={{ fontFamily: t.sans, color: t.text }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Feedback toast */}
      {feedback && (
        <div style={{
          position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 200,
          padding: '10px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: '500',
          backgroundColor: t.successBg, border: `1px solid ${t.successBorder}`, color: t.success,
          fontFamily: t.mono,
        }}>{feedback.text}</div>
      )}

      {/* Give modal */}
      {giveModal && (
        <GiveModal player={giveModal} onClose={() => setGiveModal(null)} onGive={handleGive} />
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: t.muted, marginBottom: '8px' }}>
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
            <span style={{ color: t.subtle }}>Players</span>
          </div>
          <h1 style={{ fontSize: '20px', fontWeight: '600', letterSpacing: '-0.03em', margin: 0, color: t.text }}>
            Players
            {!loading && (
              <span style={{ fontSize: '13px', fontWeight: '400', color: t.muted, marginLeft: '8px' }}>
                {players.online.length} / {players.all.length} online
              </span>
            )}
          </h1>
        </div>
        <Btn onClick={fetchPlayers} disabled={loading}>
          {loading ? <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <RefreshCw size={13} />}
          Refresh
        </Btn>
      </div>

      {/* Status */}
      {!loading && !server?.running && (
        <div style={{
          padding: '10px 14px', borderRadius: '6px', marginBottom: '16px',
          backgroundColor: t.dangerBg, border: `1px solid ${t.dangerBorder}`, color: t.danger,
          fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px',
        }}>
          Server is offline. Start the server to see players.
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '16px', borderBottom: `1px solid ${t.border}`, paddingBottom: '0' }}>
        {[
          { key: 'online', label: 'Online', count: players.online.length },
          { key: 'all', label: 'All Players', count: players.all.length },
        ].map(tabItem => (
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
            {tabItem.label}
            <span style={{
              fontSize: '11px', fontFamily: t.mono, color: tab === tabItem.key ? t.subtle : t.muted,
              backgroundColor: t.bg, padding: '1px 6px', borderRadius: '99px',
            }}>{tabItem.count}</span>
          </button>
        ))}
      </div>

      {/* Player list */}
      {loading ? (
        <div style={{ padding: '40px 0', textAlign: 'center', color: t.muted, fontSize: '13px' }}>
          <Loader size={20} style={{ animation: 'spin 1s linear infinite', marginBottom: '12px' }} />
          <p style={{ margin: 0 }}>Fetching players…</p>
        </div>
      ) : displayList.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '40px 0', color: t.muted, fontSize: '13px',
          border: `1px dashed ${t.border}`, borderRadius: '10px',
        }}>
          <Users size={28} style={{ opacity: 0.3, marginBottom: '12px' }} />
          <p style={{ margin: '0 0 4px' }}>No players online</p>
          <p style={{ margin: 0, fontSize: '12px', color: t.muted }}>Players will appear here when they join the server</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {displayList.map(player => (
            <div key={player} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '10px 14px', borderRadius: '8px',
              backgroundColor: t.surface, border: `1px solid ${t.border}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: '28px', height: '28px', borderRadius: '50%',
                  backgroundColor: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '11px', fontWeight: '600', color: '#0a0a0a', flexShrink: 0,
                }}>
                  {player[0].toUpperCase()}
                </div>
                <span style={{ fontSize: '13px', fontWeight: '500', color: t.text, fontFamily: t.mono }}>
                  {player}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                <Btn small onClick={() => sendAction(player, 'kill')} variant="danger" title="Kill player">
                  <Sword size={12} /> Kill
                </Btn>
                <Btn small onClick={() => sendAction(player, 'feed')} title="Feed player">
                  <Ham size={12} /> Feed
                </Btn>
                <Btn small onClick={() => sendAction(player, 'heal')} title="Heal player">
                  <Heart size={12} /> Heal
                </Btn>
                <Btn small onClick={() => sendAction(player, 'kick')} variant="danger" title="Kick player">
                  <Ban size={12} /> Kick
                </Btn>
                <Btn small onClick={() => setGiveModal(player)} title="Give items">
                  <Gift size={12} /> Give
                </Btn>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Mini Loader component (inline since not in imports)
function Loader({ size, style }) {
  return <RefreshCw size={size} style={style} />;
}
