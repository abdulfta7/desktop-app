import { NextRequest, NextResponse } from 'next/server';
import { query, execute, transaction } from '@/lib/db';

// الحصول على جميع فواتير الشراء
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const supplierId = searchParams.get('supplierId');
    const status = searchParams.get('status');

    let sql = `
      SELECT pi.id, pi.invoice_number, pi.invoice_date, pi.supplier_id, pi.warehouse_id,
             pi.subtotal, pi.discount, pi.tax, pi.total, pi.paid_amount, pi.remaining_amount,
             pi.notes, pi.status, pi.created_at,
             s.name as supplier_name, w.name as warehouse_name
      FROM purchase_invoices pi
      LEFT JOIN suppliers s ON pi.supplier_id = s.id
      LEFT JOIN warehouses w ON pi.warehouse_id = w.id
    `;
    const params: any[] = [];

    if (supplierId) {
      sql += ' WHERE pi.supplier_id = ?';
      params.push(parseInt(supplierId));
    }

    if (status) {
      sql += (supplierId ? ' AND' : ' WHERE') + ' pi.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY pi.invoice_date DESC, pi.id DESC';

    const invoices = await query(sql, params);

    return NextResponse.json({ success: true, data: invoices });
  } catch (error) {
    console.error('خطأ في جلب فواتير الشراء:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب فواتير الشراء' },
      { status: 500 }
    );
  }
}

// إضافة فاتورة شراء جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      invoice_number,
      invoice_date,
      supplier_id,
      warehouse_id,
      items,
      discount,
      tax_rate,
      notes
    } = body;

    if (!invoice_number || !invoice_date || !supplier_id || !warehouse_id || !items || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'بيانات الفاتورة مطلوبة' },
        { status: 400 }
      );
    }

    // التحقق من عدم وجود رقم الفاتورة
    const existing = await query('SELECT id FROM purchase_invoices WHERE invoice_number = ?', [invoice_number]);
    if (existing.length > 0) {
      return NextResponse.json(
        { success: false, error: 'رقم الفاتورة موجود بالفعل' },
        { status: 400 }
      );
    }

    // تحويل القيم إلى أرقام
    const supplierIdNum = parseInt(supplier_id);
    const warehouseIdNum = parseInt(warehouse_id);

    // حساب الإجماليات
    let subtotal = 0;
    let total_tax = 0;
    let total = 0;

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
        `INSERT INTO purchase_invoices 
         (invoice_number, invoice_date, supplier_id, warehouse_id, subtotal, discount, 
          tax, total, paid_amount, remaining_amount, notes, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 1)`,
        [
          invoice_number,
          invoice_date,
          supplierIdNum,
          warehouseIdNum,
          subtotal,
          totalDiscount,
          total_tax,
          finalTotal,
          0, // paid_amount
          finalTotal, // remaining_amount
          notes || null
        ]
      );

      const invoiceId = invoiceResult.lastInsertRowid;

      // إضافة تفاصيل الفاتورة
      for (const item of invoiceItems) {
        execute(
          `INSERT INTO purchase_invoice_details 
           (purchase_invoice_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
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
      message: 'تم إنشاء فاتورة الشراء بنجاح',
      data: { id: result.invoiceId }
    });
  } catch (error) {
    console.error('خطأ في إضافة فاتورة الشراء:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في إضافة فاتورة الشراء' },
      { status: 500 }
    );
  }
}