import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/cash-accounts/[id] - الحصول على خزينة معينة
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const account = db.prepare('SELECT * FROM cash_accounts WHERE id = ?').get(params.id);
    
    if (!account) {
      return NextResponse.json({ error: 'Cash account not found' }, { status: 404 });
    }
    
    return NextResponse.json(account);
  } catch (error) {
    console.error('Error fetching cash account:', error);
    return NextResponse.json({ error: 'Failed to fetch cash account' }, { status: 500 });
  }
}

// PUT /api/cash-accounts/[id] - تحديث خزينة
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { code, name, account_id, opening_balance, status } = body;

    const db = getDatabase();
    const result = db.prepare(`
      UPDATE cash_accounts 
      SET code = ?, name = ?, account_id = ?, opening_balance = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(code, name, account_id || null, opening_balance || 0, status || 'active', params.id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Cash account not found' }, { status: 404 });
    }

    const updatedAccount = db.prepare('SELECT * FROM cash_accounts WHERE id = ?').get(params.id);
    return NextResponse.json(updatedAccount);
  } catch (error) {
    console.error('Error updating cash account:', error);
    return NextResponse.json({ error: 'Failed to update cash account' }, { status: 500 });
  }
}

// DELETE /api/cash-accounts/[id] - حذف خزينة
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    
    // التحقق من عدم وجود سندات مرتبطة
    const receiptVouchers = db.prepare('SELECT id FROM receipt_vouchers WHERE cash_account_id = ?').get(params.id);
    if (receiptVouchers) {
      return NextResponse.json({ error: 'Cannot delete cash account with receipt vouchers' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM cash_accounts WHERE id = ?').run(params.id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Cash account not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Cash account deleted successfully' });
  } catch (error) {
    console.error('Error deleting cash account:', error);
    return NextResponse.json({ error: 'Failed to delete cash account' }, { status: 500 });
  }
}