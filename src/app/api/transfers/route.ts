import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/transfers - الحصول على جميع التحويلات
export async function GET() {
  try {
    const db = getDatabase();
    const transfers = db.prepare(`
      SELECT t.*,
             w1.name as from_warehouse_name, w1.code as from_warehouse_code,
             w2.name as to_warehouse_name, w2.code as to_warehouse_code,
             u.full_name as created_by_name
      FROM transfers t
      LEFT JOIN warehouses w1 ON t.from_type = 'warehouse' AND t.from_id = w1.id
      LEFT JOIN warehouses w2 ON t.to_type = 'warehouse' AND t.to_id = w2.id
      LEFT JOIN users u ON t.created_by = u.id
      ORDER BY t.created_at DESC
    `).all();
    
    return NextResponse.json(transfers);
  } catch (error) {
    console.error('Error fetching transfers:', error);
    return NextResponse.json({ error: 'Failed to fetch transfers' }, { status: 500 });
  }
}

// POST /api/transfers - إضافة تحويل جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      transfer_date,
      from_type,
      from_id,
      to_type,
      to_id,
      amount,
      notes,
      details // array of { product_id, quantity, unit_cost }
    } = body;

    if (!from_type || !from_id || !to_type || !to_id) {
      return NextResponse.json({ 
        error: 'From type, from ID, to type, and to ID are required' 
      }, { status: 400 });
    }

    const db = getDatabase();
    
    // إنشاء رقم التحويل
    const transferNumber = `TRF${Date.now()}`;

    // إضافة التحويل
    const result = db.prepare(`
      INSERT INTO transfers 
      (transfer_number, transfer_date, from_type, from_id, to_type, to_id, amount, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft')
    `).run(transferNumber, transfer_date || new Date().toISOString().split('T')[0], from_type, from_id, to_type, to_id, amount || 0, notes || null);

    const transferId = result.lastInsertRowid as number;

    // إضافة تفاصيل التحويل (تحويل مخزون)
    if (details && Array.isArray(details) && from_type === 'warehouse' && to_type === 'warehouse') {
      for (const detail of details) {
        const { product_id, quantity, unit_cost } = detail;
        const total_cost = (unit_cost || 0) * quantity;

        // إضافة تفاصيل التحويل
        db.prepare(`
          INSERT INTO transfer_details (transfer_id, product_id, quantity, unit_cost, total_cost)
          VALUES (?, ?, ?, ?, ?)
        `).run(transferId, product_id, quantity, unit_cost || 0, total_cost);

        // إنشاء حركة إخراج من المخزن المصدر
        db.prepare(`
          INSERT INTO inventory_movements 
          (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id)
          VALUES (?, ?, 'transfer', ?, ?, ?, 'transfer', ?)
        `).run(product_id, from_id, quantity, unit_cost || 0, total_cost, transferId);

        // تحديث رصيد المخزن المصدر
        const existingBalance = db.prepare(`
          SELECT * FROM inventory_balance 
          WHERE product_id = ? AND warehouse_id = ?
        `).get(product_id, from_id) as any;

        if (existingBalance) {
          const newQuantity = existingBalance.quantity - quantity;
          const newTotalCost = existingBalance.total_cost - total_cost;
          db.prepare(`
            UPDATE inventory_balance 
            SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
            WHERE product_id = ? AND warehouse_id = ?
          `).run(newQuantity, newTotalCost, product_id, from_id);
        }

        // إنشاء حركة إدخال للمخزن المستهدف
        db.prepare(`
          INSERT INTO inventory_movements 
          (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id)
          VALUES (?, ?, 'transfer', ?, ?, ?, 'transfer', ?)
        `).run(product_id, to_id, quantity, unit_cost || 0, total_cost, transferId);

        // تحديث رصيد المخزن المستهدف
        const targetBalance = db.prepare(`
          SELECT * FROM inventory_balance 
          WHERE product_id = ? AND warehouse_id = ?
        `).get(product_id, to_id) as any;

        if (targetBalance) {
          const newQuantity = targetBalance.quantity + quantity;
          const newTotalCost = targetBalance.total_cost + total_cost;
          db.prepare(`
            UPDATE inventory_balance 
            SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
            WHERE product_id = ? AND warehouse_id = ?
          `).run(newQuantity, newTotalCost, product_id, to_id);
        } else {
          db.prepare(`
            INSERT INTO inventory_balance (product_id, warehouse_id, quantity, total_cost)
            VALUES (?, ?, ?, ?)
          `).run(product_id, to_id, quantity, total_cost);
        }
      }
    }

    const newTransfer = db.prepare('SELECT * FROM transfers WHERE id = ?').get(transferId);
    
    return NextResponse.json(newTransfer, { status: 201 });
  } catch (error) {
    console.error('Error creating transfer:', error);
    return NextResponse.json({ error: 'Failed to create transfer' }, { status: 500 });
  }
}