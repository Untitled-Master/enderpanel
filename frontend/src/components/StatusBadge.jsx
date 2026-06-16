export default function StatusBadge({ status, running, size = 'sm' }) {
  const isRunning = running || status === 'running';

  const sizeClass = size === 'sm' ? 'text-xs' : 'text-sm';

  return (
    <span className={isRunning ? 'badge-green' : 'badge-red'}>
      <span className={`inline-block rounded-full ${size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2'} ${isRunning ? 'bg-[var(--color-success)]' : 'bg-[var(--color-danger)]'}`} />
      <span className={sizeClass}>{isRunning ? 'Running' : 'Offline'}</span>
    </span>
  );
}
