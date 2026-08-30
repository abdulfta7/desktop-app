import { NextRequest, NextResponse } from 'next/server';
import { query, execute, transaction } from '@/lib/db';

// ترحيل فاتورة البيع
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const invoiceId = parseInt(params.id);
    const body = await request.json();
    const { userId } = body;

    // التحقق من حالة الفاتورة
    const currentInvoice = await query(
      'SELECT * FROM sales_invoices WHERE id = ?',
      [invoiceId]
    );

    if (currentInvoice.length === 0) {
      return NextResponse.json(
        { success: false, error: 'فاتورة البيع غير موجودة' },
        { status: 404 }
      );
    }

    if (currentInvoice[0].status === 'posted') {
      return NextResponse.json(
        { success: false, error: 'الفاتورة مرحلة بالفعل' },
        { status: 400 }
      );
    }

    const invoice = currentInvoice[0];

    // ترحيل الفاتورة باستخدام transaction
    await transaction(async () => {
      // 1. الحصول على تفاصيل الفاتورة
      const details = await query(
        'SELECT * FROM sales_invoice_details WHERE sales_invoice_id = ?',
        [invoiceId]
      );

      let totalCost = 0;

      // 2. تحديث المخزون وحساب تكلفة البضاعة المباعة
      for (const detail of details) {
        // الحصول على متوسط تكلفة الصنف الحالي
        const product = await query(
          'SELECT average_cost FROM products WHERE id = ?',
          [detail.product_id]
        );

        const unitCost = product[0]?.average_cost || 0;
        const totalItemCost = detail.quantity * unitCost;
        totalCost += totalItemCost;

        // تحديث رصيد المخزون
        const currentBalance = await query(
          'SELECT quantity FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?',
          [detail.product_id, invoice.warehouse_id]
        );

        if (currentBalance.length > 0) {
          if (currentBalance[0].quantity < detail.quantity) {
             throw new Error(`رصيد المخزن غير كافٍ للصنف رقم ${detail.product_id}. المتاح: ${currentBalance[0].quantity}, المطلوب: ${detail.quantity}`);
          }
          const newQuantity = currentBalance[0].quantity - detail.quantity;
          const newTotalCost = newQuantity * unitCost;

          execute(
            `UPDATE inventory_balance 
             SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
             WHERE product_id = ? AND warehouse_id = ?`,
            [newQuantity, newTotalCost, detail.product_id, invoice.warehouse_id]
          );
        } else {
          throw new Error(`لا يوجد رصيد مسجل للصنف رقم ${detail.product_id} في هذا المخزن`);
        }

        // تسجيل حركة المخزون
        execute(
          `INSERT INTO inventory_movements 
           (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id)
           VALUES (?, ?, 'sale', ?, ?, ?, 'sales_invoice', ?)`,
          [detail.product_id, invoice.warehouse_id, detail.quantity, unitCost, totalItemCost, invoiceId]
        );
      }

      // 3. تحديث تكلفة البضاعة المباعة في الفاتورة
      execute(
        'UPDATE sales_invoices SET cost_of_goods_sold = ? WHERE id = ?',
        [totalCost, invoiceId]
      );

      // 4. تحديث رصيد العميل والخزينة
      if (invoice.remaining_amount > 0) {
        execute(
          `UPDATE customers 
           SET current_balance = current_balance + ? 
           WHERE id = ?`,
          [invoice.remaining_amount, invoice.customer_id]
        );
      }
      
      if (invoice.paid_amount > 0) {
        // تحديث الخزينة
        execute(
          `UPDATE cash_accounts 
           SET current_balance = current_balance + ? 
           WHERE id = 1`,
          [invoice.paid_amount]
        );
        
        // إنشاء سند قبض آلي
        execute(
          `INSERT INTO receipt_vouchers (voucher_number, voucher_date, customer_id, cash_account_id, amount, payment_method, notes, status, created_by)
           VALUES (?, ?, ?, 1, ?, 'cash', ?, 'posted', ?)`,
          [`RV-${Date.now()}`, invoice.invoice_date, invoice.customer_id, invoice.paid_amount, `تحصيل دفعة لفاتورة مبيعات رقم ${invoice.invoice_number}`, userId]
        );
      }

      // 5. إنشاء القيد المحاسبي التلقائي
      // إنشاء رقم القيد
      const entryNumber = `JE-${Date.now()}`;
      
      // إنشاء القيد المحاسبي
      const journalResult = execute(
        `INSERT INTO journal_entries 
         (entry_number, entry_date, description, status, total_debit, total_credit, created_by, posted_by, posted_at)
         VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [
          entryNumber,
          invoice.invoice_date,
          `فاتورة بيع رقم ${invoice.invoice_number}`,
          invoice.total,
          invoice.total,
          userId,
          userId
        ]
      );

      const journalEntryId = journalResult.lastInsertRowid;

      // الحصول على حسابات من دليل الحسابات
      const accounts = await query(`
        SELECT id, code FROM chart_of_accounts 
        WHERE code IN ('1131', '1111', '411', '51')
      `);

      const accountMap: any = {};
      accounts.forEach((acc: any) => {
        accountMap[acc.code] = acc.id;
      });

      // إنشاء تفاصيل القيد المحاسبي
      // مدين: الخزينة (بالمبلغ المدفوع)
      if (invoice.paid_amount > 0) {
        execute(
          `INSERT INTO journal_entry_details 
           (journal_entry_id, account_id, description, debit, credit)
           VALUES (?, ?, ?, ?, 0)`,
          [journalEntryId, accountMap['1111'], `دفعة نقدية لفاتورة بيع رقم ${invoice.invoice_number}`, invoice.paid_amount]
        );
      }

      // مدين: العملاء (بالمبلغ المتبقي)
      if (invoice.remaining_amount > 0) {
        execute(
          `INSERT INTO journal_entry_details 
           (journal_entry_id, account_id, description, debit, credit)
           VALUES (?, ?, ?, ?, 0)`,
          [journalEntryId, accountMap['1131'], `متبقي فاتورة بيع رقم ${invoice.invoice_number}`, invoice.remaining_amount]
        );
      }

      // دائن: المبيعات
      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, 0, ?)`,
        [journalEntryId, accountMap['411'], `مبيعات فاتورة رقم ${invoice.invoice_number}`, invoice.subtotal]
      );

      // دائن: الضريبة
      if (invoice.tax > 0) {
        execute(
          `INSERT INTO journal_entry_details 
           (journal_entry_id, account_id, description, debit, credit)
           VALUES (?, ?, ?, 0, ?)`,
          [journalEntryId, accountMap['2121'], `ضريبة فاتورة رقم ${invoice.invoice_number}`, invoice.tax]
        );
      }

      // دائن: تكلفة البضاعة المباعة
      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, ?, 0)`,
        [journalEntryId, accountMap['51'], `تكلفة البضاعة المباعة فاتورة رقم ${invoice.invoice_number}`, totalCost]
      );

      // دائن: المخزون
      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, 0, ?)`,
        [journalEntryId, accountMap['1141'], `مخزون فاتورة رقم ${invoice.invoice_number}`, totalCost]
      );

      // 6. تحديث حالة الفاتورة
      execute(
        `UPDATE sales_invoices 
         SET status = 'posted', journal_entry_id = ? 
         WHERE id = ?`,
        [journalEntryId, invoiceId]
      );
    });

    return NextResponse.json({
      success: true,
      message: 'تم ترحيل فاتورة البيع بنجاح'
    });
  } catch (error) {
    console.error('خطأ في ترحيل فاتورة البيع:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في ترحيل فاتورة البيع' },
      { status: 500 }
    );
  }
}