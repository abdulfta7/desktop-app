'use client';

import { useState, useEffect, useCallback } from 'react';
import { Layout } from '@/components/layout/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Download, RefreshCw, Search, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Account { id: number; code: string; name: string; account_type: string; }
interface Movement {
  entry_number: string; entry_date: string;
  entry_description: string; detail_description: string;
  debit: number; credit: number; running_balance: number;
}
interface StatementData {
  account: Account; openingBalance: number; movements: Movement[];
  totalDebit: number; totalCredit: number; netMovement: number;
  finalBalance: number; period: { startDate: string | null; endDate: string | null };
}

const fmt = (n: number) => new Intl.NumberFormat('ar-EG', { minimumFractionDigits: 2 }).format(n);

export default function AccountStatementPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [statement, setStatement] = useState<StatementData | null>(null);
  const [accountId, setAccountId] = useState('');
  const [startDate, setStart] = useState('');
  const [endDate, setEnd] = useState('');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/accounts').then(r => r.json()).then(d => { if (d.success) setAccounts(d.data || []); });
  }, []);

  const load = useCallback(async () => {
    if (!accountId) return;
    setLoading(true);
    try {
      const p = new URLSearchParams({ accountId });
      if (startDate) p.append('startDate', startDate);
      if (endDate) p.append('endDate', endDate);
      const r = await fetch(`/api/reports/account-statement?${p}`);
      setStatement(await r.json());
    } finally { setLoading(false); }
  }, [accountId, startDate, endDate]);

  const filteredMoves = statement?.movements.filter(m =>
    (m.detail_description || m.entry_description).toLowerCase().includes(search.toLowerCase()) ||
    m.entry_number.includes(search)
  ) ?? [];

  function handleExport() {
    if (!statement) return;
    const rows = [
      ['رقم القيد', 'التاريخ', 'البيان', 'مدين', 'دائن', 'الرصيد'],
      ['', '', 'الرصيد الافتتاحي', '', '', statement.openingBalance.toFixed(2)],
      ...statement.movements.map(m => [
        m.entry_number,
        new Date(m.entry_date).toLocaleDateString('ar-EG'),
        m.detail_description || m.entry_description,
        m.debit > 0 ? m.debit.toFixed(2) : '',
        m.credit > 0 ? m.credit.toFixed(2) : '',
        m.running_balance.toFixed(2),
      ]),
      ['', '', 'الرصيد النهائي', '', '', statement.finalBalance.toFixed(2)],
    ];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' }));
    a.download = `account_${statement.account.code}.csv`; a.click();
  }

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="كشف الحساب"
          description="حركات وتفاصيل أي حساب في دليل الحسابات"
          icon={<FileText className="w-5 h-5 text-teal-600" />}
          iconBg="bg-teal-100"
          actions={
            <Button variant="outline" size="sm" onClick={handleExport} disabled={!statement}>
              <Download className="w-3.5 h-3.5" /> تصدير
            </Button>
          }
        />

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div className="space-y-1.5 sm:col-span-1">
              <label className="text-xs font-semibold text-slate-600">الحساب</label>
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger className="h-9 rounded-xl border-slate-200 bg-white text-sm"><SelectValue placeholder="اختر الحساب" /></SelectTrigger>
                <SelectContent className="max-h-64">
                  {accounts.map(a => <SelectItem key={a.id} value={a.id.toString()}>{a.code} — {a.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">من تاريخ</label>
              <Input type="date" value={startDate} onChange={e => setStart(e.target.value)} className="w-full" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">إلى تاريخ</label>
              <Input type="date" value={endDate} onChange={e => setEnd(e.target.value)} className="w-full" />
            </div>
            <Button onClick={load} disabled={!accountId || loading} loading={loading}>
              <RefreshCw className="w-3.5 h-3.5" /> عرض الكشف
            </Button>
          </div>
        </div>

        {/* Account summary */}
        {statement && (
          <>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400 font-medium mb-0.5">{statement.account.code}</p>
                <h2 className="text-lg font-bold text-slate-800">{statement.account.name}</h2>
              </div>
              <div className="flex gap-4">
                {[
                  { label: 'الرصيد الافتتاحي', value: statement.openingBalance, color: 'text-slate-700' },
                  { label: 'إجمالي المدين', value: statement.totalDebit, color: 'text-blue-600' },
                  { label: 'إجمالي الدائن', value: statement.totalCredit, color: 'text-rose-600' },
                  { label: 'الرصيد النهائي', value: statement.finalBalance, color: statement.finalBalance >= 0 ? 'text-emerald-600' : 'text-rose-600' },
                ].map(s => (
                  <div key={s.label} className="text-center">
                    <p className="text-[10px] text-slate-400 font-medium">{s.label}</p>
                    <p className={cn('text-sm font-bold numeric mt-0.5', s.color)}>{fmt(s.value)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Search */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input placeholder="بحث في الحركات..."
                    value={search} onChange={e => setSearch(e.target.value)}
                    className="h-9 pr-9 pl-4 w-64 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all"
                  />
                </div>
                <span className="text-xs text-slate-400">{filteredMoves.length} حركة</span>
              </div>

              {loading ? <TableSkeleton rows={6} cols={6} /> : (
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr><th>رقم القيد</th><th>التاريخ</th><th>البيان</th><th className="text-left">مدين</th><th className="text-left">دائن</th><th className="text-left">الرصيد</th></tr>
                    </thead>
                    <tbody>
                      {/* Opening balance row */}
                      <tr className="bg-slate-50">
                        <td colSpan={3} className="font-semibold text-slate-600">الرصيد الافتتاحي</td>
                        <td className="text-left text-slate-400">—</td>
                        <td className="text-left text-slate-400">—</td>
                        <td className="text-left font-bold text-slate-700 numeric">{fmt(statement.openingBalance)}</td>
                      </tr>
                      {filteredMoves.map((m, i) => (
                        <tr key={i}>
                          <td><span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{m.entry_number}</span></td>
                          <td className="text-slate-500 text-sm">{new Date(m.entry_date).toLocaleDateString('ar-EG')}</td>
                          <td className="text-slate-700 max-w-xs truncate">{m.detail_description || m.entry_description}</td>
                          <td className={cn('text-left numeric font-semibold', m.debit > 0 ? 'text-blue-600' : 'text-slate-300')}>
                            {m.debit > 0 ? fmt(m.debit) : '—'}
                          </td>
                          <td className={cn('text-left numeric font-semibold', m.credit > 0 ? 'text-rose-600' : 'text-slate-300')}>
                            {m.credit > 0 ? fmt(m.credit) : '—'}
                          </td>
                          <td className={cn('text-left numeric font-bold', m.running_balance >= 0 ? 'text-slate-700' : 'text-rose-600')}>
                            {fmt(m.running_balance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-blue-50 border-t-2 border-blue-100">
                        <td colSpan={3} className="px-5 py-3 font-bold text-slate-700">الإجمالي</td>
                        <td className="px-5 py-3 text-left font-bold text-blue-600 numeric">{fmt(statement.totalDebit)}</td>
                        <td className="px-5 py-3 text-left font-bold text-rose-600 numeric">{fmt(statement.totalCredit)}</td>
                        <td className="px-5 py-3 text-left font-bold text-emerald-600 numeric text-base">{fmt(statement.finalBalance)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {!statement && !loading && (
          <div className="bg-white rounded-2xl border border-slate-100 p-16 text-center">
            <div className="empty-state-icon mx-auto mb-3"><FileText className="w-6 h-6" /></div>
            <p className="text-sm font-semibold text-slate-600">اختر حساباً لعرض الكشف</p>
            <p className="text-xs text-slate-400 mt-1">يمكنك تحديد فترة زمنية للتصفية</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
