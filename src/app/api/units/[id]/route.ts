import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/units/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const unit = db.prepare('SELECT * FROM units WHERE id = ?').get(params.id);
    if (!unit) return NextResponse.json({ success: false, error: 'الوحدة غير موجودة' }, { status: 404 });
    return NextResponse.json({ success: true, data: unit });
  } catch (error) {
    console.error('Error fetching unit:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ' }, { status: 500 });
  }
}

// PUT /api/units/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { code, name, symbol, is_active } = body;

    const db = getDatabase();
    const unit = db.prepare('SELECT * FROM units WHERE id = ?').get(params.id);
    if (!unit) return NextResponse.json({ success: false, error: 'الوحدة غير موجودة' }, { status: 404 });

    db.prepare(`
      UPDATE units
      SET code = ?, name = ?, symbol = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      code ?? (unit as any).code,
      name ?? (unit as any).name,
      symbol ?? (unit as any).symbol,
      is_active ?? (unit as any).is_active,
      params.id
    );

    return NextResponse.json({ success: true, message: 'تم تحديث الوحدة بنجاح' });
  } catch (error) {
    console.error('Error updating unit:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في التحديث' }, { status: 500 });
  }
}

// DELETE /api/units/[id]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const used = db.prepare('SELECT id FROM products WHERE unit_id = ? LIMIT 1').get(params.id);
    if (used) {
      return NextResponse.json({ success: false, error: 'لا يمكن حذف وحدة مرتبطة بأصناف' }, { status: 400 });
    }
    const result = db.prepare('DELETE FROM units WHERE id = ?').run(params.id);
    if (result.changes === 0) return NextResponse.json({ success: false, error: 'الوحدة غير موجودة' }, { status: 404 });
    return NextResponse.json({ success: true, message: 'تم حذف الوحدة بنجاح' });
  } catch (error) {
    console.error('Error deleting unit:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في الحذف' }, { status: 500 });
  }
}
