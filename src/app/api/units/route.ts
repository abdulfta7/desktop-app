import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/units - الحصول على جميع وحدات القياس
export async function GET() {
  try {
    const db = getDatabase();
    const units = db.prepare(`
      SELECT * FROM units
      WHERE is_active = 1
      ORDER BY code
    `).all();
    return NextResponse.json({ success: true, data: units });
  } catch (error) {
    console.error('Error fetching units:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في جلب وحدات القياس' }, { status: 500 });
  }
}

// POST /api/units - إضافة وحدة قياس جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, symbol } = body;

    if (!code || !name) {
      return NextResponse.json({ success: false, error: 'الكود والاسم مطلوبان' }, { status: 400 });
    }

    const db = getDatabase();
    const existing = db.prepare('SELECT id FROM units WHERE code = ?').get(code);
    if (existing) {
      return NextResponse.json({ success: false, error: 'كود الوحدة موجود بالفعل' }, { status: 400 });
    }

    const result = db.prepare(`
      INSERT INTO units (code, name, symbol)
      VALUES (?, ?, ?)
    `).run(code, name, symbol || null);

    const unit = db.prepare('SELECT * FROM units WHERE id = ?').get(result.lastInsertRowid);
    return NextResponse.json({ success: true, data: unit }, { status: 201 });
  } catch (error) {
    console.error('Error creating unit:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في إضافة وحدة القياس' }, { status: 500 });
  }
}
