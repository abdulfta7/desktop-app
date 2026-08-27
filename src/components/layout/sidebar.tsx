'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Home,
  BookOpen,
  ShoppingCart,
  Package,
  Wallet,
  Receipt,
  FileText,
  Users,
  Settings,
  LogOut,
  TrendingUp,
  Building2,
  Truck,
  ChevronDown,
  ChevronRight,
  Warehouse,
  ClipboardCheck,
  BarChart3,
  Box,
  ArrowLeftRight
} from 'lucide-react';
import { useState } from 'react';

const menuItems = [
  {
    title: 'الرئيسية',
    href: '/',
    icon: Home,
  },
  {
    title: 'المبيعات',
    icon: ShoppingCart,
    children: [
      { title: 'فواتير البيع', href: '/sales' },
      { title: 'مرتجعات البيع', href: '/sales-returns' },
    ],
  },
  {
    title: 'المشتريات',
    icon: Truck,
    children: [
      { title: 'فواتير الشراء', href: '/purchases' },
      { title: 'مرتجعات الشراء', href: '/purchase-returns' },
    ],
  },
  {
    title: 'المخزون',
    icon: Package,
    children: [
      { title: 'حركات المخزون', href: '/inventory' },
      { title: 'الجرد الدوري', href: '/inventory/count' },
      { title: 'تقارير المخزون', href: '/inventory/reports' },
    ],
  },
  {
    title: 'السندات',
    icon: Receipt,
    children: [
      { title: 'سندات القبض', href: '/vouchers/receipt' },
      { title: 'سندات الصرف', href: '/vouchers/payment' },
    ],
  },
  {
    title: 'الخزائن والبنوك',
    icon: Wallet,
    children: [
      { title: 'الخزائن', href: '/cash-accounts' },
      { title: 'الحسابات البنكية', href: '/bank-accounts' },
    ],
  },
  {
    title: 'دليل الحسابات',
    href: '/accounts',
    icon: BookOpen,
  },
  {
    title: 'العملاء',
    href: '/customers',
    icon: Users,
  },
  {
    title: 'الموردون',
    href: '/suppliers',
    icon: Building2,
  },
  {
    title: 'الأصناف',
    href: '/products',
    icon: Box,
  },
  {
    title: 'التقارير',
    icon: FileText,
    children: [
      { title: 'قائمة الدخل', href: '/reports/income-statement' },
      { title: 'الميزانية العمومية', href: '/reports/balance-sheet' },
      { title: 'ميزان المراجعة', href: '/reports/trial-balance' },
      { title: 'كشف الحساب', href: '/reports/account-statement' },
    ],
  },
  {
    title: 'الإدارة',
    icon: Settings,
    children: [
      { title: 'المستخدمون', href: '/admin/users' },
      { title: 'بيانات الشركة', href: '/admin/company' },
      { title: 'المصروفات', href: '/expenses' },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const toggleExpanded = (title: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(title)) {
      newExpanded.delete(title);
    } else {
      newExpanded.add(title);
    }
    setExpandedItems(newExpanded);
  };

  return (
    <div className="flex h-full w-64 flex-col bg-slate-900 text-white">
      <div className="flex h-16 items-center justify-center border-b border-slate-700">
        <h1 className="text-xl font-bold">نظام الإدارة والمحاسبة</h1>
      </div>
      
      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-2">
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            const isExpanded = expandedItems.has(item.title);
            const hasChildren = item.children && item.children.length > 0;

            if (hasChildren) {
              return (
                <li key={item.title}>
                  <button
                    onClick={() => toggleExpanded(item.title)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-slate-800",
                      isActive && "bg-slate-800"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className="h-5 w-5" />
                      <span>{item.title}</span>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                  
                  {isExpanded && (
                    <ul className="mt-1 space-y-1 pr-6">
                      {item.children.map((child) => {
                        const isChildActive = pathname === child.href;
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              className={cn(
                                "block rounded-lg px-3 py-2 text-sm transition-colors hover:bg-slate-800",
                                isChildActive && "bg-slate-800"
                              )}
                            >
                              {child.title}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            }

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-slate-800",
                    isActive && "bg-slate-800"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-slate-700 p-4">
        <Link
          href="/login"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-slate-800"
        >
          <LogOut className="h-5 w-5" />
          <span>تسجيل الخروج</span>
        </Link>
      </div>
    </div>
  );
}