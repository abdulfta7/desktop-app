import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';

// الحصول على جميع العملاء
export async function GET(request: NextRequest) {
  try {
    const customers = await query(`
      SELECT id, code, name, phone, email, address, tax_number, credit_limit, 
             opening_balance, current_balance, status, notes, created_at, updated_at
      FROM customers
      ORDER BY created_at DESC
    `);

    return NextResponse.json({ success: true, data: customers });
  } catch (error) {
    console.error('خطأ في جلب العملاء:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب العملاء' },
      { status: 500 }
    );
  }
}

// إضافة عميل جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, phone, email, address, tax_number, credit_limit, opening_balance, status, notes } = body;

    if (!code || !name) {
      return NextResponse.json(
        { success: false, error: 'كود العميل واسم العميل مطلوبة' },
        { status: 400 }
      );
    }

    // التحقق من عدم وجود الكود
    const existing = await query('SELECT id FROM customers WHERE code = ?', [code]);
    if (existing.length > 0) {
      return NextResponse.json(
        { success: false, error: 'كود العميل موجود بالفعل' },
        { status: 400 }
      );
    }

    const result = execute(
      `INSERT INTO customers (code, name, phone, email, address, tax_number, credit_limit, opening_balance, current_balance, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code,
        name,
        phone || null,
        email || null,
        address || null,
        tax_number || null,
        credit_limit || 0,
        opening_balance || 0,
        opening_balance || 0, // current_balance يبدأ بـ opening_balance
        status || 'active',
        notes || null
      ]
    );

    return NextResponse.json({
      success: true,
      message: 'تم إضافة العميل بنجاح',
      data: { id: result.lastInsertRowid }
    });
  } catch (error) {
    console.error('خطأ في إضافة العميل:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في إضافة العميل' },
      { status: 500 }
    );
  }
}