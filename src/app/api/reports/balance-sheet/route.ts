import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/reports/balance-sheet - تقرير الميزانية العمومية
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const asOfDate = searchParams.get('asOfDate') || new Date().toISOString().split('T')[0];

    const db = getDatabase();
    
    // الحصول على جميع الحسابات النشطة
    const accounts = db.prepare(`
      SELECT * FROM chart_of_accounts 
      WHERE is_active = 1 
      ORDER BY code
    `).all() as any[];

    // تجميع الأرصدة حسب نوع الحساب
    const assets = { total: 0, accounts: [] as any[] };
    const liabilities = { total: 0, accounts: [] as any[] };
    const equity = { total: 0, accounts: [] as any[] };

    // حساب الأرصدة من القيود المحاسبية
    const debitBalances = db.prepare(`
      SELECT account_id, SUM(debit) as total_debit
      FROM journal_entry_details
      WHERE journal_entry_id IN (
        SELECT id FROM journal_entries WHERE status = 'posted' AND entry_date <= ?
      )
      GROUP BY account_id
    `).all(asOfDate) as any[];

    const creditBalances = db.prepare(`
      SELECT account_id, SUM(credit) as total_credit
      FROM journal_entry_details
      WHERE journal_entry_id IN (
        SELECT id FROM journal_entries WHERE status = 'posted' AND entry_date <= ?
      )
      GROUP BY account_id
    `).all(asOfDate) as any[];

    // إنشاء خريطة للأرصدة
    const balanceMap = new Map<number, { debit: number; credit: number }>();
    
    debitBalances.forEach(row => {
      if (!balanceMap.has(row.account_id)) {
        balanceMap.set(row.account_id, { debit: 0, credit: 0 });
      }
      balanceMap.get(row.account_id)!.debit = row.total_debit;
    });

    creditBalances.forEach(row => {
      if (!balanceMap.has(row.account_id)) {
        balanceMap.set(row.account_id, { debit: 0, credit: 0 });
      }
      balanceMap.get(row.account_id)!.credit = row.total_credit;
    });

    // توزيع الحسابات حسب النوع وحساب الأرصدة
    accounts.forEach(account => {
      const balances = balanceMap.get(account.id) || { debit: 0, credit: 0 };
      const journalBalance = balances.debit - balances.credit;
      const totalBalance = account.balance + journalBalance;

      // تجاهل الحسابات برصيد صفر
      if (totalBalance === 0) return;

      const accountData = {
        id: account.id,
        code: account.code,
        name: account.name,
        balance: Math.abs(totalBalance),
        nature: account.account_nature
      };

      if (account.account_type === 'assets') {
        assets.accounts.push(accountData);
        assets.total += Math.abs(totalBalance);
      } else if (account.account_type === 'liabilities') {
        liabilities.accounts.push(accountData);
        liabilities.total += Math.abs(totalBalance);
      } else if (account.account_type === 'equity') {
        equity.accounts.push(accountData);
        equity.total += Math.abs(totalBalance);
      }
    });

    // حساب صافي الربح/الخسارة من قائمة الدخل
    const revenueBalance = db.prepare(`
      SELECT COALESCE(SUM(credit - debit), 0) as balance
      FROM journal_entry_details jed
      JOIN journal_entries je ON jed.journal_entry_id = je.id
      JOIN chart_of_accounts coa ON jed.account_id = coa.id
      WHERE je.status = 'posted' 
        AND je.entry_date <= ?
        AND coa.account_type = 'revenue'
    `).get(asOfDate) as any;

    const expenseBalance = db.prepare(`
      SELECT COALESCE(SUM(debit - credit), 0) as balance
      FROM journal_entry_details jed
      JOIN journal_entries je ON jed.journal_entry_id = je.id
      JOIN chart_of_accounts coa ON jed.account_id = coa.id
      WHERE je.status = 'posted' 
        AND je.entry_date <= ?
        AND coa.account_type = 'expenses'
    `).get(asOfDate) as any;

    const netIncome = (revenueBalance?.balance || 0) - (expenseBalance?.balance || 0);

    // إضافة صافي الربح/الخسارة لحقوق الملكية
    if (netIncome !== 0) {
      equity.accounts.push({
        id: 0,
        code: '33',
        name: netIncome >= 0 ? 'صافي الربح' : 'صافي الخسارة',
        balance: Math.abs(netIncome),
        nature: 'credit'
      });
      equity.total += Math.abs(netIncome);
    }

    const totalAssets = assets.total;
    const totalLiabilitiesAndEquity = liabilities.total + equity.total;

    return NextResponse.json({
      asOfDate,
      assets,
      liabilities,
      equity,
      netIncome,
      totalAssets,
      totalLiabilitiesAndEquity,
      isBalanced: Math.abs(totalAssets - totalLiabilitiesAndEquity) < 0.01
    });
  } catch (error) {
    console.error('Error generating balance sheet:', error);
    return NextResponse.json({ error: 'Failed to generate balance sheet' }, { status: 500 });
  }
}