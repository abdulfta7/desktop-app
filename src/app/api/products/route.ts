import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';

// الحصول على جميع الأصناف
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId');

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

    const products = await query(sql, params);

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
    const { code, name, barcode, category_id, unit_id, purchase_price, sale_price, min_stock, tax_rate, status } = body;

    if (!code || !name) {
      return NextResponse.json(
        { success: false, error: 'كود الصنف واسم الصنف مطلوبة' },
        { status: 400 }
      );
    }

    // التحقق من عدم وجود الكود
    const existing = await query('SELECT id FROM products WHERE code = ?', [code]);
    if (existing.length > 0) {
      return NextResponse.json(
        { success: false, error: 'كود الصنف موجود بالفعل' },
        { status: 400 }
      );
    }

    const result = execute(
      `INSERT INTO products (code, name, barcode, category_id, unit_id, purchase_price, average_cost, sale_price, min_stock, tax_rate, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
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
      ]
    );

    return NextResponse.json({
      success: true,
      message: 'تم إضافة الصنف بنجاح',
      data: { id: result.lastInsertRowid }
    });
  } catch (error) {
    console.error('خطأ في إضافة الصنف:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في إضافة الصنف' },
      { status: 500 }
    );
  }
}