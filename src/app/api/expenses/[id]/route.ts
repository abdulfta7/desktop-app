import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/expenses/[id] - الحصول على مصروف معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const expense = db.prepare(`
      SELECT e.*,
             et.name as expense_type_name, et.code as expense_type_code, et.account_id as expense_account_id,
             ca.name as cash_account_name, ca.code as cash_account_code, ca.account_id as cash_chart_account_id,
             ba.name as bank_account_name, ba.account_number as bank_account_number, ba.account_id as bank_chart_account_id,
             u.full_name as created_by_name
      FROM expenses e
      LEFT JOIN expense_types et ON e.expense_type_id = et.id
      LEFT JOIN cash_accounts ca ON e.cash_account_id = ca.id
      LEFT JOIN bank_accounts ba ON e.bank_account_id = ba.id
      LEFT JOIN users u ON e.created_by = u.id
      WHERE e.id = ?
    `).get(params.id);
    
    if (!expense) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }
    
    return NextResponse.json(expense);
  } catch (error) {
    console.error('Error fetching expense:', error);
    return NextResponse.json({ error: 'Failed to fetch expense' }, { status: 500 });
  }
}

// POST /api/expenses/[id]/approve - اعتماد مصروف
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(params.id) as any;
    
    if (!expense) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }

    if (expense.status !== 'pending') {
      return NextResponse.json({ error: 'Expense already processed' }, { status: 400 });
    }

    // إنشاء القيد المحاسبي
    const entryNumber = `JE${Date.now()}`;
    const entryDate = expense.date;
    
    let totalDebit = 0;
    let totalCredit = 0;
    const journalDetails = [];

    // الحصول على حساب المصروف
    const expenseType = db.prepare('SELECT * FROM expense_types WHERE id = ?').get(expense.expense_type_id) as any;
    const expenseAccountId = expenseType?.account_id;

    if (expenseAccountId) {
      // مدين: حساب المصروف
      journalDetails.push({
        account_id: expenseAccountId,
        description: `مصروف ${expense.code} - ${expense.description || ''}`,
        debit: expense.amount,
        credit: 0
      });
      totalDebit += expense.amount;
    }

    // دائن: الخزينة أو البنك
    if (expense.cash_account_id) {
      const cashAccount = db.prepare('SELECT * FROM cash_accounts WHERE id = ?').get(expense.cash_account_id) as any;
      if (cashAccount && cashAccount.account_id) {
        journalDetails.push({
          account_id: cashAccount.account_id,
          description: `مصروف ${expense.code} - ${expense.description || ''}`,
          debit: 0,
          credit: expense.amount
        });
        totalCredit += expense.amount;

        // تحديث رصيد الخزينة
        db.prepare(`
          UPDATE cash_accounts 
          SET current_balance = current_balance - ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(expense.amount, expense.cash_account_id);
      }
    }

    if (expense.bank_account_id) {
      const bankAccount = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(expense.bank_account_id) as any;
      if (bankAccount && bankAccount.account_id) {
        journalDetails.push({
          account_id: bankAccount.account_id,
          description: `مصروف ${expense.code} - ${expense.description || ''}`,
          debit: 0,
          credit: expense.amount
        });
        totalCredit += expense.amount;

        // تحديث رصيد البنك
        db.prepare(`
          UPDATE bank_accounts 
          SET current_balance = current_balance - ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(expense.amount, expense.bank_account_id);
      }
    }

    // إضافة القيد المحاسبي
    const journalResult = db.prepare(`
      INSERT INTO journal_entries (entry_number, entry_date, description, status, total_debit, total_credit)
      VALUES (?, ?, ?, 'posted', ?, ?)
    `).run(entryNumber, entryDate, `مصروف ${expense.code}`, totalDebit, totalCredit);

    const journalEntryId = journalResult.lastInsertRowid as number;

    // إضافة تفاصيل القيد
    for (const detail of journalDetails) {
      db.prepare(`
        INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit)
        VALUES (?, ?, ?, ?, ?)
      `).run(journalEntryId, detail.account_id, detail.description, detail.debit, detail.credit);
    }

    // تحديث حالة المصروف
    db.prepare(`
      UPDATE expenses 
      SET status = 'approved', journal_entry_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(journalEntryId, params.id);

    const updatedExpense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(params.id);
    
    return NextResponse.json(updatedExpense);
  } catch (error) {
    console.error('Error approving expense:', error);
    return NextResponse.json({ error: 'Failed to approve expense' }, { status: 500 });
  }
}

// DELETE /api/expenses/[id] - حذف مصروف
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(params.id) as any;
    
    if (!expense) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }

    if (expense.status === 'approved') {
      return NextResponse.json({ error: 'Cannot delete approved expense' }, { status: 400 });
    }

    db.prepare('DELETE FROM expenses WHERE id = ?').run(params.id);

    return NextResponse.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Error deleting expense:', error);
    return NextResponse.json({ error: 'Failed to delete expense' }, { status: 500 });
  }
}