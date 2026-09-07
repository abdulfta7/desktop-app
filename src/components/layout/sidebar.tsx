'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Home, BookOpen, ShoppingCart, Package, Wallet, Receipt,
  FileText, Users, Settings, LogOut, TrendingUp, Building2,
  Truck, ChevronDown, Warehouse, BarChart3, Box,
  DollarSign, CreditCard, ArrowRightLeft, ClipboardList,
  ChevronLeft, LayoutDashboard, Ruler, ShoppingBag, Activity, HardDrive, Bell
} from 'lucide-react';
import { useState, useEffect } from 'react';

interface NavChild {
  title: string;
  href: string;
  badge?: string;
}

interface NavItem {
  title: string;
  href?: string;
  icon: React.ElementType;
  children?: NavChild[];
  badge?: string;
  section?: string;
}

const navConfig: NavItem[] = [
  {
    section: 'الرئيسية',
    title: 'لوحة التحكم',
    href: '/',
    icon: LayoutDashboard,
  },
  {
    section: 'المعاملات',
    title: 'المبيعات',
    icon: TrendingUp,
    children: [
      { title: 'فواتير البيع', href: '/sales' },
      { title: 'مرتجعات البيع', href: '/sales-returns' },
      { title: 'عروض الأسعار', href: '/price-quotes' },
    ],
  },
  {
    title: 'المشتريات',
    icon: Truck,
    children: [
      { title: 'فواتير الشراء', href: '/purchases' },
      { title: 'مرتجعات الشراء', href: '/purchase-returns' },
      { title: 'أوامر الشراء', href: '/purchase-orders' },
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
    section: 'المالية',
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
    title: 'المصروفات',
    href: '/expenses',
    icon: DollarSign,
  },
  {
    section: 'السجلات',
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
    title: 'وحدات القياس',
    href: '/units',
    icon: Ruler,
  },
  {
    section: 'التقارير',
    title: 'التقارير المالية',
    icon: BarChart3,
    children: [
      { title: 'قائمة الدخل', href: '/reports/income-statement' },
      { title: 'الميزانية العمومية', href: '/reports/balance-sheet' },
      { title: 'ميزان المراجعة', href: '/reports/trial-balance' },
      { title: 'كشف الحساب', href: '/reports/account-statement' },
      { title: 'أرصدة المخزون', href: '/inventory/reports' },
    ],
  },
  {
    section: 'الإدارة',
    title: 'المستخدمون',
    href: '/admin/users',
    icon: Settings,
  },
  {
    title: 'بيانات الشركة',
    href: '/admin/company',
    icon: Building2,
  },
  {
    title: 'النسخ الاحتياطية',
    href: '/admin/backups',
    icon: HardDrive,
  },
  {
    title: 'سجل العمليات',
    href: '/activity-log',
    icon: Activity,
  },
];

function isChildActive(children: NavChild[], pathname: string) {
  return children.some(c => pathname === c.href || pathname.startsWith(c.href + '/'));
}

export function Sidebar() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    navConfig.forEach(item => {
      if (item.children && isChildActive(item.children, pathname)) {
        initial.add(item.title);
      }
    });
    return initial;
  });
  const [collapsed, setCollapsed] = useState(false);

  // Auto-expand active group when route changes
  useEffect(() => {
    navConfig.forEach(item => {
      if (item.children && isChildActive(item.children, pathname)) {
        setExpanded(prev => new Set(prev).add(item.title));
      }
    });
  }, [pathname]);

  const toggle = (title: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(title) ? next.delete(title) : next.add(title);
      return next;
    });
  };

  // Group items by section
  const sections: { label: string | null; items: NavItem[] }[] = [];
  let currentSection: { label: string | null; items: NavItem[] } = { label: null, items: [] };

  navConfig.forEach(item => {
    if (item.section) {
      if (currentSection.items.length > 0 || currentSection.label) {
        sections.push(currentSection);
      }
      currentSection = { label: item.section, items: [item] };
    } else {
      currentSection.items.push(item);
    }
  });
  if (currentSection.items.length > 0) sections.push(currentSection);

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-[#0F172A] border-l border-white/[0.06] transition-all duration-300 ease-in-out z-20 shrink-0',
        collapsed ? 'w-[64px]' : 'w-[260px]'
      )}
    >
      {/* ─── Logo ─── */}
      <div className="flex h-[64px] items-center justify-between px-4 border-b border-white/[0.06] shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 shadow-lg shadow-blue-900/50 shrink-0">
              <BarChart3 className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-white text-sm font-bold leading-tight truncate">نظام المحاسبة</p>
              <p className="text-slate-500 text-[10px] leading-tight">الإصدار 2.0</p>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 shadow-lg shadow-blue-900/50 mx-auto">
            <BarChart3 className="w-4 h-4 text-white" />
          </div>
        )}
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className="text-slate-500 hover:text-slate-300 transition-colors p-1 rounded-md hover:bg-white/5"
            title="طي القائمة"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ─── Expand button when collapsed ─── */}
      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          className="mt-2 mx-auto flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-colors"
          title="توسيع القائمة"
        >
          <ChevronLeft className="w-4 h-4 rotate-180" />
        </button>
      )}

      {/* ─── Nav ─── */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5 scrollbar-none">
        {sections.map((section, si) => (
          <div key={si} className="mb-1">
            {/* Section Label */}
            {section.label && !collapsed && (
              <p className="sidebar-section-label">{section.label}</p>
            )}
            {section.label && collapsed && <div className="my-1 mx-2 h-px bg-white/[0.06]" />}

            {section.items.map(item => {
              const isActive = item.href
                ? pathname === item.href
                : item.children
                  ? isChildActive(item.children, pathname)
                  : false;
              const isOpen = expanded.has(item.title);

              if (item.children) {
                return (
                  <div key={item.title}>
                    <button
                      onClick={() => !collapsed && toggle(item.title)}
                      className={cn(
                        'sidebar-nav-item w-full justify-between',
                        isActive && !isOpen && 'bg-white/[0.07] text-slate-200',
                        collapsed && 'justify-center px-0'
                      )}
                      title={collapsed ? item.title : undefined}
                    >
                      <div className={cn('flex items-center gap-3', collapsed && 'justify-center w-full')}>
                        <item.icon className="nav-icon w-[18px] h-[18px] shrink-0" />
                        {!collapsed && <span className="truncate">{item.title}</span>}
                      </div>
                      {!collapsed && (
                        <ChevronDown
                          className={cn(
                            'w-3.5 h-3.5 text-slate-500 transition-transform duration-200 shrink-0',
                            isOpen && 'rotate-180'
                          )}
                        />
                      )}
                    </button>

                    {/* Sub-items */}
                    {isOpen && !collapsed && (
                      <div className="mt-0.5 mb-1 space-y-0.5 animate-fade-down">
                        {item.children.map(child => {
                          const childActive = pathname === child.href;
                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              className={cn(
                                'flex items-center gap-2 pr-9 pl-3 py-2 rounded-lg text-sm transition-all duration-150 group',
                                childActive
                                  ? 'text-white bg-blue-600/20 font-medium'
                                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.05]'
                              )}
                            >
                              <span
                                className={cn(
                                  'w-1.5 h-1.5 rounded-full shrink-0 transition-colors',
                                  childActive ? 'bg-blue-400' : 'bg-slate-600 group-hover:bg-slate-400'
                                )}
                              />
                              <span className="truncate">{child.title}</span>
                              {child.badge && (
                                <span className="mr-auto text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded-full font-semibold">
                                  {child.badge}
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href!}
                  className={cn(
                    'sidebar-nav-item',
                    isActive && 'active',
                    collapsed && 'justify-center px-0'
                  )}
                  title={collapsed ? item.title : undefined}
                >
                  <item.icon className="nav-icon w-[18px] h-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{item.title}</span>}
                  {!collapsed && item.badge && (
                    <span className="mr-auto text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded-full font-semibold">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* ─── Footer ─── */}
      <div className="shrink-0 border-t border-white/[0.06] p-2">
        <Link
          href="/login"
          className={cn(
            'sidebar-nav-item text-rose-400 hover:text-rose-300 hover:bg-rose-500/10',
            collapsed && 'justify-center px-0'
          )}
          title={collapsed ? 'تسجيل الخروج' : undefined}
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>تسجيل الخروج</span>}
        </Link>
      </div>
    </aside>
  );
}
