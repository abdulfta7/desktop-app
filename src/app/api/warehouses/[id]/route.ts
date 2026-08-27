import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/warehouses/[id] - الحصول على مخزن معين
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const warehouse = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(params.id);
    
    if (!warehouse) {
      return NextResponse.json({ error: 'Warehouse not found' }, { status: 404 });
    }
    
    return NextResponse.json(warehouse);
  } catch (error) {
    console.error('Error fetching warehouse:', error);
    return NextResponse.json({ error: 'Failed to fetch warehouse' }, { status: 500 });
  }
}

// PUT /api/warehouses/[id] - تحديث مخزن
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { code, name, location, manager, status } = body;

    const db = getDatabase();
    const result = db.prepare(`
      UPDATE warehouses 
      SET code = ?, name = ?, location = ?, manager = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(code, name, location || null, manager || null, status || 'active', params.id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Warehouse not found' }, { status: 404 });
    }

    const updatedWarehouse = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(params.id);
    return NextResponse.json(updatedWarehouse);
  } catch (error) {
    console.error('Error updating warehouse:', error);
    return NextResponse.json({ error: 'Failed to update warehouse' }, { status: 500 });
  }
}

// DELETE /api/warehouses/[id] - حذف مخزن
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    
    // التحقق من وجود حركات مخزون مرتبطة
    const movementsCount = db.prepare('SELECT COUNT(*) as count FROM inventory_movements WHERE warehouse_id = ?').get(params.id) as { count: number };
    
    if (movementsCount.count > 0) {
      return NextResponse.json({ error: 'Cannot delete warehouse with inventory movements' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM warehouses WHERE id = ?').run(params.id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Warehouse not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Warehouse deleted successfully' });
  } catch (error) {
    console.error('Error deleting warehouse:', error);
    return NextResponse.json({ error: 'Failed to delete warehouse' }, { status: 500 });
  }
}