'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layout } from '@/components/layout/layout';
import { Truck, Plus, Edit, Trash, Search, FileText, Check, Printer, Download } from 'lucide-react';
import { printInvoice } from '@/lib/print';
import { exportToCSV, exportToExcel, exportInvoiceToPDF } from '@/lib/export';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface PurchaseInvoice {
  id: number;
  invoice_number: string;
  invoice_date: string;
  supplier_name: string;
  warehouse_name: string;
  total: number;
  paid_amount: number;
  remaining_amount: number;
  status: string;
}

export default function PurchasesPage() {
  const [invoices, setInvoices] = useState<PurchaseInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<PurchaseInvoice | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // البيانات المساعدة
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  // نموذج الفاتورة الجديدة
  const [newInvoice, setNewInvoice] = useState({
    invoice_number: `PO-${Date.now()}`,
    invoice_date: new Date().toISOString().split('T')[0],
    supplier_id: '',
    warehouse_id: '',
    notes: '',
    discount: '0',
    tax_rate: '0',
    items: [] as Array<{ product_id: string; quantity: string; unit_price: string; discount: string; tax_rate: string }>
  });

  useEffect(() => {
    loadInvoices();
    fetchHelpers();
  }, []);

  const fetchHelpers = async () => {
    try {
      const [supRes, wareRes, prodRes] = await Promise.all([
        fetch('/api/suppliers'),
        fetch('/api/warehouses'),
        fetch('/api/products')
      ]);
      const supData = await supRes.json();
      const wareData = await wareRes.json();
      const prodData = await prodRes.json();
      if (supData.success) setSuppliers(supData.data);
      if (wareData.success) setWarehouses(wareData.data);
      if (prodData.success) setProducts(prodData.data);
    } catch (error) {
      console.error('Error fetching helpers:', error);
    }
  };

  const loadInvoices = async () => {
    try {
      const response = await fetch('/api/purchase-invoices');
      const result = await response.json();
      
      if (result.success) {
        setInvoices(result.data);
      }
    } catch (error) {
      console.error('خطأ في جلب فواتير الشراء:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredInvoices = invoices.filter(invoice =>
    invoice.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    invoice.supplier_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (invoiceId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذه الفاتورة؟')) return;

    try {
      const response = await fetch(`/api/purchase-invoices/${invoiceId}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        loadInvoices();
      } else {
        alert(result.error || 'حدث خطأ في الحذف');
      }
    } catch (error) {
      alert('حدث خطأ في الاتصال');
    }
  };

  const handlePrint = async (invoice: PurchaseInvoice) => {
    try {
      const response = await fetch(`/api/purchase-invoices/${invoice.id}`);
      const data = await response.json();
      
      if (data.success) {
        printInvoice(data.data, 'purchase');
      }
    } catch (error) {
      console.error('خطأ في جلب بيانات الفاتورة للطباعة:', error);
    }
  };

  const handleExportCSV = async () => {
    try {
      const response = await fetch('/api/purchase-invoices');
      const data = await response.json();
      
      if (data.success) {
        const headers = ['invoice_number', 'invoice_date', 'supplier_name', 'warehouse_name', 'total', 'paid_amount', 'remaining_amount', 'status'];
        const exportData = data.data.map((invoice: any) => ({
          invoice_number: invoice.invoice_number,
          invoice_date: invoice.invoice_date,
          supplier_name: invoice.supplier_name,
          warehouse_name: invoice.warehouse_name,
          total: invoice.total,
          paid_amount: invoice.paid_amount,
          remaining_amount: invoice.remaining_amount,
          status: invoice.status === 'posted' ? 'مرحلة' : 'مسودة'
        }));
        
        exportToCSV(exportData, 'purchase_invoices', headers);
      }
    } catch (error) {
      console.error('خطأ في تصدير البيانات:', error);
    }
  };

  const handleExportExcel = async () => {
    try {
      const response = await fetch('/api/purchase-invoices');
      const data = await response.json();
      
      if (data.success) {
        const headers = ['رقم الفاتورة', 'التاريخ', 'المورد', 'المخزن', 'الإجمالي', 'المدفوع', 'المتبقي', 'الحالة'];
        const exportData = data.data.map((invoice: any) => ({
          'رقم الفاتورة': invoice.invoice_number,
          'التاريخ': invoice.invoice_date,
          'المورد': invoice.supplier_name,
          'المخزن': invoice.warehouse_name,
          'الإجمالي': invoice.total,
          'المدفوع': invoice.paid_amount,
          'المتبقي': invoice.remaining_amount,
          'الحالة': invoice.status === 'posted' ? 'مرحلة' : 'مسودة'
        }));
        
        exportToExcel(exportData, 'purchase_invoices', headers);
      }
    } catch (error) {
      console.error('خطأ في تصدير البيانات:', error);
    }
  };

  const handleExportPDF = async (invoice: PurchaseInvoice) => {
    try {
      const response = await fetch(`/api/purchase-invoices/${invoice.id}`);
      const data = await response.json();
      
      if (data.success) {
        exportInvoiceToPDF(data.data, 'purchase', `purchase_invoice_${invoice.invoice_number}`);
      }
    } catch (error) {
      console.error('خطأ في تصدير الفاتورة:', error);
    }
  };

  const handlePost = async (invoiceId: number) => {
    if (!confirm('هل أنت متأكد من ترحيل هذه الفاتورة؟')) return;

    try {
      const response = await fetch(`/api/purchase-invoices/${invoiceId}/post`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: 1 }),
      });

      const result = await response.json();

      if (result.success) {
        loadInvoices();
        alert('تم ترحيل الفاتورة بنجاح');
      } else {
        alert(result.error || 'حدث خطأ في الترحيل');
      }
    } catch (error) {
      alert('حدث خطأ في الاتصال');
    }
  };

  const handleEditInvoice = async (invoice: PurchaseInvoice) => {
    try {
      const response = await fetch(`/api/purchase-invoices/${invoice.id}`);
      const result = await response.json();
      
      if (result.success) {
        const invoiceData = result.data;
        
        setNewInvoice({
          invoice_number: invoiceData.invoice_number,
          invoice_date: invoiceData.invoice_date,
          supplier_id: invoiceData.supplier_id?.toString() || '',
          warehouse_id: invoiceData.warehouse_id?.toString() || '',
          notes: invoiceData.notes || '',
          discount: invoiceData.discount?.toString() || '0',
          tax_rate: invoiceData.tax?.toString() || '0',
          items: invoiceData.details ? invoiceData.details.map((item: any) => ({
            product_id: item.product_id?.toString() || '',
            quantity: item.quantity?.toString() || '1',
            unit_price: item.unit_price?.toString() || '0',
            discount: item.discount?.toString() || '0',
            tax_rate: item.tax_rate?.toString() || '0'
          })) : []
        });
        
        setSelectedInvoice(invoice);
        setIsEditing(true);
        setShowAddModal(true);
      } else {
        alert(result.error || 'حدث خطأ في جلب بيانات الفاتورة');
      }
    } catch (error) {
      console.error('خطأ في جلب بيانات الفاتورة:', error);
      alert('حدث خطأ في الاتصال');
    }
  };

  const handleAddItem = () => {
    setNewInvoice({
      ...newInvoice,
      items: [...newInvoice.items, { product_id: '', quantity: '1', unit_price: '0', discount: '0', tax_rate: '0' }]
    });
  };

  const handleItemChange = (index: number, field: string, value: string) => {
    const updatedItems = [...newInvoice.items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setNewInvoice({ ...newInvoice, items: updatedItems });
  };

  const handleRemoveItem = (index: number) => {
    const updatedItems = newInvoice.items.filter((_, i) => i !== index);
    setNewInvoice({ ...newInvoice, items: updatedItems });
  };

  const handleSaveInvoice = async () => {
    try {
      const url = isEditing && selectedInvoice 
        ? `/api/purchase-invoices/${selectedInvoice.id}`
        : '/api/purchase-invoices';
      
      const method = isEditing && selectedInvoice ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newInvoice,
          items: newInvoice.items.map(item => ({
            ...item,
            quantity: parseFloat(item.quantity) || 0,
            unit_price: parseFloat(item.unit_price) || 0,
            discount: parseFloat(item.discount) || 0,
            tax_rate: parseFloat(item.tax_rate) || 0
          }))
        })
      });

      const result = await response.json();

      if (result.success) {
        setShowAddModal(false);
        loadInvoices();
        setIsEditing(false);
        setSelectedInvoice(null);
        setNewInvoice({
          invoice_number: `PO-${Date.now()}`,
          invoice_date: new Date().toISOString().split('T')[0],
          supplier_id: '',
          warehouse_id: '',
          notes: '',
          discount: '0',
          tax_rate: '0',
          items: []
        });
        alert(isEditing ? 'تم تحديث الفاتورة بنجاح' : 'تم حفظ الفاتورة بنجاح');
      } else {
        alert(result.error || 'حدث خطأ في الحفظ');
      }
    } catch (error) {
      alert('حدث خطأ في الاتصال');
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">جاري التحميل...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in p-2">
        {/* Header Section */}
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
              <div className="bg-blue-100 p-2 rounded-xl">
                <Truck className="w-8 h-8 text-blue-600" />
              </div>
              <span className="text-gradient">فواتير الشراء</span>
            </h1>
            <p className="text-gray-500 mt-1 mr-14">إدارة فواتير المشتريات وتسجيل العمليات</p>
          </div>
          <Button onClick={() => {
            setNewInvoice({
              invoice_number: `PO-${Date.now()}`,
              invoice_date: new Date().toISOString().split('T')[0],
              supplier_id: '',
              warehouse_id: '',
              notes: '',
              discount: '0',
              tax_rate: '0',
              items: []
            });
            setIsEditing(false);
            setSelectedInvoice(null);
            setShowAddModal(true);
          }} className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-md hover:shadow-lg transition-all rounded-xl px-6 py-5 h-auto text-base">
            <Plus className="h-5 w-5 ml-2" />
            إضافة فاتورة
          </Button>
        </div>

        <Card className="card-premium border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-700">
                <FileText className="h-5 w-5 text-gray-400" />
                سجل فواتير الشراء
              </CardTitle>
              <div className="flex items-center gap-3">
                <div className="relative group">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 group-hover:text-primary-500 transition-colors" />
                  <Input
                    placeholder="بحث بالكود أو المورد..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pr-10 w-64 bg-gray-50 border-gray-200 focus:bg-white rounded-xl transition-all shadow-sm"
                  />
                </div>
                <Button variant="outline" onClick={handleExportCSV} title="تصدير CSV" className="rounded-xl shadow-sm hover:shadow-md transition-all">
                  <Download className="h-4 w-4 text-blue-600" />
                </Button>
                <Button variant="outline" onClick={handleExportExcel} title="تصدير Excel" className="rounded-xl shadow-sm hover:shadow-md transition-all">
                  <Download className="h-4 w-4 text-blue-600" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="bg-gray-50/80 text-gray-600 font-medium">
                  <tr>
                    <th className="px-6 py-4 rounded-tr-lg">رقم الفاتورة</th>
                    <th className="px-6 py-4">التاريخ</th>
                    <th className="px-6 py-4">المورد</th>
                    <th className="px-6 py-4">المخزن</th>
                    <th className="px-6 py-4">الإجمالي</th>
                    <th className="px-6 py-4">المدفوع</th>
                    <th className="px-6 py-4">المتبقي</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4 rounded-tl-lg text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredInvoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-blue-50/30 transition-colors group">
                      <td className="px-6 py-4 font-semibold text-gray-800">{invoice.invoice_number}</td>
                      <td className="px-6 py-4 text-gray-500">{new Date(invoice.invoice_date).toLocaleDateString('ar-EG')}</td>
                      <td className="px-6 py-4 font-medium">{invoice.supplier_name}</td>
                      <td className="px-6 py-4 text-gray-500">{invoice.warehouse_name}</td>
                      <td className="px-6 py-4 font-bold text-gray-900">{invoice.total.toLocaleString()} ج.م</td>
                      <td className="px-6 py-4 text-emerald-600 font-medium">{invoice.paid_amount.toLocaleString()} ج.م</td>
                      <td className="px-6 py-4 text-rose-500 font-medium">{invoice.remaining_amount.toLocaleString()} ج.م</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 w-fit ${
                          invoice.status === 'posted' 
                            ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                            : 'bg-amber-100 text-amber-700 border border-amber-200'
                        }`}>
                          {invoice.status === 'posted' && <Check className="w-3 h-3" />}
                          {invoice.status === 'posted' ? 'مرحلة' : 'مسودة'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedInvoice(invoice)}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          {invoice.status === 'draft' && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditInvoice(invoice)}
                                title="تعديل الفاتورة"
                                className="hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePost(invoice.id)}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDelete(invoice.id)}
                              >
                                <Trash className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handlePrint(invoice)}
                            title="طباعة"
                          >
                            <Printer className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleExportPDF(invoice)}
                            title="تصدير PDF"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* نافذة إضافة فاتورة */}
        {showAddModal && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
            <Card className="w-full max-w-4xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
              <CardHeader className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  {isEditing ? 'تعديل فاتورة شراء' : 'إضافة فاتورة شراء جديدة'}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 bg-gray-50 max-h-[75vh] overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">رقم الفاتورة</label>
                    <Input 
                      value={newInvoice.invoice_number}
                      onChange={(e) => setNewInvoice({ ...newInvoice, invoice_number: e.target.value })}
                      className="ltr bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">التاريخ</label>
                    <Input 
                      type="date" 
                      value={newInvoice.invoice_date}
                      onChange={(e) => setNewInvoice({ ...newInvoice, invoice_date: e.target.value })}
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2 lg:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">المورد</label>
                    <Select 
                      value={newInvoice.supplier_id} 
                      onValueChange={(value) => setNewInvoice({ ...newInvoice, supplier_id: value })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر المورد" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        {suppliers.map(s => (
                          <SelectItem key={s.id} value={s.id.toString()}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 lg:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">المخزن</label>
                    <Select 
                      value={newInvoice.warehouse_id} 
                      onValueChange={(value) => setNewInvoice({ ...newInvoice, warehouse_id: value })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر المخزن" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        {warehouses.map(w => (
                          <SelectItem key={w.id} value={w.id.toString()}>
                            {w.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 lg:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">ملاحظات</label>
                    <Input 
                      value={newInvoice.notes}
                      onChange={(e) => setNewInvoice({ ...newInvoice, notes: e.target.value })}
                      placeholder="ملاحظات اختيارية" 
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6">
                  <div className="flex justify-between items-center mb-4">
                    <label className="block text-sm font-semibold text-gray-700">أصناف الفاتورة</label>
                    <Button size="sm" onClick={handleAddItem} className="rounded-lg bg-blue-100 text-blue-700 hover:bg-blue-200 shadow-none">
                      <Plus className="w-4 h-4 ml-1" />
                      إضافة صنف
                    </Button>
                  </div>
                  
                  {/* رأس الجدول */}
                  <div className="grid grid-cols-12 gap-3 mb-2 text-xs font-semibold text-gray-500 bg-gray-50 p-2 rounded-lg">
                    <div className="col-span-4 md:col-span-3">الصنف</div>
                    <div className="col-span-2 md:col-span-2">الكمية</div>
                    <div className="col-span-2 md:col-span-2">سعر الوحدة</div>
                    <div className="col-span-2 md:col-span-2">الخصم %</div>
                    <div className="col-span-1 md:col-span-1">الضريبة %</div>
                    <div className="col-span-1 md:col-span-1">إجراء</div>
                  </div>

                  {newInvoice.items.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-3 mb-3 items-center">
                      <div className="col-span-4 md:col-span-3">
                        <Select 
                          value={item.product_id} 
                          onValueChange={(value) => handleItemChange(index, 'product_id', value)}
                        >
                          <SelectTrigger className="h-10 bg-gray-50 border-gray-200">
                            <SelectValue placeholder="اختر الصنف" />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map(p => (
                              <SelectItem key={p.id} value={p.id.toString()}>
                                {p.code} - {p.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-2 md:col-span-2">
                        <Input
                          type="number"
                          placeholder="الكمية"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                          className="h-10 bg-gray-50 border-gray-200"
                          min="1"
                        />
                      </div>
                      <div className="col-span-2 md:col-span-2">
                        <Input
                          type="number"
                          placeholder="السعر"
                          value={item.unit_price}
                          onChange={(e) => handleItemChange(index, 'unit_price', e.target.value)}
                          className="h-10 bg-gray-50 border-gray-200"
                          min="0"
                          step="0.01"
                        />
                      </div>
                      <div className="col-span-2 md:col-span-2">
                        <Input
                          type="number"
                          placeholder="خصم %"
                          value={item.discount}
                          onChange={(e) => handleItemChange(index, 'discount', e.target.value)}
                          className="h-10 bg-gray-50 border-gray-200"
                          min="0"
                          max="100"
                          step="0.1"
                        />
                      </div>
                      <div className="col-span-1 md:col-span-1">
                        <Input
                          type="number"
                          placeholder="ضريبة %"
                          value={item.tax_rate}
                          onChange={(e) => handleItemChange(index, 'tax_rate', e.target.value)}
                          className="h-10 bg-gray-50 border-gray-200"
                          min="0"
                          max="100"
                          step="0.1"
                        />
                      </div>
                      <div className="col-span-1 md:col-span-1">
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleRemoveItem(index)}
                          className="h-10 w-10 p-0"
                        >
                          <Trash className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setShowAddModal(false);
                      setIsEditing(false);
                      setSelectedInvoice(null);
                    }}
                    className="rounded-xl px-6"
                  >
                    إلغاء
                  </Button>
                  <Button 
                    onClick={handleSaveInvoice}
                    disabled={newInvoice.items.length === 0}
                    className="rounded-xl px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
                  >
                    {isEditing ? 'تحديث الفاتورة' : 'حفظ الفاتورة'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}