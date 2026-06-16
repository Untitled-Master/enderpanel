import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { backups as backupsApi, servers as serversApi } from '../services/api';
import ToastContainer, { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import { Archive, Download, RotateCcw, Trash2, Plus } from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleString();
}

export default function Backups() {
  const { id } = useParams();
  const [server, setServer] = useState(null);
  const [backups, setBackups] = useState([]);
  const [creating, setCreating] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { toasts, addToast, removeToast } = useToast();

  useEffect(() => {
    serversApi.get(id).then(setServer).catch(() => {});
  }, [id]);

  const loadBackups = async () => {
    try {
      const data = await backupsApi.list(id);
      setBackups(data);
    } catch {}
  };

  useEffect(() => { loadBackups(); }, [id]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      await backupsApi.create(id);
      loadBackups();
      addToast('Backup created', 'success');
    } catch (err) {
      addToast(err.message);
    }
    setCreating(false);
  };

  const handleRestore = async () => {
    if (!restoreTarget) return;
    try {
      await backupsApi.restore(id, restoreTarget);
      addToast('Backup restored', 'success');
    } catch (err) {
      addToast(err.message);
    }
    setRestoreTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await backupsApi.delete(id, deleteTarget);
      loadBackups();
      addToast('Backup deleted', 'success');
    } catch (err) {
      addToast(err.message);
    }
    setDeleteTarget(null);
  };

  if (!server) return (
    <div className="space-y-4">
      <div className="skeleton h-5 w-48" />
      <div className="skeleton h-8 w-64" />
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => <div key={i} className="card"><div className="skeleton h-12" /></div>)}
      </div>
    </div>
  );

  return (
    <div>
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="breadcrumb">
        <Link to="/servers">Servers</Link>
        <span className="opacity-40">/</span>
        <Link to={`/servers/${id}`} className="hover:text-[var(--color-text-primary)]">{server.name}</Link>
        <span className="opacity-40">/</span>
        <span className="text-[var(--color-text-primary)] font-medium">Backups</span>
      </div>

      <Modal
        open={!!restoreTarget}
        onClose={() => setRestoreTarget(null)}
        title="Restore Backup"
        actions={
          <>
            <button onClick={() => setRestoreTarget(null)} className="btn-secondary">Cancel</button>
            <button onClick={handleRestore} className="btn-primary">Restore</button>
          </>
        }
      >
        Restoring <strong>{restoreTarget}</strong> will overwrite current server files. This cannot be undone.
      </Modal>

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Backup"
        actions={
          <>
            <button onClick={() => setDeleteTarget(null)} className="btn-secondary">Cancel</button>
            <button onClick={handleDelete} className="btn-danger">Delete</button>
          </>
        }
      >
        Are you sure you want to delete <strong>{deleteTarget}</strong>?
      </Modal>

      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="page-title">Backups</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">Backup and restore server files</p>
        </div>
        <button onClick={handleCreate} className="btn-primary" disabled={creating}>
          <Plus size={18} strokeWidth={2} />
          {creating ? 'Creating...' : 'Create Backup'}
        </button>
      </div>

      {backups.length === 0 ? (
        <div className="card py-16 text-center">
          <Archive size={40} strokeWidth={1} className="mx-auto mb-3 text-[var(--color-text-muted)] opacity-30" />
          <p className="text-[var(--color-text-secondary)]">No backups yet</p>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">Create your first backup</p>
          <button onClick={handleCreate} className="btn-primary mt-4" disabled={creating}>
            <Plus size={16} strokeWidth={2} />
            {creating ? 'Creating...' : 'Create Backup'}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {backups.map(backup => (
            <div key={backup.name} className="card flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate text-sm">{backup.name}</div>
                <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  {formatBytes(backup.size)} &middot; {formatDate(backup.created)}
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <a
                  href={backupsApi.downloadUrl(id, backup.name)}
                  className="btn-ghost text-xs border border-[var(--color-border)]"
                  download
                >
                  <Download size={14} strokeWidth={1.5} />
                </a>
                <button
                  onClick={() => setRestoreTarget(backup.name)}
                  className="btn-ghost text-xs border border-[var(--color-border)]"
                >
                  <RotateCcw size={14} strokeWidth={1.5} />
                </button>
                <button
                  onClick={() => setDeleteTarget(backup.name)}
                  className="btn-ghost text-xs border border-[var(--color-border)] text-[var(--color-danger)]"
                >
                  <Trash2 size={14} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
