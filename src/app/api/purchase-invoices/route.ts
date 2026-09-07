import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/purchase-invoices - الحصول على جميع فواتير الشراء
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const supplierId = searchParams.get('supplierId');
    const status = searchParams.get('status');

    const db = getDatabase();

    let sql = `
      SELECT pi.id, pi.invoice_number, pi.invoice_date, pi.supplier_id, pi.warehouse_id,
             pi.subtotal, pi.discount, pi.tax, pi.total, pi.paid_amount, pi.remaining_amount,
             pi.notes, pi.status, pi.created_at,
             s.name as supplier_name, w.name as warehouse_name
      FROM purchase_invoices pi
      LEFT JOIN suppliers  s ON pi.supplier_id  = s.id
      LEFT JOIN warehouses w ON pi.warehouse_id = w.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (supplierId) { conditions.push('pi.supplier_id = ?'); params.push(parseInt(supplierId)); }
    if (status) { conditions.push('pi.status = ?'); params.push(status); }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY pi.invoice_date DESC, pi.id DESC';

    const invoices = db.prepare(sql).all(...params);
    return NextResponse.json({ success: true, data: invoices });
  } catch (error) {
    console.error('خطأ في جلب فواتير الشراء:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في جلب فواتير الشراء' }, { status: 500 });
  }
}

// POST /api/purchase-invoices - إضافة فاتورة شراء جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      invoice_number, invoice_date, supplier_id, warehouse_id,
      items, discount = 0, tax_rate = 0, notes, paid_amount = 0,
    } = body;

    if (!invoice_number || !invoice_date || !supplier_id || !warehouse_id) {
      return NextResponse.json({ success: false, error: 'رقم الفاتورة والتاريخ والمورد والمخزن مطلوبة' }, { status: 400 });
    }
    if (!items || items.length === 0) {
      return NextResponse.json({ success: false, error: 'يجب إضافة صنف واحد على الأقل' }, { status: 400 });
    }

    const db = getDatabase();

    // التحقق من عدم تكرار رقم الفاتورة
    const existing = db.prepare('SELECT id FROM purchase_invoices WHERE invoice_number = ?').get(invoice_number);
    if (existing) {
      return NextResponse.json({ success: false, error: 'رقم الفاتورة موجود بالفعل' }, { status: 400 });
    }

    const createInvoice = db.transaction(() => {
      // حساب الإجماليات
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

      // إنشاء الفاتورة
      const invoiceResult = db.prepare(`
        INSERT INTO purchase_invoices
          (invoice_number, invoice_date, supplier_id, warehouse_id,
           subtotal, discount, tax, total, paid_amount, remaining_amount,
           notes, status, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 1)
      `).run(
        invoice_number, invoice_date,
        parseInt(supplier_id), parseInt(warehouse_id),
        subtotal, discAmount, totalTax, finalTotal,
        paidAmt, remaining,
        notes || null
      );

      const invoiceId = invoiceResult.lastInsertRowid;

      // إضافة تفاصيل الأصناف
      for (const item of invoiceItems) {
        db.prepare(`
          INSERT INTO purchase_invoice_details
            (purchase_invoice_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          invoiceId,
          parseInt(item.product_id),
          item.qty,
          item.price,
          item.discPct,
          item.taxPct,
          item.lineTax,
          item.lineTotal
        );
      }

      return invoiceId;
    });

    const invoiceId = createInvoice();

    return NextResponse.json({
      success: true,
      message: 'تم إنشاء فاتورة الشراء بنجاح',
      data: { id: invoiceId },
    });
  } catch (error) {
    console.error('خطأ في إضافة فاتورة الشراء:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في إضافة فاتورة الشراء: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
