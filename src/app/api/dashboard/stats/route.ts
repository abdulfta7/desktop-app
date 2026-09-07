import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db-sqlite';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'all';

    let dateFilter = '';
    let dateFilterReturns = '';
    let dateFilterExpenses = '';
    let params: any[] = [];

    if (period === 'today') {
      const today = new Date().toISOString().split('T')[0];
      dateFilter = `AND invoice_date LIKE '${today}%'`;
      dateFilterReturns = `AND return_date LIKE '${today}%'`;
      dateFilterExpenses = `AND date LIKE '${today}%'`;
    } else if (period === 'week') {
      const today = new Date();
      const firstDay = new Date(today.setDate(today.getDate() - today.getDay()));
      const startOfWeek = firstDay.toISOString().split('T')[0];
      dateFilter = `AND invoice_date >= '${startOfWeek}'`;
      dateFilterReturns = `AND return_date >= '${startOfWeek}'`;
      dateFilterExpenses = `AND date >= '${startOfWeek}'`;
    } else if (period === 'month') {
      const today = new Date();
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      const startOfMonth = firstDay.toISOString().split('T')[0];
      dateFilter = `AND invoice_date >= '${startOfMonth}'`;
      dateFilterReturns = `AND return_date >= '${startOfMonth}'`;
      dateFilterExpenses = `AND date >= '${startOfMonth}'`;
    }

    // دمج الاستعلامات الأساسية في استعلام واحد
    const basicStats = queryOne<any>(`
      SELECT 
        (SELECT COALESCE(SUM(total), 0) FROM sales_invoices WHERE status = 'posted' ${dateFilter}) as totalSales,
        (SELECT COALESCE(SUM(total), 0) FROM sales_returns WHERE status = 'posted' ${dateFilterReturns}) as totalSalesReturns,
        (SELECT COALESCE(SUM(total), 0) FROM purchase_invoices WHERE status = 'posted' ${dateFilter}) as totalPurchases,
        (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE status = 'approved' ${dateFilterExpenses}) as totalExpenses,
        (SELECT COALESCE(SUM(current_balance), 0) FROM cash_accounts) as cashBalance,
        (SELECT COALESCE(SUM(current_balance), 0) FROM bank_accounts) as bankBalance,
        (SELECT COUNT(*) FROM customers) as totalCustomers,
        (SELECT COUNT(*) FROM suppliers) as totalSuppliers,
        (SELECT COALESCE(SUM(total_cost), 0) FROM inventory_balance) as inventoryValue,
        (SELECT COALESCE(SUM(current_balance), 0) FROM customers) as customerReceivables,
        (SELECT COALESCE(SUM(current_balance), 0) FROM suppliers) as supplierPayables
    `);

    // حساب صافي الأرباح
    const netProfit = (basicStats?.totalSales ?? 0) -
      (queryOne<{ total: number }>(`SELECT COALESCE(SUM(cost_of_goods_sold), 0) as total FROM sales_invoices WHERE status = 'posted' ${dateFilter}`)?.total ?? 0) -
      (basicStats?.totalExpenses ?? 0);

    // إحصائيات الشهر الحالي
    const currentMonthStart = new Date();
    currentMonthStart.setDate(1);
    currentMonthStart.setHours(0, 0, 0, 0);
    const currentMonthDate = currentMonthStart.toISOString().split('T')[0];

    const currentMonthStats = queryOne<any>(`
      SELECT 
        (SELECT COALESCE(SUM(total), 0) FROM sales_invoices WHERE status = 'posted' AND invoice_date >= ?) as sales,
        (SELECT COALESCE(SUM(total), 0) FROM purchase_invoices WHERE status = 'posted' AND invoice_date >= ?) as purchases,
        (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE status = 'approved' AND date >= ?) as expenses
    `, [currentMonthDate, currentMonthDate, currentMonthDate]);

    // الشهر الماضي للمقارنة
    const lastMonthStart = new Date();
    lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
    lastMonthStart.setDate(1);
    lastMonthStart.setHours(0, 0, 0, 0);

    const lastMonthEnd = new Date();
    lastMonthEnd.setDate(0);
    lastMonthEnd.setHours(23, 59, 59, 999);

    const lastMonthStats = queryOne<any>(`
      SELECT 
        (SELECT COALESCE(SUM(total), 0) FROM sales_invoices WHERE status = 'posted' AND invoice_date >= ? AND invoice_date <= ?) as sales,
        (SELECT COALESCE(SUM(total), 0) FROM purchase_invoices WHERE status = 'posted' AND invoice_date >= ? AND invoice_date <= ?) as purchases,
        (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE status = 'approved' AND date >= ? AND date <= ?) as expenses
    `, [
      lastMonthStart.toISOString().split('T')[0], lastMonthEnd.toISOString().split('T')[0],
      lastMonthStart.toISOString().split('T')[0], lastMonthEnd.toISOString().split('T')[0],
      lastMonthStart.toISOString().split('T')[0], lastMonthEnd.toISOString().split('T')[0]
    ]);

    // حساب نسب التغيير
    const salesChange = lastMonthStats?.sales && lastMonthStats.sales > 0 && currentMonthStats?.sales
      ? ((currentMonthStats.sales - lastMonthStats.sales) / lastMonthStats.sales) * 100
      : 0;

    const purchasesChange = lastMonthStats?.purchases && lastMonthStats.purchases > 0 && currentMonthStats?.purchases
      ? ((currentMonthStats.purchases - lastMonthStats.purchases) / lastMonthStats.purchases) * 100
      : 0;

    const expensesChange = lastMonthStats?.expenses && lastMonthStats.expenses > 0 && currentMonthStats?.expenses
      ? ((currentMonthStats.expenses - lastMonthStats.expenses) / lastMonthStats.expenses) * 100
      : 0;

    // آخر العمليات - استعلام مبسط
    const recentOperations = query<{ id: number; type: string; date: string; amount: number; description: string }>(`
      SELECT 
        id,
        'sales' as type,
        invoice_date as date,
        total as amount,
        customer_name as description
      FROM (
        SELECT si.id, si.invoice_date, si.total, c.name as customer_name
        FROM sales_invoices si
        LEFT JOIN customers c ON si.customer_id = c.id
        WHERE si.status = 'posted'
        ORDER BY si.invoice_date DESC, si.id DESC
        LIMIT 5
      ) sales_data
      
      UNION ALL
      
      SELECT 
        id,
        'purchases' as type,
        invoice_date as date,
        total as amount,
        supplier_name as description
      FROM (
        SELECT pi.id, pi.invoice_date, pi.total, s.name as supplier_name
        FROM purchase_invoices pi
        LEFT JOIN suppliers s ON pi.supplier_id = s.id
        WHERE pi.status = 'posted'
        ORDER BY pi.invoice_date DESC, pi.id DESC
        LIMIT 5
      ) purchases_data
      
      UNION ALL
      
      SELECT 
        id,
        'expenses' as type,
        date,
        amount,
        description
      FROM (
        SELECT id, date, amount, description
        FROM expenses 
        WHERE status = 'approved'
        ORDER BY date DESC, id DESC
        LIMIT 5
      ) expenses_data
      
      ORDER BY date DESC
      LIMIT 5
    `);

    // بيانات الرسم البياني - آخر 6 أشهر
    const monthlyChartData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const monthStart = d.toISOString().split('T')[0];
      const d2 = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const monthEnd = d2.toISOString().split('T')[0];
      const label = d.toLocaleDateString('ar-EG', { month: 'short', year: '2-digit' });

      const row = queryOne<any>(`
        SELECT
          (SELECT COALESCE(SUM(total),0) FROM sales_invoices WHERE status='posted' AND invoice_date >= ? AND invoice_date <= ?) AS sales,
          (SELECT COALESCE(SUM(total),0) FROM purchase_invoices WHERE status='posted' AND invoice_date >= ? AND invoice_date <= ?) AS purchases,
          (SELECT COALESCE(SUM(amount),0) FROM expenses WHERE status='approved' AND date >= ? AND date <= ?) AS expenses
      `, [monthStart, monthEnd, monthStart, monthEnd, monthStart, monthEnd]);

      monthlyChartData.push({
        month: label,
        sales: row?.sales ?? 0,
        purchases: row?.purchases ?? 0,
        expenses: row?.expenses ?? 0,
        profit: (row?.sales ?? 0) - (row?.purchases ?? 0) - (row?.expenses ?? 0),
      });
    }

    return NextResponse.json({
      totalSales: basicStats?.totalSales ?? 0,
      totalSalesReturns: basicStats?.totalSalesReturns ?? 0,
      totalPurchases: basicStats?.totalPurchases ?? 0,
      totalExpenses: basicStats?.totalExpenses ?? 0,
      netProfit: netProfit ?? 0,
      cashBalance: basicStats?.cashBalance ?? 0,
      bankBalance: basicStats?.bankBalance ?? 0,
      totalCustomers: basicStats?.totalCustomers ?? 0,
      totalSuppliers: basicStats?.totalSuppliers ?? 0,
      inventoryValue: basicStats?.inventoryValue ?? 0,
      customerReceivables: basicStats?.customerReceivables ?? 0,
      supplierPayables: basicStats?.supplierPayables ?? 0,
      salesChange: salesChange ?? 0,
      purchasesChange: purchasesChange ?? 0,
      expensesChange: expensesChange ?? 0,
      recentOperations: recentOperations ?? [],
      monthlyChartData,
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard stats' }, { status: 500 });
  }
}