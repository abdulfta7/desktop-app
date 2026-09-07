import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// POST /api/purchase-invoices/[id]/post - ترحيل فاتورة الشراء
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const invoiceId = parseInt(params.id);
    const body = await request.json().catch(() => ({}));
    const userId = body.userId || 1;

    const db = getDatabase();

    const invoice = db.prepare(`
      SELECT pi.*, s.name as supplier_name, w.name as warehouse_name
      FROM purchase_invoices pi
      LEFT JOIN suppliers s ON pi.supplier_id = s.id
      LEFT JOIN warehouses w ON pi.warehouse_id = w.id
      WHERE pi.id = ?
    `).get(invoiceId) as any;

    if (!invoice) {
      return NextResponse.json({ success: false, error: 'فاتورة الشراء غير موجودة' }, { status: 404 });
    }
    if (invoice.status === 'posted') {
      return NextResponse.json({ success: false, error: 'الفاتورة مرحّلة بالفعل' }, { status: 400 });
    }

    const details = db.prepare(`
      SELECT pid.*, p.name as product_name, p.average_cost as current_avg_cost
      FROM purchase_invoice_details pid
      LEFT JOIN products p ON pid.product_id = p.id
      WHERE pid.purchase_invoice_id = ?
    `).all(invoiceId) as any[];

    if (!details.length) {
      return NextResponse.json({ success: false, error: 'الفاتورة لا تحتوي على أصناف' }, { status: 400 });
    }

    const postTransaction = db.transaction(() => {

      // 1. تحديث المخزون وحساب متوسط التكلفة لكل صنف
      for (const detail of details) {
        const currentBalance = db.prepare(
          'SELECT quantity, total_cost FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?'
        ).get(detail.product_id, invoice.warehouse_id) as any;

        const oldQty = currentBalance?.quantity || 0;
        const oldTotalCost = currentBalance?.total_cost || 0;
        const newQty = oldQty + detail.quantity;
        const addedCost = detail.quantity * detail.unit_price;
        const newTotalCost = oldTotalCost + addedCost;
        const newAvgCost = newQty > 0 ? newTotalCost / newQty : detail.unit_price;

        // تحديث متوسط التكلفة في الأصناف
        db.prepare('UPDATE products SET average_cost = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
          .run(newAvgCost, detail.product_id);

        // تحديث / إنشاء رصيد المخزون
        if (currentBalance) {
          db.prepare(`
            UPDATE inventory_balance
            SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
            WHERE product_id = ? AND warehouse_id = ?
          `).run(newQty, newTotalCost, detail.product_id, invoice.warehouse_id);
        } else {
          db.prepare(`
            INSERT INTO inventory_balance (product_id, warehouse_id, quantity, total_cost)
            VALUES (?, ?, ?, ?)
          `).run(detail.product_id, invoice.warehouse_id, newQty, newTotalCost);
        }

        // تسجيل حركة المخزون
        db.prepare(`
          INSERT INTO inventory_movements
            (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id)
          VALUES (?, ?, 'purchase', ?, ?, ?, 'purchase_invoice', ?)
        `).run(detail.product_id, invoice.warehouse_id, detail.quantity, detail.unit_price, addedCost, invoiceId);
      }

      // 2. تحديث رصيد المورد (المبلغ المتبقي غير المدفوع)
      const remainingAmount = invoice.remaining_amount || invoice.total;
      if (remainingAmount > 0) {
        db.prepare('UPDATE suppliers SET current_balance = current_balance + ? WHERE id = ?')
          .run(remainingAmount, invoice.supplier_id);
      }

      // 3. إنشاء القيد المحاسبي التلقائي
      const entryNumber = `JE-PI-${Date.now()}`;

      // جلب أكواد الحسابات المطلوبة
      const accountRows = db.prepare(`
        SELECT id, code FROM chart_of_accounts
        WHERE code IN ('2111','1111','1141','2121','52')
      `).all() as any[];

      const acMap: Record<string, number> = {};
      accountRows.forEach((a: any) => { acMap[a.code] = a.id; });

      // نحسب إجمالي تكلفة البضاعة (بدون ضريبة)
      const goodsCost = invoice.subtotal - (invoice.discount || 0);

      const journalResult = db.prepare(`
        INSERT INTO journal_entries
          (entry_number, entry_date, description, status, total_debit, total_credit, created_by, posted_by, posted_at)
        VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).run(
        entryNumber,
        invoice.invoice_date,
        `فاتورة شراء رقم ${invoice.invoice_number} - ${invoice.supplier_name}`,
        invoice.total,
        invoice.total,
        userId,
        userId
      );

      const journalEntryId = journalResult.lastInsertRowid;

      // مدين: حساب المخزون
      if (acMap['1141']) {
        db.prepare(`
          INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit)
          VALUES (?, ?, ?, ?, 0)
        `).run(journalEntryId, acMap['1141'],
          `بضاعة مشتراة - فاتورة ${invoice.invoice_number}`,
          goodsCost);
      }

      // مدين: ضريبة المدخلات (إن وُجدت)
      if ((invoice.tax || 0) > 0 && acMap['2121']) {
        db.prepare(`
          INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit)
          VALUES (?, ?, ?, ?, 0)
        `).run(journalEntryId, acMap['2121'],
          `ضريبة مشتريات - فاتورة ${invoice.invoice_number}`,
          invoice.tax);
      }

      // دائن: الموردون أو الخزينة
      const creditAccId = acMap['2111'] || acMap['1111'];
      if (creditAccId) {
        db.prepare(`
          INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit)
          VALUES (?, ?, ?, 0, ?)
        `).run(journalEntryId, creditAccId,
          `فاتورة شراء ${invoice.invoice_number} - ${invoice.supplier_name}`,
          invoice.total);
      }

      // 4. تحديث حالة الفاتورة
      db.prepare(`
        UPDATE purchase_invoices
        SET status = 'posted', journal_entry_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(journalEntryId, invoiceId);

      return journalEntryId;
    });

    const journalEntryId = postTransaction();

    return NextResponse.json({
      success: true,
      message: 'تم ترحيل فاتورة الشراء بنجاح وتحديث المخزون',
      data: { journalEntryId },
    });

  } catch (error) {
    console.error('خطأ في ترحيل فاتورة الشراء:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في ترحيل الفاتورة: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
