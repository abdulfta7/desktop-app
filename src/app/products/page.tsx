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
import { Package, Plus, Edit, Trash2, Search, Barcode, X, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Product {
  id: number; code: string; name: string; barcode: string;
  category_name: string; unit_name: string; purchase_price: number;
  average_cost: number; sale_price: number; min_stock: number;
  tax_rate: number; status: string;
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

const emptyForm = () => ({
  code: '', name: '', barcode: '', category_name: '', unit_name: '',
  purchase_price: '0', average_cost: '0', sale_price: '0',
  min_stock: '0', tax_rate: '0', status: 'active',
  initial_warehouse_id: '', initial_quantity: '0',
});

export default function ProductsPage() {
  const { success, error: toastError } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/products');
      const d = await r.json();
      if (d.success) setProducts(d.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); fetchWarehouses(); }, [load]);

  async function fetchWarehouses() {
    const r = await fetch('/api/warehouses');
    const d = await r.json();
    if (d.success) setWarehouses(d.data);
  }

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.code.toLowerCase().includes(search.toLowerCase()) ||
    p.barcode?.includes(search)
  );

  function openAdd() { setSelected(null); setForm(emptyForm()); setShowModal(true); }
  function openEdit(p: Product) {
    setSelected(p);
    setForm({
      code: p.code || '', name: p.name || '', barcode: p.barcode || '',
      category_name: p.category_name || '', unit_name: p.unit_name || '',
      purchase_price: p.purchase_price?.toString() || '0', average_cost: p.average_cost?.toString() || '0',
      sale_price: p.sale_price?.toString() || '0', min_stock: p.min_stock?.toString() || '0',
      tax_rate: p.tax_rate?.toString() || '0', status: p.status || 'active',
      initial_warehouse_id: '', initial_quantity: '0'
    });
    setShowModal(true);
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذا الصنف؟')) return;
    const r = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    const d = await r.json();
    if (d.success) { load(); success('تم الحذف', 'تم حذف الصنف بنجاح'); }
    else toastError('خطأ', d.error);
  }

  async function handleSave() {
    if (!form.name.trim()) { toastError('خطأ', 'اسم الصنف مطلوب'); return; }
    setSaving(true);
    try {
      const url = selected ? `/api/products/${selected.id}` : '/api/products';
      const r = await fetch(url, {
        method: selected ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          purchase_price: parseFloat(form.purchase_price) || 0,
          average_cost: parseFloat(form.average_cost) || 0,
          sale_price: parseFloat(form.sale_price) || 0,
          min_stock: parseInt(form.min_stock) || 0,
          tax_rate: parseFloat(form.tax_rate) || 0,
        }),
      });
      const d = await r.json();
      if (r.ok || d.success) { setShowModal(false); load(); success(selected ? 'تم التحديث' : 'تم الإضافة', 'تمت العملية بنجاح'); }
      else toastError('خطأ', d.error || 'حدث خطأ');
    } finally { setSaving(false); }
  }

  const margin = (p: Product) => p.sale_price > 0
    ? (((p.sale_price - p.average_cost) / p.sale_price) * 100).toFixed(1)
    : '0.0';

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="إدارة الأصناف"
          description="إدارة المنتجات والأسعار والمخزون"
          icon={<Package className="w-5 h-5 text-indigo-600" />}
          iconBg="bg-indigo-100"
          actions={
            <div className="flex items-center gap-2">
              {/* View toggle */}
              <div className="tab-group">
                <button className={cn('tab-item', viewMode === 'table' && 'active')} onClick={() => setViewMode('table')}>جدول</button>
                <button className={cn('tab-item', viewMode === 'grid' && 'active')} onClick={() => setViewMode('grid')}>بطاقات</button>
              </div>
              <Button onClick={openAdd}><Plus className="w-4 h-4" /> صنف جديد</Button>
            </div>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'إجمالي الأصناف', value: products.length, bg: 'bg-slate-50', color: 'text-slate-700' },
            { label: 'أصناف نشطة', value: products.filter(p => p.status === 'active').length, bg: 'bg-emerald-50', color: 'text-emerald-700' },
            { label: 'بدون مخزون', value: '-', bg: 'bg-amber-50', color: 'text-amber-700' },
            { label: 'متوسط هامش الربح', value: products.length ? `${(products.reduce((s, p) => s + parseFloat(margin(p)), 0) / products.length).toFixed(1)}%` : '0%', bg: 'bg-blue-50', color: 'text-blue-700' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-2xl font-bold numeric', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-50">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input placeholder="بحث بالاسم أو الكود أو الباركود..."
                value={search} onChange={e => setSearch(e.target.value)}
                className="h-9 pr-9 pl-4 w-72 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all"
              />
            </div>
            <span className="text-xs text-slate-400">{filtered.length} صنف</span>
          </div>

          {loading ? <TableSkeleton rows={6} cols={8} /> : viewMode === 'table' ? (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr><th>الكود</th><th>الاسم</th><th>الباركود</th><th>التصنيف</th><th>سعر الشراء</th><th>متوسط التكلفة</th><th>سعر البيع</th><th>هامش</th><th>الحالة</th><th className="text-center">إجراءات</th></tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={10}><div className="empty-state py-12">
                      <div className="empty-state-icon"><Package className="w-6 h-6" /></div>
                      <p className="text-sm font-semibold text-slate-600">لا توجد أصناف</p>
                    </div></td></tr>
                  ) : filtered.map(p => (
                    <tr key={p.id}>
                      <td><span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{p.code}</span></td>
                      <td className="font-semibold text-slate-800">{p.name}</td>
                      <td>
                        {p.barcode ? <span className="flex items-center gap-1 text-xs text-slate-500"><Barcode className="w-3 h-3 text-indigo-400" />{p.barcode}</span> : <span className="text-slate-300">—</span>}
                      </td>
                      <td>{p.category_name ? <Badge variant="purple">{p.category_name}</Badge> : <span className="text-slate-300">—</span>}</td>
                      <td className="numeric text-slate-600 text-sm">{fmt(p.purchase_price)} ج.م</td>
                      <td className="numeric text-amber-600 font-medium text-sm">{fmt(p.average_cost)} ج.م</td>
                      <td className="numeric text-emerald-600 font-bold text-sm">{fmt(p.sale_price)} ج.م</td>
                      <td>
                        <span className={cn('text-xs font-bold numeric px-2 py-0.5 rounded-lg',
                          parseFloat(margin(p)) > 20 ? 'bg-emerald-50 text-emerald-600' :
                            parseFloat(margin(p)) > 10 ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600')}>
                          {margin(p)}%
                        </span>
                      </td>
                      <td><Badge variant={p.status === 'active' ? 'success' : 'danger'} dot>{p.status === 'active' ? 'نشط' : 'موقوف'}</Badge></td>
                      <td>
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEdit(p)}><Edit className="w-3.5 h-3.5 text-amber-500" /></Button>
                          <Button variant="ghost-destructive" size="icon-sm" onClick={() => handleDelete(p.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            /* Grid view */
            <div className="p-5 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map(p => (
                <div key={p.id} className="group relative bg-slate-50 hover:bg-white border border-slate-100 hover:border-indigo-200 rounded-2xl p-4 transition-all hover:shadow-md">
                  <div className="absolute top-3 left-3 flex gap-1">
                    <button onClick={() => openEdit(p)} className="opacity-0 group-hover:opacity-100 transition-opacity w-7 h-7 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-amber-500 hover:bg-amber-50"><Edit className="w-3.5 h-3.5" /></button>
                    <button onClick={() => handleDelete(p.id)} className="opacity-0 group-hover:opacity-100 transition-opacity w-7 h-7 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-lg">{p.code}</span>
                    <Badge variant={p.status === 'active' ? 'success' : 'danger'} dot>{p.status === 'active' ? 'نشط' : 'موقوف'}</Badge>
                  </div>
                  <p className="font-bold text-slate-800 mb-1 leading-tight">{p.name}</p>
                  {p.category_name && <p className="text-xs text-slate-400 mb-3">{p.category_name} · {p.unit_name}</p>}
                  <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-2 text-xs">
                    <div><p className="text-slate-400">سعر البيع</p><p className="font-bold text-emerald-600 numeric">{fmt(p.sale_price)} ج.م</p></div>
                    <div><p className="text-slate-400">هامش الربح</p><p className="font-bold text-blue-600">{margin(p)}%</p></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-panel max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-indigo-600 to-indigo-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><Package className="w-5 h-5" />{selected ? 'تعديل الصنف' : 'إضافة صنف جديد'}</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="overflow-y-auto flex-1 p-6 bg-slate-50 space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الكود</label><Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5 col-span-2"><label className="text-xs font-semibold text-slate-600">الاسم *</label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الباركود</label><Input value={form.barcode} onChange={e => setForm({ ...form, barcode: e.target.value })} className="bg-white" dir="ltr" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">التصنيف</label><Input value={form.category_name} onChange={e => setForm({ ...form, category_name: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الوحدة</label><Input value={form.unit_name} onChange={e => setForm({ ...form, unit_name: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">سعر الشراء</label><Input type="number" value={form.purchase_price} onChange={e => setForm({ ...form, purchase_price: e.target.value })} className="bg-white" /></div>
                {!selected && <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">متوسط التكلفة</label><Input type="number" value={form.average_cost} onChange={e => setForm({ ...form, average_cost: e.target.value })} className="bg-white" /></div>}
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">سعر البيع</label><Input type="number" value={form.sale_price} onChange={e => setForm({ ...form, sale_price: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الحد الأدنى للمخزون</label><Input type="number" value={form.min_stock} onChange={e => setForm({ ...form, min_stock: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الضريبة %</label><Input type="number" value={form.tax_rate} onChange={e => setForm({ ...form, tax_rate: e.target.value })} className="bg-white" /></div>
                <div className="flex items-center gap-2 bg-white p-3 rounded-xl border border-slate-200">
                  <input type="checkbox" id="prod-active" checked={form.status === 'active'} onChange={e => setForm({ ...form, status: e.target.checked ? 'active' : 'inactive' })} className="w-4 h-4 text-indigo-600 rounded" />
                  <label htmlFor="prod-active" className="text-sm font-semibold text-slate-700 cursor-pointer">صنف نشط</label>
                </div>
                {!selected && (
                  <>
                    <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">المخزن الافتتاحي</label>
                      <Select value={form.initial_warehouse_id} onValueChange={v => setForm({ ...form, initial_warehouse_id: v })}>
                        <SelectTrigger className="h-9 bg-white rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر المخزن" /></SelectTrigger>
                        <SelectContent>{warehouses.map(w => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الكمية الافتتاحية</label><Input type="number" value={form.initial_quantity} onChange={e => setForm({ ...form, initial_quantity: e.target.value })} className="bg-white" min="0" /></div>
                  </>
                )}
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
