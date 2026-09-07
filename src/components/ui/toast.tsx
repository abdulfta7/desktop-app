'use client';

import * as React from 'react';
import * as ToastPrimitive from '@radix-ui/react-toast';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ─── Types ─────────────────────────────── */
type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastData {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

/* ─── Context ────────────────────────────── */
interface ToastContextValue {
  toast: (data: Omit<ToastData, 'id'>) => void;
  success: (title: string, description?: string) => void;
  error:   (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
  info:    (title: string, description?: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

/* ─── Styles ─────────────────────────────── */
const META: Record<ToastType, { icon: React.ElementType; bar: string; icon_color: string; bg: string; border: string }> = {
  success: { icon: CheckCircle,  bar: 'bg-emerald-500', icon_color: 'text-emerald-500', bg: 'bg-white', border: 'border-emerald-100' },
  error:   { icon: XCircle,      bar: 'bg-rose-500',    icon_color: 'text-rose-500',    bg: 'bg-white', border: 'border-rose-100'    },
  warning: { icon: AlertCircle,  bar: 'bg-amber-500',   icon_color: 'text-amber-500',   bg: 'bg-white', border: 'border-amber-100'   },
  info:    { icon: Info,         bar: 'bg-blue-500',    icon_color: 'text-blue-500',    bg: 'bg-white', border: 'border-blue-100'    },
};

/* ─── Provider ────────────────────────────── */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastData[]>([]);

  const add = React.useCallback((data: Omit<ToastData, 'id'>) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev.slice(-4), { ...data, id }]); // max 5
  }, []);

  const remove = React.useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const ctx: ToastContextValue = React.useMemo(() => ({
    toast:   add,
    success: (title, description) => add({ type: 'success', title, description }),
    error:   (title, description) => add({ type: 'error',   title, description }),
    warning: (title, description) => add({ type: 'warning', title, description }),
    info:    (title, description) => add({ type: 'info',    title, description }),
  }), [add]);

  return (
    <ToastContext.Provider value={ctx}>
      <ToastPrimitive.Provider swipeDirection="left" duration={4000}>
        {children}

        {toasts.map(t => {
          const m = META[t.type];
          return (
            <ToastPrimitive.Root
              key={t.id}
              onOpenChange={open => { if (!open) remove(t.id); }}
              className={cn(
                'relative flex items-start gap-3 rounded-2xl border shadow-xl p-4 pr-10 w-[360px] max-w-[calc(100vw-2rem)]',
                'data-[state=open]:animate-slide-right',
                'data-[state=closed]:animate-fade-in data-[swipe=end]:animate-fade-in',
                m.bg, m.border
              )}
            >
              {/* Colour bar */}
              <div className={cn('absolute top-0 right-0 bottom-0 w-1 rounded-r-2xl rounded-l-none', m.bar)} />

              {/* Icon */}
              <m.icon className={cn('w-5 h-5 shrink-0 mt-0.5', m.icon_color)} />

              {/* Text */}
              <div className="flex-1 min-w-0">
                <ToastPrimitive.Title className="text-sm font-bold text-slate-800 leading-snug">
                  {t.title}
                </ToastPrimitive.Title>
                {t.description && (
                  <ToastPrimitive.Description className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {t.description}
                  </ToastPrimitive.Description>
                )}
              </div>

              {/* Close */}
              <ToastPrimitive.Close className="absolute top-3 left-3 text-slate-400 hover:text-slate-600 transition-colors rounded-lg p-0.5 hover:bg-slate-100">
                <X className="w-3.5 h-3.5" />
              </ToastPrimitive.Close>
            </ToastPrimitive.Root>
          );
        })}

        <ToastPrimitive.Viewport
          className="fixed bottom-5 left-5 flex flex-col gap-2.5 z-[9999] outline-none"
        />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}
