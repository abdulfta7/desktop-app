'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Wallet, Plus, Edit, Trash2, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CashAccount {
  id: number; code: string; name: string;
  account_id?: number; opening_balance: number; current_balance: number; status: string;
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

export default function CashAccountsPage() {
  const { success, error: toastError } = useToast();
  const [accounts, setAccounts] = useState<CashAccount[]>([]);
  const [glAccts, setGlAccts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<CashAccount | null>(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = () => ({ code: '', name: '', account_id: '', opening_balance: '0', status: 'active' });
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/cash-accounts');
      const d = await r.json();
      if (d.success) setAccounts(d.data || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    fetch('/api/accounts').then(r => r.json()).then(d => {
      const flat = Array.isArray(d) ? d : (d.data || []);
      setGlAccts(flat);
    });
  }, [load]);

  const filtered = accounts.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) || a.code.toLowerCase().includes(search.toLowerCase())
  );

  function openAdd() { setEditing(null); setForm(emptyForm()); setShowModal(true); }
  function openEdit(a: CashAccount) {
    setEditing(a);
    setForm({ code: a.code, name: a.name, account_id: a.account_id?.toString() || '', opening_balance: a.opening_balance.toString(), status: a.status });
    setShowModal(true);
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذه الخزينة؟')) return;
    const r = await fetch(`/api/cash-accounts/${id}`, { method: 'DELETE' });
    if (r.ok) { load(); success('تم الحذف', ''); }
    else toastError('خطأ', 'حدث خطأ في الحذف');
  }

  async function handleSave() {
    if (!form.code || !form.name) { toastError('خطأ', 'الكود والاسم مطلوبان'); return; }
    setSaving(true);
    try {
      const url = editing ? `/api/cash-accounts/${editing.id}` : '/api/cash-accounts';
      const r = await fetch(url, {
        method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, account_id: form.account_id || null, opening_balance: parseFloat(form.opening_balance) || 0 }),
      });
      if (r.ok) { setShowModal(false); load(); success(editing ? 'تم التحديث' : 'تم الإضافة', ''); }
      else toastError('خطأ', 'حدث خطأ في الحفظ');
    } finally { setSaving(false); }
  }

  const totalBalance = accounts.reduce((s, a) => s + a.current_balance, 0);

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="الخزائن"
          description="إدارة الأرصدة النقدية وصناديق الشركة"
          icon={<Wallet className="w-5 h-5 text-amber-600" />}
          iconBg="bg-amber-100"
          actions={<Button onClick={openAdd}><Plus className="w-4 h-4" /> خزينة جديدة</Button>}
        />

        {/* Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { label: 'إجمالي الخزائن', value: accounts.length, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'نشطة', value: accounts.filter(a => a.status === 'active').length, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'إجمالي الأرصدة', value: `${fmt(totalBalance)} ج.م`, color: 'text-amber-700', bg: 'bg-amber-50' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-2xl font-bold numeric', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input placeholder="بحث باسم الخزينة أو الكود..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-9 pr-9 pl-4 w-64 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all" />
            </div>
          </div>

          {loading ? <TableSkeleton rows={4} cols={6} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>الكود</th><th>الاسم</th><th>الرصيد الافتتاحي</th><th>الرصيد الحالي</th><th>الحالة</th><th className="text-center">إجراءات</th></tr></thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={6}><div className="empty-state py-12"><div className="empty-state-icon"><Wallet className="w-6 h-6" /></div><p className="text-sm font-semibold text-slate-600">لا توجد خزائن</p></div></td></tr>
                  ) : filtered.map(a => (
                    <tr key={a.id}>
                      <td><span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{a.code}</span></td>
                      <td className="font-semibold text-slate-800">{a.name}</td>
                      <td className="numeric text-slate-500 text-sm">{fmt(a.opening_balance)} ج.م</td>
                      <td className={cn('font-bold text-base numeric', a.current_balance > 0 ? 'text-amber-600' : a.current_balance < 0 ? 'text-rose-600' : 'text-slate-400')}>{fmt(a.current_balance)} ج.م</td>
                      <td><Badge variant={a.status === 'active' ? 'success' : 'danger'} dot>{a.status === 'active' ? 'نشطة' : 'موقوفة'}</Badge></td>
                      <td><div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="icon-sm" onClick={() => openEdit(a)}><Edit className="w-3.5 h-3.5 text-amber-500" /></Button>
                        <Button variant="ghost-destructive" size="icon-sm" onClick={() => handleDelete(a.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-panel max-w-md">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-amber-600 to-amber-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><Wallet className="w-5 h-5" />{editing ? 'تعديل الخزينة' : 'إضافة خزينة'}</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 bg-slate-50 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الكود *</label><Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الحالة</label>
                  <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="active">نشطة</SelectItem><SelectItem value="inactive">موقوفة</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الاسم *</label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-white" /></div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الحساب المحاسبي</label>
                <Select value={form.account_id} onValueChange={v => setForm({ ...form, account_id: v })}>
                  <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختياري" /></SelectTrigger>
                  <SelectContent className="max-h-48"><SelectItem value="">بدون</SelectItem>{glAccts.map(a => <SelectItem key={a.id} value={a.id.toString()}>{a.code} — {a.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الرصيد الافتتاحي</label><Input type="number" value={form.opening_balance} onChange={e => setForm({ ...form, opening_balance: e.target.value })} className="bg-white" /></div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button variant="warning" onClick={handleSave} loading={saving}>{editing ? 'تحديث' : 'إضافة'}</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
