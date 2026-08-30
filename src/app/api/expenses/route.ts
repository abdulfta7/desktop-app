import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/expenses - الحصول على جميع المصروفات
export async function GET() {
  try {
    const db = getDatabase();
    const expenses = db.prepare(`
      SELECT e.*,
             et.name as expense_type_name, et.code as expense_type_code,
             ca.name as cash_account_name, ca.code as cash_account_code,
             ba.name as bank_account_name, ba.account_number as bank_account_number,
             u.full_name as created_by_name
      FROM expenses e
      LEFT JOIN expense_types et ON e.expense_type_id = et.id
      LEFT JOIN cash_accounts ca ON e.cash_account_id = ca.id
      LEFT JOIN bank_accounts ba ON e.bank_account_id = ba.id
      LEFT JOIN users u ON e.created_by = u.id
      ORDER BY e.created_at DESC
    `).all();
    
    return NextResponse.json({ success: true, data: expenses });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch expenses' }, { status: 500 });
  }
}

// POST /api/expenses - إضافة مصروف جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      code,
      expense_type_id,
      amount,
      payment_method,
      cash_account_id,
      bank_account_id,
      date,
      description,
      reference,
      notes
    } = body;

    console.log('Creating expense with data:', body);

    if (!code || !expense_type_id || !amount || !date) {
      return NextResponse.json({ 
        success: false,
        error: 'Code, expense type ID, amount, and date are required' 
      }, { status: 400 });
    }

    // جعل الحساب البنكي أو الخزينة اختياري
    const db = getDatabase();
    
    const result = db.prepare(`
      INSERT INTO expenses 
      (code, expense_type_id, amount, payment_method, cash_account_id, bank_account_id, date, description, reference, notes, status, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 1)
    `).run(code, expense_type_id, amount, payment_method || 'cash', cash_account_id || null, bank_account_id || null, date, description || null, reference || null, notes || null);

    const newExpense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(result.lastInsertRowid);
    
    return NextResponse.json({ success: true, data: newExpense }, { status: 201 });
  } catch (error) {
    console.error('Error creating expense:', error);
    return NextResponse.json({ success: false, error: 'Failed to create expense: ' + (error as Error).message }, { status: 500 });
  }
}