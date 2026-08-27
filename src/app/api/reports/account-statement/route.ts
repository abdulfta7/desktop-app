import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/reports/account-statement - تقرير كشف الحساب
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const accountId = searchParams.get('accountId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    if (!accountId) {
      return NextResponse.json({ error: 'Account ID is required' }, { status: 400 });
    }

    const db = getDatabase();
    
    // الحصول على بيانات الحساب
    const account = db.prepare('SELECT * FROM chart_of_accounts WHERE id = ?').get(accountId) as any;
    
    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    // الحصول على الرصيد الافتتاحي
    const openingBalance = account.balance;

    // الحصول على القيود المحاسبية
    let query = `
      SELECT je.entry_number, je.entry_date, je.description as entry_description,
             jed.description as detail_description, jed.debit, jed.credit
      FROM journal_entry_details jed
      JOIN journal_entries je ON jed.journal_entry_id = je.id
      WHERE jed.account_id = ? AND je.status = 'posted'
    `;
    const params: any[] = [accountId];

    if (startDate) {
      query += ' AND je.entry_date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      query += ' AND je.entry_date <= ?';
      params.push(endDate);
    }

    query += ' ORDER BY je.entry_date, je.id';

    const movements = db.prepare(query).all(...params) as any[];

    // حساب الأرصدة
    let currentBalance = openingBalance;
    const movementsWithBalance = movements.map(movement => {
      const movementBalance = movement.debit - movement.credit;
      currentBalance += movementBalance;
      
      return {
        ...movement,
        movement_balance: movementBalance,
        running_balance: currentBalance
      };
    });

    // حساب الإجماليات
    const totalDebit = movements.reduce((sum, m) => sum + m.debit, 0);
    const totalCredit = movements.reduce((sum, m) => sum + m.credit, 0);
    const netMovement = totalDebit - totalCredit;
    const finalBalance = openingBalance + netMovement;

    return NextResponse.json({
      account,
      openingBalance,
      movements: movementsWithBalance,
      totalDebit,
      totalCredit,
      netMovement,
      finalBalance,
      period: { startDate, endDate }
    });
  } catch (error) {
    console.error('Error generating account statement:', error);
    return NextResponse.json({ error: 'Failed to generate account statement' }, { status: 500 });
  }
}