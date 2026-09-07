import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/activity-log - سجل العمليات
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const userId      = searchParams.get('userId');
    const entityType  = searchParams.get('entityType');
    const action      = searchParams.get('action');
    const startDate   = searchParams.get('startDate');
    const endDate     = searchParams.get('endDate');
    const page        = parseInt(searchParams.get('page') || '1');
    const limit       = parseInt(searchParams.get('limit') || '50');
    const offset      = (page - 1) * limit;

    const db = getDatabase();

    let sql = `
      SELECT al.*,
             u.full_name AS user_name,
             u.username
      FROM activity_log al
      LEFT JOIN users u ON al.user_id = u.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (userId)     { conditions.push('al.user_id = ?');     params.push(parseInt(userId)); }
    if (entityType) { conditions.push('al.entity_type = ?'); params.push(entityType); }
    if (action)     { conditions.push('al.action = ?');      params.push(action); }
    if (startDate)  { conditions.push('DATE(al.created_at) >= ?'); params.push(startDate); }
    if (endDate)    { conditions.push('DATE(al.created_at) <= ?'); params.push(endDate); }

    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY al.created_at DESC';

    // العد الإجمالي
    const countSql = `SELECT COUNT(*) as total FROM activity_log al ${conditions.length ? 'WHERE ' + conditions.join(' AND ') : ''}`;
    const countResult = db.prepare(countSql).get(...params) as any;
    const total = countResult?.total || 0;

    sql += ` LIMIT ? OFFSET ?`;
    const logs = db.prepare(sql).all(...params, limit, offset);

    return NextResponse.json({
      success: true,
      data: logs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Error fetching activity log:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في جلب سجل العمليات' }, { status: 500 });
  }
}

// POST /api/activity-log - تسجيل عملية (تُستخدم داخلياً)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { user_id, action, entity_type, entity_id, old_value, new_value, ip_address } = body;

    if (!action) return NextResponse.json({ success: false, error: 'الإجراء مطلوب' }, { status: 400 });

    const db = getDatabase();
    db.prepare(`
      INSERT INTO activity_log (user_id, action, entity_type, entity_id, old_value, new_value, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      user_id || null, action, entity_type || null,
      entity_id || null, old_value || null, new_value || null, ip_address || null
    );

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('Error logging activity:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ' }, { status: 500 });
  }
}
