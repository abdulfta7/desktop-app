import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db-sqlite';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    // دمج الاستعلامات الأساسية في استعلام واحد
    const basicStats = queryOne<any>(`
      SELECT 
        (SELECT COALESCE(SUM(total), 0) FROM sales_invoices WHERE status = 'posted') as totalSales,
        (SELECT COALESCE(SUM(total), 0) FROM purchase_invoices WHERE status = 'posted') as totalPurchases,
        (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE status = 'approved') as totalExpenses,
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
                     (queryOne<{ total: number }>('SELECT COALESCE(SUM(cost_of_goods_sold), 0) as total FROM sales_invoices WHERE status = \'posted\'')?.total ?? 0) - 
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

    return NextResponse.json({
      totalSales: basicStats?.totalSales ?? 0,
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
      recentOperations: recentOperations ?? []
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard stats' }, { status: 500 });
  }
}