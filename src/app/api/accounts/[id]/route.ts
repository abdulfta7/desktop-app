import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// الحصول على حساب معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const accountId = parseInt(params.id);
    const db = getDatabase();
    
    const account = db.prepare(
      `SELECT id, code, name, name_en, parent_id, account_type, account_nature, 
              balance, is_active, level, created_at, updated_at
       FROM chart_of_accounts WHERE id = ?`
    ).get(accountId);

    if (!account) {
      return NextResponse.json(
        { error: 'الحساب غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json(account);
  } catch (error) {
    console.error('خطأ في جلب الحساب:', error);
    return NextResponse.json(
      { error: 'حدث خطأ في جلب الحساب' },
      { status: 500 }
    );
  }
}

// تحديث حساب
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const accountId = parseInt(params.id);
    const body = await request.json();
    const { code, name, name_en, parent_id, account_type, account_nature, balance, is_active } = body;

    const db = getDatabase();
    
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
    if (name_en !== undefined) {
      updateFields.push('name_en = ?');
      updateValues.push(name_en || null);
    }
    if (parent_id !== undefined) {
      updateFields.push('parent_id = ?');
      updateValues.push(parent_id || null);
      
      // تحديث المستوى
      let level = 1;
      if (parent_id) {
        const parent = db.prepare('SELECT level FROM chart_of_accounts WHERE id = ?').get(parent_id) as any;
        if (parent) {
          level = parent.level + 1;
        }
      }
      updateFields.push('level = ?');
      updateValues.push(level);
    }
    if (account_type) {
      updateFields.push('account_type = ?');
      updateValues.push(account_type);
    }
    if (account_nature) {
      updateFields.push('account_nature = ?');
      updateValues.push(account_nature);
    }
    if (balance !== undefined) {
      updateFields.push('balance = ?');
      updateValues.push(balance);
    }
    if (is_active !== undefined) {
      updateFields.push('is_active = ?');
      updateValues.push(is_active ? 1 : 0);
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(accountId);

    if (updateFields.length === 0) {
      return NextResponse.json(
        { error: 'لا توجد بيانات للتحديث' },
        { status: 400 }
      );
    }

    const sql = `UPDATE chart_of_accounts SET ${updateFields.join(', ')} WHERE id = ?`;
    db.prepare(sql).run(...updateValues);

    const updatedAccount = db.prepare('SELECT * FROM chart_of_accounts WHERE id = ?').get(accountId);
    return NextResponse.json(updatedAccount);
  } catch (error) {
    console.error('خطأ في تحديث الحساب:', error);
    return NextResponse.json(
      { error: 'حدث خطأ في تحديث الحساب' },
      { status: 500 }
    );
  }
}

// حذف حساب
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const accountId = parseInt(params.id);
    const db = getDatabase();

    // التحقق من عدم وجود حسابات فرعية
    const children = db.prepare('SELECT id FROM chart_of_accounts WHERE parent_id = ?').get(accountId);
    if (children) {
      return NextResponse.json(
        { error: 'لا يمكن حذف حساب له حسابات فرعية' },
        { status: 400 }
      );
    }

    // التحقق من عدم استخدام الحساب في القيود
    const journalUsage = db.prepare('SELECT id FROM journal_entry_details WHERE account_id = ?').get(accountId);
    if (journalUsage) {
      return NextResponse.json(
        { error: 'لا يمكن حذف حساب مستخدم في القيود المحاسبية' },
        { status: 400 }
      );
    }

    db.prepare('DELETE FROM chart_of_accounts WHERE id = ?').run(accountId);

    return NextResponse.json({
      message: 'تم حذف الحساب بنجاح'
    });
  } catch (error) {
    console.error('خطأ في حذف الحساب:', error);
    return NextResponse.json(
      { error: 'حدث خطأ في حذف الحساب' },
      { status: 500 }
    );
  }
}