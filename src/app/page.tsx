'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layout } from '@/components/layout/layout';
import {
  TrendingUp,
  ShoppingCart,
  Package,
  DollarSign,
  Users,
  Building2,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Loader2
} from 'lucide-react';

const formatNumber = (num: number) => {
  return new Intl.NumberFormat('ar-EG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
};

const formatCurrency = (num: number) => {
  return `${formatNumber(num)} ج.م`;
};

const getOperationTypeLabel = (type: string) => {
  const labels: { [key: string]: string } = {
    'sales': 'فاتورة بيع',
    'purchases': 'فاتورة شراء',
    'expenses': 'مصروف'
  };
  return labels[type] || type;
};

const getOperationTypeColor = (type: string) => {
  const colors: { [key: string]: string } = {
    'sales': 'text-emerald-600',
    'purchases': 'text-blue-600',
    'expenses': 'text-rose-600'
  };
  return colors[type] || 'text-gray-600';
};

const getOperationTypeBgColor = (type: string) => {
  const colors: { [key: string]: string } = {
    'sales': 'bg-emerald-100',
    'purchases': 'bg-blue-100',
    'expenses': 'bg-rose-100'
  };
  return colors[type] || 'bg-gray-100';
};

const getOperationTypeIcon = (type: string) => {
  const icons: { [key: string]: any } = {
    'sales': <TrendingUp className="h-5 w-5 text-emerald-600" />,
    'purchases': <ShoppingCart className="h-5 w-5 text-blue-600" />,
    'expenses': <DollarSign className="h-5 w-5 text-rose-600" />
  };
  return icons[type] || <Package className="h-5 w-5 text-gray-600" />;
};

interface DashboardStats {
  totalSales: number;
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
  recentOperations: Array<{
    id: number;
    type: string;
    date: string;
    amount: number;
    description: string;
  }>;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/dashboard/stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('ar-EG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  };

  const formatCurrency = (num: number) => {
    return `${formatNumber(num)} ج.م`;
  };

  const getStatsArray = () => {
    if (!stats) return [];

    return [
      {
        title: 'إجمالي المبيعات',
        value: formatCurrency(stats.totalSales ?? 0),
        change: stats.salesChange !== undefined && stats.salesChange !== null 
          ? `${stats.salesChange >= 0 ? '+' : ''}${stats.salesChange.toFixed(1)}%` 
          : '',
        icon: TrendingUp,
        gradient: 'from-blue-500 to-blue-600',
        bgColor: 'bg-blue-50',
        textColor: 'text-blue-600',
      },
      {
        title: 'إجمالي المشتريات',
        value: formatCurrency(stats.totalPurchases ?? 0),
        change: stats.purchasesChange !== undefined && stats.purchasesChange !== null 
          ? `${stats.purchasesChange >= 0 ? '+' : ''}${stats.purchasesChange.toFixed(1)}%` 
          : '',
        icon: ShoppingCart,
        gradient: 'from-emerald-500 to-emerald-600',
        bgColor: 'bg-emerald-50',
        textColor: 'text-emerald-600',
      },
      {
        title: 'إجمالي المصروفات',
        value: formatCurrency(stats.totalExpenses ?? 0),
        change: stats.expensesChange !== undefined && stats.expensesChange !== null 
          ? `${stats.expensesChange >= 0 ? '+' : ''}${stats.expensesChange.toFixed(1)}%` 
          : '',
        icon: DollarSign,
        gradient: 'from-rose-500 to-rose-600',
        bgColor: 'bg-rose-50',
        textColor: 'text-rose-600',
      },
      {
        title: 'صافي الأرباح',
        value: formatCurrency(stats.netProfit ?? 0),
        change: (stats.netProfit ?? 0) >= 0 ? '+' : '',
        icon: Wallet,
        gradient: 'from-violet-500 to-violet-600',
        bgColor: 'bg-violet-50',
        textColor: 'text-violet-600',
      },
      {
        title: 'رصيد الخزينة',
        value: formatCurrency(stats.cashBalance ?? 0),
        change: '',
        icon: DollarSign,
        gradient: 'from-amber-500 to-amber-600',
        bgColor: 'bg-amber-50',
        textColor: 'text-amber-600',
      },
      {
        title: 'رصيد البنوك',
        value: formatCurrency(stats.bankBalance ?? 0),
        change: '',
        icon: Building2,
        gradient: 'from-cyan-500 to-cyan-600',
        bgColor: 'bg-cyan-50',
        textColor: 'text-cyan-600',
      },
      {
        title: 'إجمالي العملاء',
        value: (stats.totalCustomers ?? 0).toString(),
        change: '',
        icon: Users,
        gradient: 'from-indigo-500 to-indigo-600',
        bgColor: 'bg-indigo-50',
        textColor: 'text-indigo-600',
      },
      {
        title: 'إجمالي الموردين',
        value: (stats.totalSuppliers ?? 0).toString(),
        change: '',
        icon: Building2,
        gradient: 'from-teal-500 to-teal-600',
        bgColor: 'bg-teal-50',
        textColor: 'text-teal-600',
      },
      {
        title: 'قيمة المخزون',
        value: formatCurrency(stats.inventoryValue ?? 0),
        change: '',
        icon: Package,
        gradient: 'from-pink-500 to-pink-600',
        bgColor: 'bg-pink-50',
        textColor: 'text-pink-600',
      },
      {
        title: 'المبالغ المستحقة على العملاء',
        value: formatCurrency(stats.customerReceivables ?? 0),
        change: '',
        icon: ArrowUpRight,
        gradient: 'from-orange-500 to-orange-600',
        bgColor: 'bg-orange-50',
        textColor: 'text-orange-600',
      },
      {
        title: 'المبالغ المستحقة للموردين',
        value: formatCurrency(stats.supplierPayables ?? 0),
        change: '',
        icon: ArrowDownRight,
        gradient: 'from-slate-500 to-slate-600',
        bgColor: 'bg-slate-50',
        textColor: 'text-slate-600',
      },
    ];
  };

  const statsArray = getStatsArray();

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-screen">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </Layout>
    );
  }

  const getOperationTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      'sales': 'فاتورة بيع',
      'purchases': 'فاتورة شراء',
      'expenses': 'مصروف'
    };
    return labels[type] || type;
  };

  const getOperationTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      'sales': 'text-emerald-600',
      'purchases': 'text-blue-600',
      'expenses': 'text-rose-600'
    };
    return colors[type] || 'text-gray-600';
  };

  const getOperationTypeBgColor = (type: string) => {
    const colors: { [key: string]: string } = {
      'sales': 'bg-emerald-100',
      'purchases': 'bg-blue-100',
      'expenses': 'bg-rose-100'
    };
    return colors[type] || 'bg-gray-100';
  };

  const getOperationTypeIcon = (type: string) => {
    const icons: { [key: string]: any } = {
      'sales': <TrendingUp className="h-5 w-5 text-emerald-600" />,
      'purchases': <ShoppingCart className="h-5 w-5 text-blue-600" />,
      'expenses': <DollarSign className="h-5 w-5 text-rose-600" />
    };
    return icons[type] || <Package className="h-5 w-5 text-gray-600" />;
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">لوحة التحكم</h1>
          <p className="text-gray-500">نظرة عامة على أداء الشركة</p>
        </div>

        {/* إحصائيات البطاقات / Statistics Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {statsArray.map((stat, index) => (
            <Card key={stat.title} className="group hover:shadow-xl transition-all duration-300 border-0 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold text-gray-700">
                  {stat.title}
                </CardTitle>
                <div className={`rounded-xl p-3 bg-gradient-to-br ${stat.gradient} shadow-md group-hover:scale-110 transition-transform duration-300`}>
                  <stat.icon className="h-5 w-5 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900 mb-2">{stat.value}</div>
                {stat.change && (
                  <p className="text-sm font-medium">
                    <span className={stat.change.startsWith('+') ? 'text-emerald-600' : 'text-rose-600'}>
                      {stat.change}
                    </span>{' '}
                    <span className="text-gray-500">عن الشهر الماضي</span>
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* رسوم بيانية بسيطة باستخدام CSS / Simple CSS Charts */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="shadow-lg border-0">
            <CardHeader className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-t-lg">
              <CardTitle className="text-white">المبيعات والأرباح</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between mb-3">
                    <span className="text-sm font-semibold text-gray-700">المبيعات</span>
                    <span className="text-sm font-bold text-emerald-600">{formatCurrency(stats?.totalSales || 0)}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3 shadow-inner">
                    <div 
                      className="bg-gradient-to-r from-emerald-400 to-emerald-600 h-3 rounded-full shadow-sm transition-all duration-500" 
                      style={{ width: `${Math.min((stats?.totalSales || 0) / Math.max(stats?.totalSales || 1, stats?.totalPurchases || 1) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-3">
                    <span className="text-sm font-semibold text-gray-700">المشتريات</span>
                    <span className="text-sm font-bold text-blue-600">{formatCurrency(stats?.totalPurchases || 0)}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3 shadow-inner">
                    <div 
                      className="bg-gradient-to-r from-blue-400 to-blue-600 h-3 rounded-full shadow-sm transition-all duration-500" 
                      style={{ width: `${Math.min((stats?.totalPurchases || 0) / Math.max(stats?.totalSales || 1, stats?.totalPurchases || 1) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-3">
                    <span className="text-sm font-semibold text-gray-700">صافي الأرباح</span>
                    <span className={`text-sm font-bold ${stats?.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{formatCurrency(stats?.netProfit || 0)}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3 shadow-inner">
                    <div 
                      className={`bg-gradient-to-r ${stats?.netProfit >= 0 ? 'from-emerald-400 to-emerald-600' : 'from-rose-400 to-rose-600'} h-3 rounded-full shadow-sm transition-all duration-500`} 
                      style={{ width: `${Math.min(Math.abs(stats?.netProfit || 0) / Math.max(stats?.totalSales || 1, 1) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0">
            <CardHeader className="bg-gradient-to-r from-violet-500 to-violet-600 text-white rounded-t-lg">
              <CardTitle className="text-white">المشتريات والمصروفات</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between mb-3">
                    <span className="text-sm font-semibold text-gray-700">المشتريات</span>
                    <span className="text-sm font-bold text-blue-600">{formatCurrency(stats?.totalPurchases || 0)}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3 shadow-inner">
                    <div 
                      className="bg-gradient-to-r from-blue-400 to-blue-600 h-3 rounded-full shadow-sm transition-all duration-500" 
                      style={{ width: `${Math.min((stats?.totalPurchases || 0) / Math.max(stats?.totalPurchases || 1, stats?.totalExpenses || 1) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-3">
                    <span className="text-sm font-semibold text-gray-700">المصروفات</span>
                    <span className="text-sm font-bold text-rose-600">{formatCurrency(stats?.totalExpenses || 0)}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3 shadow-inner">
                    <div 
                      className="bg-gradient-to-r from-rose-400 to-rose-600 h-3 rounded-full shadow-sm transition-all duration-500" 
                      style={{ width: `${Math.min((stats?.totalExpenses || 0) / Math.max(stats?.totalPurchases || 1, stats?.totalExpenses || 1) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-3">
                    <span className="text-sm font-semibold text-gray-700">إجمالي التكاليف</span>
                    <span className="text-sm font-bold text-amber-600">{formatCurrency((stats?.totalPurchases || 0) + (stats?.totalExpenses || 0))}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3 shadow-inner">
                    <div 
                      className="bg-gradient-to-r from-amber-400 to-amber-600 h-3 rounded-full shadow-sm transition-all duration-500" 
                      style={{ width: '100%' }}
                    ></div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* آخر العمليات / Recent Operations */}
        <Card className="shadow-lg border-0">
          <CardHeader className="bg-gradient-to-r from-slate-500 to-slate-600 text-white rounded-t-lg">
            <CardTitle className="text-white">آخر العمليات</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {stats?.recentOperations && Array.isArray(stats.recentOperations) && stats.recentOperations.length > 0 ? (
                stats.recentOperations.map((operation) => (
                  <div key={`${operation.type}-${operation.id}`} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-full ${getOperationTypeBgColor(operation.type)}`}>
                        {getOperationTypeIcon(operation.type)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{getOperationTypeLabel(operation.type)} #{operation.id}</p>
                        <p className="text-sm text-gray-600">{operation.description}</p>
                      </div>
                    </div>
                    <div className="text-left">
                      <p className={`font-bold text-lg ${getOperationTypeColor(operation.type)}`}>{formatCurrency(operation.amount)}</p>
                      <p className="text-sm text-gray-500">{new Date(operation.date).toLocaleDateString('ar-EG')}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <div className="text-gray-400 mb-3">
                    <Package className="h-12 w-12 mx-auto" />
                  </div>
                  <p className="text-gray-500 font-medium">لا توجد عمليات حديثة</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}