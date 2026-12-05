'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

type Kind = 'success' | 'error' | 'info';
type Toast = { id: number; message: string; kind: Kind };
const ToastContext = createContext<(message: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(ToastContext);

const COLORS: Record<Kind, string> = { success: 'bg-emerald-700', error: 'bg-red-700', info: 'bg-slate-700' };
let nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((message: string, kind: Kind = 'success') => {
    const id = ++nextId;
    setToasts((list) => [...list, { id, message, kind }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 space-y-2">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={`${COLORS[t.kind]} rounded-lg px-4 py-3 text-sm text-white shadow-lg`}>{t.message}</div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
