import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/inventory-movements - الحصول على حركات المخزون
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const productId = searchParams.get('productId');
    const warehouseId = searchParams.get('warehouseId');
    const movementType = searchParams.get('movementType');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const db = getDatabase();
    let query = `
      SELECT im.*, 
             p.name as product_name, p.code as product_code,
             w.name as warehouse_name, w.code as warehouse_code
      FROM inventory_movements im
      LEFT JOIN products p ON im.product_id = p.id
      LEFT JOIN warehouses w ON im.warehouse_id = w.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (productId) {
      query += ' AND im.product_id = ?';
      params.push(productId);
    }
    if (warehouseId) {
      query += ' AND im.warehouse_id = ?';
      params.push(warehouseId);
    }
    if (movementType) {
      query += ' AND im.movement_type = ?';
      params.push(movementType);
    }
    if (startDate) {
      query += ' AND im.created_at >= ?';
      params.push(startDate);
    }
    if (endDate) {
      query += ' AND im.created_at <= ?';
      params.push(endDate);
    }

    query += ' ORDER BY im.created_at DESC';

    const movements = db.prepare(query).all(...params);
    
    return NextResponse.json(movements);
  } catch (error) {
    console.error('Error fetching inventory movements:', error);
    return NextResponse.json({ error: 'Failed to fetch inventory movements' }, { status: 500 });
  }
}

// POST /api/inventory-movements - إضافة حركة مخزون جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      product_id, 
      warehouse_id, 
      movement_type, 
      quantity, 
      unit_cost, 
      notes,
      reference_type,
      reference_id 
    } = body;

    if (!product_id || !warehouse_id || !movement_type || !quantity) {
      return NextResponse.json({ 
        error: 'Product ID, warehouse ID, movement type, and quantity are required' 
      }, { status: 400 });
    }

    const db = getDatabase();
    
    // حساب التكلفة الإجمالية
    const total_cost = (unit_cost || 0) * quantity;

    // إضافة حركة المخزون
    const result = db.prepare(`
      INSERT INTO inventory_movements 
      (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, notes, reference_type, reference_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(product_id, warehouse_id, movement_type, quantity, unit_cost || 0, total_cost, notes || null, reference_type || null, reference_id || null);

    // تحديث رصيد المخزون
    const existingBalance = db.prepare(`
      SELECT * FROM inventory_balance 
      WHERE product_id = ? AND warehouse_id = ?
    `).get(product_id, warehouse_id) as any;

    if (existingBalance) {
      // تحديث الرصيد الموجود
      let newQuantity = existingBalance.quantity;
      let newTotalCost = existingBalance.total_cost;

      if (movement_type === 'opening' || movement_type === 'purchase' || movement_type === 'purchase_return' || movement_type === 'count') {
        newQuantity += quantity;
        newTotalCost += total_cost;
      } else if (movement_type === 'sale' || movement_type === 'sale_return' || movement_type === 'adjustment') {
        newQuantity -= quantity;
        newTotalCost -= total_cost;
      }

      db.prepare(`
        UPDATE inventory_balance 
        SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
        WHERE product_id = ? AND warehouse_id = ?
      `).run(newQuantity, newTotalCost, product_id, warehouse_id);
    } else {
      // إنشاء رصيد جديد
      let newQuantity = 0;
      let newTotalCost = 0;

      if (movement_type === 'opening' || movement_type === 'purchase' || movement_type === 'purchase_return' || movement_type === 'count') {
        newQuantity = quantity;
        newTotalCost = total_cost;
      }

      db.prepare(`
        INSERT INTO inventory_balance (product_id, warehouse_id, quantity, total_cost)
        VALUES (?, ?, ?, ?)
      `).run(product_id, warehouse_id, newQuantity, newTotalCost);
    }

    // تحديث متوسط التكلفة للصنف
    if (movement_type === 'purchase' || movement_type === 'opening' || movement_type === 'count') {
      const totalBalance = db.prepare(`
        SELECT SUM(quantity) as total_qty, SUM(total_cost) as total_cost 
        FROM inventory_balance 
        WHERE product_id = ? AND quantity > 0
      `).get(product_id) as any;

      if (totalBalance && totalBalance.total_qty > 0) {
        const averageCost = totalBalance.total_cost / totalBalance.total_qty;
        db.prepare(`
          UPDATE products 
          SET average_cost = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(averageCost, product_id);
      }
    }

    const newMovement = db.prepare('SELECT * FROM inventory_movements WHERE id = ?').get(result.lastInsertRowid);
    
    return NextResponse.json(newMovement, { status: 201 });
  } catch (error) {
    console.error('Error creating inventory movement:', error);
    return NextResponse.json({ error: 'Failed to create inventory movement' }, { status: 500 });
  }
}