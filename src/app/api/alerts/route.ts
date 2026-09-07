import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/alerts - تنبيهات النظام (مخزون منخفض، مستحقات، صلاحية عروض)
export async function GET() {
  try {
    const db = getDatabase();
    const alerts: {
      type: 'low_stock' | 'out_of_stock' | 'quote_expiring' | 'pending_orders' | 'pending_expenses';
      severity: 'warning' | 'danger' | 'info';
      title: string;
      message: string;
      count: number;
      link: string;
    }[] = [];

    // 1. مخزون نفذ تماماً
    const outOfStock = db.prepare(`
      SELECT COUNT(DISTINCT p.id) AS cnt
      FROM products p
      WHERE p.status = 'active'
        AND NOT EXISTS (
          SELECT 1 FROM inventory_balance ib
          WHERE ib.product_id = p.id AND ib.quantity > 0
        )
    `).get() as any;
    if (outOfStock?.cnt > 0) {
      alerts.push({
        type: 'out_of_stock', severity: 'danger',
        title: 'أصناف نفذت من المخزون',
        message: `${outOfStock.cnt} صنف نفذ من المخزون بالكامل`,
        count: outOfStock.cnt, link: '/inventory/reports',
      });
    }

    // 2. مخزون منخفض (أقل من الحد الأدنى لكن لم ينفد)
    const lowStock = db.prepare(`
      SELECT COUNT(DISTINCT p.id) AS cnt
      FROM products p
      JOIN inventory_balance ib ON ib.product_id = p.id
      WHERE p.status = 'active'
        AND p.min_stock > 0
        AND ib.quantity > 0
        AND ib.quantity <= p.min_stock
    `).get() as any;
    if (lowStock?.cnt > 0) {
      alerts.push({
        type: 'low_stock', severity: 'warning',
        title: 'أصناف بمخزون منخفض',
        message: `${lowStock.cnt} صنف وصل إلى الحد الأدنى للمخزون`,
        count: lowStock.cnt, link: '/inventory/reports',
      });
    }

    // 3. عروض أسعار قاربت على الانتهاء (خلال 3 أيام)
    const expiringQuotes = db.prepare(`
      SELECT COUNT(*) AS cnt FROM price_quotes
      WHERE status = 'draft'
        AND valid_until IS NOT NULL
        AND DATE(valid_until) BETWEEN DATE('now') AND DATE('now', '+3 days')
    `).get() as any;
    if (expiringQuotes?.cnt > 0) {
      alerts.push({
        type: 'quote_expiring', severity: 'warning',
        title: 'عروض أسعار قاربت على الانتهاء',
        message: `${expiringQuotes.cnt} عرض سعر ستنتهي صلاحيته خلال 3 أيام`,
        count: expiringQuotes.cnt, link: '/price-quotes',
      });
    }

    // 4. أوامر شراء معلقة
    const pendingOrders = db.prepare(`
      SELECT COUNT(*) AS cnt FROM purchase_orders WHERE status = 'draft'
    `).get() as any;
    if (pendingOrders?.cnt > 0) {
      alerts.push({
        type: 'pending_orders', severity: 'info',
        title: 'أوامر شراء معلقة',
        message: `${pendingOrders.cnt} أمر شراء في انتظار التنفيذ`,
        count: pendingOrders.cnt, link: '/purchase-orders',
      });
    }

    // 5. مصروفات معلقة بانتظار الاعتماد
    const pendingExpenses = db.prepare(`
      SELECT COUNT(*) AS cnt FROM expenses WHERE status = 'pending'
    `).get() as any;
    if (pendingExpenses?.cnt > 0) {
      alerts.push({
        type: 'pending_expenses', severity: 'info',
        title: 'مصروفات بانتظار الاعتماد',
        message: `${pendingExpenses.cnt} مصروف في انتظار الاعتماد`,
        count: pendingExpenses.cnt, link: '/expenses',
      });
    }

    return NextResponse.json({ success: true, data: alerts, total: alerts.length });
  } catch (error) {
    console.error('Error fetching alerts:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في جلب التنبيهات' }, { status: 500 });
  }
}
