'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import {
  ArrowLeft, FileText, TrendingUp, TrendingDown, 
  Printer, Download, DollarSign
} from 'lucide-react';

interface Supplier {
  id: number;
  name: string;
  phone?: string;
  address?: string;
  current_balance: number;
}

interface Transaction {
  id: number;
  date: string;
  description: string;
  reference: string;
  transaction_type: string;
  debit: number;
  credit: number;
  status?: string;
}

interface StatementData {
  supplier: Supplier;
  transactions: Transaction[];
  summary: {
    total_debit: number;
    total_credit: number;
    net_balance: number;
    current_balance: number;
  };
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

export default function SupplierStatementPage() {
  const params = useParams();
  const router = useRouter();
  const { success, error } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<StatementData | null>(null);

  useEffect(() => {
    loadStatement();
  }, [params.id]);

  async function loadStatement() {
    setLoading(true);
    try {
      const res = await fetch(`/api/suppliers/${params.id}/statement`);
      const d = await res.json();
      if (d.success) setData(d.data);
      else error('خطأ', d.error || 'فشل في جلب كشف الحساب');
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
    
    const csvContent = [
      ['كشف حساب المورد'],
      ['اسم المورد', data.supplier.name],
      ['الرصيد الحالي', data.supplier.current_balance.toString()],
      [],
      ['الملخص'],
      ['إجمالي المدين', data.summary.total_debit.toString()],
      ['إجمالي الدائن', data.summary.total_credit.toString()],
      ['الرصيد الصافي', data.summary.net_balance.toString()],
      [],
      ['المعاملات'],
      ['التاريخ', 'المرجع', 'النوع', 'الوصف', 'مدين', 'دائن'],
      ...data.transactions.map(t => [
        new Date(t.date).toLocaleDateString('ar-EG'),
        t.reference,
        t.transaction_type,
        t.description,
        t.debit.toString(),
        t.credit.toString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `كشف_حساب_${data.supplier.name}.csv`;
    link.click();
  };

  const getTransactionTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      'purchase_invoice': 'فاتورة شراء',
      'payment_voucher': 'سند صرف',
      'purchase_return': 'مرتج شراء'
    };
    return labels[type] || type;
  };

  const getTransactionTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      'purchase_invoice': 'bg-blue-100 text-blue-700',
      'payment_voucher': 'bg-orange-100 text-orange-700',
      'purchase_return': 'bg-red-100 text-red-700'
    };
    return colors[type] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <Layout>
        <div className="space-y-6">
          <PageHeader
            title="كشف حساب المورد"
            description="جاري التحميل..."
            icon={<FileText className="w-5 h-5 text-purple-600" />}
            iconBg="bg-purple-100"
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
            title="كشف حساب المورد"
            description="لا توجد بيانات"
            icon={<FileText className="w-5 h-5 text-purple-600" />}
            iconBg="bg-purple-100"
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title="كشف حساب المورد"
          description={data.supplier.name}
          icon={<FileText className="w-5 h-5 text-purple-600" />}
          iconBg="bg-purple-100"
          actions={
            <Button onClick={() => router.back()} variant="outline">
              <ArrowLeft className="w-4 h-4 ml-2" />
              رجوع
            </Button>
          }
        />

        {/* معلومات المورد */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-500 mb-1">اسم المورد</p>
              <p className="font-semibold text-lg">{data.supplier.name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">رقم الهاتف</p>
              <p className="font-semibold">{data.supplier.phone || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">العنوان</p>
              <p className="font-semibold">{data.supplier.address || '-'}</p>
            </div>
          </div>
        </div>

        {/* ملخص الحساب */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">إجمالي المدين (له)</p>
                <p className="text-2xl font-bold text-green-600">{fmt(data.summary.total_debit)}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">إجمالي الدائن (عليه)</p>
                <p className="text-2xl font-bold text-red-600">{fmt(data.summary.total_credit)}</p>
              </div>
              <div className="bg-red-100 p-3 rounded-full">
                <TrendingDown className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">الرصيد الحالي</p>
                <p className={`text-2xl font-bold ${data.summary.net_balance > 0 ? 'text-green-600' : data.summary.net_balance < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                  {fmt(Math.abs(data.summary.net_balance))}
                </p>
                <p className="text-xs text-gray-500">
                  {data.summary.net_balance > 0 ? 'له' : data.summary.net_balance < 0 ? 'عليه' : 'متزن'}
                </p>
              </div>
              <div className="bg-purple-100 p-3 rounded-full">
                <DollarSign className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* جدول المعاملات */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-6 border-b flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold">سجل المعاملات</h3>
              <p className="text-xs text-gray-500 mt-1">اضغط على أي معاملة لعرض التفاصيل</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <Printer className="w-4 h-4 ml-2" />
                طباعة
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="w-4 h-4 ml-2" />
                تصدير
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">التاريخ</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المرجع</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">النوع</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الوصف</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">مدين</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">دائن</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.transactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                      لا توجد معاملات
                    </td>
                  </tr>
                ) : (
                  data.transactions.map((transaction, index) => {
                    const getTransactionPath = () => {
                      switch (transaction.transaction_type) {
                        case 'purchase_invoice':
                          return `/purchase-invoices/${transaction.id}`;
                        case 'payment_voucher':
                          return `/vouchers/payment/${transaction.id}`;
                        case 'purchase_return':
                          return `/purchase-returns/${transaction.id}`;
                        default:
                          return '#';
                      }
                    };

                    return (
                      <tr key={index} className="hover:bg-gray-50 cursor-pointer" onClick={() => {
                        const path = getTransactionPath();
                        if (path !== '#') router.push(path);
                      }}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {new Date(transaction.date).toLocaleDateString('ar-EG')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          {transaction.reference}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs ${getTransactionTypeColor(transaction.transaction_type)}`}>
                            {getTransactionTypeLabel(transaction.transaction_type)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          {transaction.description}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-medium">
                          {transaction.debit > 0 ? fmt(transaction.debit) : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 font-medium">
                          {transaction.credit > 0 ? fmt(transaction.credit) : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {transaction.status ? (
                            <span className={`px-2 py-1 rounded-full text-xs ${
                              transaction.status === 'posted' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                              {transaction.status === 'posted' ? 'مرحل' : 'مسودة'}
                            </span>
                          ) : '-'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}