import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/sales-returns - الحصول على جميع مرتجعات البيع
export async function GET() {
  try {
    const db = getDatabase();
    const salesReturns = db.prepare(`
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
      ORDER BY sr.created_at DESC
    `).all();
    
    return NextResponse.json(salesReturns);
  } catch (error) {
    console.error('Error fetching sales returns:', error);
    return NextResponse.json({ error: 'Failed to fetch sales returns' }, { status: 500 });
  }
}

// POST /api/sales-returns - إضافة مرتجع بيع جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      return_date,
      customer_id,
      warehouse_id,
      sales_invoice_id,
      notes,
      details // array of { product_id, quantity, unit_price, discount, tax_rate }
    } = body;

    if (!customer_id || !warehouse_id || !details || !Array.isArray(details)) {
      return NextResponse.json({ 
        error: 'Customer ID, warehouse ID, and details are required' 
      }, { status: 400 });
    }

    const db = getDatabase();

    // التحقق من أن الأصناف المرتجعة موجودة فعلياً في الفاتورة وألا تتجاوز الكمية المباعة
    if (sales_invoice_id) {
      const invoiceDetails = db.prepare('SELECT product_id, quantity FROM sales_invoice_details WHERE sales_invoice_id = ?').all(sales_invoice_id) as any[];
      
      for (const detail of details) {
        const invoicedItem = invoiceDetails.find(i => i.product_id === parseInt(detail.product_id));
        if (!invoicedItem) {
          return NextResponse.json({ 
            error: `الصنف المرتجع غير موجود في الفاتورة المحددة` 
          }, { status: 400 });
        }
        
        if (parseFloat(detail.quantity) > invoicedItem.quantity) {
          return NextResponse.json({ 
            error: `الكمية المرتجعة للصنف تتجاوز الكمية المباعة (${invoicedItem.quantity})` 
          }, { status: 400 });
        }
      }
    }
    
    // إنشاء رقم مرتجع البيع
    const returnNumber = `SRET${Date.now()}`;

    // إضافة مرتجع البيع
    const result = db.prepare(`
      INSERT INTO sales_returns 
      (return_number, return_date, customer_id, warehouse_id, sales_invoice_id, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, 'draft')
    `).run(returnNumber, return_date || new Date().toISOString().split('T')[0], customer_id, warehouse_id, sales_invoice_id || null, notes || null);

    const returnId = result.lastInsertRowid as number;

    let subtotal = 0;
    let totalTax = 0;

    // إضافة تفاصيل مرتجع البيع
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
        INSERT INTO sales_return_details 
        (sales_return_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(returnId, product_id, quantity, unit_price, discount || 0, tax_rate || 0, lineTax, lineFinal);
    }

    const total = subtotal + totalTax;

    // تحديث إجماليات مرتجع البيع
    db.prepare(`
      UPDATE sales_returns 
      SET subtotal = ?, discount = 0, tax = ?, total = ?
      WHERE id = ?
    `).run(subtotal, totalTax, total, returnId);

    const newReturn = db.prepare('SELECT * FROM sales_returns WHERE id = ?').get(returnId);
    
    return NextResponse.json(newReturn, { status: 201 });
  } catch (error) {
    console.error('Error creating sales return:', error);
    return NextResponse.json({ error: 'Failed to create sales return' }, { status: 500 });
  }
}