import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// POST /api/sales-invoices/[id]/post - ترحيل فاتورة البيع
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
      SELECT si.*, c.name as customer_name, w.name as warehouse_name
      FROM sales_invoices si
      LEFT JOIN customers c ON si.customer_id = c.id
      LEFT JOIN warehouses w ON si.warehouse_id = w.id
      WHERE si.id = ?
    `).get(invoiceId) as any;

    if (!invoice) {
      return NextResponse.json({ success: false, error: 'فاتورة البيع غير موجودة' }, { status: 404 });
    }
    if (invoice.status === 'posted') {
      return NextResponse.json({ success: false, error: 'الفاتورة مرحّلة بالفعل' }, { status: 400 });
    }

    const details = db.prepare(`
      SELECT sid.*, p.average_cost as unit_cost
      FROM sales_invoice_details sid
      LEFT JOIN products p ON sid.product_id = p.id
      WHERE sid.sales_invoice_id = ?
    `).all(invoiceId) as any[];

    if (!details.length) {
      return NextResponse.json({ success: false, error: 'الفاتورة لا تحتوي على أصناف' }, { status: 400 });
    }

    // التحقق من توفر المخزون قبل الترحيل
    for (const detail of details) {
      const bal = db.prepare(
        'SELECT quantity FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?'
      ).get(detail.product_id, invoice.warehouse_id) as any;

      const available = bal?.quantity || 0;
      if (available < detail.quantity) {
        return NextResponse.json({
          success: false,
          error: `الكمية المتاحة في المخزن غير كافية للصنف. المتاح: ${available}، المطلوب: ${detail.quantity}`,
        }, { status: 400 });
      }
    }

    const postTransaction = db.transaction(() => {
      let totalCOGS = 0;

      // 1. خصم المخزون وتسجيل الحركات
      for (const detail of details) {
        const unitCost = detail.unit_cost || 0;
        const totalItemCost = detail.quantity * unitCost;
        totalCOGS += totalItemCost;

        const bal = db.prepare(
          'SELECT quantity, total_cost FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?'
        ).get(detail.product_id, invoice.warehouse_id) as any;

        const newQty = (bal?.quantity || 0) - detail.quantity;
        const newCost = newQty * unitCost;

        db.prepare(`
          UPDATE inventory_balance
          SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
          WHERE product_id = ? AND warehouse_id = ?
        `).run(newQty, newCost, detail.product_id, invoice.warehouse_id);

        db.prepare(`
          INSERT INTO inventory_movements
            (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id)
          VALUES (?, ?, 'sale', ?, ?, ?, 'sales_invoice', ?)
        `).run(detail.product_id, invoice.warehouse_id, detail.quantity, unitCost, totalItemCost, invoiceId);
      }

      // 2. تحديث تكلفة البضاعة المباعة في الفاتورة
      db.prepare('UPDATE sales_invoices SET cost_of_goods_sold = ? WHERE id = ?')
        .run(totalCOGS, invoiceId);

      // 3. تحديث رصيد العميل (المبلغ المتبقي)
      if ((invoice.remaining_amount || 0) > 0) {
        db.prepare('UPDATE customers SET current_balance = current_balance + ? WHERE id = ?')
          .run(invoice.remaining_amount, invoice.customer_id);
      }

      // 4. تحديث رصيد الخزينة بالمبلغ المدفوع فعلاً
      if ((invoice.paid_amount || 0) > 0) {
        const cashAccount = db.prepare('SELECT id FROM cash_accounts WHERE id = 1').get();
        if (cashAccount) {
          db.prepare('UPDATE cash_accounts SET current_balance = current_balance + ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1')
            .run(invoice.paid_amount);
        } else {
          // إنشاء خزينة افتراضية إذا لم تكن موجودة
          db.prepare('INSERT INTO cash_accounts (name, account_number, current_balance, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)')
            .run('الخزينة الرئيسية', 'CA-001', invoice.paid_amount);
        }
      }

      // 5. إنشاء القيد المحاسبي
      const entryNumber = `JE-SI-${Date.now()}`;
      
      // التحقق من وجود جدول الحسابات
      const tableExists = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='chart_of_accounts'
      `).get();
      
      let journalEntryId: number | null = null;
      
      if (tableExists) {
        const accountRows = db.prepare(`
          SELECT id, code FROM chart_of_accounts
          WHERE code IN ('1131','1111','411','51','1141','2121')
        `).all() as any[];

        const acMap: Record<string, number> = {};
        accountRows.forEach((a: any) => { acMap[a.code] = a.id; });

        // التحقق من وجود جداول القيود المحاسبية
        const journalTablesExist = db.prepare(`
          SELECT name FROM sqlite_master 
          WHERE type='table' AND name IN ('journal_entries', 'journal_entry_details')
        `).all();
        
        if (journalTablesExist.length === 2) {
          const journalResult = db.prepare(`
            INSERT INTO journal_entries
              (entry_number, entry_date, description, status, total_debit, total_credit, created_by, posted_by, posted_at)
            VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, CURRENT_TIMESTAMP)
          `).run(
            entryNumber,
            invoice.invoice_date,
            `فاتورة بيع رقم ${invoice.invoice_number} - ${invoice.customer_name}`,
            invoice.total + totalCOGS,
            invoice.total + totalCOGS,
            userId, userId
          );

          const jid = journalResult.lastInsertRowid as number;

          // مدين: الخزينة (المبلغ المدفوع)
          if ((invoice.paid_amount || 0) > 0 && acMap['1111']) {
            db.prepare('INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit) VALUES (?, ?, ?, ?, 0)')
              .run(jid, acMap['1111'], `نقدية فاتورة بيع ${invoice.invoice_number}`, invoice.paid_amount);
          }
          // مدين: العملاء (المبلغ المتبقي)
          if ((invoice.remaining_amount || 0) > 0 && acMap['1131']) {
            db.prepare('INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit) VALUES (?, ?, ?, ?, 0)')
              .run(jid, acMap['1131'], `ذمم عميل فاتورة بيع ${invoice.invoice_number}`, invoice.remaining_amount);
          }
          // مدين: تكلفة البضاعة المباعة
          if (totalCOGS > 0 && acMap['51']) {
            db.prepare('INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit) VALUES (?, ?, ?, ?, 0)')
              .run(jid, acMap['51'], `تكلفة مبيعات فاتورة ${invoice.invoice_number}`, totalCOGS);
          }
          // دائن: المبيعات
          if (acMap['411']) {
            db.prepare('INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit) VALUES (?, ?, ?, 0, ?)')
              .run(jid, acMap['411'], `إيراد مبيعات فاتورة ${invoice.invoice_number}`, invoice.subtotal - (invoice.discount || 0));
          }
          // دائن: الضريبة
          if ((invoice.tax || 0) > 0 && acMap['2121']) {
            db.prepare('INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit) VALUES (?, ?, ?, 0, ?)')
              .run(jid, acMap['2121'], `ضريبة مبيعات فاتورة ${invoice.invoice_number}`, invoice.tax);
          }
          // دائن: المخزون (تكلفة البضاعة)
          if (totalCOGS > 0 && acMap['1141']) {
            db.prepare('INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit) VALUES (?, ?, ?, 0, ?)')
              .run(jid, acMap['1141'], `مخزون مباع فاتورة ${invoice.invoice_number}`, totalCOGS);
          }

          journalEntryId = jid;
        }
      }

      // 6. تحديث حالة الفاتورة
      db.prepare(`
        UPDATE sales_invoices
        SET status = 'posted', journal_entry_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(journalEntryId, invoiceId);

      return journalEntryId;
    });

    const result = postTransaction();

    return NextResponse.json({
      success: true,
      message: 'تم ترحيل فاتورة البيع بنجاح وتحديث المخزون',
      data: { journalEntryId: result },
    });

  } catch (error) {
    console.error('خطأ في ترحيل فاتورة البيع:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في ترحيل الفاتورة: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
