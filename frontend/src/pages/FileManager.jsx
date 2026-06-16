import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { files as filesApi, servers as serversApi } from '../services/api';
import ToastContainer, { useToast } from '../components/Toast';
import { ChevronRight, File, Folder, Upload, X, FileText, Loader } from 'lucide-react';

const t = {
  bg:        '#0a0a0a',
  surface:   '#111',
  surface2:  '#0d0d0d',
  border:    '#1a1a1a',
  borderMid: '#2e2e2e',
  text:      '#ededed',
  muted:     '#555',
  subtle:    '#888',
  success:   '#22c55e',
  danger:    '#ef4444',
  warning:   '#f59e0b',
  sans:      "'Geist', 'Inter', system-ui, sans-serif",
  mono:      "'Geist Mono', 'Fira Code', monospace",
};

const langMap = {
  properties: 'ini', json: 'json', yml: 'yaml', yaml: 'yaml',
  js: 'javascript', html: 'html', css: 'css', xml: 'xml',
  txt: 'plaintext', log: 'plaintext', cfg: 'ini', conf: 'ini',
};

// ── Skeleton ──────────────────────────────────────────────────────────────────

function Skeleton({ width = '100%', height = '14px', radius = '4px', style = {} }) {
  return <div style={{ width, height, borderRadius: radius, backgroundColor: '#1a1a1a', animation: 'pulse 1.6s ease-in-out infinite', ...style }} />;
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function FileManager() {
  const { id } = useParams();
  const [server, setServer]           = useState(null);
  const [entries, setEntries]         = useState([]);
  const [currentPath, setCurrentPath] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileContent, setFileContent] = useState('');
  const [modified, setModified]       = useState(false);
  const [saving, setSaving]           = useState(false);
  const [hoveredEntry, setHoveredEntry] = useState(null);
  const { toasts, addToast, removeToast } = useToast();

  useEffect(() => { serversApi.get(id).then(setServer).catch(() => {}); }, [id]);

  const loadFiles = useCallback(async (path) => {
    try { setEntries(await filesApi.list(id, path)); } catch {}
  }, [id]);

  useEffect(() => { loadFiles(currentPath); }, [currentPath, loadFiles]);

  const openFile = async (filePath) => {
    try {
      const data = await filesApi.get(id, filePath);
      setSelectedFile(filePath);
      setFileContent(data.content);
      setModified(false);
    } catch {}
  };

  const saveFile = async () => {
    if (!selectedFile) return;
    setSaving(true);
    try {
      await filesApi.save(id, selectedFile, fileContent);
      setModified(false);
      addToast('File saved', 'success');
    } catch (err) { addToast(err.message); }
    setSaving(false);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await filesApi.upload(id, file, currentPath);
      loadFiles(currentPath);
      addToast('File uploaded', 'success');
    } catch (err) { addToast(err.message); }
    e.target.value = '';
  };

  const deleteEntry = async (entryPath, e) => {
    e.stopPropagation();
    try {
      await filesApi.delete(id, entryPath);
      if (selectedFile === entryPath) { setSelectedFile(null); setFileContent(''); }
      loadFiles(currentPath);
      addToast('Deleted', 'success');
    } catch (err) { addToast(err.message); }
  };

  const parentPath = currentPath ? currentPath.split('/').slice(0, -1).join('/') : '';
  const fileExt    = selectedFile?.split('.').pop() || 'plaintext';
  const editorLang = langMap[fileExt] || 'plaintext';

  if (!server) return (
    <div style={{ fontFamily: t.sans }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
      <Skeleton width="180px" height="12px" style={{ marginBottom: '20px' }} />
      <div style={{ display: 'flex', gap: '10px', height: 'calc(100vh - 10rem)' }}>
        <Skeleton width="240px" height="100%" radius="10px" />
        <Skeleton width="100%" height="100%" radius="10px" />
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 6rem)', fontFamily: t.sans, color: t.text }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: t.muted, marginBottom: '16px', flexShrink: 0 }}>
        {[
          { label: 'Servers', to: '/servers' },
          { label: server.name, to: `/servers/${id}` },
          { label: 'Files' },
        ].map((crumb, i, arr) => (
          <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {crumb.to ? (
              <Link to={crumb.to} style={{ color: t.muted, textDecoration: 'none' }}
                onMouseEnter={e => e.currentTarget.style.color = t.text}
                onMouseLeave={e => e.currentTarget.style.color = t.muted}
              >{crumb.label}</Link>
            ) : (
              <span style={{ color: t.subtle }}>{crumb.label}</span>
            )}
            {i < arr.length - 1 && <span style={{ color: t.border }}>/</span>}
          </span>
        ))}
      </div>

      {/* Layout */}
      <div style={{ flex: 1, display: 'flex', gap: '10px', overflow: 'hidden' }}>

        {/* Sidebar */}
        <div style={{
          width: '240px', flexShrink: 0, display: 'flex', flexDirection: 'column',
          backgroundColor: t.surface, border: `1px solid ${t.border}`, borderRadius: '10px',
          overflow: 'hidden',
        }}>
          {/* Sidebar header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderBottom: `1px solid ${t.border}`, flexShrink: 0 }}>
            <span style={{ fontSize: '12px', fontWeight: '500', color: t.subtle }}>Files</span>
            <label style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '26px', height: '26px', borderRadius: '6px', border: `1px solid ${t.borderMid}`, color: t.muted, cursor: 'pointer', transition: 'background 0.1s' }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#1a1a1a'; e.currentTarget.style.color = t.text; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = t.muted; }}
            >
              <Upload size={12} strokeWidth={1.5} />
              <input type="file" style={{ display: 'none' }} onChange={handleUpload} />
            </label>
          </div>

          {/* Path bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '7px 12px', borderBottom: `1px solid ${t.border}`, flexShrink: 0 }}>
            {currentPath ? (
              <button onClick={() => setCurrentPath(parentPath)} style={{ background: 'none', border: 'none', color: t.subtle, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px', fontSize: '11px', padding: 0, fontFamily: t.mono }}
                onMouseEnter={e => e.currentTarget.style.color = t.text}
                onMouseLeave={e => e.currentTarget.style.color = t.subtle}
              >
                <ChevronRight size={11} strokeWidth={2} style={{ transform: 'rotate(180deg)' }} />
                ..
              </button>
            ) : null}
            <span style={{ fontSize: '11px', color: t.muted, fontFamily: t.mono, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              /{currentPath || ''}
            </span>
          </div>

          {/* Entry list */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '6px' }}>
            {entries.length === 0 ? (
              <p style={{ fontSize: '12px', color: t.muted, textAlign: 'center', padding: '32px 0' }}>Empty directory</p>
            ) : entries.map(entry => {
              const isSelected = selectedFile === entry.path;
              const isHovered  = hoveredEntry === entry.path;
              return (
                <div
                  key={entry.path}
                  onClick={() => entry.directory ? setCurrentPath(entry.path) : openFile(entry.path)}
                  onMouseEnter={() => setHoveredEntry(entry.path)}
                  onMouseLeave={() => setHoveredEntry(null)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '5px 8px', borderRadius: '6px', cursor: 'pointer',
                    backgroundColor: isSelected ? '#161616' : isHovered ? '#141414' : 'transparent',
                    transition: 'background 0.1s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0, flex: 1 }}>
                    {entry.directory
                      ? <Folder size={13} strokeWidth={1.5} color={t.muted} style={{ flexShrink: 0 }} />
                      : <File    size={13} strokeWidth={1.5} color={isSelected ? t.subtle : t.muted} style={{ flexShrink: 0 }} />
                    }
                    <span style={{ fontSize: '12px', color: isSelected ? t.text : t.subtle, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: t.mono }}>
                      {entry.name}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0, marginLeft: '6px' }}>
                    {entry.size != null && (
                      <span style={{ fontSize: '10px', color: t.muted, fontFamily: t.mono }}>
                        {entry.size > 1024 ? `${(entry.size / 1024).toFixed(0)}KB` : `${entry.size}B`}
                      </span>
                    )}
                    {isHovered && (
                      <button
                        onClick={(e) => deleteEntry(entry.path, e)}
                        style={{ background: 'none', border: 'none', color: t.danger, cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center', borderRadius: '3px' }}
                      >
                        <X size={11} strokeWidth={2} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Editor panel */}
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column',
          backgroundColor: t.surface, border: `1px solid ${t.border}`, borderRadius: '10px',
          overflow: 'hidden',
        }}>
          {selectedFile ? (
            <>
              {/* Editor header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 14px', height: '40px', borderBottom: `1px solid ${t.border}`, flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                  <FileText size={13} strokeWidth={1.5} color={t.muted} />
                  <span style={{ fontSize: '12px', color: t.subtle, fontFamily: t.mono, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {selectedFile}
                  </span>
                  {modified && (
                    <span style={{ fontSize: '10px', color: t.warning, fontWeight: '500', flexShrink: 0 }}>unsaved</span>
                  )}
                </div>
                <button
                  onClick={saveFile}
                  disabled={saving || !modified}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                    height: '26px', padding: '0 12px', borderRadius: '5px',
                    fontSize: '12px', fontWeight: '500', fontFamily: t.sans,
                    cursor: (saving || !modified) ? 'not-allowed' : 'pointer',
                    opacity: (saving || !modified) ? 0.4 : 1,
                    backgroundColor: t.text, color: '#0a0a0a', border: 'none',
                    letterSpacing: '-0.01em', flexShrink: 0,
                  }}
                >
                  {saving ? <><Loader size={11} strokeWidth={2} style={{ animation: 'spin 1s linear infinite' }} /> Saving…</> : 'Save'}
                </button>
              </div>

              {/* Monaco editor */}
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <Editor
                  height="100%"
                  defaultLanguage={editorLang}
                  theme="vs-dark"
                  value={fileContent}
                  onChange={(v) => { setFileContent(v); setModified(true); }}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 12,
                    fontFamily: t.mono,
                    lineNumbers: 'on',
                    scrollBeyondLastLine: false,
                    wordWrap: 'on',
                    padding: { top: 12, bottom: 12 },
                    renderLineHighlight: 'none',
                    overviewRulerBorder: false,
                  }}
                />
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', border: `1px solid ${t.border}`, backgroundColor: t.surface2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileText size={18} strokeWidth={1.5} color={t.muted} />
              </div>
              <p style={{ fontSize: '13px', color: t.muted, margin: 0 }}>Select a file to edit</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}