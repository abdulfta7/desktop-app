import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/inventory-movements/[id] - الحصول على حركة مخزون معينة
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const movement = db.prepare(`
      SELECT im.*, 
             p.name as product_name, p.code as product_code,
             w.name as warehouse_name, w.code as warehouse_code
      FROM inventory_movements im
      LEFT JOIN products p ON im.product_id = p.id
      LEFT JOIN warehouses w ON im.warehouse_id = w.id
      WHERE im.id = ?
    `).get(params.id);
    
    if (!movement) {
      return NextResponse.json({ error: 'Inventory movement not found' }, { status: 404 });
    }
    
    return NextResponse.json(movement);
  } catch (error) {
    console.error('Error fetching inventory movement:', error);
    return NextResponse.json({ error: 'Failed to fetch inventory movement' }, { status: 500 });
  }
}

// DELETE /api/inventory-movements/[id] - حذف حركة مخزون
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    
    // الحصول على بيانات الحركة قبل الحذف
    const movement = db.prepare('SELECT * FROM inventory_movements WHERE id = ?').get(params.id) as any;
    
    if (!movement) {
      return NextResponse.json({ error: 'Inventory movement not found' }, { status: 404 });
    }

    // التراجع عن تأثير الحركة على رصيد المخزون
    const existingBalance = db.prepare(`
      SELECT * FROM inventory_balance 
      WHERE product_id = ? AND warehouse_id = ?
    `).get(movement.product_id, movement.warehouse_id) as any;

    if (existingBalance) {
      let newQuantity = existingBalance.quantity;
      let newTotalCost = existingBalance.total_cost;

      // عكس تأثير الحركة
      if (movement.movement_type === 'opening' || movement.movement_type === 'purchase' || movement.movement_type === 'purchase_return' || movement.movement_type === 'count') {
        newQuantity -= movement.quantity;
        newTotalCost -= movement.total_cost;
      } else if (movement.movement_type === 'sale' || movement.movement_type === 'sale_return' || movement.movement_type === 'adjustment') {
        newQuantity += movement.quantity;
        newTotalCost += movement.total_cost;
      }

      db.prepare(`
        UPDATE inventory_balance 
        SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
        WHERE product_id = ? AND warehouse_id = ?
      `).run(newQuantity, newTotalCost, movement.product_id, movement.warehouse_id);
    }

    // حذف الحركة
    const result = db.prepare('DELETE FROM inventory_movements WHERE id = ?').run(params.id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Inventory movement not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Inventory movement deleted successfully' });
  } catch (error) {
    console.error('Error deleting inventory movement:', error);
    return NextResponse.json({ error: 'Failed to delete inventory movement' }, { status: 500 });
  }
}