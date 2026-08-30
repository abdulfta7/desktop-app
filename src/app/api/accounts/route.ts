import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// الحصول على جميع الحسابات
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parentOnly = searchParams.get('parentOnly') === 'true';
    const parentId = searchParams.get('parentId');

    const db = getDatabase();
    let sql = `
      SELECT id, code, name, name_en, parent_id, account_type, account_nature, 
             balance, is_active, level, created_at, updated_at
      FROM chart_of_accounts
    `;
    const params: any[] = [];

    if (parentOnly) {
      sql += ' WHERE parent_id IS NULL';
    } else if (parentId) {
      sql += ' WHERE parent_id = ?';
      params.push(parseInt(parentId));
    }

    sql += ' ORDER BY code';

    const accounts = db.prepare(sql).all(...params);

    return NextResponse.json({ success: true, data: accounts });
  } catch (error) {
    console.error('خطأ في جلب الحسابات:', error);
    return NextResponse.json(
      { error: 'حدث خطأ في جلب الحسابات' },
      { status: 500 }
    );
  }
}

// إضافة حساب جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, name_en, parent_id, account_type, account_nature, balance, is_active } = body;

    if (!code || !name || !account_type || !account_nature) {
      return NextResponse.json(
        { error: 'الكود والاسم ونوع الحساب وطبيعة الحساب مطلوبة' },
        { status: 400 }
      );
    }

    const db = getDatabase();
    
    // التحقق من عدم وجود الكود
    const existing = db.prepare('SELECT id FROM chart_of_accounts WHERE code = ?').get(code);
    if (existing) {
      return NextResponse.json(
        { error: 'كود الحساب موجود بالفعل' },
        { status: 400 }
      );
    }

    // تحديد المستوى
    let level = 1;
    if (parent_id) {
      const parent = db.prepare('SELECT level FROM chart_of_accounts WHERE id = ?').get(parent_id) as any;
      if (parent) {
        level = parent.level + 1;
      }
    }

    const result = db.prepare(
      `INSERT INTO chart_of_accounts (code, name, name_en, parent_id, account_type, account_nature, balance, is_active, level)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      code,
      name,
      name_en || null,
      parent_id || null,
      account_type,
      account_nature,
      balance || 0,
      is_active !== undefined ? (is_active ? 1 : 0) : 1,
      level
    );

    const newAccount = db.prepare('SELECT * FROM chart_of_accounts WHERE id = ?').get(result.lastInsertRowid);
    
    return NextResponse.json({ success: true, data: newAccount }, { status: 201 });
  } catch (error) {
    console.error('خطأ في إضافة الحساب:', error);
    return NextResponse.json(
      { error: 'حدث خطأ في إضافة الحساب' },
      { status: 500 }
    );
  }
}