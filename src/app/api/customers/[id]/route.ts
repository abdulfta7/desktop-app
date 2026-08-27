import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';

// الحصول على عميل معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const customerId = parseInt(params.id);
    
    const customer = await query(
      `SELECT id, code, name, phone, email, address, tax_number, credit_limit, 
              opening_balance, current_balance, status, notes, created_at, updated_at
       FROM customers WHERE id = ?`,
      [customerId]
    );

    if (customer.length === 0) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: customer[0] });
  } catch (error) {
    console.error('خطأ في جلب العميل:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب العميل' },
      { status: 500 }
    );
  }
}

// تحديث عميل
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const customerId = parseInt(params.id);
    const body = await request.json();
    const { code, name, phone, email, address, tax_number, credit_limit, status, notes } = body;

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
    if (credit_limit !== undefined) {
      updateFields.push('credit_limit = ?');
      updateValues.push(credit_limit);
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
    updateValues.push(customerId);

    if (updateFields.length === 0) {
      return NextResponse.json(
        { success: false, error: 'لا توجد بيانات للتحديث' },
        { status: 400 }
      );
    }

    const sql = `UPDATE customers SET ${updateFields.join(', ')} WHERE id = ?`;
    execute(sql, updateValues);

    return NextResponse.json({
      success: true,
      message: 'تم تحديث العميل بنجاح'
    });
  } catch (error) {
    console.error('خطأ في تحديث العميل:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في تحديث العميل' },
      { status: 500 }
    );
  }
}

// حذف عميل
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const customerId = parseInt(params.id);

    // التحقق من عدم وجود فواتير مرتبطة
    const invoices = await query('SELECT id FROM sales_invoices WHERE customer_id = ?', [customerId]);
    if (invoices.length > 0) {
      return NextResponse.json(
        { success: false, error: 'لا يمكن حذف عميل له فواتير مرتبطة' },
        { status: 400 }
      );
    }

    execute('DELETE FROM customers WHERE id = ?', [customerId]);

    return NextResponse.json({
      success: true,
      message: 'تم حذف العميل بنجاح'
    });
  } catch (error) {
    console.error('خطأ في حذف العميل:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في حذف العميل' },
      { status: 500 }
    );
  }
}