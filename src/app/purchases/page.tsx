'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import { Truck, Plus, Edit, Trash2, Search, FileText, CheckCircle2, Printer, Download, X, Package, Eye, ChevronLeft } from 'lucide-react';
import { printInvoice } from '@/lib/print';
import { exportToCSV, exportToExcel, exportInvoiceToPDF } from '@/lib/export';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface PurchaseInvoice {
  id: number; invoice_number: string; invoice_date: string;
  supplier_name: string; warehouse_name: string;
  total: number; paid_amount: number; remaining_amount: number;
  status: 'draft' | 'posted';
}

interface InvoiceDetail {
  id: number; product_id: number; product_name: string; product_code: string;
  unit_name: string; quantity: number; unit_price: number;
  discount: number; tax_rate: number; tax_amount: number; total: number;
}

interface FullInvoice extends PurchaseInvoice {
  supplier_phone?: string; supplier_address?: string;
  subtotal: number; discount: number; tax: number; notes?: string;
  details: InvoiceDetail[];
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

export default function PurchasesPage() {
  const { success, error: toastError } = useToast();
  const [invoices, setInvoices] = useState<PurchaseInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setFilter] = useState<'all' | 'draft' | 'posted'>('all');
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<PurchaseInvoice | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  // Drawer للتفاصيل
  const [drawer, setDrawer] = useState<FullInvoice | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  const emptyForm = () => ({
    invoice_number: `PO-${Date.now()}`,
    invoice_date: new Date().toISOString().split('T')[0],
    supplier_id: '', warehouse_id: '', notes: '',
    discount: '0',
    paid_amount: '0',
    items: [] as Array<{ product_id: string; quantity: string; unit_price: string; discount: string; tax_rate: string }>,
  });
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/purchase-invoices');
      const d = await r.json();
      if (d.success) setInvoices(d.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); fetchHelpers(); }, [load]);

  async function fetchHelpers() {
    const [s, w, p] = await Promise.all([
      fetch('/api/suppliers').then(r => r.json()),
      fetch('/api/warehouses').then(r => r.json()),
      fetch('/api/products').then(r => r.json()),
    ]);
    if (s.success) setSuppliers(s.data);
    if (w.success) setWarehouses(w.data);
    if (p.success) setProducts(p.data);
  }

  async function openDrawer(inv: PurchaseInvoice) {
    setDrawer({ ...inv, subtotal: 0, discount: 0, tax: 0, details: [] });
    setDrawerLoading(true);
    try {
      const r = await fetch(`/api/purchase-invoices/${inv.id}`);
      const d = await r.json();
      if (d.success) setDrawer(d.data);
    } finally { setDrawerLoading(false); }
  }

  const filtered = invoices.filter(inv => {
    const ms = inv.invoice_number.toLowerCase().includes(search.toLowerCase()) || inv.supplier_name.toLowerCase().includes(search.toLowerCase());
    const mf = statusFilter === 'all' || inv.status === statusFilter;
    return ms && mf;
  });

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذه الفاتورة؟')) return;
    const r = await fetch(`/api/purchase-invoices/${id}`, { method: 'DELETE' });
    const d = await r.json();
    if (d.success) { load(); success('تم الحذف', 'تم حذف الفاتورة'); }
    else toastError('خطأ', d.error);
  }

  async function handlePost(id: number) {
    if (!confirm('هل تريد ترحيل هذه الفاتورة؟\n\nسيتم تحديث المخزون وإنشاء القيد المحاسبي تلقائياً.\nلا يمكن التراجع عن الترحيل.')) return;
    const r = await fetch(`/api/purchase-invoices/${id}/post`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: 1 }),
    });
    const d = await r.json();
    if (d.success) { load(); success('تم الترحيل ✓', 'تم ترحيل الفاتورة وتحديث المخزون والقيود المحاسبية'); }
    else toastError('خطأ في الترحيل', d.error);
  }

  async function handleEdit(inv: PurchaseInvoice) {
    const r = await fetch(`/api/purchase-invoices/${inv.id}`);
    const d = await r.json();
    if (!d.success) { toastError('خطأ', 'تعذّر جلب بيانات الفاتورة'); return; }
    const data = d.data;
    setForm({
      invoice_number: data.invoice_number, invoice_date: data.invoice_date,
      supplier_id: data.supplier_id?.toString() || '', warehouse_id: data.warehouse_id?.toString() || '',
      notes: data.notes || '', discount: data.discount?.toString() || '0',
      paid_amount: data.paid_amount?.toString() || '0',
      items: (data.details || []).map((i: any) => ({
        product_id: i.product_id?.toString() || '', quantity: i.quantity?.toString() || '1',
        unit_price: i.unit_price?.toString() || '0', discount: i.discount?.toString() || '0', tax_rate: i.tax_rate?.toString() || '0',
      })),
    });
    setSelected(inv); setIsEditing(true); setShowModal(true);
  }

  async function handleSave() {
    if (!form.supplier_id) { toastError('خطأ', 'يجب اختيار المورد'); return; }
    if (form.items.length === 0) { toastError('خطأ', 'يجب إضافة صنف واحد على الأقل'); return; }
    setSaving(true);
    const paidAmt = Math.min(Math.max(parseFloat(form.paid_amount) || 0, 0), total);
    try {
      const url = isEditing && selected ? `/api/purchase-invoices/${selected.id}` : '/api/purchase-invoices';
      const r = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          paid_amount: paidAmt,
          items: form.items.map(i => ({
            ...i, quantity: parseFloat(i.quantity) || 0, unit_price: parseFloat(i.unit_price) || 0,
            discount: parseFloat(i.discount) || 0, tax_rate: parseFloat(i.tax_rate) || 0,
          }))
        }),
      });
      const d = await r.json();
      if (d.success) {
        setShowModal(false); load(); success(isEditing ? 'تم التحديث' : 'تم الحفظ', 'تمت العملية بنجاح');
        setForm(emptyForm()); setIsEditing(false); setSelected(null);
      } else toastError('خطأ', d.error || 'حدث خطأ');
    } finally { setSaving(false); }
  }

  const subTotal = form.items.reduce((s, i) => s + (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0), 0);
  const discTotal = form.items.reduce((s, i) => s + (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0) * ((parseFloat(i.discount) || 0) / 100), 0);
  const taxTotal = form.items.reduce((s, i) => {
    const base = (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0) * (1 - (parseFloat(i.discount) || 0) / 100);
    return s + base * ((parseFloat(i.tax_rate) || 0) / 100);
  }, 0);
  const total = subTotal - discTotal + taxTotal;
  const paid = Math.min(Math.max(parseFloat(form.paid_amount) || 0, 0), total);
  const remaining = Math.max(0, total - paid);

  const stats = {
    all: invoices.length,
    posted: invoices.filter(i => i.status === 'posted').length,
    draft: invoices.filter(i => i.status === 'draft').length,
    total: invoices.filter(i => i.status === 'posted').reduce((s, i) => s + i.total, 0),
  };

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="فواتير الشراء"
          description="إدارة وتتبع فواتير المشتريات"
          icon={<Truck className="w-5 h-5 text-blue-600" />}
          iconBg="bg-blue-100"
          actions={
            <Button onClick={() => { setForm(emptyForm()); setIsEditing(false); setSelected(null); setShowModal(true); }}>
              <Plus className="w-4 h-4" /> فاتورة جديدة
            </Button>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'إجمالي الفواتير', value: stats.all, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'مرحّلة', value: stats.posted, color: 'text-blue-700', bg: 'bg-blue-50' },
            { label: 'مسودة', value: stats.draft, color: 'text-amber-700', bg: 'bg-amber-50' },
            { label: 'إجمالي المشتريات', value: `${fmt(stats.total)} ج.م`, color: 'text-indigo-700', bg: 'bg-indigo-50' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-2xl font-bold numeric', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        {/* تنبيه للفواتير المسودة */}
        {stats.draft > 0 && (
          <div className="mx-5 mt-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-3">
            <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700">
              <span className="font-bold">{stats.draft} فاتورة في مرحلة المسودة</span> — لن تؤثر على المخزون أو الحسابات حتى تضغط زر <strong className="font-bold">ترحيل</strong> بجانب كل فاتورة.
            </p>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-50">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input placeholder="بحث بالرقم أو المورد..."
                  value={search} onChange={e => setSearch(e.target.value)}
                  className="h-9 pr-9 pl-4 w-60 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all"
                />
              </div>
              <div className="tab-group">
                {(['all', 'posted', 'draft'] as const).map(s => (
                  <button key={s} onClick={() => setFilter(s)} className={cn('tab-item', statusFilter === s && 'active')}>
                    {s === 'all' ? 'الكل' : s === 'posted' ? 'مرحّلة' : 'مسودة'}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => exportToCSV(invoices, 'purchase_invoices', [])}><Download className="w-3.5 h-3.5" /> CSV</Button>
              <Button variant="outline" size="sm" onClick={() => exportToExcel(invoices, 'purchase_invoices', [])}><Download className="w-3.5 h-3.5" /> Excel</Button>
            </div>
          </div>

          {loading ? <TableSkeleton rows={6} cols={9} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr><th>رقم الفاتورة</th><th>التاريخ</th><th>المورد</th><th>المخزن</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th><th>الحالة</th><th className="text-center">إجراءات</th></tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={9}><div className="empty-state py-12">
                      <div className="empty-state-icon"><Truck className="w-6 h-6" /></div>
                      <p className="text-sm font-semibold text-slate-600">لا توجد فواتير شراء</p>
                    </div></td></tr>
                  ) : filtered.map(inv => (
                    <tr key={inv.id} className="cursor-pointer hover:bg-blue-50/40 transition-colors" onClick={() => openDrawer(inv)}>
                      <td className="font-semibold text-blue-600">{inv.invoice_number}</td>
                      <td className="text-slate-500 text-sm">{new Date(inv.invoice_date).toLocaleDateString('ar-EG')}</td>
                      <td className="font-medium text-slate-800">{inv.supplier_name}</td>
                      <td className="text-slate-500 text-sm">{inv.warehouse_name}</td>
                      <td className="font-bold text-slate-900 numeric">{fmt(inv.total)} ج.م</td>
                      <td className="text-emerald-600 font-semibold numeric">{fmt(inv.paid_amount)} ج.م</td>
                      <td className={cn('font-semibold numeric', inv.remaining_amount > 0 ? 'text-rose-500' : 'text-slate-400')}>{fmt(inv.remaining_amount)} ج.م</td>
                      <td><Badge variant={inv.status === 'posted' ? 'primary' : 'warning'} dot>{inv.status === 'posted' ? 'مرحّلة' : 'مسودة'}</Badge></td>
                      <td onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon-sm" title="عرض التفاصيل" onClick={() => openDrawer(inv)}>
                            <Eye className="w-3.5 h-3.5 text-blue-500" />
                          </Button>
                          {inv.status === 'draft' ? (
                            <>
                              <Button variant="ghost" size="icon-sm" title="تعديل" onClick={() => handleEdit(inv)}><Edit className="w-3.5 h-3.5 text-amber-500" /></Button>
                              <Button
                                variant="ghost" size="sm"
                                title="ترحيل الفاتورة وتحديث المخزون"
                                onClick={() => handlePost(inv.id)}
                                className="text-xs gap-1 text-blue-600 hover:bg-blue-50 border border-blue-200 h-7 px-2"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> ترحيل
                              </Button>
                              <Button variant="ghost-destructive" size="icon-sm" title="حذف" onClick={() => handleDelete(inv.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                            </>
                          ) : (
                            <>
                              <Button variant="ghost" size="icon-sm" title="طباعة" onClick={async () => { const r = await fetch(`/api/purchase-invoices/${inv.id}`); const d = await r.json(); if (d.success) printInvoice(d.data, 'purchase'); }}>
                                <Printer className="w-3.5 h-3.5 text-purple-500" />
                              </Button>
                              <Button variant="ghost" size="icon-sm" title="PDF" onClick={async () => { const r = await fetch(`/api/purchase-invoices/${inv.id}`); const d = await r.json(); if (d.success) exportInvoiceToPDF(d.data, 'purchase', `po_${inv.invoice_number}`); }}>
                                <Download className="w-3.5 h-3.5 text-indigo-500" />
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
              <span>عرض {filtered.length} من {invoices.length} فاتورة</span>
              {filtered.length > 0 && <span className="font-semibold numeric text-slate-600">إجمالي المعروض: {fmt(filtered.reduce((s, i) => s + i.total, 0))} ج.م</span>}
            </div>
          )}
        </div>
      </div>

      {/* ─── Drawer تفاصيل الفاتورة ─── */}
      {drawer && (
        <>
          {/* overlay */}
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setDrawer(null)} />
          {/* panel */}
          <div className="fixed top-0 left-0 h-full w-full max-w-xl bg-white shadow-2xl z-50 flex flex-col animate-slide-in-left">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-l from-blue-700 to-blue-600 text-white shrink-0">
              <div className="flex items-center gap-3">
                <button onClick={() => setDrawer(null)} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <p className="font-bold text-base">{drawer.invoice_number}</p>
                  <p className="text-blue-200 text-xs">{new Date(drawer.invoice_date).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={drawer.status === 'posted' ? 'success' : 'warning'} dot>
                  {drawer.status === 'posted' ? 'مرحّلة' : 'مسودة'}
                </Badge>
              </div>
            </div>

            {/* Action bar */}
            <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-100 bg-slate-50 shrink-0">
              {drawer.status === 'draft' && (
                <>
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setDrawer(null); handleEdit(drawer); }}>
                    <Edit className="w-3.5 h-3.5" /> تعديل
                  </Button>
                  <Button size="sm" className="gap-1.5 text-xs border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100" variant="outline"
                    onClick={() => { setDrawer(null); handlePost(drawer.id); }}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> ترحيل
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1.5 text-rose-600 border-rose-200 hover:bg-rose-50"
                    onClick={() => { setDrawer(null); handleDelete(drawer.id); }}>
                    <Trash2 className="w-3.5 h-3.5" /> حذف
                  </Button>
                </>
              )}
              <Button size="sm" variant="outline" className="gap-1.5 mr-auto"
                onClick={() => printInvoice(drawer, 'purchase')}>
                <Printer className="w-3.5 h-3.5" /> طباعة
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5"
                onClick={() => exportInvoiceToPDF(drawer, 'purchase', `po_${drawer.invoice_number}`)}>
                <Download className="w-3.5 h-3.5" /> PDF
              </Button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {drawerLoading ? (
                <div className="space-y-3 animate-pulse">
                  {[1, 2, 3, 4].map(i => <div key={i} className="h-12 bg-slate-100 rounded-xl" />)}
                </div>
              ) : (
                <>
                  {/* بيانات الفاتورة */}
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'المورد', value: drawer.supplier_name },
                      { label: 'المخزن', value: drawer.warehouse_name },
                      { label: 'الهاتف', value: drawer.supplier_phone || '—' },
                      { label: 'العنوان', value: drawer.supplier_address || '—' },
                    ].map(r => (
                      <div key={r.label} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                        <p className="text-[11px] text-slate-400 font-medium mb-0.5">{r.label}</p>
                        <p className="text-sm font-semibold text-slate-800">{r.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* جدول الأصناف */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-600">الأصناف ({drawer.details?.length || 0})</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-xs">
                          <tr>
                            <th className="p-2.5 text-right font-semibold text-slate-500">الصنف</th>
                            <th className="p-2.5 text-center font-semibold text-slate-500 w-16">الكمية</th>
                            <th className="p-2.5 text-center font-semibold text-slate-500 w-20">السعر</th>
                            <th className="p-2.5 text-center font-semibold text-slate-500 w-24">الإجمالي</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(drawer.details || []).length === 0 ? (
                            <tr><td colSpan={4} className="p-4 text-center text-slate-400 text-xs">لا توجد تفاصيل</td></tr>
                          ) : (drawer.details || []).map((d, i) => (
                            <tr key={i} className="border-t border-slate-50 hover:bg-slate-50/60">
                              <td className="p-2.5">
                                <p className="font-semibold text-slate-800 text-sm">{d.product_name}</p>
                                <p className="text-[11px] text-slate-400 font-mono">{d.product_code}</p>
                              </td>
                              <td className="p-2.5 text-center text-slate-700 font-medium numeric">
                                {d.quantity} <span className="text-xs text-slate-400">{d.unit_name || ''}</span>
                              </td>
                              <td className="p-2.5 text-center text-slate-700 numeric">{fmt(d.unit_price)}</td>
                              <td className="p-2.5 text-center font-bold text-slate-900 numeric">{fmt(d.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* الإجماليات */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="divide-y divide-slate-50">
                      {[
                        { label: 'المجموع الفرعي', value: fmt(drawer.subtotal || 0), cls: '' },
                        { label: 'الخصم', value: fmt(drawer.discount || 0), cls: 'text-rose-600' },
                        { label: 'الضريبة', value: fmt(drawer.tax || 0), cls: 'text-amber-600' },
                      ].map(r => (
                        <div key={r.label} className="flex justify-between px-4 py-2.5 text-sm">
                          <span className="text-slate-500">{r.label}</span>
                          <span className={cn('font-semibold numeric', r.cls || 'text-slate-700')}>{r.value} ج.م</span>
                        </div>
                      ))}
                      <div className="flex justify-between px-4 py-3 bg-slate-50 text-sm font-bold">
                        <span className="text-slate-700">الإجمالي</span>
                        <span className="text-slate-900 numeric text-base">{fmt(drawer.total)} ج.م</span>
                      </div>
                      <div className="flex justify-between px-4 py-2.5 text-sm">
                        <span className="text-emerald-600 font-semibold">المدفوع</span>
                        <span className="text-emerald-700 font-bold numeric">{fmt(drawer.paid_amount || 0)} ج.م</span>
                      </div>
                      <div className={cn('flex justify-between px-4 py-2.5 text-sm font-bold',
                        (drawer.remaining_amount || 0) > 0 ? 'bg-rose-50' : 'bg-emerald-50')}>
                        <span className={(drawer.remaining_amount || 0) > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                          {(drawer.remaining_amount || 0) > 0 ? 'المتبقي' : 'مدفوع بالكامل ✓'}
                        </span>
                        <span className={cn('numeric', (drawer.remaining_amount || 0) > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                          {fmt(drawer.remaining_amount || 0)} ج.م
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ملاحظات */}
                  {drawer.notes && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                      <p className="text-xs font-semibold text-amber-700 mb-1">ملاحظات</p>
                      <p className="text-sm text-amber-800">{drawer.notes}</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-panel max-w-4xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-blue-600 to-blue-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><Truck className="w-5 h-5" />{isEditing ? 'تعديل فاتورة الشراء' : 'فاتورة شراء جديدة'}</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="overflow-y-auto flex-1 p-6 space-y-5 bg-slate-50">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">رقم الفاتورة</label><Input value={form.invoice_number} onChange={e => setForm({ ...form, invoice_number: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">التاريخ</label><Input type="date" value={form.invoice_date} onChange={e => setForm({ ...form, invoice_date: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5 col-span-2"><label className="text-xs font-semibold text-slate-600">المورد *</label>
                  <Select value={form.supplier_id} onValueChange={v => setForm({ ...form, supplier_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200"><SelectValue placeholder="اختر المورد" /></SelectTrigger>
                    <SelectContent>{suppliers.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 col-span-2"><label className="text-xs font-semibold text-slate-600">المخزن *</label>
                  <Select value={form.warehouse_id} onValueChange={v => setForm({ ...form, warehouse_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200"><SelectValue placeholder="اختر المخزن" /></SelectTrigger>
                    <SelectContent>{warehouses.map(w => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 col-span-2"><label className="text-xs font-semibold text-slate-600">ملاحظات</label><Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="bg-white" placeholder="ملاحظات اختيارية" /></div>
              </div>

              {/* Items */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-700">أصناف الفاتورة</p>
                  <Button size="sm" variant="outline" onClick={() => setForm({ ...form, items: [...form.items, { product_id: '', quantity: '1', unit_price: '0', discount: '0', tax_rate: '0' }] })}>
                    <Plus className="w-3.5 h-3.5" /> إضافة صنف
                  </Button>
                </div>
                {form.items.length === 0 ? (
                  <div className="py-10 text-center text-slate-400 text-sm"><Package className="w-8 h-8 mx-auto mb-2 opacity-30" /><p>لم يتم إضافة أصناف بعد</p></div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="data-table text-xs">
                      <thead><tr><th className="w-1/3">الصنف</th><th>الكمية</th><th>السعر</th><th>خصم%</th><th>ضريبة%</th><th>الإجمالي</th><th></th></tr></thead>
                      <tbody>
                        {form.items.map((item, idx) => {
                          const lineTotal = (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0) * (1 - (parseFloat(item.discount) || 0) / 100);
                          return (
                            <tr key={idx}>
                              <td>
                                <Select value={item.product_id} onValueChange={v => { const prod = products.find(p => p.id.toString() === v); const it = [...form.items]; it[idx] = { ...it[idx], product_id: v, unit_price: prod?.purchase_price?.toString() || '0' }; setForm({ ...form, items: it }); }}>
                                  <SelectTrigger className="h-8 text-xs border-slate-200"><SelectValue placeholder="اختر" /></SelectTrigger>
                                  <SelectContent>{products.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.code} - {p.name}</SelectItem>)}</SelectContent>
                                </Select>
                              </td>
                              <td><Input type="number" value={item.quantity} min="0.01" onChange={e => { const it = [...form.items]; it[idx] = { ...it[idx], quantity: e.target.value }; setForm({ ...form, items: it }); }} className="h-8 text-xs w-20" /></td>
                              <td><Input type="number" value={item.unit_price} min="0" onChange={e => { const it = [...form.items]; it[idx] = { ...it[idx], unit_price: e.target.value }; setForm({ ...form, items: it }); }} className="h-8 text-xs w-24" /></td>
                              <td><Input type="number" value={item.discount} min="0" max="100" onChange={e => { const it = [...form.items]; it[idx] = { ...it[idx], discount: e.target.value }; setForm({ ...form, items: it }); }} className="h-8 text-xs w-16" /></td>
                              <td><Input type="number" value={item.tax_rate} min="0" max="100" onChange={e => { const it = [...form.items]; it[idx] = { ...it[idx], tax_rate: e.target.value }; setForm({ ...form, items: it }); }} className="h-8 text-xs w-16" /></td>
                              <td className="font-semibold text-slate-700 numeric">{fmt(lineTotal)}</td>
                              <td><Button variant="ghost-destructive" size="icon-sm" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}><X className="w-3 h-3" /></Button></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* الإجماليات والمدفوع */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="grid grid-cols-2 divide-x divide-x-reverse divide-slate-100">
                  {/* يسار: تفاصيل الحساب */}
                  <div className="p-4 space-y-2.5">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">ملخص الفاتورة</p>
                    {[
                      { label: 'المجموع الفرعي', value: fmt(subTotal) },
                      { label: 'الخصم', value: fmt(discTotal), color: 'text-rose-600' },
                      { label: 'الضريبة', value: fmt(taxTotal), color: 'text-amber-600' },
                    ].map(r => (
                      <div key={r.label} className="flex justify-between text-sm">
                        <span className="text-slate-500">{r.label}</span>
                        <span className={cn('font-semibold numeric', r.color || 'text-slate-700')}>{r.value} ج.م</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm pt-2 border-t border-slate-100">
                      <span className="font-bold text-slate-700">الإجمالي</span>
                      <span className="font-bold text-slate-900 numeric text-base">{fmt(total)} ج.م</span>
                    </div>
                  </div>

                  {/* يمين: المدفوع والمتبقي */}
                  <div className="p-4 space-y-3">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">الدفع</p>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600">المبلغ المدفوع</label>
                      <Input
                        type="number" min="0" max={total} step="0.01"
                        value={form.paid_amount}
                        onChange={e => setForm({ ...form, paid_amount: e.target.value })}
                        className="bg-white text-emerald-700 font-semibold"
                        placeholder="0.00"
                      />
                    </div>
                    <div className={cn(
                      'rounded-xl border p-3 flex items-center justify-between',
                      remaining > 0 ? 'border-rose-200 bg-rose-50' : 'border-emerald-200 bg-emerald-50'
                    )}>
                      <span className={cn('text-sm font-semibold', remaining > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                        {remaining > 0 ? 'المتبقي على المورد' : 'مدفوع بالكامل ✓'}
                      </span>
                      <span className={cn('text-base font-bold numeric', remaining > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                        {fmt(remaining)} ج.م
                      </span>
                    </div>
                    {total > 0 && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, paid_amount: total.toFixed(2) })}
                        className="w-full text-xs text-blue-600 hover:text-blue-800 hover:underline text-center"
                      >
                        دفع الإجمالي كاملاً ({fmt(total)} ج.م)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button onClick={handleSave} loading={saving}>{isEditing ? 'تحديث الفاتورة' : 'حفظ الفاتورة'}</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
