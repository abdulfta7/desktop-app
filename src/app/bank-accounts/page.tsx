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
import { Building2, Plus, Edit, Trash2, Search, X, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BankAccount {
  id: number; code: string; name: string; bank_name?: string;
  account_number?: string; iban?: string; account_id?: number;
  opening_balance: number; current_balance: number; status: string;
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

export default function BankAccountsPage() {
  const { success, error: toastError } = useToast();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [glAccts, setGlAccts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<BankAccount | null>(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = () => ({ code: '', name: '', bank_name: '', account_number: '', iban: '', account_id: '', opening_balance: '0', status: 'active' });
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/bank-accounts');
      const d = await r.json();
      if (d.success) setAccounts(d.data || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    fetch('/api/accounts').then(r => r.json()).then(d => setGlAccts(Array.isArray(d) ? d : (d.data || [])));
  }, [load]);

  const filtered = accounts.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.code.toLowerCase().includes(search.toLowerCase()) ||
    a.bank_name?.toLowerCase().includes(search.toLowerCase())
  );

  function openAdd() { setEditing(null); setForm(emptyForm()); setShowModal(true); }
  function openEdit(a: BankAccount) {
    setEditing(a);
    setForm({ code: a.code, name: a.name, bank_name: a.bank_name || '', account_number: a.account_number || '', iban: a.iban || '', account_id: a.account_id?.toString() || '', opening_balance: a.opening_balance.toString(), status: a.status });
    setShowModal(true);
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذا الحساب البنكي؟')) return;
    const r = await fetch(`/api/bank-accounts/${id}`, { method: 'DELETE' });
    if (r.ok) { load(); success('تم الحذف', ''); }
    else toastError('خطأ', 'حدث خطأ في الحذف');
  }

  async function handleSave() {
    if (!form.code || !form.name) { toastError('خطأ', 'الكود والاسم مطلوبان'); return; }
    setSaving(true);
    try {
      const url = editing ? `/api/bank-accounts/${editing.id}` : '/api/bank-accounts';
      const r = await fetch(url, {
        method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, account_id: form.account_id || null, opening_balance: parseFloat(form.opening_balance) || 0 }),
      });
      if (r.ok) { setShowModal(false); load(); success(editing ? 'تم التحديث' : 'تم الإضافة', ''); }
      else toastError('خطأ', 'حدث خطأ في الحفظ');
    } finally { setSaving(false); }
  }

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="الحسابات البنكية"
          description="إدارة حسابات الشركة في البنوك"
          icon={<CreditCard className="w-5 h-5 text-cyan-600" />}
          iconBg="bg-cyan-100"
          actions={<Button onClick={openAdd}><Plus className="w-4 h-4" /> حساب بنكي جديد</Button>}
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { label: 'إجمالي الحسابات', value: accounts.length, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'نشطة', value: accounts.filter(a => a.status === 'active').length, color: 'text-cyan-700', bg: 'bg-cyan-50' },
            { label: 'إجمالي الأرصدة', value: `${fmt(accounts.reduce((s, a) => s + a.current_balance, 0))} ج.م`, color: 'text-blue-700', bg: 'bg-blue-50' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-xl font-bold numeric', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input placeholder="بحث باسم الحساب أو البنك..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-9 pr-9 pl-4 w-64 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all" />
            </div>
          </div>

          {loading ? <TableSkeleton rows={4} cols={7} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>الكود</th><th>الاسم</th><th>البنك</th><th>رقم الحساب</th><th>الرصيد الحالي</th><th>الحالة</th><th className="text-center">إجراءات</th></tr></thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7}><div className="empty-state py-12"><div className="empty-state-icon"><CreditCard className="w-6 h-6" /></div><p className="text-sm font-semibold text-slate-600">لا توجد حسابات بنكية</p></div></td></tr>
                  ) : filtered.map(a => (
                    <tr key={a.id}>
                      <td><span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{a.code}</span></td>
                      <td className="font-semibold text-slate-800">{a.name}</td>
                      <td className="text-slate-600">{a.bank_name || '—'}</td>
                      <td><span className="font-mono text-xs text-slate-500" dir="ltr">{a.account_number || '—'}</span></td>
                      <td className={cn('font-bold text-base numeric', a.current_balance > 0 ? 'text-cyan-600' : a.current_balance < 0 ? 'text-rose-600' : 'text-slate-400')}>{fmt(a.current_balance)} ج.م</td>
                      <td><Badge variant={a.status === 'active' ? 'success' : 'danger'} dot>{a.status === 'active' ? 'نشط' : 'موقوف'}</Badge></td>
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
          <div className="modal-panel max-w-xl">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-cyan-600 to-cyan-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><CreditCard className="w-5 h-5" />{editing ? 'تعديل الحساب' : 'إضافة حساب بنكي'}</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 bg-slate-50 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الكود *</label><Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الحالة</label>
                  <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="active">نشط</SelectItem><SelectItem value="inactive">موقوف</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 col-span-2"><label className="text-xs font-semibold text-slate-600">اسم الحساب *</label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">اسم البنك</label><Input value={form.bank_name} onChange={e => setForm({ ...form, bank_name: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">رقم الحساب</label><Input value={form.account_number} onChange={e => setForm({ ...form, account_number: e.target.value })} className="bg-white" dir="ltr" /></div>
                <div className="space-y-1.5 col-span-2"><label className="text-xs font-semibold text-slate-600">IBAN</label><Input value={form.iban} onChange={e => setForm({ ...form, iban: e.target.value })} className="bg-white" dir="ltr" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الحساب المحاسبي</label>
                  <Select value={form.account_id} onValueChange={v => setForm({ ...form, account_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختياري" /></SelectTrigger>
                    <SelectContent className="max-h-48"><SelectItem value="">بدون</SelectItem>{glAccts.map(a => <SelectItem key={a.id} value={a.id.toString()}>{a.code} — {a.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الرصيد الافتتاحي</label><Input type="number" value={form.opening_balance} onChange={e => setForm({ ...form, opening_balance: e.target.value })} className="bg-white" /></div>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button onClick={handleSave} loading={saving}>{editing ? 'تحديث' : 'إضافة'}</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
