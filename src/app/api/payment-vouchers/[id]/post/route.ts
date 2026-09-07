import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// POST /api/payment-vouchers/[id]/post - ترحيل سند الصرف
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
      SELECT pv.*,
             s.name  as supplier_name,
             ca.name as cash_account_name,
             ba.name as bank_account_name
      FROM payment_vouchers pv
      LEFT JOIN suppliers    s  ON pv.supplier_id    = s.id
      LEFT JOIN cash_accounts ca ON pv.cash_account_id = ca.id
      LEFT JOIN bank_accounts ba ON pv.bank_account_id = ba.id
      WHERE pv.id = ?
    `).get(voucherId) as any;

    if (!voucher) {
      return NextResponse.json({ success: false, error: 'سند الصرف غير موجود' }, { status: 404 });
    }
    if (voucher.status === 'posted') {
      return NextResponse.json({ success: false, error: 'السند مرحّل بالفعل' }, { status: 400 });
    }

    const postVoucher = db.transaction(() => {
      // 1. تقليل رصيد المورد (سداد دين)
      if (voucher.supplier_id) {
        db.prepare(`
          UPDATE suppliers
          SET current_balance = current_balance - ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(voucher.amount, voucher.supplier_id);
      }

      // 2. خصم من الخزينة أو البنك
      if (voucher.cash_account_id) {
        db.prepare(`
          UPDATE cash_accounts
          SET current_balance = current_balance - ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(voucher.amount, voucher.cash_account_id);
      } else if (voucher.bank_account_id) {
        db.prepare(`
          UPDATE bank_accounts
          SET current_balance = current_balance - ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(voucher.amount, voucher.bank_account_id);
      }

      // 3. تحديث remaining_amount في فاتورة الشراء المرتبطة إن وُجدت
      if (voucher.reference_type === 'purchase_invoice' && voucher.reference_id) {
        db.prepare(`
          UPDATE purchase_invoices
          SET paid_amount      = paid_amount      + ?,
              remaining_amount = MAX(0, remaining_amount - ?),
              updated_at       = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(voucher.amount, voucher.amount, voucher.reference_id);
      }

      // 4. القيد المحاسبي
      const entryNumber = `JE-PV-${Date.now()}`;
      const accounts = db.prepare(`
        SELECT id, code FROM chart_of_accounts
        WHERE code IN ('1111','1121','2111')
      `).all() as any[];

      const acMap: Record<string, number> = {};
      accounts.forEach((a: any) => { acMap[a.code] = a.id; });

      const jr = db.prepare(`
        INSERT INTO journal_entries
          (entry_number, entry_date, description, status, total_debit, total_credit, created_by, posted_by, posted_at)
        VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).run(
        entryNumber, voucher.voucher_date,
        `سند صرف رقم ${voucher.voucher_number} - ${voucher.supplier_name || ''}`,
        voucher.amount, voucher.amount, userId, userId
      );

      const jid = jr.lastInsertRowid;
      const creditAccId = voucher.cash_account_id ? acMap['1111'] : acMap['1121'];

      // مدين: الموردون (تقليل الدين)
      if (acMap['2111']) {
        db.prepare(`INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit) VALUES (?, ?, ?, ?, 0)`)
          .run(jid, acMap['2111'], `سداد مورد سند صرف ${voucher.voucher_number}`, voucher.amount);
      }
      // دائن: الخزينة / البنك
      if (creditAccId) {
        db.prepare(`INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit) VALUES (?, ?, ?, 0, ?)`)
          .run(jid, creditAccId, `صرف نقد سند صرف ${voucher.voucher_number}`, voucher.amount);
      }

      // 5. تحديث حالة السند
      db.prepare(`
        UPDATE payment_vouchers
        SET status = 'posted', journal_entry_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(jid, voucherId);

      return jid;
    });

    const jid = postVoucher();

    return NextResponse.json({
      success: true,
      message: 'تم ترحيل سند الصرف بنجاح',
      data: { journalEntryId: jid },
    });
  } catch (error) {
    console.error('خطأ في ترحيل سند الصرف:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في ترحيل سند الصرف: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
