import { NextRequest, NextResponse } from 'next/server';
import { queryOne, query } from '@/lib/db-sqlite';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');
    const warehouseId = searchParams.get('warehouseId');
    const multiple = searchParams.get('multiple'); // e.g. multiple=1, warehouseId=1

    // إرجاع الأرصدة لجميع الأصناف في مخزن معين
    if (multiple && warehouseId) {
       const balances = query(`
         SELECT product_id, quantity 
         FROM inventory_balance 
         WHERE warehouse_id = ?
       `, [parseInt(warehouseId)]);
       
       return NextResponse.json({ success: true, data: balances });
    }

    if (!productId || !warehouseId) {
      return NextResponse.json(
        { success: false, error: 'معرف الصنف والمخزن مطلوبان' },
        { status: 400 }
      );
    }

    const balance = queryOne<{ quantity: number }>(
      'SELECT quantity FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?',
      [parseInt(productId), parseInt(warehouseId)]
    );

    return NextResponse.json({ 
      success: true, 
      data: { quantity: balance?.quantity ?? 0 } 
    });
  } catch (error) {
    console.error('Error fetching inventory balance:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء فحص الرصيد' },
      { status: 500 }
    );
  }
}
