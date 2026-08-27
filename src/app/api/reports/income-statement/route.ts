import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// الحصول على قائمة الدخل
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    let dateFilter = '';
    const params: any[] = [];

    if (startDate && endDate) {
      dateFilter = ' AND entry_date BETWEEN ? AND ?';
      params.push(startDate, endDate);
    }

    // 1. إجمالي المبيعات
    const salesRevenue = await query(
      `SELECT COALESCE(SUM(credit), 0) as total
       FROM journal_entry_details jed
       JOIN journal_entries je ON jed.journal_entry_id = je.id
       JOIN chart_of_accounts coa ON jed.account_id = coa.id
       WHERE coa.code LIKE '41%' AND je.status = 'posted'${dateFilter}`,
      params
    );

    // 2. تكلفة البضاعة المباعة
    const costOfGoodsSold = await query(
      `SELECT COALESCE(SUM(debit), 0) as total
       FROM journal_entry_details jed
       JOIN journal_entries je ON jed.journal_entry_id = je.id
       JOIN chart_of_accounts coa ON jed.account_id = coa.id
       WHERE coa.code = '51' AND je.status = 'posted'${dateFilter}`,
      params
    );

    // 3. إجمالي المصروفات التشغيلية
    const operatingExpenses = await query(
      `SELECT coa.code, coa.name, COALESCE(SUM(jed.debit), 0) as total
       FROM journal_entry_details jed
       JOIN journal_entries je ON jed.journal_entry_id = je.id
       JOIN chart_of_accounts coa ON jed.account_id = coa.id
       WHERE coa.code LIKE '52%' AND coa.code != '51' AND je.status = 'posted'${dateFilter}
       GROUP BY coa.code, coa.name`,
      params
    );

    // 4. إجمالي المصروفات الأخرى
    const otherExpenses = await query(
      `SELECT COALESCE(SUM(debit), 0) as total
       FROM journal_entry_details jed
       JOIN journal_entries je ON jed.journal_entry_id = je.id
       JOIN chart_of_accounts coa ON jed.account_id = coa.id
       WHERE coa.code LIKE '5%' AND coa.code NOT LIKE '51%' AND coa.code NOT LIKE '52%' AND je.status = 'posted'${dateFilter}`,
      params
    );

    // حساب الإجماليات
    const totalSalesRevenue = salesRevenue[0]?.total || 0;
    const totalCostOfGoodsSold = costOfGoodsSold[0]?.total || 0;
    const grossProfit = totalSalesRevenue - totalCostOfGoodsSold;

    const totalOperatingExpenses = operatingExpenses.reduce((sum: number, exp: any) => sum + exp.total, 0);
    const totalOtherExpenses = otherExpenses[0]?.total || 0;
    const totalExpenses = totalOperatingExpenses + totalOtherExpenses;

    const netProfit = grossProfit - totalExpenses;

    return NextResponse.json({
      success: true,
      data: {
        startDate: startDate || null,
        endDate: endDate || null,
        salesRevenue: totalSalesRevenue,
        costOfGoodsSold: totalCostOfGoodsSold,
        grossProfit,
        operatingExpenses: operatingExpenses.map((exp: any) => ({
          code: exp.code,
          name: exp.name,
          amount: exp.total
        })),
        totalOperatingExpenses,
        otherExpenses: totalOtherExpenses,
        totalExpenses,
        netProfit
      }
    });
  } catch (error) {
    console.error('خطأ في جلب قائمة الدخل:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب قائمة الدخل' },
      { status: 500 }
    );
  }
}