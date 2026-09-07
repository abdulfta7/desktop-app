import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/purchase-orders/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const order = db.prepare(`
      SELECT po.*,
             s.name AS supplier_name, s.phone AS supplier_phone,
             w.name AS warehouse_name
      FROM purchase_orders po
      LEFT JOIN suppliers s  ON po.supplier_id  = s.id
      LEFT JOIN warehouses w ON po.warehouse_id = w.id
      WHERE po.id = ?
    `).get(params.id);

    if (!order) return NextResponse.json({ success: false, error: 'أمر الشراء غير موجود' }, { status: 404 });

    const details = db.prepare(`
      SELECT pod.*, p.name AS product_name, p.code AS product_code
      FROM purchase_order_details pod
      LEFT JOIN products p ON pod.product_id = p.id
      WHERE pod.purchase_order_id = ?
    `).all(params.id);

    return NextResponse.json({ success: true, data: { ...order as object, items: details } });
  } catch (error) {
    console.error('Error fetching purchase order:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ' }, { status: 500 });
  }
}

// PUT /api/purchase-orders/[id] - تعديل أمر شراء
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const existing = db.prepare('SELECT * FROM purchase_orders WHERE id = ?').get(params.id) as any;
    if (!existing) return NextResponse.json({ success: false, error: 'أمر الشراء غير موجود' }, { status: 404 });
    if (existing.status === 'received') return NextResponse.json({ success: false, error: 'لا يمكن تعديل أمر تم استلامه' }, { status: 400 });

    const body = await request.json();
    const { order_date, supplier_id, warehouse_id, expected_date, items, discount = 0, notes, status } = body;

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
          UPDATE purchase_orders SET
            order_date = ?, supplier_id = ?, warehouse_id = ?, expected_date = ?,
            subtotal = ?, discount = ?, tax = ?, total = ?,
            notes = ?, status = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(
          order_date ?? existing.order_date,
          supplier_id ? parseInt(supplier_id) : existing.supplier_id,
          warehouse_id ? parseInt(warehouse_id) : existing.warehouse_id,
          expected_date ?? existing.expected_date,
          subtotal, discAmount, totalTax, total,
          notes ?? existing.notes, status ?? existing.status,
          params.id
        );

        db.prepare('DELETE FROM purchase_order_details WHERE purchase_order_id = ?').run(params.id);
        for (const item of enriched) {
          db.prepare(`
            INSERT INTO purchase_order_details
              (purchase_order_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(params.id, parseInt(item.product_id), item.quantity, item.unit_price, item.discount || 0, item.tax_rate || 0, item.tax_amount, item.total);
        }
      } else {
        db.prepare(`
          UPDATE purchase_orders SET status = ?, notes = ?, expected_date = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(status ?? existing.status, notes ?? existing.notes, expected_date ?? existing.expected_date, params.id);
      }
    });
    update();
    return NextResponse.json({ success: true, message: 'تم تحديث أمر الشراء بنجاح' });
  } catch (error) {
    console.error('Error updating purchase order:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في التحديث' }, { status: 500 });
  }
}

// DELETE /api/purchase-orders/[id]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const order = db.prepare('SELECT * FROM purchase_orders WHERE id = ?').get(params.id) as any;
    if (!order) return NextResponse.json({ success: false, error: 'أمر الشراء غير موجود' }, { status: 404 });
    if (order.status === 'received') return NextResponse.json({ success: false, error: 'لا يمكن حذف أمر تم استلامه' }, { status: 400 });

    db.prepare('DELETE FROM purchase_order_details WHERE purchase_order_id = ?').run(params.id);
    db.prepare('DELETE FROM purchase_orders WHERE id = ?').run(params.id);
    return NextResponse.json({ success: true, message: 'تم حذف أمر الشراء بنجاح' });
  } catch (error) {
    console.error('Error deleting purchase order:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في الحذف' }, { status: 500 });
  }
}
