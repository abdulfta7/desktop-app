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
        error: 'من ومإلى مطلوبان'
      }, { status: 400 });
    }

    const db = getDatabase();

    // ─── التحقق من الرصيد قبل البدء ───────────────────────────────────
    if (from_type === 'warehouse' && to_type === 'warehouse' && details?.length) {
      for (const detail of details) {
        const { product_id, quantity } = detail;

        if (!product_id || !quantity || quantity <= 0) {
          return NextResponse.json({
            success: false,
            error: 'بيانات الصنف غير صحيحة - الكمية يجب أن تكون أكبر من صفر'
          }, { status: 400 });
        }

        const balance = db.prepare(
          'SELECT quantity FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?'
        ).get(product_id, from_id) as any;

        const available = balance?.quantity ?? 0;

        if (available < quantity) {
          const product = db.prepare('SELECT name, code FROM products WHERE id = ?').get(product_id) as any;
          const warehouse = db.prepare('SELECT name FROM warehouses WHERE id = ?').get(from_id) as any;
          return NextResponse.json({
            success: false,
            error: `الكمية المتاحة للصنف "${product?.name || product_id}" في مخزن "${warehouse?.name || from_id}" هي ${available} فقط، لا يمكن تحويل ${quantity}`
          }, { status: 400 });
        }
      }
    }

    // ─── تنفيذ التحويل داخل transaction ───────────────────────────────
    const createTransfer = db.transaction(() => {
      const transferNumber = `TRF${Date.now()}`;

      const result = db.prepare(`
        INSERT INTO transfers
          (transfer_number, transfer_date, from_type, from_id, to_type, to_id, amount, notes, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'posted')
      `).run(
        transferNumber,
        transfer_date || new Date().toISOString().split('T')[0],
        from_type, from_id, to_type, to_id,
        amount || 0,
        notes || null
      );

      const transferId = result.lastInsertRowid as number;

      if (from_type === 'warehouse' && to_type === 'warehouse' && details?.length) {
        for (const detail of details) {
          const { product_id, quantity } = detail;

          // نجلب التكلفة الفعلية من رصيد المخزون (متوسط التكلفة)
          const bal = db.prepare(
            'SELECT quantity, total_cost FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?'
          ).get(product_id, from_id) as any;

          const currentQty = bal?.quantity || 0;
          const currentCost = bal?.total_cost || 0;
          const unitCost = currentQty > 0 ? currentCost / currentQty : (detail.unit_cost || 0);
          const moveCost = quantity * unitCost;

          // إضافة تفاصيل التحويل
          db.prepare(`
            INSERT INTO transfer_details (transfer_id, product_id, quantity, unit_cost, total_cost)
            VALUES (?, ?, ?, ?, ?)
          `).run(transferId, product_id, quantity, unitCost, moveCost);

          // ─── المخزن المصدر: خصم ───────────────────────────────────
          const newFromQty = currentQty - quantity;
          const newFromCost = currentCost - moveCost;

          db.prepare(`
            UPDATE inventory_balance
            SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
            WHERE product_id = ? AND warehouse_id = ?
          `).run(newFromQty, Math.max(0, newFromCost), product_id, from_id);

          db.prepare(`
            INSERT INTO inventory_movements
              (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id, notes)
            VALUES (?, ?, 'transfer', ?, ?, ?, 'transfer', ?, ?)
          `).run(product_id, from_id, -quantity, unitCost, moveCost, transferId, `تحويل صادر ${transferNumber}`);

          // ─── المخزن المستهدف: إضافة ──────────────────────────────
          const targetBal = db.prepare(
            'SELECT quantity, total_cost FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?'
          ).get(product_id, to_id) as any;

          if (targetBal) {
            db.prepare(`
              UPDATE inventory_balance
              SET quantity = ?, total_cost = ?, updated_at = CURRENT_TIMESTAMP
              WHERE product_id = ? AND warehouse_id = ?
            `).run(targetBal.quantity + quantity, targetBal.total_cost + moveCost, product_id, to_id);
          } else {
            db.prepare(`
              INSERT INTO inventory_balance (product_id, warehouse_id, quantity, total_cost)
              VALUES (?, ?, ?, ?)
            `).run(product_id, to_id, quantity, moveCost);
          }

          db.prepare(`
            INSERT INTO inventory_movements
              (product_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id, notes)
            VALUES (?, ?, 'transfer', ?, ?, ?, 'transfer', ?, ?)
          `).run(product_id, to_id, quantity, unitCost, moveCost, transferId, `تحويل وارد ${transferNumber}`);
        }
      }

      return db.prepare('SELECT * FROM transfers WHERE id = ?').get(transferId);
    });

    const newTransfer = createTransfer();
    return NextResponse.json({ success: true, data: newTransfer }, { status: 201 });

  } catch (error) {
    console.error('Error creating transfer:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في إنشاء التحويل: ' + (error as Error).message }, { status: 500 });
  }
}