import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/sales-returns/[id] - الحصول على مرتجع بيع معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const salesReturn = db.prepare(`
      SELECT sr.*,
             c.name as customer_name, c.code as customer_code,
             w.name as warehouse_name, w.code as warehouse_code,
             si.invoice_number as sales_invoice_number,
             u.full_name as created_by_name
      FROM sales_returns sr
      LEFT JOIN customers c ON sr.customer_id = c.id
      LEFT JOIN warehouses w ON sr.warehouse_id = w.id
      LEFT JOIN sales_invoices si ON sr.sales_invoice_id = si.id
      LEFT JOIN users u ON sr.created_by = u.id
      WHERE sr.id = ?
    `).get(params.id);
    
    if (!salesReturn) {
      return NextResponse.json({ error: 'Sales return not found' }, { status: 404 });
    }

    // الحصول على التفاصيل
    const details = db.prepare(`
      SELECT srd.*,
             p.name as product_name, p.code as product_code
      FROM sales_return_details srd
      LEFT JOIN products p ON srd.product_id = p.id
      WHERE srd.sales_return_id = ?
    `).all(params.id);
    
    return NextResponse.json({ ...salesReturn, details });
  } catch (error) {
    console.error('Error fetching sales return:', error);
    return NextResponse.json({ error: 'Failed to fetch sales return' }, { status: 500 });
  }
}

// POST /api/sales-returns/[id]/post - ترحيل مرتجع البيع
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const salesReturn = db.prepare('SELECT * FROM sales_returns WHERE id = ?').get(params.id) as any;
    
    if (!salesReturn) {
      return NextResponse.json({ error: 'Sales return not found' }, { status: 404 });
    }

    if (salesReturn.status === 'posted') {
      return NextResponse.json({ error: 'Sales return already posted' }, { status: 400 });
    }

    // الحصول على تفاصيل مرتجع البيع
    const details = db.prepare('SELECT * FROM sales_return_details WHERE sales_return_id = ?').all(params.id) as any[];

    // إنشاء القيد المحاسبي
    const entryNumber = `JE${Date.now()}`;
    const entryDate = salesReturn.return_date;
    
    let totalDebit = 0;
    let totalCredit = 0;
    const journalDetails = [];

    // مدين: المبيعات (إلغاء المبيعات)
    const salesAccount = db.prepare("SELECT id FROM chart_of_accounts WHERE code = '411'").get() as any;
    if (salesAccount) {
      journalDetails.push({
        account_id: salesAccount.id,
        description: `مرتجع مبيعات ${salesReturn.return_number}`,
        debit: salesReturn.subtotal,
        credit: 0
      });
      totalDebit += salesReturn.subtotal;
    }

    // دائن: العميل (إلغاء ذمم العميل)
    const customerAccount = db.prepare("SELECT id FROM chart_of_accounts WHERE code = '1131'").get() as any;
    if (customerAccount) {
      journalDetails.push({
        account_id: customerAccount.id,
        description: `مرتجع مبيعات ${salesReturn.return_number}`,
        debit: 0,
        credit: salesReturn.total
      });
      totalCredit += salesReturn.total;
    }

    // دائن: الضريبة (إلغاء الضريبة)
    if (salesReturn.tax > 0) {
      const taxAccount = db.prepare("SELECT id FROM chart_of_accounts WHERE code = '2121'").get() as any;
      if (taxAccount) {
        journalDetails.push({
          account_id: taxAccount.id,
          description: `ضريبة مرتجع مبيعات ${salesReturn.return_number}`,
          debit: 0,
          credit: salesReturn.tax
        });
        totalCredit += salesReturn.tax;
      }
    }

    // إضافة القيد المحاسبي
    const journalResult = db.prepare(`
      INSERT INTO journal_entries (entry_number, entry_date, description, status, total_debit, total_credit)
      VALUES (?, ?, ?, 'posted', ?, ?)
    `).run(entryNumber, entryDate, `مرتجع مبيعات ${salesReturn.return_number}`, totalDebit, totalCredit);

    const journalEntryId = journalResult.lastInsertRowid as number;

    // إضافة تفاصيل القيد
    for (const detail of journalDetails) {
      db.prepare(`
        INSERT INTO journal_entry_details (journal_entry_id, account_id, description, debit, credit)
        VALUES (?, ?, ?, ?, ?)
      `).run(journalEntryId, detail.account_id, detail.description, detail.debit, detail.credit);
    }

    // تحديث رصيد العميل
    db.prepare(`
      UPDATE customers 
      SET current_balance = current_balance - ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(salesReturn.total, salesReturn.customer_id);

    // تحديث المخزون (إرجاع البضاعة)
    for (const detail of details) {
      // الحصول على متوسط التكلفة
      const product = db.prepare('SELECT average_cost FROM products WHERE id = ?').get(detail.product_id) as any;
      const unitCost = product ? product.average_cost : 0;
      const totalCost = detail.quantity * unitCost;

      // إضافة حركة مخزون
      db.prepare(`
        INSERT INTO inventory_movements 
        (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id)
        VALUES (?, ?, 'sale_return', ?, ?, ?, 'sales_return', ?)
      `).run(detail.product_id, salesReturn.warehouse_id, detail.quantity, unitCost, totalCost, params.id);

      // تحديث رصيد المخزون
      const existingBalance = db.prepare(`
        SELECT * FROM inventory_balance 
        WHERE product_id = ? AND warehouse_id = ?
      `).get(detail.product_id, salesReturn.warehouse_id) as any;

      if (existingBalance) {
        const newQuantity = existingBalance.quantity + detail.quantity;
        const newTotalCost = existingBalance.total_cost + totalCost;
        db.prepare(`
          UPDATE inventory_balance 
          SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
          WHERE product_id = ? AND warehouse_id = ?
        `).run(newQuantity, newTotalCost, detail.product_id, salesReturn.warehouse_id);
      } else {
        db.prepare(`
          INSERT INTO inventory_balance (product_id, warehouse_id, quantity, total_cost)
          VALUES (?, ?, ?, ?)
        `).run(detail.product_id, salesReturn.warehouse_id, detail.quantity, totalCost);
      }
    }

    // تحديث حالة مرتجع البيع
    db.prepare(`
      UPDATE sales_returns 
      SET status = 'posted', journal_entry_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(journalEntryId, params.id);

    const updatedReturn = db.prepare('SELECT * FROM sales_returns WHERE id = ?').get(params.id);
    
    return NextResponse.json(updatedReturn);
  } catch (error) {
    console.error('Error posting sales return:', error);
    return NextResponse.json({ error: 'Failed to post sales return' }, { status: 500 });
  }
}

// DELETE /api/sales-returns/[id] - حذف مرتجع بيع
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const salesReturn = db.prepare('SELECT * FROM sales_returns WHERE id = ?').get(params.id) as any;
    
    if (!salesReturn) {
      return NextResponse.json({ error: 'Sales return not found' }, { status: 404 });
    }

    if (salesReturn.status === 'posted') {
      return NextResponse.json({ error: 'Cannot delete posted sales return' }, { status: 400 });
    }

    // حذف التفاصيل
    db.prepare('DELETE FROM sales_return_details WHERE sales_return_id = ?').run(params.id);
    
    // حذف مرتجع البيع
    db.prepare('DELETE FROM sales_returns WHERE id = ?').run(params.id);

    return NextResponse.json({ message: 'Sales return deleted successfully' });
  } catch (error) {
    console.error('Error deleting sales return:', error);
    return NextResponse.json({ error: 'Failed to delete sales return' }, { status: 500 });
  }
}