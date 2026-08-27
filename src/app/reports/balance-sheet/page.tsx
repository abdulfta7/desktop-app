'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Balance, Download, FileText, Calendar, CheckCircle, XCircle } from 'lucide-react';

interface AccountData {
  id: number;
  code: string;
  name: string;
  balance: number;
  nature: string;
}

interface BalanceSheetData {
  asOfDate: string;
  assets: {
    total: number;
    accounts: AccountData[];
  };
  liabilities: {
    total: number;
    accounts: AccountData[];
  };
  equity: {
    total: number;
    accounts: AccountData[];
  };
  netIncome: number;
  totalAssets: number;
  totalLiabilitiesAndEquity: number;
  isBalanced: boolean;
}

export default function BalanceSheetPage() {
  const [balanceSheet, setBalanceSheet] = useState<BalanceSheetData | null>(null);
  const [asOfDate, setAsOfDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchBalanceSheet();
  }, [asOfDate]);

  const fetchBalanceSheet = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/reports/balance-sheet?asOfDate=${asOfDate}`);
      const data = await response.json();
      setBalanceSheet(data);
    } catch (error) {
      console.error('Error fetching balance sheet:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (!balanceSheet) return;

    // تحويل البيانات إلى CSV
    const headers = ['القسم', 'الكود', 'اسم الحساب', 'الرصيد'];
    const rows = [];

    // الأصول
    balanceSheet.assets.accounts.forEach(acc => {
      rows.push(['الأصول', acc.code, acc.name, acc.balance.toFixed(2)]);
    });
    rows.push(['الأصول', '', 'الإجمالي', balanceSheet.assets.total.toFixed(2)]);

    // الخصوم
    balanceSheet.liabilities.accounts.forEach(acc => {
      rows.push(['الخصوم', acc.code, acc.name, acc.balance.toFixed(2)]);
    });
    rows.push(['الخصوم', '', 'الإجمالي', balanceSheet.liabilities.total.toFixed(2)]);

    // حقوق الملكية
    balanceSheet.equity.accounts.forEach(acc => {
      rows.push(['حقوق الملكية', acc.code, acc.name, acc.balance.toFixed(2)]);
    });
    rows.push(['حقوق الملكية', '', 'الإجمالي', balanceSheet.equity.total.toFixed(2)]);

    rows.push(['', '', 'إجمالي الخصوم وحقوق الملكية', balanceSheet.totalLiabilitiesAndEquity.toFixed(2)]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `balance_sheet_${asOfDate}.csv`;
    link.click();
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('ar-EG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  };

  return (
    <div className="container mx-auto p-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Balance className="w-8 h-8" />
          الميزانية العمومية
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
            <Button onClick={fetchBalanceSheet} disabled={loading}>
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
      ) : balanceSheet ? (
        <>
          {/* معلومات التقرير */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold">الميزانية العمومية</h3>
                  <p className="text-gray-500">كتاب في: {new Date(balanceSheet.asOfDate).toLocaleDateString('ar-EG')}</p>
                </div>
                <div className="flex items-center gap-2">
                  {balanceSheet.isBalanced ? (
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

          {/* الميزانية العمومية */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* الأصول */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  الأصول
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {balanceSheet.assets.accounts.map((account) => (
                    <div key={account.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <div>
                        <div className="font-medium">{account.name}</div>
                        <div className="text-sm text-gray-500">{account.code}</div>
                      </div>
                      <div className="font-medium">{formatNumber(account.balance)}</div>
                    </div>
                  ))}
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded font-bold">
                    <span>إجمالي الأصول</span>
                    <span className="text-blue-600">{formatNumber(balanceSheet.assets.total)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* الخصوم وحقوق الملكية */}
            <div className="space-y-6">
              {/* الخصوم */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    الخصوم
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {balanceSheet.liabilities.accounts.map((account) => (
                      <div key={account.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <div>
                          <div className="font-medium">{account.name}</div>
                          <div className="text-sm text-gray-500">{account.code}</div>
                        </div>
                        <div className="font-medium">{formatNumber(account.balance)}</div>
                      </div>
                    ))}
                    <div className="flex justify-between items-center p-3 bg-red-50 rounded font-bold">
                      <span>إجمالي الخصوم</span>
                      <span className="text-red-600">{formatNumber(balanceSheet.liabilities.total)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* حقوق الملكية */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    حقوق الملكية
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {balanceSheet.equity.accounts.map((account) => (
                      <div key={account.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <div>
                          <div className="font-medium">{account.name}</div>
                          <div className="text-sm text-gray-500">{account.code}</div>
                        </div>
                        <div className="font-medium">{formatNumber(account.balance)}</div>
                      </div>
                    ))}
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded font-bold">
                      <span>إجمالي حقوق الملكية</span>
                      <span className="text-green-600">{formatNumber(balanceSheet.equity.total)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* الإجمالي */}
              <Card>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-center p-3 bg-purple-50 rounded font-bold">
                    <span>إجمالي الخصوم وحقوق الملكية</span>
                    <span className="text-purple-600">{formatNumber(balanceSheet.totalLiabilitiesAndEquity)}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* ملخص */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>ملخص الميزانية العمومية</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">إجمالي الأصول</div>
                  <div className="text-2xl font-bold text-blue-600">{formatNumber(balanceSheet.totalAssets)}</div>
                </div>
                <div className="p-4 bg-red-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">إجمالي الخصوم</div>
                  <div className="text-2xl font-bold text-red-600">{formatNumber(balanceSheet.liabilities.total)}</div>
                </div>
                <div className="p-4 bg-green-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">إجمالي حقوق الملكية</div>
                  <div className="text-2xl font-bold text-green-600">{formatNumber(balanceSheet.equity.total)}</div>
                </div>
              </div>
              {balanceSheet.netIncome !== 0 && (
                <div className="mt-4 p-4 bg-yellow-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">صافي {balanceSheet.netIncome >= 0 ? 'الربح' : 'الخسارة'}</div>
                  <div className={`text-2xl font-bold ${balanceSheet.netIncome >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatNumber(balanceSheet.netIncome)}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>اختر تاريخاً لعرض الميزانية العمومية</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}