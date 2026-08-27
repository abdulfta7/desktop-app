'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layout } from '@/components/layout/layout';
import { FileText, Download, Calendar, TrendingUp, TrendingDown, DollarSign, Printer } from 'lucide-react';
import { exportToCSV, exportToExcel, exportTableToPDF } from '@/lib/export';

interface IncomeStatementData {
  startDate: string | null;
  endDate: string | null;
  salesRevenue: number;
  costOfGoodsSold: number;
  grossProfit: number;
  operatingExpenses: Array<{
    code: string;
    name: string;
    amount: number;
  }>;
  totalOperatingExpenses: number;
  otherExpenses: number;
  totalExpenses: number;
  netProfit: number;
}

export default function IncomeStatementPage() {
  const [reportData, setReportData] = useState<IncomeStatementData | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    loadReport();
  }, [startDate, endDate]);

  const loadReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(`/api/reports/income-statement?${params}`);
      const result = await response.json();
      
      if (result.success) {
        setReportData(result.data);
      }
    } catch (error) {
      console.error('خطأ في جلب قائمة الدخل:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (!reportData) return;

    const headers = ['البنود', 'المبلغ'];
    const exportData = [
      { 'البنود': 'إيرادات المبيعات', 'المبلغ': reportData.salesRevenue },
      { 'البنود': 'تكلفة البضاعة المباعة', 'المبلغ': reportData.costOfGoodsSold },
      { 'البنود': 'مجمل الربح', 'المبلغ': reportData.grossProfit },
      ...reportData.operatingExpenses.map(exp => ({
        'البنود': exp.name,
        'المبلغ': exp.amount
      })),
      { 'البنود': 'إجمالي المصروفات التشغيلية', 'المبلغ': reportData.totalOperatingExpenses },
      { 'البنود': 'مصروفات أخرى', 'المبلغ': reportData.otherExpenses },
      { 'البنود': 'إجمالي المصروفات', 'المبلغ': reportData.totalExpenses },
      { 'البنود': 'صافي الربح', 'المبلغ': reportData.netProfit }
    ];

    exportToCSV(exportData, 'income_statement', headers);
  };

  const handleExportExcel = () => {
    if (!reportData) return;

    const headers = ['البنود', 'المبلغ'];
    const exportData = [
      { 'البنود': 'إيرادات المبيعات', 'المبلغ': reportData.salesRevenue },
      { 'البنود': 'تكلفة البضاعة المباعة', 'المبلغ': reportData.costOfGoodsSold },
      { 'البنود': 'مجمل الربح', 'المبلغ': reportData.grossProfit },
      ...reportData.operatingExpenses.map(exp => ({
        'البنود': exp.name,
        'المبلغ': exp.amount
      })),
      { 'البنود': 'إجمالي المصروفات التشغيلية', 'المبلغ': reportData.totalOperatingExpenses },
      { 'البنود': 'مصروفات أخرى', 'المبلغ': reportData.otherExpenses },
      { 'البنود': 'إجمالي المصروفات', 'المبلغ': reportData.totalExpenses },
      { 'البنود': 'صافي الربح', 'المبلغ': reportData.netProfit }
    ];

    exportToExcel(exportData, 'income_statement', headers);
  };

  const handlePrint = () => {
    exportTableToPDF('income-statement-table', 'قائمة الدخل');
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
            <h1 className="text-3xl font-bold">قائمة الدخل</h1>
            <p className="text-gray-500">تقرير الأرباح والخسائر للفترة المحددة</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExportCSV}>
              <Download className="h-4 w-4 ml-2" />
              CSV
            </Button>
            <Button variant="outline" onClick={handleExportExcel}>
              <Download className="h-4 w-4 ml-2" />
              Excel
            </Button>
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="h-4 w-4 ml-2" />
              طباعة
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                تحديد الفترة
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-sm font-medium mb-2 block">من تاريخ</label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="flex-1">
                <label className="text-sm font-medium mb-2 block">إلى تاريخ</label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {reportData && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  قائمة الدخل
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div id="income-statement-table" className="space-y-4">
                  {/* الإيرادات */}
                  <div className="border-b pb-4">
                    <div className="flex justify-between items-center py-2">
                      <span className="font-medium">إجمالي المبيعات</span>
                      <span className="font-medium text-green-600">
                        {reportData.salesRevenue.toLocaleString()} ج.م
                      </span>
                    </div>
                  </div>

                  {/* تكلفة البضاعة المباعة */}
                  <div className="border-b pb-4">
                    <div className="flex justify-between items-center py-2">
                      <span className="font-medium">تكلفة البضاعة المباعة</span>
                      <span className="font-medium text-red-600">
                        {reportData.costOfGoodsSold.toLocaleString()} ج.م
                      </span>
                    </div>
                  </div>

                  {/* مجمل الربح */}
                  <div className="border-b pb-4 bg-blue-50 p-4 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-lg">مجمل الربح</span>
                      <span className={`font-bold text-lg ${reportData.grossProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {reportData.grossProfit.toLocaleString()} ج.م
                      </span>
                    </div>
                  </div>

                  {/* المصروفات التشغيلية */}
                  <div className="border-b pb-4">
                    <h3 className="font-bold mb-3">المصروفات التشغيلية</h3>
                    {reportData.operatingExpenses.map((expense) => (
                      <div key={expense.code} className="flex justify-between items-center py-2">
                        <span>{expense.name}</span>
                        <span className="text-red-600">
                          {expense.amount.toLocaleString()} ج.م
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center py-2 border-t mt-2 pt-2 font-medium">
                      <span>إجمالي المصروفات التشغيلية</span>
                      <span className="text-red-600">
                        {reportData.totalOperatingExpenses.toLocaleString()} ج.م
                      </span>
                    </div>
                  </div>

                  {/* المصروفات الأخرى */}
                  {reportData.otherExpenses > 0 && (
                    <div className="border-b pb-4">
                      <div className="flex justify-between items-center py-2">
                        <span className="font-medium">مصروفات أخرى</span>
                        <span className="text-red-600">
                          {reportData.otherExpenses.toLocaleString()} ج.م
                        </span>
                      </div>
                    </div>
                  )}

                  {/* إجمالي المصروفات */}
                  <div className="border-b pb-4">
                    <div className="flex justify-between items-center py-2 font-medium">
                      <span>إجمالي المصروفات</span>
                      <span className="text-red-600">
                        {reportData.totalExpenses.toLocaleString()} ج.م
                      </span>
                    </div>
                  </div>

                  {/* صافي الربح */}
                  <div className="bg-gradient-to-r from-green-50 to-blue-50 p-6 rounded-lg">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        {reportData.netProfit >= 0 ? (
                          <TrendingUp className="h-8 w-8 text-green-600" />
                        ) : (
                          <TrendingDown className="h-8 w-8 text-red-600" />
                        )}
                        <span className="font-bold text-xl">صافي الربح</span>
                      </div>
                      <span className={`font-bold text-2xl ${reportData.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {reportData.netProfit.toLocaleString()} ج.م
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>ملخص الأداء</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <DollarSign className="h-5 w-5 text-blue-600" />
                      <span className="text-sm text-gray-600">نسبة مجمل الربح</span>
                    </div>
                    <div className="text-2xl font-bold text-blue-600">
                      {reportData.salesRevenue > 0 
                        ? ((reportData.grossProfit / reportData.salesRevenue) * 100).toFixed(1) 
                        : 0}%
                    </div>
                  </div>
                  
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="h-5 w-5 text-green-600" />
                      <span className="text-sm text-gray-600">نسبة صافي الربح</span>
                    </div>
                    <div className="text-2xl font-bold text-green-600">
                      {reportData.salesRevenue > 0 
                        ? ((reportData.netProfit / reportData.salesRevenue) * 100).toFixed(1) 
                        : 0}%
                    </div>
                  </div>
                  
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="h-5 w-5 text-purple-600" />
                      <span className="text-sm text-gray-600">نسبة المصروفات</span>
                    </div>
                    <div className="text-2xl font-bold text-purple-600">
                      {reportData.salesRevenue > 0 
                        ? ((reportData.totalExpenses / reportData.salesRevenue) * 100).toFixed(1) 
                        : 0}%
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
}