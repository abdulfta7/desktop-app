import { NextRequest, NextResponse } from 'next/server';
import { query, execute, transaction } from '@/lib/db';
import { hashPassword } from '@/lib/auth';

// الحصول على جميع المستخدمين
export async function GET(request: NextRequest) {
  try {
    const users = await query(`
      SELECT id, username, full_name, email, phone, role, is_active, created_at, updated_at
      FROM users
      ORDER BY created_at DESC
    `);

    return NextResponse.json({ success: true, data: users });
  } catch (error) {
    console.error('خطأ في جلب المستخدمين:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب المستخدمين' },
      { status: 500 }
    );
  }
}

// إضافة مستخدم جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password, full_name, email, phone, role } = body;

    if (!username || !password || !full_name) {
      return NextResponse.json(
        { success: false, error: 'اسم المستخدم وكلمة المرور والاسم الكامل مطلوبة' },
        { status: 400 }
      );
    }

    // التحقق من عدم وجود المستخدم
    const existingUser = await query(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );

    if (existingUser.length > 0) {
      return NextResponse.json(
        { success: false, error: 'اسم المستخدم موجود بالفعل' },
        { status: 400 }
      );
    }

    // تشفير كلمة المرور
    const password_hash = await hashPassword(password);

    // إضافة المستخدم
    const result = execute(
      `INSERT INTO users (username, password_hash, full_name, email, phone, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [username, password_hash, full_name, email || null, phone || null, role || 'user']
    );

    return NextResponse.json({
      success: true,
      message: 'تم إضافة المستخدم بنجاح',
      data: { id: result.lastInsertRowid }
    });
  } catch (error) {
    console.error('خطأ في إضافة المستخدم:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في إضافة المستخدم' },
      { status: 500 }
    );
  }
}