'use client';

import { useState, useEffect, useCallback } from 'react';
import { Layout } from '@/components/layout/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Scale, Download, CheckCircle2, XCircle, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AccountData { id: number; code: string; name: string; balance: number; }
interface BalanceSheetData {
  asOfDate: string;
  assets: { total: number; accounts: AccountData[] };
  liabilities: { total: number; accounts: AccountData[] };
  equity: { total: number; accounts: AccountData[] };
  netIncome: number; totalAssets: number; totalLiabilitiesAndEquity: number; isBalanced: boolean;
}

const fmt = (n: number) => new Intl.NumberFormat('ar-EG', { minimumFractionDigits: 2 }).format(n);

function Section({ title, accounts, total, colorClass, bgClass }: {
  title: string; accounts: AccountData[]; total: number; colorClass: string; bgClass: string;
}) {
  return (
    <div className="space-y-2">
      <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide px-1">{title}</h3>
      {accounts.map(a => (
        <div key={a.id} className="flex items-center justify-between px-4 py-2.5 bg-slate-50 hover:bg-slate-100/70 rounded-xl transition-colors">
          <div>
            <p className="text-sm font-medium text-slate-700">{a.name}</p>
            <p className="text-xs text-slate-400 font-mono">{a.code}</p>
          </div>
          <p className="text-sm font-semibold text-slate-700 numeric">{fmt(a.balance)}</p>
        </div>
      ))}
      <div className={cn('flex justify-between items-center px-4 py-3 rounded-xl font-bold border', bgClass)}>
        <span className="text-sm">إجمالي {title}</span>
        <span className={cn('text-base numeric', colorClass)}>{fmt(total)}</span>
      </div>
    </div>
  );
}

export default function BalanceSheetPage() {
  const [data, setData] = useState<BalanceSheetData | null>(null);
  const [asOfDate, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/reports/balance-sheet?asOfDate=${asOfDate}`);
      setData(await r.json());
    } finally { setLoading(false); }
  }, [asOfDate]);

  useEffect(() => { load(); }, [load]);

  function handleExport() {
    if (!data) return;
    const rows = [['القسم', 'الكود', 'الحساب', 'الرصيد']];
    data.assets.accounts.forEach(a => rows.push(['الأصول', a.code, a.name, a.balance.toFixed(2)]));
    rows.push(['الأصول', '', 'الإجمالي', data.assets.total.toFixed(2)]);
    data.liabilities.accounts.forEach(a => rows.push(['الخصوم', a.code, a.name, a.balance.toFixed(2)]));
    rows.push(['الخصوم', '', 'الإجمالي', data.liabilities.total.toFixed(2)]);
    data.equity.accounts.forEach(a => rows.push(['حقوق الملكية', a.code, a.name, a.balance.toFixed(2)]));
    rows.push(['حقوق الملكية', '', 'الإجمالي', data.equity.total.toFixed(2)]);
    const el = document.createElement('a');
    el.href = URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' }));
    el.download = `balance_sheet_${asOfDate}.csv`; el.click();
  }

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="الميزانية العمومية"
          description="عرض الأصول والخصوم وحقوق الملكية"
          icon={<Scale className="w-5 h-5 text-indigo-600" />}
          iconBg="bg-indigo-100"
          actions={<Button variant="outline" size="sm" onClick={handleExport} disabled={!data}><Download className="w-3.5 h-3.5" /> تصدير</Button>}
        />

        {/* Date filter */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5 flex flex-wrap gap-4 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">تاريخ التقرير</label>
            <Input type="date" value={asOfDate} onChange={e => setDate(e.target.value)} className="w-44" />
          </div>
          <Button onClick={load} loading={loading} variant="outline"><RefreshCw className="w-3.5 h-3.5" /> تحديث</Button>
          {data && (
            <div className={cn('flex items-center gap-2 px-4 py-2 rounded-xl border font-semibold text-sm',
              data.isBalanced ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700')}>
              {data.isBalanced ? <><CheckCircle2 className="w-4 h-4" /> الميزانية متوازنة</> : <><XCircle className="w-4 h-4" /> الميزانية غير متوازنة</>}
            </div>
          )}
        </div>

        {/* KPI Summary */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'إجمالي الأصول', value: data.totalAssets, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'إجمالي الخصوم', value: data.liabilities.total, color: 'text-rose-600', bg: 'bg-rose-50' },
              { label: 'حقوق الملكية', value: data.equity.total, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: data.netIncome >= 0 ? 'صافي الربح' : 'صافي الخسارة', value: data.netIncome, color: data.netIncome >= 0 ? 'text-emerald-600' : 'text-rose-600', bg: data.netIncome >= 0 ? 'bg-emerald-50' : 'bg-rose-50' },
            ].map(s => (
              <div key={s.label} className={cn('rounded-2xl p-4 border border-slate-100 text-center', s.bg)}>
                <p className="text-xs text-slate-500 font-medium mb-1">{s.label}</p>
                <p className={cn('text-lg font-bold numeric', s.color)}>{fmt(s.value)} ج.م</p>
              </div>
            ))}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 flex items-center justify-center">
            <RefreshCw className="w-6 h-6 text-slate-400 animate-spin" />
          </div>
        ) : data ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Assets */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                <TrendingUp className="w-4 h-4 text-blue-500" />
                <h2 className="font-bold text-slate-800">الأصول</h2>
              </div>
              <Section title="الأصول" accounts={data.assets.accounts} total={data.assets.total} colorClass="text-blue-600" bgClass="bg-blue-50 border-blue-100" />
            </div>

            {/* Liabilities + Equity */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                  <TrendingDown className="w-4 h-4 text-rose-500" />
                  <h2 className="font-bold text-slate-800">الخصوم</h2>
                </div>
                <Section title="الخصوم" accounts={data.liabilities.accounts} total={data.liabilities.total} colorClass="text-rose-600" bgClass="bg-rose-50 border-rose-100" />
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                  <Scale className="w-4 h-4 text-emerald-500" />
                  <h2 className="font-bold text-slate-800">حقوق الملكية</h2>
                </div>
                <Section title="حقوق الملكية" accounts={data.equity.accounts} total={data.equity.total} colorClass="text-emerald-600" bgClass="bg-emerald-50 border-emerald-100" />
              </div>

              {/* Total liabilities + equity */}
              <div className={cn('rounded-2xl p-5 border-2 flex items-center justify-between',
                data.isBalanced ? 'bg-indigo-50 border-indigo-200' : 'bg-rose-50 border-rose-200')}>
                <p className="font-bold text-slate-700">إجمالي الخصوم + حقوق الملكية</p>
                <p className="text-xl font-extrabold text-indigo-700 numeric">{fmt(data.totalLiabilitiesAndEquity)} ج.م</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 p-16 text-center">
            <div className="empty-state-icon mx-auto mb-3"><Scale className="w-6 h-6" /></div>
            <p className="text-sm font-semibold text-slate-600">اختر تاريخاً لعرض الميزانية العمومية</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
