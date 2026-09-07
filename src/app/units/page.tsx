'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import { Ruler, Plus, Edit, Trash2, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Unit {
  id: number;
  code: string;
  name: string;
  symbol: string | null;
  is_active: number;
}

const emptyForm = () => ({ code: '', name: '', symbol: '', is_active: true });

export default function UnitsPage() {
  const { success, error: toastError } = useToast();
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<Unit | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/units');
      const d = await r.json();
      if (d.success) setUnits(d.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = units.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.code.toLowerCase().includes(search.toLowerCase())
  );

  function openAdd() { setSelected(null); setForm(emptyForm()); setShowModal(true); }
  function openEdit(u: Unit) {
    setSelected(u);
    setForm({ code: u.code, name: u.name, symbol: u.symbol || '', is_active: u.is_active === 1 });
    setShowModal(true);
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذه الوحدة؟')) return;
    const r = await fetch(`/api/units/${id}`, { method: 'DELETE' });
    const d = await r.json();
    if (d.success) { load(); success('تم الحذف', 'تم حذف الوحدة بنجاح'); }
    else toastError('خطأ', d.error);
  }

  async function handleSave() {
    if (!form.code.trim() || !form.name.trim()) { toastError('خطأ', 'الكود والاسم مطلوبان'); return; }
    setSaving(true);
    try {
      const url = selected ? `/api/units/${selected.id}` : '/api/units';
      const r = await fetch(url, {
        method: selected ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, is_active: form.is_active ? 1 : 0 }),
      });
      const d = await r.json();
      if (d.success) {
        setShowModal(false); load();
        success(selected ? 'تم التحديث' : 'تم الإضافة', 'تمت العملية بنجاح');
      } else toastError('خطأ', d.error || 'حدث خطأ');
    } finally { setSaving(false); }
  }

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="وحدات القياس"
          description="إدارة وحدات قياس الأصناف"
          icon={<Ruler className="w-5 h-5 text-violet-600" />}
          iconBg="bg-violet-100"
          actions={<Button onClick={openAdd}><Plus className="w-4 h-4" /> وحدة جديدة</Button>}
        />

        {/* stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { label: 'إجمالي الوحدات', value: units.length, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'وحدات نشطة', value: units.filter(u => u.is_active).length, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'غير نشطة', value: units.filter(u => !u.is_active).length, color: 'text-rose-700', bg: 'bg-rose-50' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-2xl font-bold', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-50">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                placeholder="بحث بالاسم أو الكود..."
                value={search} onChange={e => setSearch(e.target.value)}
                className="h-9 pr-9 pl-4 w-64 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all"
              />
            </div>
            <span className="text-xs text-slate-400">{filtered.length} وحدة</span>
          </div>

          {loading ? <TableSkeleton rows={5} cols={4} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>الكود</th><th>الاسم</th><th>الرمز</th><th>الحالة</th><th className="text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={5}>
                      <div className="empty-state py-12">
                        <div className="empty-state-icon"><Ruler className="w-6 h-6" /></div>
                        <p className="text-sm font-semibold text-slate-600">لا توجد وحدات قياس</p>
                        <p className="text-xs text-slate-400 mt-1">أضف وحدة قياس جديدة</p>
                      </div>
                    </td></tr>
                  ) : filtered.map(u => (
                    <tr key={u.id}>
                      <td><span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{u.code}</span></td>
                      <td><p className="font-semibold text-slate-800">{u.name}</p></td>
                      <td>
                        {u.symbol
                          ? <span className="text-sm text-slate-600 font-medium">{u.symbol}</span>
                          : <span className="text-slate-300 text-sm">—</span>
                        }
                      </td>
                      <td>
                        <span className={cn(
                          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold',
                          u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        )}>
                          <span className={cn('w-1.5 h-1.5 rounded-full', u.is_active ? 'bg-emerald-500' : 'bg-slate-400')} />
                          {u.is_active ? 'نشطة' : 'غير نشطة'}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEdit(u)}><Edit className="w-3.5 h-3.5 text-amber-500" /></Button>
                          <Button variant="ghost-destructive" size="icon-sm" onClick={() => handleDelete(u.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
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
          <div className="modal-panel max-w-md">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-violet-600 to-violet-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <Ruler className="w-5 h-5" />
                {selected ? 'تعديل وحدة القياس' : 'إضافة وحدة قياس جديدة'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 bg-slate-50 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">الكود *</label>
                  <Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="bg-white" placeholder="KG" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">الاسم *</label>
                  <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-white" placeholder="كيلوجرام" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">الرمز</label>
                  <Input value={form.symbol} onChange={e => setForm({ ...form, symbol: e.target.value })} className="bg-white" placeholder="كج" />
                </div>
                <div className="flex items-center gap-2 bg-white p-3 rounded-xl border border-slate-200 mt-auto">
                  <input
                    type="checkbox" id="unit-active"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                    className="w-4 h-4 text-violet-600 rounded"
                  />
                  <label htmlFor="unit-active" className="text-sm font-semibold text-slate-700 cursor-pointer">وحدة نشطة</label>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button onClick={handleSave} loading={saving}>{selected ? 'تحديث' : 'إضافة'}</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
