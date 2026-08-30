import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/inventory-count - الحصول على جرد المخزون
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const warehouseId = searchParams.get('warehouseId');
    const productId = searchParams.get('productId');

    const db = getDatabase();
    
    let query = `
      SELECT 
        ib.product_id,
        p.code as product_code,
        p.name as product_name,
        p.unit_id,
        u.name as unit_name,
        ib.warehouse_id,
        w.code as warehouse_code,
        w.name as warehouse_name,
        ib.quantity as system_quantity,
        ib.total_cost as system_cost,
        p.average_cost,
        p.min_stock
      FROM inventory_balance ib
      LEFT JOIN products p ON ib.product_id = p.id
      LEFT JOIN units u ON p.unit_id = u.id
      LEFT JOIN warehouses w ON ib.warehouse_id = w.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (warehouseId) {
      query += ' AND ib.warehouse_id = ?';
      params.push(warehouseId);
    }
    if (productId) {
      query += ' AND ib.product_id = ?';
      params.push(productId);
    }

    query += ' ORDER BY p.code';

    const inventoryCount = db.prepare(query).all(...params);
    
    return NextResponse.json({ success: true, data: inventoryCount });
  } catch (error) {
    console.error('Error fetching inventory count:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch inventory count' }, { status: 500 });
  }
}

// POST /api/inventory-count - تنفيذ جرد المخزون
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      warehouse_id,
      count_date,
      items // array of { product_id, counted_quantity, notes }
    } = body;

    if (!warehouse_id || !items || !Array.isArray(items)) {
      return NextResponse.json({ 
        error: 'Warehouse ID and items array are required' 
      }, { status: 400 });
    }

    const db = getDatabase();
    const results = [];

    for (const item of items) {
      const { product_id, counted_quantity, notes } = item;

      // الحصول على الرصيد الحالي
      const currentBalance = db.prepare(`
        SELECT * FROM inventory_balance 
        WHERE product_id = ? AND warehouse_id = ?
      `).get(product_id, warehouse_id) as any;

      const systemQuantity = currentBalance ? currentBalance.quantity : 0;
      const difference = counted_quantity - systemQuantity;

      if (difference !== 0) {
        // الحصول على متوسط التكلفة
        const product = db.prepare('SELECT average_cost FROM products WHERE id = ?').get(product_id) as any;
        const unitCost = product ? product.average_cost : 0;
        const totalCost = Math.abs(difference) * unitCost;

        // إنشاء حركة تعديل
        const movementType = difference > 0 ? 'count' : 'adjustment';
        const movementQuantity = Math.abs(difference);

        db.prepare(`
          INSERT INTO inventory_movements 
          (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, notes, reference_type, reference_id)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'inventory_count', NULL)
        `).run(product_id, warehouse_id, movementType, movementQuantity, unitCost, totalCost, notes || null);

        // تحديث رصيد المخزون
        if (currentBalance) {
          const newQuantity = counted_quantity;
          const newTotalCost = newQuantity * unitCost;
          db.prepare(`
            UPDATE inventory_balance 
            SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
            WHERE product_id = ? AND warehouse_id = ?
          `).run(newQuantity, newTotalCost, product_id, warehouse_id);
        } else {
          db.prepare(`
            INSERT INTO inventory_balance (product_id, warehouse_id, quantity, total_cost)
            VALUES (?, ?, ?, ?)
          `).run(product_id, warehouse_id, counted_quantity, counted_quantity * unitCost);
        }

        results.push({
          product_id,
          system_quantity: systemQuantity,
          counted_quantity,
          difference,
          adjustment_made: true
        });
      } else {
        results.push({
          product_id,
          system_quantity: systemQuantity,
          counted_quantity,
          difference: 0,
          adjustment_made: false
        });
      }
    }

    return NextResponse.json({ 
      success: true,
      message: 'Inventory count completed successfully',
      results 
    }, { status: 201 });
  } catch (error) {
    console.error('Error processing inventory count:', error);
    return NextResponse.json({ success: false, error: 'Failed to process inventory count' }, { status: 500 });
  }
}