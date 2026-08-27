import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';

// الحصول على جميع الموردين
export async function GET(request: NextRequest) {
  try {
    const suppliers = await query(`
      SELECT id, code, name, phone, email, address, tax_number, 
             opening_balance, current_balance, status, notes, created_at, updated_at
      FROM suppliers
      ORDER BY created_at DESC
    `);

    return NextResponse.json({ success: true, data: suppliers });
  } catch (error) {
    console.error('خطأ في جلب الموردين:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب الموردين' },
      { status: 500 }
    );
  }
}

// إضافة مورد جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, phone, email, address, tax_number, opening_balance, status, notes } = body;

    if (!code || !name) {
      return NextResponse.json(
        { success: false, error: 'كود المورد واسم المورد مطلوبة' },
        { status: 400 }
      );
    }

    // التحقق من عدم وجود الكود
    const existing = await query('SELECT id FROM suppliers WHERE code = ?', [code]);
    if (existing.length > 0) {
      return NextResponse.json(
        { success: false, error: 'كود المورد موجود بالفعل' },
        { status: 400 }
      );
    }

    const result = execute(
      `INSERT INTO suppliers (code, name, phone, email, address, tax_number, opening_balance, current_balance, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code,
        name,
        phone || null,
        email || null,
        address || null,
        tax_number || null,
        opening_balance || 0,
        opening_balance || 0, // current_balance يبدأ بـ opening_balance
        status || 'active',
        notes || null
      ]
    );

    return NextResponse.json({
      success: true,
      message: 'تم إضافة المورد بنجاح',
      data: { id: result.lastInsertRowid }
    });
  } catch (error) {
    console.error('خطأ في إضافة المورد:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في إضافة المورد' },
      { status: 500 }
    );
  }
}