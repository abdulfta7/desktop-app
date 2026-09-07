import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/payment-vouchers - الحصول على جميع سندات الصرف
export async function GET() {
  try {
    const db = getDatabase();
    const paymentVouchers = db.prepare(`
      SELECT pv.*,
             s.name as supplier_name, s.code as supplier_code,
             ca.name as cash_account_name, ca.code as cash_account_code,
             ba.name as bank_account_name, ba.account_number as bank_account_number,
             u.full_name as created_by_name
      FROM payment_vouchers pv
      LEFT JOIN suppliers s ON pv.supplier_id = s.id
      LEFT JOIN cash_accounts ca ON pv.cash_account_id = ca.id
      LEFT JOIN bank_accounts ba ON pv.bank_account_id = ba.id
      LEFT JOIN users u ON pv.created_by = u.id
      ORDER BY pv.created_at DESC
    `).all();

    return NextResponse.json({ success: true, data: paymentVouchers });
  } catch (error) {
    console.error('Error fetching payment vouchers:', error);
    return NextResponse.json({ error: 'Failed to fetch payment vouchers' }, { status: 500 });
  }
}

// POST /api/payment-vouchers - إضافة سند صرف جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      voucher_date,
      supplier_id,
      cash_account_id,
      bank_account_id,
      amount,
      payment_method,
      reference_type,
      reference_id,
      notes
    } = body;

    if (!supplier_id || !amount) {
      return NextResponse.json({
        error: 'Supplier ID and amount are required'
      }, { status: 400 });
    }

    if (!cash_account_id && !bank_account_id) {
      return NextResponse.json({
        error: 'Either cash account or bank account is required'
      }, { status: 400 });
    }

    const db = getDatabase();

    // إنشاء رقم سند الصرف
    const voucherNumber = `PAY${Date.now()}`;

    // إضافة سند الصرف
    const result = db.prepare(`
      INSERT INTO payment_vouchers 
      (voucher_number, voucher_date, supplier_id, cash_account_id, bank_account_id, amount, payment_method, reference_type, reference_id, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')
    `).run(voucherNumber, voucher_date || new Date().toISOString().split('T')[0], supplier_id, cash_account_id || null, bank_account_id || null, amount, payment_method || 'cash', reference_type || null, reference_id || null, notes || null);

    const newVoucher = db.prepare('SELECT * FROM payment_vouchers WHERE id = ?').get(result.lastInsertRowid);

    return NextResponse.json({ success: true, message: 'تم إنشاء سند الصرف بنجاح', data: newVoucher }, { status: 201 });
  } catch (error) {
    console.error('Error creating payment voucher:', error);
    return NextResponse.json({ error: 'Failed to create payment voucher' }, { status: 500 });
  }
}