'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Download, Calendar, Search } from 'lucide-react';

interface Account {
  id: number;
  code: string;
  name: string;
  account_type: string;
  account_nature: string;
}

interface Movement {
  entry_number: string;
  entry_date: string;
  entry_description: string;
  detail_description: string;
  debit: number;
  credit: number;
  movement_balance: number;
  running_balance: number;
}

interface AccountStatementData {
  account: Account;
  openingBalance: number;
  movements: Movement[];
  totalDebit: number;
  totalCredit: number;
  netMovement: number;
  finalBalance: number;
  period: { startDate: string | null; endDate: string | null };
}

export default function AccountStatementPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [statement, setStatement] = useState<AccountStatementData | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const response = await fetch('/api/accounts');
      const result = await response.json();
      if (result.success) {
        setAccounts(result.data || []);
      } else {
        console.error('Error fetching accounts:', result.error);
        setAccounts([]);
      }
    } catch (error) {
      console.error('Error fetching accounts:', error);
      setAccounts([]);
    }
  };

  const fetchStatement = async () => {
    if (!selectedAccountId) return;

    setLoading(true);
    try {
      const params = new URLSearchParams({ accountId: selectedAccountId });
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(`/api/reports/account-statement?${params}`);
      const data = await response.json();
      setStatement(data);
    } catch (error) {
      console.error('Error fetching account statement:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (!statement) return;

    // تحويل البيانات إلى CSV
    const headers = ['رقم القيد', 'التاريخ', 'البيان', 'مدين', 'دائن', 'الرصيد'];
    const rows = [
      ['', '', 'الرصيد الافتتاحي', '', '', statement.openingBalance.toFixed(2)]
    ];

    statement.movements.forEach(movement => {
      rows.push([
        movement.entry_number,
        new Date(movement.entry_date).toLocaleDateString('ar-EG'),
        movement.detail_description || movement.entry_description,
        movement.debit > 0 ? movement.debit.toFixed(2) : '',
        movement.credit > 0 ? movement.credit.toFixed(2) : '',
        movement.running_balance.toFixed(2)
      ]);
    });

    rows.push(['', '', 'الإجمالي', statement.totalDebit.toFixed(2), statement.totalCredit.toFixed(2), '']);
    rows.push(['', '', 'الرصيد النهائي', '', '', statement.finalBalance.toFixed(2)]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `account_statement_${statement.account.code}_${statement.period.startDate || 'all'}.csv`;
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
          <FileText className="w-8 h-8" />
          كشف الحساب
        </h1>
        <div className="flex gap-2">
          <Button onClick={handleExport} variant="outline" className="flex items-center gap-2" disabled={!statement}>
            <Download className="w-4 h-4" />
            تصدير
          </Button>
        </div>
      </div>

      {/* فلاتر */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-2">الحساب</label>
              <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الحساب" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map(acc => (
                    <SelectItem key={acc.id} value={acc.id.toString()}>
                      {acc.code} - {acc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">من تاريخ</label>
              <div className="relative">
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="pr-10"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">إلى تاريخ</label>
              <div className="relative">
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="pr-10"
                />
              </div>
            </div>
            <Button onClick={fetchStatement} disabled={!selectedAccountId || loading}>
              {loading ? 'جاري التحميل...' : 'عرض الكشف'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-4 text-gray-500">جاري تحميل الكشف...</p>
            </div>
          </CardContent>
        </Card>
      ) : statement ? (
        <>
          {/* معلومات الحساب */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold">{statement.account.name}</h3>
                  <p className="text-gray-500">{statement.account.code}</p>
                </div>
                <div className="text-left">
                  <div className="text-sm text-gray-500">الرصيد النهائي</div>
                  <div className="text-2xl font-bold text-blue-600">{formatNumber(statement.finalBalance)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* جدول الحركات */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                حركات الحساب
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-right p-3 font-medium">رقم القيد</th>
                      <th className="text-right p-3 font-medium">التاريخ</th>
                      <th className="text-right p-3 font-medium">البيان</th>
                      <th className="text-right p-3 font-medium">مدين</th>
                      <th className="text-right p-3 font-medium">دائن</th>
                      <th className="text-right p-3 font-medium">الرصيد</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-gray-50 font-medium">
                      <td className="p-3" colSpan={3}>الرصيد الافتتاحي</td>
                      <td className="p-3 text-left">-</td>
                      <td className="p-3 text-left">-</td>
                      <td className="p-3 text-left font-bold">{formatNumber(statement.openingBalance)}</td>
                    </tr>
                    {statement.movements.map((movement, index) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="p-3 font-medium">{movement.entry_number}</td>
                        <td className="p-3">
                          {new Date(movement.entry_date).toLocaleDateString('ar-EG')}
                        </td>
                        <td className="p-3">
                          {movement.detail_description || movement.entry_description}
                        </td>
                        <td className="p-3 text-left">
                          {movement.debit > 0 ? formatNumber(movement.debit) : '-'}
                        </td>
                        <td className="p-3 text-left">
                          {movement.credit > 0 ? formatNumber(movement.credit) : '-'}
                        </td>
                        <td className="p-3 text-left font-medium">{formatNumber(movement.running_balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-blue-50 font-bold">
                      <td className="p-3" colSpan={3}>الإجمالي</td>
                      <td className="p-3 text-left text-blue-600">{formatNumber(statement.totalDebit)}</td>
                      <td className="p-3 text-left text-red-600">{formatNumber(statement.totalCredit)}</td>
                      <td className="p-3 text-left">-</td>
                    </tr>
                    <tr className="bg-green-50 font-bold">
                      <td className="p-3" colSpan={3}>الرصيد النهائي</td>
                      <td className="p-3 text-left" colSpan={2}>-</td>
                      <td className="p-3 text-left text-green-600">{formatNumber(statement.finalBalance)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* ملخص */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>ملخص الحساب</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 bg-gray-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">الرصيد الافتتاحي</div>
                  <div className="text-xl font-bold">{formatNumber(statement.openingBalance)}</div>
                </div>
                <div className="p-4 bg-blue-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">إجمالي المدين</div>
                  <div className="text-xl font-bold text-blue-600">{formatNumber(statement.totalDebit)}</div>
                </div>
                <div className="p-4 bg-red-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">إجمالي الدائن</div>
                  <div className="text-xl font-bold text-red-600">{formatNumber(statement.totalCredit)}</div>
                </div>
                <div className="p-4 bg-green-50 rounded">
                  <div className="text-sm text-gray-500 mb-1">صافي الحركة</div>
                  <div className={`text-xl font-bold ${statement.netMovement >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatNumber(statement.netMovement)}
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
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>اختر حساباً لعرض كشف الحساب</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}