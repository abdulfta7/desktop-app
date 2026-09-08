'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import { Building2, Plus, Edit, Trash2, Search, Phone, Mail, MapPin, X, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Supplier {
  id: number; code: string; name: string; phone: string;
  email: string; address: string; tax_number: string;
  current_balance: number; status: string;
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

const emptyForm = () => ({
  code: '', name: '', phone: '', email: '',
  address: '', tax_number: '', current_balance: '0', status: 'active',
});

export default function SuppliersPage() {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<Supplier | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/suppliers');
      const d = await r.json();
      if (d.success) setSuppliers(d.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = suppliers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.code.toLowerCase().includes(search.toLowerCase()) ||
    s.phone?.includes(search)
  );

  function openAdd() { setSelected(null); setForm(emptyForm()); setShowModal(true); }
  function openEdit(s: Supplier) {
    setSelected(s);
    setForm({
      code: s.code || '', name: s.name || '', phone: s.phone || '',
      email: s.email || '', address: s.address || '', tax_number: s.tax_number || '',
      current_balance: s.current_balance?.toString() || '0', status: s.status || 'active'
    });
    setShowModal(true);
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذا المورد؟')) return;
    const r = await fetch(`/api/suppliers/${id}`, { method: 'DELETE' });
    const d = await r.json();
    if (d.success) { load(); success('تم الحذف', 'تم حذف المورد بنجاح'); }
    else toastError('خطأ', d.error);
  }

  async function handleSave() {
    if (!form.name.trim()) { toastError('خطأ', 'اسم المورد مطلوب'); return; }
    setSaving(true);
    try {
      const url = selected ? `/api/suppliers/${selected.id}` : '/api/suppliers';
      const r = await fetch(url, {
        method: selected ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, current_balance: parseFloat(form.current_balance) || 0 }),
      });
      const d = await r.json();
      if (r.ok || d.success) { setShowModal(false); load(); success(selected ? 'تم التحديث' : 'تم الإضافة', 'تمت العملية بنجاح'); }
      else toastError('خطأ', d.error || 'حدث خطأ');
    } finally { setSaving(false); }
  }

  const totalBalance = suppliers.reduce((s, sup) => s + (sup.current_balance || 0), 0);
  const activeCount = suppliers.filter(s => s.status === 'active').length;

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="إدارة الموردين"
          description="متابعة بيانات الموردين وأرصدتهم"
          icon={<Building2 className="w-5 h-5 text-emerald-600" />}
          iconBg="bg-emerald-100"
          actions={<Button onClick={openAdd}><Plus className="w-4 h-4" /> مورد جديد</Button>}
        />

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'إجمالي الموردين', value: suppliers.length, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'موردون نشطون', value: activeCount, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'غير نشطين', value: suppliers.length - activeCount, color: 'text-rose-700', bg: 'bg-rose-50' },
            { label: 'إجمالي الأرصدة', value: `${fmt(totalBalance)} ج.م`, color: 'text-blue-700', bg: 'bg-blue-50' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-2xl font-bold numeric', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-50">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input placeholder="بحث بالاسم أو الكود أو الهاتف..."
                value={search} onChange={e => setSearch(e.target.value)}
                className="h-9 pr-9 pl-4 w-72 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all"
              />
            </div>
            <span className="text-xs text-slate-400">{filtered.length} مورد</span>
          </div>

          {loading ? <TableSkeleton rows={6} cols={6} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr><th>الكود</th><th>الاسم والعنوان</th><th>وسائل التواصل</th><th>الرصيد الحالي</th><th>الحالة</th><th className="text-center">إجراءات</th></tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={6}><div className="empty-state py-12">
                      <div className="empty-state-icon"><Building2 className="w-6 h-6" /></div>
                      <p className="text-sm font-semibold text-slate-600">لا يوجد موردون</p>
                    </div></td></tr>
                  ) : filtered.map(s => (
                    <tr key={s.id}>
                      <td><span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{s.code}</span></td>
                      <td>
                        <p className="font-bold text-slate-800">{s.name}</p>
                        {s.address && <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3" />{s.address}</p>}
                      </td>
                      <td>
                        <div className="space-y-1">
                          {s.phone && <p className="text-xs flex items-center gap-1.5 text-slate-600"><Phone className="w-3 h-3 text-emerald-500" /><span dir="ltr">{s.phone}</span></p>}
                          {s.email && <p className="text-xs flex items-center gap-1.5 text-slate-400"><Mail className="w-3 h-3" />{s.email}</p>}
                        </div>
                      </td>
                      <td>
                        <span className={cn('font-bold text-base numeric', s.current_balance > 0 ? 'text-emerald-600' : s.current_balance < 0 ? 'text-rose-600' : 'text-slate-400')}>
                          {fmt(s.current_balance)} ج.م
                        </span>
                      </td>
                      <td><Badge variant={s.status === 'active' ? 'success' : 'danger'} dot>{s.status === 'active' ? 'نشط' : 'غير نشط'}</Badge></td>
                      <td>
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => router.push(`/suppliers/${s.id}/statement`)} title="كشف الحساب"><FileText className="w-3.5 h-3.5 text-blue-500" /></Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => openEdit(s)}><Edit className="w-3.5 h-3.5 text-amber-500" /></Button>
                          <Button variant="ghost-destructive" size="icon-sm" onClick={() => handleDelete(s.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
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
          <div className="modal-panel max-w-xl">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-emerald-600 to-emerald-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><Building2 className="w-5 h-5" />{selected ? 'تعديل المورد' : 'إضافة مورد جديد'}</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 bg-slate-50 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الكود</label><Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الاسم *</label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الهاتف</label><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="bg-white" dir="ltr" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">البريد</label><Input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="bg-white" dir="ltr" /></div>
                <div className="space-y-1.5 col-span-2"><label className="text-xs font-semibold text-slate-600">العنوان</label><Input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الرقم الضريبي</label><Input value={form.tax_number} onChange={e => setForm({ ...form, tax_number: e.target.value })} className="bg-white" /></div>
                {!selected && <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الرصيد الافتتاحي</label><Input type="number" value={form.current_balance} onChange={e => setForm({ ...form, current_balance: e.target.value })} className="bg-white" /></div>}
                <div className="flex items-center gap-2 bg-white p-3 rounded-xl border border-slate-200">
                  <input type="checkbox" id="sup-active" checked={form.status === 'active'} onChange={e => setForm({ ...form, status: e.target.checked ? 'active' : 'inactive' })} className="w-4 h-4 text-emerald-600 rounded" />
                  <label htmlFor="sup-active" className="text-sm font-semibold text-slate-700 cursor-pointer">مورد نشط</label>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button variant="success" onClick={handleSave} loading={saving}>{selected ? 'تحديث' : 'إضافة'}</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
