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
import { Receipt, Plus, CheckCircle2, Trash2, Search, X, Wallet, CreditCard, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ReceiptVoucher {
  id: number; voucher_number: string; voucher_date: string;
  customer_name: string; customer_code: string;
  cash_account_name?: string; bank_account_name?: string;
  amount: number; payment_method: string; notes?: string; status: string;
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

const STATUS: Record<string, { label: string; variant: 'success' | 'warning' | 'neutral' }> = {
  posted: { label: 'مرحّل', variant: 'success' },
  draft: { label: 'مسودة', variant: 'warning' },
  cancelled: { label: 'ملغي', variant: 'neutral' },
};

export default function ReceiptVouchersPage() {
  const { success, error: toastError } = useToast();
  const [vouchers, setVouchers] = useState<ReceiptVoucher[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [cashAccts, setCashAccts] = useState<any[]>([]);
  const [bankAccts, setBankAccts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const emptyForm = () => ({
    voucher_date: new Date().toISOString().split('T')[0],
    customer_id: '', cash_account_id: '', bank_account_id: '',
    amount: '', payment_method: 'cash', notes: '',
  });
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/receipt-vouchers');
      const d = await r.json();
      if (d.success) setVouchers(d.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    Promise.all([
      fetch('/api/customers').then(r => r.json()),
      fetch('/api/cash-accounts').then(r => r.json()),
      fetch('/api/bank-accounts').then(r => r.json()),
    ]).then(([c, ca, ba]) => {
      if (c.success) setCustomers(c.data);
      if (ca.success) setCashAccts(ca.data);
      if (ba.success) setBankAccts(ba.data);
    });
  }, [load]);

  const filtered = vouchers.filter(v =>
    (v.voucher_number.toLowerCase().includes(search.toLowerCase()) || v.customer_name.toLowerCase().includes(search.toLowerCase())) &&
    (statusF === 'all' || v.status === statusF)
  );

  async function handlePost(id: number) {
    if (!confirm('هل تريد ترحيل هذا السند؟')) return;
    const r = await fetch(`/api/receipt-vouchers/${id}/post`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 1 }),
    });
    const d = await r.json();
    if (d.success) { load(); success('تم الترحيل', 'تم ترحيل السند وتحديث رصيد العميل'); }
    else toastError('خطأ', d.error || 'حدث خطأ في الترحيل');
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذا السند؟')) return;
    const r = await fetch(`/api/receipt-vouchers/${id}`, { method: 'DELETE' });
    if (r.ok) { load(); success('تم الحذف', 'تم حذف السند'); }
    else toastError('خطأ', 'حدث خطأ في الحذف');
  }

  async function handleSave() {
    if (!form.customer_id || !form.amount) { toastError('خطأ', 'يجب اختيار العميل وإدخال المبلغ'); return; }
    if (form.payment_method === 'cash' && !form.cash_account_id) { toastError('خطأ', 'يجب اختيار الخزينة'); return; }
    if (form.payment_method === 'bank' && !form.bank_account_id) { toastError('خطأ', 'يجب اختيار الحساب البنكي'); return; }
    setSaving(true);
    try {
      const r = await fetch('/api/receipt-vouchers', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form, customer_id: parseInt(form.customer_id), amount: parseFloat(form.amount),
          cash_account_id: form.cash_account_id ? parseInt(form.cash_account_id) : null,
          bank_account_id: form.bank_account_id ? parseInt(form.bank_account_id) : null,
        }),
      });
      const d = await r.json();
      if (d.success || r.ok) {
        setShowModal(false); load();
        success('تم الحفظ', 'تم إنشاء سند القبض بنجاح');
        setForm(emptyForm());
      } else toastError('خطأ', d.error || 'حدث خطأ في الحفظ');
    } finally { setSaving(false); }
  }

  const totalPosted = vouchers.filter(v => v.status === 'posted').reduce((s, v) => s + v.amount, 0);
  const totalDraft = vouchers.filter(v => v.status === 'draft').reduce((s, v) => s + v.amount, 0);

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="سندات القبض"
          description="إدارة سندات قبض النقدية من العملاء"
          icon={<Receipt className="w-5 h-5 text-emerald-600" />}
          iconBg="bg-emerald-100"
          actions={<Button variant="success" onClick={() => { setForm(emptyForm()); setShowModal(true); }}><Plus className="w-4 h-4" /> سند جديد</Button>}
        />

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'إجمالي السندات', value: vouchers.length, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'مرحّلة', value: vouchers.filter(v => v.status === 'posted').length, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'مسودة', value: vouchers.filter(v => v.status === 'draft').length, color: 'text-amber-700', bg: 'bg-amber-50' },
            { label: 'إجمالي المقبوض', value: `${fmt(totalPosted)} ج.م`, color: 'text-blue-700', bg: 'bg-blue-50' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-2xl font-bold numeric', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-50">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input placeholder="بحث برقم السند أو العميل..."
                  value={search} onChange={e => setSearch(e.target.value)}
                  className="h-9 pr-9 pl-4 w-60 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all"
                />
              </div>
              <div className="tab-group">
                {(['all', 'posted', 'draft'] as const).map(s => (
                  <button key={s} onClick={() => setStatusF(s)} className={cn('tab-item', statusF === s && 'active')}>
                    {s === 'all' ? 'الكل' : s === 'posted' ? 'مرحّلة' : 'مسودة'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? <TableSkeleton rows={5} cols={7} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr><th>رقم السند</th><th>التاريخ</th><th>العميل</th><th>طريقة الدفع</th><th>المبلغ</th><th>الحالة</th><th className="text-center">إجراءات</th></tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7}><div className="empty-state py-12">
                      <div className="empty-state-icon"><Receipt className="w-6 h-6" /></div>
                      <p className="text-sm font-semibold text-slate-600">لا توجد سندات</p>
                    </div></td></tr>
                  ) : filtered.map(v => (
                    <tr key={v.id}>
                      <td className="font-semibold text-emerald-600">{v.voucher_number}</td>
                      <td className="text-slate-500 text-sm">{new Date(v.voucher_date).toLocaleDateString('ar-EG')}</td>
                      <td>
                        <p className="font-medium text-slate-800">{v.customer_name}</p>
                        <p className="text-xs text-slate-400">{v.customer_code}</p>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5 text-sm">
                          {v.payment_method === 'cash' ? <Wallet className="w-3.5 h-3.5 text-emerald-500" /> : <CreditCard className="w-3.5 h-3.5 text-blue-500" />}
                          <span className="text-slate-600">{v.payment_method === 'cash' ? 'نقدي' : 'بنكي'}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{v.cash_account_name || v.bank_account_name || ''}</p>
                      </td>
                      <td className="font-bold text-emerald-600 numeric text-base">{fmt(v.amount)} <span className="text-xs font-normal text-slate-400">ج.م</span></td>
                      <td><Badge variant={STATUS[v.status]?.variant ?? 'neutral'} dot>{STATUS[v.status]?.label ?? v.status}</Badge></td>
                      <td>
                        <div className="flex items-center justify-center gap-1">
                          {v.status === 'draft' && (
                            <>
                              <Button variant="ghost" size="icon-sm" title="ترحيل" onClick={() => handlePost(v.id)}>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                              </Button>
                              <Button variant="ghost-destructive" size="icon-sm" title="حذف" onClick={() => handleDelete(v.id)}>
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
              <span>عرض {filtered.length} من {vouchers.length} سند</span>
              <span className="font-semibold numeric text-slate-600">{fmt(filtered.reduce((s, v) => s + v.amount, 0))} ج.م</span>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-panel max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-emerald-600 to-emerald-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><Receipt className="w-5 h-5" />إضافة سند قبض جديد</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 bg-slate-50 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">التاريخ</label><Input type="date" value={form.voucher_date} onChange={e => setForm({ ...form, voucher_date: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">المبلغ *</label>
                  <Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="0.00" className="bg-white font-bold text-emerald-600" />
                  {form.customer_id && (() => {
                    const bal = customers.find(c => c.id.toString() === form.customer_id)?.current_balance ?? 0;
                    return bal > 0 ? (
                      <button type="button" onClick={() => setForm({ ...form, amount: bal.toFixed(2) })}
                        className="text-[11px] text-blue-600 hover:underline mt-0.5">
                        تحصيل كامل الرصيد ({fmt(bal)} ج.م)
                      </button>
                    ) : null;
                  })()}
                </div>
              </div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">العميل *</label>
                <Select value={form.customer_id} onValueChange={v => setForm({ ...form, customer_id: v })}>
                  <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر العميل" /></SelectTrigger>
                  <SelectContent>{customers.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.code} — {c.name}</SelectItem>)}</SelectContent>
                </Select>
                {form.customer_id && (() => {
                  const cust = customers.find(c => c.id.toString() === form.customer_id);
                  const bal = cust?.current_balance ?? 0;
                  return bal !== 0 ? (
                    <p className={cn('text-xs mt-1 font-semibold', bal > 0 ? 'text-rose-500' : 'text-emerald-600')}>
                      {bal > 0 ? `مديون بـ ${fmt(bal)} ج.م` : `رصيد دائن ${fmt(Math.abs(bal))} ج.م`}
                    </p>
                  ) : <p className="text-xs mt-1 text-slate-400">الرصيد: صفر</p>;
                })()}
              </div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">طريقة الدفع</label>
                <Select value={form.payment_method} onValueChange={v => setForm({ ...form, payment_method: v, cash_account_id: '', bank_account_id: '' })}>
                  <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash"><span className="flex items-center gap-2"><Wallet className="w-4 h-4 text-emerald-500" />نقدي</span></SelectItem>
                    <SelectItem value="bank"><span className="flex items-center gap-2"><CreditCard className="w-4 h-4 text-blue-500" />بنكي</span></SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.payment_method === 'cash' && (
                <div className="space-y-1.5 animate-fade-down"><label className="text-xs font-semibold text-slate-600">الخزينة *</label>
                  <Select value={form.cash_account_id} onValueChange={v => setForm({ ...form, cash_account_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر الخزينة" /></SelectTrigger>
                    <SelectContent>{cashAccts.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.code} — {c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
              {form.payment_method === 'bank' && (
                <div className="space-y-1.5 animate-fade-down"><label className="text-xs font-semibold text-slate-600">الحساب البنكي *</label>
                  <Select value={form.bank_account_id} onValueChange={v => setForm({ ...form, bank_account_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر البنك" /></SelectTrigger>
                    <SelectContent>{bankAccts.map(b => <SelectItem key={b.id} value={b.id.toString()}>{b.code} — {b.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">ملاحظات</label><Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="ملاحظات اختيارية" className="bg-white" /></div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button variant="success" onClick={handleSave} loading={saving}>حفظ السند</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
