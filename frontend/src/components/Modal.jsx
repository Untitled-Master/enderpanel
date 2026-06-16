import { useEffect, useRef } from 'react';

export default function Modal({ open, onClose, title, children, actions, wide }) {
  const overlayRef = useRef();

  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className={`bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl shadow-2xl w-full mx-auto animate-scale-in ${wide ? 'max-w-lg' : 'max-w-md'}`}>
        {title && (
          <div className="px-6 pt-5 pb-0">
            {typeof title === 'string' ? (
              <h2 className="text-lg font-semibold">{title}</h2>
            ) : (
              title
            )}
          </div>
        )}
        {children && <div className="px-6 py-4 text-sm text-[var(--color-text-secondary)]">{children}</div>}
        {actions && (
          <div className="px-6 pb-5 pt-2 flex gap-3 justify-end">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
