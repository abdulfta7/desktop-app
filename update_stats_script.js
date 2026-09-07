const fs = require('fs');
const path = require('path');
const statsRoutePath = path.join(process.cwd(), 'src/app/api/dashboard/stats/route.ts');
let content = fs.readFileSync(statsRoutePath, 'utf8');

// Modify the GET function to receive request
content = content.replace('export async function GET() {', 'export async function GET(request: Request) {');

// Add period extraction and date filter logic
const dateFilterLogic = `
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'all';
    
    let dateFilter = '';
    let dateFilterExpenses = '';
    let params: any[] = [];
    
    if (period === 'today') {
      const today = new Date().toISOString().split('T')[0];
      dateFilter = 'AND invoice_date = ?';
      dateFilterExpenses = 'AND date = ?';
      params = [today, today, today, today]; // For sales, purchases, returns, expenses
    } else if (period === 'week') {
      const today = new Date();
      const firstDay = new Date(today.setDate(today.getDate() - today.getDay()));
      const startOfWeek = firstDay.toISOString().split('T')[0];
      dateFilter = 'AND invoice_date >= ?';
      dateFilterExpenses = 'AND date >= ?';
      params = [startOfWeek, startOfWeek, startOfWeek, startOfWeek];
    } else if (period === 'month') {
      const today = new Date();
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      const startOfMonth = firstDay.toISOString().split('T')[0];
      dateFilter = 'AND invoice_date >= ?';
      dateFilterExpenses = 'AND date >= ?';
      params = [startOfMonth, startOfMonth, startOfMonth, startOfMonth];
    }
`;

content = content.replace('try {', 'try {' + dateFilterLogic);

// Modify basicStats query
const basicStatsQuery = `
    const basicStats = queryOne<any>(\`
      SELECT 
        (SELECT COALESCE(SUM(total), 0) FROM sales_invoices WHERE status = 'posted' \${dateFilter}) as totalSales,
        (SELECT COALESCE(SUM(total), 0) FROM sales_returns WHERE status = 'posted' \${dateFilter}) as totalSalesReturns,
        (SELECT COALESCE(SUM(total), 0) FROM purchase_invoices WHERE status = 'posted' \${dateFilter}) as totalPurchases,
        (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE status = 'approved' \${dateFilterExpenses}) as totalExpenses,
        (SELECT COALESCE(SUM(current_balance), 0) FROM cash_accounts) as cashBalance,
        (SELECT COALESCE(SUM(current_balance), 0) FROM bank_accounts) as bankBalance,
        (SELECT COUNT(*) FROM customers) as totalCustomers,
        (SELECT COUNT(*) FROM suppliers) as totalSuppliers,
        (SELECT COALESCE(SUM(total_cost), 0) FROM inventory_balance) as inventoryValue,
        (SELECT COALESCE(SUM(current_balance), 0) FROM customers) as customerReceivables,
        (SELECT COALESCE(SUM(current_balance), 0) FROM suppliers) as supplierPayables
    \`, params);
`;

content = content.replace(/const basicStats = queryOne<any>\([\s\S]*?\n    \);/, basicStatsQuery.trim());

// Add totalSalesReturns to NextResponse
content = content.replace('totalSales: basicStats?.totalSales ?? 0,', 'totalSales: basicStats?.totalSales ?? 0,\n      totalSalesReturns: basicStats?.totalSalesReturns ?? 0,');

fs.writeFileSync(statsRoutePath, content);
