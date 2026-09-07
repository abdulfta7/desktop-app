import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/price-quotes - الحصول على جميع عروض الأسعار
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const customerId = searchParams.get('customerId');
    const status = searchParams.get('status');

    const db = getDatabase();

    let sql = `
      SELECT pq.*,
             c.name  AS customer_name,
             c.phone AS customer_phone,
             w.name  AS warehouse_name
      FROM price_quotes pq
      LEFT JOIN customers c  ON pq.customer_id  = c.id
      LEFT JOIN warehouses w ON pq.warehouse_id = w.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (customerId) { conditions.push('pq.customer_id = ?'); params.push(parseInt(customerId)); }
    if (status)     { conditions.push('pq.status = ?');      params.push(status); }

    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY pq.quote_date DESC, pq.id DESC';

    const quotes = db.prepare(sql).all(...params);
    return NextResponse.json({ success: true, data: quotes });
  } catch (error) {
    console.error('Error fetching price quotes:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في جلب عروض الأسعار' }, { status: 500 });
  }
}

// POST /api/price-quotes - إضافة عرض سعر جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      quote_number, quote_date, customer_id, warehouse_id,
      sales_representative, valid_until, items = [], discount = 0, notes,
    } = body;

    if (!quote_number || !quote_date || !customer_id) {
      return NextResponse.json({ success: false, error: 'رقم العرض والتاريخ والعميل مطلوبة' }, { status: 400 });
    }
    if (!items.length) {
      return NextResponse.json({ success: false, error: 'يجب إضافة صنف واحد على الأقل' }, { status: 400 });
    }

    const db = getDatabase();

    const existing = db.prepare('SELECT id FROM price_quotes WHERE quote_number = ?').get(quote_number);
    if (existing) {
      return NextResponse.json({ success: false, error: 'رقم العرض موجود بالفعل' }, { status: 400 });
    }

    const createQuote = db.transaction(() => {
      let subtotal = 0, totalTax = 0;

      const enrichedItems = items.map((item: any) => {
        const lineTotal   = item.quantity * item.unit_price;
        const lineDisc    = lineTotal * ((item.discount || 0) / 100);
        const lineTax     = (lineTotal - lineDisc) * ((item.tax_rate || 0) / 100);
        const lineFinal   = lineTotal - lineDisc + lineTax;
        subtotal  += lineTotal;
        totalTax  += lineTax;
        return { ...item, tax_amount: lineTax, total: lineFinal };
      });

      const discAmount = subtotal * (discount / 100);
      const total = subtotal - discAmount + totalTax;

      const r = db.prepare(`
        INSERT INTO price_quotes
          (quote_number, quote_date, customer_id, warehouse_id, sales_representative,
           valid_until, subtotal, discount, tax, total, notes, status, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 1)
      `).run(
        quote_number, quote_date,
        parseInt(customer_id), warehouse_id ? parseInt(warehouse_id) : null,
        sales_representative || null, valid_until || null,
        subtotal, discAmount, totalTax, total, notes || null
      );

      const quoteId = r.lastInsertRowid;

      for (const item of enrichedItems) {
        db.prepare(`
          INSERT INTO price_quote_details
            (price_quote_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          quoteId, parseInt(item.product_id),
          item.quantity, item.unit_price,
          item.discount || 0, item.tax_rate || 0,
          item.tax_amount, item.total
        );
      }
      return quoteId;
    });

    const quoteId = createQuote();
    return NextResponse.json({ success: true, message: 'تم إنشاء عرض السعر بنجاح', data: { id: quoteId } }, { status: 201 });
  } catch (error) {
    console.error('Error creating price quote:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في إنشاء عرض السعر: ' + (error as Error).message }, { status: 500 });
  }
}
