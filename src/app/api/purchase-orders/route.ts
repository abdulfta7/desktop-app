import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/purchase-orders - الحصول على جميع أوامر الشراء
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const supplierId = searchParams.get('supplierId');
    const status = searchParams.get('status');

    const db = getDatabase();
    let sql = `
      SELECT po.*,
             s.name AS supplier_name,
             w.name AS warehouse_name
      FROM purchase_orders po
      LEFT JOIN suppliers s  ON po.supplier_id  = s.id
      LEFT JOIN warehouses w ON po.warehouse_id = w.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (supplierId) { conditions.push('po.supplier_id = ?'); params.push(parseInt(supplierId)); }
    if (status)     { conditions.push('po.status = ?');      params.push(status); }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY po.order_date DESC, po.id DESC';

    const orders = db.prepare(sql).all(...params);
    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    console.error('Error fetching purchase orders:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في جلب أوامر الشراء' }, { status: 500 });
  }
}

// POST /api/purchase-orders - إنشاء أمر شراء جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      order_number, order_date, supplier_id, warehouse_id,
      expected_date, items = [], discount = 0, notes,
    } = body;

    if (!order_number || !order_date || !supplier_id) {
      return NextResponse.json({ success: false, error: 'رقم الأمر والتاريخ والمورد مطلوبة' }, { status: 400 });
    }
    if (!items.length) {
      return NextResponse.json({ success: false, error: 'يجب إضافة صنف واحد على الأقل' }, { status: 400 });
    }

    const db = getDatabase();
    const existing = db.prepare('SELECT id FROM purchase_orders WHERE order_number = ?').get(order_number);
    if (existing) return NextResponse.json({ success: false, error: 'رقم الأمر موجود بالفعل' }, { status: 400 });

    const create = db.transaction(() => {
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

      const r = db.prepare(`
        INSERT INTO purchase_orders
          (order_number, order_date, supplier_id, warehouse_id, expected_date,
           subtotal, discount, tax, total, notes, status, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 1)
      `).run(
        order_number, order_date,
        parseInt(supplier_id), warehouse_id ? parseInt(warehouse_id) : null,
        expected_date || null,
        subtotal, discAmount, totalTax, total, notes || null
      );

      const orderId = r.lastInsertRowid;
      for (const item of enriched) {
        db.prepare(`
          INSERT INTO purchase_order_details
            (purchase_order_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(orderId, parseInt(item.product_id), item.quantity, item.unit_price, item.discount || 0, item.tax_rate || 0, item.tax_amount, item.total);
      }
      return orderId;
    });

    const orderId = create();
    return NextResponse.json({ success: true, message: 'تم إنشاء أمر الشراء بنجاح', data: { id: orderId } }, { status: 201 });
  } catch (error) {
    console.error('Error creating purchase order:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ: ' + (error as Error).message }, { status: 500 });
  }
}
