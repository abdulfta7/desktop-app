import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/reports/trial-balance - تقرير ميزان المراجعة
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

    // حساب الأرصدة لكل حساب
    const trialBalance = accounts.map(account => {
      const balances = balanceMap.get(account.id) || { debit: 0, credit: 0 };
      const journalBalance = balances.debit - balances.credit;
      const totalBalance = account.balance + journalBalance;

      let debit = 0;
      let credit = 0;

      if (account.account_nature === 'debit') {
        debit = Math.max(0, totalBalance);
        credit = Math.max(0, -totalBalance);
      } else {
        credit = Math.max(0, totalBalance);
        debit = Math.max(0, -totalBalance);
      }

      return {
        id: account.id,
        code: account.code,
        name: account.name,
        account_type: account.account_type,
        account_nature: account.account_nature,
        debit,
        credit
      };
    }).filter(account => account.debit > 0 || account.credit > 0);

    // حساب الإجماليات
    const totalDebit = trialBalance.reduce((sum, acc) => sum + acc.debit, 0);
    const totalCredit = trialBalance.reduce((sum, acc) => sum + acc.credit, 0);

    // التحقق من التوازن
    const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

    return NextResponse.json({
      asOfDate,
      accounts: trialBalance,
      totalDebit,
      totalCredit,
      isBalanced
    });
  } catch (error) {
    console.error('Error generating trial balance:', error);
    return NextResponse.json({ error: 'Failed to generate trial balance' }, { status: 500 });
  }
}