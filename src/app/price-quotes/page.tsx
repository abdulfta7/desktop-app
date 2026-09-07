'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import { FileText, Plus, Edit, Trash2, Search, X, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Quote {
  id: number; quote_number: string; quote_date: string; valid_until: string | null;
  customer_id: number; customer_name: string; customer_phone: string;
  warehouse_id: number | null; warehouse_name: string | null;
  subtotal: number; discount: number; tax: number; total: number;
  notes: string | null; status: string;
}

interface Product { id: number; code: string; name: string; sale_price: number; tax_rate: number; }
interface Customer { id: number; code: string; name: string; }
interface Warehouse { id: number; code: string; name: string; }

interface LineItem {
  product_id: string; product_name: string;
  quantity: string; unit_price: string; discount: string; tax_rate: string;
}

const STATUS_MAP: Record<string, { label: string; variant: 'neutral' | 'success' | 'warning' | 'danger' }> = {
  draft: { label: 'مسودة', variant: 'neutral' },
  sent: { label: 'مرسل', variant: 'warning' },
  accepted: { label: 'مقبول', variant: 'success' },
  rejected: { label: 'مرفوض', variant: 'danger' },
  converted: { label: 'محوّل', variant: 'success' },
  expired: { label: 'منتهي', variant: 'danger' },
};

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });
const today = () => new Date().toISOString().split('T')[0];
const inDays = (d: number) => { const dt = new Date(); dt.setDate(dt.getDate() + d); return dt.toISOString().split('T')[0]; };

const emptyLine = (): LineItem => ({ product_id: '', product_name: '', quantity: '1', unit_price: '0', discount: '0', tax_rate: '0' });

export default function PriceQuotesPage() {
  const { success, error: toastError } = useToast();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<Quote | null>(null);
  const [saving, setSaving] = useState(false);

  // form
  const [form, setForm] = useState({
    quote_number: '', quote_date: today(), valid_until: inDays(30),
    customer_id: '', warehouse_id: '', sales_representative: '', notes: '', discount: '0',
  });
  const [items, setItems] = useState<LineItem[]>([emptyLine()]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showItems, setShowItems] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/price-quotes');
      const d = await r.json();
      if (d.success) setQuotes(d.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function loadFormData() {
    const [cr, wr, pr] = await Promise.all([
      fetch('/api/customers').then(r => r.json()),
      fetch('/api/warehouses').then(r => r.json()),
      fetch('/api/products').then(r => r.json()),
    ]);
    if (cr.success) setCustomers(cr.data);
    if (wr.success) setWarehouses(wr.data);
    if (pr.success) setProducts(pr.data);
  }

  async function openAdd() {
    await loadFormData();
    setSelected(null);
    setForm({ quote_number: `QT-${Date.now().toString().slice(-6)}`, quote_date: today(), valid_until: inDays(30), customer_id: '', warehouse_id: '', sales_representative: '', notes: '', discount: '0' });
    setItems([emptyLine()]);
    setShowModal(true);
  }

  async function openEdit(q: Quote) {
    await loadFormData();
    setSelected(q);
    setForm({
      quote_number: q.quote_number, quote_date: q.quote_date, valid_until: q.valid_until || inDays(30),
      customer_id: q.customer_id?.toString() || '', warehouse_id: q.warehouse_id?.toString() || '',
      sales_representative: '', notes: q.notes || '', discount: '0',
    });
    // جلب التفاصيل
    const r = await fetch(`/api/price-quotes/${q.id}`);
    const d = await r.json();
    if (d.success && d.data.items?.length) {
      setItems(d.data.items.map((it: any) => ({
        product_id: it.product_id?.toString() || '',
        product_name: it.product_name || '',
        quantity: it.quantity?.toString() || '1',
        unit_price: it.unit_price?.toString() || '0',
        discount: it.discount?.toString() || '0',
        tax_rate: it.tax_rate?.toString() || '0',
      })));
    } else { setItems([emptyLine()]); }
    setShowModal(true);
  }

  function setItem(idx: number, field: keyof LineItem, value: string) {
    setItems(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      if (field === 'product_id') {
        const p = products.find(x => x.id === parseInt(value));
        if (p) { next[idx].product_name = p.name; next[idx].unit_price = p.sale_price.toString(); next[idx].tax_rate = p.tax_rate.toString(); }
      }
      return next;
    });
  }

  function lineTotal(item: LineItem) {
    const q = parseFloat(item.quantity) || 0;
    const p = parseFloat(item.unit_price) || 0;
    const d = parseFloat(item.discount) || 0;
    const t = parseFloat(item.tax_rate) || 0;
    const net = q * p * (1 - d / 100);
    return net * (1 + t / 100);
  }

  const subtotal = items.reduce((s, it) => {
    const q = parseFloat(it.quantity) || 0;
    const p = parseFloat(it.unit_price) || 0;
    return s + q * p;
  }, 0);
  const discAmt = subtotal * (parseFloat(form.discount) / 100 || 0);
  const taxAmt = items.reduce((s, it) => {
    const q = parseFloat(it.quantity) || 0;
    const p = parseFloat(it.unit_price) || 0;
    const d = parseFloat(it.discount) || 0;
    return s + (q * p * (1 - d / 100)) * (parseFloat(it.tax_rate) / 100 || 0);
  }, 0);
  const total = subtotal - discAmt + taxAmt;

  async function handleSave() {
    if (!form.customer_id) { toastError('خطأ', 'يجب اختيار العميل'); return; }
    const validItems = items.filter(it => it.product_id && parseFloat(it.quantity) > 0);
    if (!validItems.length) { toastError('خطأ', 'يجب إضافة صنف واحد على الأقل'); return; }
    setSaving(true);
    try {
      const url = selected ? `/api/price-quotes/${selected.id}` : '/api/price-quotes';
      const method = selected ? 'PUT' : 'POST';
      const r = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, discount: parseFloat(form.discount) || 0, items: validItems.map(it => ({ product_id: parseInt(it.product_id), quantity: parseFloat(it.quantity), unit_price: parseFloat(it.unit_price), discount: parseFloat(it.discount) || 0, tax_rate: parseFloat(it.tax_rate) || 0 })) }),
      });
      const d = await r.json();
      if (d.success) { setShowModal(false); load(); success(selected ? 'تم التحديث' : 'تم الإنشاء', d.message); }
      else toastError('خطأ', d.error || 'حدث خطأ');
    } finally { setSaving(false); }
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف عرض السعر؟')) return;
    const r = await fetch(`/api/price-quotes/${id}`, { method: 'DELETE' });
    const d = await r.json();
    if (d.success) { load(); success('تم الحذف', ''); }
    else toastError('خطأ', d.error);
  }

  const filtered = quotes.filter(q =>
    q.quote_number.toLowerCase().includes(search.toLowerCase()) ||
    q.customer_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="عروض الأسعار"
          description="إدارة عروض أسعار العملاء"
          icon={<FileText className="w-5 h-5 text-teal-600" />}
          iconBg="bg-teal-100"
          actions={<Button onClick={openAdd}><Plus className="w-4 h-4" /> عرض سعر جديد</Button>}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'إجمالي العروض', value: quotes.length, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'مسودة', value: quotes.filter(q => q.status === 'draft').length, color: 'text-amber-700', bg: 'bg-amber-50' },
            { label: 'مقبول', value: quotes.filter(q => q.status === 'accepted').length, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'منتهي الصلاحية', value: quotes.filter(q => q.status === 'expired').length, color: 'text-rose-700', bg: 'bg-rose-50' },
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
              <input placeholder="بحث برقم العرض أو اسم العميل..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-9 pr-9 pl-4 w-72 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all" />
            </div>
            <span className="text-xs text-slate-400">{filtered.length} عرض</span>
          </div>

          {loading ? <TableSkeleton rows={5} cols={6} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>رقم العرض</th><th>العميل</th><th>التاريخ</th><th>صالح حتى</th><th>الإجمالي</th><th>الحالة</th><th className="text-center">إجراءات</th></tr></thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7}><div className="empty-state py-12"><div className="empty-state-icon"><FileText className="w-6 h-6" /></div><p className="text-sm font-semibold text-slate-600">لا توجد عروض أسعار</p></div></td></tr>
                  ) : filtered.map(q => (
                    <tr key={q.id}>
                      <td><span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{q.quote_number}</span></td>
                      <td><p className="font-semibold text-slate-800">{q.customer_name}</p></td>
                      <td><span className="text-sm text-slate-600">{new Date(q.quote_date).toLocaleDateString('ar-EG')}</span></td>
                      <td>{q.valid_until ? <span className="text-sm text-slate-600">{new Date(q.valid_until).toLocaleDateString('ar-EG')}</span> : <span className="text-slate-300">—</span>}</td>
                      <td><span className="font-bold text-slate-800 numeric">{fmt(q.total)} ج.م</span></td>
                      <td><Badge variant={STATUS_MAP[q.status]?.variant || 'default'} dot>{STATUS_MAP[q.status]?.label || q.status}</Badge></td>
                      <td>
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEdit(q)}><Edit className="w-3.5 h-3.5 text-amber-500" /></Button>
                          <Button variant="ghost-destructive" size="icon-sm" onClick={() => handleDelete(q.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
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
          <div className="modal-panel max-w-4xl">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-teal-600 to-teal-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><FileText className="w-5 h-5" />{selected ? 'تعديل عرض السعر' : 'عرض سعر جديد'}</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-6 bg-slate-50 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* بيانات العرض */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="text-sm font-bold text-slate-700">بيانات العرض</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="space-y-1"><label className="text-xs font-semibold text-slate-600">رقم العرض</label><Input value={form.quote_number} onChange={e => setForm({ ...form, quote_number: e.target.value })} className="bg-white" /></div>
                  <div className="space-y-1"><label className="text-xs font-semibold text-slate-600">تاريخ العرض</label><Input type="date" value={form.quote_date} onChange={e => setForm({ ...form, quote_date: e.target.value })} className="bg-white" /></div>
                  <div className="space-y-1"><label className="text-xs font-semibold text-slate-600">صالح حتى</label><Input type="date" value={form.valid_until} onChange={e => setForm({ ...form, valid_until: e.target.value })} className="bg-white" /></div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">العميل *</label>
                    <select value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15">
                      <option value="">اختر العميل</option>
                      {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">المخزن</label>
                    <select value={form.warehouse_id} onChange={e => setForm({ ...form, warehouse_id: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15">
                      <option value="">اختر المخزن</option>
                      {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1"><label className="text-xs font-semibold text-slate-600">خصم عام %</label><Input type="number" value={form.discount} onChange={e => setForm({ ...form, discount: e.target.value })} className="bg-white" min="0" max="100" /></div>
                </div>
                <div className="space-y-1"><label className="text-xs font-semibold text-slate-600">ملاحظات</label><Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="bg-white" placeholder="ملاحظات اختيارية" /></div>
              </div>

              {/* الأصناف */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <button onClick={() => setShowItems(v => !v)} className="w-full flex items-center justify-between px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
                  <span>الأصناف ({items.length})</span>
                  {showItems ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showItems && (
                  <div className="border-t border-slate-100">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-xs">
                          <tr>
                            <th className="p-2 text-right font-semibold text-slate-600">الصنف</th>
                            <th className="p-2 text-right font-semibold text-slate-600 w-20">الكمية</th>
                            <th className="p-2 text-right font-semibold text-slate-600 w-24">السعر</th>
                            <th className="p-2 text-right font-semibold text-slate-600 w-20">خصم%</th>
                            <th className="p-2 text-right font-semibold text-slate-600 w-20">ضريبة%</th>
                            <th className="p-2 text-right font-semibold text-slate-600 w-28">الإجمالي</th>
                            <th className="p-2 w-8"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item, idx) => (
                            <tr key={idx} className="border-t border-slate-50">
                              <td className="p-2">
                                <select value={item.product_id} onChange={e => setItem(idx, 'product_id', e.target.value)}
                                  className="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-400">
                                  <option value="">اختر صنف</option>
                                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                              </td>
                              <td className="p-2"><Input type="number" value={item.quantity} onChange={e => setItem(idx, 'quantity', e.target.value)} className="h-8 text-xs" min="0.01" step="0.01" /></td>
                              <td className="p-2"><Input type="number" value={item.unit_price} onChange={e => setItem(idx, 'unit_price', e.target.value)} className="h-8 text-xs" min="0" step="0.01" /></td>
                              <td className="p-2"><Input type="number" value={item.discount} onChange={e => setItem(idx, 'discount', e.target.value)} className="h-8 text-xs" min="0" max="100" /></td>
                              <td className="p-2"><Input type="number" value={item.tax_rate} onChange={e => setItem(idx, 'tax_rate', e.target.value)} className="h-8 text-xs" min="0" /></td>
                              <td className="p-2 numeric text-xs font-semibold text-slate-700">{fmt(lineTotal(item))}</td>
                              <td className="p-2">
                                <button onClick={() => setItems(prev => prev.filter((_, i) => i !== idx))} className="text-rose-400 hover:text-rose-600">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="p-3 border-t border-slate-50 flex items-center justify-between">
                      <Button variant="outline" size="sm" onClick={() => setItems(prev => [...prev, emptyLine()])}><Plus className="w-3.5 h-3.5" /> إضافة صنف</Button>
                      <div className="text-sm space-y-0.5 text-left">
                        <div className="flex gap-6 text-xs text-slate-500"><span>المجموع: <strong className="text-slate-700 numeric">{fmt(subtotal)}</strong></span><span>الخصم: <strong className="text-rose-600 numeric">({fmt(discAmt)})</strong></span><span>الضريبة: <strong className="text-slate-700 numeric">{fmt(taxAmt)}</strong></span></div>
                        <div className="text-base font-bold text-slate-800">الإجمالي: <span className="text-teal-600 numeric">{fmt(total)} ج.م</span></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button onClick={handleSave} loading={saving}>{selected ? 'تحديث' : 'حفظ العرض'}</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
