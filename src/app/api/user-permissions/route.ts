import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';

// الحصول على صلاحيات مستخدم معين
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'معرف المستخدم مطلوب' },
        { status: 400 }
      );
    }

    const permissions = await query(`
      SELECT up.*, p.name as permission_name, p.description, p.module
      FROM user_permissions up
      JOIN permissions p ON up.permission_id = p.id
      WHERE up.user_id = ?
    `, [parseInt(userId)]);

    return NextResponse.json({ success: true, data: permissions });
  } catch (error) {
    console.error('خطأ في جلب صلاحيات المستخدم:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب صلاحيات المستخدم' },
      { status: 500 }
    );
  }
}

// تحديث صلاحيات مستخدم
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { user_id, permission_id, can_view, can_add, can_edit, can_delete, can_approve, can_post, can_print, can_export } = body;

    if (!user_id || !permission_id) {
      return NextResponse.json(
        { success: false, error: 'معرف المستخدم والصلاحية مطلوبة' },
        { status: 400 }
      );
    }

    // التحقق من وجود الصلاحية
    const existing = await query(
      'SELECT id FROM user_permissions WHERE user_id = ? AND permission_id = ?',
      [user_id, permission_id]
    );

    if (existing.length > 0) {
      // تحديث الصلاحية الموجودة
      execute(
        `UPDATE user_permissions
         SET can_view = ?, can_add = ?, can_edit = ?, can_delete = ?,
             can_approve = ?, can_post = ?, can_print = ?, can_export = ?
         WHERE user_id = ? AND permission_id = ?`,
        [
          can_view ? 1 : 0,
          can_add ? 1 : 0,
          can_edit ? 1 : 0,
          can_delete ? 1 : 0,
          can_approve ? 1 : 0,
          can_post ? 1 : 0,
          can_print ? 1 : 0,
          can_export ? 1 : 0,
          user_id,
          permission_id
        ]
      );
    } else {
      // إضافة صلاحية جديدة
      execute(
        `INSERT INTO user_permissions
         (user_id, permission_id, can_view, can_add, can_edit, can_delete, can_approve, can_post, can_print, can_export)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user_id,
          permission_id,
          can_view ? 1 : 0,
          can_add ? 1 : 0,
          can_edit ? 1 : 0,
          can_delete ? 1 : 0,
          can_approve ? 1 : 0,
          can_post ? 1 : 0,
          can_print ? 1 : 0,
          can_export ? 1 : 0
        ]
      );
    }

    return NextResponse.json({
      success: true,
      message: 'تم تحديث الصلاحيات بنجاح'
    });
  } catch (error) {
    console.error('خطأ في تحديث الصلاحيات:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في تحديث الصلاحيات' },
      { status: 500 }
    );
  }
}