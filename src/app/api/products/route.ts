import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// الحصول على جميع الأصناف
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId');

    const db = getDatabase();
    let sql = `
      SELECT p.id, p.code, p.name, p.barcode, p.category_id, p.unit_id, 
             p.purchase_price, p.average_cost, p.sale_price, p.min_stock, 
             p.tax_rate, p.status, p.created_at, p.updated_at,
             c.name as category_name, u.name as unit_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN units u ON p.unit_id = u.id
    `;
    const params: any[] = [];

    if (categoryId) {
      sql += ' WHERE p.category_id = ?';
      params.push(parseInt(categoryId));
    }

    sql += ' ORDER BY p.code';

    const products = db.prepare(sql).all(...params);

    return NextResponse.json({ success: true, data: products });
  } catch (error) {
    console.error('خطأ في جلب الأصناف:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب الأصناف' },
      { status: 500 }
    );
  }
}

// إضافة صنف جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, barcode, category_id, unit_id, purchase_price, sale_price, min_stock, tax_rate, status, initial_warehouse_id, initial_quantity } = body;

    if (!code || !name) {
      return NextResponse.json(
        { success: false, error: 'كود الصنف واسم الصنف مطلوبة' },
        { status: 400 }
      );
    }

    const db = getDatabase();

    // التحقق من عدم وجود الكود
    const existing = db.prepare('SELECT id FROM products WHERE code = ?').get(code);
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'كود الصنف موجود بالفعل' },
        { status: 400 }
      );
    }

    const result = db.prepare(
      `INSERT INTO products (code, name, barcode, category_id, unit_id, purchase_price, average_cost, sale_price, min_stock, tax_rate, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      code,
      name,
      barcode || null,
      category_id || null,
      unit_id || null,
      purchase_price || 0,
      purchase_price || 0, // average_cost يبدأ بـ purchase_price
      sale_price || 0,
      min_stock || 0,
      tax_rate || 0,
      status || 'active'
    );

    const newProductId = result.lastInsertRowid;

    // إضافة رصيد افتتاحي إذا تم تحديده
    if (initial_warehouse_id && initial_quantity && parseFloat(initial_quantity) > 0) {
      const qty = parseFloat(initial_quantity);
      const pPrice = purchase_price || 0;
      
      // إضافة للحركات
      db.prepare(
        `INSERT INTO inventory_movements (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(newProductId, initial_warehouse_id, 'opening', qty, pPrice, qty * pPrice, 'رصيد افتتاحي للصنف');

      // إضافة لرصيد المخزن
      db.prepare(
        `INSERT INTO inventory_balance (product_id, warehouse_id, quantity, total_cost)
         VALUES (?, ?, ?, ?)`
      ).run(newProductId, initial_warehouse_id, qty, qty * pPrice);
    }

    return NextResponse.json({
      success: true,
      message: 'تم إضافة الصنف بنجاح',
      data: { id: newProductId }
    });
  } catch (error) {
    console.error('خطأ في إضافة الصنف:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في إضافة الصنف' },
      { status: 500 }
    );
  }
}