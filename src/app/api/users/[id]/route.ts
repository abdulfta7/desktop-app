import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { hashPassword } from '@/lib/auth';

// الحصول على مستخدم معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = parseInt(params.id);
    
    const user = await query(
      `SELECT id, username, full_name, email, phone, role, is_active, created_at, updated_at
       FROM users WHERE id = ?`,
      [userId]
    );

    if (user.length === 0) {
      return NextResponse.json(
        { success: false, error: 'المستخدم غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: user[0] });
  } catch (error) {
    console.error('خطأ في جلب المستخدم:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب المستخدم' },
      { status: 500 }
    );
  }
}

// تحديث مستخدم
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = parseInt(params.id);
    const body = await request.json();
    const { username, full_name, email, phone, role, is_active, password } = body;

    // البناء الديناميكي للاستعلام
    let updateFields = [];
    let updateValues = [];

    if (username) {
      updateFields.push('username = ?');
      updateValues.push(username);
    }
    if (full_name) {
      updateFields.push('full_name = ?');
      updateValues.push(full_name);
    }
    if (email !== undefined) {
      updateFields.push('email = ?');
      updateValues.push(email || null);
    }
    if (phone !== undefined) {
      updateFields.push('phone = ?');
      updateValues.push(phone || null);
    }
    if (role) {
      updateFields.push('role = ?');
      updateValues.push(role);
    }
    if (is_active !== undefined) {
      updateFields.push('is_active = ?');
      updateValues.push(is_active ? 1 : 0);
    }
    if (password) {
      const password_hash = await hashPassword(password);
      updateFields.push('password_hash = ?');
      updateValues.push(password_hash);
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(userId);

    if (updateFields.length === 0) {
      return NextResponse.json(
        { success: false, error: 'لا توجد بيانات للتحديث' },
        { status: 400 }
      );
    }

    const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
    execute(sql, updateValues);

    return NextResponse.json({
      success: true,
      message: 'تم تحديث المستخدم بنجاح'
    });
  } catch (error) {
    console.error('خطأ في تحديث المستخدم:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في تحديث المستخدم' },
      { status: 500 }
    );
  }
}

// حذف مستخدم
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = parseInt(params.id);

    // التحقق من أن المستخدم ليس هو المسؤول الافتراضي
    const user = await query('SELECT username FROM users WHERE id = ?', [userId]);
    if (user.length > 0 && user[0].username === 'admin') {
      return NextResponse.json(
        { success: false, error: 'لا يمكن حذف مستخدم النظام' },
        { status: 400 }
      );
    }

    execute('DELETE FROM users WHERE id = ?', [userId]);

    return NextResponse.json({
      success: true,
      message: 'تم حذف المستخدم بنجاح'
    });
  } catch (error) {
    console.error('خطأ في حذف المستخدم:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في حذف المستخدم' },
      { status: 500 }
    );
  }
}