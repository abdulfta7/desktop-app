'use client';

import { useState, useEffect, useCallback } from 'react';
import { Layout } from '@/components/layout/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Scale, Download, CheckCircle2, XCircle, RefreshCw, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TrialBalanceAccount {
  id: number; code: string; name: string;
  account_type: string; account_nature: string;
  debit: number; credit: number;
}
interface TrialBalanceData {
  asOfDate: string; accounts: TrialBalanceAccount[];
  totalDebit: number; totalCredit: number; isBalanced: boolean;
}

const fmt = (n: number) => new Intl.NumberFormat('ar-EG', { minimumFractionDigits: 2 }).format(n);

const TYPE_META: Record<string, { label: string; variant: 'primary' | 'danger' | 'success' | 'warning' | 'orange' }> = {
  assets: { label: 'أصول', variant: 'primary' },
  liabilities: { label: 'خصوم', variant: 'danger' },
  equity: { label: 'حقوق ملكية', variant: 'success' },
  revenue: { label: 'إيرادات', variant: 'info' as any },
  expenses: { label: 'مصروفات', variant: 'orange' },
};

export default function TrialBalancePage() {
  const [data, setData] = useState<TrialBalanceData | null>(null);
  const [asOfDate, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/reports/trial-balance?asOfDate=${asOfDate}`);
      const d = await r.json();
      setData(d);
    } finally { setLoading(false); }
  }, [asOfDate]);

  useEffect(() => { load(); }, [load]);

  const filtered = data?.accounts.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.code.includes(search)
  ) ?? [];

  function handleExport() {
    if (!data) return;
    const rows = data.accounts.map(a => `${a.code},${a.name},${a.debit.toFixed(2)},${a.credit.toFixed(2)}`);
    const csv = ['الكود,الحساب,مدين,دائن', ...rows, `,,${data.totalDebit.toFixed(2)},${data.totalCredit.toFixed(2)}`].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `trial_balance_${asOfDate}.csv`; a.click();
  }

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="ميزان المراجعة"
          description="التحقق من توازن الحسابات"
          icon={<Scale className="w-5 h-5 text-violet-600" />}
          iconBg="bg-violet-100"
          actions={
            <Button variant="outline" size="sm" onClick={handleExport} disabled={!data}>
              <Download className="w-3.5 h-3.5" /> تصدير CSV
            </Button>
          }
        />

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5 flex flex-wrap gap-4 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">تاريخ التقرير</label>
            <Input type="date" value={asOfDate} onChange={e => setDate(e.target.value)} className="w-44" />
          </div>
          <Button onClick={load} loading={loading} variant="outline"><RefreshCw className="w-3.5 h-3.5" /> تحديث</Button>
          {data && (
            <div className={cn('flex items-center gap-2 px-4 py-2 rounded-xl border font-semibold text-sm',
              data.isBalanced ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700')}>
              {data.isBalanced
                ? <><CheckCircle2 className="w-4 h-4" /> الميزان متوازن</>
                : <><XCircle className="w-4 h-4" /> الميزان غير متوازن</>}
            </div>
          )}
        </div>

        {/* Summary cards */}
        {data && (
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'إجمالي المدين', value: data.totalDebit, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'إجمالي الدائن', value: data.totalCredit, color: 'text-rose-600', bg: 'bg-rose-50' },
              { label: 'الفرق', value: Math.abs(data.totalDebit - data.totalCredit), color: data.isBalanced ? 'text-emerald-600' : 'text-rose-600', bg: data.isBalanced ? 'bg-emerald-50' : 'bg-rose-50' },
            ].map(s => (
              <div key={s.label} className={cn('rounded-2xl p-4 border border-slate-100 text-center', s.bg)}>
                <p className="text-xs text-slate-500 font-medium mb-1">{s.label}</p>
                <p className={cn('text-xl font-bold numeric', s.color)}>{fmt(s.value)} ج.م</p>
              </div>
            ))}
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input placeholder="بحث بالكود أو الاسم..."
                value={search} onChange={e => setSearch(e.target.value)}
                className="h-9 pr-9 pl-4 w-64 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all"
              />
            </div>
            {data && <span className="text-xs text-slate-400">{filtered.length} حساب</span>}
          </div>

          {loading ? <TableSkeleton rows={8} cols={5} /> : data ? (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr><th>الكود</th><th>اسم الحساب</th><th>النوع</th><th className="text-left">مدين</th><th className="text-left">دائن</th></tr>
                </thead>
                <tbody>
                  {filtered.map(a => (
                    <tr key={a.id}>
                      <td><span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{a.code}</span></td>
                      <td className="font-medium text-slate-800">{a.name}</td>
                      <td>
                        {TYPE_META[a.account_type]
                          ? <Badge variant={TYPE_META[a.account_type].variant}>{TYPE_META[a.account_type].label}</Badge>
                          : <span className="text-slate-400 text-xs">{a.account_type}</span>}
                      </td>
                      <td className={cn('text-left numeric font-semibold', a.debit > 0 ? 'text-blue-600' : 'text-slate-300')}>
                        {a.debit > 0 ? fmt(a.debit) : '—'}
                      </td>
                      <td className={cn('text-left numeric font-semibold', a.credit > 0 ? 'text-rose-600' : 'text-slate-300')}>
                        {a.credit > 0 ? fmt(a.credit) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t-2 border-slate-200">
                    <td colSpan={3} className="px-5 py-3 font-bold text-slate-700">الإجمالي</td>
                    <td className="px-5 py-3 text-left font-bold text-blue-600 numeric text-base">{fmt(data.totalDebit)}</td>
                    <td className="px-5 py-3 text-left font-bold text-rose-600 numeric text-base">{fmt(data.totalCredit)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <div className="empty-state py-16">
              <div className="empty-state-icon"><Scale className="w-6 h-6" /></div>
              <p className="text-sm font-semibold text-slate-600">اختر تاريخاً لعرض ميزان المراجعة</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
