'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { AlertTriangle, Package, FileText, ShoppingBag, DollarSign, X, Bell, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Alert {
  type: string;
  severity: 'warning' | 'danger' | 'info';
  title: string;
  message: string;
  count: number;
  link: string;
}

const SEVERITY_CONFIG = {
  danger:  { bg: 'bg-rose-50',   border: 'border-rose-100',   icon: 'text-rose-500',   badge: 'bg-rose-100 text-rose-700' },
  warning: { bg: 'bg-amber-50',  border: 'border-amber-100',  icon: 'text-amber-500',  badge: 'bg-amber-100 text-amber-700' },
  info:    { bg: 'bg-blue-50',   border: 'border-blue-100',   icon: 'text-blue-500',   badge: 'bg-blue-100 text-blue-700' },
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  out_of_stock:     Package,
  low_stock:        Package,
  quote_expiring:   FileText,
  pending_orders:   ShoppingBag,
  pending_expenses: DollarSign,
};

export function AlertsWidget() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/alerts');
      const d = await r.json();
      if (d.success) setAlerts(d.data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const visible = alerts.filter(a => !dismissed.has(a.type));
  if (!loading && visible.length === 0) return null;

  const dangerCount  = visible.filter(a => a.severity === 'danger').length;
  const warningCount = visible.filter(a => a.severity === 'warning').length;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-50">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-slate-500" />
          <h3 className="font-bold text-slate-800 text-sm">تنبيهات النظام</h3>
          {dangerCount > 0 && (
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
              {dangerCount}
            </span>
          )}
          {warningCount > 0 && (
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
              {warningCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={load} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          </button>
          <button onClick={() => setExpanded(v => !v)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors text-xs font-medium px-2">
            {expanded ? 'إخفاء' : 'إظهار'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="divide-y divide-slate-50">
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2].map(i => (
                <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-400">لا توجد تنبيهات حالياً</p>
            </div>
          ) : (
            <div className="p-3 space-y-2">
              {visible.map(alert => {
                const cfg  = SEVERITY_CONFIG[alert.severity];
                const Icon = TYPE_ICONS[alert.type] || AlertTriangle;
                return (
                  <div
                    key={alert.type}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-xl border transition-all',
                      cfg.bg, cfg.border
                    )}
                  >
                    <div className={cn('shrink-0 mt-0.5', cfg.icon)}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-semibold text-slate-800">{alert.title}</p>
                        <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-full', cfg.badge)}>
                          {alert.count}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{alert.message}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Link
                        href={alert.link}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        عرض
                      </Link>
                      <button
                        onClick={() => setDismissed(prev => new Set([...prev, alert.type]))}
                        className="p-1 rounded-lg text-slate-300 hover:text-slate-500 hover:bg-white/60 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
