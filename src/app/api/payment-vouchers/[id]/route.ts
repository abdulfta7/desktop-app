import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/payment-vouchers/[id] - الحصول على سند صرف معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const voucher = db.prepare(`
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
      WHERE pv.id = ?
    `).get(params.id);
    
    if (!voucher) {
      return NextResponse.json({ error: 'Payment voucher not found' }, { status: 404 });
    }
    
    return NextResponse.json(voucher);
  } catch (error) {
    console.error('Error fetching payment voucher:', error);
    return NextResponse.json({ error: 'Failed to fetch payment voucher' }, { status: 500 });
  }
}

// POST /api/payment-vouchers/[id]/post - ترحيل سند الصرف
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const voucher = db.prepare('SELECT * FROM payment_vouchers WHERE id = ?').get(params.id) as any;
    
    if (!voucher) {
      return NextResponse.json({ error: 'Payment voucher not found' }, { status: 404 });
    }

    if (voucher.status === 'posted') {
      return NextResponse.json({ error: 'Payment voucher already posted' }, { status: 400 });
    }

    // إنشاء القيد المحاسبي
    const entryNumber = `JE${Date.now()}`;
    const entryDate = voucher.voucher_date;
    
    let totalDebit = 0;
    let totalCredit = 0;
    const journalDetails = [];

    // مدين: المورد
    const supplierAccount = db.prepare("SELECT id FROM chart_of_accounts WHERE code = '2111'").get() as any;
    if (supplierAccount) {
      journalDetails.push({
        account_id: supplierAccount.id,
        description: `سند صرف ${voucher.voucher_number}`,
        debit: voucher.amount,
        credit: 0
      });
      totalDebit += voucher.amount;
    }

    // دائن: الخزينة أو البنك
    if (voucher.cash_account_id) {
      const cashAccount = db.prepare('SELECT * FROM cash_accounts WHERE id = ?').get(voucher.cash_account_id) as any;
      if (cashAccount && cashAccount.account_id) {
        journalDetails.push({
          account_id: cashAccount.account_id,
          description: `سند صرف ${voucher.voucher_number}`,
          debit: 0,
          credit: voucher.amount
        });
        totalCredit += voucher.amount;

        // تحديث رصيد الخزينة
        db.prepare(`
          UPDATE cash_accounts 
          SET current_balance = current_balance - ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(voucher.amount, voucher.cash_account_id);
      }
    }

    if (voucher.bank_account_id) {
      const bankAccount = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(voucher.bank_account_id) as any;
      if (bankAccount && bankAccount.account_id) {
        journalDetails.push({
          account_id: bankAccount.account_id,
          description: `سند صرف ${voucher.voucher_number}`,
          debit: 0,
          credit: voucher.amount
        });
        totalCredit += voucher.amount;

        // تحديث رصيد البنك
        db.prepare(`
          UPDATE bank_accounts 
          SET current_balance = current_balance - ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(voucher.amount, voucher.bank_account_id);
      }
    }

    // إضافة القيد المحاسبي
    const journalResult = db.prepare(`
      INSERT INTO journal_entries (entry_number, entry_date, description, status, total_debit, total_credit)
      VALUES (?, ?, ?, 'posted', ?, ?)
    `).run(entryNumber, entryDate, `سند صرف ${voucher.voucher_number}`, totalDebit, totalCredit);

    const journalEntryId = journalResult.lastInsertRowid as number;

    // إضافة تفاصيل القيد
    for (const detail of journalDetails) {
      db.prepare(`
        INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit)
        VALUES (?, ?, ?, ?, ?)
      `).run(journalEntryId, detail.account_id, detail.description, detail.debit, detail.credit);
    }

    // تحديث رصيد المورد
    db.prepare(`
      UPDATE suppliers 
      SET current_balance = current_balance - ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(voucher.amount, voucher.supplier_id);

    // تحديث حالة سند الصرف
    db.prepare(`
      UPDATE payment_vouchers 
      SET status = 'posted', journal_entry_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(journalEntryId, params.id);

    const updatedVoucher = db.prepare('SELECT * FROM payment_vouchers WHERE id = ?').get(params.id);
    
    return NextResponse.json(updatedVoucher);
  } catch (error) {
    console.error('Error posting payment voucher:', error);
    return NextResponse.json({ error: 'Failed to post payment voucher' }, { status: 500 });
  }
}

// DELETE /api/payment-vouchers/[id] - حذف سند صرف
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const voucher = db.prepare('SELECT * FROM payment_vouchers WHERE id = ?').get(params.id) as any;
    
    if (!voucher) {
      return NextResponse.json({ error: 'Payment voucher not found' }, { status: 404 });
    }

    if (voucher.status === 'posted') {
      return NextResponse.json({ error: 'Cannot delete posted payment voucher' }, { status: 400 });
    }

    db.prepare('DELETE FROM payment_vouchers WHERE id = ?').run(params.id);

    return NextResponse.json({ message: 'Payment voucher deleted successfully' });
  } catch (error) {
    console.error('Error deleting payment voucher:', error);
    return NextResponse.json({ error: 'Failed to delete payment voucher' }, { status: 500 });
  }
}