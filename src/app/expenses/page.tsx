'use client';

import { useState, useEffect, useCallback } from 'react';
import { Layout } from '@/components/layout/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, Plus, CheckCircle2, Trash2, Search, X, Wallet, CreditCard, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Expense {
  id: number; code: string; expense_type_name: string;
  amount: number; payment_method: string;
  cash_account_name?: string; bank_account_name?: string;
  date: string; description?: string; status: string;
}

const fmt = (n: number) => new Intl.NumberFormat('ar-EG', { minimumFractionDigits: 2 }).format(n);

const STATUS: Record<string, { label: string; variant: 'success' | 'warning' | 'danger' }> = {
  approved: { label: 'معتمد', variant: 'success' },
  pending: { label: 'معلق', variant: 'warning' },
  rejected: { label: 'مرفوض', variant: 'danger' },
};

export default function ExpensesPage() {
  const { success, error: toastError } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expTypes, setExpTypes] = useState<any[]>([]);
  const [cashAccts, setCashAccts] = useState<any[]>([]);
  const [bankAccts, setBankAccts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const emptyForm = () => ({
    code: `EXP${Date.now()}`, expense_type_id: '', amount: '',
    payment_method: 'cash', cash_account_id: '', bank_account_id: '',
    date: new Date().toISOString().split('T')[0], description: '', reference: '', notes: '',
  });
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/expenses');
      const d = await r.json();
      if (d.success) setExpenses(d.data || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    Promise.all([
      fetch('/api/expense-types').then(r => r.json()),
      fetch('/api/cash-accounts').then(r => r.json()),
      fetch('/api/bank-accounts').then(r => r.json()),
    ]).then(([et, ca, ba]) => {
      if (et.success) setExpTypes(et.data || []);
      if (ca.success) setCashAccts(ca.data || []);
      if (ba.success) setBankAccts(ba.data || []);
    });
  }, [load]);

  const filtered = expenses.filter(e =>
    (e.code.toLowerCase().includes(search.toLowerCase()) ||
      e.expense_type_name?.toLowerCase().includes(search.toLowerCase()) ||
      e.description?.toLowerCase().includes(search.toLowerCase())) &&
    (statusF === 'all' || e.status === statusF)
  );

  async function handleApprove(id: number) {
    if (!confirm('هل تريد اعتماد هذا المصروف؟')) return;
    try {
      const r = await fetch(`/api/expenses/${id}`, { method: 'POST' });
      const d = await r.json();
      if (d.success) {
        load();
        success('تم الاعتماد', 'تم اعتماد المصروف بنجاح وتحديث الأرصدة');
      } else {
        toastError('خطأ في الاعتماد', d.error || 'حدث خطأ غير متوقع');
      }
    } catch {
      toastError('خطأ', 'تعذّر الاتصال بالخادم');
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذا المصروف؟')) return;
    try {
      const r = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      const d = await r.json();
      if (d.success) {
        load();
        success('تم الحذف', 'تم حذف المصروف بنجاح');
      } else {
        toastError('خطأ', d.error || 'لا يمكن حذف المصروف');
      }
    } catch {
      toastError('خطأ', 'تعذّر الاتصال بالخادم');
    }
  }

  async function handleSave() {
    if (!form.expense_type_id || !form.amount) { toastError('خطأ', 'يجب اختيار نوع المصروف وإدخال المبلغ'); return; }
    setSaving(true);
    try {
      const r = await fetch('/api/expenses', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form, expense_type_id: parseInt(form.expense_type_id), amount: parseFloat(form.amount),
          cash_account_id: form.cash_account_id ? parseInt(form.cash_account_id) : null,
          bank_account_id: form.bank_account_id ? parseInt(form.bank_account_id) : null,
        }),
      });
      const d = await r.json();
      if (d.success) { setShowModal(false); load(); success('تم الحفظ', 'تم حفظ المصروف بنجاح'); setForm(emptyForm()); }
      else toastError('خطأ', d.error || 'حدث خطأ');
    } finally { setSaving(false); }
  }

  const stats = {
    total: expenses.reduce((s, e) => s + e.amount, 0),
    approved: expenses.filter(e => e.status === 'approved').reduce((s, e) => s + e.amount, 0),
    pending: expenses.filter(e => e.status === 'pending').reduce((s, e) => s + e.amount, 0),
    count: expenses.length,
  };

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="المصروفات"
          description="إدارة وتتبع المصروفات التشغيلية"
          icon={<DollarSign className="w-5 h-5 text-rose-600" />}
          iconBg="bg-rose-100"
          actions={<Button variant="destructive" onClick={() => { setForm(emptyForm()); setShowModal(true); }}><Plus className="w-4 h-4" /> مصروف جديد</Button>}
        />

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'إجمالي المصروفات', value: `${fmt(stats.total)} ج.م`, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'معتمد', value: `${fmt(stats.approved)} ج.م`, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'قيد الانتظار', value: `${fmt(stats.pending)} ج.م`, color: 'text-amber-700', bg: 'bg-amber-50' },
            { label: 'عدد المصروفات', value: stats.count, color: 'text-rose-700', bg: 'bg-rose-50' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-xl font-bold numeric', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-50">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input placeholder="بحث بالكود أو النوع أو الوصف..."
                  value={search} onChange={e => setSearch(e.target.value)}
                  className="h-9 pr-9 pl-4 w-64 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all"
                />
              </div>
              <div className="tab-group">
                {(['all', 'approved', 'pending', 'rejected'] as const).map(s => (
                  <button key={s} onClick={() => setStatusF(s)} className={cn('tab-item', statusF === s && 'active')}>
                    {s === 'all' ? 'الكل' : STATUS[s]?.label || s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? <TableSkeleton rows={6} cols={6} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr><th>الكود / التاريخ</th><th>التفاصيل</th><th>طريقة الدفع</th><th>المبلغ</th><th>الحالة</th><th className="text-center">إجراءات</th></tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={6}><div className="empty-state py-12">
                      <div className="empty-state-icon"><FileText className="w-6 h-6" /></div>
                      <p className="text-sm font-semibold text-slate-600">لا توجد مصروفات</p>
                    </div></td></tr>
                  ) : filtered.map(e => (
                    <tr key={e.id}>
                      <td>
                        <p className="font-semibold text-slate-700">{e.code}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{new Date(e.date).toLocaleDateString('ar-EG')}</p>
                      </td>
                      <td>
                        <p className="font-medium text-slate-800">{e.expense_type_name}</p>
                        {e.description && <p className="text-xs text-slate-400 mt-0.5 max-w-xs truncate">{e.description}</p>}
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5 text-sm">
                          {e.payment_method === 'cash' ? <Wallet className="w-3.5 h-3.5 text-emerald-500" /> : <CreditCard className="w-3.5 h-3.5 text-blue-500" />}
                          <span className="text-slate-600">{e.payment_method === 'cash' ? 'نقدي' : 'بنكي'}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{e.cash_account_name || e.bank_account_name || ''}</p>
                      </td>
                      <td className="font-bold text-rose-600 numeric text-base">{fmt(e.amount)} <span className="text-xs font-normal text-slate-400">ج.م</span></td>
                      <td><Badge variant={STATUS[e.status]?.variant ?? 'neutral'} dot>{STATUS[e.status]?.label ?? e.status}</Badge></td>
                      <td>
                        <div className="flex items-center justify-center gap-1">
                          {e.status === 'pending' && (
                            <>
                              <Button variant="ghost-success" size="icon-sm" title="اعتماد" onClick={() => handleApprove(e.id)}>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </Button>
                              <Button variant="ghost-destructive" size="icon-sm" title="حذف" onClick={() => handleDelete(e.id)}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!loading && (
            <div className="px-5 py-3 border-t border-slate-50 text-xs text-slate-400 flex justify-between">
              <span>عرض {filtered.length} من {expenses.length}</span>
              <span className="font-semibold numeric text-slate-600">إجمالي: {fmt(filtered.reduce((s, e) => s + e.amount, 0))} ج.م</span>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-panel max-w-xl">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-rose-600 to-rose-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><DollarSign className="w-5 h-5" />إضافة مصروف جديد</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 bg-slate-50 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الكود</label><Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">التاريخ</label><Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="bg-white" /></div>
              </div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">نوع المصروف *</label>
                <Select value={form.expense_type_id} onValueChange={v => setForm({ ...form, expense_type_id: v })}>
                  <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر نوع المصروف" /></SelectTrigger>
                  <SelectContent>{expTypes.map(t => <SelectItem key={t.id} value={t.id.toString()}>{t.name} ({t.code})</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">المبلغ *</label><Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="0.00" className="bg-white font-bold text-rose-600" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">طريقة الدفع</label>
                  <Select value={form.payment_method} onValueChange={v => setForm({ ...form, payment_method: v, cash_account_id: '', bank_account_id: '' })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="cash">نقدي</SelectItem><SelectItem value="bank">بنكي</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              {form.payment_method === 'cash' && (
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الخزينة</label>
                  <Select value={form.cash_account_id} onValueChange={v => setForm({ ...form, cash_account_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر الخزينة" /></SelectTrigger>
                    <SelectContent>{cashAccts.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
              {form.payment_method === 'bank' && (
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الحساب البنكي</label>
                  <Select value={form.bank_account_id} onValueChange={v => setForm({ ...form, bank_account_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر البنك" /></SelectTrigger>
                    <SelectContent>{bankAccts.map(b => <SelectItem key={b.id} value={b.id.toString()}>{b.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">البيان</label><Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="وصف تفصيلي للمصروف" className="bg-white" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">مرجع / فاتورة</label><Input value={form.reference} onChange={e => setForm({ ...form, reference: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">ملاحظات</label><Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="bg-white" /></div>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button variant="destructive" onClick={handleSave} loading={saving}>حفظ المصروف</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
