'use client';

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
  ArrowDownRight
} from 'lucide-react';

export default function DashboardPage() {
  // بيانات وهمية للإحصائيات - سيتم استبدالها ببيانات حقيقية من قاعدة البيانات
  const stats = [
    {
      title: 'إجمالي المبيعات',
      value: '125,430 ج.م',
      change: '+12.5%',
      icon: TrendingUp,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: 'إجمالي المشتريات',
      value: '87,250 ج.م',
      change: '+8.2%',
      icon: ShoppingCart,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'إجمالي المصروفات',
      value: '15,680 ج.م',
      change: '-3.1%',
      icon: DollarSign,
      color: 'text-red-600',
      bgColor: 'bg-red-100',
    },
    {
      title: 'صافي الأرباح',
      value: '22,500 ج.م',
      change: '+18.7%',
      icon: Wallet,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      title: 'رصيد الخزينة',
      value: '45,320 ج.م',
      change: '+5.4%',
      icon: DollarSign,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
    },
    {
      title: 'رصيد البنوك',
      value: '128,750 ج.م',
      change: '+2.8%',
      icon: Building2,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-100',
    },
    {
      title: 'إجمالي العملاء',
      value: '156',
      change: '+4.2%',
      icon: Users,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-100',
    },
    {
      title: 'إجمالي الموردين',
      value: '42',
      change: '+1.5%',
      icon: Building2,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
    {
      title: 'قيمة المخزون',
      value: '234,560 ج.م',
      change: '+6.3%',
      icon: Package,
      color: 'text-teal-600',
      bgColor: 'bg-teal-100',
    },
    {
      title: 'المبالغ المستحقة على العملاء',
      value: '32,450 ج.م',
      change: '+7.8%',
      icon: ArrowUpRight,
      color: 'text-rose-600',
      bgColor: 'bg-rose-100',
    },
    {
      title: 'المبالغ المستحقة للموردين',
      value: '18,920 ج.م',
      change: '-2.3%',
      icon: ArrowDownRight,
      color: 'text-amber-600',
      bgColor: 'bg-amber-100',
    },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">لوحة التحكم</h1>
          <p className="text-gray-500">نظرة عامة على أداء الشركة</p>
        </div>

        {/* إحصائيات البطاقات / Statistics Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <div className={`rounded-full p-2 ${stat.bgColor}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-gray-500">
                  <span className={stat.change.startsWith('+') ? 'text-green-600' : 'text-red-600'}>
                    {stat.change}
                  </span>{' '}
                  عن الشهر الماضي
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* رسوم بيانية واجبة التنفيذ / Charts to be implemented */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>المبيعات والأرباح</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] flex items-center justify-center text-gray-400">
                <p>سيتم إضافة الرسم البياني هنا</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>المشتريات والمصروفات</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] flex items-center justify-center text-gray-400">
                <p>سيتم إضافة الرسم البياني هنا</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* آخر العمليات / Recent Operations */}
        <Card>
          <CardHeader>
            <CardTitle>آخر العمليات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center justify-between border-b pb-4">
                  <div>
                    <p className="font-medium">فاتورة بيع #{1000 + i}</p>
                    <p className="text-sm text-gray-500">عميل: شركة الأمل</p>
                  </div>
                  <div className="text-left">
                    <p className="font-medium">{(1000 + i * 500).toLocaleString()} ج.م</p>
                    <p className="text-sm text-gray-500">2024/08/{10 + i}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}