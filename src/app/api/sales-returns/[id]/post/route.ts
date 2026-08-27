import { NextRequest, NextResponse } from 'next/server';
import { query, execute, transaction } from '@/lib/db';

// ترحيل مرتجع البيع
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const returnId = parseInt(params.id);
    const body = await request.json();
    const { userId } = body;

    // التحقق من حالة المرتجع
    const currentReturn = await query(
      'SELECT * FROM sales_returns WHERE id = ?',
      [returnId]
    );

    if (currentReturn.length === 0) {
      return NextResponse.json(
        { success: false, error: 'مرتجع البيع غير موجود' },
        { status: 404 }
      );
    }

    if (currentReturn[0].status === 'posted') {
      return NextResponse.json(
        { success: false, error: 'المرتجع مرحل بالفعل' },
        { status: 400 }
      );
    }

    const returnData = currentReturn[0];

    // ترحيل المرتجع باستخدام transaction
    await transaction(async () => {
      // 1. الحصول على تفاصيل المرتجع
      const details = await query(
        'SELECT * FROM sales_return_details WHERE sales_return_id = ?',
        [returnId]
      );

      let totalReturnCost = 0;

      // 2. تحديث المخزون (إرجاع الكميات)
      for (const detail of details) {
        // الحصول على متوسط تكلفة الصنف الحالي
        const product = await query(
          'SELECT average_cost FROM products WHERE id = ?',
          [detail.product_id]
        );

        const unitCost = product[0]?.average_cost || 0;
        const totalItemCost = detail.quantity * unitCost;
        totalReturnCost += totalItemCost;

        // تحديث رصيد المخزون
        const currentBalance = await query(
          'SELECT quantity FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?',
          [detail.product_id, returnData.warehouse_id]
        );

        if (currentBalance.length > 0) {
          const newQuantity = currentBalance[0].quantity + detail.quantity;
          const newTotalCost = newQuantity * unitCost;

          execute(
            `UPDATE inventory_balance 
             SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
             WHERE product_id = ? AND warehouse_id = ?`,
            [newQuantity, newTotalCost, detail.product_id, returnData.warehouse_id]
          );
        }

        // تسجيل حركة المخزون
        execute(
          `INSERT INTO inventory_movements 
           (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id)
           VALUES (?, ?, 'sale_return', ?, ?, ?, 'sales_return', ?)`,
          [detail.product_id, returnData.warehouse_id, detail.quantity, unitCost, totalItemCost, returnId]
        );
      }

      // 3. تحديث رصيد العميل (إرجاع المبلغ)
      execute(
        `UPDATE customers 
         SET current_balance = current_balance - ? 
         WHERE id = ?`,
        [returnData.total, returnData.customer_id]
      );

      // 4. إنشاء القيد المحاسبي التلقائي (عكسي لفاتورة البيع)
      const entryNumber = `JE-${Date.now()}`;
      
      const journalResult = execute(
        `INSERT INTO journal_entries 
         (entry_number, entry_date, description, status, total_debit, total_credit, created_by, posted_by, posted_at)
         VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [
          entryNumber,
          returnData.return_date,
          `مرتجع بيع رقم ${returnData.return_number}`,
          returnData.total,
          returnData.total,
          userId,
          userId
        ]
      );

      const journalEntryId = journalResult.lastInsertRowid;

      // الحصول على حسابات من دليل الحسابات
      const accounts = await query(`
        SELECT id, code FROM chart_of_accounts 
        WHERE code IN ('1131', '1111', '411', '51', '1141')
      `);

      const accountMap: any = {};
      accounts.forEach((acc: any) => {
        accountMap[acc.code] = acc.id;
      });

      // إنشاء تفاصيل القيد المحاسبي (عكسي)
      // مدين: المبيعات (لإلغاء الإيراد)
      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, ?, 0)`,
        [journalEntryId, accountMap['411'], `إلغاء مبيعات مرتجع رقم ${returnData.return_number}`, returnData.subtotal]
      );

      // دائن: العميل (إلغاء المديونية)
      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, 0, ?)`,
        [journalEntryId, accountMap['1131'], `إلغاء مديونية مرتجع رقم ${returnData.return_number}`, returnData.total]
      );

      // دائن: تكلفة البضاعة المباعة (إلغاء التكلفة)
      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, 0, ?)`,
        [journalEntryId, accountMap['51'], `إلغاء تكلفة البضاعة مرتجع رقم ${returnData.return_number}`, totalReturnCost]
      );

      // مدين: المخزون (إرجاع المخزون)
      execute(
        `INSERT INTO journal_entry_details 
         (journal_entry_id, account_id, description, debit, credit)
         VALUES (?, ?, ?, ?, 0)`,
        [journalEntryId, accountMap['1141'], `إرجاع مخزون مرتجع رقم ${returnData.return_number}`, totalReturnCost]
      );

      // 5. تحديث حالة المرتجع
      execute(
        `UPDATE sales_returns 
         SET status = 'posted', journal_entry_id = ? 
         WHERE id = ?`,
        [journalEntryId, returnId]
      );
    });

    return NextResponse.json({
      success: true,
      message: 'تم ترحيل مرتجع البيع بنجاح'
    });
  } catch (error) {
    console.error('خطأ في ترحيل مرتجع البيع:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في ترحيل مرتجع البيع' },
      { status: 500 }
    );
  }
}