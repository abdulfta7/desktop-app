import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';

// الحصول على صنف معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const productId = parseInt(params.id);
    
    const product = await query(
      `SELECT p.id, p.code, p.name, p.barcode, p.category_id, p.unit_id, 
              p.purchase_price, p.average_cost, p.sale_price, p.min_stock, 
              p.tax_rate, p.status, p.created_at, p.updated_at,
              c.name as category_name, u.name as unit_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN units u ON p.unit_id = u.id
       WHERE p.id = ?`,
      [productId]
    );

    if (product.length === 0) {
      return NextResponse.json(
        { success: false, error: 'الصنف غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: product[0] });
  } catch (error) {
    console.error('خطأ في جلب الصنف:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب الصنف' },
      { status: 500 }
    );
  }
}

// تحديث صنف
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const productId = parseInt(params.id);
    const body = await request.json();
    const { code, name, barcode, category_id, unit_id, purchase_price, sale_price, min_stock, tax_rate, status } = body;

    // البناء الديناميكي للاستعلام
    let updateFields = [];
    let updateValues = [];

    if (code) {
      updateFields.push('code = ?');
      updateValues.push(code);
    }
    if (name) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }
    if (barcode !== undefined) {
      updateFields.push('barcode = ?');
      updateValues.push(barcode || null);
    }
    if (category_id !== undefined) {
      updateFields.push('category_id = ?');
      updateValues.push(category_id || null);
    }
    if (unit_id !== undefined) {
      updateFields.push('unit_id = ?');
      updateValues.push(unit_id || null);
    }
    if (purchase_price !== undefined) {
      updateFields.push('purchase_price = ?');
      updateValues.push(purchase_price);
    }
    if (sale_price !== undefined) {
      updateFields.push('sale_price = ?');
      updateValues.push(sale_price);
    }
    if (min_stock !== undefined) {
      updateFields.push('min_stock = ?');
      updateValues.push(min_stock);
    }
    if (tax_rate !== undefined) {
      updateFields.push('tax_rate = ?');
      updateValues.push(tax_rate);
    }
    if (status) {
      updateFields.push('status = ?');
      updateValues.push(status);
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(productId);

    if (updateFields.length === 0) {
      return NextResponse.json(
        { success: false, error: 'لا توجد بيانات للتحديث' },
        { status: 400 }
      );
    }

    const sql = `UPDATE products SET ${updateFields.join(', ')} WHERE id = ?`;
    execute(sql, updateValues);

    return NextResponse.json({
      success: true,
      message: 'تم تحديث الصنف بنجاح'
    });
  } catch (error) {
    console.error('خطأ في تحديث الصنف:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في تحديث الصنف' },
      { status: 500 }
    );
  }
}

// حذف صنف
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const productId = parseInt(params.id);

    // التحقق من عدم وجود حركات مخزون مرتبطة
    const movements = await query('SELECT id FROM inventory_movements WHERE product_id = ?', [productId]);
    if (movements.length > 0) {
      return NextResponse.json(
        { success: false, error: 'لا يمكن حذف صنف له حركات مخزون' },
        { status: 400 }
      );
    }

    execute('DELETE FROM products WHERE id = ?', [productId]);

    return NextResponse.json({
      success: true,
      message: 'تم حذف الصنف بنجاح'
    });
  } catch (error) {
    console.error('خطأ في حذف الصنف:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في حذف الصنف' },
      { status: 500 }
    );
  }
}