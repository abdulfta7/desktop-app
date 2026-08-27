import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';

// الحصول على جميع الصلاحيات
export async function GET(request: NextRequest) {
  try {
    const permissions = await query(`
      SELECT id, name, description, module, created_at
      FROM permissions
      ORDER BY module, name
    `);

    return NextResponse.json({ success: true, data: permissions });
  } catch (error) {
    console.error('خطأ في جلب الصلاحيات:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب الصلاحيات' },
      { status: 500 }
    );
  }
}

// إضافة صلاحية جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, module } = body;

    if (!name || !module) {
      return NextResponse.json(
        { success: false, error: 'اسم الصلاحية والوحدة مطلوبة' },
        { status: 400 }
      );
    }

    const result = execute(
      `INSERT INTO permissions (name, description, module)
       VALUES (?, ?, ?)`,
      [name, description || null, module]
    );

    return NextResponse.json({
      success: true,
      message: 'تم إضافة الصلاحية بنجاح',
      data: { id: result.lastInsertRowid }
    });
  } catch (error) {
    console.error('خطأ في إضافة الصلاحية:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في إضافة الصلاحية' },
      { status: 500 }
    );
  }
}