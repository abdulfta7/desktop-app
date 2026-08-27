import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/reports/inventory-balance - تقرير رصيد المخزون
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const warehouseId = searchParams.get('warehouseId');
    const categoryId = searchParams.get('categoryId');
    const lowStockOnly = searchParams.get('lowStockOnly') === 'true';

    const db = getDatabase();
    
    let query = `
      SELECT 
        ib.product_id,
        p.code as product_code,
        p.name as product_name,
        p.barcode,
        p.category_id,
        c.name as category_name,
        p.unit_id,
        u.name as unit_name,
        ib.warehouse_id,
        w.code as warehouse_code,
        w.name as warehouse_name,
        ib.quantity as current_quantity,
        ib.total_cost as current_cost,
        p.average_cost,
        p.purchase_price,
        p.sale_price,
        p.min_stock,
        p.status as product_status,
        CASE 
          WHEN ib.quantity <= p.min_stock THEN 'critical'
          WHEN ib.quantity <= p.min_stock * 1.5 THEN 'low'
          ELSE 'normal'
        END as stock_level
      FROM inventory_balance ib
      LEFT JOIN products p ON ib.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN units u ON p.unit_id = u.id
      LEFT JOIN warehouses w ON ib.warehouse_id = w.id
      WHERE p.status = 'active'
    `;
    const params: any[] = [];

    if (warehouseId) {
      query += ' AND ib.warehouse_id = ?';
      params.push(warehouseId);
    }
    if (categoryId) {
      query += ' AND p.category_id = ?';
      params.push(categoryId);
    }
    if (lowStockOnly) {
      query += ' AND ib.quantity <= p.min_stock';
    }

    query += ' ORDER BY p.code';

    const inventoryBalance = db.prepare(query).all(...params);
    
    // حساب الإجماليات
    const totals = inventoryBalance.reduce((acc: any, item: any) => {
      acc.total_quantity += item.current_quantity || 0;
      acc.total_cost += item.current_cost || 0;
      acc.total_value += (item.current_quantity || 0) * (item.average_cost || 0);
      return acc;
    }, { total_quantity: 0, total_cost: 0, total_value: 0 });

    return NextResponse.json({
      items: inventoryBalance,
      totals
    });
  } catch (error) {
    console.error('Error generating inventory balance report:', error);
    return NextResponse.json({ error: 'Failed to generate inventory balance report' }, { status: 500 });
  }
}