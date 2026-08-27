import { NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db-sqlite';

export async function GET() {
  try {
    // إجمالي المبيعات
    const totalSales = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(total), 0) as total 
      FROM sales_invoices 
      WHERE status = 'posted'
    `);

    // إجمالي المشتريات
    const totalPurchases = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(total), 0) as total 
      FROM purchase_invoices 
      WHERE status = 'posted'
    `);

    // إجمالي المصروفات
    const totalExpenses = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM expenses 
      WHERE status = 'approved'
    `);

    // صافي الأرباح (المبيعات - تكلفة البضاعة المباعة - المصروفات)
    const netProfit = queryOne<{ total: number }>(`
      SELECT 
        (COALESCE((SELECT SUM(total_amount) FROM sales_invoices WHERE status = 'posted'), 0) -
         COALESCE((SELECT SUM(cost_of_goods_sold) FROM sales_invoices WHERE status = 'posted'), 0) -
         COALESCE((SELECT SUM(amount) FROM expenses WHERE status = 'approved'), 0)) as total
    `);

    // رصيد الخزينة
    const cashBalance = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(current_balance), 0) as total 
      FROM cash_accounts
    `);

    // رصيد البنوك
    const bankBalance = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(current_balance), 0) as total 
      FROM bank_accounts
    `);

    // إجمالي العملاء
    const totalCustomers = queryOne<{ count: number }>(`
      SELECT COUNT(*) as count FROM customers
    `);

    // إجمالي الموردين
    const totalSuppliers = queryOne<{ count: number }>(`
      SELECT COUNT(*) as count FROM suppliers
    `);

    // قيمة المخزون
    const inventoryValue = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(quantity * unit_cost), 0) as total 
      FROM inventory_balance
    `);

    // المبالغ المستحقة على العملاء
    const customerReceivables = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(current_balance), 0) as total 
      FROM customers
    `);

    // المبالغ المستحقة للموردين
    const supplierPayables = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(current_balance), 0) as total 
      FROM suppliers
    `);

    // إحصائيات الشهر الحالي
    const currentMonthStart = new Date();
    currentMonthStart.setDate(1);
    currentMonthStart.setHours(0, 0, 0, 0);
    
    const currentMonthSales = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(total), 0) as total 
      FROM sales_invoices 
      WHERE status = 'posted' AND invoice_date >= ?
    `, [currentMonthStart.toISOString().split('T')[0]]);

    const currentMonthPurchases = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(total), 0) as total 
      FROM purchase_invoices 
      WHERE status = 'posted' AND invoice_date >= ?
    `, [currentMonthStart.toISOString().split('T')[0]]);

    const currentMonthExpenses = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM expenses 
      WHERE status = 'approved' AND date >= ?
    `, [currentMonthStart.toISOString().split('T')[0]]);

    // الشهر الماضي للمقارنة
    const lastMonthStart = new Date();
    lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
    lastMonthStart.setDate(1);
    lastMonthStart.setHours(0, 0, 0, 0);
    
    const lastMonthEnd = new Date();
    lastMonthEnd.setDate(0);
    lastMonthEnd.setHours(23, 59, 59, 999);

    const lastMonthSales = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(total), 0) as total 
      FROM sales_invoices 
      WHERE status = 'posted' AND invoice_date >= ? AND invoice_date <= ?
    `, [lastMonthStart.toISOString().split('T')[0], lastMonthEnd.toISOString().split('T')[0]]);

    const lastMonthPurchases = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(total), 0) as total 
      FROM purchase_invoices 
      WHERE status = 'posted' AND invoice_date >= ? AND invoice_date <= ?
    `, [lastMonthStart.toISOString().split('T')[0], lastMonthEnd.toISOString().split('T')[0]]);

    const lastMonthExpenses = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM expenses 
      WHERE status = 'approved' AND date >= ? AND date <= ?
    `, [lastMonthStart.toISOString().split('T')[0], lastMonthEnd.toISOString().split('T')[0]]);

    // حساب نسب التغيير
    const salesChange = lastMonthSales.total > 0 
      ? ((currentMonthSales.total - lastMonthSales.total) / lastMonthSales.total) * 100 
      : 0;

    const purchasesChange = lastMonthPurchases.total > 0 
      ? ((currentMonthPurchases.total - lastMonthPurchases.total) / lastMonthPurchases.total) * 100 
      : 0;

    const expensesChange = lastMonthExpenses.total > 0 
      ? ((currentMonthExpenses.total - lastMonthExpenses.total) / lastMonthExpenses.total) * 100 
      : 0;

    // آخر العمليات
    const recentOperations = query<{ id: number; type: string; date: string; amount: number; description: string }>(`
      SELECT 
        id,
        'sales' as type,
        invoice_date as date,
        total as amount,
        (SELECT name FROM customers WHERE id = sales_invoices.customer_id) as description
      FROM sales_invoices 
      WHERE status = 'posted'
      ORDER BY invoice_date DESC, id DESC
      LIMIT 5
      
      UNION ALL
      
      SELECT 
        id,
        'purchases' as type,
        invoice_date as date,
        total as amount,
        (SELECT name FROM suppliers WHERE id = purchase_invoices.supplier_id) as description
      FROM purchase_invoices 
      WHERE status = 'posted'
      ORDER BY invoice_date DESC, id DESC
      LIMIT 5
      
      UNION ALL
      
      SELECT 
        id,
        'expenses' as type,
        date,
        amount,
        description
      FROM expenses 
      WHERE status = 'approved'
      ORDER BY date DESC, id DESC
      LIMIT 5
      
      ORDER BY date DESC
      LIMIT 5
    `);

    return NextResponse.json({
      totalSales: totalSales?.total ?? 0,
      totalPurchases: totalPurchases?.total ?? 0,
      totalExpenses: totalExpenses?.total ?? 0,
      netProfit: netProfit?.total ?? 0,
      cashBalance: cashBalance?.total ?? 0,
      bankBalance: bankBalance?.total ?? 0,
      totalCustomers: totalCustomers?.count ?? 0,
      totalSuppliers: totalSuppliers?.count ?? 0,
      inventoryValue: inventoryValue?.total ?? 0,
      customerReceivables: customerReceivables?.total ?? 0,
      supplierPayables: supplierPayables?.total ?? 0,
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