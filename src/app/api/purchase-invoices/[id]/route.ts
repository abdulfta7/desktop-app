import { NextRequest, NextResponse } from 'next/server';
import { query, execute, transaction } from '@/lib/db';
import { getDatabase } from '@/lib/db-sqlite';

// الحصول على فاتورة شراء مع تفاصيلها
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const invoiceId = parseInt(params.id);
    const db = getDatabase();

    // بيانات الفاتورة مع المورد والمخزن
    const invoice = db.prepare(`
      SELECT pi.*,
             s.name    as supplier_name,
             s.phone   as supplier_phone,
             s.address as supplier_address,
             s.tax_number as supplier_tax_number,
             w.name    as warehouse_name
      FROM purchase_invoices pi
      LEFT JOIN suppliers s  ON pi.supplier_id  = s.id
      LEFT JOIN warehouses w ON pi.warehouse_id = w.id
      WHERE pi.id = ?
    `).get(invoiceId) as any;

    if (!invoice) {
      return NextResponse.json(
        { success: false, error: 'فاتورة الشراء غير موجودة' },
        { status: 404 }
      );
    }

    // تفاصيل الأصناف
    const details = db.prepare(`
      SELECT pid.*,
             p.name as product_name,
             p.code as product_code,
             u.name as unit_name
      FROM purchase_invoice_details pid
      LEFT JOIN products p ON pid.product_id = p.id
      LEFT JOIN units    u ON p.unit_id       = u.id
      WHERE pid.purchase_invoice_id = ?
      ORDER BY pid.id
    `).all(invoiceId);

    // بيانات الشركة
    const company = db.prepare('SELECT * FROM company_data LIMIT 1').get();

    return NextResponse.json({
      success: true,
      data: { ...invoice, details, company }
    });
  } catch (error) {
    console.error('خطأ في جلب فاتورة الشراء:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب فاتورة الشراء' },
      { status: 500 }
    );
  }
}

// تحديث فاتورة شراء
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const invoiceId = parseInt(params.id);
    const body = await request.json();
    const {
      invoice_date, supplier_id, warehouse_id,
      items, discount, tax_rate, notes, status
    } = body;

    // التحقق من حالة الفاتورة
    const currentInvoice = await query('SELECT status FROM purchase_invoices WHERE id = ?', [invoiceId]);
    if (currentInvoice.length === 0) {
      return NextResponse.json(
        { success: false, error: 'فاتورة الشراء غير موجودة' },
        { status: 404 }
      );
    }

    if (currentInvoice[0].status === 'posted') {
      return NextResponse.json(
        { success: false, error: 'لا يمكن تعديل فاتورة مرحلة' },
        { status: 400 }
      );
    }

    // تحديث الفاتورة باستخدام transaction
    await transaction(async () => {
      // تحديث بيانات الفاتورة الرئيسية
      if (items && items.length > 0) {
        // حساب الإجماليات الجديدة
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

        // تحديث الفاتورة
        execute(
          `UPDATE purchase_invoices 
           SET invoice_date = ?, supplier_id = ?, warehouse_id = ?, 
               subtotal = ?, discount = ?, tax = ?, total = ?, 
               remaining_amount = ?, notes = ?, status = ?
           WHERE id = ?`,
          [
            invoice_date,
            parseInt(supplier_id),
            parseInt(warehouse_id),
            subtotal,
            totalDiscount,
            total_tax,
            finalTotal,
            finalTotal, // remaining_amount
            notes || null,
            status || 'draft',
            invoiceId
          ]
        );

        // حذف التفاصيل القديمة
        execute('DELETE FROM purchase_invoice_details WHERE purchase_invoice_id = ?', [invoiceId]);

        // إضافة التفاصيل الجديدة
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
      } else {
        // تحديث البيانات الأساسية فقط
        execute(
          `UPDATE purchase_invoices 
           SET invoice_date = ?, supplier_id = ?, warehouse_id = ?, 
               notes = ?, status = ?
           WHERE id = ?`,
          [
            invoice_date,
            parseInt(supplier_id),
            parseInt(warehouse_id),
            notes || null,
            status || 'draft',
            invoiceId
          ]
        );
      }
    });

    return NextResponse.json({
      success: true,
      message: 'تم تحديث فاتورة الشراء بنجاح'
    });
  } catch (error) {
    console.error('خطأ في تحديث فاتورة الشراء:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في تحديث فاتورة الشراء' },
      { status: 500 }
    );
  }
}

// حذف فاتورة شراء
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const invoiceId = parseInt(params.id);

    // التحقق من حالة الفاتورة
    const currentInvoice = await query('SELECT status FROM purchase_invoices WHERE id = ?', [invoiceId]);
    if (currentInvoice.length === 0) {
      return NextResponse.json(
        { success: false, error: 'فاتورة الشراء غير موجودة' },
        { status: 404 }
      );
    }

    if (currentInvoice[0].status === 'posted') {
      return NextResponse.json(
        { success: false, error: 'لا يمكن حذف فاتورة مرحلة' },
        { status: 400 }
      );
    }

    execute('DELETE FROM purchase_invoices WHERE id = ?', [invoiceId]);

    return NextResponse.json({
      success: true,
      message: 'تم حذف فاتورة الشراء بنجاح'
    });
  } catch (error) {
    console.error('خطأ في حذف فاتورة الشراء:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في حذف فاتورة الشراء' },
      { status: 500 }
    );
  }
}
