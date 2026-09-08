'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import {
  ArrowLeft, FileText, Printer, Download, Calendar,
  DollarSign, User, Building2, MapPin, Phone, Mail
} from 'lucide-react';

interface InvoiceDetail {
  id: number;
  invoice_number: string;
  invoice_date: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_tax_number: string;
  warehouse_name: string;
  sales_representative: string;
  payment_method: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid_amount: number;
  remaining_amount: number;
  status: string;
  notes: string;
  details: Array<{
    id: number;
    product_name: string;
    product_code: string;
    unit_name: string;
    quantity: number;
    unit_price: number;
    discount: number;
    tax_rate: number;
    tax_amount: number;
    total: number;
  }>;
  company?: {
    name: string;
    address: string;
    phone: string;
    email: string;
    tax_number: string;
  };
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

export default function SalesInvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { error } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<InvoiceDetail | null>(null);

  useEffect(() => {
    loadInvoice();
  }, [params.id]);

  async function loadInvoice() {
    setLoading(true);
    try {
      const res = await fetch(`/api/sales-invoices/${params.id}`);
      const d = await res.json();
      if (d.success) setData(d.data);
      else error('خطأ', d.error || 'فشل في جلب فاتورة البيع');
    } catch (err) {
      error('خطأ', 'حدث خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  }

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    if (!data) return;
    
    // تصدير البيانات كـ CSV
    const csvContent = [
      ['رقم الفاتورة', data.invoice_number],
      ['التاريخ', new Date(data.invoice_date).toLocaleDateString('ar-EG')],
      ['العميل', data.customer_name],
      ['المجموع', data.subtotal.toString()],
      ['الخصم', data.discount.toString()],
      ['الضريبة', data.tax.toString()],
      ['الإجمالي', data.total.toString()],
      [],
      ['الأصناف'],
      ['الكود', 'الصنف', 'الكمية', 'السعر', 'الخصم', 'الضريبة', 'الإجمالي'],
      ...data.details.map(item => [
        item.product_code,
        item.product_name,
        item.quantity.toString(),
        item.unit_price.toString(),
        item.discount.toString(),
        item.tax_rate.toString(),
        item.total.toString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `فاتورة_بيع_${data.invoice_number}.csv`;
    link.click();
  };

  if (loading) {
    return (
      <Layout>
        <div className="space-y-6">
          <PageHeader
            title="تفاصيل فاتورة البيع"
            description="جاري التحميل..."
            icon={<FileText className="w-5 h-5 text-blue-600" />}
            iconBg="bg-blue-100"
          />
          <TableSkeleton />
        </div>
      </Layout>
    );
  }

  if (!data) {
    return (
      <Layout>
        <div className="space-y-6">
          <PageHeader
            title="تفاصيل فاتورة البيع"
            description="لا توجد بيانات"
            icon={<FileText className="w-5 h-5 text-blue-600" />}
            iconBg="bg-blue-100"
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title="تفاصيل فاتورة البيع"
          description={`فاتورة رقم ${data.invoice_number}`}
          icon={<FileText className="w-5 h-5 text-blue-600" />}
          iconBg="bg-blue-100"
          actions={
            <div className="flex gap-2">
              <Button onClick={() => router.back()} variant="outline">
                <ArrowLeft className="w-4 h-4 ml-2" />
                رجوع
              </Button>
              <Button variant="outline" onClick={handlePrint}>
                <Printer className="w-4 h-4 ml-2" />
                طباعة
              </Button>
              <Button variant="outline" onClick={handleExport}>
                <Download className="w-4 h-4 ml-2" />
                تصدير
              </Button>
            </div>
          }
        />

        {/* معلومات الفاتورة */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-500 mb-1">رقم الفاتورة</p>
              <p className="font-semibold text-lg">{data.invoice_number}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">تاريخ الفاتورة</p>
              <p className="font-semibold">{new Date(data.invoice_date).toLocaleDateString('ar-EG')}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">الحالة</p>
              <span className={`px-2 py-1 rounded-full text-xs ${
                data.status === 'posted' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
              }`}>
                {data.status === 'posted' ? 'مرحلة' : 'مسودة'}
              </span>
            </div>
          </div>
        </div>

        {/* معلومات العميل */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <User className="w-5 h-5 text-blue-600" />
            معلومات العميل
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500 mb-1">اسم العميل</p>
              <p className="font-semibold">{data.customer_name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">رقم الهاتف</p>
              <p className="font-semibold flex items-center gap-2">
                <Phone className="w-4 h-4" />
                {data.customer_phone || '-'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">العنوان</p>
              <p className="font-semibold flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                {data.customer_address || '-'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">الرقم الضريبي</p>
              <p className="font-semibold">{data.customer_tax_number || '-'}</p>
            </div>
          </div>
        </div>

        {/* تفاصيل الأصناف */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-6 border-b">
            <h3 className="text-lg font-semibold">تفاصيل الأصناف</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الكود</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الصنف</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الوحدة</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الكمية</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">السعر</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الخصم</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الضريبة</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الإجمالي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.details.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                      لا توجد أصناف
                    </td>
                  </tr>
                ) : (
                  data.details.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {item.product_code}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {item.product_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {item.unit_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {item.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {fmt(item.unit_price)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                        {item.discount > 0 ? `${item.discount}%` : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600">
                        {item.tax_rate > 0 ? `${item.tax_rate}%` : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {fmt(item.total)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* الإجماليات */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">المجموع:</span>
                <span className="font-semibold">{fmt(data.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">الخصم:</span>
                <span className="font-semibold text-red-600">{fmt(data.discount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">الضريبة:</span>
                <span className="font-semibold text-blue-600">{fmt(data.tax)}</span>
              </div>
              <div className="border-t pt-3 flex justify-between">
                <span className="font-semibold">الإجمالي:</span>
                <span className="font-bold text-lg">{fmt(data.total)}</span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">المبلغ المدفوع:</span>
                <span className="font-semibold text-green-600">{fmt(data.paid_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">المبلغ المتبقي:</span>
                <span className="font-semibold text-red-600">{fmt(data.remaining_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">طريقة الدفع:</span>
                <span className="font-semibold">{data.payment_method || '-'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ملاحظات */}
        {data.notes && (
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-semibold mb-2">ملاحظات</h3>
            <p className="text-gray-600">{data.notes}</p>
          </div>
        )}
      </div>
    </Layout>
  );
}