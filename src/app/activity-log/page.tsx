'use client';

import { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { Button } from '@/components/ui/button';
import { Activity, Search, Filter, RefreshCw, ChevronRight, ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LogEntry {
  id: number; user_id: number | null; user_name: string | null; username: string | null;
  action: string; entity_type: string | null; entity_id: number | null;
  old_value: string | null; new_value: string | null;
  ip_address: string | null; created_at: string;
}

interface Pagination { page: number; limit: number; total: number; pages: number; }

const ACTION_COLORS: Record<string, string> = {
  create: 'bg-emerald-50 text-emerald-700', add: 'bg-emerald-50 text-emerald-700',
  update: 'bg-blue-50 text-blue-700',   edit: 'bg-blue-50 text-blue-700',
  delete: 'bg-rose-50 text-rose-700',   remove: 'bg-rose-50 text-rose-700',
  approve: 'bg-violet-50 text-violet-700', post: 'bg-violet-50 text-violet-700',
  login: 'bg-amber-50 text-amber-700',
};

const getActionStyle = (action: string) => {
  const key = Object.keys(ACTION_COLORS).find(k => action.toLowerCase().includes(k));
  return key ? ACTION_COLORS[key] : 'bg-slate-100 text-slate-600';
};

const today = () => new Date().toISOString().split('T')[0];
const monthAgo = () => { const d = new Date(); d.setMonth(d.getMonth() - 1); return d.toISOString().split('T')[0]; };

export default function ActivityLogPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 50, total: 0, pages: 0 });

  const [filters, setFilters] = useState({ startDate: monthAgo(), endDate: today(), entityType: '', search: '' });
  const [page, setPage] = useState(1);

  const load = useCallback(async (p = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: p.toString(), limit: '50' });
      if (filters.startDate)  params.set('startDate',  filters.startDate);
      if (filters.endDate)    params.set('endDate',    filters.endDate);
      if (filters.entityType) params.set('entityType', filters.entityType);

      const r = await fetch(`/api/activity-log?${params}`);
      const d = await r.json();
      if (d.success) { setLogs(d.data); setPagination(d.pagination); }
    } finally { setLoading(false); }
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  const filtered = filters.search
    ? logs.filter(l =>
        l.action.toLowerCase().includes(filters.search.toLowerCase()) ||
        l.entity_type?.toLowerCase().includes(filters.search.toLowerCase()) ||
        l.user_name?.toLowerCase().includes(filters.search.toLowerCase())
      )
    : logs;

  function goPage(p: number) { setPage(p); load(p); }

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="سجل العمليات"
          description="سجل تتبع جميع العمليات والتغييرات في النظام"
          icon={<Activity className="w-5 h-5 text-slate-600" />}
          iconBg="bg-slate-100"
          actions={
            <Button variant="outline" onClick={() => load()}>
              <RefreshCw className="w-4 h-4" /> تحديث
            </Button>
          }
        />

        {/* فلاتر */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">من تاريخ</label>
              <Input type="date" value={filters.startDate} onChange={e => setFilters(f => ({ ...f, startDate: e.target.value }))} className="h-9 w-36" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">إلى تاريخ</label>
              <Input type="date" value={filters.endDate} onChange={e => setFilters(f => ({ ...f, endDate: e.target.value }))} className="h-9 w-36" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">نوع الكيان</label>
              <select value={filters.entityType} onChange={e => setFilters(f => ({ ...f, entityType: e.target.value }))}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white">
                <option value="">الكل</option>
                {['customer', 'supplier', 'product', 'sales_invoice', 'purchase_invoice', 'expense', 'journal_entry', 'user'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1 flex-1 min-w-48">
              <label className="text-xs font-semibold text-slate-600">بحث</label>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input placeholder="بحث في العمليات..." value={filters.search}
                  onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
                  className="h-9 pr-9 pl-4 w-full rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all" />
              </div>
            </div>
            <Button onClick={() => { setPage(1); load(1); }} className="gap-2">
              <Filter className="w-4 h-4" /> تطبيق
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-50">
            <p className="text-sm font-semibold text-slate-700">
              إجمالي السجلات: <span className="text-blue-600">{pagination.total.toLocaleString('ar-EG')}</span>
            </p>
            <p className="text-xs text-slate-400">صفحة {pagination.page} من {pagination.pages || 1}</p>
          </div>

          {loading ? <TableSkeleton rows={8} cols={5} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>التاريخ والوقت</th><th>المستخدم</th><th>العملية</th><th>الكيان</th><th>التفاصيل</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={5}>
                      <div className="empty-state py-12">
                        <div className="empty-state-icon"><Activity className="w-6 h-6" /></div>
                        <p className="text-sm font-semibold text-slate-600">لا توجد سجلات</p>
                      </div>
                    </td></tr>
                  ) : filtered.map(log => (
                    <tr key={log.id}>
                      <td>
                        <p className="text-sm text-slate-700">{new Date(log.created_at).toLocaleDateString('ar-EG')}</p>
                        <p className="text-xs text-slate-400">{new Date(log.created_at).toLocaleTimeString('ar-EG')}</p>
                      </td>
                      <td>
                        <p className="text-sm font-semibold text-slate-800">{log.user_name || '—'}</p>
                        {log.username && <p className="text-xs text-slate-400">@{log.username}</p>}
                      </td>
                      <td>
                        <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold', getActionStyle(log.action))}>
                          {log.action}
                        </span>
                      </td>
                      <td>
                        {log.entity_type && (
                          <div>
                            <p className="text-xs font-semibold text-slate-700">{log.entity_type}</p>
                            {log.entity_id && <p className="text-xs text-slate-400">#{log.entity_id}</p>}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="max-w-xs">
                          {log.new_value && (
                            <p className="text-xs text-slate-500 truncate" title={log.new_value}>{log.new_value.substring(0, 60)}{log.new_value.length > 60 ? '...' : ''}</p>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 px-5 py-4 border-t border-slate-50">
              <Button variant="outline" size="sm" onClick={() => goPage(page - 1)} disabled={page <= 1}>
                <ChevronRight className="w-4 h-4" />
              </Button>
              <div className="flex gap-1">
                {Array.from({ length: Math.min(pagination.pages, 7) }, (_, i) => {
                  const p = i + 1;
                  return (
                    <button key={p} onClick={() => goPage(p)}
                      className={cn('w-8 h-8 rounded-lg text-sm font-medium transition-colors', p === page ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100')}>
                      {p}
                    </button>
                  );
                })}
              </div>
              <Button variant="outline" size="sm" onClick={() => goPage(page + 1)} disabled={page >= pagination.pages}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
