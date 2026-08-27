import { NextRequest, NextResponse } from 'next/server';
import { query, execute, transaction } from '@/lib/db';

// ترحيل سند القبض
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const voucherId = parseInt(params.id);
    const body = await request.json();
    const { userId } = body;

    // التحقق من حالة السند
    const currentVoucher = await query(
      'SELECT * FROM receipt_vouchers WHERE id = ?',
      [voucherId]
    );

    if (currentVoucher.length === 0) {
      return NextResponse.json(
        { success: false, error: 'سند القبض غير موجود' },
        { status: 404 }
      );
    }

    if (currentVoucher[0].status === 'posted') {
      return NextResponse.json(
        { success: false, error: 'السند مرحل بالفعل' },
        { status: 400 }
      );
    }

    const voucherData = currentVoucher[0];

    // ترحيل السند باستخدام transaction
    await transaction(async () => {
      // 1. تحديث رصيد العميل (تقليل المديونية)
      execute(
        `UPDATE customers 
         SET current_balance = current_balance - ? 
         WHERE id = ?`,
        [voucherData.amount, voucherData.customer_id]
      );

      // 2. تحديث حساب الخزينة أو البنك
      if (voucherData.payment_method === 'cash' && voucherData.cash_account_id) {
        execute(
          `UPDATE cash_accounts 
           SET current_balance = current_balance + ? 
           WHERE id = ?`,
          [voucherData.amount, voucherData.cash_account_id]
        );
      } else if (voucherData.payment_method === 'bank' && voucherData.bank_account_id) {
        execute(
          `UPDATE bank_accounts 
           SET current_balance = current_balance + ? 
           WHERE id = ?`,
          [voucherData.amount, voucherData.bank_account_id]
        );
      }

      // 3. إنشاء القيد المحاسبي التلقائي
      const entryNumber = `JE-${Date.now()}`;
      
      const journalResult = execute(
        `INSERT INTO journal_entries 
         (entry_number, entry_date, description, status, total_debit, total_credit, created_by, posted_by, posted_at)
         VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [
          entryNumber,
          voucherData.voucher_date,
          `سند قبض رقم ${voucherData.voucher_number}`,
          voucherData.amount,
          voucherData.amount,
          userId,
          userId
        ]
      );

      const journalEntryId = journalResult.lastInsertRowid;

      // الحصول على حسابات من دليل الحسابات
      const accounts = await query(`
        SELECT id, code FROM chart_of_accounts 
        WHERE code IN ('1111', '1121', '1131')
      `);

      const accountMap: any = {};
      accounts.forEach((acc: any) => {
        accountMap[acc.code] = acc.id;
      });

      // تحديد حساب الدفع
      const debitAccountId = voucherData.payment_method === 'cash' 
        ? accountMap['1111'] // الخزينة
        : accountMap['1121']; // البنك

      // إنشاء تفاصيل القيد المحاسبي
      // مدين: الخزينة أو البنك
      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, ?, 0)`,
        [journalEntryId, debitAccountId, `إيداع نقد سند قبض رقم ${voucherData.voucher_number}`, voucherData.amount]
      );

      // دائن: العميل
      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, 0, ?)`,
        [journalEntryId, accountMap['1131'], `سداد ديون سند قبض رقم ${voucherData.voucher_number}`, voucherData.amount]
      );

      // 4. تحديث حالة السند
      execute(
        `UPDATE receipt_vouchers 
         SET status = 'posted', journal_entry_id = ? 
         WHERE id = ?`,
        [journalEntryId, voucherId]
      );
    });

    return NextResponse.json({
      success: true,
      message: 'تم ترحيل سند القبض بنجاح'
    });
  } catch (error) {
    console.error('خطأ في ترحيل سند القبض:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في ترحيل سند القبض' },
      { status: 500 }
    );
  }
}