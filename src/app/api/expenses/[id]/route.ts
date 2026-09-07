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

// POST /api/expenses/[id] - اعتماد مصروف
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(params.id) as any;

    if (!expense) {
      return NextResponse.json({ success: false, error: 'المصروف غير موجود' }, { status: 404 });
    }

    if (expense.status !== 'pending') {
      return NextResponse.json({ success: false, error: 'تم معالجة هذا المصروف مسبقاً' }, { status: 400 });
    }

    // تشغيل كل العمليات داخل transaction للأمان
    const approveTransaction = db.transaction(() => {
      const entryNumber = `JE${Date.now()}`;
      const entryDate = expense.date;
      let totalDebit = 0;
      let totalCredit = 0;
      const journalDetails: { account_id: number; description: string; debit: number; credit: number }[] = [];

      // حساب نوع المصروف
      const expenseType = db.prepare('SELECT * FROM expense_types WHERE id = ?').get(expense.expense_type_id) as any;

      if (expenseType?.account_id) {
        journalDetails.push({
          account_id: expenseType.account_id,
          description: `مصروف ${expense.code}${expense.description ? ' - ' + expense.description : ''}`,
          debit: expense.amount,
          credit: 0,
        });
        totalDebit += expense.amount;
      }

      // الخزينة النقدية
      if (expense.cash_account_id) {
        const cashAccount = db.prepare('SELECT * FROM cash_accounts WHERE id = ?').get(expense.cash_account_id) as any;

        // تحديث رصيد الخزينة دائماً بغض النظر عن الحساب المحاسبي
        db.prepare(`
          UPDATE cash_accounts
          SET current_balance = current_balance - ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(expense.amount, expense.cash_account_id);

        if (cashAccount?.account_id) {
          journalDetails.push({
            account_id: cashAccount.account_id,
            description: `مصروف ${expense.code}${expense.description ? ' - ' + expense.description : ''}`,
            debit: 0,
            credit: expense.amount,
          });
          totalCredit += expense.amount;
        }
      }

      // الحساب البنكي
      if (expense.bank_account_id) {
        const bankAccount = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(expense.bank_account_id) as any;

        // تحديث رصيد البنك دائماً
        db.prepare(`
          UPDATE bank_accounts
          SET current_balance = current_balance - ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(expense.amount, expense.bank_account_id);

        if (bankAccount?.account_id) {
          journalDetails.push({
            account_id: bankAccount.account_id,
            description: `مصروف ${expense.code}${expense.description ? ' - ' + expense.description : ''}`,
            debit: 0,
            credit: expense.amount,
          });
          totalCredit += expense.amount;
        }
      }

      let journalEntryId: number | null = null;

      // إنشاء القيد المحاسبي فقط لو في تفاصيل كافية
      if (journalDetails.length >= 2) {
        const journalResult = db.prepare(`
          INSERT INTO journal_entries (entry_number, entry_date, description, status, total_debit, total_credit)
          VALUES (?, ?, ?, 'posted', ?, ?)
        `).run(entryNumber, entryDate, `مصروف ${expense.code}`, totalDebit, totalCredit);

        journalEntryId = journalResult.lastInsertRowid as number;

        for (const detail of journalDetails) {
          db.prepare(`
            INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit)
            VALUES (?, ?, ?, ?, ?)
          `).run(journalEntryId, detail.account_id, detail.description, detail.debit, detail.credit);
        }
      }

      // تحديث حالة المصروف إلى معتمد
      db.prepare(`
        UPDATE expenses
        SET status = 'approved', journal_entry_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(journalEntryId, params.id);

      return db.prepare('SELECT * FROM expenses WHERE id = ?').get(params.id);
    });

    const updatedExpense = approveTransaction();

    return NextResponse.json({ success: true, data: updatedExpense });
  } catch (error) {
    console.error('Error approving expense:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في اعتماد المصروف: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

// PUT /api/expenses/[id] - تعديل مصروف (قبل الاعتماد فقط)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(params.id) as any;

    if (!expense) {
      return NextResponse.json({ success: false, error: 'المصروف غير موجود' }, { status: 404 });
    }
    if (expense.status === 'approved') {
      return NextResponse.json({ success: false, error: 'لا يمكن تعديل مصروف معتمد' }, { status: 400 });
    }

    const body = await request.json();
    const {
      expense_type_id, amount, payment_method,
      cash_account_id, bank_account_id, date, description, reference, notes,
    } = body;

    if (amount !== undefined && parseFloat(amount) <= 0) {
      return NextResponse.json({ success: false, error: 'المبلغ يجب أن يكون أكبر من صفر' }, { status: 400 });
    }

    db.prepare(`
      UPDATE expenses SET
        expense_type_id  = ?,
        amount           = ?,
        payment_method   = ?,
        cash_account_id  = ?,
        bank_account_id  = ?,
        date             = ?,
        description      = ?,
        reference        = ?,
        notes            = ?,
        updated_at       = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      expense_type_id ?? expense.expense_type_id,
      amount !== undefined ? parseFloat(amount) : expense.amount,
      payment_method ?? expense.payment_method,
      cash_account_id !== undefined ? (cash_account_id || null) : expense.cash_account_id,
      bank_account_id !== undefined ? (bank_account_id || null) : expense.bank_account_id,
      date ?? expense.date,
      description !== undefined ? (description || null) : expense.description,
      reference !== undefined ? (reference || null) : expense.reference,
      notes !== undefined ? (notes || null) : expense.notes,
      params.id
    );

    const updated = db.prepare('SELECT * FROM expenses WHERE id = ?').get(params.id);
    return NextResponse.json({ success: true, message: 'تم تحديث المصروف بنجاح', data: updated });
  } catch (error) {
    console.error('Error updating expense:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في تحديث المصروف: ' + (error as Error).message },
      { status: 500 }
    );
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

    return NextResponse.json({ success: true, message: 'تم حذف المصروف بنجاح' });
  } catch (error) {
    console.error('Error deleting expense:', error);
    return NextResponse.json({ error: 'Failed to delete expense' }, { status: 500 });
  }
}