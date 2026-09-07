import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/sales-invoices - الحصول على جميع فواتير البيع
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId');
    const status = searchParams.get('status');

    const db = getDatabase();

    let sql = `
      SELECT si.id, si.invoice_number, si.invoice_date, si.customer_id, si.warehouse_id,
             si.sales_representative, si.payment_method, si.due_date,
             si.subtotal, si.discount, si.tax, si.total,
             si.paid_amount, si.remaining_amount, si.cost_of_goods_sold,
             si.notes, si.status, si.created_at,
             c.name as customer_name, w.name as warehouse_name
      FROM sales_invoices si
      LEFT JOIN customers  c ON si.customer_id  = c.id
      LEFT JOIN warehouses w ON si.warehouse_id = w.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (customerId) { conditions.push('si.customer_id = ?'); params.push(parseInt(customerId)); }
    if (status) { conditions.push('si.status = ?'); params.push(status); }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY si.invoice_date DESC, si.id DESC';

    const invoices = db.prepare(sql).all(...params);
    return NextResponse.json({ success: true, data: invoices });
  } catch (error) {
    console.error('خطأ في جلب فواتير البيع:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في جلب فواتير البيع' }, { status: 500 });
  }
}

// POST /api/sales-invoices - إضافة فاتورة بيع جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      invoice_number, invoice_date, customer_id, warehouse_id,
      sales_representative, payment_method, due_date,
      items, discount = 0, notes, paid_amount = 0,
    } = body;

    if (!invoice_number || !invoice_date || !customer_id || !warehouse_id) {
      return NextResponse.json({ success: false, error: 'رقم الفاتورة والتاريخ والعميل والمخزن مطلوبة' }, { status: 400 });
    }
    if (!items || items.length === 0) {
      return NextResponse.json({ success: false, error: 'يجب إضافة صنف واحد على الأقل' }, { status: 400 });
    }

    const db = getDatabase();

    // التحقق من عدم تكرار رقم الفاتورة
    const existing = db.prepare('SELECT id FROM sales_invoices WHERE invoice_number = ?').get(invoice_number);
    if (existing) {
      return NextResponse.json({ success: false, error: 'رقم الفاتورة موجود بالفعل' }, { status: 400 });
    }

    // التحقق من توفر المخزون
    for (const item of items) {
      const qty = parseFloat(item.quantity) || 0;
      if (qty <= 0) continue;

      const bal = db.prepare(
        'SELECT quantity FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?'
      ).get(parseInt(item.product_id), parseInt(warehouse_id)) as any;

      const available = bal?.quantity ?? 0;
      if (available < qty) {
        const prod = db.prepare('SELECT name FROM products WHERE id = ?').get(parseInt(item.product_id)) as any;
        return NextResponse.json({
          success: false,
          error: `الكمية المتاحة للصنف "${prod?.name || item.product_id}" هي ${available} فقط، لا يمكن بيع ${qty}`
        }, { status: 400 });
      }
    }

    const createInvoice = db.transaction(() => {
      let subtotal = 0;
      let totalTax = 0;

      const invoiceItems = items.map((item: any) => {
        const qty = parseFloat(item.quantity) || 0;
        const price = parseFloat(item.unit_price) || 0;
        const discPct = parseFloat(item.discount) || 0;
        const taxPct = parseFloat(item.tax_rate) || 0;
        const lineBase = qty * price;
        const lineDisc = lineBase * (discPct / 100);
        const lineTax = (lineBase - lineDisc) * (taxPct / 100);
        const lineTotal = lineBase - lineDisc + lineTax;

        subtotal += lineBase;
        totalTax += lineTax;

        return { ...item, qty, price, discPct, taxPct, lineTotal, lineTax };
      });

      const discAmount = subtotal * ((parseFloat(discount) || 0) / 100);
      const finalTotal = subtotal - discAmount + totalTax;
      const paidAmt = parseFloat(paid_amount) || 0;
      const remaining = Math.max(0, finalTotal - paidAmt);

      const invoiceResult = db.prepare(`
        INSERT INTO sales_invoices
          (invoice_number, invoice_date, customer_id, warehouse_id,
           sales_representative, payment_method, due_date,
           subtotal, discount, tax, total,
           paid_amount, remaining_amount,
           notes, status, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 1)
      `).run(
        invoice_number, invoice_date,
        parseInt(customer_id), parseInt(warehouse_id),
        sales_representative || null,
        payment_method || null,
        due_date || null,
        subtotal, discAmount, totalTax, finalTotal,
        paidAmt, remaining,
        notes || null
      );

      const invoiceId = invoiceResult.lastInsertRowid;

      for (const item of invoiceItems) {
        db.prepare(`
          INSERT INTO sales_invoice_details
            (sales_invoice_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          invoiceId,
          parseInt(item.product_id),
          item.qty, item.price,
          item.discPct, item.taxPct,
          item.lineTax, item.lineTotal
        );
      }

      return invoiceId;
    });

    const invoiceId = createInvoice();

    return NextResponse.json({
      success: true,
      message: 'تم إنشاء فاتورة البيع بنجاح',
      data: { id: invoiceId },
    });
  } catch (error) {
    console.error('خطأ في إضافة فاتورة البيع:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في إضافة فاتورة البيع: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
