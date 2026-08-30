const { queryOne, query } = require('./src/lib/db-sqlite.ts');
try {
  const basicStats = queryOne(`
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
  console.log('basicStats:', basicStats);
} catch(e) { console.error('Error basicStats:', e); }

try {
  const netProfitQ = queryOne('SELECT COALESCE(SUM(cost_of_goods_sold), 0) as total FROM sales_invoices WHERE status = "posted"');
  console.log('netProfitQ:', netProfitQ);
} catch(e) { console.error('Error netProfitQ:', e); }

try {
  const currentMonthStats = queryOne(`
      SELECT 
        (SELECT COALESCE(SUM(total), 0) FROM sales_invoices WHERE status = 'posted' AND invoice_date >= ?) as sales,
        (SELECT COALESCE(SUM(total), 0) FROM purchase_invoices WHERE status = 'posted' AND invoice_date >= ?) as purchases,
        (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE status = 'approved' AND date >= ?) as expenses
    `, ['2026-08-01', '2026-08-01', '2026-08-01']);
  console.log('currentMonthStats:', currentMonthStats);
} catch(e) { console.error('Error currentMonthStats:', e); }

try {
  const recentOperations = query(`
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
  console.log('recentOperations:', recentOperations);
} catch(e) { console.error('Error recentOperations:', e); }
