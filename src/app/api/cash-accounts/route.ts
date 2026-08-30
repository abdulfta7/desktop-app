import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/cash-accounts - الحصول على جميع الخزائن
export async function GET() {
  try {
    const db = getDatabase();
    const cashAccounts = db.prepare(`
      SELECT * FROM cash_accounts 
      WHERE status = 'active' 
      ORDER BY code
    `).all();
    
    return NextResponse.json({ success: true, data: cashAccounts });
  } catch (error) {
    console.error('Error fetching cash accounts:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch cash accounts' }, { status: 500 });
  }
}

// POST /api/cash-accounts - إضافة خزينة جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, account_id, opening_balance, status } = body;

    if (!code || !name) {
      return NextResponse.json({ success: false, error: 'Code and name are required' }, { status: 400 });
    }

    const db = getDatabase();
    const result = db.prepare(`
      INSERT INTO cash_accounts (code, name, account_id, opening_balance, current_balance, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(code, name, account_id || null, opening_balance || 0, opening_balance || 0, status || 'active');

    const newAccount = db.prepare('SELECT * FROM cash_accounts WHERE id = ?').get(result.lastInsertRowid);
    
    return NextResponse.json({ success: true, data: newAccount }, { status: 201 });
  } catch (error) {
    console.error('Error creating cash account:', error);
    return NextResponse.json({ success: false, error: 'Failed to create cash account' }, { status: 500 });
  }
}