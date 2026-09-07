import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// POST /api/receipt-vouchers/[id]/post - ترحيل سند القبض
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const voucherId = parseInt(params.id);
    const body = await request.json().catch(() => ({}));
    const userId = body.userId || 1;

    const db = getDatabase();

    const voucher = db.prepare(`
      SELECT rv.*,
             c.name as customer_name,
             ca.name as cash_account_name,
             ba.name as bank_account_name
      FROM receipt_vouchers rv
      LEFT JOIN customers    c  ON rv.customer_id    = c.id
      LEFT JOIN cash_accounts ca ON rv.cash_account_id = ca.id
      LEFT JOIN bank_accounts ba ON rv.bank_account_id = ba.id
      WHERE rv.id = ?
    `).get(voucherId) as any;

    if (!voucher) {
      return NextResponse.json({ success: false, error: 'سند القبض غير موجود' }, { status: 404 });
    }
    if (voucher.status === 'posted') {
      return NextResponse.json({ success: false, error: 'السند مرحّل بالفعل' }, { status: 400 });
    }

    const postVoucher = db.transaction(() => {
      // 1. تقليل رصيد العميل (تحصيل دين)
      if (voucher.customer_id) {
        db.prepare(`
          UPDATE customers
          SET current_balance = current_balance - ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(voucher.amount, voucher.customer_id);
      }

      // 2. تحديث الخزينة أو البنك
      if (voucher.cash_account_id) {
        db.prepare(`
          UPDATE cash_accounts
          SET current_balance = current_balance + ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(voucher.amount, voucher.cash_account_id);
      } else if (voucher.bank_account_id) {
        db.prepare(`
          UPDATE bank_accounts
          SET current_balance = current_balance + ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(voucher.amount, voucher.bank_account_id);
      }

      // 3. تحديث remaining_amount في الفاتورة المرتبطة إن وُجدت
      if (voucher.reference_type === 'sales_invoice' && voucher.reference_id) {
        db.prepare(`
          UPDATE sales_invoices
          SET paid_amount      = paid_amount      + ?,
              remaining_amount = MAX(0, remaining_amount - ?),
              updated_at       = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(voucher.amount, voucher.amount, voucher.reference_id);
      }

      // 4. القيد المحاسبي
      const entryNumber = `JE-RV-${Date.now()}`;
      const accounts = db.prepare(`
        SELECT id, code FROM chart_of_accounts
        WHERE code IN ('1111','1121','1131')
      `).all() as any[];

      const acMap: Record<string, number> = {};
      accounts.forEach((a: any) => { acMap[a.code] = a.id; });

      const jr = db.prepare(`
        INSERT INTO journal_entries
          (entry_number, entry_date, description, status, total_debit, total_credit, created_by, posted_by, posted_at)
        VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).run(
        entryNumber, voucher.voucher_date,
        `سند قبض رقم ${voucher.voucher_number} - ${voucher.customer_name || ''}`,
        voucher.amount, voucher.amount, userId, userId
      );

      const jid = jr.lastInsertRowid;
      const debitAccId = voucher.cash_account_id ? acMap['1111'] : acMap['1121'];

      if (debitAccId) {
        db.prepare(`INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit) VALUES (?, ?, ?, ?, 0)`)
          .run(jid, debitAccId, `تحصيل سند قبض ${voucher.voucher_number}`, voucher.amount);
      }
      if (acMap['1131']) {
        db.prepare(`INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit) VALUES (?, ?, ?, 0, ?)`)
          .run(jid, acMap['1131'], `تسوية رصيد عميل سند قبض ${voucher.voucher_number}`, voucher.amount);
      }

      // 5. تحديث حالة السند
      db.prepare(`
        UPDATE receipt_vouchers
        SET status = 'posted', journal_entry_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(jid, voucherId);

      return jid;
    });

    const jid = postVoucher();

    return NextResponse.json({
      success: true,
      message: 'تم ترحيل سند القبض بنجاح',
      data: { journalEntryId: jid },
    });
  } catch (error) {
    console.error('خطأ في ترحيل سند القبض:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في ترحيل سند القبض: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
