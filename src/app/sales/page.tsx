'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layout } from '@/components/layout/layout';
import { ShoppingCart, Plus, Edit, Trash, Search, FileText, Check, Printer, Download } from 'lucide-react';
import { printInvoice } from '@/lib/print';
import { exportToCSV, exportToExcel, exportInvoiceToPDF } from '@/lib/export';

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

  useEffect(() => {
    loadInvoices();
  }, []);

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
        body: JSON.stringify({ userId: 1 }), // يجب استبدال هذا بمعرف المستخدم الحقيقي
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
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">فواتير البيع</h1>
            <p className="text-gray-500">إدارة فواتير المبيعات وتسجيل العمليات</p>
          </div>
          <Button onClick={() => setShowAddModal(true)}>
            <Plus className="h-4 w-4 ml-2" />
            إضافة فاتورة
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                قائمة فواتير البيع
              </CardTitle>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="بحث..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pr-10 w-64"
                  />
                </div>
                <Button variant="outline" onClick={handleExportCSV} title="تصدير CSV">
                  <Download className="h-4 w-4" />
                </Button>
                <Button variant="outline" onClick={handleExportExcel} title="تصدير Excel">
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-right p-3 font-medium">رقم الفاتورة</th>
                    <th className="text-right p-3 font-medium">التاريخ</th>
                    <th className="text-right p-3 font-medium">العميل</th>
                    <th className="text-right p-3 font-medium">المخزن</th>
                    <th className="text-right p-3 font-medium">الإجمالي</th>
                    <th className="text-right p-3 font-medium">المدفوع</th>
                    <th className="text-right p-3 font-medium">المتبقي</th>
                    <th className="text-right p-3 font-medium">الحالة</th>
                    <th className="text-right p-3 font-medium">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((invoice) => (
                    <tr key={invoice.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 font-medium">{invoice.invoice_number}</td>
                      <td className="p-3">{new Date(invoice.invoice_date).toLocaleDateString('ar-EG')}</td>
                      <td className="p-3">{invoice.customer_name}</td>
                      <td className="p-3">{invoice.warehouse_name}</td>
                      <td className="p-3 font-medium">{invoice.total.toLocaleString()} ج.م</td>
                      <td className="p-3">{invoice.paid_amount.toLocaleString()} ج.م</td>
                      <td className="p-3">{invoice.remaining_amount.toLocaleString()} ج.م</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          invoice.status === 'posted' 
                            ? 'bg-green-100 text-green-600' 
                            : 'bg-yellow-100 text-yellow-600'
                        }`}>
                          {invoice.status === 'posted' ? 'مرحلة' : 'مسودة'}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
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
      </div>
    </Layout>
  );
}