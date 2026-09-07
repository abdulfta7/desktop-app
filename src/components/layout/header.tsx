'use client';

import { Bell, Search, User, ChevronDown, Settings, LogOut, HelpCircle } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

const PAGE_TITLES: Record<string, string> = {
  '/': 'لوحة التحكم',
  '/sales': 'فواتير البيع',
  '/sales-returns': 'مرتجعات البيع',
  '/purchases': 'فواتير الشراء',
  '/purchase-returns': 'مرتجعات الشراء',
  '/inventory': 'حركات المخزون',
  '/inventory/count': 'الجرد الدوري',
  '/inventory/reports': 'تقارير المخزون',
  '/vouchers/receipt': 'سندات القبض',
  '/vouchers/payment': 'سندات الصرف',
  '/cash-accounts': 'الخزائن',
  '/bank-accounts': 'الحسابات البنكية',
  '/accounts': 'دليل الحسابات',
  '/customers': 'إدارة العملاء',
  '/suppliers': 'إدارة الموردين',
  '/products': 'إدارة الأصناف',
  '/expenses': 'المصروفات',
  '/reports/income-statement': 'قائمة الدخل',
  '/reports/balance-sheet': 'الميزانية العمومية',
  '/reports/trial-balance': 'ميزان المراجعة',
  '/reports/account-statement': 'كشف الحساب',
  '/admin/users': 'إدارة المستخدمين',
  '/admin/company': 'بيانات الشركة',
};

export function Header() {
  const pathname = usePathname();
  const title = PAGE_TITLES[pathname] ?? 'النظام';
  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState<{ name: string; role: string; email: string } | null>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('user');
      if (stored) {
        const parsed = JSON.parse(stored);
        setUser({
          name: parsed.full_name || parsed.username || 'مدير النظام',
          role: parsed.role === 'admin' ? 'مدير' : 'مستخدم',
          email: parsed.email || 'admin@system.com',
        });
      }
    } catch { /* ignore */ }
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const initials = (user?.name ?? 'م')
    .split(' ')
    .slice(0, 2)
    .map(w => w[0])
    .join('');

  return (
    <header className="sticky top-0 z-10 flex h-[64px] items-center justify-between bg-white/90 backdrop-blur-md border-b border-slate-100 px-6 gap-4 shrink-0 shadow-sm">
      {/* Left: page title */}
      <div className="flex items-center gap-2 min-w-0">
        <h2 className="text-base font-bold text-slate-800 truncate">{title}</h2>
        <span className="hidden sm:inline-flex text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full font-medium">
          {new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })}
        </span>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Notifications */}
        <button className="relative flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors">
          <Bell className="w-4.5 h-4.5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 border-2 border-white" />
        </button>

        {/* Profile */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => setProfileOpen(v => !v)}
            className="flex items-center gap-2.5 h-9 pl-3 pr-1 rounded-xl hover:bg-slate-100 transition-colors"
          >
            {/* Avatar */}
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 text-white text-xs font-bold shadow-sm">
              {initials}
            </div>
            <div className="hidden sm:block text-right leading-tight">
              <p className="text-sm font-semibold text-slate-700 leading-none">{user?.name ?? 'مدير النظام'}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{user?.role ?? 'مدير'}</p>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown */}
          {profileOpen && (
            <div className="absolute left-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-fade-down z-50">
              {/* User info */}
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
                <p className="text-sm font-bold text-slate-800">{user?.name ?? 'مدير النظام'}</p>
                <p className="text-xs text-slate-500 mt-0.5">{user?.email ?? ''}</p>
              </div>

              <div className="p-1.5">
                <Link
                  href="/admin/company"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  إعدادات الشركة
                </Link>
                <Link
                  href="/admin/users"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  <User className="w-4 h-4 text-slate-400" />
                  الملف الشخصي
                </Link>
              </div>

              <div className="p-1.5 border-t border-slate-100">
                <Link
                  href="/login"
                  onClick={() => {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setProfileOpen(false);
                  }}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  تسجيل الخروج
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
