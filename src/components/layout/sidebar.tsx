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
    <div className="flex h-full w-64 flex-col bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-slate-300 shadow-2xl z-20">
      <div className="flex h-20 items-center justify-center border-b border-slate-700/50 bg-slate-950/20">
        <h1 className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">نظام الإدارة والمحاسبة</h1>
      </div>
      
      <nav className="flex-1 overflow-y-auto py-6 custom-scrollbar">
        <ul className="space-y-1.5 px-3">
          {menuItems.map((item) => {
            const isActive = item.href ? pathname === item.href : false;
            const isExpanded = expandedItems.has(item.title);
            const hasChildren = item.children && item.children.length > 0;

            if (hasChildren) {
              return (
                <li key={item.title}>
                  <button
                    onClick={() => toggleExpanded(item.title)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 hover:bg-white/10 hover:text-white group",
                      isActive && "bg-gradient-to-r from-primary-600/80 to-primary-600/20 text-white border-r-4 border-primary-500 shadow-lg shadow-primary-900/20"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className={cn("h-5 w-5 transition-transform duration-200 group-hover:scale-110", isActive ? "text-primary-300" : "text-slate-400 group-hover:text-primary-400")} />
                      <span>{item.title}</span>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                  
                  {isExpanded && (
                    <ul className="mt-1 space-y-1 pr-6 border-r-2 border-slate-700/50 mr-4">
                      {item.children.map((child) => {
                        const isChildActive = pathname === child.href;
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              className={cn(
                                "block rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 hover:bg-white/5 hover:text-white hover:translate-x-1",
                                isChildActive ? "text-white bg-white/10" : "text-slate-400"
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
              <li key={item.href || item.title}>
                <Link
                  href={item.href || '#'}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 hover:bg-white/10 hover:text-white group",
                    isActive && "bg-gradient-to-r from-primary-600/80 to-primary-600/20 text-white border-r-4 border-primary-500 shadow-lg shadow-primary-900/20"
                  )}
                >
                  <item.icon className={cn("h-5 w-5 transition-transform duration-200 group-hover:scale-110", isActive ? "text-primary-300" : "text-slate-400 group-hover:text-primary-400")} />
                  <span>{item.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-slate-700/50 p-4 bg-slate-950/20">
        <Link
          href="/login"
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-rose-400 transition-all duration-200 hover:bg-rose-500/10 hover:text-rose-300 group"
        >
          <LogOut className="h-5 w-5 transition-transform duration-200 group-hover:-translate-x-1" />
          <span>تسجيل الخروج</span>
        </Link>
      </div>
    </div>
  );
}