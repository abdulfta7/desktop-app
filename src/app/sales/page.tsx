'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layout } from '@/components/layout/layout';
import { ShoppingCart, Plus, Edit, Trash, Search, FileText, Check, Printer, Download } from 'lucide-react';
import { printInvoice } from '@/lib/print';
import { exportToCSV, exportToExcel, exportInvoiceToPDF } from '@/lib/export';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SalesInvoice {
  id: number;
  invoice_number: string;
  invoice_date: string;
  customer_name: string;
  warehouse_name: string;
  total: number;
  paid_amount: number;
  remaining_amount: number;
  status: string;
}

export default function SalesPage() {
  const [invoices, setInvoices] = useState<SalesInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<SalesInvoice | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // البيانات المساعدة
  const [customers, setCustomers] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [stockBalances, setStockBalances] = useState<Record<string, number>>({});

  // نموذج الفاتورة الجديدة
  const [newInvoice, setNewInvoice] = useState({
    invoice_number: `INV-${Date.now()}`,
    invoice_date: new Date().toISOString().split('T')[0],
    customer_id: '',
    warehouse_id: '',
    notes: '',
    payment_method: 'cash',
    paid_amount: '',
    discount: '0',
    tax_rate: '0',
    items: [] as Array<{ product_id: string; quantity: string; unit_price: string; discount: string; tax_rate: string }>
  });

  useEffect(() => {
    loadInvoices();
    fetchHelpers();
  }, []);

  useEffect(() => {
    if (newInvoice.warehouse_id) {
      fetchStockBalances(newInvoice.warehouse_id);
    } else {
      setStockBalances({});
    }
  }, [newInvoice.warehouse_id]);

  const fetchStockBalances = async (warehouseId: string) => {
    try {
      const res = await fetch(`/api/inventory/check?warehouseId=${warehouseId}&multiple=1`);
      const data = await res.json();
      if (data.success && data.data) {
        const balances: Record<string, number> = {};
        data.data.forEach((item: any) => {
          balances[item.product_id.toString()] = item.quantity;
        });
        setStockBalances(balances);
      }
    } catch (error) {
      console.error('Error fetching stock balances:', error);
    }
  };

  const fetchHelpers = async () => {
    try {
      const [custRes, wareRes, prodRes] = await Promise.all([
        fetch('/api/customers'),
        fetch('/api/warehouses'),
        fetch('/api/products')
      ]);
      const custData = await custRes.json();
      const wareData = await wareRes.json();
      const prodData = await prodRes.json();
      if (custData.success) setCustomers(custData.data);
      if (wareData.success) setWarehouses(wareData.data);
      if (prodData.success) setProducts(prodData.data);
    } catch (error) {
      console.error('Error fetching helpers:', error);
    }
  };

  const loadInvoices = async () => {
    try {
      const response = await fetch('/api/sales-invoices');
      const result = await response.json();
      
      if (result.success) {
        setInvoices(result.data);
      }
    } catch (error) {
      console.error('خطأ في جلب فواتير البيع:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredInvoices = invoices.filter(invoice =>
    invoice.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    invoice.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (invoiceId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذه الفاتورة؟')) return;

    try {
      const response = await fetch(`/api/sales-invoices/${invoiceId}`, {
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

  const handlePrint = async (invoice: SalesInvoice) => {
    try {
      const response = await fetch(`/api/sales-invoices/${invoice.id}`);
      const data = await response.json();
      
      if (data.success) {
        printInvoice(data.data, 'sales');
      }
    } catch (error) {
      console.error('خطأ في جلب بيانات الفاتورة للطباعة:', error);
    }
  };

  const handleExportCSV = async () => {
    try {
      const response = await fetch('/api/sales-invoices');
      const data = await response.json();
      
      if (data.success) {
        const headers = ['invoice_number', 'invoice_date', 'customer_name', 'warehouse_name', 'total', 'paid_amount', 'remaining_amount', 'status'];
        const exportData = data.data.map((invoice: any) => ({
          invoice_number: invoice.invoice_number,
          invoice_date: invoice.invoice_date,
          customer_name: invoice.customer_name,
          warehouse_name: invoice.warehouse_name,
          total: invoice.total,
          paid_amount: invoice.paid_amount,
          remaining_amount: invoice.remaining_amount,
          status: invoice.status === 'posted' ? 'مرحلة' : 'مسودة'
        }));
        
        exportToCSV(exportData, 'sales_invoices', headers);
      }
    } catch (error) {
      console.error('خطأ في تصدير البيانات:', error);
    }
  };

  const handleExportExcel = async () => {
    try {
      const response = await fetch('/api/sales-invoices');
      const data = await response.json();
      
      if (data.success) {
        const headers = ['رقم الفاتورة', 'التاريخ', 'العميل', 'المخزن', 'الإجمالي', 'المدفوع', 'المتبقي', 'الحالة'];
        const exportData = data.data.map((invoice: any) => ({
          'رقم الفاتورة': invoice.invoice_number,
          'التاريخ': invoice.invoice_date,
          'العميل': invoice.customer_name,
          'المخزن': invoice.warehouse_name,
          'الإجمالي': invoice.total,
          'المدفوع': invoice.paid_amount,
          'المتبقي': invoice.remaining_amount,
          'الحالة': invoice.status === 'posted' ? 'مرحلة' : 'مسودة'
        }));
        
        exportToExcel(exportData, 'sales_invoices', headers);
      }
    } catch (error) {
      console.error('خطأ في تصدير البيانات:', error);
    }
  };

  const handleExportPDF = async (invoice: SalesInvoice) => {
    try {
      const response = await fetch(`/api/sales-invoices/${invoice.id}`);
      const data = await response.json();
      
      if (data.success) {
        exportInvoiceToPDF(data.data, 'sales', `sales_invoice_${invoice.invoice_number}`);
      }
    } catch (error) {
      console.error('خطأ في تصدير الفاتورة:', error);
    }
  };

  const handlePost = async (invoiceId: number) => {
    if (!confirm('هل أنت متأكد من ترحيل هذه الفاتورة؟')) return;

    try {
      const response = await fetch(`/api/sales-invoices/${invoiceId}/post`, {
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
      console.error('خطأ في الترحيل:', error);
      alert('حدث خطأ في الاتصال');
    }
  };

  const handleEditInvoice = async (invoice: SalesInvoice) => {
    try {
      const response = await fetch(`/api/sales-invoices/${invoice.id}`);
      const result = await response.json();
      
      if (result.success) {
        const invoiceData = result.data;
        
        setNewInvoice({
          invoice_number: invoiceData.invoice_number,
          invoice_date: invoiceData.invoice_date,
          customer_id: invoiceData.customer_id?.toString() || '',
          warehouse_id: invoiceData.warehouse_id?.toString() || '',
          notes: invoiceData.notes || '',
          payment_method: invoiceData.payment_method || 'cash',
          paid_amount: invoiceData.paid_amount?.toString() || '',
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
    // التحقق من توافر الكمية
    if (newInvoice.warehouse_id) {
      for (const item of newInvoice.items) {
        if (!item.product_id) continue;
        const available = stockBalances[item.product_id] || 0;
        const qty = parseFloat(item.quantity) || 0;
        if (qty > available) {
          const product = products.find(p => p.id.toString() === item.product_id);
          alert(`الكمية المطلوبة من الصنف "${product?.name}" (${qty}) أكبر من الرصيد المتاح في المخزن (${available}).`);
          return; // منع الحفظ
        }
      }
    }

    try {
      const url = isEditing && selectedInvoice 
        ? `/api/sales-invoices/${selectedInvoice.id}`
        : '/api/sales-invoices';
      
      const method = isEditing && selectedInvoice ? 'PUT' : 'POST';

      const calculatedSubTotal = newInvoice.items.reduce((sum, item) => {
        const qty = parseFloat(item.quantity) || 0;
        const price = parseFloat(item.unit_price) || 0;
        return sum + (qty * price);
      }, 0);
      const calculatedDiscount = newInvoice.items.reduce((sum, item) => {
        const qty = parseFloat(item.quantity) || 0;
        const price = parseFloat(item.unit_price) || 0;
        const discount = parseFloat(item.discount) || 0;
        return sum + (qty * price * (discount / 100));
      }, 0);
      const calculatedTax = newInvoice.items.reduce((sum, item) => {
        const qty = parseFloat(item.quantity) || 0;
        const price = parseFloat(item.unit_price) || 0;
        const discount = parseFloat(item.discount) || 0;
        const tax = parseFloat(item.tax_rate) || 0;
        const afterDiscount = qty * price * (1 - discount / 100);
        return sum + (afterDiscount * (tax / 100));
      }, 0);
      const finalTotal = calculatedSubTotal - calculatedDiscount + calculatedTax;
      const actualPaidAmount = newInvoice.payment_method === 'cash' 
        ? finalTotal 
        : newInvoice.payment_method === 'credit' 
          ? 0 
          : (parseFloat(newInvoice.paid_amount) || 0);

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newInvoice,
          paid_amount: actualPaidAmount,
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
          invoice_number: `INV-${Date.now()}`,
          invoice_date: new Date().toISOString().split('T')[0],
          customer_id: '',
          warehouse_id: '',
          notes: '',
          payment_method: 'cash',
          paid_amount: '',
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
  const calculatedSubTotal = newInvoice.items.reduce((sum, item) => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.unit_price) || 0;
    return sum + (qty * price);
  }, 0);
  
  const calculatedDiscount = newInvoice.items.reduce((sum, item) => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.unit_price) || 0;
    const discount = parseFloat(item.discount) || 0;
    return sum + (qty * price * (discount / 100));
  }, 0);
  
  const calculatedTax = newInvoice.items.reduce((sum, item) => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.unit_price) || 0;
    const discount = parseFloat(item.discount) || 0;
    const tax = parseFloat(item.tax_rate) || 0;
    const afterDiscount = qty * price * (1 - discount / 100);
    return sum + (afterDiscount * (tax / 100));
  }, 0);
  
  const calculatedTotal = calculatedSubTotal - calculatedDiscount + calculatedTax;
  
  const actualPaidAmount = newInvoice.payment_method === 'cash' 
    ? calculatedTotal 
    : newInvoice.payment_method === 'credit' 
      ? 0 
      : (parseFloat(newInvoice.paid_amount) || 0);
      
  const calculatedRemaining = Math.max(0, calculatedTotal - actualPaidAmount);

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
              <div className="bg-emerald-100 p-2 rounded-xl">
                <ShoppingCart className="w-8 h-8 text-emerald-600" />
              </div>
              <span className="text-gradient">فواتير البيع</span>
            </h1>
            <p className="text-gray-500 mt-1 mr-14">إدارة فواتير المبيعات وتسجيل العمليات</p>
          </div>
          <Button onClick={() => {
            setNewInvoice({
              invoice_number: `INV-${Date.now()}`,
              invoice_date: new Date().toISOString().split('T')[0],
              customer_id: '',
              warehouse_id: '',
              notes: '',
              payment_method: 'cash',
              paid_amount: '',
              discount: '0',
              tax_rate: '0',
              items: []
            });
            setIsEditing(false);
            setSelectedInvoice(null);
            setShowAddModal(true);
          }} className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 shadow-md hover:shadow-lg transition-all rounded-xl px-6 py-5 h-auto text-base">
            <Plus className="h-5 w-5 ml-2" />
            إضافة فاتورة
          </Button>
        </div>

        <Card className="card-premium border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-700">
                <FileText className="h-5 w-5 text-gray-400" />
                سجل الفواتير
              </CardTitle>
              <div className="flex items-center gap-3">
                <div className="relative group">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 group-hover:text-primary-500 transition-colors" />
                  <Input
                    placeholder="بحث بالكود أو العميل..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pr-10 w-64 bg-gray-50 border-gray-200 focus:bg-white rounded-xl transition-all shadow-sm"
                  />
                </div>
                <Button variant="outline" onClick={handleExportCSV} title="تصدير CSV" className="rounded-xl shadow-sm hover:shadow-md transition-all">
                  <Download className="h-4 w-4 text-emerald-600" />
                </Button>
                <Button variant="outline" onClick={handleExportExcel} title="تصدير Excel" className="rounded-xl shadow-sm hover:shadow-md transition-all">
                  <Download className="h-4 w-4 text-emerald-600" />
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
                    <th className="px-6 py-4">العميل</th>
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
                    <tr key={invoice.id} className="hover:bg-emerald-50/30 transition-colors group">
                      <td className="px-6 py-4 font-semibold text-gray-800">{invoice.invoice_number}</td>
                      <td className="px-6 py-4 text-gray-500">{new Date(invoice.invoice_date).toLocaleDateString('ar-EG')}</td>
                      <td className="px-6 py-4 font-medium">{invoice.customer_name}</td>
                      <td className="px-6 py-4 text-gray-500">{invoice.warehouse_name}</td>
                      <td className="px-6 py-4 font-bold text-gray-900">{invoice.total.toLocaleString()} ج.م</td>
                      <td className="px-6 py-4 text-emerald-600 font-medium">{invoice.paid_amount.toLocaleString()} ج.م</td>
                      <td className="px-6 py-4 text-rose-500 font-medium">{invoice.remaining_amount.toLocaleString()} ج.م</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 w-fit ${
                          invoice.status === 'posted' 
                            ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' 
                            : 'bg-amber-100 text-amber-700 border border-amber-200'
                        }`}>
                          {invoice.status === 'posted' && <Check className="w-3 h-3" />}
                          {invoice.status === 'posted' ? 'مرحلة' : 'مسودة'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedInvoice(invoice)}
                            title="عرض التفاصيل"
                            className="hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          {invoice.status === 'draft' ? (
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
                                title="ترحيل الفاتورة"
                                className="hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDelete(invoice.id)}
                                title="حذف الفاتورة"
                              >
                                <Trash className="h-4 w-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePrint(invoice)}
                                title="طباعة الفاتورة"
                                className="hover:bg-purple-50 hover:text-purple-600 hover:border-purple-200"
                              >
                                <Printer className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleExportPDF(invoice)}
                                title="تصدير PDF"
                                className="hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200"
                              >
                                <Download className="h-4 w-4" />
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
          </CardContent>
        </Card>

        {/* نافذة إضافة فاتورة */}
        {showAddModal && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
            <Card className="w-full max-w-4xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
              <CardHeader className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white p-6">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  إضافة فاتورة بيع جديدة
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
                    <label className="text-sm font-semibold text-gray-700">العميل</label>
                    <Select 
                      value={newInvoice.customer_id} 
                      onValueChange={(value) => setNewInvoice({ ...newInvoice, customer_id: value })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر العميل" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        {customers.map(c => (
                          <SelectItem key={c.id} value={c.id.toString()}>
                            {c.name}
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
                  <div className="space-y-2 lg:col-span-1">
                    <label className="text-sm font-semibold text-gray-700">طريقة الدفع</label>
                    <Select 
                      value={newInvoice.payment_method} 
                      onValueChange={(value) => setNewInvoice({ ...newInvoice, payment_method: value, paid_amount: '' })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر طريقة الدفع" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        <SelectItem value="cash">كاش (نقدي)</SelectItem>
                        <SelectItem value="credit">آجل (على الحساب)</SelectItem>
                        <SelectItem value="partial">دفع جزئي</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {newInvoice.payment_method === 'partial' && (
                    <div className="space-y-2 lg:col-span-1">
                      <label className="text-sm font-semibold text-gray-700">المبلغ المدفوع</label>
                      <Input 
                        type="number"
                        value={newInvoice.paid_amount}
                        onChange={(e) => setNewInvoice({ ...newInvoice, paid_amount: e.target.value })}
                        placeholder="المدفوع نقداً" 
                        className="bg-white rounded-xl h-11 border-gray-200"
                        min="0"
                      />
                    </div>
                  )}
                  <div className={`space-y-2 ${newInvoice.payment_method === 'partial' ? 'lg:col-span-2' : 'lg:col-span-1'}`}>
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
                    <Button size="sm" onClick={handleAddItem} className="rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 shadow-none">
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
                      <div className="col-span-2 md:col-span-2 relative">
                        <Input
                          type="number"
                          placeholder="الكمية"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                          className={`h-10 bg-gray-50 border-gray-200 ${item.product_id && (parseFloat(item.quantity) || 0) > (stockBalances[item.product_id] || 0) ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                          min="1"
                        />
                        {item.product_id && (
                          <div className={`text-[10px] mt-1 ${((parseFloat(item.quantity) || 0) > (stockBalances[item.product_id] || 0)) ? 'text-red-500 font-bold' : 'text-gray-500'}`}>
                            المتاح: {stockBalances[item.product_id] || 0}
                          </div>
                        )}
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
                        />
                      </div>
                      <div className="col-span-1 text-left">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-rose-500 hover:bg-rose-50 hover:text-rose-700 h-10 w-10 p-0 rounded-lg"
                          onClick={() => handleRemoveItem(index)}
                          title="حذف الصنف"
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {newInvoice.items.length === 0 && (
                    <div className="text-center text-gray-400 py-8 text-sm bg-gray-50 rounded-lg">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      لم يتم إضافة أصناف بعد
                      <br />
                      <span className="text-xs">اضغط على "إضافة صنف" للبدء</span>
                    </div>
                  )}
                </div>

                {/* ملخص الفاتورة */}
                {newInvoice.items.length > 0 && (
                  <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 p-4 rounded-xl border border-emerald-200 mb-6">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                      <div className="bg-white p-3 rounded-lg shadow-sm">
                        <div className="text-xs text-gray-500 mb-1">عدد الأصناف</div>
                        <div className="text-lg font-bold text-emerald-600">{newInvoice.items.length}</div>
                      </div>
                      <div className="bg-white p-3 rounded-lg shadow-sm">
                        <div className="text-xs text-gray-500 mb-1">المجموع الفرعي</div>
                        <div className="text-lg font-bold text-gray-800">
                          {calculatedSubTotal.toFixed(2)} ج.م
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded-lg shadow-sm">
                        <div className="text-xs text-gray-500 mb-1">الخصم</div>
                        <div className="text-lg font-bold text-rose-600">
                          {calculatedDiscount.toFixed(2)} ج.م
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded-lg shadow-sm">
                        <div className="text-xs text-gray-500 mb-1">الإجمالي (شامل الضريبة)</div>
                        <div className="text-lg font-bold text-emerald-600">
                          {calculatedTotal.toFixed(2)} ج.م
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded-lg shadow-sm border border-blue-100">
                        <div className="text-xs text-blue-500 mb-1">المدفوع</div>
                        <div className="text-lg font-bold text-blue-600">
                          {actualPaidAmount.toFixed(2)} ج.م
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded-lg shadow-sm border border-orange-100">
                        <div className="text-xs text-orange-500 mb-1">المتبقي</div>
                        <div className="text-lg font-bold text-orange-600">
                          {calculatedRemaining.toFixed(2)} ج.م
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex gap-3 justify-end mt-8 pt-6 border-t border-gray-200">
                  <Button variant="outline" onClick={() => setShowAddModal(false)} className="rounded-xl px-6 h-11 font-medium text-gray-600 bg-white">
                    إلغاء
                  </Button>
                  <Button onClick={handleSaveInvoice} className="rounded-xl px-8 h-11 font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-200">
                    حفظ الفاتورة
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