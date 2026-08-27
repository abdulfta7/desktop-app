import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';

// الحصول على مورد معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supplierId = parseInt(params.id);
    
    const supplier = await query(
      `SELECT id, code, name, phone, email, address, tax_number, 
              opening_balance, current_balance, status, notes, created_at, updated_at
       FROM suppliers WHERE id = ?`,
      [supplierId]
    );

    if (supplier.length === 0) {
      return NextResponse.json(
        { success: false, error: 'المورد غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: supplier[0] });
  } catch (error) {
    console.error('خطأ في جلب المورد:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب المورد' },
      { status: 500 }
    );
  }
}

// تحديث مورد
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supplierId = parseInt(params.id);
    const body = await request.json();
    const { code, name, phone, email, address, tax_number, status, notes } = body;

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
    if (phone !== undefined) {
      updateFields.push('phone = ?');
      updateValues.push(phone || null);
    }
    if (email !== undefined) {
      updateFields.push('email = ?');
      updateValues.push(email || null);
    }
    if (address !== undefined) {
      updateFields.push('address = ?');
      updateValues.push(address || null);
    }
    if (tax_number !== undefined) {
      updateFields.push('tax_number = ?');
      updateValues.push(tax_number || null);
    }
    if (status) {
      updateFields.push('status = ?');
      updateValues.push(status);
    }
    if (notes !== undefined) {
      updateFields.push('notes = ?');
      updateValues.push(notes || null);
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(supplierId);

    if (updateFields.length === 0) {
      return NextResponse.json(
        { success: false, error: 'لا توجد بيانات للتحديث' },
        { status: 400 }
      );
    }

    const sql = `UPDATE suppliers SET ${updateFields.join(', ')} WHERE id = ?`;
    execute(sql, updateValues);

    return NextResponse.json({
      success: true,
      message: 'تم تحديث المورد بنجاح'
    });
  } catch (error) {
    console.error('خطأ في تحديث المورد:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في تحديث المورد' },
      { status: 500 }
    );
  }
}

// حذف مورد
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supplierId = parseInt(params.id);

    // التحقق من عدم وجود فواتير مرتبطة
    const invoices = await query('SELECT id FROM purchase_invoices WHERE supplier_id = ?', [supplierId]);
    if (invoices.length > 0) {
      return NextResponse.json(
        { success: false, error: 'لا يمكن حذف مورد له فواتير مرتبطة' },
        { status: 400 }
      );
    }

    execute('DELETE FROM suppliers WHERE id = ?', [supplierId]);

    return NextResponse.json({
      success: true,
      message: 'تم حذف المورد بنجاح'
    });
  } catch (error) {
    console.error('خطأ في حذف المورد:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في حذف المورد' },
      { status: 500 }
    );
  }
}