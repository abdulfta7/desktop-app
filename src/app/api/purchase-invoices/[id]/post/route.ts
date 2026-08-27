import { NextRequest, NextResponse } from 'next/server';
import { query, execute, transaction } from '@/lib/db';

// ترحيل فاتورة الشراء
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
      'SELECT * FROM purchase_invoices WHERE id = ?',
      [invoiceId]
    );

    if (currentInvoice.length === 0) {
      return NextResponse.json(
        { success: false, error: 'فاتورة الشراء غير موجودة' },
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
        'SELECT * FROM purchase_invoice_details WHERE purchase_invoice_id = ?',
        [invoiceId]
      );

      // 2. تحديث المخزون ومتوسط التكلفة
      for (const detail of details) {
        // الحصول على بيانات الصنف الحالية
        const product = await query(
          'SELECT average_cost, purchase_price FROM products WHERE id = ?',
          [detail.product_id]
        );

        const currentAverageCost = product[0]?.average_cost || 0;
        const currentQuantity = await query(
          'SELECT quantity FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?',
          [detail.product_id, invoice.warehouse_id]
        );

        const oldQuantity = currentQuantity.length > 0 ? currentQuantity[0].quantity : 0;
        const oldTotalCost = oldQuantity * currentAverageCost;
        
        const newQuantity = oldQuantity + detail.quantity;
        const newItemCost = detail.quantity * detail.unit_price;
        const newTotalCost = oldTotalCost + newItemCost;
        const newAverageCost = newQuantity > 0 ? newTotalCost / newQuantity : detail.unit_price;

        // تحديث متوسط تكلفة الصنف
        execute(
          'UPDATE products SET average_cost = ? WHERE id = ?',
          [newAverageCost, detail.product_id]
        );

        // تحديث رصيد المخزون
        if (currentQuantity.length > 0) {
          execute(
            `UPDATE inventory_balance 
             SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
             WHERE product_id = ? AND warehouse_id = ?`,
            [newQuantity, newTotalCost, detail.product_id, invoice.warehouse_id]
          );
        } else {
          execute(
            `INSERT INTO inventory_balance (product_id, warehouse_id, quantity, total_cost)
             VALUES (?, ?, ?, ?)`,
            [detail.product_id, invoice.warehouse_id, newQuantity, newTotalCost]
          );
        }

        // تسجيل حركة المخزون
        execute(
          `INSERT INTO inventory_movements 
           (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id)
           VALUES (?, ?, 'purchase', ?, ?, ?, 'purchase_invoice', ?)`,
          [detail.product_id, invoice.warehouse_id, detail.quantity, detail.unit_price, newItemCost, invoiceId]
        );
      }

      // 3. تحديث رصيد المورد
      if (invoice.remaining_amount > 0) {
        execute(
          `UPDATE suppliers 
           SET current_balance = current_balance + ? 
           WHERE id = ?`,
          [invoice.remaining_amount, invoice.supplier_id]
        );
      }

      // 4. إنشاء القيد المحاسبي التلقائي
      const entryNumber = `JE-${Date.now()}`;
      
      const journalResult = execute(
        `INSERT INTO journal_entries 
         (entry_number, entry_date, description, status, total_debit, total_credit, created_by, posted_by, posted_at)
         VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [
          entryNumber,
          invoice.invoice_date,
          `فاتورة شراء رقم ${invoice.invoice_number}`,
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
        WHERE code IN ('2111', '1111', '1141', '52')
      `);

      const accountMap: any = {};
      accounts.forEach((acc: any) => {
        accountMap[acc.code] = acc.id;
      });

      // إنشاء تفاصيل القيد المحاسبي
      // مدين: المخزون
      const totalPurchaseCost = invoice.subtotal;
      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, ?, 0)`,
        [journalEntryId, accountMap['1141'], `مخزون فاتورة شراء رقم ${invoice.invoice_number}`, totalPurchaseCost]
      );

      // دائن: الموردون (إذا لم يكن نقداً) أو الخزينة
      const creditAccountId = invoice.payment_method === 'cash' 
        ? accountMap['1111'] // الخزينة
        : accountMap['2111']; // الموردون

      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, 0, ?)`,
        [journalEntryId, creditAccountId, `فاتورة شراء رقم ${invoice.invoice_number}`, invoice.total]
      );

      // دائن: الضريبة المستحقة
      if (invoice.tax > 0) {
        execute(
          `INSERT INTO journal_entry_details 
           (journal_entry_id, account_id, description, debit, credit)
           VALUES (?, ?, ?, 0, ?)`,
          [journalEntryId, accountMap['2121'], `ضريبة فاتورة شراء رقم ${invoice.invoice_number}`, invoice.tax]
        );
      }

      // 5. تحديث حالة الفاتورة
      execute(
        `UPDATE purchase_invoices 
         SET status = 'posted', journal_entry_id = ? 
         WHERE id = ?`,
        [journalEntryId, invoiceId]
      );
    });

    return NextResponse.json({
      success: true,
      message: 'تم ترحيل فاتورة الشراء بنجاح'
    });
  } catch (error) {
    console.error('خطأ في ترحيل فاتورة الشراء:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في ترحيل فاتورة الشراء' },
      { status: 500 }
    );
  }
}