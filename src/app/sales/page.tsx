'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import {
  TrendingUp, Plus, Edit, Trash2, Search, FileText,
  CheckCircle2, Printer, Download, X, AlertCircle, Package,
  Eye, ChevronLeft
} from 'lucide-react';
import { printInvoice } from '@/lib/print';
import { exportToCSV, exportToExcel, exportInvoiceToPDF } from '@/lib/export';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface SalesInvoice {
  id: number;
  invoice_number: string;
  invoice_date: string;
  customer_name: string;
  warehouse_name: string;
  total: number;
  paid_amount: number;
  remaining_amount: number;
  status: 'draft' | 'posted';
}

interface SalesDetail {
  id: number; product_id: number; product_name: string; product_code: string;
  unit_name: string; quantity: number; unit_price: number;
  discount: number; tax_rate: number; tax_amount: number; total: number;
}

interface FullSalesInvoice extends SalesInvoice {
  customer_phone?: string; customer_address?: string;
  subtotal: number; discount: number; tax: number; notes?: string;
  details: SalesDetail[];
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

export default function SalesPage() {
  const { success, error: toastError } = useToast();
  const [invoices, setInvoices] = useState<SalesInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'posted'>('all');
  const [showModal, setShowModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<SalesInvoice | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  // Drawer
  const [drawer, setDrawer] = useState<FullSalesInvoice | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const [customers, setCustomers] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [stockBalances, setStockBalances] = useState<Record<string, number>>({});

  const emptyForm = () => ({
    invoice_number: `INV-${Date.now()}`,
    invoice_date: new Date().toISOString().split('T')[0],
    customer_id: '', warehouse_id: '', notes: '',
    payment_method: 'cash', paid_amount: '', discount: '0', tax_rate: '0',
    items: [] as Array<{ product_id: string; quantity: string; unit_price: string; discount: string; tax_rate: string }>,
  });
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/sales-invoices');
      const d = await res.json();
      if (d.success) setInvoices(d.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); fetchHelpers(); }, [load]);

  useEffect(() => {
    if (form.warehouse_id) fetchStock(form.warehouse_id);
    else setStockBalances({});
  }, [form.warehouse_id]);

  async function fetchHelpers() {
    const [c, w, p] = await Promise.all([
      fetch('/api/customers').then(r => r.json()),
      fetch('/api/warehouses').then(r => r.json()),
      fetch('/api/products').then(r => r.json()),
    ]);
    if (c.success) setCustomers(c.data);
    if (w.success) setWarehouses(w.data);
    if (p.success) setProducts(p.data);
  }

  async function openDrawer(inv: SalesInvoice) {
    setDrawer({ ...inv, subtotal: 0, discount: 0, tax: 0, details: [] });
    setDrawerLoading(true);
    try {
      const r = await fetch(`/api/sales-invoices/${inv.id}`);
      const d = await r.json();
      if (d.success) setDrawer(d.data);
    } finally { setDrawerLoading(false); }
  }

  async function fetchStock(wid: string) {
    try {
      const res = await fetch(`/api/inventory/check?warehouseId=${wid}&multiple=1`);
      const d = await res.json();
      if (d.success) {
        const b: Record<string, number> = {};
        d.data?.forEach((i: any) => { b[i.product_id.toString()] = i.quantity; });
        setStockBalances(b);
      }
    } catch { /* ignore */ }
  }

  const filtered = invoices.filter(inv => {
    const matchSearch = inv.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
      inv.customer_name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || inv.status === statusFilter;
    return matchSearch && matchStatus;
  });

  async function handleDelete(id: number) {
    if (!confirm('هل أنت متأكد من حذف هذه الفاتورة؟')) return;
    const res = await fetch(`/api/sales-invoices/${id}`, { method: 'DELETE' });
    const d = await res.json();
    if (d.success) { load(); success('تم الحذف', 'تم حذف الفاتورة بنجاح'); }
    else toastError('خطأ', d.error || 'حدث خطأ في الحذف');
  }

  async function handlePost(id: number) {
    if (!confirm('هل تريد ترحيل هذه الفاتورة؟')) return;
    const res = await fetch(`/api/sales-invoices/${id}/post`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 1 }),
    });
    const d = await res.json();
    if (d.success) { load(); success('تم الترحيل', 'تم ترحيل الفاتورة وتحديث المخزون'); }
    else toastError('خطأ في الترحيل', d.error);
  }

  async function handleEdit(inv: SalesInvoice) {
    const res = await fetch(`/api/sales-invoices/${inv.id}`);
    const d = await res.json();
    if (!d.success) { toastError('خطأ', 'تعذّر جلب بيانات الفاتورة'); return; }
    const data = d.data;
    setForm({
      invoice_number: data.invoice_number,
      invoice_date: data.invoice_date,
      customer_id: data.customer_id?.toString() || '',
      warehouse_id: data.warehouse_id?.toString() || '',
      notes: data.notes || '',
      payment_method: data.payment_method || 'cash',
      paid_amount: data.paid_amount?.toString() || '',
      discount: data.discount?.toString() || '0',
      tax_rate: data.tax?.toString() || '0',
      items: (data.details || []).map((i: any) => ({
        product_id: i.product_id?.toString() || '',
        quantity: i.quantity?.toString() || '1',
        unit_price: i.unit_price?.toString() || '0',
        discount: i.discount?.toString() || '0',
        tax_rate: i.tax_rate?.toString() || '0',
      })),
    });
    setSelectedInvoice(inv); setIsEditing(true); setShowModal(true);
  }

  async function handleSave() {
    for (const item of form.items) {
      if (!item.product_id) continue;
      const avail = stockBalances[item.product_id] || 0;
      const qty = parseFloat(item.quantity) || 0;
      if (qty > avail) {
        const prod = products.find(p => p.id.toString() === item.product_id);
        toastError('خطأ في الكمية', `الكمية المطلوبة من "${prod?.name}" (${qty}) أكبر من المتاح (${avail})`);
        return;
      }
    }
    setSaving(true);
    const subTotal = form.items.reduce((s, i) => s + (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0), 0);
    const disc = form.items.reduce((s, i) => s + (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0) * ((parseFloat(i.discount) || 0) / 100), 0);
    const tax = form.items.reduce((s, i) => {
      const base = (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0) * (1 - (parseFloat(i.discount) || 0) / 100);
      return s + base * ((parseFloat(i.tax_rate) || 0) / 100);
    }, 0);
    const total = subTotal - disc + tax;
    const paid = Math.min(Math.max(parseFloat(form.paid_amount) || 0, 0), total);

    try {
      const url = isEditing && selectedInvoice ? `/api/sales-invoices/${selectedInvoice.id}` : '/api/sales-invoices';
      const res = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form, paid_amount: paid,
          items: form.items.map(i => ({
            ...i,
            quantity: parseFloat(i.quantity) || 0,
            unit_price: parseFloat(i.unit_price) || 0,
            discount: parseFloat(i.discount) || 0,
            tax_rate: parseFloat(i.tax_rate) || 0,
          })),
        }),
      });
      const d = await res.json();
      if (d.success) {
        setShowModal(false); load();
        success(isEditing ? 'تم التحديث' : 'تم الحفظ', 'تمت العملية بنجاح');
        setForm(emptyForm()); setIsEditing(false); setSelectedInvoice(null);
      } else toastError('خطأ', d.error || 'حدث خطأ في الحفظ');
    } finally { setSaving(false); }
  }

  /* computed */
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
          title="فواتير البيع"
          description="إدارة وتتبع جميع فواتير المبيعات"
          icon={<TrendingUp className="w-5 h-5 text-emerald-600" />}
          iconBg="bg-emerald-100"
          actions={
            <Button onClick={() => { setForm(emptyForm()); setIsEditing(false); setSelectedInvoice(null); setShowModal(true); }}>
              <Plus className="w-4 h-4" /> فاتورة جديدة
            </Button>
          }
        />

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'إجمالي الفواتير', value: stats.all, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'مرحّلة', value: stats.posted, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'مسودة', value: stats.draft, color: 'text-amber-700', bg: 'bg-amber-50' },
            { label: 'إجمالي المبيعات', value: `${fmt(stats.total)} ج.م`, color: 'text-blue-700', bg: 'bg-blue-50' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-2xl font-bold numeric', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Table card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {/* toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-50">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  placeholder="بحث بالرقم أو العميل..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="h-9 pr-9 pl-4 w-60 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all"
                />
              </div>
              {/* status filter */}
              <div className="tab-group">
                {(['all', 'posted', 'draft'] as const).map(s => (
                  <button key={s} onClick={() => setStatusFilter(s)} className={cn('tab-item', statusFilter === s && 'active')}>
                    {s === 'all' ? 'الكل' : s === 'posted' ? 'مرحّلة' : 'مسودة'}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => exportToCSV(invoices, 'sales_invoices', [])}>
                <Download className="w-3.5 h-3.5" /> CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => exportToExcel(invoices, 'sales_invoices', [])}>
                <Download className="w-3.5 h-3.5" /> Excel
              </Button>
            </div>
          </div>

          {loading ? <TableSkeleton rows={6} cols={9} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>رقم الفاتورة</th>
                    <th>التاريخ</th>
                    <th>العميل</th>
                    <th>المخزن</th>
                    <th>الإجمالي</th>
                    <th>المدفوع</th>
                    <th>المتبقي</th>
                    <th>الحالة</th>
                    <th className="text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={9}>
                        <div className="empty-state py-12">
                          <div className="empty-state-icon"><Package className="w-6 h-6" /></div>
                          <p className="text-sm font-semibold text-slate-600">لا توجد فواتير</p>
                          <p className="text-xs text-slate-400">ابدأ بإضافة فاتورة بيع جديدة</p>
                        </div>
                      </td>
                    </tr>
                  ) : filtered.map(inv => (
                    <tr key={inv.id} className="cursor-pointer hover:bg-emerald-50/40 transition-colors" onClick={() => openDrawer(inv)}>
                      <td className="font-semibold text-blue-600">{inv.invoice_number}</td>
                      <td className="text-slate-500 text-sm">{new Date(inv.invoice_date).toLocaleDateString('ar-EG')}</td>
                      <td className="font-medium text-slate-800">{inv.customer_name}</td>
                      <td className="text-slate-500 text-sm">{inv.warehouse_name}</td>
                      <td className="font-bold text-slate-900 numeric">{fmt(inv.total)} ج.م</td>
                      <td className="text-emerald-600 font-semibold numeric">{fmt(inv.paid_amount)} ج.م</td>
                      <td className={cn('font-semibold numeric', inv.remaining_amount > 0 ? 'text-rose-500' : 'text-slate-400')}>
                        {fmt(inv.remaining_amount)} ج.م
                      </td>
                      <td>
                        <Badge variant={inv.status === 'posted' ? 'success' : 'warning'} dot>
                          {inv.status === 'posted' ? 'مرحّلة' : 'مسودة'}
                        </Badge>
                      </td>
                      <td onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon-sm" title="عرض التفاصيل" onClick={() => openDrawer(inv)}>
                            <Eye className="w-3.5 h-3.5 text-blue-500" />
                          </Button>
                          {inv.status === 'draft' ? (
                            <>
                              <Button variant="ghost" size="icon-sm" title="تعديل" onClick={() => handleEdit(inv)}>
                                <Edit className="w-3.5 h-3.5 text-amber-500" />
                              </Button>
                              <Button variant="ghost" size="icon-sm" title="ترحيل" onClick={() => handlePost(inv.id)}>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                              </Button>
                              <Button variant="ghost-destructive" size="icon-sm" title="حذف" onClick={() => handleDelete(inv.id)}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button variant="ghost" size="icon-sm" title="طباعة" onClick={async () => {
                                const r = await fetch(`/api/sales-invoices/${inv.id}`);
                                const d = await r.json();
                                if (d.success) printInvoice(d.data, 'sales');
                              }}>
                                <Printer className="w-3.5 h-3.5 text-purple-500" />
                              </Button>
                              <Button variant="ghost" size="icon-sm" title="PDF" onClick={async () => {
                                const r = await fetch(`/api/sales-invoices/${inv.id}`);
                                const d = await r.json();
                                if (d.success) exportInvoiceToPDF(d.data, 'sales', `inv_${inv.invoice_number}`);
                              }}>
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
              {filtered.length > 0 && (
                <span className="font-semibold numeric text-slate-600">
                  إجمالي المعروض: {fmt(filtered.reduce((s, i) => s + i.total, 0))} ج.م
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ─── Drawer تفاصيل فاتورة البيع ─── */}
      {drawer && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setDrawer(null)} />
          <div className="fixed top-0 left-0 h-full w-full max-w-xl bg-white shadow-2xl z-50 flex flex-col animate-slide-in-left">
            <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-l from-emerald-700 to-emerald-600 text-white shrink-0">
              <div className="flex items-center gap-3">
                <button onClick={() => setDrawer(null)} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <p className="font-bold text-base">{drawer.invoice_number}</p>
                  <p className="text-emerald-200 text-xs">{new Date(drawer.invoice_date).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
              </div>
              <Badge variant={drawer.status === 'posted' ? 'success' : 'warning'} dot>
                {drawer.status === 'posted' ? 'مرحّلة' : 'مسودة'}
              </Badge>
            </div>

            <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-100 bg-slate-50 shrink-0">
              {drawer.status === 'draft' && (
                <>
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setDrawer(null); handleEdit(drawer); }}>
                    <Edit className="w-3.5 h-3.5" /> تعديل
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                    onClick={() => { setDrawer(null); handlePost(drawer.id); }}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> ترحيل
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1.5 text-rose-600 border-rose-200 hover:bg-rose-50"
                    onClick={() => { setDrawer(null); handleDelete(drawer.id); }}>
                    <Trash2 className="w-3.5 h-3.5" /> حذف
                  </Button>
                </>
              )}
              <Button size="sm" variant="outline" className="gap-1.5 mr-auto" onClick={() => printInvoice(drawer, 'sales')}>
                <Printer className="w-3.5 h-3.5" /> طباعة
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5"
                onClick={() => exportInvoiceToPDF(drawer, 'sales', `inv_${drawer.invoice_number}`)}>
                <Download className="w-3.5 h-3.5" /> PDF
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {drawerLoading ? (
                <div className="space-y-3 animate-pulse">
                  {[1, 2, 3, 4].map(i => <div key={i} className="h-12 bg-slate-100 rounded-xl" />)}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'العميل', value: drawer.customer_name },
                      { label: 'المخزن', value: drawer.warehouse_name },
                      { label: 'الهاتف', value: drawer.customer_phone || '—' },
                      { label: 'العنوان', value: drawer.customer_address || '—' },
                    ].map(r => (
                      <div key={r.label} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                        <p className="text-[11px] text-slate-400 font-medium mb-0.5">{r.label}</p>
                        <p className="text-sm font-semibold text-slate-800">{r.value}</p>
                      </div>
                    ))}
                  </div>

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

      {/* ─── Modal ─── */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-panel max-w-4xl max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-emerald-600 to-emerald-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                {isEditing ? 'تعديل فاتورة البيع' : 'فاتورة بيع جديدة'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto flex-1 p-6 space-y-5 bg-slate-50">
              {/* Basic fields */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">رقم الفاتورة</label>
                  <Input value={form.invoice_number} onChange={e => setForm({ ...form, invoice_number: e.target.value })} className="bg-white" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">التاريخ</label>
                  <Input type="date" value={form.invoice_date} onChange={e => setForm({ ...form, invoice_date: e.target.value })} className="bg-white" />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <label className="text-xs font-semibold text-slate-600">العميل</label>
                  <Select value={form.customer_id} onValueChange={v => setForm({ ...form, customer_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200"><SelectValue placeholder="اختر العميل" /></SelectTrigger>
                    <SelectContent>{customers.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 col-span-2">
                  <label className="text-xs font-semibold text-slate-600">المخزن</label>
                  <Select value={form.warehouse_id} onValueChange={v => setForm({ ...form, warehouse_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200"><SelectValue placeholder="اختر المخزن" /></SelectTrigger>
                    <SelectContent>{warehouses.map(w => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 col-span-2">
                  <label className="text-xs font-semibold text-slate-600">ملاحظات</label>
                  <Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="ملاحظات اختيارية" className="bg-white" />
                </div>
              </div>

              {/* Items */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-700">الأصناف</p>
                  <Button size="sm" variant="outline" onClick={() => setForm({ ...form, items: [...form.items, { product_id: '', quantity: '1', unit_price: '0', discount: '0', tax_rate: '0' }] })}>
                    <Plus className="w-3.5 h-3.5" /> إضافة صنف
                  </Button>
                </div>
                {form.items.length === 0 ? (
                  <div className="py-10 text-center text-slate-400 text-sm">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p>لم يتم إضافة أصناف بعد</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="data-table text-xs">
                      <thead>
                        <tr><th className="w-1/3">الصنف</th><th>الكمية</th><th>السعر</th><th>خصم%</th><th>ضريبة%</th><th>الإجمالي</th><th></th></tr>
                      </thead>
                      <tbody>
                        {form.items.map((item, idx) => {
                          const lineTotal = (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0) * (1 - (parseFloat(item.discount) || 0) / 100);
                          const overStock = item.product_id && (parseFloat(item.quantity) || 0) > (stockBalances[item.product_id] || 0);
                          return (
                            <tr key={idx} className={overStock ? 'bg-rose-50' : ''}>
                              <td>
                                <Select value={item.product_id} onValueChange={v => {
                                  const prod = products.find(p => p.id.toString() === v);
                                  const items = [...form.items];
                                  items[idx] = { ...items[idx], product_id: v, unit_price: prod?.sale_price?.toString() || '0' };
                                  setForm({ ...form, items });
                                }}>
                                  <SelectTrigger className="h-8 text-xs border-slate-200"><SelectValue placeholder="اختر" /></SelectTrigger>
                                  <SelectContent>{products.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.code} - {p.name}</SelectItem>)}</SelectContent>
                                </Select>
                                {item.product_id && (
                                  <p className={cn('text-[10px] mt-0.5', overStock ? 'text-rose-500 font-bold' : 'text-slate-400')}>
                                    متاح: {stockBalances[item.product_id] || 0}
                                  </p>
                                )}
                              </td>
                              <td>
                                <Input type="number" value={item.quantity} min="0.01"
                                  onChange={e => { const it = [...form.items]; it[idx] = { ...it[idx], quantity: e.target.value }; setForm({ ...form, items: it }); }}
                                  className={cn('h-8 text-xs w-20', overStock && 'border-rose-400')} />
                              </td>
                              <td><Input type="number" value={item.unit_price} min="0"
                                onChange={e => { const it = [...form.items]; it[idx] = { ...it[idx], unit_price: e.target.value }; setForm({ ...form, items: it }); }}
                                className="h-8 text-xs w-24" /></td>
                              <td><Input type="number" value={item.discount} min="0" max="100"
                                onChange={e => { const it = [...form.items]; it[idx] = { ...it[idx], discount: e.target.value }; setForm({ ...form, items: it }); }}
                                className="h-8 text-xs w-16" /></td>
                              <td><Input type="number" value={item.tax_rate} min="0" max="100"
                                onChange={e => { const it = [...form.items]; it[idx] = { ...it[idx], tax_rate: e.target.value }; setForm({ ...form, items: it }); }}
                                className="h-8 text-xs w-16" /></td>
                              <td className="font-semibold text-slate-700 numeric">{fmt(lineTotal)}</td>
                              <td>
                                <Button variant="ghost-destructive" size="icon-sm"
                                  onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>
                                  <X className="w-3 h-3" />
                                </Button>
                              </td>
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
                        {remaining > 0 ? 'المتبقي على العميل' : 'مدفوع بالكامل ✓'}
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

            {/* Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button variant="success" onClick={handleSave} loading={saving}>
                {isEditing ? 'تحديث الفاتورة' : 'حفظ الفاتورة'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
