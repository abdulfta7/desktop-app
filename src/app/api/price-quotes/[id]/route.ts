import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/price-quotes/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const quote = db.prepare(`
      SELECT pq.*,
             c.name  AS customer_name, c.phone AS customer_phone,
             w.name  AS warehouse_name
      FROM price_quotes pq
      LEFT JOIN customers c  ON pq.customer_id  = c.id
      LEFT JOIN warehouses w ON pq.warehouse_id = w.id
      WHERE pq.id = ?
    `).get(params.id);

    if (!quote) return NextResponse.json({ success: false, error: 'عرض السعر غير موجود' }, { status: 404 });

    const details = db.prepare(`
      SELECT pqd.*, p.name AS product_name, p.code AS product_code, p.sale_price
      FROM price_quote_details pqd
      LEFT JOIN products p ON pqd.product_id = p.id
      WHERE pqd.price_quote_id = ?
    `).all(params.id);

    return NextResponse.json({ success: true, data: { ...quote as object, items: details } });
  } catch (error) {
    console.error('Error fetching price quote:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ' }, { status: 500 });
  }
}

// PUT /api/price-quotes/[id] - تعديل عرض سعر (حالة draft فقط)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const existing = db.prepare('SELECT * FROM price_quotes WHERE id = ?').get(params.id) as any;
    if (!existing) return NextResponse.json({ success: false, error: 'عرض السعر غير موجود' }, { status: 404 });
    if (existing.status === 'converted') return NextResponse.json({ success: false, error: 'لا يمكن تعديل عرض تم تحويله' }, { status: 400 });

    const body = await request.json();
    const { quote_date, customer_id, warehouse_id, sales_representative, valid_until, items, discount = 0, notes, status } = body;

    const update = db.transaction(() => {
      if (items && items.length > 0) {
        let subtotal = 0, totalTax = 0;
        const enriched = items.map((item: any) => {
          const lt = item.quantity * item.unit_price;
          const ld = lt * ((item.discount || 0) / 100);
          const lx = (lt - ld) * ((item.tax_rate || 0) / 100);
          subtotal += lt; totalTax += lx;
          return { ...item, tax_amount: lx, total: lt - ld + lx };
        });
        const discAmount = subtotal * (discount / 100);
        const total = subtotal - discAmount + totalTax;

        db.prepare(`
          UPDATE price_quotes SET
            quote_date = ?, customer_id = ?, warehouse_id = ?,
            sales_representative = ?, valid_until = ?,
            subtotal = ?, discount = ?, tax = ?, total = ?,
            notes = ?, status = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(
          quote_date ?? existing.quote_date,
          customer_id ? parseInt(customer_id) : existing.customer_id,
          warehouse_id ? parseInt(warehouse_id) : existing.warehouse_id,
          sales_representative ?? existing.sales_representative,
          valid_until ?? existing.valid_until,
          subtotal, discAmount, totalTax, total,
          notes ?? existing.notes,
          status ?? existing.status,
          params.id
        );

        db.prepare('DELETE FROM price_quote_details WHERE price_quote_id = ?').run(params.id);
        for (const item of enriched) {
          db.prepare(`
            INSERT INTO price_quote_details
              (price_quote_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(params.id, parseInt(item.product_id), item.quantity, item.unit_price, item.discount || 0, item.tax_rate || 0, item.tax_amount, item.total);
        }
      } else {
        db.prepare(`
          UPDATE price_quotes SET
            status = ?, notes = ?, valid_until = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(status ?? existing.status, notes ?? existing.notes, valid_until ?? existing.valid_until, params.id);
      }
    });
    update();
    return NextResponse.json({ success: true, message: 'تم تحديث عرض السعر بنجاح' });
  } catch (error) {
    console.error('Error updating price quote:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في التحديث' }, { status: 500 });
  }
}

// DELETE /api/price-quotes/[id]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const quote = db.prepare('SELECT * FROM price_quotes WHERE id = ?').get(params.id) as any;
    if (!quote) return NextResponse.json({ success: false, error: 'عرض السعر غير موجود' }, { status: 404 });
    if (quote.status === 'converted') return NextResponse.json({ success: false, error: 'لا يمكن حذف عرض تم تحويله إلى فاتورة' }, { status: 400 });

    db.prepare('DELETE FROM price_quote_details WHERE price_quote_id = ?').run(params.id);
    db.prepare('DELETE FROM price_quotes WHERE id = ?').run(params.id);
    return NextResponse.json({ success: true, message: 'تم حذف عرض السعر بنجاح' });
  } catch (error) {
    console.error('Error deleting price quote:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في الحذف' }, { status: 500 });
  }
}
