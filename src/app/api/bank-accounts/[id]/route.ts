import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/bank-accounts/[id] - الحصول على حساب بنكي معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const account = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(params.id);
    
    if (!account) {
      return NextResponse.json({ error: 'Bank account not found' }, { status: 404 });
    }
    
    return NextResponse.json(account);
  } catch (error) {
    console.error('Error fetching bank account:', error);
    return NextResponse.json({ error: 'Failed to fetch bank account' }, { status: 500 });
  }
}

// PUT /api/bank-accounts/[id] - تحديث حساب بنكي
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { code, name, bank_name, account_number, iban, account_id, opening_balance, status } = body;

    const db = getDatabase();
    const result = db.prepare(`
      UPDATE bank_accounts 
      SET code = ?, name = ?, bank_name = ?, account_number = ?, iban = ?, account_id = ?, opening_balance = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(code, name, bank_name || null, account_number || null, iban || null, account_id || null, opening_balance || 0, status || 'active', params.id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Bank account not found' }, { status: 404 });
    }

    const updatedAccount = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(params.id);
    return NextResponse.json(updatedAccount);
  } catch (error) {
    console.error('Error updating bank account:', error);
    return NextResponse.json({ error: 'Failed to update bank account' }, { status: 500 });
  }
}

// DELETE /api/bank-accounts/[id] - حذف حساب بنكي
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    
    // التحقق من عدم وجود سندات مرتبطة
    const receiptVouchers = db.prepare('SELECT id FROM receipt_vouchers WHERE bank_account_id = ?').get(params.id);
    const paymentVouchers = db.prepare('SELECT id FROM payment_vouchers WHERE bank_account_id = ?').get(params.id);
    
    if (receiptVouchers || paymentVouchers) {
      return NextResponse.json({ error: 'Cannot delete bank account with vouchers' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM bank_accounts WHERE id = ?').run(params.id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Bank account not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Bank account deleted successfully' });
  } catch (error) {
    console.error('Error deleting bank account:', error);
    return NextResponse.json({ error: 'Failed to delete bank account' }, { status: 500 });
  }
}