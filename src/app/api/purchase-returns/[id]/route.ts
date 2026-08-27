import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/purchase-returns/[id] - الحصول على مرتجع شراء معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const purchaseReturn = db.prepare(`
      SELECT pr.*,
             s.name as supplier_name, s.code as supplier_code,
             w.name as warehouse_name, w.code as warehouse_code,
             pi.invoice_number as purchase_invoice_number,
             u.full_name as created_by_name
      FROM purchase_returns pr
      LEFT JOIN suppliers s ON pr.supplier_id = s.id
      LEFT JOIN warehouses w ON pr.warehouse_id = w.id
      LEFT JOIN purchase_invoices pi ON pr.purchase_invoice_id = pi.id
      LEFT JOIN users u ON pr.created_by = u.id
      WHERE pr.id = ?
    `).get(params.id);
    
    if (!purchaseReturn) {
      return NextResponse.json({ error: 'Purchase return not found' }, { status: 404 });
    }

    // الحصول على التفاصيل
    const details = db.prepare(`
      SELECT prd.*,
             p.name as product_name, p.code as product_code
      FROM purchase_return_details prd
      LEFT JOIN products p ON prd.product_id = p.id
      WHERE prd.purchase_return_id = ?
    `).all(params.id);
    
    return NextResponse.json({ ...purchaseReturn, details });
  } catch (error) {
    console.error('Error fetching purchase return:', error);
    return NextResponse.json({ error: 'Failed to fetch purchase return' }, { status: 500 });
  }
}

// POST /api/purchase-returns/[id]/post - ترحيل مرتجع الشراء
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const purchaseReturn = db.prepare('SELECT * FROM purchase_returns WHERE id = ?').get(params.id) as any;
    
    if (!purchaseReturn) {
      return NextResponse.json({ error: 'Purchase return not found' }, { status: 404 });
    }

    if (purchaseReturn.status === 'posted') {
      return NextResponse.json({ error: 'Purchase return already posted' }, { status: 400 });
    }

    // الحصول على تفاصيل مرتجع الشراء
    const details = db.prepare('SELECT * FROM purchase_return_details WHERE purchase_return_id = ?').all(params.id) as any[];

    // إنشاء القيد المحاسبي
    const entryNumber = `JE${Date.now()}`;
    const entryDate = purchaseReturn.return_date;
    
    let totalDebit = 0;
    let totalCredit = 0;
    const journalDetails = [];

    // مدين: المورد (إلغاء ذمم المورد)
    const supplierAccount = db.prepare("SELECT id FROM chart_of_accounts WHERE code = '2111'").get() as any;
    if (supplierAccount) {
      journalDetails.push({
        account_id: supplierAccount.id,
        description: `مرتجع مشتريات ${purchaseReturn.return_number}`,
        debit: purchaseReturn.total,
        credit: 0
      });
      totalDebit += purchaseReturn.total;
    }

    // دائن: المشتريات (إلغاء المشتريات)
    const purchasesAccount = db.prepare("SELECT id FROM chart_of_accounts WHERE code = '51'").get() as any;
    if (purchasesAccount) {
      journalDetails.push({
        account_id: purchasesAccount.id,
        description: `مرتجع مشتريات ${purchaseReturn.return_number}`,
        debit: 0,
        credit: purchaseReturn.subtotal
      });
      totalCredit += purchaseReturn.subtotal;
    }

    // دائن: الضريبة (إلغاء الضريبة)
    if (purchaseReturn.tax > 0) {
      const taxAccount = db.prepare("SELECT id FROM chart_of_accounts WHERE code = '2121'").get() as any;
      if (taxAccount) {
        journalDetails.push({
          account_id: taxAccount.id,
          description: `ضريبة مرتجع مشتريات ${purchaseReturn.return_number}`,
          debit: 0,
          credit: purchaseReturn.tax
        });
        totalCredit += purchaseReturn.tax;
      }
    }

    // إضافة القيد المحاسبي
    const journalResult = db.prepare(`
      INSERT INTO journal_entries (entry_number, entry_date, description, status, total_debit, total_credit)
      VALUES (?, ?, ?, 'posted', ?, ?)
    `).run(entryNumber, entryDate, `مرتجع مشتريات ${purchaseReturn.return_number}`, totalDebit, totalCredit);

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
    `).run(purchaseReturn.total, purchaseReturn.supplier_id);

    // تحديث المخزون (إخراج البضاعة المرتجعة)
    for (const detail of details) {
      // الحصول على متوسط التكلفة
      const product = db.prepare('SELECT average_cost FROM products WHERE id = ?').get(detail.product_id) as any;
      const unitCost = product ? product.average_cost : 0;
      const totalCost = detail.quantity * unitCost;

      // إضافة حركة مخزون
      db.prepare(`
        INSERT INTO inventory_movements 
        (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id)
        VALUES (?, ?, 'purchase_return', ?, ?, ?, 'purchase_return', ?)
      `).run(detail.product_id, purchaseReturn.warehouse_id, detail.quantity, unitCost, totalCost, params.id);

      // تحديث رصيد المخزون
      const existingBalance = db.prepare(`
        SELECT * FROM inventory_balance 
        WHERE product_id = ? AND warehouse_id = ?
      `).get(detail.product_id, purchaseReturn.warehouse_id) as any;

      if (existingBalance) {
        const newQuantity = existingBalance.quantity - detail.quantity;
        const newTotalCost = existingBalance.total_cost - totalCost;
        db.prepare(`
          UPDATE inventory_balance 
          SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
          WHERE product_id = ? AND warehouse_id = ?
        `).run(newQuantity, newTotalCost, detail.product_id, purchaseReturn.warehouse_id);
      }
    }

    // تحديث حالة مرتجع الشراء
    db.prepare(`
      UPDATE purchase_returns 
      SET status = 'posted', journal_entry_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(journalEntryId, params.id);

    const updatedReturn = db.prepare('SELECT * FROM purchase_returns WHERE id = ?').get(params.id);
    
    return NextResponse.json(updatedReturn);
  } catch (error) {
    console.error('Error posting purchase return:', error);
    return NextResponse.json({ error: 'Failed to post purchase return' }, { status: 500 });
  }
}

// DELETE /api/purchase-returns/[id] - حذف مرتجع شراء
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const purchaseReturn = db.prepare('SELECT * FROM purchase_returns WHERE id = ?').get(params.id) as any;
    
    if (!purchaseReturn) {
      return NextResponse.json({ error: 'Purchase return not found' }, { status: 404 });
    }

    if (purchaseReturn.status === 'posted') {
      return NextResponse.json({ error: 'Cannot delete posted purchase return' }, { status: 400 });
    }

    // حذف التفاصيل
    db.prepare('DELETE FROM purchase_return_details WHERE purchase_return_id = ?').run(params.id);
    
    // حذف مرتجع الشراء
    db.prepare('DELETE FROM purchase_returns WHERE id = ?').run(params.id);

    return NextResponse.json({ message: 'Purchase return deleted successfully' });
  } catch (error) {
    console.error('Error deleting purchase return:', error);
    return NextResponse.json({ error: 'Failed to delete purchase return' }, { status: 500 });
  }
}