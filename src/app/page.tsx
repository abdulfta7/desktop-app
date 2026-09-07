'use client';

import { useState, useEffect, useCallback } from 'react';
import { Layout } from '@/components/layout/layout';
import {
  TrendingUp, ShoppingCart, Package, DollarSign, Users,
  Building2, Wallet, ArrowUpRight, ArrowDownRight,
  RefreshCw, CreditCard, BarChart3, Activity,
  ShoppingBag, AlertCircle
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { AlertsWidget } from '@/components/ui/alerts-widget';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';

/* ─── Types ──────────────────────────────────── */
interface MonthlyData {
  month: string;
  sales: number;
  purchases: number;
  expenses: number;
  profit: number;
}

interface DashboardStats {
  totalSales: number;
  totalSalesReturns: number;
  totalPurchases: number;
  totalExpenses: number;
  netProfit: number;
  cashBalance: number;
  bankBalance: number;
  totalCustomers: number;
  totalSuppliers: number;
  inventoryValue: number;
  customerReceivables: number;
  supplierPayables: number;
  salesChange: number;
  purchasesChange: number;
  expensesChange: number;
  recentOperations: RecentOp[];
  monthlyChartData: MonthlyData[];
}

interface RecentOp {
  id: number;
  type: 'sales' | 'purchases' | 'expenses';
  date: string;
  amount: number;
  description: string;
}

type Period = 'today' | 'week' | 'month' | 'all';

/* ─── Helpers ────────────────────────────────── */
const fmt = (n: number) =>
  new Intl.NumberFormat('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const fmtCur = (n: number) => `${fmt(n)} ج.م`;

const OP_META = {
  sales: { label: 'فاتورة بيع', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', Icon: TrendingUp },
  purchases: { label: 'فاتورة شراء', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100', Icon: ShoppingCart },
  expenses: { label: 'مصروف', color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100', Icon: DollarSign },
};

/* ─── Skeleton ───────────────────────────────── */
function StatSkeleton() {
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-100 space-y-4 animate-pulse">
      <div className="flex justify-between">
        <div className="space-y-2 flex-1">
          <div className="skeleton skeleton-text w-24" />
          <div className="skeleton skeleton-title w-32" />
        </div>
        <div className="skeleton skeleton-circle w-12 h-12" />
      </div>
      <div className="skeleton skeleton-text w-20" />
    </div>
  );
}

/* ─── Stat Card ──────────────────────────────── */
interface StatCardProps {
  title: string;
  value: string;
  change?: number;
  changeLabel?: string;
  icon: React.ElementType;
  colorClass: string;
  bgClass: string;
  href?: string;
  delay?: number;
}

function StatCard({ title, value, change, changeLabel, icon: Icon, colorClass, bgClass, href, delay = 0 }: StatCardProps) {
  const isPositive = change === undefined ? true : change >= 0;
  const ChangeIcon = isPositive ? ArrowUpRight : ArrowDownRight;

  const inner = (
    <div
      className="group bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 cursor-default animate-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="min-w-0 flex-1 ml-3">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">{title}</p>
          <p className="text-2xl font-bold text-slate-800 numeric leading-tight">{value}</p>
        </div>
        <div className={cn('flex items-center justify-center w-11 h-11 rounded-xl shrink-0', bgClass)}>
          <Icon className={cn('w-5 h-5', colorClass)} />
        </div>
      </div>

      {change !== undefined && (
        <div className="flex items-center gap-1.5">
          <span className={cn(
            'inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-lg',
            isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
          )}>
            <ChangeIcon className="w-3 h-3" />
            {Math.abs(change).toFixed(1)}%
          </span>
          <span className="text-xs text-slate-400">{changeLabel ?? 'عن الفترة السابقة'}</span>
        </div>
      )}
    </div>
  );

  return href ? <Link href={href} className="block">{inner}</Link> : inner;
}

/* ─── Period Tabs ────────────────────────────── */
const PERIODS: { label: string; value: Period }[] = [
  { label: 'اليوم', value: 'today' },
  { label: 'الأسبوع', value: 'week' },
  { label: 'الشهر', value: 'month' },
  { label: 'الكل', value: 'all' },
];

/* ═══════════════════════════════════════════════
   Main Page
   ═══════════════════════════════════════════════ */
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [period, setPeriod] = useState<Period>('month');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const res = await fetch(`/api/dashboard/stats?period=${period}`, { cache: 'no-store' });
      const data = await res.json();
      setStats(data);
    } catch { /* ignore */ }
    finally { setLoading(false); setRefreshing(false); }
  }, [period]);

  useEffect(() => { load(); }, [load]);

  // Refresh every 60s (not 3s)
  useEffect(() => {
    const id = setInterval(() => load(true), 60_000);
    return () => clearInterval(id);
  }, [load]);

  /* ─── KPI grid config ─── */
  const kpiCards = stats ? [
    {
      title: 'إجمالي المبيعات', value: fmtCur(stats.totalSales),
      change: stats.salesChange, icon: TrendingUp,
      colorClass: 'text-blue-600', bgClass: 'bg-blue-50',
      href: '/sales',
    },
    {
      title: 'إجمالي المشتريات', value: fmtCur(stats.totalPurchases),
      change: stats.purchasesChange, icon: ShoppingCart,
      colorClass: 'text-indigo-600', bgClass: 'bg-indigo-50',
      href: '/purchases',
    },
    {
      title: 'إجمالي المصروفات', value: fmtCur(stats.totalExpenses),
      change: stats.expensesChange, icon: DollarSign,
      colorClass: 'text-rose-600', bgClass: 'bg-rose-50',
      href: '/expenses',
    },
    {
      title: 'صافي الربح', value: fmtCur(stats.netProfit),
      icon: BarChart3,
      colorClass: stats.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600',
      bgClass: stats.netProfit >= 0 ? 'bg-emerald-50' : 'bg-rose-50',
    },
    {
      title: 'رصيد الخزينة', value: fmtCur(stats.cashBalance),
      icon: Wallet,
      colorClass: 'text-amber-600', bgClass: 'bg-amber-50',
      href: '/cash-accounts',
    },
    {
      title: 'رصيد البنوك', value: fmtCur(stats.bankBalance),
      icon: CreditCard,
      colorClass: 'text-cyan-600', bgClass: 'bg-cyan-50',
      href: '/bank-accounts',
    },
    {
      title: 'مستحقات العملاء', value: fmtCur(stats.customerReceivables),
      icon: ArrowUpRight,
      colorClass: 'text-orange-600', bgClass: 'bg-orange-50',
      href: '/customers',
    },
    {
      title: 'مستحقات الموردين', value: fmtCur(stats.supplierPayables),
      icon: ArrowDownRight,
      colorClass: 'text-purple-600', bgClass: 'bg-purple-50',
      href: '/suppliers',
    },
  ] : [];

  return (
    <Layout>
      <div className="space-y-6 animate-fade-up">

        {/* ─── Top Bar ─── */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-800">مرحباً 👋 — لوحة التحكم</h1>
            <p className="text-sm text-slate-500 mt-0.5">نظرة شاملة على أداء الشركة</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Period tabs */}
            <div className="tab-group">
              {PERIODS.map(p => (
                <button
                  key={p.value}
                  onClick={() => setPeriod(p.value)}
                  className={cn('tab-item', period === p.value && 'active')}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {/* Refresh */}
            <button
              onClick={() => load(true)}
              disabled={refreshing}
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-xs hover:shadow-sm transition-all"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')} />
              <span className="hidden sm:inline">تحديث</span>
            </button>
          </div>
        </div>

        {/* ─── Alerts Widget ─── */}
        <AlertsWidget />

        {/* ─── KPI Cards ─── */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <StatSkeleton key={i} />)}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpiCards.map((c, i) => (
              <StatCard key={c.title} {...c} delay={i * 60} />
            ))}
          </div>
        )}

        {/* ─── Middle row ─── */}
        <div className="grid gap-6 lg:grid-cols-3">

          {/* Performance chart - recharts AreaChart */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 animate-fade-up delay-200">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-bold text-slate-800">الأداء المالي — آخر 6 أشهر</h3>
                <p className="text-xs text-slate-400 mt-0.5">المبيعات والمشتريات والمصروفات</p>
              </div>
              <Activity className="w-4 h-4 text-slate-300" />
            </div>

            {loading ? (
              <div className="h-64 rounded-xl bg-slate-100 animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={stats?.monthlyChartData ?? []} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorPurchases" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 12, border: '1px solid #E2E8F0', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
                    formatter={(value: any, name: any) => [
                      `${Number(value).toLocaleString('ar-EG', { minimumFractionDigits: 0 })} ج.م`,
                      name === 'sales' ? 'المبيعات' : name === 'purchases' ? 'المشتريات' : 'المصروفات'
                    ]}
                    labelStyle={{ fontWeight: 'bold', color: '#1E293B' }}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    formatter={(v) => v === 'sales' ? 'المبيعات' : v === 'purchases' ? 'المشتريات' : 'المصروفات'}
                    wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
                  />
                  <Area type="monotone" dataKey="sales" stroke="#3B82F6" strokeWidth={2} fill="url(#colorSales)" dot={false} />
                  <Area type="monotone" dataKey="purchases" stroke="#6366F1" strokeWidth={2} fill="url(#colorPurchases)" dot={false} />
                  <Area type="monotone" dataKey="expenses" stroke="#F43F5E" strokeWidth={2} fill="url(#colorExpenses)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Quick stats sidebar */}
          <div className="space-y-4 animate-fade-up delay-300">
            {/* Inventory */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center">
                  <Package className="w-4 h-4 text-teal-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">قيمة المخزون</p>
                  <p className="text-lg font-bold text-slate-800 numeric">{fmtCur(stats?.inventoryValue ?? 0)}</p>
                </div>
              </div>
              <Link href="/inventory" className="text-xs text-blue-600 hover:underline font-medium">
                عرض تقرير المخزون ←
              </Link>
            </div>

            {/* Customers */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-semibold text-slate-700">العملاء والموردون</p>
                <Users className="w-4 h-4 text-slate-300" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-sky-50 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-sky-700">{stats?.totalCustomers ?? 0}</p>
                  <p className="text-xs text-sky-500 mt-0.5 font-medium">عميل</p>
                </div>
                <div className="bg-violet-50 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-violet-700">{stats?.totalSuppliers ?? 0}</p>
                  <p className="text-xs text-violet-500 mt-0.5 font-medium">مورد</p>
                </div>
              </div>
            </div>

            {/* Balance summary */}
            <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-5 text-white shadow-md shadow-blue-200">
              <div className="flex items-center gap-2 mb-3">
                <Wallet className="w-4 h-4 opacity-80" />
                <p className="text-sm font-semibold opacity-90">إجمالي السيولة</p>
              </div>
              <p className="text-2xl font-bold numeric mb-1">
                {fmtCur((stats?.cashBalance ?? 0) + (stats?.bankBalance ?? 0))}
              </p>
              <div className="flex gap-4 mt-3 pt-3 border-t border-white/20 text-xs">
                <div>
                  <p className="opacity-60 mb-0.5">خزينة</p>
                  <p className="font-semibold numeric">{fmtCur(stats?.cashBalance ?? 0)}</p>
                </div>
                <div>
                  <p className="opacity-60 mb-0.5">بنوك</p>
                  <p className="font-semibold numeric">{fmtCur(stats?.bankBalance ?? 0)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Monthly Profit Bar Chart ─── */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 animate-fade-up delay-300">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-slate-800">صافي الربح الشهري</h3>
              <p className="text-xs text-slate-400 mt-0.5">مقارنة الأرباح خلال آخر 6 أشهر</p>
            </div>
            <BarChart3 className="w-4 h-4 text-slate-300" />
          </div>
          {loading ? (
            <div className="h-48 rounded-xl bg-slate-100 animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats?.monthlyChartData ?? []} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 12, border: '1px solid #E2E8F0' }}
                  formatter={(value: any) => [`${Number(value).toLocaleString('ar-EG', { minimumFractionDigits: 0 })} ج.م`, 'صافي الربح']}
                  labelStyle={{ fontWeight: 'bold', color: '#1E293B' }}
                />
                <Bar
                  dataKey="profit"
                  radius={[6, 6, 0, 0]}
                  fill="#3B82F6"
                >
                  {(stats?.monthlyChartData ?? []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.profit >= 0 ? '#10B981' : '#F43F5E'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* ─── Recent Operations ─── */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm animate-fade-up delay-400">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-50">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-slate-400" />
              <h3 className="font-bold text-slate-800">آخر العمليات</h3>
            </div>
            <div className="flex gap-2">
              <Link href="/sales" className="text-xs text-blue-600 hover:underline font-medium">المبيعات</Link>
              <span className="text-slate-200">|</span>
              <Link href="/purchases" className="text-xs text-blue-600 hover:underline font-medium">المشتريات</Link>
            </div>
          </div>

          {loading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex items-center gap-4 animate-pulse">
                  <div className="skeleton skeleton-circle w-10 h-10 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton skeleton-text w-40" />
                    <div className="skeleton skeleton-text w-24" />
                  </div>
                  <div className="skeleton skeleton-text w-24" />
                </div>
              ))}
            </div>
          ) : stats?.recentOperations?.length ? (
            <div className="divide-y divide-slate-50">
              {stats.recentOperations.slice(0, 8).map((op, i) => {
                const meta = OP_META[op.type] ?? OP_META.expenses;
                return (
                  <div
                    key={`${op.type}-${op.id}`}
                    className="flex items-center gap-4 px-6 py-3.5 hover:bg-slate-50/60 transition-colors animate-fade-up"
                    style={{ animationDelay: `${i * 40}ms` }}
                  >
                    <div className={cn(
                      'flex items-center justify-center w-9 h-9 rounded-xl shrink-0 border',
                      meta.bg, meta.border
                    )}>
                      <meta.Icon className={cn('w-4 h-4', meta.color)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-700">
                        {meta.label} <span className="text-slate-400 font-normal">#{op.id}</span>
                      </p>
                      <p className="text-xs text-slate-400 truncate">{op.description}</p>
                    </div>
                    <div className="text-left shrink-0">
                      <p className={cn('text-sm font-bold numeric', meta.color)}>{fmtCur(op.amount)}</p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(op.date).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">
                <AlertCircle className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-600">لا توجد عمليات حديثة</p>
              <p className="text-xs text-slate-400">ابدأ بإضافة فاتورة بيع أو شراء</p>
            </div>
          )}
        </div>

      </div>
    </Layout>
  );
}
