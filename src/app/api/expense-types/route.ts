import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/expense-types - الحصول على جميع أنواع المصروفات
export async function GET() {
  try {
    const db = getDatabase();
    const expenseTypes = db.prepare(`
      SELECT * FROM expense_types 
      WHERE is_active = 1 
      ORDER BY code
    `).all();
    
    return NextResponse.json({ success: true, data: expenseTypes });
  } catch (error) {
    console.error('Error fetching expense types:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch expense types' }, { status: 500 });
  }
}

// POST /api/expense-types - إضافة نوع مصروف جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, account_id } = body;

    if (!code || !name) {
      return NextResponse.json({ success: false, error: 'Code and name are required' }, { status: 400 });
    }

    const db = getDatabase();
    const result = db.prepare(`
      INSERT INTO expense_types (code, name, account_id)
      VALUES (?, ?, ?)
    `).run(code, name, account_id || null);

    const newExpenseType = db.prepare('SELECT * FROM expense_types WHERE id = ?').get(result.lastInsertRowid);
    
    return NextResponse.json({ success: true, data: newExpenseType }, { status: 201 });
  } catch (error) {
    console.error('Error creating expense type:', error);
    return NextResponse.json({ success: false, error: 'Failed to create expense type' }, { status: 500 });
  }
}