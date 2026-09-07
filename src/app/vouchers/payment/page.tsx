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
import { ArrowDownLeft, Plus, CheckCircle2, Trash2, Search, X, Wallet, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PaymentVoucher {
  id: number; voucher_number: string; voucher_date: string;
  supplier_name: string; supplier_code: string;
  cash_account_name?: string; bank_account_name?: string;
  amount: number; payment_method: string; notes?: string; status: string;
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });
const STATUS: Record<string, { label: string; variant: 'danger' | 'warning' | 'neutral' }> = {
  posted: { label: 'مرحّل', variant: 'danger' },
  draft: { label: 'مسودة', variant: 'warning' },
  cancelled: { label: 'ملغي', variant: 'neutral' },
};

export default function PaymentVouchersPage() {
  const { success, error: toastError } = useToast();
  const [vouchers, setVouchers] = useState<PaymentVoucher[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [cashAccts, setCashAccts] = useState<any[]>([]);
  const [bankAccts, setBankAccts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const emptyForm = () => ({
    voucher_date: new Date().toISOString().split('T')[0],
    supplier_id: '', cash_account_id: '', bank_account_id: '',
    amount: '', payment_method: 'cash', notes: '',
  });
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/payment-vouchers');
      const d = await r.json();
      if (d.success) setVouchers(d.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    Promise.all([
      fetch('/api/suppliers').then(r => r.json()),
      fetch('/api/cash-accounts').then(r => r.json()),
      fetch('/api/bank-accounts').then(r => r.json()),
    ]).then(([s, ca, ba]) => {
      if (s.success) setSuppliers(s.data);
      if (ca.success) setCashAccts(ca.data);
      if (ba.success) setBankAccts(ba.data);
    });
  }, [load]);

  const filtered = vouchers.filter(v =>
    (v.voucher_number.toLowerCase().includes(search.toLowerCase()) || v.supplier_name.toLowerCase().includes(search.toLowerCase())) &&
    (statusF === 'all' || v.status === statusF)
  );

  async function handlePost(id: number) {
    if (!confirm('هل تريد ترحيل هذا السند؟')) return;
    const r = await fetch(`/api/payment-vouchers/${id}/post`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 1 }),
    });
    const d = await r.json();
    if (d.success) { load(); success('تم الترحيل', 'تم ترحيل السند وتحديث رصيد المورد'); }
    else toastError('خطأ', d.error || 'حدث خطأ في الترحيل');
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذا السند؟')) return;
    const r = await fetch(`/api/payment-vouchers/${id}`, { method: 'DELETE' });
    if (r.ok) { load(); success('تم الحذف', 'تم حذف السند'); }
    else toastError('خطأ', 'حدث خطأ في الحذف');
  }

  async function handleSave() {
    if (!form.supplier_id || !form.amount) { toastError('خطأ', 'يجب اختيار المورد وإدخال المبلغ'); return; }
    setSaving(true);
    try {
      const r = await fetch('/api/payment-vouchers', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form, supplier_id: parseInt(form.supplier_id), amount: parseFloat(form.amount),
          cash_account_id: form.cash_account_id ? parseInt(form.cash_account_id) : null,
          bank_account_id: form.bank_account_id ? parseInt(form.bank_account_id) : null,
        }),
      });
      const d = await r.json();
      if (d.success || r.ok) {
        setShowModal(false); load();
        success('تم الحفظ', 'تم إنشاء سند الصرف');
        setForm(emptyForm());
      } else toastError('خطأ', d.error || 'حدث خطأ في الحفظ');
    } finally { setSaving(false); }
  }

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="سندات الصرف"
          description="إدارة سندات صرف النقدية للموردين"
          icon={<ArrowDownLeft className="w-5 h-5 text-rose-600" />}
          iconBg="bg-rose-100"
          actions={<Button variant="destructive" onClick={() => { setForm(emptyForm()); setShowModal(true); }}><Plus className="w-4 h-4" /> سند جديد</Button>}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'إجمالي السندات', value: vouchers.length, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'مرحّلة', value: vouchers.filter(v => v.status === 'posted').length, color: 'text-rose-700', bg: 'bg-rose-50' },
            { label: 'مسودة', value: vouchers.filter(v => v.status === 'draft').length, color: 'text-amber-700', bg: 'bg-amber-50' },
            { label: 'إجمالي المصروف', value: `${fmt(vouchers.filter(v => v.status === 'posted').reduce((s, v) => s + v.amount, 0))} ج.م`, color: 'text-indigo-700', bg: 'bg-indigo-50' },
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
                <input placeholder="بحث برقم السند أو المورد..."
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
                  <tr><th>رقم السند</th><th>التاريخ</th><th>المورد</th><th>طريقة الدفع</th><th>المبلغ</th><th>الحالة</th><th className="text-center">إجراءات</th></tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7}><div className="empty-state py-12">
                      <div className="empty-state-icon"><ArrowDownLeft className="w-6 h-6" /></div>
                      <p className="text-sm font-semibold text-slate-600">لا توجد سندات صرف</p>
                    </div></td></tr>
                  ) : filtered.map(v => (
                    <tr key={v.id}>
                      <td className="font-semibold text-rose-600">{v.voucher_number}</td>
                      <td className="text-slate-500 text-sm">{new Date(v.voucher_date).toLocaleDateString('ar-EG')}</td>
                      <td>
                        <p className="font-medium text-slate-800">{v.supplier_name}</p>
                        <p className="text-xs text-slate-400">{v.supplier_code}</p>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5 text-sm">
                          {v.payment_method === 'cash' ? <Wallet className="w-3.5 h-3.5 text-emerald-500" /> : <CreditCard className="w-3.5 h-3.5 text-blue-500" />}
                          <span className="text-slate-600">{v.payment_method === 'cash' ? 'نقدي' : 'بنكي'}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{v.cash_account_name || v.bank_account_name || ''}</p>
                      </td>
                      <td className="font-bold text-rose-600 numeric text-base">{fmt(v.amount)} <span className="text-xs font-normal text-slate-400">ج.م</span></td>
                      <td><Badge variant={STATUS[v.status]?.variant ?? 'neutral'} dot>{STATUS[v.status]?.label ?? v.status}</Badge></td>
                      <td>
                        <div className="flex items-center justify-center gap-1">
                          {v.status === 'draft' && (
                            <>
                              <Button variant="ghost" size="icon-sm" title="ترحيل" onClick={() => handlePost(v.id)}><CheckCircle2 className="w-3.5 h-3.5 text-rose-500" /></Button>
                              <Button variant="ghost-destructive" size="icon-sm" title="حذف" onClick={() => handleDelete(v.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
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
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-panel max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-rose-600 to-rose-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><ArrowDownLeft className="w-5 h-5" />إضافة سند صرف جديد</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 bg-slate-50 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">التاريخ</label><Input type="date" value={form.voucher_date} onChange={e => setForm({ ...form, voucher_date: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">المبلغ *</label>
                  <Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="0.00" className="bg-white font-bold text-rose-600" />
                  {form.supplier_id && (() => {
                    const bal = suppliers.find(s => s.id.toString() === form.supplier_id)?.current_balance ?? 0;
                    return bal > 0 ? (
                      <button type="button" onClick={() => setForm({ ...form, amount: bal.toFixed(2) })}
                        className="text-[11px] text-blue-600 hover:underline mt-0.5">
                        دفع كامل الرصيد ({fmt(bal)} ج.م)
                      </button>
                    ) : null;
                  })()}
                </div>
              </div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">المورد *</label>
                <Select value={form.supplier_id} onValueChange={v => setForm({ ...form, supplier_id: v })}>
                  <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر المورد" /></SelectTrigger>
                  <SelectContent>{suppliers.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.code} — {s.name}</SelectItem>)}</SelectContent>
                </Select>
                {form.supplier_id && (() => {
                  const sup = suppliers.find(s => s.id.toString() === form.supplier_id);
                  const bal = sup?.current_balance ?? 0;
                  return bal !== 0 ? (
                    <p className={cn('text-xs mt-1 font-semibold', bal > 0 ? 'text-rose-500' : 'text-emerald-600')}>
                      {bal > 0 ? `مستحق للمورد ${fmt(bal)} ج.م` : `رصيد مدين ${fmt(Math.abs(bal))} ج.م`}
                    </p>
                  ) : <p className="text-xs mt-1 text-slate-400">الرصيد: صفر</p>;
                })()}
              </div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">طريقة الدفع</label>
                <Select value={form.payment_method} onValueChange={v => setForm({ ...form, payment_method: v, cash_account_id: '', bank_account_id: '' })}>
                  <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">نقدي</SelectItem>
                    <SelectItem value="bank">بنكي</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.payment_method === 'cash' && (
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الخزينة *</label>
                  <Select value={form.cash_account_id} onValueChange={v => setForm({ ...form, cash_account_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر الخزينة" /></SelectTrigger>
                    <SelectContent>{cashAccts.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
              {form.payment_method === 'bank' && (
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الحساب البنكي *</label>
                  <Select value={form.bank_account_id} onValueChange={v => setForm({ ...form, bank_account_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر البنك" /></SelectTrigger>
                    <SelectContent>{bankAccts.map(b => <SelectItem key={b.id} value={b.id.toString()}>{b.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">ملاحظات</label><Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="bg-white" placeholder="ملاحظات اختيارية" /></div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button variant="destructive" onClick={handleSave} loading={saving}>حفظ السند</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
