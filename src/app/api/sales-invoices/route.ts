import { NextRequest, NextResponse } from 'next/server';
import { query, execute, transaction } from '@/lib/db';

// الحصول على جميع فواتير البيع
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId');
    const status = searchParams.get('status');

    let sql = `
      SELECT si.id, si.invoice_number, si.invoice_date, si.customer_id, si.warehouse_id,
             si.sales_representative, si.payment_method, si.due_date, si.subtotal,
             si.discount, si.tax, si.total, si.paid_amount, si.remaining_amount,
             si.cost_of_goods_sold, si.notes, si.status, si.created_at,
             c.name as customer_name, w.name as warehouse_name
      FROM sales_invoices si
      LEFT JOIN customers c ON si.customer_id = c.id
      LEFT JOIN warehouses w ON si.warehouse_id = w.id
    `;
    const params: any[] = [];

    if (customerId) {
      sql += ' WHERE si.customer_id = ?';
      params.push(parseInt(customerId));
    }

    if (status) {
      sql += (customerId ? ' AND' : ' WHERE') + ' si.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY si.invoice_date DESC, si.id DESC';

    const invoices = await query(sql, params);

    return NextResponse.json({ success: true, data: invoices });
  } catch (error) {
    console.error('خطأ في جلب فواتير البيع:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب فواتير البيع' },
      { status: 500 }
    );
  }
}

// إضافة فاتورة بيع جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      invoice_number,
      invoice_date,
      customer_id,
      warehouse_id,
      sales_representative,
      payment_method,
      paid_amount = 0,
      due_date,
      items,
      discount,
      tax_rate,
      notes
    } = body;

    console.log('Creating sales invoice with data:', body);

    if (!invoice_number || !invoice_date || !customer_id || !warehouse_id || !items || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'بيانات الفاتورة مطلوبة' },
        { status: 400 }
      );
    }

    // التحقق من عدم وجود رقم الفاتورة
    const existing = await query('SELECT id FROM sales_invoices WHERE invoice_number = ?', [invoice_number]);
    if (existing.length > 0) {
      return NextResponse.json(
        { success: false, error: 'رقم الفاتورة موجود بالفعل' },
        { status: 400 }
      );
    }

    // التحقق من المخزون
    for (const item of items) {
      if (!item.product_id) continue;
      const balance = await query('SELECT quantity FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?', [parseInt(item.product_id), parseInt(warehouse_id)]);
      const available = balance.length > 0 ? balance[0].quantity : 0;
      if (parseFloat(item.quantity) > available) {
        return NextResponse.json(
          { success: false, error: `الكمية المطلوبة (${item.quantity}) أكبر من الرصيد المتاح (${available}) لأحد الأصناف المختارة` },
          { status: 400 }
        );
      }
    }

    // حساب الإجماليات
    let subtotal = 0;
    let total_tax = 0;
    let total = 0;
    let cost_of_goods_sold = 0;

    const invoiceItems = items.map((item: any) => {
      const itemTotal = item.quantity * item.unit_price;
      const itemDiscount = itemTotal * (item.discount / 100);
      const itemTax = (itemTotal - itemDiscount) * (item.tax_rate / 100);
      const itemFinalTotal = itemTotal - itemDiscount + itemTax;
      
      subtotal += itemTotal;
      total_tax += itemTax;
      total += itemFinalTotal;
      
      return {
        ...item,
        total: itemFinalTotal,
        tax_amount: itemTax
      };
    });

    const totalDiscount = subtotal * (discount / 100);
    const finalSubtotal = subtotal - totalDiscount;
    const finalTotal = finalSubtotal + total_tax;

    // إنشاء الفاتورة باستخدام transaction
    const result = await transaction(async () => {
      // إضافة الفاتورة الرئيسية
      const invoiceResult = execute(
        `INSERT INTO sales_invoices 
         (invoice_number, invoice_date, customer_id, warehouse_id, sales_representative, 
          payment_method, due_date, subtotal, discount, tax, total, paid_amount, 
          remaining_amount, cost_of_goods_sold, notes, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          invoice_number,
          invoice_date,
          parseInt(customer_id),
          parseInt(warehouse_id),
          sales_representative || null,
          payment_method || null,
          due_date || null,
          subtotal,
          totalDiscount,
          total_tax,
          finalTotal,
          parseFloat(paid_amount) || 0,
          Math.max(0, finalTotal - (parseFloat(paid_amount) || 0)),
          cost_of_goods_sold,
          notes || null,
          'draft',
          1
        ]
      );

      const invoiceId = invoiceResult.lastInsertRowid;

      // إضافة تفاصيل الفاتورة
      for (const item of invoiceItems) {
        execute(
          `INSERT INTO sales_invoice_details 
           (sales_invoice_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            invoiceId,
            parseInt(item.product_id),
            item.quantity,
            item.unit_price,
            item.discount,
            item.tax_rate,
            item.tax_amount,
            item.total
          ]
        );
      }

      return { invoiceId };
    });

    return NextResponse.json({
      success: true,
      message: 'تم إنشاء فاتورة البيع بنجاح',
      data: { id: result.invoiceId }
    });
  } catch (error) {
    console.error('خطأ في إضافة فاتورة البيع:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في إضافة فاتورة البيع: ' + (error as Error).message },
      { status: 500 }
    );
  }
}