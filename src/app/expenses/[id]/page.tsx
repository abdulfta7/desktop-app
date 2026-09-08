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
  DollarSign, CreditCard, Building2, Wallet
} from 'lucide-react';

interface ExpenseDetail {
  id: number;
  code: string;
  date: string;
  amount: number;
  description: string;
  reference: string;
  notes: string;
  status: string;
  payment_method: string;
  expense_type_name: string;
  expense_type_code: string;
  cash_account_name: string;
  cash_account_code: string;
  bank_account_name: string;
  bank_account_number: string;
  created_by_name: string;
  created_at: string;
  updated_at: string;
}

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

export default function ExpenseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { error } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ExpenseDetail | null>(null);

  useEffect(() => {
    loadExpense();
  }, [params.id]);

  async function loadExpense() {
    setLoading(true);
    try {
      const res = await fetch(`/api/expenses/${params.id}`);
      const d = await res.json();
      if (!d.error) setData(d);
      else error('خطأ', d.error || 'فشل في جلب المصروف');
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
      ['رقم المصروف', data.code],
      ['التاريخ', new Date(data.date).toLocaleDateString('ar-EG')],
      ['نوع المصروف', data.expense_type_name],
      ['المبلغ', data.amount.toString()],
      ['طريقة الدفع', data.payment_method],
      ['الوصف', data.description || '-'],
      ['المرجع', data.reference || '-'],
      ['الحالة', data.status === 'approved' ? 'معتمد' : 'قيد الانتظار'],
      ['ملاحظات', data.notes || '-']
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `مصروف_${data.code}.csv`;
    link.click();
  };

  if (loading) {
    return (
      <Layout>
        <div className="space-y-6">
          <PageHeader
            title="تفاصيل المصروف"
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
            title="تفاصيل المصروف"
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
          title="تفاصيل المصروف"
          description={`مصروف رقم ${data.code}`}
          icon={<FileText className="w-5 h-5 text-purple-600" />}
          iconBg="bg-purple-100"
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

        {/* معلومات المصروف */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-500 mb-1">رقم المصروف</p>
              <p className="font-semibold text-lg">{data.code}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">تاريخ المصروف</p>
              <p className="font-semibold">{new Date(data.date).toLocaleDateString('ar-EG')}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">الحالة</p>
              <span className={`px-2 py-1 rounded-full text-xs ${
                data.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
              }`}>
                {data.status === 'approved' ? 'معتمد' : 'قيد الانتظار'}
              </span>
            </div>
          </div>
        </div>

        {/* تفاصيل الدفع */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-purple-600" />
            تفاصيل الدفع
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500 mb-1">المبلغ</p>
              <p className="font-semibold text-2xl text-purple-600">{fmt(data.amount)} ج.م</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">طريقة الدفع</p>
              <p className="font-semibold flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                {data.payment_method === 'cash' ? 'نقدي' : data.payment_method === 'bank' ? 'بنكي' : '-'}
              </p>
            </div>
            {data.cash_account_name && (
              <div>
                <p className="text-sm text-gray-500 mb-1">حساب الخزينة</p>
                <p className="font-semibold flex items-center gap-2">
                  <Wallet className="w-4 h-4" />
                  {data.cash_account_name} ({data.cash_account_code})
                </p>
              </div>
            )}
            {data.bank_account_name && (
              <div>
                <p className="text-sm text-gray-500 mb-1">حساب البنك</p>
                <p className="font-semibold flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  {data.bank_account_name} ({data.bank_account_number})
                </p>
              </div>
            )}
          </div>
        </div>

        {/* تفاصيل المصروف */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4">تفاصيل المصروف</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500 mb-1">نوع المصروف</p>
              <p className="font-semibold">{data.expense_type_name} ({data.expense_type_code})</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">المرجع</p>
              <p className="font-semibold">{data.reference || '-'}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-sm text-gray-500 mb-1">الوصف</p>
              <p className="font-semibold">{data.description || '-'}</p>
            </div>
          </div>
        </div>

        {/* معلومات إضافية */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4">معلومات إضافية</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500 mb-1">تم الإنشاء بواسطة</p>
              <p className="font-semibold">{data.created_by_name || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">تاريخ الإنشاء</p>
              <p className="font-semibold">{new Date(data.created_at).toLocaleDateString('ar-EG')}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">آخر تحديث</p>
              <p className="font-semibold">{new Date(data.updated_at).toLocaleDateString('ar-EG')}</p>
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