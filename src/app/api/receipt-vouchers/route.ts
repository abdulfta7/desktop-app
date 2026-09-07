import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/receipt-vouchers - الحصول على جميع سندات القبض
export async function GET() {
  try {
    const db = getDatabase();
    const receiptVouchers = db.prepare(`
      SELECT rv.*,
             c.name as customer_name, c.code as customer_code,
             ca.name as cash_account_name, ca.code as cash_account_code,
             ba.name as bank_account_name, ba.account_number as bank_account_number,
             u.full_name as created_by_name
      FROM receipt_vouchers rv
      LEFT JOIN customers c ON rv.customer_id = c.id
      LEFT JOIN cash_accounts ca ON rv.cash_account_id = ca.id
      LEFT JOIN bank_accounts ba ON rv.bank_account_id = ba.id
      LEFT JOIN users u ON rv.created_by = u.id
      ORDER BY rv.created_at DESC
    `).all();

    return NextResponse.json({ success: true, data: receiptVouchers });
  } catch (error) {
    console.error('Error fetching receipt vouchers:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch receipt vouchers' }, { status: 500 });
  }
}

// POST /api/receipt-vouchers - إضافة سند قبض جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      voucher_date,
      customer_id,
      cash_account_id,
      bank_account_id,
      amount,
      payment_method,
      reference_type,
      reference_id,
      notes
    } = body;

    if (!customer_id || !amount) {
      return NextResponse.json({
        error: 'Customer ID and amount are required'
      }, { status: 400 });
    }

    if (!cash_account_id && !bank_account_id) {
      return NextResponse.json({
        error: 'Either cash account or bank account is required'
      }, { status: 400 });
    }

    const db = getDatabase();

    // إنشاء رقم سند القبض
    const voucherNumber = `RCV${Date.now()}`;

    // إضافة سند القبض
    const result = db.prepare(`
      INSERT INTO receipt_vouchers 
      (voucher_number, voucher_date, customer_id, cash_account_id, bank_account_id, amount, payment_method, reference_type, reference_id, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')
    `).run(voucherNumber, voucher_date || new Date().toISOString().split('T')[0], customer_id, cash_account_id || null, bank_account_id || null, amount, payment_method || 'cash', reference_type || null, reference_id || null, notes || null);

    const newVoucher = db.prepare('SELECT * FROM receipt_vouchers WHERE id = ?').get(result.lastInsertRowid);

    return NextResponse.json({ success: true, message: 'تم إنشاء سند القبض بنجاح', data: newVoucher }, { status: 201 });
  } catch (error) {
    console.error('Error creating receipt voucher:', error);
    return NextResponse.json({ error: 'Failed to create receipt voucher' }, { status: 500 });
  }
}