import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// الحصول على جميع العملاء
export async function GET(request: NextRequest) {
  try {
    const db = getDatabase();
    const customers = db.prepare(`
      SELECT id, code, name, phone, email, address, tax_number, credit_limit, 
             opening_balance, current_balance, status, notes, created_at, updated_at
      FROM customers
      ORDER BY created_at DESC
    `).all();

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

    const db = getDatabase();

    // التحقق من عدم وجود الكود
    const existing = db.prepare('SELECT id FROM customers WHERE code = ?').get(code);
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'كود العميل موجود بالفعل' },
        { status: 400 }
      );
    }

    const result = db.prepare(
      `INSERT INTO customers (code, name, phone, email, address, tax_number, credit_limit, opening_balance, current_balance, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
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