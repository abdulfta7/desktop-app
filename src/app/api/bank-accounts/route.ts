import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/bank-accounts - الحصول على جميع الحسابات البنكية
export async function GET() {
  try {
    const db = getDatabase();
    const bankAccounts = db.prepare(`
      SELECT * FROM bank_accounts 
      WHERE status = 'active' 
      ORDER BY code
    `).all();
    
    return NextResponse.json({ success: true, data: bankAccounts });
  } catch (error) {
    console.error('Error fetching bank accounts:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch bank accounts' }, { status: 500 });
  }
}

// POST /api/bank-accounts - إضافة حساب بنكي جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, bank_name, account_number, iban, account_id, opening_balance, status } = body;

    if (!code || !name) {
      return NextResponse.json({ success: false, error: 'Code and name are required' }, { status: 400 });
    }

    const db = getDatabase();
    const result = db.prepare(`
      INSERT INTO bank_accounts (code, name, bank_name, account_number, iban, account_id, opening_balance, current_balance, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(code, name, bank_name || null, account_number || null, iban || null, account_id || null, opening_balance || 0, opening_balance || 0, status || 'active');

    const newAccount = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(result.lastInsertRowid);
    
    return NextResponse.json({ success: true, data: newAccount }, { status: 201 });
  } catch (error) {
    console.error('Error creating bank account:', error);
    return NextResponse.json({ success: false, error: 'Failed to create bank account' }, { status: 500 });
  }
}