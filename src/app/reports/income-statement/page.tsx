'use client';

import { useState, useEffect, useCallback } from 'react';
import { Layout } from '@/components/layout/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { FileText, Download, Printer, TrendingUp, TrendingDown, DollarSign, RefreshCw } from 'lucide-react';
import { exportToCSV, exportToExcel, exportTableToPDF } from '@/lib/export';
import { cn } from '@/lib/utils';

interface IncomeData {
  startDate: string | null; endDate: string | null;
  salesRevenue: number; costOfGoodsSold: number; grossProfit: number;
  operatingExpenses: { code: string; name: string; amount: number }[];
  totalOperatingExpenses: number; otherExpenses: number;
  totalExpenses: number; netProfit: number;
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

function ProfitRow({ label, value, isProfit, isBold, subtext, indent = false }: { label: string; value: number; isProfit?: boolean; isBold?: boolean; subtext?: string; indent?: boolean }) {
  return (
    <div className={cn('flex items-center justify-between py-2.5 px-4 rounded-xl transition-colors', isBold ? 'bg-slate-50 font-bold' : 'hover:bg-slate-50/50', indent && 'pr-8')}>
      <div>
        <p className={cn('text-sm', isBold ? 'text-slate-800 font-bold' : 'text-slate-600')}>{label}</p>
        {subtext && <p className="text-xs text-slate-400 mt-0.5">{subtext}</p>}
      </div>
      <p className={cn('text-sm font-bold numeric',
        isBold
          ? isProfit !== undefined ? (isProfit ? 'text-emerald-600' : 'text-rose-600') : 'text-slate-800'
          : value < 0 ? 'text-rose-600' : 'text-slate-700'
      )}>
        {fmt(value)} ج.م
      </p>
    </div>
  );
}

export default function IncomeStatementPage() {
  const [data, setData] = useState<IncomeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [startDate, setStart] = useState('');
  const [endDate, setEnd] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (startDate) p.append('startDate', startDate);
      if (endDate) p.append('endDate', endDate);
      const r = await fetch(`/api/reports/income-statement?${p}`);
      const d = await r.json();
      if (d.success) setData(d.data);
    } finally { setLoading(false); }
  }, [startDate, endDate]);

  useEffect(() => { load(); }, [load]);

  const grossPct = data && data.salesRevenue > 0 ? ((data.grossProfit / data.salesRevenue) * 100).toFixed(1) : '0.0';
  const netPct = data && data.salesRevenue > 0 ? ((data.netProfit / data.salesRevenue) * 100).toFixed(1) : '0.0';
  const expPct = data && data.salesRevenue > 0 ? ((data.totalExpenses / data.salesRevenue) * 100).toFixed(1) : '0.0';

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="قائمة الدخل"
          description="تقرير الأرباح والخسائر"
          icon={<FileText className="w-5 h-5 text-blue-600" />}
          iconBg="bg-blue-100"
          actions={
            <div className="flex gap-2 no-print">
              <Button variant="outline" size="sm" onClick={() => exportToCSV([], 'income_statement', [])}><Download className="w-3.5 h-3.5" /> CSV</Button>
              <Button variant="outline" size="sm" onClick={() => exportTableToPDF('income-table', 'قائمة الدخل')}><Printer className="w-3.5 h-3.5" /> طباعة</Button>
            </div>
          }
        />

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">من تاريخ</label>
              <Input type="date" value={startDate} onChange={e => setStart(e.target.value)} className="w-44" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">إلى تاريخ</label>
              <Input type="date" value={endDate} onChange={e => setEnd(e.target.value)} className="w-44" />
            </div>
            <Button onClick={load} loading={loading} variant="outline"><RefreshCw className="w-3.5 h-3.5" /> تحديث</Button>
          </div>
        </div>

        {/* KPI row */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'إيرادات المبيعات', value: data.salesRevenue, Icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'مجمل الربح', value: data.grossProfit, Icon: TrendingUp, color: data.grossProfit >= 0 ? 'text-emerald-600' : 'text-rose-600', bg: data.grossProfit >= 0 ? 'bg-emerald-50' : 'bg-rose-50' },
              { label: 'إجمالي المصروفات', value: data.totalExpenses, Icon: TrendingDown, color: 'text-rose-600', bg: 'bg-rose-50' },
              { label: 'صافي الربح', value: data.netProfit, Icon: DollarSign, color: data.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600', bg: data.netProfit >= 0 ? 'bg-emerald-50' : 'bg-rose-50' },
            ].map(s => (
              <div key={s.label} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs', s.bg)}>
                <div className="flex items-center gap-2 mb-2">
                  <s.Icon className={cn('w-4 h-4', s.color)} />
                  <p className="text-xs text-slate-500 font-medium">{s.label}</p>
                </div>
                <p className={cn('text-xl font-bold numeric', s.color)}>{fmt(s.value)} ج.م</p>
              </div>
            ))}
          </div>
        )}

        {/* Report body */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 flex items-center justify-center">
            <RefreshCw className="w-6 h-6 text-slate-400 animate-spin" />
          </div>
        ) : data ? (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="income-table">
            {/* Title bar */}
            <div className="px-6 py-4 bg-gradient-to-l from-blue-600 to-blue-500 text-white">
              <h2 className="font-bold text-lg">قائمة الدخل</h2>
              {(data.startDate || data.endDate) && (
                <p className="text-sm text-blue-100 mt-0.5">
                  {data.startDate && `من ${new Date(data.startDate).toLocaleDateString('ar-EG')}`}
                  {data.endDate && ` حتى ${new Date(data.endDate).toLocaleDateString('ar-EG')}`}
                </p>
              )}
            </div>

            <div className="p-5 space-y-1">
              {/* Revenue */}
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide px-4 pb-1 pt-2">الإيرادات</p>
              <ProfitRow label="إجمالي المبيعات" value={data.salesRevenue} />
              <ProfitRow label="تكلفة البضاعة المباعة" value={data.costOfGoodsSold} />
              <ProfitRow label="مجمل الربح" value={data.grossProfit} isBold isProfit={data.grossProfit >= 0}
                subtext={`${grossPct}% من المبيعات`} />

              <div className="my-3 h-px bg-slate-100" />

              {/* Expenses */}
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide px-4 pb-1">المصروفات التشغيلية</p>
              {data.operatingExpenses.map(e => (
                <ProfitRow key={e.code} label={e.name} value={e.amount} indent />
              ))}
              <ProfitRow label="إجمالي المصروفات التشغيلية" value={data.totalOperatingExpenses} isBold />
              {data.otherExpenses > 0 && <ProfitRow label="مصروفات أخرى" value={data.otherExpenses} />}
              <ProfitRow label="إجمالي المصروفات" value={data.totalExpenses} isBold subtext={`${expPct}% من المبيعات`} />

              <div className="my-3 h-px bg-slate-100" />

              {/* Net profit */}
              <div className={cn(
                'flex items-center justify-between p-5 rounded-xl border',
                data.netProfit >= 0 ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'
              )}>
                <div className="flex items-center gap-3">
                  {data.netProfit >= 0
                    ? <TrendingUp className="w-7 h-7 text-emerald-600" />
                    : <TrendingDown className="w-7 h-7 text-rose-600" />}
                  <div>
                    <p className="font-bold text-slate-800 text-lg">صافي الربح</p>
                    <p className="text-xs text-slate-500">{netPct}% من المبيعات</p>
                  </div>
                </div>
                <p className={cn('text-3xl font-extrabold numeric', data.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
                  {fmt(data.netProfit)} ج.م
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
            <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">لا توجد بيانات للفترة المحددة</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
