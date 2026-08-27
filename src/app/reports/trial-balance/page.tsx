'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Scale, Download, FileText, Calendar, CheckCircle, XCircle } from 'lucide-react';

interface TrialBalanceAccount {
  id: number;
  code: string;
  name: string;
  account_type: string;
  account_nature: string;
  debit: number;
  credit: number;
}

interface TrialBalanceData {
  asOfDate: string;
  accounts: TrialBalanceAccount[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
}

export default function TrialBalancePage() {
  const [trialBalance, setTrialBalance] = useState<TrialBalanceData | null>(null);
  const [asOfDate, setAsOfDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTrialBalance();
  }, [asOfDate]);

  const fetchTrialBalance = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/reports/trial-balance?asOfDate=${asOfDate}`);
      const data = await response.json();
      setTrialBalance(data);
    } catch (error) {
      console.error('Error fetching trial balance:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (!trialBalance) return;

    // تحويل البيانات إلى CSV
    const headers = ['الكود', 'اسم الحساب', 'مدين', 'دائن'];
    const rows = trialBalance.accounts.map(acc => [
      acc.code,
      acc.name,
      acc.debit.toFixed(2),
      acc.credit.toFixed(2)
    ]);

    rows.push(['', 'الإجمالي', trialBalance.totalDebit.toFixed(2), trialBalance.totalCredit.toFixed(2)]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `trial_balance_${asOfDate}.csv`;
    link.click();
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('ar-EG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  };

  const getAccountTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      'assets': 'أصول',
      'liabilities': 'خصوم',
      'equity': 'حقوق ملكية',
      'revenue': 'إيرادات',
      'expenses': 'مصروفات'
    };
    return labels[type] || type;
  };

  const getAccountTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      'assets': 'bg-blue-100 text-blue-800',
      'liabilities': 'bg-red-100 text-red-800',
      'equity': 'bg-green-100 text-green-800',
      'revenue': 'bg-purple-100 text-purple-800',
      'expenses': 'bg-orange-100 text-orange-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="container mx-auto p-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Scale className="w-8 h-8" />
          ميزان المراجعة
        </h1>
        <div className="flex gap-2">
          <Button onClick={handleExport} variant="outline" className="flex items-center gap-2">
            <Download className="w-4 h-4" />
            تصدير
          </Button>
        </div>
      </div>

      {/* فلاتر */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-2">تاريخ التقرير</label>
              <div className="relative">
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="date"
                  value={asOfDate}
                  onChange={(e) => setAsOfDate(e.target.value)}
                  className="pr-10"
                />
              </div>
            </div>
            <Button onClick={fetchTrialBalance} disabled={loading}>
              {loading ? 'جاري التحميل...' : 'عرض التقرير'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-4 text-gray-500">جاري تحميل التقرير...</p>
            </div>
          </CardContent>
        </Card>
      ) : trialBalance ? (
        <>
          {/* معلومات التقرير */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold">ميزان المراجعة</h3>
                  <p className="text-gray-500">كتاب في: {new Date(trialBalance.asOfDate).toLocaleDateString('ar-EG')}</p>
                </div>
                <div className="flex items-center gap-2">
                  {trialBalance.isBalanced ? (
                    <span className="flex items-center gap-2 text-green-600">
                      <CheckCircle className="w-5 h-5" />
                      متزن
                    </span>
                  ) : (
                    <span className="flex items-center gap-2 text-red-600">
                      <XCircle className="w-5 h-5" />
                      غير متزن
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* جدول ميزان المراجعة */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                تفاصيل الأرصدة
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-right p-3 font-medium">الكود</th>
                      <th className="text-right p-3 font-medium">اسم الحساب</th>
                      <th className="text-right p-3 font-medium">النوع</th>
                      <th className="text-right p-3 font-medium">مدين</th>
                      <th className="text-right p-3 font-medium">دائن</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trialBalance.accounts.map((account) => (
                      <tr key={account.id} className="border-b hover:bg-gray-50">
                        <td className="p-3 font-medium">{account.code}</td>
                        <td className="p-3">{account.name}</td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getAccountTypeColor(account.account_type)}`}>
                            {getAccountTypeLabel(account.account_type)}
                          </span>
                        </td>
                        <td className="p-3 text-left font-medium">
                          {account.debit > 0 ? formatNumber(account.debit) : '-'}
                        </td>
                        <td className="p-3 text-left font-medium">
                          {account.credit > 0 ? formatNumber(account.credit) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-50 font-bold">
                      <td className="p-3" colSpan={3}>الإجمالي</td>
                      <td className="p-3 text-left text-blue-600">{formatNumber(trialBalance.totalDebit)}</td>
                      <td className="p-3 text-left text-red-600">{formatNumber(trialBalance.totalCredit)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* ملخص */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>ملخص ميزان المراجعة</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">إجمالي المدين</div>
                  <div className="text-2xl font-bold text-blue-600">{formatNumber(trialBalance.totalDebit)}</div>
                </div>
                <div className="p-4 bg-red-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">إجمالي الدائن</div>
                  <div className="text-2xl font-bold text-red-600">{formatNumber(trialBalance.totalCredit)}</div>
                </div>
                <div className="p-4 bg-green-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">الفرق</div>
                  <div className={`text-2xl font-bold ${trialBalance.isBalanced ? 'text-green-600' : 'text-red-600'}`}>
                    {formatNumber(Math.abs(trialBalance.totalDebit - trialBalance.totalCredit))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8 text-gray-500">
              <Scale className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>اختر تاريخاً لعرض ميزان المراجعة</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}