import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/purchase-returns - الحصول على جميع مرتجعات الشراء
export async function GET() {
  try {
    const db = getDatabase();
    const purchaseReturns = db.prepare(`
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
      ORDER BY pr.created_at DESC
    `).all();
    
    return NextResponse.json(purchaseReturns);
  } catch (error) {
    console.error('Error fetching purchase returns:', error);
    return NextResponse.json({ error: 'Failed to fetch purchase returns' }, { status: 500 });
  }
}

// POST /api/purchase-returns - إضافة مرتجع شراء جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      return_date,
      supplier_id,
      warehouse_id,
      purchase_invoice_id,
      notes,
      details // array of { product_id, quantity, unit_price, discount, tax_rate }
    } = body;

    if (!supplier_id || !warehouse_id || !details || !Array.isArray(details)) {
      return NextResponse.json({ 
        error: 'Supplier ID, warehouse ID, and details are required' 
      }, { status: 400 });
    }

    const db = getDatabase();
    
    // إنشاء رقم مرتجع الشراء
    const returnNumber = `PRET${Date.now()}`;

    // إضافة مرتجع الشراء
    const result = db.prepare(`
      INSERT INTO purchase_returns 
      (return_number, return_date, supplier_id, warehouse_id, purchase_invoice_id, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, 'draft')
    `).run(returnNumber, return_date || new Date().toISOString().split('T')[0], supplier_id, warehouse_id, purchase_invoice_id || null, notes || null);

    const returnId = result.lastInsertRowid as number;

    let subtotal = 0;
    let totalTax = 0;

    // إضافة تفاصيل مرتجع الشراء
    for (const detail of details) {
      const { product_id, quantity, unit_price, discount, tax_rate } = detail;
      const lineTotal = quantity * unit_price;
      const lineDiscount = lineTotal * (discount / 100);
      const lineAfterDiscount = lineTotal - lineDiscount;
      const lineTax = lineAfterDiscount * (tax_rate / 100);
      const lineFinal = lineAfterDiscount + lineTax;

      subtotal += lineAfterDiscount;
      totalTax += lineTax;

      db.prepare(`
        INSERT INTO purchase_return_details 
        (purchase_return_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(returnId, product_id, quantity, unit_price, discount || 0, tax_rate || 0, lineTax, lineFinal);
    }

    const total = subtotal + totalTax;

    // تحديث إجماليات مرتجع الشراء
    db.prepare(`
      UPDATE purchase_returns 
      SET subtotal = ?, discount = 0, tax = ?, total = ?
      WHERE id = ?
    `).run(subtotal, totalTax, total, returnId);

    const newReturn = db.prepare('SELECT * FROM purchase_returns WHERE id = ?').get(returnId);
    
    return NextResponse.json(newReturn, { status: 201 });
  } catch (error) {
    console.error('Error creating purchase return:', error);
    return NextResponse.json({ error: 'Failed to create purchase return' }, { status: 500 });
  }
}