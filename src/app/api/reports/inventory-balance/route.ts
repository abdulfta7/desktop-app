import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/reports/inventory-balance - تقرير أرصدة المخزون
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const warehouseId = searchParams.get('warehouseId');
    const categoryId = searchParams.get('categoryId');
    const lowStockOnly = searchParams.get('lowStockOnly') === 'true';

    const db = getDatabase();

    let sql = `
      SELECT
        p.id            AS product_id,
        p.code          AS product_code,
        p.name          AS product_name,
        p.barcode,
        p.category_id,
        cat.name        AS category_name,
        p.unit_id,
        u.name          AS unit_name,
        p.purchase_price,
        p.average_cost,
        p.sale_price,
        p.min_stock,
        p.status        AS product_status,
        p.tax_rate,
        w.id            AS warehouse_id,
        w.code          AS warehouse_code,
        w.name          AS warehouse_name,
        COALESCE(ib.quantity, 0)   AS current_quantity,
        COALESCE(ib.total_cost, 0) AS current_cost,
        CASE
          WHEN COALESCE(ib.quantity, 0) = 0 THEN 'out'
          WHEN COALESCE(ib.quantity, 0) <= p.min_stock THEN 'low'
          ELSE 'normal'
        END AS stock_level
      FROM products p
      CROSS JOIN warehouses w
      LEFT JOIN inventory_balance ib ON ib.product_id = p.id AND ib.warehouse_id = w.id
      LEFT JOIN categories cat ON p.category_id = cat.id
      LEFT JOIN units u ON p.unit_id = u.id
      WHERE p.status = 'active' AND w.status = 'active'
    `;

    const params: any[] = [];

    if (warehouseId) {
      sql += ' AND w.id = ?';
      params.push(parseInt(warehouseId));
    }
    if (categoryId) {
      sql += ' AND p.category_id = ?';
      params.push(parseInt(categoryId));
    }
    if (lowStockOnly) {
      sql += ` AND (
        COALESCE(ib.quantity, 0) = 0
        OR COALESCE(ib.quantity, 0) <= p.min_stock
      )`;
    }

    sql += ' ORDER BY p.code, w.code';

    const items = db.prepare(sql).all(...params) as any[];

    // إحصائيات
    const summary = {
      totalItems: items.length,
      totalQuantity: items.reduce((s, r) => s + r.current_quantity, 0),
      totalValue: items.reduce((s, r) => s + (r.current_quantity * (r.average_cost || r.purchase_price || 0)), 0),
      lowStockItems: items.filter(r => r.stock_level === 'low').length,
      outOfStockItems: items.filter(r => r.stock_level === 'out').length,
      normalStockItems: items.filter(r => r.stock_level === 'normal').length,
    };

    // حساب average_cost من المتوسط الفعلي
    const enriched = items.map(r => ({
      ...r,
      average_cost: r.current_quantity > 0
        ? r.current_cost / r.current_quantity
        : (r.average_cost || r.purchase_price || 0),
      total_value: r.current_quantity * (
        r.current_quantity > 0
          ? r.current_cost / r.current_quantity
          : (r.average_cost || r.purchase_price || 0)
      ),
    }));

    return NextResponse.json({ success: true, items: enriched, summary });
  } catch (error) {
    console.error('Error generating inventory balance report:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في جلب تقرير المخزون' }, { status: 500 });
  }
}
