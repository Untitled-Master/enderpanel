import { useState, useCallback } from 'react';
import { X } from 'lucide-react';

let toastId = 0;

export function useToast() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'error', duration = 4000) => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return { toasts, addToast, removeToast };
}

export default function ToastContainer({ toasts, removeToast }) {
  if (!toasts?.length) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`px-4 py-3 rounded-xl shadow-xl border text-sm font-medium flex items-center gap-3 animate-slide-in ${
            t.type === 'success'
              ? 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success)]/20'
              : 'bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-[var(--color-danger)]/20'
          }`}
        >
          <span className="flex-1">{t.message}</span>
          <button onClick={() => removeToast(t.id)} className="opacity-60 hover:opacity-100 transition-opacity">
            <X size={14} strokeWidth={2} />
          </button>
        </div>
      ))}
    </div>
  );
}
